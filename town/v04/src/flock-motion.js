// One CPU pose per *near* flock. The lit mesh and its depth copy share
// this position buffer. UVs, baked light, grazing tufts, legs and every
// split hoof stay in the surveyed rest mesh. No extra materials or draws.
import * as T from '../../../work/node_modules/three/build/three.module.js';
const {PI,sin,cos,floor,min,max,abs}=Math;
const tau=2*PI;
const up=new T.Vector3(0,0,1);
const unit=(a,b)=>new T.Vector3(a[0]-b[0],a[1]-b[1],a[2]-b[2]).normalize();
function ease(a,b,t){
 t=min(1,max(0,(t-a)/(b-a)));
 return t*t*(3-2*t);
}
function pulse(t,attack,hold,release){
 if(t<0||t>=release)return 0;
 return t<attack?ease(0,attack,t):1-ease(hold,release,t);
}
// Vary the quiet interval too. A ewe and lamb can attend to the same
// side of a pen without ever mirroring the same loop.
function cue(t,seed,duration){
 const n=floor(t/duration);
 return t-duration*(n+.214+.165*sin(seed+n*7.931));
}
function pivot(matrix,p){
 const e=matrix.elements,[x,y,z]=p;
 e[12]=x-(x*e[0]+y*e[4]+z*e[8]);
 e[13]=y-(x*e[1]+y*e[5]+z*e[9]);
 e[14]=z-(x*e[2]+y*e[6]+z*e[10]);
 return matrix;
}
// Vertices are contiguous ranges in the original main part. For a
// secondary joint such as an ear, blend from its already posed parent.
function rotate(dst,rest,bias,start,end,matrix,weights=null,child=false){
 const e=matrix.elements;
 for(let j=start;j<end;j++){
  const k=j*3,i=k-bias,x=rest[i],y=rest[i+1],z=rest[i+2];
  const a=e[0]*x+e[4]*y+e[8]*z+e[12];
  const b=e[1]*x+e[5]*y+e[9]*z+e[13];
  const c=e[2]*x+e[6]*y+e[10]*z+e[14];
  if(!weights){dst[k]=a;dst[k+1]=b;dst[k+2]=c;continue}
  const w=weights[j-start];
  const u=child?dst[k]:x,v=child?dst[k+1]:y,h=child?dst[k+2]:z;
  dst[k]=u+(a-u)*w;dst[k+1]=v+(b-v)*w;dst[k+2]=h+(c-h)*w;
 }
}
// The fleece is drawn as fans of triangles around one raised tip: seven
// on the body, six on the neck. Find them in the surveyed mesh. Only the
// tips are loosened, so every root stays on the skin it was fitted to.
// With a full breath the widest tip still travels under 11 mm.
const gale=[.9152,.4027],REACH=.0062;
function locks(rest,bias,from,to,fan,q){
 const first=[],data=[];
 const same=(a,b)=>rest[a]===rest[b]&&rest[a+1]===rest[b+1]&&rest[a+2]===rest[b+2];
 scan:for(let i=from;i+3*fan<=to;i++){
  const k=3*i-bias,tip=k+6;
  for(let j=0;j<fan;j++)if(!same(tip,k+9*j+6)||!same(k+9*j+3,k+9*((j+1)%fan)))continue scan;
  let nx=0,ny=0,nz=0,reach=0,lift=0;
  for(let j=0;j<fan;j++){
   const a=k+9*j,b=k+9*((j+1)%fan);
   const ax=rest[a]-rest[tip],ay=rest[a+1]-rest[tip+1],az=rest[a+2]-rest[tip+2];
   const bx=rest[b]-rest[tip],by=rest[b+1]-rest[tip+1],bz=rest[b+2]-rest[tip+2];
   nx+=ay*bz-az*by;ny+=az*bx-ax*bz;nz+=ax*by-ay*bx;
   reach=max(reach,Math.hypot(ax,ay,az));
  }
  i+=3*fan-1;
  // A brass stud on the collar closes with the same fan. It is rigid.
  const area=Math.hypot(nx,ny,nz);
  if(reach<.017*q||area<1e-9)continue;
  // The rim is wound the other way on the mirrored flank, but a tip
  // always stands proud of its own rim.
  for(let j=0;j<fan;j++){
   const a=k+9*j;
   lift-=(rest[a]-rest[tip])*nx+(rest[a+1]-rest[tip+1])*ny+(rest[a+2]-rest[tip+2])*nz;
  }
  const s=(lift<0?-1:1)/area;nx*=s;ny*=s;nz*=s;
  // Wool lies over where the wind runs along the body, is pressed in on
  // the weather side and lifts a little in the lee. The belly is sheltered.
  const into=gale[0]*nx+gale[1]*ny,along=gale[0]*rest[tip]+gale[1]*rest[tip+1];
  const grain=abs(sin(91.7*rest[tip]+47.3*rest[tip+1]+63.1*rest[tip+2]));
  const open=REACH*q*(.42+.58*ease(-.62,.28,nz))*(.72+.28*grain),turn=5.3*along-5.1*grain;
  first.push(k+bias+6);
  data.push(open*(gale[0]-.66*into*nx),open*(gale[1]-.66*into*ny),-open*.66*into*nz,cos(turn),sin(turn));
 }
 return {first:Int32Array.from(first),data:Float32Array.from(data),fan};
}
// Lean every tip downwind in a gust, with a slower ripple that combs
// from the weather side across the back. No trigonometry per lock.
function comb(dst,set,lean,ripple,counter){
 const {first,data,fan}=set;
 for(let n=0,o=0;n<first.length;n++,o+=5){
  const w=lean+ripple*data[o+3]-counter*data[o+4];
  const x=w*data[o],y=w*data[o+1],z=w*data[o+2];
  for(let j=0,k=first[n];j<fan;j++,k+=9){dst[k]+=x;dst[k+1]+=y;dst[k+2]+=z}
 }
}
function rig(r,dst){
 const {q,root,shoulder,poll,down,ram}=r;
 const f=unit(r.forward,root),side=new T.Vector3(-f.y,f.x,0);
 const cheek=unit(r.across,poll),top=unit(r.crown,poll);
 const face=new T.Vector3().crossVectors(cheek,top).normalize();
 const neckAxis=unit(poll,shoulder);
 const length=Math.hypot(poll[0]-shoulder[0],poll[1]-shoulder[1],poll[2]-shoulder[2]);
 const bias=3*r.start,rest=dst.slice(bias,3*r.end);
 const width=new Float32Array((r.tail-r.start)*3);
 const dock=new Float32Array(r.legs-r.tail);
 const bend=new Float32Array(r.head-r.neck);
 const lip=new Float32Array(r.end-r.head);
 const dot=(i,p,axis)=>{
  const k=3*i-bias;
  return (rest[k]-p[0])*axis.x+(rest[k+1]-p[1])*axis.y+(rest[k+2]-p[2])*axis.z;
 };
 // A shallow change in the rib cage carries each lock of wool. Keep it
 // away from the rump and shoulder joints, including on a cross slope.
 for(let i=r.start;i<r.tail;i++){
  const j=3*i-bias,x=dot(i,root,f)/q,y=dot(i,root,side)/q;
  const z=(rest[j+2]-root[2])/q-x*r.sx-y*r.sy;
  const ribs=q*(1-ease(.081,.484,abs(x+.027)));
  const expansion=ribs*.0232*y;
  width[j]=side.x*expansion;width[j+1]=side.y*expansion;
  width[j+2]=ribs*(.0023+.0172*(z-.62));
 }
 for(let i=r.tail;i<r.legs;i++)dock[i-r.tail]=ease(.006,.121,-dot(i,r.dock,up)/q);
 for(let i=r.neck;i<r.head;i++){
  // Keep the pendant rigid at the middle neck station.
  bend[i-r.neck]=r.bell!==undefined&&i>=r.bell ? .631 : ease(.022,.892,dot(i,shoulder,neckAxis)/length);
 }
 for(let i=r.head;i<r.end;i++){
  lip[i-r.head]=ease(.166,.26,dot(i,poll,face)/q)*(1-ease(-.055,-.019,dot(i,poll,top)/q));
 }
 const ears=r.ears.map(a=>{
  const weight=new Float32Array(a.end-a.start);
  for(let i=a.start;i<a.end;i++)weight[i-a.start]=ease(.007,.095,a.side*dot(i,a.pivot,cheek)/q);
  return {...a,weight};
 });
 const eyes=r.eyes.map(a=>{
  const lid=new Float32Array(a.end-a.start);
  for(let i=a.start;i<a.end;i++)lid[i-a.start]=dot(i,a.pivot,top)+.0008*q;
  return {...a,lid};
 });
 const fleece=locks(rest,bias,r.start,r.tail,7,q);
 const mane=locks(rest,bias,r.neck,r.bell??r.head,6,q);
 // The south-westerly gust of harvest-wind.js and the nearby grass. It
 // reaches each animal of a flock at its own moment.
 const press=.218*root[0]+.116*root[1],flow=.227*root[0]+.301*root[1];
 const neck=new T.Matrix4(),head=new T.Matrix4(),hinge=new T.Matrix4(),turn=new T.Matrix4();
 const crown=new T.Vector3(),bite=new T.Vector3();
 const phase=abs(.776*r.seed+1.071*root[0]+.824*root[1]);
 const age=q<.78 ? 1.215 : ram ? .911 : 1;
 const rate=(.327+.055*(1+sin(phase*1.412)))*age;
 const delay=phase*2.643;
 function animate(t,amount){
  const time=age*t+delay;
  const cycle=t*tau*rate+phase+.144*sin(.873*time);
  const breath=.861*sin(cycle)+.124*sin(2*cycle+.24)-.053*cos(3*cycle);
  const swell=amount*breath;
  for(let i=0;i<width.length;i++)dst[bias+i]=rest[i]+width[i]*swell;
  const gust=sin(1.22*t+press),drift=sin(1.173*t+flow+.712*gust);
  const blow=amount*ease(0,1,drift)*(.597+.403*gust);
  const lean=.62*blow,ripple=.38*blow*sin(2.27*t),counter=.38*blow*cos(2.27*t);
  if(blow)comb(dst,fleece,lean,ripple,counter);
  // A short lateral tail swat and a smaller recoil, rooted at the dock.
  const beat=cue(time,phase+17.,8.91+1.31*cos(phase));
  const flick=pulse(beat,.143,.166,.359)-.415*pulse(beat-.268,.126,.147,.42);
  const sideward=amount*(.019*sin(time*1.43)+.384*flick*sin(phase+1.27*time));
  hinge.makeRotationAxis(f,sideward).premultiply(turn.makeRotationAxis(side,.194*amount*abs(flick)));
  rotate(dst,rest,bias,r.tail,r.legs,pivot(hinge,r.dock),dock);
  // Roll back the upper neck first. A grazing animal can lift its nose,
  // but the fitted rest pose is the lower limit of a bite.
  const cycleTime=cue(time,phase,9.51+1.866*sin(phase*.841));
  const glance=pulse(cycleTime,.733,1.712,2.926);
  const attention=glance*sin(.54*time+phase);
  const chew=(down ? .903 : .53)*pulse(cue(time+4.83,phase+1.7,6.83),.394,2.88,3.19);
  const nibble=.5+.5*cos(time*7.85+.273*sin(time*4.1));
  const nod=down ? .005+.067*glance+.019*nibble*chew : .0094*breath+.0173*glance+.007*sin(time*1.251);
  const yaw=(down ? .008 : .013)*sin(time*.929)+attention*(down ? .017 : .048);
  neck.makeRotationAxis(side,-amount*nod).premultiply(turn.makeRotationAxis(up,amount*yaw));
  pivot(neck,shoulder);
  rotate(dst,rest,bias,r.neck,r.head,neck,bend);
  if(blow)comb(dst,mane,.8*lean,.8*ripple,.8*counter);
  const pitch=down ? .042*glance+.016*chew*nibble : .011*sin(time*1.003)+.013*chew*nibble+.034*glance;
  head.makeRotationAxis(cheek,-amount*pitch)
   .premultiply(turn.makeRotationAxis(up,amount*(.011*sin(time*.71)+.046*attention)))
   .premultiply(turn.makeRotationAxis(face,amount*(.007*sin(.853*time)+.023*attention)));
  pivot(head,poll).premultiply(neck);
  rotate(dst,rest,bias,r.head,r.end,head);
  // Open the lower lip on an oblique stroke when chewing. The muzzle
  // leather, nostrils and the top of the snout remain part of the skull.
  if(chew>.001){
   bite.copy(cheek).multiplyScalar(.0043*sin(7.85*time))
    .addScaledVector(top,(down ? .0051 : -.0064)*nibble).multiplyScalar(q*amount*chew);
   for(let i=0;i<lip.length;i++){
    const a=lip[i];if(a===0)continue;
    const j=3*(r.head+i);
    dst[j]+=a*bite.x;dst[j+1]+=a*bite.y;dst[j+2]+=a*bite.z;
   }
  }
  // One ear twitches before the other. The skin immediately around the
  // ear root stays on the poll. A ram has less clearance beside his horns.
  for(const ear of ears){
   const d=ear.side,s=phase+4.77*d;
   const dt=cue(time+d*1.369,s,4.84+.897*sin(s));
   const flap=pulse(dt,.081,.115,.285)-.34*pulse(dt-.218,.079,.138,.28);
   const lift=amount*d*(.026*sin(.891*time+d)+.119*flap+.071*glance);
   const back=amount*d*((ram ? .153 : .251)*flap+.027*cos(time*.82-d)+attention*.096);
   hinge.makeRotationAxis(face,lift).premultiply(turn.makeRotationAxis(top,back));
   pivot(hinge,ear.pivot).premultiply(head);
   rotate(dst,rest,bias,ear.start,ear.end,hinge,ear.weight,true);
  }
  const glanceTime=cue(time+2.97,phase-7.3,5.32+1.012*cos(phase*1.798));
  if(glanceTime>=0&&glanceTime<.246){
   crown.copy(top).transformDirection(head);
   for(const e of eyes){
    const blink=amount*.946*pulse(glanceTime+e.side*.005,.072,.112,.232);
    for(let j=0;j<e.lid.length;j++){
     const i=3*(e.start+j),d=e.lid[j]*blink;
     dst[i]-=crown.x*d;dst[i+1]-=crown.y*d;dst[i+2]-=crown.z*d;
    }
   }
  }
 }
 return {animate,restore(){dst.set(rest,bias)},start:bias,size:rest.length};
}

export function flockMotion(part,geo,stage){
 const records=part.motions?.filter(r=>r.kind==='sheep');
 if(stage!==2||!records?.length)return null;
 const position=geo.getAttribute('position'),dst=position.array;
 position.setUsage(T.DynamicDrawUsage);
 let poses,lastTime=NaN,live=false;
 return function update(time,range,handheld){
  // The nearest detail transition is 56 m. Fade well before this so no
  // creature changes its rest pose when the distant shell takes over.
  const amount=1-ease(24.,48.,range);
  if(!amount&&!live)return false;
  // Use the real sample time. Idle phones redraw at 20 Hz, which is not
  // a divisor of the 30 Hz active rate. Quantising time to 30 Hz would
  // make every other ear movement jump twice as far as its predecessor.
  const elapsed=time-lastTime;
  if(live&&amount&&elapsed>=0&&elapsed<.889/(handheld?30:60))return true;
  lastTime=time;
  if(!poses)poses=records.map(r=>rig(r,dst));
  position.clearUpdateRanges();
  for(const p of poses){
   if(amount)p.animate(time,amount);else p.restore();
   position.addUpdateRange(p.start,p.size);
  }
  position.needsUpdate=true;
  live=!!amount;
  return true;
 };
}
