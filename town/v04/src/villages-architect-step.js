// Medai's lantern stands on a 1.067 m stone podium. The existing twelve-sided
// hull stops a walker just in front of each of three doors. Ramp positions
// below are the local axes used for the six dressed treads in harbour.py.
import {courtFloor,courtEdges} from './portal-court-foot.js';
import {centres} from './district-centres.js';
const cx=centres.medai[0]-23.7641833870,cy=centres.medai[1]+3.8973051338;
const bearings=Array.from({length:3},(_,i)=>{
 const a=.016100713285+i*2*Math.PI/3;
 return [Math.cos(a),Math.sin(a)];
});
export function gateEdges(x,y,r=.29){return courtEdges(x,y,r)}
export function lightSteps(x,y,z){
 if(y>2948&&y<2976&&Math.abs(x)<42)return courtFloor(x,y,z);
 const dx=x-cx,dy=y-cy;
 if(Math.abs(dx)>9||Math.abs(dy)>9)return z;
 for(const [c,s] of bearings){
  const u=dx*c+dy*s,v=dx*s-dy*c;
  if(Math.abs(u)>1.355||v<5.69||v>8.739)continue;
  // Soft transitions at riser lines keep the eye steady at walking speed.
  const step=(8.57-v)/.349+.484;
  const i=Math.floor(step),a=Math.min(1,Math.max(0,(step-i-.14)/.72));
  const h=1.067*Math.max(0,Math.min(6,i+a*a*(3.-2.*a)))/6;
  return Math.max(z,8.8+h);
 }
 return z;
}
