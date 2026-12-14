// The spinning wheel is at rest. A thread left in the orifice still leads
// to the distaff. The treadle, crank and the two pulley grooves line up.
import {ring,join,cord,sides,tau,seat,peg,tuft,random,willow,cut,bark,hemp,cloth,woad,madder,smith,bell} from './grazing-work.js';
import {basket,wool} from './grazing-fibre.js';
import {sheaf} from './grazing-forage.js';
const {sin,cos,atan2,acos,hypot,round}=Math;
const chestnut=['wood','#884228'],fruitwood=['wood','#ac6d3f'],tow=['linen','#d6be90'],flaxen=['linen','#c8ac79'];
function crank(k){
 const d=k.detail,n=d===2?48:d?24:12;
 const C=[-.381,0,1.064],R=.524,H=.068,small=[.528,0,1.148];
 const P=(a,t,y=0)=>[C[0]+cos(a)*t,y,C[2]+sin(a)*t];
 const loop=(r,y)=>ring(n,a=>P(a,r,y));
 if(d){
  const profile=d===2?[[R-.051,-.034],[R-.021,-.047],[R-.003,-.041],[R,-.021],[R-.007,-.009],
    [R-.007,.009],[R,.021],[R-.003,.041],[R-.021,.047],[R-.051,.034],[R-.062,.018],[R-.062,-.018],[R-.051,-.034]]:
    [[R-.061,-.036],[R,-.036],[R,.036],[R-.061,.036],[R-.061,-.036]];
  let last;
  for(const [r,y] of profile){
   const row=loop(r,y);
   if(last)join(k,last,row,r<R-.037?chestnut:fruitwood);
   last=row;
  }
  if(d===2)for(const s of sides)join(k,loop(R-.027,s*.045),loop(R-.018,s*.048),cut);
 }else join(k,loop(R,0),loop(R-.058,0),chestnut);
 const count=d?14:7;
 for(let i=0;i<count;i++){
  const a=i*tau/count+.115;
  if(!d){k.face([P(a-.115,.046),P(a-.039,.495),P(a+.039,.495),P(a+.115,.046)],chestnut);continue}
  if(d===1){k.rod(P(a,.05),P(a,.486),.017,fruitwood,4,.011);continue}
  const profile=[[.048,.019],[.107,.023],[.121,.03],[.14,.02],[.174,.013],[.247,.021],
   [.263,.022],[.278,.015],[.352,.011],[.396,.016],[.407,.024],[.421,.016],[.469,.014]];
  let last;
  for(const [r,w] of profile){
   const row=ring(7,t=>[C[0]+r*cos(a)-w*cos(t)*sin(a),w*sin(t),C[2]+r*sin(a)+w*cos(t)*cos(a)]);
   if(last)join(k,last,row,r===.14||r===.407?cut:fruitwood);
   last=row;
  }
 }
 if(!d){k.rod(P(0,0,-.182),P(0,0,.182),.054,bark,4);return}
 k.rod(P(0,0,-.159),P(0,0,.159),.076,chestnut,13,.067);
 k.rod(P(0,0,-.263),P(0,0,.238),.022,smith,10);
 for(const s of sides){
  k.rod(P(0,0,s*.069),P(0,0,s*.088),.083,fruitwood,12);
  k.rod(P(0,0,s*.109),P(0,0,s*.123),.081,bell,12);
 }
 const [u,,z]=small;
 k.rod([u,-.329,z],[u,.257,z],.019,smith,8);
 k.rod([u,-.037,z],[u,.052,z],H,chestnut,14);
 k.rod([u,-.166,z],[u,-.047,z],.066,woad,d===2?18:10,.057);
 for(const y of [-.169,-.045,.061])k.rod([u,y-.008,z],[u,y+.008,z],.084,fruitwood,14);
 if(d===2){
  for(let j=0;j<13;j++){
   const y=-.155+.0083*j;
   cord(k,ring(15,t=>[u+(.066-j*.00061)*cos(t),y+.003*sin(t*2+j),z+(.066-j*.00061)*sin(t)]),.0038,woad,3,true);
  }
  for(const side of sides){
   const p=[u+side*.103,-.201,z];
   k.beam([u,-.201,z],p,.023,.025,chestnut);
   k.beam(p,[u+side*.103,-.076,z],.023,.025,chestnut);
   for(let i=0;i<3;i++)k.rod([u+side*.103,-.101-i*.032,z],[u+side*.118,-.101-i*.032,z+.015],.004,bell,5);
  }
 }
 // External tangents and the two contact arcs, all in one plane.
 const a=atan2(z-C[2],u-C[0]),b=acos((R-.007-H)/hypot(z-C[2],u-C[0]));
 const drive=[];
 for(let j=0;j<=24;j++)drive.push(P(a+b+j*(tau-2*b)/24,R-.004));
 for(let j=0;j<=12;j++){
  const t=a-b+j*(2*b)/12;
  drive.push([u+(H+.002)*cos(t),0,z+(H+.002)*sin(t)]);
 }
 cord(k,drive,.0051,hemp,4,true);
 const lower=P(-1.011,.107,-.247);
 k.beam(P(0,0,-.248),lower,.025,.026,smith);
 k.rod(lower,[lower[0],-.319,lower[2]],.017,bell,7);
 k.rod([lower[0],-.279,lower[2]],[.01,-.541,.144],.018,fruitwood,8,.014);
}
function distaff(k){
 const d=k.detail;
 k.rod([.821,.109,.414],[.872,.104,2.171],.021,willow,d===2?9:5,.015);
 if(!d){k.ellipsoid(.862,.106,1.946,.123,.128,.302,flaxen,5,3);return}
 const n=d===2?24:12;
 let last;
 const body=[[.046,1.563],[.112,1.746],[.128,1.819],[.108,1.941],[.124,2.088],[.086,2.159],[.034,2.232]];
 const at=(r,h,t,margin=0)=>[.875+(r*(1+.06*sin(t*7+h))+margin)*cos(t),.1+(r+margin)*sin(t),h+.009*sin(4*t+h)];
 for(const [r,h] of body){
  const row=ring(n,t=>at(r,h,t));
  if(last)join(k,last,row,j=>j%3?flaxen:tow);
  else k.face(row,flaxen);
  last=row;
 }
 k.face(last,tow);
 if(d===2){
  const p=[];
  for(let i=0;i<=76;i++){
   const t=tau*i/19,h=1.752+i*.0047;
   const j=body.findIndex(([r,z])=>z>h),[r0,z0]=body[j-1],[r1,z1]=body[j];
   p.push(at(r0+(r1-r0)*(h-z0)/(z1-z0),h,t,.007));
  }
  cord(k,p,.011,madder,5);
  for(let j=0;j<55;j++){
   const t=tau*j/55;
   cord(k,body.map(([r,h],i)=>at(r,h,t+.076*sin(i*1.25+j*.667),.0045)),.004,j%5?tow:flaxen,4);
  }
  for(let j=0;j<9;j++){
   const p=[[.759+.019*j,.045,1.83],[.771+.014*j,.051,1.63],[.746,.049,1.521],[.684,-.051,1.421]];
   cord(k,p,.0046,tow,4);
  }
  cord(k,[[.684,-.051,1.421],[.558,-.282,1.177],[.528,-.333,1.148],[.645,-.167,1.169],[.591,-.106,1.152]],.0038,cloth,4);
 }
}

function spin(k){
 const d=k.detail;
 k.block(-.067,0,1.816,.738);
 k.block(-.162,-.476,.919,.403);
 k.box(0,0,.377,1.77,.43,.107,fruitwood);
 for(const s of sides){
  for(const j of sides){
   const u=s*.792,v=j*.298,g=k.g(u,v)-.053;
   k.rod([u,v,g],[.667*s,.143*j,.411],.04,chestnut,d===2?9:4,.052);
  }
  k.beam([-.392,.143*s,.472],[-.381,.174*s,1.141],.079,.073,chestnut);
  k.beam([.512,.174*s,.423],[.528,s*.219,1.221],.066,.069,fruitwood);
  if(d){
   k.rod([-.381,.174*s,1.094],[-.381,.174*s,1.19],.052,fruitwood,8,.015);
   k.box(.536,s*.211,1.086,.114,.068,.059,chestnut);
   k.rod([-.381,s*.163,1.064],[-.381,s*.204,1.064],.04,bell,10);
   k.beam([-.81,.172*s,.448],[-.398,.162*s,.659],.044,.04,'oak');
  }
 }
 if(d){
  k.beam([-.78,-.225,.127],[.771,-.225,.127],.071,.071,'wood');
  k.beam([-.418,-.225,.136],[.024,-.586,.09],.138,.044,'wood');
  k.rod([.011,-.539,.089],[.011,-.539,.154],.028,smith,7);
 }
 crank(k);distaff(k);
}
function seatAndSpools(k){
 const z=.473,d=k.detail;
 k.circle(0,0,.284);
 k.post(0,0,z-.059,.061,.253,fruitwood,d===2?16:6,.263);
 for(let i=0;i<3;i++){
  const t=tau*i/3,a=.225*cos(t),b=.225*sin(t);
  k.rod([a,b,k.g(a,b)-.043],[a*.642,b*.642,z-.031],.029,bark,d===2?7:4,.037);
 }
 if(!d)return;
 for(const [x,y,r,h,m] of [[-.087,-.069,.066,.144,woad],[.069,.042,.097,.19,cloth],[-.082,.083,.066,.116,madder]]){
  k.post(x,y,z,.012,r,cut,12);
  k.post(x,y,z+.012,h-.02,r*.846,m,12,r*.663);
  k.post(x,y,z+h-.01,.013,r*.967,cut,12);
  k.post(x,y,z+h+.003,.001,.014,bark,8);
  if(d===2)for(let j=0;j<8;j++){
   const a=j/8*r*.188;
   cord(k,ring(18,t=>[x+(r*.843-a)*cos(t),y+(r*.843-a)*sin(t),z+.02+j*(h-.031)/8+.003*cos(t*2+j)]),.006,m,4,true);
  }
 }
}
function brake(k){
 k.block(.091,0,2.104,.732);
 const d=k.detail;
 for(const j of sides){
  for(const i of sides){
   const x=j*.751,y=i*.289,g=k.g(x,y)-.046;
   k.beam([x,y,g],[x*.896,y*.557,.826],.081,.108,bark);
  }
  k.box(j*.683,0,.676,.167,.519,.149,'wood');
 }
 for(let i=-1;i<=1;i++)k.box(0,i*.134,.791,1.867,.067,.124,willow);
 for(const s of sides){
  k.beam([-.847,s*.068,.861],[.811,s*.068,1.287],.065,.126,fruitwood);
  if(d){
   k.box(-.854,s*.22,.794,.124,.054,.226,bark);
   peg(k,-.853,s*.248,.926,.027,s);
  }
 }
 k.rod([-.852,-.257,.907],[-.852,.257,.907],.027,smith,7);
 k.rod([.779,0,1.274],[1.188,0,1.379],.037,bark,8,.027);
 if(d===2){
  const rand=random(7577);
  for(let j=0;j<39;j++){
   const x=.24+rand()*.169,v=.029*rand();
   cord(k,[[x-.054,-.474,.791+v],[x,-.265,.885+v],[x,.187,.926+v],[x+.038,.387,.871+v],[x+.082,.523,.726+.137*rand()]],.006,rand()>.7?flaxen:tow,3);
  }
 }
}
export function flax(k){
 spin(seat(k,-.424,.148,.036,1.849,1.354));
 seatAndSpools(seat(k,.862,-.803,-.43,.61,.574));
 brake(seat(k,-2.119,1.716,-.771,1.923,.79));
 const b=seat(k,1.47,.707,.563);
 basket(b,0,0,null,.373,.394,.814,true);
 wool(b,0,0,.337,.321,.217,.187,55,tow);
 for(const [x,y,h,w] of [[2.28,1.413,1.017,.277],[2.649,.887,.968,.261],[2.282,.488,1.119,.269],[1.995,1.95,1.112,.291],[2.633,1.892,.898,.266]])sheaf(k,x,y,h,w,round(173*x*y));
 for(const [x,y] of [[2.53,.248],[2.917,1.198],[-2.575,1.392],[-2.802,1.231]])tuft(k,x,y,.341,round(93*y),true);
}
