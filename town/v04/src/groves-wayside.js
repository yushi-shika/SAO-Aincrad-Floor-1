// Material caught on the two shoulders of a cart road. All sizes and
// locations are fixed in the survey. A moving viewer changes coverage only.
import * as T from '../../../work/node_modules/three/build/three.module.js';
import {insetStones} from './groves-verges.js';
import {free as gardenFree} from './traverse.js';
import {buildingAt} from './field-houses.js';

const {cos,sin,min,max,floor,hypot,abs,sqrt,atan2,PI}=Math;
const tau=2*PI;
const clamp=x=>max(0,min(1,x));
function smooth(v){const t=clamp(v);return t*t*(3-2*t)}

// Small curved blades lie over each other in the direction of traffic.
// The shared basal point is just below the turf, including on a bank.
function bruised({template,V,random}){
 const m=template(),r=random(756109);
 for(let i=0;i<12;i++){
  const a=tau*(i*.381966+r()*.047),rx=cos(a),ry=sin(a);
  const b=atan2(.56*ry,.64+.56*rx)+.61*(r()-.5);
  const tx=cos(b),ty=sin(b);
  const x=.267*rx+r()*.16-.11,y=ry*(.125+.169*r());
  const length=.317+.527*r(),rise=.346+.674*r();
  const w=.018+r()*.039,curl=.439+.74*r(),cut=i===4||i===6||i===11;
  const tint=.55+.55*r();
  for(let k=0;k<5;k++){
   const t=k===4?1.:k<2?0.:.49;
   const edge=k===4?0:k%2?-1:1;
   const width=w*edge*(1.-.64*t)+t*(1.-t)*.312*rx;
   const h=t===0?-.16:t<1?.824:cut?.504:curl;
   const p=V(x+t*length*tx-width*ty,y+t*length*ty+width*tx,rise*h+edge*.047);
   const n=V(-tx*(1-t)+ty*.367,-ty*(1-t)-tx*.367,.497+.7*t).normalize();
   m.vertex(p,n,tint,0,cut?1:0,tint*(t===0?.228:t<1?.787+edge*.187:1.15));
  }
  const a0=i*5;
  m.tris.push(a0,a0+1,a0+2,a0+2,a0+1,a0+3,a0+2,a0+3,a0+4);
 }
 return m.finish();
}

// A small flake of broken limestone. Its upper face is asymmetrical,
// with a dry rim and a darker split that continues into the earth.
function chip({template,V}){
 const m=template(),points=[[.93,.16],[.21,.653],[-.742,.562],[-.972,-.162],[-.32,-.608],[.73,-.476]];
 const count=points.length;
 for(let i=0;i<count;i++){
  const [x,y]=points[i],j=(i+1)%count,facet=.918+.142*sin(i*1.93);
  for(let t=0;t<3;t++){
   const u=[.87,1.,.625][t],z=[-.629,.42,.837][t]+.17*x-.13*y;
   m.vertex(V(x*u+.106*t,y*u,z),V(x,y,[.096,.36,1.46][t]).normalize(),0,0,2,facet*[.127,.551,1.18][t]);
  }
  const a=i*3,b=j*3;
  m.tris.push(a,b,a+1,b,b+1,a+1,a+1,b+1,a+2,b+1,b+2,a+2,a+2,b+2,count*3);
 }
 m.vertex(V(.422,-.057,1.105),V(-.152,.176,.976),0,0,2,1.062);
 return m.finish();
}

function litter({template,V},wheat){
 const m=template();
 // A broken awn or a forked twig with one curled leaf, lying almost flat.
 const stem=(x,y,z)=>V(x,y,z);
 if(wheat){
  const spine=t=>stem(t,-.119*t,.395-.37*t);
  m.poly(stem(-.751,.162,-.161),spine(.042),.018,.011,3,.08,.835,3);
  m.poly(spine(.021),spine(.795),.014,.01,3,.31,.716,3);
  m.card(spine(.058),stem(-.284,-.122,.051),stem(.013,-.034,.026),3,.477,V(.13,-.793,.593));
  for(let i=0;i<9;i++){
   if(i===5)continue;
   const a=.343+i*.047,d=i%2?1:-1;
   const root=spine(a),tip=spine(a+.132+.016*cos(i*2.1));
   tip.y+=d*(.046+.015*sin(2.4*i));tip.z+=.077+.051*cos(i);
   m.spray(root,tip,stem(-.014,.039,.079),stem(-.011,-.014*d,-.087),
    3,.656+.142*(i%4),V(.14,d*.61,.78));
   const len=.164+.107*cos(i*1.794);
   m.card(tip,stem(len,(.034+.029*sin(i))*d,.043),stem(0,.009,.015),3,.806,V(0,.41,.91));
  }
 }else{
  m.poly(stem(-.81,.064,-.037),stem(.14,-.156,.341),.033,.022,4,.085,.973,4);
  m.poly(stem(.109,-.15,.337),stem(.9,.053,.473),.023,.017,4,.46,.923,4);
  m.poly(stem(-.267,-.07,.359),stem(.015,.385,-.067),.022,.009,3,.266,1.37,4);
  m.spray(stem(.11,-.14,.287),stem(-.272,-.468,.397),
   stem(-.183,.291,.083),stem(.031,.026,.228),5,1.03,V(.045,-.208,.98));
 }
 return m.finish();
}

function curled({template,V}){
 const m=template();
 const mid=[[-.84,.035,.29],[-.295,.007,-.038],[.243,-.087,.462],[.903,.093,.967]];
 for(let i=0;i<4;i++){
  const [x,y,z]=mid[i];
  for(let s=-1;s<=1;s++){
   const width=[.027,.415,.338,.016][i];
   m.vertex(V(x+.09*abs(s),y+width*s,z+abs(s)*.371+s*.17),V(.15,-.36*s,.919),0,0,5,s?.722+s*.15:1.25);
  }
  const a=i*3;
  if(i)for(let u=a;u<a+2;u++)m.tris.push(u-3,u-2,u,u,u-2,u+1);
 }
 m.poly(V(-.731,0,.254),V(-1.144,.146,-.023),.023,.014,3,.31,.76,4);
 return m.finish();
}

// One instance buffer convention for all the ground hugging pieces. The
// two slope components are packed in a single exactly representable float.
const common=`
attribute vec4 anchor,pattern,scales;
attribute float presence;
vec2 bank(){
 return (vec2(floor(scales.w/1024.),mod(scales.w,1024.))-512.)/504.;
}
mat2 turn(){
 vec2 t=vec2(cos(anchor.w),sin(anchor.w));
 return mat2(t,vec2(-t.y,t.x));
}
`;
const vertex=common+`
uniform vec3 sun,solar;
uniform float twilight;
varying vec4 light;
varying vec3 scratch;
void main(){
 mat2 spin=turn();
 vec2 slope=bank();
 vec2 off=spin*position.xy*scales.y;
 vec3 q=anchor.xyz+vec3(off,position.z*scales.x+dot(off,slope));
 vec3 n=normalize(vec3(spin*normal.xy-normal.z*slope,normal.z));
 float dry=scales.z;
 vec3 color;
 if(pattern.z<1.5){
  float tip=clamp(position.z+.045,0.,1.);
  float straw=clamp(dry+.211*(pattern.x-.7)+pattern.z*.375,0.,1.);
  vec3 green=mix(vec3(.054,.098,.027),vec3(.198,.234,.057),tip);
  color=mix(green,mix(vec3(.138,.104,.039),vec3(.432,.33,.139),tip),straw*straw);
 }else if(pattern.z<2.5){
  color=mix(vec3(.056,.041,.034),vec3(.219,.206,.186),dry);
 }else if(pattern.z<3.5){
  color=mix(vec3(.196,.12,.044),vec3(.485,.354,.146),dry);
 }else if(pattern.z<4.5){
  color=mix(vec3(.052,.025,.015),vec3(.24,.158,.085),dry);
 }else{
  color=mix(vec3(.073,.084,.024),vec3(.227,.109,.037),dry);
 }
 float scatter=pattern.z<1.5?.14:0.;
 float key=max(scatter,dot(n,sun));
 vec3 skylight=vec3(.54,.603,.682)*(.864+.281*n.z);
 vec3 energy=(skylight+solar*(.047+.679*key))*mix(.414,1.,groveShadow(anchor.xyz));
 energy*=mix(vec3(1.),vec3(.419,.546,.649),twilight);
 light=vec4(color*energy*pattern.w,presence);
 scratch=vec3(q.xy,pattern.z);
 gl_Position=projectWorld(q);
}`;
const fragment=`
varying vec4 light;
varying vec3 scratch;
uniform sampler2D groveRelief;
void main(){
 vec3 color=light.rgb;
 if(scratch.z>1.5&&scratch.z<2.5){
  vec2 material=texture2D(groveRelief,scratch.xy*2.29).rg;
  color*=clamp(.236+.74*material.g+.691*material.r,.49,1.4);
 }
 gl_FragColor=vec4(color,light.a);
}`;

const shadeVertex=common+`
varying vec2 arc;
varying float density;
void main(){
 vec2 off=turn()*(position.xy*scales.xy);
 arc=position.xy;
 density=presence*scales.z;
 gl_Position=projectWorld(anchor.xyz+vec3(off,.003+dot(off,bank())));
}`;
const shadeFragment=`
varying vec2 arc;
varying float density;
void main(){
 float w=1.-smoothstep(.013,.981,dot(arc,arc));
 gl_FragColor=vec4(vec3(1.-density*w),1.);
}`;

function bankCode(x,y){
 const q=t=>max(1,min(1023,floor(512.5+504*t)));
 return q(x)*1024+q(y);
}

// Assign each side its own irregular sequence of pockets in arc length.
// Every pocket belongs to exactly one cell even where a road doubles back.
const cell=16,key=(i,j)=>i*1024+j;
function margins({world,random,villages,table}){
 const cells=new Map();
 const closed=(x,y)=>{
  if(y<344.&&(abs(x)<16||x*x+(y+154.)**2<482**2))return true;
  for(const v of villages)if(abs(x-v.x)<v.rx+3&&abs(y-v.y)<v.ry+3)return true;
  for(const [a,b,angle,kind,r] of table.courts){
   const d=kind===1?35.:kind===3?21.:r*1.72+4.5;
   if((a-x)**2+(b-y)**2<d*d)return true;
  }
  return false;
 };
 for(const [name,line] of Object.entries(world.roads)){
  for(const side of [-1,1]){
   let salt=side+46961;
   for(const c of name)salt=Math.imul(233,salt)+c.charCodeAt(0);
   const rnd=random(salt),offset=4.5+2*rnd();
   let along=offset;
   for(let i=1;i<line.length;i++){
    const [ax,ay]=line[i-1],[bx,by]=line[i],len=hypot(bx-ax,by-ay);
    if(len<.00001)continue;
    const dx=(bx-ax)/len,dy=(by-ay)/len;
    while(along<len){
     const x=ax+along*dx+side*2.617*dy,y=ay+along*dy-side*2.617*dx;
     const seed=floor(2147483647*rnd());
     along+=.873+rnd()*2.136+(rnd()<.099?2.32*rnd():0.);
     if(closed(x,y))continue;
     const k=key(floor(x/cell),floor(y/cell));
     let list=cells.get(k);
     if(!list)cells.set(k,list=[]);
     list.push({name,x,y,dx,dy,side,seed});
    }
    along-=len;
   }
  }
 }
 return cells;
}

function materialAt(x,y,plots,old){
 if(plots)for(const p of plots){
  const u=x-p.x,v=y-p.y;
  if(!p.k&&abs(u*p.c+v*p.s)<p.l+12&&abs(v*p.c-u*p.s)<p.w+12)return 1;
 }
 if(old||(x+1050)**2+((y-1590)*.65)**2<335**2)return 2;
 return y>1940&&y<2270||y>2790?3:0;
}

function pocket(o,site){
 const {world,random,vergeside,blocked,stoneFoot,farms,oldMeadow}=o;
 const {x,y,dx,dy,side,seed,name}=site;
 const rows=[],rnd=random(seed),old=abs(x)<100&&y>333&&y<773;
 const height=old?(a,b)=>oldMeadow(a,b,world.height(a,b)):world.height;
 const plots=farms.near(x,y);
 const rock=stoneFoot&&stoneFoot(x,y,3.);
 const noPath=world.verge(x,y)>4.5;
 const zone=materialAt(x,y,plots,old);
 const wooded=zone===2,harvest=zone===1;
 const grade=height(x+.85*dx,y+.85*dy)-height(x-.85*dx,y-.85*dy);
 const bed=clamp(.043+abs(grade)*1.12+(zone===3?.33:0));
 const heading=atan2(dy,dx),wind=heading+(rnd()<.361?PI:0.)+.42*(rnd()-.5);
 const check={};
 function add(type,run,cross,bearing,h,w,tint){
  const a=Math.fround(x+run*dx+side*cross*dy),b=Math.fround(y+run*dy-side*cross*dx);
  const track=world.road(a,b,check);
  if(track<2.012||track>3.184||check.name!==name)return;
  const pad=.082+1.21*w;
  if(!noPath&&world.verge(a,b)<1.225+pad)return;
  if(plots&&farms.contains(plots,a,b,pad+.131))return;
  const near=vergeside.near(floor(a/8),floor(b/8));
  if(near&&vergeside.clearance(near,a,b)<pad+.114)return;
  if(rock&&stoneFoot(a,b,pad)||world.worksoil?.worn(a,b)||insetStones(a,b)<pad)return;
  if(buildingAt(a,b,pad)||old&&!gardenFree(a,b,pad,true))return;
  if(blocked(a,b,pad))return;
  const z=height(a,b);
  if(z<world.level(a,b)+.329)return;
  const step=max(.047,w*.756);
  const u=(height(a+step,b)-height(a-step,b))/(2.*step);
  const v=(height(a,b+step)-height(a,b-step))/(2.*step);
  if(!(u*u+v*v<.179))return;
  rows.push(a,b,z,bearing,h,w,clamp(tint),bankCode(u,v),type);
 }
 // A changing-width band, low and swept on the inside. Each grassy
 // tongue begins and ends in a few stray flat blades. Runnels leave a
 // gap between the tongues and a clutch of split grains on the inside.
 const mass=.431+.32*sin(.474*x+.192*y)+.177*sin(.441*y-.258*x);
 const gravel=rnd()<.214+.53*bed;
 const dry=clamp(.011+.233*rnd()+.142*mass+(harvest?.187:wooded?.112:0.));
 const span=.494+rnd()*1.13;
 const drift=.741*(rnd()-.5),lip=.592*rnd()-.075;
 const patch=clamp(.72*mass+.71*rnd()-.118);
 const cut=gravel?.28:patch<.313?0.:patch<.487?.251:1.;
 const n=floor(cut*(8+10.16*mass+13.42*rnd()));
 for(let j=0;j<n;j++){
  const t=rnd()*2.-1.,fall=1.-t*t;
  const cross=lip+drift*t-(.312+.212*patch)*fall*rnd()+.73*(rnd()-.37);
  const inner=smooth((cross+.55)/1.03);
  const rise=(.359+.786*inner)*(.042+.134*rnd())*(.67+fall*.45);
  const w=(.081+.166*rnd())*(.87+fall*.37);
  add(0,span*t,cross,wind+1.427*(rnd()-.5),rise,w,dry+.273*(rnd()-.5)+.227*(1.-inner));
 }
 if(gravel||rnd()<.224){
  const start=(rnd()-.5)*1.113,edge=-.481+.59*rnd();
  const groups=3+floor(rnd()*(gravel?9:4));
  for(let j=0;j<groups;j++){
   const fade=1.-j/(groups+1.);
   const w=(.018+.071*rnd())*(.41+.749*fade);
   add(1,start+j*.062+.462*(rnd()-.5),edge+.381*(rnd()-.5)+.23*fade,
       wind+3.96*rnd(),w*(.221+rnd()*.411),w,.173+.726*rnd());
  }
 }
 const sweep=(rnd()-.5)*1.137,edge=rnd()*.59-.361;
 if(wooded&&rnd()<.676){
  if(rnd()<.329)add(3,sweep,edge,wind+2.74*(rnd()-.5),.026,.107+.14*rnd(),rnd());
  for(let i=0,k=1+floor(rnd()*7.);i<k;i++){
   add(2,sweep+.81*(rnd()-.5),edge+.507*(rnd()-.5),wind+5.19*rnd(),.009+.016*rnd(),.028+.05*rnd(),rnd());
  }
 }else if(harvest?rnd()<.756:rnd()<.068){
  for(let i=0,k=1+floor(rnd()*(harvest?4:2));i<k;i++){
   add(4,sweep+.91*(rnd()-.5),edge+.414*(rnd()-.5),wind+1.633*(rnd()-.5),.023+.052*rnd(),.113+.148*rnd(),.144+.817*rnd());
  }
 }
 return new Float32Array(rows);
}

export function createWayside(options){
 const {group,U,shader,air,canopyShadow,template,V,stream,phone}=options;
 const cells=margins(options),cache=new Map(),bounds=new T.Sphere();
 const material=shader(U,air+canopyShadow+vertex,fragment);
 // Blend the small pieces against opaque ground without alpha thresholds.
 // This uses the same continuously changing coverage on both display paths.
 material.forceSinglePass=true;material.transparent=true;
 const shadow=shader(U,air+shadeVertex,shadeFragment);
 shadow.forceSinglePass=true;shadow.transparent=true;shadow.depthWrite=false;
 shadow.blending=T.MultiplyBlending;
 shadow.polygonOffset=true;shadow.polygonOffsetFactor=-1.;shadow.polygonOffsetUnits=-1.;
 const mat=template();
 mat.card(V(0,-1,0),V(0,2,0),V(2,0,0),0,1,V(0,0,1));
 const shade=stream(group,mat.finish(),shadow,1440,'Wayside contact',.012);
 const items=[
  [bruised(options),1190,'bent grass'],[chip(options),580,'gravel'],
  [curled(options),372,'leaves'],[litter(options,false),96,'twigs'],[litter(options,true),238,'spilled grain']
 ].map(([shape,limit,name],i)=>stream(group,shape,material,limit,'Wayside '+name,.329+i*.001));
 let at=null;
 function show(fr,eye,q,reflection){
  const reach=q===0?21.:phone?25.:31.;
  const cx=floor(eye.x/cell),cy=floor(eye.y/cell);
  const code=key(cx,cy);
  if(code!==at){
   at=code;
   for(const p of cache.keys())if(abs(p.x-eye.x)>reach+30||abs(p.y-eye.y)>reach+30)cache.delete(p);
  }
  if(!reflection&&this.enabled)for(let i=cx-3;i<=cx+3;i++)for(let j=cy-3;j<=cy+3;j++){
   const nearby=cells.get(key(i,j));
   if(!nearby)continue;
   for(const p of nearby){
    const x=p.x-eye.x,y=p.y-eye.y;
    if(x*x+y*y>(reach+2.25)**2)continue;
    const z=p.z??(p.z=options.world.height(p.x,p.y));
    bounds.center.set(p.x,p.y,z);bounds.radius=3.08;
    if(!fr.intersectsSphere(bounds)||abs(z-eye.z)>reach+4)continue;
    let rows=cache.get(p);
    if(!rows){rows=pocket(options,p);cache.set(p,rows)}
    for(let t=0;t<rows.length;t+=9){
     const a=rows[t],b=rows[t+1],c=rows[t+2];
     const distance=sqrt((a-eye.x)**2+(b-eye.y)**2+(c-eye.z)**2);
     const type=rows[t+8],h=rows[t+4],w=rows[t+5],angle=rows[t+3];
     const stop=reach-.87*(type!==0)-3.3*(1.-min(1,w*6.7));
     const opacity=smooth((stop-distance)/18.83);
     if(opacity<=.003)continue;
     const slope=rows[t+7];
     items[type].add(a,b,c,angle,h,w,rows[t+6],slope,opacity);
     const penumbra=opacity*smooth((21.95-distance)/19.9);
     if(penumbra>.003){
      const length=w*(type===0?1.26:1.381);
      const width=w*(type===0?.855:type===1?.973:type===4?.36:.55);
      const light=type===0?.218:type===1?.69:type===4?.327:.383;
      shade.add(a,b,c,angle,length,width,light,slope,penumbra);
     }
    }
   }
  }
  shade.flush();
  for(const item of items)item.flush();
 }
 return {enabled:true,show,clear(){cache.clear()}};
}
