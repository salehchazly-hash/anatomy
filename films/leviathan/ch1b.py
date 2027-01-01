# The Leviathan, scenes 3-5: the ruin, the swarm, the nest, the last line. usage: ch1b.py outdir scale samples f0 f1 step
# Reuses the whole shore world from shore.py (everything above its frame loop) and adds three indoor sets far off at x=2000.
AMB=['(.05,.09,.11,1)','(.34,.48,.50,1)']
_s=open('shore.py').read().split("print('built'")[0].replace("__file__.replace('shore.py','scene.py')","'scene.py'").replace("'(.05,.09,.11,1),(.34,.48,.50,1)'","AMB[0]+','+AMB[1]")
exec(_s)
import cam2; globals().update({k:v for k,v in vars(cam2).items() if k[0]!='_'})
src=src.replace(AMB[0]+','+AMB[1],'(.012,.02,.028,1),(.07,.11,.12,1)'); exec(src[src.index('def paint('):src.index('class B:')])   # indoor paint: dim ambient
def P(n,c1,c2=None,**k): return paint(n,c1,c2,stroke=k.pop('stroke',4),caus=0,**k)
E=lambda *a:Euler(a).to_matrix(); R_=np.random.default_rng(11)
def light(col,wt,r=.15):
    d=bpy.data.lights.new('l','POINT'); d.energy=wt; d.color=col; d.shadow_soft_size=r; o=bpy.data.objects.new('l',d); S.collection.objects.link(o); return o
def inst(o,n):
    r=[o]+[bpy.data.objects.new(o.name+str(i),o.data) for i in range(1,n)]
    for x in r[1:]: S.collection.objects.link(x)
    return r

# ---- the ruin, inside: a dispensary. room x -4.5..4.5, y -3.5..3.5, door in the left wall
wallm=paint('wall',(1,1,1),stroke=1.2,vcol=True,rough=.3,rim=.1,dim=.72,caus=0); woodm=paint('wood2',(1,1,1),stroke=2.5,vcol=True,rim=.1,dim=.7,caus=0)
steel2=P('steel2',(.34,.40,.43),(.24,.29,.32),rim=.4); vialm=glow('vial',(1.,.58,.16),.85); stalkm=glow('stalk',(1,1,1),1.,vcol=True)
b=B(); wc=(.33,.38,.37)
for c,h in(((0,3.6,1.7),(4.7,.1,1.8)),((0,-3.6,1.7),(4.7,.1,1.8)),((4.6,0,1.7),(.1,3.6,1.8)),((-4.6,-2.6,1.7),(.1,1.0,1.8)),((-4.6,1.65,1.7),(.1,1.95,1.8)),((-4.6,-.95,2.95),(.1,.65,.55))): b.box(OI+V3(*c),h,wc)
b.box(OI+V3(0,0,3.5),(4.7,3.7,.1),(.20,.23,.23))
for h in((.16,.03,.55),(.55,.03,.16)): b.box(OI+V3(-1.2,3.48,2.2),h,(.60,.62,.55))          # the faded cross
for i in range(14): b.box(OI+V3(R_.uniform(-4,4),3.49,R_.uniform(.3,3)),(R_.uniform(.2,.7),.02,R_.uniform(.15,.5)),(.25,.29,.29))
for i in range(16): x=R_.uniform(.7,4); b.box(OI+V3(x,3.3,[.5,1.1,1.7,2.3][i%4]+.12),(R_.uniform(.05,.12),.08,.1),(.38,.42,.40))   # dusty jars
b.obj('ruinwalls',wallm,smooth=False)
b=B(); wd=lambda:tuple(np.array((.26,.19,.12))*R_.uniform(.75,1.15))
for x in(-2.45,.3,2.9): b.box(OI+V3(x,0,3.25),(.11,3.6,.14),wd())
for x in(.5,2.3,4.1): b.box(OI+V3(x,3.3,1.2),(.04,.2,1.2),wd())
for z in(.5,1.1,1.7,2.3): b.box(OI+V3(2.3,3.3,z),(1.85,.2,.025),wd())
b.box(OI+V3(-3.2,2.6,.5),(.9,.25,.03),wd(),M=E(0,.5,0)); b.box(OI+V3(1.6,1.3,.45),(1.1,.4,.45),wd())
XA=[-4.5,-3.3,-2.45,-1.6,-1.2]; RA={}
for j in range(14):
    y=-3.25+.5*j; a=-1.2 if 3<=j<=6 else -4.5; b.box(OI+V3((a+4.5)/2,y,-.05),((4.5-a)/2,.24,.05),wd())
b.obj('ruinwood',woodm,smooth=False)
for j in range(3,7):                                                                           # the rotten planks, each its own object
    for c in range(4):
        q=B(); q.box((0,0,0),((XA[c+1]-XA[c])/2-.01,.24,.05),tuple(np.array((.20,.16,.11))*R_.uniform(.8,1.1))); o=q.obj('rot',woodm,smooth=False); o.location=OI+V3((XA[c]+XA[c+1])/2,-3.25+.5*j,-.05); RA[(j-3,c)]=(o,o.location.copy(),R_.uniform(-1,1,3))
b=B(); b.box(OI+V3(0,0,-3),(6,5,2.85)); b.obj('pit',black,smooth=False)
CS=OI+V3(1.6,1.3,.9); VX=[-.36+.0655*k for k in range(12)]                                    # the steel case and its twelve vials
b=B(); b.box(CS+V3(0,0,.02),(.44,.17,.02))
for c,h in(((0,.16,.12),(.44,.012,.12)),((0,-.16,.12),(.44,.012,.12)),((.43,0,.12),(.012,.17,.12)),((-.43,0,.12),(.012,.17,.12))): b.box(CS+V3(*c),h)
b.obj('case',steel2,smooth=False)
b=B(); b.box((0,-.17,0),(.45,.175,.015)); b.box((0,-.345,-.04),(.05,.012,.03)); lid=b.obj('lid',steel2,smooth=False); lid.location=CS+V3(0,.17,.255)
b=B()
for k in range(12):
    if k!=7: b.tube(CS+V3(VX[k],0,.05),CS+V3(VX[k],0,.19),.024,k=10)
b.obj('vials',vialm); b=B(); b.tube((0,0,-.07),(0,0,.07),.024,k=10); vial1=b.obj('vial1',vialm); SLOT=CS+V3(VX[7],0,.12)

# ---- inside the ship: Maryam's corner of the bottom deck (3d) and the hatch room (5g)
b=B(); sc=(.12,.15,.16)
for c,h in(((3,0,-.1),(8,3,.1)),((3,1.6,1.6),(8,.1,1.7)),((3,-3,1.6),(8,.1,1.7)),((3,0,3.3),(8,3,.1)),((-5,0,1.6),(.1,3,1.7)),((11,0,1.6),(.1,3,1.7))): b.box(OS+V3(*c),h,sc)
for x in np.arange(-4,11,1.5): b.box(OS+V3(x,1.45,1.6),(.08,.08,1.7),(.09,.11,.12))
for z,r in((2.5,.09),(2.75,.05)): b.tube(OS+V3(-5,1.38,z),OS+V3(11,1.38,z),r,k=10,col=(.24,.13,.08))
b.box(OS+V3(0,.75,.03),(.36,.8,.03),(.30,.25,.20)); b.obj('shipin',paint('shipin',(1,1,1),stroke=1.5,vcol=True,rim=.2,dim=.7,caus=0),smooth=False)
b=B(); b.tube(OS+V3(.55,.95,0),OS+V3(.55,.95,.11),.05,.055,12); b.obj('cup',steel2)
b=B(); b.ball(OS+V3(-.6,1.2,.22),(.05,.05,.07),10); b.obj('mlamp',warm); ml=light((1,.55,.2),18); ml.location=OS+V3(-.5,.9,.5)
b=B(); b.ball(OS+V3(6.4,1.45,2.3),(.07,.05,.09),10); b.obj('rbulb',glow('rbulb',(1,.2,.07),3.)); rl=light((1,.25,.1),90,.2); rl.location=OS+V3(6.4,1.0,2.2)

# ---- the nest under the ruin: rock hollow, a crack of daylight, hundreds of empty shells, one green stalk
cave=paint('cave',(1,1,1),stroke=.8,vcol=True,rough=.3,rim=.15,dim=.7,caus=0)
b=B(); b.ball(ON+V3(0,0,-2.6),(9,9,2.8),30,(.20,.21,.19))
for a in np.linspace(0,2*pi,13)[:-1]: r=R_.uniform(2.2,3.2); b.ball(ON+V3(8*math.cos(a),8*math.sin(a),1.2),(r,r,r*1.3),18,(.15,.17,.17))
b.obj('nest',cave); b=B()
for c,h in(((0,-3.4,3.9),(8,3.85,.3)),((0,4.75,3.9),(8,4.,.3)),((-4.6,.6,3.9),(3.4,.2,.3)),((5.1,.6,3.9),(2.9,.2,.3))): b.box(ON+V3(*c),h,(.13,.15,.15))
for i in range(9): x=R_.uniform(-3,4); y=R_.uniform(-2,3); b.tube(ON+V3(x,y,3.6),ON+V3(x+R_.uniform(-.3,.3),y,3.6-R_.uniform(.4,1.3)),.03,.008,6,(.20,.16,.12))
b.obj('nestroof',cave,smooth=False)
b=B(); b.ball(ON,(11,11,8),16); b.obj('dome',black).visible_shadow=False
b=B(); b.box(ON+V3(.5,.6,4.25),(1.7,.15,.02)); b.obj('crack',glow('crack',(.8,1.,.9),4.)).visible_shadow=False
m=bpy.data.materials.new('shaft'); m.use_nodes=True; q=N(m); q.n('ShaderNodeOutputMaterial',{0:q.n('ShaderNodeMixShader',{0:.03,1:q.n('ShaderNodeBsdfTransparent').outputs[0],2:q.n('ShaderNodeEmission',{0:(.70,.95,.85,1)}).outputs[0]}).outputs[0]})
b=B(); b.add([ON+V3(-1.2,.6,3.6),ON+V3(2.2,.6,3.6),ON+V3(3.62,1.81,.15),ON+V3(.22,1.81,.15)],[(0,1,2,3)]); b.obj('shaft',m,smooth=False).visible_shadow=False
b=B(); b.ball((0,0,0),(.5,.32,.22),12,x0=-1,x1=.15); shells=inst(b.obj('shell',paint('shell',(.66,.62,.50),(.50,.47,.38),stroke=6,caus=0,rim=.3)),340)
nfl=lambda x,y:-2.6+2.8*math.sqrt(max(0,1-(x*x+y*y)/81))
for o in shells:
    r=math.sqrt(R_.random())*5.2; a=R_.uniform(0,2*pi); x,y=r*math.cos(a),r*math.sin(a); s=R_.uniform(.25,.6); o.location=ON+V3(x,y,nfl(x,y)+.08*s+R_.uniform(0,.12)); o.scale=(s,s,s); o.rotation_euler=R_.uniform(-.6,.6,3)*np.array([1,1,5])
SB=ON+V3(1.0,1.8,nfl(1.,1.8)-.02); GR=(.22,.55,.12)
def stalk_mesh(b,o=V3(0,0,0),sc=1.):
    q=[o+V3(.10*(z/1.05)**2,0,z)*sc for z in np.linspace(0,1.05,7)]
    for i in range(6): b.tube(q[i],q[i+1],.014*sc,k=6,col=(.18,.45,.10))
    for i in range(9): b.ball(q[-1]+V3(.012*(-1)**i,0,-.02+.03*i)*sc,(.022*sc,.022*sc,.035*sc),8,(.50,.62,.16))
    for sg,z in((1,.35),(-1,.55)): b.loft([[tuple(o+V3(sg*u_*.30,w_,z+.22*u_-.25*u_*u_)*sc) for w_ in(-.022*(1-u_),.022*(1-u_))] for u_ in np.linspace(0,1,5)],GR,cap=False)
b=B(); stalk_mesh(b); stalk=b.obj('stalkobj',stalkm)

# ---- the swarm: many legs, two pale eyes each
b=B(); b.ball((0,0,.16),(.2,.33,.13),12); b.ball((0,-.36,.15),(.13,.12,.10),10)
for sg in(1,-1):
    for yy in(-.2,0,.2): b.tube((sg*.15,yy,.16),(sg*.42,yy-.05,.30),.03,k=6); b.tube((sg*.42,yy-.05,.30),(sg*.62,yy-.1,0),.03,.012,6)
NB=240; bugs=inst(b.obj('bug',skin),NB); b=B()
for sg in(1,-1): b.ball((sg*.07,-.46,.19),(.035,.03,.045),8)
beyes=inst(b.obj('beye',glow('beye',(.9,.95,.8),.9)),NB); br=R_.random((NB,5))
def swarm(s,tl,t):
    cfg={'4b':(178-7.5*max(0,tl-1.),XR+30,90,40),'4e':(100-7*tl,XR+35,90,40),'5e':(max(1.5,26-5*tl),XR+5,70,40),'5f':(max(-8.8,6-9*tl),DX,9,12)}.get(s)
    for i in range(NB):
        o,e=bugs[i],beyes[i]
        if cfg:
            f,xc,wd_,dp=cfg; y=f+br[i,0]**1.6*dp; y=max(y,1.5+br[i,0]*6) if s=='5e' else y; x=xc+(br[i,1]-.5)*wd_+1.5*math.sin(t*1.3+i)
            z=max(gz(x,y),-.25)+.05*abs(math.sin(t*17+i)); sc=(.8+.6*br[i,2])*(1.7 if s!='5f' else 1.)
        if not cfg or y>178 or (s=='4b' and tl<1.): z=-50; x=y=0; sc=1
        for q in(o,e): q.location=(x,y,z); q.rotation_euler=(0,0,.3*math.sin(t*9+i*2.1)); q.scale=(sc,sc,sc)

# ---- actors
def tl_(o,H,wp): return Matrix.Rotation(-o[1],3,'Z')@(V3(*wp)-V3(*o[0]))/(H/1.8)       # a world point in a figure's own frame
def Zm(pos,yaw,**kw):
    global ZP; ZP=(V3(*pos),yaw); leaf=kw.pop('leaf',False); o=man('zayd',pos,yaw,RH[0],RW[0],rope=kw.pop('rope',True),lamp=True,**kw)
    if leaf: b=B(); stalk_mesh(b,V3(.0,-.21,1.02+kw.get('hz',0)),.42); dyn.append(b.obj('leaf',stalkm,o))
    return o
def Hm(pos,yaw,**kw): return man('harith',pos,yaw,2.10,1.32,shoulder=1.35,head=.80,neck=.9,eye=kw.pop('eye',.5),stance=.17,**kw)
ZH=lambda wp:tl_(ZP_,RH[0],wp)
def rope_line(pts,r=.02):
    b=B()
    for i in range(len(pts)-1): b.tube(pts[i],pts[i+1],r,k=6)
    dyn.append(b.obj('ropeline',ropem))
def bird(p,yaw,flap):
    b=B(); c=(.42,.38,.33); b.ball((0,0,0),(.045,.075,.045),10,c); b.ball((0,-.075,.03),.034,10,c); b.tube((0,-.10,.03),(0,-.14,.025),.01,.001,6,(.7,.5,.2)); b.box((0,.10,.0),(.02,.045,.006),c)
    for sg in(1,-1): b.add([(sg*.03,-.04,.02),(sg*.03,.05,.02),(sg*(.03+.13*math.cos(flap)),.03,.02+.13*math.sin(flap))],[(0,1,2)],(.30,.27,.24))
    o=b.obj('bird',P('birdm',(1,1,1),vcol=True,dim=.8) if 'birdm' not in bpy.data.materials else bpy.data.materials['birdm']); o.location=p; o.rotation_euler=(0,0,yaw); dyn.append(o)
P0,P1=OI+V3(-4.3,-.95,0),OI+V3(1.6,.55,0); HOLE=OI+V3(-2.45,-1.,0)
def actors2(t):
    global ZP,ZP_
    s,tl=shot(t)
    for o in dyn:
        me=o.data; bpy.data.objects.remove(o)
        if me: bpy.data.meshes.remove(me)
    dyn.clear(); ZP=None; a_lid=0.; vp=SLOT; broke=s in('4f','4g') or (s=='4c' and tl>1.3); st_=(SB,(0,0,0)); stalk_on=s in('5a','5b','5c','5d')
    for o in [room,door]+spl: o.hide_render=s!='5f'
    for o in spl+peb+mound: o.hide_render=True
    ml.hide_render=s!='3d'; rl.hide_render=s!='5g'
    for (j,c),(o,l0,rr) in RA.items():
        u=max(0,tl-.6) if s=='4g' else 0; hole=broke and j in(1,2) and c in(1,2)
        o.location=l0+V3(0,0,-4.9*u*u-(60 if hole else 0)); o.rotation_euler=tuple(rr*2.5*u)
    if s=='3a':
        k=ss(.4,5.2,tl); d=(P1-P0).length*k; p=P0.lerp(P1,k); Zm(p,1.82+(pi-1.82)*ss(4.2,5.6,tl),**run(2*pi*d/.56,.42*min(1,6*k*(1-k)),RW[0]))
    elif s in('3b','3c','3e','3f','3g'):
        yaw=pi; kw=dict(lean=(0,-.2)); ZP_=(P1,yaw); a_lid=-1.9; R=CS+V3(.3,-.32,.02); L=CS+V3(-.4,-.32,.02); look=0.; eye=1.05
        if s=='3b': a_lid=-1.9*ss(1.,2.6,tl); R=(CS+V3(.28,.17-.34*math.cos(a_lid),.255-.34*math.sin(a_lid))) if tl<2.9 else R; eye=1.05+.3*ss(2.2,3.,tl)
        if s=='3c': k=ss(.3,2.2,tl); yaw=pi-.5*ss(0,1.2,tl); vp=SLOT.lerp(OI+V3(2.0,.8,1.55),k); R=vp; look=-.55*k; eye=1.2; kw=dict(lean=(0,-.2*(1-k)))
        if s=='3e':
            kk=ss(.4,1.4,tl)*(1-ss(2.6,3.4,tl)); yaw=2.64+.96*kk; look=-.55+2.*kk; vp=(OI+V3(1.85,.72,1.22)).lerp(OI+V3(1.72,.62,1.22),ss(3.6,4.2,tl)); R=vp; kw={}; eye=1.2-.25*ss(3.6,4.2,tl)
            if tl>4.2: vp=V3(0,0,-50)
        if s=='3f':
            k=ss(0,1.3,tl); vp=(OI+V3(1.72,.62,1.22)).lerp(SLOT,k); R=vp+V3(0,0,.04); kc=min(1,max(0,(tl-1.6)/3.2))
            if tl>1.5: R=CS+V3(VX[11]+(VX[0]-VX[11])*kc,-.02,.33-.05*abs(math.sin(pi*12*kc)))
            a_lid=-1.9*(1-ss(5.,6.,tl))
            if tl>4.9: R=CS+V3(.2,.17-.34*math.cos(a_lid),.27-.34*math.sin(a_lid)); L=CS+V3(-.2,-.17,.28) if tl>6 else L
        ZP_=(P1,yaw); Zm(P1,yaw,look=look,eye=eye,R=ZH(R),L=ZH(L),Rb=(-.5,.3,-1),Lb=(.5,.3,-1),**kw)
        if s=='3g': hp=OI+V3(-4.35,-.95,0); Hm(hp,pi/2,look=.36-.12*ss(2.5,3.5,tl),eye=.5-.1*ss(2.5,3.5,tl),L=V3(.42,-.19,1.05),Lb=(.3,.2,-1),pole=(V3(.44,-.20,0),V3(.40,-.18,1.95)))
    elif s=='3d':
        o=man('maryam',OS+V3(0,.15,.14),0,1.0,.95,head=1.45,look=1.15,eye=.32+.06*math.sin(tl*1.2)); o.rotation_euler=(-pi/2,0,0)
    elif s in('4a','4b','4d'):
        for i in range(6):
            if s=='4d' and i==0: continue
            y=(152 if s=='4a' else 124)-5.5*tl-LAG[i] if s!='4d' else 40-5.6*tl-LAG[i]*.6; x=XR+OX[i]; kw=run(2*pi*2.9*t+i*1.3,1.,RW[i])
            if i==0 and s=='4a': kw['R']=V3(-.02,-.20-.17*max(0,math.sin(2*pi*t/.7))**2,1.20); kw['Rb']=(-.3,.2,-1)
            (Zm if i==0 else lambda p,yw,**k_:man('r%d'%i,p,yw,RH[i],RW[i],**k_))((x,y,gz(x,y)),0.,eye=1.1,**kw)
    elif s=='4c':
        k=min(1,tl/1.3); u=max(0,tl-1.3); x=-3.7+1.25*k; dz=-.8*min(1,u/.22)**2; fall=u>0
        kw=run(2*pi*1.5*tl,.4*(1-fall),1.32);
        if fall: kw=dict(feet=((-.42,.86),(0,.07)),L=V3(.45,-.35,.92),R=V3(-.45,-.3,.92),Lb=(1,0,.3),Rb=(-1,0,.3),lean=(0,-.18))
        a=1.45*min(1,u/.5); pl=(V3(.44,-.20,0),V3(.40,-.18,1.95)) if not fall else (V3(.5,-.5,.85),V3(.5+2*math.sin(a)*.2,-.5-1.9*math.sin(a),.85+1.9*math.cos(a)))
        if not fall: kw['L']=V3(.42,-.19,1.05); kw['Lb']=(.3,.2,-1)
        Hm(OI+V3(x,-1.,dz),pi/2,eye=.5+.45*min(1,u*4),pole=pl,**kw)
    elif s=='4e':
        zx,zy=zayd(t); k=ss(3.,4.4,tl); a=min(1,7.7*2.2*math.exp(-tl*2.2)/5.5) if tl<3 else min(1,max(0,tl-5.2)*3); d=(7.7*(1-math.exp(-tl*2.2)) if tl<5.2 else 7.7+5.5*(tl-5.2))
        Zm((zx,zy,gz(zx,zy)),pi*k,look=.6*ss(1.5,2.2,tl)*(1-ss(2.6,3.2,tl))+1.2*ss(2.7,3.4,tl)*(1-k),eye=1.1+.2*ss(2.7,3.4,tl),**run(2*pi*2.9/5.5*d,a,RW[0]))
        for i in range(1,6): x,y=XR+OX[i]*1.4,22-5.6*tl-LAG[i]; man('r%d'%i,(x,y,max(gz(x,y),-.9)),0.,RH[i],RW[i],**run(2*pi*2.9*t+i*1.3,1.,RW[i]))
    elif s in('4f','4g'):
        u=max(0,tl-.6) if s=='4g' else 0; dz=-4.9*u*u; rise=.45*ss(2.6,6.8,tl) if s=='4f' else .45
        k=min(1,tl/1.) if s=='4f' else 1; zp=OI+V3(-4.4+.5*k,-1.,dz); ZP_=(zp,pi/2); thrown=s=='4g' or tl>2.2; h=math.sin(2*pi*tl*1.1)
        if k<1: Zm(zp,pi/2,**run(2*pi*2.8*tl,1-k*.6,RW[0]))
        elif not thrown: Zm(zp,pi/2,rope=tl<1.6,R=V3(-.25,-.3,1.3+.9*ss(1.,1.6,tl)),L=V3(.2,-.3,1.2),look=0,eye=1.15)
        else:
            hw=zp+V3(.42,0,1.25+.16*h+(.5*u if u else 0)); Zm(zp,pi/2,rope=False,lean=(0,.22+.05*h),feet=((-.28,.07),(.16,.07)),hz=-.08,R=ZH(hw+V3(0,-.05,.06)),L=ZH(hw+V3(0,.05,-.06)),Rb=(-.6,.2,-1),Lb=(.6,.2,-1),eye=1.15)
            hh=HOLE+V3(-.12,0,-.8+rise+1.72+dz); rope_line([hw,OI+V3(-2.58,-1,3.12),OI+V3(-2.32,-1,3.12),hh] if not u else [hw,hw.lerp(hh,.5)+V3(0,0,-.3),hh])
        hk=dict(feet=((-.42,.86-rise),(0,.07)),lean=(0,-.12))
        if thrown: hk.update(L=V3(.02,-.14,1.80),R=V3(-.10,-.14,1.68),Lb=(1,.2,-.2),Rb=(-1,.2,-.2))
        else: hk.update(L=V3(.45,-.35,.92),R=V3(-.45,-.3,.92),Lb=(1,0,.3),Rb=(-1,0,.3))
        Hm(HOLE+V3(0,0,-.8+rise+dz),-pi/2,eye=.9,look=-.3,**hk)
    elif s in('5a','5b','5c','5d'):
        Hm(ON+V3(-2.6,.6,nfl(-2.6,.6)),pi/2,hz=-.52,feet=((-.62,.07),(-.55,.07)),lean=(0,.16),look=.3,eye=.6)
        za,zb=ON+V3(-.4,.1,nfl(-.4,.1)),ON+V3(.42,1.02,nfl(.42,1.02)); yw=yaw_of(.58,.78)
        if s=='5a': k=ss(2.,5.,tl); Zm(za,yw-.6*(1-k),hz=-.45*(1-k),lean=(0,-.3*(1-k)),look=.8*math.sin(tl*.9)*k,eye=1.1)
        if s=='5b': k=ss(1.,4.,tl); Zm(za.lerp(zb,k),yw,eye=1.05+.4*ss(2.2,3.,tl),**run(2*pi*2.2*k,.3*min(1,6*k*(1-k)),RW[0]))
        if s=='5c': Zm(zb,yw,eye=1.4,lean=(0,-.06))
        if s=='5d':
            k=ss(.2,1.6,tl)*(1-ss(2.2,3.4,tl)); ZP_=(zb,yw); g=SB+V3(.01,0,.32); st=tl>1.9; hw=g.lerp(zb+V3(.12,.16,1.15),ss(2.2,3.4,tl)) if st else (zb+V3(.2,.1,.8)).lerp(g,ss(.2,1.6,tl))
            Zm(zb,yw,hz=-.3*k,lean=(0,-.3*k),R=ZH(hw),Rb=(-.6,.2,-1),eye=1.3,leaf=tl>3.5)
            if st: st_=(hw-V3(0,0,.32)*(1-ss(2.2,3.4,tl)),(-.5*ss(1.9,2.6,tl),0,0)); stalk_on=tl<=3.5
        if s=='5c':
            H_=SB+V3(.10,0,1.12); C_=ON+V3(.6,.6,3.5); perch=1.<=tl<=3.2
            if perch: bird(H_+V3(0,0,.03+.01*abs(math.sin(tl*9))),.8+.5*math.sin(tl*2.3),-1.25)
            else: k=ss(0,1.,tl) if tl<1 else 1-ss(3.2,4.3,tl); p=C_.lerp(H_,k)+V3(.5*math.sin(k*pi),-.3*math.sin(k*pi),.25*math.sin(k*pi)); bird(p,2.,1.1*math.sin(tl*38))
            if tl<4.4 and perch: st_=(SB,(0,.10+.02*math.sin(tl*7),0))
    elif s=='5e':
        zx,zy=zayd(t); g=tl>5.5; z=max(gz(zx,zy),-.75); zp=V3(zx,zy,z); yw=yaw_of(3,-13.1) if not g else pi/2*.6; ZP_=(zp,yw); re=rope_end(t); kw=run(2*pi*1.5*tl,.45,RW[0])
        kw['R']=ZH(re+V3(0,0,.15)) if tl>4.6 else None; kw['Rb']=(-.6,.2,-1)
        if kw['R'] is None: kw.pop('R')
        Zm(zp,yw,leaf=True,eye=1.15,**{**kw,'lean':(-.12,-.25-.2*g)})
        hp=zp+Matrix.Rotation(yw,3,'Z')@V3(.52,.05,0); hk=run(2*pi*1.5*tl+2,.3,1.32); hk['R']=tl_((hp,yw),2.1,zp+V3(0,0,1.33*.93)+Matrix.Rotation(yw,3,'Z')@V3(-.12,0,0)); hk['Rb']=(0,.3,1); hk['lean']=(-.2,-.2)
        Hm(hp,yw,eye=.6,**hk)
    elif s=='5g':
        Zm(OS+V3(5.6,.95,0),.25,leaf=True,lean=(0,-.1),hz=-.04,eye=.95,look=.2)
        lk=-.55*ss(1.,1.8,tl)*(1-ss(4.2,4.9,tl))+1.3*ss(4.4,5.4,tl); Hm(OS+V3(7.25,.95,0),-.5,lean=(0,-.22),hz=-.1,look=lk,eye=.5+.28*ss(1.6,2.2,tl)*(1-ss(4.2,4.8,tl)),L=V3(.2,-.25,.62),R=V3(-.2,-.25,.62))
    if s=='5f': k=ss(1.2,2.5,tl); door.rotation_euler=(-1.78*(1-k),0,0)
    lid.rotation_euler=(a_lid,0,0); vial1.location=vp; vial1.rotation_euler=(0,0,0)
    stalk.location,stalk.rotation_euler=st_ if stalk_on else (V3(0,0,-50),(0,0,0))
    zl.hide_render=ZP is None
    if ZP: zl.location=ZP[0]+Matrix.Rotation(ZP[1],3,'Z')@V3(.2,-.9,.7); zl.data.energy=3 if outside(t) else 60; zl.data.shadow_soft_size=.12
    swarm(s,tl,t)
ZP=ZP_=None
print('built',len(bpy.data.objects),flush=True)
cam.rotation_mode='QUATERNION'
for f in (map(int,os.environ['FR'].split()) if 'FR' in os.environ else range(f0,f1,step)):   # FR='84 228' renders just those frames
    t=f/FPS; T0=time.time()
    if os.path.exists(f'{out}/{f:04d}.exr'): continue
    for u in uni['t']: u.outputs[0].default_value=t
    for u in uni['ark']: u.outputs[0].default_value=1.
    cam.location,cam.rotation_quaternion=camera(t); ark.location=(ship_x(t),SHIP_Y,0)
    for k,o in enumerate(foams): o.location=(8*math.sin(t*.2+k),-1.5-5.5*k+2.6*math.sin(t*.7+k*1.7),0)
    actors2(t); ind=not outside(t); sh=shot(t)[0]   # indoors the stroke shader fills the frame and is slow: half size, lamp light only, denoise where two lights mix
    S.cycles.use_denoising=sh in('5a','5b','5c','5d','5g'); S.render.resolution_percentage=50 if ind else scale; sun.hide_render=ind and sh[0]!='5'
    exec(os.environ.get('HOOK','')); T1=time.time(); S.render.filepath=f'{out}/{f:04d}.tmp.exr'; bpy.ops.render.render(write_still=True); os.rename(f'{out}/{f:04d}.tmp.exr',f'{out}/{f:04d}.exr')
    print(f,round(time.time()-T0,1),'build',round(T1-T0,1),flush=True)
