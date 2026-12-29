#!/usr/bin/env python3
"""(CRIT-Y06) حجم الموقع: GitHub Pages حدّه ١GB للموقع كلّه، وصور المنتجات الأصلية (كاميرا/سكرين كامل) أكتر من نصّه.
بيصغّر ملفّات img/p الكبيرة بنفس الاسم والرابط: أطول ضلع ≤ 1800 بكسل وجودة عالية — العين ما بتفرّق، والتكبير بالمتجر بيضلّ واضح.
ما بيلمس: الصغير أصلاً · اللي ما بيوفّر ٢٥٪ على الأقلّ · الصور اللي فيها شفافية حقيقية (PNG بتضلّ PNG) · الملفّ التالف.
الأصل محفوظ بتاريخ git (`git log --follow -- <الصورة>` ⇐ `git show <commit>:<الصورة>`).
تشغيل: python3 tools/slim_images.py            ← تقدير بس، بلا كتابة
        python3 tools/slim_images.py --apply [صور…]   ← بيكتب (وبينشاف الفرق البصري لكلّ صورة: لو أكبر من الحدّ بتنترك)"""
import io, os, sys
from concurrent.futures import ProcessPoolExecutor
from PIL import Image, ImageOps, ImageChops, ImageStat
MIN, EDGE, Q, GAIN, DIFF = 300 * 1024, 1800, 86, .75, 4.0
APPLY = '--apply' in sys.argv
def one(p):
    s = os.path.getsize(p)
    try:
        raw = Image.open(p); fmt = raw.format; icc = raw.info.get('icc_profile'); raw.load()
        if getattr(raw, 'is_animated', False) or fmt not in ('JPEG', 'PNG'): return p, s, s, 'نوع'
        im = ImageOps.exif_transpose(raw)
        alpha = im.mode in ('RGBA', 'LA', 'PA') or 'transparency' in im.info
        if alpha:
            im = im.convert('RGBA'); alpha = im.getchannel('A').getextrema()[0] < 255
        im = im.convert('RGBA' if alpha else 'RGB')
        out = im
        if max(im.size) > EDGE: out = im.copy(); out.thumbnail((EDGE, EDGE), Image.LANCZOS)
        b = io.BytesIO()
        if fmt == 'JPEG': out.save(b, 'JPEG', quality=Q, optimize=True, progressive=True, icc_profile=icc)
        else: out.save(b, 'PNG', optimize=True, icc_profile=icc)
        if b.tell() > s * GAIN: return p, s, s, 'ما بيوفّر'
        chk = Image.open(io.BytesIO(b.getvalue())); chk.load()
        ref = out.convert('RGB') if out.size == im.size else im.convert('RGB').resize(chk.size, Image.LANCZOS)
        d = sum(ImageStat.Stat(ImageChops.difference(ref, chk.convert('RGB'))).mean) / 3
        if d > DIFF: return p, s, s, 'فرق بصري %.1f' % d
        if APPLY:
            t = p + '.tmp'; open(t, 'wb').write(b.getvalue()); os.replace(t, p)
        return p, s, b.tell(), 'ok'
    except Exception as e: return p, s, s, 'خطأ ' + str(e)[:50]
if __name__ == '__main__':
    os.chdir(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    only = [a for a in sys.argv[1:] if not a.startswith('--')]   # صور محدّدة (الجديدة مع كلّ نشر — img_to_site.py)
    L = only or [os.path.join(r, f) for r, _, fs in os.walk('img/p') for f in fs if f.lower().endswith(('.jpg', '.jpeg', '.png'))]
    L = [p for p in L if os.path.getsize(p) >= MIN]; why = {}; a = b = n = 0
    with ProcessPoolExecutor(3) as P:
        for p, s, z, w in P.map(one, L, chunksize=4):
            k = w.split(' ')[0]; why[k] = why.get(k, 0) + 1; a += s; b += z; n += w == 'ok'
    print(f'{"انكتب" if APPLY else "تقدير"}: {n} من {len(L)} صورة · {a >> 20}MB ⇐ {b >> 20}MB · توفير {(a - b) >> 20}MB · {why}')
