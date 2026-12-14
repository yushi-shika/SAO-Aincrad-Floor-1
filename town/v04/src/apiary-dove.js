// The mill-side window faces the centre of the turning sails. The footpath
// continues through the two principal arches; a third opens onto the grass.
import {tau,lod,hash,pick,turned,ring,stone,briar,finial,pot,slab,seal,
 bone,sugar,ochre,lime,dark,heart,stave,darkest,green,salt,sky,gold,bronze,honey,slate,mortar,claret,white,wall,clay} from './apiary-kit.js';
import {pollen} from './apiary-blooms.js';
const {PI,sin,cos,tan,min,max,hypot}=Math;
const axis=PI/8,apothem=3.557,side=apothem*tan(axis),radius=apothem/cos(axis);
const ink=['slate','#272e34'],blue=['shingle','#34535b'],vin=['red','#9e3933'],cream=['lime','#eed5ad'];
const roofs=[['shingle','#29505a'],['shingle','#3e6b6f'],['shingle','#294652'],['shingle','#36535c'],['shingle','#386066']];
const brick=[['brick','#ae6840'],['brick','#bd7350'],['brick','#c48857'],['brick','#995338'],['brick','#a96148']];
function column(k,j){
 const a=(2*j+1)*axis,x=-sin(a)*radius,y=-cos(a)*radius;
 const f=k.frame(x,y,0,a),b=f.g(0,0)-.159;
 f.block(0,0,.807,.807);
 if(!k.detail){f.post(0,0,b,4.16-b,.426,bone,6,.391);return}
 stone(f,0,0,b,.791,.792,.668-b,mortar,.034);
 stone(f,0,0,.612,.805,.802,.117,bone,.031);
 stone(f,0,0,.725,.791,.791,.083,pick(wall,j),.014);
 const n=lod(k,6,8,12);
 if(k.detail===1){
  f.post(0,0,.802,1.55,.432,lime,n,.36);
  f.box(0,0,2.326,.779,.82,.239,bone);
 }else{
  turned(f,0,0,0,[[.802,.407],[.857,.408,ochre],[.896,.37,sugar],[.937,.403,bone],[.99,.353,cream],
   [1.04,.338,sugar],[1.102,.354,ochre],[1.158,.349,bone],[2.099,.306,bone],[2.127,.335,bronze],
   [2.164,.347,gold],[2.179,.321,green],[2.273,.376,bone],[2.351,.418,sugar]],n);
  for(let t=0;t<8;t++){
   const angle=t*PI/4;
   f.rod([.329*sin(angle),.329*cos(angle),1.113],[.294*sin(angle),.294*cos(angle),2.149],.036,bone,5,.021);
  }
  stone(f,0,0,2.334,.803,.803,.149,lime,.02);
  stone(f,0,0,2.466,.882,.842,.087,sugar,.016);
  for(let s of [-1,1]){
   f.rod([s*.274,-.371,2.38],[s*.274,-.45,2.38],.078,ochre,9,.052);
   f.ellipsoid(s*.274,-.446,2.38,.042,.031,.042,gold,7,3);
  }
 }
 f.post(0,0,2.528,1.649,.444,pick(wall,j*48),8,.416);
}
function arch(k,j){
 const raised=j===0||j===4,keystone=j===7;
 const r=1.164,z=2.521,n=lod(k,4,9,15);
 const w=.26;
 for(let i=0;i<n;i++){
  const a=i*PI/n,b=(i+1)*PI/n,y=4.168;
  const p=t=>[r*cos(t),z+r*sin(t)];
  slab(k,[p(a),p(b),[r*cos(b),y],[r*cos(a),y]],0,.491,cream);
 }
 if(!k.detail)return;
 const finish=i=>(i===(n>>1)?ochre:raised&&i%2?pick(brick,j+7*i):pick(wall,17*i+7*j));
 ring(k,0,0,z,r-.029,w,.692,finish,n,0,PI,.0026);
 if(k.detail===2){
  for(const s of [-1,1]){
   ring(k,0,.358*s,z,r-.017,.041,.036,sugar,n,0,PI);
   ring(k,0,.364*s,z,r+.202,.032,.042,raised?gold:bone,n,0,PI);
   const f=k.frame(0,.375*s,0,s===1?PI:0);
   slab(f,[[-.112,z+1.072],[.112,z+1.072],[.183,z+1.519],[-.183,z+1.519]],0,.119,bone);
   seal(f,0,-.083,z+1.313,.123,keystone?blue:raised?claret:green,false);
   if(s===1)continue;
   for(const t of [-1,1]){
    const a=f.frame(t*1.125,0,3.719);
    a.rod([0,.159,0],[0,.023,0],.217,mortar,8,.193);
    a.rod([0,.06,0],[0,.013,0],.158,green,8,.159);
    for(let h=0;h<5;h++){
     const d=h*tau/5+.121;
     a.ellipsoid(.092*sin(d),.005,.092*cos(d),.045,.033,.037,gold,6,3);
    }
    a.ellipsoid(0,0,0,.042,.032,.042,sugar,6,3);
   }
  }
 }
 // Two solid returns act as windbreaks. Retain a broad square shelf on
 // the inside; the transfer baskets rest at either side of the doorway.
 if(j!==1&&j!==5)return;
 k.box(0,0,-.821,side*2,.436,4.523,['plaster','#c18a59']);
 if(k.detail===2){
  for(const s of [-1,1]){
   k.box(.946*s,.256,.43,.094,.13,2.329,heart);
   for(let h=0;h<4;h++)k.box(.946*s,.334,.826+.526*h,.112,.036,.129,bronze);
  }
  for(let h=0;h<5;h++)k.box(0,.407,.648+h*.441,2.034,.461,.086,heart);
  for(let z=0;z<3;z++)for(let i=0;i<4;i++){
   const x=(i-1.5)*.46;
   if((i+z+j)%4===0)continue;
   const a=k.frame(x,.417,.733+z*.441);
   if((i+j*z)%5===1)pot(a,0,0,0,.149,.298,blue);
   else {
    turned(a,0,0,0,[[0,.122],[.043,.147,dark],[.18,.176,stave],[.207,.188,heart],[.22,.178,gold],[.221,.137,stave],[.141,.12,dark],[.137,0,darkest]],10);
    a.box(0,.162,.104,.091,.061,.044,cream);
   }
  }
 }else k.box(0,.37,.648,2.034,.406,1.864,dark);
}
function hatch(k,j){
 const x=j===0?1:-1;
 const frame=k.frame(x*.17,0,0,-.08*x);
 if(!k.detail)return;
 for(const t of [-1,1]){
  frame.box(t*.455,0,0,.085,.098,1.198,heart);
  frame.box(t*.449,-.071,.098,.026,.047,.953,gold);
 }
 frame.box(0,.06,.035,.866,.104,1.14,darkest);
 frame.box(0,-.066,.1,.82,.171,.096,bone);
 frame.box(0,-.066,1.122,.993,.182,.085,heart);
 if(k.detail===2){
  for(let h=0;h<7;h++){
   const f=(h-3)*.116;
   frame.beam([f-.042,.004,.149],[f+.042,-.033,1.112],.029,.036,salt);
  }
  for(const t of [-1,1])frame.box(t*.319,-.048,.647,.026,.036,.964,bronze);
  frame.box(0,-.062,.531,.868,.061,.071,bronze);
 }
}

const plumage=[['linen','#f1e5c6'],['slate','#8b999c'],['linen','#cfcbc0'],['slate','#a4b5b9']];
function dove(k,x,y,z,a,n){
 if(k.detail<2)return;
 const animalStart=k.mark?.();
 const b=k.frame(x,y,z,a),shade=plumage[n%4];
 const f=pick(plumage,n*19);
 const blink=n%3===0?.027:0;
 for(const s of [-1,1]){
  b.rod([s*.03,.042,.068],[s*.032,.064,.013],.008,bronze,4);
  b.rod([s*.03,.055,.012],[s*.032,.113,.004],.006,bronze,4);
 }
 b.ellipsoid(0,0,.123,.079,.135,.081,shade,9,5);
 for(let t of [-1,1]){
  b.ellipsoid(t*.056,-.027,.136,.035,.14,.056,f,7,4,.18*t);
  for(let i=0;i<2;i++)b.rod([t*.081,-.09+i*.031,.111],[t*.067,-.115+i*.033,.164],.009,ink,4);
 }
 b.ellipsoid(0,.081,.184,.055,.06,.084,green,8,4);
 b.ellipsoid(0,.103+blink,.247-blink,.048,.054,.046,shade,8,4);
 b.rod([0,.138+blink,.243-blink],[0,.202+blink,.226-blink],.018,bronze,6,0);
 for(let t of [-1,1])b.ellipsoid(t*.041,.12+blink,.255-blink,.008,.008,.008,ink,6,3);
 for(let i=-2;i<=2;i++)b.beam([i*.012,-.087,.117],[i*.023,-.238,.16],.032,.012,shade);
 k.mark?.({kind:'animal',start:animalStart,end:k.mark()});
}
function loft(f,j){
 f.box(0,0,4.106,side*2,.41,3.6,j%2===0?lime:cream);
 if(!f.detail)return;
 const front=j%4===0;
 f.box(0,-.224,4.473,2*side,.095,.104,ochre);
 for(const s of [-1,1]){
  f.box(s*(side-.123),-.256,4.368,.207,.192,3.28,heart);
  if(f.detail===2){
   f.box(s*(side-.123),-.357,4.588,.064,.044,2.997,stave);
   for(let i=0;i<5;i++){
    f.box(s*(side-.123),-.299,4.476+i*.692,.246,.21,.073,bronze);
    f.rod([s*(side-.123),-.37,4.511+i*.692],[s*(side-.123),-.422,4.511+i*.692],.026,gold,6);
   }
  }
 }
 if(front){
  f.rod([0,-.169,5.953],[0,-.281,5.953],1.167,dark,16);
  f.rod([0,-.22,5.953],[0,-.321,5.953],.946,green,16);
  ring(f,0,-.305,5.953,1.038,.092,.136,bone,lod(f,6,12,24));
  for(let i=0;i<8;i++){
   const a=tau*i/8;
   const pos=t=>[sin(a)*t,-.367,5.953+cos(a)*t];
   f.rod(pos(.19),pos(1.11),.034,bronze,5);
   if(f.detail===2){
    f.rod(pos(.863),pos(.996),.054,gold,6,.021);
    f.ellipsoid(...pos(1.061),.06,.04,.06,gold,7,4);
   }
  }
  seal(f,0,-.399,5.953,.421,claret);
  if(f.detail===2)for(let t=0;t<8;t++){
   const a=(t+.5)*PI*.25;
   ring(f,.68*sin(a),-.362,5.953+.68*cos(a),.188,.052,.092,gold,10);
  }
  f.box(0,-.326,4.626,2.517,.427,.108,heart);
  if(!j){dove(f,-.633,-.478,4.734,PI+.65,3);dove(f,-.237,-.476,4.734,PI-.87,0)}
 }else{
  // Projecting ledges below the holes catch both the sun and the birds.
  const n=j%2===0?3:2;
  for(let row=0;row<n;row++){
   const z=4.728+(n===2?1.19:.86)*row;
   const count=(j+row)%3===0?4:3;
   for(let a=0;a<count;a++){
    const x=(a-(count-1)*.5)*(count===4?.564:.683),w=count===4?.35:.42;
    f.box(x,-.224,z,w,.076,.397,ink);
    if(f.detail===2){
     f.rod([x,-.209,z+.362],[x,-.266,z+.362],w*.484,ink,10);
     ring(f,x,-.282,z+.357,w*.475,.073,.128,h=>pick(brick,h+row+3*a),7,0,PI,.0045);
     for(let s of [-1,1])f.box(x+s*(w*.475+.034),-.278,z,.074,.139,.36,pick(brick,s+row));
    }
    if((31*j+a*3+row)%8===0)dove(f,x,-.481,z+.003,PI+.22+.5*cos(j*31+a*14),a+j+row);
   }
   f.box(0,-.371,z-.067,2.4,.501,.084,stave);
   if(f.detail===2)for(let a of [-1,0,1]){
    f.beam([a*.925,-.311,z-.197],[a*.925,-.589,z-.059],.045,.073,heart);
    f.box(a*.925,-.577,z-.101,.091,.122,.11,dark);
   }
  }
  for(const s of [-1,1])f.beam([s*1.248,-.281,6.77],[s*.453,-.279,7.594],.143,.125,heart);
 }
 for(let x of [-1,-.5,0,.5,1]){
  f.beam([x,-.29,7.19],[x,-.781,7.732],.126,.159,heart);
  if(f.detail===2){
   f.box(x,-.356,7.163,.134,.216,.21,gold);
   f.box(x,-.469,7.227,.149,.026,.073,bronze);
  }
 }
}

function caphouse(k){
 const r=radius;
 turned(k,0,0,0,[[3.959,0],[3.959,r+.046,dark],[4.056,r+.148,bone],[4.141,r+.267,ochre],[4.183,r+.287,sugar],
  [4.232,r+.277,gold],[4.311,r+.277,green],[4.336,r+.221,bronze],[4.473,r+.058,bone]],8,axis);
 // Outer eaves, shallow concave first pitch, then tall copper-lapped lantern.
 const ribs=[[7.491,r+.059],[7.596,r+.231,cream],[7.642,4.375,heart],[7.731,4.727,dark],[7.829,4.792,bronze],
  [7.888,4.802,salt],[8.021,4.581,ink],[8.237,4.079,blue],[8.736,3.364,blue],[9.676,2.331,blue],[10.752,1.559,blue],[11.257,1.286,blue],
  [11.336,1.311,gold],[11.491,1.452,salt],[11.568,1.433,bronze],[11.621,1.198,bone]];
 turned(k,0,0,0,ribs,8,axis);
 if(k.detail)for(let i=0;i<8;i++){
  const a=axis+tau*i/8,u=sin(a),v=-cos(a);
  for(let j=6;j<12;j++){
   const [z,r0]=ribs[j-1],[top,r1]=ribs[j];
   k.rod([u*r0,v*r0,z],[u*r1,v*r1,top],.047,salt,6,.046);
   if(k.detail!==2)continue;
   const N=Math.ceil((top-z)/.162),a0=i*tau/8;
   const p=(f,b)=>{
    const w=f/N,h=(1.-w)*r0+w*r1+.031-.024*(f-Math.floor(f));
    return [h*(sin(a0)*cos(axis)+b*cos(a0)*sin(axis)),h*(-cos(a0)*cos(axis)+b*sin(a0)*sin(axis)),z+w*(top-z)];
   };
   for(let f=0;f<N;f++){
    const count=max(5,Math.floor((r0+r1)*1.553));
    for(let m=0;m<count;m++){
     const t0=m*2/count-1+.002,t1=(m+1)*2/count-1-.002;
     const a=p(f,t0),b=p(f,t1),c=p(f+.989,t1),d=p(f+.989,t0);
     k.face([a,b,c,d],pick(roofs,745*i+51*j+16.33*f+m));
     k.face([a,b,[b[0]*.983,b[1]*.983,b[2]-.03],[a[0]*.983,a[1]*.983,a[2]-.03]],ink);
    }
   }
  }
  finial(k,u*4.677,v*4.677,7.775,.078);
 }
 turned(k,0,0,0,[[11.524,0],[11.524,1.475,heart],[11.529,1.153,bone],[12.832,1.092,ink],[12.877,1.292,bone],[12.962,1.414,gold],[13.11,1.636,green],
    [13.251,1.34,salt],[13.706,.851,salt],[14.251,.416,green],[15.068,.123,green],[15.112,0,gold]],8,axis);
 if(k.detail)for(let j=0;j<8;j++){
  const a=j*PI/4;
  const f=k.frame(-1.051*sin(a),-1.051*cos(a),11.54,a);
  for(let s of [-1,1])f.post(s*.382,-.039,0,1.361,.076,bone,6,.053);
  ring(f,0,-.047,.776,.294,.096,.148,ochre,7,0,PI);
  if(k.detail===2){
   for(let i=0;i<5;i++)f.box(0,-.082,.187+i*.137,.696,.083,.077,stave);
   if(j%2===0)dove(f,-.157,-.179,.055,PI+.52,j%3);
  }
 }
 finial(k,0,0,15.012,.125);
 k.post(0,0,14.892,1.658,.03,bronze,7);
 const pennant=k.frame(0,0,16.42,-.389);
 slab(pennant,[[0,0],[1.192,-.23],[0,-.366]],0,.049,vin);
 if(k.detail)slab(pennant,[[0,-.076],[.72,-.201],[0,-.286]],-.027,.022,sugar);
}
function inside(k){
 if(!k.detail)return;
 const overhead=3.961;
 k.post(0,0,overhead-.12,.124,3.571,stave,8);
 for(let j=0;j<8;j++){
  const b=k.frame(0,0,0,j*PI/4);
  b.beam([0,0,3.771],[0,3.574,3.771],.168,.221,heart);
  if(k.detail===2){
   b.box(0,1.545,3.63,.065,2.47,.041,gold);
   b.box(.375,1.975,3.79,.033,1.807,.076,dark);
   for(let r of [.841,1.88,2.84]){
    const h=r*tan(axis);
    b.beam([0,r,3.8],[h,r,3.8],.097,.099,stave);
    b.beam([0,r,3.8],[-h,r,3.8],.097,.099,stave);
   }
  }
 }
 turned(k,0,0,0,[[3.866,.445],[3.682,.449,green],[3.622,.426,gold],[3.572,.294,sugar],[3.538,.287,bronze],[3.51,.091,green],[3.432,0,gold]],8,axis);
 // A brass scale for the grain keeper. The counter and a run of seed
 // shelves are on one side, clear of the spoke facing the actual mill.
 for(let j of [1,5]){
  const a=j*PI/4,f=k.frame(-apothem*sin(a),-apothem*cos(a),0,a);
  const u=j===1?-.742:.638;
  if(k.detail===2){
   for(let i=0;i<3;i++)f.box(0,.25,.362+i*.108,2.389,.223,.106,dark);
   f.box(.042,.366,.561,2.718,.624,.126,heart);
   f.box(0,.693,.618,2.665,.054,.022,gold);
   for(const s of [-1,1]){
    const h=f.g(s*.944,.397);
    f.box(s*.944,.391,h-.089,.175,.148,.68-h,heart);
   }
  }
  hatch(f.frame(0,-.362,.691),j);
  const b=f.frame(0,-.247,0,PI);
  if(j===1){
   for(let i of [-1,1])b.box(i*.799,-.09,.631,.071,.103,1.521,heart);
   b.box(0,-.096,1.979,1.878,.141,.175,stave);
   for(let d of [-.38,0,.38])b.rod([d,-.094,1.981],[d,-.31,1.981],.024,bronze,6);
   for(let i=0;i<5;i++){
    const t=-.733+i*.344;
    b.rod([t,-.102,2.046],[t,-.24,1.714],.012,white,5);
    b.ellipsoid(t,-.236,1.729,.039,.038,.084,honey,7,4);
   }
  }else seal(b,0,-.071,2.191,.584,green);
  for(let c of [-1,1]){
   const v=f.frame(1.12*c,-.354,0);
   v.beam([0,0,.418],[0,0,2.279],.116,.135,heart);
   v.beam([0,0,1.613],[-c*.294,0,2.11],.061,.076,stave);
  }
  if(j===5)pot(f,u,.748,f.g(u,.748)-.039,.377,.744,claret);
 }
}
export function rookery(k){
 for(let j=0;j<8;j++){
  column(k,j);
  const a=j*PI/4;
  const f=k.frame(-apothem*sin(a),-apothem*cos(a),0,a);
  if(j===1||j===5){
   f.block(0,.056,side*2,1.26);
   if(!k.detail)f.box(0,0,-.821,side*2,.436,4.521,ochre);
   if(j===5)f.circle(.638,.748,.393);
  }
  arch(f,j);loft(f,j);
 }
 caphouse(k);inside(k);
 if(k.detail){
  for(let t of [.5,3.5,5.5,6.5]){
   const a=t*PI/4,u=-sin(a),v=-cos(a),x=u*radius,y=v*radius;
   const f=k.frame(x,y,0,a);
   briar(f,[[0,-.54,f.g(0,-.54)-.06],[.174,-.51,.72],[-.074,-.466,1.153],[-.39,-.108,1.704],[-.393,.03,2.378],[-.318,.36,2.709],[-.573,.378,3.18]],jitter(t),t<4.);
   pollen(f,0,-.598,jitter(t),.617,.231,t>4?.872:1.163,7,t>4?1:0);
  }
 }
}
function jitter(t){return 131+17*t;}

