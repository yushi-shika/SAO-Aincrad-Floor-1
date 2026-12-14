"""Millimetre lenses. A thin droplet bonded to a translucent petal has a
negligible absorption path. Blend the transmitted petal colour with the
refracted ray and the Fresnel lobe. Keep its projected shadow transparent
so a ray crossing the petal twice never produces a black caustic."""
def beading():
 dew=b.data.materials['Botany • droplets']
 t=dew.node_tree;shader=next(n for n in t.nodes if n.type=='BSDF_PRINCIPLED')
 out=next(m for m in t.nodes if m.type=='OUTPUT_MATERIAL')
 light=create(t,'LightPath',-260,1003)
 transmit=create(t,'BsdfTransparent',-71,682)
 transmit.inputs[0].default_value=(.987,.986,.985,1.)
 diffuse=create(t,'MixShader',331,757);diffuse.inputs[0].default_value=.274
 link(t,transmit.outputs[0],diffuse.inputs[1]);link(t,shader.outputs[0],diffuse.inputs[2])
 fresnel=create(t,'Fresnel',207,1233);fresnel.inputs['IOR'].default_value=1.333
 spec=create(t,'BsdfAnisotropic',343,392);spec.inputs['Color'].default_value=(1.,.998,.994,1.);spec.inputs['Roughness'].default_value=.044
 surface=create(t,'MixShader',749,781);link(t,fresnel.outputs[0],surface.inputs[0])
 link(t,diffuse.outputs[0],surface.inputs[1]);link(t,spec.outputs[0],surface.inputs[2])
 mask=create(t,'MixShader',1013,812)
 link(t,light.outputs['Is Shadow Ray'],mask.inputs[0]);link(t,surface.outputs[0],mask.inputs[1]);link(t,transmit.outputs[0],mask.inputs[2])
 link(t,mask.outputs[0],out.inputs[0]);out.location.x=1292
beading()
