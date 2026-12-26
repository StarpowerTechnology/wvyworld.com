// Postcards keep space light. From far away a whole world is only a few hundred pixels wide, so instead of drawing it in full
// every frame it is drawn into a small sharp picture, a few pieces per frame, and the picture hangs where the world is.
// The picture is taken from where the camera stands, so hung up again it covers exactly the same pixels.
import { WebGLRenderTarget, HalfFloatType, PerspectiveCamera, Mesh, PlaneGeometry, ShaderMaterial, Vector3, Color } from '../../vendor/three.module.min.js';
const VERT="varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
  FRAG="varying vec2 u; uniform sampler2D t; uniform float k; void main(){ vec4 c=texture2D(t,u); if(c.a<.01) discard; gl_FragColor=c*k; }";
const trisOf=o=>{ const g=o.geometry, n=g.index?g.index.count:g.attributes.position?.count||0; return n/3*(o.isInstancedMesh?o.count:g.isInstancedBufferGeometry?g.instanceCount:1); };
let nextLayer=1; // layer 0 is always drawn; every postcard owns a few of the others

export class Postcard{
  /** roots: what is on the picture. slices: over how many frames it may be spread. every: seconds a picture stays good.
      place(card): fills card.at (middle), card.hw and card.hh (half its size in metres), answers false when there is nothing to show.
      before(camera,height): called once when a new picture is started */
  constructor(o){ Object.assign(this,{slices:1,every:0,before:null,scale:1},o); this.at=new Vector3(); this.hw=this.hh=1; this.first=nextLayer; nextLayer+=this.slices; this.bits=0; for(let i=0;i<this.slices;i++) this.bits|=1<<(this.first+i);
    this.cam=new PerspectiveCamera(30,1,.5,3000); this.front=this.back=null; this.step=-1; this.age=1e9; this.done=false; this.now={hw:1,hh:1}; this.cost=0;
    this.mesh=new Mesh(new PlaneGeometry(2,2),new ShaderMaterial({uniforms:{t:{value:null},k:{value:1}},vertexShader:VERT,fragmentShader:FRAG,transparent:true,blending:5,blendEquation:100,blendSrc:201,blendDst:205})); this.mesh.frustumCulled=false; this.mesh.renderOrder=10; this.mesh.visible=false;
    const all=[]; for(const r of this.roots) r.traverse(x=>{ if(x.isLight) x.layers.enableAll(); else if(x.geometry) all.push(x); }); all.sort((a,b)=>trisOf(b)-trisOf(a)); // biggest first into the emptiest slice
    const load=Array(this.slices).fill(0); for(const x of all){ const i=load.indexOf(Math.min(...load)); load[i]+=trisOf(x)+500; x.layers.set(this.first+i); } this.load=load; }
  aim(cam,view){ if(this.face){ cam.quaternion.copy(this.face); cam.position.set(0,0,this.hh*24).applyQuaternion(this.face).add(this.at); return; } // a sign that always faces the page looks the same from anywhere
    cam.up.set(0,1,0).applyQuaternion(view.quaternion); cam.position.copy(view.position); cam.lookAt(this.at); }
  /** pixels: height of the page's picture */
  size(view,pixels){ const d=Math.max(.01,this.at.distanceTo(view.position)), px=pixels/(2*Math.tan(view.fov*Math.PI/360)*d)*this.scale, q=v=>Math.min(1024,Math.max(32,Math.ceil(2*v*px/16)*16)); return [q(this.hw),q(this.hh),d]; }
  begin(view,pixels){ const [w,h,d]=this.size(view,pixels); if(!this.back||Math.abs(this.back.width-w)>w*.12||Math.abs(this.back.height-h)>h*.12){ this.back?.dispose(); this.back=new WebGLRenderTarget(w,h,{type:HalfFloatType,samples:4}); }
    this.wpx=w; this.aim(this.cam,view); const D=this.face?this.hh*24:d; this.cam.fov=2*Math.atan(this.hh/D)*180/Math.PI; this.cam.aspect=this.hw/this.hh; this.cam.near=Math.max(this.hh*.01,D-this.deep); this.cam.far=D+this.deep; this.cam.updateProjectionMatrix(); this.cam.updateMatrixWorld(true); this.before?.(this.cam,h); this.shot={hw:this.hw,hh:this.hh}; this.step=0; }
  get deep(){ return Math.max(this.hw,this.hh)*1.6; }
  draw(gl,frames=1){ const old=gl.getClearColor(Postcard.c), oa=gl.getClearAlpha(), sh=gl.shadowMap.needsUpdate; gl.shadowMap.needsUpdate=false; gl.setRenderTarget(this.back); if(this.step===0){ gl.setClearColor(0,0); gl.clear(); gl.setClearColor(old,oa); }
    for(let n=0;n<frames&&this.step<this.slices;n++,this.step++){ this.cam.layers.mask=1<<(this.first+this.step); const m=this.matrix?.(this.cam); gl.render(this.scene,m||this.cam); }
    gl.shadowMap.needsUpdate=sh; if(this.step>=this.slices){ [this.front,this.back]=[this.back,this.front]; this.step=-1; this.age=0; this.done=true; this.now=this.shot; this.mesh.material.uniforms.t.value=this.front.texture; } }
  /** hang the newest picture where the thing is now */
  hang(view,on){ const m=this.mesh; m.visible=on&&this.done; if(!m.visible) return; this.aim(Postcard.v,view); m.position.copy(this.at); m.quaternion.copy(Postcard.v.quaternion); const g=this.grow||1; m.scale.set(this.now.hw*g,this.now.hh*g,1); }
}
Postcard.c=new Color(); Postcard.v=new PerspectiveCamera();

/** Shares the work out: a few slices a frame, whoever has waited longest first. */
export class Rack{
  constructor(gl){ this.gl=gl; this.cards=[]; this.busy=null; this.quota=1; }
  add(card){ this.cards.push(card); return card; }
  /** use(card): may this card be drawn now? */
  work(dt,view,pixels,use){ const ac=this.gl.autoClear; this.gl.autoClear=false; for(const c of this.cards) c.age+=dt; if(this.busy&&!use(this.busy)){ this.busy.step=-1; this.busy=null; }
    for(let left=this.quota;left>0;){ if(!this.busy){ let best=null, late=0; for(const c of this.cards){ if(!use(c)||c.place(c)===false) continue; const l=!c.done?1e6:c.every?(c.age-c.every)/(c.every+.05):Math.abs(c.size(view,pixels)[0]/c.wpx-1)>.15?2:0; /* every 0: only when it hangs at another size */ if(l>late){ late=l; best=c; } } if(!best) break; this.busy=best; best.begin(view,pixels); }
      const c=this.busy, n=Math.min(left,c.slices-c.step); c.draw(this.gl,n); left-=n; if(c.step<0) this.busy=null; }
    this.gl.autoClear=ac; this.gl.setRenderTarget(null); }
  /** everything at once, for the first picture */
  fill(view,pixels,use){ const q=this.quota; this.quota=1e3; for(const c of this.cards) if(use(c)) c.age=1e9; const ac=this.gl.autoClear; this.gl.autoClear=false; for(const c of this.cards){ if(!use(c)||c.place(c)===false) continue; c.begin(view,pixels); c.draw(this.gl,99); } this.gl.autoClear=ac; this.busy=null; this.quota=q; this.gl.setRenderTarget(null); }
}
