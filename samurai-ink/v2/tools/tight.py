# cut dead air inside each picked take (yt-edit rule: trim from the middle, keep a breath on both sides), then speed up slightly
import json,numpy as np,soundfile as sf,librosa,sys
from scipy.ndimage import uniform_filter1d
P=dict(a=1,b=2,c=1,d=1,e=1,f=1,g=1,h=2,i=2,j=1,k=1,l=1,m=1,n=2,o=1); KEEP=dict(b=.46,h=.50,n=.36,l=.30); SP=dict(n=1.07,k=1.06,j=1.13)
A=json.load(open('asr.json')); tot=0
for i,n in P.items():
    y,sr=sf.read(f'vo/{i}_{n}.wav'); e=20*np.log10(np.sqrt(uniform_filter1d(y**2,int(.03*sr)))+1e-6); on=e>e.max()-36; k=KEEP.get(i,.24); W=A[f'{i}_{n}']['words']
    idx=np.flatnonzero(on); a0,a1=max(0,idx[0]-int(.05*sr)),min(len(y),idx[-1]+int(.16*sr)); cuts=[(0,a0)]; q=idx[0]
    for u,v in zip(idx,idx[1:]):
        if (v-u)/sr>k+.03: m=(u+v)//2; h=int(k*sr/2); cuts.append((u+h,v-h))
    cuts.append((a1,len(y))); out=[]; pos=0
    for u,v in cuts: out.append(y[pos:u].copy()); pos=v
    f=int(.008*sr)
    for z in out:
        if len(z)>2*f: z[:f]*=np.linspace(0,1,f); z[-f:]*=np.linspace(1,0,f)
    z=np.concatenate(out); sp=SP.get(i,1.16); z=librosa.effects.time_stretch(z.astype('float32'),rate=sp,n_fft=1024) if sp!=1 else z
    M=lambda t:(t*sr-sum(max(0,min(t*sr,v)-u) for u,v in cuts))/sr/sp
    sf.write(f'vo/{i}_9.wav',z,sr); A[f'{i}_9']=dict(ratio=9,dur=round(len(z)/sr,3),words=[[w[0],round(max(0,M(w[1])),3),round(M(w[2]),3),w[3]] for w in W]); tot+=len(z)/sr; print(i,round(len(y)/sr,2),'→',round(len(z)/sr,2),'cuts',len(cuts)-2)
json.dump(A,open('asr.json','w')); print('total',round(tot,1))
