"""서울역사박물관 『나무의 방』(2013) 도록 페이지(seoulhm.html) 만들기 — ewha.html 을 틀로 쓴다.
입력: tools/seoulhm_list.txt (126점 캡션 표), 도판해설 글(desc.json), 도록 PDF를 150dpi로 뽑은 쪽 그림 폴더(p-NNN.jpg)
출력: seoulhm.html, thumbs/seoulhm/N.jpg, covers/seoulhm.jpg, ../mokgagu-photos/photos/seoulhm/S###.jpg (기물 사진)
쓰는 법: python3 tools/build_seoulhm.py <desc.json> <쪽그림폴더> <mokgagu-photos/photos/seoulhm>"""
import json, os, re, sys
import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); os.chdir(ROOT)
DESC = json.load(open(sys.argv[1], encoding='utf-8'))
SRC = sys.argv[2]
PHOTOS = os.path.abspath(sys.argv[3])
HOST = 'https://jungmono.github.io/mokgagu-photos/photos/seoulhm/'
os.makedirs(PHOTOS, exist_ok=True); os.makedirs('thumbs/seoulhm', exist_ok=True)
BOOK = '서울역사박물관 소장유물 특별전 『나무의 방』 (2013)'
GRPS = ['사랑방 가구', '안방 가구', '부엌 가구', '사당 가구', '등촉구']
SEC = lambda n: GRPS[0] if n <= 59 else GRPS[1] if n <= 89 else GRPS[2] if n <= 110 else GRPS[3] if n <= 120 else GRPS[4]
# 한 쪽에 두 점이 실린 쪽: 캡션 y(150dpi) — 위 캡션 기물은 위쪽, 아래 캡션 기물은 아래쪽 반을 자른다
# 자동으로 못 찾은 기물 사진 상자(150dpi 쪽 좌표)
MANUAL = {42: (0, 345, 1275, 1112), 94: (0, 280, 1275, 1040), 123: (170, 195, 840, 1520), 47: (150, 140, 640, 620), 52: (250, 420, 1060, 1000), 57: (600, 0, 1273, 800), 110: (150, 560, 1180, 920)}
WIDE = {56: [(78, (0, 0, 1275, 1000)), (79, (0, 0, 1275, 1000))], 48: [(70, (130, 830, 1273, 1540)), (71, (0, 830, 860, 1540))]}
WHITE = {57: (585, 135, 805, 300), 123: (798, 190, 840, 350), 48: (1143 + 445, 1335 - 830, 1143 + 770, 1475 - 830)}
EXTRAS = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'seoulhm_extras.json')))
SPLIT = {56: (30, 31, 700), 57: (32, 33, 700), 58: (34, 35, 760), 59: (36, 37, 830), 71: (49, 48, 720), 77: (54, 55, 800), 80: (57, 58, 380)}


def portal(n):
    if '반닫이' in n: return '반닫이'
    if '돈궤' in n: return '돈궤'
    if '뒤주' in n: return '뒤주'
    if re.search('탁자', n): return '사방탁자'
    if n.startswith(('경상', '서안')): return '서안'
    if '약장' in n or '약롱' in n: return '약장'
    if '문갑' in n: return '문갑'
    if re.search('반$|상$|반\\(|상\\(', n) and n not in ('향상', '제상', '요대상', '사선탁'): return '소반'
    if '농' in n: return '농'
    if re.search('장$|의거리', n): return '장'
    if re.search('함$|궤$|갑$|빗접|각게수리$|상자$', n): return '함'
    return ''


def obj_box(im, top, bot):
    """쪽 그림에서 기물 사진 덩어리(사진 띠 또는 기물)를 찾아 상자를 돌려준다."""
    a = np.asarray(im.convert('RGB')).astype(int)[top:bot]
    bg = np.median(np.concatenate([a[:, :8].reshape(-1, 3), a[:, -8:].reshape(-1, 3)]), axis=0)
    m = np.abs(a - bg).sum(axis=2) > 36
    sm = m[::4, ::4]
    sm = ndimage.binary_closing(sm, iterations=3)
    lab, k = ndimage.label(sm)
    if not k: return None
    sizes = ndimage.sum(sm, lab, range(1, k + 1)); j = int(np.argmax(sizes)) + 1
    ys, xs = np.where(lab == j)
    y0, y1, x0, x1 = ys.min() * 4, ys.max() * 4 + 4, xs.min() * 4, xs.max() * 4 + 4
    if (y1 - y0) * (x1 - x0) < 0.04 * a.shape[0] * a.shape[1]: return None
    return (max(0, x0 - 6), top + max(0, y0 - 6), min(im.width, x1 + 6), top + min(a.shape[0], y1 + 6))


rows = []
for l in open('tools/seoulhm_list.txt', encoding='utf-8'):
    if l.startswith('#') or not l.strip(): continue
    a = l.rstrip('\n').split('|')
    rows.append({'no': int(a[0]), 'name': a[1], 'acc': a[2], 'era': a[3], 'mat': a[4], 'size': a[5], 'donor': a[6], 'pages': [int(x) for x in a[7].split(',')]})
assert len(rows) == 126 and [r['no'] for r in rows] == list(range(1, 127))

cov = Image.open(os.path.join(SRC, 'p-001.jpg')).convert('RGB'); cov.thumbnail((600, 800)); cov.save('covers/seoulhm.jpg', quality=85)

saved_pages = {}
def page_pic(p):
    if p not in saved_pages:
        im = Image.open(os.path.join(SRC, 'p-%03d.jpg' % p)).convert('RGB')
        im.save(os.path.join(PHOTOS, 'P%03d.jpg' % p), quality=86, optimize=True)
        saved_pages[p] = {'src': HOST + 'P%03d.jpg' % p, 'w': im.width, 'h': im.height}
    return saved_pages[p]


def fix_desc(t):
    t = re.sub(r'다,\s*', '다. ', t or '')
    if t.startswith('주반은'): t = '나' + t
    return t.strip()


items, ds, photos = [], [], []
for r in rows:
    n = r['no']; id_ = 'S%03d' % n; p0 = r['pages'][0]
    im = Image.open(os.path.join(SRC, 'p-%03d.jpg' % p0)).convert('RGB')
    top, bot = 0, int(im.height * 0.86)
    if p0 in SPLIT:
        up, dn, cut = SPLIT[p0]
        top, bot = (0, cut) if n == up else (cut, int(im.height * 0.86))
    box = MANUAL.get(n) or obj_box(im, top, bot) or (0, top, im.width, bot)
    crop = im.crop(box)
    if n in WIDE:   # 두 쪽에 걸친 사진은 이어 붙인다
        parts = [Image.open(os.path.join(SRC, 'p-%03d.jpg' % p)).convert('RGB').crop(b) for p, b in WIDE[n]]
        crop = Image.new('RGB', (sum(c.width for c in parts), max(c.height for c in parts)), 'white'); x = 0
        for c in parts: crop.paste(c, (x, 0)); x += c.width
        box = (0, 0, 0, 0)
    if n in WHITE:   # 사진 안에 겹친 설명글 지우기
        from PIL import ImageDraw
        x0, y0, x1, y1 = WHITE[n]; c0 = crop.getpixel((x0 - box[0] - 5, y0 - box[1]))
        ImageDraw.Draw(crop).rectangle((x0 - box[0], y0 - box[1], x1 - box[0], y1 - box[1]), fill=c0)
    crop.save(os.path.join(PHOTOS, id_ + '.jpg'), quality=88, optimize=True)
    t = crop.copy(); t.thumbnail((420, 420)); t.save('thumbs/seoulhm/%d.jpg' % n, quality=80, optimize=True)
    V = '?v=20261129b'
    pics = [{'src': HOST + id_ + '.jpg' + V, 'w': crop.width, 'h': crop.height}]   # 도록 서가 형식: 기물 사진(본 사진 + 도록이 함께 실은 세부 사진), 쪽 전체는 올리지 않음
    ex = []
    for (p, x0, y0, x1, y1) in EXTRAS.get(str(n), []):
        if p == p0:
            ix = max(0, min(x1, box[2]) - max(x0, box[0])) * max(0, min(y1, box[3]) - max(y0, box[1]))
            if ix > 0.5 * min((x1 - x0) * (y1 - y0), (box[2] - box[0]) * (box[3] - box[1])): continue
        ex.append((r['pages'].index(p) if p in r['pages'] else 9, y0, x0, p, x1, y1))
    for k, (_, y0, x0, p, x1, y1) in enumerate(sorted(ex), 2):
        c = Image.open(os.path.join(SRC, 'p-%03d.jpg' % p)).convert('RGB').crop((x0, y0, x1, y1))
        c.save(os.path.join(PHOTOS, '%s_%d.jpg' % (id_, k)), quality=88, optimize=True)
        pics.append({'src': HOST + '%s_%d.jpg' % (id_, k) + V, 'w': c.width, 'h': c.height})
    size = r['size'] + (' cm' if r['size'] else '')
    owner = '서울역사박물관' + (' · ' + r['donor'] if r['donor'] else '')
    items.append({'id': id_, 'no': n, 'kind': SEC(n), 'name': r['name'], 'hanja': '', 'era': r['era'], 'mat': r['mat'], 'size': size,
                  'acc': r['acc'], 'donor': r['donor'], 'page': '%d쪽' % p0, 'kr': fix_desc(DESC.get(str(n), '')), 'pics': pics})
    ds.append({'portal': portal(r['name']), 'id': id_, 'name': r['name'], 'hanja': '', 'kind': SEC(n), 'type': portal(r['name']),
               'size_raw': r['size'], 'era': r['era'], 'owner': owner, 'page': '%d쪽' % p0})
    photos.append({'id': id_, 'img': 'thumbs/seoulhm/%d.jpg' % n})

J = lambda o: json.dumps(o, ensure_ascii=False)
s = open('ewha.html', encoding='utf-8').read()


def rep(a, b):
    global s
    assert a in s, a[:70]
    s = s.replace(a, b, 1)


rep('<title>이화여자대학교 박물관 목기·목가구 — 조선의 목가구</title>', '<title>서울역사박물관 『나무의 방』 — 조선의 목가구</title>')
rep('<h1>이화여자대학교 박물관 소장품 — 목기·목가구</h1>', '<h1>서울역사박물관 『나무의 방』 — 소장 목가구 126점</h1>')
rep('예: 소반, 탁자, 화각, 느티나무', '예: 반닫이, 책장, 운현궁, 느티나무')
s = re.sub(r'<script type="application/json" id="ds-items">.*?</script>', lambda m: '<script type="application/json" id="ds-items">' + J(ds) + '</script>', s, flags=re.S)
s = re.sub(r'<script type="application/json" id="ds-photos">.*?</script>', lambda m: '<script type="application/json" id="ds-photos">' + J(photos) + '</script>', s, flags=re.S)
s = re.sub(r'^const ITEMS = .*$', lambda m: 'const ITEMS = ' + J(items) + ';', s, count=1, flags=re.M)
rep("const GRPS = ['소반', '탁자·책장', '장·농', '함·상자', '서안·경상·문방구'];", 'const GRPS = ' + J(GRPS) + ';')
ERAS = ['16~17세기', '17세기', '17~18세기', '18세기', '18~19세기', '19세기', '19세기 말~20세기 초', '20세기', '조선 후기']
rep("const ERAS = ['조선 19세기', '조선 19세기-20세기 초', '20세기 초'];", 'const ERAS = ' + J(ERAS) + ';')
rep("const eOf = (i) => i.era || '';", "const eOf = (i) => { const e = i.era || ''; if (/^1[89]세기 말~20세기|^19세기 말~/.test(e)) return '19세기 말~20세기 초'; if (/^20세기/.test(e)) return '20세기'; if (/^조선|청대|1850/.test(e)) return /1850/.test(e) ? '19세기' : '조선 후기'; if (/^18세기 말~19|^18~19|^18\\^/.test(e)) return '18~19세기'; if (/^17세기 말~18|^17~18/.test(e)) return '17~18세기'; if (/^19세기/.test(e)) return '19세기'; if (/^18세기/.test(e)) return '18세기'; if (/^17세기/.test(e)) return '17세기'; return e; };")
rep("  `이화여자대학교 박물관 소장품 가운데 목기·목가구 <b>${ITEMS.length}</b>점, 사진 ${nPics}장`,", "  `서울역사박물관 소장유물 특별전 『나무의 방』(2013) 도록의 목가구 <b>${ITEMS.length}</b>점 — 사랑방·안방·부엌·사당 가구와 등촉구`,")
rep("  `기종·시대별로 골라 보거나 이름·설명으로 찾을 수 있습니다.`,", "  `방별·시대별로 골라 보거나 이름·재료·설명으로 찾을 수 있습니다. 크기는 가로×세로×높이(cm)로 고쳐 적었습니다.`,")
rep("  `카드를 누르면 박물관 설명과 원본 사진을 크게 볼 수 있습니다.`,", "  `카드를 누르면 기물 사진을 크게 보고 도판해설을 읽을 수 있습니다(스캔 글자 인식이라 오자가 있을 수 있음).`,")
tiles = ("const TILES = [['', '기물 전체', ITEMS.length, '전체 보기'], ['사랑방 가구', '사랑방', cnt('사랑방 가구'), '서안·경상·문갑·책장·약장·함'], "
         "['안방 가구', '안방', cnt('안방 가구'), '의거리·장·농·반닫이·나전함'], ['부엌 가구', '부엌', cnt('부엌 가구'), '찬장·소반·뒤주·목판'], "
         "['사당 가구', '사당', cnt('사당 가구'), '교의·감실·제상·진설탁자'], ['등촉구', '등촉구', cnt('등촉구'), '좌등·등경·등가']];")
s = re.sub(r"^const TILES = .*$", lambda m: tiles, s, count=1, flags=re.M)
rep("(i.name + ' ' + i.kr + ' ' + i.hanja + ' ' + i.mat).includes(q)", "(i.name + ' ' + i.kr + ' ' + i.mat + ' ' + i.era + ' ' + i.acc + ' ' + i.donor).includes(q)")
s = s.replace('data-cid="ewha/${i.id}"', 'data-cid="seoulhm/${i.id}"').replace("dlg.dataset.cid = 'ewha/' + i.id", "dlg.dataset.cid = 'seoulhm/' + i.id")
rep("'박물관 누리집에 사진이 아직 없습니다.'", "'사진이 없습니다.'")
rep(r"/^#(H\d+)$/", r"/^#(S\d+)$/")
rep("<dt>분류</dt><dd>${esc(i.cls || '—')}</dd><dt>소장</dt><dd>이화여자대학교 박물관</dd></dl>",
    "<dt>도판</dt><dd>${i.no}번 · ${esc(i.page)}</dd><dt>소장</dt><dd>서울역사박물관${i.acc ? ' (' + esc(i.acc) + ')' : ''}${i.donor ? ' · ' + esc(i.donor) : ''}</dd><dt>출처</dt><dd>" + BOOK + "</dd></dl>")
open('seoulhm.html', 'w', encoding='utf-8').write(s)
print(len(items), '점', {g: sum(1 for i in items if i['kind'] == g) for g in GRPS})
