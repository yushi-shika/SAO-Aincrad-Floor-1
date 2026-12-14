"""Shops on the old spice route. The joinery, awnings and other fixtures are procedural.
Fruit, pottery, baskets and other sampled props come from the local CC0 cache.
"""
stalls=positions('F04');remove('F04')
for l in b.data.lights:
 if l.name.startswith('Market light'):l.energy=28;l.color=(1,.589,.266)
g=Random(5101)
flax=make('Textile • sun bleached flax','dbcba6',.79,asset="rough_linen",strength=.55,uv=.92,noise=.53,family="linen",translucent=.155)
rope=make('Textile • flax twine','a28251',.74,noise=.42,family='linen')
canvas=[make('Textile • awning '+str(i),t,.71,asset="rough_linen",strength=.65,uv=.89,noise=.55,family="linen",translucent=.14) for i,t in enumerate(('84302b','294e50','a16b3a','635849','714332','3b5669'))]
lacquer=make('Encre de Chine','1f2d2f',.39,.06,noise=.35,coat=.23,family='paint')
ink=make('Gilded calligraphy','edd3a2',.48,.28,noise=.28,family='paint')
russet=make('Potter • fired clay','a56941',.63,.026,noise=.65,family='pot')
brass=make('Potter • antique brass','af8353',.31,.84,noise=.64,family='metal')
baskets=[sample('wicker_basket_01',style='woven'),sample('wicker_basket_02','base','woven')]
apples=sample('food_apple_01',style='fruit');pomegranates=sample('food_pomegranate_01',style='fruit')
pears=[sample('food_pears_asian_01',v,'fruit') for v in 'abc']
lemons=sample('lemon',style='fruit')
jugs=[sample(a,style='ceramic') for a in ['antique_ceramic_vase_01','ceramic_vase_03','jug_01','brass_pot_01','carved_wooden_plate','planter_pot_clay']]
parts=[sample('wine_barrel_01',a,'compound') for a in ('','Lid','bung','base')]
crates=[sample('wooden_crate_01',a,'compound') for a in ('','latch')]
def close_barrel():
 q=Mesh()
 for z in [.035,.147,.432,.724,.819]:
  radius=.322+.055*sin(z/.86*pi)
  for i in range(22):q.orb(*polar(radius,TAU*i/22,z),.0068,copper,4)
 return q.finish('Cooperage / Pins')
pins=close_barrel()
def awning(which):
 q=Mesh();k=which;mat=canvas[which];g=Random(470+k)
 n=[13,11,13,9,11,9][which]
 # Each gore has its own hem, rolled edge and tied seams.
 def pt(u,t):
  x=(u-.5)*4.22;fall=sin(pi*u);dirun=-.027*sin(2.12*TAU*u+k)
  z=2.593+1.068*t-.168*sin(pi*t)-.118*fall+.043*sin(3.*u)*t
  z+=dirun+.017*cos(u*n*TAU)+.007*sin((u*n+.36*t)*TAU*2)
  return x,-1.65+t*2.1,z
 def hem(u,d):
  x,y,z=pt(u,0);amp=.031*sin(u*n*TAU+.42)+.017*sin(3.7*TAU*u)
  h=.18+.124*sin(pi*((u*n)%1.))**.59
  return (x,y+d*amp-.039*sin(d*pi*.8),z-d*h)
 for i in range(n):
  mt=mat if i%2==0 else flax if k not in [3,5] else canvas[k-2]
  for j in range(8):
   u=(i+j/8)/n;v=(i+(j+1)/8)/n
   for p in range(9):
    l=p/9;r=(p+1)/9
    q.face([pt(u,l),pt(v,l),pt(v,r),pt(u,r)],mt,None,True)
   for l,r,m in [(0,.12,mt),(.12,.175,copper),(.175,.81,mt),(.81,.86,flax),(.86,.92,mt),(.92,.975,rope),(.975,1.,mt)]:
    q.face([hem(u,r),hem(v,r),hem(v,l),hem(u,l)],m,None,True)
   x1,y1,z1=pt(u,1);x2,y2,z2=pt(v,1)
   q.face([(x1,y1,z1),(x2,y2,z2),(x2,1.37,2.71+.021*sin(v*41)),(x1,1.37,2.71+.021*sin(u*41))],mt)
  q.tube([pt(i/n,r/9) for r in range(10)],.0055,rope,5)
  at=hem((i+.49)/n,.985)
  q.beam(at,(at[0],at[1]+.012,at[2]-.056),.0063,rope,6,.014)
  q.orb(*at,.012,copper,6)
 return q.finish('Textile / Canvas '+str(k))
def stand(which):
 q=Mesh();c=which;mt=wood if c==0 else oak
 for x in [-1.795,1.795]:
  for y in [-1.14,1.07]:
   q.box(x,y,1.424,.117,.121,2.811,mt)
   for z in (.14,.92,2.19,2.58):q.box(x,y,z,.152,.149,.066,iron)
   for z in (.139,.925,2.191,2.578):q.orb(x,y-.077,z,.017,copper,6)
   q.beam((x,y,2.008),(x,y-.55 if y>0 else y+.55,2.71),.047,oak,8)
  q.beam((x,-1.657,2.543),(x,.451,3.61),.048,mt,9);q.beam((x,.451,3.61),(x,1.37,2.697),.05,mt)
  q.beam((x,-1.14,2.134),(x,-1.581,2.512),.031,iron)
  for zz in [1.224,1.845,2.42]:q.box(x,.845,zz,.174,.59,.088,mt)
  q.box(x,.76,1.415,.102,.088,2.735,wood)
  q.box(x,.099,.714,.103,2.4,.097,mt)
  for t in range(7):q.box(x,-1.19+t*.37,.394,.06,.346,.625,wood)
 for zz in [1.22,1.846,2.443]:
  q.box(0,.869,zz,3.576,.54,.08,wood)
  q.box(0,.597,zz-.013,3.624,.041,.075,copper)
  q.beam((-1.826,.595,zz+.09),(1.822,.595,zz+.09),.013,brass,8)
  for x in [-1.6,-.73,0,.73,1.60]:q.beam((x,.595,zz+.01),(x,.595,zz+.094),.015,brass)
 for j in range(18):
  x=(j-8.5)*.207;mm=wood if j%4 else oak
  q.box(x,1.164,1.344,.203,.042,2.585,mm)
  q.box(x,-1.221,.528,.202,.062,.855,mm)
 for z in [.112,.225,.874,.957]:
  q.box(0,-1.262,z,3.704,.088,.058,oak)
  q.box(0,-1.307,z,3.59,.008,.009,copper)
  for x in (-1.708,-.54,.54,1.708):q.orb(x,-1.318,z,.015,iron,6)
 for j in range(5):q.box(0,-1.249+j*.204,.987,3.892,.201,.079,mt)
 for x in (-1.662,-.615,.614,1.666):
  q.box(x,-1.297,.532,.078,.05,.843,mt)
  for z in [.175,.71,.825]:q.orb(x,-1.338,z,.012,copper,6)
 for j in range(3):
  x=(j-1)*1.11
  q.box(x,-1.274,.55,.822,.085,.466,wood)
  for z in [.33,.776]:q.box(x,-1.33,z,.824,.039,.022,brass)
  for t in [-1,1]:q.box(x+t*.406,-1.33,.551,.022,.039,.449,brass)
  q.orb(x,-1.364,.556,.037,brass,9)
 q.box(0,0,2.735,3.78,.153,.139,mt)
 q.beam((-2.12,.435,3.58),(2.12,.435,3.58),.049,wood,9)
 for x in [-1.581,1.581]:
  # Short brass lamp chain, guard, reflector cap and glass globe.
  q.beam((x,-1.331,2.639),(x,-1.331,2.128),.01,iron,6)
  for z in [2.25,2.30,2.35,2.40,2.45,2.50]:
   q.orb(x,-1.331,z,.019,brass,6,1.4)
  q.lathe(x,-1.331,[(1.754,.016),(1.801,.095),(1.85,.123),(1.87,.102),(2.094,.13,lamp),(2.134,.166),(2.151,.172),(2.22,.044),(2.244,.042)],iron,8)
  for i in range(8):
   a=TAU*i/8;q.beam(xy((x,-1.331,0),0,*polar(.111,a,1.861)),xy((x,-1.331,0),0,*polar(.136,a,2.114)),.0072,brass,6)
  q.cyl(x,-1.331,1.853,.128,.017,brass,16)
  q.cyl(x,-1.331,2.098,.147,.012,brass,16)
 return q.finish('Market / cabinet '+str(which),True,.0036)
frames=[stand(i) for i in range(3)]
tents=[awning(i) for i in range(6)]
# Gilt names cast in relief. Only mesh outlines go into the final scene.
fontpath=Path('/System/Library/Fonts/Supplemental/Baskerville.ttc')
typeface=b.data.fonts.load(str(fontpath)) if fontpath.exists() else b.data.fonts[0]
@lru_cache(None)
def letters(word,width,mt=ink):
 curve=b.data.curves.new('Inscription','FONT');curve.body=word;curve.font=typeface;curve.align_x='CENTER';curve.align_y='CENTER';curve.extrude=.009;curve.bevel_depth=.0025;curve.bevel_resolution=1;curve.space_character=1.2;curve.resolution_u=6
 ob=b.data.objects.new('inscription',curve);shop.objects.link(ob);b.context.view_layer.update()
 ev=ob.evaluated_get(b.context.evaluated_depsgraph_get());me=b.data.meshes.new_from_object(ev)
 scale=width/max(.001,ob.dimensions.x);me.transform(Matrix.Rotation(pi*.5,4,'X')@Matrix.Scale(scale,4));me.materials.append(mt);me.name='Lettering / '+word
 b.data.objects.remove(ob,do_unlink=True);return me
def priceplate():
 q=Mesh()
 q.box(0,-.024,.0,.229,.014,.115,wood);q.box(0,-.035,.0,.205,.014,.097,lacquer)
 for x in [-.096,.096]:q.orb(x,-.047,0,.004,brass,5)
 q.box(.0,.0,-.024,.028,.024,.174,wood)
 return q.finish('Market / price plate',True,.0024)
tags=priceplate()
def plaque():
 q=Mesh();q.box(.0,.0,.0,1.483,.074,.327,oak)
 q.box(.0,-.032,0,1.405,.026,.25,lacquer)
 for j in (-1,1):
  q.box(.0,-.046,j*.144,1.48,.03,.022,copper)
  q.box(j*.71,-.047,.0,.022,.027,.283,copper)
  q.beam((j*.602,.0,.162),(j*.602,.0,.522),.008,brass)
  q.orb(j*.638,-.063,0,.027,gold,7)
 return q.finish('Market / panel',True,.004)
sign=plaque()
shopnames=['POMONA','MAJOLICA','FLORA','FONTANA','SOLIS','VERDE']
# Geometry is instanced by type and culled on a per-item basis in the walk.
# Rigid poses measured inside the willow tray. Thin basket liner supports
# the bottom layer and is visible only where the fruits leave gaps.
harvest=json.loads((src/'fruit.json').read_text())
fruit_palette=[apples,lemons,pomegranates,*pears]
pad=Mesh()
pad.box(0,0,.033,.522,.394,.018,flax)
filling=pad.finish('Étal / linen liner',True,.006)
for j,(ctr,a) in enumerate(stalls):
 deg=round(a*60/TAU-.5)%60
 t=0 if deg in [11,18,41,48] else 1 if deg in [12,17,42,47] else 2
 variation=3 if deg in (16,17,18,46,47,48) else 0
 k=t+variation
 def place(me,x,y,z,angle=0,sc=1,cat='S03',lim=35,tilt=(0.,0.)):
  return instance(shop,me,cat+' • '+me.name.split('/ ')[-1],xy(ctr,a,x,y,z),angle+a,sc,tilt,lim)
 place(frames[t],0,0,.018,cat='F04',lim=200)
 place(tents[k],0,0,.018,cat='S01',lim=200)
 place(sign,0,-1.72,2.277,cat='S02',lim=54)
 place(letters(shopnames[k],1.075),0,-1.769,2.282,cat='S02',lim=39)
 for x in [-1.551,1.551]:
  light('Market • braid lamp',xy(ctr,a,x,-1.465,1.977),23,.204,(1,.59,.27),shop)
 light('Market • cash desk',xy(ctr,a,0,.036,2.213),37,.76,(1,.713,.478),shop)
 # Supplies tucked behind the end posts.
 for side in (-1,1):
  x=side*1.246;y=.162
  if side==-1 or t==1:
   for me in [*parts,pins]:place(me,x,y,.022,.35,.93,'S08',40)
  else:
   for h in range(2):
    for me in crates:place(me,x,y,.026+h*.30,.15*h,.94,'S08',45)
 # The shelves are deliberately uneven, with a little negative space.
 for row,zz in enumerate((1.278,1.904,2.501)):
  for colid in range(9):
   if g.random()<(.24 if row==2 else .15):continue
   x=(colid-4)*.387;y=.892+g.uniform(-.086,.028)
   if t==2 and row==0 and colid%2==0:
    place(jugs[5],x,y,zz,sc=.92)
    place(g.choice(violet),x,y,zz+.185,g.random()*6,.88)
   else:
    ii=g.choice([0,1,1,2,2,3,4,5]);sc=g.uniform(.72,1.03)
    if row==2:sc*=.7
    place(jugs[ii],x,y,zz,g.random()*6,sc)
 if t==0:
  for h in range(5):
   if h==4:continue
   x=(h-2)*.692;mid=-.944+g.uniform(-.039,.057);item=(h+j)%4
   bias=g.uniform(-.061,.061)
   place(baskets[0],x,mid,1.045,bias,1.69,'S04',34)
   place(filling,x,mid,1.045,bias,1.,'S04',27)
   garnish=Mesh()
   leaves_in_tray=[]
   turn=bias+(pi if j%2 else 0.)
   for model,scale,p0,e0 in harvest[item]:
    px,py,pz=xy((x,mid,1.045),turn,*p0);rx,ry,rz=e0
    fruit0=fruit_palette[model]
    limit=13 if p0[2]<.083 else 29
    place(fruit0,px,py,pz,turn+rz,scale,'S05',limit,(rx,ry))
    if model in [0,1]:
     height=(.077 if model==0 else .089)*scale
     vTop=Euler(e0).to_matrix()@Vector((.0,.0,height))
     p=Vector(xy((px-x,py-mid,pz-1.045),turn,*vTop))
     leaves_in_tray.append(p)
   leaves_in_tray.sort(key=lambda p:-p.z)
   g0=Random(1276*h+j*558+54)
   for origin in leaves_in_tray[:2]:
    a0=g0.uniform(-pi,pi)
    tip=origin+Vector((.017*cos(a0),.017*sin(a0),.021))
    garnish.beam(origin,tip,.00162,stem,6,.00113)
    for jj in range(g0.randint(1,2)):
     theta=a0+jj*2.51
     leaf(garnish,tip,theta,g0.uniform(.067,.097),g0.uniform(-.052,-.021),g0.uniform(.014,.028),g0.choice([foliage[1],foliage[2],foliage[5]]),.013,g0.uniform(-.024,.024),11)
   if garnish.v:place(garnish.finish('Garden / fruit leaves '+str(j)+' / '+str(h)),x,mid,1.045,cat='S05',lim=27)
   place(tags,x+.093,-1.231,1.19,cat='S06',lim=19)
   place(letters(['III','V','VI','IV'][item],[.084,.052,.075,.078][item]),x+.093,-1.277,1.19,cat='S06',lim=14)
 elif t==1:
  for i in range(8):
   x=(i-3.5)*.421
   place(jugs[g.choice([0,1,2,3,5])],x,-.663,1.044,g.uniform(-1.15,1.15),g.uniform(1.01,1.32))
   if i%3==1:
    for v in range(5):place(jugs[4],x,-1.105,1.044+.028*v,g.random()*TAU,.97)
   else:place(g.choice([baskets[1],jugs[2],jugs[3]]),x,-1.106,1.045,g.random()*TAU,g.uniform(.76,1.06))
 else:
  for i in range(7):
   x=(i-3)*.49;sc=g.uniform(1,1.4);y=-.82+g.uniform(-.22,.13)
   place(jugs[5],x,y,1.045,g.random()*TAU,sc)
   for q in range(5):
    xp,yp,_=polar(.087,q*2.4,0)
    place(g.choice(roses) if q%2 else g.choice(spires),x+xp,y+yp,1.036+.186*sc,g.random()*TAU,g.uniform(.69,.94),'G06',29,(g.uniform(-.27,.27),g.uniform(-.27,.27)))
   place(g.choice(fern),x,y,1.045+.2*sc,g.random()*TAU,.56,'G01',38)
