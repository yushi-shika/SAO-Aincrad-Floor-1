import {pin,ring,line,sides,tau,brass,gold,pitch,ink,bronze} from './upperwork-kit.js';
import {colors as C,sunset} from './watermarks-kit.js';
const {cos,sin,PI}=Math;
const boards=[['wood','#25646e'],['wood','#296c75'],['wood','#23717b'],['wood','#2a6670']];
const deep=['wood','#153943'],light=['wood','#529394'],shadow=['linen','#1e1816'];

function door(k,s,j){
 const f=k.frame(s*1.048,-.125,3.936,-s*.052);
 if(!j){
  f.box(s*.461,0,0,.926,.094,2.678,deep);
  for(let i=0;i<5;i++)f.box(s*(.103+.179*i),-.056,.051,.173,.048,2.58,boards[(i+(s<0?2:0))%4]);
  for(const h of [0,1.064,2.556])f.box(s*.461,-.076,h,.939,.077,.122,light);
  for(const u of [.059,.864])f.box(s*u,-.074,.043,.119,.069,2.595,boards[0]);
  f.beam([s*.104,-.083,2.574],[s*.817,-.083,1.176],.101,.053,light);
  if(s===1)sunset(f,.459,-.126,.593,.34,C.ochre,C.cloud);
  return;
 }
 if(j===1){
  for(const z of [.163,1.12,2.521]){
   f.box(s*.353,-.128,z-.035,.826,.032,.07,pitch);
   f.post(-.041*s,-.143,z-.11,.22,.052,pitch,8);
   f.post(-.041*s,-.143,z-.053,.039,.061,brass,8);
   f.rod([-s*.042,-.139,z],[-s*.092,-.236,z],.034,pitch,7);
   pin(f,s*.753,-.155,z,.062,pitch,.021);
  }
  f.box(s*.029,-.104,.021,.026,.052,2.644,light);
  if(s<0){
   ring(f,-.711,-.177,.604,.103,.023,bronze,14,0,tau,.019);
   pin(f,-.711,-.19,.698,.049,brass,.101);
  }
 }else{
  for(const z of [.163,1.12,2.521])for(const a of [.14,.469,.753])pin(f,s*a,-.167,z,.023,brass,.027,6);
  for(const x of [.053,.862])for(const z of [.051,2.594])pin(f,s*x,-.139,z,.021,C.iron,.029,6);
 }
}

function sailcloth(k,j){
 const p=k.frame(-.163,0,4.08);
 const flap=(x,y,z,w,h,mat)=>{
  // Tucked sides and the slightly sagging selvage of each folded bolt.
  const point=(i,t)=>{
   const a=i/9;
   return [x+w*(a-.5),y+.027*cos(i*1.28)+.042*(t-.5)**2,z+h*t-.041*sin(PI*a)+.012*cos(1.38*i)];
  };
  for(let i=0;i<9;i++)p.face([point(i,0),point(i+1,0),point(i+1,1),point(i,1)],mat);
  for(const edge of [0,9]){
   const a=point(edge,0),b=point(edge,1);
   p.face([a,b,[b[0],-.268,b[2]],[a[0],-.268,a[2]]],mat);
  }
  for(let i=0;i<9;i++){
   const a=point(i,1),b=point(i+1,1);
   p.face([a,b,[b[0],-.266,b[2]],[a[0],-.266,a[2]]],mat);
  }
 };
 if(!j){
  p.box(0,-.362,.008,1.236,.169,.644,C.flax);
  for(let i=0;i<5;i++)flap(.013*sin(i*3.44),-.469-.009*cos(i),.059+i*.131,1.298+.031*cos(i*2.8),.144,i===2?C.blue:i%2?C.cloud:C.flax);
  // Laid rolls of spare canvas behind the bale.
  for(let n=0;n<4;n++){
   const x=.568-n*.327,t=1.15+.222*cos(1.916*n);
   const base=[x,-.294,.667],top=[x+.068-.046*n,-.296,.67+t];
   p.rod(base,top,.141,[C.blue,C.flax,C.salt,C.night][n],10,.134);
  }
 }else if(j===1){
  for(const s of sides){
   p.box(.446*s,-.513,.016,.069,.039,.719,C.barkCord);
   p.box(.446*s,-.387,.702,.068,.266,.026,C.barkCord);
   p.box(.446*s,-.521,.346,.084,.045,.091,C.iron);
   p.box(.446*s,-.532,.367,.048,.036,.044,brass);
  }
  for(let n=0;n<4;n++)for(const z of [.855,1.406]){
   const x=.568-n*.327,t=1.15+.222*cos(1.916*n),at=h=>[x+(.068-.046*n)*((h-.67)/t),-.294,h],v=z+.043*cos(n);
   p.rod(at(v),at(v+.056),.147,n%2?C.ochre:C.barkCord,10);
   if(z>1.){
    p.rod(at(t+.603),at(t+.653),.14,n%2?C.salt:C.blue,10);
    p.post(at(.67+t)[0],-.296,.67+t,.009,.075,C.barkCord,9);
   }
  }
  p.box(.05,-.531,.099,.421,.024,.379,C.cloud,-.05);
  sunset(p,.05,-.558,.29,.163,C.red,C.blue);
 }else{
  for(const i of [0,1])p.rod([-.109,-.547,.442],[.407,-.547,.65+.04*i],.008,C.cord,4);
  pin(p,-.11,-.554,.443,.022,bronze,.027);
  for(const a of sides)for(const u of sides)p.box(.445*a+.025*u,-.536,.044,.009,.011,.63,C.cord);
 }
}

function tackle(k,j){
 const pole=k.frame(0,0,6.884);
 if(!j){
  pole.box(0,-.254,0,.195,.67,.166,C.oak);
  pole.box(0,-.526,-.014,.243,.097,.202,deep);
  pole.box(0,-.342,-.169,.113,.135,.169,C.iron);
  pin(pole,0,-.497,-.321,.182,C.oak,.149,14);
  // The left fall ends at the timber cleat. The other turns into a
  // two-part bridle with both ends secured under the visible lashings.
  line(k,[[-.167,-.469,6.637],[-.896,-.457,4.857]],.025,C.hemp,6);
  line(k,[[.179,-.472,6.542],[.056,-.524,5.542]],.026,C.hemp,6);
  for(const s of sides)line(k,[[.056,-.524,5.451],[-.163+.446*s,-.515,4.777]],.022,C.cord,6);
 }else if(j===1){
  for(const s of sides){
   pole.box(s*.103,-.477,-.015,.031,.083,.194,C.iron);
   pole.beam([s*.471,-.141,-.101],[s*.086,-.477,.071],.054,.056,C.oak);
   pin(pole,0,s<0?-.516:-.367,-.321,.197,bronze,.029,16);
  }
  ring(pole,0,-.521,-.321,.188,.032,gold,18);
  pole.box(0,-.524,-.345,.089,.035,.357,pitch);
  pin(pole,0,-.565,-.321,.061,brass,.056,10);
  ring(pole,0,-.476,-.321,.205,.034,C.hemp,14,-.115,2.741,.036);
  ring(k,.056,-.556,5.494,.082,.027,bronze,14,0,tau,.044);
  k.rod([.06,-.526,5.569],[.066,-.524,5.665],.044,C.barkCord,7);
  k.box(-.915,-.434,4.685,.08,.089,.326,C.oak);
  for(const z of [4.813,4.859,4.894])k.box(-.923,-.458,z,.159,.111,.033,C.hemp);
 }else{
  for(let i=0;i<6;i++){
   const a=tau*i/6;
   pin(pole,.117*cos(a),-.536,-.321+.117*sin(a),.024,pitch,.023,6);
  }
  pin(pole,0,-.583,.086,.043,brass,.051,6);
  for(const z of [5.603,5.643])pin(k,.064,-.565,z,.016,brass,.024,6);
 }
}

function dryNet(k,j){
 const n=k.frame(3.302,0,4.885);
 const pos=(u,v,t=0)=>[(u-.5)*2.138,-.395-.046*sin(PI*u)+.059*v+t,-.782*v-(.138+.157*v)*sin(PI*u)+.046*cos(4*PI*u)*v];
 if(!j){
  for(const s of sides)n.beam([s*1.071,.023,-.242],[s*1.071,-.446,.042],.068,.085,C.old);
  line(n,Array.from({length:11},(_,i)=>pos(i/10,0)),.023,C.hemp,5);
 }else if(j===1){
  for(let i=0;i<10;i++){
   const [x,y,z]=pos((i+.5)/10,0);
   n.rod([x-.072,y,z],[x+.072,y,z],.058,i===0||i===5||i===9?C.red:C.ochre,7);
  }
  // Six rows of knotted diamond mesh, open between the cords.
  const p=(i,r,dx=0)=>pos((i+dx)/20,r/6);
  for(let row=0;row<6;row++)for(let i=row%2;i<=20;i+=2)for(const d of sides){
   if(i+d<0||i+d>20)continue;
   n.face([p(i,row,-.062),p(i,row,.062),p(i+d,row+1,.062),p(i+d,row+1,-.062)],row%2?C.cord:C.hemp);
  }
  line(n,Array.from({length:11},(_,i)=>pos(i/10,1)),.014,C.barkCord,5);
  for(const u of [0,1])line(n,[pos(u,0),pos(u,1)],.012,C.hemp,5);
  for(let i=0;i<=10;i+=2){
   const [x,y,z]=pos(i/10,1);
   n.post(x,y,z-.074,.092,.035,'iron',5,.024);
  }
 }else{
  for(let i=0;i<10;i++){
   const [x,y,z]=pos((i+.5)/10,0);
   for(const s of sides)n.rod([x+.039*s,y,z],[x+.055*s,y,z],.062,C.cloud,7);
  }
 }
}

export function sailLoft(k,j){
 for(const s of sides)door(k,s,j);
 if(!j){
  k.box(0,-.281,3.865,1.814,.046,2.874,shadow);
  for(const s of sides){
   k.box(s*.96,-.183,3.83,.174,.39,2.944,C.oak);
   k.box(s*.894,-.379,3.981,.058,.066,2.655,deep);
   k.beam([s*.813,-.156,3.608],[s*.813,-.459,3.922],.109,.138,C.bark);
  }
  k.box(0,-.235,3.808,2.29,.496,.198,C.old);
  k.box(0,-.272,3.984,2.186,.584,.085,C.oak);
  k.box(0,-.184,6.702,2.381,.467,.19,C.bark);
  k.box(0,-.204,6.861,2.528,.492,.052,C.paint);
 }else if(j===1){
  for(let i=0;i<9;i++)k.box((i-4)*.193,-.314,4.063,.186,.027,2.637,i%2?ink:['wood','#2e231e']);
  k.box(0,-.441,6.821,2.288,.022,.031,C.brass);
  k.box(0,-.568,4.024,2.192,.018,.02,bronze);
  for(const s of sides)for(const z of [3.941,6.676]){
   k.box(s*.964,-.237,z,.221,.322,.09,C.iron);
   pin(k,s*.962,-.417,z+.044,.03,C.brass,.033,7);
  }
 }else{
  for(let i=-3;i<=3;i++)pin(k,.274*i,-.579,4.039,.011,C.iron,.024,6);
 }
 sailcloth(k,j);tackle(k,j);dryNet(k,j);
}
