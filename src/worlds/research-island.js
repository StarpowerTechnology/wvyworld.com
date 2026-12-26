// Night Island as a world the site can fly to: the whole sea bends onto a ball in space and lies flat once you are there.
import * as THREE from '../../vendor/three-180.module.min.js';
import { makeRover, ballsHit } from '../core/rover.js';
import { makeDusk } from '../core/shadow.js';
export async function createNight({canvas,lite=false,progress=()=>{}}){
/* ===== 1. CORE: maths, noise, renderer, the material factory ===== */
const {PI,sin,cos,abs,min,max,sqrt,atan2,exp,floor,hypot,round}=Math,TAU=PI*2;
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),C=h=>new THREE.Color(h);
const clamp=(x,a=0,b=1)=>min(b,max(a,x)),mix=(a,b,k)=>a+(b-a)*k,ss=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)},fract=x=>x-floor(x),mod=(a,b)=>((a%b)+b)%b;
let seed=7;const rnd=(a=1,b)=>{seed=(seed*16807)%2147483647;const r=(seed-1)/2147483646;return b===undefined?r*a:a+r*(b-a)};
// the same value noise in JS and in GLSL, so things float and grow exactly where the shaders draw the ground
const h21=(x,y)=>{let a=fract(x*.1031),b=fract(y*.1031),c=a;const d=a*(b+33.33)+b*(c+33.33)+c*(a+33.33);a+=d;b+=d;c+=d;return fract((a+b)*c)};
const n2=(x,y)=>{const i=floor(x),j=floor(y);let f=x-i,g=y-j;f=f*f*(3-2*f);g=g*g*(3-2*g);return mix(mix(h21(i,j),h21(i+1,j),f),mix(h21(i,j+1),h21(i+1,j+1),f),g)};
const fb=(x,y,o=4)=>{let s=0,a=.5;for(;o--;a*=.5){s+=a*n2(x,y);x=x*2.03+17.1;y=y*2.03+9.2}return s};
// smoothstep that is also allowed to run downhill (the built-in one is undefined there)
const SSF=`
#ifndef SSF
#define SSF
float sst(float a,float b,float x){x=clamp((x-a)/(b-a),0.,1.);return x*x*(3.-2.*x);}
#endif
`;
const NOISE=SSF+`
float h21(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
vec2 h22(vec2 p){vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
float n2(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+1.),f.x),f.y);}
float n3(vec3 p){vec3 i=floor(p),f=p-i;f=f*f*(3.-2.*f);vec2 e=vec2(0,1);return mix(mix(mix(h31(i),h31(i+e.yxx),f.x),mix(h31(i+e.xyx),h31(i+e.yyx),f.x),f.y),mix(mix(h31(i+e.xxy),h31(i+e.yxy),f.x),mix(h31(i+e.xyy),h31(i+1.),f.x),f.y),f.z);}
float fb2(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*n2(p);p=p*2.03+vec2(17.1,9.2);a*=.5;}return s;}
float fb3(vec3 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*n3(p);p=p*2.03+17.1;a*=.5;}return s;}
vec3 vor(vec2 p){vec2 g=floor(p),f=p-g;float a=9.,b=9.,id=0.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 o=vec2(i,j),r=o+h22(g+o)-f;float d=dot(r,r);if(d<a){b=a;a=d;id=h21(g+o+7.);}else if(d<b)b=d;}return vec3(sqrt(a),sqrt(b),id);}
`;
// wind: a steady breeze from the left, gust fronts racing through it and small eddies. Same recipe in JS.
const WIND=`
uniform float uT;
vec3 wind(vec3 p){float g=n2(p.xz*.16-vec2(uT*1.15,uT*.28)),e=n2(p.xz*.7+vec2(-uT*2.6,p.y*.6)),f=n2(p.zx*1.9+vec2(uT*3.7,-uT*2.2)+p.y);
 return vec3(.55+1.5*g*g+.5*(e-.5),.35*(e-.5)+.25*(f-.5),.25+.9*(e-.5)*(.4+g)+.35*(f-.5));}
`;
const wind=(x,y,z,t,o=V())=>{const g=n2(x*.16-t*1.15,z*.16-t*.28),e=n2(x*.7-t*2.6,z*.7+y*.6),f=n2(z*1.9+t*3.7+y,x*1.9-t*2.2+y);return o.set(.55+1.5*g*g+.5*(e-.5),.35*(e-.5)+.25*(f-.5),.25+.9*(e-.5)*(.4+g)+.35*(f-.5))};

const step=s=>{progress(s);return new Promise(r=>setTimeout(r,4))};
await step('Mixing the purple');
const LITE=lite,me=null;
const R=new THREE.WebGLRenderer({canvas,powerPreference:'high-performance',antialias:false,alpha:true});
R.setClearColor(0,0);R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;R.toneMapping=THREE.NoToneMapping;R.outputColorSpace=THREE.LinearSRGBColorSpace;
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(35,16/9,.05,400);cam.layers.enable(1);
const STAR=V(-25,18.5,-39),L=STAR.clone().normalize();           // the star moon: where it hangs, and the direction of its light
const U={uT:{value:0},uL:{value:L},uStar:{value:STAR},uFlash:{value:new THREE.Vector2()},uPaint:{value:null},uC0:{value:null},uC1:{value:null},uCk:{value:0},uStarTex:{value:null},uCurve:{value:0},uFar:{value:0},uAir:{value:1},uMirK:{value:1}};
let CURVED=1;const CURVE=`
uniform float uCurve,uFar;
vec3 cv(vec3 p){if(uCurve<1e-5)return p;float r=length(p.xz),a=min(r*uCurve,3.14159),h=1./uCurve+p.y*(1.-.88*sst(15.,42.,r)*min(uCurve*22.,1.));vec2 d=p.xz/max(r,1e-4);return vec3(d*sin(a)*h,cos(a)*h-1./uCurve).xzy;}
vec3 cn(vec3 n,vec3 p){if(uCurve<1e-5)return n;float r=length(p.xz),a=min(r*uCurve,3.14159),c=cos(a),s=sin(a);vec2 d=p.xz/max(r,1e-4);float k=dot(n.xz,d);n.xz+=d*(k*c+n.y*s-k);n.y=n.y*c-k*s;return n;}
vec3 cu(vec3 n,vec3 p){if(uCurve<1e-5)return n;float r=length(p.xz),a=min(r*uCurve,3.14159),c=cos(a),s=sin(a);vec2 d=p.xz/max(r,1e-4);float k=dot(n.xz,d);n.xz+=d*(k*c-n.y*s-k);n.y=n.y*c+k*s;return n;}
`;
// ONE light. Everything else you see is that light coming back off the sky, the sea and the clouds.
const moon=new THREE.DirectionalLight(0xe9e2ff,5.2);moon.position.copy(L).multiplyScalar(45);moon.castShadow=true;
moon.shadow.mapSize.setScalar(LITE?2048:4096);Object.assign(moon.shadow.camera,{left:-19,right:19,top:13,bottom:-9,near:8,far:80});moon.shadow.bias=-.0009;moon.shadow.normalBias=.03;moon.shadow.radius=2.2;scene.add(moon,moon.target);
const bolt=new THREE.DirectionalLight(0xb9b4ff,0);bolt.position.set(30,26,-30);scene.add(bolt);   // lightning only

// Material factory. `f` is GLSL that may change: col, ro, me, em, and hh (relief in metres). `v` bends `transformed`.
const BUMP=`vec3 bump(vec3 n,float h){vec3 p=-vViewPosition,dx=dFdx(p),dy=dFdy(p),a=cross(dy,n),b=cross(n,dx);float d=dot(dx,a);vec3 g=sign(d)*(dFdx(h)*a+dFdy(h)*b);return normalize(abs(d)*n-g+1e-12);}`;
let mid=0;
function M(f='',o={},v='',un={}){
  const bend=CURVED,{head='',vhead='',...p}=o,m=new THREE.MeshPhysicalMaterial({roughness:.6,envMapIntensity:1,side:THREE.DoubleSide,...p}),key='m'+mid++;
  const V0='attribute vec4 aux;varying vec4 vA;varying vec3 vP;'+Object.keys(un).filter(k=>typeof un[k].value==='number').map(k=>`uniform float ${k};`).join('')+NOISE+WIND+vhead,V1='#include <begin_vertex>\nvA=aux;vP=position;'+v;
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,U,un);
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+V0+(bend?CURVE:'')).replace('#include <begin_vertex>',V1);if(bend)s.vertexShader=s.vertexShader.replace('#include <project_vertex>',`vec4 mvPosition=vec4(transformed,1.);
#ifdef USE_INSTANCING
mvPosition=instanceMatrix*mvPosition;
#endif
mvPosition=modelMatrix*mvPosition;
vNormal=normalize((viewMatrix*vec4(cn((vec4(vNormal,0.)*viewMatrix).xyz,mvPosition.xyz),0.)).xyz);
mvPosition=viewMatrix*vec4(cv(mvPosition.xyz),1.);gl_Position=projectionMatrix*mvPosition;`);
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec4 vA;varying vec3 vP;uniform float uT;float hh;float ro;float me;vec3 em;'+NOISE+BUMP+head)
      .replace('#include <color_fragment>',`#include <color_fragment>\nvec3 col=diffuseColor.rgb;ro=roughness;me=metalness;hh=0.;em=vec3(0);\n${f}\ndiffuseColor.rgb=max(col,0.);`)
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(ro,.03,1.);').replace('#include <metalnessmap_fragment>','float metalnessFactor=me;')
      .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nnormal=bump(normal,hh);')
      .replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=em;')
      .replace('#include <opaque_fragment>','outgoingLight=clamp(outgoingLight,0.,30.);if(!(outgoingLight.x+outgoingLight.y+outgoingLight.z>=0.))outgoingLight=vec3(0);\n#include <opaque_fragment>')};
  m.customProgramCacheKey=()=>key;
  const d=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,side:THREE.DoubleSide});
  d.onBeforeCompile=s=>{Object.assign(s.uniforms,U,un);s.vertexShader='#define IS_DEPTH\n'+s.vertexShader.replace('#include <common>','#include <common>\n'+V0).replace('#include <begin_vertex>',V1);
    if(o.cut)s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec4 vA;varying vec3 vP;'+NOISE).replace('#include <map_fragment>',o.cut)};
  d.customProgramCacheKey=()=>'d'+key;m.userData.depth=d;delete m.cut;return m}
// same shader, another colour
const tint=(m,c,o={})=>{const u=m.userData;m.userData={};const n=m.clone();m.userData=n.userData=u;n.onBeforeCompile=m.onBeforeCompile;n.customProgramCacheKey=m.customProgramCacheKey;if(c)n.color.set(c);return Object.assign(n,o)};
function mesh(g,m,par=scene,o={}){const e=o.skin?new THREE.SkinnedMesh(g,m):o.n?new THREE.InstancedMesh(g,m,o.n):new THREE.Mesh(g,m);e.castShadow=o.cast!==false;e.receiveShadow=true;if(m.userData.depth)e.customDepthMaterial=m.userData.depth;par.add(e);return e}

// Geometry builder: everything is a surface f(u,v) sampled on a grid. aux carries four numbers per vertex to the shaders.
class G{
  constructor(){this.p=[];this.n=[];this.a=[];this.i=[];this.w=null}
  grid(nu,nv,f,aux=(u,v)=>[u,v,0,0],flip=1){const b=this.p.length/3,a=V(),c=V(),d=V(),e=1e-3,q=(u,v,o)=>{const r=f(clamp(u),v);return o.set(r.x??r[0],r.y??r[1],r.z??r[2])};
    for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){const u=i/nu,v=j/nv;q(u,v,a);this.p.push(a.x,a.y,a.z);const uu=clamp(u,.004,.996);
      const p0=q(uu,v,V());q(uu+e,v,c).sub(q(uu-e,v,V()));q(uu,v+e,d).sub(q(uu,v-e,V()));c.cross(d).normalize().multiplyScalar(flip);if(!(c.lengthSq()>.1))c.set(0,1,0);this.n.push(c.x,c.y,c.z);this.a.push(...aux(u,v,a));
      if(i<nu&&j<nv){const k=b+i*(nv+1)+j,l=k+nv+1;flip>0?this.i.push(k,l,k+1,l,l+1,k+1):this.i.push(k,k+1,l,l,k+1,l+1)}}return this}
  // tube along points with radius r(u) (number or [across,up])
  tube(pts,r,su=16,sv=8,aux,up=V(0,1,0)){const cv=new THREE.CatmullRomCurve3(pts.map(p=>p.isVector3?p:V(...p))),P=[],K=su*4;let U0=up.clone();
    for(let i=0;i<=K;i++){const u=i/K,p=cv.getPoint(u),t=cv.getTangent(u),x=V().crossVectors(U0,t);if(x.lengthSq()<1e-6)x.set(1,0,0).cross(t);x.normalize();const y=V().crossVectors(t,x);U0=y.clone();P.push([p,x,y])}
    const at=(u,v)=>{const k=clamp(u)*K,i=min(K-1,floor(k)),f=k-i,A=P[i],B=P[i+1],a=v*TAU,R=typeof r==='function'?r(u,v):r,rx=R.length?R[0]:R,ry=R.length?R[1]:R;return A[0].clone().lerp(B[0],f).addScaledVector(A[1].clone().lerp(B[1],f),cos(a)*rx).addScaledVector(A[2].clone().lerp(B[2],f),sin(a)*ry)};
    return this.grid(su,sv,at,aux,-1)}
  ball(c,r,nu=14,nv=18,aux,q){const R=r.length?r:[r,r,r];return this.grid(nu,nv,(u,v)=>{const a=u*PI,b=v*TAU,p=V(sin(a)*cos(b)*R[0],cos(a)*R[1],-sin(a)*sin(b)*R[2]);if(q)p.applyQuaternion(q);return p.add(c)},aux)}
  add(g,m,aux){const b=this.p.length/3,nm=new THREE.Matrix3().getNormalMatrix(m||(m=new THREE.Matrix4())),v=V(),s=m.determinant()<0;for(let k=0;k<g.p.length;k+=3){v.set(g.p[k],g.p[k+1],g.p[k+2]).applyMatrix4(m);this.p.push(v.x,v.y,v.z);v.set(g.n[k],g.n[k+1],g.n[k+2]).applyMatrix3(nm).normalize();this.n.push(v.x,v.y,v.z);const q=k/3*4;const A=g.a.slice(q,q+4);this.a.push(...(aux?aux(A):A))}
    for(let k=0;k<g.i.length;k+=3)this.i.push(b+g.i[k],b+g.i[k+(s?2:1)],b+g.i[k+(s?1:2)]);return this}
  done(){const g=new THREE.BufferGeometry(),F=(a,n)=>new THREE.Float32BufferAttribute(a,n);g.setAttribute('position',F(this.p,3));g.setAttribute('normal',F(this.n,3));g.setAttribute('aux',F(this.a,4));g.setIndex(this.i);return g}
}
const mtx=(p=V(),r=[0,0,0],s=1)=>new THREE.Matrix4().compose(p.isVector3?p:V(...p),r.isQuaternion?r:new THREE.Quaternion().setFromEuler(new THREE.Euler(...r,'YXZ')),typeof s==='number'?V(s,s,s):V(...s));
// Catmull-Rom through rows of numbers: the tool behind every animal and hull
const row=(T,u)=>{const n=T.length-1,k=clamp(u)*n,i=min(n-1,floor(k)),f=k-i,a=T[max(0,i-1)],b=T[i],c=T[i+1],d=T[min(n,i+2)];return b.map((_,j)=>.5*(2*b[j]+(c[j]-a[j])*f+(2*a[j]-5*b[j]+4*c[j]-d[j])*f*f+(3*b[j]-a[j]-3*c[j]+d[j])*f*f*f))};
// loft: rows of [z, y, half width, height above, height below]
const loft=(g,T,nu,nv,aux,sq=1)=>g.grid(nu,nv,(u,v)=>{const [z,y,w,a,b]=row(T,u),t=v*TAU,c=cos(t),s=sin(t),k=x=>Math.sign(x)*Math.pow(abs(x),sq);return V(max(w,0)*k(c),y+(s>0?max(a,0):max(b,0))*k(s),z)},aux,T[0][0]<T[T.length-1][0]?-1:1);
const quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2)),qcam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);quad.frustumCulled=false;
const pass=(m,rt,clear=false)=>{quad.material=m;R.setRenderTarget(rt);if(clear)R.clear();R.render(quad,qcam)};
const FS=(f,un={},o={})=>new THREE.ShaderMaterial({vertexShader:'varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:SSF+'varying vec2 vU;\n'+f,uniforms:un,depthTest:false,depthWrite:false,...o});
const RT=(w,h,o={})=>new THREE.WebGLRenderTarget(w,h,{type:THREE.HalfFloatType,depthBuffer:false,...o});
const LOGO=[[302,442.5,298,441.5,292.5,435,292.5,431,283,413.5,284,433.5,280.5,433,276.5,424,270.5,417,252.5,370,242.5,349,240.5,339,235,328.5,175.5,413,163,427.5,159,428.5,157.5,412,159.5,398,143,415.5,139.5,415,139.5,406,142.5,400,149.5,366,153.5,358,155.5,347,157.5,344,165.5,315,116,310.5,91,304.5,77,303.5,51.5,298,52,295.5,92,273.5,119,263.5,138,253.5,169.5,241,147.5,201,130.5,158,119.5,139,119.5,135,124,134.5,130,137.5,127.5,127,130,123.5,132,123.5,143,131.5,147,132.5,153,137.5,170,146.5,195,166.5,220.5,113,235.5,87,240.5,74,243,72.5,245.5,74,246.5,83,248,84.5,256,68.5,258.5,70,263.5,90,264.5,102,270.5,129,270.5,138,273.5,152,273.5,169,275,171.5,304,154.5,321,148.5,340,138.5,353,134.5,364,128.5,366,128.5,366.5,131,363.5,133,362,136.5,373,131.5,378.5,132,344.5,177,322.5,202,304.5,226,299.5,235,323,252.5,338,261.5,358,277.5,389,303.5,418.5,332,418,333.5,415,333.5,395,328.5,406.5,339,406,340.5,402,340.5,373,332.5,349,323.5,341,322.5,332,318.5,303,314.5,304.5,408,302.5,429,303.5,439],[298,432.5,285.5,399,282.5,395,280.5,387,264.5,355,262.5,346,252.5,320,247,310.5,245,309.5,242.5,311,222.5,338,201.5,362,164,415.5,164.5,404,167.5,389,166.5,388,174.5,357,186.5,297,183,295.5,172,297.5,161,296.5,151,298.5,145,298.5,140,296.5,96,297.5,72.5,294,92,282.5,115,273.5,142,258.5,161,251.5,183,238.5,186,240.5,188.5,240,188.5,237,185.5,234,155.5,168,133.5,130,156,142.5,209,183.5,211.5,181,212.5,174,217.5,162,256,78.5,261.5,101,260.5,102,262.5,106,261.5,108,265.5,130,267.5,157,269.5,161,273,186.5,278,185.5,282,181.5,294,174.5,319,163.5,366,138.5,367.5,139,303.5,221,298.5,230,296.5,231,295.5,235,307,246.5,311,247.5,344,271.5,405.5,326,399,326.5,395,324.5,374,321.5,334,310.5,323,309.5,309,305.5,298,306.5,297.5,354,299.5,372,299.5,424],[227,253.5,226,252.5,225,252.5,222.5,250,222.5,249,221.5,248,221.5,246,220.5,245,220.5,233,221.5,232,221.5,220,222.5,219,222.5,216,226,210.5,230,210.5,232.5,214,232.5,217,233.5,218,233.5,235,232.5,236,232.5,242,231.5,243,231.5,246,230.5,247,230.5,249,229.5,250,229.5,251],[254,253.5,252.5,252,252.5,251,250.5,248,250.5,244,249.5,243,249.5,239,250.5,238,250.5,225,251.5,224,251.5,218,252.5,217,252.5,215,253.5,214,253.5,213,255,211.5,259,211.5,260.5,213,260.5,214,261.5,215,261.5,217,262.5,218,262.5,243,261.5,244,261.5,246,260.5,247,259.5,250,258,251.5,257,251.5]];
/* ===== 2. SKY: painted live, stroke by stroke. Clouds and lightning live in the same dome map ===== */
await step('Sewing the star');
// Dome map: straight up is the middle of the picture, the horizon is near its edge. No seams, no stretched poles.
const DOME=SSF+`
uniform sampler2D uPaint,uC0,uC1,uStarTex;uniform float uCk;uniform vec3 uL,uStar;uniform vec2 uFlash;
vec2 duv(vec3 d){float l=length(d.xz);return .5+.5*acos(clamp(d.y,-1.,1.))/1.75*d.xz/max(l,1e-4);}
vec3 sky(vec3 d,float detail){d.y=max(d.y,-.12);d=normalize(d);vec2 q=duv(d);float e=.7/3072.;vec4 p=texture2D(uPaint,q);
 vec2 g=vec2(texture2D(uPaint,q+vec2(e,0)).g-p.g,texture2D(uPaint,q+vec2(0,e)).g-p.g)*detail;
 float el=asin(clamp(d.y,0.,1.)),m=max(dot(d,uL),0.),near=pow(m,9.);
 vec3 lo=vec3(.056,.014,.135),hi=vec3(.0022,.0010,.0055),c=mix(lo,hi,sst(-.02,.78,el+(p.r-.5)*.22*p.a));      // dark purple up to black
 c*=mix(.55,.35+1.35*p.r,p.a);c+=vec3(.05,.005,.045)*(p.b-.5)*p.a*(1.-sst(0.,.8,el));
 c+=vec3(.17,.09,.33)*near*(.2+.8*p.r)*.34+vec3(.5,.42,.72)*pow(m,60.)*.17;                                       // paint catching the star
 vec2 l2=normalize(duv(uL)-q+1e-5);c*=1.+clamp(dot(g,-l2)*6.,-.45,.9)*(.6+near);c+=vec3(.10,.08,.16)*pow(clamp(dot(g,-l2)*4.,0.,1.),3.)*(.15+near);
 vec2 w=q+g*.004;vec4 k=mix(texture2D(uC0,w),texture2D(uC1,w),uCk);float a=k.g;
 vec3 cl=vec3(.52,.44,.80)*k.r*(.17+.55*pow(m,8.))+vec3(.014,.006,.032);cl+=vec3(.55,.48,1.)*(k.b*uFlash.x+k.a*uFlash.y)*2.2;
 c=mix(c*(1.+(uFlash.x+uFlash.y)*.35),cl*mix(1.,.75+.5*p.r,p.a),a);return max(c,0.);}
`;
const PN=LITE?1536:3072,paint=new THREE.WebGLRenderTarget(PN,PN,{depthBuffer:false,generateMipmaps:false});U.uPaint.value=paint.texture;
const starUV=(()=>{const a=Math.acos(L.y)/1.75,l=hypot(L.x,L.z);return [a*L.x/l,a*L.z/l]})();
const NB=110,brush=[],BW=.027,bp=new Float32Array(NB*12),ba=new Float32Array(NB*16),bi=[];
for(let i=0;i<NB;i++)bi.push(i*4,i*4+1,i*4+2,i*4+2,i*4+1,i*4+3);
const bg=new THREE.BufferGeometry();bg.setAttribute('position',new THREE.BufferAttribute(bp,3));bg.setAttribute('b',new THREE.BufferAttribute(ba,4));bg.setIndex(bi);
const bscene=new THREE.Scene();bscene.add(Object.assign(new THREE.Mesh(bg,new THREE.ShaderMaterial({vertexShader:'attribute vec4 b;varying vec4 vB;void main(){vB=b;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:'varying vec4 vB;'+NOISE+`void main(){float s=floor(vB.w),tone=fract(vB.w),u=vB.x,v=vB.y,L=vB.z;       // one brush: 30 bristles, a loaded start, a dry end
   float br=n2(vec2(v*9.+s*7.3,u*9.+s))*.6+n2(vec2(v*24.+s*3.1,u*14.))*.4,edge=1.-sst(.74+.24*br,1.,abs(v)),dry=sst(.55,1.,u/L);
   float a=edge*sst(0.,.006,u-.027*(1.-sqrt(max(0.,1.-v*v)))-br*.010)*(1.-sst(.1,.5,dry*1.25-br));if(a<.02)discard;
   gl_FragColor=vec4(clamp(tone+(br-.5)*.24,0.,1.),br*(1.-.35*v*v)*(.55+.45*sst(1.,.7,abs(v)))+.18*sst(.7,.95,abs(v)),h21(vec2(s,3.)),a);}`,transparent:true,depthTest:false,depthWrite:false,side:THREE.DoubleSide,
  blending:THREE.CustomBlending,blendSrc:THREE.SrcAlphaFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendSrcAlpha:THREE.OneFactor,blendDstAlpha:THREE.OneMinusSrcAlphaFactor})),{frustumCulled:false}));
let strokeN=0;
const flow=(x,y,t)=>{const dx=x-starUV[0],dy=y-starUV[1],r=hypot(dx,dy),n=fb(x*2.1+t*.01+5,y*2.1+3,3)*TAU*1.6,k=exp(-r*r*5.5);          // strokes swirl round the star, then drift off in long waves
  let ax=-dy/(r+.02),ay=dx/(r+.02);const bx=cos(n),by=sin(n);ax=ax*k*2.4+bx*(1-k)-y*.5*(1-k);ay=ay*k*2.4+by*(1-k)+x*.5*(1-k);const e=ss(.62,.86,hypot(x,y))*3*(1-k);ax-=y*e;ay+=x*e;const l=hypot(ax,ay)+1e-6;return [ax/l,ay/l]};
function dip(b,t){strokeN++;const r=sqrt(fract(strokeN*.754877666+.31))*1.02,a=fract(strokeN*.569840291)*TAU;b.x=r*cos(a);b.y=r*sin(a);b.u=0;b.len=.15+rnd(.05);b.v=.13+rnd(.05);b.s=floor(rnd(1,900));
  const near=exp(-((b.x-starUV[0])**2+(b.y-starUV[1])**2)*7);b.tone=clamp(.04+rnd(.78)+near*.2,.02,.97);const f=flow(b.x,b.y,t);b.L=[b.x-f[1]*BW,b.y+f[0]*BW];b.R=[b.x+f[1]*BW,b.y-f[0]*BW];b.f=f;return b}
for(let i=0;i<NB;i++){const b=dip({},0);b.wait=rnd(1.2);brush.push(b)}
function paintSky(t,dt,speed=1){dt=min(dt,.05)*speed;
  brush.forEach((b,i)=>{const d=b.wait>0?(b.wait-=dt,0):b.v*dt,u0=b.u,o=i*12,q=i*16;const f=flow(b.x,b.y,t);b.f[0]+=(f[0]-b.f[0])*.25;b.f[1]+=(f[1]-b.f[1])*.25;b.x+=b.f[0]*d;b.y+=b.f[1]*d;b.u+=d;
    const L1=d?[b.x-b.f[1]*BW,b.y+b.f[0]*BW]:b.L,R1=d?[b.x+b.f[1]*BW,b.y-b.f[0]*BW]:b.R;bp.set([...b.L,0,...b.R,0,...L1,0,...R1,0],o);const w=b.s+b.tone;ba.set([u0,-1,b.len,w,u0,1,b.len,w,b.u,-1,b.len,w,b.u,1,b.len,w],q);b.L=L1;b.R=R1;
    if(b.u>b.len){dip(b,t);b.wait=rnd(.25)}});
  bg.attributes.position.needsUpdate=bg.attributes.b.needsUpdate=true;const ac=R.autoClear;R.autoClear=false;R.setRenderTarget(paint);R.render(bscene,qcam);R.autoClear=ac}

// Clouds: ray-marched through real density toward the star, a few tiles a frame, then cross-faded so they drift without a jump.
const CN=LITE?512:896,TI=6,cloudRT=[0,1,2].map(()=>RT(CN,CN));let cw=2,ct=0,c0=0,c1=1;
const cloudM=FS(NOISE+`uniform vec3 uL;uniform float uCT;
 float den(vec3 p){vec2 w=p.xz+vec2(uCT*.045,uCT*.012);float h=(p.y-1.)/1.25,c=fb2(w*.33+3.),b=sst(.40,.72,c+.10*sin(w.x*.5));float s=fb3(vec3(w.x,p.y-uCT*.01,w.y)*1.75);
  float f=b*(1.-sst(.12+.85*b,.35+.9*b,h))*sst(-.02,.10,h);return clamp(f*1.75-(1.-s)*1.18,0.,1.)*2.6;}
 void main(){vec2 q=(vU-.5)*2.;float r=length(q);if(r>1.){gl_FragColor=vec4(0);return;}float th=r*1.75;vec3 d=vec3(sin(th)*q.x/max(r,1e-4),cos(th),sin(th)*q.y/max(r,1e-4));if(d.y<.012){d.y=.012;d=normalize(d);}
  float t0=1./d.y,t1=min(2.25/d.y,t0+9.),dt=(t1-t0)/30.,T=1.,lum=0.,fa=0.,fb=0.,t=t0+dt*h21(gl_FragCoord.xy);vec3 A=normalize(vec3(.75,.24,-.62))*6.,B=normalize(vec3(-.80,.20,-.35))*6.5;float mu=dot(d,uL),ph=mix(.5,1.,pow(max(mu,0.),4.));
  for(int i=0;i<30;i++){vec3 p=d*t;float n=den(p);if(n>.004){float s=0.;for(int j=1;j<=4;j++)s+=den(p+uL*float(j*j)*.075)*(.10+.07*float(j));float li=exp(-s*1.9)*.85+.15*exp(-s*.4);li*=1.-.75*exp(-n*3.);float k=T*(1.-exp(-n*dt*2.1));lum+=k*li*ph*1.9;
    fa+=k*exp(-length(p-A)*.95);fb+=k*exp(-length(p-B)*.95);T*=exp(-n*dt*2.1);if(T<.02)break;}t+=dt;}
  float far=exp(-max(t0-6.,0.)*.035)*sst(1.,.93,r);gl_FragColor=vec4(lum*far,(1.-T)*far,fa*2.2,fb*2.2);}`,{uL:U.uL,uCT:{value:0}});
function cloudTile(){const s=CN/TI,x=ct%TI,y=floor(ct/TI),r=cloudRT[cw];r.scissorTest=true;r.scissor.set(floor(x*s),floor(y*s),Math.ceil(s)+1,Math.ceil(s)+1);pass(cloudM,r);
  if(++ct>=TI*TI){ct=0;r.scissorTest=false;[c0,c1,cw]=[c1,cw,c0];cloudM.uniforms.uCT.value+=TI*TI/60}
  U.uC0.value=cloudRT[c0].texture;U.uC1.value=cloudRT[c1].texture;U.uCk.value=ct/(TI*TI)}

const skyM=new THREE.ShaderMaterial({uniforms:U,vertexShader:'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position.z=gl_Position.w*.99999;}',
  fragmentShader:DOME+'varying vec3 vD;uniform float uT,uAir;void main(){vec3 d=normalize(vD);float lo=sst(-.02,-.30,d.y);if(d.y<-.03)d.y=-.06-d.y;gl_FragColor=vec4(sky(normalize(d),1.)*mix(1.,.22,lo)*uAir,uAir);}',side:THREE.DoubleSide,depthWrite:false,blending:THREE.NoBlending});
const dome=new THREE.Mesh(new THREE.SphereGeometry(50,48,32),skyM);dome.frustumCulled=false;dome.renderOrder=-10;scene.add(dome);

/* the star moon: the user's own logo, traced point for point, sewn from separate plied yarn stitches */
const star=new THREE.Group();star.position.copy(STAR);star.lookAt(0,1.5,3);scene.add(star);
const SW=11.5,PX=SW/367,ring=r=>{const o=[];for(let i=0;i<r.length;i+=2)o.push([(r[i]-235)*PX,(256-r[i+1])*PX]);return o};
const [sil,face,eyeA,eyeB]=LOGO.map(ring);
const inside=(P,x,y)=>{let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const [a,b]=P[i],[d,e]=P[j];if((b>y)!==(e>y)&&x<(d-a)*(y-b)/(e-b)+a)c=!c}return c};
const edge=(P,x,y)=>{let m=9;for(let i=0,j=P.length-1;i<P.length;j=i++){const [a,b]=P[j],[c,d]=P[i],u=c-a,v=d-b,k=clamp(((x-a)*u+(y-b)*v)/(u*u+v*v+1e-9));m=min(m,hypot(x-a-u*k,y-b-v*k))}return m};
CURVED=0;{ // one stitch: two plies twisted together, both ends pulled down through the cloth, with loose fuzz
  const yarn=(turns,rad,ply,fuzz)=>{const g=new G();for(const k of [0,1]){const c=[];for(let i=0;i<=14;i++){const u=i/14,a=u*TAU*turns+k*PI;c.push(V(cos(a)*rad*.52,u-.5,sin(a)*rad*.52+rad*(1-Math.pow(abs(u*2-1),5)*1.9)))}g.tube(c,ply,10,6,(u,v)=>[u,v,k,0],V(0,0,1))}
    for(let i=0;i<fuzz;i++){const y=rnd(-.42,.42),a=rnd(TAU),r=rad*1.0,l=rad*rnd(.8,1.9),p=V(cos(a)*r,y,sin(a)*r+rad),q=p.clone().add(V(cos(a)*l,rnd(-.12,.12),sin(a)*l*.8+.02));g.tube([p,p.clone().lerp(q,.6).add(V(0,rnd(-.03,.03),0)),q],rad*.035,2,3,()=>[.5,.5,0,1])}return g.done()};
  const ST=[],eye=[],bk=[],wd=.135,tips=[];let cx=0,cy=0;const ctr=[0,.55];
  // the seven tips, found from the outline itself
  const ang=face.map(([x,y])=>[atan2(y-ctr[1],x-ctr[0]),hypot(x-ctr[0],y-ctr[1])]);for(let k=0;k<7;k++){let b=null;for(const a of ang)if((!b||a[1]>b[1])&&tips.every(t=>abs(atan2(sin(a[0]-t[0]),cos(a[0]-t[0])))>.5))b=a;tips.push(b)}
  const arm=(x,y)=>{const a=atan2(y-ctr[1],x-ctr[0]);let m=9,r=0;tips.forEach((t,i)=>{const d=abs(atan2(sin(a-t[0]),cos(a-t[0])));if(d<m){m=d;r=i}});return r};
  const sew=(poly,out,w,len,z,test,dir)=>{for(let k=0;k<7;k++){const a=dir??tips[k][0],ux=cos(a),uy=sin(a);for(let i=-60;i<=60;i++)for(let j=-3;j<30;j++){const s=(j+(i%2?.5:0)+rnd(-.06,.06))*len*.86-(dir!==undefined?8:0),q=i*w*.86,x=ctr[0]+ux*s-uy*q,y=ctr[1]+uy*s+ux*q;if(!inside(poly,x,y)||edge(poly,x,y)<w*.42||!test(x,y,k))continue;
      const e=min(1,edge(poly,x+ux*len*.5,y+uy*len*.5)>.02&&inside(poly,x+ux*len*.5,y+uy*len*.5)?1:.62);out.push([x,y,z,a-PI/2+rnd(-.05,.05),w,len*e])}if(dir!==undefined)break}};
  sew(face,ST,wd,.62,0,(x,y,k)=>arm(x,y)===k&&!inside(eyeA,x,y)&&!inside(eyeB,x,y));
  for(const E of [eyeA,eyeB])for(let y=-3;y<4;y+=.052){let a=9,b=-9;for(let x=-2;x<2;x+=.02)if(inside(E,x,y)){a=min(a,x);b=max(b,x)}if(b>a)eye.push([(a+b)/2,y,.19,PI/2+rnd(-.03,.03),.075,b-a+.01])}
  sew(sil,bk,.17,.7,-.62,(x,y)=>[.4,-.4].every(k=>inside(sil,x+cos(2.2)*k,y+sin(2.2)*k)),2.2);
  const lay=(L,w0,m)=>{const g=yarn(2.6,.5,.40,6),n=mesh(g,m,star,{n:L.length,cast:false});L.forEach(([x,y,z,a,w,l],i)=>{const f=rnd()<.5?-1:1;n.setMatrixAt(i,mtx(V(x,y,z),[0,0,a],[w*f,l*f,w]));n.setColorAt(i,new THREE.Color().setScalar(rnd(.82,1.1)))});n.frustumCulled=false;return n};
  const glow=M(`float f=abs(sin(vA.x*34.+vA.y*6.283));vec3 k=col*col,n=normalize(vNormal);float t=clamp(dot(n,normalize(vec3(-.45,.6,.66))),0.,1.),e=sst(0.,.14,vA.x)*sst(1.,.86,vA.x);em=vec3(1.,.95,.97)*k*(.16+1.15*t*t)*(.62+.38*f)*(.45+.55*e)*1.9;col*=.05;`,{roughness:1});
  const black=M(`float f=abs(sin(vA.x*40.+vA.y*6.283));col*=vec3(.012,.010,.016);em=vec3(.030,.022,.052)*(.4+.6*f)*(.4+pow(1.-abs(normalize(vNormal).z),2.));`,{roughness:1,specularIntensity:.2});
  lay(ST,wd,glow);lay(eye,.075,black);lay(bk,.17,black);
  // thick black cord round the edge, three plies
  const cord=(P,rad,z)=>{const g=new G(),c=P.map(([x,y])=>V(x,y,z)),cv=new THREE.CatmullRomCurve3(c,true,'catmullrom',.1),N=900,l=cv.getLength();for(const k of [0,1,2]){const q=[];for(let i=0;i<=N;i++){const u=i/N,p=cv.getPointAt(u%1),t=cv.getTangentAt(u%1),a=u*l*7+k*TAU/3,nx=V(-t.y,t.x,0);q.push(p.addScaledVector(nx,cos(a)*rad*.55).add(V(0,0,sin(a)*rad*.55)))}g.tube(q,rad*.6,N/4,6,(u,v)=>[u*l*2,v,k,0],V(0,0,1))}return mesh(g.done(),black,star,{cast:false})};
  cord(face,.075,.06);cord(sil,.10,-.55);
  const under=(P,z,m)=>{const s=new THREE.Shape(P.map(p=>new THREE.Vector2(...p))),g=new THREE.ShapeGeometry(s);g.setAttribute('aux',new THREE.BufferAttribute(new Float32Array(g.attributes.position.count*4),4));const e=mesh(g,m,star,{cast:false});e.position.z=z;return e};
  under(face,-.05,M('em=vec3(.62,.58,.66);col*=0.;'));const ink=new THREE.MeshBasicMaterial({color:0x020104,side:THREE.DoubleSide});under(sil,-.7,ink);under(eyeA,.185,ink);under(eyeB,.185,ink);
}
CURVED=1;// what the sea mirrors: the star itself, eyes and all
const starRT=RT(512,512,{generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter});U.uStarTex.value=starRT.texture;
const STARX=`vec4 starHit(vec3 o,vec3 d){vec3 n=normalize(vec3(0,1.5,3)-uStar);float t=dot(uStar-o,n)/dot(d,n);if(t<0.)return vec4(0);vec3 p=o+d*t-uStar,x=normalize(cross(vec3(0,1,0),n)),y=cross(n,x);vec2 q=vec2(dot(p,x),dot(p,y))/13.+.5;if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)return vec4(0);return texture2D(uStarTex,q);}`;
function starPicture(){const c=new THREE.OrthographicCamera(-6.5,6.5,6.5,-6.5,.1,20);c.position.copy(star.localToWorld(V(0,0,8)));c.quaternion.copy(star.quaternion);dome.visible=false;const v=scene.children.filter(o=>o!==star&&o.visible&&!o.isLight);v.forEach(o=>o.visible=false);R.setRenderTarget(starRT);R.clear();R.render(scene,c);v.forEach(o=>o.visible=true);dome.visible=true;R.setRenderTarget(null)}
// moonlight bouncing off the sky: the only fill there is
function bakeEnv(){const s=new THREE.Scene();s.add(new THREE.Mesh(dome.geometry,skyM));const g=new THREE.PMREMGenerator(R);scene.environment=g.fromScene(s,0,.1,100).texture;scene.environmentIntensity=1.9;g.dispose()}
/* ===== 3. SEA: wind waves plus three surf waves that wrap round the island for ever ===== */
await step('Filling the sea');
// The ground under it all. Baked once to a small texture so the water knows its own depth.
const land=(x,z)=>{const a=atan2(z,x),r=hypot(x,z),R0=6.1+.75*sin(a*2+.6)+.45*sin(a*3+2.1)+.7*(n2(x*.35+9,z*.35)-.5),k=r/R0;
  let h=k<1?1.05*(1-k*k)+.02:-.62*(r-R0)*.42-.05*(r-R0)*(r-R0)*.35;h=max(h,-5);
  const hill=exp(-(((x+2.1)**2+(z+1.2)**2)/4.4));h+=hill*(.62+.45*fb(x*.8+3,z*.8,3))+(k<1.25?(fb(x*.9,z*.9+7,3)-.47)*.35*ss(1.25,.7,k):0);return h};
const LN=192,LS=16,landTex=(()=>{const d=new Uint16Array(LN*LN);for(let j=0;j<LN;j++)for(let i=0;i<LN;i++)d[j*LN+i]=THREE.DataUtils.toHalfFloat(land((i/(LN-1)-.5)*2*LS,(j/(LN-1)-.5)*2*LS));const t=new THREE.DataTexture(d,LN,LN,THREE.RedFormat,THREE.HalfFloatType);t.minFilter=t.magFilter=THREE.LinearFilter;t.unpackAlignment=1;t.needsUpdate=true;return t})();
U.uLand={value:landTex};
const OM=TAU/18,ARMS=3,SKEW=.088,GW=[[.96,.28,9,.085],[.55,.83,6.1,.055],[.99,-.12,4.3,.05],[.2,.98,2.9,.022],[.86,-.5,1.9,.016]].map(([x,z,l,a])=>{const n=hypot(x,z),k=TAU/l;return [x/n,z/n,k,a,sqrt(9.81*k)]});
// cross-section of a breaking wave: from the trough in front, up the hollow face, over the lip and down the back
const BX=[2.4,1.60,.72,.10,-.06,.36,1.16,.74,-.12,-1.4,-3.1,-5],BY=[0,-.09,-.03,.27,.72,1.03,.80,1.13,1.12,.70,.21,0],HY=[0,-.07,.02,.30,.78,1,.86,.62,.38,.18,.06,0];
const peak=r=>1.72*ss(6.4,10.2,r)*(1-ss(12.2,19.5,r))+.10*ss(6,8,r)*(1-ss(19,26,r)),curl=r=>ss(8.5,11,r)*(1-ss(12.1,14.3,r));
const cr1=(P,q)=>{const i=min(10,floor(q)),f=q-i,a=P[max(0,i-1)],b=P[i],c=P[i+1],d=P[min(11,i+2)];return .5*(2*b+(c-a)*f+(2*a-5*b+4*c-d)*f*f+(3*b-a-3*c+d)*f*f*f)};
// the outer sea: slow, steep hills of water to jump from. They start 24 m out and leave the whale some room.
const swell=(x,z,t)=>{const r=hypot(x,z);if(r<24)return 0;const e=ss(24,42,r)*ss(9,20,hypot(x+9.5,z+23))*(1-ss(150,200,r)),a=.5+.5*sin(.30*(.8*x+.6*z)-.75*t),b=.5+.5*sin(.21*(-.55*x+.835*z)+.35*t+1.3),c=.5+.5*sin(.36*(.25*x-.97*z)-.8*t+2);return e*(4.5*a*a*(.35+.65*b)+2*c*c*(1-.5*a)-1.5)};
const wrap=a=>{const w=TAU/ARMS;return a-w*Math.round(a/w)};
// s = metres ahead of a crest. Returns the point of the water that started at (r,th).
function sea(r,th,t,o=V()){const x0=r*cos(th),z0=r*sin(th),tb=SKEW*r,cb=1/sqrt(1+tb*tb),s=wrap(th-OM*t-SKEW*(r-11))*r*cb,sh=ss(-.1,2.4,-land(x0,z0));let x=x0,z=z0,y=0;
  for(const [a,b,k,m,w] of GW){const f=k*(a*x0+b*z0)-w*t,c=m*(.25+.75*sh);y+=c*sin(f);x-=a*c*.7*cos(f);z-=b*c*.7*cos(f)}y+=swell(x0,z0,t);
  if(s<2.4&&s>-5){const q=(2.4-s)/7.4*11,A=peak(r),C=curl(r),d=(cr1(BX,q)-s)*C*(.55+.45*A/1.72);y+=A*mix(cr1(HY,q),cr1(BY,q),C);const nx=(-sin(th)-cos(th)*tb)*cb,nz=(cos(th)-sin(th)*tb)*cb;x+=nx*d;z+=nz*d}return o.set(x,y,z)}
const seaY=(x,z,t)=>sea(hypot(x,z),atan2(z,x),t,_s).y,_s=V();
const f1=a=>'float[12]('+a.map(x=>x.toFixed(3)).join()+')';
const SEA=`
uniform float uT;uniform sampler2D uLand;const float BX[12]=${f1(BX)};const float BY[12]=${f1(BY)};const float HY[12]=${f1(HY)};
float landH(vec2 p){return texture2D(uLand,p/${(LS*2).toFixed(1)}+.5).r;}
float peak(float r){return 1.72*sst(6.4,10.2,r)*(1.-sst(12.2,19.5,r))+.10*sst(6.,8.,r)*(1.-sst(19.,26.,r));}
float curl(float r){return sst(8.5,11.,r)*(1.-sst(12.1,14.3,r));}
float crv(float a,float b,float c,float d,float f){return .5*(2.*b+(c-a)*f+(2.*a-5.*b+4.*c-d)*f*f+(3.*b-a-3.*c+d)*f*f*f);}
float swell(vec2 p){float r=length(p);if(r<24.)return 0.;float e=sst(24.,42.,r)*sst(9.,20.,length(p+vec2(9.5,23.)))*(1.-sst(150.,200.,r)),a=.5+.5*sin(.30*(.8*p.x+.6*p.y)-.75*uT),b=.5+.5*sin(.21*(-.55*p.x+.835*p.y)+.35*uT+1.3),c=.5+.5*sin(.36*(.25*p.x-.97*p.y)-.8*uT+2.);return e*(4.5*a*a*(.35+.65*b)+2.*c*c*(1.-.5*a)-1.5);}
vec3 sea(float r,float th,out vec4 info){vec2 p=r*vec2(cos(th),sin(th)),P=p;float tb=${SKEW}*r,cb=1./sqrt(1.+tb*tb),w=${(TAU/ARMS).toFixed(6)},a=th-${OM.toFixed(6)}*uT-${SKEW}*(r-11.);a-=w*floor(a/w+.5);float s=a*r*cb,ld=landH(p),sh=sst(-.1,2.4,-ld),y=0.,f,c;
${GW.map(([a,b,k,m,w])=>`f=${k.toFixed(5)}*dot(p,vec2(${a.toFixed(4)},${b.toFixed(4)}))-${w.toFixed(5)}*uT;c=${m}*(.25+.75*sh);y+=c*sin(f);P-=vec2(${a.toFixed(4)},${b.toFixed(4)})*c*.7*cos(f);`).join('\n')}
 y+=swell(p);float A=peak(r),C=curl(r),q=-1.;
 if(s<2.4&&s>-5.){q=(2.4-s)/7.4*11.;int i=int(min(10.,floor(q)));float g=q-float(i);int i0=max(0,i-1),i3=min(11,i+2);
  float by=crv(BY[i0],BY[i],BY[i+1],BY[i3],g),hy=crv(HY[i0],HY[i],HY[i+1],HY[i3],g),bx=crv(BX[i0],BX[i],BX[i+1],BX[i3],g);
  float wh=(1.-sst(8.2,10.4,r))*sst(4.8,6.4,r);y+=A*mix(hy,by,C)+wh*A*.34*(fb2(p*2.3+vec2(uT*.9,-uT*.6))-.45)*sst(1.4,-.2,s)*sst(-3.5,-.8,s);P+=vec2(-sin(th)-cos(th)*tb,cos(th)-sin(th)*tb)*cb*(bx-s)*C*(.55+.45*A/1.72);}
 y=max(y,ld-.06);info=vec4(s,q,C,A);return vec3(P.x,y,P.y);}
`;
const seaM=new THREE.ShaderMaterial({lights:true,transparent:true,side:THREE.DoubleSide,uniforms:THREE.UniformsUtils.merge([THREE.UniformsLib.lights,{}]),
 vertexShader:`#include <common>
#include <shadowmap_pars_vertex>
varying vec3 vW,vN,vV;varying float vLt;varying vec4 vI;varying vec2 vB;attribute vec2 rt;uniform vec3 uL;`+NOISE+SEA+CURVE+`
void main(){vec4 i,j;float r=rt.x,th=rt.y+${OM.toFixed(6)}*uT+${SKEW}*(r-11.)*sst(26.,15.,r);vec3 p=sea(r,th,i),a=sea(r+.035,th,j),b=sea(r,th+.03/r,j);vec3 n=normalize(cross(b-p,a-p));vI=i;vB=r*vec2(cos(th),sin(th));vW=p;vN=n;
 vec3 objectNormal=vec3(0,1,0),transformedNormal=normalMatrix*vec3(0,1,0);vec4 worldPosition=vec4(p,1.);
#include <shadowmap_vertex>
 vec3 q=cv(p);vV=cu(cameraPosition-q,p);vLt=dot(cn(vec3(0,1,0),p),uL);gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);}`,
 fragmentShader:`#include <common>
#include <packing>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
uniform sampler2D uLand;float landH(vec2 p){return texture2D(uLand,p/${(LS*2).toFixed(1)}+.5).r;}
varying vec3 vW,vN,vV;varying float vLt;varying vec4 vI;varying vec2 vB;uniform float uT,uFar,uAir,uMirK;uniform sampler2D uMir;uniform mat4 uMirM;uniform vec4 uSplash[6];uniform vec4 uWake[20];uniform int uWk;`+NOISE+DOME+STARX+`
vec2 rip(vec2 p,float sc,vec2 dr){vec2 q=p*sc+dr,e=vec2(.09,0);float a=n2(q);return vec2(n2(q+e)-a,n2(q+e.yx)-a)/.09;}
void main(){
 vec3 Vv=normalize(vV);float dist=length(vV);vec3 N=normalize(vN);if(dot(N,Vv)<0.&&vI.z<.05)N=-N;if(!gl_FrontFacing&&vI.z>.05&&dot(N,Vv)<0.)N=-N;
 float gust=sst(.32,.78,n2(vB*.21-vec2(uT*1.15,uT*.28)*1.3)),px=dist*.0016;                                   // cat's-paws: wind roughens the water in moving patches
 vec2 g=rip(vB,1.7,vec2(-uT*.9,uT*.3))*.10+rip(vB.yx,3.9,vec2(uT*1.1,-uT*1.6))*.085*(.35+gust)*sst(.20,.03,px)+rip(vB,9.5,vec2(-uT*3.1,uT*1.2))*.075*(.2+1.1*gust)*sst(.09,.015,px)+rip(vB.yx,23.,vec2(uT*4.,uT*3.))*.05*(.15+gust)*sst(.035,.006,px);
 for(int i=0;i<6;i++){vec4 S=uSplash[i];float age=uT-S.z,d=length(vB-S.xy);if(age>0.&&age<5.){float f=d*7.-age*17.,e=exp(-abs(d-age*2.35)*1.7)*exp(-age*.8)*S.w;g+=(vB-S.xy)/max(d,.05)*cos(f)*e*.55;}}
 vec3 T1=normalize(cross(vec3(0,0,1),N)),T2=cross(N,T1);vec3 n=normalize(N-(T1*g.x+T2*g.y)*(1.-.4*vI.z));float nv=max(dot(n,Vv),.0);
 float depth=vW.y-landH(vW.xz);if(length(vW.xz)>15.8)depth=5.;
 // foam: the lip, the white water inside the break, the trail it leaves and the lace on the sand
 float s=vI.x,q=vI.y,A=vI.w,r=length(vB),C=vI.z;vec2 fp=vB+.25*vec2(n2(vB*2.+uT*.2),n2(vB.yx*2.-uT*.23));
 float lip=C*sst(4.9,5.9,q)*(1.-sst(6.6,8.6,q)),in_=1.-sst(9.3,11.2,r),wash=in_*sst(5.,6.3,r)*sst(1.7,.3,s)*sst(-3.6,-1.,s),trail=sst(-.5,-3.,s)*sst(-13.5,-3.5,s)*sst(5.2,7.,r)*(1.-sst(10.8,13.2,r));
 float shore=sst(.34,.0,depth+.10*sin(uT*.8+vB.x*.9)+.08*(n2(vB*1.3)-.5)),face=C*sst(1.2,3.,q)*(1.-sst(4.,5.2,q));
 float amt=clamp(lip*1.15+wash*1.1+trail*.62+shore*.72+face*.20+sst(.15,.35,A)*(1.-sst(.0,2.2,abs(q-5.4)))*.10,0.,1.25);
 float hill=sst(24.,38.,length(vB));amt=clamp(amt+hill*(.62*sst(2.1,3.9,vW.y)*sst(.30,.62,n2(vB*.33+uT*.12))+.20*sst(.0,2.2,vW.y)+.30*sst(.06,.24,1.-normalize(vN).y)*sst(.42,.7,n2(vec2(dot(vB,vec2(.6,-.8))*1.5,dot(vB,vec2(.8,.6))*.22-uT*.2)))),0.,1.25);
 if(uWk>0&&distance(vB,uWake[0].xy)<26.){float wk=0.;for(int i=0;i<19;i++){vec4 a=uWake[i],b=uWake[i+1];if(b.w<=0.||a.w<=0.)continue;vec2 e=b.xy-a.xy,f=vB-a.xy;float h=clamp(dot(f,e)/max(dot(e,e),1e-4),0.,1.),d=length(f-e*h),ag=(uT-mix(a.z,b.z,h))*.9,wd=.20+.42*ag;wk=max(wk,(sst(wd,wd*.35,d)*.75+.55*sst(.22,.0,abs(d-wd*1.5)))*exp(-ag*.75)*min(a.w,b.w));}amt=clamp(amt+wk,0.,1.25);}
 vec3 v1=vor(fp*2.9+vec2(0,uT*.12)),v2=vor(fp*8.3);float lace=1.-sst(.02,.34,v1.y-v1.x),fine=1.-sst(.02,.40,v2.y-v2.x),bub=fb2(fp*19.);
 float foam=sst(.98-amt*.95,1.30-amt*.62,lace*(.30+.5*bub)+fine*(.12+.42*bub)+bub*.38)*sst(.02,.22,amt);foam=max(foam,sst(.72,1.15,amt+.5*(bub-.5)));
 float sh=getShadowMask();vec3 Lc=vec3(.88,.84,1.);
 // reflection: the painted sky, the star itself, and everything standing on the island
 vec3 rd=reflect(-Vv,n);if(rd.y<.0)rd.y=-rd.y*.3;rd=normalize(rd);float F=.02+.98*pow(1.-nv,5.);
 vec3 re=sky(rd,.0);vec4 st=starHit(vW,rd);re=mix(re,st.rgb*2.2,st.a*sst(-.02,.05,rd.y));
 vec4 mp=uMirM*vec4(vW.x,min(vW.y,.35)*.5,vW.z,1.);vec2 mu=mp.xy/mp.w+(n.xz-N.xz*.45)*vec2(.55,.75)/(1.+dist*.05);vec4 mi=texture2D(uMir,clamp(mu,.002,.998));re=mix(re,mi.rgb,uMirK*mi.a*(1.-sst(24.,30.,length(vW.xz)))*sst(0.,.03,mu.y)*sst(1.,.97,mu.y));
 vec3 H=normalize(Vv+uL);float nh=max(dot(n,H),0.),a2=.0022+.004*gust,D=a2/(PI*pow(nh*nh*(a2-1.)+1.,2.));float glint=min(D*.055,14.)*max(dot(n,uL),0.)*sh;
 // light through the water: thin crests glow when the star is behind them
 float thin=sst(.15,1.5,vW.y)*(.35+.65*C),back=pow(max(dot(-Vv,uL),0.),2.)*.8+.22,wrapd=.5+.5*dot(n,uL);
 vec3 body=vec3(.007,.026,.050)+vec3(.006,.036,.050)*(.5+.5*N.y)*(.4+.6*thin)+vec3(.010,.075,.095)*thin*back*(.45+.55*sh)*2.2+vec3(.004,.030,.036)*wrapd*exp(-max(depth,0.)*.55)*sh;
 re*=1.25;body*=mix(1.,.55+.42*clamp(vW.y+.9,0.,4.),hill);body+=hill*vec3(.004,.050,.060)*sst(.4,3.6,vW.y)*(.5+.5*sh);float cave=C*sst(2.4,4.6,q)*(1.-sst(5.2,6.2,q));body*=1.-.55*cave;re*=1.-.6*cave;
 body+=vec3(.16,.13,.32)*(uFlash.x+uFlash.y)*(.10+.3*thin);
 vec3 c=mix(body,re,F)+Lc*glint*(1.-foam);
 float fl=.10+.95*max(dot(normalize(N+vec3(g.x,0,g.y)*.8),uL),0.)*sh+.25*back*thin;vec3 fc=vec3(.80,.80,.95)*fl*(.55+.6*bub)+vec3(.05,.05,.12)*(uFlash.x+uFlash.y);c=mix(c,fc,foam*.93);
 float al=clamp(1.-exp(-max(depth,0.)*1.55/max(nv,.35)),0.,1.);al=max(max(al,F),foam*.93);al=max(al,sst(.1,.4,vW.y)*.96)*sst(-.03,.035,depth);al=clamp(al+glint*.3,0.,1.);
 vec3 fr=normalize(vec3(-Vv.x,abs(Vv.y)+.01,-Vv.z));c=mix(c,sky(fr,0.)*.92,sst(38.,110.,dist)*.9*uAir);if(uFar>0.){float lt=sst(-.75,.85,vLt);vec3 b=mix(vec3(.006,.022,.12),vec3(.03,.24,.95),lt)*(.55+.45*nv)*(.75+.5*n2(vB*.35+uT*.05));c=mix(c,mix(b,vec3(.75,.9,1.)*(.15+.9*lt),foam*.8)+vec3(.12,.35,1.)*pow(1.-nv,3.)*.5*(.3+.7*lt),uFar*.94);al=max(al,uFar*sst(.2,.8,depth));}gl_FragColor=vec4(clamp(c,0.,30.),al);}`});
Object.assign(seaM.uniforms,U,{uMir:{value:null},uMirM:{value:new THREE.Matrix4()},uWk:{value:0},uWake:{value:[...Array(20)].map(()=>new THREE.Vector4(0,0,-99,0))},uSplash:{value:[0,1,2,3,4,5].map(()=>new THREE.Vector4(0,0,-99,0))}});
{ // a round grid: fine across the surf waves, coarse towards the horizon
  const Q=LITE?.55:.82,n0=floor(330*Q),ni=Math.ceil(n0*.72),nr=ni+floor((n0-ni)*2.3),na=floor(420*Q)*ARMS,p=[],ix=[],per=na/ARMS;
  const rs=[];for(let i=0;i<=nr;i++){const u=i<ni?i/n0:.72+.28*(i-ni)/(nr-ni);rs.push(u<.72?mix(3.6,17,u/.72):17+Math.pow((u-.72)/.28,2.6)*150+(u-.72)*40)}
  const as=[];for(let k=0;k<ARMS;k++)for(let j=0;j<per;j++){const u=j/per-.5,w=u*2;as.push(k*TAU/ARMS+(u*.42+.58*w*w*w*.5)*TAU/ARMS)}
  for(const r of rs)for(const a of as)p.push(r,a);
  for(let i=0;i<nr;i++)for(let j=0;j<na;j++){const a=i*na+j,b=i*na+(j+1)%na,c=a+na,d=b+na;ix.push(a,b,c,b,d,c)}
  const g=new THREE.BufferGeometry();g.setAttribute('rt',new THREE.Float32BufferAttribute(p,2));g.setAttribute('position',new THREE.Float32BufferAttribute(new Float32Array(p.length/2*3),3));g.setAttribute('normal',new THREE.Float32BufferAttribute(new Float32Array(p.length/2*3),3));g.setIndex(ix);
  var water=new THREE.Mesh(g,seaM);water.frustumCulled=false;water.receiveShadow=true;water.renderOrder=5;scene.add(water);
}
let spI=0;const splash=(x,z,t,p=1)=>{seaM.uniforms.uSplash.value[spI++%6].set(x,z,t,p)};
// mirror pass: the scene seen from under the sea, clipped at the waterline
const mirRT=RT(LITE?480:960,LITE?270:540,{depthBuffer:true}),mcam=new THREE.PerspectiveCamera();seaM.uniforms.uMir.value=mirRT.texture;
function mirror(){const p=cam.position,d=cam.getWorldDirection(V());mcam.position.set(p.x,-p.y,p.z);mcam.up.set(0,1,0);const u=V(0,1,0).applyQuaternion(cam.quaternion);mcam.up.set(u.x,-u.y,u.z).multiplyScalar(-1);
  mcam.up.set(-u.x,u.y,-u.z);mcam.lookAt(p.x+d.x,-p.y-d.y,p.z+d.z);mcam.updateMatrixWorld();mcam.projectionMatrix.copy(cam.projectionMatrix);
  const pl=new THREE.Plane(V(0,1,0),.04).applyMatrix4(mcam.matrixWorldInverse),c=new THREE.Vector4(pl.normal.x,pl.normal.y,pl.normal.z,pl.constant),m=mcam.projectionMatrix,e=m.elements;
  const q=new THREE.Vector4((Math.sign(c.x)+e[8])/e[0],(Math.sign(c.y)+e[9])/e[5],-1,(1+e[10])/e[14]);c.multiplyScalar(2/c.dot(q));e[2]=c.x;e[6]=c.y;e[10]=c.z+1;e[14]=c.w;m.elements=e;
  seaM.uniforms.uMirM.value.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(cam.projectionMatrix.clone().copy(cam.projectionMatrix)).multiply(mcam.matrixWorldInverse);
  const au=R.shadowMap.autoUpdate;R.shadowMap.autoUpdate=false;water.visible=dome.visible=star.visible=false;R.setRenderTarget(mirRT);R.clear();R.render(scene,mcam);water.visible=dome.visible=star.visible=true;R.shadowMap.autoUpdate=au;R.setRenderTarget(null)}
/* ===== 4. ISLAND: sand, rock, shells and wind-blown plants ===== */
await step('Planting the palms');
{ const g=new G();g.grid(170,260,(u,v)=>{const r=pow1(u)*13.5+.01,a=v*TAU,x=r*cos(a),z=r*sin(a);return V(x,land(x,z),z)},(u,v,p)=>[p.x,p.z,p.y,0],-1);
  mesh(g.done(),M(`vec2 p=vA.xy;float y=vA.z,wet=1.-sst(.06,.30,y+.07*n2(p*1.7)+.05*sin(uT*.8+p.x*.9)),n=fb2(p*1.3),gr=n2(p*260.),g2=n2(p*90.);
   float d=fb2(p*.7+4.),wv=p.x*8.5+p.y*3.2+n2(p*1.6)*5.+n2(p*5.)*1.1,rp=.5+.5*sin(wv*1.6);rp=rp*rp*(1.-wet)*sst(.25,.6,d)*sst(1.5,.8,y);
   col=mix(vec3(.50,.41,.345),vec3(.68,.57,.47),n)*(.80+.30*gr)*(.86+.2*g2);col=mix(col,vec3(.25,.195,.17)*(.8+.3*gr),wet);ro=mix(.95,.16+.25*gr,wet);
   float dirt=sst(.95,1.35,y+.35*(n-.5));col=mix(col,vec3(.10,.09,.06)*(.6+.8*g2),dirt);
   float fd=1.-sst(.002,.012,fwidth(p.x)+fwidth(p.y));hh=rp*.012+(gr*.0007+g2*.0013)*fd*(1.-wet*.7)+n2(p*17.)*.008*(1.-wet);
   em+=vec3(.55,.5,.7)*step(.9965,h21(floor(p*420.)))*fd*(1.-wet)*.25*max(dot(normalize(vNormal),normalize(vViewPosition)),0.);`,{envMapIntensity:1.5}));
}
function pow1(u){return u<.5?u*1.1:mix(.55,1,(u-.5)*2)}
// rocks: stretched balls broken up by ridged noise, with moss on top and barnacles at the waterline
const rock=(g,x,z,s,k,sy=.8)=>{const y=land(x,z)-s*.18,q=new THREE.Quaternion().setFromEuler(new THREE.Euler(rnd(-.3,.3),rnd(TAU),rnd(-.3,.3)));g.grid(LITE?26:44,LITE?34:60,(u,v)=>{const a=u*PI,b=v*TAU,d=V(sin(a)*cos(b),cos(a),-sin(a)*sin(b));
  const o=k*7.3,n=abs(fb(d.x*1.7+o,d.y*1.7+d.z*1.3+o,4)-.47)*1.5+abs(n2(d.x*3.1+d.z*2+o,d.y*3.3-d.z+o)-.5)*.34,m=1.12-n+.10*Math.round(3*n2(d.y*2.6+o,d.x+d.z+o))/3;d.multiplyScalar(s*m);d.y*=sy;return d.applyQuaternion(q).add(V(x,y,z))},(u,v,p)=>[p.x,p.z,p.y,k])};
const rockM=M(`vec3 p=vP;float n=fb3(p*2.6),f=fb3(p*9.),v=abs(fb3(p*1.7+3.)-.47),wet=1.-sst(.02,.42,p.y+.2*(n-.5)),up=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition))).y;
  col=mix(vec3(.085,.075,.095),vec3(.24,.21,.23),n)*(.6+.8*f);col=mix(col,vec3(.42,.38,.44),sst(.022,.006,v)*.5);vec3 b=vor(p.xz*22.+p.y*9.);
  float ms=sst(.52,.70,fb3(p*3.1+9.)+.16*(p.y-.4))*(1.-wet);col=mix(col,vec3(.055,.10,.030)*(.5+1.1*n3(p*60.)),ms);float bar=wet*sst(.50,.62,n)*step(.35,b.z)*sst(.42,.30,b.x);col=mix(col*mix(1.,.45,wet),vec3(.62,.58,.52),bar);
  ro=mix(.92,.22,wet);ro=mix(ro,.8,bar);hh=n*.05+f*.020+n3(p*40.)*.004+ms*n3(p*70.)*.010+bar*(.012-b.x*.03);`);
{const g=new G();[[-2.9,-2.6,1.05,1,1.15],[-1.3,-3.3,.85,2,1],[-3.9,-1.2,.7,3,.9],[-4.9,1.9,.55,4,.7],[-4.3,2.5,.34,5,.7],[4.9,-2.3,.62,6,.8],[3.75,-3.55,.38,7,.7],[3.6,3.9,.42,8,.7],[4.15,3.5,.24,9,.8],[.4,-4.7,.5,10,.8],[-.9,5.7,.30,11,.6],[-5.9,.6,.36,12,.6],[1.6,-3.2,.36,13,.8]].forEach(a=>rock(g,...a));mesh(g.done(),rockM)}
// Every plant is baked in place. aux: [how far it bends, own rhythm, along, across]. The gusts are the same ones the hair and the spray feel.
const SWAY='vec3 w=wind(position)-vec3(.35,0,.1);float k=aux.x;transformed+=k*(w*vec3(.34,.16,.34)+vec3(0,-.10*k,0)*dot(w,w)+.045*sin(uT*(5.+3.*aux.y)+aux.y*40.+position.xzx*5.)*length(w));';
const leafM=M(`float s=vA.w*2.-1.,u=vA.z,q=abs(s),vein=sst(.10,.0,q)+.55*sst(.35,.0,abs(fract(u*11.-q*1.7)-.5)*2.-.62)*(1.-q);
  col*=mix(vec3(.55,.8,.5),vec3(1.15,1.2,.8),u)*(.8+.4*n2(vec2(u*30.,s*9.)));col=mix(col,col*1.7+.01,vein*.45);ro=.38+.2*n2(vec2(u*40.,s*30.));hh=vein*.0016+.0008*sin(u*150.);
  em+=col*pow(max(dot(normalize(vViewPosition),-normalize((viewMatrix*vec4(uL,0.)).xyz)),0.),2.)*.10;`,{vertexColors:true,head:'uniform vec3 uL;'},SWAY);
const withCol=(g,f)=>{const b=g.done(),n=b.attributes.position.count,c=new Float32Array(n*3);for(let i=0;i<n;i++){const k=f(g.a[i*4+1],g.a[i*4+2],i,g);c[i*3]=k.r;c[i*3+1]=k.g;c[i*3+2]=k.b}b.setAttribute('color',new THREE.BufferAttribute(c,3));return b};
// a blade: ribbon along a curve with a width profile and a fold down the middle
const blade=(g,P,wd,nu,b0,b1,ph,fold=.25,up=V(0,1,0))=>{const cv=new THREE.QuadraticBezierCurve3(...P);return g.grid(nu,2,(u,v)=>{const p=cv.getPoint(u),t=cv.getTangent(u),x=V().crossVectors(up,t);if(x.lengthSq()<1e-5)x.set(1,0,0);x.normalize();const y=V().crossVectors(t,x),s=v*2-1,w=wd(u);return p.addScaledVector(x,s*w).addScaledVector(y,abs(s)*w*fold)},(u,v)=>[mix(b0,b1,u*u),ph,u,v])};
const palms=[[-1.7,-1.0,3.6,V(1.5,0,.5)],[-2.7,-1.6,4.5,V(-.9,0,.4)],[-.7,-2.1,3.1,V(1.3,0,-.9)],[.9,-1.4,2.5,V(1.6,0,.9)]],crowns=[];
{const tr=new G(),lf=new G(),nut=new G();
 palms.forEach(([x,z,h,b],k)=>{const y=land(x,z)-.12,A=V(x,y,z),B=V(x+b.x*.15,y+h*.55,z+b.z*.15),D=V(x+b.x,y+h,z+b.z),cv=new THREE.QuadraticBezierCurve3(A,B,D),pts=[];for(let i=0;i<=12;i++)pts.push(cv.getPoint(i/12));
  tr.tube(pts,(u,v)=>{const r=.155*(1-.52*u)+.10*exp(-u*13),s=fract(u*h*8.5);return r*(1+.13*(1-s)+.03*sin(v*TAU*7+floor(u*h*8.5)*2))},floor(h*34),14,(u,v)=>[.35*u*u,k*.17,u*h,v]);crowns.push(D);
  for(let i=0;i<17;i++){const a=i*2.399+k,e=i<6?1.05:i<12?.42:-.28,l=rnd(1.55,1.95)*(h>4?1.1:.95),d=V(cos(a)*cos(e),sin(e),sin(a)*cos(e)),m=D.clone().addScaledVector(d,l*.55),t=D.clone().add(V(cos(a)*l*(.75+.2*cos(e)),sin(e)*l*.62-l*.42,sin(a)*l*(.75+.2*cos(e)))),c=new THREE.QuadraticBezierCurve3(D.clone().add(V(0,.05,0)),m,t);
   tr.tube([0,.25,.5,.75,1].map(u=>c.getPoint(u)),u=>.021*(1-u*.85),12,5,(u,v)=>[.35+.85*u*u,k*.17+i*.059,99,v]);
   for(let j=2;j<34;j++)for(const s of [-1,1]){const u=j/34,p=c.getPoint(u),q=c.getTangent(u),x=V().crossVectors(V(0,1,0),q).normalize().multiplyScalar(s),L1=.50*Math.pow(sin(PI*clamp(u*.9+.08)),.7)*rnd(.88,1.08),o=q.clone().multiplyScalar(.55+u*.5).add(x).normalize(),b0=.35+.85*u*u;
    blade(lf,[p,p.clone().addScaledVector(o,L1*.5).add(V(0,.035,0)),p.clone().addScaledVector(o,L1).add(V(0,-.17*L1-.05,0))],w=>.021*Math.pow(sin(PI*clamp(w*.93+.07)),.6),4,b0,b0+.35,fract(k*.17+i*.059+j*.007),.5)}}
  for(let i=0;i<6;i++){const a=i*1.05+k;nut.ball(D.clone().add(V(cos(a)*.15,-.12-rnd(.09),sin(a)*.15)),[.085,.10,.085],12,14,(u,v)=>[.35,k*.17,u,v])}});
 mesh(tr.done(),M(`float r=vA.z>50.?0.:fract(vA.z*8.5),f=n2(vec2(vA.w*60.,vA.z*7.)),g=n2(vec2(vA.w*170.,vA.z*22.));col=vA.z>50.?vec3(.16,.22,.05):mix(vec3(.30,.24,.18),vec3(.13,.10,.085),r)*(.55+.7*f)*(.75+.5*g);hh=vA.z>50.?0.:(f*.006+g*.004);ro=.9;`,{},SWAY));
 mesh(withCol(lf,(ph,u)=>new THREE.Color().setHSL(.29+.05*ph,.62,.115+.06*fract(ph*13))),leafM);
 mesh(nut.done(),M('float f=n2(vec2(vA.w*50.,vA.z*4.));col=mix(vec3(.10,.055,.025),vec3(.30,.17,.07),f);hh=f*.006;ro=.7;',{},SWAY));}
// understory: monstera, ferns, bird of paradise, hibiscus, grass
{const g=new G(),tone=[],put=(col,f)=>{const a=g.p.length/3;f();tone.push([a,g.p.length/3,C(col)])},spot=(R0,R1)=>{for(;;){const a=rnd(TAU),r=rnd(R0,R1),x=-1.1+r*cos(a),z=-1.1+r*sin(a);if(land(x,z)>.55)return [x,land(x,z)-.03,z]}};
 for(let i=0;i<30;i++){const [x,y,z]=spot(.5,2.9),n=5;for(let j=0;j<n;j++){const a=rnd(TAU),h=rnd(.35,.75),l=rnd(.28,.44),b=V(x,y,z),t=V(x+cos(a)*h*.62,y+h,z+sin(a)*h*.62),ph=rnd();put('#27401f',()=>g.tube([b,b.clone().lerp(t,.5).add(V(0,.1,0)),t],.008,6,5,u=>[u*u*.35,ph,.2,.5]));
   put(j%2?'#1d5a2a':'#2c6b2c',()=>{const o=V(cos(a),-.25,sin(a)).normalize(),s=V(-sin(a),0,cos(a)),c=t;g.grid(22,16,(u,v)=>{const q=v*2-1,w=.50*Math.pow(sin(PI*Math.pow(u*.94+.05,.72)),.75),cut=1-.55*ss(.32,.9,abs(q))*ss(.30,.72,.5+.5*sin(u*30+.6))*ss(.06,.2,u);return c.clone().addScaledVector(o,l*(u+.10*abs(q)-.12)).addScaledVector(s,q*w*l*1.05*cut).add(V(0,-.16*l*u*u*2-abs(q)*.05+.035*sin(u*9)*abs(q),0))},(u,v)=>[.35+.25*u,ph,u,v])})}}
 for(let i=0;i<13;i++){const [x,y,z]=spot(1.4,3.6);for(let j=0;j<9;j++){const a=j*.7+rnd(.3),l=rnd(.45,.7),b=V(x,y,z),m=V(x+cos(a)*l*.35,y+l*.75,z+sin(a)*l*.35),t=V(x+cos(a)*l,y+l*.35,z+sin(a)*l),c=new THREE.QuadraticBezierCurve3(b,m,t),ph=rnd();put('#3c7a30',()=>{for(let k=2;k<19;k++)for(const s of [-1,1]){const u=k/19,p=c.getPoint(u),q=c.getTangent(u),d=V().crossVectors(V(0,1,0),q).normalize().multiplyScalar(s).addScaledVector(q,.35).normalize(),L1=.15*sin(PI*(u*.85+.12));blade(g,[p,p.clone().addScaledVector(d,L1*.5).add(V(0,.01,0)),p.clone().addScaledVector(d,L1).add(V(0,-.03,0))],w=>.014*sin(PI*clamp(w*.9+.1)),3,u*u*.5,u*u*.5+.1,ph,.4)}})}}
 [[.7,1.2],[1.25,.65],[-.6,1.9],[-3.3,.9],[1.9,-.8],[-2.3,1.6]].forEach(([x,z],i)=>{const y=land(x,z);for(let j=0;j<7;j++){const a=j*.9+i,l=rnd(.6,.95),ph=rnd();put('#1f4d33',()=>blade(g,[V(x,y-.03,z),V(x+cos(a)*.16,y+l*.7,z+sin(a)*.16),V(x+cos(a)*.42,y+l,z+sin(a)*.42)],u=>u<.45?.007:.075*sin(PI*clamp((u-.45)/.55*.93+.05)),14,0,.4,ph,.25))}
  for(let j=0;j<3;j++){const a=j*2.2+i*1.3,h=rnd(.85,1.1),o=V(x+cos(a)*.18,y+h,z+sin(a)*.18),d=V(cos(a+.6),.18,sin(a+.6)),ph=rnd();put('#3b6b35',()=>g.tube([V(x,y,z),V(x+cos(a)*.08,y+h*.6,z+sin(a)*.08),o],.011,8,6,u=>[u*u*.4,ph,.3,.5]));put('#7a2342',()=>g.tube([o,o.clone().addScaledVector(d,.14),o.clone().addScaledVector(d,.29)],u=>.018*(1-u*.92),8,8,()=>[.4,ph,.5,.5]));
   for(let k=0;k<5;k++){const e=.6+k*.32,q=V(d.x*cos(e),sin(e)+.1,d.z*cos(e)),b=o.clone().addScaledVector(d,.03+k*.018);put(k===2?'#2a35ff':'#ff7a12',()=>blade(g,[b,b.clone().addScaledVector(q,.09),b.clone().addScaledVector(q,.17).add(V(0,.02,0))],u=>.019*sin(PI*clamp(u*.92+.06)),6,.4,.5,ph,.6))}}});
 for(let i=0;i<20;i++){const [x,y,z]=spot(1.5,3.5),h=rnd(.22,.5),o=V(x,y+h,z),n=V(rnd(-.7,.7),.7,rnd(.2,1)).normalize(),s=V().crossVectors(n,V(0,1,0)).normalize(),w=V().crossVectors(s,n),ph=rnd(),c=['#ff2d75','#ff5a36','#ffd9e6','#c81fff'][i%4];
  put('#2f6a2b',()=>{g.tube([V(x,y,z),V(x+.02,y+h*.5,z),o],.007,5,5,u=>[u*.3,ph,.3,.5]);for(let k=0;k<5;k++){const a=rnd(TAU),q=V(x,y+h*(.2+k*.14),z);blade(g,[q,q.clone().add(V(cos(a)*.08,.05,sin(a)*.08)),q.clone().add(V(cos(a)*.17,.01,sin(a)*.17))],u=>.034*sin(PI*clamp(u*.92+.06)),6,.15,.3,ph,.3)}});
  put(c,()=>{for(let k=0;k<5;k++){const a=k*TAU/5+i;const d=s.clone().multiplyScalar(cos(a)).addScaledVector(w,sin(a)),e=V().crossVectors(n,d);g.grid(9,8,(u,v)=>{const q=v*2-1,wv=.011*sin(q*9+u*7)*u;return o.clone().addScaledVector(d,.105*u).addScaledVector(e,q*.062*Math.pow(sin(PI*clamp(u*.80+.05)),.6)).addScaledVector(n,.075*u*(1-u*.75)+wv)},(u,v)=>[.3,ph,u,v])}});
  put('#ffe08a',()=>{g.tube([o,o.clone().addScaledVector(n,.07),o.clone().addScaledVector(n,.115).addScaledVector(w,.01)],.0042,6,5,()=>[.3,ph,.5,.5]);for(let k=0;k<9;k++)g.ball(o.clone().addScaledVector(n,.065+k*.005).add(V(rnd(-.011,.011),rnd(-.011,.011),rnd(-.011,.011))),.0042,4,5,()=>[.3,ph,.5,.5])})}
 for(let i=0;i<(LITE?600:1500);i++){const [x,y,z]=spot(.6,3.9),l=rnd(.10,.34),a=rnd(TAU),ph=rnd();put(i%3?'#35551f':'#5c6b26',()=>blade(g,[V(x,y,z),V(x+cos(a)*l*.15,y+l*.7,z+sin(a)*l*.15),V(x+cos(a)*l*.5,y+l,z+sin(a)*l*.5)],u=>.0055*(1-u*.96),4,0,.32,ph,.5))}
 let k=0;mesh(withCol(g,(p,u,i)=>{while(i>=tone[k][1])k++;return tone[k][2]}),leafM)}
// starfish and shells on the wet sand
const starM=M(`float r=vA.x,s=vA.y;vec3 b=vor(vA.zw*165.);float t=sst(.36,.12,b.x)*step(.15,b.z);col=mix(col,col*vec3(.45,.30,.35),r*.5);col=mix(col,vec3(.96,.86,.72),t*.85);float mid=sst(.12,.0,abs(s));col=mix(col,vec3(1.,.9,.75),mid*sst(.35,.0,b.x)*.5);
  hh=t*.0034+n2(vA.zw*500.)*.0007;ro=.45+.25*b.z;`,{clearcoat:.35,clearcoatRoughness:.3},'transformed.y+=aux.x*aux.x*.012*sin(uT*.6+aux.z*30.);');
{const mk=(x,z,s,c,rot)=>{const g=new G();g.grid(26,90,(u,v)=>{const a=v*TAU,k=abs(((a*5/TAU)%1)-.5)*2,arm=mix(.36,1,Math.pow(k,1.7)),r=u*arm,h=.23*(1-Math.pow(u,2.2))*(.55+.45*k)*(1-.45*r);return V(r*cos(a),h,-r*sin(a))},(u,v,p)=>{const a=v*TAU,k=abs(((a*5/TAU)%1)-.5)*2;return [u*Math.pow(k,1.5),(1-k)*u*3,p.x*s,p.z*s]});
  const m=tint(starM,c);const e=mesh(g.done(),m),e1=.15,n=V(land(x-e1,z)-land(x+e1,z),2*e1,land(x,z-e1)-land(x,z+e1)).normalize();e.position.set(x,land(x,z)+.004,z);e.quaternion.setFromUnitVectors(V(0,1,0),n).multiply(new THREE.Quaternion().setFromAxisAngle(V(0,1,0),rot));e.scale.setScalar(s);return e};
 var starfish=[[6.36,-.30,.17,'#ff5a1f',.3],[2.05,5.0,.11,'#c2185b',1.2],[.75,5.45,.09,'#ffb02e',2],[-2.6,4.75,.14,'#7b2ff7',.8],[4.75,2.45,.15,'#ff3d2e',.1],[-4.45,3.0,.10,'#ff8a3d',2.4],[6.12,-.66,.10,'#e0469a',.6],[1.35,5.25,.15,'#ff8a1f',.3]].map(a=>mk(...a));
 const h=new G();for(let i=0;i<26;i++){const a=rnd(-.5,PI+.2),r=rnd(4.8,6.2),x=r*cos(a),z=r*sin(a),y=land(x,z);if(y<.03||y>.5)continue;const s=rnd(.018,.04);if(i%2)h.grid(40,8,(u,v)=>{const t=u*TAU*3.2,R0=s*(1-u)*.8,w=s*(1-u)*.62,b=v*TAU;return V(x+cos(t)*(R0+w*cos(b)),y+s*.5+w*sin(b)*.9,z+sin(t)*(R0+w*cos(b))+s*u*1.9)},(u,v)=>[u,v,i,0]);
   else h.grid(12,24,(u,v)=>{const b=(v-.5)*2.5,rr=u*s*1.6*(1+.05*sin(v*70));return V(x+sin(b+i)*rr,y+.004+s*.55*sin(u*PI*.62)*(1-abs(v-.5)*1.1),z+cos(b+i)*rr)},(u,v)=>[u,v,i,1])}
 mesh(h.done(),M('float k=fract(vA.z*.37),r=vA.w>.5?.5+.5*sin(vA.y*70.):n2(vec2(vA.x*60.,vA.y*20.));col=mix(mix(vec3(.9,.72,.6),vec3(.85,.5,.5),k),vec3(.97,.93,.88),r)*(.75+.35*sin(vA.x*34.));hh=r*.0012;ro=.35;',{clearcoat:.5}))}
/* ===== 5. ANIMALS: every bird wears separate feathers ===== */
await step('Feathering the birds');
// lay overlapping feathers over a surface f(u,v), u running from head to tail
const plume=(g,f,nu,nv,len,wd,aux,u0=0,u1=1,v0=0,v1=1,lift=.16)=>{const e=.004;for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const u=mix(u0,u1,(i+.5)/nu)+rnd(-.2,.2)/nu*(u1-u0),v=mix(v0,v1,(j+(i%2)*.5+rnd(-.12,.12))/nv),P=V().copy(f(u,v)),t=V().copy(f(min(1,u+e),v)).sub(f(max(0,u-e),v)).normalize(),s=V().copy(f(u,v+e)).sub(f(u,v-e)).normalize(),n=V().crossVectors(t,s).normalize();
  const L1=typeof len==='function'?len(u,v):len,W=typeof wd==='function'?wd(u,v):wd,a=aux(u,v),tone=rnd();g.grid(4,2,(p,q)=>{const x=(q*2-1)*W*Math.pow(sin(PI*clamp(p*.80+.12)),.6);return P.clone().addScaledVector(t,(p-.08)*L1).addScaledVector(s,x).addScaledVector(n,.0015+L1*lift*p*(1.3-p)-abs(q*2-1)*W*.28)},(p,q)=>[p,q,a+tone*.09,0])}};
const FEATHER=`float s=abs(vA.y*2.-1.),u=vA.x;float barb=.5+.5*sin((u*1.1-s*.42)*95.),sh=sst(.10,.0,s);`;
const eyeM=M('float r=length(vA.zw);col=mix(mix(col,vec3(.004),sst(.40,.34,r)),vec3(.01),sst(.80,.92,r));ro=.06;',{clearcoat:1,clearcoatRoughness:.02});
const eyeball=(g,c,r,ax)=>{const q=new THREE.Quaternion().setFromUnitVectors(V(0,1,0),ax.clone().normalize());g.ball(c,r,14,18,(u,v)=>{const a=u*PI;return [0,0,sin(min(a,PI/2))*cos(v*TAU)+(a>PI/2?9:0),sin(min(a,PI/2))*sin(v*TAU)]},q)};
/* flamingos */
const flamM=M(FEATHER+`float k=floor(vA.z);vec3 pk=mix(vec3(.95,.30,.36),vec3(1.,.56,.55),fract(vA.z)*6.);col=k<1.?pk:k<2.?mix(vec3(.95,.14,.17),vec3(1.,.40,.30),u):k<3.?vec3(.012,.010,.014):vec3(1.,.66,.64);
  col*=(.70+.42*u)*(.84+.22*barb);col=mix(col,col*1.35+.03,sh*.5);hh=barb*.0007+sh*.001;ro=.62;`,{sheen:.6,sheenColor:C('#ff9aa8'),sheenRoughness:.5},'float w=aux.w;transformed+=w*w*vec3(.055*sin(uT*.9+uP),.02*sin(uT*1.7+uP),.03*sin(uT*1.1+uP*2.));',{uP:{value:0}});
const flamS=M(`float k=vA.z;float sc=vor(vec2(vA.x*90.,vA.y*9.)).x;col=k<.5?mix(vec3(.88,.27,.33),vec3(.97,.52,.50),n2(vA.xy*30.)):k<1.5?mix(vec3(.96,.80,.76),vec3(.012),sst(.52,.60,vA.x+.05*sin(vA.y*6.3))):vec3(.75,.23,.30)*(.7+.6*n2(vA.xy*50.));if(k<.5)col*=.75+.35*n2(vec2(vA.x*240.,vA.y*38.));hh=(k>1.6?-sc*.0014:k<.5?n2(vec2(vA.x*240.,vA.y*38.))*.0016:0.);ro=k<.5?.7:.32;`,{},
  'float w=aux.w;transformed+=w*w*vec3(.055*sin(uT*.9+uP),.02*sin(uT*1.7+uP),.03*sin(uT*1.1+uP*2.));',{uP:{value:0}});
function flamingo(x,z,yaw,sc,pose,ph){const o=new THREE.Group(),f=new G(),k=new G(),ey=new G(),hy=.80,down=pose===1;
  const T=[[.27,.02,.012,.012,.012],[.22,.02,.075,.075,.07],[.10,.012,.125,.115,.125],[-.06,.01,.13,.12,.125],[-.22,.02,.088,.085,.075],[-.36,.0,.02,.02,.015]],bf=(u,v)=>{const [a,y,w,p,q]=row(T,u),t=v*TAU,s=sin(t);return V(max(w,.002)*cos(t),hy+y+(s>0?p:q)*s,a)};
  k.grid(18,18,bf,()=>[.5,.5,0,0],1);plume(f,bf,17,24,.075,.021,(u,v)=>v>.55&&v<.95&&u>.6?3:0,.04,.97);
  // folded wings: coverts in rows, long scapulars, black flight feathers peeping out below. Or spread wide.
  for(const s of [-1,1]){if(pose===2){for(let r=0;r<3;r++)for(let i=0;i<(r?20:22);i++){const q=i/21,S=V(s*.10,hy+.09,.08),E=V(s*.34,hy+.40,.13),W=V(s*.56,hy+.74,-.04),p=q<.5?S.clone().lerp(E,q*2):E.clone().lerp(W,q*2-1),a=mix(-1.45,.05,q*q),l=[.34+.12*q,.20,.12][r],d=V(s*cos(a)*.7,.12+q*.35,-1+q*.75).normalize();blade(f,[p,p.clone().addScaledVector(d,l*.5).add(V(0,.02,0)),p.clone().addScaledVector(d,l)],u=>[.030,.026,.022][r]*Math.pow(sin(PI*clamp(u*.85+.1)),.5),6,0,0,0,.15);
      const n=21*4,A=f.a;for(let m=0;m<21;m++){const j=A.length-84+m*4,u=A[j+2],v=A[j+3];A[j]=u;A[j+1]=v;A[j+2]=[2,1,0][r]+rnd(.005);A[j+3]=0}}}
   else{const wf=(u,v)=>{const a=.35+(v-.5)*1.4*(1-.5*u*u)*(.7+.3*ss(0,.25,u));return V(s*(.075+.068*cos(a*1.1)+.016*sin(u*PI)),hy+.035+.105*sin(a)-.03*u,.16-.44*u)};plume(f,wf,13,9,.095,.026,()=>1,.0,.94,0,1,.12);
    for(let i=0;i<7;i++){const y=hy-.055+i*.022;blade(f,[V(s*.118,y,-.06),V(s*.105,y-.01,-.24),V(s*(.03+i*.006),y-.015,-.42-.012*i)],u=>.017*Math.pow(sin(PI*clamp(u*.8+.14)),.6),6,0,0,0,.2);const A=f.a;for(let m=0;m<21;m++){const j=A.length-84+m*4;const u=A[j+2],v=A[j+3];A[j]=u;A[j+1]=v;A[j+2]=2;A[j+3]=0}}}}
  const N=down?[[0,.83,.20],[0,.86,.36],[0,.70,.50],[0,.45,.50],[0,.22,.47],[0,.10,.50]]:pose===3?[[0,.83,.20],[0,.78,.36],[0,.98,.42],[0,1.18,.27],[.06,1.30,.18],[.12,1.30,.10]]:[[0,.83,.20],[0,.77,.36],[0,.95,.44],[0,1.17,.30],[0,1.36,.27],[0,1.44,.36]];
  const nr=u=>mix(.062,.026,ss(0,.5,u))*(1-.12*ss(.8,1,u)),nt=new G().tube(N,nr,40,14,(u,v)=>[u,v,0,u]);k.add(nt);
  const cv=new THREE.CatmullRomCurve3(N.map(p=>V(...p)));plume(f,(u,v)=>{const p=cv.getPoint(u),t=cv.getTangent(u),x=V(1,0,0),y=V().crossVectors(t,x).normalize();return p.addScaledVector(x,cos(v*TAU)*nr(u)).addScaledVector(y,sin(v*TAU)*nr(u))},15,10,.05,.014,()=>3,.0,.32,0,1,.08);
  // head and the bent bill
  const H=V(...N[5]),hd=down?V(0,-.75,-.35).normalize():pose===3?V(.5,-.25,-.8).normalize():V(0,-.30,.95).normalize(),up=down?V(0,.4,-.9):V(0,1,.2),ax=V().crossVectors(up,hd).normalize(),yy=V().crossVectors(hd,ax),hq=new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(ax,yy,hd));
  const h0=k.p.length;k.add(new G().ball(V(),[.037,.040,.056],16,20,(u,v)=>[u*.3+.7,v,0,1],hq),mtx(H));const B=[[0,.008,.04],[0,.010,.085],[0,-.008,.125],[0,-.052,.145],[0,-.088,.130]];
  k.add(new G().tube(B,(u)=>[.019*(1-.62*u)+.003,.023*(1-.55*u)+.003*sin(u*PI)],26,14,(u,v)=>[u,v,1,1]),mtx(H,hq));for(const s of [-1,1])eyeball(ey,H.clone().add(V(s*.031,.010,.016).applyQuaternion(hq)),.0088,V(s,.1,.25).applyQuaternion(hq));
  // legs with the high ankle, and webbed feet
  const leg=(s,up1)=>{const A=V(s*.045,hy-.09,-.02),K=up1?V(s*.03,.47,.14):V(s*.045,.40,-.035),F=up1?V(s*.01,.63,-.10):V(s*.045,.035,.0);k.tube([A,A.clone().lerp(K,.5),K],u=>.0125+.012*exp(-u*7)+.007*ss(.88,1,u),18,10,(u,v)=>[u*.5,v,2,0]);k.tube([K,K.clone().lerp(F,.5),F],u=>.0105+.009*ss(.12,0,u)+.003*ss(.9,1,u),18,10,(u,v)=>[.5+u*.5,v,2,0]);
    const c=up1?.3:1;for(let i=-1;i<=1;i++)k.tube([F,V(F.x+i*.032,F.y-.022*c,F.z+.05*c),V(F.x+i*.055*c,F.y-(up1?.07:.03),F.z+.10*c)],u=>.0075*(1-u*.6),8,7,(u,v)=>[u,v,2,0]);if(!up1)for(const i of [-1,0])k.grid(4,4,(u,v)=>V(F.x+mix(i,i+1,v)*.055*u,F.y-.03*u+.004,F.z+.085*u*(1-.35*sin(v*PI))),(u,v)=>[u,v,2,0])};
  leg(-1,false);leg(1,pose===0||pose===3);
  const a=tint(flamM),b=tint(flamS);[a,b].forEach((m,i)=>{const src=[flamM,flamS][i];const un={uP:{value:ph}};m.onBeforeCompile=s=>{src.onBeforeCompile(s);s.uniforms.uP=un.uP}});mesh(f.done(),a,o);mesh(k.done(),b,o);const e=mesh(ey.done(),tint(eyeM,'#ffd23a'),o);o.userData.eye=e;o.userData.ph=ph;
  o.position.set(x,max(land(x,z),-.42)-.005,z);o.rotation.y=yaw;o.scale.setScalar(sc);scene.add(o);return o}
const flams=[flamingo(5.75,1.35,2.35,1,0,0),flamingo(6.35,2.15,1.0,.94,1,1.7),flamingo(4.75,2.75,1.9,.97,1,3.1),flamingo(5.15,2.05,.9,1.02,3,4.4),flamingo(3.3,4.5,.4,.95,0,5.3)];
/* toucans */
const tcM=M(FEATHER+`float k=floor(vA.z);col=k<1.?mix(vec3(.008,.009,.014),vec3(.022,.025,.045),u):k<2.?mix(vec3(1.,.93,.76),vec3(1.,.72,.16),fract(vA.z)*7.):k<3.?vec3(.85,.03,.03):vec3(.95);col*=.8+.3*barb;hh=barb*.0004+sh*.0006;ro=k<1.?.34:.6;`,{sheen:.4,sheenColor:C('#5a6bff')},`if(aux.w!=0.){float s=aux.w,a=sin(uT*9.+float(gl_InstanceID)*1.9)*.75+.12,b=sin(uT*9.-.9)*.35,x=abs(s);transformed.y+=x*sin(a)+max(x-.16,0.)*b;transformed.x=sign(s)*(.05+x*cos(a));}`);
const tcS=M(`float k=vA.z,u=vA.x,v=vA.y;if(k<.5){float t=sst(.72,.80,u+.03*sin(v*6.3));vec3 a=mix(vec3(1.,.55,.03),vec3(1.,.22,.02),sst(.15,.9,.5+.5*sin(v*6.283)));a=mix(a,vec3(.98,.85,.15),sst(.35,.0,u)*.7);col=mix(a,vec3(.01),t);col=mix(col,vec3(.01),sst(.045,.02,u));float g=fb2(vec2(u*9.,v*26.));col*=.82+.35*g;hh=g*.0008;ro=.24;}
  else if(k<1.5){col=mix(vec3(.02,.22,.95),vec3(.10,.60,1.),n2(vA.xy*40.));hh=n2(vA.xy*70.)*.0012;ro=.45;}else{col=vec3(.10,.22,.42)*(.6+.7*n2(vA.xy*30.));hh=-abs(sin(u*60.))*.0008;ro=.5;}`,{clearcoat:.6,clearcoatRoughness:.2});
function toucan(fly){const o=new THREE.Group(),f=new G(),k=new G(),ey=new G(),T=[[.040,.262,.02,.02,.02],[.034,.255,.050,.050,.048],[.016,.225,.062,.062,.062],[-.010,.15,.080,.075,.085],[-.036,.06,.072,.075,.075],[-.070,-.02,.040,.045,.04],[-.090,-.06,.012,.015,.01]];
  const bf=fly?(u,v)=>{const w=row(T,u),t=v*TAU,s=sin(t);return V(w[2]*cos(t),w[3]*s*.95,.16-u*.36)}:(u,v)=>{const w=row(T,u),t=v*TAU,s=sin(t);return V(max(w[2],.002)*cos(t),w[1]+s*w[3]*.45,w[0]+s*w[3]*.9)};
  const kind=(u,v)=>{const b=fly?1-abs(((v+.75)%1)*2-1):1-abs(((v+.25)%1)*2-1);return u>.10&&u<.50&&b>.62?1:u>.84&&b>.5?2:0};k.grid(16,18,bf,()=>[.5,.5,2,0]);plume(f,bf,17,20,.045,.0135,kind,.03,.97,0,1,.10);
  const tl=fly?[V(0,0,-.17),V(0,.0,-.27),V(0,-.01,-.38)]:[V(0,-.02,-.075),V(0,-.13,-.10),V(0,-.24,-.115)];for(let i=-2;i<=2;i++)blade(f,tl.map((p,j)=>p.clone().add(V(i*.012*(j+.6),0,-abs(i)*.003))),u=>.013*Math.pow(sin(PI*clamp(u*.72+.2)),.5),7,0,0,0,.2);
  const fix=(n,t,w)=>{const A=f.a;for(let m=n*4;m>0;m-=4){const j=A.length-m,u=A[j+2],v=A[j+3];A[j]=u;A[j+1]=v;A[j+2]=t;A[j+3]=w||0}};fix(5*24,0);
  for(const s of [-1,1])if(fly)for(let r=0;r<2;r++)for(let i=0;i<14;i++){const q=i/13,x=.02+.30*q,l=(r?.075:.16)*(1-.25*q),z0=.07-.05*q*q;const b=f.p.length;blade(f,[V(s*x,.02+r*.006,z0),V(s*(x+.02*q),.025+r*.006,z0-l*.5),V(s*(x+.07*q),.015,z0-l)],u=>.016*Math.pow(sin(PI*clamp(u*.75+.17)),.5),5,0,0,0,.15);fix(18,0,s*x);for(let m=b;m<f.p.length;m+=3)f.a[m/3*4+3]=f.p[m]}
   else{plume(f,(u,v)=>{const a=mix(-.55,.85,v);return V(s*(.052+.034*cos(a)),.205-.21*u+.03*sin(a),-.020+.05*sin(a)-.062*u)},9,6,.06,.018,()=>0,0,.95,0,1,.10)}
  if(!fly){const c=V(0,.250,.030),hf=(u,v)=>{const a=mix(.10,.97,u)*PI,b=v*TAU;return V(sin(a)*cos(b)*.046,sin(a)*sin(b)*.048,cos(a)*.056).add(c)};k.ball(c,[.044,.046,.053],14,18,()=>[.5,.5,2,0]);plume(f,hf,11,20,.034,.011,(u,v)=>v>.55&&v<.95&&u<.62?1:0,0,.95,0,1,.08)}
  const H=fly?V(0,.02,.18):V(0,.250,.074);k.add(new G().tube([[0,0,0],[0,.012,.055],[0,.004,.115],[0,-.032,.168],[0,-.050,.176]],u=>[.0205*(1-.55*u)*(1-.55*ss(.85,1,u))+.0015,.033*(1-.32*u)*(1-.75*ss(.82,1,u))+.0015],34,18,(u,v)=>[u,v,0,0]),mtx(H,[fly?0:.10,0,0]));
  for(const s of [-1,1]){const e=H.clone().add(V(s*.0455,.014,-.026));k.ball(e.clone().add(V(-s*.005,0,0)),[.0085,.019,.019],8,14,(u,v)=>[u,v,1,0]);eyeball(ey,e.clone().add(V(s*.001,0,.002)),.0085,V(s,.1,.2))}
  if(!fly)for(const s of [-1,1])for(const d of [-1,1])for(const e of [-.007,.007])k.tube([V(s*.03,.0,-.045),V(s*.03+e,-.035,-.045+d*.018),V(s*.03+e,-.052,-.045+d*.035)],u=>.006*(1-u*.4),7,7,(u,v)=>[u,v,2,0]);
  mesh(f.done(),tcM,o);mesh(k.done(),tcS,o);mesh(ey.done(),tint(eyeM,'#1a1330'),o);scene.add(o);return o}
/* a bleached driftwood branch for them to sit on */
const drift=(()=>{const g=new G(),b=V(4.05,land(4.05,-.75),-.75),p=(x,y,z)=>V(x,y,z).add(b),au=k=>(u,v)=>[u*k,v,k,0];g.tube([p(-.55,-.06,-.35),p(-.1,.10,-.05),p(.45,.52,.12),p(.95,.98,.05),p(1.35,1.10,-.12)],(u,v)=>(.085-.058*u)*(1+.12*sin(v*TAU*3+u*9)),46,16,au(2.4));g.tube([p(.42,.50,.12),p(.40,.85,.28),p(.62,1.22,.36),p(.70,1.45,.30)],(u,v)=>(.045-.032*u)*(1+.12*sin(v*TAU*3+u*7)),30,12,au(1.2));g.tube([p(.0,.14,-.02),p(-.05,.34,.22),p(-.22,.55,.36)],u=>.034-.026*u,18,10,au(.7));
  mesh(g.done(),M('float a=n2(vec2(vA.y*34.+n2(vec2(vA.x*4.,vA.y*3.))*5.,vA.x*7.)),b=n2(vec2(vA.y*90.,vA.x*18.));col=mix(vec3(.20,.17,.15),vec3(.58,.52,.46),a)*(.7+.5*b);hh=a*.006+b*.002;ro=.85;'));return b})();
const tou=[toucan(),toucan(),toucan(true)];tou[0].position.copy(drift).add(V(.72,.855,.09));tou[0].rotation.y=1.0;tou[1].position.copy(drift).add(V(1.12,1.135,-.02));tou[1].rotation.y=.35;tou[0].scale.setScalar(1.12);
/* seagulls */
const gullM=M(FEATHER+`float k=floor(vA.z);col=k<1.?vec3(.86,.87,.90):k<2.?mix(vec3(.30,.32,.38),vec3(.52,.55,.62),u):k<3.?mix(vec3(.02),vec3(.95),sst(.90,.96,u)):vec3(1.,.55,.06);if(k<3.)col*=.82+.24*barb;hh=k<3.?barb*.0005+sh*.0007:0.;ro=.6;`,{},
 `if(aux.w!=0.){float id=float(gl_InstanceID)*2.1,s=aux.w,gl=sst(-.2,.6,sin(uT*.55+id)),f=uT*7.5+id,a=mix(sin(f)*.55+.10,.13+.03*sin(uT*2.+id),gl),b=mix(sin(f-1.1)*.55,-.28,gl),x=abs(s);transformed.y+=x*sin(a)+max(x-.24,0.)*sin(b);transformed.x=sign(s)*(x*cos(a)*(1.-.12*max(x-.24,0.)));}`);
const gulls=(()=>{const f=new G(),T=[[.215,.0,.010,.010,.010],[.18,.01,.030,.030,.030],[.13,.012,.036,.036,.036],[.06,.0,.055,.048,.055],[-.05,.0,.055,.045,.052],[-.16,.005,.022,.020,.020],[-.20,.005,.006,.006,.006]],bf=(u,v)=>{const w=row(T,u),t=v*TAU,s=sin(t);return V(w[2]*cos(t),w[1]+w[3]*s,w[0])};f.grid(20,16,bf,()=>[.8,.5,0,0],1);plume(f,bf,15,16,.05,.015,()=>0,.08,.95,0,1,.06);
  f.tube([[0,.0,.205],[0,.0,.235],[0,-.008,.262]],u=>[.008*(1-u*.7),.011*(1-u*.6)],10,10,()=>[.5,.5,3,0]);for(const s of [-1,1])f.ball(V(s*.027,.018,.182),.0055,6,8,()=>[.2,.5,2,0]);
  for(const s of [-1,1])for(let r=0;r<3;r++)for(let i=0;i<20;i++){const q=i/19,x=.04+.52*q,z0=.05+.07*sin(q*2.6)-.13*q*q,l=[.155*(1-.10*q)+.05*q,.095,.055][r],b=f.p.length,sw=q*q*.9;blade(f,[V(s*x,.012+r*.004,z0),V(s*(x+l*.5*sin(sw)),.018+r*.004,z0-l*.5*cos(sw)),V(s*(x+l*sin(sw)),.010,z0-l*cos(sw))],u=>[.020,.021,.020][r]*Math.pow(sin(PI*clamp(u*.75+.17)),.5),5,0,0,0,.12);const A=f.a,t=!r&&q>.72?2:1;for(let m=b;m<f.p.length;m+=3){const j=m/3*4,u=A[j+2],v=A[j+3];A[j]=u;A[j+1]=v;A[j+2]=t;A[j+3]=f.p[m]}}
  for(let i=-3;i<=3;i++){blade(f,[V(i*.004,.006,-.16),V(i*.012,.006,-.22),V(i*.021,.002,-.275)],u=>.013*Math.pow(sin(PI*clamp(u*.7+.2)),.5),5,0,0,0,.1);const A=f.a;for(let m=72;m>0;m-=4){const j=A.length-m,u=A[j+2],v=A[j+3];A[j]=u;A[j+1]=v;A[j+2]=0;A[j+3]=0}}
  const e=mesh(f.done(),gullM,scene,{n:7});e.frustumCulled=false;return e})();
/* dolphins and the whale */
const DT=[[.98,-.03,.012,.012,.012],[.93,-.03,.034,.026,.03],[.80,-.03,.048,.032,.045],[.71,.0,.085,.085,.075],[.55,.02,.135,.13,.125],[.25,.02,.175,.175,.165],[-.05,.01,.165,.165,.155],[-.40,.0,.095,.10,.095],[-.72,.0,.040,.055,.05],[-.93,.0,.016,.028,.025],[-1.0,.0,.008,.01,.01]];
const fin=(g,b,t,ch,th,k,sw=.35)=>g.grid(14,10,(u,v)=>{const a=v*TAU,c=ch*(1-Math.pow(u,1.6)*.86)*(1-.15*u),p=b.clone().lerp(t,u);return p.add(V(0,0,-sw*u*u*ch+cos(a)*c*.5)).add(k==='x'?V(0,sin(a)*th*(1-u*.8),0):V(sin(a)*th*(1-u*.8),0,0))},(u,v,p)=>[u,v,2,p.z]);
const swim='float z=transformed.z,L=uLen;transformed.y+=uArch*z*z/L+pow(max(.35*L-z,0.)/L,1.7)*uBeat*sin(uT*uHz+z*2./L+float(gl_InstanceID)*2.);';
const dolM=M(`float y=vA.y,b=sst(-.35,.25,y+.18*sin(vA.w*3.5+.6)+.05*n2(vP.xz*9.));col=mix(vec3(.62,.62,.70),mix(vec3(.24,.27,.36),vec3(.07,.08,.13),sst(.2,.8,y)),b);if(vA.z>1.)col=vec3(.075,.085,.13);float sc=sst(.485,.5,n2(vec2(vP.z*3.,vP.y*70.)))*sst(.515,.5,n2(vec2(vP.z*3.,vP.y*70.)));col+=sc*.12;
  if(vA.z<1.){float m=abs(vP.y+.035+.02*vP.z*(vP.z-.9)*6.);if(vP.z>.68)col*=.35+.65*sst(.0,.007,m);}ro=.18;hh=n2(vP.xz*40.)*.0008;`,{clearcoat:1,clearcoatRoughness:.06},swim,{uLen:{value:1.9},uArch:{value:-.34},uBeat:{value:.34},uHz:{value:9}});
const dolphins=(()=>{const g=new G();loft(g,DT,60,32,(u,v,p)=>[u,sin(v*TAU),0,p.z]);fin(g,V(0,.15,.02),V(0,.36,-.16),.30,.022,'y');for(const s of [-1,1]){fin(g,V(s*.12,-.08,.36),V(s*.34,-.20,.10),.19,.018,'x');fin(g,V(0,0,-.93),V(s*.27,.0,-1.08),.20,.016,'x',.5)}g.ball(V(.098,.022,.66),.013,8,10,()=>[0,.99,3,0]);g.ball(V(-.098,.022,.66),.013,8,10,()=>[0,.99,3,0]);const e=mesh(g.done(),dolM,scene,{n:3});e.frustumCulled=false;return e})();
const whM=M(`float y=vA.y,k=vA.z;float gv=0.;if(k<1.&&y<.12&&vA.w>-.1){float a=atan(vP.x,-vP.y)*11.;gv=pow(.5+.5*cos(a*3.),3.)*sst(-.1,.6,vA.w)*sst(.12,-.1,y);}float n=fb3(vP*1.6),m=fb3(vP*7.);
  float pale=sst(.05,-.5,y+.7*(n-.5))*(k<1.?1.:0.)+(k>1.?sst(.45,.62,n+.1*y)*.8:0.);col=mix(vec3(.028,.032,.050),vec3(.52,.52,.58),pale*.8)*(.7+.6*m);col*=1.-.65*gv;vec3 b=vor(vP.yz*9.+vP.x*5.);float bar=sst(.62,.72,fb3(vP*2.3+4.))*sst(.36,.2,b.x);col=mix(col,vec3(.68,.64,.58),bar);
  float sc=sst(.02,.0,abs(n2(vec2(vP.z*1.3,vP.y*9.+vP.x*5.))-.5));col+=sc*.14;hh=-gv*.045+bar*.03+m*.012;ro=mix(.24,.8,bar);`,{clearcoat:.8,clearcoatRoughness:.12},swim,{uLen:{value:8},uArch:{value:-.10},uBeat:{value:1.1},uHz:{value:1.7}});
const whale=(()=>{const g=new G(),T=[[4.0,-.05,.10,.08,.08],[3.75,-.05,.42,.24,.30],[3.0,.0,.72,.42,.62],[1.9,.02,.95,.72,1.0],[.6,.0,1.05,.88,1.08],[-.9,.02,.86,.78,.78],[-2.3,.02,.46,.50,.42],[-3.4,.0,.17,.26,.24],[-3.95,.0,.05,.10,.10]];loft(g,T,LITE?70:110,LITE?48:80,(u,v,p)=>[u,sin(v*TAU),0,p.z]);
  for(const s of [-1,1]){g.grid(40,14,(u,v)=>{const a=v*TAU,c=.62*Math.pow(1-u*.92,.55)*(.55+.6*sin(PI*min(1,u*.8+.25))),p=V(s*(.85+u*1.5),-.42-u*.9+.25*sin(u*PI),1.75-u*1.35),kn=cos(a)>0?.045*pow2(sin(u*26))*(1-u*.4):0;return p.add(V(0,sin(a)*.10*(1-u*.7),cos(a)*c*.5+kn))},(u,v)=>[u,sin(v*TAU),2,0]);
   g.grid(26,12,(u,v)=>{const a=v*TAU,c=.86*Math.pow(1-u*.97,.6),p=V(s*u*1.75,0,-3.75-.75*Math.pow(u,1.4)-(1-u)*.12);return p.add(V(0,sin(a)*.075*(1-u*.8)+.05*u*u,cos(a)*c*.5+(cos(a)<0?.05*sin(u*24)*u:0)))},(u,v)=>[u,sin(v*TAU),2,0]);g.ball(V(s*.80,-.13,2.62),.055,10,12,()=>[0,.9,3,0])}
  fin(g,V(0,.70,-1.0),V(0,1.02,-1.5),.85,.10,'y',.3);for(let i=0;i<46;i++){const s=rnd()<.5?-1:1,z=rnd(2.4,3.95),w=row(T,(4-z)/7.95);g.ball(V(s*w[2]*rnd(.2,.95),w[1]+w[3]*rnd(.15,.8),z),rnd(.022,.05),6,8,()=>[0,.4,0,-9])}
  const e=mesh(g.done(),whM);e.frustumCulled=false;return e})();
function pow2(x){return x*x}
/* ===== 6. ROCKSTARS: pearl skin, stitched yarn hair, knitted wool shorts ===== */
await step('Spinning the yarn hair');
// Bodies are distance fields (like clay) turned into one smooth skin, then rigged to 16 bones.
const smin=(a,b,k)=>{const h=max(k-abs(a-b),0)/k;return min(a,b)-h*h*k*.25},smax=(a,b,k)=>-smin(-a,-b,k);
const ell=(x,y,z,cx,cy,cz,a,b,c)=>{x-=cx;y-=cy;z-=cz;const k=sqrt(x*x/(a*a)+y*y/(b*b)+z*z/(c*c)),l=sqrt(x*x/(a*a*a*a)+y*y/(b*b*b*b)+z*z/(c*c*c*c));return k*(k-1)/(l+1e-9)};
const cone=(x,y,z,A,B,r,s)=>{const dx=B[0]-A[0],dy=B[1]-A[1],dz=B[2]-A[2],h=clamp(((x-A[0])*dx+(y-A[1])*dy+(z-A[2])*dz)/(dx*dx+dy*dy+dz*dz+1e-9));return hypot(x-A[0]-dx*h,y-A[1]-dy*h,z-A[2]-dz*h)-mix(r,s,h)};
function nets(f,lo,hi,h){const n=[0,1,2].map(i=>Math.ceil((hi[i]-lo[i])/h)+1),[a,b,c]=n,F=new Float32Array(a*b*c),id=new Int32Array(a*b*c).fill(-1),p=[],nn=[],ix=[];
  const S=4;for(let K=0;K<c;K+=S)for(let J=0;J<b;J+=S)for(let I=0;I<a;I+=S){const m=(S-1)/2,d=f(lo[0]+(I+m)*h,lo[1]+(J+m)*h,lo[2]+(K+m)*h),far=abs(d)>h*S*1.7;for(let k=K;k<min(c,K+S);k++)for(let j=J;j<min(b,J+S);j++)for(let i=I;i<min(a,I+S);i++)F[i+a*(j+b*k)]=far?d:f(lo[0]+i*h,lo[1]+j*h,lo[2]+k*h)}const at=(i,j,k)=>i+a*(j+b*k);
  for(let k=0;k<c-1;k++)for(let j=0;j<b-1;j++)for(let i=0;i<a-1;i++){let m=0,x=0,y=0,z=0,s=0;const g=[];for(let q=0;q<8;q++){const v=F[at(i+(q&1),j+(q>>1&1),k+(q>>2))];g.push(v);if(v<0)s++}if(!s||s===8)continue;
    for(const [q,r] of [[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]])if((g[q]<0)!==(g[r]<0)){const t=g[q]/(g[q]-g[r]);x+=mix(q&1,r&1,t);y+=mix(q>>1&1,r>>1&1,t);z+=mix(q>>2,r>>2,t);m++}
    let X=lo[0]+(i+x/m)*h,Y=lo[1]+(j+y/m)*h,Z=lo[2]+(k+z/m)*h;const e=h*.5,gx=f(X+e,Y,Z)-f(X-e,Y,Z),gy=f(X,Y+e,Z)-f(X,Y-e,Z),gz=f(X,Y,Z+e)-f(X,Y,Z-e),l=hypot(gx,gy,gz)+1e-9;id[at(i,j,k)]=p.length/3;p.push(X,Y,Z);nn.push(gx/l,gy/l,gz/l)}
  const Q=(q,r,s,t,fl)=>{if(q<0||r<0||s<0||t<0)return;fl?ix.push(q,r,s,r,t,s):ix.push(q,s,r,r,s,t)};
  for(let k=1;k<c-1;k++)for(let j=1;j<b-1;j++)for(let i=1;i<a-1;i++){const v=F[at(i,j,k)]<0;if(v!==F[at(i+1,j,k)]<0)Q(id[at(i,j-1,k-1)],id[at(i,j,k-1)],id[at(i,j-1,k)],id[at(i,j,k)],v);if(v!==F[at(i,j+1,k)]<0)Q(id[at(i-1,j,k-1)],id[at(i,j,k-1)],id[at(i-1,j,k)],id[at(i,j,k)],!v);if(v!==F[at(i,j,k+1)]<0)Q(id[at(i-1,j-1,k)],id[at(i,j-1,k)],id[at(i-1,j,k)],id[at(i,j,k)],v)}
  const g=new G();g.p=p;g.n=nn;g.i=ix;g.a=new Array(p.length/3*4).fill(0);return g}
// rest pose joints, metres, facing +z
const JT={hip:[0,.95,0],sp:[0,1.10,0],ch:[0,1.28,-.01],nk:[0,1.475,-.02],hd:[0,1.60,.005],sh:[.178,1.415,-.015],el:[.368,1.212,-.02],wr:[.535,1.028,.005],hp:[.09,.92,0],kn:[.104,.50,.012],an:[.110,.085,-.02]};
const LU=hypot(.19,.203,.005),LF=hypot(.167,.184,.025),LT=hypot(.014,.42,.012),LS1=hypot(.006,.415,.032);
const body=(fem,part)=>(x,y,z)=>{const X=abs(x);let d=ell(x,y,z,0,1.285,-.008,fem?.134:.158,.175,fem?.092:.108);d=smin(d,ell(x,y,z,0,1.10,-.002,fem?.098:.121,.16,fem?.078:.090),.07);d=smin(d,ell(x,y,z,0,.945,-.008,fem?.158:.146,.115,.103),.08);
  d=smin(d,fem?ell(X,y,z,.066,1.315,.068,.058,.060,.050):ell(X,y,z,.070,1.342,.062,.078,.052,.040),.035);d=smin(d,ell(X,y,z,.070,.900,-.068,fem?.088:.080,.085,.070),.05);d=smin(d,ell(X,y,z,.105,1.30,-.06,.055,.11,.045),.05);
  if(part!==1)d=smin(d,cone(X,y,z,[.03,1.50,-.03],[.165,1.425,-.02],.036,.044),.05);d=smin(d,cone(x,y,z,[0,1.40,-.025],[0,1.60,-.005],fem?.046:.055,fem?.043:.050),.045);if(part!==1)d=smin(d,ell(X,y,z,.183,1.405,-.014,fem?.044:.057,fem?.050:.062,fem?.046:.055),.05);
  if(!fem){d=smax(d,-(cone(x,y,z,[0,1.36,.115],[0,1.03,.105],.004,.006)),.022);for(const q of [1.20,1.135,1.07])d=smax(d,-cone(X,y,z,[0,q,.108],[.062,q+.006,.098],.002,.003),.014)}else d=smax(d,-(cone(x,y,z,[0,1.22,.10],[0,1.02,.095],.002,.004)),.02);
  const m=fem?.84:1;if(part!==1){let l=cone(X,y,z,JT.sh,JT.el,.049*m,.0415*m);l=smin(l,ell(X,y,z,.262,1.322,.012,.034*m,.080,.038*m),.05);l=smin(l,cone(X,y,z,JT.el,JT.wr,.0415*m,.0265*m),.03);l=smin(l,ell(X,y,z,.418,1.158,.0,.032*m,.070,.035*m),.05);d=smin(d,l,.030)}
  let t=cone(X,y,z,[.090,.89,-.002],JT.kn,.087,.050);t=smin(t,ell(X,y,z,.106,.72,.028,.064,.14,.058),.04);t=smin(t,ell(X,y,z,.104,.512,.028,.040,.046,.036),.025);t=smin(t,cone(X,y,z,JT.kn,JT.an,.046*(fem?.93:1),.030),.02);t=smin(t,ell(X,y,z,.108,.365,-.026,.045*m,.105,.043),.035);return smin(d,t,.03)};
const foot=(x,y,z)=>{let d=cone(x,y,z,[0,.12,-.018],[0,.055,-.035],.029,.036);d=smin(d,cone(x,y,z,[0,.045,-.02],[.004,.026,.105],.036,.026),.03);d=smin(d,ell(x,y,z,.002,.020,.10,.043,.018,.045),.02);d=smin(d,ell(x,y,z,0,.026,-.052,.030,.027,.030),.02);for(let i=0;i<5;i++){const a=(i-2)*.0185+.002,l=i===0?.166:.160-i*.009;d=smin(d,cone(x,y,z,[a*.95,.017,.122],[a*1.12,.013,l],.0095,i===0?.0125:.0078),.007)}return max(d,-y)};
const hand=curl=>(x,y,z)=>{ // points down -y, palm faces +z, thumb on +x
  let d=ell(x,y,z,0,-.048,0,.040,.050,.0165);d=smin(d,cone(x,y,z,[0,.012,0],[0,-.03,0],.024,.026),.02);for(let i=0;i<4;i++){const a=(i-1.5)*-.0195,l=[.030,.034,.032,.025][i],s=curl<.2?(i-1.5)*-.09:0;let p=[a,-.088+abs(i-1.3)*.004,0],t=curl*.55;for(let j=0;j<3;j++){const c=t,L1=l*[1,.75,.6][j],q=[p[0]+sin(s)*L1,p[1]-cos(c)*L1,p[2]+sin(c)*L1];d=smin(d,cone(x,y,z,p,q,.0098-j*.0011,.0092-j*.0012),.006);p=q;t+=curl*1.25}}
  const T=[.052+.014*(1-curl),-.052,.012+.018*curl],Q=[.058+.022*(1-curl)-.032*curl,-.082,.022+.030*curl];d=smin(d,cone(x,y,z,[.024,-.022,.004],T,.0135,.0115),.012);return smin(d,cone(x,y,z,T,Q,.0112,.0088),.006)};
const headF=(x,y,z)=>{const X=abs(x);let d=ell(x,y,z,0,.038,-.018,.079,.090,.099);d=smin(d,ell(x,y,z,0,-.040,.022,.056,.070,.066),.045);d=smin(d,ell(x,y,z,0,-.093,.066,.021,.017,.017),.028);d=smin(d,ell(X,y,z,.045,-.018,.056,.023,.017,.024),.030);d=smin(d,cone(X,y,z,[.010,.030,.086],[.050,.029,.068],.010,.009),.020);
  d=smax(d,-ell(X,y,z,.0325,.006,.099,.0195,.0125,.020),.017);d=smin(d,cone(x,y,z,[0,.024,.086],[0,-.020,.108],.0075,.0115),.016);d=smin(d,ell(X,y,z,.0125,-.026,.094,.0085,.0070,.0105),.009);d=smax(d,-ell(X,y,z,.0065,-.033,.103,.0035,.0040,.0055),.004);
  d=smin(d,ell(X,y,z,.010,-.0535,.0850,.0170,.0052,.0100),.007);d=smin(d,ell(x,y,z,0,-.0655,.0835,.0195,.0066,.0100),.007);d=smax(d,-cone(X,y,z,[0,-.0590,.0985],[.024,-.0585,.082],.0012,.0012),.004);
  const e=smax(ell(X,y,z,.081,-.002,-.008,.011,.031,.019),-ell(X,y,z,.090,.001,-.002,.008,.020,.011),.006);d=smin(d,e,.008);return smin(d,cone(x,y,z,[0,-.05,-.025],[0,-.18,-.025],.050,.052),.03)};
// bones and weights
const BN=['hip','sp','ch','nk','uaL','faL','haL','uaR','faR','haR','thL','shL','ftL','thR','shR','ftR'],mir=p=>[-p[0],p[1],p[2]];
const SEG=[[JT.hip,JT.hip,.10],[[0,1.05,0],JT.sp,.08],[[0,1.22,0],[0,1.40,0],.11],[JT.nk,JT.hd,.05],[JT.sh,JT.el,.045],[JT.el,JT.wr,.035],[JT.wr,[.60,.95,.01],.03],0,0,0,[JT.hp,JT.kn,.06],[JT.kn,JT.an,.045],[JT.an,[.11,.03,.08],.03],0,0,0];[7,8,9].forEach(i=>SEG[i]=[mir(SEG[i-3][0]),mir(SEG[i-3][1]),SEG[i-3][2]]);[13,14,15].forEach(i=>SEG[i]=[mir(SEG[i-3][0]),mir(SEG[i-3][1]),SEG[i-3][2]]);
const PIV=[JT.hip,JT.sp,JT.ch,JT.nk,JT.sh,JT.el,JT.wr,mir(JT.sh),mir(JT.el),mir(JT.wr),JT.hp,JT.kn,JT.an,mir(JT.hp),mir(JT.kn),mir(JT.an)].map(p=>V(...p));
function skinIt(geo,fix){const p=geo.attributes.position,n=p.count,I=new Uint16Array(n*4),W=new Float32Array(n*4);for(let i=0;i<n;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);if(fix!==undefined){I[i*4]=fix;W[i*4]=1;continue}
    const w=SEG.map((s,k)=>{if((k>3&&k<7||k>9&&k<13)&&x<-.004||(k>6&&k<10||k>12)&&x>.004)return 0;const d=max(cone(x,y,z,s[0],s[1],s[2],s[2])+s[2]*.45,.004);return 1/(d*d*d*d)}),o=w.map((_,k)=>k).sort((a,b)=>w[b]-w[a]).slice(0,4);let S=0;o.forEach(k=>S+=w[k]);o.forEach((k,j)=>{I[i*4+j]=k;W[i*4+j]=w[k]/S})}
  geo.setAttribute('skinIndex',new THREE.BufferAttribute(I,4));geo.setAttribute('skinWeight',new THREE.BufferAttribute(W,4));return geo}
const bodyG=[0,1].map(f=>skinIt(nets(body(f),[-.62,.03,-.22],[.62,1.56,.20],LITE?.014:.0105).done()));
const headG=nets(headF,[-.10,-.15,-.13],[.10,.14,.125],LITE?.0050:.0036),handG=[0,1].map(c=>nets(hand(c),[-.06,-.21,-.03],[.10,.045,.10],.0040)),footG=nets(foot,[-.06,-.01,-.10],[.07,.15,.19],.0052);
// pearl: soft white with colour that slides across it as you move
const PEARL=`vec3 Nn=normalize(vNormal),Vn=normalize(vViewPosition);float nz=1.-abs(dot(Nn,Vn)),cl=fb3(vP*9.+2.),t=nz*1.35+cl*.55+uH;vec3 nac=.5+.5*cos(6.283*(t+vec3(0.,.33,.67)));col=mix(col,col*(.45+.95*nac),.55)*.86+.10*nz*vec3(.8,.7,1.);ro=.26+.10*cl;hh=fb3(vP*60.)*.0004;em=col*pow(nz,3.)*.03;`;
const pearl=o=>({roughness:.28,clearcoat:.85,clearcoatRoughness:.10,iridescence:.7,iridescenceIOR:1.6,iridescenceThicknessRange:[180,420],sheen:.35,sheenColor:C('#ffd9f2'),...o});
const skinM=(c,h)=>M(PEARL,pearl({color:C(c),head:'uniform float uH;'}),'',{uH:{value:h}});
const S7=`float s7(vec2 p){float a=atan(p.x,p.y),w=6.28318/7.;a=mod(a+w*.5,w)-w*.5;p=length(p)*vec2(cos(a),abs(sin(a)));vec2 A=vec2(1.,0.),B=.46*vec2(cos(w*.5),sin(w*.5)),e=B-A;return ((p.x-A.x)*e.y-(p.y-A.y)*e.x)/length(e);}`;
const faceM=(c,h,mk,lip,paint)=>M(PEARL+`vec3 q=vP;float X=abs(q.x);float ed=length(vec2((X-.0325)/1.75,(q.y-.007)/.95));vec3 mk=${mk};float up=step(.0,q.z);
  float sh=sst(.021,.010,ed)*up+sst(.020,.0,length(vec2((X-.054)/1.8,q.y-.018)))*.9*up;col=mix(col,mk,clamp(sh,0.,1.)*.92);col=mix(col,vec3(.006),sst(.0128,.0112,ed)*up);
  float lp=sst(1.12,.95,length(vec2(q.x/.0265,(q.y+.0595)/.0135)))*step(.07,q.z);col=mix(col,${lip},lp);ro=mix(ro,.12,lp);${paint}`,pearl({color:C(c),head:'uniform float uH;'+S7}),'',{uH:{value:h}});
/* knitted wool: every stitch is a real V of yarn */
const WOOL=`float r=vA.z,c=vA.w,u=vA.x;float tw=.5+.5*sin(u*16.+vA.y*6.283*2.);vec3 a=uA,b=uB,d=uD;float kind=uK,m=0.,m2=0.;
 if(kind<.5){m=step(.5,fract(r/8.))*step(fract(r/8.),.80);m2=step(.88,fract(r/8.));}
 else if(kind<1.5){vec2 g=vec2(mod(c,14.)-7.,mod(r,14.)-7.);float l=length(g),an=atan(g.x,g.y);m=step(l,3.1+2.6*pow(.5+.5*cos(an*7.),1.5));m2=step(l,1.2);}
 else if(kind<2.5){float z=abs(mod(c+r*.0,12.)-6.);m=step(abs(mod(r+z,12.)-6.),1.6);m2=step(abs(mod(r+z+3.,12.)-6.),.6);}
 else {m=step(.5,fract(floor(c/5.)*.5+floor(r/5.)*.5));m2=step(.84,h21(vec2(floor(c/5.),floor(r/5.))))*(1.-m);}
 vec3 y=mix(mix(a,b,m),d,m2);if(r<0.)y=mix(d,a,step(.5,fract(c*.5)));float v=h21(vec2(c,r));col=y*(.74+.4*v)*(.50+.62*tw);hh=tw*.0010;ro=.95;float nz=1.-abs(dot(normalize(vNormal),normalize(vViewPosition)));em=y*pow(nz,2.5)*.05;`;
const UW='uniform vec3 uA,uB,uD;uniform float uK;';
const woolM=(a,b,d,k)=>M(WOOL,{roughness:1,sheen:1,sheenRoughness:.55,sheenColor:C(a).lerp(C('#ffffff'),.4),head:UW},'float hem=clamp((aux.z-14.)/20.,0.,1.);vec3 wv=wind(position*3.+vec3(uT*2.,0,0));transformed+=normal*(sin(uT*11.+position.y*20.+position.x*9.)*.004*hem*length(wv));',{uA:{value:C(a)},uB:{value:C(b)},uD:{value:C(d)},uK:{value:k}});
const knit=(g,f,rows,cols,r0=0,rib=false)=>{ // f(row,col) -> point on the garment, with rows running down
  for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){const u=(i+.5)/rows,v=(j+.5)/cols,P=f(u,v),dn=f(min(1.02,u+1/rows),v).sub(P),ac=f(u,v+.5/cols).sub(f(u,v-.5/cols)),n=V().crossVectors(dn,ac).normalize();const w=ac.length(),h=dn.length();ac.normalize();dn.normalize();const lift=rib&&j%2?.0028:0;
    for(const s of [-1,1]){const pt=t=>P.clone().addScaledVector(dn,(t-.5)*-h*1.75).addScaledVector(ac,s*w*(.06+.30*Math.pow(t,.8))).addScaledVector(n,.0026+lift+.0026*sin(PI*t)),Q=[0,.35,.75,1].map(pt),b=g.p.length/3;Q.forEach((c,k)=>{const t=Q[min(3,k+1)].clone().sub(Q[max(0,k-1)]).normalize(),x=V().crossVectors(n,t).normalize(),y=V().crossVectors(t,x),r=w*.235*[.65,1,1,.6][k];for(let m=0;m<=4;m++){const a=m/4*TAU,ca=cos(a),sa=sin(a);g.p.push(c.x+(x.x*ca+y.x*sa)*r,c.y+(x.y*ca+y.y*sa)*r,c.z+(x.z*ca+y.z*sa)*r);g.n.push(x.x*ca+y.x*sa,x.y*ca+y.y*sa,x.z*ca+y.z*sa);g.a.push(k/3,m/4,r0+i,j);if(k<3&&m<4){const e=b+k*5+m;g.i.push(e,e+1,e+5,e+5,e+1,e+6)}}})}}};
const lat=(f,a,b)=>{const T=[];for(let i=0;i<=a;i++)for(let j=0;j<b;j++)T.push(f(i/a,j/b));return (u,v)=>{const x=clamp(u)*a,y=mod(v,1)*b,i=min(a-1,floor(x)),j=floor(y)%b,k=(j+1)%b,p=x-i,q=y-floor(y);return T[i*b+j].clone().multiplyScalar((1-p)*(1-q)).addScaledVector(T[i*b+k],(1-p)*q).addScaledVector(T[i*b+b+j],p*(1-q)).addScaledVector(T[i*b+b+k],p*q)}};
const garment=fem=>{const F=body(fem,1),cast=(ax,dir,e)=>{let t=.02;for(let i=0;i<40;i++){const d=F(ax.x+dir.x*t,ax.y+dir.y*t,ax.z+dir.z*t);if(d>e-.0005&&d<e+.001)break;t+=(e-d)*.85;if(t>.4)break}return ax.clone().addScaledVector(dir,t)};
  const g=new G(),lin=new G(),col=LITE?56:80,cl=LITE?34:46;
  const trunk=(u,v)=>{const y=mix(1.035,.865,u),a=v*TAU;return cast(V(0,y,-.005),V(cos(a),0,-sin(a)),.012+.010*u)};
  knit(g,(u,v)=>{const y=mix(1.062,1.035,u),a=v*TAU;return cast(V(0,y,-.005),V(cos(a),0,-sin(a)),.009)},3,col,-3,true);knit(g,lat(trunk,10,96),LITE?11:15,col);lin.grid(8,40,(u,v)=>trunk(u,v).multiply(V(.985,1,.985)));
  for(const s of [-1,1]){const leg=lat((u,v)=>{const y=mix(.905,.655,u),a=v*TAU,ax=V(s*(.093+.006*u),y,.002+.008*u),dr=V(cos(a),0,-sin(a)),p=cast(ax,dr,.012+.026*u*u+.004*sin(a*5+u*3)*u);if(p.x*s<.005)p.copy(ax).addScaledVector(dr,(s*.005-ax.x)/dr.x);return p},14,72);knit(g,leg,LITE?16:22,cl,14);lin.grid(10,24,(u,v)=>{const p=leg(u,v),x=s*(.093+.006*u);return V(x+(p.x-x)*.95,p.y,.005+(p.z-.005)*.95)});knit(g,(u,v)=>leg(1,v).add(V(0,-.028*u,0)),3,cl,-3,true)}
  // drawstring
  for(const s of [-1,1])g.tube([V(s*.006,1.046,.112),V(s*.026,1.03,.121),V(s*.020,.985,.126),V(s*.030,.935,.128)],.0036,14,6,(u,v)=>[u*30,v,-2,0]);for(const s of [-1,1])g.ball(V(s*.030,.928,.129),.008,7,9,(u,v)=>[u*4,v,-2,0]);
  const sg=skinIt(g.done());let top=null;if(fem){const t=new G(),q=lat((u,v)=>{const a=v*TAU;return cast(V(0,mix(1.375,1.232,u),-.005),V(cos(a),0,-sin(a)),.007)},10,96);knit(t,q,LITE?10:13,col,0);knit(t,(u,v)=>q(1,v).add(V(0,-.02*u,0)),2,col,-3,true);for(const s of [-1,1])t.tube([V(s*.085,1.375,.085),V(s*.105,1.455,.02),V(s*.095,1.44,-.06),V(s*.07,1.36,-.098)],.006,20,7,(u,v)=>[u*30,v,-2,0]);top=skinIt(t.done(),2)}return [sg,top,skinIt(lin.done())]};
const wearG=[garment(0),garment(1)];
/* stitched yarn hair: plied strands, each one a small chain that swings, drags in the wind and bounces off the skull */
const NN=9,SK=LITE?70:118,PPL=5,HS=PPL*SK,hp=new Float32Array(HS*NN*4),hpp=new Float32Array(HS*NN*3),hTex=new THREE.DataTexture(hp,NN,HS,THREE.RGBAFormat,THREE.FloatType);hTex.needsUpdate=true;
const hairM=M(`float tw=.5+.5*sin(vA.x*150.+vA.y*6.283+vA.z*3.14);vec3 b=vC;col=b*(.55+.65*tw)*(.72+.4*vA.x);hh=tw*.0012;ro=.9;float nz=1.-abs(dot(normalize(vNormal),normalize(vViewPosition)));em=b*pow(nz,2.)*.06;`,
 {head:'varying vec3 vC;',sheen:1,sheenRoughness:.5,sheenColor:C('#ffffff'),vhead:`uniform highp sampler2D uHair;attribute vec4 hs;varying vec3 vC;attribute vec3 hc;
 vec3 nd(float i){return texelFetch(uHair,ivec2(int(clamp(i,0.,${NN-1}.)),int(hs.x)),0).xyz;}vec3 cr(float u){float k=u*${NN-1}.,i=min(floor(k),${NN-2}.),f=k-i;vec3 a=nd(i-1.),b=nd(i),c=nd(i+1.),d=nd(i+2.);return .5*(2.*b+(c-a)*f+(2.*a-5.*b+4.*c-d)*f*f+(3.*b-a-3.*c+d)*f*f*f);}`},
 `vC=hc;{float u=aux.x;vec3 p=cr(u),t=normalize(cr(min(u+.03,1.))-cr(max(u-.03,0.))+1e-5),x=normalize(cross(t,abs(t.y)<.9?vec3(0,1,0):vec3(1,0,0))),y=cross(t,x);float a=u*hs.z+aux.z*3.14159,c=u*hs.w+hs.x,R=hs.y*(1.-.45*sst(.82,1.,u));vec3 pc=p+(x*cos(c)+y*sin(c))*step(.01,hs.w)*.013*sst(0.,.2,u)+(x*cos(a)+y*sin(a))*R*.55;
  vec3 nn=x*cos(aux.y*6.28318)+y*sin(aux.y*6.28318);transformed=pc+nn*R*.62;
 #ifndef IS_DEPTH
  vNormal=normalize(normalMatrix*nn);
 #endif
 }`,{uHair:{value:hTex}});
const TG=new Float32Array(NN*4),hsA=new Float32Array(HS*4),hcA=new Float32Array(HS*3),folk=[],qT=new THREE.Quaternion(),mB=new THREE.Matrix4();
const goldM=M('float s=n2(vP.xz*900.);ro=.16+.12*s;',{color:C('#ffc04a'),metalness:1,roughness:.2,envMapIntensity:2.2}),leatherM=M('vec3 b=vor(vec2(vA.x*40.,vA.y*70.));hh=-sst(.10,.0,b.y-b.x)*.0010;col*=.8+.4*b.z;',{color:C('#140d12'),roughness:.42,clearcoat:.3}),chromeM=M('ro=.09;',{color:C('#d9dcec'),metalness:1,envMapIntensity:2.4});
const basis=(a,b,c)=>new THREE.Quaternion().setFromRotationMatrix(mB.makeBasis(a,b,c));
const limbQ=(r0,h0,d,h)=>{const A=basis(r0,h0,V().crossVectors(r0,h0)),B=basis(d,h,V().crossVectors(d,h));return B.multiply(A.invert())};
const handQ=(d,palm)=>{const y=d.clone().multiplyScalar(-1).normalize(),z=palm.clone().addScaledVector(y,-palm.dot(y)).normalize();return basis(V().crossVectors(y,z),y,z)};
class Person{
  constructor(o){Object.assign(this,o);this.id=folk.length;folk.push(this);const f=o.fem?1:0,grp=()=>{const g=new THREE.Group();g.matrixAutoUpdate=false;scene.add(g);return g};
    this.B=PIV.map(()=>{const b=new THREE.Bone();b.matrixAutoUpdate=false;return b});this.sk=new THREE.Skeleton(this.B,PIV.map(p=>new THREE.Matrix4().makeTranslation(-p.x,-p.y,-p.z)));
    const skin=skinM(o.skin,o.hue),put=(g,m)=>{const e=mesh(g,m,scene,{skin:true});e.bind(this.sk,new THREE.Matrix4());e.bindMode='detached';e.frustumCulled=false;return e};
    this.parts=[put(bodyG[f],skin)];const W=woolM(...o.wool);this.parts.push(put(wearG[f][0],W));if(f)this.parts.push(put(wearG[f][1],W));this.parts.slice(1).forEach(e=>{e.castShadow=false;e.layers.set(1)});
    this.parts.push(put(wearG[f][2],M('ro=1.;',{color:C(o.wool[0]).multiplyScalar(.45)})));                 // a plain lining: it casts the shadow and shows in the reflection
    // head, eyes, lids, lashes
    const H=this.head=grp(),hg=new G().add(headG);mesh(hg.done(),faceM(o.skin,o.hue,o.makeup,o.lip,o.paint||''),H);const e=new G(),ld=new G(),la=new G();for(const s of [-1,1]){const c=V(s*.0325,.0065,.0735);eyeball(e,c,.0152,V(s*.05,-.02,1));
      ld.grid(10,18,(u,v)=>{const a=mix(.02,1.16,u),b=v*TAU;return c.clone().add(V(sin(a)*cos(b),cos(a),sin(a)*sin(b)*1.02).applyAxisAngle(V(1,0,0),.42).multiplyScalar(.0163))},()=>[0,0,0,0]);
      for(let i=0;i<11;i++){const q=i/10-.5,p=c.clone().add(V(q*.0285,.0035-.012*q*q*4*.4,.0165-.026*q*q*2)),t=p.clone().add(V(q*.013+s*.005,.0085+.003*s*q,.010));la.tube([p,p.clone().lerp(t,.55).add(V(0,-.0012,.0015)),t],u=>.00075*(1-u*.85),5,5)}
      for(let i=0;i<26;i++){const q=i/25,p=V(s*mix(.012,.058,q),.0285+.0085*sin(q*2.5)-.004*q,.0965-.034*q*q-.004*q);la.tube([p,p.clone().add(V(s*.0065,.0022-.004*q,.0012)),p.clone().add(V(s*.012,.0018-.006*q,-.001))],.00085*(1.1-q*.6),4,4)}}
    mesh(e.done(),tint(eyeM,o.iris),H);mesh(ld.done(),M(PEARL+'col=mix(col,vec3(.01),.0);',pearl({color:C(o.lid),head:'uniform float uH;'}),'',{uH:{value:o.hue}}),H);mesh(la.done(),M('ro=.7;',{color:C('#0a0608')}),H);
    const au=new G();for(const s of [-1,1]){au.grid(28,7,(u,v)=>{const a=u*TAU,b=v*TAU,R0=o.fem?.024:.011;return V(s*.087+s*.0,-.034-R0+(R0+.0016*cos(b))*cos(a),-.004+(R0+.0016*cos(b))*sin(a)).add(V(sin(b)*.0016,0,0))})}
    if(o.shades){const len=new G();for(const s of [-1,1]){const c=V(s*.0345,.004,.1085),R0=o.shades==='star'?a=>{const w=TAU/7,k=abs(((a/w)%1+1)%1-.5)*2;return .0215+.0125*Math.pow(k,1.25)}:a=>.0255*(1+.12*cos(a*2)-.10*sin(a)),P=(a,k)=>{const r=R0(a)*k,x=cos(a)*r*1.06,y=sin(a)*r;return c.clone().add(V(x,y,-.55*x*x*20*.6-s*x*.25-.0+(1-k*k)*.004))};
        len.grid(8,70,(u,v)=>P(PI/2+v*TAU,u*.99),(u,v)=>[u,v,0,0],1);const rim=[];for(let i=0;i<=84;i++)rim.push(P(PI/2+i/84*TAU,1));au.tube(rim,.0019,150,6);au.tube([P(s>0?0:PI,1),V(s*.079,.010,.070),V(s*.086,.010,.0),V(s*.088,-.008,-.03)],.0015,24,6)}au.tube([V(-.013,.008,.1085),V(0,.013,.1125),V(.013,.008,.1085)],.0018,12,6);
      mesh(len.done(),M(`ro=.05;float k=clamp(vA.x,0.,1.);col=mix(${o.lens[0]},${o.lens[1]},sst(-.02,.03,vP.y));`,{metalness:.9,envMapIntensity:3,clearcoat:1,iridescence:.8}),H)}
    mesh(au.done(),goldM,H);
    // chains round the neck, studded wristbands, rings, ankle yarn
    const N=this.chest=grp(),ch=new G();for(let c=0;c<2;c++){const n=[54,72][c],dr=[.045,.105][c],R1=[.078,.093][c];for(let i=0;i<n;i++){const a=i/n*TAU,F=sin(a)>0?1:0,x=cos(a)*R1*1.05,z=sin(a)*R1-.012+.028*max(0,sin(a))*c+.012,y=.205-(dr+.02)*Math.pow(max(0,sin(a)),1.6)-.018*(1-sin(a))*.0;const dz=c?.018:.0;const p=V(x,y-.02*c*F,z+dz*F+(sin(a)>0?.018*sin(a):0));const q=new THREE.Quaternion().setFromEuler(new THREE.Euler(i%2?PI/2:0,-a,0));ch.add(LINK,mtx(p,q,1))}}
      const pc=V(0,.205-.125-.052,.118+(f?.022:0));ch.grid(1,14,(u,v)=>{const a=PI/2+v*TAU,r=u*((round(v*14)%2)?.011:.024);return pc.clone().add(V(cos(a)*r,sin(a)*r,(1-u)*.007))},()=>[0,0,0,0],1);
    mesh(ch.done(),goldM,N);
    this.hands=[0,1].map(i=>{const g=grp(),k=(o.grip??[0,0])[i];mesh(handG[k].done(),skin,g);const w=new G(),t=new G();w.grid(1,28,(u,v)=>{const a=v*TAU;return V(cos(a)*.034,.048-u*.042,sin(a)*.031)},(u,v)=>[u,v,0,0]);w.grid(2,28,(u,v)=>{const a=v*TAU;return V(cos(a)*(.030+.005*sin(u*PI)),.049,sin(a)*(.027+.005*sin(u*PI)))});mesh(w.done(),leatherM,g);for(let r=0;r<2;r++)for(let j=0;j<11;j++){const a=(j+r*.5)/11*TAU,p=V(cos(a)*.035,.037-r*.020,sin(a)*.032),d=V(cos(a),0,sin(a));t.tube([p,p.clone().addScaledVector(d,.004),p.clone().addScaledVector(d,.0085)],u=>.0052*(1-u*.95),4,4)}
      if(!k)t.grid(22,6,(u,v)=>{const a=u*TAU,b=v*TAU;return V(.0098-.0000+(.0103+.0018*cos(b))*cos(a),-.108+.0024*sin(b),(.0103+.0018*cos(b))*sin(a))});mesh(t.done(),goldM,g);return g});
    this.feet=[0,1].map(i=>{const g=grp();mesh(footG.done(),skin,g);const y=new G();for(let k=0;k<3;k++){const pts=[];for(let j=0;j<=40;j++){const a=j/40*TAU,b=a*9+k*TAU/3;pts.push(V(cos(a)*(.036+.004*cos(b)),.115+.004*sin(b),-.018+sin(a)*(.037+.004*cos(b))))}y.tube(pts,.0042,80,6,(u,v)=>[u*60,v,-2,0])}mesh(y.done(),W,g);return g});
    this.initHair();this.w=PIV.map(()=>({p:V(),q:new THREE.Quaternion()}))}
  set(i,p,q){this.w[i].p.copy(p);this.w[i].q.copy(q);this.B[i].matrixWorld.compose(p,q,V(1,1,1))}
  // P: hip, q (hips), tw (chest twist), hq (head, world), h:[L,R] wrists, f:[L,R] ankles, fq, pole for elbows and knees
  pose(P){const at=(i,j)=>this.w[i].p.clone().add(PIV[j].clone().sub(PIV[i]).applyQuaternion(this.w[i].q)),qc=P.q.clone().multiply(P.tw);this.set(0,P.hip,P.q);this.set(1,at(0,1),P.q.clone().slerp(qc,.5));this.set(2,at(1,2),qc);this.set(3,at(2,3),P.hq);
    const solve=(S,T,a,b,pole)=>{const d=T.clone().sub(S);let l=d.length();const m=(a+b)*.9985;if(l>m)l=m;d.normalize();const c=(a*a+l*l-b*b)/(2*a*l),h=sqrt(max(0,1-c*c)),p=pole.clone().addScaledVector(d,-pole.dot(d)).normalize();return [S.clone().addScaledVector(d,a*c).addScaledVector(p,a*h),S.clone().addScaledVector(d,l)]};
    for(let s=0;s<2;s++){const k=4+s*3,S=at(2,k),sg=s?-1:1;if(P.free){       // keep a loose arm where a shoulder can take it: out to the side or in front, never folded behind the back
        const d=P.h[s].clone().sub(S).applyQuaternion(qc.clone().invert());d.z=max(d.z,-.16);d.x=sg*max(sg*d.x,mix(.30,-.05,ss(-.05,.30,d.z)));P.h[s]=d.clampLength(.36,.522).applyQuaternion(qc).add(S)}
      const [E,H]=solve(S,P.h[s],LU,LF,P.ep[s]),r0=PIV[k+1].clone().sub(PIV[k]).normalize(),r1=PIV[k+2].clone().sub(PIV[k+1]).normalize(),h0=V().crossVectors(r0,V(0,0,1)).normalize(),u=E.clone().sub(S).normalize(),l=H.clone().sub(E).normalize(),h=V().crossVectors(u,l).normalize();
      this.set(k,S,limbQ(r0,h0,u,h));const h1=V().crossVectors(r1,V(0,0,1)).normalize(),fq=limbQ(r1,h1,l,h);this.set(k+1,E,fq);this.set(k+2,H,fq);const hq=P.hqs?.[s]||handQ(l,P.palm?.[s]||V().crossVectors(h,l).multiplyScalar(1));this.hands[s].matrix.compose(H,hq,V(s?-1:1,1,1));this.hands[s].matrixWorldNeedsUpdate=true}
    for(let s=0;s<2;s++){const k=10+s*3,S=at(0,k),[K,A]=solve(S,P.f[s],LT,LS1,P.kp[s]),r0=PIV[k+1].clone().sub(PIV[k]).normalize(),r1=PIV[k+2].clone().sub(PIV[k+1]).normalize(),z=V(0,0,-1),u=K.clone().sub(S).normalize(),l=A.clone().sub(K).normalize(),h=V().crossVectors(u,l).normalize();
      this.set(k,S,limbQ(r0,V().crossVectors(r0,z).normalize(),u,h));this.set(k+1,K,limbQ(r1,V().crossVectors(r1,z).normalize(),l,h));this.set(k+2,A,P.fq[s]);this.feet[s].matrix.compose(A.clone().add(V(0,-.085,.02).applyQuaternion(P.fq[s])),P.fq[s],V(s?-1:1,1,1));this.feet[s].matrixWorldNeedsUpdate=true}
    this.head.matrix.compose(at(3,3).add(V(...JT.hd).sub(PIV[3]).applyQuaternion(P.hq)),P.hq,this.fem?V(.955,.965,.97):V(1.03,1.01,1.02));this.head.matrixWorldNeedsUpdate=true;this.chest.matrix.compose(this.w[2].p,qc,V(1,1,1));this.chest.matrixWorldNeedsUpdate=true;
    this.eye=V(0,0,.09).applyMatrix4(this.head.matrix)}
  initHair(){const o=this,st=o.hair,b=this.id*SK;this.st=[];const cap=new G(),in_=(x,y,z)=>st==='mohawk'?abs(x)<.024&&(y>.05||z<-.02)&&y>-.05:y>(z>0?.062-.0*z:-.052)&&!(z>.035&&y<.088);
    cap.grid(40,60,(u,v)=>{const a=u*2.25,b=v*TAU,d=V(sin(a)*cos(b),cos(a),-sin(a)*sin(b)),q=V(d.x*.0812,.038+d.y*.0925,-.018+d.z*.1015),ok=in_(q.x,q.y-.006,q.z-.006);return ok?q:q.multiplyScalar(.80)},(u,v)=>[u*.9,v*30,0,0]);
    const cm=M('float tw=.5+.5*sin(vA.x*420.+sin(vA.y*6.28)*2.);col*=.35+.5*tw;hh=tw*.002;ro=1.;',{color:C(o.hc[0])});mesh(cap.done(),cm,this.head);
    for(let i=0,k=0;i<SK;k++){const y=1-2*(k+.5)/(SK*(st==='mohawk'?9:1.72)),r=sqrt(max(0,1-y*y)),a=k*2.39996;if(y<-.98){k=-1;continue}const d=V(r*cos(a),y,r*sin(a)),p=V(d.x*.0805,.038+d.y*.0915,-.018+d.z*.1005);if(!in_(p.x,p.y,p.z)&&k<SK*9)continue;
      const n=V(d.x/.079,d.y/.09,d.z/.099).normalize(),row=b+i,len={long:rnd(.40,.56),mohawk:.15+.09*sin(clamp((p.z+.11)/.2)*PI),dreads:rnd(.30,.44),curls:rnd(.13,.19),shag:p.z<-.05?rnd(.30,.40):rnd(.14,.24)}[st],rad={long:.0058,mohawk:.0060,dreads:.0092,curls:.0056,shag:.0056}[st],T=[];
      for(let j=0;j<NN;j++){const u=j/(NN-1),q=p.clone(),side=Math.sign(p.x||1);if(st==='mohawk')q.addScaledVector(V(n.x*.25+rnd(-.05,.05),n.y+.35,n.z*.8).normalize(),len*u);else if(st==='curls')q.addScaledVector(n.clone().add(V(rnd(-.15,.15),.10,rnd(-.15,.15))).normalize(),len*u);
        else{const o1=n.clone().multiplyScalar(.030*sin(min(1,u*3)*PI/2)+.018*u),s2=min(1,u*len/.10);q.add(o1).add(V(side*.035*s2*(p.z>-.03?1:.3),0,-.045*s2*(p.z>.0?1:.3)));q.y-=max(0,u*len-.045*(1+n.y))*.98}T.push(q)}
      const L1=len/(NN-1);this.st.push({row,T,L:L1,k:{mohawk:.38,curls:.20}[st]||0});hsA.set([row,rad*rnd(.9,1.1),len/rad*.55,{long:st==='long'?9:0,curls:17,dreads:0,shag:6,mohawk:0}[st]],row*4);const c=C(o.hc[i%o.hc.length]).multiplyScalar(rnd(.85,1.15));hcA.set([c.r,c.g,c.b],row*3);i++}
    this.fresh=true}
  simHair(dt,t){const M4=this.head.matrix,c=V(0,.036,-.016).applyMatrix4(M4),c2=V(0,-.10,-.02).applyMatrix4(M4),c3=this.w[2].p.clone().add(V(0,.13,-.01).applyQuaternion(this.w[2].q)),tg=V(),W=wind(c.x,c.y,c.z,t),sub=2,h=dt/sub;let far=this.fresh;if(this.lc&&this.lc.distanceTo(c)>1.2)far=true;this.lc=c.clone();this.fresh=false;
    for(const s of this.st){const o=s.row*NN;if(far)for(let j=0;j<NN;j++){tg.copy(s.T[j]).applyMatrix4(M4);const a=(o+j)*4,b=(o+j)*3;hp[a]=hpp[b]=tg.x;hp[a+1]=hpp[b+1]=tg.y;hp[a+2]=hpp[b+2]=tg.z}
      for(let j=0;j<NN;j++){tg.copy(s.T[j]).applyMatrix4(M4);TG[j*4]=tg.x;TG[j*4+1]=tg.y;TG[j*4+2]=tg.z;TG[j*4+3]=n2(j*.6+s.row*.37,t*3.1+s.row)-.5}
      for(let q=0;q<sub;q++){for(let j=0;j<NN;j++){const a=(o+j)*4,b=(o+j)*3;tg.x=TG[j*4];tg.y=TG[j*4+1];tg.z=TG[j*4+2];if(j<2){const k=(q+1)/sub;hp[a]+=(tg.x-hp[a])*k;hp[a+1]+=(tg.y-hp[a+1])*k;hp[a+2]+=(tg.z-hp[a+2])*k;hpp[b]=hp[a];hpp[b+1]=hp[a+1];hpp[b+2]=hp[a+2];continue}
          const st=s.k?s.k*(1-.7*j/NN):j===2?.16:j===3?.03:0,g=TG[j*4+3];for(let e=0;e<3;e++){const x=hp[a+e],v=clamp((x-hpp[b+e])/h,-9,9),w=(e?e===1?W.y:W.z:W.x)*2.4+g*(e===1?1.2:2.6);let nv=(v+(e===1?-9.8:0)*h+w*4.2*h)/(1+4.2*h);hpp[b+e]=x;hp[a+e]=x+nv*h;const T1=e?e===1?tg.y:tg.z:tg.x;hp[a+e]+=(T1-hp[a+e])*st}}
        for(let it=0;it<2;it++)for(let j=1;j<NN;j++){const a=(o+j)*4,b=a-4;let x=hp[a]-hp[b],y=hp[a+1]-hp[b+1],z=hp[a+2]-hp[b+2],l=hypot(x,y,z)+1e-9;const k=s.L/l;if(j>1){hp[a]=hp[b]+x*k;hp[a+1]=hp[b+1]+y*k;hp[a+2]=hp[b+2]+z*k}
          if(j>1)for(const [C0,R0] of [[c,.108],[c2,.066],[c3,.125]]){x=hp[a]-C0.x;y=hp[a+1]-C0.y;z=hp[a+2]-C0.z;l=hypot(x,y,z);if(l<R0){const f=R0/l;hp[a]=C0.x+x*f;hp[a+1]=C0.y+y*f;hp[a+2]=C0.z+z*f}}}}}}
}
const LINK=new G().grid(14,6,(u,v)=>{const a=u*TAU,b=v*TAU,r=.0052+.0015*cos(b);return V(cos(a)*r*.75,sin(a)*r*1.25,.0015*sin(b))});
const HM=mk=>`vec3(${mk})`;
const crew=[
 {fem:1,skin:'#f3e3e4',hue:.10,hair:'long',hc:['#ff3fa0','#ff7ac2','#b01ce0'],wool:['#1b1140','#ff4fa3','#ffd84a',1],makeup:HM('.55,.02,.42'),lip:HM('.42,.004,.10'),lid:'#a8408f',iris:'#39d6c0',paint:''},
 {fem:0,skin:'#e9dfe9',hue:.42,hair:'mohawk',hc:['#19e3c2','#0fb6ff','#e6ff3a'],wool:['#e8372c','#fff0d6','#141018',3],makeup:HM('.02,.02,.03'),lip:HM('.20,.03,.07'),lid:'#241a2c',iris:'#ffb52e',paint:'float sp=s7((q.xy-vec2(.0325,.006))/.043);float pm=sst(.03,-.03,sp)*step(.04,q.z)*sst(.0128,.0135,ed);col=mix(col,mix(vec3(.85,.01,.05),vec3(1.,.55,.02),sst(.03,-.03,q.y)),pm);'},
 {fem:0,skin:'#d8c6c9',hue:.70,hair:'dreads',hc:['#5a2bd8','#2a1470','#ff8a1f'],wool:['#ffb21f','#12645c','#fff4dc',2],makeup:HM('.05,.03,.25'),lip:HM('.22,.04,.08'),lid:'#3b2a78',iris:'#b8ff5a',shades:'aviator',lens:['vec3(1.,.25,.02)','vec3(.45,.02,.55)'],paint:''},
 {fem:1,skin:'#efe0d8',hue:.25,hair:'curls',hc:['#ff9a1e','#ff5a1e','#ffd23a'],wool:['#0e7a86','#ff7a3c','#fff3df',0],makeup:HM('.0,.35,.45'),lip:HM('.55,.02,.01'),lid:'#1f8fa8',iris:'#ff5ad2',shades:'star',lens:['vec3(.1,.9,1.)','vec3(.9,.1,.8)'],grip:[1,1],paint:''},
 {fem:0,skin:'#e4dcec',hue:.88,hair:'shag',hc:['#f4f0ff','#cbbcff','#ffffff'],wool:['#151019','#9a5cff','#e9ff4a',1],makeup:HM('.02,.02,.05'),lip:HM('.16,.02,.10'),lid:'#201830',iris:'#58b7ff',grip:[1,1],paint:'float zz=abs(q.x+.036+.010*(abs(mod(q.y*42.,2.)-1.)-.5))-.0045*sst(-.075,-.02,q.y);col=mix(col,vec3(.45,.10,1.),sst(.0012,-.0008,zz)*step(.03,q.z)*step(-.07,q.y)*step(q.y,.055)*sst(.0128,.0135,ed));'}
].map(o=>new Person(o));
{const b=new G();for(const k of [0,1])b.grid(LITE?18:28,5,(u,v)=>V(u,v,k),(u,v)=>[u,v,k,0],-1);const g=b.done(),ig=new THREE.InstancedBufferGeometry();ig.index=g.index;for(const k in g.attributes)ig.setAttribute(k,g.attributes[k]);ig.setAttribute('hs',new THREE.InstancedBufferAttribute(hsA,4));ig.setAttribute('hc',new THREE.InstancedBufferAttribute(hcA,3));ig.instanceCount=HS;const e=mesh(ig,hairM);e.frustumCulled=false}
const simAll=(dt,t)=>{for(const p of folk)p.simHair(min(dt,.033),t);hTex.needsUpdate=true};
/* ===== 7. BOARDS, JET SKIS AND TRICKS ===== */
await step('Shaping the boards');
const LOGOFN=S7;
const boardM=(k,a,b,c)=>M(`vec2 p=vP.xz;float top=step(0.,vA.y),X=abs(p.x),z=p.y,w=vA.w;vec3 a=uA,b=uB,d=uD;float wv=fb2(p*vec2(4.,2.2)+3.);
  ${k===0?'float s=sin((length(p-vec2(.05,.35))*9.+wv*7.));col=mix(a,b,sst(-.12,.12,s));col=mix(col,d,sst(.80,.92,s));':k===1?'float an=atan(p.x,p.y-.30),r=length(p-vec2(0,.30));float ray=sst(-.1,.1,sin(an*14.+r*2.));col=mix(a,b,ray*.85);float st=s7((p-vec2(0,.30))/.19);col=mix(col,vec3(.008),sst(.06,.02,st-.13));col=mix(col,vec3(.95),sst(.02,-.02,st));vec2 e=vec2(X-.021,z-.315)/vec2(.0095,.026);col=mix(col,vec3(.008),sst(1.1,.9,length(e)));':'float f=z+.55+.20*sin(p.x*22.)+.30*wv;col=mix(d,mix(b,a,sst(-.1,.75,f)),sst(-.18,-.10,f-.1));float ck=step(.5,fract(p.x*9.))*2.-1.;ck*=step(.5,fract(z*9.))*2.-1.;col=mix(col,mix(vec3(.01),vec3(.95),step(0.,ck)),sst(.42,.43,z));'}
  col=mix(col,vec3(.55,.36,.18)*(.7+.5*n2(vec2(X*900.,z*6.))),sst(.0050,.0038,X)*step(-1.,k0));float rail=sst(.030,.026,w-X)*sst(.022,.026,w-X);col=mix(col,vec3(.01),rail);if(top<.5)col=mix(col,vec3(.93,.92,.95),.35);
  float wx=top*sst(-.62,-.50,z)*sst(.42,.25,z)*sst(.03,.06,w-X);vec3 v=vor(p*46.);float lump=wx*sst(.42,.18,v.x)*(.4+.6*v.z);hh=lump*.0030+n2(p*420.)*.00012;col=mix(col,vec3(.93,.93,.95),lump*.42);ro=mix(.07,.55,lump);
  float pad=top*sst(-.42,-.425,z)*sst(-.80,-.79,z)*sst(.045,.05,w-X);if(pad>0.){vec2 g=abs(fract(mat2(.7,.7,-.7,.7)*p*62.)-.5);float dm=sst(.10,.2,min(g.x,g.y));col=mix(col,vec3(.020,.020,.028)+d*.12*dm,pad);ro=mix(ro,.85,pad);hh=mix(hh,dm*.0022,pad);}
  col*=1.-.25*step(0.,-top);`.replace('step(-1.,k0)','1.'),{roughness:.08,clearcoat:1,clearcoatRoughness:.03,envMapIntensity:1.5,head:'uniform vec3 uA,uB,uD;'+S7},'',{uA:{value:C(a)},uB:{value:C(b)},uD:{value:C(c)}});
const BT=[[.96,.115,.004,.004,.004],[.90,.085,.070,.014,.014],[.70,.038,.170,.026,.022],[.40,.010,.236,.031,.026],[.05,.0,.255,.032,.027],[-.35,.002,.236,.030,.024],[-.65,.016,.186,.024,.018],[-.86,.036,.115,.015,.012],[-.95,.050,.070,.008,.007],[-.96,.052,.003,.003,.003]];
function surfboard(k,...c){const g=new G(),o=new THREE.Group();o.matrixAutoUpdate=false;loft(g,BT,90,40,(u,v)=>[u,sin(v*TAU),0,row(BT,u)[2]],.62);const m=boardM(k,...c);mesh(g.done(),m,o);const f=new G();for(const [x,z,h,a] of [[-.125,-.60,.115,-.05],[.125,-.60,.115,.05],[0,-.78,.105,0]])f.grid(12,14,(u,v)=>{const b=v*TAU,ch=.062*(1-u*.78),p=V(x+a*u*.6,-.012-h*u,z-.075*u*u);return p.add(V(sin(b)*.0045*(1-u*.7),0,cos(b)*ch))},(u,v)=>[u,v,0,0]);
  mesh(f.done(),M('float w=n2(vP.xz*60.);col=mix(col,col*2.+.1,sst(.45,.5,fract(vA.x*3.+w*.2))*.4);ro=.12;',{color:C(c[1]),clearcoat:1}),o);scene.add(o);return o}
/* jet skis */
const HT=[[1.30,.42,.02,.02,.02],[1.20,.34,.14,.10,.10],[.95,.24,.30,.15,.20],[.55,.20,.43,.14,.25],[0,.20,.48,.13,.26],[-.6,.20,.48,.12,.24],[-1.02,.20,.45,.11,.20],[-1.10,.20,.42,.09,.17],[-1.11,.20,.01,.01,.01]],DK=[[1.10,.44,.05,.02,.05],[.92,.44,.17,.12,.12],[.68,.46,.24,.22,.18],[.42,.47,.25,.30,.2],[.20,.46,.22,.29,.2],[.06,.42,.17,.12,.16],[.02,.40,.10,.02,.1]],STT=[[.14,.60,.05,.03,.1],[.04,.60,.11,.10,.25],[-.25,.56,.14,.10,.28],[-.60,.55,.16,.11,.28],[-.92,.57,.15,.10,.28],[-1.02,.52,.08,.04,.2]];
function jetski(a,b,c,kind){const o=new THREE.Group();o.matrixAutoUpdate=false;const hu=new G(),dk=new G(),se=new G(),bk=new G(),cr=new G();
  loft(hu,HT,70,56,(u,v)=>[u,sin(v*TAU),0,0],.62);loft(dk,DK,46,44,(u,v)=>[u,sin(v*TAU),1,0],.80);
  // chine rails, rubber bumper, footwells with ribbed mats, air scoops
  for(const s of [-1,1]){bk.tube([0,.1,.25,.45,.65,.85,.97].map(u=>{const r=row(HT,u);return V(s*(r[2]+.004),r[1]-.012,r[0]+(u?0:.012))}),[.020,.030],60,10,(u,v)=>[u,v,0,0]);dk.grid(16,8,(u,v)=>{const r=row(DK,.18+u*.5),a=mix(-.1,.62,v);return V(s*(r[2]*Math.pow(cos(a),.8)+.018*sin(u*PI)*sin(v*PI)),r[1]+r[3]*Math.pow(max(0,sin(a)),.8),r[0])},()=>[.5,.5,2,0]);
    bk.grid(30,8,(u,v)=>V(s*mix(.20,.40,v),.325+.012*pow2(sin(u*50))*sin(v*PI)-.02*sin(v*PI),mix(.0,-1.0,u)),(u,v)=>[u,v,1,0]);cr.tube([V(s*.30,.60,.60),V(s*.335,.585,.35),V(s*.33,.57,.12)],.010,20,7);}
  loft(se,STT,44,36,(u,v)=>[u,sin(v*TAU),v,0],.72);
  // steering: pole, bars, grips, levers, gauge, mirrors, tow hook, jet nozzle
  bk.tube([V(0,.66,.34),V(0,.80,.26),V(0,.90,.20)],[.075,.055],14,16);cr.tube([V(-.36,.93,.10),V(-.22,.955,.17),V(0,.935,.19),V(.22,.955,.17),V(.36,.93,.10)],.0125,40,10);for(const s of [-1,1]){bk.tube([V(s*.235,.953,.165),V(s*.375,.927,.094)],(u,v)=>.0195+.0022*pow2(sin(u*55)),44,12,(u,v)=>[u,v,2,0]);bk.ball(V(s*.378,.926,.092),.026,8,12);cr.tube([V(s*.22,.95,.19),V(s*.28,.945,.215),V(s*.36,.925,.165)],.006,14,7);
    bk.tube([V(s*.26,.72,.46),V(s*.34,.80,.44)],.012,6,8);dk.ball(V(s*.38,.83,.43),[.075,.045,.028],12,18,()=>[.5,.8,1,0]);cr.ball(V(s*.38,.83,.405),[.062,.035,.008],8,18)}
  bk.ball(V(0,.925,.225),[.10,.035,.065],10,18);cr.tube([V(-.07,.35,-1.12),V(0,.36,-1.19),V(.07,.35,-1.12)],.010,14,8);bk.tube([V(0,.06,-1.08),V(0,.06,-1.22)],u=>.095-.02*u,8,20,(u,v)=>[u,v,3,0]);cr.grid(2,24,(u,v)=>{const q=v*TAU,r=mix(.075,.055,u);return V(cos(q)*r,.06+sin(q)*r,-1.225+u*.08)});
  const paintM=M(`vec3 a=uA,b=uB,d=uD;vec3 q=vP;float X=abs(q.x),k=vA.z;vec3 fl=vor(vec2(q.z*190.+q.y*60.,q.y*190.+q.x*150.));float fk=pow(fl.z,6.)*sst(.45,.1,fl.x);
   ${kind?'float w=q.z*.9+.12*sin(q.y*30.+q.z*9.)+.30*fb2(vec2(q.z*3.,q.y*9.));float m=sst(.0,.012,sin(w*13.+q.y*16.)-.15),m2=sst(.72,.74,sin(w*13.+q.y*16.));col=mix(a,b,m);col=mix(col,d,m2);':'float f=q.z*.8+.35*fb2(vec2(q.z*4.,q.y*14.+X*4.))+.10*sin(q.y*46.+q.z*4.);col=mix(b,a,sst(.28,.285,f));col=mix(col,d,sst(.020,.012,abs(f-.27)));'}
   if(k>1.5)col=vec3(.012);float st=s7((q.zy-vec2(-.05,.21))/.095);if(k<.5&&q.y<.32&&abs(vNormal.z)>-1.){col=mix(col,vec3(.006),sst(.05,.01,st-.16));col=mix(col,vec3(.95),sst(.02,-.02,st));vec2 e=(abs(q.zy-vec2(-.05,.218)-vec2(0))-vec2(.011,0))/vec2(.0048,.0135);col=mix(col,vec3(.006),sst(1.1,.9,length(e)));}
   float sm=sst(.003,.0015,abs(q.y-.335))*step(k,.5);col*=1.-.8*sm;hh=-sm*.002;col+=fk*vec3(.8,.75,.95)*.55;me=.35+.4*fk;ro=.22;`,{clearcoat:1,clearcoatRoughness:.03,envMapIntensity:1.7,head:'uniform vec3 uA,uB,uD;'+S7},'',{uA:{value:C(a)},uB:{value:C(b)},uD:{value:C(c)}});
  mesh(hu.done(),paintM,o);mesh(dk.done(),paintM,o);mesh(se.done(),M(`vec3 q=vP;vec3 b=vor(q.xz*160.+q.y*70.);float g=sst(.10,.0,b.y-b.x);float X=abs(q.x);float seam=min(abs(X-.085),abs(fract(q.z*3.2)-.5)/3.2+step(.085,X));float st=sst(.006,.003,seam),th=sst(.0035,.002,abs(seam-.010))*step(.4,fract((q.z+q.x)*95.));vec3 a=uA;col=mix(a*.55,vec3(.016,.014,.020),sst(.083,.087,X));col*=.85+.3*b.z;col=mix(col,vec3(.92,.88,.80),th);hh=-g*.0007-st*.004+th*.0012;ro=.46;`,{clearcoat:.25,clearcoatRoughness:.4,head:'uniform vec3 uA;'},'',{uA:{value:C(b)}}),o);
  mesh(bk.done(),M('col=vec3(.014,.014,.018);ro=.62;hh=n2(vP.xz*300.+vP.y*200.)*.0004;'),o);mesh(cr.done(),chromeM,o);scene.add(o);return o}
const boards=[surfboard(0,'#ff2e88','#ffb43a','#3df0e0'),surfboard(1,'#f6243c','#ffd23a','#101018'),surfboard(2,'#ff7a1a','#ff2a4a','#2a1b8f')],skis=[jetski('#1530ff','#ffe11a','#ff2fa0',0),jetski('#ff1f6b','#17102e','#22f0d0',1)];

/* --- the rides. Every path is a plain function of time, so speed and lean come out of real differences. --- */
const wavePt=(q,r,k,t)=>{const tb=SKEW*r,cb=1/sqrt(1+tb*tb),s=2.4-q/11*7.4;return sea(r,OM*t+k*TAU/ARMS+SKEW*(r-11)+s/(r*cb),t)};
const waveN=(q,r,k,t)=>{const p=wavePt(q,r,k,t),a=wavePt(q+.12,r,k,t).sub(p),b=wavePt(q,r+.08,k,t).sub(p);return b.cross(a).normalize()};
const bez=x=>x*x*(3-2*x),osc=(t,P,ph=0)=>sin((t/P+ph)*TAU);
// what each surfer does: [q across the wave, r along it, airborne 0..1, spin]
const rides=[
 {k:0,P:9,f:t=>{const a=t/9*TAU,tk=.5+.5*sin(a-.6);return {q:2.50+.42*sin(a),r:11.25+.38*sin(a+1.2),tuck:.55+.45*tk}}},                      // 1: deep in the barrel, hand on the wall
 {k:1,P:6,f:t=>{const u=fract(t/6),A=.52,B=.76;if(u<A||u>B){const w=(u>B?u-B:u-B+1)/(1-B+A);return {q:3.7-2.9*sin(PI*pow3(w))+.55*w*w,r:12.95-.75*sin(PI*w)+.25*w,tuck:.35+.45*sin(PI*w)}}return {air:(u-A)/(B-A)}}},     // 2: off the lip, a full spin in the air
 {k:2,P:6,f:t=>{const a=t/6*TAU;return {q:2.45+1.55*sin(a),r:12.9+.80*cos(a),tuck:.30+.45*pow2(cos(a*.5+.4))}}}];                                // 3: big carves, spray off every top turn
function pow3(w){return Math.pow(w,.9)}
const airOf=(R,t)=>{const u=fract(t/6),A=.52,B=.76;return u>=A&&u<=B?(u-A)/(B-A):-1};
function surfAt(R,t){const o=R.f(t);if(o.air===undefined)return {p:wavePt(o.q,o.r,R.k,t),n:waveN(o.q,o.r,R.k,t),...o};
  const u=o.air,D=6*.24,t0=t-u*D-.002,t1=t+(1-u)*D+.002,a=surfAt(R,t0),b=surfAt(R,t1),turn=c=>{const an=-OM*(t-c);return x=>x.applyAxisAngle(V(0,1,0),an)},p0=turn(t0)(a.p.clone()),p1=turn(t1)(b.p.clone()),p=p0.lerp(p1,u);p.y+=1.32*4*u*(1-u);return {p,n:V(0,1,0),q:3,r:12.9,tuck:.55+.45*sin(PI*u),air:u}}
const UP=V(0,1,0),frame=(fw,up)=>{const z=fw.clone().addScaledVector(up,-fw.dot(up)).normalize(),x=V().crossVectors(up,z);return basis(x,up.clone(),z)};
const eu=(x,y,z,o='YXZ')=>new THREE.Quaternion().setFromEuler(new THREE.Euler(x,y,z,o));
const lookQ=(from,to,base,k=.6,lim=1.05)=>{const d=to.clone().sub(from).normalize().applyQuaternion(base.clone().invert()),y=clamp(atan2(d.x,d.z),-lim,lim),x=clamp(-Math.asin(clamp(d.y,-1,1)),-.6,.6);return base.clone().multiply(eu(x*k,y*k,0))};
const state={surf:[{},{},{}],ski:[{},{}]};
function surfers(t){rides.forEach((R,i)=>{const P=crew[i],h=.05,mine=me?.surf===i,a=mine?null:surfAt(R,t-h),b=mine?me.b:surfAt(R,t),c=mine?null:surfAt(R,t+h),v=mine?me.v.clone():c.p.clone().sub(a.p).divideScalar(2*h),dir=mine?me.face:v,ac=mine?me.ac.clone():c.p.clone().add(a.p).addScaledVector(b.p,-2).divideScalar(h*h).clampLength(0,14),air=b.air??-1;
   const up=b.n.clone();if(air<0&&!mine){const f=v.clone().addScaledVector(up,-v.dot(up)).normalize(),sd=V().crossVectors(up,f);up.addScaledVector(sd,clamp(ac.dot(sd)*.045,-.38,.38)).normalize();
    // rest the board on the water at nose and tail, not only in the middle
    const e=wavePt(b.q+.1,b.r,R.k,t).sub(b.p).multiplyScalar(10),g=wavePt(b.q,b.r+.1,R.k,t).sub(b.p).multiplyScalar(10),ee=e.dot(e),gg=g.dot(g),eg=e.dot(g),D=ee*gg-eg*eg;let lift=0;for(const s of [-.75,-.4,.4,.75]){const fe=f.dot(e)*s,fg=f.dot(g)*s;lift=max(lift,wavePt(clamp(b.q+(fe*gg-fg*eg)/D,0,5),b.r+(fg*ee-fe*eg)/D,R.k,t).sub(b.p).dot(b.n)*.85)}b.p.addScaledVector(b.n,min(lift,.4))}
   if(air>=0&&!mine){const na=surfAt(R,t-air*1.44-.01).n,nb=surfAt(R,t+(1-air)*1.44+.01).n;up.copy(na).lerp(UP,min(1,air*3)).lerp(nb,ss(.6,1,air)).normalize()}
   let Q=frame(dir,up);if(mine)Q=me.Q.clone();else if(air>=0){const e=bez(air);Q.multiply(eu(-.55*sin(PI*air),0,.75*sin(PI*air)));Q.premultiply(new THREE.Quaternion().setFromAxisAngle(UP,e*TAU))}else if(i===2||i===1){Q.multiply(eu(-.10,0,0))}
   const st=state.surf[i];if(st.q&&abs(t-st.t)<.12)Q=st.q.clone().slerp(Q,.5);st.q=Q.clone();st.t=t;st.p=b.p;st.v=v;st.air=air;const pos=b.p.clone().addScaledVector(up,.035),T=x=>x.applyQuaternion(Q).add(pos);boards[i].matrix.compose(pos,Q,V(1,1,1));boards[i].matrixWorldNeedsUpdate=true;st.pos=pos;
   // stance: feet across the board, hips low and twisted, arms working for balance
   const goofy=i===1?-1:1,k=b.tuck,wob=osc(t,2.3,i*.3),hy=mix(.82,.47,k)+.02*wob,fz=.33,yaw=goofy*1.12;
   // the board follows the wave, the body stays over it: half way back to upright
   const QB=air>=0?Q:frame(V(0,0,1).applyQuaternion(Q),up.clone().multiplyScalar(.45).addScaledVector(UP,.62).normalize()),TB=x=>x.applyQuaternion(QB).add(pos);
   const hip=TB(V(goofy*-.045-(goofy*.03)*k,hy,-.06-.03*k)),hq=QB.clone().multiply(eu(.16+.30*k,yaw,0)),tw=eu(.10+.34*k,-goofy*(.62+.15*wob),.05*wob);
   const fl=T(V(goofy*.02,.118,goofy>0?-.42:fz)),fr=T(V(goofy*.02,.118,goofy>0?fz:-.42)),qF=Q.clone().multiply(eu(0,goofy*1.15,0)),qB=Q.clone().multiply(eu(0,goofy*1.72,0));
   const L1=goofy>0?1:-1,front=(x,y,z)=>TB(V(x,y,z));let hl=front(goofy*(.20+.06*wob),hy+.34+.10*wob,-goofy*.62),hr=front(goofy*(.24-.05*wob),hy+.36-.12*wob,goofy*.66);
   let look=pos.clone().addScaledVector(v.clone().normalize(),6).add(V(0,.8,0));
   if(i===0){hr=front(-.52-.05*wob,hy+.34-.10*wob,.34);hl.lerp(wavePt(clamp(b.q+1.5,0,4.4),b.r-.25,R.k,t),.55)}                                                                 // barrel: one hand trails for the wall, the other balances out in the open where the camera can read it
   if(air>=0){const g=mine?me.grab:sin(PI*clamp(air*1.15)),gr=T(V(.22,.03,.02));hl.lerp(gr,ss(0,.35,g));hr.add(V(0,.45*g,0))}
   const cq=hq.clone().multiply(tw),hd=lookQ(hip.clone().add(V(0,.6,0)),look,cq,.85,1.25);
   P.pose({free:1,hip,q:hq,tw,hq:hd,h:[hl,hr],f:[fl,fr],fq:goofy>0?[qB,qF]:[qF,qB],ep:[V(.4,-.5,-.7).applyQuaternion(cq),V(-.4,-.5,-.7).applyQuaternion(cq)],kp:[V(.35,.1,1).applyQuaternion(hq),V(-.35,.1,1).applyQuaternion(hq)]});st.look=P.eye.clone()})}
// jet skis run against the waves and use each crest as a ramp: one jump every 2.4 seconds
const JW=TAU/12,TJ=2.4,AIR=.98,JR=[14.6,16.2],J0=[0,1.2],kick=[1.55,1.25];
function skiAt(i,t){const r0=JR[i],r=r0+.55*osc(t,12,i*.4),tb=SKEW*r0,cb=1/sqrt(1+tb*tb),th0=SKEW*(r0-11)+OM*0-.75/(r0*cb),th=th0-JW*(t-J0[i])+OM*J0[i],n=floor((t-J0[i])/TJ),u=(t-J0[i])/TJ-n,w=(x,z)=>.5*(seaY(x-.35,z-.2,t)+seaY(x+.35,z+.2,t));const at=(tt)=>{const a=th0-JW*(tt-J0[i])+OM*J0[i];return [r*cos(a),r*sin(a)]},[x,z]=at(t);const A=AIR/TJ;
  if(u<A){const k=u/A,[x0,z0]=at(t-u*TJ),[x1,z1]=at(t+(A-u)*TJ),y0=seaY(x0,z0,t-u*TJ),y1=seaY(x1,z1,t+(A-u)*TJ);return {p:V(x,mix(y0,y1,k)+kick[i]*4*k*(1-k)-.05,z),air:k,n}}return {p:V(x,w(x,z)-.10+.10*exp(-(u-A)*9)*-1,z),air:-1,n,u}}
function jets(t){for(let i=0;i<2;i++){const P=crew[3+i],h=.045,mine=me?.ski===i,a=skiAt(i,t-h),b=mine?me.b:skiAt(i,t),c=skiAt(i,t+h),v=mine?me.v.clone():c.p.clone().sub(a.p).divideScalar(2*h),ac=c.p.clone().add(a.p).addScaledVector(b.p,-2).divideScalar(h*h).clampLength(0,20),up=ac.multiplyScalar(b.air>=0?.02:.05).addScaledVector(UP,1).normalize(),st=state.ski[i];
   const e=max(b.air,0),g=sin(PI*e),tr=mine?-1:mod(b.n+i,3);let Q=mine?me.Q.clone():frame(v.clone().multiply(V(1,b.air>=0?.75:.55,1)),up).multiply(eu(b.air<0?-.10:-.12*g,0,i?-.10:.10));if(st.q&&abs(t-st.t)<.12)Q=st.q.clone().slerp(Q,.4);st.q=Q.clone();st.t=t;
   if(tr===0&&b.air>=0)Q.multiply(eu(-bez(ss(.04,.96,e))*TAU,0,0,'XYZ'));if(tr===2&&b.air>=0)Q.multiply(eu(.0,.65*g,(i?-1:1)*.95*g));                 // 0: backflip  1: superman  2: whip
   const c0=V(0,.55,-.1),pos=b.p.clone();if(tr===0&&b.air>=0)pos.add(c0.clone().sub(c0.clone().applyQuaternion(Q)).multiplyScalar(.85));const T=x=>x.applyQuaternion(Q).add(pos);skis[i].matrix.compose(pos,Q,V(1,1,1));skis[i].matrixWorldNeedsUpdate=true;Object.assign(st,{p:pos,v,air:b.air,n:b.n,tr,u:b.u});
   const sp=mine?bez(clamp(me.grab)):tr===1?bez(ss(.08,.42,e))*(1-bez(ss(.60,.94,e))):0,bump=b.air<0?.05*exp(-(b.u*TJ-AIR)*4)*cos((b.u*TJ-AIR)*14)+.012*osc(t,.31):0;
   const hip=T(V(0,.93+bump+.08*g,-.52).lerp(V(0,1.38,-.98),sp)),hq=Q.clone().multiply(eu(mix(.42,1.28,sp),0,0)),tw=eu(mix(.42,-.05,sp),0,.04*osc(t,1.9)),ft=(s)=>{const z=V(s*.27,.42,-.42+s*.10),x=V(s*(.16+.22*sin(e*TAU*1.5)),1.62-.05*s,-1.78);return T(z.lerp(x,sp))},cq=hq.clone().multiply(tw),fq=Q.clone().multiply(eu(1.75*sp,0,0)),gp=s=>T(V(s*.305,.965,.075)),pal=s=>V(0,-.35,.94).applyQuaternion(Q);
   const hk=s=>basis(V(-1,0,0).applyQuaternion(Q),V(0,.42,-.91).applyQuaternion(Q),V(0,-.91,-.42).applyQuaternion(Q));
   P.pose({hip,q:hq,tw,hq:lookQ(hip.clone().add(V(0,.6,0)),pos.clone().addScaledVector(v,1).add(V(0,1.1,0)),cq,.9,.9),h:[gp(1),gp(-1)],hqs:[hk(1),hk(-1)],f:[ft(1),ft(-1)],fq:[fq,fq],ep:[V(1,-.2,-.3).applyQuaternion(cq),V(-1,-.2,-.3).applyQuaternion(cq)],kp:[V(.5,.4,1).applyQuaternion(Q),V(-.5,.4,1).applyQuaternion(Q)]});st.look=P.eye.clone()}}
/* --- the animals' paths --- */
const _d=new THREE.Object3D();
const dolphinAt=(i,t)=>{const P=3,u=fract(t/P+i*.21),k=1,r=8.7+i*.75,tb=SKEW*r,cb=1/sqrt(1+tb*tb),s=5.2+i*.8+1.9*(u-.5)*2,th=OM*t+k*TAU/ARMS+SKEW*(r-11)+s/(r*cb),A=.46,y=u<A?-.35+1.75*4*(u/A)*(1-u/A):-.35-.75*sin(PI*(u-A)/(1-A));return V(r*cos(th),y,r*sin(th))};
const whaleAt=t=>{const u=mod(t+33,36),c=V(-9.5,0,-23),dir=V(.86,0,.5);if(u<7){const k=u/4.2,q=k*2-1;return {p:c.clone().addScaledVector(dir,-3.2+k*5.6).add(V(0,-4.4+6.6*(1-q*q)*(k<1?1:1)-(k>1?1.5*(k-1):0),0)),pitch:1.12-1.75*ss(.25,1.05,k),roll:-1.5*ss(.35,.95,k),arch:-.10}}
  const k=(u-12)/24,y=-3.4+3.05*ss(.02,.16,k)*(1-ss(.72,.92,k))+.12*sin(u*1.3);return {p:c.clone().addScaledVector(dir,9-14*k),y,back:1,pitch:.05*sin(u*1.3)-.62*ss(.62,.80,k),roll:0,arch:-.10-.5*ss(.60,.8,k)*(1-ss(.88,1,k)),k}};
const gullAt=(i,t)=>{const P=[24,18,36,24,18,36,24][i],a=(t/P+i*.143)*TAU*(i%2?-1:1),r=5.5+i*1.35;return V(r*cos(a)-1,3.2+.55*i+.6*sin(a*2+i),r*.8*sin(a)-1)};
const touAt=t=>{const a=t/18*TAU;return V(-.5+4.6*cos(a),3.1+.5*sin(a*3),.2+3.7*sin(a))};
const orient=(o,p,q,roll=0)=>{o.up.set(0,1,0);o.position.copy(p);o.lookAt(q);if(roll)o.rotateZ(roll)};
function animals(t){for(let i=0;i<3;i++){const p=dolphinAt(i,t),q=dolphinAt(i,t+.04);if(q.distanceTo(p)>1)q.copy(p).add(V(0,-1,0));orient(_d,p,q);_d.scale.setScalar(.92);_d.updateMatrix();dolphins.setMatrixAt(i,_d.matrix)}dolphins.instanceMatrix.needsUpdate=true;_d.scale.setScalar(1);
  const w=whaleAt(t);whale.position.copy(w.p);if(w.y!==undefined)whale.position.y=w.y;whale.rotation.set(-w.pitch,(w.back?PI:0)+1.044,w.roll,'YXZ');whale.scale.setScalar(.78);whM.uA=w.arch;
  for(let i=0;i<7;i++){const p=gullAt(i,t),q=gullAt(i,t+.1),r=gullAt(i,t+.6),d=q.clone().sub(p),e=r.sub(q);orient(_d,p,q,clamp((d.z*e.x-d.x*e.z)*2.6,-.8,.8));_d.updateMatrix();gulls.setMatrixAt(i,_d.matrix)}gulls.instanceMatrix.needsUpdate=true;orient(tou[2],touAt(t),touAt(t+.1),.25);
  tou.slice(0,2).forEach((o,i)=>{o.rotation.y=[1.0,.35][i]+.45*Math.round(1.4*osc(t,7,i*.37)*osc(t,3.1,i))*ss(-.2,.2,osc(t,7,i))*.6;o.rotation.x=.05*osc(t,1.7,i)});
  flams.forEach((o,i)=>{o.rotation.z=.018*osc(t,3.7,i*.2);const p=o.userData.ph;o.userData.eye.position.set(.055*sin(t*.9+p),.02*sin(t*1.7+p),.03*sin(t*1.1+p*2))})}
/* ===== 8. SPRAY, MIST, PETALS, LIGHTNING, THUNDER ===== */
const NP=LITE?7000:16000,pA=new Float32Array(NP*4),pB=new Float32Array(NP*4),pg=new THREE.BufferGeometry();let pi_=0,p0=0;pA.fill(-99);
pg.setAttribute('position',new THREE.BufferAttribute(new Float32Array(NP*3),3));pg.setAttribute('a',new THREE.BufferAttribute(pA,4).setUsage(THREE.DynamicDrawUsage));pg.setAttribute('b',new THREE.BufferAttribute(pB,4).setUsage(THREE.DynamicDrawUsage));
const drops=new THREE.Points(pg,new THREE.ShaderMaterial({uniforms:{...U,uH:{value:720}},transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,
 vertexShader:'attribute vec4 a,b;varying vec4 vF;varying vec3 vL;uniform float uH;uniform vec3 uL;uniform vec2 uFlash;'+NOISE+WIND+CURVE+`void main(){float age=uT-a.w,sz=fract(b.w)*2.,k=floor(b.w),life=k>0.5?1.9:1.25;if(age<0.||age>life||a.w<-50.){gl_Position=vec4(9.,9.,9.,1.);gl_PointSize=0.;return;}
  float g=k>.5?1.6:9.8,dr=k>.5?2.2:.75;vec3 W=wind(a.xyz)*(k>.5?1.3:.55);float e=(1.-exp(-dr*age))/dr;vec3 p=a.xyz+W*(age-e)+b.xyz*e;p.y-=g*(age-e)/dr;vec4 m=viewMatrix*vec4(cv(p),1.);gl_Position=projectionMatrix*m;float z=max(-m.z,.05),s=k>.5?sz*(.35+1.5*age):sz*.045*(1.-.35*age);
  gl_PointSize=min(s*uH*projectionMatrix[1][1]*.5/z,k>.5?uH*.55:uH*.06);float fw=pow(max(dot(normalize(p-cameraPosition),uL),0.),4.);vL=vec3(.80,.78,1.)*(.42+1.9*fw)+vec3(.3,.26,.6)*(uFlash.x+uFlash.y)*.3;vF=vec4(k,(1.-sst(life*.35,life,age))*sst(0.,k>.5?.25:.02,age)*sst(.12,k>.5?1.6:.5,z),h21(a.xz*7.),0.);}`,
 fragmentShader:'varying vec4 vF;varying vec3 vL;'+NOISE+`void main(){vec2 q=gl_PointCoord*2.-1.;float r=dot(q,q);if(r>1.)discard;if(vF.x>.5){float n=fb2(q*1.7+vF.z*40.);float a=pow(1.-r,1.6)*sst(.25,.75,n)*.20*vF.y;gl_FragColor=vec4(vL*a*.8,a);}else{float s=pow(max(0.,1.-length(q-vec2(-.3,-.35))*2.2),2.);float a=(1.-sst(.55,1.,r))*.55*vF.y;gl_FragColor=vec4(vL*a*(.6+.5*(1.-r))+vL*s*2.2*vF.y,a);}}`}));
drops.frustumCulled=false;drops.renderOrder=8;scene.add(drops);
const drop=(p,v,t,size,mist=0)=>{const i=pi_++%NP*4;pA[i]=p.x;pA[i+1]=p.y;pA[i+2]=p.z;pA[i+3]=t;pB[i]=v.x;pB[i+1]=v.y;pB[i+2]=v.z;pB[i+3]=mist+clamp(size,.02,.98)*.5};
const burst=(p,v,n,sp,t,s=.35,mist=.06)=>{for(let i=0;i<n;i++){const d=V(rnd(-1,1),rnd(-.3,1),rnd(-1,1)).multiplyScalar(sp*rnd(.2,1)).add(v);const m=rnd()<mist;drop(p.clone().addScaledVector(d,rnd(.03)),m?d.multiplyScalar(.5):d,t-rnd(.02),m?rnd(.3,.8):rnd(.08,.7)*s*1.6,m?1:0)}};
const Q0=LITE?.45:1,was={};
function spray(t,dt){const n=x=>{const k=x*dt*Q0;return floor(k)+(rnd()<k%1?1:0)};p0=pi_;
  for(let k=0;k<ARMS;k++){for(let i=n(260);i--;){const r=rnd(9.9,13.1),q=rnd(5.4,7.2),p=wavePt(q,r,k,t),u=wavePt(q,r,k,t+.05).sub(p).multiplyScalar(20);u.x+=rnd(-.7,.7);u.z+=rnd(-.7,.7);u.y+=rnd(.2,2.2);drop(p,u.multiplyScalar(.8),t,rnd(.06,.42)*curl(r)+.05)}
    for(let i=n(60);i--;){const r=rnd(7.2,10.6),p=wavePt(rnd(2.6,5.5),r,k,t),u=wavePt(4,r,k,t+.05).sub(wavePt(4,r,k,t)).multiplyScalar(16);drop(p,u.add(V(rnd(-1,1),rnd(.6,2.6),rnd(-1,1))),t,rnd(.1,.5))}
    for(let i=n(9);i--;){const r=rnd(8,12.4),p=wavePt(rnd(4.5,7),r,k,t);drop(p,V(rnd(-.4,.4),rnd(.4,1.1),rnd(-.4,.4)),t,rnd(.35,.8),1)}}
  state.surf.forEach((s,i)=>{if(!s.p)return;if(s.air<0){const o=me?.surf===i?{q:2.9+me.turn}:rides[i].f(t),turn=max(0,(o.q??0)-2.9),sp=s.v.length(),sd=V().crossVectors(s.v,UP).normalize();for(let j=n(70+520*turn*(i===2?1.3:1)*(i?1:.3));j--;){const p=s.pos.clone().add(V(rnd(-.12,.12),-.02,rnd(-.12,.12))).addScaledVector(s.v,-.12*rnd()),u=sd.clone().multiplyScalar(rnd(-1.6,.8)).add(V(0,rnd(.8,1.5+2.6*turn),0)).addScaledVector(s.v,.25);drop(p,u,t,rnd(.06,.5))}if(turn>.6&&rnd()<dt*14)drop(s.pos,V(0,1.4,0),t,.6,1)}
    if(was['s'+i]>=0&&s.air<0){burst(s.pos,V(0,2,0),260*Q0,2.4,t,.6);splash(s.p.x,s.p.z,t,.7)}was['s'+i]=s.air});
  state.ski.forEach((s,i)=>{if(!s.p)return;const f=s.v.clone().normalize(),bk=s.p.clone().addScaledVector(f,-1.25).add(V(0,.12,0));const go=me?.ski===i?clamp(hypot(s.v.x,s.v.z)/5,.04,2.8):1;if(s.air<0){for(let j=n(620*go);j--;)drop(bk.clone().add(V(rnd(-.1,.1),0,rnd(-.1,.1))),f.clone().multiplyScalar(-rnd(1.5,3.4)).add(V(rnd(-.7,.7),rnd(2.6,5.4),rnd(-.7,.7))).addScaledVector(s.v,.35),t,rnd(.06,.5));
      const sd=V(-f.z,0,f.x);for(let j=n(420*go);j--;){const q=rnd()<.5?-1:1;drop(s.p.clone().addScaledVector(sd,q*.42).addScaledVector(f,rnd(-.4,.8)).add(V(0,.05,0)),sd.clone().multiplyScalar(q*rnd(1,3.2)).add(V(0,rnd(.5,2.1),0)).addScaledVector(s.v,.45),t,rnd(.06,.45))}if(rnd()<dt*9)drop(bk,V(0,1.5,0),t,rnd(.5,.9),1)}
    else for(let j=n(260*(1-s.air));j--;)drop(s.p.clone().add(V(rnd(-.4,.4),0,rnd(-.4,.4))).addScaledVector(f,rnd(-1,.6)),s.v.clone().multiplyScalar(.7).add(V(0,-.5,0)),t,rnd(.05,.32));
    if(was['j'+i]>=0&&s.air<0){burst(s.p.clone().addScaledVector(f,.3),s.v.clone().multiplyScalar(.35).add(V(0,2.4,0)),620*Q0,3.8,t,.7,.05);splash(s.p.x,s.p.z,t,1)}was['j'+i]=s.air});
  for(let i=0;i<3;i++){const p=dolphinAt(i,t),k='d'+i,o=was[k]??p.y;if((o<0)!==(p.y<0)&&abs(o-p.y)<.6){burst(V(p.x,.05,p.z),V(0,p.y>o?2.2:1.7,0),170*Q0,1.9,t,.55);splash(p.x,p.z,t,.6)}if(p.y>.05)for(let j=n(90);j--;)drop(p.clone().add(V(rnd(-.12,.12),-.12,rnd(-.12,.12))),V(rnd(-.3,.3),-.2,rnd(-.3,.3)),t,rnd(.05,.3));was[k]=p.y}
  const u=mod(t+33,36),w=whale.position;if(u<4.3&&u>.5&&w.y>-2.6)for(let j=n(1300);j--;)drop(w.clone().add(V(rnd(-1.6,1.6),rnd(-.8,1.2),rnd(-1.6,1.6))),V(rnd(-1,1),rnd(-1,1.5),rnd(-1,1)),t,rnd(.15,.8));if(was.w<4.0&&u>=4.0){burst(V(w.x,.2,w.z),V(0,5,0),2200*Q0,7,t,1.1,.10);splash(w.x,w.z,t,2.6)}was.w=u;if(u>14.2&&u<26&&fract((u-14.2)/4)<.16){const b=whale.localToWorld(V(0,.95,2.3));for(let j=n(600);j--;)drop(b.clone(),V(rnd(-.45,.45),rnd(3.5,6.6),rnd(-.45,.45)),t,rnd(.08,.4));if(rnd()<dt*26)drop(b.clone().add(V(0,.8,0)),V(0,2.4,0),t,rnd(.5,.95),1)}
  const a=pg.attributes;for(const k of ['a','b'])a[k].needsUpdate=true}
// loose petals and leaves riding the gusts: the easiest way to see the wind
const NL=LITE?40:90,pet=(()=>{const g=new G();g.grid(6,4,(u,v)=>{const q=v*2-1;return V(q*.028*sin(PI*(u*.9+.05)),.012*q*q-.02*u*u,(u-.5)*.075)},(u,v)=>[u,v,u,v]);const e=mesh(g.done(),M('col*=.7+.5*vA.x;ro=.5;'),scene,{n:NL});e.frustumCulled=false;const c=['#ff4f8b','#ff8fb0','#7fae3c','#ffb14a'];for(let i=0;i<NL;i++)e.setColorAt(i,C(c[i%4]));e.L=[...Array(NL)].map(()=>({p:V(rnd(-9,9),rnd(.5,4),rnd(-7,7)),s:rnd(9)}));return e})();
function petals(t,dt){const w=V();pet.L.forEach((l,i)=>{wind(l.p.x,l.p.y,l.p.z,t,w);l.p.addScaledVector(w.multiplyScalar(1.25),dt);l.p.y+=(-.32+.5*sin(t*1.7+l.s))*dt;if(l.p.x>10||l.p.y<max(land(l.p.x,l.p.z),0)-.05||l.p.y>5.5||abs(l.p.z)>9){l.p.set(rnd(-6,1),rnd(1,3.8),rnd(-5,5))}_d.position.copy(l.p);_d.rotation.set(t*2.1+l.s,t*1.3+l.s*2,t*2.7);_d.scale.setScalar(1);_d.updateMatrix();pet.setMatrixAt(i,_d.matrix)});pet.instanceMatrix.needsUpdate=true}
// lightning: a soft flash inside the clouds, sometimes a thin branching bolt behind them
const boltG=new THREE.BufferGeometry(),boltMat=new THREE.ShaderMaterial({uniforms:{k:{value:0}},vertexShader:'attribute float e;varying float vE;void main(){vE=e;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',fragmentShader:'varying float vE;uniform float k;void main(){float c=pow(max(0.,1.-abs(vE)),2.5);gl_FragColor=vec4((vec3(.45,.35,1.)*c+vec3(.9,.9,1.)*pow(c,5.)*2.)*k,1.);}',transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}),boltMesh=new THREE.Mesh(boltG,boltMat);boltMesh.frustumCulled=false;boltMesh.renderOrder=-5;scene.add(boltMesh);
const strikes=[3.2,14.5,22.8,31.4,43.6,52.3,61.5,68.2];let lastS=-1;
function forge(i){const s0=seed;seed=1000+i*77;const P=[],E=[],I=[],side=i%2,az=side?-1.98:-.72,D=95,line=(x,y,l,w,dp)=>{let a=-PI/2+rnd(-.3,.3);const n=floor(l);for(let k=0;k<n;k++){const nx=x+cos(a)*1.5,ny=y+sin(a)*1.5;a+=(rnd(-.75,.75)-(a+PI/2)*.35);const q=w*(1-k/n*.75),b=P.length/3,at=(u,h)=>{const r=az+u/D;return [cos(r)*D,h,sin(r)*D]};P.push(...at(x-q,y),...at(x+q,y),...at(nx-q,ny),...at(nx+q,ny));E.push(-1,1,-1,1);I.push(b,b+1,b+2,b+2,b+1,b+3);if(dp<2&&rnd()<.2)line(nx,ny,l*.35,w*.5,dp+1);x=nx;y=ny;if(y<1)break}};line(rnd(-14,14),rnd(24,31),20,.42,0);
  boltG.setAttribute('position',new THREE.Float32BufferAttribute(P,3));boltG.setAttribute('e',new THREE.Float32BufferAttribute(E,1));boltG.setIndex(I);seed=s0}
function storm(t){const T=mod(t,72);let i=-1;strikes.forEach((s,k)=>{if(T>=s)i=k});const a=i<0?9:T-strikes[i],fl=a<1.3?(exp(-a*9)+.75*exp(-pow2((a-.17)*16))+.5*exp(-pow2((a-.42)*11)))*(.55+.45*((i*7)%3)/2):0;if(i!==lastS){lastS=i;if(i>=0)forge(i)}
  U.uFlash.value.set(i%2?0:fl,i%2?fl:0);bolt.intensity=fl*.85;bolt.position.set(i%2?-34:30,22,i%2?-18:-26);boltMat.uniforms.k.value=i>=0&&i%3!==1?fl*1.5:0}
/* ===== 9. CAMERA, LENS, FREE CAM ===== */
const pol=p=>{const a=atan2(p.z,p.x);return {a,th:V(-sin(a),0,cos(a)),r:V(cos(a),0,sin(a))}};
// ride along with something moving round the island: a = ahead of it, b = away from the island, c = up
const by=(p,a,b,c,s=1)=>{const f=pol(p);return p.clone().addScaledVector(f.th,a*s).addScaledVector(f.r,b).add(V(0,c,0))};
const S=i=>state.surf[i],K=i=>state.ski[i],lerpV=(a,b,k)=>a.clone().lerp(b,k),flo=(i,h)=>flams[i].localToWorld(V(0,h,.33));
const wsm=(i,t)=>{const o=rides[i];const p=surfAt(o,t).p,q=surfAt(o,t-.35).p,r=surfAt(o,t+.35).p;return p.multiplyScalar(.4).addScaledVector(q,.3).addScaledVector(r,.3)};           // smoothed path, so the camera floats while the rider moves
const ksm=(i,t)=>{const p=V();for(const d of [-.5,-.25,0,.25,.5])p.addScaledVector(skiAt(i,t+d).p,.2);return p};
const DRIFT=[0,0,OM,OM,-JW,0,OM,OM,0,-JW,0,0,0],ZOOM=[[1,1],[1.10,.80],[1.06,.92],[1.12,.86],[.88,1.06],[1.12,.90],[1.05,.80],[1.12,.84],[1.10,.84],[1.02,.96],[1.08,.84],[1.10,.82],[1,1]];     // per shot: how fast it circles with the waves, and its zoom from start to end
const lens={z:8,ap:1};
const wide=(f,k=2.1)=>2*Math.atan(Math.tan(f*PI/360)*max(1,min(k,1.45/cam.aspect)))*180/PI;       // tall screens get a wider lens
/* post: real thin-lens blur, bloom, film grade */
let W=0,H=0,scale=1,rtS,rtD,bl=[];const TX='uniform sampler2D a;';
const dofM=FS(TX+`uniform sampler2D d;uniform vec2 px;uniform float nr,fr,fz,ap,dz;uniform float mx;
 float Z(vec2 u){float z=texture2D(d,u).r*2.-1.;return 2.*nr*fr/(fr+nr-z*(fr-nr));}float coc(float z){float d=z-fz;return clamp(ap*sign(d)*max(abs(d)-dz,0.)/z,-mx,mx);}   // dz: the depth that stays fully sharp, about one body deep

 void main(){float z=Z(vU),c=abs(coc(z)),n=1.;vec4 s=texture2D(a,vU);float asp=px.y/px.x;for(int i=1;i<56;i++){float r=sqrt(float(i)/56.)*mx,t=float(i)*2.39996;vec2 u=vU+vec2(cos(t)/asp,sin(t))*r;float zz=Z(u),q=abs(coc(zz));if(zz>z)q=min(q,c*1.6);float w=sst(r-mx*.10,r+mx*.10,q);s+=mix(s/n,min(texture2D(a,u),vec4(9.)),w);n+=1.;}gl_FragColor=s/n;}`,{a:{value:null},d:{value:null},px:{value:new THREE.Vector2()},nr:{value:.05},fr:{value:400},fz:{value:8},dz:{value:0},ap:{value:0},mx:{value:.012}});
const dnM=FS(TX+'uniform vec2 px;uniform float th;void main(){vec3 c=vec3(0);for(int i=0;i<4;i++){vec2 o=vec2(i%2,i/2)*2.-1.;c+=min(texture2D(a,vU+o*px).rgb,vec3(12.));}c*=.25;if(th>0.)c*=sst(th*.55,th*1.8,max(c.r,max(c.g,c.b)));gl_FragColor=vec4(c,1.);}',{a:{value:null},px:{value:new THREE.Vector2()},th:{value:0}});
const upM=FS(TX+'uniform vec2 px;void main(){vec3 c=texture2D(a,vU).rgb*4.;for(int i=0;i<4;i++){float t=float(i)*1.5708;vec2 o=vec2(cos(t),sin(t))*px;c+=texture2D(a,vU+o).rgb*2.+texture2D(a,vU+vec2(o.x-o.y,o.x+o.y)).rgb;}gl_FragColor=vec4(c/16.*.72,1.);}',{a:{value:null},px:{value:new THREE.Vector2()}},{blending:THREE.AdditiveBlending,transparent:true});
const endM=FS(TX+NOISE+`uniform sampler2D b;uniform float t,ev,bars,fade,air;uniform vec2 px;vec3 aces(vec3 x){return clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0.,1.);}
 void main(){vec2 q=vU-.5;float r=dot(q,q);vec2 k=q*r*.006;vec3 c=vec3(texture2D(a,vU+k).r,texture2D(a,vU).g,texture2D(a,vU-k).b)+texture2D(b,vU).rgb*.10*sst(0.,.6,air);float al=clamp(texture2D(a,vU).a,0.,1.);c*=ev*(1.-r*.85*air);float l=dot(c,vec3(.3,.6,.1));c=mix(vec3(l),c,1.12)+vec3(.0035,.001,.0075)*(1.-sst(0.,.12,l))*al;c=aces(c*.92);
  c=mix(c*12.92,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c));c+=(h21(gl_FragCoord.xy+fract(t)*317.)-.5)*.030*(1.-.5*l)*al;c*=fade*step(bars,vU.y)*step(bars,1.-vU.y);gl_FragColor=vec4(c,al*fade);}`,{a:{value:null},b:{value:null},air:{value:1},t:{value:0},ev:{value:.86},bars:{value:0},fade:{value:1},px:{value:new THREE.Vector2()}});
let vw=960,vh=540,vdp=1;function size(){const w=vw,h=vh,dp=min(vdp,1.5)*scale;R.setPixelRatio(1);W=max(64,round(w*dp));H=max(64,round(h*dp));R.setSize(W,H,false);[rtS,rtD,...bl].forEach(r=>r?.dispose());rtS?.depthTexture?.dispose();
  rtS=RT(W,H,{depthBuffer:true,samples:4,depthTexture:new THREE.DepthTexture(W,H,THREE.UnsignedIntType)});rtD=RT(W,H);bl=[2,4,8,16,32,64].map(k=>RT(max(2,W/k|0),max(2,H/k|0)));cam.aspect=w/h;drops.material.uniforms.uH.value=H}
let rect=null;function draw(t,ap=1,plain=false){cam.updateProjectionMatrix();cam.updateMatrixWorld();const on=!!(rect&&plain),x=on?max(0,floor(rect[0]*W)):0,y=on?max(0,floor(rect[1]*H)):0,rw=on?max(1,min(W-x,Math.ceil(rect[2]*W))):W,rh=on?max(1,min(H-y,Math.ceil(rect[3]*H))):H;rtS.scissorTest=on;rtS.scissor.set(x,y,rw,rh);if(on){R.setScissorTest(false);R.setRenderTarget(null);R.clear()}R.setScissorTest(on);R.setScissor(x,y,rw,rh);drops.material.uniforms.uH.value=H;if(U.uMirK.value>0)mirror();R.setRenderTarget(rtS);R.clear();R.render(scene,cam);
  if(plain){endM.uniforms.a.value=rtS.texture;endM.uniforms.b.value=bl[0].texture;endM.uniforms.t.value=t;pass(endM,null);return}const F=.012/Math.tan(cam.fov*PI/360),f=max(lens.z,F*4),N=2.0,u=dofM.uniforms;u.a.value=rtS.texture;u.d.value=rtS.depthTexture;u.px.value.set(1/W,1/H);u.fz.value=f;u.ap.value=ap*clamp((F/N)*F/(f-F)/.024*.5*4.4,.0055,.0150);u.dz.value=min(f*.15,.55);u.mx.value=.0145;   // lens opens up as the subject gets further away, so every shot keeps a soft background
  u.nr.value=cam.near;u.fr.value=cam.far;pass(dofM,rtD);
  let s=rtD;bl.forEach((r,i)=>{dnM.uniforms.a.value=s.texture;dnM.uniforms.px.value.set(.5/s.width,.5/s.height);dnM.uniforms.th.value=i?0:1.0;pass(dnM,r);s=r});const ac=R.autoClear;R.autoClear=false;for(let i=bl.length-1;i>0;i--){upM.uniforms.a.value=bl[i].texture;upM.uniforms.px.value.set(1/bl[i].width,1/bl[i].height);pass(upM,bl[i-1])}R.autoClear=ac;
  endM.uniforms.a.value=rtD.texture;endM.uniforms.b.value=bl[0].texture;endM.uniforms.t.value=t;pass(endM,null)}
/* one step of the world */
let T=0,envAt=0;
function world(t,dt){U.uT.value=t;{const p=me?.p,k=p?ss(14,26,hypot(p.x,p.z)):0;moon.target.position.set(k?p.x*k:0,0,k?p.z*k:0);moon.position.copy(L).multiplyScalar(45).add(moon.target.position)}surfers(t);jets(t);animals(t);simAll(dt||.001,t);if(dt){spray(t,dt);petals(t,dt);if(U.uAir.value>0){paintSky(t,dt,t<9?2.4:1);cloudTile()}}storm(t);star.rotation.z=.03*sin(t*.35);if(t>=envAt&&envAt<30&&U.uAir.value>=1){envAt=envAt?envAt*2+6:5;bakeEnv()}}
/* who and what can be in focus: name, place, radius, size of the frame that suits it, and how fast it circles the island */
const inB=(o,x,y,z)=>V(x,y,z).applyMatrix4(o.matrix),cast=[];
const add=(n,r,h,p,o)=>cast.push({n,r,h,p,w:0,...o});
crew.forEach((q,i)=>{const s=i<3,o={w:s?OM:-JW,a:t=>s?wsm(i,t).add(V(0,.75,0)):ksm(i-3,t).add(V(0,.8,0)),az:s?.55:PI-.75,star:1,mid:()=>q.w[0].p.clone().add(V(0,s?.12:-.05,0))},n=s?['Surfer in the barrel','Surfer off the lip','Surfer in star shades'][i]:'Jet skier';add(n,.17,.95,()=>q.eye.clone(),o);for(const [b,r] of [[0,.21],[2,.22],[5,.11],[6,.13],[8,.11],[9,.13],[11,.16],[14,.16]])add(n,r,1.9,()=>q.w[b].p.clone(),o);
  if(s)for(const z of [-.65,0,.65])add('Surfboard',.27,1.8,()=>inB(boards[i],0,.02,z),o);else for(const z of [-.75,0,.75])add('Jet ski',.45,2.6,()=>inB(skis[i-3],0,.32,z),o)});
flams.forEach((f,i)=>{const m=f.scale.x;add('Flamingo',.15*m,.75,()=>flo(i,1.42));add('Flamingo',.30*m,1.5,()=>f.localToWorld(V(0,.85,0)));add('Flamingo',.18*m,1.3,()=>f.localToWorld(V(0,.35,0)))});
tou.forEach(f=>add('Toucan',.24,.75,()=>f.localToWorld(V(0,.17,.05))));starfish.forEach(f=>add('Starfish',.16,.55,()=>f.position.clone()));
for(let i=0;i<3;i++)add('Dolphin',.60,2.4,()=>dolphinAt(i,T),{w:OM});for(let i=0;i<7;i++)add('Seagull',.35,1.3,()=>gullAt(i,T));
for(const z of [-2.6,-.8,1,2.8])add('Whale',1.15,7,()=>whale.localToWorld(V(0,0,z)));crowns.forEach(c=>add('Palm',.95,2.6,()=>c.clone()));add('Star moon',5.5,15,()=>STAR.clone());

/* ===== RUN: the page sends a camera, or lets the free camera drive ===== */
const A3=v=>[v.x,v.y,v.z],SEE=cast.filter((c,i)=>c.h&&cast.findIndex(o=>o.n===c.n&&abs(o.h-c.h)<.01&&o.p===c.p)===i).map(c=>({n:c.n,r:c.r,h:c.h*1.15,p:()=>A3((c.a?c.a(T):c.p()))}));
const STARS=SEE.filter(c=>c.h>.7&&c.n!=='Surfboard'),rover=makeRover({reach:3.6,far:70,top:34,floor:(x,z)=>max(land(x,z)+.14,seaY(x,z,T)+.2),things:()=>STARS,sight:(o,d)=>{let z=60;for(let k=.2;k<60;k*=1.12)if(o[1]+d[1]*k<max(land(o[0]+d[0]*k,o[2]+d[2]*k),seaY(o[0]+d[0]*k,o[2]+d[2]*k,T))){z=k;break}return ballsHit(o,d,SEE,z)}});
let slow=.012,calm=0,refit=false,tick=0;
// the yarn ring that everybody sees from space
CURVED=0;const belt=new THREE.Group();{const RP=22,cord=(r,w,c)=>{const pts=[];for(let i=0;i<96;i++){const a=i/96*TAU;pts.push(V(cos(a)*r*RP,.02*RP*sin(i*.7),sin(a)*r*RP))}pts.push(pts[0].clone());const g=new G();for(let k=0;k<3;k++){const q=pts.map((p,i)=>{const a=i/96*TAU*26+k*TAU/3,o=V(p.x,0,p.z).normalize();return p.clone().addScaledVector(o,cos(a)*w*.5*RP).add(V(0,sin(a)*w*.5*RP,0))});const cv=new THREE.CatmullRomCurve3(q),N=900,P=[];for(let i=0;i<=N;i++)P.push([cv.getPoint(i/N),cv.getTangent(i/N)]);g.grid(N,6,(u,v)=>{const [p,t]=P[round(clamp(u)*N)],x=V().crossVectors(UP,t).normalize(),y=V().crossVectors(t,x),b=v*TAU;return p.clone().addScaledVector(x,cos(b)*w*.62*RP).addScaledVector(y,sin(b)*w*.62*RP)},(u,v)=>[u,v,k,0],-1)}
  mesh(g.done(),M('float tw=.5+.5*sin(vA.x*5200.+vA.y*12.566);vec3 qB=vB2+vec3(0.,22.,0.);float al2=dot(qB,uL),lit=al2<0.?smoothstep(19.5,24.,length(qB-uL*al2)):1.;lit*=mix(.42,1.,smoothstep(-.6,.6,al2/length(qB)));col*=(.6+.6*tw)*mix(.07,1.,lit);em=col*.42*(.4+.6*pow(1.-abs(normalize(vNormal).z),1.5));ro=.95;',{color:C(c),vhead:'varying vec3 vB2;',head:'varying vec3 vB2;uniform vec3 uL;'},'vB2=(modelMatrix*vec4(position,1.)).xyz;'),belt,{cast:false}).frustumCulled=false};cord(1.45,.05,'#fff3e2');cord(1.60,.035,'#ffd84a');cord(1.74,.05,'#ff7ab0');belt.rotation.set(-.10,0,.30);belt.position.y=-RP;scene.add(belt)}CURVED=1;
size();await step('Hanging the star');starPicture();for(let i=0;i<TI*TI*2;i++)cloudTile();for(let i=0;i<150;i++)paintSky(i/20,.05);bakeEnv();envAt=99;await step('Waxing the boards');T=20;for(let i=30;i>=0;i--)world(T-i/30,1/30);
const home0=STAR.clone(),L0=L.clone(),sunS=V(1,0,0),dusk=makeDusk(THREE,22),mid0=V(0,-22,0);scene.add(dusk);
return {
  size(w,h,dp){vw=w;vh=h;vdp=dp;refit=true},
  frame(m){if(refit){refit=false;size()}const d=min(m.dt,.05);R.shadowMap.autoUpdate=m.k>0;if(m.k<=0&&tick++%5===0)R.shadowMap.needsUpdate=true;T+=d;const k=m.k,far=1-k;U.uAir.value=k;U.uFar.value=far;U.uCurve.value=m.curve||0;U.uMirK.value=k>.98?1:0;endM.uniforms.air.value=k;boltMesh.visible=k>.99;belt.visible=k<.8;belt.rotation.y=T*.05;belt.scale.setScalar(1+k*.6);
    const q=mix(.62,1,k);star.position.copy(home0).multiplyScalar(q);star.scale.setScalar(max(.001,ss(.05,.9,k)));star.visible=k>.05;rect=m.rect||null;if(m.sun)sunS.fromArray(m.sun);L.copy(sunS).lerp(L0,k).normalize();dusk.set(mid0,sunS,m.sun?far:0);world(T,d);
    let o=null;if(m.enter)rover.enter(m.enter);if(m.input){o=rover.step(m.dt,{...m.input,aspect:vw/vh});cam.position.fromArray(o.pos);cam.quaternion.fromArray(o.q);cam.fov=o.fov}else{cam.position.fromArray(m.pos);cam.quaternion.fromArray(m.q);cam.fov=m.fov;if(k>=1&&cam.position.y<30)cam.position.y=max(cam.position.y,seaY(cam.position.x,cam.position.z,T)+.3,land(cam.position.x,cam.position.z)+.2)}
    const l=cam.position.length();cam.near=max(.05,(l-60)*.4);cam.far=400+l*1.5;cam.aspect=vw/vh;lens.z=o?o.focus:m.focus;endM.uniforms.fade.value=1;draw(T,(o?o.ap:m.ap??1)*k,k<=0);
    if(m.dt<.3)slow=mix(slow,m.dt,.06);if(m.steady&&++calm>90){if(slow>.030&&scale>.45){scale*=.84;refit=true;calm=0}else if(slow<.0175&&scale<1){scale=min(1,scale*1.1);refit=true;calm=-240}}
    return o?{pos:o.pos,q:o.q,fov:o.fov,focus:o.focus,ap:o.ap,want:o.want,auto:o.auto}:null}
}}
