// SALES-D03/D02/F02 (seq A1405): سجلّ المبيعات بيقرا الأوردرات المشحونة + فجوات للموازنة + إكسل/طباعة
const H = require('./h.js');
let fails = 0;
const real = e => e.filter(x => !/Failed to load resource.*(400|404)/.test(x));
const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) fails++; };
(async () => {
  const { prods } = await H.seed();
  const [pA, pB] = prods;
  const now = new Date(), iso = d => d.toISOString(), d0 = iso(now);
  await H.call('/rest/v1/products?id=eq.' + pA.id, { price: 100, cost_price: 60, net_cost: 90 }, 'PATCH');
  await H.call('/rest/v1/products?id=eq.' + pB.id, { price: 50, cost_price: 0, net_cost: 0 }, 'PATCH');
  await H.call('/rest/v1/inv_columns', [{ key_name: 'haleb', display_name: 'حلب', is_branch: true, include_in_total: true, show_table: true, sort_order: 2 }]);
  /* فاتورة نقطة بيع (بند A بسعر 80 < الحدّ 90) + كلفة يوم البيع 70 */
  await H.call('/rest/v1/invoices', [{ id: 'inv-1', inv_number: 'H-1', branch_key: 'haleb', branch_name: 'حلب', total: 80, sale_type: 'نقدي', customer_name: 'x', created_at: d0 }]);
  await H.call('/rest/v1/invoice_items', [{ invoice_id: 'inv-1', product_id: pA.id, product_name: pA.name, qty: 1, unit_price: 80, total: 80, cost_price: 70 }]);
  /* أوردرات: مكتمل (A+B بـ150) · مشحون (B) · مرتجع (يتجاهل) · معلّق (يتجاهل) · مربوط بفاتورة النقطة (يتجاهل) · قطعة مجهولة */
  const ord = (id, st, price, items, extra) => Object.assign({ id, status: st, price, branch: 'حلب', created_at: d0, shipped_at: d0, is_deleted: false, items_json: JSON.stringify(items) }, extra || {});
  await H.call('/rest/v1/gmt_orders', [
    ord(901, 'completed', 150, [{ name: pA.name, qty: 1 }, { name: pB.name, qty: 1 }]),
    ord(902, 'shipped', 50, [{ pid: pB.id, name: 'اسم قديم', qty: 1 }]),
    ord(903, 'returned', 999, [{ name: pA.name, qty: 1 }]),
    ord(904, 'pending', 999, [{ name: pA.name, qty: 1 }]),
    ord(905, 'completed', 80, [{ name: pA.name, qty: 1 }], { invoice_id: 'inv-1' }),
    ord(906, 'delivered', 20, [{ name: 'قطعة ما بنعرفها', qty: 2 }])
  ]);
  const o = await H.open('sales_log.html', { w: 390, h: 844, wait: 4500 });
  const kp = await o.pg.evaluate(() => document.querySelector('#kpis').innerText);
  ok(/300\.00/.test(kp), 'صافي المبيعات = 80 (نقطة) + 150 + 50 + 20 (أوردرات) = 300 ⇐ ' + kp.replace(/\s+/g, ' ').slice(0, 80));
  ok(/1 فاتورة · 3 أوردر/.test(kp), 'العدّ: ١ فاتورة · ٣ أوردر (المرتجع والمعلّق والمربوط برّا)');
  const prodTxt = await o.pg.evaluate(() => document.querySelector('#view').innerText);
  ok(prodTxt.includes(pA.name) && prodTxt.includes(pB.name), 'الأكثر مبيعاً فيه المنتجين');
  /* التوزيع: 150 على A(100) و B(50) ⇐ A=100 · B=50 ⇐ A الكلّي 80+100=180 */
  ok(/\$180\.00/.test(prodTxt), 'قيمة الأوردر انوزّعت حسب سعر المبيع (A = 80 + 100 = 180)');
  await o.pg.selectOption('#src', 'order');
  const k2 = await o.pg.evaluate(() => document.querySelector('#kpis').innerText);
  ok(/220\.00/.test(k2), 'فلتر «الأوردرات» = 220');
  await o.pg.selectOption('#src', 'pos');
  ok(/80\.00/.test(await o.pg.evaluate(() => document.querySelector('#kpis').innerText)), 'فلتر «نقطة البيع» = 80');
  await o.pg.selectOption('#src', 'all');
  await o.pg.click('.tab[data-t="gaps"]'); await new Promise(r => setTimeout(r, 300));
  const g = await o.pg.evaluate(() => document.querySelector('#view').innerText);
  ok(/تحت الحدّ الأدنى/.test(g), 'فجوة: بيع A بـ80 تحت الحدّ 90');
  ok(/بلا كلفة/.test(g) && g.includes(pB.name), 'فجوة: B بلا كلفة');
  ok(/ما انعرف المنتج/.test(g) && g.includes('قطعة ما بنعرفها'), 'فجوة: قطعة أوردر ما انعرفت');
  ok(await o.pg.evaluate(() => !!document.querySelector('[data-glt-csv]')), 'زرّ ⬇️ إكسل بالجدول');
  ok(await o.pg.evaluate(() => document.querySelectorAll('[data-glt-q]').length === 0), 'بحث واحد بس (ما في بحث تاني فوق الجدول)');
  ok(await o.pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), '٣٩٠px بلا تمرير أفقي');
  ok(!/NaN|undefined|Infinity/.test(await o.pg.evaluate(() => document.body.innerText)), 'ما في NaN/undefined');
  ok(real(o.errs).length === 0, 'بلا أخطاء JS ' + JSON.stringify(real(o.errs).slice(0, 3)));
  await o.browser.close();
  console.log(fails ? 'FAIL ' + fails : 'ALL PASS'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
