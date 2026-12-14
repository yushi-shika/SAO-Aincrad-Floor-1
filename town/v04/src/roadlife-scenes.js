// Positions in each builder's local frame. The road is +Y, towards the
// destination, and a shop window looks out along local -Y.
import {centres} from './district-centres.js';
import {quarters} from './quarters.js';
import {wellBench} from './spring-survey.js';
import {place} from './craft.js';
import {circuit,openCircuit} from './roadlife.js';
import {squareKeepers} from './market-hours.js';
import {marketDays} from './roadlife-rounds.js';
import {landing} from './roadlife-trades.js';
import {benches,post} from './trade-reach.js';
const {PI,max}=Math;

// The loom colours affect fabric only. Keep natural linen, wood and skin
// close to their fitted source colours.
export const dyes=[
 [1.04,.81,.65],[.75,.93,1.12],[.98,.99,.83],[1.15,.69,.58],
 [.62,.78,.87],[.84,1.05,.70],[1.1,.91,.61],[.82,.69,.92],
 [.74,.88,.83],[.91,.76,.65],[.68,.79,1.01],[1.05,.87,.86],
 [1.29,.72,.41],[.53,.96,1.06],[1.31,1.13,.62],[.98,.60,.83],
 [.87,1.13,.93],[1.27,1.1,.99],[.57,.71,.65],[.74,.58,.53]
];

export function roadsidePlacements(walker){
 if(!walker?.ground||!walker.free)return [];
 const rows=[];
 // Each person's phase depends only on their name. Loading one district
 // without its neighbours never changes the choreography.
 function add(site,name,actor,p,scale,tint,role='wait',options={}){
  const {x,y,yaw}=p,z=walker.ground(x,y),turn=PI-yaw;
  if(!Number.isFinite(x+y+z+turn))return;
  const phase=[...name].reduce((s,c)=>(s*37+c.charCodeAt(0))%997,0)/997*2*PI;
  rows.push({site,name,actor,x,y,z,turn,scale,tint,role,phase,...options});
 }
 function stand(site,name,actor,p,scale,tint,role='wait',radius=.53,lift=0,gesture,load){
  if(!walker.free(p.x,p.y,radius)||walker.world?.road?.(p.x,p.y)<3.)return;
  add(site,name,actor,p,scale,tint,role,{gesture,load,z:walker.ground(p.x,p.y)+lift});
 }
 // A seller whose hands were fitted to the real counter: the place, the
 // facing and the paving underfoot are kept in trade-reach.js.
 function seller(frame,name,actor,scale,tint){
  const b=benches[name];
  stand(b.site,name,actor,post(frame,name),scale,tint,'counter',b.clear,b.lift);
 }
 function walk(site,name,actor,frame,scale,tint,speed,start,points,paving){
  const route=circuit(points.map(([u,v])=>{
   const {x,y}=place(frame,u,v);return [x,y];
  }));
  if(!openCircuit(route,walker,actor==='linen' ? .68 : .47))return;
  const p=route.at(start*route.length);
  add(site,name,actor,{...p,yaw:PI-p.turn},scale,tint,'walk',{route,speed,start,paving});
 }
 // A bench is the one deliberate exception to the clear-centre rule.
 // Check for the seat underneath, and for open ground under both shoes.
 function seat(site,name,actor,frame,u,angle,top,tint,role,paving=0){
  const p=place(frame,u,-.059,PI-angle);
  if(walker.free(p.x,p.y,.01))return;
  // In the seated clips one shoe is a half-step further forward. Sample
  // all four sole contacts and solve twice for the height on sloping land.
  let scale=1.82,z;
  for(let i=0;i<2;i++){
   let zL=-Infinity,zR=-Infinity;
   for(const [u,v] of [[-.091,.225],[-.091,.365],[.116,.295],[.116,.435]]){
    const toe=place(p,u*scale,v*scale);
    if(!walker.free(toe.x,toe.y,.074))return;
    const g=walker.ground(toe.x,toe.y)+paving-.001*scale;
    if(u<0)zL=max(zL,g);else zR=max(zR,g);
   }
   z=max(zL,zR)-(paving?0:Math.min(Math.abs(zL-zR)*.5,.011));
   scale=(top-z)/.29285;
   if(scale<1.58||scale>2.035)return;
  }
  add(site,name,actor,p,scale,tint,role,{z,support:top});
 }
 function benchTop(b,span){
  let top=walker.ground(b.x,b.y);
  for(const u of [-span,span])for(const v of [-.215,.215]){
   const p=place(b,u,v);top=max(top,walker.ground(p.x,p.y));
  }
  return top+.556;
 }
 const town=key=>({x:centres[key][0],y:centres[key][1],yaw:0});
 const west=town('horunka'),east=town('medai'),north=town('town');
 // Returning from the well with a basket. The tradesmen at the other
 // side of the street already belong to the surveyed timber yard.
 walk('horunka','Maela','linen',west,1.672,2,1.09,.18,[
  [6,-20],[6.4,2],[9.3,15],[21,18],[29.8,11.7],[28.5,1],[22,-6],[12,-9],[10,-20]
 ],[[-3.9,3.25,.021]]);
 stand('horunka','Edric','tallhat',place(west,12.35,4.35,1.19),1.809,4,'wait',.53,.014);
 stand('horunka','Fenna','damask',place(west,13.83,5.04,-2.12),1.651,3,'wait',.53,.014);
 const wellSeat=place(west,13.94,-.32,.813);
 seat('horunka','Pavo','fish',wellSeat,.19,.174,walker.ground(wellSeat.x,wellSeat.y)+.598,6,'sit',.014);
 walk('medai','Arven','weaver',east,1.758,1,1.185,.06,[
  [-10,-19],[-7.7,-9.3],[-8.7,-2],[-17,1.2],[-21,-5],[-21,-14],[-16,-21]
 ],[[3.7,7.2,.022],[24.6,35,.018],[41.5,45.25,.021]]);
 stand('medai','Ossa','wicker',place(east,-8.28,8.4,-1.21),1.684,6,'wait',.53,.01);
 stand('medai','Remi','tallhat',place(east,8.512,-15.573,1.712),1.768,8,'wait',.53,.010);
 // Behind the fish stalls, the path loops around the stone well.
 walk('medai','Isa','verger',east,1.64,7,1.019,.75,[
  [17.26,-15.159],[20.54,-21.369],[29.11,-21.393],[34.154,-16.66],
  [33.264,-7.24],[26.223,-3.873],[19.244,-4.783],[16.92,-9.838]
 ],[[-14.54,8.15,.012],[12.5,17,.012]]);
 // Opposite sides of the north market. Leave its entire through road open.
 walk('town','Lio','tallhat',north,1.812,9,1.236,.42,[
  [-5,-26],[-10,5],[-14,23],[-8.2,26],[-5,9],[-1.5,-16],[-.6,-26]
 ],[[-2.4,1.7,.021],[8.15,47.8,.019],[51.85,54.25,.022]]);
 walk('town','Galla','umbrella',north,1.713,5,.907,.13,[
  [11,-24],[8,-8],[4,18],[2.2,28],[7.3,29],[11,3],[16.8,-21],[16,-28]
 ],[[-.65,4.2,.020],[20.55,37.4,.019],[55.9,57.85,.021],[59.9,113.8,.021]]);
 // A visitor at the second booth, and the two carts at opposite
 // ends of the fair. The central promenade is still completely open.
 stand('town','Rolf','fish',place(north,-14.456,-10.302,1.946),1.757,5,'counter',.43,.024);
 stand('town','Anya','wicker',place(north,-11.117,-12.411,-1.063),1.649,2,'wait',.53,.022);
 stand('town','Nina','verger',place(north,-4.287,-36.439,-1.688),1.683,3,'wait',.53,.014,'nod');
 stand('town','Otto','apron',place(north,6.854,34.029,-.418),1.789,8,'wait',.53,.011,'chat');
 // Two different sight lines from the wide end of the landing. Leave the
 // gangway, mooring ropes and barrels to the west of the pier clear.
 stand('landing','Nero','fish',place(landing,4.42,36.84,PI+.81),1.774,4,'wait',.53,.005);
 stand('landing','Iria','verger',place(landing,-3.62,37.21,-.69),1.693,2,'wait',.53,.005);

 // A breath of shade on the flat part of the lakeside approach. The
 // last descent is steeper and the single-file pier stays clear.
 walk('landing','Maeve','umbrella',landing,1.68,11,.953,.373,[
  [-2.14,-119],[3.88,-104],[5.09,-86],[6.51,-72],[1.47,-55],[-2.51,-39],
  [-3.41,-35.4],[-5.97,-35.89],[-5.71,-40],[-1.75,-55],[3.82,-72],
  [2.59,-88],[.86,-104],[-4.57,-118],[-4.728,-121],[-2.66,-121.56]
 ]);

 for(const q of quarters){
  const id=q.id;
  if(id==='market'){
   // Each stall leaves a working aisle of a metre between its counter
   // and the cabinet behind the merchant.
   const red=place(q,-7.32,-6.03,-1.204),green=place(q,8.76,-3.853,1.082);
   seller(q,'Orin','apron',1.753,6);
   stand(id,'Dara','damask',place(red,-.86,-1.923,.528),1.677,1);
   seller(q,'Alba','wicker',1.716,8);
   stand(id,'Tova','fish',place(green,.64,-2.439,-.528),1.791,3);
   seller(q,'Sera','verger',1.674,7);
   const scales=place(q,9.55,18.48,.475);
   stand(id,'Rhea','jar',place(scales,-1.688,-1.83,-.087),1.703,10);
   const b=place(q,-6.64,-13.613,-1.483);
   const top=benchTop(b,1.1154);
   seat(id,'Bram','weaver',b,-.487,.228,top,9,'talk');
   seat(id,'Hale','tallhat',b,.487,-.205,top,10,'listen');
   walk(id,'Edda','linen',q,1.698,5,1.032,.201,[
    [-2.19,-38],[-2.13,-22],[-1.92,-4],[-1.94,-1.06],[-3.79,-1.24],
    [-3.49,-7],[-3.26,-14],[-4.75,-26],[-4.48,-38],[-3.82,-40],[-2.22,-40]
   ]);
  }
  if(id==='harvest'){
   const cart=place(q,8.369,-5.81,.079);
   stand(id,'Milo','weaver',place(cart,-1.692,.51,1.771),1.715,6,'wait',.53,0,'nod');
  }
  if(id==='waysidewell'){
   // The nearer bench looks into the spring pavilion.
   const b=place(q,wellBench.x,wellBench.y,wellBench.a);
   seat(id,'Gavin','fish',b,-.20,-.25,benchTop(b,.88257),4,'sit');
  }
  if(id==='windmill'){
   // Stones on the sunny side, flour carts and deliveries on the other.
   stand(id,'Merin','apron',place(q,5.747,.845,1.059),1.759,2,'wait',.53,0,'nod','sack');
   const flour=place(q,13.621,-7.91,1.326);
   stand(id,'Rilla','jar',place(flour,.347,-.26,.154),1.652,6);
   walk(id,'Sulin','linen',q,1.704,8,1.102,.179,[
    [-1.49,-25],[-1.871,-11],[-2.14,3],[-1.68,16],[-1.74,21],[-4.266,21.15],
    [-4.513,14],[-4.79,4],[-3.793,-6.11],[-4.467,-12.44],[-5.45,-25],[-3.56,-30],[-1.32,-29]
   ]);
  }
  if(id==='hostel'){
   stand(id,'Baro','apron',place(q,-6.415,-2.372,1.945),1.791,3,'wait',.53,0,'nod','jug');
   stand(id,'Nella','wicker',place(q,-4.821,-3.08,-1.249),1.676,6);
   stand(id,'Els','verger',place(q,7.399,6.009,1.02),1.698,2,'wait',.53,.016);
   walk(id,'Perrin','tallhat',q,1.776,10,1.164,.15,[
    [5.36,-15.846],[2.896,-7.513],[1.99,-.6],[2.544,8.412],[4.29,15.609],[6.34,16.914],
    [6.652,14.355],[4.778,7.591],[4.373,.487],[5.447,-6.341],[7.456,-14.861],[6.238,-17.849]
   ]);
  }
  if(id==='postern'){
   const b=place(q,-8.923,10.037,-1.267);
   seat(id,'Tor','tallhat',place(b,0,.04),.12,-.044,walker.ground(b.x,b.y)+.54,3,'sit');
   walk(id,'Iven','wicker',q,1.733,1,1.139,.368,[
    [6.501,-80],[4.82,-67],[2.79,-47],[2.26,-27],[2.21,-12],[2.41,-8],
    [4.69,-8.08],[4.711,-15],[4.534,-28],[5.259,-44],[6.876,-64],
    [9.3,-82],[8.593,-86.3],[6.971,-86.31]
   ]);
   stand(id,'Malin','weaver',place(q,-4.899,-5.37,-1.435),1.736,5,'wait',.53,0,'chat');
  }
  if(id==='net'){
   seller(q,'Eran','fish',1.768,10);
   const hull=place(q,-11.604,3.821,-1.401);
   stand(id,'Bela','apron',place(hull,1.764,-2.034,-.202),1.721,0,'wait',.53,0,'nod');
  }
  if(id==='inlet'){
   const drying=place(q,8.762,-5.327,1.23);
   stand(id,'Jori','fish',place(drying,1.286,-.769,-.194),1.76,6,'wait',.53,0,'nod','crate');
   stand(id,'Rona','wicker',place(q,-5.42,3.37,-.61),1.658,1);
  }
  if(id==='cooper'){
   const hoops=place(q,10.626,-6.082,.263);
   stand(id,'Davo','apron',place(hoops,.563,-1.388,-.237),1.781,2,'counter');
  }
  if(id==='arcade'){
   walk(id,'Ysa','damask',q,1.731,4,.991,.59,[
    [7.4,-8],[7.38,1.2],[7.44,9.65],[7.46,11.6],[9.78,11.6],
    [9.76,8.88],[9.67,-5.86],[9.711,-11.63],[7.44,-11.56]
   ],[[-35.2,3.1,.011]]);
  }
  if(id==='dyer'){
   seller(q,'Noa','weaver',1.745,0);
  }
  if(id==='wool'){
   const reels=place(q,-7.78,-4.887,-PI/2);
   stand(id,'Elva','linen',place(reels,.56,-1.367,-.343),1.63,7,'wait',.53,0,'nod');
  }
  if(id==='cider'){
   walk(id,'Tess','linen',q,1.663,9,1.065,.541,[
    [-13.98,-93],[-12.872,-80],[-10.41,-64],[-7.441,-48],[-4.61,-32],
    [-2.781,-17],[-2.294,-6],[-2.531,-2.48],[-4.9,-2.674],[-5.091,-9.124],
    [-6.192,-24],[-9.201,-44],[-13.017,-65],[-16.55,-87],[-16.82,-96],
    [-14.601,-97.515],[-14.067,-96.771]
   ]);
   const apples=place(q,-8.175,.079,-1.521);
   seller(q,'Caro','apron',1.711,3);
   stand(id,'Nel','wicker',place(apples,.577,-1.423,-.347),1.596,5);
  }
  if(id==='ceramic'){
   const pottery=place(q,-12.1,-4.12,-PI/2+.047);
   stand(id,'Lena','jar',place(pottery,1.81,-6.172,-.257),1.69,5,'wait',.53,.016);
  }
 }
 marketDays(walker,rows,add);
 if(walker.world)squareKeepers(add);
 return rows;
}
