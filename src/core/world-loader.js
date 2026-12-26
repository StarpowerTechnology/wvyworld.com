// Worlds that come with their own renderer: Night Island and the WVY room. Each draws on its own see-through canvas above space,
// in its own thread where the browser allows it, with the camera the page sends.
export function makeGuest({id,file,make,lite,warm,local,extra}){
  const g={ id, ready:false, failed:false, shown:0, kShown:0, pose:null, canvas:null, note:'', steps:0 }; let worker=null, G=null, wait=false, n=0, size=null, held=0, saved=null, going=null, chat=null, sentAt=0;
  const cv=()=>{ const c=document.createElement('canvas'); c.className='guest'; c.id='guest-'+id; c.setAttribute('aria-hidden','true'); g.canvas?.remove(); document.getElementById('gl').after(c); g.canvas=c; c.style.opacity=0; return c; };
  const inside=async()=>{ const M=await import(file), c=cv(); G=await M[make]({canvas:c,lite,extra:await extra,progress:t=>{ g.steps++; g.note=t||g.note; }}); if(size) G.size(...size); for(const f of warm) G.frame(f); g.ready=true; };
  g.load=()=>going??=(async()=>{ try{
      if(local||!('OffscreenCanvas' in self)||!HTMLCanvasElement.prototype.transferControlToOffscreen) return await inside();
      const more=await extra; try{ await new Promise((ok,no)=>{ const c=cv().transferControlToOffscreen(); worker=new Worker(new URL('./world-worker.js',import.meta.url),{type:'module'}); worker.onerror=e=>no(new Error(e.message||'worker')); worker.onmessage=e=>{ const m=e.data; if(m.progress!==undefined){ g.steps++; g.note=m.progress||g.note; } else if(m.ready) ok(); else if(m.error){ console.error(m.error); g.ready?wait=false:no(new Error(m.error)); } else if(m.drawn){ wait=false; place(m.box); g.kShown=m.k; g.shown=m.drawn; g.pose=m.pose; } }; worker.postMessage({init:file,canvas:c,lite,size,warm,extra:more},[c]); }); g.ready=true; }
      catch(err){ worker?.terminate(); worker=null; wait=false; await inside(); }
    }catch(err){ g.failed=true; console.error(err); } })();
  const place=b=>{ if(!b||place.b===b.join()) return; place.b=b.join(); Object.assign(g.canvas.style,{left:b[0]+'px',top:b[1]+'px',width:b[2]+'px',height:b[3]+'px'}); };
  g.size=(w,h,dp)=>{ size=[w,h,dp]; if(!g.ready) return; if(G) G.size(...size); else worker.postMessage({size}); };
  g.chat=m=>{ if(m.turns) chat=m; if(!g.ready) return; if(G) G.chat(m); else worker.postMessage({chat:m}); };
  g.frame=(m,dt)=>{ // a slow world skips frames instead of queueing them; what you did meanwhile is kept
    if(!g.ready) return false; held+=dt; if(m.input&&saved){ const a=saved,b=m.input; b.look=[a.look[0]+b.look[0],a.look[1]+b.look[1]]; b.zoom*=a.zoom; b.iris*=a.iris; b.stir=b.stir||a.stir; } if(m.enter) g.enter=m.enter;
    if(wait&&performance.now()-sentAt<4e3){ saved=m.input||null; return false; } saved=null; if(g.enter){ m.enter=g.enter; g.enter=null; } if(chat&&!g.told){ g.told=true; g.chat(chat); } m.dt=held; held=0; m.n=++n; if(G){ place(m.box); g.pose=G.frame(m); g.kShown=m.open??m.k; g.shown=n; } else { wait=true; sentAt=performance.now(); worker.postMessage({frame:m}); } return true; };
  return g;
}
