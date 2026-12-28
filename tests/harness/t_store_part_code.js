// (CAT-F34 · سجلّ المالك 3078/3079 «وين بيقراه») صفحة المنتج: رمز المنتج + مكانه على غرض الزبون — للأنواع الخمسة فقط
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  const sp = (l, v) => [{ label: l, value: v }];
  const list = [
    ['ps_hood', 'EW-73B lens hood هود', sp('الموديل', 'EW-73B'), 'رمز المنتج: EW-73B', 'الهود الأصلي'],
    ['ps_bat', 'Lp e17 normal copy بطارية', sp('الموديل', 'LP-E17'), 'رمز المنتج: LP-E17', 'ملصق بطاريتك'],
    ['ps_chg', 'شاحن lp e8 كوبي', [], 'رمز المنتج: LP-E8', 'يشحنه هذا الشاحن'],
    ['ps_flt', 'فلتر UV قطر 58mm', [], 'القياس: 58mm', 'الرمز Ø'],
    ['ps_prop', 'مراوح air3 3s', sp('رمز القطعة', '8747F'), 'رمز المنتج: 8747F', 'ريشة المروحة'],
    ['ps_hood2', 'ET-87lens hood هود', [], 'رمز المنتج: ET-87 ', 'الهود الأصلي'],
    ['ps_combo', 'DJI Air 3S — Fly More Combo مع ريموت (3 بطاريات)', sp('الموديل', 'Air 3S'), '', ''],
    ['ps_cam', 'Canon 250D', sp('الموديل', 'EOS 250D'), '', '']];
  await H.call('/rest/v1/gmt_store', [{ id: 1, updated_at: '2026-10-17T21:08:21.137229+00:00', categories: [{ id: 'c1', name: 'إكسسوارات', order: 1 }], products: list.map(x => ({ id: x[0], name: x[1], price: 10, images: [], category_id: 'c1', category_ids: ['c1'], specs: x[2] })) }]);
  for (const W of [390, 1366]) {
    const { browser, pg, errs } = await H.open('store.html', { w: W, h: W < 500 ? 844 : 900, mobile: W < 500, wait: 5000, init: '' });
    for (const [id, name, , label, hint] of list) {
      await pg.evaluate(id => openProductModal(id), id); await pg.waitForTimeout(600);
      const r = await pg.evaluate(id => { const el = document.getElementById('pm-partcode'); return { vis: !!el.offsetParent, t: el.innerText.replace(/\s+/g, ' ') }; }, id);
      if (label) ok(r.vis && r.t.includes(label) && r.t.includes(hint), W + ': ' + name.slice(0, 25) + ' ⇒ ' + r.t.slice(0, 90));
      else ok(!r.vis, W + ': ' + name.slice(0, 25) + ' ⇒ بلا رمز' + (r.vis ? ' (ظهر: ' + r.t + ')' : ''));
      if (id === 'ps_hood' && process.env.SHOT) { await pg.waitForTimeout(500); await pg.evaluate(() => document.getElementById('pm-partcode').scrollIntoView({ block: 'center' })); await pg.screenshot({ path: process.env.SHOT + W + '.png' }); }
    }
    ok(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), W + ': بلا طلوع برّا الشاشة');
    const er = errs.filter(x => !/Failed to load resource/.test(x)); ok(!er.length, W + ': بلا أخطاء ' + er.join().slice(0, 200));
    await browser.close();
  }
  console.log(`t_store_part_code: ${pass} ✔ · ${fails} ✘`); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('✘', e.message.slice(0, 300)); process.exit(1); });
