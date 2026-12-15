// (seq B1874) فاتورة مورّد صيني (Proforma) بالطريقة التقليدية: الترويسة بالسطر ٩ · SPEC بدل Name · Q'ty (Pcs) · Price (US) = سعر شراء ·
// أسطر ذيل (شحن/ملاحظات/دفع/بنك) مو منتجات · أسطر مكرّرة تتنبّه · خلية بعدّة أسطر
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  await H.seed();
  const { browser, pg, errs } = await H.open('purchase.html', { init: H.ADMIN_INIT, w: 1100, h: 900, wait: 6000, mobile: false });
  await pg.evaluate(async () => { await GMTLazyLib.need('xlsx'); });
  const toasts = [];
  await pg.exposeFunction('__t', m => toasts.push(m));
  await pg.evaluate(() => { const o = window.toast; window.toast = function (m, k) { try { window.__t(String(m)); } catch (_) {} return o && o.apply(this, arguments); }; });
  const b64 = await pg.evaluate(() => {
    const A = [['SUPPLIER TRADING CO.,LTD'], ['Mobile: 0000'], ['PROFOMA INVOICE'], ['COMPANY:', '', '', '', 'Invoice No:X1'], ['ATTN:', '', '', '', 'Destination:'], ['TELL:'], ['ADD:'], ['Zip code:'],
      ['Item NO.', 'SPEC.', 'Image', "Q'ty (Pcs)", 'Price (US)', 'Total Amount(US)'],
      [1, 'EW-60C lens hood', '', 15, 0.45, 6.75], [2, 'ET-74B lens hood', '', 10, 0.45, 4.5], [3, 'ET-74B lens hood', '', 10, 0.45, 4.5], ['AB-12', 'Code item', '', 4, 2, 8], [7, 'EW-60C lens hood', '', 5, 0.5, 2.5],
      [4, 'EOS RP\n5 feathery 5Pink', '', 25, 3.86, 96.5], ['', '66-170mm  Reflector boom\narm brakcet', '', 10, 4.52, 45.2], [5, 'Stand 1,000', '', '1,000', 0.1, 100],
      ['Shipping cost from shenzhen to', '', '', '', '', 50], ['预估交易服务费'], ['TOTAL', '', '', '', '', 302.95],
      ['Remarks :', '1.shipment :EXW SHENZHEN'], ['', '2.Payment Term :30% after PI is confirmed'], ['Payment Information :'], ['1.By Alipay', '', '2.By Western Union', '', 'T/T Bank (USD )'], ['Customers Signature :']];
    const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(A), 'Sheet1');
    return XLSX.write(wb, { type: 'base64', bookType: 'xlsx' });
  });
  await pg.setInputFiles('#excel-file', { name: 'pi.xlsx', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', buffer: Buffer.from(b64, 'base64') });
  await sleep(2500);
  const ex = await pg.evaluate(() => (typeof exRows !== 'undefined' ? exRows : []).map(r => ({ n: r.name, q: r.qty, p: r.netCost, s: r.price })));
  const names = ex.map(x => x.n);
  ok(ex.length === 7, 'البنود = ٧ بالضبط (بلا ترويسة ولا ذيل · المكرّر التام اندمج): ' + ex.length + ' ⇐ ' + names.join(' ¦ ').slice(0, 200));
  ok(!names.some(n => /shipping|remarks|payment|alipay|signature|company|attn|total|服务费/i.test(n)), 'ولا سطر شحن/ملاحظات/دفع/ترويسة صار منتج');
  ok(ex[0] && ex[0].q === 15 && ex[0].p === 0.45 && !ex[0].s, 'Price (US) ⇐ سعر شراء 0.45 (مو مبيع) · الكمية 15');
  ok(names.includes('EOS RP 5 feathery 5Pink'), 'خلية بعدّة أسطر ⇐ سطر واحد');
  ok(names.some(n => /Reflector boom arm/.test(n)), 'سطر بلا رقم بند ينقرأ');
  ok((ex.find(x => /Stand 1,000/.test(x.n)) || {}).q === 1000, 'الكمية «1,000» ⇐ 1000');
  ok(toasts.some(t => /شحن \$50\.00/.test(t)), 'تنبيه أجور الشحن 50');
  ok(toasts.some(t => /دُمج/.test(t) && /ET-74B/.test(t)), '⑨ مكرّر تام (نفس الاسم والسعر) ⇒ اندمج مع تنبيه');
  ok((ex.find(x => /ET-74B/.test(x.n)) || {}).q === 20 && ex.filter(x => /ET-74B/.test(x.n)).length === 1, '⑨ ET-74B سطر واحد كمّيته 20');
  ok(ex.filter(x => /EW-60C/.test(x.n)).length === 2 && toasts.some(t => /مكرّرة/.test(t) && /EW-60C/.test(t)), '⑨ نفس الاسم بسعر مختلف ⇒ سطرين + تنبيه');
  const f35 = await pg.evaluate(async () => {
    const ct = document.getElementById('cost-transport').value;
    const notes = exRows.map(r => r.notes).join('|');
    /* منتجات معروفة: واحد بحدّ أدنى وجملة · واحد برقم بند = باركوده */
    prods.push({ id: 90001, name: 'ET-74B lens hood', barcode: 'X90001', price: 3, wholesale_price: 1.5, net_cost: 0.9, cost_price: 0.4 }, { id: 90002, name: 'Other name', barcode: 'AB-12', price: 9, wholesale_price: 0, net_cost: 0 });
    const m1 = _exMatch(exRows.find(r => r.itemNo === 'AB-12'));
    await importExcel(); await new Promise(r => setTimeout(r, 800));
    const c = n => cart.find(x => x.product.name === n) || {};
    return { ct, notes, how: m1.how, pid: m1.prod && m1.prod.id, known: { min: c('ET-74B lens hood').minPrice, whole: c('ET-74B lens hood').wholePrice, sale: c('ET-74B lens hood').salePrice }, neu: { min: c('Stand 1,000').minPrice, pend: !!(c('Stand 1,000').product || {})._pending }, total: cart.reduce((s, x) => s + x.qty * x.unitPrice, 0) };
  });
  ok(f35.ct === '50.00', '⑮ الشحن 50 انسجّل بخانة تكاليف نقل (مو صنف)');
  ok(!/موديل: \d+/.test(f35.notes), '⑧ رقم البند التسلسلي ما بيصير ملاحظة «موديل»');
  ok(f35.how === 'itemno' && f35.pid === 90002, '⑧ رقم البند (كود AB-12) بيطابق منتج برقمه');
  ok(f35.known.min === 0.9 && f35.known.whole === 1.5 && f35.known.sale === 3, '⑩⑪ منتج معروف: حدّه الأدنى وجملته ما انمسحوا (' + JSON.stringify(f35.known) + ')');
  ok(f35.neu.pend && f35.neu.min === 0, '⑪ منتج جديد: الحدّ الأدنى ما بيتعبّى من سعر الشراء');
  ok(Math.abs(f35.total - (9 + 9 + 8 + 96.5 + 45.2 + 100)) < 0.02, 'مجموع السلّة بلا الشحن (نفس الاسم بسعر مختلف ⇒ بينجمع بسعر الأوّل + تنبيه): ' + f35.total.toFixed(2));
  const jsErr = errs.filter(e => !/Failed to load resource/.test(e)); ok(!jsErr.length, 'بلا أخطاء JS ' + jsErr.slice(0, 2).join(' | '));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
