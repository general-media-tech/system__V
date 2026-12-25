#!/usr/bin/env python3
"""(seq 2769 · CRIT-D11) بعد تبديل القاعدة: الموقع كلّه بيأشّر عالشغّالة الجديدة. الموقع بيشتغل بلاه (gmt-dbmove.js)، بس هيك الأجهزة الجديدة
بتروح دغري والصور الجديدة بتنرفع للجديدة.
   python3 tools/db_repoint.py <العنوان الجديد> <المفتاح العامّ الجديد>          # تقرير بس
   python3 tools/db_repoint.py <العنوان الجديد> <المفتاح العامّ الجديد> --apply   # بيعدّل ⇐ بعدها scripts/release.py
روابط الصور القديمة (/storage/v1/object/public) بتضلّ على عنوانها لأنّ الملفّات ما بتنتقل."""
import re, subprocess, sys
ROOT = subprocess.run(['git', 'rev-parse', '--show-toplevel'], capture_output=True, text=True).stdout.strip()
SKIP = re.compile(r'^(data/|docs/|handoffs/|p/|img/|old/|CLAUDE|.*\.(md|json|png|jpg|webp|woff2?)$)')
def main(url, key, apply):
    url = url.rstrip('/'); m = re.fullmatch(r'https://([a-z0-9]{20})\.supabase\.co', url)
    if not m or len(key) < 30 or re.search(r'service_role|sb_secret', key): raise SystemExit('⛔ عنوان أو مفتاح غلط (المفتاح لازم يكون العامّ)')
    import base64
    if key.count('.') == 2 and b'service_role' in base64.urlsafe_b64decode(key.split('.')[1] + '=='): raise SystemExit('⛔ هاد مفتاح سرّي — ممنوع ينحطّ بالموقع')
    c = open(ROOT + '/gmt-config.js', encoding='utf8').read(); b = c[c.index('MAIN: {'):]
    o_url, o_key = re.search(r"url:\s*'([^']+)'", b).group(1), re.search(r"key:\s*'([^']+)'", b).group(1); ref = o_url[8:28]
    if ref == m.group(1): raise SystemExit('الموقع أصلاً على هالقاعدة')
    img = o_url + '/storage/v1/object/public/'; n = 0
    for f in subprocess.run(['git', '-c', 'core.quotepath=off', 'ls-files'], cwd=ROOT, capture_output=True, text=True).stdout.split('\n'):
        if not f or (SKIP.match(f) and f != 'manifest.json'): continue
        try: s = open(ROOT + '/' + f, encoding='utf8', newline='').read()
        except (UnicodeDecodeError, FileNotFoundError): continue
        t = s.replace(img, '\0IMG\0').replace(o_key, key).replace(ref, m.group(1)).replace('\0IMG\0', img)
        if t != s:
            n += 1; print(' ', f, s.count(ref) + s.count(o_key))
            if apply: open(ROOT + '/' + f, 'w', encoding='utf8', newline='').write(t)
    print(('تعدّل' if apply else 'رح يتعدّل'), n, 'ملفّ'); return n
if __name__ == '__main__':
    a = [x for x in sys.argv[1:] if x != '--apply']
    if len(a) != 2: raise SystemExit(__doc__)
    main(a[0], a[1], '--apply' in sys.argv)
