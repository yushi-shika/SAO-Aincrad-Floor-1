// Return from inside the open shelters through one of the actual gaps
// between pillars. The lateral clearance through a gap is 36 cm per side.
// The next waypoint lies outside the trigger, preventing re-entry in find.
const porches=[
 [549.3284,-139.9475,-.952063,-.305903,'rimCloud'],
 [1770.5632,1869.495,-.166930,.985969],
 [-1776.3236,1306.2359,-.146730,.989177]
];
export function shelterRoute(p,z,find,route){
 for(const [x,y,u,v,opposite] of porches){
  const dx=p.x-x,dy=p.y-y;
  if(dx*dx+dy*dy>3.31**2)continue;
  const s=opposite&&z.id===opposite?-1:1;
  const a=(u*dx+v*dy)*s,b=(u*dy-v*dx)*s;
  const tail=find({x:x+u*s*3.95,y:y+v*s*3.95},z);
  if(!tail)return null;
  const pts=[[p.x,p.y]];
  // A visitor standing beside a column at the edge of the mosaic must
  // first travel across the threshold, before turning back into the hall.
  if(dx*dx+dy*dy>2.55**2){
   const t=Math.round(Math.atan2(b,a)*4/Math.PI)*Math.PI/4;
   const f=Math.cos(t),g=Math.sin(t),r=a*f+b*g;
   if(Math.abs(a*g-b*f)>.18)pts.push([x+(u*f-v*g)*s*r,y+(v*f+u*g)*s*r]);
  }
  if(Math.abs(b)>.186&&(a<2.26||Math.abs(b)>.72))pts.push([x,y]);
  return route(pts.concat(tail.pts),true);
 }
 return null;
}
