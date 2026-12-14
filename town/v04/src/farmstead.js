// F33–F38 are the existing threshing barns in windmills.py. Keep their
// original post positions, mortises, ridge and both pairs of cart doors.
// The elevations here are measured in that model's metres before instance scale.
import {homesteads} from './field-houses.js';

const {sin,cos,PI,max}=Math;
const tau=2*PI;
const aged=['walnut','#50352b'],root=['cedar','#79503a'],pale=['wood','#bc8654'];
const strap=['iron','#393733'],bond=['cast','#966337'],stud=['brass','#ba8c51'];
const abyss=['walnut','#291c1a'],cord=['rope','#b49560'],grain=['wood','#ddae55'];
const chalk=['limestone','#d6bc99'],stone=['stone','#958675'],dark=['basalt','#65564e'];
const light=['amber','#e2aa65'],pane=['glass','#274c65'],lead=['iron','#776a55'];
const copper=['copper','#834a30'],patina=['verdigris','#3e695c'];
const paint=(kind,color)=>[kind,'#'+color.toString(16).padStart(6,'0')];
const sides=[-1,1];
// Wall, shutter, fired cap, contrast timber, bargeboard, local trade, external hoist.
const styles=[
 ['西の赤い納屋',0xcdab87,0x576c53,0xa7442e,0x945832,0x603929,0,1],
 ['石垣の麦蔵',0xd4c19f,0x793c2d,0x564e50,0x977148,0x4f3829,1,0],
 ['南の種庫',0xe1c6a1,0x386866,0x455565,0x8f5b41,0x412f2a,2,0],
 ['丘の籾蔵',0xc7af87,0x69443f,0x4b5363,0x896245,0x514031,1,1],
 ['風車下の粉倉',0xceac86,0x66422f,0x914632,0x965337,0x4e3224,2,0],
 ['西の脱穀蔵',0xd5af88,0x37554a,0x884533,0x975e36,0x44352b,0,1],
 ['風車横の麦蔵',0xd6ba90,0x465b53,0xa95538,0x825238,0x52372a,1,1],
 ['東の粉倉',0xddc39e,0x824537,0xa95b3a,0x976747,0x593b29,0,0],
 ['朝日の麦蔵',0xe0c59e,0x286762,0xa94a31,0x925b36,0x522f26,0,1],
 ['南の乾燥小屋',0xd6ac82,0x733f30,0x535355,0x91613d,0x57362a,2,0],
 ['東の牧草蔵',0xceae8f,0x486156,0x505f65,0x965e34,0x5e3c2b,2,1],
 ['丘の粉倉',0xd2b590,0x855337,0x485e62,0x96653a,0x4c322a,1,0]
];

// The kit rotates clockwise about Z. Every local facade faces -Y.
// Only geometry is added. The existing rounded rectangle remains the
// sole walk boundary, including on the steep north side of a plot.
function local(f,k){
 const p=a=>[k*a[0],k*a[1],k*a[2]];
 return {
  level:f.detail,scale:k,
  frame:(x,y,z=0,a=0)=>local(f.frame(k*x,k*y,k*z,a),k),
  g:(x,y)=>f.g(k*x,k*y)/k,
  box:(x,y,z,w,d,h,m,a=0)=>f.box(k*x,k*y,k*z,k*w,k*d,k*h,m,a),
  beam:(a,b,w,d,m)=>f.beam(p(a),p(b),k*w,k*d,m),
  rod:(a,b,r,m,n=8,r1=r)=>f.rod(p(a),p(b),k*r,m,n,k*r1),
  face:(points,m)=>f.face(points.map(p),m),
  panel:(x,y,z,w,h,m)=>f.face([p([x-w*.5,y,z]),p([x+w*.5,y,z]),p([x+w*.5,y,z+h]),p([x-w*.5,y,z+h])],m)
 };
}

function medal(f,x,y,z,r,mat,n=10,angle=0){
 const v=[];
 for(let i=0;i<n;i++){const a=angle+tau*i/n;v.push([x+r*cos(a),y,z+r*sin(a)])}
 f.face(v,mat);
}
function arc(f,x,y,z,r,s,mat,n=14,a=0,b=tau){
 const at=(u,k)=>[x+k*cos(u),y,z+k*sin(u)];
 for(let i=0;i<n;i++){
  const u=a+(b-a)*i/n,v=a+(b-a)*(i+1)/n;
  f.face([at(u,r),at(v,r),at(v,r-s),at(u,r-s)],mat);
 }
}
function hoop(f,x,y,z,r,s,mat,n=14){
 const point=(u,v)=>[x+(r+s*cos(v))*cos(u),y+s*sin(v),z+(r+s*cos(v))*sin(u)];
 for(let i=0;i<n;i++)for(let j=0;j<5;j++){
   const a=i*tau/n,b=(i+1)*tau/n,c=j*tau/5,d=(j+1)*tau/5;
   f.face([point(a,c),point(b,c),point(b,d),point(a,d)],mat);
 }
}
function band(f,x,z,w,h,y,mat,t=.06){
 f.box(x,y,z,w,.078,t,mat);
 f.box(x,y,z+h-t,w,.078,t,mat);
 for(const side of sides)f.box(x+side*(w-t)/2,y,z+t,t,.078,h-2*t,mat);
}

// Three traditional marks on the loading transoms and loft shutters.
function sheaf(f,x,y,z,r,style){
 const base=style.trade===2?patina:style.trim;
 medal(f,x,y,z,r,aged,16);
 medal(f,x,y-.011,z,r*.86,base,16);
 arc(f,x,y-.024,z,r*.953,r*.079,stud,16);
 if(style.trade===2){
   // Six-paddle grist wheel with pinned rim, distinct from the ears of wheat.
   arc(f,x,y-.036,z,r*.727,r*.114,grain,18);
   for(let k=0;k<6;k++){
    const a=tau*k/6;
    const pt=(u,v)=>[x+r*(u*cos(a)-v*sin(a)),y-.039,z+r*(u*sin(a)+v*cos(a))];
    f.face([pt(.068,-.044),pt(.72,-.054),pt(.72,.054),pt(.068,.044)],chalk);
    f.face([pt(.609,.13),pt(.615,-.226),pt(.78,-.226),pt(.78,.13)],grain);
   }
   medal(f,x,y-.049,z,r*.202,stud,12);
   medal(f,x,y-.053,z,r*.102,aged,8);
 }else if(style.trade===1){
  for(let n=0;n<8;n++){
   const a=n*PI/4;
   const pt=(u,h)=>[x+h*r*cos(u),y-.035,z+h*r*sin(u)];
   f.face([pt(a-.6,.122),pt(a-.192,.386),pt(a,.807),pt(a+.192,.386),pt(a+.6,.122)],n%2?chalk:grain);
  }
  medal(f,x,y-.048,z,r*.214,stud,10);
 }else{
  for(const j of [-1,0,1]){
   const ang=j*.469,h=j===0?1.:.867;
   const pt=(a,b)=>[x+r*(a*cos(ang)+b*sin(ang)),y-.035-.001*j,z+r*(b*cos(ang)-a*sin(ang)-.316)];
   f.face([pt(-.032,-.37),pt(.032,-.37),pt(.024,.694),pt(-.024,.694)],grain);
   for(const side of sides)for(let i=0;i<3;i++){
     const a=(.235+i*.176)*h;
     f.face([pt(0,a),pt(.123*side,a+.061),pt(.146*side,a+.211),pt(.034*side,a+.145)],i===1?chalk:grain);
   }
   f.face([pt(0,.729*h),pt(.072,.862*h),pt(0,1.026*h),pt(-.072,.862*h)],grain);
  }
  f.panel(x,y-.047,z-r*.397,r*.61,r*.113,stud);
 }
}
function lamp(f,x,z){
 f.box(x,-.13,z+.056,.145,.154,.381,strap);
 f.beam([x,-.093,z+.067],[x,-.429,z+.379],.043,.041,strap);
 f.box(x,-.345,z+.35,.043,.602,.049,bond);
 f.rod([x,-.57,z+.255],[x,-.57,z+.39],.027,strap,6);
 for(const [h,d,r,m,top] of [[-.256,.061,.082,bond,.153],[-.195,.293,.135,light,.154],[.098,.17,.201,strap,.032],[-.14,.023,.152,bond,.156],[.057,.036,.169,bond,.17]]){
  f.rod([x,-.57,z+h],[x,-.57,z+h+d],r,m,6,top);
 }
 for(let j=0;j<6;j++){
  const a=tau*j/6;
  f.rod([x+.137*cos(a),-.57+.137*sin(a),z-.19],[x+.158*cos(a),-.57+.158*sin(a),z+.111],.012,strap,4);
 }
}


// Dress the three existing 1.42 m lights. The original cross mullions
// project through the new glazing. The two leaf shutters fit their jambs.
function lightFrame(f,s,j){
 const fine=f.level===2,close=f.level>0;
 f.panel(0,-.098,1.939,1.548,1.498,abyss);
 f.panel(0,-.112,1.992,1.379,1.393,pane);
 f.box(0,-.152,1.864,1.854,.148,.138,s.timber);
 f.box(0,-.139,3.414,1.907,.168,.152,s.trim);
 if(!close)return;
 band(f,0,1.957,1.522,1.509,-.157,s.trim,.089);
 f.box(0,-.162,3.555,1.932,.213,.062,s.timber);
 f.box(0,-.185,1.957,1.958,.169,.056,pale);
 for(const side of sides){
  const a=.976*side;
  f.box(a,-.163,1.968,.403,.086,1.472,s.shutter);
  if(!fine)continue;
  f.box(side*.339,-.148,2.016,.028,.042,1.338,lead);
  f.box(a,-.212,1.995,.327,.022,1.42,s.trim);
  if((s.trade+j)%2){
   for(let i=0;i<8;i++){
    const z=2.06+.166*i;
    f.face([[a-.157,-.224,z+.14],[a+.157,-.224,z+.14],[a+.157,-.25,z],[a-.157,-.25,z]],s.shutter);
   }
  }else{
   for(let i=-1;i<=1;i++)f.panel(a+.108*i,-.229,2.012,.098,1.384,s.shutter);
   f.beam([a-side*.141,-.235,2.145],[a+side*.141,-.235,3.229],.04,.054,s.trim);
  }
  for(const z of [2.067,3.206]){
   f.box(a,-.244,z,.378,.033,.092,s.trim);
   f.box(a-side*.148,-.252,z+.007,.293,.038,.068,strap);
   medal(f,a-side*.063,-.276,z+.046,.026,stud,6);
  }
  f.beam([side*.705,-.043,1.611],[side*.705,-.209,1.878],.137,.105,s.trim);
  f.box(side*.705,-.126,1.807,.187,.253,.089,s.timber);
  f.box(side*.641,-.185,2.029,.024,.041,1.296,pale);
 }
 if(!fine)return;
 const choose=(s.index+j+9)%3;
 for(const dx of [-.493,-.166,.166,.493]){
  f.panel(dx,-.144,3.102,.296,.25,choose===2?[ 'glass','#4f767b']:['jewel',s.trade===2?'#686333':'#35555b']);
  medal(f,dx,-.158,3.227,.059,stud,4);
 }
 f.box(0,-.177,3.055,1.345,.04,.044,s.timber);
 f.box(0,-.177,2.684,1.345,.047,.047,s.timber);
 if(choose===1){
   // A narrow airing rack under the window, with bunches of drying herbs.
   f.box(0,-.227,1.704,1.363,.043,.053,root);
   const leaf=[['leaves','#374927'],['leaves','#5a693a'],['leaves','#4a582f']];
   const dried=[['leaves','#a6742c'],['leaves','#6a5377'],['leaves','#897030']][s.index%3];
   const tips=[['leaves','#c09d43'],['leaves','#967ba5'],['leaves','#b69346']][s.index%3];
   for(let i=-1;i<=1;i++){
    const x=i*.33+.023*cos(s.index+i),top=1.604+.032*sin(i+s.index);
    f.panel(x,-.247,top-.06,.026,1.726-top+.06,cord);
    for(let q=-2;q<=2;q++){
     const h=1.294+.044*cos(2*i+q)+.032*sin(s.index+i),dx=.047*q+.027*cos(i+q);
     const v=-.228-.008*(q+2),stem=t=>[x+dx*t,v,top+(h-top)*t];
     f.face([[x-.006,v,top+.04],[x+.005,v,top+.04],[x+dx+.007,v,h],[x+dx-.006,v,h]],leaf[2]);
     for(const sign of sides){
      const t=.35+.21*sign+.088*sin(2*i+q),b=stem(t);
      f.face([b,[b[0]+sign*.029,v-.009,b[2]-.059],[b[0]+sign*.061+dx*.24,v-.001,b[2]-.15],
          [b[0]+dx*.21,v+.009,b[2]-.074]],leaf[(q+2+i+2)%3]);
     }
     const tip=(u,d)=>[x+dx+u-dx*d*2,v-.003,h+d];
     f.face([tip(0,.081),tip(-.028,.021),tip(.003,-.046),tip(.023,.009)],dried);
     f.face([tip(-.012,.036),tip(.019,.021),tip(.004,-.029),[x+dx-.018,v-.011,h+.009]],tips);
    }
    f.box(x,-.241,top-.031,.098,.046,.041,cord);
   }
 }
}

function sidewall(f,s){
 // Side wall plane in the model is x = ±4.245. The original stone
 // footing projects by 19 cm, leaving room for an actual bevel.
 f.panel(0,-.014,.617,14.507,3.903,s.wall);
 f.panel(0,-.205,-1.076,14.877,1.773,stone);
 f.box(0,-.149,.658,14.901,.171,.107,chalk);
 f.box(0,-.104,.754,14.565,.158,.207,s.trim);
 f.box(0,-.081,3.791,14.516,.178,.202,s.trim);
 f.box(0,-.113,4.014,15.15,.251,.223,s.timber);
 for(let j=-1;j<=1;j++)lightFrame(f.frame(j*4.623,0),s,j);
 for(const j of sides){
  f.box(j*7.119,-.107,.68,.267,.218,3.541,s.trim);
  f.box(j*2.246,-.093,.839,.226,.179,3.158,s.trim);
 }
 if(f.level===0)return;
 f.box(0,-.124,1.675,14.451,.096,.117,s.timber);
 for(let j=-1;j<=1;j++){
  const a=j*4.623;
  for(const sign of sides){
   const x=a+sign*(1.711+.039*Math.abs(j));
   // Window posts carry the load against the lower sill and upper wall plate.
   // Fit the knee to that stile, clear of the two folded shutter leaves.
   f.box(a+sign*.738,-.079,1.729,.128,.132,2.118,s.door);
   f.beam([x+sign*.462,-.099,3.817],[a+sign*.738,-.099,2.317],.113,.127,s.timber);
   f.beam([x+sign*.415,-.104,.947],[a+sign*.286,-.104,1.676],.121,.107,s.trim);
   if(f.level===2){
    for(const level of [1.143,3.734]){
     f.box(x+sign*.476,-.157,level-.068,.222,.079,.143,s.trim);
     medal(f,x+sign*.476,-.205,level,.036,bond,8);
    }
   }
  }
  if(s.trade===1)f.box(a,-.074,.91,.14,.134,.805,s.timber);
 }
 if(f.level===2){
  // Dressed stone at the corners, white mortar and a drip under the sill.
  for(const sign of sides)for(let j=0;j<4;j++){
    const w=(j%2?.629:.394);
    f.box(sign*(7.408-w*.5),-.178,-.493+j*.248,w,.101,.227,j%2?dark:stone);
  }
  f.panel(0,-.194,.761,14.56,.019,pale);
 }
}

function cartDoor(f,s){
 // The stone cellar runs behind the old gate. A projecting kickboard
 // closes the last 67 cm all the way to the actual sloping threshold.
 const fine=f.level===2;
 f.panel(0,-.042,.571,8.512,3.936,s.wall);
 for(const j of sides){
  f.panel(3.252*j,-.205,-.991,2.352,1.702,stone);
  f.box(3.249*j,-.116,.68,2.349,.22,.091,chalk);
  f.box(j*4.184,-.116,.742,.224,.213,3.591,s.trim);
  f.box(j*3.18,-.081,.744,2.118,.147,.183,s.trim);
  f.box(j*2.098,-.11,-.55,.23,.206,4.199,s.trim);
  f.box(j*2.104,-.143,.274,.328,.141,.578,dark);
  f.beam([j*4.131,-.104,3.96],[j*2.181,-.104,2.547],.14,.12,s.trim);
  f.beam([j*4.1,-.105,1.012],[j*3.163,-.105,1.862],.139,.119,s.timber);
  f.box(j*3.154,-.092,.891,.139,.128,3.145,s.door);
 }
 f.panel(0,-.178,.65,.051,2.688,abyss);
 f.box(0,-.104,3.451,4.972,.224,.249,s.trim);
 f.box(0,-.152,3.694,5.224,.273,.096,s.timber);
 f.box(0,-.104,4.016,8.79,.228,.329,s.trim);
 f.panel(0,-.196,-.592,4.108,1.39,abyss);
 const base=side=>max(-.541,f.g(side*1.24,-.216));
 for(const j of sides){
  f.panel(j*.989,-.174,.688,1.932,2.721,aged);
  const foot=base(j);
  for(let k=0;k<(f.level===0?1:8);k++){
   const n=f.level===0?1:8,b=1.933/n,x=j*(.025+b*(k+.5));
   const mat=k%3===0?s.daywood:k%3===1?root:s.door;
   f.panel(x,-.183,.679,b-.012,2.69,mat);
   f.panel(x,-.208,foot-.29,b-.012,1.043-foot,mat);
  }
  f.box(j*.993,-.191,.69,1.965,.083,.161,s.trim);
  f.box(j*.994,-.172,3.214,1.963,.106,.192,s.trim);
  if(f.level===0)continue;
  f.beam([j*.14,-.201,.824],[j*1.855,-.201,3.22],.045,.153,s.trim);
  f.box(j*.08,-.183,.802,.107,.075,2.51,s.trim);
  for(const z of [.967,2.869]){
   // Flat wrought straps flare into lozenge finials.
   const w=z>2.?1.04:1.386;
   const P=(a,b)=>[j*(2.105-a),-.226,z+b];
   f.face([P(0,-.079),P(0,.079),P(w*.79,.047),P(w*.911,.09),P(w,0),P(w*.911,-.09),P(w*.79,-.047)],strap);
   f.rod([j*1.991,-.218,z-.141],[j*1.991,-.218,z+.145],.042,bond,8);
   if(fine)for(const dx of [.244,.496,.789])medal(f,j*(2.105-w*dx),-.235,z,.033,stud,7);
  }
  const u=j*.235;
  f.box(u,-.194,1.232,.149,.035,.524,strap);
  medal(f,u,-.216,1.643,.128,bond,12);
  if(fine){
   hoop(f,u,-.243,1.513,.131,.024,strap,20);
   f.rod([u,-.188,1.638],[u,-.249,1.638],.047,stud);
   medal(f,u,-.216,1.312,.039,stud,8);
   f.panel(j*.918,-.191,3.091,1.647,.018,pale);
  }
 }
 if(fine){
   f.box(0,-.231,1.134,.926,.037,.076,bond);
   for(const x of [-.362,.362])f.box(x,-.24,1.081,.066,.053,.181,strap);
   for(const side of sides)for(let k=0;k<5;k++)medal(f,side*(.229+.386*k),-.239,.766,.026,stud,6);
 }
}


// A shallow tiled hood protects the loaded door without taking up any of
// the forecourt. Its braces meet the outer lintel, not the plaster behind it.
function hood(f,s,useMark){
 const fine=f.level===2;
 const point=(x,v,h=0)=>[x,-v,3.932-.351*v+h];
 f.box(0,-.631,3.499,5.138,.137,.143,s.trim);
 f.face([point(-2.649,.117),point(2.649,.117),point(2.649,.826),point(-2.649,.826)],s.cap);
 f.box(0,-.805,3.566,5.311,.056,.096,s.lip);
 f.face([point(-2.642,.134,-.067),point(-2.642,.82,-.067),point(2.642,.82,-.067),point(2.642,.134,-.067)],s.timber);
 f.box(0,-.806,3.559,5.328,.073,.023,s.channel);
 for(const sign of sides){
  f.box(sign*2.074,-.218,3.398,.297,.194,.357,s.trim);
  f.beam([sign*2.069,-.175,2.998],[sign*2.069,-.636,3.585],.137,.15,s.trim);
  f.beam(point(sign*2.574,.164,-.098),point(sign*2.574,.817,-.098),.148,.169,s.trim);
  if(fine){
   f.box(sign*2.068,-.337,3.551,.191,.693,.112,s.trim);
   f.box(sign*2.068,-.665,3.417,.224,.161,.134,s.timber);
   medal(f,sign*2.068,-.757,3.476,.04,stud,8);
  }
 }
 if(fine){
  for(let j=-3;j<=3;j++){
   f.beam(point(j*.599,.144,-.089),point(j*.599,.804,-.089),.08,.098,s.trim);
   medal(f,j*.599,-.704,3.554,.029,bond,8);
  }
  for(let j=-8;j<=8;j++){
   const x=j*.309;
   f.face([point(x-.149,.412,.032),point(x+.149,.412,.032),point(x+.149,.84,.029),point(x-.149,.84,.029)],s.tiling);
   f.face([point(x-.149,.84,.029),point(x+.149,.84,.029),point(x+.149,.84,-.021),point(x-.149,.84,-.021)],s.lip);
  }
 }
 if(useMark){
   f.rod([0,-.911,3.581],[0,-.819,3.581],.301,s.trim,16);
   sheaf(f,0,-.917,3.581,.291,s);
 }
}

// Each trade airs and lights the upper floor differently. A round leaded
// light is set behind the radial spokes on the sunny side of the flour barns.
function loftLight(f,s,front){
 const fine=f.level===2;
 if(s.trade===1&&(!s.hoist||!front)){
   const z=5.651;
   f.rod([0,-.183,z],[0,-.294,z],.79,s.trim,20);
   medal(f,0,-.299,z,.656,['jewel','#305d69'],20);
   if(f.level===0)return;
   arc(f,0,-.316,z,.686,.047,bond,20);
   for(let n=0;n<12;n++){
    const a=tau*n/12,x=.647*cos(a),h=.647*sin(a);
    f.beam([x*.25,-.324,z+h*.25],[x,-.324,z+h],.047,.036,n%2?s.trim:s.timber);
    if(fine&&n%2===1)medal(f,x*.779,-.331,z+h*.779,.048,grain,4,a);
   }
   medal(f,0,-.338,z,.228,s.trim,16);
   medal(f,0,-.353,z,.142,stud,12);
   if(fine){
    hoop(f,0,-.324,z,.73,.033,s.door,20);
    arc(f,0,-.357,z,.191,.029,grain,16);
   }
   return;
 }
 const drying=s.trade===2||s.index===6;
 const w=drying?1.94:1.386,half=(w-.245)/2;
 f.box(0,-.133,4.897,w,.182,1.448,abyss);
 f.panel(0,-.238,5.044,2*half,1.153,drying?abyss:pane);
 band(f,0,4.964,w,1.331,-.309,s.trim,.126);
 f.box(0,-.272,6.301,w+.211,.417,.109,s.trim);
 f.box(0,-.252,4.875,w+.265,.366,.173,s.trim);
 if(f.level===0)return;
 if(drying){
   for(let k=0;k<7;k++){
    const a=5.042+.162*k;
    f.face([[-half,-.244,a+.151],[half,-.244,a+.151],[half,-.406,a],[-half,-.406,a]],s.shutter);
    if(fine)f.box(0,-.396,a-.021,half*2,.025,.032,k%2?s.trim:s.timber);
   }
   f.box(0,-.371,5.047,.103,.123,1.199,s.trim);
   for(const sign of sides)f.box(sign*(half+.053),-.362,5.031,.127,.161,1.218,s.trim);
 }else{
   f.box(0,-.291,5.049,.072,.071,1.132,s.trim);
   f.box(0,-.291,5.654,1.133,.071,.061,s.trim);
   for(const side of sides){
    f.box(side*.959,-.286,5.04,.452,.076,1.156,s.shutter);
    if(fine){
     for(const z of [5.161,5.948])f.box(side*.963,-.349,z,.477,.06,.066,strap);
     for(const off of [-.093,.093])f.panel(side*.959+off,-.33,5.124,.026,.982,s.trim);
    }
   }
 }
}

function loft(f,s,front){
 const fine=f.level===2;
 // Exposed post, tie and two purlin returns carry the projecting gable.
 f.face([[-4.266,-.204,4.311],[4.266,-.204,4.311],[0,-.204,7.779]],s.door);
 f.box(0,-.189,4.358,8.824,.217,.186,s.trim);
 loftLight(f,s,front);
 for(const j of sides){
  f.beam([j*.514,-.24,4.482],[j*2.164,-.24,5.879],.099,.153,s.trim);
  f.box(j*2.127,-.201,4.459,.182,.206,1.536,s.trim);
  f.beam([j*.087,-.229,7.646],[j*4.286,-.229,4.551],.197,.212,s.trim);
  f.beam([j*3.238,-.212,4.507],[j*2.073,-.212,5.459],.132,.177,s.trim);
 }
 if(f.level>0){
  for(let j=-6;j<=6;j++){
   if(Math.abs(j)===3||j===0)continue;
   const h=3.113-Math.abs(j)*.454;
   f.box(j*.596,-.205,4.43,.059,.071,h,s.trim);
  }
  f.box(0,-.245,6.244,.193,.166,1.421,s.trim);
  for(let k=-3;k<=3;k++)medal(f,1.233*k,-.312,4.446,.048,stud,8);
  if(front&&s.hoist){
   f.box(0,-.592,6.709,.224,1.228,.217,s.trim);
   for(const j of [-1,1])f.beam([j*.65,-.144,6.39],[j*.082,-.94,6.747],.105,.107,s.trim);
   f.box(0,-1.133,6.676,.266,.14,.28,bond);
   for(const j of sides){
    f.box(j*.115,-1.063,6.397,.048,.174,.408,strap);
    f.beam([j*.659,-.218,4.433],[j*.659,-.834,4.874],.108,.124,s.trim);
   }
   f.box(0,-.553,4.807,1.651,.652,.126,s.trim);
   f.box(0,-.869,4.889,1.686,.056,.072,bond);
   f.rod([-.092,-1.063,6.469],[.092,-1.063,6.469],.176,bond,12);
   if(fine){
    f.rod([-.159,-1.063,6.469],[.159,-1.063,6.469],.067,strap,8);
    f.rod([0,-.922,6.504],[-.691,-.536,4.996],.023,cord,5);
    f.box(-.69,-.536,4.905,.068,.071,.167,strap);
    f.box(-.69,-.536,5.036,.206,.068,.041,strap);
    f.rod([0,-1.214,6.514],[0,-1.217,5.173],.026,cord,6);
    hoop(f,0,-1.217,5.124,.089,.026,strap);
    for(let j=0;j<3;j++)hoop(f,.016*(j-1),-1.192-.026*j,4.889,.22,.021,cord,14);
   }
  }else{
   f.box(0,-.272,6.609,.649,.232,.612,s.trim);
   sheaf(f,0,-.391,6.901,.322,s);
  }
  hood(f,s,front&&s.hoist);
  if(fine){
    // The lamps stay above a tall walker's head even on the smallest barn.
    const x=front?-3.118:3.141;
    const h=max(3.174,2.268/f.scale+f.g(x,-.552));
    lamp(f,x,h);
  }
 }
 // Double-layer bargeboards protect the old cut ends on the gables.
 for(const j of sides){
  f.beam([0,-.851,8.088],[j*5.097,-.851,4.299],.118,.276,s.trim);
  f.beam([0,-.868,8.228],[j*5.109,-.868,4.427],.161,.096,s.cap);
  if(f.level>0){
   // The underside is boarding and exposed rafter ends, separate from the tiling above.
   const under=(x,d,h=0)=>[j*x,-d,7.619-.744*x+h];
   f.face([under(0,.122),under(4.944,.122),under(4.944,.819),under(0,.819)],s.timber);
   f.beam(under(0,.824,.105),under(4.988,.824,.105),.124,.219,s.trim);
   f.beam([0,-.923,8.002],[j*5.099,-.923,4.218],.053,.048,s.timber);
   if(fine)for(let k=0;k<6;k++){
    const x=.348+k*.834;
    f.box(j*x,-.492,7.536-.744*x,.129,.617,.186,s.trim);
    f.box(j*x,-.806,7.534-.744*x,.136,.085,.128,s.timber);
   }
   for(let l=1;l<=7;l++){
    const x=l*.656;
    medal(f,j*x,-.932,8.102-.744*x,.038,bond,7);
   }
  }
 }
}

function ridge(f,s){
 const slope=3.675/4.94;
 const fine=f.level===2;
 const z=u=>8.202-u*slope;
 for(const sign of sides){
  f.box(sign*4.92,0,4.001,.217,16.16,.212,s.trim);
  if(f.level>0){
   // Short overhanging courses expose the lips of the field tile.
   for(let i=0;i<15;i++){
    const u=.078+i*.329,v=u+.351;
    const face=sign*u,edge=sign*v;
    f.face([[face,-8.074,z(u)],[face,8.074,z(u)],[edge,8.074,z(v)+.036],[edge,-8.074,z(v)+.036]],i%3===2?s.cap:s.tiling);
    f.face([[edge,-8.074,z(v)+.036],[edge,8.074,z(v)+.036],[edge,8.074,z(v)-.023],[edge,-8.074,z(v)-.023]],s.lip);
   }
   f.box(sign*4.982,0,4.138,.148,16.326,.169,s.channel);
   f.box(sign*5.043,0,4.296,.051,16.412,.048,s.channel);
   for(let i=-7;i<=7;i++){
    const y=i*1.064;
    f.beam([sign*4.232,y,4.383],[sign*4.929,y,3.978],.119,.131,s.timber);
    if(fine){
     f.box(sign*5.032,y,4.093,.108,.051,.248,bond);
     f.box(sign*4.841,y,3.939,.318,.11,.118,s.timber);
    }
   }
   for(const y of [-7.031,-2.253,2.253,7.031]){
     f.beam([sign*4.306,y,3.361],[sign*4.866,y,4.033],.127,.181,s.trim);
     f.box(sign*4.347,y,3.222,.212,.268,.322,s.trim);
   }
   if(fine){
    const y=sign*6.92;
    f.rod([sign*4.99,y,4.162],[sign*4.426,y,3.691],.075,s.channel,8);
    f.rod([sign*4.411,y,3.748],[sign*4.411,y,.398],.078,s.channel,9);
    for(const h of [.763,1.908,3.237,3.691])f.rod([sign*4.411,y,h],[sign*4.411,y,h+.085],.096,bond,9);
   }
  }
 }
 if(f.level===2){
   for(let j=0;j<29;j++){
    const y=-8.139+j*.559;
    f.rod([0,y,8.045],[0,y+.605,8.045],.29,j%3===1?s.cap:s.tiling,10,.257);
   }
 }
 // Chimney shoulder, stepped brickwork and two flared chimney pots.
 const q=f.frame(1.679,4.634,0);
 q.box(0,0,8.272,1.153,1.04,.218,s.lip);
 q.box(0,0,8.874,1.412,1.259,.132,chalk);
 if(f.level>0){
  for(let j=0;j<4;j++)q.box(0,0,7.335+j*.235,1.074,1.001,.214,j%2?s.lip:stone);
  for(const a of sides){
   q.rod([a*.28,0,8.99],[a*.28,0,9.415],.208,s.cap,10,.154);
   q.rod([a*.28,0,9.37],[a*.28,0,9.486],.197,s.lip,10);
   q.rod([a*.28,0,9.487],[a*.28,0,9.49],.115,abyss,10);
  }
 }
}

export const farmsteads=homesteads.filter(site=>!site[5]).map(([x,y,c,s,k],index)=>{
 const [name,wall,shutter,roof,oak,trim,trade,hoist]=styles[index];
 const fired=[0,4,5,6,7,8].includes(index);
 const style={index,trade,hoist,wall:paint('plaster',wall),shutter:paint('walnut',shutter),
   timber:paint('oak',oak),door:paint('cedar',oak),daywood:paint('cedar',oak+0xa0907),trim:paint('walnut',trim),
   cap:paint(fired?'tile':'slate',roof),tiling:paint(fired?'roof':'shingle',roof),
   lip:paint(fired?'brick':'slate',fired?0x753927:0x3c454d),channel:fired?patina:copper};
 return {id:'field_barn_'+Math.round(x)+'_'+Math.round(y),name,x,y,yaw:-Math.atan2(s,c),radius:11.05*k,
  build(kit){
   if(!kit.mark)return; // footprint-only pass; collision stays in field-houses.js
   const f=local(kit,k);
   for(const j of sides){
    const end=f.frame(0,7.24*j,0,j===1?PI:0);
    cartDoor(end,style);
    loft(end,style,j<0);
    sidewall(f.frame(j*4.245,0,0,-j*PI/2),style);
   }
   ridge(f,style);
  }
 };
});

