"""『고미술품 교환전』 1980(제11회)·1981(제12회) 도록 페이지(gyohwan8081.html) — goin97.html 을 틀로 쓴다.
입력: /home/claude/w80/items.py(번호·이름·크기·메모), crop/<id>.jpg(기물별 크롭). 사진은 크롭 원본 해상도 그대로.
사용: python3 tools/build_gyohwan.py <work dir> <photos repo photos dir> <cover.jpg>"""
import json, os, re, shutil, sys
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); os.chdir(ROOT)
W = os.path.abspath(sys.argv[1]); PHOTOS = os.path.abspath(sys.argv[2]); COVER = sys.argv[3]
sys.path.insert(0, W); from items import I
SLUG = 'gyohwan8081'
HOST = 'https://jungmono.github.io/mokgagu-photos/photos/%s/' % SLUG
BOOK = '고미술품 교환전 (1980-81)'
ERAS = ['1980 제11회', '1981 제12회']
GRPS = ['반닫이·돈궤', '장·농', '탁자·책장', '상·서안·문갑', '함·상자', '소품']
os.makedirs(PHOTOS, exist_ok=True); os.makedirs('thumbs/' + SLUG, exist_ok=True)


def grp(n):
    if re.search('반닫이|돈궤', n): return '반닫이·돈궤'
    if re.search('책장', n) and '머릿' not in n: return '탁자·책장'
    if re.search('판$|고비|표자|목안|먹통|필통|다식판|빗접|벼루집', n): return '소품'
    if re.search('경상|서안|문갑|연상|평상|책상|일각상|향자목 상', n): return '상·서안·문갑'
    if re.search('함|각게수리', n): return '함·상자'
    return '장·농'


def portal(n):
    if '반닫이' in n: return '반닫이'
    if '돈궤' in n: return '돈궤'
    if re.search('서안', n): return '서안'
    if re.search('장$|머릿|뒤주', n): return '장·농'
    return ''


im = Image.open(COVER).convert('RGB'); im.thumbnail((600, 800)); im.save('covers/%s.jpg' % SLUG, quality=88)
items, ds, photos = [], [], []
for n, (p, key, name, size, memo, _b) in enumerate(I, 1):
    yr80 = key.startswith('K80'); no = key.split('-')[1]
    src = os.path.join(W, 'crop', key + '.jpg')
    shutil.copy(src, os.path.join(PHOTOS, key + '.jpg'))
    im = Image.open(src).convert('RGB'); w, h = im.size
    t = im.copy(); t.thumbnail((440, 440)); t.save('thumbs/%s/%d.jpg' % (SLUG, n), quality=82, optimize=True)
    era = ERAS[0] if yr80 else ERAS[1]
    m = ('제11회(1980) 도록 %s번' if yr80 else '제12회(1981) 도록 %s번') % no
    if memo: m += ' · ' + memo
    items.append({'id': key, 'no': n, 'kind': grp(name), 'name': name, 'hanja': '', 'cat': era, 'size': size, 'en': '',
                  'memo': m, 'pics': [{'src': HOST + key + '.jpg', 'w': w, 'h': h}]})
    ds.append({'portal': portal(name), 'id': key, 'name': name, 'hanja': '', 'kind': grp(name), 'type': '', 'size_raw': size, 'era': '',
               'owner': '1980·81 고미술품 교환전', 'page': ''})
    photos.append({'id': key, 'img': 'thumbs/%s/%d.jpg' % (SLUG, n)})

J = lambda o: json.dumps(o, ensure_ascii=False)
s = open('goin97.html', encoding='utf-8').read()


def rep(a, b):
    global s
    assert a in s, a[:60]
    s = s.replace(a, b)


def sub(pat, new, flags=0):
    global s
    s, k = re.subn(pat, lambda m: new, s, count=1, flags=flags)
    assert k == 1, pat


rep('<title>古美術品展示會(1997) — 조선의 목가구</title>', '<title>고미술품 교환전(1980-81) — 조선의 목가구</title>')
rep('<h1>古美術品展示會 — 1997 문화유산의 해 전시 도록</h1>', '<h1>고미술품 교환전 — 1980·81년 도록</h1>')
sub(r'<script type="application/json" id="ds-items">.*?</script>', '<script type="application/json" id="ds-items">' + J(ds) + '</script>', re.S)
sub(r'<script type="application/json" id="ds-photos">.*?</script>', '<script type="application/json" id="ds-photos">' + J(photos) + '</script>', re.S)
sub(r'^const ITEMS = .*$', 'const ITEMS = ' + J(items) + ';', re.M)
sub(r'^const GRPS = .*$', 'const GRPS = ' + J(GRPS) + ';', re.M)
rep("const eOf = (i) => '';", "const eOf = (i) => i.cat;")
sub(r'^const ERAS = .*$', 'const ERAS = ' + J(ERAS) + ';', re.M)
sub(r'^  `1997년 1월 23일.*$', "  `한국고미술상중앙회가 연 『고미술품 교환전시회』 도록 두 권 — 제11회(1980.11.24~29)·제12회(1981.6.8~13, 일신제강빌딩) 목가구·목기 <b>${ITEMS.length}</b>점, 사진 ${nPics}장`,", re.M)
sub(r'^  `기종별로.*$', "  `회차·기종별로 골라 보거나 이름으로 찾을 수 있습니다. 도록의 한자 이름은 한글로, 반다지는 반닫이, 의거리장은 의걸이장 등 지금 쓰는 이름으로 적었습니다. 크기는 가로×깊이×높이(cm)로 바꾸어 적었습니다(도록은 높이×가로×깊이).`,", re.M)
sub(r'^  `사진은 도록을 촬영.*$', "  `사진은 도록을 촬영한 것입니다. 크기 순서를 확신하기 어려운 소품은 도록 표기 그대로 두었고, 크기가 비어 있는 것은 도록에 적혀 있지 않은 기물입니다. 도록에 번호가 겹치는 기물은 회차로 구분합니다.`,", re.M)
tiles = [['반닫이·돈궤', '반닫이·돈궤·뒤주 아님'], ['장·농', '약장·머릿장·의걸이장·3층장'], ['탁자·책장', '책장'], ['상·서안·문갑', '평상·경상·서안·연상·문갑'], ['함·상자', '함·각게수리'], ['소품', '필통·먹통·표주박·목안']]
tiles[0][1] = '반닫이·돈궤'
sub(r"^const TILES = .*$", "const TILES = [['', '기물 전체', ITEMS.length, '전체 보기'], " + ', '.join("['%s', '%s', cnt('%s'), '%s']" % (g, g, g, d) for g, d in tiles) + '];', re.M)
rep('data-cid="goin97/${i.id}"', 'data-cid="%s/${i.id}"' % SLUG)
rep("dlg.dataset.cid = 'goin97/' + i.id", "dlg.dataset.cid = '%s/' + i.id" % SLUG)
rep(r'(G\d+)', r'(K\d+-\d+)')
rep('<dd>古美術品展示會 (1997, 롯데월드화랑)</dd>', '<dd>' + BOOK + '</dd>')
rep('<div class="filters" id="f-grp"><span class="lab">기종</span></div>', '<div class="filters" id="f-era"><span class="lab">회차</span></div>\n  <div class="filters" id="f-grp"><span class="lab">기종</span></div>')
rep("function chips() { chipRow('f-grp', GRPS, grp, gOf, (v) => { grp = v; }); }", "function chips() { chipRow('f-era', ERAS, era, eOf, (v) => { era = v; }); chipRow('f-grp', GRPS, grp, gOf, (v) => { grp = v; }); }")
rep("view = ITEMS.filter((i) => (!grp || gOf(i) === grp) &&", "view = ITEMS.filter((i) => (!grp || gOf(i) === grp) && (!era || eOf(i) === era) &&")
rep("grp = b.dataset.g; era = ''; render();", "grp = b.dataset.g; render();")
assert not re.search('goin97|1997|롯데', s), re.findall('.{30}(?:goin97|1997|롯데).{30}', s)[:5]
open(SLUG + '.html', 'w', encoding='utf-8').write(s)
print(len(items), {g: sum(1 for i in items if i['kind'] == g) for g in GRPS})
