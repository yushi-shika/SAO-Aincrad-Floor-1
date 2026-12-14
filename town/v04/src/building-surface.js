// Shared by the surveyed villages and the metric roadside kit. Use material
// IDs (the two texture arrays are repacked independently on small devices).
import {grainFinish} from './building-surface-grain.js';
import {optics} from './building-surface-light.js';

// See building-surface-uv.js. Uncharted and irregular faces retain their
// original projection. Rectangles carry their real dimensions, turned
// sections their smooth normal, rooms a stable seed shared by both faces.
export const chartVertex=`
varying highp vec4 chart;
vec4 faceChart(vec2 uv){
 float y=abs(uv.y);
 if(y<512.)return vec4(uv,0.,0.);
 if(y<1024.)return vec4(uv.x,sign(uv.y)*mod(y,4.),abs(uv.x),y-512.);
 if(y>=4096.)return vec4(uv.x,0.,0.,4093.-y);
 if(y>=2048.)return vec4(uv.x,mod(y,128.)-32.,floor((y-2048.)/128.),uv.y<0.?-3.:-2.);
 vec2 q=uv-vec2(0.,1536.);
 vec3 n=vec3(q,1.-abs(q.x)-abs(q.y));
 n.xy+=mix(vec2(-1.),vec2(1.),step(n.xy,vec2(0.)))*max(0.,-n.z);
 return vec4(mat3(modelMatrix)*normalize(n),-1.);
}`;

export const buildingSurface=`
varying highp vec4 chart;
float grain(vec3 p){return texture(wearTex,p).r;}
float filteredLine(float a,float span,float px){
 float w=max(.00002,.6*px);
 return (1.-smoothstep(max(.0,span-w),span+w,abs(a)))*min(1.,1.64*span/w);
}
float lineAA(float a,float w){return filteredLine(a,w,fwidth(a));}
float seam(float x){return abs(fract(x+.5)-.5);}
float lattice(float x,float w){
 float px=fwidth(x);
 return filteredLine(seam(x),w,px)*(1.-smoothstep(.3,.82,px));
}
bool curved(){return chart.w<-.5&&chart.w> -1.5;}
vec3 profileNormal(vec3 n){
 if(!curved())return n;
 vec3 q=chart.xyz;
 if(dot(n,q)<.0)q=-q;
 return normalize(mix(n,q,.955*smoothstep(.26,.68,dot(n,q))));
}
struct Finish{
 vec3 base;
 vec3 normal;
 float rough;
 float metal;
 float coat;
};
struct Plate{
 vec3 tone;
 vec2 relief;
 float rough;
};
// Means measured in scene-linear light from the packed high bank. Keep
// the tint chosen by the mason. Only part of the scan's chroma survives.
Plate scanFace(int id,vec3 average,vec2 tex,vec2 tx,vec2 ty,float chroma){
 vec2 layer=matValue(id,2).xy;
 vec3 c=sRGBtoScene(pigmentValue(layer.x,tex,tx,ty).rgb)/average;
 vec3 d=normalValue(layer.y,tex,tx,ty);
 float y=dot(c,vec3(.33,.54,.13));
 return Plate(clamp(mix(vec3(y),c,chroma),.142,2.35),d.xy*2.-1.,d.z);
}
vec3 faceRelief(vec3 n,vec3 dx,vec3 dy,vec2 tx,vec2 ty,vec2 tilt){
 vec3 a=cross(dy,n),b=cross(n,dx);
 vec3 t=a*tx.x+b*ty.x,s=a*tx.y+b*ty.y;
 vec2 scale=inversesqrt(max(vec2(1.e-23),vec2(dot(t,t),dot(s,s))));
 if(mirrorHeight>=0.)scale=-scale;
 return normalize(n+t*(tilt.x*scale.x)+s*(tilt.y*scale.y));
}
// A true, finite-width edge light on the member, never the shared diagonal.
// Attenuate the chamfer once its width falls below the projected footprint.
vec2 roundEdge(vec2 uv,vec2 spans,vec2 px,float radius){
 vec2 lip=min(vec2(radius),spans*.37);
 vec2 w=max(px*.6,vec2(.00002)),d=spans-abs(uv);
 vec2 edge=1.-smoothstep(-w,lip+w,d);
 return sign(uv)*edge*min(vec2(1.),lip/w);
}
// Cut a shallow staggered bed into large plinths only. The original
// horizontal projection crosses door jambs continuously. Small dressed
// blocks, caps, sloping returns and whole carved shafts keep their edges.
void stoneBeds(inout vec3 paint,inout vec2 tilt,vec2 uv,vec2 px,float fleck,float k,float strength){
 vec2 count=k==17.?vec2(.807,1.814):k==2.?vec2(1.164,2.274):vec2(1.461,2.646);
 vec2 q=uv*count+vec2(.107,.189)+fleck*vec2(.021,.029);
 float row=floor(q.y);
 q.x+=.493*mod(row,2.)+.19*fract(row*.381);
 vec2 edge=fract(q+.5)-.5;
 vec2 w=count*(.0068+.0041*fleck),fw=count*px;
 vec2 joint=vec2(filteredLine(edge.x,w.x,fw.x),filteredLine(edge.y,w.y,fw.y));
 vec2 lip=vec2(filteredLine(abs(edge.x)-w.x*1.27,w.x*.85,fw.x),
               filteredLine(abs(edge.y)-w.y*1.27,w.y*.85,fw.y));
 float read=(1.-smoothstep(.155,.62,max(fw.x,fw.y)))*strength;
 float piece=fract(dot(floor(q),vec2(.421,.783)))-.5;
 paint*=1.+read*(.186*piece-.537*max(joint.x,joint.y)+.161*max(lip.x,lip.y));
 tilt-=sign(edge)*lip*(.411*read);
}
`+grainFinish+`
// Material 22 means shutter boards in the original survey and bound plant
// fibre in the road kit. Shingles on the underside of a canopy are wood.
void dressFace(inout Finish f,float k,vec3 p,vec2 uv,vec3 dx,vec3 dy,
               float d,float fade,float high,float exposure,float wash,float detailNoise,int plot){
 vec3 g=f.normal;
 bool rounded=curved(),panel=chart.w>0.;
 float seed=floor(chart.w*.25);
 vec2 spans=vec2(chart.z,mod(chart.w,4.));
 float pixel=max(length(dx),length(dy));
 float fine=(1.-smoothstep(.005,.026,pixel))*(1.-smoothstep(9.,30.,d));
 if(mirrorHeight>=0.)fine=0.;
 bool metal=k==8.||k==13.||k==18.||k==21.||k==28.||k==35.||k==36.;
 bool roof=k==3.||k==11.;
 bool timber=k==1.||k==14.||k==24.||k==10.||k==29.;
 bool soffit=roof&&g.z<-.22;
 bool lime=k==0.||k==15.;
 bool mineral=k==2.||k==12.||k==17.||k==25.||k==27.;
 #ifdef YARD_FINISH
 bool straw=k==22.;
 bool redClay=k==2.&&f.base.r>f.base.g*1.83&&f.base.r>f.base.b*2.77;
 // The same ochre, teal and ivory paints are also used for cloth and
 // lime. A closed, wheel-thrown profile identifies the glazed vessels.
 bool pot=rounded&&(k==0.||k==9.||k==15.||redClay);
 #else
 bool straw=false,redClay=false,pot=false;
 timber=timber||k==22.;
 #endif
 if(rounded)uv=vec2(.71*p.x+.53*p.y,p.z);
 if(soffit){
  f.base=mix(f.base,vec3(.114,.061,.029),.63*fade);
  k=1.;timber=true;
 }
 vec2 tx=dFdx(uv),ty=dFdy(uv),px=abs(tx)+abs(ty);
 float peck=detailNoise-.5;
 // Broad drying patches, then a short irregular damp line at the foot.
 // Only a sky-facing surface can retain a continuous film after the rain.
 float foot=1.-smoothstep(.06,1.18,high+peck*.58+(wash-.5)*.73);
 float up=smoothstep(.08,.93,g.z);
 float rain=smoothstep(.29,.67,wash*.69+detailNoise*.31);
 float wet=(.12+.66*rain)*(.19+.81*exposure)*up;
 vec2 tilt=vec2(0.);
 if(timber||straw){
   #ifdef YARD_FINISH
   // The thatcher's surface is split into strips to carry the hand-cut
   // eave silhouette. Run long fibres across their internal joins, with
   // a separate, finer layer of stems in the same direction.
   if(straw&&g.z>.328&&g.z<.921&&high>3.91&&(!panel||spans.y>.049)){
    // The crosswind barn has two perpendicular pitches. Resolve the
    // direction in its plot's surveyed frame, including the tilted gable.
    vec2 normalXY=g.xy,place=p.xy;
    vec4 apron=yardPaving[plot];
    vec2 local=p.xy-yardPlots[plot].xy;
    if(apron.z==9.&&dot(local,local)<225.){
     mat2 axis=mat2(apron.x,apron.y,-apron.y,apron.x);
     normalXY=axis*g.xy;place=axis*local;
    }
    vec2 r=vec2(p.z,abs(normalXY.x)>abs(normalXY.y)?place.y:place.x);
    float sweep=grain(vec3(r*vec2(.072,.348),.81))-.5;
    r.y+=.058*sweep;
    float sheaf=grain(vec3(r*vec2(.091,.846),.33))-.5;
    float stem=grain(vec3(r*vec2(.263,2.274),.86))-.5;
    float ray=grain(vec3(r*vec2(1.174,9.65),.94))-.5;
    float dry=1.-.32*wet+.493*(wash-.5);
    float close=1.-smoothstep(36.,81.,d);
    // Long overlapping bundles break the edge of each lift. Separate
    // the deep fissure and the straw catching light on its raised side.
    float bundle=6.07*r.y+.258*sweep+.243*sheaf+.019*r.x;
    float seamWidth=fwidth(bundle);
    float bound=filteredLine(seam(bundle),.048,seamWidth);
    float raised=filteredLine(seam(bundle-.099),.077,seamWidth);
    float join=(.223*raised-.487*bound)*(1.-smoothstep(.19,.77,seamWidth));
    vec3 strawTone=mix(vec3(.468,.263,.094),f.base,.212);
    float rye=1.58*sheaf+1.47*stem+.783*sweep+ray*.888;
    strawTone*=clamp(1.018+(rye+join)*close,.36,1.87);
    float sunDry=mix(1.,dry,close);
    f.base=mix(f.base,strawTone*sunDry,fade);
    vec3 side=normalize(vec3(-g.y,g.x,0.));
    f.normal=normalize(g+fade*close*(side*(.841*sheaf+.927*stem+ray*.522+join)-.391*sweep*cross(g,side)));
    f.rough=.914-.119*wet;
    return;
   }
   #endif
   grainSurface(f,tilt,uv,tx,ty,spans,seed,k,straw,panel,fine,fade,wet,foot,peck);
 }else if(pot||redClay){
   // A throwing ring runs around the vessel, never down the fabric UVs.
   float rib=grain(vec3(p.xy*.37,p.z*8.1));
   f.base*=1.+fade*(.18*peck+.24*(rib-.5));
   f.rough=redClay?.648:.287;
   f.coat=redClay?wet*.44:.79;
   if(pot)f.normal=normalize(f.normal+vec3(.0,.0,.054*fine*(rib-.5)));
   return;
 }else if(metal){
   bool iron=k==18.,gold=k==21.||k==35.,copper=k==13.||k==28.;
   vec2 q=uv*(iron?1.07:1.56);
   Plate a=scanFace(36,vec3(.241,.0985,.0064),q,dFdx(q),dFdy(q),.036);
   float pits=smoothstep(.398,.78,wash*.51+detailNoise*.32+.17*(1.-a.tone.g*.53));
   float oxide=gold?.14*pits:iron?.48*pits:copper?.39+.53*pits:.55*pits;
   vec3 metalTint=iron?vec3(.127,.062,.033):copper?vec3(.079,.147,.126):vec3(.142,.074,.029);
   f.base=mix(f.base,metalTint,oxide*fade*(gold?.36:.56));
   f.base*=mix(vec3(1.),a.tone,(gold?.18:iron?.59:.34)*fade);
   f.metal=(gold?.93:iron?.63:copper?.69:.82)*(1.-oxide*.68);
   f.rough=clamp((gold?.244:iron?.411:copper?.325:.286)+.216*oxide+.108*peck-.11*wet,.22,.75);
   tilt=a.relief*(gold?.89:iron?2.23:1.41);
   if(panel){
    vec2 lip=roundEdge(uv,spans,px,.0038);
    tilt+=.72*lip;f.rough-=.062*max(abs(lip.x),abs(lip.y));
   }
 }else{
   int id=61;
   vec3 mean=vec3(.208,.172,.1005);
   vec2 scale=vec2(.39);
   float shade=.744,slope=1.89,chroma=.193;
   bool smallBlock=panel&&(spans.x<.91||spans.y<.155);
   if(lime){
    if(k==15.){id=6;mean=vec3(.274,.249,.20);scale=vec2(.397);shade=.734;slope=1.42;}
   }else if(roof){
    bool slate=k==11.;
    id=slate?5:10;mean=slate?vec3(.296,.255,.194):vec3(.312,.087,.026);
    scale=(slate?vec2(.138,.165):vec2(.154,.193))/vec2(1.,max(.38,length(g.xy)));
    shade=slate?.86:.895;slope=slate?.94:.716;chroma=.073;
   }else if(k==27.||k==30.){
    id=170;mean=vec3(.334,.277,.211);scale=vec2(.484);shade=.435;slope=.34;
   }else if(k==23.){
    #ifdef YARD_FINISH
    id=0;mean=vec3(.236,.177,.113);scale=vec2(.334,.318);shade=.78;slope=.84;
    #else
    // A fired nose tile is a real object along the eave, not a brick wall.
    id=1;mean=vec3(.161,.121,.085);scale=vec2(1.1);shade=.71;slope=.67;
    #endif
   }else if(k==9.){
    id=144;mean=vec3(.287,.412,.613);scale=vec2(1.39);shade=.82;slope=1.17;chroma=.088;
   }else if((k==17.||k==2.)&&!smallBlock){
    id=66;mean=vec3(.301,.248,.15);scale=vec2(.467,.569);shade=.861;slope=1.03;chroma=.16;
   }else if(k==12.&&!panel){
    id=98;mean=vec3(.462,.386,.293);scale=vec2(.332,.294);shade=.713;slope=.829;chroma=.12;
   }else if(mineral){
    id=78;mean=vec3(.397,.278,.145);scale=vec2(.612);shade=.88;slope=.841;
   }
   vec2 off=panel?fract(seed*vec2(.61803,.40453)):vec2(0.);
   vec2 q=uv*scale+off;
   Plate a=scanFace(id,mean,q,tx*scale,ty*scale,chroma);
   vec3 paint=a.tone;
   float reflectance=clamp(a.rough,.315,.952);
   tilt=a.relief*slope;
   if(lime){
    float chips=smoothstep(.423,.742,.46*wash+.38*detailNoise+.23*foot+.12*(1.-exposure));
    // A second, larger limewash scan. Keep cracks local, preserve clean
    // panels under the arches and let the original colour show through.
    if(tier>.5&&d<46.&&mirrorHeight<0.){
     vec2 size=vec2(.359,.345);
     vec2 offset=vec2(p.x*.065+p.y*.047,0.);
     vec2 r=uv*size+offset;
     Plate b=scanFace(82,vec3(.219,.171,.100),r,dFdx(r),dFdy(r),.238);
     float w=(.126+.713*chips)*(1.-smoothstep(19.,46.,d));
     paint=mix(paint,b.tone,w);tilt=mix(tilt,2.16*b.relief,w);
    }
    paint*=1.+.286*(wash-.5)+.18*peck+.219*tilt.y;
    reflectance=.804+.083*peck;
    f.coat=.085*wet;
   }else if(roof){
    // Each scan contains its own overlapping courses and water channels.
    // A little cool skylight pools in the hollows of the terracotta.
    float trough=1.-smoothstep(.36,1.08,paint.g);
    paint*=1.+.37*(wash-.5)-.16*trough;
    reflectance=clamp(.614+.19*(a.rough-.71)+.083*peck-.26*wet,.31,.84);
    f.coat=wet*(.38+.47*trough);
   }else if(mineral){
    float alabaster=k==27.?1.:0.;
    reflectance=mix(.74,.443,alabaster)+.18*(a.rough-.79)+.12*peck-.19*wet;
    paint*=mix(vec3(.81,.84,.88),vec3(1.145,1.103,1.06),smoothstep(.21,.744,wash));
    if(!panel&&abs(g.z)<.28&&(k==2.||k==12.||k==17.)){
     stoneBeds(paint,tilt,uv,px,peck,k,k==12.?.88:.694);
    }
    f.coat=wet*(k==27.?.944:.787);
    if(panel){
     vec2 edge=roundEdge(uv,spans,px,(k==27.?.005:.0107)+.008*peck);
     tilt+=edge*.702;paint+=vec3(.126)*max(abs(edge.x),abs(edge.y));
    }
   }else if(k==30.){
    vec2 cell=uv*13.74;
    float mortar=max(lattice(cell.x,.037),lattice(cell.y,.037));
    paint*=1.-.587*mortar;f.coat=.762*(1.-mortar);reflectance=.35;
   }else if(k==9.)reflectance=.864;
   f.base*=mix(vec3(1.),max(vec3(.1),paint),fade*shade);
   f.rough=reflectance;
   if(mineral||lime){
    float wick=(.12+.61*rain)*foot*(1.-smoothstep(.21,.82,abs(g.z)));
    f.base*=1.-fade*((lime?.139:.242)*wet+.338*wick);
    f.rough-=.086*wick;
   }
 }
 if(rounded)return;
 f.normal=faceRelief(g,dx,dy,tx,ty,tilt*fade);
}
`+optics;
