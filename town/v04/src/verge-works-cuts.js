// Meadow grass left to dry along the two edges of a cut swath. The
// stalks in the bound heads, the stubble and the standing edge share a
// palette. No crop poles or building in the skyline above the crest.
const {sin,cos,floor,PI}=Math,tau=PI*2;
const gold=['#806335','#96713e','#b49443','#c9a95a','#9d8957','#9e7839'].map(col=>['leaves',col]);
const leaf=['leaves','#868547'],faded=['leaves','#a09154'];
const cord=['rope','#88603b'],twine=['rope','#98412c'];
function roll(q){const t=sin(399.815*q+.59)*45137.193;return t-floor(t)}
// Individual straw is a two-sided strip, oriented around the bundle
// rather than the camera. Only the volume below it needs solid sides.
function blade(k,p,q,w,material,r,angle){
 const dx=w*cos(angle),dy=w*sin(angle),x=r*cos(angle),y=r*sin(angle);
 k.face([[p[0]-dx,p[1]-dy,p[2]],[p[0]+dx,p[1]+dy,p[2]],
  [q[0]+x,q[1]+y,q[2]],[q[0]-x,q[1]-y,q[2]]],material);
}
function sheaf(k,x,y,h,w,lean,seed){
 const a=k.frame(x,y,k.g(x,y),lean),near=k.detail===2;
 const count=near?13:k.detail===1?9:6;
 const colour=i=>gold[floor(6*roll(i*13+seed))];
 const p=(j,t,r,dx=0)=>{
  const angle=tau*j/count;
  return [cos(angle)*w*r+dx+.224*t,sin(angle)*w*r,h*t];
 };
 const top=i=>p(i,.957+.127*roll((i%count)*17+seed),.487,.056);
 const end=i=>p(i,.927+.144*roll(17*i+seed),.546,.088);
 const neck=i=>p(i,.713,.352);
 const shoe=i=>p(i,-.114,.829+.184*roll((i%count)*19+seed));
 const bend=i=>p(i,.278,.813+.152*roll((i%count)*181+seed));
 // The low spread and the tilt of the upper bundle both stay inside
 // this envelope at walking height, irrespective of the display mesh.
 a.circle(.085,0,w*.926+.042);
 for(let j=0;j<count;j++){
  const bands=k.detail===0?[[shoe,neck],[neck,top]]:[[shoe,bend],[bend,neck],[neck,top]];
  for(const [low,high] of bands){
   a.face([low(j),low(j+1),high(j+1),high(j)],colour(j+low(j)[2]));
  }
  a.face([top(j),top(j+1),[.285,0,1.07*h]],colour(j+17));
  if(near){
   for(let v=0;v<4;v++){
    const shift=j+v*.24,root=p(shift,-.067,.978+.117*roll(3*shift+seed)),
     waist=p(shift,.344,.816+.171*roll(11*shift+seed)),tip=p(shift,.723,.413);
    const tangent=tau*shift/count+PI*.5;
    blade(a,root,waist,.012,colour(23+shift),.016,tangent);
    blade(a,waist,tip,.016,colour(31+shift),.011,tangent);
    blade(a,tip,end(shift),.009,colour(49+shift),.014,tangent);
    if(v%2===0){
     const point=end(shift),d=shift*2.837;
     const stalk=[point[0]+.052*cos(d),point[1]+.058*sin(d),point[2]+.03+.138*roll(shift+seed)];
     blade(a,point,stalk,.006,gold[2],.009,tangent);
     blade(a,stalk,[stalk[0]+.061*cos(d),stalk[1]+.054*sin(d),stalk[2]+.043],.017,gold[3],.002,d+PI*.5);
    }
   }
  }
  if(k.detail===0)continue;
  for(const t of near?[.679,.713,.743]:[.713]){
   const r=t===.713?.425:.471;
   a.rod(p(j,t,r),p(j+1,t,r),near?.018:.027,t===.713?twine:cord,near?4:3);
  }
 }
 if(near){
  const x=.158,y=-.461*w,z=h*.713;
  a.ellipsoid(x,y,z,.054,.031,.033,cord,7,3);
  for(const sign of [-1,1]){
   const knot=[x+sign*.061,y-.021,z-.067];
   a.rod([x,y,z],knot,.012,twine,4);
   a.rod(knot,[x+sign*.098,y-.045,z-.134],.011,twine,4,.004);
  }
 }
}
const piles=[
 [3.647,-4.337,1.348,.518,-.6],[4.293,-3.739,1.528,.491,-1.1],[5.22,-3.306,1.237,.458,1.65],
 [6.877,-2.543,1.424,.541,2.76],[7.591,-2.188,1.279,.49,2.241],
 [-4.252,5.865,1.144,.447,.61],[-4.903,6.344,1.27,.471,-.73],[-5.712,6.93,.974,.375,-1.016],
 [-8.729,8.13,.789,.332,1.93]
];
function swath(k,sign){
 const near=k.detail===2,count=near?182:65;
 for(let i=0;i<count;i++){
  const q=sign*75+114.734*i,dx=2.439+roll(q)*9.941,x=sign*dx;
  const line=sign<0?4.169+.453*dx+.184*sin(dx*.633):-6.167+.47*dx+.241*sin(dx*.764);
  const y=line+1.487*(roll(q+23)-.5),z=k.g(x,y)-.022;
  const width=.119+roll(q+1)*.186;
  const surface=roll(q+74);
  const m=near?3:2;
  for(let j=0;j<m;j++){
   const a=sign*(.4+.249*roll(q+j*27))*width,b=(roll(q+j*48)-.5)*.177;
   const u=x+.174*roll(q+j+98);
   const tone=gold[floor(6*roll(q+31*j))];
   const bent=[u+width,y+a+b,z+.034+.081*roll(q+j+27)];
   k.face([[u-width,y-a,z-.009],[u-width+.039,y-a-.014,z+.018],
     bent,[bent[0]-.033,bent[1]+.007,bent[2]-.019]],tone);
   // Short flat-topped stubble. Its angle changes gradually along the
   // cut to distinguish it from the surrounding uncut field grasses.
   const st=.084+.113*roll(q+j*31.4),lean=.026+roll(q+318*j)*.055;
   k.face([[u-.01,y+b,z],[u+.011,y+b,z],[u+lean+.009,y+b+.032,z+st],
     [u+lean-.009,y+b+.033,z+st]],j%3===1?leaf:tone);
  }
  if(surface<.292&&near){
   const u=x+.29,v=y-.21*sign,b=k.g(u,v)+.012;
   blade(k,[u-.07,v-.018,b],[u+.136,v+.013,b+.061],.007,faded,.005,1.51);
   blade(k,[u+.136,v+.013,b+.061],[u+.182,v+.072,b+.05],.021,gold[3],.003,1.96);
  }
  if(i%3)continue;
  // A fringe of the same seed heads remains where the scythe stopped.
  const v=line+sign*(.932+.346*roll(5*q)),bottom=k.g(x,v)-.019;
  for(let j=0;j<(near?10:5);j++){
   const r=q+j*11.548;
   const a=x+.283*(roll(r+19)-.5),b=v+.267*(roll(r+285)-.5),h=.248+.278*roll(r);
   const tip=[a+.107+.072*sin(r),b+.072*cos(r),bottom+h];
   k.face([[a-.016,b+.01,bottom],[a+.014,b-.009,bottom],tip],j%2?faded:leaf);
   if(near&&j%3===0)blade(k,tip,[tip[0]+.071,tip[1],tip[2]+.043],.018,gold[3],.002,1.43);
  }
 }
}
export function gathered(k){
 for(const row of piles)sheaf(k,...row,721.431+row[0]);
}
export function cuts(k){
 gathered(k);
 if(k.detail>0){swath(k,1);swath(k,-1)}
}
