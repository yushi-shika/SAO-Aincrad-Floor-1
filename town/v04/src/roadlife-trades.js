// At the smaller stops only the trade described on the atlas is busy.
// Keep the lookouts, walled ruins and abbey quiet. A craftsman stands
// where both hands reach the work: bench() reads that place from
// trade-reach.js.
export const landing={x:1025.945,y:1320.524,yaw:Math.atan2(.645,.764)};
export function countryTrades(district){
 // West road: stack tallies, a stop for fresh horses and a cooper's yard.
 {
  const {stall,bench}=district('sawyer');
  bench('Willem','weaver',1);
  stall('Gijs','fish',-7.38,2.73,-77,13,'nod',.021,'crate');
  stall('Hilde','wicker',-8.13,4.08,151,12,'chat');
  stall('Hendrik','apron',8.31,-2.19,123,2,'nod',0,'crate');
 }
 district('cooper').stall('Elias','weaver',8.91,-8.93,14,17,'nod',0,'crate');
 {
  const {walk}=district('postern');
  walk('Iven',0,[
   ['Fennaert','fish',.075,10,1,'sack'],['May','damask',.223,11,0],
   ['Anton','tallhat',.609,6,0],['Kris','weaver',.834,12,1,'crate']
  ],[[6.3,-9.41,3.78],[12,-46.8,2.63]]);
 }
 // The dairy, mill and granary share the plain's road to market.
 {
  const {stall}=district('paddock');
  stall('Nien','weaver',-10.29,-2.35,-98,5,'nod',0,'sack');
  stall('Griet','wicker',-7.26,-2.09,-113,12,'nod');
  stall('Brigit','damask',8.31,-1.15,-112,1,'nod',0,null,.37);
  stall('Maritje','jar',6.08,-2.25,64,16,'nod',0,'jug');
 }
 {
  const {stall,bench}=district('harvest');
  stall('Leonard','fish',5.13,-6.45,54,11,'nod',0,'sack');
  bench('Adael','weaver',10);
 }
 {
  const {walk}=district('windmill');
  walk('Sulin',0,[
   ['Anders','fish',.026,3,0,'sack'],['Priscilla','wicker',.352,15,1],
   ['Timo','weaver',.661,13,0,'sack']
  ],[[5.74,.85,3.62],[-7.4,7.2,2.95]]);
 }
 {
  const {stall}=district('waysidewell');
  stall('Emiel','apron',-7.66,1.09,113,1,'chat');
  stall('Gilda','jar',-6.14,.45,-83,12,'nod',0,'jug');
 }
 // The lakeside kiln, the drying arcade and the groves around the press.
 {
  const {stall,bench}=district('ceramic');
  stall('Lidael','weaver',-8.01,-3.31,99,13,'sell',.014);
  bench('Jelte','apron',12);
 }
 {
  const {walk}=district('arcade');
  walk('Ysa',0,[
   ['Tine','jar',.172,17,0,'jug'],['Joachim','tallhat',.801,13,1]
  ],[[5.02,3.24,3.1],[12,-5.7,3.49]]);
 }
 {
  const {stall,bench}=district('olive');
  bench('Theo','weaver',4);
  stall('Suus','jar',-6.93,1.38,-91,12,'nod',.013,'jug');
  stall('Linde','wicker',7.14,-4.2,153,5,'nod',0,'jug');
 }
 {
  const {walk}=district('landing');
  walk('Maeve',0,[
   ['Floris','tallhat',.076,13,0],['Mikkel','fish',.553,12,1,'crate'],
   ['Tessa','damask',.71,6,0],['Lars','weaver',.866,3,1,'sack']
  ],[[-7.44,-32,3.85],[3,-94,2.76]]);
 }
 // North: an orchard delivery, juice from the press and the returning
 // travellers at the hostel. Leave the archway clear for through traffic.
 {
  const {stall,walk,bench}=district('cider');
  bench('Hein','weaver',13);
  stall('Dora','jar',8.36,-.84,32,6,'nod',0,'jug');
  walk('Tess',0,[
   ['Isabeau','wicker',.064,14,0],['Kees','weaver',.224,12,1,'crate'],
   ['Brecht','tallhat',.401,17,0],['Maike','damask',.674,13,0],['Klaus','fish',.858,3,1,'crate']
  ],[[-7.12,-.92,4.11],[-3.86,-37,3.12]]);
 }
 {
  const {walk}=district('hostel');
  walk('Perrin',0,[
   ['Marc','fish',.364,16,0,'sack'],['Hildeke','verger',.611,5,0],
   ['Miriam','jar',.867,14,1,'jug']
  ],[[7.4,6.0,3.54],[10.64,-9.34,3.07]]);
 }
}
