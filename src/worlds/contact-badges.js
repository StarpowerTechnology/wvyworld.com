// The Contact planet: where the three knitted badges stand beside the sunflower, and how each one is drawn before it is knitted.
const tall=a=>a<.95;
/** badge i on a screen of shape a: [x, y, z, radius] in metres */
export const spot=(i,a)=>tall(a)?[[-1.12,1.28,4.2,.50],[.06,2.45,3.8,.50],[1.24,1.28,4.2,.50]][i]:[[2.75,2.45,2.6,.78],[4.75,3.35,2.3,.78],[6.75,2.45,2.6,.78]][i];
const N=192, P=2*Math.PI;
/* My own drawings. Colours are knitted exactly as they are painted; empty pixels stay empty. */
const DRAW={
  code(g){ g.fillStyle="#7a4df0"; g.beginPath(); g.roundRect(8,8,176,176,54); g.fill(); g.strokeStyle="#fff3e2"; g.lineWidth=17; g.lineCap=g.lineJoin="round"; g.beginPath(); g.moveTo(58,64); g.lineTo(26,96); g.lineTo(58,128); g.moveTo(134,64); g.lineTo(166,96); g.lineTo(134,128); g.moveTo(109,52); g.lineTo(83,140); g.stroke(); },
  cube(g){ const f=(c,...p)=>{ g.fillStyle=c; g.beginPath(); p.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y)); g.closePath(); g.fill(); g.strokeStyle=c; g.lineWidth=12; g.lineJoin="round"; g.stroke(); }; f("#ffe08a",[96,14],[172,54],[96,94],[20,54]); f("#ff9d2e",[16,64],[90,104],[90,180],[16,140]); f("#e8483a",[176,64],[102,104],[102,180],[176,140]); },
  talk(g){ g.fillStyle="#3f7dff"; g.beginPath(); g.roundRect(8,20,176,124,56); g.fill(); g.beginPath(); g.moveTo(46,130); g.lineTo(40,186); g.lineTo(108,136); g.fill(); g.fillStyle="#fff3e2"; for(const x of [54,96,138]){ g.beginPath(); g.arc(x,82,14,0,P); g.fill(); } } };
/** each link as a small picture; `logo` (an svg or png of yours) is used instead of my drawing when it is set */
export async function pictures(links){ return Promise.all(links.map(async l=>{ const c=document.createElement("canvas"); c.width=c.height=N; const g=c.getContext("2d",{willReadFrequently:true}); let own=false;
  if(l.logo) try{ const i=new Image(); i.src=l.logo; await i.decode(); const s=(N-12)/Math.max(i.width||1,i.height||1), w=(i.width||1)*s, h=(i.height||1)*s; g.drawImage(i,(N-w)/2,(N-h)/2,w,h); own=true; }catch(e){ console.error(l.logo,e); }
  if(!own) (DRAW[l.draw]||DRAW.talk)(g); return { n:N, data:g.getImageData(0,0,N,N).data }; })); }
