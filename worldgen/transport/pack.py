"""Lossless transport for the hosted copy. Keep all scene bytes and geometry.
npm ci --ignore-scripts --prefix worldgen/transport before first use.
"""
import subprocess, json, gzip, hashlib, concurrent.futures
from pathlib import Path
here=Path(__file__).resolve().parent
root=here.parents[1]
src=root/'town/v04/src'
esbuild=root/'work/node_modules/.bin/esbuild'
cache=here/'cache'
def sha(raw):return hashlib.sha256(raw).hexdigest()
def pack(dest):
    cache.mkdir(exist_ok=True)
    # The catalogue must stay original until the three vertex uploads have
    # been partitioned. Compress it last to avoid a read/write race.
    def shrink(stem):
        f=dest/'world'/(stem+'.bin')
        data=f.read_bytes()
        if data[:2]!=b'\x1f\x8b': return None
        src=gzip.decompress(data)
        meta=len(src)
        pre=src
        if stem in ('core','detail','close'):
            split=subprocess.run(['node','--no-warnings',here/'split.mjs',dest/'world/catalogue.bin',f.name,'-','-'],
                                 input=src,capture_output=True)
            if split.returncode:raise ValueError(split.stderr.decode())
            info=json.loads(split.stderr)
            pre=split.stdout
            assert info['sha256']==sha(src) and info['packedSha256']==sha(pre)
            meta={k:info[k] for k in ('size','packed','headroom')}
            assert 0<meta['headroom']<=8388608 and len(src)<=len(pre)
        path=cache/(sha(pre)+'.zst')
        if not path.exists():
            # Normal mode with maximum 8 MiB back-reference distance for fzstd.
            comp=subprocess.check_output(['zstd','-q','-19','-T1','-c','--stream-size='+str(len(pre))],input=pre)
            working=path.with_suffix('.new')
            working.write_bytes(comp)
            working.replace(path)
        packed=path.read_bytes()
        if len(packed)+15000>=len(data):return None
        restored=subprocess.check_output(['zstd','-qdc',path])
        if isinstance(meta,dict):
            assert restored==pre
            restored=subprocess.run(['node','--no-warnings',here/'split.mjs','--restore','-','-'],
                                    input=restored,capture_output=True,check=True).stdout
        if restored!=src:raise ValueError(f'Lossless verification failed for {f.name}')
        f.write_bytes(packed)
        return f.name,meta,len(data)-len(packed)
    files=('core','close','detail','villages','landscape','parameters','groves')
    with concurrent.futures.ThreadPoolExecutor(3) as pool:
        result=list(filter(None,pool.map(shrink,files)))
    catalogue=shrink('catalogue')
    if catalogue:result.append(catalogue)
    print('Lossless scene bytes saved',sum(r[2] for r in result),flush=True)
    return {f:n for f,n,s in result}
def bundle(dest,frames):
    world=dest/'world'
    assets={str(f.relative_to(world)):f.read_bytes() for f in sorted(world.rglob('*')) if f.is_file()}
    def total(names):return sum(len(assets[n]) for n in names)
    sizes={'common':total(f for f in assets if f.endswith('.bin') and not f.startswith(('paint','detail','close'))),
           'wet':total(['rain-light.webp']),'street':total(['detail.bin']),'garden':total(['close.bin'])}
    for label,suffix,paint in [('large','','full'),('small','-s','lite')]:
        sizes[label]=total([f'{b}{suffix}.webp' for b in ('indirect','land','sky','rain','stone-light')])
        sizes[paint]=total([f'paint{b}{suffix}.bin' for b in (0,1)])
    digests={f:sha(raw)[:12] for f,raw in assets.items()}
    flags=['--charset=utf8','--bundle','--target=es2021','--format=iife','--minify','--legal-comments=none','--log-level=error']
    worker=subprocess.check_output([esbuild,here/'worker.js',*flags]).decode()
    defines={'__TOWN_SIZES__':sizes,'__TOWN_DIGESTS__':digests,'__FIELD_FRAMES__':json.dumps(frames),'__FIELD_WORKER__':worker}
    args=['--define:'+k+'='+json.dumps(v,separators=(',',':')) for k,v in defines.items()]
    out=dest/'walk.js'
    subprocess.run([esbuild,src/'entry.js','--banner:js=(function firstFloorApplication(){','--footer:js=})();',*flags,*args,'--inject:'+str(here/'client.js'),'--outfile='+str(out)],check=True)
    script=out.read_text()
    assert 'Stone and timber' in script and '__FIELD_FRAMES__' not in script
    for name in frames:assert digests[name] in script
    notice='\n\nfzstd\n'+(here/'node_modules/fzstd/LICENSE').read_text().strip()+'\n'
    return notice
