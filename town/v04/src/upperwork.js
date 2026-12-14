// The three gable frames were measured against the original plots in
// worldgen/upperwork/read-plots.py. Local -Y faces into the square. The
// gable faces, unlike the shop fronts around the corner, had plain windows.
import * as T from '../../../work/node_modules/three/build/three.module.js';
import {buildSite} from './craft.js';
import {eveningWindow} from './evening-windows.js';
import {alignJoinery} from './building-surface-uv.js';
import {centres} from './district-centres.js';
import {villageVertex,villageFragment} from './villages-material.js';
import {oriel} from './upperwork-oak.js';
import {sailLoft} from './upperwork-quay.js';
import {watchmaker,clockwork} from './upperwork-clock.js';

const plots=[
 ['horunka',-16.072665,28.989428,8.30,-.0517364,oriel],
 ['medai',23.706874,19.881530,8.80,.4253044,sailLoft],
 ['town',-25.908864,29.025291,15.,-.2008081,watchmaker]
];
// The structure, fittings and carvings are nested. As a walker leaves,
// only the disappearing tier is stippled. The same triangle is never
// drawn twice. Cut entries are indices, not material groups.
const ranges=[198,99,49];
function fit([id,u,v,z,yaw,make],world){
 const x=centres[id][0]+u,y=centres[id][1]+v,s=Math.sin(yaw),c=Math.cos(yaw);
 const rows=[];
 const site=buildSite({x,y,yaw,id,build(k){
  for(let i=0;i<3;i++){
   rows.push(k.mark());
   make(k,i);
  }
 }},world,2);
 const [{positions:p,rgba,uv,index,motions}]=site.parts;
 // Fit UVs before the large absolute translation. The windows are width-
 // independent 0..1 apertures with one stable interior per bank of lights.
 alignJoinery(p,uv,rgba,index);
 const n=p.length/3,band=new Uint8Array(n),illumination=new Uint8Array(n*2),cut=[];
 for(let i=0,j=0;i<n;i++){
  if(i===rows[j+1])j++;
  band[i]=2-j;
  const x0=p[3*i],y0=p[3*i+1];
  const reveal=-(s*x0+c*y0);
  const light=.55+.341*Math.min(1,Math.max(0,(reveal-.029)/.449));
  illumination[2*i]=Math.round(255*light);
  illumination[2*i+1]=Math.round(119+95*light);
  p[i*3]+=x;p[i*3+1]+=y;p[i*3+2]+=z;
  const k=4*i+3;
  // Craft uses the same surface recipes with separate IDs for ropes,
  // leaves and jewels. Codes here are the village palette.
  switch(rgba[k]){
   case 16:{
    const slot=2048+128*(id==='town'?9:6)+32;
    // The opposite corner is still local here. Group the four vertices
    // before the following iterations convert its coordinates.
    const night=eveningWindow(slot,x+.5*(x0+p[3*i+6]),y+.5*(y0+p[3*i+7]),
        .5*(p[3*i+2]+z+p[3*i+8]),-s,-c);
    for(let t=0;t<4;t++){
     uv[2*(i+t)]=t===1||t===2?1:0;uv[2*(i+t)+1]=night(t>=2?1:0);
     rgba[k+t*4]=4;
    }
    break;
   }
   case 22:rgba[k]=9;break;
   case 34:rgba[k]=26;break;
   case 35:rgba[k]=21;break;
  }
 }
 for(let i=0,j=1;i<index.length&&j<rows.length;i+=3)if(index[i]>=rows[j]){cut.push(i);j++}
 cut.push(index.length);
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.BufferAttribute(p,3));
 geometry.setAttribute('original',new T.BufferAttribute(rgba,4,true));
 geometry.setAttribute('visibility',new T.BufferAttribute(illumination,2,true));
 geometry.setAttribute('compass',new T.BufferAttribute(uv,2));
 geometry.setAttribute('villageTier',new T.BufferAttribute(band,1));
 geometry.setIndex(new T.BufferAttribute(index,1));
 geometry.computeBoundingSphere();
 const advance=motions?clockwork(geometry,motions,yaw,x,y,z):null;
 return {geometry,cut,id,advance};
}

export function createUpperwork({group,U,world,air,shader}){
 U.loftHour??={value:16.5};
 // The squares are over a kilometre apart and the longest reach is
 // 198 m, so at most one loft is visible. Share one material, including
 // the exact shader program and fade used by the existing village.
 const uniforms=Object.create(U);
 uniforms.villageRange={value:0};
 const defines=U.fieldPlates?{ROAD_DRESS:1,VILLAGE_STEPS:1}:{VILLAGE_STEPS:1};
 const material=shader(uniforms,air+villageVertex,villageFragment,defines);
 material.name='Lofts of the three squares';
 const rows=plots.map(plot=>{
  const {geometry,cut,id,advance}=fit(plot,world);
  const mesh=new T.Mesh(geometry,material);
  mesh.name='Roadside / Loft '+id;
  mesh.visible=false;mesh.matrixAutoUpdate=false;mesh.frustumCulled=false;
  mesh.renderOrder=8;group.add(mesh);
  return {mesh,cut,ball:geometry.boundingSphere,advance};
 });
 function show(fr,q,h,eye){
  const scale=q===0?.784:1.;
  for(const {mesh,ball,cut,advance} of rows){
   const d=ball.center.distanceTo(eye)-ball.radius;
   mesh.visible=(h<0||h>3.)&&d<ranges[0]*scale&&fr.intersectsSphere(ball);
   // The shadow camera sees the mesh even when behind the walker.
   const tier=d<ranges[2]*scale?2:d<ranges[1]*scale?1:0;
   mesh.geometry.setDrawRange(0,cut[tier]);
   if(!mesh.visible)continue;
   const t=Math.min(1,Math.max(0,(d/(scale*ranges[tier])-.633)/.367));
   uniforms.villageRange.value=2-tier+t*t*(3-2*t);
   if(advance)advance(U.loftHour.value);
  }
 }
 function dispose(){
  for(const {mesh} of rows){group.remove(mesh);mesh.geometry.dispose()}
  material.dispose();
 }
 return {show,dispose};
}
