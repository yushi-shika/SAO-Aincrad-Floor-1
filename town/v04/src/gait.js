// Rebuild the lower body of every walk clip on the shared pose palette.
// The boots are rigid, so each sole rolls over its own measured profile:
// heel, flat, toe. A point touching the ground stays where it landed while
// the body travels one stride per cycle. Frames: +X left, -Y ahead, +Z up,
// lengths in standing heights, the left heel lands at phase zero.
import {DataUtils} from '../../../work/node_modules/three/build/three.module.js';
import {joint} from './roadlife-gestures.js';
const {sin,cos,sqrt,hypot,acos,atan2,min,max,abs,round,floor,PI}=Math,tau=2*PI;
const {toHalfFloat,fromHalfFloat}=DataUtils;
// Measured on the nine walking wardrobe fits, in 1/10000 of the height:
// pelvis y z, then hip, knee and ankle of the left leg, then the lower
// outline of the left boot from toe to heel as y z pairs.
const fits={
 damask:[-150,5239,587,-110,5167,828,-296,2879,1036,-181,539,-1141,84,-1124,18,-1120,13,-1098,6,-1075,5,-1030,4,-883,1,-822,0,-791,0,-191,3,-46,4,2,5,3,7,64,156,99,328],
 fish:[-29,5429,634,32,5356,867,-158,3002,1087,-66,501,-1359,95,-1347,25,-1345,20,-1338,15,-1315,6,-1220,0,131,11,229,14,233,22,250,59,260,81,268,102,274,122,285,159,290,177,339,393],
 jar:[-157,5268,591,-116,5187,826,-297,2892,1068,-175,549,-1133,87,-1117,21,-1113,16,-1092,9,-1037,6,-876,1,-784,0,-20,8,7,9,8,10,9,12,72,161,105,334],
 linen:[-162,5245,588,-115,5168,819,-296,2887,1074,-173,557,-1126,93,-1110,24,-1106,19,-1085,12,-1064,10,-1030,7,-925,3,-780,0,-232,7,5,11,7,13,8,15,71,167,105,342],
 tallhat:[-23,5424,640,38,5339,870,-152,3012,1068,-49,506,-1346,102,-1331,25,-1325,20,-1306,12,-1212,0,146,17,248,23,252,29,270,68,279,91,287,112,293,132,304,169,309,186,313,202,355,398],
 umbrella:[-150,5226,585,-109,5156,826,-296,2875,1029,-183,538,-1141,85,-1124,18,-1120,13,-1098,6,-1030,4,-884,1,-823,0,-792,0,-247,2,-23,4,-2,5,-1,6,62,159,95,327],
 verger:[-33,5488,665,28,5329,874,-151,3118,1013,3,517,-1317,120,-1300,42,-1295,38,-1286,32,-1203,0,72,43,178,48,290,60,294,61,316,105,334,146,356,214,360,227],
 weaver:[-32,5490,657,30,5347,871,-151,3095,1035,-12,514,-1326,113,-1310,35,-1305,31,-1291,24,-1204,0,72,36,176,39,277,48,282,49,287,57,304,93,314,115,322,135,335,176,344,206,348,220],
 wicker:[-155,5257,589,-112,5183,827,-297,2891,1053,-179,546,-1139,86,-1123,20,-1118,15,-1097,8,-1075,7,-930,2,-882,1,-821,0,-790,0,-241,4,0,7,3,8,66,160,101,333]
};
export const frames=28,sole=.0011,degrees=PI/180;
export const ease=t=>{const u=min(1,max(0,t));return u*u*(3-2*u)};
// Three manners of walking for each body. Long skirts keep the knee and
// the heel lower, so that neither comes through the cloth.
//                stance flat  lift  strike off  peak  clear track  toe  mid  sway stride over
const manners={
 trouser:[[.585,.095,.365,.250,.50,.76,.0150,.040,.100,15,.72,1.00,.246],
          [.575,.085,.355,.300,.56,.86,.0185,.034,.060,12,.60,1.07,.236],
          [.590,.105,.372,.200,.44,.66,.0125,.045,.130,19,.86,.94,.262]],
 gown:   [[.582,.095,.365,.200,.40,.50,.0135,.036,.070,14,.70,1.00,.270],
          [.575,.085,.355,.240,.44,.55,.0155,.031,.045,11,.58,1.06,.263],
          [.590,.105,.370,.160,.35,.45,.0125,.043,.115,18,.84,.94,.278]]
};
function hash(text){
 let h=2166136261;
 for(let i=0;i<text.length;i++)h=Math.imul(h^text.charCodeAt(i),16777619);
 h^=h>>>15;h=Math.imul(h,2246822507);h^=h>>>13;
 return (h>>>0)/4294967296;
}
// A resident keeps one manner for good. The same choice gives the stride
// ratio a route may adopt, so that companions fall in and out of step.
export const mannerOf=name=>{const f=hash('gait/'+name);return f<.4?0:f<.7?1:2};
const gowns=new Set(['wicker','jar','umbrella','damask','verger','linen']);
export const strideFor=(name,actor)=>manners[gowns.has(actor)?'gown':'trouser'][mannerOf(name)][11];
export const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
export const unit=v=>{const l=hypot(v[0],v[1],v[2])+1e-12;return [v[0]/l,v[1]/l,v[2]/l]};
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
export const rotate=(m,v)=>[m[0]*v[0]+m[1]*v[1]+m[2]*v[2],m[3]*v[0]+m[4]*v[1]+m[5]*v[2],m[6]*v[0]+m[7]*v[1]+m[8]*v[2]];
export function product(a,b){
 const m=new Array(9);
 for(let i=0;i<3;i++)for(let j=0;j<3;j++)m[3*i+j]=a[3*i]*b[j]+a[3*i+1]*b[3+j]+a[3*i+2]*b[6+j];
 return m;
}
// Shortest rotation from one direction to another.
function orient(from,to){
 const u=unit(from),v=unit(to);
 const x=u[1]*v[2]-u[2]*v[1],y=u[2]*v[0]-u[0]*v[2],z=u[0]*v[1]-u[1]*v[0],k=1/(1+dot(u,v)+1e-9);
 return [1-k*(y*y+z*z),-z+k*x*y,y+k*x*z,z+k*x*y,1-k*(x*x+z*z),-x+k*y*z,-y+k*x*z,x+k*y*z,1-k*(x*x+y*y)];
}
// Two segments from base to tip, bending towards the pole. The same
// construction poses the original clips, so the arms and legs agree.
export function hinge(A,B,C,base,tip,pole){
 const e=sub(B,A),d=sub(C,B),l=hypot(...e),r=hypot(...d),v=sub(tip,base);
 const D=min(l+r-.000025,max(abs(r-l)+.0002,hypot(...v))),w=unit(v);
 const axial=(D*D+l*l-r*r)/(2*D),rad=sqrt(max(0,l*l-axial*axial)),along=dot(w,pole);
 const f=unit([pole[0]-w[0]*along,pole[1]-w[1]*along,pole[2]-w[2]*along]);
 const mid=[0,1,2].map(i=>base[i]+w[i]*axial+f[i]*rad);
 const upper=orient(e,sub(mid,base));
 return {mid,upper,lower:product(orient(rotate(upper,d),sub(tip,mid)),upper),bend:PI-acos(max(-1,min(1,(l*l+r*r-D*D)/(2*l*r))))};
}
export function body(name){
 const f=fits[name],p=i=>[f[i]*.0001,f[i+1]*.0001,f[i+2]*.0001];
 const pelvis=[0,f[0]*.0001,f[1]*.0001],hip=p(2),knee=p(5),ankle=p(8),outline=[];
 // From the back of the heel forwards: distance ahead of the ankle,
 // height below it, and the length of sole unrolled so far.
 for(let i=f.length-2;i>=11;i-=2)outline.push([ankle[1]-f[i]*.0001,f[i+1]*.0001-ankle[2],0]);
 for(let i=1;i<outline.length;i++)outline[i][2]=outline[i-1][2]+hypot(outline[i][0]-outline[i-1][0],outline[i][1]-outline[i-1][1]);
 // The pitch that lays the long underside on the ground. Half the fits
 // were modelled with the heel a few millimetres off the floor.
 let best=0,level=0;
 for(let i=1;i<outline.length;i++){
  const dq=outline[i][0]-outline[i-1][0],dz=outline[i][1]-outline[i-1][1],l=hypot(dq,dz);
  if(l>best){best=l;level=atan2(dz,dq)}
 }
 return {pelvis,hip,knee,ankle,outline,level};
}
// Roll the outline without sliding. Returns how far the ankle is ahead
// of the spot where the back of the heel would touch, and its height.
export function roll(outline,pitch,out){
 const s=sin(pitch),c=cos(pitch);
 let low=Infinity,at=0;
 for(let i=0;i<outline.length;i++){
  const z=c*outline[i][1]-s*outline[i][0];
  if(z<low){low=z;at=i}
 }
 const p=outline[at];
 out.ahead=p[2]-(c*p[0]+s*p[1]);out.height=-low;
 return out;
}
export function read(row,bone){const i=bone*12;return [row[i],row[i+1],row[i+2],row[i+4],row[i+5],row[i+6],row[i+8],row[i+9],row[i+10],row[i+3],row[i+7],row[i+11]]}
export function write(row,bone,r,t){
 const i=bone*12;
 row[i]=r[0];row[i+1]=r[1];row[i+2]=r[2];row[i+3]=t[0];
 row[i+4]=r[3];row[i+5]=r[4];row[i+6]=r[5];row[i+7]=t[1];
 row[i+8]=r[6];row[i+9]=r[7];row[i+10]=r[8];row[i+11]=t[2];
}
export const place=(m,p)=>{const v=rotate(m,p);return [v[0]+m[9],v[1]+m[10],v[2]+m[11]]};
export const pivot=(r,rest,at)=>sub(at,rotate(r,rest));
// One cycle of 28 poses plus the repeated first one.
function compose(name,source,points,bones,stride,manner,gown){
 const B=body(name),[stance,flat,lift,strike,off,peak,clear,track,toe,mid,sway,,middle]=manners[gown?'gown':'trouser'][manner];
 const {outline,level,ankle,hip,knee,pelvis}=B,state={};
 // Pitch of the boot: toe down is positive, zero is the sole lying flat.
 const landing=level-strike,leaving=level+off,spring=1.4*off*(1-stance)/(stance-lift),crest=.22;
 function pitch(u){
  if(u<flat)return level-strike*(1-ease(u/flat));
  if(u<lift)return level;
  if(u<stance)return level+off*Math.pow((u-lift)/(stance-lift),1.4);
  const a=(u-stance)/(1-stance);
  if(a<crest){
   const k=a/crest,k2=k*k,k3=k2*k,top=level+peak;
   return (2*k3-3*k2+1)*leaving+(k3-2*k2+k)*spring*crest+(3*k2-2*k3)*top;
  }
  return level+peak-(peak+strike)*ease((a-crest)/(1-crest));
 }
 const level0=roll(outline,level,{}).ahead,yawed=cos(toe);
 // The hips pass over the ankle a little before the middle of the
 // stance: a short reach to the heel strike, a longer push behind.
 const heel=stride*middle-yawed*level0-ankle[1],side=track-sin(toe)*level0;
 const grounded=u=>heel+yawed*roll(outline,pitch(u),state).ahead;
 const departure=grounded(stance),speed=(departure-grounded(stance-.0005))/.0005*(1-stance);
 const arrival=heel+stride+yawed*roll(outline,landing,state).ahead;
 const from=roll(outline,leaving,{}).ahead,to=roll(outline,landing,{}).ahead;
 // The heel is still travelling at a tenth of the walking pace as it lands.
 const touch=.1*stride*(1-stance);
 // Ankle of the left foot in the body's frame, phase counted from its
 // own heel strike. The other foot mirrors it half a cycle later.
 function foot(u,out){
  const angle=pitch(u);
  roll(outline,angle,state);
  let ahead,height=state.height+sole,across=state.ahead;
  if(u<=stance)ahead=heel+yawed*state.ahead;
  else{
   const a=(u-stance)/(1-stance),a2=a*a,a3=a2*a;
   ahead=(2*a3-3*a2+1)*departure+(a3-2*a2+a)*speed+(3*a2-2*a3)*arrival+(a3-a2)*touch;
   height+=clear*sin(PI*a);
   // Carry the lateral placement smoothly between the two rolled ends.
   across=from+(to-from)*ease(a);
  }
  out.x=side+sin(toe)*across;out.y=-(ahead-stride*u);out.z=height;out.pitch=angle;
  return out;
 }
 const rows=[],contacts=[],step={},other={},span=source[0].length;
 // Split the outline between the heel mark and the ball mark.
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
 const original=source.map(row=>{
  const m=read(row,bones.pelvis),at=place(m,pelvis);
  return {m,x:at[0],y:at[1],z:at[2]};
 });
 // Hip joints of frame j with the pelvis moved to a new height.
 function legs(j,rise,swayed,result){
  const {m,x,y}=original[j%frames],u=(j%frames)/frames;
  const centre=[x*swayed,y,rise];
  const t=pivot(m,pelvis,centre);
  let least=Infinity;
  for(const s of [1,-1]){
   const f=foot((u+(s>0?0:.5))%1,s>0?step:other);
   const tip=[s*f.x,f.y,f.z],start=[m[0]*s*hip[0]+m[1]*hip[1]+m[2]*hip[2]+t[0],m[3]*s*hip[0]+m[4]*hip[1]+m[5]*hip[2]+t[1],m[6]*s*hip[0]+m[7]*hip[1]+m[8]*hip[2]+t[2]];
   const flip=p=>[s*p[0],p[1],p[2]];
   const leg=hinge(flip(hip),flip(knee),flip(ankle),start,tip,[s*.106,-1,0]);
   least=min(least,leg.bend);
   if(result)result.push({s,f:{...f},tip,start,leg,flip});
  }
  return least;
 }
 // The pelvis keeps its original turn and lean. Its height follows the
 // standing leg: nearly straight as the heel lands, giving a little as
 // it takes the weight, straighter again while the other foot swings
 // past. Two harmonics of the step round the change of legs.
 const curve=[[0,7],[.12,17],[.3,12],[.5,9]],give=mid/15;
 function support(u){
  let i=1;
  while(i<curve.length-1&&u>curve[i][0])i++;
  const [a,p]=curve[i-1],[b,q]=curve[i];
  return (p+(q-p)*ease((u-a)/(b-a)))*(u<.06?1:1+(give-1)*ease((u-.06)/.08))*degrees;
 }
 const half=frames/2,fit=[0,0,0,0,0],one=[];
 for(let j=0;j<half;j++){
  let a=pelvis[2]-.12,b=pelvis[2]+.02;
  const goal=support(j/frames);
  for(let n=0;n<15;n++){
   const c=(a+b)*.5;one.length=0;
   legs(j,c,sway,one);
   // The other leg is reaching for its landing. Leave it room too.
   if(one[0].leg.bend>goal&&one[1].leg.bend>5*degrees)a=c;else b=c;
  }
  const z=(a+b)*.5,w=2*tau*j/frames;
  fit[0]+=z/half;fit[1]+=2*z*cos(w)/half;fit[2]+=2*z*sin(w)/half;fit[3]+=2*z*cos(2*w)/half;fit[4]+=2*z*sin(2*w)/half;
 }
 const wave=j=>{const w=2*tau*(j%frames)/frames;return fit[0]+fit[1]*cos(w)+fit[2]*sin(w)+fit[3]*cos(2*w)+fit[4]*sin(2*w)};
 // Never let the rounding lock a knee or pull a leg off its ankle.
 let least=Infinity;
 for(let j=0;j<frames;j++)least=min(least,legs(j,wave(j),sway));
 if(least<4*degrees){
  let a=0,b=.03;
  for(let n=0;n<12;n++){
   const c=(a+b)*.5;least=Infinity;
   for(let j=0;j<frames;j++)least=min(least,legs(j,wave(j)-c,sway));
   if(least<4*degrees)a=c;else b=c;
  }
  fit[0]-=b;
 }
 let top=-Infinity,bottom=Infinity;
 for(let j=0;j<frames;j++){top=max(top,wave(j));bottom=min(bottom,wave(j))}
 const report={bob:top-bottom,drop:pelvis[2]-fit[0],knee:[],shaft:0};
 const upper=Object.keys(bones).filter(k=>!/^(Root|pelvis|thigh|calf|foot|ball)/.test(k));
 for(let j=0;j<=frames;j++){
  const row=Float32Array.from(source[j%frames]),old=original[j%frames],result=[];
  const rise=wave(j);
  legs(j,rise,sway,result);
  const moved=[old.x*(sway-1),0,rise-old.z];
  for(const key of upper){
   const i=bones[key]*12;
   row[i+3]+=moved[0];row[i+7]+=moved[1];row[i+11]+=moved[2];
  }
  write(row,bones.pelvis,old.m,pivot(old.m,pelvis,[old.x*sway,old.y,rise]));
  const mark=[];
  for(const {s,f,tip,start,leg,flip} of result){
   const lr=s>0?'l':'r',c=cos(f.pitch),sn=sin(f.pitch),cz=cos(s*toe),sz=sin(s*toe);
   const turn=[cz,-sz*c,sz*sn,sz,cz*c,-cz*sn,0,sn,c];
   const at=pivot(turn,flip(ankle),tip);
   write(row,bones['thigh_'+lr],leg.upper,pivot(leg.upper,flip(hip),start));
   write(row,bones['calf_'+lr],leg.lower,pivot(leg.lower,flip(knee),leg.mid));
   write(row,bones['foot_'+lr],turn,at);write(row,bones['ball_'+lr],turn,at);
   // The two shadow marks follow the part of the sole that carries the
   // weight. Flat on the ground they keep their place under the heel
   // and the ball. On the heel edge or the toe each moves to that edge
   // and takes its height, so a heel that has landed reads as landed.
   const rocked=ease(abs(f.pitch-level)/.1);
   for(let i=0;i<2;i++){
    const q=rotate(turn,points[lr][i]),across=points[lr][i][0]-s*ankle[0];
    let low=Infinity,along=0;
    for(const [ahead,below] of halves[i]){
     const z=c*below-sn*ahead;
     if(z<low){low=z;along=c*ahead+sn*below}
    }
    const x=tip[0]+sz*along+cz*across,y=tip[1]-cz*along+sz*across;
    mark.push(round((q[0]+at[0]+(x-q[0]-at[0])*rocked)*1e4),round((q[1]+at[1]+(y-q[1]-at[1])*rocked)*1e4),round((tip[2]+low+points[lr][i][2]-under)*1e4));
   }
   if(s>0&&j<frames){
    report.knee.push(round(leg.bend/degrees));
    // The boot shaft follows the foot. Watch its angle to the shin.
    const shin=sub(leg.mid,tip);
    report.shaft=max(report.shaft,abs(f.pitch-level-atan2(-shin[1],shin[2])));
   }
  }
  // The hand basket was keyed to the original right hand. Give that hand
  // back exactly and let the elbow take up the difference.
  if(name==='linen'){
   const i=bones.hand_r*12,before=source[j%frames];
   for(let k=0;k<12;k++)row[i+k]=before[i+k];
   const A=joint(name,1,-1).toArray(),E=joint(name,2,-1).toArray(),W=joint(name,3,-1).toArray();
   let shoulder=place(read(row,bones.upperarm_r),A);
   const wrist=place(read(before,bones.hand_r),W);
   // The body now walks taller. Where the arm would come up short, the
   // shoulder on the basket side drops by that much, as under a load.
   const reach=hypot(...sub(wrist,shoulder)),most=hypot(...sub(E,A))+hypot(...sub(W,E))-.0008;
   if(reach>most){
    const d=unit(sub(wrist,shoulder)),g=reach-most;
    for(const key of ['clavicle_r','upperarm_r']){const k=bones[key]*12;row[k+3]+=d[0]*g;row[k+7]+=d[1]*g;row[k+11]+=d[2]*g}
    shoulder=[shoulder[0]+d[0]*g,shoulder[1]+d[1]*g,shoulder[2]+d[2]*g];
    report.shoulder=max(report.shoulder||0,g);
   }
   const arm=hinge(A,E,W,shoulder,wrist,[-.172,1,0]);
   write(row,bones.upperarm_r,arm.upper,pivot(arm.upper,A,shoulder));
   write(row,bones.lowerarm_r,arm.lower,pivot(arm.lower,E,arm.mid));
  }
  rows.push(row);contacts.push(mark);
 }
 report.shaft=round(report.shaft/degrees);
 return {rows,contacts,report};
}
const palettes=new WeakMap(),casts=new WeakMap();
// The palette a walker was cast on, with the measured shadow marks of the
// body: roadlife-turn-steps.js re-poses the legs of a shop visit from them.
export function footing(actor){
 const motions=casts.get(actor),source=motions&&palettes.get(motions)?.sources.get(actor.rig?.name);
 return source?{motions,points:source.points,gown:source.gown,name:actor.rig.name}:null;
}
// Each body's shared clip is replaced where it is, which costs no rows.
// The three manners are spread over the nine bodies, so neighbours of
// different build already walk differently.
const home={weaver:0,fish:2,tallhat:1,damask:0,wicker:2,jar:1,verger:1,linen:0,umbrella:2};
// Call once per cast, before any clip is derived from the walk rows.
// A resident whose route sets props.stride gets a clip for that stride.
// With options.own every resident takes the manner of their own name:
// each such clip adds 29 rows, plus the hand and visit clips derived from
// it, so this needs a taller palette than the present 2048 rows.
export function regait(motions,people=[],options={}){
 const texture=motions.people,data=texture?.image?.data,bones=motions.bones;
 if(!data||!bones||!motions.contacts)return null;
 const width=texture.image.width,span=width*4;
 let palette=palettes.get(motions);
 const first=!palette;
 if(first){
  palette={clips:new Map(),sources:new Map(),shadows:new Map(),strides:new Map(),reports:{}};
  palettes.set(motions,palette);
  for(const c of motions.cast){
   const walk=c.motions.walk;
   if(!walk||!fits[c.name]||walk[1]!==frames)continue;
   const rows=[];
   for(let j=0;j<=frames;j++){
    const row=new Float32Array(span),o=(walk[0]+j)*span;
    for(let k=0;k<span;k++)row[k]=fromHalfFloat(data[o+k]);
    rows.push(row);
   }
   // Recover the two shadow marks under each boot from the first pose.
   const points={},mark=motions.contacts[walk[0]];
   for(const [n,lr] of [[0,'l'],[1,'r']]){
    const m=read(rows[0],bones['foot_'+lr]);
    points[lr]=[0,1].map(i=>{
     const p=[0,1,2].map(k=>mark[6*n+3*i+k]*.0001-m[9+k]);
     return [m[0]*p[0]+m[3]*p[1]+m[6]*p[2],m[1]*p[0]+m[4]*p[1]+m[7]*p[2],m[2]*p[0]+m[5]*p[1]+m[8]*p[2]];
    });
   }
   palette.sources.set(c.name,{rows,points,walk,gown:c.gown});
  }
 }
 const {clips,sources,shadows,strides}=palette,extra=[];
 for(const a of people){
  const q=a.props;
  if(q.role==='walk'&&q.stride&&!q.roadlife&&a.rig&&!strides.has(a.rig.name))strides.set(a.rig.name,q.stride);
 }
 const usual=name=>strides.get(name)??(sources.get(name).gown?.599:.643);
 function clip(name,manner,stride){
  const key=name+'/'+manner+'/'+round(stride*1e5);
  if(clips.has(key))return clips.get(key);
  const src=sources.get(name),inPlace=manner===home[name]&&round(stride*1e5)===round(usual(name)*1e5);
  const made=compose(name,src.rows,src.points,bones,stride,manner,src.gown);
  const start=inPlace?src.walk[0]:texture.image.height+extra.length;
  for(let j=0;j<=frames;j++){
   const packed=new Uint16Array(span);
   for(let k=0;k<span;k++)packed[k]=toHalfFloat(made.rows[j][k]);
   if(inPlace)data.set(packed,(start+j)*span);else extra.push(packed);
   motions.contacts[start+j]=made.contacts[j];
  }
  palette.reports[key]=made.report;
  const result=[start,frames];clips.set(key,result);return result;
 }
 if(first)for(const name of sources.keys())clip(name,home[name],usual(name));
 const walkers=people.filter(a=>sources.has(a.rig?.name)&&(a.props.roadlife||a.props.role==='walk'));
 for(const a of walkers){
  casts.set(a,motions);
  const name=a.rig.name,manner=options.own?mannerOf(a.props.name):home[name],stride=a.props.stride??usual(name);
  const rows=clip(name,manner,stride);
  a.gait={rows,manner,stride};
  if(rows[0]===sources.get(name).walk[0])continue;
  if(a.props.roadlife){
   // The errand and its derived hand clips read rig.motions.walk.
   const base=Object.getPrototypeOf(a.rig)===Object.prototype?a.rig:Object.getPrototypeOf(a.rig);
   const key=name+'/'+rows[0];
   if(!shadows.has(key))shadows.set(key,Object.create(base,{motions:{value:{...base.motions,walk:rows},enumerable:true}}));
   a.rig=shadows.get(key);
  }else a.motion=rows;
 }
 if(extra.length){
  const before=texture.image.data,rows=texture.image.height+extra.length;
  const extended=new Uint16Array(rows*span);extended.set(before);
  for(let i=0;i<extra.length;i++)extended.set(extra[i],before.length+i*span);
  texture.image={data:extended,width,height:rows};motions.height=rows;
 }
 texture.needsUpdate=true;
 return {clips:clips.size,rows:texture.image.height,walkers:walkers.length,reports:palette.reports};
}
