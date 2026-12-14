// A sawbuck pack saddle, saddlecloth, matching panniers and the bridle
// hung back up on the hitching rail. No horse is needed to hold a prop up.
import {tau,sides,ring,join,cord,lash,tuft,seat,peg,bark,cut,willow,hemp,smith,bell,hide,woad,cloth,madder} from './grazing-work.js';
import {basket,wool} from './grazing-fibre.js';
const {PI,sin,cos,max,min}=Math;
const leather=['walnut','#784328'],chestnut=['wood','#773a20'],girth=['walnut','#592f1f'],fleece=['linen','#d0bb92'];
function buckle(k,x,y,z,w=.097,h=.108){
 if(k.detail<2)return;
 const a=w*.5,b=h*.5;
 cord(k,[[x-a,y,z-b+.011],[x-a,y,z+b-.011],[x-a+.011,y,z+b],[x+a-.011,y,z+b],
  [x+a,y,z+b-.011],[x+a,y,z-b+.011],[x+a-.011,y,z-b],[x-a+.011,y,z-b]],.007,bell,6,true);
 k.rod([x-a,y,z],[x+a,y,z],.006,bell,6);
 k.rod([x,y,z],[x,y-.012,z-b-.009],.006,bell,5,.003);
}
function strap(k,p,w,m=leather,axis=0){
 // The leather has an edge. A broad ribbon follows the curve with its
 // grain running the length of the strap and a darker cut side.
 const n=p.length,d=k.detail;
 let last;
 for(let i=0;i<n;i++){
  const a=p[i],prev=p[max(i-1,0)],next=p[min(i+1,n-1)];
  const u=axis===0?1:0,v=1-u;
  const x=next[0]-prev[0],y=next[1]-prev[1],z=next[2]-prev[2];
  const q=.006/(Math.hypot(v*z,u*z,v*x-u*y)||1);
  // A loose U-shaped girth turns in the vertical plane. Its broad face
  // stays visible as it goes around the bend under the saddle.
  const r=.5*w/(Math.hypot(x,z)||1);
  const row=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([s,t])=>axis===2?
   [a[0]-s*z*r,a[1]+.006*t,a[2]+s*x*r]:
   [a[0]+u*w*s*.5-v*z*q*t,a[1]+v*w*s*.5+u*z*q*t,a[2]+(v*x-u*y)*q*t]);
  if(last){
   if(d===2)join(k,last,row,j=>j%2?girth:m);
   else k.face([last[0],last[1],row[1],row[0]],m);
  }
  if(i===0||i===n-1)k.face(row,girth);
  last=row;
 }
}
function quilt(k){
 const d=k.detail,n=d===2?33:d?13:5;
 const points=d?[[0,1.221],[.103,1.208],[.201,1.138],[.28,1.017],[.352,.869],[.397,.772],
  [.42,.713],[.424,.687],[.429,.662],[.433,.621],[.436,.601],[.442,.576]]:[[0,1.235],[.269,1.051],[.421,.612]];
 const band=(i,j)=>i===6||i===10||j===2||j===n-2?cloth:i===7||i===9||j===3||j===n-3?madder:i===11||j===1||j===n-1?girth:woad;
 for(const s of sides){
  const point=(i,j,offset=0)=>{
   const [y,z]=points[i],f=j/n,t=i/(points.length-1);
   return [1.122*(f-.5)+.038*t*t,s*(y+t*.013*sin(37*f+t)+offset),z+.061*(2*f-1)**2-.036*t*cos(f*4.91)+.012*t*sin(f*19)];
  };
  for(let i=1;i<points.length;i++)for(let j=1;j<=n;j++){
   k.face([point(i-1,j-1),point(i-1,j),point(i,j),point(i,j-1)],band(i,j));
  }
  if(d===2){
   for(let j=0;j<38;j++){
    const p=point(11,j*n/38);
    k.rod(p,[p[0]+.017*sin(j),p[1]+.006*s,p[2]-.051-.019*sin(j*7)],.006,j%4?cloth:madder,4,.004);
   }
   for(const j of [0,n])cord(k,points.map(([a,h],i)=>point(i,j)),.012,girth,5);
   for(let i=4;i<=5;i++){
    const line=[];
    for(let j=0;j<=n;j++)line.push(point(i,j,.006));
    cord(k,line,.0037,cloth,4);
   }
  }
 }
}
function saddle(k){
 const d=k.detail;
 k.block(0,0,1.362,1.128);
 for(const s of sides){
  const x=s*.453;
  for(const j of sides){
   const y=.433*j;
   k.beam([x,y,k.g(x,y)-.064],[x,-.075*j,1.201],.089,.094,bark);
  }
  if(d){
   k.beam([x,-.339,.283],[x,.339,.283],.047,.072,'wood');
   k.beam([-.53,.319*s,.317],[.53,.319*s,.317],.069,.087,'wood');
  }
 }
 k.rod([-.727,0,1.109],[.732,0,1.109],.114,'wood',d===2?12:5,.103);
 if(d){
  // The curved wooden cap bears the weight of the padded saddlecloth.
  const cap=s=>[[-.171,1.086],[-.149,1.159],[-.071,1.213],[0,1.235],
   [.071,1.213],[.149,1.159],[.171,1.086],[0,1.057]].map(([y,z])=>[s*.507,y,z]);
  join(k,cap(-1),cap(1),willow);
  for(const s of sides)k.face(cap(s),cut);
 }
 quilt(k);
 for(const s of sides){
  const u=.359*s;
  for(const j of sides){
   const x=u+.03*j;
   k.beam([x,-.35*j,.999],[x,.21*j,1.742],.066,.079,chestnut);
   if(d===2){
    k.beam([x,.168*j,1.683],[x,.187*j,1.714],.072,.092,bell);
    k.rod([u-.101,0,1.46],[u+.101,0,1.46],.021,smith,8);
   }
  }
  k.beam([-.523,.319*s,1.021],[.523,.319*s,1.021],.094,.125,leather);
  if(!d)continue;
  k.rod([-.472,s*.304,.95],[.472,s*.304,.95],.065,fleece,d===2?10:6);
  k.rod([-.481,s*.194,1.216],[.479,s*.194,1.216],.033,willow,8);
  for(const j of sides){
   const x=.333*j;
   strap(k,[[x,.14*s,1.213],[x,.219*s,1.254],[x,.268*s,1.174],[x,.384*s,1.038],[x,.409*s,.929],[x,.462*s,.784]],.068,leather);
   cord(k,ring(16,t=>[x+.062*cos(t),s*(.471-.026*sin(t)),.775+.066*sin(t)]),.009,bell,6,true);
   peg(k,x,.378*s,1.04,.021,s,bell);
   if(d===2)for(let i=0;i<3;i++)peg(k,x,s*(.401+i*.013),.97-i*.039,.007,s,smith);
  }
 }
 if(!d)return;
 strap(k,[[-.33,-.49,.723],[-.309,-.543,.481],[-.252,-.521,.294],[-.124,-.541,.226],[.113,-.527,.21],[.267,-.539,.283],[.325,-.504,.479],[.332,-.486,.729]],.076,girth,2);
 buckle(k,-.313,-.552,.467,.114,.116);
 strap(k,[[-.313,-.56,.493],[-.292,-.556,.371],[-.273,-.537,.313]],.062,hide);
 for(const s of sides)lash(k,.359*s,0,1.472,.103,4,-1.21*s);
 if(d===2)for(let i=0;i<6;i++){
  const z=.686-.039*i,t=(.729-z)/.25;
  peg(k,.332-.007*t,-.491-.018*t,z,.006,-1,'#37251c');
 }
}

function tack(k,x,z){
 const d=k.detail;
 k.block(x,-.119,.535,.383);
 k.rod([x,.017,z],[x,-.259,z],.027,smith,7);
 k.rod([x,-.24,z-.025],[x,-.26,z+.051],.027,bell,8,.016);
 if(!d)return;
 const arch=[];
 for(let j=0;j<15;j++){
  const a=PI*j/14;
  arch.push([x+.213*cos(a),-.217+.022*cos(a),z-.276+.316*sin(a)]);
 }
 cord(k,arch,.022,leather,6);
 for(const s of sides){
  const u=x+s*.208;
  strap(k,[[u,-.215+.021*s,z-.259],[u,-.241,z-.501],[x+s*.164,-.272,z-.747]],.043,girth,2);
  buckle(k,u,-.253,z-.487,.062,.087);
  cord(k,ring(15,a=>[x+s*.166+.049*cos(a),-.272,z-.784+.056*sin(a)]),.009,bell,5,true);
 }
 const nose=[];
 for(let j=0;j<=16;j++){
  const t=PI*j/16;
  nose.push([x+.168*cos(t),-.266-.095*sin(t),z-.793-.135*sin(t)]);
 }
 cord(k,nose,.02,hide,7);
 k.rod([x-.138,-.276,z-.786],[x+.138,-.276,z-.786],.012,smith,6);
 if(d===2){
  k.beam([x-.215,-.238,z-.258],[x+.213,-.238,z-.268],.024,.051,chestnut);
  for(let i=-3;i<=3;i++)peg(k,x+i*.049,-.254,z-.263,.009,-1,bell);
 }
}
function coil(k,x,z){
 const d=k.detail;
 k.block(x,-.155,.557,.389);
 k.rod([x,.006,z],[x,-.301,z],.041,bark,7,.033);
 if(!d)return;
 const p=[],n=d===2?32:14,N=d===2?6:3;
 for(let j=0;j<=N*n;j++){
  const a=tau*j/n,b=j/(N*n);
  p.push([x+(.192+.023*sin(j*.893/n))*sin(a),-.11-.139*b-.01*sin(2*a),
    z-.365+.021*b+(.42+.02*sin(b*tau))*cos(a)]);
 }
 cord(k,p,d===2?.015:.023,hemp,d===2?6:4);
 if(d<2)return;
 for(let i=0;i<3;i++)cord(k,ring(18,a=>[x+.175*cos(a),-.185+.108*sin(a),z-.151+.026*i]),.014,hemp,4,true);
 cord(k,[[x,-.236,z+.046],[x+.116,-.263,z-.043],[x+.16,-.286,z-.122],[x+.195,-.303,z-.273],[x+.233,-.259,z-.377]],.013,hemp,6);
}
function rail(k){
 const d=k.detail,z=1.363;
 k.block(0,0,3.993,.219);
 for(const s of sides){
  const x=1.785*s,b=k.g(x,0)-.112;
  k.circle(x,0,.128);
  k.post(x,0,b,z+.192-b,.12,bark,d===2?10:5,.098);
  if(d){
   k.post(x,0,z+.184,.048,.101,cut,8,.074);
   k.post(x,0,z+.086,.043,.106,smith,9);
   k.beam([x,0,.783],[s*1.329,0,1.361],.091,.088,'oak');
   tuft(k,x,-.149,.319,s*6341,true);
  }
 }
 k.beam([-2.011,0,z],[2.012,0,z],.183,.163,willow);
 tack(k,-.815,z+.016);
 coil(k,.681,z+.014);
 if(d===2)for(const s of sides)peg(k,s*1.785,-.097,z,.026,-1,smith);
}
function hamper(k,full){
 basket(k,0,0,null,.422,.531,.648,false);
 if(!k.detail)return;
 for(const s of sides){
  const x=s*.217;
  const base=y=>k.g(x,y)-.009;
  const curve=[[.11,base(.11)],[.146,.038],[.169,.093],[.209,.211],[.233,.343],[.245,.487],[.245,.547],[.217,.667],[.1,.738]];
  const path=[...curve.map(([y,z])=>[x,-y,z]),...curve.reverse().map(([y,z])=>[x,y,z])];
  path[0][2]=base(-.11);
  strap(k,[...path,path[0]],.058,girth);
  buckle(k,x,-.244,.358,.085,.093);
 }
 if(full){
  wool(k,0,0,.482,.376,.236,.227,131,fleece);
  wool(k,.113,.055,.611,.156,.131,.108,943,cloth);
 }else{
  // The yarn sits on a raised woven floor above the pack straps.
  k.ellipsoid(0,0,.112,.361,.217,.141,bark,14,6);
  for(let i=0;i<3;i++){
   const x=(i-1)*.229;
   k.post(x,0,.219,.376,.108,[madder,woad,cloth][i],11);
   k.post(x,0,.594,.041,.108,[madder,woad,cloth][i],11,.073);
   k.post(x,0,.634,.012,.06,willow,11);
  }
 }
}
export function tether(k){
 saddle(seat(k,-.469,-.217,-.154,1.431,1.206));
 rail(seat(k,-.609,1.737,.13,3.917,.31));
 hamper(seat(k,.996,-.426,.258),true);
 hamper(seat(k,1.415,.266,.641),false);
 for(const [x,y] of [[-2.143,1.721],[-2.721,1.639],[1.253,1.239],[1.796,.558]])tuft(k,x,y,.303,1451+Math.round(x*149),true);
}
