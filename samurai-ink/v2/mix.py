"""Sound design from real public-domain recordings, placed on the picture's own times (timeline.json). Usage: mix.py <workdir with sfx/ and vo/>  → out/mix.wav"""
import sys,os,json,numpy as np,soundfile as sf
from scipy.signal import butter,sosfilt,fftconvolve,resample_poly
from scipy.ndimage import uniform_filter1d,maximum_filter1d
V=sys.argv[1]; D=os.path.dirname(os.path.abspath(__file__)); T=json.load(open(D+'/timeline.json')); C=T['cue']; DUR=T['dur']; SR=48000; N=int(DUR*SR)
Sh={}; [Sh.setdefault(s['id'],s) for s in T['shots']]; s0=lambda k:Sh[k]['t0']; s1=lambda k:Sh[k]['t1']; Ln={l['id']:l for l in T['lines']}
bus={k:np.zeros((N+SR*8,2),np.float32) for k in('music','perc','air','amb','fx','vo')}; USED={}; rng=np.random.default_rng(3)
flt=lambda x,f,k,o=2:sosfilt(butter(o,f,k,fs=SR,output='sos'),x,axis=0)
db=lambda x:10**(x/20); _c={}
def src(i):
    if i not in _c:
        y,sr=sf.read(f'{V}/sfx/{i}.ogg',always_2d=True); y=y[:,:2] if y.shape[1]>1 else np.repeat(y,2,1)
        if sr!=SR: from math import gcd; g=gcd(sr,SR); y=resample_poly(y,SR//g,sr//g,axis=0)
        _c[i]=y.astype(np.float32)
    return _c[i]
def P(b,i,at,a=0.,z=None,pk=-12,mark=0.,st=0.,lo=None,hi=None,fi=.005,fo=.08,pan=0.,rms=None,env=None,mono=False,rev=False):
    """play recording i from a to z so that the moment `mark` (seconds after a) lands at time `at`; pk/rms = level in dBFS"""
    y=src(i)[int(a*SR):None if z is None else int(z*SR)].copy(); USED.setdefault(i,set()).add(round(at,2))
    if rev: y=y[::-1]
    r=2**(st/12)
    if st: n=int(len(y)/r); x=np.arange(n)*r; y=np.stack([np.interp(x,np.arange(len(y)),y[:,c]) for c in(0,1)],1)
    if lo: y=flt(y,lo,'high')
    if hi: y=flt(y,hi,'low')
    n=len(y); f=min(int(fi*SR),n//2); g=min(int(fo*SR),n//2); y[:f]*=np.linspace(0,1,f)[:,None]**1.2; y[n-g:]*=np.linspace(1,0,g)[:,None]**1.4
    if env is not None: y*=np.interp(np.arange(n)/SR,*zip(*env))[:,None]
    if mono or pan: m=y.mean(1); th=(pan+1)*np.pi/4; y=np.stack([m*np.cos(th),m*np.sin(th)],1)*1.414
    lv=np.abs(y).max() if rms is None else np.sqrt((y**2).mean()); y*=db(pk if rms is None else rms)/(lv+1e-9)
    k=int((at-mark/r)*SR); q=max(0,-k); k=max(0,k); e=min(len(bus[b]),k+n-q)
    if e>k: bus[b][k:e]+=y[q:q+e-k].astype(np.float32)
bed=lambda i,t0,t1,a,rms,b='amb',**k:P(b,i,t0,a,a+t1-t0,rms=rms,fi=k.pop('fi',.5),fo=k.pop('fo',.6),**k)
taiko=lambda t,pk=-7,st=-3,**k:(P('perc','687926',t,0,1.5,pk=pk,mark=.055,st=st,fo=.5,**k),P('perc','486140',t,0,1.7,pk=pk-9,mark=.035,st=st-2,fo=.6))
heart=lambda t,pk=-15:P('perc','877805',t,0,1.75,pk=pk,mark=.32,hi=400,fo=.3)
def cutfx(h,pk=0):   # one sword stroke: air, edge, body, weight
    P('fx','481951',h-.02,8.4,9.6,pk=-10+pk,mark=.56,fo=.3); P('fx','877976',h-.03,0,.9,pk=-15+pk,mark=.12,st=-3); P('fx','591155',h,0,1.9,pk=-11+pk,mark=.22,lo=250,fo=.9,hi=9000)
    P('fx','826215',h+.01,0,2.6,pk=-11+pk,mark=.08,lo=55,hi=1400,fo=1.4); taiko(h,-5+pk,-5)
def broom(t,pk=-20,pan=-.15): j=int(rng.integers(3)); P('fx','118975',t,[.0,.86,1.70][j],[.62,1.45,2.35][j],pk=pk+rng.uniform(-1.5,1.5),mark=.2,lo=350,hi=9500,fi=.1,fo=.22,pan=pan)
steps=lambda i,t0,t1,a,rms,**k:P('fx',i,t0,a,a+t1-t0,rms=rms,fi=.08,fo=.15,**k)

# ---------- opening: dread ----------
P('air','240713',.30,0,2.4,pk=-15,mark=2.38,fo=.02); taiko(.30,-6,-6); bed('452999',.1,s0('sea')+.3,2,-31,'air',st=-3,hi=700,fi=1.2)
for t in (1.25,2.55,3.85): heart(t,-17)
bed('165526',s0('moon')-.2,s0('blade')+.2,6,-36,lo=150); P('amb','406818',s0('graves')+.75,30.8,33.4,pk=-25,fo=.8,pan=.35); taiko(s0('moon'),-13,-6); taiko(s0('graves')-.02,-17,-6)
P('music','472707',s0('moon')+.05,2.68,2.68+s0('graves')-s0('moon')+.3,rms=-30,fo=.5); P('music','472707',s0('blade')+.9,6.0,8.1,rms=-31,fo=.6)
P('fx','481959',s0('blade')+.05,2.4,5.6,pk=-27,mark=.28,lo=900,fo=2.2); P('air','711790',C['petal']+.62,.35,5.5,pk=-17,mark=.23,st=.3,fo=3)
# ---------- China: sea, gate, duels ----------
taiko(s0('sea'),-9,-6); bed('447375',s0('sea')-.15,s0('gate')+.4,3,-29,hi=2600); P('fx','31574',s0('sea')+.35,8.4,11.4,pk=-19,lo=120,fo=.8,pan=-.2); P('amb','165526',s0('sea'),12,15,pk=-20,fo=.8)
P('music','472707',s0('sea')+.02,0,s0('spear')-s0('sea')+.35,rms=-25,fo=.35); bed('797666',s0('gate')-.1,s0('spear')+.1,20,-37); steps('577313',s0('gate')+.2,s0('spear')-.05,18.6,-35,lo=120)
P('perc','459561',s0('spear'),12.70,12.70+C['cut2']-s0('spear')+.05,rms=-24,fi=.03,fo=.05,hi=5000)
for h,k in ((C['cut1'],0),(C['cut2'],1.5)): cutfx(h,k); P('fx','504626' if k else '614064',h+.42,0,1.3,pk=-14+k,mark=.44 if k else .04,st=-2,fo=.4)
P('fx','446735',s0('spear')+.1,.2,1.0,pk=-14); P('fx','708027',s0('giant')+.12,1.9,2.9,pk=-20,mark=.52,fo=.3)
P('music','472707',s0('spear')+.02,17.3,17.3+s0('giant')-s0('spear')+1.2,rms=-26,fo=.4)
# ---------- alone, the rumour, the climb ----------
P('music','472707',s0('empty')+.35,48.0,51.2,rms=-29,fo=.8)
bed('447375',s0('empty')-.1,s0('peak')+.5,12,-34,hi=1800); P('air','499726',s0('empty')+.1,.75,.75+s0('peak')-s0('empty')+.9,pk=-19,st=-2.4,fo=.9); P('fx','406818',s0('empty')+.9,33.2,34.4,pk=-29,fo=.4,pan=-.5)
P('air','257721',s0('peak')+.1,35.85,42,pk=-19,mark=.15,st=2.9,fo=3.5); bed('165526',s0('peak')-.1,s0('stairs')+.3,2,-37,lo=200); P('music','588270',s0('peak')+1.0,1.9,1.9+s0('stairs')-s0('peak')-.8,rms=-27,st=-2,fi=.1,fo=.5)
taiko(s0('stairs'),-10,-6); bed('165526',s0('stairs')-.1,s0('snow')+.3,8,-31); bed('447375',s0('snow')-.25,s0('court')+.25,20,-24,hi=5000,fi=.3,fo=.35); bed('165526',s0('snow')-.1,s0('court')+.2,13,-28,fo=.3)
steps('553122',s0('stairs')+.15,s0('court')-.1,24.4,-27,lo=100); P('fx','850705',s0('snow')+.2,2.2,3.9,pk=-21); P('music','472707',s0('stairs')+.02,14.0,14+s0('court')-s0('stairs')+.2,rms=-25,fo=.3)
# ---------- the courtyard ----------
P('air','518704',s0('court')+.05,9.98,15.5,pk=-17,mark=.08,st=-1.3,fo=3); P('music','472707',s0('court')+.4,64.0,67.2,rms=-29,fo=.8); bed('404688',s0('court')-.1,C['swing']-.3,6,-41,lo=300)
w=2*np.pi/3.3; k=0; t=s0('monk')+.25
while t<C['swing']-.55:
    if not (s0('draws')-.1<t<s0('sweeps')-.1): broom(t,-13 if t<s0('draws') else -12)
    t+=w/2; k+=1
P('fx','593484',C['draw']+.52,.75,3.4,rms=-21,mark=.57,fo=1.2,hi=11000); P('fx','708027',C['draw']+.52,1.95,4.2,rms=-25,mark=.47,fo=1.2,hi=11000); P('fx','320521',C['draw']+.82,0,2.2,pk=-17,mark=.1,fo=1.4); taiko(s0('draws'),-12,-6)
for t in (s0('draws')+.75,s0('sweeps')+.1,s0('sweeps')+.85): heart(t,-14)
P('air','877966',C['swing']-.05,0,2.25,pk=-13,mark=2.2,fo=.03); cutfx(C['swing'],2.5)
P('fx','481959',C['stop']+.02,2.55,4.0,pk=-15,mark=.13,lo=600,fo=.55)
# ---------- after the silence ----------
for t in (Ln['j']['s']+.35,Ln['j']['s']+1.75): heart(t,-20)
P('air','711790',s0('petal')+.18,.35,6,pk=-17,mark=.23,st=.3,fo=3.5)
q=s0('face')+.1; g=1.05
while q<s0('smile')-.35: heart(q,-17+1.0*(q-s0('face'))/2); q+=g; g=max(.62,g*.9)
bed('452999',s0('face')-.2,s0('smile')+.4,2,-34,'air',st=-3,hi=600,fi=.8); P('fx','434830',s0('hand')+.1,.55,2.0,pk=-25,mark=.4,lo=200,fo=.4)
tail=85.0-1.2; P('music','472707',DUR+.35,tail-(DUR+.35-s0('smile')),tail+1.1,rms=-26,mark=DUR+.35-s0('smile'),fi=.9,fo=1.4)
bed('404688',s0('smile')-.2,DUR+.3,40,-38,lo=250,fo=1.5); P('amb','667575' if os.path.exists(f'{V}/sfx/667575.ogg') else '404688',s0('tree'),12,15,pk=-26,fo=1); P('air','518704',s0('tree')+.1,9.98,16,pk=-19,mark=.08,st=-1.3,fo=3.5)
for t in (s0('kneel')+.35,s0('kneel')+2.2,s0('sword')+1.0): broom(t,-17,.4)
P('fx','446735',s0('kneel')+.15,.2,1.5,pk=-23); P('fx','553122',s0('kneel')+.45,24.95,25.5,pk=-23,mark=.17,fo=.2)
P('air','699447',s0('sword')+1.75,31.7,40,pk=-15,mark=.06,st=.8,fo=4)

# ---------- voice ----------
mask=np.zeros(N+SR*8); vo=bus['vo']
for l in T['lines']:
    y,sr=sf.read(f"{V}/vo/{l['file']}.wav"); sp=l['speed']
    if sp!=1:
        import librosa; y=librosa.effects.time_stretch(y.astype('float32'),rate=sp)
    y=resample_poly(y,SR,sr) if sr!=SR else y; y=flt(y,75,'high'); y=y+.22*flt(y,[110,240],'band',1)+.28*flt(y,3200,'high',1)      # body and presence
    e=np.sqrt(uniform_filter1d(y**2,int(.02*SR))+1e-12); r=np.sqrt((y[e>e.max()*.12]**2).mean()); y*=.135/r; e*=.135/r; g_=np.where(e>.11,(.11+(e-.11)/2.6)/np.maximum(e,1e-9),1.); y*=uniform_filter1d(g_,int(.012*SR))
    if l['id']=='n': y=flt(y,6500,'low',1)
    if l['id'] in 'abi':      # lift the words the story turns on
        for w in l['words']:
            if w[0].strip('.,…').lower() in('graves','petal','draws'): u=np.arange(len(y))/SR+l['t']; y=y*(1+.55*np.clip(np.minimum((u-w[1]+.08)/.06,(w[2]+.08-u)/.06),0,1))
    k=int(l['t']*SR); vo[k:k+len(y)]+=.92*y[:,None]*np.array([[.98,1.0]]) if l['id']!='n' else y[:,None]*np.array([[.86,1.06]]); mask[int(l['s']*SR):int(l['e']*SR)]=1
def room(x,sec,wet,hi=5200,seed=1):
    n=int(sec*SR); r=np.random.default_rng(seed); e=np.exp(-np.arange(n)/SR*6.9/sec); ir=flt(r.standard_normal((n,2)),hi,'low')*e[:,None]; ir=flt(ir,180,'high'); ir/=np.sqrt((ir**2).sum(0)); ir=np.pad(ir,((int(.02*SR),0),(0,0))); return x+wet*np.stack([fftconvolve(x[:,c],ir[:,c])[:len(x)] for c in(0,1)],1)
bus['vo']=room(vo,1.1,.085); bus['music']=room(bus['music'],2.6,.22); bus['air']=room(bus['air'],3,.25); bus['fx']=room(bus['fx'],1.3,.12); bus['perc']=room(bus['perc'],1.6,.12)
d=uniform_filter1d(mask,int(.36*SR)); d=np.clip(d*1.8,0,1)[:,None]
G=dict(music=(2.05,.45),perc=(2.0,.74),air=(1.75,.58),amb=(1.35,.70),fx=(1.35,.74))
bus['perc']=flt(bus['perc'],48,'high')*.7+flt(bus['perc'],160,'high')*.55      # drums speak with their skin, not with sub bass
st={k:bus[k]*g*(1-d*(1-q)) for k,(g,q) in G.items()}; st['vo']=bus['vo']*1.0
for l in T['lines']:
    for w in l['words']:
        if w[0].strip('.,…').lower() in('graves','petal','draws'):
            u=np.arange(len(st['vo']))/SR; q=1-.72*np.clip(np.minimum((u-w[1]+.14)/.1,(w[2]+.10-u)/.12),0,1)
            for k in G: st[k]*=q[:,None]
a,b=C['stop']+.62,Ln['j']['s']-.06; f=lambda s:int(s*SR)     # the silence: digital zero between the ring dying and the next word
for k in st: x=st[k]; n=f(.35); x[f(a)-n:f(a)]*=np.linspace(1,0,n)[:,None]**1.5; x[f(a):f(b)]=0; n=f(.05); x[f(b):f(b)+n]*=np.linspace(0,1,n)[:,None]
m=sum(st.values())[:N]; n=f(.12); m[-n:]*=np.linspace(1,0,n)[:,None]
pk=maximum_filter1d(np.abs(m).max(1),int(.006*SR)); g=np.minimum(1,.84/np.maximum(pk,1e-9)); m*=uniform_filter1d(g,int(.006*SR))[:,None]
os.makedirs(D+'/out',exist_ok=True); sf.write(D+'/out/mix.wav',m.astype(np.float32),SR); json.dump(sorted(USED),open(D+'/out/used.json','w'))
R=lambda x:20*np.log10(np.sqrt((x**2).mean())+1e-7); print('silence',round(a,2),round(b,2)); on=mask[:N]>0; print('voice',round(R(st['vo'][:N][on]),1),{k:round(R(st[k][:N][on]),1) for k in G})
for s in T['shots']: q=slice(f(s['t0']),f(s['t1'])); print(f"{s['id']:7s}",*(f"{k} {R(st[k][q]):6.1f}" for k in ('vo','music','perc','air','amb','fx')),f"| {R(m[q]):.1f}")
