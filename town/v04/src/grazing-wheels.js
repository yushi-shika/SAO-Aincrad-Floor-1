// Wagon wheels, the loading rack and a wheelwright's interrupted job.
// A wheel may also lie across a bench or lean in its setting jig.
import {sides,tau,ring,join,cord,random,seat,tuft,peg,lash,
        willow,cut,bark,hemp,smith,tin,hide} from './grazing-work.js';
import {mow} from './grazing-forage.js';
const {PI,sin,cos,max,abs,round,hypot}=Math;
const vermilion=['wood','#923d28'],oldRed=['wood','#763221'],ash=['wood','#c19a6c'],hub=['wood','#805030'];
const tread=['iron','#47413a'],spoke=['wood','#976039'];
// Include the width of the tyre and transverse grade. This matters on
// the unloading side of the wagon when its two wheels cross a contour.
function axleHeight(k,x,y,r,lean=0){
 let height=-Infinity;
 for(let i=-6;i<=6;i++)for(const s of sides){
  const a=PI*i/48,u=r*sin(a),v=-r*cos(a),l=.067*s;
  const base=k.g(x+u,y-v*sin(lean)-l*cos(lean));
  height=max(height,base-v*cos(lean)+l*sin(lean));
 }
 return height-.008;
}
function wheel(k,x,y,z,r,side=-1,tilt=0,count=12,fresh=false,bare=false){
 const d=k.detail,C=cos(tilt),S=sin(tilt),step=tau/count;
 // The section is dished, so a spoke runs inward from felloe to nave.
 const P=(u,v,w)=>[x+u,y-v*S+side*w*C,z+v*C+side*w*S];
 const A=(a,l,w)=>P(l*cos(a),l*sin(a),w);
 const n=d===2?count*4:d?count*2:count;
 const rim=(l,w)=>ring(n,a=>A(a,l,w));
 const oak=fresh?ash:spoke,band=fresh?cut:oldRed;
 const thick=.092*r+.025,w=r*.052+.022;
 if(!d){
  join(k,rim(r,0),rim(r-thick,0),band);
  for(let i=0;i<count;i+=2){
   const a=i*step;
   k.face([A(a-.15,.042,0),A(a-.055,r-thick*.63,0),A(a+.055,r-thick*.63,0),A(a+.15,.042,0)],oak);
  }
  k.face(ring(6,a=>A(a,.108,0)),bark);
  return;
 }
 const outer=r-(bare?0:.019);
 join(k,rim(outer,-w),rim(outer,w),bare?cut:tread);
 join(k,rim(r-thick,-w*.864),rim(r-thick,w*.864),bark);
 for(const s of sides)join(k,rim(outer,s*w),rim(r-thick,s*w*.864),i=>fresh?(i%8<4?cut:ash):(i%8<4?oldRed:vermilion));
 if(!bare){
  join(k,rim(r,-w-.006),rim(r,w+.006),tread);
  for(const s of sides)join(k,rim(r,s*(w+.006)),rim(outer,s*w),smith);
 }
 const end=.135+.021*r;
 for(let j=0;j<count;j++){
  const a=step*j;
  if(d===2){
   const rows=[[.076,-.04,.035,.036],[.157,-.034,.033,.034],[.221,-.029,.024,.028],[r-thick-.056,-.005,.021,.023],[r-thick+.023,0,.025,.029]];
   let last;
   for(const [l,p,b,h] of rows){
    const pts=ring(7,t=>P(l*cos(a)-b*sin(a)*cos(t),l*sin(a)+b*cos(a)*cos(t),p+h*sin(t)));
    if(last)join(k,last,pts,fresh?ash:j%3?oak:hub);
    last=pts;
   }
   if(!(j%2)){
    const t=a+.5*step;
    k.beam(A(t,r-thick,w*.876+.002),A(t,outer,w+.002),.007,.006,bark);
    if(!bare)for(const s of sides){
     const a0=t+.063*s;
     k.rod(A(a0,r-thick*.52,w*.874),A(a0,r-thick*.52,w+.009),.011,smith,6,.009);
    }
   }
  }else k.beam(A(a,.059,-.036),A(a,r-thick*.853,0),.049,.055,oak);
 }
 const N=d===2?18:8;
 const profile=d===2?[[-end,.081],[-end+.013,.102],[-.078,.113],[-.066,.128],[.033,.127],[.056,.109],[.088,.108],[end-.034,.089],[end,.083]]:
  [[-end,.086],[-.077,.121],[.062,.12],[end,.082]];
 let prev;
 for(const [h,t] of profile){
  const row=ring(N,a=>A(a,t,h));
  if(prev)join(k,prev,row,abs(h)>.097&&!fresh?smith:fresh?ash:hub);
  else if(!fresh)k.face(row,bark);
  else join(k,row,ring(N,a=>A(a,.041,h)),ash);
  prev=row;
 }
 if(fresh){
  const lip=ring(N,a=>A(a,.044,end));
  const hole=ring(N,a=>A(a,.039,end-.009));
  join(k,prev,lip,cut);join(k,lip,hole,ash);
  join(k,hole,ring(N,a=>A(a,.041,-end)),bark);
 }else{
  k.face(prev,hub);
  k.rod(P(0,0,end-.014),P(0,0,end+.041),.052,smith,N,.047);
 }
 if(d===2){
  for(const v of [-.11,.074]){
   const lip=s=>ring(N,a=>A(a,.114,v+.013*s));
   join(k,lip(-1),lip(1),smith);
   for(const s of sides)join(k,lip(s),ring(N,a=>A(a,.095,v+.013*s)),smith);
  }
  if(!fresh){
   k.rod(P(.009,-.087,end+.019),P(-.009,.084,end+.019),.01,tin,6);
   k.rod(P(-.011,.068,end+.019),P(-.012,.091,end+.019),.016,tin,6);
  }
 }
}
function chock(k,x,y,s){
 const f=k.frame(x,y),w=.117;
 f.block(0,0,.294,.248);
 const lo=[[-.154,-w],[-.154,w],[.154,w],[.154,-w]].map(([u,v])=>[u,v,f.g(u,v)-.028]);
 const hi=lo.map(([u,v,z])=>[u,v,z+.127-.476*u*s]);
 join(f,lo,hi,bark);f.face(hi,cut);
}
function pair(k,x,r){
 const reach=.949;
 const Z=s=>axleHeight(k,x,s*reach,r);
 const low=Z(-1),high=Z(1);
 for(const s of sides){
  const y=s*reach;
  wheel(k,x,y,s===1?high:low,r,s,0,r>.6?12:10);
  k.block(x,y,r*2,.186);
  k.circle(x,y+s*.11,.105);
 }
 k.beam([x,-reach,low],[x,reach,high],.119,.127,bark);
 return s=>(low+high)*.5+s*(high-low)*.5/reach;
}
function shaft(k,start,end){
 const [x,y,z]=start,[u,v,h]=end;
 const angle=Math.atan2(y-v,u-x),len=hypot(x-u,y-v);
 k.block((x+u)/2,(y+v)/2,len+.041,.123,angle);
 k.rod(start,end,.073,'wood',k.detail===2?9:4,.047);
 if(k.detail){
  for(const t of [.078,.542,.934]){
   const p=a=>[x+a*(u-x),y+a*(v-y),z+a*(h-z)];
   k.rod(p(t-.017),p(t+.017),.078-.022*t,t>.7?hide:smith,7);
  }
 }
}

// Bolsters at each axle take up the difference between the two live
// wheel heights and the rigid wooden deck. The two shafts can be walked
// between, including from the fork toward the axle.
export function haywagon(k){
 const f=k.frame(-.921,.515,0,.203),d=f.detail;
 const rear=pair(f,-1.104,.687),front=pair(f,1.123,.531);
 const deck=max(front(.721)+.421,front(-.721)+.421,rear(.721)+.307,rear(-.721)+.307);
 f.block(0,0,3.628,1.594);
 for(const s of sides){
  const y=s*.537;
  for(const [x,z] of [[-1.104,rear(y)],[1.123,front(y)]]){
   f.box(x,y,z,.316,.161,deck-z-.109,bark);
   if(d){
    f.box(x,y,z+.054,.354,.179,.052,smith);
    for(const j of sides)peg(f,x+.093*j,y+s*.091,z+.08,.018,s,tin);
   }
  }
  f.beam([-1.816,y,deck-.11],[1.919,y,deck-.11],.142,.161,'oak');
  const u=4.733,v=.641*s;
  shaft(f,[1.284,y,deck-.216],[u,v,f.g(u,v)+.031]);
  if(d===2)tuft(f,u-.139,v+s*.111,.189,453+s);
 }
 if(d)for(let j=-4;j<=4;j++)f.box(0,j*.161,deck-.052,3.647,.157,.076,['wood',j%3?'#a8784e':'#8d5e3e']);
 else f.box(0,0,deck-.047,3.647,1.47,.081,'oak');
 for(const s of sides){
  f.block(0,s*.846,3.772,.248);
  const end=s*1.718;
  for(const t of sides){
   f.beam([end,.672*t,deck-.149],[end+.176*s,.921*t,deck+1.063],.088,.113,oldRed);
   if(d===2)f.box(end,t*.672,deck-.123,.118,.144,.093,smith);
  }
  for(let j=0;j<(d?4:2);j++){
   const z=j*(d?.282:.819)+.041,y=s*(.695+.207*z);
   f.beam([-1.936,y,deck+z],[1.936,y,deck+z],.081,.107,j===0?oldRed:vermilion);
   if(d)for(let i=-2;i<=2;i++)peg(f,i*.883,y+.036*s,deck+z,.018,s,smith);
   if(j===0||j===2)f.beam([end+s*z*.16,-.701-z*.21,deck+z],[end+s*z*.16,.701+z*.21,deck+z],.079,.092,'oak');
  }
  if(d){
   for(const x of [-.853,0,.853])f.beam([x,.649*s,deck-.089],[x,.924*s,deck+.993],.093,.097,oldRed);
   f.beam([-1.861,.921*s,deck+1.029],[1.861,.921*s,deck+1.029],.091,.089,willow);
   if(d===2)for(const x of [-1.856,1.856])lash(f,x,.918*s,deck+.989,.083,3,-1.714);
  }
 }
 // Three tied courses and a combed crown of loose, windblown forage.
 const load=f.frame(0,0,deck);
 const layers=[[.017,1.626,.641],[.523,1.758,.676],[1.041,1.75,.789],
  [1.301,1.932,.944,-.031],[1.471,1.901,.93,-.042],[1.814,1.793,.769,.113],
  [2.104,1.284,.443,.244],[2.206,.84,.267,.224],[2.243,.501,.114,.232]];
 mow(load,layers,8,'hay',88);
 if(d){
  load.rod([-1.573,.034,2.179],[1.713,.034,2.22],.056,bark,d===2?9:5,.046);
  for(const [x,a,h] of [[-1.396,-1.127,2.244],[.287,.269,2.271],[1.518,1.139,2.279]]){
   const sideHeight=abs(a)>.93?1.957:2.049;
   const width=a<-.9?.693:a>.97?.722:.809;
   const half=s=>[[x,s*.771,-.079],[x,s*.783,.066],[x,s*.839,.339],[x,s*.929,.817],
    [x,s*.984,1.025],[x,s*.978,1.337],[x,s*.946,1.463],[a+.021,s*width,1.757],
    [a,s*width*.75,sideHeight],[a,s*.226,h-.11],[a,s*.067,h-.016]];
   const p=[...half(-1),[a,.034,h],...half(1).reverse()];
   cord(load,p,.022,hemp,d===2?7:4);
   if(d===2){
    for(const s of sides){
     load.rod([x,s*.53,-.13],[x,s*.808,-.13],.031,smith,7);
     cord(load,ring(15,t=>[x+.055*cos(t),s*(.77+.012*cos(t)),-.132+.051*sin(t)]),.016,hemp,5,true);
     cord(load,[[x,s*.772,-.079],[x-.028,s*.783,-.111],[x-.049,s*.761,-.192],[x-.118,s*.781,-.256],[x-.104,s*.754,-.337]],.014,hemp,5);
    }
   }
  }
 }
 chock(f,-1.623,-.952,-1);
 chock(f,1.497,.947,1);
 if(d===2){
  const rand=random(13);
  for(let i=0;i<87;i++){
   const x=-1.997-rand()*.84,y=rand()*1.68-.931,a=rand()*tau;
   const p=(u,v)=>{const t=x+u*cos(a)+v*sin(a),b=y-u*sin(a)+v*cos(a);return [t,b,f.g(t,b)+.022*u+.0015]};
   f.face([p(-.153,.004),p(-.101,-.006),p(.093,-.006),p(.097,.004)],['rope',i%3?'#d7b468':'#ad894a']);
  }
 }
}

// Low trestles allow a new wheel to be laid face-up and trued before
// the tyre is fitted. The raised battens leave space under the nave.
function trestle(k){
 const h=.846;
 k.block(0,0,2.947,1.185);
 for(const s of sides){
  const x=s*1.112;
  for(const i of sides){
   const y=i*.507,g=k.g(x,y)-.066;
   k.beam([x,y,g],[x*.92,i*.321,h-.074],.126,.137,bark);
  }
  k.box(x*.944,0,h-.174,.179,1.112,.093,'wood');
  if(k.detail){
   k.box(x*.976,0,.253,.106,.916,.093,bark);
   for(const i of sides)peg(k,x*.976,i*.46,.296,.023,i);
  }
 }
 if(k.detail){
  for(let j=-2;j<=2;j++)k.box(0,j*.219,h-.091,2.94,.215,.091,j%2?willow:'wood');
  k.box(0,0,.282,2.534,.152,.099,bark);
  for(const s of sides){
   k.beam([.196*s,0,.332],[1.077*s,0,h-.167],.08,.082,'oak');
   k.box(s*.992,0,.363,.044,.212,.121,cut);
  }
 }else k.box(0,0,h-.094,2.944,1.079,.097,'wood');
 return h;
}
function chips(k,x,y,z,n,seed){
 if(k.detail<2)return;
 const rand=random(seed);
 for(let j=0;j<n;j++){
  const u=x+(rand()-.5)*.418,v=y+(rand()-.5)*.277,a=rand()*tau;
  const f=k.frame(u,v,z??k.g(u,v),a);
  const m=j%2?ash:cut,r=.011+.024*rand();
  let prev;
  for(let i=0;i<=11;i++){
   const t=i*.718,p=r*(.985-i*.044);
   const row=sides.map(s=>[p*sin(t),r*.97*s*.33+t*.005,r*.966-p*cos(t)]);
   if(prev)f.face([prev[0],prev[1],row[1],row[0]],m);
   prev=row;
  }
 }
}
function rounders(k,x,y,a){
 const f=seat(k,x,y,a,2.241,.898);
 f.block(0,0,2.543,.959);
 const h=.673;
 for(const s of sides){
  const u=s*.907;
  for(const j of sides)f.beam([u,.388*j,f.g(u,.388*j)-.05],[u,.279*j,h],.111,.109,bark);
  f.beam([u,-.488,h],[u,.488,h],.097,.114,'wood');
 }
 f.box(0,0,h+.044,2.486,.692,.119,'oak');
 if(!f.detail)return;
 for(let j=0;j<7;j++){
  const u=-.741+.063*sin(j*3),v=.079*j-.253,z=h+.188;
  f.rod([u-.169,v,z],[u+.415,v,z-.005],.028,j%2?willow:ash,8,.022);
  f.rod([u+.411,v,z],[u+.459,v,z],.016,cut,6);
 }
 for(let i=0;i<3;i++){
  const centre=.346+.287*i,top=h+.163;
  nave(f.frame(centre,.017,top),i);
 }
 chips(f,-.119,.086,h+.163,24,491);
}
export function cartwheel(k){
 const f=seat(k,-.106,-.105,.093,2.746,1.176),h=trestle(f);
 const u=-.279;
 f.circle(u,0,.718);
 for(const s of sides)f.box(u+s*.523,0,h,.115,1.019,.12,bark);
 wheel(f,u,0,h+(f.detail?.176:.12),.712,1,PI/2,12,true,true);
 if(f.detail){
  const top=h+.017;
  // A square-faced beech mallet and three wedges on the dry end.
  f.box(.941,.197,h,.347,.136,.144,ash,-.137);
  f.rod([.936,.207,h+.068],[1.024,-.419,top],.032,spoke,8,.023);
  f.rod([1.024,-.416,top],[1.027,-.439,top],.027,hide,9);
  for(let j=0;j<3;j++){
   const x=.583+.083*j;
   f.rod([x,-.246,h+.024],[x-.038,-.048,h+.024],.025,cut,5,.015);
  }
  chips(f,1.196,-.212,h,34,96);
  chips(f,-1.217,.083,h,19,17);
  plane(f.frame(-1.241,-.189,h,1.422));
 }
 const stand=seat(k,-2.58,.338,-.483,1.753,1.132),r=.751,t=-.253;
 stand.block(0,.024,1.618,.639);
 const z=axleHeight(stand,0,0,r,t);
 wheel(stand,0,0,z,r,-1,t,14);
 for(const s of sides){
  const x=s*.491;
  const g=stand.g(x,.271)-.076;
  stand.post(x,.271,g,z+.697-g,.067,bark,stand.detail===2?9:5);
  if(stand.detail===2)lash(stand,x,.267,z+.504,.084,2,1.173);
  chock(stand,s*.457,-.149,s);
 }
 stand.box(0,.251,z+.479,1.397,.136,.098,'wood');
 rounders(k,2.207,1.718,.774);
 const spare=seat(k,.02,2.951,-.173);
 spare.block(0,-.063,2.411,.507);
 for(const s of sides){
  const x=s*.55,g=spare.g(x,0)-.068;
  spare.post(x,0,g,1.741-g,.102,bark,8,.071);
  spare.rod([x,0,1.493],[x,-.339,1.493],.032,smith,6);
  if(spare.detail)spare.post(x,-.321,1.464,.109,.024,smith,7);
 }
 spare.beam([-.831,0,1.179],[.831,0,1.179],.116,.124,bark);
 const n=k.detail===2?42:k.detail?21:9;
 for(const [x,y,r] of [[-.55,-.14,.687],[.55,-.252,.649]]){
  const z=1.517-(r-.021);
  const hoop=(l,v)=>ring(n,t=>[x+l*cos(t),y+v,z+l*sin(t)]);
  join(spare,hoop(r,.041),hoop(r,-.041),tread);
  if(spare.detail){
   join(spare,hoop(r-.021,.041),hoop(r-.021,-.041),smith);
   for(const s of sides)join(spare,hoop(r,.041*s),hoop(r-.021,.041*s),tin);
  }
 }
 for(const [x,y] of [[-3.306,.551],[-2.977,-.117],[-.453,2.599],[1.179,2.308]])tuft(k,x,y,.314,round(x*849),true);
 chips(f,1.237,-.677,null,29,881);
}

// The dark mortises are recesses, with actual walls, a floor and an
// open central bore. Each is cut to the section of the waiting tenons.
function nave(k,stage){
 if(k.detail<2){
  k.post(0,0,0,.259,.114,spoke,10,.095);
  return;
 }
 const n=40,R=(r,h)=>ring(n,t=>[r*cos(t),r*sin(t),h]);
 const rows=[[.093,0],[.101,.013],[.102,.047],[.122,.068],[.122,.141],[.108,.161],[.102,.214],[.091,.252],[.084,.26]];
 let prev;
 for(let i=0;i<rows.length;i++){
  const q=R(...rows[i]);
  if(!prev)k.face(q,ash);
  else if(i===4&&stage!==2){
   for(let j=0;j<n;j++){
    const s=(j+1)%n;
    if(j%4===1){
     const a=R(.071,.074),b=R(.071,.136);
     k.face([prev[j],prev[s],a[s],a[j]],spoke);
     k.face([q[j],q[s],b[s],b[j]],bark);
     for(const t of [j,s])k.face([prev[t],q[t],b[t],a[t]],bark);
     k.face([a[j],a[s],b[s],b[j]],'#503725');
    }else k.face([prev[j],prev[s],q[s],q[j]],spoke);
   }
  }else join(k,prev,q,i===1||i===7?ash:spoke);
  prev=q;
 }
 join(k,prev,R(.042,.26),cut);join(k,R(.042,.26),R(.038,.251),ash);
 join(k,R(.038,.251),R(.038,0),bark);
 if(stage===0)for(const h of [.021,.154]){
  const a=R(h<.1?.104:.115,h),b=R(h<.1?.104:.111,h+.027);
  join(k,a,b,smith);join(k,a,R(.098,h),smith);join(k,b,R(.098,h+.027),smith);
 }
}
function plane(k){
 if(k.detail<2)return;
 k.box(0,0,0,.321,.104,.022,bark);
 for(const s of sides)k.box(0,.043*s,.022,.316,.021,.076,ash);
 k.box(-.096,0,.021,.132,.073,.072,willow);
 k.box(.107,0,.021,.109,.073,.072,willow);
 k.beam([-.023,0,.022],[.066,0,.146],.073,.016,smith);
 k.beam([.009,0,.014],[.061,0,.114],.061,.02,cut);
 k.post(-.114,0,.086,.048,.015,hub,7);
 k.ellipsoid(-.114,0,.142,.026,.024,.026,hub,10,6);
 const p=[];
 for(let i=0;i<=15;i++){
  const t=i*.45;p.push([-.026+.029*cos(t),-.021+.004*i,.106+.029*sin(t)]);
 }
 for(let i=1;i<p.length;i++){
  const a=p[i-1],b=p[i];
  k.face([a,b,[b[0],b[1]+.014,b[2]],[a[0],a[1]+.014,a[2]]],cut);
 }
}
