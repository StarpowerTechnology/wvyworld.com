// The prompt bar. A hill of small letters breathes with your voice or your typing, and every new letter you write
// flies up out of the hill as a trail of dots and settles into place.
const GLYPHS="$#&%*WM8B@", THIN="ZXJcvzrx?t1f(|)", CW=6.4, RH=10.5, clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
export function makeInkBar(box,field){
  const ink=box.querySelector(".ink"), canvas=box.querySelector(".hill"), g=canvas.getContext("2d"), calm=matchMedia("(prefers-reduced-motion: reduce)").matches;
  let W=0,H=0,D=1,raf=0,last=0,T=0,energy=0,push=0,level=0,want=0,middle=.46,aim=.46,letters=[],dots=[],cells=[],atlas=null,flick=0,alive=false;
  // the small letters, painted once in four strengths
  function paint(){ const all=GLYPHS+THIN; atlas=document.createElement("canvas"); atlas.width=all.length*CW*D; atlas.height=4*RH*D; const a=atlas.getContext("2d"); a.scale(D,D); a.font=`600 ${RH-1.2}px ui-monospace,Menlo,Consolas,monospace`; a.textBaseline="middle"; a.textAlign="center"; [.16,.38,.66,.95].forEach((k,r)=>{ a.fillStyle=`rgba(240,240,244,${k})`; [...all].forEach((c,i)=>a.fillText(c,(i+.5)*CW,(r+.55)*RH)); }); }
  function size(){ const r=box.getBoundingClientRect(), w=box.clientWidth, h=box.clientHeight, d=Math.min(devicePixelRatio||1,2); if(!r.width||w===W&&h===H&&d===D) return; W=w; H=h; D=d; canvas.width=W*D; canvas.height=H*D; paint(); cells=Array.from({length:Math.ceil(W/CW)*12},()=>Math.random()); if(!raf) draw(0); }
  // --- the hill
  const tall=x=>{ const u=(x/W-middle)/.30, e=.13+.87*energy, body=Math.pow(Math.max(0,1-Math.abs(u)*.86),1.35), foot=clamp(1.75-Math.abs(u)); return (body*(20+Math.min(58,H*.5)*e)+foot*RH*.8)*(1+.10*Math.sin(x*.09+T*3.1)*e+.06*Math.sin(x*.21-T*4.3)*e); };
  function hill(){ const cols=Math.ceil(W/CW), n=GLYPHS.length, rows=11; for(let c=0;c<cols;c++){ const h=tall(c*CW); for(let r=0;r<rows;r++){ const y=(r+.5)*RH, over=h-y; if(over<-2) break; const id=cells[c*12+r], edge=clamp(over/(RH*2.2)), top=over<RH&&energy>.22&&r>1;
        if(top&&id>.35){ g.fillStyle=`rgba(255,255,255,${.55+.45*id})`; g.fillRect(c*CW+1.6,H-y-1.4,2.6,2.6); continue; }
        const k=Math.min(3,Math.floor(edge*2.4+energy*1.5+id*.5)), thin=edge<.45, i=thin?n+Math.floor(id*THIN.length):Math.floor(id*n); g.drawImage(atlas,i*CW*D,k*RH*D,CW*D,RH*D,c*CW,H-y-RH/2,CW,RH); } } }
  // --- the letters on their way
  function fly(dt){ g.fillStyle="#fff"; for(let i=dots.length-1;i>=0;i--){ const d=dots[i]; d.t+=dt/d.T; if(d.t<0) continue; if(d.t>=1){ dots.splice(i,1); continue; } const at=t=>{ const e=t*t*(3-2*t), m=1-e; return [m*m*d.x0+2*m*e*d.x1+e*e*d.x2,m*m*d.y0+2*m*e*d.y1+e*e*d.y2]; }, [x,y]=at(d.t), [a,b]=at(Math.max(0,d.t-.07)); g.globalAlpha=Math.min(1,d.t*6,(1-d.t)*5)*.95; g.fillRect(x-1.1,y-1.1,2.2,2.2); g.globalAlpha*=.35; g.lineWidth=1.1; g.strokeStyle="#fff"; g.beginPath(); g.moveTo(a,b); g.lineTo(x,y); g.stroke(); } g.globalAlpha=1; }
  function draw(dt){ g.setTransform(D,0,0,D,0,0); g.clearRect(0,0,W,H); hill(); fly(dt); }
  function tick(now){ const dt=Math.min(.05,(now-last)/1e3||.016); last=now; T+=dt; push*=Math.exp(-dt*3.4); want=Math.max(push,level,alive?.10:0); energy+=(want-energy)*(1-Math.exp(-dt*(want>energy?16:4))); middle+=(aim-middle)*(1-Math.exp(-dt*2.2)); if(Math.random()<dt*.8) aim=.36+Math.random()*.2;
    flick+=dt; if(flick>.07){ flick=0; for(let i=0,n=cells.length*(.03+.10*energy);i<n;i++) cells[Math.floor(Math.random()*cells.length)]=Math.random(); } draw(dt); raf=alive||energy>.012||dots.length?requestAnimationFrame(tick):0; }
  const go=()=>{ if(!raf){ last=performance.now(); raf=requestAnimationFrame(tick); } };
  // --- the text: what is new is found by comparing, so typing, pasting, deleting and dictation all look right
  function write(){ const v=field.value, old=letters; let a=0; while(a<v.length&&a<old.length&&old[a].c===v[a]) a++; let b=0; while(b<v.length-a&&b<old.length-a&&old[old.length-1-b].c===v[v.length-1-b]) b++; const gone=old.splice(a,old.length-a-b); for(const o of gone) o.el.remove(); const fresh=[], before=old[a]?.el||null;
    for(let i=a;i<v.length-b;i++){ const el=document.createElement("span"); el.textContent=v[i]; const o={c:v[i],el}; fresh.push(o); ink.insertBefore(el,before); } old.splice(a,0,...fresh); scroll();
    if(!fresh.length||calm){ if(gone.length){ push=Math.max(push,.25); go(); } return; } size(); const R=canvas.getBoundingClientRect(), gap=Math.min(.03,.5/fresh.length), many=fresh.length>90?0:fresh.length>30?2:5; push=Math.min(1,Math.max(push,.42)+.10*Math.min(4,fresh.length));
    fresh.forEach((o,i)=>{ const wait=i*gap; o.el.className="new"; o.el.style.animationDelay=wait+.24+"s"; o.el.addEventListener("animationend",()=>{ o.el.className=""; o.el.style.animationDelay=""; },{once:true}); if(!many||!o.c.trim()) return; const r=o.el.getBoundingClientRect(), x2=r.x-R.x+r.width/2, y2=r.y-R.y+r.height/2; if(y2<0||y2>H) return;
      for(let k=0;k<many;k++){ const x0=(middle+(Math.random()-.5)*.16)*W, y0=H-tall(x0)+2; dots.push({t:-wait/.5-Math.random()*.25,T:.42+Math.random()*.2,x0,y0,x1:x0+(x2-x0)*(.35+Math.random()*.2),y1:Math.min(y0,y2)-6-Math.random()*16,x2:x2+(Math.random()-.5)*r.width,y2:y2+(Math.random()-.5)*r.height*.5}); } }); go(); }
  const scroll=()=>{ ink.style.transform=`translateY(${-field.scrollTop}px)`; }; field.addEventListener("scroll",scroll); new ResizeObserver(size).observe(box);
  return { write, size, /** how loud it is right now, 0 to 1 */ hear(k){ level=k; go(); }, /** listening, or the cursor is in the box */ awake(on){ alive=on; go(); },
    /** the message leaves: its letters fall back into the hill */
    send(){ if(!calm&&letters.length){ size(); const R=canvas.getBoundingClientRect(), n=Math.max(1,Math.ceil(letters.length/70)); letters.forEach((o,i)=>{ if(i%n||!o.c.trim()) return; const r=o.el.getBoundingClientRect(), x0=r.x-R.x, y0=r.y-R.y+r.height/2; if(y0<0||y0>H) return; const x2=(middle+(Math.random()-.5)*.3)*W; for(let k=0;k<2;k++) dots.push({t:-Math.random()*.3,T:.4+Math.random()*.25,x0:x0+Math.random()*7,y0,x1:(x0+x2)/2,y1:y0-14,x2,y2:H-tall(x2)*.6}); }); push=1; go(); } } };
}
