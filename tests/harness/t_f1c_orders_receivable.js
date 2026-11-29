// (المركز المالي F1ج · المالك seq A1196 «حاليا السيولة صفر … عم نستنى اوردرات الشحن لتحصيلها» · A1207 «كمّل خططك»)
//  أوردرات الشحن المشحونة/الواصلة غير المحصَّلة ⇐ «إلي عند شركة الشحن» بتبويب الديون + «المعلّق عند شركات الشحن» بالمراد تحصيله
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  await H.call('/rest/v1/gmt_orders', [
    { id: 7001, status: 'shipped', price: 100, collect_amount: 87, shipping_company: 'الحضارة', serial_code: 'ORD-7001', name: 'زبون أوّل', created_at: '2026-11-27T10:00:00Z' },
    { id: 7002, status: 'delivered', price: 3000, shipping_company: 'المفتي', serial_code: 'ORD-7002', transfer_state: 'asked', created_at: '2026-11-24T10:00:00Z' },
    { id: 7003, status: 'completed', price: 500, shipping_company: 'الحضارة', serial_code: 'ORD-7003', created_at: '2026-11-20T10:00:00Z' },
    { id: 7004, status: 'shipped', price: 40, shipping_company: 'الحضارة', serial_code: 'ORD-7004', is_deleted: true, created_at: '2026-11-21T10:00:00Z' }]);
  const { browser, pg, errs } = await H.open('admin_pos.html', { init: H.ADMIN_INIT, w: 390, h: 844, mobile: true, wait: 6000 });
  /* (seq A1235 «المفتي ليش حاطط إنّو إلي عنده بالدين … هاد أوردر ما لازم ينحطّ هيك») أوردرات الزباين بالطريق مو ديون ⇐ ما بتطلع بتبويب الديون */
  await pg.evaluate(() => switchTab('debts')); await pg.waitForTimeout(700);
  const rows = await pg.evaluate(() => document.querySelectorAll('[data-debt-src="order"]').length);
  const tot = await pg.evaluate(() => (document.querySelector('[data-gd-tot-owed]') || {}).textContent || '');
  ok(rows === 0 && !/3087/.test(tot), 'تبويب الديون: ولا أوردر (المفتي/سات مو مديونين — أوردرات زباين بالطريق): ' + rows + ' · ' + tot);
  await pg.evaluate(() => switchTab('accounting')); await pg.waitForTimeout(700);
  /* (ACC-D13 · seq A1232) بطاقة «🛡️ احتياط المرتجعات» بالمحاسبة */
  { const rv = await pg.evaluate(() => { const c = document.querySelector('[data-acc-reserve]'); return c ? c.innerText.replace(/\s+/g, ' ') : ''; }); ok(/احتياط المرتجعات/.test(rv) && /زيادة/.test(rv), '(ACC-D13) بطاقة «🛡️ احتياط المرتجعات» ظاهرة: ' + rv.slice(0, 90)); }
  const acc = await pg.evaluate(() => document.getElementById('app-content').innerText);
  ok(/3,?087/.test(acc), 'المحاسبة: «المعلّق عند شركات الشحن» = 3087 (المراد تحصيله · بلا المحذوف)');
  // (A1213 ب٦ · ب٨) بطاقة المعلّق ⇐ رابط لتبويب الديون مفلتر · الكاش الفعلي الرقم الوحيد الكبير والدفتري منطوي
  const card = await pg.evaluate(() => ({ live: !!document.querySelector('[data-live-cash]'), bookClosed: (document.querySelector('[data-book-balance]') || {}).open === false, finIn: !!document.querySelector('[data-fin-in]') && document.querySelector('[data-fin-in]').offsetParent !== null }));
  ok(card.live && card.bookClosed && card.finIn, '(ب٨) «💵 الكاش الفعلي» فوق · «📚 الدفتري» منطوي · «💵 دخل مال» ظاهر: ' + JSON.stringify(card));
  ok(/orders\.html\?stmt=1/.test(await pg.evaluate(() => document.querySelector('[data-acc-ship-pending]').getAttribute('onclick'))), '(A1235) بطاقة «🚚 معلّق عند شركات الشحن» ⇐ «📑 كشف شركات الشحن» بالأوردرات (مو الديون)');
  const real = errs.filter(e => !/status of (400|401|404|406|503)|Failed to load resource|favicon/.test(e));
  ok(!real.length, 'لا أخطاء JS ' + real.slice(0, 2).join(' / '));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
