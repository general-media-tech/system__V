// (seq B1324 · STO-D07 + STO-D08) حملة المتجر م٣: كود حملة عامّ + قياس الحملة
// ① الإدارة: الكوبونات ⇐ «📣 أكواد الحملات» ⇐ كود جديد (عدد زبائن · مرّة لكلّ رقم · أقسام من المتجر) ⇐ القاعدة + سجلّ التدقيق · إيقاف بلا حذف
// ② المتجر ?src=insta: الخصم على القسم المختار بس · ختم برقم الزبون · نفس الرقم مرّة تانية ⇐ «انستعمل قبل لهالرقم» · خلصت الاستعمالات ⇐ «خلصت»
// ③ القياس: فتح/طلب/كود حملة بينعدّوا للمصدر insta ⇐ جدول «📊 قياس حملة المتجر» بإدارة الإشعارات
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const GUEST = "try{ localStorage.removeItem('gmt_session'); }catch(e){}";
const real = e => !/favicon|404|Failed to load resource|net::/i.test(e);
(async () => {
  await H.seed();
  await H.call('/rest/v1/gmt_store', [{ id: 1, banners: [], categories: [{ id: 'c1', name: 'كاميرات' }, { id: 'c2', name: 'إكسسوارات' }, { id: 'c3', name: 'حقائب', parent_id: 'c2' }],
    products: [{ id: 'p1', name: 'كاميرا R50', price: 300, images: ['logo.jpg'], specs: [{ label: 'x', value: 'y' }], category_ids: ['c1'] },
               { id: 'p2', name: 'حقيبة', price: 40, images: ['logo.jpg'], specs: [{ label: 'x', value: 'y' }], category_ids: ['c3'] }] }]);

  console.log('— ① الإدارة: أكواد الحملات');
  let { browser, pg, errs } = await H.open('admin_pos.html?tab=coupons', { init: H.ADMIN_INIT, wait: 5500 });
  await pg.evaluate(() => { try { renderCoupons(); } catch (_) {} }); await pg.waitForTimeout(1200);
  ok(await pg.evaluate(() => !!document.querySelector('[data-camp-open]')), 'تبويب الكوبونات فيه «📣 أكواد الحملات»');
  await pg.click('[data-camp-open]'); await pg.waitForTimeout(1200);
  const cats = await pg.evaluate(() => [...document.querySelectorAll('[data-camp-cat]')].map(x => x.value));
  ok(cats.includes('إكسسوارات') && cats.includes('كاميرات') && !cats.includes('حقائب'), 'الأقسام من أقسام المتجر نفسها (الرئيسية بس): ' + cats.join('، '));
  await pg.evaluate(() => {
    const g = id => document.getElementById(id);
    g('kc-code').value = 'insta10'; g('kc-title').value = 'حملة إنستغرام'; g('kc-type').value = 'percent'; g('kc-val').value = '10'; g('kc-uses').value = '2'; g('kc-src').value = 'Insta';
    document.querySelector('[data-camp-cat][value="إكسسوارات"]').checked = true;
  });
  await pg.click('[data-camp-save]'); await pg.waitForTimeout(1200);
  let db = await H.call('/__dump');
  const k = (db.gmt_campaign_codes || []).find(x => x.code === 'INSTA10');
  ok(k && k.discount_value === 10 && k.max_uses === 2 && k.per_phone === true && JSON.stringify(k.cats) === '["إكسسوارات"]' && k.src === 'insta' && k.active === true, 'الكود انحفظ: INSTA10 · 10% · زبونين · مرّة لكلّ رقم · الإكسسوارات · المصدر insta');
  ok((db.gmt_audit || []).some(a => a.action === 'campaign_code_create'), 'الإنشاء بسجلّ التدقيق');
  ok(await pg.evaluate(() => /INSTA10/.test((document.querySelector('[data-camp-row="INSTA10"]') || {}).innerText || '') && /شغّال/.test(document.querySelector('[data-camp-row="INSTA10"]').innerText)), 'الكود بالقائمة «🟢 شغّال» مع عدّاد الاستعمال');
  await pg.evaluate(() => { document.querySelector('[data-camp-new]').open = true; document.getElementById('kc-code').value = 'INSTA10'; document.getElementById('kc-val').value = '5'; });
  await pg.click('[data-camp-save]'); await pg.waitForTimeout(800);
  db = await H.call('/__dump');
  ok((db.gmt_campaign_codes || []).filter(x => x.code === 'INSTA10').length === 1, 'نفس الكود مرّة تانية ⇐ مرفوض (ما بيتكرّر)');
  ok(!errs.filter(real).length, 'بلا أخطاء صفحة: ' + errs.slice(0, 2).join(' | '));
  await browser.close();

  console.log('— ② المتجر بالكود (?src=insta)');
  ({ browser, pg, errs } = await H.open('store.html?src=insta', { init: GUEST, wait: 6000 }));
  const CAM = { id: 'p1', name: 'كاميرا R50', price: 300, qty: 1, category_ids: ['c1'] }, BAG = { id: 'p2', name: 'حقيبة', price: 40, qty: 1, category_ids: ['c3'] };
  const cart = it => pg.evaluate(it => { store.cart = it; try { renderCartItems(); } catch (_) {} }, it);
  const apply = async c => { await pg.evaluate(c => { document.getElementById('store-coupon-code').value = c; return validateStoreCoupon(); }, c); await pg.waitForTimeout(500); return pg.evaluate(() => document.getElementById('store-coupon-status').textContent); };
  await cart([CAM]);
  let t = await apply('insta10');
  ok(/على: إكسسوارات/.test(t) && !/خصم [\d.]+ \$/.test(t), 'سلّة كاميرا بس ⇐ «هالكود على: إكسسوارات — ضيف منتج منهم»: ' + t);
  await cart([CAM, BAG]);
  t = await apply('insta10');
  ok(/خصم 4\.00 \$/.test(t) && /حملة إنستغرام/.test(t) && await pg.evaluate(() => Math.abs(storeCouponDiscount(340) - 4) < 0.001), 'كاميرا + حقيبة (قسم فرعي من الإكسسوارات) ⇐ 10% على الحقيبة بس = 4$: ' + t);
  await pg.evaluate(() => submitOrder('سامر', '0944111222', 'حلب', '', 'cod')); await pg.waitForTimeout(1800);
  db = await H.call('/__dump');
  let o = (db.gmt_orders || []).slice(-1)[0] || {};
  ok(Math.abs(Number(o.price) - 338) < 0.01, 'الأوردر: 340 − 4 + 2 رسم الطلب (seq 2056) = 338$: ' + o.price);
  const k1 = (db.gmt_campaign_codes || []).find(x => x.code === 'INSTA10');
  const u1 = (db.gmt_campaign_uses || []).filter(x => x.code === 'INSTA10');
  ok(k1.used_count === 1 && u1.length === 1 && /^ORD-/.test(u1[0].order_ref) && Number(u1[0].discount) === 4 && !/0944111222/.test(JSON.stringify(u1)), 'الاستعمال انعدّ (١ من ٢) بمرجع الأوردر وقيمة الخصم — والرقم مشفّر مو مكتوب');
  await cart([BAG]);
  t = await apply('INSTA10');
  ok(/خصم [\d.]+ \$/.test(t), 'التحقّق ما بيعرف الرقم ⇐ بيقبل…');
  await pg.evaluate(() => submitOrder('سامر', '+963 944 111 222', 'حلب', '', 'cod')); await pg.waitForTimeout(1500);
  t = await pg.evaluate(() => document.getElementById('store-coupon-status').textContent);
  db = await H.call('/__dump');
  ok(/سبق استخدام هذا الكود/.test(t) && (db.gmt_orders || []).length === 1 && (db.gmt_campaign_codes || []).find(x => x.code === 'INSTA10').used_count === 1, '…وعند الإرسال نفس الرقم (بصيغة تانية) ⇐ «هالكود انستعمل قبل لهالرقم» · الكوبون انشال والطلب ما انبعت: ' + t);
  await apply('INSTA10');
  await pg.evaluate(() => submitOrder('رنا', '0955000111', 'دمشق', '', 'cod')); await pg.waitForTimeout(1500);
  await cart([BAG]);
  t = await apply('INSTA10');
  ok(/استُنفدت مرّات استخدام/.test(t), 'الزبون التاني استعمله ⇐ ٢ من ٢ ⇐ الكود «خلصت استعمالات هالكود»: ' + t);
  db = await H.call('/__dump');
  const st = (db.gmt_store_stats || []).filter(x => x.src === 'insta');
  ok(['open', 'order', 'coupon'].every(kd => st.some(x => x.kind === kd)) && new Set(st.map(x => x.dev)).size === 1, 'القياس: فتح + طلب + كود حملة ⇐ للمصدر insta (نفس الجهاز بينعدّ مرّة): ' + st.map(x => x.kind).join('،'));
  ok(st.filter(x => x.kind === 'order').length === 1, 'طلبين من نفس الجهاز بنفس اليوم ⇐ بينعدّ جهاز واحد');
  ok(!errs.filter(real).length, 'بلا أخطاء صفحة: ' + errs.slice(0, 2).join(' | '));
  await browser.close();

  console.log('— ③ الإيقاف + جدول القياس');
  ({ browser, pg, errs } = await H.open('admin_pos.html?tab=coupons', { init: H.ADMIN_INIT + ';window.GMTAsk=window.GMTAsk||{};', wait: 5500 }));
  await pg.evaluate(() => { try { renderCoupons(); } catch (_) {} }); await pg.waitForTimeout(1000);
  await pg.evaluate(() => { GMTAsk.confirm = async () => true; });
  await pg.click('[data-camp-open]'); await pg.waitForTimeout(1000);
  await pg.click('[data-camp-toggle="INSTA10"]'); await pg.waitForTimeout(1000);
  db = await H.call('/__dump');
  ok((db.gmt_campaign_codes || []).find(x => x.code === 'INSTA10').active === false && (db.gmt_campaign_codes || []).length === 1 && (db.gmt_audit || []).some(a => a.action === 'campaign_code_off'), '«⏸️ إيقاف» ⇐ active=false (بلا حذف) + سجلّ');
  ok(await pg.evaluate(() => /⏸️ موقوف/.test(document.querySelector('[data-camp-row="INSTA10"]').innerText) && /استُعمل 2 من 2/.test(document.querySelector('[data-camp-row="INSTA10"]').innerText)), 'القائمة: «⏸️ موقوف» · «استُعمل 2 من 2»');
  await browser.close();
  ({ browser, pg, errs } = await H.open('إدارة_الإشعارات.html', { init: H.ADMIN_INIT, wait: 5000 }));
  const row = await pg.evaluate(() => { const r = document.querySelector('[data-src-row="insta"]'); return r ? [...r.cells].map(c => c.textContent) : null; });
  ok(row && row[0] === 'insta' && row[1] === '1' && row[5] === '1' && row[6] === '1', '📊 قياس حملة المتجر: صفّ insta (فتحوا 1 · طلبوا 1 · كود حملة 1): ' + JSON.stringify(row));
  ok(!errs.filter(real).length, 'بلا أخطاء صفحة: ' + errs.slice(0, 2).join(' | '));
  await browser.close();
  console.log(fails ? 'FAIL ' + fails + ' / ' + (pass + fails) : 'ALL PASS (' + pass + ')');
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
