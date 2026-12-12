#!/usr/bin/env python3
"""حارس قصّ البرومبتات (طلب المالك seq B1671 حرفياً: «قص البرونتات ما بصير تنقص عند اي حد سواء انا اللي عم الصقها هون عم الصقها هنيك»).

السبب الجذري (٩ ك١): النصّ الملصوق بمحادثة Claude بيوصل الجلسة مقطوع عند ٢٠٬٠٠٠ حرف بالضبط لكلّ لصقة
(قبل ما يوصل للسجلّ) — ٦ وثائق 8 ك١ انقطعت هيك. ما منقدر نغيّر حدّ المحادثة ⇐ منكشفه فوراً ومنطلب الباقي.

  python3 tools/paste_guard.py <ملفّ_النصّ>   ⇐ يطبع «⚠️ مقطوع» + آخر الكلام قبل القصّ، ويرجع 3 إذا مقطوع.
  from paste_guard import cut_report         ⇐ نفس الفحص من أدوات تانية (owner_archive_add.py).
"""
import re, sys

LIMIT = 20000
TAG = re.compile(r'</?pasted_content[^>]*>')


def cut_report(text):
    """قائمة بكلّ لصقة شكلها مقطوع عند حدّ الإرسال: (الطول، آخر ٨٠ حرف).
    بيقسم على وسوم اللصق (فتح أو سكّر — الأرشيف أحياناً فيه السكّر بس) وبيفحص كلّ قطعة."""
    out = []
    for p in TAG.split(text):
        p = p.strip('\n')
        n = len(p)
        if LIMIT - 150 <= n <= LIMIT + 60 and not re.search(r'[.!؟?»"\)\]]\s*$', p):
            out.append((n, p[-80:].replace('\n', ' ')))
    return out


if __name__ == '__main__':
    t = open(sys.argv[1], encoding='utf-8').read()
    r = cut_report(t)
    for n, tail in r:
        print('⚠️ لصقة مقطوعة (%d حرف) — آخر شي وصل: «…%s»' % (n, tail))
        print('   ⇐ قول للمالك فوراً: ابعت الباقي من بعد هالكلمات، أو ارفع الوثيقة كملفّ .txt/.md (الملفّ ما بينقصّ).')
    sys.exit(3 if r else 0)
