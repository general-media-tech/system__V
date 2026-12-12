#!/usr/bin/env python3
"""صفوف مرآة Notion لمركز القيادة (seq B1664 · ق٧) — من data/command_center.json بس.

  python3 tools/cc_notion_rows.py            ← JSON: plans · items · sessions · attention
  python3 tools/cc_notion_rows.py --counts   ← عدد الصفوف بكلّ قاعدة

ولا كتابة على أيّ شي: الجلسة بتاخد الصفوف وبتعمل upsert بـNotion بالمعرّف الثابت (key).
ما في نصّ رسائل كامل ولا أرقام زبائن — عناوين وملخّصات قصيرة بس.
"""
import json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PHONE = re.compile(r'(\+?\d[\d\s-]{7,}\d)')


def safe(s, n=160):
    s = PHONE.sub('…', re.sub(r'\s+', ' ', str(s or ''))).strip()
    return s[:n]


def rows():
    d = json.load(open(os.path.join(ROOT, 'data', 'command_center.json'), encoding='utf8'))
    plans, items = [], []
    for t in d['tools']:
        plans.append({'key': t['code'], 'name': safe(t.get('name'), 80), 'session': t.get('session') or '',
                      'progress': t.get('progress'), 'remaining_batches': t.get('remaining_batches'), 'items': len(t.get('items') or [])})
        for i in t.get('items') or []:
            items.append({'key': i['id'], 'plan': t['code'], 'title': safe(i.get('title')), 'status': i.get('status'),
                          'size': i.get('size') or '', 'source': safe(i.get('src') or i.get('source'), 60),
                          'depends': re.findall(r'[A-Z]{2,6}-[A-Z]?\d+[a-z]?', str(i.get('deps') or i.get('depends') or ''))[:10],
                          'delegable': bool(i.get('delegable'))})
    sess = []
    for k, v in ((d.get('now') or {}).get('sessions') or {}).items():
        sess.append({'key': k, 'plan': safe(v.get('plan')), 'next': [safe(x, 100) for x in (v.get('next') or [])[:3]],
                     'ahead_of_live': v.get('ahead_of_live'), 'published': safe(v.get('published'), 200)})
    hy = d.get('hygiene') or {}
    att = [{'key': 'msg:' + r['id'], 'kind': 'بلا حالة', 'title': safe(r.get('summary'), 120), 'session': r.get('session')} for r in hy.get('nostatus') or []]
    att += [{'key': 'item:' + i['key'], 'kind': 'ناطر قرارك', 'title': i['title'], 'session': ''} for i in items if i['status'] == 'owner']
    return {'plans': plans, 'items': items, 'sessions': sess, 'attention': att}


if __name__ == '__main__':
    r = rows()
    if '--counts' in sys.argv:
        print({k: len(v) for k, v in r.items()})
    else:
        json.dump(r, sys.stdout, ensure_ascii=False, indent=1)
