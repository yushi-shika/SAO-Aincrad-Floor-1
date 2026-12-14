// The weigh house and the bell at the junction share a foundry mark.
// Face coordinates look out along -Y. Every depth and moulding is in metres.
const {cos,sin,PI,abs,max,min}=Math,TAU=2*PI,Q=PI/2;
const ivory=['limestone','#e6d7b9'],portland=['marble','#b9a588'],chalk=['limestone','#d1c09e'];
const earth=['basalt','#776357'],lapis=['verdigris','#1a454e'],water=['verdigris','#315b5b'];
const brass=['gilt','#d19a4c'],sun=['gilt','#f3c877'],bronze=['cast','#995e2c'],copper=['cast','#6d4328'];
const umber=['walnut','#452717'],old=['oak','#58311e'],dark=['iron','#201d1c'],coal=['slate','#333636'];
const sapphire=['jewel','#14486a'],golden=['jewel','#bd4924'],turquoise=['jewel','#288486'],onyx=['jewel','#152731'];
const sides=[-1,1];
function trim(f,a,b,c,d,mat){f.face([a,b,c,d],mat)}
function fold(f,a,b,c,d,mat){f.face([a,b,d],mat);f.face([b,c,d],mat)}
function panel(f,l,r,z,h,y,mat){trim(f,[l,y,z],[r,y,z],[r,y,h],[l,y,h],mat)}
// A rolled profile around a window. An entry's material is the surface from
// the preceding point. The returns along Y remain visible from the side.
function mould(f,steps,profile,span=TAU,start=0,colours){
 const p=(a,r,d)=>[r*cos(a),d,r*sin(a)];
 for(let j=1;j<profile.length;j++){
  const [r,d]=profile[j-1],[s,e,m]=profile[j];
  let last=p(start,r,d),end=p(start,s,e);
  for(let i=0;i<steps;i++){
   const a=start+(i+1)*span/steps,b=p(a,r,d),c=p(a,s,e),mat=colours&&j===1?colours[i%colours.length]:m;
   if(!r)f.face([last,end,c],mat);
   else trim(f,last,b,c,end,mat);
   last=b;end=c;
  }
 }
}
function lathe(f,n,profile,start=0){
 for(let j=1;j<profile.length;j++){
  const [r,z]=profile[j-1],[s,h,m]=profile[j];
  const pt=(i,w,v)=>[sin(start+i*TAU/n)*w,-cos(start+i*TAU/n)*w,v];
  for(let i=0;i<n;i++){
   const a=pt(i,r,z),b=pt(i+1,r,z),c=pt(i+1,s,h),d=pt(i,s,h);
   if(!s)f.face([a,b,c],m);
   else if(!r)f.face([b,c,d],m);
   else trim(f,a,b,c,d,m);
  }
 }
}
function fillet(f,y,r,w,n,m){mould(f,n,[[r-w,y+.004],[r,y-.009,m],[r+w,y+.004,m]])}
function gem(f,x,z,y,r,m,n=6){
 const p=i=>[x+r*cos(i*TAU/n),y,z+r*sin(i*TAU/n)];
 for(let j=0;j<n;j++)f.face([p(j),p(j+1),[x,y-r*.71,z]],m);
}
function flower(f,x,z,y,r,m){
 for(let i=0;i<6;i++){
  const a=i*PI/3;
  const v=(t,b,h=0)=>[x+r*(t*cos(a)-b*sin(a)),y-h,z+r*(t*sin(a)+b*cos(a))];
  for(const s of sides) fold(f,v(.034,0),v(.603,s*.335),v(1,0),v(.55,0,.022),m);
 }
 gem(f,x,z,y-.027,r*.242,brass,5);
}
// A twelve-light rose. Each petal is cut into dark glass, a translucent
// middle and a faceted shoulder under a continuous raised brass edge.
export function traceries(f,grade=2,hue=0){
 const n=grade>1?48:24;
 const blue=hue===1?sapphire:turquoise,red=hue===2?turquoise:golden;
 const colours=[sapphire,blue,onyx,red];
 mould(f,n,[[0,.074],[.849,.074,onyx],[.849,-.025,dark],[.878,-.045,brass],[.920,-.040,copper],
  [.966,-.015,lapis],[.989,-.075,sun],[1.043,-.067,bronze],[1.083,-.043,portland],[1.197,-.018,ivory]]);
 const p=(a,x,z,y)=>[x*cos(a)-z*sin(a),y,x*sin(a)+z*cos(a)];
 for(let i=0;i<12;i++){
  const a=i*TAU/12,h=i%2?blue:sapphire;
  const P=(x,z,y)=>p(a,x,z,y);
  const V=(x,z,y=.034)=>P(x,z,y);
  for(const s of sides){
   const loop=[[.158,0],[.364,.073],[.595,.129],[.713,.111],[.799,.052],[.808,0]];
   const blend=(u,v)=>[u*.92+.038,v*.842];
   for(let j=0;j<loop.length-1;j++){
    const [x,z]=loop[j],[t,b]=loop[j+1],w=s*z,v=s*b;
    const mid=V(.565,0,-.004);
    f.face([mid,V(x,w),V(t,v)],j===0?golden:j===1?h:colours[(hue+i+j)%4]);
    if(grade>1){
     const l=blend(x,w),r=blend(t,v);
     fold(f,V(x,w,-.032),V(t,v,-.032),V(r[0],r[1],-.026),V(l[0],l[1],-.026),j%3?brass:sun);
     trim(f,V(x,w,.032),V(t,v,.032),V(t,v,-.032),V(x,w,-.032),bronze);
    }
   }
   f.face([V(.246,0,-.048),V(.562,.043*s,-.07),V(.741,0,-.048)],s>0?sun:bronze);
  }
  const b=a+TAU/24,q=(x,z,y)=>p(b,x,z,y);
  for(const s of sides){
   fold(f,q(.19,0,-.069),q(.538,.026*s,-.066),q(.843,.02*s,-.054),q(.621,0,-.104),s<0?sun:bronze);
  }
  gem(f,.668*cos(b),.668*sin(b),-.102,.047,i%2?sun:red);
  if(grade>1){
   for(let j=0;j<4;j++){
    const t=a+j*TAU/48,k=j===0?.066:.032;
    gem(f,.932*cos(t),.932*sin(t),-.057,k,j===0?turquoise:brass,5);
   }
   const c=1.132;
   gem(f,c*cos(a),c*sin(a),-.054,.048,bronze,4);
   const top=a+TAU/24;
   for(const s of sides){
    const u=top+.006*s;
    fold(f,p(top,1.069,0,-.064),p(top,1.19,0,-.03),p(u,1.188,0,-.03),p(u,1.067,0,-.065),earth);
   }
  }
 }
 if(grade>1){
  fillet(f,-.093,.851,.011,48,sun);
  fillet(f,-.095,1.02,.014,48,brass);
  fillet(f,-.049,1.178,.012,48,portland);
 }
 mould(f,n/2,[[0,-.17],[.089,-.141,brass],[.131,-.133,turquoise],[.169,-.116,sun],[.187,-.089,bronze],[.194,.044,dark]]);
 gem(f,0,0,-.183,.075,golden,10);
 for(let i=0;i<12;i++){
  const a=TAU*i/12;
  for(const s of sides)f.face([p(a,.072,0,-.205),p(a,.236,0,-.126),p(a,.122,s*.034,-.134)],s<0?bronze:sun);
 }
}
function drum(f,id){
 const rich=f.detail===2,full=rich&&id===0;
 // Ashlar surrounds a genuine recess. The outer square closes the reveals.
 const z=4.782,half=1.411,F=f.frame(0,0,z),n=rich?48:16;
 if(!f.detail){
  panel(f,-half,half,3.368,6.193,0,chalk);
  mould(F,12,[[0,-.045],[.901,-.045,lapis],[1.113,-.079,brass],[1.19,-.03,ivory]]);
  for(let i=0;i<12;i++){
   const a=TAU*i/12;
   F.face([[0,-.071,0],[.88*cos(a-.046),-.08,.88*sin(a-.046)],[.88*cos(a+.046),-.08,.88*sin(a+.046)]],brass);
  }
  return;
 }
 const rect=a=>{
  const w=half/max(abs(cos(a)),abs(sin(a)));
  return [cos(a)*w,0,sin(a)*w];
 };
 const edge=(a,y=0,r=1.125)=>[r*cos(a),y,r*sin(a)];
 for(let i=0;i<n;i++){
  const a=i*TAU/n,b=(i+1)*TAU/n;
  trim(F,edge(a),edge(b),rect(b),rect(a),i%5===0?portland:chalk);
  trim(F,edge(a),edge(b),edge(b,.228),edge(a,.228),coal);
 }
 if(rich){
  traceries(F.frame(0,-.015,0),full?2:1,id%3);
  for(const s of sides)for(const r of sides)flower(F,s*1.019,r*1.015,-.062,.145,bronze);
 }else{
  mould(F,16,[[0,.035],[.866,.035,lapis],[.925,-.066,sun],[1.047,-.061,bronze],[1.168,-.014,ivory]]);
  for(let j=0;j<12;j++){
   const a=TAU*j/12;
   F.face([[0,-.07,0],edge(a-.041,-.082,.873),edge(a+.041,-.082,.873)],brass);
  }
 }
}
function archWeb(f,r,d,n,closed,back=0){
 const pt=(a,u,y)=>[u*cos(a),y,u*sin(a)];
 for(let i=0;i<n;i++){
  const a=PI*i/n,b=PI*(i+1)/n,h=r+d;
  const stone=i%3?ivory:portland;
  trim(f,pt(a,r,-.024),pt(b,r,-.024),pt(b,h,-.024),pt(a,h,-.024),stone);
  trim(f,pt(a,r,-.024),pt(b,r,-.024),pt(b,r,back),pt(a,r,back),earth);
  if(!closed)trim(f,pt(a,r,back),pt(b,r,back),pt(b,h,back),pt(a,h,back),chalk);
  if(closed)trim(f,pt(a,h,.014),pt(b,h,.014),[h*cos(b),.014,h+.04],[h*cos(a),.014,h+.04],chalk);
  if(closed)f.face([[0,back,0],pt(a,r,back),pt(b,r,back)],sapphire);
 }
}
function threshold(f,id){
 const rich=f.detail>1;
 const low=.154,high=2.087;
 const r=.678,t=.307;
 if(!rich){
  panel(f,-1.406,1.406,0,3.467,0,chalk);
  panel(f,-r,r,low,high,-.019,umber);
  mould(f.frame(0,0,high),f.detail?8:5,[[0,-.023],[r,-.024,sapphire],[r+t,-.031,portland]],PI);
  return;
 }
 const flank=id!==0,H=f.frame(0,-.048,high);
 archWeb(H,r,t,15,true,.192);
 // Where the arch meets the sill its marble has a projecting dark lip.
 mould(H,24,[[r,-.015],[r+.041,-.067,brass],[r+.078,-.033,bronze],[r+.122,-.059,chalk],[r+.15,-.022,ivory]],PI);
 mould(H,24,[[r+.238,-.024],[r+.274,-.073,portland],[r+.312,-.052,ivory],[r+.332,.009,earth]],PI);
 for(let j=1;j<12;j++){
  const a=j*PI/12,x=r*cos(a),z=r*sin(a);
  H.beam([x*.225,.121,z*.225],[x,.121,z],.019,.026,brass);
 }
 mould(H,24,[[0,.044],[.114,.079,copper],[.128,.072,sun],[.179,.101,bronze],[.186,.081,brass]],PI);
 mould(H,22,[[.429,.104],[.438,.087,sun],[.458,.101,bronze]],PI);
 for(let i=0;i<11;i++){
  const u=(i+.5)*PI/11;
  gem(H,.556*cos(u),.556*sin(u),.102,.029,i%2===0?golden:turquoise);
 }
 for(const s of sides){
  const x=s*1.171;
  panel(f,s*.973,s*1.407,.11,3.427,.003,chalk);
  panel(f,s*.681,s*.985,.111,high,-.019,portland);
  trim(f,[s*r,.143,low],[s*r,.143,high],[s*r,-.066,high],[s*r,-.066,low],earth);
  f.box(s*.818,-.074,.117,.256,.226,.27,earth);
  f.box(s*.842,-.084,.376,.277,.212,.087,portland);
  const column=f.frame(s*.833,-.092,.425);
  lathe(column,8,[[.132,0],[.127,.077,ivory],[.104,.081,brass],[.093,.126,portland],[.085,1.422,chalk],[.134,1.514,ivory],[.127,1.565,brass]]);
  f.box(s*.825,-.074,1.964,.333,.317,.118,ivory);
  const panelTop=flank?1.762:1.961;
  // The dark return at the edge of the frame is the visible door recess.
  panel(f,s*.007,s*.681,low,high,.143,flank?onyx:old);
  for(const u of [.031,.593])f.box(s*u,.104,low,.062,.088,high-low,flank?bronze:umber);
  for(const z of [low,.999,panelTop])f.box(s*.326,.101,z,.623,.085,.084,flank?bronze:umber);
  if(!flank){
   for(let i=0;i<2;i++){
    const b=low+i*.887+.19;
    panel(f,s*.122,s*.538,b,b+.596,.108,old);
    for(const e of [.102,.529])f.box(s*e,.074,b-.013,.038,.031,.639,bronze);
    for(const z of [b,b+.601])f.box(s*.314,.077,z,.439,.031,.035,brass);
    for(let j=0;j<3;j++)gem(f,s*(.125+j*.19),b+.049,.06,.02,sun,6);
    flower(f,s*.317,b+.317,.069,.148,bronze);
   }
   gem(f,s*.117,1.067,.044,.055,brass,10);
   mould(f.frame(s*.135,.031,1.003),14,[[.056,.009],[.066,-.013,sun],[.082,.01,bronze]]);
  }else{
   for(let j=1;j<=4;j++){
    const t=.621*j/5.;
    panel(f,s*(t-.012),s*(t+.012),low,panelTop,.079,brass);
   }
   for(let i=0;i<6;i++)panel(f,s*.01,s*.628,.36+i*.247,.38+i*.247,.078,bronze);
  }
  const outer=f.frame(x,-.024,0);
  for(let j=1;j<7;j++){
   outer.box(0,-.021,.039+j*.421,.352,.108,.399,j%3===2?ivory:chalk);
  }
  gem(f,s*1.168,2.97,-.124,.106,brass);
 }
 panel(f,-.997,.997,3.094,3.393,-.009,portland);
 f.box(0,-.051,.045,1.514,.348,.137,earth);
 f.box(0,.03,2.04,1.277,.182,.062,bronze);
 f.box(0,-.086,2.797,.174,.185,.325,ivory);
 flower(f,0,2.958,-.187,.12,brass);
}
// Repeating paired consoles and curved cast balusters, shallow enough
// that the open gallery still reads against the sky at street level.
function rail(f){
 const rich=f.detail>1;
 if(!rich)return;
 for(let i=-6;i<=6;i++){
  const a=i*.272;
  f.box(a,-.085,6.411,.115,.418,.219,ivory);
  const w=i%3===0?.037:.021;
  f.post(a,-.254,6.885,.599,w,i%3===0?brass:dark,6);
  if(i%3===0)gem(f,a,7.517,-.255,.061,sun);
  if(i<6){
   const g=f.frame(a+.136,-.258,7.158);
   const p=(s,z,y=-.021)=>[s,y,z];
   for(const t of sides){
    trim(g,p(0,.226),p(.123*t,0),p(.093*t,0),p(0,.185),brass);
    trim(g,p(0,-.226),p(.123*t,0),p(.093*t,0),p(0,-.185),bronze);
   }
   gem(g,0,0,-.026,.032,brass,4);
  }
 }
 f.box(0,-.24,7.432,3.427,.096,.065,bronze);
 f.box(0,-.24,6.918,3.427,.096,.06,brass);
 f.box(0,-.247,7.497,3.477,.067,.023,sun);
}
function belfry(f){
 if(!f.detail){
  // Five stones cut the arch through the pale silhouette of the bell stage.
  for(let i=0;i<5;i++){
   const edge=(j,z)=>[1.18*cos(j*PI/5),-.178,z??(8.697+1.144*sin(j*PI/5))];
   trim(f,edge(i),edge(i+1),edge(i+1,10.13),edge(i,10.13),chalk);
  }
  return;
 }
 const rich=f.detail>1;
 const window=f.frame(0,-.199,8.697);
 archWeb(window,1.115,.359,rich?17:7,false,.44);
 for(let i=0;i<(rich?16:6);i++){
  const n=rich?16:6;
  const pt=(j,top,y)=>[cos(PI*j/n)*1.467,y,top?1.504:sin(PI*j/n)*1.467];
  for(const y of [.034,.381])trim(window,pt(i,0,y),pt(i+1,0,y),pt(i+1,1,y),pt(i,1,y),chalk);
 }
 if(!rich)return;
 mould(window,26,[[1.106,.084],[1.14,-.024,ivory],[1.155,-.058,brass],[1.181,-.059,sun],[1.225,-.021,earth]],PI);
 mould(window,23,[[1.391,-.027],[1.432,-.051,portland],[1.485,-.078,ivory],[1.512,.013,portland]],PI);
 for(let j=0;j<17;j++){
  const a=PI*(j+.5)/17;
  gem(window,1.312*cos(a),1.312*sin(a),-.036,.065,bronze,4);
 }
 for(const s of sides)flower(window,1.188*s,1.13,-.057,.16,bronze);
}
function bell(f){
 const n=f.detail===2?28:f.detail?12:7;
 lathe(f,n,f.detail===2?[[.114,9.958],[.284,9.812,copper],[.365,9.789,brass],[.389,9.714,bronze],
 [.423,9.67,brass],[.42,9.59,bronze],[.488,9.485,copper],[.5,9.417,brass],[.515,9.371,bronze],
 [.525,9.315,sun],[.527,9.23,bronze],[.553,9.012,copper],[.592,8.769,bronze],[.664,8.577,bronze],
 [.717,8.501,brass],[.775,8.481,bronze],[.816,8.424,brass],[.939,8.344,bronze],
 [.937,8.273,sun],[.809,8.26,copper],[.525,8.648,dark],[.408,9.402,copper],[.0,9.497,dark]]:
 [[.158,9.954],[.519,9.595,copper],[.619,8.763,bronze],[.924,8.327,brass],[.73,8.288,copper],[0,9.466,dark]]);
 if(!f.detail)return;
 f.box(0,0,9.801,2.866,.449,.325,old);
 f.post(0,0,8.,1.69,.067,dark,7);
 f.ellipsoid(0,0,8.112,.147,.147,.18,brass,9,4);
 if(f.detail>1)for(let i=0;i<20;i++){
  const g=f.frame(0,0,0,i*PI*.1);
  for(const s of sides)fold(g,[0,-.532,9.21],[.061*s,-.572,9.044],[0,-.634,8.907],[0,-.605,9.06],s>0?sun:bronze);
 }
}
function crown(a){
 const rich=a.detail===2,n=rich?32:a.detail?12:8;
 const arc=rich?[[1.961,10.584],[2.042,10.664,copper],[2.066,10.713,brass],[1.977,10.766,lapis],[1.917,10.899,water],
 [1.829,11.124,lapis],[1.713,11.744,lapis],[1.591,12.163,water],[1.444,12.442,lapis],[1.226,12.707,lapis],
 [.916,12.934,water],[.559,13.11,lapis],[.243,13.232,bronze],[.233,13.34,sun]]:
 [[2.09,10.611],[1.846,11.148,lapis],[1.574,12.202,lapis],[.967,12.93,water],[.2,13.257,brass]];
 lathe(a,n,arc);
 if(!a.detail)return;
 lathe(a,rich?14:7,[[.248,13.227],[.349,13.357,bronze],[.29,13.442,sun],[.15,13.536,brass],[.151,13.604,copper],[.255,13.738,brass],[.158,13.866,sun],[.042,13.917,bronze],[.0,14.728,sun]]);
 a.beam([-.68,0,14.156],[.71,0,14.156],.034,.032,brass);
 for(const s of sides){
  a.face([[.843,0,14.156],[.497,0,14.156+.184*s],[.566,-.03,14.156]],sun);
  a.face([[-.376,0,14.156],[-.763,0,14.156+.167*s],[-.644,0,14.156]],brass);
 }
 if(!rich)return;
 for(let i=0;i<16;i++){
  const rib=a.frame(0,0,0,TAU*i/16);
  for(let j=3;j<arc.length;j++){
   const [r,z]=arc[j-1],[s,h]=arc[j];
   const w=i%2?.011:.023,top=i%2?.014:.036;
   for(const side of sides)fold(rib,[0,-r-top,z],[0,-s-top,h],[side*w,-s+.003,h],[side*w,-r+.003,z],
    i%2?water:side>0?brass:bronze);
  }
  if(i%4===2){
   const g=rib.frame(0,-1.934,11.248);
   mould(g,14,[[0,.009],[.198,.006,onyx],[.226,-.024,sun],[.296,-.012,bronze],[.314,.174,lapis]]);
   for(let j=-1;j<=1;j++)panel(g,j*.083-.014,j*.083+.014,-.16,.16,-.021,brass);
   g.box(0,.008,-.257,.716,.467,.068,copper);
   for(const t of sides)g.beam([.34*t,-.075,.122],[0,-.075,.406],.061,.073,brass);
  }
 }
}
export function marketBell(a){
 const rich=a.detail===2,lod=a.detail;
 a.box(0,0,3.251,3.051,3.051,.164,earth);
 a.box(0,0,6.168,3.37,3.37,.399,portland);
 a.box(0,0,6.511,3.966,3.966,.375,ivory);
 a.box(0,0,10.112,3.671,3.671,.509,chalk);
 for(let i=0;i<4;i++){
  const f=a.frame(-sin(i*Q)*1.406,-cos(i*Q)*1.406,0,i*Q);
  threshold(f,i);
  drum(f,i);
  f.box(-1.393,.012,6.854,.411,.429,lod?1.981:3.294,ivory);
  belfry(f);
  rail(f);
  if(!lod)continue;
  f.box(-1.342,.003,.29,.183,.208,5.958,portland);
  f.box(-1.376,.0,8.556,.605,.605,.199,chalk);
  if(!rich)continue;
  for(const s of sides){
   const g=f.frame(1.25*s,-.101,0);
   for(const z of [.236,3.341]){
    lathe(g,8,[[.14,z],[.129,z+.09,earth],[.099,z+.173,ivory],[.085,z+.212,brass],
    [.084,z+2.536,chalk],[.106,z+2.567,bronze],[.135,z+2.625,ivory],[.142,z+2.724,portland]]);
   }
   const t=f.frame(s*1.209,-.152,0);
   t.post(0,0,7.156,1.426,.065,bronze,8,.053);
   t.post(0,0,8.44,.164,.114,brass,8,.131);
  }
  for(let j=-6;j<=6;j++){
   f.box(j*.282,-.327,10.433,.142,.271,.163,ivory);
   f.box(j*.22,-.12,3.098,.117,.192,.104,portland);
   gem(f,j*.251,10.291,-.468,.052,brass,4);
  }
  // Corner spires follow the lantern house, clear of the centre lantern.
  const at=f.frame(-1.584,-.177,10.553);
  at.box(0,0,0,.384,.384,.188,portland);
  lathe(at,8,[[.212,.179],[.112,.386,chalk],[.081,.577,ivory],[.125,.667,bronze],[.01,1.104,sun]]);
 }
 if(lod){
  const bands=rich?[[.19,3.079,.127,portland],[.418,2.963,.12,earth],
   [3.14,3.014,.081,brass],[3.199,3.16,.093,ivory],[3.343,3.126,.072,brass],
   [6.043,2.971,.116,earth],[6.139,3.187,.113,chalk],[6.245,3.445,.071,brass],
   [6.491,3.866,.053,bronze],[6.593,4.004,.066,brass],[6.716,4.081,.085,water],
   [6.803,4.107,.098,portland],[10.09,3.527,.108,earth],[10.224,3.717,.151,lapis],
   [10.39,3.891,.054,brass],[10.563,4.054,.119,bronze]]:[[3.108,3.101,.105,ivory],[6.79,4.08,.121,brass],[10.491,3.936,.135,bronze]];
  for(const [z,w,h,m] of bands)a.box(0,0,z,w,w,h,m);
 }
 bell(a);crown(a);
}
