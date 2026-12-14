// Air is densest close to the fields. Preserve the horizontal ground
// sightline, but keep the road legible when looking down from open sky.
export const aerialDepth=`
#ifndef FIRST_AERIAL_DEPTH
#define FIRST_AERIAL_DEPTH
float pathInAir(float dist,float fall,float alt){
 float viewDown=clamp(fall/max(1.,dist),0.,1.);
 float high=smoothstep(59.,412.,alt)*smoothstep(.012,.238,viewDown);
 return mix(1.,.072+.123*(1.-viewDown),high);
}
#endif
`;

