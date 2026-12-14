// Breath, ears, lids, tail and a little attention for the near horses.
// Same contract as flock-motion.js: one CPU pose in the position buffer
// that the lit mesh and its depth copy share. The legs, hooves and shoes
// are never touched, so every foot stays where it was fitted to the turf.
// Records are the {kind:'animal',horse:{...}} marks of stockhorse.js.
import * as T from '../../../work/node_modules/three/build/three.module.js';
const {PI,sin,cos,floor,min,max,abs,hypot}=Math;
const tau=2*PI;
function ease(a,b,t){
 t=min(1,max(0,(t-a)/(b-a)));
 return t*t*(3-2*t);
}
function pulse(t,attack,hold,release){
 if(t<0||t>=release)return 0;
 return t<attack?ease(0,attack,t):1-ease(hold,release,t);
}
// A varied quiet interval, so two animals never keep the same loop.
function cue(t,seed,duration){
 const n=floor(t/duration);
 return t-duration*(n+.214+.165*sin(seed+n*7.931));
}
const unit=(a,b)=>{const v=[a[0]-b[0],a[1]-b[1],a[2]-b[2]],s=1/(hypot(v[0],v[1],v[2])||1);return [v[0]*s,v[1]*s,v[2]*s]};
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
// Rotation about a unit axis through a pivot, as nine numbers and a shift.
function hinge(out,axis,angle,p){
 const c=cos(angle),s=sin(angle),t=1-c,[x,y,z]=axis;
 out[0]=t*x*x+c;out[1]=t*x*y-s*z;out[2]=t*x*z+s*y;
 out[3]=t*x*y+s*z;out[4]=t*y*y+c;out[5]=t*y*z-s*x;
 out[6]=t*x*z-s*y;out[7]=t*y*z+s*x;out[8]=t*z*z+c;
 out[9]=p[0]-(out[0]*p[0]+out[1]*p[1]+out[2]*p[2]);
 out[10]=p[1]-(out[3]*p[0]+out[4]*p[1]+out[5]*p[2]);
 out[11]=p[2]-(out[6]*p[0]+out[7]*p[1]+out[8]*p[2]);
 return out;
}
// out = a after b
function after(out,a,b){
 const r=new Float64Array(12);
 for(let i=0;i<3;i++){
  for(let j=0;j<3;j++)r[i*3+j]=a[i*3]*b[j]+a[i*3+1]*b[3+j]+a[i*3+2]*b[6+j];
  r[9+i]=a[i*3]*b[9]+a[i*3+1]*b[10]+a[i*3+2]*b[11]+a[9+i];
 }
 out.set(r);return out;
}
function rig(r,dst){
 const h=r.horse,q=h.scale||1;
 const bias=3*r.start,rest=dst.slice(bias,3*r.end);
 const up=[0,0,1],fore=unit(h.fore,h.origin),side=unit(h.right,h.origin);
 const at=i=>{const k=3*i-bias;return [rest[k],rest[k+1],rest[k+2]]};
 // Ribs and flank: widest travel low on the barrel behind the girth. The
 // shoulder, the croup and everything below the elbow keep still.
 const chest=[];
 for(let i=r.start;i<h.limbs;i++){
  const p=at(i),d=[p[0]-h.girth[0],p[1]-h.girth[1],p[2]-h.girth[2]];
  const f=dot(d,fore)/q,x=dot(d,side)/q,z=d[2]/q;
  const along=ease(-.74,-.36,f)*(1-ease(.06,.4,f)),flank=.55+.45*ease(.12,-.5,f);
  const w=along*flank*ease(-.42,-.16,z)*(1-ease(.2,.36,z));
  if(w<.004)continue;
  const out=q*w*.0092*(x/.29),down=-q*w*.0036*ease(.02,-.3,z);
  chest.push(3*i,side[0]*out,side[1]*out,down);
 }
 const ribs=Float64Array.from(chest);
 // Tail: hangs from the dock, the skirt lags behind the bone.
 const sway=new Float32Array((h.neck-h.tail)*4);
 for(let i=h.tail;i<h.neck;i++){
  const p=at(i),d=[p[0]-h.dock[0],p[1]-h.dock[1],p[2]-h.dock[2]],o=(i-h.tail)*4;
  const depth=-d[2]/q,w=ease(.015,.34,depth);
  sway[o]=dot(d,side);sway[o+1]=d[2];sway[o+2]=w;sway[o+3]=ease(.3,1.05,depth);
 }
 // Neck and head turn about the base of the neck. The poll leads.
 const reach=unit(h.poll,h.withers),length=hypot(h.poll[0]-h.withers[0],h.poll[1]-h.withers[1],h.poll[2]-h.withers[2]);
 const bend=new Float32Array(h.head-h.neck);
 for(let i=h.neck;i<h.head;i++){
  const p=at(i);
  bend[i-h.neck]=ease(.08,.94,dot([p[0]-h.withers[0],p[1]-h.withers[1],p[2]-h.withers[2]],reach)/length);
 }
 const face=unit(h.muzzle,h.poll),brow=unit(h.brow,h.poll);
 let cheek=cross(face,brow);const cl=hypot(...cheek)||1;cheek=cheek.map(v=>v/cl);
 const ears=h.ears.map(e=>{
  const axis=unit(e.tip,e.pivot),long=hypot(e.tip[0]-e.pivot[0],e.tip[1]-e.pivot[1],e.tip[2]-e.pivot[2]);
  // Laid back means towards the crest: against the line of the face.
  const along=dot(face,axis);
  let back=[-face[0]+axis[0]*along,-face[1]+axis[1]*along,-face[2]+axis[2]*along];const bl=hypot(...back)||1;back=back.map(v=>v/bl);
  const weight=new Float32Array(e.end-e.start);
  for(let i=e.start;i<e.end;i++){
   const p=at(i);
   weight[i-e.start]=ease(.02,.3,dot([p[0]-e.pivot[0],p[1]-e.pivot[1],p[2]-e.pivot[2]],axis)/long);
  }
  return {...e,axis,back,weight};
 });
 // Lids: the upper one comes down over the globe, the lower barely rises.
 const eyes=h.eyes.map(e=>{
  const out=unit(e.out,e.centre);
  let lift=[brow[0]-out[0]*dot(brow,out),brow[1]-out[1]*dot(brow,out),brow[2]-out[2]*dot(brow,out)];
  const ll=hypot(...lift)||1;lift=lift.map(v=>v/ll);
  const lid=[];
  for(let i=e.start;i<e.ball;i++){
   const p=at(i),d=[p[0]-e.centre[0],p[1]-e.centre[1],p[2]-e.centre[2]];
   const y=dot(d,lift)/q,x=hypot(d[0]-lift[0]*y*q-out[0]*dot(d,out),d[1]-lift[1]*y*q-out[1]*dot(d,out),d[2]-lift[2]*y*q-out[2]*dot(d,out))/q;
   const span=1-ease(.012,.021,x);
   // travel in metres at a full blink: down for the upper lid, up for the lower
   const upper=span*ease(-.004,.004,y)*(1-ease(.011,.02,y))*(.004+max(0,y)),lower=span*ease(.002,-.004,y)*(1-ease(-.008,-.014,y))*.0025;
   const move=lower-upper;
   if(abs(move)<.00015)continue;
   const proud=span*.0042*(1-ease(.009,.016,abs(y)));
   lid.push(3*i,q*(lift[0]*move+out[0]*proud),q*(lift[1]*move+out[1]*proud),q*(lift[2]*move+out[2]*proud));
  }
  return {lid:Float64Array.from(lid),base:new Float32Array(lid.length/4*3)};
 });
 const phase=abs(.776*h.seed+1.071*h.origin[0]+.824*h.origin[1]);
 const rate=.172+.03*sin(phase*1.412),delay=phase*2.643;
 const N=new Float64Array(12),H=new Float64Array(12),E=new Float64Array(12),M=new Float64Array(12);
 function turn(m,from,to,weights,child){
  for(let j=from;j<to;j++){
   const k=3*j,i=k-bias,x=rest[i],y=rest[i+1],z=rest[i+2];
   const a=m[0]*x+m[1]*y+m[2]*z+m[9],b=m[3]*x+m[4]*y+m[5]*z+m[10],c=m[6]*x+m[7]*y+m[8]*z+m[11];
   if(!weights){dst[k]=a;dst[k+1]=b;dst[k+2]=c;continue}
   // A secondary joint blends from its already posed parent.
   const w=weights[j-from],u=child?dst[k]:x,v=child?dst[k+1]:y,h=child?dst[k+2]:z;
   dst[k]=u+(a-u)*w;dst[k+1]=v+(b-v)*w;dst[k+2]=h+(c-h)*w;
  }
 }
 const still=h.still,down=h.down,earsFrom=h.ears.length?h.ears[0].start:r.end;
 const keep=()=>{
  for(const e of eyes)for(let o=0,n=0;o<e.lid.length;o+=4,n+=3){
   const k=e.lid[o];
   e.base[n]=dst[k];e.base[n+1]=dst[k+1];e.base[n+2]=dst[k+2];
  }
 };
 keep();
 // Upload only what moved. Ears, lids and tail every frame. The flank and
 // the slow carriage of the head every other one.
 const quick=[[h.tail,h.neck]],slowly=[[r.start,h.limbs]];
 for(const e of h.ears)quick.push([e.start,e.end]);
 for(const e of h.eyes)quick.push([e.start,e.ball]);
 if(!still)slowly.push([h.neck,earsFrom]);
 function restore(){dst.set(rest,bias);keep()}
 let posed=false;
 function animate(t,amount,slow){
  const time=t+delay;
  const cycle=t*tau*rate+phase+.144*sin(.873*time);
  const breath=.861*sin(cycle)+.124*sin(2*cycle+.24)-.053*cos(3*cycle);
  const look=cue(time,phase,10.4+2.1*sin(phase*.841));
  const glance=pulse(look,.9,2.1,3.4),bearing=glance*sin(.54*time+phase);
  if(slow||!posed){
   // Flank
   const swell=amount*(.5+.5*breath);
   for(let o=0;o<ribs.length;o+=4){
    const k=ribs[o],i=k-bias;
    dst[k]=rest[i]+ribs[o+1]*swell;dst[k+1]=rest[i+1]+ribs[o+2]*swell;dst[k+2]=rest[i+2]+ribs[o+3]*swell;
   }
   // Attention: a slow look round, a nod with the breath. A tied head and
   // its rope keep still. A feeding one works its jaw over the hay.
   if(!still){
    const chew=down?pulse(cue(time+4.83,phase+1.7,5.2),.4,3.4,3.9):0,nibble=.5+.5*cos(time*7.6+.27*sin(time*4.1));
    const nod=down?.004+.012*chew*nibble:.006*breath+.014*glance+.005*sin(time*1.251);
    const yaw=down?.004*sin(time*.93)+.01*chew*sin(time*3.8):.008*sin(time*.929)+.034*bearing;
    after(N,hinge(M,up,amount*yaw,h.withers),hinge(N,side,amount*nod,h.withers));
    turn(N,h.neck,h.head,bend,false);
    const pitch=down?.014*chew*nibble:.008*sin(time*1.003)+.02*glance;
    hinge(H,cheek,amount*pitch,h.poll);
    after(H,hinge(M,up,amount*(.008*sin(time*.71)+.03*bearing),h.poll),H);
    after(H,N,H);
    turn(H,h.head,r.end,null,false);
    keep();
   }
   posed=true;
  }
  // Tail: an idle drift and, now and then, a swat with its recoil.
  const beat=cue(time,phase+17,7.6+1.9*cos(phase));
  const flick=pulse(beat,.16,.2,.52)-.42*pulse(beat-.34,.16,.2,.6);
  const dir=sin(phase*3.1+floor(time/7.6))>0?1:-1;
  const root=amount*(.03*sin(time*.71+phase)+.15*flick*dir);
  const tipLag=amount*(.028*sin(time*.71+phase-.9)+.19*(pulse(beat-.1,.18,.24,.6)-.42*pulse(beat-.46,.16,.2,.62))*dir);
  for(let i=h.tail,o=0;i<h.neck;i++,o+=4){
   const k=3*i,a=root*sway[o+2]+tipLag*sway[o+3],c=cos(a),s=sin(a);
   const x=sway[o],z=sway[o+1],dx=x*c-z*s-x,dz=x*s+z*c-z,j=k-bias;
   dst[k]=rest[j]+side[0]*dx;dst[k+1]=rest[j+1]+side[1]*dx;dst[k+2]=rest[j+2]+dz;
  }
  // Ears: each follows its own sound, and flicks back before the other.
  for(const ear of ears){
   const d=ear.side,s=phase+4.77*d;
   const dt=cue(time+d*1.369,s,5.3+1.1*sin(s));
   const flap=pulse(dt,.09,.16,.4)-.3*pulse(dt-.3,.09,.16,.36);
   const swivel=amount*(.16*sin(.37*time+s)+.09*sin(.83*time+2.1*s)+.22*bearing*d);
   const lay=amount*(.05*sin(.52*time+s)+.42*flap);
   after(E,hinge(M,ear.axis,swivel,ear.pivot),hinge(E,cross(ear.axis,ear.back),lay,ear.pivot));
   if(still)turn(E,ear.start,ear.end,ear.weight,false);
   else{
    // Root on the skull as it was last carried, tip on its own hinge.
    turn(H,ear.start,ear.end,null,false);
    after(E,H,E);turn(E,ear.start,ear.end,ear.weight,true);
   }
  }
  const wink=cue(time+2.97,phase-7.3,6.4+1.3*cos(phase*1.798));
  const blink=amount*pulse(wink,.085,.13,.29);
  for(const e of eyes){
   const {lid,base}=e;
   for(let o=0,n=0;o<lid.length;o+=4,n+=3){
    const k=lid[o];
    dst[k]=base[n]+lid[o+1]*blink;dst[k+1]=base[n+1]+lid[o+2]*blink;dst[k+2]=base[n+2]+lid[o+3]*blink;
   }
  }
 }
 hinge(H,up,0,h.poll);
 return {animate,restore,quick,slowly,start:bias,size:rest.length,counts:{ribs:ribs.length/4,lids:eyes.map(e=>e.lid.length/4)}};
}
export function stockhorseMotion(part,geo,stage){
 const records=part.motions?.filter(r=>r.kind==='animal'&&r.horse);
 if(stage!==2||!records?.length)return null;
 const position=geo.getAttribute('position'),dst=position.array;
 position.setUsage(T.DynamicDrawUsage);
 let poses,lastTime=NaN,lastSlow=NaN,live=false;
 return function update(time,range,handheld){
  // Faded out well inside the 46 m at which the middle shell takes over,
  // so no horse changes its pose at the change of detail.
  const amount=1-ease(22,44,range);
  if(!amount&&!live)return false;
  const step=.889/(handheld?30:60),elapsed=time-lastTime;
  if(live&&amount&&elapsed>=0&&elapsed<step)return true;
  lastTime=time;
  if(!poses)poses=records.map(r=>rig(r,dst));
  const waited=time-lastSlow,slow=!(waited>=0&&waited<1.9*step)||!live||!amount;
  if(slow)lastSlow=time;
  position.clearUpdateRanges();
  for(const p of poses){
   if(amount)p.animate(time,amount,slow);else p.restore();
   for(const [a,b] of p.quick)position.addUpdateRange(3*a,3*(b-a));
   if(slow)for(const [a,b] of p.slowly)position.addUpdateRange(3*a,3*(b-a));
  }
  position.needsUpdate=true;
  live=!!amount;
  return true;
 };
}
