# A broad cool fill from the open square, with distinct pools of warm spill below each tree.
def bounce(name,xyz,target,energy,size,col):
 d=b.data.lights.new(name,'AREA');d.shape='DISK';d.size=size;d.energy=energy;d.color=col
 d.specular_factor=.51
 o=b.data.objects.new(name,d);garden.objects.link(o);o.location=xyz;o.rotation_euler=(Vector(target)-Vector(xyz)).to_track_quat('-Z','Y').to_euler()
 return o
S.view_settings.look='AgX - Medium High Contrast';S.view_settings.exposure=.39
S.world.node_tree.nodes.get('Background').inputs[1].default_value=.54
for l in b.data.lights:
 if l.name.startswith('Garden • diffuse'):l.energy=98;l.shadow_soft_size=2.66
 if l.name.startswith('Garden • rose'):l.energy=28
 if l.name.startswith('Garden • urn'):l.energy=23;l.color=(1,.807,.638)
 if l.type=='SUN':l.angle=.041;l.energy=4.05
for j,(ctr,az) in enumerate(beds):
 for k in range(3):
  a=az+TAU*k/3+.17
  pt=xy(ctr,a,3.33,.0,2.36);target=xy(ctr,a,1.59,.0,1.11)
  bounce('Garden • light on petals',pt,target,65,2.84,(.99,.847,.661) if k==0 else (.747,.85,1.))
