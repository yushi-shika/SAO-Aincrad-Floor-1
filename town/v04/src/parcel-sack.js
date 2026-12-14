// A filled hemp sack for the two holding hands of roadlife-gestures.js.
// Built at load in the catalogue's own 16 byte vertex, so the kinetic
// program, both shadow passes and the contact pass treat it like any other
// carried thing. Lengths are the sack's model units: one unit is 0.446 of
// a body height, about 0.78 m. x across the carrier, +y towards the belly,
// z up from the sewn bottom. No file is added to the release.
import {grip,cuppedGrip} from './parcel-grip.js';
import {loads} from './roadlife-goods.js';
const {sin,cos,abs,min,max,hypot,sqrt,exp,PI,floor,round}=Math,rad=PI/180;
const sat=v=>min(1,max(0,v)),ease=t=>{const u=sat(t);return u*u*(3-2*u)};

// Rows of the shipped surface table. Hemp is one of the dyed cloths, so the
// instance tint gives every sack its own tone. The stripes, the twine and
// the card keep their colour.
export const yarn={hemp:349,twine:146,card:176,indigo:167,madder:144,moss:298};
// Woven owner's stripes: degrees either side of the centre line of the
// front and of the back face, as on old grain sacks.
export const marks=[
 {name:'three blue',lead:'indigo',bands:[[-13.5,-10.5,'indigo'],[-4.5,4.5,'indigo'],[10.5,13.5,'indigo']]},
 {name:'two red',lead:'madder',bands:[[-9,-3,'madder'],[3,9,'madder']]},
 {name:'green',lead:'moss',bands:[[-12,-10.5,'moss'],[-7.5,7.5,'moss'],[10.5,12,'moss']]},
 {name:'blue red blue',lead:'madder',bands:[[-10.5,-6,'indigo'],[-2.25,2.25,'madder'],[6,10.5,'indigo']]}
];
// Column step in degrees, row step, pleat terms, twine ring and tube sides.
// Tier 0 uses 3 deg columns so the plump lower belly has no vertical faceting.
const tiers=[
 {step:3,dz:.0075,ruffle:7,pleats:3,ring:24,tube:6,tails:true,tag:true,thin:0},
 {step:5,dz:.011,ruffle:5,pleats:2,ring:16,tube:4,tails:false,tag:true,thin:0},
 {step:7.5,dz:.015,ruffle:4,pleats:1,ring:12,tube:3,tails:false,tag:true,thin:0},
 {step:15,dz:.042,ruffle:2,pleats:0,ring:0,tube:0,tails:false,tag:false,thin:6}
];
// Smooth curve through (z, value) pairs.
function curve(points){
 const n=points.length,m=points.map((p,i)=>{
  const a=points[max(0,i-1)],b=points[min(n-1,i+1)];
  return (b[1]-a[1])/(b[0]-a[0]);
 });
 return z=>{
  if(z<=points[0][0])return points[0][1];
  if(z>=points[n-1][0])return points[n-1][1];
  let i=0;while(z>points[i+1][0])i++;
  const [z0,v0]=points[i],[z1,v1]=points[i+1],h=z1-z0,t=(z-z0)/h,t2=t*t,t3=t2*t;
  return (2*t3-3*t2+1)*v0+(t3-2*t2+t)*h*m[i]+(-2*t3+3*t2)*v1+(t3-t2)*h*m[i+1];
 };
}
// Half width, depth in front of the axis and depth behind it.
// Heavy grain settles forward into a plump lower belly while the shoulders
// taper organically into the tied neck; the back clears both walking thighs
// and the apron envelope measured in worldgen/sack-hollow.
const neck=.566,axisY=grip.axisY;
const width=curve([[0,.162],[.02,.188],[.05,.208],[.10,.224],[.16,.231],[.23,.231],[.30,.228],[.36,.216],[.42,.190],[.47,.154],[.51,.114],[.53,.078],[.545,.056],[.553,.049],[neck,.047]]);
const front=curve([[0,.158],[.02,.194],[.05,.218],[.11,.236],[.17,.238],[.24,.222],[.31,.200],[.38,.168],[.45,.132],[.51,.092],[.53,.068],[.545,.052],[.553,.047],[neck,.046]]);
const back=curve([[0,.038],[.03,.056],[.06,.076],[.12,.104],[.18,.114],[.24,.124],[.31,.135],[.38,.144],[.44,.150],[.48,.142],[.51,.114],[.53,.082],[.545,.055],[.553,.049],[neck,.046]]);
// Softly rounded grain-filled cross section: gently fuller near the sewn base,
// true round ellipse across the grip and shoulders so palms seat firmly at
// a=0 while fingers and pinky wrap smoothly without cutting into a square corner.
const power=z=>2+.24*ease((.18-z)/.14);
const hash=(a,b)=>{const s=sin(a*127.1+b*311.7)*43758.5453;return s-floor(s)};
function lumps(a,z){
 // C2-continuous quintic value noise on the unrolled cloth, period 360 degrees.
 const u=a/30,v=z*12,i=floor(u),j=floor(v),f=u-i,g=v-j;
 const w=f*f*f*(f*(f*6-15)+10),q=g*g*g*(g*(g*6-15)+10);
 const at=(x,y)=>hash(((x%12)+12)%12,y);
 return at(i,j)*(1-w)*(1-q)+at(i+1,j)*w*(1-q)+at(i,j+1)*(1-w)*q+at(i+1,j+1)*w*q-.5;
}
const gathers=(a,terms)=>{
 if(terms<1)return 0;
 const t=a*rad;
 let g=.55*sin(9*t+.7);
 if(terms>1)g+=.35*sin(13*t+2.1);
 if(terms>2)g+=.2*sin(21*t+4.4);
 return g;
};
// Smooth base radius (without high-frequency gathers/pleats), used by the
// elastic cloth-membrane solver as the resting grain-filled target.
function baseShell(a,z){
 const c=abs(cos(a*rad)),s=sin(a*rad),w=width(z),d=s<0?front(z):back(z),n=power(z);
 return 1/((c/w)**n+(abs(s)/d)**n)**(1/n);
}
// Radius from the vertical axis before the hands press in.
export function shell(a,z,terms){
 const c=abs(cos(a*rad)),s=sin(a*rad);
 let r=baseShell(a,z);
 // Corners of the sewn bottom stand out as two soft ears.
 r+=.018*exp(-(1-c)/.024-((z-.016)/.024)**2);
 // Heavy fill settles into gentle lumps and soft horizontal settlement folds
 // in the lower belly; long drape folds hang down from the twine tie.
 const body=ease(z/.06)*ease((.5-z)/.08);
 const settle=.0024*sin(z*42+1.2*sin(2*a*rad+.4))*ease(z/.08)*ease((.28-z)/.12)*sat(-s+.6);
 r+=body*(.0062*lumps(a,z)+settle+.0020*sin(z*56+1.7*sin(3*a*rad+.8))*ease((z-.30)/.12));
 if(terms>0)r*=1+.022*sin(6*a*rad+1.3+5*z)*ease((z-.33)/.13)*ease((.56-z)/.03);
 r*=1+gathers(a,terms)*.15*ease((z-.455)/.09);
 return r;
}
// Cloth is charted by its length round the belly, so the weave keeps one
// thread count on the flat front and round the corners.
let girth;
function round360(a){
 if(!girth){
  girth=new Float64Array(361);
  let last=null;
  for(let i=0;i<=360;i++){
   const t=(90-i)*rad,r=shell(90-i,.25,0),p=[r*cos(t),r*sin(t)];
   if(last)girth[i]=girth[i-1]+hypot(p[0]-last[0],p[1]-last[1]);
   last=p;
  }
 }
 const u=90-a,i=min(359,floor(u)),f=u-i;
 return girth[i]*(1-f)+girth[i+1]*f;
}
// Decode a baked hand skin table into [angle, z, radius] cells.
export function cellsOf(g){
 const out=[];
 for(let k=0;k<g.nz;k++)for(let i=0;i<g.na;i++){
  const v=parseInt(g.skin.substr(2*(k*g.na+i),2),36);
  if(!v)continue;
  out.push([g.a0+i*g.da,g.z0+k*g.dz,v*.0005]);
 }
 return out;
}
// Inner skin of the left hand as cells [angle, z, radius] for the fallback table.
export const cells=cellsOf(grip);
// Select cuppedGrip automatically once roadlife-goods.js connects sackLoad.
export function activeGrip(){
 const s=loads?.sack;
 if(s&&abs(s[1]-cuppedGrip.base)<1e-4&&abs(s[2]-cuppedGrip.reach)<1e-4)return cuppedGrip;
 return grip;
}
const turn=a=>((a+540)%360)-180;
// Elastic cloth-membrane obstacle solver around the left hand on a 2.5 deg,
// 6 mm lattice (mirrored for the right hand):
//   Delta(u) = kappa^2 * u   subject to   u <= strict - r0  (u = r - r0 <= 0)
// where cloth tension (Laplacian) bridges smoothly across the thumb web and
// around the hand rim while internal grain pressure (kappa^2) keeps the cloth
// firmly pressed against the palm and fingers without carving air cavities.
const margin=.0016,flat=.0042,reachOfDent=.11;
const dentCache=new WeakMap();
function dentField(g){
 let field=dentCache.get(g);
 if(field)return field;
 const da=2.5,dz=.006,na=73,z0=max(.004,g.z0-reachOfDent);
 const z1=min(neck-.008,g.z0+g.nz*g.dz+reachOfDent);
 const nz=Math.ceil((z1-z0)/dz)+1;
 const strict=new Float32Array(na*nz).fill(9),near=new Float32Array(na*nz).fill(9);
 const list=g===grip?cells:cellsOf(g);
 for(const [b,h,r] of list){
  const k0=max(0,Math.ceil((h-reachOfDent-z0)/dz)),k1=min(nz-1,floor((h+reachOfDent-z0)/dz));
  const wide=reachOfDent/(r*rad),i0=max(0,Math.ceil((b-wide+90)/da)),i1=min(na-1,floor((b+wide+90)/da));
  for(let k=k0;k<=k1;k++)for(let i=i0;i<=i1;i++){
   const n=k*na+i,d=hypot((i*da-90-b)*rad*r,z0+k*dz-h);
   if(d<near[n])near[n]=d;
   if(d<flat&&r-margin<strict[n])strict[n]=r-margin;
  }
 }
 // Rest radius r0 and unilateral depression limit cap[n] = min(0, strict - r0).
 const r0=new Float32Array(na*nz),cap=new Float32Array(na*nz),u=new Float32Array(na*nz);
 for(let k=0;k<nz;k++){
  const z=z0+k*dz;
  for(let i=0;i<na;i++){
   const n=k*na+i,a=i*da-90,rb=baseShell(a,z);
   r0[n]=rb;
   const c=strict[n]<8?min(0,strict[n]-rb):0;
   cap[n]=c;
   u[n]=c;
  }
 }
 // Projected Gauss-Seidel solve for anisotropic screened Poisson membrane:
 // - Under the hand skin (strict < 8): internal grain pressure pulls the cloth
 //   snugly up against the palm and fingers (target = cap, tight lambda = 9 mm)
 //   while clamping <= cap so fingers never penetrate.
 // - Outside the hand (strict >= 8): taut woven hemp relaxes smoothly back to
 //   resting radius r0 (target = 0, broad lambda = 30 mm), bridging cleanly
 //   across the thumb web and eliminating any crater cliff edge.
 const kOut=1/(.038*.038),kIn=1/(.011*.011),invDz2=1/(dz*dz);
 for(let iter=0;iter<48;iter++){
  for(let k=1;k<nz-1;k++)for(let i=1;i<na-1;i++){
   const n=k*na+i;
   if(near[n]>reachOfDent)continue;
   const ds=da*rad*max(.08,r0[n]),invDa2=1/(ds*ds);
   const onSkin=strict[n]<8;
   const ks=onSkin?kIn:kOut,rhs=onSkin?ks*cap[n]:0;
   const avg=(invDa2*(u[n-1]+u[n+1])+invDz2*(u[n-na]+u[n+na])+rhs)/(2*invDa2+2*invDz2+ks);
   u[n]=min(avg,cap[n]);
  }
 }
 // Convert solved depression u (<= 0) back into absolute soft radius field.
 // Leave cells far from the hand (> reachOfDent) untouched (9 = Infinity).
 const soft=new Float32Array(na*nz).fill(9);
 for(let n=0;n<na*nz;n++)if(u[n]<-1e-5||strict[n]<8)soft[n]=r0[n]+u[n];
 field={da,dz,na,nz,z0,strict,soft,near,u};
 dentCache.set(g,field);
 return field;
}
const free={strict:Infinity,soft:Infinity,near:Infinity};
export function press(a,z,g=activeGrip()){
 const field=dentField(g),{da,dz,na,nz,z0}=field;
 const e=abs(turn(a))<=90?turn(a):turn(180-a);
 const u=(e+90)/da,v=(z-z0)/dz;
 if(v<0||v>=nz-1)return free;
 const i=min(na-2,floor(u)),k=floor(v),f=u-i,h=v-k,n=k*na+i;
 const mix=m=>(m[n]*(1-f)+m[n+1]*f)*(1-h)+(m[n+na]*(1-f)+m[n+na+1]*f)*h;
 const strict=min(field.strict[n],field.strict[n+1],field.strict[n+na],field.strict[n+na+1]);
 const du=mix(field.u),near=mix(field.near);
 const soft=du<-1e-5||strict<8?baseShell(e,z)+du:Infinity;
 return {strict:strict>8?Infinity:strict,soft,near};
}
function octahedron(n){
 const l=abs(n[0])+abs(n[1])+abs(n[2])||1;
 let x=n[0]/l,y=n[1]/l;
 if(n[2]<0){const u=(1-abs(y))*(x>=0?1:-1),v=(1-abs(x))*(y>=0?1:-1);x=u;y=v}
 return [x*.5+.5,y*.5+.5];
}
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=v=>{const l=hypot(v[0],v[1],v[2])||1;return [v[0]/l,v[1]/l,v[2]/l]};
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const add=(a,b,s=1)=>[a[0]+b[0]*s,a[1]+b[1]*s,a[2]+b[2]*s];

// One sack: `mark` picks the stripes, `tier` the resolution (0 is finest).
// `box` is the level's quantisation frame {base:[x,y,z,u,v],span:[...]}.
// Optional `handGrip` overrides the active grip table (used by CPU audits).
export function sack(mark,tier,box,handGrip=activeGrip()){
 const T=tiers[tier],M=marks[mark%marks.length];
 const bands=M.bands.filter(b=>b[1]-b[0]>=T.thin);
 // Columns run from the back centre round the front to the back centre.
 const edges=[];
 for(const centre of [-270,-90,90])for(const b of bands)for(const e of [b[0],b[1]]){
  const a=centre+e;
  if(a>=-270&&a<=90)edges.push(a);
 }
 const columns=[];
 for(let a=-270;a<=90+1e-9;a+=T.step)if(a<-269.99||a>89.99||!edges.some(e=>abs(e-a)<.35*T.step&&abs(e-a)>1e-9))columns.push(min(90,a));
 for(const e of edges)if(!columns.some(a=>abs(a-e)<1e-9))columns.push(e);
 columns.sort((a,b)=>a-b);
 const C=columns.length;
 const clothOf=a=>{
  const e=abs(turn(a+90))<90?turn(a+90):turn(a-90);
  for(const b of bands)if(e>b[0]&&e<b[1])return yarn[b[2]];
  return yarn.hemp;
 };
 const rows=[];
 for(let z=.004;z<neck-1e-9;z+=T.dz)rows.push(z);
 if(neck-rows[rows.length-1]<.4*T.dz)rows.pop();
 rows.push(neck);
 const R=rows.length;
 // Radii, the hand's membrane dent and its soft contact shade.
 // Coarser LODs get a tiny chord allowance under the skin so longer triangles
 // never bridge outward into the fingers.
 const chordPad=tier===0?0:tier===1?.0012:tier===2?.0016:.004;
 const radius=new Float64Array(C*R),shade=new Float64Array(C*R),limit=new Float64Array(C*R).fill(Infinity),loose=new Float64Array(C*R);
 for(let j=0;j<R;j++)for(let i=0;i<C;i++){
  const a=columns[i],z=rows[j],r0=shell(a,z,T.pleats),p=press(a,z,handGrip),k=j*C+i;
  const lim=p.strict<Infinity?p.strict-chordPad:Infinity;
  let r=min(r0,p.soft<Infinity?p.soft-chordPad*exp(-p.near/.02):Infinity);
  // Displaced grain gently swells the front/side cloth outside the palm
  // perimeter without pushing towards the carrier's apron/body at the back.
  if(p.near>.018&&p.near<.095){
   const s=sin(a*rad),frontMask=ease((.30-s)/.45);
   const ring=exp(-(((p.near-.050)/.026)**2));
   r+=.0036*frontMask*ring*ease(z/.08)*ease((.50-z)/.08);
  }
  radius[k]=min(r,lim);loose[k]=r0;limit[k]=lim;
  shade[k]=exp(-p.near/.028);
 }
 // Light final projected smoothing on the mesh grid to remove any sampling seam.
 const passes=tier<3?3:1;
 for(let pass=0;pass<passes;pass++){
  const next=radius.slice();
  for(let j=1;j<R-1;j++)for(let i=0;i<C;i++){
   const k=j*C+i,l=i?k-1:k+C-2,r=i<C-1?k+1:k-C+2;
   if(loose[k]-radius[k]<1e-5&&shade[k]<.02)continue;
   next[k]=min(.5*radius[k]+.125*(radius[l]+radius[r]+radius[k-C]+radius[k+C]),limit[k]);
  }
  radius.set(next);
 }
 for(let k=0;k<C*R;k++)radius[k]=min(radius[k],limit[k]);
 // The first and the last column are the same line of cloth.
 for(let j=0;j<R;j++)radius[j*C+C-1]=radius[j*C];
 const place=(i,j)=>{const a=columns[i]*rad,r=radius[j*C+i];return [r*cos(a),axisY+r*sin(a),rows[j]]};
 // Ruffle above the tie: the gathered mouth, open and leaning forward.
 const ruffle=[];
 for(let e=1;e<=T.ruffle;e++){
  const t=e/T.ruffle,row=[];
  for(let i=0;i<C;i++){
   const a=columns[i],g=gathers(a,T.pleats),top=.652+.01*sin(5*a*rad+1)+.005*sin(8*a*rad+2.6);
   const r=radius[(R-1)*C+i]/(1+g*.15)*(1+g*(.15+.2*t))*(1+.62*t**1.25);
   row.push([r*cos(a*rad),axisY-.012*t*t+r*sin(a*rad),neck+t*(top-neck)]);
  }
  ruffle.push(row);
 }
 // Surface grid: bottom rings, body, ruffle.
 const grid=[],ao=[];
 const base=[];for(let i=0;i<C;i++)base.push(place(i,0));
 for(const [f,z,light] of [[.42,.0012,.54],[.8,.0018,.60]]){
  grid.push(base.map(p=>[p[0]*f,axisY+(p[1]-axisY)*f,z]));ao.push(base.map(()=>light));
 }
 for(let j=0;j<R;j++){
  const z=rows[j],line=[],light=[];
  for(let i=0;i<C;i++){
   const k=j*C+i,a=columns[i];
   line.push(place(i,j));
   let v=.93-.24*ease((.06-z)/.06);
   // Against the body, in the gathers under the twine and a soft contact
   // shadow beneath the hand (keeping minAO >= 0.72 so no black hollow forms).
   v*=1-.25*ease((sin(a*rad)-.45)/.5);
   v*=1-.38*ease((z-.5)/.05)*(1-ease((z-.553)/.013))*(.6-.4*gathers(a,T.pleats));
   v*=1-.14*shade[k]-min(.09,2.4*max(0,loose[k]-radius[k]));
   light.push(sat(v));
  }
  grid.push(line);ao.push(light);
 }
 for(let e=0;e<ruffle.length;e++){
  grid.push(ruffle[e]);
  ao.push(columns.map(a=>sat(.72+.2*(e+1)/ruffle.length+.14*gathers(a,T.pleats))));
 }
 const G=grid.length,first=2;
 const normal=(i,j)=>{
  const l=i?i-1:C-2,r=i<C-1?i+1:1,d=max(0,j-1),u=min(G-1,j+1);
  const n=unit(cross(sub(grid[j][r],grid[j][l]),sub(grid[u][i],grid[d][i])));
  return j<first?unit([n[0]*.3,n[1]*.3,-1]):n;
 };
 // Vertex store.
 const words=[],index=[],seen=new Map();
 const {base:b0,span:s0}=box;
 let outside=0;
 const q=(v,k)=>{const t=(v-b0[k])/s0[k];if(t<-1e-6||t>1+1e-6)outside=max(outside,t<0?-t*s0[k]:(t-1)*s0[k]);return round(sat(t)*65535)};
 // One woven tile is about 0.43 units, a little over 30 cm of cloth.
 const tile=round360(-270)/2.9,u0=b0[3]+.04,v0=max(b0[4],0)+.05;
 function vertex(p,n,cloth,light,u,v,key){
  if(key!=null&&seen.has(key))return seen.get(key);
  const o=octahedron(n),id=words.length/8;
  words.push(q(p[0],0),q(p[1],1),q(p[2],2),(round(sat(light)*127)<<9)|cloth,q(u0+u,3),q(v0+v,4),round(o[0]*65535),round(o[1]*65535));
  if(key!=null)seen.set(key,id);
  return id;
 }
 const quad=(a,b,c,d)=>{index.push(a,b,c,a,c,d)};
 const along=columns.map(a=>round360(a)/tile);
 const high=j=>j<first?0:j<first+R?rows[j-first]/tile:(neck+(j-first-R+1)/T.ruffle*.09)/tile;
 const corner=(i,j,cloth)=>vertex(grid[j][i],normal(i,j),cloth,ao[j][i],along[i],high(j),i+'/'+j+'/'+cloth);
 for(let i=0;i<C-1;i++){
  const cloth=clothOf(.5*(columns[i]+columns[i+1]));
  for(let j=0;j<G-1;j++)quad(corner(i,j,cloth),corner(i+1,j,cloth),corner(i+1,j+1,cloth),corner(i,j+1,cloth));
 }
 // Close the bottom and the throat of the ruffle.
 const hub=vertex([0,axisY+.5*(back(0)-front(0))*.42,.001],[0,0,-1],yarn.hemp,.50,1.4,0);
 for(let i=0;i<C-1;i++)index.push(hub,corner(i+1,0,yarn.hemp),corner(i,0,yarn.hemp));
 const throatRow=first+R-1,throat=vertex([0,axisY,neck+.006],[0,0,1],yarn.hemp,.2,1.4,1.4);
 for(let i=0;i<C-1;i++){
  const a=grid[throatRow][i],b=grid[throatRow][i+1];
  const e=vertex([a[0]*.94,axisY+(a[1]-axisY)*.94,neck+.004],[0,0,1],yarn.hemp,.3,along[i],1.38,'t'+i);
  const f=vertex([b[0]*.94,axisY+(b[1]-axisY)*.94,neck+.004],[0,0,1],yarn.hemp,.3,along[i+1],1.38,'t'+(i+1));
  index.push(throat,e,f);
 }
 // A tube along a closed or open path of [point, outward] pairs.
 function cord(path,r,sides,closed,cloth,light){
  const n=path.length,rings=[];
  for(let k=0;k<n;k++){
   const p=path[k][0],prev=path[closed?(k+n-1)%n:max(0,k-1)][0],next=path[closed?(k+1)%n:min(n-1,k+1)][0];
   const t=unit(sub(next,prev)),w=path[k][1],o=unit(add(w,t,-dot(w,t))),s=cross(t,o);
   const ring=[];
   for(let e=0;e<sides;e++){
    const w=2*PI*e/sides,d=add([o[0]*cos(w),o[1]*cos(w),o[2]*cos(w)],s,sin(w));
    ring.push(vertex(add(p,d,r),d,cloth,light*(.74+.26*cos(w)),.2+k*.02,.2+e*.02));
   }
   rings.push(ring);
  }
  for(let k=0;k<(closed?n:n-1);k++){
   const a=rings[k],b=rings[(k+1)%n];
   for(let e=0;e<sides;e++)quad(a[e],a[(e+1)%sides],b[(e+1)%sides],b[e]);
  }
 }
 const tie=(a,z,lift=0)=>{
  // On the crests of the gathers, three turns of jute twine.
  const r=width(.553)*1.13+lift,c=cos(a*rad),s=sin(a*rad);
  return [[r*c,axisY+r*s,z],[c,s,0]];
 };
 const knotAt=-56;
 if(T.ring){
  for(const [z,phase] of [[.5475,0],[.5545,.4],[.5615,.75]]){
   const path=[];
   for(let k=0;k<T.ring;k++){const a=360*(k+phase)/T.ring;path.push(tie(a,z+.0014*sin(2*a*rad+phase*5)))}
   cord(path,.0037,T.tube,true,yarn.twine,.86);
  }
  // The knot and its two ends.
  const [k0,out]=tie(knotAt,.5545,.004);
  cord([[add(k0,[0,0,-.0075]),out],[add(k0,[0,0,0]),out],[add(k0,[0,0,.0075]),out]],.0066,max(4,T.tube),false,yarn.twine,.8);
  if(T.tails)for(const [da,len,sway] of [[-7,.062,.012],[6,.048,-.009]]){
   const path=[];
   for(let k=0;k<=5;k++){
    const t=k/5,a=knotAt+da*t+sway*400*t*t,z=.5545-len*t;
    const r=shell(a,z,T.pleats)*(1+.02*(1-t))+.0045+.01*(1-t)*(1-t),c=cos(a*rad),s=sin(a*rad);
    path.push([[r*c,axisY+r*s,z],[c,s,.3]]);
   }
   cord(path,.0026,4,false,yarn.twine,.84);
  }
 }
 if(T.tag){
  // The carrier's card on a short string, lying on the front shoulder.
  const a=-67,surface=z=>{const r=shell(a,z,T.pleats);return [r*cos(a*rad),axisY+r*sin(a*rad),z]};
  const top=surface(.497),low=surface(.43),down=unit(sub(low,top));
  const side=unit(cross(down,[cos(a*rad),sin(a*rad),0])),out=unit(cross(side,down));
  const at=(x,y,lift)=>add(add(add(top,down,y),side,x),out,.0065+lift);
  const w=.021,h=.066,band=.045;
  const tagQuad=(y0,y1,cloth,light)=>{
   const ids=[[-w,y0],[w,y0],[w,y1],[-w,y1]].map(([x,y])=>vertex(at(x,y,.004*y/h),out,cloth,light,.3+x,.3+y));
   quad(ids[0],ids[1],ids[2],ids[3]);
  };
  tagQuad(0,band,yarn.card,.9);tagQuad(band,h,yarn[M.lead],.88);
  if(tier<2){
   const [k0,o]=tie(knotAt,.5545,.004);
   cord([[k0,o],[add(k0,[.004,-.006,-.022]),o],[at(0,.004,.001),out]],.0016,3,false,yarn.twine,.8);
  }
 }
 const n=words.length/8;
 if(n>65534)throw Error('Sack too fine');
 return {words:new Uint16Array(words),index:new Uint16Array(index),n,f:index.length/3,outside,columns:C,rows:G};
}
