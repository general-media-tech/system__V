/* ADMIN-Y15 — «بطاقتي» بالمتجر: التفعيل · الرصيد ورمز الفرع · الخصم التلقائي قبل الطلب · نت مقطوع · الإيقاف (قاعدة وهميّة بنفس أجوبة admin_y15_card_pay.sql) */
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ FAIL ') + m); if (c) pass++; else fails++; };
const GUEST = `try{ if(!sessionStorage.__g){sessionStorage.__g=1; ['gmt_session','gmt_cart','gmt_disp_cur','gmt_store_card','gmt_store_card_pay','gmt_store_card_off','gmt_store_pending'].forEach(k=>localStorage.removeItem(k)); localStorage.setItem('gmt_store_cur_asked','1'); } }catch(_){}`;
const T = 'A'.repeat(43), SHOT = process.env.SHOT;
(async () => {
  await H.seed();
  const [P] = await H.call('/rest/v1/products', [{ name: 'فلاش البطاقة', barcode: 'CRD1', price: 100, cost_price: 70, daraa: 9 }]);
  await H.call('/rest/v1/gmt_store', [{ id: 1, categories: [{ id: 'c1', name: 'إضاءة' }], banners: [], products: [{ id: 's_c', name: 'فلاش البطاقة', price: 100, stock: 5, inv_id: P.id, category_ids: ['c1'], images: [] }] }]);
  const { browser, pg, errs } = await H.open('store.html', { init: GUEST, w: 390, h: 844, mobile: true, wait: 4500 });
  const db = { bal: 60, pays: {}, key: null, tok: true, net: true, lose: false, num: null, orders: {} }, calls = [];
  await pg.route(/\/rest\/v1\/rpc\/gmt_card_/, async r => {
    const fn = r.request().url().split('/').pop(), b = JSON.parse(r.request().postData() || '{}'); calls.push([fn, b]);
    if (!db.net) return r.abort();
    const mine = b.p_key && b.p_key === db.key; let d = { ok: false, why: 'card' };
    if (fn === 'gmt_card_activate') d = b.p_token === T && db.tok ? (db.tok = false, db.key = b.p_key, { ok: true, number: db.num, name: 'أحمد المحمد' }) : { ok: false, why: 'used' };
    else if (mine && fn === 'gmt_card_me') d = { ok: true, number: db.num, name: 'أحمد المحمد', balance: db.bal, waiting: Object.keys(db.pays).filter(o => !db.orders[o]).map(o => ({ order: o, amount: db.pays[o] })), moves: [{ kind: 'spend', amount: 40, at: '2026-12-29T12:00:00Z', order: 'ORD-1' }, { kind: 'add', amount: 100, at: '2026-12-20T09:00:00Z' }] };
    else if (mine && fn === 'gmt_card_show') d = { ok: true, code: '12345678', secs: 180, balance: db.bal };
    else if (mine && fn === 'gmt_card_pay') d = db.pays[b.p_order] ? (db.pays[b.p_order] === b.p_amount ? { ok: true, paid: b.p_amount, balance: db.bal, dup: true } : { ok: false, why: 'order' }) : b.p_amount > db.bal ? { ok: false, why: 'balance' } : (db.pays[b.p_order] = b.p_amount, db.bal -= b.p_amount, { ok: true, paid: b.p_amount, balance: db.bal });
    else if (mine && fn === 'gmt_card_unpay') d = db.orders[b.p_order] ? { ok: false, why: 'order' } : (db.bal += db.pays[b.p_order] || 0, delete db.pays[b.p_order], { ok: true, balance: db.bal });
    else if (mine && fn === 'gmt_card_stop') { db.key = null; d = { ok: true }; }
    if (db.lose && fn === 'gmt_card_pay') { db.lose = false; return r.abort(); }   /* انخصم والجواب ضاع */
    r.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }, body: JSON.stringify(d) });
  });
  const shot = async n => { if (SHOT) await pg.screenshot({ path: SHOT + '/' + n + '.png' }); };
  const txt = () => pg.evaluate(() => (document.getElementById('gmt-card') || {}).innerText || '');
  const orders = async () => { const o = (await H.call('/__dump', undefined, 'GET')).gmt_orders || []; o.forEach(x => { db.orders[x.order_number] = 1; }); return o; };
  const cart = () => pg.evaluate(() => { openProductModal('s_c'); productModalAddToCart(); try { closeModal('product-modal'); } catch (_) {} renderCartItems(); });
  const box = () => pg.evaluate(() => { const e = document.getElementById('store-use-voucher'); return { on: e.checked, t: e.parentNode.innerText.replace(/\s+/g, ' ') }; });
  const send = async (n, pay) => { await pg.evaluate(([n, p]) => submitOrder(n, '0933777222', 'حلب', '', p), [n, pay || 'cod']); await pg.waitForTimeout(700); };

  await cart(); let c = await box();
  ok(!c.on && !/بطاقتي/.test(c.t), 'بلا بطاقة: الخانة القديمة متل ما هي');
  await pg.addScriptTag({ url: 'gmt-voucher-card.js' }); db.num = await pg.evaluate(() => GMTCard.numberOf('V-K7M2QP'));
  await pg.evaluate(h => { location.hash = h; }, '#card=' + db.num); await pg.waitForSelector('#gmt-card');
  ok(/رقم الهاتف المسجَّل/.test(await txt()) && !calls.length, 'QR البطاقة المطبوعة بلا رابط ⇒ ما بيفتح شي، بيقول كيف تتفعّل');
  await pg.evaluate(h => { location.hash = h; }, '#card=' + db.num + '&k=' + T); await pg.waitForSelector('#gmt-card [data-cd="ok"]');
  ok(await pg.evaluate(() => !location.hash && !/k=/.test(location.href)), 'الرمز انشال من العنوان فوراً');
  await pg.waitForTimeout(700); await shot('1-add');
  await pg.click('#gmt-card [data-cd="ok"]'); await pg.waitForSelector('#gmt-card [data-bal]'); await pg.waitForTimeout(1500);
  const s = await pg.evaluate(() => JSON.parse(localStorage.getItem('gmt_store_card'))), t = await txt();
  ok(s && s.k === db.key && /^[A-Za-z0-9_-]{43}$/.test(s.k) && s.k !== T, 'التفعيل: مفتاح جديد انولد على الجهاز');
  ok(/60\.00/.test(t) && /1234 5678/.test(t) && /ORD-1/.test(t) && /100\.00/.test(t), 'بطاقتي: الرصيد ورمز الفرع والحركات');
  const qr = await pg.evaluate(() => { const Z = ZXing, src = new Z.HTMLCanvasElementLuminanceSource(document.querySelector('#gmt-card [data-qr]')), h = new Map(); h.set(Z.DecodeHintType.TRY_HARDER, true); try { return new Z.QRCodeReader().decode(new Z.BinaryBitmap(new Z.HybridBinarizer(src)), h).getText(); } catch (e) { return 'ERR ' + e.name; } });
  ok(qr === 'GMTC:12345678', 'رمز الفرع بينقرا: ' + qr); await shot('2-card');
  await pg.click('#gmt-card [data-cd="close"]'); await pg.evaluate(() => openModal('cart-modal')); await pg.evaluate(() => renderCartItems());
  c = await box(); ok(c.on && /60\.00 \$/.test(c.t) && /\$?40\.00/.test(c.t), 'السلّة: البطاقة مشغّلة لحالها (60 منها و40 باقي): ' + c.t);
  ok(/الباقي.*42\.00/.test(await pg.textContent('#cart-total')), 'وزرّ التأكيد عليه الباقي مع التوصيل: ' + await pg.textContent('#cart-total'));
  await pg.evaluate(() => document.getElementById('store-use-voucher').scrollIntoView({ block: 'center' })); await pg.waitForTimeout(300); await shot('3-cart');

  db.net = false; await send('زبون بلا نت'); ok(!(await orders()).some(o => o.name === 'زبون بلا نت') && await pg.evaluate(() => store.cart.length === 1), 'البطاقة ما ردّت ⇒ ما انبعت طلب والسلّة محفوظة'); db.net = true;
  db.lose = true; await send('زبون ضاع جوابه'); ok(!(await orders()).some(o => o.name === 'زبون ضاع جوابه') && db.bal === 0, 'انخصم والجواب ضاع ⇒ ولا طلب بالغلط');
  await pg.evaluate(() => GMTStoreCard.load().then(() => renderCartItems())); c = await box(); ok(c.on && /60\.00 \$/.test(c.t), 'والسلّة بتقول إنو المبلغ محجوز لهالطلب');
  await send('زبون البطاقة'); let L = await orders(), o = L.find(x => x.name === 'زبون البطاقة');
  ok(o && db.bal === 0 && Object.keys(db.pays).length === 1 && db.pays[o.order_number] === 60, 'إعادة المحاولة ⇒ خصم واحد وطلب واحد');
  ok(o && Math.abs(Number(o.price) - Number(o.collect_amount) - 60) < 0.005 && new RegExp('💳 مدفوع من بطاقة الرصيد ••••' + db.num.slice(-4) + ': \\$60\\.00').test(o.notes || ''), 'الطلب: التحصيل ناقص 60 والملاحظة بتقول من البطاقة: ' + (o && o.collect_amount));
  ok(o && !/استعمال رصيد القسيمة/.test(o.notes || ''), 'وما في طلب مراجعة قسيمة كمان');
  ok(await pg.evaluate(() => !localStorage.getItem('gmt_store_card_pay')), 'والمبلغ المحجوز انمسح بعد نجاح الطلب');
  await pg.waitForTimeout(900); await shot('4-invoice'); ok(/دُفع من بطاقة الرصيد: \$?60\.00/.test(await pg.evaluate(() => window.__storeInvoiceHTML || '')), 'فاتورة الزبون فيها المدفوع من البطاقة');
  await pg.evaluate(() => { const i = document.getElementById('invoice-overlay'); if (i) i.classList.add('hidden'); });

  db.bal = 500; await pg.evaluate(() => GMTStoreCard.load()); await cart(); c = await box();
  ok(c.on && /100\.00 \$/.test(c.t) && /400\.00 \$/.test(c.t) && !/الباقي من ثمن/.test(c.t), 'رصيد أكبر من السلّة ⇒ بينخصم ثمن البضاعة بس');
  await pg.evaluate(() => document.getElementById('store-use-voucher').click()); await pg.evaluate(() => renderCartItems()); c = await box(); ok(!c.on, 'الزبون طفّاها ⇒ بتضلّ مطفّية');
  await send('زبون كاش'); o = (await orders()).find(x => x.name === 'زبون كاش'); ok(o && o.collect_amount == null && db.bal === 500 && !/بطاقة/.test(o.notes || ''), 'وطلبه عادي بلا خصم');
  await pg.evaluate(() => { const i = document.getElementById('invoice-overlay'); if (i) i.classList.add('hidden'); });
  await cart(); await pg.evaluate(() => document.getElementById('store-use-voucher').click()); db.bal = 30; await send('زبون رصيده تغيّر');
  ok(!(await orders()).some(x => x.name === 'زبون رصيده تغيّر') && db.bal === 30, 'الرصيد نقص من مكان تاني ⇒ بيراجع المبلغ قبل الإرسال'); c = await box(); ok(/30\.00 \$/.test(c.t), 'والسلّة صارت على الرصيد الجديد');
  db.lose = true; await send('زبون غيّر رأيه'); await cart(); await send('زبون غيّر رأيه'); o = (await orders()).find(x => x.name === 'زبون غيّر رأيه');
  ok(o && db.bal === 0 && db.pays[o.order_number] === 30 && Object.keys(db.pays).length === 2, 'غيّر السلّة بعد خصم ناقص ⇒ القديم رجع والجديد انخصم مرّة وحدة');
  await pg.evaluate(() => { const i = document.getElementById('invoice-overlay'); if (i) i.classList.add('hidden'); });

  await pg.evaluate(() => GMTStoreCard.open()); await pg.waitForSelector('#gmt-card [data-cd="stop"]'); await pg.click('#gmt-card [data-cd="stop"]'); await pg.click('#gmt-card [data-cd="yes"]'); await pg.waitForTimeout(500);
  ok(!db.key && await pg.evaluate(() => !localStorage.getItem('gmt_store_card')), 'إيقاف البطاقة ⇒ طلعت من الجهاز');
  await cart(); c = await box(); ok(!/بطاقتي/.test(c.t), 'ورجعت الخانة القديمة');
  ok(!errs.filter(e => /card|Card/.test(e)).length, 'بلا أخطاء' + (errs[0] ? ': ' + errs[0] : ''));
  await browser.close(); console.log(fails ? `FAILED ${fails}/${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error('CRASH', e.message); process.exit(1); });
