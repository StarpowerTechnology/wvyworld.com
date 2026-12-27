// Links from before the home page had a choice, like wvyworld.com/#chat, still open that place in the 3D site.
const forward=()=>{ if(location.hash.length>1) location.replace("3d.html"+location.search+location.hash); };
forward(); addEventListener("hashchange",forward);
