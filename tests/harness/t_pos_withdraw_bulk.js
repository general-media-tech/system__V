// (POS-S01e) نافذة «💵 سحب من الصندوق» الجماعية بأدمن النقاط: الحالات + الصفوف المكتوبة بالضبط + الختم + الحماية.
const H = require('./h.js');
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) { pass++; console.log('  ✔ ' + m); } else { fail++; console.log('  ✘ ' + m); } };
const BK = 'daraa';
async function scenario(label, setup, act) {
  await H.seed(); await H.call('/__opts', { box_fn: !process.env.BOX_OLD, box_lose_reply: label === 'lost' ? 1 : 0 });
  await H.call('/rest/v1/invoices', [{ id: 9101, inv_number: 'T-1', branch_key: BK, branch_name: 'درعا', total: 300, paid_amount: 300, remaining_amount: 0, payment_status: 'paid', customer_name: 'زبون', created_at: '2026-12-10T10:00:00Z' }]);
  await H.call('/rest/v1/invoice_commissions', [
    { id: 8101, invoice_id: 9101, branch_key: BK, amount: 15, approved: true, paid: false, cashier_name: 'سمر', created_at: '2026-12-10T10:00:00Z' },
    { id: 8102, invoice_id: 9101, branch_key: BK, amount: 5, approved: false, paid: false, cashier_name: 'سمر', created_at: '2026-12-10T10:00:00Z' },
    { id: 8103, invoice_id: 9101, branch_key: BK, amount: 4, approved: false, paid: false, awaiting_collection: true, cashier_name: 'سمر', created_at: '2026-12-10T10:00:00Z' }]);
  if (setup) await setup();
  const { browser, pg, errs } = await H.open('admin_pos.html', { init: H.ADMIN_INIT + `;window.GMTSandbox={active:true};`, w: 390, h: 860, wait: 6000 });
  await pg.waitForFunction(() => window.branches && window.branches.length && window.allInvoices && window.allInvoices.length, null, { timeout: 20000 }).catch(() => {});
  await pg.evaluate((bk) => { GMTSettlements.open(bk); GMTSettlements.doWithdraw(); }, BK);
  await pg.waitForSelector('#wd-go', { timeout: 8000 });
  /* (B1880 · P64) ما في اختيار افتراضي لمصدر العمولة: الزرّ مقفول لحتى يختار المالك */
  const init = await pg.evaluate(() => ({ dis: document.getElementById('wd-go').disabled, need: !!document.querySelector('[data-wd-need-cm]') }));
  if (label !== 'box') { await pg.click('.wd-cm[data-cm="debt"]'); await pg.waitForTimeout(150); }
  const r = await act(pg); r.init = init;
  const d = await H.call('/__dump', undefined, 'GET');
  const trs = (d.branch_transfers || []).filter(t => t.branch_key === BK);
  const st = (d.gmt_settlements || []).filter(t => t.branch_key === BK);
  const cm = Object.fromEntries((d.invoice_commissions || []).map(c => [c.id, c]));
  await browser.close();
  return { r, trs, st, cm, errs: errs.filter(e => !/404|400|Failed|favicon|ERR_/.test(e)) };
}
const go = async (pg) => { await pg.click('#wd-go'); await pg.waitForTimeout(2500); const msg = await pg.evaluate(() => (document.querySelector('.gmtask-bd') || {}).textContent || ''); if (await pg.$('.gmtask-ov .gmtask-b.pri')) await pg.click('.gmtask-ov .gmtask-b.pri'); return msg; };
(async () => {
  // ① الافتراضي: العمولة دين + اعتماد الناطرة + سحب كامل 300
  let R = await scenario('full', null, async (pg) => {
    const prev = await pg.evaluate(() => document.getElementById('wd-prev').innerText);
    const net = await pg.evaluate(() => document.getElementById('wd-net').innerText);
    const msg = await go(pg); return { prev, net, msg };
  });
  ok(R.r.init.dis && R.r.init.need, '(B1880) بلا اختيار افتراضي: «سجّل السحب» مقفول ورسالة «اختار» ظاهرة');
  ok(/20\.00/.test(R.r.net), '① صافي العمولات = 15 معتمدة + 5 ناطرة (المعلّقة 4 ما بتدخل): ' + R.r.net.replace(/\s+/g, ' '));
  ok(/سحب كامل/.test(R.r.prev), '① المعاينة «سحب كامل»');
  ok(R.trs.length === 1 && R.trs[0].type === 'remit' && Number(R.trs[0].amount) === 300 && R.trs[0].status === 'received', '① انكتب remit 300 بس: ' + JSON.stringify(R.trs.map(t => [t.type, t.amount])));
  ok(R.st.length === 1 && R.st[0].kind === 'withdraw_bulk' && Number(R.st[0].cash_after) === 0 && Number(R.st[0].owed_after) === 20, '① تسوية withdraw_bulk · صندوق بعدها 0 · بذمّتك 20');
  ok(R.cm[8102].approved === true && !R.cm[8101].paid && !R.cm[8103].approved, '① الناطرة انعتمدت · ما في ختم دفع · المعلّقة ما انلمست');
  ok(/انسجّل GMT-S-/.test(R.r.msg), '① رسالة نجاح برقم التسوية');
  // ② العمولة محصّلة من الصندوق: comm_box 20 + remit 280 + ختم
  R = await scenario('box', null, async (pg) => {
    await pg.click('.wd-cm[data-cm="box"]'); await pg.waitForTimeout(200);
    const v = await pg.$eval('#wd-rec', e => e.value); const msg = await go(pg); return { v, msg };
  });
  ok(R.r.v === '280.00', '② المطلوب تلقائياً 280 (300 − 20)');
  const ty = R.trs.map(t => t.type + ':' + Number(t.amount)).join(',');
  ok(ty === 'comm_box:20,remit:280', '② الصفوف بالترتيب comm_box 20 ثمّ remit 280: ' + ty);
  ok(R.cm[8101].paid === true && R.cm[8102].paid === true && R.cm[8101].settlement_id === R.st[0].id && R.cm[8103].paid !== true, '② العمولات انختمت برقم التسوية (المعلّقة لا)');
  ok(Number(R.st[0].owed_after) === 0, '② بذمّتك بعدها 0');
  // ③ سحب لقدّام بلا رصيد: الصندوق سالب
  R = await scenario('adv', null, async (pg) => {
    await pg.fill('#wd-rec', '350'); await pg.dispatchEvent('#wd-rec', 'input'); await pg.waitForTimeout(200);
    const prev = await pg.evaluate(() => document.getElementById('wd-prev').innerText);
    /* (seq 2487) الزيادة لازم تنفسّر قبل التسجيل */
    const st = () => pg.evaluate(() => ({ dis: document.getElementById('wd-go').disabled, t: document.getElementById('wd-over').innerText.replace(/\s+/g, ' ') }));
    const q0 = await st(); await pg.click('[data-over-pick="sale"]'); await pg.fill('[data-over-sale]', '60'); await pg.dispatchEvent('[data-over-sale]', 'change'); const q1 = await st();
    if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT + '-over.png' });
    await pg.click('[data-over-pick="advance"]'); const q2 = await st(), pocketShown = !!(await pg.$('[data-over-pick="pocket"]')); q0.q = [q1, q2];
    const msg = await go(pg); return { prev, pocketShown, msg, q0 };
  });
  ok(/-\$?50|−|\$-50/.test(R.r.prev) && /سحب لقدّام/.test(R.r.prev) && R.r.pocketShown, '③ المعاينة: سحب لقدّام والصندوق −50 + خيار «من جيبه» ظاهر');
  { const q = R.r.q0; ok(q.dis && /\$350\.00 − الموجود \$300\.00 = \$50\.00 زيادة/.test(q.t) && q.q[0].dis && /\$300\.00 \+ \$60\.00 − \$350\.00 = \$10\.00/.test(q.q[0].t) && !q.q[1].dis, '③ زيادة عن الموجود: مقفول لحدّ ما ينقال من وين · «بيعة ما تسجّلت» بتطلع حسبتها وبتوقف · «سلفة» بتكمّل: ' + JSON.stringify(q).slice(0, 420)); }
  ok(R.trs.length === 1 && /سلفة على بيع جاي/.test(R.trs[0].note || '') && R.trs[0].kind === 'advance' && Number(R.st[0].cash_after) === -50, '③ remit 350 advance · cash_after −50');
  // ④ سحب جزئي 200: الباقي بالصندوق
  R = await scenario('partial', null, async (pg) => { await pg.fill('#wd-rec', '200'); await pg.dispatchEvent('#wd-rec', 'input'); return { msg: await go(pg) }; });
  ok(R.trs.length === 1 && Number(R.trs[0].amount) === 200 && Number(R.st[0].cash_after) === 100, '④ سحب جزئي 200 ⇒ الباقي 100 بالصندوق (ما في كسر تلقائي)');
  // (ج) الصندوق تغيّر من جهاز تاني ⇒ ولا كتابة
  R = await scenario('race', null, async (pg) => {
    await H.call('/rest/v1/branch_transfers', [{ branch_key: BK, type: 'remit', amount: 40, status: 'received', transfer_number: 'OTHER-1', created_at: '2026-12-11T10:00:00Z' }]);
    await pg.click('#wd-go'); await pg.waitForTimeout(2500);
    const msg = await pg.evaluate(() => (document.querySelector('.gmtask-bd') || {}).textContent || '');
    return { msg };
  });
  ok(/تغيّر الصندوق/.test(R.r.msg) && R.st.length === 0 && R.trs.length === 1, '(ج) صندوق تغيّر بين المعاينة والحفظ ⇒ رسالة وبلا أيّ كتابة');
  // ضغطتين = مجموعة وحدة
  R = await scenario('double', null, async (pg) => { await pg.evaluate(() => { const b = document.getElementById('wd-go'); b.click(); b.click(); }); await pg.waitForTimeout(2500); return {}; });
  ok(R.st.length === 1 && R.trs.length === 1, 'ضغطتين ⇒ تسوية وحدة وحركة وحدة');
  // (CRIT-F04) الردّ ضاع بعد ما انكتب ⇒ نفس رقم العمليّة ⇒ ما انكتب مرّتين
  if (!process.env.BOX_OLD) {
    R = await scenario('lost', null, async (pg) => { await pg.click('#wd-go'); await pg.waitForTimeout(4500); return { msg: await pg.evaluate(() => (document.querySelector('.gmtask-bd') || {}).textContent || '') }; });
    ok(R.st.length === 1 && R.trs.length === 1 && /ما انكتب مرّتين/.test(R.r.msg), 'ضاع ردّ القاعدة ⇒ تسوية وحدة وحركة وحدة: ' + R.r.msg.slice(0, 80));
    ok(R.st[0] && R.st[0].snapshot && /^box-/.test(R.st[0].snapshot.op) && R.st[0].snapshot.plan, 'الحفظ بعمليّة وحدة ومعه رقمها والمعاينة');
    // تسوية جزئية 17 من 20: تقسيم + من الصندوق
    R = await scenario('debt', null, async (pg) => {
      await pg.evaluate(() => { document.getElementById('st-dlg')?._gmtClose(); GMTSettlements.doSettle ? GMTSettlements.doSettle() : [...document.querySelectorAll('button')].find(b => /تسوية الفترة/.test(b.textContent)).click(); });
      await pg.waitForSelector('#st-go', { timeout: 5000 }); const btns = await pg.evaluate(() => [...document.querySelectorAll('#st-dlg button')].map(b => b.id + '|' + (b.dataset.src || '') + '|' + b.textContent.trim().slice(0, 30)));
      await pg.evaluate(() => { const b = [...document.querySelectorAll('#st-dlg button')].find(x => /صندوق/.test(x.textContent)); if (b) b.click(); });
      await pg.fill('#st-pay', '10'); await pg.dispatchEvent('#st-pay', 'input'); await pg.click('#st-go'); await pg.waitForTimeout(2500);
      return { btns, msg: await pg.evaluate(() => (document.querySelector('.gmtask-bd') || {}).textContent || '') };
    });
    ok(R.st.length === 1 && R.st[0].kind === 'settlement' && Number(R.st[0].paid_amount) === 10 && /اعتُمدت التسوية/.test(R.r.msg), 'تسوية 10 من 15 بعمليّة وحدة: ' + R.r.msg.slice(0, 60) + ' ' + JSON.stringify(R.r.btns));
    ok(R.trs.length === 1 && R.trs[0].type === 'comm_box' && Number(R.trs[0].amount) === 10 && Number(R.st[0].cash_after) === 290, 'انقبضت من الصندوق: حركة 10 والصندوق بعدها 290');
    ok(R.cm[8101].paid === true && Number(R.cm[8101].amount) === 10, 'العمولة انقسمت: 10 مدفوعة');
  }
  ok(!R.errs.length, 'بلا أخطاء JS: ' + R.errs.slice(0, 2).join(' | '));
  console.log(fail ? 'FAIL ' + fail + ' / ' + (pass + fail) : 'ALL PASS (' + pass + ')');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
