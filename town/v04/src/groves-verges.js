// Partial footpaths rather than paved streets. Use one measured line
// for ground colour, suppressed grass and the tapered edges at the road.
import {springPaving} from './spring-survey.js';
import {centres} from './district-centres.js';
const {min,max,sin,cos,hypot,floor,ceil,abs}=Math;

// The local axes and negative inside distances follow bearingStone(). Keep
// one interrupted, narrow line of growth on the weathered outer course.
function stoneEdge(u,v,a,b){
 const x=abs(u)-a,y=abs(v)-b;
 return hypot(max(0,x),max(0,y))+min(max(x,y),0.);
}
// The old sheep gate has five stones. The hoist apron is laid at an
// angle to the frame, with alternating courses offset by 0.335 brick.
const hoist=.941178,course=hoist+.072;
const apronX=-146.752+.38*cos(hoist)-3.74*sin(hoist);
const apronY=3038.318-.38*sin(hoist)-3.74*cos(hoist);
const drift=.335*1.746/6;
const coteC=cos(2.0952046820334465),coteS=sin(2.0952046820334465);
const flameC=cos(-51*Math.PI/180),flameS=sin(-51*Math.PI/180);
function candleCourt(u,v){
 return min(stoneEdge(u,v,3.91,4.08),stoneEdge(u,v+.45,1.16,4.72)-.28,stoneEdge(u-3.68,v-1.98,.86,1.27));
}
const threshC=cos(1.335142001052224),threshS=sin(1.335142001052224);
function grainFloor(u,v){
 return min(stoneEdge(u,v,7.27,4.11),stoneEdge(u,v,2.24,4.797)-.29,
            stoneEdge(u,v+9.388,.98,.89),stoneEdge(u,v+6.81,.686,2.65));
}
export function insetStones(x,y){
 // Include centres of 8 m vegetation cells crossing the south bench apron.
 if(abs(x-52)<13&&abs(y-1619)<14)return springPaving(x,y);
 if(abs(x+267)<15&&abs(y-1522)<15){
  return grainFloor((x+267)*threshC-(y-1522)*threshS,(x+267)*threshS+(y-1522)*threshC);
 }
 if(abs(x-192)<15&&abs(y-1144)<15){
  return candleCourt((x-192)*flameC-(y-1144)*flameS,(x-192)*flameS+(y-1144)*flameC);
 }
 // Use the octagon and its two thresholds for loose sheaves as well
 // as flowering beds. Narrow shoots otherwise break through the dial.
 if(abs(x-164)<15.&&abs(y-1473)<15.){
  const u=abs((x-164)*coteC-(y-1473)*coteS);
  const v=abs((x-164)*coteS+(y-1473)*coteC);
  return min(max(u,v,.70710678*(u+v))-4.18,stoneEdge(u,v,1.25,5.10)-.5);
 }
 if(abs(x+534)<7.&&abs(y-657)<7.)return hypot(x+534,y-657)-1.3;
 const dx=x-apronX,dy=y-apronY;
 if(abs(dx)>7.||abs(dy)>7.)return Infinity;
 return stoneEdge(dx*cos(course)-dy*sin(course)-drift,dy*cos(course)+dx*sin(course),
                  .873+drift,2.1275);
}
export function paved(court,x,y,track,spread){
 const dx=x-court.x,dy=y-court.y;
 const u=dx*court.c-dy*court.s,v=dx*court.s+dy*court.c;
 const {shape,radius}=court;
 let edge;
 if(shape===1){
  const star=hypot(u,v-3.35);
  // Nothing over the brass ring, including petals leaning in from beds.
  if(star<6.103+1.265*spread)return true;
  // The flowerpots have their own stems. Exposing a whole patch of
  // meadow here let blossoms grow through the exchange paving.
  edge=min(star-9.71,stoneEdge(u-.46,v-1.81,10.55,7.072)-.53,
           stoneEdge(u-7.63,v-14.44,5.847,4.976)-.85,hypot(u+6.46,v-22.3)-4.07,
           stoneEdge(u+4.8,v-15.9,2.93,6.39),max(track-2.769,star-22.55));
  // Inside the unbroken paving keep the root outside the worn margin.
  // Only the outer transition may be freckled with turf.
  if(edge<-.193)return true;
 }else if(shape===2)edge=min(max(track-3.68,abs(v)-10.65),hypot(u,v)-8.691);
 else if(shape===3)edge=min(max(track-3.949,abs(v)-17.),stoneEdge(u,v,9.1,5.8));
 else if(shape===9)edge=grainFloor(u,v)-.351;
 else if(shape===8)edge=candleCourt(u,v)-.31;
 else if(shape===7){
  const a=abs(u),b=abs(v);
  edge=min(max(a,b,.70710678*(a+b))-4.372,stoneEdge(u,v,1.22,5.07)-.57);
 }else if(shape===4)edge=max(track-3.377,abs(v)-radius*1.34);
 else edge=min(max(track-2.57,abs(v)-radius*1.37),hypot(u,v)-radius*.795);
 return edge<-.346+.163*sin(.95*u+.11*v)+.115*cos(1.47*v-.59*u);
}
export function verges(world,table){
 const paths=[],craft=[],entries=[],roster=new Set();
 const courts=(table.courts||[]).map(([x,y,a,shape,radius])=>({
  x,y,c:cos(a),s:sin(a),shape,radius,bound:shape===1?34:shape===3?26:radius*1.44+7
 }));
 const cells=new Map();
 function index(q){
  const r=q.bound;
  for(let i=floor((q.x-r)/8);i<=floor((q.x+r)/8);i++)
   for(let j=floor((q.y-r)/8);j<=floor((q.y+r)/8);j++){
    const k=i*2048+j;
    let a=cells.get(k);
    if(!a)cells.set(k,a=[]);
    a.push(q);
   }
 }
 function segment(ax,ay,bx,by,width){
  const dx=bx-ax,dy=by-ay,len=hypot(dx,dy);
  if(len<.08)return;
  const q={x:(ax+bx)*.5,y:(ay+by)*.5,c:dx/len,s:dy/len,l:len*.5,w:width,bound:len*.5+width+1.8,walk:true};
  paths.push(q);index(q);
 }
 function approach(x,y,width,maxLen,pad=0){
  const road={};
  const dist=world.road(x,y,road);
  if(!Number.isFinite(dist)||dist<3.4||dist>maxLen)return;
  const dx=(x-road.x)/dist,dy=(y-road.y)/dist;
  const n=ceil(dist/1.97),bend=min(.823,.063*dist)*sin(.327*x+.156*y);
  let px=road.x,py=road.y;
  for(let k=1;k<=n;k++){
   const t=k/n,l=dist*t;
   const wave=bend*sin(Math.PI*t)+.041*sin(.74*l);
   const xx=road.x+l*dx-wave*dy,yy=road.y+l*dy+wave*dx;
   if(!world.water(xx,yy))segment(px,py,xx,yy,width*(1.07-.12*t+.09*sin(l*.66)));
   px=xx;py=yy;
  }
  if(pad)segment(x-dy*pad,y+dx*pad,x+dy*pad,y-dx*pad,width*1.12);
 }
 for(const [x,y,c,s,l,w,k] of table.plots)approach(x+s*w,y-c*w,k===2?.687:.819,25);
 // At the post station the stable gate opens onto two straight flagstone
 // paths and a dogleg to the west yard. Keep the full width clear.
 const [postX,postY]=centres.join;
 for(const route of [
  [[-31.46,-1.5],[-31.46,7.711]],
  [[32.32,1.1],[41.9,15.84]],
  [[-54.956,-2.],[-54.956,11.4],[-45.76,11.4],[-45.76,19.]]
 ]){
  for(let i=1;i<route.length;i++){
   const [a,b]=route[i-1],[c,d]=route[i];
   segment(a+postX,b+postY,c+postX,d+postY,1.405);
  }
 }
 for(const [id,x,y,w,d,a,round] of table.obstacles||[]){
  const q={id,x,y,w:d*.5,l:w*.5,c:cos(a),s:-sin(a),bound:hypot(w,d)*.5+2.7,round};
  craft.push(q);index(q);
  if(id!=='field'&&w*d>4.&&min(w,d)>.93)entries.push(q);
 }
 // A worn apron at roadside workshops, without cutting fresh road through
 // a flowerbed or across the whole terrace.
 const used=[];
 entries.sort((a,b)=>b.l*b.w-a.l*a.w);
 for(const q of entries){
  const {x,y,l,w,c,s}=q;
  if(used.some(p=>hypot(p.x-x,p.y-y)<9.))continue;
  if(used.filter(p=>p.id===q.id).length>=2)continue;
  const road={};
  const d=world.road(x,y,road);
  if(d>19.4||d<3.43)continue;
  const dx=road.x-x,dy=road.y-y;
  const u=max(-l,min(l,dx*c+dy*s)),v=max(-w,min(w,dy*c-dx*s));
  const front=abs(dx*c+dy*s)/l>abs(dy*c-dx*s)/w;
  const a=front?u:0.,b=front?0.:v;
  const px=x+a*c-b*s,py=y+a*s+b*c;
  if(world.water(px,py))continue;
  approach(px,py,.58,20.,.73);
  used.push(q);
 }
 function signed(q,x,y){
  const dx=x-q.x,dy=y-q.y;
  if(q.round)return hypot(dx,dy)-q.w;
  const u=abs(dx*q.c+dy*q.s)-q.l,v=abs(dy*q.c-dx*q.s);
  return q.walk?hypot(max(u,0.),v)-q.w:max(u,v-q.w);
 }
 function stamp(dst,q,x0,y0,r){
  const u=256+(q.x-x0)*4-.5,v=256+(q.y-y0)*4-.5,rx=ceil(q.bound*4);
  if(u+rx<0||v+rx<0||u-rx>511||v-rx>511)return;
  const x1=min(511,floor(u+rx)),y1=min(511,floor(v+rx));
  for(let y=max(0,ceil(v-rx));y<=y1;y++){
   for(let x=max(0,ceil(u-rx));x<=x1;x++){
    const d=signed(q,x0+(x-255.5)*.25,y0+(y-255.5)*.25);
    const t=q.walk?min(1.,max(0.,.49-d*.967)):max(0.,1.-abs(d)*1.62);
    const j=x+y*512;
    if(t*r>dst[j])dst[j]=t*r;
   }
  }
 }
 return {
  visitors(rows){
   let changed=false;
   for(const row of rows){
    const {x,y,site,route,name,role}=row;
    if(site==='horunka'||site==='medai'||site==='town'||site==='landing')continue;
    const key=site+':'+name;
    if(roster.has(key))continue;
    roster.add(key);changed=true;
    if(route?.path?.length>1){
     let first=route.path[0];
     for(let j=1;j<route.path.length;++j){
      const p=route.path[j];
      if(j<route.path.length-1&&hypot(p.x-first.x,p.y-first.y)<1.71)continue;
      if(world.road(p.x,p.y)>1.63)segment(first.x,first.y,p.x,p.y,.438);
      first=p;
     }
    }else{
     const u=sin(row.turn)*.264,v=cos(row.turn)*.264;
     segment(x-u,y-v,x+u,y+v,.581);
     if(role!=='counter'&&role!=='talk'&&role!=='listen')approach(x,y,.412,10.);
    }
   }
   return changed;
  },
  near(i,j){return cells.get(i*2048+j)},
  // Filter after generation. This leaves every neighbouring flower in
  // exactly the same place when a new courtyard is added to a district.
  trim(rows,x,y){
   const court=courts.find(q=>abs(x-q.x)<q.bound&&abs(y-q.y)<q.bound);
   if(!court)return;
   let n=0,lastX=NaN,lastY=NaN;
   for(let i=0;i<rows.length;i+=8){
    const a=rows[i],b=rows[i+1];
    // A flowering tuft has a second stream of smaller coloured heads.
    if(a===lastX&&b===lastY)continue;
    if(paved(court,a,b,world.road(a,b),rows[i+5])){
     lastX=a;lastY=b;continue;
    }
    if(i!==n)for(let j=0;j<8;j++)rows[n+j]=rows[i+j];
    n+=8;
   }
   rows.length=n;
  },
  clearance(near,x,y){
   let gap=20.;
   for(const q of near)gap=min(gap,signed(q,x,y));
   return gap;
  },
  shadeAt(trails,contact,x0,y0){
   for(const q of paths)stamp(trails,q,x0,y0,242);
   for(const q of craft)stamp(contact,q,x0,y0,228);
  }
 };
}

