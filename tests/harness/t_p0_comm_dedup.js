// (الخطّة الماليّة الموحّدة P0-أ · seq A1376) العمولة ما بتنكتب مرّتين لنفس المصدر — مفتاح origin_key فريد بالقاعدة
//  ① بيع وردّ العمولة ضاع (النت قطع بعد ما انسجّلت) ⇐ إعادة تلقائية ⇐ «مكرّر» = نجاح ⇐ سطور مرّة وحدة وبلا علامة «تعذّر»
//  ② نفس السطور مرّة تانية (مزامنة/ضغطتين) ⇐ مرفوضة ⇐ ما بتتضاعف
//  ③ عكس المرتجع نفسه مرّتين ⇐ واحد · مرتجع تاني شرعي (الصافي تغيّر) ⇐ بينسجّل
//  ④ كلّ مكان بيكتب عمولة جديدة بيحطّ مفتاح المصدر
const H = require('./h.js'), fs = require('fs'), path = require('path');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const dump = () => H.call('/__dump', undefined, 'GET');
const view = pg => pg.evaluate(() => (document.querySelector('.view.active') || {}).id || '');
const closeDialogs = async pg => { for (let i = 0; i < 5 && await pg.evaluate(() => !!document.querySelector('.gmtask-ov')); i++) { await pg.click('.gmtask-ov .gmtask-b.pri').catch(() => pg.keyboard.press('Escape')); await pg.waitForTimeout(200); } };
(async () => {
  const ROOT = path.join(__dirname, '../..'), rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
  /* ④ ثابت: كلّ POST على invoice_commissions بالكود الحيّ معه origin_key (إلّا أداة الفحص العميق — بيانات اختبار) */
  const miss = [];
  for (const f of ['pos.html', 'admin_pos.html', 'gmt-refund.js', 'gmt-staff.js']) {
    const s = rd(f); let i = -1;
    while ((i = s.indexOf("invoice_commissions'", i + 1)) !== -1) {
      const pre = s.slice(Math.max(0, i - 140), i), post = s.slice(i, i + 420);
      if (/POST|sbPostAdaptive\(|postAdaptive\(/.test(pre.slice(-90)) && !/origin_key/.test(post) && !(/^invoice_commissions', row,/.test(post) && /const row = \{[^;]*origin_key/.test(s.slice(Math.max(0, i - 1100), i))) && !/^invoice_commissions', rows, \{ keep: keep \}/.test(post)) miss.push(f + '@' + s.slice(0, i).split('\n').length);
    }
    const t = s.match(/postCommOnce\(/g) || []; if (f === 'pos.html' && t.length < 4) miss.push('pos.html: postCommOnce ' + t.length);
  }
  ok(!miss.length, '④ كلّ كتابة عمولة جديدة معها مفتاح المصدر: ' + JSON.stringify(miss));

  await H.seed();
  await H.call('/__opts', { unique_cols: { invoice_commissions: ['origin_key'] } });
  const [A] = await H.call('/rest/v1/products', [{ name: 'عدسة المفتاح', barcode: 'OKY1', price: 200, wholesale_price: 160, net_cost: 140, cost_price: 140, daraa: 90 }]);
  const { browser, pg, errs } = await H.open('pos.html', { init: H.STAFF_INIT, w: 390, mobile: true, wait: 7000 });

  /* ① بيع كامل والردّ ضاع */
  await H.call('/__opts', { drop_reply: ['invoice_commissions'] });
  await pg.evaluate(() => { newInvoice(); goTo('v-products'); }); await pg.waitForTimeout(300);
  await pg.evaluate(i => toggleProd(i), A.id); await pg.waitForTimeout(100);
  await pg.evaluate(() => { goTo('v-cart'); renderCart(); goTo('v-checkout'); renderCheckout(); }); await pg.waitForTimeout(300);
  await pg.fill('#custName', 'زبون المفتاح');
  await pg.evaluate(() => { if (validateCheckout()) { goTo('v-print'); renderPrint(); } }); await pg.waitForTimeout(300);
  await pg.click('#btn-save-invoice');
  for (let i = 0; i < 40 && (await view(pg)) !== 'v-success'; i++) { await pg.waitForTimeout(250); if (i === 16) await closeDialogs(pg); }
  await closeDialogs(pg);
  let D = await dump(); const inv = (D.invoices || []).find(x => x.customer_name === 'زبون المفتاح');
  let rows = (D.invoice_commissions || []).filter(c => inv && String(c.invoice_id) === String(inv.id));
  ok(inv && rows.length === 1 && Number(rows[0].amount) === 26 && rows[0].origin_key === 'sale:' + inv.id + ':0' && !/تعذّر تسجيل عمولة/.test(String(inv.notes || inv.review_note || '') + JSON.stringify(inv)),
    '① الردّ ضاع ⇐ عمولة وحدة (40 × 65% = 26$) بمفتاحها وبلا «تعذّر»: ' + JSON.stringify({ n: rows.length, k: rows[0] && rows[0].origin_key }));

  /* ② نفس السطور مرّة تانية */
  const r2 = await pg.evaluate(async id => postCommOnce([{ invoice_id: id, branch_key: 'daraa', amount: 20, created_by: 'auto', origin_key: 'sale:' + id + ':0' }], ['invoice_id', 'amount']), inv.id);
  D = await dump(); rows = (D.invoice_commissions || []).filter(c => String(c.invoice_id) === String(inv.id));
  ok(r2.ok && r2.dup && rows.length === 1, '② نفس العمولة مرّة تانية ⇐ «انسجّلت من قبل» وما تضاعفت: ' + JSON.stringify(r2));

  /* ③ عكس المرتجع */
  const rv = await pg.evaluate(async id => { const row = n => [{ invoice_id: id, branch_key: 'daraa', amount: -10, created_by: 'auto_refund_reversal', origin_key: 'refund:' + id + ':' + n }];
    const a = await postCommOnce(row('20.00'), ['invoice_id', 'amount']); const b = await postCommOnce(row('20.00'), ['invoice_id', 'amount']); const c = await postCommOnce(row('10.00'), ['invoice_id', 'amount']); return { a, b, c }; }, inv.id);
  D = await dump(); const neg = (D.invoice_commissions || []).filter(c => String(c.invoice_id) === String(inv.id) && Number(c.amount) < 0);
  ok(rv.a.ok && !rv.a.dup && rv.b.dup && rv.c.ok && !rv.c.dup && neg.length === 2, '③ نفس العكس مرّتين ⇐ واحد · مرتجع تاني (صافي جديد) ⇐ بينسجّل: ' + neg.length);

  const real = errs.filter(e => !/favicon|404|400|406|409|503|Failed to load|Failed to fetch|net::ERR/.test(e));
  ok(!real.length, 'لا أخطاء JS: ' + JSON.stringify(real.slice(0, 2)));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
