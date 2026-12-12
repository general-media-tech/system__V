#!/usr/bin/env node
/* (seq A1451 «نستفيد من هاي داخل الكرتونه حطها على المنتج الاساسي نفسه») صورة «📦 داخل الكرتونة» لمنتج: رأس المنتج + ملحقاته
   (نفس صفّ «داخل الكرتونة» بشبكة الباقة · نفس الخطّ والألوان) ⇐ img/p/s/inbox_<أوّل 8 من المعرّف>.jpg
   التشغيل: node tools/inbox_card.js <ملفّ.json>   — { "id": "...", "title": "داخل كرتونة YM-600SS", "items": [{ "name": "...", "img": "img/p/..." }] }
   الصور من المستودع فقط (مسار نسبي) · بعدها: صورة المنتج الأخيرة + image_meta k=contents (يدوياً أو من لوحة الصور) */
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..');
const cfg = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const data = f => { const p = path.join(ROOT, f), t = /\.png$/i.test(p) ? 'image/png' : /\.webp$/i.test(p) ? 'image/webp' : 'image/jpeg'; return 'data:' + t + ';base64,' + fs.readFileSync(p).toString('base64'); };
const font = f => 'data:font/woff2;base64,' + fs.readFileSync(path.join(ROOT, 'lib/fonts', f)).toString('base64');
(async () => {
  const n = cfg.items.length, W = 1200, cw = Math.min(260, (W - 120 - 20 * (n - 1)) / n);
  const html = `<!doctype html><html dir="rtl"><head><meta charset="utf-8"><style>
@font-face{font-family:C;src:url(${font('Cairo-var-arabic.woff2')}) format('woff2');unicode-range:U+0600-06FF,U+FE70-FEFF}
@font-face{font-family:C;src:url(${font('Cairo-var-latin.woff2')}) format('woff2')}
body{margin:0;font-family:C}#w{width:${W}px;padding:34px 60px 40px;box-sizing:border-box;background:radial-gradient(circle at 50% 30%,#fff,#f4f5f8 70%)}
.top{height:12px;background:#D5001C;margin:-34px -60px 26px}.br{font:800 17px C;letter-spacing:5px;color:#D5001C;direction:ltr;text-align:right}
h1{font:900 44px C;margin:6px 0 4px;color:#0d0e11}.sub{font:700 22px C;color:#4b5158;margin-bottom:26px}
.row{display:flex;gap:20px;justify-content:center;flex-wrap:wrap}.c{width:${cw}px;background:#fff;border-radius:22px;box-shadow:0 8px 24px rgba(15,20,30,.07);border:1.5px solid #e6e8ec;padding:14px 12px 12px;box-sizing:border-box;text-align:center}
.c div{height:${Math.round(cw * 0.85)}px;display:flex;align-items:center;justify-content:center}.c img{max-width:100%;max-height:100%;mix-blend-mode:multiply}
.c b{display:block;font:900 21px C;margin-top:10px;color:#0d0e11}</style></head><body><div id="w"><div class="top"></div>
<div class="br">GENERAL MEDIA TECH · IN THE BOX</div><h1>📦 ${esc(cfg.title)}</h1><div class="sub">${esc(cfg.sub || (n + ' قطع بالكرتونة — بتوصلك كاملة'))}</div>
<div class="row">${cfg.items.map(it => `<div class="c"><div><img src="${data(it.img)}"></div><b>${esc(it.name)}</b></div>`).join('')}</div></div></body></html>`;
  const b = await chromium.launch(), pg = await b.newPage({ viewport: { width: W, height: 800 }, deviceScaleFactor: 1 });
  await pg.setContent(html); await pg.evaluate(() => document.fonts.ready); await pg.waitForTimeout(200);
  const rel = 'img/p/s/inbox_' + String(cfg.id).slice(0, 8) + '.jpg', png = await pg.locator('#w').screenshot({ type: 'jpeg', quality: 90 });
  fs.writeFileSync(path.join(ROOT, rel), png); await b.close(); console.log('✔', rel);
})().catch(e => { console.error(e); process.exit(2); });
