#!/usr/bin/env python3
"""(المالك seq 2602) المتجر الحيّ: صور مكسورة أو مكرّرة بعنوانين · وكلام داخلي (مورّد · فاتورة · «يحتاج مراجعة») ظاهر للزبون. قراءة بس.
python3 tools/store_img_check.py   ⇐ خروج 1 إذا في مشكلة"""
import concurrent.futures as F, json, os, re, subprocess, sys, urllib.request
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); t = open(os.path.join(R, 'gmt-config.js'), encoding='utf8').read()
u, k = re.search(r"STORE:\s*\{[\s\S]*?url:\s*'([^']+)'[\s\S]*?key:\s*'([^']+)'", t).groups()
P = json.load(urllib.request.urlopen(urllib.request.Request(u + '/rest/v1/gmt_store?id=eq.1&select=products', headers={'apikey': k, 'Authorization': 'Bearer ' + k}), timeout=50))[0]['products']
bad, remote = [], []; base = lambda x: x.split('?')[0].rsplit('/', 1)[-1]
for p in P:
    im = [x for x in (p.get('images') or []) if isinstance(x, str)]
    for x in {base(a) for a in im if sum(base(b) == base(a) for b in im) > 1}: bad.append(('مكرّرة', p.get('name'), x))
    for x in im:
        if 'github.io/system__V/' in x:
            if not os.path.exists(os.path.join(R, x.split('system__V/')[1].split('?')[0])): bad.append(('ملفّها مو موجود', p.get('name'), x))
        elif x.startswith('http'): remote.append((p.get('name'), x))
# (seq 2613) كلام داخلي أو أحرف لغة تانية بنصّ بيشوفه الزبون: اسم المورّد · رقم فاتورة · «يحتاج مراجعة» …
LEAK = re.compile(r'مراجعة بشرية|يحتاج (?:مراجعة|تحديد)|متعارض|تعارض بين|defect|من الصورة\)|من صورة العلبة|[\u0590-\u05ff]|[\u3040-\u30ff\u4e00-\u9fff\uac00-\ud7af]|[\u0400-\u04ff]|المالك|\bClaude\b|TASK-|ai-memory|shixin|المورّد|(?:من|في|حسب) (?:صورة |نصّ )?(?:ال)?فاتورة|\b(?:IMP|PO|CN)-20\d\d|undefined|\[object', re.I)
for p in P:
    tx = [('الاسم', p.get('name')), ('الوصف', p.get('description')), ('التوافق', p.get('compat'))] + [(str(e.get('label')), str(e.get('label')) + ' ' + str(e.get('value'))) for e in (p.get('specs') or []) if isinstance(e, dict)]
    for w, v in tx:
        m = LEAK.search(str(v or ''))
        if m: bad.append(('كلام داخلي', p.get('name'), w + ': ' + str(v)[max(0, m.start() - 25):m.end() + 25]))
def code(z): return z, subprocess.run(['curl', '-s', '-o', os.devnull, '-m', '20', '-r', '0-50', '-w', '%{http_code}', z[1]], capture_output=True, text=True).stdout
with F.ThreadPoolExecutor(12) as e:
    bad += [('مكسورة ' + c, *z) for z, c in e.map(code, remote) if c not in ('200', '206')]
print('المنتجات %d · صور خارجية انفحصت %d · مشاكل %d' % (len(P), len(remote), len(bad))); [print('  ✘', *b) for b in bad[:40]]; sys.exit(1 if bad else 0)
