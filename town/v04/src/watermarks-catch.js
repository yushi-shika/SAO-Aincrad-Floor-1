// A catch passes from the round creel to the balance, then into the
// shallow travelling boxes. The cart is propped up for loading.
import {colors as C,lod,sides,tau,seat,grade,lathe,line,hoop,sag,strip,hamper,sunset,shoe} from './watermarks-kit.js';
const {sin,cos,PI,abs,max}=Math;
const back=['iron','#335464'],flank=['brass','#9fb2ad'],belly=['linen','#e2ddc7'],fin=['linen','#924830'];
const ice=['jewel','#9ebabc'],eye=['iron','#111822'],packing=['linen','#b7b887'];

function fish(k,x,y,z,L,turn){
 const f=k.frame(x,y,z,turn),fine=k.detail===2;
 if(!fine){k.ellipsoid(x,y,z,L*.455,L*.126,L*.081,flank,6,3,turn);return}
 // The fish are laid on their sides. A deeper shoulder, fine caudal
 // peduncle and forked tail keep the outline legible across a full basket.
 const body=[[-.321,.023],[-.218,.078],[-.011,.115],[.178,.129],[.301,.113],[.373,.097],[.459,.046],[.486,.008]];
 const p=(i,a)=>[L*body[i][0],L*(body[i][1]*cos(a)+.011*sin(i)),L*.627*body[i][1]*sin(a)];
 const v=(x,y,z)=>[L*x,L*y,L*z];
 for(let i=1;i<body.length;i++)for(let j=0;j<10;j++){
  const a=tau*j/10,b=tau*(j+1)/10;
  const m=cos((a+b)/2)>.51?back:cos((a+b)/2)<-.538?belly:i===5?ice:flank;
  strip(f,p(i-1,a),p(i,a),p(i,b),p(i-1,b),m);
 }
 for(const s of sides){
  const root=v(-.276,0,.014);
  const tip=v(-.513,s*.129,.016);
  f.face([root,v(-.317,s*.023,.001),tip],back);
  f.face([root,tip,v(-.441,0,.009)],fin);
  f.face([tip,v(-.441,0,.009),v(-.524,s*.071,.003)],fin);
  f.face([v(-.035,-s*.038,.051),v(-.16,-s*.178,.046),v(.145,-s*.086,.062)],s>0?fin:back);
 }
 f.face([v(-.123,.015,.071),v(.113,.071,.066),v(.137,-.012,.083)],back);
 f.face([v(.144,.054,.087),v(.231,-.087,.057),v(.263,.032,.079)],ice);
 line(f,[v(.291,.089,.052),v(.262,.029,.079),v(.281,-.046,.071),v(.338,-.098,.023)],.004,C.brown,4);
 f.post(L*.375,L*.024,L*.054,.006,L*.033,C.brass,8);
 f.post(L*.375,L*.024,L*.054+.005,.005,L*.019,eye,8);
 f.post(L*.381,L*.018,L*.054+.01,.002,L*.006,C.salt,5);
 for(let i=0;i<8;i++){
  const x=-.199+i*.044,y=.032+.012*sin(i*.62),z=.041+.035*sin((i+1)/10*PI*.713);
  f.face([v(x,y,z),v(x+.017,y+.023,z-.003),v(x+.036,y,z+.001)],C.salt);
 }
}
function loaded(k,x,y,z,r,h,tag=true){
 const a=k.frame(x,y,z);
 hamper(a,0,0,0,r,h);
 if(!a.detail)return;
 if(k.detail===2){
  a.post(0,0,h*.77,h*.093,r*.91,packing,20,r*.927);
  // Crushed ice and short blades of wet packing fill the dim gaps under
  // each layer. The upper fish sit across one another at the centre.
  for(let i=0;i<44;i++){
   const angle=i*2.39996,w=Math.sqrt((i+.5)/44)*r*.774;
   const dx=w*cos(angle),dy=w*sin(angle);
   a.ellipsoid(dx,dy,h-.087+.016*sin(i*3.721),.082,.059,.045,i%3?ice:C.salt,5,3,-angle);
   const u=r*.945*cos(angle),v=r*.945*sin(angle);
   a.face([[u,v,h-.063],[dx+.049,dy+.07,h-.077],[dx-.048,dy-.024,h-.084]],i%2?packing:C.flax);
  }
 }
 for(let i=-2;i<=2;i++){
  const y=i*r*.329,len=(i%2?.136:.042)+(1.375-.214*abs(i))*r;
  fish(a,.023*sin(i*4.213),y,h-.022+.038*cos(i*.97),len,i%2?PI-.211+.071*i:.179-.087*i);
 }
 if(tag&&k.detail===2){
  a.rod([0,-r+.039,h*.611],[0,-r-.048,h*.611],r*.181,C.deep,16);
  sunset(a,0,-r-.052,h*.604,r*.154,C.rim,C.salt);
 }
}
function trays(k){
 const fine=k.detail===2;
 for(const t of sides){
  const f=k.frame(t*.596,0,0,.023*t);
  f.box(0,0,0,1.143,1.321,.103,C.old);
  for(const s of sides){
   f.box(s*.553,0,.093,.059,1.32,.224,C.pine);
   f.box(0,s*.636,.093,1.063,.055,.226,C.ash);
   if(fine){
    f.box(s*.437,0,.301,.046,1.344,.034,C.barkCord);
    for(const b of sides)f.rod([s*.478,b*.647,.243],[s*.478,b*.678,.243],.021,C.redIron,6);
   }
  }
  f.box(0,0,.102,1.057,1.194,.113,C.flax);
  if(!k.detail)continue;
  for(let i=0;i<5;i++){
   if(t<0&&i>2)continue;
   fish(f,.088*sin(4.347*i+t),-.448+.226*i,.291+.018*cos(i),.804+.075*sin(i*1.947),i%2?PI+.082*i-.21:-.13+.057*i);
  }
  if(t<0){
   // The wet covering sags between ties and falls over the back rail.
   const cloth=(i,j)=>{
    const x=(i/12-.5)*1.221,y=.104+j*.089;
    return [x,y+.037*sin(5*x),.396+.02*cos(i*2.8+j*.223)-.071*x*x-.046*max(0,j-6)**2];
   };
   for(let i=0;i<12;i++)for(let j=0;j<8;j++)strip(f,cloth(i,j),cloth(i+1,j),cloth(i+1,j+1),cloth(i,j+1),i===1||i===10?C.red:C.blue);
  }
 }
}

function spokeWheel(k,x,y,z,r){
 const n=lod(k,8,14,28),fine=k.detail===2;
 if(!k.detail){
  for(let i=0;i<n;i++){
   const p=(j,s)=>[x+s*r*cos(tau*j/n),y,z+s*r*sin(tau*j/n)];
   k.face([p(i,.767),p(i,1),p(i+1,1),p(i+1,.767)],C.iron);
   if(i%2===0)k.face([[x,y,z],p(i-.157,.877),p(i+.157,.877)],C.old);
  }
  return;
 }
 const section=fine?
  [[-.067,r-.117],[-.074,r-.037,C.oak],[-.081,r-.027,C.brown],[-.076,r,C.iron],[.077,r,C.iron],
   [.081,r-.027,C.brown],[.072,r-.037,C.oak],[.068,r-.117,C.oak],[-.067,r-.117,C.ash]]:
  [[-.073,r-.103],[-.073,r,C.oak],[.073,r,C.iron],[.073,r-.103,C.oak],[-.073,r-.103,C.pine]];
 lathe(k,x,y,z,section,n,'y');
 for(let i=0;i<10;i++){
  const t=i*tau/10+.188,u=cos(t),v=sin(t);
  const p=(q,b)=>[x+u*q,y+b,z+v*q];
  k.beam(p(.098,0),p(r-.079,0),.056,.067,i===2?C.ash:C.oak);
  if(fine)k.rod(p(r-.066,-.084),p(r-.066,.084),.021,C.brown,6);
 }
 lathe(k,x,y,z,[[-.189,0],[-.189,.081,C.iron],[-.151,.124,C.brown],[-.082,.151,C.pine],[.111,.151,C.oak],[.177,.109,C.brown],[.177,0,C.iron]],fine?14:8,'y');
}
function handcart(k){
 const [lo,hi]=grade(k,-.28,0,2.858,2.102),z=hi+.709;
 const deck=z+.187,axle=-.323;
 k.block(-.198,0,2.705,1.598);
 k.block(1.464,0,.184,1.457);
 for(const s of sides){
  const y=s*.927;
  k.block(axle,y,1.597,.338);
  k.block(1.907,.581*s,2.477,.158,-s*.059);
  const r=z-k.g(axle,y);
  spokeWheel(k,axle,y,z,r);
  const back=[-1.413,.481*s,deck-.092],end=[3.108,.669*s,deck-.239];
  k.beam(back,end,.121,.152,C.bark);
  k.box(-.177,s*.765,deck+.021,2.652,.062,.271,C.lake);
  const a=k.g(1.379,.603*s);
  k.beam([1.379,.603*s,a-.054],[1.143,.582*s,deck-.118],.108,.113,C.oak);
  if(!k.detail)continue;
  k.rod([2.857,.659*s,deck-.226],[3.177,.669*s,deck-.241],.094,C.hemp,8);
  k.box(-.177,s*.786,deck+.287,2.713,.099,.046,C.ash);
  for(const v of [-1.429,-.166,1.074]){
   k.box(v,s*.772,deck-.135,.111,.097,.561,C.old);
   if(k.detail===2)k.rod([v,s*.788,deck+.163],[v,s*.842,deck+.163],.031,C.brass,7);
  }
 }
 k.rod([axle,-1.161,z],[axle,1.161,z],.106,C.old,lod(k,4,8,12));
 k.box(-.18,0,deck-.05,2.674,1.603,.12,C.pine);
 if(!k.detail){k.box(-.18,0,deck+.064,2.42,1.326,.332,C.ash);return}
 trays(k.frame(-.168,0,deck+.071));
 for(const t of sides){
  for(let i=0;i<3;i++)k.box(t*1.329-.191,0,deck+.063+i*.124,.066,1.571,.11,i===2?C.brick:C.pine);
 }
 if(k.detail===2){
  for(const s of sides){
   const y=s*.666;
   for(let i=0;i<8;i++)k.rod([2.836+i*.037,y,deck-.221],[2.866+i*.037,y,deck-.221],.099,i===2?C.red:C.hemp,9);
  }
  // An oiled rain apron lies rolled on the shafts, tied down at both ends.
  k.rod([1.468,-.707,deck-.031],[1.468,.718,deck-.031],.093,C.blue,12);
  for(const s of sides)hoop(k,1.468,.562*s,deck-.068,.138,.166,.019,C.cord,'y',12);
  k.rod([.596,-.773,deck+.154],[.596,-.824,deck+.154],.097,C.brown,16);
  sunset(k,.596,-.831,deck+.153,.083,C.ochre,C.salt);
 }
}

// Unequal arms, an unloaded set of spare weights and a loaded sling.
function scale(k){
 const fine=k.detail===2,x=-1.849;
 k.block(x,0,.756,.821);
 k.block(x-.385,.235,1.511,1.016);
 k.circle(-.516,0,.667);k.circle(1.362,0,.466);
 shoe(k,x,0,4.648,.416,.396,C.bark);
 const foot=[x-1.032,.461,k.g(x-1.032,.461)-.091];
 k.beam(foot,[x,.083,2.77],.291,.28,C.old);
 k.beam([x-.472,0,3.659],[1.534,0,4.159],.302,.309,C.oak);
 k.beam([x+.065,0,1.97],[-.474,0,3.904],.214,.202,C.bark);
 const lift=[.181,0,3.957],pivot=[.181,0,2.984];
 k.rod(lift,pivot,.041,C.iron,lod(k,4,6,8));
 const arm=t=>[t,0,pivot[2]+.116*(t-pivot[0])];
 k.beam(arm(-.85),arm(1.681),.101,.124,C.brown);
 const basket=[-.516,0,.735],weights=[1.362,0,1.045];
 if(!k.detail){
  k.post(x,0,4.63,.436,.172,C.brass,5,.053);
  k.post(...basket,.684,.42,C.hemp,7,.581);
  k.post(...weights,.411,.37,C.brown,6,.239);
  for(const [a,b,z] of [basket,weights])for(const t of sides){
   k.face([arm(a),[a+t*.451,b,z+.169],[a+t*.371,b,z+.162]],C.hemp);
  }
  return;
 }
 for(const a of [x-.226,x+.254,.18,1.282]){
  const top=3.659+(a-x+.472)*.5/(1.534-x+.472);
  k.box(a,0,top-.186,.144,.347,.384,C.brown);
  k.rod([a,-.196,top],[a,.198,top],.042,C.brass,7);
 }
 for(const h of [.741,1.965,3.262,4.393])k.box(x,0,h,.456,.436,.116,C.iron);
 k.post(x,0,4.631,.152,.305,C.patina,8,.096);
 k.post(x,0,4.783,.263,.069,C.brass,8,.017);
 k.ellipsoid(x,0,5.027,.106,.106,.123,C.brass,8,4);
 sag(k,[x,0,4.517],[1.441,0,4.213],.027,.097,C.hemp);
 // Trunnion, two split straps and an unpainted pointer hanging over an arc.
 for(const s of sides)k.beam([.181,.081*s,3.493],[.181,.081*s,2.947],.041,.046,C.iron);
 k.rod([.181,-.162,2.984],[.181,.164,2.984],.096,C.brass,12);
 k.rod([.181,-.183,2.984],[.181,-.15,2.984],.052,C.deep,8);
 const left=arm(basket[0]),right=arm(weights[0]);
 for(const p of [left,right]){
  k.post(p[0],0,p[2]-.182,.249,.034,C.iron,8);
  hoop(k,p[0],0,p[2]-.217,.069,.099,.021,C.brown,'y',fine?14:7);
 }
 loaded(k,...basket,.54,.646);
 const [u,v,w]=weights;
 lathe(k,u,v,w,[[-.105,0],[-.093,.244,C.brown],[0,.438,C.bronze],[.059,.461,C.brass],[.059,.421,C.brass],[-.04,.205,C.brown],[-.039,0,C.brown]],fine?18:8);
 for(let j=0;j<3;j++){
  const r=.235-j*.051,h=w-.015+j*.137;
  k.post(u,v,h,.137,r,C.iron,fine?12:6,r*.884);
  if(fine)k.post(u,v,h+.112,.021,r*.928,C.brass,12);
 }
 if(fine)hoop(k,u,v,w+.439,.067,.069,.017,C.brown);
 for(const t of sides){
  for(const s of sides){
   k.rod([left[0],0,left[2]-.262],[left[0]+s*.487,t*.177,basket[2]+.715],.019,C.hemp,5);
   const d=[u+s*.334,v+t*.285,w+.047];
   k.rod([u,0,right[2]-.272],d,.014,C.iron,5);
   if(fine)hoop(k,...d,.031,.047,.01,C.brass);
  }
 }
 if(!fine)return;
 for(let j=0;j<4;j++){
  k.rod([x-.212,-.221,3.742+.04*j],[x+.214,-.221,3.796+.04*j],.019,C.hemp,6);
 }
 const ring=(a,r,y)=>[.181+r*sin(a),y,2.984-r*cos(a)];
 for(let j=-10;j<10;j++){
  const a=.057*j,b=a+.057;
  k.face([ring(a,.402,.041),ring(b,.402,.041),ring(b,.326,.041),ring(a,.326,.041)],C.brown);
  k.rod(ring(a,.333,.033),ring(a,j%5?.367:.394,.033),.006,C.rim,4);
 }
 for(const s of sides)k.rod([.181,.045,2.98],ring(.56*s,.356,.046),.015,C.bronze,6);
 k.face([[.148,-.112,2.961],[.213,-.112,2.961],ring(.115,.425,-.112)],C.brass);
 for(let j=0;j<16;j++){
  const a=.348+.071*j,p=arm(a);
  k.box(a,-.054,p[2]-.021,.012,.011,j%4?.029:.071,C.rim);
 }
}

export function hook(k){
 scale(seat(k,-2.373,1.189,-.183));
 handcart(seat(k,3.132,.585,.625));
 // A second basket waits at the foot of the scale, on a separate worn skid.
 const a=seat(k,-4.105,-1.394,.169);
 a.circle(0,0,.636);
 const low=grade(a,0,0,.997,.835)[0],hi=grade(a,0,0,.997,.835)[1]+.061;
 a.post(0,0,low-.067,hi-low+.067,.521,C.old,lod(k,5,8,13));
 if(k.detail)loaded(a,0,0,hi,.551,.666,false);
 else a.post(0,0,hi,.666,.421,C.hemp,6,.551);
}
