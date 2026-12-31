# The Leviathan, scenes 3-5 (twelve vials, the fall, the last line): timing and cameras. t=0 here is 0:50 in the film.
import math
from mathutils import Vector
from cam import W,H,FPS,FOV,SUN,ss,lerp,gz,XR,DX,OX,LAG,RH,RW
DUR=124.
SHOTS=[('3a',0),('3b',6),('3c',12),('3d',18),('3e',22),('3f',27),('3g',34),('4a',39),('4b',45),('4c',53),('4d',58),('4e',64),('4f',71),('4g',78),
       ('5a',82),('5b',89),('5c',96),('5d',101),('5e',106),('5f',113),('5g',117),('end',124)]
OI=Vector((2000,0,0)); OS=Vector((2000,100,0)); ON=Vector((2000,200,0))    # ruin interior, ship interior, the nest
def shot(t):
    i=max(k for k,(_,s) in enumerate(SHOTS[:-1]) if s<=t+1e-6); return SHOTS[i][0],t-SHOTS[i][1]
def dur(s): i=[k for k,(n,_) in enumerate(SHOTS) if n==s][0]; return SHOTS[i+1][1]-SHOTS[i][1]
SHIP_Y=-60.; HY=33.3                                 # the ship runs close in for the pickup
def ship_x(t):
    s,tl=shot(t); return XR+150+{'4a':-70,'4b':-70,'4d':-45,'4e':-22,'5e':40-33}.get(s,-400)+6*tl
def rope_end(t): return Vector((ship_x(t)-188,SHIP_Y+HY+3.97,.1))
def ship_vis(t): return 1.
def zayd(t):                                         # Zayd's ground position in the open-air shots
    s,tl=shot(t)
    if s=='4a': return XR,152-5.5*tl
    if s=='4b': return XR,124-5.5*tl
    if s=='4e': return XR,8.3+7.7*math.exp(-tl*2.2)+5.5*max(0,tl-5.3)
    if s=='5e':
        k=min(1,tl/5.3); g=max(0,tl-5.5); return XR-1+3*k+6*g,-9-13.1*k
    return XR,0.
def outside(t): return 1. if shot(t)[0] in('4a','4b','4d','4e','5e') else 0.
def dark(t):
    s,tl=shot(t); return {'4b':.8*ss(1,5,tl),'4d':.5,'4e':.6,'5e':.7}.get(s,0.)
def fade(t):
    s,tl=shot(t); return {'3a':ss(0,.8,tl),'4g':1-ss(2.3,3.1,tl),'5a':ss(0,1.2,tl),'5f':1.,'5g':ss(0,.5,tl)*(1-ss(6.2,7,tl))}.get(s,1.)
def camera(t):
    s,tl=shot(t); k=ss(0,dur(s),tl); zx,zy=zayd(t); z=gz(zx,zy); V=Vector; sway=V((.08*math.sin(t*.7),.05*math.sin(t*.9),.05*math.sin(t*1.1)))
    if s=='3a': p=OI+lerp((3.9,-2.8,1.8),(3.5,-2.5,1.7),k); g=OI+lerp((-2.5,.5,1.5),(-.3,1.2,1.4),k)
    elif s=='3b': p=OI+lerp((3.9,.5,2.0),(3.3,.7,1.75),k); g=OI+V((1.6,1.25,1.05))
    elif s=='3c': p=OI+lerp((3.6,-.9,1.45),(3.2,-.6,1.5),k); g=OI+V((1.7,.6,1.45))
    elif s=='3d': p=OS+lerp((2.4,-.3,.55),(1.9,.1,.5),k); g=OS+V((0,.75,.22))
    elif s=='3e': p=OI+lerp((3.2,-.9,1.5),(3.0,-.7,1.5),k); g=OI+V((1.65,.6,1.4))
    elif s=='3f': p=OI+lerp((3.3,.7,1.75),(3.0,.85,1.6),k); g=OI+V((1.6,1.25,1.05))
    elif s=='3g': p=OI+lerp((3.6,2.6,1.65),(2.6,2.0,1.6),k); g=OI+V((-4.5,-.95,1.55))
    elif s=='4a': p=V((zx+.7,zy-3.4,z+1.25)); g=V((zx,zy,z+1.3)); sway*=0
    elif s=='4b': p=V((XR+8,58,gz(XR+8,58)+.55)); g=lerp((XR,120,3),(XR+4,140,5),k)
    elif s=='4c': p=OI+lerp((1.4,-3.1,1.9),(1.0,-3.0,2.0),k); g=OI+V((-2.6,-1,.5))
    elif s=='4d': y0=42-5.6*tl; p=V((XR+4,y0+7,gz(XR+4,y0+7)+2.4)); g=V((XR-6,-22,2.5))
    elif s=='4e': p=lerp((XR+2.6,2.6,1.0),(XR+1.8,3.6,1.3),k); g=V((XR,8.3,gz(XR,8.3)+1.35))
    elif s=='4f': p=OI+lerp((1.2,-3.1,1.1),(.8,-2.9,1.3),k); g=OI+V((-3.0,-.9,1.75))
    elif s=='4g':
        a=.06*math.exp(-max(0,tl-.6)*3)*(tl>.6); p=OI+V((.8+a*math.sin(tl*47),-2.9,1.3+a*math.sin(tl*61))); g=OI+V((-3.0,-.9,1.75-2.6*ss(.7,2.5,tl)))
    elif s=='5a': p=ON+lerp((-2.3,-1.9,1.0),(-1.8,-1.6,1.3),k); g=ON+lerp((.5,.8,.4),(1.0,1.5,.8),k)
    elif s=='5b': p=ON+lerp((2.7,4.0,.5),(2.3,3.6,.6),k); g=ON+V((.9,1.7,.95))
    elif s=='5c': p=ON+lerp((2.3,3.1,1.1),(2.1,2.9,1.15),k); g=ON+V((1.0,1.75,1.2))
    elif s=='5d': p=ON+lerp((2.6,.2,1.1),(2.3,.4,1.15),k); g=ON+V((1.0,1.5,.9))
    elif s=='5e': p=V((XR+11+4*max(0,tl-5.5),-27,1.0+.12*math.sin(t*1.4))); g=V((zx,zy,1.1))
    elif s=='5f': p=V((DX+.25,-18.8,2.1)); g=V((DX,-6,1.4)); sway*=0
    else: p=OS+V((6,0,0))+lerp((-1.5,-1.9,1.35),(-1.25,-1.7,1.4),k); g=OS+V((6.5,.6,1.25))
    if s[0]!='4' or s in('4c','4f','4g'): sway*=.3
    p=p+sway; return p,(g-p).to_track_quat('-Z','Y')
