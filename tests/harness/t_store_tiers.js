// (seq B1325 · STO-D05) «اشتري بـX خذ Y» بدرجات + شريط تقدّم بالسلّة — للكلّ
// ① الإدارة: الكوبونات ⇐ «🪜 عرض الدرجات» ⇐ تحقّق (الأعلى أكبر) ⇐ gmt_settings.store_tiers + سجلّ
// ② المتجر: «أضف X وخذ Y» · وصلت ⇐ الخصم بالمجموع والأوردر · البند اللي عليه عرض ما بينحسب (ق١٦)
// ③ ما بينجمع مع كوبون: الأكبر — والكوبون الأصغر ما بينختم (بيضلّ للزبون) · الكوبون الأكبر بيغلب
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const real = e => !/favicon|404|Failed to load resource|net::/i.test(e);
(async () => {
  await H.seed();
  await H.call('/rest/v1/gmt_store', [{ id: 1, banners: [], categories: [{ id: 'c1', name: 'كاميرات' }, { id: 'c2', name: 'حقائب' }],
    products: [{ id: 'p1', name: 'حقيبة', price: 40, images: ['logo.jpg'], specs: [{ label: 'x', value: 'y' }], category_ids: ['c2'] }] }]);
  await H.call('/rest/v1/gmt_coupons', [{ id: 1, code: 'SAVE3', discount_type: 'fixed', discount_value: 3, is_used: false }, { id: 2, code: 'BIG20', discount_type: 'fixed', discount_value: 20, is_used: false }]);

  console.log('— ① الإدارة');
  let { browser, pg, errs } = await H.open('admin_pos.html?tab=coupons', { init: H.ADMIN_INIT, wait: 5500 });
  await pg.evaluate(() => { try { renderCoupons(); } catch (_) {} }); await pg.waitForTimeout(1000);
  ok(await pg.evaluate(() => !!document.querySelector('[data-tiers-open]')), 'الكوبونات فيها «🪜 عرض الدرجات»');
  await pg.click('[data-tiers-open]'); await pg.waitForTimeout(800);
  const set = (i, m, o) => pg.evaluate(([i, m, o]) => { document.querySelector('[data-tr-min="' + i + '"]').value = m; document.querySelector('[data-tr-off="' + i + '"]').value = o; }, [i, m, o]);
  await pg.evaluate(() => { document.getElementById('tr-on').checked = true; document.getElementById('tr-title').value = 'عروض الشتاء'; });
  await set(0, 50, 5); await set(1, 100, 4);
  await pg.click('[data-tiers-save]'); await pg.waitForTimeout(700);
  let db = await H.call('/__dump');
  ok(!(db.gmt_settings || []).some(r => r.key === 'store_tiers'), 'درجة أعلى بخصم أقلّ (100⇐4 بعد 50⇐5) ⇐ مرفوضة');
  await set(1, 100, 12);
  await pg.click('[data-tiers-save]'); await pg.waitForTimeout(900);
  db = await H.call('/__dump');
  const cfg = JSON.parse(((db.gmt_settings || []).find(r => r.key === 'store_tiers') || {}).value || '{}');
  ok(cfg.on === true && JSON.stringify(cfg.tiers) === '[{"min":50,"off":5},{"min":100,"off":12}]' && cfg.scope === 'all', 'الحفظ: 50$⇐5$ · 100$⇐12$ · كلّ السلّة');
  ok((db.gmt_audit || []).some(a => a.action === 'store_tiers_set'), 'التعديل بسجلّ التدقيق');
  ok(!errs.filter(real).length, 'بلا أخطاء صفحة: ' + errs.slice(0, 2).join(' | '));
  await browser.close();

  console.log('— ② المتجر');
  ({ browser, pg, errs } = await H.open('store.html', { init: "try{localStorage.removeItem('gmt_session')}catch(e){}", wait: 6000 }));
  const BAG = q => ({ id: 'p1', name: 'حقيبة', price: 40, qty: q, category_ids: ['c2'] });
  const cart = async it => { await pg.evaluate(it => { store.cart = it; renderCartItems(); }, it); await pg.waitForTimeout(300); };
  const bar = () => pg.evaluate(() => { const b = document.getElementById('store-tier-bar'); return b && b.style.display !== 'none' ? b.innerText.replace(/\s+/g, ' ') : ''; });
  const row = () => pg.evaluate(() => { const r = document.getElementById('cart-coupon-display'); return r && r.style.display !== 'none' ? r.innerText.replace(/\s+/g, ' ') : ''; });
  await cart([BAG(1)]);
  let b = await bar();
  ok(/عروض الشتاء/.test(b) && /أضف 10\.00/.test(b) && /وخذ 5\.00/.test(b), 'سلّة 40$ ⇐ «أضف 10$ وخذ 5$ خصم»: ' + b);
  ok(!(await row()), 'لسّا ما في خصم');
  await cart([BAG(2)]);
  b = await bar();
  ok(/وفّرت 5\.00/.test(b) && /أضف 20\.00/.test(b) && /12\.00/.test(b) && /− 5\.00/.test(await row()) && /الدرجات/.test(await row()), 'سلّة 80$ ⇐ «وفّرت 5$ — أضف 20$ وخذ 12$» + سطر «🪜 خصم الدرجات −5»: ' + b);
  await cart([BAG(2), { id: 'o1', name: 'عرض', price: 30, old_price: 50, qty: 1, category_ids: ['c2'] }]);
  ok(/أضف 20\.00/.test(await bar()), 'بند عليه عرض (30$) ما بيتحسب بالدرجات (ق١٦) ⇐ لسّا «أضف 20$»');
  await cart([BAG(3)]);
  ok(/أعلى درجة/.test(await bar()) && /− 12\.00/.test(await row()), 'سلّة 120$ ⇐ «وصلت لأعلى درجة — 12$»');
  await pg.evaluate(() => { document.getElementById('store-coupon-code').value = 'SAVE3'; return validateStoreCoupon(); }); await pg.waitForTimeout(500);
  ok(/− 12\.00/.test(await row()) && /ويبقى الكوبون صالحاً/.test(await row()), 'كوبون 3$ مع درجة 12$ ⇐ الأكبر (12$) والكوبون «بيضلّ إلك لطلب تاني»: ' + await row());
  await pg.evaluate(() => submitOrder('زبون', '0933000111', 'دمشق', '', 'cod')); await pg.waitForTimeout(1500);
  db = await H.call('/__dump');
  let o = (db.gmt_orders || []).slice(-1)[0] || {};
  ok(Math.abs(Number(o.price) - 110) < 0.01 && /🪜 خصم الدرجات \(فوق 100\$\) − 12\.00\$/.test(o.notes || '') && !/SAVE3/.test(o.notes || ''), 'الأوردر: 120 − 12 + 2 = 110$ · ملاحظة «🪜 خصم الدرجات (فوق 100$) − 12$»: ' + o.price);
  ok((db.gmt_coupons || []).find(c => c.code === 'SAVE3').is_used === false, 'الكوبون الأصغر ما انختم — بيضلّ للزبون');
  await cart([BAG(3)]);
  await pg.evaluate(() => { document.getElementById('store-coupon-code').value = 'BIG20'; return validateStoreCoupon(); }); await pg.waitForTimeout(500);
  ok(/− 20\.00/.test(await row()) && /BIG20/.test(await row()), 'كوبون 20$ أكبر من الدرجة ⇐ الكوبون بينطبق: ' + await row());
  await pg.evaluate(() => submitOrder('زبون2', '0933000222', 'دمشق', '', 'cod')); await pg.waitForTimeout(1500);
  db = await H.call('/__dump');
  o = (db.gmt_orders || []).slice(-1)[0] || {};
  ok(Math.abs(Number(o.price) - 102) < 0.01 && /BIG20/.test(o.notes || '') && !/الدرجات/.test(o.notes || '') && (db.gmt_coupons || []).find(c => c.code === 'BIG20').is_used === true, 'الأوردر: 120 − 20 + 2 = 102$ بالكوبون (انختم) وبلا خصم درجات');
  ok(!errs.filter(real).length, 'بلا أخطاء صفحة: ' + errs.slice(0, 2).join(' | '));
  await browser.close();
  console.log(fails ? 'FAIL ' + fails + ' / ' + (pass + fails) : 'ALL PASS (' + pass + ')');
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
