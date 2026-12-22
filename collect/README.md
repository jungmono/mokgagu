# 박물관 공개자료 수집기 (`collect/`)

국내외 박물관 공개 API에서 목가구·목칠공예를 받아 **하나의 JSON 스키마**(`collect/schema.json`)로 맞추고,
**기관코드+유물번호**(`uid`)와 **박물관+소장품번호**로 중복을 지운 뒤 `data/museums/` 에 정적 JSON으로 저장합니다.
화면은 `museums-open.html` (GitHub Pages에서 `index.json` → 소스별 파일을 한꺼번에 받아 그림).

기존 e뮤지엄 서가(`emuseum-data.js`, `tools/build_emu_org.py`, 사진 저장소 `mokgagu-photos`)는 그대로 두고, 이 수집기는 옆에 따로 둡니다.
e뮤지엄 사진을 이미 받아 둔 유물(`thumbs/emu/<relicId>.jpg`)은 그 사진을 씁니다.

## 실행
```bash
pip install -r collect/requirements.txt
python -m collect.run                 # 전부
python -m collect.run met cleveland   # 일부만
python -m collect.run --open-only     # CC0·공공누리만(V&A·표시 없음 제외)
python -m collect.run --index-only    # index.json / all.json 만 다시
```
GitHub Actions: `.github/workflows/collect-museums.yml` — 매달 말일(한국 1일 04시) 자동, 또는 Actions 화면 「Run workflow」.
바뀐 결과는 `data/museums-auto` 브랜치 PR로 올라옵니다(바로 main에 넣지 않음).

## 소스
| 소스 | 방식 | 키 | 라이선스 표시 | 비고 |
|---|---|---|---|---|
| `emuseum` e뮤지엄 | 기관 필터 없이 세부 명칭 32종(`terms.py`)마다 끝 페이지까지 → 목록+「검색결과 다운로드」 엑셀로 분류·재질 → 재질·분류로 거름 → 상세에서 공공누리 | 없음 (`EMUSEUM_API_KEY` 있으면 오픈 API 사용) | 상세 쪽의 공공누리 제N유형, 없으면 표시 안 함 | 국립고궁박물관 소장품도 여기로 들어옴. 상세 쪽은 한 쪽에 수 초라 3개씩, `EMUSEUM_DETAIL_MINUTES`(기본 60분) 안에서만 열고 `_cache/emuseum_detail.json`에 쌓아 다음엔 새 것만 엶. 사진은 포털이 이미 받아 둔 것(thumbs/emu)만 보임 |
| `khs` 국가유산청 | `/cha/SearchKindOpenapiList.do` → `Dt.do` | 없음 | 응답에 공공누리 없음 → 출처만 | **해외 접속 차단** → 클라우드·Actions에선 `data/museums/_import/khs_*.json`(한국에서 받아 둔 것)을 씀 |
| `seoulhm` 서울역사박물관 | 서울 열린데이터광장 `historyMuseumItem` | **`SEOUL_API_KEY`** | 데이터셋 표시 공공누리 제2유형 | 사진·유물별 주소가 API에 없음. 서울 서버도 해외 차단일 수 있음 |
| `gogung` 국립고궁박물관 | `openApiYumulLst.do` | 없음 | 공공누리 제1유형 | 2026-12-21 현재 이 API가 유물 칸을 비워 0점 → e뮤지엄으로 수집 |
| `met` The Met | `/v1.1/search`(아시아 미술부) → `/v1/objects/{id}` | 없음 | `isPublicDomain` → CC0 | 빨리 부르면 403, 0.3초 간격 |
| `aic` 시카고 | `/artworks/search` place_of_origin=Korea, is_public_domain | 없음 | CC0 | |
| `cleveland` 클리블랜드 | department=Korean Art, cc0=1 | 없음 | CC0 | |
| `vam` V&A | `q_place_name=Korea` + 상세에서 재질 | 없음 | **CC0 아님** — `VA-TERMS`(비상업) | `--open-only`로 뺄 수 있음 |

## GitHub Secrets
- `SEOUL_API_KEY` — 서울 열린데이터광장 인증키(data.seoul.go.kr → 인증키 신청). 없으면 서울역사박물관을 건너뜀
- `EMUSEUM_API_KEY` — (선택) e뮤지엄 오픈 API 키. 없으면 누리집 검색 방식으로 받음

## 국가유산청 다시 받기(한국 안에서)
한국 PC에서 `python -m collect.run khs` 를 돌리면 바로 받습니다. Python이 없으면 브라우저로 khs.go.kr 을 연 상태에서
받은 목록을 `data/museums/_import/khs_YYYYMMDD.json` (칸 순서는 파일 안 note) 으로 저장하면 됩니다.

## 목가구 거르는 규칙 (`collect/terms.py`)
- 국내: 외국 유물·모형·그림·문서 제외 → 재질이 나무·대나무·칠·나전·화각 → 분류가 가구·소반·문방구면 넣고, 아니면 이름에 세부 명칭이 있을 때만
- 해외: 한국 자료 중 유형이 조각·금속·도자·회화 등이 아니고, 재질에 wood·lacquer·mother-of-pearl·ox horn·bamboo 등이 있고, 유형·제목에 chest·box·table·tray 등이 있을 때

## 사진 없는 기물은 싣지 않음 (2026-12-22)
- `common.photo_only`: 이용조건(공공누리·CC0·V&A) 표시가 없거나 사진이 없는 기물은 저장할 때 뺀다. 자동 수집 때도 같다.
- 해외(메트·V&A·클리블랜드·시카고) 사진은 원래 주소로 띄우면 막히는 곳이 있어 mokgagu-photos `photos/open`, `thumbs/open` 사본만 쓴다. 새 기물은 mokgagu-photos의 `tools/open_todo.json`에 넣고 `open-fetch` 워크플로우로 받은 뒤 `python -m collect.photos`.
- e뮤지엄 새 사진은 mokgagu-photos `emu-fetch`(러너 4대)로 받고 `python -m collect.photos`.
