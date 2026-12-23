// (STO-F93) البحث ما بيعيد حساب كلّ المنتجات مع كلّ حرف: بحث واحد بعد توقّف الكتابة · نفس النصّ المحضَّر لنفس المنتج · تعديل المنتج بيبيّن فوراً · المسح بيلغي البحث المعلّق
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; }; const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  await H.seed(); const L = []; for (let i = 0; i < 300; i++) L.push({ id: 'p' + i, name: (i % 3 ? 'Canon EF ' + (20 + i) + 'mm' : 'إضاءة ليد ' + i), price: 30, stock: 5, images: [H.BASE + 'logo.jpg'], category_id: 'c1', options: i === 1 ? [{ name: 'القطر', values: [{ name: 'خيار زمردي', price: 5 }] }] : undefined });
  await H.call('/rest/v1/gmt_store', [{ id: 1, updated_at: '2026-10-31T10:00:00Z', categories: [{ id: 'c1', name: 'العدسات', order: 1 }], products: L }]);
  const { browser, pg, errs } = await H.open('store.html', { w: 390, h: 844, mobile: true, wait: 6500 });
  const n = () => pg.evaluate(() => document.querySelectorAll('#search-results-section [data-sr-id]').length);
  await pg.evaluate(() => { window.__n = 0; const f = window.performSearch; window.performSearch = function (q) { window.__n++; return f(q); }; });
  const typ = w => pg.evaluate(async w => { const i = document.getElementById('search-input'); for (const x of w) { i.value = x; i.dispatchEvent(new Event('input', { bubbles: true })); await new Promise(r => setTimeout(r, 40)); } }, w);
  await typ(['c', 'ca', 'can', 'cano', 'canon']); await sleep(700); ok(await pg.evaluate(() => window.__n) === 1, 'خمس أحرف سريعة ⇒ بحث واحد: ' + await pg.evaluate(() => window.__n)); ok(await n() === 200, 'النتائج كاملة: ' + await n());
  ok(await pg.evaluate(() => { const p = store.products[4], a = _srBase(p); performSearch('24'); return _srBase(p) === a; }), 'نفس المنتج ⇐ نفس النصّ المحضَّر (ما بينحسب من جديد)');
  ok(await pg.evaluate(() => { const p = store.products[4]; p.name = 'اسم جديد زبرجد'; performSearch('زبرجد'); return document.querySelectorAll('#search-results-section [data-sr-id]').length === 1; }), 'اسم المنتج تغيّر ⇒ البحث بيلاقيه بالاسم الجديد فوراً');
  ok(await pg.evaluate(() => { performSearch('زمردي'); const c = document.querySelector('#search-results-section [data-sr-id]'); return !!c && c.dataset.srVariant === 'خيار زمردي'; }), 'البحث باسم خيار بيفتح الخيار نفسه');
  await typ(['canon', '']); await sleep(500); ok(await n() === 0, 'المسح بيلغي البحث المعلّق (ما بترجع النتائج لحالها)');
  await typ(['canon']); await pg.evaluate(() => closeSearch()); await sleep(500); ok(await n() === 0, 'إغلاق البحث كمان');
  const real = errs.filter(e => !/status of|Failed to load|favicon/.test(e)); ok(!real.length, 'لا أخطاء JS ' + real.slice(0, 2)); await browser.close();
  console.log(fails ? '✘ ' + fails : '✅ ' + pass); process.exit(fails ? 1 : 0);
})();
