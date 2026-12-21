"""목가구 세부 명칭과 거르는 규칙. 명칭을 보태려면 KO_TERMS 에 넣는다."""
import re

# e뮤지엄·국가유산청·서울역사박물관에서 하나씩 검색하는 세부 명칭(MONO 2026-12-21 목록 + 기존 서가에 많은 이름)
KO_TERMS = [
    '반닫이', '이층장', '삼층장', '머릿장', '의걸이장', '책장', '찬장', '약장', '뒤주', '문갑',
    '사방탁자', '소반', '호족반', '나주반', '통영반', '서안', '경상', '궤', '연상', '빗접', '경대',
    '이층농', '삼층농', '반닫이장', '함', '탁자', '찬탁', '고비', '필통', '목침', '좌경', '돈궤',
]

# 해외 소스: 한국 자료 안에서 가구·목칠공예를 고르는 영어 낱말
EN_TERMS = [
    'furniture', 'woodwork', 'wood', 'lacquer', 'mother-of-pearl', 'mother of pearl', 'chest', 'cabinet',
    'box', 'table', 'tray', 'stand', 'desk', 'shelf', 'shelves', 'wardrobe', 'coffer', 'case', 'mirror',
    'pillow', 'brush holder', 'document', 'stationery', 'tortoiseshell', 'ox horn', 'hwagak', 'bandaji',
    'soban', 'stool', 'screen frame', 'rice chest', 'medicine chest',
]

# 목가구로 볼 재질·분류(e뮤지엄 엑셀의 재질·분류 칸, 서울역사박물관 MATERIAL·USAGE_DESC)
KO_MATERIAL = re.compile(r'나무|목재|목\b|^목|죽|대나무|칠|나전|화각|옻')
KO_CLASS_STRONG = re.compile(r'가구|목공예|반상|소반|문방구|제례용구')
KO_CLASS_NOT = re.compile(r'회화|서예|전적|문서|사진|도자|토기|자기|금속|무기|복식|직물|불교 - 불상|화폐|인장')
KO_EXCLUDE_NAME = re.compile(r'모형|미니어처|사진|엽서|도면|그림|병풍|족자|탁본|서책|문서|편지|지도|목판|판목|현판')


def ko_is_furniture(name: str, material: str, cls: str, era: str = '', alt: str = '') -> bool:
    """재질(material)·분류(cls = e뮤지엄 분류, 용도 purposeName) 기준으로 목가구 관련인지 가린다.
    · 나라: 중국·일본 등 외국 유물은 뺌  · 이름: 모형·그림·문서 등은 뺌
    · 재질: 나무·대나무·칠·나전·화각이어야 함(분류가 가구면 재질이 비어도 넣음)
    · 분류: 가구·소반·문방구 등이면 넣고, 아니면 이름에 세부 명칭이 있고 그림·도자 분류가 아닐 때만 넣음"""
    name, material, cls, alt = name or '', material or '', cls or '', alt or ''
    if re.search(r'중국|일본|베트남|서양|유럽|미국|몽골|인도', era or ''):
        return False
    if KO_EXCLUDE_NAME.search(name):
        return False
    wood = bool(KO_MATERIAL.search(material))
    if KO_CLASS_STRONG.search(cls):
        return wood or not material
    if not wood or KO_CLASS_NOT.search(cls):
        return False
    return bool(ko_term_of(name) or ko_term_of(alt))


def ko_term_of(name: str) -> str:
    """이름에서 가장 긴 세부 명칭을 찾아 기종으로 쓴다(없으면 빈칸)."""
    hit = [t for t in KO_TERMS if t in (name or '')]
    return max(hit, key=len) if hit else ''


EN_WOOD = re.compile(r'wood|lacquer|bamboo|mother[- ]of[- ]pearl|abalone|ox[- ]?horn|hwagak|tortoise|pine|paulownia|persimmon|zelkova|walnut|elm|birch|jujube|rattan|willow', re.I)
EN_BAD_KIND = re.compile(r'sculpture|metalwork|arms|armor|jewel|mask|textile|costume|garment|painting|print|photograph|drawing|ceramic|calligraphy|book|manuscript|coin|seal', re.I)


def en_is_furniture(kind: str, title: str = '', material: str = '') -> bool:
    """kind = 소스의 유형·분류 칸, material = 재질 칸.
    · 유형이 조각·금속·무기·장신구·복식·그림·도자 등이면 뺌
    · 재질(없으면 제목)에 나무·옻칠·나전·화각·대나무 등이 있어야 함
    · 유형이나 제목에 가구·상자·탁자·쟁반 등 물건 낱말이 있거나 유형이 Furniture/Lacquer/Wood 여야 함"""
    kind, title, material = kind or '', title or '', material or ''
    if EN_BAD_KIND.search(kind) or re.search(r'\bmask\b|woodblock|printing block', kind + ' ' + title, re.I):
        return False
    if not EN_WOOD.search(material or title):
        return False
    if re.search(r'furniture|lacquer|^wood', kind, re.I):
        return True
    s = kind + ' ' + title
    return any(re.search(r'\b' + re.escape(t) + r'(e?s)?\b', s, re.I) for t in EN_TERMS)


def en_is_korean(*texts: str) -> bool:
    return bool(re.search(r'\bkorea|joseon|chos[oŏ]n|goryeo|kory[oŏ]', ' '.join(t for t in texts if t), re.I))
