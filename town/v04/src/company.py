"""Travellers by the cloth market. Mesh layers, no billboard or face card."""
import importlib.util
spec=importlib.util.spec_from_file_location('bodymotion',src/'bodymotion.py')
anatomy=importlib.util.module_from_spec(spec);spec.loader.exec_module(anatomy)
@lru_cache(None)
def costume_mat(key,asset,tint):
 skin=key=='skin';eyes=key=='iris';hair=key in ['hair','lashes','brow','whisker'];leather=key in ['boot','strap']
 wool=not (skin or eyes or hair or leather)
 tone='faeae1' if skin else 'f7f3ea' if eyes else tint
 strength=1. if skin or eyes else .923 if hair else .83 if key in ('suit','coat','whisker','eyebrow') else .711 if hair else .654
 family='face' if skin else 'eyes' if eyes else 'hair' if hair else 'leather' if leather else 'garment'
 m=make('Cast / '+key+' '+tint+' '+asset[6:24],tone,.492 if skin else .156 if eyes else .468 if hair or leather else .69,
    asset=asset,normal=.527,coat=.019 if skin else .413 if eyes else .016 if leather else .0,strength=strength,family=family,noise=.0 if skin or eyes or hair else .309)
 m['part']=key;t=m.node_tree;p=bsdf(m)
 if skin:
  p.inputs['Specular IOR Level'].default_value=.334
  p.inputs['Subsurface Weight'].default_value=.266;p.inputs['Subsurface Scale'].default_value=.00146
  p.inputs['Subsurface Radius'].default_value=(1.,.426,.224)
  co=create(t,'TexCoord',-1136,-831);g=fractal(t,co.outputs['Object'],1196,3,-915,-824)
  h=create(t,'Bump',-348,-262);h.inputs['Strength'].default_value=.272;h.inputs['Distance'].default_value=.000156;link(t,g,h.inputs['Height']);link(t,h.outputs[0],p.inputs['Normal'])
 elif hair:
  p.inputs['Specular IOR Level'].default_value=.181
  p.inputs['Sheen Weight'].default_value=.046
  p.inputs['Roughness'].default_value=.522
 elif wool:
  if key=='fastener':p.inputs['Metallic'].default_value=.684
  if asset and key in ('shirt','skirt','breeches'):
   c=next(n for n in t.nodes if n.type=='TEX_IMAGE' and n.image.name.endswith('colour.jpg'))
   targets=[l.to_socket for l in c.outputs[0].links]
   clean=create(t,'HueSaturation',-1116,1048);clean.inputs['Saturation'].default_value=.184;clean.inputs['Value'].default_value=1.34
   link(t,c.outputs[0],clean.inputs['Color'])
   for e in targets:link(t,clean.outputs[0],e)
  p.inputs['Sheen Weight'].default_value=.123;p.inputs['Sheen Roughness'].default_value=.751
  p.inputs['Specular IOR Level'].default_value=.179
  co=create(t,'TexCoord',-2016,-761);g=fractal(t,co.outputs['Object'],376.,4,-1380,-96)
  h=create(t,'Bump',-381,-668);h.inputs['Strength'].default_value=.37;h.inputs['Distance'].default_value=.000817;link(t,g,h.inputs['Height'])
  n=p.inputs['Normal']
  if n.links:link(t,n.links[0].from_socket,h.inputs['Normal'])
  link(t,h.outputs[0],p.inputs['Normal'])
  tinted=create(t,'ObjectInfo',-571,1357);c=p.inputs[0]
  col=mix(t,c.links[0].from_socket if c.links else tuple(c.default_value),tinted.outputs['Color'],.925,x=-106,y=1097);link(t,col,p.inputs[0])
 return m
@lru_cache(None)
def actor(name):
 info=anatomy.costume(name)
 v=anatomy.adult(name,0.,5.)
 me=b.data.meshes.new('Cast / '+name)
 me.from_pydata(v.tolist(),[],info['tri'].tolist())
 for mm in json.loads(str(info['mats'])):me.materials.append(costume_mat(**mm))
 me.polygons.foreach_set('material_index',info['slots'].astype('i'))
 me.uv_layers.new(name='Tailored').data.foreach_set('uv',np.ascontiguousarray(info['tc'],'f').ravel())
 me.polygons.foreach_set('use_smooth',np.ones(len(info['tri']),'?'))
 me['actor']=name;me['movement']='skirt' if 'skirt' in info['ranges'] else 'trouser'
 me.update();return me
