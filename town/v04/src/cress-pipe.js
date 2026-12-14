// The low-pressure copper bend leaves the dressed face horizontally.
// Centre of the last ring, pitch and throat come from the same survey
// as the airborne water. Every ring is perpendicular to the local flow.
import {cressExit} from './cress-source.js';
import {sweep} from './spring-carving.js';
const {cos,sin,hypot,atan,PI}=Math;
const oxide=['verdigris','#49847c'],shadow=['verdigris','#2b584e'],copper=['copper','#a5684a'];
const brass=['brass','#c58c4d'],gold=['gilt','#dfac67'],dark=['iron','#433933'];
const seat=['throat','#392819'],black=['throat','#101616'],lining=['throat','#334038'];
const {h,reach,r,depth,run,fall,slope}=cressExit;

export function bentSpout(k){
 if(!k.mark)return;
 const high=k.detail===2,mid=k.detail===1,n=high?24:mid?14:9;
 const y=-reach,z=1.201,L=.112;
 // Solve the radius and elbow start for the true metalwork centreline.
 const theta=atan(slope),R=(z-h-L*fall)/(1-run),socket=y+L*run+R*fall;
 const elbow=t=>[socket-R*sin(t),z-R*(1-cos(t)),t];
 const end=t=>[y-t*run,h-t*fall,theta];
 const ring=[],ix=[];
 for(let i=0;i<n;i++){
  const a=i*PI*2/n,j=(i+1)%n;ring.push([sin(a),cos(a)]);
  ix.push(i,n+j,j,i,n+i,n+j);
 }
 function turn(entries){
  let last;
  for(const [point,rad,mat] of entries){
   const [v,w,t]=point,ct=cos(t),st=sin(t);
   const now=ring.map(([x,q])=>[x*rad,v-st*q*rad,w+ct*q*rad]);
   if(last){
    // dr is measured in the plane of the radial profile. The annular
    // returns use the opposite winding on the inside of the lip.
    const dt=(last.point[0]-v)*ct+(last.point[1]-w)*st,dr=rad-last.rad;
    const p=hypot(dt,dr),a=dt/p,b=dr/p;
    const normals=angle=>ring.map(([x,q])=>[a*x,b*cos(angle)-a*q*sin(angle),b*sin(angle)+a*q*cos(angle)]);
    k.indexed([...last.now,...now],mat,[...normals(last.point[2]),...normals(t)],ix);
   }
   last={point,rad,now};
  }
  return last.now;
 }
 const root=[[[.008,z,0],.151],[[-.053,z,0],.157,shadow],[[-.072,z,0],.155,brass],
  [[-.079,z,0],.143,copper],[[-.081,z,0],.092,oxide],[[-.099,z,0],.087,brass],
  [[-.104,z,0],.067,gold],[[-.109,z,0],.059,shadow]];
 if(high){
  for(let i=0;i<6;i++){
   const a=PI*i/3,x=.121*sin(a),v=z+.121*cos(a);
   k.rod([x,-.074,v],[x,-.091,v],.014,dark,8,.012);
   k.rod([x,-.089,v],[x,-.095,v],.012,brass,6,.009);
  }
  root.push([[-.135,z,0],.059,oxide],[[-.139,z,0],.061,copper],[[-.154,z,0],.061,brass],[[-.157,z,0],.057,gold]);
 }
 const m=high?11:mid?5:3;
 for(let j=0;j<=m;j++)root.push([elbow(j*theta/m),.057,oxide]);
 const bore=(r+.0024)/cos(PI/n);
 const terminal=high?[
  [-L+.016,.057,oxide],[-.094,.062,brass],[-.089,.069,gold],[-.078,.069,brass],
  [-.073,.063,copper],[-.048,.063,oxide],[-.045,.065,shadow],[-.041,.069,brass],
  [-.036,.07,gold],[-.018,.07,brass],[-.009,.068,copper],[-.002,.067,brass],
  [0,.061,gold],[0,bore+.003,brass],[-.004,bore,seat],[-.016,bore,lining],[-depth-.002,bore,black]
 ]:[[-.085,.067,brass],[-.012,.067,brass],[0,.062,gold],[0,bore,brass],[-depth-.002,bore,black]];
 const last=turn([...root,...terminal.map(([t,w,m])=>[end(t),w,m])]);
 k.face(last.reverse(),black);
 if(high){
  // Hammered longitudinal seam soldered to the top of the bend.
  const spine=[[0,-.105,z+.056,.003]];
  for(let i=0;i<=m;i++){
   const [v,w,t]=elbow(i*theta/m);spine.push([0,v-.056*sin(t),w+.056*cos(t),.0036]);
  }
  sweep(k,spine,['brass','#ae7a47'],6);
 }
}

