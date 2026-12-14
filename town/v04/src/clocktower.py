"""The surveyor's campanile. Four 5.7 m astronomical dials, real surrounds
and glazing, masonry staircase, lantern, public door and service balcony.
The 31.85 m finial keeps the original survey datum.
"""
campanile=collection('19  /  Campanile  •  天文時計と鐘楼')
for name in ['T01','T02','T04','T05','P02']:remove(name)
marine=make('Clock • blued steel','2d515b',.29,.435,asset='rusty_metal_03',uv=2.37,strength=.474,normal=.22,noise=.41,coat=.25,family='metal')
bronzel=make('Clock • verdigris','50817a',.42,.51,asset='green_metal_rust',uv=3.1,strength=.61,normal=.52,noise=.69,family='metal')
noir=make('Clock • phosphor bronze','75533b',.36,.762,asset='rusty_metal_03',uv=1.21,strength=.49,normal=.33,noise=.42,coat=.17,family='metal')
vitreum=make('Clock • enamelled bronze','15232b',.29,.466,asset='marble_rock_03',uv=3.692,strength=.58,normal=.12,noise=.56,coat=.36,family='metal')
moon=make('Clock • tarnished silver','cdc8b2',.31,.62,noise=.42,family='metal')
ivor=make('Clock • ivory glaze','f4dfac',.32,.48,emit=.157,noise=.42,coat=.436,family='metal')
needle=make('Clock • leaf gold','f5ca77',.256,.693,emit=.164,noise=.46,coat=.34,family='metal')
grit=make('Clock • sooty sandstone','aa9780',.736,asset='old_sandstone_02',uv=2.93,strength=.91,noise=.69,normal=.77,family='masonry')
riser=make('Clock • worn limestone','d4c8ab',.477,asset='monastery_stone_floor',uv=3.8,strength=.814,noise=.47,normal=.65,family='masonry')
exposed(grit,.61);exposed(riser,.56);wet(riser)
for m in [noir,bronzel,marine]:aged_metal(m)
def medallion(q,x,y,z,profile,mt,n=72):
 # Radial moulding in the X,Z plane, with the display side facing -Y.
 last=None
 for row in profile:
  r,h=row[:2];ring=[(x+r*cos(TAU*i/n),y-h,z+r*sin(TAU*i/n)) for i in range(n)]
  if last:
   for i in range(n):
    j=(i+1)%n
    q.face([last[i],last[j],ring[j],ring[i]],mt if len(row)==2 else row[2],None,True)
  last=ring
def radius_rod(q,c,r,s,y,mt,steps=92):
 medallion(q,c[0],y,c[1],[(r+s*cos(i*TAU/7),s*sin(i*TAU/7)) for i in range(8)],mt,steps)
def circular_stair():
 q=Mesh();g=Random(9306)
 q.cyl(0,0,0,7.322,.588,mortar,192)
 for j in range(4):
  z=.15*j+.019;rr=9.-.53*j;n=[62,61,57,53][j];a=TAU/n
  q.cyl(0,0,z,rr-.042,.124,grit,144)
  for i in range(n):
   t=a*(i+j*.5)
   cornice(q,rr,t+.00081,t+a-.00081,z,z+.149+g.uniform(-.001,.001),rr-.667,g.choice([rock,salt,riser,riser,riser,sand]),3)
   if j==3:
    # Inlaid iron and inboard step stones.
    cornice(q,rr-.663,t+.001,t+a-.001,z,z+.146,5.726,g.choice([riser,rock,salt,riser]),3)
   line=rr-.064
  strip(q,line,.027,z+.1515,noir,n=320)
 for j in range(43):
  t=TAU*j/43
  cornice(q,5.733,t+.001,t+TAU/43-.001,.562,.615,3.201,g.choice([riser,stepslat,riser,darkStone]),3)
 for r,wd,mt in [(5.56,.084,bronzel),(5.686,.041,copper),(5.427,.032,gold),(4.113,.048,iron)]:
  strip(q,r,wd,.619,mt,n=192)
 for j in range(72):
  t=TAU*j/72;r=5.254
  q.face([polar(r-.182,t,.618),polar(r,t-.015,.618),polar(r+.184,t,.618),polar(r,t+.015,.618)],brass)
 return q.finish('Tower / radial stairs')
instance(campanile,circular_stair(),'P02 • Limestone 4 × 150 mm')
def tower_body():
 q=Mesh()
 # A continuous backing behind the limestone courses, plus the projecting
 # cornices which collect rain. Square jambs rake in to the bell chamber.
 for z0,z1,w,m in [( .612,.83,7.78,grit),(.824,.936,7.584,stone),(.936,1.131,7.386,riser),(1.131,1.236,7.252,noir),(1.236,1.363,7.04,stepslat),(1.363,2.346,6.588,chisel),(2.344,2.478,6.724,rock),(2.478,2.546,6.844,bronzel),(2.54,2.784,6.675,stone),(2.78,12.264,5.834,grit),(12.127,12.312,6.299,rock),(12.312,12.468,6.543,plinth),(12.468,12.539,6.689,copper),(12.539,12.811,6.642,vitreum),(12.811,13.031,6.771,chisel),(13.031,13.171,6.937,salt),(13.171,13.242,6.938,noir),(13.24,19.09,6.092,grit),(19.091,19.242,6.439,plinth),(19.24,19.449,6.679,marine),(19.449,19.756,6.924,chisel),(19.756,19.882,7.192,rock),(19.88,20.031,7.247,bronzel),(20.027,20.106,7.336,noir),(20.09,20.252,6.989,riser),(24.118,24.447,6.064,salt),(24.44,24.532,6.3,bronzel),(24.53,24.727,6.629,oak),(24.726,24.92,6.962,bronzel)]:
  q.box(0,0,(z0+z1)*.5,w,w,z1-z0,m)
 for sx in (-1,1):
  for sy in (-1,1):
   x=2.921*sx;y=2.921*sy
   q.box(x,y,7.48,.694,.694,9.495,grit)
   for j in range(15):
    z=2.786+j*.624
    q.box(x,y,z+.309,.793 if j%2 else .851,.854 if j%2 else .787,.609,stone if j%4 else rock)
   q.box(x,y,12.016,1.13,1.13,.413,salt)
   q.box(x,y,16.145,.688,.688,5.814,chisel)
   for z in (13.238,13.581,18.631,18.967):
    q.box(x,y,z,.844,.844,.153,salt)
   x=sx*2.558;y=sy*2.558
   q.lathe(x,y,[(20.182,.517),(20.389,.587),(20.61,.469),(20.691,.487,copper),(20.774,.366),(21.,.323),(23.341,.28),(23.392,.339),(23.639,.381),(23.894,.462),(24.331,.606)],rock,22)
   for z,r,h in [(20.568,.511,.065),(20.768,.423,.091),(21.283,.34,.049),(23.153,.324,.053),(23.446,.384,.071),(23.68,.479,.084),(23.871,.549,.065)]:
    q.cyl(x,y,z,r,h,bronzel if h>.065 else copper,20)
   q.box(x,y,23.939,1.062,1.061,.377,stone)
 # Bell frame on the bearing line, iron tie bars & pulley.
 for x in (-.62,.62):
  q.box(x,0,23.847,.347,5.739,.373,oak)
  for y in [-2.129,-.866,.866,2.129]:q.box(x,y,23.869,.399,.142,.464,iron)
 for y in [-1.622,0,1.622]:q.box(0,y,23.583,5.876,.312,.302,wood)
 for i in [-1,1]:q.beam((i*.447,0,23.684),(i*.136,0,23.08),.111,noir,10)
 q.lathe(0,0,[(22.941,.111),(22.82,.552),(22.503,.719),(21.628,.818),(21.215,1.029),(20.928,1.253),(20.914,1.299),(20.943,1.376),(21.037,1.396),(21.102,1.32),(21.291,1.122),(21.543,.974),(21.87,.897),(22.576,.817),(22.839,.736),(22.944,.673),(23.016,.376),(23.202,.229),(23.419,.181)],noir,50,caps=False)
 for z,r,h in [(21.055,1.349,.068),(21.214,1.212,.041),(21.613,.963,.042),(22.576,.839,.056),(22.682,.808,.039),(22.883,.741,.045)]:q.lathe(0,0,[(z,r-.026),(z+.011,r),(z+h-.012,r),(z+h,r-.034)],copper,52,caps=False)
 q.cyl(0,0,22.641,.061,.428,iron,12)
 q.orb(0.,0.,22.62,.132,bronzel,12)
 cl=Mesh()
 cl.beam((0,0,.021),(0,0,-1.953),.045,iron,16,.067)
 cl.orb(0,0,-1.608,.204,noir,20)
 cl.orb(0,0,-1.964,.084,bronzel,12)
 cl.cyl(0,0,-1.841,.079,.048,copper,16)
 for height in [-.211,-1.517,-1.756]:cl.cyl(0,0,height,.101,.061,copper,16)
 instance(campanile,cl.finish('Bell / clapper'),'T14 • Bronze clapper',(0,0,22.628))
 return q.finish('Tower / ashlar and belfry',True,.008)
instance(campanile,tower_body(),'T01 • 31.85 m / Ashlar core')
def weathervane():
 q=Mesh();profile=[(24.917,3.513),(25.112,3.199),(25.244,2.954),(25.549,2.683),(26.018,2.294),(26.76,1.696),(27.643,1.075),(28.18,.716),(28.86,.46),(29.071,.348)]
 for j in range(4):
  phi=pi*j/2
  def pt(z,r,pos,delta=0.):return xy((0,0,0),phi,r*pos,-r-delta,z)
  for i in range(1,len(profile)):
   v,u=profile[i-1];z,r=profile[i]
   for k in range(12):
    a=k/6-1;d=(k+1)/6-1
    q.face([pt(v,u,a),pt(v,u,d),pt(z,r,d),pt(z,r,a)],bronzel if (k+2*i)%5 else stained)
    q.beam(pt(v,u,a,.014),pt(z,r,a,.014),.019 if k else .067,noir if k%2 else copper,6,caps=False)
   if i in (1,2,4,7,8):q.beam(pt(z,r,-1,.013),pt(z,r,1,.013),.021,copper,6,caps=False)
  xx,yy,_=pt(24.91,3.109,-1)
  q.lathe(xx,yy,[(24.931,.221),(25.041,.252),(25.171,.183),(25.449,.137),(25.642,.211,copper),(25.751,.104),(26.656,.014,copper)],bronzel,9)
 q.lathe(0,0,[(28.942,.5),(29.074,.578),(29.316,.478),(29.599,.303),(30.007,.147),(30.639,.076),(31.85,.015)],noir,15)
 q.orb(0,0,29.846,.267,needle,14)
 for k in (-.022,.022):q.beam((k,-.98,30.89),(k,1.107,30.89),.032,copper,7)
 q.face([(0,-1.236,30.899),(0,-.649,30.721),(0,-.753,30.914),(0,-.649,31.087)],needle)
 for sg in (-1,1):q.face([(0,.571,30.911),(0,1.014,30.911),(0,1.246,30.911+.343*sg),(0,.779,30.911+.3*sg)],needle)
 return q.finish('Tower / soldered copper roof')
instance(campanile,weathervane(),'T05 • Verdigris roof')
def roman(q,txt,theta,r,zc,depth,width=.108,h=.331):
 # A raised classical inscription with real side faces and small serifs.
 def pt(a,b,y):return ((r+b)*sin(theta)+a*cos(theta),y,zc+(r+b)*cos(theta)-a*sin(theta))
 def stroke(x,y,u,v,w=.037):
  mag=hypot(v-y,u-x);dx=(v-y)*w*.5/mag;dz=(x-u)*w*.5/mag
  ext=[(x+dx,y+dz),(u+dx,v+dz),(u-dx,v-dz),(x-dx,y-dz)]
  f=[pt(a,b,depth) for a,b in ext];bk=[pt(a,b,depth+.046) for a,b in ext]
  q.face(f,ivor)
  for k in range(4):q.face([f[k],bk[k],bk[(k+1)%4],f[(k+1)%4]],copper)
 widths=[width*(.843 if t=='I' else 1.483) for t in txt];s=-sum(widths)*.5
 for t,w in zip(txt,widths):
  x=s+w*.5;d=w*.427;v=h*.5
  if t=='I':
   stroke(x,-v,x,v,.041)
   for g in (-1,1):stroke(x-d,v*g,x+d,v*g,.019)
  elif t=='X':stroke(x-d,-v,x+d,v,.026);stroke(x+d,-v,x-d,v,.045)
  else:stroke(x,-v,x+d,v,.026);stroke(x,-v,x-d,v,.041)
  s+=w
def movable_hands():
 # Cast separately. Both pivots coincide with the tang in the drum.
 parts=[]
 for i,(ang,span,y) in enumerate([(pi/2,1.53,-3.383),(pi/2,2.29,-3.522)]):
  q=Mesh();z=0.
  def pos(x,u,h=0.):return (x*cos(ang)-u*sin(ang),y-h,z+x*sin(ang)+u*cos(ang))
  q.beam(pos(-.53,0),pos(span-.032,0),.057,needle if i else ivor,7,.026)
  q.orb(*pos(-.551,0),.121,noir,12)
  q.orb(*pos(-.556,0,.078),.07,needle,11)
  for sg in [-1,1]:
   shape=[pos(u*span,v*sg,h) for u,v,h in [(.21,.015,.023),(.634,.107,.003),(.879,.07,.013),(1.,.0,.018),(.716,.026,.048)]]
   q.face(shape,needle if i else ivor)
   q.tube(shape,.012,gold,6)
  parts.append(q.finish('Clock / '+('minutes' if i else 'hours'),True))
 return parts
clock_hands=movable_hands()
def dial():
 q=Mesh();z=16.145
 def pol(a,r,d):return (r*cos(a),d,z+r*sin(a))
 def bezel(r,w,y,m):radius_rod(q,(0,z),r,w,y,m,112)
 for y,r,mt in [(-3.069,2.91,marine),(-3.113,2.798,noir),(-3.168,2.686,vitreum),(-3.194,2.384,marine),(-3.202,2.329,vitreum),(-3.214,1.734,marine),(-3.233,1.104,vitreum)]:
  q.face([pol(j*TAU/128,r,y) for j in range(128)],mt)
 for r,w,d,m in [(2.847,.091,-3.092,bronzel),(2.766,.042,-3.121,copper),(2.657,.035,-3.156,gold),(2.394,.05,-3.207,noir),(2.333,.029,-3.219,needle),(1.762,.047,-3.233,copper),(1.693,.019,-3.238,ivor),(1.103,.047,-3.257,gold),(.461,.016,-3.26,moon)]:
  bezel(r,w,d,m)
 for i in range(120):
  a=TAU*i/120
  q.beam(pol(a,2.41 if i%10==0 else 2.504 if i%2==0 else 2.564,-3.212),pol(a,2.613,-3.217),.031 if i%10==0 else .0131 if not i%2 else .0067,needle,5,caps=False)
  if not i%2:
   q.orb(*pol(a,2.707,-3.17),.026,noir,5)
  if i%10==0:
   q.orb(*pol(a,2.511,-3.256),.047,ivor,7)
  if i%5==0:
   q.beam(pol(a,1.133,-3.256),pol(a,1.677,-3.256),.0093,copper,5,caps=False)
   q.face([pol(a-.062,1.337,-3.262),pol(a,1.54 if not i%10 else 1.672,-3.262),pol(a+.062,1.336,-3.262),pol(a,1.157,-3.262)],bronzel if i%10 else copper)
 for j,txt in enumerate(('XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI')):
  roman(q,txt,j*TAU/12,2.045,z,-3.307,.137,.371)
 for j in range(32):
  a=TAU*j/32
  d=1.0 if j%2==0 else .718
  q.face([pol(a-.101,.381,-3.271),pol(a,d,-3.286),pol(a,.323,-3.303)],copper)
  q.face([pol(a+.101,.381,-3.271),pol(a,d,-3.286),pol(a,.323,-3.303)],noir)
 for j in range(8):
  a=TAU*j/8+.0421
  q.orb(*pol(a,.901,-3.308),.034,moon,7)
 q.beam((0,-3.267,z),(0,-3.593,z),.153,copper,24)
 q.orb(0,-3.62,z,.112,needle,16);q.orb(0,-3.72,z,.053,marine,10)
 # Pierced corner ornaments.
 for sx in [-1,1]:
  for sy in [-1,1]:
   x=2.188*sx;zz=z+2.303*sy
   radius_rod(q,(x,zz),.262,.028,-3.221,copper,24)
   for i in range(8):
    t=i*TAU/8
    q.beam((x+.07*cos(t),-3.222,zz+.07*sin(t)),(x+.235*cos(t),-3.245,zz+.235*sin(t)),.033,gold,6)
   q.orb(x,-3.269,zz,.081,bronzel,9)
 return q.finish('Tower / engraved dial',True)
def face_detail():
 q=Mesh();g=Random(6311)
 # Mechanical room behind louvres, pilaster pairs, spandrel carving and a
 # rosette under a copper weather hood.
 for sg in [-1,1]:
  q.box(sg*2.378,-2.972,7.405,.423,.312,9.188,chisel)
  for x in [2.067,1.735]:
   x*=sg
   q.lathe(x,-3.166,[(2.63,.253),(2.941,.291),(3.013,.234),(3.067,.232,noir),(3.181,.164),(10.548,.164),(10.697,.213),(10.764,.226),(10.845,.199),(10.966,.274),(11.101,.311),(11.301,.312)],rock if abs(x)>2 else salt,14)
   for z in (3.236,4.8,6.348,7.915,9.484,10.434):q.cyl(x,-3.166,z,.169,.042,noir,16)
  for j in range(10):
   z=3.174+.846*j
   q.box(sg*2.451,-3.103,z,.327,.194,.721,sand if j%3 else plinth)
   q.box(sg*2.451,-3.204,z,.137,.052,.476,grit)
   q.orb(sg*2.452,-3.219,z,.066,copper,6)
  # Twin bell-room fillets.
  for x in (2.102,2.811):
   xx=x*sg
   q.lathe(xx,-2.872,[(20.288,.176),(20.637,.163),(20.781,.119),(21.911,.164),(22.879,.147),(23.284,.149),(23.443,.18)],salt,10)
   q.cyl(xx,-2.872,22.859,.151,.071,copper,10)
  q.box(sg*2.904,-3.214,16.144,.347,.184,5.489,bronzel)
  for j in range(14):q.box(sg*2.923,-3.324,13.362+.42*j,.291,.137,.198,stone)
 q.box(0,-2.955,6.324,2.908,.171,7.198,vitreum)
 q.face([(1.448*cos(i*pi/32),-3.094,9.623+1.448*sin(i*pi/32)) for i in range(33)],marine)
 gate_arch(q,0,-3.162,9.638,1.427,.344,.354,[salt,plinth,stone],23,True)
 gate_arch(q,0,-3.087,9.639,1.767,.127,.287,bronzel,19)
 for j in range(31):
  z=2.981+j*.2165
  q.box(0,-3.061,z,2.714,.079,.184,marine if j%3 else bronzel)
  q.box(0,-3.136,z+.016,2.793,.136,.041,noir)
 for j in range(9):
  x=(j-4)*.327
  q.box(x,-3.204,6.291,.057,.117,6.635,bronzel)
  q.box(x,-3.246,6.343,.022,.084,6.413,copper)
 for j in range(18):
  a=pi*j/17
  q.beam((0,-3.196,9.636),(1.389*cos(a),-3.206,9.636+sin(a)*1.389),.023,copper,6,caps=False)
 # Small orrery with jewel-like opal rather than an emissive star.
 for i in range(24):
  a=TAU*i/24
  q.beam((.523*cos(a),-3.314,6.821+.523*sin(a)),(1.121*cos(a),-3.322,6.821+1.121*sin(a)),.044,needle if i%3==0 else noir,6,.023)
 for r,th,dp,m in [(1.147,.068,-3.314,noir),(1.1,.029,-3.383,copper),(.888,.031,-3.359,gold),(.437,.071,-3.343,copper),(.319,.026,-3.395,ivor)]:
  radius_rod(q,(0,6.821),r,th,dp,m,64)
 for j in range(8):
  a=TAU*j/8
  def point(t,r,y):return (r*cos(t),y,6.821+r*sin(t))
  p0=point(a,0,-3.478);p1=point(a,.963 if j%2==0 else .753,-3.433)
  q.face([p0,point(a-.318,.394,-3.36),p1],gold)
  q.face([p0,p1,point(a+.318,.394,-3.36)],bronzel)
 q.orb(0,-3.456,6.821,.247,raku,19);q.orb(0,-3.684,6.821,.09,gold,12)
 for j in range(25):
  x=(j-12)*.2661
  for z,y in [(12.683,-3.413),(19.547,-3.484),(24.602,-3.328)]:q.box(x,y,z,.123,.293,.236,rock if z<22 else oak)
  if j%2==0:
   q.box(x,-3.156,11.752,.213,.377,.53,stone)
   q.orb(x,-3.329,11.748,.102,copper,7)
   q.box(x,-3.333,12.784,.143,.108,.146,gold)
 # Venetian bell-room opening. The mouth sits above a proper parapet.
 for i in range(26):
  a=pi*i/26;v=a+pi/26
  X1,Z1=2.163*cos(a),21.913+2.163*sin(a);X2,Z2=2.163*cos(v),21.913+2.163*sin(v)
  q.face([(X1,-2.813,Z1),(X1,-2.813,24.258),(X2,-2.813,24.258),(X2,-2.813,Z2)],stone)
  q.face([(X1,-2.813,Z1),(X2,-2.813,Z2),(X2,-2.475,Z2),(X1,-2.475,Z1)],chisel)
 gate_arch(q,0,-2.857,21.898,2.109,.328,.298,[stone,salt,rock],27,True)
 archband(q,0,-3.116,21.898,2.101,2.17,noir,40)
 for x in (-2.555,2.555):q.box(x,-2.583,23.239,.997,.577,1.838,plinth)
 for j in range(21):
  x=(j-10)*.317
  q.box(x,-3.357,20.786,.047,.061,1.138,iron)
  q.orb(x,-3.357,21.301,.061,brass,6)
  if j%2==0:
   q.box(x,-3.357,20.677,.076,.08,.657,noir)
   q.orb(x,-3.357,20.81,.072,gold,6)
  if j<20:q.beam((x,-3.357,20.637),(x+.317,-3.357,21.043),.019,copper,5,caps=False)
 for z in (20.381,20.543,21.059,21.292):q.box(0,-3.357,z,6.818,.094,.066,noir)
 for x in [-3.355,3.355]:q.lathe(x,-3.357,[(20.151,.142),(20.529,.126),(21.127,.093),(21.28,.128),(21.558,.058)],bronzel,8)
 return q.finish('Tower / sides',True)
def doorway():
 q=Mesh()
 for i in range(5):
  q.box(0,-3.751+i*.16,.686+i*.13,2.904-i*.114,1.304-i*.173,.147,riser)
  q.box(0,-4.399+i*.249,.746+i*.13,2.911-i*.115,.058,.039,stone)
 q.box(0,-3.389,2.773,2.179,.287,3.192,oak)
 for k in range(20):
  x=(k-9.5)*.097;top=3.879+sqrt(max(.001,.98**2-x*x))
  q.box(x,-3.541,(top+1.208)/2,.092,.095,top-1.208,hutch if k%5 else weathered)
 for sg in [-1,1]:
  q.lathe(sg*1.158,-3.513,[(1.194,.214),(1.341,.251),(1.512,.176),(3.778,.174),(3.886,.219)],rock,16)
  q.box(sg*.061,-3.591,2.714,.067,.047,2.919,noir)
  for z in [1.542,2.038,3.796]:
   q.box(sg*.567,-3.601,z,.798,.076,.139,iron)
   for j in range(6):q.orb(sg*(.25+.123*j),-3.646,z,.026,copper,6)
  q.orb(sg*.258,-3.66,2.571,.074,copper,9)
  radius_rod(q,(sg*.258,2.433),.101,.027,-3.693,copper,20)
 gate_arch(q,0,-3.526,3.879,.979,.369,.405,[stone,salt,rock],19,True)
 gate_arch(q,0,-3.438,3.879,1.352,.088,.421,bronzel,19)
 return q.finish('Tower / caretaker’s door',True,.004)
dialface=dial();sideface=face_detail()
for j in range(4):
 a=j*pi/2
 instance(campanile,dialface,'T02 • Astronomical dial',ang=a)
 instance(campanile,sideface,'T04 • Instrument case',ang=a)
 for ii,me in enumerate(clock_hands):
  hand=instance(campanile,me,'T13 • '+('Minute' if ii else 'Hour'),loc=(0,0,16.145),ang=a)
  hand['turns_per_day']=24. if ii else 2.
  hand['dial_yaw']=a
instance(campanile,doorway(),'T08 • North door',ang=pi)
