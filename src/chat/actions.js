// The buttons under each answer (copy, read aloud, try again, earlier tries) and the temperature control beside the model picker.
import { speak, mute, canSpeak } from "./voice.js";
const HEAT="wvy-heat", svg=d=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const COPY="M9 9h11v11H9z M5 15H4V4h11v1", DONE="M5 12.5l4.5 4.5L19 7.5", VOICE="M4 9v6h4l5 4V5L8 9H4M16.5 9a4 4 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11", STOP="M7 7h10v10H7z", AGAIN="M4 10a8 8 0 1 1 1 7M4 4v6h6", BACK="M15 5l-7 7 7 7", ON="M9 5l7 7-7 7", WARM="M14 14.8V4.5a2.5 2.5 0 0 0-5 0v10.3a4.5 4.5 0 1 0 5 0z";
const name=(b,d,s)=>{ b.innerHTML=svg(d); b.title=s; b.setAttribute("aria-label",s); };

// what is worth hearing: the words, without code or emoji
const words=s=>s.replace(/`{3}[\s\S]*?(`{3}|$)/g,"").replace(/\p{Extended_Pictographic}\uFE0F?/gu,"").trim();
async function copy(text){ try{ await navigator.clipboard.writeText(text); return true; }catch{} // older browsers, and plain http
  const t=document.createElement("textarea"); t.value=text; t.className="spare"; document.body.append(t); t.select(); let ok=false; try{ ok=document.execCommand("copy"); }catch{} t.remove(); return ok; }

/** The row under one answer. text: its words, src: the film in it, last: it can be tried again, tries: how many there are, n: the one on show */
export function actions({ text, src, last, tries=1, n=0, onAgain, onTry, note }){
  const row=document.createElement("div"); row.className="acts"; row.setAttribute("role","group"); row.setAttribute("aria-label","Answer");
  const add=(d,s,f)=>{ const b=document.createElement("button"); b.type="button"; name(b,d,s); b.onclick=()=>f(b); row.append(b); return b; };
  if(last&&tries>1){ add(BACK,"Earlier try",()=>onTry(n-1)).disabled=n<1; const c=document.createElement("small"); c.textContent=(n+1)+"/"+tries; row.append(c); add(ON,"Later try",()=>onTry(n+1)).disabled=n>tries-2; }
  // an answer with a film in it copies as the film's code, ready to paste into a file
  const label=src?"Copy code":"Copy"; let back=0;
  if(src||text) add(COPY,label,async b=>{ const ok=await copy(src||text); clearTimeout(back); if(!ok) return note("This browser didn't allow the copy"); name(b,DONE,"Copied"); back=setTimeout(()=>name(b,COPY,label),1600); });
  const say=words(text||"");
  if(canSpeak&&say) add(VOICE,"Read aloud",b=>{ if(b.classList.contains("active")) return mute(); speak(say,()=>{ b.classList.remove("active"); name(b,VOICE,"Read aloud"); }); b.classList.add("active"); name(b,STOP,"Stop reading"); });
  if(last) add(AGAIN,"Try again",onAgain);
  return row; }

/** Temperature, kept for each model. Where it starts and how far it goes is in content.js. The button goes after the model picker's */
export function makeHeat(after,{ onOpen }){
  const button=document.createElement("button"), panel=document.createElement("div"); button.id="heat"; button.type="button"; button.setAttribute("aria-expanded","false"); button.setAttribute("aria-controls","heats"); panel.id="heats"; panel.hidden=true; panel.setAttribute("role","group"); panel.setAttribute("aria-label","Temperature"); after.after(button); after.parentNode.append(panel);
  let model=null, range={start:1,max:2}, kept={}; try{ kept=JSON.parse(localStorage.getItem(HEAT))||{}; }catch{}
  panel.innerHTML='<label for="warmth">Temperature</label><output for="warmth"></output><input id="warmth" type="range" min="0" step="0.1"><small></small>'; button.innerHTML=svg(WARM)+"<span></span>";
  const [out,slide,line]=["output","input","small"].map(s=>panel.querySelector(s));
  const value=()=>{ const v=kept[model.id]; return typeof v==="number"&&v>=0&&v<=range.max?v:range.start; };
  function show(){ const v=value(), s=v.toFixed(1), h=range; slide.max=h.max; slide.value=v; slide.style.setProperty("--k",v/h.max*100+"%"); out.textContent=button.lastChild.textContent=s; button.title="Temperature"; button.setAttribute("aria-label","Temperature: "+s);
    line.textContent=v===0?"The same answer every time":v<h.start?"Steadier, closer to its first ideas":v===h.start?"Normal":"Looser, takes more chances"; }
  function open(on,back){ if(on) onOpen(); panel.hidden=!on; button.setAttribute("aria-expanded",on); if(on) slide.focus(); else if(back) button.focus(); }
  slide.oninput=()=>{ kept[model.id]=+slide.value; show(); try{ localStorage.setItem(HEAT,JSON.stringify(kept)); }catch{} };
  button.onclick=()=>open(panel.hidden); addEventListener("pointerdown",e=>{ if(!panel.hidden&&!panel.contains(e.target)&&!button.contains(e.target)) open(false); });
  panel.onkeydown=e=>{ if(e.key!=="Escape"&&e.key!=="Enter") return; e.preventDefault(); e.stopPropagation(); open(false,true); };
  return { get value(){ return value(); }, close:()=>open(false), use(m){ model=m; range=m.heat||range; show(); } }; }
