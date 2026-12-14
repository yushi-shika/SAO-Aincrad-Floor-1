// Only the scarecrow below the mill wears a patch of its linen. The arm
// has eight flat sides. Interpolate along each edge to lay the cloth and
// the little rows of hand stitching on the actual surface of the sleeve.
const {sin,cos,floor,max,min,PI}=Math;
export function sailPatch({V,offset,beam,put,points,indices,rnd}){
 const start=offset(.144,0,1.614),end=offset(.701,.031,1.563);
 const axis=end.clone().sub(start).normalize();
 const right=V(0,0,1).cross(axis).normalize(),up=axis.clone().cross(right);
 const direction=i=>{
  const a=.347+i*PI/4;
  return right.clone().multiplyScalar(cos(a)).addScaledVector(up,sin(a));
 };
 // The cropped stripes use the mill's linen #ffeac3, red #b03832 and
 // wheat #d5a34b in linear light. Dull the exposed corners and the hem.
 const flax=[1.,.8228,.5457,1],red=[.434,.0395,.0319,1],wheat=[.6654,.3663,.0704,1];
 const seam=[.326,.174,.072,1],thread=[.771,.577,.338,1],binding=[.115,.053,.026,1];
 function at(u,v,over=0){
  const k=floor(v),ray=direction(k).lerp(direction(k+1),v-k),n=ray.clone().normalize();
  const f=.364+.399*u+.025*v+.007*cos(v*6.48+2.*u);
  const d=Math.min(u,1.-u,.46+.5*v,.49-.48*v);
  const rim=max(.0,1.-d*14.);
  const tuck=.0021*sin(14*u+v+.42)+.00121*sin(8.6*v+.9);
  const rise=.0054+tuck+.013*max(0,(u-.67)*3.)*max(0,.02-v)**3;
  const p=start.clone().lerp(end,f).addScaledVector(ray,.184-.071*f).addScaledVector(n,rise+over);
  return {p,n,tone:(.948-.176*rim)*(1.0+32*tuck)};
 }
 const bands=[0,.094,.286,.422,.567,.673,.849,1];
 const palette=[flax,flax,red,red,wheat,flax,flax];
 const rows=[-1.05,-1,-.782,-.5,-.25,0,.236,.483,.734,.923];
 function corner(u,v,cloth){
  const {p,n,tone}=at(u,v);
  put(p,n,cloth,tone);
 }
 for(let i=1;i<bands.length;i++)for(let j=1;j<rows.length;j++){
  const u=bands[i-1],v=rows[j-1],x=bands[i],y=rows[j];
  const base=points.length/3,d=palette[i-1];
  corner(u,v,d);corner(u,y,d);corner(x,y,d);corner(x,v,d);
  indices.push(base,base+1,base+2,base,base+2,base+3);
 }
 // Bring the ends into the cloth. The knots wrap over, then return
 // below the patch, at slightly uneven intervals.
 function sew(a,b,c,d,tone,r=.00255){
  const p=at(a,b,-.0024).p,q=at((a+c)*.5,(b+d)*.5,.0036).p,z=at(c,d,-.0024).p;
  beam(p,q,r,r*1.03,tone,4);
  beam(q,z,r*1.03,r,tone,4);
 }
 for(const edge of [1,-1]){
  const v=edge>0?.923:-1.05,u=edge>0?1:0;
  for(let i=0;i<10;i++){
   const x=.068+.0938*i+.012*(rnd()-.5);
   sew(x-.021,v-.052*edge,x+.021,v-.099*edge,x>.286&&x<.57?thread:binding);
  }
  for(let i=0;i<11;i++){
   const y=-.884+.167*i+.031*(rnd()-.5);
   sew(u-.032*edge,y-.044,u-.066*edge,y+.036,seam);
  }
 }
 const knot=at(.926,-.921,.004).p;
 for(const side of [-1,1]){
  const q=knot.clone().addScaledVector(axis,side*.018).addScaledVector(right,.008);
  q.z-=.018;
  beam(knot,q,.0035,.0022,binding,5);
  beam(q,at(.926+side*.04,-1.037).p,.0019,.0029,thread,4);
 }
 for(let j=0;j<8;j++){
  const f=.025+.034*j;
  const p=at(f,-1.041).p;
  const z=p.clone().addScaledVector(axis,rnd()*.019-.008);
  z.z-=.006+.02*rnd();
  beam(p,z,.00175,.0007,j<7?thread:red,3);
 }
 // The guardian has been mended more than once. The same waxed flax
 // secures the shirt cuffs and the three partly threshed ears on the hat.
 const awn=[.788,.487,.112,2],straw=[.513,.303,.077,2];
 const blue=[.122,.152,.217,1];
 for(let i=0;i<3;i++){
  const foot=offset(-.243-.076*i,-.139,2.365-.041*i);
  const point=offset(-.254-.103*i,-.147,2.439-.055*i);
  for(let j=0;j<9;j++){
   const side=j%2===0?1:-1,d=.027-.00147*j;
   const p=foot.clone().lerp(point,j/10.);
   const far=p.clone().addScaledVector(right,-.006-.006*rnd()).addScaledVector(axis,side*d*.693-.007*i);
   far.z+=.021+.013*rnd();
   beam(p,far,.0087-j*.00038,.0048,j%4<2?awn:straw,4,.004);
   const tip=far.clone().addScaledVector(axis,.017*side-.011*i);
   tip.z+=.021+.018*rnd();
   beam(far,tip,.00161,.00043,awn,3);
  }
 }
 for(const side of [-1,1]){
  // Stagger the straw and curve a few thin fibres over the sleeve.
  for(let i=0;i<21;i++){
   const q=.186+2.4*i,len=.129+.183*rnd();
   const dy=cos(q),dz=sin(q);
   const a=offset(.657*side,.024+.084*dy,1.567+.084*dz);
   const b=offset((.67+len*.61)*side,.021+.106*dy,1.55+.115*dz);
   const c=offset((.674+len)*side,.021+dy*(.154+.036*rnd()),1.541+dz*(.14+.058*rnd()));
   beam(a,b,.0046,.0037,i%2?awn:straw,3);
   beam(b,c,.0037,.00086,i%2?awn:straw,3);
  }
  for(let i=0;i<7;i++){
   const a=i*2*PI/7+.367;
   const band=(x,t)=>offset(x*side,.025+.14*cos(t),1.57+.14*sin(t));
   beam(band(.626,a),band(.645,a+.32),.00221,.00298,binding,4);
  }
  // A pair of tiny crossing stitches catches the light in each button.
  const bx=.016+.064*side;
  for(const m of [-1,1]){
   beam(offset(bx-.006,-.178,1.902+m*.006),offset(bx+.006,-.178,1.902-m*.006),.00137,.00131,blue,3);
  }
 }
 for(const [x,y,z,r] of [[.163,-.251,1.449,.038],[.017,-.312,1.369,.068]]){
  for(let i=0;i<12;i++){
   const u=.7*r*(i/6-1),d=.029+.046*rnd();
   const p=offset(x+u,y-.003,z+.013);
   const q=offset(x+u+.076*d,y-.011,z-d*.69);
   const end=offset(x+u+.206*d,y-.01,z-d);
   beam(p,q,.0055,.00416,i%5?red:wheat,3);
   beam(q,end,.00416,.00221,i%5?red:wheat,3);
  }
 }
}

// A short track into the barley below the mill. Thin only the crop inside
// the fence. The line fades into straw well before the wooden support.
export function turningStrip(x,y,c,s){
 const u=x*c+y*s,v=y*c-x*s+17.16;
 if(u>0.||u< -23.65||Math.abs(v)>=.4)return 1.;
 return .175+.249*v*v/.16+.067*sin(8*x+.54*y)+.073*cos(7.7*y);
}
