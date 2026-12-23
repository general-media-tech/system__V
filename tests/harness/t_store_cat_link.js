// (STO-F41 · STO-D17 · المالك س1470 · س1728) صفحة قسم مستقلّة برابط: فتح مباشر · تحديث · رجوع · قسم ⇐ منتج ⇐ رجوع · ترتيب وتصفية · السلّة محفوظة · زرّ نسخ الرابط بالإدارة
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; }; const sleep = ms => new Promise(r => setTimeout(r, ms));
const L = H.BASE + 'logo.jpg', P = (id, cat, price, brand, o) => ({ id, name: 'منتج ' + id, price, stock: 3, images: [L], category_ids: [].concat(cat), order: o || 0, specs: brand ? [{ label: 'الماركة', value: brand }] : [] });
const st = { banners: [], offers: [], branches: [], categories: [{ id: 'c1', name: 'إضاءة', order: 1, description: 'وصف قسم الإضاءة' }, { id: 'c1a', name: 'ألواح', parent_id: 'c1', order: 1 }, { id: 'c1b', name: 'فلاشات', parent_id: 'c1', order: 2 }, { id: 'c 2', name: 'درون', order: 2 }, { id: 'cp', name: 'باقات', order: 3 }, { id: 'ch', name: 'مخفي', hidden: true }],
  products: [P('a1', 'c1a', 30, 'Godox', 1), P('a2', 'c1a', 0, 'godox', 2), P('a3', ['c1a', 'c1b'], 10, 'Ulanzi (أولانزي)', 3), P('b1', 'c1b', 20, 'غير محدد', 1), P('x1', 'c 2', 500, 'DJI'), ...Array.from({ length: 60 }, (_, i) => P('n' + i, 'c 2', 5 + i, 'DJI', i + 1))] };
const INIT = `try{ if(!sessionStorage.getItem('z')){ localStorage.clear(); sessionStorage.setItem('z','1'); } localStorage.setItem('gmt_intro_seen_build','x'); localStorage.setItem('gmt_intro_vid_ts', String(Date.now())); }catch(e){}`;
(async () => {
  await H.seed(); await H.call('/rest/v1/gmt_store', [{ id: 1, updated_at: '2026-11-14T10:00:00Z', ...st }]);
  await H.call('/rest/v1/gmt_offers', { name: 'باقة', offer_type: 'bundle', offer_price: 30, original_price: 50, is_active: true, targets: { site: true, store: true, cats: ['cp'] }, image_url: L, images: [L], products: JSON.stringify([{ id: 'a1', name: 'منتج a1', qty: 1, price: 30 }]) });
  await Promise.all([[390, 844], [1366, 820]].map(async ([w, h]) => {
    const o = await H.open('logo.jpg', { init: INIT, w, h, mobile: w < 500, wait: 0 }), pg = o.pg;
    const load = async u => { await pg.goto('about:blank'); await pg.goto(H.BASE + 'store.html' + u, { waitUntil: 'domcontentloaded' }); await pg.waitForFunction(() => document.querySelectorAll('.pc').length > 0, null, { timeout: 15000 }); await sleep(900); };
    const S = () => pg.evaluate(() => { const p = document.getElementById('cat-page'), vis = !!p && p.offsetHeight > 0, area = document.querySelector('[data-container="products-area"]'); const pm = document.getElementById('product-modal'); return { vis, home: area.offsetHeight > 0, h1: vis ? p.querySelector('h1').innerText : '', n: vis ? p.querySelector('#cp-count').innerText : '', ids: vis ? [...p.querySelectorAll('.cp-grid .pc h4')].map(x => x.innerText.replace('منتج ', '')) : [], crumbs: vis ? p.querySelector('.cp-crumbs').innerText.replace(/\s+/g, ' ').trim() : '', hash: location.hash, y: Math.round(scrollY), cols: vis ? getComputedStyle(p.querySelector('.cp-grid')).gridTemplateColumns.split(' ').length : 0, over: document.documentElement.scrollWidth - innerWidth, pm: !!pm && pm.classList.contains('active'), cart: store.cart.length }; });
    const back = async () => { await pg.evaluate(() => history.back()); await sleep(500); };
    await load('#cat=c1'); let x = await S();
    ok(x.vis && !x.home && x.h1 === 'إضاءة' && x.ids.join() === 'a1,a2,a3,b1', w + ' رابط مباشر ⇒ صفحة القسم وحدها بمنتجاته ومنتجات فروعه بلا تكرار: ' + x.ids.join());
    ok(/4 منتجات/.test(x.n) && x.crumbs === 'الرئيسية إضاءة' && await pg.evaluate(() => /وصف قسم الإضاءة/.test(document.querySelector('.cp-desc').innerText) && /^إضاءة — /.test(document.title)), w + ' العدد والمسار والوصف وعنوان التبويب');
    ok(x.cols === (w < 500 ? 2 : 4) && x.over <= 0, w + ' الشبكة ' + x.cols + ' أعمدة وبلا تمرير أفقي');
    await pg.reload({ waitUntil: 'domcontentloaded' }); await pg.waitForFunction(() => document.querySelectorAll('.pc').length > 0); await sleep(900); x = await S(); ok(x.vis && x.h1 === 'إضاءة', w + ' التحديث بيضلّ على نفس القسم');
    const sort = async v => { await pg.evaluate(v => { const s = document.getElementById('cp-sort'); s.value = v; s.dispatchEvent(new Event('change', { bubbles: true })); }, v); return (await S()).ids.join(); };
    ok(await sort('low') === 'a3,b1,a1,a2', w + ' السعر من الأقل (بلا سعر آخر شي)'); ok(await sort('high') === 'a1,b1,a3,a2', w + ' السعر من الأعلى'); await sort('');
    const br = await pg.evaluate(() => [...document.querySelectorAll('[data-cp-brand]')].map(b => b.dataset.cpBrand).join('|')); ok(br === '|Godox|Ulanzi', w + ' الماركات موحّدة وبلا «غير محدد»: ' + br);
    if (w < 500) { ok(await pg.evaluate(() => document.querySelector('.cp-aside').offsetHeight === 0), w + ' التصفية مطويّة بالموبايل'); await pg.click('[data-cp-filter]'); } ok(await pg.evaluate(() => document.querySelector('.cp-aside').offsetHeight > 0), w + ' التصفية ظاهرة');
    await pg.click('[data-cp-brand="Godox"]'); x = await S(); ok(x.ids.join() === 'a1,a2' && /منتجان/.test(x.n), w + ' تصفية ماركة ⇒ منتجان'); await pg.evaluate(() => document.querySelector('[data-cp-brand=""]').click());
    await pg.evaluate(() => document.querySelector('.cp-aside [data-cp-cat="c1b"]').click()); await sleep(200); x = await S(); ok(x.h1 === 'فلاشات' && x.hash === '#cat=c1b' && x.ids.join() === 'b1,a3' && x.crumbs === 'الرئيسية إضاءة فلاشات', w + ' قسم فرعي بصفحته ومساره');
    await back(); x = await S(); ok(x.h1 === 'إضاءة' && x.hash === '#cat=c1', w + ' رجوع ⇒ القسم الأب');
    /* من الواجهة */
    await load(''); await pg.evaluate(() => window.scrollTo(0, 260)); await sleep(100); const y0 = (await S()).y;
    await pg.evaluate(() => document.querySelector('[data-cat-card="c 2"]').click()); await sleep(300); x = await S(); ok(x.vis && x.h1 === 'درون' && x.hash === '#cat=c%202' && x.y === 0, w + ' بطاقة القسم ⇒ صفحته من أوّلها');
    ok(x.ids.length === 40 && /61 منتجاً/.test(x.n), w + ' أوّل ٤٠ والعدد الكامل ٦١'); await pg.evaluate(() => window.scrollTo(0, document.body.scrollHeight)); await sleep(700); ok((await S()).ids.length === 61, w + ' الباقي بينزل مع التمرير');
    await pg.evaluate(() => window.scrollTo(0, 700)); await sleep(150); await pg.evaluate(() => { _quickAddToCart(store.products[0]); document.querySelectorAll('#cat-page .pc')[8].click(); }); await sleep(800); x = await S(); ok(x.pm && /^#product=/.test(x.hash), w + ' فتح منتج من القسم');
    await back(); x = await S(); ok(!x.pm && x.vis && x.h1 === 'درون' && x.hash === '#cat=c%202' && Math.abs(x.y - 700) < 5, w + ' زرّ الرجوع ⇒ نفس القسم ونفس المكان ' + x.y);
    await pg.evaluate(() => document.querySelectorAll('#cat-page .pc')[8].click()); await sleep(700); await pg.evaluate(() => closeModal('product-modal')); await sleep(400); x = await S(); ok(!x.pm && x.hash === '#cat=c%202' && Math.abs(x.y - 700) < 5, w + ' زرّ × ⇒ نفس القسم');
    await pg.evaluate(() => { openProductModal('a1'); closeModal('product-modal'); openProductModal('a3'); }); await sleep(900); x = await S(); ok(x.pm && x.hash === '#product=a3', w + ' منتج ⇐ منتج فوراً'); await back(); x = await S(); ok(!x.pm && x.h1 === 'درون', w + ' ورجوع وحدة ⇒ القسم');
    await back(); x = await S(); ok(!x.vis && x.home && !x.hash && Math.abs(x.y - y0) < 5, w + ' رجوع ⇒ الواجهة بمكانها ' + x.y + '/' + y0); ok(x.cart === 1, w + ' السلّة محفوظة');
    /* بحث من القسم */
    await pg.evaluate(() => { GMTCat.go('c1'); performSearch('منتج x1'); }); await sleep(300); ok(await pg.evaluate(() => document.getElementById('cat-page').offsetHeight === 0 && document.querySelectorAll('[data-sr-id]').length > 0), w + ' بحث من صفحة القسم ⇒ نتائج كلّ المتجر'); await pg.evaluate(() => closeSearch()); x = await S(); ok(x.vis && x.h1 === 'إضاءة', w + ' مسح البحث ⇒ القسم');
    await pg.evaluate(() => { openCategoriesModal(); document.querySelector('[data-cm-cat="c1a"]').click(); }); await sleep(300); x = await S(); ok(x.h1 === 'ألواح', w + ' نافذة الأقسام ⇒ الصفحة');
    await pg.evaluate(() => GMTCat.go('cp')); await sleep(1200); ok(await pg.evaluate(() => document.querySelectorAll('#cat-page [data-pkg]').length === 1 && /باقة واحدة/.test(document.getElementById('cp-count').innerText)), w + ' قسم باقات ⇒ الباقة ظاهرة');
    await pg.evaluate(() => document.querySelector('#cat-page [data-pkg]').click()); await sleep(500); ok(await pg.evaluate(() => /^#package=/.test(location.hash) && document.getElementById('package-modal').classList.contains('active')), w + ' فتح الباقة'); await back(); ok(await pg.evaluate(() => location.hash === '#cat=cp' && !document.getElementById('package-modal').classList.contains('active')), w + ' رجوع من الباقة ⇒ القسم');
    await load('#product=a1'); await sleep(600); x = await S(); ok(x.pm, w + ' رابط منتج مباشر'); await pg.evaluate(() => closeModal('product-modal')); await sleep(300); x = await S(); ok(!x.hash && x.home, w + ' × ⇒ الواجهة');
    for (const u of ['#cat=nope', '#cat=ch']) { await load(u); x = await S(); ok(!x.vis && x.home && !x.hash, w + ' ' + u + ' ⇒ الواجهة'); }
    const real = o.errs.filter(e => !/status of|Failed to load|favicon|AudioContext/.test(e)); ok(!real.length, w + ' لا أخطاء JS ' + real.slice(0, 2).join(' / ')); await o.browser.close();
  }));
  /* الإدارة */
  const a = await H.open('admin_store.html', { init: `sessionStorage.setItem('gmt_admin_mode','1')`, w: 1280, h: 850, wait: 5000 });
  const r = await a.pg.evaluate(async () => { let t = ''; Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: x => { t = x; return Promise.resolve(); } } }); const b = document.querySelector('[data-cat-link="c 2"]'); if (b) b.click(); await new Promise(r => setTimeout(r, 50)); return { t, n: document.querySelectorAll('[data-cat-link]').length }; });
  ok(r.n === 6 && /store\.html#cat=c%202$/.test(r.t), 'الإدارة: زرّ نسخ لكلّ قسم ⇒ ' + r.t); await a.browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
