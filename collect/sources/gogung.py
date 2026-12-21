"""국립고궁박물관 — 공식 OpenAPI 「소장품 통합조회」 https://www.gogung.go.kr/openApiYumulLst.do (키 없음, 공공누리 제1유형).
2026-12-21 확인: 이 API는 유물번호·유물명 칸이 비어 있고 간행물 목록(183건)만 돌려준다 → 유물명이 있는 줄만 담는다(지금은 0점).
고궁박물관 목가구는 e뮤지엄에 「국립고궁박물관」으로 들어 있어 emuseum 소스로 함께 모인다.
※ gogung.go.kr 은 해외 접속을 막는다(한국에서만)."""
import re
from collect.common import session, get, clean, item, kogl
from collect.terms import KO_TERMS, ko_term_of

API = 'https://www.gogung.go.kr/openApiYumulLst.do'


def collect(log=print):
    s = session(); out = []
    for term in KO_TERMS:
        t = get(s, API, params=dict(searchKeyWord=term, pageUnit=100)).text
        for blk in re.findall(r'<list>(.*?)</list>', t, re.S):
            f = {k: clean(v) for k, v in re.findall(r'<(\w+)>\s*(?:<!\[CDATA\[)?(.*?)(?:\]\]>)?\s*</\1>', blk, re.S)}
            if not f.get('relicNm1') or not ko_term_of(f['relicNm1']):
                continue
            out.append(item(source='gogung', inst_code='gogung', object_id=f.get('relicNum') or f.get('seq'), accession_no=f.get('relicNum', ''),
                            title=f['relicNm1'], title_alt=f.get('relicNm2', ''), museum='국립고궁박물관', country='KR', kind=ko_term_of(f['relicNm1']),
                            material=f.get('relicMatl', ''), period=f.get('year', ''), dimensions=f.get('relicSize', ''),
                            image=f.get('thumbImgPath') or None, image_full=f.get('ImgPath') or None, license=kogl('1'),
                            rights_note='공공데이터포털 15033366 이용허락범위', url='https://www.gogung.go.kr/', search_term=term))
    log(f'  [gogung] {len(out)}점')
    return out, dict(name='국립고궁박물관 소장품 통합조회 OpenAPI', license='공공누리 제1유형(공공데이터포털 표시)', note='공식 API가 유물 칸을 비워 둠 — 고궁 목가구는 e뮤지엄으로 수집')
