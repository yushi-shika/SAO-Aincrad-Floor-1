// Worker flights from the six occupied niches to flower heads in the same
// as-built border. Local metres. Keep buzz-sized details out of distant draws.
import * as T from '../../../work/node_modules/three/build/three.module.js';
import {beds,runs,sill} from './apiary-blooms.js';
import {hash} from './apiary-kit.js';
const {sin,cos,hypot,min,max,PI}=Math;
const clamp=x=>min(1,max(0,x));
const ease=t=>t*t*(3-2*t);
const centre=[281,1002];
const bronze=[.63,.258,.021],ochre=[.987,.477,.044],black=[.036,.021,.012],velvet=[.091,.046,.019],silver=[.632,.688,.667];
// Each target is a specific inflorescence on a plant within this bed.
const visit={
 10:[[0,3],[1,7],[0,6]],11:[[0,5],[2,3],[0,7]],12:[[2,5],[3,2],[2,0]],
 32:[[6,4],[7,3],[6,1]],33:[[6,6],[7,1],[7,2]],41:[[4,0],[5,1],[4,3]]
};
export function flowerHead(world,field,j){
 const [x,y,seed,rx,ry,h]=beds[field];
 const i=seed+j*7.236,a=seed*.727+j*2.39996,r=Math.sqrt(hash(i+33));
 const x0=x+rx*r*sin(a),y0=y+ry*r*cos(a),z0=world.height(x0+centre[0],y0+centre[1])-.03;
 return [x0+h*(.094*sin(i*5.1)+.108*sin(i)),y0+h*.123*cos(i),z0+h*(.436+.7*hash(i+13))*(1.-.27*r)+.019];
}
export function circuits(world){
 const paths=[],alt=world.height(...centre);
 for(const [x,y,a,n,seed0,crest] of runs)for(let k=0;k<n;k++){
  const id=seed0+k,z=sill(seed0,crest),u=(k-(n-1)*.5)*1.498,targets=visit[id];
  if(!targets)continue;
  const delta=.07*sin(id*8);
  for(let b=0;b<3;b++){
   const seed=id+.392*b,[field,i]=targets[b];
   const rise=.11+.38*hash(seed+12);
   const end=flowerHead(world,field,i);
   const v=-1.035-.012*hash(id);
   const bx=x+u*cos(a)+v*sin(a)-.048*sin(delta),by=y+v*cos(a)-u*sin(a);
   paths.push({start:[bx,by,alt+z+.117],end,seed,a,id,rise,j:i,field,
    period:5.3+hash(13*seed)*3.84,stagger:hash(seed+.64),heading:a+delta,
    side:(hash(seed+34)-.5)*.42,span:.83+.284*hash(seed+.414)});
  }
 }
 return paths;
}
export function drift(row,time,q){
 const t=(time/row.period+row.stagger)%1;
 const back=t>.49,u=clamp(back?(t-.544)/.376:(t-.044)/.378),v=back?1.-ease(u):ease(u);
 const {a,seed,rise,side,start:A,end:B}=row,r=v*(1.-v)*4;
 // Displace the outgoing and homeward arcs in the local horizontal plane.
 const lateral=side+(back?-.14:.141)+.129*sin(7.33*time+seed)+.063*sin(3.56*time-seed);
 const fwd=1.027+.129*cos(4.1*time-seed)+.052*sin(7.21*time+seed);
 q.x=A[0]+v*(B[0]-A[0])+r*(cos(a)*lateral-sin(a)*fwd);
 q.y=A[1]+v*(B[1]-A[1])-r*(sin(a)*lateral+cos(a)*fwd);
 q.z=A[2]+v*(B[2]-A[2])+r*(rise+.071*sin(time*6.8+seed)+.04*sin(13.5*time));
 q.air=clamp(r*4.21);q.clock=t;return q;
}
function model(){
 const p=[],tint=[],wing=[],index=[];
 function v(x,y,z,c,w=0){
  p.push(.001*x,.001*y,.001*z);tint.push(...c);wing.push(w);
  return wing.length-1;
 }
 function band(rows){
  let last;
  for(const [y,r,z,c] of rows){
   const ring=[];
   for(let i=0;i<8;i++){
    const a=i*PI/4;
    ring.push(v(r*cos(a),y,z+r*sin(a),c));
   }
   if(last)for(let i=0;i<8;i++){
    const j=(i+1)%8;
    index.push(last[i],last[j],ring[j],last[i],ring[j],ring[i]);
   }
   last=ring;
  }
 }
 band([[-15,.12,-2,black],[-12,3,-1.4,velvet],[-11.4,3.21,-1.3,bronze],[-9,4.5,-1,ochre],
  [-8.8,4.61,-1,black],[-6,4.85,-.76,velvet],[-5.83,4.86,-.75,ochre],[-3.51,4.25,-.28,ochre],
  [-3.4,4.22,-.31,black],[-1.63,3.48,-.21,velvet],[.3,4.55,.11,bronze],[2.7,4.85,.25,ochre],
  [5.81,3.67,.4,bronze],[6.53,2.82,.5,black],[8.56,3.26,.81,black],[11.44,1,.93,velvet],[11.76,.07,.87,black]]);
 for(const s of [-1,1]){
  const root=v(s,2,3.5,velvet,s),a=v(12*s,4.5,4,silver,s),b=v(17*s,.17,4,silver,s),
   c=v(14*s,-4.34,4,silver,s),d=v(5*s,-4.51,3.67,bronze,s);
  index.push(root,a,b,root,b,c,root,c,d);
  for(let j=0;j<3;j++)index.push(v(1.47*s,4-j*4,-1,black),v(4*s,3-j*4,-1,black),v((4.4+j)*s,5-j*6,-6,velvet));
 }
 const f=new T.InstancedBufferGeometry();
 f.setIndex(index);
 f.setAttribute('position',new T.Float32BufferAttribute(p,3));
 f.setAttribute('livery',new T.Float32BufferAttribute(tint,3));
 f.setAttribute('side',new T.Float32BufferAttribute(wing,1));
 return f;
}
export function createBees({world,group,shader,U}){
 const routes=circuits(world),geo=model(),count=routes.length;
 const values=new T.InstancedInterleavedBuffer(new Float32Array(count*8),8).setUsage(T.DynamicDrawUsage);
 geo.setAttribute('anchor',new T.InterleavedBufferAttribute(values,4,0));
 geo.setAttribute('bearing',new T.InterleavedBufferAttribute(values,4,4));
 const mat=shader(U,`
  attribute float side;
  attribute vec3 livery;
  attribute vec4 anchor,bearing;
  varying vec3 shade;
  void main(){
   vec3 p=position;
   if (abs(side)>.5){
    float a=bearing.z;
    p.x*=cos(a);p.z+=abs(position.x)*sin(a);
   }
   vec2 axis=bearing.xy;
   vec3 dir=vec3(axis.y,-axis.x,0.);
   vec3 along=vec3(axis,0.)*cos(bearing.w)+vec3(0.,0.,sin(bearing.w));
   vec3 v=anchor.xyz+anchor.w*(p.x*dir+p.y*along+p.z*cross(dir,along));
   shade=livery*(.55+.405*clamp(.365+position.z*100.,0.,1.));
   gl_Position=projectionMatrix*viewMatrix*vec4(v,1.);
  }`,`varying vec3 shade;void main(){gl_FragColor=vec4(shade,.97);}`);
 const batch=new T.Mesh(geo,mat);batch.frustumCulled=false;batch.visible=false;batch.name='Bees / bee boles';
 const sight=new T.Sphere(new T.Vector3(...centre,world.height(...centre)+1.1),7.94),q={},next={};
 group.add(batch);
 function show(fr,level,h,eye){
  batch.visible=h<0&&sight.distanceToPoint(eye)<12.5&&fr.intersectsSphere(sight);
  if(!batch.visible)return;
  const time=U.sceneTime.value,data=values.array;
  let i=0;
  for(const route of routes){
   drift(route,time,q);
   const x=centre[0]+q.x,y=centre[1]+q.y,r=hypot(x-eye.x,y-eye.y,q.z-eye.z);
   if(r>12||r<.18)continue;
   drift(route,time+.016,next);
   const dx=next.x-q.x,dy=next.y-q.y,g=hypot(dx,dy);
   const v=q.clock<.16?PI+route.heading:route.heading;
   const f=g>.00001?dx/g:sin(v),b=g>.00001?dy/g:cos(v);
   const wing=q.air*(.3+.98*sin(58.313*time+route.seed))+(1.-q.air)*.89;
   data[i++]=x;data[i++]=y;data[i++]=q.z;
   data[i++]=route.span*clamp((r-.18)*4.5)*clamp((12.-r)*.35);
   data[i++]=f;data[i++]=b;data[i++]=wing;
   data[i++]=q.air*max(-.42,min(.46,Math.atan2(next.z-q.z,g)));
  }
  geo.instanceCount=i/8;values.needsUpdate=true;batch.visible=i>0;
 }
 return {show,dispose(){group.remove(batch);mat.dispose();geo.dispose()}};
}
