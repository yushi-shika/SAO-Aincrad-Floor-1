// The one dead-level shoulder of the lake road is a ropewalk. Three yarn
// strands leave the whirl hooks of the jack, cross two rests and close in the
// grooves of the top. Laid rope runs on to a weighted sledge. Dimensions in
// metres; +Y is the walk, towards the lake. Nothing here is taller than a post.
import {colors as C,sides,tau,seat,lod,line,lathe,hoop,sag,point,strip,bench,hamper,jug,shoe,rule,sunset} from './watermarks-kit.js';
const {sin,cos,PI,hypot,round}=Math;
// Hook line of the jack, nose of the top, hook of the sledge; strand height.
export const HEAD=-10.3,TOP=2.9,TAIL=9.2,H=1.02;
const BUTT=TOP-.21,rests=[-6.2,-1.8],FORK=6.25;
const yarn=['rope','#c8a56d'],combed=['rope','#dcc592'],tow=['rope','#b28f5c'];
const rag=['linen','#f0dcb5'],selvedge=C.blue;
const half=y=>.2-.132*(y-HEAD)/(BUTT-HEAD);
const lane=(i,y)=>[i*half(y),y,H];

// Three strands wound round the axis of the walk. One lighter strand lets
// the lay be read from the road without any painted stripe.
function laid(k,a,b,drop){
 const len=hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
 if(k.detail<2){sag(k,a,b,.027,drop,yarn);return}
 const turns=len/.118,n=round(turns*6);
 for(let s=0;s<3;s++){
  const p=[];
  for(let i=0;i<=n;i++){
   const f=i/n,q=point(a,b,f),w=tau*(f*turns+s/3);
   p.push([q[0]+.0165*cos(w),q[1],q[2]-4*f*(1-f)*drop+.0165*sin(w)]);
  }
  line(k,p,.0152,s===1?combed:yarn,4);
 }
}
// The crank pins of all three hooks pass through one follower board, so a
// single hand turns them together. Stays take the pull of the walk.
function jack(k){
 const fine=k.detail===2,back=HEAD-.275;
 k.block(0,back+.03,1.24,.56);
 for(const s of sides){
  shoe(k,s*.46,back,1.52,.16,.16);
  const g=k.g(s*.46,HEAD-1.42);
  k.block(s*.46,HEAD-.92,.2,1.14);
  k.beam([s*.46,back-.05,1.4],[s*.46,HEAD-1.4,g+.1],.085,.1,C.old);
  k.post(s*.46,HEAD-1.44,g-.12,.5,.062,C.bark,lod(k,4,6,8),.05);
  if(k.detail)k.box(s*.46,back,1.52,.2,.2,.034,C.darkStone);
 }
 k.box(0,HEAD-.17,.8,1.1,.05,.56,C.oak);
 if(!k.detail)return;
 k.box(0,HEAD-.17,1.36,1.16,.09,.03,C.old);
 sunset(k,0,HEAD-.145+lod(k,0,.022,.007),1.228,.074,C.red,C.cloud);
 for(let i=-1;i<=1;i++){
  const x=i*.2;
  k.box(x,HEAD-.142,H-.045,.074,.008,.09,C.iron);
  k.rod([x,HEAD-.31,H],[x,HEAD-.055,H],.0115,C.iron,6);
  line(k,[[x,HEAD-.055,H],[x,HEAD-.022,H+.03],[x,HEAD+.004,H+.006],[x,HEAD-.012,H-.03],[x,HEAD-.046,H-.024]],.0085,C.iron,5);
  k.rod([x,HEAD-.31,H+.012],[x,HEAD-.31,H-.104],.012,C.iron,5);
  k.rod([x,HEAD-.3,H-.094],[x,HEAD-.4,H-.094],.011,C.iron,6);
  if(fine)k.post(x,HEAD-.398,H-.094-.02,.04,.02,C.brown,6);
 }
 k.box(0,HEAD-.352,H-.146,.58,.03,.104,C.ash);
 k.rod([0,HEAD-.367,H-.094],[0,HEAD-.5,H-.094],.017,C.pine,7);
 k.ellipsoid(0,HEAD-.53,H-.094,.03,.045,.03,C.bark,8,4);
 if(!fine)return;
 // Treenails and a strip of tallowed leather where the shafts bear.
 for(const s of sides)for(const z of [.9,1.27])k.rod([s*.46,HEAD-.146,z],[s*.46,HEAD-.132,z],.017,C.pine,6);
 k.box(0,HEAD-.199,H-.03,.5,.008,.06,C.tar);
 for(let j=0;j<4;j++)k.box(-.21+j*.14,HEAD-.336,H-.146+.034,.012,.004,.036,C.tar);
}
// A crossbar with four pegs. The slots follow the converging strands.
function rest(k,y){
 const g=k.g(0,y),w=half(y),top=H-.012;
 k.circle(0,y,.11);
 k.post(0,y,g-.14,top-.058-g+.14,.052,C.bark,lod(k,4,6,9),.044);
 k.box(0,y,top-.058,2*w+.26,.062,.058,C.oak);
 if(!k.detail)return;
 for(const x of [-w-.062,-.5*w,.5*w,w+.062])k.post(x,y,top,.105,.014,C.pine,5,.011);
 if(k.detail===2){
  k.rod([0,y-.04,top-.03],[0,y+.04,top-.03],.012,C.pine,5);
  for(const s of sides)k.box(s*(w+.118),y,top-.058,.01,.066,.058,C.old);
 }
}
function fork(k,x,y,z,across){
 const g=k.g(x,y),u=across?[.034,0]:[0,.034];
 k.circle(x,y,.1);
 k.post(x,y,g-.14,z-g+.14,.046,C.bark,lod(k,4,6,8),.04);
 if(!k.detail)return;
 for(const s of sides)k.rod([x+s*u[0]*1.25,y+s*u[1]*1.25,z-.03],[x+s*u[0]*2.05,y+s*u[1]*2.05,z+.1],.017,C.bark,5,.012);
}
// The grooved cone stands still on its handle while the maker is away. A
// few turns of cord round one fork keep the twist from running back.
function top(k){
 const fine=k.detail===2,y=BUTT+.1;
 for(const s of sides)fork(k,s*.37,y,H-.022,false);
 k.rod([-.47,y,H],[.47,y,H],.02,C.ash,lod(k,3,6,8));
 if(!k.detail){k.rod([0,BUTT,H],[0,TOP,H],.08,C.pine,5,.03);return}
 lathe(k,0,BUTT,H,[[0,0],[0,.066,C.bark],[.014,.084,C.ash],[.07,.086,C.pine],[.1,.079,C.ash],[.208,.03,C.pine],[.21,0,C.bark]],fine?15:8,'y',PI/2);
 if(!fine)return;
 for(let s=0;s<3;s++){
  const a=PI/2+s*tau/3,q=(t,r)=>[r*cos(a),BUTT+t,H+r*sin(a)];
  line(k,[q(.004,.087),q(.07,.089),q(.1,.082),q(.208,.034)],.006,C.tar,4);
 }
 for(let j=0;j<4;j++)hoop(k,.37,y+.004*j,H+.004+.019*j,.066,.03,.008,j===1?C.red:C.cord,'z',10);
 for(const s of sides)for(let j=0;j<2;j++)hoop(k,s*(.45-.03*j),y,H,.023,.023,.005,C.brown,'x',8);
}
function strands(k){
 k.block(0,(HEAD+TOP)*.5,.5,TOP-HEAD);
 k.block(0,(TOP+TAIL)*.5,.14,TAIL-TOP);
 if(!k.detail)return;
 const stops=[HEAD-.004,...rests,BUTT],fine=k.detail===2;
 for(let i=-1;i<=1;i++)for(let j=1;j<stops.length;j++){
  const a=lane(i,stops[j-1]),b=lane(i,stops[j]),last=j===stops.length-1;
  if(last){b[0]=i*.074;b[2]=H+(i?-.043:.085)}
  sag(k,a,b,.0125,.0021*(b[1]-a[1])**2,i?yarn:tow,fine?9:3);
  if(last)k.rod(b,[i*.022,TOP-.004,H+(i?-.012:.026)],.0125,i?yarn:tow,5,.014);
 }
 if(fine){
  // Each strand is a doubled bight of yarn dropped over its hook.
  for(let i=-1;i<=1;i++)hoop(k,i*.2,HEAD-.004,H,.019,.017,.0085,i?yarn:tow,'y',8);
 }
 laid(k,[0,TOP-.004,H],[0,FORK,H],.014);
 laid(k,[0,FORK,H],[0,TAIL,H],.011);
}
// A selvedge offcut from the bleaching green, wet, left over the new rope.
function wipe(k){
 if(!k.detail)return;
 const n=k.detail===2?6:2,y0=4.34,w=.31;
 const fold=(i,t)=>{
  const v=i/n,side=t<0?-1:1,d=side<0?.19:.125,a=Math.abs(t);
  return [side*(.034*Math.min(1,a*3)+.02*a+.012*sin(v*7+side)),y0+v*w+.02*a*side,H+.034-d*Math.max(0,a-.3)/.7-.006*sin(v*9)];
 };
 const cols=[-1,-.6,-.3,0,.3,.6,1];
 for(let i=0;i<n;i++)for(let c=1;c<cols.length;c++){
  const edge=k.detail===2&&(i===0||i===n-1);
  strip(k,fold(i,cols[c-1]),fold(i+1,cols[c-1]),fold(i+1,cols[c]),fold(i,cols[c]),edge?selvedge:rag);
 }
}
// The sledge is dragged up the walk as the twist shortens the rope.
function sledge(k){
 const a=seat(k,0,TAIL+.62),fine=k.detail===2,h=H-k.g(0,TAIL+.62);
 a.block(0,.02,.86,1.72);
 for(const s of sides){
  a.beam([s*.3,-.6,.062],[s*.3,.78,.062],.085,.124,C.bark);
  a.beam([s*.3,-.6,.062],[s*.3,-.83,.162],.085,.118,C.bark);
  if(k.detail)a.beam([s*.3,.56,.14],[0,-.4,h-.05],.058,.066,C.old);
 }
 a.box(0,-.455,.1,.1,.1,h+.03,C.oak);
 for(let j=0;j<(k.detail?4:1);j++)a.box(0,k.detail?-.36+j*.33:.12,.124,.78,k.detail?.25:1.3,.034,j%2?C.drift:C.pine);
 a.ellipsoid(-.09,.26,.24,.27,.21,.1,C.darkStone,lod(k,5,7,10),lod(k,2,3,5),.4);
 a.ellipsoid(.12,.56,.21,.2,.17,.075,C.sand,lod(k,5,7,10),lod(k,2,3,5),-.3);
 if(!k.detail)return;
 a.ellipsoid(.05,.3,.37,.19,.15,.07,C.stain,7,fine?4:3,1.1);
 a.box(0,-.455,h+.13,.13,.13,.024,C.darkStone);
 a.rod([0,-.4,h],[0,-.585,h],.012,C.iron,6);
 line(a,[[0,-.585,h],[0,-.61,h+.028],[0,-.628,h+.004],[0,-.612,h-.027],[0,-.588,h-.02]],.0085,C.iron,5);
 a.box(0,-.455,h-.05,.118,.118,.09,C.iron);
 if(!fine)return;
 hoop(a,0,-.615,h,.021,.019,.009,yarn,'y',8);
 // The drag rope is made off with two whippings, like the danger mark.
 sag(a,[.3,-.72,.16],[-.3,-.72,.16],.016,.05,C.hemp,6);
 for(const s of sides)for(let j=0;j<2;j++)hoop(a,s*.3,-.72+.03*j,.16,.05,.068,.011,j?C.red:C.cord,'y',8);
 for(const s of sides)for(const y of [-.4,.5])a.rod([s*.3,y,.124],[s*.3,y,.168],.014,C.iron,5);
}
// New coils wait on a peg to be carried down to the boards of the landing.
function coils(k){
 const a=seat(k,-2.45,7.5,.42),fine=k.detail===2;
 a.block(0,0,1.2,.6);
 shoe(a,0,0,1.34,.13,.13);
 a.rod([-.56,0,1.17],[.56,0,1.17],.027,C.ash,lod(k,3,6,8));
 if(!k.detail){for(const s of sides)a.box(s*.33,0,.52,.14,.44,.64,yarn);return}
 const hang=[[-.36,.215,.3,5,yarn],[.3,.19,.27,4,combed],[.47,.17,.235,3,yarn]];
 for(const [x,rx,rz,turns,mat] of hang){
  for(let j=0;j<turns;j++)hoop(a,x+(j-.5*(turns-1))*.036,.01*sin(j*2.3),1.146-rz+.004*j,rx-.008*(j%2),rz,.0175,j===1&&fine?combed:mat,'x',fine?18:9);
  // Bound with a strip of the sailmakers' cloth, blue selvedge outwards.
  a.box(x,0,1.146-2*rz-.03,.036*turns+.05,.06,.065,rag);
  if(fine)a.box(x,0,1.146-2*rz-.004,.036*turns+.056,.064,.012,selvedge);
 }
 if(!fine)return;
 for(const s of sides)a.post(s*.545,0,1.17,.07,.011,C.pine,5);
 // Tally of fathoms laid this week: five notches, the last one fresh.
 a.box(0,-.071,.92,.06,.012,.3,C.ash);
 for(let j=0;j<5;j++)a.box(0,-.078,1.16-j*.045,.044,.004,.007,j===4?C.red:C.tar);
}
// Combed hemp, the hatchel it was drawn through, and a gauge line begun
// against the master rule: a knot every twenty centimetres, one of them red.
function table(k){
 const b=seat(k,2.75,-7.45,.16),a=bench(b,2.3,.66,.76,C.pine),fine=k.detail===2;
 const post=seat(k,1.42,-9.15,-.2);
 post.circle(0,0,.2);post.circle(.17,-.12,.26);
 shoe(post,0,0,1.86,.15,.15);
 if(k.detail){
  post.box(.105,-.098,1.52,.52,.04,.085,C.oak);
  post.box(0,0,1.86,.24,.24,.04,C.darkStone);
  rule(post,0,-.13,1.02,true);
 }
 const basket=k.g(4.15,-8.55);
 k.circle(4.15,-8.55,.36);
 hamper(k,4.15,-8.55,basket-.03,.32,.4,true);
 if(!k.detail)return;
 k.ellipsoid(4.15,-8.55,basket+.3,.26,.25,.13,combed,lod(k,5,7,10),lod(k,2,3,4));
 // Hank: bound at the bench edge, the long staple falling to the grass.
 a.ellipsoid(-.62,.02,.052,.4,.085,.05,combed,fine?10:6,fine?5:3,.08);
 a.rod([-1.02,.0,.05],[-1.2,-.02,-.2],.06,combed,fine?8:5,.045);
 for(let j=0;j<(fine?3:1);j++)hoop(a,-.33+j*.028,.02,.052,.089,.055,.012,j===1?C.red:C.cord,'x',fine?10:6);
 jug(a,.88,.12,0,.1,.27,C.salt);
 a.box(.2,.06,0,.36,.16,.03,C.old,-.2);
 if(!fine)return;
 for(let j=0;j<9;j++){
  const t=j/8,x=-1.19+.02*sin(j*5.1),y=-.02+(t-.5)*.11;
  a.rod([-1.04+.02*t,(t-.5)*.1,.03],[x,y,-.36-.1*sin(j*2.7)],.009,j%3?combed:yarn,3,.003);
 }
 // Iron teeth in staggered rows; a few fibres are still caught in them.
 const c=cos(-.2),s=sin(-.2);
 for(let i=0;i<7;i++)for(let j=0;j<4;j++){
  const u=(i-3)*.044+(j%2)*.022,v=(j-1.5)*.03;
  a.post(.2+c*u+s*v,.06-s*u+c*v,.03,.072,.0042,C.iron,4,.0015);
 }
 a.rod([.11,.03,.085],[.31,.1,.07],.012,combed,4,.004);
 // Spare top, a fid for opening the lay, and the tallow pot.
 lathe(a,.52,-.16,.062,[[0,0],[0,.05,C.bark],[.012,.06,C.ash],[.15,.022,C.pine],[.152,0,C.bark]],12,'y');
 a.rod([-.1,-.2,.03],[.24,-.24,.022],.026,C.bark,8,.004);
 lathe(a,.92,-.16,0,[[0,0],[0,.06,C.brown],[.02,.07,C.brown],[.075,.066,C.bronze],[.08,.05,C.brown],[.06,.048,C.salt],[.06,0,C.salt]],12);
 // Gauge line: three knots tied, the red one next, the rest still plain.
 const cord=[];
 for(let i=0;i<=12;i++)cord.push([-.1+i*.07,-.03+.03*sin(i*1.3),.008+.004*sin(i*2.1)]);
 line(a,cord,.0075,C.hemp,4);
 for(let i=0;i<4;i++)a.ellipsoid(-.1+i*.2,-.03+.03*sin(i*2.86*1.3),.012,.017,.017,.016,i===3?C.red:C.cord,6,3);
 line(a,[cord[12],[.79,-.1,.01],[.82,-.2,.012],[.76,-.26,.01],[.7,-.2,.014],[.74,-.12,.016]],.0075,C.hemp,4);
}
export function ropewalk(k){
 jack(k);
 for(const y of rests)rest(k,y);
 fork(k,0,FORK,H-.03,true);
 top(k);strands(k);wipe(k);
 sledge(k);coils(k);table(k);
}
