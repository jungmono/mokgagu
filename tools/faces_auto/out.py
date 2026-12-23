import pickle,sys,os
from fin import *
BAD=set(map(int,'180 1094 1243 1351 1775 1764 1800 1818 1865 1864 1911 1917 1935 1945 1962 1968 1973 1979 1982 1977 1990 2008 2012 2021 2022 2018 2013 2029 2034 2039 2040 2041 2044 2047 2048 2050 2053 2054 2057 2059 2060 2061 2063 2071 2072 2076 2078 2064 2079 2002 2037 1984 1624 1662 2003'.split()))
DROP=set(["lee/건희4705.jpg", "myart/M54-121.jpg", "emuseum/PS0100413200100520400000.jpg", "emuseum/PS0100304000100137200000.jpg", "emuseum/PS0100324610200002400000.jpg", "nmk/M53163.jpg", "nmk/M107046.jpg", "emuseum/PS0100413200100171500000.jpg", "nmk/M36554407.jpg", "gyohwan8081/K81-211.jpg", "emuseum/PS0100200100109949100000.jpg", "emuseum/PS0100306800100142000000.jpg", "joseongwe/156.jpg", "emuseum/PS0100301300100363200000.jpg", "gyohwan8081/K81-205.jpg", "emuseum/PS0100306800100131600000.jpg", "joseongwe/118.jpg", "emuseum/PS0100325100100049200000.jpg"])   # 편 뒤에 보니 기울거나 잘린 것
OK=set(map(int,'2080 2081 2082 2084 2085 2086 2087 2088 2089 2090 2091 2096 2099 2100 2101 2102 2108 2111 2112 2119 2127 2128 2129 2130 2134 2136 2137 2141 2143 2145 2149 2153 2156 2157 2160 2164 2165 2168 2172 2173 2176 2184 2186 2191 2199 2201 2205 2211 2218 2222 2227 2229 2232 2235 2236 2245 2249 2252 2256 2257 2260 2264 2268 2269 2273 2276 2277 2280 2282 2284 2285 2286 2294 2308 2341 2350 2353 2355 2364 2365 2387 2396 2397 2399 2360 2349 2381'.split()))
def norm(k):
    a,b=k.split('/',1);return 'emuseum/'+b if b.startswith('PS01') else k
# 옆면까지 앞면으로 잡힌 것을 손으로 다시 짚은 자리(사진 화소): 앞면, 옆면, 다리 높이
FIX={'minsok/01-06204.jpg':([[22,20],[677,10],[677,1090],[22,1053]],[[677,10],[768,24],[762,1012],[677,1090]],.13)}
def post(r):
    if r['f'] in FIX:
        a,b,l=FIX[r['f']];im,s,S=load(r['f']);r=dict(r,q=a,sq=b,sd=1,leg=l,ins=0,lt=0);r['A']=warp(MSKof(im)*255,np.array(a)*s,KW,KH)>127
    im,s,S=load(r['f']);q=np.array(r['q'])*s;A=r['A'].copy();name=r['n']
    # 트인 칸으로 배경이 비치는 곳은 비워서 뒤의 나무가 보이게(반닫이·궤는 장석일 수 있어 건드리지 않는다)
    hs=cv2.cvtColor(im,cv2.COLOR_BGR2HSV)[...,1]
    if not any(k in name for k in('반닫이','반다지','궤')) and np.median(hs[mask(im)[0]>0])>25:
        H,W=im.shape[:2];lab=cv2.cvtColor(im,cv2.COLOR_BGR2LAB).astype(np.float32);yy,xx=np.mgrid[0:H,0:W].astype(np.float32);x=xx/W-.5;y=yy/H-.5;m=MSKof(im);out=cv2.erode((m==0).astype(np.uint8),np.ones((5,5),np.uint8))>0
        hull=np.zeros((H,W),np.uint8);cv2.fillConvexPoly(hull,cv2.convexHull(cv2.findNonZero(m)),1);w=out&(hull==0)
        if w.sum()>200:
            P=np.stack([np.ones_like(x),x,y,x*x,y*y,x*y],-1);c=np.linalg.lstsq(P[w][::3],lab[w][::3],rcond=None)[0];d=np.sqrt((((lab-P@c)*np.array([.6,1.4,1.4]))**2).sum(-1));t=max(9,2.5*np.median(d[w]))
            B=warp(((d<t)*255).astype(np.uint8),q[:4],KW,KH)>127;n,l,st,_=cv2.connectedComponentsWithStats((B&A).astype(np.uint8),connectivity=4)
            for i in range(1,n):
                if st[i,4]>KW*KH*.012:A&=~(l==i)
            r['see']=float((r['A']&~A).mean()/max(r['A'].mean(),.01))
    ok,png=cv2.imencode('.png',A.astype(np.uint8)*255,[cv2.IMWRITE_PNG_BILEVEL,1,cv2.IMWRITE_PNG_COMPRESSION,9]);r['al']=base64.b64encode(png.tobytes()).decode();r['A']=A
    if TAK(name) or max(int(r['tone'][i:i+2],16) for i in(1,3,5))>140:   # 비친 배경이 섞인 색 대신 어두운 쪽(나무)의 색
        p=warp(im,q[:4],KW,KH)[A];v=p.max(1);p=np.median(p[v<=np.percentile(v,40)],0);p=p*min(1,150/max(1,p.max()));r['tone']='#%02x%02x%02x'%tuple(int(x) for x in p[::-1])
    if TAK(name) and r.get('see',0)>.12:   # 트인 탁자: 가운데 줄이 차 있는 띠 = 층널이나 서랍·장 칸
        c=A[:,int(KW*.42):int(KW*.6)].mean(1)>.5;B=[];i=0
        while i<KH:
            if c[i]:
                j=i
                while j<KH and c[j]:j+=1
                if j-i>=1:B.append([round(i/KH,3),round(j/KH,3)])
                i=j
            else:i+=1
        r['bands']=[b for b in B if b[0]<.985]
        if B and B[-1][1]>.96 and B[-1][1]-B[-1][0]<.17 and r['bands']:r['bands'][-1]=[B[-1][0],round(B[-1][0]+.02,3)]   # 맨 아래 낮은 칸은 다리 사이로 비친 바닥이다
    if r['sd'] and r['f'] not in FIX:
        z=np.array(r['sq'])*s;sf=warp(im,z,32,48)[:int(48*(1-r['leg'])-2)].reshape(-1,3).astype(int);ff=warp(im,q[:4],32,48)[:40].reshape(-1,3).astype(int);l1,l2=np.median(sf.max(1)),np.median(ff.max(1))
        if (l1>max(105,l2*1.7) and np.median(sf.max(1)-sf.min(1))<45) or r['ins']>.03 or (sf.max(1)>150).mean()>.12+(ff.max(1)>150).mean():r['sd']=0
    return r
if __name__=='__main__':
    R=pickle.load(open('/tmp/fin.pkl','rb'));K=[r for i,r in enumerate(R) if (i<2080 and i not in BAD) or i in OK];K=[r for r in K if r['f'] not in DROP]
    with Pool(4) as p:K=p.map(post,K,chunksize=16)
    D='/home/user/mokgagu/faces/q';os.makedirs(D,exist_ok=True);out={};geo=0
    for r in K:
        k=norm(r['b']+'/'+r['pid']);assert r['f']==k+'.jpg',(k,r['f']);H,W=r['S'];n4=lambda q:[int(round(v*1e4/(W,H)[i])) for p in q for i,v in enumerate(p)]
        if len(r.get('bands',[]))>1:rec=dict(q=n4(r['q'][:4]),a=r['al'],t=r['tone'],b=r['bands']);geo+=1   # 트인 탁자: 층널은 치수로 빚고 서랍·장 칸만 사진으로
        else:
            rec=dict(q=n4(r['q'][:4]),a=r['al'],t=r['tone'])
            if r['leg']:rec['l']=r['leg']
            if r['ins']:rec['i']=r['ins'];rec['c']=r['lt']
            if r['sd']:rec['s']=n4(r['sq']);rec['d']=r['sd']
        out.setdefault(k.split('/')[0],{})[k.split('/',1)[1]]=rec
    for c,v in out.items():open(f'{D}/{c}.json','w',encoding='utf-8').write(json.dumps(v,ensure_ascii=False,separators=(',',':')))
    print(sum(map(len,out.values())),'geo',geo,'side',sum(r['sd']!=0 for r in K),'see',sum(r.get('see',0)>.01 for r in K));pickle.dump(K,open('/tmp/K.pkl','wb'))
    V=[r for r in K if r.get('see',0)>.01][:200];sheet2(V,0,len(V),'/tmp/see.jpg')
