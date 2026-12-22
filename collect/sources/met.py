"""The Met Open Access — 키 없음. /v1.1/search(아시아 미술부, 쪽 나눔) → /v1/objects/{id}.
isPublicDomain=true(CC0)이고 한국·가구/목칠공예인 것만 담는다."""
import time
from collect.common import session, get, clean, item, CC0
from collect.terms import en_is_furniture, en_is_korean

API = 'https://collectionapi.metmuseum.org/public/collection'
QUERIES = ['Korea', 'Korean furniture', 'Korean lacquer', 'Joseon', 'Korean box', 'Korean chest', 'Korean table']


def collect(log=print):
    s = session(); ids = []
    for q in QUERIES:
        off = 0
        while True:
            d = get(s, f'{API}/v1.1/search', params=dict(q=q, departmentId=6, offset=off, limit=100)).json()
            got = d.get('objectIDs') or []
            ids += [i for i in got if i not in ids]
            off += len(got)
            if not got or off >= (d.get('total') or 0):
                break
    log(f'  [met] 후보 {len(ids)}건')
    out = []
    for n, oid in enumerate(ids):
        o = None
        for wait in (0, 30, 90):  # 빨리 많이 부르면 403으로 잠시 막힘 — 쉬었다 다시
            time.sleep(wait)
            try:
                o = get(s, f'{API}/v1/objects/{oid}').json(); break
            except Exception as e:  # noqa: BLE001
                if '404' in str(e):
                    break
                log(f'  [met] {oid} 막힘, {wait or 30}초 쉼: {e.__class__.__name__}')
        if not o:
            continue
        time.sleep(0.3)
        if not o.get('isPublicDomain') or not en_is_korean(o.get('culture'), o.get('country'), o.get('period')):
            continue
        if not en_is_furniture(o.get('classification') or o.get('objectName'), (o.get('objectName') or '') + ' ' + (o.get('title') or ''), o.get('medium')):
            continue
        out.append(item(source='met', inst_code='met', object_id=oid, accession_no=o.get('accessionNumber', ''), title=o.get('title', ''),
                        museum='메트로폴리탄 미술관', museum_en='The Metropolitan Museum of Art', country='US',
                        kind=o.get('objectName', ''), classification=o.get('classification', ''), material=o.get('medium', ''),
                        period=' '.join(filter(None, [o.get('period'), o.get('objectDate')])), dimensions=o.get('dimensions', ''),
                        image=o.get('primaryImageSmall') or None, image_full=o.get('primaryImage') or None, license=CC0,
                        rights_note=o.get('creditLine', ''), url=o.get('objectURL', ''), search_term='Korea'))
    return out, dict(name='The Met Open Access', license='CC0 (isPublicDomain)', note='아시아 미술부 한국 자료 중 가구·목칠공예')
