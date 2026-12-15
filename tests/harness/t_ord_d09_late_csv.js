// (ORD-D09b) «⬇️ تصدير» قائمة الطلبات المتأخّرة: CSV بـBOM + الرأس + السبب والأيام
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  const ago = d => new Date(Date.now() - d * 864e5).toISOString();
  await H.call('/rest/v1/gmt_orders', [{ name: 'زبون متأخر', phone: '0933000700', product: 'كاميرا', qty: 1, price: 50, collect_amount: 50, status: 'shipped', branch: 'حلب', address: 'دمشق', shipping_company: 'المفتي', tracking_number: '123456', shipped_at: ago(10), created_at: ago(12) },
    { name: 'زبون درعا', phone: '0933000701', product: 'عدسة', qty: 1, price: 40, collect_amount: 40, status: 'pending', branch: 'درعا', address: 'درعا', shipping_company: 'المفتي', created_at: ago(9) }]);
  const { browser, pg, errs } = await H.open('orders.html', { w: 390, h: 844, wait: 5000, init: H.ADMIN_INIT });
  const rows = await pg.evaluate(() => window.__lateRows);
  ok(rows && rows.length === 2 && rows.some(r => r.days >= 10 && /بالطريق/.test(r.reason)), 'الصفوف المخزّنة (2): ' + JSON.stringify(rows.map(r => r.name)));
  await pg.evaluate(() => { const f = document.getElementById('filter-branch'); f.value = 'درعا'; f.dispatchEvent(new Event('change', { bubbles: true })); }); await pg.waitForTimeout(800);
  ok((await pg.evaluate(() => window.__lateRows)).length === 2, 'فلتر الفرع «درعا» ⇒ المتابعة لسّا كلّ الأوردرات (2)');
  ok(await pg.evaluate(() => document.getElementById('late-list').innerText.includes('زبون متأخر')), 'قائمة المتابعة بتعرض أوردر حلب رغم فلتر درعا');
  const csv = await pg.evaluate(() => new Promise(res => { const oc = URL.createObjectURL; URL.createObjectURL = b => { b.arrayBuffer().then(ab => { const u = new Uint8Array(ab); res({ bom: u[0] === 0xEF && u[1] === 0xBB && u[2] === 0xBF, text: new TextDecoder().decode(ab) }); }); return 'data:,'; }; document.querySelector('[data-late-csv]').click(); setTimeout(() => res(null), 3000); }));
  ok(csv && csv.bom, 'CSV يبدأ بـBOM'); const T = csv ? csv.text : '';
  ok(/# كلّ الأوردرات/.test(T) && /"الأوردر","الزبون","الشركة"/.test(T), 'سطر الفلتر + الرأس');
  ok(/"زبون متأخر"/.test(T) && /بالطريق ولم يصل/.test(T) && /"123456"/.test(T) && !/0933000700/.test(T), 'السطر بالسبب ورقم التتبّع · بلا هاتف');
  const real = errs.filter(x => !/Failed to load|status of/.test(x)); ok(!real.length, 'لا أخطاء JS: ' + JSON.stringify(real.slice(0, 2)));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
