import json,sys
from all import *
def cell(r,c=150):
    im,s,S=load(r['f']);q=np.array(r['q'])*s;k=c/max(r['w'],r['h']);W,H=max(8,int(r['w']*k)),max(8,int(r['h']*k))
    f=warp(im,q[:4],W,H);a=np.unpackbits(np.frombuffer(base64.b64decode(r['a']),np.uint8)).reshape(KH,KW).astype(np.float32);a=cv2.resize(cv2.GaussianBlur(a,(0,0),.7),(W,H))>.5;f[~a]=(255,200,255)
    T=np.full((c+12,c+c//3+6,3),255,np.uint8);T[:H,:W]=f;o=cv2.resize(im,None,fx=(c/3)/max(im.shape[:2]),fy=(c/3)/max(im.shape[:2]),interpolation=cv2.INTER_AREA);
    if W<=c:T[:o.shape[0],c+3:c+3+o.shape[1]]=o
    return T
def view(R,out,cols=11):
    with Pool(4) as p:X=p.map(cell,R)
    h,w=X[0].shape[:2];T=np.full(((len(X)+cols-1)//cols*h,cols*w,3),255,np.uint8)
    for i,x in enumerate(X):y,z=i//cols*h,i%cols*w;T[y:y+h,z:z+w]=x;cv2.putText(T,str(i),(z+c0,y+h-14),0,.4,(0,0,255),1)
    cv2.imwrite(out,T,[1,80])
c0=155
def order():
    R=[r for r in json.load(open('/tmp/fit.json')) if 'q' in r]
    for r in R:
        r['bad']=r['cost']/40+max(0,.95-r['bg'])*4+max(0,.7-r['es'][0])+max(0,.5-r['es'][1])*.7+max(0,.6-r['es'][2])*.6+max(0,r['open']-.12)*4+(.0 if not r['est'] else .3)
    return sorted(R,key=lambda r:r['bad'])
if __name__=='__main__':
    R=order();print(np.percentile([r['bad'] for r in R],[10,25,50,60,70,80,90]).round(2))
    for i,a in enumerate((200,1000,1500,1750,1950,2150)):view(R[a:a+110],f'/tmp/v{i}.jpg')
