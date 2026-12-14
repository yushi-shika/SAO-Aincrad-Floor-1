// Closed-stall linen counter covers, lowered rear weather curtains, and hemp
// tie-cords for the 16 priority-S village stalls (Medai 0..3, Tolbana 0..11).
// Uses the same villageVertex/villageFragment shader, craft.js kit and LOD
// fades as market-loft.js and house-trim.js, adding zero extra texture units.
//
// API:
//   createMarketFold(detail) => { show(fr, q, h, eye, closed), dispose() }
// where closed(key, n) is a boolean callback provided by the parent for
// key in {'medai', 'town'} and stall index n matching market-loft.js plots[key][n].
import * as T from '../../../work/node_modules/three/build/three.module.js';
import {buildSite} from './craft.js';
import {centres} from './district-centres.js';
import {alignJoinery} from './building-surface-uv.js';
import {villageVertex,villageFragment} from './villages-material.js';
import {foldPlots,clamp,smooth} from './market-fold-kit.js';
import {counterCover} from './market-fold-cover.js';
import {rearCurtain} from './market-fold-curtain.js';

const {cos,sin,abs,min,max}=Math;

export const marketFoldPlots=foldPlots;
const reaches=[126,54,25];

function decodeNormalZ(u,v){
 if(!(v>1534&&v<1538))return 0;
 const qy=v-1536,nz=1-abs(u)-abs(qy);
 const w=max(-nz,0);
 const nx=u+(u>=0?-w:w),ny=qy+(qy>=0?-w:w);
 return nz/Math.hypot(nx,ny,nz);
}

// Build one stall's 3-band BufferGeometry (exported for CPU geometry audits).
export function buildMarketFoldStall(world,key,n){
 const [cx,cy]=centres[key],cz=key==='town'?15:8.8;
 const [u,v,a,dye,trade]=foldPlots[key][n];
 const lake=key==='medai',w=lake?5.04:5.28,d=lake?4.13:4.07;
 const marks=[];
 function build(frame){
  for(let band=0;band<3;band++){
   marks.push(frame.mark());
   const k=frame.frame(u,v,0,a);
   counterCover(k,band,w,d,dye,n,trade);
   rearCurtain(k,band,w,d,dye,n,trade);
  }
 }
 const [{positions:p,rgba,uv,index}]=buildSite({x:cx,y:cy,yaw:0,id:key,build},world,2).parts;
 alignJoinery(p,uv,rgba,index);

 const count=p.length/3,bandAttr=new Uint8Array(count),illumination=new Uint8Array(count*2),cut=[];
 const ca=cos(a),sa=sin(a);
 const endY=d*.5-.081,yCurtain=endY-.124;
 const cordA=w*.2505,cordB=(n&1)===0?((n&2?1:-1)*w*.0835):99;

 for(let i=0,j=0;i<count;i++){
  while(j+1<marks.length&&i>=marks[j+1])j++;
  bandAttr[i]=2-j;
  const dx=p[3*i]-u,dy=p[3*i+1]-v,lz=p[3*i+2];
  const lx=ca*dx-sa*dy,ly=sa*dx+ca*dy;
  const nz=decodeNormalZ(uv[2*i],uv[2*i+1]);

  let ao;
  if(ly<0){
   // Counter linen drape: bright crown over covered wares, gentle valley darkening,
   // subtle cinch-cord contact occlusion, and shaded under-lip & turned hem return.
   const crown=smooth(.62,1.18,lz);
   ao=.58+.27*crown+.05*max(0,nz);
   if(nz<-.35)ao*=.76;
   const dCord=min(abs(abs(lx)-cordA),abs(lx-cordB));
   if(dCord<.07&&lz>.82)ao*=1-.13*(1-dCord/.07);
  }else{
   // Lowered rear weather curtain: darker under the awning eave, crease depth along pleats,
   // soft waist-tie occlusion and ground-bounce dimming near the paving.
   const underEave=smooth(1.72,2.38,lz);
   const nearFloor=1-smooth(.22,.56,lz);
   const pleatCrease=clamp((ly-yCurtain)/.045,-1,1);
   ao=.77-.21*underEave-.12*nearFloor-.07*pleatCrease;
   if(abs(lx)<.15&&abs(lz-1.12)<.17)ao*=.87;
  }
  ao=clamp(ao,.36,.91);
  illumination[2*i]=Math.round(255*ao);
  illumination[2*i+1]=Math.round(92+132*ao);

  const t=4*i+3;
  switch(rgba[t]){
   case 22:rgba[t]=9;break;
   case 34:rgba[t]=26;break;
   case 35:rgba[t]=21;break;
   case 36:rgba[t]=8;break;
  }
  p[3*i]+=cx;p[3*i+1]+=cy;p[3*i+2]+=cz;
 }

 for(let i=0,j=1;i<index.length&&j<marks.length;i+=3){
  while(j<marks.length&&index[i]>=marks[j]){cut.push(i);j++}
 }
 while(cut.length<3)cut.push(index.length);

 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.BufferAttribute(p,3));
 geometry.setAttribute('original',new T.BufferAttribute(rgba,4,true));
 geometry.setAttribute('visibility',new T.BufferAttribute(illumination,2,true));
 geometry.setAttribute('compass',new T.BufferAttribute(uv,2));
 geometry.setAttribute('villageTier',new T.BufferAttribute(bandAttr,1));
 geometry.setIndex(new T.BufferAttribute(index,1));
 geometry.computeBoundingSphere();
 return {geometry,cut};
}

export function createMarketFold({group,U,world,air,shader}){
 const defines=U.fieldPlates?{VILLAGE_STEPS:1,ROAD_DRESS:1}:{VILLAGE_STEPS:1};
 const entries=[];
 for(const key of ['medai','town']){
  const [cx,cy]=centres[key],cz=key==='town'?15:8.8;
  foldPlots[key].forEach(([u,v],n)=>{
   // Tight conservative sphere before lazy build (replaced by exact geometry sphere on first build).
   const ball=new T.Sphere(new T.Vector3(cx+u,cy+v,cz+1.32),3.75);
   entries.push({key,n,ball,mesh:null,cut:null,uniforms:null,shadowPending:false});
  });
 }

 function ensureBuilt(entry){
  const {geometry,cut}=buildMarketFoldStall(world,entry.key,entry.n);
  const uniforms=Object.create(U);
  uniforms.villageRange={value:0};
  const material=shader(uniforms,air+villageVertex,villageFragment,defines);
  material.name='Closed market stall linen '+entry.key+' '+entry.n;
  const mesh=new T.Mesh(geometry,material);
  // Shadows follow the keeper, even when the camera faces the other way.
  mesh.userData.folded=true;
  mesh.name='Roadside / Fold '+entry.key+' '+entry.n;
  mesh.matrixAutoUpdate=false;
  mesh.frustumCulled=false;
  mesh.renderOrder=8;
  mesh.visible=false;
  group.add(mesh);
  entry.mesh=mesh;
  entry.cut=cut;
  entry.uniforms=uniforms;
  entry.shadowPending=true;
  entry.ball.copy(geometry.boundingSphere);
 }

 // Build each nearby cover once. While approaching the district prepare
 // the next stall outside its visible range, at most one extra per frame.
 function prepare(eye,closed){
  let dirty=false,next=null,nearest=226;
  if(!closed)return false;
  for(const entry of entries){
   const shut=closed(entry.key,entry.n);
   if(entry.mesh){
    if(entry.shadowPending||entry.mesh.userData.folded!==shut){
     entry.mesh.userData.folded=shut;entry.shadowPending=false;dirty=true;
    }
   }else if(shut){
    const d=entry.ball.center.distanceTo(eye)-entry.ball.radius;
    if(d<reaches[0]+6){ensureBuilt(entry);entry.shadowPending=false;dirty=true}
    else if(d<nearest){nearest=d;next=entry}
   }
  }
  if(next){ensureBuilt(next);next.shadowPending=false;dirty=true}
  return dirty;
 }
 function show(fr,q,h,eye,closed){
  const scale=q===0?.694:1;
  const ask=typeof closed==='function';
  for(const entry of entries){
   const isClosed=ask?!!closed(entry.key,entry.n):false;
   if(!isClosed){
    if(entry.mesh)entry.mesh.visible=false;
    continue;
   }
   const d=entry.ball.center.distanceTo(eye)-entry.ball.radius;
   const visible=(h<0||h>3.)&&d<reaches[0]*scale&&fr.intersectsSphere(entry.ball);
   if(!visible){
    if(entry.mesh)entry.mesh.visible=false;
    continue;
   }
   if(!entry.mesh)ensureBuilt(entry);
   const {mesh,cut,uniforms}=entry;
   mesh.visible=true;
   const tier=d<reaches[2]*scale?2:d<reaches[1]*scale?1:0;
   const t=min(1,max(0,(d/(scale*reaches[tier])-.63)/.37));
   mesh.geometry.setDrawRange(0,cut[tier]);
   uniforms.villageRange.value=2-tier+t*t*(3-2*t);
  }
 }

 function dispose(){
  for(const entry of entries){
   if(!entry.mesh)continue;
   group.remove(entry.mesh);
   entry.mesh.geometry.dispose();
   entry.mesh.material.dispose();
   entry.mesh=null;
  }
  entries.length=0;
 }

 return {show,prepare,dispose};
}
