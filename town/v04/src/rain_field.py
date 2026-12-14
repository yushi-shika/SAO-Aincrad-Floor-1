"""Read the low and middle bands of the film's puddle mask with Cycles.
A shallow cut through the field at the mean stone height preserves the
large depressions in both renderers. Fine roughness stays procedural.
"""
from pathlib import Path
import os,bpy as b
P=Path(__file__).resolve().parents[3]/'work/v4/raw'
b.ops.wm.read_factory_settings(use_empty=True)
s=b.context.scene
s.render.engine='CYCLES'
s.cycles.device='CPU';s.cycles.samples=1;s.cycles.use_denoising=False;s.cycles.use_adaptive_sampling=False
s.cycles.pixel_filter_type='BOX'
s.render.threads_mode='FIXED';s.render.threads=int(os.getenv('JOBS',4))
s.render.resolution_x=3456;s.render.resolution_y=2880;s.render.resolution_percentage=100
s.render.use_compositing=False
s.render.image_settings.file_format='OPEN_EXR';s.render.image_settings.color_mode='RGB';s.render.image_settings.color_depth='16'
s.render.image_settings.exr_codec='ZIP';s.render.filepath=str(P/'rain.exr')
b.ops.object.camera_add(location=(0,32.8,20.));cam=b.context.object
cam.data.type='ORTHO';cam.data.ortho_scale=259.2;s.camera=cam
b.ops.mesh.primitive_plane_add(size=410,location=(0,0,.0178));ob=b.context.object
m=b.data.materials.new('Light on rain');m.use_nodes=True;ob.data.materials.append(m)
t=m.node_tree
t.nodes.clear();make=t.nodes.new;join=t.links.new
out=make('ShaderNodeOutputMaterial');emit=make('ShaderNodeEmission');coord=make('ShaderNodeNewGeometry')
rgb=make('ShaderNodeCombineXYZ')
for i,(sc,detail,roughness) in enumerate([(.29,5,.59),(4.69,4,.65),(3.4,5,.65)]):
 n=make('ShaderNodeTexNoise')
 n.inputs['Scale'].default_value=sc;n.inputs['Detail'].default_value=detail
 n.inputs['Roughness'].default_value=roughness
 join(coord.outputs['Position'],n.inputs[0]);join(n.outputs[0],rgb.inputs[i])
join(rgb.outputs[0],emit.inputs['Color']);join(emit.outputs[0],out.inputs['Surface'])
b.ops.render.render(write_still=True)

