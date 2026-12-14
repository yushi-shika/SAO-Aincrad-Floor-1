// Tall grass and seed heads part beside a walker's feet and close again.
// The path that the feet actually took is kept as a short polyline. Every
// node is a small spring: it opens while the body is there, is released
// when the body has left, and swings back past rest before it settles.
// Nothing here looks at the camera. A walker that has not moved on the
// ground has no node, so a flight, a jump or a map jump leaves the grass
// alone. Coordinates are east, north and elevation in metres.
const {hypot,min,max,abs,exp,sin,PI,ceil}=Math;
export const wakeNodes=14;
// Node: xy, amplitude and joins. Nodes run from the newest to the oldest.
// The last value is 1 when a node continues from the one before it, plus 2
// when the one after it continues from this. Separate stretches, or more
// than one walker, can therefore share the array. Way: the line of the
// path at that node as a unit vector, and which way along it the feet
// went (1 or -1, passing through 0 while a walker turns back).
export const wakeVertex=`
#define GRASS_WAKE_NODES ${wakeNodes}
uniform vec4 grassWakeNode[GRASS_WAKE_NODES];
uniform vec3 grassWakeWay[GRASS_WAKE_NODES];
uniform vec4 grassWakeField;
uniform vec4 grassWakeShape;
// at: the vertex at rest, before the wind. lift: metres of free stem
// between the root and this vertex. The root itself never moves.
vec3 grassWake(vec3 p,vec2 at,float lift){
 vec2 rel=at-grassWakeField.xy;
 if(lift<.004||grassWakeField.w<1.5||dot(rel,rel)>grassWakeField.z)return p;
 vec2 push=vec2(0.);
 float total=.0004;
 for(int i=0;i<GRASS_WAKE_NODES-1;i++){
  if(float(i)>grassWakeField.w-1.5)break;
  vec4 a=grassWakeNode[i],b=grassWakeNode[i+1];
  if(mod(b.w,2.)<.5)continue;
  vec2 ab=b.xy-a.xy,ap=at-a.xy;
  float l2=max(dot(ab,ab),.000001);
  float t=dot(ap,ab)/l2;
  float s=clamp(t,0.,1.);
  vec2 d=ap-ab*s;
  float k=1.-dot(d,d)*grassWakeShape.x;
  if(k<=0.)continue;
  k*=k;
  // A free end is round. At a joint two pieces meet: each gives way to
  // the other across the joint, within 12 cm or half the shorter piece,
  // so that together they count once. On the outside of a bend, where
  // neither reaches, they share the round between them.
  float len=sqrt(l2),share=1.;
  if(b.w>1.5&&(t-1.)*len>-.12){
   vec2 on=b.xy-grassWakeNode[min(i+2,GRASS_WAKE_NODES-1)].xy;
   float other=sqrt(max(dot(on,on),.000001));
   float band=max(.0001,min(.12,.5*min(len,other)));
   float past=(t-1.)*len;
   share=1.-smoothstep(-band,band,past)+.5*smoothstep(0.,band,min(past,dot(at-b.xy,on)/other));
  }
  if(mod(a.w,2.)>.5&&t*len<.12){
   vec2 on=a.xy-grassWakeNode[max(i-1,0)].xy;
   float other=sqrt(max(dot(on,on),.000001));
   float band=max(.0001,min(.12,.5*min(len,other)));
   float past=-t*len;
   share*=1.-smoothstep(-band,band,past)+.5*smoothstep(0.,band,min(past,dot(ap,on)/other));
  }
  if(share<=0.)continue;
  float amp=mix(a.z,b.z,s);
  vec3 way=mix(grassWakeWay[i],grassWakeWay[i+1],s);
  way.xy*=inversesqrt(max(dot(way.xy,way.xy),.0001));
  // Stems to the left of the feet lean left and those to the right lean
  // right. Under the feet there is no side to choose: they lie forwards.
  vec2 across=vec2(-way.y,way.x);
  float off=dot(d,across);
  float side=off/(abs(off)+grassWakeShape.w);
  vec2 lean=across*side+way.xy*(way.z*(1.-side*side)*grassWakeShape.z*step(0.,amp));
  float w=abs(amp)*k;
  w*=w*share;
  push+=lean*(amp*k*w);
  total+=w;
 }
 push*=grassWakeShape.y/total;
 float tilt=length(push);
 if(tilt<.0005)return p;
 float turn=min(.93,tilt);
 p.xy+=push*(lift*turn/tilt);
 // A stem keeps its length as it turns about the root.
 p.z-=lift*(1.-sqrt(1.-turn*turn));
 return p;
}
`;
const reach=.78,body=.42;
// Release: 0.7 Hz, damping ratio 0.36. The first return swings about three
// tenths of the way back across the path, then twice more, each smaller.
const omega=2*PI*.7,zeta=.36;
export function createGrassWake(U,world,options={}){
 const data=new Float32Array(wakeNodes*4),ways=new Float32Array(wakeNodes*3);
 // Centre, radius² and node count. Zero nodes skips the work per vertex.
 const field=new Float32Array(4);
 // 1/R², sine of the full lean, forward share on the line, soft core (m).
 const shape=new Float32Array([1/(reach*reach),options.lean??.52,.62,.16]);
 U.grassWakeNode={value:data};
 U.grassWakeWay={value:ways};
 U.grassWakeField={value:field};
 U.grassWakeShape={value:shape};
 // Dropped nodes, newest first. The body itself is written in front of
 // them while the walker is on the ground. A node marked cut is the head
 // of an earlier stretch and is not joined to anything newer.
 const trail=[];
 let last=NaN,px=NaN,py=NaN,vx=0,vy=0,hx=0,hy=1,sense=1,fresh=true,presence=0,walked=0,stride=0,down=false;
 let enabled=true;
 function clear(){
  trail.length=0;presence=walked=vx=vy=stride=0;down=false;
  field[3]=0;
 }
 function reset(){clear();last=px=py=NaN}
 // Each footfall presses a little further, at the pace of the footsteps.
 function press(){
  return presence*(1+.07*sin(2*PI*stride)*min(1,hypot(vx,vy)/2));
 }
 function settle(dt,x,y){
  const steps=max(1,ceil(dt*90)),h=dt/steps;
  for(const n of trail){
   const held=down&&(n.x-x)**2+(n.y-y)**2<body*body;
   if(held){
    // Under the body a stem leans the way the body is going now, also
    // on a lane that was first walked the other way.
    const gain=1-exp(-dt*11),same=n.u*hx+n.w*hy<0?-1:1;
    n.a+=(presence-n.a)*gain;n.v=0;
    const u=n.u+(same*hx-n.u)*gain,w=n.w+(same*hy-n.w)*gain,l=hypot(u,w)||1;
    n.u=u/l;n.w=w/l;n.f+=(same*sense-n.f)*gain;
    continue;
   }
   for(let i=0;i<steps;i++){
    n.v+=(-omega*omega*n.a-2*zeta*omega*n.v)*h;
    n.a+=n.v*h;
   }
  }
  // A node leaves once it has settled and so has every node it is joined
  // to: the pieces on either side are then at rest from end to end, and
  // nothing visible changes. Whatever hangs from the standing body stays.
  for(let i=trail.length-1;i>=0;i--){
   const n=trail[i],older=trail[i+1];
   if(!still(n,x,y))continue;
   if(!n.cut&&(i?!still(trail[i-1],x,y):down&&presence>.002))continue;
   if(older&&!older.cut){
    if(!still(older,x,y))continue;
    older.cut=true;
   }
   trail.splice(i,1);
  }
 }
 function still(n,x,y){
  return n.a*n.a<.0003&&n.v*n.v<.004&&!(down&&(n.x-x)**2+(n.y-y)**2<body*body);
 }
 // Fills the arrays that the vertex function reads. count, and the box
 // around every node, are kept between the calls of put().
 let count=0,x0=0,x1=0,y0=0,y1=0;
 function put(a,b,amp,join,u,v,f){
  const k=count;
  if(k>=wakeNodes)return;
  data[k*4]=a;data[k*4+1]=b;data[k*4+2]=amp;data[k*4+3]=join;
  ways[k*3]=u;ways[k*3+1]=v;ways[k*3+2]=f;
  if(join)data[k*4-1]+=2;
  count=k+1;
  x0=min(x0,a);x1=max(x1,a);y0=min(y0,b);y1=max(y1,b);
 }
 function write(x,y){
  count=0;x0=y0=Infinity;x1=y1=-Infinity;
  let from=0;
  if(down&&presence>.002){
   put(x,y,press(),0,hx,hy,sense);
   // A node exactly under the body adds nothing and has no direction.
   if(trail.length&&!trail[0].cut&&(trail[0].x-x)**2+(trail[0].y-y)**2<1e-10)from=1;
  }
  for(let i=from;i<trail.length;i++){
   const n=trail[i];
   put(n.x,n.y,n.a,count&&!n.cut?1:0,n.u,n.w,n.f);
  }
  // The body alone, before its first node: a piece of no length.
  if(count===1&&from===0&&down&&presence>.002)put(x,y,data[2],1,hx,hy,sense);
  if(count<2){field[3]=0;return}
  const r=.5*hypot(x1-x0,y1-y0)+reach;
  field[0]=.5*(x0+x1);field[1]=.5*(y0+y1);field[2]=r*r;field[3]=count;
 }
 // The body has left the ground. What it held open is let go.
 function lift(){
  if(!down)return;
  down=false;
  const head=trail[0];
  if(presence>.02&&Number.isFinite(px)&&!(head&&!head.cut&&(head.x-px)**2+(head.y-py)**2<.0004)){
   if(trail.length>=wakeNodes)trail.pop();
   trail.unshift({x:px,y:py,a:press(),v:0,u:hx,w:hy,f:sense,cut:false});
  }
  presence=walked=vx=vy=0;
 }
 // p: the walker on foot {x,y,eye,fly,airborne,swim}, or null when nobody
 // is walking. t: the scene clock in seconds. A stopped clock holds still.
 function update(p,t){
  if(!enabled){field[3]=0;return}
  const dt=t-last;
  if(!(dt>=0)||dt>.6){clear();last=t;px=py=NaN;if(!p)return}
  last=t;
  if(!p){lift();settle(max(0,dt)||0,0,0);write(0,0);px=py=NaN;return}
  const x=p.x,y=p.y,step=dt>0?dt:0;
  const dx=x-px,dy=y-py,moved=hypot(dx,dy);
  const height=p.eye-world.height(x,y);
  const grounded=!p.fly&&!p.airborne&&!(p.swim>.02)&&height>.5&&height<2.1;
  if(!grounded){
   // In flight, in a jump, afloat or up on a wall. Nothing new opens and
   // the stretch already walked closes by itself where it was left.
   lift();settle(step,x,y);write(x,y);px=x;py=y;return;
  }
  // A map jump or a route cut. Faster than any gait on foot.
  if(down&&moved>.5+14.*step){clear();px=x;py=y;return}
  if(!down){
   // First contact. Wait for a step before anything opens, and keep the
   // earlier stretch apart from this one.
   down=true;fresh=true;walked=presence=vx=vy=0;px=x;py=y;
   if(trail.length)trail[0].cut=true;
  }
  if(step>0&&Number.isFinite(dx)){
   const blend=1-exp(-step*10);
   vx+=(dx/step-vx)*blend;vy+=(dy/step-vy)*blend;
   const speed=hypot(vx,vy);
   if(speed>.25){
    // The line of the path turns with the feet. Going back along it
    // keeps the line and reverses the sense, so the sides stay open.
    const ux=vx/speed,uy=vy/speed;
    if(fresh){hx=ux;hy=uy;sense=1;fresh=false}
    const along=ux*hx+uy*hy<0?-1:1,turn=1-exp(-step*14);
    const ax=hx+(along*ux-hx)*turn,ay=hy+(along*uy-hy)*turn,l=hypot(ax,ay)||1;
    hx=ax/l;hy=ay/l;
    sense+=(along-sense)*(1-exp(-step*7));
   }
   walked+=moved;
   // The step rate that the footstep sounds use. The two are not locked.
   stride+=step*min(speed/.446,3.62,1.066+.55*min(2.35,speed)+.292*max(0,speed-2.35));
   // Opens over the first half metre on foot and then stays with the body.
   const want=min(1,walked/.5);
   if(want>presence)presence+=(want-presence)*(1-exp(-step*9));
   const gap=max(.4,speed*.24);
   const prior=trail[0];
   let drop=!prior&&walked>.06;
   if(prior){
    const ux=x-prior.x,uy=y-prior.y,d=hypot(ux,uy);
    // Also at a turn, so the polyline keeps to the path that was walked.
    drop=d>gap||d>.16&&abs(ux*hx+uy*hy)<.93*d;
   }
   // With every place taken the piece behind the body simply grows
   // until an older node has settled. Nothing is cut short.
   if(drop&&trail.length<wakeNodes-1)trail.unshift({x,y,a:press(),v:0,u:hx,w:hy,f:sense,cut:false});
  }
  settle(step,x,y);
  write(x,y);
  px=x;py=y;
 }
 // The uniforms stay, at rest. Materials that share U may outlive this.
 function dispose(){reset()}
 return {update,reset,dispose,
  set enabled(v){enabled=!!v;if(!enabled)reset()},get enabled(){return enabled},
  get nodes(){return field[3]},shape,trail};
}
