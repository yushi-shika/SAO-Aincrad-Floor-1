import {quayTangent,moored,passQuay} from './villages-foot.js';
import {springFloor} from './spring-survey.js';
import {fieldBanks} from './field-banks.js';
import {buildingAt} from './field-houses.js';
import {bodyRadius,plan,free as urbanFree,step as urbanStep,ground as urbanHeight} from './traverse.js';
import {CY,R} from './region.js';
const {abs,hypot,min,max,ceil,sin,cos}=Math;
const seam=335.42;
function smooth(x){x=max(0,min(1,x));return x*x*(3-2*x)}
// The stone bridge ends at the wicket. Every existing shop remains inside
// the same continuous city sweep that was used for its doorway survey.
export function outdoors(x,y){
 if(y>=seam)return true;
 if(y>217.65)return abs(x)>6.10;
 return x<plan.bounds[0]||x>plan.bounds[2]||y<plan.bounds[1];
}
export function createWalker(world,villages,forest,...extras){
 const {height,water}=world;
 const springGround=springFloor(height);
 const glancing=[12,22,34,46,59,69,78,84,87].flatMap(a=>{
  const t=a*Math.PI/180,c=cos(t),s=sin(t);
  return [[c,s],[c,-s]];
 });
 const blocks=[villages,forest,...extras].filter(Boolean);
 const deck=villages.deck||(()=>false);
 const floor=villages.floor||((x,y,z)=>z);
 function ground(x,y){
  if(!outdoors(x,y))return urbanHeight(x,y);
  const z=height(x,y);
  if(y>=seam&&y<782.&&abs(x)<96){
   const bank=fieldBanks(x,y);
   const sink=.15*(1.-smooth((abs(x)-85.)/20.))*(1.-smooth((y-751.)/17.));
   if(bank!==null)return max(z-sink,bank);
   // The orchard joins the rotated field road at the last surveyed row.
   const amount=1.-smooth((y-751.)/12.);
   return max(z-sink,z+(urbanHeight(x,y)-z)*amount);
  }
  if(abs(x-52)<5&&abs(y-1619)<7)return springGround(x,y,z);
  return floor(x,y,z);
 }
 function openGround(x,y,r,crossWater=false){
  // The playable side of the wall has no external shelf. The remaining
  // perimeter is stopped by masonry and the exact polar mesh is a final guard.
  if(y< -172.7+r||x*x+(y-CY)**2>(R-r-.03)**2)return false;
  if(y< -159.7+r&&abs(x)>451.6+(y+172.7-r)/.615-r)return false;
  if(y<seam+r){
   if(y<=-154&&abs(x)<468.5461+r)return false;
   if(y< -150+r&&abs(x)<468.5461+r)return false;
   if(y>-154&&x*x+(y+154)**2<(470+r)**2)return false;
   if(y<seam&&abs(x)<6.761+r)return false;
  }
  // The first orchard trees and the fence ends are on the two grassy
  // shoulders before the bridge gives way to the field terrain.
  if(y>311&&y<=783&&abs(x)<100&&!urbanFree(x,y,r,true))return false;
  if(buildingAt(x,y,r))return false;
  if(!crossWater&&!deck(x,y)){
   if(water(x,y))return false;
   // Keep a foot on the bank. The walkable dock has its own exact limits.
   if(water(x+r,y)||water(x-r,y)||water(x,y+r)||water(x,y-r))return false;
  }
  for(let i=0;i<blocks.length;i++)if(blocks[i].blocked(x,y,r))return false;
  return true;
 }
 function free(x,y,r=bodyRadius){
  if(!Number.isFinite(x+y+r)||r<0)return false;
  return outdoors(x,y)?openGround(x,y,r):urbanFree(x,y,r);
 }
 // Keep the old ground-only survey for villagers, animals, the atlas and
 // road following. In manual mode only the three lakes may be entered.
 function amphibious(x,y,r=bodyRadius){
  if(!Number.isFinite(x+y+r)||r<0)return false;
  return outdoors(x,y)?openGround(x,y,r,true):urbanFree(x,y,r);
 }
 function depth(x,y){
  if(!outdoors(x,y)||deck(x,y))return 0;
  const surface=world.level(x,y);
  return surface> -1?max(0,surface-ground(x,y)):0;
 }
 function support(x,y){
  const z=ground(x,y);
  if(!outdoors(x,y)||deck(x,y))return z;
  const top=world.level(x,y);
  // At shoulder depth the feet no longer need to follow the lake bed.
  return top> -1?max(z,top-1.073):z;
 }
 function allowed(p,x,y,people,swim){
  if(!(swim?amphibious(x,y):free(x,y)))return false;
  if(people)for(const actor of people){
   if(actor.away)continue;
   const a=actor.pose;
   if(!a||Math.abs(a[0]-x)>1.24||Math.abs(a[1]-y)>1.24)continue;
   const r=bodyRadius+(actor.reach??.295);
   const next=(a[0]-x)**2+(a[1]-y)**2;
   if(next<r*r&&next<(a[0]-p.x)**2+(a[1]-p.y)**2-1.e-8)return false;
  }
  if(swim){
   const z0=support(p.x,p.y),z1=support(x,y);
   if(abs(z1-z0)<.29)return true;
   if(deck(x,y)||deck(p.x,p.y))return false;
   // Long substeps on an unbroken bank can span more than a stair.
   // Check the two half-strides to keep isolated steps impassable.
   const mx=.5*(p.x+x),my=.5*(p.y+y),middle=support(mx,my);
   return abs(z0-middle)<.29&&abs(middle-z1)<.29&&amphibious(mx,my);
  }
  return abs(ground(x,y)-ground(p.x,p.y))<.29;
 }
 function step(p,dx,dy,people,swim=false){
  const d=hypot(dx,dy);if(!Number.isFinite(d)||d<1e-9)return false;
  if(!outdoors(p.x,p.y)&&p.y+d<seam)return urbanStep(p,dx,dy,people);
  const available=swim?amphibious:free;
  const a=p.x,b=p.y,n=min(8000,ceil(d/.147));dx/=n;dy/=n;
  if(hypot(dx,dy)>.148)return false;
  for(let j=0;j<n;j++){
   const x=p.x+dx,y=p.y+dy;
   if(!outdoors(p.x,p.y)&&!outdoors(x,y)){
    if(!urbanStep(p,dx,dy,people))break;
   }else if(allowed(p,x,y,people,swim)){
    const glide=swim&&p.x>1018&&p.x<1042&&p.y>1320&&p.y<1341&&passQuay(p.x,p.y,dx,dy);
    if(glide&&allowed(p,glide[0],glide[1],people,true)){p.x=glide[0];p.y=glide[1]}
    else{p.x=x;p.y=y}
   }
   else{
    if(swim&&deck(p.x,p.y)!==deck(x,y)){
     const slide=quayTangent(p.x,p.y,dx,dy);
     if(slide&&allowed(p,slide[0],slide[1],people,true)){
      p.x=slide[0];p.y=slide[1];continue;
     }
    }
    if(swim&&moored(p.x,p.y)&&!amphibious(x,y)){
     let shifted=false;
     // At an angled rail follow the closest free direction. Do not
     // rotate the view, cross the rail or gain speed from a diagonal.
     for(const [c,s] of glancing){
      const tx=dx*c-dy*s,ty=dx*s+dy*c;
      const scale=.46+.54*c,u=p.x+tx*scale,v=p.y+ty*scale;
      if(!allowed(p,u,v,people,true))continue;
      p.x=u;p.y=v;shifted=true;break;
     }
     if(shifted)continue;
    }
    const both=abs(dx)>1e-8&&abs(dy)>1e-8;
    const ex=abs(dx)>1e-8&&allowed(p,x,p.y,people,swim);
    const ey=abs(dy)>1e-8&&allowed(p,p.x,y,people,swim);
    if(ex&&(!ey||abs(dx)>abs(dy)))p.x=x;
    else if(ey)p.y=y;
    else{
     // Tangential projection at the wet edge, a tree or a wall. Do not
     // accelerate around an obstacle or push a resting visitor sideways.
     const gx=Number(available(x+.065,y))-Number(available(x-.065,y));
     const gy=Number(available(x,y+.065))-Number(available(x,y-.065));
     if(!gx&&!gy||(!both&&gx*gy===0))break;
     const t=(dy*gx-dx*gy)/(gx*gx+gy*gy);
     const u=p.x-gy*t,v=p.y+gx*t;
     if(!allowed(p,u,v,people,swim))break;
     p.x=u;p.y=v;
    }
   }
  }
  return a!==p.x||b!==p.y;
 }
 function safe(z){
  if(!z||!Number.isFinite(z.x+z.y+z.yaw+z.pitch))return null;
  if(free(z.x,z.y))return z;
  if(!outdoors(z.x,z.y))return null;
  // A point selected on a rounded map line can land within a roadside post.
  // Only look a few metres around that specific point, never across a lake.
  for(let d=.2;d<=2.81;d+=.2)for(let j=0;j<16;j++){
   const x=z.x+d*sin(j*Math.PI/8),y=z.y+d*cos(j*Math.PI/8);
   if(free(x,y,bodyRadius+.055))return {...z,x,y};
  }
  return null;
 }
 return {ground,step,free,safe,amphibious,depth,support,world,villages,forest};
}
const locations=[
 [-655,170,127,'西の小湖'],[-885,1170,148,'ホルンカ'],
 [-1050,2070,112,'北の洞窟'],[806,1060,149,'メダイ'],
 [1038,1335,43,'メダイの桟橋'],[1100,2140,131,'東の遺跡'],
 [-90,2460,82,'北の合流点'],[94,2700,147,'トールバーナ'],
 [0,3120,295,'第一層迷宮区'],[21.577,799.11,37,'三街道の分岐']
];
export function localName(p,world){
 const {x,y}=p;
 if(!outdoors(x,y)||y<737.5&&abs(x)<96)return '';
 for(const [u,v,r,t] of locations)if((u-x)**2+(v-y)**2<r*r)return t;
 if(x*x+(y-CY)**2>(R-24)**2)return '雲海の縁';
 if(y<770&&abs(x)<96)return '見返りの丘';
 const r={},distance=world.road(x,y,r);
 if(y>2440)return distance<=22?'北の街道':'北の丘陵';
 if(x<-665&&y>1300&&y<1990)return '西の森';
 if(x<-390&&y>1950)return distance<=22?'地塁の西道':'地塁の西麓';
 if(x>620&&y>1260&&y<2010)return '東の湖沼';
 if(y>1850&&y<2250&&abs(x)<492)return 'ダルハリ地塁';
 if(distance>22)return x< -370?'西の丘陵':x>350?'東の丘陵':y<1070?'南の草原':'ラータ平原';
 if(r.name==='pondWay')return '小湖への道';
 if(r.name==='west'||r.name==='forkWest'||x< -370)return '西の街道';
 if(r.name==='east'||r.name==='forkEast'||x>350)return '東の街道';
 return y>=1070&&y<1860?'ラータ平原':'中央の街道';
}


