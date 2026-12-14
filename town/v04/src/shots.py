"""Stage the Blender editorial timeline. Every shot has its own camera,
lens, focus and motion control. No rendering code is required for playback."""
import bpy as bpy
import sys,math,os,json
from pathlib import Path
from mathutils import Vector
src=Path(__file__).resolve().parent
sys.path.insert(0,str(src));import route
scene=bpy.context.scene
def channels(path,owner):
 act=owner.animation_data.action
 return [x for layer in act.layers for strip in layer.strips for bag in strip.channelbags for x in bag.fcurves if x.data_path==path]
def animate(owner,path,times,values,j=-1,full=None):
 role=full or path
 if j<0:setattr(owner,path,values[0])
 else:getattr(owner,path)[j]=values[0]
 if min(values)==max(values):return
 owner.keyframe_insert(data_path=path,index=j,frame=times[0])
 parent=owner.id_data
 ch=next(x for x in channels(role,parent) if j==-1 or x.array_index==j)
 pts=ch.keyframe_points;pts.add(len(values)-1)
 pts.foreach_set('co',[float(k) for pair in zip(times,values) for k in pair])
 for pt in pts:pt.interpolation='LINEAR'
 ch.update()
def add_shots():
 scene.timeline_markers.clear()
 for o in [o for o in scene.objects if o.type=='CAMERA' and o.get('take')]:bpy.data.objects.remove(o,do_unlink=True)
 camset=bpy.data.collections.new('30  /  Après la pluie   •   撮影カメラ')
 scene.collection.children.link(camset)
 scene.render.fps=24;scene.render.fps_base=1.
 scene.frame_start=1;scene.frame_end=route.sequence[-1]['end']
 scene.use_preview_range=False
 scene.render.resolution_x=3840;scene.render.resolution_y=1920;scene.render.resolution_percentage=100
 scene.render.pixel_aspect_x=scene.render.pixel_aspect_y=1
 scene.render.film_transparent=False
 scene.render.use_motion_blur=True;scene.render.motion_blur_shutter=.448
 scene.render.use_persistent_data=True
 for i,q in enumerate(route.sequence):
  name='%02d   %s'%(i+1,q['title'])
  d=bpy.data.cameras.new(name);o=bpy.data.objects.new(name,d);camset.objects.link(o);o['take']=q['id']
  d.clip_start=.022;d.clip_end=24500.;d.sensor_fit='HORIZONTAL';d.sensor_width=36.;d.display_size=.35
  d.dof.use_dof=True;d.dof.aperture_blades=9;d.dof.aperture_rotation=.298
  times=list(range(q['start']-1,q['end']+2))
  rows=[route.sample(q,(frame-q['start'])/(q['frames']-1)) for frame in times]
  for j in range(3):animate(o,'location',times,[p[j] for p in rows],j)
  animate(o,'rotation_euler',times,[math.radians(p[4]+90) for p in rows],0)
  animate(o,'rotation_euler',times,[-math.radians(p[3]) for p in rows],2)
  animate(d,'lens',times,[p[5] for p in rows])
  animate(d.dof,'focus_distance',times,[p[6] for p in rows],full='dof.focus_distance')
  animate(d.dof,'aperture_fstop',times,[p[7] for p in rows],full='dof.aperture_fstop')
  animate(d,'shift_y',times,[p[8] for p in rows])
  m=scene.timeline_markers.new(name,frame=q['start']);m.camera=o
  if i==0:scene.camera=o
 scene.frame_set(1);bpy.context.view_layer.update()
 print('timeline',scene.frame_end,scene.camera.name,len(scene.timeline_markers),flush=True)
add_shots()
