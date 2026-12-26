// Talking instead of typing, and hearing the answers. Both use what is built into the browser.
const Rec=self.SpeechRecognition||self.webkitSpeechRecognition;
export const canListen=!!Rec, canSpeak="speechSynthesis" in self;
export function makeEar({ onText, onLevel, onState }){ let rec=null, on=false, said="", stream=null, ctx=null, raf=0, bump=0;
  // the real loudness from the microphone; phones let only one listener have it, so there the words themselves move the hill
  async function meter(){ if(matchMedia("(pointer:coarse)").matches||!navigator.mediaDevices) return; try{ const s=await navigator.mediaDevices.getUserMedia({audio:true}); if(!on){ s.getTracks().forEach(t=>t.stop()); return; } stream=s; ctx=new AudioContext(); const a=ctx.createAnalyser(); a.fftSize=512; ctx.createMediaStreamSource(s).connect(a); const d=new Float32Array(a.fftSize); let k=0; (function f(){ if(!on) return; a.getFloatTimeDomainData(d); let q=0; for(const x of d) q+=x*x; const v=Math.min(1,Math.pow(Math.sqrt(q/d.length)*7,.7)); k+=(v-k)*(v>k?.5:.14); onLevel(k); raf=requestAnimationFrame(f); })(); }catch{} }
  function listen(){ rec=new Rec(); rec.continuous=true; rec.interimResults=true; rec.lang=navigator.language||"en-US";
    rec.onresult=e=>{ let now=""; for(let i=e.resultIndex;i<e.results.length;i++){ const t=e.results[i][0].transcript; if(e.results[i].isFinal) said=(said+" "+t.trim()).trim(); else now+=t; } if(!stream){ onLevel(.75); clearTimeout(bump); bump=setTimeout(()=>onLevel(.15),260); } onText((said+" "+now.trim()).trim()); };
    rec.onerror=e=>{ if(e.error==="no-speech"||e.error==="aborted") return; stop(); onState(false,{"not-allowed":"Allow the microphone to talk to WVY","service-not-allowed":"Voice typing is turned off in this browser","audio-capture":"No microphone found","network":"Voice typing needs a connection"}[e.error]||"Voice typing stopped"); };
    rec.onend=()=>{ if(on) try{ listen(); }catch{ stop(); } }; rec.start(); }
  function stop(){ if(!on) return; on=false; try{ rec?.stop(); }catch{} cancelAnimationFrame(raf); clearTimeout(bump); stream?.getTracks().forEach(t=>t.stop()); ctx?.close(); stream=ctx=null; onLevel(0); onState(false); }
  return { get on(){ return on; }, stop, start(){ if(on||!Rec) return; on=true; said=""; mute(); onState(true); try{ listen(); }catch{ stop(); return; } meter(); } }; }
export const mute=()=>{ if(canSpeak) speechSynthesis.cancel(); };
export function speak(text){ if(!canSpeak||!text) return; mute(); const u=new SpeechSynthesisUtterance(text); u.lang="en-US"; u.rate=1.04; const v=speechSynthesis.getVoices().filter(v=>v.lang.startsWith("en")); u.voice=v.find(v=>/natural|premium|enhanced|siri|samantha|google us/i.test(v.name))||v[0]||null; speechSynthesis.speak(u); }
