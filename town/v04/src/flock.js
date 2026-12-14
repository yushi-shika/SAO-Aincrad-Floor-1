// Doves share the pedestrian survey. A landing is chosen on solid ground
// before take-off. Reserve the whole short path so two neighbours cannot
// pick the same open patch, even at a slow display cadence.
import {free} from './traverse.js';

const {cos,sin,min,max,sqrt,atan2,PI}=Math;
const clamp=(x,a=0,b=1)=>max(a,min(b,x));
const sq=(x,y)=>x*x+y*y;
function separation(x,y,dx,dy,limit){
 const t=clamp(-(x*dx+y*dy)/max(.00001,dx*dx+dy*dy),0,limit);
 return sq(x+dx*t,y+dy*t);
}
function reset(b){
 const a=b.pose,k=b.base;
 a[0]=b.landingX=k[0];a[1]=b.landingY=k[1];a[2]=k[2];
 a[6]=k[5];a[7]=k[6];a[11]=0;
 b.facing=b.yaw;b.duration=0;b.wait=0;b.moved=false;
}
function pose(b,t,dt){
 if(!b.duration)return;
 const p=b.pose;
 const u=clamp((t-b.takeoff)/b.duration);
 const f=u*u*(3.-2.*u);
 // Horizontal speed is nearly constant in flight, with a short toe-off.
 const blend=.84*u+.16*f;
 p[0]=b.fromX+(b.landingX-b.fromX)*blend;
 p[1]=b.fromY+(b.landingY-b.fromY)*blend;
 p[2]=b.base[2]+4.905*b.duration*b.duration*u*(1-u);
 p[11]=4*u*(1-u);
 const delta=b.direction-b.facing;
 b.facing+=atan2(sin(delta),cos(delta))*(1.-Math.exp(-dt*25.));
 p[6]=sin(.5*b.facing);p[7]=cos(.5*b.facing);
 if(u===1)b.duration=0;
}
function landing(b,t,all,walkers,hx,hy,vx,vy,danger,towardHome,observer,dx0,dy0){
 const a=b.pose,x=a[0],y=a[1];
 const speed=sqrt(vx*vx+vy*vy);
 const pX=x-hx,pY=y-hy;
 const dx=b.base[0]-x,dy=b.base[1]-y;
 const turn=atan2(pY,pX);
 const away=towardHome?atan2(dy,dx):turn;
 let best=-1e5,tx=0,ty=0;
 const urgency=danger<.38&&!towardHome;
 const reach=towardHome?min(.283,sqrt(dx*dx+dy*dy)):
  (.382+.073*sin(b.props.offset+t*2.91)+min(speed,.72)*.104+(urgency?.108:0));
 const duration=towardHome?.241:urgency?.188:.224;
 const far=sq(dx,dy);
 // Evaluate both sides of the approaching path. Include the point where
 // the person will be after landing, not just their current footprint.
 for(let j=0;j<16;j++){
  const theta=away+(j%2?1:-1)*Math.ceil(j*.5)*PI/8;
  const u=reach*cos(theta),v=reach*sin(theta);
  const X=x+u,Y=y+v;
  const close=separation(pX,pY,u/duration-vx,v/duration-vy,duration);
  const after=separation(X-hx-vx*duration,Y-hy-vy*duration,-vx,-vy,.42);
  const room=sq(X-hx,Y-hy);
  if(towardHome&&(room<2.56||sq(X-b.base[0],Y-b.base[1])>=far))continue;
  if(!towardHome&&max(sq(pX,pY),room)<.64&&room<=sq(pX,pY))continue;
  let score=towardHome?-3*sq(X-b.base[0],Y-b.base[1]):
   3*min(1,close)+1.82*min(1.45,after)+.18*min(2.,room)+.23*cos(theta-away)-
   .068*sq(X-b.base[0],Y-b.base[1]);
  const endGap=separation(X-observer.x-dx0*duration,Y-observer.y-dy0*duration,-dx0,-dy0,.56);
  const across=separation(x-observer.x,y-observer.y,u/duration-dx0,v/duration-dy0,duration);
  score+=2.7*min(.82,endGap)+4.3*min(.38,across);
  score+=.034*cos(theta-b.facing+PI*.5);
  if(score<=best||!free(X,Y,.206)||!free(x+.5*u,y+.5*v,.194))continue;
  let blocked=false,margin=1;
  for(const q of all){
   if(q===b)continue;
   const s=q.pose,rx=x-s[0],ry=y-s[1];
   if(sq(rx,ry)>4)continue;
   const d=separation(rx,ry,u,v,1);
   const target=separation(x-q.landingX,y-q.landingY,u,v,1);
   const radius=max(.359,.121+.462*(a[8]+s[8]));
   if(min(d,target)<radius*radius&&min(d,target)<sq(rx,ry)-.0001){blocked=true;break}
   if(sq(X-q.landingX,Y-q.landingY)<radius*radius){blocked=true;break}
   margin=min(margin,sq(X-q.landingX,Y-q.landingY));
  }
  if(blocked)continue;
  for(const q of walkers){
   if(q.away)continue;
   const s=q.pose;
   if(sq(x-s[0],y-s[1])>6.25)continue;
   const ax=q.birdVX,ay=q.birdVY;
   const along=separation(x-s[0],y-s[1],u/duration-ax,v/duration-ay,duration);
   const foot=separation(X-s[0]-ax*duration,Y-s[1]-ay*duration,-ax,-ay,.23);
   const nearest=min(along,foot);
   if(nearest<.345)score-=min(5.,(.345-nearest)*14.);
  }
  score-=.105*(1.-margin);
  if(score>best){tx=X;ty=Y;best=score}
 }
 if(best< -1e4){b.wait=t+.073;return}
 b.landingX=tx;b.landingY=ty;b.fromX=x;b.fromY=y;
 b.direction=atan2(tx-x,y-ty);b.takeoff=t;b.duration=duration;
 b.wait=t+duration+(towardHome?.69:urgency?.007:.036);b.moved=true;
 b.homeAfter=t+(towardHome?1.46:5.1+.857*cos(b.props.offset));
}
export function flock(birds,walkers){
 for(const b of birds)reset(b);
 let prevX=0,prevY=0;
 function update(t,dt,visitor,velocity,cut){
  if(cut)for(const b of birds)reset(b);
  if(!visitor)return;
  const mx=cut?0:(visitor.x-prevX)/dt,my=cut?0:(visitor.y-prevY)/dt;
  prevX=visitor.x;prevY=visitor.y;
  const direct=mx*velocity.x+my*velocity.y>=sq(velocity.x,velocity.y);
  const dx=direct?mx:velocity.x,dy=direct?my:velocity.y;
  for(const p of walkers){
   if(p.away)continue;
   const a=p.pose;
   p.birdVX=cut?0:clamp((a[0]-p.birdX)/dt,-1.8,1.8);
   p.birdVY=cut?0:clamp((a[1]-p.birdY)/dt,-1.8,1.8);
   p.birdX=a[0];p.birdY=a[1];
  }
  if(cut){
   // A map jump can start in the middle of the flock. Pick resting spots
   // clear of the arrival point before its first visible frame.
   for(const b of birds){
    const a=b.pose;
    for(let attempt=0;attempt<3;attempt++){
     const d=sq(a[0]-visitor.x,a[1]-visitor.y);
     if(d>1.32)break;
     landing(b,t,birds,walkers,visitor.x,visitor.y,0,0,d,false,visitor,0,0);
     if(!b.duration)break;
     pose(b,t+1.,1.);b.wait=t;
    }
   }
   return;
  }
  for(const b of birds)pose(b,t,dt);
  for(const b of birds){
   if(b.duration||t<b.wait)continue;
   const a=b.pose,x=a[0],y=a[1],d=sq(x-visitor.x,y-visitor.y);
   if(d>22*22&&!b.moved)continue;
   let hx=visitor.x,hy=visitor.y,vx=dx,vy=dy;
   let risk=d<19?separation(x-hx,y-hy,-vx,-vy,.56):d;
   if(d<22*22)for(const p of walkers){
   if(p.away)continue;
    const q=p.pose,rx=x-q[0],ry=y-q[1];
    if(sq(rx,ry)>5.3)continue;
    const r=separation(rx,ry,-p.birdVX,-p.birdVY,.62)*1.23;
    if(r<risk){risk=r;hx=q[0];hy=q[1];vx=p.birdVX;vy=p.birdVY}
   }
   const home=b.moved&&t>b.homeAfter&&d>6.25&&risk>2.25&&sq(x-b.base[0],y-b.base[1])>.109;
   if(home||risk<.96+.081*sin(b.props.offset)){
    landing(b,t-min(.057,dt*.67),birds,walkers,hx,hy,vx,vy,risk,home,visitor,dx,dy);
    pose(b,t,dt);
   }
  }
 }
 return {update};
}

