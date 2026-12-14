// The old survey bench. A pair of open sights, with the trade-hall dial
// as the reference mark. Keep the visual axis unobstructed in every LOD.
import {m,lathe,line,hoop,sides,tau,lod,grade,noise,rivet,grit,worn} from './airshed-kit.js';
const {sin,cos,PI}=Math;
export const meridianYaw=-2.21258322;
function bearing(k,z){
 if(!k.detail){k.post(0,0,z,.137,.394,m.marine,8);return}
 const n=lod(k,8,20,64);
 lathe(k,0,0,z,[[0,0],[0,.21,m.brown],[.035,.364,m.marine],[.07,.395,m.hammer],
  [.119,.395,m.marine],[.137,.382,m.brass],[.137,.344,m.oxide],[.122,.339,m.brown],[.122,0,m.enamel]],n);
 if(k.detail!==2)return;
 const p=(r,a,h)=>[r*sin(a),r*cos(a),z+h];
 // Red points to map north even though the bench is looking southwest.
 const north=-meridianYaw;
 for(let i=0;i<72;i++){
  const a=north+i*tau/72,major=i%9===0,b=major?.032:.009,r=major?.252:i%3?.311:.29;
  k.face([p(.337,a-b,.125),p(.337,a+b,.125),p(r,a+b,.125),p(r,a-b,.125)],!i?m.red:major?m.bone:m.brass);
  if(major){
   const tip=p(.293,a,.132),root=p(.066,a,.138);
   for(const s of sides)k.face([tip,p(.133,a+s*.309,.129),root],!i?m.red:s===1?m.oxide:m.brass);
   rivet(k,...p(.362,a,.137),.011,'z',m.brass);
  }
 }
 hoop(k,0,0,z+.125,.218,.218,.0039,m.oxide,'z',48);
}
function portal(k,y,z,r,back){
 const g=k.frame(0,y,z),n=lod(g,10,24,64),edge=r*.164;
 const at=(a,R,v)=>[R*sin(a),v,R*cos(a)];
 // Turned sight with a real bore. Fine and coarse scales are different
 // so that even from behind, the two ends read as one instrument.
 const wall=back?m.marine:m.hammer;
 const profile=!g.detail?[[r-edge,-.023],[r,-.023,wall],[r,.023,wall],[r-edge,.023,wall],[r-edge,-.023,m.iron]]:
  [[r-edge,-.022],[r-edge*.81,-.037,m.sun],[r-edge*.22,-.037,wall],[r,-.025,m.brass],
   [r,.024,wall],[r-edge*.21,.032,m.brass],[r-edge,.032,wall],[r-edge,-.022,m.brown]];
 for(let i=0;i<n;i++){
  const a=tau*i/n,b=tau*(i+1)/n;
  for(let j=1;j<profile.length;j++){
   const [U,V]=profile[j-1],[R,H,col]=profile[j];
   g.face([at(a,U,V),at(b,U,V),at(b,R,H),at(a,R,H)],col);
  }
 }
 if(g.detail===0)return;
 for(const s of sides){
  g.rod([s*(r-.009),0,0],[s*(r+.048),0,0],.022,m.brown,8,.014);
  g.ellipsoid(s*(r+.03),0,0,.025,.024,.024,m.brass,8,4);
  if(g.detail===2){
   const path=[[-.015,-r-.082],[r*.64,-r-.073],[r*.97,-r*.72],[r*1.041,-r*.434],[r*.954,-r*.29]];
   line(g,path.map(([u,h])=>[u*s,0,h]),.012,m.oxide,6);
  }
 }
 if(g.detail===2){
  // Sixty marks on the large wheel, twelve enamelled lozenges on the small one.
  const count=back?12:60;
  for(let i=0;i<count;i++){
   const a=i*tau/count,long=back||i%5===0,w=long?.037:.009;
   const q=(t,l)=>at(a+t,r-l*edge,-.0387);
   if(long)g.face([q(-w,.5),q(0,.797),q(w,.5),q(0,.245)],i===0?m.red:back?m.bone:m.sun);
   else g.face([q(-w,.27),q(w,.27),q(w,.479),q(-w,.479)],m.bone);
  }
 }
}
// The two loops sit on a pivoting straightedge, levelled with a plumb line.
function alidade(k,h){
 const f=k.frame(0,0,h);
 f.post(0,0,-.003,.146,.108,m.hammer,14,.084);
 f.box(0,0,.112,.106,.817,.074,m.marine);
 if(f.detail){
  f.post(0,0,.173,.033,.081,m.brass,12,.057);
  f.box(0,0,.152,.112,.764,.012,m.brass);
  for(const s of sides)f.box(s*.055,0,.125,.009,.693,.019,m.oxide);
 }
 for(const s of sides){
  const y=.337*s,back=s<0,r=back?.121:.237;
  // The packed east face at (66.787,2702.575,38.48) is 226.226 m away.
  const z=k.g(0,-2.2)+1.62+.06167946*(y+2.2)-h;
  f.post(0,y,.176,z-r-.161,.048,m.marine,8,.036);
  if(k.detail)lathe(f,0,y,.18,[[0,.071],[.021,.074,m.hammer],[.046,.059,m.brass],[.083,.044,m.marine],[.095,.056,m.oxide],[.108,.043,m.brass]],10);
  portal(f,y,z,r,back);
 }
 if(k.detail!==2)return;
 f.rod([.048,.171,.15],[.485,.171,.15],.019,m.hammer,9,.012);
 hoop(f,.476,.171,.146,.03,.031,.008,m.brass,'x',12);
 f.rod([.119,.171,.15],[.264,.171,.15],.023,m.marine,8,.017);
 for(const s of sides){
  f.beam([.29,.171+.029*s,-.18],[.481,.171+.029*s,-.18],.022,.014,m.hammer);
  f.beam([.36,.171+.029*s,-.18],[.48,.171+.029*s,-.18],.009,.021,m.brass);
 }
 f.rod([.476,.171,.121],[.476,.171,-.287],.0038,m.cord,5);
 // Plumb hangs clear of the stone, outside a slotted brass levelling lug.
 lathe(f,.476,.171,-.286,[[-.101,0],[-.039,.032,m.brass],[-.025,.034,m.hammer],[-.012,.015,m.sun],[0,.009,m.brass],[.007,0,m.iron]],10);
}
export function meridian(k){
 const base=grade(k,0,0,1.24,1.24),low=base[0]-.114,z=base[1],g=k.frame(0,0,z);
 k.circle(0,0,.613);
 const n=lod(k,7,8,12);
 lathe(g,0,0,0,[[low-z,0],[low-z,.608,m.darkStone],[.156,.596,m.darkStone],
  [.216,.514,m.sand],[.283,.443,m.chalk],[.871,.316,m.sand],[.93,.406,m.chalk],
  [1.014,.412,m.grey],[1.056,.376,m.chalk],[1.056,0,m.sand]],n,'z',PI/n);
 bearing(g,1.051);
 alidade(k,z+1.173);
 if(!k.detail)return;
 for(const s of sides){
  const t=g.frame(0,0,0,s*PI/2);
  t.rod([0,-.33,.654],[0,-.437,.654],.09,m.marine,12,.068);
  if(k.detail===2)rivet(t,0,-.437,.654,.026);
 }
 if(k.detail!==2)return;
 const top=g.frame(0,0,1.056);
 for(let i=0;i<12;i++){
  const f=top.frame(0,0,0,i*PI/6);
  f.box(0,-.365,-.164,.058,.039,.095,i%3?m.oxide:m.hammer);
  rivet(f,0,-.392,-.119,.012);
  if(i%3===0)for(const s of sides)f.face([[s*.071,-.36,-.362],[0,-.401,-.568],[0,-.344,-.254]],s<0?m.grey:m.chalk);
 }
 // The observer has scuffed the centre of this one split flagstone.
 worn(k,-.086,-2.226,.343,.258,-.09,45,m.grey,.019);
 worn(k,.256,-2.143,.16,.223,-.31,46,m.sand,.016);
 grit(k,.08,-2.219,.532,.416,17,8);
 for(let i=0;i<11;i++){
  const a=.9+4.5*i/11,d=.552+noise(i+41)*.122;
  worn(k,d*sin(a),-d*cos(a),.148,.104,-a,72+i,i%3?m.loam:m.grey,.038);
 }
}
