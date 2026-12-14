// A rinsed slab and a folded cloth at the dairy, a covered apple crate,
// and light paired shutters keeping the gulls off the fish-board.
const {sin,cos,PI}=Math;
function towel(k,wide,deep,drop,paint){
 const F=k.detail===2,pts=[],uv=[],tri=[],colors=[];
 const nx=F?32:k.detail?13:4,ny=F?12:k.detail?4:2,bend=k.detail?4:1;
 const rows=[];
 const [ox,oy]=k.point(0,0,0),[xx,xy]=k.point(1,0,0);
 const c=xx-ox,sn=oy-xy;
 for(let j=0;j<=ny;j++)rows.push([deep*.5-j*deep/ny,.009,0]);
 for(let j=1;j<=bend;j++)rows.push([-deep*.5-.015*sin(j*PI/(2*bend)),.009-.015*(1-cos(j*PI/(2*bend))),0]);
 for(let j=1;j<=ny;j++)rows.push([-deep*.5-.015,-.006-drop*j/ny,j/ny]);
 for(let j=0;j<rows.length;j++)for(let i=0;i<=nx;i++){
  const [y,z,r]=rows[j],u=i/nx-.5,X=wide*u;
  const wave=sin(23*X+3*r),q=sin(48*X-1.4*r),l=sin(8*X+6*y);
  const press=.5+.5*cos(.16+u*9);
  const out=r*(.028+.011*wave+.008*q+.009*l);
  const p=[X+.005*r*l,y-out,z+.003*(1-r)*l+r*(.021*l+.007*wave)];
  const angle=Math.min(bend,Math.max(0,j-ny))*PI/(2*bend);
  const normal=[-.33*r*(cos(X*48-1.4*r)+.59*cos(23*X+3*r)),-sin(angle),cos(angle)];
  const [nx0,ny0]=normal;
  normal[0]=c*nx0+sn*ny0;normal[1]=c*ny0-sn*nx0;
  const length=Math.hypot(...normal),scale=Math.sqrt(2*length*(length+normal[2]));
  // The chart packs the equal-area disk, not the tangent plane.
  const chart=[.324*(u+.5),j<=ny?deep+drop-deep*j/ny:drop*(1-r)];
  const d=(1-.084*press+.04*wave*r)*(j>ny?.93:1);
  const count=pts.length;
  pts.push(p);
  uv.push(chart.map((v,a)=>Math.round(8192+1024*v)*1024+Math.round(511.5*(1+normal[a]/scale))));
  colors.push(...paint.map(v=>Math.round(v*d)));
  if(i&&j)tri.push(count-nx-2,count-1,count,count-nx-2,count,count-nx-1);
 }
 k.indexed(pts,'homespun',uv,tri,colors);
}
function crateLid(k){
 if(!k.detail){k.box(0,0,.447,.867,.675,.098,'wood');return}
 for(let j=-2;j<=2;j++)k.box(.174*j,0,.507,.171,.675,.029,j%2?'cedar':'wood');
 for(const t of [-1,1]){
  k.box(t*.297,0,.535,.069,.664,.024,'oak');
  if(k.detail===2)for(const s of [-1,1])k.post(t*.297,s*.253,.555,.007,.008,'iron',6);
 }
}
function fishScreens(k){
 const teal=['wood','#446961'],pine=['wood','#9d7759'];
 const z=y=>1.081+(y+2.214)*.2815;
 for(const s of [-1,1]){
  const f=k.frame(s*1.069,0,0);
  if(k.detail!==2){
   f.beam([0,-2.223,z(-2.223)],[0,-1.277,z(-1.277)],2.111,.037,'wood');
   for(const y of [-2.137,-1.372])f.box(0,y,z(y)+.005,2.132,.089,.049,teal);
   continue;
  }
  for(let i=-4;i<=4;i++)f.beam([.235*i,-2.223,z(-2.223)],[.235*i,-1.277,z(-1.277)],.231,.037,i%2?pine:'wood');
  for(const y of [-2.137,-1.372]){
   f.box(0,y,z(y)+.005,2.132,.089,.049,teal);
   for(let i=-4;i<=4;i++)f.post(.235*i,y,z(y)+.051,.006,.009,'brass',7);
  }
  f.box(0,-1.752,z(-1.752)+.017,.157,.072,.026,'iron');
  f.rod([-.052,-1.752,z(-1.752)+.038],[0,-1.752,z(-1.752)+.074],.008,'brass',8);
  f.rod([.052,-1.752,z(-1.752)+.038],[0,-1.752,z(-1.752)+.074],.008,'brass',8);
 }
}
export function tidyCounter(k,model){
 if(model==='case')crateLid(k);
 else if(model==='fish')fishScreens(k);
 else if(model==='apples')towel(k.frame(.951,-.0465,0),1.134,.82,.285,[193,157,128]);
 else if(model==='dairy')towel(k.frame(-1.092,-.039,0),1.445,.85,.322,[170,200,178]);
}
