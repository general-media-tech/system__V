// (seq 2443/2444) «كل ما عم اكبس زر عم بخرجني من نقطة البيع» · «زر الرجوع … خارج نقطة البيع عم ياخذني»:
// نقطة البيع طبقة جوّا الرئيسية أو صفحة لحالها ⇒ رجوع الهاتف بيسكّر النافذة/الشاشة المفتوحة بس · تسكير ✕ ما بيطلّع · من المنتجات ⇒ الرئيسية
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const INIT = H.ADMIN_INIT + ";try{localStorage.setItem('gmt_whatsnew_seen','999999');if(!sessionStorage.getItem('gmt_acting'))sessionStorage.setItem('gmt_acting',JSON.stringify({admin:'فاحص',branch_key:'daraa',branch_name:'درعا'}))}catch(e){}";
(async () => {
  await H.seed();
  await H.call('/rest/v1/invoices', [{ inv_number: 'S-1', customer_name: 'زبون', total: 50, branch_key: 'daraa', payment_status: 'paid', sale_type: 'نقدي', created_at: new Date().toISOString() }]);
  for (const mode of ['طبقة', 'صفحة']) {
    const L = mode === 'طبقة';
    const { browser, pg, errs } = await H.open('home.html', { init: INIT, w: 390, h: 844, mobile: true, wait: 3000 });
    if (L) await pg.evaluate(() => { const a = document.createElement('a'); a.href = 'pos.html?acting=1'; document.body.appendChild(a); a.click(); });
    else await pg.goto(H.BASE + 'pos.html?acting=1');
    const F = () => L ? pg.frames().find(f => /pos\.html/.test(f.url())) : pg;
    for (let i = 0; i < 40 && !(F() && await F().evaluate(() => !!(window.GMTBack && window.openInvoiceHistory && document.querySelector('.view.active')) && getComputedStyle(document.getElementById('main-app')).display !== 'none').catch(() => false)); i++) await pg.waitForTimeout(300);
    await pg.waitForTimeout(2500);
    const inPos = async () => L ? pg.evaluate(() => document.getElementById('gmt-lh').classList.contains('on')) : /pos\.html/.test(pg.url());
    const view = () => F().evaluate(() => (document.querySelector('.view.active') || {}).id);
    const big = () => F().evaluate(() => [...document.querySelectorAll('body>*,body *')].filter(e => { const s = getComputedStyle(e); return s.position === 'fixed' && s.display !== 'none' && s.visibility !== 'hidden' && s.pointerEvents !== 'none' && e.offsetHeight > 300 && e.offsetWidth > 200; }).map(e => e.id || String(e.className).slice(0, 24)).join() + '#' + GMTBack._stack.map(e => e.id || 'x').join());
    const back = async () => { await pg.goBack({ timeout: 3000 }).catch(() => {}); await pg.waitForTimeout(700); };
    const tap = (fn) => F().evaluate(fn).then(() => pg.waitForTimeout(900));
    const base = await big();
    await tap(() => openInvoiceHistory()); const v1 = await view(); await back();
    ok(v1 === 'v-invoices' && await inPos() && await view() === 'v-products', mode + ': الفواتير ⇒ رجوع ⇒ المنتجات (مو برّا): ' + await view());
    for (const [n, f] of [['زبائني', () => GMTMyCust.open()], ['تقرير المنتجات', () => openProductsReport()], ['☰ القائمة', () => document.getElementById('hdr-more-btn').click()], ['طباعة باركود', () => openBarcodeModal()], ['الإشعارات', () => GMTPush.openPanel(['pos'])], ['فرعي', () => openBranchPage('overview')], ['جرد المخزون', () => openStockCount && openStockCount()]]) {
      try { await tap(f); } catch (e) { ok(false, mode + ': ' + n + ' ⇒ ' + e.message.slice(0, 90)); continue; }
      let o = base; for (let i = 0; i < 12 && (o = await big()) === base; i++) await pg.waitForTimeout(250); if (o === base) { ok(false, mode + ': ' + n + ' ما انفتحت'); continue; } await back();
      ok(await inPos() && await big() === base, mode + ': ' + n + ' ⇒ رجوع ⇒ بيسكّر هي وبس' + (await big() === base ? '' : ' — ضلّ: ' + await big()));
      while (await inPos() && await big() !== base) { const w = await big(); await back(); if (await big() === w) break; }
      if (!await inPos()) break;
    }
    /* تسكير ✕ مرّات ورا بعض ثمّ أيّ كبسة: كان بيشيل خطوة الرئيسية */
    for (let i = 0; i < 3; i++) { await tap(() => openBarcodeModal()); await tap(() => closeBarcodeModal()); await tap(() => openInvoiceHistory()); await tap(() => goTo('v-products')); }
    ok(await inPos() && await view() === 'v-products', mode + ': فتح وتسكير ✕ ٣ مرّات ⇒ لسّا بنقطة البيع');
    /* البيع: منتج ⇒ بيانات العميل ⇒ رجوع ⇒ السلّة متل ما هي */
    await tap(() => { const p = allProducts.find(x => !x._is_offer); toggleProd(p.id); }); await tap(() => goTo('v-checkout')); await back();
    ok(await inPos() && await view() === 'v-products' && await F().evaluate(() => Object.keys(cart).length) === 1, mode + ': بيانات العميل ⇒ رجوع ⇒ المنتجات والسلّة ما ضاعت');
    if (L) { await back(); ok(!await inPos() && /home\.html/.test(pg.url()), 'طبقة: من المنتجات ⇒ رجوع ⇒ الرئيسية (متل قبل)'); }
    const real = errs.filter(e => !/status of (4\d\d|503)|Failed to load resource|favicon|net::ERR/.test(e)); ok(!real.length, mode + ': بلا أخطاء JS ' + real.slice(0, 2).join(' / '));
    await browser.close();
  }
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('✘ ' + e.message); process.exit(1); });
