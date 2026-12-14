"""Restore explicit face-corner UV coordinates on conifers from the scan.
Two meshes carry a float3 named UVMap. Cycles only recognises a proper UV
layer for an unconnected 2-D texture, so promote the existing xy data.
"""
def project_needles(me):
 import numpy as np
 layer=me.attributes.get('UVMap')
 if not layer or layer.domain!='CORNER' or layer.data_type!='FLOAT_VECTOR' or me.uv_layers.active:return False
 points=np.empty((len(me.loops),3),dtype='f')
 layer.data.foreach_get('vector',points.ravel())
 assert np.isfinite(points).all() and np.abs(points[:,2]).max()<.000001
 layer.name='Scan UVW'
 uv=me.uv_layers.new(name='UVMap',do_init=False)
 uv.uv.foreach_set('vector',np.ascontiguousarray(points[:,:2]).ravel())
 uv.active_render=True;me.uv_layers.active_index=0
 me.update()
 assert me.uv_layers.active.name=='UVMap'
 return True
if __name__=='__main__':
 import bpy as b,os
 n=sum(project_needles(me) for me in b.data.meshes if me.name.startswith('Plantation / fir_tree'))
 print('promoted',n)
 if os.getenv('REVISED'):
  assert n==2
  b.context.preferences.filepaths.save_version=0
  b.ops.wm.save_as_mainfile(filepath=os.path.abspath(os.environ['REVISED']),compress=True,relative_remap=False)
