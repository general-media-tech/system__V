#!/usr/bin/env python3
"""تدقيق الأدوات على «دستور الأداة الجديدة» (الملحق «ح» · seq B1117/B1127) — كاشف آلي تقريبي لكلّ وحدة gmt-*.js جديدة.
الاستعمال: python3 tools/charter_audit.py [--md docs/تدقيق_الأدوات_الجديدة.md]
كلّ عمود = بند من الدستور يُكشف بالنصّ (تقريبي — ✗ يعني «ما لقيته»، لازم يتحقّق بالعين قبل الإصلاح)."""
import os, re, sys, json, subprocess
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if '--root' in sys.argv: ROOT = os.path.abspath(sys.argv[sys.argv.index('--root') + 1])
TOOLS = ['gmt-suppliers.js', 'gmt-popay.js', 'gmt-porecords.js', 'gmt-poreports.js', 'gmt-poship.js', 'gmt-podocs.js', 'gmt-books.js',
         'gmt-poitem.js', 'gmt-scanrecv.js', 'gmt-carrierstmt.js', 'gmt-custledger.js', 'gmt-quotes.js', 'gmt-serial.js', 'gmt-wclaims.js',
         'gmt-poskit.js', 'gmt-packages.js', 'gmt-oplog.js', 'gmt-reconcile.js']
CHECKS = [
    ('١ رجوع', lambda s: 'data-gmt-modal' in s),
    ('٤ بحث', lambda s: bool(re.search(r'type="search"|placeholder="[^"]*(بحث|ابحث|🔎)', s))),
    ('٣ الأحدث فوق', lambda s: bool(re.search(r'\.reverse\(\)|order=[a-z_]*\.desc|-\s*new Date\(a|b\.[a-z_]*(date|_at)[^;]{0,40}-\s*a\.|localeCompare\(a', s))),
    ('١١ طباعة', lambda s: bool(re.search(r'\.print\(\)|🖨', s))),
    ('١١ إكسل/CSV', lambda s: bool(re.search(r'text/csv|\.csv|xlsx|XLSX', s))),
    ('٥ إلغاء بسبب', lambda s: bool(re.search(r'void|voided|إلغاء', s))),
    ('٦ سجلّ/تدقيق', lambda s: bool(re.search(r'gmt_audit|GMTAudit|audit|سجلّ التعديلات', s))),
    ('٧ محاسبة', lambda s: bool(re.search(r'GMTLedger|gmt_expenses|GMTCash', s))),
    ('٢ أرقام فوق', lambda s: bool(re.search(r'font-size:\s*(1[89]|2\d)px|text-(xl|2xl|3xl)', s))),
]
def pages_of(mod):
    out = []
    for f in os.listdir(ROOT):
        if f.endswith('.html'):
            try:
                if mod + '?v=' in open(os.path.join(ROOT, f), encoding='utf-8').read(): out.append(f)
            except Exception: pass
    return out

# ── (SH-D06a · SH-D16a) دستور v2: بنود ١٦–٢١ + «n/a» + مكوّن مشترك يُحسَب ✓ + درجة % لكلّ أداة ──
HAS_TABLE = lambda s: bool(re.search(r'<table|data-gmt-list|<tbody|\.rows\b', s))
IN_MODAL = lambda s: 'data-gmt-modal' in s or 'GMTModal.open(' in s    # (22 ك1) GMTModal بيحطّ data-gmt-modal لحاله ⇒ GMTListTools بيشتغل جوّاه (تأكّدت بالمتصفّح)
NOTOOLS = lambda s: 'data-gmt-notools' in s
def c_search(s):
    if not HAS_TABLE(s): return 'n/a'
    if re.search(r'type="search"|placeholder="[^"]*(بحث|ابحث|🔎)', s): return '✓'
    return '✓' if (IN_MODAL(s) and not NOTOOLS(s) and 'data-gmt-nosearch' not in s) else '✗'    # المكوّن GMTListTools بيضيفه تلقائياً
def c_print(s):
    if not HAS_TABLE(s): return 'n/a'
    if re.search(r'\.print\(\)|🖨', s): return '✓'
    return '✓' if (IN_MODAL(s) and not NOTOOLS(s) and 'data-gmt-noprint' not in s) else '✗'
def c_csv(s):
    if not HAS_TABLE(s): return 'n/a'
    if re.search(r'text/csv|\.csv|xlsx|XLSX', s): return '✓'
    return '✓' if (IN_MODAL(s) and not NOTOOLS(s)) else '✗'
def c_back(s, f=''):
    if IN_MODAL(s): return '✓'
    exempt = _exempt()
    return 'n/a' if f in exempt or not re.search(r'position:\s*fixed|inset:\s*0', s) else '✗'
_EX = None
def _exempt():
    global _EX
    if _EX is None:
        try:
            t = open(os.path.join(ROOT, 'tests/harness/t_tool_charter.js'), encoding='utf-8').read()
            blk = t[t.index('const EXEMPT'):]; blk = blk[:blk.index('};')]
            _EX = set(re.findall(r"'(gmt-[\w.-]+\.js)'\s*:", blk))
        except Exception: _EX = set()
    return _EX
V2 = [
    ('١٦ انتشار', lambda s, f='': '✓' if len(pages_of(f)) > 0 else '✗'),
    ('١٧ مكوّن مشترك', lambda s, f='': '✗' if re.search(r'(^|[^.\w])(confirm|prompt)\(|navigator\.mediaDevices\.getUserMedia', s) else '✓'),
    ('١٩ بلا كلمة سرّ بالأدمن', lambda s, f='': '✗' if re.search(r"prompt\([^)]*(كلمة|سرّ|password)", s) else '✓'),
    ('٢٠ اختبار مضادّ', lambda s, f='': '✓' if any(x.startswith('t_' + re.sub(r'^gmt-|\.js$', '', f).replace('-', '_')) for x in (os.listdir(os.path.join(ROOT, 'tests/harness')) if os.path.isdir(os.path.join(ROOT, 'tests/harness')) else [])) else '✗'),
]
def score(cells):
    ok = sum(1 for c in cells if c == '✓'); bad = sum(1 for c in cells if c == '✗')
    return round(100 * ok / (ok + bad)) if (ok + bad) else 100
def discover():
    out = list(TOOLS)
    try:
        import subprocess
        fs = subprocess.run(['git', '-c', 'core.quotepath=off', 'ls-files', 'gmt-*.js'], cwd=ROOT, capture_output=True, text=True).stdout.split()
        for f in fs:
            if f in out or not os.path.exists(os.path.join(ROOT, f)): continue
            s = open(os.path.join(ROOT, f), encoding='utf-8', errors='ignore').read()
            if IN_MODAL(s) and (HAS_TABLE(s) or 'GMTAudit' in s) and len(pages_of(f)) > 0: out.append(f)
    except Exception: pass
    return out
def main():
    rows, scores = [], {}
    tools = sys.argv[sys.argv.index('--tools') + 1].split(',') if '--tools' in sys.argv else (discover() if '--discover' in sys.argv else list(TOOLS))
    base = [c for c, _ in CHECKS if not c.startswith(('٤', '١١', '١ '))]
    for t in tools:
        p = os.path.join(ROOT, t)
        if not os.path.exists(p): continue
        s = open(p, encoding='utf-8').read()
        cells = {}
        for name, fn in CHECKS:
            if name.startswith('٤'): cells[name] = c_search(s)
            elif name.startswith('١١ طباعة'): cells[name] = c_print(s)
            elif name.startswith('١١ إكسل'): cells[name] = c_csv(s)
            elif name.startswith('١ '): cells[name] = c_back(s, t)
            else: cells[name] = '✓' if fn(s) else '✗'
        for name, fn in V2: cells[name] = fn(s, t)
        sc = score(list(cells.values())); scores[t] = {'score': sc, 'fails': [k for k, v in cells.items() if v == '✗']}
        rows.append([t, str(len(pages_of(t)))] + list(cells.values()) + [str(sc) + '%'])
    hdr = ['الأداة', '٨ صفحات'] + [c for c, _ in CHECKS] + [c for c, _ in V2] + ['الدرجة']
    rows.sort(key=lambda r: -int(r[-1].rstrip('%')))
    md = '| ' + ' | '.join(hdr) + ' |\n|' + '---|' * len(hdr) + '\n' + '\n'.join('| ' + ' | '.join(r) + ' |' for r in rows) + '\n'
    if '--json' in sys.argv:
        jp = sys.argv[sys.argv.index('--json') + 1]
        open(os.path.join(ROOT, jp) if not os.path.isabs(jp) else jp, 'w', encoding='utf-8').write(json.dumps(scores, ensure_ascii=False, indent=1))
    if '--md' in sys.argv:
        out = sys.argv[sys.argv.index('--md') + 1]
        head = open(out, encoding='utf-8').read().split('<!-- AUTO -->')[0] if os.path.exists(out) else ''
        open(out, 'w', encoding='utf-8').write(head + '<!-- AUTO -->\n' + md)
    print(md)
if __name__ == '__main__': main()
