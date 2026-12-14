// Upper walls of the side and rear lanes in Horunka, Medai and Tolbana.
// The houses themselves stay in the village pack. This adds what a
// household hangs on them: shutters, hoods, boxes of flowers and the odd
// job left out to dry. Nothing reaches the ground or further than 0.5 m
// from the wall, so doors, paths and the walker's envelope are untouched.
import * as T from '../../../work/node_modules/three/build/three.module.js';
import {buildSite} from './craft.js';
import {alignJoinery} from './building-surface-uv.js';
import {centres} from './district-centres.js';
import {villageVertex,villageFragment} from './villages-material.js';
import {plots} from './house-trim-plots.js';
import {house,wall} from './house-trim-kit.js';
import {west} from './house-trim-west.js';
import {east} from './house-trim-east.js';
import {north} from './house-trim-north.js';

const dress={horunka:west,medai:east,town:north};
// Silhouette, joinery and fittings, measured from the house's bounding
// sphere. Each tier is stippled away before the next cut, as on the lofts.
const reaches=[118,52,24];
// The kit's rope, jewel, gilt, leaf, petal and shadow names in village codes.
const finish=new Uint8Array(64).map((_,i)=>i);
finish[32]=19;finish[34]=26;finish[35]=21;finish[36]=8;finish[37]=31;finish[39]=20;

function fit(key,row,world){
 const [cx,cy]=centres[key],hs=house(row,key),tiers=[],runs=[];
 const {parts:[{positions:p,rgba,uv,index}]}=buildSite({x:cx,y:cy,yaw:0,id:key,build(k){
  for(let tier=0;tier<3;tier++){
   tiers.push(k.mark());
   for(let side=1;side<4;side++){
    if(!(hs.sides>>side&1))continue;
    const wl=wall(hs,side);
    runs.push([k.mark(),wl]);
    dress[key](k.frame(wl.x,wl.y,hs.z,-wl.a),hs,wl,tier);
   }
  }
 }},world,2);
 if(!index.length)return null;
 // Rectangular members get their own grain before the move to the map.
 alignJoinery(p,uv,rgba,index);
 const n=p.length/3,band=new Uint8Array(n),light=new Uint8Array(n*2),cut=[];
 for(let i=0,j=0,r=0;i<n;i++){
  while(j+1<tiers.length&&i>=tiers[j+1])j++;
  while(r+1<runs.length&&i>=runs[r+1][0])r++;
  band[i]=2-j;
  // Parts close to the render sit in its shade. Boxes and hoods held out
  // on brackets see more of the sky.
  const wl=runs[r][1],out=Math.sin(wl.a)*(p[3*i]-wl.x)-Math.cos(wl.a)*(p[3*i+1]-wl.y);
  const open=.55+.341*Math.min(1,Math.max(0,(out-.029)/.449));
  light[2*i]=Math.round(255*open);light[2*i+1]=Math.round(119+95*open);
  p[3*i]+=cx;p[3*i+1]+=cy;
  rgba[4*i+3]=finish[rgba[4*i+3]];
 }
 // Every leaf and flower is one quad with a full plate of the scan.
 for(let f=0;f+5<index.length;f+=3){
  const i=index[f],kind=rgba[4*i+3];
  if(kind!==19&&kind!==20)continue;
  uv[2*i]=0;uv[2*i+1]=0;uv[2*i+2]=1;uv[2*i+3]=0;uv[2*i+4]=1;uv[2*i+5]=1;uv[2*i+6]=0;uv[2*i+7]=1;
  f+=3;
 }
 for(let i=0,j=1;i<index.length&&j<tiers.length;i+=3)while(j<tiers.length&&index[i]>=tiers[j]){cut.push(i);j++}
 while(cut.length<3)cut.push(index.length);
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.BufferAttribute(p,3));
 geometry.setAttribute('original',new T.BufferAttribute(rgba,4,true));
 geometry.setAttribute('visibility',new T.BufferAttribute(light,2,true));
 geometry.setAttribute('compass',new T.BufferAttribute(uv,2));
 geometry.setAttribute('villageTier',new T.BufferAttribute(band,1));
 geometry.setIndex(new T.BufferAttribute(index,1));
 geometry.computeBoundingSphere();
 return {geometry,cut};
}

export function createHouseTrim({group,U,world,air,shader}){
 const rows=[];
 const defines=U.fieldPlates?{ROAD_DRESS:1,VILLAGE_STEPS:1}:{VILLAGE_STEPS:1};
 for(const [key,list] of Object.entries(plots)){
  list.forEach((row,i)=>{
   const made=fit(key,row,world);
   if(!made)return;
   // Several houses are in view together, each at its own distance.
   const uniforms=Object.create(U);
   uniforms.villageRange={value:0};
   const material=shader(uniforms,air+villageVertex,villageFragment,defines);
   material.name='Household trim on the lanes';
   const mesh=new T.Mesh(made.geometry,material);
   // The local sun map takes any 'Roadside / Market <place>' mesh as a caster.
   mesh.name='Roadside / Market '+key+' trim '+i;
   mesh.visible=false;mesh.matrixAutoUpdate=false;mesh.frustumCulled=false;
   mesh.renderOrder=8;group.add(mesh);
   rows.push({mesh,cut:made.cut,ball:made.geometry.boundingSphere,uniforms});
  });
 }
 function show(fr,q,h,eye){
  const scale=q===0?.74:1;
  for(const {mesh,cut,ball,uniforms} of rows){
   const d=ball.center.distanceTo(eye)-ball.radius;
   mesh.visible=(h<0||h>3.)&&d<reaches[0]*scale&&fr.intersectsSphere(ball);
   if(!mesh.visible)continue;
   const tier=d<reaches[2]*scale?2:d<reaches[1]*scale?1:0;
   const t=Math.min(1,Math.max(0,(d/(scale*reaches[tier])-.633)/.367));
   mesh.geometry.setDrawRange(0,cut[tier]);
   uniforms.villageRange.value=2-tier+t*t*(3-2*t);
  }
 }
 function dispose(){
  for(const {mesh} of rows){group.remove(mesh);mesh.geometry.dispose();mesh.material.dispose()}
  rows.length=0;
 }
 return {show,dispose};
}
