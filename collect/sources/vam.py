"""V&A(빅토리아 앤드 앨버트 박물관) — 키 없음. 장소 Korea·사진 있음을 모두 받고 가구/목칠만.
V&A 자료는 CC0가 아니다: 사진은 V&A 이용약관(비상업적 이용 허용)을 따르므로 license.code='VA-TERMS'로 따로 표시한다.
CC0만 원하면 run.py --open-only 로 빼면 된다."""
import re
from collect.common import session, get, item, clean
from collect.terms import en_is_furniture, EN_BAD_KIND

API = 'https://api.vam.ac.uk/v2/objects/search'
LIC = {'code': 'VA-TERMS', 'label': 'V&A 이용약관(비상업적 이용, CC0 아님)', 'url': 'https://www.vam.ac.uk/info/va-websites-terms-conditions'}


def _detail(s, sn):
    r = get(s, f'https://api.vam.ac.uk/v2/object/{sn}').json()['record']
    mat = ', '.join(m['text'] for m in (r.get('materials') or []) + (r.get('techniques') or []))
    titles = [t['title'] for t in r.get('titles') or []]
    alt = next((t for t in titles if re.search(r'[가-힣]', t)), '')
    dims = ', '.join(f"{d['dimension']} {d['value']}{d['unit']}" for d in r.get('dimensions') or [] if d.get('value'))
    return mat, alt, dims, clean(r.get('briefDescription') or r.get('summaryDescription'), 400), r.get('creditLine', '')


def _date_from_desc(desc):
    """설명 속 「early 20th century」「1850-1950」 같은 시대."""
    m = re.search(r'((?:early|mid|late)[- ])?\d{1,2}(?:st|nd|rd|th) century|\b1\d{3}\s*-\s*\d{4}\b', desc or '', re.I)
    return m.group(0) if m else ''


def _acq_year(acc):
    m = re.search(r'-(\d{4})\s*$', acc or '')
    return int(m.group(1)) if m else 0


def collect(log=print):
    s = session(); out = []; page = 1
    while True:
        d = get(s, API, params=dict(q_place_name='Korea', images_exist=1, page_size=100, page=page)).json()
        for o in d['records']:
            if EN_BAD_KIND.search(o.get('objectType') or '') or not en_is_furniture(o.get('objectType'), o.get('_primaryTitle'), 'wood'):
                continue  # 재질은 상세에서 다시 본다
            try:
                mat, alt, dims, desc, credit = _detail(s, o['systemNumber'])
            except Exception as e:  # noqa: BLE001
                log(f"  [vam] {o['systemNumber']} 실패: {e}"); continue
            if not en_is_furniture(o.get('objectType'), o.get('_primaryTitle'), mat):
                continue
            period = o.get('_primaryDate', '') or _date_from_desc(desc)
            if not period and _acq_year(o.get('accessionNumber', '')) >= 2000:
                continue  # 만든 때가 없고 2000년 이후 들인 것은 현대 작가 작품(예: 2017 레이스 옻칠 쟁반) — 뺌
            iiif = (o.get('_images') or {}).get('_iiif_image_base_url')
            out.append(item(source='vam', inst_code='vam', object_id=o['systemNumber'], accession_no=o.get('accessionNumber', ''),
                            title=o.get('_primaryTitle') or o.get('objectType', ''), title_alt=alt, museum='빅토리아 앤드 앨버트 박물관', museum_en='Victoria and Albert Museum',
                            country='GB', kind=o.get('objectType', ''), material=mat, period=period, dimensions=dims, description=desc,
                            image=iiif + 'full/!400,400/0/default.jpg' if iiif else None, image_full=iiif + 'full/!1600,1600/0/default.jpg' if iiif else None,
                            license=LIC, rights_note=credit, url=f'https://collections.vam.ac.uk/item/{o["systemNumber"]}/', search_term='Korea'))
        if page >= d['info'].get('pages', 1):
            break
        page += 1
    return out, dict(name='V&A Collections API', license='V&A 이용약관(비상업) — CC0 아님', note='장소 Korea 중 가구·목칠공예')
