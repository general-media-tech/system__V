// (SH-F23) نافذة بتنرسم من جديد بنفس id ⇒ بتاخد محلّ القديمة (كانت تتكدّس: لوحة التسويات تطلع تحتها نسخة بأرقام قديمة)
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed(); const at = h => new Date(Date.now() - h * 36e5).toISOString();
  await H.call('/rest/v1/branch_transfers', [{ id: 7701, branch_key: 'daraa', amount: 80, status: 'pending', type: 'remit', kind: 'pos_sent', created_at: at(2) }]);
  await H.call('/rest/v1/invoice_commissions', [{ id: 851, invoice_id: 1, branch_key: 'daraa', cashier_name: 'هاني', amount: 5, approved: true, paid: false, created_at: at(5) }]);
  const { browser, pg, errs } = await H.open('admin_pos.html', { init: H.ADMIN_INIT, w: 390, h: 700, mobile: true, wait: 5000 });
  const n = () => pg.evaluate(() => document.querySelectorAll('#settl-ov').length);
  await pg.evaluate(() => GMTSettlements.open('daraa')); await pg.waitForTimeout(300); ok(await n() === 1, 'اللوحة مفتوحة مرّة');
  await pg.evaluate(() => { const o = document.getElementById('settl-ov'); o.scrollTop = 150; window.__s = o.scrollTop; });
  for (let i = 0; i < 3; i++) await pg.selectOption('#st-cashier', { index: i % 2 }); await pg.waitForTimeout(300);
  ok(await n() === 1, 'بعد ٣ تغييرات موظّف: نسخة وحدة (كانت ٤)');
  ok(await pg.evaluate(() => document.getElementById('settl-ov').scrollTop === __s), 'مكان التمرير ما نطّ لفوق');
  await pg.click('[data-sent-ok]'); await pg.waitForSelector('#wd-go', { timeout: 6000 }); ok(true, '«✅ استلمت» بيفتح التأكيد');
  const r = await pg.evaluate(() => {
    const L = []; const A = GMTModal.open({ id: 'zz-a', title: 'أ', onClose: w => L.push('A:' + w) }), B = GMTModal.open({ id: 'zz-b', title: 'ب' }), A2 = GMTModal.open({ id: 'zz-a', title: 'أ٢' });
    const o = { why: L.join(), a: document.querySelectorAll('#zz-a').length, b: document.querySelectorAll('#zz-b').length, title: document.querySelector('#zz-a .gmt-modal-title').textContent, top: GMTModal.top() === A2 };
    A2.close(); B.close(); const c = GMTModal.open({ title: 'بلا id' }), d = GMTModal.open({ title: 'بلا id' }); o.free = [c, d].filter(z => z.el.isConnected).length; d.close(); c.close(); return o;
  });
  ok(r.a === 1 && r.b === 1 && r.title === 'أ٢' && r.top && r.why === 'A:replaced', 'نفس id ⇒ وحدة جديدة فوق، والقديمة بتخبّر صاحبها · غيرها ما بينلمس ' + JSON.stringify(r));
  ok(r.free === 2, 'نوافذ بلا id بتضلّ تتراكب عادي');
  const E = errs.filter(e => !/Failed to load|status of/.test(e)); ok(!E.length, 'لا أخطاء JS ' + E.slice(0, 2).join('|'));
  await browser.close(); console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
