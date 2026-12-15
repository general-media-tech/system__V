// (A1916 «محسوبة بالشريط وما بتظهر بالتبويب») شريط «لازم نستلم» بيعدّ حسب فلتر الفرع — نفس عدد القائمة تحت
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  await H.call('/rest/v1/import_log', [1, 2, 3, 4].map(i => ({ inv_number: 'PO-' + i, inv_type: 'instant', status: 'transit', supplier: 'مورد ' + i, dest_branch: i < 3 ? 'daraa' : 'haleb', total_amount: 100, currency: 'USD', inv_date: '2026-12-10', items_snapshot: [{ name: 'x', qty: 1 }] })));
  const { browser, pg, errs } = await H.open('orders.html', { w: 390, h: 844, wait: 5000, init: H.ADMIN_INIT });
  const strip = () => pg.evaluate(() => { const m = document.body.innerText.match(/(\d+)\s*فاتورة شراء لسّا ما انشحنت/); return m ? +m[1] : 0; });
  ok(await strip() === 4, 'كلّ الفروع ⇒ الشريط 4');
  await pg.evaluate(() => { const f = document.getElementById('filter-branch'); f.value = 'حلب'; f.dispatchEvent(new Event('change', { bubbles: true })); });
  await pg.waitForTimeout(800);
  const s2 = await strip();
  await pg.evaluate(() => switchTab('inbound')); await pg.waitForTimeout(2000);
  const list = await pg.evaluate(() => document.querySelectorAll('#list-in-wait > *').length);
  ok(s2 === 2 && list === 2, 'فلتر «حلب» ⇒ الشريط ' + s2 + ' = القائمة ' + list + ' (2)');
  await pg.evaluate(() => { const f = document.getElementById('filter-branch'); f.value = 'درعا'; f.dispatchEvent(new Event('change', { bubbles: true })); }); await pg.waitForTimeout(800);
  ok(await strip() === 2, 'فلتر «درعا» ⇒ الشريط 2');
  const real = errs.filter(x => !/Failed to load|status of/.test(x)); ok(!real.length, 'لا أخطاء JS: ' + JSON.stringify(real.slice(0, 2)));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
