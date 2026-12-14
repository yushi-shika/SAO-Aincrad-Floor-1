import {counterAt,inventory} from './counter-stock.js';
import {fountainSpouts} from './fountain-outlets.js';
import {pressChannel} from './press-channel.js';
import {pressBasket,pressCrateApples,pressTreeApple} from './press-fruit.js';
import {pressOrchardTree} from './press-orchard.js';
import {pressDriedApples} from './press-chip.js';
// The northern roads. Local +y follows the survey, a façade looks towards -y.
// Roadside cloth, the cloister rose and the gate lamps share an eight-ray motif.
const {PI,abs,sin,cos,hypot,ceil,min,max}=Math;
const tau=PI*2,half=PI/2,sides=[-1,1];
const chalk=['limestone','#deceb0'],honey=['sandstone','#b9956d'],ash=['basalt','#776b60'];
const smoke=['slate','#37424d'],malachite=['verdigris','#326462'],peacock=['teal','#215260'];
const night=['linen','#35476c'],madder=['linen','#a33c36'],saffron=['linen','#de9d43'],ivory=['linen','#f0dfbc'];
const spruce=['leaves','#2c5043'],sage=['leaves','#6d803b'],moss=['leaves','#45652e'];
const bloom=['linen','#ce4059'],peach=['linen','#f48b76'],pink=['linen','#ffcbc0'];
const umber=['oak','#603927'],ironwood=['walnut','#412e27'],flax=['wood','#c08d56'];
const ground=(k,x,y,t=0)=>k.frame(x,y,k.g(x,y),t);
const mix=(a,b,t)=>a+(b-a)*t;
const at=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));

function panel(k,x,y,z,w,h,m){
 k.face([[x-w/2,y,z],[x+w/2,y,z],[x+w/2,y,z+h],[x-w/2,y,z+h]],m);
}
function strip(k,a,b,w,m){
 const p=b[0]-a[0],q=b[2]-a[2],l=w/(2*hypot(p,q));
 const edge=(v,s)=>[v[0]+q*l*s,v[1],v[2]-p*l*s];
 k.face([edge(a,-1),edge(a,1),edge(b,1),edge(b,-1)],m);
}
// Extruded radial voussoirs. The opening is empty even when seen side-on.
function arch(k,x,y,z,r,width,depth,m,n=12,end=PI,start=0,key=false){
 function pt(a,l,d){return [x+l*cos(a),y+d,z+l*sin(a)]}
 for(let i=0;i<n;i++){
  const a=mix(start,end,i/n),b=mix(start,end,(i+1)/n);
  const crown=key&&i*2===n-1&&k.detail;
  const h=r+width*(crown?1.42:1),d=crown?-.065:0;
  const face=[pt(a,r,d),pt(a,h,d),pt(b,h,d),pt(b,r,d)];
  const col=crown?chalk:key&&k.detail===2&&i%3===1?honey:m;
  k.face(face,col);
  if(depth>0){
   const back=[pt(a,r,depth),pt(a,h,depth),pt(b,h,depth),pt(b,r,depth)];
   k.face(back,col);
   for(let j=0;j<4;j++){
    if(j%2===0&&!crown&&(j===0?i>0:i<n-1))continue;
    const t=(j+1)%4;
    k.face([face[j],face[t],back[t],back[j]],col);
   }
  }
 }
}
function roundel(k,x,y,z,r,m,n=16){
 k.face(Array.from({length:n},(_,i)=>[x+r*cos(tau*i/n),y,z+r*sin(tau*i/n)]),m);
}
function compass(k,x,y,z,r,field=peacock){
 const n=k.detail===2?24:12;
 roundel(k,x,y,z,r,field,n);
 if(!k.detail)return;
 arch(k,x,y-.012,z,r*.87,r*.13,0,'brass',n,tau);
 for(let i=0;i<8;i++){
  const a=i*PI/4;
  const p=(t,w,d)=>[x+r*(t*cos(a)-w*sin(a)),y-r*d-.018,z+r*(t*sin(a)+w*cos(a))];
  for(const s of sides)k.face([p(i%2?.55:.82,0,.03),p(.19,.112*s,.045),p(0,0,.2)],s>0?'gold':'copper');
 }
 if(k.detail===2){
  arch(k,x,y-.015,z,r*.73,r*.024,0,'gold',n,tau);
  k.rod([x,y-.01,z],[x,y-r*.23-.024,z],r*.1,'brass',8,r*.055);
 }
}
// Narrow, stitched strips turn under the rail and hang with shallow flutes.
// Generate the weave in the same surface, so it reads from either side.
function textile(k,x,y,z,w,h,cloth,trim=ivory,cut=false){
 const lod=k.detail;
 const n=lod===2?12:lod?6:4;
 const hem=t=>cut?.22*h*(1-abs(t*2-1)):.015*h*cos(2*PI*t);
 function pt(i,t){
  const u=i/n;
  return [x+w*(u-.5),y+w*(.034*cos(tau*u*2)+.018*cos(tau*u)),z-t*(h-hem(u))];
 }
 for(let i=0;i<n;i++){
  const p=(a,t)=>pt(i+a,t);
  const diamond=t=>Math.abs((t*4)%2-1);
  const row=(j,a)=>{
   const u=(i+a)/n;
   const d=diamond(u),s=lod===2?.11*d:0;
   return [0,.042,.066,.151,.175,.49-s,.535-s,.58-s,.797,.825,.91,.945,1][j];
  };
  const rows=lod===2?[0,1,2,3,4,5,6,7,8,9,10,11,12]:lod?[0,2,4,8,10,12]:[0,12];
  for(let j=1;j<rows.length;j++){
   const b=rows[j],a=rows[j-1];
   const m=lod===2?(i===0||i===n-1?(b%3===1?trim:cloth):b===6||b===7||b===2||b===11?trim:b===4||b===9?saffron:cloth):
    lod&&(b===4||b===10)?trim:cloth;
   k.face([p(0,row(a,0)),p(1,row(a,1)),p(1,row(b,1)),p(0,row(b,0))],m);
  }
  if(lod===2){
   const a=pt(i,1),b=pt(i+1,1);
   for(let j=0;j<2;j++){
    const A=at(a,b,.05+j*.5),B=at(a,b,.44+j*.5),l=.047+.025*sin(3.8*i+j);
    const C=at(B,A,.19),D=at(A,B,.19);C[2]-=l;D[2]-=l;
    k.face([A,B,C,D],j?trim:cloth);
   }
  }
 }
 if(lod!==2)return;
 // Work each star within a pair of folds. The stitches follow the actual
 // warp, including on the wider cloth on the inn's rail.
 const stitch=(i,level,size)=>{
  const r=min(w*.081,h*.098)*size;
  const point=(u,v)=>{
   const t=i+u*r*n/w,j=Math.floor(t),q=level+v*r/h;
   const p=at(pt(j,q),pt(j+1,q),t-j);
   p[1]-=.009;
   return p;
  };
  for(let j=0;j<8;j++){
   const a=j*PI/4,s=j%2?.621:1;
   for(const hand of sides)k.face([point(0,0),point(s*cos(a),s*sin(a)),point(.21*cos(a)-.16*hand*sin(a),.21*sin(a)+.16*hand*cos(a))],hand===1?trim:saffron);
  }
 };
 for(const i of [3,6,9])stitch(i,.686,i===6?1:.658);
 for(const i of [4,8])stitch(i,.281,.822);
}

// A polygonal lathe makes a single shell, including the folds under the rim.
// Rows are [z, radius, material of the band rising from here].
function turned(k,x,y,profile,n=12,angle=0){
 const circle=([z,r])=>Array.from({length:n},(_,i)=>[x+r*sin(angle+tau*i/n),y+r*cos(angle+tau*i/n),z]);
 let a=circle(profile[0]);
 for(let j=1;j<profile.length;j++){
  const b=circle(profile[j]);
  for(let i=0;i<n;i++){
   const t=(i+1)%n;
   k.face([a[i],a[t],b[t],b[i]],profile[j-1][2]);
  }
  a=b;
 }
}
function lamp(k,x,y,z,size=1){
 // z is the attachment eye of a six-sided hanging oil lantern.
 const s=size,n=k.detail===2?8:6;
 k.post(x,y,z-.17*s,.17*s,.027*s,'iron',6);
 k.post(x,y,z-.33*s,.19*s,.25*s,'copper',n,.049*s);
 k.post(x,y,z-.75*s,.45*s,.154*s,'amber',n,.209*s);
 k.post(x,y,z-.84*s,.1*s,.088*s,'brass',n,.204*s);
 if(!k.detail)return;
 k.post(x,y,z-.8*s,.064*s,.193*s,'iron',n);
 k.post(x,y,z-.34*s,.044*s,.257*s,'brass',n);
 if(k.detail===2){
  for(let j=0;j<n;j++){
   const a=tau*j/n;
   k.rod([x+.153*s*sin(a),y+.153*s*cos(a),z-.76*s],[x+.213*s*sin(a),y+.213*s*cos(a),z-.315*s],.015*s,'iron',5);
  }
  k.ellipsoid(x,y,z-.876*s,.051*s,.051*s,.09*s,'gold',6,4);
 }
}
function finial(k,x,y,z,r){
 k.post(x,y,z,r*5,r*.24,'brass',7,.008);
 k.ellipsoid(x,y,z+.86*r,r,r,r*1.14,'gold',k.detail?8:5,k.detail?5:3);
 if(k.detail===2)k.post(x,y,z-.25*r,.58*r,r*.93,'copper',8,r*.61);
}
function cupola(k,x,y,z,r,rise,n,m,phase=0){
 const layers=[[0,1],[.11,.75],[.49,.42],[1,.08]];
 if(!k.detail)layers.splice(2,1);
 turned(k,x,y,layers.map(([t,w])=>[z+t*rise,r*w,m]),n,phase);
 k.post(x,y,z-.095,.099,r,'copper',n);
 k.post(x,y,z+rise-.065,.095,r*.112,'brass',n);
 if(k.detail){
  for(let j=0;j<n;j++){
   const a=tau*j/n+phase;
   const p=([t,w])=>[x+r*w*sin(a),y+r*w*cos(a),z+rise*t];
   for(let i=1;i<layers.length;i++){
    if(k.detail===2)k.rod(p(layers[i-1]),p(layers[i]),r*.017,'copper',5);
    else if(i===2)k.beam(p(layers[i-1]),p(layers[i]),.042,.042,'copper');
   }
  }
 }
 finial(k,x,y,z+rise,max(.092,r*.089));
}

function candle(k,x,y,z,h,r=.044){
 k.post(x,y,z,h,r,ivory,7);
 k.post(x,y,z-.004,.018,r*1.576,'copper',8,r*1.439);
 k.post(x,y,z+h-.004,.032,r*.51,'amber',6,r*.676);
 k.rod([x,y,z+h+.028],[x+.012,y,z+h+.094],r*.676,'amber',6,.0015);
 k.post(x+r*.239,y-r*.942,z+h*.621,h*.369,r*.166,ivory,5,r*.289);
}
function shrine(k){
 const d=k.detail;
 k.block(0,0,2.5,2.5);
 k.box(0,0,-.48,2.46,2.46,.86,ash);
 k.box(0,0,.38,2.24,2.24,.19,honey);
 k.box(0,0,.57,1.88,1.88,1.44,'limestone');
 k.box(0,0,2.01,2.21,2.21,.21,chalk);
 if(d){
  k.box(0,0,.57,1.97,1.97,.085,'brass');
  k.box(0,0,1.887,2,2,.125,honey);
  for(let j=0;j<4;j++){
   const f=k.frame(0,0,0,j*half);
   f.box(0,-.954,.725,1.29,.06,1.075,ash);
   compass(f,0,-1.003,1.268,.494);
   if(d===2){
    for(const s of sides){
     f.box(.803*s,-.961,.65,.183,.147,1.242,honey);
     f.box(.646*s,-1.013,.704,.042,.08,1.14,'brass');
     f.box(0,-1.012,1.249+s*.56,1.34,.076,.048,'brass');
     f.post(.8*s,-1.002,.734,1.044,.073,chalk,8);
    }
    f.box(0,-1.081,.644,1.42,.316,.078,chalk);
    for(let i=0;i<5;i++)candle(f,-.54+i*.196,-1.139,.72,.09+.076*(1+sin(j+i*2.31)));
   }
  }
 }
 for(const a of sides)for(const b of sides){
  const x=.83*a,y=.83*b;
  k.post(x,y,2.22,2.32,.146,chalk,d?8:5,.126);
  if(d){
   for(const z of [2.22,4.303])k.box(x,y,z,.415,.415,.22,honey);
   k.post(x,y,2.405,.17,.224,'limestone',8,.162);
   k.post(x,y,4.198,.148,.149,'limestone',8,.241);
   if(d===2){
    for(const z of [2.586,2.67,4.076,4.164])k.post(x,y,z,.048,.175,'brass',10);
    k.post(x,y,2.733,1.329,.153,malachite,10,.141);
   }
  }
 }
 for(let j=0;j<4;j++){
  const f=k.frame(0,0,0,j*half);
  arch(f,0,-.973,4.49,.666,.18,d?.286:0,chalk,d===2?11:5,PI,0,true);
  if(d===2){
   arch(f,0,-.991,4.49,.651,.045,0,'brass',16);
   for(const s of sides)f.box(s*.802,-.833,4.49,.315,.29,.79,honey);
   for(const s of sides)f.beam([s*.735,-.832,4.61],[s*.37,-.832,5.29],.266,.163,honey);
  }
 }
 k.box(0,0,5.264,2.169,2.169,.18,honey);
 k.box(0,0,5.433,2.375,2.375,.136,malachite);
 k.box(0,0,5.539,2.47,2.47,.096,'brass');
 k.post(0,0,4.68,.606,.044,'iron',7);
 lamp(k,0,0,4.75,2.27);
 cupola(k,0,0,5.69,1.727,2.31,8,malachite,PI/8);
 if(d===2){
  for(let j=0;j<4;j++){
   const f=k.frame(0,0,0,j*half);
   for(let i=-4;i<=4;i++){
    f.box(i*.235,-1.112,5.292,.11,.121,.124,chalk);
    f.rod([i*.235,-1.186,5.481],[i*.235,-1.208,5.481],.029,'gold',6);
   }
  }
 }
}
// Small roadside fire beacons mark the field of view without bridging the road.
function waylight(k){
 const d=k.detail;
 k.circle(0,0,.986);
 k.post(0,0,-.38,.676,.98,ash,8,.89);
 k.post(0,0,.296,.208,.885,chalk,8,.733);
 k.post(0,0,.504,1.186,.673,'limestone',8,.612);
 k.post(0,0,1.69,.2,.778,honey,8,.61);
 k.post(0,0,1.89,2.7,.417,chalk,d?10:6,.284);
 k.post(0,0,4.59,.33,.331,'copper',8,.727);
 k.post(0,0,4.92,.935,.52,'amber',8,.565);
 cupola(k,0,0,5.93,.91,1.348,8,malachite);
 if(!d)return;
 for(const z of [1.96,2.13,4.34,4.535])k.post(0,0,z,.074,z<3?.451:.362,'brass',10);
 k.post(0,0,4.879,.141,.707,malachite,8);
 k.post(0,0,5.758,.121,.69,'brass',8);
 for(let j=0;j<8;j++){
  const a=j*PI/4;
  k.post(.544*sin(a),.544*cos(a),4.94,.886,.046,'iron',6);
  if(d===2){
   const f=k.frame(0,0,0,a+PI/8);
   f.box(0,-.608,.618,.393,.093,.958,honey);
   f.box(0,-.676,.655,.318,.053,.872,peacock);
   compass(f,0,-.708,1.271,.15);
   for(const s of sides)f.box(s*.117,-.709,.704,.016,.014,.322,'brass');
   f.rod([0,-.414,2.246],[0,-.298,4.322],.024,malachite,6);
  }
 }
}
function pilgrim(k){
 // At the established waypoint the walk bends 40° left of the tower.
 // Stagger the two piers around the bend. The western one stands farther
 // along the road so it clears the town's west edge when looking back.
 // The smaller lanterns are just outside the tower's angular silhouette.
 for(const s of sides){
  const f=ground(k,6.28*s,s<0?-.57:-2.036,.107*s);
  shrine(f);
  f.block(s*2.692,0,2.99,.861);
  const end=f.g(4*s,0);
  f.box(2.615*s,0,min(-.38,end-.26),2.806,.69,.944-min(-.38,end-.26),'limestone');
  f.box(2.622*s,0,.92,2.81,.791,.145,chalk);
  f.box(3.727*s,0,end-.29,.856,.877,1.451-end,honey);
  f.box(3.727*s,0,1.156,.986,.998,.146,chalk);
  f.post(3.727*s,0,1.302,.312,.419,malachite,8,.089);
  f.box(1.075*s,0,4.883,2.862,.144,.177,ironwood);
  if(f.detail){
   f.beam([s*.829,0,4.179],[s*1.943,0,4.932],.131,.132,'oak');
   f.rod([s*2.473,0,4.976],[s*2.668,0,4.976],.099,'gold',8,.019);
   for(const a of sides){
    const w=f.frame(0,0,0,a<0?0:PI);
    w.box(-a*s*2.46,-.358,.723,2.41,.052,.102,malachite);
    if(f.detail===2){
     for(let i=0;i<5;i++){
      const x=-a*s*(1.551+.455*i);
      w.box(x,-.371,.104,.408,.066,.486,i%3?chalk:honey);
      w.rod([x,-.391,.774],[x,-.427,.774],.045,'brass',8);
      if(i<3)candle(w,x,-.214,1.069,.108+.133*(i%2));
     }
     // Local votive custom: sprigs of the same roses as at the spring are
     // laid to either side of a shallow copper bowl of white wax.
     const x=-a*s*3.156;
     w.post(x,-.149,1.063,.114,.109,'copper',9,.193);
     w.post(x,-.149,1.171,.008,.181,ivory,9);
     candle(w,x,-.149,1.169,.132,.062);
     for(let i=0;i<3;i++){
      const u=x+.46*a*s,v=-.047-.087*i;
      const p=[u,v,1.084],t=[x-.32*a*s,v+.042,1.119];
      w.rod(p,t,.011,moss,4);
      leaf(w,at(p,t,.267),2.24+i*.34,.149,.071,sage);
      flower(w,...t,.105,i%2?pink:bloom,.5+i*.37);
     }
    }
   }
  }
  textile(f,s*1.866,-.018,4.928,1.064,2.456,s<0?night:madder,saffron,true);
 }
 waylight(ground(k,-4.73,16.98,.09));
 waylight(ground(k,13.38,-.57,1.418));
}

// Roof ends may be filled with plaster or left open above a king-post truss.
function gable(k,w,d,eave,rise,tile,wall,over=.57,verge=.59){
 const h=eave+rise,b=w/2+over,l=d/2+verge,z=eave-over*rise*2/w;
 const lod=k.detail;
 for(const s of sides){
  const q=[[0,-l,h],[s*b,-l,z],[s*b,l,z],[0,l,h]];
  k.face(q,tile);
  k.box(b*s,0,z-.182,.182,l*2,.19,umber);
  if(wall)k.face([[-w/2,s*d/2,eave],[w/2,s*d/2,eave],[0,s*d/2,h]],wall);
  else{
   k.box(0,s*d/2,eave-.186,w,.189,.196,umber);
   k.box(0,s*d/2,eave,.18,.19,rise,umber);
  }
  if(lod){
   k.face(q.map(p=>[p[0],p[1],p[2]-.087]),'wood');
   k.box(b*s,0,z-.055,.212,l*2+.015,.077,tile);
   for(const y of [-l,l]){
    k.beam([0,y,h-.054],[s*b,y,z-.054],.154,.196,'oak');
    const r=y>0?1:-1;
    if(lod===2){
     k.beam([0,y+r*.083,h-.011],[s*b,y+r*.083,z-.011],.045,.086,flax);
     k.beam([0,y+r*.081,h-.097],[s*b,y+r*.081,z-.097],.034,.037,ironwood);
    }
   }
   for(const y of sides){
    k.beam([0,y*d/2,h-.089],[s*w/2,y*d/2,eave-.089],.202,.192,umber);
    if(!wall)k.beam([0,y*d/2,eave],[s*w*.24,y*d/2,eave+rise*.52],.123,.144,flax);
   }
  }
  if(lod===2){
   const n=ceil(d/.69);
   for(let i=0;i<=n;i++){
    const y=d*(i/n-.5);
    k.beam([s*b,y,z-.114],[s*(w*.5-.125),y,eave-.045],.115,.147,umber);
    k.box(s*(b-.052),y,z-.249,.158,.129,.097,'cedar');
   }
   const courses=ceil(hypot(rise+eave-z,b)/.39);
   for(let j=1;j<courses;j++){
    const u=b*j/courses,H=mix(h,z,j/courses);
    k.face([[u*s,-l,H+.014],[u*s,l,H+.014],[(u-.042)*s,l,H+.042*rise*2/w+.012],[(u-.042)*s,-l,H+.042*rise*2/w+.012]],ironwood);
   }
  }
 }
 k.box(0,0,h-.108,.207,l*2+.247,.178,tile);
 if(lod===2){
  for(let j=0;j<ceil(l*5);j++)k.box(0,-l+2*l*j/ceil(l*5),h-.126,.241,.038,.21,'copper');
 }
}
function chimney(k,x,y,z,h){
 k.box(x,y,z,.66,.81,h,'brick');
 k.box(x,y,z+h-.144,.826,.968,.2,chalk);
 if(!k.detail)return;
 k.box(x,y,z+h-.344,.727,.872,.082,honey);
 for(const s of sides){
  k.post(x,y+s*.22,z+h+.05,.41,.169,'clay',8,.121);
  k.post(x,y+s*.22,z+h+.393,.098,.168,'brick',8);
  k.post(x,y+s*.22,z+h+.479,.016,.121,ironwood,8);
 }
 if(k.detail===2)for(let j=0;j<h/.33;j++)k.box(x,y,z+.33*j,.679,.825,.025,honey);
}
function casement(k,x,z,w,h,shutter){
 const d=k.detail;
 panel(k,x,-.034,z,w+.16,h+.15,ironwood);
 panel(k,x,-.057,z+.092,w,h-.023,'glass');
 if(shutter){
  for(const s of sides){
   const p=x+s*(w*.668+.103),a=-s*.108;
   if(d===2)k.box(p,-.098,z+.052,w*.302,.075,h+.034,shutter,a);
   else panel(k,p,-.098,z+.052,w*.302,h+.034,shutter);
   if(d===2){
    const f=k.frame(p,-.099,z,a);
    for(const t of [.18,h-.089]){
     f.box(0,-.043,t,w*.302,.039,.074,umber);
     f.box(-s*w*.087,-.067,t+.016,w*.159,.023,.036,'iron');
    }
    for(const j of [-1,1])panel(f,j*w*.048,-.045,.057,.009,h,'walnut');
   }
  }
 }
 if(!d)return;
 if(d===2){
  k.box(x,-.113,z-.053,w+.364,.31,.142,'limestone');
  k.box(x,-.088,z+h+.04,w+.287,.215,.151,'oak');
 }else{
  panel(k,x,-.114,z-.053,w+.364,.142,'limestone');
  panel(k,x,-.089,z+h+.04,w+.287,.151,'oak');
 }
 panel(k,x,-.085,z+.043,.057,h,flax);
 panel(k,x,-.086,z+h*.606,w,.05,flax);
 if(d===2){
  for(const s of sides){
   k.box(x+s*(w*.5+.038),-.086,z+.045,.088,.169,h,umber);
   k.box(x+s*(w*.5-.022),-.075,z+.079,.04,.057,h-.033,flax);
   k.box(x+s*w*.238,-.106,z+.078,.018,.017,h-.054,ironwood);
   k.box(x+s*w*.365,-.105,z-.187,.088,.184,.154,'sandstone');
  }
  for(let i=1;i<=3;i++)panel(k,x,-.091,z+.067+i*(h-.101)/4,w,.018,'iron');
  k.box(x,-.121,z+h+.159,w+.343,.281,.048,flax);
 }
}
function door(k,x,w,h,chapelLeaf=false){
 const t=k.g(x,0)-.061,r=w*.5;
 panel(k,x,-.126,t,w,h-t,'walnut');
 const count=k.detail===2?15:7;
 roundel(k,x,-.12,h,r,ironwood,2*count);
 for(const s of sides)k.box(x+s*(r+.107),-.102,t,.215,.245,h-t,honey);
 arch(k,x,-.221,h,r,.219,k.detail?.188:0,chalk,count,PI,0,true);
 if(!k.detail)return;
 const n=k.detail===2?10:4;
 for(let j=0;j<n;j++){
  const p=x+(j+.5)*w/n-r;
  panel(k,p,-.154,t,w/n-.014,h-t,chapelLeaf?['cedar',j%3===0?'#6c3722':'#80462d']:j%3===0?'oak':umber);
 }
 k.box(x,-.183,h-.063,w,.136,.092,ironwood);
 for(const s of sides){
  k.box(x+s*(r+.113),-.132,h-.141,.332,.316,.192,chalk);
  k.box(x+s*(r+.113),-.13,t,.31,.342,.345,ash);
  for(const a of [.345,1.665]){
   k.box(x+s*r*.626,-.186,t+a,r*.732,.054,.081,'iron');
   if(k.detail===2)for(let i=0;i<3;i++){
    const u=x+s*r*(.421+i*.212);
    k.rod([u,-.201,t+a+.04],[u,-.237,t+a+.04],.023,'brass',6);
   }
  }
 }
 if(k.detail===2){
  panel(k,x,-.173,t,.042,h-t,ironwood);
  if(chapelLeaf)westDoor(k,x,t,r,h);
  for(let j=1;j<9;j++){
   const a=PI*j/9;
   strip(k,[x,-.173,h],[x+r*.964*cos(a),-.173,h+r*.964*sin(a)],.029,'brass');
  }
  arch(k,x,-.164,h,r*.376,.034,0,'gold',9);
  for(const s of sides){
   const p=x+s*r*.265;
   k.rod([p,-.152,t+1.121],[p,-.238,t+1.121],.095,'brass',8,.067);
   arch(k,p,-.275,t+1.047,.071,.027,.034,'brass',12,tau);
  }
 }
}
function sconce(k,x,z){
 k.box(x,-.083,z-.484,.149,.17,.546,'iron');
 k.box(x,-.373,z-.036,.085,.801,.073,ironwood);
 k.beam([x,-.078,z-.436],[x,-.624,z],.058,.058,'iron');
 lamp(k,x,-.632,z,.884);
}
function flowerBox(k,x,z,w,col){
 if(!k.detail)return;
 k.box(x,-.229,z-.18,w,.369,.21,'clay');
 k.box(x,-.229,z+.011,w+.072,.437,.065,'brick');
 if(k.detail===2){
  for(const i of [-1,0,1])spray(k,x+i*w*.298,-.248,z+.137,.205,i+3,col);
  for(const s of sides)k.beam([x+s*w*.316,-.073,z-.413],[x+s*w*.316,-.331,z-.153],.051,.054,'iron');
 }else k.box(x,-.224,z+.074,w*.915,.327,.176,moss);
}
function balcony(k,w,z,paint){
 k.box(0,-.616,z-.165,w,1.291,.177,umber);
 k.box(0,-1.224,z,w,.129,.449,paint);
 for(const s of sides)k.box(s*(w/2-.065),-.597,z,.13,1.216,.449,paint);
 if(!k.detail)return;
 k.box(0,-1.225,z+.903,w+.084,.176,.116,'oak');
 const n=ceil(w/1.76);
 for(let i=0;i<=n;i++){
  const x=(w-.182)*(i/n-.5);
  k.box(x,-1.216,z-.222,.138,.157,1.249,umber);
  if(abs(x)>1.065)k.beam([x,-.03,z-.978],[x,-1.13,z-.126],.177,.181,'oak');
  if(k.detail===2){
   k.box(x,-1.215,z+1.029,.189,.202,.081,flax);
   if(abs(x)>1.065)k.box(x,-.642,z-.342,.164,1.38,.198,umber);
  }
 }
 for(const s of sides){
  k.box(s*(w/2-.081),-.626,z+.911,.154,1.315,.098,umber);
  if(k.detail===2)for(let i=1;i<=5;i++)k.box(s*(w/2-.081),-.211*i,z+.43,.066,.066,.49,'oak');
 }
 if(k.detail===2){
  k.box(0,-1.254,z+.396,w,.171,.084,flax);
  for(let i=0;i<n*7;i++){
   const x=(w-.237)*((i+.5)/(n*7)-.5);
   k.box(x,-1.228,z+.436,.059,.063,.486,umber);
   k.box(x,-1.231,z+.634,.111,.106,.118,flax,PI/4);
  }
 }
}
// The first floor grows directly from the downhill wall footing. All doors
// take their own ground reading, even on the 1.6 m shoulders of the pass.
function house(k,w,d,floors,step,rise,wall,tile,shutters,{cross=false,rail=false,frame=true,entry=true}={}){
 const H=step*floors;
 const low=min(...sides.flatMap(s=>[-1,0,1].map(t=>k.g(w*s*.5,d*t*.5))),k.g(0,-d/2),k.g(0,d/2))-.45;
 const ledge=max(.397,k.g(0,-d/2)+.272);
 k.block(0,0,w+.447,d+.477);
 k.box(0,0,low,w+.07,d+.069,ledge-low,'basalt');
 k.box(0,0,ledge,w,d,step-ledge,'limestone');
 if(floors>1)k.box(0,0,step,w,d,H-step,wall);
 k.box(0,0,step-.105,w+.215,d+.215,.191,frame?umber:honey);
 if(k.detail){
  k.box(0,0,ledge-.093,w+.14,d+.14,.132,honey);
  k.box(0,0,H-.166,w+.157,d+.157,.196,umber);
  if(floors>=3)k.box(0,0,2*step-.103,w+.165,d+.165,.211,umber);
 }
 for(let j=0;j<4;j++){
  const W=j%2?d:w,D=j%2?w:d;
  const f=k.frame(0,0,0,j*half).frame(0,-D/2,0);
  const count=j===0?max(3,2*floorOdd(W)+1):max(2,Math.round(W/2.866));
  const span=W/count;
  if(k.detail){
   for(const s of sides){
    const x=s*(W*.5-.126);
    f.box(x,-.036,low,.303,.171,step-low,honey);
    if(floors>1)f.box(x,-.043,step,.216,.184,H-step,frame?umber:honey);
    if(k.detail===2){
     for(let n=0;n<(step-low)/.4-.7;n++)f.box(x-s*(n%2?.074:.009),-.096,step-.463-n*.4,n%2?.477:.358,.212,.352,n%2?'sandstone':chalk);
    }
   }
  }
  for(let i=0;i<count;i++){
   const x=W*((i+.5)/count-.5);
   if(!j&&entry&&i===Math.floor(count/2)){
    door(f,x,1.414,2.086);
    if(k.detail)sconce(f,x-1.179,3.072);
   }else{
    const g=f.g(x,0);
    if(g<1.342)casement(f,x,max(ledge+.299,g+.677),min(1.008,span*.448),min(1.292,step-.998-g),shutters);
    else if(k.detail)panel(f,x,-.063,g+.315,.716,.323,ironwood);
   }
   for(let q=1;q<floors;q++)casement(f,x,q*step+.627,min(1.157,span*.456),1.51,shutters);
   if(!k.detail||!frame||floors<2)continue;
   if(i)f.box(x-span*.5,-.044,step,.148,.166,H-step,umber);
   if(k.detail===2)for(let q=1;q<floors;q++){
    for(const s of sides)f.beam([x+s*span*.49,-.088,(q+1)*step-.778],[x+s*span*.197,-.088,(q+1)*step-.064],.122,.134,'oak');
    f.box(x,-.034,q*step+.475,span,.147,.099,umber);
   }
  }
  if(rail&&!j)balcony(f,w-.394,step,shutters);
 }
 const roof=cross?k.frame(0,0,0,half):k;
 const W=cross?d:w,D=cross?w:d;
 gable(roof,W,D,H,rise,tile,wall);
 for(const s of sides){
  const front=roof.frame(0,s*D/2,0,s<0?0:PI);
  if(frame){
   front.box(0,-.076,H,.157,.162,rise-.045,umber);
   if(k.detail)for(const t of sides){
    front.box(t*W*.207,-.061,H,.122,.15,rise*.58,umber);
    front.beam([0,-.086,H+.053],[t*W*.33,-.086,H+rise*.336],.127,.149,'oak');
   }
  }
  if(rise>1.45){
   roundel(front,0,-.182,H+rise*.483,min(.565,rise*.207),ironwood);
   if(k.detail)compass(front,0,-.201,H+rise*.483,min(.468,rise*.17),shutters);
  }
 }
}
function floorOdd(w){return Math.floor((w/2.48-1)*.5+.5)}
function dormer(k,x,y,eave,h,m){
 const f=k.frame(x,y,eave);
 f.box(0,.607,-.38,1.706,1.225,h+.393,'plaster');
 gable(f.frame(0,.613,0),1.712,1.229,h,.83,m,'plaster',.178,.22);
 casement(f,0,.074,.766,h-.154,null);
 for(const s of sides)f.box(s*.737,-.039,-.296,.14,.148,h+.317,umber);
}
function bracePost(k,x,y,top,r=.102,material='oak'){
 const g=k.g(x,y);
 k.box(x,y,g-.243,r*3.07,r*3.07,.585,ash);
 k.box(x,y,g+.294,r*2,r*2,top-g-.294,material);
 if(k.detail){
  k.box(x,y,g+.292,r*3.43,r*3.43,.104,honey);
  k.box(x,y,top-.31,2.64*r,2.64*r,.13,'wood');
  if(k.detail===2)for(const z of [g+.436,g+.562,top-.398])k.box(x,y,z,r*2.14,r*2.14,.055,'iron');
 }
}
function shed(k,w,d,eave,rise,m){
 for(const a of sides)for(const b of sides){
  const x=a*w*.5,y=b*d*.5;
  bracePost(k,x,y,eave,.135);
  if(k.detail){
   k.beam([x,y,eave-.927],[x-a*.943,y,eave-.132],.132,.166,'wood');
   k.beam([x,y,eave-.927],[x,y-b*.961,eave-.132],.124,.161,'wood');
  }
  k.block(x,y,.446,.446);
 }
 for(const s of sides)k.box(s*w*.5,0,eave-.287,.239,d+.415,.253,umber);
 gable(k,w,d,eave,rise,m,null,.5,.5);
}


// Ground-level work furniture. Tables and trestles retain their own legs,
// with no levelling platform beneath them.
function bench(k,w,d,h,colour='oak'){
 const top=max(k.g(-w*.42,0),k.g(w*.42,0))+h;
 k.block(0,0,w,d);
 k.box(0,0,top-.095,w,d,.095,colour);
 for(const s of sides){
  const x=s*w*.413,g=k.g(x,0);
  k.box(x,0,g-.165,.19,d*.813,top-g+.098,'oak');
  if(k.detail){
   k.box(x,0,top-.184,.304,d*.934,.107,flax);
   k.box(x,0,g-.149,.235,d*.91,.214,ash);
  }
 }
 if(k.detail===2){
  k.box(0,0,top-.33,w*.953,.117,.102,umber);
  for(const s of sides)k.box(0,s*d/6,top-.001,w-.01,.012,.006,ironwood);
 }
 return top;
}
function basket(k,x,y,z,r,stuff){
 if(stuff==='apples')return pressBasket(k,x,y,z,r,x*3.7+y*5.3);
 const h=r*1.22,d=k.detail;
 k.post(x,y,z,h,.777*r,'rope',d===2?11:6,r);
 if(!d)return;
 k.post(x,y,z+h-.064,.075,r*1.063,'wood',10);
 k.post(x,y,z+h+.008,.018,r*.857,ironwood,10);
 if(d===2){
  for(let i=0;i<6;i++)k.post(x,y,z+.019+i*h*.151,.028,r*(.834+i*.034),i%2?'cedar':flax,11);
  for(let j=0;j<10;j++){
   const a=tau*j/10;
   k.rod([x+r*.751*sin(a),y+r*.751*cos(a),z+.011],[x+r*sin(a),y+r*cos(a),z+h],.014,'wood',4);
  }
 }
 if(stuff==='yarn'){
  for(let i=-1;i<3;i++){
   const a=i*2.094,u=i===-1?x:x+.44*r*cos(a),v=i===-1?y:y+.44*r*sin(a),p=z+h+(i===-1?r*.485:r*.025);
   k.ellipsoid(u,v,p,.467*r,.342*r,.348*r,[madder,night,ivory,saffron][i+1],d===2?8:5,d===2?5:3,a);
   if(d===2){
    const f=k.frame(u,v,p,a);
    for(const s of sides)f.post(.09*s,0,-r*.026,.073,.068,'rope',6);
    for(let n=-1;n<=1;n++){
     f.rod([n*r*.107-.011,0,r*.337],[n*r*.107+.011,0,r*.337],r*.049,ivory,5);
    }
   }
  }
 }
}
// A shuttle and the two sheds of taut warp still visible above the fell.
function loom(k){
 k.block(0,0,2.808,1.711);
 const z=.068+max(k.g(-1.18,0),k.g(1.18,0));
 for(const s of sides){
  const x=s*1.174;
  bracePost(k,x,.44,z+2.586,.108);
  const g=k.g(x,-.653);
  k.box(x,-.653,g-.147,.181,.166,z+1.28-g,'oak');
  k.beam([x,-.655,z+.19],[x,.44,z+1.937],.127,.134,'wood');
  k.box(x,0,z+.915,.152,1.525,.145,'cedar');
 }
 k.box(0,.438,z+2.326,2.781,.244,.212,umber);
 k.box(0,.433,z+.171,2.602,.192,.198,umber);
 const a=[-.947,.31,z+2.14],b=[-.947,-.635,z+1.111];
 k.face([a,b,[.947,b[1],b[2]],[.947,a[1],a[2]]],ivory);
 textile(k,0,-.774,z+1.111,1.833,.695,madder,night);
 if(!k.detail)return;
 for(const [y,h] of [[.309,2.163],[-.637,1.095]]){
  k.rod([-1.404,y,z+h],[1.404,y,z+h],.098,'oak',9);
  for(const s of sides)k.rod([s*1.27,y,z+h],[s*1.346,y,z+h],.145,'brass',9);
 }
 k.box(0,-.29,z+1.473,2.22,.087,.077,flax);
 for(const s of sides)k.beam([s*1.061,.431,z+2.431],[s*1.061,-.314,z+1.481],.058,.058,'walnut');
 if(k.detail===2){
  for(let i=0;i<46;i++){
   const x=(i-22.5)*.041;
   const p=[x,.296,z+2.143],q=[x,-.659,z+1.103];
   k.rod(p,q,.008,i%5===0?madder:i%7===0?night:'rope',4);
  }
  k.ellipsoid(.249,-.593,z+1.252,.431,.069,.055,flax,10,5,.082);
  k.rod([.11,-.589,z+1.282],[.372,-.615,z+1.282],.053,madder,8);
  k.rod([.342,-.615,z+1.282],[.533,-.47,z+1.343],.009,madder,4);
  for(let i=0;i<5;i++)k.post(-.85+i*.308,.403,z+2.522,.205,.055,i%2?flax:'oak',7);
 }
}
function wheel(k,x,y,z,r,n,delicate=false){
 const w=r*(delicate?.067:.115);
 arch(k,x,y,z,r-w,w,.092,'oak',k.detail===2?24:12,tau);
 if(!k.detail)return;
 arch(k,x,y-.012,z,r-.022,.036,k.detail===2?.115:0,delicate?'brass':'iron',k.detail===2?24:12,tau);
 for(let i=0;i<n;i++){
  const a=tau*i/n;
  const p=[x,y+.043,z],q=[x+cos(a)*(r-w*.72),y+.043,z+sin(a)*(r-w*.72)];
  if(k.detail===2)k.beam(p,q,delicate?.028:.056,delicate?.036:.074,'wood');
  else strip(k,p,q,.061,'wood');
 }
 k.rod([x,y-.052,z],[x,y+.184,z],r*.149,umber,10);
 k.rod([x,y-.08,z],[x,y-.051,z],r*.093,'brass',9);
}
function loomWheel(k){
 const z=bench(k,2.134,.615,.415,'cedar');
 for(const s of sides){
  k.box(-.339,.143*s,z,.106,.109,.955,umber);
  k.box(.732,.126*s,z,.08,.08,.643,flax);
 }
 wheel(k,-.339,-.108,z+.819,.711,13,true);
 if(k.detail){
  k.rod([-.339,-.259,z+.818],[-.339,.271,z+.818],.04,'iron',7);
  k.rod([.731,-.239,z+.548],[.731,.266,z+.548],.083,ivory,8);
  for(const s of sides)k.rod([-.05,-.073,z+.818+s*.655],[.731,-.073,z+.548+s*.08],.012,'rope',4);
  if(k.detail===2){
   for(const s of sides)k.rod([.731,s*.203,z+.548],[.731,s*.231,z+.548],.147,flax,8);
   k.beam([-.339,-.221,z+.819],[-.496,-.242,z+.721],.056,.059,'iron');
   k.rod([-.496,-.242,z+.721],[-.502,-.342,z+.717],.037,'wood',7);
   k.rod([-.496,-.213,z+.714],[-.261,-.173,z+.087],.022,'iron',5);
   k.box(.137,-.189,z+.043,1.054,.113,.055,'oak');
  }
 }
}
function dryingRail(k,cols){
 const w=cols.length*1.871+.23,h=3.031;
 k.block(0,0,w+.279,.515);
 for(const s of sides){
  bracePost(k,s*w/2,0,h,.119);
  k.beam([s*w*.5,0,h-.722],[s*(w*.5-.77),0,h-.157],.129,.12,umber);
 }
 k.box(0,0,h-.23,w+.55,.196,.168,'oak');
 for(let j=0;j<cols.length;j++){
  const x=w*((j+.5)/cols.length-.5);
  textile(k,x,-.143,h-.111,1.626,1.868+.389*sin(j*4),cols[j],j===1?night:ivory);
  if(k.detail===2){
   for(const a of sides)k.box(x+.51*a,-.126,h-.284,.05,.112,.274,flax);
  }
 }
}
function wool(k){
 const home=ground(k,-12.417,-1.992,-half);
 house(home,10.638,7.425,2,3.16,3.418,['plaster','#dfbd85'],smoke,malachite,{rail:true});
 chimney(home,-2.482,1.566,7.16,2.473);
 const porch=home.frame(0,-3.7125,0);
 const colours=[madder,night,peacock];
 // Woad and madder at the small casements on the morning side of the house.
 const end=home.frame(10.638/2,0,0,-half);
 for(let i=-1;i<=1;i++)flowerBox(end,2.475*i,.71,1.304,i===0?peach:bloom);
 flowerBox(porch,3.546,.69,1.374,pink);
 if(k.detail){
  for(const s of sides){
   const p=2.895*s;
   porch.box(p,-.136,6.482,1.393,.211,.117,umber);
   for(let i=0;i<3;i++){
    const x=p+(i-1)*.364;
    panel(porch,x,-.09,6.589,.244,.452,'walnut');
    if(k.detail===2)for(let j=0;j<3;j++)porch.box(x,-.137,6.607+.139*j,.263,.109,.052,flax);
   }
  }
 }
 for(let j=0;j<3;j++){
  const x=3.316*(j-1);
  textile(porch,x,-1.41,4.183,j===1?2.12:1.773,j===1?1.469:2.016,colours[j],j===1?saffron:ivory);
  if(k.detail)porch.box(x,-1.347,4.125,2.23,.151,.094,'cedar');
 }
 for(const s of sides){
  const f=porch.frame(4.873*s,-1.076,0);
  f.block(0,0,.42,.42);
  bracePost(f,0,0,3.03,.119);
  if(f.detail)f.beam([0,0,2.23],[-.796*s,0,3.018],.119,.142,umber);
 }
 const work=ground(k,-10.44,7.56,-1.682);
 loom(work);
 const spin=ground(k,-7.404,4.264,-1.772);
 loomWheel(spin);
 const benchFrame=ground(k,-7.78,-4.887,-half);
 const t=bench(benchFrame,3.741,.934,.676);
 for(let j=0;j<3;j++)basket(benchFrame,j*1.031-1.078,.009,t,.368-.044*(j%2),'yarn');
 dryingRail(ground(k,7.763,-2.78,half+.066),[peacock,madder,saffron,night]);
 dryingRail(ground(k,10.229,6.955,half-.464),[night,saffron,madder]);
}


function apple(k,x,y,z,r,i){pressTreeApple(k,x,y,z,r,i)}
function cask(k,r=.503){
 k.circle(0,0,r+.027);
 const h=r*2.54,b=-.096;
 if(!k.detail){k.post(0,0,b,h,r,'oak',6);return}
 const n=k.detail===2?14:9;
 turned(k,0,0,[[b,r*.84,umber],[h*.46,r,'wood'],[h+b,r*.84]],n);
 k.post(0,0,h+b-.069,.063,r*.842,flax,n);
 for(const q of [.12,.816])k.post(0,0,b+q*h,.073,r*.918,'iron',n);
 if(k.detail===2){
  for(const q of [.317,.646])k.post(0,0,b+q*h,.058,r*.986,'iron',n);
  for(let j=0;j<n;j++){
   const a=tau*j/n;
   const p=(t,h)=>[r*t*sin(a),r*t*cos(a),h];
   k.rod(p(.842,b),p(1,.46*h),.009,ironwood,4);
   k.rod(p(1,.46*h),p(.842,h+b),.009,ironwood,4);
  }
  for(let i=-2;i<=2;i++)k.box(i*.253*r,0,h+b-.006,.014,1.45*r*Math.sqrt(1-(i*.288)**2),.006,umber);
  k.post(0,-r*.609,h+b-.01,.047,.056,umber,8);
 }
}
function press(k){
 const d=k.detail;
 k.block(0,.057,3.519,2.55);
 k.block(.162,-1.631,.977,.963);
 for(const s of sides){
  k.box(s*1.337,.08,-.284,.461,2.281,.612,ash);
  k.box(s*1.366,.109,.293,.37,.472,3.219,'oak');
  if(d)for(const a of sides)k.beam([s*1.344,.08+a, .284],[s*1.357,.109,1.627],.153,.218,'wood');
 }
 k.box(0,0,.292,3.411,2.33,.303,'oak');
 k.box(0,.11,3.044,3.344,.586,.437,umber);
 k.post(0,.091,.594,.175,1.14,honey,d?15:8);
 k.post(0,.091,.767,1.188,.926,'cedar',d?16:8);
 k.post(0,.091,1.947,.18,.84,umber,d?16:8);
 k.post(0,.091,2.108,1.993,.197,ironwood,d?10:6);
 k.post(0,.091,2.386,.357,.362,umber,8);
 k.rod([-2.048,-.251,2.56],[2.048,.433,2.56],.075,'wood',d?8:5);
 const floor=k.g(.162,-1.647),top=floor+.30,nPail=d===2?26:d?16:10;
 turned(k,.162,-1.647,[[floor-.097,.341,'copper'],[floor+.313,.439,'brass'],
  [floor+.34,.448,'copper'],[floor+.352,.437,'brass'],[floor+.35,.414,'copper'],[top-.021,.395]],nPail);
 k.post(.162,-1.647,top-.014,.014,.405,['water','#c07621'],nPail);
 k.course?.('must',top);
 pressChannel(k,top);
 if(!d)return;
 for(const z of [.843,1.435,1.812])k.post(0,.091,z,.088,.972,'iron',16);
 for(const s of sides){
  k.box(s*1.374,.116,3.032,.148,.627,.468,'iron');
  k.post(s*1.366,.098,3.444,.193,.122,'wood',6);
  k.ellipsoid(s*2.04,.091+.342*s,2.56,.127,.119,.121,flax,7,4);
 }
 // The helical thread runs into the timber nut. A lined trough brings the
 // amber must to a copper pail on the low side.
 for(const [start,turns] of [[2.77,2],[3.459,4]]){
  const n=d===2?11:6;
  for(let j=0;j<n*turns;j++){
   const p=i=>[.201*sin(tau*i/n),.091+.201*cos(tau*i/n),start+.143*i/n];
   k.beam(p(j),p(j+1),.054,.057,'oak');
  }
 }
 if(d===2){
  for(let i=0;i<24;i++){
   const f=k.frame(0,.091,0,i*tau/24);
   f.box(0,-.921,.774,.223,.058,1.197,i%3?'wood':'cedar');
   for(const z of [.886,1.853])f.rod([0,-.954,z],[0,-.998,z],.024,'brass',5);
  }
  for(const s of sides){
   k.box(s*1.346,-.135,1.882,.411,.117,.112,'iron');
   k.rod([s*1.346,-.164,1.942],[s*1.346,-.243,1.942],.045,'brass',7);
  }
  k.box(0,-.179,3.094,1.58,.061,.343,'wood');
  for(let j=-1;j<=1;j++){
   const p=.487*j;
   k.ellipsoid(p,-.222,3.245,.129,.034,.115,madder,8,5);
   k.face([[p,-.231,3.343],[p+.048,-.231,3.417],[p+.154,-.231,3.39],[p+.104,-.231,3.348]],sage);
  }
 }
}
function orchard(k,size){pressOrchardTree(k,size)}
function crate(k,x,y,w=.88,retail=false){
 const f=ground(k,x,y,.046*sin(4*x));
 f.block(0,0,w,.699);
 f.box(0,0,-.067,w-.031,.61,.514,'wood');
 if(retail)counterAt(f,'case');
 const apples=()=>pressCrateApples(f,w,x*7+y*3);
 const stack=()=>retail?inventory(f,0,apples):apples();
 if(!f.detail)return stack();
 f.box(0,0,.419,w-.115,.541,.038,umber);
 for(const s of sides){
  f.box(s*(w/2-.042),0,.051,.086,.663,.456,'oak');
  if(f.detail===2)for(let i=0;i<3;i++)f.box(0,s*.315,.03+.152*i,w,.061,.129,flax);
 }
 stack();
}
function cider(k){
 const mill=ground(k,10.934,1.787,1.887);
 shed(mill,7.036,5.992,4.135,2.024,'roof');
 press(mill);
 // Thin rings of fruit dry above the work floor. Knotted ends are visible
 // between the front truss and the slatted press from the road.
 pressDriedApples(mill);
 const roof=mill;
 roof.box(0,0,5.438,1.624,2.283,1.394,umber);
 gable(roof,1.627,2.28,6.835,.611,smoke,['plaster','#e4c496'],.214,.237);
 if(k.detail)for(const s of sides)for(let j=0;j<4;j++)roof.box(s*.814,0,6.177+.144*j,.182,2.212,.066,flax);
 const cellar=ground(k,12.821,-8.111,1.517);
 house(cellar,8.297,6.377,1,3.341,2.423,['plaster','#e8be91'],['roof','#8d3927'],madder,{frame:false});
 chimney(cellar,1.812,1.884,4.123,1.774);
 if(k.detail===2)flowerBox(cellar.frame(0,-3.1885,0),-2.766,.713,1.332,peach);
 for(const [x,y,r] of [[7.09,-5.12,.515],[6.82,-6.23,.411],[8.121,-5.341,.433],[14.52,6.38,.501]])cask(ground(k,x,y),r);
 for(const s of sides){
  crate(mill,2.185*s,-1.741);
  basket(mill,s*2.111,-.488,mill.g(s*2.111,-.488)-.057,.436,'apples');
  mill.circle(s*2.111,-.488,.476);
 }
 orchard(ground(k,-11.72,3.634),1.357);
 orchard(ground(k,-12.413,-6.662),1.116);
 const stand=ground(k,-8.175,.079,-1.521);
 const z=bench(stand,3.623,.913,.679,flax);
 counterAt(stand.frame(0,0,z),'apples');
 inventory(stand,0,()=>{for(let i=-1;i<=1;i++)basket(stand,i*1.106,.06,z,.386,'apples')});
 crate(stand,2.66,.11,.88,true);
}


// Folded leaves and little five-petal flowers. A branch gets its form from
// its station along the vine, never from the order that detail is emitted.
function leaf(k,p,a,len,rise,col){
 const tip=[p[0]+len*cos(a),p[1]+len*sin(a),p[2]+rise];
 const b=at(p,tip,.51),c=[b[0],b[1],b[2]+.204*len];
 for(const s of sides){
  const q=[b[0]+sin(a)*len*s*.335,b[1]-cos(a)*len*s*.335,b[2]+len*.048];
  k.face([p,c,q],col);
  k.face([tip,q,c],s>0?col:sage);
 }
}
function flower(k,x,y,z,r,m,a){
 const tilt=.443*sin(a+.77)+1.139,cs=cos(tilt),sn=sin(tilt);
 const p=(u,v,h)=>[x+r*(u*cos(a)-v*sin(a)*cs-h*sin(a)*sn),y+r*(u*sin(a)+v*cos(a)*cs+h*cos(a)*sn),z+r*(h*cs-v*sn)];
 const petal=(q,w,z)=>p(w*cos(q),w*sin(q),z);
 for(let i=0;i<5;i++){
  const q=i*tau/5+a,l=petal(q-.594,.537,.084),t=petal(q+.592,.54,.081);
  const left=petal(q-.337,.989,.43),right=petal(q+.339,.976,.489);
  k.face([p(0,0,0),l,t],m);
  k.face([l,left,right],m);k.face([l,right,t],m);
 }
 // Turn a second set of shorter petals inwards around the pollen.
 for(let i=0;i<5;i++){
  const q=i*tau/5+a+.613;
  k.face([petal(q-.653,.257,.229),petal(q,.663,.365),petal(q+.656,.243,.207)],i%2?m:pink);
 }
 k.face(Array.from({length:5},(_,j)=>petal(j*tau/5,.235,.244)),'gold');
}
function spray(k,x,y,z,r,seed,col){
 if(!k.detail)return;
 if(k.detail===1){
  k.ellipsoid(x,y,z,r,r*.869,r*.901,seed%2?sage:moss,5,3);
  k.ellipsoid(x,y-r*.419,z+r*.718,r*.491,r*.476,r*.314,col,4,2);
  return;
 }
 const root=[x,y,z-r*.472];
 for(let j=0;j<5;j++){
  const a=seed*1.465+j*2.4,q=j<4?.721+.134*sin(seed+j):.167;
  const p=[x+r*q*cos(a),y+r*q*sin(a),z+r*(.773+.531*sin(a*1.5))];
  k.rod(root,p,.014,spruce,3,.008);
  for(let i=0;i<4;i++){
   const b=a+(i%2?1:-1)*(.571+i*.27);
   leaf(k,at(root,p,i*.193+.197),b,r*(.677+.183*cos(b)),r*(.429*sin(b*2.27)-.144),i%2?spruce:moss);
  }
  if(j!==3)flower(k,...p,min(.147,r*.433),j===1?pink:col,a);
 }
}
function bed(k,w,col){
 const start=min(k.g(-w/2,0),k.g(w/2,0))-.294;
 k.block(0,0,w+.243,1.249);
 k.box(0,0,start,w,1.064,.48-start,'basalt');
 k.box(0,0,.426,w+.093,1.137,.18,chalk);
 k.box(0,0,.604,w-.254,.812,.024,ironwood);
 const n=ceil(w/.487);
 if(!k.detail)return;
 for(let j=0;j<n;j++){
  const x=(w-.056)*((j+.5)/n-.5);
  spray(k,x,.077*cos(j*4),.794+.061*sin(1.885*j),.318+.059*cos(1.123*j),j,col);
  if(k.detail===2)for(const s of sides){
   k.box(x,s*.543,.212,w/n-.027,.048,.139,j%2?malachite:honey);
   k.rod([x,s*.553,.28],[x,s*.591,.28],.039,'brass',6);
  }
 }
}
function bell(k,x,y,z,r,m='brass'){
 const d=k.detail,n=d===2?12:d?8:5;
 const f=k.frame(x,y,z);
 if(d===0){
  f.post(0,0,-1.41*r,1.41*r,r,m,n,.483*r);
  return;
 }
 const rows=[[-1.45,1,'copper'],[-1.33,.993,m],[-1.132,.771,m],[-.636,.615,m],[-.29,.573,m],[-.089,.47,m],[0,.218]];
 if(d===1)rows.splice(2,2,[-.817,.659,m]);
 turned(f,0,0,rows.map(([h,t,c])=>[h*r,t*r,c]),n);
 f.post(0,0,-r*.075,r*.127,.237*r,'copper',n);
 f.post(0,0,-1.366*r,.077*r,.935*r,ironwood,n);
 f.post(0,0,-1.681*r,.379*r,.061*r,'iron',6);
 f.ellipsoid(0,0,-1.649*r,.175*r,.175*r,.18*r,m,6,3);
 if(d===2){
  for(const [q,t] of [[-.311,.599],[-.459,.63],[-1.175,.859],[-1.367,1.029]])
   f.post(0,0,q*r,r*.052,t*r,'gold',n);
  for(let j=0;j<8;j++){
   const a=j*tau/8,b=f.frame(0,0,0,a);
   b.rod([0,-.611*r,-r*.672],[0,-.696*r,-r*.672],.053*r,'gold',5);
   strip(b,[0,-.696*r,-.79*r],[0,-.756*r,-1.062*r],.043*r,malachite);
  }
 }
}
function chimes(k){
 const band=ground(k,-11.326,.674,.47).frame(0,0,.539);
 const d=k.detail,r=3.886,span=tau/8,side=r*sin(span/2),set=r*cos(span/2);
 for(let j=0;j<8;j++){
  const a=j*span,b=band.frame(0,0,0,a);
  const q=b.frame(0,-r,0),g=q.g(0,0);
  q.circle(0,0,.491);
  q.post(0,0,g-.227,.885-g,.49,ash,d?8:5,.435);
  q.post(0,0,.633,.31,.46,honey,d?8:5,.354);
  q.post(0,0,.942,3.238,.263,chalk,d?10:6,.177);
  q.post(0,0,4.18,.307,.223,honey,d?8:5,.421);
  if(d){
   q.post(0,0,.961,.132,.356,malachite,8);
   q.post(0,0,4.084,.162,.351,malachite,8);
   q.box(0,0,4.418,.777,.773,.106,chalk);
   q.post(0,0,.526,.098,.476,'brass',8);
   if(d===2){
    for(const s of sides){
     const base=q.frame(0,0,0,s===1?PI/8:PI+PI/8);
     base.box(0,-.432,-.331,.269,.064,.797,honey);
     base.box(0,-.467,-.304,.201,.023,.719,malachite);
     for(let i=0;i<3;i++){
      const zz=-.183+i*.227;
      const r=.073-.009*i;
      base.rod([0,-.479,zz],[0,-.496,zz],r,'brass',8);
      base.rod([0,-.491,zz],[0,-.51,zz],r*.508,'gold',8);
     }
    }
    for(const z of [1.128,1.302,3.897,4.031])q.post(0,0,z,.068,z<2?.301:.242,'brass',10);
    for(let i=0;i<6;i++){
     const p=q.frame(0,0,0,tau*i/6);
     p.rod([0,-.264,1.359],[0,-.196,3.895],.023,malachite,5);
    }
   }
  }
  const f=band.frame(0,0,0,a+span*.5).frame(0,-set,0);
  f.box(0,0,5.829,2*side+.166,.504,.266,'oak');
  arch(f,0,-.199,4.483,side-.239,.237,d?.391:0,honey,d===2?13:d?7:4,PI,0,true);
  if(d===2){
   arch(f,0,-.222,4.483,side-.258,.059,.049,'brass',16);
   for(const s of sides){
    f.beam([s*side,0,4.519],[s*side,0,5.959],.226,.228,'oak');
    f.beam([s*side,0,4.71],[s*.61,0,5.876],.219,.161,'wood');
    f.beam([s*(side-.063),0,5.843],[s*(side-.223),-.794,5.933],.131,.147,umber);
   }
  }
  // Negative y at this bearing is east. Bells descend towards the sunrise.
  const len=.5+.61*(1+cos(a+span*.5-.57));
  f.post(0,.127,5.833-len,len+.134,.023,'iron',5);
  bell(f,0,.127,5.856-len,.386+.077*cos(a),j%2?'brass':'copper');
  if(d===2){
   for(let i=0;i<5;i++){
    const z=5.87-len*(i+.11)/5;
    f.ellipsoid(0,.127,z,.072,.072,.103,i%2?'gold':malachite,6,3);
   }
  }
 }
 // The central bourdon is suspended above the open grass, not on a plinth.
 band.post(0,0,5.115,.94,.112,'iron',8);
 bell(band,0,0,5.19,1.257);
 const roof=[[6.077,4.909,malachite],[6.422,3.758,malachite],[7.529,2.485,malachite],[8.841,1.137]];
 turned(band,0,0,roof,8);
 band.post(0,0,5.987,.113,4.904,'cedar',8);
 band.post(0,0,8.831,.179,1.307,honey,8);
 band.post(0,0,9.008,1.341,.731,'amber',8);
 cupola(band,0,0,10.344,1.57,2.141,8,smoke);
 if(d)for(let j=0;j<8;j++){
  const a=tau*j/8,f=band.frame(0,0,0,a);
  f.post(0,-.924,8.931,1.479,.107,'oak',6);
  f.post(0,-4.853,6.168,.262,.068,'brass',6,.035);
  if(d===2){
   for(let i=1;i<roof.length;i++)f.rod([0,-roof[i-1][1],roof[i-1][0]],[0,-roof[i][1],roof[i][0]],.055,'copper',6);
   f.beam([0,0,5.914],[0,-4.907,5.914],.169,.172,umber);
   const g=band.frame(0,0,0,a+span/2);
   g.box(0,-4.529,5.971,3.788,.095,.155,'brass');
   for(let i=-4;i<=4;i++)g.box(i*.402,-4.498,5.791,.158,.116,.193,malachite);
  }
 }
 for(const s of sides){
  bed(ground(k,-8.219,.34+7.688*s,-1.56+.388*s),3.011,s<0?pink:bloom);
  bench(ground(k,-14.864,.32+6.638*s,-1.61-.448*s),3.066,.62,.473,honey);
 }
 // The smaller bell rack is close enough to see the clappers and tuning marks.
 const rack=ground(k,8.467,-2.951,1.453);
 rack.block(0,0,6.074,.724);
 for(const s of sides){
  bracePost(rack,s*2.753,0,3.472,.159);
  rack.beam([s*2.741,0,2.429],[s*1.833,0,3.229],.161,.171,'wood');
 }
 rack.box(0,0,3.188,6.16,.306,.297,umber);
 rack.box(0,0,3.488,6.33,.614,.124,malachite);
 rack.box(0,0,.499,5.438,.644,.176,'cedar');
 if(d)for(const s of sides){
  rack.beam([s*2.745,0,.177],[s*1.835,0,.537],.133,.143,'oak');
  rack.rod([s*.536,-.191,.689],[s*1.346,.096,.729],.036,flax,6);
  rack.ellipsoid(s*1.346,.096,.756,.126,.082,.099,madder,7,4);
 }
 for(let i=-3;i<=3;i++){
  const x=i*.637,l=.441+.136*(3+i);
  rack.post(x,0,3.29-l,l,.025,'rope',5);
  bell(rack,x,0,3.29-l,.229+i*.019);
  if(d===2){
   rack.box(x,-.155,3.21,.267,.082,.223,peacock);
   compass(rack,x,-.204,3.342,.094);
  }
 }
}


// The traveller's inn. A high roof keeps the rooms above the snow bank.
// Its projecting bay is supported by a splayed stone corbel, not a tower.
function oriel(k){
 const d=k.detail,n=8;
 k.post(0,0,4.611,1.214,.247,honey,n,1.41);
 k.post(0,0,5.808,.396,1.465,umber,n,1.393);
 k.post(0,0,6.204,2.881,1.267,['plaster','#e7c287'],n);
 k.post(0,0,9.085,.204,1.411,umber,n,1.575);
 cupola(k,0,0,9.313,1.84,3.078,8,malachite);
 if(!d)return;
 k.post(0,0,6.763,.149,1.394,'cedar',8);
 k.post(0,0,8.698,.167,1.384,'oak',8);
 for(let i=0;i<6;i++){
  const a=(i-2.5)*PI/4,b=k.frame(0,0,0,a);
  casement(b.frame(0,-1.17,0),0,6.943,.677,1.561,null);
  b.box(.459,-1.15,6.221,.159,.176,2.562,umber,a>0?-.12:.12);
  if(d===2){
   b.beam([0,-.199,4.674],[0,-1.36,5.901],.188,.202,'oak');
   b.box(0,-1.197,6.204,.829,.053,.415,malachite);
   compass(b,0,-1.253,6.409,.191);
  }
 }
}
function horseshoe(k){
 k.box(0,-1.091,4.52,.125,2.246,.165,umber);
 k.beam([0,0,3.464],[0,-1.456,4.571],.1,.125,'iron');
 const b=k.frame(0,-1.527,0,half);
 for(const s of sides)b.post(s*.338,0,4.119,.451,.024,'iron',5);
 b.rod([0,-.078,3.482],[0,.078,3.482],.799,'oak',12);
 for(const s of sides){
  const f=b.frame(0,0,0,s>0?PI:0);
  roundel(f,0,-.087,3.482,.708,madder,12);
  arch(f,0,-.099,3.482,.639,.073,0,'brass',12,tau);
  arch(f,0,-.126,3.49,.317,.158,.042,'gold',11,PI*2,PI);
  for(const t of sides){
   f.box(.397*t,-.101,3.49,.15,.057,.394,'gold');
   f.box(.417*t,-.107,3.863,.199,.069,.065,'brass');
   if(f.detail===2)for(const h of [3.557,3.724])f.rod([t*.397,-.131,h],[t*.397,-.148,h],.032,umber,6);
  }
 }
}
// The axle heights follow the four wheel contacts. Shafts rest on the bank.
function wagon(k){
 const d=k.detail;
 k.block(0,0,2.72,4.051);
 const wheels=[];
 for(const y of [-1.317,1.299])for(const s of sides){
  const x=1.135*s,r=y<0?.638:.759,z=k.g(x,y)+r-.024;
  const f=k.frame(x,y,0,-s*half);
  if(d)wheel(f,0,-.031,z,r,12);
  else f.rod([0,-.061,z],[0,.08,z],r,'oak',7);
  wheels.push([x,y,z]);
 }
 for(let i=0;i<4;i+=2)k.rod(wheels[i],wheels[i+1],.127,'oak',7);
 const h=max(...wheels.map(p=>p[2]))+.219;
 for(let i=0;i<4;i++){
  const [x,y,z]=wheels[i];
  k.box(x*.633,y,z-.062,.135,.302,h+.097-z,'oak');
 }
 k.box(0,0,h,1.928,3.776,.291,'cedar');
 for(const s of sides){
  k.box(s*.917,0,h+.272,.134,3.749,.768,'wood');
  k.box(0,s*1.812,h+.245,1.858,.136,.623,umber);
  k.box(s*.916,0,h+1.022,.174,3.946,.092,ironwood);
  const t=k.g(.673*s,-4.01);
  k.beam([.671*s,-1.106,h+.029],[.671*s,-4.123,t+.045],.116,.133,'oak');
  k.block(.671*s,-3.011,.183,2.247);
  if(d)for(let j=0;j<5;j++){
   k.box(s*.976,1.793-.89*j,h+.103,.126,.101,1.029,'oak');
   if(d===2)for(let i=0;i<3;i++)k.box(s*.982,0,h+.326+i*.235,.045,3.671,.168,i===1?'cedar':'wood');
  }
 }
 const z=h+1.375,n=d?10:6;
 for(let j=0;j<n;j++){
  const pt=(i,v,r)=>[cos(PI*i/n)*r,v,z+sin(PI*i/n)*r];
  k.face([pt(j,-1.853,.98),pt(j,1.853,.98),pt(j+1,1.853,.98),pt(j+1,-1.853,.98)],j===2||j===n-3?madder:ivory);
 }
 for(const s of sides){
  k.box(.959*s,0,h+1.083,.045,3.721,.316,ivory);
  arch(k,0,s*1.853-.051,z,.912,.086,d?.125:0,umber,n);
  if(d===2){
   for(let j=0;j<5;j++)k.box(s*.939,j*.901-1.803,h+.863,.077,.096,.519,'oak');
   k.rod([.666*s,-3.966,k.g(.666*s,-3.965)+.092],[.666*s,-4.128,k.g(.666*s,-4.127)+.066],.094,'iron',6);
  }
 }
 if(d){
  for(let j=-1;j<=1;j++)arch(k,0,j*.871-.04,z,.978,.034,.081,'rope',10);
  for(let i=-1;i<=1;i++){
   k.box(i*.56,-1.289,h+.29,.509,.839,.833,i?flax:'wood');
   k.box(i*.56,-1.289,h+1.123,.607,.874,.061,umber);
  }
  lamp(k,.897,-1.98,h+1.41,.68);
 }
}
function trough(k){
 k.block(0,0,3.233,1.081);
 k.box(0,0,-.31,3.04,.933,.947,'basalt');
 k.box(0,0,.636,2.964,.831,.031,'water');
 for(const s of sides){
  k.box(0,s*.457,.606,3.173,.141,.168,chalk);
  k.box(s*1.504,0,.606,.159,.951,.168,chalk);
  if(k.detail)k.box(0,s*.479,.403,3.136,.075,.068,'copper');
 }
 if(k.detail===2)for(let i=-2;i<=2;i++)for(const s of sides){
  const f=k.frame(0,0,0,s===1?PI:0);
  f.box(.521*i,-.469,.086,.47,.026,.283,honey);
  f.rod([i*.521,-.484,.248],[i*.521,-.536,.248],.054,'brass',6);
 }
}
function hostel(k){
 const inn=ground(k,-11.668,1.536,-half);
 house(inn,13.12,7.34,3,3.158,3.258,['plaster','#efcd95'],['roof','#863f31'],['oak','#9c412d'],{cross:true,rail:true});
 const facade=inn.frame(0,-3.67,0);
 if(k.detail===2){
  for(const x of [-2.624,5.248])flowerBox(facade,x,.702,1.384,x<0?peach:bloom);
  flowerBox(inn.frame(0,3.67,0,PI),0,3.756,1.308,pink);
 }
 for(const s of sides){
  dormer(inn,3.024*s,-3.302,9.803,1.328,smoke);
  textile(facade,2.31*s,-1.372,4.171,1.782,1.685,s>0?madder:night,saffron);
  if(k.detail)facade.box(2.31*s,-1.317,4.082,1.811,.145,.125,flax);
 }
 chimney(inn,4.764,.772,11.527,2.041);
 oriel(facade.frame(-5.825,-.558,0,-.593));
 if(k.detail)facade.beam([-5.825,0,4.015],[-5.825,-.653,5.044],.31,.37,'oak');
 if(k.detail)horseshoe(facade.frame(4.319,-.967,0));
 const stable=ground(k,-11.061,-8.319,-1.546);
 shed(stable,5.145,5.897,3.561,1.723,smoke);
 for(const y of [-1.328,.019,1.384]){
  const x=1.73;
  cask(ground(stable,x,y),.463);
 }
 if(k.detail){
  for(let i=0;i<4;i++)stable.box(0,2.916,.54+i*.517,5.078,.117,.264,'wood');
  for(const s of sides)stable.box(2.521*s,0,1.114,.118,5.923,.213,'oak');
  stable.box(0,0,3.29,.128,5.985,.164,umber);
  lamp(stable,0,-1.565,3.299,.93);
 }
 if(!k.detail){
  stable.box(0,2.916,1.007,5.078,.117,.423,'wood');
  for(const s of sides)stable.box(2.521*s,0,1.114,.118,5.923,.213,'oak');
 }
 stable.block(0,2.947,5.124,.256);
 for(const s of sides)stable.block(2.536*s,0,.211,5.885);
 wagon(ground(k,9.51,-1.376,-.127));
 trough(ground(k,8.686,6.74,half-.156));
 const rail=ground(k,10.026,7.118,half-.156);
 rail.block(0,0,6.477,.41);
 for(const x of [-3,0,3])bracePost(rail,x,0,1.491,.112);
 rail.box(0,0,1.306,6.484,.212,.182,umber);
 if(k.detail)for(const x of [-2.31,-1.246,1.38,2.467]){
  rail.rod([x,0,1.397],[x,-.143,1.397],.072,'brass',8);
  arch(rail,x,-.143,1.303,.107,.029,.035,'iron',10,tau);
 }
}


const pool=['water','#539698'];
function fountain(k){
 k.course?.('rose');
 fountainSpouts(k,'rose');
 const d=k.detail,n=d===2?24:d?16:10;
 k.circle(0,0,2.349);
 // Basalt footing goes into the grade. The narrow upper ring encloses the
 // pool so no path or walk surface is raised above the native grass.
 k.post(0,0,-.42,.81,2.314,ash,n,2.265);
 turned(k,0,0,[[.378,2.29,chalk],[.482,2.154,honey],[.729,2.168,malachite],[.809,2.272,chalk],[.934,2.297,chalk],[.934,2.031,honey],[.624,2.01]],n);
 k.post(0,0,.632,.086,2.043,pool,n);
 k.post(0,0,.68,1.028,.51,'limestone',n,.305);
 turned(k,0,0,[[1.579,.315,'brass'],[1.746,.423,malachite],[1.906,.701,'copper'],[2.032,1.059,'brass'],[2.109,1.049]],n);
 k.post(0,0,2.056,.044,1.025,pool,n);
 k.post(0,0,2.073,.897,.177,malachite,10,.114);
 turned(k,0,0,[[2.793,.153,'brass'],[2.912,.398,malachite],[3.046,.529,'brass'],[3.131,.542]],n);
 k.post(0,0,3.056,.053,.538,pool,10);
 k.post(0,0,3.092,.574,.071,'brass',8,.021);
 if(!d)return;
 k.post(0,0,1.471,.164,.448,malachite,12,.343);
 for(const z of [.781,1.277,2.193,2.762])k.post(0,0,z,.067,z<2?.479:.222,'brass',12);
 for(let j=0;j<8;j++){
  const a=j*PI/4,f=k.frame(0,0,0,a);
  // Carved metal petals around the crown.
  const p=[0,-.051,3.293],q=[0,-.361,3.779];
  for(const s of sides)f.face([p,[s*.147,-.149,3.636],q],s>0?'brass':'gold');
  f.post(0,-.191,3.619,.084,.046,'gold',6,.016);
  if(d===2){
   f.ellipsoid(0,-.72,1.904,.214,.357,.096,malachite,8,4);
   f.rod([0,-.509,1.807],[0,-1.015,2.024],.039,'brass',6);
  }
 }
 if(d===2){
  for(let i=0;i<n;i++){
   const f=k.frame(0,0,0,(i+.5)*tau/n);
   f.box(0,-2.15,.464,.524,.051,.225,i%3===0?malachite:chalk);
   f.rod([0,-2.152,.59],[0,-2.219,.59],.083,'brass',7);
   for(const s of sides)f.box(s*.146,-2.189,.519,.053,.023,.123,malachite,PI/4);
   f.box(.29,-2.169,.94-.009,.017,.232,.015,ash);
  }
 }
}
function roseArch(k,stations,r,arc,height){
 const d=k.detail,delta=arc/stations;
 const reach=r*sin(delta*.5),centre=r*cos(delta*.5);
 for(let j=0;j<=stations;j++){
  const a=-arc*.5+j*delta,b=k.frame(0,0,0,a).frame(0,r,0);
  const g=b.g(0,0);
  b.block(0,0,.893,.92);
  b.box(0,0,g-.283,.738,.757,.927,ash);
  b.box(0,0,g+.617,.792,.815,.146,chalk);
  b.box(0,0,g+.757,.281,.288,height-g-.636,'oak');
  if(d){
   b.box(0,0,height-.117,.479,.515,.232,flax);
   for(const h of [g+.874,height-.308])b.box(0,0,h,.316,.319,.102,'brass');
   for(let i=0;i<7;i++){
    const z=g+.815+i*(height-g-.728)/7;
    spray(b,.163*cos(i*2.41+j),-.166+.067*sin(i*1.43),z,.287,i+j,i%2?bloom:pink);
   }
   if(d===2){
    const p=t=>[.221*cos(t*tau),.198*sin(t*tau),g+.667+t*(height-g-.49)];
    for(let i=0;i<10;i++)b.rod(p(i/10),p((i+1)/10),.029,spruce,5,.026);
   }
  }
  if(j===stations)continue;
  const f=k.frame(0,0,0,a+delta*.5).frame(0,centre,0);
  const radius=reach-.13;
  arch(f,0,-.15,height,radius,.177,d?.333:0,umber,d===2?15:7);
  if(d===2)for(const s of sides){
   arch(f,0,s*.179,height,radius+.103,.068,.045,flax,15);
   for(let i=0;i<4;i++){
    const c=(.161+i*.414)*s;
    f.beam([sin(c)*radius,-.381,height+cos(c)*radius],[sin(c)*radius,.453,height+cos(c)*radius],.083,.102,'oak');
   }
  }
  const p=t=>[cos(t*PI)*reach,-.093+.194*cos(3*t*tau),height+sin(t*PI)*reach+.126*cos(t*5*PI)];
  for(let i=0;i<7;i++){
   const q=p((i+.5)/7);
   if(!d){
    f.ellipsoid(...q,.497,.327,.488,i%2?sage:moss,4,2);
    continue;
   }
   spray(f,...q,.391+.082*sin(2.48*i+j),i+7*j,[bloom,pink,peach][(j+i)%3]);
   if(d===2){
    f.rod(p(i/7),q,.043,spruce,5);
    f.rod(q,p((i+1)/7),.043,spruce,5);
    const s=[q[0]+.174*sin(i),q[1]-.153,q[2]-.33-.298*sin(4*i)];
    f.rod(q,s,.014,moss,4);
    leaf(f,s,-1.28+i*.93,.241,-.11,spruce);
    flower(f,...s,.106,bloom,i*2.61);
   }
  }
 }
}
function ewer(k,x,y,z,r){
 const f=k.frame(x,y,z);
 const n=k.detail===2?10:6;
 turned(f,0,0,[[0,r*.716,'clay'],[r*.558,r,'clay'],[r*1.408,r*.89,'copper'],[r*1.679,r*.401,'clay'],[r*2.113,r*.39,'brass'],[r*2.19,r*.506]],n);
 if(k.detail){
  f.post(0,0,r*2.167,r*.021,r*.411,ironwood,n);
  arch(f,r*.759,-.062,r*1.417,r*.447,r*.123,.125,'copper',11,1.791,-1.313);
  f.post(0,0,r*.772,.061,r*.991,peacock,n);
 }
}
function roses(k){
 const garden=ground(k,-10.453,1.239,-.762);
 fountain(garden);
 // The uphill foot of the colonnade is 38 cm above the spring.
 roseArch(garden,4,5.376,PI,5.354);
 for(const s of sides){
  bench(ground(garden,3.491*s,1.247,s*1.127),1.936,.603,.489,honey);
  bed(ground(garden,4.305*s,-1.981,-.417*s),2.552,s>0?bloom:peach);
 }
 // Opposite the court, jars wait on a narrow stone shelf above a second basin.
 const water=ground(k,8.881,-2.017,1.423);
 trough(water);
 const w=ground(water,0,1.122);
 const z=bench(w,3.708,.718,.959,honey);
 for(let i=-1;i<=1;i++)ewer(w,i*.897,0,z,.231+.026*i);
 const arbour=ground(k,10.334,7.95,1.76);
 for(const x of [-2.212,2.212]){
  arbour.block(x,0,.721,.821);
  bracePost(arbour,x,0,5.181,.165);
 }
 arch(arbour,0,-.191,5.064,2.036,.237,k.detail?.39:0,honey,k.detail===2?17:7,PI,0,true);
 for(let i=0;i<11;i++){
  const t=(i+.5)*PI/11,q=[2.221*cos(t),-.086,5.064+2.221*sin(t)];
  if(k.detail)spray(arbour,...q,.375,i,i%2?pink:bloom);
  else arbour.ellipsoid(...q,.424,.339,.413,i%2?sage:moss,4,2);
 }
}


// A small Romanesque chapel on the bend. The rose is laid in coloured glass
// between radial stone ribs. Its colours follow the dyes used at the pass.
function tracery(k,x,z,r){
 const d=k.detail,n=d===2?32:16;
 roundel(k,x,-.063,z,r,smoke,n);
 arch(k,x,-.163,z,r,.234,d?.181:0,chalk,n,tau);
 if(!d){roundel(k,x,-.096,z,r*.753,malachite,10);return}
 arch(k,x,-.216,z,r*.931,r*.075,.102,'brass',n,tau);
 const azure=['jewel','#286c88'],ruby=['jewel','#ac3139'],topaz=['jewel','#d49038'];
 const p=(a,u,v,h)=>[x+r*(u*cos(a)-v*sin(a)),-h,z+r*(v*cos(a)+u*sin(a))];
 for(let i=0;i<12;i++){
  const a=i*PI/6;
  const tip=p(a,.878,0,.098),base=p(a,.185,0,.098),c=p(a,.639,0,.155);
  for(const s of sides){
   const q=p(a,.646,s*.161,.103);
   k.face([base,c,q],i%2?azure:ruby);
   k.face([tip,c,q],i%2?topaz:azure);
   if(d===2){
    strip(k,p(a,.181,0,.168),p(a,.646,s*.161,.168),.042,chalk);
    strip(k,p(a,.646,s*.161,.168),p(a,.917,0,.168),.055,chalk);
   }
  }
  const [u,,v]=p(a,.65,0,.199);
  if(d===2){
   roundel(k,u,-.186,v,r*.079,i%3?topaz:ruby,9);
   arch(k,u,-.195,v,r*.075,.023,0,'gold',9,tau);
   k.rod(p(a+.262,.216,0,.199),p(a+.262,.938,0,.199),.034,'brass',6);
   const [q,,h]=p(a,r>1?1.076:1.132,0,.074);
   k.rod([q,-.162,h],[q,-.196,h],.045,'copper',6);
  }
 }
 compass(k,x,-.218,z,r*.243,peacock);
}
// A band of coloured quarries crosses the nine lancets. The flower at
// each centre is held in a brass ring, carrying the colours of the west rose.
const lapis=['jewel','#173657'],rubyGlass=['jewel','#772231'],honeyGlass=['jewel','#b67828'];
const lagoon=['jewel','#27595c'],silverGlass=['jewel','#5f8588'],lead=['iron','#3e3734'];
// Transom, pegged frames and two pairs of forged straps for the chapel.
function westDoor(k,x,t,r,h){
 for(let j=0;j<9;j++){
  const a=PI*j/9,b=PI*(j+1)/9;
  const p=(u,w,y=-.149)=>[x+r*w*cos(u),y,h+r*w*sin(u)];
  k.face([p(a,.381),p(a,.946),p(b,.946),p(b,.381)],j===4?rubyGlass:j%2?lapis:lagoon);
  k.face([p(a,.541,-.157),p((a+b)*.5,.831,-.157),p(b,.541,-.157)],honeyGlass);
 }
 k.box(x,-.237,h-.136,2*r+.072,.05,.066,'brass');
 for(const s of sides){
  const p=s*r;
  for(const a of [.081,.904])k.box(x+p*a,-.179,t+.065,.071,.042,h-t-.18,ironwood);
  for(const z of [.078,.766,1.388,1.977])k.box(x+p*.49,-.179,t+z,.761,.047,.059,ironwood);
  for(const z of [.385,1.705]){
   const q=(u,v,y=-.222)=>[x+s*r*u,y,t+z+v];
   k.face([q(.113,0),q(.206,.081),q(.318,0),q(.206,-.081)],'iron');
   k.face([q(.2,-.048,-.217),q(.36,-.026,-.217),q(.36,.026,-.217),q(.2,.048,-.217)],'iron');
   k.rod(q(.206,0),[x+s*r*.206,-.247,t+z],.03,'brass',6);
   k.post(x+p*.964,-.207,t+z-.112,.227,.047,'iron',6);
  }
  const u=x+p*.265;
  roundel(k,u,-.193,t+1.114,.144,'iron',10);
  k.rod([u,-.211,t+1.125],[u,-.264,t+1.125],.047,'brass',8,.031);
  arch(k,u,-.201,t+1.114,.127,.017,0,'brass',12,tau);
  for(const off of [-.181,.181]){
   k.face([[u,-.197,t+1.108+off+.067],[u+.048,-.197,t+1.108+off],[u,-.197,t+1.108+off-.067],[u-.048,-.197,t+1.108+off]],'iron');
   roundel(k,u,-.211,t+1.108+off,.021,'brass',6);
  }
 }
}
function quarries(k,x,z,w,h){
 const central=abs(x)<.01;
 const r=w*.5,middle=z+h*(central?.538:.53);
 // Four tapered petals around a pin, then four interleaved leaves.
 const rosette=(cx,cz,R,deep)=>{
  const n=deep?20:12;
  roundel(k,cx,-.107,cz,R,lead,n);
  roundel(k,cx,-.112,cz,R*.858,lapis,n);
  arch(k,cx,-.129,cz,R*.889,R*.106,0,'brass',n,tau);
  for(let i=0;i<8;i++){
   const a=i*PI*.25;
   const P=(u,v)=>[cx+R*(u*cos(a)-v*sin(a)),-.118,cz+R*(u*sin(a)+v*cos(a))];
   const tip=i%2?.675:.838;
   k.face([P(.11,0),P(.409,.144),P(tip,0),P(.409,-.144)],i%2?honeyGlass:central?rubyGlass:silverGlass);
  }
  roundel(k,cx,-.136,cz,R*.197,'gold',10);
 };
 panel(k,x,-.062,z+.022,w-.066,h-.027,central?lapis:lagoon);
 for(const s of sides){
  const side=x+r*.787*s;
  panel(k,side,-.069,z+.032,.082,h-.054,central?honeyGlass:lapis);
  panel(k,side-r*.11*s,-.074,z+.025,.022,h-.045,'brass');
 }
 for(let j=0;j<4;j++){
  const low=z+.089+(h-.14)*j/4,top=z+.089+(h-.14)*(j+1)/4,mid=(low+top)*.5;
  const a=[x,-.072,low],b=[x,-.072,top];
  for(const s of sides){
   const u=[x+r*.691*s,-.072,mid];
   k.face([a,b,u],j%2?lapis:lagoon);
   strip(k,[x,-.076,low],[u[0],-.076,mid],.026,lead);
   strip(k,[x,-.076,top],[u[0],-.076,mid],.026,lead);
   const v=x+r*.421*s;
   k.face([[v,-.08,low-.056],[v-.054,-.08,low+.026],[v,-.08,low+.111],[v+.054,-.08,low+.026]],j%2?honeyGlass:rubyGlass);
  }
 }
 panel(k,x,-.089,z+.026,.038,h-.024,'brass');
 for(const t of [.136,.362,.507,.686,.892])panel(k,x,-.095,z+h*t,w,.034,lead);
 for(const s of sides){
  strip(k,[x,-.096,middle],[x+r*.874*s,-.096,middle+.549],.024,'brass');
  strip(k,[x,-.096,middle],[x+r*.874*s,-.096,middle-.549],.024,'brass');
 }
 rosette(x,middle,r*.889,true);
 rosette(x,z+h+.122,r*.518,false);
}
function lancet(k,x,z,w,h){
 const r=w*.5;
 panel(k,x,-.037,z,w,h,smoke);
 roundel(k,x,-.039,z+h,r,smoke,k.detail?12:8);
 if(!k.detail)return;
 if(k.detail===1){
  panel(k,x,-.059,z+.073,w-.087,h-.097,lapis);
  panel(k,x,-.068,z+.025,.048,h-.05,'brass');
  for(const t of [.15,.34,.7,.9])panel(k,x,-.076,z+h*t,w,.043,lead);
  roundel(k,x,-.081,z+h*.53,r*.914,'brass',8);
  roundel(k,x,-.088,z+h*.53,r*.737,abs(x)<.01?rubyGlass:lagoon,8);
  roundel(k,x,-.097,z+h*.53,r*.327,honeyGlass,6);
 }
 arch(k,x,-.126,z+h,r,.124,.126,chalk,k.detail===2?9:5,PI,0,true);
 k.box(x,-.078,z-.14,w+.382,.281,.146,chalk);
 for(const s of sides)k.box(x+s*(r+.061),-.061,z,.129,.138,h,'sandstone');
 if(k.detail===2){
  quarries(k,x,z,w,h);
  arch(k,x,-.177,z+h,r+.13,.041,0,honey,13);
  k.box(x,-.177,z-.159,w+.466,.347,.076,honey);
  for(const s of sides){
   const u=x+s*(r+.091);
   k.post(u,-.144,z+.069,h-.134,.071,chalk,7);
   k.box(u,-.138,z-.031,.209,.236,.121,honey);
   k.box(u,-.138,z+h-.076,.203,.224,.11,chalk);
   k.post(u,-.146,z+h-.186,.108,.074,honey,7,.106);
   k.post(u,-.146,z+.087,.082,.091,honey,7,.067);
  }
 }
}
function buttress(k,x,H){
 const g=k.g(x,0)-.319;
 k.box(x,-.164,g,.525,.592,H-g,honey);
 k.box(x,-.251,g,.706,.776,1.197-g,ash);
 if(!k.detail)return;
 k.box(x,-.236,1.092,.753,.85,.181,chalk);
 k.box(x,-.202,H-.243,.679,.715,.253,chalk);
 if(k.detail===2){
  const course=(H-1.622)/8;
  for(let i=0;i<8;i++)k.box(x,-.448,1.314+i*course,.509,.065,course-.026,i%3===2?honey:['limestone','#c7b48e']);
  // Splayed setbacks shed water beside the window reveals. Their top
  // edges return into the pier, avoiding a lip where water would collect.
  const splay=(z,h,w,d,r,t,m)=>{
   const p=(X,Y,Z)=>[x+X,-Y,Z];
   for(const s of sides)k.face([p(s*w,0,z),p(s*w,d,z),p(s*r,t,z+h),p(s*r,0,z+h)],m);
   k.face([p(-w,d,z),p(w,d,z),p(r,t,z+h),p(-r,t,z+h)],m);
  };
  splay(1.271,.225,.362,.644,.261,.472,chalk);
  const mid=1.238+course*4;
  k.box(x,-.236,mid,.641,.666,.087,chalk);
  splay(mid+.084,.127,.321,.568,.261,.477,honey);
  k.box(x,-.211,H-.496,.651,.659,.086,'brass');
  splay(H-.416,.178,.289,.513,.337,.554,honey);
 }
}
function choirVents(k){
 // Narrow louvres flank the compass, opposite those above the rose.
 for(const s of sides){
  const x=1.506*s;
  panel(k,x,-.119,7.358,.349,.611,ironwood);
  roundel(k,x,-.122,7.965,.175,ironwood,10);
  arch(k,x,-.174,7.965,.178,.093,.154,chalk,7,PI,0,true);
  for(const t of sides)k.box(x+.218*t,-.131,7.334,.088,.184,.654,honey);
  for(let i=0;i<5;i++)k.beam([x-.179,-.149,7.426+.116*i],[x+.179,-.149,7.426+.116*i],.083,.044,malachite);
  k.box(x,-.174,7.283,.591,.261,.084,chalk);
 }
}
// Travellers can approach the back of the chapel from the north fields.
// A worn stone shelf below the choir windows carries wax lights and cut
// flowers. It stays inside the projection of the existing lower plinth.
function vigil(k){
 if(!k.detail)return;
 const shelf=.911;
 k.box(0,-.219,shelf-.157,2.69,.411,.122,honey);
 k.box(0,-.261,shelf-.044,2.849,.506,.056,chalk);
 for(const i of sides)for(const u of [.396,1.161]){
   k.box(i*u,-.162,.524,.16,.28,.243,honey);
   k.beam([i*u,-.095,.533],[i*u,-.386,.782],.139,.111,honey);
 }
 // One lamp on the right is enclosed against the wind.
 const x=.933;
 k.post(x,-.287,shelf,.06,.168,'copper',8,.132);
 k.post(x,-.287,shelf+.06,.218,.114,'amber',8,.117);
 k.post(x,-.287,shelf+.278,.118,.159,malachite,8,.032);
 if(k.detail!==2)return;
 for(const z of [.039,.248])k.post(x,-.287,shelf+z,.035,.132,'brass',8);
 for(let i=0;i<6;i++){
  const a=PI*i/3;
  k.post(x+.118*cos(a),-.287+.118*sin(a),shelf+.048,.219,.011,lead,4);
 }
 k.post(x,-.287,shelf+.395,.044,.029,'brass',6,.016);
 // The five sockets have waxed rims. Droplets run down the candles,
 // with one or two pools below each. Two wicks have burnt down to charcoal.
 k.box(-.036,-.308,shelf+.012,1.075,.31,.029,'copper');
 for(const s of sides){
  k.box(-.036+s*.522,-.308,shelf+.041,.033,.309,.044,'brass');
  k.box(-.036,-.309+s*.142,shelf+.041,1.057,.031,.044,'brass');
 }
 const wax=['linen','#ead297'],rim=['linen','#fff2c8'];
 for(const [i,u,H,on] of [[0,-.468,.148,1],[1,-.289,.231,0],[2,-.077,.146,1],[3,.103,.073,0],[4,.347,.223,1]]){
  const y=-.292+.054*sin(i*1.472),z=shelf+.046,t=z+H;
  turned(k,u,y,[[z-.006,.064,'copper'],[z+.025,.053,'brass'],[z+.034,.062,'brass'],[z+.037,.042]],8);
  k.post(u,y,z,H-.01,.046,ivory,9,.043);
  turned(k,u,y,[[t-.014,.042,rim],[t+.001,.047,rim],[t+.005,.037,wax],[t-.011,.013]],9);
  for(const s of sides){
   const a=s*.673+.314*sin(i),dx=u+.041*sin(a),dy=y-.041*cos(a);
   const h=H*(.35+.107*sin(i+2*s));
   k.post(dx,dy,t-h,h,.007,rim,5,.012);
   k.ellipsoid(dx,dy,t-h,.009,.009,.014,rim,5,2);
  }
  k.rod([u,y,t-.013],[u+.005,y,t+.022],.006,lead,4,.004);
  if(on){
   k.ellipsoid(u+.005,y,t+.028,.017,.017,.023,'amber',7,3);
   k.rod([u+.005,y,t+.029],[u+.017+.006*sin(i),y+.004,t+.078+.014*cos(i)],.017,'amber',6,.001);
  }
  k.post(u-.033,y-.049,shelf+.041,.007,.039,wax,7,.032);
  k.post(u+.046,y-.035,shelf+.041,.005,.024,ivory,6,.021);
 }
 // A glazed jar carries the same garden roses as the cloister's open book.
 const vessel=peacock;
 turned(k,-.869,-.34,[[shelf+.013,.092,'brass'],[shelf+.059,.109,vessel],
  [shelf+.193,.141,malachite],[shelf+.255,.071,vessel],[shelf+.314,.071,'brass'],[shelf+.336,.084]],10);
 for(let i=0;i<7;i++){
  const a=i*2.39,u=-.869+.138*cos(a),v=-.43+.018*sin(a),h=1.343+.071*sin(1.794*i);
  const p=[-.869,-.34,1.159],q=[u,v,h];
  k.rod(p,q,.012,moss,4);
  leaf(k,at(p,q,.592),a-.657,.104,.048,spruce);
  leaf(k,at(p,q,.791),a+.941,.106,.079,moss);
  flower(k,...q,.058+.018*cos(a),i%3===1?ivory:i%2?pink:peach,a);
 }
 for(let i=0;i<7;i++){
  const y=-.402-.057*sin(1.53*i),u=-.796+.293*cos(3.03*i);
  k.face([[u,y,.927],[u+.013,y+.031,.929],[u+.062,y+.028,.928]],i%2?peach:pink);
 }
}

function chapel(k){
 const d=k.detail,W=7.064,D=7.215,H=6.961;
 k.block(0,0,W+.988,D+1.135);
 k.box(0,0,-.446,W+.18,D+.18,.956,ash);
 k.box(0,0,.494,W,D,H-.494,['limestone','#d5c4a0']);
 k.box(0,0,H-.156,W+.251,D+.221,.295,honey);
 gable(k,W,D,H,3.68,smoke,['plaster','#dbc9a6'],.374,.481);
 for(const s of sides){
  const front=k.frame(0,s*D/2,0,s===1?PI:0);
  for(const a of sides)buttress(front,a*(W/2-.315),H);
  if(s<0){
   door(front,0,1.854,2.184,true);
   arch(front,0,-.353,2.188,1.196,.272,d?.332:0,'sandstone',d===2?19:9,PI,0,true);
   tracery(front,0,5.3,1.283);
   if(d){
    for(let i=-1;i<=1;i++){
     const x=i*.743,h=i===0?8.581:8.17;
     panel(front,x,-.106,7.622,.448,h-7.612,ironwood);
     roundel(front,x,-.109,h,.226,ironwood);
     arch(front,x,-.196,h,.237,.098,.131,chalk,9);
     if(d===2){
      for(const t of sides)front.box(x+t*.264,-.147,7.596,.092,.148,h-7.56,honey);
      for(let j=0;j<5;j++)front.box(x,-.131,7.644+(h-7.588)*j/5,.429,.067,.037,malachite);
     }
    }
    front.box(0,-.167,7.541,2.528,.269,.118,chalk);
   }
   for(const a of sides){
    front.post(a*1.321,-.226,.246,1.943,.158,chalk,d?10:5,.126);
    front.box(a*1.32,-.197,-.243,.417,.466,.574,ash);
    if(d){
     front.box(a*1.32,-.211,2.081,.431,.482,.178,chalk);
     sconce(front,a*1.893,2.993);
     front.post(a*1.313,-.211,.36,.126,.218,'brass',8);
     front.post(a*1.313,-.211,1.947,.126,.193,'brass',8);
    }
   }
   if(d===2){
    arch(front,0,-.378,2.191,1.238,.042,.046,'brass',29);
    for(let i=0;i<11;i++){
     const t=PI*(i+.5)/11;
     front.rod([1.372*cos(t),-.359,2.191+1.372*sin(t)],[1.372*cos(t),-.407,2.191+1.372*sin(t)],.048,peacock,8);
    }
   }
  }else{
   for(let j=-1;j<=1;j++)lancet(front,1.54*j,1.527,.757,j===0?3.649:2.817);
   vigil(front);
   if(d)compass(front,0,-.119,7.842,.697);
   if(d===1)for(const t of sides)panel(front,1.506*t,-.118,7.353,.349,.754,malachite);
   if(d===2)choirVents(front);
  }
  const side=k.frame(s*W/2,0,0,-s*half);
  for(const x of [-3.321,-1.131,1.131,3.321])buttress(side,x,H-.448);
  for(const x of [-2.227,0,2.227])lancet(side,x,1.934,.88,3.025);
  if(d)for(const f of [side,front]){
   if(f===front&&s<0){
    for(const a of sides)f.box(2.461*a,-.118,.437,2.183,.188,.205,chalk);
   }else f.box(0,-.118,.437,W+.201,.188,.205,chalk);
   if(d===2)for(let i=-8;i<=8;i++)if(f!==front||s>0||abs(i)>3)f.box(i*.388,-.165,6.492,.158,.224,.254,honey);
  }
 }
 // A double bell gable sits astride the ridge. Both arches are open.
 const cote=k.frame(0,-2.781,0);
 cote.box(0,0,9.574,2.757,.681,1.089,honey);
 cote.box(0,0,10.553,3.036,.882,.197,chalk);
 for(let i=-1;i<=1;i++)cote.box(i*1.189,0,10.741,.271,.593,1.129,chalk);
 for(const s of sides){
  const x=.591*s;
  arch(cote,x,-.286,11.837,.452,.195,d?.587:0,honey,d===2?9:6);
  if(d)cote.post(x,0,11.754,.676,.056,'iron',6);
  bell(cote,x,0,11.767,s<0?.318:.371);
 }
 gable(cote,2.633,.694,12.48,.974,malachite,chalk,.169,.228);
 finial(cote,0,0,13.482,.159);
}
function walkArcade(k){
 const d=k.detail,bays=4,w=2.698,L=w*bays,h=5.005,D=2.785;
 const cornice=k.frame(0,0,h-2.708);
 gable(cornice.frame(0,0,0,half),D,L,4.384,1.276,['roof','#884936'],honey,.377,.395);
 for(const s of sides){
  const y=s*D/2;
  cornice.box(0,y,4.006,L+.491,.342,.292,umber);
  for(let i=0;i<=bays;i++){
   const x=(i-bays*.5)*w;
   const g=k.g(x,y)-.316;
   k.block(x,y,.707,.707);
   k.box(x,y,g,.62,.62,.551-g,honey);
   k.post(x,y,.548,h-.524,.246,chalk,d?9:5,.173);
   if(d){
    k.box(x,y,h-.156,.554,.562,.185,chalk);
    k.post(x,y,h-.421,.283,.192,honey,8,.329);
    k.post(x,y,.534,.187,.317,'limestone',8,.229);
    if(d===2){
     for(const z of [.727,.841,h-.552,h-.437])k.post(x,y,z,.06,z>2?.212:.267,'brass',9);
     for(const z of [1.423,2.389,3.355])k.post(x,y,z,.063,.266-z*.014,honey,9);
     cornice.box(x,y,2.676,.248,.273,1.429,honey);
     for(const a of sides)if(i+a>=0&&i+a<=bays)cornice.beam([x,y,2.804],[x+.95*a,y,4.086],.23,.19,honey);
    }
   }
   if(i===bays)continue;
   arch(k,x+w/2,y-.177,h,w/2-.187,.24,d?.352:0,honey,d===2?11:6,PI,0,true);
   if(d===2)arch(k,x+w/2,y-.201,h,w/2-.215,.053,.033,'brass',13);
  }
 }
 if(d)for(let i=0;i<=bays;i++){
  const x=(i-bays*.5)*w;
  cornice.box(x,0,4.039,.19,D+.513,.202,'oak');
  if(i%2)lamp(cornice,x,0,4.059,.94);
 }
}
// A folio left open to dry on a sunlit seat in the cloister.
function folio(k,x,z){
 const b=k.frame(x,.018,z,-.133);
 b.box(0,0,.004,.699,.481,.038,umber);
 for(const s of sides){
  b.box(.183*s,0,.047,.314,.422,.062,ivory);
  const q=(u,v,h=0)=>[s*u,v,.144-.098*u+h];
  b.face([q(.011,-.211),q(.336,-.211),q(.336,.213),q(.011,.213)],ivory);
  b.face([q(.011,-.211),q(.336,-.211),[.336*s,-.211,.093],[.011*s,-.211,.093]],chalk);
  b.face([q(.011,.213),q(.336,.213),[.336*s,.213,.093],[.011*s,.213,.093]],chalk);
  b.face([q(.034,-.182,.003),q(.043,-.182,.003),q(.043,.179,.003),q(.034,.179,.003)],saffron);
  for(const t of sides){
   const corner=(u,v)=>q(.307-u,t*(.179-v),.004);
   b.face([corner(0,0),corner(.061,0),corner(.018,.018)],'gold');
   b.face([corner(0,0),corner(.018,.018),corner(0,.061)],'gold');
   b.face([corner(.022,.022),corner(.036,.047),corner(.054,.054),corner(.047,.036)],s<0?madder:peacock);
   b.face([q(.056,.154*t,.004),q(.22,.154*t,.004),q(.22,.162*t,.004),q(.056,.162*t,.004)],saffron);
  }
  for(let j=0;j<8;j++){
   const a=tau*j/8,p=(u,v)=>q(.184+u*cos(a)-v*sin(a),u*sin(a)+v*cos(a),.005);
   b.face([p(.001,.001),p(.047,.024),p(j%2?.079:.124,0),p(.047,-.024)],s<0?peacock:madder);
  }
 }
 b.box(0,0,.083,.026,.454,.064,'brass');
 b.box(-.064,-.24,.145,.041,.186,.007,madder);
 b.box(-.064,-.331,.056,.041,.005,.091,madder);
 for(let j=0;j<3;j++){
  const p=[.429,.147+j*.055,.019],q=[.939,.072+j*.078,.096];
  b.rod(p,q,.012,moss,4);
  leaf(b,at(p,q,.46),j*1.56,.182,.065,spruce);
  flower(b,...q,.075,j%2?peach:pink,j*.5);
 }
}
// Keep the original three trunks and the swept-circle clearance. Short,
// folded fans on an irregular crown catch light from below and break up the
// silhouette on the walk from the cloister to the north wall.
function cypress(k,h,r){
 k.circle(0,0,r+.036);
 k.post(0,0,-.211,2.338,.186,umber,7,.094);
 const d=k.detail,az=.361*h;
 const shadow=['leaves','#193628'],pine=['leaves','#284535'],middle=['leaves','#34553b'],sun=['leaves','#49633c'];
 const colour=[pine,middle,sun,['leaves','#3b5534'],['leaves','#33513b']];
 const g=(u,v)=>.5+.5*sin(2.363*u+11.846*v+az);
 const width=t=>r*(t<.159?.374+3.79*t:1-.662*t*t-.339*t**7);
 const pt=(t,a,r,l=0)=>[.039*sin(az+4.2*t)*t+r*cos(a)-l*sin(a),.061*sin(az-3*t)*t+r*sin(a)+l*cos(a),.94+(h-.94)*t];
 let previous;
 const n=d===2?9:7;
 for(const t of [0,.179,.457,.742,.94,1]){
  const ring=[];
  for(let i=0;i<n;i++){
   const a=tau*i/n+az+t*.469;
   ring.push(pt(t,a,.018+width(t)*(d?.633+.157*g(i,t):.87)));
  }
  if(previous)for(let i=0;i<n;i++){
   const j=(i+1)%n;
   k.face([previous[i],previous[j],ring[j]],i%3===0?pine:shadow);
   k.face([previous[i],ring[j],ring[i]],i%3===0?middle:pine);
  }
  previous=ring;
 }
 if(!d)return;
 // Loose fans of flat evergreen scales. Each fan emerges from the dark
 // crown and twists towards the light. Shape and colour stay fixed in motion.
 const count=d===2?Math.round(62*h*r):59;
 const noise=j=>{const n=sin(j*67.3918+2.33*h)*41781.517;return n-Math.floor(n)};
 for(let i=0;i<count;i++){
   const w=noise(i+7),v=noise(i+91),y=noise(i+119);
   const a=i*2.399+.227*(w-.5)+az;
   const t=.012+((i+.6)/count)**1.12*.933;
   const R=width(t+.034),s=min(.211,R*.491)*(d===2?.712+.316*v:1.383+.294*v);
   const lift=(d===2?.047+.038*y:.139+.057*y)*min(1,(1.012-t)*7.36);
   const b=R*(.83+.164*v),bend=.496*sin(a*4.107);
   const edge=(q,depth,u)=>pt(t+q*lift,a,b*depth,s*(u+q*bend));
   const root=edge(-.16,.684,0),spine=edge(1.248,1.015,.055),branch=at(root,spine,.54);
   const mid=colour[Math.floor(noise(i+913)*5)];
   for(const side of sides){
    const flank=edge(.633+.317*w,.908,side*(1.197-.486*y));
    k.face([root,flank,spine],side===1?pine:shadow);
    if(d===1){k.face([branch,flank,edge(1.813,1.083,side*.423)],mid);continue}
    const low=edge(.382,1.015+.092*y,side*.482);
    k.face([branch,low,edge(1.183+.511*noise(7*i+side),1.131+.087*v,side*(.671+.328*w))],side===1?mid:middle);
   }
   if(d===2){
    k.face([branch,edge(.653,1.14,-.369),edge(1.79,1.14+.046*v,.239*(w-.4))],mid);
    if(y>.449)k.face([branch,edge(.761,1.118,.272),edge(1.469,1.17,.666+.193*w)],v>.818?sun:middle);
    k.face([at(root,spine,.24),edge(.847,1.187,.302),edge(1.28,1.177+.046*w,.154-.45*v)],middle);
   }
 }
}
function abbey(k){
 chapel(ground(k,-11.431,-2.297,-1.522));
 walkArcade(ground(k,9.345,.589,1.622));
 cypress(ground(k,-13.179,4.737),7.733,.844);
 cypress(ground(k,-11.926,6.143),6.156,.703);
 cypress(ground(k,10.618,-7.496),6.364,.797);
 bed(ground(k,-8.848,4.085,-1.667),3.201,peach);
 bed(ground(k,6.317,-2.74,1.617),2.24,pink);
 const seat=ground(k,11.965,1.694,1.673);
 const top=bench(seat,2.186,.71,.437,honey);
 if(k.detail===2)folio(seat,-.312,top);
}

export const north=[
 {id:'wool',name:'峠の織場',x:-821,y:2281,yaw:.88027,radius:22,
  view:[-.41,11.9,-2.37,.095],note:'峠の風に干した織り布。機の上にはまだ、赤い糸を巻いた杼が残っている。',build:wool},
 {id:'cider',name:'林檎搾りの庭',x:-348,y:2403,yaw:1.59128,radius:24,
  view:[-.305,7.16,2.088,.118],note:'木ねじの下で、搾りたての果汁が銅の桶に落ちる。軒には輪切りの林檎。日中は振り返ると売り台にも実が並ぶ。',build:cider},
 {id:'chimes',name:'鈴の小苑',x:350,y:2428,yaw:-1.78205,radius:22,
  view:[-.34,-13.5,-.714,.18],note:'屋根の下を一周すると、鈴の丈が少しずつ変わる。いちばん長いのは南東の鈴。',build:chimes},
 {id:'hostel',name:'隊商の宿',x:76,y:2168,yaw:-.29378,radius:21,
  view:[3.211,-16.881,-.693,.207],note:'宿の二階に峠の織り布。右手の荷車を回り込んで、灯のともる軒先へ。',build:hostel},
 {id:'roses',name:'薔薇の水場',x:20,y:2336,yaw:-.87541,radius:21,
  view:[-.006,-4.21,-1.099,.154],note:'薔薇の枝をくぐり、石の水盤の縁へ。振り返ると、花のあいだから北の道が見える。',build:roses},
 {id:'abbey',name:'北都の修道庭',x:-32,y:2530,yaw:1.02478,radius:18,
  view:[1.644,14.31,-2.405,.221],note:'礼拝堂を見上げると、色硝子の花が咲いている。左の回廊を抜けると、腰掛けに開いた本と小さな花束。',build:abbey},
 {id:'pilgrim',name:'巡礼の路門',x:24,y:2873,yaw:-.86233,radius:20,
  view:[.24,-19.4,.016,.157],note:'門の灯の下に小さな蝋燭が並ぶ。石に刻まれた八芒星を、坂の下の前庭と塔の大扉にも探してみよう。',build:pilgrim}
];
