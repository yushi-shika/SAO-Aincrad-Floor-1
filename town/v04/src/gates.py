"""A hydraulic city. The raised conduit crosses three straight processional
streets. Bay size changes with the width of the street and the turning radius
of a carriage. Intrados, masonry, copings and the parapet are separate."""
arteries=collection('18  /  Les aqueducs   •   水道橋と市門')
def gate_arch(q,x,y,z,r,wid,dp,mt,n=29,keys=False):
 step=pi/n
 for j in range(n):
  k0=j*step+.0016;k1=k0+step-.0032
  o=wid+(.171 if keys and j==n//2 else .0)
  m=mt if isinstance(mt,b.types.Material) else mt[j%len(mt)]
  a,b0,c,d=[(x+cos(a)*rho,z+sin(a)*rho) for a,rho in ((k0,r),(k0,r+o),(k1,r+o),(k1,r))]
  front=y-dp/2-(.061 if j%2 else .016)-(.103 if keys and j==n//2 else 0);back=y+dp/2
  f=[(u,front,v) for u,v in [a,b0,c,d]];bk=[(u,back,v) for u,v in [a,b0,c,d]]
  q.face(f,m);q.face(bk[::-1],m)
  for k in [0,1,2,3]:
   k1=(k+1)%4;q.face([f[k],bk[k],bk[k1],f[k1]],m)
def span(q,x,y,r,spring,width,depth,height,mt):
 w=width*.5;f=y-depth*.5;bk=y+depth*.5
 for sg in [-1,1]:
  q.box(x+sg*(w+r)*.5,y,spring*.5,w-r,depth,spring+.03,mt)
  q.box(x+sg*(w+r)*.5,y,spring-.468,w-r+.264,depth+.576,.253,chisel)
  q.box(x+sg*(w+r)*.5,y,spring-.189,w-r+.47,depth+.916,.247,stone)
  q.box(x+sg*(w+r)*.5,y,.871,w-r+.74,depth+.938,1.769,plinth)
  q.box(x+sg*(w+r)*.5,y,1.812,w-r+.859,depth+1.047,.188,salt)
 for j in range(34):
  t0=pi*j/34;t1=t0+pi/34;x0=x+r*cos(t0);x1=x+r*cos(t1);z0=spring+r*sin(t0);z1=spring+r*sin(t1)
  q.face([(x0,f,z0),(x1,f,z1),(x1,bk,z1),(x0,bk,z0)],mt)
  for yp in [f,bk]:
   q.face([(x0,yp,z0),(x0,yp,height),(x1,yp,height),(x1,yp,z1)],mt)
 for sg in [-1,1]:
  q.box(x+sg*(w+r)*.5,y,(spring+height)*.5,w-r,depth,height-spring,mt)
 q.box(x,y,height+.17,width,depth+.697,.388,plinth)
 q.box(x,y,height+.445,width,depth+.72,.163,salt)
 q.box(x,y,height+1.052,width,depth+.123,1.104,mt)
 q.box(x,y,height+1.656,width,depth+.529,.208,stone)
 q.box(x,y,height+1.78,width,depth+.699,.117,stained)
 gate_arch(q,x,f-.17,spring,r-.265,.715,.577,[stone,rock,chisel,plinth,rock],33,True)
 gate_arch(q,x,f-.14,spring,r+.455,.097,.43,copper,25)
 gate_arch(q,x,bk+.05,spring,r-.143,.74,.377,stone,24)
 for t in [-.31,0,.31]:
  gate_arch(q,x,y+depth*t,spring,r-.174,.268,.334,salt,19)
 for side in [-1,1]:
  xx=x+side*(r+.641)
  for j in range(3):
   v=xx+side*.352*j;h=spring-.076
   q.lathe(v,f-.417,[(.051,.363),(1.578,.368),(1.791,.432),(2.029,.277),(h-.677,.241),(h-.567,.313),(h-.304,.361),(h-.089,.459)],rock,10)
   q.cyl(v,f-.417,h-.518,.329,.099,copper,10)
  for j in range(3):
   v=x+side*(r-.083)+side*j*.293
   q.box(v,y,spring/2,.313,depth-.298,spring,mt)
 # Drip stones and repeated entablature under the walk.
 for j in range(int(width/.718)):
  xx=x+(j-(int(width/.718)-1)*.5)*.714
  q.box(xx,f-.24,height-.252,.295,.61,.586,stone)
  if j%3==0:q.orb(xx,f-.11,height+.986,.142,iron,5)
def gateturret(i):
 q=Mesh();g=Random(344+i);r=3.26 if i<2 else 2.831;z=22.4 if i==0 else 20.2 if i==1 else 17.1
 mt=g.choice([stone,chisel,stone,plinth]);top=roofs[[0,3,2,3,5][i]]
 q.lathe(0,0,[(0,r+.49),(.917,r+.49),(1.741,r+.166),(2.21,r+.024),(z*.39,r),(z*.39+.13,r+.212),(z*.39+.386,r+.256),(z*.39+.55,r),(z-2.883,r-.163),(z-2.647,r+.165),(z-2.491,r+.171),(z-1.902,r+.421),(z-1.77,r+.521),(z-1.57,r+.521),(z-1.39,r+.299),(z-.229,r+.291),(z,r+.489,salt),(z+.22,r+.589),(z+.31,r+.612,copper)],mt,32)
 for j in range(16):
  a=TAU*j/16
  for zp in (z*.279,z*.579,z*.784):
   xx,yy,_=polar(r-.024,a,0)
   q.box(xx,yy,zp,.351,.201,1.756,windowtones[1],a-pi/2)
   q.box(xx,yy,zp-.913,.588,.36,.236,stone,a-pi/2)
   q.box(xx,yy,zp+.941,.594,.377,.265,plinth,a-pi/2)
  q.box(*polar(r-.026,a,z-2.837),.495,.654,.815,stone,a-pi/2)
  q.box(*polar(r+.232,a,z-.881),.52,.388,.885,salt,a-pi/2)
  q.orb(*polar(r+.472,a,z-.847),.083,stained,6)
  q.lathe(*polar(r-.377,a,0)[:2],[(z+.28,.316),(z+.55,.343),(z+.79,.218,copper),(z+3.24,.186),(z+3.49,.298),(z+3.72,.457),(z+3.942,.468)],plinth,8)
  q.beam(polar(r-.379,a,z+3.458),polar(r-.379,a+TAU/16,z+3.458),.174,sand,7,caps=False)
 if i%2==1:q.cyl(0,0,z+.34,r-.55,3.877,windowtones[0],32)
 q.lathe(0,0,[(z+3.789,r+.193),(z+4.024,r+.203),(z+4.303,r+.486,copper),(z+4.391,r+.63),(z+4.717,r+.348,top),(z+5.048,r-.029,top),(z+7.624,r*.571,top),(z+11.39,.323,top),(z+12.06,.109,copper),(z+13.452,.026,iron)],oak,32)
 for j in range(16):
  a=j*TAU/16
  q.tube([polar(r+.533,a,z+4.447),polar(r+.041,a,z+5.114),polar(r*.586,a,z+7.624),polar(.32,a,z+11.443)],.035,brass,5)
 q.orb(0,0,z+11.629,.268,gold,8)
 return q.finish('Town gate / turret '+str(i),False)
turrets=[gateturret(i) for i in range(4)]
def lantern_gate(kind):
 q=Mesh();r=7.658 if not kind else 4.791;w=2*r+7.12;spr=6.913 if not kind else 5.763
 h=spr+r+1.521
 span(q,0,0,r,spr,w,5.521,h,chisel)
 # Masonry attic level with an actual pitched roof. Each bay has an
 # operable shutter and separate copper gutter in front of a deep lintel.
 q.box(0,0,h+3.551,w-.134,5.226,3.664,renderwall[0] if kind<2 else wood)
 ridge(q,0,0,h+5.378,w/2+.782,3.163,3.166,roofs[[1,5,3][kind]],.882)
 for j in range(11 if not kind else 7):
  x=(j-(5 if not kind else 3))*1.79
  q.box(x,-2.64,h+3.231,1.096,.209,1.883,windowtones[(j+kind)%6])
  q.box(x,-2.784,h+3.224,.093,.149,1.891,oak)
  q.box(x,-2.784,h+3.507,1.104,.166,.073,wood)
  archband(q,x,-2.853,h+4.122,.547,.739,stone)
  for side in [-1,1]:q.box(x+side*.659,-2.73,h+3.201,.172,.327,1.902,stone)
  q.box(x,-2.83,h+2.246,1.591,.524,.164,salt)
 for sg in [-1,1]:
  x=sg*w*.186
  pediment(q,x,-2.894,h+5.534,2.32,2.129,2.16,stone,roofs[2])
  a=sg*.87+1.57
  cx,cz=(r+1.85)*cos(a),spr+(r+1.85)*sin(a)
  archband(q,cx,-2.976,cz,.734,1.121,plinth,24,t=TAU)
  archband(q,cx,-3.016,cz,.0,.747,patina,24,t=TAU)
  bezel(q,cx,-3.13,cz,.697,.052,copper,20)
  for j in range(12):
   t=j*TAU/12
   q.beam((cx,-3.08,cz),(cx+.56*cos(t),-3.09,cz+.56*sin(t)),.041,copper,6,caps=False)
  q.orb(cx,-3.157,cz,.256,gold,8)
 for i in [-1,1]:
  px=i*(r+.573)
  q.beam((px,-2.88,spr-.644),(px,-4.461,spr+.091),.078,iron)
  q.cyl(px,-4.306,spr-.725,.04,.825,copper,8)
  q.lathe(px,-4.306,[(spr-1.458,.079),(spr-1.222,.298),(spr-.76,.351,lamp),(spr-.695,.39),(spr-.466,.081)],iron,8)
 return q.finish('Town gate / bridge '+str(kind),False)
for i,(a,d) in enumerate([(0,143.),(pi/2,118.),(-pi/2,119.)]):
 pt=xy((0,0,0),a,0,d,.01);m=lantern_gate(i)
 instance(arteries,m,'R04 • Gatehouse',pt,a)
 for sg in [-1,1]:
  pp=xy(pt,a,sg*(11.685 if not i else 8.871),-.351,0.)
  instance(arteries,turrets[0 if i==0 else i+1],'R05 • Lantern turret',pp,a)
  light('Gates • outside lantern',xy(pt,a,sg*(8.231 if not i else 5.364),-4.097,5.752),139,.482,(1,.624,.381),arteries)
# Continuous processional roads, soft stone crown and gutter runnels.
avenue=make('Road • Rainy porphyry','b5aba1',.43,asset='stone_pavers',uv=3.8,strength=.98,normal=1.21,noise=.423,family='paving')
wet(avenue)
def road(gap):
 q=Mesh()
 q.box(0,5.96,-.058,2*gap+.228,11.917,.126,avenue)
 for side in [-1,1]:
  for u,w,mi in [(gap*.71,.126,darkStone),(gap*.735,.043,stained),(gap*.753,.125,stepslat),(gap*.765,.046,copper)]:
   q.box(side*u,5.96,.006,w,11.917,.012,mi)
  for j in range(12):
   yy=(j+.5)*11.92/12
   for k in range(4):
    x=gap*.79+k*gap*.061
    q.box(side*x,yy,.042,.061*gap-.011,.981,.131,pavi[(k+2*j)%7])
   q.box(side*(gap*.752),yy,.06,.221,.981,.127,plinth)
   q.box(side*(gap*.717),yy,.033,.224,.98,.067,stepslat)
  if gap>11.:
   for j in range(8):
    x=gap*.62
    q.box(side*x,1.49*(j+.5),.006,.237,1.467,.017,stone)
 return q.finish('Road / module '+str(gap),False)
roads=[road(15.14),road(8.86)]
for i,(a,n) in enumerate([(0,23),(pi/2,18),(-pi/2,18)]):
 for j in range(n):
  p=xy((0,0,0),a,0,66.817+j*11.92,0)
  instance(arteries,roads[0 if not i else 1],'R06 • Causeway',p,a)
# The retaining wall beyond the park follows the outer curve, with a higher
# sunward gate. Keeps are independent to let late light through between them.
def rampart():
 q=Mesh();q.box(0,0,11.374,31.739,8.72,22.88,chisel)
 for z,h,wd,m in [(1.117,2.291,10.748,stepslat),(3.181,.432,11.093,salt),(18.814,.914,9.571,stone),(20.145,.311,9.769,salt),(22.828,.872,10.35,plinth),(23.397,.177,10.773,stone),(24.147,1.517,8.769,chisel)]:q.box(0,0,z,31.848,wd,h,m)
 for x in [-12.649,-6.328,0,6.328,12.649]:
  q.box(x,-4.833,10.029,1.238,1.524,18.694,stone)
  archband(q,x+3.164,-4.389,14.154,2.78,3.281,salt,13)
 for k in range(12):q.box((k-5.5)*2.636,-4.472,25.819,1.384,1.736,2.687,chisel)
 return q.finish('Citadel / curtain',False)
rwall=rampart()
for j in range(46):
 a=(j-22.5)*pi/46;ctr=xy((0,-154,0),a,0,464.,-.191)
 instance(background,rwall,'R07 • Citadel wall',ctr,a)
 if j%3==0:instance(background,turrets[j%2],'R08 • Watchtower',xy(ctr,a,15.462,-5.715,0),a,(1.514,1.514,1.321+.389*(j%4)/3))
for j in range(29):
 ctr=((j-14)*31.536,-168.5,-.132)
 instance(background,rwall,'R07 • South retaining wall',ctr,pi,(1.,1.,.61))
 if j%4==1:instance(background,turrets[(j//4)%3],'R08 • Watchtower',xy(ctr,0,14.887,5.624,.0),pi,(1.441,1.441,1.261))
# Teal cupolas above the ridge line on the long perpendiculars.
for x,y,h in [(-193,0,1.546),(231,0,1.34),(-178,-64,1.888),(-129,132,1.743),(32,257,1.843),(161,-89,1.413),(183,-47,1.72),(157,86,1.529),(97,120,1.292)]:
 instance(background,turrets[1],'R09 • Cupola', (x,y,-.63),.65,(1.931,1.931,h))
