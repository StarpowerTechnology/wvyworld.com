// The painted page background. One fixed canvas behind the whole page.
// 1. A brush stroke sky, painted over and over in real time. Every section has its own colours, and the strokes change colour where one section meets the next.
// 2. Material balls and knitted clouds. Each <i class="orb" data-mat="..."> in the page marks where one goes. Each is drawn to its own small picture, then set down in or out of focus.
import * as THREE from '../../../vendor/three.module.min.js';

export const SKY = { // base, light, deep, spark
  coral: ['#ff7f60', '#ffab88', '#f46a49', '#ffc58a'], cream: ['#fff1dc', '#fffaf0', '#ffe7ca', '#ffd9bd'],
  malachite: ['#0d5745', '#146954', '#0a4436', '#187660'], peach: ['#ffc9a6', '#ffdcc0', '#ffb68c', '#ffe09a'],
};
const C = c => new THREE.Color().setStyle(c, THREE.LinearSRGBColorSpace); // colours go straight through, as painted
const NAMES = Object.keys(SKY), MAX = 5;
const NOISE = `
float h1(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
vec2 h2(vec2 p){return vec2(h1(p),h1(p+71.7));}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}`;
const QUAD = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';

const PAINT = `precision highp float;varying vec2 vUv;uniform vec2 uRes;uniform float uTop,uT,uEdge[${MAX}],uZone[${MAX}],uUnit;uniform vec3 uPal[${NAMES.length * 4}];uniform vec3 uMouse;uniform vec2 uDrag;${NOISE}
vec3 pal(float z,float k){int i=int(z+.5)*4+int(k);for(int j=0;j<${NAMES.length * 4};j++)if(j==i)return uPal[j];return uPal[0];}
float zone(float y){float z=uZone[0];for(int i=1;i<${MAX};i++)if(y>uEdge[i])z=uZone[i];return z;}
// one coat: long strokes laid in rows along a slowly bending direction
void coat(vec2 p,vec2 cell,float ang,float seed,float keep,inout vec3 col,inout float hgt){
  float c=cos(ang),s=sin(ang);mat2 R=mat2(c,-s,s,c);vec2 q=R*p;
  q.y+=sin(q.x/cell.x*.55+seed)*cell.y*.7+(vn(q/cell.x*.6+seed)-.5)*cell.y*2.2;
  vec2 g=q/cell;
  for(int j=-1;j<=1;j++){float row=floor(g.y)+float(j),off=h1(vec2(row,seed))*7.;
    for(int i=0;i<=1;i++){float cx=floor(g.x+off-.5)+float(i);vec2 id=vec2(cx,row)+seed*13.;vec4 r=vec4(h2(id),h2(id+4.7));if(r.x>keep)continue;
      vec2 ctr=vec2(cx+.5-off,row+.5+(r.y-.5)*.7),d=g-ctr;
      float life=fract(uT*(.018+.03*r.z)+r.w),grow=smoothstep(0.,.16,life),fade=1.-smoothstep(.86,1.,life);
      float u=d.x/(1.05+.5*r.z)+.5,v=d.y/(.62+.35*r.y);if(u<0.||u>1.||abs(v)>1.)continue;
      float br=vn(vec2(g.y*13.+r.x*50.,g.x*1.7+r.y*20.)),fine=vn(vec2(g.y*41.+r.x*90.,g.x*2.6));
      float edge=1.-smoothstep(.55,.98,abs(v)+(br-.5)*.55),tail=smoothstep(0.,.07,u)*(1.-smoothstep(.55,1.,u+(fine-.5)*.7)),wet=1.-smoothstep(grow-.06,grow+.02,u*.9);
      float a=edge*tail*wet*fade;if(a<.004)continue;
      vec2 w=ctr*cell;w=vec2(dot(R[0],w),dot(R[1],w)); // the stroke's own middle in page pixels, so one stroke is one colour
      float z=zone(w.y),k=floor(r.w*3.999);if(k>2.5&&r.x>.09)k=1.;
      vec3 ink=mix(pal(z,k),pal(z,0.),.18+.3*br);
      col=mix(col,ink,a*(.72+.28*fine));hgt=mix(hgt,.35+.65*br*(.6+.4*fine),a);
    }}}
void main(){
  vec2 px=vec2(vUv.x*uRes.x,(1.-vUv.y)*uRes.y);vec2 m=px-uMouse.xy;float pull=exp(-dot(m,m)/(uMouse.z*uMouse.z));
  px-=uDrag*pull;vec2 p=vec2(px.x,px.y+uTop);
  float z=zone(p.y+(vn(p/60.)-.5)*70.);vec3 col=mix(pal(z,0.),pal(z,2.),vn(p/420.+3.)*.6);float hgt=.4;
  float bend=(vn(p/900.+uT*.006)-.5)*1.1;
  coat(p,vec2(520.,86.)*uUnit,-.22+bend*.5,1.3,.95,col,hgt);
  coat(p,vec2(300.,46.)*uUnit,.28+bend*.6,5.1,.62,col,hgt);
  coat(p,vec2(170.,24.)*uUnit,-.5+bend*.6,9.7,.3,col,hgt);
  vec2 g=vec2(dFdx(hgt),dFdy(hgt));col*=1.+clamp((g.y-g.x)*.32,-.05,.055);
  gl_FragColor=vec4(col,1.);}`;

// ------------------------------------------------------------------ materials
// each gives: col, h (height for the bump), gloss, metal, glow. n is the surface direction in the ball's own space
const MAT = {
  knit: `vec2 st(vec3 n){return vec2(atan(n.x,n.z)/6.2832+.5,asin(clamp(n.y,-1.,1.))/3.1416+.5);}
    void surf(vec3 n,inout S s){vec2 g=st(n);float rows=34.,r=floor(g.y*rows),ring=max(6.,floor(66.*cos((r+.5)/rows*3.1416-1.5708)));vec2 c=vec2(g.x*ring,g.y*rows);vec2 f=fract(c)-.5;
      float sd=sign(f.x);vec2 q=vec2(abs(f.x)-.25,f.y+(abs(f.x)-.25)*-1.25);float d=length(q*vec2(3.1,1.35));s.h=sqrt(max(0.,1.-d*d))*.9+.08*sin((q.y*3.+q.x*5.*sd)*14.);
      s.col=mix(uA*.55,uA,smoothstep(0.,.7,s.h));float band=step(.5,fract(g.y*2.8+.1));s.col=mix(s.col,s.col/uA*uB,band);s.gloss=.04;}`,
  malachite: `void surf(vec3 n,inout S s){vec3 p=n*1.9+3.;float w=fbm(p),e=length(p-vec3(3.8,3.6,4.2)+w*1.1),e2=length(p-vec3(1.6,2.4,3.9)+w);float d=min(e,e2*1.1);float b=.5+.5*sin(d*34.+fbm(p*3.)*3.),b2=.5+.5*sin(d*11.);
      s.col=mix(vec3(.01,.16,.11),vec3(.06,.52,.35),b);s.col=mix(s.col,vec3(.55,.86,.68),smoothstep(.86,1.,b)*.55*b2);s.gloss=.9;s.h=0.;}`,
  goldmarble: `void surf(vec3 n,inout S s){vec3 p=n*1.7+7.;float w=fbm(p*1.3);float v=abs(fbm(p*1.1+w*1.7)-.5),v2=abs(fbm(p*2.7+w)-.5);float g=1.-smoothstep(.0,.028,v),g2=(1.-smoothstep(.0,.012,v2))*.6;g=max(g,g2);
      s.col=mix(vec3(.045,.035,.045)+.05*w,vec3(1.,.70,.24),g);s.metal=g;s.gloss=.95;s.h=g*.25;}`,
  leopard: `void surf(vec3 n,inout S s){vec3 p=n*4.2+2.;vec3 c;vec2 v=voro(p,c);float r=h31(c);float ring=smoothstep(.2,.26,v.x+.05*r)*(1.-smoothstep(.36,.43,v.x+.05*r)),gap=smoothstep(.35,.6,vn3(p*2.6+r*9.));float mid=1.-smoothstep(.16,.3,v.x);
      float fur=vn3(vec3(n.x*70.,n.y*16.,n.z*70.)),fur2=vn3(vec3(n.x*120.+3.,n.y*24.,n.z*120.));s.col=mix(vec3(.94,.68,.34),vec3(.80,.46,.17),mid*.8);s.col=mix(s.col,vec3(.10,.055,.03),ring*gap);s.col*=.62+.5*fur+.25*fur2;s.h=fur*.5+fur2*.3;s.gloss=.08;s.fuzz=1.;}`,
  glass: `void surf(vec3 n,inout S s){vec3 p=n*2.5+5.;vec3 c;vec2 v=voro(p,c);float r=h31(c),lead=1.-smoothstep(.05,.09,v.y-v.x);vec3 k=r<.2?vec3(1.,.32,.2):r<.4?vec3(1.,.74,.12):r<.6?vec3(.05,.62,.48):r<.8?vec3(.98,.55,.62):vec3(.16,.44,.9);
      k*=.72+.5*vn3(p*5.);s.col=mix(k,vec3(.05,.045,.05),lead);s.glow=(1.-lead)*.55;s.h=lead*.8;s.gloss=mix(1.,.5,lead);s.metal=lead*.5;}`,
  titanium: `void surf(vec3 n,inout S s){float l=n.y*.5+.5+(fbm(n*2.+1.)-.5)*.35;vec3 t=.5+.5*cos(6.2832*(l*1.25+vec3(.02,.30,.62)));float br=vn3(vec3(n.x*3.,n.y*150.,n.z*3.));s.col=mix(t,vec3(.75),.12)*(.75+.35*br);s.metal=1.;s.gloss=.75;s.h=br*.12;}`,
  terrazzo: `void surf(vec3 n,inout S s){vec3 c;vec2 v=voro(n*5.+1.,c);float r=h31(c),chip=smoothstep(.05,.09,v.y-v.x-.1*r);vec3 k=r<.25?vec3(.95,.42,.3):r<.45?vec3(.08,.42,.34):r<.62?vec3(1.,.76,.22):r<.8?vec3(.2,.15,.16):vec3(.98,.72,.6);
      s.col=mix(vec3(.97,.93,.87)*(.94+.08*vn3(n*40.)),k,chip*step(.18,r));s.gloss=.8;s.h=0.;}`,
  coral: `void surf(vec3 n,inout S s){vec3 p=n*3.3;vec3 w=vec3(fbm(p+1.),fbm(p+5.),fbm(p+9.))*2.6;float d=sin((p.x+w.x)*4.2)+sin((p.y+w.y)*4.2)+sin((p.z+w.z)*4.2);float r=1.-smoothstep(.0,.95,abs(d));s.h=1.-r;s.col=mix(uA,uA*.42,r)*(.9+.2*vn3(n*60.));s.gloss=.22;}`,
};
const LIT = `precision highp float;varying vec2 vUv;uniform float uT,uAsp;uniform vec3 uA,uB,uSky,uGnd;uniform mat3 uRot;uniform vec4 uBall[7];${NOISE}
struct S{vec3 col;float h,gloss,metal,glow,fuzz;};
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
vec3 h33(vec3 p){return vec3(h31(p),h31(p+17.3),h31(p+41.9));}
float vn3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){return vn3(p)*.52+vn3(p*2.1+3.)*.27+vn3(p*4.3+7.)*.14+vn3(p*8.7+1.)*.07;}
vec2 voro(vec3 p,out vec3 id){vec3 i=floor(p),f=fract(p);float a=9.,b=9.;for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){vec3 g=vec3(x,y,z),o=h33(i+g);float d=length(g+o-f);if(d<a){b=a;a=d;id=i+g;}else if(d<b)b=d;}return vec2(a,b);}
SURF
vec3 studio(vec3 r){float u=r.y*.5+.5;vec3 c=mix(uGnd,uSky,smoothstep(.25,.75,u));c+=vec3(1.,.96,.88)*smoothstep(.72,.9,dot(r,normalize(vec3(-.55,.62,.55))))*1.5;c+=vec3(1.)*smoothstep(.12,.0,abs(r.x-.72))*smoothstep(-.3,.5,r.y)*.55;return c;}
void main(){
  vec2 p=(vUv-.5)*2.2*vec2(uAsp,1.);float zb=-9.;vec3 n=vec3(0);float a=0.;int hit=-1;vec4 B;
  for(int i=0;i<7;i++){vec4 b=uBall[i];if(b.w<=0.)continue;vec2 q=(p-b.xy)/b.w;float d=dot(q,q);if(d<1.){float z=b.z+sqrt(1.-d)*b.w;if(z>zb){zb=z;n=vec3(q,sqrt(1.-d));hit=i;B=b;}}}
  float px=fwidth(p.x)*1.5;for(int i=0;i<7;i++){vec4 b=uBall[i];if(b.w>0.)a=max(a,smoothstep(0.,px,b.w-length(p-b.xy)));}
  if(hit<0){gl_FragColor=vec4(0);return;}
  mat3 R=uRot;vec3 o=R*n+float(hit)*0.;S s=S(vec3(1),0.,.3,0.,0.,0.);surf(o,s);
  // bump: look at the height a little to each side
  S t1=s,t2=s;float e=.011;vec3 tx=normalize(cross(vec3(0,1,.01),n)),ty=cross(n,tx);BUMP
  float occ=1.;for(int i=0;i<7;i++){vec4 b=uBall[i];if(b.w<=0.||i==hit)continue;vec3 v=vec3(b.xyz-vec3(p,zb));occ*=1.-.55*clamp(b.w/length(v)-.45,0.,1.)*max(0.,dot(normalize(v),n)*.5+.5);}
  vec3 L=normalize(vec3(-.5,.68,.55));float d=max(0.,dot(n,L)),wrap=max(0.,(dot(n,L)+.45)/1.45),fr=pow(1.-max(0.,n.z),3.5);
  vec3 r=reflect(vec3(0,0,-1),n),env=studio(r);
  vec3 amb=mix(uGnd,uSky,n.y*.5+.5);vec3 c=s.col*(amb*.62+vec3(1.,.95,.86)*wrap*.95)*occ*(1.-s.metal*.75);
  c+=env*mix(vec3(.05),s.col,s.metal)*s.gloss*mix(1.,1.15,s.metal)*mix(.7,1.,occ);c+=env*fr*s.gloss*.35;c+=s.col*s.glow*(.6+.6*pow(max(0.,1.-n.z),1.5));
  c+=s.col*fr*(1.-s.gloss)*.5*uSky; // soft rim for cloth
  if(s.fuzz>0.){float rr=length((p-B.xy)/B.w),an=atan(p.y-B.y,p.x-B.x);a*=1.-smoothstep(.90+.08*vn(vec2(an*44.,2.)),.93+.08*vn(vec2(an*44.,2.)),rr);}
  c=c/(1.+max(vec3(0.),c-.82)*.7);gl_FragColor=vec4(clamp(c,0.,1.)*a,a);}`;
const PUT = `precision highp float;varying vec2 vUv;uniform sampler2D uMap;uniform float uBlur,uAlpha;uniform vec2 uStep;
void main(){float l=max(0.,log2(max(1.,uBlur*.55)));vec4 c=textureLod(uMap,vUv,l);float w=1.;for(int i=0;i<14;i++){float f=float(i),a=f*2.39996,r=sqrt((f+.7)/14.);c+=textureLod(uMap,vUv+vec2(cos(a),sin(a))*r*uBlur*uStep,l);w+=1.;}c/=w;gl_FragColor=c*uAlpha;}`;

const KIND = { // look, bumpiness, colours
  knit: ['knit', .9, '#ff6a45', '#fff0dc'], knitgreen: ['knit', .9, '#12705a', '#ffc83d'], cloud: ['knit', .9, '#fffaf2', '#fff3e6'], malachite: ['malachite', 0], goldmarble: ['goldmarble', .25], leopard: ['leopard', .35],
  glass: ['glass', .5], titanium: ['titanium', .3], terrazzo: ['terrazzo', 0], coral: ['coral', .8, '#ff6f7d'],
};

export function createWorld(canvas, { still = false } = {}) {
  const R = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' });
  R.autoClear = false; R.outputColorSpace = THREE.LinearSRGBColorSpace;
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), tri = new THREE.PlaneGeometry(2, 2), full = new THREE.Mesh(tri), scene = new THREE.Scene(); full.frustumCulled = false; scene.add(full);
  const pal = NAMES.flatMap(n => SKY[n].map(c => C(c))), U = { uRes: { value: new THREE.Vector2() }, uTop: { value: 0 }, uT: { value: 40 }, uEdge: { value: new Array(MAX).fill(1e9) }, uZone: { value: new Array(MAX).fill(0) }, uUnit: { value: 1 }, uPal: { value: pal }, uMouse: { value: new THREE.Vector3(-999, -999, 170) }, uDrag: { value: new THREE.Vector2() } };
  const paint = new THREE.ShaderMaterial({ vertexShader: QUAD, fragmentShader: PAINT, uniforms: U, depthTest: false, depthWrite: false });
  const putU = { uMap: { value: null }, uBlur: { value: 0 }, uAlpha: { value: 1 }, uStep: { value: new THREE.Vector2() } };
  const put = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: 'out vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'out vec4 outC;' + PUT.replace('varying', 'in').replace('gl_FragColor', 'outC'), uniforms: putU, depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
  const looks = {}, look = kind => { const [m, bump] = KIND[kind]; return looks[kind] ||= new THREE.ShaderMaterial({ vertexShader: QUAD, depthTest: false, depthWrite: false, blending: THREE.NoBlending,
    fragmentShader: LIT.replace('SURF', 'uniform float uBump;' + MAT[m]).replace('BUMP', bump ? `surf(R*normalize(n+tx*e),t1);surf(R*normalize(n+ty*e),t2);n=normalize(n-(tx*(t1.h-s.h)+ty*(t2.h-s.h))*${bump.toFixed(2)});` : ''),
    uniforms: { uT: U.uT, uAsp: { value: 1 }, uA: { value: C(KIND[kind][2] || '#fff') }, uB: { value: C(KIND[kind][3] || KIND[kind][2] || '#fff') }, uSky: { value: new THREE.Color() }, uGnd: { value: new THREE.Color() }, uRot: { value: new THREE.Matrix3() }, uBall: { value: Array.from({ length: 7 }, () => new THREE.Vector4()) }, uBump: { value: 1 } } }); };

  // ---- where things are
  let W = 1, H = 1, dpr = 1, zones = [], orbs = [], q = 1;
  const seed = i => { const x = Math.sin(i * 127.1 + 3) * 43758.5; return x - Math.floor(x); };
  function measure() {
    W = innerWidth; H = canvas.clientHeight || innerHeight; dpr = Math.min(devicePixelRatio || 1, 1.5) * q; R.setPixelRatio(dpr); R.setSize(W, H, false); U.uRes.value.set(W, H); U.uUnit.value = W < 700 ? .62 : Math.min(1.25, W / 1280); U.uMouse.value.z = W < 700 ? 110 : 170;
    zones = [...document.querySelectorAll('[data-sky]')].map(e => ({ y: e.getBoundingClientRect().top + scrollY, z: NAMES.indexOf(e.dataset.sky) }));
    const old = new Map(orbs.map(o => [o.el, o]));
    orbs = [...document.querySelectorAll('.orb')].filter(e => e.offsetWidth).map((el, i) => { const r = el.getBoundingClientRect(), o = old.get(el) || { el, i, dx: 0, dy: 0, vx: 0, vy: 0, spin: seed(i) * 6, tilt: (seed(i + 9) - .5) * .9, sv: .16 + .12 * seed(i + 3), rot: new THREE.Matrix3(), blur: 6 };
      Object.assign(o, { x: r.left + r.width / 2, y: r.top + scrollY + r.height / 2, w: r.width, h: r.height, kind: el.dataset.mat, z: +(el.dataset.z ?? .5) });
      const s = Math.min(640, Math.max(128, Math.round(r.height * 1.1 * dpr))), asp = r.width / r.height; if (!o.rt || Math.abs(o.rt.height - s) > 40) { o.rt?.dispose(); o.rt = new THREE.WebGLRenderTarget(Math.round(s * asp), s, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, depthBuffer: false }); o.fresh = true; }
      o.asp = asp; o.balls = o.kind === 'cloud' ? cloud(i, asp) : [[0, 0, 0, 1]]; return o; });
  }
  function cloud(i, asp) { const b = [], n = 6; for (let k = 0; k < n; k++) { const t = k / (n - 1) * 2 - 1, r = (.62 - .3 * Math.abs(t) ** 1.4) * (.85 + .3 * seed(i * 7 + k)); b.push([t * (asp - .52), -.32 + r * .62 + (seed(i + k * 3) - .5) * .14, (seed(i * 3 + k) - .5) * .5, r]); } return b; }

  // ---- mouse, idle, focus
  const M = { x: -999, y: -999, vx: 0, vy: 0, last: -9 }, F = { z: .5, to: .5, next: 0 }; let T = 40, drift = 0;
  addEventListener('pointermove', e => { M.vx += (e.clientX - M.x) * (M.x < -900 ? 0 : 1); M.vy += (e.clientY - M.y) * (M.x < -900 ? 0 : 1); M.x = e.clientX; M.y = e.clientY; M.last = T; }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { M.last = -99; M.x = M.y = -999; });
  const col = new THREE.Color(), m4 = new THREE.Matrix4(), eul = new THREE.Euler();

  function draw(dt) {
    T += dt; U.uT.value = T; const top = scrollY; U.uTop.value = top;
    let first = 0; zones.forEach((z, i) => { if (z.y <= top) first = i; }); for (let i = 0; i < MAX; i++) { const z = zones[Math.min(first + i, zones.length - 1)]; U.uEdge.value[i] = first + i < zones.length ? z.y : 1e9; U.uZone.value[i] = z.z; }
    const k = Math.exp(-dt * 5); M.vx *= k; M.vy *= k; U.uMouse.value.x = M.x; U.uMouse.value.y = M.y; const dl = Math.hypot(M.vx, M.vy), dm = Math.min(1, 90 / (dl + 1e-3)); U.uDrag.value.lerp(new THREE.Vector2(M.vx * dm, M.vy * dm), 1 - Math.exp(-dt * 9));
    const idle = T - M.last > 3; drift += ((idle ? 1 : 0) - drift) * (1 - Math.exp(-dt)); // hand held camera when nobody is steering
    const hx = drift * (Math.sin(T * .7) * 7 + Math.sin(T * 1.9) * 2.5), hy = drift * (Math.sin(T * .9 + 1) * 6 + Math.sin(T * 2.3) * 2);
    full.material = paint; R.setRenderTarget(null); R.render(scene, cam);
    const seen = orbs.filter(o => { o.sy = o.y - top; return o.sy + o.h * .8 > -40 && o.sy - o.h * .8 < H + 40; }).sort((a, b) => a.z - b.z);
    // focus goes to the thing nearest the mouse, or wanders between them
    if (seen.length) { if (!idle) { let best = 1e9; for (const o of seen) { const d = Math.hypot(o.x - M.x, o.sy - M.y) - o.h * .5; if (d < best) { best = d; F.to = o.z; } } } else if (T > F.next) { F.to = seen[Math.floor(seed(Math.floor(T)) * seen.length)].z; F.next = T + 3.5; } }
    F.z += (F.to - F.z) * (1 - Math.exp(-dt * 2.2));
    for (const o of seen) {
      const near = .25 + o.z * .9, mx = o.x - M.x, my = o.sy - M.y, d = Math.hypot(mx, my) || 1, reach = o.h * .75 + 60, push = still ? 0 : Math.max(0, 1 - d / reach);
      o.vx += (mx / d * push * 900 - o.dx * 26 - o.vx * 4.2) * dt; o.vy += (my / d * push * 900 - o.dy * 26 - o.vy * 4.2) * dt; o.dx += o.vx * dt; o.dy += o.vy * dt; o.spin += (o.sv + o.vx * .006) * dt * (o.kind === 'cloud' ? .25 : 1);
      const bob = still ? 0 : Math.sin(T * .6 + o.i * 2) * o.h * .025;
      const u = (full.material = look(o.kind)).uniforms; u.uAsp.value = o.asp; for (let i = 0; i < 7; i++) o.balls[i] ? u.uBall.value[i].set(...o.balls[i]) : u.uBall.value[i].set(0, 0, 0, 0);
      let z = 0; zones.forEach(e => { if (e.y <= o.y) z = e.z; }); u.uSky.value.copy(pal[z * 4 + 1]).lerp(col.setRGB(1, 1, 1), .35); u.uGnd.value.copy(pal[z * 4 + 2]).multiplyScalar(.62);
      m4.makeRotationFromEuler(eul.set(o.tilt + o.dy * .004, o.spin, o.tilt * .6, 'ZXY')).invert(); u.uRot.value.setFromMatrix4(m4);
      R.setRenderTarget(o.rt); R.render(scene, cam); R.setRenderTarget(null);
      const blur = Math.abs(o.z - F.z) * (W < 700 ? 16 : 30); o.blur += (Math.min(16, blur) - o.blur) * (1 - Math.exp(-dt * 4));
      const w = o.w * 1.1, h = o.h * 1.1, x = o.x + o.dx + hx * near - w / 2, y = o.sy + o.dy + bob + hy * near + (o.sy - H / 2) * (o.z - .5) * .16 - h / 2;
      full.material = put; putU.uMap.value = o.rt.texture; putU.uBlur.value = o.blur * dpr; putU.uStep.value.set(1 / (w * dpr), 1 / (h * dpr));
      R.setViewport(x, H - y - h, w, h); R.render(scene, cam); R.setViewport(0, 0, W, H);
    }
  }
  measure();
  return { draw, measure, renderer: R, set quality(v) { if (v !== q) { q = v; measure(); } }, get quality() { return q; }, get focus() { return F.z; } };
}
