// Controls and stop targets use each district's own metre survey. A stop
// points at the actual shop, wagon or person that the visitor has come for.
import {centres} from './district-centres.js';
import {quarters} from './quarters.js';
import {place} from './craft.js';
import {circuit,openCircuit} from './roadlife.js';
import {locate} from './roadlife-schedule.js';
import {landing,countryTrades} from './roadlife-trades.js';
import {benches} from './trade-reach.js';
const {PI,cos,sin}=Math;
const rad=PI/180;
const heights={tallhat:1.806,weaver:1.732,fish:1.753,apron:1.762,wicker:1.646,verger:1.681,damask:1.708,jar:1.676,umbrella:1.706,linen:1.661};
const height=(name,actor)=>heights[actor]+((name.charCodeAt(0)*11+name.charCodeAt(2)*3+name.length*7)%73-36)*.001;

export function marketDays(walker,rows,add){
 function district(site){
  const frame=site==='city'?{x:0,y:0,yaw:0}:site==='landing'?landing:quarters.find(q=>q.id===site)||{x:centres[site][0],y:centres[site][1],yaw:0};
  const local=(x,y,angle=0)=>place(frame,x,y,angle*rad);
  function stall(name,actor,x,y,angle,tint,gesture='chat',lift=0,load,clearance){
   const p=local(x,y,angle),role=gesture==='sell'||gesture==='work'?'counter':'wait';
   if(!walker.free(p.x,p.y,clearance??(role==='counter'?.37:.49))||walker.world?.road?.(p.x,p.y)<3)return;
   add(site,name,actor,p,height(name,actor),tint,role,{gesture,load,z:walker.ground(p.x,p.y)+lift});
   return rows.at(-1);
  }
  // Somebody whose hands were fitted to a real top. The place, the facing
  // and the paving underfoot were measured and are kept in trade-reach.js.
  function bench(name,actor,tint){
   const b=benches[name];
   return stall(name,actor,...b.at,tint,b.gesture,b.lift,undefined,b.clear);
  }
  function company(x,y,angle,n1,a1,c1,n2,a2,c2,lift=0,load){
   const a=angle*rad;
   const speaker=stall(n1,a1,x,y,angle+7,c1,'chat',lift,load);
   const listener=stall(n2,a2,x+1.519*sin(a),y+1.519*cos(a),angle+169,c2,'nod',lift);
   if(speaker&&listener){
    // The answering nod lands after the other person's raised hand.
    speaker.tempo=listener.tempo=5.4+.31*speaker.phase;
    listener.phase=(speaker.phase+1.27*PI)%(2*PI);
   }
  }
  function walk(points,pace,passengers,visits=[],paving){
   const shared=typeof points==='string'?rows.find(r=>r.name===points):null;
   if(!shared&&typeof points==='string')return;
   const route=shared?.route??circuit(points.map(([u,v])=>{
    const p=local(u,v);return [p.x,p.y];
   }));
   const speed=shared?.speed??(pace.period?route.length/pace.period:pace);
   if(!shared&&!openCircuit(route,walker,passengers.some(p=>p[1]==='linen')?.68:.47))return;
   for(const [name,actor,start,tint,destination,load] of passengers){
    let stop;
    if(destination!=null){
     const [u,v,seconds,host]=visits[destination],target=local(u,v);
     let best=Infinity,at;
     for(const p of route.path){
      const dx=target.x-p.x,dy=target.y-p.y,d=dx*dx+dy*dy;
      if(d<best){best=d;at=p}
     }
     const side=at.fx*(target.y-at.y)-at.fy*(target.x-at.x);
     stop={at:at.s,seconds,side:side<0?-1:1,host};
    }
    const travel={route,start,speed,stop,paving:paving??shared?.paving,load};
    const p=locate(travel,0);
    add(site,name,actor,{...p,yaw:PI-p.turn},height(name,actor),tint,'walk',travel);
   }
  }
  // Travelling companions have a shared lap time on separate pavements.
  // The inside partner takes shorter steps on the bend. Both meet again
  // at the shop window, where one talks and the one carrying parcels nods.
  function companions(left,right,low,high,period,groups,paving){
   const y=(low+high)/2;
   for(let j=0;j<2;j++){
    const d=j*1.48,x=left+d,u=right-d,b=low+d,v=high-d;
    const seats=groups.map(([start,window,first,second])=>{
     const [name,actor,tint,load]=j?second:first;
     return [name,actor,start-j*.0037,tint,window,load];
    });
    walk([[x,b],[x,v],[u,v],[u,b]],{period},seats,
     [[left+.74,y,3.48-.22*j],[right-.74,y,3.13-.17*j]],paving[j]);
   }
  }
  return {company,stall,walk,companions,bench};
 }
 horunka(district('horunka'));
 medai(district('medai'));
 tolba(district('town'));
 crossroads(district('market'));
 oldTown(district('city'));
 countryTrades(district);
}

function horunka({company,stall,walk,companions}){
 companions(15.77,26.33,-37.21,-12.98,53.4,[
  [.087,0,['Lenaart','tallhat',12],['Frans','weaver',16,'crate']],
  [.583,1,['Dien','wicker',3],['Ita','jar',13,'jug']]
 ],[[[19.1,22.8,.017],[34.9,38.6,.017]],[[16.82,20.6,.020],[28.04,31.75,.020]]]);
 // The sales side of the sawing trestle, the tally at the timber cart,
 // then the raised door of the watch house and the turner's windows.
 stall('Mathis','weaver',-18.77,-21.84,43,13,'nod');
 stall('Adel','umbrella',9.14,.74,-131,17,'chat');
 stall('Evi','wicker',25.4,2.7,95,12,'nod',0,'jug');
 stall('Beren','weaver',-13.37,-11.29,-54,12,'nod',0,'crate',.37);
 stall('Tilda','apron',-20.91,-23.5,100,1,'nod',0,'crate');
 stall('Lotta','wicker',-21.52,-25.1,48,12,'nod',0,'jug');
 company(-13.91,-31.6,-44,'Gerrit','fish',9,'Hella','damask',1,0,'sack');
 company(-9.02,1.09,-62,'Thea','jar',13,'Emme','wicker',14);
 company(-18.84,6.63,88,'Ilya','tallhat',11,'Renzo','fish',2);
 stall('Gesa','verger',-11.03,39.5,66,13,'nod');
 stall('Anine','weaver',12.86,-44.66,-53,17,'chat');
 company(11.61,-23.57,83,'Berto','apron',1,'Aletta','jar',15);
 stall('Maja','damask',-19.35,-14.17,166,4,'nod');
 stall('Wout','apron',-25.1,-9.18,-85,12,'nod');
 company(15.56,12.11,71,'Trudi','wicker',3,'Johann','weaver',13);
 stall('Thom','fish',-13.56,25.62,-14,8,'nod');
 company(7.19,20.32,72,'Helma','verger',3,'Merten','tallhat',4);
 // From the southern houses to the timber cart, shop street and tower.
 walk([[-2.7,-58],[-2.7,-31],[-2.54,-13],[-3.1,5],[-2.73,21],[-2.6,36],[-4.56,40.7],
  [-8.14,40.62],[-8.46,35.76],[-7.88,27.34],[-12.91,18.5],[-15.9,7.27],[-15.5,-7.63],
  [-16.8,-18.48],[-15.25,-22.23],[-13.68,-26.51],[-10.04,-31.59],[-8.76,-42.84],[-10.3,-53.44],
  [-9.85,-61.62],[-6.48,-64.11],[-2.79,-62.72]],1.123,[
  ['Marit','damask',.026,12,0],['Lukas','fish',.102,4,2,'crate'],['Kimi','wicker',.195,17,1],
  ['Willa','linen',.241,13,3],['Falco','fish',.327,3,2,'sack'],['Gunde','tallhat',.414,6,0],
  ['Otmar','tallhat',.489,2,1],['Katja','jar',.542,15,2,'jug'],['Teun','fish',.644,16,3],
  ['Lotti','linen',.715,12,0],['Peet','fish',.805,14,1],['Mina','wicker',.847,1,3],['Elda','damask',.943,5,0]
 ],[[-10.92,39.5,3.8,'Gesa'],[-13.37,-11.29,3.2,'Beren'],[-18.77,-21.84,4.6,'Mathis'],[-14,-53,2.9]],[[21.2,24.55,.020],[54.6,57.9,.020],[93.28,94.55,.017],[109.3,111.15,.020],[141.1,154.55,.014],[147.25,150.5,.021],[184.05,187.2,.021],[199.9,201.75,.021]]);
 // Water from the covered spring back to the woodturner's side of town.
 walk('Maela',0,[
  ['Frits','weaver',.37,11,0],['Neve','jar',.51,2,1,'jug'],['Alyn','fish',.64,7,2],
  ['Yetta','damask',.81,14,1],['Linn','verger',.962,4,0]
 ],[[9.14,.74,3.4,'Adel'],[25.4,2.7,3.1,'Evi'],[31,-5,2.7]]);
 walk([[2.08,-66],[2.2,-45],[1.91,-31],[1.78,-13],[1.95,-1],[2.48,9.4],[3.05,13.58],
  [5.17,13.09],[5.14,9.61],[4.39,-1],[4.17,-13],[4.75,-21.81],[9.45,-21.38],[10.2,-33.23],
  [11.2,-43.18],[9.45,-55.21],[7.48,-66.8],[4.177,-70.1],[2.1,-69]],1.014,[
  ['Leida','wicker',.044,13,0],['Vitt','tallhat',.118,12,1],['Corin','verger',.24,15,0],
  ['Mats','fish',.323,14,2,'crate'],['Anke','damask',.426,3,1],['Gilles','tallhat',.531,16,0],
  ['Runa','linen',.627,1,2],['Arik','fish',.73,8,1],['Frida','jar',.841,17,0,'jug'],['Hugo','weaver',.927,3,2]
 ],[[12.85,-45,3.68,'Anine'],[13.1,-23.4,3.25,'Aletta'],[12.8,-65.7,4.51]],[[46.32,49.9,.017],[112.8,116.29,.017],[145,147.5,.019],[167.25,168.65,.013]]);
}
function medai({company,stall,walk,companions}){
 companions(-7.14,-.12,10.41,34.97,49.7,[
  [.674,0,['Nelle','damask',1],['Braman','fish',4,'sack']],
  [.187,1,['Dimo','weaver',17],['Eleni','jar',15,'jug']]
 ],[[[5.65,9.45,.02],[47.5,50.8,.014]],[[2.73,6.6,.020],[40.2,43.8,.020]]]);
 // One seller per awning. Keep the gaps between the awnings open so
 // visitors can pass from the salt counter to the well behind the row.
 stall('Nera','jar',-13.8,2,120,11,'chat',.012);
 stall('Ivar','weaver',20.1,-14.5,-72,4,'nod',.012);
 stall('Sofie','wicker',4.9,-27.2,-134,14,'chat',.013);
 stall('Marine','damask',10.8,17.7,96,16,'nod');
 stall('Rike','damask',8.29,-30.61,65,13,'chat',.012);
 stall('Evert','weaver',7.69,-28.5,78,0,'nod',.012);
 stall('Lenae','jar',5.85,-20.3,102,17,'chat',.012,'jug');
 stall('Joss','verger',10.62,-1.54,-56,12,'nod',.012);
 stall('Gael','fish',-11.23,5.18,-8,14,'nod',.01);
 company(-13.6,9.38,164,'Simo','weaver',1,'June','damask',12,.01,'crate');
 company(-6.15,3.13,27,'Pelle','tallhat',3,'Mara','damask',5,.014);
 company(-24.18,-10.75,62,'Magda','jar',2,'Mila','verger',1,0,'jug');
 stall('Falk','apron',-23.87,-31.77,57,0,'nod',0,'jug');
 company(-18.88,-27.49,-56,'Fera','wicker',15,'Iris','jar',1);
 stall('Loek','fish',-6.23,-60.61,-33,16,'chat',.022);
 company(3.56,-34.63,118,'Riva','jar',17,'Garo','apron',4,.022,'jug');
 stall('Selle','verger',-7.22,35.81,-75,9,'nod');
 company(13.76,19.22,43,'Olin','tallhat',10,'Yara','wicker',6);
 company(20.17,3.3,82,'Tonio','apron',1,'Ilse','damask',12,0,'crate');
 // Four short runs around the beacon and around the water carriers.
 walk('Arven',0,[
  ['Piet','fish',.251,3,0,'sack'],['Oda','wicker',.461,11,1],
  ['Berra','verger',.58,13,2],['Marek','tallhat',.76,17,1],['Liv','damask',.914,6,0]
 ],[[-22,-3,3.6],[-13.8,2,3.4,'Nera'],[-24.18,-10.75,3.2,'Magda']]);
 walk('Isa',0,[
  ['Inga','jar',.02,13,0,'jug'],['Cleo','wicker',.225,3,1],['Bruno','fish',.476,16,0,'crate'],
  ['Luis','fish',.642,0,1],['Delia','damask',.907,17,2]
 ],[[13.3,-8,3.7],[20.1,-14.5,3.15,'Ivar'],[32,-24,2.7]]);
 // Incoming eastern traffic fans out along the fish stalls. The return
 // takes the other side of the pots and planter, out to the fishmonger.
 walk([[-13.6,-58],[-9.6,-43],[-6.08,-31],[-2.66,-18],[1.25,-5],[3.58,3.86],
  [6.98,5.72],[9.75,4.39],[9.3,.27],[7.17,-8],[4.93,-14.59],[2.75,-21.72],[3.21,-27.01],
  [.4,-33.47],[.46,-39.85],[-5.49,-46.03],[-7.53,-57],[-8.71,-62.68],[-12.76,-64.87],[-15.42,-63.55]],1.052,[
  ['Jette','damask',.018,5,0],['Nico','fish',.074,10,1,'crate'],['Maris','jar',.161,13,2,'jug'],
  ['Elis','tallhat',.227,8,3],['Fran','linen',.307,11,1],['Erin','weaver',.391,6,0],
  ['Kate','verger',.477,14,3],['Jan','fish',.569,0,2,'sack'],['Yula','damask',.675,10,3],
  ['Bast','weaver',.768,17,0,'crate'],['Sian','damask',.886,12,1]
 ],[[-6.3,-60.3,3.3,'Loek'],[8.41,-15.58,3.8],[10.06,-1.9,3.2,'Joss'],[4.9,-27.2,3.5,'Sofie']],[[30.3,33.6,.020],[71.85,88.95,.012],[110.55,114,.021],[140.8,142.65,.02]]);
 // Western arrivals turn towards the dry goods and the lighthouse steps.
 walk([[-26.24,-70],[-18.94,-49.3],[-17.37,-35.56],[-16.75,-29.69],[-17.05,-22.53],
  [-18.58,-22.25],[-19.94,-22.82],[-22.16,-24.32],[-21.2,-31.69],[-22.29,-41.55],
  [-24.43,-52.27],[-30.83,-67.16],[-31.2,-72.11],[-28.2,-73.64]],1.163,[
  ['Johan','weaver',.077,13,0],['Milly','wicker',.198,14,1],['Ines','linen',.273,3,0],
  ['Borin','fish',.396,10,1,'sack'],['Etta','jar',.518,12,0,'jug'],['Niels','tallhat',.657,16,1],
  ['Hilda','verger',.786,1,1],['Sven','weaver',.876,17,0,'crate']
 ],[[-23.87,-31.77,3.5,'Falk'],[-29.78,-56.15,3.2]],[[41.95,43.75,.012],[55.85,61.7,.016],[84.7,86.6,.02]]);
 // The harbour fork has two unobstructed arms. Cargo follows the north shore.
 walk([[9.13,12.04],[22.23,9.83],[41.31,9.96],[55.73,12.77],[66.1,18.41],[69.35,21.36],
  [67.76,23.27],[57.12,17.62],[40,11.94],[23.1,12.61],[12.65,15.64],[8.34,16.08],[6.72,13.39]],1.132,[
  ['Juno','verger',.071,11,0],['Ferran','fish',.205,4,1,'crate'],['Sofia','wicker',.354,12,0],
  ['Geert','tallhat',.492,6,1],['Bella','linen',.605,10,0],['Rein','weaver',.781,16,1,'sack'],
  ['Liese','wicker',.895,17,0]
 ],[[10.8,17.7,3.18,'Marine'],[71,22,2.83]],[[5.5,19,.011],[37.55,40.9,.02],[65.45,67.45,.016],[87.25,90.7,.02],[109.8,120.55,.011]]);
}
function tolba({company,stall,walk,companions,bench}){
 companions(-3.03,4.72,40.54,63.52,48.9,[
  [.035,1,['Ilka','verger',13],['Niklas','weaver',1,'crate']],
  [.491,0,['Natalia','damask',6],['Bran','fish',12,'sack']]
 ],[[[3.71,6.72,.019],[16.28,20.8,.023],[31.19,35.53,.023],[41.68,46.85,.020]],[[2.32,4.3,.023],[14.15,18.6,.023],[24.69,28.95,.023],[38.14,40.45,.023]]]);
 // The trading hall has twelve separately raised counters. Positions
 // belong to the recess on the vendor's side, behind the little ovens.
 stall('Bruna','damask',-20.2,40.7,54,2,'nod',.011);
 stall('Leno','apron',-17.57,9.71,80,1,'sell',.023);
 stall('Hanna','damask',19.41,-13.95,-82,15,'sell',.023);
 bench('Viola','verger',3);
 stall('Voss','weaver',14.65,14.26,-79,13,'sell',.023);
 stall('Else','jar',-14.59,10.1,45,12,'nod',.023,'jug');
 stall('Asta','damask',-15.95,16.83,48,14,'chat',.023);
 stall('Koen','tallhat',-12.51,-3.85,119,4,'chat',.023);
 stall('Bjorn','fish',11.03,20.66,-62,2,'nod',.023,'sack');
 stall('Vesta','wicker',13.26,8.78,-133,12,'chat',.023);
 stall('Gert','fish',16.99,-13.49,-67,3,'nod',.023);
 stall('Klas','apron',24.96,-30.49,32,14,'chat',.014);
 company(-10.31,-31.97,52,'Sanna','wicker',13,'Julen','tallhat',0,.016,'jug');
 company(14.12,-35.12,110,'Hedda','verger',12,'Diedre','damask',14,.014);
 company(-8.71,30.2,-69,'Stefan','fish',4,'Ineska','jar',3,.014,'crate');
 stall('Fritz','weaver',3.17,37.34,100,1,'nod',.012,'sack');
 stall('Della','wicker',-20.89,34.89,56,16,'chat',.013);
 stall('Lara','wicker',-6.66,-49.08,123,11,'nod',0,'jug');
 // The inward leg passes the stalls. On the outward leg people walk
 // beside the guide route without cutting across it.
 walk('Lio',0,[
  ['Mette','damask',.036,3,0],['Casper','fish',.103,14,2,'crate'],['Nora','jar',.179,1,3,'jug'],
  ['Uma','verger',.254,5,1],['Erwin','weaver',.37,12,0],['Elin','wicker',.516,15,3],
  ['Hanne','linen',.608,13,2],['Diederik','fish',.714,9,1,'sack'],['Jill','damask',.834,17,0],['Moss','tallhat',.931,10,1]
 ],[[-11,-12.4,3.46],[-14.6,10,3.25,'Else'],[-15.9,16.8,3.81,'Asta'],[-12.5,-3.9,3,'Koen']],[[-2.4,1.7,.021],[7.8,47.8,.019],[51.85,54.25,.022]]);
 walk('Galla',0,[
  ['Lise','wicker',.02,3,0],['Daan','weaver',.092,13,2,'sack'],['Alma','verger',.232,5,1],
  ['Reva','jar',.314,3,3,'jug'],['Maxim','weaver',.432,1,2],['Gerd','tallhat',.541,17,1],
  ['Bern','weaver',.656,14,3,'crate'],['Alise','damask',.742,12,1],['Ione','wicker',.816,11,0],
  ['Flora','linen',.89,9,3]
 ],[[17,-13.5,3.5,'Gert'],[13.16,9.02,3.1,'Vesta'],[11.03,20.66,3.33,'Bjorn'],[7,33,4]],[[-.65,4.2,.020],[20.02,37.4,.019],[55.9,57.85,.021],[59.9,113.8,.021]]);
 // Porters come up to the two canvas wagons through the gaps in the beds.
 walk([[5.77,-65],[4.43,-47],[3.52,-40],[2.84,-32],[1.85,-29.33],[-2.2,-29.15],[-5.84,-27.67],[-12,-26.02],
  [-15.9,-26.92],[-14.26,-29.1],[-6.14,-29.54],[-2.36,-33.67],[-2.63,-41.7],[-4.1,-48.65],
  [-2.79,-54.7],[.48,-65.62],[3.96,-69.61],[5.94,-68.06]],1.101,[
  ['Mona','damask',.018,14,1],['Konrad','fish',.139,1,0,'crate'],['Tina','jar',.228,11,1,'jug'],
  ['Silke','linen',.323,10,2],['Leo','tallhat',.443,16,0],['Ronja','verger',.538,15,2],
  ['Edwin','weaver',.677,0,1,'sack'],['Bente','damask',.813,13,0],['Ada','damask',.916,5,2]
 ],[[-4.26,-36.5,3.46],[-6.66,-49.08,3.14,'Lara'],[-10.3,-31.96,3.75,'Sanna']],[[42.05,63.45,.021],[63,63.72,.013],[80,82.15,.014]]);
 walk([[13.81,-55.74],[12.94,-44.54],[12.31,-32.23],[13.52,-29.02],[17.32,-29.43],[19.18,-26.86],
  [21.87,-24.38],[25.28,-25.08],[28.67,-31.25],[27.14,-36.45],[18,-37.85],[18.43,-53.5],[17,-58.25],[14.26,-58.66]],1.009,[
  ['Cora','wicker',.053,16,0],['Dirk','weaver',.191,1,1,'crate'],['Faye','jar',.323,17,0,'jug'],
  ['Ansel','fish',.432,3,1],['Marla','verger',.538,6,0],['Kurt','tallhat',.702,4,1],['Lina','wicker',.897,5,0]
 ],[[15.54,-35.64,3.56,'Diedre'],[24.96,-30.49,4.15,'Klas']],[[36.15,41.5,.021],[67.4,69.4,.016]]);
 // The bakery remains active on the other side of the market too.
 walk([[-19.9,23.2],[-18,33.1],[-17.85,43.2],[-19.85,58.1],[-18.72,62.8],
  [-15.65,62.4],[-12.64,50.08],[-10.35,37.67],[-11.03,33.3],[-14.92,29.12],[-16.74,23.18],[-19.53,21.7]],1.074,[
  ['Rose','verger',.08,1,0],['Felix','fish',.231,14,1,'sack'],['Cara','jar',.411,12,0],
  ['Cato','weaver',.531,17,1],['Lida','linen',.687,5,0],['Galo','tallhat',.88,3,1]
 ],[[-20.9,34.9,3.2,'Della'],[-20.2,40.7,3.9,'Bruna']],[[-7.82,5.55,.021],[13.8,15.7,.021],[32.88,34.1,.017],[33.48,37.83,.023],[36.7,38.1,.017],[43.55,47.65,.021]]);
}
function crossroads({company,stall,walk}){
 stall('Mira','damask',5.33,-3.83,80,5,'nod');
 stall('Gertie','verger',-5.57,-3.38,52,14,'chat');
 stall('Jos','fish',-12.44,6.95,47,10,'nod',0,'sack');
 stall('Ludo','apron',8.97,16.8,-58,1,'nod');
 stall('Janna','wicker',6.45,15.69,-128,3,'chat');
 company(-6.54,17.42,91,'Lotte','damask',11,'Otis','tallhat',4);
 company(8.94,1.31,153,'Rene','weaver',12,'Dana','jar',13,0,'jug');
 walk('Edda',0,[
  ['Arno','weaver',.045,11,0,'crate'],['Jessa','damask',.317,13,1],
  ['Saskia','jar',.451,6,2,'jug'],['Marcin','fish',.596,5,0,'sack'],
  ['Cilla','wicker',.739,17,1],['Ola','verger',.918,4,0]
 ],[[-6.44,-13.6,3.23],[-5.57,-3.38,3.38,'Gertie'],[-6.47,-7.97,3.22]]);
 // Three paths sweep around the sunburst paving. The grouping of the
 // roads leaves distinct pockets for the clock, scales and honey stall.
 walk([[2.04,5.02],[2.25,11.67],[2.09,18.6],[2.85,22.74],[4.41,23.67],[4.41,21.96],
  [3.97,17.72],[4.11,12.42],[6.72,10.04],[5.31,7.62],[3.51,5.04],[2.09,4.86]],.967,[
  ['Noel','weaver',.04,4,0],['Josi','wicker',.291,12,1],['Omar','tallhat',.514,6,0],
  ['Iriska','damask',.762,15,1]
 ],[[6.46,15.69,3.51,'Janna'],[7.82,17.18,3.4]]);
 walk([[-6.01,-1.35],[-6.34,.74],[-8.85,3.61],[-10.84,5.45],[-10.73,7.46],[-11.52,11.84],
  [-11.54,13.36],[-9.14,11.86],[-7.5,7.95],[-4.6,2.94],[-4.41,-.23]],.96,[
  ['Louis','weaver',.013,14,0,'crate'],['Minka','jar',.3,16,1,'jug'],['Silas','verger',.563,6,0],
  ['Rosa','damask',.858,3,1]
 ],[[-12.54,7,3.17,'Jos'],[-5.57,-3.38,3.39,'Gertie']]);
}
function oldTown({walk}){
 // Walk between the two covered passages leaving space for the birds,
 // both curbs, the lamp shop doors and the line to the bridge.
 walk([[-2.21,54.2],[-3.74,63.3],[-3.05,83.3],[-1.74,97.27],[-2.48,105.78],
  [-4.18,118.44],[-4.16,130.67],[-.14,133.8],[2.61,128.21],[2.82,119.4],[1.85,111.4],
  [2.87,100.5],[3.04,89.8],[2.13,76.25],[3.77,63.43],[4.91,55.71],[2.61,52.41],[-.4,51.5]],1.142,[
  ['Merel','jar',.029,5,0,'jug'],['Laurens','fish',.123,4,3,'sack'],['Brigitte','damask',.177,12,2],
  ['Luuk','weaver',.263,17,1],['Vera','wicker',.358,15,0],['Jochem','tallhat',.49,8,3],
  ['Klara','verger',.621,14,1],['Tore','fish',.708,2,2,'crate'],['Lea','damask',.817,13,3],['Sela','wicker',.916,3,0]
 ],[[-6.3,85,3.45],[-8,111.15,3.11],[6,101.3,3.48],[4.69,78.74,3.17]],[[0,170,.016]]);
 walk([[55.24,1.97],[64.26,2.65],[72.35,1.72],[84.46,2.06],[89.33,.78],
  [96,.89],[101.27,1.28],[105.74,2.41],[107.83,.21],[105.76,-1.38],[100.2,-1.29],
  [92.42,-1.79],[81.15,-1.96],[72.32,-2.8],[57.64,-2.09],[54.06,-1.44],[53.7,.69]],1.084,[
  ['Fons','weaver',.036,2,0,'crate'],['Janet','wicker',.168,13,1],['Karin','jar',.326,11,2,'jug'],
  ['Joost','tallhat',.488,3,1],['Bodil','verger',.541,6,0],['Oskar','fish',.725,1,2,'sack'],
  ['Elsa','damask',.879,14,1]
 ],[[72.3,3.68,3.62],[89.07,2.87,3.95],[78.74,-3.8,3.44]],[[0,112,.014]]);
 // Behind the clock square's outermost walking circle, go around the
 // planters one at a time. Leave the hall steps and the door axis clear.
 walk([[-3.28,-44.51],[-4.42,-52.84],[-5.41,-59.96],[-7.18,-61.42],[-9.86,-59.89],
  [-11.27,-54.22],[-14.78,-50.95],[-15.1,-44.64],[-12.15,-42.88],[-5.71,-42.96],[-3.71,-43.76]],.979,[
  ['Bert','fish',.08,1,0],['Pearl','wicker',.289,12,1],['Leon','tallhat',.497,16,0],
  ['Janina','damask',.724,13,1],['Will','weaver',.909,2,0]
 ],[[-6.21,-65,4.29],[-14,-58.4,3.82]],[[0,60,.016]]);
 walk([[4.73,-43.58],[12.47,-43.74],[15.79,-45.03],[16.39,-51.07],[14.41,-53.54],
  [9.45,-54.67],[6.61,-60.7],[4.25,-62.16],[2.7,-59.34],[3.14,-52.11],[2.73,-45.21]],1.039,[
  ['Ona','verger',.09,6,0],['Silvan','weaver',.307,4,1],['Linnet','jar',.54,3,0,'jug'],
  ['Per','fish',.825,17,1]
 ],[[11,-61.2,3.45],[14.32,-42,3.63]],[[0,60,.016]]);
}

