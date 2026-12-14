"""Batch native frames in one Cycles session, using a persistent BVH.
Atomic output and a structured frame ledger allow a safe restart after an
interruption. A user can also use Render Animation in Blender itself."""
from pathlib import Path
import os,time,math,json,sys,subprocess
import bpy as b
src=Path(__file__).resolve().parent;sys.path.insert(0,str(src));import route
S=b.context.scene
def env(key,value):return os.getenv(key,str(value))
def setup():
 engine=b.context.preferences.addons['cycles'].preferences
 if env('GPU','1')=='1':
  backend=env('BACKEND','METAL')
  engine.compute_device_type=backend;engine.refresh_devices()
  for device in engine.devices:device.use=device.type==backend
  if not any(d.use for d in engine.devices):raise RuntimeError('No '+backend+' devices available')
  S.cycles.device='GPU'
  print(backend,[(d.name,d.type) for d in engine.devices if d.use],flush=True)
 else:
  # Opening a project saved on a Metal machine may restore its GPU setting.
  # Select CPU and thread count explicitly for separate frame batches.
  S.cycles.device='CPU'
  S.render.threads_mode='FIXED'
  S.render.threads=int(env('JOBS','10'))
  if hasattr(S.cycles,'denoising_use_gpu'):S.cycles.denoising_use_gpu=False
  print('CPU',S.render.threads,'threads',flush=True)
 S.render.engine='CYCLES';S.render.use_persistent_data=True
 S.cycles.use_denoising=True;S.cycles.denoiser='OPENIMAGEDENOISE'
 S.cycles.denoising_input_passes='RGB_ALBEDO_NORMAL'
 S.cycles.denoising_prefilter='ACCURATE'
 S.cycles.use_adaptive_sampling=True;S.cycles.adaptive_threshold=float(env('TOL','.035'))
 S.cycles.use_animated_seed=False;S.cycles.seed=0
 S.cycles.pixel_filter_type='BLACKMAN_HARRIS';S.cycles.filter_width=float(env('FILTER','1.585'))
 S.render.motion_blur_shutter=float(env('SHUTTER','.448'))
 S.render.use_motion_blur=env('BLUR','1')=='1'
 S.cycles.transparent_max_bounces=18
 S.render.resolution_percentage=100
 cfg=S.render.image_settings;cfg.file_format='PNG';cfg.color_mode='RGB';cfg.color_depth=env('BITS','8');cfg.compression=int(env('COMP','9'))
 S.render.use_file_extension=True
 print('optics',S.cycles.pixel_filter_type,S.cycles.filter_width,S.render.motion_blur_shutter,S.view_settings.view_transform,S.view_settings.look,S.view_settings.exposure,flush=True)
def requested():
 stages=[];stamp=env('PASS','sample')
 names=env('TAKES','all').split(',')
 if stamp=='sample':
  poses=[float(x) for x in env('PHASES','0,.5,1').split(',')]
  for seg in route.sequence:
   name=seg['id']
   if names!=['all'] and name not in names:continue
   for i,t in enumerate(poses):stages.append((seg['start']+round(t*(seg['frames']-1)),name+str(i)))
 else:
  if os.getenv('NUMBERS'):frames=list(map(int,os.environ['NUMBERS'].split(',')))
  else:frames=range(int(env('START',1)),int(env('END',S.frame_end))+1,int(env('STRIDE',1)))
  stages=[(f,f'{f:05d}') for f in frames if names==['all'] or route.from_frame(f)[0]['id'] in names]
 return stages
def shoot():
 setup()
 path=Path(env('OUT',str(Path.cwd()/'work/v4/qa'/env('TAG','scene'))));path.mkdir(exist_ok=True,parents=True)
 ledger=path.with_suffix('.jsonl')
 w=int(env('W','1280'));h=int(env('H',w//2));profiles=json.loads(env('PROFILES','{}'))
 timing=[];todo=requested();transport=None
 for i,(frame,node) in enumerate(todo):
  info,pose=route.from_frame(frame);id=info['id'];P=profiles.get(id,{})
  final=path/(node+'.png')
  if env('CONTINUE','0')=='1' and final.exists() and final.stat().st_size>45000:
   with final.open('rb') as fp:
    fp.seek(-12,2)
    if fp.read()[4:8]==b'IEND':continue
  t=time.perf_counter()
  S.frame_set(frame)
  if S.camera.get('take')!=id:raise RuntimeError(('camera cut',id,S.camera.name,frame))
  # Audit location, focus and focal length against the source timeline. Motion
  # blur is evaluated in Blender, including true sub-frame deformation.
  if max(abs(u-v) for u,v in zip(S.camera.location,pose[:3]))>.00028 or abs(S.camera.data.dof.focus_distance-pose[6])>.00073:raise RuntimeError('camera path error '+str(frame))
  S.render.resolution_x=P.get('w',w);S.render.resolution_y=P.get('h',h)
  S.cycles.samples=int(P.get('spp',env('SPP',10)));S.cycles.adaptive_threshold=float(P.get('tol',env('TOL','.035')))
  S.cycles.adaptive_min_samples=min(S.cycles.samples,int(P.get('min',env('MIN',4))))
  S.render.filepath=str(path/('.working-'+node+'.png'))
  b.ops.render.render(write_still=True)
  Path(S.render.filepath).replace(final)
  elapsed=time.perf_counter()-t;timing.append(elapsed)
  log=dict(take=id,frame=frame,key=node,utc=time.time(),elapsed=round(elapsed,4),w=S.render.resolution_x,h=S.render.resolution_y,spp=S.cycles.samples,tol=S.cycles.adaptive_threshold,bytes=final.stat().st_size)
  log['device']=S.cycles.device
  if log['device']=='GPU':log['backend']=env('BACKEND','METAL')
  with ledger.open('a') as fp:fp.write(json.dumps(log)+'\n')
  # Optional lossless packing on a separate Python interpreter. It never
  # modifies a source image and is allowed at most one frame of backlog.
  if os.getenv('FRAME_PACKER'):
   if transport is not None and transport.wait()!=0:raise RuntimeError('packing failed')
   transport=subprocess.Popen([os.environ['PACK_PYTHON'],os.environ['FRAME_PACKER'],str(final)])
  print('print',i+1,'/',len(todo),id,frame,f'{elapsed:.3f}s',final.name,flush=True)
 if transport is not None and transport.wait()!=0:raise RuntimeError('last frame did not pack')
 if timing:print('elapsed',round(sum(timing),2),'average',round(sum(timing)/len(timing),2),flush=True)
if __name__=='__main__':shoot()
