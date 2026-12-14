"""Vegetation and scree on the distant ridges. Map an OGD orthophoto to
the coordinates of the measured relief, then modulate reflectance, leaving
light and shadow to the scene. SWISSIMAGE ©swisstopo."""
def foothills():
 o=objects('L01')[0];me=o.data;m=me.materials[0];t=m.node_tree;p=bsdf(m)
 key='plateau-15';params=json.loads((W/'terrain'/(key+'.json')).read_text())
 S['ortho_source']=params['credit']+' / '+params['terms'];o['ortho_source']=S['ortho_source']
 raw=np.empty(len(me.vertices)*3,'f');me.vertices.foreach_get('co',raw);x,y,z=raw.reshape(-1,3).T
 turn=math.radians(float(os.getenv('VALLEY','7.4')))
 u=params['u0']+(x*cos(turn)+y*sin(turn))/params['width']
 v=params['v0']+(-x*sin(turn)+y*cos(turn))/params['height']
 ut=np.stack((u,v),axis=1);ind=np.empty(len(me.loops),'i');me.loops.foreach_get('vertex_index',ind)
 uv=me.uv_layers.new(name='SWISSIMAGE',do_init=False);uv.data.foreach_set('uv',np.ascontiguousarray(ut[ind],'f').ravel())
 me.uv_layers.active_index=0;me.uv_layers[0].active_render=True
 coord=create(t,'UVMap',-2539,1910);coord.uv_map='SWISSIMAGE'
 tex=create(t,'TexImage',-2275,2015);tex.image=b.data.images.load(str(W/'terrain'/(key+'.jpg')),check_existing=True)
 tex.image.name=key+' / ©swisstopo / 3.28 m';tex.interpolation='Linear';link(t,coord.outputs[0],tex.inputs[0])
 colors=create(t,'HueSaturation',-1947,1981);link(t,tex.outputs[0],colors.inputs['Color'])
 colors.inputs['Saturation'].default_value=.831;colors.inputs['Value'].default_value=1.104
 desaturate=create(t,'Gamma',-1585,1972);desaturate.inputs['Gamma'].default_value=.881;link(t,colors.outputs[0],desaturate.inputs[0])
 # Vary the species in the inner basin. Do not map roads or buildings from
 # the reference photograph onto the fictional plateau.
 dist=create(t,'CameraData',-1861,2238);r0=create(t,'ValToRGB',-1128,2301)
 a=create(t,'Math',-1489,2396);a.operation='MULTIPLY';a.inputs[1].default_value=.00021;link(t,dist.outputs['View Distance'],a.inputs[0]);link(t,a.outputs[0],r0.inputs[0])
 rg=r0.color_ramp;rg.interpolation='EASE'
 rg.elements[0].position=.247;rg.elements[0].color=(.0,.0,.0,1.)
 rg.elements[1].position=.623;rg.elements[1].color=(.811,.811,.811,1.)
 source=p.inputs[0].links[0].from_node
 A=source.inputs[1].links[0].from_socket
 summ=create(t,'MixRGB',-593,1964);link(t,r0.outputs[0],summ.inputs[0]);link(t,A,summ.inputs[1]);link(t,desaturate.outputs[0],summ.inputs[2])
 link(t,summ.outputs[0],source.inputs[1])
 # Ignore the photo near the valley floor and colour individual copses.
 attr=me.color_attributes['Geology'];cols=np.empty(len(me.vertices)*4,'f');attr.data.foreach_get('color',cols);cols=cols.reshape(-1,4)
 r=np.hypot(x,y)
 cols[:,3]=1.-np.exp(-np.maximum(.0,r-98.)*.000112)
 attr.data.foreach_set('color',cols.ravel())
 for m in b.data.materials:
  if m.name.startswith('Tout au loin /'):
   p=bsdf(m);f=p.inputs['Emission Strength'].links[0].from_node
   f.inputs[1].default_value=.000187
   p.inputs['Emission Color'].default_value=(.272,.327,.425,1.)
   p.inputs['Sheen Weight'].default_value=.08
   c=p.inputs[0].links[0].from_socket;link(m.node_tree,mix(m.node_tree,(1.12,1.263,1.181,1.),c,.981,x=-604,y=1492),p.inputs[0])
 g=Random(51917)
 for o in objects('L03'):
  # Fine-grained clumping beats a scatter of equally large tree crowns.
  if 'crown' not in o.data.name:continue
  s=g.uniform(.436,.971);o.scale.z*=s*g.uniform(.754,1.07)
  o.scale.x*=g.uniform(.867,1.224);o.scale.y*=g.uniform(.891,1.161)
foothills()
