// A visiting world drawn in its own thread.
let G=null;
onmessage=async e=>{ const m=e.data; try{
  if(m.init){ const M=await import(m.init), make=M.createNight||M.createRoom||M.createField; G=await make({canvas:m.canvas,lite:m.lite,extra:m.extra,progress:t=>postMessage({progress:t||''}),mk:()=>new OffscreenCanvas(4,4)}); if(m.size) G.size(...m.size); for(const f of m.warm||[]) G.frame(f); postMessage({ready:true}); return; }
  if(m.size) G.size(...m.size); if(m.chat) G.chat?.(m.chat); if(m.frame){ const r=G.frame(m.frame); postMessage({drawn:m.frame.n,box:m.frame.box,k:m.frame.open??m.frame.k,pose:r}); }
}catch(err){ postMessage({error:String(err&&err.stack||err)}); } };
