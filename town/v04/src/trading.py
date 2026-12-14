"""A working cloth exchange. Drafting boards, lamps and paired drains along
the entrance. Later additions on the worn dressed-stone wall."""
parchment=[make('Ledger / '+str(i),col,.774,asset='rough_linen',strength=.23,uv=.612,normal=.235,noise=.45,family='book') for i,col in enumerate(['eedfaf','bfb794','cdbf99','b79568','b4c1bd'])]
dyes=[make('Ink / '+str(i),col,.524,noise=.34,family='paint') for i,col in enumerate(['5b3730','344f4a','766142'])]
def noticeboard():
 q=Mesh();g=Random(998)
 q.box(0,0,.004,1.39,.104,1.13,weathered)
 q.box(0,-.062,0,1.272,.039,.962,oak)
 for sg in [-1,1]:
  q.box(.0,-.076,sg*.515,1.436,.052,.078,noir)
  q.box(sg*.657,-.077,0,.074,.067,1.122,copper)
  for s0 in [-1,1]:q.orb(sg*.656,-.104,s0*.511,.023,gold,7)
 # Hand-set contract slips. Type at this scale has several weights.
 for j in range(3):
  for i in range(2):
   x=(j-1)*.401;z=i*.435-.215;theta=g.uniform(-.064,.059)
   def page(u,v,h):return (x+u*cos(theta)-v*sin(theta),-.111-h,z+u*sin(theta)+v*cos(theta))
   def stripe(l,r,t,w,mt,s):q.face([page(l,t-w,s),page(r,t-w,s),page(r,t,s),page(l,t,s)],mt)
   stripe(-.178,.178,.193,.39,g.choice(parchment),0)
   m=g.choice(dyes)
   stripe(-.103,.103,.136,.014,m,.0018);stripe(-.116,.116,.109,.005,m,.0018)
   for k in range(9):
    stripe(-.133,g.uniform(.052,.139),.088-k*.023,.0049,m,.0021)
   for t in [.147,-.147]:q.orb(*page(t,.163,.0),.009,copper,6)
   q.beam(page(.087,-.147,.001),page(.087,-.147,.008),.019,dyes[0],10)
 q.box(.0,-.167,.604,1.622,.44,.081,brass)
 q.box(.0,-.132,-.582,1.591,.221,.061,grit)
 return q.finish('Halls / bills and notices',True,.0021)
def pilaster_light():
 q=Mesh();q.box(0,0,0,.247,.064,.641,bronzel)
 for k in (-1,1):
  q.beam((0,-.034,.253*k),(0,-.156,.253*k),.037,copper,9)
  q.beam((0,-.135,.269*k),(0,-.361,.26),.041,bronzel,9,end=.062)
  q.orb(0,-.067,.268*k,.058,noir,9)
 y=-.426
 q.lathe(0,y,[(.184,.054),(.285,.094),(.361,.164),(.389,.167),(.426,.197,copper),(.892,.254,lamp),(.967,.258,noir),(1.017,.294,bronzel),(1.19,.093),(1.249,.074)],noir,8)
 for i in range(8):
  a=TAU*i/8
  q.beam((.201*cos(a),y+.201*sin(a),.391),(.26*cos(a),y+.26*sin(a),1.029),.017,iron,7)
  q.beam((.206*cos(a),y+.206*sin(a),.51),(.226*cos(a+.782),y+.226*sin(a+.782),.876),.008,bronzel,5)
 for z,r in [(1.006,.302),(.94,.264),(.44,.228)]:q.cyl(0,y,z,r,.028,copper,16)
 q.orb(0,y,1.268,.071,copper,8)
 return q.finish('Halls / wall lantern',True,.004)
def vestibule_dressing():
 P=(0,-72.46,0)
 def here(x,y,z):return xy(P,pi,x,y,z)
 bill=noticeboard();l=pilaster_light();q=Mesh()
 for sg in (-1,1):
  instance(hall,bill,'BG11 • Rates',here(sg*6.844,-1.131,1.79),pi,limit=47)
  for j in [1,2]:
   x=sg*(4.881 if j==1 else 8.41);y=-1.647 if j==1 else -1.38
   instance(hall,l,'BG12 • Entry lights',here(x,y,2.31),pi)
   light('Entrance • wall lamp',here(x,y-.667,2.966),41,.417,(1.,.681,.377),hall)
  # Vintage drain covers near the foot of each pilaster.
  x=sg*8.426
  q.box(x,-1.603,.023,.785,.528,.015,iron)
  for t in range(-9,10):q.box(x+t*.039,-1.602,.035,.021,.519,.012,bronzel)
  for t in (-1,1):q.box(x,-1.602+t*.21,.039,.817,.043,.021,noir)
  for j in range(4):
   x=sg*(6.92+j*1.539);y=-3.431-.132*sin(4*x)
   q.lathe(x,y,[(.01,.199),(.15,.211),(.21,.19),(.239,.161),(.253,.182),(.825,.143),(.863,.188),(.912,.188),(.945,.157),(.977,.154,noir)],grit,12)
   q.cyl(x,y,.773,.164,.069,bronzel,12);q.orb(x,y,1.006,.125,noir,11,.791)
   if j>0:
    q.tube([(x-sg*1.54*t/20,y+(.132*sin(4*x)-.132*sin(4*(x-sg*1.539)))*t/20,.831-.284*sin(pi*t/20)) for t in range(21)],.026,noir,6)
 # Oversize gilt letters are fixed to a limestone band above the landing.
 q.box(0,-.841,4.898,7.894,.178,.382,grit)
 q.box(0,-.943,4.91,7.734,.042,.314,bronzel)
 instance(hall,letters('HALLE AUX DRAPS',4.11,ink),'BG13 • Hall name',here(0,-.978,4.905),pi,limit=75)
 for x in [-3.301,-2.801,2.801,3.301]:
  radius_rod(q,(x,4.906),.091,.019,-.98,brass,20)
  q.orb(x,-.984,4.906,.045,needle,9)
 for x in [-2.772,0,2.772]:
  # Lantern in a shallow recess below the gallery.
  q.cyl(x,-.975,4.551,.197,.097,copper,14);q.cyl(x,-.975,4.512,.161,.041,lamp,14)
  q.cyl(x,-.975,4.602,.057,.625,bronzel,10)
  light('Entrance • transom',here(x,-.969,4.318),38,.392,(1.,.703,.425),hall)
 instance(hall,q.finish('Halls / railings & sundries',True,.0029),'BG14 • Railings',P,pi)
vestibule_dressing()
