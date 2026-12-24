// (ORD-F51 · seq 2609 · 2624) تجهيز الأوردر بالمسح: الصح بيتعلّم · الغلط والزايد والمجهول بينبّه · الناقص بيكمّل من محلّه · وما بيغيّر الأوردر ولا المخزون.
const H = require('./h.js'), fs = require('fs');
let bad = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) bad++; };
const src = fs.readFileSync(__dirname + '/t_wedge.js', 'utf8'), SCAN = eval('`' + /const SCAN = `([\s\S]*?)`;/.exec(src)[1] + '`');
(async () => {
  await H.seed(); const P = await H.call('/rest/v1/products?select=id,name,barcode,price&order=id.asc&limit=6', undefined, 'GET'), now = new Date().toISOString();
  const it = (p, q) => ({ product_id: p.id, barcode: p.barcode, name: p.name, qty: q, price: p.price });
  await H.call('/rest/v1/products?id=eq.' + P[4].id, { maker_barcode: '0012345678905' }, 'PATCH');
  await H.call('/rest/v1/gmt_orders', [
    { name: 'زبون أوّل', phone: '0900000001', status: 'pending', price: 300, qty: 1, product: 'x', serial_code: '22-12-2026#000248', items_json: JSON.stringify([it(P[0], 2), it(P[1], 1), it(P[4], 1)]), created_at: now, is_deleted: false },
    { name: 'زبون تاني', phone: '0900000002', status: 'pending', price: 100, qty: 1, product: 'y', serial_code: 'GMT-T-0002', items_json: JSON.stringify([{ name: P[2].name, qty: 1 }, { name: P[0].name, qty: 1 }]), created_at: now, is_deleted: false },
    { name: 'زبون مجمّد', phone: '0900000003', status: 'pending', price: 100, qty: 1, product: 'z', serial_code: 'GMT-T-0003', frozen_at: now, items_json: JSON.stringify([it(P[3], 1)]), created_at: now, is_deleted: false }]);
  await H.call('/rest/v1/gmt_serials', [{ code: 'SN700D000123', product_id: P[2].id, product_name: P[2].name, status: 'in_stock' }, { code: 'SNSOLD00099', product_id: P[2].id, product_name: P[2].name, status: 'sold' }]);
  const before = JSON.stringify(await H.call('/rest/v1/products?select=id,haleb,daraa&order=id.asc', undefined, 'GET'));
  for (const [w, h, mobile] of [[390, 844, true], [1366, 850, false]]) {
    const W = w + '', o = await H.open('orders.html', { w, h, mobile, wait: 4500, init: H.ADMIN_INIT }), pg = o.pg; await pg.evaluate(SCAN);
    const scan = async c => { await pg.evaluate(c => { document.activeElement && document.activeElement.blur(); __scan(c, {}); }, c); await pg.waitForTimeout(550); };
    const st = () => pg.evaluate(() => { const m = document.getElementById('gmt-orderpick'); return m ? { t: m.querySelector('.gmt-modal-title').textContent, msg: m.querySelector('.gop-m').innerText, k: m.querySelector('.gop-m').className, c: [...m.querySelectorAll('.gop-c')].map(x => x.textContent).join(' '), o: m.querySelectorAll('[data-op-o]').length, over: m.querySelector('.gmt-modal-body').scrollWidth - m.querySelector('.gmt-modal-body').clientWidth, small: [...m.querySelectorAll('.gop button')].filter(b => b.getBoundingClientRect().height < 43.5).length } : null; });
    await pg.click('#section-pending button:has-text("تجهيز بالمسح")'); await pg.waitForTimeout(300); let r = await st();
    ok(r && r.o === 2 && r.over <= 0 && !r.small, W + ': القائمة فيها الأوردرين الجاهزين بلا المجمّد ' + JSON.stringify(r));
    await scan(P[0].barcode); r = await st(); ok(r.o === 2 && /2 أوردرات/.test(r.msg), W + ': قطعة مشتركة ⇐ بيسأل أيّ أوردر');
    await scan(P[2].barcode); r = await st(); ok(/زبون تاني/.test(r.t) && r.c === '1/1 0/1', W + ': قطعة بأوردر واحد ⇐ فتحه وعلّمها: ' + r.t + ' ' + r.c);
    await pg.keyboard.press('Escape'); await pg.waitForTimeout(250); ok(!(await st()), W + ': Esc بيسكّر');
    await pg.evaluate(() => openPickList()); await scan('OR-22122026000248'); r = await st(); ok(/زبون أوّل/.test(r.t) && r.c === '0/2 0/1 0/1', W + ': رقم الأوردر ⇐ فتحه: ' + r.c);
    await scan(P[0].barcode); r = await st(); ok(r.c === '1/2 0/1 0/1' && /ok/.test(r.k) && /ضايل 3/.test(r.msg), W + ': مسحة صح');
    if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT + '/op' + w + '.png' });
    await scan(P[3].barcode); r = await st(); ok(/no/.test(r.k) && /مو من هالأوردر/.test(r.msg) && r.msg.includes(P[3].name) && r.c === '1/2 0/1 0/1', W + ': قطعة غلط ⇐ تنبيه وما انحسبت');
    await pg.evaluate(c => { __scan(c, {}); }, P[0].barcode); await pg.waitForTimeout(120); await scan(P[0].barcode); r = await st(); ok(/زيادة/.test(r.msg) && r.c === '2/2 0/1 0/1', W + ': قطعة زيادة ⇐ تنبيه وما انحسبت ' + r.c);
    await scan('012345678905'); r = await st(); ok(r.c === '2/2 0/1 1/1', W + ': باركود الشركة انعرف ولو ناقصه صفر');
    await scan('SNSOLD00099'); r = await st(); ok(/مو من هالأوردر/.test(r.msg), W + ': سيريال لمنتج تاني ⇐ مو من الأوردر');
    /* سكّر ورجاع ⇐ بيكمّل من محلّه */
    await pg.click('#gmt-orderpick [data-gmt-modal-x]'); await pg.evaluate(() => openCardMore(orders.find(x => x.serial_code === '22-12-2026#000248').id)); await pg.click('#card-more-ov button:has-text("تجهيز بالمسح")'); await pg.waitForTimeout(300); r = await st(); ok(r.c === '2/2 0/1 1/1', W + ': من ⋮ ⇐ كمّل من محلّه: ' + r.c);
    await scan('9988776655ZZ'); ok(await pg.locator('#gmt-orderpick [data-op-is]').count() === 1, W + ': رمز مجهول ⇐ بيسأل أيّ قطعة (الناقصة بس)');
    if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT + '/opask' + w + '.png' });
    await pg.click('#gmt-orderpick button:has-text("ولا وحدة")'); r = await st(); ok(r.c === '2/2 0/1 1/1', W + ': «ولا وحدة» ما بتحسب شي');
    await scan(P[1].barcode); r = await st(); ok(/الأوردر كامل/.test(r.msg) && r.c === '2/2 1/1 1/1', W + ': كملت');
    await pg.click('#gmt-orderpick [data-op-dec]'); await pg.waitForTimeout(200); r = await st(); ok(/^1\/2/.test(r.c), W + ': − بترجع قطعة'); await pg.click('#gmt-orderpick [data-op-inc]:not([disabled])'); await pg.waitForTimeout(200); r = await st(); ok(/كامل/.test(r.msg), W + ': + بالإيد بتكمّل');
    await pg.keyboard.press('Escape'); await pg.waitForTimeout(1800);
    ok(await pg.evaluate(() => { const c = [...document.querySelectorAll('.order-card')].filter(x => x.querySelector('[data-op-chip]')); return c.length === 1 && /زبون أوّل/.test(c[0].innerText); }), W + ': الشارة عالبطاقة');
    /* سيريال القطعة */
    await pg.evaluate(() => openPickOrder(orders.find(x => x.serial_code === 'GMT-T-0002').id)); await pg.waitForTimeout(300); await scan('SNSOLD00099'); r = await st(); ok(/مبيعة/.test(r.msg), W + ': سيريال مبيع ⇐ تنبيه');
    if (w === 390) { await pg.click('#gmt-orderpick [data-op-dec]:not([disabled])'); await scan('SN700D000123'); r = await st(); ok(r.c === '1/1 0/1', W + ': سيريال موجود ⇐ انعرف المنتج'); }
    await pg.route('**/rest/v1/products*', x => x.abort()); await scan('ZZTOP998877'); r = await st(); ok(/ما قدرنا نتأكّد/.test(r.msg), W + ': النت مقطوع ⇐ ما بيقول غلط'); await pg.unroute('**/rest/v1/products*');
    await pg.fill('#gmt-orderpick [data-op-code]', P[3].barcode); await pg.click('#gmt-orderpick button:has-text("دوّر")'); await pg.waitForTimeout(500); r = await st(); ok(/مو من هالأوردر/.test(r.msg), W + ': كتابة الباركود بالإيد');
    const js = o.errs.filter(e => !/Failed to|favicon|status of|ERR_/.test(e)); ok(!js.length, W + ': بلا أخطاء ' + js.slice(0, 1)); await o.browser.close();
  }
  /* جهاز تاني: الشارة بتوصل من السجلّ */
  const b = await H.open('orders.html', { w: 1366, h: 850, mobile: false, wait: 5000, init: H.ADMIN_INIT }); ok(await b.pg.evaluate(() => document.querySelectorAll('[data-op-chip]').length) === 1, 'جهاز تاني بيشوف «انفحصت القطع»'); await b.browser.close();
  const O = await H.call('/rest/v1/gmt_orders?select=status,serial_code&order=id.asc', undefined, 'GET'); ok(O.every(x => x.status === 'pending'), 'حالة الأوردرات ما تغيّرت');
  ok(JSON.stringify(await H.call('/rest/v1/products?select=id,haleb,daraa&order=id.asc', undefined, 'GET')) === before, 'المخزون ما تغيّر');
  console.log(bad ? `FAIL ${bad} / ${n}` : `ALL PASS (${n})`); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
