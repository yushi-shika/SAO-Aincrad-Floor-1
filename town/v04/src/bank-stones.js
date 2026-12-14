// Grounded bank and shore stone renderer (drop-in stream for groves.js
// Margin 4 and Lichen-and-scree outcrops). Preserves exact fringe(4) geometry
// and placement while adding per-stone sloped terrain gradient, exact basin
// lake level, capillary wet shading, and a multiplicative footing shadow pass.
import * as T from '../../../work/node_modules/three/build/three.module.js';
import {N,M,R,CY} from './region.js';
import {bankStoneVertex,bankStoneFragment,bankFootVertex,bankFootFragment} from './bank-stones-light.js';

const {atan2,cos,floor,hypot,max,min,PI}=Math;
const tau=2*PI,angleStep=tau/N,sHalf=cos(angleStep*.5),ringUnits=M/R;
const STRIDE_BODY=12,STRIDE_FOOT=16,CACHE_LIMIT=8192;

// Exact basin water level from the polar survey's wet/padded vertices.
// Avoids dry-vertex (-96) linear interpolation artifacts near shorelines.
export function nearestLakeLevel(world,x,y){
 const levels=world.levels;
 if(!levels)return world.level?world.level(x,y):-96;
 let phi=atan2(x,CY-y);
 if(phi<0)phi+=tau;
 const i0=min(N-1,floor(phi/angleStep));
 const alpha=phi-i0*angleStep;
 const rr=min(M,hypot(x,y-CY)*ringUnits*cos(alpha-angleStep*.5)/sHalf);
 const j0=min(M-1,floor(rr));
 let best=-96;
 for(let dj=-1;dj<=2;dj++){
  const j=max(0,min(M-1,j0+dj));
  const row=j*N+1;
  for(let di=-1;di<=2;di++){
   const i=(i0+di+N)%N;
   const L=levels[row+i];
   if(L>-8&&L>best)best=L;
  }
 }
 return best;
}

// Compute local terrain slope, quadratic curvature, exact lake level and flags.
// Site codes: 0 west small lake, 1 west woods lake, 2 east lake, 3 inland.
// +4 bit marks groves.bin outcrops (already stamped in groveShadeMap).
export function sampleBankMeta(world,x,y,r,isOutcrop=false){
 const eps=max(.35,r*.75),z0=world.height(x,y);
 const zp=world.height(x+eps,y),zm=world.height(x-eps,y);
 const yp=world.height(x,y+eps),ym=world.height(x,y-eps);
 const pp=world.height(x+eps,y+eps),pm=world.height(x+eps,y-eps);
 const mp=world.height(x-eps,y+eps),mm=world.height(x-eps,y-eps);
 const gx=(zp-zm)/(2*eps),gy=(yp-ym)/(2*eps);
 const inv2=1/(eps*eps);
 const clampC=v=>Number.isFinite(v)?max(-.45,min(.45,v)):0;
 const cxx=clampC((zp+zm-2*z0)*inv2);
 const cyy=clampC((yp+ym-2*z0)*inv2);
 const cxy=clampC((pp-pm-mp+mm)*(.25*inv2));
 // Measure residual positive bump error at diagonals so lift clears any fold.
 let bump=0;
 for(const [dx,dy,zz] of [[eps,eps,pp],[eps,-eps,pm],[-eps,eps,mp],[-eps,-eps,mm]]){
  const fit=z0+gx*dx+gy*dy+.5*(cxx*dx*dx+cyy*dy*dy)+cxy*dx*dy;
  if(zz-fit>bump)bump=zz-fit;
 }
 const L=nearestLakeLevel(world,x,y);
 const site=L>-8?(x>0?2:y>900?1:0):3;
 return [
  Number.isFinite(gx)?gx:0,
  Number.isFinite(gy)?gy:0,
  L>-8?L:-96,
  site+(isOutcrop?4:0),
  cxx,cyy,cxy,min(.016,max(0,bump))
 ];
}

// 5x5 subdivided unit plane [-1, 1]^2 for smooth terrain/waterline draping.
export function footGeometry(segs=4){
 const g=new T.InstancedBufferGeometry();
 const verts=[],idx=[],n=segs+1;
 for(let j=0;j<n;j++){
  const v=2*j/segs-1;
  for(let i=0;i<n;i++)verts.push(2*i/segs-1,v,0);
 }
 for(let j=0;j<segs;j++){
  for(let i=0;i<segs;i++){
   const a=j*n+i,b=a+1,c=a+n,d=c+1;
   idx.push(a,b,d,a,d,c);
  }
 }
 g.setAttribute('position',new T.Float32BufferAttribute(verts,3));
 g.setIndex(idx);
 return g;
}

function makeStream(group,baseGeo,material,maxCount,label,renderOrder,withCurve=false){
 const stride=withCurve?STRIDE_FOOT:STRIDE_BODY;
 const geo=new T.InstancedBufferGeometry();
 for(const [k,attr] of Object.entries(baseGeo.attributes))geo.setAttribute(k,attr);
 if(baseGeo.index)geo.setIndex(baseGeo.index);
 const buf=new T.InstancedInterleavedBuffer(new Float32Array(maxCount*stride),stride).setUsage(T.DynamicDrawUsage);
 geo.setAttribute('anchor',new T.InterleavedBufferAttribute(buf,4,0));
 geo.setAttribute('scales',new T.InterleavedBufferAttribute(buf,4,4));
 geo.setAttribute('bankMeta',new T.InterleavedBufferAttribute(buf,4,8));
 if(withCurve)geo.setAttribute('bankCurve',new T.InterleavedBufferAttribute(buf,4,12));
 const mesh=new T.Mesh(geo,material);
 mesh.name=label;
 mesh.frustumCulled=false;
 mesh.matrixAutoUpdate=false;
 mesh.visible=false;
 mesh.renderOrder=renderOrder;
 group.add(mesh);
 const array=buf.array;
 let offset=0;
 return {
  mesh,geo,buf,
  add(x,y,z,angle,h,r,color,opacity,meta){
   if(offset>=array.length)return false;
   array[offset++]=x;array[offset++]=y;array[offset++]=z;array[offset++]=angle;
   array[offset++]=h;array[offset++]=r;array[offset++]=color;array[offset++]=opacity;
   array[offset++]=meta[0];array[offset++]=meta[1];array[offset++]=meta[2];array[offset++]=meta[3];
   if(withCurve){
    array[offset++]=meta[4];array[offset++]=meta[5];array[offset++]=meta[6];array[offset++]=meta[7];
   }
   return true;
  },
  flush(){
   geo.instanceCount=offset/stride;
   mesh.visible=offset!==0;
   if(offset){
    buf.clearUpdateRanges();buf.addUpdateRange(0,offset);buf.needsUpdate=true;
   }
   offset=0;
  },
  dispose(){
   group.remove(mesh);geo.dispose();
  }
 };
}

export function createBankStones({group,U,world,air,shader,canopyShadow,geometry,phone=false}){
 const defs=phone?{POCKET:1}:{};
 const stoneU=U.sceneTime?U:{...U,sceneTime:U.groveClock||{value:0}};
 const stoneMat=shader(stoneU,air+canopyShadow+bankStoneVertex,air.split('vec4 projectWorld')[0]+bankStoneFragment,defs);
 stoneMat.name='Bank and shore stones';
 stoneMat.alphaToCoverage=true;
 stoneMat.forceSinglePass=true;

 const footMat=shader(U,air+bankFootVertex,air.split('vec4 projectWorld')[0]+canopyShadow+bankFootFragment,defs);
 footMat.name='Bank stone footing shadow';
 Object.assign(footMat,{
  transparent:true,
  depthWrite:false,
  depthTest:true,
  polygonOffset:true,
  polygonOffsetFactor:-1,
  polygonOffsetUnits:-1,
  blending:T.CustomBlending,
  blendSrc:T.ZeroFactor,
  blendDst:T.SrcColorFactor,
  blendSrcAlpha:T.ZeroFactor,
  blendDstAlpha:T.OneFactor,
  forceSinglePass:true
 });

 const padGeo=footGeometry(4);
 const marginBody=makeStream(group,geometry,stoneMat,1650,'Greenwood Margin 4',9.29,false);
 const marginFoot=makeStream(group,padGeo,footMat,1650,'Bank stone footing',10.5,true);
 const outcropBody=makeStream(group,geometry,stoneMat,1450,'Greenwood Lichen and scree',9,false);
 const outcropFoot=makeStream(group,padGeo,footMat,1450,'Outcrop stone footing',10.5,true);

 const cache=new Map();
 function lookup(x,y,r,isOutcrop){
  const iy=((y*64)|0)+524288;
  const key=(((x*64)|0)*2097152+iy)*2+(isOutcrop?1:0);
  let meta=cache.get(key);
  if(!meta){
   if(cache.size>=CACHE_LIMIT)cache.clear();
   meta=sampleBankMeta(world,x,y,r,isOutcrop);
   cache.set(key,meta);
  }
  return meta;
 }

 function wrap(body,foot,isOutcrop){
  return {
   add(x,y,z,angle,h,r,color,opacity=1){
    const meta=lookup(x,y,r,isOutcrop);
    if(!body.add(x,y,z,angle,h,r,color,opacity,meta))return false;
    // Skip footing decals for fully submerged stones (clipped below water plane).
    const L=meta[2];
    const hAbove=L>-8&&z<L?z+h-L:h;
    if(hAbove>.008&&opacity>.004&&r>.008){
     foot.add(x,y,z,angle,h,r,color,opacity,meta);
    }
    return true;
   },
   flush(){
    body.flush();
    foot.flush();
   }
  };
 }

 const margin=wrap(marginBody,marginFoot,false);
 const outcrop=wrap(outcropBody,outcropFoot,true);

 function sync(transparent){
  stoneMat.transparent=!!transparent;
 }

 function dispose(){
  marginBody.dispose();marginFoot.dispose();
  outcropBody.dispose();outcropFoot.dispose();
  padGeo.dispose();stoneMat.dispose();footMat.dispose();
  cache.clear();
 }

 return {
  margin,outcrop,sync,dispose,
  materials:{stone:stoneMat,foot:footMat},
  meshes:{marginBody:marginBody.mesh,marginFoot:marginFoot.mesh,outcropBody:outcropBody.mesh,outcropFoot:outcropFoot.mesh},
  cache
 };
}
