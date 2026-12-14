// The millwright's stone. A harp is bounded by two oblique lines tangent
// to the same small circle. The secondary cuts are parallel to the first.
// Cutting actual shallow furrows leaves the eye open through both faces.
import {line,full,seed,pick,mix,join,mark,wood,gravel,cord,seat,rind,pale,hemp,twine,bronze,split,crease,char,madder} from './woodlot-grain.js';
import {knot} from './woodlot-loads.js';
const {sin,cos,sqrt,abs,max,hypot,atan2}=Math;
const bed=['plaster','#af9b80'],shell=['plaster','#b8a68a'],edge=['plaster','#e4d5ad'],recess=['plaster','#756650'],hollow=['plaster','#5a5043'];
const lands=['#dacaa8','#cbbc99','#d7c29f','#c7b89a'].map(v=>['plaster',v]);
const salts=['#877e70','#91826e','#a38d77','#807362','#756855'].map(v=>['plaster',v]);
const sides=[-1,1];
function mill(k,R,T,P,key){
 const d=k.detail;
 const hole=.168*R,lip=.212*R,r=.958*R;
 const point=(a,r,z)=>P(r*cos(a),r*sin(a),z);
 const band=(a,s,z,n)=>line(n,t=>point(t+a,s,z));
 const n=d===2?72:d?24:10;
 if(d!==2){
  const rim=band(0,R,0,n),eye=band(0,hole,0,n),side=band(0,R,-T,n),back=band(0,hole,-T,n);
  join(k,rim,side,bed);join(k,rim,eye,shell);join(k,eye,back,hollow);join(k,side,back,bed);
  if(d)for(let j=0;j<9;j++){
   const a=full*j/9;
   k.face([point(a+.38,hole,.002),point(a+.03,r,.002),point(a+.065,r,.002),point(a+.506,hole,.002)],recess);
  }
  return;
 }
 const sectors=9,turn=full/sectors,b=.091*R;
 const high=q=>b*cos(turn)+sqrt(q*q-b*b)*sin(turn);
 const limit=high(r),step=(limit-b)/3;
 // A cross section in the cutting direction. Each land has fine scoring
 // between a steep wall, the bottom of a furrow and the shallow ramp out.
 const stations=[];
 for(let j=0;j<3;j++){
  for(const [s,z] of [[0,0],[.038,-.023],[.099,-.022],[.228,0],[.276,.0003],[.376,0],[.48,.0007],[.584,0],[.688,.0003],[.792,0],[.896,.0004]]){
   stations.push({u:b+(j+s)*step,z:z*R});
  }
 }
 stations.push({u:limit,z:0});
 const split=high(lip);
 const index=stations.findIndex(v=>v.u>split),pre=stations[index-1],post=stations[index];
 stations.splice(index,0,{u:split,z:pre.z+(post.z-pre.z)*(split-pre.u)/(post.u-pre.u)});
 for(let j=0;j<sectors;j++){
  const a=turn*j+key,ca=cos(a),sa=sin(a);
  const pt=(x,y,z)=>P(x*ca-y*sa,x*sa+y*ca,z);
  const columns=stations.map(({u,z})=>{
   const lo=u<=split?sqrt(max(0,lip*lip-u*u)):(u*cos(turn)-b)/sin(turn);
   const hi=sqrt(max(0,r*r-u*u));
   const h=(t,dz=0)=>pt(lo+(hi-lo)*t,u,z+dz);
   return {lo,hi,h,u,z,a:atan2(u,hi)+a,t:atan2(u,lo)+a};
  });
  for(let i=1;i<columns.length;i++){
   const A=columns[i-1],B=columns[i],tip=i===columns.length-1;
   const face=B.z<-.01||A.z<-.01?(A.z>B.z?hollow:recess):lands[j%4];
   k.face(tip?[A.h(0),A.h(1),B.h(0)]:[A.h(0),A.h(1),B.h(1),B.h(0)],face);
   const ring=(p,size,z)=>point(p.a,size,z);
   const rough=p=>R*(.99+.01*sin(p.a*13)+.006*sin(p.a*41));
   const side=p=>ring(p,rough(p),-.028);
   k.face([A.h(1),B.h(1),side(B),side(A)],i%4===1?edge:shell);
   const outer=p=>ring(p,rough(p)*1.008,-T+.023);
   k.face([side(A),side(B),outer(B),outer(A)],pick(lands,j*19+i));
   k.face([outer(A),outer(B),ring(B,r,-T),ring(A,r,-T)],bed);
   if(B.u<=split){
    const inner=p=>point(p.t,hole,-.021);
    k.face([A.h(0),B.h(0),inner(B),inner(A)],bed);
    k.face([inner(A),inner(B),point(B.t,hole,-T),point(A.t,hole,-T)],recess);
   }else{
    const seam=[];
    if(abs(A.z)>.00001)seam.push(A.h(0,-A.z));
    seam.push(A.h(0),B.h(0));
    if(abs(B.z)>.00001)seam.push(B.h(0,-B.z));
    if(seam.length>2)k.face(seam,recess);
   }
   // Shallow fine cuts and interrupted pick marks on the raised lands.
   if(face!==recess&&face!==hollow&&!tip){
    for(let l=0;l<3;l++){
     const t=.021+.071*seed(i+l+j),e=.884+.094*seed(i+l-j);
     const offset=.0009+.0004*l;
     const p=(r,w)=>mix(A.h(r,offset),B.h(r,offset),w);
     const u=.16+.297*l;
     k.face([p(t,u),p(e,u-.008),p(e,u+.052),p(t,u+.082)],l===1?bed:shell);
    }
    for(let l=0;l<2;l++){
     const t=.14+.784*seed(i+j*17+l*6);
     k.face([A.h(t,.0013),A.h(t+.027,.0013),mix(A.h(t,.0013),B.h(t,.0013),.54)],l?shell:edge);
    }
   }
  }
 }
 join(k,band(key,r,-T,n),band(key,hole,-T,n),bed);
}
// Weathering, chipped corners and a row of narrow slots beside the split.
// The rear face remains in the hill, without a hollow underside.
function quarry(k){
 const d=k.detail;
 k.block(0,0,2.487,1.257);
 const h=1.026,corner=[[-1.13,-.56],[-.91,-.657],[.85,-.654],[1.22,-.412],[1.28,.16],[.94,.601],[-.66,.667],[-1.204,.403]];
 const ring=(s,z,warp)=>corner.map(([x,y],j)=>[x*s+warp*sin(j*7),y*s+warp*cos(j*8),z+.114*x+.038*y+warp*seed(j-9)]);
 const foot=ring(1,-.33,.069),top=ring(.886,h,0);
 if(!d){join(k,foot,top,bed);k.face(top,shell);return}
 const shell0=[foot,ring(1.027,.341,.028),ring(.957,.367,.047),ring(.966,.646,.054),ring(.932,.729,.023),ring(.953,.956,.034),top];
 for(let j=1;j<shell0.length;j++){
  const low=shell0[j-1],high=shell0[j];
  for(let i=0;i<corner.length;i++){
   const e=(i+1)%corner.length;
   if(d===1||j%2===0||i%2===0){
    k.face([low[i],low[e],high[e],high[i]],pick(salts,i*.328+j));
    continue;
   }
   // Cut back the face in short flutes. Their ridges die into the beds
   // above and below without crossing the horizontal parting lines.
   const count=i===1?41:26;
   const ab=high[e][0]-high[i][0],ac=high[e][1]-high[i][1],len=hypot(ab,ac);
   const patch=(a,u,w)=>{
    const p=mix(mix(low[i],low[e],a),mix(high[i],high[e],a),u);
    return [p[0]+w*ac/len,p[1]-w*ab/len,p[2]];
   };
   let last;
   for(let m=0;m<=count;m++){
    const a=m/count,v=seed(m+j*91+i*67),q=seed(m*2+j*4+i);
    const off=m===0||m===count?0:(.004+.024*v)*(m%3?-.41:1);
    const lane=[patch(a,0,0),patch(a,.093+.091*q,off*.53),patch(a,.678+.14*q,off),patch(a,1,0)];
    if(m)for(let t=1;t<4;t++){
     const mat=t===2?pick(salts,.004*m+.019*v+j*7):t===3&&m%5===1?bed:salts[(j+i)%salts.length];
     k.face([last[t-1],lane[t-1],lane[t],last[t]],mat);
    }
    last=lane;
   }
  }
 }
 const z=(x,y)=>h+.114*x+.038*y;
 const flat=(x,y)=>[x,y,z(x,y)];
 const first=-.846,last=.846,front=-.391,back=-.144;
 const slab=[flat(first,front),flat(-.68,front),flat(.718,front),flat(last,front),flat(last,back),flat(.723,back),flat(-.688,back),flat(first,back)];
 join(k,top,slab,bed);
 for(let j=0;j<9;j++){
  const x=-.752+.188*j,y=-.274+.021*sin(j*3),u=z(x,y);
  const notch=(w,l,t)=>[x+w,y+l,z(x+w,y+l)+t];
  const square=[flat(x-.094,front),flat(x+.094,front),flat(x+.094,back),flat(x-.094,back)];
  const hole=[notch(-.035,-.072,0),notch(.04,-.061,0),notch(.042,.061,0),notch(-.043,.064,0)];
  const bevel=hole.map(([a,b,c])=>[x+.766*(a-x),y+.865*(b-y),c-.019]);
  const bottom=hole.map(([a,b,c])=>[x+.52*(a-x),y+.467*(b-y),c-.116]);
  join(k,square,hole,bed);join(k,hole,bevel,shell);join(k,bevel,bottom,recess);k.face(bottom,hollow);
  if(j<3||j===4){
   const dx=-.014+.03*seed(j),height=.093+.067*seed(j+7);
   const metal=j===4||j===1;
   const wedge=(t,s)=>[[1,1],[-1,1],[-1,-1],[1,-1]].map(([a,b])=>[x+t*dx+.028*s*a,y+.017*t+.054*s*b,u+t*height]);
   const crest=wedge(1,1.09);
   join(k,wedge(-.616,.545),crest,metal?char:rind[1]);
   join(k,crest,wedge(1.068,.886),metal?['iron','#797875']:pale);
   k.face(wedge(1.068,.886),metal?['iron','#aaa08b']:split);
   if(d===2)for(const side of sides)k.beam([x+.027*side,y,u-.048],[x+.041*side,y,u+.049],.011,.084,metal?bronze:char);
  }
  if(!d||j===8)continue;
  const end=[x+.188,-.274+.021*sin((j+1)*3),z(x+.188,-.274+.021*sin((j+1)*3))+.001];
  k.face([[x,y,u+.001],notch(.102,.012,.001),end,notch(.092,-.009,.001)],recess);
 }
 if(d!==2)return;
 for(let j=0;j<110;j++){
  const x=.79*sin(j*39.37),y=.126+.251*cos(j*31.1),w=.022+.046*seed(j);
  k.face([[x,y,z(x,y)+.0018],[x+w,y+.008,z(x+w,y+.008)+.0018],[x+w*.391,y+.029,z(x+w*.391,y+.029)+.0018]],pick([bed,salts[2],shell],j));
 }
}
function upright(k){
 const r=.882,t=.293;
 k.block(0,0,1.771,.612);
 const P=(x,y,z)=>[x,.17365*y-.9848*(z+t*.5),.896+.9848*y+.17365*(z+t*.5)];
 mill(k,r,t,P,1.176);
 for(const s of sides){
  const x=.463*s;
  k.block(x,.501,.168,.864);
  const foot=k.g(x,.894)-.068;
  k.beam([x,.894,foot],[x,.17,1.248],.128,.134,rind[2]);
  if(k.detail){
   k.beam([x,-.023,.108],[x,.826,foot+.119],.121,.137,rind[3]);
   k.rod([x-.092,.798,foot+.167],[x+.092,.798,foot+.167],.029,bronze,8);
  }
  k.block(x,-.174,.306,.521,.056*s);
  const y=-.174,z=k.g(x,y);
  k.box(x,y,z-.068,.303,.459,.245,split,s*.056);
  k.beam([x,y-.19,z+.194],[x,y+.032,z+.139],.26,.074,rind[1]);
 }
}

// Two bent runners on short round rollers. The leading roller is waiting
// on the grass beyond the nose. The lashings cross through the centre eye.
function drag(k){
 const d=k.detail;
 const y0=.168,T=.282,R=.656;
 k.block(0,0,1.392,2.227);
 const runners=[[-1.343,.531],[-1.142,.398],[-.982,.209],[-.082,.196],[.911,.203],[1.023,.305]];
 for(const s of sides){
  const x=s*.506;
  k.block(x,-1.163,.163,.47);
  k.block(.316*s,-1.355,.735,.086,.446*s);
  for(let i=1;i<runners.length;i++){
   const [a,b]=runners[i-1],[c,e]=runners[i];
   k.beam([x,a,b],[x,c,e],.155,.167,rind[s+1]);
   if(d===2)k.beam([x,a,b-.086],[x,c,e-.086],.13,.014,char);
  }
  for(const y of [-.674,.729]){
   const h=k.g(x,y);
   k.box(x,y,h-.063,.153,.247,.191-h,rind[1]);
  }
 }
 for(const [j,y] of [-.729,-.38,-.026,.347,.702].entries()){
  k.box(0,y,.269,1.423,.188,.085,j%2?split:rind[3]);
  if(d===2){
   for(const s of sides)k.post(s*.607,y,.347,.013,.021,char,8);
  }
 }
 for(const y of [-.81,.874]){
  const p=x=>[x,y,(k.g(x,y)+.119)*.5,.096];
  wood(k,[p(-.896),p(0),p(.896)],[4,7,13][d],34+y,{start:6,end:6});
  k.block(0,y,1.802,.196);
 }
 const P=(x,y,z)=>[x,y+y0-.138,z+.354+T];
 mill(k,R,T,P,.478);
 if(!d)return;
 for(const s of sides){
  for(const sign of sides){
   const path=[[.063*s,.055*sign,.389],[.077*s,.084*sign,.625],[.114*s,.118*sign,.659],[.447*s,.441*sign,.658],[.524*s,.479*sign,.609],[.632*s,.63*sign,.357],[.626*s,.84*sign,.326],[.57*s,.842*sign,.257],[.49*s,.736*sign,.235]];
   if(d===2){
    for(let j=-1;j<2;j++)cord(k,path.map(([x,y,z])=>[x+.022*j,y-.013*j*sign*s,z]),.014,j?hemp:twine,6);
   }else cord(k,path,.026,hemp,4);
  }
  k.rod([.414*s,-1.206,.431],[.617*s,-1.206,.431],.031,bronze,7);
 }
 if(d!==2)return;
 // A loose loop is still hooked to the rail, with its far end on the turf.
 for(const s of sides){
  const path=[[.601*s,-1.215,.444],[.627*s,-1.282,.386],[.516*s,-1.374,.273],[.279*s,-1.482,.151],[0,-1.531,k.g(0,-1.531)+.053]];
  cord(k,path,.028,hemp,7);
 }
 const z=k.g(0,-1.531);
 knot(k,0,-1.531,z+.061,.71,madder);
 const coil=Array.from({length:103},(_,j)=>{
  const a=full*j/23,r=.263-j*.0017,x=.19+r*sin(a),y=-1.823+r*cos(a);
  return [x,y,k.g(x,y)+.024];
 });
 cord(k,[[0,-1.531,z+.039],...coil],.018,hemp,7);
 mark(k,(x,h)=>[x,-.825,.313+h],.066,pale);
}
// The mason's dividers still hold the radius of the little stone on
// the sledge. Chasing the arc reveals where the next eye was laid out.
function gauge(k){
 const on=(x,y,h=0)=>[x,y,1.026+.114*x+.038*y+.003+h];
 const x=-.526,y=.097,r=.656,alpha=.219;
 const track=Array.from({length:35},(_,i)=>{
  const a=-.212+.646*i/34;
  return on(x+r*cos(a),y+r*sin(a));
 });
 cord(k,track,.004,crease,4);
 const nail=on(x,y,.012),tip=on(x+r*cos(alpha),y+r*sin(alpha),.014);
 k.rod(on(x,y,-.012),on(x,y,.108),.012,char,7);
 k.rod([tip[0],tip[1],tip[2]-.018],[tip[0],tip[1],tip[2]+.089],.012,bronze,7);
 const elbow=on(-.272,.327,.061);
 for(const point of [nail,tip]){
  k.beam(point,elbow,.037,.021,split);
  k.beam(mix(point,elbow,.014),mix(point,elbow,.201),.039,.024,char);
 }
 const pin=k.frame(...elbow);
 pin.post(0,0,-.029,.059,.044,bronze,12);
 pin.post(0,0,.03,.008,.018,char,8);
 for(let i=0;i<22;i++){
  const a=-.18+.023*i,w=i%4?.02:.043;
  k.beam(on(x+(r-w)*cos(a),y+(r-w)*sin(a)),on(x+r*cos(a),y+r*sin(a)),.003,.003,crease);
 }
}
export function stone(k){
 const a=seat(k,-1.642,.426,-.197);
 upright(a);
 const q=seat(k,-3.688,1.227,-.232);
 quarry(q);
 const f=seat(k,1.659,.131,.351,1.113,1.693);
 drag(f);
 const roll=k.frame(1.324,-2.275,0,.129),p=x=>[x,0,roll.g(x,0)+.068,.095];
 roll.block(0,0,1.758,.177);
 wood(roll,[p(-.887),p(0),p(.873)],[4,7,13][k.detail],23,{start:7,end:7,furrows:11});
 for(const [x,y,r,h,s] of [[-4.932,.602,.49,.537,14],[-4.617,.262,.43,.316,4],[-4.318,.034,.277,.21,7],[-3.5,1.922,.41,.37,1],[-3.087,2.019,.267,.177,3]]){
  k.circle(x,y,r*.844);
  if(k.detail)gravel(k,x,y,r,h,pick(salts,s),s);
 }
 if(k.detail!==2)return;
 gauge(q);
 for(let j=0;j<166;j++){
  const a=full*seed(j+.23),r=.84+1.32*seed(j+16);
  const x=-2.671+r*cos(a),y=.881+.84*r*sin(a);
  gravel(k,x,y,.027+.074*seed(j+9),.012+.025*seed(33+j),pick(lands,j),j);
 }
}
