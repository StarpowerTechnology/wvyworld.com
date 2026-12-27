// The planet, the star and the book are short films, not live 3D, so the home page stays light. Until they play, and for people who asked for less motion or less data, a still picture shows.
// The book is filmed twice, on a light and a dark table, and only the one that shows is loaded.
const films=[...document.querySelectorAll("video")], less=matchMedia("(prefers-reduced-motion: reduce)"), dark=matchMedia("(prefers-color-scheme: dark)");
const play=()=>{ for(const film of films){ if(less.matches||!film.offsetWidth) film.pause(); else if(!navigator.connection?.saveData) film.play().catch(()=>{}); } };
if(document.readyState==="complete") play(); else addEventListener("load",play);
for(const m of [less,dark]) m.addEventListener("change",play); addEventListener("resize",play); addEventListener("pageshow",e=>{ if(e.persisted) play(); });
