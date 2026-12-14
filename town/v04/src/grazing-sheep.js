// The flock is lofted from sections through the shoulder, loin, rump,
// poll and jaw. Local +x is the direction of travel. The only shared parts
// between the three distances are the poses and the fitted footprints.
import {tau,sides,ring,join,surface,cord,random,bell,hide,tuft} from './grazing-work.js';
const {PI,sin,cos,min,floor}=Math;
const fleece=[
 ['#f1e4c9','#e4d4b4','#d8c5a5','#c5af8e','#af987b'],
 ['#e4d3b5','#d7c39e','#c8b08b','#b89a79','#a48364'],
 ['#57483e','#483c34','#42362e','#392f29','#322a26'],
 ['#faf1d9','#f3e5c5','#ecdbb8','#dec9a4','#c9b391']
].map(col=>col.map(c=>['linen',c]));
const hides=[
 ['#60463a','#4b382f','#352b26','#876457','#d3ba96'],
 ['#ad8667','#997354','#71513a','#af7c61','#e0cdb2'],
 ['#483933','#3b302b','#2d2723','#795442','#ab9478'],
 ['#dfcaab','#c0a889','#977965','#c8947d','#f7e6c4']
];
const nose='#302521',footHorn='#413931',lid='#2a211d',eye=['glass','#281e13'];
const mix=(x,y,t)=>x+(y-x)*t;
function sections(n,rows,fn){
 const out=[];
 for(let i=0;i<rows.length;i++)out.push(ring(n,(a,j)=>fn(rows[i],a,i,j)));
 return out;
}
function skin(k,rows,m,caps=true){
 for(let i=1;i<rows.length;i++)join(k,rows[i-1],rows[i],typeof m==='function'?j=>m(i,j):m);
 if(caps){k.face(rows[0],typeof m==='function'?m(0,0):m);k.face(rows.at(-1),typeof m==='function'?m(rows.length,0):m)}
}
// A toe has a rounded coronet, a straight weight-bearing outside edge and
// a flat sole. Both halves touch the sampled turf, including on crossfall.
function hoof(k,x,y,q,side){
 const n=7;
 const rows=sections(n,[[.013,.033,.012,-.009],[.017,.041,.014,.009],[.001,.028,.013,.058]],([u,l,w,h],a)=>{
  const v=x+q*(u+l*cos(a)),t=y+q*side*(.014+.004*cos(a)+w*sin(a));
  return [v,t,k.g(v,t)+q*h];
 });
 skin(k,rows,(i,j)=>i===1||j===1?'#352f29':footHorn);
}
function limb(k,q,back,side,step,floorAt,coat,mask){
 const bend=(back?-1:1),x=bend*(back?.337:.324)+step,y=side*(back?.146:.132);
 const g=k.g(x*q,y*q)/q;
 if(!k.detail){
  const z=floorAt(x,y)+.577;
  k.rod([x*q,y*q,(g-.012)*q],[(x-.035)*q,y*q,z*q],0,mask[1],3,.05*q);
  return;
 }
 // At the back the hock points backwards before the cannon drops.
 // The front knee, fetlock and toes turn in the other direction.
 const a=back?
  [[x-.021,.044,.026,.021],[x-.041,.093,.026,.022],[x-.054,.125,.03,.023],
   [x-.063,.174,.022,.019],[-.394+step*.72,.248,.031,.027],
   [-.393+step*.67,.3,.045,.033],[-.358+step*.47,.341,.053,.04],
   [-.285+step*.24,.409,.107,.074],[-.301,.481,.132,.085],[-.314,.585,.112,.085]]:
  [[x-.012,.044,.024,.021],[x-.031,.086,.024,.022],[x-.037,.117,.028,.024],
   [x-.025,.162,.023,.021],[.307+step*.77,.238,.026,.023],
   [.307+step*.68,.281,.033,.029],[.31+step*.46,.319,.035,.032],
   [.282+step*.2,.374,.052,.043],[.279,.448,.087,.066],[.276,.591,.103,.074]];
 if(k.detail===2)for(const j of sides)hoof(k,x*q,y*q,q,j);
 else a[0]=[x,-.009,.032,.024];
 const points=k.detail===2?a:[a[0],a[4],a[6],a[9]];
 const n=k.detail===2?8:5;
 const p=sections(n,points,([u,h,w,d],t)=>{
  const v=y+side*(h>.28?(h-.28)*.078:0);
  const z=mix(g,floorAt(u,y),min(1,h/.48));
  return [q*(u+1.122*w*cos(t)),q*(v+1.12*d*sin(t)),q*(z+h)];
 });
 skin(k,p,(i,j)=>i>=p.length-2?coat[(i+j)%2+2]:mask[(j+side+1)%5?1:2]);
 if(k.detail===2){
  const b=p[2][4];
  k.rod([b[0]+.006*q,b[1],b[2]],[b[0]-.009*q,b[1],b[2]-.019*q],.008*q,footHorn,5,.002*q);
 }
}
// The fleece follows the body. Low-frequency changes in the cross section
// distinguish the tucked flank and broad rump. Short overlapping locks have
// a darker root and fall down and back from their attachment.
function barrel(k,q,floorAt,coat,seed,lamb,rig){
 const detail=k.detail,rand=random(seed+49);
 const shape=[
  [-.54,.591,.031,.059],[-.498,.592,.134,.17],[-.432,.607,.202,.244],
  [-.337,.612,.249,.284],[-.212,.608,.264,.29],[-.065,.588,.267,.298],
  [.071,.591,.266,.299],[.19,.6,.241,.282],[.291,.617,.229,.263],
  [.366,.627,.215,.23],[.422,.629,.172,.187],[.463,.628,.082,.108],[.47,.617,.031,.057]
 ];
 const n=detail===2?32:detail?10:4;
 const bodyPoint=(u,t,extra=0)=>{
  const i=min(shape.length-2,floor(u)),f=u-i;
  const [x,h,w,r]=shape[i].map((v,j)=>mix(v,shape[i+1][j],f));
  const y=cos(t),z=sin(t);
  const v=w*y*(1-.115*z),g=floorAt(x,v);
  const dr=detail===2?.007*sin(4.31*u+3.4*sin(5*t)+seed)*sin(13*t-u*.46)
      +.009*sin(6.6*t+1.83*u)*sin(5.8*u-t*.7)+.005*cos(19.6*t+u*5.5):0;
  return [q*(x+(dr+extra)*x*1.21),q*(v+(dr+extra)*y),q*(g+h+r*z+(dr+extra)*z+(lamb?.009:0))];
 };
 const steps=detail===2?26:detail===1?8:2;
 const rows=[];
 for(let i=0;i<=steps;i++){
  const u=detail===0?[1.2,5.8,10.66][i]:12*i/steps;
  rows.push(ring(n,(t,j)=>bodyPoint(u+(i&&i<steps&&detail===2?.09*sin(3*i+j*1.927):0),t+.038*sin(i*2.47))));
 }
 skin(k,rows,(i,j)=>{
  const z=sin(tau*(j+.5)/n),v=rand();
  return coat[z<-.75?3+(v>.7?1:0):z<-.43?2:z<-.064?1+(v>.8?1:0):v>.73?1:0];
 });
 if(detail===2){
  for(const side of sides)for(let j=0;j<7;j++){
   const count=(j===6?9:12)+(seed+j)%3;
   for(let i=0;i<count;i++){
    const u=1.31+((i+.4*rand()+.38*(j%2))/count)*9.65;
    const at=-.807+.33*j+rand()*.19,sz=.114+rand()*.155,w=.17+.33*rand();
    const t=v=>side===1?v:PI-v;
    const P=(a,b,r)=>bodyPoint(u+a*w,t(at+b*sz),r);
    const rim=[P(-.91,.73,-.009),P(.1,1,-.013),P(.91,.33,-.008),P(1,-.45,-.004),
      P(.31,-.96,.003),P(-.47,-1.11,.012),P(-1.09,-.44,-.004)];
    const tip=P(-.14,-.46,.017+rand()*.005);
    const c=at<-.25?2:at<.26||rand()>.79?1:0;
    for(let j=0;j<rim.length;j++)k.face([rim[j],rim[(j+1)%rim.length],tip],coat[min(4,c+(j===4||j===5?1:0))]);
   }
  }
  if(rig)rig.tail=k.mark();
  const tail=sections(9,[[.442,.731,.061],[.523,.66,.073],[.55,.592,.061],[.543,.501,.048],[.515,.462,.023]],
   ([u,h,r],t)=>[q*(-u+r*.75*cos(t)),q*(r*sin(t)+.018),q*(h+floorAt(-u,0))]);
  skin(k,tail,(i,j)=>coat[(i>3?2:0)+j%2]);
 }
}
function ear(k,P,side,up,mask,seed,ram){
 const droop=up?.025+.032*sin(seed+side):.018;
 const earPoint=(x,w,h)=>P(.033+(ram?.051:-.071)*x+w,side*(.072+.195*x),.057+droop*x+.021*sin(PI*x)+h);
 if(k.detail===1){
  k.face([earPoint(0,0,0),earPoint(.32,.01,.043),earPoint(1,0,0),earPoint(.44,-.02,-.04)],mask[1]);return;
 }
 const rows=[0,.23,.43,.72,.92,1].map(u=>{
  const d=.008+.042*sin(PI*u)**.72;
  return [earPoint(u,.016,d),earPoint(u,.013,d*.68),earPoint(u,-.006,0),
   earPoint(u,.01,-.72*d),earPoint(u,.009,-d),earPoint(u,-.009,-.78*d),earPoint(u,-.018,0),earPoint(u,-.007,.83*d)];
 });
 skin(k,rows,(i,j)=>j===1||j===2?mask[3]:j===3||j===0?mask[4]:mask[1]);
}
function horn(k,P,side){
 const n=k.detail===2?40:11;
 const hornPoint=(f,t,r)=>{
  const a=f*PI*1.63;
  const radius=.16-.101*f;
  const u=.018-radius*sin(a),v=.107+.128*f+.015*sin(a),h=-.025+radius*cos(a);
  return P(u-r*sin(a)*cos(t),side*(v+r*sin(t)),h+r*cos(a)*cos(t));
 };
 const rows=[];
 for(let i=0;i<=n;i++){
  const f=i/n,r=(.049*(1-f**1.8)+.006)*(i%2?.95:1);
  rows.push(ring(k.detail===2?9:5,t=>hornPoint(f,t,r)));
 }
 skin(k,rows,(i,j)=>i>n*.861?'#735942':i%2?'#be9965':'#d7bb8d');
}
function face(k,q,P,mask,coat,up,seed,ram,rig){
 // The bridge of the nose is slightly convex. The short lower jaw ends
 // behind the split upper lip. The two ears fold around shallow pink cups.
 const faceRows=[[-.075,.068,.069,.0],[-.038,.104,.108,.008],[.014,.117,.124,.012],
  [.068,.119,.137,.004],[.111,.107,.127,-.005],[.155,.094,.116,-.012],
  [.208,.08,.098,-.022],[.249,.072,.078,-.028],[.281,.068,.063,-.027],
  [.304,.063,.05,-.021],[.317,.051,.038,-.017],[.324,.037,.029,-.016]];
 const d=k.detail,n=d===2?18:d?8:3;
 const data=d===2?faceRows:d?[faceRows[0],faceRows[3],faceRows[5],faceRows[8],faceRows[11]]:[faceRows[1],faceRows[10]];
 // Widen the central pair of meridians at the forehead and draw them
 // together down the bridge. The blaze shares vertices with the face.
 const blaze=seed%3!==1;
 const width=[.17,.112,.231,.366,.322,.232,.199,.134,.046,.107,.139,.17];
 const rows=sections(n,data,([x,w,r,h],a,i,j)=>{
  if(blaze&&d===2&&(j===4||j===5))a=PI*.5+(j===4?-1:1)*Math.asin(width[i]);
  return P(x,w*cos(a),h+r*sin(a));
 });
 skin(k,rows,(i,j)=>{
  const v=sin(tau*(j+.5)/n);
  if(!d)return i===2?nose:mask[1];
  if(i>=data.length-1)return nose;
  if(d===2&&i===data.length-2)return '#573f36';
  if(d===2&&i===data.length-3)return mask[0];
  if(i<2&&v>.1&&d===2)return coat[1];
  if(blaze&&i>1&&i<data.length-2&&(d===2?j===4:v>.919))return mask[4];
  return mask[v<-.49?2:v>.55?0:1];
 });
 if(!d)return;
 for(const s of sides){
  const earStart=rig&&k.mark();
  ear(k,P,s,up,mask,seed,ram);
  if(rig)rig.ears.push({start:earStart,end:k.mark(),side:s,pivot:k.point(...P(.033,s*.072,.057))});
  if(ram)horn(k,P,s);
  if(d<2)continue;
  // A shallow orbital rim, amber iris, horizontally elongated pupil.
  const brow=(x,y,h)=>P(.119+x,s*(.102-.349*x+y),.022+h);
  const rim=ring(12,t=>brow(.029*cos(t),.001,.015*sin(t)+.003*cos(t)));
  const iris=ring(12,t=>brow(.021*cos(t),.006,.011*sin(t)+.003*cos(t)));
  const eyes=rig&&k.mark();
  join(k,rim,iris,(j)=>j<6?lid:mask[0]);
  k.face(iris,'#945d31');
  k.face(ring(10,t=>brow(.0178*cos(t),.0072,.0059*sin(t)+.003*cos(t))),eye);
  k.ellipsoid(...brow(.006,.008,.006),.0026*q,.0023*q,.0025*q,'#e4d9c5',4,2);
  if(rig)rig.eyes.push({start:eyes,end:k.mark(),side:s,pivot:k.point(...brow(0,.004,0))});
  cord(k,[-1,-.5,0,.5,1].map(u=>brow(.035*u,.004+.002*cos(PI*u),.018*(1-u*u)+.004)),.0039*q,mask[0],4);
  // The nostrils cut an arc through the convex, pigmented nose leather.
  const nostril=[P(.317,s*.024,.015),P(.314,s*.033,.015),P(.311,s*.044,.008),
   P(.31,s*.054,-.002),P(.305,s*.062,-.014),P(.295,s*.066,-.023)];
  cord(k,nostril,[.003,.007,.009,.007,.005,.002].map(v=>v*q),'#1c1816',5);
  cord(k,[P(.249,s*.06,-.071),P(.282,s*.054,-.067),P(.307,s*.046,-.057),P(.321,s*.022,-.049),P(.321,0,-.046)],.0033*q,lid,4);
 }
 if(d<2)return;
 cord(k,[P(.326,0,-.003),P(.326,0,-.028),P(.321,0,-.046)],.0026*q,'#171515',4);
 const poll=sections(12,[[-.072,.068,.091],[-.024,.106,.139],[.04,.096,.149],[.081,.069,.141],[.112,.034,.115]],([u,w,h],a)=>P(u,w*cos(a),h-.028+.035*sin(a)+.005*cos(5*a+u*15)));
 skin(k,poll,(i,j)=>coat[j%3===0?1:0]);
}
// Shorter locks on the shoulders and neck. Leave the band at the
// collar compressed. Each curl begins on the underlying triangles.
function ruff(k,q,rows,coat,seed,down,tag){
 const rand=random(823+seed*37),a=down?-.811:.908,n=rows[0].length;
 const bands=down?[[.891,.371],[1.692,.399],[2.406,.328],[3.016,.309]]:
  tag?[[1.217,.42],[2.709,.348]]:[[1.189,.436],[1.921,.331],[2.657,.36]];
 for(const [mid,h] of bands)for(let j=0;j<n;j++){
  const angle=(j+.61*rand()+mid*.83)*tau/n,s=sin(angle),c=cos(angle);
  const w=.151+.083*rand(),root=mid+(rand()-.5)*.115;
  const F=(u,t,l=0)=>{
   const p=surface(rows,root+h*u,angle+w*t);
   return [p[0]+q*l*sin(a)*s,p[1]+q*l*c,p[2]-q*l*cos(a)*s];
  };
  const base=[F(.95,-.27),F(.653,.94),F(-.53,1),F(-1,.038,.004),F(-.596,-.881),F(.43,-.998)];
  const tip=F(-.411,.092,.011+.004*rand());
  const tone=rand()<.33?0:1;
  for(let i=0;i<base.length;i++)k.face([base[i],base[(i+1)%6],tip],coat[i===2?2:tone]);
 }
}
function collar(k,q,neck,y,z,rig){
 // Interpolate from the real neck sections. A little of the leather
 // sinks into the wool, with the rolled edge and studs standing proud.
 const edge=(row,f,pad)=>neck[2].map((p,i)=>{
  const t=tau*i/neck[2].length,s=sin(t);
  const out=[sin(.908)*s,cos(t),-cos(.908)*s];
  return p.map((v,j)=>mix(v,neck[row][i][j],f)+out[j]*pad*q);
 });
 const lower=edge(1,.189,.007),high=edge(3,.224,.007),middle=edge(2,0,.008);
 join(k,edge(1,.189,-.003),lower,hide);
 join(k,lower,middle,hide);join(k,middle,high,hide);
 join(k,high,edge(3,.224,-.003),hide);
 for(const i of [1,3,6,8])k.ellipsoid(...middle[i],.007*q,.007*q,.007*q,bell,6,3);
 if(rig)rig.bell=k.mark();
 const b=k.frame(.567*q,y*q,(z-.127)*q);
 b.rod([0,0,.013*q],[0,0,-.043*q],.016*q,hide,7);
 const rings=sections(10,[[.019,-.024],[.036,-.037],[.042,-.082],[.056,-.112],[.058,-.121]],([r,h],t)=>[q*r*cos(t),q*r*.77*sin(t),q*h]);
 skin(b,rings,(i,j)=>i===4?['brass','#d2a861']:bell);
 b.ellipsoid(0,0,-.13*q,.013*q,.014*q,.017*q,'iron',7,4);
}
// Size is measured from an adult. Independent changes of step and gaze are
// keyed to the animal, so a detail transition cannot move a hoof or a head.
export function sheep(k,x,y,yaw,options={}){
 const {q=1,seed=1,down=false,turn=0,wool=0,skin:colour=0,ram=false,tag=false}=options;
 const f=k.frame(x,y,k.g(x,y),yaw),coat=fleece[wool],mask=hides[colour];
 const lamb=q<.78;
 const sx=(f.g(.34*q,0)-f.g(-.34*q,0))/(.68*q),sy=(f.g(0,.15*q)-f.g(0,-.15*q))/(.3*q);
 const floorAt=(u,v)=>sx*u+sy*v;
 const a=down?1.158+.033*cos(seed):.435+.117*sin(seed*3.71),c=cos(a),s=sin(a);
 const ct=cos(turn),st=sin(turn),hx=down?.583:.499,hy=-.178*st;
 const m=lamb?1.03:.941;
 // Fit the grazing muzzle to a separate ground sample, ahead of the
 // forefeet. The poll and trapezius follow it, leaving the back undistorted.
 const tip=m*(.304*c-.054*s),px=hx+tip*ct,py=hy-tip*st;
 const hz=down?f.g(q*px,q*py)/q+m*(.311*s+.054*c)+.014:.898+floorAt(hx,hy)+.028*cos(seed*4);
 const P=(u,v,z)=>{
  const l=m*(c*u+s*z);
  return [q*(hx+ct*l+st*v*m),q*(hy-st*l+ct*v*m),q*(hz+m*(c*z-s*u))];
 };
 f.block(-.025*q,0,.952*q,.51*q);
 f.circle((hx+.119*ct)*q,(hy-.119*st)*q,(ram?.232:down?.148:.187)*q);
 if(!down)f.circle((hx+.231*ct)*q,(hy-.231*st)*q,.104*q);
 // Mark ranges of the existing triangles without changing their order.
 // The fitted feet, the tufts at the muzzle and the ground are left out.
 const rig=f.detail===2&&f.mark?{
  kind:'sheep',q,seed,down,ram,sx,sy,start:f.mark(),ears:[],eyes:[],
  root:f.point(0,0,0),forward:f.point(1,0,0),
  poll:f.point(...P(0,0,0)),across:f.point(...P(0,1,0)),crown:f.point(...P(0,0,1)),
  dock:f.point(-.442*q,.018*q,q*(.731+floorAt(-.442,0)))
 }:null;
 barrel(f,q,floorAt,coat,seed,lamb,rig);
 if(rig)rig.legs=f.mark();
 for(const side of sides)for(const back of [true,false]){
  const step=(back?.059:down?.092:.041)*side*(seed%2?-1:1);
  limb(f,q,back,side,step,floorAt,coat,mask);
 }
 const n=f.detail===2?17:f.detail===1?8:3;
 const spine=down?[[.281,.651+floorAt(.281,0),.191],[.372,.612+floorAt(.372,0),.204],[.44,mix(.563,hz,.34),.174],[hx-.066,hz+.079,.128],[hx,hz,.103]]:
  [[.27,.589+floorAt(.27,0),.203],[.36,.664+floorAt(.36,0),.224],[.411,hz-.116,.191],[.455,hz-.046,.144],[hx,hz,.119]];
 const neck=sections(n,f.detail?spine:[spine[0],spine[4]],([u,h,r],t,i)=>{
  const a=down?-.811:.908,d=r*(1+(f.detail===2?.042*sin(t*8+i):0));
  return [q*(u+sin(a)*d*sin(t)),q*(hy*(u-.27)/(hx-.27)+d*cos(t)),q*(h-cos(a)*d*sin(t))];
 });
 if(rig){
  rig.neck=f.mark();
  rig.shoulder=f.point(q*spine[0][0],0,q*spine[0][1]);
 }
 skin(f,neck,(i,j)=>coat[j%3?1:2],false);
 if(f.detail===2)ruff(f,q,neck,coat,seed,down,tag);
 if(f.detail===2&&tag&&!down)collar(f,q,neck,hy*.141/(hx-.27),hz-.116,rig);
 if(rig)rig.head=f.mark();
 face(f,q,P,mask,coat,!down,seed,ram,rig);
 if(rig){rig.end=f.mark();f.mark(rig)}
 if(down&&f.detail===2){
  tuft(f,q*(px+.079),q*(py-.061),.117*q,seed*73);
  tuft(f,q*(px+.16),q*(py+.073),.149*q,seed*419);
  tuft(f,q*(px+.071),q*(py+.138),.097*q,seed*14);
 }
}
