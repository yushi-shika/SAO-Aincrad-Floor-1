// Parametric botanical and bakery forms for the plains market stalls.
// Every meridian runs from blossom/base pole (-Z) to stalk/crown pole (+Z)
// in units of the species radius, evaluated via a closed Catmull-Rom spline
// with exact analytical normals (ribs, plum suture, oval section, axis bend).
const {sin,cos,exp,PI,hypot,atan2,min,max,abs}=Math,tau=2*PI;

export const species=[
 // 0: Orchard apple (5-lobed ribbed profile, blossom basin, stem hollow)
 {name:'apple',kind:0,skin:'peel',radius:.060,
  cut:[[0,-.80],[.17,-.865],[.42,-.855],[.75,-.62],[.96,-.24],[.99,.12],[.90,.46],[.68,.71],[.42,.80],[.20,.75],[.07,.62],[0,.58]],
  caps:[.26,.24],ribs:[[5,.024,-1],[2,.014,0]],
  tones:['#9b3025','#a93e28','#8d2a23','#b54d2b','#a03729'],shade:'#7d231b',hollow:'#947a3b',
  stalk:[.59,.48,.11,.032,.046],eye:.13,leaf:[1.02,.44],leafTone:['#52732c','#3e5b24']},

 // 1: Sweet mandarin / orange (oblate citrus, green 5-star calyx button, R/G<1.48)
 {name:'mandarin',kind:1,skin:'peel',radius:.055,
  cut:[[0,-.84],[.16,-.855],[.40,-.825],[.70,-.655],[.92,-.37],[1.0,0],[.92,.38],[.70,.66],[.40,.83],[.16,.855],[0,.835]],
  caps:[.16,.20],ribs:[[8,.008,0]],
  tones:['#c68630','#ce8e34','#be822e','#d2943a','#c38732'],shade:'#9c6d28',hollow:'#b67b2d',
  button:.18,navel:.08,stalk:[.83,.18,.04,.034,.028],leaf:[1.08,.46],leafTone:['#3e6226','#2f4e1e']},

 // 2: Ribbed heirloom autumn squash / pumpkin (deep 9-flute ribs, woody peduncle)
 {name:'squash',kind:1,skin:'peel',radius:.104,
  cut:[[0,-.64],[.22,-.69],[.52,-.67],[.80,-.50],[.97,-.22],[1.0,.06],[.93,.35],[.74,.58],[.48,.70],[.24,.68],[.10,.61],[0,.58]],
  caps:[.22,.22],ribs:[[9,.088,0],[3,.014,0]],
  tones:['#bf8233','#c78a36','#b67d31','#cc8f3c','#b47b30'],shade:'#8d6326',hollow:'#6e572b',
  peduncle:[.58,.36,.15,.085,.058],eye:.12},

 // 3: Orchard pear (pyriform teardrop with organic curved neck, muted olive-gold)
 {name:'pear',kind:2,skin:'peel',radius:.051,bend:.11,bendZ0:.25,
  cut:[[0,-.88],[.20,-.92],[.50,-.84],[.82,-.55],[.98,-.12],[.93,.30],[.73,.68],[.54,1.02],[.42,1.32],[.35,1.58],[.21,1.74],[0,1.78]],
  caps:[.25,.19],ribs:[[4,.014,-1],[3,.012,1]],
  tones:['#6b8233','#7a8d39','#61782e','#86913f','#718535'],shade:'#556926',hollow:'#6d7430',
  stalk:[1.75,.42,.12,.030,.042],eye:.12,leaf:[.95,.40],leafTone:['#4e6f2b','#3a5722']},

 // 4: Savoy green cabbage (tight crisp inner heart + sculpted cupped wrapper leaves)
 {name:'cabbage',kind:2,skin:'crumb',radius:.081,
  cut:[[0,-.84],[.24,-.87],[.54,-.80],[.82,-.56],[.97,-.22],[1.0,.10],[.93,.44],[.74,.72],[.46,.88],[.20,.93],[0,.94]],
  caps:[.22,.18],ribs:[[7,.018,0],[3,.012,1]],
  tones:['#8ca160','#819757','#94a867','#7b9152','#899e5d'],shade:'#667c44',hollow:'#8a9f5c',
  wrapper:{tones:['#4f7333','#5a7e3a','#46682d'],rib:'#a5b57c',stem:'#c5be96'}},

 // 5: Damson plum (plump ovoid with crisp longitudinal suture crease, bloom + burgundy ripeness)
 {name:'plum',kind:3,skin:'crumb',radius:.046,crease:{depth:.095,width:.22},
  cut:[[0,-1.04],[.24,-1.01],[.54,-.86],[.81,-.54],[.95,-.14],[.96,.24],[.84,.60],[.60,.86],[.32,.97],[.12,.94],[0,.89]],
  caps:[.20,.18],ribs:[[2,.018,0]],
  tones:['#4c2444','#68283c','#3f2146','#743040','#562b4c','#47284b'],shade:'#29132d',hollow:'#5c4930',
  bloom:['#6c6181','#776b8c','#615878'],blush:['#6f293c','#7d3342','#5e2239'],cleft:'#26112a',
  stalk:[.90,.38,.09,.028,.036],leaf:[.92,.40],leafTone:['#4c6d2c','#395522']},

 // 6: Purple eggplant / aubergine (curved glossy-satin teardrop + 5-lobed green calyx cap)
 {name:'eggplant',kind:3,skin:'crumb',radius:.041,bend:.14,bendZ0:-.2,
  cut:[[0,-.98],[.28,-.96],[.60,-.82],[.86,-.52],[.96,-.12],[.91,.30],[.78,.72],[.64,1.12],[.52,1.46],[.40,1.70],[.22,1.82],[0,1.85]],
  caps:[.24,.20],ribs:[[3,.010,0]],
  tones:['#3b2042','#47274d','#331c3a','#502c55','#402347'],shade:'#1f0f26',hollow:'#476429',
  calyxCap:{tone:'#49682a',dark:'#3b5622',stem:'#4e6e2e',stemLen:.62,stemLean:.22}},

 // 7: Rustic oval hearth batard (broad flat hearth bottom, baked crust, sculpted 3D slashes/ears)
 {name:'batard',kind:4,skin:'crumb',radius:.124,oval:[1.0,.57],
  cut:[[0,0],[.42,0],[.76,.008],[.93,.08],[.99,.20],[1.0,.35],[.91,.55],[.73,.72],[.46,.83],[.19,.875],[0,.885]],
  caps:[.24,.18],ribs:[[2,.010,0]],
  tones:['#8f5a32','#9a6439','#84512c','#a36d41','#935d35'],shade:'#58331a',hollow:'#915d34',
  scoring:{style:'batard',crumb:'#dfc48e',ear:'#482410'}},

 // 8: Country round hearth boule (broad flat hearth bottom, baked crust, sculpted cross/diamond grigne)
 {name:'boule',kind:4,skin:'crumb',radius:.094,oval:[1.0,.93],
  cut:[[0,0],[.40,0],[.74,.008],[.91,.085],[.98,.21],[1.0,.39],[.91,.63],[.72,.84],[.45,.97],[.19,1.025],[0,1.035]],
  caps:[.24,.18],ribs:[[3,.012,0]],
  tones:['#8c5730','#986238','#824f2a','#a16b3f','#925c34'],shade:'#553118',hollow:'#8f5b33',
  scoring:{style:'boule',crumb:'#e1c792',ear:'#46230f'}}
];

// Which species each stall displays for slot index 0..4 (keeps exact plaza colour rhythm:
// 0=red, 1=warm-orange, 2=green, 3=deep-purple, 4=golden-brown bread).
// stallGoods: 0=Orin (ruby), 3=Alba (jade), 2=Sera (ochre).
export function speciesFor(slotIndex,stallGoods=0){
 if(slotIndex===0)return 0; // Red orchard apples on all three stalls
 if(slotIndex===1)return stallGoods===3?2:1; // Alba: autumn squash; Orin: mandarins
 if(slotIndex===2)return stallGoods===2?4:3; // Sera: savoy cabbages; Orin/Alba: orchard pears
 if(slotIndex===3)return stallGoods===2?6:5; // Sera: purple eggplants; Orin/Alba: damson plums
 return stallGoods===2?8:7; // Sera: country round boules; Orin/Alba: rustic oval batards
}

const fine=18;
export function meridian(sort){
 if(sort.line)return sort.line;
 const c=sort.cut,last=c.length-1;
 const at=i=>i<0?[-c[-i][0],c[-i][1]]:i>last?[-c[2*last-i][0],c[2*last-i][1]]:c[i];
 const r=[],z=[];
 for(let i=0;i<last;i++){
  const p=[at(i-1),at(i),at(i+1),at(i+2)];
  for(let s=0;s<(i===last-1?fine+1:fine);s++){
   const t=s/fine,t2=t*t,t3=t2*t;
   const w=[-.5*t3+t2-.5*t,1.5*t3-2.5*t2+1,-1.5*t3+2*t2+.5*t,.5*t3-.5*t2];
   r.push(max(0,w[0]*p[0][0]+w[1]*p[1][0]+w[2]*p[2][0]+w[3]*p[3][0]));
   z.push(w[0]*p[0][1]+w[1]*p[1][1]+w[2]*p[2][1]+w[3]*p[3][1]);
  }
 }
 const n=r.length;r[0]=r[n-1]=0;
 const nr=[],nz=[],way=[0],dir=[];
 let length=0,turn=0;
 for(let i=0;i<n;i++){
  const a=max(0,i-1),b=min(n-1,i+1);
  let dr=r[b]-r[a],dz=z[b]-z[a];
  if(i===0||i===n-1){dr=1;dz=0}
  const f=1/(hypot(dr,dz)||1);
  nr.push(dz*f);nz.push(-dr*f);dir.push(atan2(dz,dr));
 }
 nr[0]=0;nz[0]=-1;nr[n-1]=0;nz[n-1]=1;
 for(let i=1;i<n;i++)length+=hypot(r[i]-r[i-1],z[i]-z[i-1]);
 for(let i=1;i<n;i++){
  let d=abs(dir[i]-dir[i-1]);if(d>PI)d=tau-d;
  turn+=d;
 }
 const lift=(sort.ribs||[]).reduce((a,[,d])=>a+d,0);
 for(let i=1;i<n;i++){
  let d=abs(dir[i]-dir[i-1]);if(d>PI)d=tau-d;
  way.push(way[i-1]+hypot(r[i]-r[i-1],z[i]-z[i-1])/length+.7*d/(turn||1));
 }
 return sort.line={r,z,nr,nz,way,n,lift};
}

// Radial modulation factor f(theta) and angular derivative df/dtheta for ribs + plum suture.
function modulation(sort,z,theta,open){
 let f=1-(sort.line.lift||0),slope=0;
 const girdle=min(1,3*open);
 if(sort.ribs){
  for(const [lobes,depth,where] of sort.ribs){
   const w=girdle*(where<0?min(1,max(0,.25-z*.9)):where>0?min(1,max(0,.25+z*.9)):1);
   f+=depth*(1-w)+depth*w*(.5+.5*cos(lobes*theta));
   slope-=depth*w*.5*lobes*sin(lobes*theta);
  }
 }
 if(sort.crease){
  const {depth,width}=sort.crease;
  const s=sin(theta*.5),u=s/width,g=exp(-u*u)*girdle;
  f-=depth*g;
  // d/dtheta [-depth*girdle*exp(-(sin(t/2)/w)^2)] = depth*girdle*exp(-u^2)*(2*u)*(cos(t/2)/(2*w))
  slope+=depth*g*u*cos(theta*.5)/width;
 }
 return [f,slope];
}

// Evaluate bend offset bx(z) and its derivative bx'(z).
export function bendAt(sort,z){
 if(!sort.bend)return [0,0];
 const d=z-(sort.bendZ0||0);
 if(d<=0)return [0,0];
 return [sort.bend*d*d,2*sort.bend*d];
}

// Cached smooth shell moulds in species-unit space (axis along +Z).
const moulds=new Map();
export function mould(speciesIdx,around,bands){
 const key=speciesIdx*4096+around*64+bands;
 let m=moulds.get(key);
 if(m)return m;
 const sort=species[speciesIdx],{r,z,nr,nz,way,n}=meridian(sort);
 const [ox,oy]=sort.oval||[1,1];
 let a=1,b=n-2;
 while(a<n-3&&r[a]<sort.caps[0])a++;
 while(b>a+2&&r[b]<sort.caps[1])b--;
 const rows=[a],inner=bands-1;
 for(let i=1;i<inner-1;i++){
  const want=way[a]+(way[b]-way[a])*i/(inner-1);
  let j=rows[rows.length-1]+1;
  while(j<b-(inner-1-i)&&way[j]<want)j++;
  rows.push(j);
 }
 rows.push(b);
 const point=new Float64Array(inner*around*3),normal=new Float64Array(inner*around*3);
 rows.forEach((row,q)=>{
  const rz=r[row],zz=z[row],open=rz*rz/(rz*rz+zz*zz+1e-12);
  for(let j=0;j<around;j++){
   const t=tau*j/around,[f,slope]=modulation(sort,zz,t,open);
   const c=cos(t),s=sin(t),o=(q*around+j)*3;
   const pz=zz*f,[bx,dbx]=bendAt(sort,pz);
   point[o]=ox*rz*f*c+bx;
   point[o+1]=oy*rz*f*s;
   point[o+2]=pz;
   const g=slope/f;
   let u=nr[row]*(c+g*s)/ox,v=nr[row]*(s-g*c)/oy,w=nz[row];
   w-=dbx*u;
   const h=1/(hypot(u,v,w)||1);
   normal[o]=u*h;normal[o+1]=v*h;normal[o+2]=w*h;
  }
 });
 const [bxLow,dbxLow]=bendAt(sort,z[0]),[bxHigh,dbxHigh]=bendAt(sort,z[n-1]);
 const nHighLen=hypot(0,0,1)||1;
 const topPole=[bxHigh,0,z[n-1]],botPole=[bxLow,0,z[0]];
 const topNorm=[-dbxHigh/hypot(dbxHigh,1),0,1/hypot(dbxHigh,1)];
 const botNorm=[dbxLow/hypot(dbxLow,1),0,-1/hypot(dbxLow,1)];
 m={point,normal,inner,around,low:z[0],high:z[n-1],topPole,botPole,topNorm,botNorm,rows};
 moulds.set(key,m);
 return m;
}

// Orthonormal 3x3 frame (column-major): bearing, lean from vertical (+Z), roll about axis.
export function frame(bearing,lean,roll){
 const ct=cos(lean),st=sin(lean),ca=cos(bearing),sa=sin(bearing),cr=cos(roll),sr=sin(roll);
 const u=[ct*ca,ct*sa,-st],v=[-sa,ca,0];
 return [u[0]*cr+v[0]*sr,u[1]*cr+v[1]*sr,u[2]*cr+v[2]*sr,
         -u[0]*sr+v[0]*cr,-u[1]*sr+v[1]*cr,-u[2]*sr+v[2]*cr,
         st*ca,st*sa,ct];
}

// Exact surface sampler in species-unit space for the offline packing solver and audit.
// Works for all shapes including bent pears/eggplants and oval bread loaves.
export function sampleSurface(speciesIdx,around=24,bands=16){
 const sort=species[speciesIdx],m=mould(speciesIdx,around,bands);
 const pts=[m.botPole.slice(),m.topPole.slice()];
 for(let o=0;o<m.point.length;o+=3)pts.push([m.point[o],m.point[o+1],m.point[o+2]]);
 // Include cabbage outer wrapper leaf envelope in collision hull.
 if(sort.wrapper){
  for(let layer=0;layer<2;layer++){
   const count=layer?4:3,phase=layer?.55:0,rOut=layer?1.17:1.09;
   for(let i=0;i<count;i++){
    const a=tau*i/count+phase;
    for(const [angOff,rad,h] of [[-.32,rOut*.95,.15],[0,rOut,.38],[.32,rOut*.95,.15],[0,rOut*1.03,.66]]){
     pts.push([rad*cos(a+angOff),rad*sin(a+angOff),h]);
    }
   }
  }
 }
 let maxR=0,minZ=9,maxZ=-9;
 for(const p of pts){
  maxR=max(maxR,hypot(p[0],p[1],p[2]));
  minZ=min(minZ,p[2]);maxZ=max(maxZ,p[2]);
 }
 return {pts,maxR,minZ,maxZ};
}

// Signed radial clearance of point (x,y,z) in species-unit space from the solid skin.
// Positive outside, negative inside. Accounts for oval section, bend, ribs and crease.
export function unitClearance(speciesIdx,x,y,z){
 const sort=species[speciesIdx];
 const [bx]=bendAt(sort,z);
 const [ox,oy]=sort.oval||[1,1];
 const ux=(x-bx)/ox,uy=y/oy,uz=z;
 const {r,z:mz,n}=meridian(sort);
 const midZ=.5*(mz[0]+mz[n-1]);
 const dz=uz-midZ,rad=hypot(ux,uy),dist=hypot(rad,dz);
 if(dist<1e-9)return -1;
 // Find meridian intersection along ray from (0,0,midZ) in direction (rad, dz).
 const sinPhi=rad/dist,cosPhi=dz/dist;
 let best=0;
 for(let i=1;i<n;i++){
  const r0=r[i-1],z0=mz[i-1]-midZ,r1=r[i],z1=mz[i]-midZ;
  const dr=r1-r0,dzs=z1-z0;
  const den=dr*cosPhi-dzs*sinPhi;
  if(abs(den)<1e-12)continue;
  const t=(r0*cosPhi-z0*sinPhi)/-den;
  if(t<-1e-5||t>1+1e-5)continue;
  const s=(r0*dzs-z0*dr)/-den;
  if(s>best)best=s;
 }
 const theta=atan2(uy,ux);
 const sz=midZ+best*cosPhi,sr=best*sinPhi;
 const open=sr*sr/(sr*sr+sz*sz+1e-12);
 const [f]=modulation(sort,sz,theta,open);
 // Convert radial gap in normalized space back to approximate metric unit distance.
 const surfaceScale=hypot(ox*cos(theta)*sinPhi,oy*sin(theta)*sinPhi,cosPhi);
 return (dist-best*f)*surfaceScale;
}
