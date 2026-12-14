// The relay and paddock horses. One distance field of bone and muscle per
// animal (stockhorse-field.js), skinned limb by limb, then the hard and
// loose parts: hooves and shoes, ears, lids, mane, tail and headcollar.
// Horse space is [x across, f towards the nose, z up] in metres for a
// 1.58 m animal. The plot's frame looks down -Y, so f maps to -y.
import {makeField,skin,along,crown,relief,vec} from './stockhorse-field.js';
const {PI,sin,cos,min,max,abs,hypot,atan2,floor,sqrt}=Math;
const tau=2*PI,sides=[-1,1];
const {sub,mix,unit,cross,add,dot,len}=vec;
const TORSO=0,NECK=1,HEAD=2,LEG=3; // legs 3..6: fore -x, fore +x, hind -x, hind +x
const clamp=(x,a=0,b=1)=>max(a,min(b,x));
const ease=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
const noise=i=>{const f=sin(91.17*i+2.613)*5831.37;return f-floor(f)};
// Long axis turned in the sagittal plane, from the nose towards the sky.
const sag=a=>[[1,0,0],[0,cos(a),sin(a)],[0,-sin(a),cos(a)]];
const bezier=(a,b,c,d,t)=>{
 const u=1-t,p=u*u*u,q=3*u*u*t,r=3*u*t*t,s=t*t*t;
 return [a[0]*p+b[0]*q+c[0]*r+d[0]*s,a[1]*p+b[1]*q+c[1]*r+d[1]*s,a[2]*p+b[2]*q+c[2]*r+d[2]*s];
};
const hex=c=>'#'+c.map(v=>clamp(Math.round(v),0,255).toString(16).padStart(2,'0')).join('');
const rgb=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];
const blend=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];

// ---------------------------------------------------------------- pose
// Neutral stance: square in front, the hind cannons upright under the
// point of the buttock. `feet` moves a hoof [f,x]; `rest` tips one hind
// toe. `ground` is the turf under each hoof, in horse metres.
export const hooves=[[-.15,.639],[.15,.639],[-.166,-.717],[.166,-.717]];
function stance(pose,ground){
 const legs=[];
 for(let i=0;i<4;i++){
  const hind=i>1,sx=i%2?1:-1,[df,dx]=pose.feet?.[i]||[0,0],g=ground[i]||0;
  const x=hooves[i][0];
  const J=hind?{
   root:[x*.86,-.66,1.17],stifle:[x*1.1,-.5,.975],hock:[x,-.86,.605],point:[x,-.936,.674],
   fetlock:[x,-.862,.243],coronet:[x,-.741,.088],hoof:[x,-.717,0]
  }:{
   root:[x,.44,1.05],elbow:[x,.462,.915],tip:[x*1.02,.392,.952],knee:[x,.5,.502],
   fetlock:[x,.5,.243],coronet:[x,.621,.088],hoof:[x,.639,0]
  };
  const top=hind?.975:.915,resting=pose.rest===i;
  if(resting){
   // Hip dropped, hock and fetlock flexed, the toe set down on its tip.
   J.stifle=add(J.stifle,[0,.014,-.022]);J.hock=[x,-.835,.624];J.point=[x,-.905,.7];
   J.fetlock=[x,-.706,.262];J.coronet=[x,-.684,.104];J.hoof=[x,-.78,0];
  }
  for(const key of Object.keys(J)){
   const p=J[key],w=clamp((top-p[2])/top);
   if(key==='root')continue;
   J[key]=[p[0]+sx*dx*w,p[1]+df*w,p[2]+g*w];
  }
  legs.push({J,hind,sx,i,resting,ground:g});
 }
 return legs;
}
function headFrame(pose){
 const pitch=pose.pitch??.96,yaw=pose.yaw??0,P=pose.poll||[0,1.0,2.06];
 const hd=[sin(yaw)*cos(pitch),cos(yaw)*cos(pitch),-sin(pitch)];
 const hu=[sin(yaw)*sin(pitch),cos(yaw)*sin(pitch),cos(pitch)];
 let hl=[cos(yaw),-sin(yaw),0];
 const roll=pose.roll||0;
 const up=add([hu[0]*cos(roll),hu[1]*cos(roll),hu[2]*cos(roll)],hl,sin(roll));
 hl=add([hl[0]*cos(roll),hl[1]*cos(roll),hl[2]*cos(roll)],hu,-sin(roll));
 const at=(a,x,d)=>[P[0]+hd[0]*a+hl[0]*x+up[0]*d,P[1]+hd[1]*a+hl[1]*x+up[1]*d,P[2]+hd[2]*a+hl[2]*x+up[2]*d];
 const dir=(a,x,d)=>[hd[0]*a+hl[0]*x+up[0]*d,hd[1]*a+hl[1]*x+up[1]*d,hd[2]*a+hl[2]*x+up[2]*d];
 const to=p=>{const q=sub(p,P);return [dot(q,hd),dot(q,hl),dot(q,up)]};
 return {P,hd,hu:up,hl,at,dir,to,axes:[hl,hd,up]};
}
// Crest and underline. The crest is skin and ligament, so it lengthens
// when the nose goes down. The underline folds at the throat instead.
function neckLines(H){
 const W=[0,.33,1.565],B=[0,.685,1.165];
 const top=H.at(-.03,0,.03),throat=H.at(.05,0,-.25);
 const span=len(sub(top,W)),D=unit(sub(top,W));
 // Raise the crest most in front of the withers on a carried head.
 const lift=clamp(.1-.19*max(0,span-.84),-.02,.1);
 const side=unit(cross(cross(D,[0,0,1]),D));
 const c1=add(add(W,D,span*.3),side,span*lift*1.05),c2=add(add(W,D,span*.72),side,span*lift);
 const E=unit(sub(throat,B)),reach=len(sub(throat,B));
 const under=unit(cross(cross(E,[0,0,1]),E));
 const d1=add(add(B,E,reach*.34),under,-.03*reach),d2=add(add(throat,H.hd,-.1),H.hu,-.05);
 return {crest:t=>bezier(W,c1,c2,top,t),under:t=>bezier(B,d1,d2,throat,t),W,B,top,throat,span};
}

// ---------------------------------------------------------------- body
function anatomy(pose,ground,fine){
 const F=makeField(7),legs=stance(pose,ground),H=headFrame(pose),N=neckLines(H);
 const pair=fn=>sides.forEach(fn);
 // Trunk: ribs, the narrower fore chest, flank and quarters.
 F.ellipsoid([0,.12,1.2],[.29,.56,.352],sag(.035),.1,TORSO);
 F.ellipsoid([0,.43,1.215],[.208,.29,.345],sag(.12),.1,TORSO);
 F.ellipsoid([0,-.26,1.228],[.264,.4,.3],sag(-.05),.1,TORSO);
 F.ellipsoid([0,-.585,1.24],[.262,.33,.31],sag(-.1),.1,TORSO);
 // Withers, back, loin and the slope of the croup.
 F.cone([0,.45,1.5],[0,.2,1.493],.068,.055,.07,TORSO);
 F.ball([0,.35,1.523],.064,.05,TORSO);
 F.cone([0,.2,1.452],[0,-.32,1.468],.05,.056,.08,TORSO);
 F.cone([0,-.32,1.468],[0,-.515,1.494],.056,.07,.08,TORSO);
 F.cone([0,-.515,1.494],[0,-.82,1.375],.07,.058,.08,TORSO);
 pair(s=>{
  // Shoulder blade with its muscles, triceps, point of shoulder, breast.
  F.ellipsoid([s*.168,.455,1.295],[.07,.31,.125],sag(-.905),.09,TORSO);
  F.ellipsoid([s*.182,.35,1.1],[.074,.17,.15],sag(.5),.085,TORSO);
  F.ball([s*.152,.628,1.118],.064,.09,TORSO);
  F.cone([s*.083,.668,1.06],[s*.078,.515,.905],.094,.078,.06,TORSO);
  // Croup muscle, point of hip, and the hamstrings down to the gaskin.
  F.ellipsoid([s*.136,-.54,1.372],[.138,.25,.148],sag(-.25),.09,TORSO);
  F.ball([s*.226,-.412,1.425],.042,.08,TORSO);
 });
 // Tail head. The dock itself is under the hair and is built with it.
 const sway=pose.tail||0;
 const dock=[[0,-.83,1.386],[sway*.012,-.905,1.335],[sway*.03,-.972,1.232],[sway*.05,-1.0,1.1]];
 F.cone(dock[0],dock[1],.05,.044,.04,TORSO);
 F.ellipsoid([0,-.76,1.19],[.2,.2,.24],sag(-.2),.1,TORSO);
 // Limbs.
 for(const L of legs){
  const {J,hind,sx,i}=L,g=LEG+i;
  if(hind){
   F.ellipsoid(mix(J.root,J.stifle,.5),[.122,.3,.2],sag(atan2(J.stifle[2]-J.root[2],J.stifle[1]-J.root[1])),.08,g);
   F.ball(add(J.stifle,[sx*.01,.016,.005]),.076,.07,g);
   // Gaskin, and behind it the hamstrings running into the hock's cord.
   F.cone(add(J.stifle,[0,-.03,-.03]),add(J.hock,[0,.022,.055]),.1,.05,.06,g);
   const seat=[J.root[0]*.72,J.root[1]-.19,J.root[2]+.1],calf=add(mix(J.stifle,J.hock,.36),[0,-.2,.02]);
   F.cone(seat,calf,.094,.062,.07,g);
   F.ellipsoid(add(mix(J.stifle,J.hock,.4),[0,-.075,.03]),[.07,.17,.1],sag(atan2(J.hock[2]-J.stifle[2],J.hock[1]-J.stifle[1])),.06,g);
   F.cone(add(calf,[0,.01,.02]),J.point,.056,.022,.075,g);
   F.ellipsoid(J.hock,[.044,.06,.07],null,.024,g);
   F.cone(add(J.hock,[0,-.025,0]),J.point,.033,.027,.02,g);
   const below=add(J.hock,[0,-.012,-.05]);
   F.cone(below,add(J.fetlock,[0,0,.03]),.034,.03,.02,g);
   F.cone(add(below,[0,-.036,.01]),add(J.fetlock,[0,-.034,.03]),.021,.02,.014,g);
  }else{
   F.cone(add(J.elbow,[0,.012,.02]),add(J.knee,[0,0,.07]),.08,.046,.05,g);
   F.ellipsoid(add(mix(J.elbow,J.knee,.3),[sx*.012,.05,0]),[.05,.048,.15],null,.04,g);
   F.cone(J.elbow,J.tip,.046,.03,.05,g);
   F.ellipsoid(add(J.knee,[0,.003,0]),[.05,.047,.068],null,.025,g);
   F.ball(add(J.knee,[0,-.05,.013]),.028,.02,g);
   F.cone(add(J.knee,[0,-.002,-.06]),add(J.fetlock,[0,0,.03]),.03,.028,.02,g);
   F.cone(add(J.knee,[0,-.035,-.05]),add(J.fetlock,[0,-.034,.03]),.02,.019,.014,g);
  }
  F.ball(J.fetlock,.043,.02,g);
  F.ball(add(J.fetlock,[0,-.033,-.01]),.029,.02,g);
  const down=sub(J.coronet,J.fetlock);
  F.cone(add(J.fetlock,down,.1),add(J.fetlock,down,1.1),.036,.047,.02,g);
 }
 // Neck: overlapping sections between crest and underline.
 const cuts=9;
 for(let i=0;i<cuts;i++){
  const t=i/(cuts-1),a=N.crest(t),b=N.under(t),deep=len(sub(a,b));
  const c=mix(a,b,.48),w=unit(sub(N.crest(min(1,t+.06)),N.crest(max(0,t-.06))));
  const v=unit(sub(a,b)),wide=.058+.067*(1-t)**1.6;
  const lateral=unit(cross(w,v));
  const reach=len(sub(N.crest(min(1,t+1/(cuts-1))),N.crest(max(0,t-1/(cuts-1)))))*(t>0&&t<1?.5:1);
  F.ellipsoid(c,[wide,reach*(1.15-.5*t*t)+.03,deep*.5],[lateral,unit(cross(v,lateral)),v],.085,NECK);
 }
 const drop=t=>mix(N.crest(t),N.under(t),.075);
 for(let i=0;i<6;i++)F.cone(drop(i/6),drop((i+1)/6),.05-.016*i/6,.05-.016*(i+1)/6,.05,NECK);
 // Windpipe and the long muscles beside it: a round underline, not an edge.
 const pipe=t=>mix(N.under(t),N.crest(t),(.05-.016*t)/max(.2,len(sub(N.crest(t),N.under(t)))));
 for(let i=0;i<7;i++)F.cone(pipe(i/7),pipe((i+1)/7),.056-.018*i/7,.056-.018*(i+1)/7,.05,NECK);
 // Skull. a runs from poll to lips, d towards the forehead.
 const A=(a,x,d)=>H.at(a,x,d),hx=H.axes;
 F.ellipsoid(A(.055,0,-.05),[.094,.1,.086],hx,.06,HEAD);
 F.ellipsoid(A(.175,0,-.04),[.105,.135,.076],hx,.06,HEAD);
 F.cone(A(.22,0,-.05),A(.5,0,-.038),.086,.055,.06,HEAD);
 F.ellipsoid(A(.38,0,-.092),[.071,.17,.074],hx,.05,HEAD);
 F.cone(A(.25,0,-.21),A(.47,0,-.136),.03,.022,.04,HEAD);
 F.ellipsoid(A(.547,0,-.047),[.057,.058,.053],hx,.04,HEAD);
 F.ellipsoid(A(.586,0,-.083),[.044,.034,.035],hx,.03,HEAD);
 F.ellipsoid(A(.556,0,-.128),[.036,.04,.027],hx,.02,HEAD);
 F.ball(A(.522,0,-.143),.027,.028,HEAD);
 pair(s=>{
  F.ball(A(.197,s*.086,.004),.032,.03,HEAD);
  F.cone(A(.238,s*.092,-.086),A(.37,s*.066,-.083),.02,.016,.03,HEAD);
  F.ellipsoid(A(.176,s*.058,-.168),[.05,.115,.118],hx,.045,HEAD);
  F.cone(A(.22,s*.05,-.243),A(.49,s*.028,-.146),.032,.024,.035,HEAD);
  F.ball(A(.561,s*.043,-.013),.027,.024,HEAD);
 });
 // Orbit, lids and the comma of each nostril: only where a relief is cast.
 const eyes=[],nostrils=[];
 pair(s=>{
  const eye={c:A(.214,s*.1,-.03),ball:A(.214,s*.083,-.03),n:unit(H.dir(.1,s*.97,.22)),u:unit(H.dir(.94,0,-.34)),s};
  const nose={c:A(.571,s*.05,-.024),n:unit(H.dir(.55,s*.74,.38)),u:unit(H.dir(.5,-s*.3,-.8)),s};
  eyes.push(eye);nostrils.push(nose);
  if(!fine)return;
  const slant=[H.dir(0,s,0),unit(H.dir(.94,0,-.34)),unit(H.dir(.34,0,.94))];
  F.carve.ellipsoid(A(.214,s*.097,-.03),[.02,.0195,.0105],slant,.006);
  eye.pit={c:A(.214,s*.097,-.03),axes:slant,r:[.03,.0215,.0125]};
  F.cone(A(.196,s*.097,-.013),A(.232,s*.099,-.021),.0085,.007,.008,HEAD);
  F.cone(A(.2,s*.098,-.046),A(.23,s*.099,-.043),.005,.005,.008,HEAD);
  F.carve.ball(A(.166,s*.083,.012),.026,.03);
  const flare=[unit(H.dir(.55,s*.74,.38)),unit(H.dir(.5,-s*.3,-.8)),unit(cross(H.dir(.55,s*.74,.38),H.dir(.5,-s*.3,-.8)))];
  F.carve.ellipsoid(A(.573,s*.05,-.022),[.014,.0175,.0095],flare,.006);
  nose.pit={c:A(.573,s*.05,-.022),axes:flare,r:[.022,.019,.011]};
  F.carve.ball(A(.583,s*.044,-.036),.0075,.006);
 });
 return {F,legs,H,N,dock,eyes,nostrils};
}

// ---------------------------------------------------------------- skins
// Who keeps which part of the one surface. The trunk gives way to a leg
// below the level where the limb hangs free, to the neck in front of the
// section through withers and breast, and the neck to the head at the
// throat. Positive values are metres into the neighbour's keeping.
function keeping(body){
 const {legs,H,N}=body;
 // A section only divides the body near itself: the plane through the
 // throat would otherwise claim the whole front of a carried neck.
 const plane=(a,b,lateral,r)=>{
  const n=unit(cross(sub(a,b),lateral)),c=mix(a,b,.5);
  const side=sign=>p=>min(sign*dot(sub(p,a),n),r-len(sub(p,c)));
  return {front:side(1),back:side(-1)};
 };
 const base=plane(N.W,N.B,[1,0,0],.56);
 // Jaw and throat interleave: neither gives way there. Each keeps what its
 // own rays meet squarely, and the groove between is cast from outside.
 const cut=legs.map(L=>{
  const z=(L.hind?.905:.86)+L.ground*.1,J=L.J;
  const c=L.hind?mix(J.stifle,J.hock,.2):J.elbow;
  return {z,x:c[0],f:c[1],r:L.hind?.3:.2};
 });
 const limb=p=>{
  let far=-1;
  for(const c of cut){
   const dx=p[0]-c.x,df=p[1]-c.f;
   if(dx*dx+df*df<c.r*c.r)far=max(far,c.z-p[2]);
  }
  return far;
 };
 // The hollow in front of the shoulder is the neck's to draw: there the
 // trunk keeps only what its rays met squarely. Over a limb any will do.
 let toNeck=false;
 return {trunk:p=>{const a=base.front(p),b=limb(p);toNeck=a>b;return max(a,b)},strict:()=>toNeck?.5:.3,neck:base.back,head:null,
  leg:i=>p=>p[2]-cut[i].z,cut};
}
function skins(body,detail,covered){
 const {F,legs,H,N}=body,out=[],keep=keeping(body);
 const fine=detail===2,mid=detail===1,slack=fine?1:mid?2.4:4.5;
 // Trunk about a level axis, tail to breast.
 {
  const n=fine?28:mid?10:6;
  const fs=fine?[-.84,-.8,-.74,-.67,-.6,-.53,-.46,-.39,-.32,-.25,-.18,-.11,-.04,.03,.1,.17,.24,.3,.36,.41,.46,.51,.56,.6,.63]:
   mid?[-.82,-.66,-.46,-.24,0,.24,.44,.58]:[-.78,-.3,.2,.58];
  const pts=fs.map(f=>[0,f,1.2+.03*ease(-.25,-.75,f)]);
  let rings=along(pts,[0,0,1]);
  rings=[...crown(rings[0],fine?[1.3,.95,.6,.3]:mid?[1.1,.55]:[.9],-1),...rings,...crown(rings.at(-1),fine?[.3,.6,.95,1.3]:mid?[.55,1.1]:[.9],1)];
  out.push({name:'trunk',...skin(F,rings,n,{foreign:keep.trunk,lap:.04*slack,reach:.1*slack,square:fine?keep.strict:.08,graze:fine?.3:.08,limit:.62,phase:.5,head:true,tail:true})});
 }
 // Neck: true sections from crest to underline, begun inside the chest.
 {
  const n=fine?22:mid?8:5,m=fine?13:mid?5:3;
  const rings=[];
  for(let i=0;i<=m;i++){
   const t=-.1+1.2*i/m,a=N.crest(t),b=N.under(t);
   const v=unit(sub(a,b)),w0=unit(sub(N.crest(t+.03),N.crest(t-.03)));
   const u=unit(cross(v,w0));
   rings.push({o:mix(a,b,.5),u,v,w:cross(u,v)});
  }
  out.push({name:'neck',...skin(F,rings,n,{foreign:keep.neck,lap:.06*slack,reach:.09*slack,square:fine?.4:.08,graze:fine?.3:.08,limit:.62,phase:.5,jump:fine?3.2:0})});
 }
 // Head, poll to lips.
 {
  const n=fine?26:mid?8:5;
  const as=fine?[.03,.06,.09,.12,.15,.175,.2,.225,.25,.28,.31,.34,.37,.4,.43,.46,.49,.515,.535,.552,.568]:
   mid?[.05,.16,.28,.42,.54]:[.08,.3,.52];
  const pts=as.map(a=>H.at(a,0,-.075+.028*ease(.3,.56,a)));
  let rings=along(pts,H.hl);
  rings=[...crown(rings[0],fine?[1.25,.9,.5]:[.9],-1),...rings,...crown(rings.at(-1),fine?[.35,.7,1.05,1.32]:[.9],1)];
  out.push({name:'head',...skin(F,rings,n,{foreign:keep.head,covered,limit:.34,phase:.5,head:true,tail:true,jump:fine?3.2:0})});
 }
 for(const L of legs){
  const {J,hind,i}=L;
  const n=hind?(fine?16:mid?6:3):(fine?14:mid?6:3);
  const chain=hind?[J.root,add(J.stifle,[-L.sx*.02,-.17,.0]),add(mix(J.stifle,J.hock,.5),[0,-.075,0]),J.hock,J.fetlock,J.coronet]:
   [J.root,add(J.elbow,[0,.015,0]),J.knee,J.fetlock,J.coronet];
  const marks=hind?(fine?[.975,.94,.92,.905,.87,.83,.79,.75,.715,.68,.65,.62,.59,.56,.5,.4,.3,.27,.245,.22,.195,.165,.135,.105]:
    mid?[1.04,.93,.8,.68,.6,.5,.27,.22,.12]:[1.04,.72,.58,.24,.11]):
   (fine?[.94,.9,.875,.86,.82,.77,.71,.65,.6,.565,.535,.505,.475,.445,.36,.3,.275,.25,.225,.2,.17,.14,.11]:
    mid?[1.0,.88,.72,.56,.5,.42,.27,.22,.12]:[1.0,.7,.5,.24,.11]);
  // Heights are given for the neutral leg and follow the posed joints.
  const neutral=hind?[1.17,.975,.79,.605,.243,.088]:[1.05,.915,.502,.243,.088];
  const station=z=>{
   let s=0;
   while(s<neutral.length-2&&z<neutral[s+1])s++;
   const t=clamp((neutral[s]-z)/(neutral[s]-neutral[s+1]),-.3,1.25);
   return mix(chain[s],chain[s+1],t);
  };
  const rings=marks.map(z=>({o:station(z),u:[1,0,0],v:[0,1,0],w:[0,0,-1]}));
  out.push({name:'leg'+i,leg:L,...skin(F,rings,n,{foreign:keep.leg(i),lap:.03*slack,reach:.06*slack,square:fine?.3:.08,graze:fine?.3:.08,limit:hind?.34:.24,phase:.5,warp:fine?(hind?t=>atan2(1.75*sin(t),cos(t)):t=>atan2(1.3*sin(t),cos(t))):null})});
 }
 return out;
}

// ---------------------------------------------------------------- lofts
// A grid of points with normals from its own neighbours.
function sheet(rows,closed=false){
 const R=rows.length,n=rows[0].length;
 const at=(i,j)=>rows[clamp(i,0,R-1)][closed?(j+n)%n:clamp(j,0,n-1)];
 let last=[0,0,1];
 const V=rows.map((row,i)=>row.map((p,j)=>{
  const c=cross(sub(at(i+1,j),at(i-1,j)),sub(at(i,j+1),at(i,j-1)));
  if(len(c)>1e-9)last=unit(c);
  return {p,n:last};
 }));
 const quads=[];
 for(let i=1;i<R;i++)for(let j=0;j<(closed?n:n-1);j++){
  const l=(j+1)%n;
  quads.push({v:[V[i-1][j],V[i-1][l],V[i][l],V[i][j]],i,j});
 }
 return {V,quads};
}
const usable=q=>{
 // The kit reads a face's plane from its first, second and last corner.
 const v=q.v,m=v.length;
 for(let r=0;r<m;r++){
  const a=v[r].p,b=v[(r+1)%m].p,c=v[(r+m-1)%m].p;
  if(len(cross(sub(b,a),sub(c,a)))>1e-9)return r;
 }
 return -1;
};

// ---------------------------------------------------------------- hoof
// Wall, coronary band and an iron shoe. A standing hoof follows the turf
// under each point of its bearing edge. A resting one tips on its toe.
function hoof(L,gz,detail,tone){
 const {J,hind,sx,resting}=L,n=detail===2?12:detail?6:3,out=[];
 const yaw=sx*(hind?.13:.035),fw=[sin(yaw),cos(yaw),0],lt=[cos(yaw),-sin(yaw),0];
 const c=J.hoof,toe=hind?.078:.074,heel=.055,wide=hind?.058:.063,tip=1.0;
 const base=gz(c[0],c[1]);
 const at=(h,k,back,phi,grow=0)=>{
  const cs=cos(phi),sn=sin(phi);
  let f=(cs>=0?toe:heel)*cs*k-back*(.75+.25*cs)+(cs>=0?grow*cs:grow*cs),x=(wide*k+grow)*sn*(1-(hind?.1:.04)*max(0,cs)),z=h*(.75+.25*cs);
  const gx=c[0]+fw[0]*f+lt[0]*x,gf=c[1]+fw[1]*f+lt[1]*x;
  if(resting){
   const r=f-toe,ff=r*cos(tip)+z*sin(tip),zz=-r*sin(tip)+z*cos(tip);
   f=toe+ff;
   return [c[0]+fw[0]*f+lt[0]*x,c[1]+fw[1]*f+lt[1]*x,base+zz];
  }
  return [gx,gf,gz(gx,gf)+z];
 };
 const ring=(h,k,back,grow)=>Array.from({length:n},(_,j)=>at(h,k,back,tau*(j+.5)/n,grow));
 // Toe wall at about 51 degrees, in line with the pastern above it.
 const rows=detail===2?[ring(.128,.6,.079),ring(.098,.71,.063),ring(.084,.775,.053),ring(.058,.86,.036),ring(.03,.93,.018),ring(.009,.99,.005)]:
  detail?[ring(.12,.62,.073),ring(.084,.775,.053),ring(.009,.99,.005)]:[ring(.11,.66,.065),ring(-.008,1,0)];
 const wall=sheet(rows,true);
 for(const q of wall.quads)out.push({...q,mat:['hoofhorn',q.i===2&&detail===2?tone.band:tone.wall]});
 if(detail===2){
  // Shoe: a flat iron rim a little proud of the wall, open at the heels.
  const shoe=sheet([ring(.011,.99,.007,.0035),ring(.009,1.0,.006,.0045),ring(-.006,1.0,.004,.0045)],true);
  for(const q of shoe.quads)out.push({...q,mat:['iron','#3b3936']});
  if(resting&&detail===2){
   const rim=ring(-.006,1.0,.004,.0045),inner=ring(-.004,.72,.004,0),mid=at(-.001,0,.004,0);
   const flat=sheet([rim,inner],true);
   for(const q of flat.quads)out.push({...q,mat:['iron','#33312f']});
   const nrm=unit(cross(sub(inner[1],inner[0]),sub(inner[2],inner[0])));
   for(let j=0;j<n;j++)out.push({v:[{p:mid,n:nrm},{p:inner[j],n:nrm},{p:inner[(j+1)%n],n:nrm}],mat:['hoofhorn',tone.sole]});
  }
 }
 return out;
}

// ---------------------------------------------------------------- ears
// A rolled leaf: convex behind, hollow towards the sound it is turned to.
function ear(H,sx,set,detail){
 const n=detail===2?8:5;
 const base=H.at(.05,sx*.058,.034);
 const dir=unit(H.dir(-.5+(set?.back||0),sx*(.24+(set?.out||0)),.84));
 let open=H.dir(.6+(set?.turn||0),sx*(.3+(set?.splay||0)),.55);
 open=unit(add(open,dir,-dot(open,dir)));
 const side=cross(dir,open),long=.168;
 const ts=detail===2?[-.14,-.02,.12,.3,.5,.7,.86,.95,1]:[-.1,.15,.5,.85,1];
 const rows=ts.map(t=>{
  const u=clamp(t),w=t>=1?.002:.036*sin(PI*clamp(.2+.8*u*.9))**.7*(1-.2*u);
  const hollow=.8*ease(.06,.34,t)*(1-.3*ease(.8,1,t)),c=add(add(base,dir,long*t),open,.016*sin(PI*u)-.006);
  return Array.from({length:n},(_,j)=>{
   const a=tau*j/n,cs=cos(a),sn=sin(a);
   return add(add(c,side,w*sn*(1-.12*max(0,cs))),open,w*.72*cs*(cs>0?1-hollow:1)+(cs>0?-w*.2*hollow:0));
  });
 });
 const S=sheet(rows,true);
 for(const q of S.quads)q.inner=cos(tau*(q.j+.5)/n)>.55&&ts[q.i]>.05;
 return {quads:S.quads,base,dir,side:sx};
}

// ---------------------------------------------------------------- hair
// One lock: a strip three points wide laid on the skin from its root,
// free at the end, which parts into a tuft of unequal points.
function lock(path,width,rand,fingers=2,tuft=1){
 // path: [{p,n,across}] root to tip, `across` the direction of its width.
 const R=path.length,rows=[];
 for(let i=0;i<R;i++){
  const t=i/(R-1),q=path[i],w=width*(1-.5*t*t)*(i===0?.8:1);
  rows.push([add(q.p,q.across,-w*.5),add(q.p,q.n,w*.16),add(q.p,q.across,w*.5)]);
 }
 const S=sheet(rows),quads=S.quads,last=S.V[R-1],prev=S.V[R-2];
 const down=unit(sub(path[R-1].p,path[R-2].p)),reach=len(sub(path[R-1].p,path[R-2].p));
 // Tuft: each finger runs on past the last row to its own point.
 const cuts=fingers===3?[[0,.5],[.5,1.2],[1.2,2]]:[[0,.9],[.9,2]];
 for(const [a,b] of cuts){
  const at=u=>u<=1?{p:mix(last[0].p,last[1].p,u),n:last[1].n}:{p:mix(last[1].p,last[2].p,u-1),n:last[1].n};
  const A=at(a),B=at(b),point=add(mix(A.p,B.p,.4+.3*rand()),down,reach*tuft*(.6+.9*rand()));
  quads.push({v:[A,B,{p:point,n:last[1].n}],tip:true});
 }
 return quads;
}

// ---------------------------------------------------------------- colour
function palette(look){
 const coat=rgb(look.coat),points=rgb(look.points||look.coat),pale=rgb(look.pale||'#d9c3a0');
 return {coat,points,pale,white:rgb(look.white||'#e8dfcc'),mane:rgb(look.mane),skin:rgb(look.skin||'#2b2422'),
  horn:look.horn||'#39312b',hornPale:look.hornPale||'#b9a888',leather:look.leather||'#4a2f20'};
}
function coatTone(C,look,body,part,p,n){
 const z=p[2];
 let c=C.coat,mat='hide';
 // Countershading: a paler belly and inner thigh, a deeper back.
 c=blend(c,C.pale,ease(.1,-.9,n[2])*ease(1.2,.86,z)*(look.mealy??.3));
 c=blend(c,C.points,.1*ease(-.2,.95,n[2])*ease(1.2,1.52,z));
 if(part.leg){
  const L=part.leg,h=z-L.ground;
  c=blend(c,C.points,(look.stockings??0)*ease(L.hind?.7:.62,L.hind?.52:.44,h));
  const sock=look.socks?.[L.i]||0;
  if(sock>0){
   const a=atan2(p[0]-L.J.fetlock[0],p[1]-L.J.fetlock[1]);
   const edge=sock+.016*sin(3*a+L.i*1.7)+.011*sin(7*a+L.i*2.3);
   c=blend(c,C.white,ease(edge+.012,edge-.012,h));
  }
 }
 if(part.name==='head'||part.head){
  const [a,x,d]=body.H.to(p);
  if(look.blaze){
   // Follow the skin's own columns so the edge of the white stays a line.
   const psi=abs(atan2(x,d+.075-.028*ease(.3,.56,a)));
   if(psi<look.blaze*(a<.17?.45:1)&&a>.105&&a<.525)c=C.white;
  }
  // Bare skin of the muzzle. One tone a face cannot carry a gradient, so
  // the hair ends on a line of the skin's own rings, with one ring between.
  const bare=a>.5?1:a>.47?.5:0;
  c=blend(c,C.skin,bare*(look.muzzle??.9));
  if(bare>.72)mat='muzzle';
 }
 return {c,mat};
}

// ---------------------------------------------------------------- build
// The composed animal is kept as a tape of faces and named marks, so the
// second level of detail, a rebuilt plot or the light bake replays it.
const memo=new Map();
export function stockhorse(k,look={}){
 const s=look.scale||1,pose=look.pose||{},detail=k.detail;
 const gz=(x,f)=>k.g(x*s,-f*s)/s;
 const ground=hooves.map(([x,f],i)=>{
  const [df,dx]=pose.feet?.[i]||[0,0];
  return gz(x+(i%2?1:-1)*dx,f+df+(pose.rest===i?-.05:0));
 });
 if(k.hoofprints)k.hoofprints(s,stance(pose,ground).map(({J,resting,hind,sx})=>{
  const [x,f]=J.hoof,fw=resting?.078:.009,yaw=sx*(hind?.13:.035);
  return [x+fw*sin(yaw),-f-fw*cos(yaw),resting];
 }));
 if(!k.mark)return {ground};
 const key=JSON.stringify([look,detail,ground.map(g=>Math.round(g*2000))]);
 let tape=memo.get(key);
 if(!tape){
  tape=compose(look,detail,ground,gz);
  if(memo.size>23)memo.delete(memo.keys().next().value);
  memo.set(key,tape);
 }
 const start=k.mark(),at={};
 for(const op of tape.ops){
  if(op.length===1)at[op[0]]=k.mark();
  else k.face(op[0],op[1],op[2]);
 }
 const end=k.mark(),P=q=>k.point(q[0],q[1],q[2]),R=tape.rig;
 k.mark({kind:'animal',start,end,horse:R?{
  seed:R.seed,scale:s,limbs:at.limbs,tail:at.tail,neck:at.neck,head:at.head,
  ears:R.ears.map((e,i)=>({start:at['ear'+i],end:at['ear'+i+'e'],side:e.side,pivot:P(e.pivot),tip:P(e.tip)})),
  eyes:R.eyes.map((e,i)=>({start:at['eye'+i],ball:at['eye'+i+'b'],end:at['eye'+i+'e'],centre:P(e.centre),out:P(e.out),side:e.side})),
  origin:P([0,0,0]),fore:P([0,-1,0]),right:P([1,0,0]),
  girth:P(R.girth),dock:P(R.dock),withers:P(R.withers),poll:P(R.poll),muzzle:P(R.muzzle),brow:P(R.brow),
  still:R.still,down:R.down
 }:undefined});
 return {ground,anchors:tape.anchors,faces:tape.faces,calls:tape.calls,body:tape.body,parts:tape.parts};
}
function compose(look,detail,ground,gz){
 const s=look.scale||1,pose=look.pose||{},ops=[];
 const local=p=>[p[0]*s,-p[1]*s,p[2]*s],turn=n=>[n[0],-n[1],n[2]];
 const k={mark:name=>{ops.push([name])}};
 const fine=detail===2,rand=(()=>{let i=(look.seed||7)*9301+49297;return ()=>((i=Math.imul(i,1664525)+1013904223)>>>0)/4294967296})();
 const body=anatomy(pose,ground,fine),C=palette(look),{F,H,N,legs}=body;
 // Reliefs first: the head skin passes under them.
 const reliefs=[];
 if(fine){
  for(const e of body.eyes)reliefs.push({kind:'eye',e,...relief(F,e.c,e.n,e.u,[.036,.027],5,14,{above:.03,depth:.05,bias:.85})});
  for(const e of body.nostrils)reliefs.push({kind:'nostril',e,...relief(F,e.c,e.n,e.u,[.03,.024],4,12,{above:.03,depth:.05,bias:.85})});
 }
 const covered=reliefs.length?p=>reliefs.some(r=>r.cover(p)>0):null;
 const parts=skins(body,detail,covered);
 let faces=0;
 // One tone per face, a function of place alone: two skins that share a
 // stretch of surface then agree, and no face stands out from the next.
 const jitter=()=>1;
 const put=(v,mat)=>{
  const r=usable({v});
  if(r<0)return;
  const w=r?[...v.slice(r),...v.slice(0,r)]:v;
  ops.push([w.map(a=>local(a.p)),mat,w.map(a=>turn(a.n))]);faces++;
 };
 const centre=v=>{let c=[0,0,0];for(const a of v)c=add(c,a.p,1/v.length);return c};
 const mean=v=>{let c=[0,0,0];for(const a of v)c=add(c,a.n,1/v.length);return c};
 const coat=(part,quads)=>{
  for(const q of quads){
   const p=centre(q.v),t=coatTone(C,look,body,part,p,mean(q.v));
   let c=t.c;
   if(look.debug){
    const base={trunk:[200,90,70],neck:[90,170,90],head:[90,110,210]}[part.name]||(part.leg?.hind?[190,90,200]:[220,190,60]);
    c=q.v.some(a=>a.done)?blend(base,[20,20,20],.45):base;
   }
   const j=jitter(p);
   put(q.v,[t.mat,hex(c.map(x=>x*j))]);
  }
 };
 const byName=n=>parts.find(q=>q.name===n);
 // ---- body: trunk, limbs, hooves
 coat(byName('trunk'),byName('trunk').quads);
 if(fine){
  // Floors a ray from an axis cannot reach: between the forelegs, and
  // the groin with the fold in front of each stifle. Cast from below.
  const floor=(c,half,rounds,count)=>relief(F,c,[0,0,-1],[0,1,0],half,rounds,count,{above:.3,depth:.34,bias:.9});
  for(const r of [floor([0,.47,.88],[.2,.24],5,14),floor([0,-.56,.95],[.27,.3],7,20)])coat({},r.quads);
 }
 k.mark('limbs');
 for(const L of legs){
  coat(parts.find(q=>q.leg===L),parts.find(q=>q.leg===L).quads);
  const sock=look.socks?.[L.i]||0;
  const tone={wall:sock?C.hornPale:C.horn,band:sock?'#a8977a':'#2c2622',sole:'#5a5046'};
  for(const q of hoof(L,gz,detail,tone))put(q.v,q.mat);
 }
 // ---- tail
 k.mark('tail');
 const hair=(c,v=1)=>['horsehair',hex(c.map(x=>x*v))];
 {
  const D=body.dock,sway=pose.tail||0,swing=t=>[sway*(.012+.07*t*t),0,0];
  const line=[D[0],D[1],D[2],D[3],[.05*sway,-1.012,.9],[.06*sway,-1.004,.7],[.07*sway,-.985,.52],[.075*sway,-.968,.4],[.08*sway,-.955,.33]];
  const wide=[.046,.052,.058,.066,.071,.068,.056,.036,.008],deep=[.04,.043,.046,.049,.05,.047,.04,.026,.006];
  const cols=fine?10:detail?6:4,pick=fine?[0,1,2,3,4,5,6,7,8]:detail?[0,2,4,6,8]:[0,3,6,8];
  const frame=i=>{
   const w=unit(sub(line[min(line.length-1,i+1)],line[max(0,i-1)]));
   const u=unit(cross([0,1,0],w)),v=cross(w,u);
   return {u,v,w};
  };
  const rows=pick.map(i=>{
   const {u,v}=frame(i);
   return Array.from({length:cols},(_,j)=>{
    const a=tau*(j+.5)/cols,ripple=fine?1+.1*sin(3*a+i*1.3):1;
    return add(add(line[i],u,wide[i]*cos(a)*ripple),v,deep[i]*sin(a)*ripple);
   });
  });
  const core=sheet(rows,true);
  for(const q of core.quads)put(q.v,hair(C.mane,.9+.14*noise(q.i*3.1+q.j*7.7)));
  if(detail&&!look.bare){
   // Outer locks over the back and sides of the dock, each to its own length.
   const count=fine?11:5;
   for(let m=0;m<count;m++){
    const a=PI*(.08+.84*(m+.5)/count)+PI,from=1+(m%3),drop=.62+.5*rand(),path=[];
    const steps=fine?7:4;
    for(let i=0;i<=steps;i++){
     const t=from+(8.3-from)*drop*i/steps,i0=min(7,floor(t)),f=t-i0;
     const A=frame(i0),B=frame(i0+1);
     const c=mix(line[i0],line[i0+1],f),w=wide[i0]+(wide[i0+1]-wide[i0])*f,d=deep[i0]+(deep[i0+1]-deep[i0])*f;
     const u=unit(mix(A.u,B.u,f)),v=unit(mix(A.v,B.v,f));
     const wig=.012*sin(2.3*i+m*1.9),ca=cos(a+wig*8),sa=sin(a+wig*8);
     const nrm=unit(add([u[0]*ca*d,u[1]*ca*d,u[2]*ca*d],v,sa*w));
     const p=add(add(add(c,u,(w+.012)*ca),v,(d+.012)*sa),nrm,.004+.01*i/steps);
     path.push({p,n:nrm,across:unit(cross(nrm,unit(mix(A.w,B.w,f))))});
    }
    const shade=.82+.3*rand();
    for(const q of lock(path,.05+.02*rand(),rand,fine?3:2))put(q.v,hair(C.mane,shade*(q.tip?.92:1)));
   }
  }
 }
 // ---- neck and mane
 k.mark('neck');
 const section=t=>{
  const a=N.crest(t),b=N.under(t),v=unit(sub(a,b)),w0=unit(sub(N.crest(t+.03),N.crest(t-.03)));
  const u=unit(cross(v,w0));
  return {o:mix(a,b,.5),u,v,w:cross(u,v)};
 };
 coat(byName('neck'),byName('neck').quads);
 if(fine){
  // The groove behind each jaw, the floor of the throat between them and
  // the top of each shoulder beside the withers. Cast from outside.
  const T=section(.9),lat=T.u,downNeck=unit(sub(N.under(.75),N.under(1))),at=add(N.under(.9),T.v,.05);
  for(const sx of sides)coat({head:true},relief(F,add(at,lat,sx*.07),[lat[0]*sx,lat[1]*sx,lat[2]*sx],downNeck,[.15,.1],4,12,{above:.14,depth:.2,bias:.9}).quads);
  coat({head:true},relief(F,N.under(.92),[-T.v[0],-T.v[1],-T.v[2]],downNeck,[.15,.075],4,12,{above:.16,depth:.24,bias:.9}).quads);
  for(const sx of sides)coat({},relief(F,[sx*.1,.38,1.5],[sx,0,.35],[0,1,0],[.17,.1],3,10,{above:.16,depth:.24,bias:.9}).quads);
  coat({},relief(F,add(N.W,[0,.16,.02]),[0,-.25,1],[0,1,0],[.2,.11],3,10,{above:.2,depth:.3,bias:.9}).quads);
  // And the breast, where the underline runs into the chest.
  coat({},relief(F,add(N.B,[0,.05,.02]),[0,1,.1],[1,0,0],[.17,.19],4,12,{above:.2,depth:.3,bias:.9}).quads);
 }
 if(detail&&!look.bare){
  // The roots stand as a low ridge along the crest, seen from both sides.
  const fall=look.maneSide??1,ridge=fine?18:7,rows=[];
  for(let i=0;i<=ridge;i++){
   const t=.03+.95*i/ridge,S=section(t),r0=F.exit(S.o,S.v,.45);
   if(!(r0>0))continue;
   const top=add(S.o,S.v,r0),high=.024*(1-.5*ease(.8,1,t))*(1-.6*ease(.12,0,t));
   rows.push([add(add(top,S.u,-.024),S.v,-.012),add(add(top,S.v,high),S.u,fall*.006),add(add(top,S.u,.024),S.v,-.012)]);
  }
  if(rows.length>2)for(const q of sheet(rows).quads)put(q.v,hair(C.mane,.9));
  // Each lock leaves the crest and hangs plumb down one side of the neck.
  const locks=Math.round((fine?28:9)*max(1,N.span/.86));
  for(let m=0;m<locks;m++){
   const t=.05+.92*(m+.2+.6*rand())/locks,S=section(t),side=fall;
   const r0=F.exit(S.o,S.v,.45);
   if(!(r0>0))continue;
   const root=add(S.o,S.v,r0),along=unit(sub(N.crest(t+.03),N.crest(t-.03)));
   const lateral=unit(cross(along,[0,0,1])),out=[lateral[0]*side,lateral[1]*side,lateral[2]*side];
   const length=(.2+.1*rand())*(1-.4*ease(.78,1,t))*(1-.25*ease(.18,0,t)),steps=fine?5:3;
   const path=[{p:add(add(root,out,-.012),[0,0,.012]),n:unit(add([0,0,1],out,-.4)),across:along}];
   let hung=null;
   for(let i=1;i<=steps;i++){
    const drop=length*i/steps-.012,M=add(root,[0,0,-.012-drop]);
    const lift=.008+.008*sin(PI*i/steps)+.004*rand();
    const r=hung?NaN:F.exit(M,out,.3);
    if(r>0){
     const p0=add(M,out,r),n=F.normal(...p0);
     path.push({p:add(p0,n,lift),n,across:along});
    }else{
     hung=hung||path.at(-1);
     path.push({p:add(add(hung.p,[0,0,-(drop-(root[2]-.012-hung.p[2]))]),out,.004*i),n:hung.n,across:along});
    }
   }
   const shade=.86+.24*rand();
   for(const q of lock(path,(.07+.03*rand())*(fine?1:2.2),rand,fine&&m%2?3:2))put(q.v,hair(C.mane,shade*(q.tip?.93:1)));
  }
 }
 // ---- head: skin, lids, nostrils, eyes, forelock, headcollar
 k.mark('head');
 const headPart=byName('head');
 coat(headPart,headPart.quads);
 const eyeMarks=[];
 for(const r of reliefs){
  if(r.kind==='eye')k.mark('eye'+eyeMarks.length);
  for(const q of r.quads){
   const p=centre(q.v),g=r.e.pit,o=sub(p,g.c);
   const t=coatTone(C,look,body,{head:true},p,mean(q.v));
   // Dark only inside the carved orbit or nostril, not on the brow beside it.
   const pit=ease(1.12,.86,hypot(dot(o,g.axes[0])/g.r[0],dot(o,g.axes[1])/g.r[1],dot(o,g.axes[2])/g.r[2]));
   const c=blend(t.c,r.kind==='eye'?[30,23,21]:[24,17,16],pit*.95),j=jitter(p);
   put(q.v,[pit>.5?'muzzle':t.mat,hex(c.map(x=>x*j))]);
  }
  if(r.kind==='eye'){
   k.mark('eye'+eyeMarks.length+'b');
   // Cornea: the part of the globe that shows between the lids.
   const e=r.e,ax=e.n,u=r.u,v=r.v,R=.0218,rows=[];
   for(let i=1;i<=4;i++){
    const a=i*.3;
    rows.push(Array.from({length:10},(_,j)=>{
     const t=tau*j/10,d=add(add([ax[0]*cos(a),ax[1]*cos(a),ax[2]*cos(a)],u,sin(a)*cos(t)),v,sin(a)*sin(t));
     return {p:add(e.ball,d,R),n:d};
    }));
   }
   const pole={p:add(e.ball,ax,R),n:ax};
   for(let j=0;j<10;j++)put([pole,rows[0][j],rows[0][(j+1)%10]],['eyewet','#20150f']);
   for(let i=1;i<4;i++)for(let j=0;j<10;j++)put([rows[i-1][j],rows[i-1][(j+1)%10],rows[i][(j+1)%10],rows[i][j]],['eyewet',i<2?'#20150f':'#2f2018']);
   k.mark('eye'+eyeMarks.length+'e');
   eyeMarks.push({centre:local(e.c),out:local(add(e.c,e.n,.1)),side:e.s});
  }
 }
 const axisD=a=>-.075+.028*ease(.3,.56,a);
 const onHead=(a,psi,lift=0)=>{
  const o=H.at(a,0,axisD(a)),d=add([H.hl[0]*sin(psi),H.hl[1]*sin(psi),H.hl[2]*sin(psi)],H.hu,cos(psi));
  const r=F.exit(o,d,.34);
  if(!(r>0))return null;
  const p=add(o,d,r),n=F.normal(...p);
  return {p:add(p,n,lift),n,raw:p};
 };
 if(detail&&!look.bare){
  // Forelock, from between the ears down the forehead.
  const locks=fine?5:2;
  for(let m=0;m<locks;m++){
   const x0=(m-(locks-1)/2)*1.0/locks,path=[],reach=.1+.05*rand();
   const steps=fine?4:3;
   for(let i=0;i<=steps;i++){
    const a=.01+reach*i/steps,q=onHead(a,x0+.5*x0*i/steps,.005+.005*sin(PI*i/steps));
    if(!q)break;
    path.push({p:q.p,n:q.n,across:H.hl});
   }
   if(path.length<3)continue;
   const shade=.84+.26*rand();
   for(const q of lock(path,.036+.012*rand(),rand,2,.6))put(q.v,hair(C.mane,shade*(q.tip?.93:1)));
  }
 }
 const anchors={};
 if(fine&&look.halter!==false){
  // Headcollar: noseband, cheek and crown in one run each side, throatlatch.
  const leather=look.halter?.leather||C.leather,wide=.021,thick=.0045;
  const strap=(samples,closed=false)=>{
   const pts=samples.filter(Boolean),m=pts.length;
   if(m<2)return;
   const rows=[[],[],[],[]];
   for(let i=0;i<m;i++){
    const a=pts[closed?(i+m-1)%m:max(0,i-1)].raw,b=pts[closed?(i+1)%m:min(m-1,i+1)].raw;
    const T=unit(sub(b,a)),B=unit(cross(pts[i].n,T)),q=pts[i];
    rows[0].push({p:add(add(q.raw,B,-wide*.5),q.n,-.003),n:[-B[0],-B[1],-B[2]]});
    rows[1].push({p:add(add(q.raw,B,-wide*.5),q.n,thick),n:unit(add(q.n,B,-.6))});
    rows[2].push({p:add(add(q.raw,B,wide*.5),q.n,thick),n:unit(add(q.n,B,.6))});
    rows[3].push({p:add(add(q.raw,B,wide*.5),q.n,-.003),n:B});
   }
   for(let i=0;i<(closed?m:m-1);i++){
    const l=(i+1)%m;
    for(let c=0;c<3;c++)put([rows[c][i],rows[c][l],rows[c+1][l],rows[c+1][i]],leather);
   }
  };
  const nose=.405,ring=[];
  for(let j=0;j<20;j++)ring.push(onHead(nose,tau*j/20));
  strap(ring,true);
  for(const sx of sides){
   const run=[[nose,1.72],[.34,1.66],[.27,1.6],[.2,1.54],[.14,1.47],[.09,1.4],[.05,1.24],[.018,.92],[.008,.46],[.004,0]];
   strap(run.map(([a,psi])=>onHead(a,sx*psi)));
  }
  // Throatlatch: bridge smoothly across the underside of the jowl instead of
  // shooting onHead(.176, PI) into the deep intermandibular hollow.
  const tl=sx=>[[.09,1.4],[.115,1.72],[.14,2.05],[.16,2.4],[.172,2.75]].map(([a,psi])=>onHead(a,sx*psi)).filter(Boolean);
  const tL=tl(-1),tR=tl(1);
  if(tL.length&&tR.length){
   const a=tL[tL.length-1],b=tR[tR.length-1],mid={raw:mix(a.raw,b.raw,.5),n:[-H.hu[0],-H.hu[1],-H.hu[2]]};
   strap([...tL,mid,...tR.reverse()]);
  }
  // Brass: a square at each cheek and the ring the lead is tied to.
  const torus=(c,ax,R,r,n=10,m=5)=>{
   const u=unit(cross(ax,abs(ax[2])<.9?[0,0,1]:[1,0,0])),v=cross(ax,u),rows=[];
   for(let i=0;i<n;i++){
    const t=tau*i/n,d=add([u[0]*cos(t),u[1]*cos(t),u[2]*cos(t)],v,sin(t)),row=[];
    for(let j=0;j<m;j++){
     const a=tau*j/m,nn=add([d[0]*cos(a),d[1]*cos(a),d[2]*cos(a)],ax,sin(a));
     row.push({p:add(add(c,d,R),nn,r),n:nn});
    }
    rows.push(row);
   }
   for(let i=0;i<n;i++)for(let j=0;j<m;j++)put([rows[i][j],rows[i][(j+1)%m],rows[(i+1)%n][(j+1)%m],rows[(i+1)%n][j]],'brass');
  };
  for(const sx of sides){const q=onHead(nose,sx*1.72);if(q)torus(add(q.raw,q.n,.004),q.n,.0135,.0032,6,3)}
  const chin=onHead(nose,PI);
  if(chin){
   const c=add(chin.raw,[0,0,-.021]);
   torus(c,H.hl,.021,.0036,10,4);
   anchors.lead=local(add(c,[0,0,-.021]));
  }
 }
 // ---- ears
 const ears=[];
 for(const sx of sides){
  if(!detail)break;
  k.mark('ear'+ears.length);
  const E=ear(H,sx,pose.ears?.[sx<0?0:1],detail);
  for(const q of E.quads){
   const p=centre(q.v),t=coatTone(C,look,body,{},p,mean(q.v));
   const tipward=dot(sub(p,E.base),E.dir)/.168;
   const c=q.inner?blend(blend(t.c,C.skin,.5),C.pale,.22):blend(t.c,C.points,.2+.45*ease(.5,1,tipward));
   put(q.v,['hide',hex(c.map(x=>x*jitter(p)))]);
  }
  k.mark('ear'+ears.length+'e');
  ears.push({side:sx,pivot:local(E.base),tip:local(add(E.base,E.dir,.168))});
 }
 const rig=fine?{seed:look.seed||7,ears,eyes:eyeMarks,girth:local([0,.08,1.19]),dock:local(body.dock[0]),withers:local([0,.5,1.26]),
  poll:local(H.P),muzzle:local(H.at(.57,0,-.06)),brow:local(H.at(.2,0,.05)),still:!!pose.still,down:!!pose.down}:null;
 return {ops,rig,anchors,faces,calls:F.calls,body:look.report?body:null,parts:look.report?parts:null};
}

// Pose the head so that a point fixed in the skull meets a target given in
// horse metres. `at` is [a,d] in the skull: the lead ring hangs 42 mm
// under the chin groove, the lips are the default for a manger.
export function headTo(target,pitch,{yaw=0,at=[.585,-.085],hang=0}={}){
 const hd=[sin(yaw)*cos(pitch),cos(yaw)*cos(pitch),-sin(pitch)],hu=[sin(yaw)*sin(pitch),cos(yaw)*sin(pitch),cos(pitch)];
 return {poll:[target[0]-hd[0]*at[0]-hu[0]*at[1],target[1]-hd[1]*at[0]-hu[1]*at[1],target[2]+hang-hd[2]*at[0]-hu[2]*at[1]],pitch,yaw};
}
export const leadRing={at:[.405,-.1913],hang:.042};
