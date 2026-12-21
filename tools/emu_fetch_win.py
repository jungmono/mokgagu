"""e뮤지엄 사진을 이 컴퓨터에서 받는다(클라우드에서 막힐 때 쓰는 길). Windows·맥 모두 됨.
쓰는 법:  python emu_fetch_win.py emu_todo.json 받을폴더
 · emu_todo.json = 받을 relicId 목록(tools/emu_todo.json)
 · 같은 쿠키로 상세 쪽을 연 직후 그 쪽의 /IMG/ 주소를 Referer 와 함께 받아야 함. 한 번에 하나씩, 2초 쉬어 감
 · 받은 사진은 긴 변 2400px, JPEG 82로 줄여 <폴더>/<relicId>.jpg 로 둔다(이미 있으면 건너뜀). Pillow 필요: pip install pillow
 · 세 번 잇달아 실패하면 45초 쉬고 쿠키를 새로 받는다"""
import json, os, re, sys, time, io, http.cookiejar, urllib.request
from PIL import Image, ImageOps
Image.MAX_IMAGE_PIXELS = None
todo = json.load(open(sys.argv[1], encoding='utf8')); out = sys.argv[2]; os.makedirs(out, exist_ok=True)
H = 'https://www.emuseum.go.kr'
def opener():
    o = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
    o.addheaders = [('User-Agent', 'Mozilla/5.0')]
    for u in ('/status', '/headerSearch?detailFlag=false&facet5Lv1=PS09003'):
        try: o.open(H + u, timeout=60).read()
        except Exception: pass
    return o
def get(o, url, ref=None, t=120):
    r = urllib.request.Request(url, headers={'Referer': ref} if ref else {})
    return o.open(r, timeout=t).read()
o = opener(); got = fail = streak = 0
for i, pid in enumerate(todo):
    dst = os.path.join(out, pid + '.jpg')
    if os.path.exists(dst): continue
    ok = False
    try:
        ref = H + '/detail?relicId=' + pid
        html = get(o, ref).decode('utf8', 'ignore')
        for u in dict.fromkeys(re.findall(r'src="(/IMG/[^"]+)" alt="[^"]*?0번째 이미지"', html)):
            try:
                im = Image.open(io.BytesIO(get(o, H + u, ref))); im.load()
                im = ImageOps.exif_transpose(im).convert('RGB'); im.thumbnail((2400, 2400), Image.LANCZOS)
                im.save(dst, 'JPEG', quality=82, optimize=True); ok = True; break
            except Exception: pass
    except Exception: pass
    got += ok; fail += not ok; streak = 0 if ok else streak + 1
    print(f'{i + 1}/{len(todo)} {pid} {"받음" if ok else "실패"}  (받음 {got}, 실패 {fail})', flush=True)
    time.sleep(2)
    if streak >= 3: time.sleep(45); o = opener(); streak = 0
print('끝: 받음', got, '실패', fail)
