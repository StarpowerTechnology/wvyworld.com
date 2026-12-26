// Anyone who arrives on the plain address is moved to the secure one before anything loads.
if(location.protocol==="http:"&&/(^|\.)wvyworld\.com$/.test(location.hostname)) location.replace("https://wvyworld.com"+location.pathname+location.search+location.hash);
