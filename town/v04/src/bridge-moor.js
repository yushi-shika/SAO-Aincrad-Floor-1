// Aqueduct tender mooring: relocated clear of the carp cascade so the
// boat floats in calm water outside the 4.56 m splash zone, with a properly
// bedded piling, catenary painter, tapered no-boarding hull colliders, and
// measured shore-contact descriptors for water reflections and shadows.
const {PI,sin,cos,abs,min,max,hypot,atan2}=Math;
const both=[-1,1];

// Primary mooring on the calm +v bay just offshore of the lily-pad shelf.
// Aqueduct local frame: origin (913, 1952), yaw 1.28884 rad (+u into lake, +v ENE along shore).
export const BRIDGE_MOOR=Object.freeze({
 id:'bay_east',
 boat:{x:20.05,y:10.85,turn:-.05,draft:.256},
 peg:{x:12.75,y:10.65,embed:.45,aboveWater:.80,ringAboveWater:.66,baseR:.181,topR:.148,collarR:.174},
 rope:{attachX:-3.523,attachZ:1.052,sag:.205,radius:.032}
});

// Safe alternative on the sheltered -v lee behind the sluice tower (framed through the arch).
export const BRIDGE_MOOR_ALT=Object.freeze({
 id:'lee_west',
 boat:{x:18.8,y:-17.5,turn:.45,draft:.256},
 peg:{x:13.3,y:-14.8,embed:.45,aboveWater:.80,ringAboveWater:.66,baseR:.181,topR:.148,collarR:.174},
 rope:{attachX:-3.523,attachZ:1.052,sag:.146,radius:.032}
});

// Exclusion bounds in aqueduct local coords for lacustrine-survey.js clearOfBoats (API export).
export const BRIDGE_MOOR_CLEAR=Object.freeze({
 boat:{u:BRIDGE_MOOR.boat.x,v:BRIDGE_MOOR.boat.y,halfU:4.1,halfV:1.7,turn:BRIDGE_MOOR.boat.turn},
 peg:{u:BRIDGE_MOOR.peg.x,v:BRIDGE_MOOR.peg.y,r:1.0}
});

// Build the moored skiff, tapered no-boarding hull collision, timber mooring
// piling, iron collar, rope coils, and catenary painter in the aqueduct frame.
export function buildBridgeMoor(k,skiff,line,cfg=BRIDGE_MOOR){
 const {boat:B,peg:P,rope:R}=cfg;
 const z=k.water(B.x,B.y);
 const boat=k.frame(B.x,B.y,z-B.draft,B.turn);
 // Smooth tapered hull collider (center box + overlapping circle chain): seals
 // 100% of the gunwale so a swimming player cannot board or enter the skiff,
 // while hugging the curved strakes with minimal false-contact excess.
 boat.block(0,0,1.90,2.24);
 for(const s of both){
  boat.circle(s*1.08,0,1.06);
  boat.circle(s*1.88,0,.86);
  boat.circle(s*2.58,0,.62);
  boat.circle(s*3.14,0,.38);
  boat.circle(s*3.52,0,.22);
 }
 skiff(boat);

 const bed=k.g(P.x,P.y),pw=k.water(P.x,P.y);
 const postBase=bed-P.embed,postTop=pw+P.aboveWater;
 const postSides=k.detail===2?10:k.detail?8:6;
 k.circle(P.x,P.y,.20);
 k.post(P.x,P.y,postBase,postTop-postBase,P.baseR,'oak',postSides,P.topR);

 // World-aligned painter endpoints (boat local point -> aqueduct local point).
 const cb=cos(B.turn),sb=sin(B.turn);
 const ax=B.x+cb*R.attachX,ay=B.y-sb*R.attachX;
 const ringZ=pw+P.ringAboveWater;
 const dx=ax-P.x,dy=ay-P.y,span=hypot(dx,dy);
 // Slim collider along the waist-high painter prevents wading straight through the rope.
 if(span>.4)k.block(.5*(P.x+ax),.5*(P.y+ay),span-.12,.14,atan2(-dy,dx));

 if(k.detail){
  const ringSides=k.detail===2?10:8;
  k.post(P.x,P.y,ringZ,.135,P.collarR,'iron',ringSides);
  const start=[ax,ay,z+R.attachZ],end=[P.x,P.y,ringZ-.055];
  const steps=k.detail===2?10:6;
  const ropeSegs=k.detail===2?7:5;
  line(k,Array.from({length:steps+1},(_,i)=>start.map((v,j)=>v+(end[j]-v)*i/steps-(j===2?R.sag*sin(i*PI/steps):0))),R.radius,'rope',ropeSegs);
  for(let j=0;j<3;j++)k.post(P.x,P.y,ringZ-.045-.058*j,.040,P.collarR+.004,'rope',ringSides);
  if(k.detail===2){
   // Two neat hitch turns around the oak stern post below the brass cap.
   for(let j=0;j<2;j++)boat.post(R.attachX,0,R.attachZ+B.draft-.042*j-.02,.034,.118,'rope',8);
  }
 }
}

// Measured waterline descriptors from built LOD-2 mesh (worldgen/bridge-moor/measure_contact.mjs).
export const BRIDGE_MOOR_CONTACT=Object.freeze({
 siteId:'aqueduct',
 boat:Object.freeze({
  kind:1,x:929.001,y:1935.76,ux:.3259,uy:-.9454,a0:2.695,a1:2.249,b:.722,p0:2.76,p1:3.6,n:0,turn:0,
  flare:.605,grow0:1.254,grow1:1.211,H0:.689,H1:.551,H:1.537,draft:.256,dense:1,
  low:[.2616,.1126,.0534],high:[.1479,.1018,.0792],crown:[.328,.2154,.1133],under:[.2659,.1053,.0462],split:.23,split2:.459
 }),
 peg:Object.freeze({
  kind:0,x:926.777,y:1942.717,ux:1,uy:0,a0:.159,a1:.159,b:.159,p0:2,p1:2,n:0,turn:0,
  flare:-.02,grow0:0,grow1:0,H0:.8,H1:0,H:.8,draft:.358,dense:1,
  low:[.2354,.0935,.0403],high:[.3332,.1843,.0771],crown:[.1484,.0781,.0536],under:[.2354,.0935,.0403],split:.467,split2:.667
 })
});

export const BRIDGE_MOOR_ALT_CONTACT=Object.freeze({
 siteId:'aqueduct',
 boat:Object.freeze({
  kind:1,x:901.422,y:1929.073,ux:-.1672,uy:-.9859,a0:2.695,a1:2.249,b:.722,p0:2.76,p1:3.6,n:0,turn:0,
  flare:.605,grow0:1.254,grow1:1.211,H0:.689,H1:.551,H:1.537,draft:.256,dense:1,
  low:[.2616,.1126,.0534],high:[.1479,.1018,.0792],crown:[.328,.2154,.1133],under:[.2659,.1053,.0462],split:.23,split2:.459
 }),
 peg:Object.freeze({
  kind:0,x:902.485,y:1935.107,ux:1,uy:0,a0:.162,a1:.162,b:.162,p0:2,p1:2,n:0,turn:0,
  flare:-.023,grow0:0,grow1:0,H0:.8,H1:0,H:.8,draft:.115,dense:1,
  low:[.2354,.0935,.0403],high:[.3147,.1679,.0707],crown:[.1484,.0781,.0536],under:[.2354,.0935,.0403],split:.467,split2:.667
 })
});

// Replace the aqueduct's old boat & mooring-peg shapes with the relocated
// measured descriptors, preserving tower and rushes untouched. Idempotent if
// shore-contact-sites.js is later regenerated by survey.mjs.
export function applyBridgeMoorContact(sites,contact=BRIDGE_MOOR_CONTACT){
 if(!contact?.boat||!contact?.peg)return sites;
 return sites.map(site=>{
  if(site.id!==contact.siteId)return site;
  const kept=site.shapes.filter(s=>s.kind!==1&&!(s.kind===0&&s.dense>.9));
  const shapes=[...kept,contact.boat,contact.peg].sort((a,b)=>b.b*b.a1-a.b*a.a1);
  let sx=0,sy=0;
  for(const s of shapes){sx+=s.x;sy+=s.y}
  sx/=shapes.length;sy/=shapes.length;
  const r=max(...shapes.map(s=>hypot(s.x-sx,s.y-sy)+max(s.a0,s.a1)+min(60,max(5.5,8*s.H))));
  return {...site,x:+sx.toFixed(2),y:+sy.toFixed(2),r:+r.toFixed(1),shapes};
 });
}
