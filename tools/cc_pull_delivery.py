#!/usr/bin/env python3
"""(seq B1674/B1682 · REQ-D05) تجميع تسليم من صندوق gmt_cc_deliveries بعد ما الجلسة تقراه بأداة القاعدة.

الجلسة بتقرا الـbase64 على قطع (substr) وبتحطّها بملفّ نصّي واحد ⇐ هالأداة بتفكّها لـZIP وبتتأكّد من الحجم والبصمة
⇐ بعدها: python3 tools/cc_review_delivery.py --zip <الـZIP> (مراجعة + دمج ثلاثي · ما بيكتب شي بلا --apply).
الاستعمال: python3 tools/cc_pull_delivery.py --b64 FILE.txt --out OUT.zip [--size N] [--sha256 HEX]
أو مباشرة (seq A1746 · بيعلّم «استلمتها» بالصندوق): python3 tools/cc_pull_delivery.py --id N --by "session A" --out OUT.zip
   (المفتاح العامّ من SUPABASE_ANON_KEY والرمز الخاصّ من GMT_OWNERLOG_TOK — ما بينكتبوا بأيّ ملفّ بالمستودع)
"""
import argparse, base64, hashlib, sys, zipfile

a = argparse.ArgumentParser()
a.add_argument('--b64')
a.add_argument('--id', type=int)
a.add_argument('--by', default='session')
a.add_argument('--out', required=True)
a.add_argument('--size', type=int)
a.add_argument('--sha256')
o = a.parse_args()
if o.id:
    import json, os, urllib.request
    key, tok = os.environ.get('SUPABASE_ANON_KEY'), os.environ.get('GMT_OWNERLOG_TOK')
    if not key or not tok: sys.exit('❌ لازم SUPABASE_ANON_KEY و GMT_OWNERLOG_TOK بالبيئة')
    url = os.environ.get('SUPABASE_URL', 'https://ysawzwtmodkqqbqoiojj.supabase.co') + '/rest/v1/rpc/gmt_cc_delivery_pull'
    r = urllib.request.Request(url, method='POST', data=json.dumps({'tok': tok, 'p_id': o.id, 'p_by': o.by}).encode(),
        headers={'apikey': key, 'Authorization': 'Bearer ' + key, 'Content-Type': 'application/json'})
    rows = json.load(urllib.request.urlopen(r, timeout=120))
    if not rows: sys.exit('❌ ما في تسليم بهالرقم')
    row = rows[0]; o.size = o.size or row['size']; o.sha256 = o.sha256 or row['sha256']
    print('📦 %s · %s · أداة %s' % (row['file_name'], row['package'], row['tool']))
    b64 = row['data_b64']
elif o.b64:
    b64 = open(o.b64, encoding='utf-8').read()
else:
    sys.exit('❌ لازم --id أو --b64')
raw = base64.b64decode(''.join(b64.split()))
if o.size and len(raw) != o.size:
    sys.exit('❌ الحجم مو مطابق: %d بدل %d — في قطعة ناقصة' % (len(raw), o.size))
if o.sha256 and hashlib.sha256(raw).hexdigest() != o.sha256.lower():
    sys.exit('❌ البصمة مو مطابقة — في قطعة ناقصة أو زايدة')
open(o.out, 'wb').write(raw)
try:
    n = len(zipfile.ZipFile(o.out).namelist())
except zipfile.BadZipFile:
    sys.exit('❌ مو ZIP صالح')
print('✔ %s · %d بايت · %d ملفّ ⇐ هلّق: python3 tools/cc_review_delivery.py --zip %s' % (o.out, len(raw), n, o.out))
