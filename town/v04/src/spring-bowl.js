// Two turned vessels on the original spill levels. The rings for the six
// outlets are set into a wider casting at the rim of the upper bowl.
import {sweep} from './spring-carving.js';
import {fountainSpouts,receivingLevel} from './fountain-outlets.js';
import {heron} from './spring-heron.js';
const {PI,sin,cos,hypot}=Math;
const bronze=['brass','#be9152'],brass=['gilt','#d4ab61'],gold=['gilt','#f4cf81'];
const green=['verdigris','#296064'],aqua=['verdigris','#5a9a91'];
const limestone=['limestone','#d2bd9d'],basalt=['basalt','#77685b'];
const ivory=['alabaster','#eee0c6'],shade=['alabaster','#cbbba2'],trim=['marble','#e6d9c3'];
const course=['marble','#eee2cb'],age=['marble','#d5c6af'];
function turn(k,n,rows){
 const ring=[],ix=[];
 for(let i=0;i<n;i++){
  const t=2*PI*i/n,j=(i+1)%n;
  ring.push([sin(t),-cos(t)]);ix.push(i,j,j+n,i,j+n,i+n);
 }
 const edge=(a,b)=>{
  const h=b[1]-a[1],v=a[0]-b[0],m=hypot(h,v);
  return [h/m,v/m];
 };
 const edges=rows.map((b,i)=>i?edge(rows[i-1],b):null);
 function norm(i,j){
  let [u,v]=edges[j];
  // Blend the tangent only where the cutter rolled through the join.
  if(rows[i][3]){
   const p=edges[i],q=edges[i+1],d=hypot(p[0]+q[0],p[1]+q[1]);
   u=(p[0]+q[0])/d;v=(p[1]+q[1])/d;
  }
  return ring.map(([x,y])=>[u*x,u*y,v]);
 }
 let last;
 for(let i=0;i<rows.length;i++){
  const [r,z,m]=rows[i];
  const now=ring.map(([x,y])=>[x*r,y*r,z]);
  if(last)k.indexed([...last,...now],m,[...norm(i-1,i),...norm(i,i)],ix);
  last=now;
 }
}
function pool(k,n,r,z){
 const p=[];
 for(let j=0;j<n;j++){
  const t=2*PI*j/n;p.push([r*sin(t),-r*cos(t),z]);
 }
 for(let j=0;j<n;j++)k.face([p[j],p[(j+1)%n],[0,0,z]],'water');
}
function lower(k){
 const n=k.detail===2?96:k.detail?36:16;
 turn(k,n,k.detail===2?[
  [2.067,-.606],[2.111,.118,basalt],[2.126,.154,limestone,1],[2.14,.184,limestone,1],
  [2.14,.238,limestone,1],[2.118,.257,limestone],[2.046,.298,age],[2.044,.324,brass],
  [2.023,.342,bronze],[2.023,.604,green],[2.044,.619,brass],[2.046,.643,brass],
  [2.121,.655,limestone,1],[2.155,.681,course,1],[2.169,.71,course,1],
  [2.168,.786,trim],[2.149,.808,trim],[1.944,.821,course],
  [1.914,.808,course,1],[1.896,.788,course,1],[1.89,.679,age]
 ]:[
  [2.067,-.606],[2.14,.235,basalt],[2.026,.321,limestone],[2.026,.638,green],
  [2.168,.689,limestone],[2.15,.809,course],[1.939,.821,course],[1.89,.679,trim]
 ]);
 pool(k,n,1.9,receivingLevel('heron'));
 if(!k.detail)return;
 // Alternating blue-green reeds either side of each lozenge. The root
 // penetrates the enamel drum and the ridge catches the afternoon light.
 for(let j=0;j<24;j++){
  const f=k.frame(0,0,0,j*PI/12),r=-2.019,z=.475;
  const corners=[[-.085,r,z],[0,r,z-.102],[.085,r,z],[0,r,z+.102]];
  const heart=[0,-2.053,z];
  for(let i=0;i<4;i++)f.face([corners[i],corners[(i+1)%4],heart],i%2?brass:gold);
  if(k.detail!==2)continue;
  // The top of the coping is pitched inward. Set a fine cut joint in it.
  f.face([[-.005,-2.14,.81],[.005,-2.14,.81],[.004,-1.956,.822],[-.004,-1.956,.822]],age);
  for(const s of [-1,1]){
   sweep(f,[[s*.041,-2.013,.386,.004,.004],[s*.099,-2.026,.417,.013,.009],
    [s*.159,-2.022,.49,.031,.013],[s*.2,-2.015,.555,.022,.01],
    [s*.241,-2.003,.583,.002,.003]],j%2?aqua:['verdigris','#44867e'],6,[0,0,1]);
  }
 }
}
function upper(k){
 const high=k.detail===2,n=high?60:k.detail?24:12;
 turn(k,n,high?[
  [.668,.613],[.657,.781,shade],[.631,.834,ivory,1],[.539,.904,ivory,1],
  [.401,.963,ivory,1],[.354,.997,ivory,1],[.343,1.052,ivory],
  [.37,1.066,bronze],[.374,1.09,brass],[.327,1.114,bronze],
  [.321,1.132,shade,1],[.267,1.293,ivory,1],[.249,1.422,ivory,1],[.26,1.46,ivory,1],
  [.301,1.487,ivory],[.315,1.501,green],[.315,1.531,brass],[.332,1.545,gold],
  [.516,1.638,ivory,1],[.826,1.726,ivory,1],[.939,1.779,ivory,1],[.981,1.823,shade,1],
  [1.004,1.843,bronze],[1.032,1.852,brass],[1.032,1.878,brass],
  [1.027,1.89,green],[1.027,1.957,green],[1.044,1.966,bronze],
  [1.044,1.988,brass],[1.033,1.999,gold],[.915,2.004,ivory],
  [.899,1.989,ivory],[.895,1.913,shade]
 ]:[
  [.668,.613],[.642,.845,shade],[.341,1.052,ivory],[.253,1.451,ivory],[.322,1.538,brass],
  [.606,1.664,ivory],[1.025,1.84,ivory],[1.03,1.957,green],[1.044,1.994,brass],
  [.901,1.993,ivory],[.895,1.913,shade]
 ]);
 pool(k,n,.902,1.921);
 turn(k,high?36:12,[[.334,1.882],[.332,1.942,bronze],[.313,1.954,brass],
   [.293,2.052,green],[.278,2.079,brass],[.248,2.081,bronze]]);
 if(!high)return;
 // Flutes under the upper cup and a filigree around the green band.
 for(let j=0;j<18;j++){
  const f=k.frame(0,0,0,j*PI/9);
  sweep(f,[[0,-.298,1.526,.024,.024],[0,-.414,1.58,.057,.038],
   [0,-.584,1.645,.073,.042],[0,-.824,1.718,.054,.032],
   [0,-.944,1.782,.012,.012]],j%3?ivory:shade,8,[1,0,0],{carved:true});
  f.post(0,-1.026,1.902,.046,.019,brass,6,.007);
 }
}
export function egretPool(k){
 k.course?.('heron');
 k.circle(0,0,2.146);
 if(!k.mark)return;
 lower(k);upper(k);
 fountainSpouts(k,'heron');
 heron(k.frame(0,0,2.089,.228));
}

