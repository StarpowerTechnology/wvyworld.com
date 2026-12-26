// Where the planets hang and where the camera stands once it has left the island.
import { Vector3, Quaternion, PerspectiveCamera } from '../../vendor/three.module.min.js';
import { PLANETS, HOME, STAR } from '../content.js';
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)), mix=(a,b,t)=>a+(b-a)*t, TAU=Math.PI*2;
export const fovOf=(mm,a)=>{ const f=2*Math.atan(12/mm)*180/Math.PI; return a<1.25?Math.min(88,f*mix(1.7,1,clamp((a-.45)/.8))):f; };
const polar=v=>{ const r=v.length(); return [r,Math.atan2(v.x,v.z),Math.asin(clamp(v.y/r,-1,1))]; };
/** Move round a centre: distance on a log scale, angles straight. lift raises the middle of the path. */
export function arc(p0,p1,c,e,lift=0){ const [r0,a0,l0]=polar(p0.clone().sub(c)), [r1,a,l1]=polar(p1.clone().sub(c)); const a1=a+TAU*Math.round((a0-a)/TAU), r=Math.exp(mix(Math.log(r0),Math.log(r1),e)), az=mix(a0,a1,e), el=mix(l0,l1,e)+lift*Math.sin(Math.PI*e); return new Vector3(Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el)).multiplyScalar(r).add(c); }
const START=new Vector3(-5.6,3.6,19), O=new Vector3(0,1,0), cam=new PerspectiveCamera(), key=o=>Uni.a<.95?o.tall:o.wide;
export const Uni={ a:1.6, v:null, va:0, turn:0, seen:null, st:0,
  /** the view from space, swung round the island by `turn`: that is how the island planet spins */
  view(){ const b=this.base(); if(this.seen&&this.sb===b&&this.st===this.turn) return this.seen; this.sb=b; this.st=this.turn; const Y=new Vector3(0,1,0), r=v=>v.clone().applyAxisAngle(Y,this.turn); return this.seen={ pos:r(b.pos), tgt:r(b.tgt), q:new Quaternion().setFromAxisAngle(Y,this.turn).multiply(b.q), tan:b.tan, spots:b.spots.map(r), sun:r(b.sun), ray:r(b.ray) }; },
  base(){ if(this.v&&this.va===this.a) return this.v; this.va=this.a;
    const tan=Math.tan(fovOf(25,this.a)*Math.PI/360), [hx,hy,hr]=key(HOME), H=new Vector3(0,-HOME.R,0), D=HOME.R/(hr*tan), el=.36, az=-.2;
    const back=new Vector3(Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el)), pos=H.clone().addScaledVector(back,D), f=back.clone().negate(), right=new Vector3().crossVectors(f,new Vector3(0,1,0)).normalize(), up=new Vector3().crossVectors(right,f);
    const tgt=H.clone().addScaledVector(right,-hx*tan*this.a*D).addScaledVector(up,-hy*tan*D);
    cam.position.copy(pos); cam.up.set(0,1,0); cam.lookAt(tgt); const q=cam.quaternion.clone(); right.set(1,0,0).applyQuaternion(q); up.set(0,1,0).applyQuaternion(q); f.set(0,0,-1).applyQuaternion(q);
    const spots=PLANETS.map(p=>{ const [x,y,r]=key(p), d=p.R/(r*tan); return pos.clone().addScaledVector(f,d).addScaledVector(right,x*tan*this.a*d).addScaledVector(up,y*tan*d); });
    const [sx,sy,,sz]=key(STAR), ray=f.clone().addScaledVector(right,sx*tan*this.a).addScaledVector(up,sy*tan), sun=pos.clone().addScaledVector(ray,D*sz).addScaledVector(right,sx*tan*this.a*D*sz*.5); ray.normalize(); return this.v={pos,tgt,q,tan,spots,sun,ray}; },
  pull(e,v){ return arc(START,v.pos,O,e); } };
