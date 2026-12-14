// A capped limestone spring box. The draw-off sits below the crown,
// and its strainer can be reached through the little door at the back.
import {ashlar,smoke,tufa,granite} from './cress-stone.js';
import {bentSpout} from './cress-pipe.js';
import {sweep} from './spring-carving.js';
const {PI,sin,cos,min}=Math;
const stone=['limestone','#b09d83'],cut=['limestone','#d1bc99'],jade=['verdigris','#386459'];
const pale=['verdigris','#73927c'],amber=['brass','#d1a461'],bronze=['copper','#986542'];
const bar=['iron','#504b3c'],char=['throat','#231f18'],stain=['basalt','#746650'];

function panel(k){
 const y=-.045;
 // A watercress sprig, cut in shallow relief below the brass socket.
 sweep(k,[[0,y,.755,.008],[-.025,y,.807,.006],[.015,y,.915,.005],[0,y,.974,.004]],jade,6);
 for(const s of [-1,1]){
  for(let j=0;j<2;j++){
   const z=.811+.074*j+(s>0?.031:0),x=j?.012:-.018;
   sweep(k,[[x,y,z,.005,.007],[x+s*.054,y-.007,z+.001,.017,.01],
    [x+s*.091,y-.011,z+.021,.033,.011],[x+s*.134,y-.01,z+.047,.027,.01],
    [x+s*.144,y,z+.073,.006,.006]],j?pale:jade,8,[0,0,1]);
  }
  const b=s*.267;
  k.box(b,-.043,.776,.016,.008,.556,amber);
  k.rod([b,y+.004,1.337],[b,y-.009,1.337],.037,bronze,8,.028);
  k.rod([b,y+.004,.774],[b,y-.009,.774],.029,bronze,8,.024);
 }
 sweep(k,[[0,y,.941,.005],[.011,y-.007,.993,.022,.014],
  [-.004,y-.004,1.024,.014,.008],[0,y,1.035,.006]],jade,7);
}
function access(k){
 // The inspection hatch fits into the rebate. Its two straps are riveted
 // through the boards and the ends of the gudgeons enter the stone.
 const f=k.frame(0,.715,0,PI);
 f.box(0,.011,.456,.614,.064,.712,char);
 for(let i=-2;i<=2;i++)f.box(i*.113,-.009,.482,.109,.059,.66,
  ['wood',['#764c33','#71442b','#79563b','#695036','#79563a'][i+2]]);
 for(const s of [-1,1]){
  ashlar(f,s*.352,.057,.419,.138,.242,.79,granite,77+s);
  f.box(s*.303,-.028,.46,.034,.062,.717,bar);
  const z=.813+s*.239;
  f.box(-.045,-.046,z-.024,.595,.025,.048,bar);
  f.post(-.319,-.05,z-.058,.116,.022,bronze,9);
  f.rod([-.404,.018,z],[f.detail===2?-.328:-.319,-.048,z],.019,bar,7);
  if(f.detail===2)for(const x of [-.237,-.056,.179])f.rod([x,-.055,z],[x,-.069,z],.012,amber,7,.007);
 }
 ashlar(f,0,.028,.336,.784,.18,.116,stone,271);
 ashlar(f,0,.028,1.175,.88,.182,.172,stone,351);
 f.box(.228,-.047,.71,.059,.023,.168,bronze);
 f.rod([.181,-.044,.821],[.348,-.044,.821],.019,bar,8);
 if(f.detail===2){
  const line=[];
  for(let i=0;i<=12;i++)line.push([.238+.049*cos(i*PI/6),-.087-.016*sin(i*PI/6),.752+.047*sin(i*PI/6),.006]);
  sweep(f,line,amber,6,[0,1,0]);
  f.rod([.238,-.047,.798],[.238,-.119,.798],.011,bronze,10);
 }
}
function returnGrille(k){
 // A dark return behind a removable comb in the back of the basin. Its
 // six slots cross the waterline and keep the cut stems out of the drain.
 const f=k.frame(.359,.461,0);
 f.box(0,.027,.534,.264,.079,.093,char);
 for(const s of [-1,1])f.box(.135*s,-.012,.519,.019,.046,.127,jade);
 f.box(0,-.008,.623,.297,.051,.017,bronze);
 for(let j=-2;j<=2;j++)f.box(.043*j,-.018,.533,.012,.025,.093,jade);
}
export function cressHead(k){
 const x=-.523,y=1.081,f=k.frame(x,y-.35);
 f.course?.('cress');
 k.block(x,y,.951,.793);
 if(!k.mark)return;
 const floor=min(f.g(-.43,.721),f.g(.43,.721),f.g(-.43,0),f.g(.43,0))-.156;
 // Maintain the same source and water surfaces down to the last tier.
 f.box(0,.349,floor,.841,.628,1.422-floor,smoke);
 bentSpout(f);
 if(!k.detail){
  f.box(0,.35,1.409,1.048,.831,.188,tufa);
  f.box(0,.35,1.567,.857,.652,.157,granite);
  return;
 }
 for(const s of [-1,1]){
  for(let j=0;j<5;j++){
   const z=Math.max(floor,-.2)+.32*j;
   ashlar(f,s*.397,.352,z,.16,.678,.34,j%2?stone:granite,107+7*j+s);
  }
  ashlar(f,s*.399,.029,.706,.142,.155,.698,stone,117+s);
 }
 ashlar(f,0,.35,floor,.985,.766,.399-floor,stain,543);
 ashlar(f,0,.351,1.269,.94,.744,.143,stone,438);
 ashlar(f,0,.35,1.385,1.016,.808,.117,granite,966);
 ashlar(f,0,.35,1.477,1.043,.833,.119,cut,445);
 ashlar(f,0,.35,1.576,.927,.755,.078,smoke,413);
 ashlar(f,0,.35,1.627,.861,.685,.117,tufa,333);
 ashlar(f,0,.012,.699,.674,.116,.693,cut,711);
 f.box(0,-.036,.74,.607,.02,.615,tufa);
 access(f);
 if(k.detail===2){
  panel(f);returnGrille(k);
  for(const s of [-1,1]){
   f.box(0,.351+s*.413,1.501,.942,.027,.025,['basalt','#b19671']);
   f.box(s*.509,.351,1.501,.031,.714,.023,['basalt','#b09879']);
  }
 }
}

