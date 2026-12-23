// (B1860 · POS-F23/F24) شكاوى المالك بنقطة البيع مُعادة بالضغط الحقيقي على ٣٩٠px: اختيار منتج · الرجوع لمكانك · المرتجع · الحفظ بس بالزرّ ·
// رقم الزبون · تعديل السعر للأدمن · الطباعة · الرجوع من الواتساب (الصفحة انقتلت) · زرّ بلا نصّ · العملة · أوفلاين.
// SHOT=<مجلّد> ⇐ لقطات.
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const dump = () => H.call('/__dump', undefined, 'GET');
const near = (a, b) => Math.abs(Number(a) - Number(b)) < 0.006;
const view = pg => pg.evaluate(() => (document.querySelector('.view.active') || {}).id || '');
const shot = (pg, n) => process.env.SHOT ? pg.screenshot({ path: process.env.SHOT + '/' + n + '.png' }) : null;
const closeDialogs = async pg => { for (let i = 0; i < 5 && await pg.evaluate(() => !!document.querySelector('.gmtask-ov')); i++) { await pg.click('.gmtask-ov .gmtask-b.pri').catch(() => pg.keyboard.press('Escape')); await pg.waitForTimeout(300); } };
const card = (pg, id) => pg.evaluate(i => { const c = document.querySelector(`.prod-card[onclick*="openProductDetail('${i}')"]`); if (!c) return null; const r = c.getBoundingClientRect(), q = c.querySelector('.prod-quick-add'), b = q && q.getBoundingClientRect(); return { y: Math.round(r.top), sel: c.classList.contains('sel'), bx: b && b.x + b.width / 2, by: b && b.y + b.height / 2, ix: r.x + r.width / 2, iy: r.y + 40 }; }, id);
const waitSaved = async pg => { for (let i = 0; i < 48 && (await view(pg)) !== 'v-success'; i++) { await pg.waitForTimeout(250); if (i === 20) await closeDialogs(pg); } await closeDialogs(pg); return view(pg); };
/* أندرويد قتل الصفحة بالخلفية: نفس أحداث الخروج، وبعدها فتح جديد بنفس تخزين الجهاز (بلا sessionStorage) */
const kill = async (pg, wait = 6500) => { await pg.evaluate(() => { window.dispatchEvent(new Event('pagehide')); }); await pg.goto('about:blank'); await pg.goto(H.BASE + 'pos.html', { waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(wait); };

(async () => {
  await H.seed();
  const prods = await H.call('/rest/v1/products', Array.from({ length: 160 }, (_, i) => ({ name: 'قطعة المالك ' + String(i).padStart(3, '0'), barcode: 'OWF' + String(i).padStart(4, '0'), price: 100, wholesale_price: 80, net_cost: 60, cost_price: 60, daraa: 5, haleb: 0, group_name: 'ي مجموعة' })));
  await H.call('/rest/v1/gmt_coupons', { code: 'OWF10', discount_type: 'percent', discount_value: 10, is_used: false });
  const { browser, ctx, pg, errs } = await H.open('pos.html', { init: H.STAFF_INIT, w: 390, h: 800, wait: 8000 });
  const stock = async id => Number(((await dump()).products.find(p => String(p.id) === String(id)) || {}).daraa);
  const invs = async n => (await dump()).invoices.filter(i => i.customer_name === n);
  const P = prods[130], P2 = prods[131];

  console.log('① «كل ما احدد منتج طيّرني لبرا»');
  await pg.evaluate(id => document.querySelector(`.prod-card[onclick*="openProductDetail('${id}')"]`).scrollIntoView({ block: 'center' }), P.id);
  await pg.waitForTimeout(1500);
  await pg.evaluate(id => document.querySelector(`.prod-card[onclick*="openProductDetail('${id}')"]`).scrollIntoView({ block: 'center' }), P.id);
  await pg.waitForTimeout(1200);
  let c0 = await card(pg, P.id);
  await pg.touchscreen.tap(c0.bx, c0.by); await pg.waitForTimeout(900);
  let c1 = await card(pg, P.id);
  ok(c1 && Math.abs(c1.y - c0.y) <= 12 && c1.sel && await view(pg) === 'v-products', 'كبسة «+» على منتج بآخر القائمة ⇐ بيضلّ بمكانه ومعلَّم (' + c0.y + ' ⇐ ' + (c1 && c1.y) + ')');
  await shot(pg, '1_after_plus');
  await pg.evaluate(() => _backgroundSync()); await pg.waitForTimeout(700);
  let c2 = await card(pg, P.id);
  ok(c2 && Math.abs(c2.y - c0.y) <= 12, 'مزامنة الخلفية (كلّ ٩٠ث) ما بتنطّط القائمة (' + (c2 && c2.y) + ')');
  await H.call('/rest/v1/products?id=eq.' + P2.id, { price: 111, updated_at: new Date(Date.now() + 5000).toISOString() }, 'PATCH');
  await pg.evaluate(() => _backgroundSync()); await pg.waitForTimeout(900);
  const pr = await pg.evaluate(id => (document.querySelector(`.prod-card[onclick*="openProductDetail('${id}')"] .prod-price`) || {}).innerText || '', P2.id); c2 = await card(pg, P.id);
  ok(/111/.test(pr) && c2 && Math.abs(c2.y - c0.y) <= 12, 'سعر تغيّر من الإدارة ⇐ بيبيّن على البطاقة فوراً وبلا قفز: ' + pr.trim());
  await pg.touchscreen.tap(c2.ix, c2.iy); await pg.waitForTimeout(900);
  const det = await pg.evaluate(() => { const o = document.getElementById('product-detail-overlay'); return !!o && getComputedStyle(o).display !== 'none' && o.innerText.length > 20; });
  await pg.goBack(); await pg.waitForTimeout(900);
  c2 = await card(pg, P.id);
  ok(det && /pos\.html/.test(pg.url()) && await view(pg) === 'v-products' && c2 && Math.abs(c2.y - c0.y) <= 12, 'فتح تفاصيل المنتج ورجوع الهاتف ⇐ بنفس المكان جوّا نقطة البيع');
  await pg.evaluate(() => goTo('v-checkout')); await pg.waitForTimeout(400);
  await pg.evaluate(() => goTo('v-products')); await pg.waitForTimeout(600);
  c2 = await card(pg, P.id);
  ok(c2 && Math.abs(c2.y - c0.y) <= 40, 'دخول شاشة الدفع والرجوع منها ⇐ لنفس المنتج مو لأوّل القائمة (' + (c2 && c2.y) + ')');
  await kill(pg, 8000); c2 = await card(pg, P.id);
  ok(c2 && c2.sel && Math.abs(c2.y - c0.y) <= 150, 'الصفحة انقتلت وهو بين المنتجات ⇐ بيرجع لنفس المنتج والسلّة محفوظة (' + (c2 && c2.y) + ')');
  const dupl = await pg.evaluate(() => { const k = [...document.querySelectorAll('#prodsGrid > *')].map(e => e.getAttribute('onclick')); return [k.length, new Set(k).size]; });
  ok(dupl[0] === dupl[1] && dupl[0] >= 160, 'الشبكة كاملة وبلا بطاقات مكرّرة: ' + dupl.join('/'));

  console.log('② الحفظ بس بكبسة «حفظ» + الرجوع من الواتساب والصفحة انقتلت');
  await pg.evaluate(() => goTo('v-checkout')); await pg.waitForTimeout(300);
  await pg.click('#saleTypeBtns [data-type="آجل (شحن)"]');
  await pg.type('#custName', 'زبون المسوّدة', { delay: 5 }); await pg.type('#custPhone', '0944555666', { delay: 5 });
  await pg.fill('#partialPaymentAmount', '30'); await pg.selectOption('#prepaidWhere', 'نقداً في الفرع'); await pg.fill('#custNotes', 'ملاحظة لازم ترجع');
  await pg.evaluate(() => { const ok1 = validateCheckout(); if (ok1) { goTo('v-print'); renderPrint(); } }); await pg.waitForTimeout(400);
  const pv = await pg.evaluate(() => { const im = document.getElementById('invoice-a4-live').shadowRoot.querySelector('img'); return [Math.round(im.getBoundingClientRect().width), document.getElementById('print-action-bar').offsetHeight]; });
  ok(pv[0] > 10 && pv[0] < 130 && pv[1] <= 80, 'معاينة الورقة منسّقة (الشعار ' + pv[0] + 'px مو بعرض الشاشة) والشريط فوق مضغوط (' + pv[1] + 'px)');
  await pg.fill('#couponCode', 'OWF10'); await pg.click('[onclick="applyCouponCode()"]'); await pg.waitForTimeout(1000);
  const paper = await pg.evaluate(() => (document.getElementById('invoice-a4-live').shadowRoot || document.getElementById('invoice-a4-live')).textContent).then(t => /10\.00/.test(t) && /60\.00/.test(t));   /* خصم 10 · المتبقّي 90−30 */
  const before = await pg.evaluate(() => ({ v: (document.querySelector('.view.active') || {}).id, tot: document.getElementById('pTotal').textContent, ref: _saleRef }));
  await pg.evaluate(() => { _saleRef = _saleRef || mkSaleRef(); }); const ref = await pg.evaluate(() => _saleRef);
  ok(before.tot === '90.00' && paper === true, 'الكوبون ⇐ «الإجمالي» 90 والورقة (خصم 10 · متبقّي 60) تحدّثوا فوراً متل اللي رح ينحفظ: ' + before.tot);
  ok(!(await invs('زبون المسوّدة')).length && await stock(P.id) === 5, 'وصلنا للمعاينة ⇐ ولا فاتورة انحفظت ولا مخزون نقص');
  await kill(pg);
  const aft = await pg.evaluate(() => ({ v: (document.querySelector('.view.active') || {}).id, tot: document.getElementById('pTotal').textContent, n: Object.keys(cart).length, st: saleType,
    btn: (document.querySelector('.sale-type-btn[data-type].active') || { dataset: {} }).dataset.type, pay: document.getElementById('partialPaymentAmount').value, where: document.getElementById('prepaidWhere').value,
    box: document.getElementById('partialPaymentBox').style.display, note: document.getElementById('custNotes').value, ph: document.getElementById('custPhone').value, cp: document.getElementById('couponCode').value, act: !!_activeCoupon, ref: _saleRef, img: Object.values(cart)[0].prod === allProducts.find(p => p.id === Object.values(cart)[0].prod.id) }));
  ok(aft.v === 'v-print' && aft.n === 1 && aft.tot === before.tot, 'رجع من الواتساب ⇐ نفس شاشة المعاينة ونفس الإجمالي (' + before.tot + ' ⇐ ' + aft.tot + ' · ' + aft.v + ')');
  ok(aft.st === 'آجل (شحن)' && aft.btn === aft.st && aft.pay === '30' && aft.where === 'نقداً في الفرع' && aft.box !== 'none', 'آجل + الدفعة 30 + مكانها رجعوا والزرّ المضوّي هو «آجل»: ' + [aft.st, aft.btn, aft.pay, aft.where].join(' · '));
  ok(aft.note === 'ملاحظة لازم ترجع' && aft.ph === '0944555666' && aft.cp === 'OWF10' && aft.act, 'الملاحظة والرقم والكوبون (متحقَّق) رجعوا');
  ok(aft.ref === ref && aft.img, 'نفس هويّة البيع (ما بتتكرّر الفاتورة) والمنتج مربوط بالقائمة الحيّة');
  await shot(pg, '2_resumed_print');
  ok(!(await invs('زبون المسوّدة')).length, 'والرجوع ما حفظ شي لحاله');
  await pg.click('#btn-save-invoice'); ok(await waitSaved(pg) === 'v-success', '«حفظ» ⇐ تمّت العملية');
  let I = (await invs('زبون المسوّدة'))[0];
  ok(I && near(I.total, 90) && near(I.paid_amount, 30) && near(I.remaining_amount, 60) && I.customer_phone === '0944555666' && I.coupon_code === 'OWF10' && I.sale_type === 'آجل (شحن)' && I.notes && /ملاحظة لازم ترجع/.test(I.notes) && await stock(P.id) === 4,
    'الفاتورة: 90 (100−10%) · مدفوع 30 · دين 60 · الرقم والكوبون والملاحظة · المخزون 5⇐4: ' + JSON.stringify(I && [I.total, I.paid_amount, I.remaining_amount, I.customer_phone, I.coupon_code]));
  ok((await dump()).gmt_customers.some(c => c.phone === '0944555666' && c.name === 'زبون المسوّدة'), 'رقم الزبون انحفظ بسجلّ الزبائن');
  ok(!('center_name' in (I || {})) && !('print_profile' in (I || {})), 'الفاتورة ما عادت تبعت أعمدة مو موجودة (كانت ٣ إرسالات + إنذار ازدواج)');

  console.log('③ بعد الحفظ طلع للواتساب والصفحة انقتلت ⇐ بيرجع لنفس الفاتورة');
  const no = I.inv_number; await shot(pg, '3_success');
  await kill(pg, 8000);
  const s3 = await pg.evaluate(() => ({ v: (document.querySelector('.view.active') || {}).id, m: document.getElementById('inv-detail-modal').style.display, t: document.getElementById('idm-title').textContent, n: Object.keys(cart).length }));
  ok(s3.v === 'v-invoices' && s3.m === 'block' && s3.t.indexOf(no) >= 0 && !s3.n, 'انفتحت الفاتورة ' + no + ' نفسها (طباعة/مرتجع/كفالة قدّامه) والسلّة فاضية: ' + JSON.stringify(s3));
  await shot(pg, '4_back_to_invoice');

  console.log('④ «زر الطباعة مو شغال»');
  await pg.evaluate(() => { window.__pr = 0; window.open = () => null; });
  const pbtns = await pg.evaluate(() => [...document.querySelectorAll('#inv-detail-modal button')].filter(b => b.offsetParent && /طباع|A4|حرار/.test(b.innerText)).map(b => b.innerText.trim()));
  ok(pbtns.length >= 1, 'أزرار الطباعة ظاهرة بتفاصيل الفاتورة: ' + pbtns.join(' · '));
  await pg.evaluate(() => { [...document.querySelectorAll('#inv-detail-modal button')].find(b => b.offsetParent && /طباع|A4/.test(b.innerText)).click(); }); await pg.waitForTimeout(2500);
  const fr = await pg.evaluate(() => { const f = document.getElementById('gmt-print-frame'); try { return f ? (f.contentDocument.body.innerText || '').length : 0; } catch (_) { return -1; } });
  ok(fr > 100, 'الكبسة بتطبع فعلاً حتى والمتصفّح مانع النوافذ (إطار فيه الفاتورة، ' + fr + ' حرف)');

  console.log('⑤ «عملت مرتجع عم يطالعني فورا لبره»');
  await pg.evaluate(() => { [...document.querySelectorAll('#inv-detail-modal button')].find(b => b.offsetParent && /مرتجع/.test(b.innerText)).click(); }); await pg.waitForTimeout(1500);
  ok(await view(pg) === 'v-refund', 'زرّ «↩ مرتجع» ⇐ شاشة المرتجع');
  await pg.click('#v-refund .back-btn'); await pg.waitForTimeout(500);
  ok(await view(pg) === 'v-invoices', 'رجوع من المرتجع ⇐ لسجلّ الفواتير مو لبرّا');
  await pg.evaluate(id => startRefundFromHistory(id), I.id); await pg.waitForTimeout(1500);
  await pg.fill('#refund-reason', 'فحص').catch(() => {});
  await pg.click('#btn-confirm-refund'); await pg.waitForSelector('#gmt-refund-done', { timeout: 15000 }).catch(() => {}); await pg.waitForTimeout(2500);
  const rd = await pg.evaluate(() => (document.getElementById('gmt-refund-done') || {}).innerText || '');
  ok(/انعمل المرتجع/.test(rd) && /R-/.test(rd), 'نافذة «انعمل المرتجع» بتضلّ مفتوحة برقمها لحتى يكبس'); await shot(pg, '5_refund_done');
  ok(/انلغى من دينه: \$60\.00/.test(rd) && /نقداً: \$30\.00/.test(rd), 'مرتجع آجل (دافع 30 من 90) ⇐ بيقول للكاشير: دين 60 انلغى · رجّع 30 بس');
  await pg.click('#gmt-refund-done [data-rd="ok"]'); await pg.waitForTimeout(1200);
  const hist = await pg.evaluate(() => document.getElementById('inv-hist-list').innerText);
  ok(await view(pg) === 'v-invoices' && /R-/.test(hist) && await stock(P.id) === 5, '«تمام» ⇐ بيضلّ بسجلّ الفواتير والمرتجع ظاهر فيه · المخزون رجع 5');

  console.log('⑥ العملة $ / S.P');
  await pg.evaluate(() => { newInvoice(); goTo('v-products'); }); await pg.waitForTimeout(400);
  const usd = await pg.evaluate(id => document.querySelector(`.prod-card[onclick*="openProductDetail('${id}')"] .prod-price`).textContent.replace(/\s+/g, ' '), P.id);
  await pg.click('[data-pos-cur="syp"]'); await pg.waitForTimeout(600);
  const syp = await pg.evaluate(id => document.querySelector(`.prod-card[onclick*="openProductDetail('${id}')"] .prod-price`).textContent.replace(/\s+/g, ' '), P.id);
  ok(/\$/.test(usd) && /S\.P/.test(syp), 'كلّ البطاقات بتقلب مع العملة: ' + usd.trim() + ' ⇐ ' + syp.trim());
  await pg.evaluate(id => { toggleProd(id); goTo('v-checkout'); }, P.id); await pg.type('#custName', 'زبون الليرة', { delay: 5 });
  await kill(pg);
  const cs = await pg.evaluate(() => [invoiceCurrency, (document.querySelector('.view.active') || {}).id, document.getElementById('custName').value]);
  ok(cs[0] === 'syp' && cs[1] === 'v-checkout' && cs[2] === 'زبون الليرة', 'فاتورة الليرة بترجع ليرة بعد ما تنقتل الصفحة: ' + cs.join(' · '));
  await pg.evaluate(() => { goTo('v-print'); }); await pg.waitForTimeout(400); await pg.click('#btn-save-invoice'); await waitSaved(pg);
  I = (await invs('زبون الليرة'))[0];
  ok(I && I.currency === 'SYP' && Number(I.exchange_rate) > 1 && near(I.total, 100), 'محفوظة بالليرة بسعر صرفها والإجمالي بالدولار 100: ' + JSON.stringify(I && [I.currency, I.exchange_rate, I.total]));
  await pg.evaluate(() => { newInvoice(); posSetCur('usd'); goTo('v-products'); });

  console.log('⑥ب «ما سيف الرقم» — من شاشة المعاينة');
  await pg.evaluate(id => { toggleProd(id); goTo('v-checkout'); document.getElementById('custName').value = 'زبون المعاينة'; goTo('v-print'); }, P.id); await pg.waitForTimeout(400);
  await pg.selectOption('#inv-sale-type', 'آجل (شحن)'); await pg.waitForTimeout(300);
  await pg.click('#btn-save-invoice'); await pg.waitForTimeout(1500);
  ok(!(await invs('زبون المعاينة')).length && await view(pg) === 'v-print' && await pg.evaluate(() => document.activeElement.id) === 'inv-cust-phone', 'آجل بلا رقم من المعاينة ⇐ ما بتنحفظ وبيوقف عند خانة الرقم');
  await pg.fill('#inv-cust-phone', '+963 933 444 555'); await pg.evaluate(() => document.getElementById('inv-cust-phone').blur()); await pg.waitForTimeout(700);
  await pg.click('#btn-save-invoice'); await waitSaved(pg);
  I = (await invs('زبون المعاينة'))[0]; const cu = (await dump()).gmt_customers.find(c => c.name === 'زبون المعاينة');
  ok(I && I.customer_phone === '0933444555' && I.sale_type === 'آجل (شحن)' && near(I.remaining_amount, 100) && cu && cu.phone === '0933444555', 'الرقم المكتوب بالمعاينة (+963 …) انحفظ 09… على الفاتورة وبسجلّ الزبون: ' + JSON.stringify([I && I.customer_phone, cu && cu.phone]));
  await pg.evaluate(() => { newInvoice(); goTo('v-products'); });

  console.log('⑦ بيع بلا إنترنت ثمّ رجوع النت');
  await pg.evaluate(id => { toggleProd(id); goTo('v-checkout'); }, P2.id); await pg.type('#custName', 'زبون أوفلاين', { delay: 5 }); await pg.evaluate(() => goTo('v-print'));
  await ctx.setOffline(true); await pg.waitForTimeout(400); await ctx.route('**/*.supabase.co/**', r => r.abort());
  await pg.click('#btn-save-invoice'); const ov = await waitSaved(pg);
  const om = await pg.evaluate(() => document.getElementById('successMsg').textContent);
  ok(ov === 'v-success' && /أوفلاين/.test(om) && !(await invs('زبون أوفلاين')).length, 'بلا نت: «' + om + '» والسيرفر لسّا ما عنده شي'); await shot(pg, '6_offline');
  await ctx.unroute('**/*.supabase.co/**').catch(() => {});
  await browser.close();

  console.log('⑧ الأدمن داخل النقطة: تعديل السعر لمنتج وللفاتورة ككل · الأزرار كلّها إلها اسم');
  const A = await H.open('pos.html?enter=daraa&name=' + encodeURIComponent('درعا'), { w: 390, h: 800, wait: 11000 });
  const ap = A.pg; await ap.waitForFunction(() => typeof branch !== 'undefined' && branch && document.querySelectorAll('.prod-card').length > 10, null, { timeout: 20000 }).catch(() => {});
  await ap.evaluate(id => { toggleProd(id); goTo('v-checkout'); }, P.id); await ap.type('#custName', 'زبون تعديل السعر', { delay: 5 });
  await ap.evaluate(() => goTo('v-print')); await ap.waitForTimeout(500);
  const eb = await ap.$('[data-price-edit-entry]'); ok(eb && await eb.isVisible(), 'زرّ «تعديل الأسعار» ظاهر بالمعاينة');
  await shot(ap, '7_admin_print'); await eb.click(); await ap.waitForTimeout(900);
  const ct = await ap.evaluate(i => { const e = document.getElementById('cart-pinput-' + i).getBoundingClientRect(); return [Math.round(document.getElementById('v-cart').getBoundingClientRect().top), Math.round(e.top), innerHeight]; }, P.id);
  ok(ct[0] < 200 && ct[1] > 0 && ct[1] < ct[2] - 70, '«تعديل الأسعار» ⇐ السلّة وخانة السعر قدّامه فوراً (مو بنصّ المنتجات): ' + ct.join(' · '));
  await ap.fill('#cart-pinput-' + P.id, '95'); await ap.waitForTimeout(400);
  const cta = await ap.evaluate(() => document.getElementById('ctaTotal').textContent); ok(/95\.00/.test(cta), 'رقم زرّ «التالي» بيلحق السعر الجديد: ' + cta); await shot(ap, '8_admin_cart_price');
  await ap.evaluate(() => goTo('v-print')); await ap.waitForTimeout(400);
  const di = await ap.$('#haleb-manual-discount'); ok(di && await di.isVisible(), 'خانة «خصم على الفاتورة ككل» ظاهرة للأدمن');
  await di.scrollIntoViewIfNeeded(); await ap.fill('#haleb-manual-discount', '5'); await ap.waitForTimeout(400);
  const dt = await ap.evaluate(() => document.getElementById('pTotal').textContent); ok(dt === '90.00', 'الخصم ⇐ الإجمالي المعروض 95−5=90: ' + dt); await shot(ap, '9_admin_discount');
  await ap.click('#btn-save-invoice'); await waitSaved(ap);
  I = (await invs('زبون تعديل السعر'))[0];
  ok(I && near(I.total, 90) && near(I.discount_amount, 5), 'سعر المنتج 95 − خصم 5 ⇐ الفاتورة 90: ' + JSON.stringify(I && [I.total, I.discount_amount]));
  /* «(زر بلا نص)»: كلّ زرّ ظاهر بكلّ شاشة لازم يكون إله اسم */
  const bare = new Set();
  const scan = async tag => (await ap.evaluate(() => [...document.querySelectorAll('button,[role=button],a[onclick]')].filter(b => b.offsetParent && b.getClientRects().length && !((b.innerText || '').trim() || b.getAttribute('aria-label') || b.title || (b.querySelector('img[alt]') || {}).alt))
    .map(b => (b.id || b.className || '') + '|' + (b.getAttribute('onclick') || Object.keys(b.dataset).join(',') || '').slice(0, 60)))).forEach(x => bare.add(tag + ': ' + x));
  await scan('success');
  await ap.evaluate(() => newInvoice()); await ap.waitForTimeout(400);
  await ap.evaluate(id => toggleProd(id), P.id);
  for (const v of ['v-products', 'v-cart', 'v-checkout', 'v-print']) { await ap.evaluate(x => goTo(x), v); await ap.waitForTimeout(400); await scan(v); }
  await ap.evaluate(() => openInvoiceHistory()); await ap.waitForTimeout(1500); await scan('v-invoices');
  await ap.evaluate(id => openInvDetailModal(id), I.id); await ap.waitForTimeout(500); await scan('inv-detail'); await ap.evaluate(() => closeInvDetailModal());
  await ap.evaluate(id => startRefundFromHistory(id), I.id); await ap.waitForTimeout(1200); await ap.evaluate(() => setRefundType('partial')); await scan('v-refund');
  await ap.evaluate(id => { goTo('v-products'); openProductDetail(id); }, P.id); await ap.waitForTimeout(600); await scan('detail'); await ap.goBack(); await ap.waitForTimeout(400);
  await ap.evaluate(() => { const m = document.getElementById('hdr-more-menu'); if (m) m.style.display = 'block'; }); await scan('more');
  await ap.evaluate(() => openStockCount()); await ap.waitForTimeout(1500); await scan('count');
  ok(!bare.size, 'ولا زرّ ظاهر بلا اسم بأيّ شاشة: ' + [...bare].slice(0, 6).join(' || '));
  const real = errs.concat(A.errs).filter(x => !/Failed to load resource|status of (400|404|406|409)|favicon|ERR_|net::/.test(x));
  ok(!real.length, 'لا أخطاء JS: ' + JSON.stringify(real.slice(0, 3)));
  await A.browser.close();
  console.log(fails ? 'FAIL ' + fails + ' / ' + (pass + fails) : 'ALL PASS (' + pass + ')');
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
