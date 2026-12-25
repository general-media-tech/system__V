#!/usr/bin/env python3
"""يوم الدومين (STO-D09 · seq 2745): نسخة صفحات الزبون بس بمجلّد لحاله، جاهزة لأيّ استضافة ثابتة.
  python3 tools/build_customer_site.py <مجلّد_الإخراج> [--domain shop.example.com]
بيمشي من صفحات الزبون وبيلحق كلّ ملفّ مذكور فيها (وبملفّاتها). صفحات النظام وdata/ وdocs/ وtools/ ما بتنتقل أبداً.
"""
import argparse, os, re, shutil, sys, urllib.parse as U
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGES = ['store.html', 'site.html', 'search.html', 'track_order.html', 'guarantee.html', 'أماكن_الوصول.html', 'ابق_على_اطلاع.html']   # نفس قائمة CUST بـgmt-config.js
EXTRA = ['store.webmanifest', 'store-sw.js', 'favicon.ico', 'logo.jpg', 'robots.txt']
REF = re.compile(r'''[\w؀-ۿ./%-]+\.(?:js|css|png|jpe?g|webp|svg|gif|ico|woff2?|ttf|mp3|mp4|webm|wasm|webmanifest|traineddata(?:\.gz)?)(?![\w])''')
BAN = re.compile(r'^(data|docs|tools|tests|handoffs|scripts|old|\.|node_modules)(/|$)')


def refs(rel):
    if not re.search(r'\.(html|js|css|webmanifest)$', rel): return
    t = open(os.path.join(ROOT, rel), encoding='utf-8', errors='ignore').read()
    for m in set(REF.findall(t)):
        x = U.unquote(m)
        for base in (os.path.dirname(rel), ''):
            p = os.path.normpath(os.path.join(base, x.lstrip('/')))
            if not p.startswith('..') and not BAN.match(p) and os.path.isfile(os.path.join(ROOT, p)):
                yield p; break


def main():
    a = argparse.ArgumentParser(); a.add_argument('out'); a.add_argument('--domain', default=''); a = a.parse_args()
    if a.domain and not re.fullmatch(r'(?=.{4,253}$)([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}', a.domain): sys.exit('اسم الدومين مو صحيح: ' + a.domain)
    if os.path.exists(a.out) and os.listdir(a.out): sys.exit('المجلّد مو فاضي: ' + a.out)
    todo = [p for p in PAGES + EXTRA if os.path.isfile(os.path.join(ROOT, p))]; seen = set(todo)
    while todo:
        for p in refs(todo.pop()):
            if p not in seen: seen.add(p); todo.append(p)
    size = 0
    for p in sorted(seen):
        d = os.path.join(a.out, p); os.makedirs(os.path.dirname(d) or '.', exist_ok=True); shutil.copy2(os.path.join(ROOT, p), d); size += os.path.getsize(d)
    open(os.path.join(a.out, 'index.html'), 'w', encoding='utf-8').write('<!DOCTYPE html><html lang="ar" dir="rtl"><meta charset="UTF-8"><title>GMT Shop</title><meta http-equiv="refresh" content="0;url=store.html"><script>location.replace("store.html"+location.search+location.hash)</script><a href="store.html">الدخول إلى المتجر</a></html>\n')
    open(os.path.join(a.out, '.nojekyll'), 'w').close()
    if a.domain: open(os.path.join(a.out, 'CNAME'), 'w').write(a.domain + '\n')
    html = sorted(p for p in seen if p.endswith('.html'))
    assert set(html) <= set(PAGES), html
    print('✔ %d ملفّ · %.1f ميغا · صفحات: %s' % (len(seen) + 1, size / 1e6, ' · '.join(html)))


if __name__ == '__main__':
    main()
