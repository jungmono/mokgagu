/* 첫 화면 기물 아이콘 아래 건수(quick-n.js) 세기 — node tools/build_quick_n.js
   검색 색인(search.js)과 찾기 규칙(find.js), index.html 의 QUICK 목록으로 센다. search_pack.js 끝에서 저절로 돈다. */
const fs = require('fs'), path = require('path');
const at = (f) => path.join(__dirname, '..', f), read = (f) => fs.readFileSync(at(f), 'utf8');
global.window = {};
['search.js', 'find.js'].forEach((f) => new Function('window', read(f))(global.window));
const m = read('index.html').match(/const QUICK = (\[\[[\s\S]*?\]\]);/);
if (!m) { console.error('index.html 에서 QUICK 을 찾지 못했습니다'); process.exit(1); }
const F = window.MKFIND, N = {};
new Function('return ' + m[1])().forEach(([w]) => { N[w] = F.pick(window.SEARCH, F.termsOf(w)).length; });
fs.writeFileSync(at('quick-n.js'), '/* 저절로 만든 파일 — tools/build_quick_n.js */\nwindow.MOKGAGU_QN = ' + JSON.stringify(N) + ';\n');
/* 새 건수가 바로 보이게 주소의 ?v= 도 바꾼다 */
const v = new Date().toISOString().replace(/\D/g, '').slice(0, 12), h = read('index.html');
fs.writeFileSync(at('index.html'), h.replace(/quick-n\.js\?v=\d+/, 'quick-n.js?v=' + v));
console.log(N);
