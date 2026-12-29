// (POS-S01f · A1806/A1811) «📤 بعت للإدارة»: الموظّف بيسجّل بصورة إجباريّة ⇐ pending بالطريق ⇐ الأدمن «✅ استلمت» / «✗ ما وصل».
const H = require('./h.js');
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) { pass++; console.log('  ✔ ' + m); } else { fail++; console.log('  ✘ ' + m); } };
const BK = 'daraa';
const seedBox = async (sent) => {
  await H.seed();
  await H.call('/rest/v1/invoices', [{ id: 9201, inv_number: 'T-1', branch_key: BK, branch_name: 'درعا', total: 300, paid_amount: 300, remaining_amount: 0, payment_status: 'paid', customer_name: 'زبون', created_at: '2026-12-10T10:00:00Z' }]);
  if (sent) await H.call('/rest/v1/branch_transfers', [{ id: 7701, branch_key: BK, type: 'remit', kind: 'pos_sent', status: 'pending', amount: 250, method: 'شام كاش', receipt_url: 'po-docs:po/cash-daraa/1_x.jpg', sent_by: 'سامر', note: '📤 بعته الموظّف', created_at: '2026-12-12T10:00:00Z' }]);
};
const dump = async () => { const d = await H.call('/__dump', undefined, 'GET'); return { trs: (d.branch_transfers || []).filter(t => t.branch_key === BK), st: (d.gmt_settlements || []).filter(t => t.branch_key === BK) }; };
async function admin(act) {
  const { browser, pg, errs } = await H.open('admin_pos.html', { init: H.ADMIN_INIT + `;window.GMTSandbox={active:true};`, w: 390, h: 860, wait: 6000 });
  await pg.waitForFunction(() => window.branches && window.branches.length && window.allTransfers, null, { timeout: 20000 }).catch(() => {});
  await pg.evaluate((bk) => GMTSettlements.open(bk), BK); await pg.waitForTimeout(800);
  const r = await act(pg); await browser.close(); return { r, errs: errs.filter(e => !/404|400|Failed|favicon|ERR_/.test(e)) };
}
const answer = async (pg) => { await pg.waitForTimeout(1800); const m = await pg.evaluate(() => (document.querySelector('.gmtask-bd') || {}).textContent || ''); if (await pg.$('.gmtask-ov .gmtask-b.pri')) await pg.click('.gmtask-ov .gmtask-b.pri').catch(() => {}); return m; };
(async () => {
  // ① الأدمن بيشوف الناطرة ⇐ «✅ استلمت» ⇐ الصفّ نفسه بيصير received (ما في remit جديد)
  await seedBox(true);
  let A = await admin(async (pg) => {
    const list = await pg.evaluate(() => (document.getElementById('st-sent') || {}).innerText || '');
    await pg.click('[data-sent-ok="7701"]'); await pg.waitForSelector('#wd-go', { timeout: 8000 });
    const rec = await pg.$eval('#wd-rec', e => e.value);
    const banner = await pg.evaluate(() => document.getElementById('st-dlg').innerText);
    await pg.click('#wd-go'); const msg = await answer(pg); return { list, rec, banner, msg };
  });
  let D = await dump();
  ok(/ناطرة تأكيدك \(1\)/.test(A.r.list) && /250/.test(A.r.list), '① قائمة «📤 ناطرة تأكيدك» بتبيّن 250');
  ok(A.r.rec === '250.00' && /كتب إنّه بعت/.test(A.r.banner), '① نافذة السحب مفتوحة على 250 مع تنبيه «الموظّف كتب»');
  ok(D.trs.length === 1 && D.trs[0].id === 7701 && D.trs[0].status === 'received' && Number(D.trs[0].amount) === 250 && D.trs[0].settlement_id === D.st[0].id, '① الصفّ 7701 صار received ومختوم بالتسوية — بلا remit مكرّر: ' + JSON.stringify(D.trs.map(t => [t.id, t.status, t.amount])));
  ok(D.st.length === 1 && Number(D.st[0].cash_after) === 50, '① الصندوق بعدها 50 (300 − 250)');
  // ② وصل أقلّ: 240 ⇐ المبلغ بيتصحّح والملاحظة بتحفظ اللي كتبه الموظّف
  await seedBox(true);
  A = await admin(async (pg) => { await pg.click('[data-sent-ok="7701"]'); await pg.waitForSelector('#wd-go'); await pg.fill('#wd-rec', '240'); await pg.dispatchEvent('#wd-rec', 'input'); await pg.click('#wd-go'); return { msg: await answer(pg) }; });
  D = await dump();
  ok(D.trs.length === 1 && Number(D.trs[0].amount) === 240 && /الموظّف كتب/.test(D.trs[0].note || ''), '② وصل 240 بدل 250 ⇐ المبلغ 240 والملاحظة فيها «الموظّف كتب 250»');
  // ③ «✗ ما وصل» بسبب ⇐ cancelled ⇐ بيرجع للصندوق
  await seedBox(true);
  A = await admin(async (pg) => {
    await pg.click('[data-sent-no="7701"]'); await pg.waitForTimeout(500);
    const inp = await pg.$('.gmtask-ov input, .gmtask-ov textarea'); if (inp) await inp.fill('ما وصلني شي'); await pg.click('.gmtask-ov .gmtask-b.pri').catch(() => {});
    return { msg: await answer(pg) };
  });
  D = await dump();
  ok(D.trs.length === 1 && D.trs[0].status === 'cancelled' && /ما وصل/.test(D.trs[0].note || '') && D.st.length === 0, '③ «ما وصل» ⇐ cancelled بالسبب وبلا تسوية');
  // ④ تأكيد من جهازين: التاني ما بيكتب
  await seedBox(true);
  A = await admin(async (pg) => {
    await pg.click('[data-sent-ok="7701"]'); await pg.waitForSelector('#wd-go');
    await H.call('/rest/v1/branch_transfers?id=eq.7701', { status: 'received' }, 'PATCH');
    await pg.click('#wd-go'); return { msg: await answer(pg) };
  });
  D = await dump();
  ok(D.st.length === 0 && D.trs.length === 1, '④ انأكّد من جهاز تاني ⇐ ولا تسوية ولا صفّ جديد: ' + A.r.msg.slice(0, 60));
  ok(!A.errs.length, 'بلا أخطاء JS (أدمن): ' + A.errs.slice(0, 2).join(' | '));
  // ⑤ نقطة البيع: بلا صورة ما بينحفظ · بلا نت ما بينحفظ · بصورة ⇐ pending والصندوق بينزل
  await seedBox(false);
  const { browser, pg, errs } = await H.open('pos.html', { init: H.STAFF_INIT, w: 390, h: 860, wait: 7000 });
  await pg.waitForFunction(() => typeof openSendRemit === 'function' && window.branch && branch.key, null, { timeout: 20000 }).catch(() => {});
  await pg.evaluate(() => openSendRemit()); await pg.waitForSelector('#sr-save');
  await pg.fill('#sr-amount', '100'); await pg.click('#sr-save'); await pg.waitForTimeout(600);
  const e1 = await pg.$eval('#sr-err', e => e.textContent);
  await pg.evaluate(() => { window._posUploadCashReceipt = async () => 'po/cash-daraa/t_1.jpg'; document.getElementById('gmt-send-remit')._setFile(new Blob(['x'], { type: 'image/jpeg' })); Object.defineProperty(navigator, 'onLine', { get: () => false, configurable: true }); });
  await pg.click('#sr-save'); await pg.waitForTimeout(600);
  const d2 = await dump(); const e2 = await pg.evaluate(async () => (await GMTOfflineOps.list()).map(x => x.type).join());
  await pg.evaluate(async () => { for (const x of await GMTOfflineOps.list()) await GMTOfflineOps.remove(x.id); });   /* (POS-F53) الفحص التالي: إرسال عادي */
  await pg.fill('#sr-amount', '100'); await pg.evaluate(() => document.getElementById('gmt-send-remit')._setFile(new Blob(['x'], { type: 'image/jpeg' })));
  await pg.evaluate(() => { Object.defineProperty(navigator, 'onLine', { get: () => true, configurable: true }); });
  await pg.click('#sr-save'); await pg.waitForTimeout(4500);
  const d3 = await dump(); const e3 = await pg.$eval('#sr-err', e => e.textContent); if (e3) console.log('   sr-err:', e3); const box = await pg.$eval('#sr-box', e => e.innerText); const list = await pg.$eval('#sr-list', e => e.innerText);
  const wide = await pg.evaluate(() => document.querySelector('#gmt-send-remit > div').scrollWidth <= 390);
  await browser.close();
  ok(/إجباريّة/.test(e1), '⑤ بلا صورة ⇐ «صورة التحويل إجباريّة» وما في حفظ');
  ok(e2 === 'remit' && d2.trs.length === 0, '⑤ بلا نت ⇐ ولا POST، وبينحفظ عالجهاز (POS-F53): ' + e2);
  const t = d3.trs[0] || {};
  ok(d3.trs.length === 1 && t.kind === 'pos_sent' && t.status === 'pending' && t.type === 'remit' && Number(t.amount) === 100 && t.receipt_url === 'po-docs:po/cash-daraa/t_1.jpg', '⑤ انكتب pos_sent pending 100 مع مسار الصورة الخاصّ: ' + JSON.stringify([t.kind, t.status, t.amount, t.receipt_url]));
  ok(/200\.00/.test(box) && /بالطريق/.test(box) && /100\.00/.test(list), '⑤ الصندوق نزل لـ 200 و100 «بالطريق»: ' + box.replace(/\s+/g, ' '));
  ok(wide, '⑤ النافذة بتساع شاشة 390');
  ok(!errs.filter(e => !/404|400|Failed|favicon|ERR_/.test(e)).length, 'بلا أخطاء JS (نقطة البيع)');
  console.log(fail ? 'FAIL ' + fail + ' / ' + (pass + fail) : 'ALL PASS (' + pass + ')');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
