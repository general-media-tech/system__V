// (POS-S01m/S01n · POS-F25) «📊 فرعي»: صفحة بـ٣ تبويبات · كشف الصندوق حركة بحركة من statementCore بس · نفس الرقم بكلّ مكان.
const H = require('./h.js');
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) { pass++; console.log('  ✔ ' + m); } else { fail++; console.log('  ✘ ' + m); } };
const BK = 'daraa', ago = (m) => new Date(Date.now() - m * 6000).toISOString();
const U = (n) => `aaaaaaa${n}-0000-4000-8000-00000000000${n}`;
const SHOT = process.env.SHOT_DIR;
(async () => {
  await H.seed();
  /* حالة المالك الحقيقية (بلاغ 14 ك١): باع 28 و250 · قبض عمولته 22 من الدرج · طلب 256 انعكس · حوّل 250 ⇒ الباقي 6 */
  await H.call('/rest/v1/invoices', [
    { id: U(1), inv_number: '82 12-12-2026#000001', branch_key: BK, total: 28, paid_amount: 28, payment_status: 'paid', customer_name: 'زبون سرّي', cashier_name: 'سامر', sale_type: 'نقدي', created_at: ago(90) },
    { id: U(2), inv_number: '82 12-12-2026#000002', branch_key: BK, total: 290, paid_amount: 290, paid_external: 40, payment_status: 'paid', customer_name: 'زبون', cashier_name: 'سامر', sale_type: 'نقدي', created_at: ago(80) },
    { id: U(3), inv_number: 'TR-1', branch_key: BK, total: 999, paid_amount: 999, customer_name: '[تدريب] تجربة', sale_type: 'نقدي', created_at: ago(79) }]);
  await H.call('/rest/v1/branch_transfers', [
    { id: U(4), branch_key: BK, type: 'expense', kind: 'commission', status: 'received', amount: -22, settlement_id: 2, created_at: ago(70) },
    { id: U(5), branch_key: BK, type: 'remit', kind: 'withdraw', status: 'received', amount: 256, created_at: ago(60) },
    { id: U(6), branch_key: BK, type: 'reversal', kind: 'reversal:' + U(5), status: 'received', amount: 256, created_at: ago(50) },
    { id: U(7), branch_key: BK, type: 'remit', kind: 'pos_sent', status: 'received', amount: 250, method: 'شام كاش', sent_by: 'سامر', settlement_id: 3, created_at: ago(40) },
    { id: U(8), branch_key: BK, type: 'remit', kind: 'pos_sent', status: 'cancelled', amount: 30, created_at: ago(30) }]);
  await H.call('/rest/v1/invoice_commissions', [{ id: 801, invoice_id: U(1), branch_key: BK, cashier_name: 'سامر', amount: 22, approved: true, approved_at: ago(85), paid: true, paid_at: ago(70), settlement_id: 2, created_at: ago(90) }]);
  const [P] = await H.call('/rest/v1/products', [{ name: 'هود', barcode: 'BP1', price: 28, wholesale_price: 20, daraa: 4 }]);
  await H.call('/rest/v1/invoice_items', [{ invoice_id: U(1), product_id: P.id, product_name: 'هود', qty: 1, unit_price: 28 }]);
  /* (POS-F42) البضاعة من سجلّ المخزون الحقيقي */
  await H.call('/rest/v1/stock_moves', [{ branch_key: BK, item_id: String(P.id), delta: 5, reason: 'purchase', ref_type: 'purchase', created_at: ago(100) }, { branch_key: BK, item_id: String(P.id), delta: -1, reason: 'sale', ref_type: 'sale', created_at: ago(90) }]);
  await H.call('/rest/v1/stock_receipts', [{ import_id: 'IMP-1', product_id: P.id, branch_key: BK, qty: 5, kind: 'import', created_at: ago(100) }]);
  const { browser, pg, errs } = await H.open('pos.html', { init: H.STAFF_INIT, w: 390, h: 844, mobile: true, wait: 7000 });
  const txt = (s) => pg.evaluate((q) => { const e = document.querySelector(q); return e ? e.innerText.replace(/\s+/g, ' ').trim() : ''; }, s);
  const vis = (s) => pg.evaluate((q) => { const e = document.querySelector(q); return !!e && e.getClientRects().length > 0; }, s);
  // ① المدخل ⇐ نظرة عامة
  if (!(await pg.isVisible('#gmt-branch-btn'))) { await pg.click('#hdr-more-btn'); await pg.waitForTimeout(250); }   /* البانر الجانبي */
  await pg.click('#gmt-branch-btn'); await pg.waitForSelector('#bs-tabs button', { timeout: 15000 }).catch(() => {});
  ok(await vis('#bp-overview') && !(await vis('#bp-cash')) && !(await vis('#v-products')), '① زرّ «📊 فرعي» بالترويسة ⇐ صفحة كاملة على «نظرة عامة»');
  const over = await txt('#bs-pending'); ok(/^6(\.00)?\b/.test(over), '① «في الصندوق» = 6: ' + over);
  const sub = await txt('#bs-transferred-sub'); ok(/250\.00/.test(sub) && !/528|272/.test(sub), '① «مرحّل للإدارة» 250 (بلا العمولة ولا السحب المعكوس — كان 528): ' + sub);
  if (SHOT) await pg.screenshot({ path: SHOT + '/overview390.png' });
  // ② F25: كبسة على الرقم ⇐ الكشف
  await pg.click('#bs-pending-why'); await pg.waitForSelector('[data-cash-stmt]', { timeout: 15000 }).catch(() => {});
  ok(await vis('#bp-cash [data-cash-stmt]') && !(await vis('#bp-overview')), '② (F25) كبسة على رقم الصندوق ⇐ تبويب «الصندوق»');
  const bal = await txt('[data-cash-bal]'), hero = await txt('[data-cash-hero]');
  ok(bal === '$6' && /كاش الإدارة الموجود معك/.test(hero) && !/−/.test(hero), '② الرقم الكبير أوّلاً: «الإدارة لها معك $6» — ' + hero.slice(0, 90));
  ok((await txt('[data-cash-in]')).includes('$278') && (await txt('[data-cash-out]')).includes('$272'), '② دخل 278 (بلا الـ40 اللي راحت لحساب الشركة ولا الـ256 المعكوسة) · طلع 272');
  ok(/278.*272.*معك بالصندوق \$6/.test(await txt('[data-cash-eq]')), '② المعادلة: ' + await txt('[data-cash-eq]'));
  ok(await pg.evaluate(() => document.querySelector('[data-cash-stmt]').dataset.cashKey) === await pg.evaluate(() => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 7)), '② الفترة الافتراضية هالشهر');
  const rows = () => pg.evaluate(() => [...document.querySelectorAll('[data-cash-row]')].map((e) => [e.dataset.dir, e.innerText.replace(/\s+/g, ' ').trim()]));
  let R = await rows();
  ok(R.length === 4 && /وصلت/.test(R[0][1]) && /−\$250.*معك بالصندوق \$6/.test(R[0][1]) && /أخدت ربحك/.test(R[1][1]) && /معك بالصندوق \$256/.test(R[1][1]) && /#000002/.test(R[2][1]) && /\+\$250.*\$278/.test(R[2][1]) && /\+\$28.*معك بالصندوق \$28/.test(R[3][1]), '② الأحدث أوّلاً، جملة وحدة ومبلغ ورصيد بعد كلّ حركة: ' + JSON.stringify(R));
  ok(R[0][0] === 'out' && R[3][0] === 'in', '② دخل/طلع مميّزين');
  if (SHOT) await pg.screenshot({ path: SHOT + '/cash390.png', fullPage: true });
  // ③ تفاصيل بالنقر
  await pg.click('[data-cash-row="i' + U(2) + '"]'); let more = await txt('[data-cash-more]');
  ok(/82 12-12-2026#000002/.test(more) && /سامر/.test(more) && /\$40/.test(more) && /مو الدرج/.test(more), '③ نقرة ⇐ رقم الفاتورة · البائع · المدفوع برّا الدرج: ' + more);
  await pg.click('[data-cash-row="i' + U(2) + '"]'); ok(!(await vis('[data-cash-more]')), '③ نقرة تانية بتسكّرها');
  // ④ تصحيحات مخفيّة
  await pg.click('[data-cash-fix]'); R = await rows();
  ok(R.length === 7 && R.filter((x) => x[0] === 'void').length === 1 && R.some((x) => /حركة غلط انعكست/.test(x[1])), '④ «إظهار التصحيحات» ⇐ المعكوس وعكسه + المرفوضة (كانوا مخفيّين): ' + R.length);
  await pg.click('[data-cash-fix]');
  // ⑤ مربّع ⇐ فلتر
  await pg.click('[data-cash-cat="wd"]'); R = await rows(); ok(R.length === 1 && /بعتّ للإدارة/.test(R[0][1]), '⑤ كبسة «📤 للإدارة» ⇐ حركاتها بس');
  await pg.click('[data-cash-cat="wd"]');
  // ⑥ عملة العرض
  await pg.click('[data-cash-hero] [data-fx-disp="syp"]'); const syp = await txt('[data-cash-bal]'), rate = await pg.evaluate(() => GMTFx.rate());
  ok(syp.replace(/[^\d]/g, '') === String(6 * rate) && /S\.P/.test(syp), '⑥ زرّ S.P بيقلب الأرقام: ' + syp);
  await pg.click('[data-cash-hero] [data-fx-disp="usd"]');
  const feed = await txt('#bp-cash'); ok(!/ربح|كلفة/.test(feed.replace(/ربحك|ربحي \(العمولة\)|ربح قبضته/g, '')), '⑥ ولا «ربح الشركة/كلفة» بشاشة الموظّف (A1806 «ارباحه هي العمولات» · «ربحك» = عمولته، CEN-Y06)');
  ok(/فاتورة #000001 · زبون سرّي/.test(feed), '⑥ واسم الزبون جنب رقم فاتورته (seq 2854)');
  // ⑦ نفس الرقم بكلّ مكان
  const same = await pg.evaluate(async () => { const { R } = await _stmtFetch(); return [R.box, R.expected, R.B[R.B.length - 1].bal]; });
  ok(same.every((v) => v === 6) && !(await vis('[data-cash-bad]')), '⑦ statementCore = GMTCash.expected = آخر رصيد = 6: ' + same);
  await pg.evaluate(() => { const e = GMTCash.expected; window.__e = e; GMTCash.expected = (a, b) => Object.assign(e(a, b), { balance: 99 }); return setBranchTab('cash'); });
  ok(await vis('[data-cash-bad]'), '⑦ لو الرقمين اختلفوا ⇐ سطر أحمر «ما بيطابق»');
  await pg.evaluate(() => { GMTCash.expected = window.__e; });
  // ⑧ البضاعة
  await pg.click('#bp-tabs [data-bp="goods"]'); await pg.waitForSelector('#mv-body .mv-doc', { timeout: 15000 }).catch(() => {}); await pg.waitForSelector('[data-bp-goods]', { timeout: 15000 }).catch(() => {});
  const g = await txt('[data-bp-goods]');
  ok(/داخل 5 قطع/.test(g) && /طالع قطعة وحدة/.test(g) && /هلّق 28 قطعة/.test(g) && /أوّل الشهر 24 قطعة/.test(g) && await vis('#bp-goods #mv-body .mv-doc'), '⑧ البضاعة: 24 + 5 استلام − 1 مبيع = 28 (المخزون الحقيقي بالفرع) + سجلّ الحركة جوّا التبويب: ' + g.slice(0, 120));
  if (SHOT) await pg.screenshot({ path: SHOT + '/goods390.png', fullPage: true });
  ok(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), '⑧ بلا تمرير أفقي على 390');
  // ⑨ رجوع + تذكّر التبويب + المداخل
  await pg.click('#bp-back'); ok(await vis('#v-products') && !(await vis('#branch-stats-bar')), '⑨ «رجوع» ⇐ المنتجات');
  await pg.evaluate(() => openBranchPage()); ok(await vis('#bp-goods'), '⑨ بيتذكّر آخر تبويب');
  await pg.goBack(); await pg.waitForTimeout(400); ok(await vis('#v-products') && !(await vis('#branch-stats-bar')) && /pos\.html/.test(pg.url()), '⑨ رجوع الهاتف بيسكّر الصفحة وبيضلّ بنقطة البيع');
  await pg.evaluate(() => openSendRemit()); await pg.click('#sr-open-stmt'); await pg.waitForTimeout(800);
  ok(await vis('#bp-cash [data-cash-stmt]') && !(await vis('#gmt-send-remit')), '⑨ من «بعت للإدارة» ⇐ «من وين إجا هالرقم؟» ⇐ الكشف');
  // ⑩ F27: التوقيع من الكشف بيشتغل للآخر (نافذة التوقيع حقيقية · الرفع والحفظ على القاعدة الوهمية)
  await pg.click('[data-cash-full]'); await pg.waitForSelector('#gmt-mystmt #stmt-sign', { timeout: 15000 }).catch(() => {});
  const close = await pg.evaluate(() => (document.querySelector('#gmt-mystmt [data-stmt-eq]') || {}).innerText || '');
  ok(await vis('#gmt-mystmt #stmt-sign') && /6\.00/.test(close), '⑩ (F27) «كشفي للطباعة والتوقيع» ⇐ زرّ «✍️ وقّع على الكشف» ونفس الـ6');
  await pg.evaluate(() => { GMTSignPad.upload = async () => 'https://x.invalid/s.png'; window.__asked = 0; const a = GMTSignPad.ask; GMTSignPad.ask = (o) => { window.__asked++; window.__sum = o.summary; return Promise.resolve({ name: 'سامر', at: new Date().toISOString(), dataUrl: '' }); }; });
  await pg.click('#gmt-mystmt #stmt-sign'); await pg.waitForTimeout(1500);
  const sg = ((await H.call('/__dump', undefined, 'GET')).gmt_statement_signs || [])[0];
  ok(sg && sg.branch_key === BK && Number(sg.box_close) === 6 && sg.signer_name === 'سامر' && /6\.00/.test(await pg.evaluate(() => window.__sum || '')), '⑩ التوقيع انحفظ بنفس رقم الإقفال: ' + JSON.stringify(sg || {}).slice(0, 160));
  await pg.evaluate(() => document.querySelector('#gmt-mystmt #stmt-x').click());
  await pg.evaluate(() => openDailyClose()); await pg.waitForSelector('#daily-close-modal [aria-label="إغلاق"]', { timeout: 10000 }).catch(() => {});
  await pg.evaluate(() => document.querySelector('#daily-close-modal [aria-label="إغلاق"]').click()); await pg.waitForTimeout(300);
  ok(await pg.evaluate(() => !document.getElementById('daily-close-modal')), '⑩ زرّ إغلاق «تقفيل اليوم» بيسكّر (كان ميّت: متغيّر محلّي)');
  // ⑫ (POS-F30c · seq 2447) «صفحتي»: كم معي · كم سلّمت · كم عمولتي = نفس أرقام الصندوق و«كشفي» و«نظرة عامة» بالظبط
  await pg.evaluate(() => { closeBranchStats(); return openBranchPage('home'); }); await pg.waitForSelector('[data-ph="box"]', { timeout: 12000 }).catch(() => {});
  const hn = { box: await txt('[data-ph="box"]'), sent: await txt('[data-ph="sent"]'), comm: await txt('[data-ph="comm"]') };
  const hm = await pg.evaluate(async () => { const { R } = await _stmtFetch(), n = posMyNumbers(R); return { n, box: R.box, exp: R.expected, owed: R.owed }; });
  ok(/معك بالصندوق 6\.00/.test(hn.box) && Math.abs(hm.n.box - hm.exp) < 0.005 && Math.abs(hm.n.owed - hm.owed) < 0.005, '⑫ «معك بالصندوق» 6.00 = رصيد الصندوق المتوقَّع، والعمولة = كشفي: ' + JSON.stringify([hn, hm]));
  ok(Math.abs(hm.n.sentAll - 250) < 0.005 && /سلّمت هالشهر/.test(hn.sent), '⑫ «سلّمت» من الأوّل 250 = «مرحّل للإدارة» بنظرة عامة (بلا المرفوض ولا العمولة ولا المعكوس)');
  // ⑪ فشل القراءة = رسالة مو «صفر»
  await pg.route('**/rest/v1/branch_transfers**', (r) => r.fulfill({ status: 500, body: '{}' }));
  await pg.evaluate(() => { closeBranchStats(); document.getElementById('bp-cash').innerHTML = ''; return openBranchPage('cash'); });
  ok(/تعذّرت القراءة/.test(await txt('#bp-cash')) && !(await vis('[data-cash-bal]')), '⑪ الخادم وقع ⇐ «تعذّرت القراءة» مو رصيد غلط');
  ok(!errs.filter((e) => !/404|400|500|Failed|favicon|ERR_|cashstmt/.test(e)).length, 'بلا أخطاء JS: ' + errs.filter((e) => !/404|400|500|Failed|favicon|ERR_|cashstmt/.test(e)).slice(0, 2).join(' | '));
  await browser.close();
  if (SHOT) { const o = await H.open('pos.html', { init: H.STAFF_INIT, w: 1366, h: 800, mobile: false, wait: 7000 }); for (const t of ['overview', 'cash', 'goods']) { await o.pg.evaluate((x) => openBranchPage(x), t); await o.pg.waitForTimeout(1500); await o.pg.screenshot({ path: SHOT + '/' + t + '1366.png' }); } await o.browser.close(); }
  console.log(fail ? 'FAIL ' + fail + ' / ' + (pass + fail) : 'ALL PASS (' + pass + ')');
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
