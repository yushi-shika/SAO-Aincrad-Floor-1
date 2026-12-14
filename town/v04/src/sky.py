"""Match the sun to a measured environment. Keep the disc visible in the sky;
the sun lamp samples the small bright solid angle more reliably on diffuse hits.
"""
def envnum(k,val):return float(os.getenv(k,str(val)))
def sky_scene():
 key=os.getenv('SKY','table_mountain_1');size=os.getenv('RES','4k')
 data=json.loads((W/'skies'/f'{key}_{size}.json').read_text())
 az=math.radians(envnum('AZ',-49.5));alt=math.radians(envnum('SUN',20))
 direction=Vector((cos(az)*cos(alt),sin(az)*cos(alt),sin(alt)))
 original_az,original_alt=map(math.radians,data['direction'])
 adjust=alt-original_alt
 rotation=Quaternion(zaxis,original_az)@Quaternion((0,1,0),adjust)@Quaternion(zaxis,-az)
 S['solar']=list(direction);S['atmosphere']=key;S['sky_rotation']=list(rotation)
 w=S.world;w.name='Break in the cloud / '+key
 t=w.node_tree;t.nodes.clear()
 co=create(t,'TexCoord',-1920,565);mp=create(t,'Mapping',-1580,564)
 mp.inputs['Rotation'].default_value=rotation.to_euler()
 link(t,co.outputs['Generated'],mp.inputs['Vector'])
 r=create(t,'TexEnvironment',-1200,570)
 path=W/'skies'/f'{key}_{size}.hdr';r.image=b.data.images.load(str(path),check_existing=True);link(t,mp.outputs[0],r.inputs[0])
 r.interpolation='Linear'
 sat=create(t,'HueSaturation',-910,671);sat.inputs['Saturation'].default_value=envnum('SAT',.908);link(t,r.outputs[0],sat.inputs['Color'])
 cap=create(t,'VectorMath',-593,466);cap.operation='MINIMUM';cap.inputs[1].default_value=(data['radiance'][1]*22.,)*3
 link(t,sat.outputs[0],cap.inputs[0])
 # Sun and sky remain one radiometric exposure, without a second bright point for indirect bounces.
 rays=create(t,'LightPath',-906,1303)
 ratio=envnum('SKYPOWER',.248)/data['radiance'][1]
 mixsky=create(t,'MixRGB',-260,811);link(t,rays.outputs['Is Camera Ray'],mixsky.inputs[0])
 link(t,cap.outputs[0],mixsky.inputs[1]);link(t,sat.outputs[0],mixsky.inputs[2])
 bg=create(t,'Background',79,678);bg.inputs[1].default_value=ratio;link(t,mixsky.outputs[0],bg.inputs[0])
 out=create(t,'OutputWorld',390,675);link(t,bg.outputs[0],out.inputs['Surface'])
 sk=b.data.objects.get('17.00   |   Sun');sk.rotation_euler=(-direction).to_track_quat('-Z','Y').to_euler()
 sk.data.color=(1.,envnum('SUN_G',.787),envnum('SUN_B',.591));sk.data.energy=envnum('POWER',4.6);sk.data.angle=math.radians(envnum('DIAMETER',1.48));sk.name='Solar / '+key
 S['sky_strength']=ratio;S['sun_energy']=float(sk.data.energy)
 S.view_settings.look=os.getenv('LOOK','AgX - Medium High Contrast');S.view_settings.exposure=envnum('EV',.36)
 S.cycles.sample_clamp_indirect=4.5;S.cycles.sample_clamp_direct=49
 S.cycles.max_bounces=11;S.cycles.diffuse_bounces=3;S.cycles.glossy_bounces=3;S.cycles.transparent_max_bounces=18;S.cycles.transmission_bounces=10
 S.cycles.caustics_refractive=False;S.cycles.caustics_reflective=False;S.cycles.blur_glossy=.52
 S.render.dither_intensity=.97
 c=S.compositing_node_group;c.name='Haze / range and halation'
 w.mist_settings.start=7.;w.mist_settings.depth=envnum('FADE',365)
 for node in c.nodes:
  if node.type=='MATH' and node.operation=='MULTIPLY':node.inputs[1].default_value=envnum('HAZE',.524)
  if node.type=='MIX':node.inputs[7].default_value=(.234,.279,.342,1.)
  if node.type=='GLARE':
   for k,v in [('Strength',.168),('Threshold',1.717),('Size',.641)]:node.inputs[k].default_value=v
 S['fog_start']=w.mist_settings.start;S['fog_end']=w.mist_settings.depth
sky_scene()
# Lamp windows, reflectors and less saturated practical lighting.
delete_faces('A06',lambda p,n:n=='Filament')
tips=Mesh();tips.lathe(0,0,[(3.925,.009),(3.976,.039),(4.031,.055),(4.104,.074)],copper,12)
tip=tips.finish('Pendant / acorn')
for j,(pt,a) in enumerate(positions('A06')):instance(facade,tip,'A10 • Finial',pt,a,limit=39)
for o in list(S.objects):
 if o.type!='LIGHT':continue
 l=o.data;id=l.name
 if id.startswith('Shop • suspended'):
  o.location.z=3.01;l.energy*=1.36
 if id.startswith('Shop • desk'):l.energy*=1.12
 if id.startswith('Arcade • pools'):
  l.color=(1.,.677,.423);l.energy*=.48+.72*(.5+.5*sin(31*o.location.y))
 if id.startswith('Walk •'):l.color=(1.,.681,.428);l.energy*=.66
 if id.startswith('Market'):l.color=(1.,.745,.519);l.energy*=.778
 if id.startswith('Crystal'):l.energy=21;l.color=(.539,.819,1.)
 if id.startswith('Campanile •') or id.startswith('Belfry'):l.energy*=.146;l.color=(1.,.66,.413)
 if id.startswith('Garden •'):l.energy*=.82
for name,val in [('Honey glass',2.28),('Ivory glass',1.68),('Luminous aqua',.26),('Glazing • 0',.08),('M14 • Beeswax glass',2.79)]:
 m=b.data.materials.get(name)
 if m:
  p=bsdf(m);p.inputs['Emission Strength'].default_value=val
  if name not in ['Luminous aqua']:p.inputs['Emission Color'].default_value=srgb('ffcf93')
