"""Scanned botanical samples complemented with individually curved, veined petals."""
from functools import lru_cache
from random import Random
source_geometry={};asset_materials={}
@lru_cache(None)
def sample(asset,part='',style='botany'):
 key=asset+('_'+part if part else '')
 src=W/'assets'/asset/(asset+'.blend')
 with b.data.libraries.load(str(src),link=False) as (available,local):
  if key not in available.objects:raise KeyError((key,str(available.objects)[:260]))
  local.objects=[key]
 ob=local.objects[0];me=ob.data
 # The source libraries place their samples on a display grid. Bring one sample
 # back to a local origin, retain its original sculpted form, normals and UVs.
 tx=ob.matrix_basis.copy();tx.translation=Vector()
 me.transform(tx)
 xyz=np.empty(len(me.vertices)*3,dtype='f');me.vertices.foreach_get('co',xyz);xyz=xyz.reshape(-1,3);low=xyz.min(0);hi=xyz.max(0)
 orig=Vector(((low[0]+hi[0])*.5,(low[1]+hi[1])*.5,low[2]))
 if style=='botany':orig=Vector((0,0,0))
 elif style=='compound':orig=Vector((0,0,0))
 me.transform(Matrix.Translation(-orig))
 idx=asset
 if asset not in asset_materials:
  leaf=style=='botany';clay=style in ('ceramic','fruit');brz=asset.startswith('brass');basket=asset.startswith('wicker')
  mt=make('Scan • '+asset,'ffffff' if not leaf else 'fffaed',.37 if clay else .61,.66 if brz else .0,asset=asset,
   family=style,normal=.87,coat=.32 if clay else .02,translucent=.23 if leaf else 0)
  if style=='fruit':
   bs=next(n for n in mt.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
   bs.inputs['Subsurface Weight'].default_value=.032;bs.inputs['Subsurface Scale'].default_value=.002
  asset_materials[asset]=mt
 me.materials.clear();me.materials.append(asset_materials[asset])
 me.name='Library / '+key;me['ph']=asset
 if style!='botany':
  me.polygons.foreach_set('use_smooth',np.ones(len(me.polygons),dtype='?'))
 me.update()
 b.data.objects.remove(ob,do_unlink=True)
 source_geometry[key]=[round(float(k),4) for k in (hi-low)]
 return me
def rgb_leaf(name,hx,mode='leaf',amount=.27):
 m=make(name,hx,.48,family=mode,translucent=amount,coat=.11 if mode=='leaf' else .034)
 t=m.node_tree;p=next(n for n in t.nodes if n.type=='BSDF_PRINCIPLED');tr=next(n for n in t.nodes if n.type=='BSDF_TRANSLUCENT')
 co=create(t,'TexCoord',-1800,160);split=create(t,'SeparateXYZ',-1470,200);link(t,co.outputs['UV'],split.inputs[0])
 r=create(t,'ValToRGB',-1220,357);cr=r.color_ramp;cr.elements[0].position=.075;cr.elements[0].color=(.66,.335,.236,1) if mode=='petal' else (.64,.57,.46,1)
 cr.elements[1].position=.84;cr.elements[1].color=(1.1,1.08,1.015,1);link(t,split.outputs[1],r.inputs[0])
 base=mix(t,srgb(hx),r.outputs[0],.86,x=-850,y=460)
 mapping=create(t,'VectorMath',-1470,-243);mapping.operation='MULTIPLY';mapping.inputs[1].default_value=(24,3,1);link(t,co.outputs['UV'],mapping.inputs[0])
 nv=create(t,'TexNoise',-1170,-224);link(t,mapping.outputs[0],nv.inputs[0]);nv.inputs['Scale'].default_value=2.2;nv.inputs['Detail'].default_value=4.7
 colour=mix(t,base,nv.outputs[0],.42,x=-498,y=480)
 link(t,colour,p.inputs[0]);link(t,colour,tr.inputs[0])
 if mode=='petal':
  # Fan-shaped veins follow the UV direction of the curled lamina.
  w=create(t,'VectorMath',-1250,-782);w.operation='MULTIPLY';w.inputs[1].default_value=(64,4.6,1)
  link(t,co.outputs['UV'],w.inputs[0])
  r=create(t,'TexNoise',-915,-781);link(t,w.outputs[0],r.inputs[0]);r.inputs['Scale'].default_value=1.17;r.inputs['Detail'].default_value=6.1;r.inputs['Roughness'].default_value=.63
  a=create(t,'ValToRGB',-606,-790);link(t,r.outputs[0],a.inputs[0]);a.color_ramp.elements[0].position=.29;a.color_ramp.elements[0].color=(.52,.441,.42,1);a.color_ramp.elements[1].position=.79;a.color_ramp.elements[1].color=(1.49,1.53,1.48,1)
  fine=mix(t,colour,a.outputs[0],.391,x=-193,y=-774)
  link(t,fine,p.inputs[0]);link(t,fine,tr.inputs[0]);p.inputs['Sheen Weight'].default_value=.15
  p.inputs['Sheen Roughness'].default_value=.665;p.inputs['Roughness'].default_value=.536
  p.inputs['Specular IOR Level'].default_value=.242
  p.inputs['Subsurface Weight'].default_value=.082;p.inputs['Subsurface Scale'].default_value=.000472
  p.inputs['Coat Roughness'].default_value=.292
  ridges=nv.outputs[0]
 else:
  # Lateral veins run from the midrib to the tips of the serrations.
  def arithmetic(op,a,b0,x,y):
   n=create(t,'Math',x,y);n.operation=op
   for j,z in enumerate([a,b0]):
    if isinstance(z,(float,int)):n.inputs[j].default_value=z
    else:link(t,z,n.inputs[j])
   return n.outputs[0]
  U=arithmetic('SUBTRACT',split.outputs[0],.5,-1189,-1388)
  A=arithmetic('ABSOLUTE',U,.0,-917,-1388)
  B=arithmetic('MULTIPLY',A,.348,-627,-1388)
  V=arithmetic('SUBTRACT',split.outputs[1],B,-368,-1388)
  primary=arithmetic('MULTIPLY',V,51.,-77,-1388)
  waves=arithmetic('ADD',primary,nv.outputs[0],182,-1388)
  veins=arithmetic('POWER',arithmetic('ABSOLUTE',arithmetic('SINE',waves,0.,431,-1388),0.,613,-1388),24.,824,-1388)
  nt=arithmetic('MULTIPLY',veins,.328,1054,-1388)
  ridges=arithmetic('ADD',nv.outputs[0],nt,1247,-1388)
  tinting=arithmetic('MULTIPLY',veins,.157,1032,-1648)
  lightness=arithmetic('ADD',tinting,.877,1266,-1648)
  fine=mix(t,colour,lightness,.877,x=-381,y=1218);link(t,fine,p.inputs[0]);link(t,fine,tr.inputs[0])
  p.inputs['Roughness'].default_value=.476;p.inputs['Coat Roughness'].default_value=.263
 u=create(t,'Bump',-473,-168);u.inputs['Strength'].default_value=.214;u.inputs['Distance'].default_value=.00026;link(t,ridges,u.inputs['Height']);link(t,u.outputs[0],p.inputs['Normal'])
 # The UV layout follows the radial petal veins and the midrib, rather
 # than swimming over a deforming stem in world space.
 tissue=textured(t,L/'lamina'/(mode+'_tone.png'),-2930,1561,True)
 maps=textured(t,L/'lamina'/(mode+'_micro.png'),-2941,963,True)
 channels=create(t,'SeparateXYZ',-2420,816);link(t,maps,channels.inputs[0])
 amplify=create(t,'VectorMath',-2512,1470);amplify.operation='SCALE'
 amplify.inputs['Scale'].default_value=1.387 if mode=='petal' else 1.52
 link(t,tissue,amplify.inputs[0])
 living=mix(t,fine,amplify.outputs[0],.91,x=-1726,y=1412)
 link(t,living,p.inputs[0]);link(t,living,tr.inputs[0])
 bump=create(t,'Bump',-1720,904)
 bump.inputs['Strength'].default_value=.468 if mode=='petal' else .647
 bump.inputs['Distance'].default_value=.000167 if mode=='petal' else .000526
 link(t,u.outputs[0],bump.inputs['Normal']);link(t,channels.outputs[0],bump.inputs['Height'])
 link(t,bump.outputs[0],p.inputs['Normal']);link(t,bump.outputs[0],tr.inputs['Normal'])
 link(t,channels.outputs[1],p.inputs['Roughness'])
 if mode=='leaf':
  p.inputs['Coat Weight'].default_value=.161;p.inputs['Coat Roughness'].default_value=.341
  p.inputs['Specular IOR Level'].default_value=.355
 else:
  p.inputs['Sheen Weight'].default_value=.113;p.inputs['Coat Weight'].default_value=.024
 return m
foliage=[rgb_leaf('Botany • leaf '+str(i),v) for i,v in enumerate(['30472c','416039','536e37','788e3d','98a641','596429','2e543d','63794c'])]
petal=[rgb_leaf('Botany • satin '+str(i),v,'petal',.35) for i,v in enumerate(['942c31','c83938','eb6d61','f4b695','fff0d4','f6dfae','c9426b','eb7896','fdac67','e88839','ffeedb','f6f3dc','865987','cb93c7'])]
stem=make('Botany • stem','586531',.62,noise=.31,family='stem')
pollen=make('Botany • pollen','f4b443',.69,noise=.3,family='pollen')
pistil=make('Botany • anther','b85b1f',.67,noise=.23,family='pollen')
def rib(me,path,mat,uCount=6,vCount=6,reverse=False):
 prev=[]
 for i in range(vCount+1):
  v=i/vCount;row=[tuple(path(j/uCount*2.-1.,v)) for j in range(uCount+1)]
  if i:
   for j in range(uCount):
    p,q=j/uCount,(j+1)/uCount
    points=[prev[j],prev[j+1],row[j+1],row[j]]
    uvs=[(p,v-1/vCount),(q,v-1/vCount),(q,v),(p,v)]
    if reverse:points.reverse();uvs.reverse()
    me.face(points,mat,uvs,True)
  prev=row
def leaf(me,base,a,span,end,w,mt,curve=.026,roll=.0,count=6):
 pos=Vector(base);cx=Vector((cos(a),sin(a),0));cy=Vector((-sin(a),cos(a),0))
 phase=cos(w*417.12+span*35.3+a)*4.519
 serrated=count>=8;near=count>=10;vine=count==14
 def point(u,v):
  vein=2*pi*(v*(13.117+sin(phase))+phase*.19+.05*sin(v*19.4)+(.39 if u<0 else 0))
  teeth=.044*sin(vein)+.028*sin(2*vein-.86)-.008*cos(vein*3.)
  width=(.0055+sin(pi*(v**.908))**.752)*w
  wrap=.049*sin(v*17.73+phase+u)+.023*cos(v*29.3-u)+.083*sin(v*5.47+phase)*u
  if vine:
   # Palmate shape with smaller lateral lobes and deep sinuses.
   h=v+.017*sin(phase+u)+.013*abs(u)
   wrap+=.24*cos(h*14.68+pi)-.39*exp(-((h-.314)/.042)**2)-.36*exp(-((h-.638)/.038)**2)
   width*=1.114-.41*(v-.46)
  width*=1.+wrap+(teeth*(1.187 if near else 1.) if serrated else 0.)*abs(u)**2.75
  x=span*v+.105*width*u*u*(.83-v)+.03*u*width*sin(phase)
  y=u*width+roll*v*v+.049*width*sin(5.87*v+phase)
  h=(end*v+curve*sin(pi*v)+width*(u*(.223*sin(v*5.72+phase)+.303*sin(phase*.798))-.317*abs(u)**.873))
  h+=width*(u**2*(.13*sin(v*8.71+a)+.066*sin(v*25.116+u+phase)+.03*sin(33.127*v+phase))+.029*u*sin(vein-.84*u))
  return pos+cx*x+cy*y+zaxis*h
 cols,rows=(12,70) if near else (6,21) if count>7 else (4,9) if count>5 else (4,7) if count>3 else (2,3)
 rib(me,point,mt,cols,rows,True)
 if count>5:
  cuts=10 if near else 4
  prev=point(0,0)+zaxis*.00012
  for j in range(cuts):
   b0=(j+1)*.929/cuts
   tip=point(0,b0)+zaxis*.00012
   me.beam(prev,tip,.00049-.000341*j/cuts,foliage[3],6 if near else 4,.00049-.000341*(j+1)/cuts,False)
   prev=tip
 if near:
  g=Random(int(3807.*(phase+7)))
  if g.random()<.64:
   for j in range(g.randint(3,11)):
    u=g.uniform(-.867,.852);v=g.uniform(.122,.854);d=g.uniform(.000196,.001364)
    c=point(u,v)
    n=(point(u,v+.003)-c).cross(point(u+.003,v)-c).normalized()
    dew_lens(me,c,n,d*(1.395 if not j else .87),phase)
rain=make('Botany • droplets','d2e4e0',.064,.0,coat=.91,family='dew')
raindrop=next(n for n in rain.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
raindrop.inputs['Transmission Weight'].default_value=.975;raindrop.inputs['IOR'].default_value=1.333
raindrop.inputs['Coat Roughness'].default_value=.052;raindrop.inputs['Coat Weight'].default_value=.241
raindrop.inputs['Base Color'].default_value=(.9989,.9988,.9984,1.)
raindrop.inputs['Roughness'].default_value=.0318
def dew_lens(q,centre,normal,r,angle):
 # Circular cap with a flattened base and steeper contact angle downhill.
 e=normal.orthogonal().normalized();f=normal.cross(e);n=10 if r>.0013 else 7
 for step,(fr,h) in enumerate(((.773,-.128),(1.,.027),(.959,.388),(.784,.691),(.447,.919),(.068,1.011))):
  ring=[]
  for j in range(n):
   t=j*TAU/n
   ring.append(centre+r*(e*(1.124*fr*cos(t)+.197*h)+f*(fr*sin(t))+normal*(h-.074*fr*cos(t+angle))))
  if step:
   for j in range(n):
    k=(j+1)%n
    q.face([prev[j],prev[k],ring[k],ring[j]],rain,smooth=True)
  else:q.face(ring[::-1],rain,smooth=True)
  prev=ring
 q.face(ring,rain,smooth=True)
def rose(index,col,detail=False):
 g=Random(737+index*17);q=Mesh();h=g.uniform(.35,.48);z=Vector((g.uniform(-.05,.05),g.uniform(-.05,.05),h))
 control=Vector((g.uniform(-.072,.072),g.uniform(-.072,.072),.4*h))
 def stempt(t):return 2*(1-t)*t*control+t*t*z
 if detail:
  # A continuous taper keeps the damp stem from flashing on a cut.
  for k in range(32):
   t=.999*k/31.;r=.00333-.00156*t+.000096*sin(61*t)
   dir0=(stempt(t+.0004)-stempt(t)).normalized()
   a0=dir0.cross(Vector((0.,1.,0))).normalized();b0=dir0.cross(a0)
   ring=[stempt(t)+r*(cos(TAU*j/17)*a0+sin(TAU*j/17)*b0) for j in range(17)]
   if k:
    for m in range(17):q.face([prev[m],prev[(m+1)%17],ring[(m+1)%17],ring[m]],stem,smooth=True)
   prev=ring
  for m in range(12):
   a=m*2.399;t=.191+.059*m
   p=stempt(t);d=Vector(polar(1.,a,0.))
   q.beam(p+d*.002,p+d*.00436+zaxis*.00053,.00161,foliage[5],6,.00129)
   q.beam(p+d*.00436+zaxis*.00053,p+d*.00714-zaxis*.0018,.0013,foliage[5],6,.00013)
 else:
  for j in range(8):q.beam(stempt(j/8),stempt((j+1)/8),.0036-.0002*j,stem,6,caps=False)
 for j in range(7):
  a=j*2.4+index;v=.18+j*.086;p=stempt(v)
  c=p+Vector(polar(g.uniform(.046,.086),a,g.uniform(.023,.06)))
  q.beam(p,c,.0018,stem,4,.0008)
  for u in (-1,0,1):
   leaf(q,p.lerp(c,1 if not u else .57),a+1.1*u,g.uniform(.039,.076),g.uniform(-.043,.021),g.uniform(.013,.026),g.choice(foliage[:5]),.017,.007*u,12 if detail else 9)
 # A naturally cupped, spiral phyllotaxis. Radius and angle vary independently
 # along the petal, including a curled tip, scallops and a small central notch.
 axis=Vector((g.uniform(-.69,.69),g.uniform(-.77,.77),1.)).normalized()
 right=axis.orthogonal().normalized();up=axis.cross(right);q.orb(*z,.015,foliage[1],9,1.14)
 def frame(a):return (right*cos(a)+up*sin(a),-right*sin(a)+up*cos(a))
 for i in range(6):
  a=TAU*i/6;v,w=frame(a)
  def calyx(u,t):return z+v*.048*t+w*u*.008*sin(pi*t)+axis*(-.019+.014*sin(4*t)-.012*t)
  rib(q,calyx,foliage[2],3,5)
 openness=[1.,.855,.962,1.07,.746,.903][index%6]
 rose_size=g.uniform(.857,1.087)
 profiles=[(6,.069,.024,.0091,.59),(5,.061,.031,.0093,.79),(5,.05,.04,.0103,.83),(5,.037,.047,.006,.964),(4,.025,.049,.0042,1.02),(4,.017,.046,.0024,1.177),(3,.009,.039,.001,1.52)]
 for layer,(cnt,radius,height,droop,width) in enumerate(profiles):
  for j in range(cnt):
   angle=(j+.418*layer)*TAU/cnt+g.uniform(-.153,.149)
   radius1=radius*g.uniform(.931,1.039)*openness
   height1=height*g.uniform(.926,1.058)+(.995-openness)*.034
   w=width*g.uniform(.917,1.136)
   displace=g.uniform(-.105,.121);curl=g.uniform(.809,1.321);ridge=g.uniform(.00036,.0012)
   echo=g.uniform(0,TAU);lower=g.uniform(-.002,.003);notch=g.uniform(.0,.064)
   def point(u,t):
    # Round the silhouette by shortening the outer edge. Each side grows
    # past one neighbour and underneath the other, as in a real opened bud.
    edge=1.-.232*abs(u)**2.487-.081*abs(u)**7-notch*exp(-44*(u-displace)**2)
    edge+=.0163*sin(7.41*u+echo)+.008*cos(17.31*u+echo)+.003*cos(44.*u+angle)
    v=t*edge;phi=angle+(w*u+.026*sin(6*u+angle))*(.43+.57*sin(pi*v*.637)**.577)-.48*(1-v)+displace*v
    rr=.002+radius1*(.247*v+.7*sin(1.411*v)+.041*sin(5.23*v))
    rr+=.22*radius1*u*v+droop*curl*v**5+ridge*v**2*sin(7*u+echo-v)
    rr-=.132*radius1*(layer/6.)*v**3
    Z=-.006+(height1+.01)*(sin(v*1.457)**.763)+.0044*sin(3.158*v)
    Z-=droop*(curl+.38*u)*v**5
    Z+=.0027*u*sin(v*2.7)+.00346*abs(u)**2.4*v+.0015*cos(6.2*u+angle-v)*v*v
    Z+=v**4*(.00152*sin(u*9.+echo)+.00056*sin(u*24.4+angle))+.00021*sin(25*u+echo)*t
    if detail:
     Z+=v**3.9*(.000091*sin(u*77.+echo+v)+.000244*sin(u*41.671+echo-.748*v)+.000086*sin(67.71*u-.81*v+angle))
     rr+=.000272*sin(26.6*u+v*5.7+angle)*t**1.4+.000127*sin(56.9*u-1.12*v+echo)*t
     Z-=.00094*exp(-84.*(u-.42+.37*sin(angle))**2)*t**7
    sway=right*cos(phi)+up*sin(phi)
    return z+axis*(Z+lower)*rose_size+sway*(rr*rose_size)
   ix=0 if layer>=4 else 1 if layer>=2 else min(len(col)-1,g.choice([1,2,2,2,3]))
   colour=petal[col[ix]]
   if detail:
    rib(q,point,colour,62 if layer<4 else 41,24 if layer<4 else 17,True)
   else:rib(q,point,colour,19 if layer<4 else 13,11 if layer<4 else 9,True)
   # Beads sit on the tangent surface. A small lens, not a white dot.
   if layer<4 and g.random()<.647:
    for j0 in range(g.randint(2,7)):
     u0=g.uniform(-.697,.742);v0=g.uniform(.582,.949)
     c=point(u0,v0)
     n0=(point(u0+.01,v0)-c).cross(point(u0,v0+.01)-c).normalized()
     d=g.uniform(.000288,.001528)*(1.47 if j0==0 else .901)
     dew_lens(q,c,-n0,d*(1.276 if detail else 1.),angle)
   if detail and layer<=2:
    dew_rng=Random(7101+index*121+layer*37+j)
    for k in range(dew_rng.choice([3,6,9])):
     u=dew_rng.uniform(-.828,.856);v=dew_rng.uniform(.436,.988)
     p=point(u,v);d=dew_rng.uniform(.000193,.000894)
     n=(point(u,v+.004)-p).cross(point(u+.004,v)-p).normalized()
     dew_lens(q,p,n,d,angle)
 for j in range(19):
  a=2.4*j;v,w=frame(a);c=z+v*g.uniform(.0005,.007)+axis*g.uniform(.024,.036)
  q.beam(z+axis*.012,c,.00031,pollen,4,caps=False);q.orb(*c,.00067,pistil if j%3 else pollen,4)
 me=q.finish('Flora / Rosa '+str(index));me['centre']=list(z+axis*.032);me['axis']=list(axis);return me
rose_palette=([0,1,1,2],[1,2,2,3],[5,4,11],[6,7,3],[9,8,5],[12,13,7])
roses=[rose(i,col) for i,col in enumerate(rose_palette)]
def spike(index,detail=False):
 q=Mesh();g=Random(index+5888);h=g.uniform(.51,.746);bend=g.uniform(.052,.148)
 def p(v):return Vector((bend*v**2,sin(v*3)*.032,v*h))
 for i in range(15):q.beam(p(i/15),p((i+1)/15),.00374-i*.000194,stem,7,caps=False)
 for j in range(14):
  a=j*2.4;v=.082+j*.028
  leaf(q,p(v),a,.12-j*.005,g.uniform(.019,.091),.017,foliage[g.choice([1,2,7])],.035,.017*sin(a),11 if detail else 6)
 # Hollow, flared corollas curve down the stem. Upper flowers are unopened.
 aidx=[12,13,7,4,11];main=petal[aidx[index]];lower=petal[aidx[index+1]]
 for i in range(25):
  a=i*2.399+.23*g.random();v=.394+i*.0241;z0=p(v);scale=g.uniform(.854,1.193)*(1.1-.738*(i/24)**3)
  side=Vector(polar(1.,a,0));broad=Vector(polar(1.,a+pi*.5,0))
  start=z0+side*(.022*scale)+zaxis*.009
  q.beam(z0,start,.00167,stem,5,caps=False)
  if i>=21:
   q.orb(*start,.014*scale,main,8,1.4)
   continue
  r=g.uniform(.015,.022);tilt=-.4+.574*(i/24)**2
  for j in range(4):leaf(q,start,a+sin(j*pi/2)*.67,.012,.013*cos(j*pi/2),.005,foliage[1],.004,count=3)
  def bell(u,t):
   phi=u*pi;edge=t*(1.-.047*cos(phi*5)-.083*cos(phi)-.012*sin(9*phi+v))
   R=(.004+.816*r*sin(edge*1.684)+.165*r*edge**4+.002*sin(5*phi+v)*edge**2)*scale
   Z=scale*(.01*sin(pi*edge)+tilt*.055*edge)+R*cos(phi)
   return start+side*(.059*edge*scale)+broad*(R*sin(phi))+zaxis*Z
  rib(q,bell,main if i%3 else lower,38 if detail else 19,18 if detail else 7)
  for j in range(5):
   t=j*TAU/5
   c=bell(t/pi-1.,.857)
   q.orb(*c,.0013,pistil,4)
  for k in (0,1):
   c=bell((k-.5)*.081,.795)
   q.beam(start,c,.00054,pollen,4,caps=False)
 return q.finish('Flora / foxgloves '+str(index))
spires=[spike(i) for i in [0,1,3]]
