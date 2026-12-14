// Outlets are registered by the building kit, in the very frame in which
// the mason laid the lip. Distances are metres, durations are seconds.
// z(u)=z0+(z1-z0)*u + sweep*u*(1-u). Its second derivative in real time
// is -g. A particle's flight time, not arc length, drives all streaks.
import {mustArc} from './press-channel.js';
import {fountainCourses} from './fountain-outlets.js';
import {cressCourse} from './cress-source.js';
import {dewCourses} from './dew-courses.js';
const {PI,cos,sin,hypot,sqrt,max,min}=Math;
export const gravity=9.807;
// This is also the epoch of each bead in the acoustic engine.
export const dropPeriod=1.61,dropRelease=.335;
export function dropOffset(frame,q){
 if(q.echo)return dropPeriod-q.echo;
 return q.drip&&frame.form!=='liftPump'?dropPeriod*(.5+.49*Math.sin(q.seed*4.4141)):0;
}
export function courses(frame){
 const {form,params}=frame,out=[];
 function path(a,b,r,sweep,options={}){
  const dt=sqrt(2*sweep/gravity),v0=[(b[0]-a[0])/dt,(b[1]-a[1])/dt,(b[2]-a[2]+sweep)/dt];
  const pressure=hypot(...v0);
  if(!(dt>0&&pressure>.015&&r>0))throw Error('Invalid outlet: '+frame.site);
  const world=([x,y,z])=>[frame.x+frame.c*x+frame.s*y,frame.y-frame.s*x+frame.c*y,frame.z+z];
  const start=world(a),end=world(b);
  out.push({start,end,dt,r,v0:[frame.c*v0[0]+frame.s*v0[1],frame.c*v0[1]-frame.s*v0[0],v0[2]],
   pressure,seed:2.3183*(out.length+1)+.19371*frame.x+.1131*frame.y,...options});
 }
 switch(form){
 case 'hazel':case 'chalk':dewCourses(frame,path);break;
 case 'must':mustArc(params[0],path);break;
 case 'rose':case 'arcade':case 'monastery':case 'heron':fountainCourses(form,path);break;
 case 'cress':cressCourse(path);break;
 case 'liftPump':
  // A pendant drop and the much smaller trailing bead share a wet seat.
  path([-.441,0,1.375],[-.472,-.008,.564],.0072,.766,{drip:true,limit:.178});
  path([-.44,.002,1.375],[-.469,.005,.564],.0047,.792,{drip:true,echo:.149,limit:.129});
  break;
 case 'kiln':path([0,.554,1.158],[0,.134,.828],.056,.323,{limit:.443,bore:.14});break;
 case 'verdigris':path([0,-.876,-.037],[0,-1.439,-1.115],.078,1.078,{limit:.64,bore:.22});break;
 case 'carp':{
  const [h,level]=params;
  // The carp drains an open channel. At the lip the lower half of
  // the pipe is filled, with a shallow convex free surface above it.
  // Use the equivalent circular radius to preserve flux downstream.
  const r=.379*Math.sqrt(.5*(1.+.19*(1.+.66*.25)));
  path([0,-1.214,h-.111],[0,-3.51,level],r,h-.111-level,{cascade:true,bore:.758,limit:4.56});break;
 }
 }
 return out;
}
export function parcel(q,t){
 const {v0,start:a}=q;
 return [a[0]+v0[0]*t,a[1]+v0[1]*t,a[2]+t*(v0[2]-.5*gravity*t)];
}
export function aperture(q,t){
 const [vx,vy,vz]=q.v0,speed=hypot(vx,vy,vz-gravity*t);
 // Preserve volumetric flux up to the point where air is entrained.
 return q.r*sqrt(q.pressure/max(.02,speed));
}
