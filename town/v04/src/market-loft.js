// Frames from the cloth, post and sawmill recipes in worldgen/market-loft/survey.py.
// The lanes are left intact. The work is confined to the counter and its roof.
import * as T from '../../../work/node_modules/three/build/three.module.js';
import {buildSite} from './craft.js';
import {centres} from './district-centres.js';
import {alignJoinery} from './building-surface-uv.js';
import {villageVertex,villageFragment} from './villages-material.js';
import {shadeDishes} from './market-orchard-light.js';
import {marketTent,mill} from './market-loft-frames.js';
import {tradeIndex} from './market-stock.js';
import {createDishTouchBucket} from './dish-touch.js';
import {flames} from './market-loft-lamp.js';

// Plot centre (offset in the district), orientation of the roof, dye, trade.
// The sawmill has no market tent. Two of its open bays face the timber yard.
const plots={
 horunka:[[-46.009312,-4.846882,-1.567468]],
 medai:[
  [9.693930,-22.436449,1.843445,1,'fish'],
  [11.586229,-15.530001,1.832781,2,'flax'],
  [13.405457,-8.594845,1.821533,3,'braids'],
  [15.140906,-1.655022,1.811363,4,'smoke']
 ],
 town:[
  [-13.273311,-18.338789,-1.730165,4,'herbs'],
  [-14.384301,-11.416537,-1.729487,0,'braids'],
  [-15.488093,-4.490369,-1.728639,1,'bread'],
  [-16.585182,2.349840,-1.733162,2,'flax'],
  [-17.721723,9.122816,-1.741431,3,'smoke'],
  [-18.915865,15.884093,-1.749809,4,'bread'],
  [19.308502,-13.101858,1.411428,2,'braids'],
  [18.201052,-6.201681,1.412105,3,'willow'],
  [17.101672,.696847,1.412953,4,'herbs'],
  [15.980792,7.684382,1.408431,0,'fish'],
  [14.799027,14.726461,1.400162,1,'bread'],
  [13.556791,21.760026,1.391783,2,'flax']
 ]
};
const reaches=[126,54,25];
function row(world,id,first,count,pending){
 const [x,y]=centres[id],z=id==='town'?15:id==='medai'?8.8:8.3;
 const marks=[],sales=[];
 function build(frame){
  for(let band=0;band<3;band++){
   marks.push(frame.mark());
   for(let i=first;i<first+count;i++){
    const [u,v,a,dye,trade]=plots[id][i],k=frame.frame(u,v,0,a);
    function glass(u,v,h,r,scale){
     const [dx,dy,dz]=k.point(u,v,h);
     pending.push({x:x+dx,y:y+dy,z:z+dz,r,scale,a,slot:i});
    }
    if(id==='horunka')mill(k,band,glass);
    else marketTent(k,band,i,id==='medai',dye,trade,glass,add=>{
     const start=frame.markIndex();
     add();
     const end=frame.markIndex();
     if(end>start)sales.push([start,end,1<<(i-first)]);
    });
   }
  }
 }
 const [{positions:p,rgba,uv,index,motions}]=buildSite({x,y,yaw:0,id,build},world,2).parts;
 alignJoinery(p,uv,rgba,index);
 const n=p.length/3,band=new Uint8Array(n),illumination=new Uint8Array(n*2),cut=[];
 for(let i=0,j=0;i<n;i++){
  if(i===marks[j+1])j++;
  band[i]=2-j;
  const height=p[3*i+2];
  // Darker undercloth and lower cabinet, reflected sky along the open edge.
  const ao=id==='horunka'?.72:.68+.17*Math.min(1,Math.abs(height-1.53));
  illumination[2*i]=Math.round(255*ao);illumination[2*i+1]=Math.round(97+128*ao);
  const t=4*i+3;
  switch(rgba[t]){
   case 22:rgba[t]=9;break;
   case 34:rgba[t]=26;break;
   case 35:rgba[t]=21;break;
   case 36:rgba[t]=8;break;
  }
 }
 // Contact is measured in the stall frame. Translating first would put
 // the fruit and their occluders in different coordinate systems.
 shadeDishes(motions,p,uv,rgba,illumination);
 for(let i=0;i<p.length;i+=3){p[i]+=x;p[i+1]+=y;p[i+2]+=z}
 for(let i=0,j=1;i<index.length&&j<marks.length;i+=3)if(index[i]>=marks[j]){cut.push(i);j++}
 cut.push(index.length);
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.BufferAttribute(p,3));
 geometry.setAttribute('original',new T.BufferAttribute(rgba,4,true));
 geometry.setAttribute('visibility',new T.BufferAttribute(illumination,2,true));
 geometry.setAttribute('compass',new T.BufferAttribute(uv,2));
 geometry.setAttribute('villageTier',new T.BufferAttribute(band,1));
 geometry.setIndex(new T.BufferAttribute(index,1));geometry.computeBoundingSphere();
 return {geometry,cut,stock:tradeIndex(geometry,cut,sales)};
}

export function createMarketLoft({group,U,world,air,shader}){
 const rows=[],fires=[],lights=[],fixtures=[];
 const masks={horunka:0,town:0,medai:0};
 const defines=U.fieldPlates?{VILLAGE_STEPS:1,ROAD_DRESS:1,MARKET_ORCHARD:1,DISH_TOUCH:1}:{VILLAGE_STEPS:1,MARKET_ORCHARD:1,DISH_TOUCH:1};
 for(const [id,plotsInDistrict] of Object.entries(plots)){
  const pending=[];
  const size=id==='town'?3:2;
  for(let i=0;i<plotsInDistrict.length;i+=size){
   const count=Math.min(size,plotsInDistrict.length-i);
   const {geometry,cut,stock}=row(world,id,i,count,pending);
   const dishes=id==='horunka'?null:createDishTouchBucket({group,U,air,shader,id,first:i,count,plots});
   const uniforms=Object.create(U);
   uniforms.villageRange={value:0};
   const material=shader(uniforms,air+villageVertex,villageFragment,defines);
   const mesh=new T.Mesh(geometry,material);
   mesh.name='Roadside / Market '+id+' '+i;
   mesh.matrixAutoUpdate=false;mesh.frustumCulled=false;mesh.renderOrder=8;
   mesh.visible=false;group.add(mesh);
   rows.push({mesh,ball:geometry.boundingSphere,cut,uniforms,stock,dishes,id,first:i,bits:(1<<count)-1});
  }
  for(const {x,y,z,scale,slot} of pending)fixtures.push({id,slot,point:{x,y,z,power:Math.min(1.64,1.18*scale)}});
  fires.push(flames({group,U,air,shader},id,pending));
 }
 for(const {point} of fixtures)lights.push(point);
 function sync(closed){
  let dirty=false;
  for(const {id} of fires){
   if(id==='horunka')continue;
   let next=0;
   for(let i=0;i<plots[id].length;i++)if(closed(id,i))next|=1<<i;
   if(masks[id]!==next){masks[id]=next;dirty=true}
  }
  if(!dirty)return false;
  lights.length=0;
  for(const lamp of fixtures)if(!(masks[lamp.id]&(1<<lamp.slot)))lights.push(lamp.point);
  for(const f of fires)f.sync(masks[f.id]);
  for(const r of rows)r.stock.update((masks[r.id]>>r.first)&r.bits);
  return true;
 }
 function show(fr,q,h,eye){
  const scale=q===0?.694:1;
  for(const {mesh,cut,ball,uniforms,dishes,stock} of rows){
   const d=ball.center.distanceTo(eye)-ball.radius;
   mesh.visible=(h<0||h>3.)&&d<reaches[0]*scale&&fr.intersectsSphere(ball);
   dishes?.sync(mesh.visible,q,stock.mask);
   if(!mesh.visible)continue;
   const tier=d<reaches[2]*scale?2:d<reaches[1]*scale?1:0;
   const t=Math.min(1,Math.max(0,(d/(scale*reaches[tier])-.63)/.37));
   mesh.geometry.setDrawRange(0,cut[tier]);
   uniforms.villageRange.value=2-tier+t*t*(3-2*t);
  }
  for(const fire of fires)fire.show(fr,h,eye,scale*reaches[0]);
 }
 function dispose(){
  for(const {mesh,dishes} of rows){dishes?.dispose();group.remove(mesh);mesh.geometry.dispose();mesh.material.dispose()}
  for(const fire of fires)fire.dispose();
 }
 return {show,sync,dispose,lights};
}

