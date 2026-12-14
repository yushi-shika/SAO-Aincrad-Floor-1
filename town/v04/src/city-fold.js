// Closing cloth and its fittings
// for the 12 market stalls of the First Town (Clock Tower Square, r = 56.66 m).
//
// Reuse HARD lighting, reflections and materials. locTime.w = -.25 tags
// the two linen surfaces for a local loom border without another sampler.
//
//   const fold = createCityFold(detail);            // detail = {group, U, world, air, shader}
//   fold.show(fr, q, h, eye, closed);               // closed('city', n) => boolean (n = 0..11)
//   fold.dispose();
import * as T from '../../../work/node_modules/three/build/three.module.js';
import {vertex} from './deform.js';
import {fragment} from './materials.js';
import {clothShape,pack,settle,stock} from './city-fold-kit.js';
import {buildCloth,buildTrimmings} from './city-fold-drape.js';
import {stalls} from './city-fold-sites.js';

export {stalls};

const built=fn=>{const k=clothShape();fn(k);return pack(k.finish())};

// Build the deduplicated variant parts (8 variants x 2 tiers = 16 shapeTable rows).
// Same-layout stall pairs (POMONA, FONTANA, FLORA, VERDE) share buffers; each pottery
// stall keeps its own vase-fitted counter drape.
export function parts(list=stalls){
 const byVariant=new Map();
 for(const s of list){
  let entry=byVariant.get(s.variant);
  if(!entry){
   entry={
    variant:s.variant,
    stalls:[],
    cloth:built(k=>buildCloth(k,s)),
    trimmings:built(k=>buildTrimmings(k,s))
   };
   byVariant.set(s.variant,entry);
  }
  entry.stalls.push(s);
 }
 return [...byVariant.values()];
}

function geometry(part,maxInstances){
 const g=new T.InstancedBufferGeometry();
 const words=new T.InterleavedBuffer(part.words,8);
 g.setAttribute('pointKey',new T.InterleavedBufferAttribute(words,4,0));
 g.setAttribute('uvOct',new T.InterleavedBufferAttribute(words,4,4,true));
 g.setIndex(new T.BufferAttribute(part.index,1));
 const rows=new T.InstancedInterleavedBuffer(new Float32Array(maxInstances*16),16).setUsage(T.DynamicDrawUsage);
 ['locTime','turn','scalePhase','tintKey'].forEach((name,j)=>{
  g.setAttribute(name,new T.InterleavedBufferAttribute(rows,4,4*j));
 });
 g.instanceCount=0;
 g.boundingSphere=new T.Sphere(new T.Vector3(),600);
 return {g,rows};
}

// One opaque, depth-only copy of the actual pleated linen (sub-texel 7 mm twine ropes
// are skipped to save ~20k shadow tris per cascade without altering the sun silhouette).
// The same per-slot mask is used as for stock and oil lamps. It is independent
// of the eye frustum, so low sun through a side aisle still works.
function curtainShadow(variants,U){
 const pos=[],slot=[],faces=[],twine=stock.twine.id;
 for(const v of variants){
  const {base,span,words,index,points}=v.cloth;
  const keep=[],remap=new Int32Array(points).fill(-1);
  let kept=0;
  for(let t=0;t<index.length;t+=3){
   const a=index[t],b=index[t+1],c=index[t+2];
   if((words[8*a+3]&511)===twine)continue;
   for(const j of [a,b,c])if(remap[j]<0)remap[j]=kept++;
   keep.push(remap[a],remap[b],remap[c]);
  }
  const src=new Int32Array(kept);
  for(let i=0;i<points;i++)if(remap[i]>=0)src[remap[i]]=i;
  for(const s of v.stalls){
   const first=slot.length;
   for(let k=0;k<kept;k++){
    const i=src[k];
    const x=base[0]+span[0]*words[8*i]/65535;
    const y=base[1]+span[1]*words[8*i+1]/65535;
    const z=base[2]+span[2]*words[8*i+2]/65535;
    pos.push(...settle(s.pose,x,y,z));
    slot.push(s.n);
   }
   for(const j of keep)faces.push(first+j);
  }
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 g.setAttribute('stall',new T.Uint8BufferAttribute(slot,1));
 g.setIndex(faces);g.computeBoundingSphere();
 const mesh=new T.Mesh(g,new T.ShaderMaterial({
  side:T.DoubleSide,colorWrite:false,uniforms:{cityShut:U.cityShut},
  vertexShader:`attribute float stall;
  uniform highp int cityShut;
  void main(){
   gl_Position=(cityShut&(1<<int(stall)))!=0?projectionMatrix*viewMatrix*vec4(position,1.):vec4(2.,2.,2.,1.);
  }`,fragmentShader:'void main(){gl_FragColor=vec4(1.);}'
 }));
 mesh.layers.set(2);mesh.name='City fold / sun';mesh.visible=false;
 mesh.matrixAutoUpdate=false;
 return mesh;
}

export function createCityFold(detail){
 const {group,U}=detail;
 const phone=!!globalThis.matchMedia?.('(pointer:coarse)').matches;
 const variants=parts(stalls),caster=curtainShadow(variants,U);

 // Build 2 disjoint tiers per variant:
 //   Tier 0 (cloth):     full draped covers, pleated curtains, rods & cinch ropes (fade 135..175m / mobile 105..135m)
 //   Tier 1 (trimmings): brass rings, iron straps, eyelets, knots & post lashings (fade 44..62m / mobile 28..40m)
 const drawn=[];
 for(const v of variants){
  const items=v.stalls.map(s=>{
   const c=settle(s.pose,s.sideTable?-.45:0,-.25,1.45);
   const centre=new T.Vector3(c[0],c[1],c[2]);
   const sphere=new T.Sphere(centre,s.sideTable?3.35:2.95);
   return {n:s.n,pose:s.pose,centre,sphere};
  });
  drawn.push(
   {variant:v.variant,kind:'cloth',part:v.cloth,items,near:[105,135],far:[135,175],mirror:true},
   {variant:v.variant,kind:'trimmings',part:v.trimmings,items,near:[28,44],far:[40,62],mirror:false}
  );
 }

 const table=new T.DataTexture(
  new Float32Array(drawn.flatMap(t=>t.part.row)),
  3,drawn.length,T.RGBAFormat,T.FloatType
 );
 table.needsUpdate=true;

 // Share every town uniform (including ones added later like counterShade).
 const uniforms=Object.assign(Object.create(U),{shapeTable:{value:table}});
 const material=new T.ShaderMaterial({
  vertexShader:vertex,
  fragmentShader:fragment,
  uniforms,
  defines:{HARD:1},
  side:T.DoubleSide,
  forceSinglePass:true
 });
 material.name='City stall fold';

 const tiers=drawn.map((t,row)=>{
  const {g,rows}=geometry(t.part,t.items.length);
  const mesh=new T.Mesh(g,material);
  mesh.name=`City fold / ${t.variant} / ${t.kind}`;
  mesh.frustumCulled=false;
  mesh.matrixAutoUpdate=false;
  mesh.visible=false;
  group.add(mesh);
  return {...t,row,g,rows,mesh,sent:''};
 });

 let anyVisible=false;

 function show(fr,q,h,eye,closed){
  // Fast daytime exit: when no stall is closed, 0 draw calls and ~1 us CPU.
  let closedMask=0;
  if(typeof closed==='function'){
   for(let n=0;n<12;n++){
    if(closed('city',n))closedMask|=1<<n;
   }
  }
  if(closedMask===0){
   if(anyVisible){
    for(const t of tiers){t.mesh.visible=false;t.g.instanceCount=0}
    anyVisible=false;
   }
   return;
  }

  const small=phone||q===0?0:1;
  const reflected=h>=0;
  let visibleNow=false;

  for(const t of tiers){
   if(reflected&&!t.mirror){
    t.mesh.visible=false;t.g.instanceCount=0;
    continue;
   }
   const a=t.rows.array;
   const start=t.near[small],end=t.far[small];
   let count=0,key='';
   for(const item of t.items){
    if(!(closedMask&(1<<item.n)))continue;
    if(fr&&!fr.intersectsSphere(item.sphere))continue;
    const d=eye.distanceTo(item.centre);
    if(d>=end)continue;
    const shown=d<=start?1:(end-d)/(end-start);
    const code=shown>=1?0:.51+.48*Math.max(.02,shown);
    const o=16*count++;
    a.set(item.pose.slice(0,3),o);a[o+3]=-.25;
    a.set(item.pose.slice(3,7),o+4);
    a.set(item.pose.slice(7,10),o+8);a[o+11]=0;
    a[o+12]=1;a[o+13]=1;a[o+14]=1;a[o+15]=t.row+code;
    key+=item.n+':'+code.toFixed(3)+';';
   }
   t.mesh.visible=count>0;
   t.g.instanceCount=count;
   if(count>0){
    visibleNow=true;
    if(key!==t.sent){
     t.sent=key;
     t.rows.clearUpdateRanges();
     t.rows.addUpdateRange(0,16*count);
     t.rows.needsUpdate=true;
    }
   }
  }
  anyVisible=visibleNow;
 }

 function dispose(){
  for(const t of tiers){group.remove(t.mesh);t.g.dispose()}
  caster.removeFromParent();caster.geometry.dispose();caster.material.dispose();
  material.dispose();
  table.dispose();
 }

 return {show,dispose,caster};
}
