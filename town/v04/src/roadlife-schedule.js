// One continuous clock per trip, including its stop. The integral of the
// speed curve over a lap is exactly the length of the street. On a shared
// circuit a customer can pause at the windows without being lapped.
const {abs,floor,max,min,sign}=Math;
export function schedule(row,clock,out={}){
 const {speed,route,stop}=row;
 out.beat=0;out.rest=0;
 if(!stop){out.s=clock;return out}
 const L=route.length,r=clock-stop.at;
 const dx=r-L*floor(.5+r/L),half=speed*stop.seconds*.5,ramp=speed*.73;
 const moving=max(0,abs(dx)-half);
 const span=moving<ramp?.5*moving*moving/ramp:moving-.5*ramp;
 out.s=clock-dx+sign(dx)*span*L/(L-2*half-ramp);
 out.beat=min(1,max(0,.5+.5*dx/half));
 // Both heels are down at the first sample after heel strike. Bring the
 // final two steps onto that frame, then resume from the same footing.
 const ease=max(0,1-moving/2.12);
 out.rest=ease*ease*(3-2*ease);
 return out;
}
export function locate(row,t,out={}){
 const {route,speed,start}=row;
 const mark=schedule(row,route.length*start+speed*t,out);
 return route.at(mark.s,out);
}
