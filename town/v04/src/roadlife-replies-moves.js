// Upper-body phrases for the people who stand and talk, sell or work.
// Every phrase is a row of values, one per key of the standing loop (18
// keys to a loop, roughly a third of a second each). Angles are radians in
// the body frame: +X left, -Y ahead, +Z up. A phrase starts and ends at
// zero, so the pose at both ends is the untouched standing loop.
//
// h  head and neck    x nod down, y tilt, z turn
// t  chest            x lean ahead, y lean aside, z twist
// D  the busy arm, O the other one:
//    s shoulder       x swing (negative lifts ahead), y away from the ribs,
//                     z outwards once the arm is ahead
//    e elbow          x bend (negative folds the forearm up), y inwards,
//                     z outwards
//    w wrist          x, y, z as the clips before used them
// l  a load in both hands, in standing heights from where it hangs:
//                     z raised, y ahead (negative), x aside, p tipped ahead
//    Both palms stay on its sides whatever these are. The arm channels
//    are not read for someone who carries.
// `to` marks a phrase that is made to somebody: nobody speaks, nods, bows or
// shows a load to the air, so these are left out of what a person does on
// their own. `grace` marks one that returns a greeting: a customer is owed one.
const phrase=(kind,stroke,ch,to=false,grace=to)=>({kind,stroke,to,grace,span:Object.values(ch)[0].length-1,ch});
export const moves={
 // Talking with free hands. The largest are the measured single raise of
 // the old loop (-.25 at the shoulder, -.92 at the elbow), never more.
 beat:phrase('talk',2,{
  Dsx:[0,-.17,-.25,-.2,-.26,-.11,0],Dex:[0,-.7,-.98,-.74,-1,-.4,0],Dsy:[0,.03,.05,.05,.05,.03,0],
  Dez:[0,-.04,-.1,.02,-.1,-.02,0],Dwy:[0,.14,.24,.2,.24,.1,0],Dwz:[0,-.1,-.18,-.14,-.18,-.07,0],
  hx:[0,.02,.06,.02,.07,.02,0],tx:[0,.01,.018,.015,.018,.008,0]},true,false),
 open:phrase('talk',2,{
  Dsx:[0,-.07,-.13,-.13,-.06,0],Dsy:[0,.07,.13,.13,.06,0],Dsz:[0,.1,.2,.2,.09,0],
  Dex:[0,-.42,-.74,-.72,-.34,0],Dez:[0,.12,.24,.24,.1,0],Dwy:[0,.1,.2,.2,.08,0],
  hy:[0,.02,.05,.05,.02,0],tz:[0,.008,.016,.016,.006,0]},true,false),
 both:phrase('talk',2,{
  Dsx:[0,-.06,-.11,-.11,-.08,-.02,0],Dex:[0,-.36,-.66,-.64,-.44,-.14,0],Dez:[0,.08,.16,.16,.1,.03,0],Dsy:[0,.03,.07,.07,.05,.01,0],
  Osx:[0,-.02,-.07,-.09,-.07,-.03,0],Oex:[0,-.16,-.44,-.5,-.38,-.14,0],Oez:[0,.04,.11,.13,.09,.03,0],Osy:[0,.02,.05,.05,.04,.01,0],
  hx:[0,.02,.05,.03,.02,0,0],tx:[0,.006,.012,.012,.008,.002,0]},true,false),
 point:phrase('talk',2,{
  Dsx:[0,-.26,-.46,-.44,-.2,0],Dex:[0,-.3,-.5,-.48,-.22,0],Dsz:[0,.05,.1,.1,.04,0],
  Dwy:[0,.1,.18,.18,.07,0],hx:[0,.04,.08,.05,.02,0],tx:[0,.01,.02,.016,.006,0]},true,false),
 weigh:phrase('talk',2,{
  Dsx:[0,-.07,-.1,-.08,-.1,-.04,0],Dex:[0,-.5,-.72,-.5,-.66,-.28,0],Dez:[0,.06,.1,.08,.1,.04,0],
  Osx:[0,-.04,-.07,-.1,-.07,-.03,0],Oex:[0,-.3,-.46,-.68,-.44,-.2,0],Oez:[0,.04,.07,.1,.07,.03,0],
  hy:[0,.03,.045,-.04,.03,.01,0],tx:[0,.005,.01,.01,.008,.003,0]},true,false),
 // Small ones, for a remark that needs no more than a hand.
 flick:phrase('small',1,{Dex:[0,-.4,-.3,0],Dsx:[0,-.05,-.04,0],Dez:[0,.1,.08,0],Dwy:[0,.14,.1,0]},true,false),
 shrug:phrase('small',1,{
  Dex:[0,-.26,-.3,-.12,0],Dez:[0,.11,.14,.05,0],Oex:[0,-.2,-.26,-.1,0],Oez:[0,.09,.12,.04,0],
  hy:[0,.05,.06,.02,0],hx:[0,-.02,-.03,-.01,0]},true,false),
 // Answers. A nod is down in one key and up in the next.
 nod:phrase('head',1,{hx:[0,.13,0]},true,false),
 twice:phrase('head',1,{hx:[0,.12,.02,.1,0]},true,false),
 deep:phrase('head',1,{hx:[0,.16,.06,0],tx:[0,.012,.005,0]},true,false),
 tilt:phrase('head',1,{hy:[0,.07,.06,0],hx:[0,.02,.03,0]}),
 ah:phrase('head',2,{hx:[0,-.05,.08,0]},true,false),
 // With both hands full. A bow from the small of the back, which the load
 // follows as it hangs from the shoulders; the load held out and tipped
 // towards the other, as one shows what one has brought; a word said
 // leaning in over it; and the hitch by which a weight is taken up
 // afresh, with a glance down at it, which also does for a nod.
 // The dip is the short form of the bow: a nod that the shoulders join.
 bow:phrase('head',2,{tx:[0,.05,.09,.06,0],hx:[0,.07,.12,.06,0],lz:[0,-.004,-.008,-.004,0]},true),
 dip:phrase('head',1,{tx:[0,.046,.02,0],hx:[0,.11,.04,0]},true),
 present:phrase('small',2,{
  lz:[0,.02,.042,.04,.018,0],ly:[0,-.018,-.04,-.038,-.016,0],lp:[0,.05,.11,.1,.04,0],
  hx:[0,.05,.09,.06,.02,0],tx:[0,.008,.018,.016,.006,0]},true,false),
 lean:phrase('small',2,{tx:[0,.025,.045,.04,.015,0],hy:[0,.03,.06,.05,.02,0],hx:[0,.02,.04,.02,0,0],lz:[0,.006,.012,.01,.004,0]},true,false),
 heft:phrase('head',1,{lz:[0,.026,.008,0],lp:[0,-.03,-.01,0],hx:[0,.05,.04,0]}),
 settle:phrase('ease',2,{lz:[0,-.012,-.024,-.014,0],lx:[0,.006,.012,.006,0],hx:[0,.03,.06,.03,0],hy:[0,.01,.02,.01,0]}),
 // Behind a counter. Both hands already rest ahead of the body.
 offer:phrase('talk',2,{
  Dsx:[0,-.1,-.22,-.22,-.14,-.04,0],Dex:[0,-.2,-.42,-.4,-.24,-.07,0],Dsz:[0,.06,.12,.12,.07,.02,0],
  Dwy:[0,.1,.2,.2,.1,.03,0],hx:[0,.03,.07,.03,.02,0,0],tx:[0,.008,.02,.018,.01,.003,0]},true,false),
 show:phrase('talk',2,{
  Dsx:[0,-.06,-.12,-.12,-.05,0],Dex:[0,-.3,-.52,-.5,-.2,0],Osx:[0,-.03,-.08,-.09,-.04,0],Oex:[0,-.16,-.36,-.4,-.18,0],
  hx:[0,.05,.1,.08,.03,0],tx:[0,.006,.014,.012,.004,0]},true,false),
 tidy:phrase('small',2,{
  Dex:[0,.14,.2,.03,.17,.07,0],Dez:[0,.09,.2,.07,-.06,0,0],Oex:[0,.03,.11,.18,.04,.11,0],Oez:[0,0,-.05,.09,.14,.04,0],
  hx:[0,.05,.1,.1,.09,.04,0]}),
 sort:phrase('small',1,{
  Dex:[0,.16,.04,.13,0],Dez:[0,.14,.22,.08,0],Dsz:[0,.05,.1,.04,0],Oex:[0,.04,.12,.05,0],hx:[0,.06,.09,.05,0]}),
 // At the bench. Short strokes of the lower hand, the other steadies.
 strokes:phrase('work',1,{
  Dex:[0,.2,-.1,.21,-.12,.18,-.04,0],Dsx:[0,-.05,-.09,-.06,-.09,-.06,-.04,0],Oex:[0,.04,.05,.06,.05,.05,.02,0],
  hx:[0,.07,.1,.11,.1,.1,.05,0],tx:[0,.012,.016,.018,.016,.016,.008,0]}),
 reach:phrase('work',2,{
  Dsx:[0,-.17,-.34,-.24,-.1,-.02,0],Dsz:[0,.13,.26,.15,.04,0,0],Dex:[0,.08,.18,.02,-.1,-.03,0],
  Oex:[0,.02,.04,.06,.03,0,0],hx:[0,.03,.06,.09,.06,.02,0],tz:[0,.008,.016,.01,.003,0,0]}),
 press:phrase('work',2,{
  Dex:[0,.14,.2,.18,.06,0],Oex:[0,.1,.18,.17,.07,0],Dsx:[0,-.04,-.07,-.06,-.02,0],Osx:[0,-.03,-.06,-.06,-.02,0],
  hx:[0,.06,.11,.1,.04,0],tx:[0,.012,.022,.02,.008,0]})
};
// A layout fills one loop: [phrase, first key, 'flip' for the other hand].
// Neighbouring phrases only share the key at which both are at rest.
export const layouts={
 P1:[['nod',0],['beat',2],['tilt',9],['open',12,'flip']],
 P2:[['point',0],['twice',6],['both',10],['nod',16]],
 P3:[['flick',1],['deep',4],['beat',8,'flip'],['ah',15]],
 P4:[['open',1],['nod',7],['shrug',9],['deep',14]],
 P5:[['both',0],['tilt',6],['point',10,'flip'],['nod',16]],
 P6:[['nod',1],['weigh',3],['twice',10],['flick',15,'flip']],
 // The trade sounds fall between keys 3 and 12 of a seller's or worker's
 // loop, so the offering hand and the strokes are kept in that part.
 S1:[['nod',0],['offer',3],['tilt',9],['tidy',12]],
 S2:[['sort',0],['show',4,'flip'],['twice',10],['deep',15]],
 W1:[['strokes',3],['reach',11]],
 W2:[['nod',0],['press',3],['strokes',8,'flip'],['tilt',15]],
 // A counter nobody stands across: nothing is offered, the goods are put
 // in order instead.
 S0:[['nod',0],['sort',3],['tilt',9],['tidy',12]],
 // With a load. The bow and the dip lie half a loop apart, so that one of
 // them comes in time for a customer who stays three seconds.
 H1:[['bow',0],['present',4],['dip',9],['heft',12],['tilt',15]],
 H2:[['twice',0],['lean',4],['deep',9],['settle',12],['nod',16]]
};
// Which hand leads and which loops each wardrobe fit talks with. The
// second loop is only built where the pose palette has rows to spare.
export const manners={
 verger:{side:-1,talk:['P1','P5']},wicker:{side:1,talk:['P2','P4']},
 damask:{side:-1,talk:['P3','P2']},weaver:{side:1,talk:['P4','P6']},
 jar:{side:-1,talk:['P5','P3']},tallhat:{side:1,talk:['P6','P1']},
 fish:{side:1,talk:['P1','P4']},apron:{side:-1,talk:['P2','P6']},
 linen:{side:1,talk:['P4','P3']},umbrella:{side:-1,talk:['P5','P1']}
};
// The raised hand of someone arriving at a shop. Factors on the measured
// raise, and the share of the stop at which the hand is highest.
export const arrivals={
 tallhat:[1,1,.31],weaver:[1.55,.62,.31],wicker:[.55,.72,.31],damask:[.8,1.06,.31],
 verger:[.4,.5,.31],fish:[1.3,.85,.31],jar:[.7,1.05,.31],linen:[1,1,.31],umbrella:[.6,.8,.31]
};
// Values of every channel at each key of a loop of n keys, and the list
// of phrases in it with their first, loudest and last key.
export function compose(layout,n=18){
 const keys=Array.from({length:n+1},()=>({})),events=[];
 for(const [name,first,flip] of layouts[layout]){
  const move=moves[name];
  if(first<0||first+move.span>n)throw Error('Phrase leaves the loop: '+layout+' '+name);
  for(const e of events)if(first<e.b&&e.a<first+move.span)throw Error('Phrases overlap: '+layout+' '+name);
  for(const [channel,values] of Object.entries(move.ch)){
   const key=flip&&/^[DO]/.test(channel)?(channel[0]==='D'?'O':'D')+channel.slice(1):channel;
   for(let j=0;j<values.length;j++)if(values[j])keys[first+j][key]=values[j];
  }
  events.push({name,kind:move.kind,to:move.to,grace:move.grace,a:first,b:first+move.span,stroke:first+move.stroke});
 }
 return {keys,events};
}
