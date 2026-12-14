// Cheesemonger's oiled-beech display board: cave-aged farmhouse wheels,
// cut Alpine wheel and wedge with true watertight concave eyes (never
// protruding stickers or empty hollows), waxed parchment sheet, forged
// cheese knife, and a small coopered butter firkin with paddle.
import {shelf} from './dairy-board.js';
import {chartNormal} from './craft-chart.js';
import {revolveLit,concaveCheeseFace} from './dairy-lathe.js';
const {sin,cos,PI,hypot}=Math;

// G4-calibrated farmhouse dairy palette (grounded warm tones matching
// the Guild Hall limestone, weathered oak, and dairy teal shutters).
const paste=['cheese','#f2d89c'],amber=['cheese','#c8863c'],wax=['cheese','#9c3e2c'];
const rind=['cheese','#b6722f'],top=['cheese','#c9b690'];
const layers=[
 // x, y, z, r, h, skin
 [-.763,.017,0,.19,.129,amber],[-.756,.016,.129,.166,.112,wax],
 [-.299,.133,0,.19,.137,wax],[-.299,.121,.137,.164,.102,top],
 [.72,.036,0,.203,.113,rind],[.715,.032,.113,.185,.12,amber],[.705,.028,.233,.157,.096,rind],
];

// Grounded wheel with subtle hand-pressed bulge, base contact AO, and
// a solid embedded crown wax seal on the top wheels (zero floating decals).
function wheel(f,r,h,tone,j){
 const edge=r*.082;
 const form=[
  [0,0,tone,1,.84],
  [r*.86,0,tone,1,.85],
  [r*.975,.006,tone,0,.89],
  [r,.019,tone,0,.94],
  [r*1.012,h*.52,tone,0,1.00],
  [r,h-.015,tone,0,.99],
  [r-.009,h-.004,tone,0,.97],
  [r-edge*1.32,h,tone,0,.98],
  [r*.75,h,tone,0,1.01],
  [0,h,tone,0,1.02]
 ];
 const fine=f.detail===2;
 const wobble=a=>1+.007*sin(4*a+j*1.61)+.0045*cos(9*a+j*2)+.0045*sin(3*a+.77*j);
 const shade=(a,z,_idx,rgb)=>{
  const cloth=z/h,shoulder=.5+.5*cos(8*a+sin(3*a+1.51*j)+cloth*.9);
  const wear=.042*shoulder*sin(10*cloth+cos(2.6*j+3*a));
  const m=.977+.036*sin(2*a+j*1.7+z*14)+.021*cos(5*a-j*.9)+wear;
  return [rgb[0]*m,rgb[1]*(m+wear*.27),rgb[2]*(m+wear*.62)];
 };
 revolveLit(f,form,fine?28:11,.37*j,wobble,fine?shade:null);
 if(!fine||![1,3,6].includes(j))return;
 // Solid embossed creamery wax medallion seated INTO the crown (z = h - 0.0006
 // at base so zero hover gap is possible from any viewing angle).
 const waxTone=['cheese',j===3?'#a68352':j===6?'#8d4b22':'#c88b48'];
 const sealRim=['cheese',j===3?'#8f6e42':j===6?'#733918':'#ab6f31'];
 const a=f.frame(0,0,h,j*.87);
 revolveLit(a,[
  [.058,-.0006,sealRim,1,.86],
  [.058,.0016,sealRim,0,1.02],
  [.053,.0023,waxTone,0,1.05],
  [.045,.0014,waxTone,0,.92]
 ],24,0);
 // Meet the annulus at the same 24 points. The negative U band identifies
 // wax under the very same die used for the milk churns.
 const uv=[[-3.5,0]],pts=[[0,0,.0014]],indices=[];
 for(let i=0;i<24;i++){
  const t=i*2*PI/24,u=cos(t),v=sin(t);
  pts.push([u*.045,v*.045,.0014]);
  uv.push([u-3.5,v]);
  indices.push(0,i+1,1+(i+1)%24);
 }
 a.indexed(pts,['makerMark',waxTone[1]],chartNormal(a,pts.map(()=>[0,0,1]),uv),indices);
}

// Four distinct, organically asymmetric concave eye column partitions for the
// four cut faces (u in [0.004, 0.203], z in [0.010, 0.127]).
// Every eye satisfies dep < 0.7 * (u - ru) * sin(0.54) so opposing wedge faces
// never penetrate each other, and every eye sits strictly inside its cell.
const FACE_EYES=[
 // Face 0: 3/4 wheel left cut (dir=+1)
 [
  {uA:.004,uB:.058,cells:[
   {zA:.010,zB:.064,eye:{u:.033,z:.039,ru:.0082,rz:.0075,dep:.0044,rot:.18}},
   {zA:.064,zB:.127,eye:{u:.035,z:.094,ru:.0105,rz:.0092,dep:.0054,rot:-.22}}
  ]},
  {uA:.058,uB:.114,cells:[
   {zA:.010,zB:.046,eye:{u:.086,z:.028,ru:.0064,rz:.0058,dep:.0036,rot:.12}},
   {zA:.046,zB:.096,eye:{u:.087,z:.071,ru:.0138,rz:.0118,dep:.0065,rot:-.14}},
   {zA:.096,zB:.127}
  ]},
  {uA:.114,uB:.164,cells:[
   {zA:.010,zB:.072,eye:{u:.140,z:.044,ru:.0112,rz:.0098,dep:.0058,rot:.25}},
   {zA:.072,zB:.127,eye:{u:.138,z:.101,ru:.0095,rz:.0085,dep:.0048,rot:-.18}}
  ]},
  {uA:.164,uB:.203,cells:[
   {zA:.010,zB:.058},
   {zA:.058,zB:.127,eye:{u:.182,z:.086,ru:.0074,rz:.0068,dep:.0040,rot:.08}}
  ]}
 ],
 // Face 1: 3/4 wheel right cut (dir=-1)
 [
  {uA:.004,uB:.060,cells:[
   {zA:.010,zB:.074,eye:{u:.036,z:.046,ru:.0098,rz:.0088,dep:.0050,rot:-.20}},
   {zA:.074,zB:.127}
  ]},
  {uA:.060,uB:.116,cells:[
   {zA:.010,zB:.056,eye:{u:.089,z:.033,ru:.0078,rz:.0070,dep:.0042,rot:.15}},
   {zA:.056,zB:.127,eye:{u:.088,z:.091,ru:.0132,rz:.0112,dep:.0064,rot:.22}}
  ]},
  {uA:.116,uB:.166,cells:[
   {zA:.010,zB:.064,eye:{u:.143,z:.038,ru:.0118,rz:.0104,dep:.0058,rot:-.24}},
   {zA:.064,zB:.102,eye:{u:.139,z:.083,ru:.0068,rz:.0060,dep:.0038,rot:.10}},
   {zA:.102,zB:.127}
  ]},
  {uA:.166,uB:.203,cells:[
   {zA:.010,zB:.062,eye:{u:.183,z:.041,ru:.0062,rz:.0056,dep:.0035,rot:-.12}},
   {zA:.062,zB:.127,eye:{u:.184,z:.096,ru:.0084,rz:.0076,dep:.0045,rot:.19}}
  ]}
 ],
 // Face 2: Cut wedge left cut (dir=+1, primary front view in D2_dairy_cheese)
 [
  {uA:.004,uB:.062,cells:[
   {zA:.010,zB:.058,eye:{u:.039,z:.036,ru:.0078,rz:.0072,dep:.0040,rot:.21}},
   {zA:.058,zB:.127,eye:{u:.041,z:.090,ru:.0096,rz:.0086,dep:.0046,rot:-.16}}
  ]},
  {uA:.062,uB:.120,cells:[
   {zA:.010,zB:.048},
   {zA:.048,zB:.098,eye:{u:.091,z:.071,ru:.0136,rz:.0118,dep:.0064,rot:.14}},
   {zA:.098,zB:.127,eye:{u:.093,z:.112,ru:.0056,rz:.0050,dep:.0035,rot:-.10}}
  ]},
  {uA:.120,uB:.168,cells:[
   {zA:.010,zB:.066,eye:{u:.145,z:.039,ru:.0110,rz:.0096,dep:.0056,rot:-.26}},
   {zA:.066,zB:.127,eye:{u:.144,z:.095,ru:.0088,rz:.0078,dep:.0048,rot:.18}}
  ]},
  {uA:.168,uB:.203,cells:[
   {zA:.010,zB:.072,eye:{u:.185,z:.048,ru:.0068,rz:.0062,dep:.0038,rot:.09}},
   {zA:.072,zB:.127}
  ]}
 ],
 // Face 3: Cut wedge back-right cut (dir=-1)
 [
  {uA:.004,uB:.064,cells:[
   {zA:.010,zB:.068,eye:{u:.040,z:.044,ru:.0088,rz:.0080,dep:.0044,rot:-.15}},
   {zA:.068,zB:.127}
  ]},
  {uA:.064,uB:.118,cells:[
   {zA:.010,zB:.054,eye:{u:.092,z:.032,ru:.0074,rz:.0066,dep:.0040,rot:.24}},
   {zA:.054,zB:.127,eye:{u:.090,z:.088,ru:.0128,rz:.0110,dep:.0062,rot:-.19}}
  ]},
  {uA:.118,uB:.166,cells:[
   {zA:.010,zB:.062,eye:{u:.141,z:.038,ru:.0104,rz:.0092,dep:.0054,rot:.16}},
   {zA:.062,zB:.127,eye:{u:.143,z:.097,ru:.0092,rz:.0082,dep:.0048,rot:-.22}}
  ]},
  {uA:.166,uB:.203,cells:[
   {zA:.010,zB:.064},
   {zA:.064,zB:.127,eye:{u:.184,z:.089,ru:.0072,rz:.0065,dep:.0040,rot:.11}}
  ]}
 ]
];

// A honey-ochre Alpine wheel with a wedge removed (or the removed wedge itself).
// Both cut cross-sections feature real inward-recessed smooth concave eyes
// and subtle cut-edge bevels into the rind.
function slice(f,from,to,small,faceOffset){
 const h=.138,r=.214,fine=f.detail===2,t=small?(fine?12:6):(fine?28:12);
 const arc=(u,a,z)=>[u*cos(a),u*sin(a),z];
 for(let i=0;i<t;i++){
  const a=from+(to-from)*i/t,b=from+(to-from)*(i+1)/t;
  const normal=q=>[cos(q),sin(q),0],bevel=q=>[.65*cos(q),.65*sin(q),.76];
  const lowBevel=q=>[.65*cos(q),.65*sin(q),-.76];
  f.face([arc(r,a,.010),arc(r,b,.010),arc(r,b,h-.011),arc(r,a,h-.011)],rind,[normal(a),normal(b),normal(b),normal(a)]);
  f.face([arc(r,a,h-.011),arc(r,b,h-.011),arc(r-.011,b,h),arc(r-.011,a,h)],amber,[bevel(a),bevel(b),[0,0,1],[0,0,1]]);
  f.face([arc(r-.009,a,0),arc(r-.009,b,0),arc(r,b,.010),arc(r,a,.010)],rind,[[0,0,-1],[0,0,-1],lowBevel(b),lowBevel(a)]);
  f.face([[0,0,h],arc(r-.011,a,h),arc(r-.011,b,h)],amber,[[0,0,1],[0,0,1],[0,0,1]]);
  // Solid underside closure at z=0 so no slice is ever hollow from below.
  f.face([[0,0,0],arc(r-.009,b,0),arc(r-.009,a,0)],rind,[[0,0,-1],[0,0,-1],[0,0,-1]]);
 }
 const pairs=[[1,from,faceOffset],[-1,to,faceOffset+1]];
 for(const [dir,q,fi] of pairs){
  const at=(u,z,out=0)=>[u*cos(q)+out*dir*sin(q),u*sin(q)-out*dir*cos(q),z];
  const cutN=[dir*sin(q),-dir*cos(q),0];
  const quad=(a,b,c,d,m)=>f.face(dir>0?[a,b,c,d]:[d,c,b,a],m,[cutN,cutN,cutN,cutN]);
  // Outer rind borders around the cut curd face (slight 1.2mm chamfered meet).
  quad(at(0,0),at(r-.009,0),at(r,.010),at(0,.010),rind);
  quad(at(0,.010),at(.004,.010),at(.004,h-.011),at(0,h-.011),paste);
  quad(at(r-.011,.010),at(r,.010),at(r,h-.011),at(r-.011,h-.011),amber);
  quad(at(0,h-.011),at(r,h-.011),at(r-.011,h),at(0,h),amber);
  // Watertight curd paste face with real concave recessed eyes.
  concaveCheeseFace(f,{
   u0:.004,u1:r-.011,z0:.010,z1:h-.011,dir,q,at,
   eyes:FACE_EYES[fi],pasteMat:paste,fine,seed:fi+1
  });
 }
}

// Folded cream waxed-parchment wrap resting flush on the beech board under
// the cut cheese wedge. Closed edges meet z=0 with zero hover gap.
function parchmentWrap(f){
 if(f.detail<2)return;
 const w=.265,d=.225,hw=w*.5,hh=d*.5,nx=10,ny=8,cols=nx+1;
 const pts=[],nrms=[],tris=[],tones=[];
 const zAt=(x,y)=>{
  const dx=hw-abs(x),dy=hh-abs(y),e=min(dx,dy);
  if(e<=1e-6)return 0;
  // Softly curled front-left parchment corner; flat 1.4mm sheet under wedge.
  const corner=max(0,(-x/hw-.45)*(-y/hh-.35));
  return min(.0014,e*1.4)+.0038*corner*corner;
 };
 const eps=.004;
 for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
  const x=w*(i/nx-.5),y=d*(j/ny-.5);
  const z=zAt(x,y);
  const dzdx=(zAt(min(hw,x+eps),y)-zAt(max(-hw,x-eps),y))/(2*eps);
  const dzdy=(zAt(x,min(hh,y+eps))-zAt(x,max(-hh,y-eps)))/(2*eps);
  const l=hypot(dzdx,dzdy,1);
  pts.push([x,y,z]);
  nrms.push([-dzdx/l,-dzdy/l,1/l]);
  // Slight warm butterfat stain where the cut wedge rests.
  const c=.96-.09*Math.exp(-(((x+.01)/.08)**2)-((y-.01)/.07)**2);
  tones.push(Math.round(226*c),Math.round(211*c),Math.round(176*c));
  if(i&&j){
   const n=pts.length-1;
   tris.push(n-cols-1,n-cols,n,n-cols-1,n,n-1);
  }
 }
 f.indexed(pts,['linen','#e2d3b0'],nrms,tris,tones);
}

// Forged iron & turned walnut cheesemonger's knife resting flat on the board.
function cheeseKnife(f){
 if(f.detail<2)return;
 const iron=['iron','#494c4f'],steel=['iron','#696d70'];
 // Broad tapered blade lying flat on z=0.0005..0.0033 (spine along +Y, edge along -Y).
 // Top and bottom bevelled blade faces + spine + heel (watertight wedge prism).
 const b0=[-.082,-.017,.0005],b1=[.052,-.016,.0005],b2=[.086,-.004,.0012];
 const b3=[.074,.016,.0028],b4=[-.082,.019,.0034];
 const u0=[-.082,-.017,.0011],u1=[.052,-.016,.0011],u2=[.086,-.004,.0018];
 const u3=[.074,.016,.0036],u4=[-.082,.019,.0042];
 f.face([u0,u1,u2,u3,u4],steel);
 f.face([b4,b3,b2,b1,b0],iron);
 const sides=[[b0,b1,u1,u0],[b1,b2,u2,u1],[b2,b3,u3,u2],[b3,b4,u4,u3],[b4,b0,u0,u4]];
 for(const q of sides)f.face(q,iron);
 // Turned brass bolster collar + tapered walnut handle resting cleanly on z=0.
 f.rod([-.082,.005,.011],[-.096,.005,.011],.0105,'brass',10,.011);
 f.rod([-.096,.005,.011],[-.136,.005,.0115],.011,'walnut',12,.012);
 f.rod([-.136,.005,.0115],[-.186,.005,.012],.012,'walnut',12,.011);
 f.rod([-.186,.005,.012],[-.200,.005,.0115],.011,'walnut',12,.0075);
 f.ellipsoid(-.200,.005,.0115,.006,.0075,.0075,'brass',8,6);
}

// Small coopered oak butter firkin with wrought-iron hoops, creamy cultured
// butter filling (never hollow!), and a carved beech butter paddle.
function butterFirkin(f){
 const fine=f.detail===2;
 const oak=['oak','#875b3a'],hoop=['iron','#3f4244'],butter=['cheese','#f2dfab'];
 revolveLit(f,[
  [0,0,oak,1,.84],
  [.058,0,oak,1,.86],
  [.062,.016,oak,0,.92],
  [.0635,.017,hoop,1,.92],
  [.0635,.027,hoop,1,.96],
  [.063,.028,oak,1,.96],
  [.066,.056,oak,0,1.00],
  [.0675,.058,hoop,1,.96],
  [.0675,.067,hoop,1,.98],
  [.066,.069,oak,1,.98],
  [.066,.084,oak,1,1.00],
  [.058,.084,oak,1,.96],
  [.057,.074,oak,1,.88],
  [.056,.074,butter,1,.96],
  [.038,.079,butter,0,1.02],
  [.016,.081,butter,0,1.04],
  [0,.080,butter,0,1.03]
 ],fine?20:10,.25);
 if(!fine)return;
 // Carved beech butter paddle resting naturally inside the butter & across rim.
 f.beam([.014,-.008,.076],[.082,.042,.128],.014,.0055,['wood','#b88c58']);
 f.beam([-.016,-.026,.075],[.020,-.004,.078],.034,.006,['wood','#c29660']);
}

const {min,max,abs}=Math;

export function wheels(k){
 if(!k.detail){
  k.box(0,0,0,1.94,.73,.042,'cedar');
  for(const [x,y,z,r,h,tone] of layers)k.post(x,y,.042+z,h,r,tone,6);
  k.post(.207,.046,.042,.138,.214,'cheese',6);
  return;
 }
 const propFootprints=[
  [-.61,-.275,.066], // butter firkin
  [.14,-.295,.055],  // cheese knife
  [-.185,-.240,.11]  // waxed parchment
 ];
 shelf(k,layers,propFootprints);
 const f=k.frame(0,0,.042);
 for(const [j,[x,y,z,r,h,m]] of layers.entries())wheel(f.frame(x,y,z),r,h,m,j);
 const alpha=.54;
 slice(f.frame(.207,.046,0,-.088),-PI/2+alpha,PI*1.5-alpha,false,0);
 parchmentWrap(f.frame(-.185,-.240,0,.09));
 slice(f.frame(-.076,-.241,.0014,-.045),PI-alpha,PI+alpha,true,2);
 cheeseKnife(f.frame(.22,-.295,0,.22));
 butterFirkin(f.frame(-.61,-.275,0,.4));
}
