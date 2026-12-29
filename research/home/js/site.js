// Puts the page together: test results, charts, the two models you can run, then the painted background, the cloth and the star.
import { createWorld } from './world.js';
import { createStar } from './star.js';
import { createCloth } from './cloth.js';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const el = (tag, props = {}, ...kids) => { const { cls, data, ...p } = props, e = Object.assign(document.createElement(tag), p); if (cls) e.className = cls; if (data) for (const k in data) e.dataset[k] = data[k]; e.append(...kids.filter(k => k != null)); return e; };
const WORD = { hit: ['✓', 'Got it'], part: ['~', 'Partly right'], miss: ['×', 'Missed'] };
const verdict = r => el('p', { cls: 'v ' + r.v }, el('i', { ariaHidden: 'true' }, WORD[r.v][0]), r.n === 'b13' ? 'Crashed' : WORD[r.v][1]);

// ---------------------------------------------------------------- charts
const EXAM = [['Same phrasing as training, new mix', 100, 80], ['Phrasing it has never seen', 85, 80], ['Edits to a scene it made', 97.5, 40], ['Off-topic questions', 80, 10], ['Questions about itself', 100, 6], ['Everything named at once', 100, 5], ['Things it doesn’t know', 80, 5], ['WVY World items', 75, 4]];
$('#exam').append(...EXAM.map(([n, v, c]) => { const i = el('i'); i.style.setProperty('--v', v + '%'); return el('div', { title: `${v}% of ${c} questions` }, el('span', {}, `${n} (${c})`), i, el('b', {}, v + '%')); }));
if (!still) { $('#exam').classList.add('off'); new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { $('#exam').classList.remove('off'); o.disconnect(); } }, { threshold: .3 }).observe($('#exam')); }

{ const THINGS = 'car truck bus boat plane rocket frog cat duck pig fish robot snowman mushroom tree pine cactus flower house bench chair table lamp fountain castle'.split(' '), LOOKS = ['smooth', 'pixel', 'low poly', 'clay', 'neon', 'wireframe'];
  const HID = [['pixel', 'car', '', 'passed, though the body is the colour of the paper', ''], ['wireframe', 'frog', '', '', ''], ['neon', 'house', '', 'failed: wrong colours', ''], ['clay', 'rocket', '', '', ''], ['low poly', 'bus', '', 'failed: that is a car', '']], box = $('#pairs'), out = $('#shown');
  const show = k => { const [a, b, ...n] = HID[k]; box.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x.dataset.k == k)); out.replaceChildren(el('p', {}, `“a ${a} ${b}”, never shown in training`), el('ul', {}, ...['three.js', 'SVG', 'SDF shader'].map((f, j) => { const i = el('i', { role: 'img', ariaLabel: `${a} ${b} in ${f}` }); i.style.backgroundPosition = `${j * 50}% ${k * 25}%`; return el('li', {}, i, `${f}: ${n[j] || 'passed'}`); }))); };
  const cell = (l, t) => { const k = HID.findIndex(h => h[0] === l && h[1] === t); return k < 0 ? el('i', { title: `${l} ${t}: trained` }) : el('button', { title: `${l} ${t}: hidden`, ariaLabel: `Show ${l} ${t}`, data: { k }, onclick: () => show(k) }, '?'); };
  const lay = () => { const tall = innerWidth <= 900; if (box.dataset.tall === String(tall)) return; box.dataset.tall = tall; box.replaceChildren(el('b'), ...(tall ? [...LOOKS.map(l => el('span', { cls: 'top' }, l === 'wireframe' ? 'wire' : l)), ...THINGS.flatMap(t => [el('span', {}, t), ...LOOKS.map(l => cell(l, t))])] : [...THINGS.map(t => el('span', {}, t)), ...LOOKS.flatMap(l => [el('div', {}, l), ...THINGS.map(t => cell(l, t))])])); show(+(out.dataset.k || 0)); };
  lay(); addEventListener('resize', lay); }

const HF = 'https://huggingface.co/StarpowerTechnology/';
$('#exps').append(...[
  ['WVY-Cartoon-14m', 'WVY-Cartoon-14m', '99.3%', 'of the traits came out right on 420 new characters. It knows 132 hand-drawn parts and mixes them into people nobody drew. These twelve were never in its training data.', 'wide'],
  ['WVY-3D-1M', 'WVY-3D-1M', '300 of 300', 'creatures it had never met were built with the right body plan, by one million weights.'],
  ['WVY-Image-Composition-101', 'WVY-Image-Composition-101', '119 of 119', 'hidden scenes drawn correctly after studying the other 361. Six animals, eight colours, 7.8 million weights.'],
  ['wvy-skater-v1', 'WVY-Skater-v1', '23 of 24', 'hidden stances right. It breaks when you ask for more than five tricks in a row.'],
  ['WVY-Guitarist-Demo', 'WVY-Guitarist', '94.2%', 'on 1,865 tests, with 6.5 million weights.'],
  ['WVY-Blender-5m', 'WVY-Blender-5m', '44 of 49', 'checks passed.'],
  ['WVY-3D-Characters-2M', 'WVY-3D-Characters-2M', '29.3%', 'is how often it gets the colour right. Every one of 60 files works and clothing is right 87.5% of the time, but animation only 44.1%. Two million weights is not enough for this one yet.', 'dark'],
  ['WVY-Lilac', 'WVY-Lilac', '8 files', 'is all WVY-Lilac can write. It learned them by heart and cannot make a ninth. We keep it as the example of a model that only remembers.', 'dark'],
].map(([id, n, big, t, c]) => { const a = el('article', { cls: c || '', data: { perch: '' } }), body = [el('a', { href: HF + id }, n), el('b', {}, big), el('p', {}, t)]; a.append(...(c === 'wide' ? [el('img', { src: 'home/img/cartoon.webp', alt: 'Twelve cartoon characters the model drew', loading: 'lazy' }), el('div', {}, ...body)] : body)); return a; }));

$('#sets').append(...[
  ['WVY-World-V1', 'Private, Hugging Face', 'This is what WVY-23M actually learned from: 111 hand-picked scene files, plus fur-coat scenes, short scenes made by our generator and a slice of plain knowledge text. The two art collections below did not train it directly.'],
  ['WVY-World-Art', 'Private, GitHub', '136 pieces and 1,250 objects, 1,446 HTML files in all. Each object comes with a description of 560 tokens, so a model can learn one thing at a time.'],
  ['ThreeJS-Art', 'Private, Hugging Face', 'It used to be called wvy-world-art. 90 objects and mechanics and 93 finished pieces, each with rendered pictures.'],
  ['3d-Objects', 'Public', '30 objects.', 1], ['GLB-Animals', 'Public', '128 animal models.', 1], ['WVY-World-Vehicles', 'Public', '5 vehicles.', 1], ['WVY-X-Games', 'Public', 'Skateboard tricks, one file for each trick or combination.', 1],
].map(([n, w, t, pub]) => el('article', {}, el('h3', {}, pub ? el('a', { href: HF.replace('.co/', '.co/datasets/') + n }, n) : n, el('em', { cls: pub ? 'pub' : '' }, w)), el('p', {}, t))));

// ---------------------------------------------------------------- the picture wall
fetch('home/data/world-art.json').then(r => r.json()).then(names => { const w = $('#wall'), d = w.firstElementChild, tag = w.lastElementChild; w.addEventListener('pointermove', e => { const r = d.getBoundingClientRect(), i = Math.floor((e.clientX - r.left) / r.width * 17) + 17 * Math.floor((e.clientY - r.top) / r.height * 8); if (names[i]) { const t = names[i].replace(/-/g, ' '); tag.textContent = t[0].toUpperCase() + t.slice(1); tag.classList.add('on'); } }); w.addEventListener('pointerleave', () => tag.classList.remove('on')); });
function wall() { const w = $('#wall'), r = w.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return; const k = still ? .5 : (innerHeight - r.top) / (innerHeight + r.height); w.firstElementChild.style.transform = `translate3d(${-(w.firstElementChild.offsetWidth - w.offsetWidth) * k}px,0,0)`; }

// ---------------------------------------------------------------- test results
let shows = 'a'; const player = $('#player');
function play(r) { player.querySelector('p').textContent = `“${r.q}”`; player.querySelector('.view').replaceChildren(el('p', {}, 'Loading the scene'), stageFor(`home/scenes/${r.n}.html`, r.q)); player.showModal(); }
const stageFor = (src, title) => { const f = el('iframe', { title }); f.setAttribute('sandbox', 'allow-scripts'); f.src = src; return f; }; // scenes are written by the models, so they are kept away from the rest of the site
const shut = () => { player.close(); player.querySelector('.view').replaceChildren(); }; $('#shut').onclick = shut; player.addEventListener('close', () => player.querySelector('.view').replaceChildren()); player.addEventListener('click', e => { if (e.target === player) shut(); });
fetch('home/data/tests.json').then(r => r.json()).then(all => {
  const scenes = m => all.filter(r => r.m === m && !r.talk), count = (m, v) => scenes(m).filter(r => r.v === v).length;
  $('#tally').append(...[['a', 'WVY-23M', `${count('a', 'hit')} of ${scenes('a').length} scenes had everything we asked for. The other ${count('a', 'part')} ran fine but left something out.`], ['b', 'SuperWVY-103B-Zero', `${count('b', 'hit')} of ${scenes('b').length} had everything. ${count('b', 'part')} left something out and ${count('b', 'miss')} crashed.`]].map(([m, n, t]) => el('div', {}, el('h3', {}, n), el('span', { cls: 'pips', role: 'img', ariaLabel: t }, ...scenes(m).slice().sort((a, b) => 'hpm'.indexOf(a.v[0]) - 'hpm'.indexOf(b.v[0])).map(r => el('i', { cls: r.v, title: r.q }, WORD[r.v][0]))), el('p', {}, t))));
  const draw = () => {
    $('#grid').replaceChildren(...scenes(shows).map(r => { const b = el('button', { ariaLabel: `Run the scene for: ${r.q}`, onclick: () => play(r) }, r.n === 'b13' ? el('img', { src: 'home/img/b13.svg', alt: 'No picture: the file stops with an error' }) : el('img', { src: `home/img/${r.n}.webp`, alt: '', loading: 'lazy' }), el('span', {}, r.n === 'b13' ? 'Run it anyway' : 'Run its file')); return el('article', { cls: 'shot', data: { perch: '' } }, b, el('div', {}, el('h3', {}, `“${r.q}”`), r.after ? el('p', {}, `Said right after “${r.after}”`) : null, verdict(r), el('p', {}, r.note), el('p', { cls: 'small' }, `Written in ${Math.round(r.s)} seconds`))); }));
    $('#talk').replaceChildren(...all.filter(r => r.m === shows && r.talk).map(r => el('article', { cls: 'talk' }, el('h4', {}, `“${r.q}”`), el('p', {}, r.say), verdict(r), el('small', {}, r.note))));
    relayout();
  };
  $$('.tabs button').forEach(b => b.onclick = () => { shows = b.dataset.m; $$('.tabs button').forEach(x => x.setAttribute('aria-pressed', x === b)); draw(); }); draw();
  const four = ['a2', 'a2-1', 'a2-2', 'a2-3'].map(n => all.find(r => r.n === n)); $('.stage').append(...four.map(r => el('img', { src: `home/img/${r.n}.webp`, alt: r.say }))); $('.says').append(...four.map(r => el('li', {}, el('q', {}, r.q), el('p', {}, r.say)))); relayout(); aim();
});
function chain() { const st = $('.stage'); if (!st.children.length) return; const r = $('.chain').getBoundingClientRect(); if (r.bottom < -200 || r.top > innerHeight + 200) return; const li = $$('.says li'), line = innerWidth <= 700 ? innerHeight * .74 : innerHeight * .52; let on = 0; li.forEach((l, i) => { const b = l.getBoundingClientRect(), c = b.top + b.height / 2, k = i ? Math.min(1, Math.max(0, (line + 130 - c) / 260)) : 1; if (c < line + 60) on = i; st.children[i].style.clipPath = k >= 1 ? 'none' : `polygon(0 0,${k * 125}% 0,${k * 125 - 25}% 100%,0 100%)`; }); li.forEach((l, i) => l.classList.toggle('on', i === on)); }

// ---------------------------------------------------------------- run the models here
{ const MODEL = { a: { file: '../src/chat/model-worker.js', temp: 0, size: 46, ideas: ['Make 3 flamingos flying around cherry trees at sunset', '2 pink owls and maple trees in stained glass at night', 'make it marble'] }, b: { file: '../src/chat/superwvy-worker.js?m=superwvy-103b-zero-1.6m', temp: 0, size: 2.75, ideas: ['a dragon', 'a giraffe at sunrise', 'a robot walking a dog', 'make it stained glass'] } };
  const CODE = /`{3}html\n([\s\S]*?)\n`{3}/, minds = {}, log = $('#log'), send = $('#send'), q = $('#q'); let busy = 0, ids = 0;
  const pick = () => document.querySelector('[name=m]:checked').value, ideas = () => { $('#ideas').replaceChildren(...MODEL[pick()].ideas.map(t => el('button', { type: 'button', onclick: () => { q.value = t; ask(); } }, t))); };
  $$('[name=m]').forEach(r => r.addEventListener('change', ideas)); ideas();
  const say = (cls, t) => { const p = el('p', { cls }, t); log.append(p); log.scrollTop = 1e6; return p; };
  function mind(m, line) { if (minds[m]) return minds[m]; const M = MODEL[m], w = new Worker(M.file), me = minds[m] = { w, turns: [], on: null }, bar = m === 'a' ? el('progress', { max: 1, value: 0 }) : null; line.textContent = `Loading the model, ${M.size} MB`; if (bar) line.append(bar);
    me.ready = new Promise((ok, no) => { w.onmessage = ({ data: d }) => { if (d.load !== undefined && bar) bar.value = d.load; else if (d.ready) { bar?.remove(); ok(); } else if (d.error && d.id === undefined) no(new Error(d.error)); else me.on?.(d); }; w.onerror = e => no(new Error(e.message || 'it did not start')); }); w.postMessage({ load: true }); return me; }
  async function ask() { const text = q.value.trim(); if (!text || busy) return; busy = 1; send.disabled = true; q.value = ''; const m = pick(); say('me', text); const line = say('', 'Thinking');
    try { const me = mind(m, line); await me.ready; const id = ++ids, turn = { q: text }, clip = t => t.split('```')[0].replace('🌊', '').trim();
      const done = await new Promise((ok, no) => { me.on = d => { if (d.id !== id) return; if (d.error) return no(new Error(d.error)); if (d.done) return ok(d); const n = d.text.length; line.textContent = d.text.includes('```') ? `${clip(d.text)}\nWriting the scene, ${n.toLocaleString('en-US')} characters so far` : d.text || 'Thinking'; log.scrollTop = 1e6; }; me.w.postMessage({ id, turns: [...me.turns, turn], temp: MODEL[m].temp }); });
      Object.assign(turn, { a: done.text, t: done.t }); me.turns = [...me.turns, turn].slice(-4); const code = done.text.match(CODE)?.[1]; line.textContent = clip(done.text) + (code ? `\nDone in ${(done.ms / 1000).toFixed(1)} seconds.` : '');
      if (code) { const f = el('iframe', { title: text, src: '../viewer.html' }); f.setAttribute('sandbox', 'allow-scripts'); f.onload = () => { f.onload = null; f.contentWindow.postMessage(code, '*'); }; $('#view').replaceChildren(el('p', {}, 'Building the scene. A film can take a few seconds to start.'), f); if (innerWidth <= 900) $('#view').scrollIntoView({ block: 'center' }); }
    } catch (e) { console.warn(e); minds[m]?.w.terminate(); delete minds[m]; line.textContent = 'That didn’t work on this device. Reload the page to try again, or watch the saved scenes above.'; }
    busy = 0; send.disabled = false; log.scrollTop = 1e6; }
  $('#askform').addEventListener('submit', e => { e.preventDefault(); ask(); }); }

// ---------------------------------------------------------------- video only plays while you can see it
if (!still) { const vis = new IntersectionObserver(es => es.forEach(e => e.isIntersecting ? e.target.play().catch(() => {}) : e.target.pause()), { threshold: .25 }); $$('video').forEach(v => vis.observe(v)); }

// ---------------------------------------------------------------- sky, cloth, star
const make = (what, f) => { try { return f(); } catch (e) { console.warn(what + ' is off:', e.message); return null; } }; // no WebGL: the page still reads
const world = make('sky', () => createWorld($('#sky'), { still })), cloth = make('cloth', () => createCloth($('#cloth'), { still })), star = make('star', () => createStar({ still }));
if (!world) { const C = { coral: '#ff7f60', cream: '#fff1dc', malachite: '#0d5745', peach: '#ffc9a6' }; $$('[data-sky]').forEach(s => s.style.background = C[s.dataset.sky]); }
// a link straight to a section: the cards arrive after the browser has jumped, so aim again unless the reader has moved
let moved = performance.getEntriesByType('navigation')[0]?.type !== 'navigate'; ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(n => addEventListener(n, () => moved = true, { once: true, passive: true }));
function aim() { if (location.hash && !moved) requestAnimationFrame(() => document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'instant' })); }
let tid = 0; function relayout() { clearTimeout(tid); tid = setTimeout(() => { world?.measure(); cloth?.measure(); dirty = 3; }, 60); }
let dirty = 3; addEventListener('resize', relayout); new ResizeObserver(relayout).observe(document.body); document.fonts?.ready.then(relayout); addEventListener('scroll', () => dirty = 2, { passive: true });
let last = 0, slow = 0, quick = 0; const times = window.__times = [];
function frame(now) { requestAnimationFrame(frame); const raw = (now - last) / 1000, dt = Math.min(.05, raw); last = now; if (document.hidden || player.open) return; wall(); chain();
  if (still) { if (dirty-- <= 0) return; }
  world?.draw(still ? 0 : dt); cloth?.draw(dt); star?.update(dt);
  times.push(raw * 1000); if (times.length > 240) times.shift();
  // a slow machine gets a coarser background, never a slower page
  if (world && !still && now > 1500 && raw < .5) { if (raw > .024) { slow++; quick = 0; } else { quick++; slow = Math.max(0, slow - .5); } if (slow > 18 && world.quality > .4) { world.quality = world.quality * .75; slow = 0; } } }
requestAnimationFrame(t => { last = t; frame(t); }); Object.assign(window, { wvy: { world, star, cloth } });
