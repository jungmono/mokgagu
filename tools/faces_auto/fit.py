import json,sys,os,random,time
import numpy as np,cv2
from scipy.optimize import least_squares
from multiprocessing import Pool
cv2.setNumThreads(1)
P='/home/user/mokgagu-photos/photos/';N=360
TH=np.linspace(0,2*np.pi,72,endpoint=False);MSK=[None];DIR=np.stack([np.cos(TH),np.sin(TH)],1)
def load(f):
    a=cv2.imdecode(np.fromfile(P+f,np.uint8),cv2.IMREAD_COLOR);s=N/max(a.shape[:2]);return cv2.resize(a,None,fx=s,fy=s,interpolation=cv2.INTER_AREA),s,a.shape[:2]
def mask(im):
    H,W=im.shape[:2];lab=cv2.cvtColor(im,cv2.COLOR_BGR2LAB).astype(np.float32)
    yy,xx=np.mgrid[0:H,0:W].astype(np.float32);x=xx/W-.5;y=yy/H-.5
    A=np.stack([np.ones_like(x),x,y,x*x,y*y,x*y],-1);b=5
    bd=np.zeros((H,W),bool);bd[:b]=bd[:, :b]=bd[:,-b:]=True;bd[-b:]=True
    w=bd.copy()
    med=np.median(lab[bd],0);w&=np.abs(lab-med).max(-1)<45
    for _ in range(4):
        if w.sum()<60:return None,0
        c=np.linalg.lstsq(A[w],lab[w],rcond=None)[0];r=np.sqrt((((lab-A@c)*np.array([.6,1.4,1.4]))**2).sum(-1));w=bd&(r<max(9,2.5*np.median(r[w])))
    bgfrac=w.sum()/bd.sum();t=max(16,4*np.median(r[w]))
    fg=(r>t).astype(np.uint8);fg=cv2.morphologyEx(fg,cv2.MORPH_OPEN,np.ones((3,3),np.uint8))
    n,l,st,ce=cv2.connectedComponentsWithStats(cv2.dilate(fg,np.ones((3,3),np.uint8)))
    if n<2:return None,0
    k=1+np.argmax(st[1:,4]);m=((l==k)&(fg>0)).astype(np.uint8)
    # grabcut 다듬기
    g=np.full((H,W),cv2.GC_PR_BGD,np.uint8);hull=cv2.convexHull(cv2.findNonZero(m));hm=np.zeros((H,W),np.uint8);cv2.fillConvexPoly(hm,hull,1)
    g[hm>0]=cv2.GC_PR_FGD;g[(m==0)&(hm==0)&(r<t*.6)]=cv2.GC_BGD;g[cv2.erode(((r>t*2.5)&(m>0)).astype(np.uint8),np.ones((5,5),np.uint8))>0]=cv2.GC_FGD
    g[(r<t*.6)&(m==0)]=cv2.GC_BGD
    try:cv2.grabCut(im,g,None,np.zeros((1,65)),np.zeros((1,65)),3,cv2.GC_INIT_WITH_MASK)
    except cv2.error:return m,bgfrac
    q=((g==1)|(g==3)).astype(np.uint8);q=cv2.morphologyEx(q,cv2.MORPH_OPEN,np.ones((3,3),np.uint8))
    n,l,st,ce=cv2.connectedComponentsWithStats(q)
    if n<2:return m,bgfrac
    q=(l==1+np.argmax(st[1:,4])).astype(np.uint8)
    return (q if q.sum()>.5*m.sum() else m),bgfrac
def proj(p,w,d,h,full=False,plane=False):
    yaw,pit,roll,ld,ls,cx,cy,kd,kh=p[:9];W=w/2;D=d/2*np.exp(kd);H=h/2*np.exp(kh)
    X=np.array([[-W,H,D],[W,H,D],[W,-H,D],[-W,-H,D],[-W,H,-D],[W,H,-D],[W,-H,-D],[-W,-H,-D]])
    if full:   # 천판이 몸통보다 넓은 기물: 얇은 천판 + 그만큼 좁은 몸통
        o=p[9]*W;L=X.copy();L[:,1]=np.where(L[:,1]<0,H*.9,L[:,1]);B=X.copy();B[:,0]-=np.sign(B[:,0])*o;B[:,2]-=np.sign(B[:,2])*min(o,D*.4);X=np.r_[L,B]
    X=X/max(w,h)
    if plane:   # 사진을 펼 앞면: 몸통 앞면이 있는 평면에서 가로 전체
        o=min(p[9]*W,D*.4)/max(w,h);X[:,2]-=np.sign(X[:,2])*o
    c,s=np.cos(yaw),np.sin(yaw);x=X[:,0]*c+X[:,2]*s;z=-X[:,0]*s+X[:,2]*c;y=X[:,1]
    c,s=np.cos(pit),np.sin(pit);y2=y*c-z*s;z2=y*s+z*c
    c,s=np.cos(roll),np.sin(roll);x,y2=x*c-y2*s,x*s+y2*c
    D0=np.exp(ld);f=np.exp(ls)*D0;q=f/(D0-z2);return np.stack([cx+x*q,cy-y2*q],1)
def edgescore(G,g90,q):
    """앞면 네 변에 실제로 윤곽이 있는가. 세로 두 변을 더 본다"""
    out=[]
    for a,b in((0,3),(1,2),(0,1)):
        A,B=q[a],q[b];t=np.linspace(.08,.88,60)[:,None];L=A+(B-A)*t;n=np.array([-(B-A)[1],(B-A)[0]]);n=n/(np.linalg.norm(n)+1e-6);v=[]
        for k in np.arange(-4,4.1,1):
            z=np.round(L+n*k).astype(int);ok=(z[:,0]>=0)&(z[:,1]>=0)&(z[:,0]<G.shape[1])&(z[:,1]<G.shape[0]);u=np.zeros(60);g=G[z[ok,1],z[ok,0]];u[ok]=np.abs(g@n);v.append(u)
        v=np.array(v);out.append(np.minimum(v.mean(1).max()/g90,1.5))
    return np.array(out)
def fit(m,w,d,h,im,loose=(9,22)):
    pts=cv2.convexHull(cv2.findNonZero(m)).reshape(-1,2).astype(float);s=(pts@DIR.T).max(0);sz=np.ptp(pts,0);c=(pts.max(0)+pts.min(0))/2
    g=cv2.GaussianBlur(cv2.cvtColor(im,cv2.COLOR_BGR2LAB).astype(np.float32),(0,0),1);gx=cv2.Sobel(g[...,0],cv2.CV_32F,1,0);gy=cv2.Sobel(g[...,0],cv2.CV_32F,0,1);G=np.stack([gx,gy],-1);g90=np.percentile(np.hypot(gx,gy)[m>0],88)+20
    def res(p):
        q=(proj(p,w,d,h,True)@DIR.T).max(0);r=(q-s)/sz.max()*100;r=np.where(r<0,r*1.4,r*.75)
        return np.r_[np.sign(r)*np.minimum(np.abs(r),2*np.sqrt(np.abs(r)+1e-9)),(p[1]-.15)*3,p[2]*25,(p[3]-1.7)*5,p[7]*loose[0],p[8]*loose[1],p[9]*12]
    C=[]
    for yaw,fix in((-.7,0),(-.35,0),(.35,0),(.7,0),(0,1),(-.12,0),(.12,0)):
        for pit in((.05,.3) if not fix else (.1,)):
            p0=np.array([yaw,pit,0,1.6,np.log(sz.max()*.9),c[0],c[1],0,0,.02]);y=(-.012,.012) if fix else (-1.25,1.25)
            try:o=least_squares(res,p0,max_nfev=40,x_scale=[.2,.2,.05,.5,.1,5,5,.1,.05,.05],bounds=([y[0],-.12,-.12,.7,0,-999,-999,-.6,-1.2,0],[y[1],.75,.12,3,9,1999,1999,.6,1.2,.22]))
            except Exception:continue
            q=proj(o.x,w,d,h);e=edgescore(G,g90,q);C.append((o.cost-26*(e[0]+e[1])-6*e[2],o.x,o.cost,e))
    C.sort(key=lambda z:z[0]);return C[0]
def iou(m,q):
    a=np.zeros(m.shape,np.uint8);cv2.fillConvexPoly(a,cv2.convexHull(q.astype(np.float32)).astype(np.int32),1);hm=np.zeros(m.shape,np.uint8);cv2.fillConvexPoly(hm,cv2.convexHull(cv2.findNonZero(m)),1)
    return (a&hm).sum()/max(1,(a|hm).sum())
def run(x):
    try:
        im,s,S=load(x['f']);m,bg=mask(im)
        if m is None or m.sum()<800:return dict(x,bad='mask')
        w,d,h=x.get('w'),x.get('d'),x.get('h');lo=(9,22) if w and d and h else (1.5,22) if w and h else (1.5,2)
        if not(w and h):w,h=90,(130 if '장' in x['n'] or '농' in x['n'] else 75)
        x=dict(x,w=w,d=d or w*.48,h=h,est=0 if lo[0]==9 else 1);b=fit(m,x['w'],x['d'],x['h'],im,lo);q=proj(b[1],x['w'],x['d'],x['h'],plane=True)
        hull=cv2.contourArea(cv2.convexHull(cv2.findNonZero(m)));e=np.r_[m[0],m[-1],m[:,0],m[:,-1]].mean()
        MSK[0]=m;return dict(x,q=(q/s).round(1).tolist(),S=S,p=b[1].round(3).tolist(),iou=float(iou(m,proj(b[1],x['w'],x['d'],x['h'],True))),bg=float(bg),cost=float(b[2]),es=b[3].round(2).tolist(),score=float(b[0]),sol=float(m.sum()/hull),edge=float(e))
    except Exception as ex:return dict(x,bad=repr(ex)[:80])
def sheet(R,out,cols=8,c=245):
    rows=(len(R)+cols-1)//cols;T=np.full((rows*(c+14),cols*c,3),255,np.uint8)
    for i,r in enumerate(R):
        im,s,S=load(r['f']);
        if 'q' in r:
            q=np.array(r['q'])*s
            for a,b,col in[(0,1,0),(1,2,0),(2,3,0),(3,0,0),(0,4,1),(1,5,1),(2,6,1),(3,7,1),(4,5,1),(5,6,1),(6,7,1),(7,4,1)]:
                if col==0:cv2.line(im,tuple(int(v) for v in q[a]),tuple(int(v) for v in q[b]),(0,255,0),3)
                else:cv2.line(im,tuple(int(v) for v in q[a]),tuple(int(v) for v in q[b]),(255,160,0),1)
        k=(c-4)/max(im.shape[:2]);im=cv2.resize(im,None,fx=k,fy=k,interpolation=cv2.INTER_AREA);y,x=(i//cols)*(c+14),(i%cols)*c;T[y:y+im.shape[0],x:x+im.shape[1]]=im
        cv2.putText(T,f"{i} {r.get('iou',0):.3f} c{r.get('cost',0):.0f} b{r.get('bg',0):.2f} s{r.get('sol',0):.2f} {r.get('es')}" if 'q' in r else r['bad'][:30],(x,y+c+8),0,.38,(0,0,0),1)
    cv2.imwrite(out,T,[1,82])
if __name__=='__main__':
    C=json.load(open('/tmp/ok.json'));random.seed(int(sys.argv[1]));C=random.sample(C,int(sys.argv[2])) if len(sys.argv)>2 else C;t=time.time()
    with Pool(4) as p:R=p.map(run,C,chunksize=2)
    print(time.time()-t);sheet(R,'/tmp/m.jpg')
