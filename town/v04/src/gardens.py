"""Arcaded rose gardens. The soil, rim and paving share the same height datum."""
beds=positions('V02');pots=positions('V03');cedars=positions('V01')
lane=positions('BG04')
for k in ('V02','V03','V01','BG04'):remove(k)
fern=[sample('fern_02',i) for i in 'acd']
flowerblue=[sample('flower_heliophila',fld) for fld in ['small_LOD2','medium_LOD3']]
lace=[sample('flower_empodium',a+'_LOD0') for a in 'abd']
violet=[sample('periwinkle_plant',a+'_LOD2') for a in ['02','04','06']]
horseshoe=[sample('shrub_sorrel_01',i) for i in 'adbf']
clover=[sample('nettle_plant',a+'_LOD2') for a in ['tall_b','medium_a']]
sunburst=[sample('flower_ursinia',a+'_LOD1') for a in 'acd']
gazania=[sample('flower_gazania',a+'_LOD0') for a in 'bdg']
meadow=[sample('grass_bermuda_01',a) for a in ['medium_c','medium_a','seedling_c','seedling_b','flattened_a']]
def cornice(q,r,a,b,z1,z2,inside,mt,steps=6):
 # Individual radial blocks, with bevels along both exposed edges.
 profile=[(inside,z1),(r-.015,z1),(r,z1+.015),(r,z2-.017),(r-.017,z2),(inside+.014,z2),(inside,z2-.014)]
 for j in range(steps+1):
  ring=[polar(d,a+(b-a)*j/steps,z) for d,z in profile]
  if j:
   for k in range(len(profile)):
    i=(k+1)%len(profile);q.face([prev[k],ring[k],ring[i],prev[i]],mt)
  else:q.face(ring,mt)
  prev=ring
 q.face(ring[::-1],mt)
def flowerbed():
 q=Mesh();g=Random(443)
 q.lathe(0,0,[(.014,2.48),(.043,2.53),(.104,2.53),(.133,2.482),(.166,2.46),(.19,2.42),(.243,2.42),(.261,2.36),(.496,2.36),(.515,2.412),(.557,2.412),(.585,2.46),(.602,2.46)],plinth,120)
 q.lathe(0,0,[(.21,2.423),(.24,2.423),(.26,2.396)],copper,120,caps=False)
 q.lathe(0,0,[(.278,2.367),(.47,2.367),(.476,2.376,copper),(.489,2.376,copper)],raku,144,caps=False)
 for i in range(32):
  a=i*TAU/32;cornice(q,2.55,a+.0011,a+TAU/32-.0011,.585,.733+g.uniform(-.001,.001),2.201,stone if i%3 else chalk,4)
  for j in range(4):
   t=a+j*TAU/128
   q.face([polar(2.373,t-.021,.369),polar(2.372,t,.29),polar(2.373,t+.021,.369),polar(2.372,t,.46)],copper if (i+j)%3 else patina)
  q.orb(*polar(2.374,a,.371),.03,gold,6)
 q.cyl(0,0,.56,2.206,.134,soil,112)
 # Flared trunk and curving buttress roots connect the original canopy to the bed.
 q.lathe(0,0,[(.655,.46),(.804,.354),(.92,.30),(1.45,.249),(1.804,.248),(1.956,.231),(2.54,.17)],bark,27)
 for i in range(12):
  a=i*TAU/12;first=polar(.195,a,g.uniform(.98,1.38))
  for j in range(5):
   b=a+.12*g.random();tip=polar(.293+.12*j,b,.832-.049*j)
   q.beam(first,tip,.107-.018*j,bark,9,.085-.017*j);first=tip
 return q.finish('V02 • Individual limestone copings')
rim=flowerbed()
def bush(seed,study=False):
 q=Mesh();g=Random(seed)
 for j in range(28):
  a=j*2.399+.3;length=g.uniform(.23,.57);hh=g.uniform(.24,.56)
  x,y,z=polar(length,a,hh)
  p=(.0,.0,0);s=0
  for k in range(4):
   t=(k+1)/4;pt=(x*t*t,y*t*t,z*t+.09*sin(t*pi))
   q.beam(p,pt,.006-.001*k,stem,4,caps=False)
   for c in range(2):
    v=a+g.choice([-.5,.16])+(1 if c else -1)*g.uniform(.62,1.37)
    leaf(q,pt,v,g.uniform(.056,.15),g.uniform(-.046,.034),g.uniform(.022,.047),g.choice(foliage[:5]),.027,count=9 if study else 4)
   p=pt
 return q.finish('Flora / Boxwood '+str(seed))
bushes=[bush(i) for i in (33,88)]
def spreader(seed):
 q=Mesh();g=Random(seed)
 for i in range(16):
  base=Vector((g.gauss(.0,.094),0,.0));base.z=0
  kk=g.randint(5,12)
  for j in range(kk):
   pt=base+Vector((g.uniform(-.032,.027),g.uniform(.03,.067) if j<6 else .007,g.uniform(-.067,-.033) if j>=6 else g.uniform(-.017,.023)))
   q.beam(base,pt,.0023,stem,4,caps=False)
   for sign in [-1,1]:
    leaf(q,pt,(pi*.5 if j<6 else .7)+sign*g.uniform(.7,1.4),g.uniform(.058,.107),-.057,.041,g.choice(foliage[1:6]),.037,count=5)
   base=pt
 return q.finish('Flora / Cascades '+str(seed))
tendrils=[spreader(i) for i in [98,13]]
def plant(c,me,pos,ang,scale,r,kind='G03',tilt=.122,dist=36):
 return instance(c,me,kind+' • '+me.name.split('/ ')[-1],pos,ang,scale,(r.uniform(-tilt,tilt),r.uniform(-tilt,tilt)),dist)
def ring_bed(j,ctr,az):
 g=Random(945+j*185);instance(garden,rim,'V02 • Jardin des roses',ctr,az)
 def put(protos,r,a,small,large,kind='G03',dist=38,tilt=.1,depth=.014):
  point=xy(ctr,0,*polar(r,a,.725-depth))
  return plant(garden,g.choice(protos),point,a+g.uniform(-1.8,1.8),g.uniform(small,large),g,kind,tilt,dist)
 for i in range(10):
  a=i*TAU/10+az
  put(bushes,g.uniform(.66,1.25),a,1.11,1.46,'G01',82)
  put(fern,g.uniform(.75,1.42),a+.23,1.18,1.73,'G01',65)
 for i in range(22):put(fern,g.uniform(1.22,1.91),i*2.399+az,.68,1.07,'G01',62)
 for i in range(75):put(meadow,g.uniform(.98,2.18),i*2.3999,1.55,2.66,'G05',23)
 for i in range(28):
  a=i*TAU/28+az
  put(clover,g.uniform(1.37,2.16),a,1.16,1.9,'G02',25)
  for k in range(3):put(horseshoe,g.uniform(1.95,2.177),a+.023*k,1.1,2.74,'G05',18,.14,.004)
 # Bands of colour grouped in drifts, not an alternating sequence of individual flowers.
 palette=[[0,0,1,1,2],[2,2,4,4,1],[3,3,5,2,2],[0,1,3,3,5]][j%4]
 for i in range(11):
  a=i*TAU/11+az
  put(flowerblue if i%3==1 else fern,1.54,a-.24,.76,1.18,'G04',35)
  for k in range(g.randint(3,5)):
   r=g.uniform(1.26,1.76);t=a+g.uniform(-.183,.18)
   put(spires[g.choice([0,0,1,2]):],r,t,.82,1.53,'G07',46,.19)
  pick=g.choice(palette)
  for k in range(6):
   t=a+(k-3)*.078+g.uniform(-.023,.023)
   r=1.988 if k%2 else 1.722
   put([roses[pick],roses[pick],roses[g.choice(palette)]],r+g.uniform(-.075,.08),t,g.uniform(.76,1.04),1.47,'G06',60,.24)
  put(gazania,2.01,a-.18,.35,.495,'G03',38)
  for k in range(4):
   t=a-.18+k*.13
   put(violet,g.uniform(1.94,2.165),t,.86,1.31,'G02',38,.13)
   put(sunburst if i%2 else lace,2.09,t+.057,.64,1.16,'G03',38,.16)
  if i%3!=1:
   p=xy(ctr,0,*polar(2.19,a+.14,.752));plant(garden,g.choice(tendrils),p,a+.14-pi/2,g.uniform(.82,1.25),g,'G08',.017,29)
for j,(p,a) in enumerate(beds):ring_bed(j,p,a)
# Glazed urns along the inner wall. Every stem begins inside the mouth.
def urn():
 q=Mesh()
 q.lathe(0,0,[(.01,.306),(.055,.31),(.103,.269),(.145,.235),(.389,.389),(.604,.407),(.721,.362),(.756,.351,copper),(.916,.317),(.921,.388,copper),(.974,.389),(.989,.366,gold),(.989,.311),(.876,.3)],raku,60,caps=False)
 q.cyl(0,0,.83,.312,.123,soil,40)
 for j in range(20):
  t=j*TAU/20
  q.beam(polar(.233,t,.128),polar(.394,t,.391),.009,copper,7)
 for z,r in [(.12,.272),(.428,.397),(.7,.378),(.778,.35)]:q.cyl(0,0,z,r,.021,copper,48)
 for j in range(32):
  t=j*TAU/32;q.face([polar(.415,t,.507),polar(.416,t+.049,.582),polar(.401,t,.643),polar(.416,t-.049,.582)],gold)
 return q.finish('V03 • Glazed stoneware urn')
jar=urn()
for j,(p,a) in enumerate(pots):
 instance(garden,jar,'V03 • Raku vase',p,a)
 g=Random(304+j)
 for i in range(8):
  theta=i*2.39996
  point=xy(p,0,*polar(.184,theta,.951))
  plant(garden,g.choice(fern),point,theta,.66,g,'G01',.1,49)
  if i%2==0:plant(garden,g.choice(spires),point,theta,g.uniform(.72,1.10),g,'G07',.22,39)
  plant(garden,g.choice(violet),point,theta,1.16,g,'G02')
  if i%3==0:plant(garden,g.choice(tendrils),xy(p,0,*polar(.17,theta,1.031)),theta-pi/2,.763,g,'G08',.04,26)
 for i in range(19):
  theta=i*2.39996
  point=xy(p,0,*polar(g.uniform(.0,.22),theta,.913))
  m=roses[(j+g.choice([0,0,1,2]))%6]
  plant(garden,m,point,theta,g.uniform(.84,1.38),g,'G06',.29,49)
# Narrow cypresses. Layered whorls on distinct descending branch orders replace solid ellipsoids.
def cypress(seed):
 q=Mesh();g=Random(seed)
 q.lathe(0,0,[(0,.194),(.85,.154),(2.45,.123),(7.07,.081),(9.05,.02)],bark,14)
 for j in range(190):
  a=j*2.39996;v=j/190;h=.60+8.31*v
  radius=(1.-v**2.67)*(.57+.19*sin(pi*v))+g.uniform(.0,.163)*(1.-v)**.5
  start=Vector((.0,.0,h));end=Vector(polar(radius,a,h+.66*(1-.5*v)))
  q.beam(start,end,.024,bark,4,.004,caps=False)
  for i in range(8):
   t=g.uniform(.31,1.0);srcpt=start.lerp(end,t);b0=a+g.uniform(-1.49,1.49)
   L=g.uniform(.16,.38)*(.99-.66*v**3);vz=g.uniform(.19,.77)*(1.-.54*v*v)
   mid=srcpt+Vector(polar(L*.64,b0,vz*.34));tip=srcpt+Vector(polar(L,b0,vz))
   shade=g.choice(foliage[:3]+foliage[6:7])
   for k in range(4):
    off=b0+k*1.57;d=Vector(polar(.085*(1.-.74*v*v),off,g.uniform(-.041,.071)))
    side=mid+d
    q.face([srcpt,side,tip,mid-d],shade,[(.5,0),(1,.35),(.5,1),(0,.35)],False)
    if k%2==1:q.face([mid,side+d,mid+2.5*d+zaxis*.27,mid+d+zaxis*.19],shade,[(.5,0),(1,.32),(.5,1),(0,.63)])
 return q.finish('Flora / Cypress '+str(seed),False)
trees=[cypress(i) for i in (7,2,16)]
for i,(p,a) in enumerate(cedars):
 instance(garden,trees[i%3],'V01 • Cypresses',p,a+.32*i,.86+.13*(i%3))
for j in [0,1,3]:
 for sgn in [-1,1]:
  for k in range(5):
   p=xy((0,0,0),j*pi/2,sgn*(13.72 if not j else 8.86),78+10*k,.0)
   instance(background,trees[k%3],'BG04 • Processional trees',p,k*.86,.88+.09*(k%4))
# Bring colour and filtered light into the canopies.
for me in set(o.data for o in objects('V06')):
 for i,m in enumerate(me.materials):
  if 'bark' in m.name:me.materials[i]=bark
  elif m.name.startswith('Canopy'):
   col={'628345':2,'82963f':3,'4b6837':1,'99aa4b':7,'b5b445':4,'2d4228':0,'bc8f3e':5}
   me.materials[i]=foliage[col[m.name.split()[-1]]]
 if not me.uv_layers:me.uv_layers.new(name='Leaf ribs')
 layer=me.uv_layers.active
 for p in me.polygons:
  asleaf=me.materials[p.material_index]!=bark
  for j,li in enumerate(p.loop_indices):
   co=me.vertices[me.loops[li].vertex_index].co
   layer.data[li].uv=[(.5,0),(0,.54),(.5,1),(1,.54)][j%4] if asleaf else (co.x*.58+co.y*.74,co.z*.78)
print('botanical forms',len(source_geometry),flush=True)
# A ring of glazed, pierced brass lights under the dense canopy. The same
# emitters are used as point lights in the rendering engine and the 3D scene.
def light(name,xyz,power,size,col,group=garden):
 d=b.data.lights.new(name,'POINT');d.color=col;d.shadow_soft_size=size;d.energy=power
 o=b.data.objects.new(name,d);group.objects.link(o);o.location=xyz;return o
def tealight():
 q=Mesh()
 q.lathe(0,0,[(.0,.041),(.1,.039),(.125,.018),(.638,.016),(.675,.033),(.704,.033),(.744,.097),(.77,.091),(.79,.083)],iron,10)
 q.lathe(0,0,[(.785,.078),(.808,.088),(.958,.109),(.982,.095)],lamp,8)
 for j in range(8):
  a=j*TAU/8;q.beam(polar(.091,a,.792),polar(.112,a,.974),.0055,iron,5)
 for z,r,mat in [(.73,.077,copper),(.79,.098,copper),(.96,.116,copper),(.99,.134,iron),(.689,.047,gold)]:
  q.cyl(0,0,z,r,.009,mat,16)
 q.lathe(0,0,[(.973,.125),(1.02,.138),(1.057,.071),(1.105,.026),(1.112,.019)],iron,8)
 q.orb(0,0,1.124,.024,gold,8)
 return q.finish('Garden / dusk lantern')
smalllamp=tealight()
for j,(ctr,a) in enumerate(beds):
 for k in range(4):
  phi=a+.34+pi*.5*k
  p=xy(ctr,0,*polar(1.69,phi,.694))
  instance(garden,smalllamp,'B12 • Rose lights',p,phi,1.)
  light('Garden • rose light',xy(ctr,0,*polar(1.82,phi,1.558)),17,.24,(1,.557,.239))
 light('Garden • diffuse bounce',xy(ctr,0,.07,-.037,3.37),58,2.35,(.813,.899,1.))
for j,(p,a) in enumerate(pots):
 light('Garden • urn light',xy(p,a,.09,-.78,2.14),9,.47,(1,.674,.394))
