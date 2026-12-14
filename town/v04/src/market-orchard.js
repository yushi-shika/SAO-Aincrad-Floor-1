// Fruit heaped on the five dishes of a market counter: red apples,
// oranges, green pears, pomegranates and quinces, one sort to a dish.
// Where each fruit rests was surveyed once (worldgen/market-orchard) and is
// only turned about the dish here. Heights are relative to the stall floor.
import {sorts,mould,frame} from './market-orchard-forms.js';
import {heaps} from './market-orchard-heaps.js';
const {sin,cos,hypot,PI}=Math,tau=2*PI;

// Top of the old serving dish, seated just above the quantised medai floor
// (1.090625 m; town 1.089844 m) so resting fruit sit flush with zero clip.
export const dish=1.0905;
// Meridians and bands of one fruit: mostly covered, at the back of the
// dish, in plain view, and facing the lane, where the outline holds within
// 2.5 mm of the turned solid (worldgen/market-orchard/audit.json). This and
// lane below are the two settings that trade triangles for roundness.
export const fineness=[[8,6],[10,7],[12,8],[16,10]];
// How squarely a fruit must face the lane to get the finest net: for the
// ring on the dish and for the fruit perched on it.
export const lane=[-.4,-.1];
const stalkWood=['crumb','#4f3721'],dried=['crumb','#3b2a1b'],sepal=['crumb','#5d7a33'];
const blade=['petal','#587a30'],bladeShade=['petal','#41602a'];
const skins=sorts.map(s=>({tones:s.tones.map(t=>['peel',t]),shade:['peel',s.shade],hollow:['crumb',s.hollow]}));
// Each dish shows a different side of its heap to the lane.
export const turn=(i,j)=>tau*((i*7+j*5+11)%16)/16+.21+.13*i;

// Midrib and both margins of a blade from the end of a stalk. It lifts,
// then droops under its own weight. The margins fold up from the rib.
export function bladePoints(base,bearing,length,width){
 const c=cos(bearing),s=sin(bearing),rib=[],left=[],right=[];
 for(const [t,w] of [[0,0],[.34,.5],[.7,.4],[1,0]]){
  const h=length*(.66*t-.8*t*t),x=base[0]+c*length*t,y=base[1]+s*length*t,z=base[2]+h,e=w*width,f=.3*e;
  rib.push([x,y,z]);left.push([x-s*e,y+c*e,z+f]);right.push([x+s*e,y-c*e,z+f]);
 }
 return {rib,left,right};
}
// Foot, bend and tip of a stalk in the fruit's own units.
export function stalkLine(sort,high){
 const [,length,lean]=sort.stalk;
 return [[0,0,high-.05],[lean*.35,0,high+length*.55],[lean,0,high+length]];
}

// A fan about its first corner. craft.js takes the plane of a face from its
// first, second and last corners, so the closing triangle is a face of its own.
function fan(k,p,n,mat){
 k.face(p,mat,n);
 const last=p.length-1;
 k.face([p[0],p[last],p[1]],mat,[n[0],n[last],n[1]]);
}

// A fruit has a continuous skin up to the hollow of its stem. Use the
// same chart vertex for every face meeting there. The order and diagonal
// of every triangle are the same as in the original turned fans.
function shellFaces(form){
 if(form.faces)return form.faces;
 const {around,inner}=form,faces=[];
 const bottom=inner*around;
 for(let j=around-1;j>=0;j--)faces.push(bottom,j,(j+around-1)%around);
 const odd=(inner-1)%2;
 if(odd)for(let j=0;j<around;j++){
  const h=(j+1)%around,b=around;
  faces.push(j,h,b+h,j,b+h,b+j);
 }
 for(let q=odd;q<inner-1;q+=2){
  const a=q*around,b=a+around,c=b+around;
  for(let j=0;j<around;j+=2){
   const h=j+1,g=(j+2)%around,order=[a+j,a+h,a+g,b+g,c+g,c+h,c+j,b+j,a+j];
   for(let l=0;l<8;l++)faces.push(b+h,order[l],order[l+1]);
  }
 }
 return form.faces=new Uint16Array(faces);
}

function fruit(k,index,grade,x,y,z,size,M,tone,flags,leafBearing){
 const sort=sorts[index],skin=skins[index],[around,bands]=fineness[grade];
 const form=mould(index,around,bands),{point,normal,inner,low,high}=form,R=sort.radius*size;
 const at=(a,b,c)=>[x+R*(a*M[0]+b*M[3]+c*M[6]),y+R*(a*M[1]+b*M[4]+c*M[7]),z+R*(a*M[2]+b*M[5]+c*M[8])];
 const to=(a,b,c)=>[a*M[0]+b*M[3]+c*M[6],a*M[1]+b*M[4]+c*M[7],a*M[2]+b*M[5]+c*M[8]];
 const P=[],N=[];
 for(let o=0;o<point.length;o+=3){
  P.push(at(point[o],point[o+1],point[o+2]));N.push(to(normal[o],normal[o+1],normal[o+2]));
 }
 const axis=[M[6],M[7],M[8]],down=[-M[6],-M[7],-M[8]];
 const last=(inner-1)*around;
 P.push(at(0,0,low));N.push(down);
 const corners=shellFaces(form);
 if(k.indexed)k.indexed(P,tone,N,corners);
 else for(let i=0;i<corners.length;i+=3){
  const a=corners[i],b=corners[i+1],c=corners[i+2];
  k.face([P[a],P[b],P[c]],tone,[N[a],N[b],N[c]]);
 }
 // Give the hollow its own material and a separate ring at the seam.
 let p,n;
 p=[at(0,0,high)];n=[axis];
 for(let j=0;j<around;j++){p.push(P[last+j]);n.push(N[last+j])}
 fan(k,p,n,sort.button?tone:skin.hollow);
 // Dried calyx in the basin, seen only on a fruit lying on its side.
 const basin=hypot(point[0],point[1]),rim=hypot(point[last*3],point[last*3+1]);
 if(flags&16){
  const r=sort.eye||sort.navel,points=sort.eye?10:6,fall=(point[2]-low)/basin;
  p=[at(0,0,low-.02)];n=[down];
  for(let j=points-1;j>=0;j--){
   const t=tau*j/points,d=sort.eye&&j%2?.42*r:r;
   p.push(at(d*cos(t),d*sin(t),low+fall*d-.02));n.push(down);
  }
  fan(k,p,n,dried);
 }
 if(sort.button){
  // Five green points where the orange left its twig.
  const r=sort.button,fall=(point[last*3+2]-high)/rim;
  p=[at(0,0,high+.016)];n=[axis];
  for(let j=0;j<10;j++){
   const t=tau*j/10,d=j%2?.5*r:r;
   p.push(at(d*cos(t),d*sin(t),high+fall*d+.014));n.push(axis);
  }
  fan(k,p,n,sepal);
 }
 if(sort.crown){
  // Six leathery teeth of the pomegranate, flared around the dark throat.
  const [foot,flare,height]=sort.crown;
  for(let j=0;j<6;j++){
   const t=tau*j/6,ring=(a,r,h)=>at(r*cos(t+a),r*sin(t+a),h),out=to(cos(t)*.866,sin(t)*.866,.5);
   k.face([ring(-.5,foot,high-.03),ring(.5,foot,high-.03),ring(.2,flare,high+height),ring(-.2,flare,high+height)],
    tone,[out,out,out,out]);
  }
 }
 if(!(flags&4)||!sort.stalk)return;
 // A woody stalk of three sides, thickened where it broke from the spur.
 const line=stalkLine(sort,high),[, , ,thin,thick]=sort.stalk,rings=[],sides=3;
 for(let q=0;q<3;q++){
  const r=q===2?thick:q?thin*.8:thin,ring=[];
  for(let j=0;j<sides;j++){
   const t=tau*j/sides+.4;
   const flare=q===2?.894:1;
   ring.push([at(line[q][0]+r*cos(t),line[q][1]+r*sin(t),line[q][2]),to(flare*cos(t),flare*sin(t),q===2?.447:0)]);
  }
  rings.push(ring);
 }
 for(let q=0;q<2;q++)for(let j=0;j<sides;j++){
  const h=(j+1)%sides,a=rings[q],b=rings[q+1];
  k.face([a[j][0],a[h][0],b[h][0],b[j][0]],stalkWood,[a[j][1],a[h][1],b[h][1],b[j][1]]);
 }
 k.face(rings[2].map(v=>v[0]),stalkWood,rings[2].map(()=>axis));
 if(!(flags&8)||!sort.leaf)return;
 const tip=at(...line[2]),{rib,left,right}=bladePoints(tip,leafBearing,sort.leaf[0]*R,sort.leaf[1]*R);
 const c=cos(leafBearing),s=sin(leafBearing),up=[0,0,1],l=[.454*s,-.454*c,.891],r=[-.454*s,.454*c,.891];
 k.face([rib[0],rib[1],left[1]],blade,[up,up,l]);
 k.face([rib[1],rib[2],left[2],left[1]],blade,[up,up,l,l]);
 k.face([rib[2],rib[3],left[2]],blade,[up,up,l]);
 k.face([rib[0],right[1],rib[1]],bladeShade,[up,r,up]);
 k.face([rib[1],right[1],right[2],rib[2]],bladeShade,[up,r,r,up]);
 k.face([rib[2],right[2],rib[3]],bladeShade,[up,r,up]);
}

// The far heap is one turned mound that stays inside the resting fruit.
// A complementary fade removes the proxy as the separate fruit appear.
function mound(k,index,x,y,a){
 const {mound:profile}=heaps[index],skin=skins[index],around=8;
 let below,slope;
 for(let q=0;q<profile.length;q++){
  const [h,r]=profile[q],z=dish+h*1e-4,ring=[];
  const before=profile[Math.max(0,q-1)],after=profile[Math.min(profile.length-1,q+1)];
  const dz=after[0]-before[0],dr=after[1]-before[1],f=1/(hypot(dz,dr)||1);
  for(let j=0;j<around;j++){
   const t=a+tau*j/around,c=cos(t),s=sin(t);
   ring.push([[x+r*1e-4*c,y+r*1e-4*s,z],r?[dz*f*c,dz*f*s,-dr*f]:[0,0,1]]);
  }
  if(below){
   const tone=q>1?skin.tones[0]:skin.shade;
   if(!r)fan(k,[ring[0][0],...below.map(v=>v[0])],[[0,0,1],...below.map(v=>v[1])],tone);
   else for(let j=0;j<around;j++){
    const h=(j+1)%around;
    k.face([below[j][0],below[h][0],ring[h][0],ring[j][0]],tone,[below[j][1],below[h][1],ring[h][1],ring[j][1]]);
   }
  }
  below=ring;
 }
}

// k is the stall frame, l the band of market-loft.js (0 far, 2 near),
// (x,y) the centre of dish j of stall i. The lane lies towards -Y.
export function fruitHeap(k,l,x,y,index,i,j){
 const a=turn(i,j);
 if(l===0){
  const start=k.mark?.();
  mound(k,index,x,y,a);
  if(start!==undefined){
   const dishCentre=k.point(x,y,dish);
   k.mark({kind:'dish',mound:true,index,start,end:k.mark(),dishZ:dishCentre[2],dishCentre});
  }
  return;
 }
 if(l!==2)return;
 const c=cos(a),s=sin(a),skin=skins[index],orchard=[];
 const dishCentre=k.point?.(x,y,dish);
 heaps[index].fruit.forEach(([u,v,h,size,bearing,lean,roll,flags,leaf],q)=>{
  const px=(c*u-s*v)*1e-4,py=(s*u+c*v)*1e-4,pz=dish+h*1e-4;
  const far=py/(hypot(px,py)+1e-6),perched=h*1e-4>1.5*sorts[index].radius;
  const grade=(flags&3)<2?0:perched?(far<lane[1]?3:2):far>.5?1:far<lane[0]?3:2;
  const start=k.mark?.(),R=sorts[index].radius*size*.001;
  const M=frame(bearing*.001+a,lean*.001,roll*.001);
  fruit(k,index,grade,x+px,y+py,pz,size*.001,M,
   skin.tones[(q*3+i+2*j+10)%5],flags,leaf*.001+a);
  if(start!==undefined){
   const cx=x+px,cy=y+py,centre=k.point(cx,cy,pz);
   const ePt=k.point(cx+M[0],cy+M[1],pz+M[2]);
   const nPt=k.point(cx+M[3],cy+M[4],pz+M[5]);
   const aPt=k.point(cx+M[6],cy+M[7],pz+M[8]);
   orchard.push({
    start,end:k.mark(),index,R,perched,
    r:R*(index===0?.95:.95),
    centre,
    east:[ePt[0]-centre[0],ePt[1]-centre[1],ePt[2]-centre[2]],
    north:[nPt[0]-centre[0],nPt[1]-centre[1],nPt[2]-centre[2]],
    axis:[aPt[0]-centre[0],aPt[1]-centre[1],aPt[2]-centre[2]]
   });
  }
 });
 if(orchard.length)k.mark({kind:'dish',index,dishZ:dishCentre[2],dishCentre,orchard});
}

// Fragment hook for villages-material.js, used by market-loft.js only
// (define MARKET_ORCHARD there; optionally define DISH_TOUCH when passing
// shade*sat(light.y) so baked fruit-to-fruit sun crevices apply directly).
// Kinds 37 waxed peel, 38 dry stalk and calyx, 39 leaf.
export const orchardSkin=`
#ifdef MARKET_ORCHARD
vec3 orchardSkin(vec3 tint,float kind,vec3 n,vec3 v,vec3 p,float ao,float sunlit,float d){
 bool leafy=kind==39.,dry=kind==38.;
 float close=1.-smoothstep(1.6,7.,d);
 // Keep the markings in the market frame, including when reflected.
 vec3 q=p-floor(p/16.)*16.;
 float fleck=grain(q*6.75),cloud=grain(q*.6875);
 float citrus=step(.32,tint.r)*step(.13,tint.g)*(1.-step(.33,tint.g));
 float green=1.-step(tint.g,tint.r);
 float garnet=step(tint.g*1.12,tint.b)*(1.-green);
 float pores=grain(q*13.375+vec3(1.73,.55,.09));
 float polish=close*(1.-smoothstep(.0011,.004,d*.0015));
 if(!leafy&&!dry){
  vec3 stipple=vec3(fleck,pores,grain(q*9.875+.43))-.49;
  n=normalize(n+polish*(.116+.186*citrus+.054*green)*stipple);
 }
 // Per-pixel dish-floor contact crease (town 15+dish, medai 8.8+dish).
 float dishH=p.z-(p.z>12.?16.0905:9.8905);
 float under=sat((.28-n.z)*.95);
 float seat=(1.-smoothstep(-.002,.028,dishH))*(.32+.68*under);
 float crease=(1.-smoothstep(-.001,.009,dishH))*(.56+.44*sat(.35-n.z));
 float floorOcc=1.-max(seat*.58,crease*.80);
 float aoEff=ao*mix(1.,floorOcc,.52);
 float skyAO=aoEff*(.38+.62*aoEff);
 #ifdef DISH_TOUCH
 float sunEff=sunlit*floorOcc;
 #else
 float sunEff=sunlit*floorOcc*smoothstep(.12,.54,ao);
 #endif
 float nv=sat(dot(n,v)),nl=dot(n,sun);
 float wrap=sat((nl+.24)/1.24);
 vec3 base=tint*(.68+.48*cloud+.52*(fleck-.491)*close);
 if(dry&&dishH>.32){
  // On the hanging bread the proud ridges bake first. Fine flour catches
  // in the scoring, with a toast-coloured lip around broken air bubbles.
  float skin=smoothstep(.017,.077,tint.g);
  float browning=.41*cloud+.34*fleck+.25*pores;
  vec3 toasted=mix(vec3(.82,.68,.55),vec3(1.26,1.37,1.45),smoothstep(.28,.67,browning));
  float flour=smoothstep(.535,.783,browning+.15*(pores-.5));
  float pore=smoothstep(.081,.275,pores);
  float broken=(1.-pore)*smoothstep(.33,.58,fleck);
  vec3 crust=base*mix(vec3(1.),toasted,.73*close)*(1.-.49*broken*polish);
  crust=mix(crust,vec3(.66,.50,.304),(.15*close+.21*polish)*flour);
  base=mix(base,crust,skin);
  skyAO=mix(skyAO,.62+.38*skyAO,.49*skin);
 }
 if(!leafy&&!dry){
  // A warmer cheek, pale lenticels and a duller, greener shaded side.
  float blush=smoothstep(.32,.66,.87*cloud+.15*fleck+.087*n.z);
  float ray=grain(q*vec3(3.375,3.375,.625))-.49;
  vec3 cheek=mix(vec3(.82,1.39,.86),vec3(1.12,.69,.67),blush);
  base*=mix(cheek,vec3(.955,1.01,.71),citrus*.64);
  base*=1.+ray*(.4+.29*garnet)*close;
  float dots=smoothstep(.659,.782,pores)*close;
  base=mix(base,mix(vec3(.60,.32,.11),vec3(.086,.037,.013),green),dots*(.37-.28*citrus));
  base*=1.-.28*citrus*smoothstep(.566,.685,fleck)*close;
  base=mix(base,base*vec3(.63,.39,.18),smoothstep(.606,.731,cloud-.31*ray)*(.48+.36*green));
 }
 float open=sat(.5+.5*n.z);
 vec3 sky=vec3(.42,.482,.566)*(.16+.84*open*open)*skyAO+vec3(.112,.075,.043)*(1.-open)*aoEff;
 vec3 bounce=base*base*(.14*(1.-aoEff)*aoEff*(.35+.65*open));
 vec3 lit=base*(sky+solar*sunEff*(1.01*wrap+.02*sat(aoEff*1.6)))+bounce;
 vec3 h=normalize(v+sun+vec3(1.e-6));
 float nh=sat(dot(n,h)),edge=1.-nv;
 float tight=leafy?26.:dry?9.:mix(32.,95.+120.*cloud,close);
 float wax=leafy?.052:dry?.019:(.052+.097*close)*(1.-.56*green-.34*citrus);
 lit+=solar*sunEff*sat(4.*nl)*pow(nh,tight)*wax*(1.62-1.23*fleck)*sat(aoEff*1.6)*floorOcc;
 // The pale window of the sky on a waxed skin, strongest at the limb,
 // attenuated in fruit crevices and along the dish contact seam.
 vec3 r=reflect(-v,n);
 float window=smoothstep(-.1,.55,r.z)*(.016+.28*sq(sq(edge))*edge)*(.57+.78*cloud);
 lit+=(leafy?.45:dry?.2:1.)*window*vec3(.5,.57,.68)*skyAO*(1.-.85*seat);
 if(leafy)lit+=base*solar*sunEff*sat(-nl)*.5;
 else if(!dry)lit+=base*vec3(1.,.62,.4)*solar*sunEff*sat(-nl-.1)*.07*edge;
 return lit;
}
#endif
`;
