// Waist-height two-handed carry pose for the wooden crate (parcel-crate.js).
// Straight wrists (~3 deg), natural ~85-95 deg elbows, tucked elbow flare,
// smooth forearm roll sharing (no cuff crease), and coat/apron clearance.
// Keeps the exact palm-anchor invariant of roadlife-gestures.js (`palms.mjs` /
// `gestures.mjs` compatible) and affects ONLY `load === 'crate'`.
import {Vector3,Quaternion,Matrix4,Euler} from '../../../work/node_modules/three/build/three.module.js';
import {crateLoad} from './parcel-crate.js';

const {max,min,sqrt}=Math;
const point=(x=0,y=0,z=0)=>new Vector3(x,y,z);
const turn=(x,y=0,z=0)=>new Quaternion().setFromEuler(new Euler(x,y,z,'ZYX'));
const align=(a,b)=>new Quaternion().setFromUnitVectors(a.clone().normalize(),b.clone().normalize());
const difference=(a,b)=>a.clone().sub(b);
function matrix(q,rest,pivot){
 const m=new Matrix4().makeRotationFromQuaternion(q);
 return m.setPosition(difference(pivot,rest.clone().applyQuaternion(q)));
}

// Fitted crate-space hand quaternions [left, right] for each wardrobe.
// Solved at waist height with straight wrists (~2.8 deg) and gentle ~26 deg
// forearm supination so the curled fingers & palm grip the taut rope handles
// of parcel-crate.js with zero penetration across all animation keys.
export const crateHands={
 apron:[[-0.3087244,0.3495307,0.0620027,0.8824246],[-0.3013115,-0.3630819,-0.0680729,0.8790614]],
 weaver:[[-0.299723,0.3563711,0.0709706,0.8821162],[-0.292767,-0.3635455,-0.0766625,0.8810476]],
 fish:[[-0.3044434,0.3543184,0.0636519,0.881885],[-0.2962792,-0.3646096,-0.0698301,0.8800013]],
 jar:[[-0.3400991,0.3354563,0.0670142,0.8759628],[-0.3433658,-0.3196426,-0.0627091,0.8809064]],
 wicker:[[-0.3484304,0.3470947,0.066054,0.8681926],[-0.3557174,-0.3326385,-0.0588624,0.8714081]],
 linen:[[-0.3474207,0.3366788,0.0623799,0.8729576],[-0.3399843,-0.348594,-0.0696358,0.8706571]],
 verger:[[-0.2882819,0.3651001,0.0820944,0.8813943],[-0.2977646,-0.3513094,-0.0744502,0.8845197]],
 damask:[[-0.3494616,0.344561,0.0673024,0.8686914],[-0.356633,-0.3275218,-0.0602231,0.8728778]],
 tallhat:[[-0.3043873,0.3535542,0.0642385,0.8821685],[-0.2933935,-0.3662775,-0.072687,0.8800441]],
 umbrella:[[-0.3627873,0.3278488,0.0563449,0.8704745],[-0.3547409,-0.3418634,-0.0645368,0.8678268]]
};

// Forward distance from shoulder midpoint (in standing heights): clears the
// standing shop apron bib (`apron`), dress skirts (`jar`), and walking thighs
// / coat fronts (`weaver`, `fish`) without excessive overhang.
export const crateOffset={
 z:-0.168,
 yByRig:{apron:-0.184,jar:-0.200},
 yDefault:-0.164
};

// Two-bone arm solve tailored for carrying the wooden crate:
// - tucked elbow pole (.14*side, .96, -.22) avoids chicken-wing flare
// - shares 68% of hand supination onto the forearm so the sleeve cuff stays smooth
export function graspCrate(rig,name,side,goal,tip,joint){
 const lr=side>0?'l':'r',top='upperarm_'+lr,fore='lowerarm_'+lr,hand='hand_'+lr;
 const A=joint(name,1,side),B=joint(name,2,side),C=joint(name,3,side),P=joint(name,4,side);
 const shoulder=A.clone().applyMatrix4(rig[top]);
 const axis=difference(B,A),lower=difference(C,B),palm=difference(P,C);
 const table=crateHands[name]||crateHands.weaver;
 const grip=new Quaternion().fromArray(table[side===1?0:1]).normalize();
 const palmRot=tip?grip.clone().premultiply(tip).normalize():grip;
 const direction=palm.clone().applyQuaternion(palmRot);
 const wrist=difference(goal,direction),toward=difference(wrist,shoulder);
 const d=toward.length(),l=axis.length(),r=lower.length(),f=toward.normalize();
 const extension=min(l+r-.0001,max(Math.abs(l-r)+.0001,d));
 const projection=(l*l-r*r+extension*extension)/(2*extension);
 const bend=point(.14*side,.96,-.22);
 bend.addScaledVector(f,-bend.dot(f)).normalize();
 const elbow=shoulder.clone().addScaledVector(f,projection).addScaledVector(bend,sqrt(max(0,l*l-projection*projection)));
 const upper=align(axis,difference(elbow,shoulder));
 const lengthwise=difference(wrist,elbow);
 const lowerBase=align(lower.clone().applyQuaternion(upper),lengthwise).multiply(upper);
 // Blend forearm roll toward the palm roll (matching setPalm) so wrist cuffs do not crease.
 const lowerHand=align(lower.clone().applyQuaternion(palmRot),lengthwise).multiply(palmRot);
 const lowerRot=lowerBase.slerp(lowerHand,.68);
 rig[top]=matrix(upper,A,shoulder);
 rig[fore]=matrix(lowerRot,B,elbow);
 rig[hand]=matrix(palmRot,C,wrist);
}

// Drop-in branch for roadlife-gestures.js `hold(m, name, load, ch)`:
//   if(load==='crate')return holdCrate(m,name,ch,joint);
export function holdCrate(m,name,ch,joint){
 const [size,base,grip]=crateLoad;
 const a=joint(name,1).applyMatrix4(m.upperarm_l);
 const b=joint(name,1,-1).applyMatrix4(m.upperarm_r);
 const centre=a.add(b).multiplyScalar(.5);
 centre.x*=.74;
 centre.y+=crateOffset.yByRig[name]??crateOffset.yDefault;
 centre.z+=crateOffset.z;
 const tipped=ch&&ch.lp||0,pitch=tipped,rotation=turn(pitch);
 if(ch){centre.x+=ch.lx||0;centre.y+=ch.ly||0;centre.z+=ch.lz||0}
 const tipQ=tipped?turn(tipped):null;
 for(const side of [1,-1]){
  graspCrate(m,name,side,centre.clone().add(point(side*grip,0,0).applyQuaternion(rotation)),tipQ,joint);
 }
 return centre.add(point(0,0,-base).applyQuaternion(rotation)).toArray().concat(pitch,size);
}
