// Blinks at irregular intervals, as a pure function of the person and the
// scene clock. Nothing is tied to the length of an animation loop, so two
// people on the same clip (or one person on consecutive laps) never keep
// time with each other. The closing and opening halves keep the shape
// that the faces were modelled for.
const {exp,floor,max,imul}=Math;
export function hash(a,b){
 let x=imul(a^0x9e3779b9,0x85ebca6b)^imul((b|0)+0x7f4a7c15,0xc2b2ae35);
 x^=x>>>15;x=imul(x,0x2c1b3c6d);x^=x>>>12;x=imul(x,0x297a2d39);x^=x>>>15;
 return (x>>>0)/4294967296;
}
export function seedOf(text){
 let x=0x811c9dc5;
 for(let i=0;i<text.length;i++)x=imul(x^text.charCodeAt(i),0x01000193);
 return x|0;
}
// s: seconds since the lid started to move.
export function lidPulse(s){
 s-=.1;
 return .94*exp(-((s/(s<0?.045:.068))**2));
}
// Mean seconds between blinks: 3.2 to 8.7, skewed towards the short end
// (a median of 13 a minute before the blinks that go with a head turn).
export function blinkPeriod(seed,scale=1){
 const u=hash(seed,71);
 return (3.2+5.5*u*u)*scale;
}
// One blink per slot of `period` seconds, placed anywhere in the middle
// 76 % of it. 8 % of slots are skipped, 10 % carry a second, quick blink.
export function blinkAt(seed,t,period){
 const u=t/period+16*hash(seed,7),k=floor(u);
 let lid=0;
 for(let i=k-1;i<=k+1;i++){
  if(hash(seed,i*3+11)<.08)continue;
  const s=(u-i-.12-.76*hash(seed,i*3+12))*period;
  if(s>-.2&&s<.5)lid=max(lid,lidPulse(s));
  if(hash(seed,i*3+13)<.1){
   const again=s-.27-.11*hash(seed,i*3+14);
   if(again>-.2&&again<.5)lid=max(lid,lidPulse(again));
  }
 }
 return lid;
}
// Start time of every blink in [from,to), for the offline audit.
export function blinkTimes(seed,from,to,period){
 const out=[],offset=16*hash(seed,7);
 for(let i=floor(from/period+offset)-2;i<=floor(to/period+offset)+1;i++){
  if(hash(seed,i*3+11)<.08)continue;
  const at=(i+.12+.76*hash(seed,i*3+12)-offset)*period;
  if(at>=from&&at<to)out.push(at);
  if(hash(seed,i*3+13)<.1){
   const again=at+.27+.11*hash(seed,i*3+14);
   if(again>=from&&again<to)out.push(again);
  }
 }
 return out.sort((a,b)=>a-b);
}
