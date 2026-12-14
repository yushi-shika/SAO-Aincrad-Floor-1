// Rain first settles in the two cart ruts. A high spot keeps the lighter
// broken shell of the road. Coarse washed stone shows through in small bays
// as the compacted shoulder gives way to the plants. All distances in metres.
export const roadbed=`
vec3 washTrack(vec3 p,vec3 old,float r,float d,vec3 ray,float large,float damp,
  float local,float grit,vec3 grass,vec3 fine,vec3 chips,vec3 leaf,vec2 side){
 vec2 q=p.xy;
 float roll=pastureNoise(vec3(q*.484+vec2(5.72,3.13),p.z*.49),.39);
 float grit0=pastureNoise(vec3(q.yx,p.z)*vec3(1.47,.76,1.),4.13);
 float seam=pastureNoise(vec3(p.yx,p.z+23.),.113);
 float wheelDrift=(roll-.5)*.736+(local-.5)*.231+.087*(grit-.5);
 float gauge=1.019+.193*(large-.5);
 float wheel=r-gauge+wheelDrift;
 float pressure=clamp(.483+2.17*(large-.5)+1.43*(local-.5),.12,1.);
 float wear=abs(wheel)+.058*(grit0-.5);
 float bed=1.-smoothstep(.022,.094+.084*pressure,wear);
 float ooze=1.-smoothstep(.096,.337+.077*pressure,wear);
 float raised=smoothstep(.076,.143,wear)*(1.-smoothstep(.179,.292,wear));
 float wet=smoothstep(.512,.681,.574*seam+.426*roll+.229*(local-.5)+.162*(fine.g-1.));
 float puddle=bed*smoothstep(.537,.892,wet-.275*(chips.g-1.));
 float scatter=smoothstep(.448,.657,.535*grit+.29*roll+.175*local+.244*(chips.g-1.));
 float outer=1.-smoothstep(2.33,3.18,r);
 float pebbles=(.037+.388*smoothstep(1.03,1.842,r)+.387*raised+.141*wet)*(.231+.93*scatter)*(.28+.82*smoothstep(.36,.58,local+.42*(seam-.5)))*(1.-.739*bed);
 vec3 pale=vec3(.265,.212,.161)*(.721+.432*large+.174*local);
 vec3 clay=vec3(.14,.099,.071)*(.78+.32*grit);
 vec3 soil=mix(clay,pale,clamp(.608+2.45*(roll-.5)+1.143*(local-.5)+.399*(grit-.5)+.21*raised,.02,1.));
 vec3 powdered=soil*clamp(.113+.896*fine,.234,1.963);
 vec3 broken=vec3(.213,.181,.149)*clamp(chips,.239,1.95)*(1.04+.72*(grit0-.5));
 vec3 earth=mix(powdered,broken,clamp(pebbles,0.,.88));
 float sunSide=dot(sun.xy,side)*clamp(10.*wheel,-1.,1.);
 earth*=1.+(.076+.104*wet)*raised+.123*sunSide*(ooze-bed)
           -(.217*pressure+.315*wet)*ooze-.21*bed;
 vec3 skyTint=vec3(.077,.102,.151);
 float gloss=pow(clamp(1.-ray.z,0.,1.),2.);
 earth+=skyTint*(.099+.726*gloss)*ooze*wet*wet;
 // Reflection lobes break at the high grains. Restrict specular to the
 // wheel depression so the track never resembles a pair of metal rails.
 float valley=clamp(.521+.539*(chips.g-1.)+.19*(leaf.r-1.),.02,.98);
 vec2 tilt=.15*(vec2(grit0,grit)-.5)-.074*side*wheel;
 vec3 n=normalize(vec3(tilt,1.));
 float gleam=pow(max(0.,dot(reflect(-ray,n),sun)),186.);
 float frost=clamp(.191+.923*gloss,0.,1.);
 earth=mix(earth,vec3(.033,.022,.017)+skyTint*(1.05+.399*valley),puddle*frost*.647);
 earth+=min(solar,vec3(5.))*.037*gleam*puddle*(.59+.46*grit);
 // Break the verge in broad scallops and individual leaf clusters. Loss
 // of height in the material mask lets grass through before the colour mix.
 float heightMask=.145*clamp(grass.g-chips.g,-1.7,1.7);
 float edge=r+1.39*(roll-.5)+1.74*(local-.5)+1.24*(grit-.5)+1.012*(grit0-.5)+heightMask;
 float fold=smoothstep(1.668,2.294,edge);
 float median=(1.-smoothstep(.024,max(.29,.576+1.361*(local-.5)),max(0.,r+.179*(grit-.5)+.107*(grit0-.5)+heightMask)))*(.109+.89*smoothstep(.316,.596,.393*seam+.241*large+.366*local));
 float turf=max(fold,median*.863);
 vec3 shade=mix(vec3(.089,.113,.018),vec3(.172,.196,.039),smoothstep(.331,.691,.493*damp+.33*large+.177*roll));
 vec3 weeds=shade*clamp(.137+.868*grass,.107,2.21)*(.87+.33*grit0);
 float thatch=smoothstep(.332,.685,local+.481*(leaf.g-1.));
 weeds=mix(weeds,vec3(.196,.138,.058)*clamp(.267+.679*leaf,.17,2.1),.411*thatch*(1.-fold*.636));
 vec3 track=mix(earth,weeds,turf);
 track*=1.-.138*(1.-smoothstep(.011,.236,abs(edge-2.291)))*scatter;
 return mix(old,track,outer*(1.-smoothstep(39.,152.,d))*.955);
}
`;
