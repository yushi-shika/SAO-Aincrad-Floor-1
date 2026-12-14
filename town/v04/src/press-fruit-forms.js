// Turned cider-apple forms, analytical normals, cultivar palettes and exact
// solid queries for the cider press yard (quarter-north.js).
// All meridian coordinates are normalised to the unit resting sphere so two
// apples whose resting spheres clear each other can never intersect.
const {sin,cos,PI,hypot,atan2,min,max,abs}=Math,tau=2*PI;

// Meridian from recessed calyx basin (bottom) through broad cheek and rounded
// shoulder into the deep stem cavity (top).
const CUT=[
 [0,-.78],[.17,-.875],[.38,-.885],[.68,-.68],[.92,-.32],
 [.995,.06],[.93,.42],[.72,.70],[.45,.82],[.25,.77],[.12,.65],[0,.58]
];
// Ring radii bounding the recessed blossom basin and the russet stem cavity.
const CAPS=[.24,.26];
// [lobes, depth, where]: where -1 blossom crown, 0 equator, +1 shoulder.
const RIBS=[[5,.025,-1],[5,.014,1],[2,.014,0]];
const FINE=18;

// Heirloom cider-apple cultivars tuned for craft-material.js kind 37 ('peel').
// Entries with linear r >= 2.2*g activate subtle vertical striae and plum/gold
// flush; bloom-rose tones add powdery waxy haze; pippins keep muted orchard greens.
export const CULTIVARS=[
 {name:'crimson',skin:'#9e2922',hollow:'#8b7434',calyx:'#634c28',stalk:'#4a331e'},
 {name:'scarlet',skin:'#b53826',hollow:'#9a7e39',calyx:'#6c522a',stalk:'#523922'},
 {name:'bloomRose',skin:'#963c38',hollow:'#89733c',calyx:'#5e4a2a',stalk:'#4a3420'},
 {name:'ruby',skin:'#892320',hollow:'#7e6830',calyx:'#574224',stalk:'#442e1b'},
 {name:'carmine',skin:'#ac432b',hollow:'#967c38',calyx:'#695029',stalk:'#503821'},
 {name:'frostedRose',skin:'#a3493f',hollow:'#8e783d',calyx:'#634e2c',stalk:'#4d3621'},
 {name:'russetRed',skin:'#bd5b2c',hollow:'#8c6d31',calyx:'#684f27',stalk:'#543a21'},
 {name:'amberBlush',skin:'#c27934',hollow:'#8a6b30',calyx:'#6a5027',stalk:'#573d23'},
 {name:'honeyRusset',skin:'#b3873b',hollow:'#846930',calyx:'#654f28',stalk:'#543b22'},
 {name:'goldenPippin',skin:'#a8a441',hollow:'#7e7d34',calyx:'#5d5728',stalk:'#4f3a22'},
 {name:'greenPippin',skin:'#939c3e',hollow:'#737c31',calyx:'#555326',stalk:'#49361f'},
 {name:'honeyPippin',skin:'#b59a43',hollow:'#887836',calyx:'#635529',stalk:'#523b22'}
];

// Curated orchard harvest mixes for Caro's three stand baskets and press containers.
export const MIXES=[
 [0,1,2,3,4,5,6,2,0,4,1,5],   // Basket -1: rich crimson & frosted bloom-red
 [1,2,6,7,9,4,0,8,5,10,6,11], // Basket  0: balanced red-blush, russet & pippin
 [9,10,11,7,8,6,9,11,4,10,8,7],// Basket +1: golden pippin & blushed amber
 [0,1,2,6,7,9,4,3,8,10,5,11]  // Mill baskets & crates: full autumn press mix
];

export const STALK_SPEC={foot:.58,length:.46,lean:.11,thin:.028,thick:.044};
export const EYE_RADIUS=.125;
export const LEAF_SPEC={length:.92,width:.39};

// Closed uniform Catmull-Rom meridian with exact mirror continuity at both poles.
let lineCache=null;
export function meridian(){
 if(lineCache)return lineCache;
 const last=CUT.length-1;
 const at=i=>i<0?[-CUT[-i][0],CUT[-i][1]]:i>last?[-CUT[2*last-i][0],CUT[2*last-i][1]]:CUT[i];
 const r=[],z=[];
 for(let i=0;i<last;i++){
  const p=[at(i-1),at(i),at(i+1),at(i+2)];
  for(let s=0;s<(i===last-1?FINE+1:FINE);s++){
   const t=s/FINE,t2=t*t,t3=t2*t;
   const w=[-.5*t3+t2-.5*t,1.5*t3-2.5*t2+1,-1.5*t3+2*t2+.5*t,.5*t3-.5*t2];
   r.push(max(0,w[0]*p[0][0]+w[1]*p[1][0]+w[2]*p[2][0]+w[3]*p[3][0]));
   z.push(w[0]*p[0][1]+w[1]*p[1][1]+w[2]*p[2][1]+w[3]*p[3][1]);
  }
 }
 const n=r.length;
 r[0]=r[n-1]=0;
 const lift=RIBS.reduce((a,[,d])=>a+d,0);
 let bound=0;
 for(let i=0;i<n;i++)bound=max(bound,hypot(r[i],z[i]));
 const scale=1/bound,nr=[],nz=[],way=[0],dir=[];
 for(let i=0;i<n;i++){r[i]*=scale;z[i]*=scale}
 for(let i=0;i<n;i++){
  const a=max(0,i-1),b=min(n-1,i+1);
  let dr=r[b]-r[a],dz=z[b]-z[a];
  if(i===0||i===n-1){dr=1;dz=0}
  const f=1/hypot(dr,dz);
  nr.push(dz*f);nz.push(-dr*f);dir.push(atan2(dz,dr));
 }
 nr[0]=0;nz[0]=-1;nr[n-1]=0;nz[n-1]=1;
 let length=0,turn=0;
 for(let i=1;i<n;i++){
  length+=hypot(r[i]-r[i-1],z[i]-z[i-1]);
  let d=abs(dir[i]-dir[i-1]);if(d>PI)d=tau-d;
  turn+=d;
 }
 for(let i=1;i<n;i++){
  let d=abs(dir[i]-dir[i-1]);if(d>PI)d=tau-d;
  way.push(way[i-1]+hypot(r[i]-r[i-1],z[i]-z[i-1])/length+.7*d/turn);
 }
 return lineCache={r,z,nr,nz,way,n,lift,scale};
}

// Rib depth and azimuthal derivative along a ray from the centre.
function rib(z,theta,open){
 let f=1-meridian().lift,slope=0;
 const girdle=min(1,3*open);
 for(const [lobes,depth,where] of RIBS){
  const w=girdle*(where<0?min(1,max(0,.28-z*.95)):where>0?min(1,max(0,.28+z*.95)):1);
  f+=depth*(1-w)+depth*w*(.5+.5*cos(lobes*theta));
  slope-=depth*w*.5*lobes*sin(lobes*theta);
 }
 return [f,slope];
}

// Shared ring template + analytical normals + indexed triangle table per fineness.
const moulds=new Map();
export function mould(around,bands){
 const key=around*64+bands;
 let m=moulds.get(key);
 if(m)return m;
 const {r,z,nr,nz,way,n}=meridian();
 let a=1,b=n-2;
 while(a<n-3&&r[a]<CAPS[0])a++;
 while(b>a+2&&r[b]<CAPS[1])b--;
 const inner=bands-1,rows=[a];
 for(let i=1;i<inner-1;i++){
  const want=way[a]+(way[b]-way[a])*i/(inner-1);
  let j=rows[rows.length-1]+1;
  while(j<b-(inner-1-i)&&way[j]<want)j++;
  rows.push(j);
 }
 rows.push(b);
 const point=new Float64Array(inner*around*3),normal=new Float64Array(inner*around*3);
 rows.forEach((row,q)=>{
  const R=r[row],Z=z[row],NR=nr[row],NZ=nz[row];
  const open=R*R/(R*R+Z*Z+1e-9);
  for(let j=0;j<around;j++){
   const t=tau*j/around,c=cos(t),s=sin(t);
   const [f,slope]=rib(Z,t,open);
   const k=(q*around+j)*3;
   point[k]=R*f*c;point[k+1]=R*f*s;point[k+2]=Z*f;
   // Tangent along meridian vs azimuth: exact analytical normal.
   const nt=-slope/f,nx=NR*c-nt*s,ny=NR*s+nt*c,h=1/hypot(nx,ny,NZ);
   normal[k]=nx*h;normal[k+1]=ny*h;normal[k+2]=NZ*h;
  }
 });
 // Watertight body shell from calyx basin ring (row 0) to stem shoulder ring (inner-1).
 // Bottom calyx basin fan is omitted from body shell when painted separately, or closed via bottom pole.
 const faces=[];
 for(let q=0;q<inner-1;q++){
  const r0=q*around,r1=(q+1)*around;
  for(let j=0;j<around;j++){
   const h=(j+1)%around;
   faces.push(r0+j,r0+h,r1+h,r0+j,r1+h,r1+j);
  }
 }
 // Closed body shell (with bottom pole at inner*around) for apples where calyx basin uses body peel.
 const closedFaces=faces.slice();
 const bottomIdx=inner*around;
 for(let j=around-1;j>=0;j--)closedFaces.push(bottomIdx,j,(j+around-1)%around);

 m={
  around,bands,inner,point,normal,
  low:z[0],high:z[n-1],
  basinR:r[a],basinZ:z[a],
  rimR:r[b],rimZ:z[b],
  openFaces:new Uint16Array(faces),
  closedFaces:new Uint16Array(closedFaces)
 };
 moulds.set(key,m);
 return m;
}

// Column-major 3x3 rotation matrix from bearing (yaw), lean (tilt from +Z), and roll.
export function frame(bearing,lean,roll){
 const cb=cos(bearing),sb=sin(bearing),cl=cos(lean),sl=sin(lean),cr=cos(roll),sr=sin(roll);
 // Rz(bearing) * Ry(lean) * Rz(roll)
 return [
  cb*cl*cr-sb*sr, sb*cl*cr+cb*sr, -sl*cr,
  -cb*cl*sr-sb*cr, -sb*cl*sr+cb*cr, sl*sr,
  cb*sl, sb*sl, cl
 ];
}

// Exact signed radial clearance of a local point (lx,ly,lz) against the deformed
// unit apple solid. Negative = inside, 0 = on skin, positive = outside.
export function solidClearance(lx,ly,lz){
 const {r,z,n}=meridian();
 const d=hypot(lx,ly,lz);
 if(d<1e-9)return -min(abs(z[0]),abs(z[n-1]));
 const rr=hypot(lx,ly);
 const target=atan2(lz,rr);
 // Binary search meridian by elevation angle atan2(z, r) from -PI/2 to +PI/2.
 let lo=0,hi=n-1;
 while(hi-lo>1){
  const mid=(lo+hi)>>1;
  if(atan2(z[mid],r[mid])<=target)lo=mid;else hi=mid;
 }
 const a0=atan2(z[lo],r[lo]),a1=atan2(z[hi],r[hi]);
 const t=abs(a1-a0)>1e-9?min(1,max(0,(target-a0)/(a1-a0))):0;
 const rm=r[lo]+(r[hi]-r[lo])*t,zm=z[lo]+(z[hi]-z[lo])*t;
 const open=rm*rm/(rm*rm+zm*zm+1e-9);
 const [f]=rib(zm,atan2(ly,lx),open);
 const surfD=hypot(rm,zm)*f;
 return d-surfD;
}

// Lowest world Z offset of a unit apple oriented by M (sampled analytically over meridian).
export function supportExtent(M){
 const {r,z,n}=meridian();
 let low=Infinity,high=-Infinity,maxRad=0;
 const samples=16;
 for(let i=0;i<n;i+=3){
  const R=r[i],Z=z[i],open=R*R/(R*R+Z*Z+1e-9);
  const cnt=R<1e-4?1:samples;
  for(let j=0;j<cnt;j++){
   const t=tau*j/cnt,[f]=rib(Z,t,open);
   const a=R*f*cos(t),b=R*f*sin(t),c=Z*f;
   const wx=a*M[0]+b*M[3]+c*M[6];
   const wy=a*M[1]+b*M[4]+c*M[7];
   const wz=a*M[2]+b*M[5]+c*M[8];
   if(wz<low)low=wz;
   if(wz>high)high=wz;
   const rad=hypot(wx,wy);
   if(rad>maxRad)maxRad=rad;
  }
 }
 return {low,high,maxRad};
}
