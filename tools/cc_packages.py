#!/usr/bin/env python3
"""سجلّ حزم Claude العادي الدائم (seq B1660 · ق٢) — بالمستودع، مو بجهاز المالك (localStorage).

«يمنع إعادة تكليفه بمهمة منجزة · لا يُرسل إليه عمل سبق إنجازه في حزمة أخرى» (B1660 م٣)

  python3 tools/cc_packages.py issued  --plan STO --items STO-D17 [--package ID] [--baseline SHA] [--note ..]
                                        ← المالك قال «نزّلتها/بعتّها» ⇐ البنود صارت «عند Claude العادي»
  python3 tools/cc_packages.py verified --package ID [--note ..]   ← بعد الدمج + الاختبارات ⇐ «منجز ومتحقّق»
  python3 tools/cc_packages.py dropped  --package ID --note سبب    ← انلغت (البنود بترجع قابلة للتفويض)
  python3 tools/cc_packages.py list                                ← آخر حالة لكلّ حزمة
  (cc_review_delivery.py بيسجّل لحاله نتيجة كلّ استلام: review · needs_fix · rejected · waiting)

الحالات: issued (عند العادي) · waiting (قال ما خلّص) · needs_fix (رجعت بتعليمات تصحيح لنفس المحادثة)
        · review (قبول مبدئي — بانتظار تحقّق الجلسة) · verified (منجز ومتحقّق) · rejected · dropped
ما في شي بينمسح: كلّ حدث سطر جديد (السجلّ للإضافة بس) — الحالة = آخر سطر للحزمة.
"""
import argparse, datetime, json, os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PATH = os.path.join(ROOT, 'data', 'cc_packages.json')
OPEN = ('issued', 'waiting', 'needs_fix', 'review')        # البند مشغول ⇐ ممنوع حزمة تانية إلو
DONE = ('verified',)                                       # البند انعمل ⇐ ممنوع يتكلّف من جديد
FREE = ('rejected', 'dropped')                             # البند رجع حرّ
STATE_AR = {'issued': 'عند Claude العادي', 'waiting': 'قال ما خلّص', 'needs_fix': 'رجعت بتعليمات تصحيح', 'review': 'بانتظار التحقّق',
            'verified': 'منجز ومتحقّق', 'rejected': 'مرفوضة', 'dropped': 'انلغت'}


def load():
    try:
        return json.load(open(PATH, encoding='utf8'))
    except Exception:
        return {'events': []}


def record(ev):
    d = load()
    ev = dict(ev)
    ev.setdefault('at', datetime.datetime.now(datetime.timezone.utc).isoformat(timespec='seconds'))
    ev.setdefault('session', os.environ.get('GMT_SESSION_LETTER', ''))
    d['events'].append(ev)
    os.makedirs(os.path.dirname(PATH), exist_ok=True)
    json.dump(d, open(PATH, 'w', encoding='utf8'), ensure_ascii=False, indent=1)
    return ev


def state_by_package(d=None):
    d = d or load()
    out = {}
    for ev in d.get('events') or []:
        p = out.setdefault(ev['package'], {'package': ev['package'], 'plan': ev.get('plan'), 'items': [], 'history': []})
        if ev.get('items'):
            p['items'] = ev['items']
        if ev.get('plan'):
            p['plan'] = ev['plan']
        p['state'] = ev['state']
        p['at'] = ev['at']
        p['history'].append({k: ev.get(k) for k in ('at', 'state', 'note', 'session')})
    return out


def state_by_item(d=None):
    """آخر حالة لكلّ بند من كلّ الحزم (الأحدث بيغلب)."""
    out = {}
    for p in sorted(state_by_package(d).values(), key=lambda x: x['at']):
        for i in p['items']:
            out[i] = {'package': p['package'], 'state': p['state'], 'at': p['at']}
    return out


def next_number(d=None):
    """(B1668) رقم متسلسل للحزمة: GMT-PKG-0001 … ولا رقم بيتكرّر."""
    import re
    n = 0
    for ev in (d or load()).get('events') or []:
        m = re.match(r'GMT-PKG-(\d{4})-', ev.get('package') or '')
        if m:
            n = max(n, int(m.group(1)))
    return n + 1


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('cmd', choices=['issued', 'verified', 'dropped', 'list'])
    ap.add_argument('--plan')
    ap.add_argument('--items', nargs='*', default=[])
    ap.add_argument('--package')
    ap.add_argument('--baseline', default='')
    ap.add_argument('--note', default='')
    a = ap.parse_args()
    if a.cmd == 'list':
        for p in sorted(state_by_package().values(), key=lambda x: x['at'], reverse=True):
            print(f"{p['package']} · {p['plan']} · {' '.join(p['items'])} · {STATE_AR.get(p['state'], p['state'])} · {p['at'][:16]}")
        return 0
    if a.cmd == 'issued':
        if not (a.plan and a.items):
            ap.error('issued بدّه --plan و --items')
        busy = {i: s for i, s in state_by_item().items() if i in a.items and s['state'] in OPEN + DONE}
        if busy:
            sys.exit('⛔ بنود عندها حزمة أو انعملت — ما بتنبعت مرّة تانية: ' + ' · '.join(f"{i} ({STATE_AR[s['state']]} · {s['package']})" for i, s in busy.items()))
        pkg = a.package or ('GMT-PKG-%04d-%s' % (next_number(), '-'.join(a.items[:2]) or a.plan))
        print(json.dumps(record({'package': pkg, 'plan': a.plan, 'items': a.items, 'baseline': a.baseline, 'state': 'issued', 'note': a.note}), ensure_ascii=False))
        return 0
    if not a.package:
        ap.error('بدّه --package')
    if a.package not in state_by_package():
        sys.exit('ما في حزمة بهالرقم بالسجلّ')
    print(json.dumps(record({'package': a.package, 'state': a.cmd, 'note': a.note}), ensure_ascii=False))
    return 0


if __name__ == '__main__':
    sys.exit(main())
