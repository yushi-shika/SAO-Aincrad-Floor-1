// The court before the labyrinth door: a level floor on the axis of the
// two leaves, in place of the pair of flights that climbed 1.2 m up them.
// See worldgen/portal-court for the survey, the plan and the checks. The
// floor and what stands on it are two meshes in the tower's own material,
// lit and shadowed with the tower. Nothing here opens the door.
import * as T from '../../../work/node_modules/three/build/three.module.js';
import {buildSite} from './craft.js';
import {alignJoinery} from './building-surface-uv.js';
import {villageVertex,villageFragment} from './villages-material.js';
import {floorZ,wallR,carpet,standing,radius} from './portal-court-plan.js';
import {paving} from './portal-court-paving.js';
import {works} from './portal-court-works.js';
const {abs,min,max,round,hypot}=Math;
// Limits from the nearest point of the court, metres: the floor and the
// masses, then mouldings and cages, tiles and rays, and last the arrises
// of the flags. Each is under a third of the one before, so a leaving
// pass has gone before the next begins to thin.
export const reaches=[1500,260,70,22];
const ease=(a,b,x)=>{x=max(0,min(1,(x-a)/(b-a)));return x*x*(3-2*x)};
// Sky reaching a point of the floor: less at the foot of the tower, under
// the leaves and about everything that stands on the flags.
function skyOnFloor(x,y){
 const foot=radius(x,y)-wallR,door=abs(x)<carpet.half?carpet.north-.23-y:9;
 return .92-.3*(1-ease(0,1.,standing(x,y)))-.2*(1-ease(0,2.6,min(foot,door)));
}
export function fit(world,make){
 const marks=[],count={stones:0};
 const site=buildSite({x:0,y:0,yaw:0,id:'portal-court',build:k=>{
  for(let pass=0;pass<reaches.length;pass++){marks.push(k.mark());make(k,pass,count)}
 }},world,2);
 const [{positions:p,rgba,uv,index}]=site.parts;
 const n=p.length/3,band=new Uint8Array(n),light=new Uint8Array(n*2),cut=[];
 for(let i=0,j=0;i<n;i++){
  while(j+1<marks.length&&i>=marks[j+1])j++;
  band[i]=reaches.length-1-j;
  const t=4*i+3;
  // The craft palette keeps separate numbers for a few village finishes.
  if(rgba[t]===23)rgba[t]=17;
  else if(rgba[t]===45)rgba[t]=30;
  else if(rgba[t]===34)rgba[t]=26;
 }
 alignJoinery(p,uv,rgba,index);
 for(let f=0;f<index.length;f+=3){
  const a=3*index[f],b=3*index[f+1],c=3*index[f+2];
  const ux=p[b]-p[a],uy=p[b+1]-p[a+1],uz=p[b+2]-p[a+2],vx=p[c]-p[a],vy=p[c+1]-p[a+1],vz=p[c+2]-p[a+2];
  const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,up=abs(nz)/(hypot(nx,ny,nz)||1);
  for(const v of [a,b,c]){
   const i=v/3,z=p[v+2];
   if(light[2*i+1])continue;
   let sky,sun=255;
   if(up>.7&&z<floorZ+.03)sky=skyOnFloor(p[v],p[v+1]);
   else if(up>.7)sky=nz*(p[a+2]+p[b+2]+p[c+2]-3*z)>=0&&z>floorZ+.3?.94:.9;
   // An upright face sees less sky towards its foot.
   else sky=.58+.34*ease(0,.9,z-floorZ);
   light[2*i]=round(255*sky);light[2*i+1]=sun;
  }
 }
 for(let i=0,j=1;i<index.length&&j<marks.length;i+=3)while(j<marks.length&&index[i]>=marks[j]){cut.push(i);j++}
 // cut[t] ends pass t. A pass with nothing in it ends where it began.
 while(cut.length<reaches.length)cut.push(index.length);
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.BufferAttribute(p,3));
 geometry.setAttribute('original',new T.BufferAttribute(rgba,4,true));
 geometry.setAttribute('visibility',new T.BufferAttribute(light,2,true));
 geometry.setAttribute('compass',new T.BufferAttribute(uv,2));
 geometry.setAttribute('villageTier',new T.BufferAttribute(band,1));
 geometry.setIndex(new T.BufferAttribute(index,1));
 geometry.computeBoundingBox();geometry.computeBoundingSphere();
 return {geometry,cut,count};
}
export function createPortalCourt({group,U,world,air,shader}){
 const defines=U.fieldPlates?{ROAD_DRESS:1,VILLAGE_STEPS:1}:{VILLAGE_STEPS:1};
 const parts=[['floor',paving],['works',works]].map(([name,make])=>{
  const {geometry,cut}=fit(world,make);
  // The same program and fade as the tower's own masonry.
  const uniforms=Object.create(U);
  uniforms.villageRange={value:0};
  const material=shader(uniforms,air+villageVertex,villageFragment,defines);
  material.name='Court of the labyrinth door, '+name;
  if(name==='floor'){
   // The flags lie 3 to 7 cm over the turf. Hold them in front of it
   // where the depth buffer can no longer tell the two apart.
   material.polygonOffset=true;material.polygonOffsetFactor=-.5;material.polygonOffsetUnits=-2;
  }
  const mesh=new T.Mesh(geometry,material);
  // The local sun map takes any 'Roadside / Market <place>' mesh as a
  // caster, so the pylons and standards shade the flags and the turf.
  mesh.name='Roadside / Market tower court '+name;
  mesh.visible=false;mesh.matrixAutoUpdate=false;mesh.frustumCulled=false;
  mesh.renderOrder=8;group.add(mesh);
  geometry.setDrawRange(0,0);
  return {mesh,geometry,material,uniforms,cut,box:geometry.boundingBox};
 });
 function show(fr,q,h,eye){
  const scale=q===0?.78:1;
  for(const {mesh,geometry,uniforms,cut,box} of parts){
   const d=box.distanceToPoint(eye),near=d<reaches[0]*scale;
   let tier=0;
   for(let i=reaches.length-1;i>0;i--)if(d<reaches[i]*scale){tier=i;break}
   geometry.setDrawRange(0,near?cut[tier]:0);
   mesh.visible=near&&(h<0||h>3.||eye.y>2935)&&fr.intersectsBox(box);
   if(!mesh.visible)continue;
   const t=min(1,max(0,(d/(scale*reaches[tier])-.6)/.4));
   uniforms.villageRange.value=reaches.length-1-tier+t*t*(3-2*t);
  }
 }
 function dispose(){
  for(const {mesh,geometry,material} of parts){group.remove(mesh);geometry.dispose();material.dispose()}
 }
 return {show,dispose};
}
