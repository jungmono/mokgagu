import json,time,sys,base64
from fit import *
KW,KH=96,96
def warp(im,q,W,H,interp=cv2.INTER_AREA):
    M=cv2.getPerspectiveTransform(np.float32(q),np.float32([[0,0],[W,0],[W,H],[0,H]]));return cv2.warpPerspective(im,M,(W,H),flags=cv2.INTER_LINEAR,borderValue=(0,0,0))
def one(x):
    r=run(x)
    if 'q' not in r:return r
    im,s,S=load(x['f']);m=MSK[0];q=np.array(r['q'])*s
    a=warp(m*255,q[:4],KW,KH)>127;bgm=(~a).astype(np.uint8);n,l=cv2.connectedComponents(bgm,connectivity=4)
    edge=set(np.unique(np.r_[l[0],l[-1],l[:,0],l[:,-1]]))-{0};hole=np.isin(l,list(edge)) if edge else np.zeros_like(a)
    r['a']=base64.b64encode(np.packbits(~hole).tobytes()).decode();r['open']=round(float(hole.mean()),3)
    f=warp(im,q[:4],KW,KH);ok=~hole;c=cv2.cvtColor(np.median(f[ok],0).astype(np.uint8).reshape(1,1,3),cv2.COLOR_BGR2RGB)[0,0] if ok.sum()>50 else (90,76,64);r['tone']='#%02x%02x%02x'%tuple(int(v) for v in c)
    yaw=r['p'][0];sq=[1,5,6,2] if yaw<0 else [4,0,3,7];z=q[sq];area=cv2.contourArea(np.float32(z));wd=abs(z[1,0]-z[0,0]);
    r['sd']=0
    if abs(yaw)>.1 and wd>.035*N:
        sa=warp(m*255,z,32,32)>127
        if sa[4:26,3:-3].mean()>.95:r['sd']=1 if yaw<0 else -1;r['sq']=(z/s).round(1).tolist()
    return r
if __name__=='__main__':
    C=json.load(open('/tmp/ok2.json'));t=time.time()
    with Pool(4) as p:R=p.map(one,C,chunksize=8)
    json.dump(R,open('/tmp/fit.json','w'),ensure_ascii=False);print(time.time()-t,len(R),sum('bad' in r for r in R))
    G=[r for r in R if 'q' in r];
    for k in('cost','bg','sol','open','iou'):print(k,np.percentile([r[k] for r in G],[2,5,10,25,50,75,90,95,98]).round(3))
    print('side',np.mean([r['sd']!=0 for r in G]))
