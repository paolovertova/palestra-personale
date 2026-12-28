import json,re,os,sys,urllib.request as u,numpy as np,rasterio
from rasterio.warp import reproject,Resampling,transform_bounds
from rasterio.transform import from_bounds as fb
from rasterio.windows import from_bounds as fw
from concurrent.futures import ThreadPoolExecutor as P
from PIL import Image
A=json.load(open('swissalti3d.json')); I=json.load(open('swissimage-dop10.json'))
mode=sys.argv[1]
E0,E1,N0,N1=2613,2623,1088,1097   # zona vicina, km
if mode=='alti':
    M=np.zeros(((N1-N0)*500,(E1-E0)*500),'f4')
    def f(k):
        m=re.search(r'_(\d+)_(\d+)-(\d+)_2_2056',k)
        if not m: return
        e,n=int(m[2]),int(m[3])
        if not(E0<=e<E1 and N0<=n<N1): return
        p='t/'+k
        if not os.path.exists(p): open(p,'wb').write(u.urlopen(A[k],timeout=60).read())
        return int(m[1]),e,n,p
    with P(16) as x: l=sorted(filter(None,x.map(f,A)))
    for a,e,n,p in l:
        q=rasterio.open(p).read(1); y,x=(N1-1-n)*500,(e-E0)*500; M[y:y+500,x:x+500]=np.where(q>0,q,M[y:y+500,x:x+500])
    np.save('vicino_h.npy',M); print('alti',len(l),(M==0).mean())
if mode=='foto':   # foto a 1 m
    M=np.zeros(((N1-N0)*1000,(E1-E0)*1000,3),'u1')
    c={}
    for k in I:
        m=re.search(r'_(\d+)_(\d+)-(\d+)_0.1_2056',k)
        if m and E0<=int(m[2])<E1 and N0<=int(m[3])<N1: c.setdefault((int(m[2]),int(m[3])),{})[int(m[1])]=I[k]
    print(len(c),{tuple(sorted(v)) for v in c.values()},flush=True)
    def f(kv):
        (e,n),v=kv; a=2017 if 2017 in v else max(v)
        with rasterio.open(v[a]) as r: q=r.read([1,2,3],out_shape=(3,1000,1000),resampling=Resampling.average)
        y,x=(N1-1-n)*1000,(e-E0)*1000; M[y:y+1000,x:x+1000]=q.transpose(1,2,0)
    with P(20) as x: list(x.map(f,c.items()))
    np.save('vicino_c.npy',M); print('foto ok',(M.max(2)==0).mean())
if mode=='lontano':
    C=(2617000,1091700); R=22000; b=(C[0]-R,C[1]-R,C[0]+R,C[1]+R)
    o=np.zeros((1100,1100),'f4')
    for t in('N45_00_E007','N46_00_E007','N45_00_E008','N46_00_E008'):
        n=f'Copernicus_DSM_COG_10_{t}_00_DEM'
        with rasterio.open(f'https://copernicus-dem-30m.s3.amazonaws.com/{n}/{n}.tif') as d:
            q=np.zeros_like(o); reproject(rasterio.band(d,1),q,dst_transform=fb(*b,1100,1100),dst_crs='EPSG:2056',resampling=Resampling.bilinear); o=np.where(o>0,o,q)
    np.save('lontano_h.npy',o); print('dem',(o==0).mean(),o.max(),flush=True)
    c=np.zeros((3,2048,2048),'u1')
    B='https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/32/T/'
    for t in('LR','MR','LS','MS'):
        x=u.urlopen(f'https://sentinel-cogs.s3.us-west-2.amazonaws.com/?list-type=2&prefix=sentinel-s2-l2a-cogs/32/T/{t}/2022/7/&delimiter=/',timeout=30).read().decode()
        for s in re.findall(r'<Prefix>([^<]+20220708[^<]+/)</Prefix>',x):
            print(s,flush=True)
            with rasterio.open('https://sentinel-cogs.s3.us-west-2.amazonaws.com/'+s+'TCI.tif') as d:
                q=np.zeros_like(c); reproject(rasterio.band(d,[1,2,3]),q,dst_transform=fb(*b,2048,2048),dst_crs='EPSG:2056',resampling=Resampling.bilinear); c=np.where(c.max(0)>0,c,q)
    np.save('lontano_c.npy',c.transpose(1,2,0)); print('s2',(c.max(0)==0).mean())
