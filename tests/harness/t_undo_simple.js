// (SH-F08 · seq 3023) التعديلات البسيطة: بتتنفّذ فوراً بلا سؤال + «↶ تراجع» بيرجّع البيانات متل ما كانت
// الأوردرات (موظّف) · إدارة نقطة البيع · إدارة المتجر · موقع الشركة · المشتريات · النقل · الجرد السريع · الاشتراكات · محرّر الملصقات
const H = require('./h.js');
let pass = 0, fails = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); c ? pass++ : fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms)), J = JSON.stringify;
const get = q => H.call('/rest/v1/' + q, undefined, 'GET');
const all = [];
async function page(url, o) {
  const p = await H.open(url, Object.assign({ init: H.ADMIN_INIT, w: 390, h: 844, mobile: true, wait: 5000 }, o)); all.push(p);
  await p.pg.evaluate(() => { window.__asked = []; GMTAsk.confirm = async m => { window.__asked.push(String(m)); return true; }; window.alert = m => { window.__asked.push('alert ' + m); }; });
  p.asked = () => p.pg.evaluate(() => window.__asked.splice(0));
  p.undo = async (w = 1300) => { const b = await p.pg.$('[data-gmt-undo-bar] [data-u]'); if (!b) return false; await p.pg.evaluate(() => document.querySelector('[data-gmt-undo-bar] [data-u]').click()); await sleep(w); return true; };
  /* تنفيذ ⇒ بلا سؤال + النتيجة · تراجع ⇒ نفس اللي قبل بالحرف */
  p.round = async (name, read, run, done) => {
    const a = J(await read()); await p.pg.evaluate(() => { try { GMTUndoCore.hideBar(); } catch (_) {} window.__asked = []; });
    await run(); await sleep(1300); const q = await p.asked(), b = await read();
    ok(!q.length && done(b), name + ': فوراً بلا سؤال' + (q.length ? ' ← سأل: ' + q[0].slice(0, 60) : '')); if (!done(b)) console.log('     ' + J(b).slice(0, 300));
    ok(await p.undo(), name + ': شريط «↶ تراجع»'); const c = J(await read());
    ok(c === a, name + ': التراجع رجّع البيانات' + (c === a ? '' : '\n     قبل ' + a.slice(0, 250) + '\n     بعد ' + c.slice(0, 250)));
  };
  return p;
}
(async () => {
  await H.seed();
  /* ① الأوردرات — موظّف (كان بيتسأل) */
  const fz = { reason: 'بانتظار الحوالة', by: 'سامر', at: '2026-12-20T10:00:00Z' };
  const [o1, o2] = await H.call('/rest/v1/gmt_orders', [
    { name: 'زبون مجمّد', phone: '0933000111', address: 'حلب', product: 'عدسة', qty: 1, price: 50, status: 'pending', serial_code: 'U-1', frozen_at: '2026-12-20T10:00:00Z', freeze_info: fz, confirmation: null },   /* الصفحة بتاخد الأعمدة من أوّل صفّ ⇒ كلّ الصفوف بنفس الأعمدة متل القاعدة الحقيقية */
    { name: 'زبون متجر', phone: '0933000112', address: 'حلب', product: 'عدسة', qty: 1, price: 50, status: 'pending', serial_code: 'U-2', frozen_at: null, freeze_info: null, confirmation: { asked_at: '2026-12-20T10:00:00Z' } }]);
  let p = await page('orders.html', { init: H.STAFF_INIT });
  const ord = (id, f) => async () => { const r = (await get('gmt_orders?id=eq.' + id))[0]; return f.map(k => r[k]); };
  await p.round('فكّ تجميد أوردر', ord(o1.id, ['frozen_at', 'freeze_info', 'status']), () => p.pg.evaluate(id => thawOrder(id), o1.id), r => r[0] == null);
  await p.round('الزبون أكّد', ord(o2.id, ['confirmation', 'status']), () => p.pg.evaluate(id => confirmDone(id), o2.id), r => !!(r[0] && r[0].confirmed_at));
  await p.pg.evaluate(id => thawOrder(id), o1.id); await sleep(900); await p.pg.evaluate(id => { orders.find(x => x.id == id).status = 'shipped'; }, o1.id); await p.undo();
  ok((await get('gmt_orders?id=eq.' + o1.id))[0].frozen_at == null, 'انشحن بالأثناء ⇒ التراجع ما بيرجّع يجمّده');
  await p.browser.close();

  /* ② إدارة نقطة البيع */
  const [c1] = await H.call('/rest/v1/gmt_customers', [{ name: 'زبون للحذف', phone: '0933555001', source: 'store_signup', notes: 'ملاحظة', branch_key: 'haleb' }]);
  p = await page('admin_pos.html', { wait: 6000 });
  await p.pg.evaluate(async c => { if (!allCustomers.some(x => String(x.id) === String(c.id))) allCustomers.push(c); GMTAsk.choose = async () => GMTCustSrc.LIST.find(x => x.k !== 'store_signup').k; if (window.GMTAuth) GMTAuth.ask = async () => true; }, c1);
  const cust = async () => get('gmt_customers?id=eq.' + c1.id);
  await p.round('مصدر الزبون', async () => (await cust())[0].source, () => p.pg.evaluate(id => setCustomerSource(id), c1.id), r => r && r !== 'store_signup');
  await p.round('حذف زبون', cust, () => p.pg.evaluate(id => deleteCustomerSovereign(id, 'زبون للحذف'), c1.id), r => !r.length);
  ok((await get('gmt_trash?tbl=eq.gmt_customers')).every(t => t.restored_at), 'والسلّة علّمته مسترجَع');
  /* الاشتراكات: تشغيل متوقّف */
  await H.call('/rest/v1/gmt_settings', { key: 'acc_subscriptions', value: J({ v: 1, items: [{ id: 's1', name: 'خدمة تجربة', cycle: 'month', day: 10, start: '2026-01-10', payer: 'pocket', states: [{ at: '2026-11-01', state: 'paused', why: 'سفر' }], skips: {}, prices: [{ from: '2026-01', amount: 9, currency: 'usd' }], log: [] }] }), updated_at: '2026-01-01T00:00:00+00:00' });
  const sst = async () => { const s = JSON.parse((await get('gmt_settings?key=eq.acc_subscriptions'))[0].value).items[0].states.slice(-1)[0]; return [s.state, s.why]; };
  await p.pg.evaluate(() => { try { document.getElementById('modal').style.display = 'none'; } catch (_) {} GMTSubs.open('s1'); }); await sleep(1500);
  await p.pg.evaluate(() => { if (!document.querySelector('[data-sub-st="active"]')) (document.querySelector('[data-sub-open]') || { click() {} }).click(); }); await sleep(500);
  await p.round('تشغيل اشتراك متوقّف', sst, () => p.pg.evaluate(() => document.querySelector('[data-sub-st="active"]').click()), r => r[0] === 'active');
  await p.browser.close();

  /* ③ إدارة المتجر: ‎.99 (باسمين متل بعض) · رجوع الأسعار · تقييم */
  const mk = (i, name, price) => ({ id: 'p' + i, name, price, category_id: 'c1', category_ids: ['c1'], images: [H.BASE + 'logo.jpg'], stock: 3 });
  await H.call('/rest/v1/gmt_store', [{ id: 1, updated_at: '2026-12-01T10:00:00Z', categories: [{ id: 'c1', name: 'إضاءة', order: 1 }], banners: [], offers: [],
    products: [mk(1, 'نفس الاسم', 10), mk(2, 'نفس الاسم', 25), mk(3, 'غيره', 7.5), Object.assign(mk(4, 'بخيارات', 40), { options: [{ type: 'اللون', affectsPrice: true, values: [{ name: 'أسود', price: 40 }, { name: 'أبيض', price: 45 }] }] })] }]);
  await H.call('/rest/v1/gmt_comments', [{ id: 77, name: 'زبون', text: 'ممتاز', rating: 5, created_at: '2026-12-01T10:00:00Z' }]);
  p = await page('admin_store.html');
  const prices = async () => (await get('gmt_store?id=eq.1&select=products'))[0].products.map(x => [x.id, x.price, (x.options || []).map(o => o.values.map(v => v.price))]);
  await p.round('نقص سنت', prices, () => p.pg.evaluate(() => gmtPrices99()), r => J(r) === J([['p1', 9.99, []], ['p2', 24.99, []], ['p3', 7.5, []], ['p4', 39.99, [[39.99, 44.99]]]]));
  await p.pg.evaluate(() => gmtPrices99()); await sleep(900);
  await p.round('رجّع الأسعار', prices, () => p.pg.evaluate(() => gmtPricesUndo()), r => r[0][1] === 10 && r[1][1] === 25 && r[3][2][0][1] === 45);
  await p.round('حذف تقييم', () => get('gmt_comments?select=*'), () => p.pg.evaluate(() => deleteReview('77')), r => !r.length);
  /* رجوع عن تعديل من «سجلّ المتجر»: نفس الدالّة رايح جاي */
  const cats = async () => (await get('gmt_store?id=eq.1&select=categories'))[0].categories;
  await p.round('رجوع عن تعديل بالمتجر', async () => (await cats())[0].name, async () => { await p.pg.evaluate(() => { const o = GMTLogPanel.open; let act; GMTLogPanel.open = x => { act = x.action; }; GMTStoreLog.open(); GMTLogPanel.open = o;
    return act({ action: 'store_edit', field: 'categories', meta: { items: [{ kind: 'edit', id: 'c1', name: 'إضاءة', before: { name: 'إضاءة قديم' }, after: { name: 'إضاءة' } }] } }).run(); }); }, r => r === 'إضاءة قديم');
  await p.browser.close();

  /* ④ موقع الشركة */
  await H.call('/rest/v1/quick_links', [{ id: 'q1', label: 'رابط', url: 'https://x.test', sort_order: 1 }]);
  p = await page('admin_site.html', { wait: 3000 });
  await p.round('حذف سطر من موقع الشركة', () => get('quick_links?select=*'), () => p.pg.evaluate(() => { deleteRow('quick_links', 'q1', () => {}); }), r => !r.length);
  await p.browser.close();

  /* ⑤ المشتريات: ختم · فتح ختم · وضع الجرد · أسعار ناقصة */
  const [A, B] = await H.call('/rest/v1/products', [{ name: 'صنف أ', barcode: 'UN-A', price: 20, china: 0, haleb: 0 }, { name: 'صنف ب', barcode: 'UN-B', price: 30, china: 0, haleb: 0 }]);
  const line = (x, u) => ({ id: x.id, name: x.name, barcode: x.barcode, qty: 2, unit_price: u });
  await H.call('/rest/v1/import_log', [
    { id: 981, inv_number: 'CN-U-1', inv_type: 'china', status: 'transit', supplier: 'م', total_amount: 14, cash_payment: 0, transferred: false, currency: 'USD', items_snapshot: [line(A, 7)] },
    { id: 982, inv_number: 'CN-U-2', inv_type: 'china', status: 'transit', supplier: 'م', total_amount: 10, cash_payment: 0, transferred: false, currency: 'USD', items_snapshot: [line(A, 0), line(B, 5)] }]);
  await H.call('/rest/v1/gmt_settings', { key: 'count_mode', value: 'on' });
  p = await page('purchase.html', { w: 1366, h: 900, mobile: false, wait: 7000 });
  await p.pg.evaluate(() => { GMTAsk.prompt = async () => 'تعديل'; window.open = () => ({ document: { write() {}, close() {} } }); });
  await p.round('وضع الجرد', async () => (await get('gmt_settings?key=eq.count_mode'))[0].value, () => p.pg.evaluate(() => countModeOff()), r => r === 'off');
  const seal = async () => { const r = (await get('import_log?id=eq.981'))[0]; return [r.sealed_at || null, r.sealed_by || null]; };
  await p.pg.evaluate(() => { window._invOpen = { id: 981, kind: 'china' }; d_items_ref = [{ name: 'صنف أ', qty: 2, product: { id: 'x' } }]; });
  await p.round('ختم الفاتورة', seal, () => p.pg.evaluate(() => sealCompile()), r => !!r[0]);
  await p.pg.evaluate(() => sealCompile()); await sleep(900);
  await p.round('فتح الختم', seal, () => p.pg.evaluate(() => sealCompile()), r => !r[0]);
  await p.pg.evaluate(() => { GMTUndoCore.hideBar(); window._invOpen = null; openInvFromList('982'); }); await sleep(2200);
  ok((await p.asked()).some(x => /سعر شراء 0/.test(x)), 'اقتراح الأسعار يلّي بيطلع لحاله لسّا بيسأل');
  await p.pg.evaluate(() => { closeInvModal(); openInvFromList('982'); }); await sleep(900); await p.pg.evaluate(() => { if (!invEditMode) toggleInvEdit(); }); await sleep(300);
  await p.round('تعبئة الأسعار الناقصة', () => p.pg.evaluate(() => [_invReadRows().map(v => [v.q, v.unit]), d_items_ref.map(i => Number(i.unitPrice) || 0)]), () => p.pg.evaluate(() => { purFillZeroPrices(); }), r => r[0][0][1] === 7 && r[0][1][1] === 5);
  /* استيراد عرض السعر: مسوّدة فوراً · سطر ما رح يدخل ⇒ التحذير بيضلّ */
  const rfq = (sheet, rows) => p.pg.evaluate(async ([sheet, rows]) => { await GMTLazyLib.need('xlsx'); const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([['الباركود', 'الكمية', 'سعر الشراء', 'ملاحظات']].concat(rows)), sheet); await rfqImport(new File([XLSX.write(wb, { type: 'array', bookType: 'xlsx' })], 'q.xlsx')); }, [sheet, rows]);
  const shown = (id, open) => p.pg.evaluate(([id, open]) => { const m = document.getElementById(id); return open ? m.classList.contains('open') : !m.classList.contains('hidden'); }, [id, open]);
  await p.pg.evaluate(() => closeInvModal());
  await p.round('عرض سعر الصين', async () => [await shown('addModal'), await p.pg.evaluate(() => cart.map(x => [x.product.barcode, x.qty, x.unitPrice]))], () => rfq('الصين', [['UN-A', 3, 6.5, '']]), r => r[0] && J(r[1]) === J([['UN-A', 3, 6.5]]));
  await p.round('عرض سعر سوريا', async () => [await shown('instantModal', 1), await p.pg.evaluate(() => insCart.map(x => [x.product.barcode, x.qty, x.unitPrice]))], () => rfq('سوريا', [['UN-B', 2, 4, '']]), r => r[0] && J(r[1]) === J([['UN-B', 2, 4]]));
  await rfq('الصين', [['UN-A', 3, 6.5, ''], ['مجهول-9', 1, 2, '']]); ok((await p.asked()).some(x => /لن تدخل/.test(x)), 'عرض سعر فيه سطر ما رح يدخل ⇒ لسّا بيسأل');
  await p.browser.close();

  /* ⑥ النقل بين الفروع: المقترحات */
  p = await page('inventory.html', { wait: 6000 });
  const st = () => p.pg.evaluate(() => Object.keys(stState.items).map(k => [k, stState.items[k].qty]));
  await p.pg.evaluate(() => { allProducts.forEach((x, i) => { x.haleb = i < 3 ? 4 : 0; x.daraa = 0; }); stState = { fromBranch: 'haleb', toBranch: 'daraa', items: {} }; stAddProduct(allProducts[0].id); });
  await p.round('مقترحات النقل', st, () => p.pg.evaluate(() => stAddAllSuggested()), r => r.length === 3);
  /* محرّر الملصقات: الإغلاق بلا سؤال، والتراجع بيفتحه بنفس التعديل */
  { /* كراتين من الفواتير */
    await H.call('/rest/v1/import_log', [{ id: 990, inv_number: 'CN-BOX', inv_type: 'china', status: 'transit', items_snapshot: [{ name: 'كرتونة فارغة تجربة', qty: 4 }] }]);
    await p.pg.evaluate(() => GMTSpareBoxes.open()); await sleep(900);
    await p.round('كراتين من الفواتير', async () => { const r = (await get('gmt_settings?key=eq.spare_boxes'))[0]; return r ? JSON.parse(r.value).map(x => [x.name, x.qty]) : []; }, () => p.pg.evaluate(() => document.querySelector('[data-sb-imp]').click()), r => r.some(x => /تجربة/.test(x[0]) && x[1] === 4));
    await p.pg.evaluate(() => document.getElementById('gmt-spare-boxes').remove());
  }
  await p.pg.evaluate(async () => { for (const s of ['gmt-print-tpl.js', 'gmt-print-designer.js']) await new Promise(r => { const e = document.createElement('script'); e.src = s; e.onload = r; document.head.appendChild(e); });
    window.__nat = 0; window.confirm = () => { window.__nat++; return true; }; GMTTpl.openDesigner(); }); await sleep(900);
  await p.pg.fill('#gmt-dsg [data-nm]', 'قالب التراجع'); await p.pg.dispatchEvent('#gmt-dsg [data-nm]', 'change'); await sleep(500);
  await p.pg.evaluate(() => document.getElementById('gmt-dsg')._gmtClose()); await sleep(400);
  ok(await p.pg.evaluate(() => !document.getElementById('gmt-dsg') && !window.__nat), 'إغلاق المحرّر: فوراً بلا سؤال'); await p.undo();
  ok(await p.pg.evaluate(() => (document.querySelector('#gmt-dsg [data-nm]') || {}).value === 'قالب التراجع' && !window.__nat), 'التراجع فتح المحرّر بنفس التعديل');
  await p.browser.close();

  /* ⑦ الجرد السريع ⇐ خطّة الشراء: بند موجود (بيزيد) + بند جديد */
  const P = await get('products?select=id,name,barcode&barcode=in.(UN-A,UN-B)'), pa = P.find(x => x.barcode === 'UN-A'), pb = P.find(x => x.barcode === 'UN-B');
  await H.call('/rest/v1/gmt_buy_plans', [{ id: 501, name: 'نواقص الجرد السريع', origin: 'other', voided: false }]);
  await H.call('/rest/v1/gmt_buy_plan_items', [{ id: 601, plan_id: 501, product_id: pa.id, name: 'صنف أ', qty: 3, status: 'want', voided: false }]);
  p = await page('مستودع.html', { wait: 4000 });
  await p.pg.evaluate(() => { const d = document.createElement('div'); d.id = 'qcx'; document.body.appendChild(d); GMTQuickCount.mount(d, {}); }); await sleep(1800);
  await p.pg.evaluate(() => { GMTBasket.clear(); GMTBasket.setMeta({ purpose: 'shortage' }); GMTBasket.add('UN-A', 2); GMTBasket.add('UN-B', 5); const b = document.querySelector('#qcx [data-pick="shortage"]'); if (b) b.click(); });
  const plan = async () => [(await get('gmt_buy_plan_items?plan_id=eq.501&voided=eq.false&select=product_id,qty')).map(x => [x.product_id, x.qty]), await p.pg.evaluate(() => GMTBasket.items().map(i => [i.pid, i.qty]))];
  await p.pg.evaluate(() => { const b = document.querySelector('#qcx [data-act="done"]'); if (b) b.click(); }); await sleep(400);
  await p.round('نواقص لخطّة الشراء', plan, () => p.pg.evaluate(() => { document.querySelector('#qcx [data-act="short_buy"]').click(); }), r => r[0].length === 2 && r[0].some(x => x[1] === 5) && !r[1].length);
  await p.browser.close();

  /* ⑧ خطّة الشراء: ملفّ «طلب سعر» انبعت ⇒ البنود «طلبنا سعر» · سكّر المشاركة ⇒ ما بتتعلّم */
  await H.call('/rest/v1/gmt_buy_plans', [{ id: 'pl-502', name: 'خطّة تجربة', origin: 'china', voided: false, created_at: '2026-12-01T10:00:00Z' }]);
  await H.call('/rest/v1/gmt_buy_plan_items', [{ id: 'it-1', plan_id: 'pl-502', name: 'بند ١', qty: 3, status: 'want', batch: 1, sort: 1, voided: false }, { id: 'it-2', plan_id: 'pl-502', name: 'بند ٢', qty: 4, status: 'want', batch: 1, sort: 2, voided: false }]);
  p = await page('ما_يجب_شراؤه.html');
  const its = async () => (await get('gmt_buy_plan_items?plan_id=eq.pl-502&select=id,status')).map(x => x.status);
  await p.pg.evaluate(async () => { GMTAsk.choose = async () => 'quote'; window.__share = 'AbortError'; navigator.canShare = () => true; navigator.share = async () => { if (window.__share) throw Object.assign(new Error('x'), { name: window.__share }); }; });
  await p.pg.evaluate(() => { const c = [...document.querySelectorAll('.bp-card')].find(x => /خطّة تجربة/.test(x.textContent)); (c.querySelector('[data-open],[data-a="open"]') || c.querySelector('h3')).click(); }); await sleep(1200);
  await p.pg.evaluate(() => document.querySelector('[data-a="send"]').click()); await sleep(3500);
  ok(J(await its()) === J(['want', 'want']), 'سكّر المشاركة ⇒ البنود ما تعلّمت');
  await p.pg.evaluate(() => { window.__share = ''; window.__asked = []; document.querySelector('[data-a="send"]').click(); }); await sleep(3500);
  ok(J(await its()) === J(['asked', 'asked']) && !(await p.asked()).length, 'انبعت ⇒ «طلبنا سعر» فوراً بلا سؤال');
  await p.pg.evaluate(() => document.querySelector('#bp-toast button').click()); await sleep(1000);
  ok(J(await its()) === J(['want', 'want']), 'التراجع رجّع البنود متل ما كانت');
  await p.browser.close();

  const e = all.flatMap(x => x.errs).filter(x => !/favicon|ERR_|status of|Failed to load/i.test(x)); ok(!e.length, 'بلا أخطاء JS ' + e.slice(0, 3).join(' / '));
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('✘ ERR ' + (e.stack || e).slice(0, 600)); process.exit(1); });
