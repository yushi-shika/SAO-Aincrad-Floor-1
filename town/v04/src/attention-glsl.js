// Head and neck turn of a resident, decoded from two components of the
// existing PERSON instance. No new attribute, uniform or texture.
//
//  motion.x = lid (fraction 0 to .97) + signed tilt + 256 × convergence
//  motion.z = gown flag (0 or 1) + 2*(yaw code + 4096*pitch code)
//
// An instance that still holds the old values (lid 0 to .94, gown 0 or 1)
// decodes as "no turn" and leaves the vertex untouched.
// Angles are radians in the posed frame of neck_01: yaw about its up axis
// (positive towards the person's left), pitch about its left axis
// (positive looks down), tilt about its back axis (positive leans the
// crown to the person's left).
export const reach={yaw:1.2,pitch:.6,tilt:.35};
export const steps={yaw:2047,pitch:511,tilt:127};
// Weight of the turn for a vertex bound to neck_01. The skull takes all
// of it, the shoulders none, so the throat twists instead of shearing.
export const neckShare=.5;
// Rest position of the pivot at the base of the skull, in the units of
// the mesh (standing height 1). Fitted to the ten wardrobe rigs from the
// pelvis height that every instance already carries in motion.y.
export const neckRest=pelvis=>[0,-.0055,.468+.72*pelvis];
// Eye line in the same rest frame, for the CPU's line of sight.
export const eyeRest=pelvis=>[0,-.075,.55+.72*pelvis];
// A braid or veil is bound to the skull but rests on the back. Behind the
// neck the turn fades out between 3 % and 14 % of body height below the
// pivot, so the hair twists along its length and its end stays put.
const ramp=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
export const stays=(y,drop)=>ramp(-.01,.02,y+.0055)*ramp(.03,.14,drop);

const clampRound=(v,n)=>Math.max(-n,Math.min(n,Math.round(v)));
export function packTurn(gown,yaw,pitch){
 const y=clampRound(yaw/reach.yaw*steps.yaw,steps.yaw)+2048;
 const p=clampRound(pitch/reach.pitch*steps.pitch,steps.pitch)+512;
 return (gown?1:0)+2*(y+4096*p);
}
// The signed tilt fits in [-127,127]. Pack 0..20 quarter degrees of
// convergence above it. Worst float32 lid precision is <0.0005.
export const vergenceUnit=Math.PI/720;
export function packLid(lid,tilt,vergence=0){
 const code=Math.max(0,Math.min(20,Math.round(vergence/vergenceUnit)));
 return 256*code+clampRound(tilt/reach.tilt*steps.tilt,steps.tilt)+Math.max(0,Math.min(.97,lid));
}
export function unpackTurn(z,out={}){
 const code=Math.floor(z*.5);
 out.gown=z-2*code;out.yaw=out.pitch=0;
 if(code>=1){
  out.yaw=(code%4096-2048)*reach.yaw/steps.yaw;
  out.pitch=(Math.floor(code/4096)-512)*reach.pitch/steps.pitch;
 }
 return out;
}
export function unpackLid(x,out={}){
 const n=Math.floor(x),code=Math.floor((n+128)/256);
 out.lid=x-n;out.tilt=(n-256*code)*reach.tilt/steps.tilt;out.vergence=code*vergenceUnit;
 return out;
}

const f=v=>Number.isInteger(v)?v+'.':String(v);
// Goes inside the PERSON block of deform.js, after bone() and
// unpackBytes(), before dress(). `rest` is the vertex before skinning.
export const headTurn=`
float lidClose(){return fract(motion.x);}
float nearCode(){return floor((floor(motion.x)+128.)/256.);}
float nearAngle(){return nearCode()*${f(vergenceUnit)};}
float gownFlag(){return mod(motion.z,2.);}
vec3 headSpin(vec3 v,vec3 k,float a){
 float c=cos(a),s=sin(a);
 return v*c+cross(k,v)*s+k*(dot(k,v)*(1.-c));
}
void attend(inout vec3 p,inout vec3 n,vec3 rest,float kind,float row){
 float code=floor(motion.z*.5),lean=floor(motion.x)-256.*nearCode();
 if((code<1.&&lean==0.)||(kind>=.9&&kind<=3.1))return;
 vec4 j=unpackBytes(skinKey.xy),w=unpackBytes(skinKey.zw)/255.;
 float s=dot(w,step(abs(j-11.),vec4(.5))+${f(neckShare)}*step(abs(j-14.),vec4(.5)));
 s*=1.-smoothstep(-.01,.02,rest.y+.0055)*smoothstep(.03,.14,.468+.72*motion.y-rest.z);
 if(s<=0.)return;
 float yaw=0.,pitch=0.;
 if(code>=1.){
  yaw=(mod(code,4096.)-2048.)*${f(reach.yaw/steps.yaw)};
  pitch=(floor(code/4096.)-512.)*${f(reach.pitch/steps.pitch)};
 }
 float tilt=lean*${f(reach.tilt/steps.tilt)};
 mat4x3 neck=bone(14.,row);
 vec3 pivot=neck*vec4(0.,-.0055,.468+.72*motion.y,1.);
 vec3 X=normalize(neck[0]),Y=normalize(neck[1]),Z=normalize(neck[2]);
 vec3 q=p-pivot;
 q=headSpin(q,X,pitch*s);n=headSpin(n,X,pitch*s);
 q=headSpin(q,Y,tilt*s);n=headSpin(n,Y,tilt*s);
 q=headSpin(q,Z,yaw*s);n=headSpin(n,Z,yaw*s);
 p=pivot+q;
}
`;
