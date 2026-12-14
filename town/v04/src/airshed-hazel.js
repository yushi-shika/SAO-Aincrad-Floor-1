// The path out of the orchards ends at a coppiced hazel bow. The long
// strands run straight down to a half-round gutter so beads can drain.
import {m,lathe,line,hoop,sides,tau,lod,grade,strip,noise,worn,bind,grit} from './airshed-kit.js';
import {hazelBed as bed,gutterY,gutterStart,gutterSplit,gutterEnd,gutterOuter,gutterInner,gutterLipX,buildDewRunnel} from './fog-dew.js';
const {sin,cos,PI}=Math;
const bark=['cedar','#63503e'],sap=['wood','#c69c63'],thread=['rope','#d9c698'];
const water=['water','#254f50'],reed=['rope','#806040'];
const wetHeart=['oak','#412518'],dampHeart=['oak','#543121'];
const wetSap=['wood','#6c492a'],dampSap=['wood','#966e43'];
const arch=x=>1.579+.576*(1-x*x)+.061*x-.036*sin(x*3.48);
const stick=(x,d=0)=>[x,.052+.029*sin(3.6*x),arch(x)+d];
function warp(k){
 const n=lod(k,10,18,34);
 for(let i=0;i<n;i++){
  const x=-.844+1.676*i/(n-1)+.008*sin(i*3.783);
  const A=stick(x),z=bed(x)+.039,L=A[2]-z;
  const at=t=>[x+.009*sin(t*PI)*sin(6*t+i),A[1]*(1-t)-.131*t-.041*sin(t*PI)*(.71+.28*cos(i)),A[2]-L*t];
  const mat=i%4===3?m.cord:i%6===1?reed:thread;
  if(k.detail!==2){
   const p=at(1),r=k.detail?.009:.013;
   strip(k,[x-r,A[1],A[2]],[x+r,A[1],A[2]],[x+r,p[1],z],[x-r,p[1],z],mat);
   continue;
  }
  // One line has snapped just above its knot. Both ends stay tied.
  if(i===7){
   line(k,[A,at(.24),at(.43),[x+.025,-.121,z+L*.409],[x+.062,-.14,z+L*.369]],.0054,mat,4);
   line(k,[at(1),[x-.043,-.168,z+.053],[x-.054,-.186,z+.031]],.006,reed,4);
  }else{
   line(k,Array.from({length:7},(_,j)=>at(j/6)),.0046,mat,5);
  }
  const dye=i===7||i===8?m.red:i%5===0?m.cord:reed;
  hoop(k,x,A[1],A[2],.054,.049,.0072,dye,'x',9);
  k.ellipsoid(x,-.131,z,.011,.011,.018,dye,5,3);
  if(i===8){
   const p=at(.811);
   k.post(p[0],p[1],p[2]-.024,.04,.012,m.red,6);
   k.face([p,[p[0]+.064,p[1]-.034,p[2]-.055],[p[0]+.057,p[1]-.041,p[2]-.079],[p[0],p[1],p[2]-.021]],m.red);
  }
 }
}
function branch(k){
 const n=lod(k,7,14,32);
 const bow=Array.from({length:n+1},(_,i)=>stick(-1.072+2.122*i/n));
 if(!k.detail){for(let i=1;i<=n;i++)k.rod(bow[i-1],bow[i],.052,bark,4);return}
 line(k,bow,.044,bark,k.detail===2?9:6);
 if(k.detail===2){
  line(k,bow.map(([x,y,z])=>[x,y-.003,z+.068]),.019,sap,6);
  for(const x of [-.782,-.524,-.153,.181,.527,.764]){
   const [u,v,w]=stick(x);
   for(const t of [-.011,.011])hoop(k,u+t,v,w+.02,.057,.079,.009,m.hemp,'x',10);
  }
 }
 // Fresh shoots above the cut, opening away from the fibres.
 if(k.detail===2)for(const s of sides){
  const p=[s*.993,.025,1.452+.057*s],L=s>0?.813:.546;
  const sprout=t=>[p[0]+s*L*(.108*t+.553*t*t),.041-.138*t+.06*sin(5*t),p[2]+L*(t+.29*sin(2.54*t))];
  const q=Array.from({length:8},(_,j)=>sprout(j/7));
  line(k,q,.012,bark,5);
  for(let j=0;j<9;j++){
   const a=2.42*j+.94*s,t=.288+.083*j,[x,y,z]=sprout(t);
   const h=.157-.046*t,l=.61+.43*noise(j+s*31);
   const at=(b,d,v)=>[x+l*h*(b*cos(a)-d*sin(a)),y+l*h*(b*sin(a)+d*cos(a)),z+h*v];
   const root=at(.133,0,.139),tip=at(1.14,0,.24+.18*cos(j)),centre=at(.53,0,.383);
   k.rod([x,y,z],root,.004,m.lichen,4);
   for(const v of sides){
    const E=at(.376,v*.27,.314),F=at(.701,v*.319,.275);
    const col=v===1?['leaves','#6d863c']:['leaves','#56703f'];
    k.face([root,E,centre],col);k.face([E,F,tip,centre],col);
   }
  }
 }
}
function forks(k){
 k.block(-.005,.022,2.125,.338);
 for(const s of sides){
  const x=.986*s,z=arch(x),a=[x+s*.063,.013,k.g(x+s*.063,.013)-.166],b=stick(x);
  k.rod(a,b,.081,bark,lod(k,5,8,11),.057);
  const v=[x*.991,.417,k.g(x*.991,.417)-.083];
  k.rod(v,[x,.027,.886],.058,bark,lod(k,4,7,8),.041);
  k.block(x+.021*s,.186,.286,.597);
  if(!k.detail)continue;
  k.rod([x,.028,z-.302],[x+.111*s,.041,z+.064],.046,bark,7,.029);
  k.rod([x+.111*s,.041,z+.064],[x+.116*s,.041,z+.079],.029,sap,7,.023);
  k.rod([x,.013,bed(x)-.037],[x,-.187,bed(x)-.046],.041,sap,7);
  bind(k,x+.018*s,.04,z-.148,.069,.082,4,m.hemp);
  bind(k,x+.034*s,.017,bed(x)-.137,.079,.077,4,m.barkCord);
  if(k.detail===2){
   for(const j of [-1,1]){
    line(k,[[x+.055*j,-.027,z-.159],[x-.066*j,-.026,z+.028],[x-.049*j,.051,z+.062],[x+.053*j,.115,z-.078],[x+.055*j,-.027,z-.159]],.012,m.cord,5);
    const u=x*.953,v=.148*j;
    worn(k,u,v,.196,.134,j*.77,37+3*s+j,m.grey,.051);
   }
  }
 }
 branch(k);
}
function gutter(k){
 const n=lod(k,4,8,18),a=gutterStart,s=gutterSplit,b=gutterEnd;
 // Concave, open spout. The split lower end is bound back together
 // with two bands of annealed copper, and bevelled underneath so dew
 // detaches cleanly from the wet wooden nose into the jar.
 function trough(D,W,col,inside){
  const pt=(x,i,d)=>[x,gutterY+d*cos(i*PI/n),bed(x)+.094-d*sin(i*PI/n)];
  const lip=(i,d,outer)=>pt(k.detail?gutterLipX(i*PI/n,outer):b,i,d);
  for(let i=0;i<n;i++){
   const mid=sin(PI*(i+.5)/n);
   const innerCol=k.detail===2?(mid>.88?wetHeart:mid>.72?dampHeart:inside):mid>.88?wetHeart:inside;
   const lipCol=k.detail===2?(mid>.88?wetSap:mid>.72?dampSap:sap):mid>.88?wetSap:sap;
   k.face([pt(a,i,D),pt(s,i,D),pt(s,i+1,D),pt(a,i+1,D)],col);
   k.face([pt(s,i,D),lip(i,D,true),lip(i+1,D,true),pt(s,i+1,D)],col);
   if(!k.detail)continue;
   k.face([pt(a,i,W),pt(s,i,W),pt(s,i+1,W),pt(a,i+1,W)],innerCol);
   k.face([pt(s,i,W),lip(i,W,false),lip(i+1,W,false),pt(s,i+1,W)],innerCol);
   k.face([pt(a,i,W),pt(a,i+1,W),pt(a,i+1,D),pt(a,i,D)],sap);
   k.face([lip(i,W,false),lip(i+1,W,false),lip(i+1,D,true),lip(i,D,true)],lipCol);
  }
  if(k.detail)for(const i of [0,n]){
   k.face([pt(a,i,D),pt(s,i,D),pt(s,i,W),pt(a,i,W)],sap);
   k.face([pt(s,i,D),lip(i,D,true),lip(i,W,false),pt(s,i,W)],sap);
  }
 }
 trough(gutterOuter,gutterInner,bark,m.heart);
 // Slender concave dew film and darkened oak moisture margin across all LODs.
 buildDewRunnel(k);
 if(!k.detail)return;
 k.rod([-.929,-.131,bed(-.929)+.038],[.939,-.131,bed(.939)+.038],.012,m.hammer,7);
 for(const x of [-.925,.94]){
  k.rod([x,-.141,bed(x)+.038],[x,.02,bed(x)+.101],.013,m.iron,6);
 }
 if(k.detail!==2)return;
 for(const x of [-1.009,.984,1.143,1.199]){
  const bend=Array.from({length:n+1},(_,j)=>[x,-.138+.112*cos(PI*j/n),bed(x)+.094-.112*sin(PI*j/n)]);
  line(k,bend,.012,m.hammer,5);
 }
}
function receiver(k){
 const x=1.374,y=-.138,[lo,hi]=grade(k,x,y,.525,.517),base=hi+.034;
 k.course?.('hazel',base+.26);
 k.circle(x,y,.293);
 const f=k.frame(x,y,base,.261);
 f.post(0,0,lo-base-.08,base-lo+.08,.277,m.darkStone,7,.252);
 if(!k.detail){
  lathe(f,0,0,0,[[0,0],[0,.148,m.kiln],[.201,.238,m.tile],[.443,.179,m.glaze],
   [.437,.143,m.chalk],[.26,.177,m.kiln],[.26,0,water]],7);
  return;
 }
 lathe(f,0,0,0,[[0,0],[0,.148,m.kiln],[.032,.16,m.kiln],[.111,.226,m.tile],
  [.201,.238,m.tile],[.222,.235,m.heart],[.252,.225,m.buff],[.281,.209,m.tile],
  [.338,.156,m.tile],[.366,.149,m.glaze],[.411,.166,m.glaze],[.415,.178,m.chalk],
  [.443,.179,m.glaze],[.451,.159,m.bone],[.437,.143,m.chalk],[.356,.129,m.heart],
  [.26,.177,m.kiln],[.26,0,water]],k.detail===2?24:10);
 if(k.detail!==2)return;
 for(const s of sides){
  line(f,[[.159,.397],[.228,.412],[.272,.392],[.287,.354],[.286,.318],[.263,.274],[.214,.24]].map(([u,v])=>[u*s,0,v]),.023,m.tile,7);
 }
 for(let j=0;j<18;j++){
  const a=tau*j/18;
  const p=(t,r,z)=>[r*sin(a+t),r*cos(a+t),z];
  f.face([p(-.089,.233,.234),p(.089,.233,.234),p(.002,.23,.251)],m.enamel);
 }
 // A damp leaf on the surface; ripples are driven dynamically by dewCourses.
 f.face([[.006,-.081,.261],[.048,-.126,.261],[.117,-.078,.261],[.058,-.074,.265]],m.lichen);
 f.rod([-.027,-.095,.26],[.067,-.092,.268],.0025,m.hemp,4);
 grit(f,.032,-.079,.417,.34,66);
}
export function fogBow(k){
 // Leave the clear continuation of the trail on the left, even where
 // the worn earth at its end gives way to long grass.
 const f=k.frame(1.727,.574,k.g(1.727,.574),-.098);
 forks(f);warp(f);gutter(f);receiver(f);
}
