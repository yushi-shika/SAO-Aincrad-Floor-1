"""Capture distant terrain with absolute distances. The playable district
and its surrounding roofs are excluded here and stay in full 3-D."""
import bpy as b,math,os,sys,json
from mathutils import Vector
from pathlib import Path
D=Path(__file__).resolve().parent;W=D.parents[2]/'work/v4'
S=b.context.scene;R=S.render
W0=int(os.getenv('PANO_WIDTH','8960'))
H0=round(W0*.3);depth=float(os.getenv('PANO_Z','15.0'))
engine=b.context.preferences.addons['cycles'].preferences
engine.compute_device_type='METAL';engine.refresh_devices()
for device in engine.devices:device.use=device.type=='METAL'
S.cycles.device='GPU'
S.timeline_markers.clear()
for o in S.objects:
 if o.type=='LIGHT':o.hide_render=(o.data.type!='SUN')
 if o.type=='MESH' and (os.getenv('EMPTY_SKY')=='1' or o.name.split(' ')[0] not in ('L01','L02','L03','L04')):o.hide_render=True
print('far objects',sum(1 for o in S.objects if o.type=='MESH' and not o.hide_render),flush=True)
data=b.data.cameras.new('Survey sky')
cam=b.data.objects.new('Survey sky',data);S.collection.objects.link(cam)
S.camera=cam
cam.rotation_euler=(math.pi*.5,0,0);cam.location=(0,0,depth)
data.type='PANO';data.panorama_type='EQUIRECTANGULAR'
data.latitude_min=-.1*math.pi;data.latitude_max=.5*math.pi
data.longitude_min=-math.pi;data.longitude_max=math.pi
data.clip_start=.45;data.clip_end=21600
R.resolution_percentage=100;R.resolution_x=W0;R.resolution_y=H0
R.use_motion_blur=False;R.use_compositing=False;R.use_sequencer=False
R.film_transparent=False;R.use_persistent_data=False
S.cycles.samples=int(os.getenv('PANO_SPP',20));S.cycles.max_bounces=4;S.cycles.diffuse_bounces=2
S.cycles.use_adaptive_sampling=True;S.cycles.adaptive_threshold=.032;S.cycles.adaptive_min_samples=min(6,S.cycles.samples)
S.cycles.use_denoising=True;S.cycles.denoiser='OPENIMAGEDENOISE'
S.cycles.denoising_input_passes='RGB_ALBEDO_NORMAL'
for l in S.view_layers:
 l.use_pass_z=True
 l.use_pass_mist=False
 l.cycles.denoising_store_passes=False
R.image_settings.media_type="MULTI_LAYER_IMAGE"
R.image_settings.file_format='OPEN_EXR_MULTILAYER';R.image_settings.color_mode='RGBA';R.image_settings.color_depth='16';R.image_settings.exr_codec='ZIP'
tag=os.getenv('HORIZON','horizon')
R.filepath=str(W/'raw'/(tag+'.exr'))
(W/'raw'/(tag+'.json')).write_text(json.dumps(dict(origin=list(cam.location),width=W0,height=H0,latitude=[data.latitude_min,data.latitude_max],solar=list(S['solar']),source='SWISSIMAGE ©swisstopo')))
b.ops.render.render(write_still=True)
