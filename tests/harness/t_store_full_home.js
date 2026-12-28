// (seq 3083 «ازرار عرض الكل وقصرتهم ما بدي هيك شيء ابدا») الرئيسية كاملة: كلّ الأقسام الفرعية وكلّ منتجات الصفّ بلا «عرض الكل» · أسماء للأزرار والصور · مجموع واحد للمنتج مع ملحقاته (STO-F77 · F79)
const H = require('./h.js'); let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const IMG = 'img/p/' + require('fs').readdirSync(require('path').join(__dirname, '..', '..', 'img/p')).filter(f => /^lens_.*\.(jpg|png)$/.test(f))[0];
const cats = [{ id: 'top', name: 'الإضاءة', order: 0 }].concat([1, 2, 3, 4, 5].map(i => ({ id: 'k' + i, name: 'فرع ' + i, parent_id: 'top', order: i })));
const products = []; [1, 2, 3, 4, 5].forEach(i => { for (let j = 0; j < (i === 1 ? 20 : 4); j++) products.push({ id: `p${i}_${j}`, name: `منتج ${i}-${j}`, price: 100, category_id: 'k' + i, images: [H.BASE + IMG] }); });
products[0].options = [{ type: 'المقاس', required: true, affectsPrice: true, values: [{ name: 'صغير', price: 100 }, { name: 'كبير', price: 150 }] }];
const st = { categories: cats, banners: [], offers: [], branches: [], products, packages: [] };
const V = `try{ localStorage.clear(); localStorage.setItem('gmt_intro_seen_build','x'); localStorage.setItem('gmt_intro_vid_ts', String(Date.now())); }catch(e){}`;
(async () => {
  await H.seed(); await H.call('/rest/v1/gmt_store', [{ id: 1, updated_at: '2026-11-14T10:00:00Z', ...st }]);
  const o = await H.open('logo.jpg', { init: V, w: 390, h: 844, mobile: true, wait: 0 });
  await o.ctx.route(/home\.json/, r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(st) }));
  await o.pg.goto(H.BASE + 'store.html', { waitUntil: 'domcontentloaded' }); await o.pg.waitForTimeout(3500);
  const info = () => o.pg.evaluate(() => { const S = [...document.querySelectorAll('section[data-category-parent="top"]')]; const b = document.querySelector('[data-kids-more]'); const cb = [...document.querySelectorAll('.pc .quick-cart-btn')];
    return { vis: S.filter(x => x.offsetHeight > 0).map(x => x.dataset.categorySection), all: S.length, more: b && b.textContent, row1: S[0].querySelectorAll('.pc').length, all1: (S[0].querySelector('.row-all') || {}).innerText, late: S.slice(3).reduce((n, x) => n + x.querySelectorAll('.pc').length, 0),
      noName: cb.filter(x => !x.getAttribute('aria-label')).length, btns: cb.length, noAlt: [...document.querySelectorAll('.pc-img img')].filter(x => !x.alt).length, h1: [...document.querySelectorAll('h1')].filter(x => x.offsetParent).length, chips: document.querySelectorAll('[data-sub-strip="top"] .sub-chip').length }; });
  const a = await info();
  ok(a.vis.join() === 'k1,k2,k3,k4,k5' && !a.more, 'كلّ الفروع الخمسة ظاهرين بلا زرّ: ' + a.vis);
  ok(a.late === 8 && a.chips === 5, 'الفروع الأخيرة ببطاقاتها، وكلّ الفروع بالشريط (' + a.late + ' · ' + a.chips + ')');
  ok(a.row1 === 20 && !a.all1, 'صفّ طويل ⇐ كلّ منتجاته الـ20 بلا «عرض الكل»');
  ok(await o.pg.evaluate(() => !/عرض الكل|عرض باقي/.test(document.getElementById('main-content').innerText) && !document.querySelector('.row-all,.sec-all,.kids-more')), 'ولا «عرض الكل» ولا «عرض باقي» بكلّ الرئيسية');
  ok(a.btns > 0 && !a.noName && !a.noAlt && a.h1 === 1, 'كلّ أزرار السلّة والصور إلها اسم، وعنوان رئيسي واحد ' + JSON.stringify([a.btns, a.noName, a.noAlt, a.h1]));


  await o.pg.evaluate(() => renderProducts()); await o.pg.waitForTimeout(400); const c = await info(); ok(c.vis.length === 5 && c.row1 === 20 && c.late === 8, 'بعد إعادة الرسم نفس الشي');
  await o.pg.click('section[data-category-section="k1"] h3'); await o.pg.waitForTimeout(500);
  ok(await o.pg.evaluate(() => GMTCat.current() === 'k1' && document.querySelectorAll('.cp-grid .pc').length === 20), 'اسم القسم بيفتح صفحة القسم بكلّ منتجاته (20)');
  await o.pg.evaluate(() => { window.gmtComplements = () => store.products.filter(p => p.id === 'p2_0' || p.id === 'p3_0'); GMTCat.home(true); store.cart = []; openProductModal('p1_0'); }); await o.pg.waitForTimeout(700);
  const tot = () => o.pg.evaluate(() => ({ t: (document.getElementById('pmc-tot') || {}).innerText || '', b: document.getElementById('pmc-add').textContent, d: document.getElementById('pmc-add').disabled, n: store.cart.length }));
  const t0 = await tot(); ok(t0.d && !t0.t, 'بلا اختيار: الزرّ موقوف وبلا مجموع');
  await o.pg.evaluate(() => { document.querySelectorAll('#pm-complete .pmc').forEach(x => x.click()); }); const t1 = await tot();
  const num = s => (s.match(/[\d.,]+/g) || []).map(x => +x.replace(/,/g, '')).pop();
  ok(!t1.d && t1.t.includes('المجموع') && num(t1.b) > 0, 'ملحقان بعلامة ⇐ مجموع واحد: ' + t1.t.replace(/\s+/g, ' ') + ' | ' + t1.b);
  await o.pg.evaluate(() => pmCompleteAdd()); const t2 = await tot(); ok(t2.n === 0, 'المقاس مو مختار ⇐ ما بيدخل ولا ملحق للسلّة لحاله');
  await o.pg.evaluate(() => { [...document.querySelectorAll('#product-modal-variants button')].find(x => /كبير/.test(x.textContent)).click(); }); await o.pg.waitForTimeout(150); const t3 = await tot();
  ok(Math.abs(num(t3.b) - num(t1.b) - 50) < 1.01, 'تبديل المقاس (+50) بيبدّل المجموع: ' + num(t1.b) + ' ⇐ ' + num(t3.b));
  await o.pg.evaluate(() => productModalChangeQty(1)); await o.pg.waitForTimeout(150); const t4 = await tot(); ok(num(t4.b) - num(t3.b) > 140, 'الكمّية ٢ بتنحسب: ' + num(t4.b));
  await o.pg.evaluate(() => pmCompleteAdd()); await o.pg.waitForTimeout(300);
  const cart = await o.pg.evaluate(() => store.cart.map(x => [x.id, x.qty, x.price])); ok(cart.length === 3 && cart.some(x => x[0] === 'p1_0' && x[1] === 2 && x[2] === 150), 'السلّة: المنتج ×٢ + ملحقين ' + JSON.stringify(cart));
  await o.pg.evaluate(() => document.querySelectorAll('.modal-overlay.active').forEach(m => closeModal(m.id))); await o.pg.waitForTimeout(700);
  const sb = await o.pg.evaluate(async () => { const S = document.getElementById('app-sidebar'), w = t => new Promise(r => setTimeout(r, t)), u0 = location.pathname; openSidebar(); await w(500); const op = getComputedStyle(S).display !== 'none' && document.getElementById('sidebar-panel').getBoundingClientRect().left < innerWidth - 50; history.back(); await w(900); return { op, cl: getComputedStyle(S).display === 'none', same: location.pathname === u0 }; });
  ok(sb.op && sb.cl && sb.same, 'رجوع الهاتف بيسكّر القائمة الجانبية وبيضلّ بالمتجر ' + JSON.stringify(sb));
  const e = o.errs.filter(x => !/Failed to load|favicon|status of|ERR_/.test(x)); ok(!e.length, 'بلا أخطاء JS ' + e.slice(0, 2)); await o.browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('✘ ' + e.stack.slice(0, 400)); process.exit(1); });
