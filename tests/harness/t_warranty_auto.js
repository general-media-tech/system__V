// (INV-F41c · المالك seq 2173/2265) كفالة تلقائية عند البيع: كاميرا/عدسة برقمها ⇒ كفالة لكلّ رقم · الإكسسوار لا · بلا تكرار ·
//   بلا اسم زبون ⇒ تُقال ولا تُنشأ · فشلها لا يمسّ البيع · مرتجع قطعة من قطعتين ⇒ تُلغى كفالتها وحدها
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const dump = () => H.call('/__dump', undefined, 'GET');
const closeDialogs = async pg => { for (let i = 0; i < 5 && await pg.evaluate(() => !!document.querySelector('.gmtask-ov')); i++) { await pg.click('.gmtask-ov .gmtask-b.pri').catch(() => pg.keyboard.press('Escape')); await pg.waitForTimeout(300); } };
const A = 'TESTSN0001', B = 'TESTSN0002', L = 'TESTSN0003', X = 'TESTSN0004', N = 'TESTSN0005';
(async () => {
  await H.seed();
  const [CAM, LENS, BAG] = await H.call('/rest/v1/products', [
    { name: 'كاميرا تجربة', barcode: 'WA01', price: 300, wholesale_price: 250, cost_price: 200, daraa: 9, category: 'الكاميرات › أوبن بوكس ومستعمل', group_name: 'اوبن بوكس ومستعمل' },
    { name: 'عدسة تجربة', barcode: 'WA02', price: 100, wholesale_price: 90, cost_price: 70, daraa: 9, category: 'العدسات › عدسات كانون', group_name: 'عدسات' },
    { name: 'حقيبة تجربة', barcode: 'WA03', price: 20, wholesale_price: 15, cost_price: 10, daraa: 9, category: 'إكسسوارات الكاميرا › حقائب الكاميرا', group_name: 'حقائب' }]);
  const { browser, pg, errs } = await H.open('pos.html', { init: H.STAFF_INIT, w: 390, mobile: true, wait: 7000 });
  pg.on('dialog', d => d.accept());
  const u = await pg.evaluate(() => ({ m: GMTWarrantyAuto.addMonths('2026-11-30', 3), k: GMTWarrantyAuto.addMonths('2026-12-22', 3), bag: GMTWarrantyAuto.eligible({ category: 'إكسسوارات الكاميرا › حقائب الكاميرا', group_name: 'حقائب', name: 'حقيبة كاميرا' }) }));
  ok(u.m === '2027-02-28' && u.k === '2027-03-22', '٣ أشهر صحيحة حتى آخر الشهر: ' + u.m + ' · ' + u.k); ok(!u.bag, '«إكسسوارات الكاميرا» مو كاميرا');
  const sell = async (lines, name, phone = '0999000111') => {
    await pg.evaluate(([lines, name, phone]) => { newInvoice(); lines.forEach(([id, q, codes]) => { addToCartFromDetail(id); cart[id].qty = q; if (codes.length) cart[id].serials = codes.map(c => ({ code: c, kind: 'serial' })); }); saleType = 'نقدي'; document.getElementById('custName').value = name; document.getElementById('custPhone').value = name ? phone : ''; renderCart(); goTo('v-checkout'); }, [lines, name, phone]);
    await pg.evaluate(() => saveAndFinish()); await pg.waitForTimeout(3500); await closeDialogs(pg); return pg.evaluate(() => ({ no: window.__lastInvNo, saved: isSaved, box: (document.getElementById('success-warranty') || {}).innerText || '', man: document.getElementById('success-warranty-manual').style.display, ser: (window.__lastInvItems || []).map(i => i.serial) })); };
  const r = await sell([[CAM.id, 2, [A, B]], [LENS.id, 1, [L]], [BAG.id, 1, [X]]], 'زبون تجربة');
  let D = await dump(), W = (D.warranties || []).filter(w => w.invoice_no === String(r.no));
  ok(r.saved && W.length === 3 && [A, B, L].every(c => W.some(w => w.serial_no === c)), 'بيع كاميرتين وعدسة وحقيبة ⇒ ٣ كفالات (الحقيبة لا): ' + W.map(w => w.serial_no).join(' '));
  const w0 = W.find(w => w.serial_no === A) || {};
  ok(w0.customer_name === 'زبون تجربة' && w0.phone_no === '0999000111' && w0.activation_status === 'not_activated' && w0.warranty_type === 'standard' && /^[A-Z0-9]{6}$/.test(w0.short_id) && w0.product_condition === 'Open box' && w0.expiry_date > w0.purchase_date, 'بيانات الكفالة كاملة وغير مفعَّلة: ' + JSON.stringify([w0.short_id, w0.product_condition, w0.purchase_date, w0.expiry_date]));
  ok(/انعملت 3 كفالات/.test(r.box) && r.box.includes(A) && r.man === 'none', 'شاشة النجاح تعرضها والزر اليدوي يختفي'); ok(r.ser[0] === A, 'أرقام القطع تمرّ لصفحة الكفالة بعد البيع');
  await pg.screenshot({ path: '/tmp/claude-0/s/484964160170/scratchpad/war_auto.png' });
  ok(await pg.evaluate(() => { const b = document.getElementById('success-warranty'); return b.scrollWidth <= b.clientWidth + 1; }), 'لا شيء خارج عرض الهاتف');
  await pg.click('#success-warranty [data-wst="0"]'); await pg.waitForTimeout(2500);
  ok(await pg.evaluate(() => !!window.GMTSticker && [...document.querySelectorAll('[data-print]')].some(b => b.offsetParent)), 'زر «الملصق» يفتح نافذة ملصق الكفالة نفسها (بلا تغيير تصميم)');
  await pg.evaluate(() => { const b = document.querySelector('[data-print]'), m = b && b.closest('[data-gmt-modal]'); if (m) m.remove(); });
  const again = await pg.evaluate(async ([no, id, A]) => { const x = await GMTWarrantyAuto.run({ inv: no, customer: 'زبون تجربة', date: '2026-12-22', items: [{ prod: allProducts.find(p => String(p.id) === String(id)), qty: 1, serials: [{ code: A }] }] }); return x.created[0]; }, [r.no, CAM.id, A]);
  D = await dump(); ok(again.existed && again.id === w0.short_id && D.warranties.filter(w => w.serial_no === A).length === 1, 'إعادة المحاولة لا تكرّر الكفالة');
  // مرتجع جزئي: القطعة B وحدها
  const I = D.invoices.find(i => String(i.inv_number) === String(r.no));
  await pg.evaluate(() => { GMTAsk.form = async (m, o) => { const v = {}; o.fields.forEach(f => v[f.k] = f.k === 'scan' ? '' : 'TESTSN0002'); return v; }; });
  await pg.evaluate(async id => { openInvoiceHistory(); await new Promise(x => setTimeout(x, 1800)); await startRefundFromHistory(id); }, I.id); await pg.waitForTimeout(1500);
  await pg.evaluate(id => { setRefundType('partial'); refundItems.forEach(x => { refundSelections[x.id || x.product_id] = 0; }); const it = refundItems.find(i => String(i.product_id) === String(id)); refundSelections[it.id || it.product_id] = 1; }, CAM.id);
  await pg.evaluate(() => confirmRefund()); await pg.waitForTimeout(3000); await closeDialogs(pg);
  D = await dump(); const st = c => (D.warranties.find(w => w.serial_no === c && w.invoice_no === String(r.no)) || {}).status;
  ok(st(B) === 'cancelled' && st(A) === 'active' && st(L) === 'active', 'رجعت قطعة وحدة ⇒ كفالتها بس انلغت (' + [st(A), st(B), st(L)].join(' · ') + ')');
  const r2 = await sell([[LENS.id, 1, [N]]], ''); D = await dump();
  ok(r2.saved && !D.warranties.some(w => w.serial_no === N) && /بلا اسم زبون/.test(r2.box) && r2.man === '', 'بلا اسم زبون ⇒ لا كفالة، تُقال، والزر اليدوي موجود');
  await pg.route('**/rest/v1/warranties*', rt => rt.abort());
  const r3 = await sell([[LENS.id, 1, ['TESTSN0006']]], 'زبون تاني', '0999000222'); ok(r3.saved && /ما انعملت كفالة/.test(r3.box) && /البيع محفوظ/.test(r3.box) && r3.man === '', 'فشل الكفالة ⇒ البيع محفوظ والتنبيه واضح');
  await pg.unroute('**/rest/v1/warranties*');
  const r4 = await sell([[BAG.id, 1, []]], 'زبون تالت', '0999000333'); ok(r4.saved && !r4.box && r4.man === '', 'بيع بلا كاميرا ⇒ البطاقة فارغة (لا بقايا البيع السابق)');
  // (seq 2289) المنتج مفعَّل عليه طلب الرقم: الرقم اختياري (seq 2296) · رقم عدسة قصير يُعتمد بتأكيد · باركود المنتج مرفوض · ثمّ الكفالة لحالها
  const [LQ] = await H.call('/rest/v1/products', [{ name: 'عدسة برقم إلزامي', barcode: '2696502061489', price: 90, wholesale_price: 80, cost_price: 60, daraa: 5, category: 'العدسات › عدسات كانون', group_name: 'عدسات', serial_req: 'both' }]);
  await pg.evaluate(id => fetch(CONFIG.SUPABASE_URL + '/rest/v1/products?id=eq.' + id + '&select=*', { headers: sbHeaders() }).then(r => r.json()).then(a => { allProducts.push(a[0]); }), LQ.id);
  const r5 = await sell([[LQ.id, 1, []]], 'زبون رابع', '0999000444'); ok(r5.saved && !D.warranties.some(w => w.customer_phone === '0999000444'), 'بلا رقم ⇒ البيع بينحفظ عادي وبلا كفالة تلقائية');
  await pg.evaluate(id => { newInvoice(); addToCartFromDetail(id); goTo('v-checkout'); saleType = 'نقدي'; document.getElementById('custName').value = 'زبون خامس'; document.getElementById('custPhone').value = '0999000666'; }, LQ.id); await pg.waitForTimeout(500);
  const q5 = await pg.evaluate(async id => { let asked = 0; const c0 = GMTAsk.confirm; GMTAsk.confirm = async () => { asked++; return window.__yes; }; window.__yes = false; const o = [];
    o.push(await posSerialAccept(id, '2696502061489'), asked); o.push(await posSerialAccept(id, '4051234'), asked); window.__yes = true; o.push(await posSerialAccept(id, '4051234'), asked); GMTAsk.confirm = c0; return o; }, LQ.id);
  ok(!q5[0].ok && q5[1] === 0, 'باركود المنتج مو رقم قطعة ⇒ مرفوض بلا سؤال'); ok(!q5[2].ok && q5[3] === 1 && q5[4].ok && q5[4].code === '4051234', 'رقم من ٧ خانات ⇒ يُسأل، ويُعتمد بالموافقة بس');
  await pg.evaluate(() => { const o = document.getElementById('pos-serial-ov'); if (o) o._gmtClose ? o._gmtClose() : o.remove(); return saveAndFinish(); }); await pg.waitForTimeout(3500); await closeDialogs(pg); D = await dump();
  ok(await pg.evaluate(() => isSaved) && D.warranties.some(w => w.serial_no === '4051234'), 'بعد الرقم ⇒ انحفظ البيع وانعملت الكفالة لحالها');
  const bad = errs.filter(e => !/favicon|404|400|406|status of 503|ERR_FAILED|Failed to fetch/.test(e)); ok(!bad.length, 'لا أخطاء JS: ' + JSON.stringify(bad.slice(0, 2)));
  await browser.close(); console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
