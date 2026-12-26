// A knitted card for a model page: stitched panel, corded edge, sewn words and a yarn button.
import { Group, Quaternion, CatmullRomCurve3 } from '../../vendor/three.module.min.js';
import { I, ut, Et, Bt, ee, eg } from './about-island.js';
import { label } from '../core/universe.js';
export const SIZE=[4.3,2.5];
export function makeCard(c){
  const [W,H]=SIZE, root=new Group(), g=new Group(), knits=[]; root.add(g);
  const puff=(u,v)=>.13*(1-Math.abs(2*u-1)**5)*(1-Math.abs(2*v-1)**4), panel=(w,h,x,y,z,col,st)=>{ const k=new ee("card",{sky:true,sheen:16773344,sheenAmt:.35,glow:.2}); k.addSurface({fn:(u,v)=>I(x+(u-.5)*w,y+(v-.5)*h,z+puff(u,v)*Math.min(1,h)),closed:false,up:()=>I(0,0,1),stitchW:st,stitchH:st,nu:36,nv:24,fuzz:1,color:col}); return k; };
  const rim=(k,w,h,x,y,z,r,t,col,dash)=>{ const p=[]; for(const [cx,cy,a] of [[w/2-r,h/2-r,0],[-w/2+r,h/2-r,1],[-w/2+r,-h/2+r,2],[w/2-r,-h/2+r,3]]) for(let i=0;i<=5;i++){ const q=(a+i/5)*Math.PI/2; p.push(I(x+cx+Math.cos(q)*r,y+cy+Math.sin(q)*r,z)); } const l=new CatmullRomCurve3(p,true,"centripetal");
    if(!dash) k.addCord(new CatmullRomCurve3(l.getSpacedPoints(120).slice(0,-1),true),t,col,{segments:260,radial:8}); else for(let i=0;i<dash;i++){ const f=j=>l.getPointAt(((i+j)/dash)%1); k.addCord([f(.18),f(.45).add(I(0,0,.025)),f(.72)],t,col,{segments:7,radial:6}); } };
  const deep=ut("#3a1466"), lift=ut("#7a2fb4"), back=panel(W,H,0,0,0,(u,v)=>deep.clone().lerp(lift,Et(.15+.6*v+.25*Math.sin(u*9+v*5)*.4)),.085); rim(back,W+.06,H+.06,0,0,.02,.2,.075,ut("#ff4f6d")); rim(back,W-.28,H-.28,0,0,.12,.16,.018,ut("#ffd84a"),46);
  const by=-.79, btn=panel(3.35,.5,0,by,.13,()=>ut("#ff4f6d"),.075); rim(btn,3.38,.54,0,by,.15,.2,.045,ut("#fff3e2"));
  for(const k of [back,btn]){ k.finalize(); g.add(k.group); knits.push(k); }
  const star=eg(); star.scale.setScalar(.5); star.position.set(-1.38,.5,.3); g.add(star);
  const say=(t,col,x,y,w,max,left)=>{ const l=label(t,col), s=Math.min(max,w/l.W); l.scale.setScalar(s); l.position.set(left?x+l.W*s/2:x,y-s/2,.27); g.add(l); return l; };
  const words=[say(c.owner,"#ffe3ef",-.68,.93,2.5,.17,true),say(c.name,"#ffd84a",-.68,.6,2.5,.5,true),say(c.facts,"#fff3e2",-.68,-.08,2.5,.17,true),say(c.button,"#fff8ee",0,by+.1,2.85,.2)];
  root.visible=false; let hov=0;
  return { root, want:0, show(e,T,dt){ root.visible=e>.01; if(!root.visible) return; hov+=(this.want-hov)*(1-Math.exp(-dt*8)); knits.forEach((k,i)=>{ const p=Et(e*1.5-i*.35); k.reveal.value=p>=1?k.total+1e5:p*(k.total+40); });
    const pop=Bt(.45,.85,e); star.visible=pop>.01; star.scale.setScalar(.5*Math.max(.001,pop)); star.rotation.set(0,.25*Math.sin(T*.8),.12*Math.sin(T*.6)); words.forEach((w,i)=>{ const p=Bt(.4+.1*i,.7+.1*i,e); w.visible=p>.01; w.position.z=.27+.6*(1-p); });
    g.rotation.set(.06*Math.sin(T*.7)-.05*hov,-.1+.09*Math.sin(T*.55+1)*(1-hov)+.1*hov,.018*Math.sin(T*.8)); g.position.set(0,.05*Math.sin(T*.9),.32*hov); g.scale.setScalar(1+.05*hov); } };
}
