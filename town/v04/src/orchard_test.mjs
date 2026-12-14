// From the local play directory, run node town/v04/src/orchard_test.mjs.
// No DOM or renderer. Exercise the exact controller and the map's planner.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {landmarks, plan, orchardRoute, free, ground, step, straight, bodyRadius} from './traverse.js';
import {directions} from './directions.js';

const profile=JSON.parse(readFileSync(new URL('./orchard-profile.json',import.meta.url),'utf8'));
const byId=id=>landmarks.find(l=>l.id===id);
const near=(a,b,tol=1e-6)=>assert.ok(Math.abs(a-b)<tol,`Expected ${b}, got ${a}`);
const length=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const between=(a,b,t)=>[a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])];
const centre=profile.road.map(r=>r[2]);
function point(y){
 const k=centre.findIndex(q=>q[1]>y);
 const a=centre[k-1],b=centre[k],f=(y-a[1])/(b[1]-a[1]);
 return [a[0]+f*(b[0]-a[0]),a[2]+f*(b[2]-a[2])];
}
assert.equal(landmarks.length,new Set(landmarks.map(a=>a.id)).size);
assert.equal(byId('north').title,'北のアーチ');
assert.equal(byId('gallery').title,'北西の回廊');
assert.equal(byId('orchard').y,328.4);
assert.deepEqual(orchardRoute[0],[0,335]);
assert.deepEqual(orchardRoute.at(-1),[35.039,740]);
for(const [x,y] of orchardRoute){
 const [xx,z]=point(y);
 near(x,xx,.0007);
 if (y>=335.46)near(ground(x,y),z,.0007);
 else if(y<=335.31)near(ground(x,y),.052); // 11 mm sill over the road
 else assert.ok(ground(x,y)>=z && ground(x,y)<=.052);
}
const meadow=byId('meadow');
near(meadow.x,15.474);near(meadow.y,415);
near(ground(meadow.x,meadow.y),2.519);
const eye=ground(meadow.x,meadow.y)+1.62;
near(eye,4.139);
for(const [id,title,x,y,z] of [
  ['wayside','石垣の曲がり道',37.696,536,4.481],
  ['rise','見返りの丘',38.042,724,6.946]
]){
 const site=byId(id);
 assert.equal(site.title,title);
 near(site.x,x);near(site.y,y);near(ground(x,y),z);
}

let segments=0,journeys=0,distance=0;
function traverse(path,hz=30,speed=4.8){
 const p={x:path[0][0],y:path[0][1]};
 assert.ok(free(p.x,p.y));
 let travelled=0;
 for(let j=1;j<path.length;j++){
  const a=path[j-1],b=path[j],d=length(a,b);
  if(!d)continue;
  assert.ok(straight(...a,...b),`Obstructed link ${a} to ${b}`);
  const n=Math.ceil(d*hz/speed);
  for(let i=0;i<n;i++){
   const [x,y]=between(a,b,(i+1)/n);
   step(p,x-p.x,y-p.y,[]);
   near(p.x,x);near(p.y,y);
   assert.ok(free(p.x,p.y));
   assert.ok(Number.isFinite(ground(p.x,p.y)));
  }
  segments++;travelled+=d;
 }
 journeys++;distance+=travelled;
 return travelled;
}
// Test walking, running, simulated long frames and both travel directions.
const spine=[[0,308],[0,328.4],[0,334.61],...orchardRoute];
for(const [hz,speed] of [[8,6.2],[15,1.25],[30,4.8],[60,1.65],[120,5.4]]){
 const out=traverse(spine,hz,speed),back=traverse([...spine].reverse(),hz,speed);
 near(out,back);
}
// Both directions between every static spawn. Each planned segment is also
// passed through the actual swept-circle solver, including the city streets.
for(const a of landmarks)for(const b of landmarks){
 if(a===b)continue;
 assert.ok(free(a.x,a.y),a.id);
 const path=directions({...a},b);
 assert.ok(path,`${a.id} cannot reach ${b.id}`);
 traverse(path,8,6.2);
}
for(const [x,y] of [[-11.69,357.72],[20.1,386.60]]){
 const a={x,y},b=byId('orchard');
 const d=traverse(directions(a,b));
 assert.ok(d<1.42*length([a.x,a.y],[b.x,b.y]),'Farm entrance obstructed');
 traverse(directions(b,a));
}
assert.ok(straight(4.2,356.9,-11.69,356.9));
assert.ok(straight(7.8,385.8,20.10,385.8));
assert.ok(!straight(4.2,350.,-10.8,350.));
assert.ok(!straight(7.4,379.,16.,379.));
for(const [x,y] of [[-10.8,361.7],[21.,390.6]])assert.ok(!free(x,y,0));
for(const side of [-1,1]){
 assert.ok(straight(side*1.79,332,side*1.79,339));
 assert.ok(!straight(side*1.84,332,side*1.84,339));
 assert.ok(!free(side*3.042,334.61));
 const p={x:side*3.09,y:332.};
 step(p,0.,22.,[]);
 assert.ok(p.y<334.61,'Walked through a pier');
}
// The shelter has an open western side, four narrow posts, two benches,
// a back board and a water cask. Walk its full central aisle both ways.
const shelter=[48.291,719.];
const roadEast=[point(719)[0],719.];
const aisle=[[48.27,715.5],[48.27,722.25]];
const shelterApproach=[roadEast,shelter];
for(const path of [shelterApproach,aisle]){
 traverse(path);traverse([...path].reverse());
}
for(const [x,y] of [[48.291+.986,719.978],[48.291-1.255,719.-2.251],
                    [47.264,716.131],[45.291,530.35],[29.792,725.2],[28.32,533.09]])
 assert.ok(!free(x,y),`Unprotected at ${x},${y}`);
assert.ok(!straight(31,533,25,533),'Stone wall gate collision missing');
for(const [x,y] of [shelter,[27.25,538.22],[30.31,538.22],[30.72,724.5],[44.16,531.2]]){
 assert.ok(free(x,y),`Path obstructed at ${x},${y}`);
 const start={x,y};
 const home=byId(y>701?'rise':'wayside');
 traverse(directions(start,home));traverse(directions(home,start));
}
for(const p of plan.circles.filter(p=>['boulder','wayside'].includes(p.kind)))
 assert.ok(!free(p.x,p.y),`Collider missing at ${p.x},${p.y}`);
const end={x:35.039,y:740};
assert.ok(free(end.x,end.y));
step(end,0,1e4,[]);
near(end.y,740.01,.001);
assert.ok(!free(35.039,740.025));
step(end,0,-.8,[]);
assert.ok(end.y<739.22,'Trapped at the outer limit');

let maxRise=0,maxGrade=0,maxHeadError=0;
for(let i=0;i<=40600;i++){
 const y=334.+i*.01,[x,z]=y<335.?[0,.052]:point(y);
 assert.ok(free(x,y));
 for(const d of [-1.56,-1.,0.,1.,1.56])assert.ok(free(x+d,y),`Narrow at ${y}`);
 const zz=ground(x,y);
 if(y>=335.47)maxHeadError=Math.max(maxHeadError,Math.abs(zz-z));
 if(y>=335.47 && y<739.98)maxGrade=Math.max(maxGrade,Math.abs(zz-ground(point(y+.01)[0],y+.01))/.01);
 if(y<=336.)for (const d of [0,-2,2,-4,4])
   maxRise=Math.max(maxRise,Math.abs(ground(d,y)-ground(d,y+.01)));
}
assert.ok(maxRise<.005 && maxGrade<.047 && maxHeadError<.001,JSON.stringify({maxRise,maxGrade,maxHeadError}));
const maskWidth=2*Math.min(...plan.obstacles.filter(x=>x.kind==='leaf').flatMap(p=>p.points.map(a=>Math.abs(a[0]))));
const physicalWidth=2*profile.hinges[0][4];
near(physicalWidth,4.206,.001);
assert.ok(maskWidth>4.17&&maskWidth<=physicalWidth);
console.log(JSON.stringify({landmarks:landmarks.length,journeys,segments,
 simulatedTravelM:Math.round(distance),meadowEyeM:eye,profilePoints:orchardRoute.length,
 physicalWidthM:physicalWidth,collisionWidthM:maskWidth,centreClearanceM:maskWidth-2*bodyRadius,
 bodyLimitM:740.01,maxRisePerCmM:maxRise,maxRoadGrade:maxGrade,maxReferenceErrorM:maxHeadError},null,2));
