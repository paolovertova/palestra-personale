"""Prepara il Cervino per l'app: rilievo e foto swisstopo (vicino), Copernicus DEM e Sentinel-2 (lontano)."""
import numpy as np, json, heapq, os, sys
from scipy import ndimage as nd
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import dijkstra
from PIL import Image
OUT='public/cervino/'
E0,E1,N0,N1=2613,2623,1088,1097; CE,CN=2617.048,1091.674
h=np.load('vicino_h.npy'); lon=np.load('lontano_h.npy'); FR=22.; FC=(2617.,1091.7)
def lontano(e,n,a=lon):
    k=a.shape[0]/(2*FR); return nd.map_coordinates(a,[(FC[1]+FR-n)*k-.5,(e-FC[0]+FR)*k-.5],order=1,mode='nearest')
# buchi e bordi: si sfuma verso il rilievo europeo
ee,nn=np.meshgrid(E0+(np.arange(h.shape[1])+.5)/500,N1-(np.arange(h.shape[0])+.5)/500)
pad=np.pad(h[::5,::5]>0,1); d=nd.distance_transform_edt(pad)[1:-1,1:-1]*.01
d=nd.zoom(d,5,order=1); w=np.clip(d/.35,0,1); w=w*w*(3-2*w); w[h==0]=0
H=np.where(h>0,h,0)*w+lontano(ee,nn).astype('f4')*(1-w); W=w
def alt(e,n): return nd.map_coordinates(H,[(N1-n)*500-.5,(e-E0)*500-.5],order=1,mode='nearest')
np.save('H.npy',H.astype('f4'))
def rilievo():
    # griglia fitta attorno alla cima, larga ai bordi
    K=520
    def asse(a,b,c):
        x=np.linspace(a,b,4000); den=1/(.0065+.0125*np.clip((abs(x-c)-.9)/2.6,0,1)); q=np.concatenate([[0],np.cumsum((den[1:]+den[:-1])/2)]); return np.interp(np.linspace(0,q[-1],K),q,x)
    xe=asse(E0+.02,E1-.02,CE+.35); yn=asse(N0+.02,N1-.02,CN+.1)[::-1]
    g=alt(*np.meshgrid(xe,yn)); print('passo min m',np.diff(xe).min()*1e3)
    with open(OUT+'vicino.bin','wb') as f:
        f.write(np.concatenate([xe-CE,CN-yn]).astype('<f4').tobytes()); f.write(np.round(g*10).astype('<u2').tobytes())
    L=360; x=np.linspace(-21.5,21.5,L); e,n=np.meshgrid(CE+x,CN-x); g=lontano(e,n)
    m=.2; dentro=(e>E0+m)&(e<E1-m)&(n>N0+m)&(n<N1-m); g=np.where(dentro,g-600,g)
    with open(OUT+'lontano.bin','wb') as f: f.write(np.round(np.clip(g,0,None)*10).astype('<u2').tobytes())
def schiarisci(c):
    """Toglie le ombre fotografate: la luce la rifà l'app."""
    f=c.astype('f4')/255; f=f**2.2; L=f@np.array([.25,.6,.15],'f4')
    q=4; R,C=L.shape; piccolo=f[:R//q*q,:C//q*q].reshape(R//q,q,C//q,q,3).mean((1,3)); Ls=piccolo@np.array([.25,.6,.15],'f4')
    blu=np.log((piccolo[...,2]+.004)/(piccolo[...,0]+.004)); verde=piccolo[...,1]>piccolo[...,2]*1.12
    om=np.clip((blu-.12)/.5,0,1)*np.clip((.42-Ls)/.15,0,1)*(~verde)
    M=nd.gaussian_filter(np.log(Ls+.004),3); scuro=np.clip((np.log(.05)-M)/1.2,0,1)*(~verde); om=nd.gaussian_filter(np.maximum(om,scuro),1.1)
    su=lambda a: nd.zoom(a,(R/a.shape[0],C/a.shape[1]),order=1)
    q2=H[::2,::2][:om.shape[0],:om.shape[1]]; om=om*np.clip((nd.gaussian_filter(q2,4)-2450)/150,0,1)  # nei boschi le ombre restano
    B=su(np.clip(nd.gaussian_filter(blu,3),0,1.4)*om).astype('f4'); om=su(om).astype('f4')
    M=su(M).astype('f4'); G=np.exp(om*np.clip(np.log(.40)-M,0,2.6)*.62)
    f=f*G[...,None]*np.stack([np.exp(B*.62),np.exp(B*.12),np.exp(-B*.36)],-1)
    # via il velo verdino e un filo di contrasto
    f=f*np.array([1.05,.98,1.0],'f4'); g=(f@np.array([.25,.6,.15],'f4'))[...,None]; f=g+(f-g)*1.12
    f=np.clip(f,0,None); f=f*(1+f*.25)/(1+f*.35)*1.05
    return (np.clip(f,0,1)**(1/2.2)*255).astype('u1')
def foto():
    c=np.load('vicino_c.npy'); fl=np.load('lontano_c.npy')
    # la foto dal satellite prende i toni di quella aerea
    t=fl.astype('f4')/255; g=t.mean(2,keepdims=True); t=g+(t-g)*.62; t=np.clip(t*np.array([.95,.93,.97])*.92+.05,0,1); fl=(t*255).astype('u1')
    Image.fromarray(fl).save(OUT+'lontano.webp',quality=80,method=5)
    vuoto=c.max(2)==0
    k=fl.shape[0]/(2*FR)
    e,n=np.meshgrid(E0+(np.arange(1250)+.5)/125,N1-(np.arange(1125)+.5)/125)
    sotto=np.stack([nd.map_coordinates(fl[...,i].astype('f4'),[(FC[1]+FR-n)*k-.5,(e-FC[0]+FR)*k-.5],order=1) for i in range(3)],-1).astype('u1')
    sotto=np.asarray(Image.fromarray(sotto).resize((4096,3686),Image.BICUBIC)).astype('f4')
    v=schiarisci(c); v[vuoto]=0
    p=np.asarray(Image.fromarray(v).resize((4096,3686),Image.LANCZOS)).astype('f4')
    ww=np.asarray(Image.fromarray((W[::2,::2]*255).astype('u1')).resize((4096,3686),Image.BILINEAR)).astype('f4')[...,None]/255
    Image.fromarray((p*ww+sotto*(1-ww)).astype('u1')).save(OUT+'vicino.webp',quality=76,method=5)
    x0=int((CE-1.55-E0)*1000);y0=int((N1-CN-2.0)*1000); z=v[y0:y0+4000,x0:x0+4000]
    Image.fromarray(z).resize((4096,4096),Image.LANCZOS).save(OUT+'cima.webp',quality=80,method=5)
    Image.fromarray(z[800:2600,500:3400]).save('zoom.png')
def normali():
    x0=int((CE-1.55-E0)*500);y0=int((N1-CN-2.0)*500); g=H[y0-2:y0+2002,x0-2:x0+2002]
    gy,gx=np.gradient(g,2.); gx=gx[2:-2,2:-2];gy=gy[2:-2,2:-2]; l=1/np.sqrt(1+gx**2+gy**2)
    m=np.stack([-gx*l,l,-gy*l],-1); im=Image.fromarray(((m*.5+.5)*255).round().astype('u1')).resize((2048,2048),Image.BICUBIC); im.save(OUT+'rilievo.webp',quality=88,method=5)
def strada():
    P=[(2622.55,1094.42),(2621.62,1094.12),(2620.83,1093.30),(2618.475,1092.325),None,(CE,CN)]
    # Solvay: sulla cresta, a 4003 m
    r=10; g=H[::r//2,::r//2]; R,C=g.shape; conc=g-nd.uniform_filter(g,13)
    idx=np.arange(R*C).reshape(R,C); a=[];b=[];co=[]
    for dy,dx in((0,1),(1,0),(1,1),(1,-1)):
        y,x=np.mgrid[0:R-dy,max(0,-dx):C-max(0,dx)]; y=y.ravel();x=x.ravel(); L=r*np.hypot(dx,dy); s=abs(g[y+dy,x+dx]-g[y,x])/L
        cr=conc[y,x]; alto=g[y,x]>3280
        k=L*(1+(s*3.2)**2)*np.where(alto,np.exp(-np.clip(cr,-25,25)*.09),1)
        a.append(idx[y,x]);b.append(idx[y+dy,x+dx]);co.append(k)
    a,b,co=map(np.concatenate,(a,b,co)); G=coo_matrix((co,(a,b)),shape=(R*C,)*2).tocsr()
    q=lambda p:idx[int((N1-p[1])*1000/r),int((p[0]-E0)*1000/r)]
    P=[p for p in P if p]; tr=[]
    for u,v in zip(P,P[1:]):
        _,pr=dijkstra(G,directed=False,indices=q(u),return_predecessors=True); l=[q(v)]
        while l[-1]!=q(u): l.append(pr[l[-1]])
        l=l[::-1]; tr.append(np.stack([E0+(np.array(l)%C+.5)*r/1000,N1-(np.array(l)//C+.5)*r/1000],1))
    t=tr[-1]; q4=alt(t[:,0],t[:,1]); i=int(np.argmax(q4>4003)); tr=tr[:-1]+[t[:i+1],t[i:]]
    fuori=[]; tappe=[0]
    for t in tr:
        f=np.stack([nd.gaussian_filter1d(t[:,j],2.2,mode='nearest') for j in(0,1)],1); f[0]=t[0];f[-1]=t[-1]
        s=np.concatenate([[0],np.cumsum(np.hypot(*np.diff(f,axis=0).T))]); k=max(30,int(s[-1]/.014)); u=np.linspace(0,s[-1],k)
        f=np.stack([np.interp(u,s,f[:,j]) for j in(0,1)],1); fuori+=list(f[1 if fuori else 0:]); tappe.append(len(fuori)-1)
    f=np.array(fuori); y=alt(f[:,0],f[:,1]); y=np.maximum(y,nd.gaussian_filter1d(y,1.5))
    print('punti',len(f),'tappe',[(i,round(float(y[i]))) for i in tappe])
    v=np.stack([f[:,0]-CE,y/1000,CN-f[:,1]],1)
    json.dump({'tappe':tappe,'punti':[round(float(x),4) for x in v.ravel()]},open('src/lib/obiettivi/cervino.json','w'),separators=(',',':'))
    from PIL import ImageDraw
    im=Image.open(OUT+'vicino.webp').convert('RGB'); D=ImageDraw.Draw(im); D.line([((e-E0)*409.6,(N1-n)*409.6) for e,n in f],fill=(255,90,0),width=7); im.crop((1300,700,4096,2700)).resize((1398,1000)).save('strada.png')
{'r':rilievo,'n':normali,'f':foto,'s':strada}[sys.argv[1]]()
