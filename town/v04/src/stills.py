"""Camera and render test runner for stock Blender and Angelo."""
import bpy as b,os,sys,json,math,time
from mathutils import Vector
from pathlib import Path
d=Path(__file__).resolve().parents[1];cache=d.parents[1]/'work/v4'
out=Path(os.getenv('DEST',str(cache/'qa'/os.getenv('TAG','stills'))));out.mkdir(parents=True,exist_ok=True)
s=b.context.scene
a=b.context.preferences.addons['cycles'].preferences
if os.getenv('GPU','1')=='1':
 a.compute_device_type='METAL';a.refresh_devices()
 for dev in a.devices:dev.use=dev.type=='METAL'
 s.cycles.device='GPU'
s.render.use_persistent_data=True;s.cycles.samples=int(os.getenv('SPP','8'))
s.cycles.adaptive_min_samples=min(8,max(3,s.cycles.samples//3));s.cycles.use_adaptive_sampling=True
s.cycles.adaptive_threshold=float(os.getenv('TOL','.025'))
s.cycles.transparent_max_bounces=16
s.render.resolution_x=int(os.getenv('W','1296'));s.render.resolution_y=int(os.getenv('H','729'));s.render.resolution_percentage=100
s.render.image_settings.file_format='PNG';s.render.image_settings.color_depth=os.getenv('BITS','8');s.render.image_settings.compression=10
s.cycles.use_denoising=True
def view(x,y,z,yaw,pitch,f,focus,ap=5.6):
 n=math.radians(yaw);j=math.radians(pitch)
 return ((x,y,z),(x+math.sin(n)*math.cos(j),y+math.cos(n)*math.cos(j),z+math.sin(j)),f,focus,ap)
views={'flower':view(-32.30,40.37,1.463,253,-17.4,40,1.45,8),'rose':view(-32.405,40.49,1.336,247,-9,65,1.30,8),'pot':view(-24.72,58.76,1.464,276,-5,43,1.55,5.6),'bench':view(-26.43,36.24,1.37,142,-12,24,2.6),
'street':'II  •  Gallery','entry':'II  •  Under the arch','north':'II  •  Rainy square','roof':view(-20,51,22,155,0,27,55,8),
'market':view(-48.64,15.8,1.53,-44.75,2,32,5),'produce':view(-50.30,18.94,1.53,-60,-8,37,1.6),'northavenue':view(0,37,1.5,0,9,27,32),'east':view(-54.5,0,1.4,-90,8,27,17),
'tower':view(-14,14,1.47,135,22,23,16,7.1),'under':view(-45,33,1.26,130,8,29,17,5.6),'high':view(-28,47,47,156,-17.5,24,48,8)}
if os.getenv('POSES'):
 for key,values in json.loads(os.getenv('POSES')).items():views[key]=view(*values)
for name in os.getenv('LIST','flower,pot,entry,street').split(','):
 start=time.perf_counter();cam=views[name]
 if type(cam)==str:s.camera=b.data.objects[cam]
 else:
  loc,target,f,focus,ap=cam
  data=b.data.cameras.new(name);cam=b.data.objects.new('Photo '+name,data);s.collection.objects.link(cam)
  data.lens=f;data.clip_end=24500;data.clip_start=.045;data.dof.use_dof=True;data.dof.focus_distance=focus;data.dof.aperture_fstop=ap;data.dof.aperture_blades=9
  cam.location=loc;cam.rotation_euler=(Vector(target)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
  s.camera=cam
 s.render.filepath=str(out/(name+'.png'));b.ops.render.render(write_still=True)
 print(name,round(time.perf_counter()-start,3),'s',flush=True)
