// (POS-D09c) حفظ مصدر الزبون تلقائياً: جديد · قديم فارغ · قيمة قديمة محفوظة · بلا مصدر.
const H = require('./h.js');
let fails = 0, pass = 0;
const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const getCust = async phone => {
  const rows = await H.call('/rest/v1/gmt_customers?phone=eq.' + encodeURIComponent(phone) + '&select=*', undefined, 'GET');
  return Array.isArray(rows) ? rows[0] || null : null;
};
(async () => {
  await H.seed();
  const o = await H.open('pos.html', { w: 390, h: 844, wait: 6500 });
  const pg = o.pg;

  // عميل جديد: المصدر يؤخذ من مكان الإضافة ولا يظهر سؤال مصدر.
  let r = await pg.evaluate(() => GMTCust.reconcile({ phone: '٠٩٣٣١١١٢٢٢', name: 'مصدر جديد' }, { source: 'pos' }));
  let c = await getCust('0933111222');
  ok(r.created && c && c.source === 'pos', 'عميل جديد: body.source من وسم نقطة البيع');

  // عميل سابق بمصدر فارغ: يُملأ بلا سؤال.
  await H.call('/rest/v1/gmt_customers', [{ phone: '0933111223', name: 'مصدر فارغ', source: null, branch_key: 'haleb' }]);
  r = await pg.evaluate(() => GMTCust.reconcile({ phone: '0933111223', name: 'مصدر فارغ' }, { source: 'orders' }));
  c = await getCust('0933111223');
  ok(r.ok && !r.cancel && r.saved.includes('source') && c.source === 'orders', 'المصدر الفارغ يُملأ من المنادي بلا سؤال');

  // store_signup قيمة بيانات سابقة لا تُستبدل بمصدر نقطة البيع.
  await H.call('/rest/v1/gmt_customers', [{ phone: '0933111224', name: 'تسجيل متجر', source: 'store_signup', branch_key: 'haleb' }]);
  r = await pg.evaluate(() => GMTCust.reconcile({ phone: '0933111224', name: 'تسجيل متجر' }, { source: 'pos' }));
  c = await getCust('0933111224');
  ok(r.ok && !r.saved.includes('source') && c.source === 'store_signup', 'store_signup المحفوظ لا يُستبدل ولا يُسأل عنه');

  // المصدر الصريح الموثّق يتقدّم على وسم المنادي.
  r = await pg.evaluate(() => GMTCust.reconcile({ phone: '٠٩٣٣١١١٢٢٥', name: 'مصدر صريح', cust_source: 'warranty' }, { source: 'pos' }));
  c = await getCust('0933111225');
  ok(r.created && c && c.source === 'warranty', 'cust_source الصريح له الأولوية على opts.source');

  // غياب الوسم لا يضيف حقلاً/قيمة مصدر.
  r = await pg.evaluate(() => GMTCust.reconcile({ phone: '٠٩٣٣١١١٢٢٦', name: 'بلا مصدر' }));
  c = await getCust('0933111226');
  ok(r.created && c && (c.source == null || c.source === ''), 'بلا مصدر: body لا يحتوي source');

  // عمود غير متاح: الاحتياطي الأدنى لا يرسل source ولا يُسقط إنشاء العميل.
  await H.call('/__opts', { reject_cols: ['source'] });
  r = await pg.evaluate(() => GMTCust.reconcile({ phone: '٠٩٣٣١١١٢٢٧', name: 'احتياطي مصدر' }, { source: 'pos' }));
  c = await getCust('0933111227');
  ok(r.created && c && c.name === 'احتياطي مصدر' && (c.source == null || c.source === ''), 'احتياطي insertRow يتجاهل source ويحفظ بيانات العميل الأساسية');

  const real = (o.errs || []).filter(e => !/status of (400|401|404|406)|Failed to load resource/.test(e));
  ok(!real.length, 'لا أخطاء JavaScript: ' + real.slice(0, 2).join(' | '));
  await o.browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`);
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
