"""Cast iron benches, seated townspeople and their baskets. Seat height
526 mm, identical to the wardrobe's contact plane plus a millimetre."""
def blacksmith():
 q=Mesh()
 for x in [-1.067,1.067]:
  for side in (-1,1):
   y=.237*side
   q.box(x,y,.042,.198,.139,.061,tyre)
   q.beam((x,side*.241,.046),(x,side*.084,.412),.041,iron,8,.066)
   q.beam((x,side*.216,.102),(x,side*.208,.137),.057,stained,8,.055)
   q.beam((x,side*.286,.437),(x,side*.031,.439),.047,iron,10)
   for dx in [-.071,.071]:q.cyl(x+dx,y,.069,.012,.012,brass,6)
   for j in range(9):
    a=j*.41;t=(j+1)*.41
    q.beam((x,.093*side+.089*cos(a),.353-.131*sin(a)),(x,.093*side+.089*cos(t),.353-.131*sin(t)),.013,tyre,6,caps=False)
  q.beam((x,.245,.423),(x,.327,1.174),.049,iron,12)
  q.beam((x,.235,.441),(x,-.197,.453),.056,iron,8)
  q.beam((x,-.211,.439),(x,-.247,.675),.033,bronzel,8)
  q.box(x,-.011,.716,.112,.564,.053,wood)
  q.box(x,-.017,.747,.094,.565,.014,owood)
  q.beam((x,-.277,.685),(x,.244,.685),.03,iron,10)
  q.orb(x,-.289,.709,.049,brass,9)
  for i in range(21):
   a=i*TAU/20.;r=.125-.083*i/20.
   pt=(x,.007+r*sin(a),.593+r*cos(a))
   if i:q.beam(pr,pt,.011,stained,6,caps=False)
   pr=pt
  q.orb(x,.015,.626,.022,brass,8)
  q.orb(x,.325,1.18,.057,noir,10)
 q.beam((-1.092,.054,.359),(1.092,.054,.359),.024,noir,10)
 for j in range(5):
  y=-.227+.112*j
  q.box(0,y,.491,2.638,.105,.07,staves if j%3==1 else wood)
  for x in (-1.165,1.165):
   q.cyl(x,y,.525,.013,.004,stained,12)
   q.box(x,y,.529,.012,.002,.002,iron,.561*j)
 for j in range(4):
  z=.639+.139*j;y=.205+j*.014
  q.box(0,y,z,2.59,.069,.123,staves if j==2 else wood)
  for x in [-1.067,1.067]:
   for dz in [-.035,.035]:
    q.beam((x,y-.013,z+dz),(x,y-.044,z+dz),.016,tyre,12)
    q.orb(x,y-.044,z+dz,.011,brass,6)
 q.box(0,.261,1.164,2.591,.094,.064,wood)
 for s in [-1,1]:q.box(s*1.26,.262,1.164,.026,.097,.069,brass)
 return q.finish('Cours / oak seat',True,.0049)
def rest():
 seat=blacksmith();g=Random(47214)
 visitors={0:[('fish',.473,.114,'sit')],1:[('weaver',.329,-.083,'sit')],2:[('weaver',-.478,.301,'talk'),('tallhat',.411,-.323,'listen')],5:[('tallhat',.236,-.014,'sit')],7:[('weaver',-.384,.14,'sit')],9:[('fish',.439,-.084,'sit')],11:[('tallhat',-.427,.271,'talk'),('fish',.517,-.241,'listen')],14:[('weaver',.026,.0,'sit')]}
 for j,o in enumerate(objects('F02')):
  o.data=seat;o.name='F02 • Cedar bench'
  p=o.location;a=o.rotation_euler.z
  if j not in visitors:continue
  group=visitors[j]
  for name,x,d,role in group:
   X,Y,Z=xy(p,a,x,-.061,.019)
   ob=instance(people,actor(name),'C01 • '+name,(X,Y,Z),a+d,1.74)
   ob['role']=role;ob['pace']=0.;ob['offset']=g.uniform(.0,TAU);ob['bind']=(X,Y,Z,a+d);ob.color=srgb(g.choice(['c1bbb1','d1ccc7','f3debd','c9b5a7','ded3b7']))
  if len(group)==1 and j!=14:
   x=-.484 if group[0][1]>.0 else .587
   z=.526
   instance(people,baskets[0],'F08 • Basket',xy(p,a,x,-.067,z),a+.11,1.147,limit=44)
   for k in range(7):
    dx=(k%3-1)*.092;dy=(k//3-.751)*.076
    if k==6:dx=.073;dy=-.01;z+=.062
    instance(people,g.choice([apples,pears[1],lemons]),'F08 • Fruit',xy(p,a,x+dx,dy-.067,z+.038),a+g.uniform(-pi,pi),g.uniform(.77,1.014),limit=26)
rest()
