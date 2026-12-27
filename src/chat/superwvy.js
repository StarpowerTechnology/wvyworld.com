// the same model as model.py: attention, ReLU, softmax. it reads config.json, tokenizer.json and model.safetensors
const grow=a=>{const b=new a.constructor(a.length*2);b.set(a);return b}
class Tokenizer{
 constructor(t){this.t=t;this.vocab=new Map(Object.entries(t.model.vocab));this.unk=this.vocab.get(t.model.unk_token);this.longest=0;for(const k of this.vocab.keys())this.longest=Math.max(this.longest,k.length)
  this.rules=t.normalizer.normalizers.map(n=>n.type=='Lowercase'?s=>s.toLowerCase():(r=>s=>s.replace(r,n.content))(new RegExp(n.pattern.Regex,'gu')));this.split=new RegExp('('+t.pre_tokenizer.pattern.Regex+')','u')
  this.text=[];for(const[k,i]of this.vocab)this.text[i]=t.decoder.decoders.reduce((s,d)=>d.type=='Replace'?s.replaceAll(d.pattern.String,d.content):s,k);for(const a of t.added_tokens)this.text[a.id]=''}
 // greedy: the longest piece in the vocabulary wins
 encode(s){for(const r of this.rules)s=r(s);const out=[];for(const part of s.split(this.split))for(let i=0;i<part.length;){let n=Math.min(this.longest,part.length-i),id;for(;n>0;n--)if((id=this.vocab.get(part.substr(i,n)))!==undefined)break;if(!n){out.push(this.unk);n=1}else out.push(id);i+=n}return out}
}
class Model{
 constructor(buf,config){const cfg=this.cfg=config,n=Number(new DataView(buf).getBigUint64(0,true)),h=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,8,n))),at=8+n,D=cfg.hidden_size
  const arr=k=>{const t=h[k],[a,b]=t.data_offsets;return new(t.dtype=='F32'?Float32Array:Int32Array)(buf,at+a,(b-a)/4)}
  // entries (output, input, value) grouped by one side, so zeros can be skipped
  const group=(by,other,w,n,lo=0,hi=n)=>{const p=new Int32Array(hi-lo+1);for(const j of by)if(j>=lo&&j<hi)p[j-lo+1]++;for(let j=0;j<hi-lo;j++)p[j+1]+=p[j];const q=p.slice(),i=new Int32Array(p[hi-lo]),v=new Float64Array(p[hi-lo]);for(let e=0;e<by.length;e++){const j=by[e]-lo;if(j>=0&&j<hi-lo){const s=q[j]++;i[s]=other[e];v[s]=w[e]}}return{p,i,w:v}}
  const get=k=>{const x=arr(k+'.weight.indices'),m=x.length/2;return[x.subarray(0,m),x.subarray(m),arr(k+'.weight.values')]}
  const table=(k,n)=>{const[r,c,w]=get(k);return group(r,c,w,n)},byInput=(k,n)=>{const[r,c,w]=get(k);return group(c,r,w,n)}
  this.E=table('embed_tokens',cfg.vocab_size);this.P=table('embed_positions',3);this.U=byInput('lm_head',D);this.V=cfg.vocab_size
  this.L=cfg.intermediate_size.map((N,l)=>{const a=`layers.${l}.self_attn.`,m=`layers.${l}.mlp.`,heads=[];let kd=0,vd=0;if(cfg.head_dim[l].length){const Q=get(a+'q_proj'),K=get(a+'k_proj'),V=get(a+'v_proj'),O=get(a+'o_proj');cfg.head_dim[l].forEach((k,j)=>{const v=cfg.head_value_dim[l][j],q=group(...Q,0,kd,kd+k),key=group(...K,0,kd,kd+k),val=group(...V,0,vd,vd+v),out=group(O[1],O[0],O[2],0,vd,vd+v),from=new Map;for(let r=0;r<v;r++)for(let e=val.p[r];e<val.p[r+1];e++){let o=from.get(val.i[e]);if(!o)from.set(val.i[e],o=[]);o.push([r,val.w[e]])}heads.push({q,k:key,o:out,from,dk:k,qv:new Float64Array(k)});kd+=k;vd+=v})}
   return{heads,inn:byInput(m+'fc1',D),bias:Float64Array.from(arr(m+'fc1.bias')),out:byInput(m+'fc2',N),act:new Float64Array(N)}});this.s=new Float64Array(64)
  this.x=new Float64Array(D);this.on=new Uint8Array(D);this.live=[];this.reset()}
 // the hidden state: remember which entries are in use, so the rest never has to be visited
 put(i,v){if(!this.on[i]){this.on[i]=1;this.live.push(i)}this.x[i]+=v}
 reset(){this.n=0;this.cache=this.L.map(l=>l.heads.map(()=>({n:0,p:new Int32Array(65),d:new Uint16Array(256),w:new Float64Array(256),vals:[],zero:0,zv:new Map})))}
 // one token through every layer. returns a score for each token in the vocabulary. set .fire to a list and every neuron that fires is written into it, as layer and number (research/intelligence.html)
 forward(tok,want=true){const x=this.x,p=this.n++,live=this.live;for(const i of live){x[i]=0;this.on[i]=0}live.length=0;const E=this.E,P=this.P;for(let e=E.p[tok];e<E.p[tok+1];e++)this.put(E.i[e],E.w[e])
  for(let r=0;r<3;r++)for(let e=P.p[r];e<P.p[r+1];e++)this.put(P.i[e],P.w[e]*(r==0?1:r==1?p:p*p))
  this.L.forEach((l,li)=>{const add=[];l.heads.forEach((h,hi)=>{const c=this.cache[li][hi],q=h.qv,k=[],v=[];
    // keys and values of this token join the memory. keys are kept as (dimension, number) pairs
    for(let r=0;r<h.dk;r++){let s=0;for(let e=h.k.p[r];e<h.k.p[r+1];e++)s+=h.k.w[e]*x[h.k.i[e]];if(s)k.push(r,s);s=0;for(let e=h.q.p[r];e<h.q.p[r+1];e++)s+=h.q.w[e]*x[h.q.i[e]];q[r]=s}
    for(const i of live){const o=h.from.get(i);if(o&&x[i])for(const[r,w]of o)v.push(r,x[i]*w)}
    if(k.length){let e=c.p[c.n];if(c.n+2>c.p.length)c.p=grow(c.p);if(e+k.length/2>c.d.length){c.d=grow(c.d);c.w=grow(c.w)}for(let i=0;i<k.length;i+=2){c.d[e]=k[i];c.w[e++]=k[i+1]}c.p[++c.n]=e;c.vals.push(v)}else{c.zero++;for(let i=0;i<v.length;i+=2)c.zv.set(v[i],(c.zv.get(v[i])||0)+v[i+1])}
    if(!want&&li==this.L.length-1)return;const n=c.n,P=c.p,Kd=c.d,Kw=c.w;let mx=c.zero?0:-Infinity;if(this.s.length<n)this.s=new Float64Array(n*2+64);const s=this.s;for(let j=0,e=0;j<n;j++){let t=0;for(const z=P[j+1];e<z;e++)t+=q[Kd[e]]*Kw[e];s[j]=t;if(t>mx)mx=t}
    let Z=c.zero?c.zero*Math.exp(-mx):0;for(let j=0;j<n;j++){const d=s[j]-mx;s[j]=d<-37?0:Math.exp(d);Z+=s[j]}
    const O=h.o,give=(r,v)=>{for(let e=O.p[r];e<O.p[r+1];e++)add.push(O.i[e],O.w[e]*v)};for(let j=0;j<n;j++){const a=s[j]/Z;if(a<this.cfg.attention_floor)continue;const u=c.vals[j];for(let i=0;i<u.length;i+=2)give(u[i],a*u[i+1])}
    if(c.zero){const a=Math.exp(-mx)/Z;if(a>this.cfg.attention_floor)for(const[r,w]of c.zv)give(r,a*w)}});
   for(let i=0;i<add.length;i+=2)this.put(add[i],add[i+1])
   // feed forward: only neurons that receive something, or have a positive bias, can fire
   const A=l.act,I=l.inn,hit=[];for(let n=live.length,z=0;z<n;z++){const j=live[z],v=x[j];if(v)for(let e=I.p[j];e<I.p[j+1];e++){const u=I.i[e];if(A[u]===0)hit.push(u);A[u]+=I.w[e]*v||1e-300}}
   if(!l.pos)l.pos=[...l.bias.keys()].filter(i=>l.bias[i]>0);for(const u of l.pos)if(A[u]===0){hit.push(u);A[u]=1e-300}
   const O=l.out;for(const u of hit){const a=A[u]+l.bias[u];A[u]=0;if(a>this.cfg.activation_floor&&this.fire)this.fire.push(li,u);if(a>this.cfg.activation_floor)for(let e=O.p[u];e<O.p[u+1];e++)this.put(O.i[e],O.w[e]*a)}})
  if(!want)return null;const U=this.U,y=this.y||(this.y=new Float64Array(this.V)),hot=this.hot||(this.hot=[]);for(const i of hot)y[i]=0;hot.length=0;for(const j of live){const v=x[j];if(v)for(let e=U.p[j];e<U.p[j+1];e++){const i=U.i[e];if(y[i]===0)hot.push(i);y[i]+=U.w[e]*v||1e-300}}return y}
 // softmax, then one draw. tokens with no score at all share zero
 // temperature: its choices are mostly exact ties far above everything else, so dividing the scores by it would change nothing.
 // below 1 the draw leans to the first of the tied words (0 always takes it), above 1 the runners-up catch up, 8 times flatter at 2. more than that and it wanders off the question
 sample(y,rnd,temp=1){let m=0;for(const i of this.hot)if(y[i]>m)m=y[i]
  if(temp<1){const c=this.hot.filter(i=>y[i]>m-40).sort((a,b)=>y[b]-y[a]||a-b);if(temp<=0)return c[0];const w=c.map((i,n)=>Math.exp((y[i]-m)/temp-n*(1/temp-1)/2));let r=rnd()*w.reduce((a,b)=>a+b,0);for(let n=0;n<c.length;n++){r-=w[n];if(r<=0)return c[n]}return c[0]}
  if(temp>1){const k=8**(1-temp),w=this.hot.map(i=>Math.exp((y[i]-m)*k));let r=rnd()*w.reduce((a,b)=>a+b,0);for(let n=0;n<w.length;n++){r-=w[n];if(r<=0)return this.hot[n]}return this.hot[0]}
  let Z=(this.V-this.hot.length)*Math.exp(-m);for(const i of this.hot)Z+=Math.exp(y[i]-m);let r=rnd()*Z;for(const i of this.hot){r-=Math.exp(y[i]-m);if(r<=0)return i}return this.hot[0]}
}
