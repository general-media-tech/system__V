#!/usr/bin/env python3
"""(CRIT-F06 · seq 2495) «شو الجديد» كان ١٫٢ م.ب بكلّ صفحة. هلّق: gmt-whatsnew.js = آخر الأيّام بس، والأقدم حرفياً بـgmt-whatsnew-old.js
(بيتحمّل بصفحة شو_الجديد.html ومركز القيادة وعند الحاجة بس). النقاط الحمرا بتعدّ آخر ٧ أيّام ⇒ KEEP لازم ≥ ٨.
  python3 tools/wn_split.py            ← بينقل اللي عمره أكبر من KEEP يوم (آمن: ما بيغيّر ولا حرف بالبنود، وبيتأكّد من العدد)
  python3 tools/wn_split.py --check    ← بيقول كم حجم الملفّ وكم بند لازم ينتقل"""
import re, sys, os, datetime
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); KEEP = 9
A, B = os.path.join(ROOT, 'gmt-whatsnew.js'), os.path.join(ROOT, 'gmt-whatsnew-old.js')
HEAD = '  var NEWS = [\n'; END = '\n  ];\n  VERSION = NEWS.reduce('
OH = "/* gmt-whatsnew-old.js — الأقدم من «شو الجديد» (بينقله tools/wn_split.py من gmt-whatsnew.js حرفياً — ما بينكتب بإيد).\n   بيتحمّل قبل gmt-whatsnew.js بصفحات السجلّ الكامل، أو لحاله عند الحاجة (GMTWhatsNew.loadOld). */\nwindow.GMT_WN_OLD = [\n"
OE = '\n];\nif (window.GMTWhatsNew && GMTWhatsNew.addOld) GMTWhatsNew.addOld(window.GMT_WN_OLD);\n'
count = lambda t: len(re.findall(r'^\s*\{ v: \d+,', t, re.M))


def main():
    s = open(A, encoding='utf-8').read(); i = s.index(HEAD) + len(HEAD); j = s.index(END); body = s[i:j]
    lim = (datetime.datetime.now(datetime.timezone.utc) - datetime.timedelta(days=KEEP)).strftime('%Y-%m-%d')
    cut = None   # أوّل بند قديم، وكلّ اللي بعده قديم (أو بلا تاريخ)
    # حدود البنود: «{ v:» بأوّل السطر، ومعها تعليق «/* دفعة» اللي فوقها
    st = [(m.start(1) if m.group(1) else m.start(2)) for m in re.finditer(r'^(    /\*[^\n]*\*/[ \t]*\n)?([ ]{4}\{ v: \d+,)', body, re.M)]
    for k in range(len(st) - 1, -1, -1):
        ch = body[st[k]:st[k + 1] if k + 1 < len(st) else len(body)]
        d = re.search(r"\bat: '(\d{4}-\d\d-\d\d)", ch)
        if d and d.group(1) >= lim: break
        cut = st[k]
    if cut is None: print('ما في شي لينتقل · %d ك.ب' % (len(s.encode()) // 1024)); return 0
    keep, old = body[:cut].rstrip(), body[cut:].rstrip()
    print('بينتقل %d بند · بيضلّ %d · %d ⇐ %d ك.ب' % (count(old), count(keep), len(s.encode()) // 1024, (len(s.encode()) - len(old.encode())) // 1024))
    if '--check' in sys.argv: return 0
    prev = ''
    if os.path.exists(B): t = open(B, encoding='utf-8').read(); prev = t[t.index('window.GMT_WN_OLD = [\n') + len('window.GMT_WN_OLD = [\n'):t.index(OE)]
    new_old = old + (',\n' + prev if prev.strip() and not old.endswith(',') else ('\n' + prev if prev.strip() else ''))
    assert count(keep) + count(new_old) == count(body) + count(prev), 'العدد ما تطابق — ما انكتب شي'
    open(A, 'w', encoding='utf-8').write(s[:i] + keep.rstrip(',') + s[j:]); open(B, 'w', encoding='utf-8').write(OH + new_old + OE)
    return 0


if __name__ == '__main__': sys.exit(main())
