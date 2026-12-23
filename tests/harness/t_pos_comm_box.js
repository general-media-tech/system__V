// (POS-F42 · seq 2514) بضاعة «كشفي» = المخزون الحقيقي (مو مجموع المستندات) والمعادلة بتطابق · عمولة فاتورة الأدمن بنقطة فيها موظّف واحد بتبيّن للموظّف
// (POS-F41 · seq 2513) مربّع العمولات: ناطرة سحب / قبضتها / ناطرة الزبون / ناطرة موافقة — ومجموع «ناطرة سحب» = نفس رقم الكشف
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
/* أوّل أسبوع التحاسب (خميس) بتوقيت دمشق — التواريخ بتضلّ جوّاه أيّ يوم وساعة انشغّل الفحص */
const W0 = (() => { const d = new Date(Date.now() + 3 * 36e5); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - ((d.getUTCDay() - 4 + 7) % 7)) - 3 * 36e5; })();
const ago = d => new Date(Date.now() - W0 > 4 * 864e5 ? Date.now() - d * 864e5 : W0 + (Date.now() - W0) / (1 + d)).toISOString(), SHOT = process.env.SHOT;
(async () => {
  await H.seed(); const B = 'daraa', ME = 'كاشير درعا';
  const P = await H.call('/rest/v1/products', [{ name: 'أ', barcode: 'CB1', price: 100, wholesale_price: 80, daraa: 12 }, { name: 'ب', barcode: 'CB2', price: 50, wholesale_price: 40, daraa: 3 }]);
  const mv = (p, d, reason, ref_type, ref_id, days) => ({ branch_key: B, item_id: String(p.id), delta: d, reason, ref_type, ref_id, created_at: ago(days) });
  const T = await H.call('/rest/v1/branch_stock_transfers', [{ transfer_number: 'TRF-90001', from_branch: 'haleb', to_branch: B, status: 'received', received_at: ago(0.2), created_at: ago(0.3) }, { transfer_number: 'TRF-90002', from_branch: 'rebuild', to_branch: B, status: 'received', received_at: ago(0.2), created_at: ago(0.3) }]);
  await H.call('/rest/v1/stock_moves', [mv(P[0], 6, 'transfer_in', 'transfer_in', T[0].id, 0.2), mv(P[0], 2, 'transfer_in', 'transfer_in', T[1].id, 0.19), mv(P[1], -1, 'sale', 'sale', null, 0.1), mv(P[1], 1, 'return', 'return', null, 0.09), mv(P[1], -2, 'sale', 'sale', null, 0.08)]);
  const I = await H.call('/rest/v1/invoices', [1, 2, 3, 4, 5].map(n => ({ inv_number: '82 1-1#00000' + n, customer_name: 'زبون ' + n, total: 100, paid_amount: 100, remaining_amount: 0, branch_key: B, payment_status: 'paid', sale_type: 'نقدي', cashier_name: ME, created_at: ago(3) })));
  const c = (i, amount, o) => Object.assign({ invoice_id: I[i].id, branch_key: B, amount, approved: true, paid: false, awaiting_collection: false, created_at: ago(2) }, o);
  await H.call('/rest/v1/invoice_commissions', [c(0, 7, { cashier_name: ME }), c(1, 10, { cashier_name: null, paid: true, paid_at: ago(1), settlement_id: 4 }), c(2, 16, { cashier_name: null }), c(2, -16, { cashier_name: 'الأدمن محمد' }), c(3, 9, { cashier_name: ME, awaiting_collection: true }), c(4, 5, { cashier_name: ME, approved: false })]);
  await H.call('/rest/v1/branch_transfers', [{ branch_key: B, type: 'expense', kind: 'commission', status: 'received', amount: -10, settlement_id: 4, created_at: ago(1) }, { branch_key: B, type: 'expense', status: 'received', amount: -4, note: 'مصروف: أجور تحويل', created_at: ago(1) }]);
  /* أوردر شحن 945 انقبض (التحصيل بيدخل الصندوق بلا ما يعدّل الفاتورة) + أوردر 60 لسّا ناطر ⇒ المجمّد 60 بس */
  const [S1, S2] = await H.call('/rest/v1/invoices', [945, 60].map((v, n) => ({ inv_number: '80 1-1#00001' + n, customer_name: 'شحن ' + n, total: v, paid_amount: 0, remaining_amount: v, branch_key: B, payment_status: 'unpaid', sale_type: 'آجل (شحن)', cashier_name: 'الأدمن محمد', created_at: ago(2) })));
  await H.call('/rest/v1/branch_transfers', [{ branch_key: B, type: 'collection', status: 'pending', amount: 945, note: 'تحصيل شحن — invoice_id=' + S1.id, created_at: ago(1) }]);
  const { browser, pg, errs } = await H.open('pos.html', { init: H.STAFF_INIT, w: 390, h: 844, mobile: true, wait: 6000 });
  const D = await pg.evaluate(async () => { const d = await _stmtFetch(), g = GMTSettlements.statementMonth(d.R, thisM()).goods; function thisM() { return new Date(Date.now() + 3 * 36e5).toISOString().slice(0, 7); }
    return { me: currentUser.display_name, mine: d.mine, admin: d.admin, owed: d.R.owed, q: g.closeQ, v: g.closeV, o: g.openQ, k: g.k, err: d.goodsErr && d.goodsErr.message, real: (allProducts || []).reduce((t, p) => t + (p._is_offer ? 0 : Number(p.daraa) || 0), 0) }; });
  ok(D.q === D.real && !D.err, 'البضاعة بالكشف = المخزون الحقيقي: ' + D.q + ' = ' + D.real);
  ok(D.k.in[0] === 6 && D.k.sale[0] === -3 && D.k.ref[0] === 1, 'داخل 6 من الفرع التاني · مبيع 3 · مرتجع 1: ' + JSON.stringify(D.k));
  ok(D.o + Object.values(D.k).reduce((s, x) => s + x[0], 0) === D.q, 'أوّل الشهر + الحركات (مع الجرد) = هلّق');
  ok(D.owed === 7, 'باقي للموظّف 7 = فواتيره وفواتير الأدمن بنقطته: ' + D.owed + ' (' + D.me + ')');
  await pg.evaluate(() => openBranchPage('home')); await pg.waitForSelector('[data-ph="comm"]', { timeout: 15000 });
  const tile = await pg.evaluate(() => { const e = document.querySelector('[data-ph="comm"]'); return [e.dataset.commSt, e.innerText.replace(/\s+/g, ' ')]; });
  ok(tile[0] === 'wait' && /7\.00/.test(tile[1]), '«صفحتي»: مربّع العمولة بلون «ناطرة سحب» 7$: ' + tile[1]);
  if (SHOT) await pg.screenshot({ path: SHOT + '/comm_home.png' });
  await pg.click('[data-ph="comm"]'); await pg.waitForSelector('[data-cb="wait"]', { timeout: 15000 });
  const t = await pg.evaluate(() => Object.fromEntries([...document.querySelectorAll('[data-cb]')].map(b => [b.dataset.cb, b.querySelector('b').textContent + '|' + b.querySelector('i').textContent])));
  ok(/^7\.00/.test(t.wait) && /^10\.00/.test(t.got) && /^9\.00/.test(t.cust) && /^5\.00/.test(t.ask), 'المربّعات: ' + JSON.stringify(t));
  const rows = await pg.evaluate(() => [...document.querySelectorAll('[data-cb-row]')].map(r => r.dataset.cbRow + ':' + r.innerText.replace(/\s+/g, ' ')));
  ok(rows.length === 5 && rows.some(r => /^got/.test(r) && /من الصندوق/.test(r)) && rows.some(r => /^back/.test(r)), 'كلّ فاتورة سطر بلونها · المقبوضة «من الصندوق» · المرتجعة رمادي: ' + rows.join(' / '));
  if (SHOT) await pg.screenshot({ path: SHOT + '/comm_box.png' });
  await pg.click('[data-cb="got"]'); ok(await pg.evaluate(() => document.querySelectorAll('[data-cb-row]').length === 1 && document.querySelector('[data-cb="got"]').getAttribute('aria-pressed') === 'true'), 'كبسة على المربّع ⇒ فواتيره بس');
  ok(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1 && !/[\u{1F300}-\u{1FAFF}]/u.test(document.querySelector('.cb-box').innerText)), 'بلا إيموجي وبلا تمرير أفقي على الموبايل');
  await pg.goBack({ timeout: 3000 }).catch(() => {}); await pg.waitForTimeout(600);
  ok(await pg.evaluate(() => !document.getElementById('pos-comm-box') && /pos\.html/.test(location.href)), 'الرجوع بيسكّر النافذة بس');
  await pg.evaluate(() => openBranchPage('overview')); await pg.waitForFunction(() => /\d/.test(document.getElementById('bs-comm-due').textContent), null, { timeout: 15000 }).catch(() => {});
  const ov = await pg.evaluate(() => ['bs-frozen', 'bs-comm-due', 'bs-comm-paid', 'bs-comm-total', 'bs-comm-unpaid-sub', 'bs-pending', 'bs-expenses'].map(i => document.getElementById(i).textContent.replace(/\s+/g, ' ')));
  ok(/ 60\.00/.test(ov[0]) && / 1 /.test(ov[0]), 'النظرة العامة: أوردر انقبض ما بيضلّ «مجمّد» — ' + ov[0]);
  ok(/^7\.00/.test(ov[1]) && /^10\.00/.test(ov[2]) && /^31\.00/.test(ov[3]) && /14\.00/.test(ov[4]) && /^1431\.00/.test(ov[5]) && /^4\.00/.test(ov[6]), 'النظرة العامة: ناطرة سحب 7 · قبضت 10 من 31 · الصندوق 500 + 945 − 10 − 4 مصروف · المصاريف 4: ' + ov.slice(1));
  if (SHOT) await pg.screenshot({ path: SHOT + '/ov.png' });
  await pg.evaluate(() => closeBranchStats());
  await pg.evaluate(() => openMyStatement()); await pg.waitForSelector('#gmt-mystmt [data-stmt-commsq]', { timeout: 15000 });
  const sq = await pg.evaluate(() => [...document.querySelectorAll('#gmt-mystmt [data-stmt-commsq] [data-sq]')].map(e => e.dataset.sq + ':' + e.querySelector('b').textContent));
  ok(/^wait:.*7/.test(sq[0]) && /^got:.*10/.test(sq[1]), 'بالكشف: مربّع «ناطرة سحب» 7 ومربّع «قبضت» 10: ' + sq);
  ok(/جرد وتصحيح/.test(await pg.evaluate(() => (document.querySelector('#gmt-mystmt [data-stmt-goods]') || {}).textContent || '')), 'بالكشف: سطر «جرد وتصحيح» ⇒ معادلة البضاعة بتطابق');
  if (SHOT) { await pg.evaluate(() => document.querySelector('#gmt-mystmt [data-stmt-comm]').scrollIntoView({ block: 'center' })); await pg.screenshot({ path: SHOT + '/comm_stmt.png' }); }
  await pg.click('#gmt-mystmt [data-stmt-commbox]'); await pg.waitForSelector('[data-cb="wait"]', { timeout: 15000 }); ok(true, 'زرّ «فاتورة فاتورة» بيفتح المربّعات فوق الكشف');
  await pg.click('#pos-comm-box .cb-x'); await pg.waitForTimeout(400);
  await H.call('/rest/v1/invoice_commissions', [c(0, 3, { cashier_name: 'موظّف تاني' })]);
  ok(await pg.evaluate(async () => { const d = await _stmtFetch(); return d.mine === currentUser.display_name || !d.comms.some(x => x.cashier_name === currentUser.display_name); }), 'نقطة بموظّفين ⇒ كلّ واحد عمولته بس (متل قبل)');
  const real = errs.filter(e => !/status of|Failed to load resource|favicon|net::ERR/.test(e)); ok(!real.length, 'بلا أخطاء JS ' + real.slice(0, 2).join(' / '));
  await browser.close(); console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('✘ ' + e.message); process.exit(1); });
