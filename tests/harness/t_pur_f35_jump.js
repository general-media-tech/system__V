// (PUR-F35 ⑰ · B1913) تحذير قفزة السعر: بند معروف سعر شرائه تغيّر >٥٠٪ عن آخر شراء
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  await H.seed();
  const { browser, pg, errs } = await H.open('purchase.html', { init: H.ADMIN_INIT, w: 1100, h: 900, wait: 6000, mobile: false });
  const toasts = []; await pg.exposeFunction('__t', m => toasts.push(String(m)));
  await pg.evaluate(() => { const o = window.toast; window.toast = function (m) { try { window.__t(m); } catch (_) {} return o && o.apply(this, arguments); }; });
  await pg.evaluate(() => {
    prods.length = 0; prods.push({ id: 501, name: 'عدسة اختبار قفزة', barcode: '111', price: 10, wholesale_price: 8, net_cost: 5 }, { id: 502, name: 'حامل اختبار ثابت', barcode: '222', price: 10, wholesale_price: 8, net_cost: 5 });
    ships.length = 0; ships.push({ id: 9001, currency: 'USD', status: 'received', inv_date: '2026-11-01', inv_number: 'T1', items_snapshot: [{ id: 501, unit_price: 4 }, { id: 502, unit_price: 4 }] });
    exRows.length = 0; exRows.push({ name: 'عدسة اختبار قفزة', qty: 1, netCost: 9, price: 0 }, { name: 'حامل اختبار ثابت', qty: 1, netCost: 4.4, price: 0 });
    _exLast = null; window._exLast = null;
  });
  await pg.evaluate(() => importExcel()); await sleep(4500);
  ok(toasts.some(t => /💲/.test(t) && /عدسة اختبار قفزة/.test(t)), 'تحذير القفزة طلع للعدسة (4 ⇐ 9): ' + toasts.filter(t => /💲/.test(t)).join('|').slice(0, 120));
  ok(!toasts.some(t => /💲/.test(t) && /حامل اختبار ثابت/.test(t)), 'الحامل (4 ⇐ 4.4) ما انحذّر');
  const real = errs.filter(e => !/Failed to load resource/.test(e)); ok(!real.length, 'لا أخطاء JS: ' + JSON.stringify(real).slice(0, 200));
  await browser.close(); console.log(fails ? 'FAIL ' + fails : 'ALL PASS (' + pass + ')'); process.exit(fails ? 1 : 0);
})();
