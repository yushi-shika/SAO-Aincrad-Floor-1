"""Feathered close pairs. Sample tangential vanes in the plumage of the
CC0 city pigeon. Centres follow the same articulated peck as the body.
No camera-facing cards. The small eye highlights reflect the actual sky."""
def pigeon_coat(body):
 d=np.load(L/'people_city-pigeon'/'geo.npz')
 pt=d['xyz'];ids=d['idx'];norm=d['normal'];uv=d['uv']
 tri=pt[ids];N=norm[ids];tex=uv[ids]
 centroid=tri.mean(1);x,y,z=centroid.T
 area=np.linalg.norm(np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0]),axis=1)*.5
 def unit(u):return u/np.maximum(1.e-9,np.linalg.norm(u,axis=1,keepdims=True))
 g=np.random.default_rng(72146)
 safe=(z>.186)&(y>-.432)&~((z>.894)&(y<-.353))&(y<.421)
 weights=area*safe*(np.where(z>.692,2.71,1.)+np.where(np.abs(x)>.19,.71,.0))
 n=5700;sample=g.choice(len(tri),n,p=weights/weights.sum())
 ab=g.uniform(0.,1.,(n,2));ab=np.where(ab.sum(1)[:,None]>1.,1-ab,ab)
 bary=np.column_stack([1-ab.sum(1),ab])
 P=np.einsum('ij,ijk->ik',bary,tri[sample]);F=unit(np.einsum('ij,ijk->ik',bary,N[sample]))
 U=np.einsum('ij,ijk->ik',bary,tex[sample])
 x,y,z=P.T
 # Feather tracts sweep toward the tail on the wings. Neck and breast
 # feathers are smaller and lie downwards, overlapping the row beneath.
 back=np.clip(1.-(z-.518)/.171,0.,1.)*np.clip((y+.41)/.38,0.,1.)
 A=unit(np.stack([.174*x+.096*g.normal(size=n),.381+back*.671,-.963+.784*back+.11*g.normal(size=n)],axis=1))
 B=unit(np.cross(A,F));A=unit(np.cross(F,B));size=g.uniform(.833,1.22,n)[:,None]
 length=(.019+.027*back[:,None])*size
 width=(.0046+.0056*back[:,None])*size
 altitude=(.00184+.00164*back[:,None])*size
 base=P-F*(.00151*size)-A*(.22*length)
 mid=P+A*(.23*length)+F*(altitude*.527)
 l=mid+width*B;r=mid-width*B
 root=P+A*.317*length+F*altitude
 end=P+A*.702*length+F*altitude*1.174
 left=end-A*.132*length+B*.59*width-F*altitude*.431
 right=end-A*.132*length-B*.59*width-F*altitude*.439
 verts=np.stack([base,l,root,r,left,end,right],axis=1)
 idx=np.asarray([[0,1,2],[0,2,3],[1,4,2],[2,4,5],[2,5,6],[2,6,3]],dtype='i')
 v=verts.reshape(-1,3);edges=(idx[None,:,:]+np.arange(n)[:,None,None]*7).reshape(-1,3)
 feather=body.materials[0].copy();feather.name='Bird / coverts'
 p=bsdf(feather);p.inputs['Sheen Weight'].default_value=.172;p.inputs['Sheen Roughness'].default_value=.746;p.inputs['Specular IOR Level'].default_value=.298
 p.inputs['Roughness'].default_value=.542
 t=feather.node_tree
 for inp in ['Roughness','Normal']:
  for lnk in list(p.inputs[inp].links):t.links.remove(lnk)
 # Transfer colour at the root and vary the sheen down each barb.
 texmap=create(t,'UVMap',-1727,1399);texmap.uv_map='Barbs'
 s=create(t,'SeparateXYZ',-1512,1433);link(t,texmap.outputs[0],s.inputs[0])
 grad=ramp(t,s.outputs[1],.23,1.,'a49c96','fffef8',-992,1489)
 link(t,mix(t,p.inputs[0].links[0].from_socket,grad,.463,x=-268,y=1014),p.inputs[0])
 bmesh_temp=Mesh()
 # Pure lacquer over each iris. The sclera and eye ring remain in the
 # underlying photograph. Use a convex surface for glancing highlights.
 glass=make('Bird / cornea','191310',.083,.083,coat=.825,family='eyes')
 bsdf(glass).inputs['Coat Roughness'].default_value=.071
 irid=make('Bird / golden iris','9f4b18',.176,.116,coat=.486,family='eyes')
 for sign in (-1,1):
  c=Vector((sign*.065,-.399,.954));axis=Vector((sign,.017,.277)).normalized();u=axis.orthogonal().normalized();w=axis.cross(u)
  for i,(h,r0) in enumerate([(-.004,.018),(.003,.0161),(.005,.0118),(.0065,.0099),(.008,.0005)]):
   ring=[c+h*axis+r0*(u*cos(j*TAU/21)+w*sin(j*TAU/21)) for j in range(21)]
   if i:
    for l in range(21):
     k=(l+1)%21
     bmesh_temp.face([pr[l],pr[k],ring[k],ring[l]],irid if i<3 else glass,smooth=True)
   pr=ring
 me=b.data.meshes.new('Bird / flight feathers')
 sk=np.stack([F,F+(.166*B),F,F-.166*B,F+.172*B,F+.073*A,F-.172*B],axis=1).reshape(-1,3)
 result=np.vstack([pt,v,np.array([tuple(q) for q in bmesh_temp.v])]);nf=len(ids);ne=len(edges);nc=len(bmesh_temp.faces)
 me.from_pydata(result.tolist(),[],ids.tolist()+(edges+len(pt)).tolist()+(np.asarray(bmesh_temp.faces)+len(pt)+len(v)).tolist())
 for m in [body.materials[0],feather,*bmesh_temp.materials]:me.materials.append(m)
 mi=np.r_[np.zeros(nf,'i'),np.ones(ne,'i'),np.asarray(bmesh_temp.i,dtype='i')+2]
 me.polygons.foreach_set('material_index',mi.astype('i'))
 me.polygons.foreach_set('use_smooth',np.ones(nf+ne+nc,dtype='?'))
 coords=np.vstack([tex.reshape(-1,2),np.repeat(U,len(idx)*3,axis=0),np.asarray(bmesh_temp.uv)]).astype('f')
 me.uv_layers.new(name='Weaving').data.foreach_set('uv',coords.ravel())
 extra=np.zeros_like(coords);extra[nf*3:(nf+ne)*3]=np.tile(np.float32([(0.,0.),(.01,.532),(.5,.643),(.99,.532),(.171,.84),(.5,1.),(.829,.84)])[idx].reshape(-1,2),(n,1))
 me.uv_layers.new(name='Barbs').data.foreach_set('uv',extra.ravel())
 me.uv_layers.active_index=0;me.uv_layers[0].active_render=True
 me.update()
 me.normals_split_custom_set_from_vertices(np.vstack([norm,unit(sk),np.zeros((len(bmesh_temp.v),3))]).tolist())
 me['movement']='bird';me['down']=True
 return me
def select_pigeons():
 birds=objects('C02');coated=pigeon_coat(birds[0].data)
 for o in birds:
  x,y,z=o.location
  if hypot(x+8.295565,y-18.944588)<.04:o.location.y-=.918
  if (x+19.72)**2+(y-31.176)**2<6.:o.data=coated
  o.location.z=(.0166 if o.location.length<66.8 else .014)
  o['bind']=(*o.location,float(o.rotation_euler.z))
 # A few crumbs caught in the grout where the pigeons find them.
 g=Random(7836);q=Mesh()
 for i in range(56):
  a=g.random()*TAU;r=g.uniform(.092,1.48)
  pos=(r*cos(a),r*sin(a),.0182)
  q.orb(*pos,g.uniform(.002,.0085),g.choice([loams[1],calico[3],hide]),5,k=g.uniform(.555,1.19))
 instance(people,q.finish('Course / crumbs',False),'C05 • Crumbs',(-19.809,31.473,0.),limit=31)
select_pigeons()
