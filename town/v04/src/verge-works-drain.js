// A field drain crossing the south-wall road through a dressed-stone culvert.
// Local +X is downhill (-13.8 m east meadow -> road grate -> +12.6 m west soakaway,
// ~18 cm total drop). Water uses continuous arc-length 'runnel' UVs (material 42)
// so flow direction and wave phase stay unbroken from seepage head to soakaway.
import {roll,copedBlock} from './drainage-channel.js';

const {min,max,cos,sin,PI,floor,ceil,hypot,abs,sqrt}=Math;
const sides=[-1,1];
const iron=['iron','#47413c'],pin=['brass','#ae7c41'],strap=['verdigris','#537a71'];
const stone=[['basalt','#736854'],['basalt','#979077'],['limestone','#bcaa90'],['basalt','#827460']];
const pale=['limestone','#cab694'],dark=['basalt','#554c3a'],wetBed=['basalt','#4c4538'];
const slot=['iron','#1f1f1a'],cobble=['basalt','#675d4c'];
const reed=['leaves','#728348'],old=['leaves','#958443'],tuft=['leaves','#98a755'];
const runnelTint=['runnel','#385d56'],weirTint=['runnel','#5b827b'];
const moss=['moss','#6b7139'];

const UP_ARC=[[-13.8,-1.41],[-9.2,-.52],[-5.9,-.12],[-3.12,0]];
const CULVERT_ARC=[[-3.12,0],[3.12,0]];
const DOWN_ARC=[[3.12,0],[6.2,.16],[9.7,.65],[12.6,1.35]];

// Downstream check-weir drop locations (local X) where the verge grade steepens (~1.5%).
const WEIRS=[
 {uStart:5.14,uEnd:5.30,drop:.026},
 {uStart:7.94,uEnd:8.10,drop:.028}
];

function sedge(k,x,y,h,seed){
 const z=k.g(x,y)-.032,near=k.detail===2;
 for(let j=0;j<(near?14:6);j++){
  const a=2.396*j+seed,w=.012+.02*roll(seed+j);
  const u=x+.108*cos(a),v=y+.118*sin(a);
  const bend=.26+.40*roll(seed+7*j),r=h*(.46+.62*roll(seed+13*j));
  const p=[u+r*(bend*cos(a)+.12),v+r*(bend*sin(a)),z+r];
  const root=[u-w,v-.011,z],base=[u+w,v+.011,z];
  const tone=roll(seed+2*j)>.28?reed:old;
  if(near){
   const mid=[u+.024+r*bend*.19*cos(a),v+r*bend*.28*sin(a),z+r*.70];
   const left=[mid[0]-w,mid[1]-.009,mid[2]];
   k.face([base,root,left,mid],tone);k.face([mid,left,p],j%3?tone:tuft);
   if(j%8===2){
    const tip=[p[0]+.058,p[1]+.044,p[2]+.162];
    k.rod(p,tip,.007,old,3,.004);
    k.rod(tip,[tip[0]+.035,tip[1]+.018,tip[2]+.05],.016,['linen','#c29e63'],5,.003);
   }
  }else k.face([base,root,p],tone);
 }
}

// Sample the entire continuous 26.7 m channel polyline (upstream -> culvert -> downstream),
// solving a horizontally level, strictly downhill water elevation profile with two weir steps.
export function surveyChannel(g,detail){
 const stepOpen=detail===2?.46:detail===1?.78:1.55;
 const stepCulvert=detail===2?.48:detail===1?.78:1.56;
 const pts=[];
 let cumS=0;
 function addArc(arc,stepLen,zone){
  for(let i=1;i<arc.length;i++){
   const [x0,y0]=arc[i-1],[x1,y1]=arc[i],dx=x1-x0,dy=y1-y0;
   const len=hypot(dx,dy),n=max(1,ceil(len/stepLen));
   const tx=dx/len,ty=dy/len;
   const startJ=pts.length===0?0:1;
   for(let j=startJ;j<=n;j++){
    const f=j/n,x=x0+dx*f,y=y0+dy*f;
    if(pts.length>0){
     const prev=pts[pts.length-1];
     cumS+=hypot(x-prev.x,y-prev.y);
    }
    // Natural width taper at seepage head (-13.8..-12.0) and soakaway tail (+10.5..+12.6).
    let w=.195;
    if(zone==='culvert'){
     w=.165;
    }else if(x<-12.0){
     const t=max(0,min(1,(x-(-13.8))/1.8));
     w=.052+.143*(t*t*(3-2*t));
    }else if(x>10.4){
     const t=max(0,min(1,(x-10.4)/2.2));
     w=t<.32?.195+.038*(t/.32):(.233-.188*((t-.32)/.68));
    }else{
     w=.195+.010*sin(x*1.65+1.1);
    }
    const nx=-ty,ny=tx;
    const gC=g(x,y),gL=g(x+nx*w,y+ny*w),gR=g(x-nx*w,y-ny*w);
    const gMax=max(gC,gL,gR),gMin=min(gC,gL,gR);
    pts.push({x,y,tx,ty,nx,ny,s:cumS,w,zone,gC,gMax,gMin,zWater:0,zBed:0,weir:false});
   }
  }
 }
 // Insert exact weir break points into DOWN_ARC so step drops land cleanly on station edges.
 function interpDown(uQ){
  for(let i=1;i<DOWN_ARC.length;i++){
   const [x0,y0]=DOWN_ARC[i-1],[x1,y1]=DOWN_ARC[i];
   if(uQ>=x0&&uQ<=x1)return [uQ,y0+(y1-y0)*(uQ-x0)/(x1-x0)];
  }
  return DOWN_ARC[DOWN_ARC.length-1];
 }
 const downSplit=[
  DOWN_ARC[0],
  interpDown(WEIRS[0].uStart),interpDown(WEIRS[0].uEnd),
  DOWN_ARC[1],
  interpDown(WEIRS[1].uStart),interpDown(WEIRS[1].uEnd),
  DOWN_ARC[2],DOWN_ARC[3]
 ];
 addArc(UP_ARC,stepOpen,'up');
 addArc(CULVERT_ARC,stepCulvert,'culvert');
 addArc(downSplit,stepOpen,'down');

 // Target water elevation: flush inside road culvert (gMax + 0.010), raised launder
 // above terrain just upstream of each check-weir so the step drops crisply!
 const n=pts.length;
 const target=new Float64Array(n);
 for(let i=0;i<n;i++){
  const p=pts[i];
  let clear=.020;
  if(p.zone==='culvert')clear=.010;
  else if(p.x>3.12&&p.x<=WEIRS[0].uStart){
   // Gently raise launder relative to steepening verge so Weir #1 has a real ~2.6 cm drop.
   const f=max(0,min(1,(p.x-3.12)/(WEIRS[0].uStart-3.12)));
   clear=.018+.024*f;
  }else if(p.x>=WEIRS[0].uEnd&&p.x<=WEIRS[1].uStart){
   const f=max(0,min(1,(p.x-WEIRS[0].uEnd)/(WEIRS[1].uStart-WEIRS[0].uEnd)));
   clear=.018+.026*f;
  }else if(p.x>11.2){
   const f=max(0,min(1,(p.x-11.2)/1.4));
   clear=.018-.006*f;
  }
  target[i]=p.gMax+clear;
 }
 // Backward monotonic envelope: never rises downstream; enforces minimum 0.12% slope.
 const zW=new Float64Array(n);
 zW[n-1]=target[n-1];
 for(let i=n-2;i>=0;i--){
  const ds=max(.01,pts[i+1].s-pts[i].s);
  const need=zW[i+1]+.0012*ds;
  zW[i]=max(target[i],need);
 }
 // Cap road-culvert water height cleanly so it never rises above the flush iron grate bars
 // (road terrain already falls monotonically from -2.84 to +2.84).
 for(let i=0;i<n;i++){
  const p=pts[i];
  p.zWater=zW[i];
  p.zBed=p.zone==='culvert'?max(p.gMax+.004,zW[i]-.006):max(p.gMax+.006,zW[i]-.014);
  if(p.zBed>p.zWater-.003)p.zBed=p.zWater-.003;
  // Mark weir spill faces (short segments across uStart..uEnd).
  if(i+1<n){
   const xm=.5*(p.x+pts[i+1].x);
   p.weir=WEIRS.some(w=>xm>=w.uStart-.01&&xm<=w.uEnd+.01);
  }
 }
 return pts;
}

// Flush road grate across the track (x = -2.85 .. +2.85). Zero step in the walker;
// open iron slots look down onto the recessed dark stone channel and flowing runnel.
function grate(k,stations){
 const near=k.detail===2,n=k.detail>0?15:7,span=5.68,dx=span/n;
 // Map water height inside culvert for bed alignment.
 const culvertPts=stations.filter(p=>p.zone==='culvert');
 function waterAt(x){
  for(let i=1;i<culvertPts.length;i++){
   const a=culvertPts[i-1],b=culvertPts[i];
   if(x>=a.x&&x<=b.x){
    const t=(x-a.x)/max(.001,b.x-a.x);
    return a.zWater+(b.zWater-a.zWater)*t;
   }
  }
  return k.g(x,0)+.010;
 }
 for(let j=0;j<n;j++){
  const x=(j-(n-1)/2)*dx,gC=k.g(x,0),zW=waterAt(x);
  const grateTop=max(gC+.017,zW+.008);
  const barH=.008,barBase=grateTop-barH;
  // Flush dressed stone edging blocks flanking the iron slot, beveling gently into road.
  for(const side of sides){
   const v=.345*side,gV=k.g(x,v);
   const kerbTop=max(gV+.016,grateTop-.001);
   const kerbLo=gV-.082;
   copedBlock(k,x,v,kerbLo,dx-.004,.315,kerbTop-kerbLo,j%4?stone[1]:stone[2],.009,0,j%3?pale:stone[2]);
   // Low outer stone apron feathering into the road verge so wheels roll smoothly.
   if(k.detail>0){
    const av=.55*side,gA=k.g(x,av);
    k.box(x,av,gA-.065,dx-.004,.11,.071,stone[(j+2)%4]);
   }
  }
  // Recessed dark wet stone channel bed beneath the water (leaves water clearly visible!).
  k.box(x,0,gC-.078,dx+.004,.355,.082,wetBed);
  // Recessed iron frame side rails seating the bars flush with the stone edging.
  for(const side of sides){
   k.box(x,.178*side,barBase-.002,dx+.002,.034,barH+.003,iron);
  }
  // Forged iron cross-bars with generous open gaps so the moving stream shows between them.
  const bars=near?4:k.detail===1?2:1;
  for(let i=0;i<bars;i++){
   const bx=x+(i-(bars-1)/2)*dx/bars;
   k.box(bx,0,barBase,.024,.345,barH,iron);
  }
  if(near&&j%2===0)for(const side of sides){
   k.post(x,.178*side,grateTop,.003,.009,pin,6,.007);
  }
 }
}

// Twin dressed-stone culvert headwalls at x = +/-3.193 with arched throats,
// chamfered limestone coping, stepped wing walls, and stone invert aprons.
// Preserves exact k.block collision solids so road clearance stays >= 3.0 m.
function stoneMouth(k,s,stations){
 const near=k.detail===2,mid=k.detail>0;
 const u=3.193*s,z0=k.g(u,0),lo=min(k.g(2.87*s,0),k.g(3.53*s,0))-.098;
 const inner=2.838*s,outer=3.541*s;
 const spring=z0+.195,r=.302,R=.486,n=near?11:mid?7:5;
 const point=(x,rad,a)=>[x,cos(a)*rad,spring+sin(a)*rad];

 // Preserve exact guard collision solids outside the road shoulders.
 k.block(u,0,.776,1.143);
 for(const sign of sides)k.block(u,.919*sign,.733,.769);

 // Lookup local water height at mouth so dark arch backing starts ABOVE the stream!
 let zMouthWater=z0+.018;
 for(const p of stations){
  if(abs(p.x-u)<.35){zMouthWater=p.zWater;break;}
 }
 const vaultBackX=3.015*s;

 // Dressed stone invert apron slab under the throat (water flows cleanly over stone).
 k.box(u,0,lo,.82,.64,max(.04,zMouthWater-.009-lo),wetBed);
 // Dark upper vault shadow recess strictly ABOVE the water film inside the arch.
 k.box(vaultBackX,0,zMouthWater+.016,.034,.59,max(.04,spring-zMouthWater-.002),slot);

 // Dressed jamb piers, impost caps, and coped wing walls sloping into the ditch cheeks.
 for(const sign of sides){
  const y=.432*sign;
  // Two-course dressed jamb blocks + moulded limestone impost.
  const hJ=spring-lo+.028;
  if(mid){
   k.box(u,y,lo,.706,.268,hJ*.52,stone[0]);
   k.box(u,y,lo+hJ*.52,.702,.264,hJ*.48,stone[3]);
   copedBlock(k,u,y,spring-.016,.734,.284,.048,pale,.011);
  }else{
   k.box(u,y,lo,.706,.268,hJ,stone[0]);
  }
  // Wing walls sloping smoothly down from headwall shoulders to meet the ditch curbs.
  const a=.53*sign,b=1.24*sign;
  const lower=min(k.g(u,a),k.g(u,b))-.075;
  const startZ=z0+.485,endZ=k.g(u,b)+.132;
  const face=x=>[[x,a,lower],[x,b,lower],[x,b,endZ],[x,a,startZ]];
  const front=face(outer),back=face(inner);
  k.face(front,stone[1]);k.face(back,stone[0]);
  for(let j=0;j<4;j++){
   const v=(j+1)%4;
   k.face([front[j],front[v],back[v],back[j]],j===2?pale:stone[1]);
  }
  // Wing-wall base plinth & sloped coping cap.
  if(mid){
   const mx=u,my=.5*(a+b),mz=.5*(startZ+endZ);
   const wy=b-a,wz=endZ-startZ;
   k.beam([mx,a,startZ+.018],[mx,b,endZ+.018],.742,.048,pale);
   k.box(u,b+.04*sign,lower,.72,.09,endZ-lower+.038,stone[2]);
  }
  // Spandrel masonry filling beside the arch ring.
  k.box(u,.462*sign,spring+.022,.692,.148,.368,stone[1]);
  k.box(u,.355*sign,spring+.248,.696,.204,.145,stone[0]);
  k.box(u,.265*sign,spring+.332,.688,.232,.148,stone[1]);
  if(near){
   k.box(inner-.008*s,y,z0+.115,.018,.094,.345,strap);
   for(const h of [.14,.41])k.rod([inner,y,z0+h],[inner-.038*s,y,z0+h],.018,pin,7,.011);
  }
 }

 // Dressed voussoir arch ring with proud chamfered keystone.
 for(let j=0;j<n;j++){
  const a=PI*j/n,t=PI*(j+1)/n,key=j===((n-1)>>1);
  const radius=R+(key?.044:0),x=outer+(key?.036:0)*s;
  const make=w=>[point(w,r,a),point(w,radius,a),point(w,radius,t),point(w,r,t)];
  const f=make(x),b=make(inner);
  k.face(f,key?pale:stone[(j+1)%4]);k.face(b,key?stone[2]:stone[1]);
  for(let q=0;q<4;q++){
   const p=(q+1)%4;
   k.face([b[q],b[p],f[p],f[q]],q===3?dark:stone[q%2]);
  }
  k.face([[vaultBackX,0,spring],point(vaultBackX,r+.01,a),point(vaultBackX,r+.01,t)],slot);
 }

 // Road-facing solid wall backing above the culvert throat.
 k.box(inner-.011*s,0,zMouthWater+.018,.026,.695,spring+.365-(zMouthWater+.018),stone[1]);
 if(near)for(let j=-2;j<=2;j++)
  k.box(inner-.024*s,.088*j,z0+.06,.009,.038,.075,slot);

 // Iron debris screen on upstream mouth (s = -1); high guard bars on downstream (s = +1).
 if(mid){
  const barX=3.205*s;
  const barBottom=s<0?zMouthWater-.004:zMouthWater+.085;
  for(let j=-2;j<=2;j++){
   const y=j*.102,barTop=spring+sqrt(max(0,r*r-y*y));
   if(barTop>barBottom+.02){
    k.box(barX,y,barBottom,.038,.024,barTop-barBottom,iron);
    if(near)k.rod([barX,y,spring],[barX+.052*s,y,spring],.015,pin,6,.011);
   }
  }
  k.box(3.235*s,0,spring-.018,.048,.615,.034,iron);
 }

 // Guildhall-style chamfered limestone coping capstone (replaces crude barbell handles!).
 k.box(u,0,spring+.394,.748,1.128,.098,stone[0]);
 copedBlock(k,u,0,spring+.490,.824,1.24,.118,pale,.024,0,pale);
 // Low dressed corner bollards framing the road shoulder cleanly.
 if(mid)for(const sign of sides){
  copedBlock(k,u,.47*sign,spring+.606,.21,.19,.068,stone[2],.016,0,pale);
 }

 // Subtle damp moss tufts anchored on shaded lower wing-wall bases.
 if(near)for(let j=0;j<6;j++){
  const q=j*51.6+3*s,y=(j%2?1:-1)*(.74+roll(q)*.42);
  const mx=3.58*s;
  k.ellipsoid(mx,y,k.g(mx,y)+.016,.115,.152,.062+roll(q+2)*.038,moss,6,2);
 }
}

// Continuous water ribbon ('runnel', material 42) + wet stone channel bed +
// continuous dressed stone curbs + upstream seepage head + two check-weir sills +
// downstream stone-and-cobble soakaway fan. Rendered across ALL LODs (0, 1, 2).
function channel(k,stations){
 const near=k.detail===2,mid=k.detail>0;

 // 1. Continuous 'runnel' water ribbon from u = -13.8 (s = 0) through the culvert
 //    grate to u = +12.6 (s = ~26.7 m), horizontally level across each cross-section
 //    with exact metric downstream arc-length UVs so flow-bed.js streams smoothly downhill.
 for(let i=0;i<stations.length-1;i++){
  const a=stations[i],b=stations[i+1];
  const aL=[a.x+a.nx*a.w,a.y+a.ny*a.w,a.zWater];
  const aR=[a.x-a.nx*a.w,a.y-a.ny*a.w,a.zWater];
  const bL=[b.x+b.nx*b.w,b.y+b.ny*b.w,b.zWater];
  const bR=[b.x-b.nx*b.w,b.y-b.ny*b.w,b.zWater];
  // Winding [aR, bR, bL, aL] yields T x L = +Z (upward normal).
  k.face([aR,bR,bL,aL],a.weir?weirTint:runnelTint,
   [[a.s,-a.w],[b.s,-b.w],[b.s,b.w],[a.s,a.w]]);

  // Wet dressed basalt stone bed underneath open channel segments (inside culvert, grate() builds it).
  if(a.zone!=='culvert'&&b.zone!=='culvert'){
   const bwA=a.w+.06,bwB=b.w+.06;
   const bedAR=[a.x-a.nx*bwA,a.y-a.ny*bwA,a.zBed];
   const bedAL=[a.x+a.nx*bwA,a.y+a.ny*bwA,a.zBed];
   const bedBR=[b.x-b.nx*bwB,b.y-b.ny*bwB,b.zBed];
   const bedBL=[b.x+b.nx*bwB,b.y+b.ny*bwB,b.zBed];
   k.face([bedAR,bedBR,bedBL,bedAL],wetBed);
  }
 }

 // 2. Continuous dressed stone channel curbs on both open reaches (upstream & downstream),
 //    containing the water cleanly inside stone cheeks (zero missing-stone gaps!).
 for(let i=0;i<stations.length-1;i++){
  const a=stations[i],b=stations[i+1];
  if(a.zone==='culvert'||b.zone==='culvert')continue;
  const mx=.5*(a.x+b.x),my=.5*(a.y+b.y);
  const dx=b.x-a.x,dy=b.y-a.y,segLen=hypot(dx,dy);
  if(segLen<.04)continue;
  const yaw=-Math.atan2(dy,dx);
  const nx=-dy/segLen,ny=dx/segLen;
  const wMid=.5*(a.w+b.w);
  const zW=.5*(a.zWater+b.zWater);
  // Curb freeboard above water: full dressed cheek along main channel, tapering low
  // into the seepage head (u < -12.2) and soakaway apron (u > +10.6).
  let freeboard=.062;
  if(mx<-12.0)freeboard=.032+.030*max(0,min(1,(mx+13.8)/1.8));
  else if(mx>10.4)freeboard=.062-.038*max(0,min(1,(mx-10.4)/2.2));
  const curbW=mx>10.6?.18:.215;
  const seed=i*13.7+(mx<0?19:97);

  for(const sign of sides){
   const off=wMid+curbW*.5-.008;
   const cx=mx+sign*nx*off,cy=my+sign*ny*off;
   const gSide=k.g(cx,cy);
   const lo=min(gSide,a.gMin,b.gMin)-.088;
   const topZ=max(zW+freeboard,gSide+.038);
   const cut=roll(seed+sign*71);
   const mat=stone[floor(cut*4)];
   if(near){
    copedBlock(k,cx,cy,lo,segLen+.012,curbW,topZ-lo,mat,.014,yaw,cut>.65?pale:mat);
   }else{
    k.box(cx,cy,lo,segLen+.014,curbW,topZ-lo,mat,yaw);
   }
   // Mossy earth-and-stone haunch along outer flank at close detail so curbs sit naturally in turf.
   if(near&&cut>.34){
    const hx=cx+sign*nx*.135,hy=cy+sign*ny*.135;
    k.ellipsoid(hx,hy,k.g(hx,hy)+.018,.115,.088,.036,moss,6,2,yaw);
   }
   // Marsh sedge strictly OUTSIDE the stone curb (never poking through the water!).
   if(mid&&(cut>.70||(abs(mx)>10.8&&i%2===0))){
    const sx=cx+sign*nx*(.24+.08*roll(seed+19)),sy=cy+sign*ny*(.24+.08*roll(seed+19));
    sedge(k,sx,sy,.24+.26*roll(seed+43),seed+sign*31);
   }
  }

  // 3. Dressed check-weir sills at the two downstream steep-grade drops (段差).
  if(a.weir){
   const sillLo=min(a.gMin,b.gMin)-.092;
   const sillTop=a.zWater-.005;
   const sillW=wMid*2+.10;
   // Upstream stone weir lip + sloped basalt spillway apron underneath the aerated sheet.
   k.box(a.x,a.y,sillLo,.10,sillW,max(.04,sillTop-sillLo),dark,yaw);
   k.box(b.x+.08*b.tx,b.y+.08*b.ty,sillLo,.24,sillW+.06,max(.03,b.zBed-sillLo+.003),wetBed,yaw);
   if(mid)for(const sign of sides){
    // Raised flanking weir cheek blocks framing the drop cleanly.
    const wx=a.x+sign*nx*(wMid+.12),wy=a.y+sign*ny*(wMid+.12);
    copedBlock(k,wx,wy,sillLo,.28,.24,a.zWater+.086-sillLo,stone[0],.016,yaw,pale);
   }
  }
 }

 // 4. Upstream seepage collector head (u = -13.8): horseshoe of weathered fieldstones
 //    and mossy gravel apron so the stream emerges naturally from the upper meadow.
 const head=stations[0];
 const headYaw=-Math.atan2(head.ty,head.tx);
 {
  const hx=head.x-.16*head.tx,hy=head.y-.16*head.ty,hg=k.g(hx,hy);
  k.box(hx,hy,hg-.08,.48,.58,.088,wetBed,headYaw);
  const nArc=mid?5:3;
  for(let j=0;j<nArc;j++){
   const ang=PI*(.22+.56*j/(nArc-1))+PI*.5;
   const lx=cos(ang)*.28-.10,ly=sin(ang)*.32;
   const wx=head.x+lx*head.tx+ly*head.nx,wy=head.y+lx*head.ty+ly*head.ny;
   const wg=k.g(wx,wy);
   const h=.075+.03*roll(j*17+3);
   if(near)copedBlock(k,wx,wy,wg-.07,.22,.19,h+.07,stone[j%4],.014,headYaw+ang*.25);
   else k.box(wx,wy,wg-.07,.22,.19,h+.07,stone[j%4],headYaw);
  }
  if(mid){
   sedge(k,hx-.26*head.tx+.24*head.nx,hy-.26*head.ty+.24*head.ny,.36,701);
   sedge(k,hx-.28*head.tx-.26*head.nx,hy-.28*head.ty-.26*head.ny,.32,719);
  }
 }

 // 5. Downstream soakaway fan (u = +12.6): stone-flagged apron & damp rounded cobbles
 //    where the tapered water sinks naturally into the meadow hollow (no floating cutoff!).
 const tail=stations[stations.length-1];
 const tailYaw=-Math.atan2(tail.ty,tail.tx);
 {
  const tx=tail.x+.24*tail.tx,ty=tail.y+.24*tail.ty,tg=k.g(tx,ty);
  k.box(tx,ty,tg-.075,.72,.68,.084,wetBed,tailYaw);
  if(mid){
   const nCob=near?11:5;
   for(let j=0;j<nCob;j++){
    const f=roll(j*37+5),g1=roll(j*61+11);
    const lx=.05+.62*f,ly=(g1-.5)*.62;
    const cx=tail.x+lx*tail.tx+ly*tail.nx,cy=tail.y+lx*tail.ty+ly*tail.ny;
    const r=.055+.055*roll(j*97+2);
    k.ellipsoid(cx,cy,k.g(cx,cy)+.008,r*1.25,r*.92,r*.48,j%3?cobble:stone[j%4],6,3,tailYaw+f*PI);
   }
   for(const sign of sides){
    const sx=tx+.42*tail.tx+sign*.46*tail.nx,sy=ty+.42*tail.ty+sign*.46*tail.ny;
    sedge(k,sx,sy,.34+.14*roll(sign*41+8),823+sign*29);
   }
  }
 }
}

export function drain(k){
 const stations=surveyChannel(k.g,k.detail);
 grate(k,stations);
 for(const s of sides)stoneMouth(k,s,stations);
 channel(k,stations);
 if(k.detail>0){
  for(const s of sides)for(const side of sides)for(let i=0;i<3;i++){
   const x=s*(3.76+roll(i*915+s*132)*.54),y=side*(.64+.28*i);
   sedge(k,x,y,.31+.20*roll(i+2*side),124*i+s*71+side*11);
  }
 }
}
