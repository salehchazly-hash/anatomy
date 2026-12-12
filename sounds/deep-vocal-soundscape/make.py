# Deep vocal soundscape (run: python3 make.py, needs numpy; writes the WAV beside it): everything is built on a circular 60 s buffer (FFT filters,
# FFT reverb), so the reverb tail wraps and the file loops without a seam.
import numpy as np, wave
sr=48000; D=60; N=sr*D
rng=np.random.default_rng(11)
t=np.arange(N)/sr

def ss(x): x=np.clip(x,0,1); return x*x*(3-2*x)
def ramp(a,b,tt=t): return ss((tt-a)/(b-a))
def filt(x,g): n=len(x); return np.fft.irfft(np.fft.rfft(x)*g(np.fft.rfftfreq(n,1/sr)),n)
def noise(n,g): return filt(rng.standard_normal(n),g)
def sm(n,fc): x=noise(n,lambda f:np.exp(-(f/fc)**2)); return x/x.std()
def formants(f,Fs,Bs):
    g=1.0
    for Fi,Bi in zip(Fs,Bs): g=g/np.sqrt((1-(f/Fi)**2)**2+(f*Bi/Fi**2)**2)
    return g
def pan(x,p): a=(p+1)*np.pi/4; return np.stack([np.cos(a)*x,np.sin(a)*x])

HOP=256
def voice(f0,F1,F2,F3,tilt):
    """Glottal harmonics through slowly moving vocal-tract formants, plus breath noise."""
    n=len(f0); ph=2*np.pi*np.cumsum(f0)/sr; idx=np.arange(0,n,HOP); ar=np.arange(n)
    out=np.zeros(n)
    for k in range(1,int(4500/f0.max())+1):
        g=k**-tilt*formants(k*f0[idx],[F1[idx],F2[idx],F3[idx],3300,3900],[70,100,160,250,300])
        out+=np.interp(ar,idx,g)*np.sin(k*ph)
    asp=noise(n,lambda f:formants(f,[500,1100,2500],[200,250,350])*f/(f+400))
    out=out/out.std(); return out+0.05*asp/asp.std()

def drone(f,env,tilt):
    f0=f*(1+0.003*sm(N,2.5)+0.004*sm(N,0.15))          # jitter + slow drift
    m=np.clip(0.45+0.3*sm(N,0.08),0,1)                  # "oo" <-> "oh"
    v=voice(f0,300+230*m,780+220*m,2300+200*m,tilt)
    swell=0.55+0.45*np.clip(0.5+0.5*sm(N,0.09),0,1)     # overlapping breath-length swells
    return v*env*swell*(1+0.04*sm(N,5))

# --- reverb: ~4.5 s decaying diffuse noise, darker on top, slow onset (far away) ---
L=int(6.5*sr); tt=np.arange(L)/sr; ir=np.zeros((2,L))
for ch in range(2):
    for lo,hi,rt,g in [(0,250,5.0,1),(250,2000,4.3,1),(2000,24000,2.6,.5)]:
        ir[ch]+=g*noise(L,lambda f:((f>=lo)&(f<hi))*1.0)*np.exp(-6.91*tt/rt)
    ir[ch]*=(1-np.exp(-tt/0.06)); ir[ch]/=np.sqrt((ir[ch]**2).sum())
IRF=[np.fft.rfft(ir[c],N) for c in range(2)]
def rev(x): X=np.fft.rfft(x); return np.stack([np.fft.irfft(X*IRF[c],N) for c in range(2)])

# --- vocal drones (one pitch class only: no intervals, no melody) ---
D2=73.42
drones=( .35*pan(d1:=drone(D2,ramp(15,25)*(1-ramp(45,56)),1.3),-.2)+rev(d1)
       + .15*pan(d2:=drone(D2*2**(7/1200),ramp(27,35)*(1-ramp(44,54)),1.4),.35)+.8*rev(d2)
       + .5*rev(drone(2*D2*2**(-5/1200),ramp(30,38)*(1-ramp(43,52)),1.8)) )

# --- hollow distant calls with irregular tunnel echoes ---
cd=np.zeros((2,N)); cm=np.zeros(N)
for st,dur,cents,p,a in [(18.5,2.8,0,-.4,.7),(26.2,3.2,-18,.5,1),(33.7,2.6,12,-.6,.9),(40.3,3.4,-8,.3,1),(47.2,2.5,-25,0,.5)]:
    n=int(dur*sr); x=np.arange(n)/sr
    f0=2*D2*2**(cents/1200)*(1-0.02*x/dur)*(1+0.003*sm(n,3)); m=np.linspace(.1,.7,n)
    c=a*voice(f0,300+230*m,780+220*m,2300+200*m,1.6)*ss(x/.7)*(1-ss((x-.9)/(dur-.9)))
    for dl,g,fc,pp in [(0,1,6000,p),(.83,.5,2000,-p),(1.71,.3,1200,p*.5),(2.93,.17,700,-p*.5)]:
        i=int((st+dl)*sr); e=g*filt(c,lambda f:1/(1+(f/fc)**2))
        cd[:,i:i+n]+=pan(e,pp); cm[i:i+n]+=e
calls=.2*cd+rev(cm)

# --- whispers: unvoiced syllables with speech-like formants, no real words ---
VOW=[(330,950,2500),(500,1000,2700),(800,1300,2700),(450,1900,2800),(600,1700,2700),(350,2300,3000)]
wd=np.zeros((2,N)); wm=np.zeros(N)
def burst(pos,dur,g,amp,p):
    n=int(dur*sr); i=int(pos*sr)
    e=amp*noise(n,g)*np.hanning(n)**.7
    wd[:,i:i+n]+=pan(e,p); wm[i:i+n]+=e
for st in [30.6,32.9,34.3,36.4,37.5,39.6,41.2,42.5,44.3,46.0]:
    pos=st+rng.uniform(-.3,.3); p=rng.uniform(-.8,.8)
    for _ in range(rng.integers(4,10)):
        if rng.random()<.3:
            c0=rng.choice([2600,3800]); d=rng.uniform(.06,.12)
            burst(pos,d,lambda f:np.exp(-(np.log2(np.maximum(f,1)/c0)/.5)**2),.02,p); pos+=d*.7
        V=VOW[rng.integers(len(VOW))]; d=rng.uniform(.09,.28)
        burst(pos,d,lambda f:formants(f,V,[160,220,320])*f/(f+500)/(1+(f/3500)**2),rng.uniform(.4,1),p)
        pos+=d*.8+rng.uniform(0,.1)
wenv=ramp(30,35)*(1-ramp(43,49))
whisp=.15*wd*wenv+rev(wm*wenv)

# --- breathing, sparse ---
bm=np.zeros(N)
for st,a in [(3.0,1),(9.8,.9),(21.5,.5),(52.6,.8)]:
    for off,dur,c0,w,shape in [(0,1.7,1400,1.0,lambda u:u**2*(1-ss((u-.8)/.2))),(2.1,2.6,700,1.2,lambda u:ss(u/.12)*(1-u)**1.5)]:
        n=int(dur*sr); i=int((st+off)*sr); u=np.arange(n)/n
        e=noise(n,lambda f:np.exp(-(np.log2(np.maximum(f,1)/c0)/w)**2)); bm[i:i+n]+=a*e/e.std()*shape(u)*(1+.15*sm(n,6))
breath=.5*pan(bm,.15)+.8*rev(bm)

# --- bed: brown noise, deep rumble, tunnel resonances, air ---
brown=lambda: noise(N,lambda f:(f>20)/np.maximum(f,20)/(1+(f/500)**4))
c=brown(); br=np.stack([c+.5*brown(),c+.5*brown()]); br/=br.std()
ru=noise(N,lambda f:np.exp(-((f-45)/15)**2)); ru=ru/ru.std()*(.6+.4*np.clip(.5+.5*sm(N,.12),0,1))
modes=np.zeros((2,N))
for fm,g in [(97,1),(163,.6),(241,.35),(389,.2)]:   # inharmonic, so they never read as a chord
    x=noise(N,lambda f:np.exp(-((f-fm)/1.5)**2)); modes+=pan(g*x/x.std()*np.clip(.5+.5*sm(N,.1),0,1),rng.uniform(-.7,.7))
air=np.stack([noise(N,lambda f:np.exp(-(np.log2(np.maximum(f,1)/3500)/.9)**2)) for _ in range(2)]); air=air/air.std()*(.6+.4*np.clip(.5+.5*sm(N,.1),0,1))
bed=(br+.7*ru+.25*modes+.04*air)*(.3+.7*ramp(0,9)*(1-ramp(46,60)))   # same level at 0 s and 60 s

# --- balance by A-weighted level, so the quiet layers stay quiet to the ear ---
def Aw(f):
    f2=np.maximum(f,1e-3)**2
    return 1.2589*12194**2*f2**2/((f2+20.6**2)*np.sqrt((f2+107.7**2)*(f2+737.9**2))*(f2+12194**2))
def lvl(x,w=True,win=1.0):
    y=np.stack([filt(ch,Aw) for ch in x]) if w else x
    k=int(win*sr); r=np.sqrt((y**2).mean(0)[:N//k*k].reshape(-1,k).mean(1)); return 20*np.log10(r.max()+1e-12)
def to(x,db,w=True): return x*10**((db-lvl(x,w))/20)
drones=to(drones,0); calls=to(calls,-8); whisp=to(whisp,-17); breath=to(breath,-15)
bed=to(bed,lvl(drones,False)-9,False)
mix=drones+calls+whisp+breath+bed
mix=np.stack([filt(ch,lambda f:1/np.sqrt(1+(28/np.maximum(f,1e-3))**8)/np.sqrt(1+(f/9000)**4)) for ch in mix])
mix*=10**((-20-lvl(mix,False,3.0))/20)
pk=np.abs(mix).max()
if pk>10**(-3/20): mix*=10**(-3/20)/pk
mix*=ramp(0,1.5)*(1-ramp(50,59.7))   # in from silence, long fade out to true silence

# --- self-check ---
assert np.isfinite(mix).all() and np.abs(mix).max()<=10**(-3/20)+1e-9
seam=np.abs(mix[:,0]-mix[:,-1]).max(); step=np.abs(np.diff(mix,axis=1)).max()
assert seam<=step, "loop seam is larger than a normal sample step"
S=np.abs(np.fft.rfft(mix.mean(0)))**2; F=np.fft.rfftfreq(N,1/sr)
print("peak dBFS %.1f  seam %.2e (max step %.2e)"%(20*np.log10(np.abs(mix).max()),seam,step))
for lo,hi in [(0,60),(60,250),(250,1000),(1000,4000),(4000,24000)]: print("  %5d-%5d Hz: %5.1f%% energy"%(lo,hi,100*S[(F>=lo)&(F<hi)].sum()/S.sum()))
r=np.sqrt((mix**2).mean(0).reshape(-1,5*sr).mean(1)); print("RMS dBFS per 5 s:",np.round(20*np.log10(r),1))
ra=np.sqrt((np.stack([filt(c,Aw) for c in mix])**2).mean(0).reshape(-1,5*sr).mean(1)); print("A-wtd  per 5 s:",np.round(20*np.log10(ra),1))
print("L/R correlation %.2f"%np.corrcoef(mix)[0,1])

d=(rng.random(mix.shape)-rng.random(mix.shape))/8388607   # TPDF dither
pcm=np.clip(np.round((mix+d).T*8388607),-8388608,8388607).astype('<i4')
with wave.open("deep_vocal_soundscape_60s.wav","wb") as w:
    w.setnchannels(2); w.setsampwidth(3); w.setframerate(sr)
    w.writeframes(pcm.reshape(-1).view(np.uint8).reshape(-1,4)[:,:3].tobytes())
