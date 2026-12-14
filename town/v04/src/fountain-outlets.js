// Brass sleeves, measured in the same local frame as the basin. A single
// specification drives the turned profile, free jet and working depth.
// rise/run is the actual elevation of the sleeve, not a visual tilt.
const {sin,cos,PI,hypot}=Math;
const rings={
 monastery:[{n:6,offset:-1.5,rho:.589,z:1.560,reach:.803,level:.681,
  radius:.021,slope:0,limit:.096,depth:.048,length:.177,collar:.050}],
 arcade:[{n:6,offset:0,rho:1.207,z:2.421,reach:1.617,level:.638,
  radius:.040,slope:0,limit:.174,depth:.069,length:.186,collar:.092}],
 heron:[{n:6,offset:.5,rho:1.159,z:1.893,reach:1.576,level:.69116,
  radius:.046,slope:-.032,limit:.267,depth:.094,length:.215,collar:.094}],
 rose:[{n:8,offset:0,rho:1.133,z:2.056+.205*50/159,reach:1.625,level:.718,
  slope:50/159,limit:.306,depth:.058,length:.194,collar:.063},
  {n:4,offset:0,rho:.601,z:3.10,reach:.89,level:2.10,
   radius:.034,slope:.16,limit:.103,depth:.043,length:.157,collar:.053}]
};
// The middle bowl has no additional supply. Its eight outlets divide
// the flow of the four upper sleeves. Bernoulli's common sqrt(g/2) factor
// cancels in the ratio of the launch speeds of the two ballistic arcs.
function speed({reach,rho,slope,z,level}){
 const length=reach-rho;
 return length*hypot(1,slope)/Math.sqrt(z-level+length*slope);
}
const [lower,upper]=rings.rose;
lower.radius=upper.radius*Math.sqrt((upper.n*speed(upper))/(lower.n*speed(lower)));
export function receivingLevel(form,index=0){return rings[form][index].level}
export function fountainCourses(form,path){
 for(const spec of rings[form]){
  const {n,offset,rho,z,reach,level,radius,slope,limit,depth}=spec;
  for(let i=0;i<n;i++){
   const a=2*PI*(i+offset)/n,x=-sin(a),y=-cos(a);
   path([x*rho,y*rho,z],[x*reach,y*reach,level],radius,
    z-level+(reach-rho)*slope,{limit,bore:depth/hypot(1,slope),sleeve:true});
  }
 }
}

const copper=['copper','#a7623b'],bronze=['brass','#b99357'],gold=['brass','#e2be77'];
const dark=['verdigris','#376857'],edge=['throat','#553c22'],wet=['throat','#29332c'],black=['throat','#0d1314'];

// Local axis -Y, with the upward tilt specified by the actual pressure.
// The exit plane is at distance zero. The dark return has no polygon
// across the opening; a small seat on the far side terminates the bore.
function socket(k,spec,form){
 const {slope,radius:r,collar:R,depth:D,length:L,rho,z}=spec;
 const run=1/hypot(1,slope),rise=slope*run;
 const near=k.detail===2,mid=k.detail===1;
 const n=near?20:mid?12:8;
 const b=(r+.0021)/cos(PI/n),lume=R-b;
 const band=form==='arcade'||form==='monastery'?dark:copper;
 const rim=form==='rose'?gold:bronze;
 const seat=D+.002;
 const profile=near?[
  [-L,R*.85],[-D*.94,R*.89,bronze],[-D*.85,R*.96,gold],[-D*.74,R*.96,rim],
  [-D*.66,b+lume*.54,copper],[-D*.36,b+lume*.54,band],[-D*.32,b+lume*.84,copper],
  [-D*.25,R,rim],[-.12*D,R,gold],[-.032*D,R-lume*.094,bronze],
  [0,b+lume*.664,gold],[0,b+lume*.372,rim],[-D*.055,b+lume*.12,edge],
  [-D*.153,b,edge],[-D*.55,b,wet],[-seat,b+.001,black]
 ]:[
  [-L,R*.84],[-D*.32,R*.88,bronze],[-D*.12,R,rim],[0,b+lume*.66,gold],
  [0,b+lume*.19,rim],[-.18*D,b,edge],[-seat,b,black]
 ];
 const unit=Array.from({length:n},(_,i)=>[cos(2*PI*i/n),sin(2*PI*i/n)]);
 const indices=unit.flatMap((_,i)=>{const j=(i+1)%n;return [i,j,n+j,i,n+j,n+i]});
 let lastRing=null;
 for(let j=0;j<profile.length;j++){
  const [t,rad,pigment]=profile[j];
  const ring=unit.map(([x,y])=>[x*rad,-rho-run*t+rise*y*rad,z+rise*t+run*y*rad]);
  if(lastRing){
   const [t0,rad0]=profile[j-1],dt=t-t0,dr=rad-rad0;
   const norm=hypot(dt,dr);
   const N=unit.map(([x,y])=>[x*dt/norm,(dt*rise*y+dr*run)/norm,(dt*run*y-dr*rise)/norm]);
   k.indexed([...lastRing,...ring],pigment,[...N,...N],indices);
  }
  lastRing=ring;
 }
 k.face(lastRing,black);
}
export function fountainSpouts(k,form){
 if(!k.mark)return;
 for(const ring of rings[form]){
  for(let i=0;i<ring.n;i++)socket(k.frame(0,0,0,2*PI*(i+ring.offset)/ring.n),ring,form);
 }
}
