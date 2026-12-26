// Keeps things smooth: a budget of pixels that shrinks when frames come late and grows back carefully when there is room.
export class Pace{
  constructor(px,most=px*1.7){ this.px=this.start=px; this.least=px*.42; this.most=most; this.top=most; this.ms=16; this.calm=0; }
  /** pixels per CSS pixel for a picture of w by h */
  ratio(w,h,dpr){ return Math.min(dpr||1,Math.sqrt(this.px/(w*h))); }
  /** once per frame. Answers true when the picture should change size */
  frame(dt,steady=true){ if(dt>.25||!steady){ this.calm=0; return false; } this.ms+=(dt*1e3-this.ms)*.07; this.calm++;
    if(this.calm>40&&this.ms>19.5&&this.px>this.least){ this.top=this.px*.9; this.px=Math.max(this.least,this.px*Math.min(.84,Math.max(.55,15.5/this.ms))); this.calm=0; this.ms=16; return true; }
    if(this.calm>200&&this.ms<17.6&&this.px<this.top*.97){ this.px=Math.min(this.top,this.px*1.18); this.calm=0; return true; } return false; } }
