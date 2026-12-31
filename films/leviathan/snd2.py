# natural sound for scenes 3-5 (helpers come from snd.py): room tone, wind, surf, thrum, feet, the swarm, the fall, the nest, the hatch. No music.
import json
exec(open('snd.py').read().split('hit(.9,70')[0].replace('D=50.','D=124.'))
I=win(0,39,.2)+win(53,58,.2)+win(71,82,.2); NE=win(82,106,.4); SH=win(18,22,.15)+win(113,124,.2); out=np.clip(1-I-NE-SH,0,1)   # ruin, nest, ship, open air
mix=st(lambda:nz(180,900)*(.6+.4*np.sin(2*np.pi*.07*t+g.uniform(0,6))))*(.030*out+.008*I)[:,None]            # wind, thin through the ruin door
mix+=st(lambda:nz(300,3200)*(.25+.75*np.clip(np.sin(2*np.pi*t/5.3+g.uniform(0,.6)),0,1)**2))*(.04*out*(.3+.7*(win(58,71)+win(106,113))))[:,None]  # surf
thr=nz(38,110)*(.6+.4*np.sin(2*np.pi*3.1*t))**2; mix+=(thr*(.02*out+.10*win(58,64)+.10*win(106,113)+.11*SH))[:,None]   # the engine never stops
mix+=st(lambda:nz(90,260))*(.012*NE)[:,None]                                                                   # hollow air in the nest
for a,b,lv,rate in((.5,5.2,.5,2.1),(39,45,1.,5.8),(45,53,.5,5.8),(58,64,.6,5.8),(64,66,.8,5.8),(69.3,71,.8,5.8),(71,72,1.,5.6),(90,93,.3,2.2)):   # feet
    for k in range(1 if a<39 or a>=69 else 6):
        for ts in np.arange(a+g.uniform(0,.15),b,1/rate): hit(ts+g.normal(0,.012),g.uniform(75,105),.035,.02*lv,90,700,g.uniform(.3,.7))
hit(7.,900,.05,.03,1500,6000); hit(32.6,700,.06,.05,1200,6000)                                                  # case latch open, lid shut
for k in range(12): hit(28.7+k*.262,2400+g.uniform(-200,200),.03,.012,3000,8000)                               # a finger along twelve glass vials
sw=nz(1800,7000)*(.5+.5*np.sin(2*np.pi*23*t))**2; mix+=(sw*(.035*ss(46,51)*(1-ss(52.8,53))+.012*win(64,71)+.03*win(106,113)+.06*win(113,115.3,.1)))[:,None]  # dry many-footed rush
hit(54.3,120,.12,.25,200,3000); hit(54.4,60,.3,.2,40,300); hit(54.9,400,.2,.05,600,3000)                       # the floor breaks under Harith; the pole clatters
for k in range(5): hit(74+k*.9,180,.08,.03,300,1500)                                                            # rope hauled over the beam
hit(78.6,90,.2,.3,150,2500); hit(78.75,50,.5,.28,40,300); hit(80.2,45,.6,.2,40,200)                             # the floor gives way, and the landing
for ts,f0 in((97.,3300),(97.25,3900),(98.6,3500),(99.3,4100),(99.45,3700)):                                    # one small bird
    m=int(.09*R);u=np.arange(m)/R;i=int(ts*R); mix[i:i+m]+=(np.sin(2*np.pi*(f0*u+9000*u*u))*np.sin(np.pi*u/.09)**2*.035)[:,None]
hit(103.,1200,.03,.04,2000,7000)                                                                                # the stalk snaps
hit(115.4,55,.5,.4,40,400); hit(115.45,300,.3,.08,500,3000)                                                     # the hatch shuts
for ts in g.uniform(117.3,123,26): hit(ts,g.uniform(900,1600),.02,.012,2000,6000,g.uniform(.2,.8))              # dripping
mix*=(ss(0,.5)*(1-ss(123.2,124)))[:,None]; bed=np.tanh(mix*2.2)*.5
vo=np.zeros(n); tr=[]
for id,t0 in(('3b',6.6),('3c',12.6),('3e',22.5),('3f',28.4),('4a',39.6),('4b',46.5),('4d',58.6),('4e',64.8),('5b',90.5)):
    x,r=sf.read(f'vo2/{id}/narration.wav'); x=x if x.ndim==1 else x.mean(1); x=resample_poly(x,R,r); i=int(t0*R); vo[i:i+len(x)]+=x[:n-i]
    for s in json.load(open(f'vo2/{id}/transcript.json')): tr.append(dict(start=s['start']+t0,end=s['end']+t0,text=s['text'],w=[[a+t0,b+t0,w] for a,b,w in s['w']]))
json.dump(tr,open('vo2/transcript.json','w')); sf.write('vo2/narration.wav',vo,R)
o=bed+(vo/np.abs(vo).max()*.7)[:,None]; assert np.isfinite(o).all(); sf.write('mix2.wav',o/np.abs(o).max()*.9,R)
