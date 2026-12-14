// Grounded log cribs and stickered lumber stacks for the west road.
// All three LODs keep real individual members, aligned bearers/stickers,
// smooth cylindrical normals on roundwood, and unchanged collision blocks.
const {abs,cos,sin,PI,min,max,floor,hypot}=Math;
const tau=2*PI,hands=[-1,1];
const pitch=['wood','#523726'],dark=['walnut','#39281f'],soot=['iron','#302f2e'];
const honey=['wood','#ac7040'],hewn=['limestone','#b09a7e'],ash=['basalt','#73695c'];
const courses=[hewn,['limestone','#a4917d'],['limestone','#bcaa8e'],['sandstone','#ab8e70']];
const boards=['cedar','oak',honey,['wood','#946039'],['wood','#b6824e'],['wood','#a57144']];
const barks=[pitch,'oak',['wood','#6f4d37'],['walnut','#5a3b28'],['walnut','#4a3122']];
const sapPale=['wood','#dbb07b'],sapWarm=['wood','#cea06a'],heartWood=['wood','#b67d4b'];
const pithDark=['walnut','#5f3d28'];

// Match quarter-west.js deterministic noise so markedRounds() overlays stay aligned.
const noise=i=>{const f=sin(76.39*i+3.817)*4626.19;return f-floor(f)};
const pick=(list,i)=>list[floor(noise(i)*list.length)];

function minGround(k,x,y,w,d){
 let low=k.g(x,y);
 for(const sx of hands)for(const sy of hands)low=min(low,k.g(x+sx*w*.5,y+sy*d*.5));
 return low;
}
function panelY(k,x,y,z,w,h,mat,dir=1){
 const a=[x-w*.5,y,z],b=[x+w*.5,y,z],c=[x+w*.5,y,z+h],d=[x-w*.5,y,z+h];
 k.face(dir>0?[a,d,c,b]:[a,b,c,d],mat);
}
function ringBand(k,cx,y,cz,rOut,rIn,mat,n,dir){
 for(let i=0;i<n;i++){
  const a0=i*tau/n,a1=(i+1)*tau/n;
  const A=[cx+rOut*cos(a0),y,cz+rOut*sin(a0)],B=[cx+rOut*cos(a1),y,cz+rOut*sin(a1)];
  const C=[cx+rIn*cos(a1),y,cz+rIn*sin(a1)],D=[cx+rIn*cos(a0),y,cz+rIn*sin(a0)];
  k.face(dir>0?[A,D,C,B]:[A,B,C,D],mat);
 }
}
function endDisc(k,cx,y,cz,r,mat,n,dir){
 const O=[cx,y,cz];
 for(let i=0;i<n;i++){
  const a0=i*tau/n,a1=(i+1)*tau/n;
  const P0=[cx+r*cos(a0),y,cz+r*sin(a0)],P1=[cx+r*cos(a1),y,cz+r*sin(a1)];
  k.face(dir>0?[O,P1,P0]:[O,P0,P1],mat);
 }
}
// True trapezoidal wooden stop chock resting flush on a sleeper, hugging the outer log.
function wedgeChock(k,y,s,wHalf,bedTop,mat){
 const dy=.092,z0=bedTop-.002,z1=bedTop+.135;
 const xIn=s*(wHalf-.095),xMid=s*(wHalf+.055),xOut=s*(wHalf+.142);
 const p=(x,t,z)=>[x,y+t*dy,z];
 const prof=[[xIn,z0],[xOut,z0],[xOut,z1],[xMid,z1]];
 for(const t of hands){
  const pts=prof.map(([x,z])=>p(x,t,z));
  k.face(s*t>0?pts:pts.slice().reverse(),mat);
 }
 for(let i=0;i<4;i++){
  const [xA,zA]=prof[i],[xB,zB]=prof[(i+1)%4];
  const q=[p(xA,-1,zA),p(xB,-1,zB),p(xB,1,zB),p(xA,1,zA)];
  k.face(s>0?q:q.reverse(),mat);
 }
}

// Grounded masonry-and-timber sleeper bearer. Uses dressed stone plinth piers
// wherever the slope drops below the beam soffit so downhill ends never float
// or stretch into monolithic brown blocks. Zero coplanar overlapping faces.
function sleeperBearer(k,y,w,d,topZ,beamH,detail,seed=0){
 const low=minGround(k,0,y,w,d)-.24;
 const soffit=topZ-beamH;
 const maxG=max(k.g(-w*.45,y),k.g(0,y),k.g(w*.45,y));
 const needPiers=low+.20<soffit&&maxG<soffit+.04;
 if(needPiers){
  const pierXs=detail>=1?[-w*.39,0,w*.39]:[-w*.36,w*.36];
  const pierW=detail>=1?min(.42,w*.19):min(.48,w*.22);
  for(let i=0;i<pierXs.length;i++){
   const px=pierXs[i],pLow=minGround(k,px,y,pierW,d+.04)-.24;
   const capH=detail>=1?min(.052,max(.028,soffit-pLow-.04)):0;
   const shaftTop=soffit-capH+(detail>=1?.002:.005);
   k.box(px,y,pLow,pierW,d+.04,max(.06,shaftTop-pLow),ash);
   if(detail>=1){
    k.box(px,y,soffit-capH,pierW+.04,d+.07,capH+.003,pick(courses,seed+i*3.1));
   }
   if(detail===2){
    k.box(px,y,soffit-.012,pierW*.68,d*.74,.016,honey);
   }
  }
  k.box(0,y,soffit,w,d,beamH,detail>=1?'oak':pitch);
 }else{
  // Uphill or tight grade: bed the lower sill into the soil below a crisp oak cap.
  const base=min(soffit,low);
  if(detail>=1){
   const capStart=max(base+.04,topZ-.11);
   k.box(0,y,base,w-.01,d-.01,max(.06,capStart+.003-base),pitch);
   k.box(0,y,capStart,w,d,topZ-capStart,'oak');
  }else{
   k.box(0,y,base,w,d,max(.12,topZ-base),pitch);
  }
 }
 if(detail===2){
  // Forged iron end-straps keep heavy sleepers from splitting at the ends.
  for(const s of hands)k.box(s*(w*.5-.055),y,soffit+.008,.034,d+.022,beamH-.016,soot);
 }
}

// Smooth-normal cylindrical log along the Y axis with alternating butt/tip
// radii, chamfered bark collar, pale cut end-grain, growth rings and checks.
function roundLog(k,L,r,seed,dir,showBarkExtras){
 const d=k.detail;
 const N=d===2?16:d===1?10:8;
 const M=d===2?3:1;
 const rButt=r*1.015,rTip=r*1.003;
 const mat=pick(barks,seed);
 const halfL=L*.5;
 const radAt=(t,a)=>{
  const u=dir>0?t:1-t;
  const base=rButt+(rTip-rButt)*u;
  if(d<2)return base;
  const swell=1+(.007*sin(2*a+seed)+.004*cos(3*a-seed*.7))*(.35+.65*sin(PI*t));
  return max(r*1.002,base*swell);
 };
 const slopeY=(dir>0?rButt-rTip:rTip-rButt)/L;
 const nLen=hypot(1,slopeY);
 const nr=1/nLen,ny=slopeY/nLen;
 const ringPts=[],ringNrms=[];
 for(let m=0;m<=M;m++){
  const t=m/M,y=-halfL+L*t;
  const pts=[],nrms=[];
  for(let i=0;i<N;i++){
   const a=i*tau/N,ca=cos(a),sa=sin(a),rad=radAt(t,a);
   pts.push([rad*ca,y,rad*sa]);
   nrms.push([ca*nr,ny,sa*nr]);
  }
  ringPts.push(pts);
  ringNrms.push(nrms);
 }
 for(let m=0;m<M;m++){
  const P0=ringPts[m],P1=ringPts[m+1],N0=ringNrms[m],N1=ringNrms[m+1];
  for(let i=0;i<N;i++){
   const j=(i+1)%N;
   const stripMat=d===2&&((i+m)%5===0)?(i%2?dark:'oak'):mat;
   k.face([P0[i],P1[i],P1[j],P0[j]],stripMat,[N0[i],N1[i],N1[j],N0[j]]);
  }
 }
 // Cut ends: beveled bark collar (LOD1/2) + pale end-grain disc (all LODs).
 // Keep end-grain slightly inside markedRounds's Y = halfL + 0.022 overlay.
 const bevelLen=d>=1?.012:.004;
 const coreFrac=d>=1?.90:.92;
 for(const s of hands){
  const mIdx=s<0?0:M;
  const yFace=s*(halfL+bevelLen);
  const P=ringPts[mIdx];
  const rAvg=(s<0?(dir>0?rButt:rTip):(dir>0?rTip:rButt))*coreFrac;
  if(d>=1){
   const bNorm=1/hypot(1,.62);
   const innerPts=[],innerNrms=[],outerNrms=[];
   for(let i=0;i<N;i++){
    const a=i*tau/N,ca=cos(a),sa=sin(a);
    innerPts.push([rAvg*ca,yFace,rAvg*sa]);
    outerNrms.push([ca*bNorm,s*.62*bNorm,sa*bNorm]);
    innerNrms.push([ca*.45,s*.893,sa*.45]);
   }
   for(let i=0;i<N;i++){
    const j=(i+1)%N;
    const quad=s>0?[P[i],innerPts[i],innerPts[j],P[j]]:[innerPts[i],P[i],P[j],innerPts[j]];
    const nrms=s>0?[outerNrms[i],innerNrms[i],innerNrms[j],outerNrms[j]]:[innerNrms[i],outerNrms[i],outerNrms[j],innerNrms[j]];
    k.face(quad,mat,nrms);
   }
  }
  const endTone=pick([sapPale,sapWarm,['wood','#d5a671']],seed+s*2.3);
  endDisc(k,0,yFace,0,rAvg,endTone,N,s);
  if(d===2){
   const px=(.05*cos(seed+s))*rAvg,pz=(-.06*sin(seed*1.3))*rAvg;
   endDisc(k,px,yFace+s*.0015,pz,rAvg*.62,heartWood,N,s);
   endDisc(k,px,yFace+s*.0025,pz,rAvg*.13,pithDark,8,s);
   for(let g=1;g<=4;g++){
    const rad=rAvg*(.19*g+.04);
    ringBand(k,px,yFace+s*.0032,pz,rad,rad-rAvg*.026,g%2?honey:pithDark,N,s);
   }
   // Three fine radial drying checks radiating from near the pith.
   for(let c=0;c<3;c++){
    const a=c*tau/3+seed*.774+s*.31,yChk=yFace+s*.0044;
    const inner=rAvg*(.24+.18*noise(seed+c*5.1)),outer=rAvg*.89;
    const A=[px+inner*cos(a),yChk,pz+inner*sin(a)];
    const B=[px+outer*cos(a),yChk,pz+outer*sin(a)];
    const C=[px+outer*cos(a+.052),yChk,pz+outer*sin(a+.052)];
    k.face(s>0?[A,C,B]:[A,B,C],pitch);
   }
  }
 }
 // Subtle longitudinal bark-ridge flakes & peeled sapwood streaks on outer logs.
 if(d===2&&showBarkExtras){
  const strips=6;
  for(let i=0;i<strips;i++){
   const a=-.22*PI+PI*1.44*(i/strips)+noise(seed+i*3.7)*.22;
   const y0=(noise(seed+i*7.1)-.5)*L*.44;
   const span=L*(.18+.22*noise(seed+i*2.9));
   const ya=max(-halfL+.18,y0-span*.5),yb=min(halfL-.18,y0+span*.5);
   const ym=(ya+yb)*.5;
   const rBase=radAt((ym+halfL)/L,a);
   const wAng=.085;
   const p0=[rBase*cos(a-wAng),ya,rBase*sin(a-wAng)];
   const p1=[(rBase+.009)*cos(a),ym,(rBase+.009)*sin(a)];
   const p2=[rBase*cos(a+wAng),yb,rBase*sin(a+wAng)];
   const p3=[rBase*cos(a+wAng*.5),ya,rBase*sin(a+wAng*.5)];
   const stripMat=i===2?sapWarm:(i%2?dark:'oak');
   k.face([p0,p1,p2],stripMat);
   k.face([p0,p2,p3],stripMat);
  }
 }
}

export function buildLogs(k,L,count,r,rows){
 const w=2*r*count,d=k.detail;
 // Preserve exact collision footprint.
 k.block(0,0,w+.513,L+.47);
 const bedTop=.265,sleeperW=w+.38,sleeperD=.25;
 const stations=L>4.6?[-.42,0,.42]:[-.42,.42];
 // Grounded transverse sleepers spread to +-42% of log length.
 for(let si=0;si<stations.length;si++){
  const ys=stations[si]*L;
  sleeperBearer(k,ys,sleeperW,sleeperD,bedTop,.15,d,si*11.3+L);
  if(d>=1){
   // Saddle chocks between bottom logs and angled stop chocks at outer logs.
   for(let i=0;i<count-1;i++){
    const vx=(i*2-count+2)*r;
    k.box(vx,ys,bedTop-.006,.11,.19,.072,pitch);
   }
   for(const s of hands){
    wedgeChock(k,ys,s,w*.5,bedTop,honey);
    if(d===2){
     // Forged iron dog staple pinning each outer stop chock to the sleeper.
     k.box(s*(w*.5+.115),ys,bedTop+.004,.082,.038,.024,soot);
     k.post(s*(w*.5+.148),ys,bedTop-.01,.038,.012,'iron',6);
    }
   }
  }
 }
 // Mortised longitudinal tie-beams between transverse sleepers along the stake line.
 for(const s of hands){
  const rx=s*(w*.5+.041);
  for(let si=0;si<stations.length-1;si++){
   const ya=stations[si]*L+sleeperD*.5-.005;
   const yb=stations[si+1]*L-sleeperD*.5+.005;
   const ym=(ya+yb)*.5,span=yb-ya;
   const rBase=.125;
   k.box(rx,ym,rBase,.146,span,bedTop-.006-rBase,pitch);
  }
  // Grounded side stakes at +-0.32*L matching markedRounds() cap/band height.
  for(const t of hands){
   const y=t*L*.32,g=k.g(rx,y);
   const topZ=g-.142+.902+r*rows;
   const baseZ=g-.24;
   k.box(rx,y,baseZ,.124,.143,topZ-baseZ,pitch);
   if(d>=1){
    if(g<.14){
     k.box(rx,y,baseZ,.20,.22,max(.08,.13-baseZ),ash);
    }
    // Longitudinal knee brace triangulating stake directly onto the outer sleeper.
    const yOuter=t*.42*L-t*.04;
    const braceTop=min(topZ-.36,bedTop+.46);
    if(braceTop>bedTop+.16){
     k.beam([rx,y+t*.05,braceTop],[rx,yOuter,bedTop-.01],.082,.092,'oak');
    }
    if(d===2){
     // Forged iron collar clamping stake to the longitudinal tie-beam (below markedRounds's wedge).
     k.box(rx,y,bedTop-.05,.162,.174,.058,soot);
     k.rod([rx-s*.09,y,bedTop-.021],[rx+s*.09,y,bedTop-.021],.015,'brass',6);
    }
   }
  }
 }
 // Real individual smooth-normal logs across ALL 3 LODs (0, 1, 2).
 for(let j=0;j<rows;j++)for(let i=0;i<count-j;i++){
  const seed=i*13.1+j*27.4;
  const x=(i*2-count+j+1)*r;
  const y=.192*(noise(seed)-.5);
  const z=bedTop+r+j*r*1.739;
  const len=L+.338*noise(seed+.4);
  const f=k.frame(x,y,z);
  const outer=j===rows-1||i===0||i===count-j-1;
  roundLog(f,len,r,seed,(i+j)%2?1:-1,outer);
 }
}

export function buildLumber(k,L,width,levels){
 const d=k.detail;
 // Preserve exact collision footprint.
 k.block(0,0,width+.18,L+.25);
 const stations=L>=3.5?[-.42,-.14,.14,.42]:[-.42,0,.42];
 const bedTop=.289,step=.144,boardH=.102,stickerH=step-boardH;
 // Four aligned masonry-and-timber bearers along the full length.
 for(let si=0;si<stations.length;si++){
  sleeperBearer(k,stations[si]*L,width+.16,.20,bedTop,.13,d,si*7.7+width);
 }
 // Stacked sawn plank courses with PERMANENT aligned stickers at ALL 3 LODs.
 const n=d>=1?4:2;
 const flueGap=d>=1?.026:.036;
 const maxJitter=d>=1?.005:0;
 for(let i=0;i<levels;i++){
  const z=bedTop+i*step;
  for(let j=0;j<n;j++){
   const seed=i*4.63+j*1.34+L*.17;
   const xBase=width*((j+.5)/n-.5);
   const x=xBase+(noise(seed+5)-.5)*2*maxJitter;
   const yOff=d>=1?.09*(noise(seed)-.5):0;
   const wBoard=width/n-flueGap;
   const len=L+(d>=1?.11*(noise(seed-7)-.5):0);
   k.box(x,yOff,z,wBoard,len,boardH,pick(boards,seed));
   if(d===2){
    // Fresh-sawn pale end grain inset 3mm from the plank edge + fine checks.
    for(const s of hands){
     const yEnd=yOff+s*(len*.5+.0025);
     const endMat=pick([sapPale,sapWarm,heartWood],seed+s*3.7);
     panelY(k,x,yEnd,z+.003,wBoard-.006,boardH-.006,endMat,s);
     if((i+j)%3===0){
      const cx=x+(noise(seed+s*9)-.5)*wBoard*.35;
      const yChk=yEnd+s*.002;
      const A=[cx-.032,yChk,z+.062],B=[cx-.004,yChk,z+boardH-.005],C=[cx+.018,yChk,z+boardH-.007];
      k.face(s>0?[A,C,B]:[A,B,C],pitch);
     }
    }
   }
  }
  // Stickers directly over the ground bearers between every course AND under the weather cap.
  for(const t of stations){
   k.box(0,t*L,z+boardH,width+.06,.076,stickerH,pitch);
  }
 }
 // Overhanging weather-shedding cap boards resting flush on top stickers.
 const capZ=bedTop+levels*step;
 const capH=.056,capL=L+.18;
 for(const s of hands){
  k.box(s*(width*.25+.005),0,capZ,width*.5-.006,capL,capH,pick(boards,s*19.3+L));
 }
 const beamZ=capZ+capH,beamH=.096,beamD=.15;
 if(d===2){
  // Central rain-batten fitted between the two cross tie-beams (zero overlap).
  const midSpan=.84*L-beamD-.006;
  k.box(0,0,beamZ-.002,.125,midSpan,.026,'oak');
  const tailStart=.42*L+beamD*.5+.003,tailEnd=capL*.5-.01;
  if(tailEnd>tailStart+.04){
   for(const s of hands)k.box(0,s*(tailStart+tailEnd)*.5,beamZ-.002,.125,tailEnd-tailStart,.026,'oak');
  }
 }
 // Heavy cross tie-beams, ballast stones, and forged iron tie-straps at outer bearers.
 for(const s of hands){
  const y=s*.42*L;
  k.box(0,y,beamZ,width+.12,beamD,beamH,pitch);
  if(d>=1){
   for(const t of hands){
    const bx=t*width*(.28+.04*noise(t+s*3.1));
    // Dressed ballast stone resting cleanly on the top tie-beam.
    k.box(bx,y,beamZ+beamH-.003,.32,.21,.118,pick(courses,bx*5+s*7),t*.08*s);
    if(d===2){
     k.box(bx,y,beamZ+beamH+.112,.27,.17,.022,hewn,t*.08*s);
     // Forged iron tie-strap clamping top tie-beam down to the upper courses.
     const sx=t*(width*.5+.024);
     k.box(sx,y,capZ-.24,.026,.076,beamZ+beamH+.004-(capZ-.24),'iron');
     k.box(sx+t*.012,y,capZ-.255,.02,.118,.05,soot);
     k.rod([sx-.018,y,beamZ+beamH*.5],[sx+.026,y,beamZ+beamH*.5],.014,'brass',6);
    }
   }
  }
 }
}
