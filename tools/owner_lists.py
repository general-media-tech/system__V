#!/usr/bin/env python3
"""(seq 3148) سجلّين المالك: ① اللي بدّه قراره (❓) ② اللي بدّه إيده (🖐️).
المصدر الوحيد: آخر خانة بـdocs/الخطط/خطط_2027.md — ما في سجلّ تاني بينكتب باليد.
  python3 tools/owner_lists.py            بيطبع السجلّين وبيكتب docs/سجلّات_المالك.md
  python3 tools/owner_lists.py قرارات     الأوّل بس · python3 tools/owner_lists.py إيدك  التاني بس
"""
import os, re, sys
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
SEC = [('POS', 'نقطة البيع'), ('INV', 'المخزون والجرد'), ('PUR', 'المشتريات والشحن'), ('ORD', 'الأوردرات'), ('ACC', 'المحاسبة'), ('BAL', 'التسويات'), ('CAT', 'المنتجات'),
       ('STO', 'المتجر'), ('WEB', 'الموقع'), ('PRT', 'الطباعة'), ('LNS', 'الكاميرا والقارئ'), ('NOTIF', 'الإشعارات والتلغرام'), ('ADMIN', 'شاشة الأدمن'), ('HOME', 'الرئيسية'),
       ('CEN', 'النقاط والموظّفين'), ('WAR', 'الصيانة والكفالة'), ('LEG', 'العقود'), ('BRAIN', 'العقل'), ('SH', 'التطبيق والمشترك'), ('CRIT', 'الأمان والنسخ والاستضافة')]
def rows():
    ask, hand = {}, {}
    for l in open(os.path.join(R, 'docs/الخطط/خطط_2027.md'), encoding='utf-8'):
        c = [x.strip() for x in re.split(r'(?<!\\)\|', l.strip().strip('|'))]
        if len(c) < 7 or not re.match(r'^[A-Z]{2,6}-[A-Z]\d+', c[0]): continue
        st, txt = c[-1], re.sub(r'\[([^\]]+)\]\([^)]+\)', r'\1', c[1]).replace('**', '').replace('`', '')
        d = ask if '❓' in st else hand if '🖐' in st or 'الضايل عليك' in txt else None
        if d is None or st.startswith('✅') or 'ضمن سؤال' in txt: continue
        d.setdefault(c[0].split('-')[0], []).append((c[0], txt if len(txt) < 330 else txt[:330] + '…'))
    return ask, hand
def show(t, d):
    out, n, seen = ['## ' + t + ' — %d' % sum(map(len, d.values()))], 0, [k for k, _ in SEC]
    for k, name in SEC + [(k, k) for k in d if k not in seen]:
        if k not in d: continue
        out.append('\n**%s**' % name)
        for i, x in d[k]: n += 1; out.append('%d. %s `%s`' % (n, x, i))
    return '\n'.join(out) + '\n'
if __name__ == '__main__':
    a, h = rows(); A, H = show('① بدّها قرارك', a), show('② بدّها إيدك (إنت بتعملها)', h)
    w = sys.argv[1] if len(sys.argv) > 1 else ''
    open(os.path.join(R, 'docs/سجلّات_المالك.md'), 'w', encoding='utf-8').write(
        '# سجلّات المالك\n> بتتولّد من `docs/الخطط/خطط_2027.md` بـ`python3 tools/owner_lists.py` — ما بتتعدّل باليد: لمّا يجاوب أو يخلّص، غيّر حالة البند بالخطّة.\n\n' + A + '\n' + H)
    print(H if w.startswith('إيد') else A if w.startswith('قرار') else A + '\n' + H)
