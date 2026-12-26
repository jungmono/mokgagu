"""여러 박물관의 나무 소품을 종류별 한 서가에 모으기·보태기: python3 tools/build_sopum.py 서가키 items.json raw_dir   (서가키: silpae·sopum)
items.json = [{pid, nm, no, museum, era, wood, size, lic, k(종류)}, ...]  (e뮤지엄 상세 쪽에서 모은 값, 공공누리·사진이 있는 것)
 · 여러 박물관을 모으므로 줄 끝에 소장처 번호(orgs[].owners 의 차례)를 더 적는다: [이름, 앞글자, 번호, 기종, 소장처]
 · 이미 실린 기물(pid)은 건너뛴다. 그 뒤 tools/emu_books.py → tools/add_search_emu.py 를 돌린다.
 · 새 서가는 아래 SHELF 에 더하고 <서가키>.html·books.js 줄을 만든다."""
import json, subprocess, sys, os, re
import unicodedata
from PIL import Image, ImageOps
Image.MAX_IMAGE_PIXELS = None
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
KEY = sys.argv[1]; items = json.load(open(sys.argv[2], encoding='utf8')); raw = os.path.abspath(sys.argv[3]); os.chdir(ROOT)
PHOTOS = os.path.join(os.path.dirname(ROOT), 'mokgagu-photos', 'photos', 'emuseum')
SOPUM_KINDS = [('떡살', '떡압판'), ('등가·등잔대', '등잔')] + [(w, w) for w in ('떡살', '다식판', '목안')]   # items 에 k(종류)가 없을 때만 이름으로 짐작한다
SHELF = {   # cat 도록 이름 · intro 서가 첫 줄 · words 검색에 늘 넣는 말 · kind 이름 → 기종
    'silpae': dict(cat='실패(실감개)', intro='실을 감아 두던 실패(실감개)', words=['실패', '실감개'], kind=lambda n: '실패·실감개'),
    'sopum': dict(cat='국립박물관 나무 소품', intro='국립중앙박물관·국립민속박물관의 나무 소품(나무·대나무·나전·화각으로 된 것만)', words=['소품'],
                  kind=lambda n: next((k for k, p in SOPUM_KINDS if re.search(p, n)), '기타')),
}
S = SHELF[KEY]
FIX = {'菱花文실패': '능화문 실패', '石製彩花文실패': '석제 채화문 실패', '竹製梅花文실패': '죽제 매화문 실패', '木製骨裝樹鳥文실패': '목제 골장 수조문 실패',
       '大理石실패': '대리석 실패', '螺鈿실패': '나전 실패', '菱花文彫刻실패': '능화문 조각 실패',
       '木彫菊花文떡살': '목조 국화문 떡살', '木彫華形떡살': '목조 화형 떡살', '木雁': '목안', '木彫十長生文八角筆筒': '목조 십장생문 팔각 필통',
       '木製朱漆八角갓집': '목제 주칠 팔각 갓집', '朱漆함지': '주칠 함지', '木彫圓形小함지': '목조 원형 소함지', '대나무+Q159:Q184지꽂이': '대나무 편지꽂이'}   # 한자 이름 → 한글(MONO 2026-12-21)
FIX = {unicodedata.normalize('NFKC', k): v for k, v in FIX.items()}   # 원문에 호환 한자(菱·螺)가 섞여 있음
J = lambda f, v: json.loads(subprocess.run(['node', '-e', "global.window={};new Function('window',require('fs').readFileSync('%s','utf8'))(window);process.stdout.write(JSON.stringify(window.%s))" % (f, v)], capture_output=True, text=True, check=True).stdout)
E_ = J('emuseum-data.js', 'EMU'); P = J('emu-photos.js', 'EMU_PH'); I = J('emu-info.js', 'EMU_INFO')
def idx(L, v):
    if v not in L: L.append(v)
    return L.index(v)
org = next((o for o in E_['orgs'] if o['k'] == KEY), None)
if not org:
    org = {'k': KEY, 'n': '국립중앙박물관·국립민속박물관', 'owners': [], 'rows': []}; E_['orgs'].append(org)
org.update(cat=S['cat'], intro=S['intro'], words=S['words'])
pids = {v[0] for v in P.values()}; add = 0
for it in items:
    pid = it['pid']; src = os.path.join(raw, pid + '.jpg')
    if pid in pids or not it.get('lic') or not os.path.exists(src): continue
    if re.search(r'광복\s*이후|해방\s*이후|2000년\s*이후|현대', it.get('era', '')): continue   # 현대 기물은 싣지 않음(MONO 2026-12-22)
    pre, no = it['no'].rsplit(' ', 1); key = pre + ' ' + no
    if key in P: print('중복 키', key); continue
    org['rows'].append([idx(E_['names'], FIX.get(unicodedata.normalize('NFKC', it['nm']), it['nm'])), idx(E_['prefs'], pre), no, idx(E_['kinds'], it.get('k') or S['kind'](it['nm'])), idx(org['owners'], it['museum'])])
    P[key] = [pid, int(it['lic'])]; I[key] = [it.get('era', ''), it.get('wood', ''), it.get('size', '')]; pids.add(pid); add += 1
    im = ImageOps.exif_transpose(Image.open(src)).convert('RGB')
    for out, L, q in ((os.path.join(PHOTOS, pid + '.jpg'), 2400, 82), ('thumbs/emu/%s.jpg' % pid, 520, 80)):
        t = im.copy(); t.thumbnail((L, L), Image.LANCZOS); t.save(out, 'JPEG', quality=q, optimize=True)
for f, v, name in (('emuseum-data.js', E_, 'window.EMU='), ('emu-photos.js', P, 'EMU_PH='), ('emu-info.js', I, 'EMU_INFO=')):
    s = open(f, encoding='utf8').read(); j = s.index(name)
    open(f, 'w', encoding='utf8').write(s[:j] + name + json.dumps(v, ensure_ascii=False, separators=(',', ':')) + ';')
print('보탬', add, '→', len(org['rows']))
