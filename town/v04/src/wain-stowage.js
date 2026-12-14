// What the five covered wains carry: the lake's catch, a chandler's stock,
// milled flour, a clockmaker's commission and the dyer's finished cloth.
import {sides,tau,hemp,twine,hide,iron,black,edge,polish,brass,gilt,ivory,pitch,curve,circle,strip,tube,sawn,shaded,stud,hitch} from './wain-fittings.js';
import {baulk,sack,sackMouth,cask,creel,coil,bolt,crate,trainWheel,catchFish} from './wain-goods.js';
import {lathe} from './watermarks-kit.js';
import {ring,pin} from './upperwork-kit.js';
const {sin,cos,PI,hypot,min,max,abs,sqrt,floor}=Math;
const deck=1.027;
const jit=i=>{const v=sin(i*12.9898+1.3)*43758.5453;return v-floor(v)-.5};

// --- Medai: creels from the morning boats -------------------------------
const willow=['wood','#b98a52'],osier=['wood','#7d5a36'],silver=['jewel','#9fb5b0'],lakeBack=['jewel','#2f6068'];
const cork=['wood','#b58d5f'],netting=['linen','#33514f'],fern=['linen','#56703a'],ice=['lime','#d5dcd8'];
export const creels=[[-.62,-.28,.26,.62,0],[-.08,.02,.25,.6,1],[-.63,.3,.26,.64,0],[.45,.3,.2,.46,1],[-.1,.6,.26,.6,0],
 [.62,.78,.2,.48,0],[-.62,.9,.26,.62,1],[.3,1.15,.26,.6,0],[-.25,1.38,.2,.46,0],[-.7,1.42,.2,.44,1],[.7,1.42,.2,.47,0]];
// A second tier stands on the lids of the near creels, where the rolled
// side shows it to the quay. Fish for the smoke house hang above them.
export const upperCreels=[[-.62,-.28,.19,.42,0,.664],[-.64,.31,.2,.44,1,.685],[-.6,.9,.185,.4,0,.03]];
export const strings=[-1.42,-.98,-.52,.62,1.2];
function strung(k,b,y,n){
 const x=-1.005,top=2.575;
 if(b===1){
  k.rod([x,y,top],[x,y,top-.16-.09*(n-1)],.0045,twine,3);
  for(let j=0;j<n;j++){
   // Head up on a withy through the gills, turned a little by the next one.
   const a=.5+1.9*j+y*3,l=.3+.05*jit(j+y*10),u=cos(a),v=sin(a),z=top-.14-.09*j;
   const p=(w,t,d=0)=>[x+u*w*l+.03*u*(j-1),y+v*w*l+.03*v*(j-1)+d,z-t*l];
   k.face([p(0,0),p(-.13,.3),p(-.1,.68),p(0,.84)],lakeBack);
   k.face([p(0,0),p(.13,.3),p(.1,.68),p(0,.84)],silver);
   k.face([p(0,.8),p(-.1,1),p(0,.93),p(.1,1)],lakeBack);
  }
 }else if(b===2){
  circle(k,7,a=>[x+.03*cos(a),y+.03*sin(a),top-.15+.006*cos(a)],.004,osier,[0,0,1],3);
  for(let j=0;j<n;j++){
   const a=.5+1.9*j+y*3,l=.3+.05*jit(j+y*10),z=top-.14-.09*j;
   pin(k,x+cos(a)*.03*l+.03*cos(a)*(j-1)-.012,y+sin(a)*.03*l+.03*sin(a)*(j-1),z-.1*l,.008,['jewel','#1d2426'],.003,5);
  }
 }
}
function tray(k,b,x,y,z,turn,stock){
 const q=k.frame(x,y,z,turn),w=.74,l=.5,h=.15,wood=['wood','#9a7a55'];
 if(b===0){
  q.box(0,0,0,w,l,.02,wood);
  for(const a of sides){q.box(a*(w/2-.011),0,.02,.022,l,h-.02,wood);q.box(0,a*(l/2-.011),.02,w-.044,.022,h-.02,['wood','#86694a'])}
  if(stock)shaded(k,.7,()=>q.box(0,0,.02,w-.05,l-.05,.07,stock===1?ice:fern));
 }else if(b===1){
  for(const a of sides)q.box(a*(w/2+.004),0,h-.05,.012,.1,.03,osier);
  if(stock)for(let i=0;i<6;i++){
   const u=-.27+i*.108;
   catchFish(q,u,.02*jit(i+x*9),.094,.4+.05*jit(i),.12*jit(i*3+1)+(i%2?PI:0),lakeBack,silver,.01);
  }
 }
}
function catchOfTheLake(part){
 const {k,b,F}=part;
 if(b<0){
  if(b===-1)k.box(-.62,.3,deck+.6,.4,1.5,.46,willow);
  if(b===-2){
   k.box(-.02,.56,deck,1.7,2.12,.56,willow);
   k.box(0,-1.18,deck,1.6,.6,.42,['wood','#9a7a55']);
  }
  return;
 }
 for(const [i,[x,y,r,h,open]] of creels.entries()){
  creel(k,b,x,y,deck,r,h,i%3===1?['wood','#a67c4b']:willow,osier,!!open,i*.7);
  if(open&&b===1)for(let j=0;j<4;j++){
   const a=i+j*1.6;
   catchFish(k,x+.07*cos(a),y+.07*sin(a),deck+h*.94+.012*j,.3,a,lakeBack,silver,.02);
  }
 }
 for(const [i,[x,y,r,h,open,lift]] of upperCreels.entries()){
  const z=deck+(i===2?.62*1.07:lift);
  creel(k,b,x,y,z,r,h,i%2?willow:['wood','#a67c4b'],osier,!!open,1.1+i);
  if(open&&b===1)for(let j=0;j<3;j++)catchFish(k,x+.05*cos(j*2.1),y+.05*sin(j*2.1),z+h*.94+.012*j,.26,j*2.1,lakeBack,silver,.02);
 }
 for(const [i,y] of strings.entries())strung(k,b,y,3+(i%2));
 // Trays of the day's best on fern and crushed ice, nearest the tailboard.
 for(let j=0;j<3;j++)tray(k,b,-.46,-1.2,deck+j*.152,.03*jit(j),j===2?1:0);
 for(let j=0;j<2;j++)tray(k,b,.44,-1.17,deck+j*.152,-.04+.05*jit(j+4),j===1?2:0);
 cask(k,b,.58,-.3,deck,.27,.7,['wood','#8b6a48'],iron);
 // A withy eel trap rides on the creels behind the rolled side.
 const a=[.2,-.02,deck+.83],c=[.26,1.3,deck+.8];
 if(b===0){
  tube(k,[a,c],t=>.165-.105*t,(i,j)=>i%2?willow:osier,10,false);
  shaded(k,.4,()=>k.face(Array.from({length:10},(_,i)=>[a[0]+.15*cos(tau*i/10),a[1]+.03,a[2]+.15*sin(tau*i/10)]),['linen','#2e2a24']));
 }else if(b===1){
  for(const t of [0,.3,.62,.96]){
   const r=.168-.105*t,y=a[1]+(c[1]-a[1])*t;
   circle(k,10,q=>[a[0]+(c[0]-a[0])*t+r*cos(q),y,a[2]+r*sin(q)],.008,osier,[0,1,0],4);
  }
  k.rod(c,[c[0],c[1]+.05,c[2]],.062,cork,7,.05);
  // Head rope and corks of the drift net thrown over the tailboard.
  const head=[];
  for(let i=0;i<=8;i++)head.push([-.82+i*.205,-1.752,1.462-.02*sin(PI*i/8)]);
  curve(k,head,.011,hemp,[0,0,1],4);
  for(let i=0;i<8;i++)k.ellipsoid(-.72+i*.205,-1.757,1.468,.03,.046,.03,cork,6,3);
 }else if(b===2){
  // Mesh of the same net, hanging wet against the boards.
  for(let i=0;i<=10;i++){
   const x=-.82+i*.164;
   k.rod([x,-1.754,1.455],[x+.02*jit(i),-1.762,1.1+.03*jit(i+7)],.0035,netting,3);
  }
  for(let j=1;j<5;j++){
   const z=1.455-j*.075;
   curve(k,Array.from({length:11},(_,i)=>[-.82+i*.164,-1.757,z+.012*jit(i+j)]),.0035,netting,[0,1,0],3);
  }
 }
}

// --- Medai: ship's stores ----------------------------------------------
const tarred=['wood','#3b3029'],manila=['rope','#b99562'],oldRope=['rope','#8d6f49'],sail=['linen','#d9c9a4'];
const bottle=['jewel','#3f7f6c'],spar=['wood','#b08552'];
function shipsStores(part){
 const {k,b,F}=part;
 if(b<0){
  if(b===-2){
   k.box(.1,-.6,deck,1.5,1.9,.5,oldRope);
   k.box(0,1.36,deck,1.66,.36,.36,sail);
  }
  return;
 }
 coil(k,b,.42,-.35,deck,.38,.045,5,manila,.02);
 coil(k,b,-.3,.82,deck,.33,.036,6,oldRope,-.015);
 coil(k,b,.55,-1.25,deck+.69,.17,.022,4,['rope','#d2b47f']);
 cask(k,b,.55,-1.25,deck,.26,.68,tarred,black);
 const crown=[-.5,-1.42,deck+.11],head=[-.5,.16,deck+.14];
 if(b===0){
  // Bower anchor on two chocks, the stock unshipped and lashed to the shank.
  for(const y of [-1.2,-.15])baulk(k,-.5,y,deck,.1,.6,.07,['wood','#7a5535'],PI/2);
  k.beam(crown,head,.075,.07,black);
  for(const a of sides){
   const p=[[crown[0],crown[1],crown[2]],[crown[0]+a*.22,crown[1]+.05,crown[2]],[crown[0]+a*.36,crown[1]+.2,crown[2]+.01],[crown[0]+a*.4,crown[1]+.4,crown[2]+.02]];
   for(let i=0;i<3;i++)k.beam(p[i],p[i+1],.07-.012*i,.055,black);
   const tip=p[3];
   k.face([[tip[0]+a*.03,tip[1]+.13,tip[2]+.03],[tip[0]-a*.13,tip[1]-.1,tip[2]+.03],[tip[0]+a*.1,tip[1]-.14,tip[2]+.03]],iron);
   k.face([[tip[0]+a*.03,tip[1]+.13,tip[2]-.01],[tip[0]-a*.13,tip[1]-.1,tip[2]-.01],[tip[0]+a*.1,tip[1]-.14,tip[2]-.01]],black);
  }
  k.beam([-.4,-.72,deck+.15],[-.4,.1,deck+.16],.09,.085,['wood','#6a4a31']);
  // A spare topsail in its gaskets, across the front of the bed.
  tube(k,[[-.84,1.36,deck+.19],[-.3,1.37,deck+.175],[.3,1.36,deck+.18],[.84,1.36,deck+.19]],t=>.17+.016*sin(t*PI*5),(i)=>i%3?sail:['linen','#c7b58c'],9);
  // Two sweeps and a boathook lean on the front board.
  for(const [x,d] of [[.7,0],[.8,.03]]){
   k.rod([x,-1.56,1.07+d],[x+.03,.82,1.546+d],.025,spar,6,.027);
   k.beam([x+.03,.8,1.542+d],[x+.04,1.58,1.698+d],.13,.022,spar);
  }
  k.rod([.9,-1.5,1.06],[.9,1.6,1.72],.018,['wood','#8f6a42'],6);
 }else if(b===1){
  circle(k,12,a=>[head[0]+.085*cos(a),head[1]+.07+.085*sin(a),head[2]+.01],.014,iron,[0,0,1],5);
  for(const y of [-.6,-.05])for(let j=-1;j<=1;j++)k.box(-.45,y+j*.022,deck+.1,.2,.018,.15,oldRope);
  for(const x of [-.55,0,.55])circle(k,10,a=>[x,1.36+.19*cos(a),deck+.185+.19*sin(a)],.009,hemp,[1,0,0],4);
  for(const x of [.7,.8]){
   k.rod([x+.012,-.1,1.365],[x+.016,.12,1.41],.031,hide,6);
   k.box(x+.04,1.56,1.69,.135,.03,.012,['brass','#9c6a3c'],0);
  }
  curve(k,[[.9,1.6,1.72],[.9,1.66,1.74],[.93,1.69,1.72],[.95,1.66,1.69]],.01,black,[1,0,0],4);
  // Double and single block with their fall, hung on the fourth bow.
  for(const [x,z,h] of [[-.3,2.56,.2],[.22,2.22,.16]]){
   k.ellipsoid(x,.843,z,.055,.075,h/2,['wood','#8a6240'],7,4);
   k.rod([x,.76,z],[x,.926,z],.014,iron,5);
   k.rod([x,.843,z+h/2],[x*.6,.843,2.96],.008,manila,4);
  }
  k.rod([-.3,.843,2.46],[.2,.843,2.3],.007,manila,4);k.rod([-.27,.86,2.46],[.24,.86,2.3],.007,manila,4);
  curve(k,[[.22,.843,2.14],[.25,.85,1.8],[.2,.9,1.5],[.3,1.,1.28]],.007,manila,[1,0,0],4);
  // Glass floats in their nets on the last bow.
  for(const [x,z] of [[-.78,2.18],[-.6,2.05],[-.8,1.93]]){
   k.ellipsoid(x,-1.62,z,.085,.085,.085,bottle,8,5);
   k.rod([x,-1.62,z+.08],[-.72,-1.66,2.44],.006,oldRope,3);
  }
 }else if(b===2){
  for(const y of [-.6,-.05])hitch(k,-.36,y,deck+.2,1);
  for(const x of [-.55,0,.55])hitch(k,x,1.19,deck+.27,x<0?-1:1);
  for(const [x,z] of [[-.78,2.18],[-.6,2.05],[-.8,1.93]])for(let i=0;i<3;i++){
   circle(k,8,a=>[x+.088*cos(a)*cos(i*1.05),-1.62+.088*cos(a)*sin(i*1.05),z+.088*sin(a)],.004,oldRope,[-sin(i*1.05),cos(i*1.05),0],3);
  }
  // Tar that has run down the staves of the pitch cask.
  for(let i=0;i<5;i++){
   const a=.6+i*1.1;
   k.face([[.55+.262*cos(a),-1.25+.262*sin(a),deck+.66],[.55+.262*cos(a+.14),-1.25+.262*sin(a+.14),deck+.66],[.55+.27*cos(a+.07),-1.25+.27*sin(a+.07),deck+.4+.1*jit(i)]],['walnut','#1f1a18']);
  }
 }
}

// --- Tolbana: the mill's flour ------------------------------------------
const jute=['linen','#d8c9a3'],jute2=['linen','#cdbd95'],jute3=['linen','#e0d3b1'],meal=['lime','#f1ebdc'];
function grist(){
 const rows=[],l=.78,w=.46,h=.24;
 for(const y of [.42,1.21])for(let i=0;i<4;i++)rows.push([-.69+i*.46,y,0,l,w,h,0]);
 for(const y of [.27,.75,1.23])for(const x of [-.4,.4])rows.push([x,y,1,l,w,h,PI/2]);
 for(const [i,y] of [[0,.42],[1,.42],[2,.42],[0,1.21],[1,1.21],[2,1.21],[3,1.21]])rows.push([-.69+i*.46,y,2,l,w,h,0]);
 for(const [x,y] of [[-.4,1.22],[.4,1.2],[-.36,.74]])rows.push([x,y,3,l,w,h,PI/2]);
 return rows.map(([x,y,j,l,w,h,turn],i)=>[x+.02*jit(i),y+.02*jit(i+40),deck+j*.196,l,w,h,turn+.05*jit(i+80),j]);
}
function flour(part){
 const {k,b,F}=part,all=grist();
 if(b<0){
  if(b===-2)k.box(0,.8,deck,1.82,1.6,.8,jute);
  if(b===-1)k.box(-.45,-1.05,deck,.44,.4,.6,jute2);
  return;
 }
 if(b===0){
  for(const [i,[x,y,z,l,w,h,turn]] of all.entries())sack(k,x,y,z,l,w,h,turn,[jute,jute2,jute3][i%3],8,4);
  // One sack stands open by the tailboard, and one has slumped beside it.
  sack(k,-.45,-1.05,deck,.44,.44,.66,.2,jute2,8,5);
  sack(k,.1,-1.28,deck,.76,.44,.26,1.2,jute3,8,4);
  sack(k,.52,-.72,deck,.78,.46,.24,.3,jute,8,4);
 }
 cask(k,b,.5,-1.33,deck,.2,.27,['wood','#b08a5e'],edge,12,false);
 if(b===1){
  for(const [i,[x,y,z,l,w,h,turn,j]] of all.entries()){
   // Ears show on the open faces of the tier: the back, and the top course.
   const lengthwise=abs(sin(turn))<.5;
   if(lengthwise&&y<.6)sackMouth(k,b,x,y,z,l,w,h,turn+PI,[jute,jute2,jute3][i%3]);
   else if(!lengthwise&&j===3)sackMouth(k,b,x,y,z,l,w,h,turn+(x>0?0:PI),[jute,jute2,jute3][i%3]);
  }
  // The rolled mouth and the flour heaped inside it.
  circle(k,10,a=>[-.45+.17*cos(a),-1.05+.17*sin(a),deck+.6],.03,jute3,[0,0,1],5);
  k.ellipsoid(-.45,-1.05,deck+.57,.15,.15,.07,meal,8,3);
  k.ellipsoid(.5,-1.33,deck+.22,.175,.175,.07,meal,8,3);
  // Scoop in the bushel, and what the scoop has spilled.
  k.beam([.46,-1.36,deck+.27],[.3,-1.18,deck+.36],.085,.05,['wood','#a47849']);
  k.rod([.3,-1.18,deck+.36],[.2,-1.07,deck+.42],.016,['wood','#8a6240'],5);
  for(const [x,y,r,q] of [[.05,-1.55,.3,.16],[-.2,-.72,.22,.2],[.5,-1.02,.2,.13]]){
   const spill=[];
   for(let i=0;i<9;i++)spill.push([x+r*(1+.3*jit(i+x*7))*cos(tau*i/9),y+q*(1+.3*jit(i+9))*sin(tau*i/9),deck+.003]);
   k.face(spill,meal);
  }
  // Steelyard on the ridge pole, hook down, poise at the long end.
  k.rod([.0,-1.35,2.98],[.0,-1.35,2.44],.006,iron,4);
  k.beam([-.16,-1.35,2.43],[.62,-1.35,2.4],.014,.022,iron);
  curve(k,[[-.1,-1.35,2.42],[-.1,-1.35,2.24],[-.12,-1.35,2.16],[-.07,-1.35,2.11],[-.03,-1.35,2.15]],.008,black,[0,1,0],4);
  lathe(k,.5,-1.35,2.2,[[0,0],[.0,.05,polish],[.07,.062,brass],[.12,.035,brass],[.17,.012,polish]],8);
  k.rod([.5,-1.35,2.37],[.5,-1.35,2.4],.006,iron,4);
 }else if(b===2){
  for(const [i,[x,y,z,l,w,h,turn,j]] of all.entries()){
   const lengthwise=abs(sin(turn))<.5;
   if(lengthwise&&y<.6)sackMouth(k,b,x,y,z,l,w,h,turn+PI,jute);
  }
  // Notches of the steelyard's two scales.
  for(let i=0;i<14;i++)k.box(-.06+i*.048,-1.361,2.428-.00154*i*1.2,.004,.004,.01,polish);
  // Dust drawn along the cap of the tailboard by the last sack out.
  k.face([[-.5,-1.74,1.449],[.42,-1.74,1.449],[.3,-1.66,1.449],[-.38,-1.66,1.449]],meal);
 }
}

// --- Tolbana: for the clock tower ---------------------------------------
const walnut=['walnut','#5a3626'],walnut2=['walnut','#462a1f'],quilting=['linen','#7c8a8a'],quilting2=['linen','#6a7778'];
const enamel=['jewel','#e9e1cc'],bronze=['cast','#8f6a3c'];
function longcase(k,b,x,y,z){
 // Faces the tailboard. Plinth, trunk in its quilt, hood and swan necks.
 const q=k.frame(x,y,z);
 if(b===0){
  q.box(0,0,0,.52,.32,.3,walnut);q.box(0,0,.3,.46,.28,.05,walnut2);
  q.box(0,0,.35,.36,.23,1.02,walnut);
  q.box(0,0,.5,.42,.29,.72,quilting);
  q.box(0,0,1.37,.5,.3,.05,walnut2);q.box(0,0,1.42,.46,.27,.4,walnut);
  q.box(0,0,1.82,.52,.31,.045,walnut2);
  q.box(0,-.139,1.47,.38,.008,.32,['gilt','#c9a04e']);
 }else if(b===1){
  ring(q,0,-.1465,1.63,.15,.045,['jewel','#e9e1cc'],20);
  pin(q,0,-.152,1.63,.105,['gilt','#b98f45'],.008,12);
  q.face([[-.008,-.156,1.63],[.008,-.156,1.63],[.003,-.156,1.745],[-.003,-.156,1.745]],black);
  q.face([[0,-.156,1.622],[0,-.156,1.638],[.085,-.156,1.668],[.088,-.156,1.66]],black);
  for(const a of sides){
   q.post(a*.215,-.12,1.44,.36,.018,walnut2,6);
   curve(q,[[a*.05,-.1,1.9],[a*.1,-.1,1.96],[a*.18,-.1,1.955],[a*.235,-.1,1.89],[a*.2,-.1,1.86]],.016,walnut2,[0,1,0],4);
   q.ellipsoid(a*.225,-.1,1.93,.026,.026,.03,gilt,6,4);
  }
  q.ellipsoid(0,-.1,1.955,.03,.03,.04,gilt,6,4);
  // Two girths of harness leather hold the quilt to the trunk.
  for(const h of [.68,1.06])q.box(0,0,h,.435,.305,.04,hide);
  q.face([[-.1,-.118,.4],[.1,-.118,.4],[.1,-.118,.49],[-.1,-.118,.49]],walnut2);
 }else if(b===2){
  for(let j=0;j<12;j++){
   const a=tau*j/12;
   q.face([[.118*sin(a)-.004*cos(a),-.149,1.63+.118*cos(a)+.004*sin(a)],[.118*sin(a)+.004*cos(a),-.149,1.63+.118*cos(a)-.004*sin(a)],
           [.142*sin(a)+.004*cos(a),-.149,1.63+.142*cos(a)-.004*sin(a)],[.142*sin(a)-.004*cos(a),-.149,1.63+.142*cos(a)+.004*sin(a)]],black);
  }
  pin(q,0,-.16,1.63,.012,brass,.006,6);
  // Buckles, and the quilting sewn in lozenges.
  for(const h of [.68,1.06])q.box(.1,-.156,h+.003,.045,.008,.034,polish);
  for(let i=0;i<5;i++)for(let j=0;j<8;j++)for(const d of sides){
   const u=-.168+i*.084,h=.52+j*.086;
   q.face([[u-.003,-.1462,h],[u+.003,-.1462,h],[u+d*.042+.003,-.1462,h+.086],[u+d*.042-.003,-.1462,h+.086]],quilting2);
  }
 }
}
function commission(part){
 const {k,b,F}=part;
 if(b<0){
  if(b===-2){
   k.box(0,-.78,deck,.44,.28,1.84,walnut);
   k.box(-.48,-1.2,deck,.6,.7,.46,['wood','#a98558']);
  }
  if(b===-1)k.box(.6,-1.16,deck+.24,.05,.74,.76,['brass','#b08a45'],.58);
  return;
 }
 longcase(k,b,0,-.78,deck);
 // The going train's great wheel and second wheel, on edge against the side.
 // The going train's great wheel in a cradle, turned to the tailboard, and
 // the second wheel leaning on the side beside it.
 trainWheel(k,b,[.6,-1.16,deck+.62],[.8,-.52,.3],.42,48,.03,['brass','#c39a4c'],['brass','#8f6a33'],5,.2);
 trainWheel(k,b,[.84,-.5,deck+.31],[.95,.08,.3],.29,36,.026,['brass','#cba659'],['brass','#96713a'],4,.9);
 if(b===0)for(const a of sides)k.box(.6+a*.16,-1.16+a*.1,deck,.12,.34,.2,['wood','#8a6240'],.58);
 crate(k,b,-.48,-1.2,deck,.62,.72,.46,.03,['wood','#a98558']);
 crate(k,b,-.44,.62,deck,.8,.9,.56,-.02,['wood','#9c7a50']);
 crate(k,b,.42,.9,deck,.7,.74,.5,.04,['wood','#b08d60']);
 crate(k,b,-.4,.66,deck+.56,.62,.6,.42,.12,['wood','#a98558']);
 if(b===0){
  // A sea chest for the escapement and the hands.
  k.box(.4,.1,deck,.62,.44,.36,walnut2);
  k.box(.4,.1,deck+.36,.64,.46,.05,walnut);
 }else if(b===1){
  // An hour bell and a bracket clock, unpacked for the customer.
  lathe(k,-.6,-1.32,deck+.476,[[0,.17],[.02,.165,bronze],[.06,.14,bronze],[.14,.11,bronze],[.19,.07,bronze],[.215,.03,bronze],[.24,.03,black],[.25,0,black]],12);
  const q=k.frame(-.34,-1.08,deck+.476,.3);
  q.box(0,0,0,.2,.13,.22,walnut);q.box(0,0,.22,.16,.11,.05,walnut2);
  ring(q,0,-.068,.12,.07,.022,enamel,14);pin(q,0,-.07,.12,.048,['gilt','#b98f45'],.005,10);
  curve(q,[[-.05,0,.27],[-.03,0,.31],[.03,0,.31],[.05,0,.27]],.007,brass,[0,1,0],4);
  // Pendulum rods with their bobs, and two driving weights.
  for(const [x,l] of [[.12,1.1],[.2,.92]]){
   k.rod([x,-1.56,deck+.02],[x+.03,-1.56+l,deck+.02],.007,polish,4);
   k.ellipsoid(x,-1.5,deck+.02,.07,.07,.018,['gilt','#d1a652'],10,3);
  }
  for(const x of [-.86,-.74])lathe(k,x,-.72,deck,[[0,0],[0,.045,brass],[.2,.045,brass],[.22,.02,polish],[.25,.008,polish]],8);
  k.box(.4,.1,deck+.14,.66,.47,.03,iron);
  for(const a of sides)k.box(.4+a*.2,-.125,deck+.2,.05,.012,.2,iron);
 }else if(b===2){
  for(const x of [-.86,-.74])circle(k,7,a=>[x+.016*cos(a),-.72,deck+.262+.016*sin(a)],.004,iron,[0,1,0],3);
  k.box(.4,-.132,deck+.3,.05,.01,.06,brass);
  for(const a of sides)for(const z of [.24,.36])stud(k,.4+a*.2,-.132,deck+z,-1,polish,.008,0);
  // Straw from the crate, on the deck where the bell was lifted out.
  for(let i=0;i<16;i++){
   const x=-.5+.5*jit(i),y=-1.0+.5*jit(i+20),a=6.3*jit(i+40);
   k.rod([x,y,deck+.004],[x+.09*cos(a),y+.09*sin(a),deck+.006+.01*jit(i)],.0035,['linen','#d4b565'],3);
  }
 }
}

// --- Tolbana: the dyer's cloth ------------------------------------------
const vats=[['linen','#8c3a2a'],['linen','#35527f'],['linen','#c79a33'],['linen','#3d6b53'],['linen','#6b4a36'],['linen','#e6d6b0'],['linen','#7a3a5e'],['linen','#b8643a']];
function fold(k,b,x,y,z,n,seed){
 // A folded piece shows its plies on three sides, the fold on the fourth.
 for(let j=0;j<n;j++){
  const dye=vats[(seed+j*3)%8];
  if(b===0)k.box(x+.012*jit(seed+j),y+.012*jit(seed+j+9),z+j*.058,.52,.68,.055,dye,.03*jit(j+seed));
  else if(b===1)for(let q=1;q<4;q++)k.box(x+.012*jit(seed+j)-.262,y+.012*jit(seed+j+9),z+j*.058+q*.0138-.002,.004,.66,.004,['linen','#2a2420'],.03*jit(j+seed));
 }
}
function pieceGoods(part){
 const {k,b,F}=part;
 if(b<0){
  if(b===-2){
   k.box(-.48,-.5,deck,.86,2.1,.5,vats[0]);
   k.box(.5,-.85,deck,.54,1.5,.5,vats[1]);
  }
  return;
 }
 // Two tiers of bolts on the near side, ends towards the square.
 let id=0;
 for(const [y0,y1] of [[-1.56,-.56],[-.46,.56]]){
  for(let row=0;row<3;row++)for(let i=0;i<4-row;i++){
   const x=-.81+.107*row+i*.214,z=deck+.03+.103+row*.186;
   bolt(k,b,[x,y0+.03*jit(id),z],[x,y1+.03*jit(id+30),z],.103,vats[(id*5+row)%8]);id++;
  }
 }
 fold(k,b,.5,-1.2,deck+.36,6,1);
 fold(k,b,.47,-.42,deck,8,4);
 if(b===0){
  // A chest lifts the first pile to the height of the tailboard.
  k.box(.5,-1.2,deck,.6,.74,.36,['wood','#7a5535']);
  k.box(-.48,-.5,deck,.9,2.16,.03,['wood','#9a7a55']);
  // Three long pieces stand in the corner by the front board.
  for(const [i,[x,y,l]] of [[.56,.52,1.3],[.72,.86,1.22],[.5,1.2,1.36]].entries())tube(k,[[x,y,deck],[x+.2,y+.06*jit(i),deck+l]],.085,vats[(i*3+2)%8],8,true);
  // A length of indigo shown over the tailboard, as it was to the last buyer.
  const path=[[-.05,deck+.685],[-.3,deck+.7],[-.47,deck+.46],[-.52,deck+.43],[-.585,deck+.39],[-.59,deck+.2],[-.6,deck+.07]];
  const rows=path.map(([d,z],j)=>Array.from({length:6},(_,i)=>{
   const u=i/5-.5,hang=j>3?(j-3)/3:0;
   return [.5+u*(.5-.06*hang)+.02*sin(j*1.3),-1.2+d-.016*hang*cos(u*13),z+.012*sin(i*2.1+j)*(j<2?1:0)];
  }));
  for(let j=0;j<rows.length-1;j++)for(let i=0;i<5;i++)k.face([rows[j][i],rows[j][i+1],rows[j+1][i+1],rows[j+1][i]],i===0||i===4?['linen','#2c4268']:vats[1]);
  for(const x of [-.5,.2])cask(k,b,x,1.34,deck,.19,.42,['wood','#6b4a36'],iron,10);
 }else if(b===1){
  for(const x of [-.5,.2])cask(k,b,x,1.34,deck,.19,.42,['wood','#6b4a36'],iron,10);
  for(const [i,[x,y,l]] of [[.56,.52,1.3],[.72,.86,1.22],[.5,1.2,1.36]].entries()){
   const top=[x+.2,y+.06*jit(i),deck+l],u=[.2/l,0,1];
   k.rod(top,[top[0]+.004,top[1],top[2]+.012],.06,['linen','#e6d6b0'],8,.02);
  }
  // Hanks of dyed yarn on a rod under the fourth bow.
  k.rod([-.82,.843,2.52],[.82,.843,2.52],.018,['wood','#9b7a55'],6);
  for(let i=0;i<7;i++){
   const x=-.66+i*.22,l=.44+.08*jit(i),loop=[];
   for(let j=0;j<10;j++){
    const a=tau*j/10;
    loop.push([x+.045*sin(a)*(1+.3*cos(a)),.843+.02*sin(a*2+i),2.52-l/2+(l/2+.012)*cos(a)]);
   }
   curve(k,loop,.026,vats[(i*3+1)%8],[0,1,0],5,true);
  }
  // Wooden ell and the shears, on the pile that is being cut.
  k.box(.44,-.44,deck+8*.058,.03,.84,.008,['wood','#c9a26b'],.5);
  k.face([[.6,-.3,deck+.47],[.62,-.3,deck+.47],[.7,-.54,deck+.47],[.68,-.56,deck+.47]],polish);
  k.face([[.64,-.3,deck+.472],[.66,-.3,deck+.472],[.63,-.55,deck+.472],[.61,-.55,deck+.472]],edge);
 }else if(b===2){
  for(let i=0;i<7;i++){
   const x=-.66+i*.22;
   circle(k,7,a=>[x+.05*cos(a),.843+.03*sin(a),2.4+.01*jit(i)],.006,ivory,[0,0,1],3);
  }
  for(let j=0;j<9;j++)k.box(.44+(j-4)*.08,-.44+(j-4)*.045,deck+8*.058+.008,.004,.03,.001,black,.5);
  for(const a of sides)circle(k,7,q=>[.61+a*.022+.02*cos(q),-.27+.026*sin(q),deck+.472],.004,black,[0,0,1],3);
  // Lead seals of the guild, on a cord through the first ply of each fold.
  for(const [x,y,z] of [[.24,-1.44,deck+.38],[.21,-.68,deck+.02]])for(let j=0;j<3;j++){
   k.rod([x,y+j*.07,z+j*.11],[x-.012,y+j*.07,z+j*.11-.05],.003,twine,3);
   pin(k,x-.014,y+j*.07-.004,z+j*.11-.06,.014,edge,.008,7);
  }
 }
}

export function stowage(part){
 switch(part.job){
  case 'fish':catchOfTheLake(part);break;
  case 'cordage':shipsStores(part);break;
  case 'flour':flour(part);break;
  case 'clock':commission(part);break;
  case 'dyer':pieceGoods(part);break;
 }
}
