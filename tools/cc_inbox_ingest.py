#!/usr/bin/env python3
"""استلام رسائل «💬 محادثة» مركز القيادة (seq B1604) — أيّ جلسة A/B/C.

  python3 tools/cc_inbox_ingest.py --zip GMT-INBOX-….zip [--out DIR]

بيفكّ الـZIP بمجلّد آمن (بلا مسارات خطرة) وبيطبع كلّ رسالة **حرفياً** + اقتراح العقل + مسارات الصور،
وبيكتب نصّ كلّ رسالة بملفّ <id>.txt جاهز لـ owner_archive_add.py --text-file.
ما بيكتب شي على القاعدة ولا على المستودع — التسجيل بـgmt_owner_log قرار الجلسة (CLAUDE.md 6 و6ح) قبل أيّ شغل.
"""
import argparse, json, os, sys, tempfile, zipfile


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--zip', required=True)
    ap.add_argument('--out')
    a = ap.parse_args()
    out = a.out or tempfile.mkdtemp(prefix='cc_inbox_')
    os.makedirs(out, exist_ok=True)
    with zipfile.ZipFile(a.zip) as z:
        for n in z.namelist():
            if n.endswith('/') or '..' in n.split('/') or n.startswith('/') or '\\' in n:
                continue
            dst = os.path.join(out, *n.split('/'))
            os.makedirs(os.path.dirname(dst), exist_ok=True)
            with open(dst, 'wb') as f:
                f.write(z.read(n))
    j = json.load(open(os.path.join(out, 'inbox.json'), encoding='utf8'))
    if j.get('kind') != 'gmt-cc-inbox':
        sys.exit('مو ملفّ محادثة المركز (inbox.json ناقص النوع)')
    msgs = sorted(j['messages'], key=lambda m: m['at'])   # الأقدم أوّل = ترتيب التسجيل بالسجلّ
    for m in msgs:
        p = os.path.join(out, m['id'] + '.txt')
        with open(p, 'w', encoding='utf8') as f:
            f.write(m.get('text') or '(صورة بلا نصّ)')
        s = m.get('sup') or {}
        print('═' * 60)
        print(f"{m['id']} · {m['at'][:16].replace('T', ' ')} · نوع: {s.get('kind') or m.get('kind')} · أداة: {s.get('tool') or '—'} (جلسة {s.get('session') or '؟'})")
        print(f"النصّ ⇐ {p}")
        print(m.get('text') or '(صورة بلا نصّ)')
        for i in m.get('imgs') or []:
            print('🖼️', os.path.join(out, i))
        if s.get('items'):
            print('بنود قريبة (اقتراح):', ' · '.join(f"{x['id']}({x['status']})" for x in s['items']))
        for w in s.get('warn') or []:
            print('⚠️', w.replace('<b>', '').replace('</b>', ''))
    print('═' * 60)
    print(f"{len(msgs)} رسالة · المجلّد: {out}")
    print('الخطوة الجاية: سجّل كلّ وحدة حرفياً بـgmt_owner_log (عنوان بحرف الجلسة) + owner_archive_add.py --text-file <id>.txt --seq N، وبعدين الخطّة ثمّ التنفيذ.')


if __name__ == '__main__':
    main()
