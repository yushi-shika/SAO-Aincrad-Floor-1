// Forged heads and a pair of ring pulls for the labyrinth door. Every piece
// sits on a stud or boss measured in worldgen/portal-metal, and encloses
// the old tablet, so the packed leaves, their collision and the lamps beside
// them are untouched. Nothing here blocks the path or reaches the spire.
import * as T from '../../../work/node_modules/three/build/three.module.js';
import {buildSite} from './craft.js';
import {alignJoinery} from './building-surface-uv.js';
import {villageVertex,villageFragment} from './villages-material.js';
import {doorY,studKinds,studs,pulls} from './portal-metal-survey.js';
import {tau,boss,hoop,rivet,nail,bump,gilt,oldGilt,bronze,umber,dark,teal,PI,sin,abs} from './portal-metal-kit.js';

// Sides, rings of the cap, finish of the head and of its collar, rise above
// the old face and the distance class that first shows it.
const heads={
 band:[16,4,oldGilt,bronze,.058,0],strap:[12,3,oldGilt,dark,.05,0],panel:[12,3,gilt,dark,.045,0],
 frame:[12,3,oldGilt,bronze,.038,1],hinge:[12,3,gilt,dark,.032,1],rail:[12,3,oldGilt,null,.026,1],
 anvil:[10,2,oldGilt,bronze,.012,1],bolt:[8,2,umber,null,.018,2],pin:[4,0,gilt,null,.017,2]
};
// Close, middle and far limits from the nearest point of the door, metres.
// Each limit is under 0.6 of the next, so a leaving tier has gone before
// the following fade begins.
const reaches=[40,23,11];
const noise=i=>{const n=sin(i*91.7+4.1)*43758.5453;return n-Math.floor(n)};

function pull(k,{x,ring:[zc,R],y,boss:[zb],plate},band,shade){
 const yc=y-doorY,seat=plate-doorY,top=PI/2,reach=.84;
 if(band===2)return;
 if(band===1){
  // A cabochon in its bezel on the yoke, where the old jewel sat.
  shade(.66);
  boss(k,x,yc-.087,zc+R,[[0,.05],[.007,.05,oldGilt],[.011,.042,oldGilt],[.0095,.036,dark],
   [.0155,.033,teal],[.0205,.021,teal],[.0225,0,teal]],20);
  return;
 }
 // The backplate covers the stacked decagons. Its hub rises past the old
 // collar, and the yoke passes through it carrying the ring.
 shade(.47);
 boss(k,x,seat,zb,[[0,.268],[.012,.268,dark],[.02,.252,dark],[.046,.243,umber],[.105,.243,umber],
  [.117,.251,oldGilt],[.131,.251,oldGilt],[.141,.24,oldGilt],[.147,.2,bronze],[.15,.172,bronze],
  [.19,.168,umber],[.214,.15,umber],[.223,.09,bronze],[.226,0,bronze]],36,PI/36);
 shade(.56);
 hoop(k,x,yc,zc,R,()=>.084,umber,20,16,top-reach,top+reach);
 for(const s of [-1,1]){
  const end=top+s*reach;
  hoop(k,x,yc,zc,R,f=>.084+.012*bump(f-end,.04),oldGilt,[end-.1,end-.06,end-.025,end+.008,end+.03],14,0,0,true);
 }
 hoop(k,x,yc,zc,R,f=>.084+.006*bump(f-top,.07),oldGilt,[top-.14,top-.07,top,top+.07,top+.14],14);
 // The grip swells towards a knob at the foot, where it strikes the
 // anvil. Two turned collars keep the knob.
 const foot=-PI/2,tube=f=>{
  const d=abs(f-foot);
  return .0655+.011*bump(d,.19)+.0085*bump(d-.4,.05);
 };
 const from=top+reach-.02-tau,to=top-reach+.02,arcs=[];
 for(let f=from;f<to-.06;){
  arcs.push(f);
  const d=abs(f-foot);
  f+=d<.58?.036:d<.8?.061:.098;
 }
 arcs.push(to);
 shade(.5);
 hoop(k,x,yc,zc,R,tube,f=>abs(abs(f-foot)-.4)<.085?oldGilt:gilt,arcs,16);
}
function door(k,marks,tones){
 const shade=ao=>tones.push([k.mark(),ao]);
 for(let band=0;band<3;band++){
  marks.push(k.mark());
  for(const row of pulls)pull(k,row,band,shade);
  for(let i=0;i<studs.length;i++){
   const [kind,x,z,R]=studs[i],{name,front,seat,ao}=studKinds[kind];
   const [n,rings,head,collar,rise,first]=heads[name],s=seat-doorY,h=seat-front;
   if(first!==band)continue;
   // The surveyed sky access of the old tablet, a little higher on the
   // new crown. No two heads were struck quite alike.
   shade(Math.min(.8,ao/255*1.12));
   const hand=rise*(.93+.14*noise(i));
   if(rings)rivet(k,x,s,z,R,h,hand,n,rings,head,collar,tau*noise(i+80));
   else nail(k,x,s,z,R,h,hand,head,PI/4+.22*(noise(i+40)-.5));
  }
 }
}
function fit(world){
 const marks=[],tones=[];
 const site=buildSite({x:0,y:doorY,yaw:0,id:'portal',build:k=>door(k,marks,tones)},world,2);
 const [{positions:p,rgba,uv,index}]=site.parts;
 alignJoinery(p,uv,rgba,index);
 const n=p.length/3,band=new Uint8Array(n),illumination=new Uint8Array(n*2),cut=[];
 for(let i=0,j=0,m=0;i<n;i++){
  if(i===marks[j+1])j++;
  while(m+1<tones.length&&i>=tones[m+1][0])m++;
  band[i]=2-j;
  // Less sky reaches the foot of a head than its crown. The arch above
  // keeps direct sun to the tower's live map, as on the surveyed leaves.
  const proud=Math.min(1,Math.max(0,(.1-p[3*i+1])/.13));
  illumination[2*i]=Math.round(255*tones[m][1]*(.58+.42*proud));
  p[3*i+1]+=doorY;
  const t=4*i+3;
  if(rgba[t]===34)rgba[t]=26;
  else if(rgba[t]===35)rgba[t]=21;
 }
 for(let i=0,j=1;i<index.length&&j<marks.length;i+=3)if(index[i]>=marks[j]){cut.push(i);j++}
 while(cut.length<3)cut.push(index.length);
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.BufferAttribute(p,3));
 geometry.setAttribute('original',new T.BufferAttribute(rgba,4,true));
 geometry.setAttribute('visibility',new T.BufferAttribute(illumination,2,true));
 geometry.setAttribute('compass',new T.BufferAttribute(uv,2));
 geometry.setAttribute('villageTier',new T.BufferAttribute(band,1));
 geometry.setIndex(new T.BufferAttribute(index,1));
 geometry.computeBoundingBox();geometry.computeBoundingSphere();
 return {geometry,cut};
}
export function createPortalMetal({group,U,world,air,shader}){
 const {geometry,cut}=fit(world),box=geometry.boundingBox;
 // The same program and fade as the tower's own masonry. Only the tier
 // that is leaving is stippled, and each triangle is drawn once.
 const uniforms=Object.create(U);
 uniforms.villageRange={value:0};
 const defines=U.fieldPlates?{ROAD_DRESS:1,VILLAGE_STEPS:1}:{VILLAGE_STEPS:1};
 const material=shader(uniforms,air+villageVertex,villageFragment,defines);
 material.name='Forged metal of the labyrinth door';
 const mesh=new T.Mesh(geometry,material);
 // This name places the mesh in the tower's own sunlight map as well.
 mesh.name='Roadside / Loft tower';
 mesh.visible=false;mesh.matrixAutoUpdate=false;mesh.frustumCulled=false;
 mesh.renderOrder=8;group.add(mesh);
 geometry.setDrawRange(0,0);
 function show(fr,q,h,eye){
  const scale=q===0?.78:1,d=box.distanceToPoint(eye);
  const near=d<reaches[0]*scale;
  const tier=d<reaches[2]*scale?2:d<reaches[1]*scale?1:0;
  geometry.setDrawRange(0,near?cut[tier]:0);
  mesh.visible=near&&(h<0||h>3.||eye.y>2935)&&fr.intersectsBox(box);
  if(!mesh.visible)return;
  const t=Math.min(1,Math.max(0,(d/(scale*reaches[tier])-.6)/.4));
  uniforms.villageRange.value=2-tier+t*t*(3-2*t);
 }
 function dispose(){group.remove(mesh);geometry.dispose();material.dispose()}
 return {show,dispose};
}
