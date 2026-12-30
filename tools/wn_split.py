#!/usr/bin/env python3
"""(CRIT-F06 · seq 2495 ⇐ SH-Y11) gmt-whatsnew.js بينزل من جديد مع كلّ نشرة عند كلّ جهاز ⇒ لازم يضلّ خفيف:
  · آخر KEEP بطاقة كاملة هون · باقي آخر DAYS يوم «عناوين» بـSLIM (عدّ · نقاط حمرا · جرّبها) · الشرح الكامل والأقدم حرفياً بـgmt-whatsnew-old.js
    (بيتحمّل لمّا تنفتح النافذة، وبصفحة شو_الجديد.html ومركز القيادة). النقاط الحمرا بتعدّ آخر ٧ أيّام ⇒ DAYS لازم ≥ ٨.
  python3 tools/wn_split.py            ← بينقل الزايد (ما بيغيّر ولا حرف بالبنود، وبيتأكّد من العدد)
  python3 tools/wn_split.py --check    ← بيقول كم بند لازم ينتقل بس"""
import re, sys, os, datetime, json, subprocess, hashlib
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); KEEP, DAYS = 40, 9
A, B = os.path.join(ROOT, 'gmt-whatsnew.js'), os.path.join(ROOT, 'gmt-whatsnew-old.js')
HEAD = '  var NEWS = [\n'; END = '\n  ];\n  VERSION = NEWS.reduce('
OH = "/* gmt-whatsnew-old.js — الأقدم من «شو الجديد» (بينقله tools/wn_split.py من gmt-whatsnew.js حرفياً — ما بينكتب بإيد).\n   بيتحمّل قبل gmt-whatsnew.js بصفحات السجلّ الكامل، أو لحاله عند الحاجة (GMTWhatsNew.loadOld). */\nwindow.GMT_WN_OLD = [\n"
OE = '\n];\nif (window.GMTWhatsNew && GMTWhatsNew.addOld) GMTWhatsNew.addOld(window.GMT_WN_OLD);\n'
count = lambda t: len(re.findall(r'^\s*\{ v: \d+,', t, re.M))


def rows(chunk):
    """البنود (JS) ⇐ عناوين: [v, tag, at, t, pages, go]"""
    js = "const N=eval('['+require('fs').readFileSync(0,'utf8')+']');console.log(JSON.stringify(N.map(n=>[n.v,n.tag,n.at||'',n.t,n.pages||[]].concat(n.go?[n.go]:[]))))"
    return json.loads(subprocess.run(['node', '-e', js], input=chunk, capture_output=True, text=True, check=True).stdout)


def main():
    s = open(A, encoding='utf-8').read(); i = s.index(HEAD) + len(HEAD); j = s.index(END); body = s[i:j]
    # حدود البنود: «{ v:» بأوّل السطر، ومعها تعليق «/* دفعة» اللي فوقها
    st = [(m.start(1) if m.group(1) else m.start(2)) for m in re.finditer(r'^(    /\*[^\n]*\*/[ \t]*\n)?([ ]{4}\{ v: \d+,)', body, re.M)]
    if len(st) <= KEEP: print('ما في شي لينتقل · %d ك.ب' % (len(s.encode()) // 1024)); return 0
    cut = st[KEEP]; keep, old = body[:cut].rstrip(), body[cut:].rstrip()
    print('بينتقل %d بند · بيضلّ %d' % (count(old), count(keep)))
    if '--check' in sys.argv: return 0
    prev = ''
    if os.path.exists(B): t = open(B, encoding='utf-8').read(); prev = t[t.index('window.GMT_WN_OLD = [\n') + len('window.GMT_WN_OLD = [\n'):t.index(OE)]
    new_old = old + (',\n' + prev if prev.strip() and not old.endswith(',') else ('\n' + prev if prev.strip() else ''))
    assert count(keep) + count(new_old) == count(body) + count(prev), 'العدد ما تطابق — ما انكتب شي'
    lim = (datetime.datetime.now(datetime.timezone.utc) - datetime.timedelta(days=DAYS)).strftime('%Y-%m-%d')
    m = re.search(r'^  var SLIM = (\[.*\]);$', s, re.M); have = json.loads(m.group(1)); ids = {r[0] for r in have}
    slim = [r for r in [x for x in rows(old) if x[0] not in ids] + have if str(r[2])[:10] >= lim]
    out = s[:i] + keep.rstrip(',') + s[j:]; new_b = OH + new_old + OE
    out = out.replace(m.group(0), '  var SLIM = ' + json.dumps(slim, ensure_ascii=False, separators=(',', ':')).replace('\u2028', '\\u2028').replace('\u2029', '\\u2029') + ';')
    # رقم الملفّ القديم من محتواه ⇒ الأجهزة اللي عندها نسخة سابقة بتاخد الجديدة
    tok = lambda x: re.sub(r'gmt-whatsnew-old\.js\?v=[0-9a-z]+', 'gmt-whatsnew-old.js?v=' + hashlib.sha256(new_b.encode()).hexdigest()[:10], x)
    open(B, 'w', encoding='utf-8').write(new_b); open(A, 'w', encoding='utf-8').write(tok(out))
    for h in ('center.html', 'شو_الجديد.html'):
        p = os.path.join(ROOT, h); x = open(p, encoding='utf-8', newline='').read(); open(p, 'w', encoding='utf-8', newline='').write(tok(x))
    print('%d ⇐ %d ك.ب · عناوين %d' % (len(s.encode()) // 1024, len(out.encode()) // 1024, len(slim)))
    return 0


if __name__ == '__main__': sys.exit(main())
