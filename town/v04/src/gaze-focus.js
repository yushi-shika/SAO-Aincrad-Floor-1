// Pick a point on the carried object, then transform it back from its
// current world matrix to the carrier's frame. Keys include the hand's
// sway, the weight shift during a reply and the vessel's actual tilt.
import {Vector3,Quaternion} from '../../../work/node_modules/three/build/three.module.js';
import {rigLandmarkOf} from './expression-glsl.js';

const sights={
 crate:[.001,-.203,.331], // front brass latch
 sack:[-.036,-.061,.644], // bound top
 jug:[0,-.096,.437],      // lip opposite the carrier
 trug:[-.075,-.229,-.070] // outside rim of the one-handed basket
};
export function carriedTargets(items){
 const byOwner=new Map();
 for(const obj of items||[]){
  if(!byOwner.has(obj.parent))byOwner.set(obj.parent,{p:obj.pose,point:sights[obj.props.parcel||'trug']});
 }
 return byOwner;
}
const pos=new Vector3(),rot=new Quaternion();
export function loadSight(g){
 const {p,point}=g.cargo,body=g.ob.pose;
 pos.fromArray(point).multiplyScalar(p[8]).applyQuaternion(rot.fromArray(p,4));
 pos.x+=p[0]-body[0];pos.y+=p[1]-body[1];pos.z+=p[2]-body[2];
 pos.applyQuaternion(rot.fromArray(body,4).conjugate());
 g.wx=pos.x;g.wy=pos.y;g.wz=pos.z;
}

// Inverse of the actual head motion in attention-glsl.js. Looking down
// at work can move the eyes several centimetres relative to the hands.
// Rotate the point around the same pivot and undo the animated head
// before computing the residual gaze, including roll and any head nod.
const x=new Vector3(),y=new Vector3(),z=new Vector3(),pivot=new Vector3(),q=new Vector3();
const {atan2,hypot}=Math;
export function fixateHands(g,wx,wy,wz,out){
 const a=g.ob.pose,m=g.m;
 const mark=rigLandmarkOf(a[17]),j=-.0055,k=.468+.72*a[17];
 x.set(m[0],m[4],m[8]).normalize();
 y.set(m[1],m[5],m[9]).normalize();
 z.set(m[2],m[6],m[10]).normalize();
 pivot.set(m[1]*j+m[2]*k+m[3],m[5]*j+m[6]*k+m[7],m[9]*j+m[10]*k+m[11]);
 q.set(wx/a[8],wy/a[9],wz/a[10]).sub(pivot);
 q.applyAxisAngle(z,-g.yaw).applyAxisAngle(y,-g.tilt).applyAxisAngle(x,-g.pitch).add(pivot);
 const dx=q.x-m[15],dy=q.y-m[19],dz=q.z-m[23];
 const sx=m[12]*dx+m[16]*dy+m[20]*dz;
 const sy=m[13]*dx+m[17]*dy+m[21]*dz-mark[3];
 const sz=m[14]*dx+m[18]*dy+m[22]*dz-mark[4];
 out.yaw=atan2(sx,-sy);
 out.pitch=atan2(-sz,hypot(sx,sy));
 out.vergence=atan2(mark[2]*Math.cos(out.yaw),hypot(sx,sy));
 return out;
}

