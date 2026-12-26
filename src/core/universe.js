// The planets: yarn and stone balls with knitted names, soft air around them, and the place where the cherry world hangs.
import { Group, Mesh, SphereGeometry, PlaneGeometry, TextureLoader, Scene, ShaderMaterial, Vector3, Matrix4, Quaternion, CatmullRomCurve3, Color } from '../../vendor/three.module.min.js';
import { I, ut, Et, Dt, Bt, ee, sweep, setSweep, sewWord } from '../worlds/about-island.js';
import { PLANETS, HOME } from '../content.js';
import { Uni } from './layout.js';
import { gasBall } from '../worlds/chat-planet.js';
import { makeDusk } from './shadow.js';

/** A glow that hugs a ball: bright at the rim, gone a little further out. */
export function halo(R,color,size=1.32){
  const u={uC:{value:new Vector3()},uR:{value:R},uO:{value:R*size},uK:{value:0},uCol:{value:new Color(color)}};
  const m=new Mesh(new SphereGeometry(R*size,48,32),new ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,side:1,blending:2,
    vertexShader:"varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }",
    fragmentShader:"varying vec3 vW; uniform vec3 uC,uCol; uniform float uR,uO,uK; void main(){ vec3 d=normalize(vW-cameraPosition), c=uC-cameraPosition; float b=length(c-d*dot(c,d)); float g=1.-smoothstep(uR*.94,uO,b); gl_FragColor=vec4(uCol*g*g*g*uK,1.); }"}));
  m.frustumCulled=false; m.renderOrder=5; m.at=p=>{ m.position.copy(p); u.uC.value.copy(p); }; m.k=u.uK; return m;
}
function ball(p,i){ // one stitched ball, dressed in the shader material of its page
  const mat=sweep(-1,1,1.9,.012), y=new ee("planet",{sky:true,mat,sheen:16773344,sheenAmt:.3,glow:.12}), a=ut(p.yarn[0]), g=new Group(), spin=new Group();
  y.addSurface({fn:(u,v)=>{ const t=u*Math.PI*2, l=Math.PI*(v-.5); return I(Math.cos(t)*Math.cos(l),Math.sin(l),Math.sin(t)*Math.cos(l)); },inside:()=>I(),stitchW:.12,stitchH:.12,nu:110,nv:64,fuzz:0,color:()=>a});
  y.finalize(); y.setProgress(1); setSweep(mat,[p.mat],0); spin.add(y.group); g.add(spin);
  const z=new ee("belt",{sky:true,sheen:16773344,sheenAmt:.4,glow:.3}), b=ut(p.yarn[1]), loop=(r,w,c)=>z.addCord(new CatmullRomCurve3(Array.from({length:40},(_,j)=>I(Math.cos(j/40*6.2832)*r,.02*Math.sin(j*1.7),Math.sin(j/40*6.2832)*r)),true),w,c,{segments:220,radial:8});
  if(p.ring){ loop(1.45,.05,b); loop(1.6,.035,a); loop(1.74,.05,b); } else { loop(1.012,.03,b); for(let j=0;j<3;j++){ const t=j*2.1+i; z.addBlob("pom",I(Math.cos(t)*(1.4+.12*j),.25*Math.sin(t*2),Math.sin(t)*(1.4+.12*j)),new Quaternion(),I(.13-.02*j,.13-.02*j,.13-.02*j),j%2?a:b,{fuzz:3}); } }
  z.finalize(); z.setProgress(1); z.group.rotation.set(.35,0,.28); g.add(z.group); g.scale.setScalar(p.R);
  return {g,spin,belt:z.group};
}
export const label=(text,col)=>{ const g=new Group(), parts=[]; let x=0; for(const w of text.toUpperCase().split(" ")){ const {y,w:ww}=sewWord(w,ut(col),ut("#1c0f33")); y.group.position.x=x; y.setProgress(1); g.add(y.group); parts.push(y); x+=ww+.75; } const W=x-.75; for(const y of parts) y.group.position.x-=W/2; const root=new Group(); root.add(g); root.W=W; return root; };

/** How each visiting world sits in its planet: middle and radius in its own metres, the side it shows to space, how far its picture reaches. */
export const GUESTS={ room:{c:new Vector3(0,1.05,0),R:5.6,look:new Vector3(.52,.30,.80).normalize(),ext:1.06}, night:{c:new Vector3(0,-22,0),R:22,look:new Vector3(.34,.40,.85).normalize(),ext:2.1}, field:{c:new Vector3(0,-10,0),R:10,look:new Vector3(.34,.36,.87).normalize(),ext:2} };
// the glow and the seven soft rays round the star
export function flare(){ const u={uT:{value:0},uK:{value:0}}, m=new Mesh(new PlaneGeometry(2,2),new ShaderMaterial({uniforms:u,transparent:false,depthWrite:false,depthTest:false,blending:2,vertexShader:"varying vec2 p; void main(){ p=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
  fragmentShader:"varying vec2 p; uniform float uT,uK; void main(){ float r=length(p), a=atan(p.y,p.x)-1.5708; float ray=pow(.5+.5*cos(a*7.),5.)*(.75+.25*sin(uT*.7+a*2.)), e=smoothstep(1.,.25,r); float g=.55*exp(-r*7.)+.13*exp(-r*2.6)+.42*ray*exp(-r*4.2); gl_FragColor=vec4(vec3(1.,.80,.56)*g*e*uK,1.); }"})); m.frustumCulled=false; m.renderOrder=-5; return {m,u}; }
// from space a visiting world is a photograph of itself; the live one fades in over it the moment you reach for it
const over=new Scene();
function snapshot(o){ const t=new TextureLoader().load(`img/${o.p.guest}.webp`); t.premultiplyAlpha=true; t.anisotropy=4; o.solid=1;
  o.snap=new Mesh(new PlaneGeometry(2,2),new ShaderMaterial({uniforms:{t:{value:t},uO:{value:1},tD:{value:null},uN:{value:new Vector3()},uW:{value:0}},transparent:true,depthTest:false,depthWrite:false,blending:5,blendSrc:201,blendDst:205,
    vertexShader:"varying vec2 u; varying vec3 q; void main(){ u=uv; vec4 p=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*p; q=vec3(gl_Position.xy/gl_Position.w*.5+.5,-p.z); }",
    fragmentShader:"varying vec2 u; varying vec3 q; uniform sampler2D t,tD; uniform float uO,uW; uniform vec3 uN; void main(){ vec2 u=u; float h=max(0.,u.y-.72); u.x+=h*(.07*sin(uW*1.3)+.035*sin(uW*2.9+u.y*30.)+.012*sin(uW*5.1+u.x*60.)); float z=texture2D(tD,q.xy).x, d=uN.x*uN.y/(uN.y-z*(uN.y-uN.x)); if(d<q.z*.93) discard; gl_FragColor=texture2D(t,u)*uO*uN.z; }"})); o.snap.frustumCulled=false; over.add(o.snap); }

export function makeUniverse(scene){
  const dusk=new Scene(); let wheel=1, clock=0; const rt=new Vector3(), fw=new Vector3(), sp=new Quaternion(), Y=new Vector3(0,1,0);
  const list=PLANETS.map((p,i)=>{ const o={p,i,hov:0,want:0,kick:0,centre:new Vector3(),name:label(p.name,p.ready?"#fff3e2":"#d9c9e6"),soon:p.ready?null:label("Soon","#ffd84a")};
    if(p.mat) Object.assign(o,ball(p,i)); o.air=p.home?halo(p.R,"#4fb6ff",1.3):halo(p.R,p.mat?{opal:"#ff9a5a"}[p.mat]:{room:"#ff4a6e",night:"#3f8cff",field:"#ffb45a"}[p.guest]||"#ff6ab0",p.mat||p.guest?1.24:1.3); o.world=new Matrix4(); o.inv=new Matrix4(); o.rot=new Quaternion(); if(p.guest==="night"||p.guest==="field") snapshot(o); if(p.guest==="room"){ o.gas=gasBall(p.R); o.gas.m.visible=false; scene.add(o.gas.m); }
    o.sun=new Vector3(1,0,0); o.spin1=0; o.dusk=makeDusk({Mesh,SphereGeometry,ShaderMaterial,Vector3},p.R); if(!p.guest||p.guest==="room") dusk.add(o.dusk); for(const x of [o.g,o.air,o.name,o.soon]) if(x){ x.visible=false; scene.add(x); } return o; });
  // the worlds on planets: which way each faces from space, and the matrix that carries it there
  const up=new Vector3(), v=new Vector3(), a=new Matrix4(), b=new Matrix4(), r=new Vector3();
  const face=(m,dir,u)=>{ r.crossVectors(dir,u).normalize(); up.crossVectors(r,dir); return m.makeBasis(r,up,dir.clone().negate()); };
  const cherry=list.find(o=>o.p.id==="open-source"), KIND={ cherry:{look:new Vector3(-.62,.40,.68).normalize(),c:new Vector3(0,-cherry.p.R,0),R:cherry.p.R}, ...GUESTS };
  return { list, world:cherry.world, inv:cherry.inv, rot:cherry.rot, over, dusk,
    update(camera,T,dt,space,near,air,at){ // space 0..1 how far out we are, near: planets come in from afar, air: inside the cherry sky
      wheel+=((at?0:1)-wheel)*(1-Math.exp(-dt*2.2)); clock+=dt*wheel; Uni.turn=(clock*.035)%(Math.PI*2); // everything turns and drifts until you head for a planet
      const view=Uni.view(), cu=new Vector3(0,1,0).applyQuaternion(view.q), tan=Math.tan(camera.fov*Math.PI/360), on=space>.01&&air<1;
      for(const o of list){ o.hov+=(o.want-o.hov)*(1-Math.exp(-dt*7)); o.kick*=Math.exp(-dt*3);
        const f=Dt(13,1,Bt(0,1,near))*(1-.07*o.hov); if(o.p.home) o.centre.set(0,-HOME.R,0); else { o.centre.copy(view.spots[o.i]).sub(view.pos); const D=o.centre.length(), w=clock*(.11+.02*(o.i%3))+o.i*2.4; rt.set(1,0,0).applyQuaternion(view.q); fw.set(0,0,-1).applyQuaternion(view.q); o.centre.addScaledVector(rt,Math.cos(w)*D*.016).addScaledVector(fw,Math.sin(w)*D*.055).addScaledVector(cu,Math.sin(w*1.3+1.)*D*.010).multiplyScalar(f).add(view.pos); }
        o.sun.copy(view.sun).sub(o.centre).normalize();
        const kind=o===cherry?KIND.cherry:KIND[o.p.guest]; if(kind){ v.copy(view.spots[o.i]).sub(view.pos).normalize(); face(a,v,cu); if(o.snap) o.snap.quaternion.setFromRotationMatrix(a); face(b,kind.look.clone().negate(),new Vector3(0,1,0)); o.rot.setFromRotationMatrix(a.multiply(b.transpose())); if(!o.gas) o.rot.multiply(sp.setFromAxisAngle(Y,clock*(.05+.012*o.i))); const s=o.p.R/kind.R; o.world.compose(kind.c.clone().multiplyScalar(-s).applyQuaternion(o.rot).add(o.centre),o.rot,new Vector3(s,s,s)); o.inv.copy(o.world).invert();
          if(o.gas){ o.gas.m.visible=on; o.gas.m.position.copy(o.centre); o.gas.m.quaternion.copy(o.rot); o.gas.u.uT.value=T+o.kick*3; o.gas.u.uSun.value.copy(o.sun); }
          if(o.snap){ o.snap.visible=on&&o.solid>.002; o.snap.position.copy(o.centre); o.snap.rotateZ(.02*Math.sin(T*.5+o.i)+o.kick*.1); o.snap.scale.setScalar(o.p.R*kind.ext); o.snap.material.uniforms.uO.value=space*o.solid; if(o.p.guest==="field") o.snap.material.uniforms.uW.value=T+o.hov*2; } }
        else if(o.g){ o.g.visible=on; o.g.position.copy(o.centre); o.spin.rotation.y=T*.07+o.i+o.kick*2.4; o.belt.rotation.y=T*(o.p.ring?.05:.22); }
        o.dusk.set(o.centre,o.sun,on?space*(at===o.p.id?1-air:1):0); o.air.visible=on; o.air.at(o.centre); o.air.k.value=space*(o.p.home?1.05:.75)*(1+1.1*o.hov)*(1-air);
        const d=o.centre.distanceTo(camera.position), dl=d*.5, s=Dt(.052,.044,Uni.a<.95?1:0)*tan*dl*(1+.12*o.hov), show=Bt(.86,1,near)*(1-Bt(0,.25,air))*Bt(20,45,d-o.p.R);
        for(const [lab,row,k] of [[o.name,1,1],[o.soon,2.05,.68]]) if(lab){ lab.visible=on&&show>.01; if(!lab.visible) continue; lab.quaternion.copy(camera.quaternion); const drop=(o.p.R*(o.p.ring?1.55:o.p.home?1.2:1.06)/d)*dl+s*(1.05+1.35*(row-1));
          v.copy(o.centre).sub(camera.position).multiplyScalar(dl/d).add(camera.position).addScaledVector(up.set(0,1,0).applyQuaternion(camera.quaternion),-drop+.12*s*Math.sin(T*.9+o.i)); lab.position.copy(v); lab.scale.setScalar(s*k*Math.max(.001,show)); }
      } } };
}
