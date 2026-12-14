"""Check a packed walk in memory with the actual controller. Run after sightlines.py.
work/v4/py/bin/python -B town/v04/src/orchard_check.py
Use --draft for a read-only preview of geometry before relinking the walk.
A draft can validate surfaces but makes no claims about the visibility bake.
"""
import json, sys, subprocess
from pathlib import Path
import numpy as np
import shapely as sh
import sightlines as s
import orchard, orchard_road as road
from reduce import ptr,vdec,tdec

DATA=s.D
OBJECTS={o['k']:o for o in DATA['objects'] if o['k'].startswith(('O','K2')) or o['k']=='R17'}
BUNDLE=s.binary
SRC=Path(__file__).resolve().parent

def draft():
    # Do not invoke assemble, write a district or replace a visibility mask.
    # Reuse the real packer entirely in memory along with the archive's R17.
    from clusters import pack,compressed
    starts=[o.copy() for o in DATA['objects'][:425]]
    for o in starts:o['instances']=[p for p in o['instances'] if not p[14].get('orchard')]
    raw=bytearray()
    orchard.populate(starts,raw,pack,None)
    for obj in starts[425:]:
        for g in obj['groups']:
            for b in g['levels']:b['bank']=len(BUNDLE)
        OBJECTS[obj['k']]=compressed(obj)
    BUNDLE.append(bytes(raw))
    DATA['objects']=starts

def unpack(key):
    obj=OBJECTS[key] if isinstance(key,str) else key
    g=obj['groups'][0]
    b=g['levels'][0]
    raw=np.frombuffer(BUNDLE[b['bank']],dtype='B',offset=b['o'],count=b['v']+b['t'])
    v=np.empty((b['n'],b['w']//2),'<u2')
    t=np.empty((b['f'],3),'<u4')
    assert not vdec(ptr(v),len(v),b['w'],ptr(raw),b['v'])
    assert not tdec(ptr(t),t.size,4,ptr(raw)+b['v'],b['t'])
    p=np.asarray(b['base'])+np.asarray(b['span'])*v[:,[0,1,2,4,5]]/65535.
    return p,t

def world(key,start=0.):
    p,t=unpack(key)
    chunks=[]
    for pose in OBJECTS[key]['instances']:
        if pose[1]<start:continue
        a,at=s.transform(pose)
        chunks.append((p[:,:3]@a.T+at)[t])
    return np.concatenate(chunks)

class TIN:
    """Project arbitrary XY points onto the highest nonvertical face."""
    def __init__(self,tri):
        a=tri[:,1,:]-tri[:,0,:]
        b=tri[:,2,:]-tri[:,0,:]
        n=np.cross(a,b)
        keep=abs(n[:,2])>1.e-10
        self.tri=tri[keep]
        self.n=n[keep]
        self.tree=sh.STRtree(sh.polygons(self.tri[:,:,:2]))
    def __call__(self,x,y):
        xy=np.column_stack((x,y))
        k,t=self.tree.query(sh.points(xy),predicate='covered_by')
        v,n=self.tri[t,0],self.n[t]
        z=v[:,2]-np.sum(n[:,:2]*(xy[k]-v[:,:2]),axis=1)/n[:,2]
        high=np.full(len(xy),-np.inf)
        np.maximum.at(high,k,z)
        return high

def crosses(tri,A,B):
    ray=B-A
    origin=tri[:,0]
    e1=tri[:,1]-origin
    e2=tri[:,2]-origin
    h=np.cross(ray,e2)
    den=np.einsum('ij,ij->i',e1,h)
    col=abs(den)<1.e-10
    den[col]=1.
    q=A-origin
    u=np.einsum('ij,ij->i',q,h)/den
    k=np.cross(q,e1)
    v=np.einsum('j,ij->i',ray,k)/den
    t=np.einsum('ij,ij->i',e2,k)/den
    return int(np.count_nonzero((~col)&(u>=0)&(v>=0)&(u+v<=1)&(t>0.)&(t<1.)))

def walk_points():
    js="""
    import {free,ground} from './traverse.js';
    const p=[];
    for (let j=0;j<=2110;j++) {
      const y=212.5+j*.25;
      for(let i=-108;i<=270;i++){
        const x=i*.25+.0037;
        if(free(x,y))p.push(x,y,ground(x,y));
      }
    }
    process.stdout.write(Buffer.from(new Float64Array(p).buffer));
    """
    result=subprocess.check_output(['node','--no-warnings','--input-type=module','-e',js],cwd=SRC)
    return np.frombuffer(result,dtype='<f8').reshape(-1,3)

def connected(report):
    # Point samples cannot catch a pin-sized pocket enclosed by two round
    # rocks. Construct the actual centre domain for a walker and for the
    # wider margins used by the map planner. All components must connect.
    js="import {plan} from './traverse.js';process.stdout.write(JSON.stringify(plan))"
    plan=json.loads(subprocess.check_output(['node','--no-warnings','--input-type=module','-e',js],cwd=SRC))
    outline=sh.Polygon(plan['outline']).intersection(sh.box(-125.,331.,125.,750.))
    solids=[sh.Polygon(p['points']) for p in plan['obstacles'] if max(v[1] for v in p['points'])>330.]
    circles=[p for p in plan['circles'] if p['y']>330.]
    result=[]
    for radius in (.29,.30,.36,.40):
        holes=[p.buffer(radius,quad_segs=33) for p in solids]
        holes.extend(sh.Point(p['x'],p['y']).buffer(p['r']+radius,quad_segs=33) for p in circles)
        free=outline.buffer(-radius,quad_segs=33).difference(sh.union_all(holes))
        result.append(dict(radiusM=radius,connected=bool(free.geom_type=='Polygon'),areaM2=round(free.area,1)))
    report['outsideWalk']=result
    assert all(v['connected'] for v in result)

def visibility(points,report):
    c=DATA['sight']
    base,cols,rows,count,stride=c['base'],c['width'],c['height'],c['tiles'],c['bytes']
    a=BUNDLE[0][base:]
    assert len(a)==2*(rows*cols+count)+count*stride
    index=np.frombuffer(a,'<u2',rows*cols).reshape(rows,cols)
    heights=np.frombuffer(a,'<u2',count,rows*cols*2)/1000.
    encoded=np.frombuffer(a,'B',count*stride,(rows*cols+count)*2).reshape(count,stride)
    bits=np.bitwise_xor.accumulate(encoded,axis=0)
    view,reference,left,bottom=s.areas(c['size'])
    assert c['left']==left and c['bottom']==bottom
    assert np.array_equal(reference,index)
    assert np.allclose(heights,view[:,2],atol=1e-6)
    x,y,z=points.T
    i,j=np.floor(points[:,:2]/c['size']).astype(int).T
    tiles=index[j-bottom,i-left].astype(int)-1
    assert (tiles>=0).all()
    high=max(float(np.max(abs(z+offset-heights[tiles]))) for offset in (.90,1.69))
    assert high<1.034
    checked={}
    for name in ('O01','O02','O03','O04','R17','K21','K22','K23','K24'):
        key=OBJECTS[name]['sight']
        # Static bridge and orchard panels must remain visible from the
        # central street. The large grass patch is not an opaque wall.
        flags=(bits[:,key//8]>>(key%8))&1
        corridor=(y>=309.) & (abs(x-road.lane(y))<1.72)
        hidden=int(flags[tiles[corridor]].sum())
        checked[name]=hidden
        assert not hidden,(name,hidden)
    report['walkSamples']=len(x)
    report['tilesTotal']=count
    report['tilesSampled']=len(np.unique(tiles))
    report['maxEyeExcursionM']=round(high,5)
    report['falseOcclusionsOnApproach']=checked

def near_survey(points,report):
    gate=world('O01')
    piers=world('O02')
    land=world('O03')
    dirt=world('O04')
    x,y,z=points[points[:,1]>=335.5].T
    grass=TIN(land)(x,y)
    soil=TIN(dirt)(x,y)
    top=np.maximum(soil,grass)
    ok=np.isfinite(top)
    err=np.abs(z[ok]-top[ok])
    report['packedGroundSamples']=len(x)
    report['maxContactErrorM']=round(float(err.max()),6)
    report['openSeams']=int((~ok).sum())
    assert not report['openSeams']
    assert err.max()<.0017
    gate_width=float(2.*abs(gate[:,:,0]).min())
    assert abs(gate_width-4.206)<.001
    report['gateWidthM']=round(gate_width,5)
    pp,_=unpack('O04')
    lateral=np.abs(pp[:,3]*2.73-(pp[:,0]-road.lane(pp[:,1])))
    report['maxTrackErrorM']=round(float(lateral.max()),6)
    assert lateral.max()<.0019
    line=np.concatenate([gate,piers,land,dirt])
    eye=lambda y:np.array([road.lane(y),y,road.height(road.lane(y),y)+1.62])
    rays=[(np.array([0.,328.4,1.917]),eye(352.)),(eye(415.),np.array([0.,334.61,1.672])),
          (eye(425.),eye(374.)),(eye(380.),eye(415.)),(eye(540.),eye(415.)),
          (eye(536.),eye(630.)),(eye(724.),eye(648.)),(eye(740.),eye(724.)),
          (eye(724.),np.array([0.,309.,12.]))]
    report['blockedForwardAndReturnRays']=[crosses(line,a,b) for a,b in rays]
    assert not any(report['blockedForwardAndReturnRays'])
    # Actual packed bridge setts differ slightly from the original slab.
    deck=np.concatenate([world('R17'),world('O07',330.),world('O08',330.),dirt,piers])
    deck=deck[(deck[:,:,2].min(axis=1)<.11)&(deck[:,:,2].max(axis=1)<.24)]
    deck=deck[deck[:,:,1].max(axis=1)>334.]
    y=np.arange(334.525,336.1,.002)
    x=np.array([-4.,-2.,0.,2.,4.])
    X,Y=np.meshgrid(x,y)
    stepped=TIN(deck)(X.ravel(),Y.ravel()).reshape(X.shape)
    assert np.isfinite(stepped).all()
    report['maxPackedBridgeStepM']=round(float(abs(np.diff(stepped,axis=0)).max()),6)
    assert report['maxPackedBridgeStepM']<.05
    return TIN(dirt),TIN(land)

def shelters(local,turf,report):
    # Check the near meshes and reduced tiers against the same wall, post
    # and bench footprints that give the walking controller its clearance.
    from mileposts import obstacles,SHELTER
    faces,discs=obstacles()
    envelope=sh.union_all([sh.Polygon(q) for q in faces]+[sh.Point(x,y).buffer(r) for x,y,r in discs])
    x0,y0=SHELTER
    sx,sy=np.meshgrid(np.arange(x0-.44,x0+.39,.02),np.arange(y0-3.3,y0+3.31,.02))
    sx,sy=sx.ravel(),sy.ravel()
    reach={}
    clearances=[]
    for key in ('K21','K22','K23','K24'):
        reach[key]=[]
        obj=OBJECTS[key]
        # All four source meshes are in floor coordinates, without a
        # second instance transform. A future reposition should be explicit.
        assert len(obj['instances'])==1 and np.allclose(obj['instances'][0][:10],[0,0,0,0,0,0,1,1,1,1])
        for b in s.all_levels(obj['groups'][0]):
            tri=s.polygons(b)
            v=np.unique(tri.reshape(-1,3),axis=0)
            x,y,z=v.T
            height=z-np.maximum(turf(x,y),local(x,y))
            xy=v[(height>.045)&(height<1.835),:2]
            d=float(sh.distance(sh.points(xy),envelope).max())
            reach[key].append(round(d,5))
            assert d<.03,(key,d)
            if key=='K24':
                # Project the first roof surface from below, down the
                # exact central path used in the JS shelter walk.
                h=-TIN(-tri)(-sx,-sy)-turf(sx,sy)
                clearances.append(round(float(h.min()),4))
                assert np.isfinite(h).sum()>len(h)*.77 and h.min()>2.1
    report['maxStructureOverhangM']=reach
    report['clearRoofHeightM']=clearances

def transition(local,turf,report):
    from marches import Field,SOURCE
    with np.load(SOURCE) as f:
        field=Field(f)
        field.grid()
        field.routes()
        first=field.tracks[0][:15].astype(float)
        i0=np.arange(len(first)*5).reshape(-1,5)[:-1,:-1].ravel()
        tri=np.vstack((np.column_stack((i0,i0+5,i0+6)),np.column_stack((i0,i0+6,i0+1))))
        far=TIN(first.reshape(-1,3)[tri])
        y=np.arange(735.,785.,.02)
        offsets=np.r_[np.linspace(-2.48,2.48,23),-3.79,3.79,-6.,6.,-9.,9.,-15.,15.]
        Y,D=np.meshgrid(y,offsets)
        X=road.lane(Y)+D
        x,y=X.ravel(),Y.ravel()
        roadband=abs(D.ravel())<2.5
        a=local(x,y)
        b=far(x,y)
        g=turf(x,y)
        same=np.isfinite(a)&np.isfinite(b)&roadband
        report['jointRowsInOverlap']=int(same.sum())
        report['nearCoplanarSamples']=int(np.count_nonzero(abs(a[same]-b[same])<.002))
        report['jointHoles']=int((~np.isfinite(np.maximum(a,b)[roadband])).sum())
        report['jointStation']=first[0,2].round(5).tolist()
        report['groundTiers']=[]
        for stride in (1,2):
            floor=field.surface(x,y,stride=stride)
            surface=np.maximum.reduce((a,b,g,floor))
            delta=np.abs(np.diff(surface.reshape(X.shape),axis=1))
            hidden=(np.maximum(a,b)+.0002<np.maximum(g,floor))&roadband
            report['groundTiers'].append(dict(step=stride,maxRisePer2cmM=round(float(delta.max()),6),
                  exposedGroundPoints=int(hidden.sum())))
        assert report['jointHoles']==0
        assert all(q['maxRisePer2cmM']<.012 and q['exposedGroundPoints']==0 for q in report['groundTiers'])

def piece_contact(sample,report):
    # A placement may contain eight scattered herbs, or three little chips.
    # Rejoin split normals by position, then check every connected component
    # of every instance, not just the centre of the cluster.
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    counts={}
    for o in DATA['objects']:
        k=o['k']
        if o['i']<=424 or k not in ('G05','K11','K12'):continue
        v,f=unpack(o)
        a,b=np.concatenate([f[:,:2],f[:,1:]],axis=0).T
        _,j=np.unique(v[:,:3].round(4),axis=0,return_inverse=True)
        m=int(j.max())+1
        graph=coo_matrix((np.ones(len(a)),(j[a],j[b])),shape=(m,m))
        n,labels=connected_components(graph,directed=False)
        labels=labels[j]
        pieces=[v[labels==w,:3] for w in range(n)]
        roots=np.array([p[np.argmin(p[:,2])] for p in pieces])
        out=[]
        for pose in o['instances']:
            u,at=s.transform(pose)
            out.append(roots@u.T+at)
        x,y,z=np.concatenate(out).T
        air=z-sample(x,y)
        counts[k]=counts.get(k,0)+len(x)
        assert np.max(air)<.002,(k,air.max())
    report['componentsGrounded']=counts

def vegetation(report):
    items=[(o['i'],i) for o in DATA['objects'] for i in o['instances'] if i[14].get('orchard')]
    report['plantInstances']=len(items)
    report['trees']=sum(i in (10,11,19,20) for i,p in items)
    verge=[(i,p) for i,p in items if p[14].get('verge')]
    report['verge']=len(verge)
    assert report['trees']==sum(i in (10,11,19,20) for i,*_ in orchard.groves(None))
    report['planters']=sum(p[14].get('planter',0) for i,p in items)
    assert report['planters']==42
    report['grassGroups']=sum(o['k']=='G05' and o['i']>424 and len(o['instances']) for o in DATA['objects'])
    report['looseGravel']=sum(len(o['instances']) for o in DATA['objects'] if o['k']=='K11')
    report['boulders']=sum(len(o['instances']) for o in DATA['objects'] if o['k']=='K12')
    assert report['grassGroups']>=1600 and report['looseGravel']>150 and report['boulders']>10
    from mileposts import SHELTER
    assert not any(abs(p[0]-SHELTER[0])<2.35 and abs(p[1]-SHELTER[1])<3.65 for i,p in items)
    for i,p in items:
        if i not in (10,11,19,20,422,423,424) or p[1]<425.:continue
        assert not orchard.pasture.reserved(p[1],p[0]-road.lane(p[1]))

    if verge:
        local=world('O04')
        turf=world('O03')
        sample=TIN(np.concatenate([local,turf]))
        x,y,z=np.array([p[:3] for i,p in verge]).T
        floor=sample(x,y)
        report['aboveGroundSeeds']=int(np.count_nonzero(z>floor+.002))
        report['minPlantCentreOffsetM']=round(float(abs(x-road.lane(y)).min()),3)
        assert not report['aboveGroundSeeds']
        assert report['minPlantCentreOffsetM']>=2.4
        piece_contact(sample,report)

def main():
    report={}
    try:
        if '--draft' in sys.argv:draft()
        connected(report)
        points=walk_points()
        if '--draft' not in sys.argv:visibility(points,report)
        near_dirt,near_turf=near_survey(points,report)
        if '--draft' not in sys.argv:shelters(near_dirt,near_turf,report)
        transition(near_dirt,near_turf,report)
        vegetation(report)
    finally:print(json.dumps(report,indent=2))
if __name__=='__main__':main()
