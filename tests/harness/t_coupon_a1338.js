// (seq A1338 · بلاغ البوت) أدمن نقاط البيع: «🎲 توليد تلقائي» كان بلا أثر ظاهر (dead_click) · كبستين «حفظ» ⇐ HTTP 409 كوبون مكرّر
const H = require('./h.js');
let pass = 0, fails = 0;
const ok = (c, m) => { if (c) { pass++; console.log('  ✔', m); } else { fails++; console.log('  ✘', m); } };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  await H.seed();
  const { browser, pg, errs } = await H.open('admin_pos.html', { init: H.ADMIN_INIT, w: 1366, h: 900, mobile: false, wait: 6000 });
  await pg.evaluate(() => openCreateCouponModal()); await sleep(400);
  const g = await pg.evaluate(async () => { const toasts = []; const o = window.showToast; window.showToast = (m, k) => { toasts.push(m); try { o(m, k); } catch (_) {} };
    await generateCouponCode(); const el = document.getElementById('cp-code'); return { v: el.value, gen: el.getAttribute('data-cp-gen'), toasts }; });
  ok(/^[A-Z2-9]{8}$/.test(g.v) && g.gen === g.v, '«🎲 توليد تلقائي» بيكتب كود ٨ أحرف + علامة ظاهرة بالخانة: ' + g.v);
  ok(g.toasts.some(t => t.indexOf(g.v) >= 0), 'ورسالة «🎲 كود جديد» — أثر ظاهر (مو زرّ ميّت)');
  await pg.evaluate(() => { document.getElementById('cp-val').value = '13'; });
  const n0 = (await H.call('/rest/v1/gmt_coupons?select=id', undefined, 'GET')).length;
  await pg.evaluate(async () => { await Promise.all([saveCoupon(), saveCoupon()]); }); await sleep(500);
  const rows = await H.call('/rest/v1/gmt_coupons?select=id,code&code=eq.' + g.v, undefined, 'GET');
  ok(rows.length === 1, 'كبستين «حفظ» بنفس اللحظة ⇐ كوبون واحد بس (ما في 409): ' + rows.length);
  ok(!errs.filter(e => /409|duplicate/i.test(e)).length, 'ما في خطأ 409 بالكونسول: ' + JSON.stringify(errs.filter(e => /409|duplicate/i.test(e)).slice(0, 2)));
  await browser.close();
  console.log(fails ? 'FAIL ' + fails + ' / ' + (pass + fails) : 'ALL PASS (' + pass + ')'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
