// The White Reed. A carved alabaster egret about to leave the cup.
// The two ankles are pinned through a bronze lotus into the central boss.
import {gem,sweep,rail} from './spring-carving.js';
import {heronWings} from './spring-wings.js';
const {sin,cos,PI}=Math;
const pearl=['alabaster','#faf3df'],warm=['alabaster','#ede2cd'],blue=['alabaster','#a7c6bd'];
const dark=['verdigris','#1b444e'],gold=['gilt','#edbc66'],goldDark=['brass','#b57b3b'];
const jet=['iron','#201d1b'],ivory=['alabaster','#fff4da'];
const xAxis=[1,0,0];

function foot(k){
 const high=k.detail===2;
 k.post(0,0,-.024,.042,.273,'brass',high?32:12,.264);
 k.post(0,0,.018,.044,.26,dark,high?32:12,.234);
 if(high){
  for(let j=0;j<12;j++){
   const f=k.frame(0,0,0,PI*j/6);
   sweep(f,[[0,.056,.036,.021,.018],[0,.191,.058,.056,.019],
    [0,.241,.068,.043,.013],[0,.284,.101,.002,.002]],j%2?gold:['verdigris','#397374'],7,xAxis,{carved:true});
  }
 }
 for(const s of [-1,1]){
  const x=.113*s,y=.029+s*.047;
  const shin=[[x,y,.033,.047],[x,y,.097,.035],[.116*s,.14+s*.07,.491,.025],
   [.118*s,.165+s*.076,.554,.045],[.123*s,.117+s*.05,.634,.043],[s*.136,-.055,.934,.064]];
  sweep(k,shin,gold,high?11:6);
  if(high){
   for(const shift of [-1,0,1]){
    const reach=shift?.136:.197;
    sweep(k,[[x,y,.079,.023],[x+shift*.029,y-.073,.074,.017],
     [x+shift*.069,y-reach,.062,.012],[x+shift*.072,y-reach-.025,.051,.003]],gold,6);
   }
   // Pair of cast ferrules aligned with the shin, clear of the knee.
   const [a,b]=[shin[1],shin[2]];
   for(const t of [.71,.892]){
    const cuff=[[t-.036,1.007],[t-.024,1.175],[t+.024,1.175],[t+.036,1.007]];
    sweep(k,cuff.map(([u,s])=>{
     const p=a.map((v,i)=>v+(b[i]-v)*u);p[3]*=s;return p;
    }),goldDark,11);
   }
  }
 }
}

function plumage(k){
 const high=k.detail===2;
 const breast=[[0,-.513,1.047,.042,.054],[0,-.476,1.046,.154,.183],
  [0,-.32,1.022,.258,.263],[0,-.047,1.012,.304,.303],[0,.226,1.02,.259,.259],
  [0,.501,1.065,.187,.18],[0,.743,1.084,.106,.104],[0,.961,1.059,.032,.027]];
 sweep(k,rail(breast,high?3:1),warm,high?22:10);
 for(let i=-3;i<=3;i+=high?1:2){
  const x=i/3,z=.042*Math.abs(i);
  sweep(k,[[.107*x,.181,1.103,.051,.035],[.186*x,.504,1.113,.098,.047],
   [.203*x,.821,1.061+z*.5,.078,.034],[.256*x,1.163-.14*x*x,.913+z,.016,.008]],i%2?dark:blue,high?8:5);
 }
 const neck=[[0,-.291,1.055,.166,.171],[0,-.408,1.179,.184,.168],
  [0,-.469,1.325,.154,.135],[0,-.449,1.458,.115,.108],
  [0,-.351,1.606,.088,.093],[0,-.297,1.729,.073,.081],
  [0,-.316,1.853,.07,.075],[0,-.391,1.953,.077,.085],
  [0,-.512,2.014,.103,.098],[0,-.581,2.031,.102,.085]];
 sweep(k,rail(neck,high?3:1),pearl,high?20:9);
 if(!high)return;
 // Tapering breast plumes overlap from the neck to the keel.
 for(let i=-3;i<=3;i++){
  const u=i/3,x=.145*u;
  const line=[[x*.72,-.484+u*u*.048,1.423,.025,.022],
   [x,-.589+.053*u*u,1.279,.041,.027],[x*1.22,-.553+.094*u*u,1.104,.053,.033],
   [x*1.22,-.499+.078*u*u,.952,.042,.03],[x*1.09,-.397+.079*u*u,.813+.068*u*u,.004,.006]];
  sweep(k,rail(line),i%2?pearl:ivory,8,xAxis,{carved:true});
 }
}

function head(k){
 const high=k.detail===2;
 const skull=[[0,.211,-.017,.038,.052],[0,.141,.004,.117,.116],[0,.021,0,.139,.136],
  [0,-.089,-.002,.12,.113],[0,-.175,-.013,.08,.074],[0,-.242,-.023,.042,.048]];
 sweep(k,rail(skull,high?3:1),pearl,high?18:10);
 const beak=[[0,-.143,-.019,.082,.057],[0,-.245,-.024,.064,.049],
  [0,-.382,-.042,.043,.044],[0,-.677,-.102,.021,.022],[0,-.907,-.164,.003,.004]];
 sweep(k,beak,gold,high?10:6);
 for(const s of [-1,1]){
  sweep(k,[[.067*s,-.195,-.008,.013,.018],[.115*s,-.105,.018,.032,.034],
   [.137*s,.019,.025,.031,.034],[.104*s,.129,.049,.038,.035],
   [.103*s,.303,.063,.024,.025],[.139*s,.618,-.034,.002,.003]],dark,high?9:5,[0,0,1]);
  gem(k,.133*s,-.082,.032,.023,.043,.041,gold,high?12:6,high?7:4);
  if(high){
   gem(k,.152*s,-.085,.032,.015,.026,.026,jet,12,7);
   gem(k,.166*s,-.093,.04,.0038,.0041,.0041,ivory,7,4);
   const seam=beak.map(([x,y,z,w])=>[s*(w-.002),y,z-.003,.003]);
   sweep(k,seam,goldDark,6);
   sweep(k,[[s*.076,.022,.088,.017,.02],[s*.087,.18,.127,.025,.019],
    [s*.09,.369,.121,.017,.012],[s*.127,.729,.011,.002,.0015]],gold,7,[0,0,1]);
  }
 }
}
// A continuous silhouette survives the last change of detail. At this
// distance a wing is a single cambered fan and the wire has vanished.
function distant(k){
 k.post(0,0,-.022,.1,.249,dark,7);
 for(const s of [-1,1]){
  sweep(k,[[.114*s,.049,.038,.048],[.115*s,.143,.555,.044],[.137*s,-.046,.969,.064]],gold,5);
  const q=[.02,.22,.5,.76,1].map(t=>{
   const a=Math.sin(t*PI);
   return [s*(.935+.877*Math.sin(t*2.95)+.183*t),-.146+1.341*t+.055*s,2.16-.94*t+.252*a+.03*s];
  });
  for(let i=1;i<q.length;i++){
   const a=q[i-1],b=q[i];
   const mid=p=>[p[0]*.63,p[1]*.68,1+(p[2]-1)*.64];
   k.face([a,b,mid(b),mid(a)],dark);
   k.face([mid(a),mid(b),[.08*s,.123,1.043]],blue);
  }
 }
 sweep(k,[[0,.882,1.044,.058],[0,0,1.011,.311],[0,-.379,1.133,.23],
  [0,-.459,1.407,.139],[0,-.303,1.802,.079],[0,-.547,2.031,.136],[0,-.753,2.01,.081]],pearl,6);
 sweep(k.frame(0,-.588,2.033,.279),[[0,-.086,-.01,.083],[0,-.917,-.162,.004]],gold,5);
}
export function heron(k){
 if(!k.mark)return;
 if(!k.detail)return distant(k);
 foot(k);plumage(k);heronWings(k);
 head(k.frame(0,-.588,2.033,.279));
}

