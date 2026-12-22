"""3D 보기(room3d.js)에 붙일 기물 앞면 사진 만들기 — python3 tools/build_faces.py <mokgagu-photos/photos 경로>

비스듬히 찍힌 사진에서 앞면 네 모서리를 짚어 정면으로 펴고, 크기를 실측 가로:높이 비율에 맞춘다.
다리 사이로 보이는 배경은 투명하게 뚫는다. 기물을 보태려면 FACES 에 한 줄 더 쓴다.
"""
import json, os, sys
import numpy as np
from PIL import Image, ImageFilter

# 사진 경로, 이름, 가로·깊이·높이 cm, 앞면 네 모서리(왼위·오위·오아래·왼아래, 다리 끝까지), 다리 높이 비율,
# 다리가 모서리에서 안으로 들어온 비율(모서리에 붙은 다리는 0),
# 다리 사이에서 통째로 비울 곳(왼쪽·오른쪽·위쪽 비율, 없으면 None)
FACES = [
    ('nmk/M7389', '남한산성 반닫이', 86.6, 44.3, 85.8, [(182, 119), (846, 107), (818, 688), (226, 702)], .035, .13, None),
    ('nmk/M7376', '머릿장', 87.3, 37, 77.2, [(547, 275), (1744, 312), (1735, 1430), (558, 1327)], .125, 0, (.075, .935, .888)),
    ('nmk/M7551', '이층농', 90, 41, 127.5, [(338, 590), (1336, 584), (1314, 1986), (326, 2055)], .15, 0, None),
    ('nmk/M36558077', '머릿장', 85, 39, 83, [(563, 379), (1597, 458), (1590, 1609), (578, 1445)], .075, 0, (.082, .925, .942)),
    ('nmk/M7525', '삼층장', 113.3, 56, 171.1, [(341, 450), (1493, 457), (1470, 2172), (338, 2169)], .14, 0, None),
]
# 사진마다 다르게 줄 값: light=다리 사이 배경으로 볼 밝기(어두운 다리에 구멍이 나면 올린다), maxw=가로 화소 한도
OPT = {'nmk/M7525': dict(light=140, maxw=860)}
SRC = sys.argv[1]
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'faces')


def homography(dst, src):
    rows = []
    for (x, y), (u, v) in zip(dst, src):
        rows += [[x, y, 1, 0, 0, 0, -u * x, -u * y], [0, 0, 0, x, y, 1, -v * x, -v * y]]
    return np.linalg.solve(np.array(rows, float), np.array(src, float).ravel())


index = []
for path, name, w, d, h, quad, leg, inset, gap in FACES:
    im = Image.open(os.path.join(SRC, path + '.jpg')).convert('RGB')
    opt = OPT.get(path, {})
    W = min(opt.get('maxw', 1100), round(np.hypot(quad[1][0] - quad[0][0], quad[1][1] - quad[0][1])))
    H = round(W * h / w)
    c = homography([(0, 0), (W, 0), (W, H), (0, H)], quad)
    face = im.transform((W, H), Image.Transform.PERSPECTIVE, tuple(c), Image.Resampling.BICUBIC)
    px = np.asarray(face)
    y0 = round(H * (1 - leg))
    p16 = px.astype(np.int16)
    lum, sat = p16.max(axis=2), p16.max(axis=2) - p16.min(axis=2)
    yy, xx = np.mgrid[0:H, 0:W]
    edge = np.minimum(xx, W - 1 - xx) < W * .04
    clear = (yy >= y0) & (lum > opt.get('light', 150 if gap and gap[0] > .08 else 72)) & (sat < 34) | edge & (lum > 120) & (sat < 34)   # 회색 배경·그림자(놋쇠 장석은 남긴다)
    if inset:   # 몸통 아래 안쪽에 받친 발: 발 자리만 남긴다
        foot = np.abs(np.minimum(xx, W - 1 - xx) - W * inset) < W * .027
        clear = (yy >= y0) & ~foot
    if gap:
        clear |= (xx > W * gap[0]) & (xx < W * gap[1]) & (yy > H * gap[2])
    alpha = np.where(clear, 0, 255).astype(np.uint8)
    alpha = Image.fromarray(alpha).filter(ImageFilter.MedianFilter(7)).filter(ImageFilter.GaussianBlur(.8))
    face.putalpha(alpha)
    pid = path.split('/')[-1]
    face.save(os.path.join(OUT, pid + '.webp'), quality=90)
    tone = np.median(px[:y0].reshape(-1, 3), axis=0).astype(int)
    index.append(dict(n=name, w=w, d=d, h=h, src='faces/%s.webp' % pid, leg=round(leg * h, 1), fx=inset, tone='#%02x%02x%02x' % tuple(tone)))

with open(os.path.join(OUT, 'faces.js'), 'w', encoding='utf-8') as f:
    f.write('/* 3D 보기에 붙일 앞면 사진 목록 — tools/build_faces.py 가 만든다. 손으로 고치지 말 것 */\nwindow.MOKGAGU_FACES=[\n'
            + ',\n'.join(json.dumps(x, ensure_ascii=False) for x in index) + '\n];\n')
