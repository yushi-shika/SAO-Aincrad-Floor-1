import {colors as C,lathe,line} from './watermarks-kit.js';
import {pin,ring,petal,sides,tau} from './upperwork-kit.js';
import {marketTray} from './market-basketry.js';
import {fruitHeap} from './market-orchard.js';
import {garlicBraid} from './market-braid.js';
import {marketFish} from './lake-fishery.js';
import {marketLoafRing,loafRailOffset} from './market-loaf.js';

const {sin,cos,PI}=Math;
const honeyJar=[['jewel','#ae3524'],['jewel','#c4772c'],['jewel','#777634'],['jewel','#87303c'],['jewel','#b18c37']];
const silver=['jewel','#91afa9'],belly=['linen','#e4c991'],fins=['linen','#795036'];
const leaf=['linen','#54733a'],sage=['linen','#928842'],clove=['linen','#ecdec1'];
const loaf=['linen','#c77826'],crust=['linen','#e8a34b'],purple=['linen','#8d6691'];
const lakeBack=['linen','#24626a'],willow=['wood','#b27b4b'];
const cloth=[C.night,C.cloud,C.red,C.blue,C.ochre];

// Silhouettes read at the scale of the sign. The blue-backed lake fish,
// a stalk of wheat, and the crossed shuttle also identify real stock.
export function sellersMark(k,x,y,z,r,trade,mat){
 const p=(u,v,off=0)=>[x+u*r,y-off,z+v*r];
 const shape=(color,...q)=>k.face(q.map(t=>p(...t)),color);
 if(trade==='fish'||trade==='smoke'){
  shape(mat,[-1.44,.04],[-.83,.465],[-.237,.575],[.347,.386],[.933,0],[.26,-.458],[-.472,-.489],[-.98,-.308]);
  shape(mat,[.643,0],[1.41,.583],[1.25,.029],[1.41,-.547]);
  shape(mat,[-.44,.342],[-.29,.791],[.32,.369]);
  shape(C.tar,[-1.018,.088,.004],[-.87,.217,.004],[-.764,.115,.004],[-.872,-.027,.004]);
 }else if(trade==='flax'){
  for(const a of sides)shape(mat,[-1.007,a*.452],[-.811,a*.632],[1.009,-a*.419],[.819,-a*.604]);
  shape(C.ochre,[-.239,0,.004],[0,.251,.004],[.244,0,.004],[0,-.25,.004]);
 }else if(trade==='willow'){
  shape(mat,[-1.18,.029],[1.16,.029],[.839,-.644],[-.812,-.644]);
  ring(k,x,y,z,.624*r,.157*r,mat,6,0,PI);
 }else{
  for(const a of sides)for(let j=0;j<3;j++){
   const v=-.538+j*.324;
   shape(mat,[.082*a,v],[(.482+j*.054)*a,v+.225],[.574*a,v+.415],[.074*a,v+.158]);
  }
  shape(mat,[-.074,-.74],[.074,-.74],[.074,.423],[-.074,.423]);
  shape(mat,[0,.31],[.142,.606],[0,.819],[-.131,.581]);
 }
}

function fish(k,l,x,y,z,length,salted,j){
 marketFish(k,l,x,y,z,length,salted,j);
}

function spice(k,l,x,y,z,n,bulbs){
 if(bulbs){garlicBraid(k,l,x,y,z,n);return}
 const h=2.29-z;
 if(l===0){
  k.rod([x,y,z+.071],[x,y,2.321],.017,sage,5);
  for(let j=0;j<9;j++){
   const a=(j-4)*.032;
   k.face([[x,y,2.148],[x+a-.038,y-.034*sin(j),z+.083],[x+a,y+.021*cos(j),z-.027*sin(j*1.72)],[x+a+.044,y,z+.151]],j%3?leaf:sage);
  }
 }else if(l===1){
  for(let i=0;i<8;i++){
   const xx=x+(i-3.5)*.041,zz=z+.018-.057*sin(1.347*i+n);
   const hue=i%3?purple:C.flax;
   k.rod([xx,y-.036,zz+.024],[xx,y-.034,zz+.158],.011,hue,5,.019);
   for(let m=0;m<3;m++)k.post(xx+.01*(m%2?1:-1),y-.044,zz+.037*m,.063,.007,hue,4,.024);
   k.post(xx,y-.029,zz+.142,.071,.022,leaf,4,.006);
  }
  k.post(x,y,z+h-.202,.039,.04,C.barkCord,6);
 }
}

function skeins(k,l,x,y,z,j,i){
 const colour=cloth[(j+i)%5],h=2.304-z;
 if(l===0){
  // Arms of a hank, crossed at the waist. The free lower bight turns
  // forward. The gaps are real and stay open when seen in profile.
  for(const a of sides){
   const p=[[x,y,2.338],[x+a*.066,y,2.181],[x+a*.052,y+.016*a,z+.7*h],
     [x-a*.021,y-.024*a,z+.54*h],[x-a*.063,y-.029,z+.194*h],[x-a*.041,y-.041,z+.027],[x,y-.043,z]];
   line(k,p,.027,colour,4);
  }
  k.box(x,y-.011,z+.48*h,.118,.123,.052,C.flax);
 }else if(l===1){
  k.post(x,y,2.192,.032,.073,C.hemp,6);
  k.box(x,y-.015,z+.49*h,.126,.127,.019,C.ochre);
 }else{
  const p=[[x,y-.026,2.328],[x+.043,y-.031,2.18],[x+.038,y-.021,z+.67*h],[x-.047,y-.056,z+.521*h],[x-.081,y-.046,z+.235*h],[x-.054,y-.069,z+.026],[x,y-.056,z]];
  line(k,p,.007,C.flax,3);
 }
}
function baskets(k,l,x,y,z,j){
 const r=j===1?.176:.144;
 if(l===0){
  lathe(k,x,y,z,[[0,0],[0,r*.67,C.oak],[.192,r,willow],[.231,r*1.034,C.ash],[.225,r*.91,C.bark],[.029,r*.52,C.bark]],10);
  ring(k,x,y-.035,z+.193,r*.993,.026,C.hemp,9,0,PI,.055);
  k.post(x,y,z+.171+r,2.322-z-.171-r,.014,C.barkCord,5);
 }else if(l===1){
  for(let j=1;j<4;j++)k.post(x,y,z+.047*j,.011,r*(.713+j*.081),C.hemp,10);
 }else{
  for(let i=0;i<10;i++){
   const u=r*cos(tau*i/10),v=r*sin(tau*i/10);
   k.rod([x+u*.669,y+v*.669,z],[x+u,y+v,z+.219],.008,C.cord,4);
  }
 }
}

function loafRing(k,l,x,y,z,j){
 marketLoafRing(k,l,x,y,z,j);
}
export function hangingStock(k,l,trade,side,d,i){
 const x=side*(trade==='bread'?loafRailOffset:1.308),y=-d*.318;
 if(l===0){
  k.rod([x-.764,y,2.325],[x+.764,y,2.325],.031,C.pine,7);
  for(const a of sides){
   const u=x+a*.672;
   k.rod([u,y,2.297],[u,-d*.366,2.701],.014,C.barkCord,5);
  }
 }else if(l===1){
  for(const a of sides){
   const u=x+a*.672;
   k.rod([u-.037,y,2.325],[u+.037,y,2.325],.047,C.cord,8);
  }
 }
 const n=trade==='flax'?6:trade==='bread'||trade==='willow'||trade==='herbs'?3:trade==='braids'?5:4;
 for(let a=0;a<n;a++){
  const u=x+(a-(n-1)*.5)*(1.21/n),v=y+.035*sin(a*1.895),z=1.561+.132*(.5+.5*cos(a*1.72+i*.714));
  switch(trade){
   case 'fish':case 'smoke':fish(k,l,u,v,z,2.248-z,trade==='smoke',a);break;
   case 'herbs':case 'braids':spice(k,l,u,v,z,a,trade==='braids');break;
   case 'flax':skeins(k,l,u,v,z,a,i);break;
   case 'willow':baskets(k,l,u,v,z,a);break;
   case 'bread':loafRing(k,l,u,v,z+.056,a);break;
  }
 }
}

function panel(k,x,y,dye,i,a,trade){
 const z=.586,q=k.frame(x,y,z);
 // Dyed bindings on the front of the original fabric panels. Only the
 // front is re-embroidered. Their board, bent hems and brass bar stay.
 const mat=a<0?[C.brick,C.lake,C.ochre,['wood','#91382c'],C.night][dye]:C.cloud;
 const dark=a<0?(dye===2?C.bark:C.cloud):[C.red,C.lake,C.bark,C.brick,C.night][dye];
 const band=(u,w,h,d,material)=>q.face([[-w,u,h-d],[w,u,h-d],[w,u,h+d],[-w,u,h+d]],material);
 band(0,.377,.013,.235,mat);
 band(-.004,.325,.216,.007,dark);band(-.004,.325,-.194,.007,dark);
 for(const s of sides){
  q.face([[s*.325,-.004,-.195],[s*.334,-.004,-.195],[s*.334,-.004,.216],[s*.325,-.004,.216]],dark);
  q.face([[s*.26,-.005,-.193],[s*.331,-.005,-.117],[s*.331,-.005,-.193]],dark);
  q.face([[s*.26,-.005,.211],[s*.331,-.005,.137],[s*.331,-.005,.211]],dark);
 }
 const type=a<0?trade:trade==='fish'||trade==='smoke'?'jar':i%2?'bread':'fruit';
 if(type==='jar'){
  q.face([[-.076,-.007,.09],[-.126,-.007,-.026],[-.112,-.007,-.121],[.112,-.007,-.121],[.126,-.007,-.026],[.076,-.007,.09]],dark);
  band(-.01,.094,.116,.022,dark);
  q.face([[-.039,-.011,-.026],[0,-.011,.026],[.039,-.011,-.026],[0,-.011,-.073]],mat);
 }else if(type==='fruit'){
  for(const s of sides){
   const pts=[];
   for(let j=0;j<12;j++)pts.push([s*.045+.096*cos(j*tau/12),-.007,-.031+.105*sin(j*tau/12)]);
   q.face(pts,dark);
  }
  q.face([[0,-.008,.061],[.009,-.008,.078],[.021,-.008,.133],[0,-.008,.143]],dark);
  petal(q,.011,-.007,.082,.389,.112,.049,dark);
  q.face([[-.103,-.011,.028],[-.081,-.011,.057],[-.064,-.011,.041],[-.091,-.011,.003]],mat);
 }else if(type==='herbs'||type==='braids'){
  for(const s of [-1,0,1]){
   const a=PI*.5+s*.482;
   petal(q,0,-.006,-.118,a,.281,.079,dark);
  }
  band(-.013,.073,-.074,.014,C.ochre);
 }else{
  sellersMark(q,0,-.008,.006,type==='fish'||type==='smoke'?.158:.18,type,dark);
 }
 if(type!=='fish'&&type!=='smoke')for(const s of sides){
  q.face([[s*.224,-.01,.007],[s*.247,-.01,.029],[s*.269,-.01,.007],[s*.247,-.01,-.016]],dark);
 }
}
// A small balance occupies the empty end of a few counters. It faces
// the narrow gap between stalls so both pans are visible on approach.
function balance(k,l){
 if(l===1){
  k.box(0,0,0,.412,.182,.037,C.oak);
  k.post(0,0,.027,.048,.071,C.bronze,8,.044);
  k.post(0,0,.061,.426,.019,C.brass,6,.011);
  k.beam([-.24,0,.41],[.24,0,.444],.019,.022,C.bronze);
  pin(k,0,-.026,.427,.042,C.rim,.061,9);
  for(const a of sides){
   const x=.218*a,h=.121+.016*a;
   lathe(k,x,0,h,[[0,0],[.038,.097,C.bronze],[.056,.101,C.rim],[.05,.088,C.brass],[.009,0,C.bronze]],10);
   for(let j=0;j<3;j++){
    const t=tau*j/3;
    k.rod([x+.093*cos(t),.094*sin(t),h+.047],[x,0,h+.304],.004,C.brass,3);
   }
  }
 }else if(l===2){
  for(const a of sides)k.rod([0,-.011,.391],[a*.213,-.011,.42+.016*a],.006,C.rim,4);
  pin(k,0,-.038,.427,.018,C.iron,.019,7);
  k.post(0,0,.473,.051,.022,C.rim,6,.008);
  for(const a of sides)k.post(.043*a,0,.042,.035,.019,C.iron,7,.014);
 }
}
function spools(k,l,i){
 for(let j=0;j<3;j++){
  const x=j===1?-.055:.027,y=(j-1)*.189,h=[.212,.288,.164][j];
  if(l===1){
   const dye=cloth[(j+i+2)%5];
   lathe(k,x,y,0,[[0,.099],[.026,.099,C.pine],[.033,.078,C.ash],[h-.032,.078,dye],
      [h-.025,.099,C.ash],[h,.099,C.pine],[h,.021,C.ash],[h-.006,0,C.tar]],9);
  }else if(l===2){
   for(const a of sides)line(k,Array.from({length:10},(_,n)=>{
    const t=tau*n/9;
    return [x+.08*cos(t),y+.08*sin(t),h*.5+(h-.099)*a*(n/9-.5)];
   }),.005,C.flax,3);
  }
 }
}
export function counter(k,l,w,d,dye,i,trade,stock=fn=>fn()){
 const v=-d*.31-.427,y=-d*.314,side=i%2?1:-1;
 if(l>0)stock(()=>{
  const u=side*(w*.5-.237),top=.911;
  if(trade==='fish'||trade==='smoke'||trade==='herbs')balance(k.frame(u,-d*.287,top,-side*.947),l);
  if(trade==='flax')spools(k.frame(u,-d*.287,top),l,i);
 });
 if(l===0){
  k.box(0,v,.748,w*.881,.128,.103,C.bark);
  k.box(0,v-.06,.187,w*.873,.055,.025,C.ash);
  for(const a of sides)k.box(.439*w*a,v,.121,.113,.133,.702,C.pine);
  // From afar each heap of fruit is a single turned mound on its dish.
  stock(()=>{
   for(let j=-2;j<=2;j++)if((i+j+2)%4)fruitHeap(k,0,j*w*.167,y,(i*3+j+2)%5,i,j);
  });
 }else if(l===1){
  for(let j=-2;j<=2;j++){
   const x=j*w*.167;
   marketTray(k,1,x,y,i,j);
   const u=w*j*.177;
   for(const z of [.195,.789])if(z<.2||Math.abs(j)<2)pin(k,u,v-.103,z,.023,C.brass,.06,6);
  }
  // The sewn panels sit above the wooden field on the old counter.
  for(const a of sides){
   const x=a*w*.343,b=v-.126;
   k.box(x,b,.874,.804,.042,.036,C.bark);
   panel(k,x,b+.014,dye,i,a,trade);
   for(const s of sides)pin(k,x+.319*s,b-.022,.84,.023,C.rim,.057,7);
  }
 }else{
  for(let j=-2;j<=2;j++){
   const x=j*w*.167,batch=(i*3+j+2)%5;
   marketTray(k,2,x,y,i,j);
   stock(()=>{
   if((i+j+2)%4){
    // Apples, oranges, pears, pomegranates or quinces resting on the dish.
    fruitHeap(k,2,x,y,batch,i,j);
   }else{
    for(let q=0;q<3;q++){
     const a=q*tau/3,u=x+.141*cos(a),v=y+.142*sin(a);
     lathe(k,u,v,0,[[1.072,.112],[1.154,.107,honeyJar[batch]],[1.191,.089,honeyJar[batch]],
       [1.212,.077,C.flax],[1.225,.075,C.barkCord],[1.261,.067,C.flax],[1.28,0,C.cloud]],8);
     k.face([[u-.03,v-.086,1.214],[u+.03,v-.086,1.214],[u+.029,v-.11,1.134],[u,v-.111,1.12],[u-.03,v-.11,1.134]],C.cloud);
     pin(k,u,v-.117,1.17,.014,C.ochre,.022,5);
    }
   }
   });
  }
 }
}

