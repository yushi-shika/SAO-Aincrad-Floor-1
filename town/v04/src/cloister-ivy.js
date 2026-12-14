// Aged cloister ivy (Hedera helix) for west-road stonework, columns,
// balconies and timber frames. Replaces flat paper rectangles and polyhedral
// crystal blobs with grounded woody climbers, clinging aerial rootlets,
// multi-lobed cupped leaves with localized translucency, and berry umbels.
import {
 roll,pick,add,sub,mul,dot,cross,len,unit,lerp3,
 BARK_OLD,BARK_MID,SHOOT_GREEN,
 woodyLoft,rootletTuft,mossTuft,ivyLeaf,berryUmbel
} from './cloister-ivy-botany.js';

const {PI,sin,cos,abs,min,max,ceil,floor,hypot}=Math;
const TAU=2*PI;

// Derive a site- and placement-unique deterministic hash without touching k.rng()
function makeSeed(k,x,y,z,h,seed){
 const w=k.point?k.point(x,y,z):[x,y,z];
 return seed*17.31+w[0]*3.713+w[1]*5.197+w[2]*2.911+h*11.43;
}

// Classify architectural support from exact quarter-west.js call signatures
// (or explicit opts.mode for direct callers / standalone 3-LOD verification).
function resolveMode(x,y,z,h,opts){
 if(opts?.mode)return opts.mode;
 if(abs(x+.055)<.015&&abs(y+.154)<.015&&abs(z-3.379)<.03&&abs(h-1.79)<.03)return 'column';
 if(abs(abs(x)-2.621)<.025&&abs(y+.258)<.015&&abs(h-2.71)<.03)return 'chapel';
 if(abs(h-1.793)<.015)return 'balcony';
 if(abs(h-1.406)<.015)return 'post';
 if(abs(x+.762)<.015&&abs(h-2.148)<.03)return 'glass';
 return 'house';
}

// Exact surface radius profile of the spring() octagonal/10-sided stone column
// in its local column frame (center = (0, 0), shaft tapers 0.163 -> 0.133).
function columnSurfaceR(z,bottom){
 if(z<=bottom+.631){
  const t=max(0,min(1,(z-bottom)/.65));
  return (.312+(.264-.312)*t)*.955;
 }
 if(z<=bottom+.777){
  const t=max(0,min(1,(z-bottom-.631)/.146));
  return (.269+(.206-.269)*t)*.955;
 }
 if(z<=3.019){
  const t=max(0,min(1,(z-bottom)/(3.644-bottom)));
  return (.163+(.133-.163)*t)*.97;
 }
 if(z<=3.180){
  const t=max(0,min(1,(z-3.019)/.164));
  return (.215+(.264-.215)*t)*.96;
 }
 const t=max(0,min(1,(z-3.180)/.281));
 return (.268+(.330-.268)*t)*.96;
}

// Smoothly bridge the woody trunk over the plinth/collar step and capital flare
// so the stem rests snugly on masonry without sharp kinks or clipping.
function smoothColumnR(z,bottom,stemR){
 const rExact=columnSurfaceR(z,bottom);
 // Smooth ramp across the collar-to-shaft transition (z in bottom+0.68..bottom+1.05)
 let r=rExact;
 const collarTop=bottom+.777;
 if(z>collarTop&&z<collarTop+.28){
  const t=(z-collarTop)/.28;
  const s=t*t*(3-2*t);
  const rCollar=.206*.955;
  r=rCollar*(1-s)+rExact*s;
 }
 // Smooth bridge at capital necking onset (z in 2.90..3.06)
 if(z>2.90&&z<3.06){
  const t=(z-2.90)/.16;
  const s=t*t*(3-2*t);
  const rNeck=.215*.96;
  r=max(rExact,rExact*(1-s)+rNeck*s);
 }
 return r+stemR*.76;
}

// Build a natural cascading trailing shoot forking from an existing woody node.
function buildTrailShoot(k,startPt,outDir,length,dropAxis,seed,cfg){
 const lod=k.detail;
 const segs=lod===2?max(5,ceil(length/.18)):lod===1?max(3,ceil(length/.36)):2;
 const out=unit(outDir,[0,-1,0]);
 const side=unit(cross([0,0,1],out),[1,0,0]);
 const drift=(roll(seed+1.3)-.5)*(cfg.drift??.26);
 const archOut=(cfg.archOut??.075)+roll(seed+2.7)*(cfg.archVar??.085);
 const waveAmp=.022+.024*roll(seed+3.9);
 const waveFreq=4.2+roll(seed+4.5)*3.4;
 const pts=[],rads=[],outs=[];

 for(let i=0;i<=segs;i++){
  const t=i/segs;
  const sway=sin(t*waveFreq+seed)*waveAmp*sin(t*PI);
  // Natural gravity arch: bows gently outward near top, hangs plumb below
  const bow=sin(powSafe(t,.68)*PI)*archOut;
  let p=add(startPt,add(mul(dropAxis,length*t),add(mul(out,bow),mul(side,drift*t+sway))));
  if(cfg.clampPt)p=cfg.clampPt(p,t);
  pts.push(p);
  const rBase=cfg.startR*(1-.68*t);
  const nodeBump=(i>0&&i<segs&&i%2===0)?1.18:1;
  rads.push(max(.002,rBase*nodeBump));
  outs.push(cfg.outAt?cfg.outAt(p):out);
 }

 // Stem geometry (woody upper half transitioning to green supple tip)
 if(lod>=1){
  const sides=lod===2?5:3;
  woodyLoft(k,pts,rads,sides,t=>t<.55?pick(BARK_MID,seed+t*7):SHOOT_GREEN[0],seed,lod===2?.35:0);
 }else{
  // Coarse stem rib at LOD0
  const a=pts[0],b=pts[pts.length-1],w=mul(side,.011);
  k.face([sub(a,w),add(a,w),add(b,mul(w,.4)),sub(b,mul(w,.4))],BARK_MID[0]);
 }

 // Populate nodes with petioles + sculpted leaves + localized translucency
 const leafSteps=lod===2?segs:lod===1?max(3,ceil(segs*.75)):4;
 for(let i=1;i<=leafSteps;i++){
  const u=i/leafSteps;
  const idx=min(pts.length-1,max(1,Math.round(u*(pts.length-1))));
  const node=pts[idx];
  const nOut=outs[idx];
  const ns=seed+i*19.73;
  const isTip=u>.72;
  const baseSize=(lod===2?.074:lod===1?.094:.125)*(1.08-.46*u)*(.82+.36*roll(ns+1.1));
  const droop=unit([nOut[0]*.28,nOut[1]*.28,-1],[0,0,-1]);

  // Alternating phyllotaxis around the hanging stem, biased outward
  const nSide=unit(cross([0,0,1],nOut),[1,0,0]);
  const sgn=i%2?1:-1;
  const dirA=unit(add(mul(nOut,.78),mul(nSide,sgn*(.55+.35*roll(ns+2.2)))),nOut);
  const transA=isTip?2:(roll(ns+3.4)>.36?1:0);
  const typeA=isTip?'three':(roll(ns+4.1)>.42?'five':'three');
  ivyLeaf(k,node,dirA,droop,baseSize,ns,{type:typeA,translucent:transA});

  // Opposite/companion leaf on upper & mid nodes for layered depth without clutter
  if(lod===2&&!isTip&&roll(ns+5.7)>.44){
   const dirB=unit(add(mul(nOut,.66),mul(nSide,-sgn*(.68+.28*roll(ns+6.3)))),nOut);
   const transB=roll(ns+7.8)>.48?1:0;
   ivyLeaf(k,lerp3(pts[idx-1],node,.55),dirB,droop,baseSize*(.74+.24*roll(ns+8.1)),ns+71.3,{
    type:roll(ns+9.2)>.55?'five':'three',translucent:transB
   });
  }
 }

 // Optional fruiting berry umbel on a mature upper-mid node, flanked by ovate fertile leaves
 if(cfg.berry&&lod>=1){
  const bu=cfg.berryU??(.24+.24*roll(seed+41.2));
  const bIdx=min(pts.length-2,max(1,Math.round(bu*(pts.length-1))));
  const bNode=pts[bIdx];
  const bOut=outs[bIdx];
  const bSide=unit(cross([0,0,1],bOut),[1,0,0]);
  const bs=seed+137.4;
  if(lod===2){
   for(const sgn of [-1,1]){
    const lfDir=unit(add(mul(bOut,.72),mul(bSide,sgn*.66)),bOut);
    ivyLeaf(k,bNode,lfDir,[bOut[0]*.2,bOut[1]*.2,-1],.064+.018*roll(bs+sgn*7),bs+sgn*29,{
     type:'ovate',translucent:sgn>0&&roll(bs+3)>.5?1:0,petScale:.85
    });
   }
  }
  berryUmbel(k,bNode,bOut,bs);
 }
}

function powSafe(x,p){return x<=0?0:Math.pow(x,p)}

// ============================================================================
// MODE 1: Helical column climber + capital crown & cascading mantle (spring())
// ============================================================================
function buildColumnIvy(k,x,y,z,h,seed,baseSeed){
 const lod=k.detail;
 const bottom=k.g(0,0)-.162;
 const colIndex=Math.round(seed/8); // 0, 1, 2 for spring columns i=0,2,4
 // Distinct handedness & natural outward/inward azimuth per column so no two match
 // and every vantage around the ciborium sees layered woody runners, leaves & umbels
 const hand=colIndex===1?-1:1;
 const baseAz=[-1.95,2.85,1.75][((colIndex%3)+3)%3]+(roll(baseSeed+2.1)-.5)*.18;
 const sweep=(3.15+.65*roll(baseSeed+5.3))*hand; // ~180..218 deg helix up shaft

 // 1. Grounded primary gnarled woody trunk rising from plinth foot to capital
 const rootAz=baseAz-sweep*.88;
 const rootR=columnSurfaceR(bottom+.08,bottom)+.014;
 const rootX=rootR*cos(rootAz),rootY=rootR*sin(rootAz);
 const zGround=k.g(rootX,rootY);
 const zStart=zGround-.025; // rooted 2.5 cm into forest earth
 const zTop=min(3.37,z);

 const trunkSteps=lod===2?16:lod===1?9:4;
 const tPts=[],tRads=[],tAzs=[];
 for(let i=0;i<=trunkSteps;i++){
  const t=i/trunkSteps;
  const zz=zStart+(zTop-zStart)*t;
  const wobble=.16*sin(t*7.2+baseSeed)*sin(t*PI);
  const az=rootAz+sweep*powSafe(t,.92)+wobble;
  const baseR=.0175*(1-.46*t);
  const nodeBump=(i>2&&i<trunkSteps&&i%3===0)?1.22:1;
  const stemR=baseR*nodeBump;
  const r=smoothColumnR(zz,bottom,stemR);
  tPts.push([r*cos(az),r*sin(az),zz]);
  tRads.push(stemR);
  tAzs.push(az);
 }

 if(lod>=1){
  woodyLoft(k,tPts,tRads,lod===2?6:3,t=>t<.65?pick(BARK_OLD,baseSeed+t*11):pick(BARK_MID,baseSeed+t*13),baseSeed,lod===2?.55:0);
 }else{
  for(let i=0;i<tPts.length-1;i++){
   const a=tPts[i],b=tPts[i+1];
   const az=tAzs[i],tx=-sin(az)*.014,ty=cos(az)*.014;
   k.face([[a[0]-tx,a[1]-ty,a[2]],[a[0]+tx,a[1]+ty,a[2]],[b[0]+tx,b[1]+ty,b[2]],[b[0]-tx,b[1]-ty,b[2]]],BARK_OLD[0]);
  }
 }

 // Moss collar at plinth root and capital stone crevice
 if(lod>=1){
  mossTuft(k,[rootX,rootY,zGround+.015],[cos(rootAz),sin(rootAz),.35],.058,baseSeed+14.2);
  if(lod===2){
   const capAz=tAzs[trunkSteps-1];
   const capR=columnSurfaceR(3.04,bottom)+.008;
   mossTuft(k,[capR*cos(capAz),capR*sin(capAz),3.035],[cos(capAz),sin(capAz),.45],.048,baseSeed+19.8);
  }
 }

 // Aerial rootlets & clinging stem leaves along the stone shaft
 for(let i=2;i<trunkSteps;i++){
  const p=tPts[i],zz=p[2],az=tAzs[i],ns=baseSeed+i*29.1;
  const out=[cos(az),sin(az),0];
  if(lod===2&&zz>bottom+.80&&zz<3.12){
   const surfR=columnSurfaceR(zz,bottom);
   const surf=[surfR*cos(az),surfR*sin(az),zz];
   const tan=unit(sub(tPts[min(trunkSteps,i+1)],tPts[i-1]),[0,0,1]);
   if(i%2===0)rootletTuft(k,p,surf,tan,ns);
  }
  // Small clinging leaves along the lower/mid shaft for botanical continuity
  if(zz>.92&&zz<3.18&&(lod===2||(lod===1&&i%2===0))){
   const sgn=i%2?1:-1;
   const side=[-sin(az),cos(az),0];
   const lDir=unit(add(mul(out,.76),mul(side,sgn*.62)),out);
   const sz=(lod===2?.056:.078)*(.82+.38*roll(ns+3.1))*(zz>2.1?1.15:.88);
   ivyLeaf(k,p,lDir,[out[0]*.2,out[1]*.2,-1],sz,ns+7.4,{
    type:zz>1.8?'five':'three',
    translucent:zz>2.3&&roll(ns+9.1)>.55?1:0,
    petScale:.78
   });
  }
 }

 // 2. Secondary woody runner branching off mid-shaft to weave around capital
 const forkIdx=floor(trunkSteps*.44);
 const forkPt=tPts[forkIdx],forkAz=tAzs[forkIdx],forkZ=forkPt[2];
 const secSteps=lod===2?9:lod===1?5:2;
 const sPts=[],sRads=[],sAzs=[];
 const secSweep=-hand*(1.85+.55*roll(baseSeed+31.4));
 for(let i=0;i<=secSteps;i++){
  const t=i/secSteps;
  const zz=forkZ+(zTop-.06-forkZ)*t;
  const az=forkAz+secSweep*powSafe(t,.86)+.1*sin(t*5+baseSeed);
  const stemR=.0115*(1-.42*t)*(i%3===0&&i>0?1.18:1);
  const r=smoothColumnR(zz,bottom,stemR);
  sPts.push(i===0?forkPt:[r*cos(az),r*sin(az),zz]);
  sRads.push(stemR);
  sAzs.push(az);
 }
 if(lod>=1){
  woodyLoft(k,sPts,sRads,lod===2?5:3,t=>pick(BARK_MID,baseSeed+50+t*9),baseSeed+50,lod===2?.4:0);
  if(lod===2){
   for(let i=2;i<secSteps;i+=2){
    const p=sPts[i],az=sAzs[i],zz=p[2];
    const surfR=columnSurfaceR(zz,bottom);
    const tan=unit(sub(sPts[min(secSteps,i+1)],sPts[i-1]),[0,0,1]);
    if(zz<3.12)rootletTuft(k,p,[surfR*cos(az),surfR*sin(az),zz],tan,baseSeed+60+i*17);
    const out=[cos(az),sin(az),0];
    ivyLeaf(k,p,out,[out[0]*.2,out[1]*.2,-1],.064+.018*roll(baseSeed+70+i),baseSeed+70+i*13,{
     type:'five',translucent:roll(baseSeed+80+i)>.55?1:0,petScale:.85
    });
   }
  }
 }

 // 3. Crown collar & 3..4 staggered cascading trailing shoots around the column
 // Each shoot forks directly from an upper node on the main or secondary trunk.
 const clampCol=(p)=>{
  const rMin=columnSurfaceR(p[2],bottom)+.028;
  const rNow=hypot(p[0],p[1]);
  if(rNow<rMin&&rNow>1e-5)return [p[0]*rMin/rNow,p[1]*rMin/rNow,p[2]];
  return p;
 };
 const outCol=(p)=>{
  const rNow=hypot(p[0],p[1])||1;
  return [p[0]/rNow,p[1]/rNow,0];
 };

 const shootCount=lod===0?2:(colIndex===1?3:4);
 for(let j=0;j<shootCount;j++){
  const js=baseSeed+200+j*73.17;
  // Fork alternately from upper main trunk and secondary woody runner
  const useSec=j%2===1;
  const arr=useSec?sPts:tPts;
  const frac=useSec?(.58+.36*(j/shootCount)):(.68+.28*(j/shootCount));
  const idx=min(arr.length-1,max(1,floor(frac*(arr.length-1))));
  const origin=arr[idx];
  const out=outCol(origin);
  // Staggered drape lengths (0.88m .. 1.82m) within the column's h=1.79 envelope
  const lenFrac=j===0?.96:(.48+.46*roll(js+1.9));
  const dropLen=min(origin[2]-bottom-.88,h*lenFrac);
  if(dropLen<.35)continue;
  const hasBerry=(j<3)&&(lod===2||(lod===1&&j<2));
  buildTrailShoot(k,origin,out,dropLen,[0,0,-1],js,{
   startR:.0076+.0022*roll(js+2.7),
   archOut:.055+.065*roll(js+3.5),
   archVar:.05,
   drift:.22,
   clampPt:clampCol,
   outAt:outCol,
   berry:hasBerry,
   berryU:.20+.26*roll(js+4.8)
  });
 }

 // Crown foliar collar tucked snugly under the capital abacus overhang
 if(lod>=1){
  const capN=lod===2?6:3;
  for(let i=0;i<capN;i++){
   const cs=baseSeed+420+i*23.4;
   const az=tAzs[trunkSteps-1]+(i-(capN-1)/2)*.52+(roll(cs)-.5)*.2;
   const zz=3.08+.24*roll(cs+1.2);
   const r=columnSurfaceR(zz,bottom)+.014;
   const node=[r*cos(az),r*sin(az),zz];
   const out=[cos(az),sin(az),-.12];
   ivyLeaf(k,node,out,[out[0]*.3,out[1]*.3,-1],(lod===2?.078:.098)*(.85+.3*roll(cs+2.4)),cs,{
    type:'five',translucent:roll(cs+3.6)>.45?1:0,petScale:.75
   });
  }
 }
}

// ============================================================================
// MODE 2..6: Masonry buttress, wall/jetty, balcony, glasshouse & corner post
// ============================================================================
function makeWallSurface(mode,x,y,z){
 if(mode==='chapel'){
  const side=x>=0?1:-1;
  // Exact buttress + sloped weathercap + re-entrant wall + string course profile
  return (px,pz)=>{
   const sx=px*side;
   if(sx>=2.56){
    // On buttress shaft / sloped stone weathercap
    if(pz<=5.318)return -.515;
    const t=max(0,min(1,(pz-5.318)/.55));
    return -.515*(1-t)+(-.045)*t;
   }
   // Recessed chapel facade wall inward of buttress, clearing string course at z=3.36
   let sy=-.045;
   if(pz>3.28&&pz<3.54&&sx>1.25&&sx<2.55)sy=-.255;
   else if(sx>2.05&&sx<2.24&&pz<5.5)sy=-.185;
   return sy;
  };
 }
 if(mode==='balcony'){
  // Anchored on balcony handrail at top, draping gracefully in front of balusters
  return (_px,pz)=>{
   const drop=max(0,z-pz);
   return drop<.18?(y+.035):(y-.015);
  };
 }
 if(mode==='post'){
  // Corner timber post front face at y + 0.04
  return ()=>y+.036;
 }
 if(mode==='glass'){
  // Copper mullion & cornice profile on 10-sided glasshouse
  return (px,pz)=>{
   const nearMullion=px<-.82;
   if(pz>4.15)return -.15;
   return nearMullion?-.095:-.055;
  };
 }
 // Default 'house' mode: clears upper jetty beam (~z-0.36) and settles onto lower wall
 return (_px,pz)=>{
  const drop=max(0,z-pz);
  if(drop<.54)return y-.045;
  const t=max(0,min(1,(drop-.54)/.35));
  const s=t*t*(3-2*t);
  return (y-.045)*(1-s)+(y+.135)*s;
 };
}

function buildWallIvy(k,x,y,z,h,seed,baseSeed,mode){
 const lod=k.detail;
 const surfY=makeWallSurface(mode,x,y,z);
 const side=x>=0?1:-1;

 // Spread width tailored to each architectural host
 const span=mode==='chapel'?.36:mode==='post'?.18:mode==='glass'?.26:.32;
 const xCenter=mode==='chapel'?(side*2.64):mode==='glass'?(x-.05):x;

 // 1. Two gnarled woody primary runners hugging the stone/timber host
 const mainCount=lod===0?1:2;
 const anchorNodes=[];

 for(let m=0;m<mainCount;m++){
  const ms=baseSeed+m*97.43;
  const xOff=(m===0?-.32:.38)*span+(roll(ms+1.1)-.5)*.08;
  const mLen=h*(m===0?(.86+.12*roll(ms+2.2)):(.58+.26*roll(ms+2.9)));
  const steps=lod===2?max(8,ceil(mLen/.24)):lod===1?5:3;
  const pts=[],rads=[];
  const drift=(roll(ms+3.7)-.5)*.22;

  for(let i=0;i<=steps;i++){
   const t=i/steps;
   const zz=z-mLen*t;
   const wave=(.045+.04*roll(ms+4.1))*sin(t*5.6+ms)*sin(t*PI);
   const px=xCenter+xOff+drift*t+wave;
   const rBase=(m===0?.0145:.0105)*(1-.56*t);
   const stemR=rBase*(i>0&&i<steps&&i%2===0?1.2:1);
   // Hug masonry/timber tightly (in -Y outward direction)
   const py=surfY(px,zz)-stemR*.85-.008*sin(t*PI);
   pts.push([px,py,zz]);
   rads.push(stemR);
  }

  if(lod>=1){
   woodyLoft(k,pts,rads,lod===2?5:3,t=>t<.6?pick(BARK_OLD,ms+t*11):pick(BARK_MID,ms+t*9),ms,lod===2?.45:0);
  }else{
   const a=pts[0],b=pts[pts.length-1];
   k.face([[a[0]-.012,a[1],a[2]],[a[0]+.012,a[1],a[2]],[b[0]+.006,b[1],b[2]],[b[0]-.006,b[1],b[2]]],BARK_OLD[0]);
  }

  // Moss cushion at upper stone ledge / weathercap / rail anchor
  if(lod>=1&&m===0){
   const mp=pts[0];
   mossTuft(k,[mp[0],surfY(mp[0],mp[2])-.006,mp[2]],[0,-1,.32],.052,ms+15.6);
   if(lod===2&&mode==='chapel'){
    const capY=surfY(side*2.72,5.32);
    mossTuft(k,[side*2.72,capY-.006,5.32],[0,-1,.55],.055,ms+21.4);
   }
  }

  // Clinging aerial rootlets & hugging leaves along the woody runner
  for(let i=1;i<steps;i++){
   const p=pts[i],ns=ms+i*27.3;
   const sy=surfY(p[0],p[2]);
   if(lod===2&&i%2===1&&mode!=='balcony'){
    const tan=unit(sub(pts[min(steps,i+1)],pts[i-1]),[0,0,-1]);
    rootletTuft(k,p,[p[0],sy,p[2]],tan,ns);
   }
   if(i<=ceil(steps*.62))anchorNodes.push({p,t:i/steps,s:ns});
   if(lod===2||(lod===1&&i%2===1)||(lod===0&&i>=1)){
    const sgn=i%2?1:-1;
    const out=unit([sgn*(.42+.28*roll(ns+1.4)),-.86,.08*(roll(ns+2.3)-.4)],[0,-1,0]);
    const sz=(lod===2?.074:lod===1?.096:.13)*(1.06-.34*(i/steps))*(.82+.34*roll(ns+3.5));
    ivyLeaf(k,p,out,[0,-.22,-1],sz,ns+8.2,{
     type:i/steps<.65?'five':'three',
     translucent:roll(ns+6.1)>.40?1:0,
     petScale:.82
    });
   }
  }
 }

 // 2. Cascading trailing shoots forking from the woody runners
 const clampWall=(p)=>{
  const sy=surfY(p[0],p[2])-.024;
  return p[1]>sy?[p[0],sy,p[2]]:p;
 };
 const trailCount=lod===0?1:(mode==='chapel'||mode==='house'?3:2);
 for(let j=0;j<trailCount;j++){
  const js=baseSeed+310+j*61.9;
  const pickNode=anchorNodes.length?anchorNodes[(j*2+floor(roll(js)*anchorNodes.length))%anchorNodes.length]:{p:[xCenter,surfY(xCenter,z)-.018,z-.15],t:.1};
  const dropLen=min(h*(.55+.42*roll(js+1.7)),max(.45,pickNode.p[2]-(z-h*1.04)));
  const spreadDir=j===0?0:(j%2?1:-1);
  const out=unit([spreadDir*.28,-.96,-.05],[0,-1,0]);
  buildTrailShoot(k,pickNode.p,out,dropLen,[0,0,-1],js,{
   startR:.007+.002*roll(js+2.4),
   archOut:mode==='balcony'?.095:.058,
   archVar:.05,
   drift:mode==='post'?.14:.26,
   clampPt:clampWall,
   outAt:()=>[0,-1,0],
   berry:j<2&&(lod===2||(lod===1&&j===0)),
   berryU:.22+.26*roll(js+5.1)
  });
 }
}

export function cloisterIvy(k,x,y,z,h,seed=7,opts=null){
 const mode=resolveMode(x,y,z,h,opts);
 const baseSeed=makeSeed(k,x,y,z,h,seed);
 if(mode==='column')buildColumnIvy(k,x,y,z,h,seed,baseSeed);
 else buildWallIvy(k,x,y,z,h,seed,baseSeed,mode);
}
