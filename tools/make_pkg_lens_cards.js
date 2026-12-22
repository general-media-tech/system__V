#!/usr/bin/env node
/* (seq B1618 · STO-D10) بطاقة «جوجل يشوف الباقة» — المالك حرفياً: «ما في داعي ترفع صوره البوستر الاول وارفع صوره البوستر
   الثاني للمنتجات مجمعه مع المواصفات مع البرومت».
   لكلّ باقة نشطة بطاقة ثابتة img/lens/k_<المعرّف>.jpg: صورة الشبكة (البوستر التاني) · الاسم · سعر الباقة مقابل مجموع القطع ·
   كلّ قطعة بسعرها لوحدها · سؤال المقارنة — وعدسة جوجل بتقرا الصورة والنصّ اللي فيها.
   img/lens/pkg_index.json = بصمة كلّ باقة (الاسم · السعر · الصورة · القطع) ⇐ إذا تغيّرت الباقة بعد التوليد المتجر بيرجع لسؤال جوجل النصّي.
   التشغيل: node tools/make_pkg_lens_cards.js [p/packages.json]   (المصدر: نسخة الباقات العامّة — tools/make_pkg_snapshot.py) */
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..'), OUT = path.join(ROOT, 'img', 'lens'), SITE = 'https://general-media-tech.github.io/system__V/';
const hash = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36); };
const safe = id => String(id).replace(/[^A-Za-z0-9_-]/g, '_');
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const du = f => 'data:' + (/\.png$/i.test(f) ? 'image/png' : /\.webp$/i.test(f) ? 'image/webp' : /\.woff2$/.test(f) ? 'font/woff2' : 'image/jpeg') + ';base64,' + fs.readFileSync(f).toString('base64');
const local = u => { u = String(u || ''); if (u.indexOf(SITE) !== 0) return ''; const f = path.join(ROOT, decodeURIComponent(u.slice(SITE.length).split('?')[0])); return fs.existsSync(f) ? f : ''; };
const imgsOf = o => { let a = o.images; try { if (typeof a === 'string') a = JSON.parse(a); } catch (_) { a = []; } a = Array.isArray(a) ? a.slice() : []; if (o.image_url && a.indexOf(o.image_url) === -1) a.unshift(o.image_url); return a.filter(Boolean); };
/* البوستر التاني = صورة الشبكة (المنتجات مجمّعة) — إذا ما في غير صورة وحدة بتنستعمل هي */
const gridOf = imgs => imgs.find(u => /pkg_grid_|\/grid_|pkg_content_creator/.test(u)) || imgs[1] || imgs[0] || '';
/* نفس الدالّة بالمتجر (store.html · _pkgLensKey) */
const keyOf = (name, price, grid, items) => hash([String(name || ''), String(Math.round(Number(price) || 0)), String(grid || ''), items.map(x => String(x.id) + 'x' + (Number(x.qty) || 1)).join(',')].join('§'));

(async () => {
  const src = JSON.parse(fs.readFileSync(process.argv[2] || path.join(ROOT, 'p', 'packages.json'), 'utf8'));
  const prodById = {}; (src.products || []).forEach(p => { prodById[String(p.id)] = p; });
  const now = new Date().toISOString();
  const offers = (src.offers || []).filter(o => o.is_active !== false && !(o.ends_at && o.ends_at < now) && (o.targets || {}).store !== false);
  fs.mkdirSync(OUT, { recursive: true });
  const idxFile = path.join(OUT, 'pkg_index.json'); const old = fs.existsSync(idxFile) ? (JSON.parse(fs.readFileSync(idxFile, 'utf8')).items || {}) : {};
  const items = {}; let made = 0, kept = 0, skipped = 0;
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 720, height: 900 } });
  const font = `@font-face{font-family:Cairo;src:url(${du(path.join(ROOT, 'lib/fonts/Cairo-var-arabic.woff2'))}) format('woff2')}`;
  for (const o of offers) {
    const id = String(o.id), its = (o.products || []).map(x => { const q = prodById[String(x.id)] || {}; return { id: String(x.id), name: x.name || q.name || '', qty: Number(x.qty) || 1, price: Number(q.price) > 0 ? Number(q.price) : (Number(x.price) || 0) /* (CAT-F01) سعر اليوم أوّلاً */ }; }).filter(x => x.name);
    const grid = gridOf(imgsOf(o)), gf = local(grid), price = Number(o.offer_price) || 0;
    if (!gf || !its.length || !(price > 0)) { skipped++; continue; }
    const k = keyOf(o.name, price, grid, its), file = path.join(OUT, 'k_' + safe(id) + '.jpg');
    if (old[id] === k && fs.existsSync(file)) { items[id] = k; kept++; continue; }
    const sum = Math.round(its.reduce((s, x) => s + x.price * x.qty, 0)), all = its.every(x => x.price > 0);
    const rows = its.map(x => `<tr><td>${esc(x.name)}${x.qty > 1 ? ' ×' + x.qty : ''}</td><td>${x.price > 0 ? Math.round(x.price) + '$' : ''}</td></tr>`).join('');
    const html = `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><style>${font}*{box-sizing:border-box;margin:0}body{width:720px;background:#fff;font-family:Cairo,Tahoma,sans-serif;color:#111}
      .im{width:720px;height:600px;display:flex;align-items:center;justify-content:center;background:#fff}.im img{max-width:700px;max-height:590px;object-fit:contain}
      .tx{padding:14px 28px 24px}h1{font-size:30px;font-weight:900;line-height:1.4;margin-bottom:6px}.pr{font-size:24px;font-weight:900;color:#D5001C;margin-bottom:10px}.pr s{color:#777;font-weight:700;font-size:20px;margin-inline-start:8px}
      h2{font-size:21px;font-weight:800;margin:6px 0 6px}table{width:100%;border-collapse:collapse;font-size:19px}td{padding:7px 10px;border-bottom:1px solid #e7e9ec}td:last-child{font-weight:800;white-space:nowrap;text-align:left;width:90px}
      .q{margin-top:14px;padding:12px 14px;border-radius:12px;background:#f1f5ff;font-size:20px;font-weight:800;line-height:1.6}.f{margin-top:14px;font-size:15px;color:#D5001C;font-weight:800;letter-spacing:3px;direction:ltr;text-align:left}</style></head><body>
      <div class="im"><img src="${du(gf)}"></div><div class="tx"><h1>${esc(o.name)}</h1>
      <div class="pr">سعر الباقة ${Math.round(price)}$${all && sum > price ? `<s>${sum}$ للقطع منفردة</s>` : ''}</div>
      <h2>القطع (${its.length})</h2><table>${rows}</table>
      <div class="q">كم سعر كلّ قطعة من هذه القطع إذا اشتريتها لوحدها؟ وهل سعر الباقة ${Math.round(price)}$ أوفر من شرائها منفردة؟</div>
      <div class="f">GENERAL MEDIA TECH</div></div></body></html>`;
    await pg.setContent(html, { waitUntil: 'load' }); await pg.evaluate(() => document.fonts.ready);
    await pg.screenshot({ path: file, type: 'jpeg', quality: 80, fullPage: true }); items[id] = k; made++;
  }
  await b.close();
  for (const f of fs.readdirSync(OUT)) if (/^k_.*\.jpg$/.test(f) && !Object.keys(items).some(id => 'k_' + safe(id) + '.jpg' === f)) fs.unlinkSync(path.join(OUT, f));   // بطاقة باقة انتهت
  fs.writeFileSync(idxFile, JSON.stringify({ v: 1, built: new Date().toISOString(), items }));
  console.log(`بطاقات الباقات: ${made} جديدة · ${kept} بلا تغيير · ${skipped} بلا صورة شبكة محلّية`);
})().catch(e => { console.error(e); process.exit(1); });
