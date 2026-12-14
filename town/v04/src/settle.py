"""Settle four different baskets with native Bullet. Re-run separately
before composing if the fruit assets or basket dimensions are changed.
Units are scaled up to keep short contacts numerically well conditioned.
Only the rigid poses are stored, so there is no simulation during playback."""
from pathlib import Path
from math import *
import json,numpy as np
from random import Random
import bpy as b
from mathutils import Vector,Euler,Matrix
D=Path(__file__).resolve().parent
assets=D.parents[2]/'work/v4/assets'
s=b.context.scene;context=b.context
for o in list(s.objects):b.data.objects.remove(o,do_unlink=True)
K=8.;g=Random(9023)
s.render.fps=36;s.frame_start=1;s.frame_end=189;s.gravity.z=-9.81*K
def original(asset,part=''):
 key=asset+('_'+part if part else '')
 with b.data.libraries.load(str(assets/asset/(asset+'.blend')),link=False) as (src,dst):dst.objects=[key]
 o=dst.objects[0];m=o.data;t=o.matrix_basis.copy();t.translation=Vector();m.transform(t)
 xyz=np.empty(3*len(m.vertices),'f');m.vertices.foreach_get('co',xyz);xyz=xyz.reshape(-1,3)
 v0=xyz.min(0);v1=xyz.max(0)
 origin=Vector([.5*(v0[0]+v1[0]),.5*(v0[1]+v1[1]),v0[2]])
 centre=Vector(np.mean(xyz,axis=0))
 m.transform(Matrix.Scale(K,4)@Matrix.Translation(-centre))
 b.data.objects.remove(o,do_unlink=True)
 print(key,'centre',tuple(round(i,4) for i in centre-origin),flush=True)
 return m,centre-origin,key
models=[original('food_apple_01'),original('lemon'),original('food_pomegranate_01')]+[original('food_pears_asian_01',v) for v in 'abc']
def rigid(o,dynamic=False):
 context.view_layer.objects.active=o
 b.ops.rigidbody.object_add()
 body=o.rigid_body;body.type='ACTIVE' if dynamic else 'PASSIVE'
 body.collision_shape='CONVEX_HULL' if dynamic else 'BOX'
 body.mass=1.;body.restitution=.036
 body.use_margin=True;body.collision_margin=.00062*K
 body.friction=.678 if dynamic else .825
 body.angular_damping=.615;body.linear_damping=.358
 body.use_deactivation=True;body.deactivate_linear_velocity=.056;body.deactivate_angular_velocity=.081
def wall(x,y,z,w,d,h,orientation=(0.,0.,0.)):
 b.ops.mesh.primitive_cube_add(size=1,location=(x*K,y*K,z*K))
 o=context.active_object;o.dimensions=(w*K,d*K,h*K);o.rotation_euler=orientation
 rigid(o)
 if h>.8:
  o.rigid_body.kinematic=True
  o.keyframe_insert('location',index=2,frame=1)
  o.keyframe_insert('location',index=2,frame=48)
  o.location.z=-.34*K
  o.keyframe_insert('location',index=2,frame=77)
  o.location.z=z*K
def bin(active):
 x0=active*2.5
 wall(x0,0,.032,.6,.47,.02)
 for e in (-1,1):
  wall(x0+e*.294,0,.114,.027,.54,.199,(.0,e*.201,0))
  wall(x0,e*.224,.114,.64,.026,.19,(-e*.164,0.,0))
  # Enclose the falling contents for the duration of the pour only.
  wall(x0+e*.314,0,.656,.027,.54,.904)
  wall(x0,e*.239,.656,.67,.027,.904)
 return x0
trays=[]
for k in range(4):
 x=bin(k);oblist=[]
 height=[.102,.132,.117,.132][k]
 cells=[(m,j,i) for m in range(5) for j in range(3) for i in range(4)]
 for m,j,i in cells[:[54,59,47,57][k]]:
  model=g.choice([3,4,5]) if k==3 else k
  mesh,shift,key=models[model]
  size=[1.02,1.217,.958,1.897][k]*g.uniform(.92,1.027)
  A=g.random()*tau;theta=g.uniform(-.17,.17) if model==2 else g.uniform(-.43,.43)
  a=Euler((g.uniform(-.27,.26),g.uniform(-.25,.29)+theta,A))
  o=b.data.objects.new(key,mesh);context.collection.objects.link(o)
  o.rotation_euler=a;o.scale=(size,)*3
  off=(.117 if k!=1 else .11)
  xo=(i-1.5)*off+g.uniform(-.009,.009)+(.013 if m%2 else -.013)
  yo=(j-1)*.128+g.uniform(-.008,.008)
  z=.141+m*height+g.random()*.014
  o.location=Vector((x+xo,yo,z))*K
  rigid(o,True)
  oblist.append((o,size,model,shift))
 trays.append((x,oblist))
s.rigidbody_world.substeps_per_frame=8;s.rigidbody_world.solver_iterations=26
s.rigidbody_world.point_cache.frame_end=189
def poses(rough=False):
 out=[]
 for x,objs in trays:
  m=[]
  for ob,size,model,shift in objs:
   W=ob.matrix_world;Q=W.to_quaternion();C=W.translation/K-Vector((x,0.,0.));P=C-Q@(shift*size)
   m.append((model,round(size,6),[round(z,6) for z in P],[round(z,6) for z in Q.to_euler()]))
  out.append(m)
 return out
for step in range(1,187):
 s.frame_set(step)
 if step%20==0:
  print('frame',step,[tuple(round(z,4) for z in [min(p[2][2] for p in row),max(p[2][2] for p in row)]) for row in poses()],flush=True)
 if step==168:before=poses()
after=poses()
for n,row in enumerate(after):
 delta=np.asarray([a[2] for a in row])-np.asarray([a[2] for a in before[n]])
 print('residual',n,'mm',np.round(np.percentile(np.linalg.norm(delta,axis=1)*1000,[50,85,99,100]),2))
 after[n]=[p for p in row if .009<p[2][2]<.53 and abs(p[2][0])<.33 and abs(p[2][1])<.259]
 print('on stand',len(after[n]), 'of',len(row))
 assert len(after[n])>.61*len(row)
(D/'fruit.json').write_text(json.dumps(after,separators=(',',':')))
