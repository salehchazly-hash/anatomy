# The Leviathan, scenes 1-2 (The Shore, 0:00-0:50): timing, camera and actor paths. Everything is a function of film time t.
import math
from mathutils import Vector
W,H,FPS,DUR=1920,1080,24,50.
FOV=math.radians(50); SUN=(-.35,-.30,.89)
SHOTS=[('1a',0),('1b',5),('1c',11),('1d',17),('2a',23),('2b',31),('2c',37),('2d',45)]
def ss(a,b,t): x=min(1,max(0,(t-a)/(b-a))); return x*x*x*(x*(6*x-15)+10)
def lerp(a,b,x): return Vector(a)*(1-x)+Vector(b)*x
def shot(t):
    i=max(k for k,(_,s) in enumerate(SHOTS) if s<=t+1e-6); return SHOTS[i][0],t-SHOTS[i][1]
def gz(x,y):  # ground height: beach rising inland, dunes from y=110
    return max(-3.,.03*y)+ss(110,170,y)*(3.5+1.5*math.sin(x*.045)+1.*math.sin(x*.11+y*.06))
XR=-130.; DX=450.                                   # runners' lane; the hatch set of shot 1a
OX=[0,-3,2.5,-6,5,-1.5]; LAG=[0,-2.6,-1.4,-5.2,-4.,-7.]; RH=[1.68,1.60,1.74,1.55,1.70,1.62]; RW=[.92,.84,1.02,.80,.95,.88]
def ry(i,t): return -6+5.2*(t-3.2)+LAG[i]
def ship_x(t): return -330+6.*t
SHIP_Y=-90.
def ship_vis(t):                                     # the hull arrives out of the fog in 2a: lights first
    return .55+.45*ss(24.5,29.5,t) if t<31 else 1.
def zayd(t):                                         # where Zayd stands in each shot (x,y)
    s,tl=shot(t)
    if s=='2d': return XR,150+6*(1-math.exp(-tl*1.1))/1.1
    if s=='1a': return DX-.4,-16.2+5*max(0,tl-3.0)
    return XR,ry(0,t)
HAR=(XR+6,40.)
def hatch2(t): return Vector((ship_x(t)-150,SHIP_Y+33.3,2.4))
def camera(t):
    s,tl=shot(t); zx,zy=zayd(t); sway=Vector((.10*math.sin(t*.7),.06*math.sin(t*.9),.07*math.sin(t*1.1)))
    if s=='1a': p=Vector((DX+.25,-19.6+.25*tl,2.15)); g=Vector((DX,-6,1.5))
    elif s=='1b': k=ss(0,6,tl); p=lerp((XR+30,ry(0,5)+16,9),(XR+40,ry(0,11)+22,15),k); g=Vector((XR-2,ry(0,t)-5,1.))
    elif s=='1c':
        k=ss(0,6,tl); z=gz(zx,zy); p=Vector((zx,zy,z))+lerp((1.9,2.6,1.35),(1.4,1.9,1.4),k)+Vector((0,0,.025*math.cos(2*6.283*2.6*t)))
        g=Vector((zx+.02,zy+.1,z+1.28))
    elif s=='1d': k=ss(0,6,tl); p=lerp((XR+12.5,132,gz(XR+12.5,132)+.8),(XR+12,130,gz(XR+12,130)+.45),k); g=lerp((XR,98,2.5),(XR+1,104,3.2),k)
    elif s=='2a':
        k=ss(.3,8,tl); z=gz(zx,zy); p=lerp((XR-5,zy+8,z+1.9),(XR-18,zy+22,z+4.5),k); g=lerp((zx,zy,z+1.3),(XR+45,-80,10),ss(.6,5.5,tl))
    elif s=='2b': k=ss(0,6,tl); hx,hy=HAR; z=gz(hx,hy); p=lerp((hx+6.6,hy-6.1,z+1.45),(hx+6,hy-5.5,z+1.7),k); g=Vector((hx-4,hy+11.8,z+2.1))
    elif s=='2c': h=hatch2(t); p=Vector((hatch2(37).x+54,-46.5,2.1+.25*math.sin(t*1.3))); g=h+Vector((6*(1-tl/8),-1,1+2.5*(1-tl/8)))
    else: z=gz(zx,zy); k=ss(0,5,tl); p=Vector((zx,zy,z))+lerp((1.7,-3.9,1.05),(1.0,-2.5,1.3),k); g=Vector((zx,zy+.15,z+1.42))
    p+=sway*(0 if s=='1c' else 1); return p,(g-p).to_track_quat('-Z','Y')
def dark(t):   # the picture darkens only while the ship fills it
    return ss(24.5,30,t)*(1-.6*ss(30.9,31.1,t))+.6*ss(36.9,37.1,t)*(1-.5*ss(44.9,45.1,t))
def outside(t): return 0. if shot(t)[0]=='1a' else 1.   # rays and mist only in open air
def fade(t): return 1.
