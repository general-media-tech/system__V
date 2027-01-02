// (POS-F11 · المالك س1137 «حط زر لحث عن اعداد. او اسال العقل» · س1044 «منتجات موجودة بس أرقامها صفر»)
// جرد نقطة البيع: 🔎 لكلّ منتج ⇐ الكمّية بكلّ فرع من الخادم + آخر حركاته بالفرع · «لا نتائج» ⇐ 🧠 اسأل العقل (السؤال جاهز) + 📷 العدسة.
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const { prods } = await H.seed();
  const P = prods.map(p => String(p.id));
  await H.call('/rest/v1/products?id=eq.' + P[0], { daraa: 0, haleb: 7 }, 'PATCH');
  await H.call('/rest/v1/stock_moves', [
    { branch_key: 'daraa', item_id: P[0], delta: -2, qty_after: 0, reason: 'adjust_down', ref_type: 'rebuild', user_name: 'سامر', created_at: '2026-12-01T10:00:00+00:00' },
    { branch_key: 'daraa', item_id: P[0], delta: 2, qty_after: 2, reason: 'transfer_in', ref_type: 'transfer_in', created_at: '2026-11-29T10:00:00+00:00' },
    { branch_key: 'haleb', item_id: P[0], delta: 5, qty_after: 7, reason: 'purchase', created_at: '2026-11-30T10:00:00+00:00' }]);
  const { browser, pg, errs } = await H.open('pos.html', { init: H.STAFF_INIT, w: 390, mobile: true, wait: 7000 });
  await pg.evaluate(() => { try { Object.keys(localStorage).filter(k => /^gmt_stockcount/.test(k)).forEach(k => localStorage.removeItem(k)); } catch (_) {} openStockCount(); });
  /* من ١/١/٢٠٢٧ جرد الموظّف أعمى افتراضياً (gmt-blind) — هون منفحص الوضع العادي */
  await pg.waitForFunction(() => _scBlind === true, null, { timeout: 8000 }); await pg.evaluate(() => { _scBlind = false; document.getElementById('stockcount-modal').classList.remove('sc-blind'); });
  await sleep(1500);
  await pg.fill('#sc-search', 'كاميرا تجربة 0'); await pg.dispatchEvent('#sc-search', 'input'); await sleep(300);
  ok(await pg.locator('[data-sc-where]').count() >= 1, 'كلّ منتج بالجرد إله زرّ 🔎 «وين أعداده؟»');
  await pg.locator('[data-sc-where="' + P[0] + '"]').click(); await sleep(1200);
  const w = await pg.evaluate(() => { const b = document.getElementById('sc-where'); return b && { modal: b.hasAttribute('data-gmt-modal'), t: b.innerText, br: [...b.querySelectorAll('[data-where-br]')].map(x => x.getAttribute('data-where-br')), mv: b.querySelectorAll('[data-where-moves] > div').length }; });
  ok(w && w.modal && w.br[0] === 'daraa' && w.br.includes('haleb'), 'الكمّية بكلّ فرع (فرعي أوّلاً ثمّ اللي فيه): ' + JSON.stringify(w && w.br));
  ok(w && /المجموع بكلّ الفروع: 7/.test(w.t) && /بهالفرع صفر، بس موجود بغيره/.test(w.t), 'المجموع 7 + «بهالفرع صفر، بس موجود بغيره»');
  ok(w && w.mv === 2 && /سامر/.test(w.t) && /جرد\/تسوية/.test(w.t), 'آخر حركاته بهالفرع بس (2) — مع التسوية ومين عملها');
  await pg.locator('#sc-where [data-sc-allmoves]').click(); await sleep(1500);
  ok(await pg.evaluate(() => { const m = document.getElementById('movement-modal'); return !!m && !document.getElementById('sc-where') && m.querySelectorAll('[data-pm-row]').length >= 3; }), '📜 «كلّ حركته بمستنداتها» ⇐ نفس نافذة «حركة المنتج» تبع الجرد (INV-B4)');
  await pg.evaluate(() => GMTProdMoves.close());
  await pg.locator('[data-sc-where="' + P[0] + '"]').click(); await sleep(1200);
  await pg.locator('#sc-where [data-sc-brain]').click(); await sleep(600);
  const bq = await pg.evaluate(() => ({ open: !!document.getElementById('gmt-brain-panel'), q: (document.getElementById('gb-in') || {}).value, gone: !document.getElementById('sc-where') }));
  ok(bq.open && /وين كمّية كاميرا تجربة 0/.test(bq.q || '') && bq.gone, '🧠 «اسأل العقل عن هالمنتج» ⇐ العقل مفتوح والسؤال مكتوب: ' + bq.q);
  await pg.evaluate(() => { const b = document.getElementById('gmt-brain-panel'); if (b) b.remove(); });
  await pg.fill('#sc-search', 'شي مو موجود ابدا'); await pg.dispatchEvent('#sc-search', 'input'); await sleep(300);
  ok(await pg.locator('#sc-list [data-sc-brain]').count() === 1, '«لا نتائج» ⇐ زرّ «🧠 اسأل العقل عن …» + 📷 العدسة');
  await pg.locator('#sc-list [data-sc-brain]').click(); await sleep(500);
  ok(/شي مو موجود ابدا/.test(await pg.evaluate(() => (document.getElementById('gb-in') || {}).value || '')), 'السؤال للعقل فيه اللي دوّرت عليه');
  ok(!errs.filter(e => !/favicon|net::|Failed to load resource/.test(e)).length, 'بلا أخطاء JS: ' + JSON.stringify(errs.slice(0, 3)));
  await browser.close();
  console.log(fails ? 'FAIL ' + fails + ' / ' + (pass + fails) : 'ALL PASS (' + pass + ')'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
