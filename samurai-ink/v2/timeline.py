"""Builds timeline.json from the recorded lines: the best take of each, word times, shots, hits and captions."""
import json,re,sys,os,difflib
V=sys.argv[1]; sys.path.insert(0,V); from lines import L
A=json.load(open(f'{V}/asr.json')); PICK=json.loads(os.environ.get('PICK','{}'))
import statistics as st
score=lambda k:A[k]['ratio']*10+st.mean([w[3] for w in A[k]['words']] or [0])
GAP=dict(a=.22,b=.42,c=.26,d=.42,e=.34,f=.26,g=.28,h=.42,i=1.75,j=.26,k=.62,l=.36,m=.24,n=.62,o=0)
SP=dict()                                   # the monk speaks a touch slower
t=.35; lines=[]; W=[]; clean=lambda s:re.sub(r'[^a-z]','',s.lower())
for i,txt,_ in L:
    k=f'{i}_{PICK[i]}' if i in PICK else max((x for x in A if x.startswith(i+'_')),key=score); a=A[k]; sp=SP.get(i,1); tx=txt.split(); hw=a['words']
    h0=hw[0][1]; h1=hw[-1][2]; t0=t-h0/sp+.04
    # map script words onto heard words
    m=difflib.SequenceMatcher(None,[clean(x) for x in tx],[clean(x[0]) for x in hw]); T=[None]*len(tx)
    for x,y,n in m.get_matching_blocks():
        for q in range(n): T[x+q]=[hw[y+q][1],hw[y+q][2]]
    for q in range(len(tx)):
        if T[q] is None:
            p=next((T[z][1] for z in range(q-1,-1,-1) if T[z]),h0); nx=next((r for r in range(q+1,len(tx)) if T[r]),None); e=T[nx][0] if nx is not None else h1; c=(nx if nx is not None else len(tx))-q; T[q]=[p,p+(e-p)/c]
    ws=[[tx[q],round(t0+T[q][0]/sp,3),round(t0+T[q][1]/sp,3)] for q in range(len(tx))]
    lines.append(dict(id=i,file=k,t=round(t0,3),speed=sp,dur=round(a['dur']/sp,3),s=ws[0][1],e=ws[-1][2],words=ws)); W+=[[i,*w] for w in ws]; t=ws[-1][2]+GAP[i]
B={l['id']:l for l in lines}
def at(i,word,n=0): return [w for w in B[i]['words'] if clean(w[0])==word][n]
cue=dict(petal=at('b','petal')[1],cut1=at('d','cut')[1]+.10,cut2=at('d','cut',1)[1]+.10,draw=at('i','draws')[1],swing=B['i']['e']+.22)
stop=cue['swing']+.50; cue['stop']=stop
p=.10; As=[w for w in B['a']['words'] if clean(w[0])=='a']
S=[('eyes','eyes',0),('moon','moon',As[1][1]-p),('graves','graves',As[2][1]-p),('blade','blade',B['b']['s']-.20),
 ('sea','sea',B['c']['s']-.16),('gate','gate',at('c','who')[1]-p),('spear','spear',B['d']['s']-.18),('tip','spear',at('d','nine')[1]-p),('giant','giant',at('d','a',1)[1]-.22),('empty','empty',B['e']['s']-.2),
 ('peak','peak',B['f']['s']-.16),('legend','legend',at('f','in')[1]-.14),('stairs','stairs',B['g']['s']-.16),('snow','snow',at('g','four')[1]-p),('court','court',B['h']['s']-.2),('monk','monk',at('h','sweeping')[1]-.30),
 ('draws','draws',B['i']['s']-.16),('sweeps','sweeps',at('i','the')[1]-.12),('swing','swing',at('i','so')[1]-.10),('throat','throat',stop),('inch','throat',at('j','one')[1]-p),('petal','throat',B['k']['s']-.22),
 ('face','face',B['l']['s']-.2),('hand','hand',at('l','and')[1]-.12),('smile','smile',B['m']['s']-.28),('recall','graves',at('n','taught')[1]-p),('tree','tree',at('n','one')[1]-.2),('kneel','kneel',B['o']['s']-.36),('sword','sword',B['o']['e']-.05)]
dur=round(B['o']['e']+3.7,2); shots=[dict(id=k,img=m,t0=round(q,3),t1=round(S[n+1][2] if n+1<len(S) else dur,3)) for n,(k,m,q) in enumerate(S)]
for a,b in zip(shots,shots[1:]): a['t1']=b['t0']
caps=[]
for l in lines:
    ph=[[]]
    for w in l['words']:
        ph[-1].append(w)
        if re.search(r'[.,?!]$',w[0]): ph.append([])
    for g in filter(None,ph):
        n=len(' '.join(x[0] for x in g)); k=min(len(g),max(1,-(-n//17)))
        best=None                       # split a phrase into k even pieces, never leaving a lone short word
        import itertools
        for cut in itertools.combinations(range(1,len(g)),k-1):
            e=[0,*cut,len(g)]; q=[g[a:b] for a,b in zip(e,e[1:])]; z=max(len(' '.join(x[0] for x in p_)) for p_ in q)*1.0+sum(4 for p_ in q if len(p_)==1)
            if best is None or z<best[0]: best=(z,q)
        for p_ in best[1]: caps.append(dict(t0=p_[0][1]-.05,t1=p_[-1][2],text=' '.join(x[0] for x in p_),line=l['id']))
for a,b in zip(caps,caps[1:]): a['t1']=round(min(b['t0'],a['t1']+.55),3)
caps[-1]['t1']+=.5
for c in caps:
    c['t0']=round(c['t0'],3); c['dark']=1; c['text']=c['text'].replace('...','\u2026')
    if c['line']=='n': c['text']=c['text']; c['monk']=1
json.dump(dict(dur=dur,cue={k:round(v,3) for k,v in cue.items()},shots=shots,caps=caps,lines=lines,endPetal=[540,1240,30]),open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'timeline.json'),'w'),indent=0,ensure_ascii=False)
print('dur',dur,'cue',cue); [print(f"{s['id']:7s}{s['t0']:7.2f} {s['t1']-s['t0']:.2f}s") for s in shots]; print(' / '.join(c['text'] for c in caps)); print([l['file'] for l in lines])
