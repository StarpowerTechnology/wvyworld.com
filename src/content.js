/* ============================================================================
   EDIT YOUR SITE HERE.

   The site opens in space. Every planet is a page with its own scroll.
   CHAPTERS: the slides of the About Us planet, one block = one stop. Reorder freely,
   but keep the "space" stop last: it is the opening view, and where the tour ends.

   id      address of the stop (#materials) and what links point to
   title   big knitted words. A-Z 0-9 . , ! ? ' - & + / :
   line    small embroidered sentence under the title. Leave out for none
   long    how much scrolling the stop gets. 1 is normal, 2 is twice as long
   shot    where the camera goes: island, flock, dolly, palms, sea, devices, race,
           star, power, space (also ready: bloom, party, wade, farewell)
   yarn    [front of the letters, sides of the letters, small sentence]
   sky     [horizon, middle, top]     sun  [colour, strength]
   text    optional nudges: x, y (-1 to 1), w, h (share of the screen), d (distance), turn
   birds, letters, trunks, leaves, sea: things that evolve while you scroll
   ========================================================================== */
export const CHAPTERS = [
  { id:"about", title:"About Us", line:"The new wave", shot:"island",
    yarn:["#fff3e2","#ff4f6d","#fff3e2"] },
  { id:"animations", title:"3D Animations", line:"Sculpted with a unique style", long:2.6, shot:"flock",
    birds:["flamingo","macaw","toucan","owl","falcon"],
    yarn:["#fff6e4","#e0245e","#fff6e4"], sky:["#ffc36a","#f2708a","#7a3f9f"], sun:["#ffdfb0",4.4] },
  { id:"camera", title:"Camera Control", line:"The shot you imagined", long:2.2, shot:"dolly",
    yarn:["#fff0d8","#ff4f7d","#fff6e4"], sky:["#ffd79a","#3fa9ae","#12607f"], sun:["#fff0d0",4.6] },
  { id:"materials", title:"Materials", line:"Get every detail", long:3, shot:"palms",
    letters:["yarn","leopard","stainedglass","opal","hologram"], trunks:["yarn","birch","croc","damascus","marble"], leaves:["yarn","stainedglass","peacock","malachite","jade"],
    yarn:["#ffd84a","#e8486a","#fff6e4"], sky:["#ffc48a","#2f9aa8","#0f4f74"], sun:["#fff0d0",4.6] },
  { id:"wavy", title:"Be Wavy", line:"Realistic water simulation", long:2.6, shot:"sea", sea:true, letters:["yarn","ceramic","water"],
    yarn:["#eafcf4","#0f8f9c","#fff6e4"], sky:["#ffd08a","#ff8468","#4c5fae"], sun:["#ffd09a",4.8] },
  { id:"local", title:"Local Models", line:"Runs on any device", long:1.3, shot:"devices",
    yarn:["#fff6e4","#1fa6a8","#fff6e4"], sky:["#ffb3a8","#c4619f","#4f4aa6"], sun:["#ffd8c8",4.1] },
  { id:"fast", title:"Super Fast", line:"Create art in seconds", long:1.3, shot:"race",
    yarn:["#ffd84a","#e0245e","#fff6e4"], sky:["#ffcf5a","#ff5a3c","#c01f56"], sun:["#ffd9a0",4.6] },
  { id:"stars", title:"Aim For The Stars", line:"There's no limit to your imagination", long:1.4, shot:"star",
    yarn:["#fff3c4","#7a5cf0","#fff3e2"], sky:["#5b2a74","#1f2263","#080b2e"], sun:["#a9b6ff",2.1] },
  { id:"starpower", title:"Starpower Activated", long:1.4, shot:"power", letters:["yarn","gold"],
    yarn:["#fff3e2","#ff4f6d"], sky:["#ff7a2e","#a3195b","#23104f"], sun:["#ffc070",3.6] },
  { id:"home", title:"WVY World", line:"Pick a planet", long:3, shot:"space",
    yarn:["#fff3e2","#ff4f6d","#ffd84a"], sky:["#7a2a6a","#2a1460","#0a0628"], sun:["#ffe6cf",3.9] },
];

/* PLANETS: the buttons of the site. "ready:false" shows the planet with a Soon tag.
   wide / tall: [x, y, size] on a landscape and on a portrait screen. x and y run from -1 to 1. */
/* STAR: the only light. x and y on the screen, size, and how deep it hangs (1 = as far as the About Us planet, smaller = nearer to you).
   Move it and every shadow follows. */
export const STAR = { wide:[.72,.62,.2,.95], tall:[.7,.86,.06,.7] };
export const HOME = { R:26, wide:[-.56,-.4,.21], tall:[-.5,-.5,.13] };
export const PLANETS = [
  { id:"about", name:"About Us", ready:true, home:true, ...HOME },
  { id:"open-source", name:"Open Source", ready:true, R:20, wide:[-.07,-.09,.155], tall:[.1,-.14,.11] },
  { id:"chat", name:"Chat", ready:true, R:16, guest:"room", wide:[.4,-.56,.13], tall:[-.5,.22,.075] },
  { id:"research", name:"Research", ready:true, R:12, guest:"night", ring:true, wide:[.62,-.06,.095], tall:[.5,-.62,.06] },
  { id:"contact", name:"Contact", ready:true, R:10, guest:"field", wide:[-.6,.2,.085], tall:[.52,.24,.06] },
];

/* The Open Source planet: two stops. Scroll once for the words beside the tree, keep going for the model card. */
export const OPEN = { id:"open-source", title:"Small Models Big Worlds", line:"We build small models for 3D art, animation and games",
  yarn:["#fff3e2","#ff5f9c","#ffe3ef"], letters:["yarn"] };
export const MODEL = { id:"wvy-23m", title:"WVY-23M", line:"Writes 3D scenes right in your browser", yarn:["#ffd84a","#ff4f6d","#fff3e2"], letters:["yarn"],
  card:{ owner:"StarpowerTechnology", name:"WVY-23M", facts:"23M parameters", button:"Open on Hugging Face", url:"https://huggingface.co/StarpowerTechnology/WVY-23M" } };

/* The Research planet (Night Island). Give a stop a title and a line and they can be knitted beside it later. */
export const NIGHT = [
  { id:"research", title:"Research" },
];

/* The Contact planet: three knitted badges beside the sunflower.
   draw: one of the patterns in src/worlds/contact-badges.js (code, cube, talk).
   logo: the address of an svg or png, for example "img/github.svg". When it is set, that picture is knitted instead. */
export const CONTACT = { id:"contact", title:"Contact", line:"Find WVY World on GitHub, Hugging Face and Discord", links:[
  { name:"GitHub", url:"https://github.com/StarpowerTechnology", draw:"code", logo:"" },
  { name:"Hugging Face", url:"https://huggingface.co/StarpowerTechnology", draw:"cube", logo:"" },
  { name:"Discord", url:"https://discord.gg/GFBadvXq", draw:"talk", logo:"" },
] };

/* The Chat planet. models: the picker under the prompt bar. The first one is used until people pick another.
   hello and ideas: what an empty chat says, and the patches people can tap before they type.
   film: about how many characters a finished scene has, for the progress line.   worker: the file in src/chat that runs it. */
export const CHAT = { id:"chat", title:"Chat", ask:"Message WVY", models:[
  { id:"superwvy-103b-zero-1.6m", name:"SuperWVY-103B-Zero-1.6M", line:"People, the car, whole scenes", worker:"superwvy-worker.js?m=superwvy-103b-zero-1.6m", film:207000, heat:{ start:1, max:2 },
    hello:"What's good. I'm SuperWVY. Tell me who's in it, where they at and what it's made of, and I'll build the scene.",
    ideas:["Make a rapper in a red puffer next to a jade car in tokyo at night","Make a chrome car in the desert at sunset","What can you make?"] },
  { id:"superwvy-2", name:"SuperWVY-2", line:"Talks, stories and films", worker:"superwvy-worker.js?m=superwvy-2", film:142000, heat:{ start:1, max:2 },
    hello:"What's good. I'm SuperWVY-2. Talk to me, or tell me a story and I'll film it.",
    ideas:["An astronaut finds a robot on the moon and they dance","Make a jade fox in the snow at night","What can you make?"] },
  { id:"superwvy-round-4", name:"SuperWVY Round 4", line:"Test version. Stories, step by step", worker:"superwvy-worker.js?m=superwvy-round-4", film:140000, heat:{ start:1, max:2 },
    hello:"What's good. I'm SuperWVY, round 4. Tell me a story, one thing at a time, and I'll film it.",
    ideas:["An astronaut finds a robot on the moon and they dance","A monkey steals a skateboard from a kid and rides away","Make a jade fox in the snow at night"] },
  { id:"superwvy-56b-zero-1m", name:"SuperWVY-56B-Zero-1M", line:"Films, stories and lessons", worker:"superwvy-worker.js", film:48500, heat:{ start:1, max:2 }, // temperature: where the slider starts and ends
    hello:"Sup! I'm SuperWVY. I make 3D films, tell stories and teach.",
    ideas:["Make a jade fox in the snow at night","Tell me a story about a lonely robot","What can you make?"] },
  { id:"wvy-23m", name:"WVY-23M", line:"Builds yarn islands", worker:"model-worker.js", film:11500, heat:{ start:.7, max:1.5 }, // warmer than this and its code falls apart
    hello:"Sup! I'm WVY, a tiny art model. Tell me what island to build.",
    ideas:["Make 3 flamingos around cherry trees at sunset","Make a yarn island with owls at night","What can you make?"] },
] };
