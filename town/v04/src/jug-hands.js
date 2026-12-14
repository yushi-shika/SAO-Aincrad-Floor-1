// Asymmetric ceramic jug carry IK: the right hand cups upward near the
// foot and lower belly to bear the vessel's weight, while the left hand
// steadies the upper shoulder. Fitted per wardrobe rig on the exact 3D
// outer contour of vessel 164 and real skinned hand, wrist, forearm and
// cloth meshes (worldgen/jug-support/surface_opt.mjs).
import {Vector3,Quaternion,Matrix4,Euler} from '../../../work/node_modules/three/build/three.module.js';
import {loads} from './roadlife-goods.js';
const {abs,max,min,sqrt}=Math;
const point=(x=0,y=0,z=0)=>new Vector3(x,y,z);
const align=(a,b)=>new Quaternion().setFromUnitVectors(a.clone().normalize(),b.clone().normalize());
const diff=(a,b)=>a.clone().sub(b);

function matrix(q,rest,pivot){
 const m=new Matrix4().makeRotationFromQuaternion(q);
 return m.setPosition(diff(pivot,rest.clone().applyQuaternion(q)));
}

// Per-rig jug origin offsets relative to shoulder midpoint [ox, oy, oz, pitch0],
// and jug-local body-scaled palm target + jug-local hand quaternion for:
//   low  (side = -1, right hand cradling lower belly & foot rim)
//   high (side = +1, left hand steadying upper shoulder)
export const jugFits={
 apron:{
  jug:[-0.018,0.188,0.226,-0.045],
  low:{goal:[-0.06476,-0.020917,0.015045],q:[-0.1916586,-0.4430523,-0.1587683,0.8612574]},
  high:{goal:[0.074331,-0.035693,0.18979],q:[-0.498006,0.3524174,-0.1273164,0.7820374]}
 },
 jar:{
  jug:[-0.018,0.194,0.222,-0.045],
  low:{goal:[-0.065292,-0.017434,0.014598],q:[-0.2444449,-0.4342411,-0.200692,0.8434477]},
  high:{goal:[0.072123,-0.036748,0.194202],q:[-0.5180694,0.3571408,-0.132654,0.7658051]}
 },
 wicker:{
  jug:[-0.018,0.192,0.224,-0.045],
  low:{goal:[-0.063914,-0.01505,0.029096],q:[-0.2269898,-0.5113657,-0.1052154,0.8221377]},
  high:{goal:[0.073401,-0.022441,0.201455],q:[-0.6215887,0.2615996,-0.1838853,0.7151079]}
 },
 weaver:{
  jug:[-0.018,0.186,0.226,-0.045],
  low:{goal:[-0.063779,-0.022148,0.014641],q:[-0.2091961,-0.4577969,-0.1503042,0.8509216]},
  high:{goal:[0.074472,-0.035203,0.189211],q:[-0.5015553,0.3533026,-0.1297713,0.7789602]}
 }
};

const alias={fish:'apron',verger:'apron',tallhat:'apron',linen:'jar',damask:'jar',umbrella:'jar'};
const fitOf=name=>jugFits[name]||jugFits[alias[name]]||jugFits.apron;

// Gravity-relaxed elbow poles (keeps elbows tucked cleanly outside the ribs)
// and radioulnar forearm twist share to avoid creasing the wrist cuff.
const bendLow=point(-0.34,0.56,-0.75);
const bendHigh=point(0.40,0.58,-0.71);
const twistShare=0.60;

// Jug-local body-scaled palm goal offset from the vessel origin (ox, oy, oz).
export function jugPalm(name,side){
 const fit=fitOf(name);
 return (side>0?fit.high:fit.low).goal;
}

function solveArm(m,name,side,goal,handQuat,bendPole,joint){
 const lr=side>0?'l':'r',top='upperarm_'+lr,fore='lowerarm_'+lr,hand='hand_'+lr;
 const A=joint(name,1,side),B=joint(name,2,side),C=joint(name,3,side),P=joint(name,4,side);
 const shoulder=A.clone().applyMatrix4(m[top]);
 const axis=diff(B,A),lower=diff(C,B),palm=diff(P,C);
 const wristTarget=diff(goal,palm.clone().applyQuaternion(handQuat));
 const toward=diff(wristTarget,shoulder);
 const d=toward.length(),l=axis.length(),r=lower.length();
 const f=toward.normalize();
 const ext=max(abs(l-r)+.0005,min(l+r-.0005,d));
 const proj=(l*l-r*r+ext*ext)/(2*ext);
 const bend=bendPole.clone();
 bend.addScaledVector(f,-bend.dot(f)).normalize();
 const elbow=shoulder.clone().addScaledVector(f,proj).addScaledVector(bend,sqrt(max(0,l*l-proj*proj)));
 const wrist=shoulder.clone().addScaledVector(f,ext);
 const vUpper=diff(elbow,shoulder),vFore=diff(wrist,elbow);
 const upper=align(axis,vUpper);
 const lowerNoTwist=align(lower.clone().applyQuaternion(upper),vFore).multiply(upper);
 const lowerFullTwist=align(lower.clone().applyQuaternion(handQuat),vFore).multiply(handQuat);
 if(lowerNoTwist.dot(lowerFullTwist)<0)lowerFullTwist.set(-lowerFullTwist.x,-lowerFullTwist.y,-lowerFullTwist.z,-lowerFullTwist.w);
 const lowerRot=lowerNoTwist.slerp(lowerFullTwist,twistShare).normalize();
 m[top]=matrix(upper,A,shoulder);
 m[fore]=matrix(lowerRot,B,elbow);
 m[hand]=matrix(handQuat,C,wrist);
}

// Drop-in jug handler for roadlife-gestures.js `hold(m, name, load, ch)`.
// Writes the six arm bone matrices in `m` and returns [ox, oy, oz, pitch, size].
export function holdJug(m,name,ch,joint){
 const fit=fitOf(name),size=loads.jug[0];
 const [oxOff,oyOff,ozOff,pitch0]=fit.jug;
 const a=joint(name,1,1).applyMatrix4(m.upperarm_l);
 const b=joint(name,1,-1).applyMatrix4(m.upperarm_r);
 const origin=a.add(b).multiplyScalar(.5);
 origin.x=origin.x*.74+oxOff;
 origin.y-=oyOff;
 origin.z-=ozOff;
 if(ch){origin.x+=ch.lx||0;origin.y+=ch.ly||0;origin.z+=ch.lz||0}
 const pitch=pitch0+(ch&&ch.lp||0);
 const rot=new Quaternion().setFromEuler(new Euler(pitch,0,0,'ZYX'));
 for(const [side,spec,pole] of [[-1,fit.low,bendLow],[1,fit.high,bendHigh]]){
  const goal=origin.clone().add(point(...spec.goal).applyQuaternion(rot));
  const q=rot.clone().multiply(new Quaternion().fromArray(spec.q).normalize());
  solveArm(m,name,side,goal,q,pole,joint);
 }
 return [origin.x,origin.y,origin.z,pitch,size];
}
