// Old field entrance. The three staves have been lifted out of the
// slotted stones and laid on two forks to clear the way for a loaded cart.
import {sides,ring,join,random,seat,wall,rock,cord,lash,tuft,cut,bark,willow,hemp} from './grazing-work.js';
const {PI,sin,cos,min,round}=Math;
const flint=['plaster','#766e62'],weather=['plaster','#968974'],chalk=['plaster','#b4a78b'],damp=['plaster','#726f5b'];
// An old stone with three *through* sockets cut into the path side. The
// side strips, soffits and bevels each have a matching face on the back.
function gateStone(k,x,s){
 const f=k.frame(x,0),d=f.detail,rand=random(s*713);
 const tilt=(s===-1?.037:.023)*s;
 const z0=min(f.g(-.21,0),f.g(.21,0),f.g(0,-.259),f.g(0,.259))-.088;
 f.block(.041*s,.015,.478,.551);
 const top=s<0?1.551:1.49;
 if(!d){f.box(.023*s,0,z0,.449,.533,top-z0,weather);return}
 const section=(z,w=.218,t=.265,r=.049)=>{
  const a=.012*cos(9.11*z);
  return [[-w+r,-t],[w-r,-t],[w,-t+r],[w,t-r],[w-r,t],[-w+r,t],[-w,t-r],[-w,-t+r]].map(([x,y],i)=>[x+tilt*z+a,y+.023*z+.007*sin(i*5.12+z),z]);
 };
 let prev=section(z0,.228,.291);
 for(const [a,b] of [[.294,.439],[.718,.857],[1.106,1.252]]){
  const A=section(a,.216-.014*a),B=section(b,.216-.014*b);
  join(f,prev,A,weather);
  for(let i=0;i<8;i++){
   const n=(i+1)%8;
   if(i!==2&&i!==6){f.face([A[i],A[n],B[n],B[i]],weather);continue}
   const sign=i===2?1:-1;
   const Q=(x,y,z)=>[x+y*(.024*s),y+z*.023,z];
   const corner=(P,y)=>Q((P[i][0]+P[n][0])/2,y,P[i][2]);
   const a0=corner(A,-.081*sign),a1=corner(A,.081*sign),b0=corner(B,-.081*sign),b1=corner(B,.081*sign);
   f.face([A[i],a0,b0,B[i]],weather);f.face([a1,A[n],B[n],b1],weather);
   const inset=(p,u,h)=>[p[0]-sign*.027,p[1]+u,p[2]+h];
   const hole=[inset(a0,.012*sign,.015),inset(a1,-.012*sign,.015),
    inset(b1,-.012*sign,-.015),inset(b0,.012*sign,-.015)];
   join(f,[a0,a1,b1,b0],hole,(i)=>i===0?chalk:flint);
   const inner=hole.map(([x,y,z])=>[z*tilt,y,z]);
   join(f,hole,inner,damp);
  }
  prev=B;
 }
 const a=section(top-.19,.198,.244,.062),b=section(top-.041,.183,.223,.068);
 const crown=section(top,.123,.164,.052);
 for(const p of crown)p[2]+=.086*s*p[0]+.03*rand();
 join(f,prev,a,weather);join(f,a,b,flint);join(f,b,crown,chalk);f.face(crown,weather);
 if(d<2)return;
 for(let j=0;j<15;j++){
  const u=(rand()-.5)*.197,v=rand()*.213-.115;
  f.ellipsoid(u+tilt*top,v+.023*top,top+.014,.036+rand()*.03,.029,.017,['moss',j%2?'#737741':'#8a844e'],6,3,rand()*5);
 }
}
// Individual slabs only a couple of centimetres above grade. The visitor
// walks on the survey through the opening. Both sides stay below a shoe.
function sillStone(k,x,y,wide,deep,angle,seed){
 const f=k.frame(x,y,0,angle);
 const rand=random(seed),w=wide/2,t=deep/2;
 const pts=[[-w+.071,-t],[w-.096,-t],[w,-t+.033],[w,t-.059],[w-.036,t],[-w+.021,t],[-w,t-.089],[-w,-t+.055]];
 const top=pts.map(([u,v])=>[u,v,f.g(u,v)+.022+.013*rand()]);
 const b=pts.map(([u,v])=>[1.036*u,1.065*v,f.g(u,v)-.055]);
 join(f,b,top,flint);
 const middle=[0,0,f.g(0,0)+.031];
 for(let i=0;i<8;i++)f.face([top[i],top[(i+1)%8],middle],(seed&1)?weather:['plaster','#a0957b']);
}
function rack(k,x,y,turn){
 const f=seat(k,x,y,turn,2.731,.633);
 f.block(0,0,3.159,.691);
 for(const s of sides){
  const u=s*1.116,b=f.g(u,0)-.074;
  f.rod([u,0,b],[u,0,1.037],.102,bark,f.detail===2?8:5,.071);
  for(const j of sides){
   f.rod([u,0,.826],[u+.023*j,.311*j,1.348],.063,bark,f.detail===2?7:4,.043);
   if(f.detail===2)f.rod([u+.023*j,.311*j,1.348],[u+.023*j,.319*j,1.359],.043,cut,7,.032);
  }
  if(f.detail===2){
   lash(f,u,0,.806,.084,3,s*.94);
   tuft(f,u-.138,.221,.333,s*1285,true);
  }
 }
 for(let j=0;j<3;j++){
  const t=(j-1)*.054,h=(j===1?1.154:1.076);
  f.rod([-1.552+.043*j,t,h],[1.494+.061*j,t,h+.027],.055,willow,f.detail===2?9:4,.049);
  if(f.detail===2)for(const s of sides){
   const x=s<0?-1.552+.043*j:1.494+.061*j;
   const z=s<0?h:h+.027;
   f.rod([x-.02*s,t,z],[x+.036*s,t,z],.051,bark,9,.047);
   f.rod([x+.033*s,t,z],[x+.04*s,t,z],.047,cut,9,.044);
  }
 }
 if(f.detail<2)for(const u of [-.876,.878]){
  cord(f,ring(8,t=>[u,.113*cos(t),1.127+.097*sin(t)]),.018,hemp,3,true);
 }
 if(f.detail===2)for(const u of [-.876,.878]){
  const p=[];
  for(let j=0;j<=37;j++){
   const t=j*PI/6;
   p.push([u+.0021*j,.116*cos(t),1.132+.099*sin(t)]);
  }
  cord(f,p,.011,hemp,4);
 }
}

// Briars creep through the open joints and over the weather side of the
// old wall. Branches start at its base and throw a few fruiting laterals.
function bramble(k,x,y,h,seed){
 if(k.detail<2)return;
 const rand=random(seed),f=seat(k,x,y);
 const P=(a,v)=>[a*v+.133*sin(v*7+seed)*v,.141*v-.062*sin(4.3*v+seed),-.027+h*v];
 for(let j=0;j<4;j++){
  const a=(rand()-.5)*1.339;
  const branch=Array.from({length:10},(_,i)=>P(a,i/9));
  cord(f,branch,.008,['leaves','#685034'],4);
  for(let i=0;i<13;i++){
   const u=9*(.107+.87*rand()),j=Math.floor(u);
   const base=branch[j].map((v,i)=>v+(u-j)*(branch[j+1][i]-v));
   const t=rand()*PI*1.866,l=.105+.064*rand();
   const q=(r,w,z)=>[base[0]+l*(r*cos(t)-w*sin(t)),base[1]+l*(r*sin(t)+w*cos(t)),base[2]+z*l];
   const centre=q(.716,.042,.188);
   const outline=[base,q(.24,-.271,.262),q(.414,-.251,.321),q(.569,-.419,.345),q(.721,-.277,.292),q(1.129,0,.019),q(.728,.276,.229),q(.541,.426,.367),q(.465,.301,.291),q(.216,.254,.248)];
   const m=['leaves',i%2?'#62722f':'#55652b'];
   for(let n=0;n<outline.length;n++)f.face([centre,outline[n],outline[(n+1)%outline.length]],m);
   if(i%6===1)for(let j=0;j<4;j++){
    const p=q(.04+.079*j,.051*cos(4*j),-.11*j);
    f.ellipsoid(...p,.013,.016,.017,['leaves',j===1?'#973f30':'#532d39'],6,4);
   }
  }
 }
}
export function sill(k){
 const door=seat(k,0,0,0,2.678,.54);
 for(const s of sides)gateStone(door,s*1.238,s);
 wall(k,[[-1.816,.073],[-4.58,.573],[-7.493,.486],[-10.107,-.421],[-11.875,-2.136]],1.061,195);
 wall(k,[[1.873,-.031],[4.481,.048],[7.347,1.064],[8.568,2.906],[8.46,5.404]],.857,163);
 rack(k,3.948,-1.397,-.126);
 if(k.detail){
  for(let j=-1;j<=1;j++)sillStone(k,.643*j,-.013+.028*sin(j*5),.626,.483,.037*cos(7*j),127*j);
  for(let j=0;j<2;j++)sillStone(k,-.401+j*.761,.468,.696,.395,.068*sin(4*j),1648-j);
 }
 for(const [x,y,r] of [[-3.114,-.463,.661],[-3.862,-.676,.794],[-4.431,-.391,.523],[-4.801,-.861,.482],[-5.071,-.295,.553],[6.02,.941,.665],[6.749,1.286,.481]]){
  k.circle(x,y,r*.498);
  rock(k,x,y,k.g(x,y)-.111,r*1.089,r,r*.576,weather,round(971*x),.128*sin(x));
 }
 for(const [x,y,h] of [[-1.61,-.22,.749],[-2.207,-.313,1.153],[-4.579,.049,.919],[-5.314,.141,1.121],[1.721,-.291,.789],[6.19,.154,.979],[8.037,2.772,.959]])bramble(k,x,y,h,round(114*x));
 for(const [x,y] of [[-1.393,.292],[-1.106,-.367],[1.436,-.248],[1.289,.373],[-3.421,-.898],[-4.945,-1.06],[-5.964,.01],[6.139,-.169],[8.074,3.279]])tuft(k,x,y,.356,round(x*96),true);
}
