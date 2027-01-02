// (ADMIN-Y10 · seq 3197 «فتح أسرع») شاشة الأدمن: مصادر الفتح بتطلع سوا مو ورا بعض · ولا قراءة مكرّرة · والفشل لسّا بيبيّن رسالة مو أصفار
const H = require('./h.js');
let pass = 0, fails = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
/* بصمة طلب كلّ مصدر (الوحدات المشتركة — الإشعارات مثلاً — بتقرا نفس الجداول بطلبات صغيرة تانية) */
const SIG = {
  invoices: /\/invoices\?order=created_at\.desc.*items_count/, transfers: /\/branch_transfers\?order=/, commissions: /\/invoice_commissions\?order=/,
  debts: /\/invoices\?or=\(sale_type\.eq\./, manualDebts: /\/gmt_manual_debts\?order=/, debtEvents: /\/gmt_debt_events\?order=/, poPayments: /\/gmt_po_payments\?select=\*/,
  expenses: /\/gmt_expenses\?order=/, purchases: /\/import_log\?order=created_at\.desc&limit=1000$/, finMoves: /\/gmt_fin_moves\?order=/,
  opening: /key=eq\.acc_opening_balance/, finCfg: /key=eq\.fin_cfg/, orders: /\/gmt_orders\?select=id,branch,status,price/, reservations: /\/gmt_reservations\?select=\*/,
  customers: /\/gmt_customers\?order=/, stockMoves: /\/branch_stock_transfers\?select=\*&order=/, costProducts: /\/products\?select=id,name,net_cost/, costItems: /\/invoice_items\?select=invoice_id,product_id/
};
const ALL = Object.keys(SIG), MONEY = ['overview', 'invoices', 'transfers', 'expenses', 'debts', 'accounting'];
const SOLO = { customers: ['invoices', 'customers'], coupons: [], offers: [], users: [], assets: [] };
const OWN = { customers: /\/gmt_customers\?order=/, coupons: /\/gmt_coupons\?order=/, offers: /\/gmt_offers\?/, users: /\/gmt_users\?order=created_at/, assets: /\/gmt_assets\?/ };
const names = L => ALL.filter(k => L.some(u => SIG[k].test(u)));
const G = JSON.stringify(['admin_pos.html?tab=expenses']);
const same = (a, b) => a.slice().sort().join() === b.slice().sort().join();

async function seed() {
  await H.seed();
  const at = i => new Date(Date.now() - (i + 1) * 60e3).toISOString();
  const inv = await H.call('/rest/v1/invoices', [120, 80, 45.5].map((t, i) => ({ inv_number: 'LZ' + i, branch_key: i ? 'daraa' : 'haleb', branch_name: i ? 'درعا' : 'حلب', total: t, items_count: 1, customer_name: 'زبون سابق', customer_phone: '0999111222', created_at: at(i), sale_type: 'نقدي', payment_status: 'paid', paid_amount: t, remaining_amount: 0, cashier_name: 'سامر' })));
  await H.call('/rest/v1/invoices', { inv_number: 'LZ9', branch_key: 'daraa', branch_name: 'درعا', total: 33, items_count: 1, customer_name: 'زبون آجل', customer_phone: '0999333444', created_at: at(9), sale_type: 'آجل (شحن)', payment_status: 'pending', paid_amount: 0, remaining_amount: 33, cashier_name: 'سامر' });
  await H.call('/rest/v1/invoice_items', inv.map(x => ({ invoice_id: x.id, product_id: 1, product_name: 'كاميرا تجربة 0', qty: 1, unit_price: x.total, total: x.total, cost_price: 21 })));
  await H.call('/rest/v1/invoice_commissions', inv.map(x => ({ invoice_id: x.id, branch_key: x.branch_key, cashier_name: 'سامر', amount: 4, approved: true, paid: false, created_at: x.created_at })));
  await H.call('/rest/v1/branch_transfers', [{ branch_key: 'daraa', branch_name: 'درعا', amount: 31, type: 'cash', created_at: at(2), note: 'تحصيل اصطناعي' }]);
  await H.call('/rest/v1/gmt_expenses', [{ title: 'أجار اصطناعي', amount: 17, currency: 'usd', approved: true, voided: false, created_at: at(3) }]);
  await H.call('/rest/v1/gmt_manual_debts', [{ person_name: 'شخص اصطناعي', direction: 'i_owe', amount: 55, currency: 'usd', settled: false, voided: false, created_at: at(4) }]);
  await H.call('/rest/v1/gmt_debt_events', [{ id: 'ev-1', debt_id: 1, direction: 'i_owe', person_name: 'شخص اصطناعي', kind: 'payment', amount: 5, cash_box: 'admin', at: at(4).slice(0, 10), created_at: at(4), voided: false }]);
  await H.call('/rest/v1/gmt_fin_moves', [{ kind: 'owner_in', amount: 200, box: 'admin', at: at(5).slice(0, 10), created_at: at(5), voided: false }]);
  await H.call('/rest/v1/gmt_coupons', [{ code: 'LZ-CP', customer_name: 'زبون اصطناعي', discount_type: 'percent', discount_value: 10, is_used: false }]);
  await H.call('/rest/v1/gmt_assets', [{ name: 'رفوف اصطناعية', value: 300, currency: 'usd', voided: false }]);
  await H.call('/rest/v1/gmt_po_payments', [{ purchase_id: 77, amount: 5, usd: 5, voided: false, created_at: at(6) }]);
  await H.call('/rest/v1/gmt_settings', { key: 'tool_grants_2', value: G });
}
/* بيفتح الصفحة مع تسجيل كلّ الطلبات من أوّل لحظة · fail/slow = قواعد اعتراض (RegExp ⇐ حالة) بتتغيّر أثناء الاختبار */
async function open(url, opt = {}) {
  const o = await H.open('robots.txt', { init: (opt.init || H.ADMIN_INIT) + ";try{localStorage.setItem('gmt_admin_onboard_v2','1');localStorage.setItem('tour_done_admin','true')}catch(e){}", w: 390, h: 844, wait: 100 });
  const log = [], posts = [], ctl = { fail: opt.fail || [], slow: opt.slow || [] };
  await o.ctx.route('**/rest/v1/**', async r => {
    const u = decodeURIComponent(r.request().url());
    if (r.request().method() === 'GET') log.push(u); else posts.push(r.request().method() + ' ' + u + ' ' + (r.request().postData() || ''));
    const s = ctl.slow.find(x => x[0].test(u)); if (s) await new Promise(z => setTimeout(z, s[1]));
    if (r.request().method() === 'GET' && ctl.fail.some(x => x.test(u))) return r.fulfill({ status: 500, contentType: 'application/json', body: '{"message":"فشل اصطناعي"}' });
    return r.fallback();
  });
  o.errs.length = 0;
  await o.pg.goto(H.BASE + url, { waitUntil: 'domcontentloaded' });
  await o.pg.waitForFunction(() => { const l = document.getElementById('page-loader'), c = document.getElementById('app-content'); return l && l.style.display === 'none' && c && c.style.display === 'block'; }, null, { timeout: 20000 });
  await o.pg.waitForTimeout(opt.settle || 1800);
  const text = () => o.pg.evaluate(() => document.getElementById('app-content').innerText.replace(/\s+/g, ' ').trim());
  const state = () => o.pg.evaluate(() => { const c = document.getElementById('app-content'); return { loading: !!c.querySelector('[data-src-loading]'), err: (c.querySelector('[data-src-err]') || {}).textContent || '', retry: !!c.querySelector('[data-src-retry]'), text: c.innerText.replace(/\s+/g, ' ').trim() }; });
  const go = async (tab, ms = 1500) => { await o.pg.evaluate(t => { switchTab(t, 'fin'); }, tab); await o.pg.waitForTimeout(ms); return text(); };
  const js = () => o.errs.filter(e => !/status of (4\d\d|5\d\d)|Failed to load resource|favicon|net::ERR/.test(e));
  return Object.assign(o, { log, posts, ctl, text, state, go, js });
}
const cashOf = p => { const x = p.filter(s => /cash_live/.test(s)).pop(); const m = x && x.match(/\\"cash\\":(-?[\d.]+)/); return m ? Number(m[1]) : null; };

(async () => {
  await seed();
  /* كلّ طلب بيتأخّر LAT: إذا في طلبين ورا بعض بالإقلاع ⇐ التاني بيبلّش بعد LAT من أوّل واحد */
  const LAT = 900, o = await H.open('robots.txt', { init: H.ADMIN_INIT + ";try{localStorage.setItem('gmt_admin_onboard_v2','1');localStorage.setItem('tour_done_admin','true')}catch(e){}", w: 390, h: 844, wait: 100 });
  const L = []; await o.ctx.route('**/rest/v1/**', async r => { const q = r.request(); L.push({ t: Date.now(), m: q.method(), u: decodeURIComponent(q.url()) }); await new Promise(z => setTimeout(z, LAT)); await r.fallback().catch(() => {}); });
  await o.pg.goto(H.BASE + 'admin_pos.html', { waitUntil: 'domcontentloaded' });
  await o.pg.waitForFunction(() => { const c = document.getElementById('app-content'); return document.getElementById('page-loader').style.display === 'none' && c.style.display === 'block' && !c.querySelector('[data-src-loading]'); }, null, { timeout: 30000 });
  const shown = Date.now(), boot = L.filter(x => x.m === 'GET' && x.t <= shown);
  const SRCS = Object.assign({ cols: /inv_columns\?is_branch/, events: /gmt_debt_events\?/, places: /cash_places/, year: /gmt_fiscal_years/ }, SIG);
  const first = Math.min(...Object.values(SRCS).map(re => (boot.find(x => re.test(x.u)) || { t: Infinity }).t)), late = Object.keys(SRCS).filter(k => { const x = boot.find(y => SRCS[k].test(y.u)); return !x || x.t - first > LAT * .7; });
  ok(!late.length, 'كلّ مصادر الفتح (' + Object.keys(SRCS).length + ') بتطلع سوا قبل ما يرجع أوّل ردّ · متأخّر: ' + (late.join() || 'ولا واحد'));
  const dup = Object.keys(SRCS).filter(k => boot.filter(x => SRCS[k].test(x.u)).length > 1);
  ok(!dup.length, 'ولا مصدر انطلب مرّتين' + (dup.length ? ' ✗ ' + dup.join() : ''));
  ok(!boot.some(x => /branch_transfers\?or=/.test(x.u)), 'الآجلة بتستنّى الحركات المحمّلة، مو طلب تاني');
  /* الكلفة بتنطلب سوا مع الباقي؛ ردّها ممكن يوصل بعد أوّل رسم بجزء من الثانية (وبينعاد الرسم لحاله) ⇐ مهلة ثانية بلا ما ننطر طلب تاني (LAT) */
  await o.pg.waitForFunction(() => _costReady, null, { timeout: LAT }).catch(() => 0);
  ok(await o.pg.evaluate(() => _costReady && !!_itemsByInv && Object.keys(_itemsByInv).length === 3 && branches.length > 0), 'أوّل رسم ومعه الكلفة والفروع');
  await o.pg.waitForTimeout(400);
  ok(!o.errs.filter(e => !/Failed to load|favicon|net::ERR/.test(e)).length, 'بلا أخطاء ' + o.errs[0]);
  await o.browser.close();
  /* الفشل: سجلّ الدفعات · دفعات المورّدين · الفروع */
  await Promise.all([['سجلّ دفعات الديون', /gmt_debt_events/, 'الديون'], ['دفعات المورّدين', /gmt_po_payments/, 'فواتير الشراء'], ['حركات الصندوق', /branch_transfers/, 'حركات الصندوق'], ['الرصيد', /acc_opening_balance/, 'رصيد']].map(async ([n, re, say]) => {
    const f = await open('admin_pos.html', { fail: [re], settle: 1500 }), st = await f.state();
    ok(st.err.includes(say) && st.retry && cashOf(f.posts) === null, n + ' فشل ⇐ رسالة وزرّ إعادة، وما انكتب صندوق ناقص');
    f.ctl.fail = []; await f.pg.click('[data-src-retry]'); await f.pg.waitForTimeout(2500);
    ok(!(await f.state()).err && cashOf(f.posts) !== null, n + ' ⇐ الإعادة ظبطت');
    await f.browser.close();
  }));
  const c = await H.open('robots.txt', { init: H.ADMIN_INIT, w: 390, h: 844, wait: 50 }); await c.ctx.route(/inv_columns\?is_branch/, r => r.fulfill({ status: 500, contentType: 'application/json', body: '{"message":"x"}' }));
  await c.pg.goto(H.BASE + 'admin_pos.html', { waitUntil: 'domcontentloaded' }); await c.pg.waitForFunction(() => document.getElementById('page-loader').style.display === 'none', null, { timeout: 20000 });
  ok(!/\d\.\d\d\$/.test(await c.pg.innerText('#app-content')), 'الفروع فشلت ⇐ ولا رقم مخترع'); await c.browser.close();
  console.log(`\n${pass} ✔ · ${fails} ✘`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
