"""국가유산청 국가유산 검색 OpenAPI — 키 없음. 지정 문화유산(국보·보물·민속문화유산·시도유산) 중 목공예·목가구.
목록 /cha/SearchKindOpenapiList.do?ccbaMnm1=<이름> → 상세 /cha/SearchKindOpenapiDt.do (분류·사진·설명).
※ 국가유산청 누리집은 해외 접속을 막는다 → 한국에서 돌려야 한다(클라우드·GitHub Actions 에서는 0점, 이전 파일 유지).
라이선스: OpenAPI 응답에 공공누리 유형이 없어 표시하지 않고 출처(국가유산청)만 남긴다."""
import json, os, re, time
from collect.common import session, get, clean, item, kogl, ROOT
from collect.terms import KO_TERMS, ko_term_of

BASE = 'https://www.khs.go.kr/cha'
EXTRA = ['나전', '화각', '목칠', '주칠', '흑칠', '목제', '나무', '소목', '장롱']
WOOD_SUB = re.compile(r'목공예|목칠공예|가구|칠공예')
IMPORT = os.path.join(ROOT, 'data', 'museums', '_import')


def keep(name, cls, gcode):
    """목가구·함·궤만 남긴다(괘불·초상과 함께 지정된 보관 함·궤 포함, 무형·자연·건조물은 뺌)."""
    if not re.match(r'(유물|등록문화유산|기록유산)$', gcode or ''):
        return False
    if re.search(r'시설|건축|운송|이동', cls):
        return False
    if WOOD_SUB.search(cls):
        return True
    if re.search(r'석함|지석|사리|방함록|명함|협궤|궤도|궤장|궤봉|궤관|돛대|홍화각', name):
        return False
    if re.search(r'금속|도자|토도자|석조|천문|지리|무기|복식', cls):
        return False
    if re.search(r'나전|화각|주칠|흑칠', name):
        return True
    if re.search(r'뒤주|경상$|반닫이|문갑|소반|서안|사방탁자', name):
        return True
    return bool(re.search(r'(및|과|와)\s*(괘불)?(궤|함)(\s*일괄)?$|괘불함|괘불궤|영정함', name))


def _mk(term, kd, asno, ct, cpno, kind, name, name2, cls, era, admin, img, desc=''):
    img = ('https://www.khs.go.kr/unisearch/images/' + img) if img and not img.startswith('http') else (img.replace('http://', 'https://') or None)
    return item(source='khs', inst_code='khs', object_id=f'{kd}-{asno}-{ct}', accession_no=cpno, title=name, title_alt=name2,
                museum='' if '＊' in (admin or '') else admin, country='KR', kind=ko_term_of(name) or term, classification=f'{kind} · {cls}',
                period=era, description=desc, image=img, image_full=img, license=kogl(''), rights_note='출처: 국가유산청 국가유산포털',
                search_term=term, url=f'https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaKdcd={kd}&ccbaAsno={asno}&ccbaCtcd={ct}')


def from_import(log=print):
    """한국 안에서(브라우저 등으로) 받아 둔 data/museums/_import/khs_*.json 중 가장 새 것을 읽는다."""
    fs = sorted(f for f in os.listdir(IMPORT) if f.startswith('khs_')) if os.path.isdir(IMPORT) else []
    if not fs:
        return []
    rows = json.load(open(os.path.join(IMPORT, fs[-1]), encoding='utf8'))['rows']
    log(f'  [khs] 해외 접속 차단 — 받아 둔 {fs[-1]} {len(rows)}건 사용')
    return [_mk(*r) for r in rows if keep(r[6], r[8], r[8].split(' - ')[0])]


def _x(t, tag):
    m = re.search(rf'<{tag}>\s*(?:<!\[CDATA\[)?(.*?)(?:\]\]>)?\s*</{tag}>', t, re.S)
    return clean(m.group(1)) if m else ''


def collect(log=print, terms=None):
    try:
        out = _live(log, terms)
    except Exception as e:  # noqa: BLE001 — 해외(클라우드·GitHub Actions)에서는 막힘
        log(f'  [khs] 접속 실패({e.__class__.__name__}) — 받아 둔 파일로 대신함'); out = []
    return out or from_import(log), dict(name='국가유산청 국가유산 검색 OpenAPI', license='응답에 공공누리 표시 없음 — 출처만 표시', note='지정 문화유산 중 목가구·함·궤 (한국 안에서만 접속됨)')


def _live(log, terms):
    s = session(); seen = {}; out = []
    for term in terms or (KO_TERMS + EXTRA):
        page = 1
        while True:
            t = get(s, f'{BASE}/SearchKindOpenapiList.do', params=dict(ccbaMnm1=term, pageUnit=100, pageIndex=page)).text
            its = re.findall(r'<item>(.*?)</item>', t, re.S)
            for it in its:
                k = (_x(it, 'ccbaKdcd'), _x(it, 'ccbaAsno'), _x(it, 'ccbaCtcd'))
                if _x(it, 'ccbaCncl') == 'Y' or k in seen:
                    continue
                seen[k] = term
            tot = int(_x(t, 'totalCnt') or 0)
            if not its or page * 100 >= tot:
                break
            page += 1
    log(f'  [khs] 후보 {len(seen)}건')
    for (kd, asno, ct), term in seen.items():
        d = get(s, f'{BASE}/SearchKindOpenapiDt.do', params=dict(ccbaKdcd=kd, ccbaAsno=asno, ccbaCtcd=ct)).text
        time.sleep(0.2)
        cls = ' - '.join(filter(None, [_x(d, 'gcodeName'), _x(d, 'bcodeName'), _x(d, 'mcodeName'), _x(d, 'scodeName')]))
        if keep(_x(d, 'ccbaMnm1'), cls, _x(d, 'gcodeName')):
            out.append(_mk(term, kd, asno, ct, _x(d, 'ccbaCpno'), _x(d, 'ccmaName'), _x(d, 'ccbaMnm1'), _x(d, 'ccbaMnm2'), cls,
                           _x(d, 'ccceName'), _x(d, 'ccbaAdmin'), _x(d, 'imageUrl'), clean(_x(d, 'content'), 400)))
    return out
