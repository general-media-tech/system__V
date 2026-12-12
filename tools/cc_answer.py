#!/usr/bin/env python3
"""(seq A1754 · CC-W7) أسئلة عامل Claude العادي ⇐ جواب الجلسة (+ رابط جديد بالملفّات الناقصة).

المالك بيلصق بلوك GMT-QUESTIONS بمركز القيادة ⇐ جدول gmt_cc_questions ⇐ الجلسة:
  python3 tools/cc_answer.py --list
  python3 tools/cc_answer.py --id N --text جواب.md [--files gmt-x.js docs/y.md …] [--by "session A"]
⇐ الجواب (ونصّه + رابط الملفّات إذا في) بيطلع بالمركز تحت «❓ أسئلة العامل» للنسخ ولصقه بنفس المحادثة.
المفتاح العامّ من SUPABASE_ANON_KEY والرمز الخاصّ من GMT_OWNERLOG_TOK — ما بينكتبوا بأيّ ملفّ.
"""
import argparse, base64, io, json, os, sys, urllib.request, zipfile

URL = os.environ.get('SUPABASE_URL', 'https://ysawzwtmodkqqbqoiojj.supabase.co')
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def rpc(fn, body):
    key = os.environ.get('SUPABASE_ANON_KEY') or sys.exit('❌ لازم SUPABASE_ANON_KEY')
    r = urllib.request.Request(URL + '/rest/v1/rpc/' + fn, method='POST', data=json.dumps(body).encode(),
                               headers={'apikey': key, 'Authorization': 'Bearer ' + key, 'Content-Type': 'application/json'})
    t = urllib.request.urlopen(r, timeout=120).read().decode()
    return json.loads(t) if t else None


a = argparse.ArgumentParser()
a.add_argument('--list', action='store_true')
a.add_argument('--id', type=int)
a.add_argument('--text')
a.add_argument('--files', nargs='*', default=[])
a.add_argument('--by', default='session')
o = a.parse_args()

if o.list or not o.id:
    qs = rpc('gmt_cc_questions_status', {'p_limit': 40}) or []
    open_q = [q for q in qs if not q.get('answered_at')]
    print('❓ %d سؤال ناطر جواب' % len(open_q))
    for q in open_q:
        print('— #%s · %s · %s\n%s\n' % (q['id'], q.get('package') or '?', q['created_at'][:16], (q.get('body') or '')[:1500]))
    sys.exit(0)

tok = os.environ.get('GMT_OWNERLOG_TOK') or sys.exit('❌ لازم GMT_OWNERLOG_TOK')
text = open(o.text, encoding='utf-8').read() if o.text else sys.exit('❌ لازم --text')
q = (rpc('gmt_cc_question_get', {'tok': tok, 'p_id': o.id}) or [None])[0] or sys.exit('❌ ما في سؤال بهالرقم')
link = None
if o.files:
    files, buf = {'00_جواب.md': text}, io.BytesIO()
    with zipfile.ZipFile(buf, 'w', zipfile.ZIP_DEFLATED) as z:
        z.writestr('00_جواب.md', text)
        for f in o.files:
            p = os.path.normpath(os.path.join(ROOT, f))
            if not p.startswith(ROOT + os.sep) or not os.path.isfile(p):
                sys.exit('❌ ملفّ مو موجود بالمستودع: ' + f)
            body = open(p, encoding='utf-8').read()
            files['files/' + f] = body
            z.writestr('files/' + f, body)
    link = rpc('gmt_cc_link_put', {'p_package': q.get('package'), 'p_tool': None, 'p_account': q.get('account_id'), 'p_files': files,
                                   'p_zip_b64': base64.b64encode(buf.getvalue()).decode(), 'p_zip_name': 'GMT-ANSWER-%d.zip' % o.id,
                                   'p_kind': 'answer', 'p_note': text[:3900], 'p_question': o.id})
rpc('gmt_cc_question_answer', {'tok': tok, 'p_id': o.id, 'p_answer': text, 'p_answer_token': link, 'p_by': o.by})
print('✔ انجاوب السؤال #%d%s — المالك بيلاقيه بالمركز تحت «❓ أسئلة العامل»' % (o.id, (' · رابط: %s/functions/v1/cc-pkg?t=%s' % (URL, link)) if link else ''))
