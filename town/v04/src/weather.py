# Seven materials belonging to a single urban climate. The same stone weathers
# at the base of the column, along joints and below the coping drip line.
def maths(t,action,a,b=None,x=-340,y=0):
 n=create(t,'Math',x,y);n.operation=action
 for i,v in enumerate((a,b)):
  if v is None:continue
  if isinstance(v,(int,float)):n.inputs[i].default_value=v
  else:link(t,v,n.inputs[i])
 return n.outputs[0]
def ramp(t,v,low,hi,ca,cb,x,y):
 if low<0 or hi>1:
  v=maths(t,'DIVIDE',maths(t,'SUBTRACT',v,low,x-483,y-94),hi-low,x-244,y-77)
  low=0.;hi=1.
 q=create(t,'ValToRGB',x,y);r=q.color_ramp;r.interpolation='EASE'
 for idx,f in enumerate([ca,cb]):
  r.elements[idx].position=(low,hi)[idx];r.elements[idx].color=srgb(f) if type(f)==str else (f,f,f,1.)
 link(t,v,q.inputs[0]);return q.outputs[0]
def fractal(t,source,scale,detail,x,y,roughness=.65):
 n=create(t,'TexNoise',x,y);n.inputs['Scale'].default_value=scale;n.inputs['Detail'].default_value=detail;n.inputs['Roughness'].default_value=roughness
 link(t,source,n.inputs[0]);return n.outputs[0]
def exposed(m,level=1.,edge=.22):
 t=m.node_tree;p=next(n for n in t.nodes if n.type=='BSDF_PRINCIPLED')
 coord=create(t,'NewGeometry',-3320,815);xyz=coord.outputs['Position']
 s=create(t,'SeparateXYZ',-2900,1140);link(t,xyz,s.inputs[0]);z=s.outputs[2]
 vv=create(t,'VectorMath',-3110,770);vv.operation='MULTIPLY';vv.inputs[1].default_value=(1.9,1.9,.223);link(t,xyz,vv.inputs[0])
 drips=fractal(t,vv.outputs[0],4.1,6,-2875,680)
 stain=fractal(t,xyz,2.5,6,-2875,272)
 zm=maths(t,'ADD',z,maths(t,'MULTIPLY',stain,.76,-2470,221),-2150,704)
 wash=ramp(t,zm,.50,1.014,'79684d','ffffff',-1890,534)
 mark=ramp(t,drips,.293,.512,'b9a58e','ffffff',-2067,1030)
 v=p.inputs[0];c=v.links[0].from_socket if v.is_linked else tuple(v.default_value)
 dark=mix(t,c,wash,level,'MULTIPLY',-960,1254);var=mix(t,dark,mark,level,'MULTIPLY',-608,1268)
 bright=mix(t,var,ramp(t,coord.outputs['Pointiness'],.42,.58,'898477','f8e6cf',-1060,1704),edge,'MULTIPLY',-301,1247)
 link(t,bright,v)
 m['weather']=level
def aged_metal(m):
 t=m.node_tree;p=next(n for n in t.nodes if n.type=='BSDF_PRINCIPLED')
 coord=create(t,'NewGeometry',-2670,800);xyz=coord.outputs['Position']
 grit=fractal(t,xyz,7.2,6,-2120,760,.72)
 frost=ramp(t,grit,.52,.70,.026,.74,-1520,1022)
 v=p.inputs[0];c=v.links[0].from_socket if v.is_linked else tuple(v.default_value)
 q=create(t,'MixRGB',-390,1050);q.blend_type='MIX';link(t,frost,q.inputs[0])
 if type(c)==tuple:q.inputs[1].default_value=c
 else:link(t,c,q.inputs[1])
 q.inputs[2].default_value=srgb('486e60');link(t,q.outputs[0],v)
 rough=ramp(t,grit,.29,.69,.242,.612,-890,1224)
 link(t,rough,p.inputs['Roughness']);m['weather']=.75
def wet(m):
 t=m.node_tree;p=next(n for n in t.nodes if n.type=='BSDF_PRINCIPLED')
 coord=create(t,'NewGeometry',-2960,1058);xyz=coord.outputs['Position']
 # Rain collects in low spots. Exposed aggregate remains visible through the film.
 lows=fractal(t,xyz,.29,5,-2500,1539,.59);grit=fractal(t,xyz,4.69,4,-2500,1014)
 line=maths(t,'ADD',lows,maths(t,'MULTIPLY',grit,.171,-2201,1195),-1870,1403)
 link(t,ramp(t,line,.585,.688,.669,.215,-1310,1440),p.inputs['Roughness'])
 link(t,ramp(t,line,.602,.708,.02,.786,-1260,1703),p.inputs['Coat Weight'])
 link(t,ramp(t,line,.603,.711,.447,.106,-997,1500),p.inputs['Coat Roughness'])
 normal=create(t,'Bump',-311,1750);normal.inputs['Strength'].default_value=.43;normal.inputs['Distance'].default_value=.0025
 link(t,grit,normal.inputs['Height']);link(t,normal.outputs[0],p.inputs['Coat Normal'])
 v=p.inputs[0];C=v.links[0].from_socket;colour=mix(t,C,ramp(t,line,.588,.707,'fffdf6','807874',-1590,2060),.924,'MULTIPLY',-538,1454)
 link(t,colour,v);m['wet']=1
def bsdf(m):return next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
mortar=make('M19 • Charcoal joints','595048',.83,asset='rock_surface',uv=1.43,strength=.81,noise=.6,family='mortar')
salt=make('M20 • Scalloped Portland','f6ead9',.53,asset='worn_rock_natural_01',uv=1.26,strength=.59,noise=.52,normal=.62,family='masonry')
ivory=make('M21 • Veined calcite','f9eddf',.49,asset='marble_rock_01',uv=3.62,strength=.53,noise=.33,normal=.22,family='masonry')
stained=make('M22 • Oxidised rail','858070',.53,.53,asset='green_metal_rust',uv=1.84,strength=.83,noise=.39,normal=.76,family='metal')
sand=make('M23 • Column drip line','e5c9b0',.6,asset='white_plaster_rough_01',uv=2.19,strength=.61,noise=.54,family='masonry')
weathered=make('M24 • Oak rail','d4ae8c',.47,asset='weathered_brown_planks',uv=2.5,strength=.86,noise=.45,family='timber')
rock=make('M25 • Fossil marble','e6dac7',.53,asset='rock_surface',uv=1.81,strength=.41,noise=.46,normal=.69,family='masonry')
stepslat=make('M26 • Blue slate','8a8583',.48,asset='dark_rock_02',uv=2.1,strength=.55,noise=.39,normal=.51,family='masonry')
cloud=make('M27 • Lemon limewash','eee0cf',.59,asset='worn_cracked_plaster',uv=2.19,strength=.56,noise=.32,normal=.4,family='masonry')
for m in [stone,plinth,chalk,salt,ivory,sand,weathered,rock,stepslat,cloud,darkStone]:exposed(m,.623)
for m in [iron,brass if 'brass' in globals() else patina,copper,gold,patina,penny]:aged_metal(m)
for name in ['Travertine • pale','Blush sandstone','Weathered • vault','Honey limestone • coursed','Cedar','Umber','Blue schist']:
 m=b.data.materials.get(name)
 if m:exposed(m,.61)
for name in ['Gilt edges','Pale gold','Burnished copper','Aged bronze','Verdigris']:
 m=b.data.materials.get(name)
 if m:aged_metal(m)
for name,flux in [('Luminous aqua',1.71),('Honey glass',3.5),('Ivory glass',1.69),('Filament',6.9)]:
 m=b.data.materials.get(name)
 if m:bsdf(m).inputs['Emission Strength'].default_value=flux
# Soften the repeated bright window-wall effect. Roof tiles and bands get their own metric grain.
for m in b.data.materials:
 if m.name.startswith('Glazing'):
  p=bsdf(m);s=p.inputs['Emission Strength'];v=s.links[0].from_socket if s.is_linked else s.default_value
  link(m.node_tree,maths(m.node_tree,'MULTIPLY',v,.38,-410,1301),s)
  p.inputs['Metallic'].default_value=.11
 if m.name.startswith('Clay tile '):
  m['asset']='clay_roof_tiles_02';m['mix']=.83;m['tile']=4.;m['family']='roof'
for name,val in [('Tower facade',.75),('Tower •',.7),('Crystal',.5)]:
 for l in b.data.lights:
  if l.name.startswith(name):l.energy*=val
