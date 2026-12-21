"""시카고 미술관(Art Institute of Chicago) — 키 없음. place_of_origin=Korea 를 모두 받고 공개(is_public_domain)·가구/목칠만."""
import json
from collect.common import session, get, item, CC0
from collect.terms import en_is_furniture

API = 'https://api.artic.edu/api/v1/artworks/search'
FIELDS = 'id,title,main_reference_number,date_display,place_of_origin,medium_display,dimensions,image_id,is_public_domain,artwork_type_title,classification_titles,department_title,credit_line'


def collect(log=print):
    s = session(); out = []; page = 1
    q = {'query': {'bool': {'must': [{'match': {'place_of_origin': 'Korea'}}, {'term': {'is_public_domain': True}}]}}}
    while True:
        d = get(s, API, params={'params': json.dumps(q), 'fields': FIELDS, 'limit': 100, 'page': page}).json()
        for o in d['data']:
            if not en_is_furniture(o.get('artwork_type_title'), o.get('title'), o.get('medium_display')):
                continue
            img = o.get('image_id')
            out.append(item(source='aic', inst_code='aic', object_id=o['id'], accession_no=o.get('main_reference_number', ''), title=o.get('title', ''),
                            museum='시카고 미술관', museum_en='Art Institute of Chicago', country='US', kind=o.get('artwork_type_title', ''),
                            classification=', '.join(o.get('classification_titles') or []), material=o.get('medium_display', ''),
                            period=o.get('date_display', ''), dimensions=o.get('dimensions', ''),
                            image=f'https://www.artic.edu/iiif/2/{img}/full/400,/0/default.jpg' if img else None,
                            image_full=f'https://www.artic.edu/iiif/2/{img}/full/1686,/0/default.jpg' if img else None,
                            license=CC0, rights_note=o.get('credit_line', ''), url=f'https://www.artic.edu/artworks/{o["id"]}', search_term='Korea'))
        if page >= (d['pagination'].get('total_pages') or 1):
            break
        page += 1
    return out, dict(name='Art Institute of Chicago API', license='CC0 (is_public_domain)', note='원산지 한국 중 가구·목칠공예')
