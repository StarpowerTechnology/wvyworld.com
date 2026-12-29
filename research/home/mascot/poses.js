// Every animation is pose(t) with t in 0..1. Arms: 0 top, 1 upper right, 2 right, 3 right leg, 4 left leg, 5 left, 6 upper left
const PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos;
const cl = (x) => Math.min(1, Math.max(0, x)), ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const hump = (a, b, c, d, x) => ss(a, b, x) * (1 - ss(c, d, x));
// down(+)/up(-) sign of the in-plane bend for each arm
const DOWN = [1, -1, -1, 1, -1, 1, 1];

export const KEYS = ['y', 'pitch', 'roll', 'yaw', 'sq', 'eye', 'ex', 'ey', 'happy', 'dizzy', 'sleep', 'mouth'];
export function rest() {
  const p = { a: Array.from({ length: 7 }, () => [0, 0, 1]) };
  for (const k of KEYS) p[k] = 0;
  p.sq = p.eye = 1;
  return p;
}
const add = (p, i, b = 0, o = 0, s = 0) => { p.a[i][0] += b * DOWN[i]; p.a[i][1] += o; p.a[i][2] += s; };
export function mix(p, q, k) {
  for (let i = 0; i < 7; i++) for (let j = 0; j < 3; j++) p.a[i][j] += (q.a[i][j] - p.a[i][j]) * k;
  for (const n of KEYS) {
    if (n === 'yaw' || n === 'roll' || n === 'pitch') { while (p[n] - q[n] > PI) p[n] -= TAU; while (q[n] - p[n] > PI) p[n] += TAU; }
    p[n] += (q[n] - p[n]) * (n === 'happy' || n === 'dizzy' || n === 'sleep' ? Math.min(1, k * 2) : k);
  }
  return p;
}
const sit = (p, k) => { add(p, 3, 0.5 * k, 1.5 * k); add(p, 4, 0.5 * k, 1.5 * k); add(p, 2, 0.45 * k, 0.3 * k); add(p, 5, 0.75 * k, 0.3 * k); p.pitch -= 0.1 * k; };
const flop = (p, k) => { // melts into a puddle, top point droops like a nightcap
  add(p, 3, 1.15 * k, 0.9 * k); add(p, 4, 1.15 * k, 0.9 * k); add(p, 2, 0.75 * k, 0.2 * k); add(p, 5, 1.0 * k, 0.2 * k);
  add(p, 0, 1.75 * k, 0.4 * k); add(p, 1, 1.0 * k, 0.2 * k); add(p, 6, 0.9 * k, 0.2 * k); p.sq -= 0.16 * k; p.pitch -= 0.12 * k;
};
const slap = (p, i, t) => { // wind up, slap down, settle
  const up = hump(0, 0.22, 0.26, 0.4, t), dn = hump(0.28, 0.42, 0.62, 0.95, t);
  add(p, i, -1.0 * up + 1.15 * dn, 0.5 * up + 1.35 * dn, 0.22 * dn); p.sq += 0.05 * up - 0.07 * dn; return dn;
};
const jab = (p, i, t) => { const pull = hump(0, 0.2, 0.24, 0.36, t), hit = hump(0.27, 0.4, 0.52, 0.92, t); add(p, i, 0, 0.45 * hit, -0.25 * pull + 0.35 * hit); p.sq -= 0.05 * pull; return hit; };
const wake = (t) => 1 - ss(0.18, 0.55, t);

export const A = {
  idle: { name: 'Idle', n: 24, fps: 12, loop: 1, pose(t, p) {
    const u = t * TAU, s = sin(u); p.sq += 0.018 * s; p.roll = 0.025 * sin(u); add(p, 0, 0.12 * sin(u - 0.6)); add(p, 1, 0.08 * s); add(p, 6, -0.08 * s); add(p, 2, 0.12 * sin(u - 1)); add(p, 5, 0.12 * sin(u - 1));
    p.eye = 1 - hump(0.62, 0.66, 0.68, 0.73, t) * 0.92; } },
  walk: { name: 'Walk', n: 16, fps: 20, loop: 1, pose(t, p) {
    const u = t * TAU, s = sin(u); add(p, 3, 0, s * 0.95); add(p, 4, 0, -s * 0.95); add(p, 2, 0.25, -s * 0.8); add(p, 5, 0.25, s * 0.8);
    p.roll = 0.13 * cos(u); p.y = 0.1 * Math.abs(cos(u)); add(p, 0, 0.3 * sin(u - 0.9), -0.15); add(p, 1, 0.12 * sin(2 * u)); add(p, 6, 0.12 * sin(2 * u)); p.sq += 0.03 * cos(2 * u); } },
  run: { name: 'Run', n: 12, fps: 24, loop: 1, pose(t, p) {
    const u = t * TAU, s = sin(u); add(p, 3, 0, s * 1.5 - 0.1); add(p, 4, 0, -s * 1.5 - 0.1); add(p, 2, -0.35, -0.7 + 0.5 * s); add(p, 5, -0.35, -0.7 - 0.5 * s);
    p.pitch = 0.3; p.y = 0.32 * Math.abs(cos(u)); p.roll = 0.09 * cos(u); add(p, 0, 0.1 * s, -0.85); add(p, 1, 0, -0.65); add(p, 6, 0, -0.65); p.sq += 0.07 * cos(2 * u); } },
  sit: { name: 'Sit', n: 32, fps: 12, loop: 1, pose(t, p) {
    const u = t * TAU; sit(p, 1); p.sq += 0.016 * sin(2 * u); add(p, 3, 0, 0.18 * sin(2 * u)); add(p, 4, 0, -0.18 * sin(2 * u)); p.ex = 0.05 * (hump(0.2, 0.25, 0.4, 0.45, t) - hump(0.5, 0.55, 0.7, 0.75, t)); p.roll = p.ex * 1.4;
    p.eye = 1 - hump(0.84, 0.87, 0.88, 0.92, t) * 0.92; } },
  loading: { name: 'Loading', n: 28, fps: 20, loop: 1, pose(t, p) { // the seven points take turns, like a spinner
    sit(p, 0.55); for (let i = 0; i < 7; i++) { const d = ((t * 1 - i / 7) % 1 + 1) % 1, w = Math.exp(-d * 5) * ss(0, 0.05, d) ; add(p, i, 0, 0.35 * w, 0.42 * w - 0.12); }
    p.ex = 0.05 * sin(t * TAU); p.ey = 0.05 * cos(t * TAU); } },
  lie: { name: 'Lie down', n: 20, fps: 16, pose(t, p) { const k = ss(0.05, 0.75, t); sit(p, hump(0, 0.35, 0.4, 0.8, t)); flop(p, k); p.sq -= 0.08 * hump(0.6, 0.75, 0.78, 1, t); p.eye = 1 - ss(0.5, 0.9, t) * 0.9; p.sleep = t > 0.9 ? 1 : 0; } },
  sleep: { name: 'Sleep', n: 32, fps: 10, loop: 1, pose(t, p) { const s = sin(t * TAU); flop(p, 1); p.sleep = 1; p.sq += 0.035 * s; add(p, 0, 0.16 * s); add(p, 2, -0.08 * s); add(p, 5, -0.08 * s); } },
  wake: { name: 'Wake up', n: 24, fps: 16, pose(t, p) {
    const k = wake(t), up = hump(0.42, 0.62, 0.72, 0.95, t); flop(p, k); p.sleep = t < 0.12 ? 1 : 0; p.eye = 0.15 + 0.85 * ss(0.12, 0.3, t); p.sq += 0.16 * up; for (const i of [0, 1, 2, 5, 6]) add(p, i, -0.25 * up, 0, 0.18 * up);
    p.roll = 0.07 * sin(t * TAU * 5) * hump(0.6, 0.7, 0.8, 0.95, t); p.happy = up > 0.6 ? 1 : 0; } },
  left: { name: 'Left arm', n: 16, fps: 32, pose(t, p) { const d = jab(p, 6, t); p.roll = 0.12 * d; p.pitch = 0.06 * d; p.ex = -0.05 * d; p.ey = 0.05 * d; add(p, 2, 0.3 * d); add(p, 5, 0.25 * d); } },
  right: { name: 'Right arm', n: 16, fps: 32, pose(t, p) { const d = slap(p, 2, t); p.roll = -0.17 * d; p.pitch = 0.1 * d; p.ex = 0.05 * d; p.ey = -0.05 * d; add(p, 5, -0.4 * d); } },
  both: { name: 'Both arms', n: 20, fps: 32, pose(t, p) { const d = slap(p, 2, t); slap(p, 5, t); p.y = 0.55 * hump(0.06, 0.2, 0.24, 0.38, t); p.pitch = 0.28 * d; p.ey = -0.05 * d; } },
  fall: { name: 'Spin and fall', n: 32, fps: 16, pose(t, p) {
    const s = ss(0, 0.48, t), f = ss(0.42, 0.6, t) * (1 - ss(0.88, 1, t)), w = hump(0, 0.12, 0.35, 0.5, t); p.yaw = s * TAU * 2; for (let i = 0; i < 7; i++) add(p, i, 0, -0.35 * w, 0.14 * w);
    p.pitch = -1.0 * f; p.roll = 0.2 * sin(t * 40) * hump(0.3, 0.4, 0.45, 0.55, t); p.y = 0.3 * hump(0.4, 0.46, 0.48, 0.58, t); p.dizzy = t > 0.3 && t < 0.92 ? 1 : 0; p.sq -= 0.12 * hump(0.55, 0.6, 0.62, 0.7, t);
    for (const i of [2, 5]) add(p, i, 0.4 * f + 0.08 * sin(t * 50) * f); add(p, 0, 0.5 * f); add(p, 3, 0, 0.5 * f); add(p, 4, 0, 0.7 * f); } },
  purr: { name: 'Purr and turn', n: 40, fps: 16, loop: 1, pose(t, p) {
    const u = t * TAU; p.yaw = TAU * ss(0.12, 0.88, t); p.happy = 1; p.y = 0.12 * Math.abs(sin(u * 3)); p.sq += 0.04 * cos(u * 6); p.roll = 0.09 * sin(u * 3); for (const i of [2, 5]) add(p, i, -0.35 + 0.2 * sin(u * 6)); add(p, 0, 0.25 * sin(u * 3 - 0.8)); } },
  stretch: { name: 'Stretch', n: 24, fps: 14, pose(t, p) {
    const d = hump(0, 0.18, 0.28, 0.45, t), k = hump(0.32, 0.55, 0.75, 0.96, t); sit(p, 0.35 * d); p.sq -= 0.14 * d; p.sq += 0.12 * k; for (const i of [0, 1, 2, 5, 6]) add(p, i, 0.35 * d - 0.3 * k, 0, 0.36 * k - 0.1 * d);
    p.roll = 0.16 * sin((t - 0.32) * TAU * 1.5) * k; p.happy = k > 0.4 ? 1 : 0; } },
  shout: { name: 'Shout', n: 28, fps: 18, pose(t, p) {
    const k = hump(0.05, 0.16, 0.74, 0.92, t), w = sin(t * TAU * 6) * k; p.mouth = k * (0.86 + 0.14 * w); p.happy = k > 0.4 ? 1 : 0; p.sq += 0.07 * k + 0.02 * w - 0.08 * hump(0, 0.05, 0.06, 0.14, t); p.pitch = -0.14 * k; for (const i of [1, 2, 5, 6]) add(p, i, -0.35 * k + 0.05 * w, 0, 0.1 * k); add(p, 0, 0.08 * w, 0, 0.12 * k); } },
  haul: { name: 'Drag file', n: 16, fps: 18, loop: 1, pose(t, p) { haul(p, t, 1); } },
  roll: { name: 'Roll', n: 16, fps: 20, loop: 1, pose(t, p) { curl(p); p.roll = -t * TAU; } },
};
export function curl(p) { for (let i = 0; i < 7; i++) add(p, i, 0, -2.35, -0.12); }
// top-left arm clamps on, the body leans back and tugs. k: how hard it is stepping
export function haul(p, t, k, away) { // away: seen from behind, so it grabs with the other hand
  const u = t * TAU, s = sin(u); add(p, away ? 1 : 6, 0.25, away ? -0.8 : 0.8, 0.6); add(p, 2, 0.15 * s * k, -0.3); add(p, 5, -0.15 * s * k, -0.3); add(p, 3, 0.15, 0.75 * s * k); add(p, 4, 0.15, -0.75 * s * k);
  add(p, 0, -0.25 + 0.15 * sin(u - 0.8) * k, -0.2); p.roll = -0.12 + 0.05 * sin(2 * u) * k; p.y = 0.05 * Math.abs(cos(u)) * k; p.sq -= 0.03 * Math.abs(s) * k; p.ex = -0.05; p.ey = 0.04; if (away) p.roll *= -1;
}
export const ORDER = ['idle', 'walk', 'run', 'sit', 'loading', 'lie', 'sleep', 'wake', 'left', 'right', 'both', 'fall', 'purr', 'stretch', 'shout', 'haul', 'roll'];
