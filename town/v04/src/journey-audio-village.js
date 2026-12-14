// The rural cast contains both resting people and travellers whose standing
// template is animated by roadlife. Only a gathering gets a murmur. A single
// worker at a loom or a visitor alone on a pier never sounds like a crowd.
const {sin,hypot,min,max}=Math;
const between=(lo,hi)=>lo+(hi-lo)*Math.random();
function fade(a,b,x){
  const f=max(0,min(1,(x-a)/(b-a)));
  return f*f*(3-2*f);
}

export function villageAudio(cast,bearing,clip){
  const still=cast.filter(o=>o.props.district&&o.props.district!=='city'&&!o.props.roadlife&&o.props.role!=='walk');
  if(!still.length)return null;
  const gatherings=[],workers=[],hosts=new Map();
  for(const actor of still){
    const a=actor.pose,{district,role}=actor.props;
    const seated=role==='talk'||role==='listen'||role==='sit';
    const z=a[2]+(a[10]||1.7)*(seated?.64:.858);
    let group=gatherings.find(g=>g.site===district&&hypot(g.x-a[0],g.y-a[1],g.z-z)<4.45);
    if(!group){
      group={site:district,x:a[0],y:a[1],z,n:0,talk:false,phase:.71*a[0]-.27*a[1],visits:[],members:[]};
      gatherings.push(group);
    }
    group.members.push(actor);group.n++;
    group.x+=(a[0]-group.x)/group.n;
    group.y+=(a[1]-group.y)/group.n;
    group.z+=(z-group.z)/group.n;
    group.talk||=role==='talk';
    hosts.set(actor.props.name,group);
    if(role==='counter'){
      // A sawyer can share the weaver's clothing. Known trades take
      // precedence over the costume when choosing the material.
      const wood=district==='cooper'||district==='sawyer';
      const cloth=/linen|damask|weaver/.test(actor.rig?.name)||district==='dyer'||district==='wool';
      workers.push({point:[a[0],a[1],a[2]+1.013],wood,cloth,actor});
    }
  }
  // A visitor's public stopBeat advances from 0 to 1 only for the
  // duration of a visit. Resolve the named host once, outside the mixer.
  for(const person of cast){
    const {district,stop}=person.props;
    if(stop?.host)hosts.get('Road / '+district+' / '+stop.host)?.visits.push(person);
  }
  const groups=gatherings.filter(g=>g.n>1||g.talk||g.visits.length);
  let next=0,trade=null;
  function reset(){next=0;trade=null}
  function mix(listener,time){
    let total=0,pan=0,spread=0,clarity=0,enclosure=0;
    let waiting=false;
    for(const g of groups){
      if(Math.abs(g.x-listener.x)>32||Math.abs(g.y-listener.y)>32)continue;
      const {d,side,back}=bearing(g.x,g.y,g.z);
      if(d>=32)continue;
      let present=0,talk=false;
      for(const a of g.members)if(!a.away){present++;if(a.props.role==='talk')talk=true}
      if(!present)continue;
      let visit=0;
      for(const guest of g.visits){
        if(guest.away)continue;
        const beat=guest.stopBeat;
        if(!beat||beat>=1)continue;
        const p=guest.pose,within=fade(6.08,2.84,hypot(p[0]-g.x,p[1]-g.y));
        visit=max(visit,within*fade(.008,.193,beat)*fade(.982,.744,beat));
      }
      if(g.visits.length)waiting=true;
      const activity=.72+.179*sin(time*.891+g.phase)+.102*sin(time*1.773-g.phase);
      const n=min(1,.536+.122*present+(talk?.163:0));
      const weight=activity*n*(1-.28*back)*(present>1||talk?1+.29*visit:visit);
      enclosure+=n*fade(27,4,d);
      // Average directions by audible energy. Passing between two groups
      // doesn't throw the existing conversation loop from ear to ear.
      const near=weight*fade(19,2,d);
      total+=near;pan+=near*side;
      clarity+=near*(1-.45*back)*fade(21,2,d);
      spread+=weight*fade(32,4,d);
    }
    // Remain eligible for a slow idle update while a lone host is waiting
    // so the first greeting also reaches a motionless listener.
    if(!spread&&!waiting)return null;
    return {shelter:1-Math.exp(-.79*enclosure),near:.269*(1-Math.exp(-1.56*total)),pan:.71*pan/max(.09,total),
      cut:1140+2180*clarity/max(.09,total),bed:.149*(1-Math.exp(-.92*spread))};
  }
  function events(listener,time,dark){
    if(time<next)return;
    let nearest,dist=11.5;
    for(const w of workers){
      if(w.actor.away)continue;
      const [x,y,z]=w.point;
      if(Math.abs(x-listener.x)>dist||Math.abs(y-listener.y)>dist)continue;
      const d=hypot(x-listener.x,y-listener.y,z-listener.z);
      if(d<dist){dist=d;nearest=w}
    }
    if(!nearest){trade=null;next=time+.34;return}
    if(!trade){trade=nearest;next=time+between(.41,1.23);return}
    trade=nearest;
    // The sell/work gestures extend a hand between 0.135 and 0.782 of
    // the loop. Leave a margin for the sound to cross the shop front.
    // Recheck proximity instead of queuing a sound at a shop we've left.
    const {props,pose}=trade.actor,phase=pose[3]/(2*Math.PI);
    if((props.gesture==='sell'||props.gesture==='work')&&(phase<.18||phase>.69)){
      next=time+.147;return;
    }
    const key=trade.wood?'wood':trade.cloth?'linen':Math.random()<.59?'wood':'basket';
    const level=between(.113,.167)*fade(11.5,5,dist);
    clip(key,between(.89,1.124),level,0,5280,dist/343,trade.point,3.77);
    if(key==='wood'&&Math.random()<.38)
      clip('linen',between(.98,1.16),level*.582,0,3710,between(.29,.67),trade.point,3.67);
    next=time+between(4.17,10.62)*(1+.79*dark);
  }
  return {mix,events,reset};
}
