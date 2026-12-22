"""공통 스키마·HTTP·중복 제거·저장."""
import datetime, hashlib, json, os, re, time
import requests

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'data', 'museums')
CACHE = os.path.join(ROOT, 'data', 'museums', '_cache')
TODAY = datetime.date.today().isoformat()
UA = 'mokgagu-collector/1.0 (+https://jungmono.github.io/mokgagu/)'

# 라이선스 — 원문에 적힌 것만 넣는다(공공누리 유형이 원문에 없으면 code=None, 출처만 남김)
KOGL = {
    '1': ('KOGL-1', '공공누리 제1유형(출처표시)', 'https://www.kogl.or.kr/info/licenseType1.do'),
    '2': ('KOGL-2', '공공누리 제2유형(출처표시·상업적 이용금지)', 'https://www.kogl.or.kr/info/licenseType2.do'),
    '3': ('KOGL-3', '공공누리 제3유형(출처표시·변경금지)', 'https://www.kogl.or.kr/info/licenseType3.do'),
    '4': ('KOGL-4', '공공누리 제4유형(출처표시·상업적 이용금지·변경금지)', 'https://www.kogl.or.kr/info/licenseType4.do'),
}
CC0 = {'code': 'CC0', 'label': 'CC0 1.0 (퍼블릭 도메인)', 'url': 'https://creativecommons.org/publicdomain/zero/1.0/'}


def kogl(n):
    n = str(n or '').strip()
    if n in KOGL:
        c, l, u = KOGL[n]
        return {'code': c, 'label': l, 'url': u}
    return {'code': None, 'label': '이용조건 원문 확인(공공누리 표시 없음)', 'url': None}


def session():
    s = requests.Session()
    s.headers['User-Agent'] = UA
    return s


def get(s, url, tries=4, wait=2.0, **kw):
    """재시도(점점 길게 쉼)하는 GET. 실패하면 마지막 예외를 올린다."""
    kw.setdefault('timeout', 60)
    err = None
    for i in range(tries):
        try:
            r = s.get(url, **kw)
            if r.status_code in (429, 500, 502, 503, 504):
                raise requests.HTTPError(f'{r.status_code} {url}')
            if 400 <= r.status_code < 500:
                r.raise_for_status()  # 404 등은 다시 해도 같음 — 바로 올림
            r.raise_for_status()
            return r
        except requests.HTTPError as e:
            if e.response is not None and 400 <= e.response.status_code < 500 and e.response.status_code != 429:
                raise
            err = e
            time.sleep(wait * (2 ** i))
        except Exception as e:  # noqa: BLE001 — 네트워크 오류는 모두 다시 시도
            err = e
            time.sleep(wait * (2 ** i))
    raise err


def clean(s, n=None):
    s = re.sub(r'<[^>]+>', ' ', str(s or ''))
    s = re.sub(r'&nbsp;|&#160;', ' ', s)
    s = re.sub(r'\s+', ' ', s).strip()
    return s[:n].rstrip() + '…' if n and len(s) > n else s


def item(**kw):
    """공통 스키마 한 점. 빠진 칸은 None/빈칸으로 채운다(schema.json 참고)."""
    base = dict(uid=None, source=None, inst_code=None, object_id=None, accession_no='', title='', title_alt='',
                museum='', museum_en='', country='', kind='', classification='', material='', period='',
                dimensions='', description='', image=None, image_full=None,
                license={'code': None, 'label': '', 'url': None}, rights_note='', url='', search_term='',
                collected_at=TODAY)
    base.update(kw)
    base['inst_code'] = str(base['inst_code'] or base['source'])
    base['object_id'] = str(base['object_id'])
    base['uid'] = f"{base['inst_code']}:{base['object_id']}"
    return base


def norm_no(s):
    return re.sub(r'[\s\-_.:]+', '', str(s or '')).lower().lstrip('0')


def dedupe(items):
    """기관코드+유물번호(uid)로 1차, 박물관 이름+소장품번호로 2차 중복 제거. 먼저 온 것을 두고 빈 칸만 보탠다."""
    by_uid, by_acc, out = {}, {}, []
    for it in items:
        k2 = (re.sub(r'\s+', '', it.get('museum') or ''), norm_no(it.get('accession_no'))) if it.get('accession_no') else None
        keep = by_uid.get(it['uid']) or (by_acc.get(k2) if k2 else None)
        if keep:
            for f, v in it.items():
                if v and not keep.get(f):
                    keep[f] = v
            terms = set(filter(None, (keep.get('search_term') or '').split(','))) | set(filter(None, (it.get('search_term') or '').split(',')))
            keep['search_term'] = ','.join(sorted(terms))
            continue
        by_uid[it['uid']] = it
        if k2:
            by_acc[k2] = it
        out.append(it)
    return out


def load_cache(name):
    p = os.path.join(CACHE, name + '.json')
    return json.load(open(p, encoding='utf8')) if os.path.exists(p) else {}


def save_cache(name, d):
    os.makedirs(CACHE, exist_ok=True)
    json.dump(d, open(os.path.join(CACHE, name + '.json'), 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'), sort_keys=True)


REQUIRED = {'uid', 'source', 'inst_code', 'object_id', 'title', 'museum', 'license', 'url', 'collected_at'}
DESC_MAX = 200  # 화면은 설명 앞부분만 — 파일을 가볍게(전문은 원문 링크)


def _lean(x):
    """빈 칸은 빼고(필수 칸은 남김) 설명은 앞 200자만 — GitHub Pages에서 빨리 받게."""
    d = x.get('description') or ''
    if len(d) > DESC_MAX:
        x = dict(x, description=d[:DESC_MAX].rstrip() + '…')
    return {k: v for k, v in x.items() if k in REQUIRED or v}


PHOTOS = 'https://jungmono.github.io/mokgagu-photos/'
OPEN_HOSTED = ('met', 'vam', 'cleveland', 'aic')   # 해외 사진은 바로 링크가 막히는 곳이 있어 mokgagu-photos 에 받아 둔 사본만 쓴다
_tree = {}


def photos_repo_ids(folder):
    """mokgagu-photos 저장소 thumbs/<folder> 에 있는 사진 이름(확장자 뺌) 목록."""
    if folder not in _tree:
        _tree[folder] = set()
        try:
            s = session(); api = 'https://api.github.com/repos/jungmono/mokgagu-photos'
            sha = next(x['sha'] for x in get(s, api + '/contents/thumbs').json() if x['name'] == folder)
            _tree[folder] = {x['path'][:-4] for x in get(s, f'{api}/git/trees/{sha}').json()['tree'] if x['path'].endswith('.jpg')}
        except Exception:  # noqa: BLE001
            pass
    return _tree[folder]


def open_key(src, object_id):
    return src + '-' + re.sub(r'[^\w.-]+', '-', str(object_id))


MODERN_KO = re.compile(r'광복\s*이후|해방\s*이후|2000년\s*이후|현대|대한민국|^(아시아|아프리카|아메리카|유럽|중동|오세아니아|기타)\b')


def is_modern(period):
    """현대(1945년 이후) 또는 외국 기물인지. 국내: 광복이후·2000년 이후·현대·외국 지역, 해외: 시대에 적힌 첫 해가 1945 이상(post 1948, 2013, pre 1994 등).
    「20th century」처럼 연도가 없으면 그대로 둔다(2026-12-22 MONO: 현대 목기물은 제외)."""
    p = str(period or '').strip()
    if MODERN_KO.search(p):
        return True
    y = re.search(r'(1[0-9]{3}|20[0-9]{2})', p)
    return bool(y and int(y.group(1)) >= 1945 and not re.search(r'dynasty', p, re.I))


def photo_only(src, items):
    """사진을 실을 수 있는 기물만 남긴다(2026-12-22 MONO 결정: 사진 없는 기물은 싣지 않음).
    이용조건(공공누리·CC0 등) 표시가 없거나 사진이 없으면 뺀다. 해외 소스는 mokgagu-photos 사본으로 주소를 바꾸고 사본이 없으면 뺀다."""
    out = []
    hosted = photos_repo_ids('open') if src in OPEN_HOSTED else None
    for x in items:
        if not (x.get('license') or {}).get('code') or not x.get('image') or is_modern(x.get('period')):
            continue
        if hosted is not None:
            k = open_key(src, x['object_id'])
            if k not in hosted:
                continue
            x = dict(x, image=PHOTOS + 'thumbs/open/' + k + '.jpg', image_full=PHOTOS + 'photos/open/' + k + '.jpg')
        out.append(x)
    return out


def write_source(src, items, meta):
    """data/museums/<src>.json 저장. 사진을 실을 수 있는 기물만(photo_only). 받기에 실패해 0점이면 이전 파일을 지우지 않는다."""
    os.makedirs(OUT, exist_ok=True)
    p = os.path.join(OUT, src + '.json')
    n0 = len(items); items = photo_only(src, items)
    if n0 != len(items):
        print(f'[{src}] 사진 없음·이용조건 없음·현대 {n0 - len(items)}점 뺌')
    if not n0 and os.path.exists(p):
        print(f'[{src}] 0점 — 이전 파일 유지')
        return False
    items = sorted((_lean(x) for x in dedupe(items)), key=lambda x: (x['museum'], x.get('kind', ''), x['title'], x['uid']))
    doc = dict(source=src, updated=TODAY, count=len(items), **meta, items=items)
    json.dump(doc, open(p, 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
    print(f'[{src}] {len(items)}점 → {os.path.relpath(p, ROOT)}')
    return True


def build_index():
    """소스 파일을 모아 index.json(목록·기관별 수)과 all.json(전체 중복 제거)을 만든다."""
    srcs, alls = [], []
    for f in sorted(os.listdir(OUT)):
        if not f.endswith('.json') or f in ('index.json', 'all.json'):
            continue
        d = json.load(open(os.path.join(OUT, f), encoding='utf8'))
        if not d['items']:
            continue  # 사진 실을 기물이 없는 소스는 목록에서 뺌
        museums = {}
        for it in d['items']:
            museums[it['museum']] = museums.get(it['museum'], 0) + 1
        srcs.append(dict(source=d['source'], name=d.get('name'), file=f, updated=d['updated'], count=d['count'],
                         license=d.get('license'), note=d.get('note', ''), museums=museums))
        alls += d['items']
    alls = dedupe(alls)
    json.dump(dict(updated=TODAY, count=len(alls), sources=srcs), open(os.path.join(OUT, 'index.json'), 'w', encoding='utf8'), ensure_ascii=False, indent=1)
    json.dump(dict(updated=TODAY, count=len(alls), items=alls), open(os.path.join(OUT, 'all.json'), 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
    print(f'[index] 소스 {len(srcs)}곳, 중복 제거 뒤 {len(alls)}점')
