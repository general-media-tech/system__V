// POS-F63 — كوبون أو أوردر محجوز والفاتورة ما انحفظت ⇒ بيرجعوا متاحين ولو فشلت أوّل محاولة، وما بينلمس حجز غيرنا، والكوبون ما بينصرف مرّتين.
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const dump = () => H.call('/__dump', undefined, 'GET'), sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  await H.seed(); const fut = '2099-01-01T00:00:00+00:00', C = c => ({ code: c, discount_type: 'fixed', discount_value: 5, is_used: false, expires_at: fut });
  const [p] = await H.call('/rest/v1/products', [{ name: 'قطعة الحجز', barcode: 'REL1', price: 100, wholesale_price: 80, net_cost: 70, daraa: 20 }]);
  await H.call('/rest/v1/gmt_coupons', ['R1', 'R2', 'R3', 'R4'].map(C));
  const { browser, ctx, pg, errs } = await H.open('pos.html', { init: H.STAFF_INIT, w: 390, h: 844, mobile: true, wait: 7000 });
  let F = {}; const cors = { 'access-control-allow-origin': '*' };
  /* F.inv: الفاتورة بتفشل · F.rel: الترجيع بيفشل · F.lost: الحجز بيوصل وردّه بيضيع */
  await ctx.route(/\/rest\/v1\/(invoices|gmt_coupons|gmt_orders)/, async r => { const q = r.request(), u = q.url(), m = q.method(), b = q.postData() || '';
    if (m === 'POST' && /\/invoices/.test(u) && F.inv) return F.inv === 'net' ? r.abort() : r.fulfill({ status: 500, headers: cors, contentType: 'application/json', body: '{"message":"boom"}' });
    if (m === 'PATCH' && /"is_(used|locked)":false/.test(b) && F.rel) { F.rel--; return r.fulfill({ status: 503, headers: cors, contentType: 'application/json', body: '{"message":"down"}' }); }
    if (m === 'PATCH' && /"is_used":true/.test(b) && F.lost) { F.lost--; const h = q.headers(); await fetch(u, { method: 'PATCH', headers: { 'content-type': 'application/json', prefer: h.prefer || '' }, body: b }); return r.abort(); }
    return r.fallback(); });
  const cp = async c => (await dump()).gmt_coupons.find(x => x.code === c), pend = () => pg.evaluate(() => _relList().length);
  const sale = async (cust, code) => { await pg.evaluate(async ([pid, cust, code]) => { newInvoice(); addToCartFromDetail(pid); saleType = 'نقدي'; document.getElementById('custName').value = cust; document.getElementById('custPhone').value = ''; document.getElementById('couponCode').value = code; await validateCoupon(); await saveAndFinish(); }, [p.id, cust, code]); await sleep(900);
    for (let i = 0; i < 4 && await pg.evaluate(() => !!document.querySelector('.gmtask-ov')); i++) { await pg.keyboard.press('Escape'); await sleep(200); } };
  const invs = async n => (await dump()).invoices.filter(i => i.customer_name === n);

  F = { inv: 'down', rel: 1 }; await sale('زبون أ', 'R1');
  ok(!(await invs('زبون أ')).length && (await cp('R1')).is_used === true && await pend() === 1, '① الفاتورة ما انحفظت وأوّل ترجيع فشل ⇒ مكتوب عالجهاز ليرجع');
  F = {}; await pg.evaluate(() => window.dispatchEvent(new Event('online'))); await sleep(900);
  ok((await cp('R1')).is_used === false && await pend() === 0, '② رجع النت ⇒ الكوبون رجع لحاله');

  F = { inv: 'down', rel: 1 }; await sale('زبون ب', 'R1'); F = {}; await pg.evaluate(() => saveAndFinish()); await sleep(1200);
  let v = await invs('زبون ب'); ok(v.length === 1 && Number(v[0].total) === 95 && (await cp('R1')).is_used === true && await pend() === 0, '③ نفس السلّة انحفظت تاني مرّة بخصمها، والكوبون ما انحسب «مستعمل من جهاز تاني»: ' + JSON.stringify(v.map(x => x.total)));

  /* حجز كاشير تاني بعدنا ما بينلمس */
  await H.call('/rest/v1/gmt_coupons', [Object.assign(C('R9'), { is_used: true, used_at: '2026-12-30T10:00:00.000Z' })]);
  await pg.evaluate(() => posRelease('coupon', 'R9', '2026-12-30T09:00:00.000Z')); ok((await cp('R9')).is_used === true && await pend() === 0, '④ كوبون حجزه كاشير تاني ⇒ ما انلمس');

  /* النت انقطع وقت الفاتورة ⇒ للمزامنة، والكوبون بيضلّ محجوز إلها */
  F = { inv: 'net' }; await sale('زبون ج', 'R2');
  ok((await cp('R2')).is_used === true && await pend() === 0 && (await pg.evaluate(() => getPendingInvoices().then(a => a.length))) === 1, '⑤ النت انقطع ⇒ الفاتورة ناطرة، وكوبونها ما انفكّ (كان بينصرف مرّتين)');
  F = {}; await pg.evaluate(() => syncPendingInvoices()); await sleep(1200); v = await invs('زبون ج');
  ok(v.length === 1 && (await cp('R2')).is_used === true && !/استُهلك/.test(v[0].notes || ''), '⑥ وبعد المزامنة فاتورة وحدة بلا ملاحظة غلط');

  /* الحجز وصل وضاع ردّه */
  F = { lost: 1 }; await sale('زبون د', 'R3'); await pg.evaluate(() => syncPendingInvoices()); await sleep(1500); v = await invs('زبون د');
  ok(v.length === 1 && Number(v[0].total) === 95 && !/استُهلك/.test(v[0].notes || '') && (await cp('R3')).is_used === true && await pend() === 0, '⑦ ضاع ردّ الحجز ⇒ فاتورة وحدة بخصمها بلا «استُهلك»: ' + JSON.stringify(v.map(x => [x.total, x.notes])));

  /* الأوردر */
  const at = '2026-12-30T11:00:00.000Z', O = (id, x) => Object.assign({ id, name: 'زبون', status: 'pending', is_locked: true, prepared_at: at, invoice_id: null }, x);
  await H.call('/rest/v1/gmt_orders', [O('REL-A'), O('REL-B', { invoice_id: 'X1' }), O('REL-C', { prepared_at: '2026-12-30T12:00:00.000Z' })]);
  F = { rel: 1 }; await pg.evaluate(at => posRelease('order', 'REL-A', at), at); const p1 = await pend(); F = {};
  await pg.evaluate(async at => { await posReleaseRun(); await posRelease('order', 'REL-B', at); await posRelease('order', 'REL-C', at); }, at);
  const o = Object.fromEntries((await dump()).gmt_orders.filter(x => /^REL-/.test(x.id)).map(x => [x.id, x.is_locked]));
  ok(p1 === 1 && o['REL-A'] === false && o['REL-B'] === true && o['REL-C'] === true && await pend() === 0, '⑧ الأوردر: بيرجع بالإعادة، واللي إله فاتورة أو حجزه غيرنا ما بينلمس ' + JSON.stringify(o));
  const E = errs.filter(x => !/Failed to load|status of|ERR_|HTTP 5|503|boom/.test(x)); ok(!E.length, 'بلا أخطاء ' + E.slice(0, 2).join('|').slice(0, 200));
  await browser.close(); console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('CRASH', e.message); process.exit(1); });
