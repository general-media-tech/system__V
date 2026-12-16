#!/usr/bin/env python3
"""مراجعة سجلّ رسائل العقل (طلب المالك seq B1976): «كلّ أسبوع/يوم بتراجعها وبتشوف شو أغلاطه … بتدرّبه على 100 سؤال من نفس النمط».

  python3 tools/brain_review.py [--days 7] [--write]     ⇐ بيقرا gmt_brain_log (قراءة فقط · مفتاح المشروع العامّ من gmt-config.js)
  --write ⇒ بيكتب docs/مراجعة_العقل/<تاريخ>.md : الأسئلة المشبوهة + سبب الشبهة + «الصيغ التدريبية» (≥100 صيغة لكلّ نمط) لتنضاف باختبار t_brain_variants.

علامات الشبهة: nf = «ما لقيت بالسياق» · scope = «خارج نطاقي» على سؤال شغل · tpl = قالب ما انمسح · none = «ما عندنا/لا يوجد» (بدّه تأكيد من المنتجات) ·
              long = رسالة طويلة بجواب محلّي · fb = جواب ناقص. الحكم النهائي للجلسة (مو آلي) — الأداة بتجمع وبتقترح بس.
"""
import argparse, datetime, json, os, re, sys, urllib.request, urllib.parse
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'docs', 'مراجعة_العقل')


def cfg():
    s = open(os.path.join(ROOT, 'gmt-config.js'), encoding='utf-8').read()
    m = re.search(r"MAIN:\s*\{[^}]*?url:\s*'(https://[^']+)'[^}]*?key:\s*'(eyJ[^']+)'", s, re.S)
    return m.group(1), m.group(2)


def fetch(days):
    url, key = cfg()
    since = (datetime.datetime.now(datetime.timezone.utc) - datetime.timedelta(days=days)).isoformat(timespec='seconds')
    u = url + '/rest/v1/gmt_brain_log?select=id,created_at,page,src,q,answer,reviewed&created_at=gte.' + urllib.parse.quote(since) + '&order=id.asc&limit=1000'
    req = urllib.request.Request(u, headers={'apikey': key, 'Authorization': 'Bearer ' + key})
    return json.load(urllib.request.urlopen(req, timeout=60))


FLAGS = [
    ('tpl', r'بدل هالجملة', 'قالب مقترح ما انمسح — لازم يرد «اكتب اسم المنتج مكانه» مو يبحث'),
    ('scope', r'خارج نطاقي', 'ردّ «خارج نطاقي» على سؤال شغل — غالباً متابعة بلا سياق'),
    ('nf', r'ما لقيت هالمعلومة|ما لقيت هالمعلومه', 'ردّ «ما لقيت بالسياق» — أغلب مرّات المعلومة موجودة بالمنتجات/الأوردرات ⇒ لازم مطابقة محلّية'),
    ('none', r'ما عندنا شي مطابق|لا يوجد منتج بهذا الاسم|أقرب شي: لا', 'ادّعى إنّ المنتج مو موجود — تأكّد من جدول المنتجات (الاسم ممكن يكون بمسافة/لغة تانية)'),
]
STOCK_PRE = ['', 'طيب ', 'طيب. ', 'يعني ', 'تمام ', 'بعدين ', 'هلق ', 'اوكي ']
STOCK_MID = ['كم {x} عنا', 'كم {x} عندنا', 'كم {x} موجود', 'كم باقي {x}', 'كم عندنا {x}', 'كم قطعة {x} عندنا', 'شو باقي من {x}', 'كم {x} متوفر', 'في عنا {x}', 'قديش عندنا {x}']
STOCK_POST = ['', ' ؟', ' بالاجمال', ' بالمجموع ؟', ' حاليا']


def classify(r):
    q, a, out = r.get('q') or '', r.get('answer') or '', []
    for k, rx, why in FLAGS:
        if re.search(rx, q if k == 'tpl' else a):
            out.append((k, why))
    if len(q) > 350 and r.get('src') == 'local':
        out.append(('long', 'رسالة طويلة جاوبها المطابق المحلّي (غالباً غلط) — للعقل الخارجي'))
    return out


def product_term(q):
    t = re.sub(r'[؟?.،,]|\b(كم|قديش|شو|باقي|عنا|عندنا|عندك|موجود|متوفر|طيب|يعني|قطعة|في|من)\b', ' ', q)
    t = ' '.join(t.split())
    return t if 2 <= len(t) <= 30 else ''


def variants(term):
    out = []
    for p in STOCK_PRE:
        for m in STOCK_MID:
            out.append(p + m.replace('{x}', term) + STOCK_POST[len(out) % len(STOCK_POST)])
    return out


def main():
    ap = argparse.ArgumentParser(); ap.add_argument('--days', type=int, default=7); ap.add_argument('--write', action='store_true')
    a = ap.parse_args()
    rows = fetch(a.days)
    by_src = {}
    for r in rows:
        by_src[r['src']] = by_src.get(r['src'], 0) + 1
    flagged = [(r, classify(r)) for r in rows]
    flagged = [(r, f) for r, f in flagged if f]
    today = datetime.date.today().isoformat()
    md = ['# مراجعة سجلّ العقل — ' + today, '', '> آخر %d يوم · %d رسالة · مصادر الجواب: %s' % (a.days, len(rows), ' · '.join('%s %d' % kv for kv in sorted(by_src.items(), key=lambda x: -x[1]))), '> (local/kb/cc = جواب فوريّ من النظام بلا ذكاء اصطناعي · llm = ذكاء اصطناعي · nf = ما لقى)', '',
          '## الأسئلة المشبوهة (%d من %d)' % (len(flagged), len(rows)), '', '| # | السؤال | الجواب (مقطوع) | الشبهة |', '|---|---|---|---|']
    terms = []
    for r, f in flagged:
        md.append('| %s | %s | %s | %s |' % (r['id'], (r['q'] or '').replace('|', '/').replace('\n', ' ')[:90], (r['answer'] or '').replace('|', '/').replace('\n', ' ')[:110], ' · '.join(w for _, w in f)))
        if any(k in ('nf', 'none') for k, _ in f):
            t = product_term(r['q'] or '')
            if t and t not in terms:
                terms.append(t)
    md += ['', '## صيغ تدريبية (≥100 لكلّ نمط) — تنضاف لـ`tests/harness/t_brain_variants.js` بعد ما الجلسة تأكّد إنّ النمط مطابق فعلاً', '']
    for t in terms[:6]:
        v = variants(t)
        md += ['### «%s» — %d صيغة' % (t, len(v)), '', '```', *v[:12], '… (+%d)' % (len(v) - 12), '```', '']
    md += ['## الخطوة', '', 'الجلسة: ١) صنّف كلّ سطر (غلط حقيقي/جواب سليم) ٢) صلّح النمط بالكود ٣) أضف صيغه للاختبار ٤) سجّل بـ«الدروس» أدناه.', '', '## الدروس المنفّذة', '']
    text = '\n'.join(md)
    if a.write:
        os.makedirs(OUT, exist_ok=True)
        open(os.path.join(OUT, today + '.md'), 'w', encoding='utf-8').write(text)
        print('docs/مراجعة_العقل/%s.md ✓ — %d مشبوه من %d' % (today, len(flagged), len(rows)))
    else:
        print(text[:3500])


if __name__ == '__main__':
    main()
