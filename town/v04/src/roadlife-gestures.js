import {benchKey,workbench} from './bench-work.js';
import {plays} from './trade-reach.js';

// Build a small set of shared upper-body clips once, on the same half
// float palette used by the clock square. No per-frame skeleton upload:
// the colour pass, shadows and ground contacts see the same row number.
//
// People who stand in a district get loops of the same length as their
// standing loop, with several phrases in each (roadlife-replies-moves.js).
// At every key between two phrases the loop is the untouched standing
// pose, so a person can enter a phrase from the plain loop and leave it
// again there. roadlife-replies.js decides which phrases are played.
// Legs, pelvis and lower spine are never written: those rows are the
// standing loop's own numbers.
import {DataUtils,Vector3,Quaternion,Matrix4,Euler} from '../../../work/node_modules/three/build/three.module.js';
import {loads} from './roadlife-goods.js';
import {holdCrate} from './parcel-crate-pose.js';
import {sackHands} from './parcel-grip.js';
import {holdJug} from './jug-hands.js';
import {layouts,manners,arrivals,compose} from './roadlife-replies-moves.js';
import {troupe,company} from './roadlife-replies.js';
const {sin,cos,max,min,PI,sqrt,floor}=Math,tau=2*PI;
const {toHalfFloat,fromHalfFloat}=DataUtils;
const point=(x=0,y=0,z=0)=>new Vector3(x,y,z);
const turn=(x,y=0,z=0)=>new Quaternion().setFromEuler(new Euler(x,y,z,'ZYX'));
const align=(a,b)=>new Quaternion().setFromUnitVectors(a.clone().normalize(),b.clone().normalize());
const difference=(a,b)=>a.clone().sub(b);
const smooth=t=>{const u=min(1,max(0,t));return u*u*(3-2*u)};
// Measured from the ten existing wardrobe fits, in 1/10000 of standing
// height: neck pivot, shoulder, elbow, wrist and centre of the palm.
const fittings={
 linen:[0,-88,8445,957,-212,7926,1929,-261,6896,2615,-1124,6172,2777,-1555,5715],
 weaver:[0,-54,8635,1042,-60,8037,1976,-113,7013,2673,-1096,6355,2811,-1565,5933],
 fish:[0,-66,8615,1059,-92,8016,2003,-103,6951,2740,-1143,6253,2887,-1641,5805],
 jar:[0,-66,8482,967,-192,7964,1937,-234,6920,2625,-1097,6190,2767,-1533,5740],
 wicker:[0,-46,8482,960,-176,7963,1935,-214,6914,2621,-1068,6179,2784,-1493,5717],
 verger:[0,-52,8612,1032,-52,8018,1959,-119,7012,2637,-1074,6372,2770,-1532,5960],
 damask:[0,-20,8462,957,-153,7946,1930,-184,6891,2611,-1028,6153,2769,-1448,5694],
 apron:[0,-65,8617,1045,-78,8022,1981,-115,6985,2690,-1116,6314,2830,-1595,5884],
 tallhat:[0,-59,8597,1053,-80,7999,1993,-101,6947,2715,-1120,6262,2860,-1610,5822],
 umbrella:[0,-16,8445,954,-149,7930,1925,-180,6876,2605,-1019,6138,2770,-1435,5673]
};
export function joint(name,index,side=1){
 const j=fittings[name],i=index*3;
 return point(side*j[i]*.0001,j[i+1]*.0001,j[i+2]*.0001);
}
function matrix(q,rest,pivot){
 const m=new Matrix4().makeRotationFromQuaternion(q);
 return m.setPosition(difference(pivot,rest.clone().applyQuaternion(q)));
}
function swing(rig,bones,origin,q){
 const m=matrix(q,origin,origin);
 for(const key of bones)rig[key].premultiply(m);
}

// Two segment arm solve. Elbows stay outside the ribs. The final wrist
// points along the load, so neither palm drifts from the side as it bobs.
function grasp(rig,name,side,goal,tip,cup){
 const lr=side>0?'l':'r',top='upperarm_'+lr,fore='lowerarm_'+lr,hand='hand_'+lr;
 const A=joint(name,1,side),B=joint(name,2,side),C=joint(name,3,side),P=joint(name,4,side);
 const shoulder=A.clone().applyMatrix4(rig[top]);
 const axis=difference(B,A),lower=difference(C,B),palm=difference(P,C);
 const grip=cup&&new Quaternion().fromArray(cup[side===1?0:1]).normalize();
 const direction=grip?palm.clone().applyQuaternion(grip):point(-.012*side,-.058,-.016).normalize().multiplyScalar(palm.length());
 // A load that is tipped takes the palms round with it.
 if(tip)direction.applyQuaternion(tip);
 const wrist=difference(goal,direction),toward=difference(wrist,shoulder);
 const d=toward.length(),l=axis.length(),r=lower.length(),f=toward.normalize();
 const extension=min(l+r-.0001,d);
 const projection=(l*l-r*r+extension*extension)/(2*extension);
 const bend=point(.68*side,.89,-.31);
 bend.addScaledVector(f,-bend.dot(f)).normalize();
 const elbow=shoulder.clone().addScaledVector(f,projection).addScaledVector(bend,sqrt(max(0,l*l-projection*projection)));
 const upper=align(axis,difference(elbow,shoulder));
 const lowerRot=align(lower.clone().applyQuaternion(upper),difference(wrist,elbow)).multiply(upper);
 const palmRot=grip?(tip?grip.premultiply(tip):grip):align(palm.clone().applyQuaternion(lowerRot),direction).multiply(lowerRot);
 rig[top]=matrix(upper,A,shoulder);rig[fore]=matrix(lowerRot,B,elbow);rig[hand]=matrix(palmRot,C,wrist);
}
// Reach the work itself, in world centimetres. Constrain the wrist to the
// reach sphere, so a taller work surface never stretches a short forearm.
// The elbow stays outboard and under the line of the reach.
function setPalm(row,bones,name,height,key,rest,side=-1){
 const ids=side<0?['upperarm_r','lowerarm_r','hand_r']:['upperarm_l','lowerarm_l','hand_l'],m=unpack(row,bones,ids);
 const [A,B,C,H]=[1,2,3,4].map(j=>joint(name,j,side));
 const shoulder=A.clone().applyMatrix4(m[ids[0]]),u=difference(B,A),v=difference(C,B),p=difference(H,C);
 const f=point(key.cross,-1,-key.down).normalize();
 const hand=align(p.clone().applyQuaternion(rest),f).multiply(rest);
 hand.premultiply(new Quaternion().setFromAxisAngle(f,key.roll));
 const goal=point(key.x,-key.y,key.z).multiplyScalar(.01/height);
 const ray=goal.sub(p.applyQuaternion(hand)).sub(shoulder);
 const l=u.length(),r=v.length(),d=max(Math.abs(l-r)+.0001,min(l+r-.00048,ray.length()));
 ray.normalize();
 const proj=(d*d+l*l-r*r)/(2*d),rise=sqrt(max(0,l*l-proj*proj));
 const bend=point(side*.59,.33,-.82);
 bend.addScaledVector(ray,-bend.dot(ray)).normalize();
 const elbow=shoulder.clone().addScaledVector(ray,proj).addScaledVector(bend,rise);
 const wrist=shoulder.clone().addScaledVector(ray,d);
 const upper=align(u,difference(elbow,shoulder));
 const lengthwise=difference(wrist,elbow);
 const lower=align(v.clone().applyQuaternion(upper),lengthwise).multiply(upper);
 // Let the forearm turn with the palm instead of creasing the cuff.
 lower.slerp(align(v.clone().applyQuaternion(hand),lengthwise).multiply(hand),.46);
 m[ids[0]]=matrix(upper,A,shoulder);m[ids[1]]=matrix(lower,B,elbow);m[ids[2]]=matrix(hand,C,wrist);
 pack(row,bones,m,ids,true);
}
const arms=['upperarm_l','lowerarm_l','hand_l','upperarm_r','lowerarm_r','hand_r'];
const chest=['spine_02','spine_03','clavicle_l','clavicle_r','neck_01','head',...arms];
function unpack(row,bones,keys){
 const m={};
 for(const key of keys){
  const i=bones[key]*12,f=j=>fromHalfFloat(row[i+j]);
  m[key]=new Matrix4().set(f(0),f(1),f(2),f(3),f(4),f(5),f(6),f(7),f(8),f(9),f(10),f(11),0,0,0,1);
 }
 return m;
}
// three's half conversion truncates. Pick the nearest representable value
// for the long lever arms in a carry or reach so the wrist stays joined.
function roundedHalf(x){
 const a=toHalfFloat(x),v=fromHalfFloat(a);
 if(v===x || (a&32767)>=31743)return a;
 const b=a+(Math.abs(v)<Math.abs(x)?1:-1);
 return Math.abs(x-fromHalfFloat(b))<Math.abs(x-v)?b:a;
}
function pack(row,bones,m,keys,carrying=false){
 for(const key of keys){
  const e=m[key].elements,i=bones[key]*12;
  const encode=carrying&&arms.includes(key)?roundedHalf:toHalfFloat;
  for(let k=0;k<12;k++)row[i+k]=encode(e[(k%4)*4+floor(k/4)]);
 }
}
// One phrase key on a standing pose. `ch` holds the angles named in
// roadlife-replies-moves.js, `side` is the busy hand. Returns the load's
// place and the bones that were moved.
function shape(row,bones,name,load,side,ch){
 const lean=ch.tx||ch.ty||ch.tz,look=ch.hx||ch.hy||ch.hz;
 const m=unpack(row,bones,lean?chest:['neck_01','head',...arms]),moved=new Set();
 if(lean){
  // The chest turns about the small of the back, a quarter of the
  // height under the neck. The belly and everything below stay put.
  const waist=joint(name,0).add(point(0,.012,-.25)).applyMatrix4(m.spine_02);
  swing(m,chest,waist,turn(ch.tx||0,ch.ty||0,ch.tz||0));
  for(const key of chest)moved.add(key);
 }
 if(look){
  swing(m,['neck_01','head'],joint(name,0).applyMatrix4(m.neck_01),turn(ch.hx||0,ch.hy||0,ch.hz||0));
  moved.add('neck_01').add('head');
 }
 let parcel;
 if(load){
  parcel=hold(m,name,load,ch);
  for(const key of arms)moved.add(key);
 }else for(const [tag,s] of [['D',side],['O',-side]]){
  const v=k=>ch[tag+k]||0;
  if(!(v('sx')||v('sy')||v('sz')||v('ex')||v('ey')||v('ez')||v('wx')||v('wy')||v('wz')))continue;
  const lr=s>0?'l':'r',top='upperarm_'+lr,fore='lowerarm_'+lr,hand='hand_'+lr;
  swing(m,[top,fore,hand],joint(name,1,s).applyMatrix4(m[top]),turn(v('sx'),-s*v('sy'),s*v('sz')));
  swing(m,[fore,hand],joint(name,2,s).applyMatrix4(m[fore]),turn(v('ex'),s*v('ey'),s*v('ez')));
  swing(m,[hand],joint(name,3,s).applyMatrix4(m[hand]),turn(v('wx'),s*v('wy'),s*v('wz')));
  moved.add(top).add(fore).add(hand);
 }
 pack(row,bones,m,moved,load);
 return parcel;
}
// Both palms on the load, which hangs from the shoulders. `ch` may raise,
// shift or tip it (the l channels of roadlife-replies-moves.js): the arms
// are solved again for each key, so the palms never leave its sides.
function hold(m,name,load,ch){
 if(load==='crate')return holdCrate(m,name,ch,joint);
 if(load==='jug')return holdJug(m,name,ch,joint);
 const [size,base,grip]=loads[load];
 const a=joint(name,1).applyMatrix4(m.upperarm_l);
 const b=joint(name,1,-1).applyMatrix4(m.upperarm_r);
 const centre=a.add(b).multiplyScalar(.5);
 // The hands and load share their pivot in shoulder space.
 // Allow for the actual apron front, including the walking folds. This
 // shift moves both wrists with the object. The woven sack has its own
 // grip contour and needs extra room only on the long shop apron.
 centre.x*=.74;
 centre.y-=name==='apron'?.192:.182;
 centre.z-=.191;
 const tipped=ch&&ch.lp||0,pitch=.095+tipped,rotation=turn(pitch);
 if(ch){centre.x+=ch.lx||0;centre.y+=ch.ly||0;centre.z+=ch.lz||0}
 for(const side of [1,-1])grasp(m,name,side,centre.clone().add(point(side*grip,0,0).applyQuaternion(rotation)),tipped?turn(tipped):null,sackHands[name]);
 return centre.add(point(0,0,-base).applyQuaternion(rotation)).toArray().concat(pitch,size);
}
function animate(row,bones,name,kind,load,sign,u){
 const m=unpack(row,bones,['neck_01','head',...arms]);
 const browse=kind==='browse',stop=kind==='visit',working=kind==='work'||kind==='sell';
 const wave=sin(u*tau),cue=smooth((u-.045)/.19)*smooth((.94-u)/.25);
 const beat=smooth((u-.135)/.178)*smooth((.782-u)/.227);
 const answer=Math.sin(tau*(u-.21))*beat;
 const neck=joint(name,0).applyMatrix4(m.neck_01);
 if(kind!=='carry'&&!browse){
  const yaw=stop?sign*.712*cue:working?.186*wave:.14*wave;
  const nod=stop?.136*beat+.053*answer:working?.13*beat:kind==='nod'?.167*beat*(.73-.62*cos(4*tau*u)):.079*answer;
  swing(m,['neck_01','head'],neck,turn(nod,.019*wave,yaw));
 }
 let parcel;
 if(load)parcel=hold(m,name,load);
 else if(!browse&&kind!=='nod'&&kind!=='carry'){
  let side=sign;
  if(working){
   const l=joint(name,4).applyMatrix4(m.hand_l),r=joint(name,4,-1).applyMatrix4(m.hand_r);
   side=l.y<r.y?1:-1;
  }
  if(name==='linen'&&stop)side=1;
  const lr=side>0?'l':'r',top='upperarm_'+lr,fore='lowerarm_'+lr,hand='hand_'+lr;
  const shoulder=joint(name,1,side).applyMatrix4(m[top]);
  // Not everyone greets a shop with the same raised hand: one points at
  // the goods, another barely lifts a wrist. The head is left as it was.
  const [high,fold]=stop&&arrivals[name]||[1,1];
  const lift=working?-.094*beat:-(.25*high*beat+.053*answer);
  swing(m,[top,fore,hand],shoulder,turn(lift,-.054*side*beat,.105*side*answer));
  const elbow=joint(name,2,side).applyMatrix4(m[fore]);
  const bend=working?(kind==='work'?.226*sin(tau*3*u):-.45*beat):-(.92*fold*beat+.132*answer);
  swing(m,[fore,hand],elbow,turn(bend,side*.131*beat,side*(.14*answer-.104*beat)));
  const wrist=joint(name,3,side).applyMatrix4(m[hand]);
  swing(m,[hand],wrist,turn(-.085*answer,.24*side*beat,-.177*side*beat));
 }
 pack(row,bones,m,Object.keys(m),load);
 return parcel;
}

// The height of the pose palette that the standing loops are kept within.
// `options.rows` raises it: the loops that wait for room (a second loop
// for the people with a load, bows for those who stand alone with one,
// S2 and W2 behind the counters) are then built in the order of their use.
const ROWS=2048;
const palettes=new WeakMap();
export function gestures(motions,people,options={}){
 if(!motions.people?.image?.data||!motions.bones||!motions.contacts)return;
 const texture=motions.people,span=texture.image.width*4;
 let palette=palettes.get(motions);
 if(!palette){palette={clips:new Map(),chains:new Map(),loads:[],fitted:new Map(),workRows:0};palettes.set(motions,palette)}
 const {clips,chains,loads}=palette,extra=[],data=texture.image.data;
 // Duplicate only a worker's used loops. The head phrases and rests
 // share the same arm endpoints, including the loop guard key.
 function fitted(X,task,set,plain){
  const {bones}=motions;
  const baseRow=data.subarray(set.base*span,(set.base+1)*span);
  const rest=new Quaternion().setFromRotationMatrix(unpack(baseRow,bones,['hand_r']).hand_r).normalize();
  const other=task.both&&new Quaternion().setFromRotationMatrix(unpack(baseRow,bones,['hand_l']).hand_l).normalize();
  const remap=base=>{
   const id=X.name+'/'+base;
   if(palette.fitted.has(id))return palette.fitted.get(id);
   const start=texture.image.height+extra.length;
   for(let j=0;j<=set.keys;j++){
    const r=base+j;
    const row=r<texture.image.height?data.slice(r*span,(r+1)*span):extra[r-texture.image.height].slice();
    const e=X.events.find(e=>e.base===base&&e.a<=j&&j<=e.b);
    const key=benchKey(task,e,j,set.keys);
    shape(row,bones,set.name,null,-1,key.channels);
    setPalm(row,bones,set.name,X.body.pose[8],key,rest);
    if(other)setPalm(row,bones,set.name,X.body.pose[8],key.other,other,1);
    motions.contacts[start+j]=motions.contacts[r];extra.push(row);
   }
   palette.workRows+=set.keys+1;palette.fitted.set(id,start);return start;
  };
  X.plain=remap(plain);
  X.events=X.events.map(e=>({...e,base:remap(e.base)}));
 }
 function clip(a,kind,load,sign){
  const name=a.rig.name,stop=kind==='visit'||kind==='browse';
  const [base,n]=a.props.roadlife?a.rig.motions.walk:a.motion;
  const key=[base,kind,load,sign].join('/');
  if(clips.has(key))return clips.get(key);
  const start=texture.image.height+extra.length,count=stop?12:n;
  for(let j=0;j<=count;j++){
   const source=stop?base+1:base+j;
   const row=data.slice(source*span,(source+1)*span);
   let contacts=motions.contacts[source];
   if(stop&&j>0&&j<count){
    // The last heel strike is only a transition. Gather the trailing
    // foot, settle onto both shoes, then push off from the same mark.
    const [idle,len]=a.rig.motions.wait,index=idle+Math.round(len*j/count);
    const w=smooth(min(j,count-j)/2),bones=motions.bones;
    for(let k=0;k<span;k++){
     // A trug uses the original right-hand keys. Leave its chain intact.
     const b=floor(k/12);
     if(name==='linen'&&(b===bones.clavicle_r||b===bones.upperarm_r||b===bones.lowerarm_r||b===bones.hand_r))continue;
     const next=data[index*span+k];
     row[k]=w===1?next:toHalfFloat((1-w)*fromHalfFloat(row[k])+w*fromHalfFloat(next));
    }
    contacts=contacts.map((c,k)=>c*(1-w)+motions.contacts[index][k]*w);
   }
   loads[start+j]=animate(row,motions.bones,name,kind,load,sign,j/count);
   motions.contacts[start+j]=contacts;
   extra.push(row);
  }
  const result=[start,count];clips.set(key,result);return result;
 }
 // A loop of phrases for everyone who shares a standing loop and a load.
 function chain(set,kind,layout,side){
  const key=[set.base,kind,set.load,side].join('/');
  if(chains.has(key))return chains.get(key);
  const start=texture.image.height+extra.length,score=layout&&compose(layout,set.keys);
  for(let j=0;j<=set.keys;j++){
   const source=set.base+j,row=data.slice(source*span,(source+1)*span);
   loads[start+j]=shape(row,motions.bones,set.name,set.load,side,score?score.keys[j]:{});
   motions.contacts[start+j]=motions.contacts[source];
   extra.push(row);
  }
  const result={start,events:score?score.events.map(e=>({...e,base:start,loop:kind})):[]};
  chains.set(key,result);return result;
 }
 const standing=[],walking=[],served=new Set();
 for(const a of people){
  const {stop,load,gesture,roadlife,district,role,beat}=a.props;
  if(!fittings[a.rig?.name])continue;
  // A lookout or a shopper looking at a display plants both feet but
  // doesn't wave at an empty bench. Only named visits have a reply.
  if(roadlife&&stop)a.arrival=clip(a,stop.host?'visit':'browse',load,stop.side);
  if(load&&roadlife)a.carry=clip(a,'carry',load,1);
  if(roadlife){
   walking.push(a);
   if(stop?.host)served.add('Road / '+district+' / '+stop.host);
  }else if(district&&beat&&a.motion&&(role==='wait'||role==='counter'))standing.push(a);
  else if(load||gesture)a.motion=clip(a,gesture||'carry',load,1);
  if(load)a.stock=loads;
 }
 // Rows. The palette is kept inside 2048 rows where it still fits; where
 // gait.js has made it taller, one loop is built for each standing loop,
 // phrase label and load in use, which is the count it budgets.
 const sets=new Map(),labels=new Set();
 for(const a of standing){
  const q=a.props,[base,keys]=a.motion,key=base+'/'+(q.load||'');
  if(q.load||q.gesture)labels.add(key+'/'+(q.gesture||'carry'));
  if(!sets.has(key))sets.set(key,{key,base,keys,load:q.load,name:a.rig.name,counter:base===a.rig.motions.counter?.[0],members:[],loops:[]});
  sets.get(key).members.push(a);
 }
 const kindOf=(set,q)=>q.load?'hold':!set.counter?'talk':q.gesture==='work'?'work':'sell';
 // Who has somebody to answer: a partner face to face, or customers. No
 // rows are spent on an answer nobody is there to get.
 const everyone=[];
 for(const set of sets.values())for(const a of set.members){
  const q=a.props;
  a.act={name:q.name,site:q.district,x:q.bind[0],y:q.bind[1],turn:q.bind[3],beat:q.beat,phase:q.offset/tau,
   keys:set.keys,plain:set.base,kind:kindOf(set,q),declared:q.gesture||null,free:!q.load,events:[],body:a};
  everyone.push(a.act);
 }
 const met=new Set(served);
 for(const {a,b} of company(everyone)){met.add(a.name);met.add(b.name)}
 const wanted=[];
 for(const set of sets.values()){
  const count=kind=>set.members.reduce((n,a)=>{
   const q=a.props;
   return n+(kindOf(set,q)===kind&&(q.load||q.gesture)?1+2*served.has(q.name):0);
  },0);
  const across=set.members.reduce((n,a)=>n+met.has(a.props.name),0);
  const ask=(kind,label,layout,must,weight)=>weight&&wanted.push({set,kind,label,layout,must,weight});
  if(set.load){
   // The pose of holding it comes first; then the bows and the rest
   // for a set in which somebody faces someone.
   ask('hold','hold',null,3,count('hold'));
   ask('hold','H1','H1',across?2:0,across?count('hold')+4:.5*count('hold'));
   ask('hold','H2','H2',0,across&&.5*across);
  }else if(set.counter){
   // Nothing is offered over a counter nobody stands at.
   const first=across?'S1':'S0';
   ask('sell',first,first,2,count('sell'));
   // With only the permanent clerks loaded there are no visiting shoppers.
   // Do not reserve seven second-answer clips on that same skin palette
   // before the streets have streamed in. The full cast reuses the first.
   if(walking.length)ask('sell','S2','S2',0,.25*count('sell'));
   ask('work','W1','W1',2,count('work'));ask('work','W2','W2',0,.25*count('work'));
  }else{
   const [first,second]=manners[set.name].talk;
   ask('talk',first,first,2,count('talk'));ask('talk',second,second,1,count('talk'));
  }
 }
 wanted.sort((p,q)=>q.must-p.must||q.weight-p.weight||(p.set.key+p.label<q.set.key+q.label?-1:1));
 let have=0,spent=0;
 for(const w of wanted){
  const set=w.set;
  if(set.side===undefined){
   // Behind a counter the lower hand works, as it always has.
   const m=unpack(data.subarray(set.base*span,(set.base+1)*span),motions.bones,['hand_l','hand_r']);
   set.side=set.counter?(joint(set.name,4).applyMatrix4(m.hand_l).y<joint(set.name,4,-1).applyMatrix4(m.hand_r).y?1:-1):manners[set.name].side;
  }
  // A loop that an earlier cast built on this palette is there already.
  if(chains.has([set.base,w.label,set.load,set.side].join('/')))have+=set.keys+1;
 }
 const budget=max(labels.size*19,(options.rows||ROWS)-texture.image.height-extra.length+have+palette.workRows),granted=[];
 for(const w of wanted)if(spent+w.set.keys+1<=budget){spent+=w.set.keys+1;granted.push(w)}
 granted.sort((p,q)=>p.set.key+p.label<q.set.key+q.label?-1:1);
 for(const w of granted)w.set.loops.push({...w,...chain(w.set,w.label,w.layout,w.set.side)});
 const actors=[];
 for(const set of sets.values()){
  const plain=set.load?set.loops.find(l=>l.label==='hold')?.start:set.base;
  if(!set.loops.length||plain===undefined){
   for(const a of set.members)delete a.act;
   continue;
  }
  for(const a of set.members){
   const X=a.act,kind=X.kind;
   for(const loop of set.loops){
    if(loop.kind===kind)X.events.push(...loop.events);
    else if(kind==='work'&&loop.kind==='sell')X.events.push(...loop.events.filter(e=>e.kind==='head'));
   }
   X.events=X.events.filter(e=>plays(X.name,e.name,e.loop));
   const task=kind==='work'&&workbench(X.name);
   if(task)fitted(X,task,set,plain);else X.plain=plain;
   a.motion=[X.plain,set.keys];
   actors.push(X);
  }
 }
 if(actors.length){
  const probe={};
  const guests=walking.filter(a=>a.props.stop?.host).map(a=>{
   const q=a.props,nominal=q.roadlife.nominal;
   return a.guest={body:a,name:q.name,host:'Road / '+q.district+' / '+q.stop.host,seconds:q.stop.seconds,
    stroke:(arrivals[a.rig.name]||[1,1,.31])[2],
    beat:nominal?t=>nominal(t,probe).beat||0:()=>0};
  });
  const cast=troupe(actors,guests),stage={now:NaN,cast,sets,rows:budget,spent};
  let time=0;
  const put=(X,base)=>{
   const a=X.body,x=time/X.beat+X.phase;
   a.motion[0]=base;a.pose[11]=base+(x-floor(x))*a.motion[1];
  };
  stage.advance=t=>{time=t;cast.step(t,put)};
  for(const a of walking)a.stage=stage;
  for(const a of standing)if(a.act)a.stage=stage;
 }
 if(extra.length){
  const height=texture.image.height+extra.length;
  const extended=new Uint16Array(height*span);extended.set(data);
  for(let i=0;i<extra.length;i++)extended.set(extra[i],data.length+i*span);
  texture.image={data:extended,width:texture.image.width,height};
  texture.needsUpdate=true;motions.height=height;
 }
}
// Called for every walker of a frame, straight after its errand. The first
// call of a new time also moves the people who stand: ensemble.js reads
// their `motion` after this, or has its row corrected here if it already
// did. `t` may be passed, the errand's own stamp is used otherwise.
export function handPose(a,t=a.frame){
 const p=a.pose,stage=a.stage;
 if(stage&&t!==undefined){
  if(t!==stage.now){stage.now=t;stage.advance(t)}
  if(a.guest&&!a.away)stage.cast.arrive(a.guest,t,a.stopBeat);
 }
 if(a.arrival&&a.stopBeat>0&&a.stopBeat<1)p[11]=a.arrival[0]+a.arrival[1]*a.stopBeat;
 else if(a.carry)p[11]=a.carry[0]+a.carry[1]*p[3]/tau;
}
