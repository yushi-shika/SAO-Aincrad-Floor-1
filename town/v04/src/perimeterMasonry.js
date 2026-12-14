import {plant} from './perimeterPlanting.js';
import {mosaicFloor} from './perimeterPaving.js';
import * as T from '../../../work/node_modules/three/build/three.module.js';
import {rnd} from './perimeterSurvey.js';

const {sin,cos,hypot,min,max,ceil,abs,PI}=Math;
const tau=2*PI;
const iron=37,gilt=64,copper=43,bronze=38,oak=41,glass=35,slate=69,dark=14,jade=40;
const provinces=[
 {stone:60,trim:66,dress:7,roof:10,ridge:43,screen:90},  // South. The old warm ochre vaults.
 {stone:78,trim:98,dress:6,roof:75,ridge:40,screen:90}, // East. Copper and pale sea limestone.
 {stone:69,trim:78,dress:60,roof:5,ridge:38,screen:37}, // North. Schist, iron, narrow lights.
 {stone:81,trim:7,dress:4,roof:12,ridge:43,screen:41}   // West. The cedar colonnades.
];
const textureScale=new Float32Array(110).fill(.477);
for(const id of [60,78,98,66,69,81,7,6])textureScale[id]=id===60?.217:id===66?.455:id===98?.229:.415;

// Each span is one indexed mesh, not a Three.js object for every stone.
// Plane projection keeps the same texel density on angled piers and arches.
class Masonry{
 constructor(lod){this.lod=lod;this.near=lod===2;this.p=[];this.uv=[];this.stone=[];this.index=[]}
 face(id,a,b,c,d,shade=1){
  const n=this.p.length/3,x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2];
  const u=c[0]-a[0],v=c[1]-a[1],w=c[2]-a[2];
  const ax=y*w-z*v,ay=z*u-x*w,az=x*v-y*u;
  let s=textureScale[id]||.35;
  const flat=abs(az)>abs(ax)+abs(ay);
  const len=hypot(ax,ay)||1,tx=flat?s:ay*s/len,ty=flat?0:-ax*s/len;
  const high=Array.isArray(shade)?shade[1]:shade,low=Array.isArray(shade)?shade[0]:shade;
  for(let j=0;j<(d?4:3);j++){
   const p=j===0?a:j===1?b:j===2?c:d;
   this.p.push(p[0],p[1],p[2]);
   this.uv.push(p[0]*tx+p[1]*ty,p[flat?1:2]*s);
   this.stone.push(id,j<2?low:high);
  }
  this.index.push(n,n+1,n+2);
  if(d)this.index.push(n,n+2,n+3);
 }
 side(id,b,t,shade=1){
  for(let j=0;j<b.length;j++){const k=(j+1)%b.length;this.face(id,b[j],b[k],t[k],t[j],shade)}
 }
 lid(id,t,shade=1){
  if(t.length===4)this.face(id,...t,shade);
  else for(let j=1;j+1<t.length;j++)this.face(id,t[0],t[j],t[j+1],null,shade);
 }
 // Local x follows the parapet, y points inland, z is true height.
 box(P,id,x,y,b,t,w,d=w,shade=1,w2=w,d2=d){
  const rect=(z,w,d)=>[P(x-w*.5,y-d*.5,z),P(x+w*.5,y-d*.5,z),P(x+w*.5,y+d*.5,z),P(x-w*.5,y+d*.5,z)];
  const lower=rect(b,w,d),upper=rect(t,w2,d2);
  this.side(id,lower,upper,shade);this.lid(id,upper,Array.isArray(shade)?shade[1]:shade);
 }
 // A stack of frusta. Each entry specifies the finish and occlusion of the
 // face rising TO that ring. The first ring is the foot of the casting.
 lathe(P,x,y,rows,n=8,turn=PI/n,close=true){
  let ring;
  for(const [h,r,id,shade] of rows){
   const upper=[];
   for(let i=0;i<n;i++){
    const a=i*tau/n+turn;
    upper.push(P(x+r*cos(a),y+r*sin(a),h));
   }
   if(ring)this.side(id,ring,upper,shade);
   ring=upper;
  }
  if(close)this.lid(rows[rows.length-1][2],ring);
 }
 // A rectangular metal or wood member, including the two return faces.
 bar(P,id,a,b,w,d=w,shade=1){
  const dx=b[0]-a[0],dz=b[2]-a[2],norm=hypot(dx,dz)||1;
  const u=-dz*.5*w/norm,v=dx*.5*w/norm,f=.5*d;
  const end=([x,y,z])=>[P(x-u,y-f,z-v),P(x-u,y+f,z-v),P(x+u,y+f,z+v),P(x+u,y-f,z+v)];
  this.side(id,end(a),end(b),shade);
 }
 // Thin applied relief, used on medallions and inlaid window bars.
 strip(P,id,x0,z0,x1,z1,y,w,shade=1){
  const dx=x1-x0,dz=z1-z0,f=.5*w/(hypot(dx,dz)||1),x=dz*f,z=-dx*f;
  this.face(id,P(x0-x,y,z0-z),P(x1-x,y,z1-z),P(x1+x,y,z1+z),P(x0+x,y,z0+z),shade);
 }
 finish(){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2));
  g.setAttribute('stone',new T.Float32BufferAttribute(this.stone,2));
  g.setIndex(this.index);return g;
 }
}
const frame=(x,y,z,u,v)=>(dx,dy,h)=>[x+u*dx-v*dy,y+v*dx+u*dy,z+h];
const mix=(a,b,t)=>a+(b-a)*t;

function wall(g,{a,b,L,k}){
 const s=provinces[a.style];
 const A=(x,d,h)=>{
  const t=x/L;
  return [mix(a.x+a.nx*d,b.x+b.nx*d,t),mix(a.y+a.ny*d,b.y+b.ny*d,t),mix(a.z+a.cap,b.z+b.cap,t)+h];
 };
 const white=a.style===2?.85:.905;
 const rail=a.rail&&!b.high&&!a.high&&a.cap<1.16&&b.cap<1.16;
 const span=(id,d0,z0,d1,z1,shade,x=0,y=L)=>g.face(id,A(x,d0,z0),A(y,d0,z0),A(y,d1,z1),A(x,d1,z1),shade);
 // The inner and outer faces terminate on the surveyed crease. No plinth,
 // skirt, visitable ring or auxiliary deck projects beyond the outside face.
 for(const d of [0,1.077]){
  g.face(s.stone,[a.x+a.nx*d,a.y+a.ny*d,min(a.z,a.base)-9],[b.x+b.nx*d,b.y+b.ny*d,min(b.z,b.base)-9],
   A(L,d,-.18),A(0,d,-.18),[.41,.855]);
 }
 if(!g.lod){
  span(s.trim,0,-.18,0,0,.79);
  span(s.trim,1.077,-.18,1.077,0,.78);
  span(s.dress,0,0,1.077,0,.82);return;
 }
 span(s.dress,1.077,-.258,1.135,-.208,.52);
 span(s.trim,1.135,-.208,1.135,-.187,.82);
 span(s.trim,0,-.19,0,-.023,.72);
 span(s.trim,1.12,-.189,1.12,-.02,.755);
 span(s.dress,0,-.023,1.12,-.023,.763);
 if(g.near){
  const blocks=ceil(L/1.024);
  for(let i=0;i<blocks;i++){
   const x=L*i/blocks+.006,y=L*(i+1)/blocks-.006;
   const tone=white+.136*rnd(i+k*183);
   span(s.trim,1.122,-.172,1.158,-.15,.695,x,y);
   span(s.trim,1.158,-.15,1.158,-.036,.932*tone,x,y);
   span(s.trim,1.158,-.036,1.121,.002,tone,x,y);
   span(s.trim,1.121,.002,.044,.002,tone,x,y);
   span(s.trim,.044,.002,0,-.041,tone,x,y);
   for(const edge of [x,y])g.face(s.dress,A(edge,0,-.043),A(edge,1.154,-.155),A(edge,1.121,.002),A(edge,.044,.002),.56);
  }
  if(a.cap<1.62&&b.cap<1.62){
   span(s.dress,1.075,-.686,1.141,-.742,.85);
   span(s.dress,1.141,-.742,1.141,-1.52,[.74,.412]);
  }
 }
 if(rail)lattice(g,A,s,L,k,a.style);
 else if(a.high||b.high)crenels(g,A,s,L,k);
 else if(g.near&&rnd(k*915)>.48){
  // Short cast rain spouts sunk into the inside face.
  for(const x of [.25*L,.75*L]){
   g.box(A,iron,x,1.098,-.461,-.31,.215,.073,.72);
   g.box(A,s.ridge,x,1.132,-.474,-.431,.24,.205,.81);
   for(const d of [-1,0,1])g.strip(A,copper,x+d*.061,-.438,x+d*.061,-.303,1.139,.018);
  }
 }
}

function lattice(g,A,s,L,k,style){
 const y=.863,h=style===2?.442:.406;
 const count=max(2,Math.round((L-.563)/.696)),dx=(L-.563)/count;
 g.box(A,s.screen,L*.5,y,h-.07,h,L-.55,.079,.93);
 if(!g.near)return;
 g.box(A,gilt,L*.5,y,h-.008,h+.015,L-.55,.061,.965);
 g.box(A,iron,L*.5,y,.061,.097,L-.55,.052,.84);
 for(let j=0;j<=count;j++){
  const x=.2815+j*dx,end=x+dx,mid=x+dx*.5;
  g.box(A,s.screen,x,y,-.006,h-.045,.038,.049,.867);
  g.box(A,s.ridge,x,y,-.003,.034,.098,.104,.766,.047,.071);
  if(j%2===0)g.box(A,gilt,x,y,.116,.157,.059,.071,.96);
  if(j===count)break;
  const high=h-.059,low=.084,center=(high+low)/2;
  // The four motifs share the same sill and transom. Eastern panels have
  // oval water foliage; the north has a narrow band of diagonal ironwork.
  if(style===1||(style===0&&j%3===1)){
   const offset=(end-x)*.41;
   function ovalJoint(i){
    const t=i*tau/12,dx=cos(t),dz=sin(t);
    const pt=(r,z)=>A(mid+(offset+r)*dx,y+z,center+(.125+r)*dz);
    return [pt(.016,.018),pt(.016,-.018),pt(-.016,-.018),pt(-.016,.018)];
   }
   let previous=ovalJoint(0);
   for(let n=1;n<=12;n++){
    const next=ovalJoint(n);
    g.side(n%6===0?gilt:s.screen,previous,next,.943);
    previous=next;
   }
   g.bar(A,gilt,[mid,y,.107],[mid,y,high],.024);
  }else{
   const sign=j%2?.003:-.003;
   g.bar(A,s.screen,[x,y+sign,center],[mid,y,high],.025);
   g.bar(A,s.screen,[mid,y,high],[end,y+sign,center],.025);
   g.bar(A,s.screen,[end,y+sign,center],[mid,y,low],.025);
   g.bar(A,s.screen,[mid,y,low],[x,y+sign,center],.025);
   if(j%2){
    g.bar(A,s.screen,[mid,y,low],[mid,y,high],.022);
    g.box(A,gilt,mid,y,center-.032,center+.032,.068,.063);
   }
  }
 }
}
function crenels(g,P,s,L,k){
 const count=max(1,Math.round((L-.86)/1.81));
 for(let i=0;i<count;i++){
  const x=.43+(i+.5)*(L-.86)/count,w=.692+.086*rnd(k*371+i),h=.582+.111*rnd(k*17+i);
  g.box(P,s.stone,x,.558,-.003,h,w,1.025,.886,w-.063,.94);
  if(g.near){
   g.box(P,s.trim,x,.557,h-.046,h+.042,w+.046,1.05,.89,w-.035,1.01);
   if(i%2===1)g.strip(P,dark,x,.153,x,.422,1.057,.062,.31);
  }
 }
}

function light(g,P,z,r){
 const n=6,w=r*.80,b=z+r*.35,t=z+r*1.88;
 g.lathe(P,0,.734,[[z,r*.55],[b,r,gilt],[b+.032,r,iron],[t,w,glass],[t+r*.16,r*1.025,gilt],[t+r*.88,r*.206,jade],[t+r*1.12,r*.078,gilt]],n);
 if(g.near)for(let i=0;i<n;i++){
  const angle=(i+.5)*tau/n,u=cos(angle),v=sin(angle);
  g.bar(P,iron,[u*r,.734+v*r,b],[u*w,.734+v*w,t],.021,.024);
 }
}
function seal(g,P,y,z,r,s){
 // Raised compass rose with a ceramic ground, crossed gilt points and a boss.
 const point=(i,r,v)=>P(r*cos(i*PI/8),y+v,z+r*sin(i*PI/8));
 for(let i=0;i<16;i++){
  const a=point(i,r,0),b=point(i+1,r,0);
  g.face(s.screen,a,b,P(0,y,z),null,.725);
  g.face(gilt,a,b,point(i+1,r*1.14,-.019),point(i,r*1.14,-.019),.982);
  const star=n=>point(n,r*(n%2?.243:n%4?.628:.93),.007);
  g.face(i%2?gilt:96,star(i),star(i+1),P(0,y+.029,z),null,i%2?.624:1.071);
 }
}
function ivy(g,P,k,x,y,z,length){
 // A short rooted vine. Individual folded leaves break the hard row of
 // highlights at the weather side of a buttress.
 const stems=2+(k%2);
 for(let s=0;s<stems;s++){
  let q=x+(s-1)*.093,t=z;
  for(let i=0;i<9;i++){
   const seed=k*731+s*528+i;
   const tx=q+.108*(rnd(seed)-.5),tz=t-length*(.052+.105*rnd(seed*3));
   g.strip(P,16,q,t,tx,tz,y,.014,.712);
   const side=i%2===1?1:-1,r=.049+.072*rnd(seed*52),u=side*r;
   const a=P(q,y+.008,t),b=P(q+u*.327,y+.016,t+r*.064),c=P(q+u,y+.085,t-r*.874);
   const d=P(q+u*.117,y+.042,t-r*.684),spine=P(q+u*.379,y+.056,t-r*.338);
   const id=15+(seed%5);
   g.face(id,a,b,c,spine,1.09);g.face(id,a,spine,c,d,.715);
   q=tx;t=tz;
  }
 }
}
function post(g,a,k){
 const n=hypot(a.nx,a.ny),P=frame(a.x,a.y,a.z,a.ny/n,-a.nx/n);
 const s=provinces[a.style],b=a.big,l=a.lamp&&!a.house;
 const y=.734,w=a.width,d=a.depth;
 const z=a.cap+(b?.504:a.high?.337:.473);
 if(!g.lod){
  if(a.anchor)g.box(P,s.dress,0,y,-2,z+1.5,w,d,.76);
  return;
 }
 if(g.near){
  g.box(P,s.dress,0,y,-.97,.185,w+.125,d+.094,[.37,.75]);
  g.box(P,s.trim,0,y,.174,.297,w+.151,d+.105,.935,w-.012,d-.011);
  g.box(P,s.stone,0,y,.287,z-.17,w-.007,d-.023,[.934,.624],w-.083,d-.065);
  g.box(P,s.dress,0,y,z-.182,z-.114,w,d-.046,.525,w+.051,d+.034);
  g.box(P,s.trim,0,y,z-.127,z-.045,w+.097,d+.061,.93);
  g.box(P,s.trim,0,y,z-.048,z,w+.097,d+.061,1.076,w-.035,d-.016);
  if(!a.anchor&&(b||k%3===0))seal(g,P,y+d*.5-.003,min(.74,z-.396),b?.203:.133,s);
  if(!a.anchor&&rnd(k*773)>(a.style===3?.364:.815)){
   ivy(g,P,k,w*.231,y+d*.5+.039,min(z-.069,1.49),.64+.523*rnd(k*317));
  }
 }else{
  g.box(P,s.stone,0,y,-.96,z-.134,w,d,[.681,.875],w-.085,d-.06);
  g.box(P,s.trim,0,y,z-.137,z,w+.018,d+.063,.984);
 }
 if(a.anchor){
  g.box(P,s.dress,0,y,z-.019,z+.49,w*.86,d*.862,.815);
  g.box(P,s.roof,0,y,z+.486,z+1.621,w*1.016,d,1,.282,.259);
  g.lathe(P,0,y,[[z+1.619,.165],[z+1.8,.157,gilt],[z+2.25,.017,copper]],6);return;
 }
 if(l){
  const h=z+.544;
  g.lathe(P,0,y,[[z,.236],[z+.112,.153,s.dress],[z+.144,.097,gilt],[h-.063,.075,iron],[h,.124,gilt]],6);
  light(g,P,h,.24);
 }else if(b){
  g.lathe(P,0,y,[[z,.306],[z+.086,.272,s.dress],[z+.133,.167,s.trim],[z+.218,.184,s.ridge],[z+.344,.213,s.ridge],[z+.603,.027,s.ridge],[z+.691,.011,gilt]],6);
 }
}

function portal(g,P,s,y,b,z,r,id,open){
 const count=g.near?12:6,outer=r+(open?.148:.146);
 const vertex=(i,R,d)=>P(cos(i*PI/count)*R,y+d,z+sin(i*PI/count)*R);
 for(let i=0;i<count;i++){
  const cap=!open?-.04:0;
  const a=vertex(i,r,cap),c=vertex(i+1,r,cap);
  if(!open)g.face(id,a,c,P(0,y+cap,z),null,.38);
  const d=(i===count/2||i===count/2-1)?.087:.041;
  const l=vertex(i,r,d),u=vertex(i+1,r,d),m=vertex(i+1,outer,d),n=vertex(i,outer,d);
  g.face(i%2?s.trim:s.dress,l,u,m,n,.941);
  g.face(s.stone,l,u,vertex(i+1,r,-.11),vertex(i,r,-.11),.57);
  if(g.near)g.face(s.dress,m,n,vertex(i,outer,-.112),vertex(i+1,outer,-.112),.846);
  if(open)g.face(s.dress,n,m,P(mix(-outer,outer,.5+.5*cos((i+1)*PI/count)),y,z+outer),P(cos(i*PI/count)*outer,y,z+outer),.692);
 }
 if(!open){
  g.face(id,P(-r,y-.039,b),P(r,y-.039,b),P(r,y-.039,z),P(-r,y-.039,z),[.33,.557]);
  for(const sign of [-1,1]){
   g.box(P,s.trim,sign*(r+.068),y-.036,b,z+.027,.147,.148,.877);
   g.box(P,s.dress,sign*(r+.068),y-.034,z-.062,z+.048,.193,.22,.923);
  }
  if(g.near){
   for(let j=-2;j<=2;j++){
    const x=j*r*.346;
    g.strip(P,id===oak?iron:copper,x,b,x,z+Math.sqrt(r*r-x*x),y-.031,.026,.752);
   }
   for(const t of [.168,.783])g.strip(P,iron,-r,mix(b,z,t),r,mix(b,z,t),y-.025,.061,.765);
   g.strip(P,gilt,-r,z,r,z,y-.022,.048);
   if(id===oak)g.box(P,gilt,-r*.32,y-.003,mix(b,z,.42),mix(b,z,.48),.116,.099);
  }
 }
}

function roof(g,P,s,house,z){
 const {open,large,radius,roof:h,style}=house,n=8;
 const r=radius+(open?.60:.575),t=style===2?.745:style===1?.635:.684;
 const rings=[[z-.128,r-.223],[z,r,s.ridge],[z+.073,r,s.ridge]];
 if(style===1){
  // Rounded oxidised metal cupolas on the exposed east coast.
  rings.push([z+.157*h,r*.85,s.roof],[z+.289*h,r*.826,s.ridge],[z+.469*h,r*.773,s.roof],
   [z+.648*h,r*.647,s.roof],[z+.773*h,r*.466,s.roof],[z+.857*h,r*.266,s.roof],
   [z+.884*h,r*.243,gilt],[z+.937*h,r*.146,s.ridge]);
 }else if(style===3&&open){
  // Broad swept cedar eaves and a small raised lantern over the forest.
  rings.push([z+.173*h,r*.687,s.roof],[z+.51*h,r*.316,s.roof],[z+.55*h,r*.312,gilt],
   [z+.58*h,r*.223,oak],[z+.783*h,r*.219,35,.497],[z+.81*h,r*.322,oak],[z+.971*h,r*.052,s.roof]);
 }else rings.push([z+.121*h,r*t,s.roof],[z+.614*h,r*.244,s.roof],[z+.94*h,r*.104,s.ridge]);
 rings.push([z+h,r*.034,gilt]);
 if(!g.lod)rings.splice(0,rings.length,[z,r],[z+.326*h,r*(style===1?.827:.461),s.roof],[z+h,r*.029,s.roof]);
 g.lathe(P,0,0,rings,n);
 if(g.lod){
  const underside=[];
  for(let i=0;i<n;i++){
   const d=(i+.5)*tau/n,u=cos(d),v=sin(d);
   underside.push(P(u*(r-.205),v*(r-.205),z-.128));
   if(g.near)for(let j=2;j<rings.length-1;j++){
    const point=k=>[u*(rings[k][1]+.009),v*(rings[k][1]+.009),rings[k][0]];
    g.bar(P,j===2?copper:s.ridge,point(j),point(j+1),.063,.059,1.025);
   }
  }
  g.lid(oak,underside,.473);
  const q=z+h;
  g.lathe(P,0,0,[[q-.048,.142],[q+.063,.153,s.ridge],[q+.217,.172,gilt],[q+.362,.055,gilt],[q+(large?1.719:.789),.024,iron]],6);
  if(large){
   // Two colours per swallowtail, with a fold in the cloth.
   for(let j=0;j<6;j++){
    const p=(i,t)=>P(.39*i,.111*sin(1.62*i),q+1.599-.071*i+.071*cos(i*.71)-t*(i===6?.201:.695));
    for(const t of [0,.752])g.face(t?7:style===2?90:9,p(j,t),p(j+1,t),p(j+1,t?.999:.752),p(j,t?.999:.752),.907);
   }
  }
 }
}


function house(g,a){
 const {x,y,z,u,v,radius:r,open,large,low,height:h,style,posts}=a,s=provinces[style];
 const P=frame(x,y,z,u,v),c=r*cos(PI/8),half=r*sin(PI/8);
 // A gallery is genuinely walkable between eight footprints. For enclosed
 // towers the vault and paired arched windows sit above the rising ground.
 const face=j=>{
  const angle=j*PI/4,cosA=cos(angle),sinA=sin(angle);
  return (x,y,z)=>P(x*cosA-y*sinA,x*sinA+y*cosA,z);
 };
 if(!g.lod){
  if(!open){
   // Retain the cornice, lit slits, string course and flag when a watch
   // tower is still legible against the bright sky beyond the next bay.
   const band=h-(large?4.424:3.618);
   g.lathe(P,0,0,[[low-z-3,r],[band,r,s.stone,.77],[band+.25,r+.04,s.trim,.88],
    [h-.72,r,s.stone,.79],[h-.53,r+.26,s.trim],[h,r+.28,s.ridge,.62]],8,PI/8,false);
   for(let j=0;j<8;j++){
    const F=face(j),d=c+.086,t=h-1.591,b=h-(large?3.83:3.148),w=large?.426:.31;
    g.face(style===2?dark:glass,F(-w,d,b),F(w,d,b),F(w,d,t),F(-w,d,t),.293);
    if(j!==4)g.face(dark,F(-.23,d,.54),F(.23,d,.54),F(.23,d,2.31),F(-.23,d,2.31),.55);
   }
   if(large){
    g.bar(P,iron,[0,0,h+a.roof-.16],[0,0,h+a.roof+1.716],.076);
    g.face(style===2?90:9,P(0,0,h+a.roof+.91),P(2.34,0,h+a.roof+.86),P(2.34,0,h+a.roof+1.27),P(0,0,h+a.roof+1.64),.791);
   }
  }else for(const p of posts)g.box(P,s.stone,p.dx,p.dy,p.z-z-.55,h,.316,.316,.72);
  roof(g,P,s,a,h);return;
 }
 if(open){
  for(const post of posts){
   const {dx,dy}=post,b=post.z-z;
   if(g.near){
    collar(g,P,dx,dy,b,h,s,style);
    g.lathe(P,dx,dy,[[b-.74,.341],[b+.252,.341,s.stone,[.441,.758]],[b+.327,.356,s.dress],[b+.413,.24,s.trim],
     [b+.479,.206,s.ridge],[h-.941,.166,style===3?oak:s.trim,[.845,.58]],[h-.892,.229,gilt],[h-.821,.242,s.trim],[h-.702,.372,s.dress],[h-.121,.331,s.stone,.558]],8);
   }else g.box(P,s.trim,dx,dy,b-.735,h,.404,.404,[.774,.59]);
  }
  if(g.near){
   for(let j=0;j<8;j++){
    portal(g,face(j),s,c+.053,0,h-1.027,half-.233,dark,true);
    garland(g,face(j),c+.263,h-.149,half+.082,style,j+408);
   }
   const lamp=(x,y,z)=>P(x,y-.734,z);
   light(g,lamp,h-1.064,.263);
   g.lathe(P,0,0,[[h-.39,.12],[h-.16,.191,gilt]],6);
  }
 }else{
  const trim=large?.524:.426;
  const rows=[[low-z-2.331,r+.165],[.274,r+.163,s.stone,[.464,.757]],[.461,r+.14,s.dress],[.621,r,s.trim],[h-trim-.64,r,s.stone,[.857,.716]],
   [h-trim-.318,r+.212,s.dress,.69],[h-trim,r+.204,s.trim],[h-.121,r+.302,s.stone,.631]];
  g.lathe(P,0,0,rows,8,PI/8,false);
  dressTower(g,a,P,face,c,s);
  for(let j=0;j<8;j++){
   const F=face(j);
   if(j===0){
    const b=.5*(posts[1].z+posts[2].z)-z;
    portal(g,F,s,c+.262,b+.012,b+2.116,.635,oak,false);
    g.box(F,s.trim,0,c+.172,b-.24,b+.094,1.78,.484,.768);
    for(const sign of [-1,1]){
     const hanger=(x,y,z)=>F(x+sign*(half-.143),c+y-.461,b+z);
     if(g.near)light(g,hanger,1.739,.174);
    }
   }else if(g.near&&j!==4)portal(g,F,s,c+.057,.712,2.124,.224,dark,false);
   const zTop=h-trim-1.692;
   portal(g,F,s,c+.081,zTop-(large?1.546:.926),zTop,large?.425:.345,style===2?dark:35,false);
   if(g.near){
    for(const x of [-.706,0,.706]){
     g.box(F,s.trim,x,c+.151,h-.857,h-.507,.258,.335,.752,.323,.438);
    }
    g.box(F,s.dress,0,c+.081,zTop-(large?1.586:.966),zTop-(large?1.514:.893),large?1.356:1.117,.307,.908);
   }
  }
 }
 g.lathe(P,0,0,[[h-.331,r+.268],[h-.254,r+.336,oak,.394],[h-.193,r+.379,gilt],[h-.115,r+.369,s.ridge]],8,PI/8,false);
 roof(g,P,s,a,h);
}
function emit(g,span,lod,world){
 for(const bay of span){
  wall(g,bay);post(g,bay.a,bay.k);
  if(bay.a.anchor)gateReturn(g,bay.a);
  if(g.near&&world)plant(g,world,bay);
  if(bay.a.house){
   house(g,bay.a.house);
   if(lod&&world)mosaicFloor(g,bay.a.house,world);
  }
 }
}

export function architecture(span,lod,world){
 const g=new Masonry(lod);
 emit(g,span,lod,world);
 return g.finish();
}

// All coarse spans are static. Build the ring once, in survey order, so
// contiguous spans in the frustum share a draw. Keep the precise span
// boundaries as separate CPU views for overhead and landing queries.
export function skyline(cells,world){
 const g=new Masonry(0);
 for(const c of cells){
  const i=g.index.length,v=g.p.length/3;
  emit(g,c.span,0,world);
  c.distant={i,v,n:g.index.length-i,end:g.p.length/3};
 }
 const geo=g.finish();
 geo.computeBoundingSphere();
 return geo;
}


// Wall-mounted brass astrolabe. The large one on each return and the smaller
// instruments on the upper towers are the same foundry pattern as the bonds
// set into the eight-sided viewing floors.
function astrolabe(g,F,z,r,y,s){
 const P=(x,d,h)=>F(x*r,y+d*r,z+h*r);
 const n=g.near?64:24;
 const point=(i,r,d)=>P(r*cos(i*tau/n),d,r*sin(i*tau/n));
 const rings=[[1.095,-.134],[1.086,-.039,s.trim],[1.044,.01,s.dress],[1.004,.028,gilt],[.95,.018,iron],
  [.918,.044,96],[.877,.034,copper],[.827,.014,jade],[.797,.021,gilt],[.672,.021,97],[.653,.04,96],[.631,.013,bronze]];
 for(let i=0;i<n;i++){
  for(let j=1;j<rings.length;j++){
   if(!g.near&&j>4)break;
   const [u,p]=rings[j-1],[v,q,id]=rings[j];
   g.face(id,point(i,u,p),point(i+1,u,p),point(i+1,v,q),point(i,v,q),j%2?.95:.725);
  }
  const rr=g.near?.631:.952;
  g.face(97,point(i,rr,.013),point(i+1,rr,.013),P(0,.013,0),null,.854);
  if(!g.near)continue;
  const t=i*tau/n,u=cos(t),v=sin(t);
  if(i%2===0)g.strip(P,96,.677*u,.677*v,(i%4?.72:.784)*u,(i%4?.72:.784)*v,.047,.018);
  if(i%4===0){
   const m=P(.854*u,.086,.854*v);
   const a=point(i-.34,.855,.031),b=point(i,.904,.031),c=point(i+.34,.855,.031),d=point(i,.806,.031);
   g.face(gilt,a,b,m,null,.771);g.face(96,b,c,m,null,1.16);
   g.face(gilt,c,d,m,null,.694);g.face(96,d,a,m,null,1.065);
  }
 }
 for(let i=0;i<32;i++){
  const star=j=>point(j*n/32,j%2?.184:j%4?.442:.632,.054);
  g.face(i%2?gilt:96,star(i),star(i+1),P(0,.166,0),null,i%2?.608:1.176);
 }
 if(g.near)for(let i=0;i<16;i++){
  const a=i*PI/8,b=(i+1)*PI/8;
  const ring=(t,r,d)=>P(r*cos(t),d,r*sin(t));
  g.face(copper,ring(a,.185,.115),ring(b,.185,.115),ring(b,.144,.168),ring(a,.144,.168));
  g.face(96,ring(a,.144,.168),ring(b,.144,.168),P(0,.224,0),null,i<8?1.022:.743);
 }
}

// A colonnade with gilded collar plates, coloured ceramic bosses and a
// dark ledge where rain collects. Crown cutbacks receive the arch ring.
function collar(g,P,x,y,b,h,s,style){
 const a=style===3?copper:jade;
 g.lathe(P,x,y,[[b+.057,.344],[b+.081,.352,gilt],[b+.194,.349,a,.88],[b+.221,.354,gilt],[b+.239,.344,iron]],8,PI/8,false);
 g.lathe(P,x,y,[[b+.418,.234],[b+.447,.246,copper],[b+.466,.225,gilt],[b+.504,.223,a],[b+.529,.211,gilt]],8,PI/8,false);
 for(let i=0;i<8;i++){
  const c=i*PI/4,dx=cos(c),dy=sin(c);
  const f=(v,t,z)=>P(x+dx*t-dy*v,y+dy*t+dx*v,z);
  const q=b+.138;
  g.face(gilt,f(-.052,.327,q-.045),f(.052,.327,q-.045),f(.052,.327,q+.045),f(-.052,.327,q+.045),.931);
  const at=(v,z)=>f(v,.331,q+z);
  const key=f(0,.359,q);
  g.face(96,at(-.033,0),at(0,.034),key,null,1.112);
  g.face(90,at(0,.034),at(.033,0),key,null,1.052);
  g.face(90,at(.033,0),at(0,-.034),key,null,.793);
  g.face(96,at(0,-.034),at(-.033,0),key,null,.617);
 }
 for(const z of [h-1.07,h-.97])g.lathe(P,x,y,[[z,.177],[z+.027,.181,96]],8,PI/8,false);
}

function bouquet(g,P,x,y,z,seed,count,scale=1){
 // Composite lobed blossoms, four petal colours, folded lanceolate leaves.
 for(let j=0;j<count;j++){
  const k=seed*1024+j*41,angle=rnd(k)*tau;
  const bx=x+(rnd(k+1)-.5)*.51*scale,by=y+(rnd(k+2)-.5)*.277*scale;
  const h=(.128+.278*rnd(k+3))*scale;
  const dx=.127*scale*cos(angle),dy=.127*scale*sin(angle);
  const top=P(bx+dx,by+dy,z+h);
  g.face(16,P(bx-.012*scale,by,z),P(bx+.012*scale,by,z),top,null,.707);
  for(let i=0;i<4;i++){
   const t=angle+i*1.837;
   const f=.04+.14*i;
   const u=.14*scale*cos(t),v=.14*scale*sin(t);
   const at=(w,d,r)=>P(bx+dx*f+u*w-v*d,by+dy*f+v*w+u*d,z+h*f+r*scale);
   const q=at(0,0,0),end=at(1.18,0,.081),mid=at(.48,0,.078);
   g.face(15+(k+i)%5,q,at(.441,.305,.046),end,mid,1.012);
   g.face(15+(k+i)%5,q,mid,end,at(.441,-.305,.046),.82);
  }
  const id=20+Math.floor(rnd(k+274)*5);
  const center=P(bx+dx,by+dy+.026*scale,z+h+.021*scale);
  const fx=.062*scale*(.48+rnd(k+34));
  const petal=(i,r)=>P(bx+dx+fx*r*cos(i),by+dy+fx*(r*sin(i)*.66+.336),z+h+fx*(r*sin(i)*.61+.48));
  for(let n=0;n<5;n++){
   const a=n*tau/5;
   g.face(id,center,petal(a-.553,.565),petal(a,1.072),petal(a+.558,.584),.972+.33*sin(a));
  }
  g.face(24,petal(.01,.32),petal(2.21,.32),petal(4.33,.32),null,1.25);
 }
}
function basket(g,P,x,y,z,k){
 g.lathe(P,x,y,[[z,.103],[z+.06,.17,iron],[z+.211,.257,copper],[z+.242,.257,gilt],[z+.286,.235,90]],8);
 for(let n=0;n<3;n++){
  const t=n*tau/3;
  g.bar(P,copper,[x+.232*cos(t),y+.232*sin(t),z+.225],[x,y,z+.817],.012,.014);
 }
 g.bar(P,iron,[x,y,z+.814],[x,y,z+1.062],.028,.031);
 bouquet(g,P,x,y,z+.253,k,16,.84);
 ivy(g,P,k,x,y+.239,z+.327,.417);
}
function garland(g,F,y,z,half,style,k){
 const m=style===2?copper:jade;
 g.box(F,m,0,y,z-.146,z-.034,half*2,.131,.823);
 g.box(F,gilt,0,y,z-.161,z-.142,half*2,.135,1.012);
 for(let j=-4;j<=4;j++){
  const x=j*half/4.6;
  g.box(F,j%2?m:gilt,x,y+.071,z-.139,z-.043,.063,.071,.943);
 }
 if(k%4===1)basket(g,F,0,y+.059,z-1.205,k);
}
function dressTower(g,a,P,face,c,s){
 const {height:h,large,radius:r,style,k}=a;
 const z=h-(large?4.424:3.618);
 // Tall piers and a projecting string course catch sunset on each face.
 g.lathe(P,0,0,[[z-.135,r+.023],[z-.044,r+.172,s.dress],[z+.10,r+.164,s.trim],[z+.146,r+.191,gilt],[z+.213,r+.047,s.ridge]],8,PI/8,false);
 for(let j=0;j<8;j++){
  const t=(j+.5)*PI/4,F=face(j);
  const dx=r*cos(t),dy=r*sin(t);
  if(g.near){
   g.lathe(P,dx,dy,[[.422,.191],[.676,.211,s.dress],[.822,.147,s.trim],[z-.13,.122,s.dress,[.779,.956]],
    [z+.195,.158,s.ridge],[z+.332,.155,gilt],[h-1.312,.122,s.trim],[h-1.077,.243,s.dress],[h-.712,.248,s.trim]],6);
   const y=c+.245;
   for(const sign of [-1,1])g.box(F,s.ridge,sign*.56,y-.141,z+.174,z+.334,.212,.316,.837,.151,.179);
   if(j!==4&&large){
    const center=(z+2.724)*.5;
    if(j%2===0)astrolabe(g,F,center,min(.782,.404*(z-2.724)),c+.127,s);
    else{
     // Banners are pinned to the masonry between the two levels.
     const b=center-.762;
     g.bar(F,copper,[-.556,c+.136,b+1.565],[.556,c+.136,b+1.565],.065,.093);
     g.face(style===2?90:9,F(-.43,c+.111,b),F(.43,c+.111,b),F(.43,c+.111,b+1.56),F(-.43,c+.111,b+1.56),.82);
     g.face(style===2?90:9,F(-.43,c+.111,b+.01),F(.43,c+.111,b+.01),F(0,c+.148,b-.314),null,.7);
     for(const sign of [-1,1])g.strip(F,96,.371*sign,b,.371*sign,b+1.51,c+.121,.028);
     seal(g,F,c+.147,b+.786,.264,s);
    }
   }
   if(j%3===0)ivy(g,F,k+j,.516,c+.152,z-.074,1.168);
  }
 }
}
function gateReturn(g,a){
 // The original short return (W01) has a broad plain ashlar face at
 // |x|=467.36. Everything below fits behind the old collision silhouette.
 const sign=a.x>0?1:-1;
 const P=frame(sign*467.36,-157.568,0,0,-sign),s=provinces[0];
 if(!g.lod)return;
 for(const x of [-6.04,-4.714,4.714,6.04]){
  g.box(P,60,x,.187,.015,2.429,.994,.724,.692);
  g.box(P,66,x,.183,2.402,2.744,.982,.731,.838,.733,.549);
  g.box(P,78,x,.134,2.669,14.179,.695,.56,[.869,.713],.58,.517);
  g.box(P,66,x,.187,14.089,14.771,.679,.589,.875,.992,.809);
  g.box(P,7,x,.196,14.723,15.132,1.041,.824,.793);
  if(g.near){
   g.box(P,40,x,.204,2.891,3.457,.741,.573,.845);
   for(const h of [2.85,3.426,7.177,11.081,13.073,13.317])g.box(P,gilt,x,.213,h,h+.097,.739,.582,.974);
   for(const s of [-1,1])g.strip(P,81,x+s*.185,3.329,x+s*.185,14.012,.426,.057,.72);
  }
 }
 g.box(P,60,0,.121,14.921,15.419,14.237,.512,.956);
 g.box(P,66,0,.176,15.306,15.736,14.221,.673,.997);
 g.box(P,40,0,.102,15.779,16.238,14.141,.436,.882);
 for(let j=-11;j<=11;j++)g.box(P,66,j*.593,.245,15.893,16.541,.333,.506,.897);
 astrolabe(g,P,10.751,3.139,.263,s);
 if(g.near){
  const arc=(i,r,y)=>P(r*cos(i*PI/32),y,10.746+r*sin(i*PI/32));
  for(let i=0;i<32;i++){
   g.face(i%2===0?60:78,arc(i,3.559,.219),arc(i+1,3.559,.219),arc(i+1,4.073,.251),arc(i,4.073,.251),.871);
   g.face(66,arc(i,4.073,.251),arc(i+1,4.073,.251),arc(i+1,4.161,.348),arc(i,4.161,.348),1.023);
  }
  for(let j=-4;j<=4;j++){
   const x=j*.869,t=sign*j;
   g.box(P,81,x,.105,4.241,6.353,.618,.276,.857);
   g.box(P,66,x,.109,6.292,6.618,.738,.356,.917);
   ivy(g,P,7718+j,x,.377,6.612,1.493+rnd(t)*2.416);
  }
  for(let k=0;k<7;k++)bouquet(g,P,1.322+sign*k*.61,.516,.023,k+731,10,1.18);
 }
}

