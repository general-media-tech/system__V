// (STO-Y15 · seq 3194/3203) نقطة البيع: القطعة محجوزة لزبون دافع عربون ⇐ تنبيه بالسلّة · ما بيمنع البيع · ما بيطلع بلا داعي
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  await H.call('/rest/v1/inv_columns', [{ key_name: 'germany', display_name: 'ألمانيا', is_branch: true, include_in_total: true, show_table: true, sort_order: 90 }]).catch(() => {});
  const mk = (name, daraa, haleb, germany) => ({ name, barcode: 'RS' + name.length + daraa + haleb + germany, price: 100, wholesale_price: 80, daraa, haleb, germany });
  const [A, B, C, D, E] = await H.call('/rest/v1/products', [mk('درون محجوز', 1, 0, 9), mk('عدسة كفاية', 2, 1, 0), mk('ناطر عربون', 1, 0, 0), mk('خالص الحجز', 1, 0, 0), mk('قطعتين', 2, 0, 0)]);
  const R = (p, name, status, qty = 1) => ({ product_id: p.id, product_name: p.name, item: p.name, name, phone: '0999000111', qty, status, full_price: 100, deposit: status === 'requested' ? 0 : 20, remaining: 80 });
  await H.call('/rest/v1/gmt_reservations', [R(A, 'سامي <b>', 'arrived'), R(B, 'ليلى', 'reserved'), R(C, 'رنا', 'requested'), R(D, 'عمر', 'completed'), R(D, 'هدى', 'cancelled'), R(E, 'نور', 'reserved')]);
  const { browser, pg, ctx, errs } = await H.open('pos.html', { init: H.STAFF_INIT, w: 390, h: 844, mobile: true, wait: 5000 });
  const reads = []; pg.on('request', r => { if (/gmt_reservations/.test(r.url())) reads.push(r.method()); });
  await pg.evaluate(L => { L.forEach(id => addToCartFromDetail(id)); goTo('v-cart'); }, [A, B, C, D, E].map(x => x.id));
  const note = p => pg.evaluate(id => { const e = document.querySelector('[data-resv-note="' + id + '"]'); return e ? e.innerText.replace(/\s+/g, ' ') : ''; }, p.id);
  await pg.waitForSelector('[data-resv-note="' + A.id + '"]', { timeout: 10000 }).catch(() => {});
  const a = await note(A); ok(/محجوزة لـ«سامي <b>»/.test(a) && /الأوردرات ⇐ الحجوزات/.test(a), 'آخر قطعة ومحجوزة ⇐ تنبيه باسم الزبون (والموجود بألمانيا ما بينحسب): ' + a);
  ok(!await note(B), 'محجوزة وحدة وعنّا 3 ⇐ بلا إزعاج'); ok(!await note(C), 'طلب ما اندفع عربونه ⇐ ما بينبّه'); ok(!await note(D), 'حجز خلص أو انلغى ⇐ ما بينبّه'); ok(!await note(E), 'قطعتين والمحجوز وحدة ⇐ أوّل بيعة عادي');
  const r0 = reads.length;
  await pg.evaluate(id => stepQtyCart(id, 1), E.id); await pg.waitForTimeout(150); ok(/«نور»/.test(await note(E)), 'زاد الكمّية لآخر قطعة ⇐ طلع التنبيه لحاله');
  await pg.evaluate(id => stepQtyCart(id, -1), E.id); await pg.waitForTimeout(150); ok(!await note(E), 'ونقّصها ⇐ راح');
  ok(reads.length === r0 && r0 <= 5 && reads.every(m => m === 'GET'), 'قراءة بس، وما بيعيد السؤال مع كلّ كبسة (' + r0 + ' لخمس منتجات)');
  ok(await pg.evaluate(id => cart[id].qty === 1 && document.getElementById('cartTotal').textContent, A.id) === '500.00' && await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'السلّة والمجموع متل ما هنّي، وبلا تمرير أفقي');
  if (process.env.SHOT) { await pg.evaluate(id => document.querySelector('[data-resv-note="' + id + '"]').scrollIntoView({ block: 'center' }), A.id); await pg.screenshot({ path: process.env.SHOT }); }
  ok(await pg.evaluate(id => { const x = Object.assign({}, { qty: 2, left: 3 }); return [GMTResvPos.need(x, 1), GMTResvPos.need(x, 2), GMTResvPos.need(x, 9), GMTResvPos.need({ qty: 0, left: 0 }, 5), GMTResvPos.need(undefined, 1)].join(); }) === '0,1,2,0,0', 'حساب الناقص صح');
  /* مركز معتمد: بلا اسم الزبون */
  await pg.evaluate(() => GMTResvPos.paint(cart, { center: true })); const c = await note(A); ok(/محجوزة لزبون/.test(c) && !/سامي/.test(c) && /اسأل الإدارة/.test(c), 'المركز المعتمد ⇐ بلا اسم: ' + c);
  const real = errs.filter(x => !/status of|Failed to load resource|favicon|net::ERR/.test(x)); ok(!real.length, 'بلا أخطاء ' + real.slice(0, 2).join(' / '));
  await browser.close();
  /* القراءة فشلت ⇐ سكوت والسلّة شغّالة */
  const o = await H.open('pos.html', { init: H.STAFF_INIT, w: 390, h: 844, mobile: true, wait: 3500 }); await o.ctx.route(/gmt_reservations/, r => r.fulfill({ status: 500, body: '{}' }));
  await o.pg.evaluate(id => { addToCartFromDetail(id); goTo('v-cart'); }, A.id); await o.pg.waitForTimeout(900);
  ok(await o.pg.evaluate(() => !document.querySelector('[data-resv-note]') && document.getElementById('cartTotal').textContent === '100.00'), 'القاعدة ما ردّت ⇐ البيع عادي بلا رسالة غلط'); await o.browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('✘ ' + e.message.slice(0, 300)); process.exit(1); });
