// The triangle classifier below is only used by the offline survey.
// The game receives exact ranges from the recipe, including paged meshes.
import {tradeIndex} from './market-stock.js';
import {collectLampBands,installLampBands} from './building-surface-lamps.js';
import {marketFoldLayout,toSlotLocal} from './plains-fold-sites.js';

const {min,max,abs}=Math;
const maskCache=new WeakMap();

// Classify a single triangle (p0, p1, p2) in market-site-local coordinates with
// material ID `mat` (rgba[4*i+3]) into:
//   -1 : permanent architecture (always drawn)
//    0 : stall 0 (ruby / Orin) stowable wares & lantern amber glass
//    1 : stall 1 (jade / Alba) stowable wares & lantern amber glass
//    2 : stall 2 (ochre / Sera) stowable wares & lantern amber glass
//    3 : exchange colonnade stowable wares & outer 2 lantern amber glass
function classifyTriangle(layout,p,i0,i1,i2,mat){
 const x0=p[3*i0],y0=p[3*i0+1],z0=p[3*i0+2];
 const x1=p[3*i1],y1=p[3*i1+1],z1=p[3*i1+2];
 const x2=p[3*i2],y2=p[3*i2+1],z2=p[3*i2+2];
 const cx=(x0+x1+x2)/3,cy=(y0+y1+y2)/3;

 for(let s=0;s<3;s++){
  const slot=layout[s],f=slot.frame,hw=slot.w*.5;
  // Fast coarse XY rejection in market-local coords before frame transform
  const rdx=cx-f.ox,rdy=cy-f.oy;
  if(rdx*rdx+rdy*rdy>(hw+2.0)*(hw+2.0))continue;

  const a=toSlotLocal(f,x0,y0,z0);
  const b=toSlotLocal(f,x1,y1,z1);
  const c=toSlotLocal(f,x2,y2,z2);
  const uMin=min(a[0],b[0],c[0]),uMax=max(a[0],b[0],c[0]);
  const vMin=min(a[1],b[1],c[1]),vMax=max(a[1],b[1],c[1]);
  const zMin=min(a[2],b[2],c[2]),zMax=max(a[2],b[2],c[2]);
  const um=(a[0]+b[0]+c[0])/3,vm=(a[1]+b[1]+c[1])/3,zm=(a[2]+b[2]+c[2])/3;
  const uSpan=uMax-uMin;

  // 1) Countertop produce crates, bread, fruit & bedding (stallGoods across LOD 0/1/2).
  //    Strictly above oak tabletop (z=0.975); excludes the 2 oak side-leg top caps at z=1.011.
  if(uMin>-hw+.04&&uMax<hw-.04&&vMin>-1.04&&vMax<-.19&&zMin>=.972&&zMax<=1.85&&uSpan<1.25){
   const isLegTop=mat===1&&abs(zMin-1.011)<.0025&&abs(zMax-1.011)<.0025&&abs(abs(um)-(hw-.18))<.085;
   const isTableTop=mat===1&&abs(zMin-.975)<.002&&abs(zMax-.975)<.002;
   if(!isLegTop&&!isTableTop)return s;
  }

  // 2) Hanging garlic & chili braids (2 strings at u = -w*0.379 + j*0.263, v = -1.145).
  //    Strictly separates from canopy valance (v <= -1.195, uSpan >= 0.35, or gold diamond mat=21).
  if(zMin>=1.62&&zMax<=2.635&&vMin>-1.33&&vMax<-.96&&uSpan<.24&&mat!==21&&mat!==14){
   const u0=-slot.w*.379,u1=u0+.263;
   if(min(abs(um-u0),abs(um-u1))<.175){
    // Exclude canopy valance triangles (linen/dye hanging strictly on the outer canopy apron)
    const isCanopyApron=mat===9&&vMax<=-1.191&&zMin>=2.35;
    if(!isCanopyApron)return s;
   }
  }

  // 3) Rear shelf fragile ceramic jugs (storehouseJug at (i+goods)%2 === 0).
  //    Heavy wooden casks at (i+goods)%2 === 1 remain permanently in place.
  if(vMin>.72&&vMax<1.38&&zMin>=1.288&&zMax<=1.86&&uSpan<.52){
   const n=slot.crates;
   for(let i=0;i<n;i++){
    if((i+slot.goods)%2!==0)continue;
    const ux=(i-(n-1)*.5)*.612;
    if(abs(um-ux)<.272)return s;
   }
  }

  // 4) Stall hanging lantern glowing amber glass (mat=7 only; iron/brass cage stays!).
  if(mat===7&&abs(um-slot.w*.372)<.28&&abs(vm+.898)<.28&&zm>2.0&&zm<2.75){
   return s;
  }
 }

 // Slot 3: Exchange colonnade (west scales, east produce, upper shelf sacks, outer 2 lantern glass)
 {
  const ex=layout[3],f=ex.frame;
  const rdx=cx-f.ox,rdy=cy-f.oy;
  if(rdx*rdx+rdy*rdy<6.5*6.5){
   const a=toSlotLocal(f,x0,y0,z0);
   const b=toSlotLocal(f,x1,y1,z1);
   const c=toSlotLocal(f,x2,y2,z2);
   const zMin=min(a[2],b[2],c[2]),zMax=max(a[2],b[2],c[2]);
   const um=(a[0]+b[0]+c[0])/3,vm=(a[1]+b[1]+c[1])/3,zm=(a[2]+b[2]+c[2])/3;
   const uSpan=max(a[0],b[0],c[0])-min(a[0],b[0],c[0]);

   // Outer 2 colonnade lanterns glowing amber glass (u = ±2.35, v = -2.732).
   // Central lantern at u = 0 stays lit as the crossroads watch-light.
   if(mat===7&&(abs(um+2.35)<.36||abs(um-2.35)<.36)&&abs(vm+2.732)<.36&&zm>3.5&&zm<4.55){
    return 3;
   }

   // Inside west (s=-1) and east (s=+1) bays: bay origin at (s*1.992, 0.247, 0).
   const by=vm-.247;
   const byMin=min(a[1],b[1],c[1])-.247,byMax=max(a[1],b[1],c[1])-.247;
   if(byMin>-1.02&&byMax<-.12&&zMin>=1.018&&zMax<=2.48){
    // West bay (s = -1): large brass balance scales (mat 1 oak base, 8 brass, 18 iron)
    const bxW=um+1.992;
    if(abs(bxW)<.74&&byMin>-.92&&byMax<-.40){
     if(mat===8||mat===18)return 3;
     if(mat===1&&zMax<=1.14&&uSpan<.60)return 3;
    }
    // East bay (s = +1): 3 produce crates (strictly between countertop 1.022 and shelf 1.73)
    const bxE=um-1.992;
    if(abs(bxE)<1.38&&byMin>-.96&&byMax<-.18&&zMin>=1.020&&zMax<=1.68&&uSpan<1.05){
     const isCounterTop=mat===1&&abs(zMin-1.022)<.002&&abs(zMax-1.022)<.002;
     if(!isCounterTop)return 3;
    }
    // Both bays upper shelf sacks (mat 9 linen, 22 rope; cedar shelf is 24, walnut back is 14)
    if((mat===9||mat===22)&&zMin>=1.775&&zMax<=2.45&&(abs(bxW)<1.38||abs(bxE)<1.38)&&byMin>-.68&&byMax<-.16){
     return 3;
    }
   }
  }
 }
 return -1;
}

// Classify which slot (0..3 or -1 permanent) owns each facadeLamp entry [x, y, z, power].
function classifyLamps(layout,lamps){
 if(!lamps?.length)return [];
 const out=[];
 for(let i=0;i<lamps.length;i+=4){
  const lx=lamps[i],ly=lamps[i+1],lz=lamps[i+2],power=lamps[i+3];
  let slot=-1;
  for(let s=0;s<3;s++){
   const st=layout[s],f=st.frame;
   const [u,v,h]=toSlotLocal(f,lx,ly,lz);
   if(abs(u-st.w*.372)<.35&&abs(v+.898)<.35&&h>1.9&&h<2.85){slot=s;break}
  }
  if(slot<0){
   const ex=layout[3],f=ex.frame;
   const [u,v,h]=toSlotLocal(f,lx,ly,lz);
   // Extinguish outer 2 lanterns (u ≈ ±2.35); keep center lantern (u ≈ 0) lit.
   if((abs(u+2.35)<.45||abs(u-2.35)<.45)&&abs(v+2.732)<.45&&h>3.4&&h<4.6)slot=3;
  }
  out.push({slot,lx,ly,lz,power});
 }
 return out;
}

// Pure CPU classifier for unit testing and geometry audits.
export function classifyMarketPart(part,world){
 const layout=marketFoldLayout(world);
 const p=part.positions,rgba=part.rgba,idx=part.index;
 const triCount=idx.length/3;
 const buckets=new Int8Array(triCount);
 const counts={permanent:0,slots:[0,0,0,0]};
 for(let t=0;t<triCount;t++){
  const i0=idx[3*t],i1=idx[3*t+1],i2=idx[3*t+2];
  const mat=rgba[4*i0+3];
  const b=classifyTriangle(layout,p,i0,i1,i2,mat);
  buckets[t]=b;
  if(b<0)counts.permanent++;else counts.slots[b]++;
 }
 return {buckets,counts};
}

// One stable index attribute is shared by the sun, top and colour
// passes. Ranges mark exactly the produce, scale, jug, braid or light.
// For lanterns keep the bronze frame around the cold glass.
export function prepareMarketFoldMask(geo,world){
 const cached=maskCache.get(geo);
 if(cached)return cached;
 const stock=geo.userData.motions?.filter(m=>m.kind==='stock');
 if(!stock?.length)return null;
 const positions=geo.attributes.position.array;
 const indices=geo.index.array,paint=geo.attributes.finish.array;
 const runs=[],counts=[0,0,0,0];
 function add(a,b,slot){
  if(b>a){
   runs.push([a,b,1<<slot]);
   counts[slot]+=(b-a)/3;
  }
 }
 for(const {slot,start,end,glass} of stock){
  if(!glass){add(start,end,slot);continue}
  let a=-1;
  for(let i=start;i<end;i+=3){
   if(paint[4*indices[i]+3]===7){if(a<0)a=i}
   else if(a>=0){add(a,i,slot);a=-1}
  }
  if(a>=0)add(a,end,slot);
 }
 const cut=[indices.length],switches=tradeIndex(geo,cut,runs);
 const lamps=collectLampBands(positions);
 const entries=classifyLamps(marketFoldLayout(world),lamps);
 const rec={counts,apply(mask){
  if(!switches.update(mask))return false;
  geo.setDrawRange(0,cut[0]);
  if(lamps){
   if(!mask)installLampBands(positions,lamps);
   else{
    const active=[];
    for(const e of entries)if(e.slot<0||!(mask&(1<<e.slot)))active.push(e.lx,e.ly,e.lz,e.power);
    installLampBands(positions,active);
   }
  }
  return true;
 }};
 maskCache.set(geo,rec);
 return rec;
}

export function applyMarketFoldMask(geo,closedMask,world){
 const mask=closedMask&15;
 if(!mask&&!maskCache.has(geo))return false;
 return prepareMarketFoldMask(geo,world)?.apply(mask)??false;
}

