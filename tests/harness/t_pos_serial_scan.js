// (INV-F40 · PRT-F10c) مسح ملصق الجهاز (S/N · IMEI) بنقطة البيع ⇒ المنتج للسلّة برقمه — كاميرا وماسح · بيانات اصطناعية
const H = require('./h.js'); let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); c ? pass++ : fails++; };
(async () => {
  await H.seed();
  const [P, Z] = await H.call('/rest/v1/products', [{ name: 'كاميرا مسح', barcode: 'PSC01', price: 300, wholesale_price: 250, cost_price: 200, daraa: 2, serial_req: 'both' }, { name: 'درون خالص', barcode: 'PSC02', price: 100, wholesale_price: 90, cost_price: 50, daraa: 0, serial_req: 'serial' }]);
  const S = (code, o) => Object.assign({ code, kind: 'serial', product_id: P.id, product_name: P.name, status: 'in_stock', branch_key: 'daraa' }, o);
  await H.call('/rest/v1/gmt_serials', [S('PSN10001A'), S('PSN10002A'), S('PSN10003A'), S('PSN2SOLD1', { status: 'sold', sale_inv_number: 'OLD-7' }), S('PSN3HALEB', { branch_key: 'haleb' }), S('PSN4ZERO1', { product_id: Z.id, product_name: Z.name })]);
  const { browser, pg, errs } = await H.open('pos.html', { init: H.STAFF_INIT, w: 390, h: 844, wait: 7000 });
  const t = await pg.evaluate(async pid => {
    const T = []; const o = window.showToast; window.showToast = (m, k) => { T.push(String(m)); return o && o(m, k); }; const C = () => { const i = cart[pid]; return i ? i.qty + ':' + (i.serials || []).map(x => x.code).join(',') : '-'; }, R = {}; newInvoice();
    const go = async c => { T.length = 0; const r = await posSerialScan(c); return [r, C(), T.join(' | ')]; };
    R.a = await go('PSN10001A'); R.dup = await go('psn-10001a'); R.b = await go('PSN10002A'); R.over = await go('PSN10003A'); R.sold = await go('PSN2SOLD1'); R.other = await go('PSN3HALEB'); R.zero = await go('PSN4ZERO1'); R.unk = await go('NOTKNOWN99'); R.n = Object.keys(cart).length;
    newInvoice(); addToCartFromDetail(pid); R.fill = await go('PSN10001A'); newInvoice(); T.length = 0; handleBarcode('PSN10002A'); await new Promise(r => setTimeout(r, 900)); R.cam = [C(), T.join('|')]; T.length = 0; handleBarcode('ZZTOP12345'); await new Promise(r => setTimeout(r, 900)); R.camUnk = T.join('|'); return R; }, P.id);
  ok(t.a[0] && t.a[1] === '1:PSN10001A', 'مسحة ⇒ بالسلّة برقمه: ' + t.a[2]); ok(t.dup[1] === '1:PSN10001A' && /بالسلّة/.test(t.dup[2]), 'نفس القطعة مرّتين ⇒ ما بتزيد'); ok(t.b[1] === '2:PSN10001A,PSN10002A', 'قطعة تانية ⇒ ٢ برقمين');
  ok(t.over[1] === '2:PSN10001A,PSN10002A' && t.over[2], 'أكتر من المخزون ⇒ ممنوع والسبب ظاهر: ' + t.over[2]); ok(/OLD-7/.test(t.sold[2]) && /فرع تاني/.test(t.other[2]) && t.zero[0] && /فارغ/.test(t.zero[2]) && t.n === 1, 'مبيع · فرع تاني · رصيد صفر ⇒ السبب وبلا إضافة'); ok(t.unk[0] === false, 'رقم مو معروف ⇒ مو جهاز');
  ok(t.fill[1] === '1:PSN10001A', 'قطعة بالسلّة بلا رقم ⇒ الرقم إلها مو قطعة زيادة'); ok(t.cam[0] === '1:PSN10002A' && /غير معروف/.test(t.camUnk), 'الكاميرا نفس الشي · والباركود الغريب لسّا «غير معروف»');
  await pg.evaluate(() => { newInvoice(); goTo('v-products'); }); await pg.fill('#searchInput', 'PSN10003A'); await pg.press('#searchInput', 'Enter'); await pg.waitForTimeout(900);
  ok(await pg.evaluate(pid => cart[pid] && cart[pid].serials[0].code === 'PSN10003A' && document.getElementById('searchInput').value === '', P.id), 'الماسح بخانة البحث + Enter ⇒ للسلّة والخانة فضيت');
  ok(!errs.filter(e => !/favicon|ERR_|Failed to load|404|400/.test(e)).length, 'بلا أخطاء JS ' + errs.slice(0, 2)); await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('✘ ' + e.message); process.exit(1); });
