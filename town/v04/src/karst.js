import * as T from '../../../work/node_modules/three/build/three.module.js';
import {canopyShadow} from './groves.js';
import {surveyKarst} from './karst-survey.js';
import {quarry,silhouette,sculpt} from './karst-forms.js';
import {bake,receiver,stoneVertex,rockFragment,floorVertex,floorFragment} from './karst-light.js';

// One indexed stream for the distant ribs. Only nearby outcrops acquire
// the stepped sections, tiny fronds and the two local light projections.
export function createKarst({group,U,world,air,shader,villages,forest,craft,boundary,signs}){
 const {clusters,blocked}=surveyKarst({world,villages,forest,craft,boundary,signs});
 const phone=!!globalThis.matchMedia?.('(pointer:coarse)').matches;
 function mesh(geo,mat,name,order){
  const item=new T.Mesh(geo,mat);
  item.name='Karst '+name;item.renderOrder=order;
  item.matrixAutoUpdate=false;item.frustumCulled=false;item.visible=false;
  group.add(item);
  return item;
 }
 const vertex=air+stoneVertex,fragment=rockFragment(canopyShadow),options=phone?{POCKET:1}:{};
 const g=quarry(true),cover=new Float32Array(Math.max(1,clusters.length));
 const inner=phone?43:65,outer=phone?62:86,evict=phone?89:116;
 for(const [j,q] of clusters.entries()){
  const start=g.faces.length;
  silhouette(g,q,j);
  q.from=start;q.to=g.faces.length;q.draw=false;q.near=null;
  const half=(q.high-q.low)*.5;
  q.bound=new T.Sphere(new T.Vector3(q.x,q.y,q.z+q.low+half),Math.hypot(q.r,half)+1);
 }
 const geo=g.finish(),all=geo.index.array.slice();
 function addGap(geometry){
  // Height above the actual ground at each existing control point. Keep the
  // submerged skirt signed so the wet edge follows changes in slope.
  const pos=geometry.attributes.position.array,gap=new Int16Array(pos.length/3);
  for(let i=0,j=0;i<gap.length;i++,j+=3){
   const h=pos[j+2]-world.height(pos[j],pos[j+1]);
   gap[i]=Math.round(Math.min(32767,Math.max(-32767,4096*h)));
  }
  geometry.setAttribute('stratumGap',new T.BufferAttribute(gap,1,true));
 }
 addGap(geo);
 geo.index.setUsage(T.DynamicDrawUsage);
 const outlines=shader({...U,cover:{value:cover}},vertex,fragment,{DISTANT:1,SITES:cover.length});
 const landscape=mesh(geo,outlines,'outlines',8);
 // Hold just one empty material pair between sites. This keeps the shared
 // programs linked without keeping distant meshes or depth textures alive.
 const scratch={};
 let standby=null;
 function build(q){
  const {geometry,count}=sculpt(q,phone);
  addGap(geometry);
  const sun=U.sun.value,lighting=bake(q,geometry,count,sun,phone,null,scratch);
  let surface,material,uniforms;
  if(standby){
   ({surface,material}=standby);standby=null;
   uniforms=surface.uniforms;
   uniforms.stoneDepth.value=lighting.stoneDepth.value;
   uniforms.stoneFrame.value.copy(lighting.stoneFrame.value);
   uniforms.stoneDir.value.copy(lighting.stoneDir.value);
   uniforms.stoneReach.value.copy(lighting.stoneReach.value);
  }else{
   uniforms={...U,...lighting,reveal:{value:1},fronds:{value:1}};
   surface=shader(uniforms,vertex,fragment,options);
   material=shader(uniforms,air+floorVertex,floorFragment,options);
   // Multiplication preserves wet-road and atmosphere alpha. The shadow
   // cannot write depth or spill onto anything in front of the terrain.
   Object.assign(material,{transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,
    polygonOffsetUnits:-1,blending:T.CustomBlending,blendSrc:T.ZeroFactor,blendDst:T.SrcColorFactor,
    blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,forceSinglePass:true});
  }
  return {rock:mesh(geometry,surface,'limestone',8),
          shade:mesh(receiver(q,world,sun),material,'footing',10),
          footingLight:new T.Vector3().copy(sun),uniforms,count,full:geometry.index.count};
 }
 function followLight(q,s){
  const sun=U.sun.value;
  if(s.uniforms.stoneDir.value.distanceToSquared(sun)<=.000006)return;
  bake(q,s.rock.geometry,s.count,sun,phone,s.uniforms,scratch);
  // The cropped ground mesh has three metres of spare reach. Even at
  // the longest cast, keep drift below two metres before re-cropping.
  if(s.footingLight.distanceToSquared(sun)>.0056){
   const old=s.shade.geometry;
   s.shade.geometry=receiver(q,world,sun);
   s.footingLight.copy(sun);
   old.dispose();
  }
 }
 function release(q){
  const {rock,shade,uniforms}=q.near;
  group.remove(rock,shade);
  rock.geometry.dispose();shade.geometry.dispose();
  uniforms.stoneDepth.value.dispose();uniforms.stoneDepth.value=null;
  if(!standby)standby={surface:rock.material,material:shade.material};
  else{rock.material.dispose();shade.material.dispose()}
  q.near=null;
 }
 function fade(d,start,end){
  const t=Math.min(1,Math.max(0,(end-d)/(end-start)));
  return t*t*(3.-2.*t);
 }
 function show(fr,q,h,eye){
  const reflected=h>=0,leafRange=q===0||phone?31:44;
  let changed=false;
  for(let j=0;j<clusters.length;j++){
   const a=clusters[j],dx=eye.x-a.x,dy=eye.y-a.y,d2=dx*dx+dy*dy;
   const visible=d2<(reflected?215*215:380*380)&&fr.intersectsSphere(a.bound);
   // The controller uses doubles and the cover stream uses floats. Match
   // their precision so a camera on the exact edge owns only one draw.
   const d=visible&&!reflected&&d2<outer*outer?Math.fround(Math.sqrt(d2)):outer;
   cover[j]=fade(d,inner,outer);
   const close=cover[j]>0,far=visible&&cover[j]<1;
   if(a.draw!==far){a.draw=far;changed=true}
   if(close&&!a.near)a.near=build(a);
   if(a.near){
    if(!reflected&&d2>evict*evict){release(a);continue}
    const s=a.near;
    s.rock.visible=s.shade.visible=close;
    if(close){
     followLight(a,s);
     s.uniforms.reveal.value=cover[j];
     s.uniforms.fronds.value=fade(d,leafRange-11,leafRange);
     s.rock.geometry.setDrawRange(0,d<leafRange?s.full:s.count);
    }
   }
  }
  if(!changed)return;
  const idx=geo.index,out=idx.array;
  let n=0;
  for(let j=0;j<clusters.length;j++){
   const a=clusters[j];if(!a.draw)continue;
   for(let i=a.from;i<a.to;i++)out[n++]=all[i];
  }
  landscape.visible=n>0;geo.setDrawRange(0,n);
  if(n){idx.clearUpdateRanges();idx.addUpdateRange(0,n);idx.needsUpdate=true}
 }
 function dispose(){
  group.remove(landscape);geo.dispose();outlines.dispose();scratch.points=null;
  for(const q of clusters)if(q.near)release(q);
  if(standby){standby.surface.dispose();standby.material.dispose();standby=null}
 }
 return {show,blocked,dispose};
}
