// Metric woodland for the ground-level tour. A root keeps its surveyed
// coordinates across all levels of detail, wind and reflection passes.
import * as T from '../../../work/node_modules/three/build/three.module.js';
import {read} from './plates.js';
import {wakeVertex} from './grass-wake.js';
import {crownSheet,slopeVertex,slopeFragment,skylineCrown} from './groves-canopy.js';
import {createWayside} from './groves-wayside.js';
import {stoneLedges,mineralVertex,mineralFragment} from './groves-stone.js';
import {centres,shifts,latitude,radius} from './district-centres.js';
import {verges,insetStones} from './groves-verges.js';
import {outerPaths} from './perimeter-paths.js';
import {fieldwork} from './groves-fields.js';
import {fieldBanks,orchardTrees} from './field-banks.js';
import {free as gardenFree,ground as orchardRibbon} from './traverse.js';
import {meadow,panicles,ribbon,shortGrass} from './groves-habitat.js';
import {canopyShadow,canopyWorldShadow,shadeUniforms,createShadowTracker} from './groves-shadow.js';
import {createBankStones} from './bank-stones.js';
import {resolveGrovesCell} from './reed-roots.js';
import {footingVertex,createForestFooting} from './forest-footing.js';

export {canopyShadow};

export const groveShade=canopyWorldShadow+`
uniform sampler2D groveRelief,groveMasks;
uniform vec4 plotAxes[4],plotExtents[4];
vec3 groveFloor(vec3 p,vec3 c,float track,float d){
 if(d>185.)return c;
 vec2 q=(p.xy-groveCentre)/128.;
 float edge=max(abs(q.x),abs(q.y));
 vec2 uv0=p.xy;
 vec4 land=texture2D(groveRelief,uv0*.143);
 vec4 grit=texture2D(groveRelief,uv0*mat2(.358,.287,-.287,.358));
 float dust=.147+land.g*.487+grit.b*.684+.467*grit.r;
 // The floor fades with the eye and altitude, as the shadow does. See shadow-wood.js.
 float wt=edge<.5?groveWindow(p).y:0.;
 if(wt>.001){
  vec4 bits=texture2D(groveShadeMap,q+.5);
  float roots=wt*bits.g;
  float leaf=smoothstep(.305,.733,grit.b+.487*(land.g-.52));
  vec3 mulch=mix(c*vec3(.64,.475,.363),vec3(.124,.078,.033)*dust,.39+.22*leaf);
  c=mix(c,mulch,roots*smoothstep(2.1,3.4,track));
  float grime=bits.b+(.255*land.b+.146*grit.g-.211);
  float line=smoothstep(.12,.817,grime);
  vec3 path=mix(vec3(.101,.065,.033),vec3(.233,.179,.107),land.g)*dust;
  c=mix(c,mix(path,c,.141),line*wt*smoothstep(.91,2.81,track));
  c*=1.-.237*bits.a*wt;
  if(bits.r>.176){
   // Sample the same small branches as the trees. Two different spans and
   // the world-space wind keep the patches continuous as the eye turns.
   float pulse=groveClock*1.558+dot(p.xy,vec2(.397,.174));
   vec2 bend=.108*vec2(sin(pulse),.557*sin(pulse*1.17));
   vec2 swath=mat2(.134,-.188,.212,.131)*(p.xy+bend)+.217*land.bg;
   vec2 spray=mat2(-.109,.293,-.25,-.095)*(p.xy+.67*bend)+.127*grit.rb;
   float a=texture2D(groveMasks,.25*fract(swath)).r;
   float b=texture2D(groveMasks,vec2(.25,0.)+.25*fract(spray)).r;
   float dapple=1.-smoothstep(.055,.833,.89*a+.76*b+.246*grit.g);
   float light=smoothstep(.17,.55,bits.r)*(1.-smoothstep(.704,.802,bits.r));
   c*=1.+light*(.035+.842*dapple)*wt*groveDrift.z;
  }
 }
 if(plotExtents[0].w<.5)return c;
 for(int i=0;i<4;++i){
  vec4 row=plotAxes[i],ext=plotExtents[i];
  if(ext.w<.5)break;
  vec2 v=p.xy-row.xy;
  vec2 uv=vec2(dot(v,row.zw),dot(v,vec2(-row.w,row.z)));
  float margin=max(abs(uv.x)-ext.x,abs(uv.y)-ext.y);
  if(margin<1.23){
   float lane=smoothstep(.48,1.2,abs(uv.x)+.48*(grit.b-.47));
   float ridges=.57+.34*cos((uv.x+ext.x)*(ext.z>1.5?2.732:11.613))+.127*sin(uv.y*3.7);
   float shade=.25+.75*lane*mix(ridges,.49,smoothstep(27.,77.,d));
   float wet=abs(abs(uv.x+.079*(land.b-.51))-.512);
   vec3 soil=(vec3(.157,.091,.044)*(.64+.41*shade)+.163*c)*dust;
   soil*=1.-.206*(1.-smoothstep(.031,.171,wet));
   vec3 stalk=ext.z<.5?vec3(.497,.318,.077):ext.z<1.5?vec3(.113,.224,.109):vec3(.114,.139,.048);
   float cover=ext.z>1.5?.337:.96;
   vec3 field=mix(soil,stalk*dust,cover*shade*lane*smoothstep(-.04,.63,-margin));
   return mix(c,field,(1.-smoothstep(-.06,1.07,margin+.367*(grit.b-.5)))*(1.-smoothstep(101.,185.,d)));
  }
 }
 return c;
}
`;

const tau=2*Math.PI;
const {sin,cos,sqrt,min,max,abs,floor,ceil,hypot,PI}=Math;
function indexNoise(i){
 i=Math.imul(i^(i>>>16),0x7feb352d);
 i=Math.imul(i^(i>>>15),0x846ca68b);
 return ((i^(i>>>16))>>>0)/4294967296;
}
function random(seed){
 let state=seed;
 return ()=>indexNoise(state=(state+0x9e3779b9)|0);
}

function layer(bytes,size,mip,format=T.RedFormat){
 const tex=new T.DataTexture(bytes,size,size,format,T.UnsignedByteType);
 tex.name=mip?'Leaf, grass and canopy shapes':'Dappled tree shadows';
 tex.minFilter=mip?T.LinearMipmapLinearFilter:T.LinearFilter;
 tex.magFilter=T.LinearFilter;
 tex.generateMipmaps=mip;
 tex.needsUpdate=true;
 return tex;
}

// Red is permanent ground contact. Green records the taller crowns.
// Neither channel contains a time of day. The distant terrain projects
// the green channel toward the sun as it moves, without another sampler.
function woodlandFootprint(roots,count,phone){
 const size=phone?1024:2048,scale=size/(2*radius),ratio=size/1024;
 const a=new Uint8Array(2*size*size);
 for(let j=0;j<count;j+=8){
  const x=size*.5+roots[j]*scale-.5,y=size*.5+(roots[j+1]-latitude)*scale-.5;
  const rock=roots[j+6]>=4;
  const r=roots[j+5]*scale,h=roots[j+4]*scale;
  if(rock&&r<.32*ratio)continue;
  const base=max(.74*ratio,1.209*r);
  const top=rock?0:max(.79*ratio,1.223*r+.193*h);
  const bound=max(base,top),b=1/(base*base),t=rock?0:1/(top*top);
  const left=max(0,ceil(x-bound)),right=min(size-1,floor(x+bound));
  const bottom=max(0,ceil(y-bound)),end=min(size-1,floor(y+bound));
  const shade=rock?204:228,cast=rock?0:min(173,47+37*h/ratio);
  for(let v=bottom;v<=end;v++){
   let i=2*(v*size+left);
   for(let u=left;u<=right;u++,i+=2){
    const d=(u-x)*(u-x)+(v-y)*(v-y);
    a[i]=max(a[i],shade*(1.-d*b));
    a[i+1]=max(a[i+1],cast*(1.-d*t));
   }
  }
 }
 const tex=layer(a,size,true,T.RGFormat);
 tex.name='Ground contact and crown cover on distant woods';
 return tex;
}

// The bark, limbs and clustered leaf sprays are actual 3D geometry nearby.
// Long-distance silhouettes are reserved for trees behind the detailed stand.
const add=(p,v,f=1)=>p.clone().addScaledVector(v,f);
const V=(x,y,z)=>new T.Vector3(x,y,z);
const radial=(a,length,z=0)=>V(length*cos(a),length*sin(a),z);
function template(width=1,height=1){
 const position=[],normal=[],pattern=[],tris=[];
 function vertex(p,n,u,v,slot,light){
  position.push(p.x/width,p.y/width,p.z/height);
  normal.push(n.x,n.y,n.z);
  pattern.push(u,v,slot,light);
 }
 function poly(a,b,r0,r1,segments,phase=.14,shade=1,slot=-1){
  const d=b.clone().sub(a).normalize();
  a=add(a,d,-.42*r0);b=add(b,d,.56*r1);
  const right=V(0,abs(d.z)>.82?1:0,abs(d.z)>.82?0:1).cross(d).normalize();
  const up=d.clone().cross(right);
  const start=position.length/3;
  for(let j=0;j<segments;j++){
   const angle=phase+tau*j/segments;
   const out=right.clone().multiplyScalar(cos(angle)).addScaledVector(up,sin(angle));
   const n=add(out,d,(r0-r1)/a.distanceTo(b)).normalize();
   vertex(add(a,out,r0),n,j/segments,0,slot,shade);
   vertex(add(b,out,r1),n,j/segments,1,slot,shade);
   const u=start+j*2,v=start+(j+1)%segments*2;
   tris.push(u,v,v+1,u,v+1,u+1);
  }
 }
 function card(root,axis,span,slot,tint,n){
  const start=position.length/3,tip=add(root,axis);
  vertex(add(root,span,-.5),n,0,0,slot,tint);
  vertex(add(root,span,.5),n,1,0,slot,tint);
  vertex(add(tip,span,.5),n,1,1,slot,tint);
  vertex(add(tip,span,-.5),n,0,1,slot,tint);
  tris.push(start,start+1,start+2,start,start+2,start+3);
 }
 // Half sprays meet along the woody rachis, then droop outwards. This
 // gives each side its own angle to both the eye and the light.
 function spray(root,tip,wing,rake,slot,lum,normal){
  const start=position.length/3,tangent=wing.clone().normalize();
  const delta=tip.clone().sub(root);
  for(let i=0;i<2;i++){
   const ridge=(i?tip:root).clone().addScaledVector(delta,i?.03:-.025);
   for(let j=-1;j<=1;j++){
    const p=ridge.clone(),n=normal.clone();
    if(j){
     p.addScaledVector(wing,j*(i?(slot===2?.685:.816):1.16));
     p.addScaledVector(rake,i?(slot===2?.718:.786):1.06);
     n.addScaledVector(tangent,.61*j).normalize();
    }
    vertex(p,n,(j+1)*.5,i,slot,lum*(i?1.16:.773)*(j?1.:.963));
   }
  }
  tris.push(start,start+1,start+4,start,start+4,start+3,start+1,start+2,start+5,start+1,start+5,start+4);
 }
 function finish(){
  const g=new T.InstancedBufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(position,3));
  g.setAttribute('normal',new T.Float32BufferAttribute(normal,3));
  g.setAttribute('pattern',new T.Float32BufferAttribute(pattern,4));
  g.setIndex(tris);return g;
 }
 return {vertex,poly,card,spray,finish,tris};
}
export function tree(species,variant,thin=false){
 const fir=species===1,birch=species===3;
 const rnd=random(191872+variant*463+species*187);
 const width=fir?2.12:birch?2.67:3.9,height=10;
 const {poly,card,spray,finish,vertex,tris}=template(width,height);
 const reach=fir?.949:birch?.923:.873;
 const lean=fir?.107:birch?.534:.732;
 const skew=rnd()*tau;
 const turn=variant&1?1:-1;
 function centre(t){
  return radial(skew,.86*lean*t,height*t).add(radial(t*8.7*turn+skew,lean*t*.68));
 }
 const bark=fir?.152:birch?.148:.236;
 const bore=t=>bark*(1.-t*.892);
 // A continuous bole, including the timber below grade. Every flute
 // widens into a root. There are no hard seams between tapered cylinders.
 const sections=thin?[[-.121,1.83],[.005,1.71],[.047,1.182],[.29,1.04],[.59,1.],[reach,.63]]:
     [[-.122,1.88],[.004,1.71],[.038,1.26],[.114,1.08],[.217,1.],[.304,1.04],[.452,.99],[.596,1.03],[.744,.95],[reach,.56]];
 const sides=thin?6:fir?11:14;
 for(let j=0;j<sections.length;j++){
  const [z,r]=sections[j],base=centre(z);
  for(let i=0;i<=sides;++i){
   const a=skew+i*tau/sides;
   const furrow=.134*cos(5*a+z*3.34)+.061*sin(7*a-8.5*z);
   const core=bore(z)*r*(1.+furrow*(z<.03?1.53:.49));
   const p=radial(a,core).add(base),n=radial(a+.061*sin(a*6),1,z<.066?.359:.063).normalize();
   vertex(p,n,i/sides*(birch?1.:1.28),z*4.7,-1.24,.72+.25*min(1.,z*6.8)+furrow*.47);
   const t=j*(sides+1)+i;
   if(i&&j)tris.push(t-sides-2,t-sides-1,t,t-sides-2,t,t-1);
  }
 }
 for(let j=0;j<8;++j){
  const a=j*tau/8+skew;
  const lo=bark*(1.83+1.37*rnd());
  const heel=radial(a,lo,.09*rnd());
  const end=radial(a+turn*.23,lo*2.35,-.238);
  const base=centre(.033+.067*rnd());
  if(thin){
   // Keep the irregular flare of the strongest buttress roots. Merely
   // shortening the stem made the trunk seem to swell while approaching.
   if(!(j&1))poly(base,heel.clone().lerp(end,.459),1.014*bark,.281*bark,3,a,.803);
   continue;
  }
  poly(base,heel,1.04*bark,.602*bark,6,a,.84);
  poly(heel,end,.61*bark,.075*bark,4,a,.713);
  if(j%3===1)poly(heel,radial(a-.36,lo*2.01,-.16),.372*bark,.033,4,a,.644);
 }
 // Branch placement is independent of the level of detail. The coarse
 // model prunes some secondary shoots, retaining the same strongest forks.
 if(fir){
  const layers=12;
  for(let layer=0;layer<layers;layer++){
   const u=layer/(layers-1);
   const group=random(11743+17*layer+variant*286);
   const z=.155+.746*u+.024*group();
   const radius=width*(1.024-.83*u)*(.841+.25*group())*(layer===0?.815:1.);
   const yaw=(2.39*layer+skew)*turn;
   const m=layer<7?6:5;
   for(let j=0;j<m;j++){
    const r=random(1157+layer*847+j*1237+variant*183);
    const az=yaw+j*tau/m+.371*(r()-.5),length=radius*(.82+.292*r());
    const flex=.34*(r()-.5),down=(.111+.272*r())*length*(1.-u*.82);
    const base=centre(z+.047*(r()-.43));
    const wrist=add(base,radial(az+flex,.505*length,-down+.093*u));
    const tip=add(wrist,radial(az-flex,.458*length,.043+.261*u-.19*down+.286*(r()-.5)));
    const fork=base.clone().lerp(wrist,.042);
    const shade=.656+.354*u+.209*r();
    if(thin){
     // Preserve the whorl at middle distance. A drooping twig hangs from
     // the joint, rather than a single flat skirt reaching to the trunk.
     spray(fork,tip,radial(az+PI*.5,.376*length+.142,.098*length),
           radial(az,.012*length,-.402*length-.116),2,shade,radial(az,.54,.837));
     const hand=(j+layer)%2?1:-1;
     const b=az+hand*(.427+.522*r());
     const stem=wrist.clone().lerp(base,.137*r());
     const end=radial(b,.489*length+.17,-down*.721-.63+.287*u+.383*(r()-.5));
     const span=radial(b+PI*.5,.743*length+.268,hand*.19*length);
     card(stem,end,span,2,1.027*shade,radial(b,.872,.485));
     if((j+layer)%3!==0)continue;
    }else{
     if(layer<10)poly(base,wrist,bore(z)*.321,.014,3,az,.65);
     if(layer<5&&j%3===1)poly(wrist,tip,.019,.005,3,az,.57);
     spray(fork,tip,radial(az+PI*.5,.343*length+.103,.087*length),
           radial(az,.042*length,-.368*length-.121),2,shade,radial(az,.47,.884));
    }
    if(!thin)for(const hand of [-1,1]){
     const stem=base.clone().lerp(wrist,.54+.353*r());
     const b=az+hand*(.533+.263*r());
     const end=add(stem,radial(b,.416*length+.193,-down*(1.03+.73*r())+.244*u-.254));
     const wing=radial(b+1.571,length*.186+.13,hand*.204*length);
     const back=radial(b,-.042*length,-.187*length-.125);
     spray(stem,end,wing,back,2,shade*.866,radial(b,.79,.613));
    }
    if(!thin&&layer<8){
     const az2=az+.478*(r()-.5),out=add(tip,radial(az2,.12*length,-.07+.26*r()));
     spray(wrist,out,radial(az2+PI*.5,.225*length,-.167*length),
           radial(az2,.016,-.193*length),2,shade*1.13,radial(az,.61,.79));
    }
    if(!thin)for(let i=0;i<3;i++){
     const place=wrist.clone().lerp(tip,.21+.323*i);
     const az2=az+(i===2?.139:i===0?-.751:.839);
     const axis=radial(az2,.197*length+.075,-.134-.297*r()+u*.216);
     const wing=radial(az2+PI*.5,.244*length+.14,.284*(r()-.5));
     card(place,axis,wing,2,shade*1.136,radial(az2,.92,.38));
    }
    // A secondary curtain of fine needles grows from the newest wood.
    // Broken heights and an alternating lean interrupt the whorled tiers.
    const b=az+(j%2?1:-1)*(.382+.277*r());
    const end=add(base,radial(b,length*(.335+.264*r()),-.652-.326*r()+u*.372));
    spray(base,end,radial(b+1.57,.257*length+.153,.138*length),
          radial(b,-.202*length-.062,.011),2,shade*.933,radial(b,.81,.57));
   }
  }
  for(let j=0;j<(thin?3:6);j++){
   const a=skew+j*2.399,start=centre(.866);
   spray(start,add(centre(.96),radial(a,.214,.487)),radial(a+PI*.5,.284),
         radial(a,-.192,-.051),2,1.23,radial(a,.619,.781));
  }
 }else{
  const limbs=birch?14:13;
  for(let j=0;j<limbs;++j){
   const rand=random(173+variant*135+species*7261+j*10333);
   const f=j/limbs,t=.187+variant*.036+f*.529;
   const a=skew+2.399*j+.477*(rand()-.5);
   const r=width*(.658+.22*sin(.43+f*3.59))*(.764+.286*rand());
   const start=centre(t),rise=(birch?2.425:1.934)*(1.-.512*f)*(.731+.503*rand());
   const elbow=add(start,radial(a-.261*turn,r*.331,rise*.483));
   const fork=add(start,radial(a+.069*turn,r*.673,rise*.925));
   if(thin){
    poly(start,fork,bore(t)*.633,.031,3,a,.842);
   }else{
    poly(start,elbow,bore(t)*.746,bore(t)*.473,5,a,.847);
    poly(elbow,fork,bore(t)*.524,.044,4,a,.761);
   }
   const count=3;
   for(let k=0;k<count;k++){
    const cur=random(j*11911+k*8439+37021+variant*13);
    const side=k-1,b=a+.938*side+.273*(cur()-.5);
    const from=elbow.clone().lerp(fork,side?.354+.373*cur():.98);
    // The first few sprays keep the same fork on both silhouettes.
    const tip=add(from,radial(b,.573+.42*cur(),(birch?.487:.263)+.651*cur()));
    // Keep the junction of the outer shoots. The thick arm and fine
    // twigs share their centreline, including at grazing view angles.
    if(thin){
     const joint=start.clone().lerp(fork,side?.66:.934);
     const twig=from.clone().lerp(tip,.63).sub(joint);
     if(side||j%3===1)card(joint,twig,radial(b+PI*.5,.114*bore(t),.514*bore(t)),-1,.713,radial(b,.88,.489));
    }else poly(from,tip,bore(t)*.297,.009,3,b,.747);
    const hops=thin?(k===1||k===j%3?2:1):4;
    for(let i=0;i<hops;i++){
     const az=b+[.592,-.574,.13,-1.304][i]+.27*(cur()-.51);
     const base=from.clone().lerp(tip,thin?(i?.207:.463):[.742,.413,.92,.38][i]);
     const sprout=birch&&i===1?-.347-cur()*.79:
                  i===3?.068+.45*cur():i===2?1.01+.91*cur():.433+.79*cur()+.349*f;
     const len=(thin?1.189:1.)*(i===2?.272+.347*cur():.673+.523*cur());
     const p=add(base,radial(az,len,sprout));
     const roll=(cur()-.5)*1.183;
     const extent=(.611+.279*cur())*(birch?.88:1.)*(thin?1.359:1.);
     const wing=radial(az+PI*.5,extent,.887*roll);
     const arch=radial(az,-.182-.23*cur(),-.256-.27*cur());
     const up=radial(az,.933-.521*f,.283+.769*f+.293*cur()).normalize();
     const light=.612+.334*f+.29*cur();
     spray(base,p,wing,arch,birch?0:+(cur()<.476),light,up);
    }
   }
  }
  for(let j=0;j<(thin?8:14);j++){
   const r=random(571+187*j+variant*47),a=2.399*j+skew;
   const start=centre(.657+.174*r()),tip=add(start,radial(a,width*(.19+.188*r()),1.41+.827*r()));
   spray(start,tip,radial(a+PI*.5,.941,.362),radial(a,-.457,-.236),0,
         .965+.17*r(),radial(a,.57,.817));
  }
 }
 const g=finish();
 if(thin){
  // An outer bough receives light as part of the whole tree. Bias its
  // normal towards the outer shell, letting the low inner sprays stay cool.
  const {position,normal,pattern}=g.attributes;
  const n=V(0,0,0);
  for(let i=0;i<position.count;i++){
   if(pattern.getZ(i)<0)continue;
   const x=position.getX(i),y=position.getY(i),z=position.getZ(i);
   const outer=min(1,hypot(x,y)/(fir?max(.27,1-z*.941):.929));
   n.fromBufferAttribute(normal,i);
   n.x+=.774*x;n.y+=.774*y;n.z+=.403*z-.133;
   n.normalize();normal.setXYZ(i,n.x,n.y,n.z);
   pattern.setW(i,pattern.getW(i)*(fir?.645+.455*outer:.772+.414*outer));
  }
 }
 return g;
}
function distant(){
 return skylineCrown();
}
function wildflower(simple=false){
 const g=template(),rnd=random(483231);
 const vec=(v,n,slot,lum=1)=>g.vertex(v,n,0,0,slot,lum);
 let start=0;
 for(let j=0;j<5;j++){
  const a=2.399*j,bud=radial(a,.24+.42*rnd(),.625+.461*rnd());
  const foot=radial(a,.395*rnd(),-.035);
  const side=radial(a+Math.PI*.5,.015),n=radial(a,.74,.591).normalize();
  vec(add(foot,side),n,-3);vec(add(foot,side,-1),n,-3);
  vec(add(bud,side,-.52),n,-3);vec(add(bud,side,.52),n,-3);
  g.tris.push(start,start+1,start+2,start,start+2,start+3);
  start+=4;
  const normal=radial(a,.33+.49*rnd(),.73).normalize();
  const right=V(0,0,1).cross(normal).normalize(),up=normal.clone().cross(right);
  const radius=.102+.061*rnd(),petals=7+j%2;
  const spot=(theta,r,h)=>add(add(add(bud,right,r*radius*cos(theta)),up,r*radius*sin(theta)),normal,h*radius);
  vec(bud,normal,-4,.821);
  for(let i=0;i<petals;++i){
   const t=(i+.092*rnd())*tau/petals,k=start+1+i*3;
   const reach=.887+.176*rnd(),fold=.149+.212*rnd();
   const core=.823+.112*rnd(),lip=.968+.188*rnd(),side=.931+.28*rnd();
   if(simple){
    // Preserve each stem, bloom centre and its tilt when the individual
    // petals would fit into a single pixel.
    vec(spot(t,reach*.936,fold),normal,-4,(lip+side)*.5);
    g.tris.push(start,start+1+i,start+1+(i+1)%petals);
   }else{
    vec(spot(t-.381,.417,.099),normal,-4,core);
    vec(spot(t-.224,reach,fold),normal,-4,lip);
    vec(spot(t+.225,reach+.038,fold+.013),normal,-4,side);
    g.tris.push(start,k,k+1,start,k+1,k+2,start,k+2,start+1+(i+1)%petals*3);
   }
  }
  start+=1+(simple?1:3)*petals;
  for(let i=0;i<6;i++){
   const light=.785+.371*rnd();
   if(!simple)vec(spot(i*tau/6,.315,.143),normal,-5,light);
  }
  if(!simple){
   g.tris.push(start,start+1,start+2,start,start+2,start+3,start,start+3,start+4,start,start+4,start+5);
   start+=6;
  }
 }
 return g.finish();
}
// A close, curved handful of ryegrass. Each blade bends independently
// and the split head of the taller ones catches the last of the sun.
function ryegrass(){
 const g=template(),rnd=random(7429031);
 let t=0;
 for(let i=0;i<13;i++){
  const az=i*2.399,spike=i%5===2;
  const base=radial(az,.293*rnd(),-.087);
  const side=radial(az+PI*.5,.011+.016*rnd());
  const h=spike?.89+.23*rnd():.39+.46*rnd(),d=spike?.17:.137+.343*rnd();
  const shoulder=base.clone().add(radial(az,.23*d,.721*h));
  const top=base.clone().add(radial(az+.253,d,h));
  const norm=radial(az,.677,.741);
  g.vertex(add(base,side),norm,0,0,-8,.671);
  g.vertex(add(base,side,-1),norm,0,0,-8,.753);
  g.vertex(add(shoulder,side,-.79),norm,0,0,-8,1.37);
  g.vertex(add(shoulder,side,.67),norm,0,0,-8,1.12);
  g.vertex(top,norm,0,0,-8,1.58);
  g.tris.push(t,t+1,t+2,t,t+2,t+3,t+2,t+3,t+4);
  t+=5;
  if(spike){
   const tip=top.clone().add(radial(az,.09,.163));
   const mid=top.clone().lerp(tip,.36);
   g.vertex(top,norm,0,0,-9,.97);
   g.vertex(add(mid,side,-1.41),norm,0,0,-9,1.14);
   g.vertex(tip,norm,0,0,-9,1.219);
   g.vertex(add(mid,side,1.35),norm,0,0,-9,1.24);
   g.tris.push(t,t+1,t+2,t,t+2,t+3);
   t+=4;
  }
 }
 return g.finish();
}
function sward(){
 const g=template(),rnd=random(2919);
 for(let i=0;i<15;i++){
  const j=floor(i/3),az=j*2.399,a=az+i*2.16;
  const tuft=.244+.524*(.5+.5*sin(j*1.551));
  const base=radial(az,tuft,-.157).add(radial(a,.037*rnd()));
  const d=.031+.107*rnd(),h=.502+.716*rnd();
  const bend=base.clone().add(radial(a,d*.24,h*.612));
  const side=radial(a+PI*.5,.0058+.008*rnd());
  const norm=radial(a,.664,.773),k=i*5;
  g.vertex(add(base,side),norm,0,0,-10,.831);
  g.vertex(add(base,side,-1),norm,0,0,-10,.784);
  g.vertex(add(bend,side,-.71),norm,0,0,-10,1.03);
  g.vertex(add(bend,side,.63),norm,0,0,-10,1.117);
  g.vertex(add(base,radial(a+.13,d,h)),norm,0,0,-10,1.275);
  g.tris.push(k,k+1,k+2,k,k+2,k+3,k+2,k+3,k+4);
 }
 return g.finish();
}
// A leaf of the three-dimensional grasses is a strip two vertices wide
// that closes in a tip. Its texture coordinates were never used. Store
// there, for every vertex, half the width of the strip (signed by the
// side) and the bearing of that width within the tuft. The shader can
// then keep the leaf a pixel wide at any range. A tip takes the width of
// the pair below it and 8 added to the bearing: it fades with its leaf
// but does not move. Broad seed heads and awns have no narrow pair and
// are left alone. Positions are not touched.
function bladeEdges(geo){
 const p=geo.getAttribute('position'),mark=geo.getAttribute('pattern'),index=geo.index.array;
 const state=new Uint8Array(p.count);
 const span=(a,b)=>hypot(p.getX(a)-p.getX(b),p.getY(a)-p.getY(b),p.getZ(a)-p.getZ(b));
 for(let t=0;t<index.length;t+=3){
  const k=[index[t],index[t+1],index[t+2]];
  if(mark.getZ(k[0])> -7.5||mark.getZ(k[1])> -7.5||mark.getZ(k[2])> -7.5)continue;
  const sides=[[k[0],k[1],k[2]],[k[1],k[2],k[0]],[k[2],k[0],k[1]]]
   .map(([a,b,c])=>[span(a,b),a,b,c]).sort((u,v)=>u[0]-v[0]);
  const [narrow,a,b,c]=sides[0];
  if(narrow>.3*sides[1][0])continue;
  const dx=p.getX(a)-p.getX(b),dy=p.getY(a)-p.getY(b),half=.5*hypot(dx,dy);
  if(half<.00001)continue;
  const bearing=Math.atan2(dy,dx);
  mark.setXY(a,half,bearing);mark.setXY(b,-half,bearing);state[a]=state[b]=1;
  if(!state[c]){mark.setXY(c,half,bearing+8.);state[c]=2}
 }
 mark.needsUpdate=true;
 return geo;
}
// A ground-hugging, translucent contact patch. The old authored orchard
// and the continuous terrain use separate surface materials, so this
// local pass follows the tangent to the actual land under each tuft.
const tuftVertex=`
 attribute vec4 anchor,scales;
 uniform vec3 sun;
 varying vec2 uv0;
 varying float fade;
 void main(){
  vec2 axis=normalize(sun.xy+vec2(.00001));
  vec2 u=-axis*position.x*scales.x+vec2(axis.y,-axis.x)*position.y*scales.x;
  vec3 p=anchor.xyz+vec3(u,.028+dot(u,scales.yz));
  uv0=position.xy;
  fade=scales.w;
  gl_Position=projectWorld(p);
 }
`;
const tuftShadow=`
 uniform sampler2D groveMasks;
 varying vec2 uv0;
 varying float fade;
 void main(){
  vec2 x=uv0*vec2(.49,.56);
  vec2 page=clamp(vec2(x.y+.5,x.x+.16),.03,.96);
  float speck=texture2D(groveMasks,.25*(page+vec2(0.,1.))).r;
  float pool=max(0.,1.-dot(uv0,uv0));
  float veil=max(0.,1.-length(vec2(x.x-.312,x.y))*1.73);
  float shade=fade*(.289*pool*pool+.319*speck*veil);
  gl_FragColor=vec4(1.-vec3(1.,.932,.87)*shade,1.);
 }
`;
function bankPlant(typ){
 const g=template(),rnd=random(1435+typ*359);
 const reed=typ===6,fern=typ===7;
 if(fern){
  for(let i=0;i<8;i++){
   const a=2.399*i,h=.49+.56*rnd(),r=.58+.43*rnd();
   const base=radial(a,.031,-.051);
   const bend=radial(a,.44*r,h*.82);
   const tip=radial(a,r,h*.62);
   const side=radial(a+1.57,.449+.116*rnd());
   for(const half of [0,1]){
    const k=g.tris.length/6*4,v0=half*.5,v1=v0+.5;
    const n=radial(a,half?.716:-.39,.764).normalize();
    const lo=half?bend:base,hi=half?tip:bend;
    g.vertex(add(lo,side,-.5),n,0,v0,7,.71+.35*v0);
    g.vertex(add(lo,side,.5),n,1,v0,7,.73+.37*v0);
    g.vertex(add(hi,side,.5),n,1,v1,7,.86+.39*v1);
    g.vertex(add(hi,side,-.5),n,0,v1,7,.82+.39*v1);
    g.tris.push(k,k+1,k+2,k,k+2,k+3);
   }
  }
 }else if(reed){
  for(let j=0;j<5;j++){
   const a=j*2.4+.34*rnd();
   g.card(radial(a,.28,-.14),radial(a,.27,.83+.25*rnd()),radial(a+1.57,1.05,.02),5,.89,radial(a,.82,.57));
   const start=radial(a,.31,-.15),tip=radial(a,.52,.69+.234*rnd());
   const ear=tip.clone().lerp(start,-.127);
   g.poly(start,tip,.014,.009,3,a,.72,-3);
   g.poly(tip,ear,.033,.026,5,a,.89,-6);
   g.poly(ear,ear.clone().lerp(start,-.04),.011,.004,3,a,.71,-6);
  }
 }else{
  // Paired, flared bells of rosebay around each stem. The outer lip
  // catches the light, with the last few buds still closed.
  let k=0;
  for(let j=0;j<3;++j){
   const a=j*2.399;
   const start=radial(a,.237,-.051),tip=radial(a,.441,.736+.332*rnd());
   g.poly(start,tip,.014,.007,3,a,.77,-3);
   k+=6;
   for(let i=0;i<17;++i){
    const u=i/17,phi=i*2.399,bud=i>=5;
    const p=start.clone().lerp(tip,.139+.867*sqrt(u));
    const n=radial(phi,.76,.653);
    const h=bud?.124-.068*u:.267,r=bud?.063-.031*u:.079;
    const mid=add(p,radial(phi,.69*h,.413*h));
    const span=radial(phi+1.57,r);
    const slot=bud?-7:-3;
    g.vertex(p,n,0,0,slot,.656+.244*u);
    g.vertex(add(mid,span),n,0,0,slot,.821+.21*u);
    g.vertex(add(p,radial(phi,h,(bud?.88:.38)*h)),n,0,0,slot,1.113+.258*u);
    g.vertex(add(mid,span,-1),n,0,0,slot,1.01+.184*u);
    g.tris.push(k,k+1,k+2,k,k+2,k+3);
    if(bud){
     g.vertex(add(mid,n,-.75*r),n,0,0,slot,.741+.313*u);
     g.tris.push(k+1,k+4,k+2,k+2,k+4,k+3);
     k++;
    }
    k+=4;
   }
  }
 }
 return g.finish();
}
function fringe(typ){
 if(typ>=6)return bankPlant(typ);
 if(typ===5)return wildflower();
 const g=template();
 const rnd=random(33211+typ*8696);
 if(typ===4){
  // Strike one wedge off a rounded field stone. A low, flared base
  // stays inside the bank even at the steep edge of a footpath.
  const edges=9,shape=[];
  for(let j=0;j<edges;++j){
   const a=tau*(j+.243*(rnd()-.5))/edges;
   shape.push([a,.809+.153*rnd()+.071*cos(2*a),.151*(rnd()-.5)]);
  }
  const rings=[[-1.284,.894],[.062,1.04],[.391,.976],[.572,.937],[.871,.812],[.994,.546]];
  for(let k=0;k<rings.length;k++){
   const [z,scale]=rings[k];
   for(let j=0;j<edges;j++){
    const [a,r,tilt]=shape[j],theta=a+.043*k+.091*(rnd()-.5);
    const scar=max(0.,cos(theta-.41)*1.51-.51);
    const notch=k===3?.153*scar:k===4?.022*scar:0.;
    const p=radial(theta,(r+.068*(rnd()-.5))*(scale-notch),z+tilt+.097*(rnd()-.5));
    p.x+=.125*max(0,z);p.z+=.172*p.x+.072*p.y;
    const n=radial(theta,1.-.112*k,[-.32,-.046,.261,.092,.768,1.96][k]).normalize();
    g.vertex(p,n,0,notch,-2,.865+.201*rnd()-.77*notch);
    const t=k*edges+j,b=k*edges+(j+1)%edges;
    if(k)g.tris.push(t-edges,b-edges,t,t,b-edges,b);
    if(k===rings.length-1)g.tris.push(t,b,edges*rings.length);
   }
  }
  g.vertex(V(.183,.034,1.033),V(0,0,1),0,0,-2,.969);


 }else{
  const count=[4,4,5,8][typ];
  for(let j=0;j<count;j++){
   const a=j*2.4;
   const slot=typ===3?3:typ===2?6:4+typ;
   const from=radial(a,.263*rnd(),-.078);
   const axis=radial(a,.06+.37*rnd(),.873+.44*rnd());
   if(typ===3){axis.x*=2;axis.y*=2}
   g.card(from,axis,radial(a+Math.PI*.5,1.2+.7*rnd(),.20*(rnd()-.5)),
          slot,.78+.35*rnd(),radial(a,.66,.743));
  }
 }
 return g.finish();
}
// Flower borders follow the paved squares. The collision shape, limestone
// edging, topsoil, and blooms share the same measured rectangle.
function sills(group,U,world,air,shader,beds){
 const walls=[],pieces=[];
 const material=shader(U,air+canopyShadow+`
  attribute vec3 dye;
  varying vec3 colour,point;
  varying float mist;
  void main(){
   point=position;
   colour=dye*mix(1.,groveShadow(position),.66);
   mist=haze(position);
   gl_Position=projectWorld(position);
  }`,`
   varying vec3 colour,point;
   varying float mist;
   uniform highp sampler3D wearTex;
   void main(){
    float fleck=texture(wearTex,point*.271).r;
    float granule=texture(wearTex,point*1.73).r;
    vec3 tile=colour*(.259+.634*fleck+.823*granule);
    gl_FragColor=vec4(mix(tile,vec3(.853,.898,.985),mist),.998);
   }`);
 for(const [x,y,a,len,wid] of beds){
  const s=sin(a),c=cos(a),rnd=random(floor(x+y)*11);
  walls.push({x,y,len,wid,s,c});
  const positions=[],dye=[],triangles=[];
  function point(u,v,h,factor,soil){
   const xx=x+u*s+v*c,yy=y+u*c-v*s;
   positions.push(xx,yy,world.height(xx,yy)+h);
   if(soil===2)dye.push(factor*.064,factor*.096,factor*.022);
   else if(soil)dye.push(factor*.061,factor*.041,factor*.027);
   else dye.push(factor*.214,factor*.176,factor*.129);
  }
  function stone(ul,vl,ur,vr,soil=false){
   const phase=soil?.765:1.+.19*(rnd()-.5);
   const height=soil?.158:.207+.009*rnd();
   const start=positions.length/3;
   for(let m=0;m<3;m++){
    const h=m===0?-.056:m===1?height-.022:height;
    const d=m===2&&!soil?.016:0.;
    const shade=phase*(m===0?.22:m===1?.66:1.17);
    point(ul+d,vl+d,h,shade,soil);point(ul+d,vr-d,h,shade,soil);
    point(ur-d,vr-d,h,shade,soil);point(ur-d,vl+d,h,shade,soil);
    if(!m)continue;
    for(let k=0;k<4;k++){
     const i=start+m*4+k,j=start+m*4+(k+1)%4;
     triangles.push(i-4,j-4,j,i-4,j,i);
    }
   }
   triangles.push(start+8,start+9,start+10,start+8,start+10,start+11);
  }
  stone(-len+.08,-wid+.08,len-.08,wid-.08,true);
  for(const side of [-1,1]){
   const n=ceil(2.*len/.54),m=ceil(2.*(wid-.163)/.456);
   const u=side>0?len-.16:-len,v=side>0?wid-.16:-wid;
   for(let i=0;i<n;++i){
    const lo=-len+2*len*i/n;
    stone(lo+.002,v,lo+2*len/n-.002,v+.16);
   }
   for(let i=0;i<m;++i){
    const l=wid-.16,lo=-l+2*l*i/m;
    stone(u,lo+.002,u+.16,lo+2*l/m-.002);
   }
  }
  // A low irregular cushion of leaves remains in the bed while individual
  // blossoms recede. It shares the retaining wall's geometry and draw call.
  const steps=ceil(len*5),bands=ceil(wid*7);
  for(let i=0;i<=steps;i++)for(let j=0;j<=bands;j++){
   const border=i===0||j===0||i===steps||j===bands;
   const u=(2*i/steps-1)*(len-.169),v=(2*j/bands-1)*(wid-.169);
   const h=border?.159:.226+.084*rnd();
   const idx=positions.length/3;
   point(u,v,h,border?.53:.85+.61*rnd(),2);
   if(i&&j)triangles.push(idx-bands-2,idx-bands-1,idx,idx-bands-2,idx,idx-1);
  }
  const geom=new T.BufferGeometry();
  geom.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geom.setAttribute('dye',new T.Float32BufferAttribute(dye,3));
  geom.setIndex(triangles);geom.computeBoundingSphere();
  const mesh=new T.Mesh(geom,material);
  mesh.name='Village limestone beds';mesh.frustumCulled=false;
  mesh.matrixAutoUpdate=false;mesh.renderOrder=8;mesh.visible=false;
  group.add(mesh);pieces.push(mesh);
 }
 return {
  show(fr,eye,reflection){
   for(const m of pieces){
    const sphere=m.geometry.boundingSphere;
    m.visible=!reflection&&sphere.center.distanceToSquared(eye)<14400&&fr.intersectsSphere(sphere);
   }
  },
  shadeAt(shade,x0,y0,co,si,flat){
   for(const {x,y,s,c,len,wid} of walls){
    if(abs(x-x0)>70||abs(y-y0)>70)continue;
    const cx=256+(x-x0)*4-.5,cy=256+(y-y0)*4-.5;
    const ext=ceil((len+wid+1.4)*4);
    const along=.207*flat*(co*s+si*c),across=.207*flat*(co*c-si*s);
    const xa=max(0,ceil(cx-ext)),xb=min(511,floor(cx+ext));
    const ya=max(0,ceil(cy-ext)),yb=min(511,floor(cy+ext));
    for(let j=ya;j<=yb;j++)for(let i=xa;i<=xb;i++){
     const u=((i-cx)*s+(j-cy)*c)*.25,v=((i-cx)*c-(j-cy)*s)*.25;
     const base=max(abs(u)-len,abs(v)-wid);
     const cast=max(abs(u+along)-len,abs(v+across)-wid);
     const occlusion=131*max(0.,1.-abs(base)*2.86);
     const penumbra=88*min(1.,max(0.,.66-cast*2.12))*min(1.,max(0.,.73+base*3.89));
     const index=j*512+i;
     shade[index]=max(shade[index],occlusion,penumbra);
    }
   }
  },
  blocked(x,y,r){
   for(const bed of walls){
    const dx=x-bed.x,dy=y-bed.y;
    if(abs(dx)>6+r||abs(dy)>6+r)continue;
    const du=max(0,abs(dx*bed.s+dy*bed.c)-bed.len);
    const dv=max(0,abs(dx*bed.c-dy*bed.s)-bed.wid);
    if(du*du+dv*dv<r*r||du+dv===0)return true;
   }
   return false;
  }
 };
}
const canopyVertex=canopyShadow+`
#ifdef BANK
 uniform highp sampler2DShadow yardSun;
 uniform highp sampler2D yardTop,shadeTex;
 uniform mat4 yardProject[4];
 uniform vec4 yardCentre,yardPlots[4],yardSpan[4],yardFoot[4],shadeGrid;
 uniform highp sampler2DShadow cityDepth,streetDepth;
 uniform mat4 cityLight,streetLight;
 uniform vec3 cascade;
 float orchardLight(vec3 p){
  if(abs(p.x)>186.||p.y<324.||p.y>769.)return 1.;
  vec4 a=vec4(p+vec3(0.,0.,.037),1.);
  vec3 near=(streetLight*a).xyz*.5+.5;
  float w=cascade.y*(1.-smoothstep(.408,.494,max(abs(near.x-.5),abs(near.y-.5))));
  float day=1.;
  if(w<.999&&cascade.x>.001){
   vec3 far=(cityLight*a).xyz*.5+.5;
   float edge=max(abs(far.x-.5),abs(far.y-.5));
   float weight=cascade.x*(1.-smoothstep(.464,.497,edge));
   if(weight>.001)day=mix(1.,texture(cityDepth,far-vec3(0.,0.,.00018)),weight);
  }
  if(w>.001)day=mix(day,texture(streetDepth,near-vec3(0.,0.,.00018)),w);
  return .452+.548*day;
 }
 float hedgeLight(vec3 p,vec3 base){
  float shade=1.;
  if(yardCentre.w>.001){
   for(int i=0;i<4;++i){
    vec4 plot=yardPlots[i];
    if(plot.w<.001)continue;
    vec3 rel=p-plot.xyz;
    vec4 foot=yardFoot[i];
    if(rel.x>foot.x&&rel.y>foot.y&&rel.x<foot.z&&rel.y<foot.w&&rel.z>-32.&&max(abs(rel.x),abs(rel.y))<31.){
     vec2 topUV=.5*(clamp(.5+rel.xy/64.,vec2(.0023),vec2(.9977))+vec2(float(i%2),float(i/2)));
     float sky=texture(yardTop,topUV).r*96.;
     float occ=1.-.62*smoothstep(.12,.86,(64.-rel.z)-sky)*plot.w*smoothstep(-32.,-27.,rel.z);
     shade=min(shade,mix(.744,1.,occ));
    }
    vec3 q=(yardProject[i]*vec4(p,1.)).xyz*.5+.5;
    vec4 span=yardSpan[i];
    float inner=min(min(q.x-span.x,span.z-q.x),min(q.y-span.y,span.w-q.y));
    if(inner<=0.||q.z<.001||q.z>=.992)continue;
    float edge=max(abs(q.x-.5),abs(q.y-.5));
    float w=plot.w*(1.-smoothstep(.424,.494,edge))*smoothstep(0.,.0125,inner)*(1.-smoothstep(.93,.992,q.z));
    if(w<.01)continue;
    vec2 uv=.5*(clamp(q.xy,vec2(.0023),vec2(.9977))+vec2(float(i%2),float(i/2)));
    shade=min(shade,mix(1.,.574+.426*texture(yardSun,vec3(uv,q.z-.00055)),w));
   }
  }
  vec2 frel=(base.xy-shadeGrid.xy)*shadeGrid.z;
  float fedge=max(abs(frel.x),abs(frel.y));
  if(fedge<.48){
   float den=texture(shadeTex,frel*vec2(1.,.5)+vec2(.5,.25)).r;
   float low=1.-smoothstep(.04,.34,p.z-base.z);
   shade*=exp2(-2.72*den*low*(1.-smoothstep(.36,.48,fedge)));
  }
  return shade;
 }
#endif
attribute vec4 pattern;
attribute vec4 anchor;
attribute vec4 scales;
#ifdef MEADOW
 attribute float presence;
 uniform vec2 viewport;
#endif
uniform vec3 sun,solar;
uniform float sceneTime,twilight;
varying vec3 dye;
varying vec3 twig;
varying vec4 mask;
varying float mist;
varying float coverage;
void main(){
 float height=scales.x,radius=scales.y,variety=scales.z;
 bool pine=variety>=1.&&variety<2.,silver=variety>=3.;
 float seed=fract(variety);
 float angle=anchor.w,s=sin(angle),c=cos(angle);
 mat2 rotate=mat2(c,s,-s,c);
 vec3 n=normal;
 vec3 q=position*vec3(radius,radius,height);
 #ifndef BANK
 // On the high western heather one old spruce carries an unusually
 // low skirt across a walkable gap. Packed roots are on a 1/16 m grid.
 // Shorten its low limbs, leaving the root flare and crown in place.
 if(pine && anchor.x==-1061. && anchor.y==2839.5625){
  float tip=smoothstep(.34,1.55,length(q.xy));
  float bottom=1.-smoothstep(1.88,4.23,q.z);
  float leaf=pattern.z>-.5?1.:smoothstep(.049,.113,position.z);
  q.xy*=1.-.36*tip*bottom*leaf;
  q.z+=.47*bottom*leaf;
 }
 #endif
 float slot=pattern.z;
 q.xy=rotate*q.xy;
 n.xy=rotate*n.xy;
 n=normalize(n);
 #ifdef BANK
  // A packed tangent (metres per metre) folds the foot of each spray to
  // the bank. Leave the stems pointing up, even on the moraine.
  if(scales.w>1.1){
   vec2 rise=(vec2(floor(scales.w/256.),mod(scales.w,256.))-128.)/96.;
   q.z+=dot(rise,q.xy)*(1.-smoothstep(.018,.917,position.z));
  }
 #else
  q=footDrape(q,position.z,slot);
 #endif
 vec3 pos=anchor.xyz+q;
 if(slot>-.5||slot< -2.5){
  float pulse=sceneTime*1.558+anchor.x*.391+anchor.y*.173;
  float gust=sin(1.22*sceneTime+pos.x*.218+pos.y*.116);
  float weight=slot< -2.5?clamp(position.z,0.,1.):pattern.y*pattern.y;
  #ifdef BANK
   float breeze=(.081*height*weight)*(sin(pulse+q.y*.4)+.52*gust);
   if(slot< -2.5)breeze=.074*height*weight*(sin(pulse)+.61*gust);
   if(variety>1.){
    float drift=sin(sceneTime*1.173+.227*anchor.x+.301*anchor.y+.712*gust);
    float wave=max(0.,drift)*(.597+.403*gust);
    float swing=(.078+.154*wave)*height*weight*weight;
    breeze+=swing*(.588+.374*drift+.122*sin(3.237*sceneTime+.814*anchor.y));
    pos.z-=swing*.213*wave;
   }
  #else
   float breeze=.054*weight*sin(pulse+q.z*.88+q.y*.59)+.011*height*gust*position.z*position.z;
  #endif
  pos.xy+=vec2(1.,.44)*breeze;
  #ifdef WAKE
   pos=grassWake(pos,anchor.xy+q.xy,height*weight);
  #endif
 }
 float slender=1.;
 #ifdef MEADOW
  // A single leaf is narrower than a pixel from about 11 m. Left alone it
  // is drawn only where it happens to cross a pixel centre, and flickers.
  // Hold its width at 1.15 px across the line of sight and let it cover
  // that much less instead. Root, tip, wind and the walker's wake keep
  // their places: only the two edges move, level, about the midrib.
  // pattern.x is the signed half width and pattern.y the bearing of the
  // width in the tuft (plus 8 on a tip, which has no width of its own).
  if(slot< -7.5&&pattern.x!=0.&&viewport.y>1.){
   bool apex=pattern.y>5.;
   float bearing=(apex?pattern.y-8.:pattern.y)+angle;
   vec2 lateral=vec2(cos(bearing),sin(bearing));
   float flank=pattern.x<0.?-1.:1.;
   float bladeHalf=abs(pattern.x)*radius;
   vec3 gaze=eyePoint()-pos;
   vec2 across=normalize(vec2(-gaze.y,gaze.x)+vec2(.00001,0.));
   float facing=dot(lateral,across);
   float depth=-(viewMatrix[0][2]*pos.x+viewMatrix[1][2]*pos.y+viewMatrix[2][2]*pos.z+viewMatrix[3][2]);
   float need=.575*2.*max(depth,.05)/(viewport.y*projectionMatrix[1][1]);
   float seen=bladeHalf*abs(facing);
   if(seen<need){
    // Edge on, a flat leaf still shows its curl and its thickness.
    slender=max(seen/need,.03);
    if(!apex)pos.xy+=across*(flank*(facing<0.?-need:need))-lateral*(flank*bladeHalf);
   }
  }
 #endif
 vec3 tint=pine?mix(vec3(.023,.054,.036),vec3(.084,.139,.066),seed):
           silver?mix(vec3(.094,.139,.037),vec3(.255,.302,.064),seed):
                  mix(vec3(.037,.084,.031),vec3(.156,.194,.037),seed);
 #ifdef BANK
  vec3 nightSky=mix(vec3(1.),vec3(.36,.40,.58),twilight);
 #else
  vec3 nightSky=mix(vec3(1.),vec3(.38,.43,.66),twilight);
 #endif
 vec3 base=vec3(.456,.508,.597)*nightSky*(.889+.39*n.z)+solar*(.034+.592*max(dot(sun,n),0.));
  if(slot<-.5){
   tint=silver?mix(vec3(.338,.323,.246),vec3(.494,.466,.376),seed):
        mix(vec3(.084,.058,.031),vec3(.181,.149,.109),seed);
   #ifndef BANK
    if(pine)tint*=vec3(.568,.542,.531);
   #endif
   base*=.52+.57*smoothstep(-.018,.237,position.z);
  }
  else{
   vec3 view=normalize(eyePoint()-pos);
   float rim=pow(max(dot(-view,sun),0.),3.);
   float back=.74+.26*max(0.,dot(view,n));
   base+=vec3(.762,.625,.21)*rim*back*groveDrift.z*(1.-twilight);
   base*=.541+.57*smoothstep(.213,.831,position.z);
   base*=.73+.31*smoothstep(.034,.72,length(position.xy));
  }
  #ifdef BANK
   if(slot< -12.5){tint=mix(vec3(.418,.402,.296),vec3(.758,.751,.531),seed);base*=mix(1.,.46,twilight);}
   else if(slot< -11.5){tint=mix(vec3(.46,.256,.061),vec3(.758,.547,.189),seed);base*=mix(1.,.46,twilight);}
   else if(slot< -10.5)tint=mix(vec3(.065,.157,.061),vec3(.346,.274,.097),seed);
   else if(slot< -9.5)tint=mix(vec3(.089,.139,.032),vec3(.228,.243,.076),seed);
   else if(slot< -8.5){tint=mix(vec3(.344,.286,.118),vec3(.555,.407,.179),seed);base*=mix(1.,.72,twilight);}
   else if(slot< -7.5)tint=mix(vec3(.056,.131,.029),vec3(.204,.246,.054),seed);
   else if(slot< -6.5){tint=mix(vec3(.626,.095,.237),vec3(.519,.203,.618),seed);base*=mix(1.,.76,twilight);}
   else if(slot< -5.5)tint=vec3(.141,.049,.018);
   else if(slot< -4.5){tint=vec3(.984,.547,.052);base*=mix(1.,.56,twilight);}
   else if(slot< -3.5){
    tint=seed<.296?vec3(.965,.882,.691):seed<.517?vec3(.986,.576,.089):
         seed<.802?vec3(.284,.231,.728):vec3(.873,.071,.046);
    base*=mix(1.13,.54,twilight);
   }else if(slot< -2.5)tint=vec3(.062,.14,.052);
   else if(slot>2.5&&slot<3.5)tint=mix(vec3(.032,.078,.028),vec3(.138,.174,.048),seed);
   else if(slot>6.5)tint=mix(vec3(.041,.083,.036),vec3(.118,.179,.046),seed);
   else if(slot>4.5&&slot<5.5)tint=mix(vec3(.147,.174,.056),vec3(.32,.248,.086),seed);
   else tint=mix(vec3(.058,.115,.026),vec3(.181,.213,.052),seed);
   if(variety>1.&&(slot>-.5||(slot< -7.5&&slot> -11.5))){
    float zone=floor(variety);
    vec3 shoot=zone<1.5?vec3(.066,.119,.029):zone<2.5?vec3(.051,.126,.062):
        zone<3.5?vec3(.128,.112,.037):zone<4.5?vec3(.027,.073,.039):
        zone<5.5?vec3(.043,.123,.092):vec3(.077,.067,.068);
    vec3 ripe=zone<1.5?vec3(.259,.236,.058):zone<2.5?vec3(.251,.279,.087):
        zone<3.5?vec3(.395,.259,.061):zone<4.5?vec3(.139,.172,.038):
        zone<5.5?vec3(.231,.269,.144):vec3(.238,.144,.137);
    float tip=smoothstep(.083,.797,position.z);
    vec3 colour=mix(shoot,ripe,seed*(.475+.569*tip));
    tint=mix(tint,colour,(slot>4.5&&slot<5.5)?.606:.794);
    base*=.811+.298*tip;
   }
   base*=mix(.182,1.,groveShadow(anchor.xyz))*hedgeLight(pos,anchor.xyz)*orchardLight(pos);
   base*=.44+1.173*smoothstep(-.05,.761,position.z);
  #endif
 dye=tint*base*pattern.w;
 twig=q+mod(anchor.xyz,vec3(31.));
 vec2 uv=(vec2(mod(slot,4.),floor(slot*.25))+pattern.xy)*.25;
 if(slot<-.5)uv=pattern.xy;
 #ifdef BANK
 mask=vec4(uv,slot,seed);
 #else
 mask=vec4(uv,slot,variety);
 #endif
 mist=haze(pos);
 #ifdef MEADOW
  coverage=presence*slender;
 #else
  coverage=scales.w;
 #endif
 gl_Position=projectWorld(pos);
}`;
const canopyFragment=`
uniform sampler2D groveMasks,groveRelief;
uniform float twilight;
#if defined(MEADOW)&&defined(BANK)
 uniform float sampleMask;
#endif
#ifndef BANK
 uniform float sampleMask,mirrorHeight;
 uniform mat4 ray;
 uniform vec2 viewport;
#endif
uniform highp sampler3D wearTex;
varying vec3 dye;
varying vec3 twig;
varying vec4 mask;
varying float mist;
varying float coverage;
void main(){
 #ifdef MEADOW
 float alpha=clamp(coverage,0.,1.);
 // Four samples resolve a fade in steps of a quarter, which travel over
 // the meadow as rings. Spread each step over the neighbouring pixels by
 // the fixed order the tree crowns use. Only the fade of a whole plant is
 // treated: full cover and the drawn edge of a leaf stay as they are.
 if(sampleMask>.5&&alpha>.004&&alpha<.996){
  float rank=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  alpha=clamp(alpha+.25*(rank-.5)*min(1.,8.*min(alpha,1.-alpha)),0.,1.);
 }
 #else
 float leafAlpha=.993;
 if(coverage<1.){
  vec3 hash=fract(floor(gl_FragCoord.xyx)*vec3(.1031,.103,.0973));
  hash+=dot(hash,hash.yzx+33.33);
  float dither=fract((hash.x+hash.y)*hash.z);
  // A negative count denotes the complementary middle mesh.
  // Both draw calls consult exactly the same pixel ordering, so even
  // a transition between two dense crowns does not double their mass.
  if(coverage<0.?dither< -coverage:dither>=coverage)discard;
 }
 #endif
 vec3 color=dye;
 if(mask.z>-.5){
   #ifdef BANK
    // Mips more than four levels down smear a row of blade tips into
    // one dark strip. Limit that footprint, especially along the edge.
    vec2 ux=dFdx(mask.xy),uy=dFdy(mask.xy);
    float span=max(dot(ux,ux),dot(uy,uy));
    float amount=min(.397,.0149*inversesqrt(max(.000000001,span)));
    float shape=textureGrad(groveMasks,mask.xy,ux*amount,uy*amount).r;
   #else
    float shape=texture2D(groveMasks,mask.xy,-1.13).r;
   #endif
  #if defined(BANK)
   float fill=abs(ux.x*uy.y-uy.x*ux.y)/max(.0000000001,dot(ux,ux)+dot(uy,uy));
   float grazing=1.-smoothstep(.013,.124,fill);
   #ifdef MEADOW
    // Soften the subpixel edges without a random, screen-locked threshold.
    alpha*=smoothstep(.006,.022,fill)*smoothstep(.049,.289,shape-.323*grazing);
    if(alpha<.01)discard;
   #else
    if(shape<.153+.337*grazing||fill<.0075)discard;
   #endif
   color*=.874+1.046*shape;
   if(mask.z>5.5&&mask.z<6.5&&shape>.853){
    color=mix(vec3(.736,.661,.421),vec3(.302,.225,.687),smoothstep(.43,.58,mask.w))*mix(vec3(1.),vec3(.23,.27,.42),twilight);
   }
  #else
   // Let near-edge-on sprays thin instead of drawing a solid dark line.
   vec2 ux=dFdx(mask.xy),uy=dFdy(mask.xy);
   float fill=abs(ux.x*uy.y-uy.x*ux.y)/max(.0000000001,dot(ux,ux)+dot(uy,uy));
   if(shape<.205+.258*(1.-smoothstep(.027,.177,fill)))discard;
   // Only actual leaves within arm's reach can open up. Reconstruct
   // radial distance with the existing eye ray, after an inexpensive depth
   // test, so turning the camera cannot thin a nearby tree at the edges.
   if(gl_FragCoord.w>1./.935 && mirrorHeight<0.){
    vec3 path=(ray*vec4(2.*gl_FragCoord.xy/viewport-1.,1.,1.)).xyz;
    float weight=smoothstep(.281,.935,length(path)/gl_FragCoord.w);
    if(weight<=.001)discard;
    if(weight<1.){
     // Use the same fixed ordering for overlapping sheets. Independent
     // thresholds on stacked leaves would still hide the view.
     float rank=fract(52.9821*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
     if(sampleMask>.5)leafAlpha*=weight+.241*(rank-.5)*min(1.,4.*min(weight,1.-weight));
     else if(weight<=rank)discard;
    }
   }
   float tufts=texture(wearTex,twig*.105).r;
   float fleck=texture(wearTex,twig*.418).r;
   float glow=.254+.96*tufts+.466*fleck;
   color*=(.541+.978*shape)*glow;
   color+=vec3(.063,.086,.019)*mix(vec3(1.),vec3(.04,.06,.15),twilight)*smoothstep(.493,.776,shape)*smoothstep(.437,.675,tufts);
  #endif
 }else{
   if(mask.z> -1.5){
    vec3 v=twig;
    float dark=texture(wearTex,v*.263).r;
    float grain=texture(wearTex,v*.953).r;
    vec2 uv=mask.z<-1.11?mask.xy:vec2(v.x+.542*v.y,v.z)*vec2(.751,.494);
    vec4 page=texture2D(groveRelief,uv);
    float sap=texture(wearTex,twig*vec3(.332,.332,.182)).r;
    float furrow=mix(page.r,page.g,mask.w>=3.?.83:.11);
    float high=page.a-.5;
    float seam=.356+1.239*furrow+.592*high;
    color*=max(.212,seam)*(.382+.78*grain+.547*dark);
    if(mask.w>=3.)color*=.32+.68*smoothstep(.116,.33,page.g+grain*.17);
    color+=smoothstep(.457,.774,sap)*vec3(.048,.071,.019)*(1.-.9*twilight)*smoothstep(.41,.58,page.b);
   }
 }
 #ifdef MEADOW
  gl_FragColor=vec4(mix(color,vec3(.853,.898,.985),mist),alpha);
 #else
  gl_FragColor=vec4(mix(color,vec3(.853,.898,.985),mist),leafAlpha);
 #endif
}`;

// A fixed allocation per plant family. Only the leading, visible instances
// are uploaded. No object creation, scene rebuild or texture churn per frame.
function stream(group,geo,material,maxCount,label,meadowOrder=0){
 // Keep the packed terrain tangent in scales.w, including for partial
 // coverage. A ninth float in the same upload avoids a second buffer.
 const stride=meadowOrder?9:8;
 const buf=new T.InstancedInterleavedBuffer(new Float32Array(maxCount*stride),stride).setUsage(T.DynamicDrawUsage);
 if(meadowOrder)geo.setAttribute('presence',new T.InterleavedBufferAttribute(buf,1,8));
 geo.setAttribute('anchor',new T.InterleavedBufferAttribute(buf,4,0));
 geo.setAttribute('scales',new T.InterleavedBufferAttribute(buf,4,4));
 const mesh=new T.Mesh(geo,material);
 mesh.name='Greenwood '+label;mesh.frustumCulled=false;
 mesh.matrixAutoUpdate=false;mesh.visible=false;mesh.renderOrder=9+meadowOrder;
 group.add(mesh);
 let offset=0;
 const array=buf.array;
 return {
  add(x,y,z,angle,h,r,color,opacity=1,presence=1){
   if(offset>=array.length)return false;
   array[offset++]=x;array[offset++]=y;array[offset++]=z;array[offset++]=angle;
   array[offset++]=h;array[offset++]=r;array[offset++]=color;array[offset++]=opacity;
   if(meadowOrder)array[offset++]=presence;
   return true;
  },
  flush(){
   geo.instanceCount=offset/stride;
   mesh.visible=offset!==0;
   if(offset){buf.clearUpdateRanges();buf.addUpdateRange(0,offset);buf.needsUpdate=true}
   offset=0;
  }
 };
}
export async function createGroves({group,U,world,air,shader,signal}){
 const buf=await read('groves.bin',signal);
 const [magic,version,n,side]=new Uint32Array(buf,0,4);
 if(magic!==0x53525446||version!==3||!n||n>150000||side<128||buf.byteLength<16+n*11+side*side*16)
  throw Error('Forest survey');
 const pixels=new Uint8Array(buf,16+n*11,side*side*16);
 const frameEnd=16+n*11+side*side*16;
 const villages=[];
 const metaSize=new DataView(buf).getUint16(frameEnd,true);
 const table=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,frameEnd+2,metaSize)));
 const ptr=frameEnd+2+metaSize;
 const start=ptr+1024*1024;
 const barkBytes=table.bark*table.bark*4;
 const last=start+barkBytes,fieldCount=table.fieldCount??0;
 if(last+fieldCount*21!==buf.byteLength)throw Error('Village clearances');
 const tail=new DataView(buf,last);
 for(let i=0;i<fieldCount;i++){
  const f=n=>tail.getFloat32(21*i+4*n,true);
  table.obstacles.push(['field',f(0),f(1),f(2),f(3),f(4),tail.getUint8(21*i+20)]);
 }
 const codes=new Uint8Array(buf,ptr,1024*1024);
 for(const [id,[x,y,sx,sy,x0,y0,w,h]] of Object.entries(table.villages)){
  const mask=(a,b)=>{
   const ix=floor(((a-x)/sx+.5)*w),iy=floor(((b-y)/sy+.5)*h);
   if(ix<0||iy<0||ix>=w||iy>=h)return 4.;
   const k=(y0+iy)*2048+x0+ix;
   return ((codes[k>>1]>>((k&1)*4))&15)*.25;
  };
  villages.push({id,x,y,rx:sx*.5+4,ry:sy*.5+4,mask});
 }
 const bark=new T.DataTexture(new Uint8Array(buf,start,barkBytes),table.bark,table.bark);
 bark.wrapS=bark.wrapT=T.RepeatWrapping;bark.name='Bark, chalk and lichen';
 bark.minFilter=T.LinearMipmapLinearFilter;bark.magFilter=T.LinearFilter;
 bark.generateMipmaps=true;bark.needsUpdate=true;
 U.groveRelief={value:bark};
 U.groveClock=U.sceneTime||{value:0};
 U.groveMasks={value:layer(pixels,side*4,true)};
 const shade=new Uint8Array(512*512),humus=new Uint8Array(512*512);
 const trails=new Uint8Array(512*512),contact=new Uint8Array(512*512);
 const patchesRGBA=new Uint8Array(4*shade.length);
 const patch=new T.DataTexture(patchesRGBA,512,512,T.RGBAFormat,T.UnsignedByteType);
 patch.name='Tree shadow and woodland floor';
 patch.magFilter=patch.minFilter=T.LinearFilter;
 patch.needsUpdate=true;
 U.groveShadeMap={value:patch};
 U.groveCentre={value:new T.Vector2(30000,30000)};
 shadeUniforms(U,T);
 const syncShadow=createShadowTracker();
 const farms=fieldwork({group,U,world,air,shader},table.plots,{random,template,stream,V,radial,groveShade:canopyWorldShadow});
 const vergeside=verges(world,table);
 const bytes=new Uint8Array(buf,16,n*11);
 const roots=new Float32Array(n*8);
 const squares=new Map();
 const cell=48,key=(x,y)=>x*512+y;
 function delta(i){
  return bytes[i]|bytes[i+n]<<8|bytes[i+n*2]<<16|bytes[i+n*3]<<24;
 }
 let px=0,py=0,count=0,square;
 for(let j=0;j<n;++j){
  px+=delta(j);py+=delta(j+4*n);
  const x=px/32,y=py/32;
  const h=bytes[j+n*8]/11,r=bytes[j+n*9]/14,type=bytes[j+n*10];
  // Sight line to the east road sign. The survey's young oak occupies
  // the exact stopping place in front of its carving. Keep its neighbours.
  if(type===0&&px===20688&&py===26241)continue;
  const old=type===2;
  if(!old&&world.water(x,y))continue;
  if(old&&world.road(x,y)<4.62)continue;
  const z=world.height(x,y);
  if(!Number.isFinite(z))continue;
  const col=floor(x/cell),row=floor(y/cell),k=key(col,row);
  if(!square||square.key!==k){
   square={key:k,x:cell*(col+.5),y:cell*(row+.5),a:count,b:count,lo:z,hi:z+h};
   squares.set(k,square);
  }
  const i=count;
  const dye=indexNoise(px*235+py*41)*.99997+.00001;
  roots[i]=x;roots[i+1]=y;roots[i+2]=z;
  roots[i+3]=indexNoise(px*3489^py*1347)*tau;
  roots[i+4]=h;roots[i+5]=r;roots[i+6]=type+dye;
  roots[i+7]=type>=4?.937*r:old?min(.344,.061*r):min(.627,r*(type===1?.091:.071));
  count+=8;square.b=count;
  square.lo=min(square.lo,z);square.hi=max(square.hi,z+h);
 }
 const phone=!!globalThis.matchMedia?.('(pointer:coarse)').matches;
 const bins=Array.from(squares.values());
 U.groveRange={value:woodlandFootprint(roots,count,phone)};
 U.groveDrift={value:new T.Vector3(0,0,1)};
 U.groveCast={value:new T.Vector2()};
 U.groveUV={value:new T.Vector4(.5/radius,.5/radius,.5,.5-latitude*.5/radius)};
 const footing=createForestFooting({roots,count,world,group,U,air,shader,canopyShadow});
 const canopy=shader(U,air+footingVertex+canopyVertex,canopyFragment);
 canopy.alphaToCoverage=true;
 const floorMat=shader(U,air+canopyShadow+mineralVertex,mineralFragment,phone?{POCKET:1}:{});
 floorMat.alphaToCoverage=true;floorMat.forceSinglePass=true;
 const species=[0,1,3],labels=['Oak','Spruce','Birch'];
 const source=species.flatMap(sp=>[tree(sp,0),tree(sp,1)]);
 U.branchLight={value:crownSheet(source,pixels,side,phone)};
 const bill=shader(U,air+slopeVertex,slopeFragment);
 bill.alphaToCoverage=true;
 const standards=source.map((g,i)=>footing.attach(stream(group,g,canopy,140,labels[i>>1]+' '+(i%2)),g,140));
 const screen=species.flatMap((sp,i)=>[0,1].map(v=>{
  const g=tree(sp,v,true);
  return footing.attach(stream(group,g,canopy,342,labels[i]+' middle distance '+v),g,342);
 }));
 const herbs=shader(U,air+canopyVertex,canopyFragment,{BANK:1,MEADOW:1});
 // A multisample target resolves coverage and depth together. On a
 // compact target blend against the opaque scene once, still writing
 // depth so the far side of a slope cannot paint over the near side.
 herbs.transparent=true;herbs.forceSinglePass=true;herbs.alphaToCoverage=true;
 const tall=shader(U,air+wakeVertex+canopyVertex,canopyFragment,{BANK:1,MEADOW:1,WAKE:1});
 tall.transparent=true;tall.forceSinglePass=true;tall.alphaToCoverage=true;
 const parted=new Set([0,1,2,'orchard ears','meadow grass','oats','sedges','short 4','short 5','cleft grass']);
 // Order the broad backing, crossed clumps and then the detailed blades.
 // Capacities cover an oblique 74° field of view across the densest sites.
 const margin=(geo,size,name,layer=.29)=>stream(group,geo,name===4?floorMat:parted.has(name)?tall:herbs,size,'Margin '+name,layer);
 const bankStones=createBankStones({group,U,world,air,shader,canopyShadow,geometry:fringe(4),phone});
 const fringeTypes=[5680,3080,3140,1180,1650,1120,512,1150,756].map((size,i)=>i===4?bankStones.margin:margin(fringe(i),size,i));
 fringeTypes.push(margin(wildflower(true),2160,'distant flowers'));
 // Ears: a fifth more than the fullest oblique view of the old orchard.
 fringeTypes.push(margin(bladeEdges(ryegrass()),1440,'orchard ears'));
 fringeTypes.push(margin(bladeEdges(sward()),2420,'meadow grass'));
 for(const silver of [false,true]){
  const geo=bladeEdges(panicles({template,radial,random,add},silver));
  fringeTypes.push(margin(geo,1672,silver?'sedges':'oats'));
 }
 for(const [kind,distant] of [[4,false],[5,false],[4,true],[5,true],[6,true]]){
  const geo=ribbon({template,radial,random},kind,distant);
  const size=distant?(kind===6?1840:3800):kind===4?5520:2940;
  fringeTypes.push(margin(geo,size,(distant?'far ':'short ')+kind,distant?.13:.21));
 }
 fringeTypes.push(margin(bladeEdges(shortGrass({template,radial,random,add})),1630,'cleft grass'));
 const rooted=shader(U,air+tuftVertex,tuftShadow);
 rooted.transparent=true;rooted.depthWrite=false;rooted.blending=T.MultiplyBlending;
 rooted.polygonOffset=true;rooted.polygonOffsetFactor=-1.;rooted.polygonOffsetUnits=-1.;
 const veil=template();
 veil.card(V(.411,-.877,0),V(0,1.754,0),V(2.62,0,0),0,1,V(0,0,1));
 const canopyLow=stream(group,veil.finish(),rooted,3296,'Herb contact shade');
 const outcrops=bankStones.outcrop;
 const ledges=stoneLedges({group,roots,world,material:floorMat,stream,template,random,radial,V});
 const skyline=stream(group,distant(),bill,count/8,'Distant slopes');
 const sphere=new T.Sphere();
 const groupCentre=U.groveCentre.value;
 let lastKey=NaN,bakedX=NaN,bakedY=NaN;
 function lightAt(eye){
  const sun=U.sun.value;
  const plane=hypot(sun.x,sun.y),scale=1./max(.26,abs(sun.z));
  const ax=plane>.0001?sun.x*scale:.0001,ay=plane>.0001?sun.y*scale:0.;
  // At the handover the sun and moon are both below the horizon.
  // Let the cast shadow die out before its direction reverses.
  const light=U.solar?.value;
  const power=light?min(1.,5.4*max(light.x,light.y,light.z)):1.;
  const day=power*(1.-.667*(U.twilight?.value||0.));
  // Reproject by a fraction of one texel between updates of the shadow
  // atlas. All scrolling strips must use the SAME baked light direction.
  // A scrub of the time slider invalidates the entire projected patch.
  if(!Number.isFinite(bakedX)||(bakedX-ax)**2+(bakedY-ay)**2>.018**2){
   bakedX=ax;bakedY=ay;lastKey=NaN;
  }
  U.groveDrift.value.set((ax-bakedX)*.041,(ay-bakedY)*.041,day);
  // The window of the atlas follows eye + flight lead and altitude. Only texels move in steps.
  const {x0,y0,searchSpan}=syncShadow(U,eye,world.height(eye.x,eye.y),ax,ay,U.groveClock.value);
  const code=x0*2048+y0;

  if(code===lastKey)return;
  const dx=(x0-groupCentre.x)*4,dy=(y0-groupCentre.y)*4;
  const reuse=Number.isFinite(lastKey)&&abs(dx)<=128&&abs(dy)<=128;
  const left=max(0,-dx),right=min(512,512-dx),bottom=max(0,-dy),top=min(512,512-dy);
  // Walking exposes one or two narrow strips at a time. Move the overlap
  // in place, then project only onto the newly exposed part of the map.
  function slide(map){
   if(!reuse){map.fill(0);return}
   const offset=dy*512+dx;
   if(offset>0)map.copyWithin(0,offset);
   else if(offset<0)map.copyWithin(-offset,0);
   if(bottom>0)map.fill(0,0,bottom*512);
   if(top<512)map.fill(0,top*512);
   if(dx)for(let j=bottom;j<top;j++){
    const k=j*512;
    if(dx>0)map.fill(0,k+right,k+512);
    else map.fill(0,k,k+left);
   }
  }
  slide(shade);slide(humus);trails.fill(0);contact.fill(0);
  lastKey=code;groupCentre.set(x0,y0);
  const flat=hypot(bakedX,bakedY),co=bakedX/flat,si=bakedY/flat;
  // Project occlusion lobes in world units. This dynamic patch only scrolls
  // by integral texels, including in the reflection. Shade remains attached
  // to a root as the camera turns or moves.
  function ellipse(sx,sy,a,b,strength,dapple,out=shade){
   const cx=256+4*sx-.5,cy=256+4*sy-.5;
   const xrad=4*(abs(co)*a+abs(si)*b),yrad=4*(abs(si)*a+abs(co)*b);
   const xx=max(0,ceil(cx-xrad)),yy=max(0,ceil(cy-yrad));
   const x1=min(511,floor(cx+xrad)),y1=min(511,floor(cy+yrad));
   if(xx>x1||yy>y1||reuse&&xx>=left&&x1<right&&yy>=bottom&&y1<top)return;
   const du=co/(4*a),dv=-si/(4*b);
   for(let j=yy;j<=y1;++j){
    let lo=xx,hi=x1;
    if(reuse&&j>=bottom&&j<top){
     if(!dx)continue;
     if(dx>0)lo=max(lo,right);
     else hi=min(hi,left-1);
     if(lo>hi)continue;
    }
    let u=(co*(lo-cx)+si*(j-cy))/(4*a),v=(-si*(lo-cx)+co*(j-cy))/(4*b);
    let ptr=j*512+lo;
    for(let x=lo;x<=hi;x++,ptr++,u+=du,v+=dv){
     const f=1.-u*u-v*v;
     if(f<=0)continue;
     const power=strength*min(1.,f*(dapple?2.02:2.9));
     if(power>out[ptr])out[ptr]=power;
    }
   }
  }
  for(let i=floor((x0-searchSpan)/cell);i<=floor((x0+searchSpan)/cell);i++){
   for(let j=floor((y0-searchSpan)/cell);j<=floor((y0+searchSpan)/cell);j++){
    const block=squares.get(key(i,j));if(!block)continue;
    for(let t=block.a;t<block.b;t+=8){
     const sx=roots[t]-x0,sy=roots[t+1]-y0,h=roots[t+4],r=roots[t+5];
     const tint=roots[t+6],angle=roots[t+3];
     if(tint>=4){
      const shift=h*.39*flat;
      if(abs(sx)>70+r+shift||abs(sy)>70+r+shift)continue;
      ellipse(sx-co*shift,sy-si*shift,r*.93+shift,r*.91,128,false);
      ellipse(sx,sy,r*1.273,r*1.28,213,false,humus);
      continue;
     }
     const pine=tint>=1&&tint<2;
     const a=h*(pine?.502:.605)*flat;
     // The side lobes extend past a canopy radius at high noon.
     // Include their tips even when only the final texel of a strip is visible.
     const extent=64+1.72*r+.62*h*flat;
     if(abs(sx-co*a)>extent||abs(sy-si*a)>extent)continue;
     const clip=max(.167,roots[t+7]);
     ellipse(sx,sy,clip*3.46,clip*3.09,195,false);
     ellipse(sx-co*a*.315,sy-si*a*.315,a*.392,clip,136,false);
     ellipse(sx,sy,.68+r*.737,.694+r*.696,219,false,humus);
     ellipse(sx-co*a*.29,sy-si*a*.29,r*.894,r*1.361,53,false);
     // Project the gaps between the individual crowns, not just a broad
     // ellipse. The pattern stays pinned to the root when the eye moves.
     const length=r*.591+h*flat*(pine?.273:.148);
     for(let j=0;j<4;j++){
      const theta=angle+j*2.399;
      const depth=a+length*.644*sin(theta);
      const side=.509*r*cos(theta);
      ellipse(sx-co*depth+si*side,sy-si*depth-co*side,length*(pine?1.14:.873),r*(pine?.67:.73),
              (pine?194:181)-j*4,true);
     }
    }
   }
  }
  beds.shadeAt(shade,x0,y0,co,si,flat);
  farms.shadeAt(ellipse,x0,y0,co,si,flat);
  vergeside.shadeAt(trails,contact,x0,y0);
  world.worksoil?.shade(trails,contact,x0,y0);
  for(let i=0;i<shade.length;i++){
   patchesRGBA[4*i]=shade[i];patchesRGBA[4*i+1]=humus[i];
   patchesRGBA[4*i+2]=trails[i];patchesRGBA[4*i+3]=contact[i];
  }
  U.groveShadeMap.value.needsUpdate=true;
 }
 function blocked(x,y,r=.29){
  if(y>877&&beds.blocked(x,y,r)||farms.blocked(x,y,r))return true;
  return footing.blocked(x,y,r,squares,cell,key);
 }
 function drawStand(fr,eye,quality,reflected){
  const reduced=reflected||quality===0;
  // Keep the silhouette on the far rim when looking across the island.
  // An aerial pass must not page in the detailed trees under the camera.
  const reach=reflected?1060:phone?2260:quality<2?2890:3740;
  const scale=reflected?.4:reduced?.67:phone?.804:1.;
  for(const block of bins){
   const dx=block.x-eye.x,dy=block.y-eye.y;
   if(dx*dx+dy*dy>(reach+48)**2)continue;
   sphere.center.set(block.x,block.y,(block.lo+block.hi)*.5);
   sphere.radius=48.+.34*(block.hi-block.lo);
   if(!fr.intersectsSphere(sphere))continue;
   for(let t=block.a;t<block.b;t+=8){
    const tint=roots[t+6];
    if(tint>=2&&tint<3)continue;
    const x=roots[t],y=roots[t+1],z=roots[t+2],angle=roots[t+3],h=roots[t+4],r=roots[t+5];
    const u=x-eye.x,v=y-eye.y,w=z+.48*h-eye.z,dist=sqrt(u*u+v*v+.45*w*w);
    if(dist>reach)continue;
    sphere.center.set(x,y,z+h*.5);sphere.radius=.52*h+1.04*r;
    if(!fr.intersectsSphere(sphere))continue;
    if(tint>=5){
     const end=scale*(103.+47.*r);
     if(dist<end)ledges.add(t,dist,min(1.,(end-dist)/29));
     continue;
    }
    if(tint>=4){
     const end=scale*(74.+128.*h);
     if(dist<end)outcrops.add(x,y,z,angle,h,r,tint-4,min(1.,(end-dist)/14));
     continue;
    }
    const species=tint>=3?2:tint>=1?1:0;
    const transition=scale*(47+h*4.27+2.5*r);
    let fade=min(1,max(0,(transition-dist)/max(19,scale*26)));
    if(fade>0){
     const near=scale*(18.+h*1.58+1.27*r),half=min(12.5,max(7,near*.337));
     const which=2*species+(angle>=Math.PI?1:0);
     // Dither a shared interval in metres, with no change of size or
     // origin. Reflection views use the smaller model throughout.
     const high=reflected?0:max(0,min(1,.5+.5*(near-dist)/half));
     const populated=high>0&&standards[which].add(x,y,z,angle,h,r,tint,high,t);
     if(high<1||!populated){
      const fraction=populated?-high:min(1,fade*1.18);
      if(!screen[which].add(x,y,z,angle,h,r,tint,fraction,t)&&!populated)fade=0;
     }
     footing.brace(t,dist,scale,reflected);
    }
    if(fade<1.)skyline.add(x,y,z,angle,h,r,tint,min(1.,(1.-fade)*1.18,(reach-dist)/(phone?370.:440.)));
   }
  }
  for(const s of standards)s.flush();
  for(const s of screen)s.flush();
  footing.flushBraces();
  ledges.flush();
  outcrops.flush();skyline.flush();
 }
 // Deterministic undergrowth, streamed around the eye in 8 m cells. Exclude
 // walls and village streets, then blend two surveys along the old orchard.
 const patches=new Map();
 const choice={};
 function clearance(x,y){
  const d=world.road(x,y,choice);
  if(d>4.81)return d;
  // The three seaward walks share the first few paces of the south path.
  const path=choice.name==='rimSouth'?outerPaths.rimSunrise:outerPaths[choice.name];
  if(!path)return d;
  const [a,b]=path[0];
  if(choice.name==='rimSouth'){
   // The shared kiln path is narrower than the eastern carriage road.
   // Taper the verge beyond the first turn, without moving the junction.
   const t=min(1,max(0,(hypot(x-a,y-b)-3.97)*.225));
   return d+1.193*t*t*(3.-2.*t);
  }
  return (x-a)**2+(y-b)**2<441?d:d+1.193;
 }
 let px0=-1000,py0=-1000;
 // Raised limestone at the clock, herbs beside the sawmill and mixed
 // perennials along the trade road. Each row is clipped to the surveyed
 // clear ground so it never pushes through a gate or covers a side street.
 const plantings=[
  [-2374.43,2607.19,-.053,4.61,.83,.044],[-2387.14,2608.23,.07,2.575,.74,.417],
  [-2373.52,2615.51,.32,1.383,.65,.715],[-2388.31,2623.59,.398,2.76,.94,.142],
  [2304.79,2233.63,.214,2.184,.837,.648],[2306.44,2243.92,.22,1.718,.91,.215],
  [2315.83,2233.06,-.236,1.117,1.12,.864],[2317.83,2245.42,.31,2.15,.73,.175],
  [161.30,8112.88,-.195,3.64,.712,.915],[169.87,8117.11,-.173,4.029,.673,.648]
 ].map(([x,y,...p],i)=>{
  const [dx,dy]=shifts[i<4?'horunka':i<8?'medai':'town'];
  return [x+dx,y+dy,...p];
 });
 const beds=sills(group,U,world,air,shader,plantings);
 function noGrass(id,x,y){
  if(id==='pier')return false;
  const centre=centres[id];
  if(!centre)return false;
  const dx=x-centre[0],dy=y-centre[1];
  switch(id){
   case 'horunka':case 'medai':return dx*dx+dy*dy<39**2;
   case 'town':return dx*dx+(dy*.868)**2<52**2;
   case 'tower':return dx*dx+dy*dy<169**2;
   case 'pass':{
    const v=.321*dx+.947*dy,u=.947*dx-.321*dy;
    return v>-11.25&&v<58.25&&abs(u-.002*v*v)<11.75;
   }
   case 'join':return dx*dx+dy*dy<27**2;
  }
  return false;
 }
 // The old orchard has an authored land mesh. Sample its bank triangles
 // and the same centre ribbon as the walker, then join the polar terrain.
 function oldMeadow(x,y,z){
  if(abs(x)>=105||y>768.||y<335.42)return z;
  const smooth=t=>{t=min(1,max(0,t));return t*t*(3-2*t)};
  const terrain=z-.15*(1-smooth((abs(x)-85)/20))*(1-smooth((y-751)/17));
  if(abs(x)>=96)return terrain;
  const bank=fieldBanks(x,y);
  return max(terrain,bank??z+(orchardRibbon(x,y)-z)*(1-smooth((y-751)/12)));
 }
 // The trunk outlines include the trees in the original authored orchard.
 // Anchor a small lee-side patch of wild plants to each surveyed root.
 const rootBeds=orchardTrees.map((hull,i)=>{
  let x=0,y=0,width=0;
  for(const p of hull){x+=p[0];y+=p[1]}
  x/=hull.length;y/=hull.length;
  for(const p of hull)width=max(width,hypot(p[0]-x,p[1]-y));
  return {x,y,width,seed:1559+3251*i};
 });
 // Share the same continuous humidity and exposure with the plants beyond
 // arm's reach. Only measured streets, houses and beds use the formal verge.
 const community={};
 // The buttresses and the mouths of the spouts at the foot of the old
 // town follow the round wall. The only straight portion is the wicket.
 // A negative pad rejects a whole tile only if all its corners lie inside.
 function insideCurtain(x,y,pad=0){
  if(y>=337+min(0,pad))return false;
  const dy=max(0.,y+154.);
  return abs(x)<8.65+pad||y< -159.+pad||x*x+dy*dy<(471.92+pad)**2;
 }
 function originalBank(x,y){
  return abs(x)<182.&&y>=337.&&y<755.;
 }
 // Sparse heads of bulrush between the longer rushes of the waterline.
 // Thin *after* surveying the other plants so the banks keep their clover.
 function skipRush(x,y){
  return indexNoise(Math.imul(floor(64*x),125101)^Math.imul(floor(64*y),64213))>.281;
 }
 // Dooryard planting ends at actual parcel edges. Between the last homes
 // and the meadow, both scales read the same weathered line in world metres.
 function cutback(local,x,y){
  const [cx,cy]=centres[local.id],u=x-cx,v=y-cy;
  const dist=hypot(u,v);
  const rim=min(local.rx+24.-abs(x-local.x),local.ry+24.-abs(y-local.y));
  if(dist>158.||rim<0.)return 1.;
  const crop=.68*sin(.081*u-.132*v+.54*cos(.237*u))+
    .37*sin(.178*u+.091*v-.58*cos(.33*v))+.26*cos(.217*u+.386*v);
  const work=min(1,max(0,.49+.51*crop));
  const keep=.367+.312*work*work;
  const lift=min(1,max(0,(dist-117.+4.51*crop)/35.,1.-rim/18.));
  return keep+(1.-keep)*lift*lift*(3.-2.*lift);
 }
 // Grass beneath the hay crop stays green near the houses. Break up the edge
 // of the cut with cooler clover in sheltered pockets.
 function yardGrass(yard,x,y,v,q){
  const t=cutback(yard,x,y);
  if(q.zone===3&&t<.98){
   const a=sin(.076*x+.181*y+.649*q.sway)+.713*cos(.157*x-.073*y);
   if(a+.338<(1.-t)*1.18-.578*v){
    q.zone=2;
    q.hue=.124;
    q.flowers=min(1.,.143+.901*q.flowers);
   }
  }
  return t;
 }
 function commons(local,x,y){
  const [cx,cy]=centres[local.id],town=local.id==='town';
  const u=x-cx,v=(y-cy)*(town?.905:1.);
  const dist=hypot(u,v);
  const verge=town?73:59;
  if(dist>verge+41)return 1.;
  if(dist<verge-6)return 0.;
  const access=local.mask(x,y);
  if(access<2.)return 0.;
  const rag=.58*sin(.123*u-.054*v)+.36*sin(.085*u+.174*v)+.27*cos(.422*v-.27*u);
  const a=min(1.,max(0.,(dist-verge+5.37*rag)/23.))*min(1.,(access-2.)*.57143);
  return a*a*(3.-2.*a);
 }
 function homeVillage(local){
  return local&&(local.id==='horunka'||local.id==='town'||local.id==='medai');
 }
 function growth(tx,ty,result,nearby,plots,old=false,yard=null){
  const rnd=random(681242+Math.imul(tx,295183)+Math.imul(ty,3281));
  const col=tx+4,row=ty+4;
  const fringe=(col+1050)**2+((row-1590)*.674)**2<392**2;
  const signed=clearance(col,row);
  const count=old?186:fringe?152:signed<16.?207:190;
  let z0=Infinity,z1=-Infinity;
  for(let j=0;j<count;++j){
   const x=tx+8*rnd(),y=ty+8*rnd(),accept=rnd(),v=rnd(),hue=rnd(),size=rnd(),seed=rnd();
   if(old!==originalBank(x,y)||insideCurtain(x,y,.142))continue;
   const margin=radius*radius-x*x-(y-latitude)*(y-latitude);
   if(margin<2*radius*8.25)continue;
   const trim=margin<2*radius*10.7;
   const edge=yard?commons(yard,x,y):1.;
   if(yard&&(edge<.027||seed>edge||yard.mask(x,y)<3.25||noGrass(yard.id,x,y)))continue;
   const terrain=world.height(x,y),water=world.level(x,y);
   const lift=terrain-water;
   if(lift<-.14||!Number.isFinite(terrain))continue;
   const q=community;
   meadow(x,y,terrain,lift,fringe,q);
   const length=yard?yardGrass(yard,x,y,hue,q):1.;
   const {zone,wet,lush,fine,flowers,sway,dye}=q;
   if(accept>q.density*(old?.947:zone===6?.831:wet?.823:1.))continue;
   const lane=signed>12?20:clearance(x,y);
   if(lane<2.982)continue;
   const room=nearby?vergeside.clearance(nearby,x,y):20.;
   if(room<.217)continue;
   if(plots&&farms.contains(plots,x,y,.549))continue;
   const open=room>1.74&&lane>4.48&&!old;
   const light=min(.991,max(.019,dye+.319*(hue-.5)));
   const colour=light+zone;
   const scale=(.609+.739*size)*q.height*(.49+.51*edge)*length*(old?.771:1.)*(lane<3.61?.633:1.);
   let type;
   if(trim)type=0;
   else if(lift<.011){
    if(!open||lift<-.14||v>.19)continue;
    type=6;
   }else if(wet){
    type=open&&v<.145*lush?6:v<.188&&open?4:v<.248&&open&&flowers>.57?8:
      v<.392?1:v<.471?2:0;
   }else if(zone===4){
    type=v<.116*lush&&open?7:v<.156&&open?3:v<.18&&open&&flowers>.48?8:
      v<.19&&open?4:v<.281+.19*flowers?2:v<.382?1:0;
   }else if(zone===6){
    type=v<.074&&open?4:v<.097&&open?3:v<.135&&open&&flowers>.33?8:
      v<.28+.277*flowers?2:v<.513?1:0;
   }else{
    const meadow=zone===2,straw=zone===3;
    type=v<.006&&open?4:v<.012&&open&&fine>.573?3:
      v<.038&&open&&flowers>.786&&!straw?8:
      v<.102+(straw?.14:meadow?.56:.429)*flowers?2:
      v<(straw?.37+.398*light:.174+.227*light)&&fine>.242?1:0;
   }
   let h=scale*[.348,.701,.52,.877,.139,.41,1.264,.65,.839][type];
   if(trim)h=min(.15,h*.53);
   if(type===4&&wet)h*=1.87;
   const r=type===4?h*(1.4+1.01*hue):type===6?.24+h*.265:type===8?.39*h:
     type===0&&!trim?.241+.276*seed+h*.71:
     type===3?.167+h*.731:.191+h*(.931+.317*seed);
   const spread=type<2&&!trim?1.396*r:r;
   if(room<spread+.073||lane-spread*1.103<2.804)continue;
   if(insideCurtain(x,y,spread+.08))continue;
   if(old&&abs(x)<98&&!gardenFree(x,y,min(.592,.057+r*.535),true))continue;
   const z=(old?oldMeadow(x,y,terrain):terrain)-.008;
   if(!Number.isFinite(z))continue;
   const a=seed*tau+sway;
   if(type===6&&skipRush(x,y))continue;
   const canopy=type<2&&!trim?14+type:type;
   result.push(x,y,z,a,h,r,type===4?light:colour,canopy);
   if(type===2&&hue<(.122+.619*flowers)*(old?.671:1.)){
    result.push(x,y,z,a,h*(1.061+.158*size),r*.533,q.hue+.063*size,5);
   }else if((type===0||type===1)&&!trim&&fine>.244){
    // Brushed seed heads gather on the windward side of the grass.
    const silver=zone===5||zone===6||zone===2&&light<.614;
    const share=zone===5?.433:zone===3?.537:zone===2?.268:zone===4?.067:.134;
    if(hue<share*lush*length&&lane>3.7&&room>1.08){
     const hh=scale*(silver?.914:.769)*(.737+.39*light);
     result.push(x,y,z,a,hh,min(r,.628),colour,silver?13:12);
     z1=max(z1,z+1.26*hh);
    }
   }
   z0=min(z0,z-.02);z1=max(z1,z+h);
  }
  return [z0,z1];
 }
 // Grazed land at the sheepfold, trampled margins at the farmyard gates.
 // Heights taper back to full size beyond the workshop and trail edges.
 const cropped=new Set(['fold','field_fold','herds','woolRun','field_dry',
                        'field_relay','field_tie','field_pennant']);
 const paddocks=(table.reserves||[]).map(([x,y,r,id])=>({x,y,r,grazed:cropped.has(id)}));
 function pastureAt(x,y,pad){
  return paddocks.find(q=>abs(x-q.x)<q.r+pad&&abs(y-q.y)<q.r+pad);
 }
 // The stable has open sides. Its trampled floor retains short grass
 // between the posts, but none of the flower spikes outside the roof.
 function beneathStable(x,y,pad=0){
  if(abs(x+134.)<9.+pad&&abs(y-2502.55)<4.75+pad)return true;
  // Postern covered 3-bay relay stable at (-725.051, 831.998), yaw 0.741 rad.
  const dx=x+725.051,dy=y-831.998;
  if(abs(dx)>9.+pad||abs(dy)>9.+pad)return false;
  const u=dx*.7378-dy*.675,v=dx*.675+dy*.7378;
  return abs(u)<5.4+pad&&abs(v)<3.22+pad;
 }
 // Karst has its own 16 m spatial index. Ask it once per newly visited
 // tile for the circumscribed disc. Only overlapping tiles need root
 // checks. The extra millimetre absorbs rounding in instance buffers.
 let stoneFoot=null;
 function mow(rows,cx,cy,understory){
  const path=world.verge&&world.verge(cx,cy)<10.;
  const place=pastureAt(cx,cy,11.);
  const steps=insetStones(cx,cy)<7.;
  const lane=understory&&clearance(cx,cy)<10.;
  const near=understory&&vergeside.near(floor(cx/8),floor(cy/8));
  const rock=stoneFoot&&stoneFoot(cx,cy,7.);
  const stable=beneathStable(cx,cy,4.001);
  const trim=path||place||lane||near||steps||rock||stable;
  if(!trim&&!world.worksoil)return null;
  let n=0;
  const limits=trim&&understory?new Float32Array(rows.length>>3):null;
  for(let t=0;t<rows.length;t+=8){
   const x=rows[t],y=rows[t+1],seed=rows[t+6]-floor(rows[t+6]);
   if(world.worksoil?.worn(x,y))continue;
   if(!trim){
    if(n!==t)for(let k=0;k<8;k++)rows[n+k]=rows[t+k];
    n+=8;
    continue;
   }
   if(rock&&stoneFoot(x,y,.281))continue;
   // A tassel or a wide blade can cross an exposed face even when its
   // root is clear. Keep a cropped margin around the actual outline.
   const cropped=stable&&beneathStable(x,y)||rock&&stoneFoot(x,y,min(1.31,.317+1.231*rows[t+5]));
   const edge=path?world.verge(x,y)-.813:100.;
   if(edge<.096)continue;
   const stone=steps?insetStones(x,y):Infinity;
   if(stone<=0.)continue;
   const gap=min(edge,stone,cropped?.247:100.,lane?clearance(x,y)-2.81:100.,near?vergeside.clearance(near,x,y):100.);
   let h=cropped?.077+.041*seed:.066+.284*edge;
   if(place){
    const d=hypot(x-place.x,y-place.y),noise=sin(.29*x+.482*y)+.62*cos(.704*x-.417*y);
    const inset=place.grazed?.93:.367;
    const length=max(0.,d-place.r*inset+.84*noise);
    const mow=(place.grazed?.075:.133)+.091*seed+.128*length;
    h=min(h,mow);
   }
   const type=rows[t+7];
   if(cropped||rows[t+4]>h||edge<1.31*rows[t+5]+.072){
    if(type>2&&type!==14&&type!==15)continue;
    rows[t+4]=min(h,rows[t+4],.243);
    rows[t+5]=min(cropped?.161:.239+1.07*rows[t+4],edge*.675,rows[t+5]);
    rows[t+7]=understory?14:0;
   }
   if(limits)limits[n>>3]=max(0.,gap-.078);
   if(n!==t)for(let k=0;k<8;k++)rows[n+k]=rows[t+k];
   n+=8;
  }
  rows.length=n;
  return limits;
 }
 // Broad grass and the dark imprint beneath it use a common plane. Unlike
 // per-frame depth reprojection this stays attached when the camera moves.
 function inclineCode(dx,dy){
  return floor(128.5+min(121,max(-121,dx*96)))*256+floor(128.5+min(121,max(-121,dy*96)));
 }
 function slopeCell(tx,ty,lo,hi,result,old,yard=null){
  const x=tx+4,y=ty+4;
  const height=old?(a,b)=>oldMeadow(a,b,world.height(a,b)):world.height;
  const dx=(height(x+2,y)-height(x-2,y))*.25;
  const dy=(height(x,y+2)-height(x,y-2))*.25;
  const pack=inclineCode(dx,dy);
  let limits=mow(result,x,y,true);
  if(!result.length)return null;
  if(yard){
   limits??=new Float32Array(result.length>>3).fill(2.);
   for(let j=0;j<result.length;j+=8){
    const gap=yard.mask(result[j],result[j+1]);
    limits[j>>3]=min(limits[j>>3],max(0.,gap-.39));
   }
  }
  return {x,y,z:(lo+hi)*.5,r:7.25+(hi-lo)*.5,dx,dy,pack,old,limits,rows:new Float32Array(result)};
 }
 function orchardCover(tx,ty,result){
  const nearby=vergeside.near(tx/8,ty/8);
  let z0=Infinity,z1=-Infinity;
  for(const root of rootBeds){
   if(abs(root.x-tx-4)>8||abs(root.y-ty-4)>8)continue;
   const grow=random(root.seed),n=18+floor(12*grow());
   const wind=grow()*tau;
   for(let i=0;i<n;i++){
    const a=wind+2.399*i;
    const r=.073+.37*root.width+(.614+grow()*.749)*i/n;
    const x=root.x+cos(a)*r+.172*sin(wind),y=root.y+sin(a)*r+.146*cos(wind);
    const h=(.18+.193*grow())*(1.04-.309*i/n),w=h*(1.03+grow()*.462);
    const hue=grow(),tilt=grow()*tau;
    if(x<tx||x>=tx+8||y<ty||y>=ty+8||y<337||y>=755)continue;
    if(world.road(x,y)<2.996+w||nearby&&vergeside.clearance(nearby,x,y)<w+.085)continue;
    const z=oldMeadow(x,y,world.height(x,y));
    if(z<world.level(x,y)+.09)continue;
    const type=i%11===3?7:i%13===2?8:i%4===1?2:0;
    result.push(x,y,z-.016,tilt,h*(type===8?1.466:1.),w,hue,type);
    if(type===2&&hue<.649)result.push(x,y,z-.012,tilt,h,w*.67,wind<2.14?.39:.06,5);
    z0=min(z0,z-.02);z1=max(z1,z+h*1.5);
   }
  }
  const [low,high]=growth(tx,ty,result,nearby,null,true);
  return [min(z0,low),max(z1,high)];
 }
 function grassCell(i,j){
  const tx=i*8,ty=j*8;
  const result=[];
  if(insideCurtain(tx+4,ty+4,-5.66))return null;
  const orchard=ty<755&&ty+8>=337&&tx<182&&tx>-190;
  const [lo,hi]=orchard?orchardCover(tx,ty,result):[Infinity,-Infinity];
  if(orchard&&ty>=337&&ty<=747&&tx>=-182&&tx<=174){
   if(!result.length)return null;
   return slopeCell(tx,ty,lo,hi,result,true);
  }
  if(tx**2+(ty-latitude)**2>(radius+13.)**2)return null;
  const local=villages.find(q=>max(abs(q.x-tx-4)-q.rx,abs(q.y-ty-4)-q.ry)<(homeVillage(q)?24:0));
  const lawn=homeVillage(local);
  const apron=local?.id==='town'&&i===9&&(j===344||j===345);
  const special=local&&(local.id==='pass'||local.id==='tower'||local.id==='ruin');
  const plots=farms.near(tx+4,ty+4);
  const nearby=vergeside.near(i,j);
  const work=table.works.find(([x,y,r])=>abs(x-tx-4)<r+12.&&abs(y-ty-4)<r+12.);
  const rnd=random(6379+Math.imul(i,202319)+Math.imul(j,4325));
  const loam=.43*sin(tx*.097+ty*.032)+.31*cos(ty*.137-tx*.096)+.25*cos(tx*.157+ty*.119);
  const groundCover=clearance(tx+4,ty+4);
  const dense=(tx+1040)**2+((ty-1585)*.65)**2<331**2;
  const alpine=ty>1940&&ty<2240||ty>2750;
  const market=(tx-21.57)**2+(ty-799.11)**2<66**2;
  const plains=(tx-25)**2+((ty-1417)*.56)**2<344**2;
  const shoulder=groundCover<18;
  const verge=market||lawn||work;
  const density=(verge?133:shoulder?126:dense?87:alpine?53:70);
  const amount=density*(1.+.609*loam);
  const bud=rnd()<(market?.86:plains?.519:verge?.39:.17);
  const hue=market?(sin(tx*.17+ty*.24)>.39?.807:cos(ty*.78)>.2?.059:.577):
            cos(tx*.19+ty*.069)>.32?.056:lawn?.788:plains?.635:.372;
  const bank=world.level(tx+4,ty+4);
  const shore=bank>-8&&abs(world.height(tx+4,ty+4)-bank)<3.46;
  const gravel=groundCover>12.?0:alpine?1.:dense?.73:.49;
  let z0=lo,z1=hi;
  const outer=lawn&&!work&&hypot(tx+4-centres[local.id][0],ty+4-centres[local.id][1])>(local.id==='town'?61:47);
  // Skip the old decorative scatter entirely beyond the last eaves.
  const openYard=outer&&hypot(tx+4-centres[local.id][0],ty+4-centres[local.id][1])>(local.id==='town'?105:92);
  const general=(!work&&!market&&!local)||openYard;
  if(general){
   const [low,high]=growth(tx,ty,result,nearby,plots,false,openYard?local:null);
   z0=min(z0,low);z1=max(z1,high);
  }else for(let k=0;k<amount;k++){
   const x=tx+8*rnd(),y=ty+8*rnd(),v=rnd(),scale=rnd();
   const margin=radius*radius-x*x-(y-latitude)*(y-latitude);
   if(margin<2*radius*8.25||originalBank(x,y)||insideCurtain(x,y,1.36))continue;
   const trim=margin<2*radius*10.7;
   const dist=clearance(x,y);
   if(dist<2.83+.181*v)continue;
   const z=world.height(x,y);
   if(!Number.isFinite(z))continue;
   const water=world.level(x,y),lift=z-water;
   if(lift<.009&&!shore||lift<-.146)continue;
   if(local&&noGrass(local.id,x,y))continue;
   const room=nearby?vergeside.clearance(nearby,x,y):20.;
   if(room<.186)continue;
   const access=local?local.mask(x,y):4.;
   if(access<.783)continue;
   const gap=min(access,room+.146);
   if(plots&&farms.contains(plots,x,y,.49))continue;
   const protectedSite=work?hypot(x-work[0],y-work[1])-work[2]:99.;
   const edging=protectedSite<3.&&protectedSite>=-.846;
   const scattered=sin(x*.64-y*.31)+.64*cos(y*.86+x*.476);
   const damp=shore&&lift<1.3+.76*scattered;
   const tint=rnd();
   let typ;
   if(trim)typ=0;
   else if(protectedSite<-.846){
    if(damp&&room>1.6&&dist>4.)typ=v<.276?6:v<.35?8:0;
    else if(dense)typ=v<.154?7:v<.198?8:v<.323?2:v<.34&&dist>4.61?3:0;
    else if(alpine)typ=v<.11?4:v<.25?2:v<.37?1:0;
    else if(market)typ=v<.047&&dist>4.58&&room>2.?3:v<.121&&dist>4.01?8:v<.723?2:0;
    else typ=v<.238?2:v<.297?1:v<.317&&room>1.48?8:0;
   }else if(damp&&dist>3.77&&gap>2.24)typ=v<.119?4:v<.258?8:v<.579?6:0;
   else if(lift<.012)continue;
   else if(lawn||edging)typ=v<.032&&gap>2.3&&dist>4.18?3:v<.417?2:v>.943?8:0;
   else if(dense)typ=v<.034?4:v<.071&&dist>4.84?3:v<.193&&dist>3.77?7:v<.214?8:v<.331?2:0;
   else if(market)typ=v<.045&&dist>4.47?3:v<.09&&dist>3.93?8:v<.638?2:0;
   else if(alpine)typ=v<.092?4:v<.128&&dist>4.73?3:v<.248?2:v<.479?1:0;
   else typ=v<.015?4:v<.028&&dist>5.41&&gap>1.84?3:v<(bud?.361:.113)?2:v<.452?1:0;
   const h0=[.395,.601,.529,dense?1.146:.805,.157,.38,1.28,.532,.842][typ];
   const tall=edging?1.02:protectedSite<-.846?(room<.85?.515:market||dense||damp?.951:.823):lawn?(typ===3?.64:.53):special?.763:1.;
   let h=(.516+scale*1.02)*h0*(dist<3.59?.564:1.)*tall;
   if(trim)h=min(.161,h*.479);
   if(typ===3&&dist<4.78)h*=.59;
   if(typ===4&&damp)h*=2.17;
   const r=typ===4?h*(1.186+1.271*tint):typ===6?.267+h*.241:typ===8?h*.38:.135+h*.875;
   if(gap<r+.079||dist-r*.945<2.8)continue;
   const a=rnd()*tau;
   if(typ===6&&skipRush(x,y))continue;
   const blooms=typ===2&&tint<(market||edging?.687:lawn?.52:bud?.463:.21);
   // North garden: the sloping edge of the flagstones and their short return.
   // Test after consuming the angle so every other stem keeps its seed.
   if(apron&&(typ===0||typ===2&&!blooms)){
    const dx=x-78.64844,dy=y-2757.01563;
    const side=.9431*dx+.3329*dy,along=.9431*dy-.3329*dx;
    if(side>0&&side<(along>3.47?1.51:1.36)&&along>.12&&along<4.01)continue;
   }
   result.push(x,y,z,a,h,r,tint,typ);
   if(blooms){
    result.push(x,y,z,a,max(.128,h*1.04),max(.096,r*.584),hue+.144*scale,5);
   }
   z0=min(z0,z);z1=max(z1,z+h);
  }
  // Smooth stones in shallow drainage runs. Keep a complete clear lane
  // even where the cart track widens into a fork.
  if(gravel&&!lawn&&!special)for(let k=0;k<113*gravel;k++){
   const x=tx+8*rnd(),y=ty+8*rnd();
   const d=clearance(x,y);
   if(d<2.99||d>3.88||world.water(x,y)||insideCurtain(x,y,.19)||x*x+(y-latitude)**2>(radius-12.)**2)continue;
   if(nearby&&vergeside.clearance(nearby,x,y)<.209)continue;
   if(plots&&farms.contains(plots,x,y,.49))continue;
   const z=world.height(x,y),s=.019+.066*rnd()**2;
   result.push(x,y,z,rnd()*tau,s*.85,1.59*s,.28+.61*rnd(),4);
   z0=min(z0,z);z1=max(z1,z+s);
  }
  if(outer&&!openYard){
   // Thin only the generic yard flowers. Preserve the paired petals and
   // leaves as well as the sequence of placements under the eaves.
   let n=0;
   for(let t=0;t<result.length;t+=8){
    const x=result[t],y=result[t+1];
    const edge=commons(local,x,y);
    if(edge>0.&&indexNoise(Math.imul(floor(64*x),183643)^Math.imul(floor(64*y),79831))<edge)continue;
    if(t!==n)for(let k=0;k<8;k++)result[n+k]=result[t+k];
    n+=8;
   }
   result.length=n;
   const [low,high]=growth(tx,ty,result,nearby,plots,false,local);
   z0=min(z0,low);z1=max(z1,high);
  }
  if(lawn){
   for(const [mx,my,yaw,run,span,dye] of plantings){
    if(abs(mx-tx-4)>11.||abs(my-ty-4)>11.)continue;
    // Stagger each drift. A location always comes from its own clipped
    // planting, including where the bed crosses a streamed tile boundary.
    const rand=random(floor(mx*24523+my*711));
    for(let k=0;k<run*span*33.;++k){
     const along=(run-.19)*(2*rand()-1),across=(span-.19)*(2*rand()-1);
     const x=mx+along*sin(yaw)+across*cos(yaw),y=my+along*cos(yaw)-across*sin(yaw);
     const shade=rand(),lum=rand(),angle=rand()*tau;
     if(x<tx||x>=tx+8||y<ty||y>=ty+8||local.mask(x,y)<1.16||world.road(x,y)<3.14)continue;
     if(world.water(x,y)||(along/run)**6+(across/span)**4>1.)continue;
     const z=world.height(x,y)+.154,h=.213+shade*.175;
     const col=lum<.21?.142:dye+.043*shade;
     result.push(x,y,z,angle,h*.753,.294,shade*.721,3);
     if(lum<.895)result.push(x,y,z,angle,h,.239,col,5);
     z0=min(z0,z);z1=max(z1,z+h);
    }
   }
  }
  if(result.length&&(shore||bank>-8)){
   const valid=(nx,ny,rad)=>clearance(nx,ny)>2.98+rad&&(!nearby||vergeside.clearance(nearby,nx,ny)>rad+.18)
    &&(!plots||!farms.contains(plots,nx,ny,.5))&&(!local||local.mask(nx,ny)>=.783)
    &&!insideCurtain(nx,ny,rad+.08)&&(!stoneFoot||!stoneFoot(nx,ny,rad+.28));
   const fixed=resolveGrovesCell(result,{world,tx,ty,valid});
   result.length=0;for(let k=0;k<fixed.length;k++)result.push(fixed[k]);
  }
  if(result.length&&(general||outer))return slopeCell(tx,ty,z0,z1,result,orchard,outer?local:null);
  if(result.length&&work)vergeside.trim(result,tx+4,ty+4);
  if(result.length)mow(result,tx+4,ty+4,false);
  return result.length?{x:tx+4,y:ty+4,z:(z0+z1)*.5,r:7.25+(z1-z0)*.5,rows:new Float32Array(result)}:null;
 }
 // A second, inexpensive scale carries the grasses across hollows into
 // the middle distance. Its sampling uses the same wind and humidity as
 // the near stems, at roughly one fifth of the spatial density.
 const swaths=new Map();
 let farI=NaN,farJ=NaN;
 function remoteCell(i,j){
  const tx=i*16,ty=j*16,col=tx+8,row=ty+8;
  if(insideCurtain(col,row,-11.32)||col*col+(row-latitude)**2>radius**2)return null;
  const yard=villages.find(q=>max(abs(q.x-col)-q.rx,abs(q.y-row)-q.ry)<(homeVillage(q)?33:9));
  if(yard&&!homeVillage(yard))return null;
  const work=table.works.find(([x,y,r])=>abs(x-col)<r+16&&abs(y-row)<r+16);
  const plots=farms.near(col,row);
  const road=clearance(col,row);
  const path=world.verge&&world.verge(col,row)<17.;
  const place=pastureAt(col,row,17.);
  const rock=stoneFoot&&stoneFoot(col,row,14.08);
  if(world.height(col,row)<world.level(col,row)-6.)return null;
  const fringe=(col+1050)**2+((row-1590)*.674)**2<392**2;
  const rnd=random(697231+Math.imul(i,209927)+Math.imul(j,2903));
  const rows=[];
  let lo=Infinity,hi=-Infinity;
  for(let k=0;k<106;++k){
   const x=tx+16*rnd(),y=ty+16*rnd(),a=rnd()*tau,v=rnd(),r=rnd(),age=rnd();
   if(insideCurtain(x,y,1.45*(1.054+1.116*r))||x*x+(y-latitude)**2>(radius-14)**2)continue;
   if(place&&(x-place.x)**2+(y-place.y)**2<(place.r+1.1)**2)continue;
   if(work&&(x-work[0])**2+(y-work[1])**2<(work[2]+4.9)**2)continue;
   const under=y>=337&&y<758&&abs(x)<182;
   const z=world.height(x,y),lift=z-world.level(x,y),q=community;
   if(lift<.09)continue;
   meadow(x,y,z,lift,fringe,q);
   if(v>.062+.622*q.lush*q.lush+.124*q.fine)continue;
   if(beneathStable(x,y))continue;
   const edge=yard?commons(yard,x,y):1.;
   if(yard&&(edge<.218||v>edge*.703||yard.mask(x,y)<3.75||noGrass(yard.id,x,y)))continue;
   const width=1.054+1.116*r;
   if(rock&&stoneFoot(x,y,1.27*width))continue;
   if(insetStones(x,y)<width*1.22)continue;
   if(road<18.&&clearance(x,y)<2.91+width*1.45)continue;
   if(path&&world.verge(x,y)<1.+width*1.34)continue;
   const near=vergeside.near(floor(x/8),floor(y/8));
   if(near&&vergeside.clearance(near,x,y)<width*1.33+.37)continue;
   if(plots&&farms.contains(plots,x,y,width*1.33))continue;
   if(under&&abs(x)<98&&!gardenFree(x,y,.67,true))continue;
   const ground=under?oldMeadow(x,y,z):z;
   if(!Number.isFinite(ground))continue;
   const length=yard?yardGrass(yard,x,y,age,q):1.;
   const tint=q.zone+min(.98,q.dye+.112*age);
   const dry=q.zone===3||q.zone===5;
   const h=(under?.472:.747)*(.73+.614*age)*q.height*(.38+.62*edge)*length;
   const type=age<q.flowers*(dry?.13:.48)?18:dry&&age>.34?17:16;
   const riseX=(world.height(x+1.,y)-world.height(x-1.,y))*.5;
   const riseY=(world.height(x,y+1.)-world.height(x,y-1.))*.5;
   const slope=inclineCode(riseX,riseY);
   rows.push(x,y,ground-.021,a,h,width,tint,type,slope);
   lo=min(lo,ground);hi=max(hi,ground+h);
  }
  return rows.length?{x:col,y:row,z:(hi+lo)*.5,r:14.+(hi-lo)*.5,rows:new Float32Array(rows)}:null;
 }
 // The blade's base, length and bend never depend on LOD. Only its
 // coverage diminishes. At 12 m/s a full transition takes 1.5 seconds.
 // Ground-parallel sprays need a longer slant range seen from above.
 const overhead=.316;
 function cover(t){
  return t<=0?0:t>=1?1:t*t*t*(10.+t*(6.*t-15.));
 }
 // At 87 m/s and 30 Hz a flight advances 2.9 m per frame. Spread the
 // transition over six such steps around each layer's own midpoint.
 const overlap=18.;
 function transition(offset){
  return cover(.5+offset/overlap);
 }
 // Grass is hidden from high above. Measure the height of the eye over
 // each plant, not over the ground under the eye: a glide off a ridge
 // or towards a hillside then changes nothing in a single frame.
 function aloft(drop){
  return drop<=38.?1.:drop>=86.?0.:cover((86.-drop)/48.);
 }
 // Fast flight: the outer fades stretch inwards, up to twice as wide, so
 // that one frame's advance stays a small part of them. The outer limits,
 // and with them the buffers and the cells in use, do not grow. The
 // width follows the speed by at most half a metre per frame.
 let wide=overlap,tick=0,fresh=true,lastX=NaN,lastY=NaN,lastZ=NaN,deadline=0;
 // Cells of one frame, nearest first: distance and slot in one number.
 const ranked=new Float64Array(512);
 const cellI=new Int32Array(512),cellJ=new Int32Array(512),held=new Array(512);
 // One view per length, made the first time that many cells are in sight.
 const leading=[];
 function rank(n){
  if(n>1)(leading[n]||(leading[n]=ranked.subarray(0,n))).sort();
 }
 // Without multisampling the grass is blended and still writes depth, so
 // a pale plant drawn first hides whatever stands behind it. Drawing in
 // the order of the buffer made that depend on the compass: looking
 // north or east the near cells came first. Cells now go from far to
 // near, and within a cell the plants follow the gaze, by its nearest of
 // eight bearings. Two plants in one line of sight keep their order
 // under either neighbouring bearing, so a turn of the head changes
 // nothing visible. Each order is made once and kept with its cell.
 const sorting=new Float64Array(4096);
 let orders=0;
 function depthOrder(box,stride,bearing){
  const made=box.orders||(box.orders=[]);
  let order=made[bearing];
  if(order)return box.order=order;
  const rows=box.rows,n=rows.length/stride;
  if(n<2||n>sorting.length||orders<=0)return box.order||null;
  orders--;
  const ax=cos(bearing*PI*.25),ay=sin(bearing*PI*.25);
  for(let k=0;k<n;k++)sorting[k]=Math.round((rows[k*stride]*ax+rows[k*stride+1]*ay)*64.)*4096+k;
  const keys=sorting.subarray(0,n).sort();
  order=new Uint16Array(n);
  for(let k=0;k<n;k++){
   const key=keys[n-1-k];
   order[k]=key-floor(key/4096)*4096;
  }
  return box.order=made[bearing]=order;
 }
 // A cell that had to be made in full view rises over five frames.
 const risen=patch=>patch.born<0?1.:min(1.,(tick-patch.born+1)*.2);
 // The nearest far cell that is wanted but out of sight, if any.
 let spareFar=false,spareI=0,spareJ=0;
 function drawSwaths(fr,eye,quality,maxDist,blended,cut,bearing,slack){
  const cx=floor(eye.x/16),cy=floor(eye.y/16);
  const far=quality===0?66:phone?79:110;
  const near=maxDist*.384,reach=ceil(far/16+.5);
  if(cx!==farI||cy!==farJ){
   farI=cx;farJ=cy;
   for(const [k,p] of swaths)if(abs(p.i-cx)>reach+1||abs(p.j-cy)>reach+1)swaths.delete(k);
  }
  // Cells are made in a band 6 m outside their first use, one per frame,
  // rather than a whole row in the frame that crosses a boundary.
  const limit=(far+11.4)**2,outer=(far+17.4)**2,late=(far+11.4-slack)**2;
  let n=0,missing=0,idle=Infinity;
  spareFar=false;
  for(let i=cx-reach;i<=cx+reach;i++)for(let j=cy-reach;j<=cy+reach;j++){
   const x=i*16+8,y=j*16+8,d=(x-eye.x)**2+(y-eye.y)**2;
   if(d>outer)continue;
   const ground=world.height(x,y);
   if(eye.z-ground>=112.)continue;
   const patch=swaths.get(i*2048+j);
   if(!patch&&d>limit&&cut)continue;
   sphere.center.set(x,y,ground+.6);
   sphere.radius=18.;
   if(!fr.intersectsSphere(sphere)){
    if(!patch&&d<idle){idle=d;spareFar=true;spareI=i;spareJ=j}
    continue;
   }
   if(!patch)missing++;
   else if(d>limit)continue;
   cellI[n]=i;cellJ[n]=j;held[n]=patch;
   ranked[n]=floor(d*4.)*512+n;n++;
  }
  rank(n);
  if(missing)for(let s=0,spare=1,quota=cut?4096:4+floor(.33*slack);s<n;s++){
   const slot=ranked[s]-floor(ranked[s]/512)*512;
   if(held[slot])continue;
   const d=floor(ranked[s]/512)*.25,due=d<=limit;
   if(due?quota--<=0||quota<2+floor(.33*slack)&&performance.now()>deadline:spare--<=0)continue;
   const i=cellI[slot],j=cellJ[slot];
   const patch={i,j,cell:remoteCell(i,j),born:!cut&&d<late?tick:-1};
   swaths.set(i*2048+j,patch);spareFar=false;
   if(due)held[slot]=patch;
  }
  for(let s=0;s<n;s++){
   const key=ranked[blended?n-1-s:s],slot=key-floor(key/512)*512;
   const patch=held[slot];
   held[slot]=null;
   if(!patch)continue;
   const box=patch.cell;
   if(!box)continue;
   sphere.center.set(box.x,box.y,box.z);sphere.radius=box.r;
   if(!fr.intersectsSphere(sphere))continue;
   const rise=risen(patch);
   if(rise>=1.)patch.born=-1;
   const rows=box.rows,count=rows.length/9;
   const order=blended?depthOrder(box,9,bearing):null;
   for(let m=0;m<count;m++){
    const t=(order?order[m]:m)*9;
    const u=rows[t]-eye.x,v=rows[t+1]-eye.y,w=rows[t+2]-eye.z;
    const distance=sqrt(u*u+v*v+overhead*w*w);
    const tint=rows[t+6],end=far*(.856+.144*(tint-floor(tint)));
    const fade=rise*aloft(-w)*cover(.5+(distance-near-7.5)/wide)*cover((end-distance)/(wide+11.));
    if(fade<=.004)continue;
    const kind=rows[t+7];
    fringeTypes[kind].add(rows[t],rows[t+1],rows[t+2],rows[t+3],rows[t+4],rows[t+5],tint,rows[t+8],fade);
   }
  }
 }
 function drawGrass(fr,eye,quality,reflected){
  // Far above every slope within reach there is nothing to stream.
  if(reflected||eye.z-world.height(eye.x,eye.y)>=246.){
   for(const s of fringeTypes)s.flush();
   canopyLow.flush();
   return;
  }
  const blended=!U.sampleMask?.value;
  herbs.transparent=tall.transparent=blended;
  tick++;
  const step=hypot(eye.x-lastX,eye.y-lastY,eye.z-lastZ);
  // A first frame, a jump on the map or a new roster: fill the view at
  // once, as before, and let nothing rise.
  const cut=fresh||!(step<12.);
  lastX=eye.x;lastY=eye.y;lastZ=eye.z;fresh=false;
  if(!cut)wide+=max(-.25,min(.5,min(36.,max(overlap,12.5*step))-wide));
  orders=cut?4096:8;
  deadline=performance.now()+4.;
  const ahead=fr.planes[5].normal;
  const bearing=(Math.round(Math.atan2(ahead.y,ahead.x)/(PI*.25))+8)&7;
  const cx=floor(eye.x/8),cy=floor(eye.y/8);
  if(cx!==px0||cy!==py0){
   px0=cx;py0=cy;
   for(const [k,p] of patches)if(abs(p.i-cx)>7||abs(p.j-cy)>7)patches.delete(k);
  }
  const maxDist=quality===0?24:phone?31:38;
  // A cell made well inside its first use is late, and rises.
  const slack=1.5+1.5*(cut?0:step);
  drawSwaths(fr,eye,quality,maxDist,blended,cut,bearing,slack);
  const span=ceil((maxDist+9.)/8.);
  let n=0,missing=0,idle=Infinity,idleI=0,idleJ=0;
  for(let i=cx-span;i<=cx+span;++i)for(let j=cy-span;j<=cy+span;++j){
   const x=i*8+4,y=j*8+4;
   const d=(x-eye.x)**2+(y-eye.y)**2;
   // The tile owns the orchard bonus. Walking through a gate cannot
   // suddenly move the boundary for an entire row of nearby patches.
   const bonus=abs(x)<191&&y>328&&y<764?9:0;
   // As for the far cells: made up to 4 m early, two in a frame.
   const limit=maxDist+bonus+5.7;
   if(d>(limit+4.)**2)continue;
   const ground=world.height(x,y);
   if(eye.z-ground>=100.)continue;
   const patch=patches.get(i*4096+j);
   const due=d<=limit*limit;
   if(!patch&&!due&&cut)continue;
   sphere.center.set(x,y,ground);
   sphere.radius=10.+.27*sqrt(d);
   if(!fr.intersectsSphere(sphere)){
    if(!patch&&d<idle){idle=d;idleI=i;idleJ=j}
    continue;
   }
   if(!patch)missing++;
   else if(!due)continue;
   cellI[n]=i;cellJ[n]=j;held[n]=patch;
   // The second field marks a cell that is still outside its first use.
   ranked[n]=floor(d*16.)*1024+(due?0:512)+n;n++;
  }
  rank(n);
  // A turn of the head towards ground that is not yet prepared makes at
  // most six cells in a frame (more at speed), the nearest first, and
  // after the first two stops 4 ms into the frame's grass. The rest
  // follow in the next frames, and each rises as it arrives.
  let made=0;
  if(missing)for(let s=0,spare=2,quota=cut?4096:6+floor(.67*slack);s<n;s++){
   const slot=ranked[s]-floor(ranked[s]/512)*512;
   if(held[slot])continue;
   const due=floor(ranked[s]/512)%2===0;
   if(due?quota--<=0||quota<4+floor(.67*slack)&&performance.now()>deadline:spare--<=0)continue;
   const i=cellI[slot],j=cellJ[slot],x=i*8+4,y=j*8+4;
   const inside=maxDist+(abs(x)<191&&y>328&&y<764?9:0)+5.7-slack;
   const patch={i,j,cell:grassCell(i,j),born:!cut&&floor(ranked[s]/1024)<16.*inside*inside?tick:-1};
   patches.set(i*4096+j,patch);made++;
   if(due)held[slot]=patch;
  }
  // With nothing else to make, prepare one cell that is out of sight:
  // the nearest first, around and behind the walker. A turn of the head
  // then finds its grass standing. Every frame while the walker stands
  // and one frame in three at a walk. At a run or in flight nothing is
  // made ahead of need: a frame there costs what it did.
  if(!made&&!cut&&(step<.02||step<.2&&tick%3===0)){
   if(idle<Infinity)patches.set(idleI*4096+idleJ,{i:idleI,j:idleJ,cell:grassCell(idleI,idleJ),born:-1});
   // At a stand there is time for one of each scale.
   if(spareFar&&(idle===Infinity||step<.02))swaths.set(spareI*2048+spareJ,{i:spareI,j:spareJ,cell:remoteCell(spareI,spareJ),born:-1});
  }
  // The few new orders of a frame go to the nearest cells.
  if(blended)for(let s=0;s<n&&orders>0;s++){
   const box=held[ranked[s]-floor(ranked[s]/512)*512]?.cell;
   if(box)depthOrder(box,8,bearing);
  }
  for(let s=0;s<n;s++){
   const key=ranked[blended?n-1-s:s],slot=key-floor(key/512)*512;
   const patch=held[slot];
   held[slot]=null;
   if(!patch)continue;
   const box=patch.cell;
   if(!box)continue;
   sphere.center.set(box.x,box.y,box.z);sphere.radius=box.r;
   if(!fr.intersectsSphere(sphere))continue;
   const rise=risen(patch);
   if(rise>=1.)patch.born=-1;
   const rows=box.rows,count=rows.length/8;
   const order=blended?depthOrder(box,8,bearing):null;
   for(let m=0;m<count;m++){
    const t=(order?order[m]:m)*8;
    const x=rows[t],y=rows[t+1],z=rows[t+2],a=rows[t+3],h=rows[t+4],r=rows[t+5];
    const u=x-eye.x,v=y-eye.y,w=z-eye.z;
    const type=rows[t+7],tint=rows[t+6];
    const age=tint-floor(tint);
    const grass=type<3||type===14||type===15;
    const reach=type===12||type===13?(phone?15:22)+6.*age:
      (maxDist+(box.old?9:0))*min(1.,(type===5?.593:grass?.639:1.)+.424*age);
    const dist=sqrt(u*u+v*v+overhead*w*w);
    const range=reach-min(8.5,.41*reach);
    if(dist>=range+.5*overlap)continue;
    const blend=rise*aloft(-w)*cover((range+.5*overlap-dist)/wide);
    if(blend<=.004)continue;
    const incline=type===4?blend:box.pack||1;
    const low=type===14&&h<.291;
    const fade=low?blend*transition(dist-7.07):blend;
    if(type===5){
     // Shared stamens and stems, with an overlap while individual petals
     // shrink below a pixel. No change to the flower's physical height.
     const petal=transition(max(8.,h*(phone?24.:30.))-dist);
     if(fade*petal>.004)fringeTypes[5].add(x,y,z,a,h,r,tint,incline,fade*petal);
     if(fade*(1.-petal)>.004)fringeTypes[9].add(x,y,z,a,h,r,tint,incline,fade*(1.-petal));
    }else if(fade>.004)fringeTypes[type].add(x,y,z,a,h,r,tint,incline,fade);
    if(!grass)continue;
    if(dist<6.575+.5*overlap&&(box.old||age<.484)){
     const ears=blend*transition(6.575-dist);
     if(ears>.004)fringeTypes[10].add(x,y,z,a,h,r,tint,incline,ears);
    }
    const centre=phone?6.5:box.old?11.44:9.44;
    if(box.pack&&dist<centre+.5*overlap){
     const detail=blend*transition(centre-dist);
     if(detail<=.004)continue;
     const width=min((low?.657:.85)+r*.636,box.limits?box.limits[t>>3]:2.);
     if(width>.278){
      const spread=low?.042+.808*h:.106+.239*h;
      fringeTypes[low?19:11].add(x,y,z+.007,a,spread,width,tint,incline,detail);
     }
     canopyLow.add(x,y,z,h,r*1.174,box.dx,box.dy,detail*(box.old?.952:.721)*(.11+.89*U.groveDrift.value.z));
    }
   }
  }
  for(const s of fringeTypes)s.flush();
  canopyLow.flush();
 }

 const wayside=createWayside({group,U,world,air,shader,template,V,random,stream,phone,
  table,villages,farms,vergeside,canopyShadow,blocked,oldMeadow,get stoneFoot(){return stoneFoot}});
 function show(fr,quality,mirrorHeight,eye){
  const reflected=mirrorHeight>=0;
  lightAt(eye);
  beds.show(fr,eye,reflected);
  farms.show(fr,eye,quality,reflected,phone);
  floorMat.transparent=!U.sampleMask?.value;
  bankStones.sync(floorMat.transparent);
  drawStand(fr,eye,quality,reflected);
  drawGrass(fr,eye,quality,reflected);
  wayside.show(fr,eye,quality,reflected);
 }
 function visitors(rows){
  if(!vergeside.visitors(rows))return;
  // A new roster is rare. Let its first frame invalidate nearby planting
  // once rather than asking every plant about each pedestrian every frame.
  patches.clear();swaths.clear();wayside.clear();lastKey=NaN;fresh=true;
 }
 function setGroundExclusion(test){
  if(test===stoneFoot)return;
  stoneFoot=test;
  patches.clear();swaths.clear();wayside.clear();fresh=true;
 }
 return {show,blocked,visitors,setGroundExclusion,wayside,woods:{roots,squares,cell,key}};
}
