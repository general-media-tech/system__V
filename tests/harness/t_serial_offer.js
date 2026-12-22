// (seq 2294 «خلي يطلب الرقم جوا العروض كمان») عرض فيه كاميرا وعدسة ⇒ يطلب رقم كلّ وحدة · الرقم على بند المكوّن · سجلّ الجهاز · الكفالة · المرتجع
//   + فاتورة مختلطة (كاميرا برقم + إكسسوار + عرض) لازم تنحفظ: القاعدة الحيّة ترفض صفوفاً مفاتيحها مختلفة (PGRST102)
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const dump = () => H.call('/__dump', undefined, 'GET');
const closeDialogs = async pg => { for (let i = 0; i < 5 && await pg.evaluate(() => !!document.querySelector('.gmtask-ov')); i++) { await pg.click('.gmtask-ov .gmtask-b.pri').catch(() => pg.keyboard.press('Escape')); await pg.waitForTimeout(300); } };
(async () => {
  await H.seed();
  const mk = (name, barcode, price, category, req) => ({ name, barcode, price, wholesale_price: price * .8, cost_price: price * .6, daraa: 9, category, serial_req: req });
  const [CAM, LENS, BAG] = await H.call('/rest/v1/products', [mk('كاميرا تجربة عرض', 'SO01', 300, 'الكاميرات › كاميرات كانون جديدة', 'both'), mk('عدسة تجربة عرض', 'SO02', 100, 'العدسات › عدسات كانون', 'both'), mk('حقيبة تجربة عرض', 'SO03', 20, 'إكسسوارات الكاميرا › حقائب الكاميرا', null)]);
  await H.call('/rest/v1/gmt_offers', [{ name: 'باقة تجربة أرقام', offer_type: 'bundle', offer_price: 380, is_active: true, products: JSON.stringify([CAM, LENS, BAG].map(p => ({ id: p.id, name: p.name, qty: 1 }))), targets: { pos: true, store: true } }]);
  const { browser, pg, errs } = await H.open('pos.html', { init: H.STAFF_INIT, w: 390, mobile: true, wait: 7000 });
  pg.on('dialog', d => d.accept());
  const O = await pg.evaluate(() => (allProducts.find(p => p._is_offer && /تجربة أرقام/.test(p.name)) || {}).id); ok(!!O, 'الباقة ظاهرة: ' + O);
  const kc = O + '|' + CAM.id, kl = O + '|' + LENS.id;
  await pg.evaluate(id => { newInvoice(); toggleProd(id); saleType = 'نقدي'; document.getElementById('custName').value = 'زبون باقة'; document.getElementById('custPhone').value = '0999000555'; renderCart(); goTo('v-checkout'); }, O); await pg.waitForTimeout(500);
  const chips = await pg.$$eval('[data-serial-chip]', a => a.map(x => x.textContent)); ok(chips.length === 2 && chips.every(c => /0\/1/.test(c)) && /كاميرا/.test(chips[0]), 'سطر العرض: زرّ رقم للكاميرا وزرّ للعدسة، والحقيبة لا — ' + chips.join(' | '));
  await pg.screenshot({ path: '/tmp/claude-0/s/484964160170/scratchpad/offer_chips.png' });
  await pg.evaluate(k => posSerialOpen(k), kc); await pg.waitForTimeout(400);
  ok(/اختياري/.test(await pg.innerText('#pos-serial-ov')) && /كاميرا تجربة عرض/.test(await pg.innerText('#pos-serial-ov')), 'نافذة رقم كاميرا العرض · مكتوب إنه اختياري');
  await pg.fill('#ps-in', 'SN: TSTOFCAM01'); await pg.press('#ps-in', 'Enter'); await pg.waitForTimeout(700);
  ok(/اكتملت/.test(await pg.innerText('#ps-list')) && /TSTOFCAM01/.test(await pg.innerText('#ps-list')), 'كتابة الرقم بالنافذة تعمل');
  const dup = await pg.evaluate(k => posSerialAccept(k, 'SN: TSTOFCAM01'), kl); ok(!dup.ok && dup.dup, 'نفس الرقم للعدسة ⇒ مكرّر: ' + dup.why);
  await pg.evaluate(() => { const o = document.getElementById('pos-serial-ov'); o._gmtClose ? o._gmtClose() : o.remove(); });
  await pg.evaluate(k => posSerialAccept(k, 'SN: TSTOFLEN01'), kl);
  // نفس الفاتورة: كاميرا لحالها برقم + حقيبة عادية
  await pg.evaluate(([c, b]) => { const o = document.getElementById('pos-serial-ov'); if (o) o._gmtClose ? o._gmtClose() : o.remove(); addToCartFromDetail(c); addToCartFromDetail(b); renderCart(); return posSerialAccept(c, 'SN: TSTOFCAM02'); }, [CAM.id, BAG.id]);
  await pg.evaluate(() => { goTo('v-checkout'); document.getElementById('custName').value = 'زبون باقة'; document.getElementById('custPhone').value = '0999000555'; return saveAndFinish(); }); await pg.waitForTimeout(4000); await closeDialogs(pg);
  let D = await dump(); const inv = D.invoices.find(i => i.customer_name === 'زبون باقة'), its = inv ? D.invoice_items.filter(x => String(x.invoice_id) === String(inv.id)) : [];
  ok(await pg.evaluate(() => isSaved) && its.length === 5, 'فاتورة مختلطة (عرض + كاميرا برقم + حقيبة) انحفظت بـ٥ بنود: ' + its.length);
  const sn = x => (x.serials || []).map(s => s.code).join(','), bd = its.filter(x => /ضمن/.test(x.product_name));
  ok(bd.length === 3 && sn(bd.find(x => x.product_id === CAM.id)) === 'TSTOFCAM01' && sn(bd.find(x => x.product_id === LENS.id)) === 'TSTOFLEN01' && !sn(bd.find(x => x.product_id === BAG.id)), 'كلّ رقم على بند قطعته جوّا العرض');
  ok(['TSTOFCAM01', 'TSTOFLEN01', 'TSTOFCAM02'].every(c => (D.gmt_serials || []).some(s => s.code === c && s.status === 'sold' && s.product_id && !/OFFER/.test(s.product_id))), 'سجلّ الجهاز: الثلاثة «مبيع» وباسم المنتج الحقيقي');
  const W = (D.warranties || []).filter(w => w.invoice_no === inv.inv_number); ok(W.length === 3 && W.some(w => w.serial_no === 'TSTOFCAM01' && w.product_name === CAM.name), 'ثلاث كفالات بأسماء القطع: ' + W.length);
  // مرتجع كاميرا العرض وحدها ⇒ كفالتها بس
  await pg.evaluate(async id => { openInvoiceHistory(); await new Promise(x => setTimeout(x, 1800)); await startRefundFromHistory(id); }, inv.id); await pg.waitForTimeout(1500);
  await pg.evaluate(() => { setRefundType('partial'); refundItems.forEach(x => { refundSelections[x.id || x.product_id] = /كاميرا.*ضمن/.test(x.product_name) ? 1 : 0; }); }); await pg.evaluate(() => confirmRefund()); await pg.waitForTimeout(3000); await closeDialogs(pg);
  D = await dump(); const st = c => (D.warranties.find(w => w.serial_no === c) || {}).status;
  ok(st('TSTOFCAM01') === 'cancelled' && st('TSTOFCAM02') === 'active' && st('TSTOFLEN01') === 'active', 'رجعت كاميرا العرض ⇒ كفالتها بس انلغت: ' + [st('TSTOFCAM01'), st('TSTOFCAM02'), st('TSTOFLEN01')].join(' · '));
  // عرض ×٢ ثمّ إنقاص
  const q = await pg.evaluate(async ([O, kc]) => { newInvoice(); toggleProd(O); cart[O].qty = 2; renderCart(); await posSerialAccept(kc, 'SN: TSTOFCAM11'); await posSerialAccept(kc, 'SN: TSTOFCAM12'); const a = posSerialUnit(kc).serials.length; updQtyCart(O, 1); return [a, posSerialUnit(kc).serials.length]; }, [O, kc]);
  ok(q[0] === 2 && q[1] === 1, 'عرض ×٢ ⇒ رقمين، ولمّا تنقص الكمية ينقصّ الزايد: ' + q.join('→'));
  // (seq 2296) الرقم اختياري: عرض بلا أيّ رقم ينباع عادي
  await pg.evaluate(O => { newInvoice(); toggleProd(O); goTo('v-checkout'); document.getElementById('custName').value = 'زبون بلا رقم'; document.getElementById('custPhone').value = '0999000777'; return saveAndFinish(); }, O); await pg.waitForTimeout(3500); await closeDialogs(pg);
  D = await dump(); const i2 = D.invoices.find(i => i.customer_name === 'زبون بلا رقم'); ok(i2 && D.invoice_items.filter(x => String(x.invoice_id) === String(i2.id)).length === 3 && !(D.warranties || []).some(w => w.invoice_no === i2.inv_number), 'بلا أرقام ⇒ البيع انحفظ عادي (بلا كفالة تلقائية)');
  const over = await pg.evaluate(async ([O, kc]) => { newInvoice(); toggleProd(O); cart[O].qty = 2; await posSerialAccept(kc, 'SN: TSTOFCAM21'); await posSerialAccept(kc, 'SN: TSTOFCAM22'); cart[O].qty = 1; saveAndFinish(); await new Promise(r => setTimeout(r, 600)); return isSaved; }, [O, kc]);
  ok(!over, 'أرقام أكتر من الكمية ⇒ بيوقف لحد ما ينحذف الزايد');
  const bad = errs.filter(e => !/favicon|404|400|406|status of 503/.test(e)); ok(!bad.length, 'لا أخطاء JS: ' + JSON.stringify(bad.slice(0, 2)));
  await browser.close(); console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
