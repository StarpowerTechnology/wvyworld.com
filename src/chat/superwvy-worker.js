// SuperWVY thinking in its own thread. ?m= in the worker's address says which one, a folder name in models/. It speaks the same messages as model-worker.js, so the chat window can use either.
// model.bin is gzip: three lengths, then config, tokenizer and a spare part as JSON, then the weights as safetensors on an 8 byte step.
importScripts('superwvy.js');
let model=null, tok=null, stop=0, seen='';
// an answer is saved as one character for each token. numbers from 55296 on move up by 2048, past the 2048 that are only halves of a character
const toChar=t=>String.fromCodePoint(t<55296?t:t+2048), toToken=c=>(c=c.codePointAt(0))<57344?c:c-2048;
const rest=()=>new Promise(r=>{ const c=new MessageChannel; c.port1.onmessage=r; c.port2.postMessage(0); });
// a line that starts with one space is how it writes a new line, except inside a film
const tidy=s=>s.split(/(`{3}html\n[\s\S]*?(?:\n`{3}|$))/).map((p,i)=>i%2?p:p.replace(/\n (?=\S)/g,'\n')).join('').replace(/^\s+/,'');
async function load(){ const r=await fetch('../../models/'+(new URL(location).searchParams.get('m')||'superwvy-56b-zero-1m')+'/model.bin'); if(!r.ok) throw new Error('model.bin did not load');
  const raw=await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), h=new DataView(raw), [nc,nt,nx]=[0,4,8].map(i=>h.getUint32(i,true)), json=(at,n)=>JSON.parse(new TextDecoder().decode(new Uint8Array(raw,at,n))), end=12+nc+nt+nx;
  tok=new Tokenizer(json(12+nc,nt)); model=new Model(raw.slice(end+(8-end%8)%8),json(12,nc)); postMessage({ready:true}); }
async function answer({id,turns,temp=1}){ const t0=performance.now(), check=()=>{ if(stop===id) throw new Error('stopped'); }, q=turns.at(-1).q;
  // it remembers its own answers as the exact tokens it wrote, so answers by another model are left out
  const past=turns.slice(0,-1).filter(t=>t.t).map(({q,t})=>({q,t})), key=JSON.stringify(past);
  if(seen!==key){ seen=''; model.reset(); model.forward(0,false); let n=0; for(const p of past){ model.forward(1,false); for(const t of tok.encode(p.q)) model.forward(t,false); model.forward(2,false); for(const c of p.t){ model.forward(toToken(c),false); if(++n%600===0){ await rest(); check(); } } model.forward(3,false); } }
  seen=''; model.forward(1,false); for(const t of tok.encode(q)) model.forward(t,false);
  let y=model.forward(2), ids='', text='', tick=performance.now(); const cfg=model.cfg;
  for(let n=0;n<cfg.max_new_tokens&&model.n<cfg.max_position_embeddings;n++){ const t=model.sample(y,Math.random,temp); if(t===cfg.eos_token_id) break; ids+=toChar(t); text+=tok.text[t];
    if(performance.now()-tick>60){ postMessage({id,text:tidy(text)}); await rest(); check(); tick=performance.now(); } y=model.forward(t); }
  model.forward(3,false); seen=JSON.stringify([...past,{q,t:ids}]); postMessage({id,done:true,text:tidy(text).trim(),t:ids,n:ids.length,ms:performance.now()-t0}); }
onmessage=async e=>{ const m=e.data; try{ if(m.load) return await load(); if(m.stop){ stop=m.stop; return; } if(m.turns) await answer(m); }catch(err){ postMessage({id:m.id,error:String(err&&err.message||err)}); } };
