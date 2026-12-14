"""Fine stonework, replaced mouldings and brackets under each bay."""
def delete_faces(k,pred):
 for me in set(o.data for o in objects(k)):
  bm=bmesh.new();bm.from_mesh(me);bad=[]
  for f in bm.faces:
   mid=me.materials[f.material_index].name
   if pred(f.calc_center_median(),mid):bad.append(f)
  bmesh.ops.delete(bm,geom=bad,context='FACES')
  bm.to_mesh(me);bm.free();me.update()
def archband(q,x,y,z,r1,r2,m,n=32,a=0,t=pi):
 for j in range(n):
  a0=a+t*j/n;a1=a+t*(j+1)/n;q.face([(x+r*cos(k),y,z+r*sin(k)) for k,r in [(a0,r1),(a0,r2),(a1,r2),(a1,r1)]],m)
def bezel(q,x,y,z,r,thick,mt,n=20):
 q.tube([(x+r*cos(t*TAU/n),y,z+r*sin(t*TAU/n)) for t in range(n+1)],thick,mt,7)
def pier(d):
 q=Mesh();g=Random(4421+d)
 for z,w,depth,mi in [(.013,1.71,.155,stepslat),(.164,1.68,.112,darkStone),(.28,1.58,.059,copper)]:
  q.box(0,0,z+depth/2,w,w,depth,mi)
 q.lathe(0,0,[(.31,.794),(.334,.815),(.377,.806),(.409,.776),(.43,.737),(.462,.718),(.873,.718),(.887,.752),(.919,.769),(.95,.766),(.995,.74),(1.027,.743),(1.054,.761),(1.107,.76),(1.151,.731),(1.183,.667),(1.21,.63),(1.321,.607),(1.357,.585),(1.378,.585)],sand if d==1 else stone,48)
 for z,r,h,m in [(.336,.842,.024,iron),(.367,.835,.018,copper),(.415,.766,.017,gold),(.46,.731,.019,iron),(.491,.729,.011,copper),(.85,.723,.025,iron),(.889,.763,.014,copper),(.968,.768,.023,patina),(1.,.764,.019,copper),(1.152,.745,.029,iron),(1.181,.689,.023,copper),(1.284,.638,.035,gold),(1.34,.621,.02,patina)]:
  q.lathe(0,0,[(z,r-.012),(z+h*.24,r),(z+h*.74,r),(z+h,r-.012)],m,48,caps=False)
 for t in range(16):
  a=t*TAU/16
  q.box(*polar(.719,a,.674),.188,.043,.19,iron,a-pi/2)
  q.box(*polar(.741,a,.674),.171,.02,.173,copper,a-pi/2)
  q.beam(polar(.75,a,.674),polar(.771,a,.674),.06,patina,10,.05)
  q.orb(*polar(.772,a,.674),.027,gold,6)
  for sign in (-1,1):
   for zz in (.605,.743):q.orb(*polar(.751,a+sign*.09,zz),.009,iron,5)
 # Drums of quarried limestone. Fluting is carved into the shaft.
 z=1.35
 for j in range(6):
  h=(5.803-1.35)/6;mt=g.choice([sand,salt,salt,salt,rock]);prev=[]
  for rindex,(zz,be) in enumerate([(z,.015),(z+.012,0),(z+h-.014,0),(z+h-.003,.012)]):
   ring=[];r=.589-.21*(zz-1.35)/4.45-be
   for k in range(16):
    for u in [-.5,-.372,-.21,0,.21,.372]:
     a=TAU*(k+u)/16;r0=r-.0225*max(0,1.-(u/.375)**2)
     ring.append(polar(r0,a,zz))
   if prev:
    for k in range(len(ring)):
     m=(k+1)%len(ring);u0=k/len(ring);u1=(k+1)/len(ring)
     x0=u0*2.47;x1=u1*2.47;v0=(prev[k][2]+d*.4)/1.29;v1=(zz+d*.4)/1.29
     q.face([prev[k],prev[m],ring[m],ring[k]],mt,[(x0,v0),(x1,v0),(x1,v1),(x0,v1)],True)
   elif not rindex:q.face(ring[::-1],darkStone)
   prev=ring
  q.face(ring,mortar);z+=h
 q.lathe(0,0,[(5.764,.378),(5.852,.442),(5.874,.48),(5.923,.484),(5.954,.463),(6.087,.472),(6.302,.562),(6.476,.742),(6.517,.752)],stone,48)
 for z,r in [(5.762,.408),(5.803,.432),(5.879,.487),(5.94,.49),(6.03,.489),(6.383,.712),(6.501,.798)]:q.cyl(0,0,z,r,.026,copper,48)
 q.box(0,0,6.527,1.851,1.851,.126,plinth)
 q.box(0,0,6.661,1.971,2.091,.212,chalk)
 q.box(0,0,6.82,1.853,1.965,.082,iron)
 q.box(0,0,6.906,1.759,1.881,.106,copper)
 q.box(0,0,9.85,.71,1.95,5.67,stone)
 for z in [7.13,11.39,12.26,12.6]:q.box(0,0,z,.94,2.1,.2,stone)
 q.lathe(0,0,[(12.62,.34),(12.95,.34),(13.08,.22,copper),(13.51,.38,copper),(14.22,.016,gold)],salt,12)
 return q.finish('Piers / drums '+str(d),True)
pillars=positions('A02');bays=positions('A01')
for name in ('A02','A05','A03','F03'):remove(name)
piers=[pier(i) for i in [0,1,2]]
for i,(p,a) in enumerate(pillars):
 instance(facade,piers[(i*7+3)%len(piers)],'A02 • Carved limestone pier',p,a)
def capital():
 g=Mesh()
 for i in range(16):
  a=i*TAU/16
  def acanthus(u,t):
   r=.458+.27*t*t+.026*cos(u*6)+.066*sin(10*t)*sin(u*pi)**2
   k=a+(.01+.178*sin(t*2.16))*u;z=5.958+.446*t+.057*sin(t*3.)-t**6*abs(.043*u)
   return polar(r,k,z)
  rib(g,acanthus,ivory if i%2 else salt,6,8)
  g.tube([acanthus(0,j/7) for j in range(8)],.012,plinth,5)
  g.orb(*polar(.714,a,6.365),.044,brass,8)
 for i in range(4):
  a=TAU*i/4
  for j in range(8):
   x=(j-3.5)*.213
   g.box(*xy((0,0,0),a,x,-.888,6.517),.086,.173,.122,ivory,a)
 return g.finish('Architecture / Acanthus frieze')
cap=capital()
for p,a in pillars:instance(facade,cap,'A05 • Volute',p,a,limit=64)
# Ribbed ribs under the arches, rain spouts and hand-forged outlet rings.
q=Mesh()
for y in (-.571,.564):
 for rid in (2.414,2.36):
  q.tube([(cos(t)*rid,y,8.22+sin(t)*rid) for t in np.linspace(-pi/6,pi*7/6,33)],.052,ivory if rid>2.4 else plinth,8)
for t in range(29):
 a=-pi/6+4*pi*t/84
 q.beam((2.407*cos(a),-.78,8.22+2.407*sin(a)),(2.407*cos(a),.78,8.22+2.407*sin(a)),.022,plinth,6)
for x in [-2.917,2.917]:
 q.beam((x,1.65,8.811),(x,3.1,10.151),.091,oak,8)
 q.beam((x,3.811,10.147),(x,5.22,8.892),.093,oak,8)
for y in [1.461,5.247]:
 for x in [-2.919,2.919]:
  q.beam((x,y,8.743),(x,y,10.432),.101,wood,8)
  q.beam((x,y,8.78),(.59*x,y,10.24),.076,oak,8)
  q.box(x,y,8.891,.245,.25,.101,iron)
beamwork=q.finish('Arcade / Oak knee braces')
for p,a in bays:instance(facade,beamwork,'A08 • Timberwork',p,a,limit=85)
def gutter():
 q=Mesh();q.cyl(0,0,.175,.069,8.44,stained,20)
 q.lathe(0,0,[(.022,.146),(.068,.15),(.116,.097),(.216,.093),(.245,.079),(.365,.084)],iron,16)
 for z in [.352,.866,1.99,3.276,4.674,6.,7.37,8.43]:
  q.cyl(0,0,z,.084,.044,copper,20)
  q.box(0,.07,z,.265,.125,.051,iron)
  for x in [-.114,.114]:q.orb(x,-.015,z+.012,.018,copper,6)
 q.beam((0,0,8.54),(.0,.246,9.23),.071,stained,16)
 return q.finish('Arcade / Downspouts')
pipe=gutter()
for j,(p,a) in enumerate(bays):
 if j%3!=2:instance(facade,pipe,'A09 • Verdigris pipe',xy(p,a,-2.591,5.513,0),a,limit=55)
# The old model's even triangular bunting read as toy flags. Fewer heavy
# brocade standards sit only at street junctions. Individual warp, fold and cord.
def drape(i):
 q=Mesh();mat=canvas[(0,1,2,4)[i]];s=Random(812+i);cols=36;h=4.26+.63*s.random()
 def point(u,v):
  x=1.613*(u-.5)+.172*v*v*sin(3.27*v+i)
  z=12.153-v*(h-.15*abs(u-.5))-.477*v**4*sin(pi*u)
  y=-1.193-.076*cos(19*u+v)-.047*cos(32*u-2*v)-.197*sin(v*4.32+.273*i)*sin(pi*u)-.238*v
  return Vector((x,y,min(z,12.153)))
 def thread(u,v):return point(u,v)+Vector((.0,-.007,.0))
 for j in range(30):
  for k in range(cols):
   u=k/cols;v=j/30;un=(k+1)/cols;vn=(j+1)/30
   q.face([point(u,vn),point(un,vn),point(un,v),point(u,v)],rope if (k in (1,cols-2) or j in (1,28)) else mat,[(u,vn),(un,vn),(un,v),(u,v)],True)
 for u in (.017,.984):q.tube([thread(u,v/30) for v in range(31)],.0072,rope,6)
 q.beam((-1.052,-1.184,12.168),(1.052,-1.184,12.168),.054,iron,14)
 for sg in [-1,1]:
  q.beam((sg*.462,-1.22,12.168),(sg*.462,-.593,12.441),.052,iron,10);q.orb(sg*1.058,-1.184,12.168,.084,copper,9)
 for j in range(16):
  a=j*TAU/16;p1=thread(.5,.466)
  def one(t,r):return thread(.5+cos(t)*r,.466+sin(t)*r*.347)
  pts=[p1,one(a-.183,.086),one(a,.338 if not j%4 else .393),one(a+.183,.086)]
  q.face(pts,flax if j%2 else rope)
 for j in range(84):
  t=j*TAU/84
  def ring(t,r):return thread(.5+r*cos(t),.466+r*.344*sin(t))
  q.beam(ring(t,.305),ring(t+TAU/84,.305),.012,flax,4,caps=False)
 return q.finish('Brocade / four winds '+str(i))
standards=[drape(i) for i in range(4)]
for j,(p,a) in enumerate(pillars):
 index=int(round(a*60/TAU))%60
 if index%15 in [1,2,6,9,13,14]:
  instance(weave,standards[(index//15+index%2)%4],'A03 • Embroidered standard',p,a)
