import {tau,around,cream,stone,grey,bronze,gilt,glass,lamp,slate,copper} from './spire-masonry.js';

// North star inlaid into the copper sill. The four longer rays follow the
// compass of the metal wheel set into the old doors, 130 m below.
export function star(b,a,x,r,z,size,lod=2){
 const {detail,arch,fan,line}=b;
 detail(lod);
 fan(a,x,r,z,size,size,slate,16);
 arch(a,x,r+.11,z,size*.88,size*.88,size*.15,.0,gilt,16,0,tau);
 around(8,(u,i)=>{
  const reach=size*(i%2?.54:.86);
  line(a,r+.23,x,z,x+reach*Math.sin(u),z+reach*Math.cos(u),size*.106,i%2?bronze:gilt);
 });
 fan(a,x,r+.32,z,size*.27,size*.27,lamp,8);
}

// Each opening has a stone reveal, two lights and an oculus. The independent
// glass is set behind the projecting moulding. Radius refers to the glass.
export function light(b,a,x,r,z,w,h,index,dense=false){
 const {detail,arch,fan,box,plaque,line}=b;
 const u=.5*w,rise=Math.min(.79*w,h*.43),head=z+h-rise,high=head-z;
 const front=r+u*.23,brow=r+u*.34;
 detail(0);
 plaque(a,x,r,z+.5*high,w,high,glass);
 fan(a,x,r,head,u,rise,glass,8,false);
 detail(1);
 arch(a,x,front,head,u,rise,u*.163,u*.32,stone,8);
 for(const side of [-1,1])box(a,x+side*u*1.085,front-u*.159,z+.5*high,u*.177,u*.32,high,grey,false);
 box(a,x,front-.6,z-.077*u,w*1.27,u*.58,u*.16,cream);
 const level=z+.91*high,inner=rise*.46;
 for(const side of [-1,1]){
  const j=x+side*u*.52;
  // A lit bay keeps its diamond glass in every draw range. An adjacent
  // dark light makes the double lancet legible even from the south gate.
  if((index*11+(side<0?1:0))%3===0){
   detail(0);
   b.chapel(a,j,r+.12,z,.408*u,level-z,inner*.91,(17+131*index+47*side+Math.floor(z))&255);
  }
  detail(2);
  arch(a,j,front+.1,level,.44*u,inner,.067*u,0,bronze,8);
  plaque(a,x+side*u*.951,front+.12,(z+head)*.5,.075*u,high,bronze);
  box(a,x+side*1.077*u,front-.08,head,.254*u,.213*u,.24*u,cream);
 }
 box(a,x,r+.13*u,(z+level)*.5,.102*u,.23*u,level-z,stone,false);
 plaque(a,x,front+.12,level,w,.081*u,gilt);
 plaque(a,x,front+.12,z+.34*high,w,u*.082,bronze);
 arch(a,x,front+.2,head,u*.929,rise*.937,u*.063,0,bronze,10);
 const cz=head+rise*.618,sz=rise*.279;
 star(b,a,x,front+.33,cz,sz);
 if(!dense)return;
 detail(3);
 // Hooked leads, finial stones and small pieces of amber at the springings.
 for(const side of [-1,1]){
  // Separate cusps and their bosses inside the upper light.
  const l=x+side*u*.52;
  arch(a,l,front+.21,level,.369*u,.92*inner,.046*u,0,gilt,7);
  arch(a,l,front+.25,level+inner*.572,.173*u,.173*u,.042*u,0,gilt,8,0,tau);
  fan(a,l,front+.28,level+inner*.572,.118*u,.118*u,copper,8);
  plaque(a,x+side*u*.921,front+.18,z+.51*high,.051*u,.933*high,gilt);
  const j=x+side*u*.506,m=z+.62*high;
  for(const v of [-1,1])for(const t of [-1,1])
   line(a,front+.2,j,m+v*.216*high,j+t*.121*u,m,.028*u,gilt);
  fan(a,j,front+.3,m,.09*u,.14*u,lamp,6);
  for(const v of [-1,1])fan(a,j,front+.3,m+v*.233*high,.068*u,.068*u,gilt,6);
  for(let k=0;k<3;k++){
   const p=tau*(k+1)*.042;
   arch(a,x,front+.18,head,u,rise,.174*u,0,k===1?cream:grey,2,
    side>0?p-.052:Math.PI-p-.052,side>0?p+.052:Math.PI-p+.052);
  }
 }
 box(a,x,brow-.054*u,head+rise+.05*u,.348*u,.34*u,.263*u,cream);
 plaque(a,x,brow+.142*u,head+rise+.04*u,.066*u,u*.27,copper);
}

// A pierced wheel carried by the imposts of each of the principal arches.
// Only its central lens and the scalloped perimeter are filled.
export function wheel(b,a,r,z,s,k=8){
 const {detail,arch,line,box,fan}=b;
 detail(1);
 arch(a,0,r,z,s*.92,s*.92,.122*s,.27*s,stone,24,0,tau);
 arch(a,0,r+.16,z,s*.85,s*.85,.09*s,0,bronze,24,0,tau);
 around(k,u=>line(a,r-.09,0,z,.941*s*Math.sin(u),z+.941*s*Math.cos(u),s*.09,grey));
 fan(a,0,r+.18,z,s*.353,s*.353,glass,16);
 detail(2);
 around(k,u=>{
  const x=Math.sin(u)*s*.612,y=z+Math.cos(u)*s*.612;
  arch(a,x,r+.27,y,.204*s,.211*s,.036*s,0,gilt,10,0,tau);
  const m=u+Math.PI/k;
  line(a,r+.24,0,z,.887*s*Math.sin(m),z+.887*s*Math.cos(m),s*.043,copper);
 });
 star(b,a,0,r+.4,z,.364*s);
 detail(3);
 around(2*k,u=>{
  const x=.98*s*Math.sin(u),y=z+.98*s*Math.cos(u);
  box(a,x,r+.15,y,.126*s,.13*s,.126*s,cream);
  fan(a,x,r+.15+.068*s,y,.044*s,.044*s,bronze,6);
 });
}

