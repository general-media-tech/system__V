#!/usr/bin/env python3
"""tools/brain_review.py — مراجعة سجلّ أسئلة العقل (طلب المالك seq 1976: «كلّ يوم/أسبوع بتراجعها وبتدرّبه»).
الاستعمال: مصدر الصفوف = جدول gmt_brain_log (بأداة Supabase بالجلسة: select * from gmt_brain_log where created_at > now() - interval '7 days' order by id)
احفظ الناتج JSON بملفّ ثمّ:  python3 tools/brain_review.py rows.json   ⇒ يطبع الأسئلة المشبوهة مصنّفة:
  nf     = الذكاء قال «ما لقيت»          ⇒ لازم ينتقل لردّ تلقائي أو يتعلّم
  scope  = «خارج نطاقي» على سؤال بالنطاق ⇒ تعديل SYSTEM_PROMPT/FAQ
  ph     = زرّ بجملة نموذجية ما انعبّت  ⇒ (لازم يعبّي الخانة)
  llm    = سؤال راح للذكاء (رصيد)        ⇒ مرشّح لردّ تلقائي
  bare   = كلمة/اسم منتج لحاله           ⇒ مخزونه
بعد التصنيف: كلّ بند ⇐ إصلاح بـgmt-brain.js (أو FAQ) + ≥١٠ أسئلة بالنمط بـgmt-brainbank.js + اختبار. ما فيها بيانات شخصية (الأسماء/الأرقام ما بتنطبع)."""
import json, re, sys

def classify(r):
    q = (r.get('q') or '').strip(); a = r.get('answer') or ''; src = r.get('src') or ''
    tags = []
    if src == 'nf' or 'ما لقيت هالمعلومة' in a: tags.append('nf')
    if 'خارج نطاقي' in a: tags.append('scope')
    if 'بدل هالجملة' in q: tags.append('ph')
    if src == 'llm': tags.append('llm')
    if len(q.split()) <= 3 and not re.search(r'[؟?]', q) and src in ('llm', 'nf'): tags.append('bare')
    return tags

def main():
    rows = json.load(open(sys.argv[1], encoding='utf-8'))
    if isinstance(rows, dict): rows = rows.get('rows') or rows.get('result') or []
    out = {}
    for r in rows:
        for t in classify(r):
            out.setdefault(t, []).append(r)
    for t in ('nf', 'scope', 'ph', 'bare', 'llm'):
        L = out.get(t, [])
        print('## %s — %d' % (t, len(L)))
        for r in L[:30]:
            print('  #%s · %s · «%s»' % (r.get('id'), r.get('src'), re.sub(r'\s+', ' ', (r.get('q') or ''))[:90]))
    print('المجموع %d سؤال · مشبوه %d' % (len(rows), len({r.get('id') for L in out.values() for r in L})))

if __name__ == '__main__':
    main()
