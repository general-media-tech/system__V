// (STO-F100 · seq 2903 «الرقم ما عليه واتساب») السؤال بصفحة الطلب · رقم واتساب تاني · زرّ التأكيد بعد الطلب · والأوردرات بتفتح المحادثة عالرقم الصح
const H = require('./h.js'); let bad = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) bad++; };
const get = async nm => ((await H.call('/__dump')).gmt_orders || []).filter(o => o.name === nm);
(async () => {
  await H.seed(); await H.call('/rest/v1/gmt_store', [{ id: 1, banners: [], categories: [{ id: 'c1', name: 'كاميرات' }], products: [{ id: 'p1', name: 'حقيبة', price: 40, images: ['logo.jpg'], category_ids: ['c1'] }] }]);
  for (const w of [390, 1366]) {
    const o = await H.open('store.html', { init: "try{localStorage.removeItem('gmt_session')}catch(e){}", w, h: 844, mobile: w < 500, wait: 5000 }), pg = o.pg;
    const go = (nm, wa, alt) => pg.evaluate(([nm, wa, alt]) => { window.sendTG = async () => true; if (window.GMTRelay) GMTRelay.jsonbinOrder = async () => false; const i = document.getElementById('invoice-overlay'); if (i) i.classList.remove('active'); store.cart = [{ id: 'p1', name: 'حقيبة', price: 40, qty: 1, images: ['logo.jpg'] }]; openModal('cart-modal'); renderCartItems();
      const v = (id, x) => { document.getElementById(id).value = x; }; v('cust-name', nm); v('cust-phone', '0933000444'); v('cust-gov', 'دمشق'); document.querySelectorAll('input[name="cust-wa"]').forEach(r => { r.checked = r.value === wa; }); custWaPick(); if (alt != null) v('cust-wa-alt', alt); processCheckout(); }, [nm, wa, alt]).then(() => pg.waitForTimeout(2600));
    await go('بلا جواب ' + w, '', null); ok(!(await get('بلا جواب ' + w)).length, w + ': ما جاوب ⇒ الطلب ما بينبعت'); if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT + '/wa-ask-' + w + '.png' });
    ok(await pg.evaluate(() => { const b = document.querySelector('#cust-wa label').getBoundingClientRect(); return b.height >= 44 && document.documentElement.scrollWidth <= innerWidth + 1; }), w + ': الخيارات بتنكبس وبلا طفح');
    await go('نعم ' + w, 'yes', null); let r = (await get('نعم ' + w))[0]; ok(r && !/واتساب/.test(r.notes || ''), w + ': نعم ⇒ انحفظ بلا ملاحظة زايدة'); const href = await pg.evaluate(() => { const a = document.getElementById('inv-wa-confirm'); return a ? decodeURIComponent(a.href) : ''; }); ok(/wa\.me\/\d+\?text=.*أؤكّد طلبي رقم ORD-/.test(href), w + ': زرّ «أكّد طلبك عبر واتساب» برقم الطلب'); if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT + '/wa-inv-' + w + '.png' });
    await go('رقم غلط ' + w, 'no', '12'); ok(!(await get('رقم غلط ' + w)).length, w + ': رقم واتساب غلط ⇒ بينبّه');
    await go('رقم تاني ' + w, 'no', '+963 944 555 666'); r = (await get('رقم تاني ' + w))[0]; ok(r && r.phone === '0933000444' && /واتساب الزبون: 0944555666/.test(r.notes), w + ': الرقم التاني محفوظ، والأساسي ما تغيّر');
    await go('بلا واتساب ' + w, 'no', ''); r = (await get('بلا واتساب ' + w))[0]; ok(r && /لا يتوفّر واتساب/.test(r.notes) && !await pg.evaluate(() => !!document.getElementById('inv-wa-confirm')), w + ': بلا واتساب ⇒ مكتوب «يرجى الاتصال» وبلا زرّ واتساب');
    const e = o.errs.filter(x => !/Failed|status of|favicon|ERR_/.test(x)); ok(!e.length, w + ': بلا أخطاء ' + e.slice(0, 1)); await o.browser.close();
  }
  const a = await H.open('orders.html', { w: 390, h: 844, mobile: true, wait: 4000 });
  ok(await a.pg.evaluate(() => orderWaPhone({ phone: '0933000444', notes: 'x\nواتساب الزبون: 0944555666' }) === '0944555666' && orderWaPhone({ phone: '0933000444', notes: 'عادي' }) === '0933000444' && orderWaPhone({ phone: '0933000444' }) === '0933000444'), 'الأوردرات: المحادثة على رقم واتساب إذا موجود'); await a.browser.close();
  console.log(bad ? 'FAIL ' + bad + ' / ' + n : 'ALL PASS (' + n + ')'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('CRASH', e.message.slice(0, 400)); process.exit(1); });
