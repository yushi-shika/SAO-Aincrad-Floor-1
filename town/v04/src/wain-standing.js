// How each wain stands while its team is away: scotches, a drag shoe, a
// pail on the axle, and what the load has left on the apron beneath it.
import {sides,tau,hemp,twine,hide,iron,black,edge,polish,brass,pitch,curve,circle,strip,sawn,shaded,stud} from './wain-fittings.js';
import {wheelRutMud,cargoSpills} from './wain-mud.js';
const {sin,cos,PI,hypot,min,max,abs}=Math;

// A wedge under the tread, its heel cut square and its toe run out thin.
function scotch(k,b,x,y,floor,dir,R,wood,rope=false){
 const l=.26,h=.115,w=.13,gap=Math.sqrt(max(0,R*R-(R-h*.55)**2));
 const y0=y+dir*(gap-.02),y1=y0+dir*l;
 if(b===0){
  const a=[[x-w/2,y1,floor],[x+w/2,y1,floor],[x+w/2,y1,floor+h],[x-w/2,y1,floor+h]];
  const c=[[x-w/2,y0,floor],[x+w/2,y0,floor],[x+w/2,y0,floor+.012],[x-w/2,y0,floor+.012]];
  strip(k,a,c,wood);
  sawn(k,()=>k.face(a,wood));k.face(c,wood);
 }else if(b===2&&rope){
  curve(k,[[x,y1,floor+h*.6],[x+.02,y1+dir*.07,floor+h*.9],[x,y1+dir*.14,floor+h*.5],[x-.02,y1+dir*.07,floor+.02],[x,y1,floor+h*.4]],.007,hemp,[1,0,0],4);
 }
}
// A staved pail on a hook under the hind axle.
function pail(k,b,x,y,z,stave,band,full){
 if(b===1){
  const n=9,lo=[],hi=[];
  for(let i=0;i<n;i++){
   const c=cos(tau*i/n),s=sin(tau*i/n);
   lo.push([x+.085*c,y+.085*s,z]);hi.push([x+.105*c,y+.105*s,z+.2]);
  }
  strip(k,lo,hi,stave);k.face(lo,stave);
  shaded(k,.45,()=>k.face(hi.map(p=>[x+(p[0]-x)*.9,y+(p[1]-y)*.9,p[2]-.03]),full));
  const bail=[];
  for(let i=0;i<=6;i++)bail.push([x+.105*cos(PI*i/6),y,z+.2+.13*sin(PI*i/6)]);
  curve(k,bail,.006,black,[0,1,0],4);
  k.rod([x,y,z+.33],[x,y,z+.4],.006,black,4);
 }else if(b===2){
  for(const t of [.2,.8]){
   const r=.085+.02*t+.003;
   circle(k,9,a=>[x+r*cos(a),y+r*sin(a),z+.2*t],.005,band,[0,0,1],3);
  }
 }
}
export function standing(part){
 const {k,b,F,job,apron:floor}=part;
 if(b<0)return;
 const rear=-1.086,fore=1.086,R=.814,r=.765,x=1.263;
 const ash=['wood','#a98558'],oak=['wood','#7a5535'];
 if(job==='boards'){
  scotch(k,b,x,rear,floor,-1,R,ash);scotch(k,b,x,rear,floor,1,R,ash);
 }else if(job==='timber'){
  // A full load of green timber is scotched on both hind wheels.
  for(const s of sides)for(const d of sides)scotch(k,b,s*x,rear,floor,d,R,oak);
  if(b===1){
   // Drag shoe and its chain, hooked up under the near side for the hill.
   k.beam([-.86,-.35,.62],[-.86,.05,.6],.12,.03,iron);
   k.beam([-.86,.05,.6],[-.86,.16,.66],.12,.03,iron);
   for(const s of sides)k.box(-.86+s*.065,-.15,.615,.012,.36,.06,black);
   curve(k,[[-.86,-.33,.65],[-.84,-.36,.78],[-.8,-.3,.86]],.011,black,[1,0,0],4);
  }
 }else if(job==='fish'){
  scotch(k,b,-x,rear,floor,-1,R,ash);
  pail(k,b,.34,rear,.3,['wood','#8b6a48'],iron,['jewel','#3c6a6c']);
 }else if(job==='cordage'){
  scotch(k,b,x,rear,floor,-1,R,oak);
  // Stockholm tar for the axles and for whatever else needs it.
  pail(k,b,-.3,rear,.3,['wood','#3b3029'],black,['walnut','#17120f']);
 }else if(job==='flour'){
  scotch(k,b,x,rear,floor,1,R,ash);scotch(k,b,-x,fore,floor,-1,r,ash);
 }else if(job==='clock'){
  // Four scotches with rope beckets. Nothing on this wain is left to chance.
  for(const s of sides)for(const d of sides)scotch(k,b,s*x,rear,floor,d,R,ash,true);
  if(b===1)for(const s of sides)k.box(s*.907,3.114,floor,.2,.22,.03,oak);
 }else if(job==='dyer'){
  scotch(k,b,-x,rear,floor,1,R,oak);
 }
 // Grounded wheel-contact mud and cargo-specific apron deposits (b=1 main, b=2 close detail).
 wheelRutMud(k,b,job,floor);
 cargoSpills(k,b,job,floor);
}
