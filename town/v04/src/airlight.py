"""Direct appearance of the break between clouds. The soft disc and the
aureole are defined on the sky sphere in physical angular units. Non-camera
rays use the existing sun lamp, avoiding duplicate energy in reflections."""
import bpy,sys,math,os
from mathutils import Vector
sc=bpy.context.scene
def advance():
 t=sc.world.node_tree
 if t.nodes.get('Aureole'):return
 incoming=next(n for n in t.nodes if n.type=='TEX_COORD').outputs['Generated']
 sky=next(n for n in t.nodes if n.type=='MIX_RGB')
 cc=sky.inputs[2].links[0].from_socket
 def node(typ,x,y):
  n=t.nodes.new('ShaderNode'+typ);n.location=(x,y);return n
 def join(n,s,index):
  if isinstance(s,(float,int,list,tuple)):n.inputs[index].default_value=s
  else:t.links.new(s,n.inputs[index])
 def mathf(op,a,b,x,y):
  n=node('Math',x,y);n.operation=op;join(n,a,0);join(n,b,1);return n.outputs[0]
 R=node('VectorMath',-2367,2244);R.operation='NORMALIZE';join(R,incoming,0)
 V=node('VectorMath',-2136,2112);V.operation='DOT_PRODUCT';join(V,R.outputs[0],0);join(V,list(Vector(sc['solar']).normalized()),1)
 limit=mathf('MAXIMUM',V.outputs['Value'],0.,-1890,2191)
 freq=float(os.getenv('SUNBURN','1.'))
 values=[(.218,139.),(1.063,7.33),(4.316,1.086)]
 a=None
 for i,(degrees,energy) in enumerate(values):
  k=1./math.radians(degrees)**2
  n=mathf('POWER',limit,k,-1623,2540-321*i)
  weight=mathf('MULTIPLY',n,energy*freq/sc['sky_strength'],-1397,2540-i*321)
  a=weight if a is None else mathf('ADD',a,weight,-1400+262*i,2517-371*i)
 col=node('VectorMath',-696,1908);col.operation='SCALE';col.inputs[0].default_value=(1.,.794,.501);t.links.new(a,col.inputs['Scale'])
 out=node('VectorMath',-445,1725);out.operation='ADD';out.name='Aureole'
 join(out,cc,0);join(out,col.outputs[0],1)
 t.links.new(out.outputs[0],sky.inputs[2]);sc['aureole']=freq
advance()
