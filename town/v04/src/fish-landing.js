// Each row is laid out in the sloping slat frame in metres. Keep the
// larger fish when the distant mesh only draws a subset of the catch.
// Height cancels the lowest vertex of the resting cheek (0.02 mm
// clearance). The radial sections differ between the two mesh tiers.
export const boardCatch=detail=>({
 x:-.09,y:.047,z:detail===2?.002253:.001923,length:.352,yaw:.48,
 roll:.04,arch:.02,species:'lakeTrout',seed:601
});

export const fishLots=[
 {x:-1.44,y:-1.98,turn:0.024,fn:"fishCrate",w:1.08,d:0.41,h:0.09,bw:1.04,bd:0.38,z:0.018,ice:0.044,options:{seed:11,chips:14,reeds:12,rimHeight:0.09},tag:[-0.44,-0.14],id:"A",n:3,sink:0.01,rows:[
  {x:-0.236,y:0.065,length:0.421,yaw:0.09,roll:0.1,arch:0.026,species:"lakeTrout",seed:101},
  {x:0.218,y:0.072,length:0.441,yaw:3.07,roll:-0.12,arch:-0.02,species:"silverWhitefish",seed:102},
  {x:-0.307,y:-0.067,length:0.237,yaw:-0.062,roll:0.08,arch:0.022,species:"lakeTrout",seed:103},
  {x:-0.037,y:-0.081,length:0.256,yaw:3.205,roll:-0.08,arch:0.018,species:"silverWhitefish",seed:104},
  {x:0.266,y:-0.079,length:0.324,yaw:0.035,roll:0.14,arch:-0.016,species:"lakeTrout",seed:105}
 ]},
 {x:-1.44,y:-1.47,turn:-0.018,fn:"rushMat",w:1.06,d:0.34,h:0,bw:1,bd:0.31,z:0.008,ice:0.032,options:{seed:23,chips:10,reeds:14,rimHeight:0.026},tag:null,id:"B",n:2,sink:0.009,rows:[
  {x:-0.199,y:0.057,length:0.488,yaw:-0.11,roll:0.07,arch:0.024,species:"silverWhitefish",seed:201},
  {x:0.235,y:-0.063,length:0.433,yaw:0.066,roll:-0.09,arch:-0.022,species:"lakeTrout",seed:202},
  {x:0.288,y:0.075,length:0.312,yaw:3.17,roll:0.11,arch:0.02,species:"silverWhitefish",seed:203}
 ]},
 {x:-0.08,y:-1.98,turn:-0.016,fn:"willowTray",w:1.18,d:0.42,h:0.07,bw:1.08,bd:0.37,z:0.01,ice:0.048,options:{seed:37,chips:18,reeds:16,rimHeight:0.07},tag:[0.44,-0.12],id:"C",n:3,sink:0.01,rows:[
  {x:-0.215,y:0.048,length:0.467,yaw:0.021,roll:0.09,arch:0.028,species:"goldenCarp",seed:301},
  {x:0.25,y:0.062,length:0.409,yaw:3.05,roll:-0.08,arch:-0.024,species:"lakeTrout",seed:302},
  {x:-0.306,y:-0.098,length:0.269,yaw:0.03,roll:0.15,arch:0.018,species:"smelt",seed:303},
  {x:-0.018,y:-0.09,length:0.245,yaw:0.091,roll:-0.12,arch:-0.016,species:"smelt",seed:304},
  {x:0.256,y:-0.07,length:0.262,yaw:3.102,roll:0.1,arch:0.015,species:"smelt",seed:305}
 ]},
 {x:-0.08,y:-1.47,turn:0.022,fn:"fishCrate",w:1.12,d:0.35,h:0.086,bw:1.07,bd:0.32,z:0.018,ice:0.04,options:{seed:51,chips:12,reeds:10,rimHeight:0.086},tag:null,id:"D",n:3,sink:0.01,rows:[
  {x:-0.236,y:0.069,length:0.448,yaw:3.051,roll:0.08,arch:0.022,species:"silverWhitefish",seed:401},
  {x:0.226,y:0.068,length:0.412,yaw:3.11,roll:-0.11,arch:-0.018,species:"lakeTrout",seed:402},
  {x:-0.251,y:-0.073,length:0.384,yaw:3.22,roll:0.1,arch:0.024,species:"silverWhitefish",seed:403},
  {x:0.194,y:-0.06,length:0.447,yaw:0.11,roll:-0.08,arch:-0.02,species:"lakeTrout",seed:404}
 ]},
 {x:1.34,y:-1.47,turn:-0.02,fn:"fishCrate",w:1.14,d:0.35,h:0.086,bw:1.09,bd:0.32,z:0.018,ice:0.042,options:{seed:67,chips:14,reeds:10,rimHeight:0.086},tag:null,id:"E",n:3,sink:0.008,rows:[
  {x:-0.409,y:0.001,length:0.232,yaw:-1.284,roll:0.14,arch:0.02,species:"smelt",seed:501},
  {x:-0.223,y:-0.016,length:0.219,yaw:-1.41,roll:-0.1,arch:-0.016,species:"smelt",seed:502},
  {x:-0.068,y:0.007,length:0.243,yaw:-1.257,roll:0.12,arch:0.022,species:"smelt",seed:503},
  {x:0.095,y:0.015,length:0.22,yaw:1.97,roll:-0.14,arch:-0.018,species:"smelt",seed:504},
  {x:0.258,y:0.019,length:0.21,yaw:1.82,roll:0.1,arch:0.02,species:"smelt",seed:505},
  {x:0.409,y:0.003,length:0.246,yaw:-1.32,roll:-0.12,arch:-0.014,species:"smelt",seed:506}
 ]}
];
