import {full,line,wood,cord,join,fan,seed,pick,mix,mark,twine,rind,crease,pale,split,bronze,char,seat,chips} from './woodlot-grain.js';
import {roots,conk} from './woodlot-buds.js';
import {pot,drop,gum,darkGum,cone} from './woodlot-vessels.js';
const {sin,cos,PI,abs,exp,max}=Math;
const tar=['wood','#623823'],blush=['wood','#bd7344'];
const bark=['#71402a','#874c32','#643e31','#80472f','#5e392a','#975f38'].map(t=>['cedar',t]);
const needles=['#223d2c','#365732','#365731','#466737','#577735','#345438'].map(t=>['leaves',t]);

// A strip of the actual bole is absent, all the way down to the shallow
// V-shaped incisions. The copper lip sits under the lowest channel.
function tapping(k){
 const d=k.detail;
 if(!d){
  k.post(0,0,-.21,3.33,.49,bark[0],6,.35);
  return;
 }
 const n=d===2?37:13,m=d===2?8:4;
 const lower=1.092,height=1.253;
 const edge=(u,t)=>lower+t*height+.016*sin(16*t)+abs(u)*(.086+.018*sin(5*t))+.007*u*sin(t*7);
 const zone=(u,t)=>[.165*u*(1+.063*cos(9*t)+.022*sin(33*t)), -.337+.012*t+.009*u*u,edge(u,t)];
 const skin=(a,z)=>{
  const r=.435-.029*z+.206*exp(-max(0,z)*5.11)+.013*sin(8*a+.81*z)+.017*cos(13*a+z);
  return [r*sin(a),-r*cos(a),z];
 };
 // Beyond the panel the furrows run full height. The framing edges vary
 // with the feeding seasons, leaving two thick ridges of healing tissue.
 const band=(u,t)=>skin(u*(.506+.026*sin(11*t)+.058*t),edge(1,t));
 const rows=[-.18,.164,.414,.782,edge(1,0),edge(1,.32),edge(1,.67),edge(1,1),2.71,3.19];
 const bands=[0,0,0,0,0,.32,.67,1,1,1];
 const outer=(i,j)=>{
  const a=.506+.026*sin(11*bands[i])+.058*bands[i];
  return skin(a+(full-2*a)*j/n,rows[i]);
 };
 for(let i=1;i<rows.length;i++){
  for(let j=0;j<n;j++){
   const a=outer(i-1,j),b=outer(i-1,j+1),c=outer(i,j+1),e=outer(i,j);
   k.face([a,b,c,e],pick(bark,j+.104));
   if(d===2){
    const at=(t,s,r)=>{
     const p=mix(mix(a,b,t),mix(e,c,t),s);
     return [p[0]*r,p[1]*r,p[2]];
    };
    const f=i*13+j*1.61;
    for(let l=0;l<3;l++){
     const u=l*.3+.063+.15*seed(f+l),v=.057+.3*seed(f+l+.1);
     k.face([at(u,v,1.006),at(u+.087,v+.29,1.021),at(u+.03,.92,1.006),at(u-.066,.45,1.013)],l===1?tar:pick(bark,f+l));
     k.face([at(u,v,1.006),at(u-.066,.45,1.013),at(u-.166,v+.06,1.008)],crease);
    }
   }
  }
 }
 const face=(ri,u)=>skin(u*(.506+.026*sin(11*bands[ri])+.058*bands[ri]),rows[ri]);
 for(const i of [1,2,3,4,8,9])for(let j=0;j<m;j++){
  const u=2*j/m-1,v=u+2/m;
  k.face([face(i-1,u),face(i-1,v),face(i,v),face(i,u)],pick(bark,j-.13));
 }
 for(const t of [0,1])for(let j=0;j<m;j++){
  const u=2*j/m-1,v=u+2/m,i=t?7:4;
  k.face([face(i,u),zone(u,t),zone(v,t),face(i,v)],t?split:tar);
 }
 for(const side of [-1,1]){
  const contour=[0,.32,.67,1];
  for(let i=1;i<4;i++){
   const a=contour[i-1],b=contour[i];
   k.face([band(side,a),band(side,b),zone(side,b),zone(side,a)],blush);
  }
  if(d===2){
   const cordon=contour.map(t=>band(side,t));
   cord(k,cordon,.028,bark[5],8);
   for(let j=0;j<24;j++){
    const t=j/24;
    const a=mix(band(side,t),zone(side,t),.17+.15*sin(j));
    const b=mix(band(side,t+.034),zone(side,t+.029),.43);
    const c=zone(side,t+.02);
    k.face([a,b,c],pick([split,tar,pale],j*.5));
   }
  }
 }
 const steps=d===2?15:4;
 for(let j=0;j<steps;j++){
  const a=j/steps,b=(j+1)/steps;
  for(const s of [-1,1]){
   const f=(u,t,dy=0)=>{const p=zone(s*u,t);p[1]+=dy;return p};
   const middle=a+.213/steps;
   k.face([f(0,a),f(1,a),f(1,middle,.012),f(0,middle,.012)],j<3?tar:blush);
   k.face([f(0,middle,.012),f(1,middle,.012),f(1,b),f(0,b)],pick(['#ca8650','#e6b273','#d49b61','#e2ab68'],j+s*.31));
   if(d===2)for(let l=0;l<4;l++){
    const x=.084+.212*l+.079*sin(j*4+l*5+s);
    k.face([f(x,a,-.001),f(x+.024,a,-.001),f(x+.034,b,-.002)],'#ab6a40');
   }
  }
 }
 if(d!==2)return;
 // Resin follows each side of the cut into the central run, collecting
 // in glossy beads. No additive lamp or animated rain effect is required.
 for(let j=0;j<11;j++){
  const s=j%2?1:-1,t=(j+1)/steps;
  const f=(v,w=0)=>{const p=zone(s*v,t+w);p[1]-=.007;return p};
  const length=.29+.67*seed(j);
  cord(k,[f(length),f(length*.66,.004),f(.15,-.003),f(0,-.004)],.005+.004*seed(j+1),j%2?darkGum:gum,6);
  if(j%2){
   const [x,y,z]=f(length*.66);
   drop(k,x,y,z-.041,.009+.004*seed(j+2),.048);
  }
 }
 const ooze=Array.from({length:23},(_,j)=>{
  const t=j/22;
  return [.008*sin(j*3.41),-.35+.013*t,lower-.011+t*1.081,.022-.014*t];
 });
 cord(k,ooze,.015,gum,9);
 const lip=(u,s)=>[u*(.196-.128*s),-.308-.261*s,1.132+.084*abs(u)-s*.07];
 for(const sign of [-1,1]){
  k.face([lip(0,0),lip(sign,0),lip(sign,1),lip(0,1)],['copper','#a45e34']);
  const edge=lip(sign,1);
  cord(k,[lip(sign,0),edge,lip(0,1)],.009,bronze,6);
 }
 cord(k,[[0,-.337,1.157],[.004,-.365,1.133],[.005,-.486,1.102],[0,-.565,1.078],[0,-.573,1.043]],.014,gum,7);
 drop(k,0,-.574,1.033,.012,.02);
}
function crown(k){
 const d=k.detail;
 // Broken top from an older storm. One live branch overtakes the leader.
 const stem=[[0,0,2.913,.31],[.008,.016,3.173,.375],[.025,.048,3.325,.348],[.26,.144,4.792,.285],[.227,.032,6.522,.199],[.337,.077,7.831,.157],[.51,.123,8.643,.094]];
 wood(k,stem,[5,7,14][d],1.77,{bark,end:3,furrows:14});
 const bare=[[-.16,-.044,2.833,.14],[-.592,-.169,2.722,.098],[-.869,-.266,2.84,.069],[-1.062,-.246,2.899,.054]];
 wood(k,bare,[4,7,13][d],11,{bark,end:4});
 for(let j=0;j<18;j++){
  const v=j/17,a=2.399*j+.357;
  const b=3.15+v*4.83,r=(1-v*.64)*(2.11+.83*seed(4*j)),x=.352*v,y=.071;
  const p=(t,s,h)=>[x+r*t*cos(a)-s*sin(a),y+r*t*sin(a)+s*cos(a),b+r*(.43*t*t-.26*t)+h];
  if(!d){
   const tip=p(1,0,.06),low=p(.79,.434,-.37);
   k.face([p(0,0,.31),low,tip,p(.82,-.56,-.29)],pick(needles,j));continue;
  }
  const axle=[p(0,0,0),p(.41,.083,-.1),p(.798,-.082,.015),p(1,0,.21)];
  wood(k,axle.map((v,l)=>[...v,(.113-.028*l)*(1-.4*j/18)]),d===2?7:4,j,{bark});
  const num=d===2?10:5;
  for(let m=0;m<num;m++){
   const f=(m+1)/num,t=.24+.68*f,s=(m%2?1:-1)*(.35+.462*seed(j*7+m))*(1-v*.44);
   const o=mix(axle[0],axle[1],min1(t/.41));
   const root=t<.41?o:t<.798?mix(axle[1],axle[2],(t-.41)/.388):mix(axle[2],axle[3],(t-.798)/.202);
   const tip=p(t+.159,s,-.134+.382*sin(j*7+m));
   const mid=mix(root,tip,.57);mid[2]+=.153;
   if(d===2){k.rod(root,mid,.027,bark[1],4,.017);k.rod(mid,tip,.017,bark[0],4,.006)}
   for(let l=0;l<(d===2?7:3);l++){
    const u=(l+1)/(d===2?7:3),q=u<.572?mix(root,mid,u/.572):mix(mid,tip,(u-.572)/.428);
    const id=j*352+m*17+l,angle=a+(l%2?1:-1)*(.35+1.03*seed(id)),width=.27+.147*seed(id+4);
    const side=(f,h,t)=>[q[0]+width*(f*cos(angle)-t*sin(angle)),q[1]+width*(f*sin(angle)+t*cos(angle)),q[2]+width*h];
    const c=pick(needles,id);
    if(d===1){
     k.face([q,side(.61,.032,-.44),side(1.12,-.28,.06),side(.55,.097,.41)],c);
     k.face([q,side(.63,-.42,.092),side(.96,-.31,.15),side(.68,.32,.02)],c);
    }else{
     const drop=.11+.477*seed(id+5),sag=t=>.06*sin(PI*t)-drop*t*t;
     k.face([q,side(.5,sag(.5),-.163),side(1.13,sag(1.13),0),side(.5,sag(.5),.15)],c);
     for(let z=0;z<6;z++)for(const sign of [-1,1]){
      const a=.139*z,w=(.29+.312*seed(id+z))*(1-.51*a),t=a+.433+.148*seed(id-z);
      const height=sag(t)+.212*sin(id+z*3.67+sign);
      k.face([side(a,sag(a),0),side(a+.278,sag(a+.278),sign*.053),side(t,height,sign*w)],pick(needles,id+z*.24));
     }
    }
   }
  }
 }
}
function min1(a){return a>1?1:a}

// A collecting pail, deeper than the individual cups. Its bail and wide
// scraper can be recognised from behind the tree as well as from the front.
function pail(k){
 const d=k.detail;
 k.circle(0,0,.334);k.circle(.184,.093,.125);
 if(d!==2){
  k.post(0,0,-.035,.564,.226,rind[1],d?11:5,.324);
  if(d)k.post(0,0,.525,.013,.28,gum,11);
  return;
 }
 const n=19;
 const staves=(i,s,t=0)=>[(.23+.075*s-t)*cos(full*i/n),(.23+.075*s-t)*sin(full*i/n),k.g(0,0)-.017+.552*s];
 for(let i=0;i<n;i++){
  const a=i+.006,b=i+.995,m=pick(bark,i),top=1+.018*seed(i);
  k.face([staves(a,0),staves(a,top),staves(b,top),staves(b,0)],m);
  k.face([staves(a,top),staves(b,top),staves(b,top,.023),staves(a,top,.023)],pale);
  k.face([staves(a,top,.023),staves(b,top,.023),staves(b,.44,.023),staves(a,.44,.023)],tar);
 }
 for(const v of [.154,.798]){
  const rim=t=>line(n,(_,i)=>staves(i,t,-.011));
  join(k,rim(v),rim(v+.071),char);
  join(k,rim(v+.071),line(n,(_,i)=>staves(i,v+.071)),bronze);
  for(let i=0;i<n;i+=2)k.ellipsoid(...staves(i+.5,v+.035,-.01),.011,.011,.011,bronze,7,3);
 }
 const ring=line(n,(_,i)=>staves(i,.65,.019));
 fan(k,ring,[0,0,.337],darkGum);
 for(let j=0;j<12;j++){
  const a=j*2.399,r=.18*seed(j);
  k.ellipsoid(r*cos(a),r*sin(a),.344,.026,.032,.008,gum,6,3);
 }
 const handle=Array.from({length:23},(_,i)=>[-.323*cos(i*PI/22),-.155*sin(i*PI/22),.446+.485*sin(i*PI/22)]);
 cord(k,handle,.014,char,7);
 cord(k,handle.slice(9,14),.035,pale,9);
 for(const i of [-1,1])k.rod([.28*i,0,.44],[.335*i,0,.44],.032,bronze,10);
 const scraper=(x,t)=>[x+.064+.171*t,.142+.086*t,.31+.508*t];
 k.beam(scraper(0,0),scraper(0,.9),.086,.039,split);
 k.beam(scraper(0,.77),scraper(0,1.042),.048,.045,pale);
 k.beam(scraper(0,.012),scraper(0,.284),.119,.044,gum);
 mark(k,(x,h)=>[x,-.276-.134*h,.29+h],.14,pale);
}
export function cedar(k){
 const d=k.detail,f=seat(k,-.721,.069);
 f.circle(0,0,.569);f.circle(0,-.571,.191);
 for(let i=0;i<7;i++){
  const a=full*(i+.31*seed(41+i))/7;
  f.circle(.62*cos(a),.62*sin(a),.122);
 }
 tapping(f);crown(f);
 if(d){
  roots(f,.537,7,41);
  f.rod([0,-.32,.747],[0,-.63,.747],.029,char,8);
  f.box(0,-.553,.754,.213,.245,.037,tar);
  pot(f.frame(0,-.573,.791),false,true);
 }
 if(d===2){
  for(const s of [-1,1]){
   cord(f,[[.18*s,-.566,.967],[.193*s,-.443,1.027],[.198*s,-.34,1.219]],.011,twine,6);
   f.rod([.198*s,-.307,1.22],[.198*s,-.417,1.22],.015,bronze,7);
  }
  for(const [x,y,z,r] of [[-.477,.047,.327,.148],[-.419,.082,.404,.12],[-.43,.042,.535,.182]])conk(f,x,y,z,1.72,r,z);
  chips(f,.112,-.577,44,.922,37);
 }
 const b=seat(k,1.355,.405,-.254);
 pail(b);
 const s=seat(k,1.927,.191,-.11);
 s.circle(0,0,.171);
 pot(s,true);
 if(d===2){
  for(let i=0;i<11;i++){
   const a=full*seed(i),r=1.14+.634*seed(i+34),x=r*cos(a),y=r*sin(a);
   const v=f.frame(x,y,f.g(x,y),a);
   cone(v,0,0,.021,.065,2*a);
  }
 }
}
