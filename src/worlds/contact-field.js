// The sunflower scene (WVY-World-Art, sunflowers-one-light) as the Contact planet, rebuilt light: baked soil, fewer points, smaller shadows.
import * as T3 from '../../vendor/three-180.module.min.js';
import { makeRover, ballsHit } from '../core/rover.js';
import { spot } from './contact-badges.js';
import { makeDusk } from '../core/shadow.js';
const merge=list=>{const g=new T3.BufferGeometry(),I=[],names=Object.keys(list[0].attributes),n=list.reduce((q,x)=>q+x.attributes.position.count,0);for(const k of names){const z=list[0].attributes[k].itemSize,a=new Float32Array(n*z);let o=0;for(const x of list){a.set(x.attributes[k].array,o);o+=x.attributes[k].array.length}g.setAttribute(k,new T3.BufferAttribute(a,z))}let o=0;for(const x of list){const q=x.index.array;for(let i=0;i<q.length;i++)I.push(q[i]+o);o+=x.attributes.position.count}g.setIndex(I);return g};
export async function createField({canvas,lite=false,progress=()=>{},extra}){
const step=t=>{progress(t);return new Promise(r=>setTimeout(r,4))};
const R=new T3.WebGLRenderer({canvas,antialias:false,alpha:true,powerPreference:'high-performance'});R.shadowMap.enabled=true;R.shadowMap.type=T3.PCFSoftShadowMap;R.shadowMap.autoUpdate=false;R.toneMapping=T3.NoToneMapping;R.outputColorSpace=T3.LinearSRGBColorSpace;
// ───────── helpers
const {sin,cos,PI,abs,min,max,exp,floor,hypot,sqrt,atan2,round}=Math, V=(x=0,y=0,z=0)=>new T3.Vector3(x,y,z), TAU=PI*2
let seed=7; const rnd=(a=1,b)=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;t=((t^t>>>14)>>>0)/2**32;return b===undefined?t*a:a+t*(b-a)}
const ss=(a,b,x)=>(x=min(1,max(0,(x-a)/(b-a))),x*x*(3-2*x)), mix=(a,b,t)=>a+(b-a)*t, pick=a=>a[floor(rnd(a.length))]
const hsh=(x,y,z)=>{const s=sin(x*127.1+y*311.7+z*74.7)*43758.5453;return s-floor(s)}
const noi=(x,y,z=0)=>{const X=floor(x),Y=floor(y),Z=floor(z),f=t=>t*t*(3-2*t),a=f(x-X),b=f(y-Y),c=f(z-Z),h=(i,j,k)=>hsh(X+i,Y+j,Z+k)
  return mix(mix(mix(h(0,0,0),h(1,0,0),a),mix(h(0,1,0),h(1,1,0),a),b),mix(mix(h(0,0,1),h(1,0,1),a),mix(h(0,1,1),h(1,1,1),a),b),c)}
const uCurve={value:0},CURVE=`
uniform float uCurve,uFar;
vec3 cv(vec3 p){if(uCurve<1e-5)return p;float r=length(p.xz),a=min(r*uCurve,3.14159),h=1./uCurve+p.y;vec2 d=p.xz/max(r,1e-4);return vec3(d*sin(a)*h,cos(a)*h-1./uCurve).xzy;}
vec3 cn(vec3 n,vec3 p){if(uCurve<1e-5)return n;float r=length(p.xz),a=min(r*uCurve,3.14159),c=cos(a),s=sin(a);vec2 d=p.xz/max(r,1e-4);float k=dot(n.xz,d);n.xz+=d*(k*c+n.y*s-k);n.y=n.y*c-k*s;return n;}
vec3 cu(vec3 n,vec3 p){if(uCurve<1e-5)return n;float r=length(p.xz),a=min(r*uCurve,3.14159),c=cos(a),s=sin(a);vec2 d=p.xz/max(r,1e-4);float k=dot(n.xz,d);n.xz+=d*(k*c-n.y*s-k);n.y=n.y*c+k*s;return n;}
`,uT={value:0}, SD=V(-1,.47,.2).normalize(), sd=`vec3(${SD.toArray().map(x=>x.toFixed(5))})`
const scene=new T3.Scene(), add=(o,p=scene)=>(p.add(o),o)
const mesh=(g,m,p)=>{const o=add(new T3.Mesh(g,m),p);o.castShadow=o.receiveShadow=true;return o}

// every shape is one function f(u,v) → point
function surf(f,nu,nv){const P=[],N=[],U=[],I=[],e=1e-3,c=u=>min(.997,max(.003,u))
  for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){const u=i/nu,v=j/nv,w=c(u),n=f(w+e,v).sub(f(w-e,v)).cross(f(w,v+e).sub(f(w,v-e))).normalize()
    P.push(...f(u,v));N.push(...n);U.push(u,v);if(i<nu&&j<nv){const a=i*(nv+1)+j,b=a+nv+1;I.push(a,b,a+1,b,b+1,a+1)}}
  const g=new T3.BufferGeometry();g.setAttribute('position',new T3.Float32BufferAttribute(P,3));g.setAttribute('normal',new T3.Float32BufferAttribute(N,3));g.setAttribute('uv',new T3.Float32BufferAttribute(U,2));g.setIndex(I);return g}
const ball=(x,y,z,n=20)=>surf((u,v)=>V(sin(u*PI)*cos(v*TAU)*x,cos(u*PI)*y,sin(u*PI)*sin(v*TAU)*z),n,n*1.5|0)
const tube=(c,r,nu,nv)=>surf((u,v)=>{const p=c(u),t=c(u+.01).sub(c(u-.01)).normalize(),a=V(.31,.2,.93).cross(t).normalize(),b=t.clone().cross(a),R=typeof r=='number'?r:r(u)
  return p.addScaledVector(a,cos(v*TAU)*R).addScaledVector(b,sin(v*TAU)*R)},nu,nv)
// stations [x,centreY,halfHeight,halfWidth] → smooth animal body
const loft=(S,nu=70,nv=36)=>{const at=(u,k)=>{const x=min(.9999,max(0,u))*(S.length-1),i=floor(x),t=x-i,q=j=>S[min(S.length-1,max(0,j))][k],[a,b,c,d]=[q(i-1),q(i),q(i+1),q(i+2)];return b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)))}
  return surf((u,v)=>V(at(u,0),at(u,1)+cos(v*TAU)*max(0,at(u,2)),sin(v*TAU)*max(0,at(u,3))),nu,nv)}
// swept fin: span along z, chord along x
const fin=(L,c,sweep,th=.12,cv=0)=>surf((u,v)=>{const w=c*sqrt(max(0,1-u**2.6))*min(1,sqrt(u*12))*(1-.45*u),a=v*TAU;return V(-sweep*u**1.6+cos(a)*w*.5,sin(a)*w*th*(1.2+cos(a))+cv*u*u,u*L)},18,16)
const put=(g,x=0,y=0,z=0,rx=0,ry=0,rz=0,s=1)=>g.applyMatrix4(new T3.Matrix4().compose(V(x,y,z),new T3.Quaternion().setFromEuler(new T3.Euler(rx,ry,rz)),s.isVector3?s:V(s,s,s)))
const D=new T3.Object3D(), Co=new T3.Color()
function inst(g,m,n,fn,p,sh=true){const o=new T3.InstancedMesh(g,m,n);let k=0;for(let i=0;i<n;i++){D.position.set(0,0,0);D.rotation.set(0,0,0);D.scale.setScalar(1);Co.set(0xffffff);if(fn(i,D,Co)===false)continue;D.updateMatrix();o.setMatrixAt(k,D.matrix);o.setColorAt(k++,Co)}
  o.count=k;o.castShadow=sh;o.receiveShadow=true;o.frustumCulled=false;return add(o,p)}

// ───────── one material factory: H = height in metres, C = colour code
const NOISE=`uniform float T;const vec3 SD=${sd};
float h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
vec3 h33(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
float N(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec2 e=vec2(0,1);return mix(mix(mix(h3(i),h3(i+e.yxx),f.x),mix(h3(i+e.xyx),h3(i+e.yyx),f.x),f.y),mix(mix(h3(i+e.xxy),h3(i+e.yxy),f.x),mix(h3(i+e.xyy),h3(i+e.yyy),f.x),f.y),f.z);}
float F(vec3 p){return N(p)*.5+N(p*2.03+9.)*.25+N(p*4.1+3.)*.125+N(p*8.3)*.0625;}
vec3 vor(vec3 p){vec3 i=floor(p),f=fract(p);float a=9.,b=9.,k=0.;for(int x=-1;x<2;x++)for(int y=-1;y<2;y++)for(int z=-1;z<2;z++){vec3 g=vec3(x,y,z);float d=length(g+h33(i+g)-f);if(d<a){b=a;a=d;k=h3(i+g+5.);}else if(d<b)b=d;}return vec3(a,b-a,k);}
`, M=(o,H,C,Vx='',Nx='')=>{const m=new T3.MeshPhysicalMaterial({side:2,...o});m.customProgramCacheKey=()=>H+C+Vx+Nx
  m.onBeforeCompile=s=>{s.uniforms.T=uT;s.uniforms.G=uG;s.uniforms.uCurve=uCurve;const v='varying vec3 q,wp,io;varying vec2 uvv;'+NOISE
    s.vertexShader=v+(Nx.split('@@')[1]||'')+'\n'+s.vertexShader.replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\n'+Nx.split('@@')[0]).replace('#include <begin_vertex>',`#include <begin_vertex>
      uvv=uv;q=position;io=vec3(0);vec4 W4=vec4(1);
      #ifdef USE_INSTANCING
      io=instanceMatrix[3].xyz;
      #endif
      ${Vx}
      W4=vec4(transformed,1.);
      #ifdef USE_INSTANCING
      W4=instanceMatrix*W4;
      #endif
      wp=(modelMatrix*W4).xyz;`)
    s.vertexShader=CURVE+s.vertexShader.replace('#include <project_vertex>',`vec4 mvPosition=vec4(transformed,1.);
#ifdef USE_INSTANCING
mvPosition=instanceMatrix*mvPosition;
#endif
mvPosition=modelMatrix*mvPosition;
vNormal=normalize((viewMatrix*vec4(cn((vec4(vNormal,0.)*viewMatrix).xyz,mvPosition.xyz),0.)).xyz);
mvPosition=viewMatrix*vec4(cv(mvPosition.xyz),1.);gl_Position=projectionMatrix*mvPosition;`);
    s.fragmentShader=v+`float ro,bl;vec3 em;float H(vec3 p,vec2 u){${H};}\n`+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      {vec3 c=diffuseColor.rgb,p=q,vd=normalize(wp-cameraPosition);vec2 u=uvv;float h=H(p,u);ro=roughness;em=vec3(0);bl=pow(max(dot(vd,SD),0.),3.);${C};diffuseColor.rgb=max(c,0.);}`)
     .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(ro,.03,1.);')
     .replace('#include <normal_fragment_maps>',`{float h=H(q,uvv);vec2 dh=vec2(H(q+dFdx(q),uvv+dFdx(uvv)),H(q+dFdy(q),uvv+dFdy(uvv)))-h;vec3 X=dFdx(-vViewPosition),Y=dFdy(-vViewPosition),r1=cross(Y,normal),r2=cross(normal,X);
       float de=dot(X,r1);vec3 g=sign(de)*(dh.x*r1+dh.y*r2);float gl=length(g),lim=abs(de)*1.6;if(gl>lim)g*=lim/gl;normal=normalize(abs(de)*normal-g+normal*1e-9);}`)
     .replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=em*(.62+.38*normal.y+.25*normal.x);')
     .replace('#include <opaque_fragment>','outgoingLight=clamp(outgoingLight,0.,30.);if(!(outgoingLight.r+outgoingLight.g+outgoingLight.b>=0.))outgoingLight=vec3(0);\n#include <opaque_fragment>')};return m}
const yarn=(n,k=.05,glow=0,o={})=>M({roughness:.95,sheen:1,sheenRoughness:.5,sheenColor:0xffc8d8,...o},   // plied, twisted, fuzzy
  `float a=fract(u.x*${n.toFixed(1)}+u.y*2.);return ${k}*(sqrt(max(0.,1.-pow(a*2.-1.,2.)))+.25*N(vec3(a*9.,u.x*${(n*3).toFixed(1)},u.y*8.)))`,
  `float a=fract(u.x*${n.toFixed(1)}+u.y*2.),pl=sqrt(max(0.,1.-pow(a*2.-1.,2.)));c*=mix(.42,1.08,pl)*(.86+.28*N(vec3(a*7.,u.x*40.,io.x*3.)));em=c*${glow.toFixed(2)}`)

// ───────── wind and growth, shared by every part of the plant (and by its shadow)
const uG={value:0},WIND=`
uniform float G;attribute vec2 gr;
vec3 wind(vec3 p){float h=max(p.y,0.),a=.0048*h*h+.004*h,g=.45+1.1*N(vec3(p.x*.12-T*.55,3.,T*.13));
  vec3 n=vec3(N(vec3(p.x*.4-T*1.1,p.yz*.35)),N(vec3(p.zx*.4-T*.8,p.y*.4+7.)),N(vec3(p.yx*.4-T*.9,p.z*.4+19.)))-.5;
  vec3 e=vec3(N(p*1.4-vec3(T*2.3,0,0)),N(p*1.4+vec3(9.-T*2.,0,4)),N(p*1.4+vec3(3.-T*2.1,8,0)))-.5;
  return g*(a*(vec3(.55,0,.05)+n*vec3(1.9,.5,1.5))+e*.05*min(h*.5,1.));}
vec3 tw(vec3 v,vec3 k,float a){k=normalize(k);return v*cos(a)+cross(k,v)*sin(a)+k*dot(k,v)*(1.-cos(a));}
`,SWAY='mat3 IM=mat3(instanceMatrix);vec3 IO=instanceMatrix[3].xyz;transformed+=wind(IO)*IM/dot(IM[0],IM[0]);'
// thin parts let some of the one light through: the only soft light in the scene, and it is still that light
const thin=(m,k,col)=>{const f=m.onBeforeCompile;m.onBeforeCompile=s=>{f(s);s.fragmentShader=s.fragmentShader.replace('#include <lights_fragment_begin>',`#include <lights_fragment_begin>
  reflectedLight.directDiffuse+=directLight.color*max(0.,-dot(normal,directLight.direction))*diffuseColor.rgb*vec3(${col})*${k};`)};const c=m.customProgramCacheKey;m.customProgramCacheKey=()=>c()+k+col;return m}
const plant=(o,H,C,Vx)=>{const m=M(o,H,C,Vx,'@@'+WIND);m.vx=Vx;return m}
const shade=o=>{const d=o.customDepthMaterial=new T3.MeshDepthMaterial({depthPacking:T3.RGBADepthPacking,side:2}),vx=o.material.vx;d.customProgramCacheKey=()=>vx
  d.onBeforeCompile=s=>{s.uniforms.T=uT;s.uniforms.G=uG;s.vertexShader=NOISE+WIND+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+vx)};return o}
const grow=(g,m,L,fn)=>{const a=new Float32Array(L.length*2),o=inst(g.clone(),m,L.length,(i,o,c)=>{const e=L[i];o.position.copy(e.p);o.quaternion.copy(e.q);o.scale.setScalar(e.s);a.set([e.b,e.r],i*2);fn&&fn(e,c)});o.geometry.setAttribute('gr',new T3.InstancedBufferAttribute(a,2));return shade(o)}
const face=(f,roll=0)=>new T3.Quaternion().setFromUnitVectors(V(0,0,1),f.clone().normalize()).multiply(new T3.Quaternion().setFromAxisAngle(V(0,0,1),roll))

await step('Turning the soil');
// ───────── bare dirt: a soil heave where the stems break through, then clods, crumbs and grit
const ground=(x,z)=>{const r=hypot(x,z),n=noi(x*1.1,z*1.1,2),m=noi(x*3.3,z*3.3,7),k=noi(x*9,z*9,4);return .34*exp(-r*r*.9)+(n-.5)*.34*ss(.2,2,r)+abs(m-.5)*.2+k*.05+.9*(noi(x*.09,z*.09,5)-.5)*ss(9,30,r)-.12}
const DIRT=`float a=F(p*7.),v=1.-min(1.,vor(p*5.5).x*1.25),w=1.-min(1.,vor(p*17.+a).x*1.2);return .05*v*v+.03*a+.016*w+.005*N(p*90.)`,
 DC=`float f=F(p*3.+4.),g=h3(floor(p*150.));c=mix(vec3(.13,.066,.034),vec3(.40,.235,.13),smoothstep(.25,.68,f+.35*N(p*14.)-.12));c*=.72+.5*g;c=mix(c,vec3(.55,.42,.29),step(.985,g)*.7);c*=.5+min(1.,h*9.)*.8`
const dirt=new T3.WebGLRenderTarget(lite?1024:2048,lite?1024:2048,{type:T3.HalfFloatType,depthBuffer:false,generateMipmaps:true,minFilter:T3.LinearMipmapLinearFilter,magFilter:T3.LinearFilter,wrapS:T3.MirroredRepeatWrapping,wrapT:T3.MirroredRepeatWrapping,anisotropy:8});{const q=new T3.Scene(),m=new T3.Mesh(new T3.PlaneGeometry(2,2),new T3.ShaderMaterial({depthTest:false,uniforms:{T:uT},vertexShader:'varying vec2 k;void main(){k=uv;gl_Position=vec4(position.xy,0,1);}',fragmentShader:NOISE+'varying vec2 k;float H(vec3 p){'+DIRT+';}void main(){vec3 p=vec3(k.x*14.,.3,k.y*14.),c;float h=H(p);'+DC+';gl_FragColor=vec4(c,h);}'}));m.frustumCulled=false;q.add(m);R.setRenderTarget(dirt);R.render(q,new T3.Camera());R.setRenderTarget(null)}
const soil=M({roughness:1,specularIntensity:.25},'return texture2D(uDirt,p.xz/14.).a+.004*N(p*90.)','c=texture2D(uDirt,p.xz/14.).rgb*(.9+.2*N(p*60.))');soil.onBeforeCompile=(f=>s=>{f(s);s.uniforms.uDirt={value:dirt.texture};s.fragmentShader='uniform sampler2D uDirt;\n'+s.fragmentShader})(soil.onBeforeCompile);
mesh(surf((u,v)=>{const a=v*TAU,q=u**2.5*240+u*.3,x=cos(a)*q,z=sin(a)*q;return V(x,ground(x,z),z)},lite?70:100,lite?110:150),soil)
const clod=(k,n)=>surf((u,v)=>{const p=V(sin(u*PI)*cos(v*TAU),cos(u*PI),sin(u*PI)*sin(v*TAU)),a=noi(p.x*1.7+k*9,p.y*1.7+5,p.z*1.7+5),b=noi(p.x*4.3+k*5,p.y*4.3+9,p.z*4.3+9),e=noi(p.x*11+k,p.y*11+9,p.z*11+9);return p.multiplyScalar(.5+a*.62+b*.3+e*.1).multiply(V(1,.72,1))},n,n*1.4|0)
const clodM=M({roughness:1,specularIntensity:.25},'return .12*F(p*5.+io)+.012*N(p*40.)',DC.replace(/p\*/g,'(p+io)*').replace('h*9.','h*6.'))
for(let k=0;k<6;k++){const big=k<3;inst(clod(k+1,big?12:6),clodM,big?46:420,(i,o,c)=>{const a=rnd(TAU),q=rnd()<.6?rnd(big?.8:.35,5):rnd(3,17),x=cos(a)*q,z=sin(a)*q,s=big?rnd(.09,.24):.018+.085*rnd()**3;o.position.set(x,ground(x,z)+s*.15,z);o.rotation.set(rnd(TAU),rnd(TAU),rnd(TAU));o.scale.set(s,s*rnd(.7,1),s*rnd(.8,1.2));c.setScalar(rnd(.75,1.25))})}
inst(ball(1,.7,.85,4),M({roughness:.7},'return .1*N(p*3.+io*9.)','c*=.7+.5*N(p*5.+io*30.)'),500,(i,o,c)=>{const a=rnd(TAU),q=rnd(.3,9),x=cos(a)*q,z=sin(a)*q;o.position.set(x,ground(x,z)+.012,z);o.rotation.set(rnd(3),rnd(3),rnd(3));o.scale.setScalar(rnd(.008,.03));c.setHSL(rnd(.055,.09),rnd(.3,.5),rnd(.12,.36))})

// ───────── the plant, read off the photograph: [x, y in photo pixels, facing (0 front, 1 right, 2 left, 3 bud), size]
const PH=[[227,70,0,1.15],[285,140,0,1.05],[143,146,0,.95],[264,254,0,1.12],[353,280,1,.8],[143,80,0,.95],[240,106,1,.8],[268,98,3,1],[283,182,1,.85],[81,250,0,1.05],[296,262,1,.85],[324,238,1,.9],[330,270,1,.7],[371,318,1,.9],[213,347,0,1.15],[310,350,0,.95],[371,354,1,.8],[152,392,0,1.18],[366,405,0,.85],[347,450,1,1],[319,380,1,.8],[66,380,2,.85],[37,551,0,1.05],[330,550,0,1],[142,580,0,.75],[203,628,0,1.12],[113,699,0,1.05],[245,372,3,.9],[277,312,1,.9],[137,207,0,.8],[326,494,3,.8],[257,540,0,.55],[164,112,3,.8],[293,425,3,.8]]
const heads=PH.map(([x,y,t,s],i)=>{const f=t==0?V(rnd(-.62,.02),rnd(-.05,.38),.9):t==1?V(.85,rnd(-.05,.3),rnd(.25,.7)):t==2?V(-.95,.1,.3):V(rnd(-.4,.4),1,rnd(.2,.6));return{p:V((x-205)/115,(832-y)/115,i<5?rnd(-.35,.35):y>500?rnd(.7,1.3):rnd()<.6?rnd(.35,1.15):rnd(-1,-.3)),f:f.normalize(),t,s:.36*s,r:rnd()}})
const bez=(a,b,c,d)=>u=>{const w=1-u;return a.clone().multiplyScalar(w*w*w).addScaledVector(b,3*w*w*u).addScaledVector(c,3*w*u*u).addScaledVector(d,u*u*u)}
const root=[[-.02,.05],[.26,.1],[-.27,.12],[.12,-.24],[.42,-.12]],stems=[]
heads.forEach((h,i)=>{const n=h.f.clone().multiplyScalar(h.t==3?.2:.3).add(V(0,h.t==3?.2:.14,0));let c,r0,r1,s0=0,s1
  if(i<5){const[x,z]=root[i],b=V(x,ground(x,z)-.15,z);c=bez(b,b.clone().add(V(rnd(-.25,.25),h.p.y*.42,rnd(-.2,.2))),h.p.clone().sub(n.multiplyScalar(2.6)),h.p);r0=.078;r1=.034;s1=.72*h.p.y/6.7;h.main=1}
  else{let best=9,m,u0;for(const s of stems.slice(0,5))for(let u=.06;u<.86;u+=.02){const q=s.c(u),dx=hypot(q.x-h.p.x,q.z-h.p.z),dy=h.p.y-q.y,e=abs(dy-(.35+.75*dx))+.55*dx;if(e<best)best=e,m=s,u0=u}
    const a=m.c(u0),d=h.p.clone().sub(a),t=m.c(u0+.02).sub(a).normalize();c=bez(a,a.clone().addScaledVector(t,d.length()*.22).add(V(d.x*.3,0,d.z*.3)),h.p.clone().sub(n.multiplyScalar(h.p.y>1.5?1.2:.8)),h.p);r0=.036;r1=.023;s0=mix(m.s0,m.s1,u0);s1=s0+.1+.07*d.length()}
  h.b=s1-.02;h.q=face(h.f,rnd(TAU));stems.push({c,r0,r1,s0,s1,L:c(0).distanceTo(c(1)),main:i<5})})
const stemG=merge(stems.map(s=>{const nu=s.main?64:22,nv=s.main?11:8,g=tube(s.c,u=>mix(s.r0,s.r1,u)*(1+.5*ss(.93,1,u))*(s.main?1+.45*exp(-u*26):1+.5*exp(-u*24)),nu,nv),A=[],B=[],U=g.attributes.uv
  for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){const u=i/nu;A.push(...s.c(u));B.push(mix(s.s0,s.s1,u),s.main?1:0);U.setX(i*(nv+1)+j,u*s.L)}
  g.setAttribute('ax',new T3.Float32BufferAttribute(A,3));g.setAttribute('gr',new T3.Float32BufferAttribute(B,2));return g}))
const stemM=plant({roughness:.62,specularIntensity:.5},'float a=u.y*6.2832;return .0035*abs(sin(a*5.+N(vec3(u.x*3.,u.y*4.,1.))*2.))+.006*N(vec3(u.x*26.,sin(a)*3.,cos(a)*3.))+.0025*vor(vec3(u.x*70.,sin(a)*7.,cos(a)*7.)).x',
  'float n=F(p*3.);c=mix(vec3(.16,.26,.06),vec3(.36,.45,.15),smoothstep(.25,.7,n));c=mix(c,vec3(.24,.075,.07),smoothstep(.52,.75,N(p*2.2+8.))*.6);c=mix(vec3(.24,.15,.075),c,smoothstep(.0,.75,p.y+n*.6-.3));c*=.8+.35*N(p*50.)','transformed=mix(ax,transformed,smoothstep(0.,.09,G-gr.x))+wind(ax);')
stemM.onBeforeCompile=(f=>s=>{f(s);s.vertexShader='attribute vec3 ax;\n'+s.vertexShader})(stemM.onBeforeCompile)
const stemO=mesh(stemG,stemM);shade(stemO);stemO.frustumCulled=false;stemO.customDepthMaterial.onBeforeCompile=(f=>s=>{f(s);s.vertexShader='attribute vec3 ax;\n'+s.vertexShader})(stemO.customDepthMaterial.onBeforeCompile)
// bristles, so stems catch a lit fringe
const hairs=[];stems.forEach(s=>{for(let i=0;i<s.L*(s.main?120:90)*(lite?.5:1);i++){const u=rnd(.01,.98),a=rnd(TAU),t=s.c(u+.01).sub(s.c(u-.01)).normalize(),n=V(cos(a),0,sin(a)).addScaledVector(t,-t.dot(V(cos(a),0,sin(a)))).normalize();hairs.push({p:s.c(u).addScaledVector(n,mix(s.r0,s.r1,u)*.96),q:face(n.addScaledVector(t,rnd(-.2,.5))),s:rnd(.018,.045),b:mix(s.s0,s.s1,u)+.05,r:rnd()})}})
const fine=[];fine.push(grow(put(new T3.ConeGeometry(.045,1,3,1,true),0,0,.5,PI/2),plant({roughness:.5},'return 0.','c=vec3(.82,.84,.66)','transformed*=smoothstep(gr.x,gr.x+.08,G);'+SWAY),hairs));fine[0].castShadow=false

await step('Growing the leaves');
// ───────── leaves: heart outline, toothed edge, folded midrib, drooping blade on its own stalk
const leafG=(k,dr)=>{const P=[V(0,0,0)],N=80;let y=0,z=0;for(let i=1;i<=N;i++){const u=i/N,a=mix(.42,-dr,u**.8);y+=sin(a)/N;z+=cos(a)/N;P.push(V(0,y,z))}
  const at=u=>{const x=min(.9999,max(0,u))*N,i=floor(x);return P[i].clone().lerp(P[i+1],x-i)},st=.3
  const blade=surf((u,v)=>{const q=v*2-1,s=abs(q),tooth=1+.075*(abs(((u*13+k*.3)%1)-.35)-.3)*ss(0,.1,u),w=1.02*max(0,u)**.43*max(0,1-u)**.92*.92*tooth,p=at(st+u*(1-st)-.2*s**1.6*(1-u)**5),x=q*w*.62
    p.x+=x;p.y+=abs(x)*.42-x*x*1.1+(.035*sin(u*10+k*2+q*2)+.03*sin(u*23+k+q*5))*s*s+(noi(u*5+k*7,q*3+9,k)-.5)*.13*s;return p},lite?14:20,lite?8:10)
  const stalk=tube(u=>at(u*(st+.03)).add(V(0,-.008,0)),u=>.021-.006*u,6,5),U=stalk.attributes.uv;for(let i=0;i<U.count;i++)U.setY(i,U.getY(i)+2);return merge([blade,stalk])}
const LV='float q=abs(u.y-.5)*2.,a=u.x-q*.27*(1.-u.x*.5),k=abs(fract(a*7.5)-.5)*2.;',
leafM=thin(plant({roughness:.66,specularIntensity:.45},`if(u.y>1.5)return .003*sin(u.y*60.);${LV}float r=exp(-q*q*900.)*.02,s=smoothstep(.80,1.,k)*.011*(1.-q*.6),n=vor(vec3(u.x*26.,u.y*22.,1.)).y;return smoothstep(.05,.012,length(fwidth(uvv)))*(-r*.8-s*.75+.0032*min(n*2.5,1.)+.012*N(vec3(u*7.,io.x))+.0004*N(vec3(u*160.,2.)))`,
  `float t=h3(floor(io*40.));if(u.y>1.5)c=vec3(.36,.42,.17);else{${LV}float v=max(exp(-q*q*700.),smoothstep(.86,1.,k)*.6*(1.-q*.5));c=mix(vec3(.105,.205,.05),vec3(.24,.36,.115),F(vec3(u*4.,t*20.)));c=mix(c,vec3(.45,.54,.24),v*.6);
  float old=smoothstep(.62,.95,t+.25*N(vec3(u*5.,t*9.))-io.y*.09);c=mix(c,vec3(.42,.30,.08),old*smoothstep(.35,1.,q+u.x*.5));c=mix(c,vec3(.17,.09,.035),smoothstep(.80,.86,N(vec3(u*vec2(16.,13.),t*50.)))*.6);c*=gl_FrontFacing?1.:1.15;}`,
  `float g=smoothstep(gr.x,gr.x+.2,G);transformed*=g;transformed=tw(transformed,vec3(1,0,0),(1.-g)*-1.2+(N(vec3(instanceMatrix[3].xy*2.-vec2(T*1.5,0),gr.y*9.))-.5)*.42);transformed=tw(transformed,vec3(0,0,1),(N(vec3(gr.y*30.,T*1.3,2.))-.5)*.35);transformed.y+=.022*sin(uv.x*9.-T*4.5+gr.y*40.)*pow(abs(min(uv.y,1.)-.5)*2.,2.)*g;`+SWAY),'.42','1.25,1.15,.35')
const leaves=[[],[],[]],dirv=(a,e)=>V(sin(a)*cos(e),sin(e),cos(a)*cos(e)),lq=(a,e,r)=>new T3.Quaternion().setFromEuler(new T3.Euler(-e,a,r,'YXZ'))
stems.forEach((s,k)=>{const n=s.main?30:floor(3+s.L*4.4);for(let i=0;i<n;i++){const u=s.main?mix(.07,.93,(i+rnd(.6))/n):mix(.1,.86,(i+rnd(.7))/n),p=s.c(u),a=i*2.4+k*1.7+rnd(-.4,.4),out=s.main?1:.68
  const q=lq(a,rnd(-.25,.35),rnd(-.35,.35)),z=out*rnd(.8,1.3)*mix(1.2,.72,ss(.3,1,p.y/6.6));
  // no blade may cross a flower or stand in front of one
  if(heads.some(h=>[.3,.55,.8,.95].some(k=>{const c=V(0,.1*(1-k)-.35*k*k,k*.85).multiplyScalar(z).applyQuaternion(q).add(p).sub(h.p),d=c.dot(h.f);return d>-.06&&d<1&&c.addScaledVector(h.f,-d).length()<h.s*1.02+z*.16})))continue
  leaves[floor(rnd(3))].push({p,q,s:z,b:mix(s.s0,s.s1,u)+.03,r:rnd()})}})
leaves.forEach((L,i)=>grow(leafG(i+1,[1,1.35,.75][i]),leafM,L,(e,c)=>c.setScalar(1)))

await step('Opening the flowers');
// ───────── flower heads: two rows of rays, a spiral of real florets, bracts and a green cup behind
const headsO=heads.filter(h=>h.t!=3).map(h=>({...h})),buds=heads.filter(h=>h.t==3).map(h=>({...h,s:h.s*.95}));headsO.forEach(h=>{h.b0=h.b});for(const h of[...headsO,...buds])Object.assign(h,{p:h.p,s:h.s})
const rayG=k=>{const L=[];for(let row=0;row<2;row++){const n=row?17:21;for(let i=0;i<n;i++){const a=(i+rnd(-.28,.28)+row*.5)/n*TAU,l=rnd(.60,.78)*(row?.93:1),w=rnd(.105,.145),lift=row?rnd(.1,.34):rnd(-.12,.16),cu=rnd(-.42,.12),tw=rnd(-.5,.5),sd=rnd(-.1,.1)
  const g=surf((u,v)=>{const q=v*2-1,b=w*sqrt(max(0,sin(PI*min(1,u*.93+.045)**.8)))*(1-.25*u*u)*(1-ss(.8,1,u)*.45),x=q*b,t=tw*u*u,r=.33+u*l;return V(r,x*cos(t)+sd*u*u,.17-row*-.025+u*l*lift+cu*u*u*l*.55+x*sin(t)-.5*q*q*b*.55*(1-.4*u)+.006*cos(q*9)*(1-u*.4))},8,4);put(g,0,0,0,0,0,a);const U=g.attributes.uv;for(let j=0;j<U.count;j++)U.setY(j,U.getY(j)*.98+.01+i+row*30);L.push(g)}}return merge(L)}
const OPEN='float g=smoothstep(gr.x,gr.x+.1,G);transformed*=g;transformed=tw(transformed,vec3(1,0,0),(N(vec3(gr.y*50.,T*1.2,1.))-.5)*.24);transformed=tw(transformed,vec3(0,1,0),(N(vec3(gr.y*70.,T*1.,5.))-.5)*.22);'
const rayM=thin(plant({roughness:.5,specularIntensity:.35},'float v=fract(u.y);return smoothstep(.10,.02,fwidth(uvv.y))*.0011*abs(sin(v*18.8))','float v=fract(u.y),k=h3(vec3(floor(u.y),io.x*90.,1.));c=mix(vec3(.88,.34,.002),vec3(.88,.56,.004),smoothstep(0.,.45,u.x+k*.25));c*=.86+.2*k;c*=.86+.2*N(vec3(u.x*5.,v*26.,k*9.));c=mix(c,vec3(.60,.15,.002),(1.-smoothstep(0.,.22,u.x))*.65)',
  `float op=smoothstep(gr.x+.07,gr.x+.3,G),rr=length(transformed.xy)-.33;vec2 dr=normalize(transformed.xy);float fa=(1.-op)*1.45+.09*sin(T*2.6+gr.y*30.+atan(dr.y,dr.x)*3.)*rr;transformed.xy=dr*(.33*mix(.75,1.,op)+rr*cos(fa)*mix(.5,1.,op));transformed.z+=rr*sin(fa)*mix(.5,1.,op);`+OPEN+SWAY),'.55','1.1,.85,.2')
const diskG=(()=>{const L=[],n=lite?190:300;for(let i=0;i<n;i++){const r=sqrt((i+.5)/n),a=i*2.39996,R=r*.385,big=lite?1.75:1.42,op=ss(.60,.80,r),z=.235+.035*sin(r*PI*.9)-.085*r*r-.05*exp(-r*r*14),g=new T3.LatheGeometry([[.0080,.012],[.0074+.005*op,.036+.02*op],[.0006,.049+.032*op]].map(([x,y])=>new T3.Vector2(x*1.12*big,y)),5);put(g,0,0,0,PI/2,0,0);put(g,0,0,0,rnd(-.18,.18),rnd(-.1,.1)+r*.55,0);put(g,R,0,z,0,0,0);put(g,0,0,0,0,0,a)
  const U=g.attributes.uv;for(let j=0;j<U.count;j++)U.setXY(j,r+rnd(-.02,.02),U.getY(j));L.push(g)}
  const cap=ball(.385,.385,.13,20);put(cap,0,0,.155);const U=cap.attributes.uv;for(let j=0;j<U.count;j++)U.setXY(j,.5,0);return merge([...L.map(g=>g),cap])})()
const diskM=plant({roughness:.75,specularIntensity:.4},'return .003*N(p*90.)','float r=u.x,t=u.y,k=h3(floor(p*60.));vec3 a=mix(vec3(.085,.07,.02),vec3(.075,.028,.012),smoothstep(.12,.5,r)),b=mix(vec3(.10,.03,.008),vec3(.62,.25,.02),smoothstep(.35,.95,t));c=mix(a*(.45+t*1.5),b,smoothstep(.58,.80,r))*(.75+.5*k)',OPEN+SWAY)
const bract=(o,row,n)=>Array.from({length:n},(_,i)=>{const a=(i+row*.5+rnd(-.2,.2))/n*TAU,l=rnd(.36,.5)*(row?.8:1),w=.095,ln=o?rnd(-.7,-.15):0;return put(surf((u,v)=>{const q=v*2-1,b=w*(1-u)**.75*(1+u*1.3),x=q*b;return o?V(.3+u*l,x,.06-row*.05+ln*u*u*l-q*q*b*.3+.004):V(.3*cos(u*1.75)+.02,x*(1-.45*u),.02+row*.02+sin(u*1.6)*.36*(1.15-.2*row)-0*q)},6,3),0,0,0,0,0,a)})
const cup=(r,h)=>surf((u,v)=>{const w=sin(u*PI*.5)**.75*r;return V(cos(v*TAU)*max(.05,w),sin(v*TAU)*max(.05,w),-.03+u*u*h)},14,28)
const greenM=thin(plant({roughness:.7,specularIntensity:.35},'return .004*abs(sin(u.y*15.7))+.004*N(p*60.)','c=mix(vec3(.12,.22,.045),vec3(.30,.42,.13),F(p*7.))*(.8+.3*u.x)',OPEN+SWAY),'.3','1.2,1.1,.4')
;[1,2].forEach(k=>grow(rayG(k),rayM,headsO.filter((h,i)=>i%2==k-1),(e,c)=>c.setScalar(1)))
grow(diskG,diskM,headsO);grow(merge([cup(.37,.2),...bract(1,0,17),...bract(1,1,14)]),greenM,headsO)
grow(merge([cup(.32,.12),...bract(0,0,15),...bract(0,1,13),...bract(1,1,9)]),greenM,buds)
grow(put(ball(.2,.2,.3,16),0,0,.16),plant({roughness:.6},'return .02*abs(sin(u.y*44.))','c=mix(vec3(.35,.36,.05),vec3(.95,.62,.03),smoothstep(.55,.2,u.x))',OPEN+SWAY),buds)

await step('Spinning the clouds');
// ───────── wool clouds far behind, lit by the same light, and dust drifting on the wind
const puffs=[];[[-34,190,34,1],[27,210,66,1.15],[74,190,30,1.2],[-84,200,58,1.2],[150,200,50,1.4],[-140,200,36,1.4]].forEach(([az,r,y,s])=>{az*=PI/180;const c=V(sin(az)*r,y,-cos(az)*r),t=V(cos(az),0,sin(az));for(let i=0;i<8;i++){const x=i/3.5-1;puffs.push([c.clone().addScaledVector(t,x*21*s+rnd(-2,2)).add(V(0,rnd(-1,5)*(1-abs(x))*s,rnd(-4,4))),s*(3.4+5.5*(1-x*x))*rnd(.8,1.15)])}})
const puffW=puffs.flatMap(p=>Array(Math.ceil(p[1]**2/6)).fill(p)),clouds=add(new T3.Group())
inst(ball(1,1,1,10),M({roughness:1,fog:false,color:0xd8dce6},'return .1*F(p*9.)','c*=.35+.7*F(p*8.)'),puffs.length,(i,o)=>{o.position.copy(puffs[i][0]);o.scale.setScalar(puffs[i][1]*.96)},clouds,false).receiveShadow=false
inst(tube(u=>V(cos(u*8.5)*(1.05-.8*u),sin(u*8.5)*(1.05-.8*u),.55*u),u=>.33*(1.05-.55*u),8,3),yarn(5,.12,0,{fog:false,sheen:0,color:0xe9ecf4}),lite?1400:2600,(i,o,c)=>{const[p,r]=puffW[floor(rnd(puffW.length))],n=V(rnd(-1,1),rnd(-1,1),rnd(-1,1)).normalize();o.position.copy(p).addScaledVector(n,r);for(const[a,b]of puffs)if(a!==p&&o.position.distanceTo(a)<b*.86)return false
  o.lookAt(o.position.clone().add(n));o.rotateZ(rnd(TAU));o.scale.setScalar(rnd(2,3.8))},clouds,false).receiveShadow=false
const dust=inst(ball(1,1,.5,3),M({roughness:1},'return 0.','c=vec3(.9,.72,.5)',`vec3 I0=instanceMatrix[3].xyz;float s0=instanceMatrix[0][0];vec3 dd=vec3(mod(I0.x+T*(.5+.5*fract(I0.y*7.))+9.,18.)-9.-I0.x,.5*sin(T*.5+I0.x*3.),.7*(N(vec3(I0.xy,T*.4))-.5));transformed+=dd/s0;`),160,(i,o)=>{o.position.set(rnd(-9,9),rnd(.1,7)**1,rnd(-4,5));o.scale.setScalar(rnd(.003,.008))},scene,false)

const at0=i=>heads[i].p.clone().addScaledVector(heads[i].f,.12),sub={hero:at0(14),low:at0(25),left:at0(17),top:at0(0),tr:at0(3),l2:at0(22),far:V(0,3,-1),base:V(.05,.35,.1),mid:V(0,3.4,0),side:at0(13),clod:V(-.75,.05,1.9)}


// ───────── light: one, from the left, plus a faint sky glow so the shadows are very dark but not empty
const hemi=add(new T3.HemisphereLight(0xa8c0ff,0x8a6a50,.17))
const sun=add(new T3.DirectionalLight(0xfff0d6,6.4));sun.position.copy(SD).multiplyScalar(40).add(V(1,2.6,0));sun.target.position.set(1,2.6,0);add(sun.target);sun.castShadow=true;Object.assign(sun.shadow.camera,{left:-8,right:9,top:7,bottom:-7,near:5,far:75});sun.shadow.mapSize.set(lite?1024:2048,lite?1024:2048);sun.shadow.normalBias=.012;sun.shadow.bias=-.0005;sun.shadow.radius=1.6
scene.fog=new T3.FogExp2(0x0d2a66,.0035)

// ───────── renderer, lens

const cam=new T3.PerspectiveCamera(45,1,.12,2600)

await step('Painting the sky');
// ───────── the painted sky: a canvas that real strokes are laid on, every frame, for ever
const SW=lite?2048:4096,cv=new T3.WebGLRenderTarget(SW,SW/4,{depthBuffer:false}),NS=lite?56:90,sA=new Float32Array(NS*8),sB=new Float32Array(NS*8),sC=new Float32Array(NS*8),ortho=new T3.Camera()
cv.texture.wrapS=T3.RepeatWrapping;cv.texture.anisotropy=8
const sG=new T3.InstancedBufferGeometry().copy(new T3.PlaneGeometry(1,1,14,1));['A','B','C'].forEach((k,i)=>sG.setAttribute(k,new T3.InstancedBufferAttribute([sA,sB,sC][i],4)));sG.instanceCount=NS*2
const sS=new T3.Scene(),sMsh=add(new T3.Mesh(sG,new T3.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,side:2,uniforms:{T:uT},vertexShader:`attribute vec4 A,B,C;varying vec2 u;varying vec4 b,k;
  void main(){u=uv;b=B;k=C;float c=cos(A.z),s=sin(A.z),x=(uv.x-.5)*A.w,y=(uv.y-.5)*C.x+C.y*uv.x*(1.-uv.x)*4.;float el=A.y+x*s+y*c,az=A.x+(x*c-y*s)/max(.12,cos(radians(clamp(A.y,0.,84.))));gl_Position=vec4((az+180.)/180.-1.,(el+6.)/48.-1.,0,1);}`,
  fragmentShader:NOISE+`varying vec2 u;varying vec4 b,k;void main(){if(u.x<k.z||u.x>k.w)discard;float y=u.y*26.+b.w*90.,br=N(vec3(y,u.x*2.2,b.w*9.))*.6+N(vec3(y*2.7,u.x*5.,3.))*.4,e=abs(u.y-.5)*2.;
  float a=smoothstep(1.,.80,e+.22*br)*smoothstep(.0,.05,u.x+.05*br)*smoothstep(1.02,.86,u.x+.28*br)*smoothstep(.18,.34,br+.42*(1.-u.x));float rim=smoothstep(.62,.86,e)*.13;gl_FragColor=vec4(b.rgb*(.80+.42*br+rim),a*.97);}`})),sS);sMsh.frustumCulled=false
const stops=[[-6,0x2a6cb0],[4,0x2364ad],[12,0x1a55a3],[22,0x124591],[34,0x0c357a],[50,0x082560],[90,0x041440]].map(([e,c])=>[e,new T3.Color(c).convertLinearToSRGB()]),accent=[0x4f9ad0,0x2f7fc4,0x0a2f80,0x3a5fc0].map(c=>new T3.Color(c).convertLinearToSRGB()),strokes=[]
const sAz=atan2(SD.x,-SD.z)*180/PI,sEl=Math.asin(SD.y)*180/PI
const newStroke=(t,big)=>{const el=-5+90*rnd()**1.35,az=rnd(-180,180),dx=((az-sAz+540)%360-180),dy=el-sEl,r=hypot(dx,dy),c=new T3.Color(),e=el+rnd(-5,5)+7*(noi(az*.06+40,el*.09)-.5)-9*exp(-r*r/500);let i=0;while(i<5&&stops[i+1][0]<e)i++
  c.copy(stops[i][1]).lerp(stops[i+1][1],min(1,max(0,(e-stops[i][0])/(stops[i+1][0]-stops[i][0]))));if(rnd()<.12)c.lerp(pick(accent),rnd(.2,.5)*(el<45?1:.4));c.multiplyScalar(rnd(.84,1.13))
  const sw=exp(-r*r/900),fl=.55*sin(az*.045+el*.05)+.4*sin(el*.13+az*.02),ang=mix(fl,atan2(dy,dx)+PI/2,sw>.35?1:0);return{az,el,ang:ang+rnd(-.1,.1)+(rnd()<.5?PI:0),len:rnd(9,13)*(big?1.4:1),w:rnd(1.5,2)*(big?1.7:1),bend:rnd(-.7,.7)+(sw>.35?-.9:0),c,s:rnd(),t0:t,d:rnd(.9,1.8),p:0}}
const paint=(t,all)=>{for(let i=0;i<NS;i++){let s=strokes[i];if(all||!s||s.p>=1)s=strokes[i]=newStroke(t+(all?0:rnd(.5)),all==2);const p=all?1:min(1,max(0,(t-s.t0)/s.d))**.8;for(let k=0;k<2;k++){const o=(i*2+k)*4;if(o+3>=NS*8)break
    const az=s.az+(k?(s.az<0?360:-360):0);sA.set([az,s.el,s.ang,s.len],o);sB.set([s.c.r,s.c.g,s.c.b,s.s],o);sC.set([s.w,s.bend,s.p,p],o)}s.p=p}
  'ABC'.split('').forEach(k=>sG.attributes[k].needsUpdate=true);const ac=R.autoClear;R.autoClear=false;R.setRenderTarget(cv);R.render(sS,ortho);R.setRenderTarget(null);R.autoClear=ac}
R.setRenderTarget(cv);R.setClearColor(0x1c4f9c,1);R.clear();R.setRenderTarget(null);for(let i=0;i<40;i++)paint(0,2);for(let i=0;i<70;i++)paint(0,1);strokes.length=0
const skyM=new T3.ShaderMaterial({side:1,depthWrite:false,blending:T3.NoBlending,uniforms:{m:{value:cv.texture},T:uT,air:{value:1}},vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position.z=gl_Position.w*.99999;}',
  fragmentShader:NOISE+`varying vec3 d;uniform sampler2D m;uniform float air;vec3 S(vec2 u){vec3 c=textureLod(m,u,0.).rgb;return c*c;}float l(vec2 u){return dot(textureLod(m,u,0.).rgb,vec3(.4));}
  void main(){vec3 n=normalize(d);float el=degrees(asin(n.y));if(el<-2.)el=-4.-el;vec2 u=vec2(atan(n.x,-n.z)/6.28318+.5,(el+6.)/96.),e=vec2(1./${SW}.,4./${SW}.);float b=l(u+e*1.2)-l(u-e*1.2);
  vec3 c=S(u);if(n.y<0.)c=mix(c,S(u+vec2(.37,.13)),smoothstep(.0,-.05,n.y));c*=1.+clamp(b*2.6,-.35,.5);float g=max(dot(n,SD),0.);c+=vec3(1.,.88,.62)*(pow(g,40.)*.10+pow(g,260.)*.8+smoothstep(.9994,.9997,g)*9.);gl_FragColor=vec4(c*.72*air,air);}`})
const sky=add(new T3.Mesh(new T3.SphereGeometry(1,48,32),skyM));sky.frustumCulled=false;sky.renderOrder=-1



/* ===== the badges: any small picture, knitted row by row, stuffed, backed with black yarn and grown on a green yarn stalk ===== */
await step('Knitting the badges');
const stGeo=(()=>{const P=[],Nn=[],Y=[],I=[],SG=3,SD2=5;for(const s of[-1,1]){const b=P.length/3,C=t=>V(s*(.06+.36*t**.75),-.78+1.55*t,.30+.34*sin(PI*min(1,t*1.08)));for(let i=0;i<=SG;i++){const t=i/SG,c=C(t),Tn=C(min(1,t+.02)).sub(C(max(0,t-.02))).normalize(),n=V(0,0,1).addScaledVector(Tn,-Tn.z).normalize(),bi=V().crossVectors(Tn,n),r=.31*sin(PI*min(1,max(0,.12+.8*t)))**.55;for(let j=0;j<=SD2;j++){const a=j/SD2*TAU,d=n.clone().multiplyScalar(cos(a)).addScaledVector(bi,sin(a));P.push(c.x+d.x*r,c.y+d.y*r,c.z+d.z*r);Nn.push(d.x,d.y,d.z);Y.push(t,j/SD2)}}
  for(let i=0;i<SG;i++)for(let j=0;j<SD2;j++){const q=b+i*(SD2+1)+j,w=q+SD2+1;I.push(q,q+1,w,q+1,w+1,w)}}const g=new T3.BufferGeometry();g.setAttribute('position',new T3.Float32BufferAttribute(P,3));g.setAttribute('normal',new T3.Float32BufferAttribute(Nn,3));g.setAttribute('uv',new T3.Float32BufferAttribute(Y,2));g.setIndex(I);return g})();
const stM=M({roughness:.95,sheen:.6,sheenRoughness:.5,sheenColor:0xffd8c8},'return 0.','float a=u.x*9.+u.y*6.2832,k=1.-smoothstep(.6,1.8,fwidth(a));c*=mix(.86,.52+.62*abs(sin(a)),k)*(.62+.38*smoothstep(.2,.75,p.z));em=c*.16;c*=1.15');
const badges=(extra||[]).map((pic,i)=>{const g=new T3.Group(),n=pic.n,al=(x,y)=>x<0||y<0||x>=n||y>=n?0:pic.data[((y|0)*n+(x|0))*4+3]/255,G2=48,inD=new Float32Array(G2*G2),col=(x,y)=>{let r=0,h=0,b=0,w=1e-6;for(let q=-2;q<=2;q+=2)for(let e=-2;e<=2;e+=2){const X=min(n-1,max(0,x+q|0)),Y=min(n-1,max(0,y+e|0)),o=(Y*n+X)*4,a=pic.data[o+3];r+=pic.data[o]*a;h+=pic.data[o+1]*a;b+=pic.data[o+2]*a;w+=a}return[r/w/255,h/w/255,b/w/255]};
  // how far each spot is from the edge, for the stuffing
  const cell=n/G2;for(let y=0;y<G2;y++)for(let x=0;x<G2;x++){if(al((x+.5)*cell,(y+.5)*cell)<.5)continue;let d=9;for(let q=-9;q<=9;q++)for(let e=-9;e<=9;e++){const h=hypot(q,e);if(h<d&&al((x+q+.5)*cell,(y+e+.5)*cell)<.5)d=h}inD[y*G2+x]=d}
  const dist=(x,y)=>{x=x/cell-.5;y=y/cell-.5;const X=floor(x),Y=floor(y),f=(a,b)=>a<0||b<0||a>=G2||b>=G2?0:inD[b*G2+a],u=x-X,v=y-Y;return mix(mix(f(X,Y),f(X+1,Y),u),mix(f(X,Y+1),f(X+1,Y+1),u),v)},hill=(x,y)=>.30*sqrt(1-(1-min(1,dist(x,y)/8))**2);
  const S=[],sw=.088,sh=.070,toP=(x,y)=>[(x+1)*n/2,(1-y)*n/2],Mx=new T3.Matrix4(),X=V(),Yv=V(),Z=V(),put1=(x,y,z,nx,ny,nz,s,c,up=V(0,1,0))=>{Z.set(nx,ny,nz).normalize();X.crossVectors(up,Z).normalize();Yv.crossVectors(Z,X);Mx.makeBasis(X.multiplyScalar(sw*s),Yv.multiplyScalar(sh*s),Z.multiplyScalar(sw*.8*s)).setPosition(x,y,z);S.push([Mx.clone(),c])};
  for(let y=-1;y<1;y+=sh)for(let x=-1;x<1;x+=sw){const[a,b]=toP(x,y);if(al(a,b)<.5)continue;const h=hill(a,b),e=3,gx=(hill(a+e,b)-hill(a-e,b))/(2*e*2/n),gy=-(hill(a,b+e)-hill(a,b-e))/(2*e*2/n);put1(x,y,h,-gx*.7,-gy*.7,1,1,col(a,b))}
  // the edge: walk round it and wrap it in rows of black yarn, then close the back
  const ink=[.02,.015,.03],st=.075;for(let y=-1.04;y<1.04;y+=st)for(let x=-1.04;x<1.04;x+=st){const[a,b]=toP(x,y),r=st*n/2;const inside=al(a,b)>=.5;let k=0,gx=0,gy=0;for(let q=0;q<12;q++){const t=q/12*TAU,o=al(a+cos(t)*r*1.15,b+sin(t)*r*1.15)>=.5;k+=o;if(!o){gx+=cos(t);gy-=sin(t)}}if(k>0&&(!inside||k<12)&&(inside||k>3)){const l=hypot(gx,gy)||1;for(let z=0;z<4;z++)put1(x+gx/l*.02,y+gy/l*.02,-.02-z*.088,gx/l,gy/l,.12,1.12,ink,V(0,0,1))}if(inside&&(floor(x/st+99)+floor(y/st+99))%2===0)put1(x,y,-.32,.01,0,-1,1.75,ink)}
  const o=new T3.InstancedMesh(stGeo,stM,S.length);S.forEach(([m4,c],j)=>{o.setMatrixAt(j,m4);o.setColorAt(j,Co.setRGB(...c,T3.SRGBColorSpace))});o.castShadow=o.receiveShadow=true;o.frustumCulled=false;g.add(o);
  const stalk=new T3.Group();scene.add(g,stalk);return{g,stalk,hot:0,lay:-1}});
const vine=yarn(11,.02,.05,{color:0x3f8a2e}),leafY=yarn(7,.02,.05,{color:0x58a83a});
function layBadges(a){const lay=a<.95?1:0;badges.forEach((b,i)=>{if(b.lay===lay)return;b.lay=lay;const[x,y,z,r]=spot(i,a);b.p=V(x,y,z);b.r=r;b.stalk.clear();const y0=ground(x,z)-.1,foot=V(x-.25+.2*i,y0,z-.15),c=bez(foot,foot.clone().add(V(.1,(y-y0)*.4,0)),V(x-.12,y-r*1.5,z-.1),V(x,y-r*.7,z-.12*r));b.c=c;
  const t=mesh(tube(c,u=>.055*r/.78*(1-.2*u),40,8),vine,b.stalk);t.frustumCulled=false;for(const[s,u]of[[1,.32],[-1,.5]]){const p=c(u),l=mesh(surf((U,v)=>{const w=sin(PI*min(1,U*.97+.02))**.8*.13,q=v*2-1;return V(s*U*.52,.16*sin(U*2.4)+abs(q)*w*.35,q*w).multiplyScalar(r/.78)},14,6),leafY,b.stalk);l.position.copy(p);l.rotation.y=.5*s;l.frustumCulled=false}})}
function sway(t,dt,hot){badges.forEach((b,i)=>{b.hot+=((hot===i?1:0)-b.hot)*(1-exp(-dt*8));const w=sin(t*.9+i*1.7)*.5+sin(t*2.1+i)*.2;b.g.position.set(b.p.x+.03*w,b.p.y+.015*sin(t*1.3+i),b.p.z);b.g.rotation.set(-.06+.03*sin(t*1.1+i*2),(i-1)*-.10+.10*sin(t*.7+i)*(1-b.hot),-.05*w);b.g.scale.setScalar(b.r*(1+.13*b.hot))})}

/* ===== lens ===== */
let vw=960,vh=540,vdp=1,scale=1;const rt=new T3.WebGLRenderTarget(8,8,{type:T3.HalfFloatType,samples:lite?2:4,depthTexture:new T3.DepthTexture(8,8,T3.UnsignedIntType)});
const dof=new T3.ShaderMaterial({depthTest:false,depthWrite:false,transparent:false,blending:T3.NoBlending,uniforms:{t:{value:rt.texture},z:{value:rt.depthTexture},F:{value:30},K:{value:1},r:{value:new T3.Vector2()},nf:{value:new T3.Vector2()},air:{value:1}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0,1);}',
 fragmentShader:`varying vec2 u;uniform sampler2D t,z;uniform float F,K,air;uniform vec2 r,nf;float D(vec2 p){float d=texture2D(z,p).x;return nf.x*nf.y/(nf.y-d*(nf.y-nf.x));}float coc(float d){return min(abs(1./F-1./d)*K,1.)*r.y*.013;}
 vec3 aces(vec3 v){v=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*v;vec3 a=v*(v+.0245786)-.000090537,b=v*(.983729*v+.432951)+.238081;return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*(a/b),0.,1.);}
 void main(){vec4 c=min(texture2D(t,u),vec4(9.));if(air>.01){float cd=D(u),q=r.y*.013,st=q*q/${lite?26:40}.,n=1.,rad=st,cs=coc(cd),a=fract(sin(dot(gl_FragCoord.xy,vec2(12.9,78.2)))*437.)*6.28;for(int i=0;i<${lite?26:40};i++){a+=2.39996;vec2 p=u+vec2(cos(a),sin(a))*rad/r;float sd=D(p),s=coc(sd);if(sd>cd)s=min(s,cs*2.);c+=mix(c/n,min(texture2D(t,p),vec4(9.)),smoothstep(rad-.5,rad+.5,s));n+=1.;rad+=st/rad;if(rad>q)break;}c/=n;}
  vec2 v=u-.5;c.rgb*=1.-.55*dot(v,v)*air;float al=clamp(c.a,0.,1.);vec3 o=aces(c.rgb*1.02/.6);o=mix(o*12.92,1.055*pow(max(o,1e-5),vec3(1./2.4))-.055,step(.0031308,o));gl_FragColor=vec4(o*min(1.,al*1.0),al);}`});
const fsS=new T3.Scene();{const m=new T3.Mesh(new T3.PlaneGeometry(2,2),dof);m.frustumCulled=false;fsS.add(m)}
function size(){const dp=min(vdp,lite?1:1.25)*scale,w=max(2,round(vw*dp)),h=max(2,round(vh*dp));R.setSize(w,h,false);rt.setSize(w,h);dof.uniforms.r.value.set(w,h);layBadges(vw/vh)}
const dusk=makeDusk(T3,10),sunS=V(1,0,0),mid0=V(0,-10,0),tgt0=V(1,2.6,0);scene.add(dusk);
let T=30,nth=0,slow=.012,calm=0,refit=true;uG.value=1.35;clouds.traverse(o=>o.castShadow=false);
const A3=v=>[v.x,v.y,v.z],SEE=[...[0,3,14,17,22,25,13].map(i=>({r:.42,h:1.15,p:()=>A3(at0(i))})),{r:.9,h:4.5,p:()=>[.1,3.6,0]},...badges.map(b=>({r:.7,h:1.7,p:()=>A3(b.p)}))],rover=makeRover({reach:3,far:34,top:16,floor:(x,z)=>ground(x,z)+.2,things:()=>SEE,sight:(o,d)=>{let z=60;for(let k=.2;k<60;k*=1.12)if(o[1]+d[1]*k<ground(o[0]+d[0]*k,o[2]+d[2]*k)){z=k;break}return ballsHit(o,d,SEE,z)}});
return{size(w,h,dp){vw=w;vh=h;vdp=dp;refit=true},
  frame(m){if(refit){refit=false;size()}const d=min(m.dt,.05),k=m.k;T+=d;uT.value=T;clouds.rotation.y=T*.0012;sway(T,d,m.hot??-1);if(k>0&&nth%2===0)paint(T,0);
    uCurve.value=m.curve||0;skyM.uniforms.air.value=k;sky.visible=k>0;clouds.visible=k>.35;dust.visible=k>.9;scene.fog.density=.0035*k;dof.uniforms.air.value=k;hemi.intensity=mix(.8,.17,k);fine.forEach(o=>o.visible=k>.02);if(m.sun)sunS.fromArray(m.sun);sun.position.copy(sunS).lerp(SD,m.sun?k:1).normalize().multiplyScalar(40).add(tgt0);dusk.set(mid0,sunS,m.sun?1-k:0);R.shadowMap.needsUpdate=nth++%(k>0?2:8)===0;
    let o=null;if(m.enter)rover.enter(m.enter);if(m.input){o=rover.step(m.dt,{...m.input,aspect:vw/vh});cam.position.fromArray(o.pos);cam.quaternion.fromArray(o.q);cam.fov=o.fov}else{cam.position.fromArray(m.pos);cam.quaternion.fromArray(m.q);cam.fov=m.fov}
    const l=cam.position.length();cam.near=max(.08,(l-40)*.4);cam.far=300+l*1.5;cam.aspect=vw/vh;cam.updateProjectionMatrix();cam.updateMatrixWorld();dof.uniforms.nf.value.set(cam.near,cam.far);const F=o?o.focus:m.focus;dof.uniforms.F.value=F;dof.uniforms.K.value=1.5*k*(o?o.ap:m.ap??1)*(1/Math.tan(cam.fov*PI/360))**1.5*min(1.6,max(.35,F/9));
    const W=rt.width,H=rt.height,on=!!m.rect&&k<=0,rx=on?max(0,floor(m.rect[0]*W)):0,ry=on?max(0,floor(m.rect[1]*H)):0,rw=on?max(1,min(W-rx,Math.ceil(m.rect[2]*W))):W,rh=on?max(1,min(H-ry,Math.ceil(m.rect[3]*H))):H;rt.scissorTest=on;rt.scissor.set(rx,ry,rw,rh);if(on){R.setScissorTest(false);R.setRenderTarget(null);R.setClearColor(0,0);R.clear()}R.setScissorTest(on);R.setScissor(rx,ry,rw,rh);R.setRenderTarget(rt);R.setClearColor(0,0);R.clear();R.render(scene,cam);R.setRenderTarget(null);R.render(fsS,ortho);
    if(m.dt<.3)slow=mix(slow,m.dt,.06);if(m.steady&&++calm>60){if(slow>.024&&scale>.45){scale*=.84;refit=true;calm=0}else if(slow<.0172&&scale<1){scale=min(1,scale*1.1);refit=true;calm=-240}}
    return o?{pos:o.pos,q:o.q,fov:o.fov,focus:o.focus,ap:o.ap,want:o.want,auto:o.auto}:null}}
}
