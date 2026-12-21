"""서울역사박물관 소장 유물 목록 — 서울 열린데이터광장 OpenAPI historyMuseumItem (인증키 SEOUL_API_KEY 필요).
http://openapi.seoul.go.kr:8088/{KEY}/json/historyMuseumItem/{start}/{end}/  (한 번에 1,000건까지)
칸: MCSJGBNC 소장구분, MCSEQNO1 유물번호, MCSEQNO2 세부번호, MCHGNAME 명칭, MCHJNAME 이명칭, AGE_DESC 국적/시대,
    MATERIAL 재질, SIZE_DESC 크기, USAGE_DESC 용도, DETAIL_DESC 설명
라이선스: 데이터셋(OA-20885) 이용허락범위 「공공누리 2유형: 출처표시+상업적 이용금지」. 사진·개별 유물 주소는 API에 없다."""
import os
from collect.common import session, get, clean, item, kogl
from collect.terms import ko_is_furniture, ko_term_of

DATASET = 'https://data.seoul.go.kr/dataList/OA-20885/S/1/datasetView.do'


def collect(log=print):
    key = os.environ.get('SEOUL_API_KEY')
    if not key:
        log('  [seoulhm] SEOUL_API_KEY 없음 — 건너뜀'); return [], {}
    s = session(); out = []; start = 1; total = None
    while True:
        d = get(s, f'http://openapi.seoul.go.kr:8088/{key}/json/historyMuseumItem/{start}/{start + 999}/').json()
        body = d.get('historyMuseumItem') or {}
        if total is None:
            total = int(body.get('list_total_count') or 0); log(f'  [seoulhm] 전체 {total}건')
        rows = body.get('row') or []
        for r in rows:
            name, mat, use = r.get('MCHGNAME', ''), r.get('MATERIAL', ''), r.get('USAGE_DESC', '')
            if not ko_is_furniture(name, mat, use, r.get('AGE_DESC', ''), r.get('MCHJNAME', '')):
                continue
            no = f"{r.get('MCSJGBNC', '')} {r.get('MCSEQNO1', '')}" + (f"-{r['MCSEQNO2']}" if str(r.get('MCSEQNO2') or '0') not in ('0', '') else '')
            out.append(item(source='seoulhm', inst_code='seoulhm', object_id=f"{r.get('MCSJGBNC')}-{r.get('MCSEQNO1')}-{r.get('MCSEQNO2')}",
                            accession_no=no.strip(), title=name, title_alt=r.get('MCHJNAME', ''), museum='서울역사박물관', country='KR',
                            kind=ko_term_of(name), classification=use, material=mat, period=r.get('AGE_DESC', ''), dimensions=r.get('SIZE_DESC', ''),
                            description=clean(r.get('DETAIL_DESC'), 400), license=kogl('2'), rights_note='데이터셋 이용허락범위(서울 열린데이터광장 OA-20885)',
                            url=DATASET, search_term='전체'))
        start += 1000
        if not rows or start > total:
            break
    return out, dict(name='서울역사박물관 소장 유물 목록(서울 열린데이터광장)', license='공공누리 제2유형(데이터셋 표시)', note='용도·재질로 목가구만 거름')
