import {tau,around,masonry,cream,stone,grey,joint,shadow,soffit,bronze,gilt,slate,copper,glass,watch} from './spire-masonry.js';
import {star,light,wheel} from './spire-glass.js';

// Each step comes inwards from the footprint of the old 299 m drum.
// The south light and the nearest pair of flying ribs frame the entrance.
export function lower(){
 const b=masonry(),{detail,turn,box,plaque,arch}=b;
 // The old roof has 24 projecting stones whose tops are at 98.726.
 // The coarsest mesh omits the last parapet. Seat the skirt beneath
 // its last complete course and close it all the way to the axis.
 turn(96,[[94.21,0],[94.21,139.82,shadow],[95.44,141.07,joint],[96.63,145.01,grey],[99.33,145.42,grey],
  [100.03,146.64,cream],[101.32,146.64,stone],[101.4,141.81,copper],
  [105.34,138.3,slate],[105.34,129.6,grey]]);
 turn(48,[[104.2,131.5],[108,132.3,bronze],[110.2,128.8,stone],[171.6,128.8,joint],
  [174,135.22,soffit],[176,136.42,cream],[183.56,136.42,grey],
  [186.73,142.19,soffit],[189.82,142.19,stone],[193.35,133.4,copper],
  [193.35,129.2,grey],[203.6,129.2,joint],[205,139,soffit],[207.36,139,cream],
  [210.3,131.65,copper],[210.3,0,grey]]);
 around(24,(a,i)=>{
  light(b,a,0,129.14,112.42,22.4,56.1,i,true);
  detail(1);
  box(a,0,133.72,109.85,30.33,6.89,2.31,grey);
  plaque(a,0,136.57,179.7,23.7,5.01,slate);
  for(const s of [-1,1])plaque(a,s*7.5,136.7,179.7,7.7,.59,bronze);
  star(b,a,0,136.73,179.7,3.18);
  const p=a+tau/48;
  detail(0);
  turn(6,[[101.15,8.81],[113.3,8.32,stone],[116.9,6.47,cream],[169.7,6.47,grey],[175.8,8.06,stone],[188,7.5,stone]],p,135.94);
  detail(1);
  turn(8,[[103.64,9.47],[106.16,9.47,cream],[107.02,8.22,bronze]],p,135.94);
  turn(8,[[164.89,6.25],[166.32,7.82,soffit],[169.17,7.82,cream],[170.54,6.61,bronze]],p,135.94);
  box(p,0,141.53,142.2,2.56,2.76,44.8,stone);
  detail(2);
  plaque(p,0,143,141.97,.63,42.7,copper);
  for(const s of [-1,1]){
   box(p,s*3.51,140.15,140.8,1.78,2.66,46.31,stone);
   box(p,s*3.51,140.16,161.97,2.32,3.16,1.4,bronze);
   box(a,s*7.2,136.39,110.63,13.63,3.53,.835,gilt);
  }
  box(p,0,142.1,178,6.4,3.87,5.65,grey);
  star(b,p,0,144.15,178,2.26,3);
 });
 detail(1);
 turn(72,[[183.19,135.7],[184.22,139.14,gilt],[185.93,139.14,copper],[186.24,137.3,bronze]]);
 turn(72,[[202.49,132.61],[204.09,137.33,stone],[204.57,137.33,gilt]]);
 around(48,(a,i)=>{
  detail(1);
  box(a,0,131.46,198.5,3.61,6.35,11.54,stone,false);
  detail(0);
  for(const s of [-1,1])plaque(a,s*4.17,129.53,198.5,2.08,8.2,(i+(s<0?0:1))%4<2?watch:glass);
  detail(2);
  box(a,0,131.9,201.83,5.08,6.64,1.13,cream);
  detail(3);
  for(const s of [-1,1])box(a,s*3.86,134.68,190.43,1.34,5.4,2.12,bronze);
 },tau/96);
 return b.finish();
}

function turret(b,a,r,z,w,h){
 const {detail,turn,box,plaque,arch}=b;
 const f=z+h*.61;
 detail(0);
 turn(8,[[z,w],[z+h*.22,w*.97,grey],[z+h*.27,w*.84,stone],[f,w*.84,stone],[f+.024*h,w,cream],
  [f+.052*h,w,copper],[f+.074*h,w*.8,slate],[z+h*.92,w*.213,copper],[z+h,w*.037,bronze],[z+h,0,gilt]],a,r);
 detail(1);
 turn(8,[[z+h*.25,.85*w],[z+h*.25,.98*w,joint],[z+h*.275,.98*w,cream],[z+h*.296,.85*w,bronze]],a,r);
 const start=z+h*.3,end=f-.071*h;
 around(4,u=>{
  // Place each lancet in the tangent frame of its little octagon.
  const angle=a+u,x=-r*Math.sin(u),offset=r*Math.cos(u)+w*.782;
  detail(0);
  plaque(angle,x,offset,(end+start)*.5,.343*w,end-start,Math.cos(u)>.5?watch:glass);
  detail(2);
  box(angle,x,offset,end,.493*w,w*.13,.018*h,cream);
  if(r>76){
   plaque(angle,x,offset+.12,start+.46*(end-start),.042*w,.94*(end-start),gilt);
   plaque(angle,x,offset+.14,start+.72*(end-start),.34*w,.0068*h,bronze);
   arch(angle,x,offset+.12,end,.17*w,.19*w,.055*w,0,bronze,6);
   box(angle,x,offset,start,.568*w,w*.19,.019*h,cream);
  }
  for(const side of [-1,1])box(angle,x+side*.242*w,offset,(start+end)*.5,.09*w,.126*w,end-start,grey,false);
  detail(1);
 });
 detail(2);
 if(r>76){
  turn(8,[[z+.119*h,.95*w],[z+.147*h,1.049*w,cream],[z+.17*h,1.049*w,bronze],
   [z+.195*h,.954*w,slate]],a,r);
  turn(8,[[f+.077*h,.765*w],[f+.098*h,.803*w,gilt],[f+.111*h,.701*w,copper]],a,r);
 }
 turn(8,[[f-.017*h,.836*w],[f,.988*w,soffit],[f+.015*h,1.016*w,gilt]],a,r);
 turn(8,[[z+.896*h,.252*w],[z+.907*h,.291*w,gilt],[z+.93*h,.251*w,gilt],[z+.932*h,.19*w,bronze]],a,r);
}
export function arcade(){
 const b=masonry(),{detail,turn,box,bridge,arch,plaque}=b;
 // Daylight separates the outer ambulatory from the octagonal central stair.
 turn(16,[[209,89.1],[216,89.1,stone],[218,84.8,cream],[323.4,84.8,joint],[326.7,90,stone],
  [336.2,93.2,grey],[337,105,soffit],[341.7,105,cream],[342,0,grey]]);
 turn(48,[[323,117],[323,134,soffit],[328,135.1,cream],[330.7,136.03,bronze],[334.94,136.03,stone],
  [340.7,126.11,copper],[340.7,103,grey],[337.76,103,joint],[323,117,soffit]]);
 around(16,(a,i)=>{
  const p=a+tau/32;
  detail(0);
  turn(6,[[209,9.2],[222,8.82,grey],[226,6.6,cream],[286.2,6.6,stone],[290.1,10.97,cream],[295,10.97,stone],[327,9.5,grey]],p,127.04);
  arch(a,0,132.26,288.38,18.56,34.97,6.31,13.48,stone,8);
  // The spandrels above the openings descend to the springings.
  detail(1);
  for(const s of [-1,1]){
   box(a,s*19.67,123.4,317.87,8.64,12.84,16.22,grey);
   box(a,s*20.42,123.84,302.37,5.84,10.63,19.2,grey);
  }
  arch(a,0,133.01,288.38,18.66,34.97,1.37,1.26,cream,12);
  arch(a,0,133.44,288.38,20.69,36.86,1.21,1.21,copper,12);
  box(a,0,132.29,323.08,6.82,5.26,8.1,cream);
  turn(8,[[279.36,6.14],[280.03,7.9,bronze],[281.87,7.9,cream],[282.71,6.18,stone]],p,127.04);
  box(p,0,132.64,254.01,3.48,4.13,62,cream);
  light(b,a,0,83.85,225,21.9,89.3,i);
  if(i%2===0)wheel(b,a,134,291.18,17.73);
  detail(2);
  for(const s of [-1,1]){
   box(p,s*3.42,131.21,254.01,2.17,3.92,57,grey);
   plaque(p,s*3.42,133.28,254.01,.68,55.63,gilt);
  }
  detail(3);
  for(let j=0;j<9;j++){
   const d=(j+.5)*Math.PI/9;
   arch(a,0,133.51,288.38,20.1,36.42,3.93,.0,j===4?cream:grey,2,d-.041,d+.041);
  }
 });
 around(8,(a,i)=>{
  // A satellite flèche on each compound pier, joined to the high landing
  // by two open-sided flying buttresses at different inclinations.
  detail(0);
  turn(8,[[209,15.36],[268.32,13.62,grey],[307.2,14.71,stone],[345.1,14.71,stone],[345.1,0,grey]],a,125);
  bridge(a,126,344,77,386,6.68,13,41,stone);
  bridge(a,124,383,76,443,5.23,8.17,48,cream);
  detail(1);
  for(const [z,y,w,c] of [[344,386,7.38,41],[383,443,6.02,48]])bridge(a,126,z+2.91,76,y+2.91,w,3.32,c,copper);
  turret(b,a,125,333,15.83,155+(i%2)*15);
  detail(2);
  box(a,0,138.65,286.51,4.62,4.67,76.36,grey);
  plaque(a,0,141.04,281.89,1.64,61.5,copper);
  box(a,0,137.3,255,8.44,7.65,5.03,cream);
  // Tied shafts between the first arches. Projecting mouldings mark
  // the three landings behind the solid wall of the stair turret.
  turn(8,[[219.44,14.91],[221.1,16.38,soffit],[225.91,16.38,cream],
   [227,15.72,copper],[227,13.7,grey]],a,125);
  turn(8,[[298.11,14.21],[299.45,16.12,soffit],[302.1,16.12,stone],
   [303.6,15.42,gilt],[305.3,13.93,grey]],a,125);
  turn(8,[[324.8,14.17],[327.3,16.75,soffit],[330.32,16.75,cream],[331,16.95,gilt],
   [332.3,16.95,copper],[336.2,14.75,slate]],a,125);
  star(b,a,0,141.3,318,4.89);
  for(const s of [-1,1]){
   box(a,s*5.87,137.95,276.4,2.96,4.88,96.08,stone);
   plaque(a,s*5.87,140.46,262.49,.798,66.,bronze);
   box(a,s*5.87,138.911,296.69,4.19,4.86,4.68,cream);
  }
  detail(3);
  for(const z of [238.57,277.12]){
   box(a,0,140.1,z,6.64,3.98,15.21,grey);
   plaque(a,0,142.18,z,5.11,13.96,slate);
   star(b,a,0,142.3,z,2.341,3);
  }
 },tau/16);
 return b.finish();
}

// Upper stair, held between the eight corner towers. The tops of their roofs
// clear the 510 m landing and break the profile of the next gallery.
export function lantern(){
 const b=masonry(),{detail,turn,box,plaque,arch,bridge}=b;
 turn(8,[[341,89],[348,88.3,stone],[354,84.32,cream],[484,84.32,grey],[501,92,stone],[506.3,92,gilt],
   [517.2,81.88,copper],[519.5,78.92,grey],[539,78.92,joint],[543,85,cream],[548,85,stone],
   [555,79,slate],[555,0,grey]]);
 around(8,(a,i)=>{
  detail(0);
  box(a,0,78,417,25,4.71,112,joint);
  const p=a+tau/16;
  turn(6,[[341,12.6],[381,11.32,grey],[486,11.32,stone],[501,17.1,cream],[508,17.1,stone]],p,86.71);
  for(const s of [-1,1])light(b,a,s*13.02,81.41,359.71,20.61,124.9,i+(s<0?3:0));
  detail(1);
  box(a,0,81,414,4.96,10.6,120,stone);
  box(a,0,81.2,352,54.35,12.65,4.4,cream);
  arch(a,0,84.21,445.5,25.3,44.68,3.5,6.66,stone);
  for(const s of [-1,1])box(a,s*26.41,81.21,400,5.1,8.72,95,stone);
  box(a,0,82.39,491.41,10.1,10.7,9.8,cream);
  turn(8,[[415,10.45],[421.2,12.87,soffit],[427.8,12.87,cream],[430.13,10.4,bronze]],p,86.71);
  detail(2);
  for(const s of [-1,1]){
   plaque(a,s*26.41,85.69,401,1.25,90,bronze);
  }
  arch(a,0,84.52,445.5,26.3,45.28,1,0,bronze,10);
  star(b,a,0,88,491.13,4.41);
  plaque(a,0,86.42,413.5,1.82,110.1,copper);
  for(const z of [379.8,448.87]){
   box(a,0,85.1,z,7.69,4.21,6.06,grey);
   star(b,a,0,87.3,z,3.299,3);
  }
  detail(0);
  turret(b,p,86.71,493,16.82,186);
  bridge(p,88,549,38,598,5,11,39,grey);
  bridge(p,88,587,38,692,4.13,8.6,53,stone);
  detail(1);
  bridge(p,88,590,38,695,4.9,3.7,53,copper);
 });
 around(32,a=>{
  detail(1);
  box(a,0,77.4,529.8,4.02,7.21,23.34,cream,false);
  detail(2);
  plaque(a,0,81.07,530,1.08,19,stone);
 });
 return b.finish();
}

export function belfry(){
 const b=masonry(),{detail,turn,box,bridge,arch}=b;
 turn(8,[[554,39.5],[694,39.5,joint],[702,58,stone],[705,66,soffit],[712,66,cream],[720,69,bronze],[737,61,copper],
  [743,54,stone],[808,54,grey],[815,61,cream],[820,61,stone],[829,50,copper],[829,0,grey]]);
 around(8,(a,i)=>{
  const p=a+tau/16;
  detail(0);
  turn(6,[[554,10.21],[578,9.68,stone],[677,7.94,stone],[696,11.1,cream],[706,11.1,stone]],p,62.47);
  arch(a,0,65.8,654.6,17.32,46.6,7.39,11.23,stone,6);
  light(b,a,0,37.82,573,20.7,112,i);
  light(b,a,0,50.86,744,22.7,59,i);
  detail(1);
  arch(a,0,67.13,654.6,17.42,46.71,1.72,2.5,cream,10);
  box(p,0,64.6,614.28,4.71,11.64,93.3,grey);
  bridge(p,65,674,37,690,4.32,6,23,grey);
  wheel(b,a,66.48,660.5,16.3,6);
  detail(0);
  box(p,0,52.46,777.4,9,10.1,79.6,stone);
  turret(b,p,52.46,805,11.6,155);
 });
 return b.finish();
}

export function heights(){
 const b=masonry(),{detail,turn,box,arch,bridge}=b;
 turn(8,[[827,35],[833,29.82,stone],[1005,29.82,grey],[1023,51,stone],[1031,51,cream],[1047,43,copper],[1247,43,stone],
  [1254,48,bronze],[1270,48,cream],[1281,37,copper],[1281,0,joint]]);
 around(8,(a,i)=>{
  const p=a+tau/16;
  detail(0);
  box(p,0,46.55,926,9.73,10.21,197,stone);
  arch(a,0,45.9,956,11.56,60.28,6.78,11,cream,5);
  box(p,0,42.01,1144,8.1,9.3,224,stone);
  bridge(p,55,849,28.4,921,3.09,7,34,stone,3);
  detail(1);
  for(const [r,z,h] of [[28.38,850,134],[40,1063,167]])light(b,a,0,r,z,15.62,h,i);
  if(i%2===0){
   detail(0);
   bridge(p,28.6,980,54,1089,3.87,10,8,grey,3);
   bridge(p,53,1149,41,1195,3.7,5,22,stone,3);
   turret(b,p,53,1064,9.39,162);
  }
 });
 return b.finish();
}

// Above the first cloud, stone changes section again. Each flight starts
// with a narrow through-gallery, opens onto a canted lookout and steps back
// to a masonry shaft. Landings are continuous even in the distant mesh.
function flight(b,base,join,deck,end,core,span,n,rotation,finish,rich){
 const {detail,turn,box,arch,bridge,plaque}=b;
 const u=join-base,t=deck-join,h=end-deck;
 const wall=span*.781,r=span*.989;
 detail(0);
 // Receive the columns on a continuous cantilevered gallery. The wide
 // return below follows the new polygon even where its bearing changes.
 turn(n,[[base-14,19],[base-8,span-4,soffit],[base-4,span+4.8,grey],
  [base+.64,span+5.7,stone],[base+2,span+5.7,bronze],[base+3,span+4.9,cream],
  [base+3,core-.4,grey]],0,0,rotation);
 turn(n,[[base-1.7,core],[join-7,core,joint],[join,span,soffit],[join+6,span,cream],
  [join+14,wall,finish],[deck-7,wall,stone],[deck,span-1.31,cream],[deck+7,span-1.31,bronze],
  [deck+19,wall*.786,finish],[end-12,wall*.786,grey],[end-2,span-3,cream],
  [end+2,span-3,stone],[end+2,0,grey]],0,0,rotation);
 around(n,(a,i)=>{
  const p=a+.5*tau/n;
  const width=.167*r,mid=base+.73*u;
  const gap=r*Math.sin(Math.PI/n)-width*.51;
  const outer=r*Math.cos(Math.PI/n)+4.9;
  detail(0);
  box(p,0,r,base+u*.5,width,9,u-1.2,stone,false);
  bridge(p,core-2,base-33,r,base-2,width*.43,9,24,stone,3);
  arch(a,0,outer,mid,gap,.267*u,width,9.5,stone,6);
  box(p,0,wall,join+.5*t,7.82,8.71,t-4,stone);
  box(p,0,wall*.79,deck+.5*h,5.73,6.91,h-3.61,stone);
  if(i%2===0){
   bridge(p,r-2,join-2,wall-3,join+.319*t,3.7,6.4,.173*t,cream,3);
   if(rich)turret(b,p,r,join-14,7.41,84);
  }
  detail(1);
  const door=wall*Math.cos(Math.PI/n)+.6,facet=Math.min(19.41,wall*.38);
  const lo=join+24,open=t-42;
  if(rich){
   const wall0=core*Math.cos(Math.PI/n);
   const start=base+9,sill=join-17;
   const h0=sill-start;
   const face=wall0+.38;
   // A small lancet deep in the gallery and a gilt thread to distinguish
   // each facet of the central drum when seen across two open bays.
   plaque(a,0,face,start+.47*h0,core*.48,h0*.91,glass);
   box(a,0,face+.21,sill-3,core*.67,2.74,3.1,cream);
   for(const s of [-1,1])box(a,s*.316*core,face+.17,start+.5*h0,.12*core,.22*core,h0,grey,false);
   plaque(a,0,face+.15,start+.47*h0,.88,h0*.91,gilt);
   turn(8,[[base+1.7,width*.76],[base+6.9,width*.73,cream],[base+9.7,width*.57,grey]],p,r);
   turn(8,[[mid-18,width*.58],[mid-15,width*.761,soffit],[mid-10,width*.76,cream],
    [mid-9.7,width*.59,bronze]],p,r);
   box(p,0,r+4.9,(base+mid-5)*.5,width*.39,2.81,mid-base-22,grey);
   plaque(p,0,r+6.38,(base+mid-5)*.5,width*.102,mid-base-27,copper);
   light(b,a,0,door,lo,facet,open,i);
   detail(1);
   arch(a,0,outer+.39,mid,gap,.267*u,1.93,0,bronze,8);
   box(p,0,r,mid,width+2.85,10.93,5.2,cream);
  }else plaque(a,0,door,lo+open*.5,facet,open,glass);
  // A chain of recessed entrance slots under the projecting roof.
  for(const j of [-1,1]){
   const x=6.21*j,y=door*.789;
   plaque(a,x,y,deck+h*.49,5.9,h*.67,j>0&&i%2===1?watch:glass);
   box(a,x,y,deck+h*.822,8.29,1.7,3,cream);
   if(rich){
    detail(2);
    for(const s of [-1,1])box(a,x+s*3.43,y+.3,deck+h*.49,1.05,1.84,h*.665,stone,false);
    plaque(a,x,y+.82,deck+h*.49,.633,h*.64,bronze);
    detail(1);
   }
  }
 },rotation);
}
export function highCloister(){
 const b=masonry();
 flight(b,1275,1502,1699,1809,28,46,8,0,copper,true);
 flight(b,1807,1926,2072,2192,21,55,6,tau/12,slate,true);
 return b.finish();
}
export function highStair(){
 const b=masonry();
 flight(b,2191,2366,2498,2620,30,55,6,0,copper,true);
 flight(b,2618,2884,3061,3181,24,45,8,tau/16,slate,true);
 return b.finish();
}
export function highGallery(){
 const b=masonry();
 flight(b,3180,3328,3561,3677,20,49,8,0,slate,true);
 flight(b,3675,3913,4070,4192,28,54,6,tau/12,copper,true);
 return b.finish();
}
export function continuation(){
 const b=masonry();
 flight(b,4190,4467,4601,4761,25,50,8,0,slate,false);
 flight(b,4759,4988,5161,5410,24,51,6,tau/12,copper,false);
 const {turn,detail}=b;
 detail(0);
 turn(8,[[5408,27],[5830,27,grey],[5830,0,grey]]);
 return b.finish();
}
