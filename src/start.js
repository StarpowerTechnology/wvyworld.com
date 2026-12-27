// The planet is a short film, not live 3D, so the home page stays light. Until it plays, and for people who asked for less motion or less data, a still picture shows.
const film=document.querySelector("video"), less=matchMedia("(prefers-reduced-motion: reduce)");
const play=()=>{ if(less.matches){ film.pause(); return; } if(!navigator.connection?.saveData) film.play().catch(()=>{}); };
if(document.readyState==="complete") play(); else addEventListener("load",play);
less.addEventListener("change",play); addEventListener("pageshow",e=>{ if(e.persisted) play(); });
