#!/usr/bin/env python3
"""tools/audit_coverage.py — جرد مواضع GMTAudit.log بلا oldValue/newValue (SH-F10a · قراءة فقط).
  python3 tools/audit_coverage.py [--md docs/تدقيق_السجلّ.md] [--json]"""
import os, re, sys, json, subprocess
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

def files():
    out = subprocess.run(['git', '-c', 'core.quotepath=off', 'ls-files'], cwd=ROOT, capture_output=True, text=True).stdout.split('\n')
    return [f for f in out if f.endswith('.html') or (f.startswith('gmt-') and f.endswith('.js'))]

def body_of(src, i):
    """محتوى الكائن بعد GMTAudit.log( بتوازن أقواس {} مع احترام النصوص"""
    j = src.find('{', i)
    if j < 0 or j - i > 8: return None
    depth, q, k = 0, None, j
    while k < len(src) and k < j + 3000:
        c = src[k]
        if q:
            if c == '\\': k += 2; continue
            if c == q: q = None
        elif c in '\'"`': q = c
        elif c == '{': depth += 1
        elif c == '}':
            depth -= 1
            if depth == 0: return src[j:k + 1]
        k += 1
    return None

def main():
    rows = []
    for f in files():
        try: src = open(os.path.join(ROOT, f), encoding='utf-8', errors='ignore').read()
        except Exception: continue
        for m in re.finditer(r'GMTAudit\.log\(', src):
            b = body_of(src, m.end())
            line = src.count('\n', 0, m.start()) + 1
            if b is None:
                rows.append({'file': f, 'line': line, 'action': '?', 'entity': '?', 'old': False, 'new': False, 'vague': True}); continue
            act = (re.search(r"action\s*:\s*['\"]([^'\"]+)", b) or [None, '?'])[1]
            ent = (re.search(r"entity\s*:\s*['\"]([^'\"]+)", b) or [None, '?'])[1]
            rows.append({'file': f, 'line': line, 'action': act, 'entity': ent, 'old': 'oldValue' in b, 'new': 'newValue' in b, 'vague': False})
    miss = [r for r in rows if not (r['old'] and r['new'])]
    rep = {'total': len(rows), 'missing_before_after': len(miss), 'coverage_pct': round(100 * (len(rows) - len(miss)) / max(1, len(rows)), 1)}
    if '--json' in sys.argv:
        print(json.dumps({'summary': rep, 'rows': rows}, ensure_ascii=False)); return
    L = ['# تدقيق تغطية «قبل/بعد» بـGMTAudit.log — مولَّد بـ`tools/audit_coverage.py` (قراءة فقط · SH-F10a)', '',
         '> المجموع **%d** · بلا قبل/بعد **%d** · التغطية **%s٪**' % (rep['total'], rep['missing_before_after'], rep['coverage_pct']), '',
         '| الملفّ | السطر | الحدث | الكيان | قبل | بعد |', '|---|---|---|---|---|---|']
    for r in sorted(miss, key=lambda r: (r['file'], r['line'])):
        L.append('| %s | %d | %s | %s | %s | %s |' % (r['file'], r['line'], r['action'], r['entity'], '✓' if r['old'] else '✗', '✓' if r['new'] else '✗'))
    if '--md' in sys.argv:
        open(os.path.join(ROOT, sys.argv[sys.argv.index('--md') + 1]), 'w', encoding='utf-8').write('\n'.join(L) + '\n')
    print(json.dumps(rep, ensure_ascii=False))

if __name__ == '__main__':
    main()
