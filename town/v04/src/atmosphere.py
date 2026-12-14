"""Open-air daylight. Clear the compositor mist and keep the photographic
sky visible all the way to the zenith. No extra ceiling, fog or colour veil.
"""
S['fade_rate']=0.
S.view_layers[0].use_pass_mist=False
def remove_oldfog():
 t=S.compositing_node_group;t.name='Daylight / subtle halation'
 lay=next(n for n in t.nodes if n.type=='R_LAYERS');lay.location.x=-184
 glare=next(n for n in t.nodes if n.type=='GLARE')
 link(t,lay.outputs['Image'],glare.inputs['Image'])
 for n in list(t.nodes):
  if n!=lay and n!=glare and n.type!='GROUP_OUTPUT':t.nodes.remove(n)
remove_oldfog()

def open_air():
 for e in S.compositing_node_group.nodes:
  if e.type=='GLARE':
   e.inputs['Strength'].default_value=.114;e.inputs['Threshold'].default_value=1.91
 S.world.mist_settings.use_mist=False
 S.view_settings.look=os.getenv('LOOK','AgX - Medium High Contrast')
 S.view_settings.exposure=envnum('EV',.369)
open_air()
