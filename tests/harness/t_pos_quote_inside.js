// POS-F54 (seq 2910): عرض السعر جوّا نقطة البيع بلا ما تضيع السلّة · أماكن الوصول من نقطة البيع صفحة كاملة (مو منبثقة — قرار ٢٦/٩)
const H = require('./h.js'), SHOT = process.env.SHOT; let bad = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) bad++; };
const Z = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  await H.seed();
  const { browser, pg, errs } = await H.open('pos.html', { init: H.STAFF_INIT, w: 390, h: 844, wait: 6000 });
  await pg.waitForFunction(() => typeof allProducts !== 'undefined' && allProducts.length > 1, null, { timeout: 20000 });
  const P = await pg.evaluate(() => { const l = allProducts.filter(p => (Number(p[branch.key]) || 0) > 1).slice(0, 2); cart[l[0].id] = { prod: l[0], qty: 1, price: 77, _seq: 1 }; updateFab(); window.__mark = 1; return l.map(p => ({ id: String(p.id), name: p.name })); });
  ok(P.length === 2, 'سلّة فيها قطعة');
  await pg.evaluate(() => document.getElementById('pos-quotes-link').click()); await Z(4500);
  const fr = pg.frames().find(f => /quote\.html\?embed=1/.test(f.url())); ok(!!fr, 'عرض السعر انفتح جوّا نقطة البيع');
  if (SHOT) await pg.screenshot({ path: SHOT + '/q390.png' });
  ok(await fr.evaluate(() => getComputedStyle(document.querySelector('body>header')).display === 'none' && !document.getElementById('gmt-lock')), 'بلا ترويسة وبلا قفل جوّا النافذة');
  ok(await fr.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'بلا زحلقة على الموبايل');
  await pg.evaluate(() => window.postMessage({ gmt: 'quote-to-cart', ref: 'X' }, location.origin)); await Z(300);
  ok(await pg.evaluate(() => !!document.getElementById('pos-quote-frame')), 'رسالة مو من النافذة ما بتعمل شي');
  await fr.fill('#q-name', 'زبون جوّا'); await fr.click('#q-search'); await pg.keyboard.type(P[1].name.slice(0, 8)); await Z(700);
  await fr.evaluate(id => document.querySelector('#q-res [data-add="' + id + '"]').click(), P[1].id); await fr.fill('#q-items [data-f="price"][data-i="0"]', '123'); await Z(300);
  // الحفظ فشل ⇒ ما بينزل شي
  await fr.evaluate(() => { window.__s = GMTQuotes.save; GMTQuotes.save = () => Promise.reject(new Error('x')); }); await fr.evaluate(() => document.getElementById('q-inv').click()); await Z(700);
  ok(await pg.evaluate(() => !!document.getElementById('pos-quote-frame') && Object.keys(cart).length === 1), 'ما انحفظ العرض ⇒ النافذة بتضلّ والسلّة متل ما هي');
  await fr.evaluate(() => { GMTQuotes.save = window.__s; if (window.GMTModal) GMTModal.closeAll(); document.getElementById('q-inv').click(); }); await Z(2500);
  const r = await pg.evaluate(p => ({ open: !!document.getElementById('pos-quote-frame'), mark: window.__mark, a: cart[p[0].id], b: cart[p[1].id], name: document.getElementById('custName').value }), P);
  ok(!r.open && r.mark === 1, 'سكّرت النافذة والصفحة ما انعاد تحميلها'); ok(r.a && r.a.price === 77 && r.a.qty === 1, 'القطعة القديمة ضلّت بالسلّة بسعرها'); ok(r.b && r.b.price === 123, 'بند العرض نزل بسعر العرض'); ok(r.name === 'زبون جوّا', 'اسم الزبون تعبّى');
  ok(await pg.evaluate(() => { const a = document.getElementById('pos-offices-link'); return decodeURI(a.href).endsWith('أماكن_الوصول.html?from=pos') && a.target === '_blank'; }), '«أماكن الوصول» رابط صفحة كاملة');
  const js = errs.filter(e => !/40\d|50\d|favicon|Failed to|ERR_/.test(e)); ok(!js.length, 'بلا أخطاء ' + js.slice(0, 2)); await browser.close();
  const o = await H.open('أماكن_الوصول.html?from=pos', { init: H.STAFF_INIT, w: 390, h: 844, wait: 2500 });
  ok(/نقطة البيع/.test(await o.pg.textContent('.back')), 'الرجوع لنقطة البيع'); await o.browser.close();
  console.log(bad ? `FAIL ${bad} / ${n}` : `ALL PASS (${n})`); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(String(e).slice(0, 500)); process.exit(2); });
