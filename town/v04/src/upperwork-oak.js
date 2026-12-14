import {pane,petal,blossom,bracket,ring,pin,sides,tau,ink,bark,honey,elm,bone,brass,gold,bronze,emerald,oxblood} from './upperwork-kit.js';
const {atan2,hypot,cos,sin,PI}=Math;
const fir=['wood','#305347'],oak=['wood','#8a5128'],fern=['linen','#6c883e'],leaves=['linen','#456633'];
const frame=[[-1.307,-.19],[-.786,-.488],[-.262,-.488],[.262,-.488],[.786,-.488],[1.307,-.19]];

function casement(k,i,part){
 const [x,y]=frame[i],[a,b]=frame[i+1],w=hypot(a-x,b-y);
 const f=k.frame((x+a)/2,(y+b)/2,0,atan2(y-b,a-x));
 if(part===0){
  // The two canted outer lights are glazed as well, not solid end boards.
  pane(f,0,.03,5.413,w+.009,1.469);
  f.box(0,.012,4.811,w+.024,.088,.556,elm);
  f.box(0,.031,6.847,w+.018,.105,.18,bark);
  for(const [z,d,h,m] of [[4.785,.134,.116,bark],[5.294,.14,.124,oak],[6.434,.077,.069,bark],[6.86,.143,.099,elm],[7.02,.14,.08,oak]])
   f.box(0,0,z,w+.024,d,h,m);
  return;
 }
 if(part===1){
  f.box(0,-.046,4.913,w-.071,.023,.332,fir);
  for(const s of sides){
   f.beam([s*(w*.5-.048),-.023,6.457],[0,-.026,6.867],.028,.032,brass);
   f.box(0,-.054,5.075+.171*s,w-.04,.041,.026,honey);
  }
  pin(f,0,-.055,6.637,.089,i%2?oxblood:emerald,.063,8);
  for(const t of [4.798,5.379,6.877])f.box(0,-.071,t,w+.022,.013,.022,brass);
  f.box(0,.005,5.434,.018,.039,1.003,bronze);
  return;
 }
 // Carved six-petal compass rosettes on relief panels.
 blossom(f,0,-.059,5.077,.161,i===2?gold:honey,i===2?oxblood:brass);
 for(const s of sides){
  for(const t of sides)pin(f,s*(w*.5-.102),-.072,5.077+t*.104,.021,brass,.021,6);
 }
 ring(f,0,-.064,6.637,.098,.021,gold,12);
 f.box(0,-.031,6.12,.041,.034,.151,brass);
 pin(f,0,-.054,6.171,.024,gold);
}

function herbBox(k,j){
 const pot=k.frame(-3.004,0,5.397);
 if(j===0){
  pot.box(0,-.242,-.309,1.71,.404,.291,oak);
  pot.box(0,-.24,-.113,1.769,.442,.085,fir);
  pot.box(0,-.235,-.034,1.627,.364,.013,ink);
  for(const s of sides)pot.beam([s*.619,-.088,-.608],[s*.619,-.416,-.271],.078,.071,bark);
 }else if(j===1){
  for(const s of sides){
   pot.box(s*.619,-.451,-.324,.069,.053,.308,bronze);
   for(const h of [-.077,-.246])pin(pot,s*.619,-.491,h,.021,gold,.016);
  }
  pot.box(0,-.45,-.268,1.703,.022,.028,honey);
  for(let i=0;i<15;i++){
   const x=-.76+.109*i,z=.105+.18*(.5+.5*cos(1.5*i));
   pot.beam([x,-.348,-.049],[x,-.429,.034],.021,.018,leaves);
   pot.beam([x,-.429,.024],[x+.048,-.432,z],.013,.016,leaves);
   for(const s of sides){
    petal(pot,x,-.43,.028,.48*PI+s*(.81+.032*(i%3)),.172,.095,i%3?fern:leaves);
    petal(pot,x+.019,-.43,z*.44,.4*PI+s*.97,.137,.078,i%2?leaves:fern);
   }
   if(i%3!==1)blossom(pot,x+.048,-.432,z,.077,i%3?['linen','#ea5938']:['linen','#ffdda0'],gold,5);
  }
 }else{
  for(let i=0;i<9;i++){
   const x=-.784+1.568*i/8;
   if(i%4!==2)continue;
   for(let m=0;m<7;m++){
    const z=-.043*m-.036,y=-.49-.017*sin(i+m),u=x+.037*cos(1.26*m);
    pot.beam([u,-.477,z],[u,-.477,z+.049],.072,.012,leaves);
    petal(pot,u,y,z,-.5*PI+(m%2?.8:-.85),.128,.086,m%2?leaves:fern);
   }
  }
 }
}

export function oriel(k,j){
 for(let i=0;i<5;i++)casement(k,i,j);
 for(const [x,y] of frame){
  if(!j)k.box(x,y,4.832,.091,.111,2.212,bark);
  if(j===1){
   k.box(x,y-.061,5.434,.05,.029,1.383,honey);
   for(const z of [5.407,6.776])k.box(x,y-.012,z,.112,.153,.066,brass);
  }else if(j===2)for(const h of [4.963,5.197,5.484,6.719,6.976])pin(k,x,y-.088,h,.025,gold,.037,8);
 }
 // The cornice closes back to the existing wall. A shallow hipped canopy
 // drains away from its flashing beneath the original 604 mm eaves.
 if(!j){
  for(const h of [4.797,7.056])k.face([[-1.342,-.006,h],[1.342,-.006,h],[1.342,-.221,h],[.812,-.55,h],[-.812,-.55,h],[-1.342,-.221,h]],bark);
  const profile=[[-1.381,-.01],[-1.381,-.222],[-.832,-.586],[.832,-.586],[1.381,-.222],[1.381,-.01]];
  const roof=['roof','#974227'];
  for(let i=0;i<5;i++){
   const a=[...profile[i],7.129],b=[...profile[i+1],7.129];
   const r=[i<2?-.94:.94,-.009,7.538],p=i===2?[a,b,r,[-.94,-.009,7.538]]:[a,b,r];
   k.face(p,roof);
   k.face([a,b,[b[0],b[1],7.03],[a[0],a[1],7.03]],bark);
  }
  for(const s of sides){
   k.box(s*1.292,-.091,4.802,.123,.223,2.276,bark);
   k.beam([s*.812,-.563,7.126],[s*.938,-.011,7.546],.058,.052,bronze);
   bracket(k,s*.704,-.07,4.181,.186,bark);
  }
  k.box(0,-.104,4.247,.415,.201,.586,bark);
  k.box(0,-.221,4.301,.716,.164,.522,elm);
  k.box(0,-.325,4.444,.946,.128,.383,oak);
  k.box(0,-.414,4.625,1.288,.152,.208,elm);
 }else if(j===1){
  for(const s of sides)k.beam([s*1.276,-.069,4.159],[s*.478,-.381,4.793],.111,.113,elm);
  for(let i=-5;i<=5;i++)k.beam([i*.148,-.562,7.167],[i*.162,-.012,7.555],.034,.025,honey);
  for(const s of sides){
   k.box(s*.703,-.178,4.248,.199,.099,.084,bronze);
   pin(k,s*.703,-.252,4.291,.034,brass,.031);
  }
  pin(k,0,-.506,4.497,.329,bark,.233,12);
  pin(k,0,-.524,4.497,.291,fir,.031,12);
  ring(k,0,-.531,4.497,.288,.033,brass,24);
  // A wheelwright's dividers, inlaid beneath the centre light.
  for(const s of sides){
   k.beam([0,-.548,4.665],[s*.143,-.548,4.34],.045,.025,bone);
   k.beam([s*.143,-.55,4.34],[s*.161,-.55,4.303],.016,.017,brass);
  }
  ring(k,0,-.566,4.665,.191,.019,brass,9,-2.059,-1.063,.014);
  pin(k,0,-.569,4.658,.049,gold,.053,10);
 }else{
  for(let i=0;i<12;i++)pin(k,.27*cos(tau*i/12),-.546,4.497+.27*sin(tau*i/12),.013,gold,.018,6);
  for(const s of sides){
   for(let n=0;n<3;n++)petal(k,s*(.341+.09*n),-.507,4.698,.5*PI-s*.767,.115,.066,honey);
  }
 }
 herbBox(k,j);
}
