// (INV-F43) تعديل منتج ⇒ بينرفع هو بس مو قائمة المتجر كلّها · تعارض ⇒ بيقرا من جديد · الدالّة مو موجودة أو إضافة/حذف ⇒ متل قبل
const H = require('./h.js'); let bad = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) bad++; };
const opts = o => H.call('/__opts', o), store = () => H.call('/rest/v1/gmt_store?id=eq.1&select=*', undefined, 'GET').then(r => r[0]);
(async () => {
  await H.seed(); const inv = await H.call('/rest/v1/products', [{ name: 'جرد 7', barcode: 'SP7', price: 7 }]), P7 = inv[0].id;
  await H.call('/rest/v1/gmt_store', [{ id: 1, updated_at: '2026-12-01T10:00:00+00:00', categories: [{ id: 'c1', name: 'ق' }], products: Array.from({ length: 60 }, (_, i) => Object.assign({ id: 's' + i, name: 'منتج ' + i, price: i, images: [], description: 'و'.repeat(300) }, i === 7 ? { inv_id: P7 } : {})) }]);
  const o = await H.open('labels.html', { init: H.ADMIN_INIT, w: 390, h: 844, wait: 3500 }), pg = o.pg, W = [];
  if (!await pg.evaluate(() => !!window.GMTStoreSync)) { await pg.addScriptTag({ url: 'gmt-store-sync.js' }); await pg.waitForFunction(() => window.GMTStoreSync); }
  pg.on('request', q => { const u = q.url(), m = q.method(); if (m === 'OPTIONS') return; if (/rpc\/gmt_store_patch/.test(u)) W.push(['few', (q.postData() || '').length]); else if (/rest\/v1\/gmt_store\?/.test(u) && m === 'PATCH') W.push(['full', (q.postData() || '').length]); });
  const price = (id, p) => pg.evaluate(([id, p]) => GMTStoreSync.write(prods => ({ products: prods.map(x => x.id === id ? Object.assign({}, x, { price: p }) : x) }), {}).then(() => 'ok', e => 'ERR ' + e.message), [id, p]);
  const kinds = () => W.splice(0).map(x => x[0]).join(','); let s, r, oth = 0;
  /* الدالّة لسّا ما انضافت */
  r = await price('s3', 300); s = await store(); ok(r === 'ok' && s.products[3].price === 300 && W.map(x => x[0]).join() === 'few,full', 'بلا الدالّة: بيحفظ متل قبل'); W.length = 0;
  r = await price('s3', 301); ok(r === 'ok' && kinds() === 'full', 'وما بيضلّ يسأل عنها كلّ مرّة');
  ok(!o.errs.some(e => /gmt_store_patch/.test(e)) && !await pg.evaluate(() => /gmt_store_patch/.test(JSON.stringify((window.GMTBug && GMTBug.list && GMTBug.list()) || []))), 'وما بينكتب خطأ بالسجلّ');
  /* انضافت */
  await opts({ store_patch: true }); await pg.evaluate(() => localStorage.removeItem('gmt_store_patch_no')); const before = (await store()).products;
  r = await price('s3', 99.5); s = await store(); const b = W[0]; ok(r === 'ok' && W.length === 1 && b[0] === 'few' && b[1] < 1500, 'مع الدالّة: منتج واحد انرفع (' + (b && b[1]) + ' حرف، والقائمة ' + JSON.stringify(before).length + ')'); W.length = 0;
  ok(s.products[3].price === 99.5 && s.products.length === 60 && s.products.every((x, i) => x.id === 's' + i && (i === 3 || JSON.stringify(x) === JSON.stringify(before[i]))) && s.categories.length === 1, 'السعر انحفظ، والباقي والترتيب متل ما هنّن');
  /* fn بتعدّل المنتج بمكانه */
  r = await pg.evaluate(() => GMTStoreSync.write(prods => { prods[5].name = 'بمكانه'; return { products: prods }; }, {}).then(() => 'ok', e => e.message)); s = await store(); ok(r === 'ok' && s.products[5].name === 'بمكانه' && kinds() === 'few', 'تعديل المنتج بمكانه بينمسك');
  /* جهاز تاني كتب بالنصّ */
  await pg.exposeFunction('__other', async () => { const c = await store(); await H.call('/rest/v1/gmt_store?id=eq.1', { updated_at: '2026-12-30T11:00:' + String(10 + (++oth)) + '+00:00', products: c.products.map(x => x.id === 's9' ? Object.assign({}, x, { price: 909 }) : x) }, 'PATCH'); });
  r = await pg.evaluate(() => { let k = 0; return GMTStoreSync.write(async prods => { if (!k++) await window.__other(); return { products: prods.map(x => x.id === 's4' ? Object.assign({}, x, { price: 404 }) : x) }; }, {}).then(() => k, e => e.message); });
  s = await store(); ok(r === 2 && s.products[4].price === 404 && s.products[9].price === 909 && kinds() === 'few,few', 'جهاز تاني كتب بالنصّ ⇒ التعديلين محفوظين');
  r = await pg.evaluate(() => GMTStoreSync.write(async prods => { await window.__other(); return { products: prods.map(x => x.id === 's4' ? Object.assign({}, x, { price: 1 }) : x) }; }, {}).then(() => 'ok', e => 'ERR ' + e.message)); s = await store();
  ok(/^ERR/.test(r) && s.products[4].price === 404 && kinds() === 'few,few,few', 'تعارض ٣ مرّات ⇒ بيقول خطأ وما بيكتب فوق حدا: ' + r);
  await pg.route(/rpc\/gmt_store_patch/, q => q.request().method() === 'OPTIONS' ? q.fallback() : q.fulfill({ status: 500, body: '{}', headers: { 'access-control-allow-origin': '*' } })); r = await price('s4', 405); s = await store(); ok(r === 'ok' && s.products[4].price === 405 && kinds() === 'few,full', 'الدالّة تعطّلت ⇒ بيحفظ متل قبل'); await pg.unroute(/rpc\/gmt_store_patch/);
  /* حذف وإضافة وترتيب ⇒ القائمة كلّها */
  r = await pg.evaluate(() => GMTStoreSync.write(prods => ({ products: prods.slice(0, 59) }), {}).then(() => 'ok', e => e.message)); s = await store(); ok(r === 'ok' && s.products.length === 59 && kinds() === 'full', 'حذف ⇒ متل قبل');
  r = await pg.evaluate(() => GMTStoreSync.write(prods => ({ products: [prods[1], prods[0]].concat(prods.slice(2)) }), {}).then(() => 'ok', e => e.message)); s = await store(); ok(r === 'ok' && s.products[0].id === 's1' && kinds() === 'full', 'ترتيب ⇒ متل قبل');
  /* الطريق الحقيقي: سعر الجرد تغيّر ⇒ المتجر لحاله */
  await pg.evaluate(id => fetch(GMT_DB.MAIN.url + '/rest/v1/products?id=eq.' + id, { method: 'PATCH', headers: { apikey: GMT_DB.MAIN.key, Authorization: 'Bearer ' + GMT_DB.MAIN.key, 'Content-Type': 'application/json', 'x-gmt-reason': 'test' }, body: JSON.stringify({ price: 77 }) }), P7);
  for (let k = 0; k < 24; k++) { s = await store(); if (s.products.find(x => x.id === 's7').price === 77) break; await pg.waitForTimeout(500); } ok(s.products.find(x => x.id === 's7').price === 77 && kinds() === 'few', 'سعر الجرد تغيّر ⇒ وصل للمتجر بمنتج واحد بس');
  await opts({ store_patch: false }); await o.browser.close(); console.log(bad ? `FAIL ${bad} / ${n}` : `ALL PASS (${n})`); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('CRASH', e.message.slice(0, 300)); process.exit(1); });
