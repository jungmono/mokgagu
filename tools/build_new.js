/* 새 자료 표시(NEW · 날짜별 목록) 자료 만들기 — node tools/build_new.js
   tools/search_pack.js 를 돌리면 끝에 저절로 함께 돈다. 도록·박물관·경매 자료를 보탠 뒤 따로 할 일은 없다.

   하는 일: 지금 실린 기물 번호를 tools/new_seen.json(이제까지 실린 적 있는 번호)과 견주어,
     처음 보는 번호가 있으면 오늘(한국 날짜) 올린 자료로 new-data.js 에 적는다.
     · 처음 생긴 서가는 all:1(서가 전체가 새 자료), 있던 서가에 보탠 것은 ids 에 번호를 적는다.
     · NEW 는 new.js 가 날짜를 보고 30일 동안만 붙인다. 여기서 지울 필요 없다.
   검색 색인에 없는 자료(K옥션·해외경매·박물관 공개자료 모음)는 그 화면·data/museums/all.json 에서 번호를 읽는다.

   번호 체계만 바꾸는 등 새 자료가 아닌 때: node tools/build_new.js --old  (NEW 없이 번호만 적어 둠) */
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), P = (f) => path.join(ROOT, f), read = (f) => fs.readFileSync(P(f), 'utf8');
const DAYS = 30, KEEP = 40;   /* DAYS 는 new.js 와 같게. KEEP일이 지나면 ids 는 버리고 점수만 남긴다 */
const today = process.env.NEW_TODAY || new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
const age = (d) => Math.round((Date.parse(today) - Date.parse(d)) / 864e5);
const run = (f) => { const w = {}; new Function('window', read(f))(w); return w; };

/* 지금 실린 번호: { 서가: Map(번호 → 색인 줄) } */
const now = {};
const put = (b, id, r) => { (now[b] = now[b] || new Map()).set(String(id), r || (now[b].get(String(id)) || null)); };
run('search.js').SEARCH.forEach((r) => put(r.b, r.pid || r.n, r));
for (const b of ['kauction', 'overseas']) for (const m of read(b + '.html').matchAll(/"id":\s*"([^"]+)"/g)) put(b, m[1]);
JSON.parse(read('data/museums/all.json')).items.forEach((o) => put('museums-open', o.source === 'emuseum' ? o.object_id : o.uid.replace(/[^\w.-]+/g, '-')));

const seen = JSON.parse(read('tools/new_seen.json'));
const list = fs.existsSync(P('new-data.js')) ? run('new-data.js').MOKGAGU_NEW || [] : [];

/* 경매는 회차를 읽어 「제60~64회 온라인경매」처럼 적는다 */
function noteOf(b, ids) {
  const g = {};
  ids.forEach((id) => { const r = now[b].get(id), m = r && String(r.kind || '').match(/제(\d+)회\s*(.*)$/); if (m) (g[m[2]] = g[m[2]] || new Set()).add(+m[1]); });
  return Object.entries(g).map(([nm, S]) => {
    const a = [...S].sort((x, y) => x - y), out = [];
    a.forEach((n) => { const l = out[out.length - 1]; if (l && l[1] === n - 1) l[1] = n; else out.push([n, n]); });
    return ('제' + out.map(([x, y]) => (x === y ? x : x + '~' + y)).join('·') + '회 ' + nm).trim();
  }).join(', ');
}

const old = process.argv.includes('--old'), added = [];
for (const b of Object.keys(now)) {
  const S = new Set(seen[b] || []), fresh = [...now[b].keys()].filter((id) => !S.has(id));
  if (!fresh.length) continue;
  if (!old) {
    let e = list.find((x) => x.d === today && x.b === b);
    if (!e) { e = { d: today, b, n: 0 }; if (seen[b]) e.ids = []; else e.all = 1; list.push(e); }
    if (e.ids) e.ids.push(...fresh);
    added.push(b + ' ' + fresh.length + '점');
  }
  seen[b] = [...S, ...fresh];
}
for (const e of list) {
  const cur = now[e.b] || new Map();
  if (e.ids) {   /* 그 뒤에 삭제한 기물은 점수에서도 뺀다 */
    e.ids = e.ids.filter((id) => cur.has(id)); e.n = e.ids.length;
    const t = noteOf(e.b, e.ids); if (t) e.note = t;
    if (age(e.d) > KEEP) delete e.ids;
  } else if (e.all && e.d === today) e.n = cur.size;
}
const L = list.filter((e) => e.n > 0).sort((x, y) => (x.d < y.d ? 1 : x.d > y.d ? -1 : y.n - x.n));
fs.writeFileSync(P('new-data.js'), '/* 올린 날짜별 새 자료 — tools/build_new.js 가 만든다(손으로 고치지 않음). d 날짜 · b 서가 · n 점수 · all 새 서가 · ids 보탠 기물 */\nwindow.MOKGAGU_NEW = [\n' + L.map((e) => JSON.stringify(e)).join(',\n') + '\n];\n');
fs.writeFileSync(P('tools/new_seen.json'), '{\n' + Object.keys(seen).map((b) => JSON.stringify(b) + ':' + JSON.stringify(seen[b])).join(',\n') + '\n}\n');
console.log('새 자료 표시(new-data.js): ' + (added.length ? today + ' ' + added.join(', ') : '새로 올린 것 없음') + ' · 목록 ' + L.length + '줄');
