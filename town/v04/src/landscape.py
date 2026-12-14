"""Topography beyond the walls. The plateau and the terraced foothills are
designed for this setting. Ridges use adapted Copernicus EU-DEM contours.
No full-screen haze, distant land has its own sky irradiance.
"""
lands=collection('24  /  Paysage  •  遠山と丘陵')
def hills():
 elev=np.load(W/'terrain/obere.npz')
 field=elev['heights'];px=elev['px'];py=elev['py'];pitch=elev['mpp'];turn=math.radians(envnum('VALLEY',7.4))
 def noise(x,y,freq,seed):
  # Deterministic C1-continuous fBm evaluated in world metres.
  a=x/freq;b=y/freq;ia=np.floor(a);ib=np.floor(b);a-=ia;b-=ib
  a*=a*(3.-2.*a);b*=b*(3.-2.*b)
  def rand(dx,dy):
   h=np.sin((ia+dx)*128.381+(ib+dy)*38.73+seed*31.531)*43758.5453
   return h-np.floor(h)
  return (1.-b)*((1.-a)*rand(0.,0.)+a*rand(1.,0.))+b*((1.-a)*rand(0.,1.)+a*rand(1.,1.))
 def height(x,y,r):
  u=px+(x*cos(turn)+y*sin(turn))/pitch;v=py-(-x*sin(turn)+y*cos(turn))/pitch
  i=np.floor(u).astype('i');j=np.floor(v).astype('i')
  du=u-i;dv=v-j
  z=(1.-dv)*((1.-du)*field[j,i]+du*field[j,i+1])+dv*((1.-du)*field[j+1,i]+du*field[j+1,i+1])-567.15
  z=np.minimum(np.maximum(z,-27.),z*.48+r*.089)
  relief=(noise(x,y,472.,49)-.5)*41.+(noise(x,y,184.,134)-.5)*18.+(noise(x,y,41.,919)-.52)*6.
  rough=(noise(x,y,19.71,740)-.5)*3.08+(noise(x,y,7.42,957)-.5)*1.384
  walls=np.clip((r-193)/330,0,1)
  z=z*(.611+.36*np.clip((r-1750)/2600,0,1))+relief+rough
  out=(z+7.46*np.sin(walls*1.61))*walls-.482
  # Grade the approach to the orchard gate and blend into the hillside.
  across=np.clip((np.abs(x)-14.7)/29.,0.,1.)
  along=np.clip((y-336.)/77.,0.,1.)
  verge=np.maximum(across,along)
  fade=np.where(y>150.,verge*verge*(3.-2.*verge),1.)
  return np.minimum(out,-.475)*(1.-fade)+out*fade
 na=1824;nr=549
 t=np.linspace(0.,TAU,na,endpoint=False);r=np.geomspace(185.,16932.,nr)[:,None]
 x=r*np.cos(t);y=r*np.sin(t);z=height(x,y,r)
 verts=np.stack([x,y,z],axis=2).astype('f').reshape(-1,3)
 j=np.arange(na*(nr-1));k=j+1-(j%na==na-1)*na
 inds=np.stack([j,j+na,k+na,k],1).astype('i')
 me=b.data.meshes.new('Paysage / terraced foothills & mountain ridges')
 me.vertices.add(len(verts));me.vertices.foreach_set('co',verts.ravel())
 me.loops.add(inds.size);me.loops.foreach_set('vertex_index',inds.ravel())
 me.polygons.add(len(inds));me.polygons.foreach_set('loop_start',np.arange(0,inds.size,4,dtype='i'))
 me.polygons.foreach_set('use_smooth',np.ones(len(inds),'?'))
 tex=me.uv_layers.new(name='Ground');tex.data.foreach_set('uv',np.ascontiguousarray(verts[inds.ravel(),:2]/143.,'f').ravel())
 me.update(calc_edges=True)
 n=np.zeros_like(verts);me.vertices.foreach_get('normal',n.ravel())
 slope=n[:,2].reshape(x.shape)
 stone_amount=np.clip((.849-slope)*6.11+(noise(x,y,87,128)-.53)*1.04+.129,0.,1.)
 ice=np.clip((z-1765+264*(noise(x,y,139,54)-.624))/179.+(slope-.881)*4.261,0,1)
 pattern=noise(x,y,41.,872)*.324+noise(x,y,16.,8413)*.351+noise(x,y,213.,3137)*.477
 tree=np.clip((pattern-.492)*6.4,0.,1.)
 def blend(m,n,alpha):
  return np.array(m)+(np.array(n)-np.array(m))*np.expand_dims(alpha,2)
 # Grass, pine, dappled deciduous, sandstone, and broken snow above the tree line.
 rgb=blend((.234,.224,.105),(.033,.086,.043),tree)
 rgb=blend(rgb,(.132,.177,.084),np.clip(pattern*.693,0.,1.))
 rgb=blend(rgb,(.191,.184,.167),stone_amount)
 rgb=blend(rgb,(.872,.92,.964),ice)
 rgb*=np.minimum(1.361,noise(x,y,1011,244)*.642+.661)[:,:,None]
 # Store linear in-scattering distance next to the land reflectance.
 distance=np.broadcast_to(r,z.shape).copy();scatter=1.-np.exp(-distance*envnum('AIR_FAR',.000123))
 att=me.color_attributes.new(name='Geology',type='FLOAT_COLOR',domain='POINT')
 att.data.foreach_set('color',np.ascontiguousarray(np.dstack([rgb,scatter]),'f').ravel())
 m=make('Massif / iron deposits','ffffff',.866,asset='lichen_rock',normal=.678,strength=.647,uv=143.,family='terrain')
 t=m.node_tree;p=bsdf(m);p.inputs['Specular IOR Level'].default_value=.13;layer=create(t,'VertexColor',-1111,1522);layer.layer_name='Geology'
 albedo=p.inputs[0].links[0].from_socket
 base=mix(t,layer.outputs[0],albedo,.441,x=-464,y=1361)
 def mathnode(s1,s2,mode,x,y,t=t):
  h=create(t,'Math',x,y);h.operation=mode
  for k,val in enumerate([s1,s2]):
   if isinstance(val,float):h.inputs[k].default_value=val
   else:link(t,val,h.inputs[k])
  return h.outputs[0]
 geo=create(t,'NewGeometry',-1810,903);clouds=fractal(t,geo.outputs['Position'],.00124,6,-1580,812)
 cloud=mathnode(mathnode(clouds,1.477,'MULTIPLY',-1048,832),.234,'ADD',-831,875)
 coloured=mix(t,base,cloud,1.,x=-275,y=912)
 exposed=mathnode(1.,layer.outputs['Alpha'],'SUBTRACT',-631,861)
 link(t,mix(t,coloured,exposed,1.,x=-242,y=676),p.inputs[0])
 p.inputs['Emission Color'].default_value=(.339,.441,.592,1.)
 link(t,mathnode(layer.outputs['Alpha'],envnum('AIR_COLOUR',.765),'MULTIPLY',-248,1115),p.inputs['Emission Strength'])
 me.materials.append(m)
 m['sky_glow']=envnum('AIR_COLOUR',.765)
 ob=instance(lands,me,'L01 • Terraces and cirques')
 ob['data_credit']=json.loads((W/'terrain/obere.json').read_text())['credit']
 S['terrain_source']=ob['data_credit']
 # Lake in the lowest reach, below the city streets.
 q=Mesh()
 q.face([(-14924,-14924,-2.91),(14924,-14924,-2.91),(14924,14924,-2.91),(-14924,14924,-2.91)],make('Massif / water','688984',.265,.075,emit=.088,noise=.13,family='lake'))
 instance(lands,q.finish('Paysage / water level',False),'L02 • Lake')
 # Distinct crowns planted on the measured surface, with irregular outlines.
 def leafcolour(j,col):
  m=make('Tout au loin / '+str(j),col,.731,asset='mossy_rock',strength=.473,uv=2.381,normal=1.03,noise=.716,family='forest')
  t=m.node_tree;p=bsdf(m);p.inputs['Specular IOR Level'].default_value=.151
  ray=create(t,'CameraData',-1727,1269)
  link(t,mathnode(ray.outputs['View Distance'],envnum('AIR_FAR',.000123)*.733,'MULTIPLY',-460,939,t),p.inputs['Emission Strength'])
  p.inputs['Emission Color'].default_value=(.264,.385,.498,1.)
  return m
 leaves=[leafcolour(j,c) for j,c in enumerate(['364828','586431','435d37','60703d','6c7735','35412f','425844','3f4a27'])]
 def crown(j):
  g=Random(181+j*77);q=Mesh();h=g.uniform(7.23,14.84);w=g.uniform(2.14,4.28)
  dark=g.choice([leaves[0],leaves[2],leaves[5],leaves[7]])
  warm=leaves[j%8]
  q.beam((0,0,-4.9),(0,0,h*.94),.248,bark,6,end=.037,caps=False)
  def cloud(x,y,z,w,h,mt):
   n=10
   rings=[]
   phase=g.uniform(-.72,.41)
   for k in range(7):
    v=(k/6.)*pi
    rnd=g.uniform(.772,1.172);hh=z-cos(v)*h
    r=max(.021,w*sin(v))*rnd;t=.236*sin(2.*k)*w
    ring=[(x+t+r*cos(phase+TAU*i/n)*g.uniform(.666,1.311),y+r*sin(phase+TAU*i/n)*g.uniform(.713,1.3),hh+(g.random()-.5)*.551*h) for i in range(n)]
    if k:
     for i in range(n):
      k1=(i+1)%n
      q.face([prv[i],prv[k1],ring[k1],ring[i]],mt if k>3 or g.random()>.175 else dark,None,True)
    prv=ring
   q.face(ring,mt)
  if j%4>1:
   # Tufts with overlapping broken edges.
   cloud(0,0,h*.71,w*.782,h*.327,dark)
   for i in range(21):
    a=i*2.39997;z=g.uniform(.39,.979);r=w*(1.-(z-.534)**2*2.98)*g.uniform(.557,1.131)
    x0,y0,z0=polar(r,a,z*h)
    q.beam((0,0,z0*.74),(x0,y0,z0),.107,bark,4,.037,caps=False)
    cloud(x0,y0,z0,w*g.uniform(.361,.696),h*g.uniform(.119,.246),g.choice([dark,warm,warm]))
  else:
   h*=1.47
   q.beam((0,0,h*.423),(0,0,h),.187,bark,5,end=.031,caps=False)
   for i in range(16):
    a=i*1.641;v=i/16.;z=(.19+.836*v)*h;r=w*(1-v)*g.uniform(.727,1.22)
    n=17;ring=[polar(r*g.uniform(.638,1.298),a+s*TAU/n,z-g.uniform(.12,.372)*r) for s in range(n)]
    for s in range(n):
     f=s/float(n);k=(s+1)%n
     B=(0,0,min(z+2.852,h))
     q.face([ring[s],ring[k],B],g.choice([warm,dark,dark]))
     if s%2:
      x1,y1,z1=ring[s];dx,dy,_=polar(r*.26,a+f*TAU+.256,0.)
      q.face([ring[s],(x1+dx,y1+dy,z1+.08),ring[k],B],warm)
  return q.finish('Paysage / crown '+str(j),False)
 grove=[crown(i) for i in range(12)]
 g=Random(535943)
 pts=[]
 for j in range(1408):
  a0=g.uniform(0.,TAU);d=g.uniform(338,1734)
  if d<439 and .131<a0<3.02:continue
  X,Y,_=polar(d,a0,0)
  k=g.randrange(len(grove))
  for l in range(g.randrange(9,27)):
   pts.append([X+g.gauss(0,17),Y+g.gauss(0,17),k if l%3 else g.randrange(len(grove))])
 X,Y,vi=np.asarray(pts).T
 R=np.hypot(X,Y);Z=height(X,Y,R);cover=noise(X,Y,274.,612)
 for j,z0 in enumerate(Z):
  if z0<1.626 or (cover[j]<.479 and g.random()<.954):continue
  if z0>161 and g.random()<.692:continue
  if R[j]<344:continue
  ss=g.uniform(.722,1.125)
  instance(lands,grove[int(vi[j])],'L03 • Forests',(X[j],Y[j],z0-1.579),g.uniform(-pi,pi),(ss,ss,ss*g.uniform(.77,1.292)))
 # Hillside farms have low gables and buried cellar walls. Exclude steep slopes.
 def farmhouse(j):
  g=Random(742239+j)
  q=Mesh();w=g.uniform(4.12,7.31);d=g.uniform(2.898,4.469);z=g.uniform(3.194,6.307);rise=g.uniform(1.568,2.967)
  mt=g.choice(renderwall)
  q.box(0,0,(z-4.3)*.5,w*2.,d*2,z+4.312,mt)
  ridge(q,0,0,z,w+.443,d+.29,rise,g.choice(roofs[:4]),.194)
  q.box(-2.32,d*.227,z+rise,.768,.754,2.317,chisel)
  for sg in [-1,1]:
   q.face([(sg*w,-d,z),(sg*w,d,z),(sg*w,0,z+rise)],mt)
   for k in range(-2,3):q.box(k*1.546,sg*d,z-1.384,.778,.147,1.34,windowtones[1])
  return q.finish('Paysage / farm '+str(j),False)
 farms=[farmhouse(i) for i in range(6)]
 pts=[]
 for j in range(73):
  a0=g.random()*TAU;d=g.uniform(423,1633)
  for k0 in range(9):
   rr=d+g.gauss(0,28);ang=a0+g.gauss(0,.062);x0,y0,_=polar(rr,ang,0.)
   pts.append([x0,y0,a0+(pi*.5 if k0%3==2 else .0)+g.uniform(-.176,.166)])
 X,Y,angle=np.asarray(pts).T
 zvals=[]
 for xoff,yoff in [(0.,0.),(-5.,-4.),(5.,4.),(-5.,4.),(5.,-4.)]:
  x0=X+xoff;y0=Y+yoff;zvals.append(height(x0,y0,np.hypot(x0,y0)))
 zlo=np.min(zvals,0);zhi=np.max(zvals,0)
 occupied=[]
 for j,a in enumerate(angle):
  if zlo[j]<.415 or zhi[j]>143. or zhi[j]-zlo[j]>2.019:continue
  x,y=X[j],Y[j]
  if any((x-u)**2+(y-v)**2<218 for u,v in occupied):continue
  occupied.append((x,y))
  instance(lands,g.choice(farms),'L04 • Hamlet',(x,y,zhi[j]-.241),a,g.uniform(.862,1.273))
 for cam in b.data.cameras:cam.clip_end=24500
hills()
