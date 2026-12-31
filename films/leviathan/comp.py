# usage: comp.py exrdir pngdir f...   haze, light shafts, drifting specks, brush pass, bloom, grain
import os; os.environ['OPENCV_IO_ENABLE_OPENEXR']='1'
import cv2,sys,math,numpy as np
from scipy.ndimage import gaussian_filter
import bpy
from mathutils import Vector
import importlib; globals().update({k:v for k,v in vars(importlib.import_module(os.environ.get('CAM','cam'))).items() if k[0]!='_'})   # CAM=cam2 paints scenes 3-5
cv2.setNumThreads(1)
rs=np.random.default_rng(3)
noise=gaussian_filter(rs.random((512,512)),6,mode='wrap').astype('f'); noise=(noise-noise.mean())/noise.std()
n1=gaussian_filter(rs.random(4096),5,mode='wrap'); n1=(n1-n1.mean())/n1.std()
specks=rs.random((2600,3)); ssz=rs.random(2600)
def load(fn):
    import OpenEXR
    ch=OpenEXR.File(fn).channels(); return ch['RGBA'].pixels.astype('f') if 'RGBA' in ch else np.stack([ch[c].pixels for c in 'RGBA'],2).astype('f')
def samp(u,v): return cv2.remap(noise,(u%512).astype('f'),(v%512).astype('f'),cv2.INTER_LINEAR,borderMode=cv2.BORDER_WRAP)
def smooth(a,b,x): x=np.clip((x-a)/(b-a),0,1); return x*x*(3-2*x)
def kuwahara(img,r):
    best=None; k=(r+1,r+1); L=img.mean(2); num=0; den=0
    m=cv2.blur(img,k); mm=cv2.blur(L*L,k)-cv2.blur(L,k)**2; o=r//2
    for dx,dy in((o,o),(-o,o),(o,-o),(-o,-o),(int(o*1.4),0),(-int(o*1.4),0),(0,int(o*1.4)),(0,-int(o*1.4))):
        M=np.float32([[1,0,dx],[0,1,dy]]); s=(img.shape[1],img.shape[0])
        a=cv2.warpAffine(m,M,s,borderMode=cv2.BORDER_REPLICATE); v=cv2.warpAffine(mm,M,s,borderMode=cv2.BORDER_REPLICATE)
        w=1/(1e-5+np.maximum(v,0))**2; num=num+a*w[...,None]; den=den+w
    return num/den[...,None]
def comp(rgba,t,bw=0.):
    h,w=rgba.shape[:2]; k=w/1920; rgb=rgba[...,:3].astype('f'); A=np.clip(rgba[...,3],0,1).astype('f')
    p,q=camera(t); R=np.array(q.to_matrix()); f=(w/2)/math.tan(FOV/2)
    X,Y=np.meshgrid(np.arange(w)+.5-w/2,h/2-np.arange(h)-.5); d=np.stack([X,Y,np.full_like(X,-f)],2); d/=np.linalg.norm(d,axis=2,keepdims=True); d=(d@R.T).astype('f')
    up=d[...,2]; az=d[...,0]+.5*d[...,1]   # smooth in every direction: arctan2 leaves a seam when the camera looks down -y
    wob=samp(az*140+40+t*1.2,up*200+t*.7)*.035+samp(az*420,up*560-t*2)*.016
    u=up+wob+(-az)*.10
    stops=[-.3,-.02,.06,.22,.6]; cols=np.array([(.30,.43,.45),(.34,.47,.48),(.46,.58,.57),(.56,.67,.63),(.48,.61,.62)])   # fog over a grey sea
    bg=np.stack([np.interp(u,stops,cols[:,i]) for i in range(3)],2).astype('f')
    # rays fan out from a sun above the frame
    vs=Vector((-.30,.80,.95)).normalized(); c=R.T@np.array(vs); sx,sy=c[0]/-c[2]*f,c[1]/-c[2]*f
    dx,dy=X-sx,sy-Y; ang=np.arctan2(dx,dy); dist=np.hypot(dx,dy)/w
    N=lambda s,o:np.interp((ang*s+o)%4000,np.arange(4096),n1)
    ray=smooth(.1,2.2,N(330,900+t*3)+.55*N(900,2000-t*5)+.3*N(140,300+t*1.5))*np.exp(-np.maximum(dist-.15,0)*2.3)*smooth(-.45,.15,up)
    ray=ray[...,None]*np.array([.36,.50,.36],'f')
    out=outside(t); dk=dark(t)
    bg=bg*np.array([1-.30*dk,1-.24*dk,1-.18*dk],'f'); ray=ray*.6*out; bg*=(1+.08*samp(d[...,0]*90+t*.8,up*260+d[...,1]*40)+.05*samp(d[...,0]*300-t,up*700))[...,None]
    img=rgb+bg*(1-A)[...,None]+ray*A[...,None]*.22
    # painted strokes, coarser on far things
    img=np.maximum(np.nan_to_num(img,posinf=8.),0)  # upscaling can undershoot below zero beside bright windows
    lo=np.log1p(img*6); far=kuwahara(lo,max(2,int(round(11*k)))); near=kuwahara(lo,max(2,int(round(4*k))))
    m=smooth(.0,.10,A)[...,None]; img=np.expm1(far*(1-m)+near*m)/6
    # drifting specks with depth and soft focus
    box=np.array([46,46,30]); P=(specks*box+np.array([.25*t,.1*t,-.18*t])-np.array(p))%box-np.array([23,0,15]); lay=np.zeros((h,w),'f')
    V=P@R; z=-V[:,2]
    for (x_,y_,_),zz,ss_ in zip(V,z,ssz):
        if zz<1.2: continue
        px,py=x_/zz*f+w/2,h/2-y_/zz*f; focus=abs(1/zz-1/12)*26*k; rad=max(.8*k,(.010+.014*ss_)*f/zz)+focus; 
        if rad>40*k or not(-rad<px<w+rad and -rad<py<h+rad): continue
        i=int(math.ceil(rad*2)); x0,y0=int(px),int(py); ya,yb,xa,xb=max(0,y0-i),min(h,y0+i+1),max(0,x0-i),min(w,x0+i+1)
        if ya>=yb or xa>=xb: continue
        yy,xx=np.ogrid[ya:yb,xa:xb]; e=min(1.,(1.3*k/rad)**1.3)*math.exp(-zz/22)*min(1,(zz-1.2)/2)
        lay[ya:yb,xa:xb]+=e*np.exp(-(((xx-px)**2+(yy-py)**2)/(rad*.8)**2))
    img+=lay[...,None]*(np.array([.42,.60,.50],'f')*.22*out)
    br=np.maximum(img-.62,0); br=np.minimum(br,3); sm=cv2.resize(br,(w//4,h//4),interpolation=cv2.INTER_AREA)
    bl=sum(cv2.GaussianBlur(sm,(0,0),s_*k)*w_ for s_,w_ in((3,.5),(9,.32),(26,.22))); img+=cv2.resize(bl,(w,h))
    img*=(1-.42*smooth(.35,1.15,np.hypot(X/w*1.55,Y/h*1.35)))[...,None]
    x=img*1.12*fade(t); x=(x*(2.51*x+.03))/(x*(2.43*x+.59)+.14); x=np.clip(x,0,1)**(1/2.2)
    g=np.random.default_rng(int(t*1000)+1).normal(0,.011,(h,w)).astype('f')[...,None]
    return (np.clip(x+g,0,1)*255+.5).astype('u1')
if __name__=='__main__':
    os.makedirs(sys.argv[2],exist_ok=True)
    for f in sys.argv[3:]:
        e=load(f'{sys.argv[1]}/{int(f):04d}.exr')
        cv2.imwrite(f'{sys.argv[2]}/{int(f):04d}.png',comp(cv2.resize(e,(W,H),interpolation=cv2.INTER_CUBIC) if e.shape[1]<W and len(sys.argv)<99 and os.environ.get('UP') else e,int(f)/FPS)[...,::-1])
