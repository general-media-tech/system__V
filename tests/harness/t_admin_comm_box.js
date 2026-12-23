// (POS-F41 · seq 2513) إدارة نقطة البيع: مربّعات العمولة (ناطرة سحب · انقبضت · ناطرة الزبون · ناطرة موافقتك) ⇐ فاتورة فاتورة، ونفس حساب نقطة البيع
const H = require('./h.js'), fs = require('fs'), path = require('path'); let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const ago = d => new Date(Date.now() - d * 864e5).toISOString(), SHOT = process.env.SHOT_DIR;
(async () => {
  await H.seed();
  const I = await H.call('/rest/v1/invoices', [['daraa', 1], ['daraa', 2], ['haleb', 3], ['daraa', 4], ['daraa', 5]].map(([b, n]) => ({ inv_number: '80 1-1#00000' + n, customer_name: 'زبون ' + n, total: 100, paid_amount: 100, remaining_amount: 0, branch_key: b, payment_status: 'paid', sale_type: 'نقدي', created_at: ago(2) })));
  const c = (i, amount, o) => Object.assign({ invoice_id: I[i].id, branch_key: I[i].branch_key, amount, approved: true, paid: false, awaiting_collection: false, zeroed: false, created_at: ago(2) }, o);
  await H.call('/rest/v1/invoice_commissions', [c(0, 7, {}), c(1, 10, { paid: true, paid_at: ago(1), settlement_id: 4 }), c(2, 5, { approved: false }), c(3, 9, { awaiting_collection: true }), c(4, 50, { zeroed: true })]);
  await H.call('/rest/v1/branch_transfers', [{ branch_key: 'daraa', type: 'expense', kind: 'commission', status: 'received', amount: -10, settlement_id: 4, created_at: ago(1) }]);
  const { browser, pg, errs } = await H.open('admin_pos.html', { w: 390, h: 844, wait: 6000 });
  await pg.waitForSelector('[data-commsq-row]', { timeout: 15000 });
  const sq = () => pg.evaluate(() => Object.fromEntries([...document.querySelectorAll('[data-commsq-row] [data-commsq]')].filter(b => !b.closest('#gmt-commbox')).map(b => [b.dataset.commsq, b.innerText.replace(/\s+/g, ' ')])));
  let t = await sq(); ok(/7\.00/.test(t.wait) && /10\.00/.test(t.got) && /9\.00/.test(t.cust) && /5\.00/.test(t.ask), '① المربّعات: ' + JSON.stringify(t));
  if (SHOT) await (await pg.$('[data-commsq-row]')).scrollIntoViewIfNeeded(), await pg.screenshot({ path: SHOT + '/admcomm.png' });
  await pg.evaluate(() => document.querySelector('[data-commsq="got"]').click()); await pg.waitForSelector('#gmt-commbox [data-cb-row]');
  let rows = await pg.evaluate(() => [...document.querySelectorAll('#gmt-commbox [data-cb-row]')].map(r => r.dataset.cbRow + ':' + r.innerText.replace(/\s+/g, ' '))); ok(rows.length === 1 && /^got/.test(rows[0]) && /درعا/.test(rows[0]) && /من الصندوق/.test(rows[0]), '② كبسة على «انقبضت» ⇐ فاتورتها بس: ' + rows);
  await pg.evaluate(() => document.querySelector('#gmt-commbox [data-commsq="got"]').click()); rows = await pg.evaluate(() => document.querySelectorAll('#gmt-commbox [data-cb-row]').length); ok(rows === 4, '② كبسة تانية ⇐ الكلّ بلا المصفّرة: ' + rows);
  if (SHOT) await pg.screenshot({ path: SHOT + '/admcomm2.png' });
  ok(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), '③ بلا تمرير أفقي'); await pg.keyboard.press('Escape'); await pg.waitForTimeout(200); ok(!(await pg.$('#gmt-commbox')), '③ Esc بيسكّر');
  // نفس حساب نقطة البيع: نشغّل دالّتها نفسها على نفس الصفوف
  const src = fs.readFileSync(path.join(__dirname, '../../pos.html'), 'utf8'), a = src.indexOf('function posCommGroups('), b = src.indexOf('\n}\n', a) + 2;
  const same = await pg.evaluate((fn) => { const P = (0, eval)('(' + fn + ')'), x = P(allComm, allInvoices, allTransfers).sum, y = GMTCommBox.groups(allComm, allInvoices, allTransfers).sum, k = o => Object.keys(o).sort().map(z => z + o[z].v + '/' + o[z].n).join(); return [k(x), k(y)]; }, src.slice(a, b)); ok(same[0] === same[1] && same[0].length > 5, '④ نفس أرقام نقطة البيع: ' + same[0]);
  const js = errs.filter(e => !/Failed to load|favicon|404/.test(e)); ok(!js.length, 'بلا أخطاء: ' + js.slice(0, 2));
  await browser.close(); console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
