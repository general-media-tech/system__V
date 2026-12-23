// (خطّة نقطة البيع · بنود كانت «✅» بلا اختبار) POS-F08 العرض كمنتج بكلّ مسار البيع · POS-F12 حلب بلا عمولة · POS-D09 المداخل ظاهرة وبتفتح شاشاتها ·
// POS-D09p ملفّ الفاتورة: إعادة طباعة فاتورة قديمة ما بتتغيّر (جواب المالك A1800-5) · إرسال واحد للفاتورة بقاعدة بلا أعمدة print_profile/center_name.
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const dump = () => H.call('/__dump', undefined, 'GET');
const near = (a, b) => Math.abs(Number(a) - Number(b)) < 0.006;
const closeDialogs = async pg => { for (let i = 0; i < 5 && await pg.evaluate(() => !!document.querySelector('.gmtask-ov')); i++) { await pg.click('.gmtask-ov .gmtask-b.pri').catch(() => pg.keyboard.press('Escape')); await pg.waitForTimeout(300); } };
const save = async (pg, name) => { await pg.evaluate(n => { goTo('v-checkout'); document.getElementById('custName').value = n; goTo('v-print'); }, name); await pg.waitForTimeout(300); await pg.click('#btn-save-invoice');
  for (let i = 0; i < 60 && !(await pg.evaluate(() => isSaved && document.getElementById('v-success').classList.contains('active'))); i++) { await pg.waitForTimeout(250); if (i === 24) await closeDialogs(pg); } await closeDialogs(pg); };
const menuOpen = async (pg, id) => { await pg.evaluate(() => { const m = document.getElementById('hdr-more-menu'); if (m.classList.contains('hidden')) document.getElementById('hdr-more-btn').click(); }); await pg.waitForTimeout(250);
  const vis = await pg.evaluate(i => { const e = document.getElementById(i); return !!e && !!e.offsetParent; }, id); if (vis) { await pg.evaluate(i => document.getElementById(i).click(), id); await pg.waitForTimeout(1500); } return vis; };
const modal = pg => pg.evaluate(() => { const m = [...document.querySelectorAll('[data-gmt-modal],.gmt-modal-ov')].filter(e => e.offsetParent !== null || getComputedStyle(e).position === 'fixed').filter(e => getComputedStyle(e).display !== 'none' && e.innerText.trim().length > 15).pop(); return m ? { id: m.id, t: m.innerText.replace(/\s+/g, ' ').slice(0, 160), back: !!m.querySelector('button') } : null; });
const closeModals = pg => pg.evaluate(() => { document.querySelectorAll('[data-gmt-modal],.gmt-modal-ov').forEach(m => { try { if (m._gmtClose) m._gmtClose(); else m.remove(); } catch (_) { m.remove(); } }); });

(async () => {
  await H.seed();
  const [A, B] = await H.call('/rest/v1/products', [
    { name: 'كاميرا الباقة', barcode: 'PLN1', price: 100, wholesale_price: 80, net_cost: 60, cost_price: 60, daraa: 5, haleb: 5 },
    { name: 'حقيبة الباقة', barcode: 'PLN2', price: 50, wholesale_price: 40, net_cost: 20, cost_price: 20, daraa: 5, haleb: 5 }]);
  await H.call('/rest/v1/gmt_offers', [{ id: '33333333-3333-3333-3333-333333333333', name: 'باقة الفحص', offer_type: 'bundle', offer_price: 120, is_active: true, products: JSON.stringify([{ id: A.id, name: A.name, qty: 1 }, { id: B.id, name: B.name, qty: 1 }]) }]);
  await H.call('/__opts', { reject_cols: ['center_name', 'print_profile', 'bundle_of'] });   // متل القاعدة الحيّة
  const { browser, pg, errs } = await H.open('pos.html', { init: H.STAFF_INIT, w: 390, h: 800, wait: 8000 });
  const bad = [], posts = [];
  pg.on('request', r => { const u = decodeURIComponent(r.url()), b = r.postData() || ''; if (/\/rest\/v1\//.test(u)) { if (/OFFER_/.test(u) || /"product_id":"OFFER_/.test(b)) bad.push(r.method() + ' ' + u.slice(-120)); if (r.method() === 'POST' && /\/rest\/v1\/invoices(\?|$)/.test(u)) posts.push(b); } });

  console.log('POS-F08 · العرض كمنتج');
  const OID = 'OFFER_33333333-3333-3333-3333-333333333333';
  const seen = await pg.evaluate(i => { const p = allProducts.find(x => x.id === i); return p && [p.price, p[branch.key]]; }, OID);
  ok(seen && seen[0] === 120 && seen[1] === 5, 'الباقة ظاهرة بسعرها 120 ومتاح منها 5: ' + JSON.stringify(seen));
  await pg.evaluate(i => { openProductDetail(i); }, OID); await pg.waitForTimeout(600); await pg.evaluate(i => { closeProductDetail(); toggleProd(i); }, OID); await pg.waitForTimeout(400);
  await save(pg, 'زبون الباقة');
  let D = await dump(), I = D.invoices.find(i => i.customer_name === 'زبون الباقة'), it = D.invoice_items.filter(x => I && x.invoice_id === I.id);
  ok(I && near(I.total, 120) && it.length === 2 && near(it.reduce((s, x) => s + Number(x.total), 0), 120) && it.every(x => !/OFFER_/.test(String(x.product_id))), 'البيع: فاتورة 120 · بندين بمنتجاتهم الحقيقية ومجموعهم 120');
  const st = id => Number(D.products.find(p => p.id === id).daraa);
  ok(st(A.id) === 4 && st(B.id) === 4, 'المخزون نقص من كلّ منتج بالباقة (4 · 4)');
  ok(posts.length === 1, 'الفاتورة انبعتت مرّة وحدة (كانت ٣: رفضين 400 + إنذار ازدواج): ' + posts.length);
  await pg.evaluate(async () => { newInvoice(); await openInvoiceHistory(); }); await pg.waitForTimeout(800);
  await pg.evaluate(i => startRefundFromHistory(i), I.id); await pg.waitForTimeout(1200);
  await pg.click('#btn-confirm-refund'); await pg.waitForSelector('#gmt-refund-done [data-rd="ok"]', { timeout: 12000 }).then(b => b.click()).catch(() => {}); await pg.waitForTimeout(600);
  D = await dump(); ok(st(A.id) === 5 && st(B.id) === 5, 'مرتجع الباقة بيرجّع المنتجين (5 · 5)');
  ok(!bad.length, 'ولا طلب واحد للقاعدة بمعرّف «OFFER_…» بكلّ المسار: ' + bad.slice(0, 2).join(' | '));

  console.log('POS-D09 · المداخل الظاهرة للموظّف');
  await pg.evaluate(() => { newInvoice(); });
  ok(await pg.isVisible('#pos-refund-entry'), 'زرّ «↩ مرتجع» ظاهر بالترويسة'); await pg.click('#pos-refund-entry'); await pg.waitForTimeout(900);
  let m = await modal(pg); ok(m && /gmt-refund-finder/.test(m.id) && m.back, 'بيفتح باحث الفاتورة/السيريال: ' + (m && m.t.slice(0, 60))); await closeModals(pg);
  ok(await menuOpen(pg, 'gmt-mycust-menu'), '«👥 زبائني» ظاهر بالقائمة'); m = await modal(pg);
  ok(m && /زبائن/.test(m.t) && m.back, 'وبيفتح شاشة الزبائن: ' + (m && m.t.slice(0, 80))); await closeModals(pg);
  ok(!(await menuOpen(pg, 'gmt-adminscan-menu')) && !(await menuOpen(pg, 'gmt-scantransfer-menu')), 'ماسح الأدمن والنقل بالمسح مخفيّين عن الموظّف');

  console.log('POS-D09p · فاتورة قديمة ما بتتغيّر');
  const setCenter = async v => { ok(await menuOpen(pg, 'gmt-invoice-profile-menu'), '«🧾 ملف الفاتورة» ظاهر'); await pg.fill('#gmt-invoice-profile-modal [data-field="center_name"]', v); await pg.click('#gmt-invoice-profile-modal [data-save]'); await pg.waitForTimeout(1500);
    const s = await pg.evaluate(() => document.getElementById('gmt-invoice-profile-modal').innerText); await closeModals(pg); return /تم حفظ الملف/.test(s); };
  ok(await setCenter('مركز ألف'), 'حفظ أوّل اسم للمركز');
  await pg.waitForTimeout(1200); await pg.evaluate(i => toggleProd(i), A.id); await save(pg, 'زبون الاسم الأوّل');
  await pg.waitForTimeout(1200); await pg.evaluate(() => newInvoice()); ok(await setCenter('مركز باء'), 'تغيير الاسم بعد البيع');
  const nowIso = Date.now(), nm = await pg.evaluate(async args => { await _loadInvoiceProfileFromServer(); const h = _invoiceProfileHist(); const f = at => getHist({ id: 'x', inv_number: '1', created_at: at, total: 100, paid_amount: 100, sale_type: 'نقدي', branch_name: 'درعا' });
    function getHist(r) { return buildHistoricalInvoiceData(r, [{ qty: 1, unit_price: 100, product_name: 'ق' }]).branch_name; }
    const t = h.history.map(x => x.from); return { n: h.history.length, first: f(new Date(Date.parse(t[0]) + 500).toISOString()), second: f(new Date(Date.parse(t[1]) + 500).toISOString()), before: f(new Date(Date.parse(t[0]) - 86400000).toISOString()) }; }, nowIso);
  ok(nm.n === 2 && /ألف/.test(nm.first) && !/باء/.test(nm.first), 'فاتورة من أيّام الاسم الأوّل ⇐ إعادة طباعتها بالاسم الأوّل: ' + nm.first);
  ok(/باء/.test(nm.second), 'فاتورة بعد التغيير ⇐ الاسم الجديد: ' + nm.second);
  ok(/باء/.test(nm.before), 'فاتورة أقدم من أوّل ملفّ ⇐ الاسم الحالي (بلاغ A1841): ' + nm.before);
  const sv = (await dump()).gmt_settings.find(s => s.key === 'user_profile_branch_daraa'); let v = sv && sv.value; if (typeof v === 'string') v = JSON.parse(v);
  ok(v && Array.isArray(v.history) && v.history.length === 2 && /باء/.test(v.center_name), 'السجلّ محفوظ على السيرفر (بيوصل لكلّ الأجهزة): ' + (v && v.history && v.history.length));
  const real = errs.filter(x => !/Failed to load resource|favicon|ERR_|net::|about:srcdoc.*sandboxed/.test(x)); ok(!real.length, 'لا أخطاء JS: ' + JSON.stringify(real.slice(0, 3)));   // معاينة ملفّ الفاتورة إطار بلا سكربتات عن قصد
  await browser.close();

  console.log('POS-F12 · «مافي عمولة ل حلب» + مداخل الأدمن');
  const o2 = await H.open('pos.html?enter=haleb&name=' + encodeURIComponent('حلب'), { w: 390, h: 800, wait: 11000 }); const p2 = o2.pg;
  await p2.waitForFunction(() => typeof branch !== 'undefined' && branch && document.querySelectorAll('.prod-card').length > 2, null, { timeout: 20000 }).catch(() => {});
  ok(await menuOpen(p2, 'gmt-adminscan-menu'), '«📡 ماسح الأدمن» ظاهر للأدمن'); m = await modal(p2); ok(m && /gmt-admin-scanner/.test(m.id), 'وبيفتح الماسح: ' + (m && m.t.slice(0, 60))); await closeModals(p2);
  ok(await menuOpen(p2, 'gmt-scantransfer-menu'), '«🔁 نقل بالمسح» ظاهر للأدمن'); m = await modal(p2); ok(m && /gmt-scan-transfer/.test(m.id), 'وبيفتح شاشة النقل: ' + (m && m.t.slice(0, 60))); await closeModals(p2);
  await p2.evaluate(i => { newInvoice(); toggleProd(i); }, A.id); await save(p2, 'زبون حلب');
  D = await dump(); I = D.invoices.find(i => i.customer_name === 'زبون حلب');
  ok(I && I.branch_key === 'haleb' && near(I.total, 100) && !D.invoice_commissions.some(c => c.invoice_id === I.id), 'بيع من حلب بـ100 (الجملة 80) ⇐ محفوظ وبلا أيّ سطر عمولة');
  await o2.browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
