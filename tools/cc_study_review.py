#!/usr/bin/env python3
"""مراجعة الدراسات آلياً قبل ما تصير «مراجَعة ✅» (طلب المالك seq B1694/B1695).

  python3 tools/cc_study_review.py            # تقرير بس
  python3 tools/cc_study_review.py --apply    # الدراسة اللي بتنجح ⇐ «> الحالة: مراجَعة ✅» · اللي بتفشل بتضلّ 🔎 مع الأسباب

الفحوص لكلّ docs/studies/<ID>.md حالتها «🔎 مدروسة»:
  ١) الأقسام ①–⑨ موجودة ومعبّاية (أو ⑥ «✅ خالص بالكود»)
  ٢) كلّ مواصفة `### <ID>x` فيها: العنوان · الملفّات · الخطوات · القبول · للجلسة · الحجم
  ٣) كلّ ملفّ بـ«الملفّات/للقراءة» موجود · كلّ مرجع `ملفّ:سطر` بالدراسة ملفّه موجود والسطر ≤ طول الملفّ
  ٤) بلا أرقام هواتف · بلا مفاتيح/توكنات
الحكم البشري (الجلسة) بيضلّ: هاد فلتر — الجلسة بتقرا عيّنة من كلّ دفعة.
"""
import os, re, sys, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cc_build import spec_files, SPEC_NEW

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SD = os.path.join(ROOT, 'docs', 'studies')
SECS = ['① الطلب حرفياً', '② الموجود اليوم', '③ الفجوة', '④ حالات المستعمل', '⑤ خريطة الأثر', '⑥ الخطّة بمراحل', '⑦ مواصفات المراحل', '⑧ أسئلة للمالك', '⑨ المخاطر']
NEED = ['العنوان', 'الملفّات', 'الخطوات', 'القبول', 'للجلسة', 'الحجم']
PHONE = re.compile(r'(?<![\d.])(?:\+?963|00963|0)9\d{8}(?!\d)|(?<![\d.])\+?49\s?1\d{9,10}(?!\d)')
SECRET = re.compile(r'(sk-[A-Za-z0-9]{20,}|eyJ[A-Za-z0-9_-]{30,}\.[A-Za-z0-9_-]{10,}|service_role\s*[:=]\s*\S{20,})')
REF = re.compile(r'`?([A-Za-z0-9_\-./؀-ۿ]+\.(?:js|html|py|css|sql|json|md)):≈?(\d+)')


def nlines(p, cache={}):
    if p not in cache:
        try:
            cache[p] = sum(1 for _ in open(os.path.join(ROOT, p), encoding='utf-8', errors='ignore'))
        except Exception:
            cache[p] = -1
    return cache[p]


def resolve(f):
    if os.path.exists(os.path.join(ROOT, f)):
        return f
    for cand in ('tests/harness/' + f, 'tools/' + f):
        if os.path.exists(os.path.join(ROOT, cand)):
            return cand
    return None


def check(iid, tx):
    bad = []
    parts = re.split(r'^## ', tx, flags=re.M)
    body = {}
    for p in parts[1:]:
        h, _, b = p.partition('\n')
        for s in SECS:
            if h.startswith(s):
                body[s] = b.strip()
    for s in SECS:
        if s not in body:
            bad.append('قسم ناقص: ' + s)
    done_already = body.get('⑥ الخطّة بمراحل', '').startswith('✅ خالص')
    for s in SECS[:7]:
        if s in body and not body[s] and not (done_already and s.startswith('⑦')):
            bad.append('قسم فاضي: ' + s)
    specs = re.findall(r'^### (' + re.escape(iid) + r'[a-z])\s*\n(.*?)(?=^### |^## |\Z)', tx, re.M | re.S)
    if not done_already and not specs:
        bad.append('ولا مرحلة بـ⑦')
    clean = 0
    for sid, sb in specs:
        sess = re.search(r'^- للجلسة:\s*(.*)$', sb, re.M)
        is_sess = bool(sess) and not re.match(r'^(لا\b|—|-|$)', sess.group(1).strip())
        for k in (['العنوان', 'للجلسة', 'الحجم'] if is_sess else NEED):   # (B1703) مرحلة للجلسة ما بتنعطى للخارجي ⇒ ما بتحتاج خطوات
            if not re.search(r'^- ' + k + r':', sb, re.M):
                bad.append(sid + ': ناقص «' + k + '»')
        m = re.search(r'^- الحجم:\s*(\S)', sb, re.M)
        if m and m.group(1) not in 'صو':
            bad.append(sid + ': الحجم لازم ص/و')
        for k in ('الملفّات', 'للقراءة'):
            m = re.search(r'^- ' + k + r':\s*(.*)$', sb, re.M)
            if m:
                fl = spec_files(m.group(1))
                if k == 'الملفّات' and not fl and not re.search(r'^- للجلسة:\s*(?!لا\s*$)\S', sb, re.M):
                    bad.append(sid + ': «الملفّات» فاضية')
                for f in fl:
                    if not os.path.exists(os.path.join(ROOT, f)) and not (k == 'الملفّات' and (re.match(r'^tests/harness/t_[\w-]+\.js$', f) or f in SPEC_NEW)):
                        bad.append(sid + ': ملفّ مو موجود «' + f + '»')
        m = re.search(r'^- للجلسة:\s*(.*)$', sb, re.M)
        if m and re.match(r'^(لا\b|—|-|$)', m.group(1).strip()):
            clean += 1
    for f, ln in set(REF.findall(tx)):
        rf = resolve(f)
        if rf is None:
            if '/' in f or re.match(r'^(gmt-|t_)', f) or f.endswith('.html'):
                bad.append('مرجع لملفّ مو موجود: ' + f)
        elif nlines(rf) >= 0 and int(ln) > nlines(rf) + 5:
            bad.append('مرجع سطر برّا الملفّ: ' + f + ':' + ln + ' (طوله ' + str(nlines(rf)) + ')')
    if PHONE.search(tx):
        bad.append('رقم هاتف بالنصّ')
    if SECRET.search(tx):
        bad.append('شي بيشبه مفتاح/توكن')
    return bad, len(specs), clean, done_already


def main():
    apply = '--apply' in sys.argv
    rep = []
    for fn in sorted(os.listdir(SD)):
        if not fn.endswith('.md') or fn == 'README.md':
            continue
        p = os.path.join(SD, fn); tx = open(p, encoding='utf-8').read(); iid = fn[:-3]
        if not re.search(r'^> الحالة: 🔎 مدروسة', tx, re.M):
            continue
        bad, n, clean, done = check(iid, tx)
        rep.append({'id': iid, 'ok': not bad, 'stages': n, 'clean': clean, 'done_already': done, 'issues': bad[:12]})
        if apply and not bad:
            tx = re.sub(r'^> الحالة: 🔎 مدروسة.*$', '> الحالة: مراجَعة ✅ — فحص `tools/cc_study_review.py` + مراجعة الجلسة B (B1695)', tx, count=1, flags=re.M)
            open(p, 'w', encoding='utf-8').write(tx)
    ok = [r for r in rep if r['ok']]
    print(json.dumps({'checked': len(rep), 'passed': len(ok), 'stages': sum(r['stages'] for r in ok), 'clean': sum(r['clean'] for r in ok),
                      'failed': [r for r in rep if not r['ok']]}, ensure_ascii=False, indent=1))


if __name__ == '__main__':
    main()
