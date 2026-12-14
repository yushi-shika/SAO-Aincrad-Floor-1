// Sculpted staddle-stone masonry, ground bedding, heavy timber subframe and
// iron hardware shared by the harvest granary, twin round silos and windmill
// flour shed. Built exclusively from craft.js primitives so geometry, shadows
// and LOD transitions stay inside the site's single draw batch.
const {PI,sin,cos,min,max,abs,floor}=Math;
const TAU=PI*2,sides=[-1,1];

// Warm weathered fieldstone, dressed limestone caps and seasoned oak/walnut
// tuned to harmonise with the plains timber and town wall stonework.
export const STONE_BED=[['basalt','#585046'],['basalt','#61584d'],['basalt','#534b42']];
export const STONE_SHAFT=[['basalt','#7c7265'],['basalt','#867b6c'],['basalt','#736a5e'],['basalt','#807567']];
export const STONE_NECK=['basalt','#686055'];
export const STONE_CAP=[['limestone','#bcae96'],['limestone','#b4a58c'],['sandstone','#b29a7c']];
export const STONE_LIP=['limestone','#a5967e'];
export const STONE_CHOCK=[['basalt','#6c6357'],['basalt','#5c5449'],['sandstone','#8a7660'],['basalt','#645c51']];
export const TIMBER_SILL=['oak','#6f472e'];
export const TIMBER_DARK=['walnut','#513323'];
export const TIMBER_JOIST=['oak','#7e5337'];
export const TIMBER_BOLSTER=['walnut','#4b2f20'];
export const IRON_STRAP=['iron','#433d39'];

export function hash01(x,y,salt=0){
 const t=sin(x*12.9898+y*78.233+salt*37.719)*43758.5453;
 return t-floor(t);
}
export function pick(table,x,y,salt=0){
 return table[floor(hash01(x,y,salt)*table.length)%table.length];
}

// Sample terrain over a square footprint around (x, y) so slope corners never
// hang above ground.
export function groundSpan(k,x,y,rx,ry=rx){
 const c=k.g(x,y);
 let lo=c,hi=c;
 for(const u of sides)for(const v of sides){
  const g=k.g(x+u*rx,y+v*ry);
  if(g<lo)lo=g;
  if(g>hi)hi=g;
 }
 return {c,lo,hi};
}

// Revolved stone profile (matches quarter-plains.js profile winding).
// Zero-radius start/end closes a surface cleanly without coplanar disks.
export function stoneProfile(k,n,rows,mat,phase=0){
 let last=null;
 for(let j=0;j<rows.length;j++){
  const [r,z,m=mat]=rows[j],p=[];
  for(let i=0;i<n;i++){
   const a=TAU*i/n+phase;
   p.push([sin(a)*r,-cos(a)*r,z]);
  }
  if(last)for(let i=0;i<n;i++){
   const t=(i+1)%n;
   k.face(!r?[last[i],last[t],p[i]]:!rows[j-1][0]?[last[i],p[t],p[i]]:[last[i],last[t],p[t],p[i]],m);
  }
  last=p;
 }
}

// Chamfered rectangular ashlar block (tapers slightly from base to top so every
// arris catches light and reads as dressed load-bearing stone).
export function chamferPad(k,x,y,z0,z1,w0,d0,w1,d1,bevel,mat,topMat=mat){
 const ring=(z,hx,hy,b)=>[
  [x-hx+b,y-hy,z],[x+hx-b,y-hy,z],[x+hx,y-hy+b,z],[x+hx,y+hy-b,z],
  [x+hx-b,y+hy,z],[x-hx+b,y+hy,z],[x-hx,y+hy-b,z],[x-hx,y-hy+b,z]
 ];
 const a=ring(z0,w0*.5,d0*.5,bevel),b=ring(z1,w1*.5,d1*.5,bevel*.92);
 for(let i=0;i<8;i++){
  const j=(i+1)%8;
  k.face([a[i],a[j],b[j],b[i]],mat);
 }
 k.face(b,topMat);
}

// Small tucked-in fieldstone cobbles wedging a bedstone into the sloped turf.
export function packingCobbles(k,x,y,radius,count,salt=0){
 if(k.detail<2)return;
 for(let i=0;i<count;i++){
  const u=hash01(x+i*3.1,y-i*2.7,salt+11);
  const v=hash01(x-i*1.9,y+i*4.3,salt+29);
  const ang=TAU*(i+.15+.7*u)/count+hash01(x,y,salt)*TAU;
  const dist=radius*(.80+.14*v);
  const cx=x+cos(ang)*dist,cy=y+sin(ang)*dist;
  const g=k.g(cx,cy);
  const rx=.11+.045*u,ry=.095+.04*v,rz=.075+.032*(1-u);
  const m=pick(STONE_CHOCK,cx,cy,salt+i*7);
  // Half-buried below local ground so the cobble sits firmly in the soil.
  k.ellipsoid(cx,cy,g+.012,rx,ry,rz,m,6,3,ang+.4*u);
 }
}

// Forged-iron tie strap wrapping a timber joint (LOD2 detail).
export function ironStrap(k,x,y,z,w,d,h,turn=0){
 if(k.detail<2)return;
 k.box(x,y,z,w,d,h,IRON_STRAP,turn);
}

// Sculptural mushroom-shaped staddle stone (礎石) + dressed bedstone plinth +
// wooden bearing bolster. Preserves the rodent-baffle undercut and ventilated
// air gap while giving eye-level weight and a crisp ground junction.
export function staddleStone(k,x,y,h,opts={}){
 const {
  baseR=.385,
  neckR=.255,
  capR=.475,
  capTopR=.365,
  capH=.255,
  padR=.49,
  padRise=.095,
  bolsterW=.42,
  bolsterD=.42,
  bolsterH=.052,
  perimeter=true,
  salt=0
 }=opts;
 const span=groundSpan(k,x,y,padR*.95);
 const zBot=span.lo-.25;
 const shaftMat=pick(STONE_SHAFT,x,y,salt+1);
 const bedMat=pick(STONE_BED,x,y,salt+3);
 const capMat=pick(STONE_CAP,x,y,salt+5);

 // LOD0: silhouette-matched two-part pier + cap (low tri budget, zero pop).
 if(!k.detail){
  k.post(x,y,zBot,h-capH*.72-zBot,baseR*1.04,shaftMat,6,neckR*1.04);
  k.post(x,y,h-capH,capH+.015,capR,capMat,6,capTopR);
  return;
 }

 const padTop=min(h-capH-.14,span.hi+padRise);
 const n=k.detail>1?10:8;
 const phase=PI/n+hash01(x,y,salt+9)*.18;

 // 1. Grounded dressed bedstone / plinth collar (follows local slope).
 if(k.detail>1){
  const pw=padR*1.84;
  chamferPad(k,x,y,zBot,padTop,pw*1.05,pw*1.05,pw*.94,pw*.94,.11,bedMat,STONE_NECK);
  if(perimeter)packingCobbles(k,x,y,padR*.94,3,salt+17);
 }else{
  k.post(x,y,zBot,padTop-zBot,padR*1.04,bedMat,8,padR*.93);
 }

 // 2. Revolved staddle shaft + deeply undercut mushroom cap.
 const f=k.frame(x,y,0);
 const neckZ=h-capH;
 const baseZ=padTop-.03;
 const midZ=baseZ+(neckZ-baseZ)*.42;
 const rows=k.detail>1?[
  [baseR*1.06,baseZ,bedMat],
  [baseR*1.02,baseZ+.055,shaftMat],
  [baseR*.88,midZ,shaftMat],
  [neckR*1.05,neckZ-.03,shaftMat],
  [neckR*.96,neckZ+.015,STONE_NECK],
  [capR*.96,neckZ+.058,STONE_LIP],
  [capR,neckZ+.088,capMat],
  [capR*.98,neckZ+.155,capMat],
  [capTopR*1.05,h-.032,capMat],
  [capTopR,h,capMat],
  [0,h,capMat]
 ]:[
  [baseR*1.04,baseZ,shaftMat],
  [neckR*1.02,neckZ+.015,STONE_NECK],
  [capR,neckZ+.075,capMat],
  [capR*.97,neckZ+.15,capMat],
  [capTopR,h,capMat],
  [0,h,capMat]
 ];
 stoneProfile(f,n,rows,capMat,phase);

 // 3. Dark oak bearing bolster seated cleanly on the mushroom crown.
 if(bolsterH>0){
  k.box(x,y,h-.008,bolsterW,bolsterD,bolsterH+.008,TIMBER_BOLSTER);
  if(k.detail>1){
   k.box(x,y,h+bolsterH-.012,bolsterW*.82,bolsterD*.82,.028,TIMBER_DARK);
  }
 }
}
