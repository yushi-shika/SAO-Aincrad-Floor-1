// Section model, measured in metres. All pigment is in linear light.
// The animal is modelled in the round, including the backs of the ears,
// the folds under the feet and the narrow dark stripe on top of the tail.
import * as T from '../../../work/node_modules/three/build/three.module.js';
import {hip,ribs,neck,head,jaw,nose,tail,ear,eye,limb,sprig} from './wildwood-rig.js';
const {sin,cos,hypot,abs,max,min,PI,sqrt,floor}=Math,TAU=2*PI;
const white=[.86,.745,.565],flax=[.661,.472,.252],gold=[.436,.213,.075],reed=[.316,.154,.055];
const ochre=[.465,.165,.051],pelt=[.201,.092,.036],umber=[.113,.046,.022],black=[.021,.012,.012];
const shell=[.514,.167,.131],bark=[.153,.059,.039],coal=[.01,.006,.007],moss=[.296,.204,.124];
const dye=(a,t)=>[a[0]*t,a[1]*t,a[2]*t];
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const add=(a,b,t=1)=>a.map((v,i)=>v+b[i]*t);
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=a=>dye(a,1/max(.0000001,hypot(...a)));
const smooth=(a,b,t)=>{t=min(1,max(0,(t-a)/(b-a)));return t*t*(3-2*t)};
const lower=(i,j)=>mix(flax,white,.437-.32*j+.144*i);
function modelling(){
 const pos=[],normal=[],colour=[],skin=[],index=[],guards=[],middle=[],far=[];
 let seed=75931;
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 function vertex(p,n,c,b,m=0){
  pos.push(...p);normal.push(...n);colour.push(...c,m);
  if(typeof b==='number')skin.push(b,b,0);else skin.push(...b);
  return pos.length/3-1;
 }
 // Axial and circumferential tangents are measured on the final surface,
 // including the cups and ridges, before assigning a smooth normal.
 function rings(rows,paint,part,material=0,reverse=false,fur=0){
  const L=rows.length,N=rows[0].length,start=pos.length/3;
  // Reuse sections, joints, pigments and normals in all three ranges.
  // Only the index stream changes. At a distance the fine whiskers,
  // toes and follicles already project to a fraction of one pixel.
  function sample(out,step,sides){
   for(let a=0;a<L-1;a+=step){
    const i=start+a*N,k=start+min(L-1,a+step)*N;
    let u=0;
    for(let j=1;j<=sides;j++){
     const v=Math.round(N*j/sides)%N;
     out.push(i+u,k+u,k+v,i+u,k+v,i+v);u=v;
    }
   }
  }
  if(N>=9){
   sample(middle,2,max(6,Math.round(N*.61)));
   if(material!==3&&part!==jaw&&part!==nose)sample(far,3,max(5,Math.round(N*.342)));
  }
  for(let i=0;i<L;i++)for(let j=0;j<N;j++){
   const p=rows[i][j],lo=rows[max(0,i-1)][j],hi=rows[min(i+1,L-1)][j];
   const side=sub(rows[i][(j+1)%N],rows[i][(j+N-1)%N]),forward=sub(hi,lo);
   const n=material===1&&i<=8?unit([p[0]/.021,1,p[2]/.0182]):
    unit(reverse?cross(side,forward):cross(forward,side));
   const t=TAU*j/N,f=i/(L-1);
   const c=typeof paint==='function'?paint(f,sin(t),cos(t),p,i,j):paint;
   const b=typeof part==='function'?part(p,f):part;
   const k=vertex(p,n,c,b,material),r=start+i*N+(j+1)%N;
   if(i)index.push(k-N,k,r,k-N,r,r-N);
   if(!fur||!i||i===L-1||n[2]<-.77||b===head&&p[1]>.011&&p[1]<.081&&abs(p[0])>.029)continue;
   // A few uneven guard hairs break the otherwise smooth edges. Lay
   // them along the coat and let both roots share the underlying skin.
   const tufts=1+floor(rnd()*fur);
   for(let g=0;g<tufts;g++){
    const u=.66*rnd()-.33,v=.78*rnd()-.39;
    const a=add(add(p,side,u*.5),forward,v*.5);
    const tangent=unit(forward),width=.00017+rnd()*.00067;
    const w=dye(unit(side),width);
    const d=add(add(a,tangent,-(.0041+rnd()*.0096)),n,.0011+rnd()*.0021);
    const bright=rnd();
    const col=bright<.324?mix(c,black,.414):bright<.637?dye(c,.94):mix(c,flax,.287+.28*rnd());
    guards.push([add(a,n,-.00091),d,w,n,col,b]);
   }
  }
 }
 // [y, z, lateral radius, vertical radius, optional lateral centre]
 function shape(part,profile,paint,N=12,material=0,refine=false,fur=0){
  const line=[];
  for(let i=0;i<profile.length;i++){
   const b=profile[i];line.push(b);
   if(!refine||i===profile.length-1)continue;
   const a=profile[max(i-1,0)],c=profile[i+1],d=profile[min(i+2,profile.length-1)];
   line.push(b.map((v,j)=>(9*(v+c[j])-a[j]-d[j])/16));
  }
  const rows=line.map(([y,z,w,h,x=0])=>Array.from({length:N},(_,j)=>{
   const t=TAU*j/N;
   return [x+cos(t)*max(.000008,w),y,z+sin(t)*max(.000008,h)];
  }));
  rings(rows,paint,part,material,false,fur);
 }
 function oval(b,x,y,z,w,l,h,paint,n=9,material=0){
  shape(b,[-1,-.8,-.38,.102,.576,.87,1].map(t=>{
   const r=sqrt(max(.00009,1-t*t));
   return [y+l*t,z,w*r,h*r,x];
  }),paint,n,material);
 }
 // Tubes are tapered, with independent radii at each control point.
 function stroke(b,path,r,paint,n=5,material=3){
  const rows=path.map((p,i)=>{
   const f=unit(sub(path[min(path.length-1,i+1)],path[max(0,i-1)]));
   const side=unit(cross(f,abs(f[2])>.99?[0,1,0]:[0,0,1])),up=cross(side,f);
   return Array.from({length:n},(_,j)=>add(add(p,side,r[i]*cos(TAU*j/n)),up,r[i]*sin(TAU*j/n)));
  });
  rings(rows,paint,b,material);
 }
 function finish(){
  for(const [a,d,w,n,c,b] of guards){
   const i=vertex(add(a,w,-1),n,dye(c,.61),b,4);
   vertex(add(a,w),n,c,b,4);vertex(d,n,dye(c,1.18),b,4);index.push(i,i+1,i+2);
  }
  const g=new T.BufferGeometry();
  for(const [name,array,n] of [['position',pos,3],['normal',normal,3],['pigment',colour,4],['bind',skin,3]]){
   g.setAttribute(name,new T.Float32BufferAttribute(array,n));
  }
  g.userData.ranges=[[0,index.length],[index.length,middle.length],[index.length+middle.length,far.length]];
  g.setIndex(index.concat(middle,far));g.setDrawRange(0,index.length);return g;
 }
 return {shape,rings,oval,stroke,finish,rnd};
}

function trunk({shape}){
 // The dorsal saddle is darker than the flanks. The pale underside runs
 // through into the throat and the insides of all four limbs.
 function saddle(t,z,x,p){
  const brindle=.47+.28*sin(p[1]*106.+x*7.4)+.16*sin(p[1]*304.-x*14.2);
  const flank=mix(ochre,reed,.42+.21*cos(p[1]*41.+z*4.5));
  const dark=mix(umber,moss,.153+.68*brindle);
  let c=mix(flank,dark,smooth(.018,.823,z+.144*sin(4.*x+18.*p[1])));
  c=mix(c,white,1.-smooth(-.84,-.459,z-.152*cos(13.*p[1])));
  return dye(c,(.793+.287*brindle)*(.77+.23*smooth(-.12,.04,p[1])));
 }
 // One unbroken surface up to the chin. Start the neck weights behind
 // the shoulder so the upper rings never fold when the head comes up.
 shape(p=>p[1]<.037?[hip,ribs,smooth(-.13,.037,p[1])]:[ribs,neck,smooth(.037,.196,p[1])],[
  [-.235,-.006,.001,.001],[-.229,-.003,.034,.043],[-.21,.006,.058,.076],
  [-.175,.014,.078,.094],[-.123,.018,.085,.104],[-.067,.017,.083,.104],
  [-.014,.012,.077,.095],[.043,.001,.074,.089],[.087,-.004,.07,.087],
  [.114,.001,.069,.084],[.141,.004,.065,.076],[.168,.007,.061,.069],
  [.189,.006,.057,.06],[.21,.008,.051,.052],[.23,.01,.038,.036],[.241,.011,.012,.01]
 ],saddle,22,0,true,3);
 shape(tail,[
  [-.097,-.008,.001,.001],[-.09,-.005,.013,.016],[-.077,-.002,.024,.026],
  [-.055,0,.03,.033],[-.027,.002,.029,.031],[-.002,0,.02,.021],[.012,0,.009,.012]
 ],(t,z,x)=>mix(white,mix(black,pelt,t*.7),smooth(.145,.384,z+.06*cos(t*19))*smooth(.02,.27,t)),14,0,true,2);
}

function face({shape,oval,stroke}){
 shape(head,[
  [-.059,.003,.001,.002],[-.055,.006,.02,.025],[-.042,.007,.038,.041],[-.024,.008,.05,.053],
  [0,.006,.056,.059],[.022,.001,.057,.059],[.041,-.003,.053,.054],[.061,-.009,.05,.046],
  [.079,-.011,.042,.035],[.097,-.015,.035,.026],[.114,-.018,.023,.018],[.121,-.019,.009,.009]
 ],(t,z,x,p)=>{
   const brow=smooth(-.19,.53,z);
   const muzzle=smooth(.063,.118,p[1]);
   const cap=mix(gold,pelt,brow*(.6+.31*cos(8.6*x)));
   const pale=max(.91*muzzle*(1.-smooth(-.39,.63,z)),1-smooth(-.82,-.454,z));
   const c=mix(mix(cap,reed,muzzle*.63),white,pale);
   return dye(c,.973+.077*sin(17.6*x+p[1]*167));
 },22,5,true,2);
 // The jaw opens on an oblique stroke. The two paler whisker pads stay
 // with the nose, leaving a fine philtrum in the middle of the muzzle.
 oval(jaw,0,.083,-.04,.031,.033,.0142,dye(white,.86),12);
 for(const s of [-1,1]){
  oval(nose,s*.0149,.0973,-.029,.021,.0242,.0165,(i,v)=>mix(flax,white,.75-.23*v),12);
  stroke(jaw,[[0,.1175,-.037],[s*.006,.1167,-.04],[s*.012,.115,-.0415],[s*.022,.105,-.043]],
   [.00078,.00115,.00084,.00022],umber);
 }
 shape(nose,[[.111,-.017,.006,.003],[.1161,-.017,.011,.005],[.122,-.017,.012,.007],
              [.125,-.017,.0078,.0058],[.126,-.018,.0005,.0003]],
  (t,z)=>mix([.153,.049,.026],[.396,.154,.117],smooth(-.71,.43,z)),12,3,true);
 stroke(nose,[[0,.125,-.019],[0,.124,-.024],[0,.121,-.032],[0,.1176,-.038]],
  [.00093,.00071,.0007,.001],umber);
 for(const s of [-1,1]){
  stroke(nose,[[.0017*s,.125,-.021],[.005*s,.1247,-.0182],[.0091*s,.1234,-.0159],[.0114*s,.1223,-.0151]],
    [.0009,.00163,.00122,.00028],black);
 }
}
function ears({rings}){
 for(let j=0;j<2;j++){
  const s=2*j-1;
  const stations=[
   [-.012,.007,.007],[0,.012,.01],[.014,.014,.011],[.034,.0178,.013],
   [.056,.021,.0135],[.079,.0225,.013],[.103,.0209,.0115],[.12,.017,.009],
   [.129,.0141,.0076],[.137,.0091,.0059],[.142,.0052,.0037],[.144,.00045,.00031]
  ];
  const rows=stations.map(([z,w,h])=>Array.from({length:20},(_,k)=>{
   const u=cos(TAU*k/20),v=sin(TAU*k/20),t=z/.144;
   const curl=.008*sin(t*PI)-.004*t*t;
   // A concave concha, rolled leading lip and convex, darker outer back.
   const cup=v>0?v*(1-1.398*v*v)*h:h*v;
   return [w*u+.0033*s*sin(4.51*t),curl+cup-.104*u*s*h,z];
  }));
  rings(rows,(t,v,u,p)=>{
   const blackTip=smooth(.104,.129,p[2]+.0038*cos(u*6.7));
   const outer=mix(moss,reed,.5+.35*v);
   const rose=mix(bark,shell,.34+.58*smooth(.012,.06,p[2])+.054*cos(15*u));
   let colour=mix(outer,rose,smooth(.12,.61,v));
   colour=mix(colour,white,smooth(.59,.878,abs(u))*(.41+.59*smooth(-.209,.267,v)));
   return mix(colour,mix(black,umber,.06+.18*t),blackTip);
  },ear+j,2,true);
 }
}
function gaze({rings}){
 for(let j=0;j<2;j++){
  // Concentric almond-shaped loops form a convex cornea, amber iris,
  // narrow lid, light eyebrow and a dark tear duct. Sky reflections
  // travel over the cornea as the visitor moves.
  const s=j*2-1;
  const iris=[.178,.065,.018],glow=[.487,.219,.044],pupil=[.004,.002,.003];
  const rim=[[.001,.0079],[.412,.0071],[.632,.0063],[.684,.00612],[.731,.0058],
    [.807,.0049],[.89,.0043],[.962,.0036],[1.,.0031],[1.116,.0028],
    [1.218,.0015],[1.296,-.0028],[1.348,-.0078]];
  const rows=rim.map(([r,d])=>Array.from({length:24},(_,i)=>{
   const u=cos(i*TAU/24),v=sin(i*TAU/24);
   return [.0153*r*u,d-.00127*u*u*r*r+.0003*s*r*u,.0131*r*v*(1-.284*u*u)-.00113*s*u*r];
  }));
  rings(rows,(t,v,u,p,k)=>{
   if(k<4)return pupil;
   if(k<7)return dye(mix(iris,glow,k===6?.17:.73),(.653-.459*v)*(.913+.146*sin(29*u)));
   if(k<=9)return k<9?coal:black;
   if(k===10)return mix(moss,pelt,.477);
   return dye(mix(reed,flax,.481),.782+.142*v);
  },eye+j,1,true);
 }
}
function feet({shape,oval}){
 for(let j=0;j<2;j++){
  const k=limb+7*j,s=2*j-1;
  shape(k,[
   [-.09,.003,.001,.001],[-.078,.004,.025,.039],[-.057,.005,.04,.06],
   [-.019,.006,.045,.075],[.018,.005,.0465,.075],[.057,.001,.045,.069],
   [.093,-.001,.041,.048],[.118,0,.029,.033],[.14,0,.016,.018],[.145,0,.001,.001]
  ],(t,z,x)=>dye(mix(mix(pelt,reed,smooth(.12,.56,t)),flax,smooth(.8,.985,t)),.847+.171*x*s+.06*cos(t*25)),15,0,true,1);
  shape(k+1,[[-.021,0,.005,.008],[0,0,.026,.032],[.031,.003,.028,.029],
    [.067,.004,.022,.023],[.103,.003,.015,.017],[.137,0,.0135,.013],[.15,0,.002,.001]],(t,z)=>mix(reed,flax,.733*t*t),10);
  const hock=mix(reed,flax,.72);
  shape(k+2,[[-.012,0,.003,.003],[-.006,.001,.0115,.011],[0,0,.0134,.0125],
    [.017,.001,.0132,.0124],[.035,.001,.0122,.0124],[.061,.001,.0124,.011],
    [.093,0,.014,.011],[.118,0,.014,.0094],[.129,0,.004,.002]],
    (t,z)=>mix(hock,white,smooth(.055,.83,t)*(.677-.103*z)),12);
  shape(k+4,[[-.038,0,.004,.01],[0,0,.031,.036],[.03,.001,.03,.033],
    [.057,.002,.026,.026],[.081,0,.021,.02],[.093,0,.017,.018],[.104,0,.004,.006]],
    (t,z,x)=>mix(reed,white,smooth(-.16,.53,t)*(.735-.142*x*s)),12);
  shape(k+5,[[-.019,0,.001,.002],[0,0,.018,.018],[.024,.001,.018,.017],
    [.039,.002,.0157,.016],[.077,.002,.012,.014],[.106,0,.0116,.012],
    [.114,0,.011,.011],[.124,0,.004,.004]],
    (t,z,x)=>mix(mix(flax,white,.583-.19*z),reed,.453*sin(t*PI)*(.628+.372*x*s)),12);
  for(const hand of [false,true]){
   const b=k+(hand?6:3);
   shape(b,[[hand?-.058:-.038,.009,.004,.004],[hand?-.054:-.033,.009,.009,.009],
     [hand?-.047:-.027,.008,.0135,.013],[hand?-.035:-.02,.005,.0143,.013],
     [-.013,.003,.0152,.012],[-.005,.001,.016,.011],[.008,0,.0161,.01],
     [.018,-.001,.011,.008],[.023,-.001,.004,.004]],lower,12);
   for(let i=0;i<4;i++){
    const l=(i-1.5)*.00783,front=.0173-abs(l)*.32;
    oval(b,l,front,-.003,.00481,.0113,.00783,dye(white,.71+.13*cos(i)),6);
   }
  }
 }
}
function details({stroke,oval,rnd}){
 stroke(sprig,[[0,0,0],[.018,.004,-.001],[.032,.008,.003],[.05,.008,.006],[.059,.009,.003]],
  [.0011,.00191,.00252,.00173,.0001],[.143,.221,.027],4);
 stroke(sprig,[[0,0,0],[-.008,.003,-.0011],[-.02,.003,-.0019],[-.035,.003,-.011]],
  [.0012,.002,.0018,.0001],[.197,.248,.027],4);
 for(const s of [-1,1]){
  // Small soft follicles lead into a fan of curved, tapering vibrissae.
  for(let i=0;i<10;i++){
   const t=i/9,z=-.036+.016*t+.0028*(i%2),x=s*(.023+.0036*sin(i*4.)),
    y=.0973+.0233*sqrt(max(.01,1-((abs(x)-.0149)/.021)**2-((z+.029)/.0165)**2)),
    length=.047+.027*rnd(),w=.5+.444*rnd();
   const dz=(t-.441)*.041;
   const p=[[x,y,z],[x+s*.014,y+.0025,z+.0051+dz*.36],
    [x+s*.035,y-.0035,z+.0062+dz*.64],[x+s*length*.82,y-.008,z+.0056+dz*.85],[x+s*length,y-.012-.024*rnd(),z+dz]];
   oval(nose,x,y-.0015,z,.00136,.0015,.00147,dye(umber,.786),5,3);
   stroke(nose,p,[.00052,.00047,.000337,.000236,.000056],i%3?dye(white,w*1.25):dye(pelt,.59),4);
  }
  for(let j=0;j<2;j++)stroke(head,[[s*.041,.034,.036],[s*.052,.047,.044],[s*(.069+j*.014),.061,.052+j*.011]],
    [.00064,.00042,.000053],dye(flax,.84),4);
  for(const k of [limb+(s+1)*3.5+3,limb+(s+1)*3.5+6])for(let i=0;i<4;i++){
   const x=(i-1.5)*.00783,y=.022-abs(x)*.32;
   stroke(k,[[x,y,-.003],[x,y+.006,-.004],[x,y+.01,-.007]],[.00212,.00146,.0002],dye(bark,.8),5);
  }
 }
}
export function hareCoat(){
 const m=modelling();
 trunk(m);face(m);ears(m);gaze(m);feet(m);details(m);
 return m.finish();
}
