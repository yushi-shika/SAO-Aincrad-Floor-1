"""Rebuild the west cloister environment. Use a fresh process on 03_Plaza4K.blend.
1 Blender unit = 1 m, positive Z up, positive Y north. All designs are independent.
"""
import bpy as b,bmesh,random,os,sys,math,time,json,numpy as np
from pathlib import Path
from math import pi,sin,cos,sqrt,atan2,hypot,exp
from mathutils import Vector,Quaternion,Matrix,Euler
D=Path(__file__).resolve().parents[1];src=D/'src';W=D.parents[1]/'work/v4';L=W/'library'
S=b.context.scene;TAU=pi*2
zaxis=Vector((0,0,1))
def run(file):
 f=src/file
 print('building',f.name,flush=True);exec(compile(f.read_text(),str(f),'exec'),globals())
def objects(k):return [o for o in S.objects if o.name.split(' ')[0]==k and o.type=='MESH']
def remove(k):
 for ob in objects(k):b.data.objects.remove(ob,do_unlink=True)
def positions(k):return [(tuple(o.location),o.rotation_euler.z) for o in objects(k)]
def collection(title):
 c=b.data.collections.new(title);S.collection.children.link(c);return c
def xy(p,a,x,y,z):return(p[0]+x*cos(a)-y*sin(a),p[1]+x*sin(a)+y*cos(a),p[2]+z)
def polar(r,an,z):return (cos(an)*r,sin(an)*r,z)
def srgb(s):
 if type(s)!=str:return tuple(s)
 return tuple((int(s[i:i+2],16)/255.)**2.2 for i in (0,2,4))+(1.,)
def create(t,k,x=0,y=0):
 nd=t.nodes.new('ShaderNode'+k);nd.location=(x,y);return nd
def link(t,src,dst):return t.links.new(src,dst)
def mix(t,a,src,fac,mode='MULTIPLY',x=-330,y=350):
 n=create(t,'MixRGB',x,y);n.blend_type=mode;n.inputs[0].default_value=fac
 if isinstance(a,(list,tuple)):n.inputs[1].default_value=a
 else:link(t,a,n.inputs[1])
 link(t,src,n.inputs[2]);return n.outputs[0]
def textured(t,path,x,y,raw=False):
 nd=create(t,'TexImage',x,y);im=b.data.images.load(str(path),check_existing=True)
 if raw:im.colorspace_settings.name='Non-Color'
 im.name=path.parent.name+'.'+path.name;nd.image=im;return nd.outputs[0]
def make(name,hex='ffffff',rough=.56,metal=0,emit=0,asset='',uv=1.,strength=1.,family='plain',translucent=0.,normal=.66,noise=0.,coat=0.):
 m=b.data.materials.new(name);m.use_nodes=True;t=m.node_tree;t.nodes.clear()
 out=create(t,'OutputMaterial',520,140)
 p=create(t,'BsdfPrincipled',0,260);c=srgb(hex)
 m.diffuse_color=c;m['family']=family;m['asset']=asset;m['tile']=uv;m['mix']=strength;m['normal']=normal;m['translucent']=translucent
 p.inputs[0].default_value=c;p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal
 p.inputs['Coat Weight'].default_value=coat
 if emit:p.inputs['Emission Color'].default_value=c;p.inputs['Emission Strength'].default_value=emit
 colour=None;nrm=None;ao=None;alpha=None
 if asset:
  pre=L/asset
  img=textured(t,pre/'colour.jpg',-1400,720)
  colour=mix(t,c,img,strength,x=-910,y=600)
  if (pre/'alpha.png').exists():
   alpha=textured(t,pre/'alpha.png',-930,-620,True);m['alpha']=True
   thresh=create(t,'Math',-400,-620);thresh.operation='GREATER_THAN';thresh.inputs[1].default_value=.34
   link(t,alpha,thresh.inputs[0]);link(t,thresh.outputs[0],p.inputs['Alpha'])
   if hasattr(m,'surface_render_method'):m.surface_render_method='DITHERED'
  if (pre/'normal.jpg').exists():
   q=create(t,'NormalMap',-660,-56);q.inputs['Strength'].default_value=normal;link(t,textured(t,pre/'normal.jpg',-1400,-76,True),q.inputs['Color']);nrm=q.outputs[0]
  if (pre/'rough.jpg').exists():
   r=textured(t,pre/'rough.jpg',-1400,325,True)
   r=mix(t,(rough,)*3+(1.,),r,.48,'MIX',-600,206);link(t,r,p.inputs['Roughness'])
 if noise:
  co=create(t,'TexCoord',-1570,-950);v=create(t,'TexNoise',-1180,-990)
  v.inputs['Scale'].default_value=3.4;v.inputs['Detail'].default_value=5;v.inputs['Roughness'].default_value=.68;link(t,co.outputs['Object'],v.inputs[0])
  r=create(t,'ValToRGB',-945,-946);link(t,v.outputs[0],r.inputs[0]);r.color_ramp.elements[0].position=.225;r.color_ramp.elements[0].color=(.19,.14,.11,1);r.color_ramp.elements[1].position=.722
  colour=mix(t,colour if colour else c,r.outputs[0],noise,x=-386,y=420)
  g=create(t,'TexNoise',-890,-1292);g.inputs['Scale'].default_value=122.;g.inputs['Detail'].default_value=4.;link(t,co.outputs['Object'],g.inputs[0])
  u=create(t,'Bump',-406,-208);u.inputs['Strength'].default_value=noise;u.inputs['Distance'].default_value=.0033;link(t,g.outputs[0],u.inputs['Height'])
  if nrm:link(t,nrm,u.inputs['Normal'])
  nrm=u.outputs[0]
 if colour:link(t,colour,p.inputs[0])
 if nrm:link(t,nrm,p.inputs['Normal'])
 shader=p.outputs[0]
 if translucent:
  tr=create(t,'BsdfTranslucent',10,-440);tr.inputs[0].default_value=c
  if colour:link(t,colour,tr.inputs[0])
  a=create(t,'MixShader',249,111);a.inputs[0].default_value=translucent
  if alpha:
   mul=create(t,'Math',-97,-595);mul.operation='MULTIPLY';mul.inputs[1].default_value=translucent;link(t,thresh.outputs[0],mul.inputs[0]);link(t,mul.outputs[0],a.inputs[0])
  link(t,p.outputs[0],a.inputs[1]);link(t,tr.outputs[0],a.inputs[2]);shader=a.outputs[0]
 link(t,shader,out.inputs[0]);return m
def instance(c,me,name,loc=(0,0,0),ang=0,scale=1.,tilt=(0.,0.),limit=0):
 o=b.data.objects.new(name,me);c.objects.link(o);o.location=loc;o.rotation_euler=(tilt[0],tilt[1],ang)
 o.scale=(scale,)*3 if isinstance(scale,(int,float)) else scale
 if limit:o['limit']=limit
 return o
class Mesh:
 def __init__(self):
  self.v=[];self.i=[];self.faces=[];self.uv=[];self.smooth=[];self.materials={}
 def face(self,pts,m,uv=None,smooth=False):
  if not m:raise RuntimeError('unspecified material')
  base=len(self.v);n=len(pts);self.v.extend(pts);self.faces.append(tuple(range(base,base+n)))
  self.i.append(self.materials.setdefault(m,len(self.materials)));self.smooth.append(smooth)
  if uv is None:
   a,b,c=pts[:3];bx=b[0]-a[0];by=b[1]-a[1];bz=b[2]-a[2];cx=c[0]-a[0];cy=c[1]-a[1];cz=c[2]-a[2]
   nx,ny,nz=abs(by*cz-bz*cy),abs(bz*cx-bx*cz),abs(bx*cy-by*cx)
   j,k=(0,1) if nz>=max(nx,ny) else (1,2) if nx>ny else (0,2)
   w=m.get('tile',1.);uv=[(q[j]/w,q[k]/w) for q in pts]
  self.uv.extend(uv)
 def box(self,x,y,z,w,d,h,m,a=0):
  p=[xy((x,y,z),a,i,j,k) for k in (-h/2,h/2) for i,j in [(-w/2,-d/2),(w/2,-d/2),(w/2,d/2),(-w/2,d/2)]]
  for ids in [(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]:self.face([p[i] for i in ids],m)
 def lathe(self,x,y,profile,m,n=24,a=0,zoff=0,smooth=True,caps=True):
  for i,row in enumerate(profile):
   z,r=row[:2];p=[(x+r*cos(a+j*TAU/n),y+r*sin(a+j*TAU/n),z+zoff) for j in range(n)]
   if i==0:
    if caps:self.face(p[::-1],m)
   else:
    mt=row[2] if len(row)==3 else m;tile=mt.get('tile',1.)
    for j in range(n):
     k=(j+1)%n;u=(j/n*TAU+a);w=u+TAU/n;rr=(profile[i-1][1]+r)*.5/tile;v=(z+zoff)/tile;v0=(profile[i-1][0]+zoff)/tile
     self.face([prev[j],prev[k],p[k],p[j]],mt, None if abs(v-v0)<.0001 else [(u*rr,v0),(w*rr,v0),(w*rr,v),(u*rr,v)],smooth)
   prev=p
  if caps:self.face(p,m)
 def cyl(self,x,y,z,r,h,m,n=20):self.lathe(x,y,[(0,r),(h,r)],m,n,zoff=z)
 def beam(self,a,d,r,m,n=8,end=None,caps=True,smooth=True):
  a=Vector(a);d=Vector(d);w=(d-a).normalized()
  u=w.orthogonal().normalized();v=w.cross(u);k=end if end!=None else r
  ring=[u*cos(i*TAU/n)+v*sin(i*TAU/n) for i in range(n)]
  a0=[tuple(a+q*r) for q in ring];b0=[tuple(d+q*k) for q in ring]
  if caps:self.face(a0[::-1],m);self.face(b0,m)
  tile=m.get('tile',1.);hh=(d-a).length/tile
  for i in range(n):
   j=(i+1)%n;start=i*TAU*r/n/tile;e=(i+1)*TAU*r/n/tile
   self.face([a0[i],a0[j],b0[j],b0[i]],m,[(start,0),(e,0),(e,hh),(start,hh)],smooth)
 def tube(self,pts,r,m,n=7):
  for i in range(len(pts)-1):self.beam(pts[i],pts[i+1],r,m,n,caps=False)
 def orb(self,x,y,z,r,m,n=8,k=.96):
  self.lathe(x,y,[(-k*r*cos(i*pi/n),r*max(.015,sin(i*pi/n))) for i in range(n+1)],m,n,zoff=z)
 def finish(self,name,weld=True,bevel=0):
  me=b.data.meshes.new(name);me.from_pydata(self.v,[],self.faces)
  for m in self.materials:me.materials.append(m)
  me.polygons.foreach_set('material_index',np.asarray(self.i,dtype='i'))
  me.polygons.foreach_set('use_smooth',np.asarray(self.smooth,dtype='?'))
  me.uv_layers.new(name='Metres').data.foreach_set('uv',np.asarray(self.uv,dtype='f').ravel())
  if weld:
   bm=bmesh.new();bm.from_mesh(me);bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=.000011)
   bm.normal_update()
   for e in bm.edges:
    if e.is_manifold and e.calc_face_angle(0.)>.79:e.smooth=False
   if bevel:
    edges=[e for e in bm.edges if e.is_manifold and not e.smooth and e.calc_length()>.012]
    if edges:bmesh.ops.bevel(bm,geom=edges,offset=bevel,segments=2,clamp_overlap=True,profile=.5,affect='EDGES')
   bm.to_mesh(me);bm.free()
  me.update();return me
def scene_stamp(message):
 print(message,len(S.objects),'objects',len(b.data.meshes),'meshes',round(time.monotonic()-start,1),'seconds',flush=True)
start=time.monotonic()
stone=make('M01 • Chiselled champagne limestone','fff4df',.61,asset='large_sandstone_blocks_01',uv=3.17,strength=.76,normal=.48,noise=.41,family='masonry')
chalk=make('M02 • Sandstone ashlar','fff7e7',.6,asset='white_sandstone_blocks_02',uv=3.4,strength=.76,normal=.36,noise=.48,family='masonry')
darkStone=make('M03 • Rain soaked slate','99897b',.37,asset='monastery_stone_floor',uv=2.55,strength=.88,normal=.68,noise=.16,family='masonry')
plinth=make('M04 • Traces of limewash','ead6b9',.59,asset='old_sandstone_02',uv=2.52,strength=.66,normal=.78,noise=.63,family='masonry')
copper=make('M05 • Hammered brass','c49553',.313,.79,noise=.69,family='metal')
gold=make('M06 • Gilding','ebbf77',.265,.82,noise=.31,family='metal')
iron=make('M07 • Deep bronze','45332a',.4,.68,noise=.65,family='metal')
patina=make('M08 • Oxidised bronze','276568',.443,.53,noise=.68,family='metal')
wood=make('M09 • Oiled oak','ebc399',.509,asset='weathered_brown_planks',uv=1.71,strength=.972,normal=.71,noise=.55,family='timber')
oak=make('M10 • Chestnut','d99c6a',.54,asset='wood_table_worn',uv=1.57,strength=.972,normal=.81,noise=.65,family='timber')
bark=make('M11 • Platanus','e4c7aa',.82,asset='bark_platanus',uv=1.17,strength=1,normal=.94,noise=.4,family='timber')
soil=make('M12 • Damp loam','815f45',.79,asset='dirt_floor',uv=1.25,strength=.98,normal=1.,noise=.74,family='soil')
slate=make('M13 • Blue roof slate','7392a5',.45,asset='roof_slates_02',uv=3.2,strength=.88,noise=.21,family='roof')
lamp=make('M14 • Beeswax glass','ffbf62',.25,.06,4.8,family='light')
raku=make('M15 • Enamel','164f56',.19,.23,coat=.62,noise=.31,family='enamel')
enamel=make('M16 • Midnight blue','132b3a',.31,.23,coat=.34,noise=.31,family='enamel')
penny=make('M17 • Burnished red copper','a4522f',.37,.66,noise=.62,family='metal')
background=collection('11  /  Hauts quartiers  •  丘の街並み')
garden=collection('12  /  Jardin  •  中庭の花壇')
shop=collection('13  /  Halle  •  青果と陶器の市')
facade=collection('14  /  Orfèvrerie  •  石工と彫金')
weave=collection('15  /  Draperies  •  染め織り')
breeze=collection('16  /  Brise  •  夕風')
run('plants.py')
for module in os.getenv('MODULES','gardens heroes tilth droplets daylight market weather paving masonry interiors sky district gates clocktower fountains company south trading goods cooper avenue canal streetlife plumage benches trees bridge landscape foothills motion basket wind atmosphere').split():
 run(module+'.py');scene_stamp(module)
b.context.view_layer.update()
scene_stamp('ready')
if os.getenv('SAVE','0')=='1':
 b.ops.outliner.orphans_purge(do_local_ids=True,do_linked_ids=True,do_recursive=True)
 b.context.preferences.filepaths.save_version=0
 b.ops.file.pack_all()
 bpyout=Path(os.environ.get('SAVEFILE',str(D/'04_Cloister.blend'))).resolve()
 b.ops.wm.save_as_mainfile(filepath=str(bpyout),compress=os.getenv('PACK','1')=='1')
 scene_stamp('saved')
