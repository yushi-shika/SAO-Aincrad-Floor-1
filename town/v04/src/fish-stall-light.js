// A metric chart follows each flank. Reconstruct axes from its Jacobian
// before staggering adjacent rows. Suppress scale relief on the smooth
// gill cover and once a row is too small to resolve.
export const fishStallShade = `
vec3 fishScaleLight(vec3 color,vec3 n,vec3 eye,vec3 p,vec3 dx,vec3 dy,vec2 uv,vec2 gx,vec2 gy,float ao,float sunlit,float fade,float d,inout Finish fishF){
 float nearScale=1.-smoothstep(2.2,9.5,d);
 float screen=max(length(gx),length(gy))*.125;
 float orient=sign(gx.x*gy.y-gx.y*gy.x);
 float resolve=abs(orient)*nearScale*(1.-smoothstep(.00086,.0042,screen));
 vec3 U=(dx*gy.y-dy*gx.y)*orient,V=(dy*gx.x-dx*gy.x)*orient;
 vec3 t1=U*inversesqrt(max(1.e-21,dot(U,U)));
 vec3 t2=V*inversesqrt(max(1.e-21,dot(V,V)));
 // The zero meridian of the chart follows the rear of the gill
 // cover. A pale rolled lip borders a crescent of occlusion. Near the
 // crown and throat the crease disappears into uninterrupted skin.
 float cover=(1.-smoothstep(.174,.362,abs(uv.y-.035)))*nearScale;
 float width=max(.0018,screen*4.);
 float cleft=(1.-smoothstep(.004,.008+width,abs(uv.x+.006)))*cover;
 float edge=(1.-smoothstep(.003,.033+width,abs(uv.x-.024)))*cover;
 float cheek=smoothstep(-.04,.04,uv.x)*(1.-smoothstep(.14,.43,uv.x))*cover;
 float imprint=1.-smoothstep(-.09,.035,uv.x);
 resolve*=imprint;
 vec2 q=uv*vec2(17.,15.);
 // Fish face +u. Each scale's thin aft lip overlaps the next column.
 q.y+=.5*mod(floor(q.x),2.);
 vec2 cell=fract(q)-.5;
 vec2 ij=mod(floor(q),257.);
 float cellId=fract(52.982*fract(dot(ij,vec2(.06711056,.00583715))));
 float shell=cell.x+.5-.94*cell.y*cell.y;
 float rim=(1.-smoothstep(.018,.18,abs(shell)))*resolve;
 float dome=smoothstep(-.12,.29,shell)*(1.-smoothstep(.35,.5,abs(cell.y)))*resolve;
 float slime=grain(p*11.4);
 float mottle=grain(p*3.8)-.5;
 vec3 scaleN=normalize(n+(t1*(.063-.103*shell)+t2*(cell.y*.19))*dome+t1*(.088*cleft-.143*edge)+nearScale*vec3(.024*(slime-.5)));
 float nv=clamp(dot(scaleN,eye),.02,1.);
 // Guanine silver-aqua-rose Fresnel iridescence strongest on pale flanks at grazing angles.
 float luma=dot(color,vec3(.299,.587,.114));
 float flankSilv=smoothstep(.08,.48,luma);
 float grazing=fifth(1.-nv);
 vec3 irid=mix(vec3(.92,1.06,1.12),vec3(1.10,.96,1.05),sat(.5+sin(nv*7.5+2.3*(cellId-.5)*resolve)*.5));
 vec3 base=color*(.92+.18*mottle+.053*dome-.094*rim);
 base=mix(base,base*irid,flankSilv*(.18+.42*grazing)*nearScale);
 base*=mix(vec3(1.),vec3(.97,1.045,1.08),cheek);
 base*=1.+.21*edge;
 base=mix(base,base*vec3(.49,.25,.21)+vec3(.014,.003,.002),cleft);
 // PBR finish: moist brine clearcoat over subtly metallic silvery scale flank.
 fishF=Finish(base,scaleN,clamp(.21+.14*slime+.08*rim,.16,.52),.08+.36*flankSilv,.48+.36*dome);
 vec3 lit=finishLight(fishF,n,eye,ao,sunlit,fade,d);
 // Subtle wet micro-glint on individual sunlit scale crowns without aliasing.
 vec3 H=normalize(eye+sun+vec3(1.e-6));
 float glint=pow(sat(dot(scaleN,H)),68.)*(.28+.72*cellId)*resolve*sunlit;
 lit+=solar*glint*(.074+.12*flankSilv);
 return lit;
}

// Hand-blown sea-glass fishing float optics: internal bubble flecks, thick-wall
// Beer-Lambert rim deepening, sunlit transmission glow & curved sky reflection.
vec3 seaGlassLight(vec3 tint,vec3 n,vec3 eye,vec3 p,float ao,float sunlit,float fade,float d){
 float nearG=1.-smoothstep(6.,28.,d);
 float wave=grain(p*4.8)-.5;
 float bubble=grain(p*27.3);
 float speck=smoothstep(.76,.91,bubble)*nearG;
 vec3 N=normalize(n+nearG*vec3(.032*wave,.028*wave,.036*(bubble-.5)));
 vec3 R=reflect(-eye,N);
 vec3 H=normalize(eye+sun+vec3(1.e-6));
 float nv=clamp(dot(N,eye),.015,1.),nl=sat(dot(N,sun)),nh=sat(dot(N,H));
 float fres=0.045+0.82*fifth(1.-nv);
 // Thick blown-glass wall absorption: deeper saturated color near grazing rim,
 // brighter translucent glow through center and opposite the sun.
 float wall=1.-nv;
 vec3 glassTint=mix(tint*1.28,tint*tint*.82,smoothstep(.15,.85,wall));
 vec3 air=streetSky(N,ao);
 vec3 refl=streetReflection(R,air,.09+.06*(1.-nearG),ao);
 float sunSpec=.18*lobe(nv,nl,nh,.0042)+.035*lobe(nv,nl,nh,.045);
 // Sunlit internal caustic transmission glow + internal trapped air bubble sparkles.
 float backLit=pow(sat(dot(-eye,sun)*.5+.5),2.4)*sunlit;
 vec3 transmit=glassTint*(air*(.42+.58*ao)+solar*(.18+.95*nl*sunlit+.78*backLit*(.35+.65*nv)));
 transmit+=vec3(.75,.90,.92)*speck*(.08+.18*sunlit)*ao;
 vec3 outCol=mix(transmit,refl*(.55+.45*ao),fres*.78)+solar*sunSpec*sunlit;
 return mix(tint*.62,outCol,fade);
}
// Crushed ice has a wet, broken surface with cool blue shadow and
// warm transmitted light around the high, exposed chips.
vec3 iceLight(vec3 p,vec3 color,vec3 n,vec3 eye,float ao,float sunlit,float d,float px){
 float crystal=1.-smoothstep(.002,.014,px);
 float air=grain(p*13.4);
 vec3 facet=vec3(grain(p*31.6),grain(p.zxy*26.3),grain(p.yzx*20.3))-.5;
 vec3 N=normalize(n+facet*crystal*.34);
 float wet=smoothstep(.38,.70,air)*crystal;
 float glare=fifth(1.-sat(dot(eye,N)));
 vec3 sky=streetSky(n,ao);
 float facing=sat(.23+.77*dot(N,sun));
 vec3 cold=color*(.92+.18*air+.18*facet.x*crystal);
 vec3 lit=cold*((.42+.63*ao)*sky+.84*solar*facing*sunlit);
 vec3 R=reflect(-eye,N);
 float rim=(.036+.41*glare)*(.84+.33*wet);
 vec3 h=normalize(eye+sun+vec3(.00001));
 float spec=pow(sat(dot(N,h)),38.+65.*wet)*(.16+.6*wet);
 lit+=sky*(rim+.32*max(0.,R.z)*wet)*ao+solar*sunlit*spec;
 return lit;
}

`;
