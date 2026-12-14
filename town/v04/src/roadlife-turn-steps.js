// Steps for turning to a stall and away from it.
// A visit clip starts and ends on the walk's first pose after the left heel
// lands: left foot a stride ahead, right foot behind on its toe. Between
// those ends it used to fade the legs into the standing pose, so both shoes
// slid across the stones for some 0.7 m each way while the body turned.
// Here the same thirteen rows get legs that step. A shoe that is down stays
// where it stands while the body turns over it, the other one is lifted
// across, and the standing pose is reached four rows in. Leaving runs the
// other way: the right foot goes back, the left one lands on its heel in
// the walk's own pose, and the walk carries on from there.
// Pelvis and everything above keep their turn and their place. Only while a
// leg could not reach its shoe they stay low, by a centimetre or two, as a
// walking body is. Rows are rewritten where they are: no row is added.
import {DataUtils} from '../../../work/node_modules/three/build/three.module.js';
import {footing,body,hinge,read,write,rotate,place,pivot,ease,sole,degrees} from './gait.js';
import {STOP_TURN,stopTurnShape} from './roadlife-turn-stop.js';
const {sin,cos,hypot,atan2,sqrt,min,max,abs,round,PI}=Math;
const {toHalfFloat,fromHalfFloat}=DataUtils;
const wrap=a=>atan2(sin(a),cos(a));
// A bone turned about the upright axis through the person's own mark.
function spun(m,a){
 const c=cos(a),s=sin(a);
 return [c*m[0]-s*m[3],c*m[1]-s*m[4],c*m[2]-s*m[5],s*m[0]+c*m[3],s*m[1]+c*m[4],s*m[2]+c*m[5],m[6],m[7],m[8],c*m[9]-s*m[10],s*m[9]+c*m[10],m[11]];
}
// Where a boot at this pitch touches: sole unrolled from the back of the
// heel to that point, the point's distance ahead of the ankle, and the
// ankle's height over it.
function touch(outline,pitch){
 const s=sin(pitch),c=cos(pitch);
 let low=Infinity,at=0;
 for(let i=0;i<outline.length;i++){
  const z=c*outline[i][1]-s*outline[i][0];
  if(z<low){low=z;at=i}
 }
 const p=outline[at];
 return {arc:p[2],fore:c*p[0]+s*p[1],height:-low};
}
const ahead=yaw=>[sin(yaw),-cos(yaw)];
// How high the lifted shoe passes, and how much of its toe-off pitch the
// waiting rear foot keeps while it turns on the ball.
const clearance={trouser:.034,gown:.025},onBall=.6,least=9*degrees;
const keys=[1,2,3,9,10,11];
const done=new WeakMap();
// Once for each visit clip in use. Returns what was done, for the checks.
// A check may set pivotSteps.off to cast a palette that keeps the old rows.
export function pivotSteps(actor){
 const clip=actor.arrival,kit=!pivotSteps.off&&clip&&clip[1]===12&&actor.props?.stop&&footing(actor);
 if(!kit)return null;
 const {motions,points,gown,name}=kit,texture=motions.people,bones=motions.bones;
 let made=done.get(motions);
 if(!made)done.set(motions,made=new Map());
 if(made.has(clip[0]))return made.get(clip[0]);
 const data=texture.image.data,span=texture.image.width*4,first=clip[0];
 const B=body(name),{outline,level,hip,knee,ankle}=B,side=actor.props.stop.side<0?-1:1;
 const rows=[];
 for(let j=0;j<=12;j++){
  const row=new Float32Array(span),o=(first+j)*span;
  for(let k=0;k<span;k++)row[k]=fromHalfFloat(data[o+k]);
  rows.push(row);
 }
 const turn=j=>side*STOP_TURN*stopTurnShape(j/12);
 const flip=(s,p)=>[s*p[0],p[1],p[2]],bone=(k,s)=>bones[k+(s>0?'_l':'_r')];
 const thigh=hypot(knee[0]-hip[0],knee[1]-hip[1],knee[2]-hip[2]),shin=hypot(ankle[0]-knee[0],ankle[1]-knee[1],ankle[2]-knee[2]);
 const reach=sqrt(thigh*thigh+shin*shin+2*thigh*shin*cos(least));
 // A shoe in the frame of the street: ankle, heading and pitch.
 function shod(row,s){
  const m=read(row,bone('foot',s)),a=place(m,flip(s,ankle));
  return {x:a[0],y:a[1],z:a[2],yaw:atan2(m[3],m[0]),pitch:atan2(m[7],m[8])};
 }
 const spot=p=>{const t=touch(outline,p.pitch),f=ahead(p.yaw);return [p.x+f[0]*t.fore,p.y+f[1]*t.fore,t.arc]};
 // The same shoe rolled to another pitch over the stone it touches, and
 // turned about that point by `swing`.
 function rolled(p,pitch,swing=0){
  const c=spot(p),t=touch(outline,pitch),yaw=p.yaw+swing,f=ahead(yaw),g=t.arc-c[2]-t.fore;
  return {x:c[0]+f[0]*g,y:c[1]+f[1]*g,z:t.height+sole,yaw,pitch};
 }
 function lifted(a,b,pitch){
  const t=touch(outline,pitch);
  return {x:(a.x+b.x)*.5,y:(a.y+b.y)*.5,z:max(t.height+sole+clearance[gown?'gown':'trouser'],(a.z+b.z)*.5),yaw:a.yaw+wrap(b.yaw-a.yaw)*.5,pitch};
 }
 const standing=(j,s)=>read(rows[j],bone('foot',s));
 const posed=(m,s)=>{const a=place(m,flip(s,ankle));return {x:a[0],y:a[1],z:a[2],yaw:atan2(m[3],m[0]),pitch:atan2(m[7],m[8])}};
 // plan[key][foot]: a pose in the street's frame, or the standing shoe
 // itself turned back by `spin` so that it has not moved.
 const plan={};
 for(const j of keys)plan[j]={};
 {
  const L0=shod(rows[0],1),R0=shod(rows[0],-1),full=turn(4);
  const L4=standing(4,1),R4=standing(4,-1),Lf=posed(spun(L4,full),1),Rf=posed(spun(R4,full),-1);
  if(side<0){
   // To the right the rear foot comes round first, as it was about to.
   const flat=rolled(L0,level);
   plan[1][1]=flat;plan[2][1]=flat;plan[3][1]=lifted(flat,Lf,level+.1);
   plan[1][-1]=lifted(R0,Rf,level+.5*(R0.pitch-level));
   plan[2][-1]={raw:R4,spin:full-turn(2),from:4};plan[3][-1]={raw:R4,spin:full-turn(3),from:4};
  }else{
   // To the left its place is under the forward shoe: the left foot is
   // drawn back first, and the rear foot turns on its ball meanwhile.
   const ball=level+onBall*(R0.pitch-level),R1=rolled(R0,ball,turn(1)),R2=rolled(R0,ball,turn(2));
   plan[1][-1]=R1;plan[2][-1]=R2;plan[3][-1]=lifted(R2,Rf,level+.5*(ball-level));
   plan[1][1]=lifted(L0,Lf,level-.06);
   plan[2][1]={raw:L4,spin:full-turn(2),from:4};plan[3][1]={raw:L4,spin:full-turn(3),from:4};
  }
 }
 {
  // Away: the right foot goes back onto its ball, then the left one steps
  // off and lands on its heel as the walk's first pose has it.
  const L12=shod(rows[12],1),R12=shod(rows[12],-1),full=turn(8);
  const L8=standing(8,1),R8=standing(8,-1),Lf=posed(spun(L8,full),1),Rf=posed(spun(R8,full),-1);
  const R10=rolled(R12,level+.45*(R12.pitch-level)),R11=rolled(R12,level+.75*(R12.pitch-level));
  plan[9][-1]=lifted(Rf,R10,level+.25*(R12.pitch-level));plan[10][-1]=R10;plan[11][-1]=R11;
  plan[9][1]={raw:L8,spin:full-turn(9),from:8};plan[10][1]={raw:L8,spin:full-turn(10),from:8};
  plan[11][1]=lifted(Lf,L12,level-.06);
 }
 // The underside in two parts, as gait.js splits it for the shadow marks.
 const between=ankle[1]-(points.l[0][1]+points.l[1][1])*.5,halves=[[],[]];
 let under=Infinity;
 for(let i=0;i<outline.length;i++){
  const p=outline[i],n=outline[i+1];
  halves[p[0]<=between?0:1].push(p);
  under=min(under,p[1]+ankle[2]);
  if(n&&p[0]<between&&n[0]>between){
   const w=(between-p[0])/(n[0]-p[0]),joint=[between,p[1]+(n[1]-p[1])*w];
   halves[0].push(joint);halves[1].push(joint);
  }
 }
 const upper=Object.keys(bones).filter(k=>!/^(Root|pelvis|thigh|calf|foot|ball)/.test(k)&&!(name==='linen'&&/^(clavicle|upperarm|lowerarm|hand)_r$/.test(k)));
 const report={clip:first,name,side,drop:{},knee:{},short:0};
 for(const j of keys){
  const row=rows[j],psi=turn(j),shoes=[],mark=[];
  for(const s of [1,-1]){
   const want=plan[j][s];
   let m,contact=null;
   if(want.raw){
    m=spun(want.raw,want.spin);
    // Its two shadow marks come along as they stand under the waiting pose.
    const c=cos(want.spin),sn=sin(want.spin),src=motions.contacts[first+want.from],o=s>0?0:6;
    contact=[];
    for(let i=0;i<2;i++){const x=src[o+3*i],y=src[o+3*i+1];contact.push(c*x-sn*y,sn*x+c*y,src[o+3*i+2])}
   }else{
    const c=cos(-psi),sn=sin(-psi),x=c*want.x-sn*want.y,y=sn*want.x+c*want.y,yaw=want.yaw-psi;
    const cp=cos(want.pitch),sp=sin(want.pitch),cz=cos(yaw),sz=sin(yaw);
    const r=[cz,-sz*cp,sz*sp,sz,cz*cp,-cz*sp,0,sp,cp],tip=[x,y,want.z],at=pivot(r,flip(s,ankle),tip);
    m=[...r,...at];
    const lr=s>0?'l':'r',rocked=ease(abs(want.pitch-level)/.1);
    contact=[];
    for(let i=0;i<2;i++){
     const q=rotate(r,points[lr][i]),across=points[lr][i][0]-s*ankle[0];
     let low=Infinity,along=0;
     for(const [fore,below] of halves[i]){
      const z=cp*below-sp*fore;
      if(z<low){low=z;along=cp*fore+sp*below}
     }
     const px=tip[0]+sz*along+cz*across,py=tip[1]-cz*along+sz*across;
     contact.push(round((q[0]+at[0]+(px-q[0]-at[0])*rocked)*1e4),round((q[1]+at[1]+(py-q[1]-at[1])*rocked)*1e4),round((tip[2]+low+points[lr][i][2]-under)*1e4));
    }
   }
   const start=place(read(row,bone('thigh',s)),flip(s,hip));
   shoes.push({s,m,tip:place(m,flip(s,ankle)),start,yaw:atan2(m[3],m[0])});
   if(s>0)mark.unshift(...contact);else mark.push(...contact);
  }
  // Keep the hips low enough for both legs to reach with a bent knee.
  const far=d=>max(...shoes.map(f=>hypot(f.start[0]-f.tip[0],f.start[1]-f.tip[1],f.start[2]-d-f.tip[2])));
  let drop=0;
  if(far(0)>reach){
   let a=0,b=.06;
   for(let n=0;n<16;n++){const c=(a+b)*.5;if(far(c)>reach)a=c;else b=c}
   drop=b;
   if(far(drop)>reach+1e-5)report.short=max(report.short,far(drop)-reach);
  }
  if(drop){
   const pel=read(row,bones.pelvis);
   write(row,bones.pelvis,pel,[pel[9],pel[10],pel[11]-drop]);
   for(const key of upper)row[bones[key]*12+11]-=drop;
   const load=actor.stock?.[first+j];
   if(load)load[2]-=drop;
  }
  report.drop[j]=drop;report.knee[j]=[];
  for(const f of shoes){
   const s=f.s,start=[f.start[0],f.start[1],f.start[2]-drop],twist=.5*(f.yaw-s*.09),c=cos(twist),sn=sin(twist);
   // The knee points halfway between the body and the shoe.
   const pole=[c*s*.106+sn,sn*s*.106-c,0];
   const leg=hinge(flip(s,hip),flip(s,knee),flip(s,ankle),start,f.tip,pole);
   write(row,bone('thigh',s),leg.upper,pivot(leg.upper,flip(s,hip),start));
   write(row,bone('calf',s),leg.lower,pivot(leg.lower,flip(s,knee),leg.mid));
   write(row,bone('foot',s),f.m,[f.m[9],f.m[10],f.m[11]]);write(row,bone('ball',s),f.m,[f.m[9],f.m[10],f.m[11]]);
   report.knee[j].push(round(leg.bend/degrees));
  }
  const packed=new Uint16Array(span);
  for(let k=0;k<span;k++)packed[k]=toHalfFloat(row[k]);
  data.set(packed,(first+j)*span);
  motions.contacts[first+j]=mark;
 }
 texture.needsUpdate=true;
 made.set(first,report);
 return report;
}
