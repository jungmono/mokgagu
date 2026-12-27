/* 기물 찾기 규칙 — 첫 화면(index.html)의 검색과 기물 아이콘 건수(quick-n.js)가 함께 쓴다.
   무엇을 「소품」·「장」·「함」·「궤」로 볼지는 여기 한 곳만 고친다.
   고친 뒤 node tools/build_quick_n.js 를 돌리면 아이콘 아래 건수가 맞춰진다(기물을 보탤 때는 search_pack.js 가 저절로 돌린다). 2026-12-27 */
window.MKFIND = (function () {
  const PROV = /(경기|강원|충청|전라|경상|황해|평안|함경|제주)(남|북)?도/g;
  const norm = (s) => s.toLowerCase().replace(/\s+/g, '').replace(PROV, '$1$2');
  /* 소품: 나무로 만든 작은 기물 — 이름에 아래 말이 든 것(2026-12-26 MONO). 종류를 보태려면 이 줄에 더한다.
     빗접·반짇고리·연상·가께수리는 「함」에 두고, 도자기·금속 도록과 이름에 도자기·쇠붙이가 적힌 것은 뺀다 */
  const SOPUM = ['실패', '망건통', '필통', '붓통', '필갑', '필가', '붓걸이', '지통', '고비', '책갑', '벼룻집', '벼루집', '시전지판', '능화판', '서판', '서견대', '경대', '좌경', '갓집', '목침', '베갯모', '팔걸이', '침척', '얼레빗', '얼레', '다식판', '떡살', '찬합', '함지', '주병', '도시락', '등잔대', '촛대', '등가', '좌등', '목안', '기러기', '부적판', '용수판', '인두판', '표주박', '먹통', '제기', '약연', '인장함', '장기판', '홍두깨', '다듬잇방망이', '이남박', '포백척', '선추', '호패', '안경집', '담배합', '연초갑', '재떨이', '화약통', '약통', '바둑', '주판', '윤도', '먹줄통', '다듬이', '나막신', '목어'];
  const SOPUM_AS = { 벼루집: '벼룻집', 등가: '등가·등잔대', 등잔대: '등가·등잔대', 바둑: '바둑판·장기판', 장기판: '바둑판·장기판', 다듬이: '다듬이·홍두깨', 다듬잇방망이: '다듬이·홍두깨', 홍두깨: '다듬이·홍두깨', 함지: '함지박', 이남박: '함지박', 먹줄통: '먹통', 연초갑: '담배합', 기러기: '목안', 침척: '자', 포백척: '자' };   /* 같은 종류끼리 묶는 이름 — 국립박물관 나무 소품(sopum) 서가의 기종과 같게 */
  const sopumOf = (r) => { const n = r.name; if (r.b === 'sopum') return r.kind; if (/^(dojagi|geumsok|wajeon|jikmul|seokjo)$/.test(r.b) || (!/실패/.test(n) && /철제|무쇠|백동|은제|동제|유기|도제|백자|청자|분청|대리석|어피안경|대모안경/.test(n)) || /문갑|빗접|반짇고리|연상|가께수리|각게수리/.test(n)) return ''; const k = SOPUM.find((w) => n.includes(w)) || ''; return SOPUM_AS[k] || k || (n.includes('떡압판') ? '떡살' : ''); };
  /* 궤: 반닫이는 앞을 여닫는 궤이므로 「반닫이」로 찾으면 이름에 궤가 든 것도 함께(2026-12-27 MONO).
     궤장(几杖, 안석과 지팡이)·갑궤수리(가께수리)·궤경대(경대)와 도장·약·찬을 담는 작은 상자(인궤·약궤·주찬궤)는 뺀다 */
  const isGwe = (r) => /궤/.test(r.name) && !/궤장|궤수리|경대|인궤|약궤|주찬궤/.test(r.name);
  function termsOf(raw) {
    let terms = String(raw).split(/[·,]/).map(norm).filter(Boolean);
    /* 같은 말 — 흔히 쓰는 다른 이름도 함께 찾는다(용어 사전의 「같은 말」과 같은 내용) */
    const SYN = [['반닫이', '반다지', '드닫이'], ['궤', '궤짝'], ['사방탁자', '책탁자'], ['뒤주', '쌀뒤주'], ['소반', '밥상', '개다리소반']];
    { const extra = []; terms.forEach((t) => { SYN.forEach((g) => { if (g.includes(t)) g.forEach((n) => extra.push(n)); }); }); /* 「금산 반닫이」를 찾으면 「금산 앞닫이(궤)」도, 반대로도 함께 — 지역 이름이 앞에 붙은 말만 */
      terms.forEach((t) => { const m = t.match(/^(.+?)(반닫이|앞닫이)(궤)?$/); if (!m) return; extra.push(m[1] + (m[2] === '반닫이' ? '앞닫이' : '반닫이')); });
      terms = [...new Set(terms.concat(extra))]; }
    return terms;
  }
  /* 경상(經床): 서안을 찾으면 경상도 함께 — 이름에 경상이 든 책상(경상도 반닫이·청동 경상 불교 의기는 뺌)을 먼저 보여 준다 */
  const gyeong = (r) => /경상/.test(r.name.replace(/경상(남|북)?도/g, '')) && !/반닫이/.test(r.name) && r.b !== 'geumsok';
  function pick(all, terms) {
    /* 한 글자(장·농)는 '소장품'·'장석'·'장터경매'에도 들어 있으니, 물건 이름이 그 글자로 끝나는 것만 (반닫이·뒤주·약장은 각자 자리에서) */
    /* 빗접·반짇고리·연상·연갑·가께수리(각게수리)는 이름이 장·농으로 끝나도 모두 함 — 연상문갑은 문갑이라 장·농에 둔다 */
    const isHam = (n) => !/문갑/.test(n) && /빗접|반짇고리|연상|연갑|가께수리|가게수리|각게수리|갑게수리|개수리/.test(n);
    const nameEnd = (r, q) => { const n = r.name.replace(/\([^)]*\)|[^가-힣]/g, ''); return n.endsWith(q) && !n.includes('반닫이') && !n.includes('뒤주') && !n.includes('약장') && !isHam(n); };
    /* 「함」은 책장의 다른 이름(책함)·의함 같은 풀이에도 들어 있으니, 이름이 장·농으로 끝나는 것(책장 등)은 장·농에 넣고 뺀다 */
    const hamOk = (r) => { const n = r.name.replace(/\([^)]*\)|[^가-힣]/g, ''); if (/문갑/.test(n)) return false;
      if (isHam(n)) return true;   /* 빗접·반짇고리·연상·연갑·가께수리는 함 */
      if (/(장|농)$/.test(n)) return false;
      if (/^(상자|합)( |·|$)/.test(r.kind || '')) return true;   /* 나전·화각의 상자·합도 나무로 만든 함 */
      return r.q.includes('함') && r.fam !== '장·농'; };
    const nm = (r) => r.name.replace(/\([^)]*\)|[^가-힣]/g, '');
    /* 장: 이름이 장으로 끝나는 것(이층장·삼층장·관복장·의걸이장·책장·머릿장…) · 농: 이름이 농으로 끝나는 것(이층농·삼층농·사층농…) */
    const jangNong = (r, q) => isHam(nm(r)) ? false : q === '농' ? (nameEnd(r, '농')) : (nameEnd(r, '장') || ((r.fam === '장·농' || /문갑/.test(r.name)) && !/농$/.test(nm(r))));
    const seoan = terms.includes('서안'), bandaji = terms.includes('반닫이');
    return all.filter((r) => (seoan && gyeong(r)) || (bandaji && isGwe(r)) || terms.some((q) => q === '소품' ? !!sopumOf(r) : (q.length === 1 && (q === '장' || q === '농')) ? jangNong(r, q) : q === '함' ? hamOk(r) : r.q.includes(q)));
  }
  return { norm, termsOf, pick, gyeong, sopumOf };
})();
