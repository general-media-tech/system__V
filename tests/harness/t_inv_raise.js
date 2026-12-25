// LNS-F55 م٢ (المالك seq 2682 «يغير سعر للاعلى وليس للاوطى … فورا يتسجل في النقطة» · 2727): رفع سعر قطعة من النقطة والإدارة + (seq 2728) فاتورة الأوردر بلا عمولة
const H = require('./h.js'); let bad = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) bad++; };
const clean = e => e.filter(x => !/Failed to|favicon|status of|ERR_/.test(x));
(async () => {
  await H.seed();
  const mk = async (o, items) => { const [A] = await H.call('/rest/v1/invoices', [Object.assign({ customer_name: 'أحمد سالم', remaining_amount: 0, branch_key: 'daraa', branch_name: 'درعا', payment_status: 'paid', review_status: 'pending', sale_type: 'نقدي', created_at: new Date().toISOString() }, o)]); for (const i of items) await H.call('/rest/v1/invoice_items', [Object.assign({ invoice_id: A.id, branch_key: 'daraa', actual_price: i.unit_price, total: i.unit_price * i.qty }, i)]); return A; };
  const A = await mk({ inv_number: 'S-8801', total: 140, paid_amount: 140 }, [{ product_name: 'فلاش', qty: 2, unit_price: 50 }, { product_name: 'حامل', qty: 1, unit_price: 40 }]);
  const O = await mk({ inv_number: 'S-8802', total: 945, paid_amount: 0, remaining_amount: 945, payment_status: 'unpaid', order_id: 312, order_serial: 'ORD-312' }, [{ product_name: 'كاميرا', qty: 1, unit_price: 945 }]);
  const row = async id => (await H.call('/rest/v1/invoices?id=eq.' + id + '&select=*', undefined, 'GET'))[0];
  const o = await H.open('pos.html', { init: H.STAFF_INIT, w: 390, h: 844, mobile: true, wait: 5000 }), pg = o.pg;
  await pg.evaluate(() => openInvoiceHistory()); await pg.waitForSelector('[data-inv-view]', { timeout: 9000 });
  await pg.evaluate(id => openInvDetailModal(id), O.id); await pg.waitForTimeout(1200);
  const ot = await pg.evaluate(() => (document.getElementById('inv-detail-modal') || document.body).innerText);
  ok(/بلا عمولة/.test(ot) && !/قيد المراجعة/.test(ot), 'فاتورة الأوردر: «بلا عمولة» مو «قيد المراجعة»');
  ok(!await pg.$('[data-inv-raise]'), 'فاتورة الأوردر ما فيها رفع سعر');
  await pg.evaluate(id => openInvDetailModal(id), A.id); await pg.waitForSelector('[data-inv-raise]', { timeout: 9000 });
  await pg.click('[data-inv-raise]'); await pg.waitForSelector('#inv-raise-price');
  ok(await pg.evaluate(() => document.querySelectorAll('[data-r-pay] [aria-pressed="true"]').length) === 0, '«قبضت الفرق؟» بلا اختيار جاهز');
  const err = () => pg.evaluate(() => document.querySelector('[data-r-err]').textContent), save = () => pg.click('[data-r-ok]');
  await save(); ok(/اختار القطعة/.test(await err()), 'بلا قطعة ⇒ بيوقف');
  await pg.click('[data-r-it="0"]'); await pg.fill('#inv-raise-price', '45'); await save(); ok(/أعلى من/.test(await err()), 'سعر أوطى ⇒ ممنوع');
  await pg.fill('#inv-raise-price', '60'); ok(/20\.00/.test(await pg.evaluate(() => document.querySelector('[data-r-diff]').textContent)), 'الفرق لقطعتين = 20');
  await save(); ok(/قبضت/.test(await err()), 'بلا جواب القبض ⇒ بيوقف'); await pg.click('[data-r-p="cash"]'); await save(); ok(/ليش/.test(await err()), 'بلا سبب ⇒ بيوقف');
  await pg.fill('[data-r-why]', 'زاد معها بطارية'); if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT + '/raise.png' });
  // أوّل محاولة: انحفظت بس الجواب ضاع ⇒ الكبسة التانية ما بتزيد مرّتين
  let cut = true; await pg.route('**/rpc/gmt_invoice_raise', async r => { if (cut) { cut = false; await r.fetch({ url: H.M + r.request().url().slice(r.request().url().indexOf('/rest/v1/')) }); return r.abort();   /* للقاعدة الوهمية بس — route.fetch بلا url بيروح للعنوان الحقيقي */
      } return r.fallback(); });
  await save(); await pg.waitForFunction(() => /انقطع/.test(document.querySelector('[data-r-err]').textContent), null, { timeout: 9000 });
  await save(); await pg.waitForFunction(() => !document.getElementById('gmt-invraise'), null, { timeout: 9000 });
  let r = await row(A.id); ok(r.total == 160 && r.paid_amount == 160 && r.remaining_amount == 0, 'انقطع النت بالنصّ ⇒ زاد مرّة وحدة: 160 ' + r.total);
  await pg.waitForFunction(() => /160/.test((document.getElementById('inv-detail-modal') || document.body).innerText), null, { timeout: 9000 }).catch(() => {});
  ok(await pg.evaluate(() => /160/.test((document.getElementById('inv-detail-modal') || document.body).innerText)), 'التفاصيل بتبيّن المجموع الجديد');
  ok(!clean(o.errs).length, 'النقطة بلا أخطاء ' + clean(o.errs).slice(0, 1)); await o.browser.close();
  const a = await H.open('admin_pos.html', { init: H.ADMIN_INIT, w: 1366, h: 850, mobile: false, wait: 5000 }), ap = a.pg;
  await ap.waitForFunction(() => window.allInvoices && allInvoices.length, null, { timeout: 12000 });
  await ap.evaluate(id => openInvoiceDetail(id), O.id); await ap.waitForSelector('[data-order-nocomm]', { timeout: 9000 }).catch(() => {});
  ok(await ap.$('[data-order-nocomm]') && !await ap.$('[data-inv-raise]'), 'الإدارة: فاتورة الأوردر بلا إضافة عمولة وبلا رفع سعر');
  await ap.evaluate(id => openInvoiceDetail(id), A.id); await ap.waitForFunction(() => /S-8801/.test(document.body.innerText) && document.querySelector('[data-inv-raise]'), null, { timeout: 9000 });
  await ap.click('[data-inv-raise]'); await ap.click('[data-r-it="1"]'); await ap.fill('#inv-raise-price', '55'); await ap.click('[data-r-p="debt"]'); await ap.fill('[data-r-why]', 'اتّفقنا عالسعر'); await ap.click('[data-r-ok]');
  await ap.waitForFunction(() => !document.getElementById('gmt-invraise'), null, { timeout: 9000 }); await ap.waitForTimeout(1500);
  r = await row(A.id); ok(r.total == 175 && r.remaining_amount == 15 && r.paid_amount == 160, 'دين: المقبوض ما تغيّر والباقي 15');
  ok(await ap.evaluate(id => (window.allDebts || (typeof allDebts !== 'undefined' ? allDebts : [])).some(x => String(x.id) === String(id)), A.id), 'فاتورة نقدي باقي عليها فرق ⇒ بتبيّن بالديون');
  ok(!clean(a.errs).length, 'الإدارة بلا أخطاء ' + clean(a.errs).slice(0, 1)); await a.browser.close();
  console.log(bad ? 'FAIL ' + bad + ' / ' + n : 'ALL PASS (' + n + ')'); process.exit(bad ? 1 : 0);
})();
