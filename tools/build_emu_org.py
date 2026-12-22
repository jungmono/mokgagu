"""e뮤지엄 기관 서가 만들기·보태기: python3 tools/build_emu_org.py items.json raw_dir
items.json = [{k, org, pid, no, nm, era, wood, size, lic}, ...]  (e뮤지엄 상세 쪽에서 모은 값, org = 기관 이름)
 · 소장품번호(no)의 앞말이 다른 기관과 겹치면(구입·기증·민속 등) 기관 짧은 이름을 앞에 붙여 키가 겹치지 않게 한다.
 · 이미 있는 기관(k)이면 그 서가에 없는 기물만 보탠다.
emuseum-data.js·emu-photos.js·emu-info.js 에 보태고, 큰 사진(mokgagu-photos)과 썸네일(thumbs/emu)을 만든다."""
import json, subprocess, sys, os, re, unicodedata
from PIL import Image, ImageOps
Image.MAX_IMAGE_PIXELS = None
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); os.chdir(ROOT)
items = json.load(open(sys.argv[1], encoding='utf8')); raw = sys.argv[2]
PHOTOS = os.path.join(os.path.dirname(ROOT), 'mokgagu-photos', 'photos', 'emuseum')
SHORT = lambda org: re.sub(r'(박물관|역사관|민속관|전시관|유물전시관)$', '', org).replace('강릉시 ', '').replace('구례군립', '구례').replace('대학교', '대')
FIX = {'統營二層籠': '통영 이층농', '統營欌': '통영장', '二層籠': '이층농',   # 한자 이름 → 한글(MONO 2026-12-21: 한자로 남기지 않음)
       '삼함(三函)': '삼함', '欌': '장', '찬장(饌欌)': '찬장', '書案': '서안', '衣桁': '횃대', '螺鈿玳瑁漆蓮唐草文箱子': '나전 대모 연당초문 상자',
       '螺鈿漆花鳥竹文函': '나전 화조죽문 함', '文匣': '문갑', '三層欌': '3층장', '慶尙道二層籠': '이층농', '墨柹木三層籠': '3층농',
       '高飛': '고비', '竹張三層籠': '죽장 삼층농', '木製二層饌卓': '이층 찬탁', '千眼廚': '가께수리', '蓮花蝙蝠衣巨里欌': '의걸이장',
       '紅漆禮裝函': '홍칠 예장함', '螺鈿漆花鳥竹蟲文硯床': '나전 화조죽충문 연상', '雙龍二層의걸이 欌': '쌍룡 이층 의걸이장',
       '龍木앞다지': '용목 반닫이', '雙囍반다지': '쌍희 반닫이', '螺鈿函': '나전함', '螺鈿長生文文匣': '나전 장생문 문갑',
       '木製三層饌卓': '삼층 찬탁', '竹張二層籠': '죽장 이층농'}
FIX = {unicodedata.normalize('NFKC', k): v for k, v in FIX.items()}
FIX.update({'농 (2층장)': '이층농', '경상이층농': '이층농', '이농층': '이층농', '이층 책 반닫이': '이층 책반닫이'})
def NORM(n):   # 층수 표기 통일(MONO 2026-12-21): 2층→이층, 삼층→3층, 사층→4층, 「이층 농」→「이층농」
    n = re.sub(r'(?<![0-9])2층', '이층', n).replace('삼층', '3층').replace('사층', '4층')
    n = re.sub(r'(이|\d)층\s+(?=\S)', r'\1층', n).replace('이층롱', '이층농')
    return re.sub(r'([가-힣])\s+(반닫이|반다지)', r'\1\2', n)   # 지역 반닫이는 고유명사라 붙여 씀(MONO 2026-12-21): 영광반닫이·강화도반닫이
def body_size(sz):   # 「가로…, 세로…, 높이…, 가로…(서랍·뚜껑)…」처럼 부속 치수가 이어지면 처음 한 벌(본체)만 남긴다
    out, seen = [], set()
    for part in [x.strip() for x in (sz or '').split(',') if x.strip()]:
        key = re.sub(r'[\d.\s]*(cm|mm|m)?$', '', part).strip()
        if key in seen: break
        seen.add(key); out.append(part)
        if len(out) >= 2 and re.search(r'높이$', key): break   # 높이까지 나왔으면 본체 한 벌이 끝난 것
    return ', '.join(out)
def kind(n):   # 괄호 속 설명은 빼고 본다. 끝이 농이면 농(문갑이층농 등)
    b = re.sub(r'\s*\(.*?\)', '', n)
    if re.search(r'반닫이|반다지|앞다지|궤|괘|살레', b): return 0
    if re.search(r'(농|籠|롱)$', b): return 2
    if re.search(r'함|합|상자|연상|연갑|고리짝|필함|가께수리|각게수리', b) and not re.search(r'장$', b): return 6
    if re.search(r'서안|문갑|탁자|책탁|서탁|찬탁|책상|경상(?!도)|고비|책장|책꽂이', b): return 3
    if re.search(r'농|籠|롱', b): return 2
    if re.search(r'장|欌', b): return 1
    if re.search(r'뒤주', b): return 5
    return 7
J = lambda f, v: json.loads(subprocess.run(['node', '-e', "global.window={};new Function('window',require('fs').readFileSync('%s','utf8'))(window);process.stdout.write(JSON.stringify(window.%s))" % (f, v)], capture_output=True, text=True).stdout)
E_ = J('emuseum-data.js', 'EMU'); P = J('emu-photos.js', 'EMU_PH'); I = J('emu-info.js', 'EMU_INFO')
pids = {v[0] for v in P.values()}
# 앞말이 다른 기관에서도 쓰이는지 미리 센다
used = {}
for o in E_['orgs']:
    for r in o['rows']: used.setdefault(E_['prefs'][r[1]], set()).add(o['k'])
split = lambda no: (lambda m: (m.group(1).strip(), re.sub(r'\s+', '', m.group(2))) if m else ('', no))(re.match(r'^(\D*?)\s*(\d.*)$', no.strip()))
for it in items: used.setdefault(split(it['no'])[0], set()).add(it['k'])
orgs = {o['k']: o for o in E_['orgs']}; added = {}
for it in items:
    k, pid = it['k'], it['pid']
    if pid in pids: continue
    if re.search(r'광복\s*이후|해방\s*이후|2000년\s*이후|현대', it.get('era', '')): continue   # 현대 목기물은 싣지 않음(2026-12-22 MONO)
    pre0, num = split(it['no'])
    s = SHORT(it['org'])
    mine = k in orgs and any(E_['prefs'][r[1]] == pre0 for r in orgs[k]['rows'])   # 이미 그 기관이 쓰는 앞말은 그대로
    pre = pre0 if mine or (used.get(pre0) == {k} and len(pre0) > 2) else s + pre0
    key = pre + ' ' + num
    if key in P: print('중복 키', key, k); continue
    nm = NORM(FIX.get(unicodedata.normalize('NFKC', it['nm']), it['nm']))
    if nm not in E_['names']: E_['names'].append(nm)
    if pre not in E_['prefs']: E_['prefs'].append(pre)
    if k not in orgs: orgs[k] = {'k': k, 'n': it['org'], 'rows': []}; E_['orgs'].append(orgs[k])
    orgs[k]['rows'].append([E_['names'].index(nm), E_['prefs'].index(pre), num, kind(nm)])
    P[key] = [pid, int(it['lic']) if it.get('lic') else 4]; I[key] = [it.get('era', ''), it.get('wood', ''), body_size(it.get('size', ''))]
    pids.add(pid); added[k] = added.get(k, 0) + 1
    im = ImageOps.exif_transpose(Image.open(os.path.join(raw, pid + '.jpg'))).convert('RGB')
    for out, L, q in ((os.path.join(PHOTOS, pid + '.jpg'), 2400, 82), ('thumbs/emu/%s.jpg' % pid, 520, 80)):
        t = im.copy(); t.thumbnail((L, L), Image.LANCZOS); t.save(out, 'JPEG', quality=q, optimize=True)
for k, n in added.items(): print(k, orgs[k]['n'], '+%d' % n, '→', len(orgs[k]['rows']))
src = open('emuseum-data.js', encoding='utf8').read(); i = src.index('window.EMU=')
open('emuseum-data.js', 'w', encoding='utf8').write(src[:i] + 'window.EMU=' + json.dumps(E_, ensure_ascii=False, separators=(',', ':')) + ';')
for f, v, nmv in (('emu-photos.js', P, 'EMU_PH'), ('emu-info.js', I, 'EMU_INFO')):
    s = open(f, encoding='utf8').read(); j = s.index(nmv)
    open(f, 'w', encoding='utf8').write(s[:j] + nmv + '=' + json.dumps(v, ensure_ascii=False, separators=(',', ':')) + ';')
