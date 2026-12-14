// What stands on the court: two lantern pylons at the sill, a low wall
// with lamp piers about each wing, six standards along the carpet and the
// bronze bar under the leaves. Stone and metal are the tower's own. Every
// piece is built up in four passes, so a pass only ever adds to the last.
import {floorZ,pylon,walls,piers,standards,carpet,wicket,jamb,pedestal} from './portal-court-plan.js';
import {turn,hoop,tau,gilt,oldGilt,teal,bronze,umber,dark} from './portal-metal-kit.js';
const {PI,sin,cos,hypot,atan2}=Math;
// 'brick' and 'vat' stand in for the tower's ashlar and tile enamel. The
// builder gives them their village codes.
const ashlar=['brick','#a5947b'],salt=['limestone','#bdad9c'],cream=['marble','#d6ceb5'];
const basalt=['basalt','#6f6960'],mint=['vat','#3a6b63'],glow=['amber','#d69452'];
const verdigris=['verdigris','#3a6b63'],iron=['iron','#3a3a31'];
const up=[0,0,1],east=[1,0,0],north=[0,1,0];

// The same piece at another size, about the origin of its frame.
function scaled(k,s){
 return {
  face:(p,mat,normals)=>k.face(p.map(q=>[q[0]*s,q[1]*s,q[2]*s]),mat,normals),
  box:(x,y,z,w,d,h,mat,turned=0)=>k.box(x*s,y*s,z*s,w*s,d*s,h*s,mat,turned),
  frame:(x,y,z=0,turned=0)=>scaled(k.frame(x*s,y*s,z*s,turned),s)
 };
}
function pyramid(k,x,y,z,half,rise,mat){
 const c=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>[x+u*half,y+v*half,z]);
 for(let i=0;i<4;i++)k.face([c[i],c[(i+1)%4],[x,y,z+rise]],mat);
}
// The tower's tile plaque with its brass ring, set on a face that looks
// along local -Y. Proud of the stone, so it never shares a plane with it.
function plaque(k,pass,x,y,z,w,h){
 if(pass===2){
  k.box(x,y-.014,z,w,.028,h,mint);
  return;
 }
 if(pass!==3)return;
 const r=Math.min(w,h)*.31;
 hoop(k,x,y-.04,z+h/2,r,()=>.017,oldGilt,10,5);
 turn(k,[x,y-.028,z+h/2],[0,-1,0],east,up,[[0,r*.42],[.016,r*.42,umber],[.026,r*.2,gilt],[.03,0,gilt]],8);
}
// A square cage about the glass. The glass itself is one run of faces,
// which the lamp survey reads as a single light.
function lantern(k,pass,x,y,z,half,height,first){
 if(pass===first){
  k.box(x,y,z,half*2.5,half*2.5,height*.09,dark);
  k.box(x,y,z+height*.09,half*2,half*2,height*.8,glow);
  k.box(x,y,z+height*.89,half*2.7,half*2.7,height*.05,dark);
  pyramid(k,x,y,z+height*.94,half*1.32,height*.42,bronze);
  return;
 }
 if(pass!==first+1)return;
 const bar=Math.max(.022,half*.17),h=height*.8,z0=z+height*.09;
 for(const u of [-1,1])for(const v of [-1,1])k.box(x+u*(half+bar*.2),y+v*(half+bar*.2),z0,bar,bar,h,bronze);
 for(const [u,v] of [[1,0],[-1,0],[0,1],[0,-1]]){
  k.box(x+u*(half+bar*.15),y+v*(half+bar*.15),z0,u?bar*.6:bar*.6,v?bar*.6:bar*.6,h,umber);
  k.box(x+u*(half+bar*.15),y+v*(half+bar*.15),z0+h*.62,u?bar*.7:half*2,v?bar*.7:half*2,bar*.7,umber);
 }
 turn(k,[x,y,z+height*1.34],up,east,north,[[0,half*.2],[half*.2,half*.11,oldGilt],[half*.34,half*.3,gilt],[half*.62,half*.3,gilt],[half*.84,0,gilt]],8);
}
function gatePylon(root,pass,side){
 // Drawn at a base of 2.4 m and built at the width in the plan.
 const k=scaled(root.frame(side*pylon.x,pylon.y,0,0),pylon.half/1.2),x=0,y=0;
 if(pass===0){
  k.box(x,y,-.12,2.4,2.4,.54,basalt);
  k.box(x,y,.42,1.86,1.86,2.3,ashlar);
  k.box(x,y,2.72,2.16,2.16,.2,cream);
  k.box(x,y,2.92,1.4,1.4,.38,ashlar);
 }
 lantern(k,pass,x,y,3.3,.37,1.2,0);
 if(pass===1){
  // A cream course about the foot of the die and one under the lantern.
  k.box(x,y,.42,2.04,2.04,.11,cream);
  k.box(x,y,2.6,1.98,1.98,.12,salt);
  k.box(x,y,3.3,1.52,1.52,.06,cream);
  for(let i=0;i<4;i++){
   const f=k.frame(x,y,0,i*PI/2);
   // The raised border of each face. Local -Y looks out of the pylon.
   for(const u of [-1,1])f.box(u*.61,-.945,.78,.1,.035,1.6,salt);
   for(const w of [.78,2.28])f.box(0,-.945,w,1.12,.035,.1,salt);
   if(i%2===0){
    // The compass of the leaves, towards the road and towards the door.
    turn(f,[0,-.93,1.58],[0,-1,0],east,up,[[0,.44],[.03,.44,bronze],[.045,.4,bronze],[.05,.37,verdigris],[.05,.1,verdigris],[.075,.085,gilt],[.085,0,gilt]],20);
    hoop(f,0,-.972,1.58,.4,()=>.024,oldGilt,20,6);
   }
  }
 }
 if(pass===2){
  for(let i=0;i<4;i++){
   const f=k.frame(x,y,0,i*PI/2);
   if(i%2===0){
    for(let j=0;j<8;j++){
     const a=j*PI/4,tip=j%2?.2:.34;
     const at=(r,t,d)=>[r*sin(t),-.984-d,1.58+r*cos(t)];
     f.face([at(.09,a-.5,0),at(tip,a,.012),at(.03,a,.03)],gilt);
     f.face([at(.03,a,.03),at(tip,a,.012),at(.09,a+.5,0)],bronze);
    }
   }
   // Dentils under the cornice.
   for(let j=0;j<11;j++)f.box((j-5)*.18,-1.02,2.6,.09,.06,.12,cream);
  }
 }
 for(let i=1;i<4;i+=2){
  const f=k.frame(x,y,0,i*PI/2);
  plaque(f,pass,0,-.93,1.13,.62,.9);
 }
}
// One bay of the low wall. Local X runs along it and +Y faces the court.
function wallBay(k,pass,{from,to,inward}){
 const dx=to[0]-from[0],dy=to[1]-from[1],length=hypot(dx,dy);
 // kit turns are clockwise. Choose the one that puts +Y on the court side.
 let turned=-atan2(dy,dx);
 if(-sin(-turned)*inward[0]+cos(turned)*inward[1]<0)turned+=PI;
 const f=k.frame((from[0]+to[0])/2,(from[1]+to[1])/2,0,turned);
 if(pass===0){
  f.box(0,0,-.12,length,.58,.37,basalt);
  f.box(0,0,.25,length,.4,.62,ashlar);
  f.box(0,0,.87,length,.6,.13,cream);
 }
 if(pass===1){
  f.box(0,0,1.,length,.34,.045,cream);
  for(const s of [-1,1]){
   const g=k.frame((from[0]+to[0])/2,(from[1]+to[1])/2,0,turned+(s>0?PI:0));
   // A long sunk band in salt stone, with a tile at its centre.
   g.box(0,-.2075,.36,length-.9,.015,.4,salt);
  }
 }
 for(const s of [-1,1]){
  const g=k.frame((from[0]+to[0])/2,(from[1]+to[1])/2,0,turned+(s>0?PI:0));
  plaque(g,pass,0,-.215,.4,.5,.32);
 }
}
function pier(k,pass,{at,turn:turned,lamp,faces}){
 const f=k.frame(at[0],at[1],0,turned);
 if(pass===0){
  f.box(0,0,-.12,.62,.62,1.34,ashlar);
  f.box(0,0,1.22,.76,.76,.14,cream);
 }
 if(pass===1){
  f.box(0,0,-.12,.72,.72,.37,basalt);
  f.box(0,0,1.1,.68,.68,.12,salt);
  if(!lamp)pyramid(f,0,0,1.36,.3,.2,bronze);
  else turn(f,[0,0,1.36],up,east,north,[[0,.17],[.05,.17,bronze],[.09,.1,bronze],[.3,.05,umber],[.36,.12,bronze],[.4,.12,bronze]],10);
 }
 if(lamp)lantern(f,pass,0,0,1.76,.13,.5,1);
 // The tile of the tower's own posts, on each face that no wall meets.
 for(const i of faces)plaque(k.frame(at[0],at[1],0,turned+i*PI/2),pass,0,-.31,.42,.22,.5);
}
// A bronze standard bearing the compass of the door in a gilt ring.
function standard(root,pass,{x:px,y:py,side}){
 const k=scaled(root.frame(px,py,0,0),pedestal/.46),x=0,y=0;
 const foot=1.17,head=foot+5.9,ring=.56,eye=head+.1+ring;
 if(pass===0){
  k.box(x,y,-.12,.92,.92,1.17,ashlar);
  k.box(x,y,1.05,1.,1.,.12,cream);
  turn(k,[x,y,foot],up,east,north,[[0,.23],[.07,.23,bronze],[.16,.165,bronze],[.34,.15,umber],[.4,.135,verdigris],
   [5.5,.082,verdigris],[5.56,.125,oldGilt],[5.7,.125,oldGilt],[5.78,.07,oldGilt],[5.9,.045,bronze],[6.1,.04,bronze]],12);
  hoop(k,x,y,eye,ring,()=>.036,gilt,24,6);
 }
 if(pass===1){
  k.box(x,y,-.12,1.04,1.04,.36,basalt);
  k.box(x,y,.93,.98,.98,.1,salt);
  // Thin plates in the plane of the door, read from both sides.
  for(let j=0;j<8;j++){
   const a=j*PI/4,tip=j%2?.33:ring-.02;
   const at=(r,t,d=0)=>[x+r*sin(t),y+d,eye+r*cos(t)];
   k.face([at(.1,a-.55),at(tip,a),at(.02,a)],gilt);
   k.face([at(.02,a),at(tip,a),at(.1,a+.55)],oldGilt);
  }
  for(const s of [-1,1])turn(k,[x,y,eye],[0,s,0],east,up,[[0,.13],[.03,.13,bronze],[.045,.09,teal],[.07,.05,teal],[.078,0,teal]],12);
  // Gilt bands at the thirds of the shaft.
  for(const t of [1.9,3.7]){
   const r=.135-(t-.4)*(.135-.082)/5.1;
   turn(k,[x,y,foot+t],up,east,north,[[0,r+.004],[.012,r+.016,oldGilt],[.07,r+.016,oldGilt],[.082,r+.003,oldGilt]],12);
  }
 }
 // Tiles on the pedestal, towards the carpet and towards the road.
 plaque(k.frame(x,y,0,side>0?PI/2:-PI/2),pass,0,-.46,.38,.4,.5);
 plaque(k,pass,x,y-.46,.38,.4,.5);
}
// The plinths that carry the tower's own lamp piers down to the flags.
function jambFoot(k,pass,side){
 const depth=jamb.back-jamb.face,y=jamb.face+depth/2;
 for(const [a,b] of jamb.piers){
  const x=side*(a+b)/2,w=b-a;
  if(pass===0){
   k.box(x,y-.03,-.12,w+.12,depth+.06,.44,basalt);
   k.box(x,y,.32,w,depth,jamb.top-.45,ashlar);
   // The cap is part of what bears the pier, so it stays at every distance.
   k.box(x,y-.015,jamb.top-.13,w+.06,depth+.03,.13,cream);
  }
  plaque(k,pass,x,jamb.face,.42,Math.min(.5,w-.7),.36);
 }
 if(pass===0){
  const [a,b]=jamb.column;
  k.box(side*(a+b)/2,(jamb.columnFace+jamb.back)/2,-.12,b-a,jamb.back-jamb.columnFace,jamb.columnTop+.12,['stone','#7b7468']);
 }
}
export function works(k,pass){
 for(const side of [-1,1])jambFoot(k,pass,side);
 for(const side of [-1,1])gatePylon(k,pass,side);
 for(const w of walls)wallBay(k,pass,w);
 for(const p of piers)pier(k,pass,p);
 for(const s of standards)standard(k,pass,s);
 // The bronze bar under the two leaves, pinned beside each wicket.
 const y=carpet.north-.32;
 if(pass===1)for(let i=0;i<12;i++)k.box(-12.36+2.06*(i+.5),y,floorZ-.01,2.04,.13,.022,umber);
 if(pass===3)for(const s of [-1,1])for(const u of [-1.9,-.95,0,.95,1.9])
  turn(k,[s*wicket+u,y,floorZ+.012],up,east,north,[[0,.028],[.006,.028,oldGilt],[.011,.016,oldGilt],[.013,0,oldGilt]],8);
}
