// WVY World: the yarn island. Stitches, sky, sea, plants, yacht, birds, letters, lens and camera stops.
import { Vector3 as N, Color as Nt, Vector4 as de, BufferGeometry as me, BufferAttribute as ae, MeshPhysicalMaterial as Zn, MeshDepthMaterial as vs, TubeGeometry as qi, CatmullRomCurve3 as ge, TorusKnotGeometry as Rr, IcosahedronGeometry as Ar, Float32BufferAttribute as Xt, Matrix4 as Kt, Quaternion as Qt, Group as le, InstancedMesh as br, InstancedBufferAttribute as We, Mesh as te, LineBasicMaterial as Ms, LineSegments as Er, ShaderChunk as Ht, DirectionalLight as Zi, HemisphereLight as Pr, WebGLRenderTarget as we, ShaderMaterial as He, InstancedBufferGeometry as $i, Scene as In, Camera as Vi, SphereGeometry as fi, PMREMGenerator as Wi, Euler as vn, PlaneGeometry as _s, OrthographicCamera as Gi, DepthTexture as Xi, Vector2 as bt, PerspectiveCamera as Ue } from '../../vendor/three.module.min.js';
import { CHAPTERS } from '../content.js';
import { Uni } from '../core/layout.js';

var I=(i=0,t=0,e=0)=>new N(i,t,e),ut=i=>new Nt(i),Et=(i,t=0,e=1)=>Math.min(e,Math.max(t,i)),Dt=(i,t,e)=>i+(t-i)*e,Bt=(i,t,e)=>{let n=Et((e-i)/(t-i));return n*n*(3-2*n)};
function ye(i){return()=>{i=i+1831565813|0;let t=Math.imul(i^i>>>15,1|i);return t=t+Math.imul(t^t>>>7,61|t)^t,((t^t>>>14)>>>0)/4294967296}}
var th=i=>{let t=Math.sin(i*127.1+311.7)*43758.5453;return t-Math.floor(t)};
function Nr(i){let t=Math.floor(i),e=i-t,n=e*e*e*(e*(e*6-15)+10);return Dt(th(t),th(t+1),n)*2-1}
var $n={uTime:{value:0},uGust:{value:1},uCurve:{value:0},uSpace:{value:0},uTurn:{value:0}};
// ---- flat ground bent onto a ball. uCurve = 1 / radius; 0 leaves everything flat
export const CURVE=`
uniform float uCurve;
vec3 curve(vec3 p) { if (uCurve < 1e-5) return p; float r = length(p.xz), a = min(r * uCurve, 3.14159), s = sin(a), h = sin(a * 0.5); vec2 d = p.xz / max(r, 1e-4); return vec3(d.x * (s / uCurve + p.y * s), p.y * cos(a) - 2.0 * h * h / uCurve, d.y * (s / uCurve + p.y * s)); }
vec3 curveN(vec3 n, vec3 p) { if (uCurve < 1e-5) return n; float r = length(p.xz), a = min(r * uCurve, 3.14159), s = sin(a), c = cos(a); vec2 d = p.xz / max(r, 1e-4); float k = dot(n.xz, d); vec2 t = n.xz - k * d + d * (k * c + n.y * s); return vec3(t.x, n.y * c - k * s, t.y); }
`;

function eh({origin:i=[0,0,0],dir:t=[1,0,0],len:e=1,k:n=5,speed:s=3,phase:r=0,a:o=[0,0,0],b:a=[0,0,0],s:c=[0,0,0]}={}){let l=f=>({value:new N(...f)}),h=new N(...t).normalize();return{uBO:l(i),uBD:{value:h},uBA:l(o),uBB:l(a),uBS:l(c),uBP:{value:new de(e,n,s,r)}}}
function Es(i){let c=new me,x=[],o=0;for(let g of i){for(let k of g.index.array)x.push(k+o);o+=g.attributes.position.count}c.setIndex(x);for(let k in i[0].attributes){let a=i.map(g=>g.attributes[k]),n=0,r=new Float32Array(a.reduce((q,b)=>q+b.array.length,0));for(let b of a)r.set(b.array,n),n+=b.array.length;c.setAttribute(k,new ae(r,a[0].itemSize))}return c}
var Y0=`
uniform float uTime, uGust;
vec2 gustField(vec2 p, float t) {
  float g = 0.55 + 0.45 * sin(t * 0.9 - p.x * 0.22 + p.y * 0.1);
  g *= 0.7 + 0.3 * sin(t * 2.3 - p.x * 0.5 + sin(t * 0.37) * 3.0);
  vec2 d = vec2(1.0, 0.22) * (0.25 + g);
  d += 0.32 * vec2(sin(t * 3.1 + p.x * 1.1 + p.y * 0.8), cos(t * 2.7 + p.y * 1.3 - p.x * 0.7));
  d += 0.12 * vec2(sin(t * 7.3 + p.x * 3.1), cos(t * 6.1 + p.y * 3.7));
  return d * uGust;
}
vec3 windOffset(vec3 p) {
#if defined( WIND_GRASS )
  float f = aFlex * aSwayW;
  vec2 g = gustField(p.xz, uTime + p.y * 0.12) * f;
  return vec3(g.x, -dot(g, g) * 0.35 / max(f, 0.05), g.y);
#elif defined( WIND_PALM )
  vec2 base = modelMatrix[3].xz;
  vec2 tr = gustField(base * 0.5, uTime * 0.8) * aSwayW * 0.62;
  vec2 fr = gustField(p.xz * 0.6, uTime * 1.25 + p.y * 0.2) * aFlex;
  float fl = sin(uTime * 9.0 + p.x * 4.0 + p.z * 5.0) * 0.07 + sin(uTime * 14.0 + p.z * 7.0) * 0.035;
  return vec3(tr.x + fr.x, -dot(tr, tr) * 0.12 - length(fr) * 0.22 + (fl + fr.x * 0.25) * aFlex, tr.y + fr.y);
#else
  return vec3(0.0);
#endif
}
#if defined( WIND_BEND )
uniform vec3 uBO, uBD, uBA, uBB, uBS;
uniform vec4 uBP;
vec3 bendOff(vec3 p) {
  float f = clamp(dot(p - uBO, uBD) / uBP.x, 0.0, 1.0);
  float w = f * f * (1.5 - 0.5 * f);
  float ph = f * uBP.y - uTime * uBP.z + uBP.w;
  return (uBA * sin(ph) + uBB * cos(ph) + uBS) * w;
}
#else
vec3 bendOff(vec3 p) { return vec3(0.0); }
#endif
`;
function Ua(i,t={}){let e={};t.wind==="grass"&&(e.WIND_GRASS=""),t.wind==="palm"&&(e.WIND_PALM=""),t.stitch&&(e.YARN_STITCH=""),t.bend&&(e.WIND_BEND=""),t.twist&&(e.YARN_TWIST=""),t.knit&&(e.YARN_KNIT=""),t.mat&&(e.MATS=""),t.sky&&(e.SKYFAR=""),t.depth&&(e.WDEPTH=""),i.isLineBasicMaterial&&(e.FUZZ=""),i.defines=Object.assign({},i.defines||{},e);let n=t.reveal||{value:1e9},s=t.tighten||{value:1},r={value:t.twistFreq??2.6};return i.onBeforeCompile=o=>{Object.assign(o.uniforms,$n,{uReveal:n,uTighten:s,uTwist:r,uGlow:t.glow&&t.glow.isColor!==!0&&typeof t.glow==="object"?t.glow:{value:t.glow??0}},t.bend||{},t.mat||{});let a=`
attribute float aOrder;
attribute float aFlex;
attribute float aSwayW;
uniform float uReveal, uTighten;
varying float vAge, vFresh;
varying vec2 vYUv;
varying vec3 vWPos;
${MAT_COMMON}
${Y0}
${CURVE}
`;o.vertexShader=a+o.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
float age = uReveal - aOrder;
vAge = age;
vFresh = age < 0.0 ? 0.0 : 1.0 - smoothstep(0.0, uTighten, age);
vYUv = uv;
#ifdef MATS
  #ifdef USE_INSTANCING
    vOP = instanceMatrix[3].xyz;
  #else
    vOP = position;
  #endif
  { float yn = yarnness(sweepK(vOP));
  #ifdef YARN_STITCH
    transformed *= smoothstep(0.0, 1.0, yn);
  #elif !defined( FUZZ )
    transformed += normal * uMOut * (1.0 - yn);
  #endif
  }
#endif
#ifdef YARN_STITCH
  if (age < 0.0) { transformed *= 0.0; }
  else { transformed.xy *= 1.0 + 0.3 * vFresh; transformed.z += 0.65 * vFresh; }
#endif
`).replace("#include <project_vertex>",`
vec4 mvPosition = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
  mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition.xyz += bendOff(mvPosition.xyz);
vec4 wpos = modelMatrix * mvPosition;
wpos.xyz += windOffset(wpos.xyz);
vWPos = wpos.xyz;
#ifndef SKYFAR
{ vec3 wf = wpos.xyz; wpos.xyz = curve(wf);
  #if !defined( FUZZ ) && !defined( WDEPTH )
  vNormal = normalize((viewMatrix * vec4(curveN((vec4(vNormal, 0.0) * viewMatrix).xyz, wf), 0.0)).xyz);
  #endif
}
#endif
mvPosition = viewMatrix * wpos;
gl_Position = projectionMatrix * mvPosition;
`).replace("#include <worldpos_vertex>",`
#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined( USE_SHADOWMAP ) || defined( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
  vec4 worldPosition = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
    worldPosition = instanceMatrix * worldPosition;
  #endif
  worldPosition.xyz += bendOff(worldPosition.xyz);
  worldPosition = modelMatrix * worldPosition;
  worldPosition.xyz += windOffset(worldPosition.xyz);
  #ifndef SKYFAR
  worldPosition.xyz = curve(worldPosition.xyz);
  #endif
#endif
`),o.fragmentShader=`
uniform float uTwist;
varying float vAge, vFresh;
varying vec2 vYUv;
varying vec3 vWPos;
uniform float uGlow, uTime;
${MAT_COMMON}
${MAT_LIB}
float yHash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
`+o.fragmentShader.replace("#include <clipping_planes_fragment>",`#include <clipping_planes_fragment>
if (vAge < 0.0) discard;
`).replace("#include <color_fragment>",`#include <color_fragment>
float yH = 0.0;
#ifdef YARN_TWIST
{
  float ph = vYUv.y * 3.0 + vYUv.x * uTwist;
  float fade = 1.0 - smoothstep(0.3, 0.8, fwidth(ph));
  float s = sin(6.2831853 * ph);
  float fib = yHash(floor(vYUv * vec2(48.0, 22.0) + floor(vec2(ph * 3.0, 0.0))));
  diffuseColor.rgb *= 1.0 + (0.20 * s - 0.06) * fade + (fib - 0.5) * 0.22 * fade;
  yH = (s * 0.5 + fib * 0.35) * 0.0032 * fade;
}
#endif
#ifdef YARN_KNIT
{
  vec2 k = vec2(vYUv.x * 4.0, vYUv.y * 16.0);
  float ph = k.y + abs(fract(k.x) - 0.5) * 1.6;
  float fade = 1.0 - smoothstep(0.3, 0.9, fwidth(ph));
  float s = sin(6.2831853 * ph);
  float col = 1.0 - smoothstep(0.0, 0.12, abs(fract(k.x) - 0.5));
  diffuseColor.rgb *= 1.0 + (0.17 * s - col * 0.16) * fade;
  yH = s * 0.0035 * fade;
}
#endif
#ifdef MATS
  float mK = sweepK(vOP), mY = yarnness(mK), mR = 0.86, mM = 0.0; vec3 mE = vec3(0.0);
  #ifdef FUZZ
    if (mY < 0.5) discard;
  #elif !defined( YARN_STITCH )
  { vec3 mp = vOP * uMSc; float fac = pow(1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition))), 2.0);
    vec3 cA = diffuseColor.rgb, cB = cA, eA = vec3(0.0), eB = eA; float rA = 0.86, rB = rA, mA = 0.0, mB = 0.0, hA = yH, hB = yH;
    if (mK < 0.999) matl(uMA, mp, vYUv, fac, uTime, cA, rA, mA, hA, eA);
    if (mK > 0.001) matl(uMB, mp, vYUv, fac, uTime, cB, rB, mB, hB, eB);
    diffuseColor.rgb = mix(cA, cB, mK); mR = mix(rA, rB, mK); mM = mix(mA, mB, mK); yH = mix(hA, hB, mK); mE = mix(eA, eB, mK) + vec3(1.0, 0.62, 0.25) * mK * (1.0 - mK) * 2.2; vec3 mn = normalize(vNormal); float band = 0.5 + 0.5 * sin(mn.y * 5.2 + mn.x * 2.6 + 0.6); mE += (diffuseColor.rgb + vec3(0.06)) * mM * (0.12 + 1.15 * band * band * band); }
  #endif
#endif
`).replace("#include <metalnessmap_fragment>",`#include <metalnessmap_fragment>
#ifdef MATS
  roughnessFactor = mR; metalnessFactor = mM;
#endif
`).replace("#include <lights_physical_fragment>",`#include <lights_physical_fragment>
#ifdef MATS
  material.sheenColor *= mY;
#endif
`).replace("#include <normal_fragment_maps>",`#include <normal_fragment_maps>
#if defined( YARN_TWIST ) || defined( YARN_KNIT ) || defined( MATS )
{
  vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition);
  vec3 r1 = cross(sy, normal), r2 = cross(normal, sx);
  float det = dot(sx, r1);
  vec3 grad = sign(det) * (dFdx(yH) * r1 + dFdy(yH) * r2);
  normal = normalize(abs(det) * normal - grad);
}
#endif
`).replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
totalEmissiveRadiance += (diffuseColor.rgb + 0.12) * vFresh * vFresh * 0.9;
#ifdef MATS
totalEmissiveRadiance += mE + diffuseColor.rgb * uGlow * mix(0.35, 1.0, mY);
#else
totalEmissiveRadiance += diffuseColor.rgb * uGlow;
#endif
`)},i}
function Ln(i={}){let t=new Zn({color:16777215,vertexColors:!!i.vertexColors,roughness:i.roughness??.86,metalness:0,sheen:1,sheenRoughness:.55,sheenColor:new Nt(i.sheen??6965928).multiplyScalar(i.sheenAmt??.55),envMapIntensity:i.env??.42,side:i.side??0});return Ua(t,i)}
function Z0(i={}){let t=new vs({depthPacking:3201,side:2});return Ua(t,{reveal:i.reveal,tighten:i.tighten,wind:i.wind,stitch:i.stitch,bend:i.bend,sky:i.sky,depth:!0})}
function ih(i=1){let t=e=>{let n=[[-.42,.68,-.08],[-.34,.34,.2],[-.18,-.08,.28],[-.07,-.48,0]].map(([s,r,o])=>I(s*e,r,o));return new qi(new ge(n),3,.215,i?5:4,!1)};return Es([t(1),t(-1)])}
function $0(){return new Rr(.55,.24,40,6,2,3)}
function J0(){return new Ar(.5,1)}
var sh={v:ih(),knot:$0(),pom:J0()};
function rh(i){sh.v=ih(i)}
function ws(i,t,e,n=7,s=!0){let r=i.computeFrenetFrames(e,i.closed),o=i.getLength(),a=[],c=[],l=[],h=[],f=[],p=typeof t=="function"?t:()=>t,m=Math.max(p(.5),1e-4),_=I(),g=I();for(let y=0;y<=e;y++){let x=y/e;i.getPointAt(x,_);let b=p(x);s&&!i.closed&&(y===0||y===e)&&(b*=e>=8?.45:.8);for(let v=0;v<=n;v++){let S=v/n*Math.PI*2;g.set(0,0,0).addScaledVector(r.normals[y],Math.cos(S)).addScaledVector(r.binormals[y],Math.sin(S)),a.push(_.x+g.x*b,_.y+g.y*b,_.z+g.z*b),c.push(g.x,g.y,g.z),l.push(x*o/(m*14),v/n),f.push(x)}}let d=n+1;for(let y=0;y<e;y++)for(let x=0;x<n;x++){let b=y*d+x,v=b+d;h.push(b,b+1,v,v,b+1,v+1)}let u=new me;return u.setIndex(h),u.setAttribute("position",new Xt(a,3)),u.setAttribute("normal",new Xt(c,3)),u.setAttribute("uv",new Xt(l,2)),u.userData.s=f,u}
function Fr(i,t,e,n){let s=i.attributes.position.count,r=new Float32Array(s*e);for(let o=0;o<s;o++){let a=n(o);e===1?r[o]=a:a.isColor?(r[o*3]=a.r,r[o*3+1]=a.g,r[o*3+2]=a.b):r.set(a,o*e)}i.setAttribute(t,new ae(r,e))}
var K0=7,ee=class{constructor(t,e={}){this.name=t,this.o=e,this.cursor=0,this.sets={v:[],knot:[],pom:[]},this.surfaces=[],this.cords=[],this.fuzz=[],this.rand=ye(K0++*977)}_pushFuzz(t,e,n,s,r,o,a,c){let l=this.rand;for(let h=0;h<c;h++){let f=I(l()-.5,l()-.5,l()-.5).multiplyScalar(1.7).add(e).normalize(),p=t.clone().add(I(l()-.5,l()-.5,l()-.5).multiplyScalar(a)).addScaledVector(e,a*.25),m=p.clone().addScaledVector(f,a*(.5+l()));this.fuzz.push({a:p,b:m,color:n,order:s,flex:r,sway:o})}}addSurface(t){let e=t.fn,n=t.closed??!0,s=t.flex||(()=>0),r=t.sway||(()=>0),o=t.stitchW??.045,a=t.stitchH??.045,c=v=>n?(v%1+1)%1:Et(v,0,1),l=.001,h=(v,S)=>{let w=e(v,S),A=Et(S,.004,.996),M=e(c(v+l),A).sub(e(c(v-l),A));n&&(v<l||v>1-l)&&M.copy(e(l,A).sub(e(1-l,A)));let E=e(v,Math.min(1,A+l)).sub(e(v,Math.max(0,A-l)));M.lengthSq()<1e-14&&M.set(1,0,0),E.lengthSq()<1e-14&&E.set(0,1,0);let D=I().crossVectors(M,E).normalize();return t.inside?D.dot(w.clone().sub(t.inside(v,S)))<0&&D.negate():t.up&&D.dot(t.up(v,S))<0&&D.negate(),{P:w,du:M.normalize(),dv:E.normalize(),N:D}},f=0;for(let v of[.13,.37,.62,.87]){let S=e(v,0),w=0;for(let A=1;A<=24;A++){let M=e(v,A/24);w+=M.distanceTo(S),S=M}f=Math.max(f,w)}let p=Math.max(2,Math.round(f/a)),m=[],_=[0],g=[];for(let v=0;v<p;v++){let S=(v+.5)/p,w=e(0,S),A=0;for(let E=1;E<=32;E++){let D=e(E/32,S);A+=D.distanceTo(w),w=D}let M=Math.max(n?4:1,Math.round(A/o));m.push(M),g.push(A/M),_.push(_[v]+M)}let d=_[p],u=this.cursor,y=f/p,x=this.rand,b=new Kt;if(!t.noStitch)for(let v=0;v<p;v++){let S=(v+.5)/p,w=m[v];for(let A=0;A<w;A++){let M=n?((A+.5)/w+v*.007)%1:(A+.5)/w,E=h(M,S),D=E.du.clone();D.addScaledVector(E.N,-D.dot(E.N)).normalize();let z=I().crossVectors(E.N,D).normalize();z.dot(E.dv)<0&&(z.negate(),D.negate()),b.makeBasis(D,z,E.N);let X=new Qt().setFromRotationMatrix(b),P=Math.min(g[v],o*1.25)*1.12,F=Math.min(y,a*1.25)*1.08,V=(o+a)*.42,Y=t.color(M,S,E.P).clone().multiplyScalar(.93+x()*.14),W=u+_[v]+A,J=E.P.clone().addScaledVector(E.N,t.lift??0);this.sets.v.push({pos:J,q:X,scale:I(P,F,V),color:Y,order:W,flex:s(M,S),sway:r(M,S)}),(t.fuzz??1)>0&&this._pushFuzz(J.clone().addScaledVector(E.N,V*.25),E.N,Y.clone().lerp(new Nt(1,.92,1),.28),W,s(M,S),r(M,S),o*.55,t.fuzz??1)}}if(!t.noUnder){let v=t.nu??40,S=t.nv??30,w=[],A=[],M=[],E=[],D=[],z=[],X=[],P=[];for(let nt=0;nt<=S;nt++){let L=nt/S,U=Math.min(p-1,Math.floor(L*p));for(let B=0;B<=v;B++){let et=B/v,Q=h(n&&B===v?0:et,L),ht=Q.P.clone().addScaledVector(Q.N,-(t.inset??o*.2)+(t.lift??0));w.push(ht.x,ht.y,ht.z),A.push(Q.N.x,Q.N.y,Q.N.z),M.push(et,L);let Mt=t.color(n&&B===v?0:et,L,Q.P).clone().multiplyScalar(t.underShade??.7);E.push(Mt.r,Mt.g,Mt.b),D.push(u+_[U]+et*m[U]+2),z.push(s(et,L)),X.push(r(et,L))}}let F=v+1;for(let nt=0;nt<S;nt++)for(let L=0;L<v;L++){let U=nt*F+L,B=U+F;P.push(U,U+1,B,B,U+1,B+1)}let V=I(),Y=I(),W=I(),J=(Math.floor(S/2)*v+Math.floor(v/3))*6;if(V.fromArray(w,P[J]*3),Y.fromArray(w,P[J+1]*3),W.fromArray(w,P[J+2]*3),Y.sub(V).cross(W.sub(V)).dot(I().fromArray(A,P[J]*3))<0)for(let nt=0;nt<P.length;nt+=3){let L=P[nt+1];P[nt+1]=P[nt+2],P[nt+2]=L}let tt=new me;tt.setIndex(P),tt.setAttribute("position",new Xt(w,3)),tt.setAttribute("normal",new Xt(A,3)),tt.setAttribute("uv",new Xt(M,2)),tt.setAttribute("color",new Xt(E,3)),tt.setAttribute("aOrder",new Xt(D,1)),tt.setAttribute("aFlex",new Xt(z,1)),tt.setAttribute("aSwayW",new Xt(X,1)),this.surfaces.push(tt)}return t.advance!==!1&&(this.cursor+=d),{total:d,base:u,frame:h}}addCord(t,e,n,s={}){Array.isArray(t)&&(t=new ge(t));let r=t.getLength(),o=typeof e=="function"?e(.5):e,a=s.segments??Et(Math.round(r/(o*1.6)),10,400),c=ws(t,e,a,s.radial??7),l=s.span??Math.max(2,Math.round(r/.04)),h=s.at??this.cursor,f=c.userData.s,p=typeof n=="function"?n:()=>n;Fr(c,"color",3,m=>p(f[m])),Fr(c,"aOrder",1,m=>h+f[m]*l),Fr(c,"aFlex",1,m=>s.flex?s.flex(f[m]):0),Fr(c,"aSwayW",1,m=>s.sway?s.sway(f[m]):0);return this.cords.push(c),s.at===void 0&&s.advance!==!1&&(this.cursor+=l),c}addBlob(t,e,n,s,r,o={}){let a=o.at??this.cursor;this.sets[t].push({pos:e,q:n,scale:s,color:r,order:a,flex:o.flex??0,sway:o.sway??0});let c=o.n||I(0,1,0);o.fuzz&&this._pushFuzz(e.clone().addScaledVector(c,s.x*.35),c,r.clone().lerp(new Nt(1,.95,.9),.35),a,o.flex??0,o.sway??0,s.x*.5,o.fuzz),o.at===void 0&&(this.cursor+=o.span??1)}finalize(){let t=this.o,e={value:0},n=Math.max(1,this.cursor),s={value:t.tighten??Math.max(6,n*.025)};this.reveal=e,this.total=n;let r=new le;r.name=this.name,this.group=r,this.instanced=[];let o={reveal:e,tighten:s,wind:t.wind,bend:t.bend,glow:t.glow,mat:t.mat,sky:t.sky},a={v:Ln({...o,stitch:!0,twist:!0,twistFreq:1.5,sheen:t.sheen,sheenAmt:t.sheenAmt}),knot:Ln({...o,stitch:!0,twist:!0,twistFreq:9,sheen:t.sheen}),pom:Ln({...o,mat:void 0,stitch:!0,knit:!0,sheen:t.sheen})};for(let l of["v","knot","pom"]){let h=this.sets[l];if(!h.length)continue;h.sort((u,y)=>u.order-y.order);let f=sh[l].clone(),p=new br(f,a[l],h.length),m=new Float32Array(h.length),_=new Float32Array(h.length),g=new Float32Array(h.length),d=new Kt;h.forEach((u,y)=>{d.compose(u.pos,u.q,u.scale),p.setMatrixAt(y,d),p.setColorAt(y,u.color),m[y]=u.order,_[y]=u.flex,g[y]=u.sway}),f.setAttribute("aOrder",new We(m,1)),f.setAttribute("aFlex",new We(_,1)),f.setAttribute("aSwayW",new We(g,1)),p.receiveShadow=!0,p.castShadow=!1,p.frustumCulled=!1,r.add(p),this.instanced.push({mesh:p,ord:m})}let c=(l,h)=>{if(!l.length)return null;let f=Es(l.map(m=>(m.userData={},m))),p=new te(f,h);return p.castShadow=t.castShadow!==!1,p.receiveShadow=!0,p.customDepthMaterial=Z0(o),p.frustumCulled=!1,r.add(p),p};if(this.underMesh=c(this.surfaces,Ln({...o,vertexColors:!0,side:2,sheen:t.sheen,sheenAmt:.3,knit:t.underKnit})),this.cordMesh=c(this.cords,Ln({...o,mat:t.matCord??t.mat,vertexColors:!0,twist:!0,twistFreq:3,sheen:t.sheen,sheenAmt:t.sheenAmt})),this.fuzz.length){this.fuzz.sort((y,x)=>y.order-x.order);let l=this.fuzz.length*2,h=new Float32Array(l*3),f=new Float32Array(l*3),p=new Float32Array(l),m=new Float32Array(l),_=new Float32Array(l);this.fuzz.forEach((y,x)=>{for(let b=0;b<2;b++){let v=x*2+b,S=b?y.b:y.a;h.set([S.x,S.y,S.z],v*3),f.set([y.color.r,y.color.g,y.color.b],v*3),p[v]=y.order,m[v]=y.flex,_[v]=y.sway}});let g=new me;g.setAttribute("position",new ae(h,3)),g.setAttribute("color",new ae(f,3)),g.setAttribute("aOrder",new ae(p,1)),g.setAttribute("aFlex",new ae(m,1)),g.setAttribute("aSwayW",new ae(_,1));let d=Ua(new Ms({vertexColors:!0,transparent:!0,opacity:t.fuzzOpacity??.42,depthWrite:!1}),o),u=new Er(g,d);u.frustumCulled=!1,r.add(u),this.fuzzLines=u}}setProgress(){this.reveal.value=this.total+1e5}};
var Q0=I(-.55,.62,.56).normalize(),Dn={half:15.5,near:1,far:80};
function oh(i){let t=Ht.shadowmap_pars_fragment,e=(Dn.far-Dn.near)*.02/(Dn.half*2),n=i?8:5,s=i?12:7,r=`
  vec2 vogel(int i, int n, float phi) { float r = sqrt((float(i) + 0.5) / float(n)), a = float(i) * 2.39996323 + phi; return r * vec2(cos(a), sin(a)); }
  float pcss(sampler2D map, vec2 size, vec4 c) {
    float phi = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2831853, texel = 1.0 / size.x, search = ${(e*.12).toFixed(6)}, blockers = 0.0, sum = 0.0;
    for (int i = 0; i < ${n}; i++) { float d = unpackRGBAToDepth(texture2D(map, c.xy + vogel(i, ${n}, phi) * search)); if (d < c.z) { sum += d; blockers += 1.0; } }
    if (blockers < 0.5) return 1.0;
    float radius = clamp((c.z - sum / blockers) * ${e.toFixed(6)}, texel * 1.3, search * 1.6), s = 0.0;
    for (int i = 0; i < ${s}; i++) s += texture2DCompare(map, c.xy + vogel(i, ${s}, phi + 1.7) * radius, c.z);
    return s / ${s}.0;
  }
  float getShadow( sampler2D shadowMap`;Ht.shadowmap_pars_fragment=t.replace("float getShadow( sampler2D shadowMap",r).replace("if ( frustumTest ) {",`if ( frustumTest ) { return pcss(shadowMap, shadowMapSize, shadowCoord); }
		if ( false ) {`)}
function ah(i,t){let e=new Zi(16768194,4.3),n=I(4.5,1,1.5);e.position.copy(Q0).multiplyScalar(40).add(n),e.target.position.copy(n),e.castShadow=!0;let s=t?4096:2048;e.shadow.mapSize.set(s,s),Object.assign(e.shadow.camera,{left:-Dn.half,right:Dn.half,top:Dn.half,bottom:-Dn.half,near:Dn.near,far:Dn.far}),e.shadow.bias=-6e-4,e.shadow.normalBias=.03;let r=new Zi(16730682,2);r.position.set(-6,2.2,-8);let o=new Zi(8019199,.9);o.position.set(7,5,-6),i.add(e,e.target,r,o,new Pr(10512088,6961744,.85));return{sun:e,rim:r,fill:o}}
var Sk={uSkA:{value:I()},uSkB:{value:I()},uSkC:{value:I()},uSkMix:{value:0}},SkyLook={az:null}; // sky colours of the current chapter, and where the brushes work
var fn=I(.6,.27,-.72).normalize(),j0=I(-.62,0,-.78).normalize(),Oa=i=>`vec3(${i.x.toFixed(4)}, ${i.y.toFixed(4)}, ${i.z.toFixed(4)})`,Or=`
uniform vec3 uSkA, uSkB, uSkC; uniform float uSkMix;
vec3 skyRamp(float h, vec3 a, vec3 b, vec3 c, vec3 d, vec3 e) {
  vec3 k = mix(a, b, smoothstep(0.0, 0.10, h));
  k = mix(k, c, smoothstep(0.08, 0.25, h));
  k = mix(k, d, smoothstep(0.22, 0.50, h));
  return mix(k, e, smoothstep(0.45, 1.0, h));
}
vec3 skySRGB(vec3 d) {
  float h = max(d.y, 0.0);
  vec2 az = normalize(d.xz + 1e-5);
  float toStar = dot(az, normalize(${Oa(fn)}.xz));
  float toSun = dot(az, normalize(${Oa(j0)}.xz));
  vec3 day = skyRamp(h, vec3(1.0, 0.21, 0.13), vec3(0.93, 0.15, 0.22), vec3(0.76, 0.13, 0.42), vec3(0.50, 0.15, 0.62), vec3(0.27, 0.11, 0.50));
  vec3 night = skyRamp(h, vec3(0.42, 0.06, 0.20), vec3(0.26, 0.05, 0.24), vec3(0.14, 0.05, 0.25), vec3(0.07, 0.035, 0.18), vec3(0.04, 0.025, 0.12));
  vec3 c = mix(day, night, smoothstep(-0.45, 1.02, toStar + 0.22 * h));
  c += vec3(0.24, 0.17, 0.04) * smoothstep(0.62, 1.0, toSun) * (1.0 - smoothstep(0.0, 0.20, h));
  vec3 m = mix(mix(uSkA, uSkB, smoothstep(0.0, 0.24, h)), uSkC, smoothstep(0.16, 0.72, h));
  m *= 1.0 - 0.42 * smoothstep(-0.35, 1.02, toStar + 0.22 * h);
  m += vec3(0.16, 0.12, 0.05) * smoothstep(0.62, 1.0, toSun) * (1.0 - smoothstep(0.0, 0.20, h));
  return mix(c, m, uSkMix);
}
vec3 skyLin(vec3 d) { return pow(clamp(skySRGB(d), 0.0, 1.0), vec3(2.2)); }
`,Ki=-5,za=90,Na={len:13,wid:2.5},ch=640,Fa=1.1,lh=480;
function tg(i,t){let e=t>0&&i.capabilities.maxTextureSize>=8192,n=e?8192:4096,s=e?2048:1024,r=new we(n,s,{depthBuffer:!1,minFilter:1006,magFilter:1006,wrapS:1000}),o=ye(4242),a=Math.atan2(fn.z,fn.x)/Math.PI*180+180,c=Math.asin(fn.y)/Math.PI*180,l={value:0},h=new He({transparent:!0,depthTest:!1,depthWrite:!1,uniforms:{uSkyT:l,...Sk},vertexShader:`
      attribute vec4 aA, aB; varying vec2 vQ; varying vec3 vC; varying float vS; varying vec2 vR; uniform float uSkyT;
      ${Or}
      vec3 dirOf(float az, float el) { float A = radians(az - 180.0), E = radians(el); return vec3(cos(A) * cos(E), sin(E), sin(A) * cos(E)); }
      void whorl(vec2 p, vec2 c, float R, inout vec2 f) {
        vec2 d = p - c; d.x = mod(d.x + 180.0, 360.0) - 180.0; d.x *= cos(radians(p.y));
        f = mix(f, normalize(vec2(-d.y, d.x) + 1e-4), exp(-dot(d, d) / (R * R)));
      }
      void main() {
        // aA: azimuth, elevation, how much was painted last frame, how much now. aB: seed, tone, wrap offset
        float el = aA.y, a0 = aA.x;
        float t = (sin(radians(a0 * 3.0) + el * 0.09) * 0.55 + sin(radians(a0 * 5.0) - el * 0.06 + 1.7) * 0.3) * (0.10 + 0.75 * smoothstep(4.0, 40.0, el));
        vec2 f = vec2(cos(t), sin(t));
        whorl(vec2(a0, el), vec2(${a.toFixed(2)}, ${c.toFixed(2)}), 24.0, f);
        whorl(vec2(a0, el), vec2(${(a-58).toFixed(2)}, 34.0), 13.0, f);
        whorl(vec2(a0, el), vec2(${(a+58).toFixed(2)}, 34.0), 13.0, f);
        whorl(vec2(a0, el), vec2(${(a+130).toFixed(2)}, 30.0), 13.0, f);
        whorl(vec2(a0, el), vec2(${(a+205).toFixed(2)}, 32.0), 13.0, f);
        vec2 q = position.xy; vQ = q; vS = aB.x; vR = aA.zw;
        vec2 p = f * q.x * ${(Na.len/2).toFixed(2)} + vec2(-f.y, f.x) * (q.y * ${(Na.wid/2).toFixed(2)} + (q.x * q.x - 0.4) * ${(Na.wid*.3).toFixed(2)} * aB.y);
        p.x /= max(cos(radians(el)), 0.12);
        vec3 d = dirOf(a0 + p.x * 0.5, max(el + p.y * 0.5, 0.0)), c = skySRGB(d);
        // soft cloud bands drift, so each new coat is a little different from the last
        float cl = sin(radians(a0 * 2.0) + uSkyT * 0.05 + sin(el * 0.2) * 1.2 + el * 0.2) * sin(radians(a0 * 2.0) - uSkyT * 0.03 - el * 0.2 + 0.8);
        c *= 1.0 + cl * 0.20 * smoothstep(1.0, 9.0, el);
        c += vec3(0.13, 0.05, 0.03) * smoothstep(-0.3, 1.0, cl) * (1.0 - smoothstep(24.0, 60.0, el));
        c *= 1.0 + aB.y * 0.17;
        vec3 sd = ${Oa(fn)}; float s = acos(clamp(dot(d, sd), -1.0, 1.0));
        c += vec3(0.32, 0.27, 0.58) * exp(-s * s * 26.0) * (0.6 + 0.4 * sin(s * 40.0 - uSkyT * 0.25));
        vC = c;
        gl_Position = vec4((a0 + aB.z + p.x) / 180.0 - 1.0, (el + p.y - ${Ki.toFixed(1)}) / ${(za-Ki).toFixed(1)} * 2.0 - 1.0, 0.0, 1.0);
      }`,fragmentShader:`
      varying vec2 vQ; varying vec3 vC; varying float vS; varying vec2 vR;
      float h1(float n) { return fract(sin(n * 127.1 + 311.7) * 43758.5453); }
      float n1(float x) { float i = floor(x), f = fract(x); return mix(h1(i), h1(i + 1.0), f * f * (3.0 - 2.0 * f)); }
      float n2(vec2 p) { return mix(n1(p.x + floor(p.y) * 57.0), n1(p.x + (floor(p.y) + 1.0) * 57.0), smoothstep(0.0, 1.0, fract(p.y))); }
      void main() {
        float s = vS * 97.0, y = vQ.y, x = vQ.x;
        // only the part the bristles crossed since the last frame; the front edge is ragged
        float k = x * 0.5 + 0.5 + (n1(y * 6.0 + s) - 0.5) * 0.10;
        if (k <= vR.x || k > vR.y) discard;
        float hair = n2(vec2(x * 2.2 + s, y * 8.0 + s * 3.0)), fine = n2(vec2(x * 4.0 + s * 2.0, y * 18.0 + s));
        float edge = 1.0 - smoothstep(0.76, 1.0, abs(y) + (hair - 0.5) * 0.3);
        float tip = 1.0 - smoothstep(0.70 + 0.28 * hair, 0.80 + 0.28 * hair, abs(x));
        float a = edge * tip * smoothstep(0.10, 0.38, fine + (1.0 - max(x, 0.0)) * 0.42) * 0.97;
        if (a < 0.01) discard;
        vec3 c = vC * (0.76 + 0.48 * hair) + (fine - 0.5) * 0.08 + 0.08 * smoothstep(0.45, 0.85, y) - 0.07 * smoothstep(0.4, 0.9, -y);
        gl_FragColor = vec4(clamp(c, 0.0, 1.0), a);
      }`}),f=b=>{let v=new $i;v.setAttribute("position",new Xt([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3)),v.setIndex([0,1,2,0,2,3]);let S=new We(new Float32Array(b*4),4),w=new We(new Float32Array(b*4),4);S.setUsage(35048),w.setUsage(35048),v.setAttribute("aA",S),v.setAttribute("aB",w),v.instanceCount=0;let A=new te(v,h);A.frustumCulled=!1;let M=new In;return M.add(A),{g:v,A:S,B:w,sc:M,n:0,put(E,D,z){for(let X of[0,E.az<60?360:E.az>300?-360:null])X!==null&&this.n<b&&(S.setXYZW(this.n,E.az,E.el,D,z),w.setXYZW(this.n,E.seed,E.tone,X,0),this.n++)},flush(){v.instanceCount=this.n,S.needsUpdate=w.needsUpdate=!0,this.n&&m(M),this.n=0}}},p=new Vi,m=b=>{let v=i.autoClear;i.autoClear=!1,i.setRenderTarget(r),i.render(b,p),i.setRenderTarget(null),i.autoClear=v},_=0,g=()=>{_++;let b=_*.754877666%1,v=Ki+(za-Ki)*(.62*b+.38*(1-Math.sqrt(1-b)));return{az:SkyLook.az!==null&&o()<.68?(SkyLook.az+(o()+o()-1)*85+360)%360:o()*360,el:v,seed:o(),tone:o()*2-1,p:0}},d=f(24e3);for(let b=0;b<11e3;b++)d.put(g(),-1,2);i.setRenderTarget(r),i.setClearColor(3805782,1),i.clear(),i.setRenderTarget(null),d.flush(),d.g.dispose();let u=Array.from({length:Math.min(ch,Math.round(lh*Fa))},(b,v,S)=>{let w=g();return w.p=v/(lh*Fa),w}),y=f(ch*2),x=0;return{texture:r.texture,paint(b){let v=Et(b-x,0,.1);if(x=b,l.value=b,!!v){for(let S=0;S<u.length;S++){let w=u[S],A=w.p;w.p+=v/Fa;let M=E=>E*E*(3-2*E)*1.2-.1;y.put(w,A<=0?-1:M(Math.min(A,1)),w.p>=1?2:M(w.p)),w.p>=1&&(u[S]=g())}y.flush()}}}}
function hh(i,t,e){let n=tg(i,e),s=n.texture,r=new te(new fi(400,64,40),new He({side:1,depthWrite:!1,fog:!1,uniforms:{tSky:{value:s},uTime:$n.uTime,uSpace:$n.uSpace,uTurn:$n.uTurn},vertexShader:"varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",fragmentShader:`
      varying vec3 vD; uniform sampler2D tSky; uniform float uTime, uSpace, uTurn;
      float s3(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
      float v3n(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(s3(i), s3(i + vec3(1,0,0)), f.x), mix(s3(i + vec3(0,1,0)), s3(i + vec3(1,1,0)), f.x), f.y), mix(mix(s3(i + vec3(0,0,1)), s3(i + vec3(1,0,1)), f.x), mix(s3(i + vec3(0,1,1)), s3(i + vec3(1,1,1)), f.x), f.y), f.z); }
      vec3 stars(vec3 d, float n, float keep) { vec3 q = d * n, c = floor(q), f = fract(q) - 0.5; float h = s3(c + 3.1); vec3 o = (vec3(s3(c + 7.0), s3(c + 13.0), s3(c + 29.0)) - 0.5) * 0.6; float r = length(f - o), t = 0.75 + 0.25 * sin(uTime * (0.6 + 2.0 * h) + h * 90.0); return mix(vec3(1.0, 0.78, 0.62), vec3(0.72, 0.82, 1.0), s3(c + 41.0)) * step(keep, h) * smoothstep(0.16, 0.0, r) * t; }
      void main() {
        vec3 d = normalize(vD);
        float az = atan(d.z, d.x), el = degrees(asin(clamp(d.y, -1.0, 1.0)));
        vec2 uv = vec2(az / 6.2831853 + 0.5, (el - ${Ki.toFixed(1)}) / ${(za-Ki).toFixed(1)});
        vec3 c = textureLod(tSky, vec2(uv.x, clamp(uv.y, 0.002, 0.998)), 0.0).rgb;
        if (el < -2.0) c = mix(c, textureLod(tSky, vec2(uv.x, clamp((3.0 - el) / 95.0, 0.002, 0.998)), 0.0).rgb * vec3(0.62, 0.55, 0.85), smoothstep(-2.0, -9.0, el)); // under the horizon the painting folds back
        vec3 lin = pow(c, vec3(2.2)) * 1.12;
        if (uSpace > 0.001) { // the same brush strokes, now a dark nebula, with stars behind them
          float ct = cos(uTurn), st = sin(uTurn); d = vec3(d.x * ct - d.z * st, d.y, d.x * st + d.z * ct); uv.x = atan(d.z, d.x) / 6.2831853 + 0.5; // the heavens stand still while the planets turn
          vec3 br = textureLod(tSky, vec2(uv.x, clamp((abs(el) + 5.0) / 95.0, 0.01, 0.99)), 0.0).rgb; float lum = dot(br, vec3(0.35, 0.45, 0.2));
          vec3 q = d * 2.1 + vec3(uTime * 0.004); float neb = v3n(q + 1.6 * v3n(q * 1.7)) * 0.65 + v3n(q * 3.7) * 0.35; neb = smoothstep(0.38, 0.86, neb);
          vec3 sp = mix(vec3(0.006, 0.004, 0.018), mix(vec3(0.075, 0.012, 0.13), vec3(0.012, 0.055, 0.12), v3n(d * 1.6 + 9.0)), neb) * (0.35 + 1.5 * lum);
          sp += stars(d, 46.0, 0.90) * 0.9 + stars(d, 105.0, 0.93) * 0.45; lin = mix(lin, sp, uSpace); }
        gl_FragColor = vec4(lin, 1.0);
      }`}));r.frustumCulled=!1,r.renderOrder=-10;let o=new le;o.add(r);o.scale.setScalar(5);let a=new ee("stars",{sky:!0,sheen:16777215,glow:1.1}),c=ye(99);for(let d=0;d<90;d++){let u=Math.atan2(fn.z,fn.x)+(c()+c()-1)*1.25,y=.12+c()*1.1,x=I(Math.cos(u)*Math.cos(y),Math.sin(y),Math.sin(u)*Math.cos(y));if(x.dot(fn)>.972)continue;let b=.5+c()*c()*1.3;a.addBlob("pom",x.multiplyScalar(170),new Qt,I(b,b,b),ut([16774104,15326719,16767460][d%3]),{fuzz:1})}a.finalize(),a.setProgress(1),o.add(a.group);let l=eg();l.position.copy(fn).multiplyScalar(150),l.scale.setScalar(20),l.lookAt(0,0,0);let h=new le;h.add(l),o.add(h),t.add(o);let f=new In;f.add(new te(new fi(20,48,32),new He({side:1,uniforms:Sk,vertexShader:"varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",fragmentShader:`varying vec3 vD; ${Or} void main() { vec3 d = normalize(vD); vec3 c = skyLin(vec3(d.x, abs(d.y), d.z)) * 1.6; c = mix(c, vec3(0.05, 0.07, 0.16), smoothstep(0.0, -0.4, d.y));
      c += vec3(2.6, 1.9, 1.3) * smoothstep(0.86, 0.98, dot(d, normalize(vec3(-0.5, 0.62, 0.6)))); gl_FragColor = vec4(c, 1.0); }`})));let p=new Wi(i);t.environment=p.fromScene(f,.03).texture,p.dispose();let m=l.quaternion.clone(),_=new Qt,g=I(0,0,1);return{star:l,poms:a.group,follow(d){o.position.copy(d.position),o.updateMatrixWorld(!0)},update(d){n.paint(d),l.quaternion.copy(m).multiply(_.setFromAxisAngle(g,Math.sin(d*.35)*.09)),l.scale.setScalar(20*(1+.012*Math.sin(d*.9)))}}}
function eg(){let t=.4255319148936171,e=[];for(let a=0;a<7*2;a++){let c=Math.PI/2+a*Math.PI/7,l=a%2?t:1;e.push(I(Math.cos(c)*l,Math.sin(c)*l,0))}let n=a=>{let c=(a%1+1)%1*7*2,l=Math.floor(c)%(7*2);return e[l].clone().lerp(e[(l+1)%(7*2)],c-Math.floor(c))},s=new ee("star",{sky:!0,mat:StarMat,sheen:14208255,sheenAmt:.35,glow:StarGlow,fuzzOpacity:.3}),r=ut(14275562),o=ut(9404356);for(let a of[1,-1])s.addSurface({fn:(c,l)=>n(c).multiplyScalar(l).setZ(a*.17*Math.pow(1-l,.8)*1+a*.012),up:()=>I(0,0,a),closed:!0,stitchW:.05,stitchH:.05,nu:140,nv:16,fuzz:1,color:c=>{let l=Math.floor(c*7*2);return r.clone().lerp(o,l%2?0:.55)}});s.addCord(new ge(Array.from({length:140},(a,c)=>n(c/140)),!0,"catmullrom",.1),.022,ut(16777215),{segments:280,radial:6});for(let a of[-1,1])for(let c=0;c<2;c++)s.addBlob("pom",I(a*.118,0,.17+c*.012),new Qt,I(.1,.2,.1),ut(2760517),{});return s.finalize(),s.setProgress(1),s.group}
var zr={R:7.2,H:1.15},ng=i=>zr.R*(1+.09*Math.sin(2*i+1)+.05*Math.sin(3*i+.4)),en=(i,t)=>{let e=Math.hypot(i,t),n=e/ng(Math.atan2(t,i)),s=zr.H*(1-n*n);return s-.35*Bt(.55,1.1,s)*(s-.55)+.06*Math.sin(i*1.3+t*.6)*Bt(.1,.5,s)},fh=[[.86,.5,15,.27],[.98,-.18,9.4,.17],[.55,.83,6.2,.11],[.93,.36,4.1,.075],[.3,.95,2.8,.048],[.99,.1,1.85,.03],[.72,-.69,1.2,.017]],ig=9.81,sg=1.15,rg=(i,t)=>.16+.84*Bt(7,13.5,Math.hypot(i,t));
function Br(i,t,e){let n=0,s=rg(i,t);for(let[r,o,a,c]of fh){let l=2*Math.PI/a;n+=c*Math.sin(l*(r*i+o*t)-Math.sqrt(ig*l)*e)}return n*s}
var tn=i=>i.toFixed(5),Fe={x:12.2,z:5.2,yaw:0},uh=`${CURVE}
uniform float uSpace;
uniform float uTime, uSeaS; uniform vec3 uYacht; uniform sampler2D uSim; uniform vec4 uSimC;
float isleH(vec2 p) {
  float r = length(p), th = atan(p.y, p.x);
  float rho = r / (${tn(zr.R)} * (1.0 + 0.09 * sin(2.0 * th + 1.0) + 0.05 * sin(3.0 * th + 0.4)));
  return ${tn(zr.H)} * (1.0 - rho * rho);
}
void gerst(vec2 p, vec2 d, float L, float A, float sp, inout vec3 o, inout vec3 dx, inout vec3 dz) {
  A *= 1.0 - smoothstep(0.22, 0.45, sp / L);
  float k = 6.2831853 / L, ph = k * dot(d, p) - sqrt(9.81 * k) * uTime, s = sin(ph), c = cos(ph), q = ${tn(sg)} * A;
  o += vec3(-0.0 + q * d.x * c, A * s, q * d.y * c);
  dx += vec3(-q * d.x * d.x * k * s, A * k * d.x * c, -q * d.x * d.y * k * s);
  dz += vec3(-q * d.x * d.y * k * s, A * k * d.y * c, -q * d.y * d.y * k * s);
}
// displaced position; N and J (how pinched the crest is) by reference
vec3 sea(vec2 p, float sp, out vec3 N, out float J) {
  vec3 o = vec3(0.0), dx = vec3(0.0), dz = vec3(0.0);
  ${fh.map(i=>`gerst(p, vec2(${tn(i[0])}, ${tn(i[1])}), ${tn(i[2])}, ${tn(i[3])}, sp, o, dx, dz);`).join("")}
  float st = 0.16 + 0.84 * smoothstep(7.0, 13.5, length(p));
  o *= st; dx *= st; dz *= st; dx.x += 1.0; dz.z += 1.0;
  J = dx.x * dz.z - dx.z * dz.x;
  N = normalize(cross(dz, dx));
  return vec3(p.x, 0.0, p.y) + o;
}
float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p); 
// x = how far tiles have replaced yarn here, y = how far water has replaced tiles. The change rolls out from the shore
vec2 seaMat(vec2 p) { float d = length(p - vec2(2.0, 14.0)) + 1.6 * vn(p * 0.9) + 0.5 * vn(p * 3.1); vec2 t = clamp(vec2(uSeaS, uSeaS - 1.0), 0.0, 1.0); vec2 R = pow(t, vec2(3.0)) * 430.0 + t * 9.0; return (1.0 - smoothstep(R - 0.5, R, vec2(d))) * step(0.001, t); }
float simH(vec2 p) { vec2 q = (p - uSimC.xy) / uSimC.z + 0.5; return texture2D(uSim, q).x * step(0.0, min(min(q.x, q.y), min(1.0 - q.x, 1.0 - q.y))); }
float vn(vec2 p) { vec2 i = floor(p), u = fract(p); u = u * u * (3.0 - 2.0 * u); return mix(mix(h21(i), h21(i + vec2(1, 0)), u.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), u.x), u.y); }
// dyed-yarn colour of one stitch (linear) and how foamy it is
vec3 seaDye(vec2 p, float y, float J, float n, out float foam) {
  float depth = -isleH(p);
  vec3 c = mix(vec3(0.010, 0.045, 0.16), vec3(0.018, 0.17, 0.30), smoothstep(-0.45, 0.25, y));
  c = mix(c, vec3(0.10, 0.52, 0.56), smoothstep(0.12, 0.62, y) * 0.75);
  float shoal = 1.0 - smoothstep(0.1, 1.5, depth);
  c = mix(c, vec3(0.08, 0.50, 0.50), shoal * 0.85);
  float br = vn(p * 0.55 + uTime * 0.12) * 0.6 + vn(p * 1.7 - uTime * 0.2) * 0.4;
  foam = smoothstep(0.60, 0.30, J + br * 0.42) ;
  // surf rolling up the beach
  float surge = sin(depth * 9.0 + uTime * 1.35 + br * 4.0) * 0.5 + 0.5;
  foam = max(foam, smoothstep(0.55, 0.9, surge) * (1.0 - smoothstep(0.15, 0.75, depth)) * smoothstep(0.25, 0.6, br + 0.25));
  foam = max(foam, 1.0 - smoothstep(0.02, 0.14, depth + (br - 0.5) * 0.16));
  // slosh round the hull
  vec2 q = p - uYacht.xy; float ca = cos(uYacht.z), sa = sin(uYacht.z); q = vec2(ca * q.x - sa * q.y, sa * q.x + ca * q.y);
  float hull = length(q / vec2(4.0, 1.42));
  foam = max(foam, smoothstep(1.16, 0.98, hull + (br - 0.5) * 0.35));
  foam = clamp(foam, 0.0, 1.0);
  c *= 0.86 + 0.30 * n;
  return mix(c, vec3(0.92, 0.84, 0.82) * (0.88 + 0.16 * n), foam);
}
`;
function og(){let i=t=>new qi(new ge([[-.42,.68,-.08],[-.34,.34,.2],[-.18,-.08,.28],[-.07,-.48,0]].map(([e,n,s])=>I(e*t,s,-n))),3,.215,4,!1);return Es([i(1),i(-1)])}
var dn=.2;
function dh(i,t){let e={uTime:$n.uTime,uCurve:$n.uCurve,uSpace:$n.uSpace,...SeaU,uYacht:{value:I(Fe.x,Fe.z,Fe.yaw)},uPatch:{value:new de(0,0,13,0)}},n=t?250:170,s=t?288:192,r=[],o=[],a=[],c=4.6,l=[];for(let b=0;b<=n;b++)l.push(c),c+=Math.max(c<26?.16:0,c*.0225*(250/n)*(c<26?.42:1.15));l.forEach((b,v)=>{let S=b>30?30+(b-30)*350/(l[n]-30):b,w=S*2*Math.PI/s;for(let A=0;A<s;A++){let M=A/s*Math.PI*2;r.push(Math.cos(M)*S,0,Math.sin(M)*S),o.push(S<14?.16:w)}});for(let b=0;b<n;b++)for(let v=0;v<s;v++){let S=b*s+v,w=b*s+(v+1)%s,A=S+s,M=w+s;a.push(S,w,A,w,M,A)}let f=new me;f.setIndex(a),f.setAttribute("position",new Xt(r,3)),f.setAttribute("normal",new Xt(r.map((b,v)=>v%3===1?1:0),3)),f.setAttribute("aSp",new Xt(o,1));let p=b=>{let v=new Zn({color:16777215,roughness:b?.5:.55,sheen:.7,sheenRoughness:.5,sheenColor:new Nt(8014490),envMapIntensity:.55,side:2});return v.onBeforeCompile=S=>{Object.assign(S.uniforms,e,Sk),S.vertexShader=(b?"attribute vec2 aCell; uniform vec4 uPatch; varying vec3 vCol; varying vec2 vYUv;":"attribute float aSp;")+`varying vec2 vP0; varying vec3 vSN; varying float vSp;
`+uh+S.vertexShader.replace("#include <beginnormal_vertex>",b?`
          vec2 P0 = uPatch.xy + aCell * ${tn(dn)}; vec3 sN; float sJ; vec3 sP = sea(P0, 0.1, sN, sJ);
          vec3 tX = normalize(cross(sN, vec3(0.0, 0.0, 1.0))), tZ = cross(tX, sN);
          float dE = length(aCell * ${tn(dn)});
          float sc = (1.0 - smoothstep(uPatch.z * 0.72, uPatch.z, dE)) * step(isleH(P0), 0.12) * (1.0 - seaMat(P0).x);
          vec3 objectNormal = curveN(tX * normal.x + sN * normal.y + tZ * normal.z, sP);`:`
          vec3 sN; float sJ; vec3 sP = sea(position.xz, aSp, sN, sJ); vec3 objectNormal = curveN(sN, sP);`).replace("#include <begin_vertex>",b?`
          float rn = h21(P0 * 3.17 + 0.5), fo; vCol = seaDye(P0, sP.y, sJ, rn, fo); vYUv = uv; vP0 = P0; vSN = sN; vSp = fo;
          vec3 lp = position * ${tn(dn)} * vec3(1.1, 1.0 + 0.5 * fo, 1.06) * sc;
          vec3 transformed = curve(sP + tX * lp.x + sN * (lp.y - 0.006) + tZ * lp.z);
          if (sc < 0.02) transformed = vec3(0.0, -60.0, 0.0);`:`
          vP0 = position.xz; vSN = sN; vSp = aSp; sP.y += simH(position.xz) * seaMat(position.xz).y * 0.6; vec3 transformed = curve(sP);`);let w="varying vec2 vP0; varying vec3 vSN; varying float vSp;"+(b?"varying vec3 vCol; varying vec2 vYUv;":"uniform vec4 uPatch;")+`
`+uh+Or+`
        // one crocheted V: height of the yarn inside a unit cell
        float vKnit(vec2 q) { vec2 c = fract(q) - 0.5; float ax = abs(c.x); float a = (ax - 0.25) / 0.25; float leg = sqrt(max(1.0 - a * a, 0.0)); float y = q.y + ax * 1.15; return leg * (0.62 + 0.38 * cos(6.2831853 * y)); }
        vec3 gN = vec3(0.0, 1.0, 0.0); float gFoam = 0.0; float gH = 1.0; float gTile = 0.0, gWat = 0.0, gRough = 0.55, gMixN = 0.45, gFres = 0.0;
        vec3 dyeAt(vec2 P, float cell, float sp, out float fo) { vec2 id = floor(P / cell), pc = (id + 0.5) * cell; vec3 n; float J; vec3 q = sea(pc, sp, n, J); return seaDye(pc, q.y, J, h21(id), fo); }
      `;S.fragmentShader=w+S.fragmentShader.replace("#include <color_fragment>",b?`
          { float ph = vYUv.y * 3.0 + vYUv.x * 1.5; float s = sin(6.2831853 * ph); float fd = 1.0 - smoothstep(0.3, 0.8, fwidth(ph)); diffuseColor.rgb = vCol * (1.0 + 0.16 * s * fd); gFoam = vSp; }`:`
          {
            // stitches double in size with distance, so the sea always reads as knitting
            float px = max(length(dFdx(vP0)), length(dFdy(vP0)));
            float lv = max(0.0, log2(px * 4.2 / ${tn(dn)})), l0 = floor(lv), fr = smoothstep(0.35, 0.95, lv - l0);
            float c0 = ${tn(dn)} * exp2(l0), c1 = c0 * 2.0, f0, f1;
            vec3 a = dyeAt(vP0, c0, px, f0), b = dyeAt(vP0, c1, px, f1);
            float e = 0.12; vec2 q0 = vP0 / c0, q1 = vP0 / c1;
            float h0 = vKnit(q0), h1 = vKnit(q1);
            vec2 g0 = vec2(vKnit(q0 + vec2(e, 0.0)) - h0, vKnit(q0 + vec2(0.0, e)) - h0) / e, g1 = vec2(vKnit(q1 + vec2(e, 0.0)) - h1, vKnit(q1 + vec2(0.0, e)) - h1) / e;
            vec2 gr = mix(g0, g1, fr); gH = mix(h0, h1, fr); gFoam = mix(f0, f1, fr);
            diffuseColor.rgb = mix(a, b, fr) * (0.42 + 0.72 * gH);
            vec3 n; float J; sea(vP0, px * 1.3, n, J);
            float att = 1.0 / (1.0 + px * 1.2);
            gN = normalize(n - vec3(gr.x, 0.0, gr.y) * 0.17 * att);
            vec2 sm = seaMat(vP0); gTile = sm.x * (1.0 - sm.y); gWat = sm.y;
            if (gTile > 0.001) { // glazed hexagon tiles, each one flat, riding the swell
              float sz = 0.34 * exp2(floor(max(0.0, log2(px * 9.0 / 0.34)))); vec2 s = vec2(1.0, 1.7320508), q = vP0 / sz; vec4 hc = floor(vec4(q, q - vec2(0.5, 1.0)) / s.xyxy) + 0.5; vec4 h = vec4(q - hc.xy * s, q - (hc.zw + 0.5) * s); vec2 id, l; if (dot(h.xy, h.xy) < dot(h.zw, h.zw)) { l = h.xy; id = hc.xy; } else { l = h.zw; id = hc.zw + 0.5; }
              vec2 pc = id * s * sz, al = abs(l); float ed = 0.5 - max(dot(al, s * 0.5), al.x), aa = px / sz, g = smoothstep(0.022 - aa * 0.5, 0.05 + aa, ed); vec3 tn; float tJ, tf; vec3 tq = sea(pc, sz, tn, tJ); float rn = h21(id * 1.7 + 3.3); vec3 tc = seaDye(pc, tq.y, tJ, rn, tf); tc = mix(tc * (1.0 + 0.7 * rn), vec3(0.93, 0.88, 0.80), max(step(0.93, rn) * 0.9, tf));
              float cr = smoothstep(0.012, 0.0, abs(vn(vP0 * 9.0 + rn * 30.0) - 0.5)) * (1.0 - smoothstep(0.004, 0.03, px)); vec3 tcol = mix(vec3(0.30, 0.25, 0.27), tc * (1.0 - 0.35 * cr), g);
              vec3 bev = vec3(l.x, 0.0, l.y) * (1.0 - smoothstep(0.03, 0.12, ed)) * 0.9 + vec3(h21(id) - 0.5, 0.0, h21(id + 7.0) - 0.5) * 0.10; vec3 nn2 = normalize(mix(tn, n, 0.25) + bev);
              float bl = clamp(gTile, 0.0, 1.0); diffuseColor.rgb = mix(diffuseColor.rgb, tcol, bl); gN = normalize(mix(gN, nn2, bl)); gH = mix(gH, 0.35 + 0.65 * g, bl); gFoam *= 1.0 - bl; gRough = mix(gRough, mix(0.85, 0.10, g), bl); gMixN = mix(gMixN, 0.9, bl);
            }
            if (gWat > 0.001) { // open water: small ripples on the swell, the simulated ones on top, light through the crests, thin foam
              vec2 w = vP0, sl = vec2(0.0); float am = 0.034, f = 1.9; for (int i = 0; i < 5; i++) { float fd = 1.0 - smoothstep(0.12, 0.5, px * f); vec2 o = vec2(0.8, 0.45) * uTime * (0.5 + 0.22 * float(i)); if (i == 1 || i == 3) o = vec2(-0.55, 0.7) * uTime * 0.7; vec2 wp = w * f + o; float e2 = 0.18, b0 = vn(wp); sl += vec2(vn(wp + vec2(e2, 0.0)) - b0, vn(wp + vec2(0.0, e2)) - b0) / e2 * am * f * fd; w = mat2(0.8, 0.6, -0.6, 0.8) * w; f *= 1.95; am *= 0.50; }
              float d = uSimC.z * uSimC.w; sl += vec2(simH(vP0 + vec2(d, 0.0)) - simH(vP0 - vec2(d, 0.0)), simH(vP0 + vec2(0.0, d)) - simH(vP0 - vec2(0.0, d))) / (2.0 * d) * 0.9;
              vec3 wn = normalize(n - vec3(sl.x, 0.0, sl.y)); vec3 dN; float dJ, wf; vec3 sq = sea(vP0, px * 1.3, dN, dJ); seaDye(vP0, sq.y, dJ, 0.5, wf); float depth = -isleH(vP0), lace = vn(vP0 * 5.0 + sl * 2.0 + uTime * 0.15) * 0.6 + vn(vP0 * 13.0 - uTime * 0.2) * 0.4; wf = smoothstep(0.42, 0.78, wf * 0.85 + lace * 0.45 - 0.12) * smoothstep(0.05, 0.35, wf);
              vec3 wc = mix(vec3(0.002, 0.018, 0.035), vec3(0.004, 0.075, 0.105), smoothstep(-0.4, 0.5, sq.y)); wc += vec3(0.01, 0.17, 0.16) * smoothstep(0.05, 0.7, sq.y) * (0.5 + 0.5 * vn(vP0 * 1.4)); float ca = pow(1.0 - abs(vn(vP0 * 3.2 + sl * 5.0 + uTime * 0.3) * 2.0 - 1.0), 5.0); wc = mix(wc, vec3(0.05, 0.36, 0.36) + vec3(0.35, 0.33, 0.24) * smoothstep(0.7, 0.05, depth) + ca * 0.14, 1.0 - smoothstep(0.05, 1.5, depth)); wc = mix(wc, vec3(0.90, 0.88, 0.86), wf);
              float edge = gWat * (1.0 - gWat) * 4.0; diffuseColor.rgb = mix(diffuseColor.rgb, wc, gWat) + vec3(0.5) * edge; gN = normalize(mix(gN, wn, gWat)); gH = mix(gH, 1.0, gWat); gFoam = mix(gFoam, wf, gWat); gRough = mix(gRough, mix(0.07, 0.7, wf), gWat); gMixN = mix(gMixN, 1.0, gWat); gFres = gWat;
            }
          }`).replace("#include <normal_fragment_maps>",b?"":"normal = normalize((viewMatrix * vec4(curveN(gN, vec3(vP0.x, 0.0, vP0.y)), 0.0)).xyz);").replace("#include <metalnessmap_fragment>",b?"#include <metalnessmap_fragment>":"#include <metalnessmap_fragment>\nroughnessFactor = gRough;").replace("#include <lights_physical_fragment>","#include <lights_physical_fragment>\nmaterial.sheenColor *= 1.0 - max(gTile, gWat);").replace("#include <emissivemap_fragment>",`
          {
            vec3 Vw = normalize((vec4(vViewPosition, 0.0) * viewMatrix).xyz);
            vec3 Nw = normalize(mix(normalize(vSN), ${b?"inverseTransformDirection(normal, viewMatrix)":"gN"}, gMixN));${b?"":"Nw = curveN(Nw, vec3(vP0.x, 0.0, vP0.y));"}
            float fr = pow(1.0 - clamp(dot(Nw, Vw), 0.0, 1.0), 4.0);
            vec3 R = reflect(-Vw, Nw); R.y = abs(R.y);
            totalEmissiveRadiance += skyLin(R) * (0.05 + mix(0.85, 1.25, max(gFres, gTile * 0.6)) * fr) * (1.0 - gFoam * 0.8) * (0.45 + 0.55 * gH);
            totalEmissiveRadiance += diffuseColor.rgb * gFoam * 0.18;
          }`).replace("#include <opaque_fragment>",`
          { float dist = length(vViewPosition); vec3 Dw = -normalize((vec4(vViewPosition, 0.0) * viewMatrix).xyz);
            float hz = 1.0 - exp(-pow(dist / 210.0, 1.6)); outgoingLight = mix(outgoingLight, skyLin(vec3(Dw.x, 0.015, Dw.z)) * (0.72 + 0.4 * gH), hz * 0.85 * (1.0 - uSpace)); }
          #include <opaque_fragment>`)},v.customProgramCacheKey=()=>"sea"+b,v},m=new te(f,p(!1));m.frustumCulled=!1,m.receiveShadow=!0,i.add(m);let _=t?65:42,g=[];for(let b=-_;b<_;b++)for(let v=-_;v<_;v++)Math.hypot(v,b)<_&&g.push(v+.5,b+.5);let d=new $i,u=og();d.setIndex(u.index);for(let b of["position","normal","uv"])d.setAttribute(b,u.attributes[b]);d.setAttribute("aCell",new We(new Float32Array(g),2)),d.instanceCount=g.length/2;let y=new te(d,p(!0));y.frustumCulled=!1,y.receiveShadow=!0,i.add(y),e.uPatch.value.z=_*dn;let x=I();return{uni:e,sheet:m,loops:y,setCamera(b){b.getWorldDirection(x);let v=Math.hypot(x.x,x.z)||1,S=_*dn*.72,w=b.position.x+x.x/v*S,A=b.position.z+x.z/v*S;e.uPatch.value.x=Math.round(w/dn)*dn,e.uPatch.value.y=Math.round(A/dn)*dn,y.visible=b.position.y<11&&SeaU.uSeaS.value<.995}}}
var ag=I(0,1,0);
var Xe=i=>t=>{if(t<=i[0][0])return i[0][1];for(let e=1;e<i.length;e++)if(t<=i[e][0]){let n=(t-i[e-1][0])/(i[e][0]-i[e-1][0]);return n=n*n*(3-2*n),Dt(i[e-1][1],i[e][1],n)}return i[i.length-1][1]};
function Un(i,t,e={}){let n=e.N??96,s=[],r=i.computeFrenetFrames(n,!1);for(let b=0;b<=n;b++)s.push(i.getPoint(b/n));let o=e.up||ag,a=i.getTangent(0),c=o.clone().addScaledVector(a,-o.dot(a)).normalize(),l=Math.atan2(c.dot(r.binormals[0]),c.dot(r.normals[0])),h=Math.cos(l),f=Math.sin(l),p=r.normals.map((b,v)=>b.clone().multiplyScalar(h).addScaledVector(r.binormals[v],f)),m=r.normals.map((b,v)=>r.binormals[v].clone().multiplyScalar(h).addScaledVector(b,-f)),_=typeof t=="function"?t:()=>t,g=e.sy??1,d=e.sz??1,u=e.roll??0,y=b=>{let v=Et(b)*n,S=Math.min(n-1,Math.floor(v)),w=v-S;return{i:S,k:w}},x=b=>{let{i:v,k:S}=y(b);return s[v].clone().lerp(s[v+1],S)};return{centre:x,fn:(b,v)=>{let{i:S,k:w}=y(v),A=s[S].clone().lerp(s[S+1],w),M=p[S].clone().lerp(p[S+1],w),E=m[S].clone().lerp(m[S+1],w),D=b*Math.PI*2+u,z=_(Et(v));return A.addScaledVector(M,Math.cos(D)*z*g).addScaledVector(E,Math.sin(D)*z*d)},inside:(b,v)=>x(v),frames:b=>{let{i:v,k:S}=y(b);return{N:p[v].clone().lerp(p[v+1],S).normalize(),B:m[v].clone().lerp(m[v+1],S).normalize()}}}}
function Jn(i,t,e){e={...e,fn:t};let n=typeof e.n=="function"?e.n:()=>e.n.clone(),s={closed:e.closed??!1,fuzz:e.fuzz??1,stitchW:e.stitchW,stitchH:e.stitchH,nu:e.nu??24,nv:e.nv??12,color:e.color,flex:e.flex,sway:e.sway,advance:!1};i.addSurface({...s,fn:e.fn,up:n,noUnder:!0,lift:e.lift??.012}),i.addSurface({...s,fn:e.fn,up:(r,o)=>n(r,o).negate(),inset:e.lift??.012,lift:e.lift??.012})}
function cg(i,t,e){let n=new Zn({color:657414,roughness:.08,clearcoat:1,clearcoatRoughness:.03,envMapIntensity:1});return n.onBeforeCompile=s=>{s.uniforms.uGlint=e,s.uniforms.uIris={value:new Nt(t)},s.vertexShader=`varying vec3 vObjN;
`+s.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
vObjN = normalize(position);`),s.fragmentShader=`varying vec3 vObjN;
uniform float uGlint; uniform vec3 uIris;
`+s.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
{
  float ang = acos(clamp(vObjN.z, -1.0, 1.0));
  float theta = atan(vObjN.y, vObjN.x);
  float streak = 0.78 + 0.22 * sin(theta * 30.0 + sin(theta * 9.0) * 2.0);
  vec3 irisC = uIris * streak * mix(1.3, 0.55, smoothstep(0.3, 0.95, ang));
  float ring = smoothstep(0.30, 0.38, ang) * (1.0 - smoothstep(0.86, 1.0, ang));
    float pupil = 1.0 - smoothstep(0.22, 0.3, ang);
    vec3 c = mix(irisC, vec3(0.01), pupil);
    diffuseColor.rgb = mix(diffuseColor.rgb, c, ring);
}`).replace("#include <opaque_fragment>",`
{
  vec3 nv = normalize(normal);
  vec3 vd = normalize(vViewPosition);
  vec3 side = normalize(cross(vec3(0.0, 1.0, 0.0), vd));
  vec3 upv = cross(vd, side);
  vec2 q = vec2(dot(nv, side), dot(nv, upv));
  float s1 = 1.0 - smoothstep(0.17, 0.215, length((q - vec2(-0.34, 0.40)) * vec2(1.0, 0.88)));
  float s2 = 1.0 - smoothstep(0.065, 0.095, length(q - vec2(0.30, -0.30)));
  float s3 = 1.0 - smoothstep(0.03, 0.05, length(q - vec2(0.12, -0.46)));
  outgoingLight += uGlint * (vec3(1.7) * s1 + vec3(1.1) * s2 + vec3(0.8) * s3);
}
#include <opaque_fragment>`)},n}
/* ============================================================================
   MATERIALS THAT SWEEP OVER THINGS
   Letters, palm trunks, palm leaves and the star share one shader with these
   materials. A sweep replaces material A by material B from bottom to top; the
   stitches sink away where the new surface is not yarn.
   ========================================================================== */
const MATERIALS=["yarn","birch","croc","leopard","damascus","marble","malachite","jade","peacock","stainedglass","hologram","opal","gold","ceramic","water","zebra","plasma"];
function sweep(low,high,detail,swell){ return {uMA:{value:0},uMB:{value:0},uMT:{value:0},uMH:{value:new bt(1/(high-low),-low/(high-low))},uMSc:{value:detail},uMOut:{value:swell}}; }
// progress 0 to 1 walks through the list; each material rests a moment before the next one arrives
const rest=x=>{ const i=Math.floor(x); return i+Bt(.22,.9,x-i); };
function setSweep(m,list,p){ const x=Et(p)*(list.length-1), i=Math.min(list.length-2,Math.floor(x)), id=n=>Math.max(0,MATERIALS.indexOf(n)); if(list.length<2){ m.uMA.value=m.uMB.value=id(list[0]); return; } m.uMA.value=id(list[i]); m.uMB.value=id(list[i+1]); m.uMT.value=rest(x-i); }
var TrunkMat=sweep(0,7.2,1,.035), LeafMat=sweep(1.5,7.6,1.5,.004), StarMat=sweep(-1.05,1.05,2.2,.015), StarGlow={value:.1};
var SeaU={uSeaS:{value:0},uSim:{value:null},uSimC:{value:new de(5,10,34,1/256)}};
var MAT_COMMON=`
#ifdef MATS
uniform float uMA, uMB, uMT, uMSc, uMOut; uniform vec2 uMH; varying vec3 vOP;
float h3(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float n3(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y), mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
float sweepK(vec3 p) { float q = clamp(p.y * uMH.x + uMH.y, 0.0, 1.0); return smoothstep(0.0, 0.05, uMT * 1.22 - 0.02 - q - 0.14 * n3(p * uMSc * 3.0)); }
float yarnness(float k) { return mix(1.0 - step(0.5, uMA), 1.0 - step(0.5, uMB), k); }
#endif
`;
var MAT_LIB=`
#ifdef MATS
float f3(vec3 p) { return n3(p) * 0.55 + n3(p * 2.1 + 3.1) * 0.28 + n3(p * 4.3 + 7.7) * 0.17; }
vec3 vor3(vec3 p) { vec3 b = floor(p), f = fract(p); float d1 = 9.0, d2 = 9.0, id = 0.0;
  for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) { vec3 g = vec3(float(x), float(y), float(z)); float h = h3(b + g + 0.5); vec3 r = g + 0.15 + 0.7 * vec3(h, h3(b + g + 19.3), h3(b + g + 41.7)) - f; float d = dot(r, r); if (d < d1) { d2 = d1; d1 = d; id = h; } else if (d < d2) d2 = d; }
  return vec3(sqrt(d1), sqrt(d2) - sqrt(d1), id); }
vec3 rainbow(float t) { return 0.5 + 0.5 * cos(6.2831853 * (t + vec3(0.0, 0.33, 0.67))); }
// c colour, r roughness, m metal, h relief, e own light
void matl(float id, vec3 p, vec2 uv, float fac, float T, inout vec3 c, inout float r, inout float m, inout float h, inout vec3 e) {
  if (id < 0.5) return;
  float fw = 1.0 - smoothstep(0.15, 0.6, length(fwidth(p)) * 6.0); r = 0.5; m = 0.0; h = 0.0;
  if (id < 1.5) { float s = n3(p * vec3(3.0, 34.0, 3.0)), t = smoothstep(0.62, 0.72, s * (0.75 + 0.4 * n3(p * 2.5))), g = f3(p * vec3(6.0, 14.0, 6.0)); c = mix(vec3(0.80, 0.74, 0.66) * (0.72 + 0.45 * g), vec3(0.035, 0.022, 0.02), t); float peel = smoothstep(0.68, 0.72, n3(p * vec3(1.6, 5.0, 1.6) + 4.0)); c = mix(c, vec3(0.62, 0.25, 0.10) * (0.7 + 0.5 * g), peel * 0.8); h = -t * 0.012 + peel * -0.008 + g * 0.004; r = 0.75; }
  else if (id < 2.5) { vec3 v = vor3(p * vec3(6.0, 8.0, 6.0)); float pl = smoothstep(0.03, 0.22, v.y); c = mix(vec3(0.012, 0.02, 0.006), mix(vec3(0.06, 0.12, 0.025), vec3(0.20, 0.19, 0.05), v.z), pl); c *= 0.7 + 0.6 * f3(p * 24.0); h = pl * 0.022 + f3(p * 30.0) * 0.003; r = 0.3 + 0.35 * (1.0 - pl); }
  else if (id < 3.5) { vec3 w = p * 2.9 + 0.3 * n3(p * 4.0); vec3 v = vor3(w); float ring = smoothstep(0.17, 0.24, v.x) * (1.0 - smoothstep(0.34, 0.42, v.x)); ring *= smoothstep(0.22, 0.42, n3(p * 8.0 + 5.0)); float hair = n3(p * vec3(70.0, 16.0, 70.0)); c = mix(vec3(0.72, 0.36, 0.09), vec3(0.80, 0.52, 0.22), n3(p * 2.0)); c = mix(c, vec3(0.42, 0.17, 0.03), 1.0 - smoothstep(0.12, 0.24, v.x)); c = mix(c, vec3(0.018, 0.01, 0.006), ring); c *= 0.62 + 0.7 * hair; h = hair * 0.008 * fw; r = 0.9; e = c * 0.12; }
  else if (id < 4.5) { float w = f3(p * vec3(1.4, 3.4, 1.4)); float s = sin(w * 78.0); float l = smoothstep(-0.25, 0.25, s); c = mix(vec3(0.10, 0.11, 0.13), vec3(0.66, 0.68, 0.72), l); h = l * 0.0025; r = mix(0.42, 0.2, l); m = 0.75; e = c * (0.14 + 0.2 * fac); }
  else if (id < 5.5) { float q = f3(p * 1.7 + f3(p * 3.0) * 1.5), a = abs(q - 0.5), b = abs(f3(p * 3.4 + 9.0) - 0.48); float v = max(1.0 - smoothstep(0.004, 0.022, a), 0.7 * (1.0 - smoothstep(0.002, 0.010, b))); c = mix(vec3(0.014, 0.013, 0.02) + 0.03 * smoothstep(0.5, 0.75, q), vec3(0.95, 0.60, 0.18), v); m = v * 0.55; r = 0.13 + 0.1 * v; h = v * 0.0015; e = vec3(0.95, 0.55, 0.14) * v * 0.28 + vec3(0.05, 0.05, 0.08) * fac; }
  else if (id < 6.5) { vec3 v = vor3(p * 2.1 + 0.25 * n3(p * 5.0)); float b = sin(v.x * 44.0 + f3(p * 4.0) * 5.0); c = mix(vec3(0.004, 0.09, 0.05), vec3(0.06, 0.62, 0.36), smoothstep(-0.7, 0.8, b)); c = mix(c, vec3(0.28, 0.85, 0.6), 0.45 * smoothstep(0.86, 1.0, b)); r = 0.14; e = c * 0.14 + vec3(0.05, 0.10, 0.08) * fac; }
  else if (id < 7.5) { float a = f3(p * 2.6), b = f3(p * vec3(7.0, 3.0, 7.0) + 5.0); c = mix(vec3(0.03, 0.26, 0.13), vec3(0.34, 0.66, 0.40), smoothstep(0.3, 0.75, a)); c = mix(c, vec3(0.75, 0.86, 0.68), 0.5 * smoothstep(0.55, 0.8, b)); r = 0.2; e = c * (0.2 + 0.35 * fac); }
  else if (id < 8.5) { float t = uv.x * 0.16 + p.y * 0.35 + fac * 0.5 + n3(p * 2.0) * 0.4, barb = 0.65 + 0.35 * sin(uv.x * 26.0 + abs(fract(uv.y) - 0.5) * 9.0); c = mix(vec3(0.0, 0.22, 0.20), vec3(0.03, 0.10, 0.62), smoothstep(0.25, 0.75, fract(t))); vec3 v = vor3(p * 2.6); c = mix(c, vec3(0.62, 0.40, 0.05), 1.0 - smoothstep(0.30, 0.36, v.x)); c = mix(c, vec3(0.0, 0.42, 0.46), 1.0 - smoothstep(0.21, 0.25, v.x)); c = mix(c, vec3(0.03, 0.015, 0.22), 1.0 - smoothstep(0.11, 0.15, v.x)); c *= mix(1.0, barb, fw); h = barb * 0.002 * fw; r = 0.32; m = 0.25; e = c * 0.35 + rainbow(t * 1.5) * vec3(0.08, 0.22, 0.26) * fac; }
  else if (id < 9.5) { vec3 v = vor3(p * 3.4); float lead = 1.0 - smoothstep(0.035, 0.07, v.y); vec3 g = pow(rainbow(v.z * 1.7 + 0.08 * n3(p * 5.0)), vec3(1.6)); g = mix(vec3(dot(g, vec3(0.3, 0.55, 0.15))), g, 0.82) * vec3(1.0, 0.8, 0.95); c = mix(g * (0.45 + 0.4 * n3(p * 11.0)), vec3(0.012), lead); r = mix(0.1, 0.55, lead); h = lead * 0.007 + n3(p * 14.0) * 0.0015; e = g * 0.62 * (1.0 - lead); }
  else if (id < 10.5) { vec3 v = vor3(p * 5.0); vec3 g = rainbow(fac * 1.5 + v.z * 0.5 + p.y * 0.7 + p.x * 0.25 + T * 0.05); c = mix(vec3(0.62), g, 0.68); h = v.z * 0.004 * smoothstep(0.0, 0.05, v.y); r = 0.2; m = 0.6; e = g * 0.38; }
  else if (id < 11.5) { vec3 v = vor3(p * 3.6 + 0.4 * n3(p * 3.0)); vec3 g = rainbow(v.z * 0.9 + fac * 1.1 + n3(p * 4.0) * 0.3); g *= smoothstep(0.15, 0.7, n3(p * 6.0 + v.z * 9.0)) * 1.3; c = mix(vec3(0.75, 0.14, 0.03), g, 0.62); r = 0.1; e = g * 0.45 + vec3(0.35, 0.05, 0.0) * 0.6; }
  else if (id < 12.5) { vec3 v = vor3(p * 5.5); c = vec3(1.0, 0.62, 0.14) * (0.75 + 0.4 * f3(p * 5.0)); h = -0.012 * smoothstep(0.55, 0.0, v.x); r = 0.24; m = 0.8; e = vec3(1.0, 0.5, 0.08) * (0.10 + 0.4 * fac); }
  else if (id < 13.5) { vec3 v = vor3(p * 5.6); float g = smoothstep(0.045, 0.085, v.y); vec3 t = mix(vec3(0.02, 0.20, 0.34), vec3(0.10, 0.62, 0.62), v.z); t = mix(t, vec3(0.92, 0.84, 0.70), step(0.55, v.z)); c = mix(vec3(0.55, 0.50, 0.44), t, g); h = g * 0.011; r = mix(0.8, 0.1, g); e = t * g * 0.34 + vec3(0.07) * fac * g; }
  else if (id < 14.5) { float a = 0.0; vec3 q = p * 2.2 + vec3(0.0, -T * 0.35, T * 0.1); for (int i = 0; i < 3; i++) { q += 0.45 * sin(q.yzx * 1.7 + T * 0.5); a += 1.0 - abs(n3(q * (1.0 + float(i))) * 2.0 - 1.0); } a = pow(clamp(a / 3.0, 0.0, 1.0), 5.0); c = mix(vec3(0.0, 0.10, 0.20), vec3(0.02, 0.42, 0.55), n3(q)); h = a * 0.02; r = 0.06; e = c * 0.45 + vec3(0.55, 0.95, 1.0) * a * 1.1 + vec3(0.45, 0.65, 0.75) * fac * fac; }
  else if (id < 15.5) { float s = sin(p.y * 17.0 + 4.5 * n3(p * vec3(2.2, 1.6, 2.2)) + 2.0 * sin(p.x * 3.0)); float t = smoothstep(-0.12, 0.12, s), hair = n3(p * vec3(60.0, 15.0, 60.0)); c = mix(vec3(0.016), vec3(0.88, 0.82, 0.74), t) * (0.7 + 0.5 * hair); h = hair * 0.006 * fw; r = 0.88; }
  else { float a = f3(p * 2.4 + vec3(0.0, -T * 0.4, 0.0) + f3(p * 4.0 + T * 0.15)); float v = 1.0 - smoothstep(0.0, 0.11, abs(a - 0.5)); c = mix(vec3(0.05, 0.0, 0.10), vec3(1.0, 0.25, 0.10), v); r = 0.4; e = mix(vec3(0.24, 0.02, 0.5) * a, vec3(1.0, 0.72, 0.35), v * v) * 1.5; }
}
#endif
`;

/* ============================================================================
   BIRDS THAT EVOLVE
   Every species is built from the same parts with the same number of stitches,
   so stitch 812 of the flamingo becomes stitch 812 of the macaw. Changing species
   moves each stitch, from beak to tail.
   ========================================================================== */
const C=h=>ut(h), mixC=(a,b,t)=>a.clone().lerp(b,Et(t));
const SPECIES={
  flamingo:{ body:[[.42,.03],[.2,0],[-.2,-.01],[-.62,.05]], bodyR:[[0,.05],[.12,.15],[.38,.205],[.66,.16],[.9,.07],[1,.02]], neck:[[.34,.05],[.62,.1],[.9,.07],[1.18,.1],[1.4,.15]], neckR:[[0,.105],[.18,.066],[.8,.046],[1,.055]],
    m:[1.45,.155], head:[[-.09,0],[-.02,.012],[.05,.004],[.1,-.01]], headR:[[0,.03],[.35,.082],[.7,.07],[1,.045]], bill:[[.09,-.01],[.17,-.015],[.24,-.07],[.26,-.16]], billR:[[0,.046],[.4,.043],[.75,.03],[1,.008]], eye:[.035,.022,.066,1],
    leg:[[-.4,-.06],[-.85,-.03],[-1.32,.01],[-1.62,0]], legR:.024, tail:{l:.24,w:.03,spread:.35}, wing:{lead:f=>.2+.14*Math.sin(f*3.1)-.42*f*f,chord:f=>Dt(.46,.16,f**1.4),span:1.42,prim:f=>.24+.24*f,fan:1.05,r:.034},
    col:(()=>{ const p=C(16740238),k=C(16730714),l=C(16757688),b=C(1840160); return { body:(u,v)=>mixC(mixC(p,l,Bt(.2,-.9,Math.cos(u*6.283))*.7),k,Bt(.75,1,v)*.6), neck:(u,v)=>mixC(p,k,v*.5), head:()=>p, bill:(u,v)=>v>.6?b:C(16767439), wing:(c,f)=>mixC(mixC(k,p,Bt(.1,.5,c)),l,Bt(.35,.75,c)*.55), prim:(f,j)=>j<.12?p:b, tail:()=>k, leg:()=>C(16734840) }; })() },
  macaw:{ body:[[.44,.05],[.18,0],[-.2,-.02],[-.6,.03]], bodyR:[[0,.1],[.12,.17],[.38,.21],[.66,.17],[.9,.09],[1,.04]], neck:[[.34,.05],[.42,.07],[.5,.09],[.57,.105],[.64,.12]], neckR:[[0,.165],[.4,.145],[1,.12]],
    m:[.72,.135], head:[[-.13,0],[-.03,.02],[.07,.015],[.13,-.01]], headR:[[0,.09],[.35,.135],[.7,.118],[1,.06]], bill:[[.09,.005],[.18,.005],[.245,-.06],[.215,-.17]], billR:[[0,.085],[.4,.082],[.75,.045],[1,.008]], eye:[.05,.045,.108,1.05],
    leg:[[-.24,-.14],[-.34,-.17],[-.42,-.17],[-.5,-.15]], legR:.022, tail:{l:1.25,w:.042,spread:.2}, wing:{lead:f=>.22+.1*Math.sin(f*3.1)-.36*f*f,chord:f=>Dt(.5,.22,f**1.4),span:1.22,prim:f=>.28+.22*f,fan:1,r:.038},
    col:(()=>{ const r=C("#f0142c"),y=C("#ffc81a"),b=C("#0a50e8"),g=C("#1fae5a"),w=C("#fff4e6"),k=C("#1b1420"); return { body:(u,v)=>mixC(r,b,Bt(.78,.95,v)), neck:()=>r, head:(u,v)=>v>.5&&Math.cos(u*6.283)<.55?w:r, bill:(u,v)=>v<.45&&Math.cos(u*6.283)>-.3?w:k, wing:(c,f)=>c<.38?r:c<.58?y:c<.72?g:b, prim:(f,j)=>mixC(b,C("#062a9a"),j), tail:(i,j)=>i%2?mixC(r,b,Bt(.6,.9,j)):mixC(b,r,.15), leg:()=>k }; })() },
  toucan:{ body:[[.44,.05],[.18,0],[-.2,-.02],[-.56,.03]], bodyR:[[0,.1],[.12,.175],[.38,.215],[.66,.175],[.9,.1],[1,.04]], neck:[[.34,.05],[.42,.07],[.5,.09],[.57,.105],[.64,.12]], neckR:[[0,.17],[.4,.15],[1,.12]],
    m:[.72,.135], head:[[-.13,0],[-.03,.02],[.07,.01],[.12,0]], headR:[[0,.09],[.35,.13],[.7,.115],[1,.08]], bill:[[.08,0],[.27,.045],[.48,.02],[.64,-.1]], billR:[[0,.09],[.3,.105],[.75,.075],[1,.014]], eye:[.045,.045,.106,1.15],
    leg:[[-.24,-.14],[-.34,-.17],[-.42,-.17],[-.5,-.15]], legR:.022, tail:{l:.62,w:.05,spread:.32}, wing:{lead:f=>.22+.12*Math.sin(f*3.1)-.3*f*f,chord:f=>Dt(.5,.26,f**1.4),span:1.02,prim:f=>.24+.16*f,fan:1.05,r:.042},
    col:(()=>{ const k=C("#17131f"),n=C("#2b2540"),y=C("#ffd83a"),w=C("#fff3d0"),o=C("#ff8a14"),r=C("#e8253a"); return { body:(u,v)=>v>.8&&Math.cos(u*6.283)<0?r:v<.3&&Math.cos(u*6.283)<.1?y:mixC(k,n,Bt(0,1,Math.cos(u*6.283))), neck:(u)=>Math.cos(u*6.283)<.25?mixC(w,y,.5):k, head:(u,v)=>Math.cos(u*6.283)<.1?w:k, bill:(u,v)=>v>.8?k:mixC(o,Math.cos(u*6.283)>.3?y:r,.55*Math.abs(Math.cos(u*6.283))), wing:(c,f)=>mixC(k,n,c), prim:(f,j)=>mixC(k,n,j*.6), tail:(i,j)=>j>.9?r:k, leg:()=>C("#3a7bd6") }; })() },
  owl:{ body:[[.42,.04],[.18,0],[-.2,-.02],[-.52,.03]], bodyR:[[0,.13],[.12,.22],[.38,.265],[.66,.22],[.9,.12],[1,.05]], neck:[[.3,.04],[.38,.055],[.45,.07],[.52,.085],[.58,.095]], neckR:[[0,.225],[.4,.21],[1,.19]],
    m:[.62,.11], head:[[-.16,0],[-.03,.02],[.09,.02],[.17,0]], headR:[[0,.13],[.35,.205],[.7,.19],[1,.075]], bill:[[.16,-.015],[.2,-.03],[.225,-.065],[.215,-.105]], billR:[[0,.034],[.4,.032],[.75,.02],[1,.005]], eye:[.155,.04,.088,1.7],
    leg:[[-.2,-.2],[-.3,-.22],[-.38,-.21],[-.44,-.19]], legR:.034, tail:{l:.42,w:.06,spread:.75}, wing:{lead:f=>.24+.14*Math.sin(f*3.1)-.22*f*f,chord:f=>Dt(.58,.34,f**1.5),span:1.3,prim:f=>.24+.16*f,fan:1.1,r:.046},
    col:(()=>{ const w=C("#fff8ee"),g=C("#e4dcd6"),b=C("#6b4e40"); const bar=(x,n)=>Math.sin(x*n)>.55; return { body:(u,v)=>Math.cos(u*6.283)>-.1&&bar(v+.03*Math.sin(u*40),46)?mixC(b,w,.25):w, neck:()=>w, head:(u,v)=>v<.4&&Math.cos(u*6.283)>.2&&bar(v,60)?mixC(b,w,.4):w, bill:()=>C("#2a2228"), wing:(c,f)=>bar(c*1.1+f*.15,19)?b:mixC(w,g,c), prim:(f,j)=>Math.sin(j*17)>.35?b:w, tail:(i,j)=>Math.sin(j*15)>.45?b:w, leg:()=>w }; })() },
  falcon:{ body:[[.44,.05],[.18,.01],[-.22,0],[-.66,.03]], bodyR:[[0,.1],[.12,.165],[.34,.19],[.66,.14],[.9,.07],[1,.03]], neck:[[.34,.05],[.41,.065],[.48,.08],[.54,.09],[.6,.1]], neckR:[[0,.155],[.4,.135],[1,.112]],
    m:[.68,.115], head:[[-.12,0],[-.02,.015],[.06,.008],[.12,-.01]], headR:[[0,.08],[.35,.118],[.7,.1],[1,.045]], bill:[[.1,-.005],[.15,-.008],[.185,-.04],[.175,-.085]], billR:[[0,.04],[.4,.038],[.75,.022],[1,.005]], eye:[.05,.03,.096,1.1],
    leg:[[-.26,-.12],[-.38,-.13],[-.46,-.12],[-.54,-.1]], legR:.022, tail:{l:.66,w:.045,spread:.22}, wing:{lead:f=>.24+.2*Math.sin(f*2.6)-.78*f**1.7,chord:f=>Dt(.42,.11,f**1.1),span:1.22,prim:f=>.26+.3*f,fan:.62,r:.032},
    col:(()=>{ const s=C("#33435e"),d=C("#161c2c"),c=C("#ffeaca"),y=C("#ffbe1e"); return { body:(u,v)=>Math.cos(u*6.283)>.1?mixC(s,d,.3+.3*Math.sin(v*50)):Math.sin(v*70)>.5&&v>.22?d:c, neck:u=>Math.cos(u*6.283)>-.2?d:c, head:(u,v)=>{ const k=Math.cos(u*6.283); return k>-.15||(v>.4&&v<.62&&k>-.75)?d:c; }, bill:(u,v)=>v<.3?y:d, wing:(k,f)=>Math.sin(k*26)>.6?mixC(s,c,.35):mixC(s,d,k*.7), prim:(f,j)=>mixC(d,s,j*.4), tail:(i,j)=>Math.sin(j*24)>.3?d:s, leg:()=>y }; })() },
};
const v3=(a,z=0)=>I(a[0],a[1],z), curve3=(pts,off=[0,0])=>new ge(pts.map(p=>I(p[0]+off[0],p[1]+off[1],0)));
// the pieces of one bird: grids of stitches and plain threads, always in the same order and number
function birdParts(sp){
  const S=SPECIES[sp], c=S.col, tube=(pts,r,off,sz)=>Un(curve3(pts,off),Xe(r),{sz});
  const grid=(o,rows,cols,col,closed=true)=>({fn:o.fn,inside:o.inside,rows,cols,col,closed});
  const body=[grid(tube(S.body,S.bodyR,[0,0],.88),24,26,c.body),grid(tube(S.neck,S.neckR,[0,0],1),22,15,c.neck),grid(tube(S.head,S.headR,S.m,.88),9,19,c.head),grid(tube(S.bill,S.billR,S.m,.72),11,13,c.bill)];
  const cords=[]; for(const v of [-1,1]) cords.push({pts:S.leg.map(p=>v3(p,.055*v)),r:t=>S.legR*(1-.45*t),col:()=>c.leg(),seg:18});
  const tb=S.body[3], T=S.tail; for(let i=-3;i<=3;i++){ const a=i/3*T.spread, d=I(-Math.cos(a),0,Math.sin(a)), s=I(tb[0]+.1,tb[1]+.01-Math.abs(i)*.004,i*.014), l=T.l*(1-.1*Math.abs(i)); cords.push({pts:[s,s.clone().addScaledVector(d,l*.4),s.clone().addScaledVector(d,l*.75).add(I(0,-.012*l,0)),s.clone().addScaledVector(d,l).add(I(0,-.03*l,0))],r:t=>T.w*(.55+.75*Math.sin(Math.PI*Math.min(1,t*.62+.1)))*(1.03-t*t*.72),col:t=>c.tail(i+3,t),seg:16}); }
  const W=S.wing, wing=v=>{ const X=(u,f)=>I(W.lead(f)-W.chord(f)*u,.05*Math.sin(Math.PI*Math.min(1,u*1.2))*(1-f*.6),v*(.02+W.span*f)), g=[], q=[];
    for(const side of [1,-1]) g.push({fn:(u,f)=>X(u,f).add(I(0,.012*side,0)),up:()=>I(0,side,0),rows:24,cols:9,col:(u,f)=>c.wing(u,f),closed:false});
    for(let P=0;P<19;P++){ const f=.06+P/18*.94, a=X(.86,f), y=Bt(.45,1,f), l=W.prim(y), d=I(-Math.cos(y*W.fan),0,v*Math.sin(y*W.fan)); q.push({pts:[a,a.clone().addScaledVector(d,l*.5),a.clone().addScaledVector(d,l).add(I(0,-.015,0))],r:j=>W.r*(.75+.6*j)*(1.06-j*j*.7),col:j=>c.prim(f,j),seg:9}); }
    return {g,q}; };
  const L=wing(-1), R=wing(1); return [{g:body,q:cords},L,R];
}
const FC=new Kt, fq=new Qt;
function bakePart({g,q}){ // numbers for one species: stitches (place, turn, size, colour) and the threads and core under them
  const P=[],Q=[],Z=[],K=[],vp=[],vn_=[],vc=[],uv=[],idx=[];
  for(const o of g){ const e=.004, at=(u,v)=>o.fn(o.closed?(u+1)%1:Et(u),Et(v)), frame=(u,v)=>{ const p=at(u,v), a=at(u+e,v).sub(at(u-e,v)), b=at(u,Math.min(1,v+e)).sub(at(u,Math.max(0,v-e))); if(a.lengthSq()<1e-12) a.set(0,0,1); const n=I().crossVectors(a,b).normalize(); if(o.inside?n.dot(p.clone().sub(o.inside(u,v)))<0:n.dot(o.up())<0) n.negate(); return {p,a,b,n}; };
    for(let r=0;r<o.rows;r++) for(let c=0;c<o.cols;c++){ const u=((c+.5)/o.cols+(o.closed?r*.007:0))%1, v=(r+.5)/o.rows, f=frame(u,v), du=f.a.length()/(2*e)/o.cols, dv=f.b.length()/(2*e)/o.rows; const x=f.a.clone().addScaledVector(f.n,-f.a.dot(f.n)).normalize(), y=I().crossVectors(f.n,x).normalize(); if(y.dot(f.b)<0){ y.negate(); x.negate(); }
      fq.setFromRotationMatrix(FC.makeBasis(x,y,f.n)); P.push(f.p.x,f.p.y,f.p.z); Q.push(fq.x,fq.y,fq.z,fq.w); Z.push(du*1.16,dv*1.14,Et((du+dv)*.42,.006,.045)); const k=o.col(u,v).clone().multiplyScalar(.92+.16*th(r*31.7+c*7.3)); K.push(k.r,k.g,k.b); }
    const nu=o.cols, nv=Math.round(o.rows*1), base=vp.length/3; for(let j=0;j<=nv;j++) for(let i=0;i<=nu;i++){ const u=i/nu, v=Et(j/nv,.002,.998), f=frame(o.closed?u%1:Et(u,.002,.998),v), k=o.col(o.closed?u%1:u,v).clone().multiplyScalar(.62); vp.push(f.p.x-f.n.x*.008,f.p.y-f.n.y*.008,f.p.z-f.n.z*.008); vn_.push(f.n.x,f.n.y,f.n.z); vc.push(k.r,k.g,k.b); uv.push(u*4,v*8); if(i<nu&&j<nv){ const a=base+j*(nu+1)+i, b=a+nu+1; idx.push(a,a+1,b,b,a+1,b+1); } } }
  for(const o of q){ const G=ws(new ge(o.pts),o.r,o.seg,6), n=G.attributes.position.count, base=vp.length/3, s=G.userData.s; for(const x of G.attributes.position.array) vp.push(x); for(const x of G.attributes.normal.array) vn_.push(x); for(const x of G.attributes.uv.array) uv.push(x); for(let i=0;i<n;i++){ const k=o.col(s[i]); vc.push(k.r,k.g,k.b); } for(const x of G.index.array) idx.push(x+base); }
  return {P,Q,Z,K,vp,vn:vn_,vc,uv,idx};
}
const Flock={list:["flamingo"],groups:[],species:[],phase:0,
  // three groups of birds change one after another
  setup(list){ this.list=list; this.species=list.map(n=>({n,parts:birdParts(n).map(bakePart),S:SPECIES[n]}));
    for(const sp of this.species.slice(1)) sp.parts.forEach((p,k)=>{ const a=this.species[this.species.indexOf(sp)-1].parts[k].Q; for(let i=0;i<p.Q.length;i+=4) if(p.Q[i]*a[i]+p.Q[i+1]*a[i+1]+p.Q[i+2]*a[i+2]+p.Q[i+3]*a[i+3]<0) for(let j=0;j<4;j++) p.Q[i+j]*=-1; });
    this.groups=[0,1,2].map(()=>({last:-1,parts:this.species[0].parts.map((p,k)=>{ const n=p.P.length/3, v=p.vp.length/3, im=new We(new Float32Array(n*16),16), ic=new We(new Float32Array(n*3),3), geo=new me; for(const a of [im,ic]) a.setUsage(35048);
      geo.setIndex(p.idx); for(const [name,s] of [["position",3],["normal",3],["color",3]]) geo.setAttribute(name,new ae(new Float32Array(v*s),s)); geo.setAttribute("uv",new Xt(p.uv,2));
      const at=x=>Et((1.75-x)/3.5), qs=Float32Array.from({length:n},(_,i)=>k?.35+.4*Math.abs(p.P[i*3+2]):at(p.P[i*3])), qv=Float32Array.from({length:v},(_,i)=>k?.35+.4*Math.abs(p.vp[i*3+2]):at(p.vp[i*3])); return {n,v,im,ic,geo,qs,qv}; })})); },
  bird(i){ // same handles as the flamingos that stay flamingos
    const G=this.groups[i%3], root=new le, rig=new le, ph=th(i*3.7)*6.28; root.add(rig); const wings=[], eyes=[], bird={root,rig,ph,eyes,G};
    G.parts.forEach((p,k)=>{ const v=k?(k===1?-1:1):0, bend=k?eh({origin:[0,0,.1*v],dir:[0,0,v],len:1.5,k:1.35,speed:xh,phase:-ph}):undefined, g=k?new le:rig, look={sheen:16765120,sheenAmt:.5,bend,glow:.08}; if(k){ rig.add(g); wings.push({g,s:v,bend}); }
      const m=new br(sh.v,Ln({...look,stitch:true,twist:true,twistFreq:1.5}),p.n); m.instanceMatrix=p.im; m.instanceColor=p.ic; const u=new te(p.geo,Ln({...look,vertexColors:true,side:2,twist:true,twistFreq:3})); u.castShadow=true; u.customDepthMaterial=Z0({bend}); for(const o of [m,u]){ o.receiveShadow=true; o.frustumCulled=false; g.add(o); } });
    for(const v of [-1,1]){ const e=kr(.021,{iris:16765498,ringColor:2761000}); e.userData.v=v; rig.add(e); eyes.push(e); }
    bird.head=()=>rig.localToWorld(I(G.mx+.04,G.my+.02,.05));
    bird.flap=(t,S)=>{ const w=t*xh+ph, A=Dt(.1,.62,S); for(const M of wings){ M.g.position.set(.06,.1,.09*M.s); M.g.rotation.x=-M.s*(A*Math.sin(w)+.12); M.g.rotation.y=M.s*.1*Math.cos(w)*S; M.bend.uBA.value.set(0,-Dt(.03,.34,S),0); M.bend.uBS.value.set(0,.05*(1-S),0); } rig.position.y=-.055*Math.sin(w-.4)*S; rig.rotation.z=.03*Math.cos(w)*S; for(const e of eyes){ e.position.set(G.mx+G.ex,G.my+G.ey,e.userData.v*G.ez); e.rotation.y=e.userData.v>0?G.er:Math.PI-G.er; e.scale.setScalar(G.es); } };
    return bird; },
  set(p){ const n=this.species.length-1; this.groups.forEach((G,gi)=>{ const x=n?Et(p*(1+.2/n)-gi*.1/n,0,1)*n:0; if(Math.abs(x-G.last)<1e-4) return; G.last=x; const i=Math.min(Math.max(0,n-1),Math.floor(x)), A=this.species[i], B=this.species[Math.min(n,i+1)], t=Bt(.14,.86,x-i), kk=q=>{ const e=Et(t*1.7-q*.7); return e*e*(3-2*e); };
      const a=A.S,b=B.S,h=kk(.12),L=(x,y)=>Dt(x,y,h); G.mx=L(a.m[0],b.m[0]); G.my=L(a.m[1],b.m[1]); G.ex=L(a.eye[0],b.eye[0]); G.ey=L(a.eye[1],b.eye[1]); G.ez=L(a.eye[2],b.eye[2]); G.es=L(a.eye[3],b.eye[3]); G.er=L(A.n==="owl"?1.15:.25,B.n==="owl"?1.15:.25)*1;
      G.parts.forEach((o,k)=>{ const p=A.parts[k], r=B.parts[k], M=o.im.array, K=o.ic.array;
        for(let j=0;j<o.n;j++){ const e=kk(o.qs[j]), f=1-e, x3=j*3, x4=j*4, m=j*16, lift=4*e*f; let qx=p.Q[x4]*f+r.Q[x4]*e, qy=p.Q[x4+1]*f+r.Q[x4+1]*e, qz=p.Q[x4+2]*f+r.Q[x4+2]*e, qw=p.Q[x4+3]*f+r.Q[x4+3]*e; const l=1/Math.sqrt(qx*qx+qy*qy+qz*qz+qw*qw||1); qx*=l;qy*=l;qz*=l;qw*=l;
          const sx=(p.Z[x3]*f+r.Z[x3]*e)*(1+.12*lift), sy=(p.Z[x3+1]*f+r.Z[x3+1]*e)*(1+.12*lift), sz=(p.Z[x3+2]*f+r.Z[x3+2]*e)*(1+.6*lift), xx=qx*qx,yy=qy*qy,zz=qz*qz,xy=qx*qy,xz=qx*qz,yz=qy*qz,wx=qw*qx,wy=qw*qy,wz=qw*qz, nx=2*(xz+wy), ny=2*(yz-wx), nz=1-2*(xx+yy), up=lift*.028;
          M[m]=(1-2*(yy+zz))*sx; M[m+1]=2*(xy+wz)*sx; M[m+2]=2*(xz-wy)*sx; M[m+4]=2*(xy-wz)*sy; M[m+5]=(1-2*(xx+zz))*sy; M[m+6]=2*(yz+wx)*sy; M[m+8]=nx*sz; M[m+9]=ny*sz; M[m+10]=nz*sz; M[m+12]=p.P[x3]*f+r.P[x3]*e+nx*up; M[m+13]=p.P[x3+1]*f+r.P[x3+1]*e+ny*up; M[m+14]=p.P[x3+2]*f+r.P[x3+2]*e+nz*up; M[m+15]=1;
          for(let c=0;c<3;c++) K[x3+c]=p.K[x3+c]*f+r.K[x3+c]*e; }
        const g=o.geo.attributes, vp=g.position.array, nn_=g.normal.array, cc=g.color.array; for(let j=0;j<o.v;j++){ const e=kk(o.qv[j]), f=1-e; for(let c=j*3;c<j*3+3;c++){ vp[c]=p.vp[c]*f+r.vp[c]*e; nn_[c]=p.vn[c]*f+r.vn[c]*e; cc[c]=p.vc[c]*f+r.vc[c]*e; } }
        o.im.needsUpdate=o.ic.needsUpdate=g.position.needsUpdate=g.normal.needsUpdate=g.color.needsUpdate=true; }); }); },
};

/* ---- water simulation: a square of height and speed values that ripples spread through ---- */
function makeWater(gl){
  const n=256, mk=()=>new we(n,n,{type:1016,minFilter:1006,magFilter:1006,depthBuffer:false}); let a=mk(), b=mk(); const drops=Array.from({length:4},()=>new de(0,0,0,0)), u={tH:{value:null},uD:{value:drops},uPx:{value:1/n}};
  const m=new He({uniforms:u,depthTest:false,depthWrite:false,vertexShader:"varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }",fragmentShader:`varying vec2 vUv; uniform sampler2D tH; uniform vec4 uD[4]; uniform float uPx;
    void main(){ vec2 s=texture2D(tH,vUv).xy; float l=texture2D(tH,vUv+vec2(uPx,0.)).x+texture2D(tH,vUv-vec2(uPx,0.)).x+texture2D(tH,vUv+vec2(0.,uPx)).x+texture2D(tH,vUv-vec2(0.,uPx)).x;
      s.y+=(l*.25-s.x)*.62; s.y*=.991; s.x=(s.x+s.y)*.9985; for(int i=0;i<4;i++){ vec2 d=vUv-uD[i].xy; s.x+=uD[i].w*exp(-dot(d,d)/(uD[i].z*uD[i].z+1e-7)); }
      vec2 e=min(vUv,1.-vUv); s*=smoothstep(0.,.06,min(e.x,e.y)); gl_FragColor=vec4(clamp(s,-1.5,1.5),0.,1.); }`});
  const sc=new In, cam=new Gi(-1,1,1,-1,0,1); sc.add(new te(new _s(2,2),m)); for(const r of [a,b]){ gl.setRenderTarget(r); gl.setClearColor(0,1); gl.clear(); } gl.setRenderTarget(null);
  const c=SeaU.uSimC.value; let i=0, t=0; const put=(x,z,r,w)=>drops[i++%4].set((x-c.x)/c.z+.5,(z-c.y)/c.z+.5,r/c.z,w);
  return { put, step(dt){ t+=dt; if(Math.random()<dt*2.2) put(c.x+(Math.random()-.5)*26,c.y+(Math.random()-.5)*26,.25,-.16); const w=t*2.1; put(Fe.x+3.6*Math.cos(w*1.7)*.9,Fe.z+1.9*Math.sin(w*2.3),.35,.035*Math.sin(w*3)); for(let k=0;k<2;k++){ u.tH.value=a.texture; gl.setRenderTarget(b); gl.render(sc,cam); [a,b]=[b,a]; for(const d of drops) d.w=0; } gl.setRenderTarget(null); SeaU.uSim.value=a.texture; } };
}

/* ---- props for single stops: knitted devices, speed threads, the star's power ---- */
function makeDevices(){
  const screen=new we(640,400,{type:1016,minFilter:1006,magFilter:1006,samples:0}), g=new le, list=[], cream=ut("#fff1de"), pinkY=ut("#ff4f6d"), teal=ut("#1fa6a8"), gold=ut("#ffc23a"), dark=ut("#2a1746");
  const rr=(w,h,r)=>{ const p=[]; for(const [x,y,a] of [[w/2-r,h/2-r,0],[-w/2+r,h/2-r,1],[-w/2+r,-h/2+r,2],[w/2-r,-h/2+r,3]]) for(let i=0;i<=4;i++){ const t=(a+i/4)*Math.PI/2; p.push(I(x+Math.cos(t)*r,y+Math.sin(t)*r,0)); } const c=new ge(p,true,"centripetal"); return new ge(c.getSpacedPoints(90).slice(0,-1),true); };
  const glass=(w,h,r,win)=>{ const m=new te(new _s(w,h),new He({uniforms:{t:{value:screen.texture},uS:{value:new bt(w,h)},uR:{value:r},uW:{value:new de(...win)}},vertexShader:"varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",fragmentShader:"varying vec2 vUv; uniform sampler2D t; uniform vec2 uS; uniform float uR; uniform vec4 uW; void main(){ vec2 q=abs((vUv-.5)*uS)-uS*.5+uR; if(length(max(q,0.))>uR) discard; vec3 c=texture2D(t,uW.xy+vUv*uW.zw).rgb*1.05; c+=vec3(.12)*smoothstep(.02,0.,abs(vUv.x*.8+vUv.y-1.25)-.09)*.5; gl_FragColor=vec4(c,1.); }"})); m.position.z=.012; return m; };
  const make=(w,h,r,tube,col,win,extra)=>{ const y=new ee("device",{sheen:16773344,sheenAmt:.35,glow:.14}), t=Un(rr(w,h,r),()=>tube,{up:I(0,0,1),N:120}), d=new le; y.addSurface({fn:t.fn,inside:t.inside,stitchW:.036,stitchH:.036,nu:12,nv:90,fuzz:1,color:u=>col.clone().lerp(dark,Bt(.1,-.6,Math.cos(u*6.283))*.5)});
    y.addSurface({fn:(u,v)=>I((u-.5)*(w-tube),(v-.5)*(h-tube),-.03),closed:false,up:()=>I(0,0,-1),stitchW:.05,stitchH:.05,nu:4,nv:4,fuzz:0,color:()=>col}); if(extra) extra(y); y.finalize(); y.setProgress(1); d.add(y.group,glass(w-tube*1.1,h-tube*1.1,r*.8,win)); g.add(d); list.push(d); return d; };
  make(1.75,1.1,.09,.045,cream,[0,0,1,1],y=>{ // laptop, with a base and pom-pom keys
    const B=(u,v)=>I((u-.5)*1.95,-.6-.13*v,.02+.95*v); y.addSurface({fn:B,closed:false,up:()=>I(0,1,.15),stitchW:.05,stitchH:.05,nu:8,nv:8,fuzz:1,color:()=>cream}); y.addCord([B(0,0),B(0,1),B(1,1),B(1,0)].flatMap((p,i,a)=>i<3?[p,p.clone().lerp(a[i+1],.94)]:[p]),.035,pinkY,{segments:90});
    for(let r=0;r<4;r++) for(let c=0;c<12;c++) y.addBlob("pom",B(.09+c*.0745,.14+r*.13).add(I(0,.03,0)),new Qt,I(.1,.06,.08),[pinkY,teal,gold][(r+c)%3],{}); });
  make(.86,1.16,.09,.04,teal,[.3,0,.46,1]); make(.42,.86,.09,.032,pinkY,[.42,0,.31,1]);
  g.visible=false; return {g,list,screen};
}
function makeStreaks(){ // yarn threads that shoot past at speed
  const n=90, geo=ws(new ge([I(0,0,-.5),I(0,0,0),I(0,0,.5)]),1,8,5), mat=Ln({twist:true,twistFreq:.2,glow:.55}), m=new br(geo,mat,n), r=ye(88), o=Array.from({length:n},()=>[r()*6.28,1.1+r()*4.4,r()*26,1.6+r()*3,r()]), M=new Kt, q=new Qt, p=I(), sc=I(); [16773364,16763296,16740238,7198170].forEach((c,i)=>{ for(let j=i;j<n;j+=4) m.setColorAt(j,ut(c)); }); m.frustumCulled=false; m.visible=false;
  return {m,update(cam,dir,t,w){ m.visible=w>.02; if(!m.visible) return; q.setFromUnitVectors(I(0,0,1),dir); o.forEach(([a,rad,z,l,k],j)=>{ const zz=((z-t*(17+9*k))%26+26)%26-7; p.set(Math.cos(a)*rad,Math.sin(a)*rad*.7,zz).applyQuaternion(q).add(cam.position); sc.set(.008+.006*k,.008+.006*k,l*w); M.compose(p,q,p.y<.4?sc.setScalar(0):sc); m.setMatrixAt(j,M); }); m.instanceMatrix.needsUpdate=true; }};
}
function makePower(star){ // light rays and shock rings behind the star
  const u={uP:{value:0},uT:{value:0},uA:{value:0}}, m=new te(new _s(1,1),new He({uniforms:u,transparent:true,depthWrite:false,blending:2,vertexShader:"varying vec2 p; void main(){ p=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",fragmentShader:`varying vec2 p; uniform float uP,uT,uA;
    void main(){ float r=length(p), a=atan(p.y,p.x)+1.5707963; float ray=pow(.5+.5*cos(a*7.+sin(uT*.5)*.35),7.)+.5*pow(.5+.5*cos(a*21.-uT*.7),16.); float fall=exp(-r*3.1)*(1.-smoothstep(.75,1.,r));
      float x=0.; for(int i=0;i<3;i++){ float k=uA*.34-float(i)*.16; if(k>0.) x+=exp(-pow((r-k)*34.,2.))*(1.-smoothstep(.35,1.,k)); }
      vec3 c=vec3(1.,.62,.2)*ray*fall*2.4+vec3(1.,.3,.45)*exp(-r*5.)*1.2+vec3(1.,.8,.5)*x*.8; gl_FragColor=vec4(c*uP*(1.-smoothstep(.9,1.,r)),1.); }`}));
  m.position.copy(fn).multiplyScalar(158); m.scale.setScalar(210); m.lookAt(0,0,0); m.frustumCulled=false; star.parent.add(m);
  let on=0, t0=0; return {update(want,T,dt){ if(want&&on<.01) t0=T; on+=((want?1:0)-on)*(1-Math.exp(-dt*(want?2.2:3))); u.uP.value=on*(1+.12*Math.sin(T*3.1)); u.uT.value=T; u.uA.value=T-t0; m.visible=on>.01; StarGlow.value=.1+on*(.75+.15*Math.sin(T*3.1)); return on; },force(){ on=1; }};
}

/* ---- the island (compact) ---- */
var lg={value:1};
function kr(i,t={}){let e=new le,n=new te(new fi(i,40,30),cg(0,t.iris??13146682,lg));if(n.castShadow=!0,e.add(n),t.ring!==!1){let s=[];for(let a=0;a<=28;a++){let c=a/28*Math.PI*2;s.push(I(Math.cos(c)*i*.97,Math.sin(c)*i*.97,-i*.08))}let r=Ln({twist:!0,sheen:13421772});r.color.set(t.ringColor??6965818);let o=new te(ws(new ge(s,!0),i*.2,70,6,!1),r);o.castShadow=!0,o.receiveShadow=!0,e.add(o)}return e.userData.ball=n,e}
var Vr=I(0,1,0),Te=(i,t,e)=>i.clone().lerp(t,Et(e)),Ba=()=>new Qt,ka=i=>Ba().setFromEuler(new vn(i()*6.28,i()*6.28,i()*6.28)),Ts=(i,t=1.5)=>(i.finalize(),i.setProgress(1),i.group.traverse(e=>{if(!e.geometry)return;let n=e.isInstancedMesh?(e.computeBoundingSphere(),e.boundingSphere):(e.geometry.computeBoundingSphere(),e.geometry.boundingSphere);n.radius+=t,e.frustumCulled=!0}),i.group);
function hg(){let i=new ee("sand",{sheen:16763296,sheenAmt:.4}),t=ut(15318410),e=ut(14130292),n=ut(16177581),s=ut(9394776),r=ut(5209914),o=ut(8365380);i.addSurface({fn:(l,h)=>{let f=l*Math.PI*2,p=h*9,m=Math.cos(f)*p,_=Math.sin(f)*p;return I(m,en(m,_),_)},up:()=>Vr,stitchW:.15,stitchH:.15,nu:90,nv:46,fuzz:1,inset:.03,color:(l,h,f)=>{let p=Math.sin(f.x*2.1+Math.sin(f.z*1.4)*1.6)*.5+.5,m=Te(Te(t,e,p*.7),n,Bt(.6,1,Math.sin(f.x*5.1)*Math.sin(f.z*4.3))),_=Bt(3.9,2.6,Math.hypot(f.x+.7,f.z+.9)+.45*Math.sin(Math.atan2(f.z,f.x)*5));return m=Te(m,Te(r,o,p),_),Te(m,s,Bt(.26,.04,f.y)*.75)}});let a=ye(12),c=[ut(8088198),ut(6183544),ut(9730188)];for(let[l,h,f]of[[-5.6,2.6,1],[-6.2,1.9,.7],[-5.1,3.3,.55],[5.9,-2.6,1.1],[6.5,-1.9,.6],[1.6,-5.9,.8],[-3.6,-4.8,.7],[3,3.9,.42],[-2.6,4.6,.36]])i.addBlob("pom",I(l,en(l,h)+f*.18,h),ka(a),I(f*1.3,f*.95,f*1.1),c[Math.floor(a()*3)],{fuzz:3});for(let l=0;l<46;l++){let h=a()*6.28,f=4.2+a()*2.6,p=Math.cos(h)*f,m=Math.sin(h)*f,_=.05+a()*.1;i.addBlob(a()<.3?"knot":"pom",I(p,en(p,m)+_*.3,m),ka(a),I(_,_*.7,_),Te(ut(16770256),ut(16751258),a()),{})}return Ts(i,0)}
var Ha=[{x:-1.9,z:-1.6,h:6.6,lean:[1.5,.2],s:1.12},{x:-.3,z:-2.6,h:5.4,lean:[2,-.5],s:1},{x:-3.3,z:-.2,h:5,lean:[-.5,.8],s:.95},{x:1.7,z:-1.2,h:4.4,lean:[1.9,.5],s:.92},{x:-2.6,z:-3,h:7.2,lean:[.6,-.5],s:1.05}];
function ug(i,t){let e=ye(t),n=en(i.x,i.z)-.15,s=new ge([I(0,0,0),I(i.lean[0]*.12,i.h*.33,i.lean[1]*.12),I(i.lean[0]*.45,i.h*.68,i.lean[1]*.45),I(i.lean[0],i.h,i.lean[1])]),r=new ee("palm",{mat:TrunkMat,matCord:LeafMat,wind:"palm",sheen:15259808,sheenAmt:.4}),o=Xe([[0,.3],[.08,.2],[.5,.145],[.94,.12],[1,.16]]),a=Un(s,u=>o(u)*i.s*(1+.09*Math.sin(u*i.h*13))),c=ut(10117704),l=ut(13145706),h=ut(7159612);r.addSurface({fn:a.fn,inside:a.inside,stitchW:.085,stitchH:.085,nu:18,nv:60,fuzz:1,sway:(u,y)=>y*y,color:(u,y)=>Te(Te(c,l,.5+.5*Math.sin(y*i.h*13)),h,.25+.25*Math.sin(u*12+y*30))});let f=I(i.lean[0],i.h,i.lean[1]);for(let u=0;u<5;u++){let y=u*1.35+.3;r.addBlob("pom",f.clone().add(I(Math.cos(y)*.23,-.16,Math.sin(y)*.23)),ka(e),I(.27,.3,.27),Te(ut(8014380),ut(5143092),e()*.7),{fuzz:4,sway:1})}let p=ut(2058826),m=ut(5218378),_=ut(11979086),g=13;for(let u=0;u<g;u++){let y=u/g*Math.PI*2+e()*.3,x=.25+u%3*.36+e()*.15,b=(2.35+e()*.5)*i.s,v=I(Math.cos(y),0,Math.sin(y)),S=I(-v.z,0,v.x),w=E=>f.clone().addScaledVector(v,b*E*(1-.16*E)).add(I(0,b*(x*E-(.62+x*.55)*E*E),0)),A=E=>.1*E+.62*E*E;r.addCord([w(0),w(.25),w(.5),w(.75),w(1)],E=>.045*i.s*(1-E*.75),E=>Te(_,m,E),{segments:16,radial:5,flex:A,sway:()=>1});let M=Te(p,m,e()*.9);for(let E=1;E<=19;E++)for(let D of[-1,1]){let z=.06+E/19*.93,X=w(z),P=w(Math.min(1,z+.02)).sub(w(z-.02)).normalize(),F=(.3+.62*Math.sin(Math.PI*Math.min(1,z*.86+.1)))*i.s,V=.036*i.s,Y=X.clone().addScaledVector(S,D*F*.5).addScaledVector(P,F*.22).add(I(0,.05*F,0)),W=X.clone().addScaledVector(S,D*F*.86).addScaledVector(P,F*.5).add(I(0,-.34*F,0)),J=A(z);r.addCord([X,Y,W],j=>V*(.7+1*j)*(1.12-j)+.006,j=>Te(M,_,j*.42+(E%4===0?.14:0)),{segments:5,radial:4,flex:j=>J+.16*j,sway:()=>1})}}let d=Ts(r,2.5);return d.position.set(i.x,n,i.z),d.userData.top=f.clone().add(d.position),d}
function fg(i,t,e,n,s,r,o,a){let c=I().crossVectors(e,Math.abs(e.y)>.9?I(1,0,0):Vr).normalize(),l=I().crossVectors(e,c).normalize(),h={hib:[[16723797,16765088],[16734762,16769162],[16732064,16773312],[12987088,16761064]],plu:[[16774378,16761402],[16766694,16751162]],dai:[[16756782,8006218],[16773364,16756782],[11562239,16765002]]}[s],[f,p]=h[Math.floor(r()*h.length)].map(y=>ut(y)),m=s==="dai"?12:5,_=s==="dai"?.3:s==="plu"?.66:.86,g=s==="hib"?.42:.24,d=()=>o,u=()=>1;for(let y=0;y<m;y++){let x=y/m*Math.PI*2+.2,b=c.clone().multiplyScalar(Math.cos(x)).addScaledVector(l,Math.sin(x)),v=I().crossVectors(e,b);Jn(i,(w,A)=>{let M=n*_*Math.sin(Math.PI*Math.pow(Et(A*.93+.05),.75))*.5,E=(w-.5)*2,D=s==="hib"?.07*n*Math.sin(E*7+y)*A*A:0;return t.clone().addScaledVector(b,A*n*(1-.12*A*E*E)).addScaledVector(v,E*M).addScaledVector(e,n*(g*A-.45*A*A*A+.13*E*E*A)+D+.05*n*(y%2))},{n:(w,A)=>e,stitchW:a,stitchH:a,nu:7,nv:8,lift:a*.16,fuzz:1,flex:d,sway:u,color:(w,A)=>Te(s==="hib"?Te(f,ut(5899826),.8):p,f,Bt(.08,s==="dai"?.25:.42,A)).multiplyScalar((.8+.26*A)*(Math.abs(w-.5)<.09?.82:1))})}if(s==="hib"){let y=t.clone().addScaledVector(e,n*.95).addScaledVector(l,n*.16);i.addCord([t,t.clone().addScaledVector(e,n*.5),y],n*.045,p,{segments:8,radial:5,flex:d,sway:u});for(let x=0;x<9;x++){let b=t.clone().lerp(y,.55+x*.05).addScaledVector(c,Math.cos(x*2.4)*n*.08).addScaledVector(l,Math.sin(x*2.4)*n*.08);i.addBlob("knot",b,Ba(),I(n*.09,n*.09,n*.09),ut(16765498),{flex:o,sway:1})}}else i.addBlob("pom",t.clone().addScaledVector(e,n*.05),Ba(),I(n,n*.6,n).multiplyScalar(s==="dai"?.5:.22),p,{flex:o,sway:1,fuzz:4})}
function dg(i,t,e,n,s){let r=I().crossVectors(e,Vr).normalize(),o=Te(ut(2058826),ut(6269002),s());Jn(i,(c,l)=>{let h=(c-.5)*2;return t.clone().addScaledVector(e,n*l).add(I(0,n*(.75*l-.7*l*l)+.06*h*h,0)).addScaledVector(r,h*n*.19*Math.sin(Math.PI*Math.pow(Et(l*.95+.03),.7)))},{n:()=>Vr,stitchW:.055,stitchH:.055,nu:6,nv:10,lift:.008,fuzz:1,flex:(c,l)=>l*l*.12,sway:()=>1,color:(c,l)=>Te(o,ut(12374122),Math.abs(c-.5)<.1?.5:.1*l)})}
function ph(i,t,e,n,s,r,o,a,c){let l=I(t,en(t,e)-.02,e),h=I((o()-.3)*.3,0,(o()-.3)*.25).multiplyScalar(n),f=l.clone().add(I(0,n,0)).add(h),p=.2*n;i.addCord([l,l.clone().add(I(0,n*.5,0)).addScaledVector(h,.25),f],.017+s*.03,m=>Te(ut(3107388),ut(7645256),m),{segments:10,radial:5,flex:m=>p*m*m,sway:()=>1}),fg(i,f,c.clone().add(I((o()-.5)*.7,(o()-.5)*.4,(o()-.5)*.5)).normalize(),s,r,o,p,a);for(let m=0;m<3;m++){let _=o()*6.28;dg(i,l.clone().add(I(0,.02,0)),I(Math.cos(_),0,Math.sin(_)),.3+n*.35,o)}return f}
var Hr={x:1.3,z:3.35};
function pg(){let i=ye(321),t=[],e=new ee("hero flowers",{wind:"grass",sheen:16765152,sheenAmt:.5}),n=I(.1,.55,.9).normalize(),s=[[0,0,.72,.3,"hib"],[-.62,-.1,.52,.24,"plu"],[.62,-.28,.9,.29,"hib"],[-.3,-.62,.98,.24,"dai"],[.36,.28,.4,.2,"plu"],[-1.05,-.45,.8,.28,"hib"],[1.1,0,.55,.22,"dai"],[.95,-.75,1.05,.26,"plu"]].map(([o,a,c,l,h])=>ph(e,Hr.x+o,Hr.z+a,c,l,h,i,.043,n));t.push(Ts(e));for(let o=0;o<3;o++){let a=new ee("flowers",{wind:"grass",sheen:16765152,sheenAmt:.5});for(let c=0;c<15;c++){let l=(o+i())*2.09+.5,h=2.4+i()*2.7,f=Math.cos(l)*h-.3,p=Math.sin(l)*h;Math.hypot(f-Hr.x,p-Hr.z)<1.5||en(f,p)<.35||ph(a,f,p,.35+i()*.65,.2+i()*.12,["hib","plu","dai"][Math.floor(i()*3)],i,.062,I(Math.cos(l)*.5,.8,Math.sin(l)*.5+.35).normalize())}t.push(Ts(a))}let r=new ee("grass",{wind:"grass",sheen:14215328,sheenAmt:.4});for(let o=0;o<420;o++){let a=i()*6.28,c=Math.sqrt(i())*4,l=Math.cos(a)*c-.7,h=Math.sin(a)*c-.7,f=en(l,h),p=Te(ut(3111496),ut(11978322),i());for(let m=0;m<4;m++){let _=.22+i()*.4,g=(i()-.5)*.35,d=(i()-.5)*.35,u=I(l+g*.4,f-.02,h+d*.4);r.addCord([u,u.clone().add(I(g*.3,_*.6,d*.3)),u.clone().add(I(g,_,d))],y=>.019*(1-y*.8),p,{segments:4,radial:4,flex:y=>.3*_*y*y,sway:()=>1})}}return t.push(Ts(r)),{groups:t,heads:s}}
function mh(i){let t=Ha.map((n,s)=>ug(n,500+s*7)),e=pg();return i.add(hg(),...t,...e.groups),{palms:t,heads:e.heads}}
var mg=I(1,0,0),Sh=I(0,1,0),pn=Te,Gr=i=>new ge(i.map(t=>I(...t))),gh=Ts,Ae={pink:ut(16740238),coral:ut(16730714),pale:ut(16757688),black:ut(1840160),bill:ut(16767439),leg:ut(16734840),white:ut(16769758)},xh=5.6;
function Va(i,t=!0){let e=ye(i),n=new le,s=new le;n.add(s);let r=e()*6.28,o=e(),a=pn(Ae.pink,Ae.coral,o*.6),c=.047,l=new ee("flamingo",{sheen:16761032,sheenAmt:.7}),h=Un(Gr([[.42,.03,0],[.2,0,0],[-.2,-.01,0],[-.62,.05,0]]),Xe([[0,.05],[.12,.15],[.38,.205],[.66,.16],[.9,.07],[1,.02]]),{sy:1,sz:.86});l.addSurface({fn:h.fn,inside:h.inside,stitchW:c,stitchH:c,nu:26,nv:26,fuzz:2,color:(v,S)=>pn(pn(a,Ae.pale,Bt(.2,-.9,Math.cos(v*6.283))*.7),Ae.coral,Bt(.75,1,S)*.6)});let p=Un(Gr(t?[[.34,.05,0],[.62,.1,0],[.9,.07,0],[1.18,.1,0],[1.4,.15,0]]:[[.34,.06,0],[.56,.2,0],[.55,.45,0],[.36,.66,0],[.36,.92,0],[.52,1.04,0],[.62,1,0]]),Xe([[0,.105],[.18,.066],[.8,.046],[1,.055]]));l.addSurface({fn:p.fn,inside:p.inside,stitchW:.04,stitchH:.042,nu:14,nv:40,fuzz:2,color:(v,S)=>pn(a,Ae.coral,S*.5)});let m=t?I(1.45,.155,0):I(.64,.99,0),_=t?0:-.62,g=(v,S)=>[m.x+v*Math.cos(_)-S*Math.sin(_),m.y+v*Math.sin(_)+S*Math.cos(_),0],d=Un(Gr([g(-.09,0),g(-.02,.012),g(.05,.004),g(.1,-.01)]),Xe([[0,.03],[.35,.082],[.7,.07],[1,.045]]),{sz:.84});l.addSurface({fn:d.fn,inside:d.inside,stitchW:.034,stitchH:.034,nu:16,nv:14,fuzz:2,color:()=>a});let u=Un(Gr([g(.09,-.01),g(.17,-.015),g(.24,-.07),g(.26,-.16)]),Xe([[0,.046],[.4,.043],[.75,.03],[1,.008]]),{sz:.75});l.addSurface({fn:u.fn,inside:u.inside,stitchW:.026,stitchH:.026,nu:12,nv:14,fuzz:0,color:(v,S)=>S>.6?Ae.black:pn(Ae.bill,Ae.pale,S)});for(let v of[-1,1])if(t){l.addCord([I(-.4,-.06,.05*v),I(-.85,-.03,.05*v),I(-1.32,.01,.045*v),I(-1.52,.02,.05*v)],S=>.022+.014*Math.exp(-((S-.42)**2)/.002),Ae.leg,{segments:26,radial:6});for(let S of[-.35,0,.35])l.addCord([I(-1.5,.02,.05*v),I(-1.66,0,.05*v+S*.16)],.013,Ae.coral,{segments:5,radial:5})}else{let S=v<0,w=S?I(-.06,-.58,.05*v):I(.16,-.42,.06*v),A=S?I(0,-1.15,.05*v):I(-.2,-.56,.06*v);l.addCord([I(-.02,-.14,.05*v),w,A],M=>.022+.014*Math.exp(-((M-.5)**2)/.002),Ae.leg,{segments:24,radial:6});for(let M of[-.5,0,.5])l.addCord([A,A.clone().add(I(.15,-.02,M*.16))],.014,Ae.coral,{segments:5,radial:5})}for(let v=-2;v<=2;v++)l.addCord([I(-.52,.06,v*.02),I(-.72,.09+v%2*.02,v*.045)],S=>.035*(1-S*.7),pn(a,Ae.coral,.5),{segments:6,radial:5});s.add(gh(l,.1));let y=[];for(let v of[-1,1]){let S=kr(.021,{iris:16765498,ringColor:16751270}),w=g(.035,.022);S.position.set(w[0],w[1],v*.057),S.rotation.y=v>0?.25:Math.PI-.25,s.add(S),y.push(S)}let x=[];for(let v of[-1,1]){let S=new le;s.add(S);let A=t?eh({origin:[0,0,.1*v],dir:[0,0,v],len:1.5,k:1.35,speed:xh,phase:-r}):void 0,M=new ee("wing",{sheen:16756920,sheenAmt:.7,bend:A});if(t){let D=P=>.2+.14*Math.sin(P*3.1)-.42*P*P,z=P=>Dt(.46,.16,Math.pow(P,1.4)),X=(P,F)=>I(D(F)-z(F)*P,.05*Math.sin(Math.PI*Math.min(1,P*1.2))*(1-F*.6),v*(.02+1.42*F));Jn(M,X,{n:()=>Sh,stitchW:.056,stitchH:.056,nu:10,nv:22,lift:.011,fuzz:1,color:(P,F)=>pn(pn(Ae.coral,a,Bt(.1,.5,P)),Ae.pale,Bt(.35,.75,P)*.55)});for(let P=0;P<19;P++){let F=.06+P/18*.94,V=X(.86,F),Y=Bt(.45,1,F),W=.26+.24*Y,J=I(-Math.cos(Y*1.05),0,v*Math.sin(Y*1.05));M.addCord([V,V.clone().addScaledVector(J,W*.5),V.clone().addScaledVector(J,W).add(I(0,-.015,0))],j=>.034*(.75+.6*j)*(1.06-j*j*.7),j=>pn(j<.12?a:Ae.black,ut(4858176),j*.5),{segments:8,radial:5})}S.position.set(.06,.1,.09*v)}else Jn(M,(D,z)=>I(.26-.86*z,.16-.27*D*(1-.5*z)-.02*z,v*(.1+.105*Math.sin(Math.PI*(.18+.64*D))*(1-.75*z*z))),{n:()=>I(0,.2,v),stitchW:c,stitchH:c,nu:10,nv:18,lift:.012,fuzz:2,color:(D,z)=>pn(pn(Ae.coral,a,D),Ae.black,Bt(.8,.9,z))});S.add(gh(M,.8)),x.push({g:S,s:v,bend:A})}let b=I(m.x,m.y,0);return{root:n,rig:s,eyes:y,ph:r,head:()=>s.localToWorld(b.clone().add(I(.04,.02,.05))),flap(v,S){let w=v*xh+r,A=Dt(.1,.62,S);for(let M of x)M.g.rotation.x=-M.s*(A*Math.sin(w)+.12),M.g.rotation.y=M.s*.1*Math.cos(w)*S,M.bend.uBA.value.set(0,-Dt(.03,.34,S),0),M.bend.uBS.value.set(0,.05*(1-S),0);s.position.y=-.055*Math.sin(w-.4)*S,s.rotation.z=.03*Math.cos(w)*S}}}
var gg=.27;
function xg(i){let t=i*gg+2.55;return I(1.8+13.2*Math.cos(t),4.7+1.15*Math.sin(t*2+.6)+.35*Math.sin(t*5),1+10.6*Math.sin(t))}
var _h=[[0,0,0],[.42,1.75,.15],[.45,-1.8,-.1],[.82,3.3,.4],[.9,-3.35,.2],[1.25,4.9,.1],[1.35,-.4,.9]],vh=[[0,0,0],[.5,2,.2],[.55,-2,0],[1,3.9,.3]],yh=new Kt,_g=new Qt;
function Mh(i,t,e,n,s,r){let a=e-n[0],c=t(a),l=t(a-.03),h=t(a+.03),f=h.clone().sub(l).normalize(),p=h.add(l).addScaledVector(c,-2).divideScalar(.03*.03),m=I().crossVectors(f,Sh).normalize(),_=I().crossVectors(m,f).normalize();c.addScaledVector(m,n[1]+.22*Math.sin(s*.6+r*2.1)).addScaledVector(_,n[2]+.2*Math.sin(s*.8+r*1.3)),c.y+=.12*Math.sin(s*1.9+r*1.7)*Math.sin(s*.43+r);let g=Et(p.dot(m)*.17,-.75,.75)+.1*Math.sin(s*1.1+r*2.3);yh.makeBasis(f,_,m),i.root.quaternion.setFromRotationMatrix(yh).multiply(_g.setFromAxisAngle(mg,g)),i.root.position.copy(c);let d=f.y,u=Bt(-.35,.35,Math.sin(s*.52+r*.35)+d*2.5);i.flap(s,Dt(.15,1,u))}
var vg=i=>{let t=-i*.13+1.2;return I(-4+30*Math.cos(t),12+1.5*Math.sin(t*3),-14+20*Math.sin(t))};
function bh(i){let t=_h.map((s,r)=>Flock.bird(r)),e=vh.map((s,r)=>Va(80+r)),n=[[-6.4,3.9,.5],[-7,2.9,-.5]].map(([s,r,o],a)=>{let c=Va(120+a,!1);return c.root.position.set(s,en(s,r)+1.14,r),c.base=o,c});for(let s of[...t,...e,...n])i.add(s.root);return e.forEach(s=>s.root.scale.setScalar(1.25)),t.forEach(s=>s.root.scale.setScalar(1.12)),{lead:t,high:e,wade:n,update(s){t.forEach((r,o)=>Mh(r,xg,s,_h[o],s,o)),e.forEach((r,o)=>Mh(r,vg,s,vh[o],s,o+11)),n.forEach((r,o)=>{r.root.rotation.set(.03*Math.sin(s*1.7+o),r.base+.25*Math.sin(s*.3+o*2),.035*Math.sin(s*.9+o*2)+.03*Math.sin(s*2.6+o))});for(let r of[...t,...e,...n])r.root.updateMatrixWorld(!0)}}}
var Wr=I(1,0,0),ts=I(0,1,0),Xa=I(0,0,1),Rs=Te,qr=i=>new ge(i.map(t=>t.isVector3?t:I(...t))),Nn=(i,t=.2)=>Ts(i,t),As=(i,t)=>Math.sign(i)*Math.pow(Math.abs(i),t),Qi=1.02,yg=I(1.55,Qi+.05,0);
function Mg(){let i=new ee("yacht",{sheen:16771312,sheenAmt:.5}),t=ut(16445674),e=ut(2759258),n=ut(16727934),s=ut(13208150),r=ut(10116156),o=ut(1710136),a=g=>1.32*Math.pow(1-Math.pow(Et(g),3.4),.72)*Dt(.9,1,Bt(0,.3,g))+.02,c=g=>.98+.42*g*g,l=(g,d)=>{let u=Math.PI*g,y=Math.pow(Math.sin(u),.62),x=Dt(c(d),-.55+.35*d*d*d,y);return I(Dt(-3.7,3.25+.75*(1-y),d),x,As(Math.cos(u),.62)*a(d)*(1-.12*y))},h=(g,d,u)=>u.y<.16?e:u.y<.26?t:u.y<.4?n:t;i.addSurface({fn:l,closed:!1,inside:(g,d)=>I(Dt(-3.7,3,d),.5,0),stitchW:.088,stitchH:.088,nu:34,nv:44,fuzz:1,color:h}),i.addSurface({fn:(g,d)=>I(-3.7,.35,0).lerp(l(g,0),d),closed:!1,up:()=>I(-1,0,0),stitchW:.09,stitchH:.09,nu:24,nv:6,fuzz:1,color:h}),i.addSurface({fn:(g,d)=>{let u=a(d)*.97;return I(Dt(-3.7,3.9,d),c(d)-.03,(g*2-1)*u)},closed:!1,up:()=>ts,stitchW:.085,stitchH:.1,nu:14,nv:40,fuzz:1,color:(g,d,u)=>Math.abs((u.z*5.5%1+1)%1-.5)<.12?r:s});let f=(g,d,u)=>qr(Array.from({length:24},(y,x)=>{let b=x/23,v=l(g>0?0:1,b);return I(v.x,v.y+d,v.z*u)}));for(let g of[-1,1]){i.addCord(f(g,.02,1),.055,t,{segments:110,radial:7}),i.addCord(f(g,.5,.95),.021,n,{segments:110,radial:5}),i.addCord(f(g,.27,.97),.013,t,{segments:110,radial:5});for(let d=0;d<=13;d++){let u=d/13.2,y=l(g>0?0:1,u);i.addCord([y,I(y.x,y.y+.52,y.z*.95)],.019,t,{segments:6,radial:5})}}i.addCord(qr([.02,.12,.25,.38,.5].map(g=>l(g,.995).setZ(0))),.06,t,{segments:26,radial:7});let p=(g,d,u,y,x,b,v,S)=>i.addSurface({fn:(w,A)=>{let M=w*Math.PI*2,E=A<.8?1-.08*A:(1-.064)*Math.pow(Math.max(1-Math.pow((A-.8)/.2,2),0),.5),D=A<.8?A/.8*.93:.93+.07*(A-.8)/.2,z=(g+d)/2,X=(d-g)/2,P=As(Math.cos(M),.5);return I(z+X*P*E-(P>0?b*D*P*E:0),y+x*D,As(Math.sin(M),.5)*u*E)},inside:()=>I((g+d)/2,y+x*.4,0),stitchW:S,stitchH:S,nu:48,nv:22,fuzz:1,color:(w,A)=>A>v[0]&&A<v[1]?Math.abs(w*16%1-.5)>.42?t:o:A>.78?Rs(t,n,.12):t});p(-2.7,.35,.98,Qi,1.05,.62,[.36,.68],.082),p(-2.3,-.75,.72,Qi+1.02,.42,.25,[.35,.62],.082);for(let g of[-1,1])i.addCord([I(-2.1,2.3,.62*g),I(-2.45,3,.56*g),I(-2.35,3.22,.3*g),I(-2.3,3.25,0)],.05,t,{segments:20});i.addCord([I(-2.3,3.25,0),I(-2.55,4.1,0)],.018,t,{segments:10,radial:5}),i.addBlob("pom",I(-2.32,3.38,0),new Qt,I(.4,.2,.4),t,{fuzz:5}),i.addSurface({fn:(g,d)=>{let u=g*6.2832;return I(.72+.34*As(Math.cos(u),.4)*Math.sin(Math.PI*Et(d,.02,.98))**.3,Qi+.14-.12*Math.cos(Math.PI*d),.75*As(Math.sin(u),.4)*Math.sin(Math.PI*Et(d,.02,.98))**.3)},inside:()=>I(.72,Qi+.13,0),stitchW:.075,stitchH:.075,nu:30,nv:12,fuzz:1,color:(g,d,u)=>Math.sin(u.z*14)>0?n:t});let m=I(2.2,Qi+.1,.52);i.addSurface({fn:(g,d)=>{let u=g*6.2832,y=.15+.045*d;return m.clone().add(I(Math.cos(u)*y,d*.3,Math.sin(u)*y))},inside:()=>m.clone().add(I(0,.15,0)),stitchW:.045,stitchH:.045,nu:20,nv:6,fuzz:1,color:(g,d)=>d>.85?ut(16765530):ut(13222618)});let _=ye(5);for(let g=0;g<16;g++)i.addBlob("pom",m.clone().add(I((_()-.5)*.25,.28+_()*.05,(_()-.5)*.25)),new Qt,I(.09,.08,.09),Rs(ut(14217471),ut(16777215),_()),{});for(let g of[.4,2.6,4.4]){let d=I(Math.cos(g)*.3,1,Math.sin(g)*.3).normalize(),u=m.clone().addScaledVector(d,.2);wh(i,u,d)}return Nn(i)}
function wh(i,t,e){let n=ut(2054714),s=ut(16762954),r=ut(16773328),o=a=>t.clone().addScaledVector(e,a);i.addCord([o(0),o(.1),o(.2)],a=>.052*(a>.85?.8:1),a=>a>.3&&a<.7?r:n,{segments:12,radial:9}),i.addCord([o(.18),o(.27),o(.36)],a=>Dt(.043,.02,Bt(0,.55,a)),a=>a>.42?s:n,{segments:12,radial:8})}
var ji=.31,Xr=.3;
function Sg(i,t,e){let n=t.clone().sub(i),s=Et(n.length(),.08,ji+Xr-.004);n.normalize();let r=(ji*ji-Xr*Xr+s*s)/(2*s),o=Math.sqrt(Math.max(ji*ji-r*r,0)),a=e.clone().addScaledVector(n,-e.dot(n)).normalize();return{el:i.clone().addScaledVector(n,r).addScaledVector(a,o),end:i.clone().addScaledVector(n,s)}}
var Eh=(i,t,e)=>{i.position.copy(t),i.quaternion.setFromUnitVectors(ts,e.clone().sub(t).normalize())};
function bg(){let i=new le,t=new le,e=new le,n=new le;i.add(t),t.add(e),e.add(n);let s=ut(11735583),r=ut(9047320),o=ut(16315370),a=ut(15249555),c=ut(14722624),l=.04,h=(v,S,w,A,M,E=l)=>{let D=Un(qr(S),w,A);v.addSurface({fn:D.fn,inside:D.inside,stitchW:E,stitchH:E,nu:20,nv:20,fuzz:2,color:M})},f=new ee("legs",{sheen:16777215,sheenAmt:.4});h(f,[[0,.8,0],[0,.9,0],[0,1,0]],Xe([[0,.05],[.3,.165],[1,.17]]),{up:Wr,sz:.72},()=>o);for(let v of[-1,1])h(f,[[v*.1,.92,0],[v*.21,.5,.07],[v*.27,.12,0]],Xe([[0,.12],[.5,.088],[1,.098]]),{},(S,w)=>w>.94?ut(14209736):o),h(f,[[v*.27,.065,-.08],[v*.285,.065,.05],[v*.3,.055,.2]],Xe([[0,.02],[.2,.075],[.75,.075],[1,.02]]),{up:ts},S=>Math.cos(S*6.283)<-.55?r:ut(16777215));i.add(Nn(f));let p=.95;t.position.y=p;let m=new ee("torso",{sheen:16747152,sheenAmt:.5});h(m,[[0,-.05,0],[0,.2,0],[0,.4,0],[0,.53,0]],Xe([[0,.17],[.07,.205],[.4,.2],[.75,.25],[.93,.17],[1,.07]]),{up:Wr,sz:.66},(v,S)=>S<.09?r:s),m.addCord([[-.1,.49,.03],[-.05,.47,.13],[.05,.47,.13],[.1,.49,.03],[.07,.5,-.12],[-.07,.5,-.12],[-.1,.49,.03]].map(v=>I(...v)),.042,s,{segments:40});for(let v of[-1,1])m.addCord([I(v*.04,.45,.165),I(v*.05,.34,.175),I(v*.045,.24,.16)],.009,o,{segments:10,radial:5}),m.addBlob("pom",I(v*.25,.43,0),new Qt,I(.19,.2,.19),s,{fuzz:4});let _=(v,S)=>{let w=Math.cos(.42),A=Math.sin(.42),M=.74;return I((v*w-S*A)*M+.06,(v*A+S*w)*M+.05,.235)};for(let v of[1,-1])Jn(m,(S,w)=>{let A=Dt(.3,-.42,w),M=Dt(0,.44*v,Bt(0,1,w)*.35+w*.65),E=.075+.02*w;return _(A,M+(S-.5)*2*E)},{n:()=>Xa,stitchW:.03,stitchH:.03,nu:6,nv:12,lift:.018,fuzz:1,color:S=>S<.12||S>.88?o:c});m.addCord([_(.2,0),_(.65,0),_(1.02,0)],.02,ut(5911330),{segments:24,radial:6}),m.addCord([_(1,0),_(1.08,0),_(1.2,0)],v=>.02+.02*v,c,{segments:8,radial:6});for(let v of[-.018,0,.018]){let S=_(0,v),w=_(1.05,v);S.z+=.028,w.z+=.024,m.addCord([S,w],.0035,ut(15262960),{segments:6,radial:4})}m.addCord([_(.27,.04),I(.2,.34,.17),I(.13,.52,0),I(-.05,.36,-.18),I(-.2,.1,-.13),_(-.4,-.3)],.017,ut(1775140),{segments:40,radial:5}),e.add(Nn(m)),n.position.set(0,.665,.015);let g=new ee("head",{sheen:16763056,sheenAmt:.5});h(g,[[0,-.17,0],[0,-.05,0],[0,.06,0],[0,.155,0]],Xe([[0,.055],[.12,.075],[.45,.13],[.75,.13],[1,.03]]),{up:Wr,sz:1},()=>a,.032),g.addBlob("pom",I(0,-.02,.135),new Qt,I(.042,.04,.042),Rs(a,s,.18),{fuzz:2}),g.addCord([I(-.055,-.062,.112),I(-.03,-.088,.118),I(.03,-.088,.118),I(.055,-.062,.112)],.009,ut(8002090),{segments:12,radial:5}),g.addCord([I(-.04,-.07,.12),I(0,-.08,.126),I(.04,-.07,.12)],.011,o,{segments:10,radial:5});for(let v of[-1,1])g.addCord([I(v*.018,.062,.13),I(v*.05,.082,.125),I(v*.088,.078,.1)],.011,r,{segments:8,radial:5});n.add(Nn(g));for(let v of[-1,1]){let S=kr(.034,{iris:16752672,ringColor:14195328});S.position.set(v*.048,.03,.106),S.rotation.y=v*.28,n.add(S)}let d=new ee("hair",{wind:"grass",sheen:16751216,sheenAmt:.6}),u=ye(909),y=[ut(10162200),ut(13112861),ut(14694942),ut(7997970)];for(let v=0;v<150;v++){let S=u()*6.283,w=Math.pow(u(),.8)*1.45-.12,A=I(Math.cos(S)*Math.cos(w),Math.sin(w),Math.sin(S)*Math.cos(w));if(A.z>.42&&A.y<.72)continue;let M=I(A.x*.125,A.y*.145+.03,A.z*.125),E=I(A.x,.35*A.y,A.z-(A.z>0?.9:.15)).normalize(),D=.34+u()*.26,z=y[Math.floor(u()*4)];d.addCord([M,M.clone().addScaledVector(E,.075).add(I(0,.035,0)),M.clone().addScaledVector(E,.13).add(I(0,-D*.4,0)),M.clone().addScaledVector(E,.17+u()*.16).add(I((u()-.5)*.14,-D,0))],X=>.021*(1-.6*X),X=>Rs(z,ut(16734762),X*.35),{segments:11,radial:5,flex:X=>.2*X*X,sway:()=>1})}n.add(Nn(d,.5));let x=(v,S,w,A,M)=>{let E=new ee("arm",{sheen:16747152,sheenAmt:.5});if(h(E,[[0,0,0],[0,v/2,0],[0,v,0]],Xe([[0,S],[1,w]]),{up:Wr},(D,z)=>M&&z>.86?r:A,.038),M){E.addBlob("pom",I(0,v+.03,0),new Qt,I(.115,.12,.1),a,{fuzz:4});for(let D=0;D<4;D++)E.addCord([I((D-1.5)*.024,v+.03,.05),I((D-1.5)*.024,v+.075,.045),I((D-1.5)*.024,v+.085,0)],.013,a,{segments:6,radial:5})}return Nn(E)},b=[-1,1].map(v=>{let S=x(ji,.085,.066,s,!1),w=x(Xr-.03,.068,.058,s,!0),A=new le,M=new ee("bottle",{sheen:13696984,sheenAmt:.4});wh(M,I(0,-.13,0),ts),A.add(Nn(M));let E=new ee("cork",{sheen:16769200});E.addBlob("pom",I(0,0,0),new Qt,I(.05,.075,.05),ut(14264426),{fuzz:2});let D=Nn(E);return D.position.y=.26,A.add(D),e.add(S,w,A),{s:v,up:S,lo:w,bt:A,cork:D,sh:I(v*.26,.42,0)}});return{root:i,hips:t,chest:e,head:n,arms:b}}
var PopAt={v:1.5},Kn=9,Ga=1.15,Wa=i=>((i-PopAt.v)%Kn+Kn)%Kn,wg=(i,t)=>{for(let e=t.length-1;e>=0;e--)if(i>=t[e][0]){let n=t[e+1]||[Kn,t[0][1]],s=Bt(t[e][0],n[0],i);return t[e][1].map((r,o)=>Dt(r,n[1][o],s))}return t[0][1]},Tg=[[0,[.24,.62,.3,.25,.35]],[.18,[.38,.8,.18,.5,.35]],[2.2,[.42,.78,.2,.75,.2]],[3.6,[.36,.84,.12,.3,.1]],[4.8,[.46,.7,.2,.55,.3]],[5.7,[.34,.02,.32,.2,.5]],[6.4,[.34,.02,.32,.2,.5]],[7.1,[.2,.36,.36,.2,.4]],[8.7,[.2,.4,.36,.25,.4]]];
function Th(i){Fe.yaw=-(Math.PI-.72);let t=new le;t.rotation.order="YXZ";let e=bg();e.root.position.copy(yg),e.root.rotation.y=Math.PI/2-.25,t.add(Mg(),e.root),i.add(t);let n=new ee("bunting",{wind:"grass",sheen:16777215}),s=I(-2.55,4.05,0),r=I(-3.72,1.55,.9),o=qr([s,s.clone().lerp(r,.5).add(I(0,-.28,0)),r]);n.addCord(o,.012,ut(16777215),{segments:60,radial:4,flex:A=>.12*Math.sin(Math.PI*A),sway:()=>1});for(let A=1;A<10;A++){let M=A/10,E=o.getPointAt(M),D=o.getTangentAt(M),z=[16727934,16761402,9063935,16738874][A%4];n.addSurface({fn:(X,P)=>E.clone().addScaledVector(D,(X-.5)*.24*(1-P)).add(I(0,-.27*P,0)),closed:!1,up:()=>Xa,stitchW:.05,stitchH:.05,nu:4,nv:4,fuzz:1,color:()=>ut(z),flex:(X,P)=>.12*Math.sin(Math.PI*M)+.14*P,sway:()=>1})}t.add(Nn(n,.6));let a=900,c=new ee("foam",{sheen:16777215,glow:.35});for(let A=0;A<a;A++)c.addBlob("pom",I(0,A*1e-4,0),new Qt,I(1,1,1),Rs(ut(16774880),ut(16769704),A*.37%1),{});c.finalize(),c.setProgress(1),i.add(c.group);let l=c.instanced[0].mesh,h=[0,1].map(()=>{let A=new ee("fly cork",{sheen:16769200});return A.addBlob("pom",I(),new Qt,I(.075,.1,.075),ut(14264426),{fuzz:3}),A.finalize(),A.setProgress(1),i.add(A.group),A.group}),f=ye(31),p=Array.from({length:a},()=>[f(),f(),f(),f(),f()]),m=new Kt,_=new Qt,g=I(),d=I(),u=I(),y=I(),x=[I(),I()],b=[I(0,1,0),I(0,1,0)];function v(A){let E=Math.cos(Fe.yaw),D=Math.sin(Fe.yaw),z=(tt,nt)=>Br(Fe.x+E*tt+D*nt,Fe.z-D*tt+E*nt,A),X=z(3,0),P=z(-3,0),F=z(0,1.3),V=z(0,-1.3);t.position.set(Fe.x,(X+P+F+V)/4*.8,Fe.z),t.rotation.set(0,Fe.yaw,0),t.rotateZ(Math.atan2(X-P,6)*.75+.012*Math.sin(A*.8)),t.rotateX(-Math.atan2(F-V,2.6)*.5);let Y=Wa(A),W=A*Math.PI*2*1.05,J=Bt(7.2,7.8,Y),j=Math.sin(W);return e.hips.position.y=.95+.018*Math.abs(Math.sin(W))-.03*J,e.hips.rotation.set(.02,.1*Math.sin(W*.5),.045*j),e.chest.rotation.set(-.1*Bt(0,.3,Y)*(1-Bt(4,5.4,Y))+.3*Bt(5,5.7,Y)*(1-Bt(6.4,7.1,Y)),.08*Math.sin(W*.5+.6),-.035*j),e.head.rotation.set((Y<4?-.16:.05)+.12*Math.sin(W*2+.5)*(Y>.3&&Y<5?1:.4),.25*Math.sin(A*.7),.08*Math.sin(W)),e.arms.forEach((tt,nt)=>{let L=nt?(Y-Ga+Kn)%Kn:Y,U=L>Kn-Ga&&nt?8.7:L,B=wg(U,Tg),et=J*.02*Math.sin(A*41+nt*2),Q=J*.035*Math.sin(A*47+nt),ht=L<3.4?1-L/3.4:0,Mt=I(tt.s*B[0]+et+.05*ht*Math.sin(A*3.2),B[1]+Q+.025*Math.sin(W),B[2]),{el:ct,end:At}=Sg(tt.sh,Mt,I(tt.s*.9,-.7,-.45));Eh(tt.up,tt.sh,ct),Eh(tt.lo,ct,At);let G=I(tt.s*B[3]+.18*ht*Math.sin(A*3.2),1,B[4]).normalize();tt.bt.position.copy(At).addScaledVector(ct.clone().sub(At).normalize(),-.03).addScaledVector(Xa,.035),tt.bt.quaternion.setFromUnitVectors(ts,G),tt.cork.visible=L>6.1}),t.updateMatrixWorld(!0),e.arms.forEach((tt,nt)=>{x[nt].set(0,.25,0).applyMatrix4(tt.bt.matrixWorld),b[nt].set(0,1,0).transformDirection(tt.bt.matrixWorld)}),Y}function S(A){let M=A-Wa(A),E=[M,M+Ga],D=[],z=[],X=Wa(A);for(let P=0;P<2;P++){let F=E[P];F>A&&(F-=Kn),A-F<3.2&&(v(F+.02),D[P]=x[P].clone(),z[P]=b[P].clone()),E[P]=F}v(A),h.forEach((P,F)=>{let V=A-E[F];P.visible=!!D[F]&&V<3.2,P.visible&&(P.position.copy(D[F]).addScaledVector(z[F],7.5*V).add(I(1*V*V*.4,-4.9*V*V,0)),P.rotation.set(V*14,0,V*11))});for(let P=0;P<a;P++){let F=P%2,[V,Y,W,J,j]=p[P],tt=A-E[F],nt=3.3*Math.pow(P/a,1.25),L=.75+J*.75,U=tt-nt;if(U<0||U>L){m.makeScale(0,0,0),l.setMatrixAt(P,m);continue}let B=1-.72*nt/3.3,et=(3.6+2.6*V)*B;u.copy(b[F]).multiplyScalar(et).add(I((Y-.5)*1.5,(W-.5)*1.2,(j-.5)*1.5).multiplyScalar(.35+.65*B)),d.copy(x[F]).addScaledVector(u,U).add(I(.9*U*U,-4.3*U*U,.2*U*U)),u.y-=8.6*U;let Q=u.length();_.setFromUnitVectors(ts,g.copy(u).divideScalar(Q||1));let ht=(.022+.05*j*j)*Bt(0,.08,U+.02)*(1-Bt(L*.6,L,U))*(.75+.5*B);m.compose(d,_,y.set(ht,ht*(1+Q*.22),ht)),l.setMatrixAt(P,m)}l.instanceMatrix.needsUpdate=!0}let w=(A,M,E,D)=>A.localToWorld(I(M,E,D));return{root:t,man:e,update:S,mouth:x,dirs:b,face:()=>w(e.head,0,.02,.12),chestP:()=>w(e.chest,0,.3,0),bow:(A=0,M=0,E=0)=>w(t,A,M,E),manAt:(A,M,E)=>w(e.root,A,M,E)}}
function Ah(i,t){let e=t?260:140,n=ye(61),s=new ee("petals",{sheen:16765152,sheenAmt:.5}),r=[16730744,16757306,16770798,6989898,12999392,16742986].map(_=>ut(_)),o=[];for(let _=0;_<e;_++)s.addBlob("pom",I(0,_*1e-4,0),new Qt,I(1,1,1),r[_%6],{}),o.push([n()*34,n(),n()*22-11,2.6+n()*3.2,n()*6.28,.07+n()*.09,.35+n()*.9]);s.finalize(),s.setProgress(1),i.add(s.group);let a=s.instanced[0].mesh,c=new Kt,l=new Qt,h=new vn,f=I(),p=I(),m=[];for(let _=0;_<9;_++){let g=-13+n()*6,d=1.8+n()*5.5,u=-7+n()*15,y=15+n()*8,x=.35+n()*.3,b=.55+n()*.7,v=[];for(let z=0;z<=70;z++){let X=z/70,P=Et((X-x)/.16),F=P*P*(3-2*P)*Math.PI*2;v.push(I(g+y*X-Math.sin(F)*-b*1*(P>0&&P<1?1:0),d+.5*Math.sin(X*7+_)+b*(1-Math.cos(F)),u+.8*Math.sin(X*4+_*2)+.35*P))}let S=ws(new ge(v),.024,260,5,!0),w=S.attributes.position.count;for(let z of["aOrder","aFlex","aSwayW"])S.setAttribute(z,new ae(new Float32Array(z==="aOrder"?S.userData.s:w),1));S.setAttribute("aS",new ae(new Float32Array(S.userData.s),1)),S.userData={};let A=Ln({twist:!0,twistFreq:3,sheen:16777215,sheenAmt:.6,glow:.25}),M={value:0},E=A.onBeforeCompile;A.color.set([16773364,16763296,14730495][_%3]),A.onBeforeCompile=z=>{E(z),z.uniforms.uHead=M,z.vertexShader=`attribute float aS; uniform float uHead; varying float vK;
`+z.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
vK = (uHead - aS) / 0.34; transformed -= normal * 0.024 * (1.0 - smoothstep(0.0, 0.25, vK) * smoothstep(1.0, 0.55, vK) * smoothstep(4.0, 9.0, distance(position, cameraPosition)));`),z.fragmentShader=`varying float vK;
`+z.fragmentShader.replace("void main() {","void main() { if (vK < 0.0 || vK > 1.0) discard;")},A.customProgramCacheKey=()=>"windthread";let D=new te(S,A);i.add(D),m.push({head:M,o:D,per:5.5+n()*4,off:n()*9,base:I()})}return{update(_){for(let g=0;g<e;g++){let[d,u,y,x,b,v,S]=o[g],w=(d+_*x)%34-15,A=_*S+b,M=Math.sin(A*2.1)*.7+Math.sin(A*3.7+w)*.35;f.set(w+Math.cos(A*2.6)*.5,.9+u*6.4+M*.8+Math.sin(w*.4+b)*.6,y+Math.sin(A*1.7+w*.3)*1.3+w*.12),l.setFromEuler(h.set(_*3.1*S+b,_*4.3*S,_*2.2+b));let E=Bt(-15,-12,w)*Bt(19,15,w)*(SkyLook.cam?Bt(3.2,6,f.distanceTo(SkyLook.cam)):1);c.compose(f,l,p.set(v*E,v*.22*E,v*1.5*E)),a.setMatrixAt(g,c)}a.instanceMatrix.needsUpdate=!0;for(let g of m){let d=(_+g.off)%g.per/g.per;g.head.value=d*1.5-.02,g.o.visible=g.head.value<1.34}}}}
var nn=(i,t,e)=>i.clone().lerp(t,e),Cg=i=>2*Math.atan(12/i)*180/Math.PI,Cs=(i,t,e)=>Math.max(Br(i,t,e)+.38,en(i,t)+.3);
var Pg=I(0,1,0),Ps=Math.PI/180,qa=Math.PI*2,Is=i=>(i=Et(i),i*i*i*(i*(i*6-15)+10)),Ig=(i,t)=>i+qa*Math.round((t-i)/qa);
function Ph({cam:i,birds:t,yacht:e,isle:n,star:s}){let r={yaw:0,pitch:0,vel:I(),focus:12,follow:!1,hover:!1,auto:!1,dist:5.4,oy:0,op:.26,keys:new Set,stick:[0,0],fov:50,wantFov:50},o=I(),a=I(),c=I(),l=new vn(0,0,0,"YXZ"),h=I(),f=I(),p=I(),m=ye(20261221),_=[],g=null,d=0,u=.3,y=(...L)=>L.some(U=>r.keys.has(U)),x=(L,U,B)=>({name:L,group:U,far:45,stand:0,up:null,like:0,slack:1,x:0,y:0,inShot:!1,since:-99,last:-99,blocked:-99,hits:0,depth:1,d:1,ang:0,...B}),b=(L,U,B,et)=>{let Q=()=>L.root.position.clone(),ht=()=>L.head();return x(`${B} ${U}`,B,{at:Q,size:4.2,detail:ht,dsize:.75,...et})},v=[...t.lead.slice(0,6).map((L,U)=>b(L,U,"flock",{like:.35})),...t.high.slice(0,2).map((L,U)=>b(L,U,"high",{size:7,dsize:2.6,like:.05,far:50})),...t.wade.map((L,U)=>b(L,U,"waders",{size:2.9,dsize:.55,stand:4.2,up:1.5,like:.15})),x("rockstar","yacht",{at:()=>e.chestP(),size:2.7,detail:()=>e.face(),dsize:.8,stand:5.2,up:2.7,like:.35}),x("bottle","yacht",{at:()=>e.face(),size:1.9,detail:()=>e.mouth[0].clone(),dsize:.75,stand:5,up:2.5,like:.1}),x("yacht","yacht",{at:()=>e.bow(0,1.5,0),size:8.5,detail:()=>e.chestP(),dsize:2.4,stand:11,up:2.6,slack:3}),...n.palms.map((L,U)=>x("palm "+U,"palms",{at:()=>L.userData.top.clone(),size:6.5,detail:()=>L.userData.top.clone().add(I(.3,-.25,0)),dsize:2.2,stand:9,up:2.2,slack:3.2})),...[0,2,3,5].map(L=>x("flower "+L,"flowers",{at:()=>n.heads[L].clone(),size:1.8,detail:()=>n.heads[L].clone(),dsize:.62,stand:2.5,up:n.heads[L].y+.35,far:24,slack:.5})),x("star","star",{at:()=>s.getWorldPosition(I()),size:475,detail:()=>s.getWorldPosition(I()),dsize:230,far:1200,slack:200,like:.1})],S=[...[...t.lead,...t.high,...t.wade].flatMap(L=>[[()=>L.head(),.28],[()=>L.root.position.clone(),.3]]),[()=>e.face(),.3],[()=>s.getWorldPosition(I()),65],...n.heads.map(L=>[()=>L.clone(),.22])];function w(L,U){let B=Math.tan(i.fov*Ps/2),et=L;for(let[Q,ht]of S){let Mt=Q(),ct=Mt.distanceTo(i.position);if(p.copy(Mt).project(i),p.z>1||ct<.4)continue;Math.hypot((p.x*.5+.5-U[0])*i.aspect,p.y*.5+.5-U[1])<ht/ct/B/2+.016&&L>ct*.92-ht&&ct<et&&(et=ct)}return et}let A={},M={s:null,t:0,len:7,pan:1.5,y0:0,p0:0,l0:0,d0:0,push:3,pushT:2,dive:!0,fill:.5,side:1,orbit:1,creep:.1},E=!0,D={v:0},z={v:0},X={v:0},P={v:0},F=(L,U,B,et,Q,ht)=>{let Mt=Math.max(1,Math.ceil(ht/.02)),ct=ht/Mt;for(let At=0;At<Mt;At++)B.v+=(et*et*(U-L)-2*Q*et*B.v)*ct,L+=B.v*ct;return L},V=(L,U,B)=>2*Math.atan(L/U/2/Math.max(B,.4))/Ps;function Y(L){f.copy(L).sub(o);let U=f.length();return[Math.atan2(-f.x,-f.z),Math.asin(Et(f.y/U,-1,1)),U]}function W(){a.set(-Math.sin(r.yaw)*Math.cos(r.pitch),Math.sin(r.pitch),-Math.cos(r.yaw)*Math.cos(r.pitch));let L=Math.tan(i.fov*Ps/2),U=null;for(let B of v){let et=B.at();B.d=et.distanceTo(o),B.ang=Math.acos(Et(f.copy(et).sub(o).dot(a)/B.d,-1,1)),B.depth=Math.max(.2,Math.cos(B.ang)*B.d);let Q=B.inShot;if(B.inShot=!1,B.ang<1.2&&B.d<B.far){p.copy(et).project(i);let ht=Q?1.05:.9;B.inShot=Math.abs(p.x)<ht&&Math.abs(p.y)<ht&&B.size/B.d/L>.06}B.inShot&&!Q&&(B.since=E?-99:d,!E&&M.s&&B.group!==M.s.group&&(U=B))}return E=!1,U}function J(L){let U=null,B=-99;for(let et of v){if(et===M.s||et.d>et.far||et.d<1.1||et.ang>2||d-et.blocked<6)continue;let Q=Y(et.at())[1];if(Q>1.05||Q<-.9)continue;let ht=.55/(1+et.d/22)+.75*Math.exp(-((et.ang/.75)**2))+et.like+(d-et.since<3?.7:0)+(et===L?.5:0)-1.1*Math.exp(-(d-et.last)/26)-.95*Math.exp(-(d-(A[et.group]??-99))/13)+m()*.3;ht>B&&(B=ht,U=et)}return U}function j(L){let U=M,B=L.ang;U.s=L,U.t=0,L.hits=0,U.y0=r.yaw,U.p0=r.pitch,U.l0=Math.log(r.fov),U.d0=Math.log(r.focus),U.pan=1.35+Math.min(B,2)*1.15+m()*.35,U.dive=m()<.78,U.push=U.pan+1+m()*1.6,U.pushT=1.5+m()*1.4,U.len=U.push+(U.dive?U.pushT+2+m()*1.8:1.6+m()),U.fill=.5+m()*.16,U.side=m()<.5?-1:1,U.orbit=m()<.5?-1:1,U.creep=.05+m()*.1}function tt(L,U,B){let et=W(),Q=M;Q.t+=L;let ht=Q.s;if(!ht||ht.d>ht.far*1.15||ht.d<.9||d-ht.blocked<1?!ht||Q.t>.6:Q.t>Q.len||et&&et.like>.1&&Q.t>Q.pan+1.6&&m()<L*2.2){let pt=J(et);pt?j(pt):Q.t=Math.min(Q.t,Q.len)}let ct=Q.s;if(!ct)return;ct.last=d,A[ct.group]=d;let At=Is(Q.t/Q.pan),G=Q.dive?Is((Q.t-Q.push)/Q.pushT):0,ue=ct.at().lerp(ct.detail(),.25+.75*G),[H,lt,rt]=Y(ue),Rt=Math.tan(r.fov*Ps/2),yt=(1-.8*G)*.17*Math.min(B,1.9)*Rt,C=Q.side;if(ct.group==="flock"||ct.group==="high"){let pt=f.copy(ct.at()).sub(ct.prev||ct.at());c.set(Math.cos(r.yaw),0,-Math.sin(r.yaw));let Ct=pt.dot(c);ct.prev=ct.at(),Math.abs(Ct)>1e-4&&(Q.lead=Dt(Q.lead??0,Ct>0?-1:1,1-Math.exp(-L*1.5))),C=Q.lead??0}let T=Ig(H,Q.y0)+Math.atan(yt*C),q=lt-Math.atan(Rt*.1*(1-G)),ot=Dt(Q.y0,T,At),it=Dt(Q.p0,q,At);r.yaw=F(r.yaw,ot,D,7.5,.72,L),r.pitch=Et(F(r.pitch,it,z,7.5,.76,L),-1.4,1.4);let at=Et(V(ct.size,Q.fill,rt),16,56),St=Et(V(ct.dsize,.52,rt),11,40),mt=Dt(Math.log(at),Math.log(Math.min(St,at)),G)-Q.creep*Et((Q.t-Q.pan)/6),vt=Dt(Q.l0,mt,Is((Q.t-.1*Q.pan)/(Q.pan*1.15)))+.16*Math.sin(Math.PI*Et(Q.t/Q.pan))*Math.min(1,ct.ang+.25*(1-At));r.fov=Math.exp(F(Math.log(r.fov),Math.min(vt,Math.log(62)),P,8,.85,L)),r.wantFov=r.fov;let Pt=Dt(Q.d0,Math.log(Et(rt,.6,150)),Is((Q.t-.18*Q.pan)/(Q.pan*.95)));r.focus=Math.exp(F(Math.log(r.focus),Pt,X,9,.68,L));let It=I(),st=ue.x-o.x,Jt=ue.z-o.z,kt=Math.hypot(st,Jt)||1,Ot=Is(Q.t/2.5);if(ct.stand){let pt=kt-ct.stand,Ct=Et(pt*.3,-1,1.2+Math.min(kt*.07,3.2));It.x+=st/kt*Ct,It.z+=Jt/kt*Ct}It.x+=-Jt/kt*Q.orbit*.42,It.z+=st/kt*Q.orbit*.42;let Tt=ct.up??Et(o.y,1.6,6.5);It.y=Et((Tt-o.y)*.4,-.9,.9);for(let pt of Ha)for(let Ct of[0,.5]){let $t=o.x-pt.x-pt.lean[0]*Ct,re=o.z-pt.z-pt.lean[1]*Ct,Vt=Math.hypot($t,re);if(Vt<1.9){let ft=(1.9-Vt)*2.2/(Vt||1);It.x+=$t*ft,It.z+=re*ft}}if(o.y<5){let pt=e.root.worldToLocal(f.copy(o)),Ct=Math.hypot(pt.x/5.6,pt.z/3);if(Ct<1){let $t=I(pt.x/5.6,0,pt.z/3).normalize().transformDirection(e.root.matrixWorld);It.addScaledVector($t,(1-Ct)*7)}}r.vel.lerp(It.multiplyScalar(.35+.65*Ot),1-Math.exp(-L*1.3))}function nt(L,U){u+=((r.auto?1:.42)-u)*(1-Math.exp(-U*1.2));let B=(Mt,ct)=>Nr(L*Mt+ct),et=u*Ps*Math.pow(i.fov/45,.7),Q=Et(Math.hypot(r.vel.x,r.vel.z)/2.5)*u,ht=L*1.75*qa;i.position.add(f.set(B(.31,3)*.05+B(1.1,8)*.012,B(.27,13)*.045+.012*Math.sin(L*1.5)+.016*Q*Math.abs(Math.sin(ht/2)),B(.29,23)*.05).multiplyScalar(u)),i.rotateY(et*(B(.33,31)*.85+B(1.05,37)*.36+B(3.4,41)*.07)),i.rotateX(et*(B(.29,51)*.7+B(.95,57)*.32+B(3.9,61)*.07+.1*Math.sin(ht)*Q)),i.rotateZ(et*(B(.24,71)*.8+B(.8,77)*.2)-Et(D.v,-1,1)*.022*(r.auto?1:0))}return{st:r,get subject(){return r.auto&&M.s?M.s.name:null},take:M,busy:()=>r.stick[0]!==0||r.stick[1]!==0||[...r.keys].some(L=>!/^Shift/.test(L)),enter(){l.setFromQuaternion(i.quaternion,"YXZ"),r.yaw=l.y,r.pitch=l.x,o.copy(i.position),r.vel.set(0,0,0),r.fov=r.wantFov=i.fov,r.follow=!1,r.auto=!1,M.s=null,E=!0,D.v=z.v=X.v=P.v=0,_.length=0,g=null,r.hover=!1,r.keys.clear(),r.stick=[0,0]},look(L,U){r.follow?(r.oy+=L,r.op=Et(r.op+U,-.9,1.2)):(r.yaw-=L,r.pitch=Et(r.pitch-U,-1.45,1.45))},zoom(L){r.follow?r.dist=Et(r.dist*L,1.6,14):r.wantFov=Et(r.wantFov*L,10,80)},setFollow(L){r.follow=L,L?h.copy(t.lead[0].root.position):(l.setFromQuaternion(i.quaternion,"YXZ"),r.yaw=l.y,r.pitch=Et(l.x,-1.45,1.45),M.s=null,E=!0)},setAuto(L,U){let B=!!U&&!L;B!==r.hover&&(r.hover=B,_.length=0,g=null),L!==r.auto&&(r.auto=L,_.length=0,g=null,L?(M.s=null,E=!0,D.v=z.v=X.v=P.v=0):r.wantFov=Math.max(r.fov,36))},lookAtPoint(){return r.auto&&!r.follow&&M.s?(p.copy(M.s.at().lerp(M.s.detail(),.7)).project(i),[Et(p.x*.5+.5),Et(p.y*.5+.5)]):[.5,.5]},sight(L,U){if(L!==null){if(r.auto){let B=M.s;B&&!r.follow&&M.t>M.pan&&(B.hits=L<B.d-B.slack-B.size*.5-B.d*.08?B.hits+1:Math.max(0,B.hits-1),B.hits>14&&(B.blocked=d,B.hits=0));return}U&&(L=w(L,U)),_.push(L),_.length>5&&_.shift(),g=[..._].sort((B,et)=>B-et)[_.length>>1]}},resight(){_.length=0},update(L,U,B){if(d+=U,r.follow){r.fov+=(r.wantFov-r.fov)*(1-Math.exp(-U*5));let et=t.lead[0],Q=I(1,0,0).applyQuaternion(et.root.quaternion),ht=Math.atan2(-Q.z,Q.x);h.lerp(et.root.position,1-Math.exp(-U*9));let Mt=-ht-.42+r.oy,ct=h.clone().add(I(Math.cos(Mt)*Math.cos(r.op),Math.sin(r.op),Math.sin(Mt)*Math.cos(r.op)).multiplyScalar(r.dist));ct.y=Math.max(ct.y,Cs(ct.x,ct.z,L)),o.lerp(ct,1-Math.exp(-U*5)),i.position.copy(o),i.up.set(0,1,0),i.lookAt(h.clone().addScaledVector(Q,.4));let At=r.hover&&g!==null&&g<60?g:o.distanceTo(et.head());r.focus=1/Dt(1/r.focus,1/At,1-Math.exp(-U*6)),D.v=0}else{if(r.auto)tt(U,L,B);else{r.fov+=(r.wantFov-r.fov)*(1-Math.exp(-U*4.5)),a.set(-Math.sin(r.yaw)*Math.cos(r.pitch),Math.sin(r.pitch),-Math.cos(r.yaw)*Math.cos(r.pitch)),c.crossVectors(a,Pg).normalize();let ht=I().addScaledVector(a,(y("KeyW","ArrowUp")?1:0)-(y("KeyS","ArrowDown")?1:0)-r.stick[1]).addScaledVector(c,(y("KeyD","ArrowRight")?1:0)-(y("KeyA","ArrowLeft")?1:0)+r.stick[0]);ht.y+=(y("KeyE","Space")?1:0)-(y("KeyQ","KeyC")?1:0),ht.lengthSq()>1&&ht.normalize(),r.vel.lerp(ht.multiplyScalar(y("ShiftLeft","ShiftRight")?15:5.5),1-Math.exp(-U*3.2)),g!==null&&(r.focus=1/Dt(1/r.focus,1/Et(g,.5,160),1-Math.exp(-U*5.5)))}o.addScaledVector(r.vel,U);let et=Math.hypot(o.x,o.z);et>70&&(o.x*=70/et,o.z*=70/et),o.y=Math.min(o.y,40);let Q=Cs(o.x,o.z,L)+(r.auto?.35:0);o.y<Q&&(o.y+=(Q-o.y)*(1-Math.exp(-U*(r.auto?5:14)))),i.position.copy(o),i.quaternion.setFromEuler(l.set(r.pitch,r.yaw,0))}return i.aspect=B,i.fov=r.fov,nt(L,U),i.position.y=Math.max(i.position.y,Cs(i.position.x,i.position.z,L)-.1),i.updateProjectionMatrix(),i.updateMatrixWorld(!0),{focus:r.focus,aperture:.66*Et(Math.sqrt(45/r.fov),.9,1.3)}}}}
var Lg="varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",Ya=`
uniform float uNear, uFar, uFocus, uAperture, uMax, uLook;
float viewDist(float d) { return (uNear * uFar) / (uFar - d * (uFar - uNear)); }
// signed circle of confusion in half-res pixels: negative = in front of focus
float coc(float dist) {
  float x = 1.0 - min(uFocus, 34.0) / dist;               // near things melt no more than they would at 34 m
  if (dist > 34.0) x *= 1.0 - smoothstep(34.0, 90.0, uFocus); // focused on the star or the sky: everything far is sharp
  x = sign(x) * max(abs(x) - 0.07, 0.0) / 0.93;           // a generous sharp zone round the subject
  if (x < 0.0) x = -0.55 * (1.0 - exp(x * 1.1));          // foreground melts, never smears
  return clamp(x * uAperture, -1.0, 1.0) * uMax * mix(1.0, mix(0.38, 0.13, uLook), smoothstep(50.0, 140.0, dist));
}
`,es=(i,t,e={})=>new He({vertexShader:Lg,fragmentShader:i,uniforms:t,defines:e,depthTest:!1,depthWrite:!1});
function Za(i,t){let e=new te(new _s(2,2)),n=new In;n.add(e);let s=new Gi(-1,1,1,-1,0,1),r={type:1016,minFilter:1006,magFilter:1006,depthBuffer:!1},o=new we(4,4,{...r,depthBuffer:!0,samples:t>0?4:2});o.depthTexture=new Xi(4,4,1014);let a=new we(4,4,r),c=new we(4,4,r),l=Array.from({length:4},()=>[new we(4,4,r),new we(4,4,r)]),h={uNear:{value:.1},uFar:{value:300},uFocus:{value:6},uAperture:{value:1.2},uMax:{value:14},uLook:{value:0}},f=es(`
    ${Ya}
    uniform sampler2D tColor, tDepth; uniform vec2 uTexel; varying vec2 vUv;
    void main() {
      vec3 c = vec3(0.0); float nearest = 1.0;
      for (int i = 0; i < 4; i++) {
        vec2 o = (vec2(i == 1 || i == 3 ? 1.0 : -1.0, i >= 2 ? 1.0 : -1.0)) * uTexel * 0.5;
        c += min(texture2D(tColor, vUv + o).rgb, vec3(12.0));
        nearest = min(nearest, texture2D(tDepth, vUv + o).x);
      }
      gl_FragColor = vec4(c * 0.25, coc(viewDist(nearest)));
    }`,{...h,tColor:{value:o.texture},tDepth:{value:o.depthTexture},uTexel:{value:new bt}}),p=es(`
    uniform sampler2D tHalf; uniform vec2 uTexel; uniform float uMax; varying vec2 vUv;
    void main() {
      vec4 center = texture2D(tHalf, vUv);
      float cSize = abs(center.a);
      vec3 color = center.rgb; float tot = 1.0; float spread = 0.0;
      float radius = RAD_SCALE;
      float ang = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) * 6.2831853;
      for (int i = 0; i < SAMPLES; i++) {
        if (radius >= uMax) break;
        vec4 s = texture2D(tHalf, vUv + vec2(cos(ang), sin(ang)) * uTexel * radius);
        float size = abs(s.a);
        if (s.a > center.a) size = min(size, cSize * 2.0);
        float m = smoothstep(radius - 0.6, radius + 0.6, size);
        color += mix(color / tot, s.rgb, m);
        spread += m * step(s.a, -0.5) * size;
        tot += 1.0; radius += RAD_SCALE / radius; ang += 2.39996323;
      }
      gl_FragColor = vec4(color / tot, clamp(spread / tot * 3.0, 0.0, uMax));
    }`,{tHalf:{value:a.texture},uTexel:{value:new bt},uMax:h.uMax},{SAMPLES:t>0?110:48,RAD_SCALE:t>0?"0.95":"2.2"}),m=es(`
    uniform sampler2D tIn; uniform vec2 uTexel; uniform float uThresh; varying vec2 vUv;
    void main() {
      vec3 c = vec3(0.0);
      for (int x = -1; x <= 1; x += 2) for (int y = -1; y <= 1; y += 2) c += texture2D(tIn, vUv + vec2(x, y) * uTexel).rgb;
      c *= 0.25;
      if (uThresh > 0.0) { float l = max(c.r, max(c.g, c.b)); c *= max(0.0, l - uThresh) / max(l, 1e-4); c = min(c, vec3(6.0)); }
      gl_FragColor = vec4(c, 1.0);
    }`,{tIn:{value:null},uTexel:{value:new bt},uThresh:{value:0}}),_=es(`
    uniform sampler2D tIn; uniform vec2 uDir; varying vec2 vUv;
    void main() {
      vec3 c = texture2D(tIn, vUv).rgb * 0.227;
      c += (texture2D(tIn, vUv + uDir * 1.385).rgb + texture2D(tIn, vUv - uDir * 1.385).rgb) * 0.316;
      c += (texture2D(tIn, vUv + uDir * 3.231).rgb + texture2D(tIn, vUv - uDir * 3.231).rgb) * 0.070;
      gl_FragColor = vec4(c, 1.0);
    }`,{tIn:{value:null},uDir:{value:new bt}}),g=es(`
    ${Ya}
    uniform sampler2D tColor, tDepth, tDof, tB0, tB1, tB2, tB3;
    uniform float uTime, uFlash, uFade, uFlat; varying vec2 vUv;
    // Khronos PBR neutral: filmic roll-off that keeps the yarn colours true
    vec3 neutral(vec3 c) {
      const float start = 0.6, desat = 0.2;
      float x = min(c.r, min(c.g, c.b));
      float off = x < 0.08 ? x - 6.25 * x * x : 0.04;
      c -= off;
      float peak = max(c.r, max(c.g, c.b));
      if (peak < start) return c;
      float d = 1.0 - start;
      float np = 1.0 - d * d / (peak + d - start);
      c *= np / peak;
      float g = 1.0 - 1.0 / (desat * (peak - np) + 1.0);
      return mix(c, vec3(np), g);
    }
    void main() {
      vec3 sharp = texture2D(tColor, vUv).rgb;
      vec3 col = sharp;
      if (uFlat < 0.5) { float c = abs(coc(viewDist(texture2D(tDepth, vUv).x)));
      vec4 dof = texture2D(tDof, vUv);
      float k = smoothstep(0.35, 2.0, max(c, dof.a));
      col = mix(sharp, dof.rgb, k); }
      vec3 bloom = texture2D(tB0, vUv).rgb + texture2D(tB1, vUv).rgb + texture2D(tB2, vUv).rgb + texture2D(tB3, vUv).rgb;
      col += bloom * mix(0.10, 0.085, uLook);
      col *= 1.16;
      col = neutral(col);
      float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(vec3(l), col, 1.06);
      col = mix(col * vec3(0.94, 1.0, 1.04), col * mix(vec3(1.05, 1.0, 0.94), vec3(1.01, 1.0, 1.0), uLook), smoothstep(0.04, 0.5, l));
      vec2 p = vUv - 0.5;
      col *= 1.0 - dot(p, p) * 0.5;
      col = mix(col, vec3(1.0, 0.94, 1.0), uFlash);
      col = max(col, 0.0);
      col = mix(col * 12.92, pow(col, vec3(1.0 / 2.4)) * 1.055 - 0.055, step(0.0031308, col));
      // midtone grade: lift the blacks, pull the whites in
      col = 0.5 + (col - 0.5) * mix(0.95, 1.0, uLook);
      col = mix(col, col * col * (3.0 - 2.0 * col), mix(0.12, 0.28, uLook));
      float n = fract(sin(dot(vUv * 1000.0 + fract(uTime * 7.31), vec2(12.9898, 78.233))) * 43758.5453);
      col += (n - 0.5) * 0.012;
      gl_FragColor = vec4(col * uFade, 1.0);
    }`,{...h,tColor:{value:o.texture},tDepth:{value:o.depthTexture},tDof:{value:c.texture},tB0:{value:l[0][0].texture},tB1:{value:l[1][0].texture},tB2:{value:l[2][0].texture},tB3:{value:l[3][0].texture},uTime:{value:0},uFlash:{value:0},uFlat:{value:0},uFade:{value:1}}),d=(E,D,z)=>{e.material=E,i.setRenderTarget(D),z&&(i.setViewport(...z),i.setScissor(...z),i.setScissorTest(!0)),i.render(n,s),z&&i.setScissorTest(!1)},u=new we(1,1,{depthBuffer:!1}),y=es(`
    ${Ya}
    uniform sampler2D tDepth; uniform vec2 uAt, uPx;
    void main() {
      // nearest thing in the ring, unless it is only a sliver (a drifting petal, a thread) beside the cursor
      float s[41]; s[0] = viewDist(texture2D(tDepth, uAt).x); float m = s[0];
      for (int i = 1; i < 41; i++) { float r = sqrt((float(i) - 0.5) / 40.0), a = float(i) * 2.39996323; s[i] = viewDist(texture2D(tDepth, uAt + vec2(cos(a), sin(a)) * r * uPx).x); m = min(m, s[i]); }
      float n = 0.0, m2 = 1e5; for (int i = 0; i < 41; i++) { if (s[i] < m * 1.25) n += 1.0; else m2 = min(m2, s[i]); }
      float d = (n < 3.0 && s[0] > m * 1.25) ? m2 : m;
      float v = clamp(log2(d / 0.1) / 14.0, 0.0, 0.9999);
      gl_FragColor = vec4(floor(v * 255.0) / 255.0, fract(v * 255.0), 0.0, 1.0);
    }`,{uNear:h.uNear,uFar:h.uFar,uFocus:h.uFocus,uAperture:h.uAperture,uMax:h.uMax,uLook:h.uLook,tDepth:{value:o.depthTexture},uAt:{value:new bt},uPx:{value:new bt}}),x=i.getContext(),b=new Uint8Array(4),v=null,S=null,w=null,A=4,M=4;return{picture:{color:o.texture,depth:o.depthTexture},distanceAt(E,D){if(S){if(x.clientWaitSync(S,0,0)===x.TIMEOUT_EXPIRED)return null;x.deleteSync(S),S=null,x.bindBuffer(x.PIXEL_PACK_BUFFER,v),x.getBufferSubData(x.PIXEL_PACK_BUFFER,0,b),x.bindBuffer(x.PIXEL_PACK_BUFFER,null),w=.1*Math.pow(2,14*(b[0]+b[1]/255)/255)}else w=null;return y.uniforms.uAt.value.set(E,D),y.uniforms.uPx.value.set(.014*M/A,.014),d(y,u),v=v||x.createBuffer(),x.bindBuffer(x.PIXEL_PACK_BUFFER,v),x.bufferData(x.PIXEL_PACK_BUFFER,4,x.STREAM_READ),x.readPixels(0,0,1,1,x.RGBA,x.UNSIGNED_BYTE,0),x.bindBuffer(x.PIXEL_PACK_BUFFER,null),S=x.fenceSync(x.SYNC_GPU_COMMANDS_COMPLETE,0),x.flush(),i.setRenderTarget(null),w},setSize(E,D){A=E,M=D,o.setSize(E,D);let z=Math.max(2,E>>1),X=Math.max(2,D>>1);a.setSize(z,X),c.setSize(z,X),f.uniforms.uTexel.value.set(1/E,1/D),p.uniforms.uTexel.value.set(1/z,1/X),h.uMax.value=Math.max(5,X*.032),l.forEach(([P,F],V)=>{let Y=Math.max(2,E>>V+2),W=Math.max(2,D>>V+2);P.setSize(Y,W),F.setSize(Y,W)})},render(E,D,z){let X=z.rect||null;h.uNear.value=D.near,h.uFar.value=D.far,h.uFocus.value=z.focus,h.uAperture.value=z.aperture,g.uniforms.uTime.value=z.time,g.uniforms.uFlash.value=z.flash||0,g.uniforms.uFade.value=z.fade??1,h.uLook.value=z.look||0,i.setRenderTarget(o),z.draw(),g.uniforms.uFlat.value=z.flat?1:0,z.flat||(d(f,a),d(p,c));let P=o.texture,F=A,V=M;l.forEach(([Y,W],J)=>{m.uniforms.tIn.value=P,m.uniforms.uTexel.value.set(1/F,1/V),m.uniforms.uThresh.value=J===0?1.15:0,d(m,Y),_.uniforms.tIn.value=Y.texture,_.uniforms.uDir.value.set(1/Y.width,0),d(_,W),_.uniforms.tIn.value=W.texture,_.uniforms.uDir.value.set(0,1/Y.height),d(_,Y),P=Y.texture,F=Y.width,V=Y.height}),i.setRenderTarget(null),d(g,null,X||[0,0,A,M])}}}
/* ============================================================================
   STITCHED LETTERS
   Each letter is a path of strokes. A knitted cord is grown along every stroke,
   stitch by stroke, so letters can knit and unravel with the scroll.
   Points are "x,y" with y 0 at the baseline and 1 at the top.
   "~" = smooth curve, "o" = closed curve, no mark = straight lines, "|" = next stroke
   ========================================================================== */
const GLYPHS={
  A:"0,0 .4,1 .8,0|.15,.34 .65,.34", B:"0,0 0,1|~0,1 .3,1 .5,.92 .56,.76 .5,.6 .3,.53 0,.53|~0,.53 .34,.53 .57,.44 .64,.27 .57,.08 .34,0 0,0",
  C:"~.7,.8 .58,.95 .38,1 .15,.89 .01,.5 .15,.11 .38,0 .58,.05 .7,.2", D:"0,0 0,1|~0,1 .28,1 .56,.86 .68,.5 .56,.14 .28,0 0,0",
  E:".56,1 0,1 0,0 .56,0|0,.51 .46,.51", F:".56,1 0,1 0,0|0,.5 .44,.5", G:"~.7,.82 .58,.96 .38,1 .15,.89 .01,.5 .15,.11 .38,0 .6,.06 .72,.24|.72,.2 .72,.46 .44,.46",
  H:"0,0 0,1|.64,0 .64,1|0,.5 .64,.5", I:"0,0 0,1", J:"~.46,1 .46,.65 .46,.3 .38,.07 .2,0 .05,.08 0,.26", K:"0,0 0,1|.6,1 0,.42|.22,.62 .64,0",
  L:"0,1 0,0 .54,0", M:"0,0 .06,1 .45,.28 .84,1 .9,0", N:"0,0 0,1 .66,0 .66,1", O:"o.4,1 .7,.85 .8,.5 .7,.15 .4,0 .1,.15 0,.5 .1,.85", P:"0,0 0,1|~0,1 .32,1 .54,.91 .62,.73 .54,.54 .32,.45 0,.45",
  Q:"o.4,1 .7,.85 .8,.5 .7,.15 .4,0 .1,.15 0,.5 .1,.85|.5,.26 .82,-.08", R:"0,0 0,1|~0,1 .32,1 .54,.91 .61,.74 .54,.57 .32,.48 0,.48|.3,.48 .64,0",
  S:"~.6,.82 .47,.96 .3,1 .1,.92 .03,.75 .12,.6 .32,.51 .53,.41 .62,.25 .53,.07 .31,0 .12,.04 0,.19", T:"0,1 .7,1|.35,1 .35,0", U:"~0,1 0,.68 0,.34 .1,.08 .33,0 .56,.08 .66,.34 .66,.68 .66,1",
  V:"0,1 .38,0 .76,1", W:"0,1 .24,0 .52,.74 .8,0 1.04,1", X:"0,0 .66,1|0,1 .66,0", Y:"0,1 .36,.48 .72,1|.36,.48 .36,0", Z:"0,1 .62,1 0,0 .64,0",
  0:"o.33,1 .58,.85 .66,.5 .58,.15 .33,0 .08,.15 0,.5 .08,.85", 1:"0,.8 .24,1 .24,0", 2:"~.02,.78 .12,.95 .32,1 .54,.9 .57,.68 .4,.4 .02,.02|0,0 .62,0", 3:"~.02,.86 .2,1 .42,.96 .54,.77 .42,.57 .2,.53|~.2,.53 .46,.49 .6,.28 .46,.05 .22,0 0,.13",
  4:".46,0 .46,1 0,.3 .66,.3", 5:".54,1 .08,1 .04,.55|~.04,.55 .28,.63 .52,.53 .6,.31 .5,.08 .26,0 0,.1", 6:"~.5,.96 .24,.8 .06,.5 .02,.28 .12,.07 .32,0 .54,.08 .61,.29 .52,.5 .3,.56 .1,.44", 7:"0,1 .6,1 .2,0", 8:"o.31,.54 .53,.65 .55,.86 .31,1 .07,.86 .09,.65 .31,.54 .56,.42 .61,.18 .31,0 .01,.18 .06,.42", 9:"~.53,.56 .32,.44 .1,.5 .01,.71 .1,.92 .3,1 .52,.92 .61,.72 .56,.45 .36,.14 .12,.02",
  ".":"0,0 0,.03", ",":".06,.03 0,-.16", "!":"0,1 0,.36|0,0 0,.03", "?":"~0,.8 .1,.95 .3,1 .5,.9 .53,.7 .4,.54 .27,.44 .26,.3|.26,0 .26,.03", "'":".04,1 0,.8", "-":"0,.45 .36,.45", "+":"0,.45 .5,.45|.25,.2 .25,.7", "/":"0,-.05 .44,1.05", ":":"0,.1 0,.13|0,.6 0,.63",
  "&":"~.76,0 .5,.3 .2,.66 .16,.86 .32,1 .48,.88 .42,.68 .14,.46 .02,.24 .14,.03 .38,0 .6,.14 .72,.42",
};
const FRONT=I(0,0,1);
const glyph=ch=>GLYPHS[ch]||GLYPHS["-"];
const strokes=ch=>glyph(ch).split("|").map(s=>{
  const kind=/^[~o]/.test(s)?s[0]:"", p=s.replace(/^[~o]/,"").trim().split(" ").map(q=>{const [x,y]=q.split(",");return I(+x,+y,0)}), closed=kind==="o";
  let pts=p;
  if(!kind&&p.length>2){ pts=[p[0]]; for(let i=1;i<p.length-1;i++) for(const j of [i-1,i,i+1]) pts.push(j===i?p[i].clone().lerp(p[i-1].clone().lerp(p[i+1],.5),.02):p[i].clone().lerp(p[j],.07/p[i].distanceTo(p[j]))); pts.push(p[p.length-1]); }
  const c=new ge(pts,closed,kind?"catmullrom":"centripetal",.5), L=c.getLength();
  return {curve:new ge(c.getSpacedPoints(Math.max(4,Math.round(L*22)))),L,closed};
});
const glyphWidth=ch=>ch===" "?.42:Math.max(...glyph(ch).replace(/[~o]/g,"").split(/[| ]/).filter(Boolean).map(q=>+q.split(",")[0]));
const GAP=.3;
const hex=h=>ut(h);

// one big letter: V stitches round a cord, a darker yarn on its sides, a loose tail in the wind
function knitLetter(ch,front,side,seed,sway,tail,mat){
  const R=.105, y=new ee("letter",{sky:!0,mat,wind:"grass",sheen:16773344,sheenAmt:.35,tighten:46,glow:.3,fuzzOpacity:.5}), rnd=ye(seed);
  let end=null;
  for(const {curve,L,closed} of strokes(ch)){
    const cap=R/Math.max(L,.12), round=v=>closed?1:Math.sqrt(Math.max(.02,1-Math.max(0,1-Math.min(v,1-v)/cap)**2));
    const t=Un(curve,v=>R*round(v)*(1+.035*Math.sin(v*L*21)),{up:FRONT,N:Math.max(10,Math.round(L*34))});
    y.addSurface({fn:t.fn,inside:t.inside,stitchW:.06,stitchH:.056,nu:18,nv:Math.max(8,Math.round(L*22)),fuzz:1,
      color:u=>front.clone().lerp(side,Bt(.6,.18,Math.cos(u*6.2832)))});
    if(!closed) end=curve.getPoint(1);
  }
  if(end&&(tail||rnd()<.28)){ const a=(rnd()-.5)*.3, l=.18+rnd()*.3;
    y.addCord([end,end.clone().add(I(a*.3,-.16,.1)),end.clone().add(I(a+.08,-.16-l*.5,.06)),end.clone().add(I(a-.02,-.16-l,.02))],.02,side,{segments:18,radial:5,flex:v=>sway*v*v,sway:()=>1,at:y.cursor*.8}); }
  y.finalize(); return y;
}
// one small word: a single plied thread per stroke, drawn like handwriting
function sewWord(word,col,back){
  const y=new ee("word",{sky:!0,sheen:16773344,sheenAmt:.3,tighten:8,glow:.8}); let x=0;
  for(const ch of word){ for(const {curve,L} of strokes(ch)){ const c=new ge(curve.points.map(p=>p.clone().add(I(x,0,0)))); const o={segments:Math.max(6,Math.round(L*20)),radial:7}; y.addCord(new ge(c.points.map(p=>p.clone().setZ(-.12))),.17,back,{...o,at:y.cursor}); y.addCord(c,.085,col,o); } x+=glyphWidth(ch)+GAP; }
  y.finalize(); return {y,w:x-GAP};
}
// every way to break words into lines; keeps the one that gives the biggest type
function wrap(ws,space,maxW,maxH,lead,count=0){
  let best=null; const n=ws.length;
  for(let m=0;m<1<<Math.min(n-1,8);m++){ const lines=[[]]; ws.forEach((w,i)=>{ lines[lines.length-1].push(i); if(i<n-1&&m>>i&1) lines.push([]); });
    const lw=lines.map(l=>l.reduce((a,i)=>a+ws[i],0)+space*(l.length-1)), s=Math.min(maxW/Math.max(...lw),maxH/((lines.length-1)*lead+1));
    if((!count||lines.length===count)&&(!best||s>best.s*1.02)) best={s,lines,lw}; }
  return best;
}

/* ============================================================================
   CAMERA STOPS
   k runs 0 to 1 while a chapter is on screen. pos = camera, tgt = where it looks,
   mm = lens (small is wide), near / subject = what the focus slides between.
   text = default place of the words for this view.
   ========================================================================== */
const dev={pos:I(),shown:0};
function makeShots({birds,yacht,isle}){
  const lead=birds.lead[0], star=p=>p.clone().addScaledVector(fn,130), man=(x,y,z)=>yacht.manAt(x,y,z), f0=isle.heads[0];
  const fwd=I(), beside=(b,f,s,u)=>{ fwd.set(1,0,0).applyQuaternion(b.root.quaternion); fwd.y=0; fwd.normalize(); const r=I().crossVectors(fwd,I(0,1,0)); return b.root.position.clone().addScaledVector(fwd,f).addScaledVector(r,s).add(I(0,u,0)); };
  return {
    island:{ text:{x:-.36,y:.4,w:.52,h:.4,d:9}, at:k=>({ pos:nn(I(-8,1.5,26),I(-3.6,3.2,18.5),k), tgt:nn(I(4.8,5,-2),I(4.6,5,-1),k), mm:26, ap:.5, near:I(-6,.3,20), subject:I(0,3,1) }) },
    flock:{ text:{x:0,y:.58,w:.7,h:.2,d:4.2}, at:k=>({ pos:beside(lead,Dt(2.2,.5,k),Dt(-3.9,-3.5,k),Dt(.25,.7,k)), tgt:beside(lead,Dt(.1,.2,k),.3,.72), mm:29, ap:.55, near:()=>birds.lead[2].head(), subject:()=>lead.head() }) },
    bloom:{ text:{x:-.2,y:.42,w:.56,h:.3,d:2.2}, at:k=>({ pos:f0.clone().add(nn(I(-1.15,.1,2.3),I(.5,.3,1.9),k)), tgt:f0.clone().add(nn(I(.05,.3,0),I(-.1,.42,0),k)), mm:30, ap:.55, near:()=>isle.heads[4], subject:f0 }) },
    palms:{ text:{x:-.27,y:.28,w:.56,h:.32,d:2.5,stick:1}, at:k=>({ pos:nn(I(2.2,1.9,3.1),I(1.1,2.9,2.5),k), tgt:nn(I(.9,3.2,-1.5),I(1.9,4.1,-1.4),k), mm:Dt(23,27,k), ap:.45, roll:Dt(-.05,.05,k), near:I(1.2,2.2,1.8), subject:nn(I(2.3,2.2,-1),I(3.2,4.2,-.8),k) }) },
    sea:{ text:{x:-.42,y:.42,w:.44,h:.36,d:6,stick:.97}, at:k=>({ pos:nn(I(-1,1.15,19),I(4.4,1.5,14.4),k), tgt:nn(I(9.6,2.3,4),I(10.4,2.6,5),k), mm:Dt(29,33,k), ap:.6, near:I(3,.3,14.5), subject:()=>yacht.bow(3.9,1.4,0) }) },
    party:{ text:{x:-.42,y:.1,w:.44,h:.42,d:2.2}, at:k=>({ pos:man(Dt(-1.2,.5,k),Dt(1.4,1.6,k),Dt(3.7,3.2,k)), tgt:man(-.62,Dt(1.75,1.68,k),0), mm:30, ap:.6, near:()=>yacht.mouth[0], subject:()=>yacht.face() }) },
    // dolly zoom: the camera pulls back while the lens zooms in, so the flower and title keep their size and the world behind them swells; then it reverses
    dolly:{ text:{x:0,y:.5,w:.8,h:.2,d:1.7,stick:1}, at:k=>{ const g=k<.52?ease(k/.5):1-ease((k-.54)/.46), D=Dt(1.55,7.4,g), a=Dt(-.42,.34,Et(k,-.3,1.25)), F=f0.clone().add(I(0,.3,0)); return { pos:F.clone().add(I(Math.sin(a)*D,.05+.05*D,Math.cos(a)*D)), tgt:F, mm:12*D/1.12, td:D*1.02, ap:Dt(.85,.6,g), near:()=>isle.heads[4], subject:f0,
      rack:[[-1,()=>isle.heads[4]],[.04,f0],[.34,I(-.6,5,-2)],[.5,f0],[.68,()=>isle.heads[2]],[.78,()=>star(F)],[.93,f0]] }; } },
    devices:{ text:{x:-.42,y:.3,w:.44,h:.4,d:5}, at:k=>({ pos:nn(I(-16,2.2,14.5),I(-13.6,2.6,16),k), tgt:nn(I(-2.5,3.1,1),I(-1.5,3.2,1),k), mm:33, ap:.5, near:()=>birds.wade[0].head(), subject:()=>dev.pos }) },
    race:{ text:{x:0,y:.56,w:.6,h:.2,d:4.2}, at:k=>({ pos:beside(lead,Dt(-1.9,.9,k),Dt(-1.9,-2.6,k),Dt(.55,.35,k)), tgt:beside(lead,Dt(1.8,.7,k),Dt(.4,.2,k),Dt(.5,.42,k)), mm:Dt(17,22,k), ap:.4, roll:Dt(.1,-.04,k), near:()=>birds.lead[2].head(), subject:()=>lead.head() }) },
    power:{ text:{x:0,y:-.22,w:.66,h:.32,d:8}, at:k=>{ const p=nn(I(-2.6,2.1,15),I(-5.6,3.6,19),k); return { pos:p, tgt:nn(I(6.6,4.5,0),I(6,4.8,0),k), mm:Dt(25,22,k), ap:.35, near:I(3,.5,9), subject:()=>star(p) }; } },
    // the last pull-back: every step doubles the distance, so it feels even from the beach to deep space
    space:{ text:{x:0,y:.72,w:.5,h:.15,ty:.76,th:.15,d:8,stick:1}, at:k=>{ const v=Uni.view(), e=ease(k/.86); return { pos:Uni.pull(e,v), tgt:nn(I(6,4.8,0),v.tgt,Bt(0,.8,e)), mm:25, ap:Dt(.35,.05,Bt(0,.4,e)), near:I(3,.5,9), subject:I(0,2,0) }; } },
    wade:{ text:{x:.42,y:.24,w:.46,h:.38,d:3.6}, at:k=>{ const b=birds.wade[0].root.position; return { pos:I(b.x+Dt(-.6,.9,k),Dt(1.1,1.45,k),b.z+4.7), tgt:I(b.x+Dt(.7,.9,k),1.6,b.z-.4), mm:31, ap:.6, near:I(b.x,.3,b.z+2.4), subject:()=>birds.wade[0].head() }; } },
    star:{ text:{x:-.42,y:.16,w:.48,h:.46,d:2.9,stick:.94}, at:k=>{ const p=I(8.2+.6*k,2.2+4.6*k,3.6-1.6*k); return { pos:p, tgt:nn(star(p).add(I(-24,-6,-16)),star(p).add(I(-20,-14,-14)),k), mm:32, ap:.3, near:I(3.6,5.3,-.6), subject:()=>star(p) }; } },
    farewell:{ text:{x:-.16,y:.42,w:.62,h:.28,d:10}, at:k=>({ pos:nn(I(8,7,21),I(-5,6,23),k), tgt:nn(I(5.2,5.8,0),I(4.8,6,0),k), mm:25, ap:.5, near:()=>yacht.face(), subject:I(2,3,2) }) },
  };
}

/* ---- scroll position to camera, words, colour of the sky and light ---- */
const HOLD=.66, ease=x=>{x=Et(x);return x*x*x*(x*(x*6-15)+10)}, srgb=h=>I(parseInt(h.slice(1,3),16)/255,parseInt(h.slice(3,5),16)/255,parseInt(h.slice(5,7),16)/255);
function makeStory(scene,world,lights){
  const shots=makeShots(world), make=(c,i,into,own)=>{
    const group=new le; group.visible=false; into.add(group);
    const shot=own||shots[c.shot]||shots.island, [a,b,s]=(c.yarn||["#fff3e2","#ff4f6d"]);
    return {c,i,group,shot,t:{...shot.text,...c.text},cols:[hex(a),hex(b),hex(s||a)],letters:[],words:[],mat:sweep(0,1,2.4,.018),sky:c.sky?c.sky.map(srgb):null,sun:hex((c.sun||["#ffdcc2"])[0]),power:(c.sun||[0,4.3])[1]};
  }, stops=CHAPTERS.map((c,i)=>make(c,i,scene));
  function build(st){
    st.titleWords=st.c.title.toUpperCase().split(/\s+/).map((w,wi,ws)=>{ let x=0; const from=st.letters.length;
      [...w].forEach((ch,j)=>{ const gw=glyphWidth(ch), y=knitLetter(ch,st.cols[0],st.cols[1],st.i*97+wi*31+j*7+1,st.t.d*.018,wi===ws.length-1&&j===w.length-1,st.mat), g=new le; y.group.position.set(-gw/2,-.5,0); g.add(y.group); st.group.add(g); st.letters.push({y,g,x:x+gw/2,wi,push:0,vel:0,px:0,py:0,ph:st.i*2+st.letters.length*.83}); x+=gw+GAP; });
      return {w:x-GAP,from}; });
    st.words=(st.c.line||"").toUpperCase().split(/\s+/).filter(Boolean).map((w,j)=>{ const {y,w:ww}=sewWord(w,st.cols[2],hex("#2a1040")), g=new le; y.group.position.set(-ww/2,0,0); g.add(y.group); st.group.add(g); return {y,g,w:ww,ph:j*.9+st.i}; });
  }
  const cam=new Ue, q=new Qt, eul=new vn, v1=I(), v2=I(), right=I(), up=I(), dir=I(), sunC=new Nt, state={};
  const lens=(mm,a)=>{ const f=Cg(mm); return a<1.25?Math.min(88,f*Dt(1.7,1,Et((a-.45)/.8))):f; };
  const val=p=>typeof p==="function"?p():p;
  function pose(st,k,a){ const s=st.shot.at(k); cam.position.copy(s.pos); cam.up.set(0,1,0); cam.lookAt(s.tgt); return {...s,pos:s.pos.clone(),q:cam.quaternion.clone(),fov:lens(s.mm,a),roll:s.roll||0}; }
  const sortedLayout=(st,a)=>{ // size and place the words for this screen shape
    if(st.la===a) return st.L; st.la=a;
    const tall=Et((1.15-a)/.5), at=st.shot.at(.02), f=lens(at.td?at.mm:st.shot.at(.5).mm,a), H=2*(at.td??st.t.d)*Math.tan(f*Math.PI/360), W=H*a, w=W*Dt(st.t.w,.8,tall), h=H*Dt(st.t.h,st.t.th??.3,tall);
    const big=wrap(st.titleWords.map(o=>o.w),.62,w,h,1.42,tall>.5?0:st.t.lines), S=Math.min(big.s,H*.2), lineH=1.42*S, maxSmall=H*Dt(.041,.028,tall);
    const room=Math.max(w*.98,W*Dt(.4,.8,tall)), ws=st.words.map(o=>o.w); // small sentence: as few lines as fit, evenly filled
    let pick=null; for(let c=1;ws.length&&c<=ws.length&&!(pick&&pick.s>=maxSmall);c++) pick=wrap(ws,.75,room,1e9,1.8,c);
    const total=(big.lines.length-1)*lineH+S, sub=pick?maxSmall*(1.9+1.8*(pick.lines.length-1))+S*.32:0, top=(total+sub)/2;
    big.lines.forEach((l,li)=>{ let x=-big.lw[li]*S/2; for(const wi of l){ st.letters.filter(o=>o.wi===wi).forEach(o=>{ o.bx=x+o.x*S; o.by=top-S*.5-li*lineH; o.s=S; }); x+=(st.titleWords[wi].w+.62)*S; } });
    if(pick) pick.lines.forEach((l,li)=>{ let x=-pick.lw[li]*maxSmall/2; for(const i of l){ const o=st.words[i]; o.bx=x+o.w*maxSmall/2; o.by=top-total-S*.32-maxSmall*(1+1.8*li); o.s=maxSmall; x+=(o.w+.75)*maxSmall; } });
    return st.L={x:Dt(st.t.x,0,tall)*W/2,y:Math.min(Dt(st.t.y,st.t.ty??.5,tall)*H/2,H*.425-top-S*.05),size:S}; // never past the top edge
  };
  function words(st,shown,k,time,dt,a,camera,pointer){ if(st.still&&shown>=1) return;
    st.group.visible=shown>.001; if(!st.group.visible) return;
    const L=sortedLayout(st,a), p=pose(st,Dt(.5,k,st.t.stick??.72),a), td=p.td??st.t.d; // the words travel most of the way with the camera, so they stay framed but slide against the scene
    right.set(1,0,0).applyQuaternion(p.q); up.set(0,1,0).applyQuaternion(p.q); dir.set(0,0,-1).applyQuaternion(p.q);
    st.group.position.copy(p.pos).addScaledVector(dir,td).addScaledVector(right,L.x).addScaledVector(up,L.y);
    st.group.quaternion.copy(p.q).multiply(q.setFromEuler(eul.set(0,st.t.turn??-L.x/st.t.d*.45,0))); st.group.updateMatrixWorld(true);
    const n=st.letters.length;
    st.letters.forEach((o,j)=>{
      const e=Et(shown*1.9-j/n*.9), y=o.y; y.group.visible=e>0; y.reveal.value=e>=1?y.total+1e5:e*(y.total+50);
      let tx=0,ty=0,near=0;
      if(pointer){ v1.set(o.bx,o.by,0); st.group.localToWorld(v1).project(camera); const dx=(v1.x-pointer[0]*2+1)*a, dy=v1.y-pointer[1]*2+1, r=Math.hypot(dx,dy)||1e-3; near=Math.exp(-r*r*14); tx=dx/r*near; ty=dy/r*near; }
      const f=1-Math.exp(-dt*7); o.push+=(near-o.push)*f; o.px+=(tx-o.px)*f; o.py+=(ty-o.py)*f;
      const w=time*.9+o.ph;
      o.g.position.set(o.bx+o.px*.22*o.s,o.by+o.s*(.05*Math.sin(w)+.02*Math.sin(w*2.3))+o.py*.2*o.s,o.s*(.06*Math.sin(w*.7+1)-.35*o.push));
      o.g.rotation.set(.07*Math.sin(w*.8)-o.py*.7,.1*Math.sin(w*.6+2)+o.px*.8,.035*Math.sin(w*.75+1)-o.px*.2); o.g.scale.setScalar(o.s);
    });
    st.words.forEach((o,j)=>{ const e=Et(shown*2.4-.9-j/st.words.length*.5), y=o.y; y.group.visible=e>0; y.reveal.value=e>=1?y.total+1e5:e*(y.total+9);
      o.g.position.set(o.bx,o.by+o.s*.13*Math.sin(time*.8+o.ph),0); o.g.rotation.z=.012*Math.sin(time*.7+o.ph); o.g.scale.setScalar(o.s); });
  }
  const none=[srgb("#ff5a3a"),srgb("#c22a55"),srgb("#452070")];
  // everything that evolves is a function of the scroll position, so it also runs backwards
  const part=(o,s)=>Et(((s-o.i)/HOLD-.1)/.86);
  function evolve(s){ for(const o of stops){ const p=part(o,s), c=o.c;
    if(c.birds&&(Math.abs(s-o.i)<2||o.lastP!==p)) Flock.set(p); if(c.trunks) setSweep(TrunkMat,c.trunks,p); if(c.leaves) setSweep(LeafMat,c.leaves,p); if(c.letters) setSweep(o.mat,c.letters,p); if(c.sea) SeaU.uSeaS.value=rest(Math.min(1.9999,p*2)); if(c.shot==="space"&&p>0) SeaU.uSeaS.value*=1-Bt(.05,.5,p); o.lastP=p; } }
  const at=name=>{ const j=CHAPTERS.findIndex(c=>c.shot===name); return j<0?99:j; };
  return { stops, build, make, words, pose, at, rest:a=>pose(stops[stops.length-1],1,a), near:(name,s,before=.3,after=.8)=>{ const j=at(name); return Bt(j-before,j-before*.3,s)*(1-Bt(j+after,j+after+.15,s)); },
    // the pose of a stop, for things that hang in front of its camera
    frame:(name,s,a)=>{ const o=stops[at(name)]; return o?{...pose(o,Dt(.5,Et((s-o.i)/HOLD,-.3,1.3),.72),a)}:null; },
    // s = chapter number plus the part scrolled through it
    update(camera,s,time,dt,a,{intro=1,idle=0,pointer=null,calm=false,free=false,ev=null,ghost=null,title=1}={}){
      const N=stops.length, i=Math.min(N-1,Math.max(0,Math.floor(s))), u=Math.min(s-i,i===N-1?HOLD:1), st=stops[i], nx=stops[Math.min(N-1,i+1)], w=ease((u-HOLD)/(1-HOLD));
      const kA=u/HOLD, kB=(u-1)/HOLD; // each stop keeps drifting through the hand-over, so the camera never halts
      const ka=Math.min(kA,1.25), kb=Math.max(kB,-.35);
      evolve(ev??s);
      stops.forEach((o,j)=>{ if(ghost&&j===ghost.j) return words(o,ghost.shown,ghost.k,time,dt,a,camera,null); const out=o.c.shot==="space"?(j===i?Bt(.55,.85,ka)*title:0):1, d=out*(j===i?(i===N-1?1:1-Bt(HOLD-.03,HOLD+.13,u)):j===i+1?Bt(1-.15,1.0,u)*.72:0); const inn=j===i&&j>0?Dt(.72,1,Bt(0,.05,u)):1; words(o,Math.min(d*inn,j===0?intro:1),j===i?ka:kb,time,dt,a,camera,free?null:pointer); });
      const A=pose(st,ka,a), sh=calm?0:1;
      const f=(o,p,k)=>{ // focus: something close, then the words, then the subject
        const cd=I(0,0,-1).applyQuaternion(p.q), dist=x=>Math.max(.4,val(x).clone().sub(p.pos).dot(cd)), T=p.td??o.t.d, S=Math.min(dist(p.subject),150), X=dist(p.near);
        if(p.rack){ let r=dist(p.rack[0][1]); for(let n=1;n<p.rack.length;n++) r=1/Dt(1/r,1/Math.min(150,dist(p.rack[n][1])),ease((k-p.rack[n][0])/.11)); return r; }
        let r=1/Dt(1/X,1/T,ease((k+.3)/.38)); r=1/Dt(1/r,1/S,ease((k-.72)/.24));
        return 1/Dt(1/r,1/Dt(T,S,.5+.5*Math.sin(time*.9)),idle*.75); };
      let foc=f(st,A,ka), pos=A.pos, qu=A.q, fov=A.fov, ap=A.ap, roll=A.roll;
      if(w>0&&nx!==st){ const B=pose(nx,kb,a), far=A.pos.distanceTo(B.pos); foc=1/Dt(1/foc,1/f(nx,B,kb),w); pos=A.pos.clone().lerp(B.pos,w); pos.y+=Math.sin(Math.PI*w)*Math.min(3.4,far*.16); qu=A.q.clone().slerp(B.q,w); fov=Dt(A.fov,B.fov,w)+Math.sin(Math.PI*w)*7; ap=Dt(A.ap,B.ap,w); roll=Dt(A.roll,B.roll,w); 
        // swing round the palm grove instead of through it; the side is chosen once per hand-over
        const gx=-.6, gz=-1.8, ex=B.pos.x-A.pos.x, ez=B.pos.z-A.pos.z, len=Math.hypot(ex,ez)||1, t=Et(((gx-A.pos.x)*ex+(gz-A.pos.z)*ez)/len/len), off=((A.pos.x-gx)*-ez+(A.pos.z-gz)*ex)/len;
        if(state.leg!==i){ state.leg=i; state.side=off<0?-1:1; }
        const need=Math.max(0,8.2-off*state.side)*Bt(0,.22,t)*Bt(1,.78,t)*Math.sin(Math.PI*w)/Math.max(.6,Math.sin(Math.PI*t));
        pos.x+=-ez/len*state.side*need; pos.z+=ex/len*state.side*need;
        { const dx=pos.x-gx, dz=pos.z-gz, d=Math.hypot(dx,dz)||1, clear=5.6*Bt(9.6,7.6,pos.y)*Bt(0,.12,w)*Bt(1,.88,w); if(d<clear){ pos.x+=dx/d*(clear-d); pos.z+=dz/d*(clear-d); } }
        cam.position.copy(pos); cam.lookAt(gx,4.2,gz); qu.slerp(cam.quaternion,.75*Et(need/5)*Math.sin(Math.PI*w)); } else state.leg=-1;
      // sky and light
      const c0=st.sky||none, c1=nx.sky||none; Sk.uSkA.value.copy(c0[0]).lerp(c1[0],w); Sk.uSkB.value.copy(c0[1]).lerp(c1[1],w); Sk.uSkC.value.copy(c0[2]).lerp(c1[2],w); Sk.uSkMix.value=Dt(st.sky?1:0,nx.sky?1:0,w);
      lights.sun.color.copy(st.sun).lerp(nx.sun,w); lights.sun.intensity=Dt(st.power,nx.power,w);
      lights.fill.position.copy(lights.fill.target.position).addScaledVector(v1.set(.35,.5,1).applyQuaternion(camera.quaternion),20); // a soft warm light from behind the camera keeps the yarn bright
      state.i=u>.86&&i<N-1?i+1:i; state.w=w; state.u=u; state.at=i;
      if(!free){
        const live=sh*(.55+.65*idle), nz=(r,o)=>Nr(time*r+o);
        camera.position.copy(pos).add(v2.set(nz(.31,3)*.05+nz(1.1,8)*.01,nz(.27,13)*.045,nz(.29,23)*.05).multiplyScalar(live));
        camera.position.y=Math.max(camera.position.y,Cs(camera.position.x,camera.position.z,time)); camera.quaternion.copy(qu);
        const look=pointer&&!calm?[(pointer[0]-.5)*(1-idle),(pointer[1]-.5)*(1-idle)]:[0,0]; state.lx=Dt(state.lx||0,look[0],1-Math.exp(-dt*3)); state.ly=Dt(state.ly||0,look[1],1-Math.exp(-dt*3));
        const deg=Math.PI/180; camera.rotateY(-state.lx*.09+deg*live*(nz(.33,31)*.8+nz(1.05,37)*.25)+idle*sh*deg*3.4*nz(.16,90)); camera.rotateX(state.ly*.06+deg*live*(nz(.29,51)*.6+nz(.95,57)*.22)+idle*sh*deg*1.8*nz(.19,95)); camera.rotateZ(roll+deg*live*nz(.24,71)*.7);
        camera.fov=fov*(1-.05*idle); camera.aspect=a; camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);
        SkyLook.cam=camera.position; SkyLook.az=Math.atan2(-camera.matrixWorld.elements[10],-camera.matrixWorld.elements[8])*180/Math.PI+180;
        state.focus=foc; state.ap=ap*.7;
      }
      return {focus:state.focus,aperture:state.ap}; }, state };
}

export { $n, I, Et, Dt, Bt, ut, Sk, SkyLook, SeaU, StarMat, StarGlow, PopAt, Fe, Cs, Nr, HOLD, ease, fn, MATERIALS, sweep, setSweep, ee, Flock, hh, ah, mh, Th, bh, dh, Ah, rh, oh, Ph, Za, sewWord, makeStory, makeWater, makeDevices, makeStreaks, makePower, dev, eg };
