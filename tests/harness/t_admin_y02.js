// (ADMIN-Y02 · seq 3076) أخطاء تقرير أدمن نقاط البيع السبعة: عطل التحميل ما بيبيّن أصفار · كبستين = تسجيل واحد · يوم دمشق ·
// المرتجع مو فاتورة بيع · رسالة التقفيلات مفهومة · الشرح ما بيدلّ على تبويب مو موجود
const H = require('./h.js');
let n = 0, f = 0; const ok = (c, m) => { n++; console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) f++; };
async function open(url, fail = [], w = 390) {
  const o = await H.open('robots.txt', { init: H.ADMIN_INIT + ";try{localStorage.setItem('gmt_admin_onboard_v2','1');localStorage.setItem('tour_done_admin','true')}catch(e){}", w, h: 900, wait: 100 });
  const posts = [], ctl = { fail, slow: null };
  await o.ctx.route('**/rest/v1/**', async r => {
    const q = r.request(), u = decodeURIComponent(q.url());
    if (q.method() !== 'GET') posts.push({ u, b: q.postData() || '' });
    if (ctl.slow && q.method() === 'POST' && ctl.slow.test(u)) await new Promise(z => setTimeout(z, 700));
    if (q.method() === 'GET' && ctl.fail.some(x => x.test(u))) return r.fulfill({ status: 500, contentType: 'application/json', body: '{"message":"SECRET_SQL فشل"}' });
    return r.fallback();
  });
  o.errs.length = 0; o.pg.setDefaultTimeout(6000);
  await o.pg.goto(H.BASE + url, { waitUntil: 'domcontentloaded' });
  await o.pg.waitForFunction(() => document.getElementById('page-loader').style.display === 'none' && document.getElementById('app-content').style.display === 'block', null, { timeout: 20000 });
  await o.pg.waitForTimeout(2000);
  const text = () => o.pg.evaluate(() => document.getElementById('app-content').innerText.replace(/\s+/g, ' '));
  const go = async t => { await o.pg.evaluate(x => { switchTab(x); }, t); await o.pg.waitForTimeout(1500); return text(); };
  const js = () => o.errs.filter(e => !/status of|Failed to load|favicon|ERR_|جداول مفقودة أو غير متاحة/.test(e));
  return Object.assign(o, { posts, ctl, text, go, js });
}
(async () => {
  await H.seed(); await H.call('/__opts', { pk_unique: ['gmt_manual_debts', 'gmt_expenses', 'branch_transfers', 'gmt_offers'] });
  const inv = (num, total, at, st) => ({ inv_number: num, branch_key: 'daraa', branch_name: 'درعا', total, items_count: 1, customer_name: 'زبون', created_at: at, sale_type: st || 'نقدي', payment_status: 'paid', paid_amount: total, remaining_amount: 0 });
  await H.call('/rest/v1/invoices', [inv('Y-A', 100, '2026-12-20T21:30:00Z'), inv('Y-B', 100, '2026-12-21T20:59:59.500Z'), inv('Y-C', -40, '2026-12-21T10:00:00Z', 'مرتجع'), inv('Y-D', 7, '2026-12-20T20:30:00Z')]);   // Y-A = 00:30 يوم 21 بدمشق
  // ① عطل
  let o = await open('admin_pos.html', [/\/invoices\?/, /\/branch_transfers\?/, /\/invoice_commissions\?/, /\/gmt_expenses\?/, /\/gmt_manual_debts\?/]);
  let t = await o.text();
  ok(/ما قدرنا نحمّل/.test(t) && /جرّب مرّة تانية/.test(t) && !/0\.00|لا فاتورة تنتظر/.test(t), '① عطل التحميل ⇐ رسالة وزرّ، بلا أصفار: ' + t.slice(0, 90));
  ok(!/لا توجد مصاريف|0\.00/.test(await o.go('expenses')) && !o.posts.some(p => /cash_live/.test(p.b)), '① المصاريف كمان، وما انكتب صندوق ناقص');
  o.ctl.fail.length = 0; await o.pg.click('[data-src-retry]'); await o.pg.waitForTimeout(2500); t = await o.go('overview');
  ok(/207\.00\$/.test(t) && !/ما قدرنا/.test(t), '① بعد ما رجع النت الزرّ بيرجّع الأرقام');
  ok(/2|3/.test(t) && /3 فاتورة · 1 مرتجع بـ40\.00\$ · الصافي 167\.00\$/.test(t), '⑤ نظرة عامة: المبيعات والمرتجع والصافي لحالهم');
  await o.browser.close();
  o = await open('admin_pos.html', [/\/gmt_customers\?/, /\/branch_stock_transfers\?/, /\/gmt_daily_closes\?/]);
  ok(/207\.00\$/.test(await o.text()), '① فشل العملاء أو نقل المخزون ما بيوقف شاشات المال');
  ok(/ما قدرنا نحمّل/.test(await o.go('stocktransfers')), '① نقل المخزون بيقول إنّه ما تحمّل');
  t = await o.go('closings'); ok(/ما قدرنا نحمّل سجلّ التقفيلات/.test(t) && !/sql/i.test(t), '⑥ التقفيلات: رسالة مفهومة بلا كلام تقني');
  o.ctl.fail.length = 0; await o.pg.click('[data-src-retry]'); await o.pg.waitForTimeout(1000); ok(!/ما قدرنا/.test(await o.text()), '⑥ زرّ الإعادة بيشتغل');
  // ④ + ⑤
  await o.go('invoices');
  const F = async (a, b) => { await o.pg.fill('#inv-f-date-from', a); await o.pg.fill('#inv-f-date-to', b); return o.pg.evaluate(() => { renderInvList(); return { list: document.getElementById('inv-list').innerText, sum: document.getElementById('inv-summary-bar').innerText.replace(/\s+/g, ' ') }; }); };
  let r = await F('2026-12-21', '2026-12-21');
  ok(/Y-A/.test(r.list) && /Y-B/.test(r.list) && !/Y-D/.test(r.list), '④ يوم 21: فاتورة 00:30 و23:59 داخلين، و23:30 يوم 20 برّا');
  ok(/2 فاتورة و1 مرتجع/.test(r.sum) && /200\.00\$/.test(r.sum) && /صافي 160\.00\$/.test(r.sum), '⑤ قائمة الفواتير: ' + r.sum.slice(0, 110));
  // ②③ كبستين
  const cnt = async (tb, q) => { const [k, v] = q.split('=eq.'); return (await H.call('/rest/v1/' + tb + '?select=*', undefined, 'GET')).filter(x => String(x[k]) === v).length; };
  const dbl = async (sel) => { o.ctl.slow = /./; await o.pg.evaluate(s => { const b = document.querySelector(s); b.click(); b.click(); window.__dis = b.disabled; }, sel); await o.pg.waitForTimeout(2600); o.ctl.slow = null; return o.pg.evaluate(() => window.__dis); };
  await o.pg.evaluate(() => openAddManualDebtModal()); await o.pg.fill('#mdebt-name', 'دين واحد'); await o.pg.fill('#mdebt-amount', '11');
  let dis = await dbl('#modal-body button[onclick^="saveManualDebt"]'); ok(dis && await cnt('gmt_manual_debts', 'person_name=eq.دين واحد') === 1, '② دين: كبستين ⇐ سجلّ واحد والزرّ مقفول وقت الحفظ');
  await o.pg.evaluate(() => openAddExpenseModal(false)); await o.pg.selectOption('#exp-branch', 'daraa'); await o.pg.fill('#exp-title', 'مصروف واحد'); await o.pg.selectOption('#exp-currency', 'usd'); await o.pg.fill('#exp-amount', '9'); await o.pg.check('#exp-auto-approve');
  await dbl('#modal-body button[onclick^="saveExpense"]'); ok(await cnt('gmt_expenses', 'title=eq.مصروف واحد') === 1 && await cnt('branch_transfers', 'note=eq.مصروف: مصروف واحد') === 1, '② مصروف فرع: كبستين ⇐ مصروف واحد وخصم واحد من الصندوق');
  await o.pg.evaluate(() => { const s = window.GMTSettlements; window.GMTSettlements = null; openPartialCollectModal('daraa', 'درعا', 50, 0); window.GMTSettlements = s; }); await o.pg.fill('#col-amount', '50'); await o.pg.fill('#col-note', 'تحصيل واحد');
  await dbl('#modal-body button[onclick^="savePartialTransfer"]'); ok(await cnt('branch_transfers', 'note=eq.تحصيل واحد') === 1, '③ تحصيل: كبستين ⇐ حركة وحدة');
  // الردّ ضاع بعد ما انحفظ ⇐ إعادة المحاولة ما بتكرّر
  await o.pg.evaluate(() => openAddManualDebtModal()); await o.pg.fill('#mdebt-name', 'ردّ ضايع'); await o.pg.fill('#mdebt-amount', '12'); await H.call('/__opts', { fail_post: [], drop_reply: ['gmt_manual_debts'] });
  await o.pg.click('#modal-body button[onclick^="saveManualDebt"]'); await o.pg.waitForTimeout(1500);
  const still = await o.pg.evaluate(() => { const b = document.querySelector('#modal-body button[onclick^="saveManualDebt"]'); return document.getElementById('modal').style.display !== 'none' && !b.disabled && /حفظ/.test(b.textContent); });
  if (still) { await o.pg.click('#modal-body button[onclick^="saveManualDebt"]'); await o.pg.waitForTimeout(1500); }
  ok(still && await cnt('gmt_manual_debts', 'person_name=eq.ردّ ضايع') === 1 && await o.pg.evaluate(() => document.getElementById('modal').style.display === 'none'), '② انقطع النت بعد الحفظ: كبسة تانية بتكمّل على نفس السجلّ (' + still + ')');
  // خطأ إدخال بيرجّع الزرّ
  await o.pg.evaluate(() => openAddManualDebtModal()); await o.pg.click('#modal-body button[onclick^="saveManualDebt"]'); ok(await o.pg.evaluate(() => !document.querySelector('#modal-body button[onclick^="saveManualDebt"]').disabled), '② إدخال ناقص ⇐ الزرّ بيرجع شغّال'); await o.pg.evaluate(() => closeModal());
  // ③ عرض + ترحيل يدوي: نفس القفل
  r = await o.pg.evaluate(async () => { const S = {}; for (const k of ['saveOffer', 'saveTransfer']) { let c = 0; const p = () => _saveOnce(k, async () => { c++; await new Promise(z => setTimeout(z, 60)); }); await Promise.all([p(), p()]); S[k] = [c, /_saveOnce/.test(window[k].toString())]; } return S; });
  ok(['saveOffer', 'saveTransfer'].every(k => r[k][0] === 1 && r[k][1]), '③ العرض والترحيل اليدوي بنفس القفل');
  // ⑦
  r = await o.pg.evaluate(() => { const tabs = [...document.querySelectorAll('.main-tab')].filter(b => b.style.display !== 'none').map(b => b.textContent.trim()).join('|'); return { tabs, c: ONBOARD_STEPS.find(s => /العمولات/.test(s.title)).text, o: ONBOARD_STEPS.find(s => /العروض/.test(s.title)).text }; });
  ok(/الفواتير/.test(r.tabs) && !/العروض/.test(r.tabs) && /تبويب «الفواتير»/.test(r.c) && /«الإدارة»/.test(r.o), '⑦ الشرح بيدلّ على المكان الصحيح');
  ok(!o.js().length, 'بلا أخطاء JS ' + o.js().slice(0, 2).join(' | '));
  if (process.env.SHOT) for (const [w, tab] of [[390, 'overview'], [390, 'invoices'], [1366, 'overview'], [1366, 'invoices']]) { await o.pg.setViewportSize({ width: w, height: 900 }); await o.go(tab); await o.pg.screenshot({ path: process.env.SHOT + '/y02_' + tab + w + '.png' }); }
  const ov = await o.pg.evaluate(() => document.documentElement.scrollWidth - innerWidth); ok(ov <= 1, 'بلا تمرير بالعرض ' + ov);
  await o.browser.close();
  console.log(f ? 'FAIL ' + f + ' / ' + n : 'ALL PASS (' + n + ')'); process.exit(f ? 1 : 0);
})().catch(e => { console.error('CRASH', e.message); process.exit(2); });
