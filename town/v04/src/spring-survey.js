// Survey shared by the stone setter, foot contact and vegetation.
// The well uses the pavilion's octagon. The bench has a level footstone
// across the slope, flanked by two stones following the ground.
const {abs,max,min,cos,sin}=Math;
export const springPlinth={x:9.669,y:1.744,a:.353};
export const wellBench={x:8.958,y:-4.07,a:2.958,w:2.263};
const courtRadius=3.831;
export const sill={x:-.353,y:-.621,w:.895,d:.657};
const a=-.20323,c=cos(a),s=sin(a);
function frame(p){return {x:43+c*p.x+s*p.y,y:1616-s*p.x+c*p.y,c:cos(a+p.a),s:sin(a+p.a)}}
const well=frame(springPlinth),seat=frame(wellBench);
const u0=sill.x-.5*sill.w,v0=sill.y-.5*sill.d;
// The landing and both inclined returns share their contact planes.
export function benchPlanes(ground){
 const edge=u=>max(ground(u,v0),ground(u,v0+sill.d))+.017;
 const w=wellBench.w*.5,level=ground(u0,v0)+.007;
 const lo=u0-.017,hi=u0+sill.w+.017;
 return [[-w,lo,edge(-w),level],[u0,u0+sill.w,level,level],[hi,w,level,edge(w)]];
}
export const wellRadius=courtRadius;
function octagon(x,y){
 const u=abs(x*well.c-y*well.s),v=abs(x*well.s+y*well.c);
 return max(u,v,.7071067812*(u+v))-courtRadius;
}
export function springPaving(x,y){
 const u=abs((x-seat.x)*seat.c-(y-seat.y)*seat.s)-1.131;
 const v=abs((x-seat.x)*seat.s+(y-seat.y)*seat.c-sill.y)-.381;
 return min(octagon(x-well.x,y-well.y),max(u,v));
}
export function springFloor(height){
 let planes;
 return function springGround(x,y,z){
  const d=octagon(x-well.x,y-well.y);
  if(d<.16)return z+.019*min(1,(.16-d)/.26);
  const u=(x-seat.x)*seat.c-(y-seat.y)*seat.s;
  const v=(x-seat.x)*seat.s+(y-seat.y)*seat.c-sill.y;
  const edge=max(abs(u)-wellBench.w*.5,abs(v)-sill.d*.5);
  // Stop the edge blend before it reaches the two front legs of
  // the bench. Their shoe plates are keyed into the original soil.
  if(edge>=.071)return z;
  planes??=benchPlanes((p,q)=>height(seat.x+seat.c*p+seat.s*q,seat.y-seat.s*p+seat.c*q));
  const [l,r,a,b]=planes[u<planes[0][1]?0:u>planes[2][0]?2:1];
  const h=a+(b-a)*max(0,min(1,(u-l)/(r-l)));
  const f=min(1,(.071-edge)/.094);
  return z+max(0,h-z)*f*f*(3-2*f);
 };
}

