import {mowed} from './groves-hay.js';
// Continuous plant communities measured in world metres. The same soil
// sample drives the close stems and the far silhouette across cell edges.
const {sin,cos,abs,min,max}=Math;
function ease(a,b,x){
 const t=min(1,max(0,(x-a)/(b-a)));
 return t*t*(3-2*t);
}
// Location identifies the source of the seed. Small differences in sun,
// topography and distance from standing water move the visible transition.
export function meadow(x,y,z,lift,understorey,out){
 const bend=sin(.0381*y+.0196*x)+.546*cos(.0423*x-.0102*y);
 const wind=.74*bend+.36*cos(.1163*y-.062*x);
 const veins=.56*sin(.103*x+.1973*y+wind)+.344*cos(.158*x-.1308*y)+.19*cos(.319*x+.048*y);
 const rise=.53*sin(.0461*x-.0582*y+bend)+.38*cos(.0282*x+.0793*y-.42*bend);
 const hummock=.451*sin(.363*x-.479*y+2.2*veins)+.37*cos(.795*x+.418*y)+.216*sin(.921*y-1.207*x);
 const brush=.43*rise+.728*veins+.52*hummock;
 const band=sin(.067*x+.155*y+.91*wind+.432*hummock)+.412*cos(.121*x-.237*y);
 // A salt rush by the big lake, fresh sedges by the two ponds. Low grass
 // grows in the dips between the flowering ridges and along old shortcuts.
 const lake=((x-1197)/459)**2+((y-1674)/482)**2;
 const wet=lift<1.764+.572*veins||lake<1.&&z<5.6+1.5*rise;
 const shore=wet||lake<1.22+.073*rise&&z<11.+3.*veins;
 const high=z>38.+6.3*rise||y>2796+61.2*rise||
   (y>1956+31.3*bend&&y<2269+24*wind&&abs(x)>353.+43.4*rise);
 const dry=(x>277.+48.*wind&&y>526.&&y<2015.)||
   ((x-445)/393)**2+((y-2456)/283)**2<1.+.27*bend;
 const woods=understorey||((x+1032)/382)**2+((y-1574)/496)**2<1.+.13*bend;
 // 1 south flowers, 2 blue flax, 3 copper oats, 4 bracken, 5 sedge,
 // 6 high heather. A continuous ribbon of pale clover crosses the plain.
 const open=abs(x-32.)<317.+61.*bend&&y>924.+38.*rise&&y<1983.+38.*rise;
 const zone=shore?5:woods?4:high?6:dry?3:open?2:1;
 const drift=ease(-.497,.59,brush+(wet?.154:0.));
 const tuft=ease(-.397,.591,.518*veins+hummock);
 const pollen=ease(.018,.89,band-.215*rise+.136*hummock);
 const ripeness=ease(-.53,.782,rise+.42*veins-.226*hummock);
 // Hand-cut fodder on the crest above the dovecote. Leave a wide mouth
 // and a narrowing end where the work has reached the standing rye.
 const cut=mowed(x,y,hummock,veins);
 out.zone=zone;
 out.wet=wet;
 out.lush=drift;
 out.fine=tuft;
 out.flowers=pollen*(1.-cut);
 out.dye=.143+.446*ripeness+.237*tuft;
 out.sway=.286*wind+.114*hummock;
 out.density=(.238+.657*drift*drift+.146*tuft)*(1.-.494*cut);
 out.height=(.548+.524*drift+.176*tuft)*(1.-.776*cut)*(zone===6?.726:zone===3?1.17:zone===2?1.057:1.);
 out.hue=zone===2?(band+.78*rise>.777?.623:.084):zone===3?(rise<.19?.882:.395):
    zone===6?.614:zone===5?.07:zone===4?(veins>.18?.598:.123):
    rise<-.314?.383:band>1.142?.831:.092;
}
// Thin stalks frame a folded seed head. Keep the wind continuous between
// the stem, bent awn and its pairs of pale spikelets.
export function panicles({template,radial,random,add},silver){
 const g=template(),rnd=random(silver?675812:2349);
 let k=0;
 for(let i=0;i<6;i++){
  const a=i*2.399+.229*rnd(),r=.73*rnd();
  const root=radial(a,r,-.104);
  const h=.528+.479*rnd(),tilt=.092+.278*rnd();
  const neck=root.clone().add(radial(a,tilt,h));
  const side=radial(a+1.571,.006+.007*rnd());
  const norm=radial(a,.536,.844);
  const slot=silver?-13:-12;
  g.vertex(add(root,side),norm,0,0,-11,.57);
  g.vertex(add(root,side,-1),norm,0,0,-11,.71);
  g.vertex(add(neck,side,-.534),norm,0,0,-11,1.25);
  g.vertex(add(neck,side,.478),norm,0,0,-11,1.566);
  g.tris.push(k,k+1,k+2,k,k+2,k+3);
  k+=4;
  const tip=neck.clone().add(radial(a,.096+.094*rnd(),.097+.141*rnd()));
  const mid=neck.clone().lerp(tip,.49);mid.z+=.029;
  const w=silver?3.5:2.18;
  g.vertex(neck,norm,0,0,slot,.92);
  g.vertex(add(mid,side,-w),norm,0,0,slot,1.162);
  g.vertex(tip,norm,0,0,slot,1.182);
  g.vertex(add(mid,side,w),norm,0,0,slot,1.38);
  g.tris.push(k,k+1,k+2,k,k+2,k+3);
  k+=4;
  const start=k-4;
  for(const sign of [-1,1]){
   const awn=neck.clone().lerp(tip,.74+.35*rnd()).addScaledVector(side,sign*(w+2.81));
   awn.z+=.025+.035*rnd();
   g.vertex(awn,norm,0,0,slot,1.571);
   g.tris.push(start,start+(sign===1?3:1),k);
   k++;
  }
 }
 return g.finish();
}
// Wide ribbons of grass root at separate points. Each clump has a light
// and a dark face even when seen along the wind. Two distant sprays have
// the same aspect and do not turn to face the camera.
export function ribbon({template,radial,random},kind,distant){
 const g=template(),rnd=random(34809+kind*782);
 const count=distant?2:kind===4?5:4;
 for(let i=0;i<count;i++){
  const a=distant?i*1.673:i*2.399+.332*rnd();
  const run=.137+.447*rnd();
  const base=radial(a,(distant?.267:run),distant?-.092:-.097);
  const blade=radial(a,distant?.071:.052+.074*rnd(),.925+.395*rnd());
  const side=radial(a+1.571,(distant?1.685:1.187+.372*rnd()),.043*rnd()-.016);
  g.card(base,blade,side,kind,.81+.39*rnd(),radial(a,.613,.813));
 }
 return g.finish();
}


// Split rosettes in the foreground have real edges. Their leaves point in
// several directions and are sown off-centre so that a turn reveals depth.
export function shortGrass({template,radial,random,add}){
 const g=template(),rnd=random(2353713);
 for(let j=0;j<9;j++){
  const den=.273+.667*rnd();
  const origin=radial(j*2.399,den,-.083);
  const head=.526+.414*rnd();
  for(let i=0;i<5;i++){
   const a=2.398*i+j*1.612;
   const h=head*(.49+.77*rnd());
   const tip=radial(a,.043+.143*rnd(),h);
   const side=radial(a+1.57,.0084+.0093*rnd());
   const base=add(origin,radial(a,.055*rnd()));
   const normal=radial(a,.792,.63);
   const k=15*j+i*3;
   g.vertex(add(base,side),normal,0,0,-10,.894);
   g.vertex(add(base,side,-1),normal,0,0,-10,.789);
   g.vertex(add(base,tip),normal,0,0,-10,1.562);
   g.tris.push(k,k+1,k+2);
  }
 }
 return g.finish();
}
