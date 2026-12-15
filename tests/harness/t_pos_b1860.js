// (seq B1860) أعطال نقطة البيع: لصق رقم دولي يُقصّ · معاينة العمولة تخالف عمولة الأدمن · فاتورة «محفوظة» تطبع إجمالي الفاتورة السابقة
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  await H.call('/rest/v1/products', [{ name: 'فلاش B1860', barcode: 'B1860A', price: 105, wholesale_price: 60, daraa: 5 }, { name: 'شنتاية B1860', barcode: 'B1860B', price: 29, wholesale_price: 10, daraa: 5 }]);
  const { browser, pg, errs } = await H.open('pos.html', { init: H.STAFF_INIT, w: 390, mobile: true, wait: 7000 });
  const r = await pg.evaluate(() => {
    const out = {};
    const el = document.getElementById('custPhone');
    for (const [k, v] of [['intl', '+963 981 042 840'], ['zz', '00963 981 042 840'], ['loc', '0981042840'], ['nine', '981042840']]) { el.value = v; validatePhoneField(el); out[k] = el.value; }
    el.value = '';
    // معاينة العمولة لفاتورة أدمن نيابةً عن نقطة
    const pc = document.getElementById('pCommission');
    const cu = currentUser; const hq = window.isHeadquarters;
    currentUser = Object.assign({}, cu || {}, { acting_admin: true });
    window.isHeadquarters = () => false;
    cart = { a: { prod: { id: 'a', wholesale_price: 60 }, price: 105, qty: 1 }, b: { prod: { id: 'b', wholesale_price: 10 }, price: 29, qty: 1 } };
    _actingComm = true; document.getElementById('actingCommAmt').value = '14';
    paintLiveCommission(computeOrderLinkedTotal()); out.actOn = pc.textContent;
    _actingComm = false; paintLiveCommission(computeOrderLinkedTotal()); out.actOff = pc.textContent;
    currentUser = cu; window.isHeadquarters = hq;
    // لقطة الحفظ لا تُطبع على سلّة تغيّرت
    isSaved = true; window.__saleSnap = { invNum: invNum, rawTotal: 160, discount: 0, finalTotal: 160, partialPaid: 0, remaining: 0, saleType: 'نقدي', sig: 'old' };
    out.total = getInvoiceData().grand_total;
    window.__saleSnap.sig = _cartSig(); out.snapTotal = getInvoiceData().grand_total;
    window.__saleSnap.sig = 'old'; const n0 = invNum; goTo('v-cart'); out.newInv = !isSaved && !window.__saleSnap && Object.keys(cart).length === 2; out.dbg = [invNum, n0, isSaved, Object.keys(cart).length, document.getElementById('v-cart').classList.contains('active')].join(',');
    return out;
  });
  ok(r.intl === '0981042840', 'لصق +963 981 042 840 ⇐ 0981042840 (' + r.intl + ')');
  ok(r.zz === '0981042840', 'لصق 00963 … ⇐ 0981042840 (' + r.zz + ')');
  ok(r.loc === '0981042840' && r.nine === '0981042840', 'المحلّي والـ9 بلا صفر ⇐ 09…');
  ok(r.actOn === '14.00', 'معاينة العمولة = المبلغ الذي حدّده الأدمن (' + r.actOn + ')');
  ok(r.actOff === '0.00', 'بلا عمولة ⇐ صفر (' + r.actOff + ')');
  ok(!/160/.test(String(r.total)), 'سلّة تغيّرت بعد الحفظ ⇐ لا يُطبع إجمالي الفاتورة السابقة (' + r.total + ')');
  ok(/160/.test(String(r.snapTotal)), 'نفس السلّة المحفوظة ⇐ تُطبع لقطة الحفظ');
  ok(r.newInv, 'فتح السلّة بعد تغييرها ⇐ فاتورة جديدة بنفس الأصناف (' + r.dbg + ')');
  const jsErr = errs.filter(e => !/Failed to load resource/.test(e)); ok(!jsErr.length, 'بلا أخطاء JS ' + jsErr.slice(0, 2).join(' | '));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
