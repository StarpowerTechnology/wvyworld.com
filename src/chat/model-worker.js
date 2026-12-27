// WVY-23M thinking in its own thread, so the picture never stops while it writes.
importScripts('model.js');
let model=null, stop=0;
const CODE=/`{3}html\n([\s\S]*?)\n`{3}/, title=src=>(src.match(/<title>([^<]+)<\/title>/i)?.[1]||'WVY scene').trim(), short=a=>a.replace(CODE,(m,src)=>'[sent file: '+title(src)+'.html]');
function prompt(turns){ const T=model.tok, S=T.special, parts=turns.map((t,i)=>{ const seg=[S['<|user|>'],...T.encode(t.q),S['<|assistant|>']]; if(i<turns.length-1) seg.push(...T.encode(short(t.a||'')),S['<|end|>']); return seg; });
  while(parts.length>1&&parts.flat().length+1>model.cfg.max_seq_len-600) parts.shift(); return [S['<|bos|>'],...parts.flat()].slice(0,model.cfg.max_seq_len-200); }
async function load(){ const get=async n=>{ const r=await fetch('../../models/wvy-23m/'+n); if(!r.ok) throw new Error(n+' did not load'); return r; }, meta=Promise.all(['config.json','tokenizer.json'].map(n=>get(n).then(r=>r.json()))), SIZE=46356472, buf=new Uint8Array(SIZE); let got=0;
  await Promise.all([0,1].map(async i=>{ let at=i*24e6; const rd=(await get('wvy-23m-'+i+'.bin')).body.getReader(); for(;;){ const {done,value}=await rd.read(); if(done) break; buf.set(value,at); at+=value.length; got+=value.length; postMessage({load:got/SIZE}); } }));
  if(got!==SIZE) throw new Error('the model file is incomplete'); const [cfg,tok]=await meta; model=new WVY.Model(cfg,tok,buf.buffer); postMessage({ready:true}); }
onmessage=async e=>{ const m=e.data; try{ if(m.load) return await load(); if(m.stop){ stop=m.stop; return; } if(m.turns){ const t0=performance.now(); const text=await model.generate(prompt(m.turns),ids=>{ if(stop===m.id) throw new Error('stopped'); postMessage({id:m.id,n:ids.length,text:model.tok.decode(ids)}); },1000,m.temp||0); postMessage({id:m.id,done:true,text,n:model.n,ms:performance.now()-t0}); } }catch(err){ postMessage({id:m.id,error:String(err&&err.message||err)}); } };
