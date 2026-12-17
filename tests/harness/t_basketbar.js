// (LNS-D05 ب) شريط سلّة المسح: أدمن فقط · ضربة سكانر سريعة تنضاف · النافذة data-gmt-modal · ± وتراجع وتفريغ
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  const prods = await (await fetch(H.M + '/rest/v1/products?select=id,name,barcode&barcode=not.is.null&limit=3')).json();
  const P = prods.filter(p => p.barcode && String(p.barcode).length >= 4)[0];
  if (!P) { console.log('  ✘ ما في منتج بباركود بالـseed'); process.exit(1); }
  const a = await H.open('home.html', { init: H.ADMIN_INIT + ";try{localStorage.removeItem('gmt_basket_v1')}catch(e){}", w: 1366, h: 900, mobile: false, wait: 4500 });
  const pg = a.pg;
  await pg.waitForFunction(() => !!document.getElementById('gmt-basket-btn'), null, { timeout: 8000 }).catch(() => {});
  ok(await pg.evaluate(() => !!document.getElementById('gmt-basket-btn')), 'الأدمن: زرّ 🧺 موجود');
  await pg.waitForFunction(() => window.GMTBasketBar && true, null, { timeout: 3000 }).catch(() => {});
  /* ضربة سكانر سريعة: حروف متتالية بلا فاصل + Enter */
  await pg.evaluate(async code => { window.GMTBasket.setProducts([{ id: 'T1', name: 'منتج اختبار', barcode: code }]); for (const ch of code) { document.dispatchEvent(new KeyboardEvent('keydown', { key: ch, bubbles: true })); } document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); }, String(P.barcode));
  const n1 = await pg.evaluate(() => window.GMTBasket.count());
  ok(n1 === 1, 'ضربة سكانر ⇒ السلّة ' + n1);
  await pg.evaluate(() => document.getElementById('gmt-basket-btn').click());
  const m = await pg.evaluate(() => { const o = document.getElementById('gmt-basket-ov'); return { has: !!o, modal: o && o.getAttribute('data-gmt-modal'), rows: o ? o.querySelectorAll('[data-bb-row]').length : 0 }; });
  ok(m.has && m.modal === 'static' && m.rows === 1, 'النافذة data-gmt-modal وفيها صفّ: ' + JSON.stringify(m));
  /* 🏷️ ملصقات: يمرّر الباركود والكمّية لـGMTLabels.openSheet (طباعة فقط) */
  const lb = await pg.evaluate(async () => { window.GMTLabels = { openSheet: (rows, o) => { window.__lbl = rows; } }; document.querySelector('[data-bb-labels]').click(); await new Promise(r => setTimeout(r, 200)); return window.__lbl || null; });
  ok(lb && lb.length === 1 && lb[0].qty === 1 && lb[0].barcode, 'زرّ 🏷️ ملصقات ⇒ openSheet بالباركود والكمّية: ' + JSON.stringify(lb));
  await pg.evaluate(() => document.querySelector('[data-bb-inc]').click());
  ok(await pg.evaluate(() => window.GMTBasket.count()) === 2, '+ ⇒ ٢');
  await pg.evaluate(() => document.querySelector('[data-bb-dec]').click());
  ok(await pg.evaluate(() => window.GMTBasket.count()) === 1, '− ⇒ ١');
  await pg.evaluate(() => document.querySelector('[data-bb-del]').click());
  ok(await pg.evaluate(() => window.GMTBasket.count()) === 0, 'حذف ⇒ ٠ والنافذة تعرض «فاضية»');
  await pg.evaluate(() => document.querySelector('[data-bb-close]').click());
  ok(await pg.evaluate(() => !document.getElementById('gmt-basket-ov')), 'الإغلاق يشيل النافذة');
  /* الكتابة العادية ببقيّة الصفحة ما بتنلتقط */
  await pg.evaluate(() => { for (const ch of 'abcdef') document.dispatchEvent(new KeyboardEvent('keydown', { key: ch, bubbles: true })); });
  await pg.waitForTimeout(150);
  await pg.evaluate(() => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })));
  ok(await pg.evaluate(() => window.GMTBasket.count()) <= 1, 'ما في إضافة من كتابة عادية بلا منتج مطابق');
  await a.browser.close();
  /* غير الأدمن: لا زرّ */
  const s = await H.open('home.html', { init: H.STAFF_INIT, w: 1366, h: 900, mobile: false, wait: 4500 });
  ok(await s.pg.evaluate(() => !document.getElementById('gmt-basket-btn')), 'الموظّف: ما في زرّ سلّة');
  await s.browser.close();
  console.log(fails ? 'FAIL ' + fails : 'ALL PASS (' + pass + ')'); process.exit(fails ? 1 : 0);
})();
