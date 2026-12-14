// Traditional softneck garlic braid (manouille) hung from a market rail.
// Builds a compact, gravity-balanced cascade of 7-8 multi-clove bulbs woven
// into a 3-strand dried stem plait with hemp twine lashings and rail loop.
import {colors as C,line} from './watermarks-kit.js';
import {garlicBulb,hash,palette,unit} from './market-braid-bulb.js';

const {sin,cos,PI,min,max}=Math;
const tau=PI*2;

// Tight horizontal hemp cord wrap around a vertical stem bundle.
function twineWrap(k,cx,cy,z0,turns,pitch,rLoop,rCord,mat,segs=6){
 const pts=[];
 const total=Math.round(turns*segs);
 for(let i=0;i<=total;i++){
  const f=i/total,a=i*tau/segs;
  pts.push([cx+rLoop*cos(a),cy+rLoop*sin(a),z0+f*turns*pitch]);
 }
 line(k,pts,rCord,mat,3);
}

// Thin curved papery dry-leaf wisp curling downward under gravity (both sides
// authored with a slight central crease so it reads cleanly from any view).
function fiberWisp(k,p0,p1,p2,w0,w1,mat){
 const t0=[p1[0]-p0[0],p1[1]-p0[1],p1[2]-p0[2]];
 const side=unit([-t0[1],t0[0],.08]);
 const s0=[side[0]*w0,side[1]*w0,side[2]*w0];
 const s1=[side[0]*w1,side[1]*w1,side[2]*w1];
 const a0=[p0[0]-s0[0],p0[1]-s0[1],p0[2]-s0[2]];
 const b0=[p0[0]+s0[0],p0[1]+s0[1],p0[2]+s0[2]];
 const a1=[p1[0]-s1[0],p1[1]-s1[1],p1[2]-s1[2]];
 const b1=[p1[0]+s1[0],p1[1]+s1[1],p1[2]+s1[2]];
 k.face([b0,a0,a1,b1],mat);
 k.face([b1,a1,p2],mat);
 k.face([a0,b0,b1,a1],mat);
 k.face([a1,b1,p2],mat);
}

export function planBulbs(x,y,z,n){
 // Recover the exact pine goods rail centerline (radius 0.031 at z = 2.325)
 // from hangingStock's per-slot depth offset v = railY + 0.035*sin(n*1.895).
 const railY=y-.035*sin(n*1.895);
 const railZ=2.325,railR=.031;

 // Hang plumb under gravity with gentle front/back stagger off the rail cheek.
 const hangY=railY+.42*(y-railY);

 // Compact hanging elevation: keeps clear headroom and clears Hanna's face
 // while displaying the full cascade and top twine binding inside the frame.
 const zNorm=(z-1.561)/.132;
 const baseZ=1.785+.078*zNorm;
 const braidLen=.352+.032*hash(n,3,1);
 const topTieZ=min(2.212,baseZ+braidLen);
 const crownTopZ=min(2.262,topTieZ+.042);

 // Subtle natural gravity sway of the central plait spine (t=0 base -> t=1 collar).
 const spine=t=>{
  const sz=baseZ+.014+t*(topTieZ-baseZ-.014);
  const sx=x+.0048*sin(t*PI+n*1.7)+.0025*sin(t*tau+n*2.3);
  const sy=hangY+(railY-hangY)*(t*t)*.36+.0035*cos(t*PI+n*1.9);
  return [sx,sy,sz];
 };

 // Plan 7-8 compact bulbs: bottom foundation trio + ascending shingled pairs.
 // Bulbs taper modestly in size upward and droop outward-downward under gravity.
 const count=n===2?8:7;
 const hand=n%2===0?1:-1;
 const bulbs=[];
 for(let i=0;i<count;i++){
  let t,ang,radOff,rx,rz,tilt;
  if(i===0){
   // Bottom anchor bulb hanging plumb-front at the foot of the tress.
   t=.012;
   ang=-PI*.5+.18*(hash(n,i,5)-.5);
   radOff=.016;
   rx=.0266+.0012*hash(n,i,7);
   rz=rx*(1.48+.07*hash(n,i,9));
   tilt=.32+.05*hash(n,i,11);
  }else if(i<3){
   // Flanking base pair completing the traditional 3-bulb foundation.
   const side=(i===1?-1:1)*hand;
   t=i===1?.148:.212;
   t+=.010*(hash(n,i,5)-.5);
   ang=(side<0?-PI*.82:-PI*.18)+.14*(hash(n,i,13)-.5);
   radOff=.0295;
   rx=.0258+.0012*hash(n,i,7);
   rz=rx*(1.46+.07*hash(n,i,9));
   tilt=.44+.06*hash(n,i,11);
  }else{
   // Alternating shingled climb up the 3-strand plait (strictly opposite previous bulb).
   const climb=(i-3)/(count-3);
   t=.325+climb*.545+.012*(hash(n,i,5)-.5);
   const side=(i%2===1?-1:1)*hand;
   // Alternate front-flank and slight rear-flank so the tress has full 3D body
   // from both the market lane (-Y) and side/vendor views.
   const rearBias=(i===4||i===6)?(side<0?-.22:.22):0;
   const baseAng=side<0?(-PI*.84-rearBias):(-PI*.16+rearBias);
   ang=baseAng+.16*(hash(n,i,13)-.5);
   radOff=.0290-.0048*climb;
   rx=(.0254-.0032*climb)+.0010*(hash(n,i,7)-.5);
   rz=rx*(1.45+.08*hash(n,i,9));
   tilt=.42+.08*sin(climb*PI)+.04*(hash(n,i,11)-.5);
  }
  const sp=spine(t);
  // Bulb center sits slightly outward from spine; neck sweeps upward into spine.
  const outX=cos(ang),outY=sin(ang);
  const cx=sp[0]+outX*radOff;
  const cy=sp[1]+outY*radOff;
  const cz=sp[2];
  // Axis points from basal root plate UP-AND-INWARD toward the plait (gravity droop).
  const axisDir=unit([-outX*sin(tilt),-outY*sin(tilt),cos(tilt)]);
  // Basal pole sits at center - 0.44 * rz * axisDir so bulb body centers around cz.
  const basePos=[cx-axisDir[0]*rz*.44,cy-axisDir[1]*rz*.44,cz-axisDir[2]*rz*.44];
  const spNeck=spine(min(.985,t+.165));
  const cloves=i<3?6:5;
  bulbs.push({center:[cx,cy,cz],basePos,axisDir,rx,rz,cloves,spNeck,idx:i});
 }
 return {railY,railZ,railR,hangY,baseZ,topTieZ,crownTopZ,spine,bulbs};
}

export function garlicBraid(k,l,x,y,z,n){
 const {railY,railZ,railR,hangY,topTieZ,crownTopZ,spine,bulbs}=planBulbs(x,y,z,n);

 const topP=spine(1);

 if(l===0){
  // Snug hemp suspension loop draped directly over the pine rail (z=2.325, r=0.031).
  const loopR=railR+.0035;
  const hitchZ=railZ-loopR-.010;
  const loopPts=[
   [topP[0],topP[1],topTieZ-.004],
   [x-.002,hangY-.005,hitchZ-.012],
   [x-.002,railY-loopR,railZ-.005],
   [x-.001,railY-loopR*.72,railZ+loopR*.72],
   [x,railY,railZ+loopR],
   [x+.001,railY+loopR*.72,railZ+loopR*.72],
   [x+.002,railY+loopR,railZ-.005],
   [x+.002,hangY+.005,hitchZ-.012],
   [topP[0],topP[1],topTieZ-.004]
  ];
  line(k,loopPts,.0038,C.hemp,3);

  // Central braided fibrous spine core (continuous silhouette from far distance).
  const corePts=[];
  for(let s=0;s<=6;s++)corePts.push(spine(s/6));
  line(k,corePts,.0105,palette.stems[n%palette.stems.length],5);

  // Sculpted multi-clove bulbs with authored smooth/creased normals and curved necks.
  for(const b of bulbs){
   garlicBulb(k,0,b.basePos,b.axisDir,b.rx,b.rz,b.cloves,n*31+7,b.idx,b.spNeck);
  }
 }else if(l===1){
  // True 3-strand figure-8 plait (Lissajous weave) climbing from base to cut crown.
  const steps=9;
  for(let s=0;s<3;s++){
   const pts=[];
   const phaseOff=s*tau/3+n*.85;
   for(let j=0;j<=steps;j++){
    const t=j/steps;
    const sp=spine(.04+t*.96);
    const swell=.68+.38*sin(t*PI);
    const cinch=t>.88?1-(t-.88)/.12*.42:1;
    const ph=t*4.5*tau+phaseOff;
    pts.push([
     sp[0]+.0128*swell*cinch*sin(ph),
     sp[1]+.0068*swell*cinch*sin(2*ph),
     sp[2]
    ]);
   }
   line(k,pts,.0048,palette.stems[(s+n)%3],3);
  }

  // Neat trimmed dry-stem crown splaying gently above the top twine collar.
  for(let s=0;s<4;s++){
   const a=s*tau/4+n*.65;
   const lean=.010+.007*hash(n,s,29);
   const h=crownTopZ-topTieZ-.008*hash(n,s,31);
   const p0=[topP[0]+.005*cos(a),topP[1]+.005*sin(a),topTieZ+.004];
   const p1=[topP[0]+lean*cos(a),topP[1]+lean*sin(a),topTieZ+h];
   k.rod(p0,p1,.0036,palette.stems[(s+n)%palette.stems.length],3,.0022);
  }

  // Hemp twine collar lashing at the top neck, rail hitch wrap, and base tie.
  twineWrap(k,topP[0],topP[1],topTieZ-.011,2.5,.0075,.0142,.0032,C.barkCord,6);
  twineWrap(k,x,hangY,railZ-railR-.018,1.5,.0065,.0078,.0026,C.cord,6);
  const lowSp=spine(.085);
  twineWrap(k,lowSp[0],lowSp[1],lowSp[2]-.006,1.5,.0065,.0135,.0026,C.hemp,6);

  // Earthy woody basal root plates on every bulb.
  for(const b of bulbs){
   garlicBulb(k,1,b.basePos,b.axisDir,b.rx,b.rz,b.cloves,n*31+7,b.idx,b.spNeck);
  }
 }else{
  // Close-range twine knot lump + two gravity-draped loose cord tails at collar.
  const knot=[topP[0]+.003,topP[1]-.0155,topTieZ-.002];
  k.ellipsoid(knot[0],knot[1],knot[2],.0052,.0048,.0058,C.barkCord,4,3);
  for(let side of [-1,1]){
   const len=side<0?.048:.064;
   const spread=side*(.011+.005*hash(n,side+2,37));
   const tail=[
    knot,
    [knot[0]+spread*.45,knot[1]-.006,knot[2]-len*.32],
    [knot[0]+spread*.88,knot[1]-.008,knot[2]-len*.68],
    [knot[0]+spread,knot[1]-.005,knot[2]-len]
   ];
   line(k,tail,.0021,side<0?C.cord:C.hemp,3);
  }

  // Delicate dried leaf-sheath fiber wisps curling from the plait and crown.
  for(let w=0;w<4;w++){
   const t=w<2?.98:.32+w*.18;
   const sp=spine(t);
   const a=-PI*.5+(w%2===0?-1:1)*(.45+.35*hash(n,w,43));
   const rOff=w<2?.012:.015;
   const p0=[sp[0]+rOff*cos(a),sp[1]+rOff*sin(a),sp[2]+(w<2?.018:0)];
   const p1=[p0[0]+.012*cos(a),p0[1]+.012*sin(a),p0[2]-.011];
   const p2=[p1[0]+.006*cos(a),p1[1]+.006*sin(a),p1[2]-.017];
   fiberWisp(k,p0,p1,p2,.0026,.0015,w%2?palette.huskLight:palette.stems[0]);
  }

  // Trimmed rootlet rosettes and papery clove-valley ribs on every bulb.
  for(const b of bulbs){
   garlicBulb(k,2,b.basePos,b.axisDir,b.rx,b.rz,b.cloves,n*31+7,b.idx,b.spNeck);
  }
 }
}
