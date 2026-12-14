import {blooms,hoverheads,tussocks,rosebuds} from './wildflight-meadows.js';
import {smooth} from './wildflight-routes.js';

const {sin,cos,PI,hypot,floor,sqrt,min,max,abs,atan2}=Math;
const tau=2*PI,fract=t=>t-floor(t);
const spans=[.055,.049,.057,.065,.0255,.039];
const periods=[10.94,9.21,11.47,13.64,6.47,7.35];
const frequency=[39.24,45.16,40.37,34.61];
const maximum=[26,26,26,26,12.8,10.4];
const close=[13,13,13,13,6.7,4.1];

function flower(row,world){
 const [x,y,u,v,stem,type,a,length,soil,ink]=row;
 // The local flower plane is stretched more in height than width. Use
 // the inverse transpose of the measured scale for the insect's footing.
 const k=.33947*stem/(u*u+v*v),nz=1/hypot(u*k,v*k,1);
 const radius=hypot(u,v)/.416612;
 const pollen=.0143/hypot(.618/radius,.758/stem);
 return {x:x+u,y:y+v,z:world.height(x,y)+soil+stem,stem,type,a,length,ink,rootX:x,rootY:y,pollen,
  nx:u*k*nz,ny:v*k*nz,nz,phase:x*.391+y*.173};
}
function rose([x,y,z,type,a,nx,ny,nz,...info]){
 return {x,y,z,type,a,nx,ny,nz,length:.722,rose:info,stem:1.28};
}
function jumper([x,y,u,v,z,w]){
 return {x,y,z,u,v,w,type:5,a:atan2(u-x,v-y),length:hypot(u-x,v-y),offset:0};
}
function prepare(site){
 const {x,y,type,a}=site;
 const seed=sin(x*.714+y*.681)*89.371+cos(.371*y-.712*x)*9.17;
 site.seed=seed;
 site.start=fract(seed*3.361);
 site.span=spans[type]*(.975+.072*sin(3.12*seed))*(site.rose?.882:1.);
 site.period=periods[type]*(1+.139*sin(seed*7.521));
 site.s=sin(a);site.c=cos(a);
 site.dir=sin(8.728*seed)<0?-1:1;
 site.last=-Infinity;site.hold=site.escape=-Infinity;
 return site;
}
// A 32 m bucket plus its eight neighbours includes the complete outer
// transition and the widest loop even at the instant the observer turns.
export function habitats(world){
 const ranges=new Map(),sites=[];
 function put(site){
  const k=floor(site.x/32)*256+floor(site.y/32);
  let box=ranges.get(k);
  if(!box)ranges.set(k,box=[]);
  box.push(prepare(site));sites.push(site);
 }
 for(const row of blooms)put(flower(row,world));
 for(const row of rosebuds)put(rose(row));
 for(const row of hoverheads)put(flower(row,world));
 for(const row of tussocks)put(jumper(row));
 return {ranges,sites};
}

// Match the surveyed G06 petal's deformation in deform.js, then rotate
// to the world frame. A rose is high enough to watch from the square.
function garden(site,t,p){
 const [x,y,z,k,i,j,l,w,period,phase]=site.rose;
 const a=tau*t/period+phase,h=z-.037;
 const u=k*(.028*sin(2*a)+.0119*sin(3*a)+.012*cos(a+8.12*x+3.42*z))*h**1.96;
 const v=k*(.0171*sin(a+.67)+.016*cos(3*a+1.738*z-4*x+3.1*y))*h**1.825;
 const b=-k*.00312*h*h*(.68+.51*sin(2*a+.814*z));
 const X=2*(j*b-l*v),Y=2*(l*u-i*b),Z=2*(i*v-j*u);
 p.x=site.x+u+w*X+j*Z-l*Y;p.y=site.y+v+w*Y+l*X-i*Z;p.z=site.z+b+w*Z+i*Y-j*X;
}
function centre(site,t,p){
 if(site.rose){garden(site,t,p);return}
 const {x,y,z,phase,stem}=site;
 const bend=.074*stem*(sin(t*1.558+phase)+.61*sin(t*1.22+x*.218+y*.116));
 p.x=x+bend;p.y=y+.44*bend;p.z=z;
}
function local(site,p,x,y,z){
 p.x+=x*site.s+y*site.c;
 p.y+=x*site.c-y*site.s;
 p.z+=z;
}
function butterfly(site,t,p){
 const {seed,dir,length,type,a,stem,span,period}=site;
 // A fast departure, a long loose turn over the road shoulder, then a
 // shorter inspection over the lee side of the flowers before landing.
 const clock=fract(site.start+t/period+.014*sin(.729*t+seed)+.008*cos(t*.381-seed));
 const rest=.188+.064*sin(seed);
 const u=max(0,(clock-rest)/(1-rest));
 const s=tau*u,angle=s-.538*sin(s)+.16*sin(2*s);
 const air=smooth(u*9.72)*smooth((1-u)*8.63);
 const launch=smooth(u*16.41)*smooth((1-u)*13.82);
 const width=(site.rose?.303:.393+.119*length)*dir;
 const excursion=.5-.5*cos(angle);
 const drift=sin(2.37*t+seed)+.324*sin(4.78*t-.71*seed);
 const X=length*excursion*(.962+.043*sin(t*.919+seed));
 const Y=width*(sin(angle)+.176*sin(2*angle)+air*.185*drift);
 const Z=site.rose?.349:max(.382,1.309-stem);
 const up=.133*sin(t*3.17+seed)+.081*cos(1.781*t-seed)+.084*sin(t*4.107-seed);
 centre(site,t,p);
 local(site,p,X,Y,.166*span+air*(Z+.196*excursion+up*(site.rose?.52:1.)));
 // Tangent at the flower is the same on both sides. A short quiet interval
 // lets the insect feed with its feet fixed even as the petal moves.
 const h=atan2(width*(cos(angle)+.352*cos(2*angle)),.5*length*sin(angle));
 p.heading=a+h+air*.194*sin(t*3.418+seed)+.048*sin(t*2.31-seed);
 p.bank=-dir*air*(.223+.309*excursion)+air*.147*drift;
 p.pitch=.069+air*(.121+.145*cos(t*3.17+seed));
 p.air=launch;
}
function hover(site,t,p){
 const {seed,dir,a,period}=site;
 const u=fract(t/period+site.start);
 const launch=smooth((u-.095)*23)*smooth((1-u)*12.3);
 // Small flicks separated by sustained, almost stationary hovers. The
 // insect remains oriented towards the corolla on its reversing leg.
 const first=smooth((u-.127)*8.1)-smooth((u-.517)*11.2);
 const second=smooth((u-.528)*13.1)-smooth((u-.818)*7.3);
 const x=.296*first+.418*second+.015*launch*sin(7.37*t+seed);
 const y=dir*(.139*first-.197*second+.019*launch*sin(12.84*t));
 centre(site,t,p);
 local(site,p,x,y,.209*site.span+launch*(.124+.016*sin(t*16.72+seed)+.158*first+.083*second));
 p.heading=a+PI+dir*(.447*first-.39*second)+.079*sin(9.37*t+seed);
 p.bank=dir*.097*(second-first);
 p.pitch=.136*launch+.044*sin(7.16*t);
 p.air=launch;
}
function footing(site,p){
 const {nx,ny,nz,span}=site;
 const rest=1.-p.air,x=sin(p.heading),y=cos(p.heading);
 const hand=nx*x+ny*y,side=nx*y-ny*x;
 const height=span*(site.type===4?.209:.166);
 // G06's catalogue centre sits inside the rosette. The crown of its
 // inner whorl stands another 20–24 mm above the calyx in local space.
 const level=(height+(site.rose?.0218*site.rose[3]:site.pollen))*rest;
 p.x+=nx*level;p.y+=ny*level;p.z+=nz*level-rest*height;
 p.pitch+=rest*(atan2(-hand,nz)-p.pitch);
 p.bank+=rest*(atan2(side,hypot(nz,hand))-p.bank);
}
function stroke(site,t,p){
 const {type,seed}=site,air=p.air;
 const angle=p.heading;
 p.dx=sin(angle);p.dy=cos(angle);
 p.trim=.021*sin(5.037*t+seed)+.012*sin(10.43*t);
 p.fan=air;p.tilt=type;p.scale=site.span;
 if(type===4){
  // Blend the two fast passes of a translucent wing into one shallow sweep.
  p.arm=.258+air*(.137+.311*sin(71.39*t+seed));p.hand=0;p.tip=0;p.fold=0;
  return;
 }
 const beat=frequency[type]*t+.841*sin(3.57*t+seed)+.475*sin(5.176*t)+seed;
 const glide=smooth((sin(3.02*t+seed)+.37*cos(t*1.377)-.475)*1.543);
 const power=air*(1.-(type===3?.893:.693)*glide);
 const sun=smooth(.53+.487*sin(t*1.79+seed)+.168*sin(4.37*t));
 const folded=.277+.968*sun+.056*cos(6.447*t+seed);
 const mid=folded*(1-air)+air*(.325-.111*glide);
 const cycle=beat+.163*cos(beat);
 // Camber changes sign as the front edge begins to pull the tips up.
 p.arm=mid+power*.996*sin(cycle);
 p.hand=mid+power*.933*sin(cycle-.326);
 p.tip=power*(.113*sin(cycle)-.182*cos(cycle));
 p.fold=power*.143*cos(cycle);
 p.z-=.0137*power*sin(cycle);
 p.pitch+=.063*power*cos(cycle);
}
function hop(site,t,p,arrival){
 const {x,y,z,u,v,w,a,seed,period}=site;
 let cycle=t/period+site.start+site.offset;
 const seconds=period*fract(cycle),next=period-seconds;
 // A step in the near grass can release a waiting jump. Never reverse or
 // reset an airborne animal. After landing it settles back into cover.
 if(arrival&&seconds>2.16&&next>.195){
  site.offset+=(next-.195)/period;
  cycle=floor(cycle)+1-.195/period;
 }
 const back=floor(cycle)&1,duration=.486+.066*sin(seed+floor(cycle)*3.714);
 const age=fract(cycle)*period,r=min(1,age/duration),f=back?1-r:r;
 const crouch=smooth((age-period+.195)*7.81)+1.-smooth(age/.049);
 const turn=smooth((age-duration-.34)/1.034);
 const stretch=smooth(age/.032)*(1-smooth((r-.36)/.49));
 const heading=a+(floor(cycle)+turn)*PI+.181*sin(t*2.137+seed)*turn*(1-crouch);
 p.x=x+(u-x)*f;p.y=y+(v-y)*f;
 p.z=z+(w-z)*f+site.span*(.144-.052*crouch)+.5*9.81*duration**2*r*(1-r);
 p.dx=sin(heading);p.dy=cos(heading);
 p.pitch=.047+.24*sin(tau*r)+.174*crouch;
 p.bank=.093*site.dir*sin(PI*r);p.scale=site.span;
 p.arm=.716*stretch-.056*crouch;p.hand=stretch;
 p.air=stretch;p.trim=.054*sin(8.39*t+seed);p.tilt=5;p.fan=0;p.tip=0;p.fold=0;
}

// Look through the next fraction of a second of *relative* travel. Hold
// the chosen side after passing: pushing radially away from the current
// eye every frame snaps an animal across the path as a runner overtakes it.
const ahead={};
function alarm(site,t,eye,dx,dy,p,move){
 const x=p.x-eye.x,y=p.y-eye.y,tiny=site.type===4;
 const previous=t-site.last;
 if(previous<0||previous>.27)site.hold=site.escape=-Infinity;
 const incoming=dx*dx+dy*dy;
 const horizon=incoming>16?.595:.381;
 move(site,t+horizon,ahead);
 const vx=(ahead.x-p.x)/horizon-dx,vy=(ahead.y-p.y)/horizon-dy;
 const f=max(0,min(horizon,-(x*vx+y*vy)/max(.01,vx*vx+vy*vy)));
 const u=x+f*vx,v=y+f*vy;
 const gap=hypot(u,v);
 const radius=tiny?.89:site.rose?.95:1.31;
 // On the steep banks the observer's height can change by several
 // metres on the approach. Test the predicted crossing height as well.
 const climb=previous>1.e-6&&previous<.26?(eye.z-site.eyeZ)/previous:0;
 const now=eye.z-p.z,then=now+f*(climb-(ahead.z-p.z)/horizon);
 const close=gap<radius&&min(now,then)<1.88&&max(now,then)>-1.14;
 const stride=tiny?.755:site.rose?.69:1.094;
 if(close){
  if(t-site.hold>=1.814){
   const line=hypot(vx,vy);
   const quick=line>.79&&f>.046;
   const side=(u*vy-v*vx<0?-1:1)/max(.001,line);
   let a=quick?vy*side:gap>.2?u/gap:site.dir*site.c;
   let b=quick?-vx*side:gap>.2?v/gap:-site.dir*site.s;
   // A turning butterfly can cross the same line twice. At the first
   // alarm only, check both sides through the rest of the turn. Keep
   // the better clearance, even if the walker overtakes the insect.
   if(incoming>.4){
    // Include the normal to the actual walking direction. A slowly
    // approaching camera can otherwise follow a hovering insect as it
    // breaks away parallel to the path.
    const speed=sqrt(incoming),sx=dy/speed,sy=-dx/speed;
    let first=Infinity,second=Infinity,left=Infinity,right=Infinity;
    const slow=incoming<6;
    for(let j=1;j<=(slow?19:10);j++){
     const dt=j*(incoming>31?.098:.16);
     move(site,t+dt,ahead);
     const mx=ahead.x-eye.x-dx*dt,my=ahead.y-eye.y-dy*dt;
     const r=stride*smooth(dt/(tiny?.259:.427));
     const swing=.154*sin(4.2*dt+site.seed);
     const ax=r*(a+swing*b),ay=r*(b-swing*a);
     const bx=r*(sx+swing*sy),by=r*(sy-swing*sx);
     first=min(first,(mx+ax)**2+(my+ay)**2);
     second=min(second,(mx-ax)**2+(my-ay)**2);
     left=min(left,(mx+bx)**2+(my+by)**2);
     right=min(right,(mx-bx)**2+(my-by)**2);
    }
    if(max(left,right)>max(first,second)+.013){
     const s=left>right?1:-1;
     a=s*sx;b=s*sy;
    }else if(second>first){a=-a;b=-b}
   }
   site.rx=a;site.ry=b;
   const yaw=atan2(a,b)-p.heading;
   site.yaw=atan2(sin(yaw),cos(yaw));
   // If the camera was cut directly onto a stem, the animal is already
   // clear of the lens. A continuous approach always starts at zero.
   site.escape=t-(previous>.27&&hypot(x,y)<.69?.464:0);
   site.hold=t;site.climb=0;
  }else{
   // A second encounter during recovery winds the bend back up over
   // several frames, without a jump to full displacement.
   site.hold=min(t,site.hold+previous*2.61);
  }
 }
 const age=t-site.escape;
 if(t-site.hold>=1.814)return;
 const out=smooth(age/(tiny?.259:.427));
 const recover=smooth((t-site.hold-.57)/1.244);
 const bend=out*(1.-recover),lift=smooth(age/.296)*(1.-recover);
 const swerve=.154*sin(4.2*age+site.seed);
 p.x+=stride*bend*(site.rx+swerve*site.ry);
 p.y+=stride*bend*(site.ry-swerve*site.rx);
 p.z+=lift*((tiny?.231:.366)+(1-p.air)*(tiny?.093:.236)+.093*sin(age*5.67));
 // A crouching observer can follow the same side of a long loop for
 // several seconds. Ease into a second climb if the paths reconverge.
 // Cap its velocity so turning the camera never moves the insect.
 if(age>.586){
  const near=smooth((1.483-hypot(p.x-eye.x,p.y-eye.y))/1.02);
  const rise=min(.912,max(0.,eye.z+.693-p.z))*near;
  const dt=max(0,min(.126,previous));
  site.climb+=max(-dt*.714,min(dt*1.84,rise-site.climb));
  p.z+=site.climb*lift;
 }
 p.heading+=site.yaw*.744*bend*(1.-smooth(age/.968));
 p.bank+=.298*bend*sin(age*5.13);
 p.air+=lift*(1-p.air);
}
export function insectPose(site,t,eye,dx,dy,p){
 if(site.type===5){
  const back=floor(t/site.period+site.start+site.offset)&1;
  const a=(back?site.x:site.u)-eye.x,b=(back?site.y:site.v)-eye.y;
  const along=min(.28,max(0,(a*dx+b*dy)/max(.1,dx*dx+dy*dy)));
  const passing=dx*dx+dy*dy>.07&&eye.z-site.z<2.31&&
   (a-dx*along)**2+(b-dy*along)**2<1.8**2;
  hop(site,t,p,passing);
 }else{
  const move=site.type===4?hover:butterfly;
  move(site,t,p);
  if((eye.x-p.x)**2+(eye.y-p.y)**2<10**2||t-site.escape<2.76||t-site.hold<1.85)
   alarm(site,t,eye,dx,dy,p,move);
  if(p.air<1)footing(site,p);
  stroke(site,t,p);
 }
 site.last=t;site.eyeZ=eye.z;
 return p;
}
export function insectVisibility(type,d){
 const far=maximum[type];
 return smooth((far-d)/(far-close[type]))*smooth((d-.198)/.23);
}
export function meadowVisitors(world){
 const {ranges}=habitats(world),pose={};
 let last=-Infinity,px=0,py=0;
 return function visit(t,eye,add){
  const dt=t-last,x=eye.x,y=eye.y;
  const continuous=dt>.000001&&dt<=.25&&(x-px)**2+(y-py)**2<(dt*16)**2;
  const dx=continuous?(x-px)/dt:0,dy=continuous?(y-py)/dt:0;
  px=x;py=y;last=t;
  const a=floor(x/32),b=floor(y/32);
  for(let i=a-1;i<=a+1;i++)for(let j=b-1;j<=b+1;j++){
   const row=ranges.get(i*256+j);
   if(!row)continue;
   for(let k=0;k<row.length;k++){
    const site=row[k],type=site.type;
    const r=maximum[type]+(type===5?1.58:site.length+1.92);
    if((site.x-x)**2+(site.y-y)**2>r*r)continue;
    insectPose(site,t,eye,dx,dy,pose);
    const d=hypot(x-pose.x,y-pose.y,eye.z-pose.z);
    const fade=insectVisibility(type,d);
    if(fade>0)add(pose,fade,type,site);
   }
  }
 };
}
