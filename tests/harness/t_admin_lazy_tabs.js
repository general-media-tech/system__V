// (ADMIN-F04c) الأداة المنفردة (admin_pos.html?tab=customers|coupons|offers|users|assets) بتحمّل مصادرها بس —
// وولا شاشة بتعرض صفر مخترع: أيّ شاشة مال بتستنّى كلّ مصادرها، والفشل رسالة مع «جرّب مرّة تانية».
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
  // ① الفتح العادي وتبويب مال برابط مباشر: كلّ المصادر متل قبل
  let o = await open('admin_pos.html');
  ok(same(names(o.log), ALL), 'الفتح العادي بيطلب نفس المصادر كلّها (' + names(o.log).length + '/' + ALL.length + ') ناقص: ' + ALL.filter(k => !names(o.log).includes(k)).join());
  ok(['invoices', 'transfers', 'expenses', 'customers', 'orders'].every(k => o.log.filter(u => SIG[k].test(u)).length === 1), 'كلّ مصدر بينطلب مرّة وحدة');
  const full = {}; for (const t of MONEY) full[t] = await o.go(t, 900);
  const cash = cashOf(o.posts);
  ok(cash !== null && cash !== 0, 'الفتح العادي بيكتب الكاش الفعلي: ' + cash);
  ok(/245\.50|278\.50/.test(full.overview) && /17/.test(full.expenses) && /55|50/.test(full.debts), 'البيانات المرجعية غير صفرية');
  ok(!o.js().length, 'بلا أخطاء JS بالفتح العادي ' + o.js().slice(0, 2).join(' | '));
  await o.browser.close();
  /* البيانات ما بتتغيّر بعد هون (قراءة بس) ⇐ المتصفّحات بالتوازي، ٥ سوا */
  const jobs = [];
  jobs.push(async () => {
  let o = await open('admin_pos.html?tab=expenses');
  ok(same(names(o.log), ALL), 'رابط تبويب مال مباشر (?tab=expenses) بيحمّل كلّ المصادر');
  await o.browser.close();
  o = await open('admin_pos.html?tab=customers&withdraw=daraa');
  ok(same(names(o.log), ALL), 'أداة منفردة مع رابط سحب (&withdraw=) ⇐ كلّ المصادر (نافذة مال فوقها)');
  await o.browser.close();
  });
  // ② كلّ أداة منفردة: مصادرها بس — وما بتكتب كاش
  for (const tab of Object.keys(SOLO)) jobs.push(async () => {
    const o = await open('admin_pos.html?tab=' + tab, { settle: 3200 });
    const got = names(o.log), t = await o.text();
    ok(same(got, SOLO[tab]) && OWN[tab].test(o.log.join('\n')), tab + ': انطلب [' + got.join() + '] وما انطلب غيرهم (' + (ALL.length - got.length) + ' مصدر توفّر)');
    ok(!o.posts.some(p => /cash_live/.test(p)), tab + ': ما انكتب الكاش الفعلي بأرقام ناقصة');
    ok(t.length > 40 && !(await o.state()).loading, tab + ': الشاشة انرسمت');
    ok(!o.js().length, tab + ': بلا أخطاء JS ' + o.js().slice(0, 2).join(' | '));
    if (tab === 'customers') ok(/245\.50 \$ 3 فاتورة/.test(t), 'customers: مجموع وعدد فواتير الزبون صحيح');
    if (tab === 'coupons') ok(/LZ-CP/.test(t), 'coupons: الكوبون ظاهر');
    if (tab === 'assets') ok(/300/.test(t), 'assets: الأصل ظاهر');
    // ③ من الأداة المنفردة لكلّ شاشات المال: نفس نصّ وأرقام التحميل الكامل
    const n0 = o.log.length, bad = [];
    for (const m of (tab === 'customers' ? MONEY : ['accounting'])) { const x = await o.go(m, m === MONEY[0] || tab !== 'customers' ? 2500 : 900); if (x !== full[m]) bad.push(m); }
    ok(!bad.length, tab + ' ⇐ ' + (tab === 'customers' ? 'كلّ تبويبات المال' : 'المحاسبة') + ': نفس أرقام التحميل الكامل ' + bad.join());
    ok(same(names(o.log.slice(n0)), ALL) && o.log.slice(n0).filter(u => SIG.transfers.test(u)).length === 1, tab + ': الترقية حمّلت كلّ المصادر مرّة وحدة');
    ok(cashOf(o.posts) === cash, tab + ': الكاش الفعلي بعد الترقية = ' + cashOf(o.posts));
    ok(!o.js().length, tab + ': بلا أخطاء JS بعد التنقّل ' + o.js().slice(0, 2).join(' | '));
    await o.browser.close();
  });
  // ④ مصدر بطيء: شاشة المال بتضلّ «جارٍ التحميل» — ولا رقم قبل ما يوصل · والرجوع لتبويب تاني ما بينداس
  jobs.push(async () => {
  let o = await open('admin_pos.html?tab=coupons', { slow: [[SIG.transfers, 1500]] });
  const seen = await o.pg.evaluate(async () => {
    const c = document.getElementById('app-content'), S = []; switchTab('transfers');
    for (let i = 0; i < 10; i++) { S.push([!!c.querySelector('[data-src-loading]'), /\d/.test(c.innerText)]); await new Promise(r => setTimeout(r, 100)); } return S; });
  ok(seen.every(x => x[0] && !x[1]), 'مصدر بطيء: حالة تحميل ظاهرة وبلا أيّ رقم');
  await o.pg.waitForTimeout(1800); ok((await o.text()) === full.transfers, 'بعد وصول المصدر: أرقام الصندوق كاملة');
  await o.browser.close();
  o = await open('admin_pos.html?tab=coupons', { slow: [[SIG.transfers, 1000]] });
  await o.pg.evaluate(() => { switchTab('transfers'); switchTab('coupons'); }); await o.pg.waitForTimeout(2200);
  ok(/LZ-CP/.test(await o.text()), 'رجع للكوبونات وهو ناطر ⇐ ما بينرسم الصندوق فوقها');
  await o.browser.close();
  });
  // ⑤ فشل أيّ مصدر ⇐ رسالة باسمه وبلا أرقام · إعادة المحاولة بتزبط (وسجلّ أحداث الديون ودفعات المورّدين اللي بتبلع وحداتهم الفشل)
  for (const [k, label] of [['transfers', 'حركات الصندوق'], ['expenses', 'المصاريف'], ['invoices', 'الفواتير'], ['finMoves', 'رصيد وحركات الصندوق'], ['debtEvents', 'الديون'], ['poPayments', 'فواتير الشراء']]) jobs.push(async () => {
    const o = await open('admin_pos.html?tab=coupons', { settle: 700, fail: k === 'invoices' ? [/\/invoices\?/] : k === 'debtEvents' ? [/\/gmt_debt_events/] : [SIG[k]] });
    await o.go('accounting', 1800);
    let s = await o.state();
    ok(s.err.includes(label) && s.retry && !/\$|0\.00/.test(s.text), 'فشل ' + k + ' ⇐ رسالة وبلا أرقام: ' + s.text.slice(0, 60));
    ok(!o.posts.some(p => /cash_live/.test(p)), 'فشل ' + k + ' ⇐ ما انكتب الكاش الفعلي');
    if (k === 'transfers' || k === 'debtEvents') {
      o.ctl.fail.length = 0; await o.pg.click('[data-src-retry]', { timeout: 5000 }).catch(() => {}); await o.pg.waitForTimeout(2500); s = await o.state();
      ok(!s.err && s.text === full.accounting, 'إعادة المحاولة بعد فشل ' + k + ' ⇐ نفس أرقام التحميل الكامل');
    }
    ok(!o.js().length, 'فشل ' + k + ' بلا أخطاء JS ' + o.js().slice(0, 2).join(' | '));
    await o.browser.close();
  });
  // ⑥ العملاء والفواتير فاشلة: السجلّ شغّال، والمجموع «—» مو صفر، وإعادة المحاولة بترجّعه
  jobs.push(async () => {
  const o = await open('admin_pos.html?tab=customers', { fail: [/\/invoices\?/] });
  let s = await o.state();
  ok(/زبون سابق/.test(s.text) && s.err.includes('الفواتير') && s.retry && !/0\.00 \$|(^| )0 فاتورة/.test(s.text) && /— — فاتورة/.test(s.text), 'العملاء بلا فواتير ⇐ «—» مع رسالة، مو صفر');
  await o.pg.evaluate(() => viewCustomerInvoices('0999111222', 'زبون سابق')); await o.pg.waitForTimeout(200);
  ok(await o.pg.evaluate(() => document.getElementById('modal').style.display === 'none' && /ما تحمّلت/.test(document.getElementById('toast-wrap').textContent)), '«فواتيره» ما بتقول «لا توجد فواتير» والفواتير ما تحمّلت');
  o.ctl.fail.length = 0; await o.pg.click('[data-src-retry]', { timeout: 5000 }).catch(() => {}); await o.pg.waitForTimeout(1500); s = await o.state();
  ok(!s.err && /245\.50 \$ 3 فاتورة/.test(s.text), 'إعادة المحاولة ⇐ المجموع والعدد الصحيحين');
  ok(!o.js().length, 'بلا أخطاء JS ' + o.js().slice(0, 2).join(' | '));
  await o.browser.close();
  });
  // ⑦ الصلاحيات متل ما هي: موظّف ممنوح المصاريف بس وفتح ?tab=customers ⇐ المصاريف، وبتحميل كامل
  jobs.push(async () => {
  const o = await open('admin_pos.html?tab=customers', { init: H.STAFF_INIT + `;try{localStorage.setItem('gmt_grants_2', ${JSON.stringify(G)});}catch(e){}` });
  ok(await o.pg.evaluate(() => activeTab) === 'expenses' && same(names(o.log), ALL) && /أجار اصطناعي/.test(await o.text()), 'موظّف بلا منح «العملاء» ⇐ بينحوّل للمصاريف بكلّ مصادرها');
  await o.browser.close();
  });
  await Promise.all([0, 1, 2, 3, 4].map(async () => { while (jobs.length) await jobs.shift()(); }));
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
