// Both palms are fitted to the actual surfaces at each workyard.
// Coordinates in centimetres, from the worker's boots: left, ahead, above.
import {joineryTask} from './hand-joinery.js';
import {pressTask} from './hand-press.js';
import {sheafTask} from './hand-sheaf.js';
import {oilTask} from './hand-oil.js';
const blend=(a,b,t)=>a+(b-a)*t;
const tasks={
 'Road / sawyer / Willem':joineryTask,
 'Road / olive / Theo':oilTask,
 'Road / ceramic / Jelte':{both:true,look:[0,67.2,102],key:turnClay},
 'Road / cider / Hein':pressTask,
 'Road / harvest / Adael':sheafTask
};
export function workbench(name){return tasks[name]}

// The index finger pushes the rim. The left hand finds the foot of the
// pot first. Both hands then draw upwards with a different radius and
// pressure at each height, following the turned profile, not a cylinder.
function turnClay(e,j,n){
 const work=e?.kind==='work',i=work?j-e.a:0,end=work?e.b-e.a:0;
 const breath=Math.sin(2*Math.PI*j/n),rest=!work||!i||i===end;
 const lean=rest?0:i===1?.96:i===end-1?.54:1;
 const steady=(x,y,z,cross,down,roll)=>({x,y,z,cross,down,roll});
 const brace=(s,w,h)=>steady(s*w,60.5,h,-s*.17,Math.min(.25,.09+(107-h)*.019),s*.14);
 const high=e?.name==='reach',short=e?.name==='press';
 let right=steady(-19.2+.56*breath,24,93.6+.48*breath,.59,1.08,-.29);
 let left=steady(21+.52*breath,23.6,87.5-.61*breath,-.32,1.1,.22);
 if(!rest){
  const level=high?101:short?104:99;
  if(i===1)right=steady(-1,41.8,93.20,.92,.94,-.73);
  else if(i===2)right=steady(-18.4,48.4,93.20,.42,.70,-.73);
  else if(i===end-1)right=steady(-23,40,102,.22,.33,-.37);
  else right=brace(-1,(short?[17.19]:high?[18.06,17.15]:[18.51,17.90,16.98])[i-3],level+(i-3)*3.1);
  if(i===1)left=steady(23,45.5,104,-.17,.25,.09);
  else if(i===end-1)left=steady(21,44,105,-.15,.24,.11);
  else left=brace(1,(short?[17.22,16.78]:high?[17.39,17.29,16.97]:[17.15,17.41,17.22,16.78])[i-2],level+.8+(i-2)*2.5);
 }
 return {...right,other:left,channels:{tx:.074+.341*lean,tz:i===1?.086:0,hx:.08-.105*lean}};
}

export function benchKey(task,e,j,n){
 return task.key(e,j,n);
}

// Traverse the arc traced by the potter's hand, not a free-running motor.
// In the worker frame the axle is centred 67.2 cm ahead.
// Sample the same keys and linear skin interpolation as the contact pose.
export function throwingDrive(people){
 const name='Road / ceramic / Jelte',worker=people.find(a=>a.props?.name===name);
 const X=worker?.act;
 if(!X)return ()=>0;
 const task=workbench(name),keys={};
 for(const e of X.voc.work){
  if(keys[e.name])continue;
  const path=[];
  for(let j=e.a+1;j<=e.a+2;j++){
   const p=benchKey(task,e,j,X.keys);
   // Measured offsets of the same fingertip at the ends of the stroke.
   const first=j===e.a+1;
   path.push([p.x+(first?.47:-.13),67.2-p.y-(first?.14:.69)]);
  }
  keys[e.name]=path;
 }
 // Integrate the difference in angle over each frame. If the hand lets
 // go between two frames, friction starts at that exact sub-frame time.
 // The last tangent is taken at the endpoint, independent of frame rate.
 const rate=X.keys/X.beat,friction=1.77;
 function phase(path,u){
  if(u<=0)return Math.atan2(path[0][1],path[0][0]);
  const stop=path.length-1;
  if(u<stop){
   const k=Math.floor(u),a=path[k],b=path[k+1];
   return Math.atan2(blend(a[1],b[1],u-k),blend(a[0],b[0],u-k));
  }
  const a=path[stop-1],b=path[stop];
  const speed=(a[0]*b[1]-a[1]*b[0])*rate/(b[0]*b[0]+b[1]*b[1]);
  return Math.atan2(b[1],b[0])-friction*speed*Math.expm1(-(u-stop)/(rate*friction));
 }
 let angle=0,stroke=null,previous=NaN;
 return function advance(t){
  const last=previous;
  previous=t;
  if(worker.away){stroke=null;return angle}
  if(t===last)return angle;
  const e=X.item,path=e?.E.kind==='work'?keys[e.E.name]:null;
  const start=path?e.t0+1/rate:Infinity;
  const cut=!(t>last&&t-last<.25);
  if(cut)stroke=null;
  function turn(s,from,to){
   if(to>from)angle+=phase(s.path,(to-s.start)*rate)-phase(s.path,(from-s.start)*rate);
  }
  if(path&&t>=start&&start!==stroke?.start){
   // Do not replay the beginning of an ongoing stroke after a pause or
   // a teleport. Continue from the current contact on the next frame.
   if(stroke)turn(stroke,last,start);
   stroke={path,start};
   if(!cut)turn(stroke,Math.max(start,last),t);
  }else if(stroke)turn(stroke,last,t);
  if(stroke&&t>stroke.start+(stroke.path.length-1)/rate+friction*10)stroke=null;
  return angle;
 };
}
