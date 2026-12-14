// Surveyed centre lines in ground metres. Only an endpoint may join another
// road, so two routes passing close together do not invent a junction.
import {directions} from './directions.js';
import {free,plan} from './traverse.js';
import {outerPaths,outerFork} from './perimeter-paths.js';
import {shelterRoute} from './perimeter-exit.js';
const {abs,hypot,min,max,sqrt}=Math;
const xy=p=>[p.x,p.y];
const span=(a,b)=>hypot(a[0]-b[0],a[1]-b[1]);
const compact=rows=>rows.filter((p,i)=>!i||span(p,rows[i-1])>.000001);
function road(key,rows){
 const pts=compact(rows.map(p=>[p[0],p[1]]));
 let length=0;
 const metres=pts.map((pt,i)=>i?(length+=span(pts[i-1],pt)):0);
 return {key,pts,metres,length,joins:[]};
}
function leg(q,lines,only){
 let best=Infinity,match=null;
 const x=q[0],y=q[1];
 for(const line of lines){
  if(only&&line.key!==only)continue;
  const {pts,metres}=line;
  for(let i=1;i<pts.length;i++){
   const a=pts[i-1],b=pts[i],dx=b[0]-a[0],dy=b[1]-a[1];
   const t=max(0,min(1,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy)));
   const u=a[0]+dx*t,v=a[1]+dy*t,d=(u-x)**2+(v-y)**2;
   if(d>=best)continue;
   best=d;match={line,point:[u,v],at:metres[i-1]+(metres[i]-metres[i-1])*t,
     gap:sqrt(d),yaw:Math.atan2(dx,dy)};
  }
 }
 return match;
}
function connect(a,b){
 if(a===b||a.next.some(link=>link.way===b))return;
 const weight=a.line===b.line?abs(a.at-b.at):span(a.point,b.point);
 a.next.push({way:b,weight});b.next.push({way:a,weight});
}
function join(line,at,point){
 const old=line.joins.find(node=>abs(node.at-at)<.01);
 if(old)return old;
 const node={line,at,point,next:[]};line.joins.push(node);return node;
}
function bind(lines){
 for(const line of lines){
  for(const i of [0,line.pts.length-1]){
   const a=join(line,line.metres[i],line.pts[i]);
   for(const other of lines){
    if(other===line)continue;
    const hit=leg(a.point,[other]);
    if(hit.gap<=6)connect(a,join(other,hit.at,hit.point));
   }
  }
 }
 for(const {joins} of lines){
  joins.sort((a,b)=>a.at-b.at);
  for(let i=1;i<joins.length;i++)connect(joins[i-1],joins[i]);
 }
}
// The shortest path runs on a tiny graph of forks. Restore all the surveyed
// bends between the forks before painting the line or pointing the compass.
function shortest(start,goal){
 const open=new Map(),seen=new Set();
 const add=(way,dist,via)=>{
  if(seen.has(way)||open.get(way)?.dist<=dist)return;
  open.set(way,{way,dist,via});
 };
 const first={way:start,dist:0,via:null};
 // Both ends can lie on the very long eastern or western road while a
 // shorter route crosses the plain. Keep the direct leg as a candidate.
 if(start.line===goal.line)add(goal,abs(start.at-goal.at),first);
 for(const w of start.line.joins)add(w,abs(start.at-w.at),first);
 while(open.size){
  let pick=null;
  for(const item of open.values())if(!pick||item.dist<pick.dist)pick=item;
  const {way,dist}=pick;
  if(way===goal){
   const chain=[];for(let it=pick;it;it=it.via)chain.push(it.way);
   return chain.reverse();
  }
  open.delete(way);seen.add(way);
  for(const edge of way.next)add(edge.way,dist+edge.weight,pick);
  if(way.line===goal.line)add(goal,dist+abs(goal.at-way.at),pick);
 }
 return null;
}
function restore(chain){
 const rows=[chain[0].point];
 for(let i=1;i<chain.length;i++){
  const a=chain[i-1],b=chain[i];
  if(a.line===b.line){
   const {metres,pts}=a.line;
   if(b.at>a.at){
    for(let j=0;j<pts.length;j++)if(metres[j]>a.at&&metres[j]<b.at)rows.push(pts[j]);
   }else{
    for(let j=pts.length-1;j>=0;j--)if(metres[j]<a.at&&metres[j]>b.at)rows.push(pts[j]);
   }
  }
  rows.push(b.point);
 }
 return rows;
}
function route(rows,street=false){
 const pts=[rows[0]];
 let d=0;
 for(const next of rows.slice(1)){
  const gap=span(pts.at(-1),next);
  if(gap<.005)continue;
  d+=gap;pts.push(next);
 }
 return {pts,d,street};
}
// Keep the selected sequence of forks while walking on it. Rebuilding the
// graph from a fresh projection on every step can pick a different arm
// near a junction. A separate cursor per moving visitor also lets a map
// query inspect the route without mutating any shared polyline.
const laneTolerance=.79,followingRange=2.4;
function track(z,{pts,d}){
 const tail=[d];
 for(let i=1;i<pts.length;i++)tail.push(tail[i-1]-span(pts[i-1],pts[i]));
 return {goal:z,x:z.x,y:z.y,pts,tail,next:1,last:pts[0]};
}
function remaining(p,z,tr){
 const here=xy(p);
 if(z!==tr.goal||z.x!==tr.x||z.y!==tr.y||span(here,tr.last)>followingRange)return null;
 const {pts,tail}=tr;
 let next=tr.next,best=Infinity,reach=0;
 // A few metres cover the longest normal refresh interval. Stay on the
 // chosen sequence of segments and only look forward at a hairpin.
 for(let i=tr.next;i<pts.length&&reach<followingRange;i++){
  const a=pts[i-1],b=pts[i],dx=b[0]-a[0],dy=b[1]-a[1];
  const t=max(0,min(1,((p.x-a[0])*dx+(p.y-a[1])*dy)/(dx*dx+dy*dy)));
  const gap=(p.x-a[0]-t*dx)**2+(p.y-a[1]-t*dy)**2;
  if(gap<=best){best=gap;next=i}
  reach+=(tail[i-1]-tail[i])*(i===tr.next?1-t:1);
 }
 // A manual detour, a new destination or a jump back to another district
 // invalidates this cursor. The caller projects a fresh route instead.
 if(best>laneTolerance**2)return null;
 if(next+1<pts.length&&span(here,pts[next])<.11)next++;
 tr.next=next;tr.last=here;
 const rest=pts.slice(next-1);rest[0]=here;
 return {pts:rest,d:max(0,tail[next])+span(here,pts[next]),street:false};
}
export function roadNetwork(roads,places){
 const lines=Object.entries(roads).filter(([,rows])=>rows?.length>1).map(([key,rows])=>road(key,rows));
 // The apron paths share one surveyed approach. Cut it at the actual
 // fork once, so travel between two parapets never doubles back to town.
 const shared=outerPaths.rimSunrise,split=shared[outerFork];
 const outskirts=new Set(places.filter(z=>z.wallPath).map(z=>z.id));
 if(outskirts.size){
  const common=[];
  for(const [key,pts] of Object.entries(outerPaths)){
   if(!outskirts.has(key))continue;
   if(pts[outerFork]&&span(pts[outerFork],split)<.001){
    if(!common.length)common.push(...shared.slice(0,outerFork+1));
    lines.push(road(key,pts.slice(outerFork)));
   }else lines.push(road(key,pts));
  }
  if(common.length)lines.push(road('rimSouth',common));
 }
 bind(lines);
 // A shared junction is one place even where all three roads terminate.
 // Expose only positions from the graph used by the walking guide.
 const forks=[];
 for(const line of lines)for(const j of line.joins){
  if(j.next.some(e=>e.way.line!==line)&&!forks.some(p=>span(p,j.point)<.1))forks.push(j.point);
 }
 const first=lines.find(l=>l.key==='plain')?.pts[0]||[0,328.4];
 const gateway={x:first[0],y:first[1]};
 const south=q=>q.y<gateway.y+.08&&q.y>=plan.bounds[1]&&q.x>=plan.bounds[0]&&q.x<=plan.bounds[2]&&free(q.x,q.y);
 const local=q=>q.y<=plan.bounds[3]&&q.y>=plan.bounds[1]&&q.x>=plan.bounds[0]&&q.x<=plan.bounds[2]&&free(q.x,q.y);
 const awayCache=new WeakMap(),tracks=new WeakMap();
 function fromGate(z){
  const old=awayCache.get(z);
  if(old&&old.x===z.x&&old.y===z.y)return old.path;
  const path=directions(gateway,z);
  awayCache.set(z,{x:z.x,y:z.y,path});
  return path;
 }
 function find(p,z){
  if(!z||p===z||z.id==='steps'||p.y<-155&&p.x<-80&&p.x>-131)return null;
  const exit=shelterRoute(p,z,find,route);if(exit)return exit;
  const from=south(p),to=south(z);
  if((from&&to)||(local(p)&&local(z)&&abs(z.y-p.y)<48)){
   const path=directions(p,z);
   if(path)return route(path,true);
   if(from&&to)return null;
  }
  const previous=tracks.get(p);
  if(previous){
   const next=!from&&remaining(p,z,previous);
   if(next)return next;
   tracks.delete(p);
  }
  const a=from?directions(p,gateway):[xy(p)];
  const b=to?fromGate(z):[xy(z)];
  if(!a||!b)return null;
  const l=leg(a.at(-1),lines,from?'plain':null),r=leg(b[0],lines,to?'plain':null);
  if(!l||!r)return null;
  const chain=shortest(l,r);
  if(!chain)return null;
  const way=restore(chain);
  // A short sideways correction onto a road is not a turn. Aim along the
  // first leg from the walker's true position, including at an acute fork.
  if(!from&&l.gap<laneTolerance&&way.length>1)way.shift();
  const result=route([...a,...way,...b],a.length>1&&span(a[0],a.at(-1))>.55);
  if(!from&&result.pts.length>1)tracks.set(p,track(z,result));
  return result;
 }
 return {lines,forks,find,near:q=>leg(q,lines)};
}
// Point roughly ten metres down the track, not at each survey sample. In
// the narrow streets use only the first leg of the existing obstacle solver.
export function bearing(p,path){
 if(!path||path.pts.length<2)return null;
 const {pts,street}=path;
 let a=xy(p),look=street?0:10;
 for(let i=1;i<pts.length;i++){
  const b=pts[i],d=span(a,b);
  if(i===pts.length-1||d>=look&&d>.001){
   const t=i===pts.length-1||!look?1:look/d;
   return Math.atan2(a[0]+t*(b[0]-a[0])-p.x,a[1]+t*(b[1]-a[1])-p.y);
  }
  look-=d;a=b;
 }
 return null;
}
