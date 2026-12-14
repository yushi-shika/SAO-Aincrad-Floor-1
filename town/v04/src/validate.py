"""Independent checks using the standard Blender release in offline mode."""
from pathlib import Path
import bpy as b,sys,json,math,os,collections
import numpy as np
D=Path(__file__).resolve().parents[1];sys.path.insert(0,str(D/'src'));import route
s=b.context.scene
def curves(owner):
 if not owner.animation_data:return {}
 return {(fc.data_path,fc.array_index):fc for l in owner.animation_data.action.layers for a in l.strips for bag in a.channelbags for fc in bag.fcurves}
def inspect():
 assert len(s.timeline_markers)==len(route.sequence)
 assert s.render.fps==24 and s.frame_start==1 and s.frame_end==1050
 assert s.render.use_motion_blur and not s.world.mist_settings.use_mist
 assert s.render.resolution_x==3840 and s.render.resolution_y==1920
 assert '©swisstopo' in s['ortho_credits']
 assert not b.data.libraries and not b.utils.blend_paths(absolute=True,packed=False,local=True)
 assert all(i.packed_file and i.packed_file.size>0 for i in b.data.images if i.source=='FILE')
 assert not any(i.use_module for i in b.data.texts)
 assert len(b.data.cameras)==len(route.sequence)
 assert s.camera.get('take')=='arch'
 timeline=[];tested=0
 for q in route.sequence:
  cams=[m.camera for m in s.timeline_markers if m.frame==q['start']]
  assert len(cams)==1 and cams[0].get('take')==q['id']
  o=cams[0];d=o.data
  fn=curves(o);lens=curves(d)
  def test(fc,obj,path,k,frame):
   if (path,k) in fc:return fc[path,k].evaluate(frame)
   if path.startswith('dof.'):return getattr(obj.dof,path[4:])
   return getattr(obj,path)[k] if path in ('rotation_euler','location') else getattr(obj,path)
  sizes=[]
  for f in range(q['start'],q['end']+1):
   goal=route.from_frame(f)[1]
   pos=[test(fn,o,'location',j,f) for j in range(3)]
   a=-math.degrees(test(fn,o,'rotation_euler',2,f));e=math.degrees(test(fn,o,'rotation_euler',0,f))-90.
   params=[test(lens,d,k,0,f) for k in ['lens','dof.focus_distance','dof.aperture_fstop','shift_y']]
   diff=np.max(np.abs(np.float64([*pos,a,e,*params])-goal));sizes.append(float(diff));tested+=1
   if diff>.00012:raise AssertionError((f,diff,'pose'))
  for f in sorted([q['start'],q['end'],(q['end']+q['start'])//2]):
   s.frame_set(f)
   assert s.camera==o and np.isfinite(o.matrix_world).all() and abs(s.camera.data.dof.focus_distance-route.from_frame(f)[1][6])<.00016
  timeline.append([q['id'],q['start'],q['end'],max(sizes)])
 obs=[o for o in s.objects if o.type=='MESH' and not o.hide_render]
 total=collections.Counter(o.name.split(' ')[0] for o in obs)
 report=dict(engine=b.app.version_string,packed=len(b.data.images),missing=0,frames=tested,scene=s.name,timeline=timeline,sky=s['atmosphere'],bodies=total['C01'],pigeons=total['C02'],carriers=total['C06'],walkers=sum(o.get('role')=='walk' for o in obs),uniqueMeshes=len({o.data for o in obs}),objects=len(obs),instancedTriangles=sum(len(o.data.loop_triangles) for o in obs),chimes=[33.,35.35,37.7])
 p=Path(os.getenv('REPORT',str(D/'check.json')))
 p.write_text(json.dumps(report,ensure_ascii=False,indent=2))
 print('PASS',json.dumps(report,ensure_ascii=False),flush=True)
inspect()
