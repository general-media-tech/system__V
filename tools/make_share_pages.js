#!/usr/bin/env node
/* (seq A1340 · المالك: «لما برشارك رابط منتج يتشارك صورته ما يطلع صوره المتجر»)
   الجذر: رابط المشاركة كان store.html#product=<id> — واتساب/فيسبوك/تيليغرام ما بيشغّلوا جافاسكربت ولا بيقروا ما بعد «#»
   ⇐ بيقروا وسوم og:image الثابتة بـstore.html (شعار المتجر) لكلّ منتج.
   الحلّ (موقع ثابت بلا خادم): لكلّ منتج صفحة صغيرة p/<المعرّف>.html فيها og:title/og:image للمنتج نفسه، وبتحوّل الزبون فوراً للمتجر
   على المنتج. p/index.json = قائمة المعرّفات اللي إلها صفحة ⇐ المتجر بيشارك p/… بس إذا الصفحة موجودة (غير هيك الرابط القديم).
   التشغيل:  node tools/make_share_pages.js [ملفّ home.json]   (بلا ملفّ ⇐ بينزّل store/home.json العامّ) — يُعاد مع كلّ نشر للمتجر. */
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), OUT = path.join(ROOT, 'p');
const SITE = 'https://general-media-tech.github.io/system__V/';
const safe = id => String(id).replace(/[^A-Za-z0-9_-]/g, '_');
const noImg = [];   /* (🐞 A1388) منتجات بلا صورة بالنسخة الخفيفة ⇐ رابطها بيطلع بشعار المتجر */
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
/* واتساب ما بيعرض معاينة لصورة أكبر من ~٦٠٠ ك.ب ⇐ صورة المنتج الكبيرة بتنعمل نسخة jpg خفيفة img/share/<المعرّف>.jpg */
const SHARE_IMG = path.join(ROOT, 'img', 'share'), BIG = 60 * 1024, usedImg = new Set();
function light(id, url) {
  if (url.indexOf(SITE) !== 0) return url;
  const local = path.join(ROOT, decodeURIComponent(url.slice(SITE.length).split('?')[0]));
  if (!fs.existsSync(local) || (fs.statSync(local).size <= BIG && /\.(jpe?g|png)$/i.test(local))) return url;
  const name = safe(id) + '.jpg', out = path.join(SHARE_IMG, name); usedImg.add(name);
  if (!CHECK && (!fs.existsSync(out) || fs.statSync(out).mtimeMs < fs.statSync(local).mtimeMs)) {
    fs.mkdirSync(SHARE_IMG, { recursive: true });
    require('child_process').execFileSync('python3', ['-I', '-c', 'import sys\nfrom PIL import Image\nim=Image.open(sys.argv[1])\nif im.mode in ("RGBA","LA","P"):\n  im=im.convert("RGBA");bg=Image.new("RGB",im.size,(255,255,255));bg.paste(im,mask=im.split()[-1]);im=bg\nelse: im=im.convert("RGB")\nim.thumbnail((600,600))\nsq=Image.new("RGB",(600,600),(255,255,255));sq.paste(im,((600-im.width)//2,(600-im.height)//2))\nsq.save(sys.argv[2],"JPEG",quality=78,optimize=True)', local, out]);
  }
  return SITE + 'img/share/' + name;
}
/* (المالك 22 ك1 «لما مشارك الرابط ما عم تطلع صورة المنتج») الصورة كانت صح بس تقيلة/webp وبلا مقاس ⇒ على نت بطيء واتساب بيبعت الرسالة قبل ما ينزّلها.
   ⇐ كلّ صورة فوق ٦٠ ك.ب أو webp بتصير jpg مربّعة ٦٠٠×٦٠٠ (≈٢٥ ك.ب)، والصفحة بتكتب المقاس والنوع. */
function dims(url) {
  if (url.indexOf(SITE) !== 0) return ''; const f = path.join(ROOT, decodeURIComponent(url.slice(SITE.length).split('?')[0])); if (!fs.existsSync(f)) return ''; const b = fs.readFileSync(f); let w = 0, h = 0, t = '';
  if (b[0] === 0x89 && b[1] === 0x50) { w = b.readUInt32BE(16); h = b.readUInt32BE(20); t = 'image/png'; }
  else if (b[0] === 0xff && b[1] === 0xd8) { t = 'image/jpeg'; for (let i = 2; i + 9 < b.length;) { if (b[i] !== 0xff) { i++; continue; } const m = b[i + 1]; if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) { h = b.readUInt16BE(i + 5); w = b.readUInt16BE(i + 7); break; } if (m === 0xff) { i++; continue; } i += 2 + b.readUInt16BE(i + 2); } }
  return w && h ? '<meta property="og:image:type" content="' + t + '"><meta property="og:image:width" content="' + w + '"><meta property="og:image:height" content="' + h + '">' : '';
}
function page(p) {
  if (!(Array.isArray(p.images) ? p.images : []).some(u => /^https:\/\//.test(String(u || '')))) noImg.push(String(p.name || p.id));   /* (🐞 A1388) */
  const id = String(p.id), name = String(p.name || 'منتج').trim(), imgs = (Array.isArray(p.images) ? p.images : []).filter(u => /^https:\/\//.test(String(u || '')));
  const img = light(id, (p.__pkg && imgs.find(u => String(u).indexOf(SITE) === 0)) || imgs[0] || (SITE + 'gmt-icon-512.png'));   /* الباقة: صورة الموقع أوّلاً (صور القاعدة ممكن توقف) */
  const target = p.__pkg ? '../store.html#package=' + encodeURIComponent(p.__pkg) : '../store.html#product=' + encodeURIComponent(id), abs = SITE + 'p/' + safe(id) + '.html';
  const desc = (p.description ? String(p.description).replace(/\s+/g, ' ').slice(0, 150) + ' · ' : '') + 'متجر General Media Tech';
  return '<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">\n' +
    '<title>' + esc(name) + ' — General Media Tech</title>\n' +
    '<meta property="og:type" content="product"><meta property="og:site_name" content="General Media Tech">\n' +
    '<meta property="og:title" content="' + esc(name) + '">\n<meta property="og:description" content="' + esc(desc) + '">\n' +
    '<meta property="og:image" content="' + esc(img) + '"><meta property="og:image:secure_url" content="' + esc(img) + '">' + dims(img) + '<meta property="og:image:alt" content="' + esc(name) + '">\n' +
    '<meta property="og:url" content="' + esc(abs) + '"><meta name="twitter:card" content="summary_large_image">\n' +
    '<meta name="twitter:title" content="' + esc(name) + '"><meta name="twitter:image" content="' + esc(img) + '">\n' +
    '<meta http-equiv="refresh" content="0;url=' + esc(target) + '"><meta name="robots" content="noindex">\n' +
    '<script>location.replace(' + JSON.stringify(target) + ');</script></head>\n' +
    '<body style="font-family:Tahoma,sans-serif;text-align:center;padding:40px"><a href="' + esc(target) + '">' + esc(name) + '</a></body></html>\n';
}
/* (seq A1429 · «السوفت بوكس بينزل بدون ملف او بدون صفحه») --check: بلا كتابة ⇐ بيطلع 1 إذا منتج بالمتجر ما إله صفحة أو صفحته قديمة
   (اسم/صورة تغيّروا) أو صفحة لمنتج انشال — t_owner_patterns P32 بيشغّله قبل كلّ نشر. */
const CHECK = process.argv.includes('--check'), PKG_ONLY = process.argv.includes('--packages-only'), ARGS = process.argv.slice(2).filter(a => a !== '--check' && a !== '--packages-only');
/* (B1625) --packages-only: صفحات الباقات بس (k_*) من p/packages.json — ما بيلمس صفحات المنتجات ولا بيحتاج home.json (مفيد لمّا القاعدة واقفة) */
(async () => {
  let src;
  if (PKG_ONLY) src = { products: [] };
  else if (ARGS[0]) src = JSON.parse(fs.readFileSync(ARGS[0], 'utf8'));
  else { const r = await fetch('https://ysawzwtmodkqqbqoiojj.supabase.co/storage/v1/object/public/products-images/store/home.json'); if (!r.ok) throw new Error('home.json HTTP ' + r.status); src = await r.json(); }
  const prods = (src.products || src).filter(p => p && p.id && p.name);
  /* (seq B1625 «شوف الرابط ماعم يطالع الصورة») رابط الباقة store.html#package=… كان بيطلع بشعار المتجر بالإنستغرام والواتساب
     ⇐ لكلّ باقة بالمتجر صفحة p/k_<المعرّف>.html بصورتها (البوستر) واسمها وسعرها ⇐ المصدر p/packages.json (نسخة الباقات العامّة) */
  try {
    const pk = JSON.parse(fs.readFileSync(path.join(OUT, 'packages.json'), 'utf8'));
    for (const o of (pk.offers || [])) {
      const t = typeof o.targets === 'string' ? JSON.parse(o.targets || '{}') : (o.targets || {});
      if (!o.id || !o.name || t.store !== true || (o.ends_at && o.ends_at < new Date().toISOString())) continue;
      const price = Number(o.offer_price) || 0, was = Number(o.original_price) || 0;
      prods.push({ id: 'k_' + o.id, __pkg: String(o.id), name: o.name, images: (o.images && o.images.length ? o.images : [o.image_url]).filter(Boolean),
        description: [price ? 'بسعر ' + price + '$' + (was > price ? ' بدل ' + was + '$' : '') : '', String(o.description || '').replace(/\s+/g, ' ').trim()].filter(Boolean).join(' · ') });
    }
  } catch (_) {}
  if (CHECK) {
    const want = new Set(), bad = [];
    for (const p of prods) { const b = safe(p.id) + '.html', f = path.join(OUT, b); want.add(b);
      if (!fs.existsSync(f)) bad.push('بلا صفحة: ' + p.name); else if (fs.readFileSync(f, 'utf8') !== page(p)) bad.push('صفحة قديمة: ' + p.name); }
    const extra = fs.existsSync(OUT) ? fs.readdirSync(OUT).filter(f => /\.html$/.test(f) && !want.has(f)) : [];
    extra.forEach(f => bad.push('صفحة لمنتج انشال: ' + f));
    console.log(JSON.stringify({ n: prods.length, bad: bad.length, sample: bad.slice(0, 6) })); process.exit(bad.length ? 1 : 0);
  }
  fs.mkdirSync(OUT, { recursive: true });
  const ids = [], keep = new Set(); let made = 0, same = 0;
  for (const p of prods) {
    const f = path.join(OUT, safe(p.id) + '.html'), h = page(p); keep.add(path.basename(f)); ids.push(String(p.id));
    if (fs.existsSync(f) && fs.readFileSync(f, 'utf8') === h) { same++; continue; }
    fs.writeFileSync(f, h); made++;
  }
  let gone = 0; for (const f of fs.readdirSync(OUT)) if (/\.html$/.test(f) && !keep.has(f) && !(PKG_ONLY && !/^k_/.test(f))) { fs.unlinkSync(path.join(OUT, f)); gone++; }   // منتج انشال من المتجر (packages-only ⇐ الباقات بس)
  if (fs.existsSync(SHARE_IMG) && !PKG_ONLY) for (const f of fs.readdirSync(SHARE_IMG)) if (!usedImg.has(f)) fs.unlinkSync(path.join(SHARE_IMG, f));
  let allIds = ids;
  if (PKG_ONLY) { let old = []; try { old = JSON.parse(fs.readFileSync(path.join(OUT, 'index.json'), 'utf8')).ids || []; } catch (_) {} allIds = old.filter(x => !/^k_/.test(String(x))).concat(ids); }
  fs.writeFileSync(path.join(OUT, 'index.json'), JSON.stringify({ v: 1, ids: allIds }));
  if (noImg.length) console.log('⚠️ (A1388) ' + noImg.length + ' منتج رابطه بيطلع بشعار المتجر لأنّه بلا صورة بالنسخة الخفيفة (home.json) — إذا ضفت صوره هلّق: gmt_catalog_sync ثمّ home_publish.sql ثمّ شغّلني كمان مرّة: ' + noImg.slice(0, 8).join('، '));
  console.log('صفحات المشاركة: ' + ids.length + ' (جديد/متغيّر ' + made + ' · نفسه ' + same + ' · انحذف ' + gone + ') · صور خفيفة ' + usedImg.size);
})().catch(e => { console.error(e); process.exit(1); });
