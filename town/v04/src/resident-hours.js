// Who is out of doors at each hour. Hours are local, metres are world
// metres with Z up, and the camera looks along (sin yaw, cos yaw).
//
// The cast is fixed at 16:30, the hour it was surveyed for. Each resident
// has one stretch of the day on the street that contains that hour, so the
// town is whole in the original light and thins out differently towards
// midnight and dawn. Nothing here moves anyone: a resident who is indoors
// keeps the same route and clock, and only `item.away` says not to show,
// hear or collide with them.
import {linkShops,tradeOf,inMarketView} from './market-hours.js';
import {lane,hub,watch,inn,shore,squares,yards,rounds,steady} from './resident-hours-table.js';
const {hypot,min,max,sin,cos,floor,abs,imul}=Math;
const original=16.5,brief=.75;
const smooth=v=>{const a=max(0,min(1,v));return a*a*(3-2*a)};
const mix=(a,b,f)=>a+(b-a)*f;
// A stable share of 0..1 from a name. Loading order never changes it.
export function share(name,salt=0){
 let h=2166136261^salt;
 for(let i=0;i<name.length;i++)h=imul(h^name.charCodeAt(i),16777619);
 h=imul(h^h>>>15,2246822519);h=imul(h^h>>>13,3266489917);
 return ((h^h>>>16)>>>0)/4294967296;
}
// 1 on a trading square or at the inn, 0 in an ordinary lane.
export function bustle(district,x,y){
 const yard=yards[district];
 if(yard)return yard.bustle;
 const square=squares[district??'city'];
 if(!square)return 0;
 const [cx,cy,full,none]=square;
 return smooth((none-hypot(x-cx,y-cy))/(none-full));
}
const sample={};
function nominal(item,t){
 const guide=item.props.roadlife?.nominal;
 if(!guide)return null;
 return guide(t,sample);
}
// The share of a round spent among the lamps, from the route itself.
function roundBustle(item){
 const q=item.props,district=q.district;
 if(q.roadlife?.nominal){
  let sum=0;
  for(let i=0;i<16;i++){
   const p=nominal(item,i*23.7);
   sum+=bustle(district,p.x,p.y);
  }
  return sum/16;
 }
 if(q.roadwalk)return (bustle(district,-112,2)+bustle(district,-84,2)+bustle(district,-55,2))/3;
 return bustle(district,item.radius,0);
}
const moving=item=>Boolean(item.props.roadlife)||item.props.role==='walk';

// People who only make sense together: a conversation, two companions on
// either pavement, a customer and the seller they have come to. A unit
// arrives and leaves as one. A guest is never out without the host.
function gather(people){
 const units=[],of=new Map();
 const still=people.filter(a=>!moving(a)),walkers=people.filter(moving);
 const parent=new Map(people.map(a=>[a,a]));
 const find=a=>{while(parent.get(a)!==a)a=parent.get(a);return a};
 const counter=a=>a.props.role==='counter'||!!tradeOf(a);
 const place=a=>a.props.district??null;
 for(let i=0;i<still.length;i++)for(let j=i+1;j<still.length;j++){
  const a=still[i],b=still[j];
  if(place(a)!==place(b)||counter(a)||counter(b))continue;
  if(hypot(a.pose[0]-b.pose[0],a.pose[1]-b.pose[1])<1.8)parent.set(find(a),find(b));
 }
 // Companions keep abreast for the whole lap, not only where two
 // unrelated routes happen to cross.
 const times=[0,31.3,67.9,104.1,151.7,203.3];
 const guided=walkers.filter(a=>a.props.roadlife?.nominal);
 const tracks=new Map(guided.map(a=>[a,times.map(t=>{const p=nominal(a,t);return [p.x,p.y]})]));
 for(let i=0;i<guided.length;i++)for(let j=i+1;j<guided.length;j++){
  const a=guided[i],b=guided[j];
  if(place(a)!==place(b))continue;
  const u=tracks.get(a),v=tracks.get(b);
  if(u.every((p,k)=>hypot(p[0]-v[k][0],p[1]-v[k][1])<2.3))parent.set(find(a),find(b));
 }
 for(const a of people){
  const root=find(a);
  let unit=of.get(root);
  if(!unit){
   unit={members:[],hosts:[],guests:[],away:false,depth:0,walk:moving(a)};
   units.push(unit);of.set(root,unit);
  }
  unit.members.push(a);of.set(a,unit);
 }
 const named=new Map(people.map(a=>[a.props.name,a]));
 function serve(guest,host){
  if(guest===host||guest.hosts.includes(host))return;
  guest.hosts.push(host);host.guests.push(guest);
 }
 for(const a of walkers){
  const host=a.props.stop?.host;
  const item=host&&named.get('Road / '+a.props.district+' / '+host);
  if(item)serve(of.get(a),of.get(item));
 }
 // A hand at a workbench doesn't set the hours of a nearby porter.
 const sellers=still.filter(a=>counter(a)&&a.props.gesture!=='work');
 for(const a of still){
  if(counter(a))continue;
  let best=3.1,seller=null;
  for(const b of sellers){
   if(place(a)!==place(b))continue;
   const d=hypot(a.pose[0]-b.pose[0],a.pose[1]-b.pose[1]);
   if(d<best){best=d;seller=b}
  }
  if(seller)serve(of.get(a),of.get(seller));
 }
 // The green grocer's regular stands across the aisle. The stewards
 // of the weighing hall have a longer morning shift than the queue.
 for(const [guest,host] of [['Mira','Alba'],['Ludo','Rhea']]){
  const a=named.get('Road / market / '+guest),b=named.get('Road / market / '+host);
  if(a&&b)serve(of.get(a),of.get(b));
 }
 const quay=named.get('Road / medai / Joss'),smoker=named.get('Village 8 / jar');
 if(quay&&smoker)serve(of.get(quay),of.get(smoker));
 // The porters stop at the back of the apron seller's stand. They
 // inspect the stock without asking the proprietor to turn around.
 const linen=named.get('Village 6 / apron');
 for(const name of ['Inga','Bruno']){
  const porter=named.get('Road / medai / '+name);
  if(!porter||!linen)continue;
  const visitor=of.get(porter);
  visitor.delivery=of.get(linen);
  serve(visitor,visitor.delivery);
 }
 // Visiting pairs may belong to a regular customer, then to a stall.
 const depth=u=>u.hosts.length?1+max(...u.hosts.map(depth)):0;
 for(const u of units)u.depth=depth(u);
 return {units,of};
}

function trade(unit){
 const [a]=unit.members,q=a.props,several=unit.members.length>1;
 if(unit.walk){
  if(several)return 'companion';
  if(q.load)return 'porter';
  return q.stop||a.trug?'shopper':'stroller';
 }
 if(unit.stall||q.role==='counter')return q.gesture==='work'?'craft':'vendor';
 if(several||q.role==='talk'||q.role==='listen')return 'talker';
 if(q.role==='sit')return 'sitter';
 if(unit.hosts.length)return 'patron';
 return q.load?'hand':'idler';
}
const zone=unit=>unit.members[0].props.district??(unit.walk?'square':'city');

// Choose the night round from people who can plausibly be on it: no
// parcels, no basket and no business at a stall that would have to stay
// open for them.
function nightRound(units){
 const pools=new Map();
 for(const u of units){
  const [a]=u.members,key=zone(u);
  if(!rounds[key]||u.trade!=='stroller'&&u.trade!=='shopper'||u.hosts.length||a.trug||a.props.roadwalk||u.bustle<.5)continue;
  if(!pools.has(key))pools.set(key,[]);
  pools.get(key).push(u);
 }
 for(const [key,pool] of pools){
  const rank=u=>{
   const i=steady.indexOf(u.members[0].rig?.name);
   return (i<0?steady.length:i)+share(u.members[0].props.name,7);
  };
  pool.sort((a,b)=>rank(a)-rank(b));
  for(const u of pool.slice(0,rounds[key]))u.trade='watch';
 }
}

function timetable(units){
 const groups=new Map();
 for(const u of units){
  const [a]=u.members;
  u.name=a.props.name;
  u.bustle=u.walk?u.members.reduce((s,b)=>s+roundBustle(b),0)/u.members.length:
   u.members.reduce((s,b)=>s+bustle(b.props.district,b.pose[0],b.pose[1]),0)/u.members.length;
  u.trade=trade(u);
 }
 nightRound(units);
 for(const u of units){
  const key=zone(u)+'|'+u.trade;
  if(!groups.has(key))groups.set(key,[]);
  groups.get(key).push(u);
 }
 // Rank each trade within its own district. Arrival and departure use
 // different orders, so the first to open is not always the first home.
 for(const group of groups.values()){
  const n=group.length;
  for(const salt of [1,2]){
   group.sort((a,b)=>share(a.name,salt)-share(b.name,salt));
   group.forEach((u,i)=>{u[salt===1?'early':'late']=(i+share(u.name,salt+2))/n});
  }
 }
 for(const u of units){
  const yard=yards[u.members[0].props.district]??{};
  const f=u.bustle,a=lane[u.trade],b=hub[u.trade];
  if(u.trade==='watch'){
   u.on=mix(watch[0],watch[1],u.early);u.off=mix(watch[2],watch[3],u.late);
   continue;
  }
  u.on=mix(mix(a[0],b[0],f),mix(a[1],b[1],f),u.early);
  u.off=mix(mix(a[2],b[2],f),mix(a[3],b[3],f),u.late);
  const working=u.trade==='craft'||u.trade==='hand'||u.trade==='vendor'||u.trade==='porter';
  if(yard.inn&&u.trade!=='porter'){
   if(!working)u.on=mix(inn.guest[0],inn.guest[1],u.early);
   u.off=mix(inn.late[0],inn.late[1],u.late);
  }
  if(yard.shore&&!u.walk)u.on=mix(shore[0],shore[1],u.early);
 }
 for(const u of units){
  if(u.stall?.[7])u.off=u.stall[7];
  if(u.name==='Road / market / Rhea'){u.on=6.65;u.off=20.5}
  if(u.name==='Road / market / Ludo')u.off=20.1;
 }
 // A stall opens before its first customer and shuts after the last.
 const order=[...units].sort((a,b)=>b.depth-a.depth);
 for(const u of order)for(const host of u.hosts){
  if(u.delivery===host){
   u.on=max(u.on,host.on+.25);u.off=min(u.off,host.off-.25);
  }else{
   host.on=min(host.on,u.on-.25);host.off=max(host.off,u.off+.25);
  }
 }
 for(const u of units){
  if(!(u.on<original-.4&&u.off>original+.4&&u.off-u.on<24))throw Error('Hours of '+u.name);
 }
 return order;
}
// One stretch per day. `on` may be negative and `off` may pass midnight.
// The same minute can arrive one ULP early after a negative wrap. Apply
// the same sub-microsecond tolerance at both ends of the half-open shift.
const out=(u,hour)=>{const d=hour-u.on+1e-10;return d-24*floor(d/24)<u.off-u.on};

export function residentHours(people,options={}){
 const far=options.far??180,near=options.near??6,baseCone=cos(options.cone??1.187);
 let cone=baseCone;
 const sun=options.sun??null;
 // By default nobody ever changes inside the picture, so a visitor who
 // stands and watches all evening keeps the people in front of them. With
 // `patience` (minutes on the dial) set, someone who has been kept that
 // long may go or come in view, provided they are at least `discreet`
 // metres off and no other such change happened in the last `spacing`
 // seconds. The furthest candidate goes first.
 const patience=(options.patience??Infinity)*1,discreet=options.discreet??18,spacing=options.spacing??2.5;
 const {units,of}=gather(people),shops=linkShops(of);
 // Guests before hosts. Leaving walks this list forwards, arriving
 // walks it backwards.
 const leaving=timetable(units),arriving=[...leaving].reverse();
 for(const a of people)a.away=false;
 let lastT,lastHour,px,py,pending=0,version=0,present=people.length,shown=-Infinity,inView=0;
 const eye={x:0,y:0,z:0,fx:0,fy:1,fz:0,night:0};
 function viewport(aspect,fov,night=0){
  const dy=Math.tan(fov*Math.PI/360);
  cone=min(baseCone,1/Math.hypot(1,dy*aspect,dy)-.021);
  eye.night=night;
 }
 function inSight(x,y,z,guard=near){
  const dx=x-eye.x,dy=y-eye.y,dz=z-eye.z,d=hypot(dx,dy,dz);
  if(d<guard)return true;
  if(d>far)return false;
  return dx*eye.fx+dy*eye.fy+dz*eye.fz>cone*d;
 }
 // A long evening shadow can lie across the view while its owner stands
 // behind the camera. Test the far end of it as well.
 function seen(unit){
  if(unit.stall&&inMarketView(unit.stall,eye,sun,cone,near))return true;
  for(const a of unit.members){
   const p=a.pose,x=p[0],y=p[1],z=p[2];
   if(inSight(x,y,z+.9))return true;
   if(sun){
    const k=min(43,1.94/max(.045,sun.z)),u=x-sun.x*k,v=y-sun.y*k;
    // Keep a margin for shadows just behind the observer. The
    // visitor's full clearance applies to the actual person above.
    if(inSight(u,v,z,near*.6)||inSight(.5*(x+u),.5*(y+v),z,near*.6))return true;
   }
  }
  return false;
 }
 // After a change of hour by hand, nobody may arrive on the very spot
 // where the visitor stands. They come in once the visitor has moved on.
 function underfoot(unit,viewer){
  if(!viewer||viewer.fly)return false;
  for(const a of unit.members){
   const room=(unit.walk?1.45:.95)+(a.reach??.32);
   if(hypot(a.pose[0]-viewer.x,a.pose[1]-viewer.y)<room)return true;
  }
  return false;
 }
 function distance(unit){
  let d=Infinity;
  for(const a of unit.members)d=min(d,hypot(a.pose[0]-eye.x,a.pose[1]-eye.y,a.pose[2]+.9-eye.z));
  return d;
 }
 function set(unit,away){
  unit.away=away;unit.kept=0;
  shops.flip(unit,away);
  for(const a of unit.members)a.away=away;
  present+=away?-unit.members.length:unit.members.length;
  return unit.members.length;
 }
 // Call once per frame before anyone is posed. `viewer` is the camera in
 // the walk, including in flight, or null for a still or a film frame.
 // Returns how many residents changed.
 function update(t,hour,viewer=null){
  const h=Number.isFinite(hour)?hour-24*floor(hour/24):original;
  // Redrawing a frozen frame must not flush transitions deferred in view.
  if(t===lastT&&h===lastHour&&viewer&&px===viewer.x&&py===viewer.y)return 0;
  const dt=t-lastT;
  let cut=lastT===undefined||!(dt>0)||dt>1.2||!viewer;
  if(!cut){
   const turn=h-lastHour,step=abs(turn-24*Math.round(turn/24));
   // The dial runs at one minute per second. Anything faster is a hand
   // on the dial or a preset, and the whole town changes with the light.
   if(step>dt/20+.0002)cut=true;
   else if(px!==undefined&&hypot(viewer.x-px,viewer.y-py)>max(3.2,18*dt+.4)&&!viewer.fly)cut=true;
  }
  // Which way the clock is running, or 0 while it stands still.
  let flow=0;
  if(!cut&&h!==lastHour){
   const turn=h-lastHour;
   flow=turn-24*Math.round(turn/24)<0?-1:1;
  }
  const idle=!cut&&h===lastHour&&!pending;
  lastT=t;lastHour=h;px=viewer?.x;py=viewer?.y;
  if(idle)return 0;
  if(viewer){
   const pitch=viewer.pitch??0,yaw=viewer.yaw??0,c=cos(pitch);
   eye.x=viewer.x;eye.y=viewer.y;eye.z=viewer.eye??1.62;
   eye.fx=sin(yaw)*c;eye.fy=cos(yaw)*c;eye.fz=sin(pitch);
  }
  let changed=0;
  pending=0;
  // Someone kept in view past their hour may be due back, or due home,
  // before the visitor finally looks away. Skip that short absence or
  // that short appearance instead of showing a blink of it.
  const soon=h+flow*brief;
  let overdue=null,reach=discreet;
  // Seconds of scene time are minutes on the dial.
  const kept=u=>{
   if(u.stall)return;
   u.kept=(u.kept||0)+dt;
   if(u.kept<patience||t-shown<spacing)return;
   const d=distance(u);
   if(d>reach){reach=d;overdue=u}
  };
  for(const u of leaving){
   if(u.away)continue;
   if(out(u,h)){u.kept=0;continue}
   if(u.guests.some(g=>!g.away)){pending++;continue}
   if(out(u,soon))continue;
   if(!cut&&seen(u)){pending++;kept(u);continue}
   changed+=set(u,true);
  }
  for(const u of arriving){
   if(!u.away)continue;
   if(!out(u,h)){u.kept=0;continue}
   if(u.hosts.some(g=>g.away)){pending++;continue}
   if(cut){
    if(underfoot(u,viewer)){pending++;continue}
   }else{
    if(!out(u,soon))continue;
    if(seen(u)){pending++;kept(u);continue}
   }
   changed+=set(u,false);
  }
  if(overdue){
   changed+=set(overdue,!overdue.away);
   shown=t;pending--;inView++;
  }
  if(changed)version++;
  return changed;
 }
 return {update,viewport,units,closed:shops.closed,
  // The timetable alone, without waiting for the visitor to look away.
  wanted:(item,hour)=>out(of.get(item),hour-24*floor(hour/24)),
  unit:item=>of.get(item),
  get pending(){return pending},get version(){return version},get present(){return present},
  // How many units `patience` has let change inside the picture so far.
  get inView(){return inView}};
}
