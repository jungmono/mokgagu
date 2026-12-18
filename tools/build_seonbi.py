"""『선비문화와 목가구』(2010, 신세계백화점 개점 80주년 전시) 도록 페이지(seonbi.html) — goin97.html 을 틀로 쓴다.
입력: <work>/items.py(I), <work>/man.json(기물별 사진 id·크기), <work>/out/photos, <work>/out/thumbs, <work>/cover_full.jpg
사용: python3 tools/build_seonbi.py <work dir> <photos repo photos dir>"""
import json, os, re, shutil, sys
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); os.chdir(ROOT)
W = os.path.abspath(sys.argv[1]); PHOTOS = os.path.abspath(sys.argv[2])
sys.path.insert(0, W); from items import I
SLUG = 'seonbi'
HOST = 'https://jungmono.github.io/mokgagu-photos/photos/%s/' % SLUG
BOOK = '선비문화와 목가구 (2010)'
GRPS = ['문방', '상·서안·문갑', '책궤·장·탁자', '함·합', '생활소품']
os.makedirs(PHOTOS, exist_ok=True); os.makedirs('thumbs/' + SLUG, exist_ok=True)
man = json.load(open(os.path.join(W, 'man.json')))


def grp(n):
    if re.search('필통|지통|붓걸이|고비|필갑|연갑|연상|시전지판|서판|연탁', n): return '문방'
    if re.search('서안|경상|서탁|서견대|문갑', n): return '상·서안·문갑'
    if re.search('책갑|책궤|책장|이층장|탁자', n): return '책궤·장·탁자'
    if re.search('함$|인궤|연초갑|찬합|서류함', n): return '함·합'
    return '생활소품'


def portal(n):
    if '서안' in n: return '서안'
    if '사방탁자' in n: return '사방탁자'
    if re.search('장$', n): return '장·농'
    return ''


shutil.copy(os.path.join(W, 'cover_full.jpg'), 'covers/%s.jpg' % SLUG)
im = Image.open('covers/%s.jpg' % SLUG).convert('RGB'); im.thumbnail((600, 800)); im.save('covers/%s.jpg' % SLUG, quality=88)
items, ds, photos = [], [], []
for n, ((no, name, size, c, owner, _p), pl) in enumerate(zip(I, man), 1):
    key = pl[0]['id']
    for p in pl: shutil.copy(os.path.join(W, 'out/photos', p['id'] + '.jpg'), os.path.join(PHOTOS, p['id'] + '.jpg'))
    shutil.copy(os.path.join(W, 'out/thumbs', '%d.jpg' % no), 'thumbs/%s/%d.jpg' % (SLUG, n))
    m = '도록 %d번 · 소장 %s · %d세기' % (no, owner if owner == '개인' else owner, c)
    if owner == '개인': m = '도록 %d번 · 개인 소장 · %d세기' % (no, c)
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


rep('<title>古美術品展示會(1997) — 조선의 목가구</title>', '<title>선비문화와 목가구(2010) — 조선의 목가구</title>')
rep('<h1>古美術品展示會 — 1997 문화유산의 해 전시 도록</h1>', '<h1>선비문화와 목가구 — 2010 신세계백화점 개점 80주년 전시 도록</h1>')
sub(r'<meta property="og:title" content="[^"]*">', '<meta property="og:title" content="선비문화와 목가구 (2010) — 조선의 목가구">')
sub(r'<meta property="og:image" content="[^"]*">', '<meta property="og:image" content="https://jungmono.github.io/mokgagu/covers/%s.jpg?v=1">' % SLUG)
sub(r'<meta property="og:url" content="[^"]*">', '<meta property="og:url" content="https://jungmono.github.io/mokgagu/%s.html">' % SLUG)
sub(r'<script type="application/json" id="ds-items">.*?</script>', '<script type="application/json" id="ds-items">' + J(ds) + '</script>', re.S)
sub(r'<script type="application/json" id="ds-photos">.*?</script>', '<script type="application/json" id="ds-photos">' + J(photos) + '</script>', re.S)
sub(r'^const ITEMS = .*$', 'const ITEMS = ' + J(items) + ';', re.M)
sub(r'^const GRPS = .*$', 'const GRPS = ' + J(GRPS) + ';', re.M)
sub(r'^  `1997년 1월 23일.*$', "  `신세계백화점 개점 80주년 기념 『선비문화와 목가구 Seonbi Culture and Wooden Furniture』(2010) 도록의 목가구·목기 <b>${ITEMS.length}</b>점, 사진 ${nPics}장`,", re.M)
sub(r'^  `기종별로.*$', "  `기종별로 골라 보거나 이름으로 찾을 수 있습니다. 도록의 한자 이름은 한글로 적었고, 크기는 도록에 적힌 순서와 단위(cm) 그대로입니다. 연대는 모두 조선이며 세기는 기물 메모에 적었습니다.`,", re.M)
sub(r'^  `사진은 도록을 촬영.*$', "  `사진은 도록을 촬영한 것입니다. 도록 79·80번은 촬영본에 없어 싣지 못했습니다.`,", re.M)
tiles = [['문방', '필통·지통·연상·서판'], ['상·서안·문갑', '서안·경상·서탁·문갑'], ['책궤·장·탁자', '책궤·책장·이층장·탁자'], ['함·합', '함·인궤·서류함·찬합'], ['생활소품', '망건통·목침·바둑판·표주박']]
sub(r"^const TILES = .*$", "const TILES = [['', '기물 전체', ITEMS.length, '전체 보기'], " + ', '.join("['%s', '%s', cnt('%s'), '%s']" % (g, g, g, d) for g, d in tiles) + '];', re.M)
rep('data-cid="goin97/${i.id}"', 'data-cid="%s/${i.id}"' % SLUG)
rep("dlg.dataset.cid = 'goin97/' + i.id", "dlg.dataset.cid = '%s/' + i.id" % SLUG)
rep(r'(G\d+)', r'(S\d+)')
rep('<dd>古美術品展示會 (1997, 롯데월드화랑)</dd>', '<dd>' + BOOK + '</dd>')
sub(r'placeholder="이름에서 찾기[^"]*"', 'placeholder="이름에서 찾기 — 예: 필통, 연상, 서안, 문갑, 함"')
assert not re.search('goin97|1997|롯데', s), re.findall('.{30}(?:goin97|1997|롯데).{30}', s)[:5]
open(SLUG + '.html', 'w', encoding='utf-8').write(s)
print(len(items), {g: sum(1 for i in items if i['kind'] == g) for g in GRPS})
