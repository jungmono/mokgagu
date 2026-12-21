"""기물 이야기에서 읽은 이름으로 e뮤지엄 기물 이름을 바꾼다(종류도 새 이름에 맞춰 build_emu_org.kind 로 다시 정함). 쓰는 법: python3 tools/emu_rename.py PID=새이름 ...  (뒤에 add_search_emu.py 를 돌린다)"""
import json, subprocess, sys, os, re
os.chdir(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
def kind(n):   # 괄호 속 설명은 빼고 본다. 끝이 농이면 농(문갑이층농 등)
    b = re.sub(r'\s*\(.*?\)', '', n)
    if re.search(r'반닫이|반다지|앞다지|궤|괘|살레', b): return 0
    if re.search(r'(농|籠|롱)$', b): return 2
    if re.search(r'함|합|상자|연상|연갑|고리짝|필함|가께수리|각게수리', b) and not re.search(r'장$', b): return 6
    if re.search(r'서안|문갑|탁자|책탁|서탁|찬탁|책상|경상(?!도)|고비|책장|책꽂이', b): return 3
    if re.search(r'농|籠|롱', b): return 2
    if re.search(r'장|欌', b): return 1
    if re.search(r'뒤주', b): return 5
    return 7
src = open('emuseum-data.js', encoding='utf8').read(); i = src.index('window.EMU=')
J = lambda f, v: json.loads(subprocess.run(['node', '-e', "global.window={};new Function('window',require('fs').readFileSync('%s','utf8'))(window);process.stdout.write(JSON.stringify(window.%s))" % (f, v)], capture_output=True, text=True).stdout)
E = J('emuseum-data.js', 'EMU'); P = J('emu-photos.js', 'EMU_PH'); pid2key = {v[0]: k for k, v in P.items()}
for a in sys.argv[1:]:
    pid, new = a.split('=', 1); key = pid2key[pid]; pre, no = key.split(' ', 1)
    for o in E['orgs']:
        for r in o['rows']:
            if E['prefs'][r[1]] == pre and str(r[2]) == no:
                if new not in E['names']: E['names'].append(new)
                r[0] = E['names'].index(new); r[3] = kind(new); print(o['k'], key, '→', new, E['kinds'][r[3]])
open('emuseum-data.js', 'w', encoding='utf8').write(src[:i] + 'window.EMU=' + json.dumps(E, ensure_ascii=False, separators=(',', ':')) + ';')
