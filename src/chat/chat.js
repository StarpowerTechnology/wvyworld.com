// The Chat planet's window: sidebar, talk, prompt bar, and the view of the room at the side. It is put together piece by piece as you fly in.
import { CHAT } from "../content.js";
import { makeInkBar } from "./ink-bar.js";
import { makeEar, speak, mute, canListen, canSpeak } from "./voice.js";
import { help } from "./care.js"; // care
const $=s=>document.querySelector("#chat "+s), clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)), CODE=/^([\s\S]*?)`{3}html\n([\s\S]*?)\n`{3}([\s\S]*)$/, KEY="wvy-threads-v2", PICK="wvy-model-2";
const svg=d=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`, PANEL="M3 4h18v16H3z M9 4v16", PLUS="M12 4v16M4 12h16";
const ICONS={ collapse:PANEL, expand:PANEL, fresh:PLUS, plus:PLUS, find:"M18 10a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0M16 16l5 5", send:"M12 20V4m-7 7 7-7 7 7", mic:"M12 3a3 3 0 0 1 3 3v6a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3M5 11a7 7 0 0 0 14 0M12 18v3", voice:"M4 9v6h4l5 4V5L8 9H4M16.5 9a4 4 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11", shut:"M5 5l14 14M19 5 5 19", replay:"M4 10a8 8 0 1 1 1 7M4 4v6h6", save:"M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5" };

export function makeChat({ onTalk, onOpen, onType }){
  const root=document.getElementById("chat"), side=$("aside"), pane=$(".pane"), field=$("textarea"), thread=$(".thread"), feed=$(".feed"), filter=$(".filter"), status=$(".status"), sendB=$(".send"), micB=$(".mic"), clock=$(".clock"), code=$("pre"), stage=$(".stage"), box=$(".compose");
  for(const [c,d] of Object.entries(ICONS)) $("."+c).insertAdjacentHTML("afterbegin",svg(d));
  const el=(p,t,s="",c="")=>{ const e=document.createElement(t); e.textContent=s; if(c) e.className=c; p.append(e); return e; }, narrow=()=>innerWidth<=1100;
  let chats=[], chat={turns:[]}, mind=null, mindOf="", ready=false, busy=null, jobs=0, file=null, url=null, aloud=false, spokenTo=false, since=0, tickT=0, before="";
  try{ chats=(JSON.parse(localStorage.getItem(KEY))||[]).filter(c=>Array.isArray(c?.turns)&&c.turns.length&&c.turns.every(t=>typeof t?.q==="string")).slice(0,40); }catch{}
  let pick=CHAT.models[0]; try{ pick=CHAT.models.find(m=>m.id===localStorage.getItem(PICK))||pick; }catch{}
  const modelOf=t=>CHAT.models.find(m=>m.id===t.by)||CHAT.models[0];
  // when the browser's storage is full, the newest chats are the ones that stay
  const store=()=>{ const all=chats.slice(0,40).map(c=>({turns:c.turns.map(({q,a,t,by})=>({q,a:a??null,t,by}))})); for(let n=all.length;n>0;n>>=1) try{ localStorage.setItem(KEY,JSON.stringify(all.slice(0,n))); if(n<all.length) status.textContent="Storage is full, so only your newest chats are kept"; return; }catch{} status.textContent="Storage is full, so this chat lasts until you close the page"; };
  const bar=makeInkBar(box,field), clean=s=>String(s).trim();
  const part=a=>{ const s=String(a??""), m=s.match(CODE); if(m) return { text:[m[1].trim(),m[3].trim()].filter(Boolean).join("\n"), src:m[2], name:(m[2].match(/<title>([^<]+)<\/title>/i)?.[1]||"WVY scene").trim() }; const cut=s.search(/`{3}html|`{3}h?t?m?$/); return cut<0?{text:s}:{text:s.slice(0,cut).trim(),part:s.length-cut}; };
  // --- sidebar
  function sidebar(on){ side.classList.toggle("off",!on); $(".expand").hidden=on; } $(".collapse").onclick=()=>sidebar(false); $(".expand").onclick=()=>sidebar(true); sidebar(!narrow());
  function list(){ const h=$(".history"), q=filter.value.toLowerCase(); h.replaceChildren(); for(const c of chats){ if(q&&!c.turns.some(t=>t.q.toLowerCase().includes(q))) continue; const b=el(h,"button",c.turns[0].q); b.classList.toggle("active",c===chat); b.onclick=()=>select(c); } }
  $(".find").onclick=()=>{ filter.hidden=!filter.hidden; filter.value=""; list(); if(!filter.hidden) filter.focus(); }; filter.oninput=list; $(".fresh").onclick=$(".plus").onclick=()=>select({turns:[]});
  function select(c){ halt(); shutFile(); chat=c; field.value=""; bar.write(); resize(); if(narrow()) sidebar(false); draw(); tell(); if(!matchMedia("(pointer:coarse)").matches) field.focus({preventScroll:true}); }
  // --- the talk
  const write=(body,s)=>{ body.replaceChildren(); s.split(/`{3}\w*\n([\s\S]*?)(?:\n`{3}|$)/).forEach((p,i)=>i%2?el(body,"pre",p):p&&body.append(p.replace(/^\n+|\n+$/g,""))); }; // short pieces of code sit in a box of their own
  function answer(t){ const p=part(t.a??t.now), a=t.el; if(!a) return; let body=a.querySelector(".text"), card=a.querySelector(".file"); body??=el(a,"div","","text"); const s=clean(p.text), had=body.dataset.t||"";
    if(s!==had){ if(s.startsWith(had)&&t.a==null&&!s.includes("```")){ const w=el(body,"span",s.slice(had.length),"new"); w.addEventListener("animationend",()=>w.className="",{once:true}); } else write(body,s); body.dataset.t=s; } a.classList.toggle("wait",t.a==null&&!s&&!p.part&&!t.err);
    if(p.src||p.part&&t.a==null||t.err){ if(!card){ card=el(a,"button","","file"); card.innerHTML=svg("M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16")+"<span><b></b><small></small></span>"+svg("M9 5l7 7-7 7"); } const k=clamp(Math.round((p.part||0)/modelOf(t).film*100),1,99); card.style.setProperty("--k",p.src||t.err?"0%":k+"%"); card.disabled=!p.src&&!t.err; card.querySelector("b").textContent=t.err||(p.src?p.name.replace(/[^\w-]+/g,"-")+".html":"Building your world"); card.querySelector("small").textContent=t.err?"Tap to try again":p.src?"HTML · Open on WVY's computer":k+"%"; card.onclick=()=>t.err?(delete t.err,ask(t)):openFile(p.name,p.src); } else card?.remove(); }
  function draw(){ thread.replaceChildren(); $(".title").textContent=chat.turns[0]?.q||"New chat"; root.classList.toggle("empty",!chat.turns.length);
    if(!chat.turns.length){ const h=el(thread,"div","","hello"); el(h,"p",pick.hello); const i=el(h,"div","","ideas"); for(const s of pick.ideas) el(i,"button",s).onclick=()=>say(s); }
    for(const t of chat.turns){ el(thread,"article",t.q,"me"); t.el=el(thread,"article","","wvy"); answer(t); } list(); feed.scrollTop=feed.scrollHeight; }
  const follow=()=>{ if(feed.scrollHeight-feed.scrollTop-feed.clientHeight<140) feed.scrollTop=feed.scrollHeight; };
  const tell=t=>onTalk({ turns:chat.turns.slice(-6).map(x=>({q:x.q,a:String(x.a??"").replace(CODE,(m,a,src,b)=>a+"```html\n<title>"+part(m).name+"</title>\n```"+b)})), busy:!!busy, text:busy?clean(part(t?.now).text)+(part(t?.now).part?"\n"+String(t.now).slice(-160):""):"" });
  function boot(){ if(mind&&mindOf===pick.id) return; mind?.terminate(); ready=false; mindOf=pick.id; mind=new Worker(new URL("./"+pick.worker,import.meta.url)); mind.onerror=e=>{ status.textContent="WVY could not load. Reload the page to try again"; console.error(e.message); };
    mind.onmessage=({data:m})=>{ if(m.load!==undefined) return; if(m.ready){ ready=true; if(busy) post(busy); return; } const t=busy; if(!t||m.id!==t.id){ if(m.error&&m.id===undefined) mind.onerror({message:m.error}); return; }
      if(m.error){ if(m.error==="stopped"){ const p=part(t.now); t.a=p.part?p.text||"Stopped.":t.now||"Stopped."; } else { t.err="That one tangled"; console.error(m.error); } busy=null; } else if(m.done){ t.a=m.text; t.t=m.t; busy=null; if(aloud||spokenTo) speak(part(t.a).text.replace(/`{3}[\s\S]*?(`{3}|$)/g,"").replace(/\p{Extended_Pictographic}/gu,"")); } else t.now=m.text;
      answer(t); follow(); tell(t); if(!busy){ store(); buttons(); $(".heard").textContent=clean(part(t.a).text); } }; mind.postMessage({load:true}); }
  const post=t=>{ t.id=++jobs; mind.postMessage({ id:t.id, turns:chat.turns.slice(0,chat.turns.indexOf(t)+1).map(({q,a,t})=>({q,a:a??null,t})) }); };
  function safe(t){ const a=help(t.q,chat.turns.slice(0,chat.turns.indexOf(t))); if(!a) return false; delete t.t; Object.assign(t,{a,now:"",by:"care"}); busy=null; answer(t); follow(); tell(t); store(); buttons(); $(".heard").textContent=a; if(aloud||spokenTo) speak(a); return true; } // care: a help line, and the model never sees the message
  function ask(t){ if(safe(t)) return; /* care */ busy=t; t.now=""; t.a=null; t.by=pick.id; answer(t); tell(t); buttons(); boot(); if(ready) post(t); }
  function halt(){ if(busy){ mind?.postMessage({stop:busy.id}); if(busy.a==null) busy.a=part(busy.now).text||"Stopped."; busy=null; buttons(); } ear.stop(); mute(); }
  function say(text){ text=text.trim().slice(0,600); if(!text||busy) return; spokenTo=ear.on||spokenTo&&field.value===text; ear.stop(); bar.send(); const t={q:text,a:null}; chat.turns.push(t); chats=[chat,...chats.filter(c=>c!==chat)]; field.value=""; bar.write(); resize(); draw(); ask(t); store(); }
  // --- the model picker under the prompt bar
  const which=$(".which"), menu=$(".models"); which.innerHTML="<span></span>"+svg("M6 15l6-6 6 6");
  const rows=CHAT.models.map(m=>{ const b=el(menu,"button"); b.type="button"; b.setAttribute("role","menuitemradio"); b.innerHTML="<span><b></b><small></small></span>"+svg("M5 12.5l4.5 4.5L19 7.5"); b.querySelector("b").textContent=m.name; b.querySelector("small").textContent=m.line; b.onclick=()=>choose(m); return b; });
  function picker(on,back){ menu.hidden=!on; which.setAttribute("aria-expanded",on); if(on) rows[CHAT.models.indexOf(pick)].focus({preventScroll:true}); else if(back) which.focus({preventScroll:true}); }
  function named(){ which.firstChild.textContent=pick.name; which.setAttribute("aria-label","Model: "+pick.name); rows.forEach((b,i)=>b.setAttribute("aria-checked",CHAT.models[i]===pick)); }
  function choose(m){ picker(false,true); if(m===pick||busy) return; pick=m; try{ localStorage.setItem(PICK,m.id); }catch{} status.textContent=""; named(); if(!chat.turns.length) draw(); boot(); }
  which.onclick=()=>picker(menu.hidden); addEventListener("pointerdown",e=>{ if(!menu.hidden&&!e.target.closest?.("#chat .under")) picker(false); },true);
  $(".under").addEventListener("keydown",e=>{ e.stopPropagation(); if(menu.hidden) return; const i=rows.indexOf(document.activeElement), d={ArrowDown:1,ArrowUp:-1}[e.key]; if(e.key==="Escape") picker(false,true); else if(e.key==="Tab") picker(false); else if(d){ e.preventDefault(); rows[(i+d+rows.length)%rows.length].focus(); } }); named();
  // --- the prompt bar
  function buttons(){ const full=!!field.value.trim(); sendB.classList.toggle("stop",!!busy); sendB.disabled=!busy&&!full; which.disabled=!!busy; sendB.setAttribute("aria-label",busy?"Stop":"Send"); micB.hidden=!canListen; micB.classList.toggle("on",ear.on); micB.setAttribute("aria-label",ear.on?"Stop listening":"Talk"); }
  function resize(){ field.style.height="auto"; field.style.height=Math.min(field.scrollHeight,112)+"px"; buttons(); }
  const ear=makeEar({ onLevel:k=>bar.hear(k), onText:s=>{ field.value=(before?before+" ":"")+s; bar.write(); resize(); field.scrollTop=field.scrollHeight; spokenTo=true; onType(); }, onState(on,note){ box.classList.toggle("live",on); field.placeholder=on?"Listening…":CHAT.ask; bar.awake(on||document.activeElement===field); clearInterval(tickT); clock.hidden=!on; if(on){ before=field.value.trim(); since=Date.now(); const f=()=>{ const s=Math.floor((Date.now()-since)/1e3); clock.textContent=Math.floor(s/60)+":"+String(s%60).padStart(2,"0"); }; f(); tickT=setInterval(f,500); status.textContent=""; } else if(note) status.textContent=note; buttons(); } });
  field.placeholder=CHAT.ask; micB.onclick=()=>{ ear.on?ear.stop():ear.start(); buttons(); }; sendB.onclick=()=>busy?halt2():say(field.value); const halt2=()=>mind?.postMessage({stop:busy.id});
  $(".voice").hidden=!canSpeak; $(".voice").onclick=e=>{ aloud=!aloud; e.currentTarget.classList.toggle("active",aloud); e.currentTarget.setAttribute("aria-pressed",aloud); if(!aloud) mute(); };
  field.addEventListener("input",()=>{ spokenTo=false; bar.write(); resize(); onType(); }); field.addEventListener("focus",()=>bar.awake(true)); field.addEventListener("blur",()=>bar.awake(ear.on)); field.addEventListener("keyup",e=>e.stopPropagation());
  field.addEventListener("keydown",e=>{ e.stopPropagation(); if(e.key==="Enter"&&!e.shiftKey&&!e.isComposing){ e.preventDefault(); if(!busy) say(field.value); } if(e.key==="Escape"){ ear.stop(); field.blur(); } });
  // --- a finished world opens on the mascot's computer; the page it runs in is walled off from this one
  const mode=c=>{ code.hidden=!c; stage.classList.toggle("under",c); $(".see").classList.toggle("active",!c); $(".code").classList.toggle("active",c); };
  function openFile(name,src){ shutFile(); file={name,src,on:false}; root.classList.add("filed"); $(".filename").textContent=name; code.textContent=src; mode(false); url=URL.createObjectURL(new Blob([src],{type:"text/html"})); $(".save").href=url; $(".save").download=name.replace(/[^\w-]+/g,"-")+".html"; if(narrow()) sidebar(false); onOpen(name); }
  function shutFile(){ if(!file) return; file=null; root.classList.remove("filed"); stage.replaceChildren(); code.textContent=""; code.hidden=true; URL.revokeObjectURL(url); onOpen(null); }
  function run(){ const f=document.createElement("iframe"); f.setAttribute("sandbox","allow-scripts"); f.title=file.name; f.src="viewer.html"; const src=file.src; f.onload=()=>{ f.onload=null; f.contentWindow.postMessage(src,"*"); setTimeout(()=>f.classList.add("on"),500); }; stage.replaceChildren(f); }
  $(".shut").onclick=shutFile; $(".see").onclick=()=>mode(false); $(".code").onclick=()=>mode(true); $(".replay").onclick=()=>{ mode(false); if(file?.on) run(); };
  // --- putting the window together: tiles for the walls, then everything that sits on them
  const walls=$(".walls"), tiles=[], bits=[]; const rnd=i=>{ const s=Math.sin(i*127.1+3.7)*43758.5453; return s-Math.floor(s); };
  function wall(){ walls.replaceChildren(); tiles.length=0; bits.length=0; const R=root.getBoundingClientRect(), rects=[[side,side.classList.contains("off")||narrow()?0:2,7],[$(".main"),narrow()?4:5,7]]; let n=0;
    for(const [e,cx,cy] of rects){ if(!cx) continue; const r=e.getBoundingClientRect(); for(let y=0;y<cy;y++) for(let x=0;x<cx;x++){ const t=el(walls,"i"), i=n++; Object.assign(t.style,{left:Math.floor(r.x-R.x+x*r.width/cx)+"px",top:Math.floor(r.y-R.y+y*r.height/cy)+"px",width:Math.ceil(r.width/cx)+1+"px",height:Math.ceil(r.height/cy)+1+"px",background:getComputedStyle(e).getPropertyValue("--wall")}); tiles.push({t,at:.34*(1-(y+.5)/cy)+.24*rnd(i),dx:(rnd(i+9)-.5)*900,dy:(rnd(i+19)-.75)*900,dz:-900-900*rnd(i+29),rx:(rnd(i+39)-.5)*260,ry:(rnd(i+49)-.5)*260}); } }
    [...root.querySelectorAll("aside>*, .main>header, .hello, .thread>article, .compose, .under")].forEach((t,i)=>bits.push({t,at:.50+.028*Math.min(i,10),dx:(rnd(i+3)-.5)*260,dy:60+90*rnd(i+5),dz:-420,rx:(rnd(i+7)-.5)*90,ry:(rnd(i+8)-.5)*90})); }
  let built=-1; const out=u=>1-(1-u)**4;
  function assemble(k){ k=clamp(k); if(k===built) return; const was=built; built=k; root.hidden=k<=0; if(k<=0){ bar.awake(false); ear.stop(); return; } if(was<=0||was>=1&&k<1) wall(); const done=k>=1; root.classList.toggle("done",done); root.inert=k<.98;
    for(const [L,span] of [[tiles,.42],[bits,.22]]) for(const o of L){ const u=out(clamp((k-o.at)/span)), m=1-u; o.t.style.transform=done||m<.001?"":`translate3d(${o.dx*m}px,${o.dy*m}px,${o.dz*m}px) rotateX(${o.rx*m}deg) rotateY(${o.ry*m}deg)`; o.t.style.opacity=done?"":clamp(u*1.6); }
    if(done){ bar.size(); resize(); feed.scrollTop=feed.scrollHeight; } }
  addEventListener("resize",()=>{ if(built>0&&built<1) wall(); resize(); });
  draw(); resize();
  return { boot, assemble, shutFile, get file(){ return !!file; }, get turns(){ return chat.turns; }, get busy(){ return !!busy; }, get ready(){ return ready; }, say, select,
    /** the part of the window that shows the room */
    room(){ const r=pane.getBoundingClientRect(); return [r.x,r.y,r.width,r.height]; }, holds:t=>!!t?.closest?.("#chat aside, #chat .main, #chat .tools, #chat pre"),
    /** the camera has reached the monitor: the world starts running on it */
    runFile([x,y,w,h]){ Object.assign(stage.style,{left:x+"px",top:y+"px",width:w+"px",height:h+"px"}); if(file&&!file.on){ file.on=true; run(); } } };
}
