import {tau,sides,black,iron,edge,polish,hemp,hide,pitch,brass,curve,circle,strip,stud} from './wain-fittings.js';
import {farWheel,farGear} from './wain-far.js';
import {buildFelloeFace,buildSpoke,tireEdgeMat} from './wain-mud.js';
const {sin,cos,PI}=Math;
// A separate band of hammered iron grips six scarfed lengths of ash.
// The tread is tangent to the surveyed flagstones at six o'clock.
function wheel(k,b,finish,s,t,R,z,variant){
 const x=s*1.263,y=t*1.086,n=36,spokes=t<0?12:10,phase=.044*(2*variant+3*s-t);
 const P=(a,r,d)=>[x+s*d,y+r*sin(a),z-r*cos(a)];
 const ring=(r,d)=>Array.from({length:n},(_,i)=>P(tau*i/n,r,d));
 function band(r1,d1,r2,d2,m){strip(k,ring(r1,d1),ring(r2,d2),m)}
 const axle=(a,b,r,m,n=12,rr=r)=>k.rod([x+s*a,y,z],[x+s*b,y,z],r,m,n,rr);
 if(!b){
  // Continuous bearing surface. The gap between the nave and the
  // underframe is crossed by the actual axle, never by a floating hub.
  band(R,-.048,R,.048,iron);
  // Road mud, milled flour and soaked dye live directly inside the wood felloe faces (0 mm float).
  buildFelloeFace(k,P,s,t,R,.046,n,variant,finish,true);
  buildFelloeFace(k,P,s,t,R,-.046,n,variant,finish,false);
  band(R-.106,-.046,R-.106,.046,pitch);
  for(const a of sides)band(R-.019,.046*a,R,.048*a,i=>tireEdgeMat(variant,i,n));
  for(let i=0;i<spokes;i++){
   const alpha=phase+i*tau/spokes,l=sin(alpha),c=cos(alpha);
   const end=(r,w,d,off)=>sides.flatMap(a=>(a<0?sides:[1,-1]).map(q=>[x+s*(off+q*d),y+r*l+a*w*c,z-r*c+a*w*l]));
   const lo=end(.099,.047,.036,.015),hi=end(R-.094,.029,.025,-.008);
   // The sawyers' off hind wheel carries one spoke of new ash.
   const isNewAsh=variant===0&&s>0&&t<0&&i===4;
   buildSpoke(k,lo,hi,isNewAsh?['wood','#d6b07a']:i%3?finish.wood:finish.rail,variant,s,t,alpha,isNewAsh);
  }
  axle(-.164,.105,.115,finish.rail,12,.144);
  axle(.101,.121,.151,black);
  axle(.119,.14,.106,finish.wood);
 }
 if(b===1){
  axle(-.152,-.117,.127,iron);
  // Lake air has turned the two Medai wains' hub bands green.
  axle(.121,.128,.129,variant===2||variant===3?['verdigris','#4f8676']:brass);
  axle(.125,.154,.068,black,8,.057);
  for(let j=0;j<6;j++){
   const a=tau*j/6;
   for(const side of sides){
    const d=.047*side;
    k.face([P(a-.009,R-.103,d),P(a+.009,R-.103,d),P(a+.008,R-.018,d),P(a-.008,R-.018,d)],pitch);
   }
  }
 }
 if(b===2){
  axle(.152,.161,.039,edge,8,.024);
  const a=phase+.7;
  k.rod(P(a+.17,-.086,.144),P(a+.17,.081,.144),.011,polish,5,.008);
  for(let j=0;j<6;j++){
   const a=tau*j/6;
   for(const d of [-1,1]){
    const T=a+d*.038;
    k.rod(P(T,R-.065,.047),P(T,R-.065,.054),.013,black,6,.01);
   }
  }
 }
 if(b===3){
  const a=phase+.87;
  const ring=q=>[x+s*(.147+.018*cos(q)),y+sin(a)*(.095+.02*sin(q)),z-cos(a)*(.095+.02*sin(q))];
  circle(k,10,ring,.0045,edge,[0,cos(a),sin(a)],4);
  for(let j=0;j<spokes;j++){
   const a=phase+j*tau/spokes;
   k.rod(P(a,R-.114,-.013),P(a,R-.114,.027),.013,finish.paint,5);
  }
 }
}
export function runningGear(k,b,finish,id,floor){
 if(b<0){
  for(const t of sides)for(const s of sides)farWheel(k,b,finish,s,t,t<0?.814:.765,(t<0?.814:.765)+floor,.044*(2*id+3*s-t),t<0?12:10);
  farGear(k,b,finish,floor);
  return;
 }
 for(const t of sides){
  const r=t<0?.814:.765,center=r+floor;
  for(const s of sides)wheel(k,b,finish,s,t,r,center,id);
  if(b===0){
   k.box(0,t*1.086,center-.079,2.33,.192,.159,pitch);
   k.rod([-1.26,t*1.086,center],[1.26,t*1.086,center],.063,black,8);
   k.box(0,t*1.086,center+.068,1.789,.247,.92-center-.064,finish.rail);
  }
  if(b===1)for(const s of sides){
   k.box(s*1.046,t*1.086,center-.09,.126,.211,.179,iron);
   k.box(s*.669,t*1.086,.637,.203,.14,.211,finish.rail);
   k.box(s*.669,t*1.086,.621,.21,.158,.056,iron);
  }
 }
 if(!b){
  for(const s of sides){
   k.box(s*.62,0,.862,.135,3.494,.11,finish.rail);
   k.beam([s*.813,1.432,.895],[s*.914,3.246,.14],.1,.113,finish.wood);
  }
  for(let j=-3;j<=3;j++)k.box(.279*j,0,.938,.274,3.489,.089,j%2?'oak':finish.wood);
 }
 for(const s of sides){
  const align=v=>[s*(.813+v*.101),1.432+v*1.814,.895-.755*v];
  if(b===1){
   // Folding rests take the weight of the shafts when the team is away.
   k.box(s*.907,3.114,floor,.088,.107,.198,finish.rail);
   k.box(s*.907,3.114,floor,.095,.121,.039,black);
   for(const p of [.308,.889])k.beam(align(p-.026),align(p+.026),.111,.128,iron);
   k.beam(align(.963),align(1.009),.111,.124,hide);
   k.beam([s*.329,.863,.822],[s*.754,-.895,.86],.111,.102,finish.rail);
  }
  if(b===2){
   for(const p of [.308,.889,.982]){
    const [x,y,z]=align(p);
    stud(k,x+.055*s,y,z,s,brass,.016,1);
   }
   const [x,y,z]=align(.635);
   for(let i=0;i<4;i++)k.beam(align(.617+i*.014),align(.63+i*.014),.105,.119,i%2?hide:hemp);
   curve(k,[[x+.045*s,y-.055,z+.059],[x+.054*s,y-.03,z+.092],[x+.054*s,y+.022,z+.068],[x+.048*s,y+.026,z+.024]],.011,iron,[1,0,0],4);
   k.box(s*.619,0,.84,.155,.11,.144,black);
  }
 }
}
