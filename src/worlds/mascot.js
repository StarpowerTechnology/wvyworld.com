// The WVY mascot from the wvy-mascot repo (stitched yarn, 37 bones), posed by hand every frame. Built from that repo's source.
export function mascotKit(THREE){
const mergeGeometries=list=>{ const names=Object.keys(list[0].attributes), n=list.reduce((s,g)=>s+g.attributes.position.count,0), g=new THREE.BufferGeometry(), I=[]; for(const k of names){ const s=list[0].attributes[k].itemSize, a=new Float32Array(n*s); let o=0; for(const q of list){ a.set(q.attributes[k].array,o); o+=q.attributes[k].array.length; } g.setAttribute(k,new THREE.BufferAttribute(a,s)); } let o=0; for(const q of list){ const x=q.index.array; for(let i=0;i<x.length;i++) I.push(x[i]+o); o+=q.attributes.position.count; } g.setIndex(I); return g; };
const OUT=[[0.178,1.698],[0.194,1.638],[0.205,1.575],[0.219,1.513],[0.228,1.45],[0.24,1.388],[0.25,1.325],[0.258,1.262],[0.26,1.198],[0.269,1.135],[0.276,1.072],[0.282,1.009],[0.29,0.946],[0.303,0.883],[0.316,0.821],[0.321,0.757],[0.33,0.695],[0.349,0.635],[0.404,0.645],[0.456,0.683],[0.51,0.716],[0.565,0.747],[0.623,0.774],[0.68,0.802],[0.737,0.831],[0.795,0.857],[0.853,0.884],[0.909,0.913],[0.966,0.942],[1.022,0.971],[1.079,1.0],[1.137,1.026],[1.192,1.059],[1.25,1.086],[1.264,1.076],[1.23,1.022],[1.19,0.972],[1.15,0.922],[1.109,0.873],[1.07,0.823],[1.032,0.772],[0.992,0.722],[0.95,0.674],[0.909,0.626],[0.87,0.575],[0.834,0.523],[0.794,0.473],[0.756,0.422],[0.716,0.372],[0.677,0.321],[0.638,0.271],[0.604,0.217],[0.572,0.163],[0.598,0.108],[0.648,0.068],[0.699,0.03],[0.754,-0.003],[0.805,-0.041],[0.857,-0.076],[0.907,-0.116],[0.959,-0.153],[1.01,-0.192],[1.062,-0.229],[1.11,-0.27],[1.159,-0.311],[1.207,-0.353],[1.257,-0.393],[1.305,-0.435],[1.35,-0.48],[1.4,-0.52],[1.45,-0.56],[1.497,-0.603],[1.545,-0.645],[1.594,-0.685],[1.64,-0.73],[1.628,-0.756],[1.565,-0.743],[1.503,-0.729],[1.441,-0.718],[1.378,-0.708],[1.316,-0.692],[1.255,-0.675],[1.193,-0.659],[1.131,-0.646],[1.069,-0.63],[1.008,-0.612],[0.946,-0.6],[0.884,-0.587],[0.822,-0.572],[0.759,-0.562],[0.697,-0.547],[0.634,-0.546],[0.59,-0.588],[0.59,-0.651],[0.59,-0.715],[0.59,-0.779],[0.59,-0.843],[0.59,-0.907],[0.59,-0.971],[0.59,-1.034],[0.598,-1.098],[0.6,-1.161],[0.607,-1.224],[0.61,-1.288],[0.61,-1.352],[0.61,-1.416],[0.61,-1.479],[0.61,-1.543],[0.61,-1.607],[0.61,-1.671],[0.605,-1.734],[0.6,-1.798],[0.576,-1.76],[0.556,-1.7],[0.536,-1.64],[0.512,-1.581],[0.488,-1.521],[0.464,-1.463],[0.441,-1.403],[0.415,-1.345],[0.385,-1.289],[0.357,-1.232],[0.331,-1.173],[0.307,-1.115],[0.281,-1.057],[0.261,-0.996],[0.239,-0.937],[0.213,-0.878],[0.193,-0.818],[0.168,-0.759],[0.146,-0.7],[0.116,-0.643],[0.075,-0.597],[0.026,-0.632],[-0.017,-0.679],[-0.054,-0.731],[-0.093,-0.781],[-0.132,-0.832],[-0.169,-0.884],[-0.209,-0.933],[-0.251,-0.981],[-0.293,-1.029],[-0.332,-1.08],[-0.374,-1.128],[-0.41,-1.18],[-0.449,-1.231],[-0.487,-1.282],[-0.522,-1.335],[-0.558,-1.387],[-0.595,-1.439],[-0.629,-1.493],[-0.664,-1.547],[-0.703,-1.597],[-0.73,-1.604],[-0.72,-1.542],[-0.718,-1.478],[-0.709,-1.415],[-0.696,-1.352],[-0.684,-1.29],[-0.671,-1.227],[-0.655,-1.166],[-0.641,-1.104],[-0.628,-1.041],[-0.614,-0.979],[-0.601,-0.916],[-0.591,-0.854],[-0.576,-0.792],[-0.564,-0.729],[-0.549,-0.667],[-0.537,-0.605],[-0.524,-0.542],[-0.516,-0.479],[-0.557,-0.453],[-0.62,-0.46],[-0.683,-0.46],[-0.747,-0.46],[-0.81,-0.47],[-0.874,-0.47],[-0.938,-0.47],[-1.001,-0.46],[-1.064,-0.46],[-1.128,-0.46],[-1.192,-0.46],[-1.256,-0.46],[-1.32,-0.46],[-1.384,-0.46],[-1.447,-0.46],[-1.511,-0.452],[-1.573,-0.441],[-1.632,-0.432],[-1.578,-0.399],[-1.521,-0.37],[-1.465,-0.34],[-1.407,-0.313],[-1.349,-0.287],[-1.29,-0.262],[-1.232,-0.237],[-1.175,-0.208],[-1.117,-0.182],[-1.063,-0.149],[-1.007,-0.118],[-0.949,-0.092],[-0.889,-0.072],[-0.831,-0.044],[-0.773,-0.018],[-0.718,0.013],[-0.661,0.043],[-0.606,0.074],[-0.549,0.102],[-0.494,0.107],[-0.513,0.165],[-0.543,0.221],[-0.57,0.279],[-0.598,0.336],[-0.624,0.394],[-0.649,0.453],[-0.673,0.512],[-0.705,0.567],[-0.73,0.625],[-0.757,0.683],[-0.784,0.741],[-0.815,0.797],[-0.842,0.854],[-0.872,0.91],[-0.905,0.965],[-0.938,1.02],[-0.97,1.075],[-1.0,1.131],[-1.017,1.184],[-0.963,1.15],[-0.908,1.117],[-0.852,1.087],[-0.801,1.049],[-0.75,1.01],[-0.699,0.973],[-0.648,0.935],[-0.595,0.898],[-0.543,0.862],[-0.492,0.823],[-0.443,0.783],[-0.397,0.739],[-0.348,0.698],[-0.294,0.665],[-0.256,0.708],[-0.24,0.769],[-0.215,0.828],[-0.191,0.887],[-0.165,0.945],[-0.139,1.003],[-0.112,1.061],[-0.083,1.118],[-0.059,1.177],[-0.035,1.235],[-0.01,1.294],[0.018,1.351],[0.047,1.408],[0.074,1.466],[0.1,1.524],[0.128,1.581],[0.154,1.639]];
const TIPS=[0, 34, 74, 111, 153, 189, 228];
const VALS=[17, 52, 92, 132, 171, 209, 242];

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
let seed = 11;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const N = OUT.length;

/* ---- the seven points: 0 top, 1 upper right, 2 right, 3 right leg, 4 left leg, 5 left, 6 upper left */
const ARMS = TIPS.map((ti, i) => {
  const [tx, ty] = OUT[ti], R = Math.hypot(tx, ty), dx = tx / R, dy = ty / R;
  const r0 = Math.max(...[VALS[i], VALS[(i + 6) % 7]].map((v) => OUT[v][0] * dx + OUT[v][1] * dy));
  return { dx, dy, r0, L: R - r0 };
});
const vAng = VALS.map((v) => Math.atan2(OUT[v][1], OUT[v][0]));
const TAU = Math.PI * 2, mod = (a) => ((a % TAU) + TAU) % TAU;
function armOf(x, y) {
  const a = Math.atan2(y, x);
  for (let i = 0; i < 7; i++) if (mod(vAng[(i + 6) % 7] - a) <= mod(vAng[(i + 6) % 7] - vAng[i])) return i;
  return 0;
}

/* ---- distance field of the logo, used for the crochet rounds and the stuffing height */
const S = 0.02, GX = 190, GY = 200, X0 = -1.9, Y0 = -2.05;
const D = new Float32Array(GX * GY), H = new Float32Array(GX * GY);
for (let j = 0; j < GY; j++) for (let i = 0; i < GX; i++) {
  const x = X0 + i * S, y = Y0 + j * S;
  let d = 9, ins = false;
  for (let k = 0, p = N - 1; k < N; p = k++) {
    const [ax, ay] = OUT[p], [bx, by] = OUT[k], ex = bx - ax, ey = by - ay;
    const t = Math.min(1, Math.max(0, ((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey)));
    d = Math.min(d, (ax + ex * t - x) ** 2 + (ay + ey * t - y) ** 2);
    if (ay > y !== by > y && x < ax + ((y - ay) / (by - ay)) * ex) ins = !ins;
  }
  D[j * GX + i] = Math.sqrt(d) * (ins ? 1 : -1);
}
for (let i = 0; i < D.length; i++) H[i] = 0.46 * Math.sqrt(Math.max(0, 1 - (1 - Math.min(1, Math.max(0, D[i]) / 0.62)) ** 2));
for (let q = 0; q < 4; q++) {
  const h = H.slice();
  for (let j = 1; j < GY - 1; j++) for (let i = 1; i < GX - 1; i++) { const k = j * GX + i; H[k] = (h[k] * 2 + h[k - 1] + h[k + 1] + h[k - GX] + h[k + GX]) / 6; }
}
const samp = (F, x, y) => {
  const u = Math.min(GX - 1.01, Math.max(0, (x - X0) / S)), v = Math.min(GY - 1.01, Math.max(0, (y - Y0) / S));
  const i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * GX + i;
  return (F[k] * (1 - a) + F[k + 1] * a) * (1 - b) + (F[k + GX] * (1 - a) + F[k + GX + 1] * a) * b;
};
const height = (x, y) => samp(H, x, y);
const normalAt = (x, y) => V((height(x - 0.03, y) - height(x + 0.03, y)) / 0.06, (height(x, y - 0.03) - height(x, y + 0.03)) / 0.06, 1).normalize();

function contours(d) {
  const next = new Map(), P = new Map();
  const edge = (i, j, h) => {
    const k = j * GX + i, a = D[k] - d, b = D[h ? k + 1 : k + GX] - d, t = a / (a - b), id = k * 2 + (h ? 0 : 1);
    if (!P.has(id)) P.set(id, [X0 + (i + (h ? t : 0)) * S, Y0 + (j + (h ? 0 : t)) * S]);
    return id;
  };
  for (let j = 0; j < GY - 1; j++) for (let i = 0; i < GX - 1; i++) {
    const k = j * GX + i, c = [D[k] > d, D[k + 1] > d, D[k + GX + 1] > d, D[k + GX] > d];
    const e = [() => edge(i, j, 1), () => edge(i + 1, j, 0), () => edge(i, j + 1, 1), () => edge(i, j, 0)];
    const enter = [], exit = [];
    for (let s = 0; s < 4; s++) { const a = c[s], b = c[(s + 1) % 4]; if (a && !b) exit.push(e[s]()); if (!a && b) enter.push(e[s]()); }
    exit.forEach((x, q) => next.set(x, enter[q]));
  }
  const loops = [];
  while (next.size) {
    const loop = []; let k = next.keys().next().value;
    while (next.has(k)) { loop.push(P.get(k)); const n = next.get(k); next.delete(k); k = n; }
    if (loop.length > 5) loops.push(loop);
  }
  return loops;
}
function resample(loop, step, min = 3) {
  const n = loop.length, L = [0];
  for (let i = 0; i < n; i++) L.push(L[i] + Math.hypot(loop[(i + 1) % n][0] - loop[i][0], loop[(i + 1) % n][1] - loop[i][1]));
  const m = Math.max(min, Math.round(L[n] / step)), o = [];
  for (let q = 0, k = 0; q < m; q++) {
    const t = (L[n] * q) / m; while (L[k + 1] < t) k++;
    const f = (t - L[k]) / (L[k + 1] - L[k] || 1), a = loop[k], b = loop[(k + 1) % n];
    o.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]);
  }
  return o;
}

/* ---- geometry helpers. every vertex carries: colour, which arm bends it, and its dye */
function tag(g, arm, mix, shade) {
  const n = g.attributes.position.count, c = new Float32Array(n * 3), a = new Float32Array(n), m = new Float32Array(n).fill(mix);
  for (let i = 0; i < n; i++) { const s = shade(i); c[i * 3] = s[0]; c[i * 3 + 1] = s[1]; c[i * 3 + 2] = s[2]; a[i] = typeof arm === 'number' ? arm : arm(i); }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('aArm', new THREE.BufferAttribute(a, 1)); g.setAttribute('aMix', new THREE.BufferAttribute(m, 1));
  g.deleteAttribute('uv');
  return g;
}
class Line extends THREE.Curve { constructor(f) { super(); this.f = f; } getPoint(t, o = V()) { return o.copy(this.f(t)); } }
function plied(f, r, turns, seg, plies = 2, rad = 5) {
  const out = [];
  for (let p = 0; p < plies; p++) {
    const c = new Line((t) => {
      const q = f(t), T = f(Math.min(1, t + 0.02)).sub(f(Math.max(0, t - 0.02))).normalize();
      const A = V(0, 0, 1).cross(T); if (A.lengthSq() < 1e-6) A.set(1, 0, 0); A.normalize();
      const B = T.clone().cross(A), a = turns * TAU * t + (p * TAU) / plies;
      return q.addScaledVector(A, Math.cos(a) * r * 0.62).addScaledVector(B, Math.sin(a) * r * 0.62);
    });
    out.push(new THREE.TubeGeometry(c, seg, r * 0.68, rad, false));
  }
  return mergeGeometries(out);
}
const LEG = (s) => { const c = new THREE.CatmullRomCurve3([V(s * 0.03, -0.62, -0.16), V(s * 0.2, -0.3, 0.12), V(s * 0.31, 0.12, 0.2), V(s * 0.24, 0.6, -0.04)]); return (t) => c.getPoint(t); };
let STITCH = mergeGeometries([plied(LEG(1), 0.19, 1.1, 7), plied(LEG(-1), 0.19, -1.1, 7)]);
const FULL = STITCH, LITE = mergeGeometries([1, -1].map((s) => new THREE.TubeGeometry(new (class extends THREE.Curve { getPoint(t, o = V()) { return o.copy(LEG(s)(t)); } })(), 3, 0.2, 4, false)));
let SP = STITCH.attributes.position, lite = false;

const BLACK = [0.013, 0.013, 0.016], BACK = V(-0.15, -0.12, -0.28);

function stitches(parts, back) {
  const h = 0.088, len = 0.118;
  for (let r = 0; r < 10; r++) for (const loop of contours(h * (r + 0.42))) {
    const P = resample(loop, len);
    if (P.length < 3) continue;
    P.forEach(([x, y], i) => {
      const a = P[(i + P.length - 1) % P.length], b = P[(i + 1) % P.length];
      const n = normalAt(x, y), Y = V(b[0] - a[0], b[1] - a[1], height(b[0], b[1]) - height(a[0], a[1]));
      if (Y.lengthSq() < 1e-5) return;
      if (back) { n.z *= -1; Y.z *= -1; }
      Y.addScaledVector(n, -Y.dot(n)).normalize();
      const X = Y.clone().cross(n), g = STITCH.clone(), o = V(x, y, height(x, y) * (back ? -0.7 : 1));
      if (back) o.add(BACK);
      const w = 0.118 * (0.95 + rnd() * 0.12), l = 0.128;
      g.applyMatrix4(new THREE.Matrix4().makeBasis(X.multiplyScalar(w), Y.multiplyScalar(l), n.multiplyScalar(0.115)).setPosition(o));
      const j = 0.94 + rnd() * 0.1;
      parts.push(tag(g, armOf(x, y), back ? 0 : r % 3 === 2 ? 2 : 1, (k) => {
        if (back) return BLACK;
        const s = j * (0.5 + 0.5 * Math.min(1, Math.max(0, (SP.getZ(k) + 0.2) / 0.42)));
        return [s, s, s];
      }));
    });
  }
}
function spines(parts) { // one chain up the middle of every point, so no lining shows
  ARMS.forEach((A, i) => { for (let d = A.r0 - 0.05; d < A.r0 + A.L - 0.09; d += 0.098) {
    const f = (d - A.r0) / A.L, x = A.dx * d, y = A.dy * d, g = STITCH.clone(), Y = V(A.dx, A.dy, (height(A.dx * (d + 0.05), A.dy * (d + 0.05)) - height(A.dx * (d - 0.05), A.dy * (d - 0.05))) / 0.1).normalize();
    const X = Y.clone().cross(V(0, 0, 1)).normalize(), n = X.clone().cross(Y), w = 0.15 - 0.055 * Math.max(0, f);
    g.applyMatrix4(new THREE.Matrix4().makeBasis(X.multiplyScalar(w), Y.multiplyScalar(0.125), n.multiplyScalar(0.115)).setPosition(x, y, height(x, y) + 0.012));
    parts.push(tag(g, i, 1, (k) => { const s = 0.5 + 0.48 * Math.min(1, Math.max(0, (SP.getZ(k) + 0.2) / 0.42)); return [s, s, s]; }));
  } });
}
function lining(parts, back) {
  const pos = [], idx = [], id = new Map();
  const vert = (i, j) => { const k = j * GX + i; if (!id.has(k)) { id.set(k, pos.length / 3); const x = X0 + i * S, y = Y0 + j * S; pos.push(x + (back ? BACK.x : 0), y + (back ? BACK.y : 0), back ? BACK.z - H[k] * 0.7 + 0.02 : H[k] - 0.02); } return id.get(k); };
  for (let j = 0; j < GY - 3; j += 3) for (let i = 0; i < GX - 3; i += 3) {
    if ([[0, 0], [3, 0], [3, 3], [0, 3]].some(([a, b]) => D[(j + b) * GX + i + a] < -0.005)) continue;
    const a = vert(i, j), b = vert(i + 3, j), c = vert(i + 3, j + 3), d = vert(i, j + 3);
    back ? idx.push(a, c, b, a, d, c) : idx.push(a, b, c, a, c, d);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 1.5), 2));
  parts.push(tag(g, (i) => armOf(pos[i * 3] - (back ? BACK.x : 0), pos[i * 3 + 1] - (back ? BACK.y : 0)), back ? 0 : 1, () => (back ? BLACK : [0.72, 0.72, 0.72])));
}
function cord(parts, t, r0) {
  const P = resample(OUT, 0.055), n = P.length, turns = Math.round(n * 0.055 / 0.21), RAD = lite ? 4 : 6;
  const at = (i) => P[((i % n) + n) % n];
  for (let p = 0; p < 2; p++) {
    const pos = [], nor = [], idx = [], arm = [], SUB = lite ? 1 : 2, M = n * SUB;
    for (let q = 0; q <= M; q++) {
      const i = Math.floor(q / SUB), f = (q % SUB) / SUB, a = at(i), b = at(i + 1), pr = at(i - 1), nx = at(i + 2);
      let x = a[0] + (b[0] - a[0]) * f, y = a[1] + (b[1] - a[1]) * f;
      const A = ARMS[armOf(x, y)], tip = Math.min(1, Math.max(0, ((x * A.dx + y * A.dy - A.r0) / A.L - 0.72) / 0.28)), pull = 1 - 0.035 * tip * 4 * t * (1 - t), r = r0 * (1 - 0.28 * tip);
      x *= pull; y *= pull;
      const T = V(nx[0] - pr[0], nx[1] - pr[1], 0).normalize(), O = V(T.y, -T.x, 0).multiplyScalar(-1);
      if (samp(D, x + O.x * 0.05, y + O.y * 0.05) > samp(D, x - O.x * 0.05, y - O.y * 0.05)) O.negate();
      const an = (q / M) * turns * TAU + p * Math.PI, c = V(x, y, 0).addScaledVector(O, 0.02 + Math.cos(an) * r * 0.55).add(V(0, 0, Math.sin(an) * r * 0.55 + 0.02)).addScaledVector(BACK, t);
      const ar = armOf(x, y);
      for (let k = 0; k <= RAD; k++) { const w = (k / RAD) * TAU, m = O.clone().multiplyScalar(Math.cos(w)).add(V(0, 0, Math.sin(w))); pos.push(c.x + m.x * r * 0.66, c.y + m.y * r * 0.66, c.z + m.z * r * 0.66); nor.push(m.x, m.y, m.z); arm.push(ar); }
    }
    for (let q = 0; q < M; q++) for (let k = 0; k < RAD; k++) { const a = q * (RAD + 1) + k, b = a + RAD + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(arm.length * 2), 2)); g.setIndex(idx);
    parts.push(tag(g, (i) => arm[i], 0, () => BLACK));
  }
}
function fuzz(parts) {
  const pos = [], nor = [], idx = [], arm = [], mix = [], col = [];
  const fibre = (o, n, len, w, m, c, ar) => {
    const d = n.clone().multiplyScalar(0.7).add(V(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).multiplyScalar(1.7)).normalize(), side = d.clone().cross(V(0.2, 0.1, 1)).normalize().multiplyScalar(w), bend = V(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).multiplyScalar(len);
    const b = pos.length / 3;
    for (let k = 0; k < 4; k++) { const t = k / 3, p = o.clone().addScaledVector(d, len * t).addScaledVector(bend, t * t), s = 1 - t * 0.8; for (const q of [-1, 1]) { pos.push(p.x + side.x * q * s, p.y + side.y * q * s, p.z + side.z * q * s); nor.push(n.x, n.y, n.z); arm.push(ar); mix.push(m); col.push(...c); } if (k < 3) idx.push(b + k * 2, b + k * 2 + 1, b + k * 2 + 2, b + k * 2 + 2, b + k * 2 + 1, b + k * 2 + 3); }
  };
  for (let q = 0; q < 2600; q++) { const x = X0 + rnd() * 3.7, y = Y0 + rnd() * 3.9; if (samp(D, x, y) < 0.05) continue; fibre(V(x, y, height(x, y) + 0.03), normalAt(x, y), 0.05 + rnd() * 0.06, 0.003, 1, [0.95, 0.95, 0.95], armOf(x, y)); }
  for (let q = 0; q < 1500; q++) { const i = (rnd() * N) | 0, [x, y] = OUT[i], g = normalAt(x, y); g.z = 0; g.normalize(); fibre(V(x, y, 0).addScaledVector(BACK, rnd()), g, 0.025 + rnd() * 0.05, 0.003, 0, BLACK, armOf(x, y)); }
  const g = new THREE.BufferGeometry(), F = (n, a, s) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, s));
  F('position', pos, 3); F('normal', nor, 3); F('color', col, 3); F('aArm', arm, 1); F('aMix', mix, 1); g.setIndex(idx); parts.push(g);
}

// where a point on an arm ends up for a [side bend, forward bend, stretch] pose
function rigPoint(arm, f, P) {
  const A = ARMS[arm], [b, o, z] = P, m = Math.hypot(b, o), L = A.L * z, a = L * f, th = (m * a) / L;
  const x = m > 1e-3 ? (L * Math.sin(th)) / m : a, y = m > 1e-3 ? (L * (1 - Math.cos(th))) / m / m : 0;
  return V(A.dx * (A.r0 + x) - A.dy * b * y, A.dy * (A.r0 + x) + A.dx * b * y, o * y - 0.1);
}
/** Everything soft: one geometry. aArm = which point it belongs to, aMix = 0 black, 1 white, 2 stripe */
function buildPlush(o = {}) {
  lite = !!o.lite; STITCH = lite ? LITE : FULL; SP = STITCH.attributes.position; seed = 11;
  const parts = [];
  lining(parts, false); lining(parts, true); stitches(parts, false); stitches(parts, true); spines(parts);
  for (const t of [0, 0.25, 0.5, 0.75, 1]) cord(parts, t, t % 1 ? 0.053 : 0.056);
  if (!lite) fuzz(parts);
  const g = mergeGeometries(parts), c = g.attributes.color.array; for (let i = 0; i < c.length; i++) c[i] = Math.min(1, c[i]);
  return g;
}

/** Face pieces, each one geometry centred on its own origin */
function buildFace(o = {}) {
  const seg = o.lite ? 5 : 8, rad = o.lite ? 5 : 6, blk = [0.004, 0.004, 0.005], red = [0.54, 0.024, 0.029];
  const dye = (g, c) => { const n = g.attributes.position.count; g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n * 3 }, (_, i) => c[i % 3]), 3)); g.deleteAttribute('uv'); return g; };
  const tube = (p, k, r, c) => dye(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), k, r, rad), c);
  const strand = (a, b, r, c) => [tube([a, a.clone().lerp(b, 0.5).add(V(0, 0, r * 0.9)), b], seg, r, c), ...[a, b].map((e) => dye(new THREE.SphereGeometry(r, 6, 5), c).translate(e.x, e.y, e.z))];
  const oval = (w, h, n, c) => Array.from({ length: n }, (_, k) => { const v = ((k + 0.5) / n) * 2 - 1, x = w * Math.sqrt(1 - v * v * 0.96); return strand(V(-x, v * h + x * 0.12, 0), V(x, v * h - x * 0.12, 0), (h / n) * 1.12, c); }).flat();
  const arc = (k) => tube([V(-0.13, 0, 0), V(-0.07, k, 0.02), V(0.07, k, 0.02), V(0.13, 0, 0)], o.lite ? 8 : 14, 0.032, blk);
  return {
    open: mergeGeometries(oval(0.06, 0.2, 11, blk)).rotateZ(-0.06), shut: arc(-0.09), happy: arc(0.11),
    dizzy: mergeGeometries([...strand(V(-0.1, -0.1, 0), V(0.1, 0.1, 0), 0.03, blk), ...strand(V(-0.1, 0.1, 0.02), V(0.1, -0.1, 0.02), 0.03, blk)]),
    mouth: mergeGeometries([...oval(0.13, 0.15, 7, red), dye(new THREE.TorusGeometry(0.145, 0.03, 7, o.lite ? 14 : 24), blk).scale(1, 1.12, 1)]),
  };
}

// Every animation is pose(t) with t in 0..1. Arms: 0 top, 1 upper right, 2 right, 3 right leg, 4 left leg, 5 left, 6 upper left
const PI = Math.PI, sin = Math.sin, cos = Math.cos;
const cl = (x) => Math.min(1, Math.max(0, x)), ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const hump = (a, b, c, d, x) => ss(a, b, x) * (1 - ss(c, d, x));
// down(+)/up(-) sign of the in-plane bend for each arm
const DOWN = [1, -1, -1, 1, -1, 1, 1];

const KEYS = ['y', 'pitch', 'roll', 'yaw', 'sq', 'eye', 'ex', 'ey', 'happy', 'dizzy', 'sleep', 'mouth'];
function rest() {
  const p = { a: Array.from({ length: 7 }, () => [0, 0, 1]) };
  for (const k of KEYS) p[k] = 0;
  p.sq = p.eye = 1;
  return p;
}
const add = (p, i, b = 0, o = 0, s = 0) => { p.a[i][0] += b * DOWN[i]; p.a[i][1] += o; p.a[i][2] += s; };
function mix(p, q, k) {
  for (let i = 0; i < 7; i++) for (let j = 0; j < 3; j++) p.a[i][j] += (q.a[i][j] - p.a[i][j]) * k;
  for (const n of KEYS) {
    if (n === 'yaw' || n === 'roll' || n === 'pitch') { while (p[n] - q[n] > PI) p[n] -= TAU; while (q[n] - p[n] > PI) p[n] += TAU; }
    p[n] += (q[n] - p[n]) * (n === 'happy' || n === 'dizzy' || n === 'sleep' ? Math.min(1, k * 2) : k);
  }
  return p;
}
const sit = (p, k) => { add(p, 3, 0.5 * k, 1.5 * k); add(p, 4, 0.5 * k, 1.5 * k); add(p, 2, 0.45 * k, 0.3 * k); add(p, 5, 0.75 * k, 0.3 * k); p.pitch -= 0.1 * k; };

const ARM_NAMES = ['top', 'upper_right', 'right', 'leg_right', 'leg_left', 'left', 'upper_left'];
const NB = 5, OFF = 1e-4, EYES = [['eye_L', -0.11, 0.18], ['eye_R', 0.19, 0.18]], STATES = ['open', 'shut', 'happy', 'dizzy'];
function skin(g) { // blend each vertex between the two nearest bone centres along its point
  const p = g.attributes.position, arm = g.attributes.aArm, n = p.count, I = new Uint16Array(n * 4), W = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    const a = Math.round(arm.getX(i)), { dx, dy, r0, L } = ARMS[a], u = Math.min(NB - 1, Math.max(-1, ((p.getX(i) * dx + p.getY(i) * dy - r0) / L) * NB - 0.5));
    const j = Math.floor(u), w = u - j, id = (k) => (k < 0 ? 0 : 1 + a * NB + Math.min(k, NB - 1));
    I[i * 4] = id(j); W[i * 4] = 1 - w; I[i * 4 + 1] = w > 0 ? id(j + 1) : 0; W[i * 4 + 1] = w;
  }
  g.setAttribute('skinIndex', new THREE.BufferAttribute(I, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4));
}
function pick(g, test) { // keep only the triangles of one dye, and only the vertices they use
  const mix = g.attributes.aMix, idx = g.index.array, map = new Map(), out = [], src = [];
  for (let i = 0; i < idx.length; i += 3) if (test(mix.getX(idx[i]))) for (let k = 0; k < 3; k++) { const v = idx[i + k]; if (!map.has(v)) { map.set(v, src.length); src.push(v); } out.push(map.get(v)); }
  const r = new THREE.BufferGeometry(); r.setIndex(out);
  for (const [name, at] of Object.entries(g.attributes)) { if (name === 'aArm' || name === 'aMix') continue; const s = at.itemSize, a = new at.array.constructor(src.length * s); src.forEach((v, i) => { for (let k = 0; k < s; k++) a[i * s + k] = at.array[v * s + k]; }); r.setAttribute(name, new THREE.BufferAttribute(a, s)); }
  return r;
}

/** Turns one pose into transforms for every animated node. */
function solve(p) {
  const o = {}, e = new THREE.Euler(p.pitch, p.yaw, p.roll, 'YXZ'), v = new THREE.Vector3(); let lo = 9;
  const arms = p.a.map(([b, f, s]) => [b, f, Math.max(0.4, s)]);
  arms.forEach((a, i) => { for (const f of [0.5, 1]) { v.copy(rigPoint(i, f, a)).applyEuler(e); lo = Math.min(lo, v.y - (f < 1 ? 0.16 : 0.05)); } });
  const w = 1 / Math.sqrt(p.sq);
  o.root = { p: [0, p.y, 0], s: [w, p.sq, w] };
  o.body = { p: [0, -Math.min(lo, -0.52), 0], q: new THREE.Quaternion().setFromEuler(e).toArray() };
  arms.forEach(([b, f, s], i) => {
    const { dx, dy, r0, L } = ARMS[i], m = Math.hypot(b, f), dir = new THREE.Vector3(dx, dy, 0), axis = new THREE.Vector3(0, 0, 1);
    if (m > 1e-5) axis.copy(dir).cross(new THREE.Vector3((-dy * b) / m, (dx * b) / m, f / m)).normalize();
    for (let j = 0; j < NB; j++) { const d = j ? (L * s) / NB : r0; o[`${ARM_NAMES[i]}_${j + 1}`] = { p: [dx * d, dy * d, 0], q: new THREE.Quaternion().setFromAxisAngle(axis, (m / NB) * (j ? 1 : 0.5)).toArray() }; }
  });
  const now = p.dizzy > 0.5 ? 'dizzy' : p.sleep > 0.5 ? 'shut' : p.happy > 0.5 ? 'happy' : 'open';
  for (const [n, x, y] of EYES) { const ex = x + p.ex, ey = y + p.ey; o[n] = { p: [ex, ey, height(ex, ey) + 0.075] }; for (const s of STATES) o[`${n}_${s}`] = { s: s !== now ? [OFF, OFF, OFF] : s === 'open' ? [1, Math.max(0.12, p.eye), 1] : [1, 1, 1], step: true }; }
  const m = p.mouth > 0.05 ? p.mouth : OFF; o.mouth = { s: [m, m, m] };
  return o;
}

function createMascot(opts = {}) {
  const object = new THREE.Group(); object.name = 'wvy_mascot';
  const root = new THREE.Bone(), body = new THREE.Bone(), bones = [body]; root.name = 'root'; body.name = 'body'; root.add(body); object.add(root);
  ARMS.forEach((A, i) => { let parent = body; for (let j = 0; j < NB; j++) { const b = new THREE.Bone(), d = j ? A.L / NB : A.r0; b.name = `${ARM_NAMES[i]}_${j + 1}`; b.position.set(A.dx * d, A.dy * d, 0); parent.add(b); bones.push(b); parent = b; } });
  object.updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton(bones), plush = buildPlush(opts); skin(plush);
  const mat = (name) => new THREE.MeshStandardMaterial({ name, vertexColors: true, roughness: 0.92, side: THREE.DoubleSide });
  const white = mat('yarn_white'), black = mat('yarn_black'), faceMat = mat('yarn_face');
  for (const [name, test, m] of [['star_white', (x) => x > 0.5, white], ['star_black', (x) => x < 0.5, black]]) { const s = new THREE.SkinnedMesh(pick(plush, test), m); s.name = name; s.castShadow = s.receiveShadow = true; s.frustumCulled = false; object.add(s); s.bind(skeleton, new THREE.Matrix4()); }
  const face = buildFace(opts), piece = (n, g, p) => { const x = new THREE.Mesh(g, faceMat); x.name = n; x.castShadow = true; p.add(x); return x; };
  for (const [n] of EYES) { const e = new THREE.Group(); e.name = n; e.rotation.x = -0.12; body.add(e); for (const s of STATES) piece(`${n}_${s}`, face[s], e); }
  const mouth = piece('mouth', face.mouth, body); mouth.position.set(0.04, -0.2, height(0.04, -0.2) + 0.07); mouth.rotation.x = 0.1;
  const start = solve(rest()); object.traverse((n) => { const o = start[n.name]; if (!o) return; if (o.p) n.position.fromArray(o.p); if (o.q) n.quaternion.fromArray(o.q); if (o.s) n.scale.fromArray(o.s); });

  const nodes = {}; object.traverse(n => { nodes[n.name] = n; });
  return { object, rest, add, rigPoint, bottom: 0.52,
    /** put the star in a pose: { a: seven [side, forward, stretch], pitch, roll, yaw, sq, eye, ex, ey, happy, ... } */
    pose(p) { const o = solve(p); for (const k in o) { const n = nodes[k], q = o[k]; if (!n) continue; if (q.p) n.position.fromArray(q.p); if (q.q) n.quaternion.fromArray(q.q); if (q.s) n.scale.fromArray(q.s); } return o.body.p[1]; } };
}
return createMascot; }
