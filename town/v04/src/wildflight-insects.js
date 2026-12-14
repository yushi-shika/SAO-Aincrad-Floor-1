// Dimensional insect models; the only flat coordinates are intrinsic to the
// cuticle. Both faces of the same wing curl about its actual insertion.
import {sculpture} from './wildflight-plumage.js';
const {sin,cos,PI,hypot,max,min,sqrt}=Math;
const sides=[-1,1],tau=2*PI;
const cocoa=[.069,.029,.012],umber=[.121,.056,.012],soot=[.018,.011,.009],sable=[.024,.021,.028];
const gold=[1.,.502,.053],pearl=[.95,.923,.761],bronze=[.297,.116,.03],glint=[.634,.803,.87];
const grass=[.292,.464,.039],chaff=[.751,.641,.197],olive=[.173,.206,.017];
const tone=(col,k)=>col.map(x=>x*k);
const unit=(x,y,z)=>{const h=1/max(1e-7,hypot(x,y,z));return [h*x,h*y,h*z]};
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const cross=([x,y,z],[a,b,c])=>unit(y*c-z*b,z*a-x*c,x*b-y*a);
const blend=(a,b,t)=>a.map((x,i)=>x+t*(b[i]-x));

// Narrow tapered tubes for antennae, proboscis and jointed legs. Unlike
// a loft parallel to the thorax, these can turn through the vertical.
function thread(f,rows,dye,part=0,count=4,folded=rows){
 let prev,axis;
 for(let i=0;i<rows.length;i++){
  const p=rows[i],d=unit(...sub(rows[min(i+1,rows.length-1)],rows[max(0,i-1)]));
  const a=cross(d,axis||(Math.abs(d[0])>.8?[0,0,1]:[1,0,0])),b=cross(a,d);
  axis=b;
  const ring=[];
  for(let j=0;j<count;j++){
   const t=tau*j/count,n=a.map((x,k)=>x*cos(t)+b[k]*sin(t));
   const rgb=typeof dye==='function'?dye(i,j):dye;
   const position=n.map((x,k)=>p[k]+x*p[3]);
   const target=folded===rows?position:n.map((x,k)=>folded[i][k]+x*p[3]);
   ring.push(f.point(position,n,rgb,null,part,target));
  }
  if(prev)for(let j=0;j<count;j++){
   const k=(j+1)%count;
   f.quad(prev[j],ring[j],ring[k],prev[k]);
  }
  prev=ring;
 }
}
function feet(f,s,size,front=0,part=8){
 for(let j=-1;j<=1;j++){
  const y=front+.081*j,belly=size>.19?.102:0;
  thread(f,[[.033*s,y,0,.01],[.115*s,y+j*.098,-.035,.008],
   [.128*s,y+j*.114,-size,.0045],[.097*s,y+j*.131,-size,.002]],cocoa,part,4,
   [[.033*s,y,0],[s*(.093+.63*belly),y+j*.071,-.041-belly*.35],
    [s*(.078+.58*belly),y+j*.054-.117,-.083-belly],[s*(.061+.46*belly),y+j*.052-.168,-.079-belly]]);
 }
}
// The two contours do not share a root. Follow a vein to the apex of
// each lobe, with a smaller notch and a curl between adjacent veins.
const fore=[
 [.064,.203],[.271,.411],[.518,.552],[.766,.654],[.912,.628],
 [.985,.556],[.971,.424],[.931,.321],[.873,.201],[.802,.096],
 [.706,.004],[.571,-.106],[.083,-.176]
];
const hind=[
 [.06,.04],[.492,.088],[.708,.039],[.793,-.117],[.756,-.267],
 [.692,-.392],[.606,-.487],[.512,-.557],[.403,-.601],[.304,-.577],
 [.203,-.526],[.111,-.412],[.051,-.236]
];
function vane(f,s,front){
 const edge=front?fore:hind,root=front?[.032,.082]:[.035,-.062];
 const bands=[0,.23,.55,.77,.91,1];
 const count=4*(edge.length-1),rows=[];
 for(let i=0;i<=count;i++){
  const j=min(edge.length-2,Math.floor(i/4)),t=i/4-j;
  const a=edge[max(0,j-1)],b=edge[j],c=edge[j+1],d=edge[min(edge.length-1,j+2)];
  const scallop=sin(PI*t),w=(front?.017:.036)*scallop*(j>2&&j<11?1.:.21);
  const rim=b.map((v,k)=>v+(c[k]-v)*t+t*(1-t)*.5*((1-t)*(2*v-a[k]-c[k])+t*(2*c[k]-v-d[k])));
  const P=bands.map(l=>{
   const [x,y]=blend(root,rim,l*(1+w));
   const z=(front?.029:-.013)+x*y*.1+.14*l*(1-l)+.017*scallop*l;
   return [s*x,y,z];
  });
  rows.push(P);
 }
 for(let i=0;i<=count;i++)for(let j=0;j<bands.length;j++){
  const p=rows[i][j],r=bands[j],u=i*.25;
  const tip=sub(rows[min(i+1,count)][j],rows[max(0,i-1)][j]);
  const vein=sub(rows[i][min(j+1,bands.length-1)],rows[i][max(0,j-1)]);
  let n=cross(tip,vein);
  if(j===0)n=[0,0,1];else if(n[2]<0)n=n.map(v=>-v);
  // Morph targets extend only the sun swallowtail, including a delicate,
  // narrow spatulate tail separated from the last rounded hindwing lobe.
  const tail=front?0:max(0,1-Math.abs(u-7.5)*2.91)**1.28;
  const long=[p[0]*(front?1.036:1.)+s*.078*tail*r**5,
   p[1]+(front?.153*max(0,1-Math.abs(u-4)/5):-.048)*r-.298*tail*r**5,
   p[2]-.024*tail*r**3];
  const k=f.point(p,n,[u,r,front?1:0],null,front?4:6,long);
  const m=bands.length;
  if(i&&j===1)f.tri(k-m-1,k-m,k);
  else if(i&&j)f.quad(k-m-1,k-m,k,k-1);
 }
}
function butterfly(f){
 f.loft([[0,-.563,-.053,.004],[0,-.463,-.038,.023],[0,-.368,-.015,.031],
  [0,-.271,-.003,.033],[0,-.181,.012,.027],[0,-.106,.011,.044],
  [0,.003,.021,.059],[0,.108,.031,.048],[0,.162,.033,.013]],
  (i,z)=>z<-.33?umber:i<4?soot:i<=5?cocoa:sable,0,8);
 f.oval([0,.159,.029],[.049,.054,.053],cocoa,0,7);
 for(const s of sides){
  f.oval([s*.035,.18,.052],[.028,.037,.031],sable,0,6);
  f.oval([s*.056,.195,.069],[.007,.009,.009],glint,0,4);
  thread(f,[[s*.015,.186,.069,.009],[s*.059,.31,.135,.0055],[s*.137,.486,.178,.005],
   [s*.159,.522,.181,.012],[s*.172,.549,.174,.009],[s*.177,.56,.169,.001]],
   (i)=>i===4?gold:sable,9);
  feet(f,s,.166,.019);
  vane(f,s,false);vane(f,s,true);
 }
 // The feeding tube winds into a small coil tucked against the face.
 const tongue=[],coil=[];
 for(let j=0;j<=10;j++){
  const t=j*.1,a=1.67*PI*t,r=.042-.018*t;
  tongue.push([0,.192+.057*sin(3.16*t)-.084*t*t,.013-.182*t,.007-.005*t]);
  coil.push([0,.192+r*sin(a),-.029+r*cos(a)]);
 }
 thread(f,tongue,bronze,8,4,coil);
}
function hoverfly(f){
 // Paired thick/thin black bands on a flattened orange abdomen. A short
 // face and broad hemispheres set the fly apart from the workers at the hives.
 const bands=[[-.691,.016],[-.63,.074],[-.556,.108],[-.546,.112],[-.451,.143],
  [-.441,.147],[-.409,.148],[-.4,.147],[-.315,.154],[-.309,.154],
  [-.218,.157],[-.208,.151],[-.158,.14],[-.147,.133],[-.071,.105],[-.05,.072]];
 f.loft(bands.map(([y,r])=>[0,y,0,r,.726*r]),
  (i,z)=>[0,1,2,5,6,9,10,13,14].includes(i)?soot:z<-.3?bronze:gold,0,7);
 f.oval([0,.05,.018],[.15,.181,.175],(i,z)=>z>.31?umber:sable,0,8);
 f.oval([0,.232,.031],[.143,.125,.138],gold,0,7);
 for(const s of sides){
  f.oval([s*.083,.263,.062],[.094,.101,.119],(i,z)=>z>.4?bronze:cocoa,0,7);
  f.oval([s*.129,.32,.132],[.019,.021,.018],glint,0,5);
  thread(f,[[.044*s,.347,.06,.012],[.061*s,.395,.103,.014],[.097*s,.427,.123,.002]],soot);
  feet(f,s,.209,.04);
  thread(f,[[.094*s,-.041,.119,.012],[.099*s,.105,.131,.012],[.088*s,.178,.105,.002]],gold);
  const ribs=[[.081,.1,.012],[.233,.115,-.127],[.54,.073,-.344],[.807,-.007,-.409],
   [.944,-.108,-.354],[.984,-.211,-.256],[.959,-.238,-.249]];
  const membrane=ribs.map(([x,a,b])=>[0,.065,.293,.77,1].map(v=>[x,a+(b-a)*v,.143+sin(x*3.2)*.058-v*.032]));
  f.feather(membrane,(i,j)=>[i/(ribs.length-1),[0,.065,.293,.77,1][j],1],glint,10,s);
 }
}
function grasshopper(f){
 const stripe=(i,z)=>z>.41?grass:z>-.14?cocoa:z>-.45?chaff:olive;
 f.loft([[0,-.945,.011,.014],[0,-.74,.023,.078],[0,-.36,.04,.127],
  [0,-.146,.052,.153],[0,.139,.072,.138],[0,.269,.093,.101]],stripe,0,8);
 f.oval([0,.263,.092],[.155,.164,.158],stripe,0,8);
 for(const s of sides){
  f.oval([s*.108,.321,.147],[.064,.077,.079],(i,z)=>z>.64?bronze:cocoa,0,8);
  f.oval([s*.152,.345,.19],[.014,.018,.016],pearl,0,4);
  thread(f,[[s*.053,.35,.156,.012],[s*.103,.655,.301,.007],[s*.178,.835,.411,.002]],umber,9);
  f.loft([[s*.046,-.733,.086,.018,.005],[s*.069,-.482,.132,.049,.035],
   [s*.095,-.178,.146,.069,.066],[s*.086,.12,.167,.048,.058]],
   (i,z,j)=>j===2?chaff:z>.09?grass:olive,0,6);
  // A pale line follows the pronotum onto each folded wing cover.
  thread(f,[[s*.067,-.709,.106,.003],[s*.105,-.482,.126,.009],
   [s*.158,-.177,.165,.011],[s*.133,.113,.182,.012],[s*.112,.209,.16,.004]],chaff);
  // The near and far leg have the same joint centre. A separate hinge
  // below each thick femur lets the tibia extend at takeoff.
  thread(f,[[s*.098,-.072,.018,.044],[s*.202,-.196,.117,.083],
   [s*.238,-.369,.227,.062],[s*.263,-.571,.347,.031]],
   (i,j)=>j===1?cocoa:j===2?chaff:grass,11,6);
  thread(f,[[s*.274,-.19,.136,.010],[s*.294,-.369,.247,.009],
   [s*.291,-.57,.351,.004]],chaff,11);
  thread(f,[[s*.263,-.571,.347,.029],[s*.291,-.338,.091,.016],
   [s*.307,-.102,-.139,.013],[s*.329,.047,-.142,.004]],(i)=>i===1?bronze:olive,12,5);
  for(const t of [-1,1]){
   const b=.065+t*.156;
   thread(f,[[s*.104,b,.019,.026],[s*.22,b+t*.212,.047,.021],
    [s*.251,b+t*.306,-.137,.014],[s*.254,b+t*.426,-.14,.004]],olive);
  }
 }
}
export function insectModel(kind){
 const f=sculpture();
 if(kind==='butterfly')butterfly(f);
 else if(kind==='hoverfly')hoverfly(f);
 else grasshopper(f);
 const g=f.build();
 for(const attr of ['turn','lining'])g.deleteAttribute(attr);
 return g;
}
