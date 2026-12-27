// The Empty-56M map: every idea in lane order, copied from map.json in the model's repo. Lane 0 is Hard cut, lane 364 is Knowing what it doesn't know, 365 to 511 are open land.
{
const CITY = [
["Film",[["Editing","Hard cut|Match cut|Jump cut|Smash cut|J cut|L cut|Speed ramp|Freeze frame|Whip|Montage|Pacing|Rhythm|Glitch|Datamosh|VHS|Collage"],["Directing","Concept|Treatment|Mood board|Shot list|Storyboard|Blocking|Performance|Symbolism|Theme|Visual motifs"],["Music videos","Performance|Narrative|Abstract|Cut to drums|Cut to drops|Lip sync|Playback speed|Visual hooks|Loops|One-takes"],["Story","Three act|Nonlinear|Dream logic|Want|Fear|Flaw|Tension|Release|Worldbuilding"],["Color","Grading|LUTs|Film emulation|Palettes|Contrast|Skin tones|Grain|Halation|Bloom"]]],
["Cameras",[["Framing","Wide shot|Medium|Close-up|Extreme close-up|Low angle|High angle|Dutch|Overhead|POV|Thirds|Symmetry|Leading lines|Negative space"],["Movement","Dolly|Crane|Steadicam|Handheld|Drone|Pan|Tilt|Orbit|Push in|Dolly zoom|Focus pull|Tracking"],["Lenses","Wide|Normal|Telephoto|Macro|Anamorphic|Fisheye|Tilt-shift|Aperture|Bokeh|Depth of field|Breathing"],["Exposure","Shutter angle|ISO|ND filters|Frame rate|Slow motion|Motion blur"]]],
["Lighting",[["Setups","Key|Fill|Back|Rim|Practicals|Rembrandt|Split|Butterfly|Silhouette|High key|Low key|Chiaroscuro"],["Quality","Hard|Soft|Bounced|Diffused|Color temperature|Gels|Neon|Strobes|Lasers|Projections"],["Atmosphere","Golden hour|Blue hour|Moonlight|Haze|Fog|God rays|Rain|Fire|Lens flare|Caustics"]]],
["3D and animation",[["Materials","Skin|Fur|Hair|Feathers|Cloth|Yarn|Leather|Denim|Glass|Crystal|Metal|Stone|Liquid|Roughness|Reflection|Translucency|Iridescence"],["Animation","Timing|Spacing|Easing|Arcs|Squash and stretch|Anticipation|Follow-through|Walk cycle|Dance|Faces|Hands|Rigging|Bones|Blending"],["Form","Primitives|Curves|Sculpting|Topology|Joints|Anatomy|Proportion|Silhouette|Procedural|Noise|Fractals"],["Simulation","Cloth physics|Water|Smoke|Fire|Particles|Crowds|Destruction|Wind|Gravity|Collisions"],["Rendering","Shaders|Shadows|Global illumination|Post-processing|Compositing|Three.js|GLSL|Performance"]]],
["Music",[["Beat making","808s|Glides|Kicks|Snares|Claps|Hi-hat rolls|Triplets|Swing|Bounce|Sampling|Chopping|Pitching|Layering|Beat switch|Drops|Half time"],["Theory","Natural minor|Harmonic minor|Melodic minor|Phrygian|Phrygian dominant|Lydian|Dorian|Chords|Sevenths|Suspensions|Borrowed chords|Tension|Dissonance|Voice leading"],["Sound design","Synths|Pads|Leads|Textures|Distortion|Reverb|Delay|Filters|Risers|Impacts|Reversed|Ambience"],["Vocals","Flow|Cadence|Melody|Ad-libs|Auto-Tune|Harmonies|Doubles|Humming|Hooks|Verses|Storytelling|Wordplay"],["Arrange and mix","Intro|Verse|Hook|Bridge|Outro|EQ|Compression|Sidechain|Saturation|Stereo width|Low end|Mastering"],["Lane","Experimental trap|Psychedelic|Dark ambient|Travis Scott|Kid Cudi|Kanye West|Album worlds|Eras|Sequencing"]]],
["Sound to picture",[["Sound drives image","Bass to camera shake|Bass to scale|Highs to sparkle|Highs to flicker|Highs to cuts"],["Time","BPM to frames|Beat markers|Energy to shot length"],["Final sound","Foley|Score|Silence"],["Mood","Phrygian to dark|Lydian to dreamy"]]],
["Art",[["Fundamentals","Composition|Color theory|Value|Line|Texture|Scale|Contrast|Beauty|Ugliness|Mystery|Humor"],["Movements","Pop surrealism|Surrealism|Pop art|Renaissance|Baroque|Neo-expressionism|Street art|Graffiti"],["Artists","Basquiat|Warhol|Michelangelo"]]],
["Culture",[["Life","Fame|Money|Faith|Struggle|Family|Mythology|Icons"],["Style","Fashion|Sneakers|Jewelry|Cars|Slang|Attitude"],["Places","Hollywood|The Hills|Los Angeles"],["Music roots","Hip-hop history|Southern rap|Club culture"]]],
["Nature",[["Land","Mountains|Desert|Ocean|Forest|Canyons"],["Living","Flowers|Trees|Fungi|Coral|Animals"],["Sky","Clouds|Storms|Stars|Seasons"],["Change","Growth|Decay|Erosion"]]],
["Science",[["Physics","Optics|Acoustics|Motion|Gravity|Fluids"],["Math","Vectors|Curves|Golden ratio|Fractals"],["Mind","Emotion|Memory|Attention|Dreams"],["Life","Anatomy|Cells|Evolution"],["Space","Planets|Nebulas|Black holes"]]],
["Understanding",[["Mood","Dark|Dreamy|Triumphant|Lonely"],["Taste","What to cut|What to keep|Why it works|Style without copying"],["Working together","Following direction|Taking notes|Revising"],["Honesty","Knowing what it doesn't know"]]],
];
const lanes = []; CITY.forEach(([hood,blocks],h)=>blocks.forEach(([block,names])=>names.split("|").forEach(name=>lanes.push({h,hood,block,name}))));
const OPEN = 512-lanes.length;   // the roads place.py builds first: from lane, to lane
const ROADS = [[207,353],[188,70],[193,115],[209,354]];

// the grid of 512
for(const box of document.querySelectorAll("[data-lanes]")){
  const grid = document.createElement("div"), out = document.createElement("div"), hoods = document.createElement("div");
  grid.className = "lanes"; out.className = "readout"; hoods.className = "hoods"; out.innerHTML = "<p></p><p></p>"; grid.tabIndex = 0;
  grid.setAttribute("role","application"); grid.setAttribute("aria-label","Map of the 512 lanes in Empty-56M. Use the arrow keys to read them one by one."); out.setAttribute("aria-live","polite");
  grid.innerHTML = Array.from({length:512},(_,i)=>`<i${lanes[i]?` class="n${lanes[i].h}"`:""}></i>`).join("");
  hoods.innerHTML = CITY.map(([n],h)=>`<button type="button" class="n${h}" aria-pressed="false">${n}</button>`).join("");
  box.prepend(grid,out,hoods);
  const cells = [...grid.children], [a,b] = out.children, tabs = [...hoods.children], calm = matchMedia("(prefers-reduced-motion:reduce)").matches;
  const svg = document.createElementNS("http://www.w3.org/2000/svg","svg"); svg.setAttribute("aria-hidden","true"); svg.innerHTML = '<path class="under"/><path/>'; grid.append(svg);
  let at = -1, turn = 0, busy = false, road = null;
  const clear = ()=>{ for(const c of grid.querySelectorAll(".on")) c.classList.remove("on"); for(const p of svg.children) p.setAttribute("d",""); road = null; };
  const line = (i,j)=>{ const mid = c=>[c.offsetLeft+c.offsetWidth/2,c.offsetTop+c.offsetHeight/2], [x,y] = mid(cells[i]), [u,v] = mid(cells[j]); for(const p of svg.children) p.setAttribute("d",`M${x} ${y}C${x} ${(y+v)/2} ${u} ${(y+v)/2} ${u} ${v}`); };
  const show = i=>{ clear(); at = i; cells[i].classList.add("on"); const l = lanes[i]; a.textContent = l?l.name:"Open land"; b.textContent = l?`${l.hood}, ${l.block.toLowerCase()}. Lane ${i}`:`Lane ${i} is free for a new idea`; };
  const drive = ()=>{ const [i,j] = ROADS[turn++%ROADS.length]; clear(); road = [i,j]; cells[i].classList.add("on"); cells[j].classList.add("on"); line(i,j); a.textContent = `${lanes[i].name} turns on ${lanes[j].name.toLowerCase()}`; b.textContent = `Lane ${i} to lane ${j}. One neuron, set by hand`; };
  const pick = h=>{ grid.classList.toggle("pick",h>=0); cells.forEach((c,i)=>c.classList.toggle("same",lanes[i]?.h===h)); tabs.forEach((t,i)=>t.setAttribute("aria-pressed",i===h)); };
  const hit = e=>{ const i = cells.indexOf(e.target); if(i>=0&&i!==at){ busy = true; show(i); } };
  grid.addEventListener("pointermove",hit); grid.addEventListener("pointerdown",hit); grid.addEventListener("pointerleave",()=>{ busy = document.activeElement===grid; at = -1; });
  grid.addEventListener("focus",()=>{ if(grid.matches(":focus-visible")){ busy = true; show(at<0?0:at); } }); grid.addEventListener("blur",()=>{ busy = false; at = -1; });
  grid.addEventListener("keydown",e=>{ const per = getComputedStyle(grid).gridTemplateColumns.split(" ").length, d = { ArrowRight:1, ArrowLeft:-1, ArrowDown:per, ArrowUp:-per }[e.key]; if(d){ e.preventDefault(); busy = true; show(Math.min(511,Math.max(0,at+d))); } });
  tabs.forEach((t,h)=>t.onclick=()=>{ if(t.getAttribute("aria-pressed")==="true"){ pick(-1); busy = false; return; } pick(h); busy = true; clear(); at = -1; const n = lanes.filter(l=>l.h===h); a.textContent = `${CITY[h][0]}: ${n.length} lanes`; b.textContent = CITY[h][1].map(x=>x[0]).join(", "); });
  addEventListener("resize",()=>road&&line(...road));
  drive(); if(!calm) setInterval(()=>{ if(!busy&&!document.hidden) drive(); },3400);
}
// the same map with every name written out
for(const box of document.querySelectorAll("[data-city]")) box.innerHTML = CITY.map(([hood,blocks],h)=>{ const from = lanes.findIndex(l=>l.h===h), n = lanes.filter(l=>l.h===h).length;
  return `<section class="hood n${h}"><h3>${hood} <small>Lanes ${from} to ${from+n-1}</small></h3>${blocks.map(([b,names])=>`<h4>${b}</h4><ul>${names.split("|").map(x=>`<li>${x}</li>`).join("")}</ul>`).join("")}</section>`; }).join("");
if(typeof module!=="undefined") module.exports = {lanes,OPEN,ROADS};
}
