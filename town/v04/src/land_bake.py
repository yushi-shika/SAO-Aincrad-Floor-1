"""Generate a view-independent surface for the relief.

Retain all of the terrain's authoring UVs and add an azimuth × log radius
unwrap only for the light transfer. Camera distance nodes in rock reflectance
use distance to the plaza here. The light is invariant as the walker moves.
"""
from pathlib import Path
import numpy as np
import json,bpy as b,os,time,sys,math
D=Path(__file__).resolve().parent;W=D.parents[2]/'work/v4'
raw=W/'raw';world=b.context.scene
P=raw/'country';P.mkdir(exist_ok=True)
city={}
for obj in list(world.objects):
 code=obj.name.split()[0]
 if obj.type=='LIGHT':obj.hide_render=obj.data.type!='SUN';continue
 if obj.type!='MESH':continue
 if code not in ('L01','L02','L03','L04'):
  obj.hide_render=True;continue
 if code=='L01':land=obj
 elif code=='L02':lake=obj
 if code not in ('L03','L04'):continue
 k=obj.data.name
 if k not in city:city[k]=dict(id=len(city),tag=code,instances=[])
 rec=city[k];rec['instances'].append([*obj.location,obj.rotation_euler.z,*obj.scale])
mesh=land.data;w=1824;h=549
assert len(mesh.vertices)==w*h
print('packing',len(city),sum(len(r['instances']) for r in city.values()),w,h,flush=True)
def array(me,attr,slot,n,dtype='f'):
 a=getattr(me,attr);data=np.empty((len(a),n),dtype);a.foreach_get(slot,data.ravel());return data
if os.getenv('EXPORT','1')!='0':
 for name,rec in city.items():
  me=b.data.meshes[name]
  V=array(me,'vertices','co',3);T=array(me,'loop_triangles','vertices',3,'i');N=array(me,'vertices','normal',3)
  mat=array(me,'loop_triangles','material_index',1,'i').ravel()
  colors=np.array([list(m.diffuse_color[:3]) for m in me.materials],'f')
  np.savez(P/(str(rec['id'])+'.npz'),v=V,t=T,n=N,m=mat,color=colors)
 (P/'scatter.json').write_text(json.dumps(city,separators=(',',':')))
 verts=array(mesh,'vertices','co',3).reshape(h,w,3)
 z=verts[:,:,2]
 print('height',float(z.min()),float(z.max()),'azimuth',verts[0,w//4],flush=True)
 np.save(P/'relief.npy',verts)
if os.getenv('PASS','bake')=='export':sys.exit()
idx=array(mesh,'loops','vertex_index',1,'i').reshape(-1,4)
xy=idx%w;v=(idx//w)/(h-1)
u=np.where((xy==0)&(np.max(xy,axis=1,keepdims=True)==w-1),w,xy)/w
assert np.ptp(u,axis=1).max()<.00055
name='Polar'
uv=mesh.uv_layers.new(name=name,do_init=False)
uv.data.foreach_set('uv',np.ascontiguousarray(np.stack([u,v],-1),'f').ravel())
# Existing mapped materials still read the original metric UVs.
mesh.uv_layers[0].active_render=True
mesh.uv_layers.active_index=len(mesh.uv_layers)-1
for material in [*mesh.materials,*[m for m in b.data.materials if m.name.startswith('Tout au loin')]]:
 graph=material.node_tree
 base=graph.nodes.new('ShaderNodeNewGeometry')
 d=graph.nodes.new('ShaderNodeVectorMath');d.operation='LENGTH';graph.links.new(base.outputs['Position'],d.inputs[0])
 coord=graph.nodes.new('ShaderNodeUVMap');coord.uv_map=mesh.uv_layers[0].name
 for node in list(graph.nodes):
  if node.type=='CAMERA':
   for link in list(node.outputs['View Distance'].links):graph.links.new(d.outputs['Value'],link.to_socket)
  if node.type=='TEX_IMAGE' and not node.inputs['Vector'].is_linked and material in list(mesh.materials):
   graph.links.new(coord.outputs[0],node.inputs['Vector'])
world.cycles.device='CPU';world.render.engine='CYCLES';world.render.use_compositing=False
world.render.use_motion_blur=False;world.cycles.use_denoising=False
world.cycles.use_adaptive_sampling=False;world.cycles.samples=int(os.getenv('SAMPLES','6'))
world.cycles.max_bounces=3;world.cycles.diffuse_bounces=2;world.cycles.glossy_bounces=2
world.render.bake.use_selected_to_active=False;world.render.bake.margin=0;world.render.bake.use_clear=True
world.render.threads_mode='FIXED';world.render.threads=int(os.getenv('JOBS','4'))
world.frame_set(1)
b.ops.object.select_all(action='DESELECT')
land.select_set(True);b.context.view_layer.objects.active=land
width=int(os.getenv('PIXELS','1024'));height=width//4
img=b.data.images.new('Daylight',width,height,alpha=False,float_buffer=True,is_data=True)
for mat in mesh.materials:
 tree=mat.node_tree
 n=tree.nodes.new('ShaderNodeTexImage');n.image=img;n.select=True;tree.nodes.active=n
world.view_layers[0].use_pass_mist=False
print('baking',width,height,world.cycles.samples,world.render.threads,flush=True)
start=time.perf_counter()
status=b.ops.object.bake(type='COMBINED',margin=0,uv_layer=name,target='IMAGE_TEXTURES',use_clear=True)
if 'FINISHED' not in status:raise RuntimeError('bake failed')
print('baked',round(time.perf_counter()-start,1),flush=True)
p=np.empty((height,width,4),dtype='f');img.pixels.foreach_get(p.ravel())
name='country-%d-%d'%(width,world.cycles.samples)
np.save(P/(name+'.npy'),p[:,:,:3])
print('output',name,np.percentile(p[:,:,:3],[0,.1,5,20,50,65,85,99,99.9,100]),flush=True)
