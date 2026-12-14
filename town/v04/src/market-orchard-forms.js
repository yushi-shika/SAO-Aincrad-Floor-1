// Turned forms of the market fruit. Every meridian runs from the blossom
// end to the stalk in units of the resting radius: the body never leaves
// the unit ball, so two fruit whose balls touch cannot cross. Only a
// declared neck (pear, quince) reaches beyond it and is surveyed separately.
const {sin,cos,PI,hypot,atan2,min,max,abs}=Math,tau=2*PI;

// radius: metres of the resting ball. caps: ring radii that bound the
// blossom basin and the stalk hollow, painted as their own flat discs.
// ribs: [lobes, depth, where] with where -1 blossom end, 0 girdle, 1 shoulder.
// stalk: [foot, length, lean, thickness at foot, at tip]. eye: radius of the
// dried calyx. button: the green calyx an orange keeps. crown: pomegranate.
// leaf: [length, width] of the blade a few fruit carry.
export const sorts=[
 {name:'apple',radius:.068,neck:9,
  cut:[[0,-.82],[.16,-.872],[.40,-.862],[.74,-.63],[.95,-.25],[.985,.12],[.90,.45],[.68,.70],[.42,.80],[.2,.76],[.07,.64],[0,.60]],
  caps:[.27,.25],ribs:[[5,.022,-1],[2,.012,0]],
  tones:['#ac3729','#b8402a','#9c2f2b','#bd4f2c','#a23530'],shade:'#8d261c',hollow:'#a98a3c',
  stalk:[.61,.52,.1,.03,.046],eye:.12,leaf:[1.02,.44]},
 {name:'orange',radius:.067,neck:9,
  cut:[[0,-.918],[.13,-.925],[.34,-.892],[.64,-.722],[.885,-.43],[.995,0],[.885,.432],[.64,.726],[.34,.898],[.13,.926],[0,.912]],
  caps:[.15,.19],ribs:[[7,.006,0]],
  tones:['#c07931','#cc8430','#c6742a','#d08a3a','#bd6f2c'],shade:'#ae5f24',hollow:'#c68a3a',
  button:.15,navel:.07,stalk:[.9,.2,.04,.034,.03],leaf:[1.12,.48]},
 {name:'pear',radius:.056,neck:.2,
  cut:[[0,-.89],[.2,-.925],[.5,-.845],[.82,-.55],[.975,-.12],[.93,.3],[.74,.68],[.55,1.0],[.43,1.3],[.36,1.56],[.22,1.74],[0,1.79]],
  caps:[.26,.2],ribs:[[4,.014,-1],[3,.012,1]],
  tones:['#61872c','#6f922f','#7a9434','#8a983a','#5d802e'],shade:'#557724',hollow:'#6d7a30',
  stalk:[1.76,.42,.12,.03,.042],eye:.12,leaf:[.95,.4]},
 {name:'pomegranate',radius:.066,neck:9,
  cut:[[0,-.91],[.22,-.918],[.5,-.83],[.8,-.578],[.965,-.21],[.985,.14],[.88,.47],[.66,.73],[.4,.895],[.22,.95],[.16,.958],[0,.96]],
  caps:[.24,.2],ribs:[[6,.02,0]],
  tones:['#8c3949','#9a3a44','#a0443f','#7f3046','#964a45'],shade:'#722d40',hollow:'#7a4038',
  crown:[.17,.26,.25],navel:.08},
 {name:'quince',radius:.066,neck:.55,
  cut:[[0,-.86],[.2,-.905],[.5,-.845],[.8,-.585],[.965,-.2],[.975,.15],[.85,.5],[.62,.78],[.43,.94],[.28,1.05],[.13,1.09],[0,1.07]],
  caps:[.25,.16],ribs:[[5,.026,-1],[5,.02,1],[2,.016,0]],
  tones:['#cca456','#d4ad52','#c99b48','#d9b65e','#c4a04c'],shade:'#b5923b',hollow:'#a58a42',
  stalk:[1.06,.24,.05,.04,.05],eye:.14,leaf:[1.1,.46]}
];

// A closed uniform spline through the cut and its mirror image, so both
// poles are met square to the axis. Returns the fine meridian once.
const fine=18;
function meridian(sort){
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
 // The ribs only ever shrink the turned profile, so the fit is exact.
 const lift=sort.ribs.reduce((a,[,d])=>a+d,0);
 let bound=0;
 for(let i=0;i<n;i++)if(z[i]<sort.neck)bound=max(bound,hypot(r[i],z[i]));
 const scale=1/bound,nr=[],nz=[],way=[0];
 for(let i=0;i<n;i++){r[i]*=scale;z[i]*=scale}
 let length=0,turn=0;
 const dir=[];
 for(let i=0;i<n;i++){
  const a=max(0,i-1),b=min(n-1,i+1);
  let dr=r[b]-r[a],dz=z[b]-z[a];
  if(i===0||i===n-1){dr=1;dz=0}
  const f=1/hypot(dr,dz);
  nr.push(dz*f);nz.push(-dr*f);dir.push(atan2(dz,dr));
 }
 nr[0]=0;nz[0]=-1;nr[n-1]=0;nz[n-1]=1;
 for(let i=1;i<n;i++)length+=hypot(r[i]-r[i-1],z[i]-z[i-1]);
 for(let i=1;i<n;i++){
  let d=abs(dir[i]-dir[i-1]);if(d>PI)d=tau-d;
  turn+=d;
 }
 for(let i=1;i<n;i++){
  let d=abs(dir[i]-dir[i-1]);if(d>PI)d=tau-d;
  way.push(way[i-1]+hypot(r[i]-r[i-1],z[i]-z[i-1])/length+.7*d/turn);
 }
 return sort.line={r,z,nr,nz,way,n,lift,scale};
}
// Depth of the ribs along a ray from the centre, as a part of its length.
// z is the height of the turned skin on that ray and open the squared sine
// of its angle from the axis: the ribs die out towards both poles.
function rib(sort,z,theta,open){
 let f=1-sort.line.lift,slope=0;
 const girdle=min(1,3*open);
 for(const [lobes,depth,where] of sort.ribs){
  const w=girdle*(where<0?min(1,max(0,.25-z*.9)):where>0?min(1,max(0,.25+z*.9)):1);
  f+=depth*(1-w)+depth*w*(.5+.5*cos(lobes*theta));
  slope-=depth*w*.5*lobes*sin(lobes*theta);
 }
 return [f,slope];
}

// Rings for one fineness, shared by every fruit of the sort. Positions
// and true surface normals in the fruit's own frame, the axis along +Z.
const moulds=new Map();
export function mould(index,around,bands){
 const key=index*4096+around*64+bands;
 let m=moulds.get(key);
 if(m)return m;
 const sort=sorts[index],{r,z,nr,nz,way,n}=meridian(sort);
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
  for(let j=0;j<around;j++){
   const t=tau*j/around,[f,slope]=rib(sort,z[row],t,r[row]*r[row]/(r[row]*r[row]+z[row]*z[row]));
   const c=cos(t),s=sin(t),o=(q*around+j)*3;
   point[o]=r[row]*f*c;point[o+1]=r[row]*f*s;point[o+2]=z[row]*f;
   const g=slope/f;
   let u=nr[row]*(c+g*s),v=nr[row]*(s-g*c),w=nz[row];
   const h=1/hypot(u,v,w);
   normal[o]=u*h;normal[o+1]=v*h;normal[o+2]=w*h;
  }
 });
 m={point,normal,inner,around,low:z[0],high:z[n-1],rows};
 moulds.set(key,m);
 return m;
}

// The fruit's own frame from the bearing and lean of its stalk and a turn
// about it: columns east, north and the axis.
export function frame(bearing,lean,roll){
 const ct=cos(lean),st=sin(lean),ca=cos(bearing),sa=sin(bearing),cr=cos(roll),sr=sin(roll);
 const u=[ct*ca,ct*sa,-st],v=[-sa,ca,0];
 return [u[0]*cr+v[0]*sr,u[1]*cr+v[1]*sr,u[2]*cr+v[2]*sr,
         -u[0]*sr+v[0]*cr,-u[1]*sr+v[1]*cr,-u[2]*sr+v[2]*cr,
         st*ca,st*sa,ct];
}

// The surveying tools ask the same solid where its skin lies along a ray
// from the centre. Every meridian is star-shaped about that point.
export function solid(index){
 const sort=sorts[index];
 if(sort.polar)return sort.polar;
 const {r,z,n}=meridian(sort),steps=720,table=new Float64Array(steps+1);
 const angle=[];
 for(let i=0;i<n;i++)angle.push(atan2(r[i],z[i]));
 angle[0]=PI;angle[n-1]=0;
 let monotone=true,j=n-1;
 for(let i=1;i<n;i++)if(angle[i]>angle[i-1]+1e-9)monotone=false;
 for(let k=0;k<=steps;k++){
  const phi=PI*k/steps;
  while(j>0&&angle[j-1]<phi)j--;
  const hi=min(n-1,max(1,j)),lo=hi-1;
  // The skin between two neighbours of the fine meridian, met by the ray.
  const dx=r[hi]-r[lo],dz=z[hi]-z[lo],s=sin(phi),c=cos(phi);
  const den=dx*c-dz*s;
  table[k]=abs(den)<1e-12?hypot(r[hi],z[hi]):(r[lo]*dz-z[lo]*dx)/-den;
 }
 let far=0,top=-9,foot=9;
 for(let i=0;i<n;i++){far=max(far,hypot(r[i],z[i]));top=max(top,z[i]);foot=min(foot,z[i])}
 // Distance of the skin along a unit direction given in the fruit frame.
 function reach(x,y,w){
  const phi=atan2(hypot(x,y),w),u=phi/PI*steps,k=min(steps-1,u|0),g=table[k]+(table[k+1]-table[k])*(u-k);
  return g*rib(sort,g*w,atan2(y,x),x*x+y*y)[0];
 }
 return sort.polar={reach,far,top,foot,monotone,table,low:z[0],high:z[n-1]};
}
