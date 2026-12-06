// (INV-D02 · المالك س1144/1146 «مو مفهومة … لازم تكون اداة كاملة واقوى وفيها كتير ميزات وتفصيل وتفرّع») — لوحة توزيع المخزون
//  ① الفرع ⇐ أقسامه (قطع · منتجات · قيمة للأدمن) والضغط = فلتر القسم الموجود ② «⏱️ أقرب وصول» من فاتورة الشراء المفتوحة
//  ③ الربح المتوقّع بس على اللي إلها كلفة (كان منفوخ) ④ حركة الفرع ٧ أيام (داخل · طالع · مبيع) ⑤ «⬇️ Excel» = تصدير المعروض الموجود
//  ⑥ الموظّف: بلا أرقام مال بالأقسام ولا ربح ⑦ نقطة البيع بتحمّل المكوّن (نفس ألوان الفروع)
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  await H.seed();
  await H.call('/rest/v1/inv_columns', [{ key_name: 'china', display_name: 'في الطريق 🇨🇳', col_type: 'number', include_in_total: true, is_branch: true, sort_order: 90 }]);
  await H.call('/rest/v1/products', [
    { name: 'D02 عدسة', barcode: 'D20001', price: 100, cost_price: 10, haleb: 5, daraa: 3, china: 4, group_name: 'ز', category: 'عدسات' },
    { name: 'D02 فلاش', barcode: 'D20002', price: 60, cost_price: 20, haleb: 2, group_name: 'ز', category: 'إضاءة' },
    { name: 'D02 بلا كلفة', barcode: 'D20003', price: 30, haleb: 1, group_name: 'ز', category: 'إضاءة' }]);
  const D0 = await H.call('/__dump', undefined, 'GET'), P = D0.products || [], id = b => (P.find(x => x.barcode === b) || {}).id;
  await H.call('/rest/v1/import_log', [{ inv_number: 'CN-D02', inv_type: 'china', status: 'transit', eta_date: '2026-12-20', transfer_moved: {}, items_snapshot: [{ id: id('D20001'), name: 'ع', qty: 4, unit_price: 10 }] }]);
  const now = new Date().toISOString(), old = new Date(Date.now() - 20 * 86400000).toISOString();
  await H.call('/rest/v1/stock_moves', [
    { item_id: id('D20001'), branch_key: 'haleb', delta: 4, reason: 'purchase', created_at: now },
    { item_id: id('D20001'), branch_key: 'haleb', delta: -2, reason: 'sale', created_at: now },
    { item_id: id('D20002'), branch_key: 'haleb', delta: -1, reason: 'transfer_out', created_at: now },
    { item_id: id('D20002'), branch_key: 'haleb', delta: -9, reason: 'sale', created_at: old }]);
  /* أدمن */
  let o = await H.open('inventory.html', { w: 390, h: 900, mobile: true, wait: 6000, init: H.ADMIN_INIT });
  let pg = o.pg;
  await pg.waitForFunction(() => document.querySelector('#branch-stats [data-mv]'), null, { timeout: 8000 }).catch(() => {});
  const a = await pg.evaluate(() => { const el = document.getElementById('branch-stats'); const card = el.querySelector('[data-sec="onhand"] .gd-card[data-key="haleb"]');
    return { mv: card && (card.querySelector('[data-mv]') || {}).textContent, eta: (el.querySelector('[data-sec="transit"] [data-eta]') || {}).textContent || '',
      margin: (el.querySelector('[data-sec="onhand"] [data-margin]') || {}).textContent || '', ex: !!el.querySelector('[data-gd-export]'),
      /* حساب مستقلّ: مبيع القطع اللي إلها كلفة − كلفتها (فروع المخزن بس) */
      exp: (() => { const keys = columns.filter(c => c.includeInTotal && c.isBranch && !c.isTransit).map(c => c.key); let sc = 0, cc = 0, sa = 0;
        allProducts.forEach(p => { const c = Number(p.cost_price) > 0 ? Number(p.cost_price) : 0; keys.forEach(k => { const v = Number(p[k]) || 0; if (v <= 0) return; sa += v * (Number(p.price) || 0); if (c) { sc += v * (Number(p.price) || 0); cc += v * c; } }); });
        return { m: Math.round(sc - cc), pct: Math.round((sc - cc) / sc * 100), old: Math.round(sa - cc) }; })() }; });
  ok(/٧ أيام:\D*4\D*3 \(مبيع 2\)/.test(a.mv || ''), '④ حركة حلب ٧ أيام: داخل ٤ · طالع ٣ (منها مبيع ٢) — القديم (٢٠ يوم) ما بينحسب: ' + a.mv);
  ok(/2026-12-20/.test(a.eta), '② «⏱️ أقرب وصول» من فاتورة الصين المفتوحة: ' + a.eta);
  ok(a.margin.includes('$' + a.exp.m.toLocaleString('en-US')) && a.margin.includes(a.exp.pct + '٪') && a.exp.old > a.exp.m, '③ الربح المتوقّع بس على اللي إلها كلفة: ' + a.margin + ' (المحسوب ' + a.exp.m + ' · الطريقة القديمة كانت ' + a.exp.old + ' منفوخ)');
  await pg.evaluate(() => document.querySelector('#branch-stats [data-sec="onhand"] .gd-card[data-key="haleb"]').click()); await sleep(900);
  const d = await pg.evaluate(() => { const dr = document.querySelector('#branch-stats [data-drill="haleb"]'); return dr ? { t: dr.innerText, chips: [...dr.querySelectorAll('[data-sec-cat]')].map(c => c.getAttribute('data-sec-cat')) } : null; });
  ok(d && d.chips.includes('عدسات') && d.chips.includes('إضاءة') && /5 قطعة · 1 منتج · \$50/.test(d.t) && /3 قطعة · 2 منتج · \$40/.test(d.t), '① حلب ⇐ أقسامه (عدسات ٥ · إضاءة ٣) بالقيمة للأدمن: ' + JSON.stringify(d && d.t.replace(/\s+/g, ' ')));
  await pg.evaluate(() => document.querySelector('#branch-stats [data-sec-cat="إضاءة"]').click()); await sleep(900);
  const f = await pg.evaluate(() => ({ cat: currentCategory, br: currentBranchFilter, on: !!document.querySelector('#branch-stats [data-sec-cat="إضاءة"].on'), names: [...document.querySelectorAll('[data-product-id], .product-row, tr[data-id]')].map(x => x.textContent).join(' ') }));
  ok(f.cat === 'إضاءة' && f.br === 'haleb' && f.on, '① الضغط على «إضاءة» = فلتر القسم الموجود (الفرع باقي حلب) والزرّ مضوّي: ' + JSON.stringify({ c: f.cat, b: f.br, on: f.on }));
  await pg.evaluate(() => { window.__ex = []; window.exportExcel = k => window.__ex.push(k); document.querySelector('#branch-stats [data-gd-export]').click(); });
  ok(a.ex && (await pg.evaluate(() => window.__ex.join())) === 'filtered', '⑤ «⬇️ Excel» ⇐ تصدير المعروض الموجود (مو تصدير جديد)');
  const real = o.errs.filter(e => !/favicon|404|400|406|503|Failed to load/.test(e));
  ok(!real.length, '[أدمن] لا أخطاء JS: ' + JSON.stringify(real.slice(0, 2)));
  await o.browser.close();
  /* موظّف */
  o = await H.open('inventory.html', { w: 390, h: 900, mobile: true, wait: 6000, init: H.STAFF_INIT }); pg = o.pg;
  await pg.evaluate(() => { const c = document.querySelector('#branch-stats [data-sec="onhand"] .gd-card[data-key="haleb"]'); c && c.click(); }); await sleep(900);
  const s = await pg.evaluate(() => { const el = document.getElementById('branch-stats'); return { t: el.innerText, drill: !!el.querySelector('[data-drill]') }; });
  ok(s.drill && !/\$/.test(s.t) && !/الربح/.test(s.t), '⑥ الموظّف: الأقسام بلا أرقام مال ولا ربح: ' + JSON.stringify({ drill: s.drill, dollar: /\$/.test(s.t) }));
  await o.browser.close();
  /* نقطة البيع */
  o = await H.open('pos.html', { w: 390, h: 900, mobile: true, wait: 6000, init: H.ADMIN_INIT });
  await sleep(800);
  ok(await o.pg.evaluate(() => !!(window.GMTDist && GMTDist.color('haleb') === '#d5001c')), '⑦ نقطة البيع بتحمّل المكوّن ⇐ «وين أعداده» بنفس لون الفرع بالجرد');
  await o.browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
