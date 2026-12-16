#!/usr/bin/env python3
"""tools/plan_details.py — REQ-F02 (A1180): كلّ بند بالخطّة يحمل «نصّ المالك الحرفي + خطّة تنفيذ تفصيلية».
يقرأ docs/الخطط/حسب_الأداة.md ويولّد كتلة «🔎 <ID> — تفصيل» للبنود اللي ما عندها، من:
  • نصّ المالك الحرفي: من docs/أرشيف_المالك (حسب seq المذكور بعمود المصدر) — مقصوص ~٤٠٠ حرف مع الإشارة للملفّ
  • الخطّة: من نصّ البند نفسه + الملفّات (`…`) + المضادّ (t_*)
لا يمسّ كتل موجودة. تشغيل: python3 tools/plan_details.py [--dry]  ·  --check: يطبع العدد الناقص فقط (exit 1 إن وُجد ناقص)."""
import re, sys, json, os, glob

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
PLAN = os.path.join(ROOT, 'docs/الخطط/حسب_الأداة.md')
ARCH = os.path.join(ROOT, 'docs/أرشيف_المالك')
MSGS = os.path.join(ROOT, 'data/command_center_messages.json')
QUOTE_MAX = 420


def load_texts():
    """seq -> (نصّ، ملفّ، معرّف)"""
    try:
        msgs = json.load(open(MSGS, encoding='utf-8'))['messages']
    except Exception:
        return {}
    by_file = {}
    out = {}
    for m in msgs:
        if not m.get('seq'):
            continue
        by_file.setdefault(m['file'], []).append(m)
    for f, ms in by_file.items():
        p = os.path.join(ROOT, f)
        if not os.path.exists(p):
            continue
        txt = open(p, encoding='utf-8').read()
        for m in ms:
            key = '### ' + m['id']
            i = txt.find(key)
            if i < 0:
                continue
            j = txt.find('\n### ', i + 5)
            sec = txt[i:j if j > 0 else len(txt)]
            fm = re.search(r'~~~~[a-z]*\n(.*?)\n~~~~', sec, re.S)
            body = [fm.group(1)] if fm else []
            t = re.sub(r'\s+', ' ', ' '.join(body).replace('>', ' ')).strip()
            if t and m['seq'] not in out:
                out[m['seq']] = (t, os.path.basename(f), m['id'])
    return out


def seqs_of(src):
    s = set()
    for m in re.finditer(r'(?:[A-C]|س|seq\s*)(\d{3,4})', src):
        s.add(m.group(1))
    return sorted(s, key=int)


def build_block(rid, cols, texts):
    item, src = cols[1], cols[2]
    lines = ['##### 🔎 `%s` — تفصيل' % rid]
    found = 0
    for sq in seqs_of(src)[:2]:
        if sq in texts:
            t, f, mid = texts[sq]
            q = t if len(t) <= QUOTE_MAX else t[:QUOTE_MAX].rsplit(' ', 1)[0] + ' …'
            lines.append('> 📜 **نصّ المالك الحرفي (س%s · %s):** «%s»' % (sq, mid, q))
            found += 1
    if not found:
        lines.append('> 📜 **المصدر:** %s — النصّ الحرفي بالأرشيف (`docs/أرشيف_المالك`) بالـseq المذكور؛ ما انربط تلقائياً' % (src.strip() or '—'))
    plan = re.sub(r'\s+', ' ', item).strip()
    if len(plan) > 900:
        plan = plan[:900].rsplit(' ', 1)[0] + ' …'
    lines.append('> 🛠️ **الخطّة/الوصف:** ' + plan)
    files = sorted(set(re.findall(r'`([^`\s]+\.(?:html|js|py|sql|md|json|ts|css))[^`]*`', cols[1])))[:8]
    tests = sorted(set(re.findall(r'`?(t_[a-z0-9_]+)`?', ' '.join(cols[1:]))))[:6]
    lines.append('> - ملفّات: ' + (' · '.join('`%s`' % f for f in files) if files else '—'))
    lines.append('> - الحالة: ' + (re.sub(r'\s+', ' ', cols[-1]).strip()[:200] or '—'))
    lines.append('> - مضادّ: ' + (' · '.join('`%s`' % t for t in tests) if tests else '—'))
    return '\n'.join(lines) + '\n'


def main():
    dry = '--dry' in sys.argv
    check = '--check' in sys.argv
    s = open(PLAN, encoding='utf-8').read()
    have = set(re.findall(r'^##### 🔎 `([^`]+)`', s, re.M))
    texts = load_texts()
    L = s.split('\n')
    # جداول: مجموعة أسطر متتالية تبدأ بـ|
    rows = []  # (idx, id, cols)
    for i, l in enumerate(L):
        m = re.match(r'^\| ([A-Z]{2,6}-[A-Z]\d{2}[a-z]?) \|', l)
        if m and m.group(1) not in have and m.group(1) not in [r[1] for r in rows]:
            cols = [c.strip() for c in l.strip().strip('|').split(' | ')] if ' | ' in l else [c.strip() for c in l.strip().strip('|').split('|')]
            if len(cols) >= 6:
                rows.append((i, m.group(1), cols))
    if check:
        print('بنود بلا تفصيل: %d' % len(rows)); sys.exit(1 if rows else 0)
    # تجميع حسب نهاية الجدول
    groups = {}
    for i, rid, cols in rows:
        j = i
        while j + 1 < len(L) and L[j + 1].startswith('|'):
            j += 1
        groups.setdefault(j, []).append((rid, cols))
    inserts = []  # (line_index_to_insert_before, text)
    for end, items in groups.items():
        blocks = '\n'.join(build_block(r, c, texts) for r, c in items)
        k = end + 1
        while k < len(L) and L[k].strip() == '':
            k += 1
        if k < len(L) and L[k].startswith('<details><summary>🔎'):
            m = k
            while m < len(L) and L[m].strip() != '</details>':
                m += 1
            inserts.append((m, blocks))
        else:
            ids = [r for r, _ in items]
            inserts.append((end + 1, '\n<details><summary>🔎 تفصيل بنود إضافية: نصّ المالك + الخطّة (%s … %s)</summary>\n\n%s\n</details>\n' % (ids[0], ids[-1], blocks)))
    for at, txt in sorted(inserts, key=lambda x: -x[0]):
        L[at:at] = txt.split('\n')
    n = len(rows)
    if dry:
        print('سيُضاف %d تفصيل' % n); return
    open(PLAN, 'w', encoding='utf-8').write('\n'.join(L))
    print('أُضيف %d تفصيل' % n)


if __name__ == '__main__':
    main()
