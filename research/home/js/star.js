// The WVY star: walks, runs, hops and naps on the parts of the page marked data-perch.
// Its canvas is small and lives in the page itself, so while you scroll it stays glued to whatever it stands on.
import * as THREE from '../../../vendor/three.module.min.js';
import '../mascot/moves.js'; // four extra moves, has to load before the star is built
import { createMascot } from '../mascot/mascot.js';

const TALL = 3.7, ROOM = 2.3, FEET = .3; // star height in its own units, canvas size in star heights, where the feet are (from the bottom)
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), ease = (k, dt) => 1 - Math.exp(-k * dt);

export function createStar({ still = false } = {}) {
  const star = createMascot({ lite: true }), eyes = ['eye_L', 'eye_R'].map(n => star.object.getObjectByName(n)), rest = eyes.map(e => e.position.clone());
  const canvas = document.createElement('canvas'); canvas.id = 'star'; canvas.setAttribute('aria-hidden', 'true'); document.body.append(canvas);
  const R = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true }), scene = new THREE.Scene(), v = TALL * ROOM, cam = new THREE.OrthographicCamera(-v / 2, v / 2, v * (1 - FEET), -v * FEET, .1, 60);
  cam.position.z = 20; const key = new THREE.DirectionalLight('#fff4e4', 2.6), rim = new THREE.DirectionalLight('#dfe8ff', 1.2); key.position.set(-4, 7.5, 6.5); rim.position.set(5, 4, -5);
  const lean = new THREE.Group(); lean.add(star.object); scene.add(key, rim, new THREE.HemisphereLight('#ffffff', '#c9c4d2', 1.7), lean);
  const blob = new THREE.Mesh(new THREE.PlaneGeometry(4.6, .5), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { a: { value: .4 } }, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;uniform float a;void main(){gl_FragColor=vec4(.08,.03,.03,a*pow(max(0.,1.-length(u)),1.4));}' }));
  blob.position.set(0, .02, -6); scene.add(blob);
  // bits of yarn that fly up on a landing
  const fluff = Array.from({ length: 12 }, (_, i) => { const m = new THREE.Mesh(new THREE.TorusGeometry(.12, .045, 6, 10, 4.4), new THREE.MeshStandardMaterial({ color: i % 3 ? '#ffffff' : '#1a1614', roughness: 1 })); m.visible = false; m.v = new THREE.Vector3(); scene.add(m); return m; });
  const puff = n => fluff.slice(0, n).forEach((m, i) => { m.visible = true; m.life = 1; m.position.set((i / n - .5) * 2.4, .1, 2); m.v.set((i / n - .5) * 7 + Math.random() - .5, 2.5 + Math.random() * 3, 0); });

  // ---- state. x and y are the feet, in page pixels
  const s = { x: innerWidth * .5, y: -200, size: 120, yaw: 0, mode: 'air', perch: null, u: .5, goal: null, t: 0, wait: 2, air: 0, sq: 1, move: '', vel: 0, calm: 0, bored: 0 };
  const M = { x: innerWidth * .6, y: innerHeight * .4, sp: 0, moved: 0, touch: false }; let recent = [];
  const play = (name, o) => { if (s.move === name && !o?.again) return; s.move = name; star.play(name, o); };
  const sizeFor = el => (+el.dataset.star || 1) * clamp(innerWidth * .105, 76, 132);
  function box(el) { const r = el.getBoundingClientRect(), fs = el.dataset.dip ? parseFloat(getComputedStyle(el).fontSize) * +el.dataset.dip : 0, w = sizeFor(el) * .42; const l = Math.max(r.left + w * .6, w * 1.1), e = Math.min(r.right - w * .6, innerWidth - w * 1.1); return { l, r: Math.max(l + w * .1, e), top: r.top + scrollY + fs, h: r.height, vis: r.width > 0 && r.right > 70 && r.left < innerWidth - 70 }; } // only the part of it that is on the screen sideways
  const spot = p => { const b = box(p.el); return { x: b.l + (b.r - b.l) * p.u, y: b.top }; };

  function choose(any, lag = .85) { // the best place to be for where the reader will be once it lands
    const vh = innerHeight, want = vh * .52, list = [], go = clamp(s.vel * lag, -vh * .75, vh * .75);
    for (const el of document.querySelectorAll('[data-perch]')) { const b = box(el); if (!b.vis) continue; const y = b.top - scrollY - ('ride' in el.dataset ? 0 : go), S = sizeFor(el); if (y - S * .92 < 58 || y > vh - 14) continue; if (el === s.perch?.el && !any) continue;
      const cx = clamp(s.x, b.l, b.r); list.push({ el, b, score: Math.abs(y - want) + Math.abs(cx - s.x) * .12 + recent.indexOf(el) * -0 + (recent.includes(el) ? 160 : 0) + Math.random() * 60 }); }
    list.sort((a, b) => a.score - b.score); return list[0];
  }
  function jumpTo(el, u, now) {
    const away = s.y < scrollY || s.y > scrollY + innerHeight + s.size * .8;
    const b = box(el), to = { el, u: u ?? clamp((clamp(s.x + (Math.random() - .5) * 260, b.l, b.r) - b.l) / Math.max(1, b.r - b.l), .02, .98) };
    recent = [el, ...recent.filter(x => x !== el)].slice(0, 5);
    // if the page moved on without it, it comes back in from just above the window
    const top = scrollY; if (s.y < top - s.size * .4) { s.y = top - 10; s.x = clamp(s.x, 40, innerWidth - 40); } else if (s.y > top + innerHeight + s.size * 1.2) s.y = top + innerHeight + s.size;
    const p = spot(to), dist = Math.hypot(p.x - s.x, p.y - s.y); s.goal = to; s.from = { x: s.x, y: s.y, size: s.size }; s.mode = 'crouch'; s.t = away || now ? .21 : 0; s.dur = clamp(.42 + dist / 1500, .5, 1.05) / (1 + Math.abs(s.vel) / 1800); s.up = clamp(s.size * .8 + dist * .16, 60, 230); play('crouch', { fade: .08 }); s.calm = 0;
  }
  function walkTo(x) { const b = box(s.perch.el); s.wx = clamp(x, b.l, b.r); s.mode = 'walk'; play(Math.abs(s.wx - s.x) > s.size * 4.5 ? 'run' : 'walk'); }
  function landed() {
    s.perch = s.goal; s.goal = null; s.mode = 'land'; s.t = 0; play('land', { fade: .05 }); puff(8); s.sq = .72; s.sv = 0;
    const el = s.perch.el; if (!el.matches('.stage')) el.animate([{ translate: '0 0' }, { translate: `0 ${el.dataset.dip ? 5 : 8}px`, easing: 'ease-out' }, { translate: '0 -2px' }, { translate: '0 0' }], { duration: 420, easing: 'cubic-bezier(.3,.7,.4,1)' });
    el.dispatchEvent(new CustomEvent('star', { bubbles: true }));
  }
  const oneOff = (name, len) => { s.mode = 'act'; s.t = 0; s.len = len; play(name, { again: true }); };

  // ---- the reader's hand
  addEventListener('pointermove', e => { M.sp += Math.hypot(e.clientX - M.x, e.clientY - M.y); M.x = e.clientX; M.y = e.clientY; M.moved = performance.now(); M.touch = e.pointerType === 'touch'; }, { passive: true });
  addEventListener('click', e => {
    if (still) return; M.x = e.clientX; M.y = e.clientY; const x = e.pageX, y = e.pageY;
    if (Math.abs(x - s.x) < s.size * .5 && y < s.y + 6 && y > s.y - s.size * 1.05 && s.perch) { s.calm = 0; const k = (s.pokes = (s.pokes || 0) + 1) % 4; return k === 0 ? oneOff('fall', 2) : k === 1 ? oneOff('shout', 1.55) : k === 2 ? oneOff('purr', 2.5) : jumpTo(s.perch.el, s.perch.u); }
    if (e.target.closest('a,button,input,textarea,video,iframe,summary,[data-stay]')) return;
    const el = e.target.closest('[data-perch]'); if (!el || s.mode === 'air' || s.mode === 'crouch') return; const b = box(el), y0 = b.top - scrollY; if (y0 - sizeFor(el) * .9 < 50) return;
    const u = clamp((x - b.l) / Math.max(1, b.r - b.l), 0, 1); el === s.perch?.el ? walkTo(x) : jumpTo(el, u);
  });

  let W = 0, bucket = 0;
  function fit() { const css = Math.round(s.size * ROOM); if (css !== W) { W = css; canvas.style.width = canvas.style.height = css + 'px'; const need = Math.ceil(css * Math.min(devicePixelRatio || 1, 2) / 160) * 160; if (need !== bucket) { bucket = need; R.setPixelRatio(1); R.setSize(need, need, false); } } }

  let T = 0;
  function update(dt) {
    T += dt; s.t += dt; s.calm += dt; const top = scrollY, vh = innerHeight; let face = 0;
    s.vel += ((top - (s.top ?? top)) / Math.max(dt, .008) - s.vel) * ease(12, dt); if (Math.abs(top - (s.top ?? top)) > vh * 1.5) s.vel = 0; s.top = top;
    if (s.perch && !s.perch.el.isConnected) s.perch = null;
    if (still) { // no hopping about: it stands on the best place there is and only moves when that has scrolled away
      const c = s.perch && box(s.perch.el), y = c && c.top - top; if (!c || y - sizeFor(s.perch.el) * .9 < 58 || y > vh - 10) { const n = choose(true); if (n) s.perch = { el: n.el, u: .86 }; }
      if (s.perch) { const p = spot(s.perch); s.x = p.x; s.y = p.y; s.size = sizeFor(s.perch.el); s.mode = 'stand'; } if (s.move !== 'idle') { play('idle', { fade: 0 }); star.update(.01); }
    } else if (s.mode === 'air') {
      if (!s.goal) { const n = choose(true); if (n) { jumpTo(n.el, +(n.el.dataset.at ?? .5)); s.mode = 'air'; s.t = 0; s.from.y = top - 60; s.up = 20; s.dur = .8; play('air'); } }
      else { const k = Math.min(1, s.t / s.dur), p = spot(s.goal), px = s.x; s.x = s.from.x + (p.x - s.from.x) * k; s.air = 4 * k * (1 - k); s.y = s.from.y + (p.y - s.from.y) * (k * k * .35 + k * .65) - s.up * s.air; s.size = s.from.size + (sizeFor(s.goal.el) - s.from.size) * k; face = clamp((s.x - px) / dt / 260, -1, 1) * 1.05; s.sq += (1.06 - s.sq) * ease(10, dt); if (k >= 1) { s.air = 0; landed(); }
        else if (s.t > .12) { const y = p.y - top - ('ride' in s.goal.el.dataset ? 0 : s.vel * (s.dur - s.t)); if (y - sizeFor(s.goal.el) * .8 < 40 || y > vh) { const n = choose(true, .5); if (n && n.el !== s.goal.el) jumpTo(n.el, undefined, true); } } } // the page ran off: hop again in mid-air
    } else if (s.mode === 'crouch') {
      if (s.perch) { const p = spot(s.perch); s.from.x = s.x = p.x; s.from.y = s.y = p.y; } const p = spot(s.goal); face = clamp((p.x - s.x) / 160, -1, 1) * 1.05; if (s.t > .2) { s.mode = 'air'; s.t = 0; play('air', { fade: .08 }); s.sq = 1.16; }
    } else if (s.perch) {
      const b = box(s.perch.el), y = b.top - top, S = sizeFor(s.perch.el); s.size += (S - s.size) * ease(8, dt); s.y = b.top;
      if (s.mode === 'walk') { const d = s.wx - s.x, run = s.move === 'run', v = s.size * (run ? 3.1 : 1.15) * dt; face = Math.sign(d) * 1.12; if (Math.abs(d) <= v) { s.x = s.wx; s.mode = 'stand'; s.wait = 1.4 + Math.random() * 2.6; play('idle', { fade: .2 }); } else s.x += Math.sign(d) * v; s.u = s.perch.u = clamp((s.x - b.l) / Math.max(1, b.r - b.l), 0, 1); }
      else s.x = b.l + (b.r - b.l) * s.perch.u;
      if (s.mode === 'land' && s.t > .42) { s.mode = 'stand'; s.wait = .5 + Math.random() * 1.6; play('idle', { fade: .2 }); }
      if (s.mode === 'act' && s.t > s.len) { s.mode = 'stand'; s.wait = 1.5 + Math.random() * 2; play('idle', { fade: .2 }); }
      // the reader scrolled: get to somewhere they can see
      const lead = 'ride' in s.perch.el.dataset ? 0 : s.vel * .22; if ((y - s.size * .92 - Math.max(0, lead) < 52 || y - Math.min(0, lead) > vh - 8 || !b.vis) && s.mode !== 'crouch') { const n = choose(); if (n) jumpTo(n.el); }
      else if (s.mode === 'stand' || s.mode === 'nap') {
        const mx = M.x - s.x, my = M.y - (s.y - top - s.size * .5), near = Math.hypot(mx, my) < s.size * 1.1 && performance.now() - M.moved < 2500;
        if (s.mode === 'nap') { if (near || s.calm < .1) oneOff('wake', 1.45), s.calm = 0; }
        else if (near && M.sp > 1500 && s.t > 1) { oneOff('fall', 2); M.sp = 0; }
        else if (near && !s.met && !M.touch) { s.met = 1; oneOff(Math.random() < .6 ? 'wave' : 'purr', Math.random() < .6 ? 1.5 : 2.4); }
        else if (s.calm > 26) { s.mode = 'nap'; s.t = 0; play('lie'); }
        else if ((s.wait -= dt) < 0) {
          const r = Math.random(), wide = b.r - b.l > s.size * 1.2; s.wait = 2 + Math.random() * 3;
          if (wide && r < .55) walkTo(b.l + Math.random() * (b.r - b.l)); else if (r < .82) { const n = choose(); if (n && Math.abs(n.b.top - top - y) < vh * .6) jumpTo(n.el); } else if (r < .9) oneOff('stretch', 1.7); else oneOff('both', .62);
        }
        if (!near) s.met = 0;
      }
      if (s.mode === 'nap' && s.move === 'lie' && s.t > 1.3) play('sleep', { fade: .3 });
    }
    M.sp *= Math.exp(-dt * 6);
    // the body turns to where it is going, or a little towards the hand
    const cy = s.y - top - s.size * .52, lookX = clamp((M.x - s.x) / 420, -1, 1), lookY = clamp((M.y - cy) / 420, -1, 1), calm = s.mode === 'stand' || s.mode === 'land' || s.mode === 'act';
    s.yaw += ((calm ? lookX * .42 : face) - s.yaw) * ease(9, dt); lean.rotation.set(calm ? lookY * .12 : 0, s.yaw, 0);
    s.sv = (s.sv || 0) + ((1 - s.sq) * 210 - (s.sv || 0) * 13) * dt; if (s.mode !== 'air') s.sq += s.sv * dt; const w = 1 / Math.sqrt(s.sq); lean.scale.set(w, s.sq, w);
    eyes.forEach((e, i) => e.position.copy(rest[i])); if (!still) star.update(dt); eyes.forEach((e, i) => { rest[i].copy(e.position); if (s.mode !== 'nap') { e.position.x += lookX * .085; e.position.y -= lookY * .085; } });
    blob.material.uniforms.a.value = .42 * (1 - Math.min(1, s.air * 1.6)) * (s.perch || s.mode === 'air' ? 1 : 0); blob.visible = s.mode !== 'air';
    for (const m of fluff) if (m.visible) { m.v.y -= 11 * dt; m.position.addScaledVector(m.v, dt); m.rotation.z += dt * 7; m.life -= dt * 1.5; m.scale.setScalar(Math.max(.01, m.life)); if (m.life <= 0) m.visible = false; }
    fit(); canvas.style.transform = `translate3d(${(s.x - W / 2).toFixed(2)}px,${(s.y - W * (1 - FEET)).toFixed(2)}px,0)`;
    if (s.y > top - s.size && s.y < top + vh + s.size * 1.3) R.render(scene, cam);
  }
  addEventListener('scroll', () => { s.calm = 0; }, { passive: true });
  return { update, state: s, canvas, renderer: R, jumpTo, place(el, u = .5) { s.perch = { el, u }; s.mode = 'stand'; s.size = sizeFor(el); play('idle', { fade: 0 }); } };
}
