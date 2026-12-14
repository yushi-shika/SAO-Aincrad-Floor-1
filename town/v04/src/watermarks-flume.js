// A dry lift at low water. The paddle wheel has a separate outer row of
// buckets which discharge over the rear bearing into the elevated timber launder.
import {colors as C,seat,grade,sides,tau,quarter,lod,line,hoop,lathe,strip,shoe,rule,sunset,jug} from './watermarks-kit.js';
const {sin,cos,max}=Math;
const washed=['cedar','#716d57'],moss=['slate','#545a48'],clay=['clay','#af6246'],tile=['wood','#397b75'];
const chalk=['lime','#c5c19f'];

function rim(k,h){
 const fine=k.detail===2,n=lod(k,14,24,48);
 if(!k.detail){
  const p=(i,r,y)=>[r*cos(tau*i/n),y,h+r*sin(tau*i/n)];
  for(let j=0;j<n;j++){
   const t=j+1;
   for(const s of sides)k.face([p(j,1.963,s*.509),p(t,1.963,s*.509),p(t,2.433,s*.509),p(j,2.433,s*.509)],C.oak);
   k.face([p(j,2.433,-.509),p(j,2.433,.509),p(t,2.433,.509),p(t,2.433,-.509)],C.bark);
   if(!(j%2))k.face([p(j-.131,.107,0),p(j+.131,.107,0),p(j+.131,2.13,0),p(j-.131,2.13,0)],C.oak);
  }
  return;
 }
 for(const s of sides){
  const y=.464*s;
  const profile=fine?[[-.081,1.971],[-.107,2.014,C.pine],[-.107,2.152,C.oak],[-.115,2.181,C.brown],
   [-.111,2.228,C.brass],[-.093,2.269,C.brown],[.093,2.269,C.iron],[.115,2.228,C.brown],
   [.115,2.181,C.brass],[.102,2.152,C.brown],[.102,2.01,C.oak],[.076,1.971,C.pine],[-.081,1.971,C.bark]]:
   [[-.094,1.966],[-.094,2.27,C.oak],[.094,2.27,C.brown],[.094,1.966,C.oak],[-.094,1.966,C.bark]];
  lathe(k,0,y,h,profile,n,'y');
  lathe(k,0,y,h,[[-.166,.171],[-.171,.379,C.bark],[-.122,.431,C.brown],[.133,.431,C.oak],[.171,.393,C.brown],[.171,.188,C.oak]],fine?16:8,'y');
  for(let i=0;i<12;i++){
   const a=tau*i/12+.112,c=cos(a),v=sin(a);
   const q=(r,d,t)=>[c*r-v*d,t,h+v*r+c*d];
   k.beam(q(.29,0,y),q(2.076,0,y),.13,.144,i===3?C.pine:C.old);
   if(fine){
    k.beam(q(1.536,0,y),q(1.953,.459,y),.082,.097,C.pine);
    k.beam(q(1.536,0,y),q(1.953,-.459,y),.082,.097,C.pine);
    for(const d of [-.042,.042])k.rod(q(2.079,d,y),q(2.079,d,y+.143*s),.029,C.iron,7);
    k.rod(q(.326,0,y),q(.326,0,y+.19*s),.032,C.brass,7);
    k.rod(q(2.212,.411,y),q(2.212,.411,y+.143*s),.024,C.brass,6);
   }
  }
 }
 for(let i=0;i<24;i++){
  const a=i*tau/24+.112;
  const p=(r,y,u=0)=>[r*cos(a)-u*sin(a),y,h+r*sin(a)+u*cos(a)];
  const m=i===6||i===19?C.ash:i%5===0?washed:C.oak;
  k.beam(p(2.364,-.527),p(2.364,.652),.155,.184,m);
  // Each bucket is a four-sided scoop open to the rear. The lips are
  // visibly uneven where a split board has been renewed.
  const a0=p(2.208,-.491,-.091),b=p(2.434,-.491,.051);
  const c=p(2.434,.637,.051),d=p(2.208,.637,-.091);
  k.face([a0,b,c,d],m);
  if(fine){
   const edge=i===6?C.pine:i%3?C.deep:C.iron;
   const u=p(2.512,-.482,.148),v=p(2.512,.636,.148);
   k.face([b,u,v,c],m);
   for(const t of [-.491,.636]){
    k.face([p(2.208,t,-.091),p(2.435,t,.051),p(2.512,t,.148),p(2.204,t,.148)],edge);
    k.rod(p(2.412,t-.014,.065),p(2.412,t+.032,.065),.033,C.brass,7);
   }
   k.rod(u,v,.026,edge,5);
   if(i%2===0){
    const b=p(2.278,.646,.029),e=p(2.236,.908,.106);
    k.rod(b,e,.105,i%6?clay:tile,10,.081);
    k.rod(e,p(2.23,.931,.113),.069,C.tar,10);
   }
  }
 }
}
function supports(k,h,mark){
 k.block(0,0,4.793,1.435);
 const low=grade(k,0,0,4.821,1.542)[0];
 k.box(0,0,low-.095,4.794,1.516,.214-low,moss);
 if(k.detail===2)for(let i=0;i<8;i++)k.box(-2.091+i*.599,0,.113,.592,1.54,.044,i%2?C.stain:C.darkStone);
 for(const s of sides){
  const y=s*1.026;
  k.block(0,y,3.891,.569);
  if(!k.detail){
   const g=grade(k,0,y,3.754,.599)[0];
   k.box(0,y,g-.169,.45,.401,h-g+.369,C.bark);
   k.box(0,y,g-.126,3.789,.548,.593-g,C.darkStone);
   for(const t of sides)k.beam([t*1.645,y,.403],[t*.088,y,h-.391],.207,.221,C.old);
   continue;
  }
  const g=grade(k,0,y,3.755,.595)[0];
  k.box(0,y,g-.139,3.763,.51,.516-g,C.darkStone);
  k.box(0,y,.363,3.884,.594,.164,C.sand);
  k.box(0,y,.527,.382,.397,mark-.527,washed);
  k.box(0,y,mark,.382,.397,h-mark+.355,C.bark);
  k.box(0,y,h-.245,.821,.493,.482,C.oak);
  for(const t of sides){
   k.beam([t*1.645,y,.499],[t*.088,y,h-.391],.201,.221,C.old);
   if(k.detail===2){
    k.box(t*1.584,y,.527,.399,.329,.161,C.brown);
    k.rod([t*1.58,y-.187,.611],[t*1.58,y+.187,.611],.035,C.brass,7);
    k.rod([t*.323,y-.286,h],[t*.323,y+.285,h],.043,C.iron,8);
   }
  }
  if(k.detail===2){
   for(const v of [-.411,.257])k.box(0,y,h+v,.414,.453,.076,C.brown);
   k.box(0,y,mark-.031,.391,.408,.059,chalk);
   k.box(0,y,h+.334,.429,.465,.079,C.deep);
  }
 }
 k.rod([0,-1.511,h],[0,1.443,h],.164,C.old,lod(k,5,10,16));
 if(k.detail){
  k.rod([0,-1.348,h],[0,-1.534,h],.235,C.brown,12);
  k.rod([0,-1.534,h],[0,-1.562,h],.187,C.deep,12);
  sunset(k,0,-1.568,h,.149,C.rim,C.salt);
 }
}

// On the water side, contrast exposed, dark and chalked masonry. The
// deposited line is level across the stone pier and both axle bearings.
function tide(k,z){
 const x=3.536,y=-.871,w=1.153,d=.998;
 const low=grade(k,x,y,w,d)[0];
 k.block(x,y,w+.228,d+.232);
 if(!k.detail){
  k.box(x,y,low-.195,w,d,z+.976-low,C.sand);
  return;
 }
 const base=low-.112;
 k.box(x,y,base,w-.049,d-.062,z-base+.669,C.darkStone);
 for(let i=0;i<4;i++){
  const a=base+(z-base)*i/4;
  k.box(x,y,a,w,d,(z-base)/4-.011,i===3?moss:C.stain);
 }
 k.box(x,y,z,w,d,.055,chalk);
 k.box(x,y,z+.056,w,d,.536,C.sand);
 k.box(x,y,z+.592,w+.149,d+.154,.178,C.darkStone);
 k.box(x,y,z+.77,w+.068,d+.049,.09,C.sand);
 rule(k,x-.079,y-.512,z);
 if(k.detail===2){
  for(let j=0;j<4;j++){
   const p=k.frame(x,y,z,j*quarter),l=j%2?d:w,r=(j%2?w:d)*.5;
   const edge=(i,t)=>[l*(i/28-.5),-r-.007,t?.04:-.046-.029*sin(i*1.447+j)-.049*sin(i*4.2)**8];
   for(let i=0;i<28;i++)if((i+j)%11!==0)p.face([edge(i,0),edge(i+1,0),edge(i+1,1),edge(i,1)],i%4?chalk:C.salt);
  }
  for(const t of sides){
   k.rod([x+t*.417,y-.471,z],[x+t*.417,y-.546,z],.048,C.redIron,7);
   k.face([[x+t*.417-.028,y-.512,z],[x+t*.417+.037,y-.512,z],[x+t*.417-.015,y-.512,z-.205]],C.redIron);
  }
  k.post(x,y,z+.854,.053,.17,C.brown,12);
  hoop(k,x,y,z+1.023,.132,.151,.031,C.redIron,'y',18);
 }
}
function inlet(k){
 const n=9;
 for(let i=0;i<n;i++){
  const x=2.38+i*.87,y=.021;
  const a=grade(k,x,y,.881,1.347),b=a[0]-.115,h=a[1]+.136;
  k.block(x,y,.883,1.435);
  if(!k.detail){
   if(i%3===1)k.box(x,y,b-.38,2.619,1.251,h-b+.411,C.darkStone);
   continue;
  }
  k.box(x,y,b,.879,1.073,h-b-.034,C.stain);
  for(const s of sides){
   k.box(x,s*.573,b,.862,.233,h-b+.13,i<4?C.darkStone:moss);
   if(k.detail===2){
    k.box(x,s*.575,h+.129,.854,.251,.087,i%3?C.sand:C.darkStone);
    if(i%2){
     const u=k.g(x,s*.705);
     k.post(x,s*.706,u-.071,max(.11,h-u+.471),.075,washed,8,.061);
    }
   }
  }
  if(k.detail===2)for(let j=0;j<5;j++){
   const u=x+.3*sin(i+j*1.419),v=.372*sin(j*3.91+i*.7);
   k.ellipsoid(u,v,h-.013,.093,.072,.049,j%2?moss:C.darkStone,6,3,j);
  }
 }
}
// The high timber trough catches the scoops at the top of the arc, then
// drops to an open cistern through a coopered pipe at the landward end.
function launder(k,h){
 const left=-6.704,right=-.211,y=1.331;
 const floor=x=>h+1.68+.126*x;
 for(const t of [-5.297,-2.781,-.572]){
  k.block(t,y,.477,1.097);
  shoe(k,t,y,floor(t)+.043,.281,.273,C.bark);
  if(!k.detail)continue;
  k.box(t,y,floor(t)-.153,.254,1.089,.158,C.old);
  for(const s of sides){
   if(t+.821*s<right)k.beam([t,y,floor(t)-1.127],[t+.821*s,y,floor(t+.821*s)-.135],.124,.156,C.pine);
   if(k.detail===2){
    k.rod([t,y-.168,floor(t)-.938],[t,y+.169,floor(t)-.938],.043,C.brass,7);
    k.beam([t,y,floor(t)-.646],[t,y+s*.401,floor(t)-.151],.091,.123,C.oak);
   }
  }
 }
 k.beam([left,y,floor(left)],[right,y,floor(right)],.869,.144,C.bark);
 for(const s of sides)k.beam([left,y+s*.384,floor(left)+.216],[right,y+s*.384,floor(right)+.216],.095,.413,C.oak);
 if(k.detail){
  k.box(right,y,floor(right),.104,.871,.458,C.oak);
  for(let i=0;i<=7;i++){
   const x=left+.276+i*.869;
   k.box(x,y,floor(x)-.117,.092,.941,.092,C.iron);
   for(const s of sides){
    k.box(x,y+.431*s,floor(x)-.108,.091,.072,.563,C.brown);
    if(k.detail===2)for(const t of [0,.293])k.rod([x,y+.407*s,floor(x)+t],[x,y+.496*s,floor(x)+t],.021,C.brass,6);
   }
  }
 }
 const p=seat(k,-6.448,y),top=floor(-6.448)-k.g(-6.448,y);
 p.block(0,0,1.082,1.109);
 p.post(0,0,-.176,top+.597,.336,C.oak,lod(k,5,9,16));
 if(k.detail){
  for(let i=0;i<6;i++)p.post(0,0,.247+(top-.01)*i/5,.113,.369,i%2?C.brown:C.deep,12);
  p.post(0,0,top+.376,.157,.496,C.patina,12,.318);
  p.post(0,0,top+.528,.165,.318,C.brown,10,.038);
  // Returned mouth, black recess and beaded collar on the ceramic pipe.
  for(let i=0;i<12;i++){
   const pts=(j,u,r)=>[r*cos(tau*j/12),-u-.231*r*sin(tau*j/12),1.51-.237*u+r*sin(tau*j/12)];
   const rings=[[0,.118],[.941,.143,C.patina],[.947,.164,C.brass],[1.024,.164,C.brass],[1.024,.11,C.sand],[.732,.09,C.deep],[.732,0,C.tar]];
   for(let j=1;j<rings.length;j++){
    const [a,b]=rings[j-1],[c,d,m]=rings[j];
    p.face(d?[pts(i,a,b),pts(i+1,a,b),pts(i+1,c,d),pts(i,c,d)]:[pts(i,a,b),pts(i+1,a,b),pts(i+1,c,d)],m);
   }
  }
 }
 const a=seat(p,0,-1.799),[lo,hi]=grade(a,0,0,1.88,2.537);
 const z=hi+.721;
 a.block(0,0,1.991,2.64);
 if(!a.detail){
  a.box(0,0,lo-.127,1.952,2.617,z-lo+.19,C.sand);
  return;
 }
 a.box(0,0,lo-.127,1.825,2.498,z-lo-.296,C.darkStone);
 for(const s of sides){
  a.box(s*.858,0,z-.456,.218,2.617,.458,C.sand);
  a.box(0,s*1.194,z-.456,1.525,.216,.459,C.sand);
 }
 a.box(0,0,z-.382,1.519,2.186,.017,C.green);
 if(k.detail===2){
  for(const s of sides){
   for(let i=0;i<7;i++)a.box(s*.858,(i-3)*.376,z,.264,.367,.089,i%4?tile:chalk);
   for(let i=0;i<4;i++)a.box((i-1.5)*.363,s*1.194,z,.357,.268,.089,i===1?chalk:tile);
  }
  jug(a,-.848,-.706,z+.089,.148,.346,clay);
  a.box(.842,-.367,z+.087,.216,.676,.035,C.flax);
  for(let i=0;i<7;i++){
   const p=j=>[1.003+.031*cos(j*2.13),-.716+.096*j,z-.344+.061*cos(j*1.7)];
   strip(a,[.964,-.716+.096*i,z+.122],[.964,-.62+.096*i,z+.122],p(i+1),p(i),i===1?C.red:C.flax);
  }
 }
}

export function flume(site){
 const k=seat(site,-1.441,1.122,-quarter);
 const h=grade(k,0,0,4.716,1.446)[1]+2.815;
 const mark=max(1.112,k.g(3.536,-.871)+1.119);
 supports(k,h,mark);rim(k,h);tide(k,mark);inlet(k);launder(k,h);
}
