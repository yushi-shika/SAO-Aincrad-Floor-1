// World-space shorelines. The polar grid is not a height texture: each quad
// is split SW-NE by terra.js, and the shoreline bends at that diagonal too.
import {resolveLittoralRoot} from './reed-roots.js';
import {BRIDGE_MOOR_CLEAR} from './bridge-moor.js';
import {N,M,R,CY} from './region.js';

const {max,min,abs,sin,cos,hypot,floor,sqrt,atan2,PI,imul}=Math;
const tau=2*PI,unit=R/M;
const clamp=x=>max(0,min(1,x));
export function random(seed){
 return ()=>{
  seed=seed+0x9e3779b9|0;
  let n=imul(seed^seed>>>16,0x7feb352d);
  n=imul(n^n>>>15,0x846ca68b);
  return ((n^n>>>16)>>>0)/4294967296;
 };
}

// Each band uses a local seed. Moving one bank or adding an island must not
// re-roll the flowers on every other shore. The normal points into the lake.
export function waterEdges({z,levels}){
 const rows=[],vx=new Float64Array(N),vy=new Float64Array(N);
 for(let i=0;i<N;i++){vx[i]=sin(tau*i/N);vy[i]=-cos(tau*i/N)}
 function point(i){
  const t=(i-1)%N,r=(1+floor((i-1)/N))*unit;
  return [vx[t]*r,CY+vy[t]*r];
 }
 function triangle(a,b,c,seed,L){
  const p=z[a]<L,q=z[b]<L,s=z[c]<L;
  if((p===q&&p===s)||levels[b]!==L||levels[c]!==L)return;
  if(p===q)[a,b,c]=[c,a,b];
  else if(p===s)[a,b,c]=[b,c,a];
  const [x,y]=point(a),[bx,by]=point(b),[cx,cy]=point(c);
  const u=(L-z[a])/(z[b]-z[a]),v=(L-z[a])/(z[c]-z[a]);
  const ax=x+u*(bx-x),ay=y+u*(by-y),dx=x+v*(cx-x)-ax,dy=y+v*(cy-y)-ay;
  const l=hypot(dx,dy);
  if(l<.0001)return;
  const side=((x-ax)*dy-(y-ay)*dx>0)===(z[a]<L)?1:-1;
  const nx=side*dy/l,ny=-side*dx/l,site=ax>0?2:ay>900?1:0;
  rows.push({x:ax,y:ay,dx,dy,nx,ny,l,L,site,seed});
 }
 for(let a=1;a<=N*(M-1);a++){
  // Each wet point is padded by a ring of dry samples with a valid level.
  const L=levels[a],d=a%N?a+1:a-N+1,b=a+N,c=d+N;
  if(z[a]>=L&&z[b]>=L&&z[c]>=L&&z[d]>=L)continue;
  triangle(a,b,c,2*a,L);
  triangle(a,c,d,2*a+1,L);
 }
 return rows;
}

// Keep the measured width of the streets and dock, plus the mooring bays,
// the crosspiece of the pier and the basin under the aqueduct outlet.
const deck=Math.atan2(.645,.764),cu=cos(deck),su=sin(deck);
const ca=cos(1.28884),sa=sin(1.28884);
const {boat,peg}=BRIDGE_MOOR_CLEAR,cb=cos(boat.turn),sb=sin(boat.turn);
export function clearOfBoats(x,y,r){
 if(abs(x-1040)<49&&abs(y-1338)<49){
  const a=x-1025.945,b=y-1320.524,u=abs(cu*a-su*b),v=su*a+cu*b;
  if(v> -1-r&&v<39+r&&u<3.12+r)return false;
  // The hull on the port side lies three metres further offshore.
  const stern=(cu*a-su*b<0?29:26)-5.67;
  if(v>stern-r&&v<35+r&&u<7.47+r)return false;
  if(v>33-r&&v<41+r&&u<9.4+r)return false;
 }
 if(abs(x-913)<35&&abs(y-1952)<35){
  const a=x-913,b=y-1952,u=ca*a-sa*b,v=sa*a+ca*b;
  if(u>3-r&&u<19.65+r&&abs(v+2.374)<2.77+r)return false;
  if(hypot(u-16.635,v-2.916)<2.4+r)return false;
  const dx=u-boat.u,dy=v-boat.v;
  if(abs(dx*cb-dy*sb)<boat.halfU+r&&abs(dx*sb+dy*cb)<boat.halfV+r)return false;
  if(hypot(u-peg.u,v-peg.v)<peg.r+r)return false;
 }
 return true;
}

// A record contains two vec4 instance attributes followed by the local
// ground tangent, lake index and a second phase. Elevation is always sampled
// at the root, even for the outermost tuft of a large stand.
export function shoreSurvey(world,emit){
 const {height,level,road,verge}=world;
 const edges=waterEdges(world);
 const clear=(x,y,r)=>road(x,y)>2.96+r&&verge(x,y)>1.16+r&&clearOfBoats(x,y,r);
 const occupied=new Map(),logs=[];
 // Only the floating leaves need explicit room. Rooted plants interleave.
 function space(x,y,r){
  const i=floor(x*1.6),j=floor(y*1.6),cell=i*8192+j;
  for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++){
   const list=occupied.get(cell+u*8192+v);
   if(list)for(let k=0;k<list.length;k+=3){
    if((list[k]-x)**2+(list[k+1]-y)**2<(list[k+2]+r)**2)return false;
   }
  }
  let list=occupied.get(cell);
  if(!list)occupied.set(cell,list=[]);
  list.push(x,y,r);
  return true;
 }
 function sample(row,kind,x,y,z,a,w,h,t,b,slope){
  // A dry vertex immediately outside the basin can have a valid ground
  // height but an interpolated, unrelated water level.
  if(abs(level(x,y)-row.L)>.001)return;
  if(kind==='motes'||kind==='darter'||kind==='rings'||kind==='fry'){
   if(!clear(x,y,1.4)||height(x,y)>=row.L)return;
  }
  const gx=slope?(height(x+.26,y)-height(x-.26,y))/.52:0;
  const gy=slope?(height(x,y+.26)-height(x,y-.26))/.52:0;
  const r=resolveLittoralRoot({kind,x,y,z,angle:a,w,h,age:t,L:row.L,gx,gy,phase:b,slope,world,clear,space});
  if(r)emit(kind,r.x,r.y,r.z,a,w,h,t,row.L,r.gx,r.gy,row.site,b);
 }

 function tussocks(e,x,y,shelter,eddy,rand,focal=false){
  const {site,L,nx,ny}=e;
  const pri=rand(),heat=sin(.071*x+.16*y+cos(.19*x))+sin(.20*x-.021*y);
  // Copper panicles on the small lake, brown spadices below the forest
  // and airy, radial umbels on the well-lit side of the big lake.
  const species=site===2&&pri<.52+.15*heat?'sedge':
    (site===1?pri<.71:pri<.33)?'typha':'plume';
  const long=1.6+rand()**1.5*5.3,deep=.57+rand()*1.68;
  const size=.91+.34*rand(),reach=.76+rand()*rand()*(3.8+2.8*shelter);
  const count=floor((long*deep*2.1+6)*(.72+.58*rand()));
  const side=rand()-.5;
  for(let k=0;k<count;k++){
   const phi=rand()*tau,rad=sqrt(rand()),u=long*cos(phi)*rad;
   const v=reach+deep*rad*sin(phi)+u*side+.35*sin(u*1.2);
   const a=x-ny*u+nx*v,b=y+nx*u+ny*v;
   const z=height(a,b),d=L-z;
   if(d<-.045||d>.71||!clear(a,b,.65))continue;
   const growth=(1.17-rad*.38)*size*(.76+.47*rand());
   const kind=k%6===3?'flag':rand()<.14?'plume':species;
   const tall=kind==='flag'?.63:kind==='typha'?1.53:kind==='plume'?1.57:1.27;
   const h=min(2.04,tall*growth*(focal?.91:1));
   if(d>h*.55)continue;
   sample(e,kind,a,b,z,rand()*tau,.72*growth+.19,h,rand(),rand(),d<.11);
  }
  if(rand()<.63)sample(e,'motes',x+nx*reach,y+ny*reach,L,rand()*tau,1,1,rand(),rand());
  if(eddy>.12&&rand()<.31)sample(e,'darter',x+nx*reach,y+ny*reach,L,rand()*tau,.86+.38*rand(),1,rand(),rand());
 }

 function leaves(e,x,y,rand,near=false){
  const {nx,ny,L,site}=e;
  const size=rand(),width=1.08+2.15*size,spread=.59+1.27*rand();
  const reach=near?0:2.85+rand()**1.15*11.65;
  const cx=x+nx*reach,cy=y+ny*reach;
  const angle=rand()*tau,pal=rand(),count=11+floor(size*23);
  for(let j=0;j<count;j++){
   // Daughter leaves radiate out from several neighbouring rhizomes, with
   // the youngest leaves furthest from the mature flowers.
   const t=rand()*tau,r=sqrt(rand()),u=r*width*cos(t),v=r*spread*sin(t)+.23*u+.17*sin(4*u+angle);
   const a=cx-ny*u+nx*v,b=cy+nx*u+ny*v;
   const d=L-height(a,b),s=(.97+.41*rand())*(1.12-.277*r);
   if(d<(near?.056:.143)||d>1.52||!clear(a,b,.33))continue;
   const flower=rand()<(site===0?.233:site===1?.099:.164);
   const leafSize=s*(.86+.19*rand());
   if(!space(a,b,(flower?.098:.181)*leafSize))continue;
   const hue=flower?clamp(.23*rand()+.77*pal):rand();
   sample(e,flower?'bloom':'pad',a,b,L,rand()*tau,leafSize,s,hue,rand());
  }
  if(rand()<.45&&L-height(cx,cy)>.11&&clear(cx,cy,.8)){
   sample(e,'darter',cx,cy,L,angle,1.18,1,rand(),rand());
  }
 }

 function wrack(e,x,y,rand,root){
  const {nx,ny,L}=e;
  // Branch ends enter the water. The exposed root crown rests on the
  // actual bank and remains low enough to step over.
  const run=root?-.14+rand()*.59:-.76+rand()*1.44;
  const a=x+nx*run,b=y+ny*run,z=height(a,b);
  const w=root?.68+rand()*.57:.58+rand()*.77;
  if(z>L+.17||z<L-.086||!clear(a,b,(root?1.68:.94)*w))return;
  if(root){
   for(let i=0;i<logs.length;i+=2)if((logs[i]-a)**2+(logs[i+1]-b)**2<4.35**2)return;
   logs.push(a,b);
  }
  const h=root?w*(.67+rand()*.19):w;
  const angle=atan2(ny,nx)+(root?1.61*(rand()-.5):PI*.5+1.05*(rand()-.5));
  sample(e,root?'snag':'litter',a,b,z,angle,w,h,rand(),rand(),true);
 }

 for(const e of edges){
  const {x,y,dx,dy,nx,ny,l,L,site,seed}=e;
  const rand=random(seed^0x7f0344),mx=x+.5*dx,my=y+.5*dy;
  const incline=(height(mx-3*nx,my-3*ny)-height(mx+3*nx,my+3*ny))/6;
  const low=clamp((.19-incline)*7.6);
  const lee=clamp(.53+.51*(nx*.94+ny*.34));
  const sheltered=.66*lee+.34*low;
  const bay=.52*sin(.079*mx-.123*my+.85*sin(.32*my))+.31*cos(.207*mx+.095*my)+.17*sin(.494*my+.254*mx);
  const cover=clamp(.29+bay*.89+.21*sheltered);
  const density=low*(.056+.29*cover)*(site===1?1.18:1);
  const count=floor(l*density+rand());
  for(let i=0;i<count;i++){
   const t=rand();
   tussocks(e,x+dx*t,y+dy*t,sheltered,bay,rand);
  }
  if(rand()<l*low*(site===0?.212:site===1?.115:.094)*(.25+sheltered)*(.85-.53*bay)){
   const t=rand();leaves(e,x+t*dx,y+t*dy,rand);
  }
  if(rand()<l*(site===1?.085:.024)){
   const t=rand();wrack(e,x+t*dx,y+t*dy,rand,true);
  }
  if(rand()<l*.31){
   const t=rand();wrack(e,x+t*dx,y+t*dy,rand,false);
  }
  // Local hatch rings and bait shoals appear on clear water just beyond
  // the emergent plants. The shade of the moving fish falls below the glint.
  if(rand()<l*.159){
   const t=rand(),v=3.8+rand()**1.5*16.5,a=x+t*dx+nx*v,b=y+t*dy+ny*v,d=L-height(a,b);
   if(d>.096&&abs(level(a,b)-L)<.001&&clear(a,b,1.4)){
    sample(e,'rings',a,b,L,rand()*tau,.68+rand()*1.32,1,rand(),rand());
    if(d>.2&&d<1.37&&rand()<.44)sample(e,'fry',a,b,L,atan2(nx,-ny),1,1,rand(),rand());
   }
  }
 }

 // A steep islet offers almost no shelf to the large beds above. Find the
 // narrow wet toe itself. A few flexible, overhanging willow shoots fill
 // sheltered notches, with smaller tufts on the adjoining silty ledges.
 const crowns=[];
 for(const e of edges){
  const {x,y,dx,dy,nx,ny,l,L,seed,site}=e;
  const rand=random(seed^0x46e12b);
  const t=.11+.78*rand(),mx=x+dx*t,my=y+dy*t;
  const slope=(height(mx-3*nx,my-3*ny)-height(mx+3*nx,my+3*ny))/6;
  const steep=clamp((slope-.117)*7.6);
  const patch=clamp(.47+.4*sin(.112*mx+.109*my)+.26*cos(.284*mx-.131*my));
  const lee=clamp(.46+.39*nx+.16*ny);
  const rate=steep*(.053+.19*patch+.099*lee)+(site===1?.015:.002);
  if(rand()>l*rate)continue;
  const angle=atan2(ny,nx);
  const run=.017+rand()*.077,a=mx+nx*run,b=my+ny*run,z=height(a,b);
  const width=.82+.81*rand(),tall=.81+.89*rand();
  let grow=rand()<.39+.21*patch&&slope<.575&&z<L&&z>L-.077&&clear(a,b,1.52*width);
  if(grow){
   for(let i=0;i<crowns.length;i+=2)if((a-crowns[i])**2+(b-crowns[i+1])**2<3.37**2)grow=false;
  }
  if(grow){
   crowns.push(a,b);
   sample(e,'willow',a,b,z,angle+.58*(rand()-.5),width,tall,rand(),rand(),true);
  }
  const span=1.19+2.92*rand(),count=4+floor(10*rand());
  const species=site===1?'typha':site===0?'plume':'sedge';
  for(let i=0;i<count;i++){
   const u=span*(2*rand()-1),v=.052+rand()**1.46*.924;
   const ax=mx-ny*u+nx*v,ay=my+nx*u+ny*v,az=height(ax,ay),d=L-az;
   if(d<-.028||d>.323||!clear(ax,ay,.72))continue;
   const style=i%7===0?'iris':i%4===2||i%4===3?'flag':species;
   const h=(.62+.54*rand())*(style==='flag'?.62:style==='iris'?.84:1.19);
   if(d>h*.51)continue;
   sample(e,style,ax,ay,az,rand()*tau,.61+.38*rand(),h,rand(),rand(),d<.11);
  }
  if(lee>.33&&rand()<.23&&slope<.41){
   const v=1.75+rand()*1.82;
   leaves(e,mx+nx*v,my+ny*v,rand,true);
  }
 }

 // Shallow pockets beside frequently walked viewpoints. Choose the nearest
 // surveyed contour for each pocket; do not assume the waterline stays put.
 function pocket(x,y,spread,seed){
  let edge,ax,ay,best=Infinity;
  for(const e of edges){
   const t=clamp(((x-e.x)*e.dx+(y-e.y)*e.dy)/(e.l*e.l));
   const a=e.x+e.dx*t,b=e.y+e.dy*t,s=(x-a)**2+(y-b)**2;
   if(s<best){best=s;edge=e;ax=a;ay=b}
  }
  if(!edge||best>225)return;
  const {nx,ny,L}=edge,rand=random(seed);
  for(let k=0;k<spread;k++){
   const u=rand()*7.-3.5;
   tussocks(edge,ax-ny*u,ay+nx*u,.55,.2,rand,true);
  }
  for(let k=0;k<spread+1;k++){
   const u=rand()*11-5.5,h=3.65+rand()*6.71;
   leaves(edge,ax-ny*u+nx*h,ay+nx*u+ny*h,rand,true);
  }
  for(let k=0;k<6;k++){
   const u=rand()*8.-4.,h=-.28+rand()*1.65;
   const a=ax-ny*u+nx*h,b=ay+nx*u+ny*h,z=height(a,b);
   if(z>L+.058||z<L-.29||!clear(a,b,.6))continue;
   sample(edge,'iris',a,b,z,rand()*tau,.74+rand()*.41,.71+rand()*.42,rand(),rand(),true);
  }
  wrack(edge,ax,ay,rand,true);
 }
 pocket(-645,225,3,3145);
 pocket(-665,222,2,6144);
 pocket(-1204,1650,3,7196);
 pocket(-1300,1775,1,7197);
 pocket(932,1945,2,8715);
 for(const [u,v,n] of [[-11,18,2],[12,19,3],[-32,23,2],[31,24,1]]){
  pocket(1025.945+cu*u+su*v,1320.524-su*u+cu*v,n,672+u);
 }
 // The historic dock sits on an unusually long shelf. The boats are
 // tied beside it; a few floating colonies continue past its two arms.
 // The open slot directly beyond the landing is deliberately left clear.
 const shelf=random(389057);
 function harbour(u,v){
  const x=1025.945+cu*u+su*v,y=1320.524-su*u+cu*v;
  const L=level(x,y),d=L-height(x,y);
  if(d<.016||d>1.48||!clear(x,y,.41))return;
  const e={site:2,L,nx:su,ny:cu};
  leaves(e,x,y,shelf,true);
  if(d>.116){
   sample(e,'rings',x-.73*cu,y+.73*su,L,deck,1.07,1,shelf(),shelf());
   if(v>41)sample(e,'fry',x+.86*su,y+.86*cu,L,-deck,1,1,shelf(),shelf());
  }
 }
 for(const [u,v] of [[-4.65,20.57],[5.43,19.16],[-10.15,30.11],[-10.81,33.42],
  [11.65,29.49],[12.76,35.12],[-6.96,42.5],[-5.06,43.71],[-8.95,45.51],
  [5.98,44.06],[9.04,46.11],[11.54,46.67],[-10.89,53.66]])harbour(u,v);
 for(const [u,v] of [[-4.25,15.18],[5.2,15.36]]){
  const x=1025.945+cu*u+su*v,y=1320.524-su*u+cu*v,L=level(x,y);
  if(abs(height(x,y)-L)>.255)continue;
  const e={site:2,L,nx:su,ny:cu};
  for(let j=0;j<21;j++){
   const a=tau*shelf(),r=.49+1.62*shelf(),xx=x+cos(a)*r,yy=y+sin(a)*r;
   const z=height(xx,yy);
   if(L-z<-.06||L-z>.41||!clear(xx,yy,.49))continue;
   const style=j%5===0?'iris':j%4===1?'plume':'flag';
   const size=.46+.44*shelf();
   sample(e,style,xx,yy,z,a,.79+size*.28,size*(style==='plume'?1.37:1),shelf(),shelf(),true);
  }
  wrack(e,x,y,shelf,false);
 }
 return edges;
}
