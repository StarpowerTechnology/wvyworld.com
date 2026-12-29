// A knitted cloth with exactly 341 x 191 = 65,131 stitches, one of them gold. Scrolling pulls the camera back; the mouse is a magnifying glass and ripples the cloth.
import * as THREE from '../../../vendor/three.module.min.js';
const FRAG = `precision highp float;varying vec2 vUv;uniform vec2 uRes,uM;uniform float uT,uZoom,uLens,uRip;
float h(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
const vec2 N=vec2(341.,191.),GOLD=vec2(214.,118.);
float fold(vec2 p){float d=length(p-uM*N);return sin(p.x*.035+uT*.7+sin(p.y*.05))*.6+sin(p.y*.06-p.x*.02+uT*.5)*.5+uRip*exp(-d*d/900.)*sin(d*.32-uT*7.)*1.3;}
void main(){
  float asp=uRes.x/uRes.y;vec2 full=asp>N.x/N.y?vec2(N.x,N.x/asp):vec2(N.y*asp,N.y); // how many stitches fit across, all the way out
  vec2 u=vUv-.5,g0=GOLD+.5,span=mix(full,vec2(17.*asp/(asp+.0),17.),0.);span=full/uZoom;vec2 mid=mix(g0,N*.5,smoothstep(0.,1.,1./uZoom));mid=mix(mid,clamp(mid,span*.5,N-span*.5),step(span.x,N.x)*step(span.y,N.y));
  vec2 p=mid+u*span;
  // the lens
  vec2 lp=(vUv-uM)*vec2(asp,1.);float r=length(lp),R=.21*uLens,in_=1.-smoothstep(R-.004,R,r);vec2 c=mid+(uM-.5)*span;float mag=mix(1.,max(1.,7./uZoom),uLens);if(r<R)p=c+(p-c)/mag*(1.+.25*pow(r/R,6.));
  p.x+=.25*sin(uT*.8+p.y*.04);
  float per=span.x/uRes.x/(r<R?mag:1.);vec2 id=floor(p),f=fract(p)-.5;bool on=id.x>=0.&&id.y>=0.&&id.x<N.x&&id.y<N.y;
  float sd=sign(f.x);vec2 q=vec2(abs(f.x)-.25,f.y-(abs(f.x)-.25)*1.3);float d=length(q*vec2(3.0,1.25));float hh=sqrt(max(0.,1.-d*d));
  float tw=.5+.5*sin((q.y*2.2+q.x*5.)*13.);float lod=smoothstep(.45,.12,per);hh=mix(.62,hh*(.8+.2*tw),lod);
  float e=.8,fx=fold(p+vec2(e,0.))-fold(p-vec2(e,0.)),fy=fold(p+vec2(0.,e))-fold(p-vec2(0.,e));float shade=1.+clamp(-fx*1.5+fy*1.5,-.34,.3);
  vec3 yarn=vec3(.93,.90,.84);float s=h(id);yarn*=.94+.08*s;
  bool gold=id==GOLD;if(gold)yarn=vec3(1.,.74,.08);
  vec3 col=yarn*mix(.32,1.06,smoothstep(.05,.85,hh))*shade;if(gold)col=max(col,yarn*.8)*1.1;
  float halo=length((p-g0)*vec2(1.,1.)),w=per*7.;float ring=smoothstep(per*2.6,per*1.2,abs(halo-w*(2.1+.35*sin(uT*2.6))));if(r>=R||uLens<.5){col=mix(col,vec3(1.,.72,.05),smoothstep(per*4.6,per*3.2,halo)*(1.-lod));col=mix(col,vec3(.85,.2,.08),ring*(1.-lod)*.95);}
  if(!on)col=vec3(.90,.36,.24);
  float rim=smoothstep(.012,.0,abs(r-R))*uLens;col=mix(col,vec3(.11,.07,.06),rim*step(.02,uLens));col+=in_*uLens*.12*smoothstep(.4,1.,dot(normalize(lp+1e-4),vec2(-.6,.8)))*smoothstep(R*.6,R,r);
  gl_FragColor=vec4(col,1.);}`;
export function createCloth(box, { still }) {
  const canvas = box.querySelector('canvas'), R = new THREE.WebGLRenderer({ canvas, antialias: false }); R.outputColorSpace = THREE.LinearSRGBColorSpace;
  const U = { uRes: { value: new THREE.Vector2() }, uM: { value: new THREE.Vector2(.5, .5) }, uT: { value: 0 }, uZoom: { value: 18 }, uLens: { value: 0 }, uRip: { value: 0 } };
  const cam = new THREE.Camera(), scene = new THREE.Scene(); const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: U, vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: FRAG })); m.frustumCulled = false; scene.add(m);
  let over = 0, rip = 0, first = true;
  const at = e => { const r = canvas.getBoundingClientRect(); U.uM.value.set((e.clientX - r.left) / r.width, 1 - (e.clientY - r.top) / r.height); };
  canvas.addEventListener('pointermove', e => { over = 1; rip = Math.min(1, rip + .08); at(e); }); canvas.addEventListener('pointerdown', e => { over = 1; rip = 1; at(e); }); canvas.addEventListener('pointerleave', () => over = 0);
  box.addEventListener('star', () => { rip = 1; });
  function measure() { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w) return; R.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); R.setSize(w, h, false); U.uRes.value.set(w, h); }
  measure();
  return { measure, draw(dt) { const r = canvas.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return; if (!still) U.uT.value += dt; rip *= Math.exp(-dt * 1.2); U.uRip.value = still ? 0 : rip; U.uLens.value += (over - U.uLens.value) * (1 - Math.exp(-dt * 9));
    const k = Math.min(1, Math.max(0, (innerHeight * 1.02 - r.top) / (innerHeight * .62))), z = still ? 1 : Math.exp((1 - k * k * (3 - 2 * k)) * Math.log(20)); U.uZoom.value = first ? z : U.uZoom.value + (z - U.uZoom.value) * (1 - Math.exp(-dt * 6)); first = false; R.render(scene, cam); } };
}
