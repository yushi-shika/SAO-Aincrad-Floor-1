// The waterway leaves this casting along local -Y. The annular edge,
// damp bore and throat are one returning profile. No cap at the lip.
const {hypot,cos,sin,PI}=Math;
const brass=['brass','#ca9853'],bronze=['copper','#ab673f'],deep=['verdigris','#203633'];
const recess=['throat','#313738'],back=['throat','#10181d'],gilt=['brass','#ecc684'],patina=['verdigris','#307466'];
function shell(k,profile,n){
 const rings=profile.map(([y,z,r])=>Array.from({length:n},(_,i)=>{
  const t=2*PI*i/n;
  return [r*cos(t),y,z+r*sin(t)];
 }));
 for(let a=1;a<profile.length;a++){
  const [y,z,r,m]=profile[a],[y0,z0,r0]=profile[a-1];
  const coords=[...rings[a-1],...rings[a]],ix=[];
  const normals=rings[a].map(([x,,h])=>{
   const u=x/r,v=(h-z)/r,dx=r-r0+v*(z-z0),dy=y0-y,L=hypot(dx,dy);
   return [u*dy/L,dx/L,v*dy/L];
  });
  for(let j=0;j<n;j++){
   const next=(j+1)%n;
   ix.push(j,next,next+n,j,next+n,j+n);
  }
  k.indexed(coords,m,[...normals,...normals],ix);
 }
 k.face(rings.at(-1),back);
}
function curve(k,s,pts,size,base,steps){
 // A tapered whisker springs directly from the turned rim.
 let prev;
 for(let j=0;j<=steps;j++){
  const t=j/steps,u=1-t,a=u*u*u,b=3*u*u*t,c=3*u*t*t,d=t*t*t;
  const p=[0,1,2].map(i=>(i?1:s)*(a*pts[0][i]+b*pts[1][i]+c*pts[2][i]+d*pts[3][i]));
  if(prev)k.rod(prev,p,size*(1-.71*(j-1)/steps),base,7,size*(1-.71*t));
  prev=p;
 }
}
export function aqueductCarp(k){
 const stage=k.detail;
 if(!stage){
  shell(k,[[.08,0,.823],[-.85,0,.6,bronze],[-1.17,-.05,.613,brass],[-1.18,-.077,.474,gilt],[-.88,-.105,.426,recess],[-.421,-.111,.419,back]],12);
  return;
 }
 shell(k,[
  [.08,0,.823],[-.161,.019,.813,bronze],[-.351,.039,.774,bronze],[-.603,.032,.679,bronze],
  [-.78,.004,.57,bronze],[-.836,-.014,.553,patina],[-.889,-.024,.575,brass],
  [-.952,-.039,.598,bronze],[-1.011,-.047,.6,brass],[-1.023,-.048,.584,deep],
  [-1.057,-.05,.587,patina],[-1.076,-.052,.613,gilt],[-1.119,-.055,.63,brass],
  [-1.17,-.058,.61,brass],[-1.203,-.06,.571,gilt],[-1.214,-.06,.521,brass],
  [-1.20,-.06,.486,gilt],[-1.166,-.065,.461,bronze],[-1.102,-.084,.446,deep],
  [-.953,-.105,.416,recess],[-.879,-.111,.401,recess],[-.641,-.111,.401,recess],[-.421,-.111,.409,back]],stage===1?16:32);
 for(const s of [-1,1]){
  const M=(x,y,z)=>[s*x,y,z];
  k.ellipsoid(...M(.393,-.604,.473),.225,.245,.218,patina,stage===1?8:14,7);
  k.ellipsoid(...M(.444,-.753,.52),.14,.125,.145,gilt,10,6);
  if(stage>1){
   k.ellipsoid(...M(.486,-.826,.546),.087,.074,.093,recess,10,6);
   k.ellipsoid(...M(.487,-.887,.589),.017,.016,.02,gilt,6,4);
   curve(k,s,[[.205,-.638,.612],[.289,-.817,.803],[.578,-.741,.752],[.627,-.41,.261]],.06,brass,11);
  }
  // Swept fins, folded back from the mouth. The narrow ribs run
  // into a shared cheek plate instead of ending in space.
  const root=M(.616,-.354,-.09);
  let last;
  const count=stage>1?12:5;
  for(let j=0;j<=count;j++){
   const t=j/count;
   const point=M(.725+.452*sin(t*PI*.9),-.117-.191*t+.046*sin(PI*t),-.385+1.032*t);
   if(last){
    k.face([root,last,point],j%2?brass:bronze);
    k.rod(last,point,.018,gilt,5);
   }
   if(stage>1&&j%2===0)k.rod(root,point,.023,patina,6,.011);
   last=point;
  }
  curve(k,s,[[.514,-1.156,.072],[.844,-1.323,.313],[1.235,-1.09,.061],[.972,-1.078,-.227]],.055,bronze,stage>1?15:7);
  if(stage>1){
   curve(k,s,[[.972,-1.078,-.227],[.913,-1.052,-.281],[.776,-1.045,-.229],[.862,-1.095,-.151]],.016,brass,7);
   for(let j=0;j<3;j++){
    const y=-.103-j*.097;
    curve(k,s,[[.42,y,.65],[.789,y-.038,.548],[.923-.065*j,y-.069,-.12],[.431,y,-.693+.056*j]],.03,j===0?patina:brass,12);
   }
  }
 }
}

