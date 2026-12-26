// Anyone who arrives on the plain address is moved to the secure one before anything loads.
if(location.protocol==="http:"&&/(^|\.)wvyworld\.com$/.test(location.hostname)) location.replace("https://wvyworld.com"+location.pathname+location.search+location.hash);
// Somebody who follows a link to one of the worlds should not see the picture of the home page first.
if(location.hash.length>1&&location.hash!=="#home") document.documentElement.className="deep";
