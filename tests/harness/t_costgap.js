// رؤية المالك seq 2692 بند ١١ «كشف اختلاف التكلفة»: بطاقة بمراجعة الأسعار — كلفة مسجّلة بعيدة عن فواتير الشراء · قراءة فقط
const H = require('./h.js'); const R = require('../../gmt-pricereview.js');
let bad = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) bad++; };
(async () => {
  const row = (id, last, avg, min, max) => ({ product_id: String(id), buys: 2, last_cost: last, avg_cost: avg, min_cost: min === undefined ? last : min, max_cost: max === undefined ? last : max, last_at: '2026-11-01' });
  const g = R.costGaps([{ id: 1, name: 'أعلى', cost_price: 255 }, { id: 2, name: 'قريب', cost_price: 11 }, { id: 3, name: 'يوان', cost_price: 70 }, { id: 4, name: 'متباعد', cost_price: 3 }, { id: 5, name: 'بلا شراء', cost_price: 9 }, { id: 6, name: 'قريب من المتوسّط', cost_price: 5 }],
    [row(1, 106, 106), row(2, 10, 10), row(3, 10, 10), row(4, 3, 3, 2, 14), row(6, 3, 4.8)]);
  ok(g.map(x => x.name).join() === 'أعلى,يوان,متباعد', 'بينبّه بس على البعيد عن آخر فاتورة وعن المتوسّط + المتباعد: ' + g.map(x => x.name).join(' · '));
  ok(/يوان/.test(g.find(x => x.name === 'يوان').hint) && /متباعدة/.test(g.find(x => x.name === 'متباعد').hint), 'تلميح العملة وتباعد الأسعار');
  await H.seed();
  const [A, B] = await H.call('/rest/v1/products', [{ name: 'عدسة الكلفة', barcode: 'CG1', price: 300, cost_price: 255, haleb: 1 }, { name: 'منتج سليم', barcode: 'CG2', price: 20, cost_price: 10, haleb: 1 }]);
  await H.call('/rest/v1/v_product_avg_cost', [row(A.id, 106, 106), row(B.id, 10, 10)]);
  await H.call('/rest/v1/import_log', [{ inv_number: 'PO-CG-1', supplier: 'مدى', status: 'arrived', created_at: '2026-11-01T10:00:00Z', items_snapshot: [{ id: String(A.id), name: 'عدسة الكلفة', qty: 2, unit_price: 106 }] }]);
  for (const [w, h, mobile] of [[390, 844, true], [1366, 850, false]]) {
    const o = await H.open('مراجعة_الأسعار_والمشتريات.html', { init: H.ADMIN_INIT, w, h, mobile, wait: 6000 }), pg = o.pg;
    await pg.waitForSelector('[data-cg]', { timeout: 12000 }).catch(() => {});
    const t = await pg.evaluate(() => [...document.querySelectorAll('[data-cg]')].map(x => x.innerText));
    ok(t.length === 1 && /عدسة الكلفة/.test(t[0]) && /255\.00/.test(t[0]) && /106\.00/.test(t[0]), w + ': سطر واحد (المنتج السليم مو موجود) بالكلفة المسجّلة وآخر فاتورة');
    await pg.click('[data-cg-inv]'); await pg.waitForSelector('.gin-ov', { timeout: 8000 }).catch(() => {});
    await pg.waitForTimeout(900);
    ok(await pg.evaluate(() => /PO-CG-1/.test((document.querySelector('.gin-ov') || {}).textContent || '') || !!document.querySelector('.gin-ov [data-gin-tab]')), w + ': «📜 الفواتير» بتفتح فواتير المنتج');
    ok(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), w + ': بلا زحلقة عرضية');
    const js = o.errs.filter(e => !/Failed to|favicon|status of|ERR_/.test(e)); ok(!js.length, w + ': بلا أخطاء ' + js.slice(0, 1)); await o.browser.close();
  }
  const e = await H.open('مراجعة_الأسعار_والمشتريات.html', { init: H.STAFF_INIT, w: 1366, h: 850, mobile: false, wait: 6000 });
  ok(await e.pg.evaluate(() => !document.querySelector('[data-cg]') && !/كلفة مسجّلة غير/.test(document.body.innerText)), 'بلا وضع الأدمن ⇒ ما في بطاقة الكلفة');
  await e.browser.close();
  const d = await H.call('/__dump', undefined, 'GET');
  ok(Number(d.products.find(x => x.id === A.id).cost_price) === 255, 'ولا رقم تعدّل');
  console.log(bad ? `FAIL ${bad} / ${n}` : `ALL PASS (${n})`); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(String(e).slice(0, 600)); process.exit(2); });
