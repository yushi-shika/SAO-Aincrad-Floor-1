import * as T from '../../../work/node_modules/three/build/three.module.js';
import {rockPlates} from './karst-mineral.js';

const {sin,cos,abs,floor,min,max,sqrt,hypot}=Math;
const tau=Math.PI*2;

// Planes along the spine of the gorge break in two directions. The high
// faces have an inclined bedding joint, crossed by one or two steep
// fissures. The lip and the dark return are real, continuous surfaces.
function cliff(variant,{template,random,radial,V}){
 const g=template(),r=random(82371+701*variant);
 const dip=[.382,.637,.524,.286,.512][variant];
 const lean=[.092,-.129,.187,.122,-.248][variant];
 const tilt=[.192,-.103,.176,-.141,.173][variant];
 const ridge=[.39,1.17,2.54,-.26,1.43][variant];
 const roll=[.451,-.117,.226,.094,-.544][variant];
 const profile=[],rings=[],faces=[];
 // Give each edge a persistent grain from the foot to the break.
 for(let j=0;j<10;j++){
  const b=j*tau/10+.167*(r()-.5);
  if(j===0||j===5||(j===2&&variant===4)){
   profile.push([b-.079,0,.062],[b-.012,1.,-.10],[b+.035,0,.036]);
  }else profile.push([b,0,r()*.12-.06]);
 }
 const n=profile.length,rows=12;
 function corner(p,groove,band,ao){
  return {p,groove,band,ao,normal:V(0,0,0)};
 }
 for(const [a,split,bias] of profile){
  const theta=a+ridge;
  const cx=cos(theta),cy=sin(theta);
  const shape=1./max(abs(cx),abs(cy))**.232;
  const edge=(.865+.065*r()+.387*bias)*shape;
  const cap=.929+.101*r()+.033*cx-.041*cy;
  const shelf=.75+.231*sin(2*a+.23*variant)+.033*r();

  const fault=.048*abs(sin(1.67*a+.3))+.046*cos(2.5*a+.781*variant);
  const line=min(cap-.321,max(.132,dip+tilt*.687*cx+(.082-.031*variant)*cy+fault+.043*(r()-.5)));
  // Some faces are intact. On others a single open lamina runs out
  // under the shoulder, broken off by a fault at one end.
  const erosion=max(.024,min(1.,.308+.658*cos(1.71*a+.922*variant+2.317)+.271*sin(2.28*a-variant)));
  const seam=.067+.883*erosion;
  const cutAbove=variant%2?cos(a+.51*variant)<=.14:cos(a+.51*variant)>.14;

  const lip=min(line*.37,.038+.061*r());
  const breakZ=min(cap-.126,line+.29+.103*cos(2.1*a+variant));
  const cut=.8+.41*r();
  const points=[
   [-1.86,1.,.75],[-.19,1.021,.89],[line*.37,.995,.913],
   [line-lip,1.008,1.],[line-.014,.978,.787],
   [line,.977-.15*shelf,.263],[line+.026,.913+.094*shelf,.578],
   [line+.062,.937+.088*shelf,.914],
   [max(line+.104,breakZ-.142),.907+.064*r(),1.],
   [breakZ,.816+.127*r(),.963],
   [cap-.053,.637+.096*r()+.076*cx,1.],
   [cap,.53+.132*r()+.095*cx,1.045]
  ];
  for(let k=0;k<rows;++k){
   let [z,w,ambient]=points[k];
   const travel=min(1,max(-.28,z));
   const life=cutAbove?min(1,max(0.,(z-line+.11)*5.6)):min(1.,max(0.,(line+.03-z)*5.2));
   const cleft=split*min(1,.68+.29*cos(5.2*z+.73*variant))*(.015+.985*life);
   if(k>=3&&k<=7){
    const u=(k-3)/4;
    w=(.984+u*(.924-.984))*(1.-seam)+w*seam;
    ambient=1.+seam*(ambient-1.);
   }
   // A scar widens below the split. The loose shoulder sits in this hollow.
   const scar=max(0.,cos(a+.28)*1.62-.62)*max(0.,1.-abs(z-.09)*2.17);
   const contraction=.261*cleft*cut+.186*scar;
   const rad=max(.126,edge*(w-contraction));
   const drift=roll*(travel-.45)+.072*sin(travel*8.+a)+.033*sin(k*.87+.39*a);
   if(k===10||k===11)z+=.036*sin(3.*theta+variant);
   const p=radial(theta+drift,rad,z);
   p.x+=lean*travel;
   p.y+=.05*sin(.94*variant+travel*3.);
   // The sheltered face of the fourth section is narrower.
   if(variant===3&&p.y<0)p.y*=.83;
   const limit=.958+.016*travel;
   const span=max(1.,hypot(p.x,p.y)/limit);
   p.x/=span;p.y/=span;
   p.z+=.093*p.x+.085*p.y+.069*bias;
   const band=seam*(k===5?1:k===4||k===6?.43:k===3||k===7?.085:0);
   (rings[k]??=[]).push(corner(p,cleft,band,ambient*(1.-.667*cleft)));
  }
 }
 function join(a,b,c){
  const face=b.p.clone().sub(a.p).cross(c.p.clone().sub(a.p)).normalize();
  a.normal.add(face);b.normal.add(face);c.normal.add(face);
  faces.push(a,b,c);
 }
 const apex=corner(V(lean+.071,-.063,1.014+.036*r()),0.,0.,1.017);
 for(let j=0;j<n;j++){
  const i=(j+1)%n;
  for(let k=1;k<rows;k++){
   const lo=rings[k-1],hi=rings[k];
   const a=lo[j],b=lo[i],c=hi[i],d=hi[j];
   if(a.p.distanceToSquared(c.p)<b.p.distanceToSquared(d.p)){
    join(a,b,c);join(a,c,d);
   }else{
    join(a,b,d);join(b,c,d);
   }
   if(k===rows-1)join(d,c,apex);
  }
 }
 // For a distant wall collapse the narrow returns onto their parent
 // seam. Dropping only degenerate triangles gives identical surfaces
 // on the last close frame and the first coarse one.
 const keep=[0,2,2,2,5,5,5,7,7,9,9,11];
 for(let k=0;k<rows;++k){
  for(let j=0;j<n;++j){
   const slot=profile[j][1]?j-1:j>1&&profile[j-1][1]?j-2:j;
   rings[k][j].target=rings[keep[k]][slot];
  }
 }
 apex.target=apex;
 const distant=template(),target=[],direction=[],surface=[];
 let at=0,farAt=0;
 for(const v of faces){
  const t=v.target;
  if(t.far===undefined){
   t.far=farAt++;
   t.tint=.46+.54*t.ao;
   distant.vertex(t.p,t.normal.normalize(),t.groove*.41,t.band*.49,-2.334,t.tint);
  }
  if(v.id===undefined){
   v.id=at++;
   g.vertex(v.p,v.normal.normalize(),v.groove,v.band,-2.334,v.ao);
   target.push(t.p.x,t.p.y,t.p.z,1);
   direction.push(t.normal.x,t.normal.y,t.normal.z);
   surface.push(t.groove*.41,t.band*.49,t.tint);
  }
  g.tris.push(v.id);
 }
 for(let k=0;k<faces.length;k+=3){
  const a=faces[k].target.far,b=faces[k+1].target.far,c=faces[k+2].target.far;
  if(a!==b&&b!==c&&a!==c)distant.tris.push(a,b,c);
 }
 const geo=g.finish();
 geo.setAttribute('stoneTarget',new T.Float32BufferAttribute(target,4));
 geo.setAttribute('coarseNormal',new T.Float32BufferAttribute(direction,3));
 geo.setAttribute('coarseFinish',new T.Float32BufferAttribute(surface,3));
 return [geo,distant.finish()];
}

// Low spalls follow the loose material below a break. The tall end of
// the detached shoulder stays over the parent slab's solid footprint.
function spall({template,random,radial,V}){
 const g=template(),n=7,rand=random(74593);
 const edges=Array.from({length:n},(_,j)=>[tau*(j+.23*rand())/n,.817+.161*rand(),rand()-.5]);
 for(let k=0;k<5;k++){
  const scale=[.943,1.,.982,.761,.641][k];
  for(const [j,[a,r,b]] of edges.entries()){
   const z=[-2.23,-.036,.489,.805,.904][k]+b*.106;
   const p=radial(a+.07*k,scale*r,z+.091*b);
   p.x*=.931;p.y*=.729;p.x+=.109*max(0.,z);
   p.z+=.332*p.x-.126*p.y;
   const normal=radial(a,1.,[-.27,-.125,.173,.677,1.89][k]).normalize();
   g.vertex(p,normal,0,0,-2.052,.836+.224*rand());
   const t=n*k+j,u=n*k+(j+1)%n;
   if(k)g.tris.push(t-n,u-n,t,t,u-n,u);
   if(k===4)g.tris.push(t,u,n*5);
  }
 }
 g.vertex(V(.063,.121,.981),V(0,0,1),0,0,-2.052,.931);
 return g.finish();
}

function talus(options,x,y,angle,h,r,seed,variant,shape){
 const {world,random}=options;
 const rand=random((x*38919+y*9811+seed*34667)>>>0),pieces=[];
 const count=r>2.4?2:rand()<.47?1:0;
 const reach=min(1.096,r*.317);
 for(let j=0;j<count;j++){
  const a=j===0?angle+[.46,1.42,2.66,-.24,1.19][variant]:angle+2.7+rand()*2.64;
  const roll=rand()>.5?-1:1;
  const n=4+floor(4*rand());
  for(let k=0;k<n;k++){
   const major=k===0&&j===0&&h>3.81;
   const width=major?reach:max(.061,reach*(.582-.065*k)*(.53+.69*rand()));
   const theta=a+roll*(k?(.177*k+.71*rand()-.293):0.)*reach/r;
   const yaw=theta+1.49+.286*(rand()-.5);
   let span=min(1.38*r-width,r*(1.018+.052*k)+.227*(rand()-.5));
   if(major){
    // Find the last radial position where the buttress stays inside
    // the solid wall, including its broadest corner and rotation.
    span=.937*r+.126;
    const c=cos(yaw-theta),s=sin(yaw-theta);
    for(let v=0;v<shape.count;v++){
     const u=shape.getX(v)*width,w=shape.getY(v)*width;
     const along=c*u-s*w,cross=s*u+c*w;
     span=min(span,sqrt((.937*r+.126)**2-cross*cross)-along);
    }
   }
   const X=Math.fround(x+span*cos(theta)),Y=Math.fround(y+span*sin(theta)),Z=world.height(X,Y);
   let height=major?min(.909,width*(.821+.426*rand())):min(.221,width*(.557+.416*rand()));
   let lo=Z,hi=Z;
   for(let t=0;t<8;t++){
    const p=world.height(X+width*cos(t*tau/8),Y+width*sin(t*tau/8));
    lo=min(lo,p);hi=max(hi,p);
   }
   // Keep chips outside the collision circle low enough to step over
   // even on the downhill corner. Steep exposed toes are omitted.
   if(!major)height=min(height,(.324-(Z-lo))/1.28);
   if(height<.032||Z-lo>height*1.72||hi-Z>max(.647*height,.671*width))continue;
   pieces.push(X,Y,Z,yaw,height,width,seed*.75+.182*rand());
  }
 }
 return new Float32Array(pieces);
}

export function stoneLedges(options){
 const {group,world,material,stream,roots}=options;
 const capacity=321,cache=new Map(),fragments=new Map();
 const shard=spall(options);
 const loose=stream(group,shard,material,2048,'Fragments');
 const zero=[0,0,0,0];
 material.defaultAttributeValues={...material.defaultAttributeValues,bankX:zero,bankY:zero,
  stoneTarget:zero,coarseNormal:[0,0,1],coarseFinish:[0,0,1]};
 const models=[0,1,2,3,4].flatMap(i=>cliff(i,options).map((geo,far)=>{
  const slope=new T.InstancedInterleavedBuffer(new Float32Array(capacity*8),8).setUsage(T.DynamicDrawUsage);
  geo.setAttribute('bankX',new T.InterleavedBufferAttribute(slope,4,0));
  geo.setAttribute('bankY',new T.InterleavedBufferAttribute(slope,4,4));
  return {slope,ptr:0,draw:stream(group,geo,material,capacity,'Stone ledge '+i+(far?' distant':''))};
 }));
 return {
  add(t,distance,fade){
   const x=roots[t],y=roots[t+1],z=roots[t+2],angle=roots[t+3],h=roots[t+4],r=roots[t+5];
   const family=floor(angle*4.99999/tau);
   const seed=roots[t+6]-5;
   const variant=(family+floor((seed+.58)*10))%5;
   const model=models[2*variant+(distance>=38+8.6*r?1:0)];
   if(!model.draw.add(x,y,z,angle,h,r,roots[t+6]-5,fade))return;
   let row=cache.get(t);
   if(!row){
    row=new Float32Array(8);
    for(let j=0;j<8;j++){
     const a=angle+.25*tau*(j%4)+(j<4?0:tau*.125);
     row[j]=(world.height(x+r*cos(a),y+r*sin(a))-z)*(j<4?1:Math.SQRT2);
    }
    cache.set(t,row);
   }
   model.slope.array.set(row,model.ptr);model.ptr+=8;
   const reach=39.+2.34*r;
   if(distance>=reach)return;
   let p=fragments.get(t);
   if(!p){p=talus(options,x,y,angle,h,r,seed,variant,shard.attributes.position);fragments.set(t,p)}
   const cover=min(1.,(reach-distance)/18.);
   for(let j=0;j<p.length;j+=7)
    loose.add(p[j],p[j+1],p[j+2],p[j+3],p[j+4],p[j+5],p[j+6],cover);
  },
  flush(){
   loose.flush();
   for(const model of models){
    if(model.ptr){
     model.slope.clearUpdateRanges();
     model.slope.addUpdateRange(0,model.ptr);
     model.slope.needsUpdate=true;model.ptr=0;
    }
    model.draw.flush();
   }
  }
 };
}


// The ledges and smaller field stones share the limestone district's
// material bank. Project the scans in metres, including on vertical faces.
export const mineralVertex=`
attribute vec4 pattern,anchor,scales;
attribute vec4 bankX,bankY,stoneTarget;
uniform sampler2D groveRange;
uniform vec4 groveUV;
attribute vec3 coarseNormal,coarseFinish;
uniform vec3 sun;
varying vec3 point,face,axis;
varying vec4 stoneInfo;
varying vec3 shade;
varying vec3 fissure;
void main(){
 float radius=scales.y,height=scales.x;
 vec2 rot=vec2(cos(anchor.w),sin(anchor.w));
 mat2 turn=mat2(rot,vec2(-rot.y,rot.x));
 float ledge=pattern.z< -2.11?1.:0.;
 float seed=fract(scales.z);
 // Match the duplicate-free lower resolution mesh just before changing
 // streams. All corners share the transition distance of the anchor.
 float span=38.+8.6*radius;
 float far=stoneTarget.w*smoothstep(.551*span,.995*span,distance(cameraPosition.xy,anchor.xy));
 vec3 shape=mix(position,stoneTarget.xyz,far);
 vec3 pre=mix(normal,coarseNormal,far);
 fissure=mix(vec3(pattern.xy,pattern.w),coarseFinish,far);
 vec3 local=vec3(turn*shape.xy,shape.z);
 // Eight measurements along the rim describe the contact height even
 // where a pile of slabs straddles a gully. Each fan is linear in XY.
 vec2 b=abs(shape.xy);
 float east=shape.x>0.?bankX.x:bankX.z;
 float north=shape.y>0.?bankX.y:bankX.w;
 float diagonal=shape.y>0.?(shape.x>0.?bankY.x:bankY.y):(shape.x>0.?bankY.w:bankY.z);
 float ground=max(0.,b.x-b.y)*east+max(0.,b.y-b.x)*north+min(b.x,b.y)*diagonal;
 if(ledge>.5){
  float tilt=clamp(local.z-.086,0.,1.);
  float mass=tilt*(1.-tilt);
  local.z+=mass*(.49*(seed-.5)+.28*(fract(13.8*seed)-.5)*shape.y);
  local.xy*=1.+mass*.193*vec2(seed-.5,fract(11.4*seed)-.5);
  local.xy+=tilt*vec2(.161*(seed-.5),.118*(fract(7.9*seed)-.5));
  local.z+=tilt*(.113*(seed-.5)+.261*(fract(5.72*seed)-.5)*shape.x);
  if(shape.z< -1.)local.z=min(local.z,(ground-.28)/height);
 }
 if(pattern.z> -2.01){
  float phase=fract(scales.z)*6.283;
  local.xy*=1.+.104*vec2(sin(phase+local.y*2.1),cos(phase+local.x*2.4));
  local.z+=.093*(local.x*sin(phase)+local.y*cos(phase));
 }
 // The old collision cylinder stops a 29 cm walker. Leave a margin
 // for the eye and for a bend between the sampled corners, on both LODs.
 if(pattern.z< -2.11||pattern.z> -2.01){
  float edge=.937+.146/max(radius,.041);
  local.xy*=min(1.,edge*inversesqrt(max(.00001,dot(local.xy,local.xy))));
 }
 point=anchor.xyz+local*vec3(radius,radius,height);
 vec3 n=vec3(turn*pre.xy,pre.z*radius/max(.01,height));
 face=normalize(n);
 // The rounded field blends the three projections continuously across
 // an edge. Keep the sharper normal for the angle of incidence.
 axis=vec3(local.xy,(local.z-.246)*1.147);
 float gap=(height*local.z-ground)*clamp(.539/max(.05,height),1.,7.);
 stoneInfo=vec4(gap,seed,scales.w,pattern.z< -2.01&&ledge<.5?-1.:ledge);
 // The fixed canopy field contains only trees in G. It is shared by
 // every LOD. Rain streaks, lichen and moss do not follow the shadow map.
 float cover=texture2D(groveRange,point.xy*groveUV.xy+groveUV.zw).g;
 float shelter=min(.95,cover*1.85)*(1.-smoothstep(3.2,10.2,local.z*height));
 // The sliding shadow field also contains the boulder's own footprint.
 // Remove it before applying the eye window so the window stays linear.
 float ownCast=max(ledge,step(-2.01,pattern.z)*smoothstep(.65,1.15,radius));
 float rawShade=1.-groveShadow(point);
 float reach=groveWindow(point.xy).x;
 float contact=ownCast*smoothstep(.0,.14,local.z);
 float above=1.-smoothstep(3.,11.,height*local.z);
 float density=rawShade/max(.0001,reach);
 float through=max(0.,density-.502)*2.48;
 float treeCast=mix(rawShade,reach*through*above,contact);
 shade=vec3(1.-min(.87,treeCast),haze(point),shelter);
 gl_Position=projectWorld(point);
}`;
export const mineralFragment=rockPlates+`
varying vec3 point,face,axis;
varying vec4 stoneInfo;
varying vec3 shade;
varying vec3 fissure;
uniform highp sampler3D wearTex;
uniform vec3 sun,solar;
uniform float twilight;
void main(){
 float opacity=stoneInfo.z;
 if(opacity<.004)discard;
 vec3 view=cameraPosition-point;
 float d=length(view);
 view/=max(.01,d);
 float ledge=max(0.,stoneInfo.w),spall=max(0.,-stoneInfo.w);
 float seed=stoneInfo.y;
 vec3 smoothN=normalize(face);
 vec3 facet=normalize(cross(dFdx(point),dFdy(point)));
 if(dot(facet,smoothN)<0.)facet=-facet;
 float crease=1.-max(0.,dot(smoothN,facet));
 float near=1.-smoothstep(22.,54.,d);
 float closeMicro=1.-smoothstep(9.,26.,d);
 float mid=1.-smoothstep(56.,124.,d);
 float layer=ledge*(1.-smoothstep(115.,235.,d));
 // Keep broad rock faces sculptural rather than flat-shaded polygons, retaining
 // crispness only on genuine breaks and small cleaved spall chips.
 float facetMix=spall*.34+(1.-spall)*(.10+.18*smoothstep(.07,.35,crease))*(.60+.40*near);
 vec3 n=normalize(mix(smoothN,facet,facetMix));
 // Continuous triplanar projection prevents texture jumps across smooth faces,
 // while smoothly falling back to the facet plane inside deep recessed clefts
 // where the groove wall is nearly perpendicular to the smooth normal.
 vec3 smoothProj=normalize(mix(axis,smoothN,.42+.46*ledge));
 float projSmooth=smoothstep(.24,.78,dot(facet,smoothN));
 vec3 projection=normalize(mix(facet,smoothProj,projSmooth));

 float canopy=clamp(shade.x,0.,1.);
 float treeShade=1.-canopy;
 // Climate is a property of the site. Only illumination follows a
 // passing shadow. The long-term sunny side faces the midday sky.
 float shelter=clamp(shade.z,0.,1.);
 float exposure=1.-shelter;
 float sunAspect=clamp(dot(smoothN,vec3(-.024,.504,.863)),0.,1.);
 float coolSide=(1.-sunAspect)*(1.-.55*max(0.,smoothN.z));

 // Low-cost 3D field variation (high-frequency speck gated strictly to close range).
 float slow=texture(wearTex,point*.095).r;
 float grain=texture(wearTex,point.yzx*.68).r;
 float speck=.5;
 if(closeMicro>.001)speck=mix(.5,texture(wearTex,point.zxy*3.1).r,closeMicro);

 float seep=slow,bedding=grain;
 #ifdef POCKET
  float tracery=near;
 #else
  float tracery=mid;
 #endif
 if(tracery>.001){
  seep=mix(seep,texture(wearTex,point*vec3(.20,.205,.048)).r,tracery);
  bedding=mix(bedding,texture(wearTex,point*vec3(.056,.042,.225)+vec3(.045*grain)).r,tracery);
 }

 // Per-instance phase, scale variation and ultra-low-frequency drift break
 // repetition across large faces and neighbouring rocks without swirling scans.
 vec3 rockShift=vec3(seed*7.31,fract(seed*13.73)*7.31,fract(seed*29.17)*5.19);
 float rockScale=.86+.28*fract(seed*5.17);
 vec3 macroDrift=vec3(slow-.5,seep-.5,.5*(slow+seep)-.5);

 float joint=0.;
 if(layer>.001){
  vec3 stratum=point*vec3(.074,.076,.108)+rockShift*.22;
  stratum.z+=dot(point.xy,vec2(.0062,-.0036));
  stratum+=.03*macroDrift;
  joint=dot(chalkTint(stratum,projection,78)-.5,vec3(.24,.62,.14))*layer;
 }

 // Grounded, weighty mineral body with clear macro strata & per-rock variety:
 // deep slate-flint beds, weathered limestone grey, warm dolomitic ochre bands,
 // and restrained pale calcitic lenses.
 float rockTone=fract(seed*9.37);
 float bedBand=smoothstep(.20,.80,.46*bedding+.34*slow+.20*joint);
 float litho=clamp(.28*slow+.30*bedding+.14*grain+.28*rockTone+.38*joint,0.,1.);
 vec3 flintSlate=vec3(.106,.124,.144);
 vec3 weatheredStone=vec3(.222,.210,.190);
 vec3 warmDolomite=vec3(.342,.294,.224);
 vec3 color=mix(flintSlate,weatheredStone,smoothstep(.10,.54,litho));
 color=mix(color,warmDolomite,smoothstep(.42,.86,litho*.72+bedBand*.34));
 float paleLens=smoothstep(.56,.88,.44*bedding+.34*slow+.22*grain+.34*joint);
 color=mix(color,vec3(.412,.378,.318),.26*paleLens*(.5+.5*ledge));
 color*=clamp(1.+(1.85-.48*near)*joint,.54,1.46);

 // Regional geology tinting.
 float shore=smoothstep(570.,1050.,point.x)*(1.-smoothstep(14.,26.,point.z));
 float upland=smoothstep(1250.,2120.,point.y)*smoothstep(16.,42.,point.z);
 color*=mix(vec3(1.03,1.,.946),vec3(.88,.97,1.06),shore);
 color*=mix(vec3(1.),vec3(.90,.948,.99),upland);
 color*=mix(vec3(1.),vec3(.95,.976,1.016),ledge);
 color*=mix(vec3(1.),vec3(.80,.85,.82),spall);

 // Delegate primary stone grain, micro-relief normals and roughness cleanly to rockPlates.
 float rough=.80;
 float tooth=.5;
 if(near>.001){
  vec3 p=point*vec3(.38,.40,.43)*rockScale+rockShift+.022*macroDrift;
  vec3 pores;
  vec4 bed=chalkSample(p,projection,78,pores);
  vec3 detailColor=bed.rgb-.5;
  rough=mix(rough,bed.a,near);
  #ifndef POCKET
   if(closeMicro>.001){
    vec3 chips;
    vec3 pf=point.zyx*.86*rockScale+rockShift.yzx+.012*macroDrift.zyx;
    vec4 fine=chalkSample(pf,projection.zyx,169,chips);
    pores+=.54*closeMicro*chips.zyx;
    detailColor+=.46*closeMicro*(fine.rgb-.5);
    rough=mix(rough,fine.a,.26*closeMicro);
   }
  #endif
  float grey=dot(detailColor,vec3(.26,.60,.14));
  tooth=.5+near*grey;
  color*=clamp(1.+near*2.42*mix(vec3(grey),detailColor,.40),.44,1.56);
  float grazeDamp=smoothstep(.04,.32,max(0.,dot(view,n)));
  n=normalize(n+near*1.36*(.55+.45*grazeDamp)*(pores-dot(n,pores)*n));
 }

 // Soft, natural geological bedding partings (suppressed inside vertical grooves).
 float bedCoord=point.z*.46+dot(point.xy,vec2(.068,-.039))+.28*(slow-.5)+.11*(grain-.5)+.028*(tooth-.5);
 float bedW=fwidth(bedCoord);
 float bedWave=abs(fract(bedCoord+.5)-.5);
 float bedCut=(1.-smoothstep(.008,.030+.65*bedW,bedWave))*(1.-smoothstep(.020,.12,bedW));
 float bedLip=(1.-smoothstep(.014,.052+.68*bedW,abs(bedWave-.048)))*(1.-smoothstep(.020,.12,bedW));
 float bedMask=near*(.20+.80*ledge)*(1.-.85*fissure.x)*smoothstep(.26,.76,grain+.22*(seep-.5));
 color*=1.+bedMask*(.12*bedLip-.27*bedCut);

 // Structural fissures, overhangs and recessed clay/iron mineralization along joints.
 float fracture=smoothstep(.10,.92,max(fissure.x*1.32,fissure.y)+.18*(tooth-.5)+.14*(grain-.5))*ledge;
 float root=1.-smoothstep(.05,1.22,stoneInfo.x+.26*joint+.12*(grain-.5));
 color*=mix(vec3(1.),vec3(.36,.33,.28),fracture*.92);
 color*=1.+ledge*(fissure.z-1.)*.64;

 // Warm ferric/ochre mineral wash and cool blue-slate mineral banding.
 float iron=smoothstep(.32,.74,bedding+.20*(seep-.5)+.24*joint+.12*(tooth-.5));
 color*=mix(vec3(1.),mix(vec3(.82,.88,.95),vec3(1.20,1.02,.81),iron),.66*ledge+.30*(1.-ledge));
 color*=1.+(.28+.44*ledge)*(.28*(seep-.5)+.22*(bedding-.5));

 // Weathering: sun-baked dry limestone vs cool woodland shade & rain-wash streaks.
 float heel=stoneInfo.x+.20*(slow-.5)+ledge*(.72*joint+.30*(grain-.5));
 float bedWet=1.-smoothstep(.06,.68+.34*ledge,heel);
 float pore=smoothstep(.24,.70,.52*tooth+.28*grain+.20*speck);
 float sunBaked=exposure*smoothstep(.16,.84,.58*sunAspect+.48*max(0.,smoothN.z))*(1.-.65*fracture);
 float runnel=smoothstep(.40,.72,.54*seep+.24*(1.-slow)+.22*grain)*(1.-abs(smoothN.z)*.74)*(.46+.54*ledge);
 float dampSeep=clamp(runnel*(.42+.58*shelter+.30*coolSide+.26*fracture)+.44*bedWet*(.45+.55*shelter)+.28*fracture*(.4+.6*shelter),0.,1.);
 // Sunlit faces bleach warmer and drier on exposed shoulders & crests.
 color=mix(color,color*vec3(1.12,1.06,.95)+vec3(.020,.015,.008),.46*sunBaked*smoothstep(.24,.76,tooth+.24*(slow-.5)));
 // Woodland-shaded faces and vertical rain runnels darken and cool naturally.
 color*=mix(vec3(1.),vec3(.58,.64,.71),.56*dampSeep);
 color*=mix(vec3(1.),vec3(.82,.89,.95),.34*shelter*(1.-sunBaked));

 // Ecological woodland moss: broken organic cushions in wood shade, damp crevices,
 // sheltered shelves & soil-contact bases; never a solid green blanket on sunny stone.
 float shelf=smoothstep(.16,.74,mix(smoothN.z,n.z,.45));
 float shadeMoss=clamp(shelter*.72+coolSide*.32,0.,1.);
 float colony=.46*slow+.30*grain+.24*seep;
 float poreBreak=smoothstep(.25,.70,.54*tooth+.26*grain+.20*speck);
 float mossNiche=.21*shelf*(.32+.68*shadeMoss)
                +.31*shadeMoss*(.35+.65*shelf+.35*bedWet)
                +.23*bedWet*(.35+.65*ledge+.35*shelter)
                +.26*fracture
                +.13*root
                -.24*sunBaked;
 float moss=smoothstep(.63,.80,colony+mossNiche)*(.56+.44*poreBreak);
 moss*=mix(.55,1.,clamp(ledge+shelter+.45*coolSide,0.,1.));
 // Subtle damp stone halo right around moss cushion edges for tactile thickness.
 float mossEdge=smoothstep(.04,.34,moss)*(1.-smoothstep(.34,.82,moss));
 color*=1.-.26*mossEdge;
 vec3 mossDeep=vec3(.028,.052,.016);
 vec3 mossMid=vec3(.068,.102,.028);
 vec3 mossTip=vec3(.138,.158,.048);
 vec3 mossCol=mix(mossDeep,mossMid,smoothstep(.20,.74,grain*.65+pore*.35));
 mossCol=mix(mossCol,mossTip,smoothstep(.36,.84,shelf*.52+exposure*.34+pore*.32));
 mossCol*=.72+.44*mix(.5,pore,.40+.60*near);
 color=mix(color,mossCol,.86*moss);

 // Dry crustose lichen on exposed sunlit/drier shoulders (subtle, stone grain reads through).
 float dryStone=(1.-moss)*(1.-.78*bedWet)*(.30+.70*exposure)*smoothstep(-.12,.60,smoothN.z+.28*sunAspect);
 float lichenMask=smoothstep(.54,.74,.38*tooth+.30*grain+.22*slow+.10*speck)*smoothstep(.38,.70,.55*grain+.45*bedding);
 vec3 sageLichen=mix(vec3(.28,.31,.25),vec3(.44,.46,.39),smoothstep(.24,.76,pore));
 color=mix(color,sageLichen,.34*lichenMask*dryStone);
 float ochreLichen=smoothstep(.62,.76,.36*tooth+.34*speck+.30*grain)*smoothstep(.38,.70,slow)*sunBaked*smoothstep(.15,.70,n.z);
 color=mix(color,vec3(.48,.34,.11),.28*ochreLichen*(1.-moss));

 // Very restrained close-up mineral fleck (never fights rockPlates or shimmers at range).
 color*=1.+closeMicro*.10*(speck-.5);

 // Ground soil & woodland humus contact collar anchoring rock to earth.
 float earth=1.-smoothstep(.02,.46+.12*ledge,heel+.13*(tooth-.5)+.08*(grain-.5));
 color*=mix(vec3(1.),mix(vec3(.45,.39,.29),vec3(.31,.29,.21),shelter),earth*.88);
 color*=1.-ledge*.20*root;

 // Exposed dry arris catches subtle pale wear on genuine geometric corners.
 float arris=smoothstep(.16,.44,crease)*smoothstep(.30,.72,tooth)*ledge*near*(1.-moss)*max(0.,n.z);
 color=mix(color,vec3(.41,.38,.32),.22*arris*(.45+.55*exposure));

 // Grounded, tactile stone lighting: separate direct sun, cool hemisphere sky,
 // warm ground bounce, roughness-driven mineral specular, and restrained Fresnel.
 rough=clamp(rough*(1.-.36*dampSeep)+.16*moss+.10*earth,.22,.96);
 float selfOcc=pow(clamp(fissure.z,.18,1.06),1.22)*(1.-.34*fracture)*(1.-.12*bedCut*bedMask);
 float nl=max(0.,dot(n,sun));
 float nv=max(.001,dot(n,view));
 float sunVis=mix(.14,1.,canopy);
 float direct=nl*sunVis*mix(.36,1.,clamp(fissure.z,0.,1.));

 vec3 skyTint=mix(vec3(.29,.35,.44),vec3(.21,.28,.35),treeShade);
 vec3 sky=skyTint*(.56+.48*max(0.,n.z)+.14*(1.-abs(n.z)))*mix(1.,.74,treeShade);
 vec3 bounceCol=mix(vec3(.082,.078,.048),vec3(.042,.058,.032),treeShade);
 vec3 bounce=bounceCol*(.30+.70*max(0.,-n.z))*(.55+.45*canopy);
 vec3 evening=mix(vec3(1.),vec3(.58,.68,.81),twilight);
 // finish.js already grades the night frame; keep bare stone fill near
 // full scale while leaving moss cushions untouched.
 vec3 rockEvening=mix(vec3(1.),vec3(.92,.96,1.02),twilight);

 float wrapSun=.022+.65*direct+.045*rough*sunVis*smoothstep(-.10,.42,dot(n,sun))*(1.-.5*nl);
 vec3 light=(sky+bounce)*mix(rockEvening,evening,moss)*selfOcc+solar*wrapSun;

 vec3 halfLight=normalize(view+sun+vec3(.00001));
 float nh=max(0.,dot(halfLight,n));
 float specBroad=pow(nh,mix(46.,10.,rough))*(1.-.78*rough);
 float specCrisp=pow(nh,mix(96.,26.,rough))*(1.-.72*rough)*(.45+.55*smoothstep(.45,.78,tooth));
 float specMask=(1.-.94*moss)*(1.-.84*earth)*(.30+.70*near);
 vec3 specTint=mix(vec3(.97,.93,.85),vec3(.86,.93,1.),dampSeep);
 vec3 spec=solar*specTint*(specBroad*.10+specCrisp*(.10+.15*dampSeep))*specMask*direct;

 float fres=pow(1.-nv,3.8);
 vec3 dryRim=skyTint*rockEvening*fres*.038*(1.-moss)*selfOcc*(.5+.5*max(0.,n.z));
 vec3 wetRim=skyTint*rockEvening*fres*.12*dampSeep*(1.-moss)*selfOcc*(.45+.55*max(0.,n.z));
 vec3 mossVelvet=vec3(.13,.16,.05)*evening*fres*.065*moss*(.45+.55*sunVis);

 color=color*light+spec+dryRim+wetRim+mossVelvet;
 gl_FragColor=vec4(mix(color,vec3(.853,.898,.985),shade.y),opacity);
}`;


