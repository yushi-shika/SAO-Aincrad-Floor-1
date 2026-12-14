// Hollow turned spouts and dark recessed throats for the three open outlets
// (paddock liftPump, kiln wash pipe, tower verdigris fish). Every LOD keeps
// a genuine open bore with polygon-apothem clearance and authored curved normals.
const {PI,sin,cos,hypot,atan2,acos}=Math;
const TAU=PI*2;

const throatLip=['throat','#523a23'];
const throatWet=['throat','#242e29'];
const throatDeep=['throat','#0d1213'];
const throatCap=['throat','#090d0e'];

const brassAged=['brass','#b99357'];
const brassWarm=['gilt','#daaa57'];
const brassBright=['gilt','#f0c46c'];
const bronzeDark=['cast','#7d4e2e'];
const bronzeWarm=['cast','#ae723d'];
const patina=['verdigris','#3a776b'];
const patinaDark=['verdigris','#244e4b'];
const glazeBlue=['jewel','#24617a'];
const glazeCream=['limestone','#d4c2a5'];
const burntClay=['clay','#89432c'];

// Single source of truth for nozzle mouth geometry and recommended flow-courses.js
// handoff parameters (owned by parent).
export const openNozzleSpecs={
 liftPump:{
  lip:[-.43,0,1.376],axis:[0,0,-1],boreClear:.021,boreDepth:.074,
  recommendedFlow:{
   drops:[
    {start:[-.441,0,1.375],end:[-.472,-.008,.564],r:.0072,sweep:.766,options:{drip:true,limit:.178}},
    {start:[-.44,.002,1.375],end:[-.469,.005,.564],r:.0047,sweep:.792,options:{drip:true,echo:.149,limit:.129}}
   ]
  }
 },
 kiln:{
  center:[0,0,1.193],lipY:.546,backCapY:.722,boreClear:.095,boreDepth:.176,
  recommendedFlow:{start:[0,.554,1.158],end:[0,.134,.828],r:.056,sweep:.323,options:{limit:.443,bore:.14}}
 },
 verdigris:{
  center:[0,0,0],lipY:-.883,backCapY:-.58,boreClear:.122,boreDepth:.303,
  recommendedFlow:{start:[0,-.876,-.037],end:[0,-1.439,-1.115],r:.078,sweep:1.078,options:{limit:.64,bore:.22}}
 }
};

// Revolve a profile [[s, r, mat], ...] around axis with right-handed basis (u x v = axis).
// Advancing +s on the outside, turning inward at the lip, and retreating -s down the bore
// yields strictly outward/inward CCW winding on every span and on the recessed cap.
function revolve(k,origin,u,v,axis,profile,n,closeMat){
 const cs=[],sn=[],quadIx=[],coneStart=[],coneEnd=[];
 for(let i=0;i<n;i++){
  const a=TAU*i/n,j=(i+1)%n;
  cs.push(cos(a));sn.push(sin(a));
  quadIx.push(i,j,n+j,i,n+j,n+i);
  coneStart.push(i,n+j,n+i);
  coneEnd.push(i,j,n+i);
 }
 const rings=profile.map(([s,r])=>{
  const ring=[];
  const ox=origin[0]+axis[0]*s,oy=origin[1]+axis[1]*s,oz=origin[2]+axis[2]*s;
  for(let i=0;i<n;i++){
   const c=cs[i]*r,q=sn[i]*r;
   ring.push([ox+u[0]*c+v[0]*q,oy+u[1]*c+v[1]*q,oz+u[2]*c+v[2]*q]);
  }
  return ring;
 });
 for(let j=1;j<profile.length;j++){
  const [s0,r0]=profile[j-1],[s1,r1,mat]=profile[j];
  const ds=s1-s0,dr=r1-r0,len=hypot(ds,dr);
  if(len<1e-9)continue;
  const nr=ds/len,na=-dr/len;
  const N=[];
  for(let i=0;i<n;i++){
   const rx=u[0]*cs[i]+v[0]*sn[i],ry=u[1]*cs[i]+v[1]*sn[i],rz=u[2]*cs[i]+v[2]*sn[i];
   N.push([rx*nr+axis[0]*na,ry*nr+axis[1]*na,rz*nr+axis[2]*na]);
  }
  const idx=r0<1e-7?coneStart:r1<1e-7?coneEnd:quadIx;
  k.indexed([...rings[j-1],...rings[j]],mat,[...N,...N],idx);
 }
 if(closeMat){
  const [sLast]=profile[profile.length-1];
  const lastRing=rings[rings.length-1];
  const center=[origin[0]+axis[0]*sLast,origin[1]+axis[1]*sLast,origin[2]+axis[2]*sLast];
  const fanIx=[],fanN=[axis];
  for(let i=0;i<n;i++){
   const j=(i+1)%n;
   fanIx.push(0,1+i,1+j);
   fanN.push(axis);
  }
  k.indexed([center,...lastRing],closeMat,fanN,fanIx);
 }
}

// Open-ended swept pipe along framed stations {p, t, u, v, r, mat} with u x v = t.
function sweepOpenPipe(k,frames,n){
 const cs=[],sn=[],ix=[];
 for(let i=0;i<n;i++){
  const a=TAU*i/n,j=(i+1)%n;
  cs.push(cos(a));sn.push(sin(a));
  ix.push(i,j,n+j,i,n+j,n+i);
 }
 const rings=frames.map(f=>{
  const ring=[],R=[];
  for(let i=0;i<n;i++){
   const c=cs[i],q=sn[i];
   const rx=f.u[0]*c+f.v[0]*q,ry=f.u[1]*c+f.v[1]*q,rz=f.u[2]*c+f.v[2]*q;
   ring.push([f.p[0]+rx*f.r,f.p[1]+ry*f.r,f.p[2]+rz*f.r]);
   R.push([rx,ry,rz]);
  }
  return {ring,R};
 });
 for(let j=1;j<frames.length;j++){
  const f0=frames[j-1],f1=frames[j];
  const ds=hypot(f1.p[0]-f0.p[0],f1.p[1]-f0.p[1],f1.p[2]-f0.p[2]);
  const dr=f1.r-f0.r,len=hypot(ds,dr);
  if(len<1e-9)continue;
  const nr=ds/len,na=-dr/len;
  const n0=rings[j-1].R.map(([rx,ry,rz])=>[rx*nr+f0.t[0]*na,ry*nr+f0.t[1]*na,rz*nr+f0.t[2]*na]);
  const n1=rings[j].R.map(([rx,ry,rz])=>[rx*nr+f1.t[0]*na,ry*nr+f1.t[1]*na,rz*nr+f1.t[2]*na]);
  k.indexed([...rings[j-1].ring,...rings[j].ring],f1.mat,[...n0,...n1],ix);
 }
}

// Paddock hand lift-pump: flanged verdigris delivery arm, smooth gooseneck elbow,
// stepped brass union collar, and turned hollow cast-brass nozzle with 42 mm ID bore.
export function liftPumpSpout(p){
 if(!p.mark)return;
 const hi=p.detail===2,mid=p.detail===1;
 const n=hi?24:mid?14:8;
 const rBore=openNozzleSpecs.liftPump.boreClear/cos(PI/n);
 const [lx,ly,lz]=openNozzleSpecs.liftPump.lip;
 const zElbow=1.454,rBend=.078;
 const xc=lx+rBend,zc=zElbow;
 const vx=-xc,vz=1.598-zc,D=hypot(vx,vz);
 const phi0=acos(rBend/D)-atan2(vx,vz);
 const c0=cos(phi0),s0=sin(phi0);
 const t0=[-c0,0,-s0],u0=[-s0,0,c0],v0=[0,1,0];
 const ex=xc-rBend*s0,ez=zc+rBend*c0;
 const armLen=hypot(ex,1.598-ez);
 const atArm=d=>[d*t0[0],ly,1.598+d*t0[2]];

 // 1. Delivery spout arm & gooseneck elbow (open-ended so nothing blocks the bore).
 const stations=[];
 const pushArm=(d,r,mat)=>stations.push({p:atArm(d),t:t0,u:u0,v:v0,r,mat});
 pushArm(.01,.068,patinaDark);
 if(hi||mid){
  pushArm(.082,.068,patinaDark);
  pushArm(.088,.076,patina);
  pushArm(.108,.076,patina);
  pushArm(.114,.07,brassAged);
  pushArm(.126,.07,brassWarm);
  pushArm(.131,.063,patinaDark);
 }else{
  pushArm(.096,.07,patina);
  pushArm(.126,.063,patina);
 }
 pushArm(armLen*.62,.054,patina);
 pushArm(armLen,.048,patina);

 const bendSteps=hi?9:mid?5:3;
 for(let i=1;i<=bendSteps;i++){
  const f=i/bendSteps,phi=phi0+(PI*.5-phi0)*f;
  const cp=cos(phi),sp=sin(phi);
  stations.push({
   p:[xc-rBend*sp,ly,zc+rBend*cp],
   t:[-cp,0,-sp],u:[-sp,0,cp],v:v0,
   r:.048-.006*f,
   mat:i===bendSteps?patinaDark:patina
  });
 }
 sweepOpenPipe(p,stations,n);

 // 2. Turned cast-brass nozzle with union collar, drip bead, and 74 mm deep dark bore.
 // Axis = [0, 0, -1], origin = [lx, ly, lz]. s = 0 is the level exit lip at z = 1.376.
 const outer=hi?[
  [-.084,.041],[-.082,.048,bronzeDark],[-.065,.048,brassWarm],[-.061,.041,bronzeDark],
  [-.053,.036,brassAged],[-.044,.041,brassWarm],[-.038,.042,brassBright],[-.031,.036,brassAged],
  [-.024,.033,brassWarm],[-.007,.031,brassAged],[-.002,.029,brassBright],[0,.0265,brassWarm],
  [0,rBore+.0022,brassAged],[-.005,rBore,throatLip],[-.018,rBore,throatWet],
  [-.042,rBore,throatDeep],[-.074,rBore,throatCap]
 ]:mid?[
  [-.084,.041],[-.08,.047,brassWarm],[-.062,.047,brassAged],[-.054,.036,brassAged],
  [-.04,.041,brassBright],[-.031,.035,brassAged],[-.005,.031,brassWarm],[0,.0265,brassBright],
  [0,rBore+.002,brassAged],[-.006,rBore,throatLip],[-.022,rBore,throatWet],[-.074,rBore,throatCap]
 ]:[
  [-.082,.044],[-.062,.046,brassWarm],[-.006,.032,brassAged],[0,.027,brassWarm],
  [0,rBore+.0015,brassAged],[-.012,rBore,throatWet],[-.074,rBore,throatCap]
 ];
 revolve(p,[lx,ly,lz],[1,0,0],[0,-1,0],[0,0,-1],outer,n,throatCap);
}

// Kiln wash basin outlet: glazed earthenware collar, rolled brass mouthpiece,
// and 176 mm deep dark hollow throat clearing the upstream clay feed pipe at y = 0.732.
export function kilnSpout(basin){
 if(!basin.mark)return;
 const hi=basin.detail===2,mid=basin.detail===1;
 const n=hi?28:mid?16:10;
 const rBore=openNozzleSpecs.kiln.boreClear/cos(PI/n);
 // Axis = [0, -1, 0], so s = -y (advancing toward the basin lip at y = 0.546 -> s = -0.546).
 const profile=hi?[
  [-.755,.155],[-.755,.232,burntClay],[-.744,.232,glazeBlue],[-.644,.214,glazeBlue],
  [-.636,.22,brassAged],[-.612,.22,brassWarm],[-.606,.216,bronzeDark],
  [-.581,.223,glazeBlue],[-.555,.208,glazeBlue],[-.546,.13,glazeCream],
  [-.544,.121,brassWarm],[-.544,.11,brassBright],[-.547,.102,brassWarm],
  [-.554,rBore+.004,bronzeDark],[-.569,rBore,throatLip],[-.625,rBore,throatWet],
  [-.722,rBore-.004,throatDeep]
 ]:mid?[
  [-.755,.16],[-.755,.231,burntClay],[-.642,.214,glazeBlue],[-.612,.218,brassWarm],
  [-.555,.208,glazeBlue],[-.546,.128,glazeCream],[-.544,.112,brassBright],
  [-.554,rBore+.003,brassAged],[-.572,rBore,throatLip],[-.63,rBore,throatWet],
  [-.722,rBore-.003,throatDeep]
 ]:[
  [-.752,.17],[-.752,.23,burntClay],[-.556,.208,glazeBlue],[-.546,.126,glazeCream],
  [-.546,rBore+.004,brassWarm],[-.568,rBore,throatWet],[-.722,rBore-.002,throatDeep]
 ];
 revolve(basin,openNozzleSpecs.kiln.center,[1,0,0],[0,0,1],[0,-1,0],profile,n,throatCap);
}

// Tower rain-drain river fish casting: preserves the exact exterior hull for fins,
// eyes, barbels and scales while opening a 303 mm deep dark hollow gullet behind
// the folded cast-bronze and brass mouth rim.
export function verdigrisFishHull(k){
 if(!k.mark)return;
 const hi=k.detail===2,mid=k.detail===1;
 const n=hi?24:mid?14:10;
 const rBore=openNozzleSpecs.verdigris.boreClear/cos(PI/n);
 // Axis = [0, -1, 0], so s = -y: tail tip at y = +0.692 (s = -0.692) forward to
 // mouth lip at y = -0.883 (s = +0.883), then returning inside to y = -0.580 (s = +0.580).
 const profile=hi?[
  [-.692,0],[-.636,.144,brassWarm],[-.543,.137,bronzeWarm],[-.264,.233,patinaDark],
  [-.026,.286,patina],[.251,.307,patina],[.311,.302,brassWarm],[.416,.297,patinaDark],
  [.705,.209,patina],[.798,.184,patina],[.866,.201,brassWarm],[.877,.197,bronzeWarm],
  [.883,.172,brassWarm],[.883,.148,brassBright],[.876,.134,brassWarm],
  [.866,rBore+.005,bronzeDark],[.844,rBore,throatLip],[.76,rBore,throatWet],
  [.58,rBore-.006,throatDeep]
 ]:mid?[
  [-.692,0],[-.636,.144,brassWarm],[-.543,.137,bronzeWarm],[-.264,.233,patinaDark],
  [-.026,.286,patina],[.251,.307,patina],[.311,.302,brassWarm],[.416,.297,patinaDark],
  [.705,.209,patina],[.798,.184,patina],[.872,.201,bronzeWarm],[.883,.152,brassBright],
  [.868,rBore+.004,bronzeDark],[.842,rBore,throatLip],[.755,rBore,throatWet],
  [.58,rBore-.005,throatDeep]
 ]:[
  [-.692,0],[-.543,.137,bronzeWarm],[.251,.307,patina],[.705,.209,patina],
  [.872,.201,bronzeWarm],[.883,.152,brassWarm],[.865,rBore+.003,bronzeDark],
  [.76,rBore,throatWet],[.58,rBore-.004,throatDeep]
 ];
 revolve(k,openNozzleSpecs.verdigris.center,[1,0,0],[0,0,1],[0,-1,0],profile,n,throatCap);
}
