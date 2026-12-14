import {paving,benchStone} from './spring-paving.js';
import {springPlinth,wellBench} from './spring-survey.js';
import {egretPool} from './spring-bowl.js';
import {fountainSpouts} from './fountain-outlets.js';
import {rick} from './hayricks.js';
import {marketBell} from './mariner.js';
import {urn} from './posies.js';
import {paddockManger} from './manger.js';
import {stockhorse,headTo} from './stockhorse.js';
import {wheatSheaf} from './sheaf-wheat.js';
import {marketPennants,marketSpan} from './sheaf-pennants.js';
import {storehouseCask,storehouseJug} from './storehouse-vessels.js';
import {counterAt,inventory} from './counter-stock.js';
import {dairyGoods,dairyFront} from './dairy-goods.js';
import {marketBraid,marketStallBack,marketExchangeStock,marketExchangeNotice} from './market-spice.js';
import {stallGoods,exchangeLots} from './market-square-goods.js';
import {granaryFoundation,siloFoundation,flourShedFoundation} from './granary-foundation.js';
import {flourShedBags,flourYardBags} from './flour-bag.js';
import {granarySling} from './grain-sling.js';
import {liftPumpSpout} from './open-nozzles.js';
// From the town orchards to the quarry. In the builders below a facade is
// viewed from -Y, with its threshold at Z=0. All site bearings follow the road.
const {PI,sin,cos,hypot,atan2,min,max,abs,ceil,round} = Math;
const TAU=PI*2, Q=PI/2, sides=[-1,1];
const cream=['lime','#f3dfb9'], salt=['limestone','#e8d5b5'], ochre=['plaster','#d49b60'];
const jade=['verdigris','#286066'], ink=['slate','#324553'], ruby=['red','#b03832'];
const night=['glass','#183338'], leaf=['leaves','#527532'], straw=['rope','#d5a34b'];
const linen=['linen','#ffeac3'], honey=['amber','#ffd986'], umber=['wood','#533524'];
const dye=(mat,hex)=>[mat,hex];

// Seat a level frame just above the highest corner. The stone foot or
// individual timber feet take up the difference to the actual ground.
function siteFrame(k,x,y,a=0,w=0,d=0){
 const f=k.frame(x,y,0,a);
 let z=f.g(0,0);
 for(const u of sides)for(const v of sides)z=max(z,f.g(u*w/2,v*d/2));
 return f.frame(0,0,z+.034);
}
function foot(k,w,d,h,mat='basalt'){
 let b=k.g(0,0);
 for(const i of sides)for(const j of sides)b=min(b,k.g(w*i/2,d*j/2));
 k.box(0,0,b-.19,w,d,h-b+.19,mat);
}
function wall(k,w,d,i){
 const a=i*Q,r=(i%2?w:d)/2;
 return k.frame(-sin(a)*r,-cos(a)*r,0,a);
}
function upright(k,x,y,top,t,mat='oak',shoe=.28){
 const b=k.g(x,y)-.11,base=k.detail>1||k.detail&&t>.196;
 if(k.detail<2&&t<.18){
  // At distance these narrow uprights occupy only one or two pixels.
  const r=t*.54;
  k.face([[x-r,y,b],[x+r,y,b],[x+r,y,top],[x-r,y,top]],mat);
  k.face([[x,y-r,b],[x,y+r,b],[x,y+r,top],[x,y-r,top]],mat);
  return;
 }
 if(base){
  k.box(x,y,b,t*1.48,t*1.48,shoe-b,'basalt');
  if(k.detail>1)k.box(x,y,shoe-.066,t*1.62,t*1.62,.096,'sandstone');
 }
 k.box(x,y,base?shoe:b,t,t,top-(k.detail?shoe:b),mat);
}
function line(k,a,b,w,m){k.beam(a,b,w,w,m)}
function diamond(k,x,y,z,w,h,m){
 k.face([[x-w,y,z],[x,y,z+h],[x+w,y,z],[x,y,z-h]],m);
}
// Uncapped profiles for mouldings, vessels and folded sheets of copper.
// A zero-radius endpoint closes a surface without hidden overlapping disks.
function profile(k,n,rows,mat,phase=0){
 let last=null;
 for(let j=0;j<rows.length;j++){
  const [r,z,m=mat]=rows[j],p=[];
  for(let i=0;i<n;i++){const a=TAU*i/n+phase;p.push([sin(a)*r,-cos(a)*r,z])}
  if(last)for(let i=0;i<n;i++){
   const t=(i+1)%n;
   k.face(!r?[last[i],last[t],p[i]]:!rows[j-1][0]?[last[i],p[t],p[i]]:[last[i],last[t],p[t],p[i]],m);
  }
  last=p;
 }
}
// The depth is measured back from the visible voussoirs. Positive 'web'
// fills the spandrels up to that height above the spring line.
function arch(k,r,h,t,d,m,web=0,accent=null,n=12){
 const count=k.detail>1?n:k.detail?min(n,5):3;
 const pt=(a,f,y=0)=>[cos(a)*(r+f),y,sin(a)*(h+f)];
 for(let i=0;i<count;i++){
  const a=PI*i/count,b=PI*(i+1)/count;
  const colour=k.detail&&accent&&i%2?accent:m;
  for(const v of d?sides:[-1]){
   const y=v<0?0:d;
   k.face([pt(a,0,y),pt(b,0,y),pt(b,t,y),pt(a,t,y)],colour);
   if(web)k.face([pt(a,t,y),pt(b,t,y),[(r+t)*cos(b),y,web],[(r+t)*cos(a),y,web]],m);
   if(k.detail>1&&accent){
    const s=pt(a,0,y+v*.006),e=pt(a,t,y+v*.006);
    k.face([s,pt(a+.012,0,y+v*.006),pt(a+.012,t,y+v*.006),e],'basalt');
   }
  }
  if(d){
   k.face([pt(a,0),pt(b,0),pt(b,0,d),pt(a,0,d)],colour);
   if(!web)k.face([pt(a,t),pt(b,t),pt(b,t,d),pt(a,t,d)],colour);
  }
 }
}
function fan(k,r,h,m,spokes=0){
 const n=k.detail?10:6;
 for(let i=0;i<n;i++){
  const a=PI*i/n,b=PI*(i+1)/n;
  k.face([[0,0,0],[cos(a)*r,0,sin(a)*h],[cos(b)*r,0,sin(b)*h]],m);
 }
 if(k.detail>1)for(let i=1;i<spokes;i++){
  const a=PI*i/spokes;
  line(k,[0,-.026,0],[cos(a)*r,-.026,sin(a)*h],.029,'brass');
 }
}
function rose(k,r,field=jade,inlay=false){
 // An eight-point sun with shaded folded rays. The same seal is cast
 // into the market scales, the mill cap and the gate above the pass.
 const n=k.detail>1?32:8;
 const p=(i,v,y)=>[sin(i*TAU/n)*v*r,y,cos(i*TAU/n)*v*r];
 for(let i=0;i<n;i++){
  k.face([[0,0,0],p(i,.9,0),p(i+1,.9,0)],field);
  k.face([p(i,.89,-.008),p(i+1,.89,-.008),p(i+1,1,0),p(i,1,0)],'brass');
 }
 for(let j=0;j<8;j++){
  const i=n*j/8,d=n/16,w=j%2?.64:.836;
  for(const s of sides)k.face([[0,-r*.21,0],p(i,w,-.016),p(i+s*d,.31,-r*.05)],s===1?'gold':'copper');
 }
 if(k.detail>1){
  k.rod([0,-r*.18,0],[0,-r*.28,0],r*.145,'gold',8,r*.086);
  if(inlay){
   // Incised minute ring and eight lozenges in the clear enamel between rays.
   for(let j=0;j<32;j++){
    const R=j%4===0?.839:j%2?.824:.726;
    k.face([p(j-.092,R,-.021),p(j+.092,R,-.021),p(j+.069,.871,-.024),p(j-.069,.871,-.024)],'gold');
    k.face([p(j,.858,-.018),p(j+1,.858,-.018),p(j+1,.873,-.017),p(j,.873,-.017)],'brass');
    if(j%4===2){
     for(const side of sides){
      k.face([p(j,.456,-.046),p(j+side*.709,.576,-.026),p(j,.694,-.037)],'gold');
      k.face([p(j,.518,-.057),p(j+side*.376,.575,-.055),p(j,.644,-.056)],ruby);
     }
    }
   }
  }
 }
}
function lantern(k,x,y,hook,size=1){
 if(!k.detail)return;
 const l=k.frame(x,y,hook,0),s=size;
 if(k.detail===1){l.post(0,0,-.644*s,.493*s,.146*s,'amber',5,.181*s);return}
 const rows=[[0,0],[.036,-.13],[.21,-.27],[.143,-.62,'amber'],[.17,-.67],[.044,-.74],[0,-.81]];
 profile(l,6,rows.map(([r,z,m])=>[r*s,z*s,m]),'iron');
 if(k.detail>1){
  for(let j=0;j<6;j++){
   const a=j*PI/3;
   line(l,[.197*s*cos(a),.197*s*sin(a),-.27*s],[.143*s*cos(a),.143*s*sin(a),-.627*s],.02*s,'brass');
  }
  for(const z of [-.28,-.64])l.post(0,0,z*s,.034*s,(z===-.28?.207:.17)*s,'brass',6);
 }
}
function bracketLight(k,x,y,z){
 if(!k.detail)return;
 k.box(x,y-.31,z,.07,.75,.072,'iron');
 line(k,[x,y,z-.45],[x,y-.53,z],.059,'iron');
 lantern(k,x,y-.61,z);
}
function finial(k,z,s=1){
 k.post(0,0,z,1.07*s,.114*s,'brass',6,.012*s);
 if(k.detail){
  k.ellipsoid(0,0,z+.39*s,.169*s,.169*s,.224*s,'gold',8,4);
  k.post(0,0,z+.666*s,.062*s,.135*s,'brass',8);
 }
}
function cupola(k,z,r,h,m,n=12){
 // A concave apron below the hammered cap, with a seam on each rib.
 const points=[[1,z],[.87,z+.076*h],[.74,z+.3*h],[.54,z+.674*h],[.25,z+.91*h],[.115,z+h]];
 const rows=points.map(([u,v])=>[r*u,v]);
 profile(k,n,[[0,z-.082],[r*.99,z-.082,'walnut'],[r,z,'copper'],...rows.slice(1),[0,z+h+.04,'brass']],m,PI/n);
 if(k.detail>1)for(let i=0;i<n;i++){
  const a=(2*i+1)*PI/n;
  const p=j=>[sin(a)*rows[j][0],-cos(a)*rows[j][0],rows[j][1]];
  for(let j=1;j<rows.length;j++)line(k,p(j-1),p(j),.049,'brass');
 }
 finial(k,z+h-.02,min(1.45,.52+r*.28));
}
function roof(k,w,d,z,h,m,hip=0,gable=cream){
 const a=w/2,b=d/2,r=a-hip;
 k.face([[-a,-b,z],[a,-b,z],[a,b,z],[-a,b,z]],'walnut');
 for(const s of sides){
  const front=[-a,b*s,z],back=[a,b*s,z],end=[s*r,0,h+z];
  k.face([front,back,[r,0,z+h],[-r,0,z+h]],m);
  k.face([[s*a,-b,z],[s*a,b,z],end],hip?m:gable);
  if(!k.detail){
   const L=a+.055,y=s*(b+.081);
   k.face([[-L,y,z-.144],[L,y,z-.144],[L,y,z+.016],[-L,y,z+.016]],'walnut');
   if(hip===0){
    const side=k.frame(s*(a+.071),0,0,-s*Q);
    side.face([[-b,0,z-.073],[b,0,z-.073],[b,0,z+.097],[-b,0,z+.097]],'oak');
    side.face([[-.079,0,z],[.079,0,z],[.079,0,z+h],[-.079,0,z+h]],'oak');
   }
  }else{
   k.box(0,s*b,z-.135,w+.11,.174,.174,'walnut');
   for(const v of sides)line(k,[s*a,v*b,z],end,.135,hip?'copper':'walnut');
   if(hip)k.box(s*a,0,z-.12,.17,d,.14,'walnut');
   else{
    k.box(s*a,0,z-.04,.18,d,.17,'oak');
    k.box(s*a,0,z,.158,.166,h,'oak');
    if(k.detail>1)for(const t of sides){
     line(k,[s*a,0,z+.04],[s*a,b*.545*t,z+h*.453],.129,'cedar');
     k.box(s*a,b*.54*t,z,.12,.119,h*.455,'oak');
    }
   }
  }
 }
 if(k.detail){
  k.box(0,0,z+h-.041,2*r+.25,.235,.162,'copper');
  if(k.detail>1){
   const count=max(2,round(2*r/.59));
   for(let i=0;i<=count;i++)k.box(-r+i*2*r/count,0,z+h-.024,.052,.27,.173,'clay');
   for(let i=0;i<=count;i++)for(const s of sides){
    const x=-r+(2*r/count)*i;
    k.box(x,s*(b-.25),z-.236,.113,.68,.161,'oak');
   }
  }
 }
}
function vent(k,x,y,z,h,mat='brick'){
 k.box(x,y,z,.77,.77,h,mat);
 if(!k.detail)return;
 for(const dz of [-.31,-.09])k.box(x,y,z+h+dz,.91,.91,.125,'sandstone');
 for(const i of sides){
  const f=k.frame(x+i*.2,y,z+h);
  profile(f,8,[[.172,0],[.133,.43],[.18,.48],[.18,.54],[.104,.54],[.086,.4,'walnut'],[0,.4,'iron']],'clay');
 }
}
function dormer(k,x,y,z,mat){
 const a=k.frame(x,y,z);
 a.box(0,.69,0,1.35,1.4,.99,cream);
 roof(a.frame(0,.65,0,Q),1.72,1.65,.99,.68,mat,0);
 a.box(0,-.045,.134,.93,.1,.729,'glass');
 if(k.detail>1){
  a.box(0,-.106,.092,1.12,.136,.106,'oak');
  for(const i of [-1,0,1])a.box(i*.448,-.12,.154,.033,.09,.71,'brass');
  a.box(0,-.112,.448,.96,.051,.03,'brass');
 }
}
// Recessed glazing, a raised sill, cut timber mullions, folded shutters.
function light(k,x,z,w=1.04,h=1.33,paint=jade,curve=false){
 const r=w/2;
 if(k.detail<2){
  const pane=(l,b,u,t,y,m)=>k.face([[x+l,y,z+b],[x+u,y,z+b],[x+u,y,z+t],[x+l,y,z+t]],m);
  pane(-r,0,r,h,-.086,night);
  {
   pane(-r-.071,-.073,r+.071,h+.071,-.05,'walnut');
   if(k.detail)pane(-.031,0,.031,h,-.109,'oak');
   if(k.detail)pane(-r,h*.57,r,h*.57+.051,-.109,'brass');
   pane(-r-.144,-.107,r+.144,.012,-.16,'limestone');
   if(paint)for(const s of sides)pane(s*(r+.078),0,s*(1.47*r+.084),h,-.076,paint);
  }
  return;
 }
 const a=k.frame(x,-.047,z);
 a.box(0,0,0,w+.17,.123,h+.074,'walnut');
 a.face([[-r,-.099,.027],[r,-.099,.027],[r,-.099,h-.014],[-r,-.099,h-.014]],'glass');
 a.box(0,-.082,-.106,w+.37,.35,.114,'limestone');
 if(curve){
  fan(a.frame(0,-.095,h),r,.36,night,5);
  arch(a.frame(0,-.126,h),r,.36,.11,.164,'sandstone');
 }
 if(k.detail>1){
  for(const v of sides){
   a.box(v*(r+.038),-.133,.012,.084,.093,h,'oak');
   if(paint){
    const l=a.frame(v*(r+.133),-.122,.014,v*.20);
    l.box(v*r*.48,0,0,.92*r,.071,h-.017,paint);
    for(const b of [.14,h-.17])l.box(v*r*.48,-.047,b,.96*r,.051,.073,'walnut');
    for(let i=1;i<4;i++){
     const x=v*r*.226*i;
     l.face([[x,-.038,.047],[x+.014,-.038,.047],[x+.014,-.038,h-.059],[x,-.038,h-.059]],'iron');
    }
   }
  }
  a.box(0,-.13,0,.054,.064,h,'oak');
  for(const b of [.32,.68,.986])a.box(0,-.126,h*b,w,.063,.039,'brass');
 }
}
// Individual worn stones follow the survey, including the diagonal of
// each paving joint. The weathered threshold is flush with walking grade.
function threshold(k,w){
 const n=4;
 for(let j=0;j<2;j++)for(let i=0;i<n;i++){
  const x=w*((i+.5)/n-.5)+j*.137,y=-.355-.411*j;
  if(k.road(x,y)<3.568)continue;
  const u=w/(2*n)-.013,v=.191;
  const p=[[-u,-v],[u,-v],[u,v],[-u,v]].map(([a,b])=>[x+a,y+b,k.g(x+a,y+b)+.019]);
  const m=dye('limestone',['#ac957c','#ad9b85','#c2ad90'][(i+2*j)%3]);
  k.face([p[0],p[1],p[2]],m);k.face([p[0],p[2],p[3]],m);
  for(let l=0;l<4;l++){
   const a=p[l],b=p[(l+1)%4];
   k.face([a,b,[b[0],b[1],b[2]-.048],[a[0],a[1],a[2]-.048]],'basalt');
  }
 }
}
function door(k,x,w=1.48,m='oak',h=1.89,atGrade=true){
 const a=k.frame(x,-.148,0),r=w/2;
 const sill=atGrade?min(-.058,a.g(-r,-.102)-.04,a.g(r,-.102)-.04):-.063;
 if(!k.detail){
  a.face([[-r,-.106,sill],[r,-.106,sill],[r,-.106,h],[-r,-.106,h]],m);
  fan(a.frame(0,-.106,h),r,.476,night);
  arch(a.frame(0,-.105,h),r,.476,.187,0,'limestone');
  for(const s of sides)a.face([[s*r,-.11,sill],[s*(r+.19),-.11,sill],[s*(r+.19),-.11,h],[s*r,-.11,h]],'limestone');
  return;
 }
 a.box(0,0,sill,w,.18,h+.04-sill,m);
 fan(a.frame(0,-.091,h),r,.476,night,7);
 if(atGrade&&k.detail>1)threshold(a,w+.491);
 arch(a.frame(0,-.176,h),r,.476,.187,.26,'limestone',0,'sandstone',11);
 a.box(0,-.133,h-.076,w,.125,.089,'walnut');
 for(const i of sides){
  a.box(i*(r+.095),-.052,sill,.188,.275,h-sill,'limestone');
  a.box(i*(r+.095),-.08,h-.129,.284,.315,.14,'sandstone');
  if(k.detail>1){
   a.box(i*(r-.047),-.13,sill,.115,.101,h-sill-.057,'walnut');
   for(const zz of [.29,h-.361]){
    a.box(i*r*.622,-.165,zz,.745*r,.063,.094,'iron');
    a.rod([i*r*.33,-.177,zz+.046],[i*r*.33,-.216,zz+.046],.065,'brass',6);
   }
  }
 }
 if(k.detail>1){
  for(let i=-3;i<=3;i++){
   const x=i*w/8;
   a.face([[x,-.098,sill],[x+.017,-.098,sill],[x+.017,-.098,h-.052],[x,-.098,h-.052]],'walnut');
  }
  a.box(.144,-.135,.78,.138,.111,.263,'iron');
  a.ellipsoid(.144,-.235,.94,.068,.075,.066,'brass');
 }
}
// Eave-front houses. Every elevation is a destination for someone coming
// back from the fields. Lofts project over the darker ground-floor timbers.
function house(k,w,d,h,m,tile,hip=0,shutters=jade,principal=true){
 const tall=h>4.9,b=tall?3.02:h,apron=tall?.17:0;
 const rise=d*.406;
 k.block(0,0,w+.35,d+.38);
 foot(k,w+.2,d+.2,.53,'basalt');
 k.box(0,0,.529,w,d,b-.529,m);
 if(tall)k.box(0,0,b,w+.34,d+.34,h-b,cream);
 roof(k,w+1.14,d+1.3,h,rise,tile,hip);
 {
  k.box(0,0,.48,w+.28,d+.28,.154,'sandstone');
  k.box(0,0,b-.187,w+.49,d+.49,.213,'walnut');
  if(tall)k.box(0,0,h-.224,w+.598,d+.598,.229,'oak');
 }
 for(let i=0;i<4;i++){
  const f=wall(k,w,d,i),L=(i%2?d:w),u=f.frame(0,-apron,b);
  const n=L<7?2:3;
  if(!i||i===2&&L>=7.65)door(f,0,i?1.15:1.54,i?'cedar':'oak');
  for(const s of sides){
   if(i%2===0||L>4.8)light(f,s*L*.287,.978,min(1.23,L*.202),1.314,i?null:shutters,i===0&&principal);
   if(k.detail){
    f.box(s*(L/2-.042),-.045,.53,.194,.21,b-.49,'walnut');
    if(k.detail>1)for(let q=0;q<4;q++)f.box(s*(L/2-.068),-.139,.665+.523*q,.286,.078,.164,'sandstone');
   }
  }
  if(tall){
   for(let j=0;j<n;j++)light(u,(j-(n-1)/2)*L/n,.66,min(1.03,L/n*.533),1.373,shutters);
   for(let j=0;j<=n;j++){
    const x=(j/n-.5)*L;
    if(k.detail>1)u.box(x,-.033,0,.154,.161,h-b,'walnut');
    else u.face([[x-.077,-.097,0],[x+.077,-.097,0],[x+.077,-.097,h-b],[x-.077,-.097,h-b]],'walnut');
    if(k.detail>1){
     line(u,[x,.182,-.75],[x,-.187,-.129],.154,'oak');
     for(const s of sides)if(j>0&&s<0||j<n&&s>0)line(u,[x,-.046,h-b-.895],[x+s*.753,-.046,h-b-.151],.111,'oak');
    }
   }
   if(k.detail>1)u.box(0,-.074,.463,L+.185,.148,.127,'oak');
  }
 }
 if(principal){
  for(const s of sides)bracketLight(k,s*1.46,-d/2,2.847);
  if(w>6.9)for(const i of [0,2])dormer(wall(k,w,d,i),i?w*.17:-w*.17,.22,h+.33,tile);
 }
 vent(k,w*.31,d*.17,h+.45,rise+.62);
}
// The flower cups all use the same polygon budget as the original flat
// stars. The folded rim changes direction across its width and is softly
// translucent in the sun. Stems end at the raised centre of the corolla.
function flower(k,x,y,z,r,angle,m){
 const f=k.frame(x,y,z,angle);
 const tilt=.804+.338*cos(angle*1.423);
 const rot=(x,y,z)=>[x,y*cos(tilt)-z*sin(tilt),y*sin(tilt)+z*cos(tilt)];
 const point=(a,d,t)=>rot(r*d*sin(a),r*d*cos(a),r*t);
 const normal=(a,b,h=1)=>rot(b*sin(a),b*cos(a),h);
 const tip=rot(0,0,.288*r);
 const tint=['petal',Array.isArray(m)?m[1]:m==='gold'?'#ffc752':'#f1bd77'];
 const pollen=['petal',tint[1]==='#fff4dd'?'#ffae27':'#ffc740'];
 const off=angle*1.31;
 for(let i=0;i<5;i++){
  const a=off+tauFlower*i,e=a+tauFlower,v=(a+e)/2;
  const end=1+.097*sin(v*3.+angle),curl=.38+.104*cos(5.65*v+angle);
  const u=point(a,.247,.143),t=point(e,.247,.143);
  const l=point(v-.52,.867*end,curl),b=point(v,1.108*end,curl+.094),h=point(v+.52,.874*end,curl);
  const n=normal(a,-.627),q=normal(e,-.627);
  const w=normal(v,.276),nl=normal(v+Q,.61),nr=normal(v-Q,.61);
  f.face([u,l,b],tint,[n,nl,w]);
  f.face([u,b,t],tint,[n,w,q]);
  f.face([t,b,h],tint,[q,w,nr]);
  f.face([tip,u,t],pollen,[normal(0,0),normal(a,.78),normal(e,.78)]);
 }
}
const tauFlower=TAU/5;
function flowerPot(k,x,y,z,scale=1,flowers=ruby,mat='clay'){
 if(!k.detail)return;
 const f=k.frame(x,y,z),s=scale;
 if(k.detail===1){
  f.post(0,0,0,.481*s,.205*s,mat,6,.312*s);
  f.post(0,0,.479*s,.219*s,.349*s,leaf,5,.241*s);
  return;
 }
 profile(f,9,[[.205,0],[.292,.393],[.319,.399],[.315,.48],[0,.48,'walnut']].map(([r,v,m])=>[s*r,v*s,m]),mat);
 f.ellipsoid(0,0,.526*s,.361*s,.316*s,.194*s,leaf,6,3);
 for(let i=0;i<8;i++){
  const a=i*2.4,u=.293*sin(a)*s,v=.293*cos(a)*s,b=(.74+.141*sin(i*27.2))*s;
  const tip=[1.514*u,1.515*v,.404*s],root=[0,0,.48*s],stem=[u,v,b];
  for(const t of sides){
   const fold=[1.079*u+.234*v*t,1.079*v-.234*u*t,.605*s];
   f.face([root,fold,stem],t<0?'green':leaf);f.face([stem,fold,tip],'leaves');
  }
  flower(f,u,v,b,.101*s,PI+a,i%3?flowers:linen);
  if(i%2===0){
   const peak=[.52*u,.52*v,b+.077*s];
   f.face([root,[.029*s+peak[0],peak[1],peak[2]-.042*s],peak],leaf);
   flower(f,...peak,.091*s,PI+a+.53,flowers);
  }
 }
}
function planter(k,x,y,s=1,flowers=ruby){
 const z=k.g(x,y);
 k.circle(x,y,.374*s);
 if(!k.detail)return;
 if(k.detail===2){
  k.post(x,y,z-.079,.111,.235*s,'basalt',12);
  urn(k.frame(x,y,z+.03),s,flowers==='gold',flower);return;
 }
 if(k.detail>1)k.post(x,y,z-.07,.129,.275*s,'basalt',7);
 flowerPot(k,x,y,z+(k.detail>1?.048:-.05),s,flowers);
}
function cask(k,x,y,z,s=1,m='oak'){
 const f=k.frame(x,y,z);
 if(k.detail<2){f.post(0,0,0,.947*s,.36*s,m,k.detail?6:4);return}
 const rows=[[.302,0],[.354,.183],[.386,.483],[.354,.769],[.305,.951],[0,.951]];
 profile(f,k.detail>1?10:7,rows.map(([r,h])=>[r*s,h*s]),m);
 if(k.detail>1){
  for(const [r,b,t] of [[.324,.04,.336],[.378,.273,.382],[.382,.61,.378],[.338,.857,.324]]){
   profile(f,10,[[r*s,b*s],[t*s,(b+.068)*s]],'iron');
  }
  f.box(.08*s,0,.951*s,.014*s,.569*s,.012,'walnut');
  f.post(-.127*s,.08*s,.946*s,.041*s,.052*s,'walnut',6);
 }
}
function keg(k,x,y,s=1){
 k.circle(x,y,.384*s);if(k.detail)cask(k,x,y,k.g(x,y)-.039,s);
}
function sack(k,x,y,z,s=1,m='linen',seal=false){
 if(!k.detail)return;
 const f=k.frame(x,y,z);
 if(k.detail===1){f.post(0,0,0,.716*s,.293*s,m,5,.216*s);return}
 profile(f,8,[[.242,-.027],[.338,.184],[.307,.484],[.123,.721],[.101,.776,'rope'],[.168,.884],[0,.851,'rope']].map(([r,h,c])=>[r*s,h*s,c]),m);
 if(seal){
  // The dyed thread runs with the warp and passes through a small lead seal.
  const cloth=dye('linen','#8d4540');
  profile(f,8,[[.331*s,.294*s],[.325*s,.367*s]],cloth);
  diamond(f,0,-.337*s,.349*s,.087*s,.105*s,'brass');
  diamond(f,0,-.344*s,.349*s,.064*s,.077*s,jade);
  line(f,[0,-.114*s,.749*s],[.084*s,-.266*s,.552*s],.028,'rope');
  line(f,[0,-.114*s,.749*s],[-.075*s,-.234*s,.593*s],.027,'rope');
 }
}
function bench(k,x,y,a,w=2.26){
 const f=siteFrame(k,x,y,a,w*.78,.43);
 f.block(0,.042,w,.701);
 if(!k.detail){f.box(0,0,-.057,w,.59,.579,'oak');return}
 for(const s of sides){
  for(const b of sides)upright(f,s*w*.397,b*.212,.451,.127,'iron',.076);
  line(f,[s*w*.397,.21,.369],[s*w*.397,.338,1.105],.092,'iron');
 }
 if(k.detail<2){
  f.box(0,0,.431,w,.59,.091,'oak');f.box(0,.316,.729,w,.085,.32,'cedar');
 }else{
  for(let i=-1;i<=1;i++)f.box(0,i*.205,.431,w,.19,.091,'oak');
  for(let i=0;i<3;i++)f.box(0,.251+.019*i,.686+i*.14,w,.076,.118,'cedar');
  for(const s of sides){
   const u=s*w*.397;
   f.box(u,-.177,.487,.079,.081,.222,'iron');f.box(u,-.006,.682,.105,.59,.086,'oak');
   for(let i=0;i<3;i++)f.rod([u,.172+i*.019,.738+i*.14],[u,.261+i*.019,.738+i*.14],.021,'brass',6);
  }
 }
}
// Wheels lie in the YZ plane. Hubs project through the spokes and iron tyre.
function wheel(k,x,y,z,r,m='oak'){
 const f=k.frame(x,y,z);
 const n=k.detail>1?16:k.detail?10:8;
 for(let i=0;i<n;i++){
  const a=TAU*i/n,b=TAU*(i+1)/n;
  const p=(u,t,v)=>[v,r*sin(u)*t,r*cos(u)*t];
  if(k.detail)for(const s of sides)f.face([p(a,1,.077*s),p(b,1,.077*s),p(b,.846,.077*s),p(a,.846,.077*s)],m);
  else f.face([p(a,1,0),p(b,1,0),p(b,.827,0),p(a,.827,0)],m);
  f.face([p(a,1,-.079),p(b,1,-.079),p(b,1,.079),p(a,1,.079)],'iron');
  if(k.detail>1)f.face([p(a,.846,-.076),p(b,.846,-.076),p(b,.846,.076),p(a,.846,.076)],'walnut');
 }
 for(let i=0;i<(k.detail>1?6:3);i++){
  const a=i*PI/(k.detail>1?6:3),v=sin(a)*r*.928,w=cos(a)*r*.928;
  line(f,[0,-v,-w],[0,v,w],.067,m);
 }
 f.rod([-.148,0,0],[.148,0,0],.147,'oak',8);
 if(k.detail>1)f.rod([-.165,0,0],[.165,0,0],.078,'brass',7);
}
function cart(k,x,y,a,cargo=0){
 const f=siteFrame(k,x,y,a,1.78,1.38);
 f.block(0,.16,2.144,2.346);f.block(0,-1.901,1.314,1.927);
 const axle=.684+(f.g(-.923,0)+f.g(.923,0))/2;
 f.box(0,0,axle-.053,2.07,.181,.152,'walnut');
 f.box(0,.16,axle+.081,1.661,2.244,.162,'oak');
 for(const s of sides){
  wheel(f,s*.95,0,axle,axle-f.g(s*.95,0)+.016,'cedar');
  line(f,[s*.588,.624,axle+.152],[s*.557,-2.827,axle+.393],.098,'walnut');
  upright(f,s*.57,-.819,axle+.155,.11,'oak',.076);
  const rows=k.detail>1?3:1;
  for(let i=0;i<rows;i++){
   f.box(s*(.776+i*.025),.161,axle+.245+i*.182,.099,2.238,.48/rows,'cedar');
   f.box(0,.16+s*1.084,axle+.237+i*.183,1.524,.081,.48/rows,'oak');
  }
  if(k.detail>1)for(const t of [-.811,.218,1.14])line(f,[s*.717,t,axle+.207],[s*.786,t,axle+.882],.095,'walnut');
 }
 for(let i=0;i<3;i++)for(const s of sides){
  if(cargo===1)cask(f,s*.348,i*.63-.469,axle+.241,.812,'wood');
  else sack(f,s*.344,i*.628-.467,axle+.235,1.026+.121*sin(i*3+s));
 }
}
function pennants(k,a,b,sag,tone,count){
 marketSpan(k,a,b,sag,tone,count);
}
// Canvas strips are cut separately. Their curved valances, bound edges
// and alternating colours stay legible from oblique views down the fork.
function canopy(k,w,d,z,fall,m,panels=9){
 const edge=(x,t)=>[x,d*(.5-t),z-fall*t-.194*sin(PI*t)];
 const folds=k.detail>1?4:2;
 for(let i=0;i<panels;i++){
  const a=w*(i/panels-.5),b=w*((i+1)/panels-.5),fabric=i%2?linen:m;
  for(let j=0;j<folds;j++){
   const u=j/folds,v=(j+1)/folds;
   k.face([edge(a,u),edge(b,u),edge(b,v),edge(a,v)],fabric);
  }
  const drop=(t,h)=>[a+(b-a)*t,-d*.5-.037*h,z-fall-h];
  if(!k.detail)k.face([edge(a,1),edge(b,1),drop(1,.187),drop(0,.187)],fabric);
  else k.face([edge(a,1),edge(b,1),drop(1,.13),drop(.794,.211),drop(.5,.233),drop(.206,.211),drop(0,.13)],fabric);
  if(k.detail>1){
   const p=drop(.5,.152);
   diamond(k,p[0],p[1]-.022,p[2]+.052,(b-a)*.115,.057,'gold');
   for(let j=1;j<=folds;j++){
    const l=(j-1)/folds,r=j/folds;
    const stitch=(x,t)=>{const p=edge(x,t);p[2]+=.012;return p};
    k.face([stitch(a,l),stitch(a+.019,l),stitch(a+.019,r),stitch(a,r)],'rope');
   }
  }
 }
 if(k.detail)for(const s of sides)k.box(0,d*.5*s,z-(s<0?fall:0)-.076,w+.137,.093,.098,'walnut');
}
function stall(k,x,y,a,w,tone,goods,slot){
 const f=siteFrame(k,x,y,a,w,1.749);
 const top=3.11;
 f.block(0,-.62,w+.082,.937);
 f.block(0,1.058,w,.441);
 for(const s of sides){
  for(const t of sides)upright(f,s*(w/2-.097),t>0?1.049:-.867,t>0?top:top-.376,.112,'oak',.152);
  if(k.detail){
   line(f,[s*(w/2-.097),1.049,top-.13],[s*(w/2-.097),-.877,top-.545],.093,'walnut');
   line(f,[s*(w/2-.097),1.006,1.92],[s*(w/2-.097),.24,top-.375],.077,'wood');
   f.box(s*(w/2-.18),-.56,.015,.138,.602,.996,'oak');
  }
 }
 canopy(f,w+.56,2.39,top+.035,.55,tone);
 f.box(0,-.597,.122,w,.737,.814,'walnut');
 f.box(0,-.624,.876,w+.186,.939,.099,'oak');
 f.box(0,1.052,.334,w-.14,.378,.96,'cedar');
 marketStallBack(f,w,slot,goods);
 const n=round(w/.914),step=(w-.231)/n;
 f.box(0,-.977,.156,w-.298,.036,.663,tone);
 if(!k.detail)for(const s of sides)upright(f,s*(w/2-.22),1.052,.366,.14);
 inventory(f,slot,()=>{
  for(let i=0;i<n;i++)stallGoods(f,step*(i-(n-1)/2),-.619,.975,(i+goods)%5,step-.062,goods,i);
 });
 if(!k.detail)return;
 for(let i=0;i<n;i++){
  const u=(i-(n-1)/2)*.612;
  if((i+goods)%2)storehouseCask(f,u,1.034,1.294,.551,'cedar',i+goods);
  else inventory(f,slot,()=>storehouseJug(f,u,1.047,1.294,(i+goods)%3));
 }
 if(k.detail>1){
  for(let i=0;i<n;i++){
   const u=step*(i-(n-1)/2);
   diamond(f,u,-1.004,.489,.235,.27,'gold');
   diamond(f,u,-1.014,.489,.155,.19,linen);
  }
  for(const s of sides)f.box(0,-1.002,.47+.278*s,w-.26,.041,.032,'gold');
  inventory(f,slot,()=>lantern(f,w*.372,-.898,2.689,.659),true);
  // In the stall, hanging strings leave the middle open to the seller.
 }
 inventory(f,slot,()=>{
  for(let j=0;j<2;j++)marketBraid(f,-w*.379+j*.263,-1.145,2.584,!!((goods+j)%2),slot,j);
 });
}
function scales(k,x,y,z){
 if(!k.detail)return;
 const f=k.frame(x,y,z);
 f.box(0,0,0,.539,.34,.105,'oak');
 f.post(0,0,.086,.87,.048,'brass',7);
 f.box(0,0,.852,1.03,.068,.058,'brass');
 for(const i of sides){
  const t=f.frame(.461*i,0,.241);
  profile(t,8,[[0,0],[.141,0],[.227,.094],[0,.096]],'brass');
  for(let j=0;j<3;j++)line(t,[.219*cos(TAU*j/3),.219*sin(TAU*j/3),.097],[0,0,.612],.014,'iron');
 }
}
function exchange(k){
 // Open colonnade on the green between the north and east roads.
 const f=siteFrame(k,9.55,18.48,.475,7.56,5.91);
 const width=7.05,d=5.41,H=5.88,step=width/3;
 f.block(0,1.679,7.653,2.877);
 foot(f.frame(0,1.567,0),7.38,2.545,.493,'basalt');
 f.box(0,1.582,.438,7.32,2.539,4.38,ochre);
 f.box(0,0,4.759,7.469,5.839,1.166,cream);
 roof(f,8.452,6.79,H,2.376,jade,2.938);
 const rear=wall(f,7.32,5.704,2);
 door(rear,0,1.658,'walnut',2.122);
 for(const s of sides){
  light(rear,s*2.159,1.147,1.402,1.727,ruby,true);
  light(f.frame(s*3.663,1.558,0,-s*Q),0,1.153,1.112,1.808,null,true);
 }
 for(let i=0;i<4;i++){
  const x=(i-1.5)*step,z=f.g(x,-d/2);
  f.block(x,-d/2,.657,.663);
  f.post(x,-d/2,z-.127,.824-z,.383,'basalt',k.detail===2?8:5,.326);
  f.post(x,-d/2,.652,3.001,.236,salt,k.detail===2?10:5,.185);
  if(k.detail){
   for(const j of k.detail>1?[.66,.804,3.348,3.537]:[.66,3.537])f.post(x,-d/2,j,.129,.309,'sandstone',k.detail>1?8:6);
   f.box(x,-d/2,3.598,.6,.64,.158,'limestone');
  }
  if(i<3){
   arch(f.frame(x+step/2,-2.966,3.719),.958,.831,step/2-.958,.521,salt,1.147,'sandstone',11);
   if(k.detail>1){
    const light=()=>lantern(f,x+step/2,-2.732,4.486,1.213);
    if(i===1)light();else inventory(f,3,light,true);
   }
  }
 }
 for(const s of sides){
  arch(f.frame(s*3.733,-1.148,3.719,-s*Q),1.346,.814,.218,.483,salt,1.147,'sandstone',11);
  if(k.detail)line(f,[s*3.526,-2.65,3.698],[s*3.526,.338,3.698],.121,'oak');
 }
 for(let i=0;i<4;i++){
  const side=wall(f,7.465,5.837,i),l=i%2?5.84:7.474;
  {
   side.box(0,-.044,4.781,l+.121,.192,.215,'sandstone');
   side.box(0,-.043,5.091,l+.034,.117,.404,jade);
   side.box(0,-.092,5.594,l+.223,.193,.183,'limestone');
   if(k.detail)for(let j=-4;j<=4;j++)diamond(side,j*l/9,-.11,5.296,.181,.148,'gold');
   if(k.detail>1)for(let j=-6;j<=6;j++)side.box(j*l/13,-.216,5.691,.173,.459,.181,'sandstone');
  }
 }
 for(const s of sides){
  const a=f.frame(s*1.992,.247,0);
  a.box(0,-.161,.596,2.91,.442,2.149,'walnut');
  a.block(0,-.415,3.021,1.055);
  a.box(0,-.588,-.02,2.929,.673,.942,'wood');
  a.box(0,-.554,.907,3.01,.81,.115,'oak');
  if(k.detail){
   for(const z of [1.73,2.534]){
    a.box(0,-.429,z,2.969,.536,.077,'cedar');
    for(const t of [-1.37,-.688,.675,1.36]){
     a.box(t,-.391,z-.19,.052,.043,.198,'walnut');
     a.box(t,-.506,z-.033,.053,.287,.035,'walnut');
     a.beam([t,-.397,z-.167],[t,-.605,z-.028],.041,.039,'oak');
     if(k.detail===2)a.rod([t,-.403,z-.162],[t,-.424,z-.162],.009,'brass',7,.006);
    }
   }
   inventory(a,3,()=>{
    if(s<0)scales(a,0,-.659,1.02);
    else exchangeLots(a);
    marketExchangeStock(a,s);
   });
  }
 }
 {
  marketExchangeNotice(f);
  const g=f.frame(0,-2.93,H);
  g.face([[-1.651,-.058,0],[1.651,-.058,0],[0,-.058,1.22]],cream);
  for(const s of sides)line(g,[s*1.75,-.094,-.022],[0,-.094,1.224],.163,'sandstone');
  rose(g.frame(0,-.116,.411),.372);
 }
}
function belfry(k){
 const a=siteFrame(k,-6.46,22.3,-.279,2.85,2.85);
 a.block(0,0,2.958,2.958);
 foot(a,2.945,2.945,.672);
 marketBell(a);
}
function market(k){
 const baker=siteFrame(k,-14.116,-1.16,-1.128,9.334,6.488);
 house(baker,9.334,6.488,5.928,ochre,'roof',.0,jade);
 const pastry=siteFrame(k,15.531,-6.74,1.065,7.794,5.421);
 house(pastry,7.794,5.421,5.481,dye('plaster','#cd7960'),ink,2.694,ruby,false);
 belfry(k);
 exchange(k);
 stall(k,-7.32,-6.03,-1.204,4.382,ruby,0,0);
 stall(k,8.76,-3.853,1.082,4.226,jade,3,1);
 stall(k,-14.668,8.041,-.937,3.251,dye('linen','#d28c32'),2,2);
 cart(k,8.067,-15.112,.477,1);
 bench(k,-6.64,-13.613,-1.483,2.86);
 for(const [x,y,s,m] of [[-5.579,-8.839,1.642,ruby],[6.841,-1.312,1.481,'gold'],[-8.458,.519,1.761,ruby],[11.261,1.134,1.233,'gold'],[7.387,12.576,1.72,ruby],[-6.849,20.009,1.017,ruby],[-6.793,-15.938,1.286,'gold']])planter(k,x,y,s,m);
 keg(k,-9.366,-8.863);keg(k,-10.069,-9.303,.827);keg(k,11.01,-.087,.966);
 // The three drapes pick up the three boards of the existing road sign.
 // Tie cleanly into exterior eave brackets, the belfry piers, and the right banner mast.
 marketPennants(k);
}


// The cloth is laced to the trailing edge of each spar. Giving the sail a
// little camber keeps the linen visible even from the sides of the mill.
function sails(k){
 const rotor=k.spin(0,-5.796,12.114,'y',.281);
 rotor.rod([0,.498,0],[0,-.551,0],.586,'walnut',12,.468);
 rotor.rod([0,-.51,0],[0,-.619,0],.397,'brass',10,.368);
 if(k.detail)rose(rotor.frame(0,-.626,0),.332,jade,true);
 for(let i=0;i<4;i++){
  const a=.522+i*Q,c=cos(a),s=sin(a);
  const at=(u,r,v=0)=>[r*s+c*u,v,r*c-s*u];
  const cloth=(r,t)=>at(.089+(.593+.121*r)*t,r,-.045-.226*t-.126*sin(PI*t));
  rotor.rod(at(0,.302),at(0,7.846),.215,'walnut',6,.098);
  const rows=k.detail?[1.635,2.063,2.228,3.033,3.837,4.642,5.446,6.251,6.568,6.742,7.429]:[1.635,2.063,6.251,6.568,7.429];
  const cols=k.detail>1?4:1;
  for(let j=1;j<rows.length;j++){
   const b=rows[j],e=rows[j-1];
   for(let p=0;p<cols;p++){
    const l=p/cols,t=(p+1)/cols;
    const A=cloth(e,l),B=cloth(b,l),C=cloth(b,t),D=cloth(e,t);
    const m=j===1||j===(k.detail?8:3)?ruby:k.detail&&(j===2||j===9)?straw:linen;
    rotor.face([A,B,C],m);rotor.face([A,C,D],m);
   }
  }
  if(k.detail){
   line(rotor,at(.694,1.241,-.293),at(1.688,7.688,-.293),.095,'oak');
   line(rotor,at(-.245,1.54,.027),at(-.245,7.745,.027),.077,'cedar');
   for(let j=0;j<=10;j+=(k.detail===2?1:2)){
    const r=1.543+j*.615;
    line(rotor,at(-.303,r,.055),at(.763+.121*r,r,-.275),.064,'wood');
    if(k.detail>1){
     line(rotor,at(.109,r,-.026),at(.707+.121*r,r,-.353),.029,'rope');
     rotor.rod(at(0,r-.049),at(0,r+.034),.219-.013*r,j%2?'rope':'iron',7);
    }
   }
   if(k.detail>1){
    for(const r of [1.057,1.272,7.654])rotor.rod(at(0,r),at(0,r+.106),r>5?.124:.226,'brass',8);
    line(rotor,at(0,.63),at(.883,1.721,-.236),.111,'oak');
    line(rotor,at(0,6.774),at(1.686,7.749,-.276),.074,'oak');
   }
  }
 }
}
function mill(k){
 k.circle(0,0,4.365);
 const n=k.detail===2?20:k.detail?16:10;
 // The drystone base flares out below the whitened tower. Its gallery
 // is behind the turning plane and is carried on paired radial braces.
 profile(k,n,[[4.276,-.78],[4.238,.526],[4.03,.814],[3.879,2.327],[3.832,2.489,'sandstone'],
  [3.579,4.225,cream],[3.476,4.647,'brick'],[2.735,10.785,cream],[2.741,11.156,'oak'],[2.809,12.825,'cedar'],[0,12.826,'walnut']],'basalt',PI/n);
 profile(k,n,[[3.46,4.245],[5.021,4.245],[5.017,4.512,'cedar'],[3.441,4.512]],'oak',PI/n);
 profile(k,n,[[2.753,12.669],[3.492,12.884],[3.528,13.032,'copper']],'walnut',PI/n);
 cupola(k,13.031,3.518,3.038,ink,k.detail?14:9);
 k.rod([0,-2.47,12.114],[0,-5.69,12.114],.352,'oak',10,.31);
 if(k.detail){
  for(const z of [.531,2.379,7.411,10.676]){
   const r=z<1?4.293:z<3?3.983:z<8?3.249:2.819;
   profile(k,n,[[r-.13,z-.061],[r,z],[r,z+.155],[r-.15,z+.23]],z<3?'limestone':'brick',PI/n);
  }
  for(let j=0;j<20;j++){
   const f=k.frame(0,0,0,j*TAU/20),a=TAU/20;
   const m=j%5===0?'cedar':'walnut';
   if(k.detail>1||j%2===0)line(f,[0,-3.783,2.674],[0,-4.899,4.291],.188,m);
   f.box(0,-4.919,4.451,.126,.127,1.036,'oak');
   line(f,[0,-4.916,5.427],[-sin(a)*4.916,-cos(a)*4.916,5.427],.118,m);
   if(k.detail>1){
    line(f,[0,-4.916,4.648],[-sin(a)*4.916,-cos(a)*4.916,4.648],.079,'oak');
    for(let q=1;q<=3;q++){
     const t=q*a/4;f.box(-sin(t)*4.878,-cos(t)*4.878,4.602,.061,.061,.793,'cedar');
    }
    f.box(0,-4.92,5.408,.166,.166,.101,'brass');
    f.box(0,-2.76,11.059,.167,.235,1.646,m);
    line(f,[0,-2.769,12.135],[0,-3.341,12.888],.126,'oak');
   }
   if(j%4===0){
    const g=f.frame(0,-3.441,4.497);
    g.box(0,.142,.083,1.435,.438,2.351,cream);
    if(!j)door(g,0,1.324,'cedar',1.847,false);
    else light(g,0,.541,1.015,1.282,jade,true);
   }
   if(j%4===2){
    const g=f.frame(0,-3.117,7.68);
    g.box(0,.185,.33,1.414,.482,1.867,cream);
    light(g,0,.471,.835,1.161,null,true);
   }
  }
  for(const y of [-2.85,-4.786,-5.303])k.rod([0,y,12.114],[0,y-.167,12.114],.391,'iron',10);
  for(const s of sides)bracketLight(k,s*1.62,-3.73,2.568);
 }
 for(let i=0;i<4;i++){
  const f=k.frame(0,0,0,Q*i),a=f.frame(0,-4.172,0);
  a.block(0,0,2.983,.749);
  a.box(0,.403,-.286,2.543,.888,2.987,'sandstone');
  a.box(0,.469,2.632,2.767,1.255,.157,'limestone');
  if(i%2===0)door(a,0,1.783,'oak',2.021);
  else light(a,0,.898,1.481,1.117,jade,true);
 }
 sails(k);
}
function rail(k,coords,style='oak',height=1.324,spacing=2.523){
 // Use the individual ground readings even on the short bays of the fence.
 const points=[coords[0]];
 for(let i=1;i<coords.length;i++){
  const [x,y]=coords[i-1],[u,v]=coords[i],n=ceil(hypot(x-u,y-v)/spacing);
  if(!k.detail)k.beam([x,y,k.g(x,y)+height*.729],[u,v,k.g(u,v)+height*.729],.126,.17,style);
  for(let j=1;j<=n;j++)points.push([x+(u-x)*j/n,y+(v-y)*j/n]);
 }
 for(let i=0;i<points.length;i++){
  const [x,y]=points[i],z=k.g(x,y);
  if(k.detail||!i||i===points.length-1)k.box(x,y,z-.155,.177,.177,height+.155,style);
  else upright(k,x,y,z+height,.176,style);
  if(k.detail>1){
   k.box(x,y,z+height-.148,.203,.203,.078,'iron');
   k.post(x,y,z+height-.018,.129,.153,'sandstone',4,.043);
  }
  if(!i)continue;
  const [a,b]=points[i-1],h=k.g(a,b),t=atan2(x-a,y-b);
  k.block((a+x)*.5,(b+y)*.5,.245,hypot(x-a,y-b)+.18,t);
  if(!k.detail)k.face([[a,b,h+.269*height],[x,y,z+.269*height],[x,y,z+.387*height],[a,b,h+.387*height]],style);
  if(k.detail)for(const u of [.326,.765])k.beam([a,b,h+u*height],[x,y,z+u*height],.094,.143,style);
  if(k.detail>1&&i%2===1)k.beam([a,b,h+.33*height],[x,y,z+.768*height],.085,.103,'cedar');
 }
}
function leanTo(k,w,d,h,tile){
 for(const s of sides)for(const t of sides){
  const x=s*w/2,y=t*d/2;
  k.block(x,y,.419,.419);
  upright(k,x,y,h,.228,'oak',.336);
  if(k.detail){
   line(k,[x,y,h-.993],[x-s*.987,y,h-.091],.166,'cedar');
   line(k,[x,y,h-.819],[x,y-t*.824,h-.091],.147,'walnut');
   if(k.detail>1){
    k.box(x,y,h-.333,.269,.269,.085,'iron');
    k.box(x,y,.518,.251,.251,.081,'iron');
   }
  }
 }
 for(const t of sides){
  k.box(0,t*d/2,h-.214,w+.632,.234,.23,'walnut');
  k.box(t*w/2,0,h-.214,.239,d+.596,.236,'oak');
 }
 roof(k,w+.994,d+1.112,h,d*.387,tile,.0,dye('wood','#b57e50'));
}
function flourShed(k){
 const f=siteFrame(k,13.621,-7.91,1.326,7.082,4.262);
 leanTo(f,7.082,4.262,3.76,'roof');
 f.block(0,1.476,6.925,1.362);
 flourShedFoundation(f);
 f.box(0,2.086,.08,7.189,.116,3.559,'wood');
 f.box(0,1.525,.131,6.903,1.271,.334,'oak');
 f.box(0,1.588,1.507,7.045,1.037,.128,'cedar');
 for(const s of sides){
  f.block(s*3.541,.095,.202,4.17);
  for(const z of [.548,1.201])f.box(s*3.531,0,z,.152,4.172,.223,'oak');
  if(k.detail){
   line(f,[s*3.531,-2.114,.518],[s*3.531,2.11,1.288],.141,'walnut');
   lantern(f,s*2.621,-2.132,3.539);
  }
 }
 if(k.detail){
  flourShedBags(f);
  for(let j=-3;j<=3;j++){
   const x=j*.904;
   if(j<1)cask(f,x,1.55,1.637,.907+.127*cos(2.113*j));
   if(k.detail>1)f.box(x,1.993,.167,.125,.231,3.272,'walnut');
  }
 }
}
function millstone(k,x,y,r,angle){
 const z=k.g(x,y)+r-.098;
 const f=k.frame(x,y,z,angle);f.block(0,0,r*2,.822);
 if(k.detail>1){
  for(const s of sides){
   const u=s*.429*r;
   upright(f,u,-.308,-.491*r,.111,'oak',-.711*r);
   upright(f,u,.309,-.491*r,.111,'oak',-.711*r);
   f.box(u,0,-.931*r,.237,.826,.168,'oak');
   f.box(u,0,-.857*r,.128,.862,.064,'iron');
  }
 }
 const n=k.detail>1?22:k.detail?10:7;
 const p=(i,t,y)=>[sin(i*TAU/n)*r*t,y,cos(i*TAU/n)*r*t];
 for(let i=0;i<n;i++){
  for(const s of sides){
   const v=.221*s;
   f.face([p(i,.199,v),p(i,1,v),p(i+1,1,v),p(i+1,.199,v)],'limestone');
   if(k.detail>1)f.face([p(i,.318,v*1.046),p(i+.599,.897,v*1.046),p(i+.702,.897,v*1.046),p(i+.044,.318,v*1.046)],'sandstone');
  }
  for(const t of [.199,1])f.face([p(i,t,-.222),p(i,t,.222),p(i+1,t,.222),p(i+1,t,-.222)],'basalt');
 }
}
function windmill(k){
 mill(siteFrame(k,12.254,8.538,.551,8.37,8.37));
 flourShed(k);
 const home=siteFrame(k,-11.891,4.671,-1.115,9.861,6.466);
 house(home,9.861,6.466,5.608,dye('plaster','#e6b37d'),'roof',.0,'green');
 if(k.detail)canopy(home.frame(0,-4.142,0),4.18,1.661,2.989,.417,'green',9);
 for(const s of sides){
  const a=home.frame(s*1.981,-4.716,0);a.block(0,0,.236,.245);
  upright(a,0,0,2.585,.119,'oak',.179);
 }
 cart(k,-7.345,-5.659,-.294);
 millstone(k,6.917,1.437,.951,1.044);
 millstone(k,7.312,3.573,.756,1.249);
 for(const [x,y,s] of [[7.416,-2.661,1.37],[-6.269,6.287,1.65],[-7.84,.155,1.21],[10.572,14.101,1.312]])planter(k,x,y,s,'gold');
 keg(k,9.81,-5.909,1.174);keg(k,9.613,-6.858,.952);
 for(const [x,y,s] of [[8.287,-4.77,1.25],[9.154,-4.646,1.095],[8.856,-3.938,.981]])k.circle(x,y,.36*s);
 flourYardBags(k);
 rail(k,[[-7.961,11.86],[-9.382,16.28],[-13.614,17.102],[-17.747,14.073],[-18.637,9.586]],'oak',1.167);
 rail(k,[[9.746,-13.953],[14.269,-14.311],[17.351,-12.741],[18.624,-8.901]],'cedar',1.16);
}

// Ibex carved from the quarry stone. A raised foreleg rests on a ledge of
// uncut rock. The ridges on each pair of horns catch the low afternoon sun.
function ibex(f){
 const m=dye('limestone','#ead7b4'),shade=dye('sandstone','#c0a77e');
 const n=f.detail>1?10:6,b=f.detail>1?6:3;
 const bulk=(x,y,z,w,d,h,c=m)=>f.ellipsoid(x,y,z,w,d,h,c,n,b);
 const limb=(a,b,r,t,c=m)=>f.rod(a,b,r,c,f.detail>1?7:5,t);
 bulk(0,.067,1.433,.491,1.056,.648);
 bulk(0,-.588,1.529,.487,.597,.719);
 bulk(0,.652,1.481,.479,.588,.59);
 limb([0,-.641,1.662],[0,-1.116,2.431],.502,.334);
 bulk(0,-1.193,2.444,.382,.44,.438);
 limb([0,-1.336,2.524],[0,-1.863,2.211],.33,.202);
 limb([0,1.031,1.661],[0,1.444,2.003],.184,.047);
 f.box(.291,-1.091,0,.608,.53,.446,'basalt');
 for(const s of sides){
  const x=s*.276;
  const heel=s>0?.446:0,step=s>0?-1.089:-.809;
  limb([x,.668,1.552],[x,.354,.948],.249,.176);
  limb([x,.354,.948],[x,.865,.532],.167,.093,shade);
  limb([x,.862,.554],[x,.793,.117],.117,.078);
  limb([x,-.644,1.602],[x,step-.075,.806+heel*.669],.207,.105);
  limb([x,step-.075,.833+heel*.669],[x,step,.118+heel],.129,.078);
  for(const [y,z] of [[.759,0],[step-.049,heel]])limb([x,y,z+.012],[x,y+.052,z+.173],.137,.099,'basalt');
  limb([s*.26,-1.132,2.548],[s*.701,-1.05,2.731],.154,.019);
  if(f.detail>1){
   bulk(.335*s,-1.395,2.54,.049,.073,.083,night);
   bulk(.36*s,-1.431,2.568,.029,.038,.033,'gold');
   bulk(.122*s,-1.878,2.317,.045,.019,.036,'basalt');
   limb([s*.092,-1.666,2.159],[s*.035,-1.518,1.838],.115,.03,shade);
   limb([s*.364,-1.51,2.648],[s*.306,-1.113,2.707],.057,.091);
  }
  const horn=t=>[s*(.216+.492*t),-1.183+1.565*(1-cos(t*2.152))*.709,2.693+sin(2.594*t)*1.29-.152*t];
  const count=f.detail===2?13:5,R=t=>.187*(1-t)+.021;
  for(let j=0;j<count;j++){
   const u=j/count,v=(j+1)/count;
   limb(horn(u),horn(v),R(u),R(v),'brass');
   if(f.detail>1&&j<count-1)limb(horn(u),horn(u+.024),R(u)+.018,R(u+.024)+.011,'gold');
  }
 }
}
function stoneLamp(k,x,y,h=3.36){
 const f=siteFrame(k,x,y,0,1.14,1.14);
 f.circle(0,0,.676);
 const n=k.detail===2?8:k.detail?6:4;
 f.post(0,0,-.574,1.016,.643,'basalt',n,.585);
 f.post(0,0,.395,h-.47,.328,'limestone',n,.213);
 profile(f,n,[[.223,h-.273],[.444,h-.051],[.456,h+.111,'copper'],[.349,h+.213],
  [.364,h+.819,honey],[.563,h+.891],[.119,h+1.265,'verdigris'],[0,h+1.451,'gold']],'iron');
 if(k.detail){
  for(const z of [.417,.601,h-.544,h-.381])f.post(0,0,z,.102,z<1?.452:.308,'sandstone',8);
  if(k.detail>1)for(let i=0;i<8;i++){
   const a=TAU*i/8;
   f.post(.362*sin(a),-.362*cos(a),h+.151,.672,.024,'brass',5);
   f.post(.328*sin(a),-.328*cos(a),.742,.371,.055,'brass',5,.018);
  }
 }
}
function compass(k){
 // A pierced astrolabe supported at the four cardinal points, with the
 // hammered sun and the enamel backing fitted on both sides of the ring.
 const n=k.detail===2?36:k.detail?18:12;
 const p=(a,r,v)=>[sin(a)*r,v,cos(a)*r];
 for(let j=0;j<n;j++){
  const a=TAU*j/n,b=TAU*(j+1)/n;
  for(const s of sides){
   const y=s*.25;
   k.face([p(a,2.006,y),p(b,2.006,y),p(b,2.317,y),p(a,2.317,y)],k.detail&&j%3===1?'sandstone':salt);
   if(k.detail)k.face([p(a,1.949,y),p(b,1.949,y),p(b,2.058,y*1.233),p(a,2.058,y*1.233)],'brass');
  }
  for(const r of [2.006,2.317])k.face([p(a,r,-.25),p(b,r,-.25),p(b,r,.25),p(a,r,.25)],'limestone');
 }
 k.rod([0,-.185,0],[0,.185,0],1.223,jade,k.detail?20:10);
 for(const i of [0,1])rose(k.frame(0,i?.198:-.198,0,i*PI),1.226,jade,true);
 const count=k.detail?16:8;
 for(let j=0;j<count;j++){
  const a=j*TAU/count;
  line(k,p(a,1.13,0),p(a,2.098,0),j%2?.069:.122,'brass');
  if(k.detail>1){
   const [x,y,z]=p(a,j%2?1.764:1.491,0);
   k.ellipsoid(x,y,z,.118,.122,.114,'gold',6,3);
   for(const s of sides)line(k,p(a+s*.158,1.199,0),p(a,1.769,0),.038,'copper');
  }
 }
}
function gateTower(k,s){
 const f=k.frame(s*7.65,0,0);
 f.block(0,0,4.31,6.221);
 foot(f,4.222,6.112,1.549,'basalt');
 f.box(0,0,1.447,3.777,5.69,10.613,'sandstone');
 f.box(0,0,11.692,4.475,6.392,.468,'limestone');
 f.box(0,0,12.124,4.081,5.979,.936,ink);
 roof(f.frame(0,0,0,Q),6.451,4.506,12.994,1.873,jade,1.974);
 for(const g of sides){
  const face=f.frame(0,g*2.833,0,g>0?PI:0);
  if(f.detail){
   face.box(0,-.124,6.963,2.218,.222,4.224,ink);
   for(const i of sides){
    const x=i*1.57;
    face.post(x,-.037,1.426,9.931,.314,salt,f.detail>1?8:6,.252);
    for(const z of [1.461,5.378,5.779,11.078])face.post(x,-.037,z,.244,.421,'sandstone',f.detail>1?8:6);
    if(f.detail>1){
     for(const u of [-1,0,1])face.post(x+.116*u,-.288,6.027,5.094,.048,'limestone',6);
     face.box(i*1.048,-.246,6.952,.095,.094,4.24,'brass');
    }
   }
   rose(face.frame(0,-.256,9.744),.858);
   if(f.detail>1){
    for(const sign of sides)for(let j=0;j<3;j++){
     const y=-.265-j*.014,z=7.121+j*.4;
     face.face([[0,y,z],[sign*.857,y,z+.534],[sign*.857,y,z+.71],[0,y,z+.264]],j===1?'copper':'gold');
    }
    for(let j=-3;j<=3;j++)face.box(j*.568,-.138,11.363,.313,.492,.328,'limestone');
   }
  }
 }
 for(const i of [1,3]){
  const g=wall(f,3.777,5.69,i);
  if(f.detail)for(const j of sides){
   light(g,1.328*j,7.306,.789,2.001,null,true);
   g.box(2.523*j,-.068,1.398,.424,.368,9.999,'limestone');
  }
 }
 if(f.detail)for(const z of [1.22,1.711,5.414,5.879,11.19,12.129,12.73]){
  const d=z>11?.474:0;
  f.box(0,0,z,4.093+d,6.061+d,.191,z===5.879||z>12?'brass':'limestone');
 }
 // The forecourt plinth and figure have a broad enough base to be read
 // separately from the darker masonry of the tower behind them.
 const pl=f.frame(0,-4.524,0,s*.37);
 pl.block(0,0,3.486,3.874);
 foot(pl,3.415,3.82,1.436);
 pl.box(0,0,1.298,2.883,3.299,2.209,'sandstone');
 pl.box(0,0,3.397,3.267,3.736,.405,salt);
 if(f.detail){
  for(const h of [1.362,1.583,3.206,3.59])pl.box(0,0,h,3.387,3.767,.157,h<3?'limestone':'basalt');
  for(let i=0;i<4;i++){
   if(f.detail===1&&i!==0)continue;
   const g=wall(pl,2.886,3.3,i);g.box(0,-.05,1.85,1.16,.147,1.167,jade);
   rose(g.frame(0,-.129,2.431),.491);
  }
  ibex(pl.frame(0,.095,3.792,s*.23));
 }else{
  pl.ellipsoid(0,0,5.356,.512,1.036,.777,salt,6,3);
  pl.rod([0,.563,3.758],[0,.531,5.17],.262,'limestone',5);
  pl.rod([0,-.67,3.766],[0,-1.024,6.414],.31,'limestone',5);
  pl.rod([0,-1.024,6.326],[0,-.515,7.584],.172,'brass',5,.044);
 }
 stoneLamp(f,.0,4.407,4.011);
}
// Inlaid panels use the same chord endpoints as the 25 stones of the
// intrados. A tangent approximation would intersect the arch near the piers.
function vault(k,r,h,z){
 for(let j=0;j<25;j++){
  const a=PI*j/25,b=PI*(j+1)/25,mid=(a+b)/2;
  const p=(t,v,inset)=>[r*((1-t)*cos(a)+t*cos(b))-inset*cos(mid),v,z+h*((1-t)*sin(a)+t*sin(b))-inset*sin(mid)];
  for(const y of [-1.374,0,1.374]){
   const panel=(d,w,B,m)=>k.face([p(.5-d,y-w,B),p(.5+d,y-w,B),p(.5+d,y+w,B),p(.5-d,y+w,B)],m);
   panel(.407,.607,.01,'sandstone');
   panel(.324,.556,.025,j%2?'limestone':'basalt');
   if(j%2===0){
    k.face([p(.199,y,.037),p(.5,y-.439,.037),p(.801,y,.037),p(.5,y+.439,.037)],'brass');
    k.face([p(.328,y,.045),p(.5,y-.341,.045),p(.672,y,.045),p(.5,y+.341,.045)],jade);
    if(!y)k.rod(p(.5,0,.04),p(.5,0,.116),.082,'gold',6,.041);
   }
  }
  for(const v of [-2.139,-.693,.693,2.139])line(k,p(0,v,0),p(1,v,0),.082,v<0?'copper':'brass');
 }
}
// Roughed-out blocks beside the road are still in their timber slings.
// Narrow wedge slots show where the next piece will split off the face.
function stoneWork(f,m,h,packed){
 const top=h+(packed?.651:0);
 foot(f,1.409,2.244,h,m);
 if(packed)f.box(0,0,h-.03,1.319,2.094,.681,'basalt');
 if(f.detail!==2)return;
 for(const side of sides){
  const x=.377*side;
  f.box(x,0,top-.013,.083,2.284,.082,'rope');
  for(const t of sides){
   f.box(x,t*1.126,.088,.079,.083,top-.041,'rope');
   f.box(x,t*1.137,.43,.137,.139,.137,'oak');
  }
 }
 for(let i=0;i<4;i++){
  const a=wall(f,1.409,2.244,i);
  for(let j=-2;j<=2;j++){
   const x=j*(i%2?.373:.215),z=h-.224+.014*sin(j*7.19+i);
   a.box(x,-.016,z,.061,.047,.164,'basalt');
   a.box(x,-.023,z+.117,.077,.064,.059,'sandstone');
  }
  for(const u of sides){
   const x=u*(i%2?.801:.491);
   a.face([[x,-.012,h-.026],[x+.095*u,-.014,h-.266],[x+.159*u,-.013,h-.007]],dye('limestone','#b59e80'));
  }
 }
}
function cut(k){
 const r=5.363,h=4.32,t=1.025,z=5.92;
 arch(k.frame(0,-2.284,z),r,h,t,4.568,'limestone',5.89,'sandstone',25);
 if(k.detail>1)vault(k,r,h,z);
 // Massive spring blocks, alternating dressed stone and a copper drip
 // edge. The clear span remains over ten metres wide across the road.
 for(const s of sides){
  const a=k.frame(s*5.908,0,0);
  a.block(0,0,1.481,4.95);
  foot(a,1.481,4.906,1.336);
  a.box(0,0,1.203,1.093,4.573,4.73,'limestone');
  for(const b of [1.261,5.543,5.862])a.box(0,0,b,1.465,4.902,.207,'sandstone');
  if(k.detail)for(let j=0;j<4;j++){
   const v=-1.894+1.248*j;
   a.post(-s*.479,v,1.301,4.386,.198,'sandstone',8,.162);
   if(k.detail>1)for(const d of [1.382,5.354])a.post(-s*.479,v,d,.193,.258,'brass',8);
  }
  gateTower(k,s);
 }
 k.box(0,0,11.693,12.731,4.912,.411,'sandstone');
 k.box(0,0,12.007,12.807,5.067,.238,salt);
 k.box(0,0,12.216,3.877,1.301,.498,'sandstone');
 k.box(0,0,12.617,3.214,1.492,.297,'limestone');
 compass(k.frame(0,0,14.941));
 for(const s of sides){
  const f=k.frame(0,s*2.313,0,s<0?0:PI);
  if(k.detail){
   arch(f.frame(0,-.157,z),r-.046,h-.046,.212,.189,ink,0,'sandstone',25);
   arch(f.frame(0,-.104,z),r+.862,h+.862,.221,.142,'sandstone',0,salt,25);
   f.box(0,-.183,10.079,.861,.516,1.673,'sandstone');
   rose(f.frame(0,-.479,11.013),.584);
   for(const j of sides){
    f.box(j*4.571,-.137,11.562,2.885,.292,.192,'sandstone');
    if(k.detail>1)for(let i=0;i<3;i++)diamond(f,j*(4.148+i*.647),-.017,10.862-i*.222,.212,.343,jade);
   }
   for(let i=-8;i<=8;i++){
    const x=i*.686;
    f.box(x,.426,12.219,.293,.297,.677,'limestone');
    if(k.detail>1)f.post(x,.426,12.843,.191,.276,'copper',4,.076);
   }
   f.box(0,.425,12.72,12.733,.389,.173,'sandstone');
  }
 }
 if(k.detail)for(const j of sides){
  for(const b of [-1,1]){
   const a=k.frame(j*4.276,b*1.608,0);
   a.post(0,0,7.306,1.355,.044,'iron',6);
   lantern(a,0,0,7.418,1.993);
  }
  for(const d of [-1,1]){
   const a=k.frame(j*3.697,d*.336,12.249);
   line(a,[-j*1.975,0,.809],[j*2.435,0,1.721],.186,'brass');
   for(let i=0;i<5;i++){
    const x=j*(i*.8-1.455);
    a.box(x,0,0,.224,.314,.92+.164*i,'sandstone');
   }
  }
 }
 // Traces of the working quarry disappear into the banks. Each block
 // has a separate toe, and the cap falls in steps towards the exposed end.
 for(const s of sides){
  for(let j=0;j<4;j++){
   const f=siteFrame(k,s*(10.907+2.187*j),.269+j*.697,-s*.309,2.36,2.46),top=6.627-j*1.684;
   f.block(0,0,2.608,2.767);
   foot(f,2.528,2.683,top,j%2?'sandstone':'basalt');
   f.box(0,0,top,2.731,2.841,.353,'limestone');
   if(k.detail>1)for(let i=1;i<=(top+1.013)/.812;i++)f.box(0,-1.355,top-.765*i,2.472,.105,.089,'basalt');
  }
  stoneLamp(k,s*7.303,-12.265,2.884);
  bench(k,s*8.312,8.683,s*1.278,3.078);
  for(let j=0;j<3;j++){
   const f=siteFrame(k,s*(10.362+j*1.545),-8.117+j*.474,s*.152,1.397,2.218);
   f.block(0,0,1.438,2.296);
   stoneWork(f,j===1?'limestone':'sandstone',1.121+j*.118+s*.069,j===1);
  }
 }
}

// A chestnut nose-deep in the manger, and a smaller grey at the loose box.
// Legs follow the ground separately so the four hooves meet a sloping yard.
function horse(k,x,y,a,bay=true){
 const f=k.frame(x,y,k.g(x,y),a),s=bay?1:.883;
 f.block(0,.044*s,.851*s,2.493*s);
 f.block(0,-1.555*s,.611*s,1.118*s);
 if(bay)f.block(0,-1.804,1.193,.778);
 // The bay's lips are in the hay of the manger built below. The grey
 // has turned from the loose box towards the gate.
 stockhorse(f,bay?{coat:'#a4512c',mane:'#422e25',points:'#3b2a22',white:'#f3dfb9',socks:[0,.22,0,.4],blaze:.3,seed:5,
  pose:{...headTo([0,1.63,.445],1.25),down:true,feet:[[.1,0],[-.07,0],[0,0],[.05,0]],tail:.3,
   ears:[{back:.45,splay:.35},{back:.4,splay:.3}]}}:
  {coat:'#cabb9e',mane:'#796859',points:'#8d806f',stockings:.45,mealy:.1,skin:'#3b3331',scale:s,seed:17,
   pose:{poll:[.1,.98,2.04],pitch:.98,yaw:.42,feet:[[-.03,0],[.04,0],[.04,0],[-.05,0]],tail:-.3}});
 if(bay)paddockManger(f);
}
function shoe(k,r){
 // The open ends and square nail holes distinguish the farrier's mark.
 const N=k.detail===2?19:11;
 const p=(i,R,y)=>[r*R*sin((i/N-.5)*4.593),y,-r*R*cos((i/N-.5)*4.593)];
 for(let i=0;i<N;i++){
  k.face([p(i,.694,-.017),p(i+1,.694,-.017),p(i+1,1,-.017),p(i,1,-.017)],'brass');
  if(k.detail>1){
   k.face([p(i,1,-.017),p(i+1,1,-.017),p(i+1,1,.032),p(i,1,.032)],'copper');
   if(i%2===1){const [x,y,z]=p(i,.854,-.028);diamond(k,x,y,z,.046,.056,'iron')}
  }
 }
}
function yardGate(f){
 const d=2.664,H=5.431;
 for(const s of sides){
  const u=s*d;
  f.block(u,0,.767,.842);
  upright(f,u,0,H+.171,.415,'oak',1.078);
  if(f.detail){
   for(const z of [1.153,1.601,3.71,4.736,5.128])f.box(u,0,z,.482,.489,.116,z>4?'brass':'iron');
   line(f,[u,0,4.845],[s*1.643,0,H+.023],.234,'cedar');
   for(const t of sides){
    const a=f.frame(u,t*.189,0,t>0?PI:0);
    bracketLight(a,0,0,4.228);
    if(f.detail>1)for(const h of [1.911,2.419,2.929])diamond(a,0,-.029,h,.117,.222,'brass');
   }
  }
 }
 f.box(0,0,H-.31,6.74,.528,.37,'walnut');
 f.box(0,0,H+.056,6.231,.682,.532,'cedar');
 roof(f,7.051,2.163,H+.522,.772,'roof',.494);
 for(const s of sides){
  const a=f.frame(0,s*.418,0,s>0?PI:0);
  a.rod([0,0,H+.162],[0,-.175,H+.162],.766,jade,12);
  shoe(a.frame(0,-.181,H+.13),.576);
  if(f.detail>1)for(const side of sides)for(let j=0;j<5;j++){
   const x=side*(1.135+.406*j);
   diamond(a,x,-.015,H+.289,.151,.173,j===2?'gold':linen);
  }
 }
}
function stable(k){
 const f=siteFrame(k,-13.131,8.756,-.834,9.318,4.916);
 leanTo(f,9.318,4.916,3.855,ink);
 f.block(0,.074,9.68,5.162);
 f.box(0,2.327,-.425,9.274,.28,4.192,ochre);
 for(const i of sides){
  f.box(4.59*i,0,-.38,.236,4.714,4.12,'wood');
  light(f.frame(4.741*i,0,0,-i*Q),0,1.63,1.44,1.128,leaf);
 }
 for(let j=-1;j<=1;j++){
  const a=f.frame(j*3.092,-2.33,0);
  a.box(0,0,-.316,2.958,.134,1.559,'cedar');
  a.box(0,.52,.809,2.966,.145,2.584,umber);
  {
   for(const i of sides){
    a.box(1.459*i,0,-.226,.196,.227,3.861,'oak');
    line(a,[1.421*i,-.028,2.697],[i*.642,-.028,3.604],.17,'cedar');
    line(a,[1.336*i,-.119,.078],[-1.336*i,-.119,1.137],.097,cream);
   }
   a.box(0,-.022,1.182,2.924,.268,.133,'oak');
   a.box(0,.259,3.092,2.964,.779,.248,'cedar');
   if(k.detail&&j)lantern(a,.086,-.373,3.563,.831);
   if(k.detail>1){
    for(const i of sides)for(const z of [.159,.967])a.box(i*1.201,-.172,z,.435,.049,.085,'iron');
    for(let i=-3;i<=3;i++)a.box(i*.385,.297,1.397,.053,.102,1.703,'walnut');
   }
  }
  light(f.frame(-j*3.092,2.469,0,PI),0,1.37,1.296,1.186,'green');
 }
 {
  const cap=f.frame(0,0,5.252);
  cap.box(0,0,0,1.643,1.54,1.367,'cedar');
  if(k.detail)for(let i=0;i<4;i++){
   const t=wall(cap,1.643,1.54,i);
   t.box(0,-.014,.41,1.22,.059,.713,night);
   if(k.detail>1)for(let j=0;j<4;j++)t.box(0,-.061,.468+j*.161,1.24,.097,.045,'oak');
  }
  roof(cap,2.235,2.198,1.3,1.238,jade,.939);
  finial(cap,2.545,.92);
 }
}
function dairy(k){
 const a=siteFrame(k,11.898,-.32,1.177,8.694,5.926);
 house(a,8.694,5.926,3.725,cream,'roof',2.637,dye('wood','#527b71'),false);
 // Cool stone dairy, enamel cans and round cheeses under a small canopy.
 const f=a.frame(0,-4.273,0);
 canopy(f,6.343,2.641,3.585,.831,dye('linen','#4d8277'),11);
 for(const s of sides){
  f.block(s*2.895,-1.153,.266,.276);
  upright(f,s*2.895,-1.153,2.811,.151,'oak',.222);
  if(k.detail){
   line(f,[s*2.897,-1.154,2.067],[s*2.897,-.256,2.939],.107,'wood');
   // One hanging light belongs to the road, the other to the dairy.
   f.beam([s*2.895,-1.153,2.791],[s*2.35,-1.278,2.791],.043,.058,'iron');
   if(k.detail>1)f.rod([s*2.895,-1.153,2.458],[s*2.505,-1.24,2.785],.015,'iron',7);
   f.post(s*2.422,-1.262,2.692,.09,.014,'brass',6);
   if(s<0)lantern(f,s*2.422,-1.262,2.708,.762);
   else{
    counterAt(f.frame(s*2.422,-1.262,2.37),'lamp');
    inventory(f,0,()=>lantern(f,s*2.422,-1.262,2.708,.762));
   }
  }
 }
 f.block(0,-.842,4.487,.976);
 f.box(0,-.832,-.168,4.356,.847,1.085,'walnut');
 f.box(0,-.831,.879,4.487,.928,.115,'limestone');
 if(k.detail)dairyFront(f.frame(0,-.832,0));
 const board=f.frame(0,-.831,.994);
 counterAt(board,'dairy');
 inventory(board,0,()=>dairyGoods(board));
}
function trough(k){
 const f=siteFrame(k,-12.286,-7.492,-.433,3.433,1.235);
 f.block(0,0,3.613,1.358);
 foot(f,3.445,1.18,.351);
 f.box(0,0,.297,3.149,1.022,.267,'water');
 for(const s of sides){
  f.box(0,.533*s,.298,3.491,.155,.426,'sandstone');
  f.box(1.667*s,0,.298,.159,1.032,.426,'sandstone');
  if(k.detail>1){
   f.box(0,.533*s,.689,3.554,.199,.101,'limestone');
   f.box(1.67*s,0,.689,.223,.916,.101,'limestone');
   for(const x of [-1.189,0,1.189])f.box(x,.624*s,.374,.088,.057,.284,'iron');
  }
 }
 const p=f.frame(1.588,.199,0);
 p.course?.('liftPump');
 p.post(0,0,.639,1.35,.115,'verdigris',8,.087);
 liftPumpSpout(p);
 if(!k.detail)return;
 for(const h of [.791,1.463,1.903])p.post(0,0,h,.089,.135,'brass',8);
 p.rod([0,.13,1.936],[0,-.151,1.936],.084,'iron',7);
 line(p,[0,-.125,1.953],[.278,-.125,1.626],.057,'iron');
 p.rod([.278,-.125,1.628],[.278,-.425,1.628],.043,'oak',6);
}
function paddock(k){
 const gate=siteFrame(k,-7.513,.56,-.915,5.341,.823);
 yardGate(gate);
 rail(k,[[-9.138,-1.552],[-8.466,-6.535],[-10.66,-10.418],[-15.22,-12.315],[-18.21,-7.16],[-20.047,1.989],[-18.212,6.716]],'cedar');
 rail(k,[[-5.888,2.672],[-6.239,7.926],[-7.323,12.231],[-11.131,15.298],[-14.64,14.23],[-17.915,12.16],[-18.212,6.716]],'cedar');
 stable(k);
 trough(k);
 horse(k,-12.911,-2.361,-.193);
 horse(k,-14.642,.738,-1.625,false);
 dairy(k);
 cart(k,9.334,9.77,.743,1);
 for(const [x,y] of [[6.437,-6.498],[6.78,3.064],[-5.29,4.164],[-8.112,-3.677]])planter(k,x,y,1.297,ruby);
 keg(k,7.516,4.118);keg(k,7.918,5.008,.932);
}

// The granary is lifted off the soil on mushroom-shaped staddle stones.
// The sack projects out beyond the open loft, on the same line as the cart.
function staddle(k,x,y,h){
 const z=k.g(x,y)-.192;
 if(!k.detail){k.box(x,y,z,.511,.511,h-z,'basalt');return}
 const n=k.detail>1?8:5;
 k.post(x,y,z,h-z-.163,.342,'basalt',n,.209);
 k.post(x,y,h-.267,.272,.412,'limestone',n,.349);
}
function granary(f){
 const w=7.677,d=9.337,r=w/2,b=d/2,z=5.683;
 f.block(0,0,w+.296,d+.313);
 granaryFoundation(f,w,d);
 f.box(0,0,1.073,w+.383,d+.432,.285,'walnut');
 f.box(0,0,1.353,w,d,z-1.348,'cedar');
 f.box(0,0,z-.197,w+.283,d+.247,.23,'walnut');
 const breaks=[[-r-.607,z],[-2.754,z+2.459],[0,z+3.738],[2.754,z+2.459],[r+.607,z]];
 const point=([x,h],v)=>[x,v,h];
 for(let j=1;j<breaks.length;j++){
  const a=breaks[j-1],l=breaks[j],D=b+.638;
  f.face([point(a,-D),point(a,D),point(l,D),point(l,-D)],'roof');
  if(f.detail){
   f.box(a[0],0,a[1]-.04,.164,d+1.44,.177,j===3?'copper':'walnut');
   for(const s of sides){
    line(f,point(a,D*s),point(l,D*s),.195,'oak');
    if(f.detail>1)for(let t=0;t<5;t++){
     const v=(D-.316)*s*t/5;
     if(s===1&&!t)continue;
     const u=point(a,v),q=point(l,v);
     u[2]+=.033;q[2]+=.033;
     line(f,u,q,.047,'copper');
    }
   }
  }
 }
 f.box(r+.607,0,z-.044,.198,d+1.435,.187,'walnut');
 for(const s of sides){
  const g=f.frame(0,s*b,0,s>0?PI:0);
  g.face(breaks.map(a=>point(a,0)),ochre);
  g.box(0,-.105,1.363,3.19,.288,3.412,'walnut');
  for(const t of sides){
   const l=g.frame(t*1.473,-.199,1.384);
   l.box(0,0,0,1.883,.159,3.24,'wood');
   if(g.detail){
    for(const e of sides)l.box(.864*e,-.084,0,.112,.071,3.222,cream);
    for(const h of [.093,1.554,3.064])l.box(0,-.082,h,1.881,.082,.111,cream);
    for(const j of [0,1])line(l,[-t*.828,-.113,.192+1.478*j],[t*.828,-.113,1.599+1.461*j],.098,cream);
    if(g.detail>1){
     for(let i=-2;i<=2;i++)l.box(.289*i,-.084,.091,.016,.029,3.022,'walnut');
     for(const h of [.35,2.722])l.box(t*.683,-.157,h,.462,.096,.092,'iron');
    }
   }
  }
  if(g.detail){
   g.box(0,-.122,4.661,5.778,.332,.281,'walnut');
   for(const t of sides){
    g.box(t*3.523,-.097,1.31,.253,.231,4.426,'oak');
    g.box(t*2.557,-.08,1.41,.17,.244,3.297,'walnut');
    line(g,[t*3.474,-.102,3.154],[t*2.464,-.102,4.672],.145,'oak');
    line(g,[t*3.711,-.074,z+.073],[0,-.074,z+3.442],.148,'walnut');
    line(g,[t*1.66,-.084,z+.044],[t*2.721,-.084,z+2.477],.13,'wood');
    lantern(g,2.46*t,-.236,4.514,1.321);
   }
   light(g,0,6.071,1.778,1.759,jade,true);
   g.box(0,-.139,z+2.147,5.79,.233,.143,'oak');
   g.box(0,-.094,z+2.186,.19,.194,1.367,'oak');
   if(g.detail>1)for(let i=-5;i<=5;i++)diamond(g,i*.558,-.271,5.109,.158,.229,i%2?straw:cream);
  }
 }
 for(const s of sides){
  const g=wall(f,w,d,s>0?3:1);
  for(let j=-1;j<=1;j++){
   light(g,j*2.996,2.593,1.135,1.688,'green');
   if(f.detail){
    g.box(j*2.996,-.062,2.061,2.976,.134,.145,'oak');
    for(const t of sides){
     g.box(j*2.996+t*1.47,-.058,1.301,.183,.183,4.353,'walnut');
     line(g,[j*2.996+t*1.44,-.088,4.441],[j*2.996+t*.518,-.088,5.46],.136,'wood');
    }
    if(f.detail>1)for(let i=-3;i<=3;i++)g.box(j*2.996+i*.316,-.027,4.649,.119,.114,.694,'walnut');
   }
  }
 }
 const arm=f.frame(0,-b,0);
 granarySling(arm);
}
function silo(k,x,y,r,h,m,phase){
 const f=siteFrame(k,x,y,phase,1.644*r,1.644*r),n=k.detail?16:8;
 f.circle(0,0,r+.233);
 siloFoundation(f,r);
 profile(f,n,[[0,.818],[r+.119,.818],[r+.101,1.172,'cedar'],[r,1.236],[r,h-.24,m],[r+.21,h,'oak'],[r+.617,h+.078],[r+.58,h+.343,straw],[r*.914,h+.786,straw],[r*.473,h+r*.843,straw],[.144,h+r*1.213,straw],[0,h+r*1.28]],'walnut',PI/n);
 if(k.detail){
  for(let i=0;i<n;i++){
   const a=f.frame(0,0,0,TAU*i/n),b=a.frame(0,-r,1.253);
   a.box(0,-r+.038,1.156,.139,.147,h-1.195,'oak');
   if(i%4===0){
    b.box(0,.112,.087,1.239,.33,1.899,'cedar');
    light(b,0,.365,.86,1.197,'green');
   }
   if(k.detail>1){
    line(a,[0,-r+.036,h-.739],[0,-r-.368,h+.06],.116,'walnut');
    if(i%4===2){
     const l=a.frame(0,-r-.023,h-1.669);
     l.box(0,0,0,.789,.144,.864,'walnut');
     l.box(0,-.067,.063,.664,.036,.721,night);
     for(let j=0;j<5;j++)l.box(0,-.102,.102+.127*j,.689,.089,.061,'wood');
     for(const t of sides)l.box(t*.373,-.099,.013,.092,.144,.833,'sandstone');
    }
    for(let j=1;j<=3;j++)a.box(j*.137,-r+.032,1.179,.03,.047,h-1.48,'oak');
    for(let j=0;j<4;j++){
     const t=i*TAU/n+j*TAU/(n*4),u=sin(t),v=-cos(t);
     line(f,[u*(r+.547),v*(r+.547),h+.329],[u*(r+.647),v*(r+.647),h-.069+.074*sin(65*t)],.062,'rope');
    }
   }
  }
  for(const z of [1.329,h*.622,h-.418])profile(f,n,[[r+.088,z],[r+.088,z+.143]],'iron',PI/n);
  for(const [R,z] of [[r*.943,h+.78],[r*.52,h+r*.795]])profile(f,n,[[R+.042,z],[R-.027,z+.108]],'rope',PI/n);
  finial(f,h+1.169*r,.833);
 }
}
function sheaf(k,x,y,b,s=1){
 wheatSheaf(k,x,y,b,s);
}
function harvest(k){
 granary(siteFrame(k,12.91,3.024,1.085,7.677,9.337));
 silo(k,-10.181,7.884,2.684,5.099,ochre,-.803);
 silo(k,-12.546,-.034,3.166,6.304,'cedar',-1.198);
 cart(k,8.369,-5.81,.079);
 for(const [x,y,s] of [[-7.411,-5.194,1.72],[-11.362,-7.58,1.213],[-15.010,-7.11,1.544],[8.669,11.582,1.453]])rick(k,x,y,s);
 rail(k,[[-6.266,12.54],[-10.815,14.877],[-15.126,11.527],[-17.218,6.331],[-17.88,2.264]],'oak',1.143);
 for(const [x,y,a] of [[-6.927,1.58,-.221],[9.228,8.488,-.491],[12.338,-4.178,.178]]){
  const f=siteFrame(k,x,y,a);
  f.block(0,0,1.558,1.514);
  for(const u of sides)for(const v of sides){
   const h=f.g(.359*u,.343*v);
   sheaf(f,.359*u,.343*v,h-.079,1.064+u*.107+v*.128);
  }
 }
 keg(k,10.345,-6.451,1.135);keg(k,11.239,-6.079,.912);
}

// An open octagon with a clear sight line through to the tea house.
function spring(k){
 const {x,y,a}=springPlinth;
 const f=siteFrame(k,x,y,a,4.128,4.128);
 paving(f);egretPool(f);
 const R=3.313,n=8,b=R*sin(PI/n),d=R*cos(PI/n),H=4.704;
 for(let i=0;i<n;i++){
  const a=f.frame(0,0,0,TAU*i/n),g=a.frame(-b,-d,0);
  g.circle(0,0,.301);
  const z=g.g(0,0);
  const sidesN=k.detail===2?8:k.detail?6:4;
  g.post(0,0,z-.138,.66-z,.321,'basalt',sidesN,.274);
  g.post(0,0,.478,3.115,.155,cream,sidesN,.109);
  a.box(0,-d,H-.339,b*2+.119,.37,.336,'walnut');
  if(k.detail){
   for(const h of k.detail===2?[.532,.696,3.272,3.399]:[.532,3.399])g.post(0,0,h,.108,h<1?.246:.222,'brass',sidesN);
   a.box(0,-d,H-.239,b*2,.406,.15,jade);
   arch(a.frame(0,-d-.083,3.48),b-.124,.823,.132,.166,'verdigris',0,'brass',11);
   if(k.detail>1){
    for(const s of sides)line(a,[s*b,-d,3.744],[s*b*.471,-d,H-.188],.081,'oak');
    lantern(a,0,-d,4.311,.863);
    for(let j=-2;j<=2;j++)diamond(a,j*.474,-d-.218,H-.155,.097,.069,'gold');
   }
  }else a.box(-b,-d,3.154,.268,.268,1.421,'oak');
 }
 cupola(f,H-.063,4.163,2.543,jade,8);
 if(k.detail===2){
  // The rafters rest on the corner piers, then meet a centre cap above
  // the heron's wings, leaving the sides open towards the tea garden.
  for(let j=0;j<n;j++){
   const rib=f.frame(0,0,H-.197,(j+.5)*TAU/n);
   rib.box(0,-1.849,0,.154,3.336,.117,'oak');
   rib.box(0,-1.849,-.021,.041,3.207,.034,'brass');
   f.frame(0,0,H-.197,j*TAU/n).box(0,-2.397,-.036,1.997,.104,.129,'walnut');
  }
  profile(f,16,[[.477,4.574],[.479,4.489,'oak'],[.435,4.45,'brass'],[.325,4.45,jade],[.22,4.409,'brass'],[0,4.409,jade]],jade);
 }
}
// Keep the plaster at the surveyed line and cut into it. The service
// shelves use 44 cm of the interior instead of stealing space from walkers.
// The opposite two windows get a drying rail and a weather cap.
const glaze=['lime','#f2e4c8'], lakeBlue=['verdigris','#1e6970'], teaOlive=['leaves','#707838'];
function teaTin(k,x,y,z,i){
 const a=k.frame(x,y,z),r=i===2?.113:.092,h=[.21,.254,.178,.233][i];
 const enamel=[lakeBlue,dye('clay','#994638'),jade,dye('cast','#4d5b74')][i];
 profile(a,10,[[r*.91,0],[r,.019,'brass'],[r,h], [r*1.045,h+.013,'gold'],[r*1.045,h+.04],[0,h+.04]],enamel,PI/10);
 a.post(0,0,h+.039,.026,.024,'brass',6);
 diamond(a,0,-r,h*.49,.047,.057,glaze);
 diamond(a,0,-r-.003,h*.49,.02,.026,'brass');
}
function teaJamb(f,x,r,back,side){
 const a=f.frame(x,0,0),sill=back?.433:.403;
 // Smooth sills are inset into the jambs. Small corbels support the overhang.
 a.box(0,-.103,.867,r*2+.439,sill+.278,.113,back?'cedar':'limestone');
 a.box(0,-.188,.818,r*2+.306,.377,.056,'walnut');
 a.box(0,-.015,2.277,r*2+.38,.277,.133,'oak');
 for(const s of sides){
  const u=s*(r+.033);
  a.box(u,.074,.962,.092,.393,1.349,'oak');
  a.beam([u,-.061,.637],[u,-.352,.836],.081,.068,'walnut');
  const m=a.frame(s*(r+.123),-.112,.965,s*(side?.221:.169));
  m.box(s*.259,0,0,.494,.066,1.306,back?dye('wood','#3c6964'):lakeBlue);
  for(const z of [.119,1.113]){
   m.box(s*.249,-.046,z,.505,.057,.079,'walnut');
   a.box(s*(r+.087),-.126,.965+z,.167,.068,.074,'iron');
   a.post(s*(r+.097),-.156,.934+z,.131,.035,'brass',5);
   m.rod([s*.382,-.059,z+.037],[s*.382,-.091,z+.037],.027,'brass',6);
  }
  for(let j=1;j<4;j++)m.face([[s*.127*j,-.035,.004],[s*.127*j+.012,-.035,.004],[s*.127*j+.012,-.035,1.301],[s*.127*j,-.035,1.301]],'walnut');
 }
}
function teaHatch(f,x,side){
 const a=f.frame(x,0,.981);
 // Daylight falls on the front edges of the shelves. A darker inner lining
 // keeps the opening readable when looking back against the setting sun.
 a.box(0,.424,0,1.28,.081,1.34,umber);
 a.box(0,.057,-.002,1.25,.687,.06,'oak');
 a.box(0,.105,.957,1.23,.569,.079,'walnut');
 a.box(0,.114,.568,1.223,.523,.057,'cedar');
 a.box(0,-.15,.567,1.251,.023,.033,'brass');
 a.face([[-.611,.053,1.014],[.611,.053,1.014],[.611,.053,1.324],[-.611,.053,1.324]],night);
 for(let j=-2;j<=2;j++){
  const u=j*.241;
  a.box(u+.121,.033,1.024,.026,.095,.297,'oak');
  diamond(a,u,.006,1.168,.092,.124,'brass');
  diamond(a,u,-.001,1.168,.073,.105,j===0?dye('jewel','#c17733'):dye('jewel','#228a91'));
 }
 for(let j=0;j<4;j++)teaTin(a,(j-1.5)*.269,.077,.625,(j+(side?2:0))%4);
 if(side){
  // A second tray is ready for the next table.
  for(let i=-1;i<=1;i++){
   const t=a.frame(i*.346,-.042,.058);
   profile(t,9,[[.073,0],[.099,.039,glaze],[.122,.138,glaze],[.121,.156,lakeBlue],[.106,.156],[.091,.046],[0,.048]],glaze);
   if(i)profile(t,9,[[.102,.149],[.131,.23],[.132,.248,lakeBlue],[.113,.248],[.088,.172],[0,.169]],glaze);
  }
 }else{
  teaTin(a,-.437,-.111,.058,2);teaTin(a,.428,-.091,.058,3);
  const t=a.frame(.007,.054,.058);
  profile(t,12,[[.112,0],[.189,.149],[.143,.267],[.098,.282,'brass'],[.138,.376],[.141,.393,lakeBlue],[.117,.393],[.093,.243,umber],[0,.229,umber]],glaze);
  const pt=i=>[.133+.127*sin(i*PI/8),0,.21+.122*cos(i*PI/8)];
  for(let i=0;i<8;i++)t.beam(pt(i),pt(i+1),.027,.029,jade);
 }
}
// The tied purple spikes come from the apiary. Dry small
// bundles, upside down in the shade, so air can move between the flowers.
function dryingSprig(a,x,z,seed){
 const f=a.frame(x,-.338,z,seed);
 const stem=dye('leaves','#959044'),tie=dye('linen','#a33326');
 const blooms=['#a28ac4','#795199','#633577','#af93b9','#8056a3'].map(c=>dye('leaves',c));
 f.post(0,0,-.201,.252,.019,stem,6,.029);
 f.post(0,0,-.026,.042,.043,tie,7,.042);
 for(let j=0;j<8;j++){
  const theta=(j+.244)*2.4,r=.057+.034*sin(j*7+seed);
  const h=.291+.117*abs(sin(j+seed)),dx=cos(theta)*r,dy=sin(theta)*r;
  const p=(t,u=0,v=0)=>[dx*t+u,dy*t+v,-t*h];
  const q=.012*sin(theta),w=.012*cos(theta);
  f.face([[-q,w,.031],[q,-w,.031],p(.713,q,-w),p(.713,-q,w)],stem);
  const tone=blooms[(j*3+1)%5];
  for(let l=0;l<5;l++){
   const t=.592+l*.103,b=theta+2.39*l,u=.025*cos(b),v=.025*sin(b);
   const base=p(t),tip=p(t+.183,.36*u,.36*v),bud=p(t+.096,1.31*u,1.31*v),edge=p(t+.067,-v,u);
   f.face([base,edge,bud],l%2?tone:blooms[(j+l)%5]);f.face([edge,bud,tip],tone);
  }
 }
}
function teaDryer(a,flowers){
 // The two caps shelter the wall, the windows and the rail fixed below.
 for(const s of sides){
  a.beam([.93*s,.022,2.764],[.93*s,-.681,2.506],.094,.108,'oak');
  if(a.detail>1)a.beam([.792*s,-.013,2.25],[.918*s,-.542,2.565],.062,.058,'oak');
 }
 const at=(u,v,t)=>[u,-v,2.849-v*.371+t];
 {
  const l=-.992,r=.992;
  a.face([at(l,-.012,0),at(r,-.012,0),at(r,.688,0),at(l,.688,0)],ink);
  a.face([at(l,-.012,-.068),at(r,-.012,-.068),at(r,.688,-.068),at(l,.688,-.068)],'wood');
  for(const x of [l,r])a.face([at(x,-.012,0),at(x,-.012,-.068),at(x,.688,-.068),at(x,.688,0)],'cedar');
 }
 a.box(0,-.691,2.526,2.051,.059,.082,'copper');
 if(a.detail!==2)return;
 for(let j=-3;j<=3;j++)a.beam(at(.302*j,.003,.006),at(.302*j,.684,.006),.032,.019,'brass');
 if(flowers){
  a.rod([-.668,-.341,2.267],[.668,-.341,2.267],.026,'brass',8);
  for(const s of sides)a.rod([s*.612,-.043,2.268],[s*.612,-.362,2.268],.032,'iron',7);
  for(const j of [-1,0,1]){
   const z=2.162-.03*j,x=.371*j;
   a.rod([x,-.341,2.269],[x,-.341,z],.012,'rope',5);
   dryingSprig(a,x,z,j*1.94+.423);
  }
  // A low slatted tray on the sill lets small loose leaves dry flat.
  const h=y=>1.151+.379*y;
  for(const s of sides){
   const x=-.117+.413*s,y=-.204+s*.168;
   a.box(-.117,y,h(y)-.024,.852,.026,.041,'oak');
   a.box(x,-.061,.98,.036,.044,h(-.061)-.002-.98,'walnut');
   a.beam([x,-.373,h(-.373)],[x,-.034,h(-.034)],.034,.055,'cedar');
  }
  for(let j=0;j<=17;j++){
   const x=-.488+.044*j;
   a.beam([x,-.369,h(-.369)],[x,-.036,h(-.036)],.03,.014,'rope');
   const v=-.18+.069*sin(j*.961);
   if(j%3){
    const start=[x-.048,v,h(v)+.012],tip=[x+.049,v-.041,h(v-.041)+.012];
    for(const s of sides){
     const y=v-.017+.029*s;
     a.face([start,[x,y,h(y)+.016],tip],s>0?teaOlive:leaf);
    }
   }
  }
 }else{
  const board=a.frame(-.105,-.178,.98);
  board.box(0,0,0,.986,.376,.042,'cedar');
  for(const s of sides)teaTin(board,.365*s,0,.042,s===1?3:0);
  profile(board,11,[[.094,.042],[.16,.179],[.148,.308],[.125,.343],[.124,.37,'brass'],[.112,.392,lakeBlue],[.149,.412],[.113,.443],[0,.469]],dye('clay','#ad5434'));
  board.post(0,0,.464,.054,.043,'oak',7);
 }
}
function teaLoft(a){
 // Paired louvres fit the triangles left between the king post and struts.
 for(const side of sides){
  const f=a.frame(.529*side,-.592,4.615);
  f.box(0,0,0,.558,.062,.688,'walnut');
  if(a.detail===1){
   f.face([[-.218,-.036,.052],[.218,-.036,.052],[.218,-.036,.645],[-.218,-.036,.645]],lakeBlue);
   continue;
  }
  for(const s of sides)f.box(.248*s,-.054,-.027,.059,.147,.745,'cedar');
  for(const h of [-.03,.667])f.box(0,-.065,h,.691,.184,.056,'oak');
  for(let i=0;i<5;i++){
   const h=.046+.124*i;
   f.face([[-.221,-.131,h],[.221,-.131,h],[.221,-.038,h+.093],[-.221,-.038,h+.093]],lakeBlue);
   f.box(0,-.135,h-.015,.445,.017,.021,'brass');
  }
 }
 if(a.detail===2)for(const x of [-2.37,0,2.37]){
  a.beam([x,-.048,3.073],[x,-.488,3.821],.13,.14,'oak');
  a.box(x,-.296,3.736,.171,.58,.158,'walnut');
 }
}
function teaLatch(a,r){
 // Small drop handle, boss and metal backplate. The latch stays inside
 // the original handle's depth, even where the field slopes away.
 a.box(.144,-.29,.702,.177,.04,.369,'iron');
 const pt=i=>[.144+.096*sin(TAU*i/10),-.388,.826+.105*cos(TAU*i/10)];
 for(let j=0;j<10;j++)a.rod(pt(j),pt(j+1),.016,'brass',5);
 for(const s of sides){
  a.rod([.144,-.271,.883+s*.143],[.144,-.331,.883+s*.143],.021,'brass',5);
  a.box((r+.101)*s,-.294,1.823,.239,.035,.06,jade);
 }
 for(let j=0;j<7;j++){
  const v=j*PI/7+.049,w=(j+1)*PI/7-.049;
  const p=(t,q)=>[r*q*cos(t),-.251,1.89+.476*q*sin(t)];
  a.face([p(v,.62),p(w,.62),p(w,.912),p(v,.912)],dye('jewel',j===3?'#db8947':'#268592'));
 }
}
function teaRooms(k){
 const w=8.185,d=5.283,h=3.886,tone=dye('plaster','#d29c7a');
 if(k.detail<2)house(k,w,d,h,tone,ink,0,jade,false);
 else{
  k.block(0,0,w+.35,d+.38);foot(k,w+.2,d+.2,.53,'basalt');
  k.box(0,0,.529,w-.93,d-.93,h-.529,tone);
  k.box(0,0,.48,w+.28,d+.28,.154,'sandstone');
  k.box(0,0,h-.187,w+.49,d+.49,.213,'walnut');
  roof(k,w+1.14,d+1.3,h,d*.406,ink);
  vent(k,w*.31,d*.17,h+.45,d*.406+.62);
 }
 for(let i=0;i<4;i++){
  const a=wall(k,w,d,i),side=i%2,back=i===2,L=side?d:w,r=min(1.23,L*.202)/2,offset=L*.287;
  if(k.detail===2){
   // Five bands around a pair of apertures. The back and side sashes are
   // set 23 cm behind the edge of the stone sill.
   const ll=offset-r,rr=offset+r;
   a.box(0,.226,.529,L,.452,.449,tone);
   a.box(0,.226,2.296,L,.452,h-2.296,tone);
   a.box(0,.226,.978,ll*2,.452,1.318,tone);
   if(!side)door(a,0,back?1.15:1.54,back?'cedar':'oak');
   for(const s of sides){
    const width=L/2-rr;
    a.box(s*(rr+width/2),.226,.978,width,.452,1.318,tone);
    a.box(s*(L/2-.042),-.045,.53,.194,.21,h-.49,'walnut');
    for(let q=0;q<4;q++)a.box(s*(L/2-.068),-.139,.665+.523*q,.286,.078,.164,'sandstone');
    const x=s*offset;
    if(i)light(a.frame(0,.209,0),x,.978,2*r,1.314,null);
    else teaHatch(a,x,s>0);
    teaJamb(a,x,r,back,side);
   }
  }
  if(!k.detail)continue;
  if(side)teaLoft(a);
  else if(k.detail===2)teaLatch(a,back?.575:.77);
  if(i)for(const s of sides){
   const x=s*offset;
   if(k.detail===1)for(const m of sides){
    const u=x+m*(r+.358);
    a.face([[u-.233,-.145,.978],[u+.233,-.145,.978],[u+.233,-.145,2.299],[u-.233,-.145,2.299]],lakeBlue);
   }
   a.box(x,-.114,2.387,2*r+.611,.312,.067,jade);
   if(back)teaDryer(a.frame(x,0,0),s>0);
   if(k.detail>1)for(const v of sides)a.beam([x+.666*v,-.034,2.419],[x+.351*v,-.034,2.961],.085,.092,'oak');
  }
  a.box(0,-.064,2.902,L+.08,.177,.139,'oak');
  if(k.detail===2){
   a.box(0,-.159,2.889,L+.104,.034,.051,'brass');
   for(const s of sides){
    a.beam([s*(L/2-.088),-.059,2.273],[s*(L/2-.779),-.059,2.954],.122,.091,'walnut');
    a.box(s*(L/2-.069),-.108,2.823,.272,.204,.345,'cedar');
    diamond(a,s*(L/2-.069),-.217,2.973,.089,.099,'gold');
   }
  }
 }
}
// Sweep a curved neck in one piece. Each section shares a ring
// with its neighbour even at the turn in the neck.
function sweptNeck(f,path,n){
 const loop=(i,j)=>{
  const [x,z,r]=path[i],a=path[max(i-1,0)],b=path[min(path.length-1,i+1)];
  const t=TAU*j/n,d=atan2(b[1]-a[1],b[0]-a[0]);
  return [x-sin(d)*r*cos(t),r*sin(t),z+cos(d)*r*cos(t)];
 };
 for(let i=1;i<path.length;i++)for(let j=0;j<n;j++){
  const a=loop(i-1,j),b=loop(i-1,j+1),c=loop(i,j+1),d=loop(i,j),m=path[i][3];
  f.face([a,b,c],m);f.face([c,d,a],m);
 }
}
function teaMark(f){
 // Bolt the sign through the central post. This is the waterbird's curved
 // neck and long bill, in the same profile as the spout of the tea service.
 const a=f.frame(0,-1.776,2.663),n=f.detail>1?30:12;
 const p=(j,y,s)=>[.568*s*cos(j*TAU/n),y,.439*s*sin(j*TAU/n)];
 for(let j=0;j<n;j++){
  a.face([[0,-.061,0],p(j,-.061,.904),p(j+1,-.061,.904)],lakeBlue);
  a.face([p(j,-.061,.904),p(j+1,-.061,.904),p(j+1,-.072,1),p(j,-.072,1)],'brass');
  if(f.detail===2){
   a.face([p(j,-.072,1),p(j+1,-.072,1),p(j+1,.068,1),p(j,.068,1)],'oak');
   a.face([[0,.068,0],p(j,.068,1),p(j+1,.068,1)],'cedar');
  }
 }
 const disc=(x,z,r,t,y,m,b=10)=>{
  const at=j=>[x+r*cos(TAU*j/b),y,z+t*sin(TAU*j/b)];
  for(let j=0;j<b;j++)a.face([[x,y,z],at(j),at(j+1)],m);
 };
 disc(-.041,-.027,.207,.163,-.078,glaze,16);
 if(f.detail!==2)return;
 const relief=(p,q,u,v,mat)=>{
  const phi=atan2(p[1]-q[1],p[0]-q[0]);
  const vec=([x,z],s)=>[x-sin(phi)*s,-.082,z+cos(phi)*s];
  a.face([vec(p,u),vec(p,-u),vec(q,-v),vec(q,v)],mat);
 };
 const neck=[[.092,-.086,.06],[.187,-.053,.052],[.222,.018,.044],[.198,.104,.036],[.259,.178,.035]];
 for(let j=0;j<4;j++){
  const q=neck[j+1];
  relief(neck[j],q,neck[j][2],q[2],glaze);
  disc(q[0],q[1],q[2],q[2],-.085,glaze);
 }
 disc(.266,.171,.069,.047,-.089,glaze);
 disc(.268,.177,.012,.012,-.093,ink,6);
 a.face([[.321,-.089,.146],[.318,-.089,.195],[.461,-.089,.186]],'gold');
 const knob=j=>[-.188-.162*sin(j*PI/10),-.031+.113*cos(j*PI/10)];
 for(let j=0;j<10;j++)relief(knob(j),knob(j+1),.018,.018,'brass');
 a.box(-.042,-.088,-.213,.242,.018,.034,glaze);
 a.box(-.043,-.088,.079,.307,.018,.034,'brass');
 disc(-.043,.131,.127,.023,-.091,glaze);
 disc(-.043,.171,.04,.026,-.093,'gold');
 for(let j=-1;j<=1;j++)diamond(a,-.043+.086*j,-.094,-.032,.027,.049,j===0?'brass':lakeBlue);
 for(const s of sides)a.rod([0,.102,s*.302],[0,-.09,s*.302],.021,'brass',7);
}
function teaService(k,side){
 // The gathering tray has a shallow brass rim. Its footprint clears the two
 // cups and the foot of the pitcher, even with the spout turned towards one.
 profile(k,16,[[.459,0],[.481,.024],[.472,.061,'brass'],[.452,.063],[.437,.036],[0,.036,'wood']],'cedar');
 const p=k.frame(0,.098,.036);
 // The neck and beak of the heron from the spring become a pouring lip.
 profile(p,16,[[.091,0],[.108,.014],[.112,.026,lakeBlue],[.16,.084],[.183,.157],[.171,.23],[.136,.294],[.113,.304,'brass'],[.139,.315,lakeBlue],[.111,.343,lakeBlue],[.047,.366,lakeBlue],[0,.367]],glaze,PI/16);
 p.ellipsoid(0,0,.381,.037,.035,.027,'brass',8,3);
 sweptNeck(p,[[.127,.118,.058],[.182,.121,.058,glaze],[.218,.149,.045,glaze],[.227,.194,.039,glaze],
  [.214,.251,.034,glaze],[.209,.293,.034,glaze],[.224,.324,.043,lakeBlue],[.253,.342,.043,lakeBlue],
  [.281,.346,.035,lakeBlue],[.294,.346,.026,'brass'],[.347,.359,.023,'brass'],[.358,.365,.027,'brass'],
  [.356,.364,.019,'gold'],[.319,.346,.019,umber]],9);
 for(const s of sides)p.ellipsoid(.249,.039*s,.349,.01,.007,.009,'gold',5,2);
 const arc=[];
 for(let i=0;i<=11;i++){
  const a=i*PI/11;
  arc.push([-.117-.135*sin(a),.18+.101*cos(a),.021,lakeBlue]);
 }
 sweptNeck(p,arc,7);
 for(let j=0;j<16;j++){
  const a=p.frame(0,0,0,j*TAU/16);
  diamond(a,0,-.181,.157,.021,.032,j%2?lakeBlue:'brass');
 }
 for(const s of sides){
  const a=k.frame(s*.197,-.186,.036);
  profile(a,11,[[.092,0],[.133,.02],[.129,.031,lakeBlue],[.084,.014],[0,.014]],glaze);
  profile(a,12,[[.061,.014],[.063,.024,lakeBlue],[.084,.061],[.097,.105],[.097,.119,lakeBlue],[.086,.119],[.082,.093],[.063,.038],[0,.038]],glaze);
  // On one table a guest has finished a cup.
  const filled=side<0||s===-1;
  const level=filled?.091:.043;
  profile(a,12,[[filled?.082:.064,level],[0,level]],dye('cast',filled?'#934426':'#50382a'));
  if(filled)a.face([[-.043,-.01,level+.002],[-.028,.011,level+.004],[-.006,.021,level+.003]],teaOlive);
 }
}
function teaTable(k,x,y,turn=0){
 const a=siteFrame(k,x,y,turn,.924,.924);
 a.circle(0,0,.727);
 if(k.detail){
  a.post(0,0,-.228,.382,.377,'basalt',8,.336);
  a.post(0,0,.129,.659,.155,'oak',8,.091);
  a.post(0,0,.742,.121,.726,'cedar',12);
 }else a.post(0,0,-.246,1.095,.212,'oak',5,.635);
 if(k.detail>1){
  a.post(0,0,.772,.051,.743,'brass',12);
  teaService(a.frame(0,0,.863,x<0?-.414:.172),x);
 }
 for(const t of sides){
  const f=a.frame(t*1.108,0,0,0);
  f.circle(0,0,.309);
  if(!k.detail)continue;
  const g=f.g(0,0);
  f.post(0,0,g-.099,.536,.176,'oak',7,.118);
  f.post(0,0,g+.416,.123,.302,'cedar',9);
 }
}
const vineTones=['#54713b','#719241','#435f2e','#718842','#95a34a'].map(c=>dye('leaves',c));
function teaLeaves(f,angle,length,drop,colour){
 // Compound leaves in opposite pairs plus one terminal leaflet. Fold each
 // side towards the midrib so that the shade breaks up from below.
 const a=f.frame(0,0,0,angle),w=length;
 const pt=(u,v,h)=>[u*w,v*w,w*h-u*drop];
 const blade=(u,v,du,dv,m)=>{
  const root=pt(u,v,.021),tip=pt(u+du,v+dv,-.093);
  for(const s of sides){
   const mid=pt(u+.48*du+.183*s*dv,v+.48*dv-.183*s*du,.131);
   a.face([root,mid,tip],vineTones[(m+(s>0?1:0))%5]);
  }
 };
 a.face([pt(0,-.025,.021),pt(0,.025,.021),pt(.876,0,.021)],teaOlive);
 for(const s of sides)for(let j=0;j<3;j++)blade(.035+.204*j,0,.306,.358*s*(1-j*.16),colour+j);
 blade(.654,0,.382,0,colour+1);
}
function blossom(k,x,y,z,seed,s=1){
 const f=k.frame(x,y,z,seed);
 if(k.detail<2){
  f.ellipsoid(0,0,.031,.39*s,.26*s,.136*s,leaf,5,2);
  f.post(.038,0,-.431*s,.515*s,.041,dye('leaves','#b29aca'),4,.154*s);
  return;
 }
 const petals=['#80599f','#9263af','#a583cb','#baa6df','#ceb8f0'].map(c=>dye('leaves',c));
 const n=3,trim=x===0&&y<-1?.45:1;
 for(let j=0;j<n;j++){
  const u=j===1?.145:.282*(j-1),v=y< -1?(j===1?-.286:.139*sin(seed+j)):.251+.046*sin(j+seed);
  // Branchlets turn around each purlin, so that the flowers hang beside
  // the beam rather than emerging from the underside of the timber.
  k.face([[x-.016,y,z+.056],[x+.016,y,z+.056],[x+u,y+v,z+.048]],'walnut');
  const h=(.321+.411*abs(sin(seed*1.37+j*8)))*s*trim;
  const g=k.frame(x+u,y+v,z+.024,seed);
  if(j!==1)teaLeaves(g,j*1.981+seed,.356,.18,j+1);
  // The lower florets are small and darker. A tapering core keeps the
  // raceme legible in silhouette without a single hard edge along the stem.
  profile(g,4,[[.027,.027],[.077,-h*.27,petals[2]],[.039,-h*.74,petals[1]],[0,-h]],petals[0]);
  for(let l=0;l<11;l++){
   const angle=l*2.4+seed,t=.048+l*.076;
   const b=g.frame(0,0,-t*h,angle),w=(.084-.048*t)*s,r=.16*(1-t*.71)*s;
   const base=[.012,0,.024],lip=[r+.008,0,-w*1.241];
   for(const side of sides){
    const sidePetal=[r*.856,w*side,-.009],crest=[r-.008,0,w*.238];
    b.face([base,sidePetal,lip],petals[l%3+1]);
    b.face([crest,sidePetal,base],petals[l%2+3]);
   }
  }
 }
 for(let j=0;j<5;j++)teaLeaves(f,j*1.257,(.442+.207*abs(sin(j*4.47+seed)))*s,.224*sin(7.723*j+seed*.63),j);
}
function trainedVine(f,s){
 const a=f.frame(s*3.843,-1.633,0),start=a.g(0,.184)-.075;
 // The root meets the ground beside the stone shoe. The vine follows the
 // square post tightly and turns out onto the cross-beam at the top.
 const pt=j=>{
  const t=j/16,angle=j*.791+s*.372,x=sin(angle),y=cos(angle),h=start+t*(3.497-start);
  const r=(h<.36?.181:.13)/max(abs(x),abs(y));
  return [x*r,y*r,h];
 };
 for(let j=0;j<16;j++){
  const u=pt(j),v=pt(j+1);
  a.rod(u,v,.043-.0011*j,'walnut',5,.042-.0011*j);
  if(f.detail>1&&j>1){
   const [x,y,z]=u,az=atan2(-y,x);
   teaLeaves(a.frame(x,y,z),az+.55*sin(j),.147+.076*abs(sin(j*5.14)),.118*sin(j*1.8),j);
  }
 }
 if(f.detail===2){
  const at=j=>[s*(3.84-.768*j),-1.851+.071*sin(j*5.64),3.522+.027*cos(j*.47)];
  a.rod(pt(16),[0,-.219,3.549],.032,'walnut',5);
  for(let j=0;j<5;j++){
   f.rod(at(j),at(j+1),.034-j*.003,'walnut',5,.031-j*.003);
   if(j%2)f.rod(at(j),[at(j)[0],-.617,3.533],.027,'walnut',5,.017);
  }
 }
}
function teahouse(k){
 const a=siteFrame(k,-12.042,4.179,-1.122,8.185,5.283);
 teaRooms(a);
 const f=a.frame(0,-4.407,0),h=3.366;
 for(const x of [-3.843,0,3.843]){
  f.block(x,-1.633,.383,.387);
  upright(f,x,-1.633,h+.063,.199,'oak',.251);
  line(f,[x,-1.633,h-.811],[x,-.753,h-.01],.147,'wood');
 }
 f.box(0,-1.633,h-.158,8.271,.183,.197,'oak');
 f.box(0,1.657,h-.142,8.338,.266,.223,'walnut');
 teaMark(f);
 if(f.detail===2){
  for(const x of [-3.116,-.779,.779,3.116]){
   f.box(x,1.567,3.124,.186,.446,.142,'oak');
   f.box(x,1.675,3.033,.155,.213,.104,'cedar');
   f.box(x,1.504,3.277,.091,.06,.149,'brass');
  }
  for(const x of [-3.843,0,3.843]){
   f.box(x,-1.633,3.096,.298,.312,.137,'cedar');
   f.box(x,-1.633,3.075,.305,.319,.039,'brass');
   f.box(x,-1.633,.289,.232,.238,.094,'iron');
  }
 }
 for(let j=-5;j<=5;j++){
  const x=.779*j;
  f.box(x,0,h-.013,.132,4.195,.193,'cedar');
  if(f.detail){
   blossom(f,x,-1.855,h+.137,j*13.474,.953);
   if(j%2===0)blossom(f,x,-.629,h+.162,j*3.449,.817);
  }
 }
 if(f.detail){
  for(let j=-2;j<=2;j++)f.box(0,j*.703,h+.127,8.676,.122,.086,'wood');
  for(const i of sides){
   lantern(f,i*1.966,-1.618,h-.14,1.027);
   line(f,[i*3.843,-1.637,h-.86],[i*3.049,-1.637,h-.077],.132,'oak');
   trainedVine(f,i);
  }
 }
 for(const s of sides)teaTable(f,s*1.855,.009);
}
function waysidewell(k){
 teahouse(k);spring(k);
 benchStone(k);
 bench(k,wellBench.x,wellBench.y,wellBench.a,wellBench.w);
 bench(k,9.944,7.635,.155,2.488);
 for(const [x,y,s] of [[-5.676,-4.344,1.619],[-6.035,5.688,1.671],[7.243,-4.302,1.433],[11.938,7.608,1.547],[-8.904,-3.275,1.316]])planter(k,x,y,s,dye('lime','#ca7197'));
 keg(k,-10.932,-2.613,1.128);
 keg(k,-11.846,-2.682,.986);
}

// A dark stone range below a timber signal tower. The flag is built in
// strips with a folded swallowtail so that it also reads edge-on.
function banner(k,x,y,z,rise=1){
 const f=k.frame(x,y,z,.417);
 f.post(0,0,0,rise+2.158,.073,'walnut',7,.047);
 f.post(0,0,rise+2.031,.275,.119,'gold',7,.012);
 const steps=k.detail?11:5;
 const p=(j,t)=>{
  const u=j/steps,split=abs(t-.5)*2;
  return [(3.694+split*.884)*u,.48*sin(8.116*u)+.165*sin(16*u),rise+1.822-t*(1.231-u*.379)-u*.994+.231*sin(10*u+.341*t)];
 };
 for(let j=0;j<steps;j++)for(const [lo,hi,m] of [[0,.088,'gold'],[.088,.5,ruby],[.5,.912,ruby],[.912,1,'gold']]){
  const a=p(j,lo),b=p(j+1,lo),c=p(j+1,hi),d=p(j,hi);
  f.face([a,b,c],m);f.face([a,c,d],m);
 }
}
function watchTower(f){
 f.block(0,0,5.542,5.645);
 foot(f,5.531,5.554,.921);
 f.box(0,0,.878,5.103,5.159,3.454,'sandstone');
 f.box(0,0,4.152,5.719,5.693,.317,'limestone');
 f.box(0,0,4.411,5.331,5.343,.222,'oak');
 for(let i=0;i<4;i++){
  const a=wall(f,5.116,5.176,i);
  if(!i||i===2)door(a,0,1.597,'walnut',2.259);
  else for(const s of sides)light(a,s*1.071,1.389,1.087,1.636,null,true);
  if(f.detail){
   a.box(0,-.032,3.812,5.477,.22,.218,'limestone');
   for(const j of sides){
    a.box(2.367*j,-.026,.829,.42,.368,3.376,'basalt');
    if(f.detail>1){
     for(let z=1;z<=4;z++)a.box(2.359*j,-.07,.267+z*.717,.511,.341,.243,'limestone');
     if(i%2===0)bracketLight(a,1.568*j,-.04,3.103);
    }
   }
  }
 }
 const base=4.601,top=11.858,span=z=>2.067-.061*(z-base);
 for(const s of sides)for(const j of sides){
  const p=z=>[s*span(z),j*span(z),z];
  line(f,p(base-.053),p(top+.08),.314,'walnut');
  if(f.detail){
   for(const z of [base,base+2.381,base+4.804,top-.312]){
    const [x,y]=p(z);
    f.box(x,y,z,.374,.374,.216,'iron');
    if(f.detail>1){
     f.box(x,y,z+.158,.395,.395,.045,'brass');
     f.ellipsoid(x+s*.195,y,z+.08,.052,.064,.064,'brass',6,3);
    }
   }
   for(const [x,y] of [[3.033,1.816],[1.816,3.033]]){
    line(f,p(top-1.993),[s*x,j*y,top],.199,'cedar');
   }
  }
 }
 for(let i=0;i<4;i++){
  const a=f.frame(0,0,0,i*Q);
  for(let j=0;j<3;j++){
   const z=base+(top-base)*j/3,z1=z+(top-base)/3,r=span(z),t=span(z1);
   a.box(0,-r,z,2*r+.243,.19,.198,'walnut');
   const d=(i+j)%2===0?1:-1;
   line(a,[d*r,-r+.066,z+.112],[-d*t,-t+.066,z1-.053],.148,'cedar');
   if(f.detail){
    line(a,[-d*r,-r-.079,z+.112],[d*t,-t-.079,z1-.053],.143,'oak');
    if(f.detail>1){
     a.rod([0,-.5*(r+t)-.2,(z+z1)/2],[0,-.5*(r+t)-.152,(z+z1)/2],.086,'brass',8);
     a.box(0,-r,z-.107,2*r+.273,.231,.101,'oak');
    }
   }
  }
 }
 if(f.detail){
  for(const s of sides)line(f,[s*.386,-1.414,4.614],[s*.386,.467,11.831],.126,'oak');
  for(let i=1;i<25;i++)f.box(0,-1.414+1.881*i/25,4.614+7.217*i/25,.872,.13,.107,'cedar');
 }
 f.box(0,0,top-.16,6.473,6.431,.289,'walnut');
 f.box(0,0,top+.111,6.697,6.665,.221,'cedar');
 f.box(0,0,top+.304,3.732,3.712,1.189,ochre);
 if(f.detail>1){
  // A spyglass on a timber tripod in the open gallery.
  const scope=f.frame(.831,-2.778,top+.311,.315);
  for(const [x,y] of [[-.367,.35],[.39,.251],[-.085,-.338]])line(scope,[x,y,0],[0,0,1.431],.076,'oak');
  scope.rod([0,.54,1.543],[0,-1.327,1.276],.083,'brass',9,.193);
  scope.rod([0,-1.287,1.276],[0,-1.451,1.258],.214,'iron',10);
  scope.rod([0,-1.444,1.258],[0,-1.464,1.255],.166,'glass',10);
 }
 f.box(0,0,top+2.824,4.411,4.417,.541,'wood');
 for(let i=0;i<4;i++){
  const a=f.frame(0,0,top+.294,i*Q);
  a.box(-1.853,-1.853,0,.226,.242,2.862,'walnut');
  a.box(0,-3.138,.914,6.419,.185,.143,'oak');
  if(f.detail){
   for(let j=-5;j<=5;j++)a.box(.568*j,-3.142,0,.119,.121,.98,'cedar');
   a.box(0,-3.147,.081,6.397,.126,.093,'oak');
   a.box(0,-1.887,1.171,4.136,.252,.176,'walnut');
   a.box(0,-2.137,2.647,4.757,.284,.237,jade);
   for(const s of sides){
    line(a,[s*1.864,-1.842,1.847],[s*1.045,-1.842,2.664],.161,'cedar');
    if(f.detail>1){
     a.box(s*3.142,-3.143,0,.21,.218,1.126,'walnut');
     a.post(s*3.142,-3.143,1.038,.263,.153,'brass',6,.018);
    }
   }
   if(f.detail>1){
    for(let j=-4;j<=4;j++)diamond(a,j*.469,-2.29,2.748,.124,.088,'gold');
    for(let j=-4;j<=4;j++)a.box(.693*j,-2.775,2.874,.134,1.552,.163,'oak');
    for(let j=0;j<10;j++)line(a,[-2.828+j*.573,-3.164,.123],[-2.251+j*.573,-3.164,.874],.054,'iron');
   }
  }
 }
 lantern(f,0,0,top+3.064,1.858);
 roof(f,7.183,7.148,top+3.363,2.751,'roof',3.369);
 banner(f,0,0,top+6.017,.567);
}
function logPile(k,x,y,a){
 const f=siteFrame(k,x,y,a,3.194,1.55);
 f.block(0,0,3.36,1.671);
 for(const s of sides){
  f.box(0,s*.599,-.226,3.26,.241,.421,'walnut');
  upright(f,1.511*s,0,1.513,.17,'oak',.142);
 }
 if(!f.detail){f.box(0,0,.141,2.887,1.523,1.128,'cedar');return}
 for(let j=0;j<4;j++)for(let i=0;i<9-j;i++){
  const x=(i-(8-j)*.5)*.303,h=.317+.274*j,y=.754+.082*sin(i*16.341+j*3);
  f.rod([x,-y,h],[x,y,h],.152,i%2?'walnut':'oak',k.detail>1?7:5,.153);
  if(f.detail>1)for(const t of sides){
   f.rod([x,t*y,h],[x,t*(y+.014),h],.125,'rope',7,.126);
   f.rod([x,t*(y+.012),h],[x,t*(y+.026),h],.06,'cedar',6);
  }
 }
}
function beacon(k,x,y){
 const a=siteFrame(k,x,y,0,2.211,2.211);
 a.circle(0,0,1.28);
 a.post(0,0,-.543,1.227,1.24,'basalt',8,1.118);
 a.post(0,0,.657,1.422,.879,'sandstone',8,.748);
 profile(a,12,[[.717,1.928],[1.135,2.193],[1.234,2.372,'brass'],[.679,2.52],[1.261,3.325,'copper'],[1.274,3.441],[0,3.343,'walnut']],'iron');
 if(!a.detail)return;
 for(let i=0;i<8;i++){
  const f=a.frame(0,0,0,i*Q/2);
  f.box(0,-.779,.817,.537,.174,.934,ink);
  diamond(f,0,-.878,1.29,.193,.339,'gold');
  line(f,[0,-.617,2.409],[0,-1.338,3.821],.114,'iron');
  f.post(0,-1.338,3.771,.243,.104,'brass',6,.032);
  f.rod([-.466,-.67,3.382],[.674,.547,3.742],.136,'cedar',6);
 }
 for(const z of [.589,1.884])a.post(0,0,z,.162,1.017,'limestone',8);
}
function sunDial(k,x,y){
 // The dial faces the pass. Triangular gnomon and inset bronze hour lines.
 const f=siteFrame(k,x,y,.218,1.571,1.571);
 f.circle(0,0,1.023);
 f.post(0,0,-.293,.584,.825,'basalt',8,.727);
 f.post(0,0,.267,.713,.428,'limestone',8,.349);
 f.post(0,0,.947,.174,.943,'sandstone',12,1.038);
 if(!k.detail)return;
 f.post(0,0,1.106,.057,.947,jade,16);
 f.face([[0,-.288,1.161],[0,.092,1.749],[0,.461,1.161]],'brass');
 if(k.detail>1){
  profile(f,32,[[.928,1.174],[.999,1.162],[1.042,1.123]],'brass');
  for(let i=0;i<24;i++){
   const a=TAU*i/24,r=i%3?.693:.473;
   line(f,[r*sin(a),r*cos(a),1.177],[.881*sin(a),.881*cos(a),1.177],i%3?.024:.039,'gold');
  }
  for(const z of [.263,.398,.861])f.post(0,0,z,.106,.493,'brass',8);
  for(const t of sides)line(f,[0,t*.378+.085,1.169],[0,.092,1.749],.032,'gold');
 }
}
function watch(k){
 watchTower(siteFrame(k,-10.132,5.307,-.652,5.611,5.766));
 const lodge=siteFrame(k,12.43,2.817,1.275,9.463,5.782);
 house(lodge,9.463,5.782,4.182,dye('limestone','#c79f78'),ink,2.187,ruby,false);
 const aw=lodge.frame(0,-4.13,0);
 for(const i of sides){
  aw.block(i*2.358,-.821,.498,.511);
  upright(aw,2.358*i,-.821,3.092,.272,'oak',.779);
  if(aw.detail){
   line(aw,[2.358*i,-.821,2.302],[1.79*i,-.821,3.077],.16,'cedar');
   lantern(aw,i*1.742,-.798,2.955,.879);
  }
 }
 roof(aw,5.869,3.423,3.083,1.334,'shingle',1.43);
 aw.box(0,-.821,2.94,5.173,.284,.236,'walnut');
 beacon(k,-6.832,-10.26);
 logPile(k,-10.448,-6.743,-.719);
 logPile(k,-12.903,-4.326,-.944);
 const shelter=siteFrame(k,-12.253,-5.467,-.806,6.886,3.724);
 leanTo(shelter,6.886,3.724,3.533,'shingle');
 bench(k,-6.554,10.483,-.697);
 sunDial(k,7.888,10.307);
 cart(k,9.157,-8.843,.308,1);
 for(const [x,y] of [[8.046,-3.211],[6.936,5.493],[-6.496,2.287],[-8.637,9.669]])planter(k,x,y,1.326,'gold');
 keg(k,8.884,7.334);keg(k,9.691,7.564,.926);
 rail(k,[[-7.612,13.916],[-12.616,13.882],[-15.143,10.611],[-16.78,7.261]],'walnut',1.011);
}

export const plains=[
 {id:'market',name:'三街道の市',x:21.577,y:799.11,yaw:-.24059,radius:26,view:[-.364,-13.89,.026,.092],
  note:'道しるべの先に三色の旗が連なる。鐘楼と市の回廊の間を抜ける道は麦畑へ続く。',build:market},
 {id:'paddock',name:'牧場の門',x:21,y:1049,yaw:.42983,radius:24,view:[-.292,-7.873,-.811,.174],
  note:'蹄鉄を飾った門の奥で、馬が干し草に鼻を寄せる。右後ろを振り返ると乳製品の店。日中は乳缶と丸いチーズが並ぶ。',build:paddock},
 {id:'harvest',name:'麦の穀倉',x:-48,y:1299,yaw:-.28972,radius:23,view:[1.607,-22.63,.042,.119],
  note:'軒先の滑車で荷車から麦袋を吊り上げる。向かいの丸い穀倉は、床を高く上げて風を通す。',build:harvest},
 {id:'windmill',name:'ラータの風車',x:-9,y:1433,yaw:.76192,radius:26,view:[1.18,-22.75,.226,.212],
  note:'丘の風を受けて白い帆が回る。石臼の脇には、挽いた粉を運ぶための袋が並ぶ。',build:windmill},
 {id:'waysidewell',name:'泉の茶屋',x:43,y:1616,yaw:-.20323,radius:20,view:[3.968,-18.231,-.203,.129],
  note:'右手に白鷺が立つ水盤。向かいの藤棚の下には茶器と、街道を見渡せる腰掛けがある。',build:waysidewell},
 {id:'watch',name:'岩壁の見張り所',x:91,y:1866,yaw:-.28272,radius:22,view:[1.493,-21.588,-.233,.24],
  note:'赤い旗が目印の物見櫓。街道を渡って見張りの小屋を回り込むと、石の日時計がある。',build:watch},
 {id:'cut',name:'石切場の門',x:125,y:2074,yaw:-.116,radius:24,view:[-1.76,-22.7,.061,.214],
  note:'山羊の石像が街道を見下ろす。大きなアーチをくぐり、振り返ると金の星がもう一つ。',build:cut}
];
