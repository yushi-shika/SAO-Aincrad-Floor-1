// Near a feeding insect, fit a pleated corolla and a rounded head to
// the five actual flowers. The existing stems, colours, silhouettes,
// slope and wind remain the reference throughout the transition.
import * as T from '../../../work/node_modules/three/build/three.module.js';
import {canopyShadow} from './groves.js';
import {smooth} from './wildflight-routes.js';

const {sin,cos,PI,sqrt,abs}=Math;
const tau=2*PI;
function corolla(source){
 const coords=[],colour=[],indices=[];
 function point(p,u,v,dye){
  coords.push(p.x,p.y,p.z);colour.push(u,v,dye);
  return coords.length/3-1;
 }
 function strip(k,stride){
  indices.push(k-stride-1,k-stride,k,k-stride-1,k,k-1);
 }
 const slot=source.getAttribute('pattern'),pos=source.getAttribute('position');
 const read=i=>new T.Vector3().fromBufferAttribute(pos,i);
 for(let i=1;i<pos.count;i++){
  if(slot.getZ(i)!==-4||slot.getZ(i-1)!==-3)continue;
  const bud=read(i),normal=new T.Vector3().fromBufferAttribute(source.getAttribute('normal'),i);
  let end=i+1;
  while(slot.getZ(end)===-4)end++;
  // Six points around the existing yellow disc give its actual radius
  // and tangent plane. They exclude the sloping stalk behind the blossom.
  const disk=read(end).lerp(read(end+3),.5);
  const right=read(end).sub(disk),radius=right.length()/.315;
  right.normalize();
  const left=new T.Vector3().crossVectors(normal,right);
  function at(x,y,z){
   return bud.clone().addScaledVector(right,x*radius).addScaledVector(left,y*radius).addScaledVector(normal,z*radius);
  }
  for(let j=i+1;j<end;j+=3){
   const a=read(j+1).sub(bud).divideScalar(radius),b=read(j+2).sub(bud).divideScalar(radius);
   const across=b.clone().sub(a).normalize(),mid=a.clone().lerp(b,.5);
   const reach=mid.clone().addScaledVector(normal,-mid.dot(normal)).normalize();
   const width=.5*a.distanceTo(b),phase=1.437*j;
   const lengths=[.095,.324,.64,.869,1.038,1.105,1.139];
   const widths=[.39,.871,1.219,1.308,1.151,.758,.163];
   // The thinner reverse surface wraps the original plane. Viewed
   // across the stem the two lips meet along the rolled edge.
   for(const face of [1,-1]){
    for(let row=0;row<lengths.length;row++)for(let k=-2;k<=2;k++){
     const t=lengths[row],s=.5*k;
     const pleat=.047*s*s+.016*sin(phase+3.*s+t*1.4)+.017*cos(5.4*s);
     const thickness=(.076+.019*sin(t*PI))*(1.-smooth(row-4))*(1.-s**6);
     const height=face*thickness+.51*pleat*t;
     const p=bud.clone().addScaledVector(mid,t*radius)
      .addScaledVector(across,s*width*widths[row]*radius)
      .addScaledVector(reach,-radius*.031*t*t*s*s)
      .addScaledVector(normal,height*radius);
     const n=point(p,s,t,(face===1?.953:.795)+.092*sin(phase));
     if(row&&k>-2)strip(n,5);
    }
   }
  }
  // The green cup closes the underside of the disk, leaving the
  // anthers visible only on the side facing a visiting insect.
  for(let l=0;l<3;l++)for(let k=0;k<=10;k++){
   const x=[.035,.268,.392][l],z=[-.248,-.112,-.011][l],a=tau*k/10;
   const n=point(at(x*cos(a),x*sin(a),z),l*.31,0,-3);
   if(l&&k)strip(n,11);
  }
  // Small green sepals encircle the attachment beneath the flower.
  for(let j=0;j<7;j++){
   const a=tau*j/7;
   const base=point(at(.073*cos(a),.073*sin(a),-.239),0,0,-3);
   for(let k=-1;k<=1;k++){
    const r=k?.203:.452,u=a+k*.519;
    point(at(r*cos(u),r*sin(u),k?-.111:-.047),k?.38:1.,0,-3);
   }
   indices.push(base,base+1,base+2,base,base+2,base+3);
  }
  // A low dome with individual florets arranged in opposing spirals.
  const cap=r=>.236-.084*r*r;
  for(let l=0;l<5;l++)for(let k=0;k<=14;k++){
   const r=[.001,.54,.891,1.093,1.025][l],q=tau*k/14;
   const n=point(at(.346*r*cos(q),.346*r*sin(q),l===4?.032:cap(r)),r,0,-1);
   if(l&&k)strip(n,15);
  }
  for(let k=0;k<25;k++){
   const r=sqrt((k+.21)/25),q=2.39996*k,x=.315*r*cos(q),y=.315*r*sin(q);
   const h=cap(r)-.016,tip=h+.059+.013*sin(1.29*k);
   const a=point(at(x,y,tip),1.,r,-2);
   for(let j=0;j<5;j++){
    const b=q+tau*j/5;
    point(at(x+.054*cos(b),y+.054*sin(b),h),0,r,-2);
    indices.push(a,a+1+j,a+1+(j+1)%5);
   }
  }
 }
 const g=new T.InstancedBufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(coords,3));
 g.setAttribute('ray',new T.Float32BufferAttribute(colour,3));
 g.setIndex(indices);g.computeVertexNormals();
 return g;
}
const vertex=`
uniform vec3 sun,solar;
uniform float sceneTime,twilight;
attribute vec3 ray;
attribute vec4 origin,scaleInk,visitor;
attribute float coverage;
centroid varying vec3 colour;
varying vec3 detail;
void main(){
 float c=cos(origin.w),s=sin(origin.w),seed=scaleInk.z;
 mat2 rot=mat2(c,s,-s,c);
 vec3 scale=scaleInk.yyx;
 vec3 q=position*scale;
 q.xy=rot*q.xy;
 if(scaleInk.w>1.1){
  vec2 rise=(vec2(floor(scaleInk.w/256.),mod(scaleInk.w,256.))-128.)/96.;
  q.z+=dot(rise,q.xy)*(1.-smoothstep(.018,.917,position.z));
 }
 vec3 at=origin.xyz+q;
 float pulse=sceneTime*1.558+origin.x*.391+origin.y*.173;
 float gust=sin(1.22*sceneTime+at.x*.218+at.y*.116);
 float breeze=.074*scale.z*clamp(position.z,0.,1.)*(sin(pulse)+.61*gust);
 at.xy+=vec2(1.,.44)*breeze;
 vec3 n=normalize(normal/scale);
 n.xy=rot*n.xy;
 if(dot(n,eyePoint()-at)<0.)n=-n;
 float exposure=dot(n,sun);
 vec3 dye;
 if(ray.z< -2.5)dye=mix(vec3(.048,.097,.021),vec3(.207,.351,.069),ray.x);
 else if(ray.z< -1.5)dye=mix(vec3(.637,.231,.014),vec3(1.027,.721,.111),ray.x);
 else if(ray.z<0.)dye=mix(vec3(.89,.47,.017),vec3(.378,.108,.014),ray.x);
 else{
  vec3 petal=seed<.296?vec3(.965,.882,.691):seed<.517?vec3(.986,.576,.089):
             seed<.802?vec3(.284,.231,.728):vec3(.873,.071,.046);
  vec3 tip=mix(petal,vec3(1.,.937,.893),seed<.517?.181:.271);
  dye=mix(petal*vec3(.465,.328,.578),tip,smoothstep(.218,1.214,ray.y));
  dye*=ray.z*(1.-.136*ray.x*ray.x);
 }
 vec3 bounce=vec3(.48,.545,.635)*(.939+.306*n.z);
 vec3 light=bounce+solar*(.069+.654*max(0.,exposure)+.379*max(0.,-exposure));
 vec3 delta=at-visitor.xyz;
 vec2 ground=delta.xy-sun.xy*delta.z/max(.22,sun.z);
 float occlusion=exp2(-dot(ground,ground)*2251.)*visitor.w*smoothstep(.12,.5,sun.z)*(1.-twilight);
 float soft=exp2(-dot(delta,delta)*1236.)*visitor.w;
 float shade=mix(.182,1.,groveShadow(origin.xyz))*(1.-.406*occlusion-.293*soft);
 float top=.49+1.18*smoothstep(-.05,.761,position.z);
 colour=dye*light*shade*top;
 detail=vec3(ray.x,ray.z<0.?-1.:ray.y,coverage);
 gl_Position=projectWorld(at);
}`;
const fragment=`
centroid varying vec3 colour;
varying vec3 detail;
void main(){
 float s=detail.x,t=detail.y;
 float fine=1.-smoothstep(.058,.224,fwidth(s));
 float veins=.037*cos(21.*s+t)+.025*sin(38.*s-3.1*t)+.018*cos(67.*s+7.*t);
 float thread=1.-smoothstep(.008,.038+fwidth(s),abs(s+.028*sin(t*9.)));
 float f=t>0.?1.+fine*(veins-.184*thread*(1.-.83*t)):1.;
 gl_FragColor=vec4(f*colour,detail.z);
}`;
export function createPollen({group,shader,U,air,flowerGeometry}){
 const source=flowerGeometry||group.getObjectByName('Greenwood Margin 5')?.geometry;
 if(!source)return null;
 const g=corolla(source),material=shader(U,air+canopyShadow+vertex,fragment);
 Object.assign(material,{name:'Pleated petals and pollen',transparent:true,depthWrite:true,
  forceSinglePass:true,blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,
  blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.ZeroFactor});
 const stream=new T.InstancedInterleavedBuffer(new Float32Array(13*8),13).setUsage(T.DynamicDrawUsage);
 for(const [i,key] of ['origin','scaleInk','visitor','coverage'].entries())
  g.setAttribute(key,new T.InterleavedBufferAttribute(stream,i===3?1:4,i*4));
 const mesh=new T.Mesh(g,material),sphere=new T.Sphere();
 mesh.name='Wildflight / corolla';mesh.frustumCulled=false;mesh.matrixAutoUpdate=false;
 mesh.renderOrder=7;mesh.visible=false;group.add(mesh);
 const anchor=source.getAttribute('anchor'),scales=source.getAttribute('scales');
 const presence=source.getAttribute('presence'),data=stream.array;
 let n=0;
 function add(site,p,eye,fr,light){
  const x=site.rootX,y=site.rootY;
  const d2=(x-eye.x)**2+(y-eye.y)**2+(site.z-eye.z)**2;
  if(d2>=6.9**2||n>=data.length)return;
  sphere.center.set(x,y,site.z-.087);sphere.radius=1.24;
  if(!fr.intersectsSphere(sphere))return;
  // The forest pass has just compacted its visible instances. Copy only
  // the matching stem. Missing or faded stands never leave a floating cap.
  for(let i=0;i<source.instanceCount;i++){
   if(abs(anchor.getX(i)-x)>.001||abs(anchor.getY(i)-y)>.001)continue;
   const k=smooth((6.9-sqrt(d2))/3.51)*(presence?.getX(i)??1.);
   if(k<=0.)return;
   data[n++]=anchor.getX(i);data[n++]=anchor.getY(i);data[n++]=anchor.getZ(i);data[n++]=anchor.getW(i);
   data[n++]=scales.getX(i);data[n++]=scales.getY(i);data[n++]=scales.getZ(i);data[n++]=scales.getW(i);
   data[n++]=p.x;data[n++]=p.y;data[n++]=p.z;
   data[n++]=(1.-p.air)*light*(site.type===4?.42:1.);data[n++]=k;
   return;
  }
 }
 function flush(){
  g.instanceCount=n/13;mesh.visible=n>0;
  if(n){stream.clearUpdateRanges();stream.addUpdateRange(0,n);stream.needsUpdate=true}
  n=0;
 }
 return {add,flush,dispose(){group.remove(mesh);g.dispose();material.dispose()}};
}
