"""Re-light the packed set or a production shot in the linear domain."""
import bpy as b,os,json,math
from pathlib import Path
from mathutils import Quaternion,Vector
S=b.context.scene;W=Path(__file__).resolve().parents[3]/'work/v4'
def num(k,z):return float(os.environ.get(k,z))
def revision():
 world=S.world;t=world.node_tree
 key=os.getenv('SKY',S['atmosphere']);size=os.getenv('RES','4k')
 data=json.loads((W/'skies'/f'{key}_{size}.json').read_text())
 az=math.radians(num('AZ',26.934));alt=math.radians(num('SUN',22.7))
 direction=Vector((math.cos(az)*math.cos(alt),math.sin(az)*math.cos(alt),math.sin(alt)))
 original_az,original_alt=map(math.radians,data['direction'])
 adjust=alt-original_alt
 rotation=Quaternion((0,0,1),original_az)@Quaternion((0,1,0),adjust)@Quaternion((0,0,1),-az)
 S['solar']=list(direction);S['atmosphere']=key;S['sky_rotation']=list(rotation)
 world.name='Open sky / '+key
 ratio=num('SKYPOWER',.369)/data['radiance'][1]
 for n in t.nodes:
  if n.type=='MAPPING':n.inputs['Rotation'].default_value=rotation.to_euler()
  if n.type=='TEX_ENVIRONMENT':
   path=W/'skies'/f'{key}_{size}.hdr'
   if n.image.name!=path.name:n.image=b.data.images.load(str(path),check_existing=True)
  if n.type=='HUE_SAT':n.inputs['Saturation'].default_value=num('SAT',.985)
  if n.type=='VECT_MATH' and n.operation=='MINIMUM':n.inputs[1].default_value=(data['radiance'][1]*22.,)*3
  if n.type=='BACKGROUND':n.inputs[1].default_value=ratio
 ob=next(o for o in S.objects if o.type=='LIGHT' and o.data.type=='SUN')
 ob.name='Solar / '+key;ob.rotation_euler=(-direction).to_track_quat('-Z','Y').to_euler()
 ob.data.color=(1.,num('SUN_G',.795),num('SUN_B',.596));ob.data.energy=num('POWER',4.533);ob.data.angle=math.radians(num('DIAMETER',1.052))
 S['sky_strength']=ratio;S['sun_energy']=float(ob.data.energy)
 S.view_settings.look=os.getenv('LOOK','None');S.view_settings.exposure=num('EV',.24)
 if os.getenv('WHITE'):
  S.view_settings.use_white_balance=True;S.view_settings.white_balance_temperature=num('WHITE',6200)
 for n in S.compositing_node_group.nodes:
  if n.type=='GLARE':n.inputs['Strength'].default_value=num('BLOOM',.114);n.inputs['Threshold'].default_value=num('CUTOFF',1.91)
 print('Lighting',key,'alt',round(alt*180/math.pi,2),'angle',round(az*180/math.pi,2),'ev',S.view_settings.exposure,flush=True)
revision()
