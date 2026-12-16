#!/usr/bin/env python3
"""tools/btn_coverage.py — مصفوفة أداة × شاشة × زرّ × اختبارات (SH-D07a · قراءة فقط).
  python3 tools/btn_coverage.py [--md docs/مصفوفة_الأزرار.md] [--json data/btn_coverage.json] [--index f.js] [--tests dir]"""
import os, re, sys, json, glob
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def arg(k, d):
    return sys.argv[sys.argv.index(k) + 1] if k in sys.argv else d
EMO = re.compile('[\U0001F000-\U0001FFFF☀-➿⬀-⯿️‍↶⇐⇒←→↻✓✔]+')
def norm(s):
    return re.sub(r'\s+', ' ', EMO.sub(' ', s or '')).strip().lower()
ACT = re.compile(r'click|locator|getByText|has-text|\$\(|\$eval|querySelector|\.press\(|dispatchEvent')
def main():
    idx_p = os.path.join(ROOT, arg('--index', 'gmt-btnindex.js'))
    raw = open(idx_p, encoding='utf-8').read()
    idx = json.loads(raw[raw.index('=') + 1:].strip().rstrip(';'))
    tdir = os.path.join(ROOT, arg('--tests', 'tests/harness'))
    tests = {}
    for f in glob.glob(os.path.join(tdir, '*.js')):
        b = os.path.basename(f)
        if not b.startswith('t_'): continue
        try: tests[b] = open(f, encoding='utf-8', errors='ignore').read()
        except Exception: pass
    # فهرس: كلّ نصّ مطبَّع لكلّ اختبار (مقاطع حول كلمات التفاعل)
    hay = {}
    for b, s in tests.items():
        parts = []
        for m in ACT.finditer(s):
            parts.append(s[max(0, m.start() - 120): m.end() + 160])
        hay[b] = norm(' '.join(parts))
    rows = []
    for page, text, hint in idx:
        t = norm(text)
        cov = [b for b, h in hay.items() if t and len(t) >= 3 and t in h][:6]
        rows.append({'page': page, 'text': text, 'tests': cov})
    byp = {}
    for r in rows:
        d = byp.setdefault(r['page'], {'buttons': 0, 'covered': 0}); d['buttons'] += 1; d['covered'] += 1 if r['tests'] else 0
    tot = len(rows); cov = sum(1 for r in rows if r['tests'])
    rep = {'buttons': tot, 'covered': cov, 'uncovered': tot - cov, 'pct': round(100 * cov / max(1, tot), 1), 'pages': byp}
    jp = arg('--json', '')
    if jp:
        open(os.path.join(ROOT, jp), 'w', encoding='utf-8').write(json.dumps({'summary': {k: rep[k] for k in ('buttons', 'covered', 'uncovered', 'pct')}, 'pages': byp}, ensure_ascii=False, indent=1))
    mp = arg('--md', '')
    if mp:
        L = ['# مصفوفة الأزرار × الاختبارات — مولَّدة بـ`tools/btn_coverage.py` (قراءة فقط · SH-D07a)', '',
             '> %d زرّ بـ%d صفحة · مغطّى (نصّه مذكور بتفاعل باختبار) **%d** (%s٪) · بلا اختبار **%d** — تغطية «مظنونة» بالنصّ لا بالسلوك' % (tot, len(byp), cov, rep['pct'], tot - cov), '',
             '| الصفحة | الأزرار | المغطّى | % |', '|---|---|---|---|']
        for p, d in sorted(byp.items(), key=lambda x: x[1]['covered'] / max(1, x[1]['buttons'])):
            L.append('| %s | %d | %d | %d |' % (p, d['buttons'], d['covered'], round(100 * d['covered'] / d['buttons'])))
        open(os.path.join(ROOT, mp), 'w', encoding='utf-8').write('\n'.join(L) + '\n')
    print(json.dumps({k: rep[k] for k in ('buttons', 'covered', 'uncovered', 'pct')}, ensure_ascii=False))
if __name__ == '__main__':
    main()
