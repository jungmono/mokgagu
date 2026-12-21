"""클리블랜드 미술관 Open Access — 키 없음. 한국미술부(Korean Art) 중 CC0·가구/목칠."""
from collect.common import session, get, item, CC0
from collect.terms import en_is_furniture

API = 'https://openaccess-api.clevelandart.org/api/artworks/'


def collect(log=print):
    s = session(); out = []; skip = 0
    while True:
        d = get(s, API, params=dict(department='Korean Art', cc0=1, limit=500, skip=skip)).json()
        for o in d['data']:
            if o.get('share_license_status') != 'CC0':
                continue
            if not en_is_furniture(o.get('type'), o.get('title'), o.get('technique')):
                continue
            im = (o.get('images') or {})
            out.append(item(source='cleveland', inst_code='cma', object_id=o['id'], accession_no=o.get('accession_number', ''), title=o.get('title', ''),
                            title_alt=o.get('title_in_original_language') or '', museum='클리블랜드 미술관', museum_en='The Cleveland Museum of Art',
                            country='US', kind=o.get('type', ''), classification=o.get('department', ''), material=o.get('technique', ''),
                            period=' '.join(filter(None, [', '.join(o.get('culture') or []), o.get('creation_date')])), dimensions=o.get('measurements', ''),
                            description=(o.get('description') or '')[:400], image=(im.get('web') or {}).get('url'), image_full=(im.get('print') or im.get('web') or {}).get('url'),
                            license=CC0, rights_note=o.get('creditline', ''), url=o.get('url', ''), search_term='Korean Art'))
        skip += len(d['data'])
        if not d['data'] or skip >= d['info']['total']:
            break
    return out, dict(name='Cleveland Museum of Art Open Access', license='CC0 (share_license_status)', note='한국미술부 중 가구·목칠공예')
