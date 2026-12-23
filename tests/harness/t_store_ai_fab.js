// (STO-F67 · seq 2424) زرّ «اسأل جوجل» العائم ما بيغطّي ولا زرّ بشريط المنتج/الباقة على أيّ قياس، وبيضلّ ظاهر وبينكبس
const H = require('./h.js'); let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const G = "try{localStorage.setItem('gmt_intro_seen_build','x');localStorage.setItem('gmt_intro_vid_ts',String(Date.now()));}catch(e){}";
(async () => {
  await H.seed();
  const img = ['https://img.example/a.png'], b = { images: img, category_id: 'c1', category_ids: ['c1'], description: 'وصف كافٍ للمنتج حتى يظهر للزبون في الواجهة', specs: [{ label: 'اللون', value: 'أسود' }], stock: 2 };
  await H.call('/rest/v1/gmt_store', { id: 1, updated_at: '2026-12-01T00:00:00Z', categories: [{ id: 'c1', name: 'قسم' }], products: [{ ...b, id: 'p1', name: 'منتج فحص', price: 10 }, { ...b, id: 'p2', name: 'منتج تاني', price: 20 }] });
  const [A, B] = await H.call('/rest/v1/products', [{ name: 'كاميرا', barcode: 'AF1', price: 700, daraa: 4 }, { name: 'عدسة', barcode: 'AF2', price: 200, daraa: 5 }]);
  const r = await H.call('/rest/v1/gmt_offers', { name: 'باقة فحص', offer_type: 'bundle', offer_price: 800, original_price: 900, is_active: true, targets: { pos: true, store: true, mode: 'price' }, products: JSON.stringify([{ id: A.id, name: A.name, qty: 1 }, { id: B.id, name: B.name, qty: 1 }]) });
  const PK = String((Array.isArray(r) ? r[0] : r).id);
  for (const [w, h] of [[360, 640], [390, 844], [1366, 900]]) {
    const o = await H.open('store.html', { w, h, mobile: w < 500, wait: 4500, init: G });
    const probe = (fab, foot) => o.pg.evaluate(([a, f]) => { const x = document.getElementById(a), r = x && x.getBoundingClientRect(); if (!r || !r.width) return { shown: false };
      const hit = [...document.querySelectorAll('#' + f + ' button')].filter(q => { const t = q.getBoundingClientRect(); return t.width && Math.min(r.right, t.right) > Math.max(r.left, t.left) && Math.min(r.bottom, t.bottom) > Math.max(r.top, t.top); }).map(q => q.innerText.trim());
      const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { shown: true, hit, top: !!(top && x.contains(top)), inside: r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth }; }, [fab, foot]);
    await o.pg.evaluate(() => openProductModal('p1')); await o.pg.waitForTimeout(900);
    const a = await probe('pm-ai-fab', 'pm-foot'); ok(a.shown && !a.hit.length && a.top && a.inside, w + ': المنتج — الزرّ ظاهر وما بيغطّي شي: ' + JSON.stringify(a));
    if (process.env.SHOT) await o.pg.screenshot({ path: process.env.SHOT + '/fab' + w + '.png' });
    await o.pg.evaluate(id => { closeModal('product-modal'); openPackageDetail(id); }, PK); await o.pg.waitForTimeout(900);
    const k = await probe('pkg-ai-fab', 'package-foot'); ok(k.shown && !k.hit.length && k.top && k.inside, w + ': الباقة — الزرّ ظاهر وما بيغطّي شي: ' + JSON.stringify(k));
    if (process.env.SHOT) await o.pg.screenshot({ path: process.env.SHOT + '/pkg' + w + '.png' });
    ok(!o.errs.filter(e => !/status of|Failed to load|favicon/.test(e)).length, w + ': بلا أخطاء JS ' + o.errs.slice(0, 1)); await o.browser.close();
  }
  console.log(fails ? 'FAIL ' + fails + ' / ' + (pass + fails) : 'ALL PASS (' + pass + ')'); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('✘', e.message); process.exit(1); });
