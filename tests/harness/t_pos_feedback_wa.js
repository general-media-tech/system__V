// (POS-F22 · seq A1781/A1783) بعد اعتماد العمولة ⇐ «💬 ابعت للزبون» رسالة «ما رأيك» + رابط كوبون الستوري الموجود
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  const { browser, pg, errs } = await H.open('admin_pos.html', { w: 390, h: 844, mobile: true, wait: 6000, init: H.ADMIN_INIT + ' window.GMTSandbox={active:true};' });
  const r = await pg.evaluate(() => {
    window.__wa = [];
    GMTWhatsApp.open = function (p, t) { window.__wa.push({ p: p, t: t }); return null; };
    allInvoices = [
      { id: 'inv-fb-1', inv_number: 'FB1', branch_name: 'درعا', customer_name: 'أحمد', customer_phone: '0991234567', items: [{ name: 'Canon 250D' }] },
      { id: 'inv-fb-2', inv_number: 'FB2', branch_name: 'درعا', customer_name: 'بلا رقم', customer_phone: '' }
    ];
    try { localStorage.removeItem('gmt_fb_sent_inv-fb-1'); } catch (_) {}
    return feedbackMessage(allInvoices[0]);
  });
  ok(/أحمد/.test(r) && /Canon 250D/.test(r) && /درعا/.test(r), 'الرسالة فيها اسم الزبون والمنتج والفرع');
  ok(/store\.html\?story=1/.test(r) && /ستوري/.test(r) && /كوبون/.test(r), 'الرسالة فيها رابط كوبون الستوري الموجود (ما في كوبون جديد)');

  await pg.evaluate(() => { window.__p = offerCustomerFeedback('inv-fb-1'); });
  await pg.waitForTimeout(700);
  const asked = await pg.evaluate(() => { const o = [...document.querySelectorAll('.gmtask-ov')].find(v => /رأي الزبون/.test(v.innerText)); if (!o) return false; const b = [...o.querySelectorAll('button')].find(x => /ابعت بالواتساب/.test(x.textContent)); if (b) b.click(); return !!b; });
  ok(asked, 'بعد الاعتماد بيسأل «💬 رأي الزبون» بزرّ «ابعت بالواتساب» (ما بيبعت لحاله)');
  await pg.evaluate(() => window.__p);
  const wa = await pg.evaluate(() => window.__wa);
  ok(wa.length === 1 && wa[0].p === '0991234567' && /ما رأيك|كيف لقيت/.test(wa[0].t), 'فتح الواتساب على رقم الزبون والرسالة جاهزة');

  await pg.evaluate(() => { window.__p2 = offerCustomerFeedback('inv-fb-1'); });
  await pg.waitForTimeout(700);
  const again = await pg.evaluate(() => !![...document.querySelectorAll('.gmtask-ov')].find(v => /رأي الزبون/.test(v.innerText) && v.offsetParent));
  ok(!again, 'مرّة وحدة لكلّ فاتورة — ما بيسأل مرّة تانية');

  await pg.evaluate(() => { window.__p3 = offerCustomerFeedback('inv-fb-2'); });
  await pg.waitForTimeout(700);
  const noPhone = await pg.evaluate(() => !![...document.querySelectorAll('.gmtask-ov')].find(v => /رأي الزبون/.test(v.innerText) && v.offsetParent));
  ok(!noPhone, 'فاتورة بلا رقم زبون ⇐ ما بيسأل');

  const src = await pg.evaluate(() => String(quickApproveAll));
  ok(/_gmtBulkApprove = true/.test(src), 'الموافقة الجماعيّة ما بتفتح سؤال لكلّ فاتورة');
  const real = errs.filter(e => !/Failed to load resource/.test(e)); ok(!real.length, 'لا أخطاء JS ' + real.slice(0, 2).join(' / '));
  await browser.close();
  console.log(fails ? 'FAIL ' + fails + ' / ' + (pass + fails) : 'ALL PASS (' + pass + ')'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
