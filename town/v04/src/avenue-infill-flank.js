// The end bay of the covered market on the avenue. Its store room (H01 in
// the town pack) turns a bare party wall of smoky limewash to the street,
// 5.34 m long and 5.74 m high, between the arcade's stone pier and the
// first shop door. This is the street front that wall never had.
//
// Frame of the store room: +X leaves the wall towards the avenue, Y runs
// from the square to the shops, Z is up. The wall face is X = 3.4264 for
// Y 6.151 to 11.487. The arcade's pier of limewashed stone stands 89 mm
// proud of it from Y 6.088 to 6.759 and rises to the roof, but below 5.37 m
// the limewashed shop pilaster laps half of its face.
//
// Layers, wall outwards:
//   0 mm   the old limewash, left visible as the shade inside each arch
//  20 mm   cedar leaves of the side door, shutters of the two windows
//  55 mm   blind arcade in Portland stone, as on the shop front
// 118 mm   stone frame: the old pier refaced, a second pier at the shop
//          end, and the plinth between them
// 148 mm   furthest reach below 2.2 m (plinth course, door step). The
//          walk's edge is 149 mm from the wall and a walker's centre
//          290 mm beyond that.
// Above 4.6 m four chestnut brackets carry the eave 0.38 m over the paving,
// short of the fir that stands before the north wall.
//
// On the south side the first shop's wall lantern comes through the store
// room and hangs at the wall face. There the second pier is wider and
// holds the lantern in a niche, and the arches are closer set.
import {stock} from './avenue-infill-kit.js';

const {cos,sin,PI,sqrt,min,max,round}=Math;
export const wall=3.4264;
export const bay={old:6.083,start:6.759,pier:10.867,end:11.487,cap:11.499};
export const reach={low:.148,eave:.38,top:5.84};
const spring=4.1,plinthTop=1.02,doorFoot=.11,transom=3.52,frieze=5.06,soffit=5.30;
const frame=wall+.118,arcade=wall+.055,leaf=wall+.02,old=wall+.089;
const {plinth,limestone,portland,plank,chestnut,cedar,shutter,bronze,brass,slate}=stock;

// Setting out for one wall. `lamp` is the survey's measure of a lantern
// that stands out of the wall: [from, to, low, high, reach].
export function plan(lamp){
 const niche=lamp?[lamp[0]-.04,lamp[1]+.04,lamp[2]-.14,lamp[3]+.12]:null;
 // The niche sits in the middle of its pier.
 const pier=niche?niche[0]-(bay.cap-niche[1]):bay.pier;
 const pitch=(pier-bay.start)/3,half=.365*pitch;
 return {niche,pier,half,arches:[0,1,2].map(i=>bay.start+pitch*(i+.5))};
}
// Half ring of an arch, from the springing nearer the square over the crown.
function arc(y,r,steps){
 return Array.from({length:steps+1},(_,i)=>{const a=PI*i/steps;return [y-r*cos(a),spring+r*sin(a)]});
}

// Silhouette and colour: what the wall needs from the far end of the avenue.
export function outline(k,lamp){
 const {niche,pier,half,arches}=plan(lamp);
 // New face for the arcade's pier, over the lapping pilaster.
 k.box(old,frame,bay.old,bay.start,0,soffit,plinth,{open:'x0z0z1',sky:.95});
 // Second pier. Its corner by the shop door is splayed back to the old
 // wall, so the door is seen past it exactly as before, and a thin slip
 // of stone covers the end of that wall.
 const turn=bay.cap-.16;
 const front=(a,b,lo,hi)=>k.face([[frame,a,lo],[frame,b,lo],[frame,b,hi],[frame,a,hi]],plinth,.95);
 if(niche){
  const [a,b,lo,hi]=niche;
  front(pier,turn,0,lo);front(pier,turn,hi,soffit);front(pier,a,lo,hi);front(b,turn,lo,hi);
  k.face([[wall,a,lo],[frame,a,lo],[frame,a,hi],[wall,a,hi]],plinth,.6);
  k.face([[frame,b,lo],[wall,b,lo],[wall,b,hi],[frame,b,hi]],plinth,.6);
  k.face([[wall,a,hi],[frame,a,hi],[frame,b,hi],[wall,b,hi]],plinth,.45);
  k.face([[wall,b,lo],[frame,b,lo],[frame,a,lo],[wall,a,lo]],plinth,.9);
 }else front(pier,turn,0,soffit);
 k.face([[frame,turn,0],[wall,bay.cap,0],[wall,bay.cap,soffit],[frame,turn,soffit]],plinth,.95);
 k.face([[wall,pier,0],[frame,pier,0],[frame,pier,soffit],[wall,pier,soffit]],plinth,.85);
 k.box(wall-.165,wall,bay.end,bay.cap,0,soffit,plinth,{open:'x1y0z0z1',sky:.9});
 // Plinth, broken by the side door.
 const door=arches[1];
 for(const [a,b] of [[bay.start,door-half],[door+half,pier]]){
  k.box(wall,frame,a,b,0,plinthTop,plinth,{open:'x0z0'+(a===bay.start?'y0':'')+(b===pier?'y1':''),sky:.9});
  // Weathered limestone course, sloped to shed water.
  k.face([[frame+.03,a,plinthTop],[frame+.03,b,plinthTop],[frame+.03,b,plinthTop+.03],[frame+.03,a,plinthTop+.03]],limestone,.95);
  k.face([[frame+.03,a,plinthTop+.03],[frame+.03,b,plinthTop+.03],[arcade,b,plinthTop+.075],[arcade,a,plinthTop+.075]],limestone,1);
  k.face([[frame,b,plinthTop],[frame+.03,b,plinthTop],[frame+.03,a,plinthTop],[frame,a,plinthTop]],limestone,.6);
 }
 k.box(wall,wall+reach.low,door-half-.05,door+half+.05,0,doorFoot,limestone,{open:'x0z0',sky:.95});
 // Arcade piers between the openings and the wall above the arches.
 const base=plinthTop+.075;
 let from=bay.start;
 for(const y of arches){
  k.box(wall,arcade,from,y-half,base,spring,portland,{open:'x0z0z1'+(from===bay.start?'y0':''),sky:.9});
  from=y+half;
 }
 k.box(wall,arcade,from,pier,base,spring,portland,{open:'x0z0z1y1',sky:.9});
 const steps=10;
 let last=bay.start;
 for(const y of arches){
  const ring=arc(y,half,steps);
  k.face([[arcade,last,spring],[arcade,y-half,spring],[arcade,y-half,frieze],[arcade,last,frieze]],portland,.9);
  for(let i=0;i<steps;i++){
   const [a,za]=ring[i],[b,zb]=ring[i+1];
   k.face([[arcade,a,za],[arcade,b,zb],[arcade,b,frieze],[arcade,a,frieze]],portland,.9);
   // Intrados, in the shade of its own arch.
   k.face([[wall,a,za],[wall,b,zb],[arcade,b,zb],[arcade,a,za]],portland,.55);
  }
  last=y+half;
 }
 k.face([[arcade,last,spring],[arcade,pier,spring],[arcade,pier,frieze],[arcade,last,frieze]],portland,.9);
 // String course and the timber plate under the eave.
 k.box(wall,wall+.1,bay.start,pier,frieze,frieze+.08,limestone,{open:'x0y0y1',sky:.95,under:.7});
 k.box(wall,wall+.07,bay.start,pier,frieze+.08,soffit,plank,{open:'x0y0y1z0z1',sky:.7});
 // Eave: soffit boards, fascia, and slates laid back over the old lid.
 const out=wall+reach.eave,a=bay.start,b=bay.cap;
 k.face([[wall,b,soffit],[out-.04,b,soffit],[out-.04,a,soffit],[wall,a,soffit]],plank,.5,true);
 k.box(out-.04,out,a,b,soffit-.02,soffit+.2,plank,{open:'x0',sky:1,under:.6});
 const ridge=[wall-.06,reach.top],foot=[out+.015,soffit+.215];
 k.face([[foot[0],a,foot[1]],[foot[0],b,foot[1]],[ridge[0],b,ridge[1]],[ridge[0],a,ridge[1]]],slate,1);
 k.face([[ridge[0],a,ridge[1]],[ridge[0],b,ridge[1]],[ridge[0],b,5.76],[ridge[0],a,5.76]],plank,.8);
 for(const [y,flip] of [[a,false],[b,true]]){
  const end=[[wall,y,soffit],[out,y,soffit],[foot[0],y,foot[1]],[ridge[0],y,ridge[1]],[ridge[0],y,5.76],[wall,y,5.76]];
  k.face(flip?end.reverse():end,plank,.85);
 }
 // Leaves as one tone each. The boards of the close work stand on these.
 k.face([[leaf,door-half,doorFoot],[leaf,door+half,doorFoot],[leaf,door+half,transom],[leaf,door-half,transom]],cedar,.42);
 for(const y of [arches[0],arches[2]]){
  k.box(wall,wall+.04,y-half,y+half,base,1.62,plinth,{open:'x0y0y1z0z1',sky:.8});
  k.box(wall,wall+.13,y-half-.06,y+half+.06,1.62,1.7,limestone,{open:'x0',sky:.95});
  k.face([[leaf,y-half,1.7],[leaf,y+half,1.7],[leaf,y+half,transom],[leaf,y-half,transom]],shutter,.42);
 }
 for(const y of arches)k.box(wall,wall+.05,y-half,y+half,transom,transom+.12,chestnut,{open:'x0y0y1',sky:.85});
}

function boards(k,y0,y1,z0,z1,width,mat){
 const count=max(2,round((y1-y0)/width)),w=(y1-y0)/count;
 for(let i=0;i<count;i++)k.box(leaf,leaf+.026,y0+i*w+.004,y0+(i+1)*w-.004,z0,z1,mat,{open:'x0z0z1',sky:.86});
}
function stud(k,x,y,z,r){
 const tip=[x+r*.8,y,z],rim=[[x,y-r,z],[x,y,z-r],[x,y+r,z],[x,y,z+r]];
 for(let i=0;i<4;i++)k.face([rim[i],rim[(i+1)%4],tip],brass,1);
}
// Hammered strap on a ledge with its pintle on the jamb. `side` is -1
// when the strap runs towards the lower Y.
function hinge(k,y,side,z,length){
 const x=leaf+.048,l=length*.75;
 k.box(x,x+.009,min(y,y+side*l),max(y,y+side*l),z-.027,z+.027,bronze,{open:'x0',sky:.9});
 const tip=[[x+.009,y+side*l,z-.027],[x+.009,y+side*length,z],[x+.009,y+side*l,z+.027]];
 k.face(side>0?tip:tip.reverse(),bronze,.9);
 k.rod([leaf+.058,y,z-.055],[leaf+.058,y,z+.055],.016,bronze,6);
 for(const d of [.23,.62])stud(k,x+.009,y+side*d*l,z,.011);
}

// Close work within sight of the wall.
export function joinery(k,lamp){
 const {niche,pier,half,arches}=plan(lamp),steps=14;
 for(const y of arches){
  // Archivolt with a dropped keystone.
  const inner=arc(y,half,steps),outer=arc(y,half+.13,steps),x=wall+.082;
  for(let i=0;i<steps;i++){
   const [a,za]=inner[i],[b,zb]=inner[i+1],[c,zc]=outer[i+1],[d,zd]=outer[i];
   k.face([[x,a,za],[x,b,zb],[x,c,zc],[x,d,zd]],limestone,.97);
   k.face([[arcade,d,zd],[x,d,zd],[x,c,zc],[arcade,c,zc]],limestone,.9);
   k.face([[arcade,a,za],[arcade,b,zb],[x,b,zb],[x,a,za]],limestone,.6);
  }
  const top=spring+half,key=wall+.105;
  k.face([[key,y-.055,top-.03],[key,y+.055,top-.03],[key,y+.085,top+.19],[key,y-.085,top+.19]],limestone,1);
  k.face([[arcade,y-.055,top-.03],[key,y-.055,top-.03],[key,y-.085,top+.19],[arcade,y-.085,top+.19]],limestone,.85);
  k.face([[key,y+.055,top-.03],[arcade,y+.055,top-.03],[arcade,y+.085,top+.19],[key,y+.085,top+.19]],limestone,.85);
  k.face([[arcade,y-.055,top-.03],[arcade,y+.055,top-.03],[key,y+.055,top-.03],[key,y-.055,top-.03]],limestone,.55);
  k.face([[key,y-.085,top+.19],[key,y+.085,top+.19],[arcade,y+.085,top+.19],[arcade,y-.085,top+.19]],limestone,1);
  // Fan grille in the head of the arch, before the dark of the old wall.
  const z0=transom+.12;
  k.box(wall+.018,wall+.036,y-half,y+half,spring-.012,spring+.012,bronze,{open:'x0y0y1',sky:.8});
  for(const t of [-.72,-.36,0,.36,.72]){
   const d=t*half,h=spring+sqrt(half*half-d*d);
   k.box(wall+.02,wall+.036,y+d-.009,y+d+.009,z0,h,bronze,{open:'x0z0z1',sky:.8});
  }
  // Frame of the opening, against the stone.
  const foot=y===arches[1]?doorFoot:1.7;
  for(const side of [-1,1]){
   const e=y+side*half;
   k.box(wall,wall+.06,min(e,e-side*.055),max(e,e-side*.055),foot,transom,chestnut,{open:'x0z0z1'+(side<0?'y0':'y1'),sky:.85});
  }
 }
 // One impost on each pier of the arcade. It stops at the stone frame.
 const piers=[[bay.start,arches[0]-half],[arches[0]+half,arches[1]-half],[arches[1]+half,arches[2]-half],[arches[2]+half,pier]];
 for(const [lo,hi] of piers){
  const first=lo===bay.start,last=hi===pier;
  k.box(wall,wall+.092,first?lo:lo-.02,last?hi:hi+.02,spring-.085,spring,limestone,{open:'x0'+(first?'y0':'')+(last?'y1':''),sky:.95,under:.6});
 }
 // Side door: two ledged leaves of cedar, hung on straps.
 const door=arches[1],a=door-half+.055,b=door+half-.055,span=door-a;
 boards(k,a,door-.004,doorFoot+.012,transom,.11,cedar);
 boards(k,door+.004,b,doorFoot+.012,transom,.11,cedar);
 for(const z of [.52,1.78,3.06]){
  for(const [y0,y1,side] of [[a+.012,door-.014,1],[door+.014,b-.012,-1]]){
   k.box(leaf+.026,leaf+.048,y0,y1,z-.055,z+.055,plank,{open:'x0',sky:.9,under:.6});
   hinge(k,side>0?y0:y1,side,z,.86*span);
  }
  for(const t of [-.68,-.27,.27,.68])stud(k,leaf+.048,door+t*span,z+.03,.012);
 }
 // Closing bead of the standing leaf, lock plate and drop ring.
 k.box(leaf+.026,leaf+.04,door-.021,door+.021,doorFoot+.02,transom-.01,chestnut,{open:'x0z0z1',sky:.9});
 const pull=door+.24*span+.02;
 k.box(leaf+.026,leaf+.036,pull-.04,pull+.04,1.02,1.26,bronze,{open:'x0',sky:.9});
 const ring=Array.from({length:8},(_,i)=>{const t=2*PI*i/8;return [leaf+.05,pull+.05*cos(t),1.1+.05*sin(t)]});
 for(let i=0;i<8;i++)k.rod(ring[i],ring[(i+1)%8],.007,bronze,4,.95);
 k.rod([leaf+.036,pull,1.15],[leaf+.056,pull,1.15],.011,bronze,5);
 // Two shuttered windows on limestone sills with a pair of corbels each.
 for(const y of [arches[0],arches[2]]){
  const s=y-half+.055,e=y+half-.055;
  boards(k,s,y-.004,1.7,transom,.148,shutter);
  boards(k,y+.004,e,1.7,transom,.148,shutter);
  for(const z of [1.98,3.24]){
   for(const [y0,y1,side] of [[s+.012,y-.012,1],[y+.012,e-.012,-1]]){
    k.box(leaf+.026,leaf+.044,y0,y1,z-.045,z+.045,shutter,{open:'x0',sky:.9,under:.6,turn:true});
    hinge(k,side>0?y0:y1,side,z,.86*(y-s));
   }
  }
  // Turn-button that holds the pair shut.
  k.box(leaf+.044,leaf+.056,y-.07,y+.07,2.59,2.63,bronze,{open:'x0',sky:.9});
  k.rod([leaf+.044,y,2.61],[leaf+.064,y,2.61],.012,bronze,6);
  for(const d of [-.76,.76])k.box(wall+.04,wall+.105,y+d*half-.045,y+d*half+.045,1.5,1.62,limestone,{open:'x0z1',sky:.85,under:.6});
 }
 // Sill of the lantern niche. Its reveals belong to the pier.
 if(niche){
  const [n0,n1,lo]=niche;
  k.box(wall,frame+.026,n0-.05,n1+.05,lo-.06,lo,limestone,{open:'x0',sky:.95,under:.6});
 }
 // Joist ends under the soffit, and four braces off the piers.
 const tails=11,run=bay.cap-bay.start-.38;
 for(let i=0;i<tails;i++){
  const y=bay.start+.19+i*run/(tails-1);
  k.box(wall+.07,wall+reach.eave-.04,y-.04,y+.04,soffit-.125,soffit,chestnut,{open:'x0x1z1',sky:.6,under:.5});
 }
 const cut=[[.055,4.62],[.11,4.66],[.17,4.79],[.24,4.97],[.32,5.07],[.32,soffit-.125],[.055,soffit-.125]];
 for(const y of [bay.start+.092,.5*(arches[0]+arches[1]),.5*(arches[1]+arches[2]),pier-.092]){
  for(const side of [-1,1]){
   const pts=cut.map(([o,z])=>[wall+o,y+side*.045,z]);
   k.face(side<0?pts:pts.slice().reverse(),chestnut,.8);
  }
  for(let i=0;i<4;i++){
   const [o0,z0]=cut[i],[o1,z1]=cut[i+1];
   k.face([[wall+o0,y-.045,z0],[wall+o0,y+.045,z0],[wall+o1,y+.045,z1],[wall+o1,y-.045,z1]],chestnut,.6);
  }
  k.face([[wall+.32,y-.045,5.07],[wall+.32,y+.045,5.07],[wall+.32,y+.045,soffit-.125],[wall+.32,y-.045,soffit-.125]],chestnut,.9);
 }
}
// What may throw a shadow on the wall and the paving: the piers, the
// plinth, the arcade and the eave. The joinery is too shallow to matter.
export const casts=outline;
