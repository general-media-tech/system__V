#!/usr/bin/env python3
"""(SH-D21 · seq 2095) تكملة tools/btn_calib.js: لكلّ زرّ absent/hidden ⇐ وين بينبنى بالمصدر (ملفّ:سطر + أقرب دالّة قبله)
بيساعد الخارجي يعرف شو لازم يفتح قبل ما يدوّر عليه. قراءة فقط."""
import json, glob, os, re

ROOT = os.path.join(os.path.dirname(__file__), '..')
EMO = re.compile('[\U0001F000-\U0001FAFF\u2190-\u21FF\u2300-\u23FF\u2460-\u27BF\u2900-\u297F\u2B00-\u2BFF\uFE0F\u200d\u2713\u2714\u2717\u2718]')
FN = re.compile(r'(?:function\s+([\w$]+)|(?:window\.)?([\w$]+)\s*=\s*(?:async\s*)?(?:function|\([^)]*\)\s*=>|[\w$]+\s*=>)|^\s*(?:async\s+)?([\w$]+)\s*\([^)]*\)\s*\{)')
cache = {}


def lines(f):
    if f not in cache:
        try:
            cache[f] = open(os.path.join(ROOT, f), encoding='utf8').read().split('\n')
        except Exception:
            cache[f] = []
    return cache[f]


def files_for(page):
    out = [page]
    for l in lines(page):
        for m in re.finditer(r'src="(gmt-[\w.-]+\.js)', l):
            out.append(m.group(1))
    return out


def find(page, text):
    t = EMO.sub('', text).strip()
    if len(t) < 2:
        return None
    for f in files_for(page):
        L = lines(f)
        for i, l in enumerate(L):
            if t in l:
                fn = None
                for j in range(i, max(-1, i - 400), -1):
                    m = FN.search(L[j])
                    if m:
                        nm = next(g for g in m.groups() if g)
                        if nm in ('if', 'for', 'while', 'switch', 'catch', 'function', 'return', 'else', 'try', 'with'):
                            continue
                        fn = nm
                        break
                return {'file': f, 'line': i + 1, 'fn': fn}
    return None


for p in sorted(glob.glob(os.path.join(ROOT, 'data/btn_calib/SH-D21*.json'))):
    d = json.load(open(p, encoding='utf8'))
    for g in d['groups']:
        for b in g['buttons']:
            if b['status'] in ('absent', 'hidden'):
                s = find(g['page'], b['raw'])
                if s:
                    b['src'] = s
    json.dump(d, open(p, 'w', encoding='utf8'), ensure_ascii=False, indent=1)
    n = sum(1 for g in d['groups'] for b in g['buttons'] if b.get('src'))
    print(d['id'], 'src', n)
