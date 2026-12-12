#!/usr/bin/env python3
"""(seq B1674/B1682 · REQ-D05) تجميع تسليم من صندوق gmt_cc_deliveries بعد ما الجلسة تقراه بأداة القاعدة.

الجلسة بتقرا الـbase64 على قطع (substr) وبتحطّها بملفّ نصّي واحد ⇐ هالأداة بتفكّها لـZIP وبتتأكّد من الحجم والبصمة
⇐ بعدها: python3 tools/cc_review_delivery.py --zip <الـZIP> (مراجعة + دمج ثلاثي · ما بيكتب شي بلا --apply).
الاستعمال: python3 tools/cc_pull_delivery.py --b64 FILE.txt --out OUT.zip [--size N] [--sha256 HEX]
"""
import argparse, base64, hashlib, sys, zipfile

a = argparse.ArgumentParser()
a.add_argument('--b64', required=True)
a.add_argument('--out', required=True)
a.add_argument('--size', type=int)
a.add_argument('--sha256')
o = a.parse_args()
raw = base64.b64decode(''.join(open(o.b64, encoding='utf-8').read().split()))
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
