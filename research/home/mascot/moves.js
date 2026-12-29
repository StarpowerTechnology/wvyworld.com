// Extra moves for the page, added to the star's own move list before it is built. Same format as poses.js: pose(t, p), t in 0..1.
// Arms: 0 top, 1 upper right, 2 right, 3 right leg, 4 left leg, 5 left, 6 upper left
import { A, ORDER } from './poses.js';
const TAU = Math.PI * 2, { sin, cos } = Math, DOWN = [1, -1, -1, 1, -1, 1, 1];
const add = (p, i, b = 0, o = 0, s = 0) => { p.a[i][0] += b * DOWN[i]; p.a[i][1] += o; p.a[i][2] += s; };
const cl = x => Math.min(1, Math.max(0, x)), ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
Object.assign(A, {
  // knees bend, arms swing back
  crouch: { name: 'Crouch', n: 8, fps: 30, pose(t, p) { const k = ss(0, 1, t); p.sq -= .2 * k; p.pitch = .22 * k; add(p, 3, .35 * k, .5 * k, -.12 * k); add(p, 4, .35 * k, .5 * k, -.12 * k); for (const i of [2, 5]) add(p, i, .5 * k, -.9 * k); add(p, 0, 0, .3 * k); p.ey = .04 * k; } },
  // arms thrown up, legs trailing
  air: { name: 'In the air', n: 12, fps: 24, loop: 1, pose(t, p) { const s = sin(t * TAU); p.sq += .1; p.happy = 0; for (const i of [2, 5]) add(p, i, -.75 + .12 * s, .1, .12); for (const i of [1, 6]) add(p, i, -.15, 0, .1); add(p, 3, .1, .55 + .25 * s, .08); add(p, 4, .1, -.45 - .25 * s, .08); add(p, 0, .15 * s, -.35, .1); p.ey = -.04; } },
  // squash, then settle
  land: { name: 'Land', n: 14, fps: 30, pose(t, p) { const k = 1 - ss(.15, 1, t); p.sq -= .26 * k; add(p, 3, .75 * k, .3 * k, -.1 * k); add(p, 4, .75 * k, .3 * k, -.1 * k); for (const i of [2, 5]) add(p, i, .2 * k - .45 * sin(t * Math.PI), .6 * k); add(p, 0, .3 * k * cos(t * 9), .5 * k); p.eye = 1 - .75 * k; p.pitch = .16 * k; } },
  wave: { name: 'Wave', n: 36, fps: 24, pose(t, p) { const k = ss(0, .15, t) * (1 - ss(.85, 1, t)), w = sin(t * TAU * 4); add(p, 2, (-1.15 + .32 * w) * k, .15 * k, .2 * k); p.roll = -.09 * k + .02 * w * k; p.happy = k > .5 ? 1 : 0; add(p, 0, .12 * w * k); } },
});
ORDER.push('crouch', 'air', 'land', 'wave');
