# usage: scene.py outdir scale samples f0 f1 step
import bpy,sys,os,time,math,numpy as np
from mathutils import Vector,Matrix,Euler
out,scale,spp,f0,f1,step=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),*map(int,sys.argv[4:7])
os.makedirs(out,exist_ok=True)
rng=np.random.default_rng(7)
from cam import *
bpy.ops.wm.read_factory_settings(use_empty=True)
S=bpy.context.scene
try: S.render.engine='CYCLES'
except TypeError:
    import addon_utils; addon_utils.enable('cycles'); S.render.engine='CYCLES'
c=S.cycles; c.samples=spp; c.use_denoising=False; c.use_adaptive_sampling=False
c.max_bounces=0; c.transparent_max_bounces=4; c.device='CPU'; c.caustics_reflective=False
S.render.film_transparent=True; S.render.use_persistent_data=True
S.render.resolution_x,S.render.resolution_y,S.render.resolution_percentage=W,H,scale
S.render.image_settings.file_format='OPEN_EXR'; S.render.image_settings.color_mode='RGBA'; S.render.image_settings.color_depth='16'
w=bpy.data.worlds.new('w'); S.world=w; w.color=(0,0,0)
uni={'t':[], 'ark':[]}   # per-frame values fed to shader nodes

class N:  # tiny node-building helper
    def __init__(s,m): s.t=m.node_tree; s.t.nodes.clear()
    def n(s,typ,ins={},**kw):
        x=s.t.nodes.new(typ)
        for k,v in kw.items(): setattr(x,k,v)
        for k,v in ins.items():
            if isinstance(v,bpy.types.NodeSocket): s.t.links.new(v,x.inputs[k])
            else: x.inputs[k].default_value=v
        return x
    def m(s,op,a,b=0.0,cc=0.0,clamp=False): return s.n('ShaderNodeMath',{0:a,1:b,2:cc},operation=op,use_clamp=clamp).outputs[0]
    def v(s,op,a,b=(0,0,0)): return s.n('ShaderNodeVectorMath',{0:a,1:b},operation=op).outputs[0]
    def scl(s,a,f): return s.n('ShaderNodeVectorMath',{0:a,'Scale':f},operation='SCALE').outputs[0]
    def mix(s,f,a,b): return s.n('ShaderNodeMix',{0:f,6:a,7:b},data_type='RGBA').outputs[2]

def finish(q,surf,L=250.,tpow=1.,ark=False):
    d=q.n('ShaderNodeCameraData').outputs['View Distance']
    T=q.m('EXPONENT',q.m('DIVIDE',d,-L))
    if ark:
        u=q.n('ShaderNodeValue'); uni['ark'].append(u); T=q.m('MULTIPLY',T,u.outputs[0])
    # holdout carries haze: alpha = transmittance, so haze can be painted in the composite
    o=q.n('ShaderNodeMixShader',{0:T,1:q.n('ShaderNodeHoldout').outputs[0],2:surf})
    q.n('ShaderNodeOutputMaterial',{0:o.outputs[0]})

def paint(name,col,col2=None,stroke=1.2,rough=.35,moss=None,rim=.25,ark=False,vcol=False,dim=.55,caus=1.):
    m=bpy.data.materials.new(name); m.use_nodes=True; q=N(m)
    g=q.n('ShaderNodeNewGeometry'); tc=q.n('ShaderNodeTexCoord').outputs['Object']
    st=q.v('MULTIPLY',tc,(stroke*.45,stroke,stroke*1.3))
    warp=q.n('ShaderNodeTexNoise',{'Vector':st,'Scale':1.3,'Detail':2.}).outputs['Color']
    st=q.v('ADD',st,warp)
    vo=q.n('ShaderNodeTexVoronoi',{'Vector':st,'Scale':1.}).outputs['Color']
    nn=q.v('NORMALIZE',q.v('ADD',g.outputs['Normal'],q.scl(q.v('SUBTRACT',vo,(.5,.5,.5)),rough*2)))
    big=q.n('ShaderNodeTexNoise',{'Vector':tc,'Scale':stroke*.22,'Detail':4.}).outputs[0]
    base=(*col,1); base2=(*(col2 or tuple(x*.55 for x in col)),1)
    if vcol:
        base=q.n('ShaderNodeVertexColor',layer_name='Col').outputs[0]
        base2=q.mix(1.,base,base); base2=q.scl(base,dim)
    f=q.m('ADD',q.m('MULTIPLY',q.n('ShaderNodeSeparateXYZ',{0:vo}).outputs[0],.5),q.m('MULTIPLY',q.m('SUBTRACT',big,.42),2.2),clamp=True)
    alb=q.mix(f,base,base2)
    nz=q.n('ShaderNodeSeparateXYZ',{0:nn}).outputs[2]
    if moss:
        mm=q.m('MULTIPLY',q.m('SUBTRACT',q.m('ADD',nz,big),.85),4.,clamp=True); alb=q.mix(mm,alb,(*moss,1))
    up=q.m('MULTIPLY_ADD',nz,.5,.5)
    amb=q.mix(up,(.012,.045,.075,1),(.20,.50,.55,1))
    tv=q.n('ShaderNodeValue'); uni['t'].append(tv)
    P=g.outputs['Position']; sp=q.n('ShaderNodeSeparateXYZ',{0:P})
    cp=q.n('ShaderNodeCombineXYZ',{0:q.m('ADD',sp.outputs[0],q.m('MULTIPLY',sp.outputs[2],.45)),1:q.m('SUBTRACT',sp.outputs[1],q.m('MULTIPLY',sp.outputs[2],.5)),2:0.}).outputs[0]
    cw=q.n('ShaderNodeTexNoise',{'Vector':cp,'Scale':.35,'Detail':1.}).outputs['Color']
    cv=q.n('ShaderNodeTexVoronoi',{'Vector':q.v('ADD',cp,q.scl(cw,2.)),'W':q.m('MULTIPLY',tv.outputs[0],.55),'Scale':.55},voronoi_dimensions='4D',feature='F1').outputs[0]
    ca=q.m('MULTIPLY',q.m('POWER',cv,3.5),q.m('MULTIPLY',q.m('MAXIMUM',nz,0.),2.2*caus))
    lit=q.v('ADD',amb,q.scl((.75,1.,.85),ca))
    em=q.v('MULTIPLY',alb,lit)
    fr=q.m('POWER',q.n('ShaderNodeLayerWeight',{'Blend':.5}).outputs['Facing'],3.)
    em=q.v('ADD',em,q.scl((.12,.42,.46),q.m('MULTIPLY',fr,q.m('MULTIPLY',up,rim))))
    add=q.n('ShaderNodeAddShader',{0:q.n('ShaderNodeBsdfDiffuse',{'Color':alb,'Normal':nn}).outputs[0],1:q.n('ShaderNodeEmission',{0:em}).outputs[0]}).outputs[0]
    finish(q,add,L=330. if ark else 250.,ark=ark); return m
def glow(name,col,s,ark=False,vcol=False):
    m=bpy.data.materials.new(name); m.use_nodes=True; q=N(m)
    cc=q.n('ShaderNodeVertexColor',layer_name='Col').outputs[0] if vcol else (*col,1)
    finish(q,q.n('ShaderNodeEmission',{0:cc,1:s}).outputs[0],L=420. if ark else 250.,ark=ark); return m

class B: # mesh builder
    def __init__(s): s.V=[];s.F=[];s.C=[];s.n=0
    def add(s,v,f,col=(1,1,1)):
        v=np.asarray(v,float); s.V.append(v); s.F+= [tuple(i+s.n for i in q) for q in f]; s.C.append(np.tile([*col,1.],(len(v),1))); s.n+=len(v)
    def loft(s,rings,col=(1,1,1),cap=True):
        R,K=len(rings),len(rings[0]); f=[(i*K+j,i*K+(j+1)%K,(i+1)*K+(j+1)%K,(i+1)*K+j) for i in range(R-1) for j in range(K)]
        if cap: f+=[tuple(range(K))[::-1],tuple((R-1)*K+j for j in range(K))]
        s.add(np.concatenate(rings),f,col)
    def tube(s,p,q,r0,r1=None,k=14,col=(1,1,1)):
        p,q=Vector(p),Vector(q); d=(q-p).normalized(); a=d.orthogonal().normalized(); b=d.cross(a); r1=r0 if r1 is None else r1
        s.loft([[tuple(o+r*(a*math.cos(x)+b*math.sin(x))) for x in np.linspace(0,2*math.pi,k,False)] for o,r in((p,r0),(q,r1))],col)
    def ball(s,c,r,k=20,col=(1,1,1),x0=-1.,x1=1.):
        r=np.broadcast_to(r,3); a=np.linspace(math.acos(-x0) if x0>-1 else .02,math.acos(-x1) if x1<1 else math.pi-.02,k//2+2); a=np.sort(a)
        s.loft([[(c[0]-r[0]*math.cos(u),c[1]+r[1]*math.sin(u)*math.cos(x),c[2]+r[2]*math.sin(u)*math.sin(x)) for x in np.linspace(0,2*math.pi,k,False)] for u in a],col)
    def ring(s,x,R,r,cy=0,cz=0,k=28,col=(1,1,1),ry=None):
        ry=ry or R; s.loft([[(x+r*math.cos(b),cy+(ry+r*math.sin(b))*math.cos(a),cz+(R+r*math.sin(b))*math.sin(a)) for b in np.linspace(0,2*math.pi,8,False)] for a in np.linspace(0,2*math.pi,k+1)],col,cap=False)
    def box(s,c,h,col=(1,1,1),M=None):
        v=np.array([(x,y,z) for x in(-1,1) for y in(-1,1) for z in(-1,1)],float)*h
        if M is not None: v=v@np.array(M).T
        s.add(v+np.array(c),[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)],col)
    def obj(s,name,mat,parent=None,smooth=True):
        me=bpy.data.meshes.new(name); me.from_pydata(np.concatenate(s.V).tolist(),[],s.F); 
        me.color_attributes.new('Col','FLOAT_COLOR','POINT').data.foreach_set('color',np.concatenate(s.C).astype('f').ravel())
        me.materials.append(mat); o=bpy.data.objects.new(name,me); S.collection.objects.link(o); o.parent=parent
        if smooth: me.polygons.foreach_set('use_smooth',[len(f)==4 for f in s.F])
        import bmesh; bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(me); bm.free()
        return o
def empty(n,parent=None):
    o=bpy.data.objects.new(n,None); S.collection.objects.link(o); o.parent=parent; return o

# ---- light
sun=bpy.data.objects.new('sun',bpy.data.lights.new('sun','SUN')); S.collection.objects.link(sun)
sun.data.energy=2.6; sun.data.angle=0; sun.data.color=(.80,1.,.86); sun.rotation_euler=Vector(SUN).to_track_quat('Z','Y').to_euler()
camd=bpy.data.cameras.new('c'); cam=bpy.data.objects.new('c',camd); S.collection.objects.link(cam); S.camera=cam; camd.angle=FOV; camd.clip_end=5000

# ---- hunter's boat (faces +x, 5 m long)
hs=empty('hunter')
b=B(); ang=np.linspace(0,2*math.pi,32,False)
prof=[(-2.5,.12),(-2.3,.42),(-1.8,.78),(-1.1,1.08),(-.3,1.24),(.5,1.25),(1.05,1.17),(1.12,1.12)]
b.loft([[(x,r*math.cos(a),r*1.04*math.sin(a)) for a in ang] for x,r in prof]); b.obj('hull',paint('hull',(.86,.33,.10),(.72,.23,.08),stroke=3.4,rim=.4),hs)
trim=paint('trim',(.17,.21,.22),(.09,.10,.12),stroke=4.,rim=.5); cream=paint('cream',(.90,.80,.58),(.80,.68,.46),stroke=4.)
b=B()
b.ring(1.1,1.16,.11); b.ring(-.35,1.27,.045); b.ring(-1.35,.99,.045)
for a in np.linspace(0,2*math.pi,12,False): b.ball((1.2,1.16*math.cos(a),1.16*math.sin(a)),.05,8)
b.tube((-2.9,0,0),(-2.2,0,0),.1,.2); b.ring(-2.75,.62,.05)
b.box((-2.45,0,.0),(.32,.03,.62)); 
b.tube((-.2,-1.0,-1.25),(-.2,-1.0,-1.25001),.01)
for y in(-.75,.75): b.tube((-1.4,y,-1.25),(1.1,y,-1.25),.09); b.tube((-.9,y,-1.25),(-.9,y*.8,-.8),.05); b.tube((.7,y,-1.25),(.7,y*.8,-.8),.05)
b.tube((-.9,.2,1.5),(-.9,.2,2.35),.035); b.ball((-.9,.2,2.35),.07,8)
b.tube((.9,-.55,1.15),(1.0,-.62,1.42),.04); b.tube((-1.2,-.98,-.92),(1.5,-1.02,-.92),.05); b.tube((1.5,-1.02,-.92),(1.95,-1.02,-.92),.09,.0)
b.obj('trim',trim,hs)
b=B(); b.tube((-.35,0,1.1),(-.35,0,1.55),.52,.46,22); b.ball((-.35,0,1.55),(.5,.5,.16),18);
b.box((-2.0,0,.95),(.42,.045,.36)); b.box((-2.0,0,-.95),(.42,.045,.3)); b.box((-2.0,-.95,0),(.4,.36,.045)); b.box((-2.0,.95,0),(.4,.36,.045))
''; b.obj('cream',cream,hs)
b=B(); 
for x in(-.55,.2): b.ball((x,-1.17,.22),(.2,.10,.2),16)
b.ball((1.08,-.68,1.5),(.1,.2,.2),14); b.obj('lamps',glow('lamp',(1.,.58,.20),1.9),hs)
b=B(); b.ball((1.02,0,0),(.35,.98,.98),24,x0=-1,x1=0.05); b.obj('cabin',glow('cabin',(1.,.50,.15),1.0),hs)   # warm cabin back wall
b=B(); b.ball((1.40,-.12,-.52),(.24,.27,.42),18); b.ball((1.44,-.14,.08),(.27,.27,.29),20); b.tube((1.42,-.34,-.38),(1.80,-.42,-.30),.065); b.tube((1.80,-.42,-.55),(1.80,-.42,-.12),.03); pilot=b.obj('pilot',glow('pilot',(.018,.022,.03),1.),hs)
b=B()
for a_ in(-1.22,-.55): b.ball((1.44+.262*math.cos(a_),-.14+.262*math.sin(a_),.11),(.052,.052,.085),12)
eyes=b.obj('eyes',glow('eyes',(1,1,.95),1.3),hs)
# glass: fresnel sheen only
m=bpy.data.materials.new('glass'); m.use_nodes=True; q=N(m)
fr=q.m('MULTIPLY',q.m('POWER',q.n('ShaderNodeLayerWeight',{'Blend':.5}).outputs['Facing'],2.5),.75)
q.n('ShaderNodeOutputMaterial',{0:q.n('ShaderNodeMixShader',{0:fr,1:q.n('ShaderNodeBsdfTransparent').outputs[0],2:q.n('ShaderNodeEmission',{0:(.40,.80,.80,1)}).outputs[0]}).outputs[0]})
mf=bpy.data.materials.new('warmair'); mf.use_nodes=True; q=N(mf)
q.n('ShaderNodeOutputMaterial',{0:q.n('ShaderNodeMixShader',{0:.62,1:q.n('ShaderNodeBsdfTransparent').outputs[0],2:q.n('ShaderNodeEmission',{0:(.95,.46,.15,1)}).outputs[0]}).outputs[0]})
b=B(); b.box((1.30,.35,0),(.55,.01,.86)); wa=b.V[0]; b=B(); b.loft([[(1.12+.86*max(0,math.cos(a))*k_,.45,.95*math.sin(a)*k_) for a in np.linspace(-math.pi/2,math.pi/2,24)] for k_ in(1.,.02)]); wo=b.obj('warmair',mf,hs); wo.visible_shadow=False
b=B(); b.ball((1.1,0,0),(.98,1.1,1.1),30,x0=0.,x1=1.); g=b.obj('glass',m,hs); g.visible_shadow=False
prop=empty('prop',hs); b=B()
for k in range(3):
    a=k*2*math.pi/3; b.box((-2.78,.27*math.cos(a),.27*math.sin(a)),(.02,.12,.26),M=(Euler((a-math.pi/2,0,0)).to_matrix()@Euler((0,0,.5)).to_matrix()))
b.obj('blades',cream,prop)

# ---- whale (22 m, faces +x), deformed each frame
def whale_rest():
    xs=np.linspace(0,1,46); k=36; V=[]
    hw=np.interp(xs,[0,.03,.1,.22,.36,.5,.65,.8,.92,1],[.12,.7,1.35,1.95,2.15,1.95,1.35,.72,.32,.12])
    hh=np.interp(xs,[0,.03,.1,.22,.36,.5,.65,.8,.92,1],[.12,.62,1.25,1.95,2.25,2.0,1.45,.9,.5,.22])
    from scipy.ndimage import gaussian_filter1d as gf
    hw,hh=gf(hw,1.2),gf(hh,1.2); a=np.linspace(0,2*math.pi,k,False); rings=[]
    for x,wd,h in zip(xs,hw,hh):
        z=np.sin(a); lift=.0-.25*np.exp(-((x-.25)/.2)**2)*(z<0)
        rings.append(np.stack([np.full(k,11-22*x),wd*np.cos(a),h*z+lift],1))
    return rings
wm=paint('whale',(1,1,1),stroke=.55,rough=.22,vcol=True,rim=.5,caus=1.5)
b=B(); r=whale_rest(); b.loft(r); K=36
C=b.C[0]; v=b.V[0]; ang2=np.tile(np.linspace(0,2*math.pi,K,False),46); u=(11-v[:,0])/22
belly=np.clip((-np.sin(ang2)-.15)*5,0,1)*np.clip((.62-u)*8,0,1); groove=.72+.28*(np.arange(len(v))%2)
dark=np.array([.055,.105,.15]); pale=np.array([.62,.70,.68]); C[:,:3]=dark+(pale-dark)*(belly*groove)[:,None]
def fin(pts,th,col,flip=1):  # outline polygon in xy given as leading/trailing pairs
    rg=[]
    for (x0,x1,y,z) in pts:
        cx,hx=(x0+x1)/2,(x0-x1)/2; rg.append([(cx+hx*math.cos(a),flip*y,z+th*max(.15,hx)*math.sin(a)) for a in np.linspace(0,2*math.pi,12,False)])
    b.loft(rg,col)
for s_ in(1,-1):
    fin([(5.6,3.6,1.5,-1.),(5.3,3.1,2.6,-1.5),(4.6,2.5,4.,-2.2),(3.5,1.7,5.6,-3.),(2.3,1.0,6.8,-3.5),(1.4,.8,7.4,-3.7)],.16,(.30,.38,.42),s_)
    fin([(-9.6,-11.1,0.,0.),(-9.9,-11.7,1.,.05),(-10.5,-12.3,2.2,.1),(-11.3,-12.8,3.3,.15),(-12.4,-13.1,4.2,.2)],.14,(.05,.10,.14),s_)
    b.ball((7.6,s_*1.62,-.35),(.17,.09,.14),10,(.004,.004,.006))
b.loft([[(-3.4+.9*math.cos(a)*q_-.7*(1-q_),.13*math.sin(a)*q_,1.45+z) for a in np.linspace(0,2*math.pi,12,False)] for q_,z in((1,0),(.7,.45),(.3,.8),(.05,.95))],(.05,.10,.14))
whale=b.obj('whale',wm); WR=np.concatenate(b.V)
def swim(t):
    V=WR.copy(); s=(11-V[:,0])/22; amp=1.9*np.clip(s-.15,0,2)**1.8; ph=t*2*math.pi/4.2-s*3.0
    V[:,2]+=amp*np.sin(ph); fl=np.clip((np.abs(WR[:,1])-1.7)/5.,0,1)*(WR[:,0]>0); V[:,2]+=fl*1.5*np.sin(t*1.1+.6)
    whale.data.vertices.foreach_set('co',V.astype('f').ravel()); whale.data.update()

# ---- fish school
fm=paint('fish',(.80,.86,.80),(.20,.42,.50),stroke=5,rim=.6,caus=2.)
b=B(); b.loft([[(x,.055*w_*math.cos(a),.13*w_*math.sin(a)) for a in np.linspace(0,2*math.pi,10,False)] for x,w_ in((.42,.1),(.3,.7),(.1,1),(-.12,.8),(-.32,.25),(-.36,.2))]); b.add([(-.33,.006,.03),(-.33,.006,-.03),(-.62,0,.19),(-.52,0,0),(-.62,0,-.19)],[(0,2,3),(0,3,1),(1,3,4)]); b.add([(.08,0,.11),(-.12,0,.10),(-.10,0,.21)],[(0,1,2)]); f0o=b.obj('fish',fm)
fish=[f0o]+[bpy.data.objects.new('f%d'%i,f0o.data) for i in range(219)]
for o in fish[1:]: S.collection.objects.link(o)
fr_=rng.random((220,6))
def school(t):
    def pos(tt):
        a=fr_[:,0]*2*math.pi+tt*(.50+.10*fr_[:,3]); R=6.5+3.4*fr_[:,1]+.5*np.sin(tt*.7+6*fr_[:,2])
        cx,cy,cz=5+1.7*tt,11.,1.4+.12*tt
        return np.stack([cx+R*np.cos(a),cy+R*.75*np.sin(a),cz+2.8*(fr_[:,2]-.5)+1.5*np.sin(a+.8)+.25*np.sin(tt*1.6+9*fr_[:,4])],1)
    p,q_=pos(t),pos(t+.05)
    for i,o in enumerate(fish):
        d=Vector(q_[i]-p[i]); o.location=p[i]; e=d.to_track_quat('X','Z').to_euler(); e.z+=.22*math.sin(t*11+30*fr_[i,5]); o.rotation_euler=e; o.scale=[.50+.42*fr_[i,4]]*3

# ---- drowned city, far below
rb=B()
for i in range(46):
    x=rng.uniform(-230,330); y=rng.uniform(70,420); ww=rng.uniform(7,15); top=-22-rng.uniform(0,34)-(y<130)*8; h=70; tilt=Euler((rng.normal(0,.05),rng.normal(0,.06),rng.uniform(0,1.5))).to_matrix()
    c0=np.array((x,y,top-h)); rb.box(c0,(ww,ww*.8,h),(.25,.29,.27),M=tilt)
    for fl in range(9):
        z=h-3-fl*6
        rb.box(c0+np.array(tilt)@np.array((0,0,z)),(ww*1.04,ww*.84,.55),(.34,.36,.31),M=tilt)
        for k in range(5): 
            if rng.random()<.8: rb.box(c0+np.array(tilt)@np.array((ww*(-.72+.36*k),-ww*.8,z-3.1)),(ww*.11,.25,1.7),(.02,.035,.05),M=tilt)
    for k in range(3): rb.box(c0+np.array(tilt)@np.array((*rng.uniform(-.6,.6,2)*ww,h+rng.uniform(.5,3))),rng.uniform(.6,3.5,3),(.28,.30,.27),M=tilt)
rb.obj('ruins',paint('ruin',(1,1,1),stroke=.16,vcol=True,moss=(.16,.30,.17),rim=.15,rough=.3),smooth=False)

# ---- the great submarine. local: bow at x=0, hull runs to -x
ark=empty('ark'); L_=820.
def sec(x):  # half width, half height, centre z at distance d behind the bow
    d=-x; k=min(1,d/150); r=(1-(1-k)**2.3)**.62 if d>0 else 0; tail=np.clip((L_-d)/200,0.04,1)**.6
    return 40*r*tail+.3,46*r*tail+.3,-6*(1-r)
def surf(x,zf):  # zf in -1..1 -> y,z on hull
    a,h,cz=sec(x); n=2.7; return a*(1-abs(zf)**n)**(1/n),cz+h*zf
b=B(); rings=[]
for x in -np.concatenate([np.linspace(0,1,8)**2*60,np.linspace(75,L_,42)]):
    a,h,cz=sec(x); th=np.linspace(0,2*math.pi,72,False); n=2/2.7
    rings.append(np.stack([np.full(72,x),a*np.sign(np.cos(th))*np.abs(np.cos(th))**n,cz+h*np.sign(np.sin(th))*np.abs(np.sin(th))**n],1))
b.loft(rings)
C=b.C[0]; zf=(b.V[0][:,2]+6)/46; hi=np.array([.20,.29,.32]); lo=np.array([.12,.06,.045]); f=np.clip((zf+.55)/.75,0,1)[:,None]; C[:,:3]=lo+(hi-lo)*f
def strip(zf0,prot,hz,col,x0=-3,x1=-L_*.9,step=9.):   # ledge following the hull, both sides
    for s_ in(1,-1):
        rg=[]
        for x in np.arange(x0,x1,-step):
            y,z=surf(x,zf0); y+=prot; rg.append([(x,s_*(y-2.5),z-hz),(x,s_*y,z-hz),(x,s_*y,z+hz),(x,s_*(y-2.5),z+hz)])
        b.loft(rg,col)
for z,p,hz in((.62,1.6,.7),(.44,1.3,.5),(.26,1.3,.5),(.06,2.4,1.1),(-.16,1.,.45),(-.36,1.,.45),(-.56,1.8,.9)): strip(z,p,hz,(.46,.52,.48) if z>0 else (.22,.13,.09))
for x in np.arange(-14,-700,-19.):            # frames / buttresses
    for s_ in(1,-1):
        for z0,z1 in((-.56,-.16),(.06,.62)):
            pts=[surf(x,z) for z in np.linspace(z0,z1,7)]
            b.loft([[(x+dx,s_*(y+oy),z) for dx,oy in((-.5,-1),(.5,-1),(.5,1.),(-.5,1.))] for y,z in pts],(.36,.42,.40) if z0>0 else (.18,.10,.07))
for i in range(260):                          # patches welded on the lower hull
    x=-rng.uniform(15,480); z0=rng.uniform(-.8,.0); y,z=surf(x,z0)
    for s_ in(1,-1): b.box((x,s_*(y+.1),z),(rng.uniform(1.,3.6),.5,rng.uniform(.8,2.4)),[(.30,.15,.08),(.14,.10,.09),(.24,.20,.16)][i%3])
for i in range(70):                           # pipes along the poor decks
    x=-rng.uniform(20,450); z0=rng.uniform(-.75,-.1); y,z=surf(x,z0)
    for s_ in(1,-1): b.tube((x,s_*(y+1),z),(x-rng.uniform(10,40),s_*(surf(x-25,z0)[0]+1),z),.45,k=8,col=(.13,.09,.08))
# upper city: stepped terraces, glass domes, masts
for (x,ln,wd,h,z) in((-150,75,24,9,40),(-160,58,19,8,52),(-168,42,14,8,63),(-172,20,9,9,74),(-330,70,24,9,40),(-335,48,17,9,52),(-338,24,10,10,64),(-500,80,22,9,40)):
    rg=[]
    for k in(-1,1): rg.append([(x+(ln-(k+1)*2)*math.copysign(abs(math.cos(a))**.5,math.cos(a)),(wd-(k+1))*math.copysign(abs(math.sin(a))**.5,math.sin(a)),z+k*h/1.4) for a in np.linspace(0,2*math.pi,32,False)])
    b.loft(rg,(.52,.58,.54)); 
for x,y,z,h in((-172,0,82,34),(-164,4,80,20),(-338,0,72,30),(-120,0,46,16),(-505,0,48,22)): b.tube((x,y,z),(x,y,z+h),.7,.25,8,(.30,.34,.34)); b.tube((x-6,y,z+h*.6),(x+6,y,z+h*.6),.3,k=6,col=(.30,.34,.34))
for s_ in(1,-1): # bow planes and anchor eye
    b.loft([[(-95+dx*(1-q_*.4)-q_*10,s_*(38+34*q_),-4+dz*(1-q_*.5)) for dx,dz in((14,0),(5,2.2),(-13,0),(5,-2.2))] for q_ in(0,.5,1)],(.42,.48,.46))
    y,z=surf(-26,.3); b.ball((-26,s_*(y-.6),z),(3.6,1.6,3.6),18,(.10,.12,.12))
b.obj('arkhull',paint('ark',(1,1,1),stroke=.13,rough=.26,vcol=True,ark=True,moss=(.13,.25,.15),rim=.5,caus=.5),ark)
b=B() # windows: rich gold on top, thinning to a few red-dim bulbs at the bottom
rows=[(.80,3.8,.95,1.5,1.3,3.2),(.70,3.8,.95,1.5,1.3,3.),(.53,4.2,.92,1.35,1.2,2.5),(.35,4.6,.85,1.2,1.1,2.),(.16,5.5,.7,.95,.9,1.4),(-.05,7,.42,.7,.7,.9),(-.26,9,.26,.75,.75,1.7),(-.46,12,.2,.7,.7,1.5),(-.66,16,.14,.7,.7,1.4)]
for z0,sp_,p,hx,hz,e in rows:
    for x in np.arange(-10,-760,-sp_):
        for s_ in(1,-1):
            if rng.random()>p: continue
            y,z=surf(x,z0); nrm=np.array([0,1,0]); e1=e*rng.uniform(.55,1.15); col=np.array([1.,.60,.20]) if z0>-.1 else np.array([.95,.30,.10])
            b.box((x,s_*(y+.05),z),(hx,.45,hz),col*e1)
for (x,ln,wd,z) in((-150,75,24,40),(-160,58,19,52),(-168,42,14,63),(-172,20,9,74),(-330,70,24,40),(-335,48,17,52),(-338,24,10,64),(-500,80,22,40)):
    for r_ in(-2.4,1.6):
        for xx in np.arange(-ln*.8,ln*.8,3.4):
            for s_ in(1,-1):
                if rng.random()<.93: b.box((x+xx,s_*(wd-.7),z+r_),(1.15,.55,1.1),np.array([1.,.66,.26])*3.2*rng.uniform(.6,1.15))
        for yy in np.arange(-wd*.6,wd*.6,3.4): b.box((x+ln-1.,yy,z+r_),(.8,1.15,1.1),np.array([1.,.66,.26])*3.)
for x,z,r in((-100,42,12),(-245,42,17),(-412,42,15)): b.ball((x,0,z),(r,r,r*.95),22,(1.1,.72,.30))   # garden domes
for s_ in(1,-1): y,z=surf(-26,.3); b.ball((-24.5,s_*(y+.7),z),(2.4,1.2,2.4),16,(5.,3.4,1.6))
b.obj('arkwin',glow('arkwin',(1,1,1),1.,ark=True,vcol=True),ark)
b=B()
for x,r in((-100,12),(-245,17),(-412,15)):
    for a in np.linspace(0,math.pi,7)[1:-1]: 
        b.loft([[(x+(r+.2+o1)*math.cos(p),(r+.2+o1)*math.sin(p)*math.cos(a)+o2,42+(r+.2+o1)*.95*math.sin(p)*math.sin(a)) for o1,o2 in((0,-.3),(.5,0),(0,.3))] for p in np.linspace(0,math.pi,16)],(.3,.36,.35))
b.obj('ribs',bpy.data.materials['ark'],ark)

print('built',len(bpy.data.objects),flush=True)
for f in range(f0,f1,step):
    t=f/FPS; T0=time.time()
    for u in uni['t']: u.outputs[0].default_value=t
    for u in uni['ark']: u.outputs[0].default_value=max(1e-4,ark_vis(t))
    p,rq=camera(t); cam.location=p; cam.rotation_mode='QUATERNION'; cam.rotation_quaternion=rq
    hs.location,hs.rotation_euler=hunter(t); prop.rotation_euler=(t*9,0,0)
    eyes.scale=(1,1,1) ; school(t); swim(t); whale.location,whale.rotation_euler=whale_at(t); ark.location,ark.rotation_euler=ark_at(t)
    if os.path.exists(f'{out}/{f:04d}.exr'): continue
    S.render.filepath=f'{out}/{f:04d}.tmp.exr'; bpy.ops.render.render(write_still=True); os.rename(f'{out}/{f:04d}.tmp.exr',f'{out}/{f:04d}.exr')
    print(f,round(time.time()-T0,1),flush=True)
