// A windthrow across the line of travel. The bole hangs in the fork of
// a second tree. Its underside, even the old cut stubs, clears the walker.
// New wood is rising from the spongy top of the log, outside the root plate.
import {seed,pick,line,full,join,fan,wood,cord,mix,seat,rind,pale,split,crease,leafColors} from './woodlot-grain.js';
import {leaf,spray,roots,conk} from './woodlot-buds.js';

const {sin,cos,max,PI}=Math;
const ancient=['#6d5040','#765043','#674c3a','#554133','#84624c','#80634f','#564338'].map(s=>['cedar',s]);
const drift=ancient.map(([,t])=>['wood',t]);
const clay=['#644631','#694c38','#5c4436','#795837','#503b2e'].map(s=>['plaster',s]);
const moss=['#7e932e','#5e702b','#878e37','#627133','#6a7c32'].map(s=>['leaves',s]);
const fibre=['wood','#aa7142'],both=[-1,1];

function fern(k,x,y,z,r,key){
 if(k.detail!==2)return;
 for(let i=0;i<7;i++){
  const a=i*2.4+key,q=k.frame(x,y,z,a),l=r*(.714+.56*seed(i+key));
  const p=(t,u)=>[l*(t*.78+.16*t*t),u*l,l*(t*.57+.319*sin(t*3.61)+t*.27*sin(3*i+key))];
  const color=pick(leafColors,i+key);
  let prev=p(0,0);
  for(let j=1;j<=11;j++){
   const t=j/11,next=p(t,0);
   q.face([prev,[prev[0],.009*l,prev[2]],p(t,.006),next],moss[1]);
   const w=(1.074-t)*.102+.045*sin(PI*t);
   if(j>2)for(const s of both){
    const tip=p(t+.07,w*s*1.22);
    tip[2]+=.013+.017*sin(j+key);
    q.face([p(t-.029,0),p(t-.007,s*w*.88),tip,p(t+.048,0)],color);
   }
   prev=next;
  }
 }
}
// The roots that turned with the soil are easiest to see in silhouette
// from the path. They pass around the rim, then back through the clod.
function lacing(k,h){
 const d=k.detail;
 const lines=[
  [[.62,-.11,h+.1,.304],[.48,-.587,h-.211,.211],[.293,-1.026,h-.466,.198],[-.14,-1.384,2.12,.163],
   [-.128,-1.574,1.664,.133],[-.292,-1.63,1.096,.091],[-.446,-1.511,.596,.057],[-.557,-1.688,.311,.023]],
  [[.091,-.42,h+.012,.231],[-.39,-.983,h-.041,.207],[-.639,-1.298,h-.39,.172],[-.828,-1.488,2.135,.124],
   [-.922,-1.387,1.781,.092],[-.862,-1.596,1.437,.041],[-.938,-1.616,1.31,.014]],
  [[.559,.108,h-.226,.241],[.642,-.435,h-.607,.213],[.527,-.764,1.627,.161],[.578,-.517,1.211,.128],
   [.569,-.611,.824,.074],[.454,-.797,.523,.063],[.523,-1.013,.126,.025]],
  [[.521,.167,h-.087,.234],[.606,.525,h-.715,.193],[.665,.482,1.911,.149],[.684,.834,1.329,.106],
   [.517,.842,.951,.089],[.401,.535,.576,.061],[.281,.306,.261,.043]],
  [[.494,.223,h+.332,.257],[.326,1.026,h-.181,.216],[.143,1.308,2.393,.189],[.079,1.501,1.897,.139],
   [-.197,1.486,1.612,.12],[-.104,1.635,.909,.092],[-.372,1.392,.34,.07]],
  [[-.272,.127,h+.063,.269],[-.591,.523,h-.028,.214],[-.586,1.209,h-.359,.176],[-.748,1.474,1.988,.127],
   [-.552,1.522,1.279,.083],[-.709,1.383,.943,.061],[-.771,1.602,.649,.023]],
  [[-.183,-.38,h+.113,.231],[-.817,-.604,h-.196,.206],[-.987,-.792,2.11,.164],[-1.074,-.662,1.631,.123],
   [-1.016,-.527,1.149,.085],[-1.124,-.343,.751,.058],[-1.076,-.249,.352,.037]],
  [[-.594,.037,h-.017,.296],[-.91,.485,h-.722,.177],[-.99,.629,1.795,.143],[-.964,.941,1.392,.105],
   [-1.037,1.287,.944,.072],[-1.117,1.381,.322,.035]]
 ];
 for(const [j,path] of lines.entries()){
  wood(k,path,d===2?9:5,33+j,{bark:ancient,furrows:6});
  if(d!==2)continue;
  const u=[1,-1,0,0,1,-1,0,0][j],v=[0,0,1,-1,0,0,1,-1][j];
  for(let i=0;i<4;i++){
   const key=173*j+i,[x,y,z]=mix(path[i+1],path[i+2],.15+.61*seed(key));
   const len=.28+.332*seed(88+key),s=(i%2?1:-1);
   const tip=(t,r)=>[x+u*s*(.281*t+.061*sin(5*t))+v*.077*sin(4*t),y+v*s*(.241*t+.09*sin(5*t))+u*.057*sin(4*t),z-len*t+.021*sin(6*t),r];
   const branch=[tip(0,.061),tip(.28,.038),tip(.61,.019),tip(.8,.012),tip(1,.005)];
   wood(k,branch,5,key,{bark:[fibre,rind[2],rind[0]]});
   const [a,b,c]=branch[1];
   if(i%2===0)k.ellipsoid(a,b,c-.057,.122,.119,.116,pick(clay,key),6,4,key);
   else k.rod(branch[1],[a+.104*u,b+.153*v,c-.192],.027,split,5,.004);
  }
 }
}
// Long roots have brought up a wall of soil. Radial ribs are partly
// visible on either side. Near the bottom they flatten against the ground.
function rootPlate(k,h){
 const d=k.detail,n=[8,16,38][d];
 k.block(-.163,0,1.428,2.86);
 k.circle(-.59,-1.382,.384);k.circle(-.32,1.312,.436);
 k.circle(.437,.226,.569);k.circle(-1.089,-.138,.492);k.circle(-1.114,1.403,.425);
 const face=(x,r,z)=>line(n,(a,i)=>{
  const dy=r*(1.217+.139*sin(3*a+1)+.13*seed(i)+.073*sin(12*a)),dz=r*(.64*h+.23*sin(5*a+.475)+.114*seed(i+3));
  return [x-.139*cos(a)+.15*seed(i+x),dy*sin(a),z+dz*cos(a)];
 });
 const back=face(-.864,.847,h*.567),outer=face(-.425,1,h*.512);
 const front=face(.276,.868,h*.554),boss=face(.486,.577,h*.702);
 const earth=i=>pick(clay,5*i);
 join(k,back,outer,earth);join(k,outer,front,earth);join(k,front,boss,earth);
 fan(k,boss,[.49,0,h],clay[3]);fan(k,back,[-1.09,0,h*.756],clay[0]);
 if(!d)return;
 lacing(k,h);
 for(let j=0;j<14;j++){
  const a=full*(j+.184*seed(j))/14,side=j%3===1?-1:1;
  const width=.117+.126*seed(j+8),reach=1.3+.723*seed(j*3);
  const centre=(t,r)=>{
   const u=a+.27*sin(t*4.1+j)*t,base=cos(u);
   const y=sin(u)*reach*t,x=side>0?.527-.289*t+.131*sin(2*t+j)*t:-.635-.418*t;
   const z=h*.888+t*(base>0?1.632:h*.98)*base-.327*t+.12*sin(3*j+t*2)*t;
   return [x,y,max(k.g(x,y)-.044,z),r*width];
  };
  const limb=[centre(0,1.24),centre(.337,1),centre(.638,.72),centre(.867,.384),centre(1.06,.111)];
  wood(k,limb,d===2?9:5,41+j,{bark:ancient,furrows:7});
  if(d!==2)continue;
  const [x,y,z]=limb[2];
  for(const s of both){
   const w=.323*seed(j+17*s)+.174;
   const path=[[x,y,z,width*.413],[x+.203*side,y+s*w,z+.34*cos(a),width*.241],
    [x+.214*side,y+1.43*s*w,z+.406*cos(a)-.145,width*.117],[x+.28*side,y+s*w*1.52,z+.398*cos(a)-.316,.009]];
   wood(k,path,5,3*j+s,{bark:[fibre,rind[1],rind[2]]});
  }
  for(let t=0;t<4;t++){
   const p=mix(limb[2],limb[3],seed(t+9*j)),r=.072+.113*seed(t+j+74);
   k.ellipsoid(p[0]-.054*side,p[1]+.08*sin(j*3+t),p[2]-.086,r*1.1,r,.811*r,
    t===3?['plaster','#8a7960']:pick(clay,j+t),7,4,a);
  }
 }
 // Settled pieces of the root plate lie at three different grades.
 for(const [x,y,r] of [[.389,.268,.531],[-.61,-1.261,.396],[-.283,1.33,.39],[-1.038,-.17,.436],[-1.114,1.403,.403]]){
  const z=k.g(x,y);
  k.ellipsoid(x,y,z+.113,r,r*.988,r*.89,clay[1],d===2?10:6,4,.27);
  if(d===2){
   for(let j=0;j<8;j++){
    const a=j*2.399;
    k.ellipsoid(x+r*.52*sin(a),y+r*.51*cos(a),z+r*.879,r*.384,r*.353,.119,pick(moss,j),7,4);
   }
   fern(k,x,y,z+.865*r,.604,x*3);
  }
 }
}

// A minute inhabitant of the cool side of the broken stem. The flat toes
// follow the slope of the bracket. The tail curls away towards the bark.
function salamander(k){
 const animalStart=k.mark?.();
 const back=['cast','#25282a'],gold=['cast','#eaa52e'],glint='#ecd892';
 const spine=[[-.102,-.015,.036,.027],[-.064,-.011,.031,.025],[-.032,-.003,.029,.03],
  [.012,.002,.027,.031],[.057,-.009,.026,.023],[.091,-.027,.023,.021],
  [.132,-.033,.019,.014],[.167,-.016,.018,.009],[.182,.011,.013,.006],[.177,.042,.016,.001]];
 cord(k,spine,.01,back,10);
 const head=k.frame(-.109,-.017,.042,-.244);
 head.ellipsoid(-.003,0,-.009,.041,.032,.016,gold,13,5);
 head.ellipsoid(0,0,0,.044,.036,.023,back,14,7);
 head.ellipsoid(-.016,0,.019,.009,.012,.004,gold,7,4);
 for(const s of both){
  head.ellipsoid(-.017,s*.025,.013,.01,.009,.01,back,9,5);
  head.ellipsoid(-.02,s*.031,.014,.006,.004,.006,gold,8,4);
  head.ellipsoid(-.021,s*.034,.014,.004,.002,.004,'#171513',7,4);
  head.ellipsoid(-.023,s*.035,.016,.0017,.001,.0017,glint,5,3);
  for(let i=1;i<7;i++){
   const [x,y,z,r]=spine[i];
   k.ellipsoid(x+s*.005,y+s*r*.564,z+r*.78,.013*seed(i+s)+.006,r*.34,r*.212,gold,8,4,i*.417);
   if(i<5)k.ellipsoid(x-.012,y+s*r*.956,z+.002,.005,.003,.004,gold,6,3);
  }
  for(const fore of [false,true]){
   const [x,y,z]=spine[fore?1:4],f=fore?-1:1;
   const a=[x-f*.018,y+s*.045,z-.01],b=[x+f*.014,y+s*.057,.003+s*.006];
   cord(k,[[x,y,z,.012],[...a,.009],[...b,.006]],.007,back,7);
   k.ellipsoid(...a,.008,.007,.007,gold,6,4);
   const n=fore?4:5;
   for(let j=0;j<n;j++){
    const theta=(j/(n-1)-.5)*1.85;
    k.rod(b,[b[0]+f*.018*sin(theta+.958),b[1]+s*.019*cos(theta+.906),b[2]-.004],.0026,back,4,.0014);
   }
  }
 }
 k.mark?.({kind:'animal',start:animalStart,end:k.mark()});
}
function support(k,h){
 const d=k.detail,n=[6,10,24][d];
 k.circle(0,0,.611);k.circle(-.036,-.475,.25);
 wood(k,[[.02,.024,-.209,.651],[0,0,.162,.521],[.057,-.048,.692,.418],
  [-.027,-.028,1.275,.339],[.104,.041,1.974,.322],[.068,.026,h-.294,.324]],n,94,{bark:ancient,furrows:48});
 for(const s of both){
  const path=[[.087,.031,1.844,.274],[.129,.217*s,h-.492,.226],
   [.069,.418*s,h-.048,.196],[.216*s,.576*s,h+(s>0?.563:.367),.119]];
  const top=wood(k,path,[5,8,16][d],44+s,{bark:ancient,furrows:21});
  if(d)ragged(k,top[top.length-1],s+7,.223);
 }
 if(!d)return;
 roots(k,.503,10,22);
 if(d!==2)return;
 for(const [x,y,z,a,r] of [[-.041,-.303,1.236,.021,.377],[.129,-.289,1.115,-.25,.269],
  [-.204,-.34,.963,.402,.167],[.093,-.401,.534,-.118,.244],[-.329,-.054,1.39,1.36,.132],
  [.056,.271,1.774,2.8,.213],[.041,.306,1.665,2.945,.172]]){
  conk(k,x,y,z,a,r,z*5);
 }
 salamander(k.frame(-.071,-.483,1.307,.183));
 // The new growth clings to the edge without covering the ledge.
 for(let j=0;j<11;j++){
  const a=j*2.4;
  k.ellipsoid(.446*cos(a),.468*sin(a),.168,.144,.114,.122,pick(moss,j),7,4,a);
 }
 fern(k,.391,-.241,.219,.461,15);
 fern(k,-.317,.329,.219,.593,14);
}
function ragged(k,section,key,l){
 // Splinters separate at the sapwood. They taper on the shaded inside too.
 const {ring,axis,center}=section;
 for(let i=0;i<ring.length;i++){
  const a=ring[i],b=ring[(i+1)%ring.length],h=l*(.068+seed(i*13+key));
  const tip=mix(a,b,.24+.55*seed(i+key)).map((v,t)=>v+h*axis[t]);
  const ta=mix(a,center,.34),tb=mix(b,center,.34);
  k.face([a,b,tip],pick(ancient,key+i));
  k.face([ta,tb,tip],i%2?pale:split);
  k.face([a,ta,tip],fibre);k.face([b,tb,tip],fibre);
 }
}

// A row of young trees can outlive the wood they put roots through.
function seedling(k,h,key){
 const d=k.detail;
 const p=(t,r)=>[.143*sin(4.1*t)-.124*t,.109*t+.02*sin(6*t),t*h,r];
 wood(k,[p(-.07,.069),p(.16,.042),p(.34,.031),p(.64,.025),p(1,.008)],d===2?9:4,key,{bark:[rind[1],rind[3],fibre]});
 const n=d===2?10:5;
 for(let i=0;i<n;i++){
  const a=2.39*i+key,t=.278+.72*(i+.5)/n,b=p(t),length=h*(.384-.277*t);
  const tip=[b[0]+length*cos(a),b[1]+length*sin(a),b[2]+.21+.13*sin(a)];
  spray(k,b,tip,key+i,false,i%4===0);
  if(d===2){
   const v=mix(b,tip,.621);
   spray(k,v,[v[0]+.19*cos(a+1.27),v[1]+.21*sin(a+1.27),v[2]+.161],key+i+17);
  }
 }
 if(d===2)for(const s of both){
  for(let j=0;j<4;j++){
   const x=.61*(seed(key+j+s)-.5);
   wood(k,[[0,0,0,.031],[x,.17*s,-.032,.022],[x*1.27,.304*s,-.16,.018],
    [x*1.3,.42*s,-.421,.011],[x*1.59,.389*s,-.551,.004]],6,key+j,{bark:[rind[1],fibre]});
  }
 }
}
function bole(k,h){
 const d=k.detail;
 const path=[[-3.934,.127,h+.064,.68],[-2.866,.117,h+.118,.506],[-1.726,.042,h+.069,.453],
  [-.506,-.052,h+.003,.408],[.734,.007,h-.057,.389],[2.183,.068,h-.104,.334],
  [3.228,.173,h-.142,.303],[4.476,.326,h-.231,.279],[5.863,.74,h-.326,.238],[6.557,.931,h-.279,.196]];
 const bands=wood(k,path,[6,12,30][d],8,{bark:drift,flute:1.38,furrows:54});
 const last=bands[bands.length-1];
 const boughs=[
  [[4.371,.297,h-.222,.213],[4.906,-.263,h+.15,.186],[5.217,-.574,h+.849,.139],
   [6.117,-1.076,h+1.314,.11],[6.436,-1.201,h+1.783,.056]],
  [[5.826,.722,h-.34,.159],[6.227,1.396,h-.288,.128],[6.571,1.932,h-.191,.068],[7.302,2.188,h-.099,.033]],
  [[-2.511,.102,h+.117,.186],[-2.345,-.342,h+.574,.149],[-2.433,-.521,h+.997,.087],[-2.396,-.744,h+1.241,.063]],
  [[1.149,.062,h-.142,.187],[1.643,-.612,h-.111,.134],[1.751,-.805,h-.305,.104]],
  [[-.247,.141,h-.037,.139],[-.163,.47,h+.114,.103],[.114,.641,h+.334,.074],[.196,.791,h+.764,.053]]
 ];
 for(let j=0;j<(d?boughs.length:3);j++){
  const limb=wood(k,boughs[j],[4,6,13][d],j+81,{bark:ancient,end:j===3?8:0,furrows:8});
  if(d&&j!==3)ragged(k,limb[limb.length-1],j+11,.189);
 }
 if(!d)return;
 ragged(k,last,14,.563);
 for(const b of [
  [[5.302,-.272,h+1.067,.051],[4.983,-.223,h+1.346,.043],[4.952,-.298,h+1.719,.029],[4.713,-.38,h+1.926,.017]],
  [[6.091,-1.068,h+1.316,.082],[6.628,-.943,h+1.389,.053],[7.128,-.844,h+1.777,.025],[7.431,-.611,h+1.761,.013]],
  [[6.658,-.96,h+1.399,.034],[6.883,-.862,h+1.357,.027],[7.209,-.984,h+1.462,.012]],
  [[6.423,-1.19,h+1.772,.042],[6.517,-1.372,h+2.136,.032],[6.448,-1.492,h+2.31,.019]],
  [[5.179,-.524,h+.749,.082],[5.36,-.278,h+1.18,.061],[5.383,-.296,h+1.858,.03]],
  [[-2.432,-.512,h+.923,.057],[-2.683,-.662,h+1.328,.033],[-2.967,-.704,h+1.509,.019]],
  [[6.229,1.394,h-.284,.086],[6.807,1.472,h-.352,.056],[7.723,1.523,h-.332,.027]]
 ])wood(k,b,d===2?8:4,31,{bark:ancient});
 for(let j=1;j<7;j++){
  const a=path[j],b=path[j+1],count=d===2?10:2;
  for(let i=0;i<count;i++){
   const t=(i+.28)/count,[x,y,z]=mix(a,b,t),r=a[3]*(1-t)+b[3]*t;
   const side=.941*sin(4*j+3*i),v=r*side,w=.023+.318*seed(j+3*i);
   k.ellipsoid(x,y+v,z+r*(.944-.572*side*side),.126+w*.676,r*(.31+.561*w),r*(.13+.48*w),pick(moss,j+i),d===2?8:5,d===2?4:2,.137*sin(i+j));
  }
 }
 seedling(k.frame(-1.38,.081,h+.512),1.33,73);
 seedling(k.frame(2.185,-.022,h+.227,-.437),.748,24);
 if(d!==2)return;
 for(let j=0;j<36;j++){
  const a=path[1+j%6],b=path[2+j%6],t=seed(j+11),r=a[3]*(1-t)+b[3]*t;
  const [x,y,z]=mix(a,b,t),s=j%2?1:-1,theta=.6+seed(j+25)*.8,rad=.035+.087*seed(j-13);
  k.ellipsoid(x,y+s*.956*r*sin(theta),z+.963*r*cos(theta),rad*1.6,rad*.811,rad*1.14,pick(moss,j+3),6,3,j);
 }
 for(const [x,y,z,s] of [[-2.896,.093,.616,.493],[-.509,-.097,.447,.454],[.743,.041,.339,.562],[3.986,.243,.103,.45]])fern(k,x,y,h+z,s,x);
 // Each trailing strand ends above the walking envelope even at its
 // lowest point. The hanging leaves are individually folded.
 for(let j=0;j<8;j++){
  const a=path[j+1],b=path[j+2],side=j%2?1:-1;
  const [x,y,z]=mix(a,b,.368),r=.64*a[3]+.36*b[3];
  const reach=(j>4?.663:.597)*(.367+.632*seed(10-j));
  const vine=[[x-.038,y,z+r*.882],[x+.038,y+side*r*.784,z+r*.821],[x,y+side*r*1.144,z+.343*r]];
  for(let i=0;i<7;i++){
   const t=i/6,p=[x+.063*sin(6*t+j),y+side*r*1.173+.034*sin(5*t+j),z+.231*r-t*reach];
   vine.push(p);
   leaf(k,p,i%2?.383:PI-.531,.099+.086*seed(i+7*j),-.849,j+i,false);
  }
  cord(k,vine,.01,crease,5);
 }
}
export function ledge(k){
 // Keep a clear span if the valley is regraded. Pick a single datum for
 // the suspended timber, then find the two feet on the actual terrain.
 let top=k.g(0,0);
 for(let x=-3;x<=4;x++)for(const y of [-1,0,1])top=max(top,k.g(x,y));
 const h=top+2.874,root=seat(k,-3.861,.13),fork=seat(k,3.139,.159);
 rootPlate(root,h-k.g(-3.861,.13));
 support(fork,h-.142-k.g(3.139,.159));
 bole(k,h);
}
