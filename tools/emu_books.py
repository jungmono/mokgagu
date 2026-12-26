"""e뮤지엄 서가 수를 books.js 에 맞춘다: python3 tools/emu_books.py [오늘 날짜]
 · 이미 있는 줄은 items 와 설명의 「N점」만 고치고, 없는 기관은 박물관자료(group museum) 줄을 끝에 보탠다.
 · 기물이 한 점도 없는 기관은 보태지 않는다(사진을 받으면 다시 돌린다)."""
import json, re, subprocess, sys, os, datetime
os.chdir(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
today = sys.argv[1] if len(sys.argv) > 1 else datetime.date.today().isoformat()
E = json.loads(subprocess.run(['node', '-e', "global.window={};new Function('window',require('fs').readFileSync('emuseum-data.js','utf8'))(window);process.stdout.write(JSON.stringify(window.EMU))"], capture_output=True, text=True, check=True).stdout)
ICON = {0: 'bandaji', 1: 'yakjang', 2: 'yakjang', 3: 'takja', 4: 'soban', 5: 'duiju', 6: 'ham', 7: 'ham'}
TONES = ['ju', 'meok', 'nok', 'hwang', 'jjok', 'jaju', 'cheong']
src = open('books.js', encoding='utf8').read(); add = []
for i, o in enumerate(E['orgs']):
    n = len(o['rows'])
    m = re.search(r"^  \{ path: '%s',.*$" % re.escape(o['k']), src, re.M)
    if m:
        line = re.sub(r"items: \d+", 'items: %d' % n, m.group(0)); line = re.sub(r"(가구|실패|소품) [\d,]+점", r'\g<1> %d점' % n, line)
        src = src.replace(m.group(0), line); continue
    if not n: continue
    kinds = [r[3] for r in o['rows']]; top = max(set(kinds), key=kinds.count)
    add.append("  { path: '%s', title: '%s 목가구', desc: 'e뮤지엄 소장품 — 공공누리 사진이 있는 가구 %d점', items: %d, icon: '%s', tone: '%s', added: '%s', group: 'museum' }," % (o['k'], o['n'], n, n, ICON[top], TONES[i % len(TONES)], today))
if add:
    j = src.rindex('];'); src = src[:j] + '\n'.join(add) + '\n' + src[j:]
open('books.js', 'w', encoding='utf8').write(src); print('보탬', len(add))
