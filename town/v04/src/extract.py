"""Read an editable, packed scene. No external cache or rendering add-on required.

One archive per distinct rest mesh, with split corner normals, original UVs,
and a shared table of placed copies. Keep positions in metres through baking.
Use an evaluated mesh only for non-animated objects with bevel modifiers.
"""
import bpy as b,sys,os,math,time,json
from pathlib import Path
import numpy as np
from collections import defaultdict
D=Path(__file__).resolve().parent
W=D.parents[2]/'work/v4'
raw=Path(os.getenv('STAGE',str(W/'raw')));raw.mkdir(parents=True,exist_ok=True)
scene=b.context.scene;scene.frame_set(1)
objects=[];instances=defaultdict(list);materials={};lights=[]
def val(v):
 if hasattr(v,'to_list'):return v.to_list()
 if hasattr(v,'to_dict'):return v.to_dict()
 if isinstance(v,str):return v
 try:return list(v)
 except TypeError:return v
def data(t):return {k:val(v) for k,v in t.items() if not k.startswith('_')}
def collect_material(m):
 if m.name not in materials:
  nn=m.node_tree.nodes if m.node_tree else []
  p=next((n for n in nn if n.type=='BSDF_PRINCIPLED'),None)
  def read(k,d):
   return val(p.inputs[k].default_value) if p and k in p.inputs else d
  rec=dict(name=m.name,params=data(m),color=list(m.diffuse_color[:3]),rough=read('Roughness',.536),
   metal=read('Metallic',0.),light=read('Emission Color',(0,0,0,1))[:3],power=read('Emission Strength',0.),
   coat=read('Coat Weight',0.),ior=read('IOR',1.47),base=read('Base Color',m.diffuse_color)[:3],
   film=read('Transmission Weight',0.),maps=[n.image.name for n in nn if n.type=='TEX_IMAGE' and n.image],
   index=len(materials))
  materials[m.name]=rec
 return materials[m.name]['index']
def read_arr(src,field,count,dtype='f'):
 n=len(src);out=np.empty((n,count),dtype=dtype)
 src.foreach_get(field,out.ravel())
 return out if count>1 else out.ravel()
def convert(mesh,kind,nm,num):
 mt=np.int32([collect_material(m) for m in mesh.materials])
 if not len(mt):raise RuntimeError(('No material',kind,mesh.name))
 pos=read_arr(mesh.vertices,'co',3);idx=read_arr(mesh.loop_triangles,'vertices',3,'i')
 loops=read_arr(mesh.loop_triangles,'loops',3,'i')
 material=mt[read_arr(mesh.loop_triangles,'material_index',1,'i')]
 assert len(idx) and len(loops)==len(idx)
 normals=read_arr(mesh.corner_normals,'vector',3)
 uv=mesh.uv_layers.active
 tex=read_arr(uv.uv,'vector',2) if uv else np.zeros((len(mesh.loops),2),'f')
 d=dict(v=pos,t=idx,c=loops,m=material,n=normals,u=tex)
 for key in ('leaves_tips','leaves_main','branches_large','branches_small','radius','branches','Group','Trunk'):
  att=mesh.attributes.get(key)
  if att and att.domain=='POINT' and att.data_type=='FLOAT':d[key]=read_arr(att.data,'value',1)
 if kind=='C02' and mesh.uv_layers.get('Barbs'):
  layer=mesh.uv_layers['Barbs']
  d['barbs']=read_arr(layer.uv,'vector',2)
 if kind in ('T09','T10','A03','S01','S11') and mesh.shape_keys:
  d['wave']=np.stack([read_arr(k.data,'co',3)-pos for k in list(mesh.shape_keys.key_blocks)[1:-1]])
 for k,a in d.items():
  if not np.isfinite(a).all():raise ValueError(('invalid array',k,nm))
 np.savez(raw/f'{num:04d}.npz',**d)
 rec=dict(number=num,id=nm,type=kind,props=data(mesh),uv=uv and uv.name,v=len(pos),f=len(idx),
  bounds=[pos.min(0).tolist(),pos.max(0).tolist()],mat=np.unique(material).tolist())
 print(num,kind,nm,rec['f'],flush=True)
 return rec
def build():
 use={};world=b.context.evaluated_depsgraph_get()
 for o in scene.objects:
  if o.hide_render:continue
  k=o.name.split(' ')[0]
  if o.type=='LIGHT':
   d=o.data;rec=dict(name=o.name.split(' ')[0],type=d.type,power=d.energy,c=list(d.color),p=list(o.matrix_world.translation),q=list(o.matrix_world.to_quaternion()))
   if d.type=='AREA':rec.update(w=d.size,h=d.size_y,spread=d.spread)
   if d.type=='POINT':rec.update(r=d.shadow_soft_size)
   if d.type=='SUN':rec.update(angle=d.angle)
   lights.append(rec);continue
  if o.type!='MESH' or k in ('L01','L02','L03','L04'):continue
  me=o.data
  nm=me.get('prototype',me.name) if me.shape_keys else me.name
  if nm in use and len(me.vertices)!=objects[use[nm]]['v'] and not o.modifiers:nm=me.name
  if nm not in use:
   use[nm]=len(objects)
   if len(o.modifiers)>0 and not me.shape_keys:
    mod=o.evaluated_get(world);evaluated=mod.to_mesh(preserve_all_data_layers=True,depsgraph=world)
    try:obj=convert(evaluated,k,nm,use[nm])
    finally:mod.to_mesh_clear()
   else:obj=convert(me,k,nm,use[nm])
   objects.append(obj)
  num=use[nm]
  ob=objects[num]
  if not o.modifiers:assert ob['v']==len(me.vertices) and ob['f']==len(me.loop_triangles),(o.name,nm)
  info=data(o);rec=dict(name=o.name,p=list(o.location),r=list(o.rotation_euler),s=list(o.scale),q=list(o.rotation_euler.to_quaternion()),tint=list(o.color),props=info)
  if o.parent:rec['parent']=o.parent.name
  if 'wave' in me:rec['wave']=list(me['wave'])
  if me.shape_keys and k in ('C01','C02'):
   ks=me.shape_keys
   for lay in ks.animation_data.action.layers:
    for strip in lay.strips:
     for bag in strip.channelbags:
      for fc in bag.fcurves:
       if fc.data_path=='eval_time':
        points=fc.keyframe_points
        rec['cycle']=[(points[-1].co[0]-points[0].co[0])/24,(1.-points[0].co[0])/24]
  instances[num].append(rec)
 for rec in objects:rec['places']=instances[rec['number']]
 stats=dict(objects=objects,materials=list(materials.values()),lights=lights,sky=data(scene))
 (raw/'set.json').write_text(json.dumps(stats,ensure_ascii=False,separators=(',',':')))
 print('ready',len(materials),len(objects),sum(m['f'] for m in objects),sum(len(t) for t in instances.values()),len(lights),flush=True)
build()
