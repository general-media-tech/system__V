// (CAT-F21 · seq 2950 «شبكة علاقات المنتج تطلع في كل مكان حتى في الجرد») زرّ العلاقات بتفاصيل الجرد · بطاقة المنتج · شبكة المسح — نفس المحرّك وبلا كلفة شراء
const H = require('./h.js'), SHOT = process.env.SHOT; let bad = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) bad++; };
const D = (name, sub, compat, x) => Object.assign({ name, cat_main: 'الدرونات', cat_sub: sub, compat, group_name: 'x', price: 20, cost_price: 77.31, haleb: 1, specs: {} }, x);
(async () => {
  await H.seed();
  const P = await H.call('/rest/v1/products', [D('DJI Neo single', 'درونات', 'تطبيق DJI Fly', { barcode: '6247533708421' }), D('DJI Neo 2 — single', 'درونات', 'تطبيق DJI Fly'), D('شاحن ثلاثي DJI Neo — Two-Way Charging Hub', 'ملحقات الدرون', 'بطاريات DJI Neo'), D('شاحن ثلاثي DJI Neo 2 — Charging Hub', 'ملحقات الدرون', 'بطاريات DJI Neo 2'), D('بطارية درون dji neo', 'ملحقات الدرون', 'DJI Neo'), D('بطارية درون DJI Neo 2', 'ملحقات الدرون', 'DJI Neo 2')]);
  const A = P[0], net = async (pg, m) => {
    await pg.waitForSelector('#gmt-relnet [data-rn]', { timeout: 15000 }); await pg.waitForTimeout(300);
    const r = await pg.evaluate(() => { const e = document.querySelector('#gmt-relnet'), b = e.querySelector('.gmt-modal-body') || e, q = e.querySelector('[data-rn]').getBoundingClientRect(), top = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2); return { t: e.innerText, over: b.scrollWidth - b.clientWidth, top: !!(top && e.contains(top)) }; });
    ok(/شاحن ثلاثي DJI Neo — Two/.test(r.t) && /بطارية درون dji neo/.test(r.t), m + ': نيو معها شاحنها وبطاريتها'); ok(!/شاحن ثلاثي DJI Neo 2/.test(r.t) && !/بطارية درون DJI Neo 2/.test(r.t), m + ': وما معها ملحقات نيو 2');
    ok(!/77\.31/.test(r.t), m + ': بلا كلفة الشراء'); ok(r.top && r.over <= 1, m + ': فوق الكلّ وبلا زحلقة ' + JSON.stringify({ over: r.over, top: r.top }));
  };
  for (const [w, h, mobile] of [[390, 844, true], [1366, 850, false]]) {
    const o = await H.open('inventory.html', { init: H.ADMIN_INIT, w, h, mobile, wait: 6000 }), pg = o.pg;
    await pg.evaluate(id => openDetailModal(id), A.id); await pg.click('#detail-modal [data-relnet-open]', { timeout: 9000 }); await net(pg, w + ' الجرد'); if (SHOT) await pg.screenshot({ path: SHOT + '/rnev' + w + '.png' });
    await pg.click('#gmt-relnet [data-gmt-modal-x]'); await pg.waitForTimeout(400); ok(await pg.evaluate(() => !document.getElementById('gmt-relnet') && !!document.querySelector('#detail-modal').getClientRects().length), w + ': التسكير بيرجّع لتفاصيل المنتج');
    await pg.evaluate(async id => { closeModal('detail-modal'); if (!window.GMTProdCard) await new Promise(r => { const s = document.createElement('script'); s.src = 'gmt-prodcard.js'; s.onload = r; document.head.appendChild(s); }); GMTProdCard.open(id); }, A.id);
    await pg.click('#gmt-prodcard [data-relnet-open]', { timeout: 12000 }); await net(pg, w + ' بطاقة المنتج'); await pg.click('#gmt-relnet [data-gmt-modal-x]'); await pg.waitForTimeout(400);
    const js = o.errs.filter(e => !/Failed to|favicon|status of|ERR_/.test(e)); ok(!js.length, w + ': بلا أخطاء ' + js.slice(0, 1)); await o.browser.close();
  }
  const o = await H.open('inventory.html', { init: H.ADMIN_INIT, w: 390, h: 844, mobile: true, wait: 6000 }), pg = o.pg;
  await pg.evaluate(async c => { if (!window.GMTScanCard) await new Promise(r => { const s = document.createElement('script'); s.src = 'gmt-scancard.js'; s.onload = r; document.head.appendChild(s); }); GMTScanCard.show(c); }, A.barcode);
  await pg.click('[data-sc-rel]', { timeout: 12000 }); await net(pg, 'شبكة المسح'); await o.browser.close();
  /* POS-F55: نقطة البيع — زرّ بتفاصيل المنتج، وما بيطلع بالعروض */
  for (const [w, h, mobile] of [[390, 844, true], [1366, 850, false]]) {
    const q = await H.open('pos.html', { init: H.STAFF_INIT, w, h, mobile, wait: 7000 }), p = q.pg;
    await p.evaluate(id => openProductDetail(id), A.id); await p.click('#pd-content [data-relnet-open]', { timeout: 9000 }); await net(p, w + ' نقطة البيع'); if (SHOT) await p.screenshot({ path: SHOT + '/rnpos' + w + '.png' });
    await p.click('#gmt-relnet [data-gmt-modal-x]'); await p.waitForTimeout(400); ok(await p.evaluate(() => !document.getElementById('gmt-relnet') && document.getElementById('product-detail-overlay').classList.contains('open')), w + ' نقطة البيع: التسكير بيرجّع لتفاصيل المنتج');
    ok(await p.evaluate(() => { allProducts.push({ id: 'OFFER_9', name: 'عرض', price: 5, _is_offer: true, _offer_items: [], _offer_images: [] }); openProductDetail('OFFER_9'); return !document.querySelector('#pd-content [data-relnet-open]'); }), w + ' نقطة البيع: العرض بلا زرّ علاقات');
    const js = q.errs.filter(e => !/Failed to|favicon|status of|ERR_/.test(e)); ok(!js.length, w + ' نقطة البيع: بلا أخطاء ' + js.slice(0, 1)); await q.browser.close();
  }
  console.log(bad ? `FAIL ${bad} / ${n}` : `ALL PASS (${n})`); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(String(e).slice(0, 500)); process.exit(2); });
