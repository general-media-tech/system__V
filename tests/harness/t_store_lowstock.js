// (seq B1312 · STO-F10) «كل شيء تحت الثلاث قطع يكتب مخزون قليل سواء فارغ او سواء في اقل من ثلاث قطع · ما يكتب الاعداد»
// الكمّية من الجرد (inv_id) ⇐ 0/2/3 قطع ⇐ «مخزون قليل» بالبطاقة وبصفحة المنتج · 10 قطع ⇐ ولا شي · ما في أرقام · قائمة بلا جرد ⇐ ولا شي
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  const P = (id, haleb) => ({ id, name: 'منتج ' + id, price: 20, haleb, homs: 0, daraa: 0, kurani: 0, sarmada: 0, fakhouri: 0, hny_sbyl: 0 });
  await H.call('/rest/v1/products', [P('i0', 0), P('i2', 2), P('i3', 3), P('i10', 10)]);
  const L = (sid, inv, stock) => ({ id: sid, name: 'قائمة ' + sid, price: 20, inv_id: inv, stock, category_ids: ['c1'], images: [] });
  await H.call('/rest/v1/gmt_store', [{ id: 1, categories: [{ id: 'c1', name: 'إضاءة' }], banners: [],
    products: [L('s0', 'i0', 0), L('s2', 'i2', 2), L('s3', 'i3', 3), L('s10', 'i10', 10), { id: 'sx', name: 'قائمة بلا جرد', price: 20, category_ids: ['c1'], images: [] }] }]);
  const { browser, pg, errs } = await H.open('store.html', { init: "try{localStorage.removeItem('gmt_session')}catch(e){}", wait: 7000 });
  const r = await pg.evaluate(() => ({
    fn: [0, 1, 2, 3, 4, 10].map(q => gmtLowStock({ inv_id: 'x', stock: q })),
    noInv: gmtLowStock({ stock: 0 }), opts: gmtLowStock({ inv_id: 'x', stock: 0, options: [{ values: [] }] }),
    badges: [...document.querySelectorAll('[data-lowstock]')].map(b => b.closest('[class]') && b.textContent.trim()),
    cards: (() => { const out = {}; document.querySelectorAll('.gmt-lowstock').forEach(b => { const h = b.parentElement && b.parentElement.querySelector('h4'); if (h) out[h.textContent.trim()] = b.textContent.trim(); }); return out; })()
  }));
  ok(JSON.stringify(r.fn) === '[true,true,true,true,false,false]', 'القاعدة: 0 · 1 · 2 · 3 ⇐ «مخزون قليل» · 4 و10 ⇐ لا: ' + JSON.stringify(r.fn));
  ok(!r.noInv && !r.opts, 'قائمة بلا منتج جرد أو بخيارات ⇐ ما منحكم (ما منعرف الكمّية)');
  const names = Object.keys(r.cards);
  ok(names.includes('قائمة s0') && names.includes('قائمة s2') && names.includes('قائمة s3') && !names.includes('قائمة s10') && !names.includes('قائمة بلا جرد'), 'البطاقات: الفارغ و٢ و٣ قطع عليهن «مخزون قليل» · ١٠ قطع وبلا جرد لأ: ' + names.join('، '));
  ok(Object.values(r.cards).every(t => t === 'مخزون قليل' && !/\d/.test(t)), 'النصّ «مخزون قليل» بس — بلا أرقام قطع');
  await pg.evaluate(() => openProductModal('s2')); await pg.waitForTimeout(600);
  const m2 = await pg.evaluate(() => { const e = document.getElementById('pm-lowstock'); return e && e.style.display !== 'none' ? e.textContent.trim() : ''; });
  ok(/مخزون قليل/.test(m2) && !/\d/.test(m2), 'صفحة المنتج (٢ قطع): «' + m2 + '»');
  await pg.evaluate(() => { try { closeModal('product-modal'); } catch (_) {} openProductModal('s10'); }); await pg.waitForTimeout(600);
  ok(await pg.evaluate(() => { const e = document.getElementById('pm-lowstock'); return !e || e.style.display === 'none'; }), 'صفحة المنتج (١٠ قطع): ما في شارة');
  ok(!errs.filter(e => !/favicon|404|Failed to load resource|net::/i.test(e)).length, 'بلا أخطاء صفحة: ' + errs.slice(0, 2).join(' | '));
  await browser.close();
  console.log(fails ? 'FAIL ' + fails + ' / ' + (pass + fails) : 'ALL PASS (' + pass + ')');
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
