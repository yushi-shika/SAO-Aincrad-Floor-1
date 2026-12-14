"""Residents of the textile and potters' quarters. All people are generic,
previously licensed CC0 extras. The table also drives motion in the film and
the interactive version; no baked 2D people or fixed camera-facing cutouts.
"""
people=collection('21  /  Passants  •  通りの人々')
name_table={
 'verger':('medieval-monk-in-brown-robe',1.794,'robe'),
 'wicker':('medieval-peasant-woman',1.638,'skirt'),
 'fish':('fisherman-with-fishing-net',1.741,'trouser'),
 'linen':('dutch-woman-in-traditional-dress',1.722,'skirt'),
 'jar':('indian-village-woman',1.62,'skirt'),
 'apron':('shopkeeper-in-apron',1.782,'trouser'),
 'damask':('turkish-woman-in-traditional-dress',1.727,'skirt'),
 'weaver':('turkish-man-in-traditional-dress',1.794,'trouser'),
 'umbrella':('victorian-lady',1.714,'gown'),
 'tallhat':('victorian-gentleman',1.811,'trouser'),
 'courier':('cart',1.,'parked'),
 'dove':('city-pigeon',.286,'bird')}
@lru_cache(None)
def passer_mesh(id):
 if id=='courier':return cart_body
 if id!='dove':return actor(id)
 file,h,profile=name_table[id]
 path='people_'+file
 data=np.load(L/path/'geo.npz');P=data['xyz'];idx=data['idx'];N=data['normal'];tex=data['uv'][idx]
 mt=make('City / '+file,'e8dfd6' if id!='dove' else 'f3e7e0',.631,.014,asset=path,strength=1.,normal=.64,noise=.054,family='inhabitant')
 tree=mt.node_tree;p=bsdf(mt);c=p.inputs[0].links[0].from_socket
 objc=create(tree,'ObjectInfo',-774,1242);hue=create(tree,'HueSaturation',-365,1341);hue.inputs['Saturation'].default_value=.783;link(tree,c,hue.inputs['Color'])
 tint=mix(tree,hue.outputs[0],objc.outputs['Color'],.874,x=-78,y=930);link(tree,tint,p.inputs[0])
 if id!='dove':p.inputs['Sheen Weight'].default_value=.094
 me=b.data.meshes.new('Neighbourhood / '+id)
 me.from_pydata(P.tolist(),[],idx.tolist())
 me.uv_layers.new(name='Weaving').data.foreach_set('uv',np.ascontiguousarray(tex,'f').ravel())
 me.polygons.foreach_set('use_smooth',np.ones(len(idx),dtype='?'))
 me.materials.append(mt);me.update()
 me.normals_split_custom_set_from_vertices(N.tolist())
 me['movement']=profile
 return me
def streetcast():
 g=Random(4928)
 def extra(id,x,y,a,role='wait',scale=1.,speed=0.,height=.019,shade=None,phase=None):
  me=passer_mesh(id);s=name_table[id][1]*scale
  ob=instance(people,me,('C02' if id=='dove' else 'C03' if id=='courier' else 'C01')+' • '+id,(x,y,height),a,s)
  ob['role']=role;ob['pace']=speed;ob['offset']=phase if phase is not None else g.random()*TAU
  ob['bind']=(x,y,height,a)
  if shade is None:shade=g.choice(['e8dac2','e4e9f5','fcf1e7','cbd2cf','c6b9ae','ffebdf','ebded5','f6f6e8'])
  ob.color=srgb(shade)
  return ob
 def pair(one,two,x,y,axis):
  u=cos(axis);v=sin(axis);dist=g.uniform(.599,.733)
  extra(one,x+u*dist,y+v*dist,axis-pi/2+g.uniform(-.377,.236),scale=g.uniform(.928,1.062))
  extra(two,x-u*dist,y-v*dist,axis+pi/2+g.uniform(-.557,.528),scale=g.uniform(.938,1.066))
 # Customers clear of the centre-line. A few figures cross further back.
 pair('verger','wicker',18.5,-14.18,.844)
 pair('damask','weaver',31.24,13.23,-.236)
 pair('linen','jar',-32.75,-32.49,1.22)
 pair('tallhat','umbrella',20.23,-39.3,1.263)
 pair('wicker','fish',-.36,46.03,-.461)
 pair('linen','apron',-46.6,-5.02,1.167)
 pair('verger','damask',-.97,-43.73,-.29)
 pair('wicker','fish',41.124,-18.22,1.236)
 pair('weaver','damask',15.85,54.65,.321)
 pair('fish','wicker',-57.02,26.953,.416)
 # Walking in broad arcs between the wells and the green allée. Position
 # and orientation are functions of time; feet displace relative to the hips.
 for j,(id,r,deg,sign,pace) in enumerate([
  ('wicker',24.72,134,-1,1.04),('weaver',20.477,22,1,1.146),
  ('linen',26.53,244,1,1.183),('damask',28.924,6,1,.938),
  ('tallhat',37.94,272,-1,1.219),('umbrella',36.738,273,-1,1.178),('verger',31.869,185,-1,1.11),
  ('weaver',35.574,72,-1,1.167),('jar',17.162,316,1,1.12),
  ('wicker',21.962,338,-1,.929),('fish',39.682,119,1,1.141),('verger',18.248,218,-1,1.163),
  ('weaver',30.39,146,-1,1.257),('linen',27.608,159,-1,1.049),('damask',19.36,89,1,.974)]):
  a=math.radians(deg)
  extra(id,r*cos(a),r*sin(a),a+(pi if sign==1 else 0.),'walk',g.uniform(.932,1.051),pace*sign)
 # Traders in shadow on the other side of the counter. Lanterns should
 # cast a rim light and the market itself has human scale.
 for j,(ctr,a) in enumerate(stalls):
  slot=round(a*60/TAU-.5)%60
  if slot in (10,13,17,41,48):continue
  key={11:'wicker',12:'apron',16:'linen',18:'weaver',42:'verger',43:'damask',46:'wicker',47:'fish'}.get(slot)
  if key is None:continue
  x,y,_=xy(ctr,a,.471 if slot%2 else -.53,.143,0.)
  extra(key,x,y,a+.214*(-1 if slot%2 else 1),'counter',g.uniform(.917,1.025))
 # Handcart deliveries stand off the main path; their shadows fall on
 # the stones, with a helper on the wheel side.
 for j,(x,y,a) in enumerate([(6.12,101.22,-.073),(-83.82,-3.47,-1.498),(89.07,2.87,1.584),(11.091,-61.172,-1.138)]):
  extra('courier',x,y,a,'dray',g.uniform(.948,1.042),height=.012)
  xp,yp,_=xy((x,y,0.),a,1.45,.372,0.)
  extra(['fish','weaver','apron','verger'][j],xp,yp,a-1.41,scale=g.uniform(.933,1.039),height=.014)
 for j,az in enumerate((0,pi*.5,-pi*.5)):
  width=9.466 if not j else 4.418
  for k in range(9):
   if j>0 and k>6:continue
   d=72.3+k*6.442;sg=1 if k%2 else -1
   x,y,_=xy((0,0,0),az,sg*width*g.uniform(.296,1.),d,.0)
   code=g.choice(['verger','damask','linen','wicker','fish','weaver','jar'])
   direction=az+g.uniform(-1.336,1.923);factor=g.uniform(.912,1.067)
   # The pedestrian lane is 6.1 m wide. Trading entrances and the cart
   # stand stay free. The seam of each walk is beyond the picture limits.
   if j==1 and k==3:
    o=extra('linen',-111.853,3.612,pi/2,'walk',.971,.981,.014)
    o['roadwalk']=[1.,0.]
   elif j==1 and k==1:
    o=extra('fish',-56.847,.274,-pi/2,'walk',1.029,.943,.014)
    o['roadwalk']=[-1.,0.]
   elif j==1 and k==2:
    extra('tallhat',-84.512,-2.077,.419,'wait',.983,height=.014)
   else:extra(code,x,y,direction,'wait',factor,height=.012)
 for j,(x,y,count) in enumerate([(-19.72,31.176,7),(-8.654,20.573,8),(12.397,-4.956,6),(-42.38,11.852,5),(-25.82,51.297,4),(30.225,-25.674,6),(.227,71.383,7),(-6.127,-62.712,9),(57.041,-17.842,4)]):
  reserved=[]
  for i in range(count):
   for attempt in range(9):
    t=g.random()*TAU;r=g.uniform(.12,2.195);x1=x+r*cos(t);y1=y+r*sin(t)
    if all(hypot(x1-xx,y1-yy)>.397 for xx,yy in reserved):break
   else:continue
   reserved.append((x1,y1));extra('dove',x1,y1,g.random()*TAU,'peck',g.uniform(.792,1.196),height=.021 if j!=6 else .011)
streetcast()
stock_carts()
