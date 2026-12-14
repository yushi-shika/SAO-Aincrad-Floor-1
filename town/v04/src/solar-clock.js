// Local time on the floating plain. Keep the late-afternoon line through
// the two perforated stones exact. A tilted circle on the celestial sphere
// gives a continuous path at midnight and prevents a zenith singularity.
export const originalHour=16.5;
export function solarClock(U){
 U.loftHour??={value:originalHour};
 const {PI,sin,cos,asin,atan2,max,min}=Math;
 const d=U.sun.value,base=d.clone(),key=U.solar.value.clone(),k=PI/12;
 const sinIncline=base.z/cos((originalHour-12)*k),cosIncline=Math.sqrt(1-sinIncline*sinIncline);
 const baseA=atan2(base.x,base.y)-atan2(sin((originalHour-12)*k),cosIncline*cos((originalHour-12)*k));
 const radial=U.dayArc.value,hemisphere=U.skyTime.value;
 const smooth=(a,b,q)=>{const x=min(1,max(0,(q-a)/(b-a)));return x*x*(3-2*x)};
 let previous;
 return hour=>{
  if(!Number.isFinite(hour))hour=originalHour;
  const h=(hour%24+24)%24;
  U.loftHour.value=h;
  if(h===previous)return false;
  const abrupt=previous==null||Math.abs(Math.sin((h-previous)*k/2))>.0037;
  previous=h;
  const t=(h-12)*k,v=cos(t),w=sin(t);
  const x=sin(baseA)*v*cosIncline+cos(baseA)*w;
  const y=cos(baseA)*v*cosIncline-sin(baseA)*w;
  const z=v*sinIncline;
  const dawn=1-smooth(-.201,.155,z),night=1-smooth(-.18,.185,z);
  const direct=smooth(-.059,.156,z),blue=smooth(base.z,.737,z);
  const orange=(1-smooth(.043,base.z,z))*smooth(-.195,.059,z);
  // The moon casts a soft secondary light only after the daylight fades.
  // At the handover both sources are below the local cloud horizon.
  const moon=z<-.067;
  if(moon)d.set(-x,-y,max(.086,-z)).normalize();
  else d.set(x,y,max(.045,z)).normalize();
  if(h===originalHour)d.copy(base);
  const moonlight=.094*(1-smooth(-.247,-.07,z));
  const warm=1-smooth(.011,base.z,z);
  U.solar.value.set(key.x*(1+.076*blue)*direct+.51*moonlight,
    key.y*(1+.205*blue-.439*warm)*direct+.73*moonlight,
    key.z*(1+.486*blue-.648*warm)*direct+1.44*moonlight);
  U.twilight.value=night;
 if(U.sunPhase)U.sunPhase.value=min(1,max(0,(h-6)/12));
  // True solar vector stays continuous across the handover. The painted
  // environment is static except for its solar core. The live core also
  // reaches water, glazing, instruments and wet paving through this basis.
  radial.set(x,y,z,orange);
  hemisphere.set(blue,dawn,1-smooth(.004,.105,Math.abs(z-base.z)+Math.abs(x-base.x)+Math.abs(y-base.y)),moon?1:0);
  return abrupt;
 };
}

