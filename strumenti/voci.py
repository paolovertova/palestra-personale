import json,urllib.request as u,sys
for c in ('ch.swisstopo.swissalti3d','ch.swisstopo.swissimage-dop10'):
    url=f'https://data.geo.admin.ch/api/stac/v0.9/collections/{c}/items?bbox=7.612,45.949,7.733,46.021&limit=100'; out={}
    while url:
        j=json.loads(u.urlopen(url,timeout=30).read())
        for f in j['features']:
            for k,a in f['assets'].items():
                if k.endswith('.tif'): out[k]=a['href']
        url=next((l['href'] for l in j.get('links',[]) if l['rel']=='next'),None)
    json.dump(out,open(c.split('.')[-1]+'.json','w')); print(c,len(out))
