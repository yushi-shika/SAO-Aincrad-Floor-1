// Pure per-root rock-clearance resolver for lacustrine and shore-bank vegetation.
// Resolves genuine 3D plant-vs-wet-stone triangle intersections by minimal radial
// relocation (or omission when boxed in), preserving perspective overlaps, RNG
// seeds, wildlife/aquatic beds, boat/bridge clearances, sightlines and LOD.
import {SHORE_STONES,SHORE_STONE_STRIDE} from './reed-roots-stones.js';

const {PI,sin,cos,abs,floor,min,max,sqrt,hypot,atan2,imul}=Math;
const tau=2*PI;
const fract=x=>x-floor(x);
const clamp=(x,a,b)=>max(a,min(b,x));
const smoothstep=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};

// Exact PRNG matching both groves.js and lacustrine-survey.js (splitmix32).
function splitmix32(seed){
 return ()=>{
  seed=seed+0x9e3779b9|0;
  let n=imul(seed^seed>>>16,0x7feb352d);
  n=imul(n^n>>>15,0x846ca68b);
  return ((n^n>>>16)>>>0)/4294967296;
 };
}

// Exact 55-vertex, 99-triangle unit mesh of groves.js fringe(4) fieldstone.
function buildFringe4Unit(){
 const rnd=splitmix32(33211+4*8696);
 const edges=9,shape=[];
 for(let j=0;j<edges;++j){
  const a=tau*(j+.243*(rnd()-.5))/edges;
  shape.push([a,.809+.153*rnd()+.071*cos(2*a),.151*(rnd()-.5)]);
 }
 const rings=[[-1.284,.894],[.062,1.04],[.391,.976],[.572,.937],[.871,.812],[.994,.546]];
 const pts=[],tris=[];
 for(let k=0;k<rings.length;k++){
  const [z,scale]=rings[k];
  for(let j=0;j<edges;j++){
   const [a,r,tilt]=shape[j],theta=a+.043*k+.091*(rnd()-.5);
   const scar=max(0.,cos(theta-.41)*1.51-.51);
   const notch=k===3?.153*scar:k===4?.022*scar:0.;
   const rad=(r+.068*(rnd()-.5))*(scale-notch);
   let px=rad*cos(theta),py=rad*sin(theta),pz=z+tilt+.097*(rnd()-.5);
   px+=.125*max(0,z);pz+=.172*px+.072*py;
   rnd(); // consume lum draw matching groves.js line 647
   pts.push(px,py,pz);
   const t=k*edges+j,b=k*edges+(j+1)%edges;
   if(k)tris.push(t-edges,b-edges,t,t,b-edges,b);
   if(k===rings.length-1)tris.push(t,b,edges*rings.length);
  }
 }
 pts.push(.183,.034,1.033);
 return {pts:new Float32Array(pts),tris:new Uint16Array(tris)};
}
const STONE_UNIT=buildFringe4Unit();

// Exact groves-stone.js mineralVertex deformation for fringe(4) / outcrops (pattern.z = -2).
export function buildStoneWorldMesh(x,y,z,angle,h,r,seed){
 const {pts,tris}=STONE_UNIT;
 const n=pts.length/3,verts=new Float32Array(pts.length);
 const c=cos(angle),s=sin(angle),phase=fract(seed)*6.283;
 const edgeCap=.937+.146/max(r,.041);
 let minX=Infinity,minY=Infinity,minZ=Infinity;
 let maxX=-Infinity,maxY=-Infinity,maxZ=-Infinity,maxRad=0;
 for(let i=0;i<n;i++){
  const sx=pts[i*3],sy=pts[i*3+1],sz=pts[i*3+2];
  let lx=c*sx-s*sy,ly=s*sx+c*sy,lz=sz;
  lx*=1.+.104*sin(phase+ly*2.1);
  ly*=1.+.104*cos(phase+lx*2.4);
  lz+=.093*(lx*sin(phase)+ly*cos(phase));
  const sc=min(1.,edgeCap/sqrt(max(.00001,lx*lx+ly*ly)));
  lx*=sc;ly*=sc;
  const wx=x+lx*r,wy=y+ly*r,wz=z+lz*h;
  verts[i*3]=wx;verts[i*3+1]=wy;verts[i*3+2]=wz;
  if(wx<minX)minX=wx;if(wx>maxX)maxX=wx;
  if(wy<minY)minY=wy;if(wy>maxY)maxY=wy;
  if(wz<minZ)minZ=wz;if(wz>maxZ)maxZ=wz;
  const rd=hypot(wx-x,wy-y);
  if(rd>maxRad)maxRad=rd;
 }
 return {x,y,z,angle,h,r,seed,verts,tris,minX,minY,minZ,maxX,maxY,maxZ,maxRad};
}

// Highest rock triangle Z at world (x, y), or -Infinity outside the rock footprint.
export function stoneTopZ(stone,x,y){
 if(x<stone.minX||x>stone.maxX||y<stone.minY||y>stone.maxY)return -Infinity;
 const v=stone.verts,idx=stone.tris;
 let top=-Infinity;
 for(let i=0;i<idx.length;i+=3){
  const A=idx[i]*3,B=idx[i+1]*3,C=idx[i+2]*3;
  const ax=v[A],ay=v[A+1],az=v[A+2];
  const bx=v[B]-ax,by=v[B+1]-ay,bz=v[B+2]-az;
  const cx=v[C]-ax,cy=v[C+1]-ay,cz=v[C+2]-az;
  const det=bx*cy-by*cx;
  if(abs(det)<1e-12)continue;
  const rx=x-ax,ry=y-ay;
  const u=(cy*rx-cx*ry)/det;
  if(u<-1e-6||u>1+1e-6)continue;
  const w=(bx*ry-by*rx)/det;
  if(w<-1e-6||u+w>1+1e-6)continue;
  const z=az+bz*u+cz*w;
  if(z>top)top=z;
 }
 return top;
}

// Segment vs stone 99-triangle mesh intersection (Moller-Trumbore).
export function segHitsStone(stone,p0x,p0y,p0z,p1x,p1y,p1z){
 const x0=min(p0x,p1x),x1=max(p0x,p1x);
 const y0=min(p0y,p1y),y1=max(p0y,p1y);
 const z0=min(p0z,p1z),z1=max(p0z,p1z);
 if(x1<stone.minX||x0>stone.maxX||y1<stone.minY||y0>stone.maxY||z1<stone.minZ||z0>stone.maxZ)return false;
 const dx=p1x-p0x,dy=p1y-p0y,dz=p1z-p0z;
 const v=stone.verts,idx=stone.tris;
 for(let i=0;i<idx.length;i+=3){
  const A=idx[i]*3,B=idx[i+1]*3,C=idx[i+2]*3;
  const e1x=v[B]-v[A],e1y=v[B+1]-v[A+1],e1z=v[B+2]-v[A+2];
  const e2x=v[C]-v[A],e2y=v[C+1]-v[A+1],e2z=v[C+2]-v[A+2];
  const hx=dy*e2z-dz*e2y,hy=dz*e2x-dx*e2z,hz=dx*e2y-dy*e2x;
  const det=e1x*hx+e1y*hy+e1z*hz;
  if(abs(det)<1e-10)continue;
  const inv=1/det;
  const sx=p0x-v[A],sy=p0y-v[A+1],sz=p0z-v[A+2];
  const u=inv*(sx*hx+sy*hy+sz*hz);
  if(u<-1e-6||u>1+1e-6)continue;
  const qx=sy*e1z-sz*e1y,qy=sz*e1x-sx*e1z,qz=sx*e1y-sy*e1x;
  const w=inv*(dx*qx+dy*qy+dz*qz);
  if(w<-1e-6||u+w>1+1e-6)continue;
  const t=inv*(e2x*qx+e2y*qy+e2z*qz);
  if(t>=0&&t<=1)return true;
 }
 return false;
}

// Spatial hash (4 m grid) with lazy exact rock-mesh construction.
export function createStoneIndex(packed=SHORE_STONES,stride=SHORE_STONE_STRIDE){
 const grid=new Map(),cell=4;
 const count=floor(packed.length/stride);
 const meshes=new Array(count);
 for(let i=0;i<count;i++){
  const o=i*stride,x=packed[o],y=packed[o+1],r=packed[o+5];
  const bound=r*1.18+.18;
  const x0=floor((x-bound)/cell),x1=floor((x+bound)/cell);
  const y0=floor((y-bound)/cell),y1=floor((y+bound)/cell);
  for(let gx=x0;gx<=x1;gx++)for(let gy=y0;gy<=y1;gy++){
   const k=gx*65536+gy;
   let list=grid.get(k);
   if(!list)grid.set(k,list=[]);
   list.push(i);
  }
 }
 function getMesh(i){
  let m=meshes[i];
  if(!m){
   const o=i*stride;
   m=meshes[i]=buildStoneWorldMesh(packed[o],packed[o+1],packed[o+2],packed[o+3],packed[o+4],packed[o+5],packed[o+6]);
  }
  return m;
 }
 function query(x,y,rad,out=[]){
  out.length=0;
  const x0=floor((x-rad)/cell),x1=floor((x+rad)/cell);
  const y0=floor((y-rad)/cell),y1=floor((y+rad)/cell);
  let seen=null;
  for(let gx=x0;gx<=x1;gx++)for(let gy=y0;gy<=y1;gy++){
   const list=grid.get(gx*65536+gy);
   if(!list)continue;
   for(let j=0;j<list.length;j++){
    const idx=list[j];
    if(seen){if(seen.has(idx))continue;seen.add(idx)}
    else if(out.length>0){seen=new Set();for(let q=0;q<out.length;q++)seen.add(out[q]._i);if(seen.has(idx))continue;seen.add(idx)}
    const o=idx*stride,rr=packed[o+5]*1.18+.18+rad;
    const dx=x-packed[o],dy=y-packed[o+1];
    if(dx*dx+dy*dy>rr*rr)continue;
    const m=getMesh(idx);m._i=idx;
    out.push(m);
   }
  }
  return out;
 }
 return {count,query,getMesh};
}

let defaultIndex=null;
export function getDefaultStoneIndex(){
 return defaultIndex||(defaultIndex=createStoneIndex(SHORE_STONES,SHORE_STONE_STRIDE));
}

// --- Exact plant local-space geometry probes (matching lacustrine-forms.js & groves.js LOD 0) ---
const polar=(p,a,r,z=0)=>[p[0]+r*cos(a),p[1]+r*sin(a),p[2]+z];
const lerp3=(p,q,t)=>[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t,p[2]+(q[2]-p[2])*t];
const shift3=(p,dx,dy,dz)=>[p[0]+dx,p[1]+dy,p[2]+dz];
const norm3=(x,y,z)=>{const r=1/(hypot(x,y,z)||1);return [x*r,y*r,z*r]};

const littoralProbeCache=new Map();
function getLittoralLocalProbes(kind){
 let cached=littoralProbeCache.get(kind);
 if(cached)return cached;
 const pts=[],segs=[];
 let maxR=0;
 const addPt=p=>{pts.push(p[0],p[1],p[2]);const r=hypot(p[0],p[1]);if(r>maxR)maxR=r};
 const addSeg=(a,b)=>{segs.push(a[0],a[1],a[2],b[0],b[1],b[2]);addPt(a);addPt(b)};
 const addStrip=(p,a,r,h,w,drop,twist=.38)=>{
  const b=a+PI/2-twist*.31;
  const line=[p,polar(p,a,.118*r,h*.362),polar(p,a,.399*r,h*.715-.065*drop),
   polar(p,a,.743*r,h*.95-.38*drop),polar(p,a,r,h-drop)];
  const ws=[.53*w,w,.91*w,.52*w,.0007];
  for(let j=0;j<line.length;j++){
   const f=j/4,ang=b+twist*f,q=line[j],ww=ws[j];
   if(j)addSeg(line[j-1],q);
   if(ww>.005){addPt(polar(q,ang,-ww));addPt(polar(q,ang,ww))}
  }
 };
 const addTube=(path,radii)=>{
  for(let j=0;j<path.length;j++){
   const p=path[j],r=radii[j];
   if(j)addSeg(path[j-1],p);
   if(r>=.005){
    addPt([p[0]+r,p[1],p[2]]);addPt([p[0]-r,p[1],p[2]]);
    addPt([p[0],p[1]+r,p[2]]);addPt([p[0],p[1]-r,p[2]]);
    addPt([p[0],p[1],p[2]-r]);addPt([p[0],p[1],p[2]+r]);
   }
  }
 };
 addPt([0,0,0]);
 if(kind==='typha'||kind==='plume'||kind==='sedge'||kind==='flag'||kind==='iris'){
  const rand=splitmix32(7747+kind.length*79+kind.charCodeAt(0));
  const typha=kind==='typha',umbel=kind==='sedge',low=kind==='flag'||kind==='iris';
  const blades=low?16:umbel?9:typha?14:12;
  for(let j=0;j<blades;j++){
   const a=j*2.4+rand()*.416,r=.016+rand()*.116,h=(low?.047:.35)+.513*rand();
   const origin=[r*cos(a),r*sin(a),-.074];
   const width=(.013+.017*rand())*(low?1.18:1);
   const reach=(.17+rand()*.26)*(low?1.13:1);
   const rise=(low?.39+h:h)*(umbel?.579:1);
   const drop=(low?.11:.039)+rand()**2*.251;
   const twist=rand()-.48;
   addStrip(origin,a,reach,rise,width,drop,twist);
  }
  if(!low){
   for(let j=0;j<(umbel?3:typha?2:4);j++){
    const a=j*2.399+rand(),x=.021+rand()*.17,s=.114+rand()*.101;
    const foot=[x*cos(a),x*sin(a),-.083],h=.74+rand()*.274;
    const hub=polar(foot,a,s*(umbel?.94:.87),h);
    const tip=polar(hub,a,s*.44,.151);
    const joint=polar(foot,a,s*.39,h*.557);
    const seeds=Array.from({length:umbel?42:typha?0:13},rand);
    addTube([foot,joint,hub],[.012,.009,.006]);
    addSeg(hub,tip);
    if(umbel){
     for(let i=0;i<21;i++){
      const phi=i*2.399+.73*j,d=.081+.126*seeds[2*i],pitch=.143*seeds[2*i+1];
      const end=polar(hub,phi,d,pitch-.071);
      addPt(end);
      if(i%2)addPt(polar(end,phi,.053,.021));
     }
     for(let i=0;i<5;i++)addStrip(hub,i*1.257+.191,.268,.061,.011,.107);
    }else if(typha){
     addTube([hub,tip],[.023,.022]);
    }else{
     const top=polar(tip,a,.124,.045);
     addSeg(tip,top);
     addStrip(joint,a+.9,.34,.263,.017,.126);
     for(let i=0;i<13;i++){
      const theta=i*2.399+a,v=i/14,p=lerp3(hub,top,v*.91);
      const q=polar(p,theta,.052*(1-v*.79),.059+.041*seeds[i]);
      const end=polar(q,a,.043,.016-.045*v);
      addPt(polar(end,theta,.046,.019));
     }
    }
   }
  }
  if(kind==='iris'){
   for(let m=0;m<3;m++){
    const a=2.399*m,base=[.095*cos(a),.095*sin(a),-.04];
    const c=polar(base,a,.115,[.91,.726,.804][m]);
    addSeg(base,c);
    for(let i=0;i<3;i++){
     const phi=a+tau*i/3;
     addPt(polar(c,phi,.094,-.009));
     addPt(polar(c,phi+1.08,.019,.096));
    }
   }
  }
 }else if(kind==='snag'){
  const axis=[[-.24,.06,-.071],[-.067,.014,.14],[.17,.073,.185],[.544,.049,.114],
   [.843,-.047,.121],[1.327,-.118,.027],[1.612,-.203,-.122]];
  addTube(axis,[.098,.139,.122,.101,.081,.058,.028]);
  addTube([axis[2],[.194,.108,.253],[.301,.126,.298]],[.096,.071,.061]);
  const knots=[
   [[-.04,.016,.13],[-.28,.24,.081],[-.49,.29,.048],[-.62,.51,-.069]],
   [[-.1,.014,.081],[-.33,-.11,.143],[-.471,-.234,.092],[-.584,-.29,-.069]],
   [[.112,.04,.159],[.147,-.233,.133],[.337,-.391,.017],[.33,-.527,-.061]],
   [[.067,.112,.146],[-.172,.373,.173],[-.145,.523,.076],[-.24,.708,-.027]],
   [[.513,.022,.113],[.696,.284,.154],[.943,.411,.107],[1.127,.438,.047]],
   [[.791,-.05,.106],[.977,-.151,.221],[1.009,-.242,.243],[1.141,-.321,.233]],
   [[1.316,-.115,.026],[1.386,.092,.143],[1.434,.144,.213],[1.542,.094,.256]]
  ];
  const kw=[.067,.045,.061,.036,.039,.026,.021];
  for(let j=0;j<knots.length;j++){
   const arr=knots[j],w=kw[j];
   addTube(arr,[w,w*.682,w*.391,w*.072]);
   for(const s of [-1,1]){
    const a=arr[s===1?2:1],b=shift3(a,.019*s,.079*s,.047*s),c=shift3(b,.117,.083*s,-.109);
    addSeg(a,b);addSeg(b,c);
   }
  }
 }else if(kind==='litter'){
  const rand=splitmix32(3134);
  for(let j=0;j<8;j++){
   const x=rand()-.5,y=(rand()-.5)*.29,p=[x,y,.009+.007*rand()],a=rand()-.5;
   if(j%3===0){
    const end=polar(p,a,.22+rand()*.259,.004);
    const m=shift3(lerp3(p,end,.62),.001,.026,.003);
    const sp=polar(m,a+.56,.127,.022);
    addTube([p,m,end],[.008,.006,.002]);
    addTube([m,sp],[.005,.001]);
   }else{
    const theta=j*2.399,r=.067+rand()*.101;
    const p1=polar(p,theta,r*.28,.01),p2=polar(p,theta,r*.75,.006),p3=polar(p,theta,r,.012);
    addSeg(p,p1);addSeg(p1,p2);addSeg(p2,p3);
    addPt(polar(p1,theta+1.55,.029));addPt(polar(p1,theta+1.55,-.029));
    addPt(polar(p2,theta+1.61,.018));addPt(polar(p2,theta+1.61,-.018));
   }
  }
  addPt([.141,-.067,.026]);
  for(let j=0;j<=4;j++){
   const r=j/4,a=tau*(r-.5)*.42;
   addPt([.18+.031*cos(a),-.067+.027*sin(a),.014+.007*sin(PI*r)]);
  }
 }else if(kind==='willow'){
  const rand=splitmix32(601441);
  const knot=[0,0,.063];
  addTube([[0,0,-.08],knot,[.011,-.047,.172]],[.114,.103,.051]);
  for(let i=0;i<6;i++){
   const a=i*2.399,r=.11+.017*i;
   const head=polar(knot,a,.071,.027),bend=polar(head,a+.491,r*.67,-.024),end=polar(bend,a-.31,r,-.14);
   addTube([knot,head,bend,end],[.047,.032,.018,.003]);
   addSeg(bend,polar(bend,a+1.31,.081,-.071));
  }
  for(let j=0;j<5;j++){
   const a=(j-2)*.721+.52*rand()-.18,r=.476+.454*rand(),h=[.624,.47,.689,.368,.47][j]+.397*rand();
   const foot=[.033*cos(a),.043*sin(a),-.037];
   const bend=polar(foot,a+.52,.171*r,(.231+.053*j)*h),joint=polar(foot,a-.19,.465*r,.88*h);
   const tip=polar(foot,a,r,h-.134*rand());
   addTube([foot,bend,joint,tip],[.031,.021,.011,.004]);
   if(j%2===0){
    const side=polar(bend,a+1.17,.141,.196),crown=polar(side,a+1.57,.096,.073);
    addSeg(bend,side);addSeg(side,crown);
    for(let i=0;i<10;i++){
     const p=i<6?lerp3(bend,side,.391+.1*i):lerp3(side,crown,.25*(i-6));
     const theta=i*2.39+j,lr=.116+.063*abs(sin(i*4.7));
     addSeg(p,polar(p,theta+.27,lr,.019+.067*cos(i*2.8)));
    }
   }
   for(let m=0;m<6;m++){
    const sign=m%2===1?1:-1,spread=.601+rand()*.65,dir=a+sign*spread,run=.206+rand()*.269;
    const start=m<3?lerp3(bend,joint,.149+m*.341):lerp3(joint,tip,.126+.39*(m-3));
    const knuckle=polar(start,dir,run*.37,.072+.118*rand());
    const twig=polar(knuckle,dir+.19*sign,run*.38,.035+.099*rand());
    const end=polar(twig,dir+.41*sign,run*.24,-.246+.242*rand());
    addSeg(start,knuckle);addSeg(knuckle,twig);addSeg(twig,end);
    for(let i=0;i<12;i++){
     const f=i/12,s=i%2?1:-1;
     const p=f<.21?lerp3(start,knuckle,.26+f*3.47):f<.59?lerp3(knuckle,twig,(f-.21)/.38):lerp3(twig,end,(f-.59)/.41);
     const yaw=dir+.28*sign+(.91+.38*sin(i*6.7+j))*s;
     const size=.127+.088*abs(sin(i*1.27+.28*m));
     const droop=.159*f+.081*cos(m+i*2.7);
     const finish=polar(p,yaw+.18*s,size,-droop);
     const mid=polar(p,yaw,size*.513,.017-.25*droop);
     addSeg(p,mid);addSeg(mid,finish);
     addPt(polar(mid,yaw+1.46,.028));addPt(polar(mid,yaw+1.46,-.028));
    }
   }
  }
 }else if(kind==='pad'){
  for(let j=0;j<=16;j++){
   const a=.134+(tau-.268)*j/16;
   const w=.185*(1+.026*cos(9*a)+.022*sin(6*a)+.058*cos(3*a));
   const z=.016+.017*(.82+.26*cos(5*a)+.28*sin(7*a)+.38*cos(a));
   addPt([-.021+cos(a)*w,1.025*sin(a)*w,z]);
  }
 }else if(kind==='bloom'){
  for(let j=0;j<10;j++){
   const a=j*tau/10,r=.123*(.954+.071*sin(11*a));
   addPt([r*cos(a),r*sin(a),.034+.029*(.93+.08*sin(j))]);
  }
  addPt([0,0,-.014]);
 }
 cached={pts:new Float32Array(pts),segs:new Float32Array(segs),maxR};
 littoralProbeCache.set(kind,cached);
 return cached;
}

const grovesProbeCache=new Map();
function getGrovesLocalProbes(type){
 let cached=grovesProbeCache.get(type);
 if(cached)return cached;
 const pts=[],segs=[];
 let maxR=0;
 const addPt=p=>{pts.push(p[0],p[1],p[2]);const r=hypot(p[0],p[1]);if(r>maxR)maxR=r};
 const addSeg=(a,b)=>{segs.push(a[0],a[1],a[2],b[0],b[1],b[2]);addPt(a);addPt(b)};
 const addCard=(root,axis,span)=>{
  const c0=[root[0]-.5*span[0],root[1]-.5*span[1],root[2]-.5*span[2]];
  const c1=[root[0]+.5*span[0],root[1]+.5*span[1],root[2]+.5*span[2]];
  const c2=[c0[0]+axis[0],c0[1]+axis[1],c0[2]+axis[2]];
  const c3=[c1[0]+axis[0],c1[1]+axis[1],c1[2]+axis[2]];
  addSeg(c0,c1);addSeg(c1,c3);addSeg(c3,c2);addSeg(c2,c0);addSeg(c0,c3);
 };
 addPt([0,0,0]);
 if(type===6){
  const rnd=splitmix32(1435+6*359);
  for(let j=0;j<5;j++){
   const a=j*2.4+.34*rnd();
   addCard([.28*cos(a),.28*sin(a),-.14],[.27*cos(a),.27*sin(a),.83+.25*rnd()],[-sin(a)*1.05,cos(a)*1.05,.02]);
   const start=[.31*cos(a),.31*sin(a),-.15];
   const tip=[.52*cos(a),.52*sin(a),.69+.234*rnd()];
   const ear=lerp3(tip,start,-.127);
   addSeg(start,tip);addSeg(tip,ear);
   addPt(polar(start,a+PI*.5,.014));addPt(polar(start,a-PI*.5,.014));
  }
 }else if(type===8){
  const rnd=splitmix32(1435+8*359);
  for(let j=0;j<3;j++){
   const a=j*2.399;
   const start=[.237*cos(a),.237*sin(a),-.051];
   const tip=[.441*cos(a),.441*sin(a),.736+.332*rnd()];
   addSeg(start,tip);
   addPt([start[0]+.015,start[1],start[2]]);addPt([start[0]-.015,start[1],start[2]]);
   addPt([start[0],start[1]+.015,start[2]]);addPt([start[0],start[1]-.015,start[2]]);
   addPt([tip[0]+.008,tip[1],tip[2]]);addPt([tip[0]-.008,tip[1],tip[2]]);
   addPt([tip[0],tip[1]+.008,tip[2]]);addPt([tip[0],tip[1]-.008,tip[2]]);
   for(let i=0;i<17;i++){
    const u=i/17,phi=i*2.399,bud=i>=5;
    const p=lerp3(start,tip,.139+.867*sqrt(u));
    const h=bud?.124-.068*u:.267,r=bud?.063-.031*u:.079;
    const mid=[p[0]+.69*h*cos(phi),p[1]+.69*h*sin(phi),p[2]+.413*h];
    const end=[p[0]+h*cos(phi),p[1]+h*sin(phi),p[2]+(bud?.88:.38)*h];
    const spx=-sin(phi)*r,spy=cos(phi)*r;
    const m0=[mid[0]+spx,mid[1]+spy,mid[2]],m1=[mid[0]-spx,mid[1]-spy,mid[2]];
    addSeg(p,end);addSeg(m0,m1);addSeg(m0,end);addSeg(m1,end);
    if(bud){
     const n=[.76*cos(phi),.76*sin(phi),.653];
     addPt([mid[0]-.75*r*n[0],mid[1]-.75*r*n[1],mid[2]-.75*r*n[2]]);
    }
   }
  }
 }else if(type===5){
  const rnd=splitmix32(483231);
  for(let j=0;j<5;j++){
   const a=2.399*j;
   const br=.24+.42*rnd(),bh=.625+.461*rnd(),fr=.395*rnd();
   const foot=[fr*cos(a),fr*sin(a),-.035],bud=[br*cos(a),br*sin(a),bh];
   addSeg(foot,bud);
   addPt(polar(foot,a+PI*.5,.015));addPt(polar(foot,a-PI*.5,.015));
   const nr=.33+.49*rnd(),nrm=norm3(nr*cos(a),nr*sin(a),.73);
   // right = (0,0,1) x nrm, up = nrm x right
   const right=norm3(-nrm[1],nrm[0],0);
   const up=[nrm[1]*right[2]-nrm[2]*right[1],nrm[2]*right[0]-nrm[0]*right[2],nrm[0]*right[1]-nrm[1]*right[0]];
   const radius=.102+.061*rnd(),petals=7+j%2;
   const spot=(th,rr,hh)=>[
    bud[0]+rr*radius*(right[0]*cos(th)+up[0]*sin(th))+hh*radius*nrm[0],
    bud[1]+rr*radius*(right[1]*cos(th)+up[1]*sin(th))+hh*radius*nrm[1],
    bud[2]+rr*radius*(right[2]*cos(th)+up[2]*sin(th))+hh*radius*nrm[2]
   ];
   for(let i=0;i<petals;i++){
    const t=(i+.092*rnd())*tau/petals,reach=.887+.176*rnd(),fold=.149+.212*rnd();
    rnd();rnd();rnd();
    const lip=spot(t-.224,reach,fold),side=spot(t+.225,reach+.038,fold+.013);
    addSeg(bud,lip);addSeg(bud,side);addSeg(lip,side);
   }
   for(let i=0;i<6;i++)rnd();
  }
 }else if(type===7){
  const rnd=splitmix32(1435+7*359);
  for(let i=0;i<8;i++){
   const a=2.399*i,h=.49+.56*rnd(),r=.58+.43*rnd();
   const base=[.031*cos(a),.031*sin(a),-.051];
   const bend=[.44*r*cos(a),.44*r*sin(a),h*.82];
   const tip=[r*cos(a),r*sin(a),h*.62];
   const sw=.449+.116*rnd(),sx=-sin(a)*sw*.5,sy=cos(a)*sw*.5;
   const b0=[base[0]-sx,base[1]-sy,base[2]],b1=[base[0]+sx,base[1]+sy,base[2]];
   const m0=[bend[0]-sx,bend[1]-sy,bend[2]],m1=[bend[0]+sx,bend[1]+sy,bend[2]];
   const t0=[tip[0]-sx,tip[1]-sy,tip[2]],t1=[tip[0]+sx,tip[1]+sy,tip[2]];
   addSeg(b0,m0);addSeg(b1,m1);addSeg(m0,t0);addSeg(m1,t1);addSeg(b0,b1);addSeg(m0,m1);addSeg(t0,t1);
  }
 }else if(type===3){
  const rnd=splitmix32(33211+3*8696);
  for(let j=0;j<8;j++){
   const a=j*2.4;
   const fr=.263*rnd(),ar=.06+.37*rnd(),ah=.873+.44*rnd();
   const sw=1.2+.7*rnd(),sz=.2*(rnd()-.5);rnd();
   addCard([fr*cos(a),fr*sin(a),-.078],[2*ar*cos(a),2*ar*sin(a),ah],[-sin(a)*sw,cos(a)*sw,sz]);
  }
 }else{
  // Grass / sedge / oat tufts (0,1,2,12,13,14,15): root-core probes so outer
  // blades still hug stone bases naturally, while no root sits inside a stone.
  for(let j=0;j<6;j++){
   const a=tau*j/6;
   addPt([.24*cos(a),.24*sin(a),0]);
  }
  addPt([0,0,.04]);
 }
 cached={pts:new Float32Array(pts),segs:new Float32Array(segs),maxR};
 grovesProbeCache.set(type,cached);
 return cached;
}

// Transform one lacustrine local point matching lacustrine-light.js lakeVertex at t=0.
function xformLittoral(kind,lx,ly,lz,x,y,z,c,s,w,h,age,L,gx,gy,phase,out){
 let qx=lx*w,qy=ly*w,qz=lz*h;
 if(kind==='snag'){
  const side=age>.53?-1:1;qy*=side;
  qy+=.22*(age-.5)*sin(4.7*qx)+.079*sin(phase*tau+2.6*qx);
  qz+=.041*sin(4.81*qx+phase*tau)-.015;
 }else if(kind==='willow'){
  const side=age>.57?-1:1;qy*=side;
  const stretch=smoothstep(.09,.81,qz);
  qz+=stretch*(.088*sin(phase*tau+4.08*qx+3.1*qy)+.127*qy*(age-.5));
  qy+=stretch*.161*sin(1.92*qz+phase*tau);
 }else if(kind==='bloom'){
  const bud=smoothstep(.739,.993,phase);
  qz+=hypot(qx,qy)*bud*.74;
  qx*=1-.57*bud;qy*=1-.57*bud;
 }
 const rx=c*qx-s*qy,ry=s*qx+c*qy;
 qx=rx;qy=ry;
 if(kind==='snag')qz+=.65*(qx*gx+qy*gy);
 else if(kind==='litter'){
  qx+=.057*cos(phase*tau+6.7*qy);
  qy+=.057*sin(phase*tau+3.57*qx);
  qz+=max(qx*gx+qy*gy,L-z)-.003+.008*sin(7.81*qx+phase*tau);
 }else if(kind==='willow'){
  const flex=smoothstep(.01,.937,qz);
  qz+=clamp(gx*qx+gy*qy,-.043,.091)*(1-flex);
 }
 out[0]=x+qx;out[1]=y+qy;out[2]=z+qz;
}

// Check if a littoral instance intersects any stone in `stones`.
function littoralStoneHit(stones,kind,x,y,z,angle,w,h,age,L,gx,gy,phase,padZ=.012){
 if(!stones.length)return null;
 const probes=getLittoralLocalProbes(kind);
 const rad=probes.maxR*w+(kind==='litter'?.12:kind==='willow'?.25:.12);
 const c=cos(angle),s=sin(angle);
 const p0=[0,0,0],p1=[0,0,0];
 let closest=null,bestD2=Infinity;
 for(let si=0;si<stones.length;si++){
  const st=stones[si];
  const dx=x-st.x,dy=y-st.y,d2=dx*dx+dy*dy;
  const bound=st.maxRad+rad;
  if(d2>bound*bound)continue;
  let hit=false;
  const pts=probes.pts;
  for(let i=0;i<pts.length;i+=3){
   xformLittoral(kind,pts[i],pts[i+1],pts[i+2],x,y,z,c,s,w,h,age,L,gx,gy,phase,p0);
   if(p0[2]>st.maxZ+padZ||p0[2]<st.minZ-padZ)continue;
   if(stoneTopZ(st,p0[0],p0[1])>p0[2]-padZ){hit=true;break}
  }
  if(!hit){
   const segs=probes.segs;
   for(let i=0;i<segs.length;i+=6){
    xformLittoral(kind,segs[i],segs[i+1],segs[i+2],x,y,z,c,s,w,h,age,L,gx,gy,phase,p0);
    xformLittoral(kind,segs[i+3],segs[i+4],segs[i+5],x,y,z,c,s,w,h,age,L,gx,gy,phase,p1);
    if(segHitsStone(st,p0[0],p0[1],p0[2],p1[0],p1[1],p1[2])){hit=true;break}
   }
  }
  if(hit&&d2<bestD2){bestD2=d2;closest=st}
 }
 return closest;
}

// Check if a groves plant intersects any stone in `stones`.
function grovesStoneHit(stones,type,x,y,z,angle,h,r,riseX,riseY,padZ=.012){
 if(!stones.length)return null;
 const probes=getGrovesLocalProbes(type);
 const strict=type===6||type===8||type===5||type===3||type===7;
 const rad=(strict?probes.maxR:.3)*r+.1;
 const c=cos(angle),s=sin(angle);
 const hasSlope=riseX!==0||riseY!==0;
 let closest=null,bestD2=Infinity;
 for(let si=0;si<stones.length;si++){
  const st=stones[si];
  const dx=x-st.x,dy=y-st.y,d2=dx*dx+dy*dy;
  const bound=st.maxRad+rad;
  if(d2>bound*bound)continue;
  let hit=false;
  const pts=probes.pts;
  for(let i=0;i<pts.length;i+=3){
   const px=pts[i]*r,py=pts[i+1]*r,pz=pts[i+2];
   const qx=c*px-s*py,qy=s*px+c*py;
   let qz=pz*h;
   if(hasSlope)qz+=(riseX*qx+riseY*qy)*(1-smoothstep(.018,.917,pz));
   const wx=x+qx,wy=y+qy,wz=z+qz;
   if(wz>st.maxZ+padZ||wz<st.minZ-padZ)continue;
   if(stoneTopZ(st,wx,wy)>wz-(strict?padZ:.004)){hit=true;break}
  }
  if(!hit&&strict){
   const segs=probes.segs;
   for(let i=0;i<segs.length;i+=6){
    const p0x=segs[i]*r,p0y=segs[i+1]*r,p0z=segs[i+2];
    const q0x=c*p0x-s*p0y,q0y=s*p0x+c*p0y;
    let q0z=p0z*h;
    if(hasSlope)q0z+=(riseX*q0x+riseY*q0y)*(1-smoothstep(.018,.917,p0z));
    const p1x=segs[i+3]*r,p1y=segs[i+4]*r,p1z=segs[i+5];
    const q1x=c*p1x-s*p1y,q1y=s*p1x+c*p1y;
    let q1z=p1z*h;
    if(hasSlope)q1z+=(riseX*q1x+riseY*q1y)*(1-smoothstep(.018,.917,p1z));
    if(segHitsStone(st,x+q0x,y+q0y,z+q0z,x+q1x,y+q1y,z+q1z)){hit=true;break}
   }
  }
  if(hit&&d2<bestD2){bestD2=d2;closest=st}
 }
 return closest;
}

const SEARCH_RINGS=[.18,.32,.48,.66,.86,1.08,1.34,1.62];
const SEARCH_ANGLES=[0,.5236,-.5236,1.0472,-1.0472,1.5708,-1.5708,2.0944,-2.0944,2.618,-2.618,PI];
const NON_PHYSICAL=new Set(['motes','darter','rings','fry']);
const FLOATING=new Set(['pad','bloom']);

function littoralConstraints(kind,w){
 switch(kind){
  case 'willow':return {margin:w*1.52,dMin:.001,dMax:.076,ratio:1};
  case 'snag':return {margin:w*1.68,dMin:-.17,dMax:.086,ratio:1};
  case 'litter':return {margin:w*.94,dMin:-.17,dMax:.086,ratio:1};
  case 'pad':case 'bloom':return {margin:.33,dMin:.056,dMax:1.52,ratio:99};
  case 'iris':return {margin:.60,dMin:-.058,dMax:.323,ratio:.51};
  case 'flag':return {margin:.65,dMin:-.045,dMax:.71,ratio:.55};
  default:return {margin:.65,dMin:-.045,dMax:.71,ratio:.55};
 }
}

/**
 * Pure per-root resolver for S/lacustrine-survey.js sample().
 * Returns {x, y, z, gx, gy, status, shift} or null if boxed in and must be omitted.
 */
export function resolveLittoralRoot({
 kind,x,y,z,angle,w,h,age,L,gx=0,gy=0,phase=0,slope=false,
 world,clear,space,stones=getDefaultStoneIndex()
}){
 if(NON_PHYSICAL.has(kind))return {x,y,z,gx,gy,status:'ok',shift:0};
 const probes=getLittoralLocalProbes(kind);
 const probeRad=probes.maxR*w+(kind==='litter'?.14:kind==='willow'?.28:.14);
 const near=stones.query(x,y,probeRad+.08);
 const firstHit=littoralStoneHit(near,kind,x,y,z,angle,w,h,age,L,gx,gy,phase,.008);
 if(!firstHit)return {x,y,z,gx,gy,status:'ok',shift:0};

 const {height,level}=world;
 const {margin,dMin,dMax,ratio}=littoralConstraints(kind,w);
 const isFloat=FLOATING.has(kind);
 const origDepth=L-height(x,y);
 const baseDir=hypot(x-firstHit.x,y-firstHit.y)>1e-4?atan2(y-firstHit.y,x-firstHit.x):angle;
 const maxRing=kind==='willow'||kind==='snag'?1.62:1.34;
 const searchStones=stones.query(x,y,probeRad+maxRing+.2);

 for(let ri=0;ri<SEARCH_RINGS.length;ri++){
  const dist=SEARCH_RINGS[ri];
  if(dist>maxRing)break;
  let best=null,bestScore=Infinity;
  for(let ai=0;ai<SEARCH_ANGLES.length;ai++){
   const dir=baseDir+SEARCH_ANGLES[ai];
   const nx=x+dist*cos(dir),ny=y+dist*sin(dir);
   if(abs(level(nx,ny)-L)>.001)continue;
   const bed=height(nx,ny);
   if(!Number.isFinite(bed))continue;
   const d=L-bed;
   if(d<dMin||d>dMax)continue;
   if(!isFloat&&d>h*ratio)continue;
   if(clear&&!clear(nx,ny,margin))continue;
   const nz=isFloat?L:bed;
   const ngx=slope?(height(nx+.26,ny)-height(nx-.26,ny))/.52:0;
   const ngy=slope?(height(nx,ny+.26)-height(nx,ny-.26))/.52:0;
   if(littoralStoneHit(searchStones,kind,nx,ny,nz,angle,w,h,age,L,ngx,ngy,phase,.015))continue;
   const score=abs(d-origDepth)*2.5+abs(SEARCH_ANGLES[ai])*.08;
   if(score<bestScore){bestScore=score;best={x:nx,y:ny,z:nz,gx:ngx,gy:ngy,status:'nudged',shift:dist}}
  }
  if(best){
   if(isFloat&&space&&!space(best.x,best.y,(kind==='bloom'?.098:.181)*w))continue;
   return best;
  }
 }
 return null;
}

/**
 * Pure per-root resolver for S/groves.js grassCell() rows ([x,y,z,a,h,r,tint,type]*).
 * Resolves rock-penetrating bank plants (6 cattail, 8 rosebay, 5 wildflower, 3 shrub, 7 fern)
 * and root-in-rock grasses/seedheads (0,1,2,12,13,14,15) against both same-cell Margin 4
 * rocks and neighboring/outcrop shore rocks. Paired tufts (2+5, 0/1/14/15+12/13) move together.
 * Returns a new rows array without mutating the input.
 */
export function resolveGrovesCell(rows,{
 world,tx,ty,dx=0,dy=0,valid=null,stones=getDefaultStoneIndex(),includeGrassCore=true
}){
 if(!rows||!rows.length)return [];
 const localStones=[],seenKeys=new Set();
 for(let t=0;t<rows.length;t+=8){
  if(rows[t+7]!==4)continue;
  const rx=rows[t],ry=rows[t+1],rz=rows[t+2],ra=rows[t+3],rh=rows[t+4],rr=rows[t+5],rtint=rows[t+6];
  const key=`${Math.round(rx*100)}|${Math.round(ry*100)}|${Math.round(rr*100)}`;
  seenKeys.add(key);
  localStones.push(buildStoneWorldMesh(rx,ry,rz,ra,rh,rr,fract(rtint)));
 }
 if(stones){
  const ext=stones.query(tx+4,ty+4,9.5);
  for(let i=0;i<ext.length;i++){
   const st=ext[i];
   const key=`${Math.round(st.x*100)}|${Math.round(st.y*100)}|${Math.round(st.r*100)}`;
   if(seenKeys.has(key))continue;
   seenKeys.add(key);
   localStones.push(st);
  }
 }
 if(!localStones.length)return rows.slice();

 const {height,level}=world;
 const out=[];
 const minX=tx-1.2,maxX=tx+9.2,minY=ty-1.2,maxY=ty+9.2;
 const n=rows.length;

 let t=0;
 while(t<n){
  const x=rows[t],y=rows[t+1],z=rows[t+2],a=rows[t+3],h=rows[t+4],r=rows[t+5],tint=rows[t+6],type=rows[t+7];
  if(type===4){
   out.push(x,y,z,a,h,r,tint,type);
   t+=8;
   continue;
  }
  const hasPair=t+8<n&&rows[t+8]===x&&rows[t+9]===y&&(
   (type===2&&rows[t+15]===5)||
   ((type===0||type===1||type===14||type===15)&&(rows[t+15]===12||rows[t+15]===13))
  );
  const step=hasPair?16:8;
  const strictMain=type===6||type===8||type===5||type===3||type===7;
  const strictPair=hasPair&&rows[t+15]===5;
  if(!strictMain&&!strictPair&&!includeGrassCore){
   for(let k=0;k<step;k++)out.push(rows[t+k]);
   t+=step;
   continue;
  }

  let hit=null;
  if(strictMain||includeGrassCore)hit=grovesStoneHit(localStones,type,x,y,z,a,h,r,dx,dy,.008);
  if(!hit&&hasPair){
   hit=grovesStoneHit(localStones,rows[t+15],x,y,rows[t+10],rows[t+11],rows[t+12],rows[t+13],dx,dy,.008);
  }
  if(!hit){
   for(let k=0;k<step;k++)out.push(rows[t+k]);
   t+=step;
   continue;
  }

  const bed0=height(x,y),L0=level(x,y),zOff=z-bed0,lift0=bed0-L0;
  const pairZOff=hasPair?rows[t+10]-bed0:0;
  const minLift=lift0>=.011?.011:type===6?-.14:-.146;
  const maxSpread=max(r,hasPair?rows[t+13]:0);
  const baseDir=hypot(x-hit.x,y-hit.y)>1e-4?atan2(y-hit.y,x-hit.x):a;
  let placed=null;

  for(let ri=0;ri<SEARCH_RINGS.length&&!placed;ri++){
   const dist=SEARCH_RINGS[ri];
   if(dist>1.34)break;
   let best=null,bestScore=Infinity;
   for(let ai=0;ai<SEARCH_ANGLES.length;ai++){
    const dir=baseDir+SEARCH_ANGLES[ai];
    const nx=x+dist*cos(dir),ny=y+dist*sin(dir);
    if(nx<minX||nx>maxX||ny<minY||ny>maxY)continue;
    const bed=height(nx,ny);
    if(!Number.isFinite(bed))continue;
    const nL=level(nx,ny),lift=bed-nL;
    if(nL>-50&&lift<minLift)continue;
    if(valid&&!valid(nx,ny,maxSpread,type))continue;
    const nz=bed+zOff;
    if(grovesStoneHit(localStones,type,nx,ny,nz,a,h,r,dx,dy,.015))continue;
    if(hasPair&&grovesStoneHit(localStones,rows[t+15],nx,ny,bed+pairZOff,rows[t+11],rows[t+12],rows[t+13],dx,dy,.015))continue;
    const score=abs(lift-lift0)*2.+abs(SEARCH_ANGLES[ai])*.08;
    if(score<bestScore){bestScore=score;best=[nx,ny,nz,bed+pairZOff]}
   }
   if(best)placed=best;
  }
  if(placed){
   out.push(placed[0],placed[1],placed[2],a,h,r,tint,type);
   if(hasPair)out.push(placed[0],placed[1],placed[3],rows[t+11],rows[t+12],rows[t+13],rows[t+14],rows[t+15]);
  }
  t+=step;
 }
 return out;
}
