// Three growers and the baker share the weigh-house. All dimensions are
// metres. Heights are relative to the actual top of the packing bed.
const {sin,cos,min,PI}=Math,tau=2*PI;
const colours=[
 ['#a22318','#de481c','#9c151a','#e46527','#c5231a'],
 ['#da6e17','#f1a033','#f68b20','#e6831a','#ed9222'],
 ['#90a430','#c2b82a','#a1b73a','#729d39','#b0be3c'],
 ['#683253','#452f56','#693260','#4f345d','#87405c'],
 ['#c07132','#cd7d36','#cd8034','#c16a24','#ca803b']
];
// Meridian of an apple, mandarin, pear, damson and long loaf.
// Each pair of slopes is evaluated at a true shared edge before rotation.
const cuts=[
 [[0,.016],[.61,.117],[.904,.463],[1.008,1.038],[.861,1.523],[.474,1.748],[0,1.557]],
 [[0,0],[.68,.217],[1.02,.883],[.928,1.397],[.529,1.691],[0,1.75]],
 [[0,0],[.81,.215],[1.015,.777],[.721,1.472],[.428,2.145],[0,2.246]],
 [[0,0],[.77,.27],[1.,1.1],[.705,1.9],[0,2.11]],
 [[0,.0],[.94,.121],[1.,.647],[.681,1.208],[0,1.402]]
];
const skin=['peel','peel','peel','peel','crumb'];
const calyx=['peel','#432b0f'],scar=['crumb','#f4c785'];
const topLeaf=['leaves','#6a962e'],curl=['leaves','#344d16'];
const boxEnd=['cedar','#965c36'],edge=['oak','#ac764d'];
function fruit(tray,x,y,h,rx,ry,size,kind,seed,front){
 const bread=kind===4,pear=kind===2,apple=kind===0;
 const twist=.11*sin(seed)+(bread?0:seed);
 const f=tray.frame(x,y,h,twist);
 const mat=[skin[kind],colours[kind][Math.floor(seed*787)%5]];
 // Save the soft outline for the exposed row. A fruit cradled behind
 // another still has an uninterrupted lower skin and a closed crown.
 const n=apple?(front===true?14:front?10:8):front===2?7:front?(pear?11:10):7;
 const rows=(!front&&!bread)?cuts[kind].filter((p,i)=>i!==1):cuts[kind];
 const lean=pear?.255*sin(seed*22):.042*sin(seed*31);
 let last,ln;
 for(let i=0;i<rows.length;i++){
  const [r,z]=rows[i],pos=[],dir=[];
  const a=rows[Math.max(i-1,0)],b=rows[Math.min(i+1,rows.length-1)];
  const slope=(a[0]-b[0])/Math.max(.021,b[1]-a[1]);
  for(let j=0;j<n;j++){
   const t=tau*(j+.156)/n,c=cos(t),s=sin(t);
   const lobes=apple?.018*cos(5*t+seed):0;
   const wobble=1.+.018*sin(3*t+seed)+.015*cos(2*t+seed)+lobes;
   pos.push([rx*(r*c*wobble+lean*z*z*.229),ry*(r*s*wobble),z*size]);
   const dz=slope-.458*lean*z*c;
   dir.push(r?[c/rx,s/ry,dz/size]:[0,0,i?1:-1]);
  }
  if(last)for(let j=0;j<n;j++){
   const k=(j+1)%n;
   if(i===1)f.face([last[0],pos[k],pos[j]],mat,[ln[0],dir[k],dir[j]]);
   else if(!r)f.face([last[j],last[k],pos[0]],mat,[ln[j],ln[k],dir[0]]);
   else f.face([last[j],last[k],pos[k],pos[j]],mat,[ln[j],ln[k],dir[k],dir[j]]);
  }
  last=pos;ln=dir;
 }
 if(bread){
  // Open cuts in the flour, following the crown of the risen dough.
  for(const a of [-.449,0,.449]){
   const v=(x,y)=>[x*rx,y*ry,size*(1.416-.296*Math.hypot(x,y))];
   f.face([v(-.46,a-.131),v(0,a-.065),v(.46,a+.131)],scar);
   f.face([v(.46,a+.131),v(0,a+.065),v(-.46,a-.131)],scar);
  }
  return;
 }
 if(kind===3&&!front)return;
 const tip=last[0],u=tip[0],v=tip[2],s=size;
 const end=[u+.142*s,.028*s,v+s*(pear?.351:apple?.312:.098)];
 const stem=[u-.024*s,0,v-.121*s],r=.061*s;
 f.face([[stem[0]-r,0,stem[2]],[stem[0]+r,0.,stem[2]],[end[0]+r,0,end[2]],[end[0]-r,0,end[2]]],calyx);
 f.face([[u,-r,v-.047*s],[u,r,v-.047*s],[end[0],r,end[2]],[end[0],-r,end[2]]],calyx);
 if(kind<3&&sin(15*seed)>-.01){
  const e=[u+.086*s,.01*s,v+.142*s],a=[u+.681*s,.085*s,v+.426*s];
  const b=[u+1.148*s,.248*s,v+.358*s];
  for(const sign of [-1,1]){
   const m=[u+.671*s,(.103+.28*sign)*s,v+(.36+.155*sign)*s];
   f.face([e,m,a],sign>0?topLeaf:curl);f.face([a,m,b],sign>0?topLeaf:curl);
  }
 }
}
export function produce(k,x,y,z,index,wide=.812){
 if(!k.detail)return;
 const a=k.frame(x,y,z),w=wide*.5;
 if(k.detail===1){
  a.box(0,0,.0,wide,.655,.183,'cedar');
  // Several little crowns preserve the colour grouping at a distance.
  for(let i=0;i<3;i++){
   const u=(i-1)*.292*wide;
   a.post(u,0,.181,.156,.132,[skin[index],colours[index][i]],4,.089);
  }
  return;
 }
 const bed=.178;
 for(const s of [-1,1]){
  a.box(0,s*.311,.004,wide,.037,.088,boxEnd);
  a.box(0,s*.313,.099,wide,.04,.119,edge);
  a.box(s*(w-.021),0,.001,.043,.593,.235,boxEnd);
  a.box(s*(w-.058),-.343,.014,.055,.021,.212,'walnut');
  for(const h of [.052,.185]){
   const t=s*(w-.058);
   a.face([[t-.01,-.354,h],[t,-.354,h+.012],[t+.01,-.354,h],[t,-.354,h-.012]],'brass');
  }
 }
 const bread=index===4;
 const cols=bread?3:4,rows=bread?2:3;
 const width=(wide-.098)/cols,depth=.57/rows;
 // A continuous woven sheet. The chart is in packing cells so the
 // contact patch sits below each fruit even on a turned market stall.
 const base=.003,A=w-.031,B=.304;
 const pts=[[-A,-B,bed],[A,-B,bed],[A,B,bed],[-A,B,bed]];
 a.face(pts,'packing',pts.map(([u,v])=>[u/width+cols*.5,v/depth+rows*.5]));
 for(let i=0;i<4;i++){
  const p=pts[i],q=pts[(i+1)%4];
  a.face([[p[0],p[1],base],[q[0],q[1],base],q,p],['rope','#765233']);
 }
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
  const seed=3.17+1.34*i+.7491*j+.197*index+.826*cos(x*7.362+i*8.53+j);
  const u=(i+.5-cols/2)*width+.041*width*sin(seed*53);
  const v=(j+.5-rows/2)*depth+.068*depth*cos(seed*59);
  const r=min(width,depth)*(.452+.028*sin(seed*7.31));
  const dx=bread?.444*width:r,dy=bread?.45*depth:r;
  fruit(a,u,v,bed-.004,dx,dy,r*(.977+.044*sin(seed*43)),index,seed,j===0);
  if(!bread&&index!==2&&j===0&&i!==0&&((i+index)%2===0||i===1)){
   const rise=(index===3?1.266:index===0?1.136:1.076)*r;
   fruit(a,u-.514*width,v+.524*depth,bed+rise,.962*r,.94*r,r,index,seed+3.276,2);
  }
 }
}


// Each household delivers a different glaze. Throw the jug as a continuous
// vessel, including the inside rim. The handle returns into the shoulder.
const slip=['marble','#ecd6a1'];
export function jug(k,x,y,z,choice){
 const glazes=[['verdigris','#34737a'],['marble','#855139'],['jewel','#255980']];
 const ink=glazes[choice%3],t=choice%2?-1:1;
 const f=k.frame(x,y,z,.242*t),n=10;
 const rows=[[.094,-.018],[.114,.038],[.156,.118],[.175,.215],[.171,.236,ink],
  [.168,.254,slip],[.162,.284,ink],[.133,.334],[.064,.381],
  [.055,.457,ink],[.076,.474],[.074,.495,ink],[.053,.493],[.051,.428,'walnut'],[0,.42,'walnut']];
 const pt=(j,r,z)=>[r*cos(tau*j/n),r*sin(tau*j/n),z];
 let ring;
 for(const [r,h,m=slip] of rows){
  const next=Array.from({length:n},(_,j)=>pt(j,r,h));
  if(ring)for(let i=0;i<n;i++){
   const b=(i+1)%n;
   f.face(r?[ring[i],ring[b],next[b],next[i]]:[ring[i],ring[b],next[i]],m);
  }
  ring=next;
 }
 const loop=[[.049,.436],[.142,.458],[.205,.427],[.223,.360],[.206,.302],[.154,.281]];
 for(let i=1;i<loop.length;i++){
  const [a,h]=loop[i-1],[b,l]=loop[i];
  f.rod([t*a,0,h],[t*b,0,l],.019,ink,5,.021);
 }
 // Two white scallops crossing the darker shoulder ring.
 for(let i=5;i<10;i++){
  const theta=(i+.5)*tau/n;
  const v=(r,z,d)=>[r*cos(theta+d),r*sin(theta+d),z];
  f.face([v(.164,.256,0),v(.163,.269,-.105),v(.158,.283,0)],slip);
  f.face([v(.158,.283,0),v(.163,.269,.105),v(.164,.256,0)],slip);
 }
}


