// The fruit press feeds a tapered metal trough let into two oak rails.
// Cross-sections live in planes perpendicular to the flow. The free jet
// shares the entire lip profile, tangent and time coordinate with the film.
const {sin,cos,PI,hypot,log}=Math;
const x=.162,y=-1.649,z=.5846,length=.759,slope=.139,norm=hypot(1,slope);
const r=.019,run=.133,neck=.022,cap=.16,step=PI/10;
const lowSpeed=.515;
export function mustArc(level,path){
 path([x,y,z],[x,y-run,level],r,z-level-run*slope,{limit:.201,juice:true});
}
export function mustSection(u){
 const v=Math.min(1,Math.max(0,u/.365)),f=(1-v)*(1-v)*(1+2*v);
 const top=1-(1-cap)*f,across=1+(neck/r-1)*f;
 return [top,across,2/((1+top)*across)];
}
export const mustCrests=`
float pressCrest(float seconds){
 float a=28.7*seconds+.34*sin(9.21*seconds);
 return .62*sin(a)+.24*cos(1.621*a+.221)+.14*sin(.791*a-2.62);
}
`;
export function pressChannel(k,level){
 const d=k.detail,steps=d===2?24:d?12:6;
 const speed=run*norm/Math.sqrt(2*(z-level-slope*run)/9.807);
 const film=['runnel','#b0621a'],liner=['copper','#915536'],edge=['copper','#cb8957'];
 const wood=['oak','#826044'],light=['oak','#a78153'];
 function profile(i){
  const p=i/steps,h=(1-p)*length,m=Math.max(0,(p-.26)/.74),w=.101-.079*m*m*(3-2*m);
  const ratio=lowSpeed+(1-lowSpeed)*p;
  const deep=2*r*r/((1+cap)*w*ratio);
  const time=length*norm*log(ratio)/((1-lowSpeed)*speed);
  const at=(u,v)=>[x+u,y+h-slope*v/norm,z+slope*h+v/norm];
  const top=j=>at(w*cos(j*step),deep*cap*sin(j*step));
  const bed=(j,thick=0)=>at((w+thick)*cos(j*step),-(deep+thick)*sin(j*step));
  const lip=s=>[at(s*w,0),at(s*(w+.002),.012),at(s*(w+.006),.013),at(s*(w+.005),-.001)];
  const rail=s=>{
   const a=w+.004,b=a+.037-.012*p,H=.047-.025*p;
   return [at(s*a,-.043),at(s*a,H-.004),at(s*(a+.003),H),
     at(s*(b-.004),H),at(s*b,H-.004),at(s*b,-.043)];
  };
  return {time,at,top,bed,lip,rail,w};
 }
 const row=Array.from({length:steps+1},(_,i)=>profile(i));
 const uv=(a,j)=>[a.time,224+.1*cos(j*step)];
 for(let i=0;i<steps;i++){
  const a=row[i],b=row[i+1];
  for(let j=0;j<10;j++){
   k.face([a.top(j),a.top(j+1),b.top(j+1),b.top(j)],film,[uv(a,j),uv(a,j+1),uv(b,j+1),uv(b,j)]);
   // The lower half is in contact with the wetted metal. Reveal its
   // gauge underneath, turning back to the liquid around the open nose.
   const t=.0042;
   k.face([a.bed(j,t),b.bed(j,t),b.bed(j+1,t),a.bed(j+1,t)],liner);
   if(i===steps-1)k.face([b.bed(j),b.bed(j+1),b.bed(j+1,t),b.bed(j,t)],edge);
  }
  for(const s of [-1,1]){
   const rim=a.lip(s),next=b.lip(s);
   for(let j=0;j<3;j++)k.face([rim[j],rim[j+1],next[j+1],next[j]],j===1?edge:liner);
   if(i===steps-1)k.face(next,edge);
   const rail=a.rail(s),end=b.rail(s);
   for(let j=0;j<rail.length;j++){
    const n=(j+1)%rail.length;
    const mat=j===1||j===3?light:wood;
    // Keep a continuous grain along each curved cheek. A short face
    // must not be classified as an independent rectangular board.
    const u=i*length/steps,v=(i+1)*length/steps,f=j*.115+s*.16;
    const span=hypot(...rail[j].map((a,k)=>a-rail[n][k]));
    k.face([rail[j],rail[n],end[n]],mat,[[u,f],[u,f+span],[v,f+span]]);
    k.face([rail[j],end[n],end[j]],mat,[[u,f],[v,f+span],[v,f]]);
   }
   if(i===steps-1)k.face(end,wood);
  }
 }
 // Bell-mouthed copper collar set into the press stone, with a
 // dark throat behind the lip. The stone is solid above the port.
 const arch=(u,y,band=0)=>[x+(.101+band)*u,y,.705+.043*(1-u*u)+band];
 const n=d===2?18:d?10:6;
 for(let j=0;j<n;j++){
  const a=2*j/n-1,b=2*(j+1)/n-1;
  const at=(u,w)=>arch(u,-1.102,w);
  const low=u=>[x+.101*u,-1.056,.661];
  k.face([at(a,0),at(b,0),at(b,.011),at(a,.011)],edge);
  k.face([at(a,.011),at(b,.011),arch(b,-.900,.011),arch(a,-.900,.011)],liner);
  k.face([at(a,0),arch(a,-1.056),arch(b,-1.056),at(b,0)],['copper','#523324']);
  k.face([low(a),low(b),arch(b,-1.056),arch(a,-1.056)],['throat','#301709']);
 }
 for(const s of [-1,1]){
  k.box(x+s*.14,-1.007,.656,.027,.19,.062,liner);
  k.box(x+s*.122,-1.007,.713,.054,.19,.012,edge);
  if(d)k.rod([x+s*.139,-1.101,.681],[x+s*.139,-1.109,.681],.009,'brass',9,.006);
 }
 // Fitted ties go below the bottom of the trough. Round rivet caps
 // fasten the two cheeks without projecting through the liquid.
 if(d)for(const index of [steps/3,2*steps/3,steps-1]){
  const a=row[index],span=a.w+.043-.012*index/steps;
  k.beam(a.at(-span,-.041),a.at(span,-.041),.026,.009,'copper');
  for(const s of [-1,1]){
   const u=s*span;
   k.beam(a.at(u,-.044),a.at(u,.009),.025,.008,'copper');
   k.rod(a.at(u,.001),a.at(u+.007*s,.001),.007,'brass',d===2?9:6,.0047);
  }
 }
}

