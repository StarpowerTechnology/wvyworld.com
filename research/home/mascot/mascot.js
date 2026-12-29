// createMascot(): the star as skinned meshes on a real skeleton, plus one AnimationClip per move.
import * as THREE from '../../../vendor/three.module.min.js';
import { ARMS, buildPlush, buildFace, height, rigPoint } from './yarn.js';
import { A, ORDER, rest } from './poses.js';

export const MOVES = ORDER;
export const ARM_NAMES = ['top', 'upper_right', 'right', 'leg_right', 'leg_left', 'left', 'upper_left'];
const N = 5, FPS = 30, OFF = 1e-4; // bones per point, clip sample rate, "hidden" scale
const EYES = [['eye_L', -0.11, 0.18], ['eye_R', 0.19, 0.18]], STATES = ['open', 'shut', 'happy', 'dizzy'];
const Z = new THREE.Vector3(0, 0, 1);

function skin(g) { // blend each vertex between the two nearest bone centres along its point
  const p = g.attributes.position, arm = g.attributes.aArm, n = p.count, I = new Uint16Array(n * 4), W = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    const a = Math.round(arm.getX(i)), { dx, dy, r0, L } = ARMS[a], u = Math.min(N - 1, Math.max(-1, ((p.getX(i) * dx + p.getY(i) * dy - r0) / L) * N - 0.5));
    const j = Math.floor(u), w = u - j, id = (k) => (k < 0 ? 0 : 1 + a * N + Math.min(k, N - 1));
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
    for (let j = 0; j < N; j++) { const d = j ? (L * s) / N : r0; o[`${ARM_NAMES[i]}_${j + 1}`] = { p: [dx * d, dy * d, 0], q: new THREE.Quaternion().setFromAxisAngle(axis, (m / N) * (j ? 1 : 0.5)).toArray() }; }
  });
  const now = p.dizzy > 0.5 ? 'dizzy' : p.sleep > 0.5 ? 'shut' : p.happy > 0.5 ? 'happy' : 'open';
  for (const [n, x, y] of EYES) { const ex = x + p.ex, ey = y + p.ey; o[n] = { p: [ex, ey, height(ex, ey) + 0.075] }; for (const s of STATES) o[`${n}_${s}`] = { s: s !== now ? [OFF, OFF, OFF] : s === 'open' ? [1, Math.max(0.12, p.eye), 1] : [1, 1, 1], step: true }; }
  const m = p.mouth > 0.05 ? p.mouth : OFF; o.mouth = { s: [m, m, m] };
  return o;
}
const poseAt = (k, t) => { const p = rest(); A[k].pose(t, p); return p; };

function makeClip(k) {
  const a = A[k], dur = a.n / a.fps, n = Math.max(2, Math.round(dur * FPS)), times = [], tr = {};
  for (let i = 0; i <= n; i++) {
    times.push((i / n) * dur);
    for (const [name, o] of Object.entries(solve(poseAt(k, i / n)))) for (const c of ['p', 'q', 's']) if (o[c]) (tr[`${name}|${c}`] ||= { v: [], step: o.step }).v.push(...o[c]);
  }
  const tracks = Object.entries(tr).map(([id, { v, step }]) => {
    const [name, c] = id.split('|'), z = c === 'q' ? 4 : 3;
    if (c === 'q') for (let i = 4; i < v.length; i += 4) if (v[i] * v[i - 4] + v[i + 1] * v[i - 3] + v[i + 2] * v[i - 2] + v[i + 3] * v[i - 1] < 0) for (let q = 0; q < 4; q++) v[i + q] *= -1;
    const same = v.every((x, i) => Math.abs(x - v[i % z]) < 1e-5), T = c === 'q' ? THREE.QuaternionKeyframeTrack : THREE.VectorKeyframeTrack; // still nodes need one key only
    return new T(`${name}.${{ p: 'position', q: 'quaternion', s: 'scale' }[c]}`, same ? [0] : times, same ? v.slice(0, z) : v, step ? THREE.InterpolateDiscrete : THREE.InterpolateLinear);
  });
  return new THREE.AnimationClip(k, dur, tracks);
}

/** opts.lite: fewer polygons for games. Returns { object, clips, play, update, setColor }. The star stands on y=0, about 3.7 units tall, facing +Z. */
export function createMascot(opts = {}) {
  const object = new THREE.Group(); object.name = 'wvy_mascot';
  const root = new THREE.Bone(), body = new THREE.Bone(), bones = [body]; root.name = 'root'; body.name = 'body'; root.add(body); object.add(root);
  ARMS.forEach((A, i) => { let parent = body; for (let j = 0; j < N; j++) { const b = new THREE.Bone(), d = j ? A.L / N : A.r0; b.name = `${ARM_NAMES[i]}_${j + 1}`; b.position.set(A.dx * d, A.dy * d, 0); parent.add(b); bones.push(b); parent = b; } });
  object.updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton(bones), plush = buildPlush(opts); skin(plush);
  const mat = (name) => new THREE.MeshStandardMaterial({ name, vertexColors: true, roughness: 0.92, side: THREE.DoubleSide });
  const white = mat('yarn_white'), black = mat('yarn_black'), faceMat = mat('yarn_face');
  for (const [name, test, m] of [['star_white', (x) => x > 0.5, white], ['star_black', (x) => x < 0.5, black]]) { const s = new THREE.SkinnedMesh(pick(plush, test), m); s.name = name; s.castShadow = s.receiveShadow = true; s.frustumCulled = false; object.add(s); s.bind(skeleton, new THREE.Matrix4()); }
  const face = buildFace(opts), piece = (n, g, p) => { const x = new THREE.Mesh(g, faceMat); x.name = n; x.castShadow = true; p.add(x); return x; };
  for (const [n] of EYES) { const e = new THREE.Group(); e.name = n; e.rotation.x = -0.12; body.add(e); for (const s of STATES) piece(`${n}_${s}`, face[s], e); }
  const mouth = piece('mouth', face.mouth, body); mouth.position.set(0.04, -0.2, height(0.04, -0.2) + 0.07); mouth.rotation.x = 0.1;
  const start = solve(rest()); object.traverse((n) => { const o = start[n.name]; if (!o) return; if (o.p) n.position.fromArray(o.p); if (o.q) n.quaternion.fromArray(o.q); if (o.s) n.scale.fromArray(o.s); });

  const clips = ORDER.map(makeClip), mixer = new THREE.AnimationMixer(object); let current = null;
  return {
    object, clips, mixer, skeleton,
    /** play('walk'), or play('left', { then: 'idle' }) for a one-off move */
    play(name, { fade = 0.15, then, speed = 1 } = {}) {
      const clip = clips.find((c) => c.name === name); if (!clip) throw new Error(`no move called ${name}`);
      const a = mixer.clipAction(clip); a.reset().setEffectiveTimeScale(speed); a.setLoop(A[name].loop && !then ? THREE.LoopRepeat : THREE.LoopOnce); a.clampWhenFinished = true;
      if (current && current !== a) a.crossFadeFrom(current, fade, false); a.play(); current = a;
      if (then) { const f = (e) => { if (e.action !== a) return; mixer.removeEventListener('finished', f); if (current === a) this.play(then, { fade }); }; mixer.addEventListener('finished', f); }
      return a;
    },
    update(dt) { mixer.update(dt); },
    setColor(c) { white.color.set(c); },
  };
}
export const isLoop = (k) => !!A[k].loop, label = (k) => A[k].name;
