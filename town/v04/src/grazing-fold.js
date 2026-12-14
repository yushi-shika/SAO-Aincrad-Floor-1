import {sheep} from './grazing-sheep.js';
import {sides,tau,foot,span,fence,wall,random,seat,peg,lash,cord,ring,rock,tuft,
        cloth,woad,madder,willow,bark,cut,smith,hide,bell} from './grazing-work.js';
const {PI,sin,cos,max,min,round,abs}=Math;
// A shawl folded back over the rail. A narrow indigo selvedge and two
// madder stripes reappear on the hanks and the panniers across the plain.
export function shawl(k,x,y,z,width,drop,base=cloth,edge=madder){
 const d=k.detail,n=d===2?22:d===1?8:3;
 const point=(u,a,h)=>{
  const t=tau*u,b=sin(3*t+.61*h)+.42*cos(6*t-.71*h);
  const wave=.016*b*(1+.86*h);
  return [x+width*(u-.5)+.039*h*h,y+a*(.096+wave)+.038*h*h,
   z-h*drop+.032*sin(1.36*t+.21)*h+.04*(u-.5)+.012*b];
 };
 const a=d===2?[[1,.58],[1,.24],[1,.032],[.66,-.07],[0,-.11],[-.68,-.07],[-1,.03],[-1,.31],[-1,.61],[-1,.779],
   [-1,.809,edge],[-1,.834],[-1,.909,edge],[-1,.93,woad],[-1,.972],[-1,1,edge]]:
   [[1,.58],[1,-.081],[-1,-.081],[-1,.79],[-1,.919,edge],[-1,1]];
 let prev;
 for(const [v,h,m] of a){
  const row=[];
  for(let i=0;i<=n;i++)row.push(point(i/n,v,h));
  if(prev)for(let i=0;i<n;i++)k.face([prev[i],prev[i+1],row[i+1],row[i]],m||((i===1||i===n-2)&&d===2?woad:base));
  prev=row;
 }
 if(d===2)for(let j=1;j<31;j++){
  const u=j*n/31,i=Math.floor(u);
  const p=prev[i].map((v,a)=>v+(u-i)*(prev[i+1][a]-v));
  k.rod(p,[p[0]+.008*sin(j),p[1]+.009*cos(7*j),p[2]-.054-.024*sin(j*5)],.0051,j%5===1?edge:base,4,.003);
 }
}
// Thin rods change side at each stake and spring back at the ends.
// Occasional splits and the open plait at the upper edge catch sunlight.
function hurdle(k,A,B,h=1.04){
 const [f,len]=span(k,A,B),d=len*.5,n=max(4,round(len/.425)),z=x=>f.g(x,0);
 f.block(0,0,len+.124,.163);
 for(let i=0;i<=n;i++){
  const x=-d+len*i/n,r=i===0||i===n?.062:.031;
  if(!k.detail&&i&&i<n)continue;
  foot(f,x,0,z(x)+h+.043*cos(i*5.31),r,bark,k.detail===2?7:4);
 }
 if(k.detail<2){
  for(let i=0;i<(k.detail===1?5:1);i++){
   const lo=h*(k.detail===1?.09+i*.159:.09),hi=lo+h*(k.detail===1?.136:.764);
   f.face([[-d,0,z(-d)+lo],[d,0,z(d)+lo],[d,0,z(d)+hi],[-d,0,z(-d)+hi]],i%2?bark:willow);
  }
  return;
 }
 const rand=random(724+n);
 for(let j=0;j<15;j++){
  const p=[];
  for(let i=-1;i<=2*n+1;i++){
   const u=max(-.14,min(n+.14,i*.5)),x=-d+len*u/n;
   const y=(i%2?.0:(i===0||i===2*n?.083:.054)*cos(PI*(u+j)));
   p.push([x,y,z(x)+h*(.104+.053*j)+.011*sin(i*.7+.184*j)+.007*rand()]);
  }
  cord(f,p,.021+(j===14?.006:0),j%3?willow:['wood','#94633e'],4);
 }
 for(const s of sides)lash(f,s*d,0,z(s*d)+h*.906,.064,2,s*1.39);
}
function crook(k,x,y,dx,dy,h=1.76){
 const z=k.g(x,y)-.016;
 const top=[x+dx,y+dy,z+h];
 k.rod([x,y,z],top,.022,willow,k.detail===2?8:4,.027);
 k.circle(x,y,.051);
 if(!k.detail)return;
 const curve=[];
 const n=k.detail===2?22:6;
 for(let j=0;j<=n;j++){
  const a=j/n*PI*1.376;
  curve.push([top[0]+.123*(1-cos(a)),top[1]-.042*(1-cos(a)),top[2]+.14*sin(a)]);
 }
 cord(k,curve,.027,willow,k.detail===2?8:4);
 if(k.detail===2){
  k.rod([x,y,z], [x+.04*dx,y+.04*dy,z+h*.04],.026,smith,7);
  for(const t of [.653,.67,.69,.709,.729,.75,.77]){
   k.rod([x+t*dx,y+t*dy,z+h*t],[x+(t+.02)*dx,y+(t+.02)*dy,z+h*(t+.02)],.03,hide,8);
  }
 }
}
function woolCatch(k,x,y,z){
 if(k.detail<2)return;
 const rand=random(294);
 for(let i=0;i<12;i++){
  const t=rand();
  k.ellipsoid(x+.102*t,y+.037*rand(),z+.03*sin(6*t)-.08*t,.034,.03,.062,['linen',i%3?'#d9ccad':'#ebdec5'],6,3);
  if(i%2)cord(k,[[x+.09*t,y,z],[x+.12*t,y-.011,z-.104],[x+.17*t,y-.028,z-.124-.094*rand()]],.0032,cloth,3);
 }
}
function gate(k){
 // Two fixed jambs. The leaf swings away from the visitor and lies
 // alongside the pen, leaving the full line of the drove road open.
 for(const s of sides){
  const x=s*1.434,g=k.g(x,0),top=g+(s===1?1.638:1.445);
  k.circle(x,0,.149);
  foot(k,x,0,top,.14,bark,k.detail===2?9:5);
  if(k.detail===2){
   k.post(x,0,top-.017,.044,.129,cut,9,.104);
   for(const h of [.279,1.055])k.post(x,0,g+h,.069,.143,smith,10);
   lash(k,x,0,top-.182,.135,3,s>0?-.32:-1.432);
  }
 }
 const t=k.g(1.434,0),f=k.frame(1.307,.126,t,-1.432),w=2.614;
 const bottom=.153+max(0,f.g(w,0));
 f.block(w*.5,0,w+.104,.184);
 for(const x of [0,w*.514,w]){
  f.box(x,0,bottom-.063,.095,.096,1.093,bark);
  if(k.detail===2)f.box(x,0,bottom+1.03,.092,.092,.012,cut);
 }
 for(let j=0;j<4;j++){
  const z=bottom+.032+j*.299;
  f.box(w*.5,-.063,z,w+.179,.054,j===3?.129:.081,j===3?'oak':'wood');
  for(const a of [0,.514,1])peg(f,w*a,-.092,z+.043);
 }
 f.beam([.044,.069,bottom+.07],[w-.036,.069,bottom+.952],.051,.104,'oak');
 if(k.detail){
  for(const h of [.056,.925]){
   f.box(.251,-.105,bottom+h,.635,.017,.062,smith);
   f.post(-.07,-.088,bottom+h-.079,.192,.041,smith,8);
   for(let j=0;j<4;j++)peg(f,.131*j+.036,-.117,bottom+h+.032,.013,-1,bell);
  }
  const a=k.frame(-1.434,0,k.g(-1.434,0));
  a.rod([0,0,1.112],[.17,0,1.112],.029,smith,6);
  cord(a,ring(14,u=>[.122+.097*cos(u),.009*sin(u),.991+.137*sin(u)]),.012,smith,5,true);
  woolCatch(f,w*.73,-.094,bottom+.334);
 }
}
function salt(k,x,y,a){
 const f=seat(k,x,y,a,2.09,.682);
 f.block(0,0,2.207,.792);
 for(const side of sides){
  const u=side*.777,b=min(f.g(u,.299),f.g(u,-.299))-.079;
  if(f.detail)rock(f,u,0,b,.392,.841,.273-b,['plaster','#898071'],side*1431);
  else f.box(u,0,b,.34,.68,.237-b,'plaster');
 }
 f.box(0,0,.209,2.136,.584,.094,'oak');
 for(const side of sides){
  f.beam([-1.111,.287*side,.362],[1.111,.287*side,.362],.073,.256,bark);
  f.box(side*1.004,0,.247,.085,.558,.26,'wood');
 }
 if(!f.detail)return;
 for(let j=0;j<3;j++)rock(f,-.61+.53*j,.108*sin(j*4),.29,.48,.38,.191+.048*j,['plaster','#d7c5a5'],941+j*607);
 for(const side of sides)for(const j of sides){
  peg(f,side*1.004,.328*j,.377,.024,j);
  tuft(f,.783*side,j*.404,.237,side*76+j*129);
 }
}
export function pastureGate(k){
 fence(k,[[-11.02,1.88],[-8.75,1.49],[-6.518,.75],[-4.023,.216],[-1.434,0]],1.202,3,true);
 gate(k);
 hurdle(k,[1.434,0],[4.612,-.244],1.237);
 hurdle(k,[4.612,-.244],[7.518,.54],1.134);
 fence(k,[[7.518,.54],[9.79,1.988],[10.718,4.18]],1.05,3);
 const [f,w]=span(k,[-4.023,.216],[-1.434,0]);
 shawl(f,.248,-.075,(f.g(-w/2,0)+f.g(w/2,0))*.5+1.115,1.01,.697,woad,cloth);
 crook(k,-1.924,-.288,.397,.325,1.79);
 k.block(-1.765,-.143,.48,.342);
 if(k.detail)woolCatch(k,3.442,-.241,k.g(3.442,-.24)+.9);
 sheep(k,-1.683,2.884,1.048,{seed:6,skin:1,turn:.29,tag:true});
 sheep(k,-2.941,3.439,1.53,{seed:19,q:.674,turn:-.48,skin:3,wool:3});
 for(const [x,y] of [[-1.419,-.208],[-4,.398],[-6.486,.949],[1.592,-.21],[4.26,-.51],[7.2,.716]])tuft(k,x,y,.311,round(x*71),true);
}
export function fold(k){
 // Two wide cuts divide a round stone fold. Its woven flank funnels
 // the sheep toward a short uphill race. A walker may cross either way.
 wall(k,[[-1.567,-5.177],[-5.441,-5.441],[-8.42,-3.847],[-9.542,-.913],[-8.82,2.96],[-6.568,5.555],[-3.831,6.59],[-1.382,6.167]],.984,783);
 wall(k,[[1.42,6.294],[5.319,5.449],[7.64,3.083],[8.014,.311]],.907,2109);
 hurdle(k,[8.014,.311],[7.347,-2.718],.997);
 hurdle(k,[7.347,-2.718],[4.211,-4.782],1.046);
 fence(k,[[4.211,-4.782],[1.588,-5.046]],1.087,3,true);
 fence(k,[[-1.389,6.61],[-1.274,8.131],[-1.785,10.212]],1.032,3);
 fence(k,[[1.437,6.725],[1.3,8.041],[1.753,10.067]],.98,3);
 salt(k,-6.384,2.853,-.738);
 sheep(k,-1.768,-.956,.603,{seed:13,turn:.701,tag:true});
 sheep(k,-2.963,-1.481,-.212,{seed:5,q:.684,skin:3,wool:3,turn:.459});
 sheep(k,-4.617,.817,2.257,{seed:4,q:1.021,skin:1,wool:1,down:true,turn:-.126});
 sheep(k,2.469,2.288,2.822,{seed:18,q:.926,skin:0,wool:0,down:true});
 const [rail]=span(k,[1.588,-5.046],[4.211,-4.782]);
 shawl(rail,-.32,.071,rail.g(-.32,0)+1.015,.867,.737);
 crook(k,1.392,-5.228,.306,.277);
 const [chute]=span(k,[-1.389,6.61],[-1.274,8.131]);
 woolCatch(chute,-.091,.087,chute.g(-.091,0)+.587);
 for(const [x,y] of [[1.722,-5.268],[-1.742,-4.817],[-5.349,-4.922],[-7.323,-3.869],[-8.336,2.459],[-3.66,6.044],[-1.937,5.682],[1.943,5.661],[5.167,4.999],[7.812,-.819]])tuft(k,x,y,.333,round(x*149),abs(x)>4);
}
export function herds(k){
 wall(k,[[-7.556,-1.73],[-6.548,1.728],[-4.184,4.972],[-.425,6.615],[3.641,6.538]],.79,461);
 salt(k,-4.075,3.085,-.947);
 sheep(k,-1.355,-.478,.741,{q:1.119,seed:18,skin:0,ram:true,turn:.294,wool:1});
 sheep(k,.981,.375,2.63,{q:1.019,seed:71,tag:true,turn:.355,skin:1});
 sheep(k,1.966,-.684,3.424,{q:.697,seed:22,wool:3,skin:1,down:true});
 sheep(k,-3.174,1.347,2.765,{q:.91,seed:33,skin:0,wool:2,down:true});
 sheep(k,3.442,2.771,-.327,{q:1,seed:27,skin:3,wool:0,down:true});
 sheep(k,5.296,2.32,.959,{q:.717,seed:2,wool:1,skin:0,turn:-.47});
 for(const [x,y] of [[-7.916,-1.19],[-6.74,-1.681],[-6.048,1.267],[-4.057,4.412],[3.354,6.111]])tuft(k,x,y,.312,round(181*y),true);
}
