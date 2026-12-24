// (seq 2590) بروفة راس السنة: الساعة ١/١/٢٠٢٧ (المتصفّح والخادم سوا) وبيانات ك١ ٢٠٢٦ ⇒ الصفحات بتفتح بلا أخطاء · والأرقام والتواريخ على السنة الجديدة.
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const NOW = process.env.NY || '2027-01-01T09:00:00Z', U = () => require('crypto').randomUUID(), PAGE = process.env.PAGE;
const CLOCK = `(function(){var T=${Date.parse(NOW)},R=Date,s=R.now();var D=function(...a){if(!(this instanceof D))return new R(T+(R.now()-s)).toString();return a.length?Reflect.construct(R,a,new.target===D?D:new.target):Reflect.construct(R,[T+(R.now()-s)],new.target===D?D:new.target)};D.prototype=R.prototype;Object.setPrototypeOf(D,R);D.now=function(){return T+(R.now()-s)};D.parse=R.parse;D.UTC=R.UTC;R.prototype.constructor=D;window.Date=D;})();`;
const at = (d, h) => d + 'T' + (h || '10:00:00') + '+00:00';
(async () => {
  await H.seed(); await H.call('/__opts', { srv_now: NOW });
  const [P] = await H.call('/rest/v1/products', [{ name: 'كاميرا راس السنة', barcode: 'NY1', price: 100, wholesale_price: 80, net_cost: 70, cost_price: 50, haleb: 9, daraa: 5 }]);
  const inv = (d, total, br, o) => Object.assign({ id: U(), inv_number: '9' + total, branch_key: br || 'daraa', customer_name: 'زبون', total, paid_amount: total, remaining_amount: 0, payment_status: 'paid', sale_type: 'نقدي', created_at: d }, o);
  /* ٣١ ك١ الساعة ٢٢:٣٠ عالمي = ١ ك٢ ١:٣٠ بدمشق ⇒ السنة الجديدة */
  await H.call('/rest/v1/invoices', [inv(at('2026-12-15'), 100), inv(at('2026-12-31', '12:00:00'), 200), inv(at('2026-12-31', '22:30:00'), 40)]);
  await H.call('/rest/v1/import_log', [{ inv_number: 'IMP-2026-0099', inv_type: 'china', supplier: 'م', status: 'transit', inv_date: '2026-12-20', items_snapshot: [], total_amount: 10, created_at: at('2026-12-20') }]);
  await H.call('/rest/v1/gmt_orders', [{ id: 77, status: 'pending', name: 'أوردر قديم', phone: '0999', total: 30, items: [], created_at: at('2026-12-30') }]);
  const run = async (page, o, fn) => {
    if (PAGE && !page.includes(PAGE)) return;
    const { browser, pg, errs } = await H.open(page, Object.assign({ w: 1366, h: 900, mobile: false, wait: 5000 }, o, { init: CLOCK + ((o && o.init) || H.ADMIN_INIT) }));
    try {
      const d = await pg.evaluate(() => ({ y: new Date().getFullYear(), t: window.GMTClock ? GMTClock.today() : '' }));
      const js = errs.filter(e => !/Failed to load|favicon|status of|ERR_|net::/.test(e));
      ok(d.y === 2027 && (!d.t || d.t === '2027-01-01') && !js.length, page + ' بيفتح بـ١/١/٢٠٢٧ بلا أخطاء: ' + (d.t || d.y) + ' ' + js.slice(0, 2).join(' | ').slice(0, 200));
      if (fn) await fn(pg);
    } catch (e) { ok(false, page + ': ' + String(e.message).slice(0, 200)); }
    await browser.close();
  };
  await run('pos.html', { init: H.STAFF_INIT, w: 390, h: 844, mobile: true, wait: 6000 }, async pg => {
    const r = await pg.evaluate(async () => { const { R } = await _stmtFetch({ noGoods: true }); return { a: posYearRows(R, '2026').T, b: posYearRows(R, '2027'), box: R.box }; });
    ok(r.b.rows.length === 1 && r.b.rows[0].k === '2027-01' && r.b.rows[0].open === r.a.close && r.b.rows[0].sale === 40 && r.b.T.close === r.box, 'نقطة البيع: كانون التاني بيبلّش بآخر ٢٠٢٦ (' + r.a.close + ')، وبيعة ١:٣٠ بالليل من السنة الجديدة، والصندوق ' + r.box);
    const y = await pg.evaluate(async () => { await posYear(); const q = s => { const e = document.querySelector('#pos-year ' + s); return e && e.dataset.yy; }, a = q('[data-yy][aria-pressed="true"]'); document.querySelector('#pos-year [data-yy="2027"]').click(); return [a, q('[data-yy][aria-pressed="true"]')]; });
    ok(y.join() === '2026,2027', '«موازنة السنة» بكانون التاني بتفتح على السنة اللي خلصت، و٢٠٢٧ بكبسة: ' + y);
  });
  await run('purchase.html', {}, async pg => ok(await pg.evaluate(() => nextInvNum('IMP')) === 'IMP-2027-0001', 'أوّل فاتورة شراء بالسنة الجديدة رقمها IMP-2027-0001'));
  await run('orders.html', {}, async pg => {
    await pg.evaluate(() => openYearEndOrders()); await pg.waitForTimeout(700);
    const t = await pg.evaluate(() => (document.getElementById('year-end-orders') || {}).innerText || '');
    ok(/أوردر قديم/.test(t) && /2027-01-01|2027/.test(t + await pg.evaluate(() => (document.querySelector('#year-end-orders input[type=date]') || {}).value || '')), 'قائمة المفتوح من السنة الماضية بتبيّن الأوردر القديم');
  });
  await run('admin_pos.html', { wait: 6000 }, async pg => {
    const open = await pg.evaluate(() => typeof GMTBoxCount !== 'undefined'); ok(open, 'جرد الصناديق محمّل بالإدارة');
    for (const tab of ['dashboard', 'invoices', 'accounting', 'debts', 'expenses']) { const e = await pg.evaluate(t => { try { switchTab(t); return ''; } catch (x) { return String(x.message); } }, tab); await pg.waitForTimeout(900); if (e) ok(false, 'تبويب ' + tab + ': ' + e); }
    const bad = await pg.evaluate(() => /Invalid Date|NaN|undefined/.exec(document.getElementById('app-content').innerText)); ok(!bad, 'التبويبات بلا NaN ولا تاريخ مكسور ' + (bad || ''));
  });
  for (const p of ['inventory.html', 'أداة_التسويات.html', 'home.html', 'sales_log.html', 'track_order.html', 'store.html', 'guarantee_admin.html', 'weekly_report.html', 'سجل_العمليات.html', 'morning.html'])
    await run(p, { wait: 3500 }, async pg => { const t = await pg.evaluate(() => /Invalid Date|\bNaN\b/.exec(document.body.innerText)); if (t) ok(false, p + ' فيها ' + t[0]); });
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
