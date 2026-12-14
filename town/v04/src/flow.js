import * as T from '../../../work/node_modules/three/build/three.module.js';
import {mustSection} from './press-channel.js';
import {dropOffset,courses,parcel,aperture,gravity} from './flow-courses.js';
import {dewFloorZ,strandDropTo,gutterY} from './fog-dew.js';
import {flowVertex,flowFragment} from './flow-light.js';
const {PI,sin,cos,hypot,sqrt,min,max,round}=Math;
const TAU=PI*2;

// A horizontal outlet cannot turn every cross-section with the free
// trajectory: g*r/v² > 1 would make the underside fold back into the lip.
// Limit rotation at release, then stretch the tilted minor axis by sec(delta)
// to preserve the cross-section normal to the local velocity.
export function cascadeSection(q,t){
 const l=Math.hypot(q.v0[0],q.v0[1]),drop=gravity*Math.max(0,t);
 const rise=drop/Math.max(l,1.51*gravity*(q.cascade?.379:q.r)/l);
 const slope=drop/l;
 const stretch=Math.hypot(1,slope)/(1+rise*slope);
 return [rise*stretch,stretch];
}

// Cross-sectional map with an analytic area correction. The lower
// semicircle follows the pipe. The upper segment is almost flat where
// it leaves the rim, then converges to a round jet in the first metres.
export function spillSection(u,cascade){
 if(!cascade)return [1,0,1];
 const t=min(1,Math.max(0,u/.245)),out=1-t*t*(3-2*t);
 const b=1-.81*out,c=.66*out;
 return [b,c,Math.sqrt(2/(1+b*(1+.25*c)))];
}

// One packet per fountain. All its nozzles and drops share the same clock.
// The only data updated during a frame are the existing time and the draw
// range. Indices are ordered from the bodies of the jets to the finest mist.
export function buildSpill(frame){
 const jets=courses(frame);if(!jets.length)return null;
 const p=[],n=[],attrs=[],style=[],sections=[[],[],[]];
 const anchor=new T.Vector3(frame.x,frame.y,frame.z),large=jets.some(q=>q.cascade);
 let state=0x31b4ae23;
 const unit=()=>((state=Math.imul(1664525,state)+1013904223)>>>0)/4294967296;
 function vertex(P,N,a,b,c,d,kind,q,id=0,fine=false){
  p.push(P[0]-frame.x,P[1]-frame.y,P[2]-frame.z);n.push(...N);
  attrs.push(a,b,c,d);// All a drop's components must share an epoch, including the impact sheet.
  const delay=dropOffset(frame,q);
  // Body vertices carry the whole flight time so short arcs can keep a
  // train of ripples in flight. Ripple planes carry their local jet radius.
  const param=kind===0||kind===7||kind===8?q.dt:kind===1&&!q.drip?-aperture(q,q.dt):q.drip?(kind===2?.335+q.dt:1):(fine?-1:0);
  style.push(kind,q.cascade?1:q.juice?2:q.thread?3:q.sleeve?4:-delay,q.seed+id,param);
 }
 const corners=[[-1,-1],[1,-1],[1,1],[-1,1]];
 function quad(i,group){sections[group].push(i,i+1,i+2,i,i+2,i+3)}
 function stream(q,count,sides){
  const [vx,vy,vz]=q.v0,l=hypot(vx,vy),ex=l>1e-8?-vy/l:0,ey=l>1e-8?vx/l:1;
  let idx=p.length/3;
  const bore=q.bore?(q.cascade?10:2):0;
  for(let k=-bore;k<=count;k++){
   const u=Math.max(0,k)/count,t=u*q.dt;
   const centre=parcel(q,t),vz1=vz-t*gravity,speed=hypot(l,vz1);
   const [ahead,up]=q.cascade?cascadeSection(q,t):[-vz1/speed,l/speed];
   const age=k<0?q.bore*k/(bore*l):t;
   if(k<0){centre[0]+=vx*age;centre[1]+=vy*age;centre[2]+=vz*age}
   const [bowl,curve,equivalent]=spillSection(u,q.cascade);
   const [top,across,depth]=q.juice?mustSection(u):[bowl,1,1];
   const r=aperture(q,t)*equivalent;
   for(let j=0;j<sides;j++){
    const a=TAU*j/sides,cs=across*cos(a),vertical=depth*sin(a);
    const sn=vertical<=0?vertical:vertical*top*(1+curve*cs*cs);
    const normal=[ex*cs+ey*ahead*sn,ey*cs-ex*ahead*sn,up*sn];
    vertex(centre,normal,u,age,r,a,0,q);
    if(k> -bore){
     const i=idx+j,jj=idx+(j+1)%sides;
     // E cross (T cross E) = T. Wind the visible side outwards.
     sections[0].push(i-sides,jj-sides,jj,i-sides,jj,i);
    }
   }
   idx+=sides;
  }
 }
 // Parcels of spray leave the same source as the main water column.
 // Their horizontal velocity differs slightly, so the edge breaks up
 // under gravity without ever forming a separate parallel stream.
 function shed(q){
  for(let i=0;i<998;i++){
   const off=TAU*unit(),drift=.047+.201*unit()**1.51;
   const velocity=[q.v0[0]+cos(off)*drift,q.v0[1]+sin(off)*drift,q.v0[2]];
   const first=p.length/3,r=.0040+.0098*(unit()**2.8),offset=unit();
   for(const [u,v] of corners)vertex(q.start,velocity,u,v,r,offset,7,q,offset);
   quad(first,i%3===0?1:2);
  }
 }
 // Fine, finite tongues of liquid detach from the shoulder of a thick jet.
 // Keep the radial direction in the plane perpendicular to the trajectory.
 // The clock and the curvature match the main column, even on a cut.
 function tongues(q){
  const [vx,vy]=q.v0,l=hypot(vx,vy),ex=-vy/l,ey=vx/l;
  const ways=10,sides=5,rows=88;
  for(let i=0;i<ways;i++){
   const angle=TAU*(i+.116*sin(9.688*i))/ways,seed=(i+.5)*7.8237;
   for(let k=0;k<=rows;k++){
    const u=.17+.83*k/rows,t=u*q.dt,r=aperture(q,t),h=gravity*t/Math.hypot(l,gravity*t);
    const z=l/Math.hypot(l,gravity*t),arc=parcel(q,t),base=p.length/3;
    for(let j=0;j<sides;j++){
     const a=TAU*j/sides,cs=cos(a),sn=sin(a);
     vertex(arc,[ex*cs+ey*h*sn,ey*cs-ex*h*sn,z*sn],u,t,r,angle,8,q,seed);
     if(k){
      const a=base+j,b=base+(j+1)%sides;
      sections[1].push(a-sides,b-sides,b,b,a,a-sides);
     }
    }
   }
  }
 }
 function ripples(q){
  let a=parcel(q,q.dt);a[2]+=q.cascade?.014:.0024;
  const first=p.length/3;
  const R=q.limit;
  if(q.filmBed){
   // One impact lands along a crease of a sloping runnel. Fold the two
   // halves up the sides of its actual ribbon and keep the wave continuous.
   const [x0,y0]=strandDropTo;
   for(const half of [-1,0]){
    const start=p.length/3;
    for(const [u,w] of corners){
     const v=half+.5*(w+1),x=x0+R*u,y=y0+R*v;
     vertex([frame.x+frame.c*x+frame.s*y,frame.y-frame.s*x+frame.c*y,
      frame.z+dewFloorZ(x,y-gutterY)+.00066],[0,0,1],u,v,R,q.dt,1,q);
    }
    quad(start,0);
   }
   return;
  }
  for(const [u,v] of corners){
   vertex([a[0]+R*u,a[1]+R*v,a[2]],[0,0,1],u,v,R,q.dt,1,q);
  }
  quad(first,0);
 }
 // Aerated meniscus at the foot of a plunging spout. The projected
 // ripple alone is nearly invisible when looking across the rim.
 function plunge(q){
  const foot=aperture(q,q.dt),height=min(.34*q.limit,.013+1.73*foot);
  const radius=min(q.limit*.48,foot*3.84+.014);
  const n=24;
  const radial=[.52*foot,.98*foot,foot+(radius-foot)*.41,radius];
  for(let i=0;i<4;i++){
   const ring=p.length/3;
   for(let j=0;j<n;j++){
    const a=TAU*j/n,x=cos(a),y=sin(a),r=radial[i];
    vertex([q.end[0]+x*r,q.end[1]+y*r,q.end[2]+.0025],
     [x*.8,y*.8,.6],x,y,i/3,height,9,q);
    if(!i)continue;
    const c=ring+j,b=ring+(j+1)%n;
    sections[1].push(c-n,c,b,c-n,b,b-n);
   }
  }
 }
 function scatter(q){
  const big=q.cascade,impact=aperture(q,q.dt),groups=big?338:q.drip?5:min(38,round(14+230*q.r));
  for(let i=0;i<groups;i++){
   const id=unit(),a=TAU*unit(),first=p.length/3,sp=unit(),v=unit();
   const fineJet=min(1,q.r/.021);
   const high=big?.036+.863*sp*sp:(.006+(.076+q.r*.51)*sp*sp)*fineJet;
   // Vz0 = gT/2. Every parcel returns to the elevation it started at.
   const T=sqrt(8*high/gravity);
   const start=impact*(.41+1.19*unit()),end=min(q.limit*.765,big?.18+.26*v+1.441*sp:(.033+(.05+q.r*1.46)*sp+.057*v)*fineJet);
   const source=[q.end[0]+start*cos(a),q.end[1]+start*sin(a),q.end[2]+.002];
   const size=(big?.0037+.0139*unit():(.002+.0062*unit())*sqrt(fineJet))*(1.16-.43*sp);
   // Path is a displacement from the initial radial offset. Keep the
   // entire ballistic centre line, plus its bead, within the water.
   const travel=big?end:max(0,min(end,q.limit-start-size*1.5));
   const path=[travel*cos(a),travel*sin(a),T];
   for(const [u,w] of corners)vertex(source,path,u,w,size,id,2,q,id,i%3!==0);
   quad(first,i%3===0?1:2);
  }
  if(!big)return;
  // A crown of entrained air, thrown up from around the impact.
  // Lift it in clumps with varied flight times and an outward velocity.
  // It is composed of small opaque flecks inside larger, softer droplets.
  for(let i=0;i<174;i++){
   const id=unit(),a=TAU*unit(),first=p.length/3;
   const reach=unit(),sp=unit(),splashRadius=.047+reach*.298;
   const speed=.46+1.58*sp+.41*unit(),time=2*speed/gravity;
   const source=[q.end[0]+splashRadius*cos(a),q.end[1]+splashRadius*sin(a),q.end[2]+.027];
   const push=(.5+1.63*unit())*time;
   const path=[push*cos(a)+q.v0[0]*time*.15,push*sin(a)+q.v0[1]*time*.15,time];
   const size=(.024+.065*unit())*(1.126-.414*sp);
   for(const [u,w] of corners)vertex(source,path,u,w,size,id,6,q,id);
   quad(first,i%4?1:0);
  }
  // Mist moves away from the impact towards the lee of the falls.
  for(let i=0;i<14;i++){
   const a=TAU*unit(),id=unit(),first=p.length/3,mag=.72+1.42*unit(),size=.37+unit()*.49;
   const path=[cos(a)*mag+.428,sin(a)*mag+.196,.367+unit()*.849];
   for(const [u,v] of corners)vertex(q.end,path,u,v,size,id,3,q,id);
   quad(first,1);
  }
 }
 for(const q of jets){
  if(!q.drip)stream(q,q.cascade?111:33,q.cascade?28:q.juice?20:12);
  if(q.cascade){tongues(q);shed(q)}
  ripples(q);
  if(q.sleeve)plunge(q);
  scatter(q);
  if(q.drip){
   const start=p.length/3;
   for(const [u,v] of corners)vertex(q.start,[q.v0[0],q.v0[1],q.v0[2]],u,v,q.r,q.dt,5,q);
   quad(start,0);
  }
 }
 const geo=new T.BufferGeometry();
 for(const [name,data,width] of [['position',p,3],['normal',n,3],['liquid',attrs,4],['source',style,4]])
  geo.setAttribute(name,new T.Float32BufferAttribute(data,width));
 geo.setIndex(sections.flat());geo.computeBoundingSphere();
 const bounds=geo.boundingSphere.clone();
 bounds.radius+=large?3.5:1.04;
 bounds.center.add(anchor);
 return {geo,anchor,bounds,large,counts:[sections[0].length,sections[0].length+sections[1].length,geo.index.count]};
}
export function createFlow({group,U,air,shader},registry){
 U.courseQuality={value:1};
 const packets=registry.map(f=>buildSpill(f)).filter(Boolean);
 const mat=shader(U,air+flowVertex,flowFragment);
 mat.name='Water / Gravity, splash and froth';
 mat.transparent=true;mat.depthWrite=false;mat.side=T.FrontSide;
 for(const a of packets){
  const mesh=new T.Mesh(a.geo,mat);
  mesh.position.copy(a.anchor);mesh.matrixAutoUpdate=false;mesh.updateMatrix();
  mesh.frustumCulled=false;mesh.visible=false;mesh.renderOrder=14;
  mesh.name='Water / Outlet '+a.anchor.x.toFixed(2);
  a.mesh=mesh;group.add(mesh);
 }
 function show(fr,q,h,eye){
  U.courseQuality.value=q===0?.75:1;
  for(const b of packets){
   const range=b.bounds.distanceToPoint(eye);
   b.mesh.visible=range<(b.large?419:126)&&fr.intersectsSphere(b.bounds)&&(h<0||b.large&&range<181);
   if(!b.mesh.visible)continue;
   const far=b.large?157:54,mid=b.large?84:22;
   const quality=q===0?.75:1;
   b.geo.setDrawRange(0,b.counts[range<mid*quality?2:range<far*quality?1:0]);
  }
 }
 function dispose(){for(const a of packets){a.mesh.removeFromParent();a.geo.dispose()}mat.dispose()}
 return {show,dispose};
}
