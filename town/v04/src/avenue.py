"""Street-level trades on the three ways out of the square. Through the
slightly uneven glazing are actual counters, shelves, curtains and lamps."""
concessions=collection('26  /  Rues marchandes  •  門前の商家')
def sash_shop(i):
 q=Mesh();g=Random(18482+i)
 side=[dyed,oak,tint,owood,noir,hutch][i]
 for j,x in enumerate([-3.223,.0,3.223]):
  y=-4.531
  if j:
   # Outer frame and internal opening lights.
   for s in (-1,1):
    q.box(x+s*1.106,y,2.127,.135,.206,2.524,side)
    q.box(x+s*1.035,y-.059,2.14,.025,.104,2.497,brass)
   for zz in [.95,2.733,3.337]:
    q.box(x,y,zz,2.308,.19,.113,side)
    q.box(x,y-.069,zz+.059,2.277,.087,.028,brass)
   q.box(x,y+.042,.908,2.578,.55,.107,stone)
   q.box(x,y-.036,.797,2.499,.509,.121,plinth)
   for n in range(1,6):
    xx=x+(n-3)*.3396
    q.box(xx,y+.001,2.103,.047 if n%2 else .029,.071,2.241,side)
    if n%2:q.box(xx,y-.043,2.144,.012,.012,2.39,brass)
   for k in range(1,5):q.box(x,y+.018,.962+k*.434,2.092,.044,.029,side)
   if i in [0,2,4]:
    for sg in (-1,1):
     q.box(x+sg*1.09,y-.042,1.204,.164,.172,.331,wood)
     q.orb(x+sg*1.09,y-.038,1.387,.057,brass,8)
    q.beam((x-1.096,y-.077,1.24),(x+1.096,y-.077,1.24),.026,brass,8)
    for k in range(16):
     xx=x-.93+k*.124
     q.cyl(xx,y-.077,1.02,.0095,.22,bronzel,6)
     q.orb(xx,y-.077,1.17,.022,copper,6)
   for k in range(6):
    for l in range(5):
     xx=x+(k-2.5)*.34
     tv=.967+l*.434 if l<4 else 2.729;ww=.434 if l<4 else .63
     sl=g.uniform(-.006,.006);sep=g.uniform(-.008,.008)
     q.face([(xx+u*.17,y+.021+v*sl+u*sep,tv+(v*.501+.5)*ww) for u,v in [(-1,-1),(1,-1),(1,1),(-1,1)]],g.choice([pane[0],pane[2],pane[2],pane[i%4]]))
  else:
   # Heavy double doors, patinated finger plates, a worn threshold.
   q.box(x,y+.132,1.669,2.337,.159,3.294,hutch)
   for s in (-1,1):
    xx=x+s*.537
    q.box(xx,y-.018,1.852,1.065,.082,3.011,side)
    for z0,w in [(.473,.216),(1.357,.141),(2.742,.123),(3.321,.116)]:
     q.box(xx,y-.067,z0,1.084,.068,w,side)
     q.box(xx,y-.113,z0-w*.39,1.056,.064,.022,owood)
    for zz,h in [(.931,.697),(2.075,1.147),(3.027,.394)]:
     q.box(xx,y-.061,zz,.791,.046,h,wood if zz<2.8 else windowtones[1])
     for d in (-1,1):
      q.box(xx+d*.381,y-.108,zz,.054,.033,h+.051,oak)
      q.box(xx,y-.114,zz+d*.49*h,.782,.043,.044,oak)
     if zz>2.8:
      for j0 in [-1,0,1]:q.box(xx+j0*.181,y-.112,zz,.025,.043,h,brass)
    for d in (-1,1):q.box(xx+d*.479,y-.062,1.839,.096,.092,2.934,side)
    for z0 in [.587,1.387,2.55]:
     q.box(xx+s*.279,y-.135,z0,.446,.031,.062,iron)
     q.cyl(xx+s*.531,y-.127,z0-.115,.041,.23,tyre,10)
     for k in range(4):q.orb(xx+s*(.131+k*.103),y-.152,z0,.014,brass,7)
    x0=x+s*.138
    q.box(x0,y-.148,1.617,.089,.034,.414,brass)
    for z0 in [1.485,1.756]:
     q.beam((x0,y-.145,z0),(x0,y-.259,z0),.019,brass,8)
     q.orb(x0,y-.24,z0,.034,milled,9)
    q.cyl(x0,y-.249,1.469,.021,.296,brass,9)
   q.box(x,y-.132,.288,2.416,.576,.118,stone)
   q.box(x,y-.231,.349,2.228,.074,.012,tyre)
   for a in [-1.162,1.162]:
    q.box(x+a,y-.1,1.856,.136,.193,3.051,wood)
    q.box(x+a,y-.139,3.237,.23,.249,.24,oak)
  # Drip sill and moulded sign boards.
  q.box(x,y-.056,3.417,2.561,.406,.094,side)
  q.box(x,y-.061,3.935,2.55,.44,.111,side)
  q.box(x,y-.124,3.686,2.464,.263,.458,side)
  q.box(x,y-.256,3.677,2.391,.037,.375,owood if i in [1,2,4] else lacquer)
  for ss in (-1,1):q.box(x,y-.274,3.678+ss*.188,2.398,.034,.022,brass)
  for k in [-1,1]:
   for val in [-1,1]:
    q.orb(x+1.117*k,y-.302,3.683+.114*val,.022,brass,7)
 for x in [-4.617,-1.611,4.684]:
  q.box(x,-4.725,2.787,.137,.241,.734,iron)
  q.tube([(x,-4.689,3.118),(x,-5.204,3.197),(x,-5.39,3.161),(x,-5.471,3.003)],.028,iron,7)
  q.tube([(x,-4.76,2.851),(x,-5.156,3.129),(x,-5.337,3.045)],.023,brass,7)
  q.cyl(x,-5.453,2.856,.022,.218,iron,10)
  q.lathe(x,-5.453,[(2.244,.018),(2.316,.068),(2.381,.149),(2.421,.132),(2.726,.171,lamp),(2.761,.207),(2.828,.154),(2.891,.033)],noir,6)
  for k in range(6):
   a=TAU*k/6
   q.beam((x+.132*cos(a),-5.453+.132*sin(a),2.416),(x+.176*cos(a),-5.453+.176*sin(a),2.73),.011,brass,5)
  q.orb(x,-5.453,2.321,.067,brass,7)
 return q.finish('Rues / shop window '+str(i),True,.0024)
def summerblind(i):
 g=Random(314+i);q=Mesh()
 mt=canvas[i];span=g.uniform(1.317,1.665)
 for x in [0.,3.223]:
  y=-4.829
  def curve(t,u):return (x+(t-.5)*2.772,y-span*u,3.403-u*.525-.099*sin(u*pi)-.016*sin(11*t)*sin(3.14*u))
  for k in range(13):
   a=k/13;z1=(k+1)/13
   m=mt if k%2==0 else flax
   for h in range(6):
    u=h/6;v=(h+1)/6
    q.face([curve(z1,u),curve(a,u),curve(a,v),curve(z1,v)],m,[(z1*4,u*2),(a*4,u*2),(a*4,v*2),(z1*4,v*2)],True)
   def skirt(s,v):
    xx,yy,zz=curve((s+k)/13,1.)
    return(xx,yy-.023-.022*v*sin(4*s+k),zz+.006-v*(.101+.077*sin(pi*s)))
   for t in range(6):
    p=t/6;r=(t+1)/6
    q.face([skirt(p,0),skirt(p,1),skirt(r,1),skirt(r,0)],m,[(p*.3,1.),(p*.3,.76),(r*.3,.76),(r*.3,1.)],True)
    q.beam(skirt(p,1),skirt(r,1),.006,calico[3],5,caps=False)
  for s in (-1,1):
   xx=x+s*1.352
   q.box(xx,y,3.269,.096,.188,.426,iron)
   q.beam((xx,y,2.637),(xx,y-span,2.857),.024,iron,7)
   q.beam((xx,y,3.337),(xx,y-span,2.84),.016,brass,7)
   q.orb(xx,y-span,2.864,.039,brass,8)
  q.beam((x-1.386,y-span,2.857),(x+1.386,y-span,2.857),.027,oak,8)
 return q.finish('Rues / store '+str(i),True)
def promenade():
 g=Random(60278)
 eq=[sash_shop(i) for i in range(6)]
 blinds=[summerblind(i) for i in range(6)]
 names=['PAPETERIE','LIVRES','MERCERIE','RELIURE','TISSUS','LIBRAIRIE','POTERIE','CARTES','FAÏENCE','HERBIER']
 names2=['PAPIERS','ESTAMPES','RUBANS','ATELIER','LIN & SOIE','ÉDITIONS','GRÈS','PLANS','VERRERIE','PLANTES']
 for j,o in enumerate(objects('R03')):
  p=o.location;a=o.rotation_euler.z;sx,sy,sz=o.scale;st=tuple(o.scale);style=g.randrange(6)
  def put(me,x=0,y=0,z=0,scale=(1.,1.,1.),ll=100,kind='R10'):
   return instance(concessions,me,kind+' • '+me.name,xy(p,a,x*sx,y*sy,z*sz),a,(sx*scale[0],sy*scale[1],sz*scale[2]),limit=ll)
  put(eq[style],ll=155)
  use=g.choice([0,1,2,3,4,5,6,7,9])
  put(casing[use],1.6115,-8.102,.129,(.943,.611,.729),94,'R11')
  if (j+style)%4==1 and sz>.757:put(blinds[style],ll=123,kind='R14')
  for x,word in [(.0,names[use]),(3.223,names2[use]),(-3.223,'N° '+str(2+j))]:
   put(letters(word,1.745 if x>=0. else .801,ink),x,-4.844,3.676,ll=57,kind='R12')
  if hypot(p.x,p.y)<165:
   for x in [-1.611,4.684]:
    light('Streets / lantern',xy(p,a,x*sx,-5.504*sy,2.556*sz),g.uniform(45,81),.198,(1.,.665,.37),concessions)
   for x in (.0,3.223):
    light('Streets / shop',xy(p,a,x*sx,-3.696*sy,2.341*sz),g.uniform(68,156) if use in [1,3,6,9] else 25,.351,(1.,.679,.414),concessions)
promenade()
