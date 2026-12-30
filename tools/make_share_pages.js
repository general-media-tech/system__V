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
const MP = require('./media_path.js');   /* (CRIT-Y07) الصورة هون أو بمستودع الصور */
const safe = id => String(id).replace(/[^A-Za-z0-9_-]/g, '_');
const noImg = [];   /* (🐞 A1388) منتجات بلا صورة بالنسخة الخفيفة ⇐ رابطها بيطلع بشعار المتجر */
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
/* واتساب ما بيعرض معاينة لصورة أكبر من ~٦٠٠ ك.ب ⇐ صورة المنتج الكبيرة بتنعمل نسخة jpg خفيفة img/share/<المعرّف>.jpg */
const SHARE_IMG = path.join(ROOT, 'img', 'share'), BIG = 60 * 1024, usedImg = new Set();
function light(id, url) {
  if (!MP.ours(url)) return url;
  const local = MP.local(url);
  if (!local || (fs.statSync(local).size <= BIG && /\.(jpe?g|png)$/i.test(local) && dims(url))) return url;   /* dims فاضي = webp باسم png ⇐ نسخة jpg */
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
  const f = MP.local(url); if (!f) return ''; const b = fs.readFileSync(f); let w = 0, h = 0, t = '';
  if (b[0] === 0x89 && b[1] === 0x50) { w = b.readUInt32BE(16); h = b.readUInt32BE(20); t = 'image/png'; }
  else if (b[0] === 0xff && b[1] === 0xd8) { t = 'image/jpeg'; for (let i = 2; i + 9 < b.length;) { if (b[i] !== 0xff) { i++; continue; } const m = b[i + 1]; if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) { h = b.readUInt16BE(i + 5); w = b.readUInt16BE(i + 7); break; } if (m === 0xff) { i++; continue; } i += 2 + b.readUInt16BE(i + 2); } }
  return w && h ? '<meta property="og:image:type" content="' + t + '"><meta property="og:image:width" content="' + w + '"><meta property="og:image:height" content="' + h + '">' : '';
}
/* ══ (STO-F72) جوجل: صفحة المنتج صارت صفحة حقيقية (صورة · مواصفات · وصف · قسم · منتجات قريبة) بتنقرا وبتتفهرس، وكانت noindex وبتحوّل فوراً.
   • رابط المشاركة صار p/<id>.html?s=1 ⇐ بيفتح المتجر على المنتج فوراً متل ما كان. بلا «?s=1» (جوجل · روابط قديمة) ⇐ الصفحة نفسها وزرّ «عرض المنتج في المتجر».
   • السعر ما بينكتب بالملفّ (بيعتق): p/p.js بيقراه حيّ من الجرد وبيضيفه للبيانات المنظّمة.
   • بين <!--x--> و<!--/x--> = الوصف والمواصفات من سجلّ المتجر الكامل: بينكتبوا مع كلّ توليد، و--check ما بيقارنهم (تعديل وصف ما بيوقّف نشرة). */
const SP = require(path.join(ROOT, 'gmt-specs.js')).GMTSpecs;
const strip = h => h.replace(/<!--x-->[\s\S]*?<!--\/x-->/g, ''), J = o => JSON.stringify(o).replace(/</g, '\\u003c');
const one = (t, n) => { t = String(t || '').replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n).replace(/\s+\S*$/, '') + '…' : t; };
let CATS = [], FULL = null, BYCAT = {};
const cat = id => CATS.find(c => String(c.id) === String(id));
const catsOf = p => (Array.isArray(p.category_ids) && p.category_ids.length ? p.category_ids : [p.category_id]).map(cat).filter(c => c && !c.hidden);
/* (STO-F116) منتج مخفي بالمتجر (كلّ أقسامه مخفية) ⇐ رابطه المباشر بيضلّ شغّال، بس ما بيطلع بالفهرس ولا بخريطة جوجل */
const isHid = p => (Array.isArray(p.category_ids) && p.category_ids.length ? p.category_ids : [p.category_id]).some(i => (cat(i) || {}).hidden) && !catsOf(p).length;
function pageHead(name, img, abs, desc, extra) {
  return '<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">\n' +
    '<title>' + esc(name) + ' — General Media Tech</title>\n' +
    '<meta property="og:type" content="product"><meta property="og:site_name" content="General Media Tech">\n' +
    '<meta property="og:title" content="' + esc(name) + '">\n<meta property="og:description" content="' + esc(desc) + '">\n' +
    '<meta property="og:image" content="' + esc(img) + '"><meta property="og:image:secure_url" content="' + esc(img) + '">' + dims(img) + '<meta property="og:image:alt" content="' + esc(name) + '">\n' +
    '<meta property="og:url" content="' + esc(abs) + '"><meta name="twitter:card" content="summary_large_image">\n' +
    '<meta name="twitter:title" content="' + esc(name) + '"><meta name="twitter:image" content="' + esc(img) + '">\n' + extra;
}
function rich(p) {
  const f = FULL && FULL.get(String(p.id)); if (!f) return { head: '', body: '' };
  const specs = SP.forPublic(f.specs).filter(r => r && r.label && String(r.value || '').trim()).slice(0, 24), brand = (specs.find(r => /الماركة/.test(r.label)) || {}).value || '';
  const pub = t => SP.pubLines(t).split(/\n+/).map(x => x.trim()).filter(Boolean);
  const desc = pub(f.description), compat = pub(f.compat).join(' · '), c = catsOf(p)[0], imgs = (f.images || []).filter(u => /^https:\/\//.test(String(u || ''))).slice(0, 4);
  const about = one(desc.join(' · ') || specs.slice(0, 5).map(r => r.label + ': ' + r.value).join(' · ') || p.name, 155);
  const near = (c ? BYCAT[c.id] || [] : []).filter(x => x.id !== p.id), at = near.findIndex(x => String(x.id) > String(p.id)), rel = near.slice(Math.max(0, at)).concat(near.slice(0, Math.max(0, at))).slice(0, 8);
  const ld = Object.assign({ '@context': 'https://schema.org', '@type': 'Product', name: p.name, description: about, image: imgs.length ? imgs : undefined, url: SITE + 'p/' + safe(p.id) + '.html', sku: String(f.barcode || p.id), category: c ? c.name : undefined }, brand ? { brand: { '@type': 'Brand', name: brand } } : {});
  return { head: (isHid(p) ? '<meta name="robots" content="noindex">' : '') + '<meta name="description" content="' + esc(about) + '"><script type="application/ld+json" id="ld">' + J(ld) + '</script>',
    body: (desc.length ? '<section><h2>الوصف</h2>' + desc.slice(0, 14).map(t => '<p>' + esc(t) + '</p>').join('') + '</section>' : '') +
      (specs.length ? '<section><h2>المواصفات</h2><table>' + specs.map(r => '<tr><th>' + esc(r.label) + '</th><td>' + esc(r.value) + '</td></tr>').join('') + '</table></section>' : '') +
      (compat ? '<section><h2>التوافق</h2><p>' + esc(compat) + '</p></section>' : '') +
      (rel.length ? '<nav aria-label="منتجات من القسم نفسه"><h2>منتجات من القسم نفسه</h2><ul>' + rel.map(x => '<li><a href="' + safe(x.id) + '.html">' + esc(x.name) + '</a></li>').join('') + '</ul></nav>' : '') };
}
function page(p) {
  if (!(Array.isArray(p.images) ? p.images : []).some(u => /^https:\/\//.test(String(u || '')))) noImg.push(String(p.name || p.id));   /* (🐞 A1388) */
  const id = String(p.id), name = String(p.name || 'منتج').trim(), imgs = (Array.isArray(p.images) ? p.images : []).filter(u => /^https:\/\//.test(String(u || '')));
  const img = light(id, (p.__pkg && imgs.find(u => MP.ours(u))) || imgs[0] || (SITE + 'gmt-icon-512.png'));   /* الباقة: صورة الموقع أوّلاً (صور القاعدة ممكن توقف) */
  const target = p.__pkg ? '../store.html#package=' + encodeURIComponent(p.__pkg) : '../store.html#product=' + encodeURIComponent(id), abs = SITE + 'p/' + safe(id) + '.html';
  const desc = (p.description ? String(p.description).replace(/\s+/g, ' ').slice(0, 150) + ' · ' : '') + 'متجر General Media Tech';
  /* الباقة: عرض مؤقّت ⇐ بتضلّ تحويل فوري وبلا فهرسة */
  if (p.__pkg) return pageHead(name, img, abs, desc, '<meta http-equiv="refresh" content="0;url=' + esc(target) + '"><meta name="robots" content="noindex">\n' +
    '<script>location.replace(' + JSON.stringify(target) + ');</script></head>\n' +
    '<body style="font-family:Tahoma,sans-serif;text-align:center;padding:40px"><a href="' + esc(target) + '">' + esc(name) + '</a></body></html>\n');
  const R = rich(p), cs = catsOf(p), c = cs[0], top = c && c.parent_id ? cat(c.parent_id) : null, crumbs = [top, c].filter(Boolean);
  return pageHead(name, img, abs, desc, '<link rel="canonical" href="' + esc(abs) + '">\n' +
    '<script>if(/[?&]s=1/.test(location.search))location.replace(' + JSON.stringify(target) + ');</script>\n' +
    '<script type="application/ld+json">' + J({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'المتجر', item: SITE + 'store.html' }].concat(crumbs.map((x, i) => ({ '@type': 'ListItem', position: i + 2, name: x.name, item: SITE + 'p/index.html#c-' + safe(x.id) })), [{ '@type': 'ListItem', position: crumbs.length + 2, name: name }]) }) + '</script>\n' +
    '<!--x-->' + R.head + '<!--/x-->\n<link rel="stylesheet" href="p.css"><script src="../gmt-config.js" defer></script><script src="p.js" defer></script></head>\n') +
    '<body data-id="' + esc(id) + '"' + (p.inv_id ? ' data-inv="' + esc(p.inv_id) + '"' : '') + (Array.isArray(p.options) && p.options.length ? ' data-opt="1"' : '') + '><header><a href="../store.html">General Media Tech</a></header><main>' +
    '<nav class="cr" aria-label="مسار التصفّح"><a href="index.html">كل المنتجات</a>' + crumbs.map(x => ' ‹ <a href="index.html#c-' + safe(x.id) + '">' + esc(x.name) + '</a>').join('') + '</nav>\n' +
    '<div class="top"><img src="' + esc(img) + '" alt="' + esc(name) + '" width="600" height="600"><div><h1>' + esc(name) + '</h1><p id="price" aria-live="polite"></p>' +
    '<a class="go" href="' + esc(target) + '">عرض المنتج في المتجر</a><p class="s">توصيل إلى جميع المحافظات السورية · <a href="../store.html#info">التوصيل والكفالة والإرجاع</a></p></div></div>\n' +
    '<!--x-->' + R.body + '<!--/x-->\n</main></body></html>\n';
}
/* فهرس كلّ المنتجات حسب القسم (روابط بيلحقها جوجل) + خريطة موقع المنتجات */
function indexPage(prods) {
  const tops = CATS.filter(c => !c.hidden && !c.parent_id), kids = t => CATS.filter(c => !c.hidden && String(c.parent_id) === String(t.id)), seen = new Set();
  const list = c => { const L = BYCAT[c.id] || []; L.forEach(p => seen.add(p.id)); return L.length ? '<ul>' + L.map(p => '<li><a href="' + safe(p.id) + '.html">' + esc(p.name) + '</a></li>').join('') + '</ul>' : ''; };
  const body = tops.map(t => { const own = list(t), k = kids(t).map(c => { const l = list(c); return l ? '<h3 id="c-' + safe(c.id) + '">' + esc(c.name) + '</h3>' + l : ''; }).join(''); return own || k ? '<section><h2 id="c-' + safe(t.id) + '">' + esc(t.name) + '</h2>' + own + k + '</section>' : ''; }).join('\n');
  const rest = prods.filter(p => !p.__pkg && !seen.has(p.id) && !isHid(p));
  return '<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">\n<title>جميع المنتجات — General Media Tech</title>\n' +
    '<meta name="description" content="جميع منتجات متجر General Media Tech في سورية: كاميرات وعدسات وإضاءة ومايكات وترايبودات ودرونات وملحقاتها، مرتّبةً حسب القسم."><link rel="canonical" href="' + SITE + 'p/index.html"><link rel="stylesheet" href="p.css"></head>\n' +
    '<body><header><a href="../store.html">General Media Tech</a></header><main class="idx"><h1>جميع المنتجات</h1>\n' + body + (rest.length ? '<section><h2>منتجات أخرى</h2><ul>' + rest.map(p => '<li><a href="' + safe(p.id) + '.html">' + esc(p.name) + '</a></li>').join('') + '</ul></section>' : '') + '\n</main></body></html>\n';
}
const siteMap = prods => '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + ['p/index.html'].concat(prods.filter(p => !p.__pkg && !isHid(p)).map(p => 'p/' + safe(p.id) + '.html')).map(u => '  <url><loc>' + SITE + u + '</loc></url>').join('\n') + '\n</urlset>\n';
/* سجلّ المتجر الكامل (وصف ومواصفات) بنفس المفتاح العامّ اللي بيقرا فيه المتجر. ما انقرا ⇐ الصفحات بتطلع بلا وصف، وبينقال */
async function loadFull() {
  const W = { addEventListener() {}, localStorage: { getItem: () => null, setItem() {} }, location: { hostname: 'x', pathname: '/', href: 'https://x/' }, document: { addEventListener() {}, querySelector: () => null, querySelectorAll: () => [], createElement: () => ({ style: {} }), head: { appendChild() {} } } }; W.window = W;
  new Function('window', 'globalThis', 'localStorage', 'location', 'document', fs.readFileSync(path.join(ROOT, 'gmt-config.js'), 'utf8'))(W, W, W.localStorage, W.location, W.document);
  const d = W.GMT_DB.STORE, r = await fetch(d.url + '/rest/v1/gmt_store?id=eq.1&select=products', { headers: { apikey: d.key, Authorization: 'Bearer ' + d.key } }); if (!r.ok) throw new Error('HTTP ' + r.status);
  return new Map((((await r.json())[0] || {}).products || []).map(p => [String(p.id), p]));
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
  CATS = Array.isArray(src.categories) ? src.categories : []; prods.forEach(p => catsOf(p).forEach(c => { (BYCAT[c.id] = BYCAT[c.id] || []).push(p); }));
  if (!CHECK && !PKG_ONLY) { try { FULL = await loadFull(); } catch (e) { if (!ARGS[0]) throw new Error('سجلّ المتجر ما انقرا (' + e.message + ') — ما منكتب صفحات بلا وصف فوق صفحات كاملة'); } }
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
      if (!fs.existsSync(f)) bad.push('بلا صفحة: ' + p.name); else if (strip(fs.readFileSync(f, 'utf8')) !== strip(page(p))) bad.push('صفحة قديمة: ' + p.name); }
    const extra = fs.existsSync(OUT) ? fs.readdirSync(OUT).filter(f => /\.html$/.test(f) && f !== 'index.html' && !want.has(f)) : [];
    extra.forEach(f => bad.push('صفحة لمنتج انشال: ' + f));
    console.log(JSON.stringify({ n: prods.length, bad: bad.length, sample: bad.slice(0, 6) })); process.exit(bad.length ? 1 : 0);
  }
  fs.mkdirSync(OUT, { recursive: true });
  const ids = [], keep = new Set(['index.html']); let made = 0, same = 0;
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
  if (!PKG_ONLY) { fs.writeFileSync(path.join(OUT, 'index.html'), indexPage(prods)); fs.writeFileSync(path.join(ROOT, 'sitemap-products.xml'), siteMap(prods)); }
  if (noImg.length) console.log('⚠️ (A1388) ' + noImg.length + ' منتج رابطه بيطلع بشعار المتجر لأنّه بلا صورة بالنسخة الخفيفة (home.json) — إذا ضفت صوره هلّق: gmt_catalog_sync ثمّ home_publish.sql ثمّ شغّلني كمان مرّة: ' + noImg.slice(0, 8).join('، '));
  console.log('صفحات المشاركة: ' + ids.length + ' (جديد/متغيّر ' + made + ' · نفسه ' + same + ' · انحذف ' + gone + ') · صور خفيفة ' + usedImg.size);
})().catch(e => { console.error(e); process.exit(1); });
