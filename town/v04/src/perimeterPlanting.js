import {rnd} from './perimeterSurvey.js';

const {sin,cos,PI}=Math,turn=2*PI;
const petal=[[20,21,24,23],[24,22,24,20],[24,22,24,22],[21,22,23,24]];

// Clumps only grow on the inland side. The planting is set back from the
// standing room at each lookout, and from the stone mosaic under its roof.
export function plant(g,world,{a,b,u,v,L,k}){
 const seed=k*1391+1259,close=a.house||b.house;
 const style=a.style,hand=close?(a.house?1:-1):1;
 const point=(x,y,z)=>[a.x+u*x-v*y,a.y+v*x+u*y,z];
 const ground=(x,y)=>{
  const p=point(x,y,0);
  return world.height(p[0],p[1]);
 };
 function tuft(seed,x,y,size,leaves,blossom){
  if(close){
   const d=a.house?x:L-x;
   if(d<(close.open?3.49:close.radius+1.46))return;
  }
  const z=ground(x,y)-.017;
  const base=point(x,y,z),h=size*(.62+.51*rnd(seed));
  if(world.road?.(base[0],base[1])<1.5+size)return;
  for(let j=0;j<leaves;j++){
   const t=seed+117*j,angle=rnd(t)*turn;
   const span=size*(.22+.581*rnd(33*t));
   const dx=cos(angle)*span,dy=sin(angle)*span;
   const side=.07+.129*rnd(t*3),rise=h*(.311+.565*rnd(t*71));
   const tip=point(x+dx,y+dy,z+rise*(.9+.43*rnd(71*t)));
   const f=sign=>point(x+dx*.43+sign*dy*side,y+dy*.43-sign*dx*side,z+rise);
   const c=15+Math.floor(5*rnd(t*107));
   g.face(c,base,f(1),tip,f(-1),[.497,.985]);
  }
  if(!blossom)return;
  const heads=2+(seed%3);
  for(let j=0;j<heads;j++){
   const p=seed*417+117*j,angle=rnd(p)*turn;
   const dx=.409*size*cos(angle),dy=.409*size*sin(angle),top=z+h*(.86+.46*rnd(3*p));
   const head=point(x+dx,y+dy,top);
   g.face(17,point(x-.009,y,z),point(x+.009,y,z),head,null,.718);
   const width=.026+.087*size;
   const knot=(n,d)=>point(x+dx+width*d*cos(n),y+dy+.914*width*d*sin(n),top+width*(.41*d+.56*sin(n)));
   const id=petal[style][Math.floor(rnd(p*19)*4)];
   for(let i=0;i<5;i++){
    const q=i*turn/5;
    g.face(id,head,knot(q-.492,.583),knot(q,1.),knot(q+.492,.583),.955+.25*sin(q));
   }
   g.face(24,knot(.06,.28),knot(2.12,.28),knot(4.31,.28),null,1.13);
  }
 }
 // Different lengths of a windblown strip along the deep shadow of the
 // masonry. At garden shelters it opens into denser pockets on both sides.
 const reach=close?2.94:1.15+3.74*rnd(seed+4);
 const x0=close?(a.house?4.12:.28):.204+rnd(seed+17)*(L-reach-.41);
 const height=style===2?.241:style===3?.427:.344;
 const count=L<4?5:close?28:10+Math.floor(rnd(171*k)*8);
 for(let i=0;i<count;i++){
  const q=seed+i*397;
  const x=x0+reach*rnd(q),y=1.346+.836*rnd(q*717)**2;
  if(x<.166||x>L-.102)continue;
  tuft(q,x,y,height*(.331+.79*rnd(q*221)),6+q%5,rnd(q*149)>(close?.36:.79));
 }
 for(let i=0;i<(close?23:11);i++){
  const q=seed+33122*i+631;
  const x=.27+(L-.456)*rnd(q),y=2.385+5.826*rnd(q*121);
  const control=.43+.18*cos((k+x/L)*1.97)+.21*cos(y*2.94);
  if(rnd(q*71)>control&&!close)continue;
  tuft(q,x,y,.079+.183*rnd(q*563),6+q%4,rnd(q*741)>.876);
 }
 if(close){
  for(let j=0;j<3;j++){
   const x=(a.house?4.41:L-4.41)+hand*.38*j,y=5.99+.131*j;
   for(let i=0;i<11;i++){
    const q=seed+5313*j+723*i;
    tuft(q,x+.486*(rnd(q*89)-.5),y+.666*(rnd(q*237)-.5),.158+.316*rnd(q*371),8,rnd(q*7)>.407);
   }
  }
 }
}
