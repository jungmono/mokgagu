"""국외소재 한국 목가구 서가(okchf.html, okchf-data.js)를 search.js 에 보태고 작은 그림 thumbs/okchf/N.jpg 를 만든다. 여러 번 돌려도 같다.
쓰는 법:  NODE_PATH=$(npm root -g) python3 tools/add_search_okchf.py [--thumbs]   (--thumbs: 그림도 다시 만든다, playwright 필요)
 · 재단 사진은 저작권 때문에 싣지 않는다. 작은 그림은 한자 이름을 적은 안내 그림이고, CC0(클리블랜드미술관) 것만 실제 사진이다.
 · 재단이 허락하면 thumbs/okchf/N.jpg 를 진짜 사진으로 바꾸고, 사진 저장소 photos/okchf/<id>.jpg 를 넣은 뒤 h 를 True 로 한다."""
import json, os, re, subprocess, sys, tempfile
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); os.chdir(ROOT)
SLUG, CAT = 'okchf', '국외소재 한국 목가구'
d = json.loads(subprocess.run(['node', '-e', "const w={};for(const f of ['okchf-data.js','search.js'])new Function('window',require('fs').readFileSync(f,'utf8'))(w);process.stdout.write(JSON.stringify({D:w.OKCHF,S:w.SEARCH}))"], capture_output=True, text=True, check=True).stdout)
D, rows = d['D'], [r for r in d['S'] if r['b'] != SLUG]
nz = lambda x: re.sub(r'\s+', '', x or '').lower()
for n, r in enumerate(D['rows'], 1):
    pid, name, hj, c, o, era, mat, size, no = r[:9]
    kind, own, nat = D['cats'][c], D['owners'][o], D['nat'][o]
    hay = {nz(x) for x in (name, hj, CAT, own, nat, no, mat, kind if '·' not in kind else '', '국외소재문화유산재단', '국외', '해외')} - {''}
    if kind == '상·소반': hay.add('소반')
    if kind == '함·빗접·경대' and not re.search('경대|거울', name): hay.add('함')
    if '반닫이' in name: hay.add('반닫이')
    if re.search('각게수리|가께수리', name): hay |= {'각게수리', '가께수리'}   # 같은 말
    rows.append({'b': SLUG, 'n': n, 'name': name, 'hanja': hj, 'cat': CAT, 'kind': kind, 'era': era, 'size': size + ' cm' if size else '', 'wood': mat,
                 'owner': own + '(' + nat + ')' + (' · ' + no if no else ''), 'page': '', 't': True, 'pid': str(pid), 'h': False, 'fam': '', 'q': ' '.join(sorted(hay))})
open('search.js', 'w', encoding='utf-8').write('window.SEARCH=' + json.dumps(rows, ensure_ascii=False, separators=(',', ':')) + ';')
subprocess.run(['node', 'tools/search_pack.js'], check=True)
print(len(rows), '건,', SLUG, len(D['rows']))
if '--thumbs' in sys.argv:
    os.makedirs('thumbs/okchf', exist_ok=True)
    only = {a for a in sys.argv if a.isdigit()}   # 뒤에 원문번호를 적으면 그 그림만 다시 만든다
    L = [[n, r[2] or r[1]] for n, r in enumerate(D['rows'], 1) if str(r[0]) not in D['ph'] and (not only or str(r[0]) in only)]
    js = """const {chromium}=require('playwright');(async()=>{const L=%s,b=await chromium.launch(),p=await b.newPage({viewport:{width:400,height:300}});
await p.setContent('<body style="margin:0;height:300px;background:#f6f4f0;display:flex;flex-direction:column;align-items:center;justify-content:center;font-family:serif;text-align:center"><div id=h style="color:#6f675b;letter-spacing:.06em;line-height:1.3;padding:0 24px;word-break:break-all"></div><div style="font:15px sans-serif;color:#8d8679;margin-top:16px">사진은 원문에서</div></body>');
for(const [n,t] of L){await p.evaluate((t)=>{h.textContent=t;h.style.fontSize=(t.length>8?34:t.length>5?44:54)+'px'},t);await p.screenshot({path:'thumbs/okchf/'+n+'.jpg',type:'jpeg',quality:70})}await b.close()})()""" % json.dumps(L, ensure_ascii=False)
    subprocess.run(['node', '-e', js], check=True)
    for n, r in enumerate(D['rows'], 1):
        if str(r[0]) in D['ph']:
            from PIL import Image
            src = '../mokgagu-photos/' + D['ph'][str(r[0])][0].split('/mokgagu-photos/')[1]
            im = Image.open(src).convert('RGB'); im.thumbnail((420, 420)); im.save('thumbs/okchf/%d.jpg' % n, quality=82)
