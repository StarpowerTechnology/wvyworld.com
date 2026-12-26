// One page, one canvas, one camera: the island, space, and the worlds on the planets.
import * as THREE from '../vendor/three.module.min.js';
import { WebGLRenderer, Scene, PerspectiveCamera, ShaderChunk, DirectionalLight, HemisphereLight, Euler, Vector3, Quaternion, Matrix4, Color } from '../vendor/three.module.min.js';
import * as W from './worlds/about-island.js';
import { createCherry, installSoftShadows } from './worlds/open-source-tree.js';
import { makeUniverse, GUESTS, flare } from './core/universe.js';
import { makeCard, SIZE } from './worlds/model-card.js';
import { CHAPTERS, PLANETS, HOME, STAR, OPEN, MODEL, NIGHT, CHAT, CONTACT } from './content.js';
import { VISIT, poseOf, monitor, lean, tour } from './core/flights.js';
import { spot, pictures } from './worlds/contact-badges.js';
import { mascotKit } from './worlds/mascot.js';
import { makeGuest } from './core/world-loader.js';
import { GAS, cloudFall } from './worlds/chat-planet.js';
import { makeChat } from './chat/chat.js';
import { Pace } from './core/pace.js';
import { makeDetail } from './core/detail.js';
import { Postcard, Rack } from './core/postcards.js';
import { Uni, arc } from './core/layout.js';
const { $n, I, Et, Dt, Bt, HOLD, ease, Nr } = W, $=id=>document.getElementById(id), nap=()=>{ bar(); return new Promise(r=>setTimeout(r,20)); };
// the bar under the star: one step for every part of the world that is finished. The browser glides it along by itself, also while the page is busy
let steps=0, filled=0; function bar(to){ const b=document.querySelector("#loader b"); if(!b) return; if(!steps++){ filled=new DOMMatrix(getComputedStyle(b).transform).a; b.style.animation="none"; b.style.transform=`scaleX(${filled})`; void b.offsetWidth; } filled=Math.max(filled,to??Math.min(.95,.12+.83*steps/STEPS)); b.style.transform=`scaleX(${filled})`; }
const STEPS=CHAPTERS.length+22;

{ // the words again for search engines and screen readers, the chapter menu, and the planet buttons
  const el=(t,p,o={})=>{ const e=Object.assign(document.createElement(t),o); p.append(e); return e; }, home=CHAPTERS.at(-1), say=(c,h)=>{ const s=el("section",$("story")); el(h,s,{textContent:c.title}); if(c.line) el("p",s,{textContent:c.line}); return s; };
  say(home,"h1"); CHAPTERS.slice(0,-1).forEach(c=>{ say(c,"h2"); const a=el("a",$("rail"),{href:"#"+c.id}); el("span",a,{textContent:c.title}); }); say(CHAT,"h2"); say(CONTACT,"h2"); CONTACT.links.forEach(l=>{ for(const k of ["ghost","btn"]){ const a=el("a",$("links"),{href:l.url,target:"_blank",rel:"noopener",className:k,textContent:l.name}); if(k==="ghost"){ a.tabIndex=-1; a.setAttribute("aria-hidden","true"); } } }); for(const n of NIGHT) if(n.title) say(n,"h2"); say(OPEN,"h2"); el("a",say(MODEL,"h2"),{href:MODEL.card.url,textContent:MODEL.card.button,tabIndex:-1});
  for(const p of PLANETS){ const a=el("a",$("planets"),{href:"#"+p.id,textContent:p.ready?p.name:p.name+", coming soon"}); if(!p.ready) a.setAttribute("aria-disabled","true"); }
  Object.assign($("card"),{href:MODEL.card.url}); $("card").setAttribute("aria-label",MODEL.card.button+": "+MODEL.card.owner+"/"+MODEL.card.name);
}

async function start(){ const first=location.hash.slice(1);
  const canvas=$("gl"), coarse=matchMedia("(pointer: coarse)").matches, calm=matchMedia("(prefers-reduced-motion: reduce)").matches, tier=coarse||Math.min(innerWidth,innerHeight)<520?0:1;
  W.rh(tier); const gl=new WebGLRenderer({canvas,antialias:false,powerPreference:"high-performance"});
  gl.shadowMap.enabled=true; gl.shadowMap.type=1; gl.shadowMap.autoUpdate=false; gl.setPixelRatio(1);
  // each world has its own soft-shadow code; three.js reads it when a world is drawn for the first time
  const plain=ShaderChunk.shadowmap_pars_fragment; W.oh(tier); const shadeA=ShaderChunk.shadowmap_pars_fragment; ShaderChunk.shadowmap_pars_fragment=plain; installSoftShadows(tier); const shadeB=ShaderChunk.shadowmap_pars_fragment; ShaderChunk.shadowmap_pars_fragment=shadeA;

  const scene=new Scene(), camera=new PerspectiveCamera(45,1,.12,2400);
  // the worlds that bring their own renderer are built in their own threads, one after another, once the first picture is up
  const guests={}, still=!!window.__still; for(const [id,v] of Object.entries(VISIT)){ const z=v.stops[0](1.6), arr=p=>({pos:p.pos.toArray(),q:p.q.toArray(),fov:p.fov,focus:p.focus||20,ap:1}), G0=GUESTS[v.guest], far=G0.look.clone().multiplyScalar(G0.R*14).add(G0.c), fq=new PerspectiveCamera(); fq.position.copy(far); fq.lookAt(G0.c);
    const space={pos:far.toArray(),q:fq.quaternion.toArray(),fov:18,focus:200,ap:1,k:0,curve:v.curve(1e3),dt:.016}, land={...arr(z),k:1,curve:0,open:1,dt:.016}; const q=guests[id]={ id, v, vis:0, ramp:0, skip:id==="contact", o:null, g:makeGuest({extra:id==="contact"?pictures(CONTACT.links):null,id:v.guest,file:v.file,make:v.make,lite:!tier,local:still,warm:still?[]:id==="chat"?[land]:[space,{...arr(z),k:.5,curve:v.curve(1e3)*.5,dt:.016},land]}) }; q.g.size(Math.max(2,canvas.clientWidth),Math.max(2,canvas.clientHeight),devicePixelRatio||1); }
  await nap(); const sky=W.hh(gl,scene,tier), lights=W.ah(scene,tier);
  await nap(); W.Flock.setup(CHAPTERS.find(c=>c.birds)?.birds||["flamingo"]); W.Flock.set(0); const isle=W.mh(scene); await nap(); const yacht=W.Th(scene); await nap(); const birds=W.bh(scene);
  await nap(); const sea=W.dh(scene,tier), wind=W.Ah(scene,tier); sea.uni.uYacht.value.set(W.Fe.x,W.Fe.z,W.Fe.yaw);
  lights.fill.color.set("#ffe6d8"); lights.fill.intensity=1.25; const story=W.makeStory(scene,{birds,yacht,isle},lights), N=story.stops.length;
  for(const st of story.stops){ story.build(st); await nap(); }
  const shine=flare(), logo=mascotKit(THREE)({lite:true}); sky.star.parent.add(shine.m,logo.object); logo.object.traverse(o=>{ if(!o.isMesh) return; o.castShadow=o.receiveShadow=false; o.frustumCulled=false; if(!o.material.lit){ o.material.lit=true; o.material.onBeforeCompile=s=>{ s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\nvec3 yarn=diffuseColor.rgb; diffuseColor.rgb*=.3; totalEmissiveRadiance+=yarn*vec3(.98,1.,.95)*(.22+1.75*pow(clamp(dot(normal,normalize(vec3(-.45,.55,.7))),0.,1.),1.7));'); }; } }); const water=W.makeWater(gl), devices=W.makeDevices(), streaks=W.makeStreaks(), power=W.makePower(sky.star), cam2=new PerspectiveCamera(38,1.6,.12,900); scene.add(devices.g,streaks.m);
  const eyes=[]; scene.traverse(o=>{ if(o.userData.ball) eyes.push(o); });
  await nap(); const uni=makeUniverse(scene); await nap(); const B=await createCherry(gl,tier), camB=B.cam;
  await nap();
  // the knitted words of the open source page: drawn with the cherry world, lit by their own lamps
  const page=new Scene(), key=new DirectionalLight("#ffe9dc",3.1), rim=new DirectionalLight("#ff7fc0",2.4); key.position.set(-3,6,9); rim.position.set(-7,5,-6); page.add(key,rim,new HemisphereLight("#d9b8ff","#5a2140",1.1));
  const stand=(p,t,pt,tt)=>{ const pos=I(), tgt=I(), a=I(...p), b=I(...pt), c=I(...t), d=I(...tt); return ()=>{ const k=Et((1.15-Uni.a)/.5); return { pos:pos.lerpVectors(a,b,k), tgt:tgt.lerpVectors(c,d,k), mm:25.7, ap:.3, near:I(), subject:I(0,4,0) }; }; };
  const openP=story.make(OPEN,40,page,{ text:{x:-.475,y:-.13,w:.43,h:.36,d:7,stick:1,turn:.14,lines:2}, at:stand([.8,2.2,14.6],[-4.3,4.5,0],[2.2,2.3,15.5],[-1.1,8.2,0]) });
  const model=story.make(MODEL,41,page,{ text:{x:.44,y:.52,w:.42,h:.2,ty:.62,th:.13,d:7,stick:1,turn:-.1}, at:stand([2.4,3.6,28],[9,5.4,0],[1.5,3.8,28],[.4,10.5,0]) });
  story.build(openP); story.build(model); const card=makeCard(MODEL.card); page.add(card.root);
  const free=W.Ph({cam:camera,birds,yacht,isle,star:sky.star}), lens=W.Za(gl,tier); await nap();

  for(const q of Object.values(guests)) q.o=uni.list.find(o=>o.p.id===q.id); const fall=cloudFall(); uni.over.add(fall.m); let refit=false;
  let made=false, zoom=0, still2=0; const badges=[...$("links").children]; badges.forEach((a,i)=>{ for(const [n,k] of [["pointerenter",1],["pointerleave",0],["focus",1],["blur",0]]) a.addEventListener(n,()=>{ badges.hot=k?i>>1:-1; }); }); badges.hot=-1; const chat=makeChat({ onTalk:m=>guests.chat.g.chat(m), onOpen:name=>{ made=!!name; guests.chat.g.chat({open:name}); document.body.classList.toggle("filed",made); }, onType(){ guests.chat.g.chat({listen:true}); clearTimeout(hush); hush=setTimeout(()=>guests.chat.g.chat({listen:false}),1800); } }); let hush=0, asm=0, touring=0, tourT=0;
  const visitor={ st:{keys:new Set(),stick:[0,0],wantFov:40,ap:1}, dx:0, dy:0, zk:1, ik:1, look(x,y){ this.dx+=x; this.dy+=y; }, zoom(k){ this.zk*=k; }, iris(k){ this.ik*=k; }, stir:false };
  let w=2,h=2,css="", weak=!tier||(navigator.hardwareConcurrency||8)<=4; const paceW=new Pace(tier?1.1e6:6.5e5), paceS=new Pace(tier?1.5e6:1.3e6,tier?3.2e6:1.6e6); let pace=paceS;
  const resize=()=>{ const cw=Math.max(2,canvas.clientWidth), ch=Math.max(2,canvas.clientHeight), dp=devicePixelRatio||1, r=pace.ratio(cw,ch,Math.min(dp,pace===paceS?2:tier?1.6:1.25)); w=Math.round(cw*r); h=Math.round(ch*r); gl.setSize(w,h,false); lens.setSize(w,h); Uni.a=cw/ch; if(css!==(css=[cw,ch,dp].join())) for(const v of Object.values(guests)) v.g.size(cw,ch,dp); };
  resize(); addEventListener("resize",()=>{ refit=true; });

  // heavy little stitches that nobody can see from space
  const fine=[]; for(const o of scene.children) if(o!==sky.star.parent.parent&&!story.stops.some(t=>t.group===o)&&!uni.list.some(p=>[p.name,p.soon,p.air].includes(o))) o.traverse(m=>{ if(m.isInstancedMesh||m.isLineSegments) fine.push(m); }); const detail=makeDetail(scene);
  // POSTCARDS (core/postcards.js): in space the island, the cherry world, the title, the names and the star are small pictures that are redrawn piece by piece
  const LIVE=1<<30, rack=new Rack(gl), ending=story.stops[N-1], always=new Set([sky.star.parent.parent,shine.m,...uni.list.flatMap(o=>[o.air,o.gas?.m,o.name,o.soon])]); let cardsOn=false, aboutLive=true;
  const only=(o,bit)=>o.traverse(x=>{ if(x.isLight) x.layers.enableAll(); else x.layers.mask=bit; }); sky.star.traverse(x=>x.layers.mask=LIVE); for(const st of story.stops) if(st!==ending) only(st.group,LIVE); only(devices.g,LIVE); only(streaks.m,LIVE); cam2.layers.enableAll();
  const island=scene.children.filter(o=>!always.has(o)&&o!==devices.g&&o!==streaks.m&&!story.stops.some(t=>t.group===o));
  const cardA=rack.add(new Postcard({ scene, roots:island, slices:10, every:.08, scale:1.15, place(c){ c.at.copy(uni.list[0].centre); c.hw=c.hh=HOME.R*1.5; }, before(cam,px){ birds.update(BT); yacht.update(T); wind.update(T); detail.update(cam,px,true,cardA.bits); } }));
  const bCam=new PerspectiveCamera(), cardB=rack.add(new Postcard({ scene:B.scene, roots:[B.scene], slices:6, every:.1, scale:1.15, place(c){ c.at.copy(uni.list[1].centre); c.hw=c.hh=uni.list[1].p.R*1.5; }, matrix(cam){ bCam.layers.mask=cam.layers.mask; return bCam; },
    before(cam){ const m=1/uni.list[1].world.getMaxScaleOnAxis(); bCam.position.copy(cam.position).applyMatrix4(uni.inv); bCam.quaternion.copy(uni.rot).invert().multiply(cam.quaternion); Object.assign(bCam,{fov:cam.fov,aspect:cam.aspect,near:cam.near*m,far:cam.far*m}); bCam.updateProjectionMatrix(); bCam.updateMatrixWorld(true); B.update(T,0,1/20,uni.list[1].sun.clone().applyQuaternion(uni.rot.clone().invert())); } }));
  // the title is always taken whole and in one go: its letters never stand still, and they give way to the mouse
  const cardT=new Postcard({ scene, roots:[ending.group], slices:1, scale:1.1, place(c){ const g=ending.group, L=ending; if(!g.visible||!L.la) return false; let x=0,y0=1e9,y1=-1e9; for(const o of L.letters){ x=Math.max(x,Math.abs(o.bx)+o.s*.95); y1=Math.max(y1,o.by+o.s*.95); y0=Math.min(y0,o.by-o.s*1.3); } for(const o of L.words){ x=Math.max(x,Math.abs(o.bx)+o.w*o.s*.55); y0=Math.min(y0,o.by-o.s*.6); } c.at.set(0,(y0+y1)/2,0).applyMatrix4(g.matrixWorld); c.hw=x*1.04; c.hh=(y1-y0)/2; }, before(cam,px){ if(cardT.lod!==px||!cardT.done){ cardT.lod=px; detail.update(cam,px,false,cardT.bits); } } });
  const cardS=new Postcard({ scene, roots:[logo.object], slices:1, scale:1.1, place(c){ c.at.setFromMatrixPosition(logo.object.matrixWorld); c.hw=c.hh=logo.object.matrixWorld.getMaxScaleOnAxis()*1.8; } });
  const names=uni.list.map(o=>rack.add(new Postcard({ scene, roots:[o.name], slices:1, every:0, scale:1.1, place(c){ if(!o.name.visible) return false; const s=o.name.scale.x; c.at.set(0,.5,0).multiplyScalar(s).applyQuaternion(o.name.quaternion).add(o.name.position); c.hw=(o.name.W/2+.35)*s; c.hh=.95*s; c.face=o.name.quaternion; } })));
  for(const c of [cardS,cardT,...rack.cards]) scene.add(c.mesh);
  camera.layers.enableAll(); camB.layers.enableAll();

  /* TRACKS. Space is home. Each open planet has a track that starts there: x counts screens of scroll (1 = two screen heights).
     about:    0..DIVE fly down to the island, then the slides, then back out to space
     open-source: 0..DIVE fly down to the tree, STAY, PULL back from the tree to the model card
     research and chat: 0..DIVE fly down to the island at night or to his desk, then one stop after another (visits.js)
     Scrolling moves x by hand, clicking plays it. The camera is always a pure function of the track and x. */
  const DIVE=1.15, STAY=.4, PULL=1.35, END=N-1+HOLD, powerAt=story.at("power"), partyAt=story.at("party"), long=i=>CHAPTERS[i].long||1, starts=CHAPTERS.map((_,i)=>DIVE+CHAPTERS.slice(0,i).reduce((q,c)=>q+(c.long||1),0));
  const LEN={about:starts[N-1]+long(N-1)-(1-HOLD),"open-source":DIVE+STAY+PULL+.3}, lastStop=id=>(VISIT[id].stops.length-1)*VISIT[id].gap, marks=[...document.querySelectorAll("#rail a")], pads=[...document.querySelectorAll("#planets a")];
  for(const id in VISIT) LEN[id]=DIVE+lastStop(id)+.25;
  const slide=x=>{ if(x<=DIVE) return 0; let i=N-1; while(i>0&&starts[i]>x) i--; const d=x-starts[i], g=long(i)-(1-HOLD); return Et(i+(d<g?d/g*HOLD:HOLD+d-g),0,END); }, xOf=i=>starts[i]+(i?.12*(long(i)-(1-HOLD)):0), soft=t=>t*t*(3-2*t);

  /* world: null (space), about, open-source, research, chat.  mode: track, roam (free camera on the island), wander (by the tree), visit (in a visiting world)
     play: a track being played by a click.  fly: a direct move off the track (out, up, back, settle) */
  const now=()=>performance.now()/1e3, held=new Map(), v=I(), O=I(0,1,0), TREE=I(0,3,0), P={pos:I(),q:new Quaternion(),fov:45}, sunFrom=new Color(), sunHome=story.stops[N-1];
  let world=null, x=0, xt=0, play=null, BT=0, odd=0, nth=0, mode="track", fly=null, T=1, s=END, ev=0, born=0, idle=0, here=-1, party=-1, pointer=null, lastMove=-9, lastKey=-9, touch=false, air=0, focus=150, iris=1, shown=[0,0], veil=0, was=-1, wasB=-1, shut=false, lastWheel=-9, glide=0;
  const snap=c=>({pos:c.position.clone(),q:c.quaternion.clone(),fov:c.fov}); let home=story.rest(w/h); home={pos:home.pos,q:home.q,fov:home.fov};
  const apply=(c,p)=>{ c.position.copy(p.pos); c.quaternion.copy(p.q); c.fov=p.fov; c.aspect=w/h; c.updateProjectionMatrix(); c.updateMatrixWorld(true); };
  const toB=(p,U=uni)=>({pos:p.pos.clone().applyMatrix4(U.inv),q:U.rot.clone().invert().multiply(p.q),fov:p.fov}), camG=new PerspectiveCamera();
  const toA=(c=camB,U=uni)=>{ camera.position.copy(c.position).applyMatrix4(U.world); camera.quaternion.copy(U.rot).multiply(c.quaternion); camera.fov=c.fov; camera.aspect=w/h; camera.updateProjectionMatrix(); camera.updateMatrixWorld(true); };
  const push=id=>{ if(location.hash.slice(1)===id) return; try{ history.pushState(null,"","#"+id); }catch{} };
  const free2=()=>mode!=="track", page2=()=>Math.max(innerHeight,700); // short windows scroll at the same pace
  // the star: over the island it hangs where the story wants it, in space it moves to the corner of the picture and lights everything
  const day0=lights.sun.position.clone().sub(lights.sun.target.position).normalize(), starQ=new Quaternion(), starM=new Matrix4(), starAt=sky.star.position.clone().normalize(), dirS=I();
  function hang(near){ const star=sky.star, vw=Uni.view(), e=Bt(0,1,near); W.StarGlow.value=Math.max(W.StarGlow.value,.5*e); $n.uTurn.value=sky.poms.rotation.y=Uni.turn; shine.u.uT.value=T; shine.u.uK.value=e; shine.m.visible=e>.01; dirS.copy(starAt).lerp(vw.ray,e).normalize(); star.position.copy(starAt).multiplyScalar(150); star.scale.multiplyScalar(Math.max(.001,1-Bt(.0,.5,e))); logo.object.visible=e>.02; if(e<=.02) return;
    const sz=(Uni.a<.95?STAR.tall:STAR.wide)[2]*vw.tan*150/vw.ray.dot(v.set(0,0,-1).applyQuaternion(vw.q)); starM.lookAt(O0,dirS,v.set(0,1,0).applyQuaternion(vw.q)); const lo=logo.object, p=logo.rest(), sn=(f,o)=>Math.sin(T*f+o); lo.quaternion.setFromRotationMatrix(starM).multiply(starQ.setFromEuler(new Euler(.12+.08*sn(.4,0),-.34+.16*sn(.3,1),.07*sn(.5,2)))); const s7=sz*.62*Bt(.02,.6,e); lo.scale.setScalar(s7); lo.position.copy(dirS).multiplyScalar(150);
    for(let i=0;i<7;i++) logo.add(p,i,.13*sn(1.1,i*1.7),.22*sn(.8,i*2.3)); p.sq=1+.02*sn(1.6,0); p.ex=.05*sn(.35,1)-.03; p.ey=.04*sn(.28,2)-.03; const bl=T%5.3; p.eye=bl<.17?1-.92*Math.sin(bl/.17*Math.PI):1; logo.pose(p); lo.getObjectByName('body').position.set(0,0,0); shine.m.position.copy(dirS).multiplyScalar(152); shine.m.quaternion.setFromRotationMatrix(starM); shine.m.scale.setScalar(sz*5.2); }
  const O0=I(0,0,0);
  function dress(){ const b=document.body, roam=free2(); b.dataset.world=world||"space"; b.classList.toggle("roam",roam); b.classList.toggle("busy",!!fly||!!play); if(!roam){ b.classList.remove("auto"); held.clear(); for(const f of [free,B.roam,visitor]){ f.st.keys.clear(); f.st.stick=[0,0]; } } }
  const hint=()=>{ $("hint").classList.add("on"); clearTimeout(hint.t); hint.t=setTimeout(()=>$("hint").classList.remove("on"),8e3); lastKey=lastMove=now(); $("back").focus({preventScroll:true}); };
  function to(goal,dur){ glide=0; if(calm){ x=xt=goal; veil=1; play=null; } else play={a:x,b:goal,t:0,dur}; dress(); }
  // a world that is still being built never stops you: the flight just stays a little longer where nothing gives it away
  const can=id=>{ const q=guests[id]; if(!q||id==="chat"||!q.g.failed) return true; q.o.kick=1; return false; };
  const cap=()=>{ const q=guests[world]; if(!q||q.g.ready||q.g.failed) return 1e9; const d0=toB(home,q.o).pos.distanceTo(q.v.c), d1=q.v.stops[0](w/h).pos.distanceTo(q.v.c), e=Math.log(d0/(world==="chat"?5.2:Math.min(d0*.8,GUESTS[q.v.guest].R*4.2)))/Math.log(d0/d1); let a=0,b=1; for(let i=0;i<20;i++){ const m=(a+b)/2; soft(m)<e?a=m:b=m; } return a*DIVE; };
  function enter(id,goal=DIVE){ if(fly||world||free2()||!can(id)) return; ahead(id); world=id; x=xt=0; push(id); to(goal,goal>DIVE?7.5:id==="chat"?8:6); }
  // what a world still needs is fetched on the way there, never before anybody asks for it
  function ahead(id){ guests[id]?.g.load(); if(id==="chat") chat.boot(); }
  function arrive(){ world=null; x=xt=0; play=null; shut=true; glide=0; for(const o of uni.list) o.want=0; push("home"); dress(); }
  function leave(){ if(fly||!world) return; if(mode!=="track") mode="track"; play=null; glide=0; const B1=world==="open-source", G1=guests[world]; chat.shutFile(); if(x<=DIVE&&!calm) return to(0,1.2+3.8*x/DIVE);
    if(calm){ veil=1; return arrive(); } if(B1||G1) fly={kind:"up",t:0,dur:5.4,from:snap(G1?camG:camB)}; else { sunFrom.copy(lights.sun.color); fly={kind:"out",t:0,dur:5.6,from:snap(camera),sun:lights.sun.intensity,s0:s,j:story.state.i}; } dress(); }
  function roam(on){ if(fly||play) return; if(on){ if(guests[world]){ const g=guests[world].g; g.enter={pos:camG.position.toArray(),q:camG.quaternion.toArray(),fov:camG.fov,focus}; g.pose=null; Object.assign(visitor,{dx:0,dy:0,zk:1,ik:1,stir:true}); mode="visit"; } else if(world==="open-source"){ const st=B.roam.st, e=new Vector3(0,0,-1).applyQuaternion(camB.quaternion); st.pos.copy(camB.position); st.yaw=Math.atan2(-e.x,-e.z); st.pitch=Math.asin(e.y); st.fov=st.wantFov=camB.fov; st.vel.set(0,0,0); st.focus=focus; st.ap=1; B.roam.setAuto(false); mode="wander"; } else { free.enter(); free.st.focus=focus; iris=1; mode="roam"; } dress(); hint(); }
    else { fly={kind:mode==="roam"?"back":"settle",t:0,dur:2,from:snap(mode==="roam"?camera:mode==="visit"?camG:camB)}; mode="track"; dress(); } }
  function go(id){ if(fly||free2()) return; const i=CHAPTERS.findIndex(c=>c.id===id);
    if(id==="home"||!id) return leave(); if(guests[id]){ if(world===id) return to(DIVE,Math.max(1.6,1.9*Math.abs(DIVE-x))); if(!world) return enter(id); return leave(); } if(id==="open-source"||id===MODEL.id){ const g=id==="open-source"?DIVE:LEN["open-source"]; if(world==="open-source") return to(g,Math.max(1.6,1.9*Math.abs(g-x))); if(!world) return enter("open-source",g); return leave(); }
    if(i>=0){ if(world==="about") return to(xOf(i),Et(.9+.75*Math.abs(xOf(i)-x),1.2,7)); if(!world) return enter("about",xOf(i)); return leave(); } }
  document.addEventListener("click",e=>{ const a=e.target.closest('a[href^="#"]'); if(!a) return; e.preventDefault(); if(dragged) return; const id=a.hash.slice(1), i=PLANETS.findIndex(p=>p.id===id); if(i>=0&&!PLANETS[i].ready) uni.list[i].kick=1; else go(id); });
  addEventListener("popstate",()=>go(location.hash.slice(1)));
  $("back").onclick=()=>roam(false); $("wander").onclick=()=>roam(true); $("up").onclick=leave; $("next").onclick=()=>go(MODEL.id);
  const hoverable=(a,o)=>{ for(const [n,k] of [["pointerenter",1],["pointerleave",0],["focus",1],["blur",0]]) a.addEventListener(n,()=>o.want=k); }; pads.forEach((a,i)=>hoverable(a,uni.list[i])); pads.forEach((a,i)=>a.addEventListener("pointerenter",()=>guests[PLANETS[i].id]?.g.load())); hoverable($("card"),card);

  // --- scrolling by hand
  function pick(cx,cy){ let best=null, bd=1e9; pads.forEach((a,i)=>{ const r=a.getBoundingClientRect(), d=Math.hypot(cx-r.x-r.width/2,cy-r.y-r.height/2)-r.width/2; if(d<0&&d<bd||bd>=0&&d<bd&&PLANETS[i].ready){ bd=d; best=i; } }); return best; } // the planet under the pointer, else the nearest open one
  // one scroll in space is a whole flight to the planet under it, and one scroll up from where you land is the whole flight back: nobody is ever left halfway
  let pull=1, push2=0, pushAt=-9; const flying=()=>!!play&&!(play.b===DIVE&&x>DIVE*.92)&&(play.a<DIVE-1e-6||play.b<DIVE-1e-6||play.b>starts[N-1]&&world==="about"); // once the world has filled the screen, scrolling belongs to the visitor again
  const firm=px=>{ const t=now(); if(t-pushAt>.3||push2*px<0) push2=0; pushAt=t; push2+=px; if(Math.abs(push2)<24) return false; push2=0; return true; };
  function scroll(px,cx,cy){ if(fly||free2()||!warmed||made||flying()) return; lastMove=now();
    if(!world){ if(shut||!firm(px)) return; const i=pick(cx,cy); if(i===null) return; if(!PLANETS[i].ready){ if(uni.list[i].kick<.1) uni.list[i].kick=1; return; } return enter(PLANETS[i].id); }
    if(play){ if(play.t<.05) return; play=null; xt=Math.max(x,DIVE); dress(); }
    if(px<0&&xt<=DIVE+.02){ xt=DIVE; if(firm(px)) leave(); return; }
    xt=Et(xt+px/(2*page2()),DIVE,LEN[world]); }

  const live=(p,k,g)=>{ // a held camera: breath, small corrections, a slow look round when nobody moves
    const nz=(r,o)=>Nr(T*r+o), deg=Math.PI/180, l=pointer&&!touch&&!calm?[(pointer[0]-.5)*(1-idle),(pointer[1]-.5)*(1-idle)]:[0,0]; live.x+=(l[0]-live.x)*live.f; live.y+=(l[1]-live.y)*live.f; const q=v2(p.q);
    P.pos.copy(p.pos).add(v.set(nz(.31,3)*.09,nz(.27,13)*.06,nz(.29,23)*.08).multiplyScalar(k)); q.rotateY(-live.x*.08+deg*k*(nz(.33,31)*.7+nz(1.05,37)*.2+g*idle*nz(.17,90))); q.rotateX(live.y*.05+deg*k*(nz(.29,51)*.5+nz(.95,57)*.18)); q.rotateZ(deg*k*nz(.24,71)*.6); return {pos:P.pos.clone(),q:q.quaternion.clone(),fov:p.fov}; };
  const dummy=new PerspectiveCamera(), v2=q=>{ dummy.quaternion.copy(q); return dummy; }; live.x=live.y=0; live.f=0;
  const mixP=(p,q,e)=>({pos:p.pos.clone().lerp(q.pos,e),q:p.q.clone().slerp(q.q,e),fov:Dt(p.fov,q.fov,e)});

  // the chat window is put together on the way in and comes apart on the way out; the room moves over to the part it leaves free
  let view=[0,0,innerWidth,innerHeight], box=view;
  function frameRoom(dt,e,kind,f){ const W2=innerWidth, H2=innerHeight, goal=mode!=="track"||kind==="up"?0:kind==="settle"?Bt(.2,1,f):Bt(.5,1,x/DIVE); asm=calm?Math.round(goal):Et(asm+Et(goal-asm,-dt*1.1,dt*1.1)); chat.assemble(asm); const R=chat.room(), top=84*Bt(0,.6,zoom), m=soft(asm); view=[R[0]*m,(R[1]+top)*m,Dt(W2,R[2],m),Dt(H2,R[3]-top,m)]; box=asm>=1?R:[0,0,W2,H2]; document.body.style.setProperty("--room",R[0]+"px"); }

  let odd2=0; const waiting=on=>{ const W1=$("wait"); if(on!==waiting.on) W1.classList.toggle("on",waiting.on=on); if(on){ const n=guests[world].g.steps; if(n!==waiting.n) W1.firstElementChild.style.transform=`scaleX(${1-Math.pow(.8,waiting.n=n)})`; } };
  function frame(dt){ nth++;
    const a=w/h; $n.uTime.value=T; born+=dt; veil=Math.max(0,veil-dt*1.6); live.f=1-Math.exp(-dt*3); const resting=!calm&&now()-Math.max(lastMove,lastKey)>3; idle+=((resting?1:0)-idle)*(1-Math.exp(-dt*1.1));
    // ---- where are we on the track
    if(fly) fly.t=Math.min(1,fly.t+dt/fly.dur); const f=fly?ease(fly.t):0, K=calm?0:.55+.3*idle;
    const lim=world&&!fly?cap():1e9; const slow=play&&play.b>play.a&&lim<1e8?Et((lim-x)/(DIVE*.22)):1, late=slow<.6; pull+=(slow-pull)*(1-Math.exp(-dt*(slow<pull?9:2.2))); waiting(late); // a world still being built: ease off and drift, never stop dead
    if(play){ const nt=Math.min(1,play.t+dt/play.dur*pull); if(play.b<play.a||Dt(play.a,play.b,soft(nt))<=lim) play.t=nt; x=xt=Dt(play.a,play.b,soft(play.t)); if(play.t>=1){ play=null; lastMove=now(); dress(); } } else if(world&&mode==="track"&&!fly){ if(Math.abs(glide)>.002&&held.size===0){ xt=Et(xt+glide*dt,DIVE,LEN[world]); glide*=Math.exp(-dt*3.2); } x=Math.min(lim,x+(xt-x)*(1-Math.exp(-dt*(calm?60:4.6)))); }
    if(world==="about"&&!play&&!fly&&mode==="track"&&xt>starts[N-1]+.02&&xt<LEN.about-1e-6) to(LEN.about,5); // past the last slide the way out to space plays by itself
    if(world&&!play&&!fly&&mode==="track"&&(xt<=0&&x<.004||world==="about"&&xt>=LEN.about-1e-6&&x>LEN.about-.004)) arrive();
    const e=world?soft(Et(x/DIVE)):0, inB=world==="open-source", V=guests[world], kind=fly?.kind;
    if(!inB||air<1){ const p=story.rest(a); home=live(p,K,1.3); }
    let look={focus,aperture:.04}, space=1, near=1, k=0, c=1/20, d=1e3, titleLive=true;

    // ---- the cherry world decides first: once its sky is closed there is no need to draw anything else
    if(inB){ const p0=toB(home), pull=ease(Et((x-DIVE-STAY)/PULL)), A1=story.pose(openP,.5,a), A2=story.pose(model,.5,a), spot=pull<=0?A1:pull>=1?A2:mixP(A1,A2,pull), p1=live(spot,K,1.6); let p;
      if(mode==="wander"){ const st=B.roam.st; if(held.size||st.keys.size||st.stick[0]||st.stick[1]) lastKey=now(); const r=!held.size&&now()-Math.max(lastKey,pointer?lastMove:0)>3; B.roam.setAuto(r); document.body.classList.toggle("auto",r); look=B.roam.update(T,dt,a); }
      else { const dive=(u,A,Z)=>{ // round the planet and down in one line, distance on a log scale so it never lurches. u: 0 in space, 1 on the ground
          const pos=arc(A.pos,Z.pos,TREE,u,.16); camB.position.copy(pos); camB.up.set(0,1,0); camB.lookAt(TREE); const q=A.q.clone().slerp(camB.quaternion,Bt(0,.32,u)).slerp(Z.q,Bt(.5,1,u)); pos.y=Math.max(pos.y,B.groundY(pos.x,pos.z)*Bt(60,20,pos.length())+.6); return {pos,q,fov:Dt(A.fov,Z.fov,u)}; };
        if(kind==="up") p=dive(1-f,p0,fly.from); else if(e<1) p=dive(e,p0,p1); else p=p1; if(kind==="settle") p={...mixP(fly.from,p,f),pos:arc(fly.from.pos,p.pos,TREE,f)};
        apply(camB,p); const dd=p.pos.distanceTo(TREE), g=Bt(.5,.92,kind==="up"?1-f:e); look={focus:Dt(Math.max(6,dd),Dt(Dt(8.4,10.5,.5+.5*Math.sin(T*.33)),7.4,pull),g),aperture:Dt(.04,.34,g)}; }
      d=camB.position.distanceTo(TREE); const still=mode==="wander"||kind==="settle"; k=still?1:1-Bt(34,88,d); c=still?0:Bt(34,80,d)/20; toA(); }
    if(V){ if(V.id==="chat") frameRoom(dt,e,kind,f); const U=V.o, C=V.v.c, aV=V.id==="chat"?view[2]/view[3]:a, p0=toB(home,U), Z=poseOf(V.v,x-DIVE,aV,ease), p1=live(Z,(V.id==="chat"?.32:.8)*K,1.5); let p; const L0=GUESTS[V.v.guest].c;
      if(V.id==="chat"){ p1.pos.sub(Z.pos).multiplyScalar(.22).add(Z.pos); const busy=chat.busy&&!made&&mode==="track"&&!play&&!fly&&!calm&&asm>=1; if(busy&&touring<=0) tourT=0; touring=Et(touring+dt*(busy?.3:-.42)); if(touring>0){ tourT+=dt; Object.assign(p1,mixP(p1,tour(tourT,aV),soft(touring))); Z.focus=Dt(Z.focus,p1.pos.distanceTo(tour.mid),soft(touring)); }
        zoom=Et(zoom+dt/(calm?.2:made?2.7:2.2)*(made?1:-1)); if(zoom>0){ const M=monitor(view[2],view[3]), kz=Bt(.35,1,zoom); Object.assign(p1,lean(p1,M,zoom)); Z.focus=Dt(Z.focus,M.focus,kz); Z.ap=Dt(Z.ap,M.ap,kz); if(made&&zoom>=1) chat.runFile(view); } }
      if(mode==="visit"){ const q=V.g.pose; p=q?{pos:v.fromArray(q.pos).clone(),q:new Quaternion().fromArray(q.q),fov:q.fov}:snap(camG); if(q){ look={focus:q.focus,aperture:.04}; Object.assign(visitor.st,{wantFov:q.want,ap:q.ap}); document.body.classList.toggle("auto",q.auto); } }
      else { const dive=(u,A,Y)=>{ const pos=arc(A.pos,Y.pos,C,u,V.v.lift); camG.position.copy(pos); camG.up.set(0,1,0); camG.lookAt(L0.clone().lerp(C,Bt(.2,.7,u))); const q=A.q.clone().slerp(camG.quaternion,Bt(0,.3,u)).slerp(Y.q,Bt(.5,1,u)); pos.y=Math.max(pos.y,V.v.floor*Bt(60,20,pos.length())); return {pos,q,fov:Dt(A.fov,Y.fov,u)}; };
        if(kind==="up") p=dive(1-f,p0,fly.from); else if(e<1) p=dive(e,p0,p1); else p=p1; if(kind==="settle") p={...mixP(fly.from,p,f),pos:arc(fly.from.pos,p.pos,C,f)};
        const g=Bt(.5,.95,kind==="up"?1-f:e); look={focus:Dt(Math.max(6,p.pos.distanceTo(C)),Z.focus*(1+.06*Math.sin(T*.4)*(1-zoom)),g),aperture:.04,ap:Z.ap}; }
      apply(camG,p); d=camG.position.distanceTo(C); const flat=mode==="visit"||kind==="settle"; k=flat||touring>0?1:V.v.k(d); GAS.cover.value=0; if(V.id==="chat"){ k=Math.min(flat||touring>0||zoom>0?1:1-Bt(2.7,4.7,d),V.ramp); GAS.cover.value=flat||touring>0||zoom>0?1:1-Bt(6.3,12.5,d); GAS.travel.value+=dt*(.05+.5*GAS.cover.value*(1-k)*(kind==="up"||play&&play.b<play.a?-1:1)); fall.u.uT.value=T; fall.u.uAsp.value=a; fall.u.uTan.value=Math.tan(camG.fov*Math.PI/360); fall.u.uM.value.setFromMatrix4(camG.matrixWorld); } V.k=k; V.d=d; toA(camG,U); }
    const cloud=V&&V.id==="chat"?GAS.cover.value:0; fall.m.visible=cloud>0; fall.u.uFade.value=Bt(0,1.2,born)*(1-veil); const needA=!V&&k<1||V&&(k<1||V.g.kShown<1)&&cloud<1, needC=cloud>0&&(k<1||V.g.kShown<1);

    if(needA){ // ---- the island, the other planets and the sky between them
      const down=world==="about"&&x<DIVE, tour=world==="about"&&!down; let ghost=null, title=calm?1:Et((born-.4)/2.6), intro=1; const inG=!!V;
      if(world==="about"&&kind!=="out"){ s=down?0:slide(x); intro=down?Bt(.72,1,e):1; const out=Et((s-(N-1))/HOLD); ev=s>N-1?Dt(N-2+HOLD,0,Bt(.08,.8,out)):null; if(down){ ev=0; ghost={j:N-1,shown:1-Bt(0,.22,e),k:1}; } }
      else { s=END; ev=0; if(kind==="out"){ ev=Dt(fly.s0,0,Bt(0,.8,f)); if(fly.j<N-1) ghost={j:fly.j,shown:1-Bt(0,.25,f),k:Et((fly.s0-fly.j)/HOLD,0,1.25)}; title=Bt(.84,1,fly.t); } else if(kind==="up") title=Bt(.8,1,fly.t); else if(inB||inG) title=1-Bt(0,.22,e); }
      const fast=tour&&!fly?story.near("race",s,.2,.75):0; BT+=dt*(1+1.9*fast); aboutLive=!cardsOn||world==='about'; if(aboutLive){ birds.update(BT); yacht.update(T); wind.update(T); } sky.update(T);
      const wIn=tour?Bt(partyAt-.24,partyAt-.12,s):0; if(wIn>.5&&s<partyAt+.7){ if(party<0){ party=1; W.PopAt.v=T+1.5; } } else party=-1;
      const keep=snap(camera), got=story.update(camera,s,T,dt,a,{intro,idle:tour?idle:0,pointer:touch||fly?null:pointer,calm,free:mode==="roam",ev,ghost,title});
      if(mode==="roam"){ if(free.busy()||held.size) lastKey=now(); const r=now()-Math.max(lastKey,pointer?lastMove:0)>3; free.setAuto(r,!!pointer); document.body.classList.toggle("auto",r); look=free.update(T,dt,a); look={...look,aperture:look.aperture*iris}; }
      else if(inB||inG) apply(camera,keep);
      else if(!world) apply(camera,home);
      else if(kind==="out"){ apply(camera,{pos:arc(fly.from.pos,home.pos,O,f,.1),q:fly.from.q.clone().slerp(home.q,Bt(.05,.85,f)),fov:Dt(fly.from.fov,home.fov,f)}); lights.sun.color.lerpColors(sunFrom,sunHome.sun,f); lights.sun.intensity=Dt(fly.sun,sunHome.power,f); look={focus:Dt(fly.from.pos.length(),150,Bt(0,.5,f)),aperture:Dt(.3,.04,Bt(0,.5,f))}; }
      else if(down){ const p1=snap(camera); apply(camera,{pos:arc(home.pos,p1.pos,O,e,.1),q:home.q.clone().slerp(p1.q,Bt(.12,.95,e)),fov:Dt(home.fov,p1.fov,e)}); lights.sun.color.lerpColors(sunHome.sun,lights.sun.color.clone(),e); lights.sun.intensity=Dt(sunHome.power,lights.sun.intensity,e); const g=Bt(.6,1,e); look={focus:1/Dt(1/150,1/got.focus,g),aperture:Dt(.04,got.aperture,g)}; }
      else { look=got; if(kind==="back") apply(camera,mixP(fly.from,snap(camera),f)); }
      const far=camera.position.length(), gate=mode!=="roam"&&(down||s>N-1.4||kind==="out"), deep=!world||inB||inG; space=deep?1:gate?Bt(44,118,far):0; $n.uSpace.value=space; $n.uCurve.value=(deep?1:gate?Bt(28,86,far):0)/HOME.R; near=deep?1:gate?Bt(58,Uni.view().pos.length()*.985,far):0;
      uni.update(camera,T,dt,space,near,cloud||(inB||inG?k:0),world); { const o=uni.list[0]; lights.sun.position.copy(o.sun).lerp(day0,1-near).normalize().multiplyScalar(40).add(lights.sun.target.position); } hang(near);
      for(const o of eyes) o.visible=$n.uCurve.value<.004; for(const o of fine) o.visible=space<.985; if(aboutLive) detail.update(camera,h,$n.uCurve.value>0,~cardT.bits); if(!cardsOn||!aboutLive&&title<1||aboutLive) detail.update(camera,h,false,cardT.bits); titleLive=!cardsOn||aboutLive||title<1;
      const h1=I(1,0,0).applyQuaternion(birds.lead[0].root.quaternion); streaks.update(camera,h1,T,mode==="track"?fast:0);
      power.update(tour&&!fly&&s>powerAt-.06&&s<powerAt+.86&&(s-powerAt)/HOLD>.12,T,dt); W.setSweep(W.StarMat,["yarn","gold"],W.StarGlow.value*1.35-.1);
      if(W.SeaU.uSeaS.value>1&&space<.5){ if(pointer&&!touch&&now()-lastMove<.2){ v.set(pointer[0]*2-1,pointer[1]*2-1,.5).unproject(camera).sub(camera.position); if(v.y<-.01){ v.multiplyScalar(-camera.position.y/v.y).add(camera.position); water.put(v.x,v.z,.3,-.07); } } water.step(dt); }
      const dv=fly||!tour?0:story.near("devices",s,.2,.72); devices.g.visible=dv>.01; if(devices.g.visible) gadgets(dv,a);
      sky.follow(camera); sea.setCamera(camera);
    }
    const showB=inB||!cardsOn&&needA&&space>.01; if(!showB){ shown=[0,0]; page.visible=false; } if(!inB&&showB){ apply(camB,toB(snap(camera))); d=camB.position.distanceTo(TREE); }
    focus=look.focus;
    if(showB){ B.update(T,k,c,v.copy(uni.list[1].sun).applyQuaternion(dq.copy(uni.rot).invert()).clone()); const pull=Et((x-DIVE-STAY)/PULL), on=inB&&mode==="track", want=[on?(kind==="up"?0:Bt(.8,1,e)*(1-Bt(.08,.4,pull))):0,on?(kind==="up"?0:Bt(.55,.95,pull)):0]; page.visible=false;
      [openP,model].forEach((t,i)=>{ shown[i]+=(want[i]-shown[i])*(1-Math.exp(-dt*(want[i]?2.6:5))); if(shown[i]<.002&&!want[i]) shown[i]=0; story.words(t,shown[i],.5,T,dt,a,camB,touch?null:pointer); if(shown[i]) page.visible=true; }); placeCard(shown[1],dt,a); }
    if(needA&&cardsOn) postcards(dt,space,titleLive); else for(const c of [cardS,cardT,...rack.cards]) c.mesh.visible=false;
    air=k; if(needA||!V) lens.render(null,camera,{...look,flat:cardsOn&&!inB&&!aboutLive,look:inB?k:0,fade:Bt(0,1.2,born)*(1-veil),time:T,draw(){ // both worlds share one picture and one depth buffer
      gl.autoClear=false; gl.clear();
      if(needA){ const cur=$n.uCurve.value; ShaderChunk.shadowmap_pars_fragment=shadeA; if(aboutLive){ gl.shadowMap.needsUpdate=cur!==was||space<.98&&nth%2===0; was=cur; } gl.render(scene,camera); }
      if(showB){ ShaderChunk.shadowmap_pars_fragment=shadeB; if(k>0) gl.render(B.air,camB); if(k>.35) gl.clearDepth(); gl.shadowMap.needsUpdate=c!==wasB||d<100&&nth%3===0; wasB=c; gl.render(B.scene,camB); if(page.visible&&space<=0) gl.render(page,camB); ShaderChunk.shadowmap_pars_fragment=shadeA; }
      if(needA&&space>.003){ gl.render(uni.dusk,camera); } if(page.visible&&space>0&&showB) gl.render(page,camB);
      gl.autoClear=true; }});
    if(needA&&space>.01||needC){ for(const o of uni.list) if(o.snap){ const u=o.snap.material.uniforms; u.tD.value=lens.picture.depth; u.uN.value.set(camera.near,camera.far,Bt(0,1.2,born)*(1-veil)); } gl.autoClear=false; gl.setRenderTarget(null); if(cloud>=1) for(const o of uni.list) if(o.snap) o.snap.visible=false; gl.render(uni.over,camera); gl.autoClear=true; }
    visitors(dt,a,V,k,look,kind,!V&&!inB?(world==="about"?space:1):inB?1-k:cloud?1-cloud:0); if(world!=="chat"&&asm>0){ asm=0; chat.assemble(0); } signs(world==="contact"&&mode==="track"&&!!V&&V.g.ready&&kind!=="up"&&x>DIVE*.93&&(!play||play.b>=x));
    if(mode==="roam") free.sight(lens.distanceAt(...(free.st.hover&&pointer?pointer:free.lookAtPoint())),free.st.hover?pointer:null);
    if(mode==="wander"){ if(B.roam.st.auto) B.eye.look(lens.picture,camB,T,B.roam.observer.see); else B.roam.sight(lens.distanceAt(...(pointer||[.5,.5]))); }
    // ---- the page around it
    const B2=document.body.classList, calmNow=mode==="track"&&!fly, open=!world&&calmNow; B2.toggle("space",open); if(open) buttons(); if(shut&&now()-lastWheel>.28) shut=false;
    B2.toggle("first",calmNow&&(world==="about"&&x>DIVE*.92&&s<.75||inB&&x>DIVE*.92&&x<DIVE+STAY+PULL*.4||!!V&&x>DIVE*.92)); B2.toggle("more",calmNow&&inB&&x>DIVE*.92&&x<DIVE+STAY+PULL*.4); B2.toggle("carded",calmNow&&inB&&shown[1]>.9);
    if(world==="about"&&story.state.i!==here){ here=story.state.i; marks.forEach((m,j)=>j===here?m.setAttribute("aria-current","true"):m.removeAttribute("aria-current")); }
    if(fly&&fly.t>=1){ const kd=fly.kind; fly=null; lastMove=now(); if(kd==="up"||kd==="out") arrive(); else dress(); }
  }
  // the pictures that stand in for whole worlds in space, and which layers the page's camera still has to draw itself
  const mayUse=c=>c===cardA?!aboutLive:c===cardB?world!=="open-source":true;
  let starIn=1; // the live star waits until the one from the loading screen has landed on its place
  function whole(card,due,show){ if(card.place(card)===false){ card.mesh.visible=false; return; } if(due||!card.done){ const ac=gl.autoClear; gl.autoClear=false; card.begin(camera,h); card.draw(gl); gl.autoClear=ac; } card.hang(camera,show); }
  function postcards(dt,space,titleLive){ const inS=space>.01; camera.layers.mask=1|(aboutLive?cardA.bits|LIVE|cardS.bits:0)|(titleLive?cardT.bits:0);
    if(aboutLive) cardS.mesh.visible=false; else whole(cardS,!weak||nth%2===0,starIn>0); cardS.mesh.material.uniforms.k.value=starIn; if(starIn<1&&starIn>0) starIn=Math.min(1,starIn+dt*5);
    if(titleLive||!inS){ cardT.mesh.visible=cardT.done=false; } else whole(cardT,!weak||nth%4===1||ending.letters.some(o=>Math.abs(o.push)>.004),true);
    if(inS) rack.work(dt,camera,h,mayUse); for(const c of rack.cards){ const ok=inS&&mayUse(c)&&c.place(c)!==false; if(ok&&names.includes(c)) c.now={hw:c.hw,hh:c.hh}; c.hang(camera,ok); } gl.setRenderTarget(null); }
  // Night Island is always awake while you can see it from space; the room wakes up behind the clouds
  const dq=new Quaternion(), e1=new Vector3(), e2=new Vector3(), hides=q=>{ e1.copy(q.o.centre).sub(camera.position); const D=e1.length(); e1.divideScalar(D); if(e2.set(0,0,-1).applyQuaternion(camera.quaternion).dot(e1)<.1) return 1; let h1=0; for(const o of uni.list){ if(o===q.o) continue; e2.copy(o.centre).sub(camera.position); const E=e2.length(); if(E>D) continue; if(E<=o.p.R*1.02) return 1; const gap=Math.acos(Et(e2.dot(e1)/E,-1,1))-Math.asin(Math.min(1,o.p.R/E)); h1=Math.max(h1,1-Bt(q.o.p.R*.7/D,q.o.p.R*1.7/D,gap)); } return h1; };
  function visitors(dt,a,V,k,look,kind,sky2){ for(const id in guests){ const q=guests[id], mine=V===q, room=id==="chat", lazy=room; if(!q.g.ready){ q.o.solid=1; q.ramp=0; continue; }
      const see=mine?1:lazy||weak?0:sky2*(1-hides(q)), call=mine?!room||q.d<9:see>.003; if(call&&!q.on) q.first=q.g.shown; q.on=call; const live=call&&q.g.shown>q.first+(still?0:1); q.ramp=live?Math.min(1,q.ramp+dt*(room?1.7:2.5)):0; q.vis=room?(live?1:0):live?see*q.ramp:0; q.o.solid=!room&&live&&q.ramp>=1?0:1;
      const st=q.g.canvas.style, op=(q.vis*Bt(0,1.2,born)*(1-veil)).toFixed(3); if(st.opacity!==op) st.opacity=op; st.visibility=q.vis>.003?"visible":"hidden"; if(!call){ q.g.kShown=0; continue; }
      let m; if(mine) m={k:room?1:k,open:room?k:undefined,curve:q.v.curve(q.d),pos:camG.position.toArray(),q:camG.quaternion.toArray(),fov:camG.fov,focus:look.focus,ap:Z(q)}; if(mine&&room){ m.box=box; m.view=[view[2],view[3],box[0]-view[0],box[1]-view[1]]; } else { const p=toB(snap(camera),q.o), D=p.pos.distanceTo(q.v.c); m={k:q.v.k(D),curve:q.v.curve(D),pos:p.pos.toArray(),q:p.q.toArray(),fov:p.fov,focus:D,ap:1}; }
      v.copy(q.o.sun).applyQuaternion(dq.copy(q.o.rot).invert()); m.sun=[v.x,v.y,v.z]; if(!mine){ v.copy(q.o.centre).project(camera); const D=q.o.centre.distanceTo(camera.position), s=q.o.p.R*2.45/D/Math.tan(camera.fov*Math.PI/360)/2; m.rect=[v.x*.5+.5-s/a,v.y*.5+.5-s,2*s/a,2*s]; } m.steady=!mine||k>=1&&(!room||asm>=1||asm<=0); if(room&&mine){ still2=zoom>=1?still2+1:0; if(still2>8&&!q.dirty) continue; q.dirty=false; } if(!mine&&!fly&&!play&&(q.skip=!q.skip)) continue; if(mine&&id==="contact"&&mode==="track") m.hot=badges.hot;
      if(mine&&mode==="visit"){ const K=visitor.st.keys, on2=(...c)=>c.some(e=>K.has(e))?1:0, sk=visitor.st.stick; m.input={ look:[visitor.dx,visitor.dy], move:[on2("KeyD","ArrowRight")-on2("KeyA","ArrowLeft")+sk[0],on2("KeyE","Space")-on2("KeyQ","KeyC"),on2("KeyS","ArrowDown")-on2("KeyW","ArrowUp")+sk[1]], fast:!!on2("ShiftLeft","ShiftRight"), zoom:visitor.zk, iris:visitor.ik, held:held.size>0, stir:visitor.stir||now()-lastMove<.1&&!!pointer, ptr:touch?null:pointer, away:!pointer&&!touch }; Object.assign(visitor,{dx:0,dy:0,zk:1,ik:1,stir:false}); }
      q.g.frame(m,dt); } }
  const Z=q=>q.k===undefined||q.k<1?1:zoom>0&&q.id==="chat"?Dt(1,.3,zoom):poseOf(q.v,x-DIVE,w/h,ease).ap;
  // the links lie over the badges and under them
  function signs(on){ $("links").hidden=!on; if(!on) return; const W2=innerWidth, H2=innerHeight, a=w/h, tan=Math.tan(camG.fov*Math.PI/360); badges.forEach((el2,i)=>{ const [sx,sy,sz,r]=spot(i>>1,a), low=i%2; v.set(sx,sy-(low?r*1.42:0),sz); const D=v.distanceTo(camG.position); v.project(camG); const px=(v.x*.5+.5)*W2, py=(.5-v.y*.5)*H2, s=r/D/tan*H2/2; if(low) el2.style.transform=`translate(${px}px,${py}px) translate(-50%,-50%)`; else Object.assign(el2.style,{width:s*2+"px",height:s*2+"px",transform:`translate(${px-s}px,${py-s}px)`}); }); }
  function placeCard(sh,dt,a){ card.show(sh,T,dt); if(!card.root.visible) return; const p=story.pose(model,.5,a), D=6.6, tan=Math.tan(p.fov*Math.PI/360), tall=Et((1.15-a)/.5), W2=2*D*tan*a, ww=Math.min(W2*Dt(.42,.84,tall),2*D*tan*.6*SIZE[0]/SIZE[1]), sc=ww/SIZE[0], X=Dt(.43,0,tall)*W2/2, Y=Dt(-.28,.13,tall)*D*tan;
    card.root.quaternion.copy(p.q); card.root.position.copy(p.pos).add(v.set(X,Y,-D).applyQuaternion(p.q)); card.root.scale.setScalar(sc); card.root.updateMatrixWorld(true);
    let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9; for(const i of [-1,1]) for(const j of [-1,1]){ v.set(i*SIZE[0]/2,j*SIZE[1]/2,.1).applyMatrix4(card.root.matrixWorld).project(camB); const px=(v.x*.5+.5)*innerWidth, py=(.5-v.y*.5)*innerHeight; x0=Math.min(x0,px); x1=Math.max(x1,px); y0=Math.min(y0,py); y1=Math.max(y1,py); } Object.assign($("card").style,{transform:`translate(${x0}px,${y0}px)`,width:x1-x0+"px",height:y1-y0+"px"}); }
  const v3=new Vector3(), v2d=p=>p.distanceTo(camera.position), v3y=p=>-v3.copy(p).project(camera).y;
  function buttons(){ const W2=innerWidth, H2=innerHeight, tan=Math.tan(camera.fov*Math.PI/360); uni.list.forEach((o,i)=>{ v.copy(o.centre).project(camera); const d=o.centre.distanceTo(camera.position), r=Math.max(24,o.p.R*1.12/d/tan*H2/2); pads[i].style.width=pads[i].style.height=r*2+"px"; const lab=o.name.scale.x/v2d(o.name.position)/tan*H2/2; pads[i].style.setProperty('--w',(o.name.W+1)*lab+'px'); pads[i].style.setProperty('--h',lab*2.1+'px'); pads[i].style.setProperty('--t',r+(v3y(o.name.position)-v3y(o.centre))*H2/2-lab*1.5+'px'); pads[i].style.transform=`translate(${(v.x*.5+.5)*W2-r}px,${(.5-v.y*.5)*H2-r}px)`; }); }
  function gadgets(shown,a){ // knitted laptop, tablet and phone that show the yacht party live
    const p=story.frame("devices",s,a), W2=2*5.2*Math.tan(p.fov*Math.PI/360)*a, tall=Et((1.15-a)/.5), z=5.2, e=ease(shown), lay=[[.17,-.05,0],[.385,.15,.5],[.37,-.17,-.7]], sc=W2*Dt(.165,.25,tall);
    devices.g.position.copy(p.pos); devices.g.quaternion.copy(p.q); devices.list.forEach((d,j)=>{ const l=lay[j], x=T*.8+j*2; d.position.set((Dt(l[0],(l[0]-.27)*1.75,tall))*W2,(l[1]*Dt(1,1.15,tall)-.02)*W2/Dt(a,1.5,tall)*1.2+sc*(.06*Math.sin(x)-2.2*(1-e))-Dt(0,W2*.36,tall),-z-l[2]*.6); d.rotation.set(.1+.05*Math.sin(x*.7),-.32+.16*j+.08*Math.sin(x*.6+1),.04*Math.sin(x*.8)); d.scale.setScalar(sc*(.6+.4*e)); }); devices.g.updateMatrixWorld(true); W.dev.pos.setFromMatrixPosition(devices.list[0].matrixWorld);
    if(odd++%2===0){ devices.g.visible=false; const m=yacht.manAt.bind(yacht); cam2.position.copy(m(Math.sin(T*.25)*1.1,1.5,3.3)); cam2.lookAt(m(0,1.6,0)); cam2.updateMatrixWorld(true); gl.setRenderTarget(devices.screen); gl.setViewport(0,0,640,400); gl.render(scene,cam2); gl.setRenderTarget(null); devices.g.visible=true; } }

  // --- pointer, touch and keys
  const at=e=>[Et(e.clientX/innerWidth),Et(1-e.clientY/innerHeight)], ship=()=>mode==="roam"?free:mode==="visit"?visitor:B.roam; let pinch=0, warmed=false, dragged=false, swipe=null;
  const readout=()=>{ const st=ship().st, mm=12/Math.tan(st.wantFov*Math.PI/360), ap=mode==="roam"?iris:st.ap; $("lens").textContent=`${Math.round(mm)} mm   f/${(2.8/ap).toFixed(1)}`; $("lens").classList.add("on"); clearTimeout(readout.t); readout.t=setTimeout(()=>$("lens").classList.remove("on"),1400); };
  addEventListener("pointermove",e=>{ if(e.pointerType==="touch") return; touch=false; pointer=at(e); if(Math.abs(e.movementX)+Math.abs(e.movementY)>1) lastMove=now(); });
  document.documentElement.addEventListener("mouseleave",()=>{ pointer=null; lastMove=-9; });
  // a finger scrolls the track, with a little glide after it lets go
  addEventListener("pointerdown",e=>{ dragged=false; if(chat.holds(e.target)) return; if(e.pointerType!=="touch"||free2()||!e.isPrimary) return; touch=true; glide=0; swipe={id:e.pointerId,y:e.clientY,y0:e.clientY,x0:e.clientX,t:now(),v:0}; });
  addEventListener("pointermove",e=>{ if(!swipe||e.pointerId!==swipe.id) return; if(Math.abs(e.clientY-swipe.y0)>10) dragged=true; if(!dragged) return; const dy=swipe.y-e.clientY, t=now(); swipe.v=Dt(swipe.v,dy/Math.max(.008,t-swipe.t),.4); swipe.y=e.clientY; swipe.t=t; scroll(dy*1.9,swipe.x0,swipe.y0); });
  for(const n of ["pointerup","pointercancel"]) addEventListener(n,e=>{ if(swipe&&e.pointerId===swipe.id){ if(world&&dragged&&!play) glide=Et(swipe.v*1.9/(2*page2()),-3,3); swipe=null; shut=false; } });
  // a click that just misses a planet still counts
  canvas.addEventListener("click",e=>{ if(world||fly||free2()||!warmed||dragged) return; const i=pick(e.clientX,e.clientY); if(i===null) return; const q=pads[i].getBoundingClientRect(); if(Math.hypot(e.clientX-q.x-q.width/2,e.clientY-q.y-q.height/2)<q.width/2+28) pads[i].click(); });
  canvas.addEventListener("pointerdown",e=>{ touch=e.pointerType==="touch"; if(!free2()) return; canvas.setPointerCapture(e.pointerId); held.set(e.pointerId,[e.clientX,e.clientY]); pinch=0; });
  canvas.addEventListener("pointermove",e=>{ const l=held.get(e.pointerId); if(!l||!free2()) return; const dx=e.clientX-l[0], dy=e.clientY-l[1]; held.set(e.pointerId,[e.clientX,e.clientY]);
    if(held.size===1){ const g=(mode==="wander"?camB:mode==="visit"?camG:camera).fov/50*.0042; ship().look(dx*g,dy*g); } else { const [p,r]=[...held.values()], d=Math.hypot(p[0]-r[0],p[1]-r[1]); if(pinch){ ship().zoom(pinch/d); readout(); } pinch=d; } });
  for(const n of ["pointerup","pointercancel"]) canvas.addEventListener(n,e=>{ held.delete(e.pointerId); pinch=0; });
  addEventListener("wheel",e=>{ if(chat.holds(e.target)&&!e.ctrlKey) return; e.preventDefault(); const u=e.deltaMode===1?33:e.deltaMode===2?innerHeight:1, d=(e.deltaY||e.deltaX)*u; if(free2()){ lastKey=now(); const k=Math.exp(Et(d,-240,240)*.001); if(!e.shiftKey) ship().zoom(k); else if(mode==="roam") iris=Et(iris/k,.08,3.2); else ship().iris(1/k); readout(); return; }
    if(e.ctrlKey) return; if(shut&&now()-lastWheel>.28) shut=false; lastWheel=now(); scroll(Et(d,-400,400),e.clientX,e.clientY); },{passive:false});
  addEventListener("keydown",e=>{ if(e.ctrlKey||e.metaKey||e.altKey) return; if(e.code==="Escape") return made?chat.shutFile():free2()?roam(false):leave(); const btn=/^(A|BUTTON)$/.test(e.target.tagName); if(chat.holds(e.target)) return;
    if(free2()){ if(btn&&e.code==="Space") return; if(/^(Arrow|Space|Key[WASDQEC]|Shift)/.test(e.code)){ ship().st.keys.add(e.code); e.preventDefault(); } return; }
    const step={ArrowDown:.3,ArrowRight:.3,PageDown:.7,Space:.7,ArrowUp:-.3,ArrowLeft:-.3,PageUp:-.7}[e.code]; if(!step||btn&&e.code==="Space") return; e.preventDefault(); const r=(btn&&e.target.closest("#planets")?e.target:pads[0]).getBoundingClientRect(); scroll(step*2*page2(),r.x+r.width/2,r.y+r.height/2); });
  addEventListener("keyup",e=>{ free.st.keys.delete(e.code); B.roam.st.keys.delete(e.code); visitor.st.keys.delete(e.code); }); addEventListener("blur",()=>{ free.st.keys.clear(); B.roam.st.keys.clear(); visitor.st.keys.clear(); });
  const pad=$("stick"), nub=$("nub"); let pid=null;
  const tilt=e=>{ const r=pad.getBoundingClientRect(), g=r.width/2; let x=(e.clientX-r.left-g)/g, y=(e.clientY-r.top-g)/g; const m=Math.max(1,Math.hypot(x,y)); x/=m; y/=m; ship().st.stick=[x,y]; nub.style.transform=`translate(${x*g*.6}px,${y*g*.6}px)`; };
  pad.addEventListener("pointerdown",e=>{ pid=e.pointerId; pad.setPointerCapture(pid); tilt(e); }); pad.addEventListener("pointermove",e=>{ if(e.pointerId===pid) tilt(e); });
  for(const n of ["pointerup","pointercancel"]) pad.addEventListener(n,()=>{ pid=null; free.st.stick=[0,0]; B.roam.st.stick=[0,0]; visitor.st.stick=[0,0]; nub.style.transform=""; });

  // --- draw loop; the picture size follows the speed of the machine
  let last=0, warm=0;
  const tick=t=>{ requestAnimationFrame(tick); if(waiting.on&&++odd2%3) return; const real=(t-last)/1e3, /* while a world is being built, space draws less often and leaves it the graphics chip */ dt=Math.min(real,.08); last=t; T+=dt; if(refit){ refit=false; resize(); guests.chat.dirty=true; still2=0; } frame(dt); warm+=dt; const want=!world&&!fly&&mode==="track"?paceS:paceW; if(want!==pace){ pace=want; pace.calm=0; pace.ms=16; warm=.5; refit=true; }
    if(warm>1.5&&pace.frame(real,!fly&&!play&&!guests[world])){ refit=true; if(pace.px<pace.start*.7) weak=true; } rack.quota=weak?1:pace.ms<17.6?3:2; };
  const jump=(id,X)=>{ world=id; x=xt=X; play=fly=null; mode="track"; air=0; dress(); };
  if(window.__still){ warmed=true; window.__still({ gl, fly:()=>fly, step(dt,n=1){ for(let i=0;i<n;i++){ T+=dt; frame(dt); } return [world,+x.toFixed(2),+s.toFixed(2),fly?.t]; }, fall, GAS, detail, jump(id,X){ born=9; asm=id==="chat"?1:0; if(!asm) chat.assemble(0); for(const q of Object.values(guests)) q.ramp=1; T=Math.max(T,20); jump(id,X); }, DIVE, LEN, xOf, guests, chat, uni, T:()=>T, go, leave, roam, scroll, get asm(){ return asm; }, get info(){ return {mode,air}; } }); cardsOn=true; $("loader").remove(); return; }
  // the star of the loading screen flies to where it hangs in the sky
  const opened=()=>{ const L=$("loader"), i=L.firstElementChild; if(!world&&!calm){ const [sx,sy,sz]=Uni.a<.95?STAR.tall:STAR.wide; Object.assign(i.style,{left:(sx*.5+.5)*100+"%",top:(.5-sy*.5)*100+"%",width:sz*205+"vh"}); L.classList.add("fly"); starIn=0; setTimeout(()=>{ starIn=.01; },560); } L.classList.add("gone"); setTimeout(()=>L.remove(),1000); };
  // the graphics card prepares all its programs side by side while the page stays awake; without that every one of them stops the page
  { const like=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType}), list=[]; gl.setRenderTarget(like); list.push(gl.compileAsync(scene,camera),gl.compileAsync(uni.dusk,camera)); ShaderChunk.shadowmap_pars_fragment=shadeB; list.push(gl.compileAsync(B.scene,camB),gl.compileAsync(B.air,camB),gl.compileAsync(page,camB)); ShaderChunk.shadowmap_pars_fragment=shadeA; gl.setRenderTarget(null); await Promise.all(list); like.dispose(); await nap(); }
  // draw both worlds once behind the loader, so nothing has to be compiled in flight
  const id=first, i=CHAPTERS.findIndex(c=>c.id===id); jump("open-source",LEN["open-source"]); shown=[1,1]; frame(.01); await nap(); jump("open-source",DIVE*.55); shown=[1,1]; frame(.01); await nap(); jump(null,0); frame(.01); shown=[0,0]; await nap(); cardsOn=true; frame(.01); await nap(); cardS.place(cardS); rack.fill(camera,h,()=>true); await nap();
  if(guests[id]) await guests[id].g.load();
  if(guests[id]&&can(id)) jump(id,DIVE); else if(id==="open-source"||id===MODEL.id) jump("open-source",id==="open-source"?DIVE:LEN["open-source"]); else if(i>=0&&i<N-1) jump("about",xOf(i)); else jump(null,0);
  born=9; frame(.016); bar(1); await new Promise(r=>setTimeout(r,180)); warmed=true; requestAnimationFrame(t=>{ last=t; tick(t); opened(); });
  if(id==="chat") chat.boot(); // the other worlds are built one at a time once the page has settled, never two at once
  setTimeout(async()=>{ for(const q of [guests.research,guests.contact,guests.chat]){ while(guests[world]&&guests[world]!==q&&!guests[world].g.ready&&!guests[world].g.failed) await new Promise(r=>setTimeout(r,300)); await q.g.load(); await new Promise(r=>setTimeout(r,800)); } },weak?2500:600); // the world you are flying to is always built first
}
start().catch(e=>{ console.error(e); document.body.classList.add("plain"); });
