// Distances are in CSS pixels on the landscape play surface. The joystick
// follows an overextended thumb, so a reversal never needs a long swipe back.
const {min,max,hypot,abs,PI}=Math;
const clamp=(v,a=0,b=1)=>max(a,min(b,v));
function smooth(v){v=clamp(v);return v*v*(3-2*v)}
export function steer(p,x,y,r){
 let dx=x-p.x,dy=y-p.y,dist=hypot(dx,dy);
 const k=dist>r?r/dist:1;
 dx*=k;dy*=k;
 if(k<1){p.x=x-dx;p.y=y-dy}
 const scale=clamp((dist-3.7)/(r-3.7));
 // A little axial assistance close to straight ahead, without notches
 // when rotating through the diagonals. The visible thumb follows the hand.
 const u=dx*smooth((abs(dx)-.035*abs(dy))/(.155*abs(dy)+1)),
       v=-dy*smooth((abs(dy)-.035*abs(dx))/(.155*abs(dx)+1));
 const g=scale/(hypot(u,v)||1);
 return {dx,dy,x:u*g,y:v*g,push:scale};
}

// The first two thirds of the pad cover a normal walking pace. The outer
// edge eases into a jog. Even when sprinting, a small nudge is precise.
export function gait(push,jog,sprint){
 const u=clamp(push);
 const walk=3.92*min(1,u/.68)**1.41;
 return walk+((sprint?11.4:jog?6.32:3.92)-3.92)*smooth((u-(sprint?.46:.63))/(sprint?.54:.37));
}

// Take the integral of the gain curve between two sample locations. A
// swipe must turn by the same angle at 30 Hz and 120 Hz, even when the
// browser coalesces many touch samples into the first pointermove.
function lengthGain(d){
 const s=max(0,d-1.45);
 return s-.535*28*(1-Math.exp(-s/28));
}
export function drag(p,dx,dy,shortSide,sensitivity,fov){
 const d=hypot(dx,dy);
 if(d<.01)return [0,0];
 const gain=(lengthGain(p.travel+d)-lengthGain(p.travel))/d;
 p.travel+=d;
 const scale=PI/(clamp(shortSide,320,510)*.99);
 const rate=scale*sensitivity*gain*clamp(fov/54,.46,1.35);
 // Shallow horizontal pans are particularly prone to vertical drift.
 const vertical=.715*(.43+.57*smooth((abs(dy)-.028*abs(dx))/(.175*abs(dx)+.45)));
 return [dx*rate,-dy*rate*vertical];
}

