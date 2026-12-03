# cast3d.py — the 3D cast, shared by every 3D episode (copy it in). FACELESS (bible/halal.md):
# every head is a plain sphere with no features of any kind.
# Built only from UV spheres, cylinders, a torus, cones and boxes, rigged with empties so limbs
# rotate at joints. Units: metres, character faces -Y (toward the default camera), up +Z.
# Proportions are the 2D cast.js numbers / 100.
import math
import bpy

INK, ORANGE, TEAL, CREAM = '#1B1B1B', '#E8792B', '#2A9D8F', '#F4ECDF'
SATCHEL = '#8A5A3B'

BODY = {
    'stick': dict(thigh=0.48, shin=0.46, torso=0.66, upper=0.40, fore=0.38, headR=0.23, r=0.035),
    'dot': dict(thigh=0.37, shin=0.35, torso=0.54, upper=0.33, fore=0.31, headR=0.21, r=0.035),
}


def lin(hexstr, a=1.0):
    """'#RRGGBB' (sRGB) -> scene-linear RGBA, so colours match the hex under the Standard view."""
    c = [int(hexstr[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    f = lambda v: v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4
    return (*[f(v) for v in c], a)


def mat(hexstr):
    name = 'm' + hexstr
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.diffuse_color = lin(hexstr)
    m.roughness = 0.6
    if m.use_nodes and m.node_tree:  # Cycles reads the node tree; keep it the same colour
        b = m.node_tree.nodes.get('Principled BSDF')
        if b:
            b.inputs['Base Color'].default_value = lin(hexstr)
            b.inputs['Roughness'].default_value = 0.7
    return m


def _obj(o, name, parent, loc, colour, smooth=True):
    o.name = name
    o.parent = parent
    o.location = loc
    if colour:
        o.data.materials.append(mat(colour))
    if smooth:
        for p in o.data.polygons:
            p.use_smooth = True
    return o


def empty(name, parent=None, loc=(0, 0, 0), order='XYZ'):
    e = bpy.data.objects.new(name, None)
    bpy.context.scene.collection.objects.link(e)
    e.empty_display_size = 0.05
    e.parent = parent
    e.location = loc
    e.rotation_mode = order
    return e


def sphere(name, r, parent, loc=(0, 0, 0), colour=INK, scale=(1, 1, 1)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=16, radius=r)
    o = _obj(bpy.context.object, name, parent, loc, colour)
    o.scale = scale
    return o


def limb(name, r, length, parent, colour=INK):
    """Cylinder hanging from its joint (the parent empty) along local -Z."""
    bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=r, depth=length)
    return _obj(bpy.context.object, name, parent, (0, 0, -length / 2), colour)


def _arm(n, side, B, spine, z):
    """side: -1 = character's right (world -X), +1 = left."""
    tag = 'R' if side < 0 else 'L'
    sh = empty(f'{n}.shoulder.{tag}', spine, (side * 0.04, 0, z), order='ZXY')  # twist, then fwd, then abduct
    sphere(f'{n}.shoulderJ.{tag}', B['r'], sh)
    limb(f'{n}.upper.{tag}', B['r'], B['upper'], sh)
    el = empty(f'{n}.elbow.{tag}', sh, (0, 0, -B['upper']))
    sphere(f'{n}.elbowJ.{tag}', B['r'], el)
    limb(f'{n}.fore.{tag}', B['r'], B['fore'], el)
    sphere(f'{n}.hand.{tag}', B['r'] * 1.35, el, (0, 0, -B['fore']))
    return sh, el


def _leg(n, side, B, hips):
    tag = 'R' if side < 0 else 'L'
    hp = empty(f'{n}.hip.{tag}', hips, (side * 0.06, 0, 0))
    sphere(f'{n}.hipJ.{tag}', B['r'], hp)
    limb(f'{n}.thigh.{tag}', B['r'], B['thigh'], hp)
    kn = empty(f'{n}.knee.{tag}', hp, (0, 0, -B['thigh']))
    sphere(f'{n}.kneeJ.{tag}', B['r'], kn)
    limb(f'{n}.shin.{tag}', B['r'], B['shin'], kn)
    sphere(f'{n}.foot.{tag}', B['r'] * 1.2, kn, (0, 0, -B['shin']))  # bottom sits on z=0 when straight
    return hp, kn


def person(n, kind):
    """Rig + body shared by Stick and Dot. Returns a dict of joint empties."""
    B = BODY[kind]
    hipZ = B['thigh'] + B['shin'] + B['r'] * 1.2
    root = empty(f'{n}.root')
    hips = empty(f'{n}.hips', root, (0, 0, hipZ))
    sphere(f'{n}.pelvisJ', B['r'], hips)
    spine = empty(f'{n}.spine', hips)
    bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=B['r'], depth=B['torso'])
    _obj(bpy.context.object, f'{n}.torso', spine, (0, 0, B['torso'] / 2), INK)
    neck = empty(f'{n}.neck', spine, (0, 0, B['torso']))
    sphere(f'{n}.neckJ', B['r'], neck)
    head = empty(f'{n}.head', neck)
    sphere(f'{n}.headBall', B['headR'], head, (0, 0, B['headR'] + 0.03))  # plain sphere: NO features
    J = dict(root=root, hips=hips, spine=spine, neck=neck, head=head, B=B)
    for side in (-1, 1):
        tag = 'R' if side < 0 else 'L'
        J['sh' + tag], J['el' + tag] = _arm(n, side, B, spine, B['torso'] - 0.06)
        J['hp' + tag], J['kn' + tag] = _leg(n, side, B, hips)
    return J


def build_stick(n='stick'):
    J = person(n, 'stick')
    B = J['B']
    # one tuft of hair: a small ink cone on top, leaning back a little
    bpy.ops.mesh.primitive_cone_add(vertices=12, radius1=0.045, radius2=0.0, depth=0.14)
    t = _obj(bpy.context.object, f'{n}.tuft', J['head'], (0.02, 0.02, 2 * B['headR'] + 0.03 + 0.05), INK)
    t.rotation_euler = (math.radians(12), math.radians(18), 0)
    # orange scarf: a torus round the neck plus a tail that sways (rotate J['scarfTail'])
    bpy.ops.mesh.primitive_torus_add(major_radius=0.065, minor_radius=0.035, major_segments=32, minor_segments=12)
    _obj(bpy.context.object, f'{n}.scarf', J['spine'], (0, 0, B['torso'] - 0.01), ORANGE)
    tail = empty(f'{n}.scarfTail', J['spine'], (-0.05, -0.07, B['torso'] - 0.03))
    bpy.ops.mesh.primitive_cube_add(size=1)
    c = _obj(bpy.context.object, f'{n}.scarfTailMesh', tail, (0, 0, -0.13), ORANGE, smooth=False)
    c.scale = (0.075, 0.025, 0.26)
    J['scarfTail'] = tail
    return J


def build_dot(n='dot'):
    J = person(n, 'dot')
    B = J['B']
    hr = B['headR']
    # teal hoodie: a capsule over the torso (cylinder + sphere caps), hood up behind the head
    bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=0.17, depth=B['torso'] - 0.1)
    _obj(bpy.context.object, f'{n}.hoodie', J['spine'], (0, 0, B['torso'] / 2), TEAL)
    sphere(f'{n}.hoodieTop', 0.17, J['spine'], (0, 0, B['torso'] - 0.05), TEAL, scale=(1, 1, 0.6))
    sphere(f'{n}.hoodieBottom', 0.17, J['spine'], (0, 0, 0.05), TEAL, scale=(1, 1, 0.5))
    sphere(f'{n}.hood', hr + 0.05, J['head'], (0, 0.08, hr + 0.05), TEAL)  # face side of the head shows, plain
    bpy.ops.mesh.primitive_cube_add(size=1)
    s = _obj(bpy.context.object, f'{n}.satchel', J['spine'], (0.19, -0.02, 0.06), SATCHEL, smooth=False)
    s.scale = (0.08, 0.2, 0.16)
    return J


def build_ember(n='ember'):
    """Small orange cube on stubby legs, no face. Rotate/move J['body'] for hops and tilts."""
    root = empty(f'{n}.root')
    body = empty(f'{n}.body', root, (0, 0, 0.12))
    bpy.ops.mesh.primitive_cube_add(size=0.3)
    _obj(bpy.context.object, f'{n}.cube', body, (0, 0, 0.15), ORANGE, smooth=False)
    for side in (-1, 1):
        bpy.ops.mesh.primitive_cylinder_add(vertices=12, radius=0.03, depth=0.12)
        _obj(bpy.context.object, f'{n}.leg{side}', root, (side * 0.08, 0, 0.06), INK)
    return dict(root=root, body=body)


def pose_arm(J, tag, abduct=0.0, fwd=0.0, twist=0.0, elbow=0.0):
    """Degrees. abduct lifts the arm out sideways, fwd raises it forward, twist (0..90) is external
    rotation (turns the elbow's bend from forward to upward), elbow >= 0 is flexion only."""
    side = -1 if tag == 'R' else 1
    elbow = max(0.0, min(150.0, elbow))  # elbows bend the natural way only
    J['sh' + tag].rotation_euler = (math.radians(-fwd), math.radians(-side * abduct), math.radians(side * twist))
    J['el' + tag].rotation_euler = (math.radians(-elbow), 0, 0)


def pose_leg(J, tag, lift=0.0, knee=0.0, spread=0.0):
    side = -1 if tag == 'R' else 1
    knee = max(0.0, min(150.0, knee))  # knees bend backwards only
    J['hp' + tag].rotation_euler = (math.radians(-lift), math.radians(-side * spread), 0)
    J['kn' + tag].rotation_euler = (math.radians(knee), 0, 0)


def key(objs, frame):
    for o in objs:
        o.keyframe_insert('location', frame=frame)
        o.keyframe_insert('rotation_euler', frame=frame)
