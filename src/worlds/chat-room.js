// The WVY room as a world the site can fly to, with the WVY mascot at the computer.
import * as THREE from '../../vendor/three-180.module.min.js';
import { makeRover, ballsHit } from '../core/rover.js';
import { Pace } from '../core/pace.js';
import { mascotKit } from './mascot.js';
const createMascot = mascotKit(THREE);
export async function createRoom({ canvas, lite = false, progress = () => {}, mk = () => document.createElement('canvas') }) {
const SKYK = { value: 1 }, SKYC = { value: new THREE.Vector3(0, 1.05, 0) }, SKYR = { value: 5.6 }, OPEN = { value: 1 }, ASP = { value: 1.6 };

/* ------------------------------------------------------------------ helpers */
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const mix = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
let seed = 7;
const rnd = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const hash3 = (x, y, z) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1440662683) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 2147483648 - 1; };
function noise(x, y, z) {                                  // value noise, -1..1
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z);
  let u = x - i, v = y - j, w = z - k;
  u = u * u * u * (u * (u * 6 - 15) + 10); v = v * v * v * (v * (v * 6 - 15) + 10); w = w * w * w * (w * (w * 6 - 15) + 10);
  return mix(mix(mix(hash3(i, j, k), hash3(i + 1, j, k), u), mix(hash3(i, j + 1, k), hash3(i + 1, j + 1, k), u), v),
    mix(mix(hash3(i, j, k + 1), hash3(i + 1, j, k + 1), u), mix(hash3(i, j + 1, k + 1), hash3(i + 1, j + 1, k + 1), u), v), w);
}

/* ------------------------------------------------ signed distance primitives */

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), LIFT = .022, ts = 0, tc = 1, fromBoot = () => [99, 99], LIGHTS = { key: { value: null }, rim: { value: null } }, WIND = V3(0, 0, 0), lscene = new THREE.Scene();
const grad = (f, p, e) => {
  const g = [f(p[0] + e, p[1], p[2]) - f(p[0] - e, p[1], p[2]), f(p[0], p[1] + e, p[2]) - f(p[0], p[1] - e, p[2]), f(p[0], p[1], p[2] + e) - f(p[0], p[1], p[2] - e)];
  const l = Math.hypot(...g) || 1; return [g[0] / l, g[1] / l, g[2] / l, l / (2 * e)];
};

/* ---------------------------------- surface nets with empty-block skipping */
function surfaceNets(f, lo, hi, h) {
  const n = [0, 1, 2].map(a => Math.ceil((hi[a] - lo[a]) / h) + 1), [nx, ny, nz] = n, st = [1, nx, nx * ny];
  const D = new Float32Array(nx * ny * nz), B = 8, near = B * h * .87 * 1.5 + h;
  for (let k = 0; k < nz; k += B) for (let j = 0; j < ny; j += B) for (let i = 0; i < nx; i += B) {
    const c = f(lo[0] + (i + B / 2) * h, lo[1] + (j + B / 2) * h, lo[2] + (k + B / 2) * h), skip = Math.abs(c) > near;
    for (let c2 = k; c2 < Math.min(k + B, nz); c2++) for (let b = j; b < Math.min(j + B, ny); b++) for (let a = i; a < Math.min(i + B, nx); a++)
      D[a + b * st[1] + c2 * st[2]] = skip ? c : f(lo[0] + a * h, lo[1] + b * h, lo[2] + c2 * h);
  }
  const id = new Int32Array(D.length).fill(-1), P = [], Q = [];
  const C = []; for (let c = 0; c < 8; c++) C.push([c & 1, c >> 1 & 1, c >> 2]);
  const E = []; for (let a = 0; a < 8; a++) for (let b = a + 1; b < 8; b++) if ([1, 2, 4].includes(a ^ b)) E.push([a, b]);
  const v = new Float32Array(8);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const o = i + j * st[1] + k * st[2]; let m = 0;
    for (let c = 0; c < 8; c++) { v[c] = D[o + C[c][0] + C[c][1] * st[1] + C[c][2] * st[2]]; if (v[c] < 0) m++; }
    if (!m || m === 8) continue;
    let x = 0, y = 0, z = 0, q = 0;
    for (const [a, b] of E) if (v[a] < 0 !== v[b] < 0) { const t = v[a] / (v[a] - v[b]); x += mix(C[a][0], C[b][0], t); y += mix(C[a][1], C[b][1], t); z += mix(C[a][2], C[b][2], t); q++; }
    id[o] = P.length; P.push([lo[0] + (i + x / q) * h, lo[1] + (j + y / q) * h, lo[2] + (k + z / q) * h]);
  }
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const o = i + j * st[1] + k * st[2], s = D[o] < 0;
    for (let a = 0; a < 3; a++) {
      if (s === D[o + st[a]] < 0) continue;
      const u = st[(a + 1) % 3], w = st[(a + 2) % 3], q = [id[o], id[o - u], id[o - u - w], id[o - w]];
      if (q.some(e => e < 0)) continue;
      Q.push(s ? q : q.reverse());
    }
  }
  return { P, Q };
}

/* ---------------------------------------------------------------- renderer */
let vw = 960, vh = 540, vdp = 1;
const VW = () => vw, VH = () => vh;

const paint = t => { progress(t); return new Promise(r => setTimeout(r, 4)); };
const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.setClearColor(0, 1); let ratio = 1;
const scene = new THREE.Scene();   // he and everything on him
const camera = new THREE.PerspectiveCamera(30, 1, .05, 100);
const resU = { value: new THREE.Vector2(1, 1) }, TIME = { value: 0 };
await paint();

/* light: the star behind on the right is the key, a dim violet fill answers from the front, and the painted sky surrounds it */
const STARD = V3(.472, .454, -.756).normalize(), KEYD = V3(.423, .602, -.677).normalize(), keyPos = V3(0, .95, 0).addScaledVector(KEYD, 5.4), rimPos = V3(-2.4, 2.1, 2.7);
{
  const s = new THREE.Scene();
  s.add(new THREE.Mesh(new THREE.SphereGeometry(30, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 d; void main(){ d=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 d; void main(){ float y=normalize(d).y; vec3 c=mix(vec3(.10,.03,.13),vec3(.50,.05,.07),smoothstep(-.35,.02,y)); c=mix(c,vec3(.36,.05,.34),smoothstep(.05,.35,y)); c=mix(c,vec3(.17,.08,.36),smoothstep(.3,.9,y)); gl_FragColor=vec4(c*1.2,1.); }` })));
  const box = (x, y, z, w, h, r, g, b) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 1, 0); s.add(m); };
  box(KEYD.x * 8, KEYD.y * 8 + 1, KEYD.z * 8, 2.8, 2.8, 15, 13.6, 12); box(-5, 2.5, 3.5, 1.3, 5, 1.7, 1.5, 2.6); box(4.5, 3, 4.5, 1.0, 4, 1.5, .9, 1.7); box(-4.5, 2, -4, 1, 4, 1.8, .6, 1.2);
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(s, .02).texture; scene.environmentIntensity = .40;
}

const key = new THREE.DirectionalLight(0xffeeda, 3.1); key.position.copy(keyPos); key.target.position.set(0, .9, 0);
key.castShadow = true; key.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048); key.shadow.radius = 2.5; key.shadow.intensity = 1; key.shadow.bias = -.0004; key.shadow.normalBias = .010;
Object.assign(key.shadow.camera, { left: -4.4, right: 4.4, top: 4.4, bottom: -4.4, near: -2, far: 14 });
const rim = new THREE.DirectionalLight(0xbfa6ff, 1.25); rim.position.copy(rimPos); rim.target.position.set(0, .9, 0);
scene.add(key, key.target, rim, rim.target);

LIGHTS.key.value = keyPos.clone().sub(V3(0, .95, 0)).normalize(); LIGHTS.rim.value = rimPos.clone().sub(V3(0, .95, 0)).normalize();
function carve(f, lo, hi, h, keep) {                       // formula to polished mesh, normals straight from the formula
  const { P, Q } = surfaceNets(f, lo, hi, h), pos = new Float32Array(P.length * 3), nor = new Float32Array(P.length * 3);
  P.forEach((p, i) => {
    for (let k = 0; k < 2; k++) { const g = grad(f, p, h * .25), d = f(...p) / Math.max(g[3], .4); for (let a = 0; a < 3; a++) p[a] -= g[a] * clamp(d, -h * .6, h * .6); }
    pos.set([p[0], p[1] + LIFT, p[2]], i * 3); nor.set(grad(f, p, h * .45).slice(0, 3), i * 3);
  });
  const idx = []; for (const [a, b, c, d] of Q) { if (keep && !keep(P[a])) continue; const l1 = (P[a][0] - P[c][0]) ** 2 + (P[a][1] - P[c][1]) ** 2 + (P[a][2] - P[c][2]) ** 2, l2 = (P[b][0] - P[d][0]) ** 2 + (P[b][1] - P[d][1]) ** 2 + (P[b][2] - P[d][2]) ** 2; l1 < l2 ? idx.push(a, b, c, a, c, d) : idx.push(a, b, d, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setIndex(idx); return g;
}
const PLY = (key, extraV = '', warpV = '') => o => {
  const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .92, sheen: .6, sheenRoughness: .5, sheenColor: new THREE.Color(...(o.sheen || [.2, .2, .2])), envMapIntensity: .85 });
  m.customProgramCacheKey = () => 'yarn' + key;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, o.u || {});
    if (0) for (const c of ['defaultnormal_vertex', 'project_vertex', 'worldpos_vertex']) s.vertexShader = s.vertexShader.replace(`#include <${c}>`, THREE.ShaderChunk[c].replaceAll('USE_INSTANCING', 'PLACED_ALREADY'));
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aY; attribute vec3 aTint; varying vec3 vY,vTint;\n' + extraV)
      .replace('#include <beginnormal_vertex>', 'vY=aY; vTint=aTint;\n' + (warpV || '#include <beginnormal_vertex>')).replace('#include <begin_vertex>', warpV ? 'vec3 transformed=gP;' : '#include <begin_vertex>');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vY,vTint;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        float ph=vY.y*2.+vY.x*6.2832*TW, st=1.-smoothstep(.5,2.2,fwidth(ph)); float ply=abs(sin(ph*.5)), fil=sin(ph*7.+vY.y*3.)*(1.-smoothstep(.8,2.4,fwidth(ph)*7.));
        diffuseColor.rgb=vTint*mix(1.,.42+.72*ply+.07*fil,st)*vY.z;`.replace('TW', (o.twist || 1.6).toFixed(2)))
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition); float hh=(ply*ST+fil*ST*.09)*st; vec3 r1=cross(dy,normal),r2=cross(normal,dx); float dt=dot(dx,r1);
          normal=normalize(abs(dt)*normal-sign(dt)*(dFdx(hh)*r1+dFdy(hh)*r2)); }`.replaceAll('ST', (o.bump || .0009).toFixed(5)));
  };
  return m;
};
function stitchGeo(SEGS, SIDES) {                          // unit stitch: x across, y along the row direction, z out
  const P = [], N = [], Y = [], I = [];
  for (const s of [-1, 1]) {
    const b = P.length / 3, C = t => V3(s * (.06 + .36 * Math.pow(t, .75)), -.78 + 1.55 * t, .30 + .34 * Math.sin(Math.PI * Math.min(1, t * 1.08)));
    for (let i = 0; i <= SEGS; i++) {
      const t = i / SEGS, c = C(t), T = C(Math.min(1, t + .02)).sub(C(Math.max(0, t - .02))).normalize(), n = V3(0, 0, 1).addScaledVector(T, -T.z).normalize(), bi = V3().crossVectors(T, n), r = .30 * Math.pow(Math.sin(Math.PI * clamp(.10 + .84 * t, 0, 1)), .55);
      for (let j = 0; j <= SIDES; j++) { const a = j / SIDES * Math.PI * 2, d = n.clone().multiplyScalar(Math.cos(a)).addScaledVector(bi, Math.sin(a)); P.push(c.x + d.x * r, c.y + d.y * r, c.z + d.z * r * 1.1); N.push(d.x, d.y, d.z); Y.push(t * .8, a * s, clamp(.36 + .62 * (c.z + d.z * r) * 1.1, .28, 1)); }
    }
    for (let i = 0; i < SEGS; i++) for (let j = 0; j < SIDES; j++) { const q = b + i * (SIDES + 1) + j, w = q + SIDES + 1; I.push(q, q + 1, w, q + 1, w + 1, w); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('aY', new THREE.Float32BufferAttribute(Y, 3)); g.setIndex(I); return g;
}
/* plied cord along a path: real twisted strands, merged into one mesh */
const cordP = [], cordN = [], cordY = [], cordC = [], cordI = [];
function cord(pts, R, tint, { plies = 3, pitch = 9, closed = false, sides = 7 } = {}) {
  const crv = new THREE.CatmullRomCurve3(pts, closed), L = crv.getLength(), n = Math.max(6, Math.ceil(L / (R * .85))), F = []; let up = null;
  for (let i = 0; i <= n; i++) { const p = crv.getPointAt(closed ? (i % n) / n : i / n), T = crv.getTangentAt(closed ? (i % n) / n : i / n); if (!up) up = Math.abs(T.y) > .9 ? V3(1, 0, 0) : V3(0, 1, 0); up = up.clone().addScaledVector(T, -T.dot(up)).normalize(); F.push([p, T, up, V3().crossVectors(T, up)]); }
  const turns = closed ? Math.round(L / (R * pitch)) : L / (R * pitch), r = R * .56;
  for (let k = 0; k < plies; k++) {
    const b = cordP.length / 3, at = i => { const [p, , u, v] = F[i], a = i / n * turns * 6.2832 + k / plies * 6.2832; return p.clone().addScaledVector(u, Math.cos(a) * R * .52).addScaledVector(v, Math.sin(a) * R * .52); };
    for (let i = 0; i <= n; i++) {
      const c = at(i), T = at(Math.min(n, i + 1)).sub(at(Math.max(0, i - 1))).normalize(), out = c.clone().sub(F[i][0]).normalize(), nn = out.addScaledVector(T, -T.dot(out)).normalize(), bi = V3().crossVectors(T, nn), e = closed ? 1 : Math.min(1, .35 + Math.min(i, n - i) * .4);
      for (let j = 0; j <= sides; j++) { const a = j / sides * 6.2832, d = nn.clone().multiplyScalar(Math.cos(a)).addScaledVector(bi, Math.sin(a)); cordP.push(c.x + d.x * r * e, c.y + d.y * r * e, c.z + d.z * r * e); cordN.push(d.x, d.y, d.z); cordY.push(i / n * L / (R * 5), a, .62 + .38 * Math.cos(a)); const q = 1 + .12 * hash3(k, i >> 3, b & 255); cordC.push(tint[0] * q, tint[1] * q, tint[2] * q); }
    }
    for (let i = 0; i < n; i++) for (let j = 0; j < sides; j++) { const q = b + i * (sides + 1) + j, w = q + sides + 1; cordI.push(q, q + 1, w, q + 1, w + 1, w); }
  }
}
const wcam = new THREE.OrthographicCamera(-4.4, 4.4, 4.4, -4.4, -2, 14); wcam.position.copy(keyPos); wcam.lookAt(0, .95, 0); wcam.updateMatrixWorld(); wcam.updateProjectionMatrix();
const wrt = new THREE.WebGLRenderTarget(1024, 1024, { depthTexture: new THREE.DepthTexture(1024, 1024, THREE.UnsignedIntType), minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), wmat = new THREE.Matrix4().multiplyMatrices(wcam.projectionMatrix, wcam.matrixWorldInverse);
/* ------------------------------------------------- his corner: desk, chair, computer, fridge
   DESK frame: origin where his hips are when he sits, +z forward over the desk, his right hand on -x. */
await paint('Setting up the desk');
const SEAT = { x: -1.0, z: -1.72, yaw: Math.PI / 2 }, PARK = { x: -1.38, z: -1.30, yaw: .25 }, FRIDGE = { x: 1.95, z: -2.38, yaw: 0 }, DT0 = .745;   // desk top height
const place = (o, p) => { o.position.set(p.x, p.y || 0, p.z); o.rotation.y = p.yaw || 0; o.updateMatrixWorld(true); return o; };
const deskG = place(new THREE.Group(), SEAT), chairG = place(new THREE.Group(), PARK), fridgeG = place(new THREE.Group(), FRIDGE); scene.add(deskG, chairG, fridgeG);
const NOISE = `varying vec3 vO; float h1(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
  float n3(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*f*(f*(f*6.-15.)+10.); return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z)*2.-1.; }
  float fb(vec3 p){ return n3(p)*.55+n3(p*2.1+3.)*.28+n3(p*4.3+7.)*.17; }
  float thread(vec3 p,float f,float w){ float v=fb(p*f); vec3 e=vec3(.0012,0.,0.); vec3 g=vec3(fb((p+e.xyy)*f),fb((p+e.yxy)*f),fb((p+e.yyx)*f))-v; float d=abs(v)/max(length(g)/.0012,2.5); float a=length(fwidth(vO))*.7; return 1.-smoothstep(w,w+a+w*.5,d); }`;
let matId = 0;
function proc(par, col, extra = '') {                      // a physical material with its own procedural colour
  const m = new THREE.MeshPhysicalMaterial(par), id = 'proc' + matId++; m.customProgramCacheKey = () => id;
  m.onBeforeCompile = s => { s.uniforms.uT = TIME; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uT;\n' + NOISE).replace('#include <color_fragment>', '#include <color_fragment>\n' + col).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + extra); };
  return m;
}
/* mother of pearl: soft interference colour over silky growth lines */
const pearl = proc({ color: 0xffffff, roughness: .24, clearcoat: 1, clearcoatRoughness: .05, iridescence: 1, iridescenceIOR: 1.75, iridescenceThicknessRange: [240, 240], sheen: .5, sheenRoughness: .4, sheenColor: new THREE.Color(.5, .38, .48) },
  `vec3 q=vO*vec3(1.,1.6,1.); float w=fb(q*3.2)*1.6, ln=sin((q.x*1.1+q.z*1.7+w*.35)*150.), cl=fb(q*5.+w); vec3 pc=.5+.5*cos(6.2832*(cl*.9+w*.35+dot(normalize(vNormal),normalize(vViewPosition))*.75+vec3(0.,.36,.70)));
   diffuseColor.rgb=mix(vec3(.80,.77,.755),vec3(.60,.56,.58)+.36*pc,.50)*(1.+.035*ln*(1.-smoothstep(.2,1.4,fwidth(q.x*150.)+fwidth(q.z*150.))));`);
const whiteMarble = proc({ color: 0xffffff, roughness: .26, clearcoat: .9, clearcoatRoughness: .08 },
  `vec3 q=vO*1.35+3.; q+=.05*vec3(fb(q*8.),fb(q*8.+4.),fb(q*8.+9.)); float c0=fb(q*6.)*.5+.5, vw=.5+.5*fb(q*12.+60.); float a1=thread(q+.31,6.5,mix(.0004,.0030,vw*vw))*smoothstep(-.4,.15,fb(q*6.+20.)), a2=thread(q+.77,15.,mix(.0001,.0008,vw))*smoothstep(-.15,.3,fb(q*8.+31.));
   vec3 st=mix(vec3(.74,.785,.775),vec3(.60,.605,.62),smoothstep(.45,.95,c0)); st=mix(st,vec3(.24,.245,.27),a1*.8); st=mix(st,vec3(.42,.36,.27),a2*.6); st-=.12*smoothstep(.22,0.,abs(fb((q+.31)*6.5)))*smoothstep(-.3,.3,fb(q*6.+20.)); diffuseColor.rgb=st;`);
const steelB = new THREE.MeshPhysicalMaterial({ color: 0xb9bac0, metalness: 1, roughness: .26, clearcoat: .3 }), darkB = new THREE.MeshStandardMaterial({ color: 0x0c0b0e, roughness: .5 }), goldB = new THREE.MeshPhysicalMaterial({ color: 0xd8a441, metalness: 1, roughness: .22 });
const casters = [];
const put = (g, geo, mat, x = 0, y = 0, z = 0, o = {}) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); if (o.r) m.rotation.set(...o.r); m.castShadow = o.cast !== false; m.receiveShadow = true; g.add(m); if (m.castShadow) casters.push(m); return m; };
function rbox(w, h, d, r, n = 6) {                         // box with truly rounded edges
  const g = new THREE.BoxGeometry(w, h, d, n * 2, n * 2, n * 2), p = g.attributes.position, nn = g.attributes.normal, H = [w / 2, h / 2, d / 2], rem = (v, a) => { const s = Math.sign(v), t = Math.abs(v) / H[a], e = 1 - r / H[a]; const k = .5; return s * H[a] * (t < k ? t / k * e : e + (t - k) / (1 - k) * (1 - e)); };
  for (let i = 0; i < p.count; i++) { const v = [rem(p.getX(i), 0), rem(p.getY(i), 1), rem(p.getZ(i), 2)], c = v.map((q, a) => clamp(q, -H[a] + r, H[a] - r)), q = v.map((e, a) => e - c[a]), l = Math.hypot(...q) || 1; p.setXYZ(i, ...c.map((e, a) => e + q[a] / l * r)); nn.setXYZ(i, ...q.map(e => e / l)); } return g;
}
const lathe = (pts, n = 48) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), n);

/* desk: a thick rounded slab of pearl standing on strings of graduated pearls */
{
  put(deskG, rbox(1.56, .052, .80, .025, 10), pearl, 0, DT0 - .026, .67);
  put(deskG, rbox(1.36, .030, .60, .014, 6), pearl, 0, DT0 - .064, .69);
  for (const x of [-.66, .66]) for (const z of [.40, .94]) { let y = DT0 - .078; for (const r of [.033, .042, .049, .055, .057, .054, .047]) { y -= r * .96; put(deskG, new THREE.SphereGeometry(r, 40, 28), pearl, x, y, z); y -= r * .96; } put(deskG, lathe([[0, 0], [.055, 0], [.058, .008], [.050, .018], [0, .022]]), goldB, x, 0, z); }
}
/* computer: one screen cut from white marble, a marble tower, keyboard and mouse */
const SCR = { w: .60, h: .375, y: DT0 + .355, z: .855, tilt: -.07 }, screenG = new THREE.Group(); screenG.position.set(.02, SCR.y, SCR.z); screenG.rotation.set(SCR.tilt, 0, 0); deskG.add(screenG);
const scrC = mk(); scrC.width = 1280; scrC.height = 800; const scrT = new THREE.CanvasTexture(scrC); scrT.colorSpace = THREE.SRGBColorSpace; scrT.anisotropy = 8;
const screenMat = new THREE.ShaderMaterial({ uniforms: { t: { value: scrT }, on: { value: 0 } }, vertexShader: 'varying vec2 u; varying vec3 n,v; void main(){ u=uv; vec4 p=modelViewMatrix*vec4(position,1.); v=-p.xyz; n=normalMatrix*normal; gl_Position=projectionMatrix*p; }', fragmentShader: 'uniform sampler2D t; uniform float on; varying vec2 u; varying vec3 n,v; void main(){ float f=pow(1.-abs(dot(normalize(n),normalize(v))),4.); vec3 c=texture2D(t,u).rgb*1.35*on+vec3(.010,.009,.013)+f*vec3(.16,.08,.14); gl_FragColor=vec4(c,1.); }' });
{
  put(screenG, rbox(SCR.w + .046, SCR.h + .046, .034, .016, 8), whiteMarble, 0, 0, .012); put(screenG, rbox(SCR.w + .046, .070, .034, .014, 6), whiteMarble, 0, -SCR.h / 2 - .050, .012);
  const s = new THREE.Mesh(new THREE.PlaneGeometry(SCR.w, SCR.h), screenMat); s.position.z = -.0056; s.rotation.y = Math.PI; screenG.add(s);
  put(deskG, rbox(.085, .24, .026, .012, 5), whiteMarble, .02, DT0 + .115, .905, { r: [.12, 0, 0] }); put(deskG, rbox(.27, .016, .20, .0075, 6), whiteMarble, .02, DT0 + .008, .885);
  put(deskG, rbox(.17, .37, .36, .022, 8), whiteMarble, .575, DT0 + .185, .80); for (let i = 0; i < 9; i++) put(deskG, rbox(.118, .0045, .004, .0018, 2), darkB, .575, DT0 + .055 + i * .011, .6205, { cast: false }); put(deskG, lathe([[0, 0], [.009, 0], [.0098, .003], [0, .0034]], 32), goldB, .575, DT0 + .318, .6205, { r: [-Math.PI / 2, 0, 0], cast: false });
}
const kbO = new THREE.Group(), kbG = new THREE.Group(); deskG.add(kbO); kbO.add(kbG);
const KB = { x: .045, z: .372, w: .42, d: .142, y: DT0 + .017 }, KEYS = [];
{
  kbO.position.set(KB.x, DT0, KB.z); kbO.scale.set(1.28, 1.1, 1.28); kbG.position.set(-KB.x, -DT0, -KB.z); put(kbG, rbox(KB.w, .017, KB.d, .007, 6), whiteMarble, KB.x, DT0 + .0085, KB.z);
  const rows = ['1234567890-=', 'qwertyuiop[]', "asdfghjkl;'", 'zxcvbnm,./'], u = .0262; rows.forEach((r, j) => [...r].forEach((c, i) => KEYS.push({ c, x: KB.x + .190 - (i + [0, .55, .85, 1.35][j]) * u - .020, z: KB.z + .051 - j * u, w: 1, d: 0 }))); // his right is -x
  KEYS.push({ c: ' ', x: KB.x + .012, z: KB.z - .054, w: 5.6, d: 0 }, { c: '\n', x: KB.x - .170, z: KB.z - .0015, w: 1.7, d: 0 }, { c: '\b', x: KB.x - .172, z: KB.z + .051, w: 1.3, d: 0 }); for (const x of [.132, .098, -.078, -.112]) KEYS.push({ c: '', x: KB.x + x, z: KB.z - .054, w: 1.1, d: 0 });
}
const keyI = new THREE.InstancedMesh(rbox(.0226, .0085, .0226, .0032, 3), whiteMarble.clone(), KEYS.length); keyI.material.onBeforeCompile = s => { whiteMarble.onBeforeCompile(s); s.fragmentShader = s.fragmentShader.replace('diffuseColor.rgb=st;', 'diffuseColor.rgb=st*vColor;'); }; keyI.material.customProgramCacheKey = () => 'keycaps'; keyI.receiveShadow = true; kbG.add(keyI);
const keyM = new THREE.Matrix4(); function drawKeys() { KEYS.forEach((k, i) => { keyM.makeScale((k.w * .0262 - .0036) / .0226, 1, 1).setPosition(k.x, KB.y + .0036 - k.d * .0058, k.z); keyI.setMatrixAt(i, keyM); }); keyI.instanceMatrix.needsUpdate = true; } drawKeys(); keyI.frustumCulled = false;
const MOUSE = { x: -.345, z: .400 }, mouseG = new THREE.Group(); mouseG.position.set(MOUSE.x, DT0, MOUSE.z); mouseG.scale.setScalar(1.55); deskG.add(mouseG);
{ const g = new THREE.SphereGeometry(1, 48, 32), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * .031, Math.max(0, p.getY(i)) * .033 * (1 - .22 * p.getZ(i)), p.getZ(i) * .055); g.computeVertexNormals(); put(mouseG, g, whiteMarble, 0, .001, 0); put(mouseG, new THREE.TorusGeometry(.0065, .0028, 12, 28), goldB, 0, .0268, .028, { r: [0, Math.PI / 2, 0], cast: false }); put(deskG, rbox(.26, .006, .25, .0029, 4), proc({ color: 0xffffff, roughness: .9, sheen: 1, sheenRoughness: .4, sheenColor: new THREE.Color(.8, .2, .5) }, 'diffuseColor.rgb=mix(vec3(.55,.02,.20),vec3(.85,.10,.34),.5+.5*fb(vO*22.));'), MOUSE.x, DT0 + .0028, MOUSE.z + .005, { cast: false }); }

/* ashtray of carved green jade, and the blunt that lives in it */
const TRAY = { x: -.62, z: .47 }, BL = .088;
{
  const jade = proc({ side: 2, color: 0xffffff, roughness: .18, clearcoat: 1, clearcoatRoughness: .05, sheen: .3, sheenColor: new THREE.Color(.2, .5, .3) }, `float c=fb(vO*26.),d=fb(vO*70.+4.); diffuseColor.rgb=mix(vec3(.030,.20,.095),vec3(.20,.48,.27),smoothstep(-.4,.5,c+d*.4)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.74,.60),smoothstep(.34,.6,c)*.5);`);
  const g = lathe([[0, .006], [.040, .007], [.046, .012], [.050, .026], [.054, .030], [.062, .030], [.066, .025], [.066, .006], [.060, 0], [0, 0]], 96), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = Math.hypot(x, z), a = Math.atan2(z, x); if (y > .021 && r > .045) { const n = Math.min(...[.35, 2.44, 4.54].map(q => Math.abs(wrapA(a - q)))); p.setY(i, y - .0095 * Math.exp(-((n * r / .0062) ** 4))); } } g.computeVertexNormals(); put(deskG, g, jade, TRAY.x, DT0 + .001, TRAY.z);
  const ash = new THREE.MeshStandardMaterial({ color: 0x6d6b6c, roughness: 1 }); for (let i = 0; i < 150; i++) { const a = rnd() * 6.28, r = Math.sqrt(rnd()) * .032, s = mix(.0007, .0024, rnd()); put(deskG, new THREE.IcosahedronGeometry(s, 1), ash, TRAY.x + Math.cos(a) * r, DT0 + .0075 + rnd() * .003, TRAY.z + Math.sin(a) * r, { cast: false }); }
}
function wrapA(a) { return a - Math.round(a / 6.283185) * 6.283185; }
const bluntG = new THREE.Group(), EMB = { value: .25 }; deskG.add(bluntG);  // z runs from the mouth end (0) to the ember (BL)
{
  const leaf = proc({ color: 0xffffff, roughness: .82 }, `float a=atan(vO.y,vO.x), s=fract(vO.z*42.+a/6.2832), ed=smoothstep(.0,.07,s)*smoothstep(1.,.96,s); float f=n3(vec3(a*5.,vO.z*150.,1.)), v=n3(vec3(a*22.,vO.z*40.,3.)); diffuseColor.rgb=mix(vec3(.105,.045,.018),vec3(.215,.105,.042),f*.5+.5)*(1.+.25*v)*mix(.45,1.,ed);`);
  const g = lathe([[0, 0], [.0036, 0], [.0043, .003], [.0052, .030], [.0057, .068], [.0056, BL - .006]], 28); g.rotateX(Math.PI / 2); put(bluntG, g, leaf);
  const em = new THREE.ShaderMaterial({ uniforms: { e: EMB, uT: TIME }, vertexShader: 'varying vec3 o; void main(){ o=position; vec3 p=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }', fragmentShader: `uniform float e,uT; varying vec3 o; float h(vec3 p){ return fract(sin(dot(floor(p),vec3(12.9,78.2,37.7)))*43758.5); } void main(){ float n=h(o*1400.),m=h(o*700.+3.); float t=smoothstep(${(BL - .008).toFixed(4)},${(BL + .001).toFixed(4)},o.z); vec3 ash=mix(vec3(.20),vec3(.48),n); vec3 hot=mix(vec3(1.6,.22,.02),vec3(4.,1.2,.16),m); float g=(1.-t*.55)*e*(.7+.3*sin(uT*7.+m*20.)); gl_FragColor=vec4(mix(ash*.5,hot,clamp(g*(.35+.65*n),0.,1.)),1.); }` });
  const e = lathe([[.0056, BL - .008], [.0060, BL - .004], [.0055, BL], [.0036, BL + .003], [0, BL + .004]], 28); e.rotateX(Math.PI / 2); const o = new THREE.Mesh(e, em); bluntG.add(o);
}
const emberL = new THREE.PointLight(0xff5a1c, 0, .5, 2); emberL.position.set(0, 0, BL); bluntG.add(emberL);

const hairMat = (w = .00075) => new THREE.ShaderMaterial({ side: 2, uniforms: { ...LIGHTS, res: resU, tL: { value: wrt.depthTexture }, lm: { value: wmat } }, vertexShader: `precision highp float; precision highp sampler2D; uniform vec2 res; uniform vec3 key,rim; uniform sampler2D tL; uniform mat4 lm; attribute vec4 aR,aD; attribute vec3 aC; varying vec3 vC; float h11(float p){ return fract(sin(p*127.1)*43758.5453); }
    void main(){ float t=position.y; vec3 R=(modelMatrix*vec4(aR.xyz,1.)).xyz, D=mat3(modelMatrix)*aD.xyz; vec3 V=normalize(cameraPosition-R), bend=vec3(0.,-.35,0.)*length(D); vec3 P=R+D*t+bend*t*t,T=normalize(D+2.*bend*t),N=normalize(D);
      vec4 cp=projectionMatrix*viewMatrix*vec4(R,1.); float px=2.*cp.w/(projectionMatrix[1][1]*res.y), w0=${w.toFixed(6)}, w1=max(w0,px*.7); if(h11(aR.w+.9)>min(1.,w0/w1*1.35)){ gl_Position=vec4(0.,0.,-9.,1.); return; }
      P+=normalize(cross(T,V)+1e-6)*position.x*max(w1*(1.-t*.75),px*.3)*.5; vec3 q=(lm*vec4(P,1.)).xyz*.5+.5; float d=texture(tL,q.xy).r, sh=q.z-.0022<d?1.:.12; float a=dot(T,key), b=dot(T,rim); vec3 H=normalize(key+V); float sp=pow(sqrt(max(0.,1.-pow(dot(T,H),2.))),42.);
      vC=mix(.45,1.,t)*(aC*(mix(vec3(.14,.09,.17),vec3(.31,.27,.42),N.y*.5+.5)*.75+vec3(2.3,2.15,2.)*sh*sqrt(max(0.,1.-a*a))*clamp(dot(N,key)*.7+.3,0.,1.)+vec3(.56,.47,.74)*sqrt(max(0.,1.-b*b))*clamp(dot(N,rim)*.6+.25,0.,1.))+sh*vec3(.055)*sp*clamp(dot(N,key),0.,1.)); gl_Position=projectionMatrix*viewMatrix*vec4(P,1.); }`, fragmentShader: 'precision highp float; varying vec3 vC; void main(){ gl_FragColor=vec4(vC,1.); }' });
function hairMesh(R, D, C, m) { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, -1, .5, 0, 1, .5, 0, 0, 1, 0], 3)); g.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4]); g.setAttribute('aR', new THREE.InstancedBufferAttribute(new Float32Array(R), 4)); g.setAttribute('aD', new THREE.InstancedBufferAttribute(new Float32Array(D), 4)); g.setAttribute('aC', new THREE.InstancedBufferAttribute(new Float32Array(C), 3)); g.instanceCount = R.length / 4; const b = new THREE.Box3(); for (let i = 0; i < R.length; i += 4) b.expandByPoint(V3(R[i], R[i + 1], R[i + 2])); g.boundingBox = b; g.boundingSphere = b.getBoundingSphere(new THREE.Sphere()); return new THREE.Mesh(g, m); }
/* chair: zebra hide over a moulded seat and back, on a steel swivel base */
const zebra = (x, y, z) => { const p = y * 1.05 - z * .95, s = Math.sin(p * 74 + Math.abs(x) * 13 + 3.4 * noise(x * 6.5 + 3, y * 6.5, z * 6.5) + 1.1 * noise(x * 17, y * 17 + 5, z * 17)); return sstep(-.16, .10, s + .28 * noise(x * 60, y * 60, z * 60)); };
const chairMove = new THREE.Group(); chairG.add(chairMove);
{
  const rb = (x, y, z, cx, cy, cz, hx, hy, hz, r) => { const a = Math.max(Math.abs(x - cx) - hx + r, 0), b = Math.max(Math.abs(y - cy) - hy + r, 0), c = Math.max(Math.abs(z - cz) - hz + r, 0), i = Math.min(Math.max(Math.abs(x - cx) - hx + r, Math.abs(y - cy) - hy + r, Math.abs(z - cz) - hz + r), 0); return Math.hypot(a, b, c) + i - r; };
  const seat = (x, y, z) => rb(x, y - .012 * (x * x * 18) + .05 * Math.max(0, z - .12) ** 1.5 * 6, z, 0, .425, -.005, .255, .048, .245, .044);
  const back = (x, y, z) => { const q = z - x * x * .95 + (y - .78) * .16; return rb(x, y, q, 0, .795, -.285, .225 - .10 * Math.max(0, y - .86), .195, .030, .028); };
  const add = (f, lo, hi) => { const g = carve(f, lo, hi, .009); g.translate(0, -LIFT, 0); const p = g.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const k = zebra(p.getX(i), p.getY(i), p.getZ(i)); c.set(k > .5 ? [.42, .39, .34] : [.008, .007, .008], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); const m = put(chairMove, g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95 })); return g; };
  const gs = [add(seat, [-.31, .34, -.30], [.31, .51, .30]), add(back, [-.28, .55, -.40], [.28, 1.03, -.10])], R = [], D = [], C = [];
  for (const [g, n] of [[gs[0], 15000], [gs[1], 17000]]) { const p = g.attributes.position, q = g.attributes.normal, ix = g.index.array, nt = ix.length / 3, cdf = new Float64Array(nt); let A = 0; const V = i => V3(p.getX(i), p.getY(i), p.getZ(i)); for (let t = 0; t < nt; t++) { const a = V(ix[t * 3]), b = V(ix[t * 3 + 1]).sub(a), c = V(ix[t * 3 + 2]).sub(a); A += b.cross(c).length(); cdf[t] = A; }
    let t = 0; for (let i = 0; i < n; i++) { const r = (i + rnd()) / n * A; while (t < nt - 1 && cdf[t] < r) t++; let u = rnd(), v = rnd(); if (u + v > 1) { u = 1 - u; v = 1 - v; } const w = [1 - u - v, u, v], P0 = [0, 0, 0], N0 = [0, 0, 0]; for (let e = 0; e < 3; e++) { const k = ix[t * 3 + e]; P0[0] += p.getX(k) * w[e]; P0[1] += p.getY(k) * w[e]; P0[2] += p.getZ(k) * w[e]; N0[0] += q.getX(k) * w[e]; N0[1] += q.getY(k) * w[e]; N0[2] += q.getZ(k) * w[e]; }
      const k = zebra(P0[0], P0[1], P0[2]) > .5, L = mix(.007, .0125, rnd()), f = [0, -.8, .6], dn = f[0] * N0[0] + f[1] * N0[1] + f[2] * N0[2], d = f.map((e, a) => (e - N0[a] * dn) + N0[a] * .62 + (rnd() - .5) * .42), l = Math.hypot(...d), s = mix(.78, 1.2, rnd()); R.push(...P0, rnd()); D.push(...d.map(e => e / l * L), 0); C.push(...(k ? [.62 * s, .575 * s, .50 * s] : [.014 * s, .012 * s, .013 * s])); } }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, -1, .5, 0, 1, .5, 0, 0, 1, 0], 3)); g.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4]); g.setAttribute('aR', new THREE.InstancedBufferAttribute(new Float32Array(R), 4)); g.setAttribute('aD', new THREE.InstancedBufferAttribute(new Float32Array(D), 4)); g.setAttribute('aC', new THREE.InstancedBufferAttribute(new Float32Array(C), 3)); g.instanceCount = R.length / 4;
  const m = hairMat(.0014);
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; chairMove.add(o);
  put(chairMove, rbox(.36, .022, .34, .010, 4), steelB, 0, .366, -.01); put(chairMove, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(0, .358, -.12), V3(0, .352, -.26), V3(0, .40, -.345), V3(0, .55, -.352), V3(0, .74, -.322)]), 48, .017, 16), steelB);
  put(chairG, new THREE.CylinderGeometry(.024, .024, .20, 32), steelB, 0, .27, 0); put(chairG, new THREE.CylinderGeometry(.036, .042, .14, 32), darkB, 0, .17, 0);
  for (let i = 0; i < 5; i++) { const a = i / 5 * 6.2832 + .3, c = Math.sin(a), s = Math.cos(a); put(chairG, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(c * .02, .112, s * .02), V3(c * .15, .098, s * .15), V3(c * .285, .070, s * .285)]), 16, .0165, 12), steelB); put(chairG, new THREE.CylinderGeometry(.027, .027, .036, 28), darkB, c * .288, .029, s * .288, { r: [0, a * 1.7, Math.PI / 2] }); }
}
const chairBoxes = [{ h: [.25, .046, .24], c: [0, .425, 0] }, { h: [.21, .19, .030], c: [0, .795, -.265] }], deskBoxes = [{ h: [.78, .030, .40], c: [0, DT0 - .03, .67] }], boxList = [...chairBoxes.map(b => ({ ...b, g: chairMove })), ...deskBoxes.map(b => ({ ...b, g: deskG }))].map(b => ({ ...b, m: new THREE.Matrix4(), t: new THREE.Matrix4().makeTranslation(...b.c) }));

/* fridge: rounded, holographic, with a lit glass door full of bottles */
const FR = { w: .68, d: .62, h: 1.72 }, doorG = new THREE.Group(), BOTTLES = [];
{
  const holo = proc({ color: 0xffffff, metalness: .72, roughness: .20, clearcoat: 1, clearcoatRoughness: .06 }, `float w=fb(vO*3.5+uT*.02), a=dot(normalize(vNormal),normalize(vViewPosition)); vec3 r=.5+.5*cos(6.2832*(w*1.1+a*1.5+vO.y*.55+vec3(0.,.33,.67))); diffuseColor.rgb=mix(vec3(.88,.86,.95),r,.42);`, 'roughnessFactor=.20;');
  const w = FR.w, d = FR.d, h = FR.h, t = .045, cy = .06 + h / 2;
  put(fridgeG, rbox(w, h, t, .02, 6), holo, 0, cy, -d / 2 + t / 2); for (const s of [-1, 1]) put(fridgeG, rbox(t, h, d - .05, .02, 6), holo, s * (w / 2 - t / 2), cy, -.025); put(fridgeG, rbox(w, .075, d - .05, .03, 6), holo, 0, .06 + h - .0375, -.025); put(fridgeG, rbox(w, .26, d - .05, .03, 6), holo, 0, .06 + .13, -.025);
  for (const x of [-.27, .27]) for (const z of [-.22, .20]) put(fridgeG, new THREE.CylinderGeometry(.022, .016, .08, 24), goldB, x, .03, z);
  const inn = new THREE.MeshStandardMaterial({ color: 0xe9e2ee, roughness: .5, emissive: 0x8e78c8, emissiveIntensity: .16 }); put(fridgeG, new THREE.BoxGeometry(w - .09, h - .33, .008), inn, 0, .32 + (h - .33) / 2, -d / 2 + t + .005, { cast: false }); for (const s of [-1, 1]) { put(fridgeG, new THREE.BoxGeometry(.006, h - .33, d - .10), inn, s * (w / 2 - t - .003), .32 + (h - .33) / 2, -.03, { cast: false }); put(fridgeG, new THREE.BoxGeometry(.010, h - .36, .010), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 2.3, 3.2) }), s * (w / 2 - t - .012), .32 + (h - .33) / 2, .235, { cast: false }); }
  const glass = new THREE.MeshPhysicalMaterial({ color: 0x0a0c12, roughness: .04, transparent: true, opacity: .14, depthWrite: false, envMapIntensity: 1.6 }), SY = [.325, .72, 1.12, 1.46]; for (const y of SY.slice(1)) { put(fridgeG, rbox(w - .10, .010, d - .13, .004, 3), glass, 0, y - .006, -.03, { cast: false }); put(fridgeG, rbox(w - .10, .014, .012, .005, 2), steelB, 0, y - .006, .222, { cast: false }); }
  const il = new THREE.PointLight(0xcdb6ff, .55, 1.6, 1.8); il.position.set(0, 1.62, .12); fridgeG.add(il);
  // liquor: whiskey, cognac, tequila, gin, rum, absinthe
  const KIND = [
    { p: [[0, 0], [.036, 0], [.040, .004], [.040, .150], [.036, .168], [.016, .186], [.0135, .196], [.0135, .238], [.016, .240], [.016, .247], [.0115, .248]], c: [.62, .20, .025], cap: goldB, h: .248 },
    { p: [[0, 0], [.030, 0], [.050, .014], [.056, .050], [.050, .090], [.028, .122], [.0145, .140], [.0135, .205], [.0165, .208], [.0165, .216], [.0115, .217]], c: [.50, .10, .012], cap: goldB, h: .217 },
    { p: [[0, 0], [.033, 0], [.037, .005], [.034, .120], [.040, .150], [.034, .172], [.016, .190], [.0135, .200], [.0135, .246], [.0165, .248], [.0165, .256], [.0115, .257]], c: [.80, .62, .30], cap: steelB, h: .257 },
    { p: [[0, 0], [.035, 0], [.0385, .004], [.0385, .170], [.034, .190], [.015, .205], [.0135, .214], [.0135, .256], [.016, .258], [.016, .266], [.0115, .267]], c: [.10, .36, .62], cap: steelB, h: .267 },
    { p: [[0, 0], [.040, 0], [.044, .005], [.044, .110], [.038, .135], [.017, .155], [.0145, .165], [.0145, .212], [.0175, .214], [.0175, .222], [.0115, .223]], c: [.22, .035, .012], cap: goldB, h: .223 },
    { p: [[0, 0], [.029, 0], [.033, .005], [.033, .180], [.028, .200], [.0145, .215], [.0125, .225], [.0125, .270], [.0155, .272], [.0155, .280], [.0110, .281]], c: [.16, .62, .08], cap: goldB, h: .281 }];
  const RIMG = 'float nv=abs(dot(normalize(vNormal),normalize(vViewPosition))); diffuseColor.a=mix(.62,.10,smoothstep(.0,.75,nv)); diffuseColor.rgb=mix(vec3(.55,.60,.66),vec3(.02),smoothstep(.0,.7,nv));', bg = proc({ color: 0xffffff, roughness: .03, transparent: true, opacity: 1, depthWrite: false, envMapIntensity: 2.0, clearcoat: 1 }, RIMG), lab = proc({ color: 0xffffff, roughness: .6 }, `float a=atan(vO.x,vO.z); float ln=step(.45,fract(vO.y*260.))*step(abs(vO.y-.066),.012)*step(abs(a),.55*(.6+.4*fract(floor(vO.y*260.)*.37))); float st=step(length(vec2(a*.040,vO.y-.098)),.009); float bd=smoothstep(.046,.047,vO.y)*smoothstep(.126,.125,vO.y); diffuseColor.rgb=mix(mix(vec3(.80,.74,.62),vec3(.08,.05,.05),ln),vec3(.62,.40,.10),max(st,1.-bd));`);
  const bottle = k => { const K = KIND[k], g = new THREE.Group(), q = o => { o.receiveShadow = false; return o; }; const liq = K.p.filter(p => p[1] < K.h * .87).map(p => [Math.max(0, p[0] - .0022), p[1] + .003]); liq.push([0, liq[liq.length - 1][1]]); const m = new THREE.Mesh(lathe(liq, 36), new THREE.MeshPhysicalMaterial({ color: new THREE.Color(...K.c.map(v => v * .7)), roughness: .08, clearcoat: 1, clearcoatRoughness: .02, emissive: new THREE.Color(...K.c), emissiveIntensity: .16 })); m.castShadow = true; g.add(q(m)); casters.push(m); g.add(q(new THREE.Mesh(lathe(K.p, 40), bg))); const R = K.p.find(p => p[1] > .04)[0], r2 = Math.max(...K.p.filter(p => p[1] > .045 && p[1] < .128).map(p => p[0]), R) + .0006; g.add(q(new THREE.Mesh(new THREE.CylinderGeometry(r2, r2, .086, 40, 1, true, -.95, 1.9).translate(0, .086, 0), lab))); lab.side = 2; const cap = new THREE.Mesh(lathe([[0, 0], [.0168, 0], [.0172, .003], [.0172, .021], [.014, .024], [0, .0245]], 32), K.cap); cap.position.y = K.h - .008; g.add(cap); g.userData = { h: K.h, r: r2, cap, k }; return g; };
  let n = 0; SY.forEach((y, r) => { if (r === 3) return; for (let i = 0; i < 5; i++) for (const z of [.10, -.13]) { const b = bottle((n * 5 + r * 2 + (z < 0 ? 3 : 0)) % 6); b.position.set(-.225 + i * .1125 + (rnd() - .5) * .008, y, z + (rnd() - .5) * .02); b.rotation.y = (rnd() - .5) * .7; fridgeG.add(b); b.userData.home = b.position.clone(); b.userData.yaw = b.rotation.y; BOTTLES.push(b); n++; } });
  // door, hinged on the right as you face it
  doorG.position.set(w / 2, .06, d / 2 - .02); fridgeG.add(doorG); const dw = w, fr = .052; for (const [x, y, a, b] of [[-dw / 2, h - fr / 2, dw, fr], [-dw / 2, .13, dw, .26]]) put(doorG, rbox(a, b, .044, .018, 5), holo, x, y, .024); for (const x of [-fr / 2, -dw + fr / 2]) put(doorG, rbox(fr, h, .044, .018, 5), holo, x, h / 2, .024);
  const gm = proc({ color: 0x04060a, roughness: .05, transparent: true, opacity: .10, depthWrite: false, envMapIntensity: 1.8 }, ''); put(doorG, new THREE.BoxGeometry(dw - fr * 2, h - .31, .010), gm, -dw / 2, .26 + (h - .31) / 2, .024, { cast: false });
  put(doorG, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(0, -.17, -.012), V3(0, -.165, .022), V3(0, -.13, .036), V3(0, .13, .036), V3(0, .165, .022), V3(0, .17, -.012)]), 40, .0105, 14), goldB, -dw + .028, 1.02, .056);
}
/* smoke: soft puffs that rise, curl and thin out */
const SMN = 90, smoke = { i: 0, p: new Float32Array(SMN * 4), v: new Float32Array(SMN * 4), a: Array.from({ length: SMN }, () => ({ t: 9, L: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, s: .01, g: .02, o: 0 })) };

{
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); smoke.ap = new THREE.InstancedBufferAttribute(smoke.p, 4).setUsage(THREE.DynamicDrawUsage); smoke.av = new THREE.InstancedBufferAttribute(smoke.v, 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute('aP', smoke.ap); g.setAttribute('aV', smoke.av); g.instanceCount = SMN;
  const o = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: TIME }, vertexShader: 'attribute vec4 aP,aV; varying vec2 u; varying vec2 k; void main(){ u=position.xy; k=aV.xy; vec4 c=viewMatrix*vec4(aP.xyz,1.); c.xy+=position.xy*aP.w; gl_Position=projectionMatrix*c; }', fragmentShader: `uniform float uT; varying vec2 u,k; float h(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
    void main(){ float r=length(u); if(r>1.) discard; vec2 q=u*1.7+k.y*9.; q+=.7*vec2(n(q*1.5+uT*.35),n(q*1.5+7.-uT*.3)); float d=n(q*1.6)*.6+n(q*3.6)*.4; float a=smoothstep(1.,.15,r)*smoothstep(.28,.78,d)*k.x; gl_FragColor=vec4(mix(vec3(.62,.50,.66),vec3(1.05,.98,1.02),d),a); }` })); o.frustumCulled = false; o.renderOrder = 5; scene.add(o);
}
function smokeStep(dt) { for (let i = 0; i < SMN; i++) { const q = smoke.a[i]; q.t += dt; const u = q.t / q.L; if (u >= 1) { smoke.p[i * 4 + 3] = 0; smoke.v[i * 4] = 0; continue; } const e = Math.exp(-dt * 1.3); q.vx = q.vx * e + (WIND.x * .03 + .05 * Math.sin(q.t * 3 + i)) * dt; q.vz = q.vz * e + (WIND.z * .03 + .05 * Math.cos(q.t * 2.6 + i * 2)) * dt; q.vy = q.vy * e + .13 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; smoke.p.set([q.x, q.y, q.z, q.s + q.g * Math.sqrt(u) ], i * 4); smoke.v.set([q.o * sstep(0, .08, u) * (1 - u) ** 1.4, i * .137 % 1, 0, 0], i * 4); } smoke.ap.needsUpdate = smoke.av.needsUpdate = true; }

/* furniture throws shadow into the wide depth map too */
const shadowTwins = casters.map(m => { const c = new THREE.Mesh(m.geometry, new THREE.MeshBasicMaterial({ side: 2 })); c.matrixAutoUpdate = false; c.matrixWorldAutoUpdate = false; lscene.add(c); return [c, m]; });
function twins() { for (const [c, m] of shadowTwins) c.matrixWorld.copy(m.matrixWorld); }

const bluntHome = () => { const a = 4.54, m = V3(TRAY.x + Math.cos(a) * .094, DT0 + .0285, TRAY.z + Math.sin(a) * .094), e = V3(TRAY.x + Math.cos(a) * .006, DT0 + .0215, TRAY.z + Math.sin(a) * .006), z = e.sub(m).normalize(), x = V3(0, 1, 0).cross(z).normalize(); return new THREE.Matrix4().makeBasis(x, V3().crossVectors(z, x), z).setPosition(m); };
bluntG.matrixAutoUpdate = false; bluntG.matrix.copy(bluntHome()); 
/* ------------------------------------------------- the lounge: couch, television, yarn speaker */
await paint('Stuffing the couch');
const TVP = { x: 2.72, z: .15, w: 2.20, h: 1.24, y: 1.13 }, SPK = { x: .80, z: 2.42, w: 1.30, h: .70, d: .42, y: .055 }, castN = casters.length;
/* solid things, as boxes in the world: the camera looks round them, focus lands on them, a click finds them */
const OBST = [{ n: 'couch', lo: [-2.95, 0, -.70], hi: [-2.62, .84, 2.72] }, { n: 'couch', lo: [-2.95, 0, 2.40], hi: [-.47, .84, 2.72] }, { n: 'couch', lo: [-2.95, 0, -.70], hi: [-2.03, .47, 2.72] }, { n: 'couch', lo: [-2.95, 0, 1.80], hi: [-.47, .47, 2.72] }, { n: 'tv', lo: [2.50, 0, -1.15], hi: [2.93, .45, 1.45] }, { n: 'tv', lo: [2.66, .45, -.97], hi: [2.78, 1.76, 1.27] }, { n: 'speaker', lo: [.14, 0, 2.18], hi: [1.46, .90, 2.64] }, { n: 'fridge', lo: [1.60, 0, -2.70], hi: [2.30, 1.80, -2.06] }, { n: 'desk', lo: [-.74, .66, -2.50], hi: [.08, .76, -.94] }];

const LOUNGE = new THREE.Group(); scene.add(LOUNGE);
{
  const rb = (x, y, z, hx, hy, hz, r) => { const a = Math.abs(x) - hx + r, b = Math.abs(y) - hy + r, c = Math.abs(z) - hz + r; return Math.hypot(Math.max(a, 0), Math.max(b, 0), Math.max(c, 0)) + Math.min(Math.max(a, b, c), 0) - r; };
  /* one hide per cushion: box, the way it bulges, the axis the stripes run across, the way the hair lies */
  const PC = [], C = (lo, hi, r, up, s, f, n = 1) => { for (let i = 0; i < n; i++) { const a = [...lo], b = [...hi], k = s === 'z' ? 2 : 0, w = (hi[k] - lo[k]) / n; a[k] = lo[k] + w * i; b[k] = a[k] + w; PC.push({ lo: a, hi: b, r, up, s, f, seed: PC.length * 7.3 }); } };
  C([-2.94, .10, -.69], [-2.05, .27, 2.71], .04, 0, 'z', [.3, -1, 0]); C([-2.10, .10, 1.82], [-.48, .27, 2.71], .04, 0, 'x', [0, -1, -.3]);
  C([-2.66, .25, -.51], [-2.03, .462, 1.76], .075, 2, 'z', [1, -.8, 0], 2); C([-2.66, .25, 1.77], [-2.03, .462, 2.42], .075, 2, 'z', [.8, -.8, -.5]); C([-2.03, .25, 1.80], [-.655, .462, 2.42], .075, 2, 'x', [0, -.8, -1], 2);
  C([-2.94, .25, -.51], [-2.61, .84, 1.76], .10, 1, 'z', [.2, -1, 0], 2); C([-2.94, .25, 1.77], [-2.61, .84, 2.71], .10, 1, 'z', [.2, -1, 0]); C([-2.61, .25, 2.39], [-.66, .84, 2.71], .10, 3, 'x', [0, -1, -.2], 3);
  C([-2.94, .25, -.70], [-2.04, .62, -.51], .085, 0, 'x', [.3, -1, 0]); C([-.66, .25, 1.81], [-.47, .62, 2.71], .085, 0, 'z', [0, -1, -.3]);
  const stripe = (x, y, z, p) => { const s = (p.s === 'z' ? z : x) + p.seed * .37, o = p.s === 'z' ? x : z, v = Math.sin((s + .30 * y) * 43 + 2.6 * noise(o * 3.1 + p.seed, y * 3.1, s * 2.6) + 1.5 * noise(o * 7.5, y * 7.5 + p.seed, s * 6)); return sstep(-.17, .12, v + .30 * noise(o * 2 + 9, y * 2, s * 5) + .22 * noise(x * 45, y * 45, z * 45)); };
  const sets = [[[], [], []], [[], [], []], [[], [], []]]; const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95 });
  for (const p of PC) {
    const c = p.lo.map((v, k) => (v + p.hi[k]) / 2), H = p.lo.map((v, k) => (p.hi[k] - v) / 2 - .004), f = (x, y, z) => { const u = [(x - c[0]) / H[0], (y - c[1]) / H[1], (z - c[2]) / H[2]].map(q => clamp(q, -1, 1)), e = [...H], g = q => 1 - q * q; if (p.up === 2) e[1] += .030 * g(u[0]) * g(u[2]) * (u[1] > 0 ? 1 : 0); if (p.up === 1) e[0] += .030 * g(u[1]) * g(u[2]) * (u[0] > 0 ? 1 : 0); if (p.up === 3) e[2] += .030 * g(u[1]) * g(u[0]) * (u[2] < 0 ? 1 : 0); return rb(x - c[0], y - c[1], z - c[2], ...e, p.r) + .0035 * noise(x * 9 + p.seed, y * 9, z * 9); };
    const g = carve(f, p.lo.map(v => v - .05), p.hi.map(v => v + .05), .019); g.translate(0, -LIFT, 0); const q = g.attributes.position, nn = g.attributes.normal, col = new Float32Array(q.count * 3); for (let i = 0; i < q.count; i++) { const k = stripe(q.getX(i), q.getY(i), q.getZ(i), p); col.set(k > .5 ? [.40, .37, .32] : [.008, .007, .008], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(col, 3)); put(LOUNGE, g, mat);
    const [R, D, Cc] = sets[c[2] < .7 && c[0] < -2 ? 0 : c[0] < -2 ? 1 : 2], ix = g.index.array, V = (a, i) => V3(a.getX(i), a.getY(i), a.getZ(i)); let debt = 0;
    for (let t = 0; t < ix.length; t += 3) { const a = V(q, ix[t]), b = V(q, ix[t + 1]).sub(a), e = V(q, ix[t + 2]).sub(a); debt += b.clone().cross(e).length() / 2 * 13000; const n0 = V(nn, ix[t]); while (debt > 0) { debt--; if (n0.y < -.6) continue; let u = rnd(), v = rnd(); if (u + v > 1) { u = 1 - u; v = 1 - v; } const P0 = a.clone().addScaledVector(b, u).addScaledVector(e, v), k = stripe(P0.x, P0.y, P0.z, p) > .5, dn = n0.x * p.f[0] + n0.y * p.f[1] + n0.z * p.f[2], d = V3(...p.f).addScaledVector(n0, .60 - dn).add(V3(rnd() - .5, rnd() - .5, rnd() - .5).multiplyScalar(.5)).setLength(mix(.013, .023, rnd())), s = mix(.76, 1.2, rnd()); R.push(P0.x, P0.y, P0.z, rnd()); D.push(d.x, d.y, d.z, 0); Cc.push(...(k ? [.62 * s, .575 * s, .50 * s] : [.014 * s, .012 * s, .013 * s])); } }
  }
  const hm = hairMat(.0034); for (const [R, D, Cc] of sets) LOUNGE.add(hairMesh(R, D, Cc, hm));
  for (const [x, z] of [[-2.84, -.60], [-2.15, -.60], [-2.84, .62], [-2.15, .62], [-2.84, 2.60], [-2.13, 1.90], [-1.35, 1.92], [-1.35, 2.60], [-.57, 1.92], [-.57, 2.60]]) { put(LOUNGE, new THREE.SphereGeometry(.052, 32, 22), pearl, x, .062, z); put(LOUNGE, lathe([[0, 0], [.050, 0], [.053, .008], [.046, .016], [0, .020]]), goldB, x, 0, z); }
}

/* television: a flat pane in heat-tinted titanium on a console of fluted black and gold marble */
await paint('Hanging the television');
const tvG = place(new THREE.Group(), { ...TVP, y: 0, yaw: -Math.PI / 2 }), TVL = { value: new THREE.Color(0, 0, 0) }, TV = { ch: 0, on: 0, flick: 0 }; scene.add(tvG);
const tvLamp = new THREE.PointLight(0xffffff, 0, 5, 1.6); tvLamp.position.set(0, 1.1, .75); tvG.add(tvLamp);
const tvMat = new THREE.ShaderMaterial({ uniforms: { uT: TIME, ch: { value: 0 }, on: { value: 0 }, fl: { value: 0 }, mk: { value: new THREE.Vector4() }, art: { value: null } }, vertexShader: 'varying vec2 u; varying vec3 n,v; void main(){ u=uv; vec4 p=modelViewMatrix*vec4(position,1.); v=-p.xyz; n=normalMatrix*normal; gl_Position=projectionMatrix*p; }', fragmentShader: `precision highp float; uniform float uT,on,fl; uniform int ch; uniform vec4 mk; uniform sampler2D art; varying vec2 u; varying vec3 n,v;
  float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); } float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); } float fb(vec2 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*ns(p); p=mat2(1.6,1.2,-1.2,1.6)*p+3.1; a*=.5; } return s; }
  vec3 ocean(vec2 p){ float H=.08; vec2 sn=vec2(.35,.16); vec3 sky=mix(vec3(1.,.34,.10),vec3(.22,.05,.30),smoothstep(H,.55,p.y)); sky=mix(sky,vec3(1.1,.45,.28),smoothstep(.45,.75,fb(p*vec2(2.2,7.)+vec2(uT*.02,0.)))*.6); float d=length(p-sn); sky+=vec3(1.7,.8,.25)*smoothstep(.105,.095,d)+vec3(.9,.28,.07)*exp(-d*4.5); if(p.y>H) return sky;
    float z=.16/(H-p.y+.012); vec2 q=vec2(p.x*z*2.,z*3.); float w=fb(q*vec2(.8,1.5)+vec2(uT*.12,uT*.75))+.45*ns(q*vec2(3.,7.)+vec2(0.,uT*1.8)); vec3 c=mix(vec3(.010,.022,.075),vec3(.10,.045,.14),w); c+=vec3(1.6,.55,.16)*smoothstep(.74,1.10,w+.42*exp(-pow((p.x-sn.x)*3.6/(1.+z*.12),2.)))*1.1; return mix(c,vec3(.95,.33,.14),smoothstep(.05,0.,H-p.y)*.7)+vec3(.8,.75,.8)*smoothstep(.05,0.,abs(fract(z*.55+uT*.11+ns(vec2(p.x*3.,1.))*.35)-.5))*smoothstep(.22,.5,H-p.y)*.35*ns(q*6.); }
  vec3 fire(vec2 p){ vec2 q=vec2(p.x*1.25,p.y+.42); float t=uT*1.35, w=fb(q*vec2(3.2,2.2)-vec2(0.,t))-.5; q.x+=w*.42*q.y*2.2; float b=1.-smoothstep(.0,.62,abs(q.x)); float f=fb(q*vec2(4.6,2.5)-vec2(sin(t*.3)*.2,t*1.5)); float a=clamp(b*1.55*f+b*.40-q.y*1.02,0.,1.); vec3 c=vec3(1.9,.40,.05)*smoothstep(.03,.34,a)+vec3(1.4,1.05,.28)*smoothstep(.28,.62,a)+vec3(.5,.6,.5)*smoothstep(.62,.95,a);
    vec2 lp=p+vec2(0.,.43); for(int i=0;i<3;i++){ float fi=float(i); vec2 r=lp-vec2((fi-1.)*.24,.02+.055*mod(fi,2.)); float an=(fi-1.)*.35; r=mat2(cos(an),-sin(an),sin(an),cos(an))*r; float l=length(max(abs(r)-vec2(.26,.028),0.)); float bk=ns(r*vec2(34.,130.)+fi*9.); vec3 wd=mix(vec3(.020,.009,.005),vec3(1.8,.34,.03),pow(ns(r*vec2(17.,44.)+vec2(0.,uT*.25)),3.5)*1.6)*(.4+.8*bk); c=mix(c,wd,smoothstep(.026,.018,l)); }
    vec2 e=vec2(p.x*9.+sin(p.y*7.+uT)*.5,p.y*7.-uT*1.9), ei=floor(e); float s=h(ei); c+=vec3(2.,.7,.15)*smoothstep(.09,.0,length(fract(e)-vec2(.25+.5*h(ei+3.),.5)))*step(.86,s)*smoothstep(.55,.0,abs(p.x)+p.y*.5); vec2 br=vec2(p.x*7.+.5*mod(floor(p.y*14.),2.),p.y*14.); float g=smoothstep(.0,.06,min(fract(br.x),fract(br.y))); return c+vec3(.10,.028,.014)*g*(.5+.6*h(floor(br)))*(.35+.5*exp(-length(p+vec2(0.,.3))*1.6))*(.8+.3*ns(vec2(uT*5.,1.))); }
  vec3 space(vec2 p){ float a=uT*.03; p=mat2(cos(a),-sin(a),sin(a),cos(a))*p; vec2 q=p*1.5; float n1=fb(q+fb(q*1.7+uT*.03)*1.5), n2=fb(q*2.2-n1*1.8+7.); vec3 c=mix(vec3(.006,.004,.020),vec3(.30,.035,.36),smoothstep(.35,.85,n1)); c=mix(c,vec3(.03,.26,.42),smoothstep(.48,.85,n2)*.8); c+=vec3(1.,.42,.22)*pow(max(0.,n1*n2*2.-.28),3.)*2.2;
    for(int i=0;i<6;i++){ float z=fract(float(i)/6.+uT*.06), s=mix(18.,1.2,z); vec2 g=p*s+float(i)*13.7, id=floor(g); float r=h(id); vec2 o=vec2(h(id+1.3),h(id+7.7))*.7+.15; float d=length(fract(g)-o); c+=mix(vec3(.7,.85,1.4),vec3(1.4,.9,.6),h(id+5.))*step(.72,r)*smoothstep(.05+.05*z,0.,d)*smoothstep(0.,.25,z)*smoothstep(1.,.85,z)*2.2; } return c; }
  vec3 city(vec2 p){ float H=-.04; vec3 c=mix(vec3(.20,.03,.17),vec3(.012,.008,.045),smoothstep(H,.5,p.y)); for(int i=0;i<3;i++){ float f=float(i), sc=mix(7.,2.8,f*.5); float x=p.x*sc+uT*.10*(1.+f*2.2)+f*31., id=floor(x); float ht=H+(.09+.34*h(vec2(id,f)))*(1.-.1*f)+.10*f; if(p.y<ht&&p.y>H-.02){ vec2 w=vec2(fract(x)*7.,p.y*mix(62.,32.,f*.5)); float on2=step(.50,h(floor(w)+id*7.))*step(.2,fract(w.x))*step(.3,fract(w.y))*step(.10,fract(x))*step(fract(x),.90); vec3 wc=mix(vec3(1.3,.62,.18),vec3(.12,.85,1.25),step(.55,h(vec2(id,4.+f)))); wc=mix(wc,vec3(1.5,.10,.65),step(.80,h(vec2(id,9.+f)))); c=mix(vec3(.055,.018,.075),vec3(.008,.006,.018),f*.5)+wc*on2*mix(.22,.85,f*.5); } }
    if(p.y<H){ float z=.12/(H-p.y+.004); float x=p.x*z*5.; vec2 rf=vec2(p.x+.012*sin(p.y*90.+uT*3.),0.); c=vec3(.010,.009,.018)+ (vec3(.75,.06,.40)*pow(ns(vec2(rf.x*8.+uT*.6,1.)),3.)+vec3(.05,.45,.75)*pow(ns(vec2(rf.x*7.+9.+uT*.6,3.)),3.))*(.5+.7*ns(vec2(p.x*30.,p.y*80.-uT*2.)))*.8; c+=vec3(1.5,1.15,.5)*smoothstep(.10,.04,abs(x))*step(.5,fract(z*.6+uT*1.5))*smoothstep(.0,.05,H-p.y); for(int s=-1;s<2;s+=2) c+=vec3(1.4,.10,.55)*smoothstep(.10,.02,abs(x-float(s)*2.7)); for(int k=0;k<3;k++){ float t=fract(uT*.21+float(k)*.37), zz=mix(9.,.35,t), yy=H-.12/zz, xx=-1.3/zz/5.; for(int s=-1;s<2;s+=2) c+=vec3(1.7,1.6,1.4)*.0007/(pow(length(p-vec2(xx+float(s)*.09/zz,yy+.02/zz)),2.)*zz*zz*3.+.0004)*.45; } }
    vec2 r=vec2(p.x*46.+p.y*5.,p.y*3.2+uT*3.4); float dr=step(.93,h(vec2(floor(r.x),floor(r.y))))*smoothstep(.5,0.,abs(fract(r.x)-.5)); return c+vec3(.20,.24,.38)*dr*fract(r.y)*.7; }
  vec3 jelly(vec2 p){ vec3 c=mix(vec3(.004,.012,.060),vec3(.012,.10,.22),smoothstep(-.5,.6,p.y+.12*fb(p*2.+uT*.05))); c+=vec3(.05,.22,.32)*pow(max(0.,ns(vec2(p.x*5.+p.y*1.6+uT*.1,uT*.12))),3.)*smoothstep(-.3,.6,p.y); for(int i=0;i<5;i++){ float f=float(i); float s=mix(.075,.17,h(vec2(f,2.))), t=uT*(.32+.1*h(vec2(f,3.)))+f*1.9; vec2 o=vec2(mix(-.75,.75,fract(f*.382+.1))+.07*sin(t*.7),mod(f*.41+uT*.022*(1.+h(vec2(f,8.))),1.7)-.85); vec2 q=(p-o)/s; float pu=sin(t*3.); q.x/=1.+.13*pu; q.y*=1.+.10*pu; vec3 k=.5+.5*cos(vec3(0.,2.1,4.2)+f*1.7+uT*.1); k=mix(k,vec3(.95,.35,.9),.35);
      float r=length(q*vec2(1.,1.25)); float bell=smoothstep(1.,.94,r)*smoothstep(-.18,-.08,q.y+.06*sin(q.x*14.)); c+=k*bell*(.16+1.0*pow(r,5.)+.35*pow(abs(sin(atan(q.x,q.y+.35)*7.)),10.)); c+=k*exp(-max(0.,r-.8)*3.2)*.10; if(q.y<0.&&q.y>-3.4) for(int j=0;j<6;j++){ float fj=float(j)-2.5, x=fj*.27*(1.-.10*q.y*-1.)+.16*sin(q.y*2.6+t*3.+fj)*min(1.,-q.y); c+=k*smoothstep(.055,.0,abs(q.x-x))*smoothstep(-3.4+abs(fj)*.5,-.2,q.y)*.42; } } vec2 g=p*9.+vec2(0.,-uT*.25); c+=vec3(.25,.6,.7)*smoothstep(.06,0.,length(fract(g)-.5+.3*(h(floor(g))-.5)))*step(.8,h(floor(g)+2.))*.7; return c; }
  vec3 viz(vec2 p){ float r=length(p), a=atan(p.y,p.x); vec3 c=vec3(.012,.004,.024)+vec3(.10,.01,.12)*(1.-r); for(int i=0;i<5;i++){ float f=float(i); float R=.15+.075*f+.05*mk.x*(1.-f*.12)+.022*sin(a*(5.+f)+uT*(1.2+.3*f)*(mod(f,2.)*2.-1.))*(1.+2.6*mk.y); vec3 k=.5+.5*cos(vec3(0.,2.,4.)+f*.8+uT*.35+a); c+=k*(.0042+.010*mk.x)/(abs(r-R)+.004)*.75; } float x=p.x*22., id=floor(x), e=ns(vec2(id*.7,floor(mk.w*4.)*3.1))*(.35+.65*max(mk.x*step(id,-3.),max(mk.y*step(abs(id),6.),mk.z*step(3.,id)))); c+=(.5+.5*cos(vec3(0.,1.6,3.6)+id*.13+uT*.2))*step(.14,fract(x))*step(fract(x),.86)*step(p.y+.5,e*.36*step(.01,mk.w)+.012)*step(.25,fract(p.y*42.))*1.3; return c; }
  void main(){ vec2 p=(u-.5)*vec2(${(TVP.w / TVP.h).toFixed(4)},1.); vec3 c=vec3(0.); if(ch==1) c=ocean(p); else if(ch==2) c=fire(p); else if(ch==3) c=space(p); else if(ch==4) c=city(p); else if(ch==5) c=jelly(p); else if(ch==6) c=viz(p); else if(ch==7) c=pow(texture2D(art,u).rgb,vec3(2.2))*1.05; c=mix(c,vec3(h(floor(u*vec2(320.,180.))+fract(uT*7.)*91.)),fl*.8); c*=smoothstep(.0,.02,on-abs(p.y)*1.02)*(1.+1.5*(1.-on));
    float f=pow(1.-abs(dot(normalize(n),normalize(v))),4.); gl_FragColor=vec4(min(max(c,0.),vec3(3.))*1.12+vec3(.007,.006,.010)+f*vec3(.14,.06,.12),1.); }` });
{
  const tint = proc({ color: 0xffffff, metalness: 1, roughness: .24, clearcoat: .4 }, `float w=vO.x*.8+vO.y*1.1+.25*fb(vO*3.); vec3 r=.5+.5*cos(6.2832*(w+vec3(.02,.30,.62))); diffuseColor.rgb=mix(vec3(.62,.50,.44),r*vec3(.95,.62,1.),.72);`);
  const bgold = proc({ color: 0xffffff, roughness: .20, clearcoat: 1, clearcoatRoughness: .05 }, `vec3 q=vO*1.1+5.; q+=.06*vec3(fb(q*6.),fb(q*6.+4.),fb(q*6.+9.)); float a1=thread(q+.31,4.5,.0014)*smoothstep(-.10,.25,fb(q*5.+20.)), a2=thread(q+.77,9.,.0004)*smoothstep(-.05,.4,fb(q*6.+31.)); diffuseColor.rgb=mix(vec3(.007,.007,.009),vec3(.035,.032,.036),fb(q*5.)*.5+.5); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.95,.58,.17),max(a1,a2*.7)); metalnessV=max(a1,a2*.6);`.replace('metalnessV=max(a1,a2*.6);', ''));
  const cw = 2.60, cd = .42; put(tvG, rbox(cw, .33, cd - .05, .02, 8), bgold, 0, .265, -.02); put(tvG, rbox(cw + .02, .030, cd, .013, 8), bgold, 0, .435, 0); put(tvG, rbox(cw, .012, cd - .03, .005, 4), goldB, 0, .417, 0);
  { const g = new THREE.PlaneGeometry(cw - .06, .295, 864, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, .024 * Math.sqrt(Math.max(0, 1 - ((((p.getX(i) + cw / 2) * 21.2) % 1) * 2 - 1) ** 2))); g.computeVertexNormals(); put(tvG, g, bgold, 0, .262, .166); }
  for (const x of [-1.18, 0, 1.18]) for (const z of [-.14, .13]) put(tvG, lathe([[0, 0], [.022, 0], [.026, .006], [.018, .03], [.028, .10], [0, .10]], 32), goldB, x, 0, z);
  put(tvG, rbox(TVP.w + .034, TVP.h + .034, .030, .012, 8), tint, 0, TVP.y, -.006); put(tvG, rbox(TVP.w * .62, TVP.h * .5, .035, .012, 5), darkB, 0, TVP.y - .22, -.028); put(tvG, new THREE.BoxGeometry(TVP.w + .008, TVP.h + .008, .002), darkB, 0, TVP.y, .0095, { cast: false });
  const s = new THREE.Mesh(new THREE.PlaneGeometry(TVP.w, TVP.h), tvMat); s.position.set(0, TVP.y, .0112); tvG.add(s); for (const x of [-.72, .72]) { put(tvG, rbox(.045, .10, .026, .010, 4), tint, x, .485, -.012); put(tvG, rbox(.05, .014, .30, .006, 4), tint, x, .457, 0); }
}
const TVC = [[0, 0, 0], [1, .42, .22], [1.25, .42, .08], [.55, .25, .8], [.85, .25, .75], [.15, .55, .85], [.8, .25, .9], [.6, .5, .6]];
function setTV(n) { TV.ch = n; TV.flick = 1; if (n) tvMat.uniforms.ch.value = n; }
function tvStep(dt, t) { const U = tvMat.uniforms; TV.on += ((TV.ch ? 1 : 0) - TV.on) * (1 - Math.exp(-dt * 7)); TV.flick = Math.max(0, TV.flick - dt * 4); U.on.value = TV.on; U.fl.value = TV.flick * TV.flick; U.mk.value.set(MUS.k, MUS.s, MUS.h, MUS.on ? MUS.beat + .1 : 0); const c = TVC[U.ch.value], f = TV.on * (U.ch.value === 2 ? .8 + .16 * Math.sin(t * 11) + .12 * Math.sin(t * 17.3) : U.ch.value === 6 ? .45 + .8 * MUS.k : 1); TVL.value.setRGB(c[0] * f, c[1] * f, c[2] * f); tvLamp.color.setRGB(...c); tvLamp.intensity = 1.5 * f; }

/* speaker: every face is knitted stitch by stitch, the cones are coiled from cord and move with the beat */
await paint('Knitting the speaker');
const spkG = place(new THREE.Group(), { x: SPK.x, z: SPK.z, yaw: Math.PI }), spkB = new THREE.Group(), woof = []; spkG.add(spkB); scene.add(spkG);
{
  const W = SPK.w, H = SPK.h, D = SPK.d, Y0 = SPK.y, PAL = { cream: [.62, .50, .36], pink: [.60, .055, .27], plum: [.105, .018, .19], orange: [.72, .17, .030], gold: [.60, .34, .065], black: [.022, .019, .026], teal: [.030, .27, .30] }, yarnM = PLY('spk')({ sheen: [.30, .24, .30], bump: .0016 }), cordM = PLY('spkc')({ sheen: [.30, .24, .30], bump: .0013 }); yarnM.side = 2;
  const cords = (parent, f) => { const n0 = cordP.length, i0 = cordI.length; f(); const ix = cordI.splice(i0).map(i => i - n0 / 3), g = new THREE.BufferGeometry(); for (const [n, a] of [['position', cordP], ['normal', cordN], ['aY', cordY], ['aTint', cordC]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a.splice(n0), 3)); g.setIndex(ix); const m = new THREE.Mesh(g, cordM); m.receiveShadow = true; parent.add(m); return m; };
  const WF = [[-.385, .345, .232], [.385, .345, .232]], TW = [[0, .53, .072]], inCone = (x, y, m) => [...WF, ...TW].some(([a, b, r]) => Math.hypot(x - a, y - b) < r + m);
  const R = .065, hw = W / 2, hd2 = D / 2, sw = .0205, sh2 = .0165, per = []; // walk round the rounded footprint
  { const L1 = W - 2 * R, L2 = D - 2 * R, a = Math.PI / 2 * R, tot = 2 * (L1 + L2) + 4 * a, n = Math.round(tot / sw), segs = [[L1, s => [-hw + R + s, hd2, 0, 1]], [a, s => { const t = s / R; return [hw - R + R * Math.sin(t), hd2 - R + R * Math.cos(t), Math.sin(t), Math.cos(t)]; }], [L2, s => [hw, hd2 - R - s, 1, 0]], [a, s => { const t = s / R; return [hw - R + R * Math.cos(t), -hd2 + R - R * Math.sin(t), Math.cos(t), -Math.sin(t)]; }], [L1, s => [hw - R - s, -hd2, 0, -1]], [a, s => { const t = s / R; return [-hw + R - R * Math.sin(t), -hd2 + R - R * Math.cos(t), -Math.sin(t), -Math.cos(t)]; }], [L2, s => [-hw, -hd2 + R + s, -1, 0]], [a, s => { const t = s / R; return [-hw + R - R * Math.cos(t), hd2 - R + R * Math.sin(t), -Math.cos(t), Math.sin(t)]; }]]; for (let i = 0; i < n; i++) { let s = i / n * tot; for (const [l, f] of segs) { if (s <= l) { per.push(f(s)); break; } s -= l; } } }
  const PT = [], tint = [], M = new THREE.Matrix4(), fr = [], fd = [], fc = []; // wavy bands that run round the box
  const paintAt = (x, y, z, i, j) => { const a = (Math.abs(z) > hd2 - .07 ? x * Math.sign(z || 1) : z * 1.4) , w = y + .034 * Math.sin(a * 9.6) + .012 * Math.sin(a * 21 + 1), q = Math.floor((w + .1) / .0496) % 8; const c = [PAL.plum, PAL.plum, PAL.pink, PAL.cream, PAL.orange, PAL.plum, PAL.gold, PAL.teal][(q + 8) % 8], s = 1 + .16 * hash3(i, j, 5) + .10 * noise(x * 30, y * 30, z * 30); return c.map(v => v * s); };
  const lay = (p, U, V, N, c) => { M.makeBasis(U.clone().multiplyScalar(sw * 1.05), V.clone().multiplyScalar(sh2 * 1.12), N.clone().multiplyScalar(.0125)).setPosition(p.x - N.x * .003, p.y - N.y * .003, p.z - N.z * .003); PT.push(M.clone()); tint.push(...c); for (let k = 0; k < 7; k++) { const q = p.clone().addScaledVector(U, (rnd() - .5) * sw).addScaledVector(V, (rnd() - .5) * sh2).addScaledVector(N, .006), d = N.clone().multiplyScalar(.7).add(V3(rnd() - .5, rnd() - .5, rnd() - .5).multiplyScalar(1.7)).setLength(mix(.006, .015, rnd())); fr.push(q.x, q.y, q.z, rnd()); fd.push(d.x, d.y, d.z, 0); fc.push(...c.map(v => v * 1.15 + .012)); } };
  const rows = Math.round((H - R) / sh2), arc = Math.round(Math.PI / 2 * R / sh2);
  for (let j = 0; j < rows + arc; j++) per.forEach(([x, z, nx, nz], i) => { let y = Y0 + (j + .5) * (H - R) / rows, V = V3(0, 1, 0), N = V3(nx, 0, nz), p; const bot = sstep(.05, 0, y - Y0) ** 2 * .03; if (j < rows) p = V3(x - nx * bot, y, z - nz * bot); else { const t = (j - rows + .5) / arc * Math.PI / 2; N = V3(nx * Math.cos(t), Math.sin(t), nz * Math.cos(t)); V = V3(-nx * Math.sin(t), Math.cos(t), -nz * Math.sin(t)); p = V3(x - nx * R * (1 - Math.cos(t)), Y0 + H - R + R * Math.sin(t), z - nz * R * (1 - Math.cos(t))); } if (Math.abs(z) > hd2 - .01 && inCone(p.x, p.y - Y0, .004)) return; lay(p, V3(nz, 0, -nx), V, N, paintAt(p.x, p.y, p.z, i, j)); });
  const tw = Math.round((W - 2 * R) / sw), td = Math.round((D - 2 * R) / sh2); for (let j = 0; j < td; j++) for (let i = 0; i < tw; i++) { const x = -hw + R + (i + .5) * (W - 2 * R) / tw, z = hd2 - R - (j + .5) * (D - 2 * R) / td; lay(V3(x, Y0 + H, z), V3(1, 0, 0), V3(0, 0, -1), V3(0, 1, 0), paintAt(x, Y0 + H - (hd2 - Math.abs(z)) * -.6, hd2 * Math.sign(z), i, j + 90)); }
  const im = new THREE.InstancedMesh(stitchGeo(4, 6), yarnM, PT.length); PT.forEach((m, i) => im.setMatrixAt(i, m)); im.geometry.setAttribute('aTint', new THREE.InstancedBufferAttribute(new Float32Array(tint), 3)); im.receiveShadow = true; spkB.add(im);
  const dark = new THREE.MeshStandardMaterial({ color: 0x08050c, roughness: 1, side: 2 }); put(spkB, rbox(W - .022, H - .02, .15, .03, 8), dark, 0, Y0 + H / 2, 0); { const w = hw - R + .031, r = .031, T = H - R + .029, sh = new THREE.Shape(); sh.moveTo(-w + r, .004); for (const [x, y, a] of [[w - r, r + .004, -1], [w - r, T - r, 0], [-w + r, T - r, 1], [-w + r, r + .004, 2]]) sh.absarc(x, y, r, a * Math.PI / 2, (a + 1) * Math.PI / 2, false); for (const [a, b, q] of [...WF, ...TW]) { const h = new THREE.Path(); h.absarc(a, b, q - .009, 0, Math.PI * 2, true); sh.holes.push(h); } for (const s of [-1, 1]) put(spkB, new THREE.ShapeGeometry(sh, 40), dark, 0, Y0, s * (hd2 - .008)); for (const [w2, d2, x, y, z] of [[.004, D - .1, hw - .010, Y0 + H / 2, 0], [.004, D - .1, .010 - hw, Y0 + H / 2, 0]]) put(spkB, new THREE.BoxGeometry(w2, H - .1, d2), dark, x, y, z); put(spkB, new THREE.BoxGeometry(W - .1, .004, D - .1), dark, 0, Y0 + H - .010, 0); } spkB.add(hairMesh(fr, fd, fc, hairMat(.00055)));
  const ring = (r, z, R2, c, o = {}) => cord(Array.from({ length: Math.max(14, Math.round(r * 160)) }, (_, k, a = k / Math.max(14, Math.round(r * 160)) * 6.28318) => V3(Math.cos(a) * r, Math.sin(a) * r, z)), R2, c, { closed: true, pitch: 6, sides: 6, ...o }), cols = [PAL.orange, PAL.pink, PAL.cream, PAL.pink, PAL.plum, PAL.plum, PAL.teal, PAL.plum, PAL.black, PAL.black, PAL.black];
  for (const side of [1, -1]) for (const [x, y, r] of [...WF, ...TW]) {
    const at = new THREE.Group(), cone = new THREE.Group(), big = r > .1; at.position.set(x, Y0 + y, side * hd2); if (side < 0) at.rotation.y = Math.PI; at.add(cone); spkB.add(at); const w = big ? .0092 : .0056;
    cords(at, () => { ring(r + w * .4, .004, w * 1.7, PAL.gold); ring(r - w * 1.9, .007, w * 1.25, PAL.black); });
    cords(cone, () => { const r1 = r - w * 3.4, r0 = r * .30, n = Math.round((r1 - r0) / (w * 1.72)); for (let i = 0; i <= n; i++) { const k = i / n; ring(mix(r1, r0, k), -r * .34 * Math.pow(k, .8) + .001, w, big ? cols[Math.floor(k * 10.9)] : [PAL.pink, PAL.cream, PAL.orange][i % 3]); } const dm = 5; for (let i = 0; i < dm; i++) { const t = (i + .3) / dm * Math.PI / 2; ring(r0 * .95 * Math.cos(t), -r * .30 + r0 * .75 * Math.sin(t), w, i % 2 ? PAL.gold : PAL.orange); } cord([V3(-.004, 0, -r * .30 + r0 * .76), V3(0, .002, -r * .30 + r0 * .82), V3(.004, 0, -r * .30 + r0 * .76)], w * 1.1, PAL.gold); });
    const bowl = new THREE.Mesh(lathe([[r * .02, -r * .46], [r * .3, -r * .43], [r * .97, -.016]], 48), new THREE.MeshStandardMaterial({ color: 0x07040b, roughness: 1, side: 2 })); bowl.rotation.x = Math.PI / 2; bowl.scale.set(1, 1, 1); cone.add(bowl); woof.push({ cone, big });
  }
  cords(spkB, () => { // piping, handle, letters, feet and two wound knobs
    const loop = y => per.filter((_, i) => i % 3 === 0).map(([x, z, nx, nz]) => V3(x + nx * .002, y, z + nz * .002)); cord(loop(Y0 + .010).map(p => V3(p.x * .985, p.y, p.z * .955)), .0135, PAL.gold, { closed: true, pitch: 6 });
    cord([V3(-.36, Y0 + H - .01, -.02), V3(-.35, Y0 + H + .06, -.02), V3(-.27, Y0 + H + .115, -.02), V3(0, Y0 + H + .130, -.02), V3(.27, Y0 + H + .115, -.02), V3(.35, Y0 + H + .06, -.02), V3(.36, Y0 + H - .01, -.02)], .021, PAL.pink, { pitch: 6 }); for (const s of [-1, 1]) for (let i = 0; i < 7; i++) { const x = s * (.30 - i * .011), y = Y0 + H + .098 + i * .003, c = []; for (let k = 0; k < 12; k++) { const a = k / 12 * 6.2832; c.push(V3(x + s * -.004 * Math.sin(a), y + Math.sin(a) * .026, -.02 + Math.cos(a) * .026)); } cord(c, .0052, i % 2 ? PAL.cream : PAL.gold, { closed: true, pitch: 6 }); }
    const LT = [[[-.112, .10], [-.092, 0], [-.066, .070], [-.050, 0], [-.012, .10]], [[-.012, .10], [.010, 0], [.050, .10]], [[.050, .10], [.066, .052], [.106, .10]], [[.066, .052], [.052, 0]]]; for (const s of [1, -1]) for (const l of LT) cord(l.map(([x, y]) => V3(x * s, Y0 + .235 + y, s * (hd2 + .012))), .0075, PAL.cream, { pitch: 6 });
    for (const x of [-hw + .13, hw - .13]) for (const z of [-.12, .12]) for (let i = 0; i < 5; i++) { const t = (i + .5) / 5 * Math.PI, c = []; for (let k = 0; k < 14; k++) { const a = k / 14 * 6.2832; c.push(V3(x + Math.cos(a) * .040 * Math.sin(t), .032 - Math.cos(t) * .030, z + Math.sin(a) * .040 * Math.sin(t))); } cord(c, .0095, PAL.black, { closed: true, pitch: 6 }); }
    for (const [x, cc] of [[.18, PAL.orange], [-.18, PAL.teal]]) for (let i = 0; i < 6; i++) { const t = i / 5 * 1.45, c = []; for (let k = 0; k < 14; k++) { const a = k / 14 * 6.2832; c.push(V3(x + Math.cos(a) * (.034 * Math.cos(t) + .003), Y0 + H + .012 + .030 * Math.sin(t), .115 + Math.sin(a) * (.034 * Math.cos(t) + .003))); } cord(c, .0070, i % 2 ? PAL.cream : cc, { closed: true, pitch: 6 }); }
  });
}

for (const m of casters.slice(castN)) { const c = new THREE.Mesh(m.geometry, new THREE.MeshBasicMaterial({ side: 2 })); c.matrixAutoUpdate = false; c.matrixWorldAutoUpdate = false; lscene.add(c); shadowTwins.push([c, m]); }
const couchBoxes = [{ h: [.31, .105, .56], c: [-2.33, .368, .06] }, { h: [.17, .29, .56], c: [-2.775, .55, .06] }].map(b => ({ ...b, m: new THREE.Matrix4().makeTranslation(...b.c) }));

const MUS = { on: false, k: 0, s: 0, h: 0, b: 0, beat: 0 };
/* ------------------------------------------------- the platform: 20 by 20 feet of purple grass */
await paint('Growing the grass');
const PLAT = 6.096, HALF = PLAT / 2, FEET = [fromBoot(0, .045), fromBoot(0, .045)];
{
  const g = new THREE.BoxGeometry(PLAT, .46, PLAT, 90, 22, 90), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i) - .23, z = p.getZ(i); const d = clamp(-y / .46, 0, 1), side = Math.max(Math.abs(x), Math.abs(z)) > HALF - .001, lay = Math.floor(-y * 30 + noise(x * 1.7, 3, z * 1.7) * 1.4);
    if (d > .02) { const ch = noise(x * 2.3, lay * 7.7, z * 2.3) * .05 + noise(x * 9, lay * 3.3, z * 9) * .022 + noise(x * 30, lay * 5, z * 30) * .007, k = 1 + (ch - .035 * d - .16 * d * d) / HALF * (side ? 1 : 1); x *= k; z *= k; if (d > .97) y -= Math.max(0, noise(x * 1.6, 9, z * 1.6) + .3) * .16 * (1 - Math.max(Math.abs(x), Math.abs(z)) / HALF * .8); }
    else y += noise(x * 2.2, 0, z * 2.2) * .006 - .008;
    p.setXYZ(i, x, y, z);
  }
  g.computeVertexNormals();
  const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .72, clearcoat: .25, clearcoatRoughness: .45, flatShading: true });
  m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vO; float h2(vec3 p){ p=fract(p*.3183+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); } float nn(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(h2(i),h2(i+vec3(1,0,0)),f.x),mix(h2(i+vec3(0,1,0)),h2(i+vec3(1,1,0)),f.x),f.y),mix(mix(h2(i+vec3(0,0,1)),h2(i+vec3(1,0,1)),f.x),mix(h2(i+vec3(0,1,1)),h2(i+vec3(1,1,1)),f.x),f.y),f.z); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float ly=nn(vec3(vO.x*1.2,vO.y*44.,vO.z*1.2)), gr=nn(vO*vec3(60.,160.,60.)); vec3 slate=mix(vec3(.018,.014,.028),vec3(.085,.060,.115),ly)*(.6+.8*gr);
        vec3 soil=mix(vec3(.012,.006,.016),vec3(.045,.016,.055),nn(vO*30.)); diffuseColor.rgb=mix(slate,soil,smoothstep(-.05,-.015,vO.y));`).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(roughness,1.,smoothstep(-.05,-.015,vO.y));').replace('#include <clearcoat_normal_fragment_begin>', '#include <clearcoat_normal_fragment_begin>').replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.clearcoat*=1.-smoothstep(-.05,-.015,vO.y); material.specularColor*=1.-.9*smoothstep(-.05,-.015,vO.y);'); };
  const o = new THREE.Mesh(g, m); o.receiveShadow = true; scene.add(o);
}
const GR = lite ? 60000 : 120000, FEETU = { foot: { value: [1, -1].map(s => new THREE.Vector4(s * FEET[0][0], FEET[0][1], s * ts, tc)) }, lift: { value: [1, 1] } };
const grass = (() => {
  const SG = 4, v = [], ix = []; for (let s = 0; s < SG; s++) v.push(-1, s / SG, 0, 1, s / SG, 0); v.push(0, 1, 0); for (let s = 0; s < SG - 1; s++) { const q = s * 2; ix.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } ix.push(SG * 2 - 2, SG * 2 - 1, SG * 2);
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(ix); g.instanceCount = GR;
  
  const m = new THREE.ShaderMaterial({ side: 2, uniforms: { ...LIGHTS, res: resU, uT: TIME, wind: { value: WIND }, tL: { value: wrt.depthTexture }, lm: { value: wmat }, keepN: { value: .62 }, tvC: TVL, ...FEETU }, vertexShader: `
    precision highp float; precision highp int; precision highp sampler2D; uniform vec2 res; uniform vec3 key,rim,wind; uniform float uT,keepN; uniform sampler2D tL; uniform mat4 lm; uniform vec4 foot[2]; uniform float lift[2]; varying vec3 vC,vN,vP; varying float vT;
    uvec3 pcg(uvec3 v){ v=v*1664525u+1013904223u; v.x+=v.y*v.z; v.y+=v.z*v.x; v.z+=v.x*v.y; v^=v>>16u; v.x+=v.y*v.z; v.y+=v.z*v.x; v.z+=v.x*v.y; return v; }
    float h2(vec2 p){ return fract(sin(dot(p,vec2(12.99,78.23)))*43758.5); } float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
    void main(){ uint id=uint(gl_InstanceID); vec3 a=vec3(pcg(uvec3(id,7u,19u)))/4294967295., b=vec3(pcg(uvec3(id,91u,3u)))/4294967295.;
      vec2 c=fract(vec2(id*3242174889u,id*2447445414u)/4294967296.)*2.-1.; vec2 xz=c*${(HALF - .012).toFixed(3)}+(a.xy-.5)*.012;
      float t=position.y, clump=ns(xz*7.), big=ns(xz*1.6+4.), H=mix(.045,.105,b.x)*mix(.70,1.25,clump);
      vec2 lean=(vec2(ns(xz*9.+3.),ns(xz*9.+31.))-.5)*1.1+(b.yz-.5)*.9; vec2 e=smoothstep(${(HALF - .10).toFixed(3)},${HALF.toFixed(3)},abs(c)*${HALF.toFixed(3)})*sign(c); lean+=e*1.1;
      float ao=1.; for(int s=0;s<2;s++){ vec2 f=foot[s].xy, ax=foot[s].zw, d=xz-f; float al=clamp(dot(d,ax),-.085,.085); d-=ax*al; float l=length(d); float dn=lift[s]; lean+=d/(l+.001)*smoothstep(.115,.055,l)*2.2*dn; H*=mix(1.,mix(.25,1.,smoothstep(.046,.066,l)),dn); ao*=mix(.30,1.,smoothstep(.05,.17,l)); }
      { vec2 r=abs(xz-vec2(-.72,-1.72)); H*=mix(1.,.42,smoothstep(1.05,.85,r.x)*smoothstep(1.02,.82,r.y)); r=abs(xz-vec2(1.95,-2.38)); H*=1.-smoothstep(.42,.36,r.x)*smoothstep(.42,.36,r.y); r=abs(xz-vec2(-2.49,1.01)); H*=1.-0.62*smoothstep(0.480,0.420,r.x)*smoothstep(1.730,1.670,r.y); r=abs(xz-vec2(-1.25,2.26)); H*=1.-0.62*smoothstep(0.800,0.740,r.x)*smoothstep(0.480,0.420,r.y); r=abs(xz-vec2(2.72,0.15)); H*=1.-0.9*smoothstep(0.240,0.180,r.x)*smoothstep(1.330,1.270,r.y); r=abs(xz-vec2(0.8,2.42)); H*=1.-1.0*smoothstep(0.670,0.610,r.x)*smoothstep(0.230,0.170,r.y); } float gw=sin(dot(xz,vec2(1.3,-1.1))*2.4-uT*2.1+ns(xz*2.)*3.)*.5+.5; vec2 w=wind.xz*.16*(.35+gw)+.05*vec2(sin(uT*3.+a.x*6.28),cos(uT*2.6+a.y*6.28)); lean+=w;
      float yaw=a.z*6.2832; vec3 sd=vec3(cos(yaw),0.,sin(yaw)), root=vec3(xz.x,-.012,xz.y);
      vec3 L=vec3(lean.x,1.,lean.y); float ll=length(lean); vec3 P=root+H*vec3(lean.x*t*t,t*(1.-.22*min(ll,1.6)*t),lean.y*t*t); vec3 Tn=normalize(vec3(2.*lean.x*t,1.-.44*min(ll,1.6)*t,2.*lean.y*t));
      vec3 N=normalize(cross(sd,Tn)); vec4 cp=projectionMatrix*viewMatrix*vec4(root,1.); float px=2.*max(cp.w,.05)/(projectionMatrix[1][1]*res.y), w0=mix(.0030,.0052,b.y)/keepN, wd=max(w0,px*1.0); 
      P+=sd*position.x*wd*.5*(1.-pow(t,1.7)); vN=N+sd*position.x*.55; vP=P; vT=t;
      vec3 q=(lm*vec4(P,1.)).xyz*.5+.5; float sh=0.; const vec2 o[5]=vec2[5](vec2(0.),vec2(-2.5,-1.),vec2(1.,-2.5),vec2(2.5,1.),vec2(-1.,2.5)); if(all(greaterThan(q.xy,vec2(.01)))&&all(lessThan(q.xy,vec2(.99)))){ for(int i=0;i<5;i++) sh+=step(q.z-.002,texture(tL,q.xy+o[i]/2048.).r); sh*=.2; } else sh=1.;
      vec3 base=mix(vec3(.060,.008,.14),vec3(.13,.018,.25),clump), tip=mix(vec3(.175,.035,.44),vec3(.29,.040,.40),smoothstep(.3,.75,big)); tip=mix(tip,vec3(.42,.22,.66),step(.92,b.z)*.7);
      vC=mix(base*.30,tip*(.75+.5*a.x),pow(t,1.15))*mix(.45,1.,ao)*mix(1.,.86+.3*gw,.7); vN=normalize(vN); vC*=1.; gl_Position=projectionMatrix*viewMatrix*vec4(P,1.); vT=mix(-1.-t,1.+t,.5)+t+sh*10.; }`,
    fragmentShader: `precision highp float; uniform vec3 key,rim,tvC; varying vec3 vC,vN,vP; varying float vT;
    void main(){ float sh=clamp(floor(vT/10.*5.+.001)/5.,0.,1.), t=clamp(vT-sh*10.,0.,1.); vec3 V=normalize(cameraPosition-vP), N=normalize(vN); if(!gl_FrontFacing) N=-N; N=normalize(N+vec3(0.,.55,0.));
      float k=max(0.,dot(N,key)), r=max(0.,dot(N,rim)); float tr=pow(max(0.,dot(-V,key)),3.)*.9, tr2=pow(max(0.,dot(-V,rim)),3.)*1.3; vec3 H1=normalize(key+V),H2=normalize(rim+V);
      vec3 c=vC*(vec3(.19,.145,.25)*(.35+.65*t)+vec3(2.5,2.35,2.2)*sh*(k*.85+tr*t)+vec3(.50,.40,.80)*(r*.7+tr2*t*.4));
      c+=t*(vec3(.10)*sh*pow(max(0.,dot(N,H1)),26.)+vec3(.03,.02,.05)*pow(max(0.,dot(N,H2)),22.)); { vec3 d=vec3(2.62,1.,.15)-vP; d.z=sign(d.z)*max(0.,abs(d.z)-.8); float l=length(d); c+=(vC+.02)*tvC*2.2*t*smoothstep(-.1,.5,2.6-vP.x)/(.35+l*l); } gl_FragColor=vec4(c,1.); }` });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; scene.add(o); return { g, m };
})();

/* ------------------------------------------------- a sky that never stops being painted
   12,000 brush strokes on a dome. Each has a serial number that decides everything about it, so the
   newest is always being pulled across older paint and the whole sky is repainted every two minutes. */
{
  const GRAD = `vec3 grad(float y){ vec3 c=mix(vec3(.075,.004,.020),vec3(.34,.010,.030),smoothstep(-.75,-.12,y)); c=mix(c,vec3(.86,.045,.040),smoothstep(-.24,-.05,y)); c=mix(c,vec3(.60,.016,.170),smoothstep(-.02,.09,y)); c=mix(c,vec3(.27,.020,.40),smoothstep(.07,.21,y)); c=mix(c,vec3(.115,.024,.40),smoothstep(.20,.44,y)); return mix(c,vec3(.045,.012,.20),smoothstep(.45,.95,y)); }`;
  const base = new THREE.Mesh(new THREE.SphereGeometry(62, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, transparent: true, uniforms: { uSk: SKYK, uCen: SKYC, uRad: SKYR }, vertexShader: 'varying vec3 d; uniform float uSk,uRad; uniform vec3 uCen; void main(){ d=position; gl_Position=projectionMatrix*viewMatrix*vec4(position*mix(uRad*1.02/62.,1.,uSk)+mix(uCen,cameraPosition,uSk),1.); }', fragmentShader: `varying vec3 d; ${GRAD} void main(){ gl_FragColor=vec4(grad(normalize(d).y)*.36,1.); }` })); base.renderOrder = -10; base.frustumCulled = false; scene.add(base);
  const NS = lite ? 5000 : 8000, g = new THREE.InstancedBufferGeometry(), v = [], ix = []; for (let i = 0; i <= 12; i++) v.push(i / 12, -1, 0, i / 12, 1, 0); for (let i = 0; i < 12; i++) { const q = i * 2; ix.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(ix); g.instanceCount = NS;
  const m = new THREE.ShaderMaterial({ side: 2, depthWrite: false, transparent: true, uniforms: { uT: TIME, uSk: SKYK, uCen: SKYC, uRad: SKYR }, vertexShader: `precision highp float; precision highp int; uniform float uT,uSk,uRad; uniform vec3 uCen; varying vec2 vU; varying vec3 vC; varying vec4 vS; varying float vRim;
    uvec3 pcg(uvec3 v){ v=v*1664525u+1013904223u; v.x+=v.y*v.z; v.y+=v.z*v.x; v.z+=v.x*v.y; v^=v>>16u; v.x+=v.y*v.z; v.y+=v.z*v.x; v.z+=v.x*v.y; return v; }
    ${GRAD}
    void main(){ float hd=floor(uT*60.)+13000.; float s=hd-${NS - 1}.+float(gl_InstanceID); uint k=uint(s); vec3 a=vec3(pcg(uvec3(k,5u,11u)))/4294967295., b=vec3(pcg(uvec3(k,71u,29u)))/4294967295.;
      float age=(uT*60.+13000.-s)/60.; vec2 q=vec2(k*3242174889u,k*2447445414u)/4294967296.; float y=mix(-.82,.99,q.y), az=q.x*6.2832, r=sqrt(max(0.,1.-y*y)); vec3 d=vec3(sin(az)*r,y,cos(az)*r);
      vec3 T=normalize(vec3(cos(az),0.,-sin(az))+1e-4), B=cross(d,T); float fl=.55*sin(az*2.+y*5.)+.5*sin(az*3.-y*7.+1.7)+(a.x-.5)*.55+(b.x>.93?1.1:0.); vec3 X=cos(fl)*T+sin(fl)*B, Y=cross(d,X);
      float W=mix(.016,.046,a.y*a.y*a.y), L=W*mix(4.5,8.5,a.z), u=position.x, bend=(b.y-.5)*1.1+.5*cos(az*2.+y*5.); float x=(u-.5)*L, yy=bend*(u-.5)*(u-.5)*L*1.3+position.y*W*(1.-.25*pow(abs(u*2.-1.),4.));
      vec3 P=normalize(d+X*x+Y*yy); vU=vec2(u,position.y); float g=clamp(age/(.7+a.z*1.3),0.,1.); vS=vec4(1.-(1.-g)*(1.-g),b.z*61.,exp(-age*.35),L/W);
      float yj=y+(b.z-.5)*.10; vec3 c=grad(yj); float l=.72+.62*a.x; c*=l; c=mix(c,c*vec3(1.5,.85,1.1)+vec3(.03,0.,.05),step(.86,b.y)); c=mix(c,vec3(1.05,.20,.045),step(.90,a.x)*smoothstep(.16,.0,abs(y-.02))*.75); c=mix(c,vec3(.44,.20,.80),step(.92,b.y)*smoothstep(.3,.6,y)*.6); { float sd=max(0.,dot(d,vec3(.472,.454,-.756))); c*=.35+.85*pow(sd,30.)+.26*pow(sd,6.); c+=vec3(.12,.06,.05)*pow(sd,60.)*(.5+a.x); } vC=c; vec3 C=mix(uCen,cameraPosition,uSk), W1=C+P*mix(uRad,60.,uSk), to=cameraPosition-C-d*mix(uRad,60.,uSk); float fc=dot(d,to)/length(to); gl_Position=fc>.30?vec4(0.,0.,-9.,1.):projectionMatrix*viewMatrix*vec4(W1,1.); vRim=smoothstep(-.1,.28,fc); }`,
    fragmentShader: `precision highp float; varying vec2 vU; varying vec3 vC; varying vec4 vS; varying float vRim; float h(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
    float bristle(float v){ return n(vec2(v*15.+vS.y,vU.x*vS.w*.33+vS.y))*.62+n(vec2(v*38.+vS.y,vU.x*vS.w*.6))*.38; }
    void main(){ float u=vU.x,v=vU.y, b=bristle(v), hgt=b; float edge=1.-abs(v); float a=smoothstep(.0,.22,edge+(b-.5)*.30); a*=smoothstep(-.02,.07,u-(b-.3)*.10); float tip=vS.x; a*=smoothstep(.0,.05,tip-u+(b-.62)*.13*step(tip,.999)+(1.-step(tip,.999))*(.02+(b-.75)*.22)); a*=mix(1.,smoothstep(.22,.55,b),smoothstep(.45,1.,u)*.8);
      float e=.035, g=(bristle(v+e)-bristle(v-e)); float rdg=smoothstep(.16,.02,edge)*.22; vec3 c=vC*(.80+.45*b); c*=1.-g*1.1; c+=vC*rdg+vec3(.05,.03,.05)*max(0.,-g-.12)*2.; c*=1.+.30*vS.z; gl_FragColor=vec4(max(c,0.),a*.96); }` });
  const o = new THREE.Mesh(g, m); o.renderOrder = -9; o.frustumCulled = false; scene.add(o);
}

/* ------------------------------------------------- the star: the Starpower logo, knitted, and the light of this world */
await paint('Hanging the star');
const starG = new THREE.Group(), STARP = STARD.clone().multiplyScalar(24); starG.position.copy(STARP); starG.lookAt(0, 1, 0); scene.add(starG); const starEyes = [];
{
  const S = .0195, px = (x, y) => [(x - 238) * S, (256 - y) * S]; // traced from the drawing: tip, notch, tip, notch
  const PG = [[257, 70], [274, 186], [377, 133], [298, 236], [417, 332], [300, 309], [299, 440], [246, 312], [161, 427], [185, 297], [53, 297], [187, 240], [130, 125], [211, 182]].map(p => px(...p)), OFF = [-14 * S, .5 * S];
  const dist = (x, y) => { let d = 1e9, c = false; for (let i = 0, j = PG.length - 1; i < PG.length; j = i++) { const [ax, ay] = PG[j], [bx, by] = PG[i], ex = bx - ax, ey = by - ay, h = clamp(((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey), 0, 1); d = Math.min(d, Math.hypot(x - ax - ex * h, y - ay - ey * h)); if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) c = !c; } return c ? d : -d; };
  const hill = (x, y) => { const q = clamp(dist(x, y) / 1.05, 0, 1); return .62 * Math.sqrt(1 - (1 - q) * (1 - q)); };
  const mat = inst => new THREE.ShaderMaterial({ side: 2, vertexShader: `attribute vec3 aY,aTint; varying vec3 vY,vT,vN; void main(){ vY=aY; vT=aTint; vec4 p=vec4(position,1.); vec3 n=normal; ${inst ? 'p=instanceMatrix*p; n=mat3(instanceMatrix)*n;' : ''} vN=normalize(n); gl_Position=projectionMatrix*modelViewMatrix*p; }`,
    fragmentShader: `precision highp float; varying vec3 vY,vT,vN; void main(){ float a=vY.x*${inst ? '15.' : '7.'}+vY.y*1.5, w=fwidth(a), tw=mix(pow(abs(sin(a)),.7),.72,smoothstep(.6,1.8,w)); float l=mix(.16,1.,clamp(vY.z,0.,1.))*(.50+.50*tw)*(.50+.50*clamp(vN.z,0.,1.)+.14*vN.y); gl_FragColor=vec4(vT*l*l*1.75,1.); }` });
  const mI = mat(true), mC = mat(false), WHITE = [1.0, .93, .82], INK = [.010, .007, .012];
  const knit = (inside, z, tint, ox, oy, sw, sh) => { const M = [], T = [], m = new THREE.Matrix4(); let r = 0; for (let y = -4.2; y < 4.2; y += sh, r++) for (let x = -4.2; x < 4.2; x += sw) { const X = x + (r % 2 ? 0 : 0), d = inside(X, y); if (d < .02) continue; const e = .03, gx = (z(X + e, y) - z(X - e, y)) / (2 * e), gy = (z(X, y + e) - z(X, y - e)) / (2 * e), N = V3(-clamp(gx, -1.6, 1.6), -clamp(gy, -1.6, 1.6), 1).normalize(), U = V3(1, 0, clamp(gx, -1.6, 1.6)).normalize(), V = V3().crossVectors(N, U); m.makeBasis(U.multiplyScalar(sw * 1.06), V.multiplyScalar(sh * 1.13), N.multiplyScalar(sw * .72)).setPosition(X + ox, y + oy, z(X, y)); M.push(m.clone()); const k = 1 + .13 * hash3(Math.round(X * 40), r, 3) + .08 * noise(X * 1.3, y * 1.3, 2); T.push(tint[0] * k, tint[1] * k, tint[2] * k); }
    const im = new THREE.InstancedMesh(stitchGeo(5, 7), mI, M.length); M.forEach((q, i) => im.setMatrixAt(i, q)); im.geometry.setAttribute('aTint', new THREE.InstancedBufferAttribute(new Float32Array(T), 3)); im.frustumCulled = false; starG.add(im); return im; };
  knit(dist, hill, WHITE, 0, 0, .112, .090); knit(dist, () => -.55, INK, OFF[0], OFF[1], .16, .13);
  { const sh = new THREE.Shape(PG.map(p => new THREE.Vector2(...p))), b = new THREE.MeshBasicMaterial({ color: new THREE.Color(.16, .13, .11), side: 2 }), k = new THREE.MeshBasicMaterial({ color: new THREE.Color(.006, .004, .008), side: 2 }); const f = new THREE.Mesh(new THREE.ShapeGeometry(sh), b); f.position.z = -.03; starG.add(f); const q = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: .52, bevelEnabled: false }), k); q.position.set(OFF[0], OFF[1], -.60); starG.add(q); }
  const cords = (parent, f) => { const n0 = cordP.length, i0 = cordI.length; f(); const ix = cordI.splice(i0).map(i => i - n0 / 3), g = new THREE.BufferGeometry(); for (const [n, a] of [['position', cordP], ['normal', cordN], ['aY', cordY], ['aTint', cordC]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a.splice(n0), 3)); g.setIndex(ix); const m = new THREE.Mesh(g, mC); m.frustumCulled = false; parent.add(m); };
  const loop = (o, z, wob) => PG.flatMap(([x, y], i) => { const [u, v] = PG[(i + 1) % PG.length], n = 9; return Array.from({ length: n }, (_, k) => { const t = k / n, b = Math.sin(Math.PI * t) * .035 * (i % 2 ? 1 : -1) * wob; return V3(mix(x, u, t) + o[0] + (v - y) * b, mix(y, v, t) + o[1] - (u - x) * b, z); }); });
  cords(starG, () => { cord(loop([0, 0], .16, .6), .092, INK, { closed: true, pitch: 6, sides: 8 }); cord(loop(OFF, -.50, .6), .070, INK, { closed: true, pitch: 6, sides: 8 }); });
  for (const [x, y] of [[227.5, 232], [257, 232]]) { const [a, b] = px(x, y), e = new THREE.Group(); e.position.set(a, b, hill(a, b) + .06); e.rotation.z = -.10; starG.add(e); starEyes.push(e); cords(e, () => { for (let r = .07; r < 1.01; r += .155) cord(Array.from({ length: 26 }, (_, k) => { const q = k / 26 * 6.28318; return V3(Math.cos(q) * .115 * r, Math.sin(q) * .40 * r, .05 * (1 - r)); }), .030, INK, { closed: true, pitch: 6, sides: 6 }); }); const bk = new THREE.Mesh(new THREE.CircleGeometry(1, 32), new THREE.MeshBasicMaterial({ color: 0x010001 })); bk.scale.set(.12, .41, 1); bk.position.z = -.01; e.add(bk); }
  /* the air round it */
  const hz = new THREE.Mesh(new THREE.PlaneGeometry(46, 46), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: TIME }, vertexShader: 'varying vec2 p; void main(){ p=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 p; uniform float uT; void main(){ float r=length(p), a=atan(p.y,p.x); float s=1.+.10*cos(a*7.+.4)+.03*sin(uT*.7); vec3 c=vec3(1.,.80,.62)*.20*exp(-r*r/(9.5*s))+vec3(1.,.42,.50)*.075*exp(-r/(3.6*s))+vec3(.62,.22,.75)*.030*exp(-r/8.); gl_FragColor=vec4(c*smoothstep(23.,14.,r),1.); }' })); hz.position.z = -1.2; hz.renderOrder = -8; starG.add(hz);
}
function starStep(t) { starG.lookAt(0, 1, 0); starG.rotateZ(.030 * Math.sin(t * .31)); starG.rotateY(.05 * Math.sin(t * .23 + 1)); starG.position.y = STARP.y + .16 * Math.sin(t * .27); const b = t % 7.3, q = b < .22 ? 1 - .92 * Math.sin(b / .22 * Math.PI) : 1; for (const e of starEyes) e.scale.y = q; }
/* ------------------------------------------------- lens: depth of field, soft bloom, film tone */
const RT = (s = 0, depth = false) => { const o = { type: THREE.HalfFloatType, samples: s }; if (depth) o.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType); return new THREE.WebGLRenderTarget(4, 4, o); };
const rtA = RT(4, true), rtB = RT(), rtC = RT(), rtD = RT(), fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), fsGeo = new THREE.BufferGeometry(); fsGeo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
const FS = (f, u) => { const m = new THREE.Mesh(fsGeo, new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: u, vertexShader: 'varying vec2 uv0; void main(){ uv0=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: 'precision highp float; varying vec2 uv0;\n' + f })); m.frustumCulled = false; const s = new THREE.Scene(); s.add(m); return { s, u, m }; };
const lens = { F: { value: 4 }, A: { value: .011 } };
const passDof = FS(`uniform sampler2D tC,tZ; uniform vec2 px; uniform float F,A,cot,nr,fr,MR; 
  float dep(vec2 u){ float z=texture2D(tZ,u).r; return nr*fr/(fr-z*(fr-nr)); } float coc(float z){ return clamp(A*cot*abs(1./F-1./z)/px.y,0.,MAXR/px.y); }
  void main(){ float z=dep(uv0), c0=coc(z); vec4 col=texture2D(tC,uv0); float tot=1.; if(!(dot(col,vec4(1.))>=0.&&dot(col,vec4(1.))<1e4)){ col=vec4(0.); tot=.001; } col=min(col,vec4(6.)); float R=MAXR/px.y, rs=R*R/(2.*17.), r=rs*.5; float a=fract(sin(dot(gl_FragCoord.xy,vec2(12.99,78.23)))*43758.5)*.6;
    for(int i=0;i<64;i++){ if(r>R) break; a+=2.39996; float rr0=r; r+=rs/r; vec2 u=uv0+vec2(cos(a),sin(a))*rr0*px; float sz=dep(u), sc=coc(sz); if(sz>z) sc=min(sc,c0*2.); float m=smoothstep(rr0-.7,rr0+.7,sc); vec4 s=texture2D(tC,u); float ss=dot(s,vec4(1.)); if(!(ss>=0.&&ss<1e4)) continue; s=min(s,vec4(6.)); col+=mix(col/tot,s,m); tot+=1.; }
    col/=tot; if(!(col.r>=0.)) col=vec4(0.); gl_FragColor=col; }`.replaceAll('MAXR', 'MR'), { tC: { value: rtA.texture }, tZ: { value: rtA.depthTexture }, px: { value: new THREE.Vector2() }, F: lens.F, A: lens.A, cot: { value: 1 }, nr: { value: .05 }, fr: { value: 100 }, MR: { value: .0125 } });
const passDown = FS(`uniform sampler2D tC; uniform vec2 px; void main(){ vec3 c=vec3(0.); for(int i=0;i<4;i++){ vec3 s=texture2D(tC,uv0+(vec2(float(i&1),float(i>>1))-.5)*px*2.).rgb; c+=max(s-1.0,0.)/(1.+max(s.r,max(s.g,s.b))*.15); } gl_FragColor=vec4(c*.25,1.); }`, { tC: { value: rtB.texture }, px: { value: new THREE.Vector2() } });
const passBlur = FS(`uniform sampler2D tC; uniform vec2 d; void main(){ vec3 c=vec3(0.); float w=0.; for(int i=-8;i<=8;i++){ float k=exp(-float(i*i)/26.); c+=texture2D(tC,uv0+d*float(i)).rgb*k; w+=k; } gl_FragColor=vec4(c/w,1.); }`, { tC: { value: null }, d: { value: new THREE.Vector2() } });
const passOut = FS(`uniform sampler2D tC,tB; uniform float uT,air,open,asp; float ch(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); } float cn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(ch(i),ch(i+vec2(1,0)),f.x),mix(ch(i+vec2(0,1)),ch(i+vec2(1,1)),f.x),f.y); } float cf(vec2 p){ float s=0.,a=.5; for(int i=0;i<5;i++){ s+=a*cn(p); p=p*2.03+7.1; a*=.5; } return s; } float part(){ if(open>=1.) return 1.; vec2 p=(uv0-.5)*vec2(asp,1.)*2.; float n=cf(p*mix(2.6,.8,open)+cf(p*mix(1.6,.5,open)+uT*.05)*1.2+4.)*.9+length(p)*.16; return smoothstep(0.,.42,open*1.65-n); } void main(){ float al=clamp(texture2D(tC,uv0).a,0.,1.); vec3 c=texture2D(tC,uv0).rgb+texture2D(tB,uv0).rgb*.30; vec2 q=uv0-.5; c*=1.-dot(q,q)*.55*air; gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    gl_FragColor.rgb+=(fract(sin(dot(gl_FragCoord.xy+fract(uT)*61.,vec2(12.99,78.23)))*43758.5)-.5)*.022*al; gl_FragColor.a=al; gl_FragColor*=part(); }`, { tC: { value: rtB.texture }, tB: { value: rtC.texture }, uT: TIME, air: SKYK, open: OPEN, asp: ASP });
function resize() {
  const w = VW(), hh = VH(); renderer.setPixelRatio(ratio); renderer.setSize(w, hh, false); camera.aspect = w / hh; camera.updateProjectionMatrix();
  const W = Math.max(2, Math.floor(w * ratio)), Hh = Math.max(2, Math.floor(hh * ratio)); resU.value.set(W, Hh); rtA.setSize(W, Hh); rtB.setSize(W, Hh); rtC.setSize(W >> 2, Hh >> 2); rtD.setSize(W >> 2, Hh >> 2); passDof.u.px.value.set(1 / W, 1 / Hh); passDown.u.px.value.set(1 / W, 1 / Hh);
}

function draw() {
  camera.updateMatrixWorld(); scene.updateMatrixWorld(); renderer.setRenderTarget(rtA); renderer.setClearAlpha(0); renderer.render(scene, camera); renderer.setClearAlpha(1); 
  passDof.u.cot.value = camera.projectionMatrix.elements[5] * .5; 
  renderer.setRenderTarget(rtB); renderer.render(passDof.s, fsCam); renderer.setRenderTarget(rtC); renderer.render(passDown.s, fsCam);
  for (let i = 0; i < 2; i++) { passBlur.u.tC.value = rtC.texture; passBlur.u.d.value.set((1 + i * 1.6) / rtC.width, 0); renderer.setRenderTarget(rtD); renderer.render(passBlur.s, fsCam); passBlur.u.tC.value = rtD.texture; passBlur.u.d.value.set(0, (1 + i * 1.6) / rtC.height); renderer.setRenderTarget(rtC); renderer.render(passBlur.s, fsCam); }
  renderer.setRenderTarget(null); renderer.render(passOut.s, fsCam); 
}

/* ===== the WVY mascot at the computer: two arms on real targets, keys that go down, a cursor that goes where the mouse goes ===== */
await paint('Seating the star');
// soft yarn against hard things: whatever would sink into the desk is pushed up and lies flat on it
const deskInv = { value: new THREE.Matrix4() }, deskMat = { value: new THREE.Matrix4() }, pressed = s => { Object.assign(s.uniforms, { deskInv, deskMat }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform mat4 deskInv,deskMat;').replace('#include <project_vertex>', `vec4 dq=deskInv*modelMatrix*vec4(transformed,1.); float inD=smoothstep(.250,.285,dq.z)*step(abs(dq.x),.79)*step(.655,dq.y); dq.y=mix(dq.y,max(dq.y,${(DT0 + .002).toFixed(3)}+.12*max(0.,dq.y-.655)),inD); vec4 mvPosition=viewMatrix*deskMat*dq; gl_Position=projectionMatrix*mvPosition;`); };
const MS = .30, star = createMascot({ lite }), SITY = .825 + .52 * MS, FACE = { yaw: 0, pitch: .06, roll: 0, ex: 0, ey: 0, happy: 0, shout: 0 }; for (const [w, h, y, c] of [[.44, .15, .535, 'vec3(.30,.01,.12),vec3(.62,.03,.26)'], [.38, .14, .675, 'vec3(.10,.02,.30),vec3(.30,.08,.70)']]) put(deskG, rbox(w, h, w - .02, .06, 8), proc({ color: 0xffffff, roughness: .9, sheen: 1, sheenRoughness: .35, sheenColor: new THREE.Color(.9, .3, .8) }, 'float w=fb(vO*14.); diffuseColor.rgb=mix(' + c + ',.5+.5*w);'), 0, y, .02);
chairG.position.set(SEAT.x, 0, SEAT.z); chairG.rotation.y = SEAT.yaw; star.object.scale.setScalar(MS); star.object.position.set(0, SITY, .125); deskG.add(star.object); deskMat.value.copy(deskG.matrixWorld); deskInv.value.copy(deskG.matrixWorld).invert(); const bodyN = star.object.getObjectByName('body'), rootN = star.object.getObjectByName('root'); star.object.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; if (o.isSkinnedMesh) o.material.onBeforeCompile = pressed; } });
{ const c = new THREE.Mesh(new THREE.SphereGeometry(.36, 16, 12), new THREE.MeshBasicMaterial({ side: 2 })); c.position.copy(new THREE.Vector3(0, .85, 0).applyMatrix4(deskG.matrixWorld)); c.updateMatrixWorld(); lscene.add(c); }
const soft = new THREE.PointLight(0xfff0f6, .9, 3.2, 1.6); soft.position.set(-.55, 1.75, .75); deskG.add(soft);
const keyAt = k => V3(KB.x + (k.x - KB.x) * 1.28, KB.y, KB.z + (k.z - KB.z) * 1.28), keyOf = c => KEYS.find(k => k.c === c.toLowerCase()) || KEYS[12 + (c.charCodeAt(0) * 7) % 21], T0 = V3(), d3 = V3(), im = new THREE.Matrix4(), toDesk = new THREE.Matrix4();
const thick = f => MS * (.34 * (1 - f) + .10), solid = (x, z, own) => { // how high the desk and the things on it reach at one spot
  if (z < .19 || z > 1.09 || Math.abs(x) > .80) return -9; let h = DT0; if (Math.abs(x - KB.x) < .285 && Math.abs(z - KB.z) < .105) h = KB.y + .012; if (!own && Math.hypot(x - mouseG.position.x, z - mouseG.position.z) < .10) h = DT0 + .055; if (Math.hypot(x - TRAY.x, z - TRAY.z) < .11) h = DT0 + .06; if (z > .80 && Math.abs(x) < .36) h = SCR.y + .25; return h; };
const limb = (i, x, y, z, own) => ({ i, P: [i > 3 ? -.4 : .4, 1.4, .85], at: V3(x, y, z), to: V3(x, y, z), up: 0, own }), arms = [limb(2, .16, .84, .42), limb(5, -.34, .84, .42, true)], legs = [limb(3, .14, .50, .21), limb(4, -.14, .50, .24)];
/* bend one point of the star until its tip is where the hand should be, while the rest of it stays above the desk (or below it, for the legs) */
const spotOn = (a, f, P) => star.rigPoint(a.i, f, P).applyMatrix4(toDesk), JR = [];
function reach(a, T, leg) { const P = a.P, e = .012, FS = [.35, .5, .65, .8, 1]; for (let q = 0; q < 5; q++) { JR.length = 0; const p0 = spotOn(a, .97, P), shift = [0, 1, 2].map(k => { const Q = P.slice(); Q[k] += e; return Q; }), tip = shift.map(Q => spotOn(a, .97, Q)); for (const c of ['x', 'y', 'z']) JR.push([T[c] - p0[c], ...tip.map(t => (t[c] - p0[c]) / e)]); JR.push([(.85 - P[2]) * .04, 0, 0, .04]);
    for (const f of FS) { const s0 = spotOn(a, f, P), w = thick(f), lim = leg ? s0.z > .16 ? .655 - w : 9 : solid(s0.x, s0.z, a.own) + w, over = leg ? Math.min(0, lim - s0.y) : Math.max(0, lim - s0.y); if (over) JR.push([over * 5, ...shift.map(Q => (spotOn(a, f, Q).y - s0.y) / e * 5)]); }
    const A = [[.004, 0, 0], [0, .004, 0], [0, 0, .004]], b = [0, 0, 0]; for (const [res, ...J] of JR) for (let i = 0; i < 3; i++) { b[i] += J[i] * res; for (let k = 0; k < 3; k++) A[i][k] += J[i] * J[k]; }
    const det = m => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]), D = det(A); if (Math.abs(D) < 1e-12) break; for (let k = 0; k < 3; k++) P[k] += clamp(det(A.map((row, i) => row.map((v, c) => c === k ? b[i] : v))) / D, -.35, .35); P[0] = clamp(P[0], -2.2, 2.2); P[1] = clamp(P[1], -.6, 3); P[2] = clamp(P[2], .55, 1.75); } }

/* what is on his screen */
const OS = { cx: .7, cy: .85, tx: .7, ty: .85, file: null, open: 0, dirty: true, t: 0, press: 0 }, g2 = scrC.getContext('2d'), wall = mk(); let turns = [], typed = '', busy = false, talk = '', typedN = 0, mood = 0, idleT = 4, plan = [], hot = 0, act = null, listen = 0, nod = 0;
{ wall.width = 1280; wall.height = 800; const c = wall.getContext('2d'), g = c.createLinearGradient(0, 0, 0, 800); g.addColorStop(0, '#2a0f6e'); g.addColorStop(.45, '#8a1590'); g.addColorStop(1, '#e0263a'); c.fillStyle = g; c.fillRect(0, 0, 1280, 800); c.lineCap = 'round'; for (let i = 0; i < 360; i++) { const y = rnd() * 800, x = rnd() * 1280, t = clamp(y / 800 + (rnd() - .5) * .2, 0, 1), q = [mix(48, 235, t), mix(18, 42, t), mix(128, 62, t)].map(v => v * mix(.75, 1.3, rnd()) | 0); c.strokeStyle = `rgba(${q},.55)`; c.lineWidth = mix(6, 34, rnd()); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 90, y - 60 * Math.sin(x * .01), x + 200, y + 30 * Math.cos(x * .008)); c.stroke(); } }
const FONT = s => `800 ${s}px ui-rounded,"SF Pro Rounded",Nunito,system-ui,sans-serif`, wrapT = (c, s, w) => { const o = []; for (const p of String(s).split('\n')) { let l = ''; for (const q of p.split(' ')) { const t = l ? l + ' ' + q : q; if (c.measureText(t).width > w && l) { o.push(l); l = q; } else l = t; } o.push(l); } return o; }, CUT = s => String(s || '').replace(/```[\s\S]*$/, '').trim();
const SENDXY = [1160 / 1280, 722 / 800], FILEXY = { x: .3, y: .6 };
function drawScreen() { const c = g2, box = (x, y, w, h, r, f, s, lw = 5) => { c.beginPath(); c.roundRect(x, y, w, h, r); if (f) { c.fillStyle = f; c.fill(); } if (s) { c.strokeStyle = s; c.lineWidth = lw; c.stroke(); } }; c.drawImage(wall, 0, 0);
  box(90, 40, 1100, 720, 34, '#f4f1f6', '#141318', 8); c.font = FONT(30); c.fillStyle = '#111'; c.fillText('WVY', 130, 92);
  c.font = FONT(28); const L = wrapT(c, typed.replace(/\s+/g, ' ').slice(-150) || (busy ? '' : 'Message'), 860).slice(-2), ch = 40 + L.length * 36, cy = 740 - ch; box(120, cy, 1040, ch, 30, '#fff', '#141318', 5); c.fillStyle = typed ? '#111' : '#8d8994'; L.forEach((l, i) => c.fillText(l, 150, cy + 46 + i * 36)); c.beginPath(); c.arc(SENDXY[0] * 1280 - 28, 740 - 38, 25, 0, 7); c.fillStyle = OS.press > .1 ? '#ff4f6d' : '#141318'; c.fill(); c.fillStyle = '#fff'; c.font = FONT(30); c.textAlign = 'center'; c.fillText('↑', SENDXY[0] * 1280 - 28, 713); c.textAlign = 'left';
  c.save(); c.beginPath(); c.rect(100, 112, 1080, cy - 124); c.clip(); let y = cy - 24; const rows = []; for (const t of turns) { rows.push([0, t.q]); if (t.a) { rows.push([1, CUT(t.a)]); const m = /<title>([^<]+)/i.exec(t.a); if (m) rows.push([2, m[1]]); } }
  for (const [me, s] of rows.reverse()) { c.font = FONT(26); const l = wrapT(c, s, 640).slice(0, 7), h = l.length * 33 + 30, w = Math.max(...l.map(q => c.measureText(q).width)) + 44, x = me ? 1150 - w : 130; if (me === 2) { FILEXY.x = (x + w / 2) / 1280; FILEXY.y = (y - h / 2) / 800; } box(x, y - h, w, h, 22, me === 2 ? '#ff4f6d' : me ? '#141318' : '#fff', '#141318', 4); c.fillStyle = me ? '#fff' : '#111'; l.forEach((q, i) => c.fillText(q, x + 22, y - h + 40 + i * 33)); y -= h + 18; if (y < 110) break; } c.restore();
  if (OS.open > 0) { const e = 1 - (1 - OS.open) ** 3, w = mix(120, 1280, e), h = mix(60, 800, e), x = mix(FILEXY.x * 1280 - 60, 0, e), yy = mix(FILEXY.y * 800 - 30, 0, e); box(x, yy, w, h, mix(20, 0, e), '#120a24'); if (e > .8) { c.font = FONT(38); c.fillStyle = '#fff'; c.textAlign = 'center'; c.fillText(OS.file || '', 640, 410); c.textAlign = 'left'; } }
  if (OS.open < 1) { const x = OS.cx * 1280, q = OS.cy * 800; c.beginPath(); c.moveTo(x, q); c.lineTo(x, q + 40); c.lineTo(x + 10, q + 31); c.lineTo(x + 18, q + 47); c.lineTo(x + 26, q + 43); c.lineTo(x + 18, q + 28); c.lineTo(x + 31, q + 27); c.closePath(); c.fillStyle = '#fff'; c.fill(); c.strokeStyle = '#000'; c.lineWidth = 3; c.stroke(); } scrT.needsUpdate = true; }

function chatMsg(m) { if ('listen' in m) { listen = m.listen; if (m.listen) nod = 1; return; } if ('open' in m) { if (m.open) plan.push(['mouse'], ['click'], ['open', m.open]); else { OS.file = null; OS.open = 0; plan = []; OS.dirty = true; } return; }
  if (m.turns) { turns = m.turns.slice(-6); OS.dirty = true; } const was = busy; busy = !!m.busy; if (busy && !was) { typedN = 0; talk = ''; act = null; plan = []; } const t = m.text || ''; if (busy) { if (t.length < talk.length) typedN = 0; talk = t; } else if (was) { act = null; plan.push(['mouse', ...SENDXY], ['click'], ['sent']); } }
const mousePos = () => V3(MOUSE.x - (OS.cx - .5) * .15, DT0 + .0035, MOUSE.z - (OS.cy - .5) * .11), glide = (x, y, dt, v = 6) => { const q = 1 - Math.exp(-dt * v); OS.cx += (x - OS.cx) * q; OS.cy += (y - OS.cy) * q; OS.dirty = true; return Math.hypot(OS.cx - x, OS.cy - y); };
const REACH = [KEYS.filter(k => k.c.trim() && keyAt(k).x > .13), KEYS.filter(k => k.c.trim() && keyAt(k).x < -.05)], STROKE = .30, pinkKey = new THREE.Color(1, .16, .36), plainKey = new THREE.Color(1, 1, 1), keyC = new THREE.Color(); KEYS.forEach((k, i) => keyI.setColorAt(i, plainKey));
function deskStep(dt, t) { const [L, M] = arms; let mouse = true, press = 0;
  if (plan.length) { const q = plan[0]; q.t = (q.t || 0) + dt; if (q[0] === 'mouse') { const [x, y] = q.length > 1 ? [q[1], q[2]] : [FILEXY.x, FILEXY.y]; if (M.at.distanceTo(M.to) < .05 && glide(x, y, dt, 7) < .012 || q.t > 2.2) { OS.cx = x; OS.cy = y; plan.shift(); } }
    else if (q[0] === 'click') { press = q.t < .13 ? 1 : 0; OS.dirty = true; if (q.t > .28) plan.shift(); } else if (q[0] === 'sent') { typed = talk = ''; typedN = 0; OS.dirty = true; FACE.happy = 1.6; plan.shift(); } else { OS.file = q[1]; OS.open = Math.max(.001, OS.open); plan.shift(); } }
  else if (busy) { // a little mouse work, then a burst on the keys with both hands, and round again
    if (!act) act = { mouse: true, t: 0, T: 1.3 + rnd() * 1.1, x: .25 + rnd() * .5, y: .25 + rnd() * .5, hop: 0, click: .75 };
    act.t += dt; if (act.mouse) { act.hop -= dt; if (act.hop < 0) { act.hop = .38 + rnd() * .45; act.x = .12 + rnd() * .74; act.y = .14 + rnd() * .66; } if (M.at.distanceTo(M.to) < .06) glide(act.x, act.y, dt, 5); press = act.t > act.T * act.click && act.t < act.T * act.click + .13 ? 1 : 0; if (press) OS.dirty = true; if (act.t > act.T) act = { t: 0, n: 0, N: 16 + Math.floor(rnd() * 16), next: 0, hands: [null, null] }; }
    else { mouse = false; act.next -= dt; if (act.next <= 0 && act.n < act.N) { const h = act.n++ % 2, txt = talk || 'let me think about that', c = txt[Math.min(txt.length - 1, typedN)] || ' ', half = REACH[h], want = keyOf(c), k = half.includes(want) ? want : half[Math.floor(rnd() * half.length)]; act.hands[h] = { k, t: 0 }; (h ? M : L).to.copy(keyAt(k)); act.next = STROKE / 2 * mix(.9, 1.35, rnd()); if (typedN < talk.length) typedN = Math.min(talk.length, typedN + 1 + Math.floor((talk.length - typedN) / 14)); typed = talk.slice(0, typedN); OS.dirty = true; }
      act.hands.forEach((s, h) => { if (!s) return; s.t += dt; const u = s.t / STROKE, a = h ? M : L; a.up = u < .55 ? .034 * Math.sin(Math.min(1, u / .55) * Math.PI) + .016 * (1 - u / .55) : 0; if (u > .5 && u < .8) s.k.d += (1 - s.k.d) * (1 - Math.exp(-dt * 60)); if (u > 1) a.up = .016; }); if (act.n >= act.N && act.hands.every(s => !s || s.t > STROKE)) act = null; } }
  const mp = mousePos(); mouseG.position.copy(mp); mouseG.children[1].position.y = .0268 - .003 * press; OS.press += (press - OS.press) * .5;
  if (mouse) { M.to.set(mp.x + .012, DT0 + .058 - .006 * press, mp.z - .025); M.up = 0; if (!act || act.mouse) { L.to.copy(keyAt(keyOf('w'))); L.up = .012 + .004 * Math.sin(t * 1.3); } }
  if (OS.file && OS.open < 1) { OS.open = Math.min(1, OS.open + dt * 2.6); OS.dirty = true; }
  let moved = false; KEYS.forEach((q, i) => { if (q.d < .004) return; const held = act?.hands?.some(s => s && s.k === q && s.t > STROKE * .5 && s.t < STROKE * .8); if (!held) q.d *= Math.exp(-dt * 16); if (q.d < .01) q.d = 0; keyI.setColorAt(i, keyC.copy(plainKey).lerp(pinkKey, q.d)); moved = true; }); if (moved) { drawKeys(); keyI.instanceColor.needsUpdate = true; }
  const typing = busy && act && !act.mouse;
  // the body: it bobs with the typing, leans in, and looks round at you when nothing is going on
  hot += ((typing ? 1 : 0) - hot) * (1 - Math.exp(-dt * 4)); nod *= Math.exp(-dt * 7); idleT -= dt; if (busy || plan.length) { idleT = 1.4; mood = 0; } else if (listen) { mood = 1; idleT = 2.5; } else if (idleT < 0) { mood = mood ? 0 : 1; idleT = mood ? 3 + rnd() * 3 : 3 + rnd() * 5; } FACE.happy = Math.max(0, FACE.happy - dt);
  const k = 1 - Math.exp(-dt * 4.2), hc = d3.copy(camera.position).applyMatrix4(im.copy(deskG.matrixWorld).invert()), yaw = mood ? clamp(Math.atan2(hc.x, hc.z), -.5, .5) : -.03; FACE.yaw += (yaw - FACE.yaw) * k; FACE.pitch += ((mood ? -.02 : .08 + .03 * hot) + .10 * nod - FACE.pitch) * k; FACE.roll += ((mood ? .09 * Math.sign(yaw) : .05 * Math.sin(t * 1.1) + .03 * hot * Math.sin(t * 11)) - FACE.roll) * k; FACE.ex += ((mood ? 0 : plan.length ? -.05 : .04 * Math.sin(t * .9)) - FACE.ex) * k; FACE.ey += ((mood ? .02 : -.06) - FACE.ey) * k;
  const p = star.rest(); star.add(p, 0, .10 * Math.sin(t * 1.7) + .10 * hot * Math.sin(t * 9), .12 * hot * Math.sin(t * 13)); star.add(p, 1, .06 * Math.sin(t * 1.4)); star.add(p, 6, -.06 * Math.sin(t * 1.4)); p.sq = 1 + .012 * Math.sin(t * 2.2) + .012 * hot * Math.sin(t * 17); p.yaw = FACE.yaw; p.pitch = FACE.pitch; p.roll = FACE.roll; p.ex = FACE.ex; p.ey = FACE.ey; p.happy = FACE.happy > 0 ? 1 : 0; const b = t % 4.7; p.eye = b < .16 ? 1 - .92 * Math.sin(b / .16 * Math.PI) : 1;
  bodyN.position.set(0, 0, 0); bodyN.quaternion.setFromEuler(new THREE.Euler(p.pitch, p.yaw, p.roll, 'YXZ')); star.object.updateMatrixWorld(true); toDesk.copy(deskG.matrixWorld).invert().multiply(bodyN.matrixWorld);
  for (const a of arms) { const far = a.at.distanceTo(a.to); a.at.lerp(a.to, 1 - Math.exp(-dt * (typing ? 26 : 12))); T0.copy(a.at); const own = a === M && mouse; T0.x += own ? .02 : 0; T0.y = Math.max(T0.y + (own ? 0 : a.up) + Math.min(.05, far * .35), solid(T0.x, T0.z, a.own) + (own ? 0 : .010)) + thick(1) * .8; reach(a, T0); p.a[a.i] = a.P.slice(); }
  legs.forEach((a, n) => { T0.copy(a.to); T0.z += .014 * Math.sin(t * 1.6 + n * 2.4); reach(a, T0, true); p.a[a.i] = a.P.slice(); });
  star.pose(p); bodyN.position.set(0, 0, 0); rootN.position.y = 0;
  OS.t += dt; if (OS.dirty && OS.t > .09) { OS.t = 0; OS.dirty = false; drawScreen(); } screenMat.uniforms.on.value = 1;
}
setTV(4); TV.on = 1; let clock = 0; for (let i = 0; i < 40; i++) deskStep(1 / 30, i / 30); drawKeys(); drawScreen(); scene.updateMatrixWorld(true); twins(); renderer.setRenderTarget(wrt); renderer.clear(); renderer.render(lscene, wcam); // the furniture never moves, so its shadow on the grass is drawn once
const A3 = v => [v.x, v.y, v.z], onD = (x, y, z) => A3(V3(x, y, z).applyMatrix4(deskG.matrixWorld)), NEAR = [{ r: .25, h: .9, p: () => onD(0, .9, .1) }, { r: .4, h: 1.5, p: () => onD(0, .85, 0) }, { r: .25, h: .9, p: () => onD(.02, SCR.y, SCR.z) }, { r: .3, h: 1.5, p: () => [1.95, 1.05, -2.1] }, { r: .5, h: 1.8, p: () => [2.7, .8, .15] }, { r: .35, h: 1.1, p: () => [.8, .45, 2.35] }, { r: .5, h: 1.9, p: () => [-2.4, .5, .9] }];
const FOCB = [...OBST, { lo: [-3.05, -.4, -3.05], hi: [3.05, .04, 3.05] }], SOLID = [...OBST, { lo: [-.75, 0, -2.52], hi: [.09, .78, -.92] }, { lo: [-.28, .78, -2.08], hi: [-.02, 1.34, -1.38] }, { lo: [-1.45, 0, -2.1], hi: [-.75, 1.5, -1.3] }], rover = makeRover({ block: p => { for (const b of SOLID) { const g = .13; let k = -1, best = 9, dir = 0, n = 0; for (let i = 0; i < 3; i++) { const lo = p[i] - b.lo[i] + g, hi = b.hi[i] + g - p[i]; if (lo > 0 && hi > 0) n++; const m = Math.min(lo, hi); if (m < best) { best = m; k = i; dir = lo < hi ? -1 : 1; } } if (n === 3) p[k] += dir * best; } }, reach: 1.7, far: 7.5, top: 6, floor: (x, z) => Math.max(Math.abs(x), Math.abs(z)) < HALF + .1 ? .12 : -1.4, things: () => NEAR, sight: (o, d) => { let z = 14; const O = V3(...o), D = V3(...d); for (const b of FOCB) z = Math.min(z, rayHit(O, D, b)); return ballsHit(o, d, NEAR, z); } });
function rayHit(o, d, b) { let a = 0, e = 1e9; for (const [k, i] of [['x', 0], ['y', 1], ['z', 2]]) { const v = 1 / (d[k] || 1e-9); let p = (b.lo[i] - o[k]) * v, q = (b.hi[i] - o[k]) * v; if (p > q) [p, q] = [q, p]; a = Math.max(a, p); e = Math.min(e, q); } return a <= e && a > 0 ? a : 1e9; }
let refit = true, nth = 0; const pace = new Pace(lite ? 5.5e5 : 9e5), fit = () => { ratio = pace.ratio(vw, vh, Math.min(vdp, 1.6)); resize(); };
return {
  size(w, h, dp) { vw = w; vh = h; vdp = dp; refit = true; }, chat: chatMsg,
  frame(m) { if (m.box && (m.box[2] !== vw || m.box[3] !== vh)) { vw = m.box[2]; vh = m.box[3]; refit = true; } if (refit) { refit = false; fit(); } OPEN.value = m.open ?? 1; ASP.value = vw / vh; const dt = Math.min(m.dt, .1);
    let o = null; if (m.enter) rover.enter(m.enter); if (m.input) { o = rover.step(m.dt, { ...m.input, aspect: vw / vh }); camera.position.fromArray(o.pos); camera.quaternion.fromArray(o.q); camera.fov = o.fov; } else { camera.position.fromArray(m.pos); camera.quaternion.fromArray(m.q); camera.fov = m.fov; }
    const l = camera.position.length(); camera.near = Math.max(.04, (l - 9) * .6); camera.far = 100 + l * 1.4; if (m.view) { camera.aspect = m.view[0] / m.view[1]; camera.setViewOffset(...m.view, vw, vh); } else { camera.clearViewOffset(); camera.aspect = vw / vh; camera.updateProjectionMatrix(); } passDof.u.nr.value = camera.near; passDof.u.fr.value = camera.far;
    clock += dt; TIME.value = clock; const s = .35 + .3 * Math.sin(clock * .43); WIND.set(s * 1.1, 0, -.6 * s); deskStep(dt, clock); starStep(clock); tvStep(dt, clock); smokeStep(dt); emberL.intensity = .05 * Math.max(0, EMB.value - .2);
    renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = nth++ % 3 === 0; lens.F.value = o ? o.focus : m.focus; lens.A.value = .011 * (o ? o.ap : m.ap ?? 1); draw();
    if (pace.frame(m.dt, m.steady)) refit = true;
    return o ? { pos: o.pos, q: o.q, fov: o.fov, focus: o.focus, ap: o.ap, want: o.want, auto: o.auto } : null; } };
}
