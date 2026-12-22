"""e뮤지엄(전국 국립·공립·대학 박물관 소장품) — 기관 필터 없이 목가구 세부 명칭마다 끝 페이지까지 받는다.

· 키 없이(기본): 검색 목록(/headerSearch, 쪽당 36점)에서 유물 id·이름·소장박물관·소장품번호를 읽고,
  같은 쪽의 「검색결과 다운로드」 엑셀(/searchDownload)에서 분류·재질·국적/시대·크기·설명을 같은 순서로 붙인다.
  목가구로 걸러진 것만 상세 쪽(/detail)을 한 번 열어 공공누리 유형을 읽는다(캐시: data/museums/_cache/emuseum_detail.json).
· EMUSEUM_API_KEY 가 있으면: e뮤지엄 오픈 API(/openapi/relic/list)를 쓰고 용도(purposeName)·재질(materialName)로 거른다.
"""
import io, json, os, re, time, html, warnings
from concurrent.futures import ThreadPoolExecutor
import openpyxl
from collect.common import session, get, clean, item, kogl, load_cache, save_cache, ROOT
import threading
from collect.terms import KO_TERMS, ko_is_furniture, ko_term_of

BASE = 'https://www.emuseum.go.kr'
ROWS = 36  # e뮤지엄 목록 최대
NAME = 'e뮤지엄(전국박물관 소장품 검색)'


def _init(s):
    get(s, BASE + '/status')


def _list_page(s, term, page):
    q = dict(detailFlag='false', keyword=term, rows=ROWS, pageNum=page)
    h = get(s, BASE + '/headerSearch', params=q).text
    m = re.search(r'총 <b>([\d,]+)</b>건', h)
    total = int(m.group(1).replace(',', '')) if m else 0
    rows = []
    for blk in h.split('<div class="item">')[1:]:
        pid = re.search(r'id="linkI_(PS\w+)"', blk)
        if not pid:
            continue
        lis = [clean(x) for x in re.findall(r'<li>(.*?)</li>', blk.split('<div class="text">', 1)[-1], re.S)]
        rows.append(dict(pid=pid.group(1), title=clean(html.unescape(re.search(r'class="title[^"]*">(.*?)</div>', blk, re.S).group(1))),
                         museum=lis[0] if lis else '', no=lis[1] if len(lis) > 1 else ''))
    xl = []
    if rows:
        r = get(s, BASE + '/searchDownload', params=q, headers={'Referer': BASE + '/headerSearch'})
        if r.content[:2] == b'PK':
            with warnings.catch_warnings():
                warnings.simplefilter('ignore')
                ws = openpyxl.load_workbook(io.BytesIO(r.content), read_only=True).active
                xl = [dict(zip(('name', 'alt', 'museum', 'era', 'cls', 'material', 'size', 'no', 'desc'), [str(c or '') for c in row]))
                      for row in list(ws.iter_rows(values_only=True))[1:]]
    # 목록과 엑셀은 같은 순서 — 이름·박물관이 맞을 때만 붙인다
    for i, row in enumerate(rows):
        x = xl[i] if i < len(xl) else {}
        if x and (x.get('name', '').strip() == row['title'] or x.get('museum') == row['museum']):
            row.update(alt=x['alt'], era=x['era'], cls=x['cls'], material=x['material'], size=x['size'], desc=x['desc'])
    return total, rows


_lock = threading.Lock()


def _detail(s, pid, cache):
    if pid in cache:
        return cache[pid]
    h = get(s, BASE + '/detail', params={'relicId': pid}).text
    def f(lab):
        m = re.search(r'<li><em>' + lab + r'</em>(.*?)</li>', h, re.S)
        return clean(html.unescape(m.group(1))) if m else ''
    lic = re.search(r'제 ?(\d) ?유형', h)
    d = dict(lic=lic.group(1) if lic else '', cls=f('분류'), material=f('재질'), era=f('국적/시대'), size=f('크기'), alt=f('다른명칭'))
    with _lock:
        cache[pid] = d
    return d


def _portal_licenses():
    """포털이 이미 사진을 올린 e뮤지엄 유물의 공공누리 유형(emu-photos.js: 소장번호 → [relicId, 유형])."""
    p = os.path.join(ROOT, 'emu-photos.js')
    if not os.path.exists(p):
        return {}
    t = open(p, encoding='utf8').read()
    d = json.loads(t[t.index('{'):t.rindex('}') + 1])
    return {v[0]: str(v[1]) for v in d.values() if isinstance(v, list) and len(v) > 1}


PHOTOS = 'https://jungmono.github.io/mokgagu-photos/'
_repo_ids = None


def _photos_repo_ids():
    """mokgagu-photos 저장소 thumbs/emu 에 받아 둔 사진 id 목록(공개자료 모음용으로 GitHub Actions가 받은 것)."""
    global _repo_ids
    if _repo_ids is None:
        _repo_ids = set()
        try:
            s = session(); api = 'https://api.github.com/repos/jungmono/mokgagu-photos'
            sha = next(x['sha'] for x in get(s, api + '/contents/thumbs').json() if x['name'] == 'emu')
            _repo_ids = {x['path'][:-4] for x in get(s, f'{api}/git/trees/{sha}').json()['tree'] if x['path'].endswith('.jpg')}
        except Exception:  # noqa: BLE001  사진 목록을 못 받아도 수집은 계속
            pass
    return _repo_ids


def _local_photo(pid):
    """포털이 받아 둔 e뮤지엄 사진이 있으면 그것을 쓴다(e뮤지엄 사진은 바로 링크가 안 됨).
    포털 서가용은 이 저장소 thumbs/emu, 공개자료 모음용은 mokgagu-photos 의 thumbs/emu."""
    full = PHOTOS + 'photos/emuseum/' + pid + '.jpg'
    if os.path.exists(os.path.join(ROOT, 'thumbs', 'emu', pid + '.jpg')):
        return 'thumbs/emu/' + pid + '.jpg', full
    if pid in _photos_repo_ids():
        return PHOTOS + 'thumbs/emu/' + pid + '.jpg', full
    return None, None


def _search_all(s, terms, max_pages, log):
    """세부 명칭마다 끝 페이지까지 목록+엑셀을 받는다. 결과는 _cache/emuseum_list.json 에 남겨 같은 날 다시 돌릴 때 건너뜀."""
    cached = load_cache('emuseum_list')
    if cached.get('date') == time.strftime('%Y-%m-%d') and not max_pages and cached.get('terms') == list(terms):
        log(f"  [emuseum] 오늘 받은 목록 {len(cached['rows'])}건 재사용"); return cached['rows']
    seen, out = {}, []
    for term in terms:
        page, total = 1, None
        while True:
            try:
                total, rows = _list_page(s, term, page)
            except Exception as e:  # noqa: BLE001
                log(f'  [emuseum] {term} {page}쪽 실패: {e}'); _init(s); break
            for r in rows:
                if r['pid'] in seen:
                    seen[r['pid']]['terms'].append(term); continue
                r['terms'] = [term]; seen[r['pid']] = r; out.append(r)
            last = (total + ROWS - 1) // ROWS
            if page >= last or not rows or (max_pages and page >= max_pages):
                break
            page += 1; time.sleep(0.6)
        log(f'  [emuseum] {term}: 전체 {total}건, {page}쪽까지')
    if not max_pages:
        save_cache('emuseum_list', dict(date=time.strftime('%Y-%m-%d'), terms=list(terms), rows=out))
    return out


def collect_scrape(terms=None, max_pages=None, log=print):
    """상세 쪽(공공누리 확인)은 느려서(한 쪽 수 초) 시간 한도 안에서만 열고 캐시에 쌓는다.
    EMUSEUM_DETAIL_MINUTES(기본 60분)를 넘기면 나머지는 「공공누리 확인 전」으로 두고 다음 실행 때 이어 연다."""
    terms = list(terms or KO_TERMS)
    s = session(); s.headers['User-Agent'] = 'Mozilla/5.0'
    _init(s)
    rows = _search_all(s, terms, max_pages, log)
    cache = load_cache('emuseum_detail'); known = _portal_licenses()
    for r in rows:  # 엑셀이 안 붙은 줄은 상세 캐시에서 채움
        if 'cls' not in r and r['pid'] in cache:
            r.update({k: v for k, v in cache[r['pid']].items() if k != 'lic'})
    keep = [r for r in rows if 'cls' not in r or ko_is_furniture(r['title'], r.get('material'), r.get('cls'), r.get('era'), r.get('alt'))]
    need = [r['pid'] for r in keep if r['pid'] not in cache and r['pid'] not in known]
    budget = time.time() + 60 * float(os.environ.get('EMUSEUM_DETAIL_MINUTES', '60'))
    log(f'  [emuseum] 검색 {len(rows)}건 → 후보 {len(keep)}점, 상세 열 것 {len(need)}점')

    def one(pid):
        if time.time() > budget:
            return
        try:
            _detail(s, pid, cache)
        except Exception as e:  # noqa: BLE001
            log(f'  [emuseum] 상세 {pid} 실패: {e.__class__.__name__}')
    with ThreadPoolExecutor(3) as ex:  # e뮤지엄은 동시에 많이 열면 막힘 — 3개까지
        for i, _ in enumerate(ex.map(one, need)):
            if i % 200 == 199:
                with _lock:
                    save_cache('emuseum_detail', cache)
                log(f'  [emuseum] 상세 {i + 1}/{len(need)}')
    save_cache('emuseum_detail', cache)
    items = []
    for r in keep:
        d = cache.get(r['pid'], {})
        if 'cls' not in r:
            if not d:
                continue
            r.update({k: v for k, v in d.items() if k != 'lic'})
            if not ko_is_furniture(r['title'], r.get('material'), r.get('cls'), r.get('era'), r.get('alt')):
                continue
        lic = known.get(r['pid']) or d.get('lic', '')
        L = kogl(lic) if (lic or d) else {'code': None, 'label': '공공누리 확인 전(원문 확인)', 'url': None}
        img, full = _local_photo(r['pid'])
        items.append(item(source='emuseum', inst_code=r['pid'][:10], object_id=r['pid'], accession_no=r['no'], title=r['title'],
                          title_alt=r.get('alt') or d.get('alt', ''), museum=r['museum'], country='KR', kind=ko_term_of(r['title']) or ko_term_of(r.get('alt', '')),
                          classification=r.get('cls', ''), material=r.get('material', ''), period=re.sub(r'^한국\s*-\s*', '', r.get('era', '')),
                          dimensions=r.get('size', ''), description=clean(r.get('desc'), 400), image=img, image_full=full,
                          license=L, url=f'{BASE}/detail?relicId={r["pid"]}', search_term=','.join(sorted(set(r['terms'])))))
    log(f'  [emuseum] 목가구 {len(items)}점 (공공누리 확인 {sum(1 for x in items if x["license"]["code"])}점)')
    return items


def collect_api(key, terms=None, log=print):
    """e뮤지엄 오픈 API(키 필요). 응답 칸: id, name, museumName, materialName, purposeName, nationalityName, sizeInfo, imgThumUriM."""
    s = session(); items = []
    for term in terms or KO_TERMS:
        page = 1
        while True:
            r = get(s, BASE + '/openapi/relic/list', params=dict(serviceKey=key, name=term, numOfRows=100, pageNo=page))
            recs = re.findall(r'<data>(.*?)</data>', r.text, re.S)
            for rec in recs:
                f = dict(re.findall(r'<item key="(\w+)" value="([^"]*)"', rec))
                if not ko_is_furniture(f.get('name', ''), f.get('materialName', ''), f.get('purposeName', ''), f.get('nationalityName', '')):
                    continue
                items.append(item(source='emuseum', inst_code=f.get('id', '')[:10], object_id=f.get('id'), accession_no=f.get('relicNo', ''),
                                  title=f.get('name', ''), museum=f.get('museumName', ''), country='KR', kind=ko_term_of(f.get('name', '')),
                                  classification=f.get('purposeName', ''), material=f.get('materialName', ''), period=f.get('nationalityName', ''),
                                  dimensions=f.get('sizeInfo', ''), image=f.get('imgThumUriM') or None,
                                  license=kogl(''), url=f'{BASE}/detail?relicId={f.get("id")}', search_term=term))
            tot = re.search(r'<totalCount>(\d+)</totalCount>', r.text)
            if not recs or not tot or page * 100 >= int(tot.group(1)):
                break
            page += 1
        log(f'  [emuseum-api] {term} 끝')
    return items


def collect(log=print, **kw):
    key = os.environ.get('EMUSEUM_API_KEY')
    items = collect_api(key, log=log) if key else collect_scrape(log=log, **kw)
    return items, dict(name=NAME, license='기관별 공공누리(상세 쪽 표시), 없으면 출처만', note='기관 필터 없이 세부 명칭별 끝 페이지까지 수집, 재질·분류로 목가구만 거름')
