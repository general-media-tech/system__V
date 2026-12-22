// (CAT-D02 · CAT-D01 · CAT-F07) قبل منتج جديد «شكله موجود عندك» بالجرد وبفاتورة الشراء · «برو» مو نفسه · حذف المكرّر بينقل صوره · «بلا سعر» بالمراجعة · فشل الفواتير بينقال
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms)); const real = e => e.filter(x => !/Failed to load resource|status of|ERR_|img.b[.]png|import_log/.test(x));   /* صورة الاختبار الناقصة + الـ500 المقصود */
const dump = () => H.call('/__dump', undefined, 'GET');
(async () => {
  await H.seed();
  const [K, P, D] = await H.call('/rest/v1/products', [
    { name: 'هيد Godox AD600', barcode: 'SN1', price: 300, cost_price: 200, net_cost: 260, haleb: 2, image_url: 'img/logo.png', images: ['img/logo.png'], group_name: 'اضاءة' },
    { name: 'هيد Godox AD600 Pro', barcode: 'SN2', price: 500, cost_price: 0, haleb: 1, group_name: 'اضاءة' },
    { name: 'هيد Godox AD600 (نسخة)', barcode: 'SN3', price: 0, haleb: 0, image_url: 'img/b.png', images: ['img/b.png'], group_name: 'اضاءة' }]);
  for (const [w, mob] of [[1366, false], [390, true]]) {
    const { browser, pg, errs } = await H.open('purchase.html', { init: H.ADMIN_INIT, w, h: 850, mobile: mob, wait: 5000 });
    await pg.evaluate(() => { openNpModal('هيد Godox AD600 Pro'); }); await sleep(200);
    await pg.evaluate(() => { npSaveChecked(); }); await pg.waitForSelector('#gmt-sim', { timeout: 5000 }).catch(() => {});
    const v = await pg.evaluate(() => ({ t: (document.getElementById('gmt-sim') || {}).innerText || '', b: [...document.querySelectorAll('#gmt-sim [data-sim-use]')].map(x => x.textContent), sw: document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1 }));
    ok(/شكله موجود عندك/.test(v.t) && v.b[0] === 'هاد هو' && v.b.includes('مع هيك هو') && /إصدار مختلف \(برو\)/.test(v.t) && v.sw, w + ': الشراء: Pro الموجود أوّل، وبلا Pro معلّم «إصدار مختلف»: ' + JSON.stringify(v.b));
    await pg.click('#gmt-sim [data-sim-use="0"]'); await sleep(500);
    const c = await pg.evaluate(() => ({ ids: cart.map(x => String(x.product.id)), open: !document.getElementById('npModal').classList.contains('hidden') }));
    ok(c.ids.length === 1 && c.ids[0] === String(P.id) && !c.open, w + ': «هاد هو» ⇐ الموجود بالسلّة وما انعمل جديد');
    await pg.evaluate(() => { openNpModal('ستاند Zyx77 معدني'); npSaveChecked(); }); await sleep(500);
    ok(await pg.evaluate(() => !document.getElementById('gmt-sim') && cart.length === 2 && cart.some(x => x.product._pending)), w + ': اسم ما إلو شبيه ⇐ بيمشي بلا سؤال');
    if (!mob) {
      await pg.evaluate(() => sb('POST', '/rest/v1/products', { name: 'منتج من فاتورة', price: 0 })); await sleep(1600);
      ok(await pg.evaluate(() => { const b = document.getElementById('np-review'); return !!b && /بحاجة مراجعة/.test(b.textContent) && /care=new/.test(b.querySelector('a').getAttribute('href')); }), 'منتج جديد انحفظ من الفاتورة ⇐ شريط «بحاجة مراجعة» برابط');
    }
    ok(!real(errs).length, w + ': الشراء: لا أخطاء JS ' + real(errs).slice(0, 2).join(' / ')); await browser.close();
  }
  const { browser, pg, ctx, errs } = await H.open('inventory.html', { init: H.ADMIN_INIT, w: 1366, h: 900, mobile: false, wait: 6500 });
  const n0 = (await dump()).products.length;
  await pg.evaluate(() => { switchAppMode('products'); openProductModal(); }); await sleep(600);
  await pg.evaluate(() => { document.getElementById('f-name').value = 'هيد Godox AD600'; saveProduct(); }); await pg.waitForSelector('#gmt-sim', { timeout: 6000 }).catch(() => {});
  ok(/نفس الاسم/.test(await pg.evaluate(() => (document.getElementById('gmt-sim') || {}).innerText || '')) && (await dump()).products.length === n0, 'الجرد: منتج جديد بنفس الاسم ⇐ بيسأل قبل الحفظ');
  await pg.evaluate(() => document.querySelector('#gmt-sim [data-sim-new]').click()); await sleep(2500);
  ok((await dump()).products.length === n0 + 1, '«لا، هاد منتج جديد» ⇐ بينحفظ عادي');
  /* المكرّر ⇐ صوره للباقي */
  await pg.evaluate(() => { allProducts = allProducts.filter(p => !(p.name === 'هيد Godox AD600' && p.barcode !== 'SN1')); });
  await pg.evaluate(id => { openDeleteModal(id); confirmDelete(); }, D.id); await pg.waitForSelector('.gmtask-ov', { timeout: 8000 }).catch(() => {});
  const q = await pg.evaluate(() => (document.querySelector('.gmtask-ov') || {}).innerText || '');
  ok(/إلو 1 صورة/.test(q), 'مكرّر إلو صورة مو عند الأصل ⇐ بيسأل: ' + q.slice(0, 90).replace(/\n/g, ' '));
  for (const b of await pg.$$('.gmtask-ov button')) { if ((await b.textContent()).trim() === 'انقل الصور') { await b.click(); break; } }
  await sleep(2500); const d = await dump(), k = d.products.find(p => p.id === K.id);
  ok(!d.products.some(p => p.id === D.id) && JSON.stringify(k.images) === '["img/logo.png","img/b.png"]' && k.image_url === 'img/logo.png', 'انتقلت الصورة والمكرّر راح: ' + JSON.stringify(k.images));
  /* المراجعة: بلا سعر/كلفة + فشل قراءة الفواتير بينقال */
  await ctx.route(/\/rest\/v1\/import_log\?select=inv_number,created_at,items_snapshot/, r => r.fulfill({ status: 500, contentType: 'application/json', body: '{"message":"x"}' }));
  await pg.evaluate(() => { _rvBuy = null; return openReviewList(); }); await sleep(900);
  const rv = await pg.evaluate(() => ({ e: !!document.querySelector('#gmt-review [data-rv-err]'), t: document.getElementById('gmt-review').innerText }));
  ok(rv.e && /بلا سعر بيع/.test(rv.t) && /بلا كلفة/.test(rv.t), '«بحاجة مراجعة»: بلا سعر بيع · بلا كلفة (أدمن) · وفشل الفواتير مكتوب مو ساكت');
  ok(!real(errs).length, 'الجرد: لا أخطاء JS ' + real(errs).slice(0, 2).join(' / ')); await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
