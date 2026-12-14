"""Ground-floor part of the covered market. A transparent sheet of old crown
glass in front of an actual, shadowed shop. Window sashes keep their leadwork.
Rooms are shallow so that abutting radial party walls don't meet at the back.
"""
def crown(name,hue,opacity=.05,rough=.091):
 m=make('Crown glass / '+name,hue,rough,.22,noise=.13,family='glass')
 t=m.node_tree;p=bsdf(m);p.inputs['Coat Weight'].default_value=.77
 p.inputs['Coat Roughness'].default_value=.105
 # Ripple, sea salts and a surface wash. Grazing light reveals the glass.
 n=create(t,'NewGeometry',-1650,1140)
 g=fractal(t,n.outputs['Position'],2.65,4,-1380,1200)
 v=create(t,'Bump',-980,1141);v.inputs['Distance'].default_value=.019;v.inputs['Strength'].default_value=.47
 link(t,g,v.inputs['Height']);link(t,v.outputs[0],p.inputs['Normal']);link(t,v.outputs[0],p.inputs['Coat Normal'])
 f=create(t,'Fresnel',-820,1313);f.inputs[0].default_value=1.52;link(t,v.outputs[0],f.inputs['Normal'])
 patina=maths(t,'MULTIPLY',fractal(t,n.outputs['Position'],11,7,-1096,1743),opacity,-685,1717)
 fac=maths(t,'ADD',maths(t,'ADD',patina,opacity*.32,-323,1588),maths(t,'MULTIPLY',f.outputs[0],.74,-324,1398),29,1227)
 a=create(t,'BsdfTransparent',0,874);a.inputs[0].default_value=(.936,.964,.951,1.)
 q=create(t,'MixShader',312,644);link(t,fac,q.inputs[0]);link(t,a.outputs[0],q.inputs[1]);link(t,p.outputs[0],q.inputs[2])
 out=next(n for n in t.nodes if n.type=='OUTPUT_MATERIAL');out.location.x=622;link(t,q.outputs[0],out.inputs[0])
 m['opacity']=opacity;return m
pane=[crown('Sea salt','5b7e87',.051),crown('Sand','8b785b',.077,.154),crown('Clear','778488',.031,.037),crown('Bottle green','426964',.13,.193)]
delete_faces('A01',lambda p,m: m=='Recess' or (p.y>=6.129 and p.z<=10.915 and (abs(p.z-5.45)<.04 or p.z<.022 or abs(p.z-10.91)<.04)) or (p.y>5.90 and abs(p.z-2.67)<.002 and abs(p.x)<1.76) or (abs(p.z-.77)<.013 and p.y>5.88))
delete_faces('A04',lambda p,m:m.startswith('Glazing') and p.z<4.554)
darklime=make('Shop • smoky limewash','897d6a',.82,asset='worn_cracked_plaster',uv=2.41,strength=.8,noise=.66,family='masonry')
wax=make('Shop • dripping candle','f4d3a8',.46,noise=.22,family='plain')
flame=make('Shop • fire','ffac55',.41,emit=14,family='light')
hutch=make('Shop • cedar panelling','ecdbb4',.58,asset='old_planks_02',uv=2.79,strength=.992,noise=.693,normal=1.1,family='timber')
tint=make('Shop • Blue shutters','4f6965',.63,asset='old_planks_02',uv=2.55,strength=.51,noise=.65,family='timber')
flask=[make('Apothecary • '+h,h,.18,.26,coat=.79,noise=.29,family='enamel') for h in ['375044','6d4624','294246','af9662','786549','544736','283433','935942','526351']]
binding=[make('Tannery • '+h,h,.58,.07,noise=.48,family='leather') for h in ['4e342c','805139','5e4730','3a4939','553029','793b27','323535','8e6a4c','615149']]
hide=make('Handmade paper','ead5a2',.85,noise=.48,family='linen')
def partywall():
 q=Mesh()
 q.box(0,6.424,8.227,7.03,.671,5.87,plinth)
 q.box(0,6.42,.525,7.03,.662,1.06,plinth)
 for x in (-1.66,0,1.66):
  for i in range(18):
   t0=pi*i/18;t1=pi*(i+1)/18
   x0=x+.574*cos(t0);z0=4.6+.574*sin(t0);x1=x+.574*cos(t1);z1=4.6+.574*sin(t1)
   q.face([(x0,6.067,z0),(x0,6.067,5.34),(x1,6.067,5.34),(x1,6.067,z1)],salt)
  q.box(x,6.421,1.076,1.632,1.36,.097,weathered)
  for side in (-1,1):
   q.box(x+side*.707,6.329,3.2,.263,.823,4.306,hutch)
   q.box(x+side*.517,6.264,2.875,.082,.586,3.485,wood)
   q.box(x,6.018,2.857+side*1.715,1.098,.294,.083,oak)
 q.box(0,8.824,5.621,7.101,5.32,.29,wood);q.box(0,8.8,.011,7.14,5.186,.071,wood)
 for x in [-2.89,2.89]:
  q.box(x,6.28,3.198,1.284,.369,4.346,darklime)
  q.box(x*1.159,8.819,2.81,.154,5.336,5.622,darklime)
  q.box(x*1.075,8.412,2.7,.33,.33,5.462,wood)
 for y in (6.749,8.379,10.127):
  q.box(0,y,5.363,6.801,.213,.245,oak)
 q.box(0,10.423,2.863,6.817,.281,5.757,darklime)
 return q.finish('Bays / party wall')
def sheeting(idx):
 q=Mesh();g=Random(781+idx)
 for x in (-1.66,0,1.66):
  for j in range(9):
   for k in range(4):
    xx=x+(k-1.5)*.25;zz=1.327+j*.381
    mt=g.choices(pane,[.32,.11,.5,.07],k=1)[0]
    t=g.uniform(-.008,.008);v=g.uniform(-.012,.012)
    q.face([(xx+k*.1255,5.851+v*k+t*h,zz+h*.191) for k,h in ((-1,-1),(1,-1),(1,1),(-1,1))],mt)
 return q.finish('Bays / crown glass '+str(idx))
def drapery(q,x,side,amount,color,g):
 l=g.uniform(2.55,3.32);span=amount*.81
 def pt(u,v):
  t=u*span-.037;ridge=.056*cos(9*u*pi+v*1.76)-.013*cos(23*u*pi-.73*v)
  pin=1.-.61*exp(-46*(v-.613)**2)
  a=1.-v*(l/3.37)
  return (x+side*(.618-(.071+pin*t)),6.684+pin*ridge+.082*sin(v*pi),1.198+3.36*a+v*v*.054*cos(11*u))
 for i in range(12):
  for j in range(28):
   u=j/28;v=i/12;w=(j+1)/28;h=(i+1)/12
   q.face([pt(u,v),pt(w,v),pt(w,h),pt(u,h)],color,[(u,v*3.44),(w,v*3.44),(w,h*3.44),(u,h*3.44)],True)
 q.tube([pt(1,i/14) for i in range(15)],.006,rope,5)
 q.tube([(x+side*.625,6.71,2.62),(x+side*(.54-.431*span),6.602,2.39),(x+side*.402,6.577,2.451),(x+side*.673,6.472,2.611)],.018,rope,6)
def casements(q,x,width,mt):
 for side in (-1,1):
  y=5.641;sg=side
  # Each shutter rotates about the jamb, into the covered walk.
  a=width*side;px=x+side*.555
  def board(xx,yy,zz,w,d,h,m):
   X,Y,Z=xy((px,y,0),a,-sg*xx,yy,zz);q.box(X,Y,Z,w,d,h,m,a)
  for k in range(5):board(.051+.107*k,0,2.853,.102,.074,3.385,mt)
  for j in range(4):
   zz=1.413+j*.956;board(.265,-.059,zz,.522,.061,.097,wood)
   if j in (0,3):
    board(.175,-.097,zz,.373,.022,.05,iron)
    q.cyl(px,y-.087,zz-.086,.035,.174,iron,10)
    for i in range(4):q.orb(*xy((px,y,0),a,-sg*(.042+.093*i),-.112,zz),.014,copper,6)
def lampstand(q,x,y,z,k=1.):
 q.lathe(x,y,[(0,.096),(.029,.094),(.064,.04),(.119,.025),(.158,.061),(.179,.071)],copper,12,zoff=z)
 q.cyl(x,y,z+.163,.036,k*.138,wax,12);q.orb(x,y,z+.193+k*.138,.019,flame,7,2.17)
def fixtures(idx):
 q=Mesh();g=Random(9908+idx);c=g.choice([flax,canvas[1],canvas[3],canvas[4],canvas[5]]);m=tint if idx%3 else hutch
 for x in (-1.66,0,1.66):
  q.beam((x-.761,6.68,4.556),(x+.761,6.68,4.556),.024,copper,10)
  if idx in (4,8) or (idx==2 and x==0) or (idx==7 and x>0):casements(q,x,g.choice([.015,.057,.668,1.273,2.66]),m)
  elif idx in (0,1,3,5,6,9):
   for side in (-1,1):drapery(q,x,side,g.uniform(.21,.66),c,g)
  if idx==8:continue
  if g.random()<.5:lampstand(q,x+g.uniform(-.31,.32),6.338,1.129,g.uniform(.65,1.66))
  for i in range(4):
   if g.random()<.23:continue
   xx=x+(i-1.5)*.244+g.uniform(-.04,.04)
   z=g.uniform(.24,.63);y=g.uniform(6.712,7.035);r=g.uniform(.046,.126)
   q.lathe(xx,y,[(0,r*.81),(.041,r),(.67*z,r),(.753*z,r*.84),(.815*z,r*.36),(.94*z,r*.37),(.944*z,r*.48),(z,r*.47)],g.choice(flask),12,zoff=1.123)
   q.cyl(xx,y,1.123+z,r*.318,.032,oak,9)
   if g.random()<.47:q.cyl(xx,y,1.123+z*.21,r*1.015,z*.353,hide,12)
 q.box(0,7.646,.559,5.716,.844,1.112,wood);q.box(0,7.571,1.098,5.852,1.1,.098,oak)
 for x in (-2.792,-1.096,1.096,2.792):q.box(x,9.765,2.348,.12,.56,4.682,oak)
 for i in range(8):
  zz=.522+i*.509;q.box(0,9.763,zz,5.69,.626,.052,wood)
  q.box(0,9.454,zz,.025+5.612,.036,.014,copper)
  for xx in (-2.734,-1.012,1.168):
   # All objects inside casework are constrained to shelf depth.
   for j in range(5):
    x=xx+j*.297+.169
    if g.random()<.21:continue
    if idx in (1,3,5,7):
     h=g.uniform(.272,.419)
     for n in range(4):
      vx=x+n*.061;y=g.uniform(9.657,9.78)
      q.box(vx,y,zz+.026+h/2,.058,.301,h,g.choice(binding))
      q.box(vx,y-.153,zz+.026+h*.69,.056,.004,.023,copper)
     continue
    r=g.uniform(.047,.13);h=g.uniform(.143,.419)
    q.lathe(x,9.769,[(0,r),(.64*h,r),(.81*h,.56*r),(h,.5*r)],g.choice(flask),8,zoff=zz+.027)
 for x in (-1.68,1.68):
  q.cyl(x,8.291,3.515,.023,2.,iron,7)
  q.lathe(x,8.291,[(3.137,.023),(3.267,.137),(3.68,.233),(3.724,.212,copper),(3.829,.043,copper)],lamp if idx in (1,3,6,7,9) else patina,10)
 return q.finish('Bays / fitted interior '+str(idx))
walls=partywall();casing=[fixtures(i) for i in range(10)];panes=[sheeting(i) for i in range(3)]
for i,(p,a) in enumerate(bays):
 ang=round(a*60/TAU-.5)%60
 use=(ang*7+ang//5+7)%10
 instance(facade,walls,'H01 • Store room',p,a)
 instance(facade,panes[i%3],'H02 • Wavy panes',p,a)
 instance(facade,casing[use],'H03 • Trade',p,a,limit=126)
 if use in (1,2,3,5,6,7,9):
  for k in (-1,1):
   pt=xy(p,a,1.68*k,8.291,3.443)
   light('Shop • suspended lamp',pt,232 if use in (1,3,6,9) else 65,.392,(1.,.658,.363),facade)
  if use in (1,3,6,9):
   light('Shop • desk',xy(p,a,-.83,7.215,1.921),54,.173,(1.,.583,.292),facade)
