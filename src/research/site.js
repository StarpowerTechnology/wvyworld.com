/* ============================================================================
   EDIT THE RESEARCH SITE HERE.
   POSTS   the blog, newest first. One line per post: date, title, one sentence, and the name of its file in research/blog/ without .html
   LINKS   Discord, GitHub and Hugging Face, shown on every Research page (src/content.js holds the ones for the 3D world)
   PAGES   the menu, and MORE for the footer
   ========================================================================== */
{
const POSTS = [
  { date:"2026-12-27", title:"Draw the map first", line:"Empty-56M is 56 million zeros and a plan for where everything goes.", file:"draw-the-map-first", kind:"Method" },
  { date:"2026-12-26", title:"A chat model nobody trained", line:"SuperWVY is live in the chat. What it gets right, and the sums it got wrong.", file:"a-chat-model-nobody-trained", kind:"Language" },
];
const LINKS = [
  { name:"Discord", url:"https://discord.gg/GFBadvXq", line:"Talk to us, share what you make" },
  { name:"GitHub", url:"https://github.com/StarpowerTechnology", line:"Code, including this site" },
  { name:"Hugging Face", url:"https://huggingface.co/StarpowerTechnology", line:"Models, demos and datasets" },
];
const PAGES = [["Film","film.html"],["3D","3d.html"],["Music","music.html"],["Intelligence","intelligence.html"],["Models","models.html"],["Blog","blog/"]];
const MORE = [["Vision","vision.html"],["Technology","technology.html"],["Three.js guide","threejs/"]];   // in the footer only

/* ---- nothing below needs editing ---- */
const me = document.currentScript, root = new URL("../../",me.src).href, R = root+"research/", here = location.href.split(/[?#]/)[0].replace(/index\.html$/,"").replace(/\.html$/,"");
const link = (href,text,cls="") => `<a${cls?` class="${cls}"`:""} href="${href}">${text}</a>`;
const day = d => new Date(d+"T12:00:00").toLocaleDateString("en-US",{ month:"short", day:"numeric", year:"numeric" });
me.insertAdjacentHTML("afterend",`<header class="bar">${link(R,"WVY Research","brand")}<nav aria-label="Research">${PAGES.map(([n,u])=>link(R+u,n)).join("")}</nav>${link(root+"chat.html","Open chat","button")}</header>`);
for(const a of document.querySelectorAll(".bar nav a")) if(here.startsWith(a.href.replace(/\.html$/,""))) a.setAttribute("aria-current","page");
addEventListener("DOMContentLoaded",()=>{
  document.body.insertAdjacentHTML("beforeend",`<footer class="foot"><div><strong>WVY Research</strong><p>Small models for film, 3D, art and music, by Starpower.</p></div><div><strong>Research</strong><ul>${PAGES.concat(MORE).map(([n,u])=>`<li>${link(R+u,n)}</li>`).join("")}</ul></div><div><strong>WVY World</strong><ul><li>${link(root,"Home")}</li><li>${link(root+"3d.html","WVY World 3D")}</li><li>${link(root+"chat.html","WVY Chat")}</li></ul></div><div><strong>Join in</strong><ul>${LINKS.map(l=>`<li>${link(l.url,l.name)}</li>`).join("")}</ul></div></footer>`);
  for(const el of document.querySelectorAll("[data-posts]")) el.innerHTML = POSTS.slice(0,+el.dataset.posts||undefined).map(p=>`<li><a href="${R}blog/${p.file}.html"><time datetime="${p.date}">${day(p.date)}</time><span><b>${p.title}</b><span>${p.line}</span></span><i>${p.kind}</i></a></li>`).join("");
  for(const el of document.querySelectorAll("[data-links]")) el.innerHTML = LINKS.map(l=>`<a href="${l.url}"><b>${l.name}</b><span>${l.line}</span></a>`).join("");
  // a post shows its own date and kind from the list above, so they are written once
  const post = POSTS.find(p=>here.endsWith("/blog/"+p.file)), tag = document.querySelector("[data-post]"); if(post&&tag) tag.textContent = `${day(post.date)}, ${post.kind.toLowerCase()}`;
  // short films play while they are on screen. they stay still for people who asked for less motion or less data
  const films = document.querySelectorAll("video[data-play]"), less = matchMedia("(prefers-reduced-motion: reduce)");
  if(films.length){ const eye = new IntersectionObserver(es=>es.forEach(({target:v,isIntersecting})=>{ if(isIntersecting&&!less.matches&&!navigator.connection?.saveData) v.play().catch(()=>{}); else v.pause(); }),{ threshold:.25 }); films.forEach(v=>eye.observe(v)); less.addEventListener("change",()=>films.forEach(v=>v.pause())); }
  // side menu, made from the headings
  const toc = document.querySelector(".toc"); if(toc) toc.innerHTML = [...document.querySelectorAll(".body h2")].map((h,i)=>{ h.id ||= h.textContent.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,""); return link("#"+h.id,h.textContent); }).join("");
  for(const box of document.querySelectorAll(".code")){ const b = document.createElement("button"); b.type = "button"; b.textContent = "Copy"; box.append(b);
    b.onclick = async()=>{ try{ await navigator.clipboard.writeText(box.querySelector("pre").textContent); b.textContent = "Copied"; }catch{ b.textContent = "Copy was blocked"; } setTimeout(()=>b.textContent="Copy",1600); }; }
});
}
