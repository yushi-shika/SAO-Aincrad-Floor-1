import {bodyRadius, free, plan, straight, orchardRoute} from './traverse.js';

// A lazy eight-neighbour grid. The farthest point on any grid link from
// its closer end is half the cell diagonal. Requiring this larger clearance
// at *both* ends guarantees room for a full-width walker all along the link,
// including diagonal approaches to the tip of a bench or a narrow pillar.
const cell=.355, margin=Math.hypot(bodyRadius+.008,cell*Math.SQRT1_2);
const [west,south,east,north]=plan.bounds;
const left=Math.floor(west/cell)-1,bottom=Math.floor(south/cell)-1;
const width=Math.ceil(east/cell)-left+2,height=Math.ceil(north/cell)-bottom+2;
const key=(i,j)=>i-left+width*(j-bottom);
let known;
function open(i,j) {
 if(i<left || j<bottom || i>=left+width || j>=bottom+height)return false;
 const k=key(i,j);
 if(!known[k])known[k]=free(i*cell,j*cell,margin)?1:2;
 return known[k]===1;
}

const visible=(a,b)=>straight(a[0],a[1],b[0],b[1]);

function anchor(p) {
 const x=Math.round(p[0]/cell),y=Math.round(p[1]/cell);
 for(let ring=0;ring<=3;ring++){
  let best=Infinity,pick=null;
  for(let i=x-ring;i<=x+ring;i++)for(let j=y-ring;j<=y+ring;j++){
   if(Math.max(Math.abs(i-x),Math.abs(j-y))!==ring || !open(i,j))continue;
   const q=[i*cell,j*cell],d=(q[0]-p[0])**2+(q[1]-p[1])**2;
   if(d>=best || !visible(p,q))continue;
   // An isolated centre in a deep door recess is not a usable connection.
   if(!open(i-1,j)&&!open(i+1,j)&&!open(i,j-1)&&!open(i,j+1)&&
      !open(i-1,j-1)&&!open(i+1,j-1)&&!open(i-1,j+1)&&!open(i+1,j+1))continue;
   best=d;pick={i,j};
  }
  if(pick)return pick;
 }
 return null;
}

// A player can stand much deeper inside a doorway than a coarse grid can
// represent. Resolve only these exceptional starts on a small local grid,
// checking the swept circle on each edge, then join the district search.
function connect(p) {
 const first=anchor(p);
 if(first)return {...first,trail:[p]};
 for(const resolution of [.073,.025]) {
  const queue=[{i:0,j:0,point:p}],seen=new Set([0]);
  for(let at=0;at<queue.length && at<1800;at++) {
   const q=queue[at];
   const next=anchor(q.point);
   if(next){
    const trail=[];
    for(let n=q;n;n=n.parent)trail.push(n.point);
    return {...next,trail:trail.reverse()};
   }
   // Two simultaneous contacts can leave a way out narrower than 45°.
   // Probe more headings only for this first step out of the corner.
   const reach=at===0?4:1;
   for(let x=-reach;x<=reach;x++)for(let y=-reach;y<=reach;y++){
    const i=q.i+x,j=q.j+y,k=i*512+j;
    if(seen.has(k) || Math.max(Math.abs(i),Math.abs(j))>88)continue;
    const point=[p[0]+i*resolution,p[1]+j*resolution];
    if(!visible(q.point,point))continue;
    seen.add(k);queue.push({i,j,point,parent:q});
   }
  }
 }
 return null;
}

function push(heap,item) {
 let k=heap.length;
 while(k>0){
  const parent=(k-1)>>1;
  if(heap[parent].score<=item.score)break;
  heap[k]=heap[parent];k=parent;
 }
 heap[k]=item;
}
function pop(heap) {
 const first=heap[0],last=heap.pop();
 if(heap.length){
  let k=0;
  while(k*2+1<heap.length){
   let next=k*2+1;
   if(next+1<heap.length && heap[next+1].score<heap[next].score)next++;
   if(heap[next].score>=last.score)break;
   heap[k]=heap[next];k=next;
  }
  heap[k]=last;
 }
 return first;
}

// A slightly weighted octile estimate favours steady progress on the long
// avenues. Costs are grid lengths. Smoothing below returns to world metres.
const octile=(x,y)=>Math.max(x,y)+(Math.SQRT2-1)*Math.min(x,y);
const mouth=Math.floor(69/cell),across=Math.ceil(9/cell),avenue=Math.ceil(15.25/cell);
function search(from,to) {
 // A route between avenues must cross their mouths. A lower bound through
 // those openings avoids exploring the full width of a 200 m street.
 const viaNorth=octile(Math.max(0,Math.abs(to.i)-avenue),Math.abs(to.j-mouth));
 const viaEast=octile(Math.abs(to.i-mouth),Math.max(0,Math.abs(to.j)-across));
 const viaWest=octile(Math.abs(to.i+mouth),Math.max(0,Math.abs(to.j)-across));
 const heap=[],seen=new Map();
 function visit(i,j,cost,previous) {
  const id=key(i,j),old=seen.get(id);
  if(old && (old.closed || old.cost<=cost+1e-8))return;
  if(!open(i,j))return;
  const x=Math.abs(to.i-i),y=Math.abs(to.j-j);
  let remaining=octile(x,y);
  if(j>mouth && to.j<mouth)remaining=Math.max(remaining,j-mouth+viaNorth);
  if(i>mouth && to.i<mouth)remaining=Math.max(remaining,i-mouth+viaEast);
  if(i< -mouth && to.i> -mouth)remaining=Math.max(remaining,-i-mouth+viaWest);
  if(to.j>mouth && j<mouth)remaining=Math.max(remaining,to.j-mouth+octile(mouth-j,Math.max(0,Math.abs(i)-avenue)));
  if(to.i>mouth && i<mouth)remaining=Math.max(remaining,to.i-mouth+octile(mouth-i,Math.max(0,Math.abs(j)-across)));
  if(to.i< -mouth && i> -mouth)remaining=Math.max(remaining,-to.i-mouth+octile(i+mouth,Math.max(0,Math.abs(j)-across)));
  const node={i,j,id,cost,previous,score:cost+1.23*remaining,closed:false};
  seen.set(id,node);push(heap,node);
 }
 visit(from.i,from.j,0,null);
 while(heap.length){
  const node=pop(heap);
  if(node!==seen.get(node.id))continue;
  if(node.i===to.i && node.j===to.j)return node;
  node.closed=true;
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
   if(!i&&!j)continue;
   visit(node.i+i,node.j+j,node.cost+(i&&j?Math.SQRT2:1),node);
  }
 }
 return null;
}

// Prefer an extra hand's breadth at turns. The first and last links can
// start right beside a wall, so keep their actual swept radius available.
function chord(a,b) {
 return straight(a[0],a[1],b[0],b[1],.07) ||
        ((!free(a[0],a[1],.36) || !free(b[0],b[1],.36)) && visible(a,b));
}

function simplify(raw) {
 const path=[raw[0]],last=raw.length-1;
 for(let i=0;i<last;){
  let lo=i+1,hi=last;
  if(chord(raw[i],raw[last]))lo=last;
  while(lo+1<hi){
   const mid=(lo+hi)>>1;
   if(chord(raw[i],raw[mid]))lo=mid;else hi=mid;
  }
  path.push(raw[lo]);i=lo;
 }
 // Pull each remaining detour towards the direct line. This removes grid
 // corners on open paving without cutting through stalls and flower beds.
 for(let i=1;i+1<path.length;i++){
  const a=path[i-1],b=path[i],c=path[i+1];
  if(chord(a,c) || (Math.hypot(b[0]-a[0],b[1]-a[1])<.85 && visible(a,c))){
   path.splice(i--,1);continue;
  }
  const x=c[0]-a[0],y=c[1]-a[1];
  const t=Math.max(.07,Math.min(.93,((b[0]-a[0])*x+(b[1]-a[1])*y)/(x*x+y*y)));
  const dx=a[0]+t*x-b[0],dy=a[1]+t*y-b[1];
  let low=0,high=1;
  for(let n=0;n<7 && (high-low)*Math.hypot(dx,dy)>.085;n++) {
   const u=(low+high)*.5,p=[b[0]+u*dx,b[1]+u*dy];
   if(free(p[0],p[1],.37)&&chord(a,p)&&chord(p,c)){low=u;path[i]=p}
   else high=u;
  }
 }
 return path;
}

// The live map asks again as the same visitor advances. Keep the chosen
// side of a column until a shorter leg opens up. A turn away, new goal or
// jump starts a fresh search. Return independent arrays to map consumers.
const previous=new WeakMap();
function remember(visitor,path) {
 previous.set(visitor,path);
 return path.map(p=>[p[0],p[1]]);
}
// Consume a bend only once the walker can safely reach the next leg.
// Retire it from the cached plan as well as the line shown on the map.
export function advanceLine(visitor,line) {
 if(!line || line.length<3)return false;
 const a=[visitor.x,visitor.y];
 let i=1;
 while(i+1<line.length){
  const p=line[i];
  if((p[0]-a[0])**2+(p[1]-a[1])**2>.26**2 || !visible(a,line[i+1]))break;
  i++;
 }
 if(i===1)return false;
 line.splice(1,i-1);
 previous.set(visitor,[a,...line.slice(1)]);
 return true;
}
function continueRoute(visitor,a,b) {
 const path=previous.get(visitor);
 if(!path || path.at(-1)[0]!==b[0] || path.at(-1)[1]!==b[1])return null;
 const [start,corner]=path;
 const dx=a[0]-start[0],dy=a[1]-start[1];
 const x=corner[0]-start[0],y=corner[1]-start[1];
 const length=Math.hypot(x,y);
 if(dx*dx+dy*dy>2.56 || (length>1.2 && (x*dx+y*dy<0 ||
    Math.abs(x*dy-y*dx)>.51*length)))return null;
 let i=1;
 // A corner already passed should not reappear behind the user when
 // the map refreshes. The very last centimetres may clear the actual
 // body even if they do not clear the planner's extra safety margin.
 while(i+1<path.length){
  const target=path[i+1];
  if(!chord(a,target)){
   const d=Math.hypot(a[0]-path[i][0],a[1]-path[i][1]);
   if(d>1.32 || !visible(a,target))break;
  }
  i++;
 }
 if(!visible(a,path[i]) || Math.hypot(path[i][0]-a[0],path[i][1]-a[1])<.12)return null;
 return [a,...path.slice(i)];
}

function street(from,a,b) {
 if(visible(a,b)){previous.delete(from);return [a,b]}
 const continuation=continueRoute(from,a,b);
 if(continuation)return remember(from,continuation);
 if(!known)known=new Uint8Array(width*height);
 const start=connect(a),end=connect(b);
 if(!start || !end)return null;
 let node=search(start,end);
 if(!node)return null;
 const raw=end.trail.slice();
 for(;node;node=node.previous)raw.push([node.i*cell,node.j*cell]);
 raw.push(...start.trail.reverse());
 return remember(from,simplify(raw.reverse()));
}


// The doors open into a wide strip of grass. A direct, collision-free line
// to the far end of the orchard would cross the ditches beside the gravel.
// Use the measured bends in both directions, with the same swept-body test
// as in the town. Preserve free choice of shorter routes within a field.
const gate=orchardRoute[0], gatePlans=new WeakMap();
function laneAt(y) {
 const i=orchardRoute.findIndex(p=>p[1]>=y);
 if(!i)return gate[0];
 if(i<0)return orchardRoute.at(-1)[0];
 const a=orchardRoute[i-1],b=orchardRoute[i];
 return a[0]+(b[0]-a[0])*(y-a[1])/(b[1]-a[1]);
}
function bends() {
 const out=[gate];
 for(let i=0;i<orchardRoute.length-1;){
  const a=orchardRoute[i];
  let last=i+1;
  for(let j=last+1;j<orchardRoute.length;j++){
   const b=orchardRoute[j];
   if(b[1]-a[1]>24)break;
   const slope=(b[0]-a[0])/(b[1]-a[1]);
   let drift=0;
   for(let k=i+1;k<j;k++){
    const p=orchardRoute[k];
    drift=Math.max(drift,Math.abs(a[0]+(p[1]-a[1])*slope-p[0]));
   }
   if(drift>.21)break;
   last=j;
  }
  out.push(orchardRoute[last]);i=last;
 }
 return out;
}
const laneBends=bends();

function orchard(from,a,b) {
 const back=a[1]>b[1],lo=back?b:a,hi=back?a:b;
 if(hi[1]<gate[1]+1.6 || hi[1]-lo[1]<5.1)return null;
 const crosses=lo[1]<gate[1];
 const inside=p=>Math.abs(p[0]-laneAt(p[1]))<2.88;
 // A short walk to a nearby tree or bench can go straight across the
 // grass. For longer trips rejoin the road, even after leaving the shelter.
 if(!crosses&&hi[1]-lo[1]<55&&(!inside(lo)||!inside(hi)))return null;
 // A fresh A* approach need not be computed for every step on a long walk.
 // Keep this cache separate from the field path consumed by advanceLine.
 let path=[lo];
 if(crosses){
  if(!gatePlans.has(from))gatePlans.set(from,{});
  path=street(gatePlans.get(from),lo,gate);
  if(!path)return null;
 }
 const begin=path.at(-1);
 const track=laneBends.filter(p=>p[1]>begin[1]+3.2 && p[1]<hi[1]-3.2);
 track.push(hi);
 for(const point of track){
  const start=path.at(-1);
  if(visible(start,point)){path.push(point);continue}
  // A free pin beside a lodge can require passing through a fence opening.
  // Fall back to the complete grid if an approach to a bend is obstructed.
  const detour=street({},start,point);
  if(!detour)return null;
  path.push(...detour.slice(1));
 }
 if(back)path.reverse();
 return path.map(p=>[p[0],p[1]]);
}

// Stationary geometry only. Pedestrians can give way as the visitor walks.
export function directions(from,to) {
 if(!from || !to || !free(from.x,from.y) || !free(to.x,to.y))return null;
 const a=[from.x,from.y],b=[to.x,to.y];
 const lane=orchard(from,a,b);
 if(lane){previous.delete(from);return lane}
 return street(from,a,b);
}
