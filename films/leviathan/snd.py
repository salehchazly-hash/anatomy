# natural sound for scenes 1-2: wind, surf, the engine's thrum (under the whole film), hatch, running feet, hull groans. No music.
import numpy as np,soundfile as sf
from scipy.signal import butter,sosfilt,sosfiltfilt,resample_poly
from scipy.io import wavfile
R=48000;D=50.;n=int(R*D);t=np.arange(n)/R;g=np.random.default_rng(1)
def bp(x,a,b,o=2): return sosfiltfilt(butter(o,[a,b],'band',fs=R,output='sos'),x)
def nz(a,b): x=bp(g.normal(size=n),a,b); return x/x.std()
def ss(a,b): x=np.clip((t-a)/(b-a),0,1); return x*x*(3-2*x)
def win(a,b,f=.25): return ss(a-f,a+f)*(1-ss(b-f,b+f))
def st(f): return np.stack([f(),f()],1)
inside=win(-1,1.5,.4); sea=.35+.65*(win(0,11)+win(37,45)); near=win(23,31,1.5)*.6+win(37,45,.3)
mix=st(lambda:nz(180,900)*(.6+.4*np.sin(2*np.pi*.07*t+g.uniform(0,6))))*.030*(1-.8*inside)[:,None]             # wind
mix+=st(lambda:nz(300,3200)*(.25+.75*np.clip(np.sin(2*np.pi*t/5.3+g.uniform(0,.6)),0,1)**2))*(.045*sea*(1-.7*inside))[:,None]  # surf
thr=nz(38,110)*(.6+.4*np.sin(2*np.pi*3.1*t))**2; mix+=(thr*(.035+.10*near+.09*inside))[:,None]                 # engine thrum
def hit(t0,f0,d,a,lo=60,hi=900,pan=.5):
    m=int(d*4*R);u=np.arange(m)/R;i=int(t0*R); x=(np.sin(2*np.pi*f0*u*(1-.1*u))+.6*bp(g.normal(size=m),lo,hi)/.3*np.exp(-u/d*3))*np.exp(-u/d)*np.minimum(1,u*400)
    x=x[:n-i]*a; mix[i:i+len(x),0]+=x*pan*2; mix[i:i+len(x),1]+=x*(1-pan)*2
hit(.9,70,.25,.10); hit(1.8,48,.55,.30,40,400); hit(1.85,300,.5,.06,800,5000)                                   # latch, door hits the water, splash
steps=[(2.7,5,.9),(5,11,.35),(11,17,1.),(17,23,.25),(23,31,.7),(31,37,.12),(45,47.5,.9)]
for a,b,lv in steps:
    for k in range(6):
        for ts in np.arange(a+g.uniform(0,.18),b,1/5.6): hit(ts+g.normal(0,.012),g.uniform(75,105),.035,.02*lv*(1 if k==0 else .5),90,700,g.uniform(.3,.7))
for t0,f0 in((25.5,62),(28.2,48),(39.5,70),(42.6,55)):                                                            # hull groans
    m=int(1.6*R);u=np.arange(m)/R; x=np.tanh(3*np.sin(2*np.pi*np.cumsum(f0*(1-.15*u)+7*np.sin(2*np.pi*19*u))/R))*np.sin(np.pi*u/1.6)**2; i=int(t0*R); x=sosfilt(butter(2,420,fs=R,output='sos'),x); mix[i:i+m]+=(x*.045)[:,None]
sh=nz(2500,7000)*ss(17.8,22.5)*(1-ss(22.8,23))*(.5+.5*np.sin(2*np.pi*11*t))**2; mix+=(sh*.012)[:,None]            # dry sand hiss in 1d
mix*=(ss(0,.5)*(1-ss(49.2,50)))[:,None]; bed=np.tanh(mix*2.2)*.5
vo=np.zeros(n); tr=[]; import json
for id,t0 in(('1b',5.6),('1c',11.3),('1d',17.5),('2a',24.6),('2b',31.8),('2c',37.9),('2d',45.6)):
    x,r=sf.read(f'vo/{id}/narration.wav'); x=x if x.ndim==1 else x.mean(1); x=resample_poly(x,R,r); i=int(t0*R); vo[i:i+len(x)]+=x[:n-i]
    for s in json.load(open(f'vo/{id}/transcript.json')): tr.append(dict(start=s['start']+t0,end=s['end']+t0,text=s['text'],w=[[a+t0,b+t0,w] for a,b,w in s['w']]))
json.dump(tr,open('vo/transcript.json','w')); sf.write('vo/narration.wav',vo,R)
out=bed+(vo/np.abs(vo).max()*.7)[:,None]; assert np.isfinite(out).all(); sf.write('mix.wav',out/np.abs(out).max()*.9,R)
