// The free camera of the visiting worlds. Yours while you touch it; after three quiet seconds it films by itself:
// it drifts round whatever is worth seeing, never cuts, breathes like a hand and pulls focus between things.
// world: { floor(x,z) height to stay above, things() [{p:[x,y,z], h size, r radius}], sight(o,d) distance, reach }
const { sin, cos, exp, atan2, asin, hypot, min, max, tan, abs, PI } = Math;
const clamp=(x,a,b)=>min(b,max(a,x)), mix=(a,b,k)=>a+(b-a)*k, soft=x=>{ x=clamp(x,0,1); return x*x*(3-2*x); }, near0=a=>a-2*PI*Math.round(a/(2*PI));
export function makeRover(world){
  const s={ p:[0,0,0], v:[0,0,0], yaw:0, pitch:0, fov:40, want:40, focus:5, ap:1, wantAp:1, quiet:0, auto:false }; let film=null, t=0, last=null;
  const dir=()=>[-sin(s.yaw)*cos(s.pitch),sin(s.pitch),-cos(s.yaw)*cos(s.pitch)], sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]], dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2], shake=(f,o)=>sin(t*f+o)*.6+sin(t*f*2.3+o*3)*.28+sin(t*f*5.1+o*7)*.08;
  const polar=o=>{ const d=max(.2,hypot(...o)); return {d,az:atan2(o[0],o[2]),el:asin(clamp(o[1]/d,-1,1))}; };
  function next(){ // the next subject: close to the middle of the picture first, then anything but the last few
    const D=dir(), L=world.things(); let best=null, bs=1e9; for(const q of L){ if(q===last) continue; const v=sub(q.p(),s.p), d=hypot(...v), a=dot(v,D)/d, k=(1-a)*(film?3:9)+abs(Math.log(d/(q.h*2.2)))*.9+Math.random()*(film?2.2:.4); if(k<bs){ bs=k; best=q; } }
    last=best; const c=best.p(), o=polar(sub(s.p,c)), was=film; film={ q:best, t:0, T:8.5+Math.random()*4, from:was?was.look.slice():[s.p[0]+D[0]*s.focus,s.p[1]+D[1]*s.focus,s.p[2]+D[2]*s.focus], look:was?was.look.slice():null, d0:o.d, az0:o.az, el0:o.el, d1:best.h*(1.55+Math.random()*.7), az1:o.az+(Math.random()<.5?-1:1)*(.45+Math.random()*.5), el1:.1+Math.random()*.3, base:c.slice(), f0:s.fov, f1:26+Math.random()*16, rack:null };
    if(!film.look) film.look=film.from.slice(); }
  function direct(dt){ if(!film||film.t>=film.T) next(); const f=film; f.t+=dt; const e=soft(f.t/(f.T*.85)), c=f.q.p(), g=exp(mix(Math.log(f.d0),Math.log(f.d1),e)), az=mix(f.az0,f.az1,e), el=mix(f.el0,f.el1,e);
    const to=[c[0]+sin(az)*cos(el)*g,c[1]+sin(el)*g,c[2]+cos(az)*cos(el)*g], grip=1-exp(-dt*3.2*soft(f.t/1.8)); for(let i=0;i<3;i++) s.p[i]+=(c[i]-f.base[i])*soft(f.t/1.5)+(to[i]-s.p[i])*grip; f.base=c.slice();
    const lk=soft(f.t/2.6); for(let i=0;i<3;i++) f.look[i]=mix(f.from[i],c[i],lk); const v=sub(f.look,s.p), yaw=atan2(-v[0],-v[2]), pit=atan2(v[1],hypot(v[0],v[2])), k=1-exp(-dt*5*soft(f.t/1.2)); s.yaw+=near0(yaw-s.yaw)*k; s.pitch+=(pit-s.pitch)*k;
    s.fov=mix(f.f0,f.f1,e); s.want=s.fov; let z=max(.2,dot(sub(c,s.p),dir())); // for a moment something else in the frame gets the focus
    if(f.t>f.T*.42&&f.t<f.T*.62){ if(!f.rack) f.rack=world.things().filter(q=>q!==f.q).map(q=>{ const w=sub(q.p(),s.p), a=dot(w,dir()); return {q,a,o:hypot(...w)/max(a,.01)}; }).filter(o=>o.a>.4&&o.o<1.08&&abs(Math.log(o.a/z))>.45).sort((a,b)=>a.o-b.o)[0]||{q:f.q}; z=max(.2,dot(sub(f.rack.q.p(),s.p),dir())); } return z; }
  return { s,
    enter(pose){ s.p=pose.pos.slice(); s.v=[0,0,0]; const [x,y,z,w]=pose.q, f=[-2*(x*z+w*y),2*(w*x-y*z),2*(x*x+y*y)-1]; s.yaw=atan2(-f[0],-f[2]); s.pitch=asin(clamp(f[1],-1,1)); s.fov=s.want=pose.fov; s.focus=pose.focus||5; s.ap=s.wantAp=1; s.quiet=0; s.auto=false; film=null; },
    step(dt,I){ t+=dt; const [mx,my,mz]=I.move, busy=I.held||mx||my||mz||I.look[0]||I.look[1]||I.zoom!==1||I.iris!==1||I.stir; s.quiet=busy?0:I.away?9:s.quiet+dt; const auto=s.quiet>3; if(auto&&!s.auto) film=null; s.auto=auto; let z=null;
      s.wantAp=clamp(s.wantAp*I.iris,.15,3); s.want=clamp(s.want*I.zoom,7,80);
      if(auto) z=direct(dt); else { s.yaw-=I.look[0]; s.pitch=clamp(s.pitch-I.look[1],-1.5,1.5); const D=dir(), v=(I.fast?3:1)*world.reach*mix(.35,1,clamp(s.fov/45,0,1)), w=[-mz*D[0]+mx*cos(s.yaw),my-mz*D[1],-mz*D[2]-mx*sin(s.yaw)]; const l=max(1,hypot(...w));
        for(let i=0;i<3;i++){ s.v[i]+=(w[i]/l*v-s.v[i])*(1-exp(-dt*7)); s.p[i]+=s.v[i]*dt; } s.fov+=(s.want-s.fov)*(1-exp(-dt*10)); }
      const R=hypot(s.p[0],s.p[2]); if(R>world.far){ s.p[0]*=world.far/R; s.p[2]*=world.far/R; } s.p[1]=clamp(s.p[1],world.floor(s.p[0],s.p[2]),world.top); world.block?.(s.p); s.ap+=(s.wantAp-s.ap)*(1-exp(-dt*8));
      const h=auto?1:.35, a=.0052*h*s.fov/40, q=euler(s.pitch+a*shake(1.1,2),s.yaw+a*1.2*shake(.9,5),a*.7*shake(.7,8)), pos=s.p.map((x,i)=>x+.012*h*shake(.8+.13*i,i*4+1));
      if(z===null){ let d=dir(); if(I.ptr){ const T=tan(s.fov*PI/360), x=(I.ptr[0]*2-1)*T*I.aspect, y=(I.ptr[1]*2-1)*T, c=cos(s.yaw), n=sin(s.yaw), cp=cos(s.pitch), sp=sin(s.pitch), vy=y*cp+sp, vz=y*sp-cp; d=[x*c+vz*n,vy,-x*n+vz*c]; const l=hypot(...d); d=d.map(e=>e/l); } z=world.sight(s.p,d)*max(.1,dot(d,dir())); }
      s.focus*=exp(Math.log(z/s.focus)*(1-exp(-dt*(auto?2.4:5)))); return { pos, q, fov:s.fov, focus:s.focus, ap:s.ap, want:s.want, auto }; } };
}
function euler(x,y,z){ const a=cos(x/2),b=cos(y/2),c=cos(z/2),d=sin(x/2),e=sin(y/2),f=sin(z/2); return [d*b*c+a*e*f,a*e*c-d*b*f,a*b*f-d*e*c,a*b*c+d*e*f]; }
/** Distance along a ray to a list of soft balls. */
export const ballsHit=(o,d,L,far=60)=>{ let z=far; for(const q of L){ const p=q.p(), v=[p[0]-o[0],p[1]-o[1],p[2]-o[2]], a=v[0]*d[0]+v[1]*d[1]+v[2]*d[2]; if(a<.1||a-q.r>z) continue; const r2=v[0]*v[0]+v[1]*v[1]+v[2]*v[2]-a*a, R=q.r+a*.012; if(r2<R*R) z=min(z,a); } return z; };
