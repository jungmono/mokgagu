"""1997 『古美術品展示會』 도록 페이지(goin97.html) 만들기 — ijo.html 을 틀로 쓴다.
입력: 목록(번호|품명|가로×깊이×높이|메모), 기물별 크롭 폴더(N.jpg), 표지 사진
사진은 원본 해상도 그대로. 검색 색인은 tools/add_search_goin97.py.
사용: python3 tools/build_goin97.py tools/goin97_list.txt crop/ ../mokgagu-photos/photos/goin97 cover.jpg"""
import json, os, re, sys, shutil
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); os.chdir(ROOT)
LIST, SRC, COVER = sys.argv[1], sys.argv[2], sys.argv[4]
PHOTOS = os.path.abspath(sys.argv[3])
HOST = 'https://jungmono.github.io/mokgagu-photos/photos/goin97/'
os.makedirs(PHOTOS, exist_ok=True); os.makedirs('thumbs/goin97', exist_ok=True)
BOOK = '古美術品展示會 (1997, 롯데월드화랑)'
GRPS = ['반닫이·돈궤', '장·농', '탁자·책장', '상·서안·문갑', '함·상자', '소품']


def grp(n):
    if re.search('반닫이|돈궤', n): return '반닫이·돈궤'
    if re.search('탁자|찬탁|책장', n) and '머릿' not in n: return '탁자·책장'
    if re.search('망건통|화약통|책판', n): return '소품'
    if re.search('경상|서안|문갑$|문갑\\(|연상', n): return '상·서안·문갑'
    if re.search('함|각게수리', n): return '함·상자'
    return '장·농'


def portal(n):
    if '반닫이' in n: return '반닫이'
    if '돈궤' in n: return '돈궤'
    if re.search('탁자|찬탁', n): return '사방탁자'
    if re.search('경상|서안', n): return '서안'
    if re.search('장$|머릿', n): return '장·농'
    return ''


im = Image.open(COVER).convert('RGB'); im.thumbnail((600, 800)); im.save('covers/goin97.jpg', quality=88)
items, ds, photos = [], [], []
for line in open(LIST, encoding='utf-8'):
    no, name, size, memo = line.rstrip('\n').split('|')
    n = int(no); id_ = 'G%03d' % n
    src = os.path.join(SRC, '%d.jpg' % n)
    shutil.copy(src, os.path.join(PHOTOS, id_ + '.jpg'))
    im = Image.open(src).convert('RGB'); w, h = im.size
    t = im.copy(); t.thumbnail((440, 440)); t.save('thumbs/goin97/%d.jpg' % n, quality=82, optimize=True)
    items.append({'id': id_, 'no': n, 'kind': grp(name), 'name': name, 'hanja': '', 'cat': '', 'size': size, 'en': '',
                  'memo': memo, 'pics': [{'src': HOST + id_ + '.jpg', 'w': w, 'h': h}]})
    ds.append({'portal': portal(name), 'id': id_, 'name': name, 'hanja': '', 'kind': grp(name), 'type': '', 'size_raw': size, 'era': '',
               'owner': '1997 고미술품전시회', 'page': ''})
    photos.append({'id': id_, 'img': 'thumbs/goin97/%d.jpg' % n})

J = lambda o: json.dumps(o, ensure_ascii=False)
s = open('ijo.html', encoding='utf-8').read()


def rep(a, b):
    global s
    assert a in s, a[:60]
    s = s.replace(a, b)


def sub(pat, new, flags=0):
    global s
    s, k = re.subn(pat, lambda m: new, s, count=1, flags=flags)
    assert k == 1, pat


rep('<title>李朝家具綜合展(사동화랑) — 조선의 목가구</title>', '<title>古美術品展示會(1997) — 조선의 목가구</title>')
rep('<h1>李朝家具綜合展 — 사동화랑 목공예전 도록</h1>', '<h1>古美術品展示會 — 1997 문화유산의 해 전시 도록</h1>')
rep('예: 반닫이, 경상, 의걸이, 원앙, 무쇠', '예: 반닫이, 책장, 약장, 서안, 함')
sub(r'<script type="application/json" id="ds-items">.*?</script>', '<script type="application/json" id="ds-items">' + J(ds) + '</script>', re.S)
sub(r'<script type="application/json" id="ds-photos">.*?</script>', '<script type="application/json" id="ds-photos">' + J(photos) + '</script>', re.S)
sub(r'^const ITEMS = .*$', 'const ITEMS = ' + J(items) + ';', re.M)
sub(r'^const GRPS = .*$', 'const GRPS = ' + J(GRPS) + ';', re.M)
sub(r'^  `사동화랑.*$', "  `1997년 1월 23일~3월 23일 롯데월드화랑에서 열린 『古美術品展示會』(주관 古美術品 人) 도록의 목가구·목기 <b>${ITEMS.length}</b>점, 사진 ${nPics}장`,", re.M)
sub(r'^  `도록 사진은 흑백.*$', "  `사진은 도록을 촬영한 것이며, 크기가 비어 있는 것은 도록에 적혀 있지 않은 기물입니다.`,", re.M)
tiles = [['반닫이·돈궤', '반닫이·책반닫이·돈궤'], ['장·농', '관복장·약장·머릿장·2층장'], ['탁자·책장', '책장·사방탁자·찬탁'], ['상·서안·문갑', '서안·경상·문갑·연상'], ['함·상자', '함·보석함·각게수리'], ['소품', '망건통·화약통·책판']]
sub(r"^const TILES = .*$", "const TILES = [['', '기물 전체', ITEMS.length, '전체 보기'], " + ', '.join("['%s', '%s', cnt('%s'), '%s']" % (g, g, g, d) for g, d in tiles) + '];', re.M)
rep('data-cid="ijo/${i.id}"', 'data-cid="goin97/${i.id}"')
rep("dlg.dataset.cid = 'ijo/' + i.id", "dlg.dataset.cid = 'goin97/' + i.id")
s = s.replace(r'(J\d+)', r'(G\d+)')
rep('<dt>도록 번호</dt><dd>${i.no}</dd>', '${i.memo ? `<dt>메모</dt><dd>${esc(i.memo)}</dd>` : \'\'}')
rep('<dd>李朝家具綜合展 (사동화랑 목공예전 도록)</dd>', '<dd>' + BOOK + '</dd>')
assert not re.search('李朝|사동|ijo', s), re.findall('.{30}(?:李朝|사동|ijo).{30}', s)[:5]
open('goin97.html', 'w', encoding='utf-8').write(s)
print(len(items), {g: sum(1 for i in items if i['kind'] == g) for g in GRPS})
