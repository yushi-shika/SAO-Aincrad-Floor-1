"""South hall. An older masonry shell under a nineteenth-century repair campaign,
with leaded monitors, stitched copper plate and a working pedestrian entrance.
"""
hall=collection('23  /  Les Grandes Halles  •  南の大広間')
for k in ('BG01','BG05'):remove(k)
sheets=[make('Rooftops • '+str(i),col,.376+i*.015,.61,asset='green_metal_rust',uv=5.26,strength=.52,normal=.34,noise=.424,family='metal',coat=.13)
 for i,col in enumerate(['608788','687f82','577b7e','789a93','698582','7a9992','547576','6d8386'])]
for mt in sheets:aged_metal(mt)
seam=make('Rooftops • lead capping','707777',.405,.72,noise=.552,family='metal')
plating=make('Rooftops • lead fascia','668085',.4,.636,asset='rusty_metal_03',uv=4.917,strength=.593,noise=.47,family='metal')
strata=make('Halls • ashlar','d0c2ac',.65,asset='sandstone_blocks_05',uv=6.73,strength=.814,normal=.746,noise=.348,family='masonry')
exposed(strata,.626)
ash=make('Halls • dressed grit','b1a491',.639,asset='old_sandstone_02',uv=4.877,strength=.876,normal=.872,noise=.541,family='masonry')
exposed(ash,.627)
vitre=[make('Smalti • '+col,col,.252,.224,emit=s,noise=.344,coat=.375,family='tessera') for col,s in [('b38b5f',.288),('d5a774',.286),('ebc69d',.459),('718588',.116),('485564',.026),('363d43',.0),('ac552a',.153),('41827a',.18),('304b52',.187),('c79d4c',.45),('e0b781',.387),('613431',.115)]]
def crown_lantern(q,x,y,z,rad,k):
 # A louvred ventilator with an opening between each of its posts.
 n=12
 q.lathe(x,y,[(-.1,1.27*rad),(.269,1.38*rad),(.46,1.136*rad),(.851,1.103*rad),(.914,1.167*rad,copper),(1.,1.072*rad)],plinth,n,zoff=z)
 h=2.79 if k==0 else 1.71
 q.cyl(x,y,z+.938,.819*rad,h-.532,windowtones[0],12)
 for j in range(n):
  a=TAU*j/n;xx=x+rad*cos(a);yy=y+rad*sin(a)
  q.lathe(xx,yy,[(.748,.14),(1.23,.149),(1.337,.112),(h+.044,.096),(h+.21,.136),(h+.482,.182)],stone,7,zoff=z)
  q.beam((xx,yy,z+h-.375),(x+.71*rad*cos(a),y+.71*rad*sin(a),z+h+.41),.053,noir,7,caps=False)
 q.lathe(x,y,[(h+.291,rad*1.144),(h+.432,rad*1.218),(h+.602,rad*1.189,copper),(h+.684,rad*1.312),(h+.961,rad*1.013),(h+1.309,.918*rad),(h+1.743,.596*rad),(h+1.957,.322*rad),(h+2.134,.175,copper),(h+3.53,.054,noir)],plating,n,zoff=z)
 q.orb(x,y,z+h+2.473,.249,gold,8)
def vaulted(k):
 # Scale and height of the civic hall match the earlier footprint. A system
 # of plate widths and standing seams replaces the single smooth dome.
 g=Random(490+k);q=Mesh();r=22. if k==0 else 8.03;z=25.0 if k==0 else 17.941
 h=r*(.819 if k==0 else .876)
 sectors=32 if k==0 else 20;angle=TAU/sectors;n=sectors*3
 q.cyl(0,0,-.133,r-.106,z+.133,strata,n)
 for i,(zz,R,H,m) in enumerate([(0,.532,.96,grit),(1.01,.431,.341,rock),(1.42,.251,.124,copper),(z-7.11,.212,.439,stone),(z-6.582,.324,.251,bronzel),(z-6.292,.533,.24,salt),(z-.989,.281,.274,ash),(z-.614,.416,.273,rock),(z-.299,.579,.236,stone),(z-.049,.628,.174,noir),(z+.131,.683,.079,copper)]):
  q.cyl(0,0,zz,r+R,H,m,n)
 for i in range(sectors):
  a=angle*i;v=angle*(i+.5)
  def tangential(z,w,d,H,mt,lateral=0,rise=0,deg=v):
   pos=xy((0,0,0),deg,lateral,r+rise,z)
   q.box(*pos,w,d,H,mt,deg)
  w=r*angle;hw=w*.341;hh=3.427;cz=z-3.866
  # Dressed limestone piers carry the entire weight of the drum.
  tangential(z*.459,.427,.885,z*.92,ash,0,.164,a)
  for zz in [1.54,z-7.448,z-6.395,z-1.472,z-.832]:
   tangential(zz,.713,1.088,.235,salt,0,.237,a)
  for t in [-1,1]:
   tangential(cz,.114,.649,4.211,stone,t*(hw+.124),.036)
   tangential(cz-.106,.048,.126,3.996,noir,t*hw,.259)
  tangential(cz-.077,hw*2.,.354,hh+.501,g.choices(vitre[:6],[2,2,3,2,3,2])[0],0,.061)
  for row in range(6):tangential(cz-1.819+.651*row,2*hw+.221,.14,.087,iron,0,.306)
  for col in range(-3,4):tangential(cz-.073,.063,.151,hh+.592,copper if not col else noir,hw*col/4,.316)
  # A segmented lintel and small relieving arch.
  for l in range(12):
   aa=pi*l/12;bb=aa+pi/12
   def wr(t,u):return xy((0,0,0),v,u*cos(t),r+.231,cz+1.661+u*sin(t)*.419)
   q.face([wr(aa,hw),wr(aa,hw+.339),wr(bb,hw+.339),wr(bb,hw)],salt if l%2 else ash)
  # Narrow bays below the gallery: small panes separated by louvres.
  if i<sectors*.34 or i>sectors*.66:
   h0=3.245 if k==0 else 2.883
   for j in range(2 if k else 3):
    qz=3.813+h0*j
    tangential(qz,w*.54,.326,2.53,windowtones[2],0,.019)
    tangential(qz-1.316,w*.691,.675,.216,rock,0,.198)
    for u in [-.185,0,.185]:tangential(qz,.071,.161,2.54,bronzel,u*w,.231)
    for t in [-.42,.41]:tangential(qz,w*.549,.123,.076,copper,0,.255)
   for rr in [-.334,.334]:
    tangential((z-7.2)*.5,.113,.377,z-7.334,ash,rr*w,.144)
  # Rail above the clerestory, with intermittent copper spheres.
  xx,yy,_=polar(r+.438,a+pi*.5,z)
  q.cyl(xx,yy,z+.098,.064,.938,noir,7)
  q.orb(xx,yy,z+1.024,.129,copper,7)
  for zz in [.331,.974]:
   q.beam((xx,yy,z+zz),polar(r+.438,a+pi*.5+angle,z+zz),.052,iron,6,caps=False)
 # The narrow sides of the standing seams are deliberately a little brighter.
 span=pi*.479;nr=36 if k==0 else 19;nu=128 if k==0 else 64
 def domept(t,a,gap=0.):return polar((r+gap)*cos(t),a,z+.127+(h+gap)*sin(t))
 for j in range(nr):
  t0=span*j/nr;t1=span*(j+1)/nr
  for i in range(nu):
   a0=TAU*i/nu;a1=TAU*(i+1)/nu
   pts=[domept(t0,a0),domept(t0,a1),domept(t1,a1),domept(t1,a0)]
   if j%2==0:mt=g.choices(sheets,[7,3,4,2,6,2,3,7])[0]
   else:mt=g.choice(sheets)
   q.face(pts,mt,[(r*u*max(.161,cos(t0))*.19+g0,t*h*.19) for t,u,g0 in [(t0,a0,0),(t0,a1,0),(t1,a1,0),(t1,a0,0)]],True)
   if not j%2:
    q.face([domept(t0,a0,.025),domept(t0,a1,.025),domept(t0+.00164,a1,.025),domept(t0+.00164,a0,.025)],seam)
   if i%4:
    q.face([domept(t0,a0,.015),domept(t0,a0+.0019,.015),domept(t1,a0+.0019,.015),domept(t1,a0,.015)],noir)
   else:
    rad=(.117 if not k else .076)*(.629+.371*cos(t0))
    q.beam(domept(t0,a0,.046),domept(t1,a0,.046),rad,seam,6,caps=False)
    if not j%3:q.orb(*domept(t0,a0,.152),rad*.726,copper,6)
 # Oculus in each second bay, above a rain hood.
 for j in range(16 if k==0 else 10):
  a=(j+.5)*TAU/(16 if k==0 else 10)
  t=.303 if not k else .332;R=r*cos(t);x0,y0,zz=domept(t,a)
  def rp(u,v,s):return (x0-v*cos(a)+u*sin(a),y0-v*sin(a)-u*cos(a),zz+s)
  size=.958 if k==0 else .529
  # Cheeks and gable.
  q.box(x0,y0,zz-.047,2*size,1.136*size,1.433*size,ash,a-pi/2)
  for side in [-1,1]:
   q.face([rp(0,-.741*size,1.692*size),rp(side*1.28*size,-.741*size,.549*size),rp(side*1.28*size,size*1.077,.549*size),rp(0,size*1.077,1.692*size)],plating)
   q.beam(rp(0,-.752*size,1.692*size),rp(side*1.28*size,-.752*size,.549*size),.059,bronzel,6,caps=False)
  q.face([rp(-size,-.586*size,.56*size),rp(size,-.586*size,.56*size),rp(0,-.586*size,1.511*size)],strata)
  q.face([rp(.567*size*cos(i*TAU/16),-.611*size,.567*size*sin(i*TAU/16)+.228*size) for i in range(16)],windowtones[g.choice([0,1,1,4])])
  q.tube([rp(.579*size*cos(i*TAU/16),-.649*size,.579*size*sin(i*TAU/16)+.228*size) for i in range(17)],.062,seam,5)
  q.beam(rp(-.587*size,-.638*size,.228*size),rp(.587*size,-.638*size,.228*size),.041,copper,5)
  q.beam(rp(0,-.638*size,-.337*size),rp(0,-.638*size,.806*size),.041,copper,5)
 crown_lantern(q,0,0,z+h-.077,1.842 if not k else .788,k)
 return q.finish('Halls / copper roof '+str(k),True)
grand=vaulted(0);drum=vaulted(1)
instance(hall,grand,'BG01 • Civic hall',(0,-106,0))
for sg in [-1,1]:instance(hall,drum,'BG05 • East & west library',(18.726*sg,-88.711,0))
def stairwell(k):
 q=Mesh();z=33.614 if not k else 36.143;R=3.538 if not k else 3.213;n=12
 # Stacked stone turrets and a delicate open belfry.
 q.lathe(0,0,[(0,R+.54),(1.278,R+.54),(2.,R),(14.34,R),(14.84,R+.32),(15.072,R+.36),(15.86,R),(21.6,R-.046),(22.116,R+.43),(22.803,R+.493),(23.14,R-.112),(z-6.993,R-.119),(z-6.693,R+.116),(z-5.852,R+.419),(z-5.649,R+.719,stone),(z-5.497,R+.717,noir),(z-5.306,R+.451),(z-5.149,R+.447)],strata,12,a=pi/12,smooth=False)
 for j in range(n):
  a=TAU*j/n;xx,yy,_=polar(R,a,0)
  for zz in (5.381,10.107,18.87,24.552):
   q.box(xx,yy,zz,.864,.236,2.396,windowtones[2],a-pi/2)
   for side in [-1,1]:
    q.box(*polar(R-.031,a+side*.131,zz),.162,.332,2.589,stone,a-pi/2)
   q.box(xx,yy,zz-1.334,1.338,.736,.212,plinth,a-pi/2)
   q.box(xx,yy,zz+.572,1.013,.271,.094,bronzel,a-pi/2)
  x,y,_=polar(R-.289,a,0)
  q.lathe(x,y,[(z-5.411,.428),(z-5.018,.421),(z-4.822,.328),(z-1.017,.254),(z-.714,.33),(z-.394,.486),(z+.089,.591)],rock,9)
  q.beam((x,y,z-.634),polar(R-.289,a+TAU/n,z-.634),.221,sand,7)
  for k0 in (0,1):
   u=a+k0*TAU/(n*2)
   q.beam(polar(R+.413,u,z-5.303),polar(R+.413,u,z-4.052),.076,noir if k0 else bronze_rail,7)
   q.beam(polar(R+.413,u,z-4.152),polar(R+.413,u+TAU/(2*n),z-4.152),.061,bronze_rail,6)
  q.box(*polar(R+.19,a,z-6.144),.606,.887,.812,ash,a-pi/2)
  q.orb(*polar(R+.719,a,z-6.116),.124,copper,6)
  # Protruding consoles and four little dormers at the base of the spire.
  if not j%3:
   X,Y,z1=polar(R-.573,a,z+.211)
   q.lathe(X,Y,[(z1,.678),(z1+.366,.792),(z1+2.211,.623),(z1+2.472,.831,bronzel),(z1+4.598,.121,plating),(z1+5.271,.021,copper)],plinth,8)
   q.box(*polar(R+.014,a,z1+1.262),.417,.157,1.381,vitreum,a-pi/2)
   q.orb(X,Y,z1+4.698,.128,gold,6)
 q.cyl(0,0,z-5.139,1.64,5.542,vitreum,12)
 q.lathe(0,0,[(z-.439,R+.168),(z-.277,R+.33,bronzel),(z-.107,R+.466,rock),(z+.419,R+.661,plating),(z+.733,R+.336),(z+1.921,R-.22),(z+4.744,R*.691),(z+11.777,.231),(z+12.384,.172,copper),(z+14.052,.025,noir)],sheets[3],12,smooth=False)
 for j in range(n):
  a=TAU*j/n
  q.tube([polar(r,a,zz) for zz,r in [(z+.408,R+.701),(z+1.921,R-.174),(z+4.744,R*.722),(z+11.847,.246)]],.064,seam,6)
 q.orb(0,0,z+12.316,.226,needle,9)
 return q.finish('Halls / library spire '+str(k),False)
bronze_rail=copper;tall=stairwell(0);small=stairwell(1)
for sg in [-1,1]:
 instance(hall,tall,'BG06 • Spiral stairs',(sg*28.443,-96.66,.02))
 instance(hall,small,'BG06 • Spiral stairs',(sg*13.685,-120.334,.01),scale=.951)
# Flying buttresses and adjoining wings physically link the parts.
q=Mesh()
for sg in [-1,1]:
 q.box(sg*18.743,-101.519,8.661,15.677,18.843,17.388,strata)
 q.box(sg*18.743,-101.154,17.415,16.126,19.036,.351,bronzel)
 for p in range(3):
  y=-93.9-p*3.116
  q.beam((sg*26.381,y,18.27),(sg*19.372,y,24.484),.526,plinth,7)
  q.beam((sg*25.887,y,17.609),(sg*18.915,y,23.392),.677,ash,7)
instance(hall,q.finish('Halls / buttresses',False),'BG07 • Vestibule')

# The lower trading floor is entered at street scale. A gallery above it
# brings diffused light to the counters. The framing is in physical metres.
def trade_door(index):
 q=Mesh();g=Random(311+index)
 # Two wooden leaves, 996 mm wide each.
 q.box(0,.007,1.86,2.113,.177,2.863,iron)
 for k in (-1,1):
  c=.518*k;mt=[hutch,weathered,wood][index]
  q.box(c,-.092,1.867,1.006,.086,2.794,mt)
  for dx in [-.427,.427]:
   q.box(c+dx,-.143,1.869,.133,.075,2.79,mt)
   q.box(c+dx,-.191,1.84,.025,.018,2.72,copper)
  for zz,w in [(.59,.246),(1.136,.091),(1.472,.115),(2.78,.096),(3.177,.171)]:q.box(c,-.14,zz,.75,.069,w,mt)
  # Recessed panels with a continuous bead. Narrow brass grilles over glass.
  for l,r in [(.69,1.097),(1.169,1.439),(1.52,2.746),(2.814,3.115)]:
   z=(l+r)*.5
   q.box(c,-.134,z,.716,.037,r-l,windowtones[2] if l>1.5 else oak)
   for xx in [c-.343,c+.343]:q.box(xx,-.163,z,.032,.044,r-l,noir)
   for zz in [r-.006,l+.006]:q.box(c,-.16,zz,.721,.047,.034,noir)
   if l>1.5:
    for i in [-2,-1,0,1,2]:q.box(c+i*.139,-.176,z,.019,.033,r-l,copper)
    for i in [-.262,.262]:q.box(c,-.172,z+(r-l)*i,.731,.026,.019,bronzel)
   else:q.box(c,-.167,z,.614,.036,r-l-.064,weathered)
  q.box(c,-.205,.552,.961,.034,.143,bronzel)
  for dx in range(-3,4):q.orb(c+dx*.146,-.22,.552,.0088,copper,6)
  x=k*.151
  q.box(x,-.208,1.615,.093,.058,.434,noir)
  for z in [1.464,1.754]:
   q.beam((x,-.193,z),(x,-.308,z),.024,gold,9,end=.039)
   q.orb(x,-.313,z,.044,copper,10)
  q.beam((x,-.319,1.462),(x,-.319,1.754),.026,needle,12)
  for z in [.823,1.859,2.816]:
   q.cyl(k*.989,-.199,z,.031,.168,noir,8)
   for h in [0,.151]:q.cyl(k*.989,-.199,z+h,.037,.021,bronzel,8)
   q.box(k*.865,-.19,z+.084,.202,.028,.034,iron)
   q.orb(k*.806,-.211,z+.084,.018,copper,6)
  for j in range(13):q.orb(k*.064,-.191,.515+j*.216,.018,noir,7)
 # Glazed semi-circular fan above the doors.
 r=1.082;zc=3.284
 q.face([(r*cos(t*pi/40),-.157,zc+r*sin(t*pi/40)) for t in range(41)],vitre[8])
 for j in range(17):
  a=j*pi/16
  q.beam((0,-.211,zc),(r*cos(a),-.211,zc+r*sin(a)),.019,copper,7,end=.025)
 for rad in [.26,.73,.978]:
  q.tube([(rad*cos(t*pi/38),-.214,zc+rad*sin(t*pi/38)) for t in range(39)],.024,bronzel,7)
 gate_arch(q,0,-.226,zc,1.061,.231,.344,[plinth,rock,chisel],17,True)
 for k in [-1,1]:
  for j in range(8):
   mt=g.choice([grit,rock,ash,plinth])
   q.box(k*1.171,-.229,.639+.349*j,.269,.407+g.uniform(-.021,.014),.342,mt)
  q.box(k*1.182,-.236,3.218,.45,.572,.13,stone)
  q.box(0,-.249,3.257,2.099,.194,.09,weathered)
 return q.finish('Halls / entry '+str(index),True,.004)
def tracery(q,xc,y,zc,r,divisions=16):
 g=Random(392);n=divisions;dt=TAU/n
 # Early hand blown glass. Separate radii placed in front of a deep reveal.
 def glass(a,r0,dy=0):return (xc+r*r0*cos(a),y+dy,zc+r*r0*sin(a))
 def rose(rho,delta,dy,mt,ran=0):
  for j in range(n*4):
   a=j*dt/4
   q.face([glass(a,rho,dy),glass(a,rho+delta,dy),glass(a+dt/4,rho+delta,dy),glass(a+dt/4,rho,dy)],mt if not ran else vitre[g.choice(ran)])
 def stalk(pts,rr=.022,mt=noir):q.tube(pts,rr,mt,6)
 rose(.0,1.001,.017,vitreum)
 for j in range(n):
  a=j*dt
  for k in range(5):
   for l in range(3):
    rho=.135+k*.125;a0=a+l*dt/3+.0075;alpha=dt/3-.015
    poly=[glass(a0,rho),glass(a0,rho+.118),glass(a0+alpha,rho+.118),glass(a0+alpha,rho)]
    q.face(poly,vitre[g.choice(([3,1,5,8],[2,3,1,9],[8,3,4,5],[3,4,6,7],[2,8,1,5])[k])])
  q.beam(glass(a,.125,-.07),glass(a,.789,-.07),.042,bronzel,8,end=.071)
  q.beam(glass(a,.24,-.134),glass(a,.659,-.134),.019,copper,6)
  p=a+dt*.5
  # The leading describes little lancets inside the stone tracery.
  for sg in (-1,1):
   stalk([glass(p+sg*(dt*.39)*sin(pi*t/12),.203+.55*t/12,-.057) for t in range(13)],.026,copper)
  X,Y,Z=glass(p,.872,-.088);w=r*.095
  radius_rod(q,(X,Z),w,.046,Y,plinth,22)
  q.face([(X+w*cos(v*pi/11),Y+.032,Z+w*sin(v*pi/11)) for v in range(22)],vitre[g.choice([0,3,4,6,7,11])])
  for sg in (-1,1):
   q.beam((X-w*.672,Y,Z+sg*w*.672),(X+w*.672,Y,Z-sg*w*.672),.023,noir,6)
  x,yf,z=glass(a,.77,-.148)
  q.orb(x,yf,z,.071,copper,7)
 for radial in [.132,.756,.784,.985]:radius_rod(q,(xc,zc),r*radial,.048,y-.103,stone if radial>.76 else noir,104)
 rose(.795,.16,.01,vitre[1],[0,4,5,8,11])
 medallion(q,xc,y,zc,[(.019,.071),(.211,.185),(.289,.16,noir),(.321,.202),(.391,.192),(.431,.117,copper)],vitre[9],48)
 medallion(q,xc,y,zc,[(r,.01),(r,.24),(r+.086,.28),(r+.213,.241,rock),(r+.242,.307),(r+.338,.313,grit),(r+.445,.162),(r+.529,.161),(r+.591,.007)],plinth,108)
 radius_rod(q,(xc,zc),r+.167,.055,y-.263,bronzel,108)
def vestibule():
 q=Mesh();g=Random(164652)
 # The walls continue through the connection to the great drum.
 q.box(0,10.382,9.051,23.342,19.838,18.243,strata)
 for sg in [-1,1]:
  q.box(sg*8.185,0,8.741,7.043,1.403,17.507,strata)
  for zz,dx,dy,h,m in [(.479,.28,.895,1.019,grit),(1.078,.227,1.061,.201,rock),(1.335,.346,.749,.177,salt),(4.893,.19,.634,.296,ash),(5.112,.24,.826,.168,stone),(8.91,.04,.237,.424,grit),(9.18,.125,.373,.116,plinth),(14.43,.171,.315,.334,stone),(15.13,.172,.327,.133,ash),(15.307,.259,.634,.227,salt),(15.669,.446,.872,.248,rock),(16.025,.356,.941,.242,copper)]:
   q.box(sg*8.307,-.667,zz,6.808+dx,dy,h,m)
  for s in range(6):
   xf=sg*(5.726+s*1.036)
   q.box(xf,-.913,15.051,.388,.589,.537,ash)
   q.box(xf,-.956,15.24,.466,.607,.196,plinth)
  for i in range(2):
   # Glazed returns to north wall.
   x=sg*(6.82+3.24*i)
   for k in range(3):
    z=2.725+k*3.948
    r=.938;h=1.179 if k<2 else 1.555
    q.box(x,-.746,z,r*2,.182,h*2,vitre[g.choice([4,5,7,8,8,11])])
    q.face([(x+r*cos(a*pi/23),-.843,z+h+r*sin(a*pi/23)) for a in range(24)],windowtones[3])
    gate_arch(q,x,-.859,z+h,r,.227,.37,[plinth,ash],13,True)
    q.box(x,-.939,z-h-.068,2.407,.693,.257,rock)
    for j in [-1,1]:
     q.box(x+j*(r+.095),-.883,z,.202,.399,h*2,rock)
     q.box(x+j*(r+.095),-.941,z+h,.306,.421,.148,salt)
    for j in range(7):
     fx=(j-3)*r/4;he=sqrt(r*r-fx*fx)
     q.box(x+fx,-.869,z+he/2,.069 if j==3 else .036,.067,h*2+he,noir)
    for j in [-.63,0,.65,1]:q.box(x,-.872,z+j*h,2*r,.062,.041,copper)
   q.box(x,-.796,13.738,2.342,.205,.791,ash)
   medallion(q,x,-.878,13.735,[(.022,.171),(.151,.223,copper),(.251,.147),(.33,.266),(.433,.16)],rock,20)
  # Twin edge piers and gutters with real downspouts.
  for x in [sg*5.236,sg*8.426,sg*11.473]:
   q.box(x,-.882,7.529,.617,.963,15.028,rock)
   for z in [1.238,4.717,9.007,14.687]:
    q.box(x,-1.126,z,.941,.708,.339,salt)
    q.box(x,-1.17,z+.178,1.047,.757,.127,ash)
  x=sg*11.833
  q.tube([(x,-1.57,.3),(x,-1.276,.562),(x,-1.276,14.633),(x,-1.401,14.881),(x,-1.401,15.849)],.089,bronzel,10)
  for k in range(9):q.cyl(x,-1.276,.91+1.64*k,.12,.126,noir,11)
  for j in range(6):
   y=1.619+j*2.74
   q.box(sg*11.703,y,8.643,.787,.373,17.318,rock)
   q.box(sg*11.778,y,15.768,.782,.731,.341,salt)
  for z in [1.194,5.13,9.179,15.717,16.05,17.385]:q.box(sg*11.69,8.623,z,.666,18.631,.251,ash)
 # Central arch, column capitals with individual leaves.
 gate_arch(q,0,-.474,11.232,4.487,.723,1.459,[stone,rock,ash,plinth],37,True)
 gate_arch(q,0,-.267,11.232,4.13,.337,1.213,[grit,rock],37,False)
 for sg in [-1,1]:
  for j in range(4):
   x=sg*(4.369+.342*j)
   q.box(x,-.66,5.797,.369,1.665,11.1,ash)
   q.lathe(x,-1.402,[(.03,.249),(.997,.258),(1.1,.278),(1.134,.293),(1.227,.212),(1.38,.176),(10.828,.149),(10.961,.182),(11.099,.254),(11.38,.257)],stone,14)
   q.cyl(x,-1.402,1.11,.315,.054,noir,14)
   q.cyl(x,-1.402,10.992,.212,.046,copper,14)
   for h in range(4):q.beam((x+.141*cos(pi*h/3),-1.402-.146*sin(pi*h/3),10.787),(x+.256*cos(pi*h/3),-1.402-.26*sin(pi*h/3),11.13),.051,ash,6,end=.096)
  for z in [1.032,11.336]:q.box(sg*4.887,-1.032,z,1.831,1.302,.298,rock)
 q.box(0,.347,8.341,9.413,.364,16.843,ash)
 # A plain backed, daylight-filled fan light and a circular rose.
 q.box(0,.088,8.355,8.304,.172,5.814,vitre[8])
 q.face([(4.283*cos(j*pi/35),-.022,11.232+4.283*sin(j*pi/35)) for j in range(36)],windowtones[3])
 for j in range(-13,14):
  x=.303*j;zz=11.23+sqrt(4.14**2-x*x);q.box(x,-.039,(zz+5.392)/2,.056,.098,zz-5.392,bronzel)
 for j in range(16):
  zz=5.398+j*.59;w=4.134 if zz<11.2 else sqrt(4.134**2-(zz-11.2)**2)
  q.box(0,-.057,zz,2*w,.118,.052,noir)
 tracery(q,0,-.161,10.671,3.385,20)
 # Three doors and four pillars support a narrow lookout gallery.
 for j in range(3):
  instance(hall,trade_door(j),'BG09 • Oak leaves',xy((0,-72.46,0),pi,2.785*(j-1),.093,0),pi)
 for j in range(4):
  x=2.784*(j-1.5)
  q.lathe(x,-.641,[(.446,.355),(.68,.383),(.835,.358),(.952,.291),(1.034,.313),(1.121,.241),(4.222,.207),(4.286,.253),(4.337,.237),(4.531,.337),(4.612,.353)],grit,20)
  q.box(x,-.627,4.661,.827,.939,.167,salt)
  for z in [.856,1.101,4.241,4.566]:q.cyl(x,-.641,z,.316 if z<1 or z>4.4 else .253,.056,bronzel,26)
 q.box(0,-.211,4.886,8.681,1.073,.507,ash)
 q.box(0,-.588,5.147,8.918,1.941,.254,rock)
 q.box(0,-.607,5.376,9.031,2.081,.216,plinth)
 for j in range(-16,17):
  x=j*.262
  q.box(x,-1.561,5.988,.039,.051,1.131,noir)
  if not j%4:q.orb(x,-1.56,6.604,.086,copper,7)
  else:q.orb(x,-1.56,6.011,.052,bronzel,7)
 for zz in [5.673,6.291,6.541]:q.box(0,-1.554,zz,8.721,.118,.078,copper)
 # A lunette in the shallow gable, lead coping and blind attics.
 for z,w,depth,h,mt in [(16.833,23.479,2.211,1.326,strata),(17.564,23.818,2.349,.258,rock),(17.836,24.241,2.791,.297,plinth),(18.094,24.396,2.838,.261,seam)]:
  q.box(0,-.082,z,w,depth,h,mt)
 for j in range(-12,13):
  x=j*.913
  if not j%3:q.box(x,-1.19,16.89,.315,.377,1.051,ash)
  else:
   q.box(x,-1.201,16.773,.737,.153,.618,vitreum)
   for t in range(7):q.box(x,-1.301,16.513+.082*t,.725,.113,.037,plating)
 for sg in [-1,1]:
  q.face([(0,-1.226,18.16),(7.375*sg,-1.226,18.16),(0,-1.226,20.982)],strata)
  q.face([(0,-1.565,21.052),(sg*7.963,-1.565,18.121),(sg*7.963,13.41,18.121),(0,13.41,21.052)],sheets[3])
  for y,z,m in [(-1.418,20.794,plinth),(-1.607,20.997,seam)]:
   q.beam((0,y,z),(sg*7.94,y,z-2.93),.153,m,8)
  for j in range(10):
   x=j*.72*sg
   q.box(x,-1.318,20.454-abs(x)*.368,.227,.256,.308,ash)
  q.box(9.981*sg,6.341,18.183,4.509,15.288,.286,plating)
  x=11.461*sg
  q.lathe(x,-.619,[(17.88,.46),(18.545,.517),(19.003,.313),(19.196,.378),(19.422,.316),(20.091,.084)],rock,12)
  q.orb(x,-.619,20.004,.21,noir,10)
 medallion(q,0,-1.478,19.243,[(.002,.054),(.451,.078,bronzel),(.564,.161,noir),(.604,.174,stone),(.789,.028,rock)],noir,48)
 for j in range(7):q.box(0,-1.612,18.942+j*.094,.759,.045,.046,bronzel)
 return q.finish('Halls / great western return',True)
instance(hall,vestibule(),'BG08 • Portico',(0,-72.46,0),pi)
q=Mesh()
for j in range(3):
 front=-3.148+.428*j;back=.288
 w=12.396-j*.732
 q.box(0,(front+back)/2,.019+j*.147+.056,w,back-front,.139,ash)
 for k in range(13):
  q.box((k-6)*w/13,(front+back)/2,.147+j*.147,w/13-.006,back-front,.043,riser)
  q.box((k-6)*w/13,front,.141+j*.147,w/13-.007,.074,.061,stone)
instance(hall,q.finish('Halls / steps',True,.004),'BG10 • Vestibule steps',(0,-72.46,0),pi)
