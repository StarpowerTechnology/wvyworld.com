// The clean chat: chat.html without any 3D. It uses the same models (content.js, the workers beside this file)
// and the same saved chats as the Chat planet, so a talk started in one is there in the other.
import { CHAT } from "../content.js";
import { makeInkBar } from "./ink-bar.js";
import { makeEar, canListen, mute } from "./voice.js";
import { actions, makeHeat } from "./actions.js";
import { help } from "./care.js"; // care
const $=s=>document.querySelector(s), KEY="wvy-threads-v2", PICK="wvy-model-2";
const side=$("aside"), pane=$("section"), stage=$("#stage"), code=$("section pre"), field=$("textarea"), thread=$("#thread"), feed=$("#feed"), filter=$("#filter"), status=$("#status"), send=$("#send"), which=$("#which"), menu=$("#models");
const svg=d=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`, PANEL="M3 4h18v16H3z M9 4v16", PLUS="M12 4v16M4 12h16";
for(const [id,d] of Object.entries({ collapse:PANEL, expand:PANEL, fresh:PLUS, plus:PLUS, find:"M18 10a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0M16 16l5 5", send:"M12 20V4m-7 7 7-7 7 7", mic:"M12 3a3 3 0 0 1 3 3v6a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3M5 11a7 7 0 0 0 14 0M12 18v3", closePane:"M5 5l14 14M19 5 5 19", replay:"M4 10a8 8 0 1 1 1 7M4 4v6h6", save:"M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5" })) $("#"+id).insertAdjacentHTML("afterbegin",svg(d));
const el=(p,t,s="",c="")=>{ const e=document.createElement(t); e.textContent=s; if(c) e.className=c; p.append(e); return e; };
const narrow=()=>innerWidth<=950, touch=matchMedia("(pointer:coarse)").matches;

// --- saved chats: { turns:[{ q: question, a: answer, t: the answer as tokens, by: model id, all: every try at the last answer, n: the one on show }] }
let chats=[], chat={turns:[]};
try{ chats=(JSON.parse(localStorage.getItem(KEY))||[]).filter(c=>Array.isArray(c?.turns)&&c.turns.length&&c.turns.every(t=>typeof t?.q==="string")).slice(0,40); }catch{}
function store(){ // when the browser's storage is full, the newest chats are the ones that stay
  const all=chats.slice(0,40).map(c=>({turns:c.turns.map(({q,a,t,by,all,n})=>({q,a:a??null,t,by,all,n}))}));
  try{ return localStorage.setItem(KEY,JSON.stringify(all)); }catch{ for(const c of all) for(const t of c.turns){ delete t.all; delete t.n; } } // the earlier tries are the first to go
  for(let n=all.length;n>0;n>>=1) try{ localStorage.setItem(KEY,JSON.stringify(all.slice(0,n))); if(n<all.length) status.textContent="Storage is full, so only your newest chats are kept"; return; }catch{}
  status.textContent="Storage is full, so this chat lasts until you close the page"; }

// --- sidebar
function sidebar(on){ side.hidden=!on; $("#shade").hidden=!on; $("#expand").hidden=on; }
$("#collapse").onclick=$("#shade").onclick=()=>sidebar(false); $("#expand").onclick=()=>sidebar(true); sidebar(!narrow());
function list(){ const box=$("#history"), q=filter.value.toLowerCase(); box.replaceChildren();
  for(const c of chats){ if(q&&!c.turns.some(t=>t.q.toLowerCase().includes(q))) continue; const b=el(box,"button",c.turns[0].q); b.classList.toggle("active",c===chat); b.onclick=()=>select(c); } }
$("#find").onclick=()=>{ filter.hidden=!filter.hidden; filter.value=""; list(); if(!filter.hidden) filter.focus(); }; filter.oninput=list;
$("#fresh").onclick=$("#plus").onclick=()=>select({turns:[]});
function select(c){ halt(); ear.stop(); mute(); if(ready) status.textContent=""; closePane(); chat=c; field.value=""; resize(); if(narrow()) sidebar(false); draw(); if(!touch) field.focus(); }

// --- the talk. An answer is words, and sometimes one ```html film, which becomes a card
const FILM=/^([\s\S]*?)`{3}html\n([\s\S]*?)\n`{3}([\s\S]*)$/;
function parts(a){ const s=String(a??""), m=s.match(FILM); if(m) return { text:[m[1].trim(),m[3].trim()].filter(Boolean).join("\n"), src:m[2], name:(m[2].match(/<title>([^<]+)<\/title>/i)?.[1]||"WVY scene").trim().replace(/[^\w-]+/g,"-")+".html" };
  const cut=s.search(/`{3}html|`{3}h?t?m?$/); return cut<0?{text:s.trim()}:{text:s.slice(0,cut).trim(),part:s.length-cut}; }
function answer(t){ const a=t.el; if(!a) return; a.querySelector(".acts")?.remove(); const p=parts(t.a??t.now), going=t.a==null&&!t.err;
  const body=a.querySelector(".text")||el(a,"div","","text"); if(body.dataset.t!==p.text){ body.dataset.t=p.text; body.replaceChildren(); p.text.split(/`{3}\w*\n([\s\S]*?)(?:\n`{3}|$)/).forEach((s,i)=>i%2?el(body,"pre",s):s&&body.append(s.replace(/^\n+|\n+$/g,""))); }
  a.classList.toggle("wait",t===busy&&!p.text&&!p.part);
  let card=a.querySelector(".file"); if(!p.src&&!t.err&&!(p.part&&going)){ card?.remove(); return; }
  if(!card){ card=el(a,"button","","file"); card.type="button"; card.innerHTML=svg("M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16")+"<span><b></b><small></small></span>"+svg("M9 5l7 7-7 7"); }
  const film=(CHAT.models.find(m=>m.id===t.by)||CHAT.models[0]).film, k=Math.min(99,Math.max(1,Math.round((p.part||0)/film*100)))+"%", open=p.src||t.err;
  card.style.setProperty("--k",open?"0%":k); card.disabled=!open; card.querySelector("b").textContent=t.err||(p.src?p.name:"Building your world"); card.querySelector("small").textContent=t.err?"Tap to try again":p.src?"HTML · Open preview":k;
  card.onclick=()=>{ if(!t.err) openPane(p.name,p.src); else if(!busy) ask(t); }; }
function reply(t){ answer(t); if(t===busy||t.err||!t.el) return; const p=parts(t.a); // the buttons come once the answer is finished
  t.el.append(actions({ text:p.text, src:p.src, last:t===chat.turns.at(-1), tries:t.all?.length, n:t.n, onAgain:()=>again(t), onTry:n=>{ mute(); show(t,n); reply(t); store(); }, note:s=>status.textContent=s })); }
function draw(){ thread.replaceChildren(); $("#title").textContent=chat.turns[0]?.q||"New chat";
  if(!chat.turns.length){ const h=el(thread,"div","","hello"); el(h,"p",pick.hello); const i=el(h,"div","","ideas"); for(const s of pick.ideas){ const b=el(i,"button",s); b.type="button"; b.onclick=()=>say(s); } }
  for(const t of chat.turns){ el(thread,"article",t.q,"me"); t.el=el(thread,"article"); reply(t); } list(); feed.scrollTop=feed.scrollHeight; }

// --- the model, thinking in its own thread. It is fetched when somebody starts to type, not before
let pick=CHAT.models[0], mind=null, mindOf="", ready=false, busy=null, jobs=0;
try{ pick=CHAT.models.find(m=>m.id===localStorage.getItem(PICK))||pick; }catch{}
function failed(why){ console.error(why); mind?.terminate(); mind=null; mindOf=""; ready=false; status.textContent=""; if(busy){ busy.err=pick.name+" could not load"; const t=busy; busy=null; const back=settle(t); reply(t); buttons(); if(back) status.textContent=back; } else status.textContent=pick.name+" could not load"; }
function boot(){ if(mind&&mindOf===pick.id) return; mind?.terminate(); ready=false; mindOf=pick.id; status.textContent="Loading "+pick.name;
  const w=mind=new Worker(new URL("./"+pick.worker,import.meta.url)); w.onerror=e=>{ if(w===mind) failed(e.message); };
  w.onmessage=({data:m})=>{ if(w!==mind) return;
    if(m.load!==undefined){ status.textContent=`Loading ${pick.name} ${Math.min(99,Math.floor(m.load*100))}%`; return; }
    if(m.ready){ ready=true; status.textContent=""; if(busy) post(busy); return; }
    if(m.error&&m.id===undefined) return failed(m.error);
    const t=busy; if(!t||m.id!==t.id) return;
    if(m.error==="stopped") t.a=parts(t.now).text||"Stopped."; else if(m.error){ t.err="That one tangled"; console.error(m.error); } else if(m.done){ t.a=m.text; t.t=m.t; } else t.now=m.text;
    let back=""; if(m.error||m.done){ busy=null; back=settle(t); }
    const near=feed.scrollHeight-feed.scrollTop-feed.clientHeight<140; reply(t); if(near) feed.scrollTop=feed.scrollHeight;
    if(!busy){ store(); if(back) status.textContent=back; buttons(); $("#heard").textContent=parts(t.a).text||t.err||""; } };
  w.postMessage({load:true}); }
function post(t){ t.id=++jobs; mind.postMessage({ id:t.id, temp:heat.value, turns:chat.turns.slice(0,chat.turns.indexOf(t)+1).map(({q,a,t})=>({q,a:a??null,t})) }); }
function ask(t){ if(safe(t)) return; /* care */ mute(); if(ready) status.textContent=""; delete t.err; delete t.t; Object.assign(t,{now:"",a:null,by:pick.id}); busy=t; answer(t); buttons(); boot(); if(ready) post(t); }
function safe(t){ const a=help(t.q,chat.turns.slice(0,chat.turns.indexOf(t))); if(!a) return false; mute(); if(ready) status.textContent=""; delete t.err; delete t.t; Object.assign(t,{a,by:"care"}); busy=null; settle(t); reply(t); store(); buttons(); $("#heard").textContent=a; return true; } // care: a help line, and the model never sees the message
function halt(){ if(!busy) return; const t=busy; busy=null; if(ready) mind.postMessage({stop:t.id}); t.a=parts(t.now).text||"Stopped."; settle(t); reply(t); store(); buttons(); }
// trying again keeps the answers that came before, so a good one is never lost
function show(t,n){ const {a,t:k,by}=t.all[n]; Object.assign(t,{a,t:k,by,n}); }
function again(t){ if(busy) return; if(t.a!=null&&!t.all) Object.assign(t,{all:[{a:t.a,t:t.t,by:t.by}],n:0}); ask(t); }
function settle(t){ if(!t.all) return ""; const same=t.all.findIndex(v=>v.a===t.a), why=t.err;
  if(why||t.a==="Stopped."||same>=0){ delete t.err; show(t,same<0?t.n:same); return why?why+", so your last answer is back":same<0?"":heat.value?"Same answer again. Try asking another way":"Same answer again, because the temperature is 0"; }
  t.all.push({a:t.a,t:t.t,by:t.by}); if(t.all.length>5) t.all.shift(); t.n=t.all.length-1; return ""; }
function say(text){ text=text.trim().slice(0,600); if(!text||busy) return; ear.stop(); bar.send(); const t={q:text,a:null}, was=chat.turns.at(-1); if(was){ delete was.all; delete was.n; } chat.turns.push(t); chats=[chat,...chats.filter(c=>c!==chat)]; field.value=""; resize(); busy=t; draw(); ask(t); store(); }

// --- prompt bar. Letters fly up out of a pile of symbols (ink-bar.js). The pile only shows while somebody types or talks
const box=$(".compose"), bar=makeInkBar(box,field,{tucked:true}), mic=$("#mic"), clock=$("#clock"); let sink=0, before="", ticking=0;
function pile(){ const on=ear.on||!!field.value; clearTimeout(sink); const set=()=>{ box.classList.toggle("up",on); bar.rise(on); bar.awake(on); }; if(on) set(); else sink=setTimeout(set,700); }
const ear=makeEar({ onLevel:k=>bar.hear(k), onText(s){ field.value=((before?before+" ":"")+s).slice(0,600); resize(); field.scrollTop=field.scrollHeight; boot(); },
  onState(on,note){ mic.classList.toggle("on",on); mic.title=on?"Stop listening":"Talk"; mic.setAttribute("aria-label",mic.title); field.placeholder=on?"Listening…":CHAT.ask; clearInterval(ticking); clock.hidden=!on;
    if(on){ before=field.value.trim(); const t0=Date.now(), show=()=>{ const s=Math.floor((Date.now()-t0)/1e3); clock.textContent=Math.floor(s/60)+":"+String(s%60).padStart(2,"0"); }; show(); ticking=setInterval(show,500); } else if(note) status.textContent=note; pile(); } });
mic.hidden=!canListen; mic.onclick=()=>ear.on?ear.stop():ear.start();
function buttons(){ send.classList.toggle("stop",!!busy); send.disabled=!busy&&!field.value.trim(); send.title=busy?"Stop":"Send"; send.setAttribute("aria-label",send.title); which.disabled=!!busy; }
function resize(){ field.style.height="auto"; field.style.height=Math.min(field.scrollHeight,112)+"px"; bar.write(); pile(); buttons(); }
field.oninput=()=>{ resize(); if(field.value.trim()) boot(); };
field.onkeydown=e=>{ if(e.key==="Enter"&&!e.shiftKey&&!e.isComposing){ e.preventDefault(); if(!busy) say(field.value); } };
$("form").onsubmit=e=>{ e.preventDefault(); busy?halt():say(field.value); if(!touch) field.focus(); };

// when the bar grows, the end of the talk stays in sight
let low=true; feed.addEventListener("scroll",()=>{ low=feed.scrollHeight-feed.scrollTop-feed.clientHeight<40; }); new ResizeObserver(()=>{ if(low) feed.scrollTop=feed.scrollHeight; }).observe(feed);

// --- model picker
which.innerHTML="<span></span>"+svg("M6 15l6-6 6 6");
const rows=CHAT.models.map(m=>{ const b=el(menu,"button"); b.type="button"; b.setAttribute("role","menuitemradio"); b.innerHTML="<span><b></b><small></small></span>"+svg("M5 12.5l4.5 4.5L19 7.5"); b.querySelector("b").textContent=m.name; b.querySelector("small").textContent=m.line; b.onclick=()=>choose(m); return b; });
function picker(on,back){ if(on) heat.close(); menu.hidden=!on; which.setAttribute("aria-expanded",on); if(on) rows[CHAT.models.indexOf(pick)].focus(); else if(back) which.focus(); }
function named(){ which.firstChild.textContent=pick.name; which.setAttribute("aria-label","Model: "+pick.name); rows.forEach((b,i)=>b.setAttribute("aria-checked",CHAT.models[i]===pick)); heat.use(pick); }
function choose(m){ picker(false,true); if(m===pick||busy) return; pick=m; try{ localStorage.setItem(PICK,m.id); }catch{} mind?.terminate(); mind=null; ready=false; status.textContent=""; named(); if(!chat.turns.length) draw(); if(field.value.trim()) boot(); }
which.onclick=()=>picker(menu.hidden); addEventListener("pointerdown",e=>{ if(!menu.hidden&&!e.target.closest(".under")) picker(false); });
$(".under").onkeydown=e=>{ if(menu.hidden) return; const i=rows.indexOf(document.activeElement), d={ArrowDown:1,ArrowUp:-1}[e.key]; if(e.key==="Escape"){ e.stopPropagation(); picker(false,true); } else if(e.key==="Tab") picker(false); else if(d){ e.preventDefault(); rows[(i+d+rows.length)%rows.length].focus(); } };

const heat=makeHeat(which,{ onOpen:()=>picker(false) });

// --- preview. The film runs in viewer.html, walled off from this page
let file=null, url="";
function mode(c){ code.hidden=!c; stage.hidden=c; $("#preview").classList.toggle("active",!c); $("#code").classList.toggle("active",c); }
function run(){ const f=document.createElement("iframe"), src=file; f.setAttribute("sandbox","allow-scripts"); f.title="Preview"; f.src="viewer.html"; f.onload=()=>{ f.onload=null; f.contentWindow.postMessage(src,"*"); }; stage.replaceChildren(f); }
function closePane(){ if(file===null) return; file=null; pane.hidden=true; stage.replaceChildren(); code.textContent=""; URL.revokeObjectURL(url); }
function openPane(name,src){ closePane(); file=src; pane.hidden=false; mode(false); $("#filename").textContent=name; code.textContent=src; url=URL.createObjectURL(new Blob([src],{type:"text/html"})); $("#save").href=url; $("#save").download=name; run(); }
$("#code").onclick=()=>mode(true); $("#preview").onclick=()=>mode(false); $("#closePane").onclick=closePane; $("#replay").onclick=()=>{ mode(false); run(); };
addEventListener("keydown",e=>{ if(e.key!=="Escape") return; if(ear.on) ear.stop(); else if(file!==null) closePane(); else if(narrow()) sidebar(false); });

named(); select({turns:[]});
