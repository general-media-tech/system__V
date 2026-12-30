#!/usr/bin/env python3
"""tools/box_photos.py — (سجلّ المالك 3255) صور تصوير الشباب للعلب ⇐ للمنتج، للجرد بس.
الاستعمال:  python3 -I tools/box_photos.py manifest.json        manifest = [{"file": "/abs/img.jpg", "pids": ["<uuid>", …]}, …]
بيصغّر الصورة (٩٠٠) ويرفعها لـproducts-images/box/ ويضيف رابطها بـ products.image_meta.__box.
ليش مو بـimages: المزامنة بتاخد images للمتجر والنشرة بتنسخها للمستودع العامّ. image_meta ما بيعمل هيك،
ومعرض صور الجرد (gmt-gallery.js) بيقرا __box بصفحة inventory بس. ما بيمسح ولا بيغيّر أيّ صورة موجودة."""
import io, json, os, re, sys, urllib.parse, urllib.request
from PIL import Image, ImageOps
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
c = open(ROOT + '/gmt-config.js', encoding='utf-8').read(); b = c[c.index('MAIN: {'):]
URL = re.search(r"url:\s*'([^']+)'", b).group(1); KEY = re.search(r"key:\s*'([^']+)'", b).group(1)
AUTH = {'apikey': KEY, 'Authorization': 'Bearer ' + KEY}
def call(method, path, data=None, headers=None):
    r = urllib.request.Request(URL + path, method=method, data=data, headers={**AUTH, **(headers or {})})
    with urllib.request.urlopen(r, timeout=60) as f: return f.read()
def main(man):
    done = 0
    for item in json.load(open(man, encoding='utf-8')):
        im = ImageOps.exif_transpose(Image.open(item['file'])).convert('RGB'); im.thumbnail((900, 900))
        buf = io.BytesIO(); im.save(buf, 'JPEG', quality=82)
        stem = re.sub(r'[^A-Za-z0-9-]+', '-', os.path.splitext(os.path.basename(item['file']))[0]).strip('-') or 'p'
        for pid in item['pids']:
            rel = 'box/%s-%s.jpg' % (pid, stem)
            call('POST', '/storage/v1/object/products-images/' + rel, buf.getvalue(), {'Content-Type': 'image/jpeg', 'x-upsert': 'true'})
            link = URL + '/storage/v1/object/public/products-images/' + rel
            row = json.loads(call('GET', '/rest/v1/products?id=eq.%s&select=image_meta' % pid))
            if not row: print('✗ ما في منتج', pid); continue
            meta = dict(row[0]['image_meta'] or {}); box = list(meta.get('__box') or [])
            if link not in box: box.append(link)
            meta['__box'] = box
            out = json.loads(call('PATCH', '/rest/v1/products?id=eq.%s&select=id' % pid, json.dumps({'image_meta': meta}).encode(),
                 {'Content-Type': 'application/json', 'Prefer': 'return=representation', 'x-gmt-reason': urllib.parse.quote('box photo, inventory only')}))
            if out: done += 1
            else: print('✗ ما انحفظ', pid)
    print('— انربطت', done, 'صورة')
if __name__ == '__main__': main(sys.argv[1])
