// The visiting worlds: where the camera stands in each, how their air closes round you, and what is between two stops.
import { Vector3, Quaternion, PerspectiveCamera, Object3D, CatmullRomCurve3 } from '../../vendor/three.module.min.js';
import { fovOf, arc } from './layout.js';
import { GUESTS } from './universe.js';
const V=(x,y,z)=>new Vector3(x,y,z), clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)), mix=(a,b,t)=>a+(b-a)*t, ss=(a,b,x)=>{ x=clamp((x-a)/(b-a)); return x*x*(3-2*x); }, cam=new PerspectiveCamera();
/** look at a point, then slide it to (x,y) in the picture, -1 to 1 */
const see=(p,t,mm,a,x=0,y=0,focus,ap=1)=>{ const fov=fovOf(mm,a), tan=Math.tan(fov*Math.PI/360); cam.position.set(...p); cam.up.set(0,1,0); cam.lookAt(...t); cam.rotateY(Math.atan(x*tan*a)); cam.rotateX(-Math.atan(y*tan)); return {pos:V(...p),q:cam.quaternion.clone(),fov,focus:focus||V(...p).distanceTo(V(...t)),ap}; };
const lie=a=>ss(.95,.7,a); // 1 on a tall screen
export const VISIT={
  research:{ guest:"night", file:"../worlds/research-island.js", make:"createNight", c:V(0,1,0), gap:1.15, floor:.6, k:d=>1-ss(34,88,d), curve:d=>ss(34,80,d)/GUESTS.night.R, lift:.12,
    stops:[ a=>see([9.5,3.0,20.5],[-2.6,3.4,-3],mix(29,21,lie(a)),a,mix(.12,0,lie(a)),mix(-.12,-.05,lie(a)),21), a=>see([-9.6,1.7,14.8],[-3.6,1.5,-1.5],30,a,.1,-.1,14), a=>see([8.4,1.55,5.3],[4.9,1.35,1.3],38,a,.18,-.06,5.2,.8), a=>see([-6.6,2.3,4.6],[-17,7.6,-22],25,a,.05,-.1,34) ] },
  chat:{ guest:"room", file:"../worlds/chat-room.js", make:"createRoom", c:GUESTS.room.c, gap:1, floor:.25, k:d=>1-ss(3.7,5.5,d), curve:()=>0, lift:.05,
    stops:[ a=>{ const t=lie(a); return see([mix(.78,.5,t),mix(1.62,1.7,t),mix(1.42,1.9,t)],[-.72,1.1,-1.7],mix(31,44,t),a,mix(.1,0,t),mix(-.04,-.06,t),3.25); } ] } };
VISIT.contact={ guest:"field", file:"../worlds/contact-field.js", make:"createField", c:V(0,1,0), gap:1, floor:.6, k:d=>1-ss(20,48,d), curve:d=>ss(20,45,d)/GUESTS.field.R, lift:.12,
    stops:[ a=>{ const p=a<.95?see([.06,2.3,17.6],[.06,2.95,0],30,a,0,0,13.6):see([2.75,1.9,13.4],[2.75,3.2,0],30,a,0,0,11); p.fov=2*Math.atan(a<.95?.142/a:Math.max(.325,.47/a))*180/Math.PI; return p; } ] };
/* his monitor (chat-room.js, SCR): so near that it fills a picture of w by h */
const desk=new Object3D(), scr=new Object3D(); desk.position.set(-1,0,-1.72); desk.rotation.y=Math.PI/2; scr.position.set(.02,1.1,.855); scr.rotation.x=-.07; desk.add(scr); desk.updateMatrixWorld(true);
export function monitor(w,h){ const s=Math.max(h/.375,w/.6)*1.01, D=.5, o=new Object3D(); scr.add(o); o.position.set(0,0,-.0056-D); const pos=o.getWorldPosition(V()); o.rotation.y=Math.PI; const q=o.getWorldQuaternion(new Quaternion()); scr.remove(o); return { pos, q, fov:2*Math.atan(h/s/2/D)*180/Math.PI, focus:D, ap:.3 }; }
/** the walk round the desk while he works: [where, looking at] */
const LOOP=[[[.35,1.45,-.9],[-.62,.95,-1.72]],[[-.3,1.2,-.72],[-.6,.88,-1.74]],[[-1.15,1.3,-.68],[-.55,.92,-1.72]],[[-1.62,1.5,-.98],[-.35,1.0,-1.74]],[[-1.1,1.42,-.62],[-.5,.92,-1.72]],[[-.1,1.3,-.62],[-.62,.9,-1.72]]], ways=[0,1].map(i=>new CatmullRomCurve3(LOOP.map(p=>V(...p[i])),true,'centripetal'));
export function tour(t,a){ const u=(t/30)%1, p=ways[0].getPoint(u), at=ways[1].getPoint(u); tour.mid.copy(at); cam.position.copy(p); cam.up.set(0,1,0); cam.lookAt(at); return { pos:p, q:cam.quaternion.clone(), fov:mix(fovOf(24,a),fovOf(30,a),.5+.5*Math.sin(t*.35)) }; } tour.mid=V(0,0,0);
/** from where you stand to the monitor in one curved move, round the front of the star */
export function lean(A,B,u){ const c=V(-.42,1.62,-.75), e=u*u*(3-2*u), n=1-e, pos=A.pos.clone().multiplyScalar(n*n).addScaledVector(c,2*n*e).addScaledVector(B.pos,e*e), at=V(0,0,-3.3).applyQuaternion(A.q).add(A.pos).lerp(scr.getWorldPosition(V()),ss(0,.5,u)); cam.position.copy(pos); cam.up.set(0,1,0); cam.lookAt(at); return { pos, q:A.q.clone().slerp(cam.quaternion,ss(0,.35,u)).slerp(B.q,ss(.7,1,u)), fov:mix(A.fov,B.fov,ss(.35,1,u)) }; }
export function poseOf(v,x,a,ease){ const n=v.stops.length-1, u=clamp(x/v.gap,0,n), i=Math.min(n-1,Math.floor(u)); if(n<1||u<=0) return v.stops[0](a); if(u>=n) return v.stops[n](a); const A=v.stops[i](a), B=v.stops[i+1](a), e=ease(u-i); if(!e) return A;
  const pos=arc(A.pos,B.pos,v.c,e,.3); return {pos,q:A.q.clone().slerp(B.q,e),fov:mix(A.fov,B.fov,e),focus:Math.exp(mix(Math.log(A.focus),Math.log(B.focus),e)),ap:mix(A.ap,B.ap,e)}; }
