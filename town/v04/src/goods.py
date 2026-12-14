"""A merchant is using the counter. Trade measures, a cut of faded linen,
a balance, bunches and dry goods are tangible objects, not decals.
"""
gildas=collection('25  /  Les étals  •  商人の道具')
calico=[make('Twill / '+str(i),col,.867,asset='rough_linen',strength=.724,uv=.46,noise=.326,normal=.971,family='linen') for i,col in enumerate(['e6d3b2','ac6354','697d83','947641','405c51','f7e2c6'])]
owood=make('Weights / mahogany','8c5937',.493,asset='wood_table_worn',uv=.73,strength=.836,noise=.36,normal=.96,coat=.092,family='timber')
milled=make('Weights / polished edges','deb872',.223,.823,asset='rusty_metal_03',uv=.831,strength=.42,noise=.414,normal=.213,coat=.14,family='metal')
glaze=[make('Spice jars / '+s,s,.211,.091,asset='marble_rock_01',strength=.367,uv=.731,normal=.113,noise=.137,coat=.731,family='enamel') for s in ['516963','3c5967','af8149','ddc7a9','8f6251','b5bcaa','64664e']]
onion=[make('Cellar / '+s,s,.419,noise=.423,family='fruit') for s in ['f1ddb2','d3a68c','9e6c51','d8c6a5','ddc48d','93472e']]
figs=[make('Vineyard / '+s,s,.398,noise=.471,coat=.111,family='fruit') for s in ['473947','52303f','6e4751','51414b','89804d','95a54e','c6bb72','9b9a5a']]
for m in figs+onion:
 p=bsdf(m);p.inputs['Subsurface Weight'].default_value=.131;p.inputs['Subsurface Scale'].default_value=.0012
def steelyard():
 q=Mesh()
 q.box(0,0,.027,.664,.239,.054,owood)
 q.box(0,0,.058,.697,.26,.018,brass)
 for x in (-.27,.27):
  for y in (-.095,.095):q.orb(x,y,.024,.027,noir,8,k=.87)
 for j in range(2):
  y=.041*j
  q.lathe(0,y,[(.064,.069),(.097,.073),(.128,.053),(.16,.041),(.527,.026),(.532,.062),(.579,.055),(.619,.025),(.696,.018)],noir,14)
  if j==0:
   for z,r in [(.115,.079),(.177,.041),(.494,.039),(.547,.066)]:q.cyl(0,0,z,r,.012,milled,18)
 q.orb(0,0,.71,.032,milled,10)
 q.beam((0,-.111,.551),(0,.115,.551),.024,brass,14)
 q.orb(0,-.114,.551,.036,milled,11)
 for side in [-1,1]:
  x=.288*side;z=.511-.011*side
  q.tube([(0,-.024,.55),(.203*side,-.024,z-.03),(x,-.024,z+.023)],.014,milled,7)
  radius_rod(q,(x,z),.021,.006,-.023,brass,20)
  y=-.021
  q.lathe(x,y,[(z-.361,.016),(z-.352,.058),(z-.331,.1),(z-.294,.144),(z-.282,.146),(z-.282,.14),(z-.327,.098),(z-.349,.051),(z-.356,.021)],brass,34,caps=False)
  q.lathe(x,y,[(z-.301,.133),(z-.293,.148),(z-.283,.151),(z-.279,.146),(z-.279,.141),(z-.282,.14)],milled,40,caps=False)
  for j in range(3):
   a=TAU*j/3+.125
   q.beam((x,y,z-.019),xy((x,y,z-.289),0,.144*cos(a),.144*sin(a),0.),.0035,copper,5)
   for i in [1,2,3]:
    q.orb(x+i*.0354*cos(a),y+i*.0354*sin(a),z-i*.07,.005,brass,5)
  if side==1:
   q.lathe(x,y,[(z-.347,.048),(z-.325,.052),(z-.288,.038),(z-.271,.027),(z-.259,.035),(z-.242,.021)],noir,13)
   q.orb(x,y,z-.235,.019,milled,8)
 for i in range(4):
  x=-.187+.053*i;r=.0238-i*.0023
  q.lathe(x,-.051,[(.065,r),(.107-i*.006,r),(.112-i*.006,r*.629),(.122-i*.006,r*.636)],milled,10)
 return q.finish('Exchange / balance and weights',True,.0016)
def bunch(index):
 # Twig, stems and individual grapes, a few with a hazy wax bloom.
 q=Mesh();g=Random(7941+index)
 for k in range(6):
  z=-.029*k;x=.011*sin(k*1.47);y=.013*cos(k*1.03)
  p=(x,y,z);q.beam(p,(.011*sin((k+1)*1.47),.013*cos((k+1)*1.03),z-.03),.0035,stem,5)
  if not k:
   # Fruit hangs below the rachis. The petiole emerges over the shoulders
   # before the leaf folds down, giving it clearance from the berries.
   twig=Vector((-.011,.023,.027))
   tip=Vector((-.032,.047,.047))
   q.tube([p,twig,tip],.0032,stem,7)
   leaf(q,tip,2.822+index*.115,.083,.009,.032,foliage[2],.01,.008,14)
  for l in range(8-k):
   a=2.44*k+l*TAU/(8-k);r=(8-k)*.00545;pt=(x+r*cos(a),y+r*sin(a),z+g.uniform(-.009,.002)-.021)
   q.beam(p,pt,.0017,stem,4,caps=False)
   q.orb(*pt,g.uniform(.013,.019),g.choice(figs[index*4:index*4+4]),12,1.19)
 return q.finish('Exchange / Muscat '+str(index),True)
def condiment(j):
 q=Mesh();g=Random(1773+j);h=g.uniform(.181,.242);r=g.uniform(.066,.101);m=glaze[j]
 q.lathe(0,0,[(0,r*.73),(.011,r*.814),(.025,r*.87),(.043,r*.774),(.093,r),(h-.072,r*1.013),(h-.023,r*.79),(h-.018,r*.635),(h,r*.641)],m,24)
 for z in [h-.073,h-.062]:q.cyl(0,0,z,r*1.019,.004,brass,24)
 q.cyl(0,0,h+.001,r*.621,.021,wood,23)
 q.cyl(0,0,h+.012,r*.686,.009,copper,21)
 q.orb(0,0,h+.029,r*.187,noir,8)
 return q.finish('Exchange / spices '+str(j),True)
def garlic(j):
 q=Mesh();g=Random(48951+j)
 k=9 if j!=2 else 12
 q.beam((0,0,0),(.01,.01,-.052*k-.041),.009,rope,6)
 for i in range(k):
  a=2.4*i;z=-.1-.049*i;r=g.uniform(.04,.054);x=r*cos(a);y=r*sin(a)
  q.beam((0,0,z+.076),(x,y,z+.009),.008,rope,6,end=.016)
  q.lathe(x,y,[(z-.038,r*.207),(z-.023,r*.854),(z-.01,r),(z+.011,r*.93),(z+.032,r*.519),(z+.049,r*.22)],g.choice(onion[:4]) if j!=1 else g.choice(onion[4:]),13)
  if j!=1:
   for k1 in range(6):
    a0=a+k1*TAU/6;q.orb(x+.021*cos(a0),y+.021*sin(a0),z-.002,r*.665,g.choice(onion[:2]+onion[3:4]),7,1.285)
  for k1 in range(5):
   q.beam((x,y,z-.029),(x+g.uniform(-.016,.019),y+g.uniform(-.011,.015),z-g.uniform(.049,.073)),.0018,rope,4,caps=False)
  if i%2:leaf(q,(x,y,z+.041),a+.81,.119,-.111,.016,foliage[7],.012,.031,9)
 for x0 in (-.036,.04):
  q.tube([(0,0,0),(x0,0,.062),(0,0,.108)],.004,rope,6)
 return q.finish('Exchange / onion braid '+str(j),True)
def bouquet(j):
 q=Mesh();g=Random(579+j)
 lavender=[make('Thyme / '+col,col,.655,noise=.17,family='petal') for col in ['786081','77647b','a699b6','b5a8ba','8b6a86']] if j==1 else [pollen,ink,calico[3]]
 for i in range(16):
  pt=polar(g.uniform(.031,.167),i*2.399,g.uniform(-.473,-.217))
  p0=(g.uniform(-.028,.031),g.uniform(-.032,.017),0.)
  q.beam(p0,pt,.003,stem,4,.0014,caps=False)
  for k in range(6):
   p=Vector(p0).lerp(Vector(pt),.318+k*.093)
   a=2.431*i+i*.128+k*2.957
   leaf(q,p,a,g.uniform(.035,.108),g.uniform(-.074,-.033),g.uniform(.01,.027),g.choice(foliage[1:6]),.021,g.uniform(-.02,.02),4)
  if j==1 or i%2==0:
   for k in range(7):
    x,y,z=pt;a=i*1.8+k*2.4
    q.orb(x+.011*cos(a),y+.011*sin(a),z-.009*k,.0097,g.choice(lavender),5,k=1.136)
 for i in range(4):q.cyl(0,0,-.026-i*.011,.042,.009,rope,13)
 q.beam((0,0,-.072),(0,0,.072),.009,rope,6)
 return q.finish('Exchange / cut herbs '+str(j),False)
def hanging_cloth(j):
 g=Random(3221+j);q=Mesh()
 def point(t,v):
  s=t*1.241
  if s<.692:y=-s;z=.003
  elif s<.768:
   a=pi*.5*(s-.692)/.076;y=-.692-.052*sin(a);z=-.049+.052*cos(a)
  else:y=-.744-.068*exp(-((s-1.195)/.114)**2);z=.719-s
  w=sin(6*pi*v+2.19*t)+.681*sin(9.3*pi*v-1.677*t)+.341*sin(v*14.27*pi)
  return ((v-.5)*.763+.083*sin(t*1.68),y-.031*w*max(0.,t-.249)-.038*t-.021*cos(t*pi),z+.0029*w+.0077+.009*sin(v*18.)*t*t)
 for u in range(30):
  for v in range(34):
   mt=calico[j] if v in [2,4,12,13,14,23,30,32] or u in [26,28] else calico[0]
   q.face([point(u/30,v/34),point((u+1)/30,v/34),point((u+1)/30,(v+1)/34),point(u/30,(v+1)/34)],mt,None,True)
   if u==29:
    p=point(1,v/34)
    q.beam(p,(p[0]+g.uniform(-.022,.022),p[1]+g.uniform(-.011,.008),p[2]-g.uniform(.029,.062)),.003,mt,5)
 return q.finish('Exchange / coarse cloth '+str(j))
def side_table():
 q=Mesh()
 for x in (-.391,.391):
  for y in (-.26,.26):q.box(x,y,.371,.073,.071,.743,wood)
  q.box(x,0,.237,.061,.583,.074,weathered)
 for k in range(4):q.box(0,-.244+k*.163,.772,.964,.159,.082,weathered)
 q.box(0,-.284,.651,.851,.064,.092,oak)
 q.box(0,0,.239,.779,.094,.057,wood)
 for y in [-.287,.289]:q.box(0,y,.491,.826,.041,.135,wood)
 return q.finish('Exchange / worktop',True,.0049)
def flacons(i):
 q=Mesh();mt=glaze[i]
 q.lathe(0,0,[(0,.058),(.013,.065),(.191,.065),(.224,.064),(.25,.033),(.299,.028),(.303,.035),(.32,.035),(.324,.026)],mt,18)
 q.cyl(0,0,.323,.021,.031,weathered,12)
 q.cyl(0,0,.081,.067,.072,parchment[0],20)
 for z in [.075,.153]:q.cyl(0,0,z,.068,.005,dyes[1],20)
 q.beam((0,-.066,.115),(0,-.071,.115),.022,penny,10)
 return q.finish('Exchange / bottle '+str(i),False)
def tray():
 q=Mesh()
 for k in range(5):q.box(0,.144-k*.071,.013,.476,.069,.023,wood)
 for sg in [-1,1]:
  q.box(.229*sg,0,.074,.022,.377,.103,weathered)
  q.box(0,.175*sg,.062,.463,.018,.084,oak)
  for u in [-1,1]:
   q.box(.208*sg,.149*u,.063,.033,.033,.113,wood)
 return q.finish('Exchange / surplus tray',True,.0024)
def countertop():
 q=Mesh()
 for k in range(6):q.box(0,.146*k-.299,.052,3.408,.143,.104,hutch)
 return q.finish('Exchange / raiser',True,.003)
def stocking():
 g=Random(8563)
 scale=steelyard();bundles=[bouquet(i) for i in range(2)];dry=[garlic(i) for i in range(3)]
 drape=[hanging_cloth(i) for i in [1,2,4]]
 grapes=[bunch(i) for i in (0,1)]
 preserve=[condiment(i) for i in range(7)]
 vials=[flacons(i) for i in (1,2,4,5,6)]
 desk=side_table();crate=tray();plank=countertop()
 for j,(ctr,a) in enumerate(stalls):
  kind=j//4
  def stage(me,x,y,z,d=0.,s=1.,lim=32,tilt=(.0,.0),code='S09'):
   return instance(gildas,me,code+' • '+me.name.split('/ ')[-1],xy(ctr,a,x,y,z),a+d,s,tilt,lim)
  if not kind:
   stage(scale,1.321,-.921,1.053,-.016,.943,39)
   stage(drape[j%3],1.195,-.682,1.048,.021,1.0,36)
   for k in range(2):
    stage(grapes[(k+j)%2],.038+k*.64,-1.009,1.492,g.uniform(-1.174,-.643),g.uniform(.861,.972),21,(1.417+g.uniform(.0,.38),g.uniform(-.21,.21)),code='S12')
   for k in range(8):
    stage(g.choice(preserve),-1.349+k*.374,.714,1.278,g.uniform(-.521,.773),g.uniform(.847,.989),25)
   for k in range(2):
    stage(g.choice(vials),1.239+.163*k,-.499,1.052,g.uniform(-.421,.39),.746,18)
  elif kind==1:
   stage(drape[2],-.644,-.673,1.048,-.013,1.,29)
  else:
   stage(drape[j%3],.278,-.671,1.044,.017,1.,35)
  stage(plank,0,.016,.022,0.,1.,32)
  # Goods hung under a second cross member. The knot sits above each bundle.
  q=Mesh();q.beam((-1.79,-.394,2.814),(1.79,-.394,2.814),.029,oak,10)
  for side in [-1,1]:
   q.beam((side*1.696,-.404,2.818),(side*1.789,.0,2.754),.032,weathered,7)
   for k in range(3 if kind==0 else 2):
    x=side*(.873+k*.275);y=-.394;z=g.uniform(2.448,2.703)
    q.beam((x,y,2.826),(x,y,z),.0062,rope,6)
    q.cyl(x,y,2.794,.038,.048,brass,8)
    if not kind and (side==-1 and k<2 or side==1 and k==2):me=dry[(k+j)%3]
    else:me=bundles[(j+k)%2]
    stage(me,x,y,z,g.uniform(-pi,pi),g.uniform(.862,1.063),36,(g.uniform(-.214,.169),g.uniform(-.134,.131)),code='S11')
  stage(q.finish('Exchange / twine '+str(j),False),0,0,0,lim=28)
  # Produce for the next tray. The worktop is inset past the brass tacks.
  if kind!=1:
   stage(desk,-2.334,-.871,.023,.002,1.,43)
   stage(drape[0 if j%2 else 1],-2.343,-.595,.84,.0,1.,29)
   if kind==0:
    stage(crate,-2.505,-.882,.853,.033,1.,31)
    for t in range(3):
     for u in range(4):
      stage(lemons if j%2 else apples,-2.507+(u-1.5)*.099,-.887+(t-1)*.087,.887,g.random()*TAU,.982,23,(g.uniform(-.38,.34),g.uniform(-.28,.29)))
    for k in range(3):
     stage(pomegranates,-2.58+.109*k,-.887,.954,g.uniform(-.73,1.3),.822,22,(-.109,.146))
    stage(g.choice(vials),-2.112,-.735,.852,s=1.3)
    stage(g.choice(preserve),-2.083,-1.021,.854,s=1.083)
   else:
    stage(jugs[2],-2.581,-.74,.853,.204,s=1.256)
    stage(jugs[0],-2.202,-.887,.852,s=1.)
    for k in range(7):stage(g.choice(spires),-2.235+.017*k,-.877,.852+.36,g.random()*TAU,g.uniform(.79,1.125),23,(g.uniform(-.28,.29),g.uniform(-.16,.19)))
  # Trade stock on the top shelf. Bottles and knotted twine.
  for colid in range(8):
   if g.random()<.193:continue
   x=(colid-3.5)*.387
   h=g.choice([1.277,1.901,2.502])
   if kind==0 and h<1.9:h=1.901
   stage(g.choice(vials+preserve),x,.81,h,g.uniform(-.819,.774),g.uniform(.711,.937),24)
  # Raised, dry standing board just behind the working edge.
  for ob in objects('C01'):
   if ob.get('role')=='counter' and hypot(ob.location.x-ctr[0],ob.location.y-ctr[1])<1.72:
    ob.location.z=.126
    ob['bind']=[*ob.location,ob.rotation_euler.z]
stocking()
def settle_fruit():
 # A bunch rests against the actual measured surface of the top layer.
 b.context.view_layer.update()
 from mathutils.bvhtree import BVHTree
 down=Vector((0.,0.,-1.))
 sample={}
 for ob in objects('S12'):
  pt=ob.location
  fruit=[f for f in objects('S05') if (f.location-pt).length<.55 and 'Library' in f.data.name]
  F=[]
  for f in fruit:
   if f.data not in sample:
    sample[f.data]=BVHTree.FromPolygons([v.co.copy() for v in f.data.vertices],[p.vertices[:] for p in f.data.polygons],all_triangles=False)
   inv=f.matrix_world.inverted()
   F.append((sample[f.data],inv,f.matrix_world.copy(),inv.to_3x3()@down))
  fall=.452
  pts=[ob.matrix_world@v.co for v in ob.data.vertices]
  for p in pts[::6]:
   if p.z>1.513:continue
   for m,inv,M,d in F:
    h,_,_,_=m.ray_cast(inv@(p-down*.231),d,1.4)
    if h is not None:fall=min(fall,p.z-(M@h).z)
  if fall<.424:ob.location.z-=fall+.0012
  else:ob.location.z=1.392
settle_fruit()
