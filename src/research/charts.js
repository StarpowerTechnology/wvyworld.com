// The charts of what is inside SuperWVY. The pictures and these numbers were computed from models/superwvy-56b-zero-1m/model.bin.
{
const LANES = 126456, NEURONS = 139631;
// name, how many (word pieces, attention channels or neurons), weights, top and height in the picture in percent
const ATLAS = [
["Words in", 38827, 214895, 0.0, 10.862],
["Layer 0 feed forward", 11, 33, 11.441, 1.593],
["Layer 1 attention", 1643, 3315, 13.613, 3.041],
["Layer 1 feed forward", 731, 2455, 17.234, 2.534],
["Layer 2 attention", 498, 1020, 20.348, 2.317],
["Layer 2 feed forward", 53733, 243817, 23.244, 10.717],
["Layer 3 feed forward", 470, 1934, 34.54, 2.317],
["Layer 4 attention", 1968, 3993, 37.437, 3.186],
["Layer 4 feed forward", 632, 2545, 41.202, 2.39],
["Layer 5 attention", 16565, 33501, 44.171, 6.589],
["Layer 5 feed forward", 17366, 39942, 51.34, 6.734],
["Layer 6 attention", 24888, 49788, 58.653, 7.748],
["Layer 6 feed forward", 11990, 52173, 66.98, 5.793],
["Layer 7 attention", 21, 51, 73.353, 1.593],
["Layer 7 feed forward", 54687, 213866, 75.525, 10.862],
["Layer 8 feed forward", 11, 35, 86.966, 1.593],
["Words out", 38827, 94769, 89.138, 10.862]];
// name, neurons, how many of them fired, top, height
const FIRED = [
["Layer 0", 11, 9, 0.0, 3.183],
["Layer 1", 731, 384, 4.244, 22.546],
["Layer 2", 53733, 12775, 27.851, 30.504],
["Layer 3", 470, 22, 59.416, 3.183],
["Layer 4", 632, 6, 63.66, 3.183],
["Layer 5", 17366, 202, 67.905, 17.241],
["Layer 6", 11990, 5, 86.207, 5.305],
["Layer 7", 54687, 2, 92.573, 3.183],
["Layer 8", 11, 5, 96.817, 3.183]];
// name, attention weights, all other weights
const BARS = [
["Words in", 0, 214899],
["Layer 0", 0, 44],
["Layer 1", 3315, 3185],
["Layer 2", 1020, 297550],
["Layer 3", 0, 2404],
["Layer 4", 3993, 3172],
["Layer 5", 33501, 51215],
["Layer 6", 49788, 64150],
["Layer 7", 51, 268548],
["Layer 8", 0, 42],
["Words out", 0, 94769]];
const n = x => x.toLocaleString("en-US"), el = (tag,cls,text) => { const e = document.createElement(tag); if(cls) e.className = cls; if(text!=null) e.textContent = text; return e; };
const labels = (box,rows) => { const col = el("div","names"); for(const [name,,,top,h] of rows){ const s = el("span","",name); s.style.top = top+h/2+"%"; col.append(s); } box.prepend(col); };

for(const box of document.querySelectorAll("[data-atlas]")){
  labels(box,ATLAS); const plot = box.querySelector(".plot"), out = box.closest("figure").querySelector("output"), start = out.textContent, line = el("i","rule"); plot.append(line);
  const move = e => { const r = plot.getBoundingClientRect(), x = (e.clientX-r.left)/r.width, y = (e.clientY-r.top)/r.height*100; if(x<0||x>=1) return; const b = ATLAS.find(b=>y<b[3]+b[4]+.4)||ATLAS.at(-1); line.style.left = x*100+"%"; line.hidden = false;
    out.textContent = `Lane ${n(Math.floor(x*LANES))}. ${b[0]}: ${n(b[2])} weights across ${n(b[1])} ${/^Words/.test(b[0])?"word pieces":/attention/.test(b[0])?"channels":"neurons"}.`; };
  line.hidden = true; plot.addEventListener("pointermove",move); plot.addEventListener("pointerdown",move); plot.addEventListener("pointerleave",()=>{ line.hidden = true; out.textContent = start; });
}
for(const box of document.querySelectorAll("[data-fired]")) labels(box,FIRED);
for(const box of document.querySelectorAll("[data-bars]")){ const top = Math.max(...BARS.map(b=>b[1]+b[2]));
  for(const [name,att,rest] of BARS){ const row = el("div","row"), bar = el("span","track"); for(const [v,c] of [[att,"att"],[rest,"rest"]]) if(v){ const s = el("i",c); s.style.width = Math.max(v/top*100,.25)+"%"; bar.append(s); }
    row.append(el("b","",name),bar,el("span","v",n(att+rest))); row.title = att ? `${name}: ${n(att)} in attention, ${n(rest)} in feed forward` : `${name}: ${n(rest)}`; box.append(row); } }

// run the real model in this page and draw every neuron as it fires
const lab = document.querySelector("[data-think]");
if(lab){ const form = lab.querySelector("form"), input = form.querySelector("input"), go = form.querySelector("button"), pic = lab.querySelector(".plot"), said = lab.querySelector(".said"), out = lab.querySelector("output"), SIZE = [11,731,53733,470,632,17366,11990,54687,11], W = 1200, H = 566;
  let model, tok, run = 0, canvas;
  const script = src => new Promise((ok,no)=>{ const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = no; document.head.append(s); });
  async function load(){ if(model) return; const root = document.querySelector("script[src*='research/charts.js']").src.replace(/src\/research\/.*/,""); await script(root+"src/chat/superwvy.js");
    const r = await fetch(root+"models/superwvy-56b-zero-1m/model.bin"); if(!r.ok) throw 0; const raw = await new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer(), h = new DataView(raw), [a,b,c] = [0,4,8].map(i=>h.getUint32(i,true)), json = (at,len)=>JSON.parse(new TextDecoder().decode(new Uint8Array(raw,at,len))), end = 12+a+b+c;
    tok = new Tokenizer(json(12+a,b)); model = new Model(raw.slice(end+(8-end%8)%8),json(12,a)); }
  function draw(fires,steps,span){ const x = canvas.getContext("2d"), img = x.createImageData(W,H), d = img.data, [r,g,b] = getComputedStyle(lab).getPropertyValue("--write").match(/\w\w/g).map(v=>parseInt(v,16)), wide = Math.max(2,Math.floor(W/span));
    for(let i=0;i<fires.length;i+=3){ const l = fires[i+1], px = Math.floor(fires[i]/span*W), py = Math.floor((FIRED[l][3]+fires[i+2]/SIZE[l]*(FIRED[l][4]-.3))/100*H); for(let v=0;v<2;v++) for(let u=0;u<wide;u++){ if(px+u>=W||py+v>=H) continue; const o = ((py+v)*W+px+u)*4; d[o] = r; d[o+1] = g; d[o+2] = b; d[o+3] = Math.min(255,d[o+3]+110); } }
    x.putImageData(img,0,0); }
  async function think(q){ const id = ++run; go.disabled = true; out.textContent = model ? "Thinking" : "Loading the model, under 2 MB"; said.textContent = "";
    try{ await load(); }catch{ out.textContent = "The model didn\u2019t load. Check the connection and try again."; go.disabled = false; return; }
    go.disabled = false; if(!canvas){ canvas = el("canvas"); canvas.width = W; canvas.height = H; pic.replaceChildren(canvas); } canvas.setAttribute("role","img"); canvas.setAttribute("aria-label","Every neuron that fired while the model answered: "+q);
    const fires = []; let steps = 0; const step = (t,want) => { const f = model.fire = [], y = model.forward(t,want); for(let i=0;i<f.length;i+=2) fires.push(steps,f[i],f[i+1]); steps++; return y; };
    model.reset(); step(0,false); step(1,false); for(const t of tok.encode(q)) step(t,false); const asked = steps; let y = step(2), text = "", span = 32, done = false;
    while(!done){ const t0 = performance.now(); while(performance.now()-t0<40){ const t = model.sample(y,Math.random,1); if(t===model.cfg.eos_token_id||steps>20000){ done = true; break; } text += tok.text[t]; y = step(t); }
      if(done) span = steps; else while(span<steps) span *= 2; draw(fires,steps,span); said.textContent = text.replace(/\n (?=\S)/g,"\n").trimStart(); said.scrollTop = said.scrollHeight; const per = fires.length/3/steps;
      out.textContent = `${n(steps)} steps. On average ${per<10?per.toFixed(1):n(Math.round(per))} of ${n(NEURONS)} neurons fired at each one.`; await new Promise(r=>setTimeout(r,16)); if(id!==run) return; }
    model.fire = null; }
  form.addEventListener("submit",e=>{ e.preventDefault(); const q = input.value.trim(); if(q) think(q); });
  for(const b of lab.querySelectorAll("[data-ask]")) b.addEventListener("click",()=>{ input.value = b.textContent; think(b.textContent); });
}
}
