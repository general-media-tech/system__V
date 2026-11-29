#!/usr/bin/env node
/* tools/store_sync.js — (seq A1173 · درس PB-A19) تعديل سعر/اسم منتج من قاعدة البيانات مباشرةً (SQL) لا يصل للمتجر:
   مزامنة المتجر تعيش بالصفحة (GMTStoreSync.queuePrice/queueName). هذه الأداة تقرأ السعر والاسم الحاليّين من القاعدة الرئيسية
   لمعرّفات المنتجات وتمرّرها بنفس وحدة النظام (نفس قواعد العائلات والخيارات وشرط التزامن) — لا منطق موازٍ.
   الاستعمال: (python3 -m http.server 8765 --bind 127.0.0.1 &) ; node tools/store_sync.js <product_id> [<product_id> ...] [--names] */
const fs = require('fs'), path = require('path'); const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..'), args = process.argv.slice(2), names = args.includes('--names'), ids = args.filter(a => !a.startsWith('--'));
function cfg() { const t = fs.readFileSync(path.join(ROOT, 'gmt-config.js'), 'utf8'), b = t.slice(t.indexOf('MAIN:'), t.indexOf('MAIN:') + 900); return { url: /url\s*:\s*'([^']+)'/.exec(b)[1], key: /key\s*:\s*'([^']+)'/.exec(b)[1] }; }
(async () => {
  if (!ids.length) { console.log('أعطِ معرّف منتج واحد على الأقلّ'); process.exit(1); }
  const { url, key } = cfg();
  const rows = await (await fetch(url + '/rest/v1/products?select=id,name,price&id=in.(' + ids.join(',') + ')', { headers: { apikey: key, Authorization: 'Bearer ' + key } })).json();
  const b = await chromium.launch(), pg = await b.newPage();
  await pg.goto('http://127.0.0.1:8765/robots.txt').catch(() => {});
  await pg.addScriptTag({ url: 'http://127.0.0.1:8765/gmt-config.js' });
  await pg.addScriptTag({ url: 'http://127.0.0.1:8765/gmt-store-sync.js?t=' + Date.now() });
  const r = await pg.evaluate(async ({ rows, names }) => { rows.forEach(p => { GMTStoreSync.queuePrice(p.id, Number(p.price) || 0); if (names) GMTStoreSync.queueName(p.id, p.name); });
    const res = await GMTStoreSync.flushPrices(); return JSON.stringify({ changed: !!(res && res.changed), touched: res && res.touched }); }, { rows, names });
  console.log(r); await b.close();
})().catch(e => { console.error(e); process.exit(2); });
