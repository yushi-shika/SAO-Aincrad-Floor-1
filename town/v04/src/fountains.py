"""The four source stones. A water organ and brass orrery mark each arrival.
Discharge, fall length and impact point use metres and seconds. No sparkle sprites.
"""
remove('T03')
wells=collection('20  /  Fontaines  •  転移の水盤')
emerald=make('Water • pool tiles','428380',.248,.181,asset='marble_rock_03',uv=.98,strength=.67,normal=.52,noise=.47,coat=.46,family='tile')
mother=make('Water • onyx','83af9f',.253,.247,asset='marble_rock_01',uv=.87,strength=.67,normal=.37,noise=.44,coat=.61,family='enamel')
rung=make('Water • pitted bronze','b4844e',.382,.685,asset='green_metal_rust',uv=1.12,strength=.441,normal=.52,noise=.78,family='metal')
aged_metal(rung)
def optical(name,hue,rough,ior,family,emt=0,env=.6):
 m=make(name,hue,rough,.026,coat=.35,family=family)
 t=m.node_tree;p=bsdf(m)
 p.inputs['Coat Weight'].default_value=.18;p.inputs['IOR'].default_value=ior;p.inputs['Transmission Weight'].default_value=1.0
 p.inputs['Coat IOR'].default_value=ior;p.inputs['Coat Roughness'].default_value=rough
 m['ior']=ior;m['shine']=emt
 if emt>0:p.inputs['Emission Color'].default_value=srgb(hue);p.inputs['Emission Strength'].default_value=emt
 # Small air bubbles make the liquid read against both warm stone & dark metal.
 rays=create(t,'LightPath',-820,-460);tr=create(t,'BsdfTransparent',-124,-411);tr.inputs['Color'].default_value=(env,env,env,1.)
 sh=create(t,'MixShader',317,114);link(t,rays.outputs['Is Shadow Ray'],sh.inputs[0]);link(t,p.outputs[0],sh.inputs[1]);link(t,tr.outputs[0],sh.inputs[2])
 out=next(n for n in t.nodes if n.type=='OUTPUT_MATERIAL')
 link(t,sh.outputs[0],out.inputs[0]);return m
water=optical('Water • transparent current','daf7f4',.031,1.333,'water',.008)
jet=optical('Water • spout','e9f6f9',.025,1.333,'jet',.002,.794)
air=make('Water • bubbles','d5eeee',.193,.224,emit=.106,coat=.71,family='foam')
spring=optical('Aquamarine • cut beryl','98d8cc',.023,1.58,'gem',.017,.486)
ice=optical('Aquamarine • cleavage','d0fbff',.014,1.59,'gem',.012,.69)
heart=optical('Aquamarine • oceanic','3ea5af',.023,1.59,'gem',.044,.53)
for m in [spring,heart,ice]:
 p=bsdf(m);
 if 'Anisotropic IOR Level' in p.inputs:p.inputs['Anisotropic IOR Level'].default_value=.146
def flow_normal(m,strength,distance,scale,tag):
 t=m.node_tree;p=bsdf(m)
 co=create(t,'TexCoord',-1360,441)
 n=create(t,'TexNoise',-920,215);n.noise_dimensions='4D';n.name=tag
 n.inputs['Scale'].default_value=scale;n.inputs['Detail'].default_value=4;n.inputs['Roughness'].default_value=.617
 link(t,co.outputs['Object'],n.inputs[0])
 bump=create(t,'Bump',-460,-61);bump.inputs['Strength'].default_value=strength;bump.inputs['Distance'].default_value=distance
 link(t,n.outputs[0],bump.inputs['Height']);link(t,bump.outputs[0],p.inputs['Normal']);link(t,bump.outputs[0],p.inputs['Coat Normal'])
flow_normal(water,.285,.0079,15.,'ripples')
flow_normal(jet,.318,.0024,53.,'cascades')
def well_base():
 q=Mesh();g=Random(6103)
 # Lowest stone footing, inlaid quatrefoil panels, pedestal and a shallow crown bowl.
 q.lathe(0,0,[(.013,1.658),(.049,1.702),(.142,1.701),(.166,1.656),(.188,1.619),(.212,1.556),(.232,1.535)],stepslat,12,a=pi/12,smooth=False)
 q.lathe(0,0,[(.202,1.488),(.238,1.551),(.276,1.558),(.353,1.443),(.421,1.388),(.595,1.453),(.631,1.506),(.679,1.508),(.735,1.471),(.735,1.337),(.592,1.318),(.379,1.197),(.314,.132)],chisel,96,caps=False)
 q.cyl(0,0,.263,1.23,.067,emerald,96)
 for z,r,h,m in [(.263,1.543,.016,copper),(.319,1.515,.029,bronzel),(.356,1.449,.032,gold),(.573,1.461,.024,rung),(.596,1.476,.015,bronzel),(.62,1.511,.041,noir)]:
  q.lathe(0,0,[(z,r-.061),(z,r),(z+h,r),(z+h,r-.061)],m,96,caps=False)
 for k in range(26):
  a=TAU*k/26
  cornice(q,1.573,a+.002,a+TAU/26-.002,.664,.806+g.uniform(-.0015,.0015),1.316,g.choice([salt,rock,sand,stone,rock]),4)
  for j in [0,1]:
   t=a+TAU*j/52
   q.face([polar(1.416,t-.048,.467),polar(1.451,t,.394),polar(1.413,t+.048,.468),polar(1.47,t,.554)],marine)
   q.orb(*polar(1.447,t,.472),.0175,copper,5)
 # Raised centre with flutes leading to the scalloped spillway.
 q.lathe(0,0,[(.548,.467),(.73,.464),(.763,.463),(.811,.414),(.857,.342),(.891,.236),(1.329,.187),(1.413,.235),(1.484,.314),(1.568,.512),(1.624,.616),(1.684,.651),(1.739,.655),(1.779,.691),(1.81,.687),(1.818,.578),(1.645,.532),(1.629,.233)],bronzel,64)
 for z,r,h,m in [(.745,.492,.021,copper),(.784,.448,.029,noir),(.859,.369,.022,copper),(.919,.294,.044,rung),(1.296,.209,.031,copper),(1.365,.246,.025,rung),(1.407,.286,.039,noir),(1.677,.663,.028,gold),(1.769,.69,.038,copper)]:
  q.lathe(0,0,[(z,r-.049),(z,r),(z+h,r),(z+h,r-.049)],m,64,caps=False)
 for k in range(20):
  a=k*TAU/20
  q.beam(polar(.247,a,.931),polar(.19,a,1.291),.022,rung,6,.02)
  q.tube([polar(r,a,z) for z,r in [(1.402,.244),(1.478,.353),(1.582,.57),(1.676,.664)]],.021,copper,5)
  q.orb(*polar(.678,a,1.73),.027,rung,7)
 q.lathe(0,0,[(1.727,.327),(1.826,.321),(1.923,.187),(2.011,.192),(2.059,.112)],rung,40)
 for k in range(10):
  a=TAU*k/10
  q.beam(polar(.629,a,1.67),polar(.788,a,1.676),.064,noir,12,.052)
  q.beam(polar(.77,a,1.674),polar(.797,a,1.676),.061,rung,12,.057)
  for sg in [-1,1]:q.orb(*polar(.668,a+.096*sg,1.703),.037,copper,8)
 return q.finish('Source / scalloped bowl',True)
def bath():
 q=Mesh();g=Random(576)
 # Vary surface slope near the stone under each jet of returning water.
 n=414
 last=None
 for j in range(83):
  r=.298+j*(.03819*27./82.)
  pts=[]
  for i in range(n):
   a=i*TAU/n
   rr=hypot(1.13-r*cos(a-round(a/(TAU/10))*(TAU/10)),r*sin(a-round(a/(TAU/10))*(TAU/10)))
   z=.719+.0021*exp(-9.71*rr)*cos(57*rr)+.000614*sin(3*a+22*r)*cos(71*r-5*a)+g.uniform(-.00028,.00028)
   pts.append(polar(r,a,z))
  if last:
   for i in range(n):
    k=(i+1)%n;q.face([last[i],pts[i],pts[k],last[k]],water,None,True)
  last=pts
 q.cyl(0,0,1.689,.584,.113,water,64)
 return q.finish('Source / pool',True)
dropset=[];headings=[];flowrange=[];foamcoords=[]
def discharge():
 q=Mesh();g=Random(788)
 for k in range(10):
  a=k*TAU/10
  v0=g.uniform(.668,.748);up=g.uniform(.029,.117)
  tEnd=(up+sqrt(up*up+2*9.81*(1.676-.714)))/9.81
  def vertex(u,lateral=0,jit=0):
   t=tEnd*u;r=.794+v0*t
   z=1.674+t*(up-4.905*t)+jit
   return Vector(polar(r,a+lateral/r,z))
  prev=None
  flowStart=len(q.v)
  for j in range(59):
   u=j/58;v=9.81*u*tEnd
   width=.0365*(v0*v0/(v0*v0+v*v))**.25
   mid=vertex(u,g.uniform(-.00089,.00089),g.uniform(-.00092,.00092))
   dx=Vector(polar(1,a,0));dy=Vector(polar(1,a+pi/2,0));r0=(zaxis*v0+dx*(v-up)).normalized()
   ring=[]
   for t in range(17):
    phi=t*TAU/17;rr=width*(g.uniform(.97,1.03)+.063*sin(2.*phi+u*12.)+.058*sin(3.*phi+31.*u))
    ring.append(mid+(dy*cos(phi)+r0*sin(phi))*rr)
   if prev:
    for i in range(17):
     w=(i+1)%17
     q.face([prev[i],prev[w],ring[w],ring[i]],jet,None,True)
   prev=ring
  for u in range(3):
   d=g.uniform(-.052,.052);start=g.uniform(.016,.21);end=g.uniform(.21,.896)
   p0=vertex(start,d*.41,0.)
   for j in range(13):
    t=start+(end-start)*(j+1)/13;p1=vertex(t,d*t+.004*cos(j),g.uniform(-.034,.017))
    q.beam(p0,p1,g.uniform(.0018,.0047),jet,5,caps=False);p0=p1
  target=vertex(1);headings.append(tuple(target));flowrange.append((flowStart,len(q.v)))
  for j in range(76):
   t=g.uniform(0,TAU);r=g.uniform(.008,.098)
   pp=target+Vector(polar(r,t,g.uniform(.004,.028)*exp(-14*r)))
   i0=len(q.v)
   q.orb(*pp,g.uniform(.00124,.00724),air if j%3==0 else jet,5,g.uniform(.573,1.23))
   foamcoords.append((i0,len(q.v),tuple(pp),r,t,g.random()*TAU,g.randrange(3,7)))
  for j in range(41):
   t=g.uniform(0,TAU);r=g.uniform(.018,.167)
   pos=target+Vector(polar(r,t,r*g.uniform(.017,.912)))
   i0=len(q.v);q.orb(*pos,g.uniform(.00097,.0036),jet,5,g.uniform(.72,1.85))
   dropset.append((i0,len(q.v),tuple(pos),tuple(target),t,r))

 # Weld the water rings to give a continuous reflective surface. Preserve
 # the correspondence of particles and spouts for the animation channels.
 old=np.asarray(q.v,'f')
 V,index,inv=np.unique(old,axis=0,return_index=True,return_inverse=True)
 perm=np.argsort(index);lookup=np.argsort(perm)[inv.ravel()]
 q.faces=[tuple(lookup[list(f)]) for f in q.faces]
 q.v=V[perm].tolist()
 used=index[perm]
 def remap(start,end):return [int(np.searchsorted(used,start)),int(np.searchsorted(used,end))]
 flowrange[:]=[tuple(remap(s,e)) for s,e in flowrange]
 foamcoords[:]=[(*remap(s,e),p,r,t,ph,k) for s,e,p,r,t,ph,k in foamcoords]
 dropset[:]=[(*remap(s,e),p,t,a,r) for s,e,p,t,a,r in dropset]
 return q.finish('Source / falling water',False)
def armillary():
 q=Mesh()
 # Two bronze armillae, with a graduated ecliptic circle.
 def ring(r,width,v,w,c,m,n=96,d=.038):
  def pt(t,rad,offset=0):return c+(w*cos(t)+v*sin(t))*rad+w.cross(v)*offset
  for j in range(n):
   a=TAU*j/n;k=TAU*(j+1)/n
   for side in [-1,1]:
    q.face([pt(a,r,side*d),pt(a,r+width,side*d),pt(k,r+width,side*d),pt(k,r,side*d)],m)
   for rr in [r,r+width]:
    q.face([pt(a,rr,-d),pt(a,rr,d),pt(k,rr,d),pt(k,rr,-d)],m,None,True)
   if j%2==0:
    q.beam(pt(a,r+width*.14,d+.001),pt(a,r+width*(.48 if j%8 else .867),d+.001),.0041,needle,4,caps=False)
   if j%12==0:
    q.orb(*pt(a,r+width*.45,d+.005),.023,brass,7)
    q.orb(*pt(a,r+width*.45,-d-.003),.0185,copper,7)
  for rr in [r,r+width]:q.tube([pt(TAU*j/n,rr,d+.001) for j in range(n+1)],.0075,gold,5)
 c=Vector((0.,0.,2.776));dx=Vector((1,0,0));dy=Vector((0,1,0))
 ring(.817,.096,zaxis,dx,c,noir,112,.046)
 ring(.743,.055,Vector((0.,-.401,.916)).normalized(),dx,c,rung,96,.03)
 ring(.576,.091,Vector((0.,.897,.442)).normalized(),dx,c,bronzel,96,.022)
 for sg in [-1,1]:
  q.beam((sg*.522,0,2.776),(sg*.964,0,2.776),.046,copper,12)
  q.orb(sg*.966,0,2.776,.082,rung,10)
  q.tube([(sg*.22,0.,1.862),(sg*.431,0.,1.955),(sg*.59,0.,2.139),(sg*.852,0.,2.536),(sg*.946,0.,2.775)],.04,bronzel,8)
  q.orb(sg*.432,0.,1.972,.066,gold,7)
 for z,r,h,m in [(1.843,.197,.132,noir),(1.915,.144,.167,rung),(2.077,.172,.054,gold),(3.495,.095,.184,bronzel),(3.681,.129,.046,rung),(3.715,.056,.224,noir)]:q.cyl(0,0,z,r,h,m,20)
 # The cut glass is seated between two spun brass cups. A threaded pin
 # at each pole clamps the socket to the large meridian ring.
 for sign in (-1,1):
  z0=2.785
  def mount(t):return z0+sign*t
  q.beam((0,0,mount(.567)),(0,0,mount(.886)),.0262,noir,20)
  for h1,h2,r,mat in [(.663,.697,.047,brass),(.652,.665,.059,rung),(.603,.64,.041,bronzel),(.581,.611,.062,brass)]:
   q.beam((0,0,mount(h1)),(0,0,mount(h2)),r,mat,30)
  rings=[(.604,.04),(.581,.048),(.546,.061),(.508,.08),(.499,.084),(.492,.083),(.49,.077),(.547,.032),(.571,.0)]
  q.lathe(0,0,[(mount(h0),max(.001,r)) for h0,r in rings[::(-sign)]],rung,32)
  for i in range(8):
   a=TAU*i/8
   q.beam(polar(.058,a,mount(.537)),polar(.077,a,mount(.454)),.0069,brass,7)
   q.orb(*polar(.077,a,mount(.455)),.011,brass,9)
  for h,r in [(.492,.083),(.513,.079),(.579,.049)]:
   q.cyl(0,0,mount(h)-.003,r+.001,.007,gold,40)
 q.orb(0,0,3.798,.078,brass,12)
 return q.finish('Source / armillary',True)
def cut_jewel():
 q=Mesh();g=Random(718)
 # Faceted girdle and two offset pyramids. Individual faces can reflect a
 # different part of the city and refract a second faceted interior.
 for k,(fac,primary) in enumerate([(1.,spring),(.297,heart)]):
  prev=None
  for j,(zz,rr,shift) in enumerate([(-.572,.004,.0),(-.26,.184,.17),(-.081,.233,.238),(.102,.227,.166),(.247,.194,.0),(.57,.003,.13)]):
   pts=[polar(rr*fac,TAU*a/8+shift,zz*fac) for a in range(8)]
   if prev:
    for a in range(8):
     d=(a+1)%8
     q.face([prev[a],prev[d],pts[d]],primary)
     q.face([prev[a],pts[d],pts[a]],primary if g.random()<.831 else ice)
   else:q.face(pts[::-1],primary)
   prev=pts
  q.face(prev,primary)
 return q.finish('Source / jewel',False)
well=well_base();pool=bath();streams=discharge();orbits=armillary();jewel=cut_jewel()
sources=[]
for i in range(4):
 az=pi/4+i*pi/2;ctr=polar(12.85,az,0)
 sources.append(ctr)
 instance(wells,well,'T03 • Lower basin',ctr,az)
 instance(wells,pool,'T09 • Surface',ctr,az)
 instance(wells,streams,'T10 • Spouts',ctr,az,limit=65)
 instance(wells,orbits,'T11 • Armillary',ctr,az-pi/2+.35)
 instance(wells,jewel,'T12 • Source crystal',xy(ctr,az,0.,0.,2.785),az)
 light('Well • under glass',xy(ctr,0.,0.,.022,2.126),3.6,.102,(.285,.852,1.),wells)
 light('Well • pool',xy(ctr,az,0.,-.244,.942),7.8,.269,(.406,.866,1.),wells)
