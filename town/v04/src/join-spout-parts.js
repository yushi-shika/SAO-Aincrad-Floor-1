// Guildhall-grade copper standpipe, wrought-iron mounting brackets, forged
// cantilever scroll stay, brass stopcock valve, turned cast-brass nozzle with
// deep dark hollow bore, and weathered limescale/verdigris deposits.
// All coordinates are in trough-local metres (+X east, +Y north, +Z up from
// trough water surface).
import {spoutSite} from './join-spout-survey.js';
import {
 pat,tau,turn,sweepTube,hexNut,wallPlate,pipeStrap,coachBolt,ironBarXZ,bead,
 orientedFace,markRange,unit,add,mul
} from './join-spout-kit.js';

const {PI,sin,cos,hypot}=Math;
const X_POST=spoutSite.post.x[1];       // -1.6739 (standpost east face)
const X_RISER=spoutSite.riserX;         // -1.639
const Y_ARM=spoutSite.armY;             // +0.0654 (coaxial with waterTop.y)
const Z_ARM=spoutSite.armZ;             // +0.582
const R_PIPE=spoutSite.pipeRadius;      //  0.026  (52 mm OD copper standpipe)
const X_SPOUT=spoutSite.waterTop.x;     // -1.1364 (coaxial with waterTop.x)
const Z_LIP=spoutSite.lipZ;             // +0.418
const R_BORE=spoutSite.boreRadius;      //  0.020  (40 mm ID hollow mouth)
const Z_BORE_TOP=spoutSite.boreCeilingZ;// +0.516

const R_BEND1=0.090;                    // upper 90-deg elbow bend radius
const R_BEND2=0.080;                    // downward 90-deg spout elbow bend radius
const Z_ELBOW1=Z_ARM-R_BEND1;           // +0.492
const X_ELBOW1=X_RISER+R_BEND1;         // -1.549
const X_ELBOW2=X_SPOUT-R_BEND2;         // -1.2164
const Z_ELBOW2=Z_ARM-R_BEND2;           // +0.502

const Z_CLAMP_LO=-0.240;                // lower timber-post clamp (below capping)
const Z_CLAMP_HI=+0.360;                // upper timber-post clamp + stay heel
const X_VALVE=-1.465;                   // stopcock shutoff valve on horizontal arm
const X_CRADLE=-1.355;                  // cantilevered iron stay cradle on arm

// Continuous smooth copper standpipe from below grade through both 90-deg
// elbows to the spout drop (open at the lower spout end so it never crosses
// the hollow bore).
function buildPipe(k){
 const frames=[];
 // 1. Vertical riser from below ground (-0.755) up to upper elbow start (+0.492)
 const riserStops=[
  [-0.755,pat.pipeDark],
  [-0.600,pat.pipeDark],
  [-0.240,pat.pipe],
  [+0.060,pat.pipe],
  [+0.360,pat.pipe],
  [Z_ELBOW1,pat.pipeWarm]
 ];
 for(const [z,mat] of riserStops){
  frames.push({p:[X_RISER,Y_ARM,z],t:[0,0,1],u:[-1,0,0],v:[0,1,0],r:R_PIPE,mat});
 }
 // 2. Swept 90-deg upper elbow (12 steps)
 const n1=12;
 for(let i=1;i<=n1;i++){
  const phi=(PI*.5)*i/n1,c=cos(phi),s=sin(phi);
  const mat=i<4||i>9?pat.pipeWarm:pat.pipe;
  frames.push({
   p:[X_ELBOW1-R_BEND1*c,Y_ARM,Z_ELBOW1+R_BEND1*s],
   t:[s,0,c],u:[-c,0,s],v:[0,1,0],r:R_PIPE,mat
  });
 }
 // 3. Horizontal supply arm (-1.549 -> -1.2164)
 for(const [x,mat] of [[X_VALVE-.04,pat.pipe],[X_VALVE+.04,pat.pipeWarm],[X_CRADLE,pat.pipe],[X_ELBOW2,pat.pipeWarm]]){
  frames.push({p:[x,Y_ARM,Z_ARM],t:[1,0,0],u:[0,0,1],v:[0,1,0],r:R_PIPE,mat});
 }
 // 4. Swept 90-deg downward spout elbow (12 steps)
 const n2=12;
 for(let i=1;i<=n2;i++){
  const phi=(PI*.5)*i/n2,c=cos(phi),s=sin(phi);
  const mat=i>8?pat.pipeDark:pat.pipe;
  frames.push({
   p:[X_ELBOW2+R_BEND2*s,Y_ARM,Z_ELBOW2+R_BEND2*c],
   t:[c,0,-s],u:[s,0,c],v:[0,1,0],r:R_PIPE,mat
  });
 }
 // Short vertical drop into nozzle union collar (open bottom, never blocks bore)
 frames.push({p:[X_SPOUT,Y_ARM,0.494],t:[0,0,-1],u:[1,0,0],v:[0,1,0],r:R_PIPE,mat:pat.pipeDark});
 sweepTube(k,frames,24,{capStart:true,capEnd:false,matStart:pat.pipeDark});

 // Cast-iron/bronze stepped ground entry boot seated flush at earth grade (-0.699).
 // Stays below standpost foot (-0.621) where R > 0.034 so it clears both post and stone plinth.
 turn(k,[X_RISER,Y_ARM,-0.745],[0,0,1],[1,0,0],[0,1,0],[
  [0.000,0.043],
  [0.045,0.043,pat.ironDark],
  [0.062,0.039,pat.iron],
  [0.078,0.034,pat.iron],
  [0.098,0.032,pat.bronzeDark],
  [0.118,0.030,pat.bronzeDark],
  [0.132,R_PIPE+.0005,pat.bronzeDark]
 ],20);
}

// Turned cast-brass nozzle body and deep dark hollow bore (coaxial with the
// existing falling water thread at X_SPOUT, Y_ARM).
function buildNozzleAndBore(k){
 const zTop=0.512;
 // 1. Exterior lathe profile progressing downward (-Z) from z=0.512 to lip z=0.418
 const outer=[
  [0.000,R_PIPE+.0005],
  [0.004,0.0315,pat.bronze],
  [0.008,0.0322,pat.brassAged],
  [0.028,0.0322,pat.brassAged],
  [0.032,0.0365,pat.brass],
  [0.036,0.0365,pat.brassBright],
  [0.041,0.0316,pat.bronze],
  [0.049,0.0298,pat.bronzeDark],
  [0.056,0.0332,pat.bronze],
  [0.061,0.0396,pat.brass],
  [0.065,0.0405,pat.brassBright],
  [0.070,0.0378,pat.brass],
  [0.074,0.0325,pat.bronzeDark],
  [0.078,0.0308,pat.bronzeDark],
  [0.082,0.0332,pat.brassAged],
  [0.088,0.0326,pat.brass],
  [0.092,0.0302,pat.brassBright],
  [0.094,0.0272,pat.brassAged],
  [0.094,0.0225,pat.bronzeLip]
 ];
 turn(k,[X_SPOUT,Y_ARM,zTop],[0,0,-1],[1,0,0],[0,-1,0],outer,28);

 // 2. Inner hollow bore progressing upward (+Z) from lip z=0.418 to deep cap z=0.516.
 // First 4 mm is dark wet bronze bevel; upper 94 mm is mode 31 dark throat with low AO
 // so metallic Fresnel can never brighten the opening.
 const innerLip=[
  [0.000,0.0225],
  [0.004,R_BORE+.0001,pat.bronzeLip]
 ];
 markRange(k,'sky',0.30,()=>{
  turn(k,[X_SPOUT,Y_ARM,Z_LIP],[0,0,1],[1,0,0],[0,1,0],innerLip,28,{inward:true});
 });
 markRange(k,'bore',0.13,()=>{
  turn(k,[X_SPOUT,Y_ARM,Z_LIP],[0,0,1],[1,0,0],[0,1,0],[
   [0.004,R_BORE+.0001],
   [0.018,R_BORE,pat.throatWet]
  ],28,{inward:true});
 });
 markRange(k,'bore',0.04,()=>{
  turn(k,[X_SPOUT,Y_ARM,Z_LIP],[0,0,1],[1,0,0],[0,1,0],[
   [0.018,R_BORE],
   [0.048,R_BORE,pat.throatDeep],
   [Z_BORE_TOP-Z_LIP,R_BORE,pat.throatDeep],
   [Z_BORE_TOP-Z_LIP,0.000,pat.throatCap]
  ],28,{inward:true});
 });
}

// Primary forged wrought-iron wall brackets, pipe straps, and cantilevered
// arched knee-brace stay (band 0: structural support visible at all distances).
function buildSupports(k){
 // Two timber-post backplates bolted flush to standpost east face (X_POST)
 wallPlate(k,X_POST,0.0065,Y_ARM,Z_CLAMP_LO,0.112,0.096,0.003,pat.iron,pat.ironEdge);
 wallPlate(k,X_POST,0.0065,Y_ARM,Z_CLAMP_HI,0.116,0.118,0.003,pat.iron,pat.ironEdge);

 // Forged standoff saddle blocks bridging backplate to vertical riser & C-straps
 for(const zc of [Z_CLAMP_LO,Z_CLAMP_HI]){
  k.box(X_POST+0.014,Y_ARM,zc-0.011,0.017,0.032,0.022,pat.ironDark);
  pipeStrap(k,X_RISER,Y_ARM,zc,R_PIPE-.0005,R_PIPE+.0048,0.024,pat.iron,20);
 }

 // Heavy forged east boss on the upper C-strap (anchor heel for the cantilever stay)
 k.box(X_RISER+R_PIPE+0.006,Y_ARM,Z_CLAMP_HI-0.013,0.016,0.026,0.026,pat.ironDark);

 // Forged arched cantilever knee-brace from upper C-strap east boss to horizontal arm cradle
 const archPts=[];
 const steps=14;
 const x0=X_RISER+R_PIPE+0.008,z0=Z_CLAMP_HI;
 const x1=X_CRADLE,z1=Z_ARM-R_PIPE-0.005;
 for(let i=0;i<=steps;i++){
  const u=i/steps;
  // Concave forged arch: rises gently out from the standpipe, curves up cleanly under the arm
  const x=x0+(x1-x0)*u;
  const z=z0+(z1-z0)*(u*u*0.58+u*0.42)-0.022*sin(PI*u);
  archPts.push([x,z]);
 }
 ironBarXZ(k,archPts,Y_ARM,0.016,0.013,pat.iron);

 // Decorative forged C-scroll volute nestled inside the arch under the arm
 const scrollPts=[];
 const sx0=x0+(x1-x0)*0.30,sz0=z0+(z1-z0)*0.22+0.012;
 const sx1=x0+(x1-x0)*0.64,sz1=Z_ARM-R_PIPE-0.006;
 for(let i=0;i<=10;i++){
  const u=i/10;
  const x=sx0+(sx1-sx0)*u+0.014*sin(PI*u);
  const z=sz0+(sz1-sz0)*u-0.018*sin(PI*u);
  scrollPts.push([x,z]);
 }
 ironBarXZ(k,scrollPts,Y_ARM,0.011,0.009,pat.ironEdge);

 // Forged horizontal arm cradle saddle & wrap-around U-strap at X_CRADLE
 turn(k,[X_CRADLE,Y_ARM,Z_ARM],[1,0,0],[0,1,0],[0,0,1],[
  [-0.013,R_PIPE-.0005],
  [-0.013,R_PIPE+.0040,pat.iron],
  [-0.011,R_PIPE+.0052,pat.ironEdge],
  [+0.011,R_PIPE+.0052,pat.ironEdge],
  [+0.013,R_PIPE+.0040,pat.iron],
  [+0.013,R_PIPE-.0005,pat.iron]
 ],20);
 // Cradle underside gusset lug joining arch end to collar
 k.box(X_CRADLE,Y_ARM,Z_ARM-R_PIPE-0.016,0.028,0.024,0.015,pat.ironDark);
}

// Band 1 (mid-range foundry work, visible 0..36 m):
// Elbow socket hubs, mid-riser brazed coupling, hex brass union nut,
// cast-bronze stopcock shutoff valve + T-handle, elbow dorsal rib, clamp lugs.
function buildFittings(k){
 const collar=(origin,axis,u,v,len=0.026)=>{
  const hl=len/2;
  turn(k,origin,axis,u,v,[
   [-hl,R_PIPE+.0004],
   [-hl,R_PIPE+.0032,pat.bronzeDark],
   [-hl+.003,R_PIPE+.0056,pat.bronze],
   [-hl+.007,R_PIPE+.0062,pat.brassAged],
   [+hl-.007,R_PIPE+.0062,pat.brassAged],
   [+hl-.003,R_PIPE+.0056,pat.bronze],
   [+hl,R_PIPE+.0032,pat.bronzeDark],
   [+hl,R_PIPE+.0004,pat.bronzeDark]
  ],20);
 };
 // Cast-bronze socket hubs at all 4 elbow junctions + mid-riser brazed sleeve
 collar([X_RISER,Y_ARM,Z_ELBOW1],[0,0,1],[1,0,0],[0,1,0],0.026);
 collar([X_ELBOW1,Y_ARM,Z_ARM],[1,0,0],[0,1,0],[0,0,1],0.026);
 collar([X_ELBOW2,Y_ARM,Z_ARM],[1,0,0],[0,1,0],[0,0,1],0.026);
 collar([X_RISER,Y_ARM,0.060],[0,0,1],[1,0,0],[0,1,0],0.034);

 // Forged hexagonal brass union nut & copper compression washer above nozzle
 hexNut(k,[X_SPOUT,Y_ARM,0.494],[0,0,1],[1,0,0],[0,1,0],0.0365,0.022,0.0028,pat.brass,pat.brassBright,PI/6);
 turn(k,[X_SPOUT,Y_ARM,0.5065],[0,0,1],[1,0,0],[0,1,0],[
  [-0.0018,0.031],
  [-0.0018,0.0355,pat.copperWarm],
  [+0.0018,0.0355,pat.copperWarm],
  [+0.0018,0.027,pat.copperWarm]
 ],20);

 // Cast-bronze dorsal strengthening rib along outer spine of downward elbow
 const ribPts=[];
 for(let i=0;i<=8;i++){
  const phi=(PI*.5)*i/8,r=R_BEND2+R_PIPE+0.003;
  ribPts.push([X_ELBOW2+r*sin(phi),Z_ELBOW2+r*cos(phi)]);
 }
 ironBarXZ(k,ribPts,Y_ARM,0.009,0.009,pat.bronze);

 // Cast-bronze stopcock / plug shutoff valve on horizontal arm at X_VALVE
 // Tapered barrel + twin hex union flanges
 turn(k,[X_VALVE,Y_ARM,Z_ARM],[1,0,0],[0,1,0],[0,0,1],[
  [-0.044,R_PIPE+.0006],
  [-0.042,0.0325,pat.bronzeDark],
  [-0.030,0.0335,pat.bronze],
  [-0.022,0.0355,pat.bronze],
  [ 0.000,0.0372,pat.brassAged],
  [+0.022,0.0355,pat.bronze],
  [+0.030,0.0335,pat.bronze],
  [+0.042,0.0325,pat.bronzeDark],
  [+0.044,R_PIPE+.0006,pat.bronzeDark]
 ],20);
 hexNut(k,[X_VALVE-0.036,Y_ARM,Z_ARM],[1,0,0],[0,1,0],[0,0,1],0.034,0.012,0.0016,pat.brassAged,pat.brass,0);
 hexNut(k,[X_VALVE+0.036,Y_ARM,Z_ARM],[1,0,0],[0,1,0],[0,0,1],0.034,0.012,0.0016,pat.brassAged,pat.brass,0);
 // Vertical valve bonnet, packing gland nut, and stem
 turn(k,[X_VALVE,Y_ARM,Z_ARM+0.026],[0,0,1],[1,0,0],[0,1,0],[
  [0.000,0.019],
  [0.014,0.018,pat.bronze],
  [0.020,0.015,pat.bronzeDark],
  [0.028,0.014,pat.brassAged],
  [0.036,0.0085,pat.brass],
  [0.049,0.0085,pat.brassBright],
  [0.052,0.0115,pat.brassBright],
  [0.056,0.000,pat.brass]
 ],16);
 hexNut(k,[X_VALVE,Y_ARM,Z_ARM+0.050],[0,0,1],[1,0,0],[0,1,0],0.015,0.009,0.0014,pat.brass,pat.brassBright,PI/6);
 // Turned brass T-bar cross-handle aligned along +X (OPEN flow position!)
 turn(k,[X_VALVE,Y_ARM,Z_ARM+0.074],[1,0,0],[0,1,0],[0,0,1],[
  [-0.044,0.000],
  [-0.042,0.0075,pat.brassBright],
  [-0.035,0.0085,pat.brass],
  [-0.026,0.0052,pat.brassAged],
  [-0.011,0.0068,pat.brass],
  [ 0.000,0.0105,pat.brassBright],
  [+0.011,0.0068,pat.brass],
  [+0.026,0.0052,pat.brassAged],
  [+0.035,0.0085,pat.brass],
  [+0.042,0.0075,pat.brassBright],
  [+0.044,0.000,pat.brassBright]
 ],14);
 // Lower drain-plug boss on underside of stopcock barrel
 turn(k,[X_VALVE,Y_ARM,Z_ARM-0.032],[0,0,-1],[1,0,0],[0,-1,0],[
  [0.000,0.014],
  [0.008,0.012,pat.bronzeDark],
  [0.012,0.008,pat.brassAged],
  [0.014,0.000,pat.brassAged]
 ],12);

 // Forged clamp pinch lugs (ears) on lower wall clamp and upper arm saddle
 for(const [cx,cy,cz,dx,dy,dz] of [
  [X_RISER+R_PIPE+0.009,Y_ARM-0.007,Z_CLAMP_LO,0.014,0.005,0.022],
  [X_RISER+R_PIPE+0.009,Y_ARM+0.007,Z_CLAMP_LO,0.014,0.005,0.022],
  [X_CRADLE,Y_ARM-0.007,Z_ARM+R_PIPE+0.009,0.020,0.005,0.014],
  [X_CRADLE,Y_ARM+0.007,Z_ARM+R_PIPE+0.009,0.020,0.005,0.014]
 ]){
  k.box(cx,cy,cz-dz/2,dx,dy,dz,pat.iron);
 }
}

// Band 2 (close-range hardware & weathered limescale/verdigris deposits,
// visible 0..12 m): coach bolts, washers, pinch bolts, mineral scale crust,
// galvanic verdigris patina bands, and condensation drip deposits.
function buildCloseDetails(k){
 // 1. Eight forged wrought-iron coach bolts + washers fastening the two wall
 // backplates to the wooden standpost east face.
 const boltX=X_POST+0.0063;
 for(const [zc,dy,dz] of [
  [Z_CLAMP_LO,0.037,0.031],
  [Z_CLAMP_HI,0.039,0.041]
 ]){
  for(const sy of [-1,1])for(const sz of [-1,1]){
   coachBolt(k,boltX,Y_ARM+sy*dy,zc+sz*dz,0.0095,0.0062,0.008,pat.ironDark,pat.ironEdge);
  }
 }
 // Two pinch bolts + nuts across the clamp lugs (lower riser strap + arm cradle)
 for(const [bx,by,bz] of [
  [X_RISER+R_PIPE+0.010,Y_ARM,Z_CLAMP_LO],
  [X_CRADLE,Y_ARM,Z_ARM+R_PIPE+0.009]
 ]){
  turn(k,[bx,by-0.014,bz],[0,1,0],[1,0,0],[0,0,1],[
   [0.000,0.000],[0.001,0.0045,pat.brassAged],[0.005,0.0045,pat.brass],
   [0.005,0.0028,pat.ironDark],[0.023,0.0028,pat.ironDark],
   [0.023,0.0048,pat.brass],[0.028,0.0048,pat.brassAged],[0.029,0.000,pat.brassAged]
  ],10);
 }
 // Two forged rivet pins anchoring the arch heel & scroll volute
 bead(k,[X_RISER+R_PIPE+0.013,Y_ARM-0.013,Z_CLAMP_HI],0.004,0.0035,0.004,pat.ironEdge,8,5);
 bead(k,[X_RISER+R_PIPE+0.013,Y_ARM+0.013,Z_CLAMP_HI],0.004,0.0035,0.004,pat.ironEdge,8,5);

 // 2. Weathered calcified limescale crust around the wet nozzle drip lip (水垢).
 // Organic multi-harmonic wobble, thicker on the cooler north (+Y) side and drip rim.
 const lipWobble=(a,t)=>{
  const belt=sin(PI*Math.min(1,Math.max(0,(t-0.001)/0.017)));
  const north=0.55+0.45*sin(a);
  const lump=0.55+0.25*sin(a*3+0.7)+0.18*cos(a*5-1.1)+0.12*sin(a*8+2.1);
  return belt*(0.0008+0.0016*north*lump);
 };
 turn(k,[X_SPOUT,Y_ARM,Z_LIP+0.0005],[0,0,1],[1,0,0],[0,1,0],[
  [0.000,0.0308],
  [0.002,0.0324,pat.scaleLight],
  [0.007,0.0338,pat.scaleLight],
  [0.012,0.0339,pat.scaleMid],
  [0.016,0.0322,pat.scaleDamp],
  [0.019,0.0306,pat.scaleDamp]
 ],28,{wobble:lipWobble});

 // Calcareous mineral & bright verdigris weep rings at the union nut threads
 const seamWobble=(a,t)=>0.0009*(0.5+0.35*sin(a*4+1.3)+0.25*cos(a*7-0.5));
 turn(k,[X_SPOUT,Y_ARM,0.4805],[0,0,1],[1,0,0],[0,1,0],[
  [0.000,0.0352],
  [0.0018,0.0372,pat.scaleLight],
  [0.0036,0.0370,pat.verdiCrust],
  [0.0052,0.0348,pat.verdiCrust]
 ],24,{wobble:seamWobble});
 turn(k,[X_SPOUT,Y_ARM,0.5048],[0,0,1],[1,0,0],[0,1,0],[
  [0.000,0.0335],
  [0.0018,0.0366,pat.verdiCrust],
  [0.0040,0.0362,pat.scaleMid],
  [0.0056,0.0315,pat.scaleMid]
 ],24,{wobble:seamWobble});

 // Stopcock gland-nut weep crust (mineral lime + verdigris around packing nut)
 turn(k,[X_VALVE,Y_ARM,Z_ARM+0.0435],[0,0,1],[1,0,0],[0,1,0],[
  [0.000,0.0148],
  [0.0018,0.0172,pat.scaleLight],
  [0.0036,0.0168,pat.verdiCrust],
  [0.0052,0.0144,pat.verdiCrust]
 ],16,{wobble:(a)=>0.0006*(0.5+0.5*sin(a*5+0.4))});

 // Galvanic verdigris patina bands creeping out above/below the wrought-iron wall straps
 for(const zc of [Z_CLAMP_LO,Z_CLAMP_HI]){
  for(const sz of [-1,1]){
   const zBase=zc+sz*0.012;
   const dir=sz;
   turn(k,[X_RISER,Y_ARM,zBase],[0,0,dir],[1,0,0],[0,dir,0],[
    [0.000,R_PIPE+.0003],
    [0.003,R_PIPE+.0018,pat.verdiCrust],
    [0.011,R_PIPE+.0015,pat.pipeBright],
    [0.019,R_PIPE+.0003,pat.pipeBright]
   ],20,{wobble:(a,t)=>0.0007*sin(PI*Math.min(1,t/0.019))*(0.5+0.5*cos(a*4+zc*9))});
  }
 }

 // Underside condensation drip-scale beads along horizontal arm & outer spout drip rim
 for(const [dx,dy,dz,rx,ry,rz,m] of [
  [-1.510,Y_ARM,Z_ARM-R_PIPE-0.0004,0.008,0.006,0.0032,pat.scaleMid],
  [-1.415,Y_ARM,Z_ARM-R_PIPE-0.0004,0.009,0.0065,0.0034,pat.scaleLight],
  [-1.275,Y_ARM,Z_ARM-R_PIPE-0.0004,0.0085,0.006,0.0032,pat.verdiCrust],
  [X_SPOUT+0.029*cos(0.6),Y_ARM+0.029*sin(0.6),Z_LIP+0.0025,0.0034,0.0038,0.0032,pat.scaleLight],
  [X_SPOUT+0.029*cos(2.3),Y_ARM+0.029*sin(2.3),Z_LIP+0.0025,0.0038,0.0034,0.0028,pat.scaleMid],
  [X_SPOUT+0.029*cos(4.5),Y_ARM+0.029*sin(4.5),Z_LIP+0.0025,0.0032,0.0036,0.0030,pat.scaleLight]
 ]){
  bead(k,[dx,dy,dz],rx,ry,rz,m,10,8);
 }
}

export function assembleSpout(k,band){
 if(band===0){
  buildPipe(k);
  buildNozzleAndBore(k);
  buildSupports(k);
 }else if(band===1){
  buildFittings(k);
 }else if(band===2){
  buildCloseDetails(k);
 }
}
