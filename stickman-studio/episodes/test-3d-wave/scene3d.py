# scene3d.py — "Stick waving on the beach" (3D test). Rebuilds the whole scene from score.json.
# blender -b --factory-startup --python scene3d.py [-s A -e B -a | -f N] -- --fmt 16x9|9x16 [cycles]
import json, math, os, sys
import bpy

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import cast3d as C  # noqa: E402

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
FMT = argv[argv.index('--fmt') + 1] if '--fmt' in argv else '16x9'
CYCLES = 'cycles' in argv  # pass a bare 'cycles' (Blender's Cycles add-on grabs '--cycles*' flags)

S = json.load(open(os.path.join(HERE, 'out/score.json')))
FPS = S['FPS']
try:  # real word timings from the sound step; else estimate 2.5 words/s
    WORDS = [w for l in json.load(open(os.path.join(HERE, 'out/voice.json'))) for w in l['words']]
except (OSError, KeyError):
    WORDS = []
    for l in S['vo']:
        for i, w in enumerate(l['text'].split()):
            WORDS.append({'w': w, 't': l['at'] + i / 2.5, 'end': l['at'] + (i + 1) / 2.5})

# ---------- reset ----------
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.fps = FPS
sc.frame_start, sc.frame_end = 1, round(S['DURATION'] * FPS)
sc.view_settings.view_transform = 'Standard'
world = bpy.data.worlds.new('world')
sc.world = world
world.color = C.lin('#F4ECDF')[:3]


def mesh(name, verts, faces, colour, z=0.0):
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    o = bpy.data.objects.new(name, me)
    sc.collection.objects.link(o)
    o.location.z = z
    me.materials.append(C.mat(colour))
    return o


def strip(name, xs, y0f, y1f, colour, z):
    """Quad strip along x between two y(x) curves."""
    v = [(x, y0f(x), 0) for x in xs] + [(x, y1f(x), 0) for x in xs]
    n = len(xs)
    f = [(i, i + 1, n + i + 1, n + i) for i in range(n - 1)]
    return mesh(name, v, f, colour, z)


# ---------- beach ----------
XS = [-300, -120, -50] + [x * 0.25 for x in range(-120, 121)] + [50, 120, 300]
edge = lambda x: 0.12 * math.sin(1.1 * x + 0.5) + 0.05 * math.sin(2.7 * x)  # wavy waterline
SURF = S['waves'][0]
SHORE = 1.9  # mean waterline, metres behind Stick
strip('sand', [-300, 300], lambda x: -60, lambda x: 300, '#EBD3A2', 0.0)
strip('wetSand', XS, lambda x: SHORE - SURF['size'] - 0.35 + 0.5 * edge(x), lambda x: SHORE + 1, '#D8BB86', 0.002)
sea = strip('sea', XS, edge, lambda x: 300, '#7FC4C4', 0.006)
foam = strip('foam', XS, lambda x: edge(x) - 0.03, lambda x: edge(x) + 0.13, '#FFFDF7', 0.009)
foam.parent = sea
foam.location.z = 0.003
# a thin breaker line that rolls in from further out once per surf period and thins away at the shore
swell = strip('swell', XS, lambda x: 0.8 * edge(x + 3) - 0.16, lambda x: 0.8 * edge(x + 3) + 0.16, '#E9F6F3', 0.012)

# ---------- Stick ----------
J = C.build_stick()
C.sphere('stick.contactShadow', 1.0, J['root'], (0, 0.02, 0.003), '#D9BE8C', scale=(0.32, 0.16, 0.001))
smooth = lambda a, b, t: 0.0 if t <= a else 1.0 if t >= b else (lambda u: u * u * (3 - 2 * u))((t - a) / (b - a))
W = S['wave']


def pose(t):
    # right arm: rest -> raised (palm-forward wave: abduct + external rotation) -> waving -> rest
    k = smooth(W['start'], W['start'] + 0.45, t) * (1 - smooth(W['end'] - 0.45, W['end'], t))
    osc = math.sin(2 * math.pi * 1.8 * (t - W['start']))
    C.pose_arm(J, 'R', abduct=8 + k * (88 + 5 * osc), twist=k * 90,
               elbow=12 + k * (52 + 24 * osc))
    C.pose_arm(J, 'L', abduct=9 + 1.5 * math.sin(t * 2.1), elbow=14)
    C.pose_leg(J, 'R', spread=5)
    C.pose_leg(J, 'L', spread=5)
    # head bob on each spoken word: a quick nod, bigger on the first word
    nod = 0.0
    for i, w in enumerate(WORDS):
        d = max(0.22, min(0.4, w['end'] - w['t']))
        if w['t'] <= t <= w['t'] + d:
            nod += (12 if i == 0 else 7) * math.sin(math.pi * (t - w['t']) / d)
    J['head'].rotation_euler = (math.radians(nod), 0, math.radians(-3 * k))
    J['head'].location = (0, 0, -0.004 * nod)
    # weight: a slight lean away from the waving arm, a breath, and a lean-in while talking
    talk = smooth(WORDS[0]['t'] - 0.2, WORDS[0]['t'], t) * (1 - smooth(WORDS[-1]['end'], WORDS[-1]['end'] + 0.3, t)) if WORDS else 0
    J['spine'].rotation_euler = (math.radians(3 * talk + 0.8 * math.sin(t * 2.4)), math.radians(-3 * k), 0)
    J['scarfTail'].rotation_euler = (math.radians(-6 + 5 * math.sin(t * 3.1)), math.radians(10 * math.sin(t * 2.3 + 1)), 0)
    # sea: the waterline breathes in and out
    sea.location.y = SHORE - SURF['size'] * math.sin(2 * math.pi * t / SURF['period'] + SURF['phase'])
    u = (t / SURF['period'] + 0.6) % 1.0  # 0 far out -> 1 at the waterline
    swell.location.y = sea.location.y + 3.2 * (1 - u) + 0.15
    swell.scale.y = max(0.02, math.sin(math.pi * u))


joints = [J[k] for k in ('head', 'spine', 'scarfTail', 'shR', 'elR', 'shL', 'elL', 'hpR', 'knR', 'hpL', 'knL')]
for f in range(sc.frame_start, sc.frame_end + 1):
    pose((f - 1) / FPS)
    C.key(joints + [sea], f)
    swell.keyframe_insert('location', frame=f)
    swell.keyframe_insert('scale', frame=f)

# ---------- cameras (16:9 medium-wide; 9:16 re-staged, not cropped) ----------
def camera(name, loc, target, lens):
    cam = bpy.data.objects.new(name, bpy.data.cameras.new(name))
    sc.collection.objects.link(cam)
    cam.data.lens = lens
    cam.location = loc
    tgt = C.empty(name + '.target', None, target)
    tr = cam.constraints.new('TRACK_TO')
    tr.target, tr.track_axis, tr.up_axis = tgt, 'TRACK_NEGATIVE_Z', 'UP_Y'
    return cam


if FMT == '16x9':
    sc.camera = camera('cam16x9', (-0.75, -6.8, 2.0), (-0.75, 0, 0.98), 32)
    sc.render.resolution_x, sc.render.resolution_y = 1920, 1080
else:
    sc.camera = camera('cam9x16', (-0.3, -3.9, 1.75), (-0.3, 0, 1.12), 35)
    sc.render.resolution_x, sc.render.resolution_y = 1080, 1920
    sc.frame_start = round(S['short']['start'] * FPS) + 1
    sc.frame_end = round(S['short']['end'] * FPS)
sc.render.resolution_percentage = 100

# ---------- render ----------
if CYCLES:
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = 32
    sc.cycles.use_denoising = True
    world.use_nodes = True
    world.node_tree.nodes['Background'].inputs['Color'].default_value = C.lin('#F4ECDF')
    sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN'))
    sc.collection.objects.link(sun)
    sun.data.energy = 3.0
    sun.rotation_euler = (math.radians(50), 0, math.radians(30))
    sc.render.filepath = os.path.join(HERE, 'out/cycles_test_')
else:
    sc.render.engine = 'BLENDER_WORKBENCH'
    sh = sc.display.shading
    sh.light = 'FLAT'  # exact bible colours, 2D-cartoon read
    sh.color_type = 'MATERIAL'
    sh.show_object_outline = True
    sh.object_outline_color = C.lin('#1B1B1B')[:3]
    sh.show_shadows = False  # Workbench shadows darken every colour under FLAT; a contact shadow disc grounds Stick instead
    sh.show_specular_highlight = False
    sh.show_cavity = False
    sc.render.filepath = os.path.join(HERE, f'out/frames3d/{FMT}/#####')
sc.render.image_settings.file_format = 'PNG'
sc.render.image_settings.color_mode = 'RGB'
