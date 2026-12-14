// Two separate uses for the same shower. The gauge is out in the open,
// well clear of the collection tiles. Those feed the little seed bed.
import {m,lathe,line,hoop,sides,tau,lod,grade,strip,noise,worn,grit,rivet} from './airshed-kit.js';
import {pitchLine as run,wetTiles,soakDepth} from './rain-tiles.js';
import {sow,soak} from './seed-bed.js';
const {cos,sin,PI,hypot}=Math;
const china=['plaster','#eed7a0'],ink=['slate','#254458'],blue=['verdigris','#2b6b70'];
const water=['water','#306367'],runnel=['runnel','#336a6e'];
const cupX=-1.149,cupY=-.177,rackX=.672;
function channel(k,x,pts){
 // Signed distance from the last tile lip.
 let arc=0;
 for(let i=1;i<pts.length;i++)arc-=hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);
 for(let i=0;i<pts.length-1;i++){
  const [y0,z0,w0]=pts[i],[y1,z1,w1]=pts[i+1];
  const next=arc+hypot(y1-y0,z1-z0);
  k.face([[x-w0,y0,z0],[x-w1,y1,z1],[x+w1,y1,z1],[x+w0,y0,z0]],
   runnel,[[arc,128-w0],[next,128-w1],[next,128+w1],[arc,128+w0]]);
  arc=next;
 }
}
function measure(k){
 const [lo,hi]=grade(k,cupX,cupY,.743,.74);
 const f=k.frame(cupX,cupY,hi,-.071);
 f.circle(0,0,.389);
 const n=lod(k,7,10,28);
 lathe(f,0,0,0,[[lo-hi-.147,0],[lo-hi-.147,.386,m.darkStone],[.114,.381,m.grey],
  [.177,.309,m.sand],[.494,.288,m.sand],[.552,.349,m.chalk],[.626,.346,m.grey],[.626,0,m.chalk]],k.detail?10:7);
 const a=f.frame(0,0,.626);
 if(!k.detail){
  lathe(a,0,0,0,[[0,0],[0,.246,china],[.475,.246,china],[.475,.214,china],[.117,.214,china],[.117,0,water]],n);
  return;
 }
 // A straight bore and a free water surface. One mark every centimetre
 // on the removable dipping rule, with the fifths fired into the wall.
 lathe(a,0,0,0,[[0,0],[0,.228,m.heart],[.031,.255,m.kiln],[.061,.255,m.glaze],
  [.074,.245,ink],[.091,.247,china],[.108,.247,blue],[.374,.247,china],
  [.387,.247,blue],[.417,.247,china],[.423,.264,blue],[.457,.264,m.glaze],
  [.475,.251,blue],[.475,.218,china],[.461,.214,ink],[.351,.214,china],
  [.117,.214,china],[.117,0,water]],n);
 // The slip of boxwood sits on the floor of the cup, captured at the back.
 a.box(0,.176,.025,.062,.022,.561,m.ash);
 a.box(0,.217,.475,.079,.116,.022,m.brown);
 a.box(0,.271,.397,.079,.022,.086,m.hammer);
 if(k.detail!==2)return;
 for(let i=10;i<=52;i++){
  const w=i%10===0?.054:i%5===0?.042:.021;
  a.box(.028-w*.5,.163,.025+i*.01,w,.006,i%5?.0028:.0047,i===15||i===30?m.red:ink);
 }
 hoop(a,0,.177,.569,.012,.012,.004,m.iron,'y',10);
 a.box(0,.164,.537,.068,.026,.016,m.red);
 // Flat, fitted slip over the facets. Align the graduations with the rule.
 for(let i=0;i<28;i++){
  const A=tau*i/28,B=A+tau/28;
  const P=(u,r,z)=>[r*(sin(A)*(1-u)+sin(B)*u),r*(cos(A)*(1-u)+cos(B)*u),z];
  const col=i%2?blue:ink;
  if(i>=12&&i<=15){
   const j=i-12;
   for(let t=0;t<6;t++){
    if(j===3&&t%2||j===0)continue;
    const h=.125+.05*t;
    a.face([P(.02,.248,h),P(.97,.248,h),P(.97,.248,h+.009),P(.02,.248,h+.009)],t===1?m.red:ink);
   }
  }else{
   // An ear of grain in the slip, repeated around the potter's wheel.
   const h=.148+.023*sin(A*4);
   a.face([P(.08,.2485,h),P(.51,.2485,h+.096),P(.91,.2485,h+.018),P(.5,.2485,h-.024)],col);
   a.face([P(.24,.2485,.29),P(.73,.2485,.344),P(.88,.2485,.291)],m.buff);
  }
  if(i<4||i>23)for(let j=0;j<=6;j++){
   const h=.125+.05*j;
   if(j%2&&i!==1&&i!==26)continue;
   a.face([P(.015,.2125,h),P(.985,.2125,h),P(.985,.2125,h+.007),P(.015,.2125,h+.007)],j===1?m.red:ink);
  }
 }
 for(const s of sides){
  const b=a.frame(0,0,0,s*PI/2);
  b.box(0,-.262,-.017,.071,.044,.089,m.brown);
  b.box(0,-.251,.027,.049,.023,.054,m.hammer);
  rivet(b,0,-.283,.009,.014);
 }
 // A fracture arrested with three staples. The stone was reused as the base.
 const joint=[[.097,.443],[.08,.381],[.09,.325],[.022,.233],[.032,.174],[.011,.148]].map(([x,z])=>{
  const r=z<.177?.309+(.177-z)*1.142:.309-(z-.177)*.066;
  return [x,-r*cos(PI/10)-.002,z];
 });
 line(f,joint,.0046,m.fig,4);
 for(const [x,y,z] of [joint[1],joint[2],joint[3]]){
  line(f,[[x-.057,y+.024,z-.006],[x-.057,y-.008,z-.002],[x+.058,y-.009,z+.009],[x+.058,y+.051,z+.012]],.007,m.iron,5);
 }
 for(const s of sides)worn(f,.302*s,-.27,.218,.166,.44*s,s+6,m.darkStone,.036);
 grit(f,-.121,.124,.732,.782,29);
}
// U-shaped covers overlap down the slope. Keep the throat open at both ends.

function tile(k,x,back,lip,r,c,level,deep=.112){
 const n=lod(k,x===0?4:3,6,14);
 const at=(i,y,R,lift=0)=>{
  // A corner of the old outlet tile has broken away.
  const cut=y===lip&&r<.14&&i<.35*n?.083*(1-i/(.35*n))*(.8+.31*noise(i)):0;
  return [x+R*cos(PI*i/n),y+cut,level(y+cut)+lift-deep*(R/r)*sin(PI*i/n)];
 };
 const inside=r-.021;
 for(let j=0;j<n;j++){
  const a=j,b=j+1,high=.035;
  strip(k,at(a,back,inside),at(b,back,inside),at(b,lip,inside,high),at(a,lip,inside,high),c);
  if(!k.detail)continue;
  strip(k,at(b,back,r),at(a,back,r),at(a,lip,r,high),at(b,lip,r,high),m.kiln);
  for(const y of [back,lip]){
   const h=y===back?0:high;
   k.face([at(a,y,inside,h),at(b,y,inside,h),at(b,y,r,h),at(a,y,r,h)],c);
  }
  if(k.detail===2&&j>=6&&j<=7){
   // Damp streaks reach the lip on the two older courses.
   const t=at(a,back,inside-.002),u=at(b,back,inside-.002);
   if(c!==m.buff)strip(k,t,u,at(b,lip,inside-.002,high),at(a,lip,inside-.002,high),m.kiln);
  }
 }
 if(k.detail)for(const i of [0,n])k.face([at(i,back,r),at(i,back,inside),at(i,lip,inside,.035),at(i,lip,r,.035)],m.buff);
}
function rack(k){
 wetTiles(k);
 k.block(0,.562,1.078,1.487);
 for(const y of [0,1.147]){
  const z=run(y)-.105;
  for(const s of sides){
   const x=s*.426,b=k.g(x,y)-.124;
   k.box(x,y,b,.116,.103,z-b-.096,m.dry);
   if(!k.detail)continue;
   k.beam([x,y,z-.416],[x*.32,y,z-.109],.066,.066,m.oak);
   if(k.detail===2){
    k.box(x,y,z-.244,.138,.128,.066,m.iron);
    rivet(k,x,y-.064,z-.206,.015);
    worn(k,x,y,.179,.163,.47*y,5+s,m.darkStone,.043);
   }
  }
  k.box(0,y,z-.121,1.099,.122,.129,m.heart);
  if(k.detail)for(const s of sides)rivet(k,s*.426,y-.061,z-.064,.018);
 }
 for(const s of sides){
  if(k.detail){
   k.beam([s*.434,-.217,run(-.217)-.155],[s*.434,1.332,run(1.332)-.155],.085,.099,m.oak);
   k.beam([s*.425,.021,.224],[s*.425,1.121,.771],.085,.072,m.dry);
   for(const x of [s*.17,s*.517])k.beam([x,-.174,run(-.174)-.045],[x,1.348,run(1.348)-.045],.046,.127,m.heart);
  }
 }
 for(let i=-1;i<=1;i++){
  if(!k.detail){
   tile(k,i*.346,1.338,-.265,.173,m.tile,run);
   continue;
  }
  for(let j=0;j<4;j++){
   const y=1.338-.378*j,lip=y-.469;
   tile(k,i*.346,y,lip,.173,j===2&&i===1?m.buff:(i+j)%2?m.tile:['plaster','#9e472d'],run);
  }
 }
}
function bed(k){
 const [lo,hi]=grade(k,0,-1.471,1.218,1.044);
 const h=hi+.126;
 k.course?.('chalk',h+soakDepth);
 soak(k,h);
 k.block(0,-1.471,1.271,1.047);
 k.box(0,-1.471,lo-.052,1.191,.962,h-lo+.028,['plaster','#5a4635']);
 for(const s of sides){
  k.box(.604*s,-1.471,lo-.052,.068,1.04,h-lo+.077,m.dry);
  k.box(0,-1.471+.487*s,lo-.044,1.203,.074,h-lo+.081,m.oak);
 }
 sow(k,h);
 if(k.detail!==2)return;
 for(const s of sides){
  for(const d of sides){
   const x=.536*s,y=-1.471+.41*d;
   k.post(x,y,k.g(x,y)-.036,h+.11-k.g(x,y),.042,m.heart,6,.033);
   rivet(k,x,y-.113,h-.016,.012);
  }
  for(let i=0;i<21;i++){
   const x=.477*sin(9.45*i+s),y=-1.471+s*(.028+.326*noise(37*i+s)),r=.014+.016*noise(i+s);
   if(hypot(x,y+1.173)>.145)k.ellipsoid(x,y,h-.002,r*1.28,r,r*.61,i%3?['loam','#654935']:m.fig,7,4,i);
  }
 }
}
const outY0=-.634,outY1=-1.112,outR=.11,outIn=.092,outDeep=.072,outDeepIn=.056;
const outFloor=y=>.3925+(y-outY0)*.48;
const outRim=y=>outFloor(y)+outDeepIn;
const wetTile=['plaster','#96472c'];
const mossRim=['moss','#656d34'];
function outletTile(k){
 const n=lod(k,4,8,16);
 const cut=i=>i<.32*n&&(k.detail||i===0)?.076*(1-i/(.32*n))*(.82+.28*noise(i+3)):0;
 const pt=(i,y,inner)=>{
  const a=PI*i/n,R=inner?outIn:outR,D=inner?outDeepIn:outDeep;
  const yy=y===outY1?y+cut(i):y;
  return [R*cos(a),yy,outRim(yy)-D*sin(a)];
 };
 for(let j=0;j<n;j++){
  const a=j,b=j+1,mid=sin(PI*(j+.5)/n);
  const innerMat=k.detail===2?(mid>.92?m.kiln:mid>.76?wetTile:m.tile):m.tile;
  strip(k,pt(a,outY0,true),pt(b,outY0,true),pt(b,outY1,true),pt(a,outY1,true),innerMat);
  if(!k.detail)continue;
  strip(k,pt(b,outY0,false),pt(a,outY0,false),pt(a,outY1,false),pt(b,outY1,false),m.kiln);
  const lipMat=j<.32*n?m.buff:m.tile;
  k.face([pt(a,outY1,true),pt(b,outY1,true),pt(b,outY1,false),pt(a,outY1,false)],lipMat);
  k.face([pt(b,outY0,true),pt(a,outY0,true),pt(a,outY0,false),pt(b,outY0,false)],m.tile);
 }
 if(k.detail)for(const i of [0,n]){
  const top=i===0
   ?[pt(i,outY0,false),pt(i,outY0,true),pt(i,outY1,true),pt(i,outY1,false)]
   :[pt(i,outY0,true),pt(i,outY0,false),pt(i,outY1,false),pt(i,outY1,true)];
  k.face(top,m.buff);
 }
}
function outletSaddle(k,zBase){
 const n=lod(k,4,8,16),y0=-.635,y1=-.7275,w=.112;
 const top=(i,y)=>{
  const a=PI*i/n;
  const z=Math.min(outRim(y)-outDeep*sin(a)-.0025,outRim(y)-.016);
  return [outR*cos(a),y,z];
 };
 for(let j=0;j<n;j++){
  const a=j,b=j+1;
  const A0=top(a,y0),B0=top(b,y0),A1=top(a,y1),B1=top(b,y1);
  const cradleMat=k.detail===2&&j>0&&j<n-1?m.chalk:m.sand;
  strip(k,A0,B0,B1,A1,cradleMat);
  strip(k,[A1[0],y1,zBase],[B1[0],y1,zBase],B1,A1,m.sand);
  if(k.detail)strip(k,[B0[0],y0,zBase],[A0[0],y0,zBase],A0,B0,m.sand);
 }
 // Close the 2 mm mortar shoulders between the outer tile curve and cheek stones.
 if(!k.detail)return;
 for(const s of sides){
  const i=s>0?0:n,T0=top(i,y0),T1=top(i,y1),xe=s*w;
  if(s>0){
   strip(k,T0,[xe,y0,T0[2]],[xe,y1,T1[2]],T1,m.chalk);
   strip(k,[T1[0],y1,zBase],[xe,y1,zBase],[xe,y1,T1[2]],T1,m.sand);
   strip(k,[xe,y0,zBase],[T0[0],y0,zBase],T0,[xe,y0,T0[2]],m.sand);
  }else{
   strip(k,[xe,y0,T0[2]],T0,T1,[xe,y1,T1[2]],m.chalk);
   strip(k,[xe,y1,zBase],[T1[0],y1,zBase],T1,[xe,y1,T1[2]],m.sand);
   strip(k,[T0[0],y0,zBase],[xe,y0,zBase],[xe,y0,T0[2]],T0,m.sand);
  }
 }
 // Projecting stone corbel cradling the tile where it leaves the south face.
 const cy0=y1,cy1=-.792,cw=.092,zBackBot=.228,zFrontBot=.268;
 const prof=[[-cw,.022],[-.052,.004],[0,-.004],[.052,.004],[cw,.022]];
 const up=(idx,y)=>[prof[idx][0],y,outFloor(y)-.016+prof[idx][1]];
 for(let j=0;j<prof.length-1;j++){
  const A0=up(j,cy0),B0=up(j+1,cy0),A1=up(j,cy1),B1=up(j+1,cy1);
  strip(k,B0,A0,A1,B1,m.grey);
  strip(k,[A1[0],cy1,zFrontBot],[B1[0],cy1,zFrontBot],B1,A1,m.grey);
 }
 const L0=up(0,cy0),L1=up(0,cy1),R0=up(prof.length-1,cy0),R1=up(prof.length-1,cy1);
 strip(k,[-cw,cy0,zBackBot],[-cw,cy1,zFrontBot],L1,L0,m.darkStone);
 strip(k,[cw,cy1,zFrontBot],[cw,cy0,zBackBot],R0,R1,m.darkStone);
 strip(k,[-cw,cy0,zBackBot],[cw,cy0,zBackBot],[cw,cy1,zFrontBot],[-cw,cy1,zFrontBot],m.darkStone);
 if(k.detail===2)k.box(0,-.7465,.19,.152,.038,.052,m.darkStone);
}
function chamferCap(k,x,y,z,w,d,h,inset,mat){
 const hw=w*.5,hd=d*.5,iw=hw-inset,id=hd-inset;
 const lo=[[x-hw,y-hd,z],[x+hw,y-hd,z],[x+hw,y+hd,z],[x-hw,y+hd,z]];
 const hi=[[x-iw,y-id,z+h],[x+iw,y-id,z+h],[x+iw,y+id,z+h],[x-iw,y+id,z+h]];
 k.face(hi,mat);
 for(let i=0;i<4;i++){const j=(i+1)%4;k.face([lo[i],lo[j],hi[j],hi[i]],mat)}
}
function mossPad(k,x,y,z,rx,ry,h,turn,seed){
 const f=k.frame(x,y,z,turn),n=7+(seed%2);
 let prev;
 for(let i=0;i<=n;i++){
  const t=(i%n)*tau/n,u=seed*29+i%n;
  const X=rx*cos(t)*(.76+.24*noise(u)),Y=ry*sin(t)*(.78+.22*noise(u+11));
  const row=[[X,Y,.0008],[X*.74,Y*.74,h*(.86+.14*noise(u+17))]];
  if(prev){
   f.face([prev[0],row[0],row[1],prev[1]],mossRim);
   f.face([prev[1],row[1],[0,0,h]],m.lichen);
  }
  prev=row;
 }
}
function flagstone(k,x,y,a,b,turn,seed,mat=m.grey,h=.026){
 const f=k.frame(x,y,0,turn),n=7+(seed%3);
 let prev;
 for(let i=0;i<=n;i++){
  const t=(i%n)*tau/n,u=seed*39+i%n;
  const X=a*cos(t)*(.78+.22*noise(u)),Y=b*sin(t)*(.81+.19*noise(u+7));
  const p=(l,z)=>[X*l,Y*l,f.g(X*l,Y*l)+z];
  const row=[p(1,-.076),p(.94,h*.56),p(.82,h*(.93+.08*noise(u+19)))];
  if(prev){
   f.face([prev[0],row[0],row[1],prev[1]],m.darkStone);
   f.face([prev[1],row[1],row[2],prev[2]],noise(u)>.82?m.grey:mat);
   f.face([prev[2],row[2],[0,0,f.g(0,0)+h]],mat);
  }
  prev=row;
 }
}
function cistern(k){
 // The centre of the south lip is recessed into a stone spillway notch.
 // A chipped cover tile rests on a carved saddle and corbel into the seed bed.
 const [lo]=grade(k,0,-.422,1.194,.622);
 k.block(0,-.422,1.194,.622);
 // Stepped stone footing anchored into the sloped turf.
 if(k.detail)k.box(0,-.422,lo-.105,1.234,.653,.068-lo+.105,m.darkStone);
 // Main dark stone plinth: full width up to 0.312, split around the spillway notch above.
 const zSplit=.312;
 k.box(0,-.422,lo-.094,1.192,.611,zSplit-lo+.094,m.darkStone);
 k.box(0,-.36825,zSplit,1.192,.5035,.363-zSplit,m.darkStone);
 for(const s of sides)k.box(.355*s,-.67375,zSplit,.482,.1075,.363-zSplit,m.darkStone);
 // Sandstone water-table course: split behind and outside the spillway cheeks.
 k.box(0,-.37575,.363,1.167,.4885,.033,m.sand);
 if(k.detail)for(const s of sides)k.box(.37175*s,-.66425,.363,.4235,.0885,.033,m.sand);
 else for(const s of sides)k.box(.34775*s,-.66425,.363,.4715,.0885,.033,m.sand);
 // Calm receiving basin water (top strictly at z=0.402 for dew-courses landing).
 k.box(0,-.41625,.393,1.012,.4475,.009,water);
 // Dressed upper coping walls enclosing the cistern and framing the spillway notch.
 if(k.detail===2){
  k.box(0,-.157,.396,1.187,.098,.084,m.chalk);
  k.box(0,-.157,.48,1.193,.104,.026,m.chalk);
 }else k.box(0,-.157,.396,1.187,.098,.11,m.chalk);
 for(const s of sides){
  if(k.detail===2){
   k.box(.546*s,-.42175,.396,.093,.4315,.08,m.sand);
   k.box(.546*s,-.42175,.476,.099,.4255,.026,m.sand);
   k.box(.37675*s,-.682,.396,.4335,.089,.082,m.grey);
   k.box(.378*s,-.682,.478,.436,.095,.029,m.grey);
   k.box(.136*s,-.682,.363,.048,.097,.134,m.chalk);
   chamferCap(k,.136*s,-.682,.497,.048,.097,.014,.007,m.chalk);
  }else if(k.detail===1){
   k.box(.546*s,-.42175,.396,.093,.4315,.106,m.sand);
   k.box(.37675*s,-.682,.396,.4335,.089,.111,m.grey);
   k.box(.136*s,-.682,.363,.048,.097,.148,m.chalk);
  }else{
   k.box(.546*s,-.42175,.396,.093,.4315,.106,m.sand);
   k.box(.35275*s,-.682,.396,.4815,.089,.111,m.grey);
  }
 }
 k.block(0,-.848,.292,.329);
 outletSaddle(k,zSplit);
 outletTile(k);
 channel(k,0,k.detail===2
  ?[[-.64,.4018,.054],[-.68,.3802,.046],[-.745,.3474,.039],[-.92,.2624,.034],[-1.112,.1699,.031]]
  :k.detail===1
  ?[[-.64,.4018,.051],[-.68,.3802,.044],[-.745,.3474,.037],[-.92,.2624,.033],[-1.112,.1699,.03]]
  :[[-.64,.4018,.044],[-.745,.3474,.029],[-1.112,.1699,.024]]);
 if(k.detail===2){
  // Subtle asymmetric moss where spray and overflow keep the coping damp.
  mossPad(k,-.49,-.682,.507,.072,.038,.006,.14,3);
  mossPad(k,-.136,-.69,.511,.015,.024,.005,-.08,7);
  mossPad(k,.525,-.674,.507,.052,.032,.005,-.22,11);
  // Grounded fieldstone corner and apron pavers at the foot of the cistern.
  flagstone(k,.655,-.672,.145,.165,.92,9,m.grey,.03);
  flagstone(k,-.648,-.658,.128,.142,-.78,7,m.sand,.026);
  flagstone(k,-.215,-.835,.138,.095,.18,13,m.grey,.024);
  flagstone(k,.175,-.842,.122,.088,-.24,17,m.sand,.022);
  grit(k,.84,-.38,.22,.48,41,8);
 }
}
export function rainTiles(k){
 measure(k);
 const a=k.frame(rackX,0,k.g(rackX,0));
 rack(a);cistern(a);bed(a);
}
