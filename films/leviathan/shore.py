# The Leviathan, scenes 1-2: the shore. usage: shore.py outdir scale samples f0 f1 step
import math
HZ=140.  # fog: distance at which things fade to 37%
src=open(__file__.replace('shore.py','scene.py')).read().split("# ---- hunter's boat")[0]
src=src.replace('330. if ark else 250.','HZ*2.4 if ark else HZ').replace('420. if ark else 250.','HZ*4 if ark else HZ*2.5')
src=src.replace('(.012,.045,.075,1),(.20,.50,.55,1)','(.05,.09,.11,1),(.34,.48,.50,1)')   # daylight fog, not deep water
exec(src)
V3=lambda *a:Vector(a); pi=math.pi
sun.data.energy=1.5; sun.data.color=(.90,.97,.92)
def P(n,c1,c2=None,**k): return paint(n,c1,c2,stroke=k.pop('stroke',4),caus=0,**k)
skin=P('skin',(.050,.062,.080),(.030,.038,.052),stroke=5,rough=.22,rim=1.1)
steel=P('steel',(.30,.37,.40),(.22,.28,.31),rim=.5); ropem=P('rope',(.80,.38,.13),(.62,.27,.09)); black=glow('black',(.003,.005,.007),1.)
W1=glow('eye',(1,1,.95),1.05); warm=glow('warm',(1,.62,.24),3.); foam=glow('foam',(.62,.72,.70),1.); foama=glow('foama',(.50,.60,.60),1.,ark=True)

# ---- figures: rebuilt every frame so they can move (kit's fig() only makes still poses)
dyn=[]
def limb(b,p,q,r0,r1): b.tube(p,q,r0,r1,12); b.ball(p,r0,12); b.ball(q,r1,12)
def ik(a,c,l1,l2,bend):
    d=c-a; L=max(.05,min(d.length,(l1+l2)*.995)); u=d.normalized(); x=(l1*l1-l2*l2+L*L)/(2*L); h=math.sqrt(max(0,l1*l1-x*x)); b=bend-u*bend.dot(u); return a+u*x+b.normalized()*h,a+u*L
def man(nm,pos,yaw=0.,H=1.8,w=1.,belly=1.,lean=(0,0),head=1.,neck=1.,look=0.,L=None,R=None,Lb=(1,.3,-.4),Rb=(-1,.3,-.4),stance=.13,eye=1.,feet=((0,.07),(0,.07)),hz=0.,shoulder=1.,rope=False,pole=None,lamp=False):
    """faces -y locally; L is local +x. Positions in units of a 1.8 m body."""
    s=H/1.8; head*=1.22; o=empty(nm); o.location=pos; o.rotation_euler=(0,0,yaw); o.scale=(s,s,s); dyn.append(o); b=B(); lx,ly=lean; up=V3(0,0,hz)
    hip=V3(0,0,.86)+up; chest=V3(lx*.6,ly*.6,1.26)+up; nk=V3(lx*.85,ly*.85,1.46)+up; hd=V3(lx*1.15,ly*1.25,1.46+.075*neck+.17*head)+up
    pts=[(hip+V3(0,0,-.08),.10*w,.09),(hip,.155*w,.12*belly),(hip.lerp(chest,.4),.150*w*(.6+.4*belly),.115*belly),(chest,.185*w*shoulder,.12*(.7+.3*belly)),(chest.lerp(nk,.6),.165*w*shoulder,.10),(nk,.075*w,.065),(hd,.060*w**.5,.055)]
    dens=[]
    for i in range(len(pts)-1):
        for k in range(5):
            u=k/5; u=u*u*(3-2*u); dens.append((pts[i][0].lerp(pts[i+1][0],k/5),pts[i][1]*(1-u)+pts[i+1][1]*u,pts[i][2]*(1-u)+pts[i+1][2]*u))
    b.loft([[tuple(c+V3(a_*math.cos(t),d_*math.sin(t),0)) for t in np.linspace(0,2*pi,20,False)] for c,a_,d_ in dens])
    b.ball(hd,(.165*head,.165*head,.185*head),24)
    for sg,(fy,fz) in((1,feet[0]),(-1,feet[1])):
        h=hip+V3(sg*.085*w,0,-.02); kn,ft=ik(h,V3(sg*stance*w**.5,fy,fz),.42,.42,V3(sg*.25,-1,0))
        limb(b,h,kn,.088*w**.7,.066*w**.6); limb(b,kn,ft,.066*w**.6,.045*w**.5); b.ball(ft+V3(sg*.012,-.06,-.03),(.052*w**.4,.115,.042),12)
    hands=[]
    for sg,tgt,bd in((1,L,Lb),(-1,R,Rb)):
        sh=chest+V3(sg*.175*w*shoulder,0,.08); tgt=V3(*tgt) if tgt is not None else V3(lx*.5+sg*.27*w**.6,-.05,.80+hz)
        el,hn=ik(sh,tgt,.29,.29,V3(*bd)); limb(b,sh,el,.062*w**.8,.047*w**.7); limb(b,el,hn,.047*w**.7,.034*w**.5); b.ball(hn,.05*w**.4,12); hands.append(hn)
    dyn.append(b.obj(nm+'_b',skin,o)); e=B()
    for sg in(1,-1):
        a=-pi/2+look+sg*.36; r_=.158*head; e.ball(hd+V3(r_*math.cos(a),r_*math.sin(a),.015),(.036*head,.022,.056*head*eye),12)
    dyn.append(e.obj(nm+'_e',W1,o))
    if rope:   # Zayd's coil, over the right shoulder and across the chest
        b=B(); q=[V3(.20*math.cos(a),.165*math.sin(a)+ly*.6*(.26-.30*math.cos(a))/.4,1.12+hz+.30*math.cos(a+pi)) for a in np.linspace(0,2*pi,25)]
        for off in(0,.035,.07):
            for i in range(24): b.tube(q[i]+V3(0,0,off),q[i+1]+V3(0,0,off),.02,k=6)
        dyn.append(b.obj(nm+'_r',ropem,o))
    if lamp: b=B(); b.ball(hip+V3(.2,-.1,-.05),(.04,.04,.065),10); dyn.append(b.obj(nm+'_l',warm,o))
    if pole:   # Harith's hooked pole, planted by his right foot
        b=B(); p0,p1=pole; d=(p1-p0).normalized(); n_=d.cross(V3(0,1,0)); n_=n_.normalized() if n_.length>.1 else V3(1,0,0); b.tube(p0,p1,.022,k=8); q=[p1+n_*(.13-.13*math.cos(a))+d*(.13*math.sin(a)) for a in np.linspace(0,pi*1.15,9)]
        for i in range(8): b.tube(q[i],q[i+1],.02,.018 if i<7 else .004,k=6)
        dyn.append(b.obj(nm+'_p',steel,o))
    return o
def run(ph,amp=1.,w=1.):
    f=[]; th=[ph,ph+pi]
    for a in th: f.append((-.36*amp*math.cos(a),.07+.24*amp*max(0,-math.sin(a))))
    rest=lambda sg:V3(sg*.27*w**.6,-.05,.80)
    hand=lambda sg,a:rest(sg).lerp(V3(sg*.24,.26*math.cos(a),.98-.12*math.cos(a)),amp)
    return dict(feet=f,L=hand(1,th[0]),R=hand(-1,th[1]),Lb=(.6,1,-.3),Rb=(-.6,1,-.3),hz=amp*(-.07+.035*math.cos(2*ph)),lean=(0,-.24*amp))
yaw_of=lambda dx,dy:math.atan2(dx,-dy)

# ---- ground, sea, surf
b=B(); xs=np.arange(-720,721,6.); ys=np.arange(-100,424,4.); nx=len(xs)
V=np.array([(x,y,gz(x,y)) for y in ys for x in xs]); wet=np.clip((V[:,1]-1)/14,0,1)[:,None]; dune=np.clip((V[:,1]-110)/60,0,1)[:,None]
C=np.array([.17,.20,.19])*(1-wet)+wet*(np.array([.40,.40,.34])*(1-dune)+np.array([.46,.44,.36])*dune)
b.add(V,[(j*nx+i,j*nx+i+1,(j+1)*nx+i+1,(j+1)*nx+i) for j in range(len(ys)-1) for i in range(nx-1)]); b.C[0][:,:3]=C
b.obj('ground',paint('sand',(1,1,1),stroke=.5,rough=.2,vcol=True,rim=.15,dim=.74,caus=0))
b=B(); b.add([(-2500,-2500,0),(2500,-2500,0),(2500,2,0),(-2500,2,0)],[(0,1,2,3)]); b.obj('sea',paint('sea',(.065,.125,.135),(.04,.09,.10),stroke=.16,rough=.5,rim=.12,caus=0),smooth=False)
foams=[]
for k in range(4):
    b=B(); b.loft([[(x,y0+dy,.04+.02*k) for dy in(-.5-.25*math.sin(x*.21+k),.5+.3*math.sin(x*.13+2*k))] for x in np.arange(-720,721,3.) for y0 in[1.6*math.sin(x*.035+k*2.1)+.7*math.sin(x*.11+k)]],cap=False); foams.append(b.obj('foam%d'%k,foam,smooth=False))
b=B()   # headlands and the ruin with its faded cross
for cx in(-215,560):
    for i in range(9): r=rng.uniform(5,14); b.ball((cx+rng.uniform(-22,22),rng.uniform(-38,30),rng.uniform(-2,2)),(r*1.3,r,r*rng.uniform(.5,.9)),22,(.13,.16,.16))
rockm=paint('rock',(1,1,1),stroke=.35,vcol=True,rough=.3,rim=.2,dim=.7,caus=0); b.obj('rocks',rockm); b=B()
rx,ryy=XR-25,215.; rz=gz(rx,ryy)-.5
for c,h in(((0,3,4.5),(8,.5,5)),((-8,-1,3),(.5,4,3.5)),((8,0,2.2),(.5,3.5,2.7)),((-4.5,-5,1.2),(3.5,.4,1.7)),((5.5,-5,2.6),(2.5,.4,3.1)),((3,3.2,10),(2.4,.5,1.6)),((-6,3.1,9.6),(1.2,.5,.9))): b.box((rx+c[0],ryy+c[1],rz+c[2]),h,(.30,.33,.31))
for h in((.45,.12,1.5),(1.5,.12,.45)): b.box((rx+1.5,ryy+2.4,rz+6.6),h,(.52,.52,.46))
b.obj('ruin',rockm,smooth=False)

# ---- the Leviathan: awash, armoured, 640 m. local x along the hull, bow at +320, +y faces the shore
ark=empty('ark'); LS=320.
def sec(x): r=max(0,1-min(1,abs(x)/LS)**2.6)**.55; return 36*r+.2,40*r+.2,-8.
def surf(x,zf): a,h,cz=sec(x); n=2.7; return a*(1-abs(zf)**n)**(1/n),cz+h*zf
b=B(); th=np.linspace(0,2*pi,64,False); n=2/2.7
b.loft([np.stack([np.full(64,x),sec(x)[0]*np.sign(np.cos(th))*np.abs(np.cos(th))**n,-8+sec(x)[1]*np.sign(np.sin(th))*np.abs(np.sin(th))**n],1) for x in LS*np.sin(np.linspace(-pi/2,pi/2,64))])
zf=(b.V[0][:,2]+8)/40; f=np.clip((zf-.15)/.6,0,1)[:,None]; b.C[0][:,:3]=np.array([.10,.065,.05])*(1-f)+np.array([.13,.17,.19])*f
for z0,pr,hz_ in((.90,1.2,.5),(.80,1.6,.9),(.60,1.2,.5),(.42,2.2,1.1),(.28,1.,.45)):   # armour belts
    for s_ in(1,-1):
        rg=[]
        for x in np.arange(-300,301,10.): y,z=surf(x,z0); y+=pr; rg.append([(x,s_*(y-3),z-hz_),(x,s_*y,z-hz_),(x,s_*y,z+hz_),(x,s_*(y-3),z+hz_)])
        b.loft(rg,(.17,.21,.22) if z0>.5 else (.14,.10,.08))
for x in np.arange(-290,291,20.):                                                     # ribs
    for s_ in(1,-1):
        pts=[surf(x,z) for z in np.linspace(.18,.97,9)]; b.loft([[(x+dx,s_*(y+oy),z) for dx,oy in((-.9,-1),(.9,-1),(.9,1.3),(-.9,1.3))] for y,z in pts],(.10,.13,.14))
for i in range(300):                                                                  # welded plates
    x=rng.uniform(-290,290); z0=rng.uniform(.2,.95); y,z=surf(x,z0); b.box((x,rng.choice((1,-1))*(y+.1),z),(rng.uniform(1.5,5),.6,rng.uniform(1,3)),[(.19,.11,.07),(.09,.11,.12),(.16,.18,.18)][i%3])
b.box((-10,0,33),(215,8,3.2),(.11,.14,.15))                                           # spine
b.loft([[(60+lx_*math.copysign(abs(math.cos(a))**.6,math.cos(a)),ly_*math.copysign(abs(math.sin(a))**.6,math.sin(a)),z) for a in np.linspace(0,2*pi,28,False)] for lx_,ly_,z in((30,11,30),(28,10,44),(24,8.5,54),(22,7.5,57))],(.12,.15,.16))
for x,h in((66,22),(52,14),(74,9)): b.tube((x,0,57),(x,0,57+h),.9,.4,8,(.10,.12,.13))
hx_=-150.; hy_,_=surf(hx_,.26)                                                        # the open hatch: frame, fallen door, trailing rope
for c,h in(((0,.3,2.2),(2.9,.5,.35)),((-2.6,.3,0),(.35,.5,2.2)),((2.6,.3,0),(.35,.5,2.2))): b.box((hx_+c[0],hy_+c[1],2.4+c[2]),h,(.26,.30,.30))
b.box((hx_,hy_+1.9,.75),(2.2,1.9,.1),(.22,.26,.26),M=Euler((-.42,0,0)).to_matrix())
q=[V3(hx_-1.2,hy_+.3,1.2),V3(hx_-2.5,hy_+3.2,.5),V3(hx_-5,hy_+4.2,.12)]+[V3(hx_-5-3*i,hy_+4.2+.5*math.sin(i*.9),.10) for i in range(1,12)]
for i in range(len(q)-1): b.tube(q[i],q[i+1],.11,k=6,col=(.62,.52,.36))
b.obj('arkhull',paint('ark',(1,1,1),stroke=.45,rough=.26,vcol=True,ark=True,rim=.5,caus=0,dim=.62),ark)
b=B()   # one row of lit windows near the top, nothing lit below; a red bulb in the hatch
for x in np.arange(-270,285,5.2):
    for s_ in(1,-1):
        if rng.random()<.86: y,z=surf(x,.70); b.box((x,s_*(y+.05),z),(1.5,.5,1.25),np.array([1.,.60,.20])*3.*rng.uniform(.55,1.15))
for x in np.arange(40,84,6.):
    for s_ in(1,-1): b.box((x,s_*9.4,48),(1.6,.5,1.),np.array([1.,.66,.26])*3.)
b.box((hx_,hy_-.2,2.4),(2.3,.3,1.9),(.16,.03,.015)); b.ball((hx_,hy_+.1,3.9),(.28,.2,.28),10,(4.,.7,.3))
b.obj('arkwin',glow('arkwin',(1,1,1),1.,ark=True,vcol=True),ark)
b=B(); b.loft([[(x,surf(x,.2)[0]+dy+.5*math.sin(x*.23),.12) for dy in(.1,1.6+.8*math.sin(x*.4))] for x in np.arange(-310,311,4.)],cap=False); b.obj('wake',foama,ark,smooth=False)

# ---- shot 1a: the inside of the hatch (hidden in every other shot)
b=B();
for c,h in(((-7,-12,3),(5,.3,6)),((7,-12,3),(5,.3,6)),((0,-12,7.4),(2.1,.3,4)),((0,-12,-.3),(2.1,.3,.8)),((0,-17.5,.25),(7,5.5,.25)),((0,-17.5,4.4),(7,5.5,.3)),((-7,-17.5,2),(.3,5.5,3)),((7,-17.5,2),(.3,5.5,3))): b.box((DX+c[0],c[1],c[2]),h)
room=b.obj('room',black,smooth=False)
b=B(); b.box((0,0,1.5),(2.15,.08,1.5),(.20,.24,.25)); door=b.obj('door',paint('door',(1,1,1),stroke=1.5,vcol=True,rim=.3,caus=0,dim=.8),smooth=False); door.location=(DX,-11.55,.5)
b=B(); b.ball((0,0,0),(.07,.07,.05),8); spl=[b.obj('spl',foam)]+[None]*17
for i in range(1,18): spl[i]=bpy.data.objects.new('spl%d'%i,spl[0].data); S.collection.objects.link(spl[i])
sr=rng.random((18,4)); IN=[(-1.25,-14.6),(-.4,-16.2),(.55,-15.1),(1.35,-16.7),(-.9,-17.7),(.95,-18.0)]
# ---- shot 1d: grains that begin to hop
b=B(); b.ball((0,0,0),(1,1,.7),6); peb=[b.obj('peb',paint('peb',(.50,.48,.40),(.36,.35,.30),stroke=30,caus=0))]
for i in range(1,520): o=bpy.data.objects.new('peb%d'%i,peb[0].data); S.collection.objects.link(o); peb.append(o)
pr_=rng.random((520,6)); pc=V3(XR+11.8,130.2,0); pd=V3(-.33,-.94,0); pl=V3(.94,-.33,0)
b=B(); b.ball((0,0,0),(1,1,.35),14); mound=[b.obj('mound',paint('mnd',(.40,.40,.34),(.31,.31,.27),stroke=3,caus=0))]+[None]*4
for i in range(1,5): mound[i]=bpy.data.objects.new('m%d'%i,mound[0].data); S.collection.objects.link(mound[i])
zl=bpy.data.objects.new('zl',bpy.data.lights.new('zl','POINT')); zl.data.energy=3; zl.data.color=(1,.55,.2); zl.data.shadow_soft_size=.3; S.collection.objects.link(zl)

def actors(t):
    s,tl=shot(t); zx,zy=zayd(t)
    for o in dyn:
        me=o.data; bpy.data.objects.remove(o)
        if me: bpy.data.meshes.remove(me)
    dyn.clear(); inside=s=='1a'
    for o in [room,door]+spl: o.hide_render=not inside
    for o in peb+mound: o.hide_render=s!='1d'
    zp=V3(zx,zy,gz(zx,zy)); zf_=V3(0,1,0)
    if inside:
        k=min(1,max(0,(tl-.9)/.9))**2; door.rotation_euler=(-1.78*k+(.14*math.exp(-(tl-1.8)*4)*abs(math.sin((tl-1.8)*9)) if tl>1.8 else 0),0,0)
        for i,o in enumerate(spl):
            u=tl-1.8-.1*sr[i,3]; o.hide_render=bool(u<0 or u>1.3)
            o.location=(DX+(sr[i,0]-.5)*5+(sr[i,0]-.5)*3*u,-8.6+(sr[i,1]-.3)*3*u,max(0,(2.5+3*sr[i,2])*u-4.9*u*u)); o.scale=[max(.05,(.6+sr[i,2])*(1-u/1.3))]*3
        for i,(x,y0) in enumerate(IN):
            u=max(0,tl-(2.6+.3*[1,0,2,3,4,5][i])); y=y0+5.2*u; z=.5 if y<-12 else max(max(gz(0,y),-.3),.5-(y+12)*.2)
            a=min(1,u*3); turn=ss(1.3,2.3,tl); lk={1:(-pi+.75)*(1-turn),2:1.45*(1-turn),4:(pi-.6)*(1-turn)}.get(i,0.)
            o=man('r%d'%i,(DX+x,y,z),pi,RH[i],RW[i],look=lk,eye=1.15 if i==1 else 1.,rope=i==1,**run(2*pi*2.8*u+i*1.3,a,RW[i]))
            if i==1: zp=V3(DX+x,y,z)
    elif s!='2c':
        for i in range(6):
            if s=='2d' and i==0:
                d=6*(1-math.exp(-tl*1.1))/1.1; a=min(1,6*math.exp(-tl*1.1)/5.2); k=ss(1.3,2.7,tl); yw=pi-1.25*k; zf_=V3(math.sin(yw),-math.cos(yw),0)
                man('zayd',zp,yw,RH[0],RW[0],look=-1.5*k,eye=1.08+.3*ss(2.7,3.3,tl),rope=True,lamp=True,**run(2*pi*2.8/5.2*d,a,RW[0])); continue
            x,y=XR+OX[i],ry(i,t)
            if s=='2b': x,y=XR-6+OX[i],98+5.2*tl+LAG[i]
            if s=='2d': x,y=XR+OX[i]*1.6,zy+9+5.2*tl-LAG[i]
            ph=2*pi*2.8*t+i*1.3; kw=run(ph,1.,RW[i]); lk=0.
            if i==0 and s=='1c':   # he counts: the near hand taps each breath on the rope
                kw['R']=V3(-.02,-.20-.17*max(0,math.sin(2*pi*t/.8))**2,1.20); kw['Rb']=(-.3,.2,-1); lk=.25
            man('r%d'%i,(x,y,gz(x,y)),pi,RH[i],RW[i],look=lk,rope=i==0,lamp=i==0,eye=1.05,**kw)
        hx,hy=HAR if s in('2b','2d') else (XR+9,1.5); yw=1.2 if s=='2b' else pi-.5; k=ss(.6,1.9,tl) if s=='2b' else 0
        ld=Matrix.Rotation(-yw,3,'Z')@V3(-.2,1,.14).normalized(); g1=V3(.30,-.12,1.30)+ld*.30   # he swings the pole down to point inland, up the beach
        p0=V3(.44,-.20,0).lerp(g1-ld*.55,k); p1=V3(.40,-.18,2.42).lerp(g1+ld*1.85,k)
        man('harith',(hx,hy,gz(hx,hy)),yw,2.10,1.32,shoulder=1.35,head=.80,neck=.9,eye=.5,stance=.17,look=.1+.2*k,L=p0+(p1-p0)*(.5-.27*k),Lb=(.3,.2,-1),pole=(p0,p1))
    zl.location=zp+V3(0,0,.85)+zf_*.3-zf_.cross(V3(0,0,1))*.25; zl.hide_render=s=='2c'

print('built',len(bpy.data.objects),flush=True)
cam.rotation_mode='QUATERNION'
for f in range(f0,f1,step):
    t=f/FPS; T0=time.time()
    if os.path.exists(f'{out}/{f:04d}.exr'): continue
    for u in uni['t']: u.outputs[0].default_value=t
    for u in uni['ark']: u.outputs[0].default_value=max(1e-4,ship_vis(t))
    cam.location,cam.rotation_quaternion=camera(t); ark.location=(ship_x(t),SHIP_Y,0)
    for k,o in enumerate(foams): o.location=(8*math.sin(t*.2+k),-1.5-5.5*k+2.6*math.sin(t*.7+k*1.7),0)
    s,tl=shot(t); r=ss(.6,5.,tl)
    for i,o in enumerate(peb):
        d=.5+9*pr_[i,0]**1.3; q=pc+pd*d+pl*(pr_[i,1]-.5)*(1.2+.9*d); sz=.010+.028*pr_[i,2]; on=max(0,min(1,(r-pr_[i,3]*.8)*5))
        o.location=(q.x,q.y,gz(q.x,q.y)+sz*.5+on*(.02+.09*pr_[i,4])*abs(math.sin(t*(9+9*pr_[i,5])+40*pr_[i,3]))); o.scale=(sz,sz,sz)
    for i,o in enumerate(mound):
        q=pc+pd*(2.2+2.6*i)+pl*(1.6*math.sin(i*2.2)); rr=.5+.12*i; o.location=(q.x,q.y,gz(q.x,q.y)-.16+r*(.13+.012*math.sin(t*23+i))); o.scale=(rr,rr,rr)
    actors(t)
    S.render.filepath=f'{out}/{f:04d}.tmp.exr'; bpy.ops.render.render(write_still=True); os.rename(f'{out}/{f:04d}.tmp.exr',f'{out}/{f:04d}.exr')
    print(f,round(time.time()-T0,1),flush=True)
