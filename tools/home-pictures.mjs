// Takes the pictures of the home page that are shown while it loads (img/home). Run it again after changing how space looks:
//   npm i --no-save playwright-core && python3 -m http.server 8000 &   then   node tools/home-pictures.mjs http://localhost:8000/
import { chromium } from 'playwright-core'; import fs from 'node:fs';
const url=process.argv[2]||'http://localhost:8000/', SHAPES={46:[390,848],56:[390,696],68:[600,882],85:[768,904],120:[1080,900],150:[1440,960],178:[1600,900],215:[1720,800]};
const b=await chromium.launch({channel:'chrome',headless:true}), ids=Object.keys(SHAPES);
const one=async id=>{ const [width,height]=SHAPES[id], c=await b.newContext({viewport:{width,height},deviceScaleFactor:width<700?2:1}), p=await c.newPage(); await p.goto(url); await p.addStyleTag({content:'#poster{display:none!important}'}); await p.waitForFunction(()=>document.querySelector('#poster.gone')||!document.getElementById('poster'),null,{timeout:60000,polling:20});
  const png=(await p.screenshot()).toString('base64'); const w=await p.evaluate(async d=>{ const i=new Image(); i.src='data:image/png;base64,'+d; await i.decode(); const k=document.createElement('canvas'); k.width=i.width; k.height=i.height; k.getContext('2d').drawImage(i,0,0); return k.toDataURL('image/webp',.72).split(',')[1]; },png); fs.writeFileSync(new URL(`../img/home/${id}.webp`,import.meta.url),Buffer.from(w,'base64')); await c.close(); };
for(let i=0;i<ids.length;i+=2) await Promise.all(ids.slice(i,i+2).map(one)); await b.close();
