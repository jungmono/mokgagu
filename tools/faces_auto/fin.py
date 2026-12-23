"""fit.json → 앞면 자료(알파·다리·천판·옆면)와 견본"""
from view import *
import zlib
TAK=lambda n:('탁자' in n or '책탁' in n or '찬탁' in n or '시렁' in n) and not any(k in n for k in('탁자장','찬장','책장'))
def fin(r):
    im,s,S=load(r['f']);q=np.array(r['q'])*s;a=np.unpackbits(np.frombuffer(base64.b64decode(r['a']),np.uint8)).reshape(KH,KW).astype(bool)
    f=warp(im,q[:4],KW,KH).astype(int);lum=f.max(2);sat=lum-f.min(2);tl=np.median(lum[a]) if a.any() else 90
    # 다리 사이에 남은 바닥·그림자: 아래쪽에서 구멍과 이어진, 기물보다 밝고 빛깔 없는 곳
    yy=np.mgrid[0:KH,0:KW][0];like=(lum>max(95,tl*1.55))&(sat<42)&(yy>KH*.62);cand=(like|~a).astype(np.uint8);n,l=cv2.connectedComponents(cand,connectivity=4)
    ed=set(np.unique(np.r_[l[-1],l[int(KH*.8):,0],l[int(KH*.8):,-1]]))-{0};b=a&~np.isin(l,list(ed)) if ed else a.copy()
    b=cv2.morphologyEx(b.astype(np.uint8),cv2.MORPH_OPEN,np.ones((3,3),np.uint8)).astype(bool)&b
    if a.sum() and b.sum()>.75*a.sum():a=b
    L=np.array([np.argmax(x) if x.any() else KW//2 for x in a])/KW;R=np.array([np.argmax(x[::-1]) if x.any() else KW//2 for x in a])/KW
    mid=slice(int(KH*.2),int(KH*.65));ins=float(np.median((L[mid]+R[mid])/2));ins=0 if ins<.018 else min(ins,.2);lt=0
    if ins:
        g=(L+R)/2;k=np.argmax(g[2:]>ins*.6)+2;lt=float(np.clip(k/KH,.02,.14))
    c=a[:,int(KW*.3):int(KW*.7)][::-1];leg=float(np.median([np.argmax(x) if x.any() else 0 for x in c.T]))/KH;leg=0 if leg<.012 else min(leg,.6)
    ok,png=cv2.imencode('.png',a.astype(np.uint8)*255,[cv2.IMWRITE_PNG_BILEVEL,1,cv2.IMWRITE_PNG_COMPRESSION,9])
    inner=1-warp((MSKof(im)*255) if TAK(r['n']) else np.full(im.shape[:2],255,np.uint8),q[:4],KW,KH)[a].mean()/255
    r=dict(r,al=base64.b64encode(png.tobytes()).decode(),ins=round(ins,3),lt=round(lt,3),leg=round(leg,3),inner=round(float(inner),3),A=a);return r
def MSKof(im):return mask(im)[0]
def cell2(r,c=118):
    im,s,S=load(r['f']);q=np.array(r['q'])*s;k=c/max(r['w'],r['h']);W,H=max(8,int(r['w']*k)),max(8,int(r['h']*k))
    f=warp(im,q[:4],W,H);a=cv2.resize(cv2.GaussianBlur(r['A'].astype(np.float32),(0,0),.7),(W,H))>.5;f[~a]=(255,200,255)
    if r['ins']:cv2.rectangle(f,(int(r['ins']*W),int(r['lt']*H)),(int((1-r['ins'])*W),H-1),(0,255,255),1)
    if r['leg']:cv2.line(f,(0,int(H*(1-r['leg']))),(W,int(H*(1-r['leg']))),(0,200,0),1)
    T=np.full((c+4,c+(34 if r['sd'] else 4),3),255,np.uint8);T[:H,:W]=f
    if r['sd']:T[:min(H,c),c+2:c+32]=warp(im,np.array(r['sq'])*s,30,H)[:c]
    return cv2.copyMakeBorder(T,0,0,0,c+36-T.shape[1],cv2.BORDER_CONSTANT,value=(255,255,255))
def sheet2(R,a,b,out,cols=16):
    with Pool(4) as p:X=p.map(cell2,R[a:b])
    h,w=X[0].shape[:2];T=np.full(((len(X)+cols-1)//cols*h,cols*w,3),255,np.uint8)
    for i,x in enumerate(X):y,z=i//cols*h,i%cols*w;T[y:y+h,z:z+w]=x;cv2.putText(T,str(a+i),(z+1,y+h-8),0,.42,(255,255,255),3);cv2.putText(T,str(a+i),(z+1,y+h-8),0,.42,(0,0,255),1)
    cv2.imwrite(out,T,[1,80])
if __name__=='__main__':
    import pickle;R=order()
    with Pool(4) as p:R=p.map(fin,R,chunksize=16)
    pickle.dump(R,open('/tmp/fin.pkl','wb'));print(len(R),np.mean([len(r['al']) for r in R]),np.mean([r['ins']>0 for r in R]),sum(TAK(r['n']) for r in R),sorted(r['inner'] for r in R if TAK(r['n']))[::12])
    for i in range(12):
        a=300+i*180 if False else i*208;sheet2(R,a,min(a+208,len(R)),f'/tmp/w{i:02d}.jpg')
