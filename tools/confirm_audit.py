#!/usr/bin/env python3
"""tools/confirm_audit.py — جرد وتصنيف كلّ استدعاءات GMTAsk.confirm (SH-F08a · قراءة فقط).
  python3 tools/confirm_audit.py [--md docs/تدقيق_التأكيدات.md] [--json]
خطير = (حذف · إلغاء · تصفير · ترحيل · تسوية · مبلغ · دفع · إغلاق · صرف · سحب · مرتجع) · غامض = رسالة متغيّرة · عادي = غير ذلك."""
import os, re, sys, json, subprocess
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DANGER = re.compile(r'حذف|إلغاء|الغاء|تصفير|ترحيل|تسوية|مبلغ|دفع|إغلاق|اغلاق|تقفيل|صرف|سحب|مرتجع|حذّف|امسح|نهائي|لا رجعة')
CALL = re.compile(r'GMTAsk\.confirm\(')

def files():
    out = subprocess.run(['git', '-c', 'core.quotepath=off', 'ls-files'], cwd=ROOT, capture_output=True, text=True).stdout.split('\n')
    return [f for f in out if f.endswith('.html') or (f.startswith('gmt-') and f.endswith('.js'))]

def first_arg(src, i):
    """نصّ أوّل وسيط بعد GMTAsk.confirm( — توازن أقواس بسيط (يفهم ' " `)"""
    depth, j, q = 1, i, None
    while j < len(src) and j < i + 600:
        c = src[j]
        if q:
            if c == '\\': j += 2; continue
            if c == q: q = None
        elif c in '\'"`': q = c
        elif c in '([{': depth += 1
        elif c in ')]}':
            depth -= 1
            if depth == 0: break
        elif c == ',' and depth == 1: break
        j += 1
    return src[i:j].strip()

def main():
    rows = []
    for f in files():
        try: src = open(os.path.join(ROOT, f), encoding='utf-8', errors='ignore').read()
        except Exception: continue
        for m in CALL.finditer(src):
            arg = first_arg(src, m.end())
            line = src.count('\n', 0, m.start()) + 1
            lit = re.match(r'^([\'"`])(.*)\1$', arg, re.S)
            dyn = (not lit) or ('${' in arg) or ("' +" in arg) or ('+ \'' in arg)
            text = re.sub(r'\s+', ' ', (lit.group(2) if lit else arg))[:120]
            kind = 'خطير' if DANGER.search(text) else ('غامض' if dyn else 'عادي')
            rows.append({'file': f, 'line': line, 'kind': kind, 'text': text})
    cnt = {k: sum(1 for r in rows if r['kind'] == k) for k in ('خطير', 'عادي', 'غامض')}
    tfy = [r for r in rows if re.search(r'اكتب[^.]{0,40}للتأكيد', r['text'])]
    rep = {'total': len(rows), **cnt, 'type_to_confirm': len(tfy)}
    if '--json' in sys.argv:
        print(json.dumps({'summary': rep, 'rows': rows}, ensure_ascii=False)); return
    L = ['# تدقيق تأكيدات GMTAsk.confirm — مولَّد بـ`tools/confirm_audit.py` (قراءة فقط · SH-F08a)', '',
         '> المجموع **%d** · خطير **%d** · عادي **%d** · غامض **%d** · «اكتب…للتأكيد» **%d**' % (rep['total'], cnt['خطير'], cnt['عادي'], cnt['غامض'], len(tfy)), '',
         '| الملفّ | السطر | النوع | الرسالة |', '|---|---|---|---|']
    for r in sorted(rows, key=lambda r: (r['file'], r['line'])):
        L.append('| %s | %d | %s | %s |' % (r['file'], r['line'], r['kind'], r['text'].replace('|', '¦')))
    out = '\n'.join(L) + '\n'
    if '--md' in sys.argv:
        open(os.path.join(ROOT, sys.argv[sys.argv.index('--md') + 1]), 'w', encoding='utf-8').write(out)
    print(json.dumps(rep, ensure_ascii=False))

if __name__ == '__main__':
    main()
