"""Time in seconds, Z up. Animation is stored as native transform curves and
vertex poses, without drivers or Python handlers in the saved Blender file.
A contact interval travels exactly opposite to the body at walking velocity.
"""
S.render.fps=24;S.render.fps_base=1.;fps=24
S.frame_start=1;S.frame_end=int(os.getenv('DURATION',64))*fps;S.frame_set(1)
def smoothedge(a,b,x):
 f0=np.clip((x-a)/(b-a),0.,1.);return f0*f0*(3.-2.*f0)
def mesh_points(mesh):
 v=np.empty(len(mesh.vertices)*3,dtype=np.float32)
 mesh.vertices.foreach_get('co',v)
 return v.reshape(-1,3)
def curves(id):
 if id.animation_data is None or not id.animation_data.action:return []
 act=id.animation_data.action
 if hasattr(act,'layers'):
  return [fc for l in act.layers for s in l.strips for cb in s.channelbags for fc in cb.fcurves]
 return list(act.fcurves)
def set_keys(id,path,samples,cycle=False,index=-1,style='LINEAR'):
 # One allocation per channel, even for a long tracking shot.
 first=samples[0];owner=id
 if index<0:setattr(owner,path,first[1])
 else:getattr(owner,path)[index]=first[1]
 owner.keyframe_insert(data_path=path,index=index,frame=first[0])
 fs=next(c for c in curves(id) if c.data_path==path and (index==-1 or c.array_index==index))
 pts=fs.keyframe_points;pts.add(len(samples)-1)
 arr=np.asarray(samples,'f').ravel();pts.foreach_set('co',arr)
 for p in pts:
  p.interpolation=style
  if style=='BEZIER':p.handle_left_type='AUTO_CLAMPED';p.handle_right_type='AUTO_CLAMPED'
 fs.update()
 if cycle:fs.modifiers.new('CYCLES')
 return fs
def pose_cycle(o,pose,n,period,phase):
 basis=o.shape_key_add(name='Rest',from_mix=False)
 keys=o.data.shape_keys;keys.name='Cycle '+o.name;keys.use_relative=False
 v=mesh_points(o.data)
 # The first and last pose are identical. A periodically repeated evaluation
 # channel preserves sub-frame interpolation for the mechanical shutter.
 for j in range(n+1):
  a=TAU*((j%n)/n)
  target=pose(v,a)
  if not np.isfinite(target).all():raise ValueError('nonfinite pose '+o.name)
  rel=o.shape_key_add(name='Phase %02d'%j,from_mix=False)
  rel.interpolation='KEY_LINEAR'
  rel.data.foreach_set('co',np.ascontiguousarray(target,dtype='f').ravel())
 first=1.-period*fps*((phase/TAU)%1.)
 set_keys(keys,'eval_time',[(first,10.),(first+period*fps,(n+1)*10.)],True)
def attentive(ob,me,period,role,phase):
 # The blink is sampled at video cadence, the rest of the breathing cycle
 # has longer intervals. All the curves are ordinary editable Blender data.
 person=me['actor']
 ob.shape_key_add(name='Rest',from_mix=False)
 keys=me.shape_keys;keys.name='Listening / '+person;keys.use_relative=False
 p=.317+((sum(map(ord,person))+31)%19)/61.
 timeline=sorted(set([i/18 for i in range(19)]+[p+d/period for d in [-.064,-.023,.006,.036,.078,.138,.179]]))
 first=1.-period*fps*((phase/TAU)%1.);fkeys=[]
 for i,v in enumerate(timeline):
  tau=(v-p)*period
  blink=(.94*exp(-((tau-.013)/(.045 if tau<=.013 else .068))**2))
  target=anatomy.adult(person,(v%1.)*TAU,period,role=role,blink=blink)
  rel=ob.shape_key_add(name='Pause %02d'%i,from_mix=False);rel.interpolation='KEY_LINEAR'
  rel.data.foreach_set('co',np.ascontiguousarray(target,dtype='f').ravel())
  fkeys.append((first+period*fps*v,10.*(i+1)))
 set_keys(keys,'eval_time',fkeys,True)
def idle(V,a,profile):
 x,y,z=V.T;R=V.copy();X,Y,Z=R.T
 if profile=='bird':
  # A weight shift at the ankle precedes the neck movement.
  pulse=(.5+.5*cos(a-.35))**19+(.5+.5*cos(a-1.384))**29
  body=np.maximum(smoothedge(.104,.328,z),smoothedge(.138,.451,y))
  head=smoothedge(.432,.813,z)
  yaw=(.41*sin(a-.21)+.32*sin(a*3.+.41))*(1-min(pulse,1.))*head
  X[:]=np.cos(yaw)*x-np.sin(yaw)*(y+.271)
  Y[:]=-.271+np.sin(yaw)*x+np.cos(yaw)*(y+.271)
  y0=Y.copy();down=pulse*.746*head
  Y[:]=-.278+np.cos(down)*(y0+.278)-np.sin(down)*(z-.595)
  Z[:]=.595+np.sin(down)*(y0+.278)+np.cos(down)*(z-.595)
  y0=Y.copy();z0=Z.copy();rot=body*(.03*sin(a*4)+.052+.759*pulse)
  Y[:]=-.033+np.cos(rot)*(y0+.033)-np.sin(rot)*(z0-.163)
  Z[:]=.163+np.sin(rot)*(y0+.033)+np.cos(rot)*(z0-.163)
  Y-=head*.031*sin(a*5+.543)
  Z[:]=np.maximum(.0,Z)
  return R
 # Weight shifts, a short nod, the hands follow the rib cage.
 chest=smoothedge(.173,.77,z);head=smoothedge(.762,.877,z)
 rot=chest*(.058*cos(a)+.024*sin(3*a))+head*(.116*sin(a+.537)+.047*sin(2*a))
 X[:]=x*np.cos(rot)-y*np.sin(rot)+chest*.009*sin(a)
 Y[:]=x*np.sin(rot)+y*np.cos(rot)+.0032*sin(a*2-.3)*chest
 Z+=.0026*chest*cos(a*2)+head*(.017*sin(a)+.12*sin(a*2))*(y+.01)
 arm=smoothedge(.103,.156,np.abs(x))*smoothedge(.382,.496,z)*(1.-smoothedge(.622,.81,z))
 Y-=arm*smoothedge(.023,.076,x)*.046*(.5+.5*sin(2*a))**4
 Z+=arm*.0195*(.5+.5*sin(2*a))**4
 return R
def bring_to_life():
 # Loop the pose clock on shared idle geometry; separate the moving bodies
 # so their contacts remain in sync with each citizen's travel distance.
 R=Random(44);classes={}
 for ob in objects('C01')+objects('C02'):
  source=ob.data;ident=source.name;kind=source['movement'];bind=list(ob['bind']);role=ob['role']
  index=int(8*ob['offset']/TAU)%8 if role=='peck' else int(2*ob['offset']/TAU)%2
  tag=(ident,index,role)
  if role=='walk' or tag not in classes:
   me=source.copy();ob.data=me;me['prototype']=ident
   if role!='walk':classes[tag]=me
   if role=='walk':
    speed=ob['pace'];height=ob.scale.z
    period=height*(.599 if kind=='skirt' else .643)/abs(speed)
    ob['stride']=abs(speed)*period/height
    pose_cycle(ob,lambda p,a:anatomy.adult(me['actor'],a,period,ob['stride'],'walk'),28,period,ob['offset'])
    ob['beat']=period
   else:
    period=R.uniform(4.916,7.319) if role!='peck' else R.uniform(3.86,5.48)
    if 'actor' in me:attentive(ob,me,period,role,ob['offset'])
    else:pose_cycle(ob,lambda p,a:idle(p,a,kind),42 if kind=='bird' else 13,period,ob['offset'])
    ob['beat']=period
  else:ob.data=classes[tag]
  if role=='walk':
   x,y,z,yaw=bind;r=hypot(x,y);speed=ob['pace'];a=atan2(y,x)
   if 'roadwalk' in ob:
    for j,d in enumerate(ob['roadwalk']):
     if d:set_keys(ob,'location',[(1.,bind[j]),(S.frame_end+1.,bind[j]+d*speed*S.frame_end/fps)],False,j)
    continue
   tpoints=list(range(0,S.frame_end+9,8))
   for j,fn in enumerate([cos,sin]):
    set_keys(ob,'location',[(1+k,r*fn(a+speed*k/(r*fps))) for k in tpoints],False,j)
   set_keys(ob,'rotation_euler',[(1,yaw),(S.frame_end+1,yaw+speed*S.frame_end/(r*fps))],False,2)
bring_to_life()
# Wind-tossed botanical silhouettes and gently turning crystal cores.
def floatwork():
 for o in objects('T12'):
  init=o.rotation_euler.z;pos=o.location.z;phase=init*2.
  set_keys(o,'rotation_euler',[(1.,init),(S.frame_end+1.,init+S.frame_end*.234/fps)],False,2)
  set_keys(o,'location',[(1.+9*k,pos+.022*sin(phase+k*TAU/10)) for k in range(11)],True,2,'BEZIER')
 for material,node,rate in [(jet,'cascades',1.91),(water,'ripples',.417)]:
  nd=material.node_tree.nodes[node];w=nd.inputs['W']
  w.default_value=0;w.keyframe_insert(data_path='default_value',frame=1.)
  w.default_value=S.frame_end/fps*rate;w.keyframe_insert(data_path='default_value',frame=S.frame_end+1)
  for fc in curves(material.node_tree):
   for p in fc.keyframe_points:p.interpolation='LINEAR'
floatwork()
b.context.view_layer.update()

# 16:44:27.0 on the town clock at frame one. Its four dials are synchronized.
def civic_clock():
 strike=float(os.getenv('CHIME','33.0'))
 base=16.*3600.+45.*60.-strike
 S['civil_time']=base;S['quarter_strike']=strike
 for ob in objects('T13'):
  rate=ob['turns_per_day']*TAU/86400.
  a0=(base*rate)%TAU
  set_keys(ob,'rotation_euler',[(1.,a0),(S.frame_end+1.,a0+rate*S.frame_end/fps)],False,1)
 for ob in objects('T14'):
  # First impact at the quarter-hour, with a resisted bounce rather than
  # an uncontrolled pendulum. The striker only reaches the inner sound bow.
  events=[(1.,.0)]
  for i in range(3):
   t=strike+2.35*i
   for dt,a in [(-.73,0),(-.424,-.173),(-.216,.032),(-.074,.423),(.0,.529),(.084,.361),(.422,-.153),(.746,.068),(1.130,-.022),(1.459,.0)]:
    events.append((1.+(t+dt)*fps,a))
  set_keys(ob,'rotation_euler',events,False,1,'BEZIER')
civic_clock()
