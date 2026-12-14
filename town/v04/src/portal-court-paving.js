// The floor of the court, one face to a stone. Each flag is dressed with a
// narrow arris, so two neighbours meet in a real V joint 6 mm deep. Far
// away only the tops are drawn over a darker bed. No stone is drawn twice.
import {centre,innerR,outerR,floorZ,spread,carpet,band,wingX,roundel,wicket,lane,polar} from './portal-court-plan.js';
const {PI,sin,cos,hypot,abs,asin,floor,ceil,round,min,max}=Math;
const lip=.011,groove=.006;
const noise=(x,y)=>{const n=sin(x*12.9898+y*78.233)*43758.5453;return n-floor(n)};
// The tower's own stones: salt, cream and the grey of its old treads.
const hex=v=>'#'+v.map(c=>round(max(0,min(255,c))).toString(16).padStart(2,'0')).join('');
function shade(colour,amount,warm=0){
 const v=parseInt(colour.slice(1),16);
 return hex([(v>>16&255)*(amount+warm),(v>>8&255)*amount,(v&255)*(amount-warm)]);
}
function area(P){let a=0;for(let i=0;i<P.length;i++){const p=P[i],q=P[(i+1)%P.length];a+=p[0]*q[1]-q[0]*p[1]}return a/2}
// Keep the part of a convex outline where ax + by <= c.
function clip(P,a,b,c){
 const out=[];
 for(let i=0;i<P.length;i++){
  const p=P[i],q=P[(i+1)%P.length],u=a*p[0]+b*p[1]-c,v=a*q[0]+b*q[1]-c;
  if(u<=0)out.push(p);
  if(u<0&&v>0||u>0&&v<0){const t=u/(u-v);out.push([p[0]+t*(q[0]-p[0]),p[1]+t*(q[1]-p[1])])}
 }
 return out;
}
function tidy(P){
 const out=[];
 for(const p of P){const q=out[out.length-1];if(!q||hypot(p[0]-q[0],p[1]-q[1])>.003)out.push(p)}
 while(out.length>1&&hypot(out[0][0]-out[out.length-1][0],out[0][1]-out[out.length-1][1])<=.003)out.pop();
 return out;
}
function dressed(P){
 const n=P.length,out=[];
 for(let i=0;i<n;i++){
  const a=P[(i+n-1)%n],b=P[i],d=P[(i+1)%n];
  let ux=b[0]-a[0],uy=b[1]-a[1],vx=d[0]-b[0],vy=d[1]-b[1];
  const lu=hypot(ux,uy),lv=hypot(vx,vy);ux/=lu;uy/=lu;vx/=lv;vy/=lv;
  const f=lip/(1+ux*vx+uy*vy);
  out.push([b[0]-f*(uy+vy),b[1]+f*(ux+vx)]);
 }
 // A sliver has no room for an arris on both sides.
 if(area(out)<.012)return null;
 for(let i=0;i<n;i++){
  const j=(i+1)%n;
  if((out[j][0]-out[i][0])*(P[j][0]-P[i][0])+(out[j][1]-out[i][1])*(P[j][1]-P[i][1])<=0)return null;
 }
 return out;
}
// Depth, length of a stone, finish, colour and variation of each course of
// a wing, from the foot of the tower out to the kerb. Two dark bands repeat
// the curve of the wall across both wings.
const field='#a09480',dark='#67625b';
export const wingCourses=[[.75,1.5,'basalt','#6f6960',.06]];
for(let g=0;g<3;g++){
 for(let j=0;j<5;j++)wingCourses.push([1.05,1.56,'stone',field,.09]);
 wingCourses.push(g<2?[.45,1.2,'basalt',dark,.05]:[.9,1.56,'stone',field,.09]);
}
wingCourses.push([.8,2.2,'limestone','#b8ab90',.06]);
export function paving(k,pass,count){
 const z=floorZ;
 function stone(outline,label,colour,vary=.07){
  let P=tidy(outline);
  if(P.length<3)return;
  const size=area(P);
  if(abs(size)<.0004)return;
  if(size<0)P.reverse();
  let cx=0,cy=0;for(const p of P){cx+=p[0]/P.length;cy+=p[1]/P.length}
  const a=noise(cx,cy),b=noise(cy+3.1,cx-7.7);
  const mat=[label,shade(colour,1+vary*(a-.5),.25*vary*(b-.5))];
  const top=dressed(P);
  if(!top){
   if(pass===0)k.face(P.map(p=>[p[0],p[1],z-groove*.5]),mat);
   return;
  }
  if(pass===0){
   k.face(top.map(p=>[p[0],p[1],z]),mat);
   count.stones++;
   return;
  }
  if(pass!==3)return;
  // The joint keeps a little of the dirt that washes off the flags.
  const joint=[label,shade(colour,.66+.5*vary*(a-.5))];
  for(let i=0;i<P.length;i++){
   const j=(i+1)%P.length;
   k.face([[P[i][0],P[i][1],z-groove],[P[j][0],P[j][1],z-groove],[top[j][0],top[j][1],z],[top[i][0],top[i][1],z]],joint);
  }
 }
 const box=(x0,x1,y0,y1)=>[[x0,y0],[x1,y0],[x1,y1],[x0,y1]];
 // Courses across the axis in running bond. The depth and the length
 // are adjusted so that whole stones end exactly on every border.
 function courses(x0,x1,y0,y1,length,depth,label,colour,vary){
  const rows=max(1,round((y1-y0)/depth)),d=(y1-y0)/rows;
  const n=max(1,round((x1-x0)/length)),l=(x1-x0)/n;
  for(let j=0;j<rows;j++){
   const odd=(round(y0/depth)+j)%2!==0;
   for(let i=odd?-1:0;i<n;i++){
    const a=max(x0,x0+(i+(odd?.5:0))*l),b=min(x1,x0+(i+(odd?1.5:1))*l);
    if(b-a>.02)stone(box(a,b,y0+j*d,y0+(j+1)*d),label,colour,vary);
   }
  }
 }
 const cream='#c2b596',grey='#8d8576',warm='#a58d6c',pale='#d2c8ad',bronze='#73523a';
 if(pass===0){
  // The bed under the joints, a little below their deepest line.
  const low=z-groove-.003,bed=['basalt','#4f4a43'];
  for(let y=carpet.south;y<carpet.north-.01;y+=4.58)for(let x=-wingX;x<wingX-.01;x+=6.75)
   k.face(box(x,x+6.75,y,min(carpet.north,y+4.58)).map(p=>[p[0],p[1],low]),bed);
  for(const side of [-1,1]){
   const steps=7,first=asin(wingX/outerR)-.004;
   for(let i=0;i<steps;i++)for(let j=0;j<3;j++){
    const a=side*(first+(spread-first)*i/steps),b=side*(first+(spread-first)*(i+1)/steps);
    const r0=innerR+(outerR-innerR)*j/3,r1=innerR+(outerR-innerR)*(j+1)/3;
    let P=[polar(r0,a),polar(r0,b),polar(r1,b),polar(r1,a)];
    P=clip(P,-side,0,-wingX);
    if(P.length>2)k.face(P.map(p=>[p[0],p[1],low]),bed);
   }
  }
 }
 // ---- the carpet ----
 const {south,north,half}=carpet,inner=roundel.half,laneIn=wicket-lane,laneOut=wicket+lane;
 const sill=south+.9,step=north-.9,top=roundel.y+inner,foot=roundel.y-inner;
 const meridian=.09;
 for(const s of [-1,1]){
  const span=(a,b)=>s<0?[-b,-a]:[a,b];
  // The sill where the road arrives and the threshold under the leaves.
  courses(...span(meridian,half),south,sill,2.14,.9,'limestone',pale,.05);
  courses(...span(meridian,half),step,north,2.14,.9,'limestone',pale,.05);
  courses(...span(laneOut,half),sill,step,1.42,.78,'limestone',cream,.085);
  // A darker lane runs to each wicket.
  courses(...span(laneIn,laneOut),sill,step,1.2,1.64,'stone',grey,.06);
  courses(...span(meridian,laneIn),sill,foot,1.13,.92,'limestone',cream,.085);
  courses(...span(meridian,laneIn),top,step,1.13,.92,'limestone',cream,.085);
  courses(...span(half,wingX),south,north,band,1.31,'basalt',dark,.06);
 }
 // The meridian between the two leaves, in bronze from sill to threshold.
 for(const [a,b] of [[south,foot],[top,north]]){
  const n=round((b-a)/1.6);
  for(let i=0;i<n;i++)stone(box(-meridian,meridian,a+(b-a)*i/n,a+(b-a)*(i+1)/n),'brass',bronze,.05);
 }
 // ---- the compass of the door, laid in the floor ----
 const at=(r,t)=>[r*sin(t),roundel.y+r*cos(t)];
 const boss=.5,knee=1.55,eighth=PI/8,ring=roundel.r-.36;
 const edge=t=>{const d=inner/max(abs(cos(t)),abs(sin(t)));return [d*sin(t),roundel.y+d*cos(t)]};
 stone(Array.from({length:16},(_,i)=>at(boss,i*eighth)),'brass',bronze,.03);
 for(let i=0;i<16;i++){
  const a=i*eighth,b=a+eighth;
  const q=t=>at(i%2===0&&t===b||i%2===1&&t===a?knee:knee*cos(eighth),t);
  stone([at(boss,a),at(boss,b),q(b),q(a)],i%2?'basalt':'marble',i%2?dark:pale,.04);
 }
 for(let i=0;i<8;i++){
  const a=i*2*eighth,tip=i%2?2.95:ring,mid=at(knee*cos(eighth),a);
  // Each ray is split along its ridge: pale to the left, dark to the right.
  stone([mid,at(knee,a-eighth),at(tip,a)],'marble',pale,.04);
  stone([mid,at(tip,a),at(knee,a+eighth)],'basalt',dark,.04);
  // Warm flags fill the ground between this ray and the next.
  const next=a+2*eighth,tipNext=i%2?ring:2.95,arc=[];
  for(let j=0;j<=6;j++)arc.push(at(ring,a+2*eighth*j/6));
  if(i%2){
   stone([at(knee,a+eighth),at(tip,a),at(ring,a),...arc.slice(1,4)],'sandstone',warm,.07);
   stone([at(knee,a+eighth),...arc.slice(3)],'sandstone',warm,.07);
  }else{
   stone([at(knee,a+eighth),...arc.slice(0,4)],'sandstone',warm,.07);
   stone([at(knee,a+eighth),...arc.slice(3,6),at(ring,next),at(tipNext,next)],'sandstone',warm,.07);
  }
 }
 // The circle is one polyline of 48 chords, shared by every neighbour.
 for(let i=0;i<48;i++){
  const a=i*PI/24,b=a+PI/24;
  stone([at(ring,a),at(ring,b),at(roundel.r,b),at(roundel.r,a)],i%2?'limestone':'basalt',i%2?pale:dark,.05);
  // Cut stones fill the square about the circle.
  stone([at(roundel.r,a),at(roundel.r,b),edge(b),edge(a)],'limestone',cream,.085);
 }
 // ---- the wings: courses that follow the foot of the tower ----
 let r=innerR;
 wingCourses.forEach(([depth,length,label,colour,vary],row)=>{
  const far=r+depth,mid=r+depth/2,step=length/mid,odd=row%2?.5:0;
  const from=floor(asin(wingX/far)/step-odd)-1,to=ceil(spread/step-odd)+1;
  for(let i=from;i<to;i++){
   const a=(i+odd)*step,b=a+step;
   for(const side of [-1,1]){
    let P=[polar(r,side*a),polar(r,side*b),polar(far,side*b),polar(far,side*a)];
    P=clip(P,-side,0,-wingX);
    P=clip(P,side*cos(spread),sin(spread),centre[1]*sin(spread));
    if(P.length>2)stone(P,label,colour,vary);
   }
  }
  r=far;
 });
 if(abs(r-outerR)>1e-6)throw Error('The courses of the court do not close on its kerb');
}
