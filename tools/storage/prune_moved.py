#!/usr/bin/env python3
"""(seq 2784 · CRIT-D12) صور products-images اللي إلها نسخة مطابقة بالمستودع الخاصّ ⇒ بتنشال من التخزين. موافقة المالك: seq 2784 · 2785 («انشر كلّ شي»).
   python3 tools/storage/prune_moved.py            تقرير
   python3 tools/storage/prune_moved.py --apply    مسح (وبيكتب القائمة بالمستودع الخاصّ) — الرجعة: --restore
شروط الملفّ حتى ينمسح: صورة · أقدم من يومين · نسخته بـgmt-archive بنفس الحجم والبصمة ومرفوعة · ما في سطر حيّ بيستعمل رابط تخزينه ·
   وإذا فاتورة/جرد قديم بيستعملها ⇒ لازم تكون بالموقع img/p (بينسخها هون إذا ناقصة)."""
import hashlib, json, os, re, shutil, subprocess, sys, time, urllib.parse, urllib.request
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); sys.path.insert(0, ROOT + '/tools'); import img_to_site as I
AR = os.environ.get('GMT_ARCHIVE_REPO') or os.path.join(os.path.dirname(ROOT), 'gmt-archive'); BK = AR + '/storage/products-images'; B = 'products-images'
def api(m, p, body=None):
    r = urllib.request.Request(I.MAIN[0] + '/storage/v1/' + p, method=m, data=None if body is None else json.dumps(body).encode(), headers={'apikey': I.MAIN[1], 'Authorization': 'Bearer ' + I.MAIN[1], 'Content-Type': 'application/json'})
    with urllib.request.urlopen(r, timeout=120) as f: return json.loads(f.read() or b'null')
def refs(tables):
    rx, out = re.compile(r'products-images/([^"\\\s?#]+)'), {}
    for t, sel in tables:
        off = 0
        while True:
            a = I.rq(I.MAIN, 'GET', f'{t}?select={sel}&order=id&limit=500&offset={off}')
            for n in rx.findall(json.dumps(a, ensure_ascii=False)): out.setdefault(urllib.parse.unquote(n), set()).add(t)
            if len(a) < 500: break
            off += 500
    return out
def main():
    if '--restore' in sys.argv:
        L = json.load(open(BK + '.pruned.json')); n = 0
        for x in L:
            ct = {'png': 'image/png', 'webp': 'image/webp', 'avif': 'image/avif'}.get(x.rsplit('.', 1)[-1].lower(), 'image/jpeg')
            r = urllib.request.Request(I.MAIN[0] + f'/storage/v1/object/{B}/' + urllib.parse.quote(x), data=open(f'{BK}/{x}', 'rb').read(), method='POST', headers={'apikey': I.MAIN[1], 'Authorization': 'Bearer ' + I.MAIN[1], 'Content-Type': ct, 'x-upsert': 'true'}); urllib.request.urlopen(r, timeout=60).read(); n += 1
        print('رجعت', n); return
    if subprocess.run(['git', '-C', AR, 'fetch', '-q', 'origin', 'main']).returncode: sys.exit('⛔ المستودع الخاصّ مو متاح')
    up = set(subprocess.run(['git', '-C', AR, '-c', 'core.quotepath=off', 'ls-tree', '-r', '--name-only', 'origin/main', 'storage/' + B], capture_output=True, text=True, check=True).stdout.split('\n'))
    man = json.load(open(BK + '.manifest.json')); live = refs([(t, 'id,' + ','.join(c)) for t, c in I.TABLES.items()])
    st = I.store(); sj = json.dumps(st, ensure_ascii=False) if st else sys.exit('⛔ سجلّ المتجر ما انقرا')
    old = refs([('import_log', 'id,items_snapshot,invoice_file_url,shipping_notes'), ('stock_counts', '*'), ('gmt_trash', 'id,data'), ('gmt_eu_parcels', 'id,photos,parts')])
    if not old: sys.exit('⛔ الجداول القديمة ما انقرت')
    done = set(json.load(open(BK + '.pruned.json'))) if os.path.exists(BK + '.pruned.json') else set()
    man = [x for x in man if x['n'] not in done]; go, why, add = [], {}, 0
    for x in man:
        n = x['n']; f = f'{BK}/{n}'; r = ''
        if not I.IMG.search(n): r = 'مو صورة'
        elif n.split('/')[0] in ('imports', 'store'): r = 'خاصّة أو ملفّ نظام'
        elif n in live or ('products-images/' + n) in sj or ('products-images/' + urllib.parse.quote(n)) in sj: r = 'مستعملة برابط التخزين'
        elif f'storage/{B}/{n}' not in up or not os.path.exists(f) or os.path.getsize(f) != x['size'] or ('-' not in x['md5'] and hashlib.md5(open(f, 'rb').read()).hexdigest() != x['md5']): r = 'بلا نسخة مطابقة'
        elif time.time() - os.path.getmtime(f) < 0: r = 'جديدة'
        elif n.startswith('invoices/'): pass   # صور فواتير شراء انفرّغت (المالك seq 2785: «ما عاد لها داعي احذفها») ⇒ نسختها بالمستودع الخاصّ بس، وما بتنحطّ بالموقع
        elif n in old:
            d = f'{ROOT}/img/p/' + '/'.join('x' + s if s[:1] in '_.' else s for s in n.split('/'))
            if not os.path.exists(d): os.makedirs(os.path.dirname(d), exist_ok=True); shutil.copyfile(f, d); add += 1
        if r: why[r] = why.get(r, 0) + 1
        else: go.append(x)
    print(f'بالنسخة {len(man)} · جاهز للمسح {len(go)} = {sum(x["size"] for x in go)/1048576:.0f}MB · بيضلّ: {why} · انضاف للموقع لأجل فواتير قديمة: {add}')
    if '--apply' not in sys.argv: return
    if add: sys.exit('⛔ في صور لازم تننشر بالموقع أوّل — انشر وأعد')
    json.dump(sorted(done | {x['n'] for x in go}), open(BK + '.pruned.json', 'w'), ensure_ascii=False, indent=0); d = 0
    for i in range(0, len(go), 100): d += len(api('DELETE', f'object/{B}', {'prefixes': [x['n'] for x in go[i:i + 100]]}) or [])
    print('انمسح', d)
main()
