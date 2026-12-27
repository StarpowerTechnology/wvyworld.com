# Makes the charts on research/intelligence.html from the weight files in models/. Needs numpy and Pillow.
#   node tools/fires.cjs 5 fox.i32 "make a jade fox running in the snow at night"
#   python3 tools/charts.py OUTDIR fox.i32
# It writes the pictures and info.json. The numbers at the top of src/research/charts.js come from info.json.
import gzip,json,os,struct,sys,numpy as np; from PIL import Image
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','')
def load(p=R+'models/superwvy-56b-zero-1m/model.bin'):
    raw=gzip.decompress(open(p,'rb').read()); nc,nt,nx=struct.unpack('<3I',raw[:12]); cfg=json.loads(raw[12:12+nc]); tok=json.loads(raw[12+nc:12+nc+nt])
    e=12+nc+nt+nx; off=e+(8-e%8)%8; hl=struct.unpack('<Q',raw[off:off+8])[0]; H=json.loads(raw[off+8:off+8+hl]); b=off+8+hl; T={}
    for k,v in H.items():
        if k=='__metadata__': continue
        a,z=v['data_offsets']; T[k]=np.frombuffer(raw[b+a:b+z],dtype='<f4' if v['dtype']=='F32' else '<i4').reshape(v['shape'])
    return cfg,tok,T
OUT=sys.argv[1]; cfg,tok,T=load()
MODES={'light':dict(bg=(255,255,255),a=(37,125,224),b=(244,114,48),line=(226,226,226)),'dark':dict(bg=(36,36,36),a=(51,140,237),b=(231,102,36),line=(66,66,66))}
S=2
def paint(layers,W,H,mode,lines=()):
    """layers: list of (count grid HxW, colour key, gain). more dots on one pixel = stronger colour"""
    m=MODES[mode]; im=np.ones((H,W,3))*np.array(m['bg'],float)
    for y in lines: im[int(y):int(y)+1]=m['line']
    for g,c,k,lo in layers:
        a=np.where(g>0,lo+(1-lo)*(1-np.exp(-g*k)),0)[...,None]; im=im*(1-a)+np.array(m[c],float)*a
    return Image.fromarray(im.round().astype('u1'))
def grid(x,y,W,H,r=1):
    x=np.clip(x.astype(int),0,W-1);y=np.clip(y.astype(int),0,H-1);g=np.zeros((H,W));
    for dx in range(r):
        for dy in range(r): np.add.at(g,(np.clip(y+dy,0,H-1),np.clip(x+dx,0,W-1)),1)
    return g
save=lambda im,n:im.save(f'{OUT}/{n}.webp',quality=82,method=6)
D=cfg['hidden_size']; I=lambda k:T[k+'.weight.indices']
info={}
# 1. the atlas: every weight that touches a lane. across: the lane. down: the word, attention channel or neuron it belongs to
bands=[('Words in',38827,[('embed_tokens',0,'b')],150)]
for l,N in enumerate(cfg['intermediate_size']):
    kd,vd=sum(cfg['head_dim'][l]),sum(cfg['head_value_dim'][l])
    if vd: bands.append((f'Layer {l} attention',vd,[(f'layers.{l}.self_attn.v_proj',0,'a'),(f'layers.{l}.self_attn.o_proj',1,'b'),(f'layers.{l}.self_attn.q_proj',0,'a',kd),(f'layers.{l}.self_attn.k_proj',0,'a',kd)],0))
    bands.append((f'Layer {l} feed forward',N,[(f'layers.{l}.mlp.fc1',0,'a'),(f'layers.{l}.mlp.fc2',1,'b')],0))
bands.append(('Words out',38827,[('lm_head',0,'a')],150))
W=1600; hs=[h or int(np.clip(20+130*(n/54687)**.5,22,150)) for _,n,_,h in bands]; gap=8; H=sum(hs)+gap*(len(hs)-1); y0=0; gr={'a':np.zeros((H,W)),'b':np.zeros((H,W))}; lines=[]; tot=0; meta=[]
for (name,n,ms,_),h in zip(bands,hs):
    cnt=0
    for m in ms:
        i=I(m[0]); unit,lane=(i[0],i[1]) if m[1]==0 else (i[1],i[0]); nn=m[3] if len(m)>3 else n; cnt+=i.shape[1]
        gr[m[2]][:]+=grid(lane/D*W,y0+unit/nn*(h-2),W,H,2)*1.0
    tot+=cnt; meta.append(dict(name=name,units=n,weights=int(cnt),top=round(y0/H*100,3),h=round(h/H*100,3))); lines.append(y0+h+gap//2); y0+=h+gap
info['atlas']=dict(w=W,h=H,dots=tot,bands=meta)
for m in MODES: save(paint([(gr['a'],'a',.5,.45),(gr['b'],'b',.5,.45)],W,H,m,lines[:-1]),'atlas-'+m)
bias=sum(int((T[k]!=0).sum()) for k in T if k.endswith('bias')); pos=T['embed_positions.weight.values'].size
print('atlas dots',tot,'biases',bias,'pos',pos,'sum',tot+bias+pos,H)
# 2. weights by size, placed against trained
rng=np.random.default_rng(1); W2,H2=900,760
groups=[[k for k in T if k.startswith('embed')and k.endswith('values')]]+[[k for k in T if k.startswith(f'layers.{l}.') and not k.endswith('indices')] for l in range(9)]+[['lm_head.weight.values']]
sl=lambda v:np.sign(v)*np.log10(1+np.abs(v)*10)   # signed log, straight near zero
top=sl(6e11); xs,ys=[],[]
allv=[]
for c,ks in enumerate(groups):
    v=np.concatenate([T[k][T[k]!=0].ravel() for k in ks]).astype(float); allv.append(v); xs.append((c+.12+.76*rng.random(len(v)))/len(groups)*W2); ys.append((1-sl(v)/top)/2*(H2-3))
g=grid(np.concatenate(xs),np.concatenate(ys),W2,H2,2)
for m in MODES: save(paint([(g,'a',.25,.35)],W2,H2,m),'values-placed-'+m)
ticks=[1e9,1e6,1e3,1,0,-1,-1e3,-1e6,-1e9]; info['placed_ticks']=[(t,round((1-sl(t)/top)/2*100,2)) for t in ticks]
A=np.concatenate(allv); info['placed']=dict(n=len(A),one=int((A==1).sum()),distinct=int(len(np.unique(A))))
raw=open(R+'models/wvy-23m/wvy-23m-0.bin','rb').read()+open(R+'models/wvy-23m/wvy-23m-1.bin','rb').read(); hl=struct.unpack('<Q',raw[:8])[0]; HH=json.loads(raw[8:8+hl]); TT={k:np.frombuffer(raw[8+hl+v['data_offsets'][0]:8+hl+v['data_offsets'][1]],'<f2').astype('f4') for k,v in HH.items() if k!='__metadata__'}
print(len(TT),sum(v.size for v in TT.values()),[ (k,v.size) for k,v in TT.items() if not k.startswith('layers.')])
B=np.concatenate(list(TT.values())); print('trained min max',B.min(),B.max(),'pct',np.percentile(B,[.01,.1,1,50,99,99.9,99.99]),'top value share',np.unique(B,return_counts=True)[1].max()/len(B),'distinct',len(np.unique(B)),'exact zeros',(B==0).sum(),'exact ones',(B==1).sum())
gt=[[k for k in TT if k.startswith('embed')]]+[[k for k in TT if k.startswith(f'layers.{l}.')] for l in range(8)]; lim=1.5; g=np.zeros((H2,W2)); out=0
for c,ks in enumerate(gt):
    v=np.concatenate([TT[k] for k in ks]); out+=(np.abs(v)>lim).sum(); v=v[np.abs(v)<=lim]; g+=grid((c+.12+.76*rng.random(len(v)))/len(gt)*W2,(1-v/lim)/2*(H2-1),W2,H2)
print('beyond lim',out,'max density',g.max())
for m in MODES: save(paint([(np.log1p(g),'a',.55,.12)],W2,H2,m),'values-trained-'+m)
info['trained']=dict(n=int(B.size),beyond=int(out),lim=lim)
# 3. what fires while it writes one scene
F=np.fromfile(sys.argv[2],'<i4').reshape(-1,3); n=int(F[:,0].max())+1; W3=1600; hs3=[24,170,230,24,24,130,40,24,24]; gap=8; H3=sum(hs3)+gap*8; g=np.zeros((H3,W3)); y0=0; fm=[]
for l,h in enumerate(hs3):
    a=F[F[:,1]==l]; N=cfg['intermediate_size'][l]; g+=grid(a[:,0]/n*W3,y0+a[:,2]/N*(h-2),W3,H3,2); fm.append(dict(name=f'Layer {l}',units=N,fired=int(len(np.unique(a[:,2]))),times=len(a),top=round(y0/H3*100,3),h=round(h/H3*100,3))); y0+=h+gap
ln=[]; y=0
for h in hs3[:-1]: y+=h+gap; ln.append(y-gap//2)
for m in MODES: save(paint([(g,'b',.35,.3)],W3,H3,m,ln),'firing-'+m)
info['fire']=dict(tokens=n,times=len(F),per=round(len(F)/n,1),ever=sum(b['fired'] for b in fm),neurons=sum(cfg['intermediate_size']),w=W3,h=H3,bands=fm)
# 4. weights per layer
info['bars']=[dict(name=nm,att=sum(int((T[k]!=0).sum()) for k in ks if 'attn' in k),ff=sum(int((T[k]!=0).sum()) for k in ks if 'attn' not in k)) for nm,ks in zip(['Words in']+[f'Layer {l}' for l in range(9)]+['Words out'],groups)]
print(json.dumps(info['bars']),sum(b['att']+b['ff'] for b in info['bars']))
json.dump(info,open(OUT+'/info.json','w'),indent=1); print({k:v for k,v in info.items() if k not in('atlas','bars')})
