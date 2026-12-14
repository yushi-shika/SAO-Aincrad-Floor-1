// Botanical mesh builders for Typha (cattail) seedheads, Nymphaea floating
// pads and water-lily blossoms. Preserves existing placements, LOD tiers,
// wind/bobbing contact, and leaves all other littoral flora untouched.
import {random} from './lacustrine-survey.js';
import {drawForm} from './lacustrine-forms.js';

const {PI,sin,cos,min,max,hypot,sqrt}=Math,tau=2*PI;
const polar=(p,a,r,z=0)=>[p[0]+r*cos(a),p[1]+r*sin(a),p[2]+z];
const step=(p,q,t)=>p.map((v,i)=>v+t*(q[i]-v));
const shift=(p,dx,dy,dz)=>[p[0]+dx,p[1]+dy,p[2]+dz];
const unit=(x,y,z)=>{const r=1/(hypot(x,y,z)||1);return [x*r,y*r,z*r]};
const clamp=x=>min(255,max(0,x));

function drawing(){
 const points=[],ink=[],surface=[],index=[];
 function vertex(p,c,k,u=0,v=0,lum=1){
  const j=points.length/3;
  points.push(p[0],p[1],p[2]);
  ink.push(clamp((c>>16&255)*lum),clamp((c>>8&255)*lum),clamp((c&255)*lum));
  surface.push(u,v,k);
  return j;
 }
 function quad(a,b,c,d){index.push(a,b,c,a,c,d)}
 function triangle(a,b,c,tint,k,gloss=1){
  index.push(vertex(a,tint,k,-1,0,.81*gloss),vertex(b,tint,k,1,0,gloss),vertex(c,tint,k,0,1,gloss));
 }
 function tube(path,radii,n,tint,k,cap=false,lums=null){
  const base=points.length/3;
  let u;
  for(let j=0;j<path.length;j++){
   const p=path[j],a=path[max(0,j-1)],b=path[min(path.length-1,j+1)];
   const [x,y,z]=unit(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
   if(!u)u=Math.abs(z)>.86?[1,0,0]:[0,0,1];
   const [i,l,m]=unit(y*u[2]-z*u[1],z*u[0]-x*u[2],x*u[1]-y*u[0]);
   u=[l*z-m*y,m*x-i*z,i*y-l*x];
   const f=j/(path.length-1);
   const baseLum=lums?lums[j]:(.912+.127*f);
   for(let s=0;s<n;s++){
    const phi=tau*s/n,r=radii[j],w=r*cos(phi),h=r*sin(phi);
    const pos=shift(p,w*u[0]+h*i,w*u[1]+h*l,w*u[2]+h*m);
    const v=vertex(pos,tint,k,s/n,f,baseLum+(lums?.028*sin(13.7*s):.064*sin(13.7*s)));
    if(!j)continue;
    const e=s===0?v+n-1:v-1;
    quad(e-n,v-n,v,e);
   }
  }
  if(cap){
   const end=base+n*(path.length-1);
   for(let i=2;i<n;i++)index.push(end,end+i-1,end+i);
  }
 }
 // Parallel-transported closed spindle for rounded velvet cattail heads.
 // Every quad and polar cap winds strictly outward.
 function spindle(path,radii,lums,n,tint,k,ecc=0,phase=0){
  let u;
  const rings=[];
  for(let j=0;j<path.length;j++){
   const p=path[j],a=path[max(0,j-1)],b=path[min(path.length-1,j+1)];
   const [x,y,z]=unit(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
   if(!u)u=Math.abs(z)>.86?[1,0,0]:[0,0,1];
   const [i,l,m]=unit(y*u[2]-z*u[1],z*u[0]-x*u[2],x*u[1]-y*u[0]);
   u=[l*z-m*y,m*x-i*z,i*y-l*x];
   const f=j/(path.length-1),r=radii[j];
   const ring=[];
   for(let s=0;s<n;s++){
    const phi=tau*s/n;
    const oval=1+ecc*cos(2*phi+phase)+.028*sin(3*phi+phase*.7+f*3.1);
    const w=r*oval*cos(phi),h=r*oval*sin(phi);
    const pos=shift(p,w*u[0]+h*i,w*u[1]+h*l,w*u[2]+h*m);
    ring.push(vertex(pos,tint,k,s/n,f,lums[j]*(.97+.045*sin(7.3*s+f*5.))));
   }
   rings.push(ring);
   if(j){
    const prev=rings[j-1];
    for(let s=0;s<n;s++){
     const p0=prev[s],p1=prev[(s+1)%n],c0=ring[s],c1=ring[(s+1)%n];
     quad(p0,p1,c1,c0);
    }
   }
  }
  // Rounded crown apex to avoid a flat disk top.
  const last=path[path.length-1],prevP=path[path.length-2];
  const [tx,ty,tz]=unit(last[0]-prevP[0],last[1]-prevP[1],last[2]-prevP[2]);
  const apex=vertex(shift(last,tx*.003,ty*.003,tz*.003),tint,k,.5,1,lums[lums.length-1]*.9);
  const topRing=rings[rings.length-1];
  for(let s=0;s<n;s++)index.push(topRing[s],topRing[(s+1)%n],apex);
 }
 // Legacy blade leaf (exact match to lacustrine-forms.js for untouched typha blades).
 function leaf(path,width,angle,turn,tint,k,crease=0,light=1){
  const ends=path.length-1;
  for(let j=0;j<=ends;j++){
   const f=j/ends,a=angle+turn*f,w=width[j],p=path[j];
   const intensity=light*(.78+.28*sqrt(f));
   const left=vertex(polar(p,a,-w),tint,k,-1,f,intensity);
   if(crease)vertex(shift(p,0,0,w*crease),tint,k,0,f,intensity*1.085);
   vertex(polar(p,a,w),tint,k,1,f,intensity*.918);
   if(!j)continue;
   if(crease){
    quad(left-3,left-2,left+1,left);
    quad(left-2,left-1,left+2,left+1);
   }else quad(left-2,left-1,left+1,left);
  }
 }
 function strip(p,a,r,h,w,drop,tint,k,detail,twist=.38){
  const b=a+PI/2-twist*.31;
  if(!detail){
   const c=polar(p,a,r,h-drop),m=polar(p,a,r*.35,h*.58-drop*.06);
   return leaf([p,m,c],[w*.39,w,.001],b,twist,tint,k);
  }
  const line=[p,polar(p,a,.118*r,h*.362),polar(p,a,.399*r,h*.715-.065*drop),
   polar(p,a,.743*r,h*.95-.38*drop),polar(p,a,r,h-drop)];
  leaf(line,[.53*w,w,.91*w,.52*w,.0007],b,twist,tint,k,-.32);
 }
 // Upward-wound spoon-cupped petal or sepal. Every quad winds strictly CCW
 // (+Z / cup-inward normal) so directional sun and waxy specular work properly.
 function cuppedPetal(origin,a,stations,widths,cups,lums,tint,k,twist=0){
  const n=stations.length;
  const rows=[];
  for(let j=0;j<n-1;j++){
   const f=j/(n-1),p=stations[j],w=widths[j],cup=cups[j];
   const prev=stations[max(0,j-1)],next=stations[min(n-1,j+1)];
   const [tx,ty,tz]=unit(next[0]-prev[0],next[1]-prev[1],next[2]-prev[2]);
   const ang=a+twist*f;
   // Left tangent (CCW from radial outward direction)
   const lx=-sin(ang),ly=cos(ang),lz=0;
   // Upward-inward cup normal: left x tangent -> points upward & inward
   const [nx,ny,nz]=unit(ly*tz-lz*ty,lz*tx-lx*tz,lx*ty-ly*tx);
   const lift=w*cup;
   const rPos=shift(p,-w*lx+lift*nx,-w*ly+lift*ny,-w*lz+lift*nz);
   const lPos=shift(p,w*lx+lift*nx,w*ly+lift*ny,w*lz+lift*nz);
   const mPos=p;
   const lum=lums[j];
   const iR=vertex(rPos,tint,k,-1,f,lum*.98);
   const iM=vertex(mPos,tint,k,0,f,lum);
   const iL=vertex(lPos,tint,k,1,f,lum*.98);
   rows.push([iR,iM,iL]);
   if(j){
    const prevRow=rows[j-1];
    // (R_curr - R_prev) x (M_prev - R_prev) = (+tangent) x (+left) = +cupNormal
    quad(prevRow[0],iR,iM,prevRow[1]);
    quad(prevRow[1],iM,iL,prevRow[2]);
   }
  }
  const tip=vertex(stations[n-1],tint,k,0,1,lums[n-1]);
  const last=rows[rows.length-1];
  index.push(last[0],tip,last[1]);
  index.push(last[1],tip,last[2]);
 }
 // Simpler 2-across cupped petal for LOD1/2 with strict +Z upward winding.
 function simplePetal(origin,a,stations,widths,lums,tint,k){
  const n=stations.length,rows=[];
  const lx=-sin(a),ly=cos(a);
  for(let j=0;j<n-1;j++){
   const f=j/(n-1),p=stations[j],w=widths[j],lum=lums[j];
   const iR=vertex(shift(p,-w*lx,-w*ly,w*.18),tint,k,-1,f,lum*.98);
   const iL=vertex(shift(p,w*lx,w*ly,w*.18),tint,k,1,f,lum*.98);
   rows.push([iR,iL]);
   if(j){
    const pr=rows[j-1];
    quad(pr[0],iR,iL,pr[1]);
   }
  }
  const tip=vertex(stations[n-1],tint,k,0,1,lums[n-1]);
  const last=rows[rows.length-1];
  index.push(last[0],tip,last[1]);
 }
 // Upward-wound slender stamen filament curving out/in with rounded golden anther.
 function stamen(p0,p1,p2,w0,w1,a,tintBase,tintTip,k){
  const lx=-sin(a),ly=cos(a);
  const r0=vertex(shift(p0,-w0*lx,-w0*ly,0),tintBase,k,-1,0,.78);
  const l0=vertex(shift(p0,w0*lx,w0*ly,0),tintBase,k,1,0,.78);
  const r1=vertex(shift(p1,-w1*lx,-w1*ly,0),tintTip,k,-1,.62,.98);
  const l1=vertex(shift(p1,w1*lx,w1*ly,0),tintTip,k,1,.62,.98);
  const tip=vertex(p2,tintTip,k,0,1,1.06);
  quad(r0,r1,l1,l0);
  index.push(r1,tip,l1);
 }
 return {vertex,quad,triangle,tube,spindle,leaf,strip,cuppedPetal,simplePetal,stamen,index,points,ink,surface};
}

const greens=[0x456a37,0x687e3d,0x889746,0x7c8e3f,0x808448,0x4f7739,0x4e6941];

// Typha (broadleaf/narrowleaf cattail): preserves the exact 14-blade sheaf and
// stem roots, while replacing the oversized uniform rod with botanically
// proportioned, softly tapered velvet spadices (1.8-2.6 cm real dia) and a
// slender dry male staminate spike above a subtle basal collar.
function buildTypha(g,lod){
 const full=lod===0,far=lod===2,rand=random(7747+5*79+116);
 for(let j=0;j<14;j++){
  const a=j*2.4+rand()*.416,r=.016+rand()*.116,h=.35+.513*rand();
  const origin=[r*cos(a),r*sin(a),-.074];
  const width=.013+.017*rand();
  const reach=.17+rand()*.26;
  const rise=h;
  const drop=.039+rand()**2*.251;
  const green=j%11===8?0xc4a669:greens[j%greens.length],twist=rand()-.48;
  if(far){
   if(j<7)g.triangle(polar(origin,a+1.57,-width*1.17),polar(origin,a+1.57,width*1.17),polar(origin,a,reach*.84,rise-drop*.53),green,0);
  }else if(full||j<10)g.strip(origin,a,reach,rise,width*(full?1:1.2),drop,green,0,full,twist);
 }
 for(let j=0;j<2;j++){
  const a=j*2.399+rand(),x=.021+rand()*.17,s=.114+rand()*.101;
  const foot=[x*cos(a),x*sin(a),-.083],h=.74+rand()*.274;
  // Slightly staggered ear lengths & slimmer botanical diameters per stem.
  const hub=polar(foot,a,s*.87,h+(j?.018:-.012));
  const earLen=j?.104:.126;
  const earR=j?.0108:.0124;
  const tip=polar(hub,a,s*.30,earLen);
  const green=j%2?0x8d994a:0x788537;
  const earColor=j?0x683c23:0x542e1b;
  if(far){
   g.triangle(polar(foot,a,.015),polar(foot,a,-.015),hub,green,1);
   g.leaf([hub,tip],[earR*1.25,earR*.82],a+1.077,.05,earColor,2);
   continue;
  }
  const joint=polar(foot,a,s*.39,h*.557);
  if(full){
   // Tapered 4-sided culm entering the subtle basal bract shoulder of the ear.
   g.tube([foot,joint,hub],[.0102,.0072,.0044],4,green,1,[.86,.95,.90]);
   // Curved 5-ring velvety cigar/spindle female spadix (7 radial sides + apex).
   const bow=j?-.0045:.005;
   const curve=t=>[
    hub[0]+(tip[0]-hub[0])*t+bow*sin(PI*t)*cos(a+.6),
    hub[1]+(tip[1]-hub[1])*t+bow*sin(PI*t)*sin(a+.6),
    hub[2]+(tip[2]-hub[2])*t
   ];
   const spine=[curve(0),curve(.09),curve(.50),curve(.91),curve(1)];
   const radii=[.0044,earR*.78,earR*1.01,earR*.72,.0030];
   const lums=[.66,.84,1.02,.88,.74];
   g.spindle(spine,radii,lums,7,earColor,2,.045,j*1.7+.4);
   // Slender 3-sided withered male staminate spike rising cleanly from the crown.
   const maleLen=j?.058:.074;
   const m1=polar(tip,a,s*.10,maleLen*.42);
   const m2=polar(tip,a+.14*(j?-1:1),s*.20,maleLen);
   g.tube([tip,m1,m2],[.0030,.0019,.0005],3,0xbfa062,3,[.84,1.02,.96]);
   // Delicate dry buff chaff/bract wisps at the base of the withered male spike.
   for(let c=0;c<2;c++){
    const ca=a+1.45+c*2.9+j*.6;
    const w0=step(tip,m1,.25+.35*c);
    const w1=polar(w0,ca,.011,.015+.008*c);
    g.leaf([w0,w1],[.0022,.0005],ca+1.5,.25,0xcab176,3,0,.95);
   }
  }else{
   // LOD1 (11-42m): tapered 4-sided spindle + slim male tip instead of fat pipe.
   g.leaf([foot,hub],[.011,.0055],a+1.57,.16,green,1);
   const spine=[hub,step(hub,tip,.15),step(hub,tip,.84),tip];
   const radii=[.0046,earR*.98,earR*.92,.0032];
   const lums=[.72,.98,.96,.78];
   g.spindle(spine,radii,lums,4,earColor,2,.02,j);
   const mEnd=polar(tip,a,s*.16,.056);
   g.leaf([tip,mEnd],[.0028,.0006],a+1.5,.1,0xbca064,3);
  }
 }
}

// Floating Nymphaea lily pad: smooth circular-heart outline with rounded basal
// sinus lobes, depressed central petiole umbilicus, gentle fleshy lamina wave,
// rolled-under water-kissing meniscus rim, and strict +Z upward normals.
// Exact same 88-vert / 140-tri budget as baseline at LOD0!
function buildPad(g,lod){
 const full=lod===0;
 const count=full?28:lod===1?16:8;
 const cx=-.012;
 // Center petiole umbilicus (subtle fleshy dimple).
 const center=g.vertex([cx,0,full?.0048:.0075],0x557337,5,0,0,.84);
 // Concentric rings: inner bowl, outer fleshy shoulder, and rolled-under
 // meniscus bevel dipping down to kiss the water surface (z=0.0012).
 const rings=full?[.42,.955,1.]:[1.];
 const stride=count+1;
 for(let k=0;k<rings.length;k++){
  const r=rings[k];
  const isRim=full&&k===rings.length-1;
  // Narrower, softer sinus opening; rounded lobe corners near ends of sweep.
  const open=.048+.058*r;
  for(let j=0;j<=count;j++){
   const s=j/count;
   const a=open+(tau-2*open)*s;
   // Smoothly round the basal sinus lobe tips instead of scissor-cut corners.
   const edgeDist=min(s,1-s);
   const lobeRound=1-.13*Math.exp(-edgeDist*16.)*r*r;
   const waveOutline=1+.022*cos(2*a+.35)+.018*sin(3*a-.55)+.011*cos(5*a+1.05);
   const w=.180*r*lobeRound*waveOutline;
   const x=cx+cos(a)*w;
   const y=1.015*sin(a)*w;
   // Fleshy height profile: rises softly from center dimple, gently undulates
   // across lamina, curls softly downward at the rolled outer meniscus skirt
   // and slightly tucks at the sinus lips so no razor-thin edge hovers in air.
   const sinusTuck=1-.32*Math.exp(-edgeDist*22.);
   let z;
   if(!full){
    z=.0075+.0022*sin(3*a+.45)+.0016*cos(2*a-.4);
   }else if(isRim){
    z=.0012;
   }else{
    const baseZ=k===0?.0078:.0102;
    const undul=(k===0?.0014:.0028)*sin(3*a+.45)+
     (k===0?.0010:.0020)*cos(2*a-.4)+
     (k===1?.0012*sin(5*a+.9):0);
    z=(baseZ+undul)*sinusTuck+.0018*(1-sinusTuck);
   }
   // Richer fleshy olive-green base; darker wet-lip tint on the rolled rim.
   const col=isRim?0x3f5d2d:k===1?0x587938:0x4e7134;
   const lum=isRim?.82:(.95+.045*sin(3*a+r*2.));
   const v=g.vertex([x,y,z],col,5,r*cos(a),r*sin(a),lum);
   if(j){
    if(k===0){
     // CCW: (center -> v-1 -> v) yields +Z upward normal.
     g.index.push(center,v-1,v);
    }else{
     // Strict CCW: (innerPrev -> outerPrev -> outerCurr -> innerCurr) = +Z / +radial!
     g.quad(v-stride-1,v-1,v,v-stride);
    }
   }
  }
 }
}

// Nymphaea water-lily blossom: water-sitting receptacle, 4 olive-bronze outer
// sepals, 3 whorls of spoon-cupped boat petals with verified +Z/inward normals,
// low amber stigmatic disc, and curving golden stamen crown.
function buildBloom(g,lod){
 const full=lod===0;
 const base=[0,0,.010];
 // Short submerged pedicel + water-hugging green receptacle.
 g.tube([[0,0,-.022],base],[.010,.015],full?6:4,0x556c34,1,[.75,.92]);

 // 4 sturdy olive-green outer sepals cradling the corolla right on the water.
 for(let i=0;i<4;i++){
  const a=i*PI*.5+.39;
  const r=.096*(.96+.05*sin(i*3.1));
  const s0=polar(base,a,.011,-.002);
  const s1=polar(base,a,r*.40,.005);
  const s2=polar(base,a,r*.78,.013);
  const s3=polar(base,a,r,.009);
  if(full){
   g.cuppedPetal(base,a,[s0,s1,s2,s3],[.007,.017,.013],[.22,.24,.18],[.74,.90,.96,.88],0x4b6431,1);
  }else{
   g.simplePetal(base,a,[s0,s2,s3],[.010,.016],[.78,.94,.88],0x4b6431,1);
  }
 }

 // 3 concentric whorls of spoon-cupped boat petals (2 whorls at LOD1/2).
 const whorls=full
  ?[
    {n:8,reach:.104,rise:.030,w:.022,cup:.26,curl:.00,off:.00,tint:0xf3d4d8,ao:.72},
    {n:8,reach:.084,rise:.052,w:.020,cup:.30,curl:.03,off:.39,tint:0xfae4e6,ao:.78},
    {n:6,reach:.056,rise:.064,w:.016,cup:.34,curl:.10,off:.21,tint:0xfff1e8,ao:.84},
   ]
  :[
    {n:7,reach:.102,rise:.032,w:.025,cup:.22,curl:.00,off:.00,tint:0xf3d4d8,ao:.76},
    {n:5,reach:.068,rise:.056,w:.021,cup:.26,curl:.04,off:.45,tint:0xffeae6,ao:.84},
   ];

 for(let wIdx=0;wIdx<whorls.length;wIdx++){
  const wh=whorls[wIdx];
  for(let i=0;i<wh.n;i++){
   const a=i*tau/wh.n+wh.off+.04*sin(i*5.3+wIdx*2.1);
   const r=wh.reach*(.955+.055*sin(i*7.1+wIdx*1.9));
   const h=wh.rise*(.94+.07*cos(i*4.7+wIdx));
   const z0=-.001+.0035*wIdx;
   const p0=polar(base,a,.009,z0);
   if(full){
    const p1=polar(base,a,r*.34,z0+h*.15);
    const p2=polar(base,a,r*.68,z0+h*.48);
    const p3=polar(base,a,r*.92,z0+h*.82);
    const p4=polar(base,a,r*(1-wh.curl),z0+h);
    const ws=[wh.w*.26,wh.w*.84,wh.w,wh.w*.64];
    const cs=[wh.cup*.7,wh.cup,wh.cup*.95,wh.cup*.6];
    const ls=[wh.ao*.86,wh.ao*1.04,.97,1.01,.99];
    g.cuppedPetal(base,a,[p0,p1,p2,p3,p4],ws,cs,ls,wh.tint,4,.045*sin(i*3.7+wIdx));
   }else{
    const p1=polar(base,a,r*.54,z0+h*.36);
    const p2=polar(base,a,r*(1-wh.curl),z0+h);
    g.simplePetal(base,a,[p0,p1,p2],[wh.w*.55,wh.w*.92],[wh.ao,.96,1.],wh.tint,4);
   }
  }
 }

 // Low golden-amber stigmatic disc (replaces the oversized yellow cone).
 const discN=full?8:5;
 const discTop=g.vertex(shift(base,0,0,.016),0xd98614,8,0,0,.92);
 const discRing=[];
 for(let s=0;s<discN;s++){
  const phi=tau*s/discN;
  const rad=full?.0145:.017;
  discRing.push(g.vertex(polar(base,phi,rad,.010),0xe89c1c,8,cos(phi),sin(phi),1.));
 }
 for(let s=0;s<discN;s++)g.index.push(discTop,discRing[s],discRing[(s+1)%discN]);

 // Delicate arching golden stamen crown in 2 phyllotaxis rings.
 if(full){
  for(let i=0;i<16;i++){
   const inner=i>=10;
   const a=i*2.39996;
   const r0=inner?.0095:.0135;
   const rMid=inner?.0175:.0255;
   const rTip=inner?.0145:.0295+.004*sin(i*5.1);
   const zTip=(inner?.033:.041)+.0045*cos(i*4.3);
   const p0=polar(base,a,r0,.008);
   const p1=polar(base,a,rMid,zTip*.62);
   const p2=polar(base,a,rTip,zTip);
   g.stamen(p0,p1,p2,.0023,.0027,a,0xe38f16,i%2?0xffc93b:0xf7b92c,8);
  }
 }else{
  for(let i=0;i<3;i++){
   const a=i*tau/3+.25;
   const p0=polar(base,a,.011,.010);
   const p1=polar(base,a,.022,.026);
   const p2=polar(base,a,.024,.034);
   g.stamen(p0,p1,p2,.0045,.0048,a,0xe38f16,0xffc636,8);
  }
 }
}

export function drawPadBlossomForm(kind,lod){
 if(kind==='typha'||kind==='pad'||kind==='bloom'){
  const g=drawing();
  if(kind==='typha')buildTypha(g,lod);
  else if(kind==='pad')buildPad(g,lod);
  else buildBloom(g,lod);
  return g;
 }
 return drawForm(kind,lod);
}
