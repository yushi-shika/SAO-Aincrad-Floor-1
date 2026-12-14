// Outlines for the distance. The village kept four faces of each old prop
// out to 1620 m, forty to 904 m and a hundred or so to 514 m. These stand
// inside the real timber, so nothing shows while both are drawn.
import {sides} from './wain-fittings.js';
import {stack,pile} from './wain-cargo.js';
const {PI,cos,sin}=Math;

export function farWheel(k,b,finish,s,t,R,z,phase=0,spokes=12){
 const x=s*1.263,y=t*1.086,n=b===-1?12:b===-2?8:0;
 if(b===-3){
  k.face([[x,y-R*.7,z-R*.7],[x,y+R*.7,z-R*.7],[x,y+R*.7,z+R*.7],[x,y-R*.7,z+R*.7]],finish.rail);
  return;
 }
 if(!n)return;
 const P=(a,r,d=0)=>[x+s*d,y+r*sin(a),z-r*cos(a)],tau=2*PI;
 for(let i=0;i<n;i++){
  const a=tau*i/n,c=tau*(i+1)/n;
  k.face([P(a,R-.012),P(c,R-.012),P(c,R-.1),P(a,R-.1)],finish.wood);
  if(b===-1)k.face([P(a,R-.012,-.04),P(c,R-.012,-.04),P(c,R-.012,.04),P(a,R-.012,.04)],['iron','#545050']);
 }
 if(b===-1){
  // Three bars lie inside six of the real spokes.
  for(let i=0;i<3;i++){
   const a=phase+i*2*tau/spokes,w=.026;
   k.face([P(a-w/(R-.1),R-.1),P(a+w/(R-.1),R-.1),P(a+PI-w/(R-.1),R-.1),P(a+PI+w/(R-.1),R-.1)],finish.wood);
  }
  k.rod([x-s*.14,y,z],[x+s*.12,y,z],.1,finish.rail,6);
 }
}
export function farGear(k,b,finish,floor){
 if(b===-1){
  for(const t of sides){
   const r=t<0?.814:.765;
   k.box(0,t*1.086,r+floor-.07,2.3,.17,.14,finish.rail);
  }
 }
 if(b===-2)for(const s of sides)k.beam([s*.813,1.45,.89],[s*.912,3.22,.15],.08,.09,finish.wood);
}
export function farBed(k,b,F,open){
 const top=open?1.27:1.62,inset=b===-1?.01:b===-2?.03:.05;
 if(b<-3)return;
 k.box(0,0,.9+inset,2.03-2*inset,3.5-2*inset,top-.9-2*inset,b===-1?F.wood:F.rail);
 if(b===-1){
  for(const s of sides)k.box(s*.976,0,.9,.1,3.5,.12,F.paint);
  if(open)for(const s of sides)for(const v of [-1.686,0,1.686])k.box(1.035*s,v,.91,.06,.09,.93,F.rail);
 }
}
// The last four faces: a cross that keeps the mass and the colour.
export function outline(part){
 const {k,b,F,open,job}=part;
 if(b!==-4)return;
 const top=open?(job==='boards'?stack.top:2.2):2.9,m=open?(job==='boards'?['wood','#cfa26c']:['wood','#6e4c37']):F.canvas;
 k.face([[0,-1.7,.55],[0,1.7,.55],[0,1.7,top],[0,-1.7,top]],m);
 k.face([[-.95,0,.55],[.95,0,.55],[.95,0,top],[-.95,0,top]],m);
}
