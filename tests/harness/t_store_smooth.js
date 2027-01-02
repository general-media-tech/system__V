// (CRIT-F06 · seq 2495 «حل مشكلة البطء والتعليق بالصفحات») الرئيسية بتنرسم على دفعات · وتحديث الجرد بيبدّل البطاقات اللي تغيّرت بس
const H = require('./h.js'); let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed(); const inv = await H.call('/rest/v1/products', Array.from({ length: 8 }, (_, i) => ({ name: 'جرد ' + i, barcode: 'SM000' + i, price: 50 + i, haleb: 3 })));
  const cats = Array.from({ length: 8 }, (_, i) => ({ id: 'c' + i, name: 'قسم ' + i, order: i })), products = [];
  cats.forEach((c, i) => { for (let j = 0; j < 6; j++) products.push({ id: c.id + 'p' + j, name: 'منتج ' + i + '-' + j, price: 50 + i, stock: 3, images: [H.BASE + 'logo.jpg'], description: 'وصف كافٍ للمنتج حتى يظهر', category_id: c.id, category_ids: [c.id], ...(j ? {} : { inv_id: inv[i].id }) }); });
  await H.call('/rest/v1/gmt_store', [{ id: 1, updated_at: '2026-12-01T00:00:00Z', categories: cats, banners: [], offers: [], products }]);
  await H.call('/rest/v1/products?id=eq.' + inv[6].id, { price: 99 }, 'PATCH');
  const init = `try{localStorage.setItem('gmt_intro_seen_build','x');localStorage.setItem('gmt_intro_vid_ts',String(Date.now()));localStorage.removeItem('gmt_store_inv_v1')}catch(e){}
    document.addEventListener('DOMContentLoaded',()=>{const f=window.renderProducts;window.__r=[];window.renderProducts=function(){const x=f.apply(this,arguments);__r.push(document.querySelectorAll('[data-category-section] .pc').length);return x};
      const g=window._patchCards;window.__p=[];window._patchCards=function(b){const q=i=>[...document.querySelectorAll('[data-category-section=c'+i+'] .pc')];window.__was=[q(6)[0],q(6)[1],q(6)[0]&&q(6)[0].querySelector('img')];const x=g.apply(this,arguments);__p.push(x);return x}},{capture:true});`;
  const o = await H.open('store.html', { w: 390, h: 844, mobile: true, wait: 7000, init }), p = o.pg;
  const r = await p.evaluate(() => { const q = [...document.querySelectorAll('[data-category-section=c6] .pc')], w = window.__was || []; return { r: __r, p: __p, all: document.querySelectorAll('[data-category-section] .pc').length, per: [...document.querySelectorAll('section[data-category-section]')].map(s => s.querySelectorAll('.pc').length).join(), price: q[0].textContent, img: q[0].querySelector('img') === w[2], other: q[1] === w[1], had: !!w[2], q: _slQ.length, on: _slOn }; });
  ok(r.r[r.r.length - 1] === 12 /* (STO-F113) ممكن تسبقها رسمة النسخة الخفيفة */ && r.all === 48 && /^6(,6){7}$/.test(r.per), 'أوّل ٣ صفوف: ٤ بطاقات بكلّ صفّ فوراً (STO-F108) والباقي بعدهم بلحظة، وكلّ الأقسام كاملة: ' + r.r + ' ⇐ ' + r.per);
  ok(r.p.length === 1 && r.p[0] === true, 'تحديث الجرد بلا إعادة رسم الرئيسية: ' + JSON.stringify(r.p) + ' · رسم ' + r.r.length);
  ok(/98\.99|99/.test(r.price) && r.img && r.other, 'البطاقة أخدت السعر الجديد بنفس الصورة (بلا رمشة)، وجارتها ما انلمست ' + JSON.stringify([r.price.replace(/\s+/g, ' '), r.img, r.other, r.had]));
  ok(!r.q && !r.on, 'الدفعات خلصت');
  const s = await p.evaluate(async () => { const b = store.products; store.products = b.slice(1); const a = _patchCards(b); store.products = b; renderProducts(); renderProducts(); await new Promise(z => setTimeout(z, 900)); return { a, n: [...document.querySelectorAll('section[data-category-section]')].map(x => x.querySelectorAll('.pc').length).join() }; });
  ok(s.a === false && /^6(,6){7}$/.test(s.n), 'منتج اختفى ⇐ رسم كامل · ورسمتين ورا بعض ما بيكرّروا البطاقات: ' + s.n);
  await p.evaluate(() => document.querySelector('[data-category-section=c7] .pc').click()); await p.waitForTimeout(700); ok(await p.evaluate(() => /منتج 7-0/.test(document.getElementById('product-modal-name').innerText)), 'بطاقة من الصفوف المؤجَّلة بتفتح منتجها');
  /* رجوع الهاتف على جهاز بطيء: gmt-back بيتحمّل قبل ما تنضاف القائمة الجانبية */
  const cd = await p.context().newCDPSession(p); await cd.send('Emulation.setCPUThrottlingRate', { rate: 5 }); await p.goto('about:blank'); await p.goto(H.BASE + 'store.html', { waitUntil: 'domcontentloaded' }); await p.waitForFunction(() => document.querySelectorAll('.pc').length > 0); await p.waitForTimeout(1500);
  const st = () => p.evaluate(() => [GMTBack._stack.length, document.getElementById('product-modal').classList.contains('active'), document.getElementById('app-sidebar').style.display !== 'none']);
  const s0 = await st(); await p.evaluate(() => document.querySelector('[data-category-section=c0] .pc').click()); await p.waitForTimeout(900); const s1 = await st(); await p.evaluate(() => history.back()); await p.waitForTimeout(1200); const s2 = await st();
  ok(s0[0] === 0 && s1[1] && !s2[1], 'جهاز بطيء: أوّل رجوع بيسكّر المنتج ' + JSON.stringify([s0, s1, s2]));
  await p.evaluate(() => openSidebar()); await p.waitForTimeout(900); const s3 = await st(); await p.evaluate(() => history.back()); await p.waitForTimeout(1500); const s4 = await st(); ok(s3[0] === 1 && s4[0] === 0 && /store\.html/.test(p.url()), 'القائمة الجانبية: الرجوع بيسكّرها هي والمتجر بيضلّ ' + JSON.stringify([s3, s4]));
  /* (seq 2520) 🚨 متل الزبون: البوّابة شغّالة · النسخة الخفيفة بلا مواصفات (كلّها مخفية) · نفس نسخة الكامل · وبعدها تحديث الجرد ⇐ لازم تطلع المنتجات */
  const full = products.map(x => ({ ...x, specs: [{ label: 'النوع', value: 'تجربة' }] })), U = '2026-12-02T00:00:00Z';
  await H.call('/rest/v1/gmt_store?id=eq.1', { products: full, updated_at: U }, 'PATCH');
  const light = { id: 1, categories: cats, banners: [], promo_banners: [], offers: [], __light: true, __src_updated_at: U, products: full.map(({ specs, description, ...x }) => x) };
  for (const late of [0, 1500]) {
    const c = await H.open('logo.jpg', { w: 390, h: 844, mobile: true, wait: 0, init, gate: true }), q = c.pg;
    await q.route(/store\/home\.json/, r => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(light) }));
    await q.route(/rest\/v1\/gmt_store\?/, async r => { await new Promise(z => setTimeout(z, late)); await r.fallback(); });
    await q.goto(H.BASE + 'store.html', { waitUntil: 'domcontentloaded' }); await q.waitForTimeout(5500);
    const n = await q.evaluate(() => [store.products.length, document.querySelectorAll('[data-category-section] .pc').length, localStorage.getItem('gmt_store_gate_off')]);
    ok(n[0] === 48 && n[1] === 48 && !n[2], '🚨 زبون جديد والكامل بعد ' + late + 'م.ث ⇐ كلّ المنتجات ظاهرة ' + JSON.stringify(n)); await c.browser.close();
  }
  await p.evaluate(() => document.querySelectorAll('[data-category-section]').forEach(x => x.remove())); ok(await p.evaluate(() => _patchCards(store.products) === false), 'ولا بطاقة مرسومة ⇐ رسم كامل');
  ok(!o.errs.filter(e => !/status of|Failed to load|favicon/.test(e)).length, 'بلا أخطاء JS ' + o.errs.slice(0, 2)); await o.browser.close();
  console.log(fails ? 'FAIL ' + fails + ' / ' + (pass + fails) : 'ALL PASS (' + pass + ')'); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('✘', e.message.slice(0, 500)); process.exit(1); });
