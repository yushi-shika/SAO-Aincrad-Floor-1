// Surface motion for the settlement water. One set of numbers drives the
// GLSL and the Node audit (worldgen/trough-water/waves.mjs).
// Capillary-gravity dispersion of clean water: w^2 = g k + (sigma/rho) k^3.
import {trough,bucket,wells} from './trough-water-sites.js';
const {PI,sqrt,hypot,exp,sin,cos,min,max}=Math,TAU=2*PI;
export const gravity=9.807,tension=7.28e-5;
const wave=(length,steep,reach)=>{
 const k=TAU/length,w=sqrt(gravity*k+tension*k**3);
 return {length,k,w,hz:w/TAU,speed:w/k,steep,reach};
};
// Two trains leave the foot of the falling thread. steep is the slope
// amplitude at the source, reach the e-folding distance in metres.
export const trains=[wave(.034,.26,.55),wave(.056,.17,.89)];
export const spread=.03;
// The thread lands 31 cm from the west board and about 30 cm from either
// side. First reflections and the two corner images keep the pattern closed
// against those boards; the far end is two and a half metres away.
const [ix,iy]=trough.foot,[hx,hy]=trough.inner;
export const sources=[[ix,iy],[-2*hx-ix,iy],[ix,2*hy-iy],[ix,-2*hy-iy],[-2*hx-ix,2*hy-iy],[-2*hx-ix,-2*hy-iy]];
const step=(a,b,x)=>{const t=min(1,max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
// A pixel covers px metres across the line of sight and `along` metres
// along it (far more, at a low angle). A crest is averaged away only when
// its own wavelength falls inside the footprint measured across that crest.
const reach=(dx,dy,r,px,along,view)=>view?px+(along-px)*Math.abs((dx*view[0]+dy*view[1])/max(r,.004)):along;
// Slope (x,y), normalised curvature and the variance removed by the pixel.
// The live shader also varies each packet by +-45%.
export function ringSlope(x,y,t,px=0,along=px,view=null){
 let sx=0,sy=0,curve=0,lost=0;
 for(const [ax,ay] of sources){
  const dx=x-ax,dy=y-ay,r=hypot(dx,dy),fall=sqrt(spread/(r+spread))*step(0,.03,r),fp=reach(dx,dy,r,px,along,view);
  for(const m of trains){
   const keep=1-step(.18,.5,m.k*fp/TAU),a=m.steep*fall*exp(-r/m.reach);
   const birth=t-r/m.speed;
   const phase=m.k*r-TAU*((t*m.hz)%1)+(m===trains[0]?
    .81*sin(4.13*birth)+.38*sin(7.21*birth):1.18*sin(2.77*birth)+.56*sin(4.49*birth));
   const s=a*keep*cos(phase);
   sx+=s*dx/max(r,.004);sy+=s*dy/max(r,.004);
   curve-=a*keep*(m.k/trains[0].k)*sin(phase);
   lost+=.5*a*a*(1-keep*keep);
  }
 }
 return [sx,sy,curve,lost];
}
// A drop leaves the wet bucket of a well now and then. Slope of the single
// travelling ring: speed of the packet, width, decay time, start slope.
export const drips=[{period:5.3,lead:1.7,at:[.21,.12]},{period:8.9,lead:4.4,at:[-.17,-.2]}];
// Seen from 3 degrees above the surface a pixel covers several centimetres,
// so the ring that matters is the 9 cm gravity ripple, not the capillary one.
export const drip={speed:.2,k:TAU/.09,slope:.035,width:.07,widen:.05,life:2.4};
// Two weak, crossing gravity waves under the open canopy. Their
// amplitudes are below 1/10 mm. Filter in the direction of each wave.
export const ruffles=[[.8,.6,.297,.00287,.52],[-.28,.96,.207,.00235,1.89]].map(([x,y,length,slope,phase])=>({
 x,y,slope,phase,...wave(length,0,0)
}));
export const sway=[.0016,.9,.0012,.71,1.3];
export function stillSlope(site,x,y,t,px=0,along=px,view=null){
 const b=wells[site].bucket;
 let sx=sway[0]*sin(sway[1]*t),sy=sway[2]*sin(sway[3]*t+sway[4]);
 for(const a of ruffles){
  const keep=1-step(.18,.5,reach(a.x,a.y,1,px,along,view)/a.length);
  const s=a.slope*keep*cos((x*a.x+y*a.y)*a.k-t*a.w+a.phase);
  sx+=s*a.x;sy+=s*a.y;
 }
 for(const d of drips){
  const age=(t+d.lead)%d.period,dx=x-b[0]-d.at[0],dy=y-b[1]-d.at[1],r=hypot(dx,dy),front=drip.speed*age;
  const keep=1-step(.18,.5,drip.k*reach(dx,dy,r,px,along,view)/TAU);
  const env=exp(-(((r-front)/(drip.width+drip.widen*age))**2))*exp(-age/drip.life)
    *(1-step(d.period*.62,d.period*.9,age))*step(0,.12,age);
  const s=drip.slope*sqrt(.04/(r+.04))*cos(drip.k*(r-front))*env*keep;
  sx+=s*dx/max(r,.004);sy+=s*dy/max(r,.004);
 }
 return [sx,sy];
}
// Time for the thread to fall h metres from the nozzle, leaving at v0.
export const nozzle=.55;
export const fallTime=h=>(sqrt(nozzle*nozzle+2*gravity*h)-nozzle)/gravity;

const f=v=>{const s=(+v).toFixed(5).replace(/0+$/,'');return s.endsWith('.')?s+'0':s};
const [m0,m1]=trains;
export const troughWaves=`
float twNoise(vec3 q){return textureLod(wearTex,q,0.).r;}
const vec2 twSource[6]=vec2[6](${sources.map(s=>'vec2('+s.map(f).join(',')+')').join(',')});
// Footprint of one pixel measured across a crest that travels along dir.
// px is its width across the line of sight, along its length on the water,
// view the horizontal direction of sight.
float twReach(vec2 dir,float px,float along,vec2 view){return px+(along-px)*abs(dot(dir,view));}
// xy: slope of the trough's surface. z: curvature, for the light it gathers
// on the boards below. w: slope variance a pixel can no longer resolve.
vec4 twRings(vec2 q,float t,float px,float along,vec2 view){
 vec4 sum=vec4(0.);
 float turn0=TAU*fract(t*${f(m0.hz)}),turn1=TAU*fract(t*${f(m1.hz)});
 for(int i=0;i<6;i++){
  vec2 d=q-twSource[i];
  float r=length(d);
  vec2 dir=d/max(r,.004);
  float fp=twReach(dir,px,along,view);
  float keep0=1.-smoothstep(.18,.5,${f(m0.k/TAU)}*fp),keep1=1.-smoothstep(.18,.5,${f(m1.k/TAU)}*fp);
  // Packets, not a metronome: the thread flutters as it lands.
  float packet=.55+.9*twNoise(vec3((r-.27*t)*2.1,dot(d,vec2(.9,1.3))+float(i)*.37,t*.11));
  float fall=sqrt(${f(spread)}/(r+${f(spread)}))*smoothstep(0.,.03,r)*packet;
  float a0=${f(m0.steep)}*fall*exp(-r*${f(1/m0.reach)}),a1=${f(m1.steep)}*fall*exp(-r*${f(1/m1.reach)});
  float p0=${f(m0.k)}*r-turn0,p1=${f(m1.k)}*r-turn1;
  // Disturbances are born in the stream. Carry its slow changes of
  // pressure out with each train, including the mirrored sources.
  float t0=t-r*${f(1/m0.speed)},t1=t-r*${f(1/m1.speed)};
  p0+=.81*sin(4.13*t0)+.38*sin(7.21*t0);
  p1+=1.18*sin(2.77*t1)+.56*sin(4.49*t1);
  sum.xy+=dir*(a0*keep0*cos(p0)+a1*keep1*cos(p1));
  sum.z-=a0*keep0*sin(p0)+${f(m1.k/m0.k)}*a1*keep1*sin(p1);
  sum.w+=.5*(a0*a0*(1.-keep0*keep0)+a1*a1*(1.-keep1*keep1));
 }
 return sum;
}
// Still water of a well: a slow, barely measurable sway and now and then a
// drop from the wet rope. xy slope, z the steepest live ring (for the glint).
vec3 twStill(int site,vec2 q,float t,float px,float along,vec2 view){
 vec3 sum=vec3(${f(sway[0])}*sin(${f(sway[1])}*t),${f(sway[2])}*sin(${f(sway[3])}*t+${f(sway[4])}),0.);
 ${ruffles.map(a=>`{
  vec2 way=vec2(${f(a.x)},${f(a.y)});
  float keep=1.-smoothstep(.18,.5,twReach(way,px,along,view)*${f(1/a.length)});
  sum.xy+=way*(${f(a.slope)}*keep*cos(dot(q,way)*${f(a.k)}-t*${f(a.w)}+${f(a.phase)}));
 }`).join('\n')}
 vec2 b=twBucket(site);
 for(int i=0;i<2;i++){
  float period=i==0?${f(drips[0].period)}:${f(drips[1].period)};
  vec2 at=b+(i==0?vec2(${drips[0].at.map(f).join(',')}):vec2(${drips[1].at.map(f).join(',')}));
  float age=mod(t+(i==0?${f(drips[0].lead)}:${f(drips[1].lead)}),period);
  vec2 d=q-at;
  float r=length(d),front=${f(drip.speed)}*age;
  vec2 dir=d/max(r,.004);
  float keep=1.-smoothstep(.18,.5,${f(drip.k/TAU)}*twReach(dir,px,along,view));
  float env=exp(-sq((r-front)/(${f(drip.width)}+${f(drip.widen)}*age)))*exp(-age*${f(1/drip.life)})
    *(1.-smoothstep(period*.62,period*.9,age))*smoothstep(0.,.12,age);
  float s=${f(drip.slope)}*sqrt(.04/(r+.04))*env*keep;
  sum.xy+=dir*(s*cos(${f(drip.k)}*(r-front)));
  sum.z=max(sum.z,s);
 }
 return sum;
}
// Seconds since a parcel of the falling thread left the nozzle, h metres up.
float twFallTime(float h){return (sqrt(${f(nozzle*nozzle)}+${f(2*gravity)}*h)-${f(nozzle)})*${f(1/gravity)};}
`;
