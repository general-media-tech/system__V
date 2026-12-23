// (ORD-F52 م٣) تفاصيل الأوردر: قيمة الفاتورة − مدفوع قبل = باقي للتحصيل، سوا · أوردر عادي بلا تغيير · أجور زيادة
const H = require('./h.js'); let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed(); const mk = (n, price, collect) => ({ name: 'زبون ' + n, phone: '09331110' + n + n, address: 'درعا', product: 'عدسة', qty: 1, price, collect_amount: collect, branch: 'حلب', shipping_company: 'القدموس', status: 'delivered', created_at: new Date(Date.now() - 864e5).toISOString(), is_deleted: false });
  const O = await H.call('/rest/v1/gmt_orders', [mk(1, 87, 20), mk(2, 50, null), mk(3, 85, 87), mk(4, 40, 0)]);
  const { browser, pg, errs } = await H.open('orders.html', { w: 390, h: 844, wait: 6000 }); await pg.waitForFunction(() => typeof orders !== 'undefined' && orders.length >= 4, null, { timeout: 15000 });
  const V = async i => { await pg.evaluate(id => openFollowUpDetail(id), O[i].id); await pg.waitForTimeout(250); return pg.evaluate(() => { const e = document.getElementById('fud-nums'); return { h: e.classList.contains('hidden'), n: Object.fromEntries([...e.querySelectorAll('[data-n3]')].map(x => [x.dataset.n3, +x.querySelector('b').textContent.replace(/[^\d.]/g, '')])), p: document.getElementById('fud-price').textContent, ov: document.documentElement.scrollWidth > innerWidth + 1 }; }); };
  let v = await V(0); ok(!v.h && v.n.val === 87 && v.n.pre === 67 && v.n.due === 20 && /20/.test(v.p) && !v.ov, '① 87 − 67 = 20: ' + JSON.stringify(v));
  if (process.env.SHOT_DIR) await pg.screenshot({ path: process.env.SHOT_DIR + '/three.png' });
  v = await V(1); ok(v.h && /50/.test(v.p), '② أوردر عادي ⇒ رقم واحد متل قبل: ' + v.p); v = await V(2); ok(v.n.val === 85 && v.n.ex === 2 && v.n.due === 87, '③ أجور زيادة: 85 + 2 = 87'); v = await V(3); ok(v.n.due === 0 && v.n.pre === 40, '④ مدفوع كلّه: باقي 0');
  const js = errs.filter(e => !/Failed to load|favicon|status of/.test(e)); ok(!js.length, 'بلا أخطاء: ' + js.slice(0, 2)); await browser.close(); console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
