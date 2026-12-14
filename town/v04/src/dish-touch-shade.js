// Analytical per-pixel contact-shadow shader for the 60 market fruit dishes.
// Multiplies the existing villages.bin wooden dish floor (CustomBlending:
// ZeroFactor / SrcColorFactor, depthTest: true, depthWrite: false, renderOrder: 9)
// so fruit and basket rims naturally clip the shadow via depth test while the
// exposed wood planks receive crisp per-fruit contact seams, inter-fruit ambient
// pooling, subtle fruit-pigment bounce tint, and live directional sun shadows.
// Zero extra texture samplers, zero dynamic array indexing, 100% WebGL2 safe.
import {sorts,mould,frame} from './market-orchard-forms.js';
import {heaps} from './market-orchard-heaps.js';
import {fineness} from './market-orchard.js';

const {min,max,hypot}=Math;

// Warm wood-shadow absorption multipliers per fruit sort (slightly less absorption
// in the fruit's bounce hue, richer walnut-umber in the core).
const SORT_TINT=[
 [.91,1.03,1.09], // apple: warm russet-umber bounce
 [.92,.99,1.09],  // orange: warm amber-umber bounce
 [1.01,.95,1.07], // pear: soft olive-umber bounce
 [.92,1.04,1.05], // pomegranate: deep plum-umber bounce
 [.94,.98,1.08]   // quince: warm ochre-umber bounce
];

const num=x=>(+x.toFixed(4)).toString().replace(/^0\./,'.').replace(/^-0\./,'-.');

// Precompute exact per-sort resting footprints and 3D spheres in unrotated heap coords.
export function compileSortTables(){
 const formGrade=fineness[3];
 return sorts.map((sort,idx)=>{
  const form=mould(idx,formGrade[0],formGrade[1]);
  const items=heaps[idx].fruit.map(([u,v,h,size,bearing,lean,roll])=>{
   const cx=u*1e-4,cy=v*1e-4,cz=h*1e-4,R=sort.radius*size*.001;
   const perched=cz>1.5*sort.radius;
   const rf=R*(idx===2?.94:.96);
   if(perched){
    return {x:cx,y:cy,z:cz,r:R*.94,perched:true};
   }
   const M=frame(bearing*.001,lean*.001,roll*.001);
   let minZ=9;
   const pts=[];
   for(let o=0;o<form.point.length;o+=3){
    const a=form.point[o],b=form.point[o+1],c=form.point[o+2];
    const px=cx+R*(a*M[0]+b*M[3]+c*M[6]);
    const py=cy+R*(a*M[1]+b*M[4]+c*M[7]);
    const pz=cz+R*(a*M[2]+b*M[5]+c*M[8]);
    if(pz<minZ)minZ=pz;
    pts.push(px,py,pz);
   }
   let fx=0,fy=0,fn=0;
   for(let o=0;o<pts.length;o+=3){
    if(pts[o+2]-minZ<.012){fx+=pts[o];fy+=pts[o+1];fn++}
   }
   const footX=fn?fx/fn:cx,footY=fn?fy/fn:cy;
   const bx=footX*.65+cx*.35,by=footY*.65+cy*.35;
   const lowGap=max(0,minZ);
   // Anchor the contact sphere height closely to its resting belly so even
   // side-lying fruits with curved chords form a grounded contact seam.
   const bz=min(cz,rf+max(.0004,lowGap*.35));
   return {x:bx,y:by,z:bz,r:rf,perched:false};
  });
  const moundR=heaps[idx].mound[0][1]*1e-4;
  return {sort:sort.name,moundR,tint:SORT_TINT[idx],items};
 });
}

export const dishTouchTables=compileSortTables();

function emitSortBranches(tables){
 return tables.map((t,idx)=>{
  const head=idx===0?'if(vSort<.5){':idx<tables.length-1?`}else if(vSort<${idx}.5){`:'}else{';
  const calls=t.items.map(f=>
   `acc(vec4(${num(f.x)},${num(f.y)},${num(f.z)},${num(f.r)}),vDish,L,dayKey,core,ao,castSun);`
  ).join('\n  ');
  const tail=`moundR=${num(t.moundR)};tint=vec3(${t.tint.map(num).join(',')});`;
  return `${head}\n  ${calls}\n  ${tail}`;
 }).join('\n ')+'\n }';
}

export const dishTouchVertex=`
attribute vec2 dishLocal;
attribute vec2 trayLocal;
attribute vec4 dishMeta;
uniform vec3 sun;
varying vec2 vDish;
varying vec2 vTray;
varying float vDist;
flat varying float vSort;
flat varying vec3 vLocalSun;
void main(){
 vDish=dishLocal;
 vTray=trayLocal;
 vSort=dishMeta.x;
 float c=dishMeta.y,s=dishMeta.z;
 vLocalSun=vec3(c*sun.x-s*sun.y,s*sun.x+c*sun.y,sun.z);
 vDist=length(eyePoint()-position);
 gl_Position=projectWorld(position);
}
`;

export const dishTouchFragment=`
uniform vec3 solar;
uniform highp float twilight;
uniform float dishScale;
varying vec2 vDish;
varying vec2 vTray;
varying float vDist;
flat varying float vSort;
flat varying vec3 vLocalSun;

void acc(vec4 f,vec2 p,vec3 L,float dayKey,inout float core,inout float ao,inout float castSun){
 vec3 d=vec3(f.xy-p,f.z);
 float d2=dot(d,d),r=f.w,rr=r*r;
 float dist=sqrt(max(d2,1.e-7));
 // 1. Tight Euclidean contact crease directly beneath resting fruit skin.
 float gap=max(0.,dist-r);
 if(f.z<1.45*r){
  core+=exp(-gap/.0105)*(1.-smoothstep(.042,.092,gap));
 }
 // 2. Cosine-weighted solid angle on the horizontal wood floor (+Z normal).
 float denom=max(d2,rr);
 ao+=(rr/denom)*(f.z/sqrt(denom));
 // 3. Live soft directional shadow along localSun onto the wood planks.
 if(dayKey>.002){
  float t=dot(d,L);
  if(t>0.){
   float perp=sqrt(max(0.,d2-t*t));
   float penumbra=.014+.16*t;
   float sh=(1.-smoothstep(r*.62,r*1.02+penumbra,perp))*smoothstep(0.,.038,t);
   castSun=max(castSun,sh);
  }
 }
}

void main(){
 // Exact octagonal containment aligned with market-basketry.js (vertices at k*PI/4,
 // side normals at (k+0.5)*PI/4), strictly inside inner rim apothem (0.284 m).
 vec2 b=vec2(.92387953*vTray.x+.38268343*vTray.y,-.38268343*vTray.x+.92387953*vTray.y);
 vec2 a=abs(b);
 float octR=max(max(a.x,a.y),(a.x+a.y)*.70710678);
 float edgeFade=1.-smoothstep(.242,.278,octR);
 if(edgeFade<=.001){gl_FragColor=vec4(1.);return;}

 // Match market-loft.js band 2 fade (15.75..25 m * dishScale) into mound shadow,
 // then smoothly fade out before 42 m * dishScale.
 float sc=max(.5,dishScale);
 float farFade=1.-smoothstep(24.*sc,42.*sc,vDist);
 if(farFade<=.001){gl_FragColor=vec4(1.);return;}
 float nearMix=1.-smoothstep(15.75*sc,25.*sc,vDist);

 vec3 L=normalize(vLocalSun+vec3(0.,0.,1.e-6));
 float dayKey=smoothstep(.06,.35,solar.g)*smoothstep(.08,.24,L.z)*(1.-.65*twilight);

 float core=0.,ao=0.,castSun=0.,moundR=.13;
 vec3 tint=vec3(.94,.99,1.08);
 ${emitSortBranches(dishTouchTables)}

 // Near per-fruit shadow vs mid-range mound shadow (seamless LOD handoff).
 float contact=1.-exp(-1.55*core);
 float ambient=1.-1./(1.+ao*(.72+.52*ao));
 float nearShadow=1.-(1.-.78*contact)*(1.-.56*ambient)*(1.-.26*dayKey*castSun);

 float rDish=length(vDish);
 float mGap=max(0.,rDish-moundR);
 float moundShadow=.58*exp(-mGap/.038)*(1.-smoothstep(.06,.14,mGap));

 float shadow=mix(moundShadow,nearShadow,nearMix);
 // Keep grounded contact under warm lantern light at night, slightly softer.
 shadow*=(1.-.32*twilight)*edgeFade*farFade;

 vec3 mul=clamp(1.-shadow*tint,.14,1.);
 gl_FragColor=vec4(mul,1.);
}
`;
