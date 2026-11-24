"""사동화랑 『李朝家具綜合展』 도록 페이지(ijo.html) 만들기 — ewha.html 을 틀로 쓴다.
입력: 목록 파일(번호|품명|영문|가로×깊이×높이) + 기물별 크롭 폴더(N.jpg) + 표지 사진
사진은 사용자 촬영본이라 긴 변 1800px, JPEG q82. 검색 색인은 tools/add_search_ijo.py.
사용: python3 tools/build_ijo.py list1.txt crop/ ../mokgagu-photos/photos/ijo cover.jpg"""
import csv, glob, json, os, re, sys
from PIL import Image, ImageOps

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); os.chdir(ROOT)
LIST = sys.argv[1]
SRC = sys.argv[2]
PHOTOS = os.path.abspath(sys.argv[3])
COVER = sys.argv[4]
HOST = 'https://jungmono.github.io/mokgagu-photos/photos/ijo/'
os.makedirs(PHOTOS, exist_ok=True); os.makedirs('thumbs/ijo', exist_ok=True)

BOOK = '李朝家具綜合展 (사동화랑 목공예전 도록)'
GRPS = ['반닫이·돈궤', '장·농', '탁자·책장', '상·서안·문갑', '함·상자', '등잔·촛대·소품']


def grp(n):
    n = re.sub(r'\(.*?\)| 1쌍', '', n)
    if n == '충청도장': return '장·농'
    if '육모지항아리' in n: return '등잔·촛대·소품'
    if '화류사면경' in n: return '상·서안·문갑'
    if re.search('반닫이|반다지|돈궤|돈괴|책괴', n): return '반닫이·돈궤'
    if re.search('탁자|찬탁|책장', n) and '머릿' not in n: return '탁자·책장'
    if re.search('등잔|촛대|초롱|조족등|떡[쌀살]|다식판|오리|기러기|나막신|베갯모|필통|붓통|붓걸이|절구|셋트|고비|목침|연꽃|양면|문짝|재판', n): return '등잔·촛대·소품'
    if re.search('경상|서안|문갑|연상|[사팔십육이원]?[각모]?상$|평상|교자상|국화상|소국화상|원상|책상|외다리상|궁상|향상|경대', n) and not re.search('장$', n): return '상·서안·문갑'
    if re.search('함|합|빗접|거울|반짇|지함|벼루|담배|도장|서류|모자|뒤주', n): return '함·상자'
    return '장·농'


def portal(n):
    if '반닫이' in n or '반다지' in n: return '반닫이'
    if '돈궤' in n or '돈괴' in n: return '돈궤'
    if re.search('탁자|찬탁', n): return '사방탁자'
    if n.startswith(('경상', '서안')) or '서안' in n: return '서안'
    if re.search('장$|장\\(|약장|머릿', n): return '장·농'
    return ''


def hay_extra(n, cat):
    s = ''
    if '돈궤' in n: s += ' 돈궤'
    return s


rows = []
for l in open(LIST, encoding='utf-8'):
    a = l.rstrip('\n').split('|')
    if len(a) >= 3: rows.append({'no': int(a[0]), 'name': a[1], 'en': a[2], 'size_cm': a[3] if len(a) > 3 else ''})
rows.sort(key=lambda r: r['no'])
assert len(rows) == 173, len(rows)
im = ImageOps.exif_transpose(Image.open(COVER)).convert('RGB'); im.thumbnail((600, 800)); im.save('covers/ijo.jpg', quality=85)

items, ds, photos = [], [], []
for n, r in enumerate(rows, 1):
    id_ = 'J%03d' % n
    name, cat = r['name'], r['name']
    im = Image.open(os.path.join(SRC, '%d.jpg' % r['no'])).convert('RGB')
    im.thumbnail((1800, 1800)); w, h = im.size
    im.save(os.path.join(PHOTOS, id_ + '.jpg'), quality=82, optimize=True)
    t = im.copy(); t.thumbnail((440, 440)); t.save('thumbs/ijo/%d.jpg' % n, quality=80, optimize=True)
    items.append({'id': id_, 'no': r['no'], 'kind': grp(name), 'name': name, 'hanja': '', 'cat': '', 'size': r['size_cm'], 'en': r['en'],
                  'memo': '', 'pics': [{'src': HOST + id_ + '.jpg', 'w': w, 'h': h}]})
    ds.append({'portal': portal(name), 'id': id_, 'name': name, 'hanja': '', 'kind': grp(name), 'type': '', 'size_raw': r['size_cm'], 'era': '',
               'owner': '사동화랑 이조가구종합전', 'page': ''})
    photos.append({'id': id_, 'img': 'thumbs/ijo/%d.jpg' % n})

J = lambda o: json.dumps(o, ensure_ascii=False)
s = open('ewha.html', encoding='utf-8').read()


def rep(a, b, count=1):
    global s
    assert s.count(a) >= 1, a[:60]
    s = s.replace(a, b) if count == 0 else s.replace(a, b, count)


rep('<title>이화여자대학교 박물관 목기·목가구 — 조선의 목가구</title>', '<title>李朝家具綜合展(사동화랑) — 조선의 목가구</title>')
rep('<h1>이화여자대학교 박물관 소장품 — 목기·목가구</h1>', '<h1>李朝家具綜合展 — 사동화랑 목공예전 도록</h1>')
rep('  <div class="filters" id="f-era"><span class="lab">시대</span></div>\n', '')
rep('예: 소반, 탁자, 화각, 느티나무', '예: 반닫이, 경상, 의걸이, 원앙, 무쇠')
rep('이름·설명에서 찾기', '이름에서 찾기')
s = re.sub(r'<script type="application/json" id="ds-items">.*?</script>', lambda m: '<script type="application/json" id="ds-items">' + J(ds) + '</script>', s, flags=re.S)
s = re.sub(r'<script type="application/json" id="ds-photos">.*?</script>', lambda m: '<script type="application/json" id="ds-photos">' + J(photos) + '</script>', s, flags=re.S)
s = re.sub(r'^const ITEMS = .*$', lambda m: 'const ITEMS = ' + J(items) + ';', s, count=1, flags=re.M)
rep("const GRPS = ['소반', '탁자·책장', '장·농', '함·상자', '서안·경상·문방구'];", 'const GRPS = ' + J(GRPS) + ';')
rep("const ERAS = ['조선 19세기', '조선 19세기-20세기 초', '20세기 초'];", 'const ERAS = [];')
rep("const eOf = (i) => i.era || '';", "const eOf = (i) => '';")
rep("function chips() { chipRow('f-grp', GRPS, grp, gOf, (v) => { grp = v; }); chipRow('f-era', ERAS, era, eOf, (v) => { era = v; }); }",
    "function chips() { chipRow('f-grp', GRPS, grp, gOf, (v) => { grp = v; }); }")
rep("  `이화여자대학교 박물관 소장품 가운데 목기·목가구 <b>${ITEMS.length}</b>점, 사진 ${nPics}장`,", "  `사동화랑(寺洞畵廊)이 연 목공예전 도록 『李朝家具綜合展』의 기물 <b>${ITEMS.length}</b>점, 사진 ${nPics}장`,")
rep("  `기종·시대별로 골라 보거나 이름·설명으로 찾을 수 있습니다.`,", "  `기종별로 골라 보거나 이름으로 찾을 수 있습니다. 크기는 도록 표기 그대로 가로×깊이×높이(cm)입니다.`,")
rep("  `카드를 누르면 박물관 설명과 원본 사진을 크게 볼 수 있습니다.`,", "  `도록 사진은 흑백 도판을 촬영한 것이며, 영문 이름은 도록에 함께 적힌 표기입니다.`,")
tiles = "const TILES = [['', '기물 전체', ITEMS.length, '전체 보기'], ['반닫이·돈궤', '반닫이·돈궤', cnt('반닫이·돈궤'), '반닫이·반다지·돈궤'], ['장·농', '장·농', cnt('장·농'), '이층장·삼층장·의걸이장·머릿장·약장'], ['탁자·책장', '탁자·책장', cnt('탁자·책장'), '사방탁자·부엌탁자·책장'], ['상·서안·문갑', '상·서안·문갑', cnt('상·서안·문갑'), '경상·사각상·서안·문갑·경대'], ['함·상자', '함·상자', cnt('함·상자'), '함·빗접·서류함·뒤주'], ['등잔·촛대·소품', '등잔·촛대·소품', cnt('등잔·촛대·소품'), '등잔대·촛대·떡살·다식판·목오리']];"
s = re.sub(r"^const TILES = .*$", lambda m: tiles, s, count=1, flags=re.M)
rep('grp === g && !era', 'grp === g')
rep("(!grp || gOf(i) === grp) && (!era || eOf(i) === era) && (!q || (i.name + ' ' + i.kr + ' ' + i.hanja + ' ' + i.mat).includes(q))",
    "(!grp || gOf(i) === grp) && (!q || (i.name + ' ' + (i.en || '')).includes(q))")
rep("${esc(i.era || '')}${i.size ? ' · ' + esc(i.size) : ''}", "${i.size ? esc(i.size) + ' cm' : ''}")
rep('data-cid="ewha/${i.id}"', 'data-cid="ijo/${i.id}"')
rep("dlg.dataset.cid = 'ewha/' + i.id", "dlg.dataset.cid = 'ijo/' + i.id")
rep("'박물관 누리집에 사진이 아직 없습니다.'", "'사진이 없습니다.'")
rep(r"/^#(H\d+)$/", r"/^#(J\d+)$/")
# 상세 창: 시대·재질·분류·소장 → 크기·도록 표기·메모·출처
a = s.index('<dt>시대</dt>'); b = s.index('</dl>', a)
s = s[:a] + ("<dt>크기</dt><dd>${esc(i.size ? i.size + ' cm' : '— (도록에 크기 없음)')}</dd>"
             "${i.en ? `<dt>영문</dt><dd>${esc(i.en)}</dd>` : ''}"
             "<dt>도록 번호</dt><dd>${i.no}</dd>"
             "<dt>출처</dt><dd>" + BOOK + "</dd>") + s[b:]
rep("${i.kr ? `<div class=\"d-desc\">${esc(i.kr)}</div>` : ''}", '')
open('ijo.html', 'w', encoding='utf-8').write(s)
print(len(items), '점', {g: sum(1 for i in items if i['kind'] == g) for g in GRPS})
