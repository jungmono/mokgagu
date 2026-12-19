"""『전통 목가구 특별전 – 경기스타일』(2012, 경기도박물관) 도록 페이지(gyeonggistyle.html) — goin97.html 을 틀로 쓴다.
입력: <work>/items.py(I), <work>/man.json(기물별 사진 id·크기), <work>/out/photos, <work>/out/thumbs, <work>/cover_full.jpg
사용: python3 tools/build_gyeonggistyle.py <work dir> <photos repo photos dir>"""
import json, os, re, shutil, sys
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); os.chdir(ROOT)
W = os.path.abspath(sys.argv[1]); PHOTOS = os.path.abspath(sys.argv[2])
sys.path.insert(0, W); from items import I
SLUG = 'gyeonggistyle'
HOST = 'https://jungmono.github.io/mokgagu-photos/photos/%s/' % SLUG
BOOK = '전통 목가구 특별전 – 경기스타일 (2012, 경기도박물관)'
GRPS = ['서안·문갑·함', '탁자·책장', '장·농', '뒤주', '반닫이·궤', '소반·등가·기타']
os.makedirs(PHOTOS, exist_ok=True); os.makedirs('thumbs/' + SLUG, exist_ok=True)
man = json.load(open(os.path.join(W, 'man.json')))


def grp(n):
    if re.search('반닫이|궤$', n): return '반닫이·궤'
    if '뒤주' in n: return '뒤주'
    if re.search('탁자|책장', n): return '탁자·책장'
    if re.search('서안|경상|서탁|연상|문갑|서류함|보패장|패물함|의함|좌경', n): return '서안·문갑·함'
    if re.search('장$|농$', n): return '장·농'
    return '소반·등가·기타'


def portal(n):
    if '서안' in n: return '서안'
    if '사방탁자' in n or '사층탁자' in n: return '사방탁자'
    if re.search('장$|농$', n): return '장·농'
    return ''


shutil.copy(os.path.join(W, 'cover_full.jpg'), 'covers/%s.jpg' % SLUG)
im = Image.open('covers/%s.jpg' % SLUG).convert('RGB'); im.thumbnail((600, 800)); im.save('covers/%s.jpg' % SLUG, quality=88)
items, ds, photos = [], [], []
for n, ((no, name, size, c, owner, _p), pl) in enumerate(zip(I, man), 1):
    key = pl[0]['id']
    for p in pl: shutil.copy(os.path.join(W, 'out/photos', p['id'] + '.jpg'), os.path.join(PHOTOS, p['id'] + '.jpg'))
    shutil.copy(os.path.join(W, 'out/thumbs', '%d.jpg' % no), 'thumbs/%s/%d.jpg' % (SLUG, n))
    m = '도록 %d번 · 소장 %s · %s' % (no, owner, c)
    if owner == '개인': m = '도록 %d번 · 개인 소장 · %s' % (no, c)
    items.append({'id': key, 'no': n, 'kind': grp(name), 'name': name, 'hanja': '', 'cat': '', 'size': size, 'en': '',
                  'memo': m, 'pics': [{'src': HOST + p['id'] + '.jpg', 'w': p['w'], 'h': p['h']} for p in pl]})
    ds.append({'portal': portal(name), 'id': key, 'name': name, 'hanja': '', 'kind': grp(name), 'type': '', 'size_raw': size, 'era': '조선',
               'owner': owner, 'page': ''})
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


rep('<title>古美術品展示會(1997) — 조선의 목가구</title>', '<title>전통 목가구 특별전 – 경기스타일(2012) — 조선의 목가구</title>')
rep('<h1>古美術品展示會 — 1997 문화유산의 해 전시 도록</h1>', '<h1>전통 목가구 특별전 – 경기스타일 — 2012 경기도박물관 특별전 도록</h1>')
sub(r'<meta property="og:title" content="[^"]*">', '<meta property="og:title" content="전통 목가구 특별전 – 경기스타일 (2012) — 조선의 목가구">')
sub(r'<meta property="og:image" content="[^"]*">', '<meta property="og:image" content="https://jungmono.github.io/mokgagu/covers/%s.jpg?v=1">' % SLUG)
sub(r'<meta property="og:url" content="[^"]*">', '<meta property="og:url" content="https://jungmono.github.io/mokgagu/%s.html">' % SLUG)
sub(r'<script type="application/json" id="ds-items">.*?</script>', '<script type="application/json" id="ds-items">' + J(ds) + '</script>', re.S)
sub(r'<script type="application/json" id="ds-photos">.*?</script>', '<script type="application/json" id="ds-photos">' + J(photos) + '</script>', re.S)
sub(r'^const ITEMS = .*$', 'const ITEMS = ' + J(items) + ';', re.M)
sub(r'^const GRPS = .*$', 'const GRPS = ' + J(GRPS) + ';', re.M)
sub(r'^  `1997년 1월 23일.*$', "  `경기도박물관 특별전 『전통 목가구 특별전 – 경기스타일 Traditional Gyeonggi Style Furniture』(2012. 10. 18.) 도록의 목가구·목기 <b>${ITEMS.length}</b>점, 사진 ${nPics}장`,", re.M)
sub(r'^  `기종별로.*$', "  `기종별로 골라 보거나 이름으로 찾을 수 있습니다. 도록의 한자 이름은 한글로 적었습니다. 도록은 높이, 가로×깊이 순으로 적었는데 여기서는 가로×깊이×높이(cm)로 바꿨습니다. 연대는 모두 조선이며 세기는 기물 메모에 적었습니다.`,", re.M)
sub(r'^  `사진은 도록을 촬영.*$', "  `사진은 도록을 촬영한 것입니다. 도록 46번과 72~77번은 촬영본에 없어 싣지 못했습니다.`,", re.M)
tiles = [['서안·문갑·함', '서안·경상·서탁·문갑·함'], ['탁자·책장', '사방탁자·책장·찬탁자'], ['장·농', '이층장·삼층장·머릿장·약장'], ['뒤주', '뒤주·뒤주장'], ['반닫이·궤', '반닫이·궤'], ['소반·등가·기타', '소반·등가·교의·향상·제상']]
sub(r"^const TILES = .*$", "const TILES = [['', '기물 전체', ITEMS.length, '전체 보기'], " + ', '.join("['%s', '%s', cnt('%s'), '%s']" % (g, g, g, d) for g, d in tiles) + '];', re.M)
rep('data-cid="goin97/${i.id}"', 'data-cid="%s/${i.id}"' % SLUG)
rep("dlg.dataset.cid = 'goin97/' + i.id", "dlg.dataset.cid = '%s/' + i.id" % SLUG)
rep(r'(G\d+)', r'(K\d+)')
rep('<dd>古美術品展示會 (1997, 롯데월드화랑)</dd>', '<dd>' + BOOK + '</dd>')
sub(r'placeholder="이름에서 찾기[^"]*"', 'placeholder="이름에서 찾기 — 예: 반닫이, 머릿장, 삼층장, 약장"')
assert not re.search('goin97|1997|롯데', s), re.findall('.{30}(?:goin97|1997|롯데).{30}', s)[:5]
open(SLUG + '.html', 'w', encoding='utf-8').write(s)
print(len(items), {g: sum(1 for i in items if i['kind'] == g) for g in GRPS})
