// (INV-F13) اختبارات عدائية: gmt-stock.js — move/transfer/receiveTransfer/rebuild/splitFailed + ترويسات المصدر x-gmt-src/x-gmt-ref (INV-F01).
// كلّ حركة تحمل مصدرها ومستندها · سياق FLOW لا يتسرّب لحركةٍ لاحقة · الخصم تحت الصفر (RPC والمسار الاحتياطي) · مُدخَلات فاسدة · تراجع النقل · إعادة الإنشاء المتزامنة.
const { H, mkRunner, sleep, dump, prodRow, transfers, items, resetBase, mkProducts } = require('./_inv_adv_lib.js');
const R = mkRunner('t_inv_adv_stock');
const ok = R.ok;
(async () => {
  await resetBase();
  const P = await mkProducts(24, { haleb: 10, daraa: 2, in_transit: {} });
  const { browser, pg, errs } = await H.open('inventory.html', { init: H.ADMIN_INIT, w: 1366, h: 900, mobile: false, wait: 5500 });
  await pg.waitForFunction(() => !!window.GMTStock && !!window.GMTStockCtx, null, { timeout: 20000 });
  /* يلتقط ترويسات كلّ نداءات add/deduct */
  const seen = [];
  await pg.route(/\/rest\/v1\/rpc\/(add|deduct)_branch_stock/, r => { const q = r.request(); let b = {}; try { b = JSON.parse(q.postData() || '{}'); } catch (_) {} if (b.p_branch_key !== '__probe__') seen.push({ fn: q.url().split('/rpc/')[1], br: b.p_branch_key, qty: b.p_qty, src: q.headers()['x-gmt-src'], ref: q.headers()['x-gmt-ref'] ? decodeURIComponent(q.headers()['x-gmt-ref']) : '' }); r.fallback(); });
  /* (INV-F13) إعادة الإنشاء المحلّية صارت كتابة شرطيّة (PATCH products?id=eq.X&<فرع>=eq.<قبل>) — نلتقطها كحركة كمان */
  await pg.route(/\/rest\/v1\/products\?id=eq\.[^&]+&[a-z_]+=eq\./, r => { const q = r.request(); if (q.method() !== 'PATCH') return r.fallback(); seen.push({ fn: 'cas', src: q.headers()['x-gmt-src'], ref: q.headers()['x-gmt-ref'] ? decodeURIComponent(q.headers()['x-gmt-ref']) : '' }); r.fallback(); });
  const mark = () => seen.length;
  const since = n => seen.slice(n);
  const mv = (kind, id, br, q) => pg.evaluate(async ([k, id, br, q]) => { try { return await GMTStock.move(k, id, br, q); } catch (e) { return { thrown: String(e) }; } }, [kind, id, br, q]);
  const num = async (id, k) => (await prodRow(id))[k];

  // ① نقل: كلّ حركة (خصم وإضافة) بمصدرها ومرجعها
  let m = mark();
  const t1 = await pg.evaluate(id => GMTStock.transfer({ productId: id, fromBranch: 'haleb', toBranch: 'daraa', qty: 3, productName: 'x', ref: 'TRF-T-77' }), P[0].id);
  let s = since(m);
  ok(t1.ok && s.length === 2 && s[0].fn === 'deduct_branch_stock' && s[0].src === 'transfer_out' && s[1].src === 'transfer_in' && s.every(x => x.ref === 'TRF-T-77'), 'transfer(): الخصم «transfer_out» والإضافة «transfer_in» وكلاهما بمرجع TRF-T-77', s);
  // ② سياق FLOW لا يتسرّب إلى حركةٍ مباشرةٍ لاحقة
  m = mark();
  await mv('add', P[1].id, 'haleb', 1);
  s = since(m);
  /* المصدر الافتراضي لإضافة بصفحة الجرد = transfer_in (gmt-core DEF) — المهمّ ما يورث **مرجع** النقل السابق */
  ok(s.length === 1 && s[0].ref !== 'TRF-T-77', 'حركة GMTStock.move المباشرة بعد نقلٍ سابق لا ترث مرجعه TRF-T-77 (السياق بينمسح)', s);
  // ③ استلام فاتورة: كلّ إضافة بـ transfer_in ورقم الفاتورة
  const [h3] = await H.call('/rest/v1/branch_stock_transfers', [{ transfer_number: 'TRF-9RCV1', from_branch: 'haleb', to_branch: 'daraa', from_branch_name: 'حلب', to_branch_name: 'درعا', status: 'receiving', created_by: 'x', created_at: new Date().toISOString() }]);
  await H.call('/rest/v1/stock_transfer_items', [2, 3].map((k, i) => ({ transfer_id: h3.id, product_id: P[k].id, product_name: P[k].name, qty: 2, requested_qty: 2, unit_cost: 1, sale_price: 2 })));
  m = mark();
  const r3 = await pg.evaluate(id => GMTStock.receiveTransfer({ transferId: id, toBranch: 'daraa', transferNumber: 'TRF-9RCV1' }), h3.id);
  s = since(m);
  ok(r3.ok && s.length === 2 && s.every(x => x.fn === 'add_branch_stock' && x.src === 'transfer_in' && x.ref === 'TRF-9RCV1'), 'receiveTransfer(): كلّ إضافة src=transfer_in وref=رقم الفاتورة', s);
  // ④ إعادة الإنشاء (محلّي) — المصدر rebuild + مرجع = رقم فاتورة التسوية
  m = mark();
  const r4 = await pg.evaluate(id => GMTStock.rebuild({ branch: { key: 'haleb', name: 'حلب' }, lines: [{ product_id: id, name: 'x', after: 14 }, ], mode: 'local', by: 'فاحص', receivedBy: 'فاحص' }), P[4].id);
  s = since(m);
  ok(r4.ok && s.length === 1 && s[0].src === 'rebuild', 'rebuild(): الحركة src=rebuild', { r: r4.numbers, s });
  ok(s.length === 1 && !!s[0].ref && s[0].ref === (r4.numbers || [])[0], 'rebuild(): الحركة تحمل مرجع رقم فاتورة التسوية (لتتبّع «من وين إجت»)', { ref: s[0] && s[0].ref, num: r4.numbers });
  // ⑤ إعادة الإنشاء (نقل من فرع): خصم+إضافة كلاهما بمصدر ومرجع
  m = mark();
  const r5 = await pg.evaluate(id => GMTStock.rebuild({ branch: { key: 'daraa', name: 'درعا' }, other: { key: 'haleb', name: 'حلب' }, mode: 'move', lines: [{ product_id: id, name: 'x', after: 6 }], by: 'فاحص' }), P[5].id);
  s = since(m);
  ok(r5.ok && s.length === 2 && s.every(x => x.src === 'rebuild' && !!x.ref), 'rebuild(mode=move): الخصم والإضافة كلاهما بمصدرٍ ومرجع', s);
  // ⑥ خصم تحت الصفر عبر الدالّة الذرّية ⇒ رفض صريح ولا تغيير
  const q6 = await num(P[6].id, 'haleb');
  const d6 = await mv('deduct', P[6].id, 'haleb', q6 + 5);
  ok(d6.ok === false && d6.refused && await num(P[6].id, 'haleb') === q6, 'خصم أكبر من الرصيد (RPC) ⇒ مرفوض صراحةً والرصيد كما هو', { d6, haleb: await num(P[6].id, 'haleb') });
  // ⑦ خصم تحت الصفر في المسار الاحتياطي (الدالّة غير موجودة) ⇒ لا يُقصّ بصمت ولا يُعدّ نجاحاً
  await H.call('/rest/v1/products?id=eq.' + P[7].id, { haleb: 3 }, 'PATCH');
  const noRpc = r => r.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ code: 'PGRST202', message: 'Could not find the function public.deduct_branch_stock' }) });
  await pg.route(/\/rest\/v1\/rpc\/(add|deduct)_branch_stock/, noRpc);
  const d7 = await mv('deduct', P[7].id, 'haleb', 9);
  await pg.unroute(/\/rest\/v1\/rpc\/(add|deduct)_branch_stock/, noRpc);
  ok(d7.ok === false && await num(P[7].id, 'haleb') === 3, 'المسار الاحتياطي: خصم 9 من 3 ⇒ يجب أن يُرفض (لا نجاح بعد قصّ الرصيد إلى 0)', { d7, haleb: await num(P[7].id, 'haleb') });
  // ⑧ مُدخَلات فاسدة لـ move
  for (const [lbl, q] of [['صفر', 0], ['سالب', -3], ['نصّ', 'abc'], ['NaN', NaN], ['فارغ', '']]) {
    const before = await num(P[8].id, 'haleb'); const m8 = mark();
    const a = await mv('add', P[8].id, 'haleb', q), b = await mv('deduct', P[8].id, 'haleb', q);
    ok(a.ok === false && b.ok === false && await num(P[8].id, 'haleb') === before && since(m8).length === 0, `move(add/deduct) بكمّية «${lbl}» ⇒ مرفوض قبل أيّ نداء والرصيد ${before} كما هو`, { a, b });
  }
  // ⑨ منتجٌ غير موجود
  const u9 = await mv('add', '00000000-0000-0000-0000-00000000dead', 'haleb', 2);
  ok(u9.ok === false && !(await dump()).products.some(p => String(p.id) === '00000000-0000-0000-0000-00000000dead'), 'إضافة لمنتجٍ غير موجود ⇒ فشل ولا ينشأ صفّ وهميّ', u9);
  // ⑩ تراجع النقل عند فشل الإضافة في الوجهة: المصدر يعود
  await H.call('/rest/v1/products?id=eq.' + P[10].id, { haleb: 10, daraa: 2 }, 'PATCH');
  let cutNet = false;   /* رفض صريح ⇒ تراجع · نت مقطوع (INV-F02) ⇒ «ما منعرف» وبلا تراجع، حتى ما تصير القطع بالفرعين */
  const cut = r => { const q = r.request(); const pd = q.postData() || ''; const isAddDaraa = /add_branch_stock/.test(q.url()) && /"p_branch_key":"daraa"/.test(pd); const isPatchDaraa = q.method() === 'PATCH' && /\/rest\/v1\/products\?/.test(q.url()) && /"daraa"/.test(pd); if (isAddDaraa || isPatchDaraa) return cutNet ? r.abort('connectionreset') : r.fulfill({ status: 400, contentType: 'application/json', body: '{"message":"rejected"}' }); return r.fallback(); };
  await pg.route(/\/rest\/v1\/(rpc\/add_branch_stock|products\?)/, cut);
  const t10 = await pg.evaluate(id => GMTStock.transfer({ productId: id, fromBranch: 'haleb', toBranch: 'daraa', qty: 4, productName: 'x', ref: 'TRF-T-ROLL' }), P[10].id);
  const row10 = await prodRow(P[10].id); cutNet = true;
  const t10b = await pg.evaluate(id => GMTStock.transfer({ productId: id, fromBranch: 'haleb', toBranch: 'daraa', qty: 4, productName: 'x', ref: 'TRF-T-CUT' }), P[10].id);
  await pg.unroute(/\/rest\/v1\/(rpc\/add_branch_stock|products\?)/, cut);
  const row10b = await prodRow(P[10].id); await H.call('/rest/v1/products?id=eq.' + P[10].id, { haleb: 10, daraa: 2 }, 'PATCH');
  ok(t10b.ok === false && t10b.unknown && !t10b.rolledBack && row10b.haleb === 6 && row10b.daraa === 2, 'النت انقطع وقت الإضافة ⇒ «ما منعرف» وبلا تراجع تلقائي', { t10b, row: [row10b.haleb, row10b.daraa] });
  ok(t10.ok === false && t10.rolledBack && row10.haleb === 10 && row10.daraa === 2, 'فشل الإضافة للوجهة ⇒ تراجع: المصدر يعود 10 والوجهة 2 (لا ضياع قطع بين فرعين)', { t10, row: [row10.haleb, row10.daraa] });
  // ⑪ rebuild بمُدخَلات فاسدة
  const nTr = (await transfers()).length;
  const bad1 = await pg.evaluate(id => GMTStock.rebuild({ branch: { key: 'haleb', name: 'حلب' }, lines: [{ product_id: id, after: -5 }, { product_id: id, after: 'abc' }, { product_id: id, after: NaN }, { product_id: null, after: 3 }], mode: 'local' }), P[11].id);
  ok(!bad1.ok && /لا بنود/.test(bad1.error) && (await transfers()).length === nTr && await num(P[11].id, 'haleb') === 10, 'rebuild بكمّيات (−5 · abc · NaN · بلا معرّف) ⇒ «لا بنود» ولا فاتورة ولا تغيير', bad1);
  const bad2 = await pg.evaluate(id => GMTStock.rebuild({ branch: { key: 'haleb,name', name: 'x' }, lines: [{ product_id: id, after: 3 }], mode: 'local' }), P[11].id);
  const bad3 = await pg.evaluate(id => GMTStock.rebuild({ branch: { key: 'haleb', name: 'حلب' }, other: { key: 'haleb', name: 'حلب' }, lines: [{ product_id: id, after: 3 }], mode: 'move' }), P[11].id);
  ok(!bad2.ok && !bad3.ok && (await transfers()).length === nTr && await num(P[11].id, 'haleb') === 10, 'rebuild بمفتاح فرع ملغوم «haleb,name» أو نقلٍ من الفرع إلى نفسه ⇒ مرفوض بلا أثر', { bad2: bad2.error, bad3: bad3.error });
  // ⑫ rebuild: إعادة التنفيذ بالهدف نفسه (مطلق) ⇒ لا فاتورة ثانية ولا تضاعف
  const lines12 = [{ product_id: P[12].id, name: 'x', after: 15 }];
  const run12 = () => pg.evaluate(l => GMTStock.rebuild({ branch: { key: 'haleb', name: 'حلب' }, lines: l, mode: 'local', by: 'ف' }), lines12);
  const a12 = await run12(), n12 = (await transfers()).length, b12 = await run12();
  ok(a12.numbers.length === 1 && b12.numbers.length === 0 && (await transfers()).length === n12 && await num(P[12].id, 'haleb') === 15, 'rebuild مرّتين بالهدف نفسه (15) ⇒ فاتورة واحدة والرصيد 15 (الثانية بلا فرق)', { a: a12.numbers, b: b12.numbers, haleb: await num(P[12].id, 'haleb') });
  // ⑬ rebuild متزامن من جهازين بالهدف نفسه ⇒ الرصيد = الهدف تماماً
  const lines13 = [{ product_id: P[13].id, name: 'x', after: 16 }];
  const dev2 = await H.open('inventory.html', { init: H.ADMIN_INIT, w: 1366, h: 900, mobile: false, wait: 5000 });
  await dev2.pg.waitForFunction(() => !!window.GMTStock, null, { timeout: 20000 });
  const go13 = page => page.evaluate(l => GMTStock.rebuild({ branch: { key: 'haleb', name: 'حلب' }, lines: l, mode: 'local', by: 'ف' }), lines13);
  await Promise.all([go13(pg), go13(dev2.pg)]);
  ok(await num(P[13].id, 'haleb') === 16, 'rebuild متزامن من جهازين بهدف 16 (من 10) ⇒ الرصيد 16 لا 22 (التطبيق يجب أن يكون مطلقاً لا فرقاً مضاعفاً)', { haleb: await num(P[13].id, 'haleb') });
  await dev2.browser.close();
  // ⑭ rebuild (نقل من فرع) والفرع الآخر لا يكفي ⇒ لا بضاعة من لا شيء
  await H.call('/rest/v1/products?id=eq.' + P[14].id, { haleb: 1, daraa: 2 }, 'PATCH');
  const r14 = await pg.evaluate(id => GMTStock.rebuild({ branch: { key: 'daraa', name: 'درعا' }, other: { key: 'haleb', name: 'حلب' }, mode: 'move', lines: [{ product_id: id, name: 'p14', after: 12 }], by: 'ف' }), P[14].id);
  const row14 = await prodRow(P[14].id);
  ok(r14.failed.length === 1 && row14.daraa === 2 && row14.haleb === 1, 'rebuild زيادة 10 في درعا من حلب وفيها 1 ⇒ يفشل البند: درعا 2 وحلب 1 (لا خلق بضاعة)', { r14, row: [row14.haleb, row14.daraa] });
  // ⑮ splitFailed بمعرّفات وهميّة ⇒ لا رأس يتيم
  const n15 = (await transfers()).length;
  const [h15] = await H.call('/rest/v1/branch_stock_transfers', [{ transfer_number: 'TRF-9SPL', from_branch: 'haleb', to_branch: 'daraa', from_branch_name: 'حلب', to_branch_name: 'درعا', status: 'pending', created_by: 'x', created_at: new Date().toISOString() }]);
  const sp = await pg.evaluate(id => GMTStock.splitFailed({ transferId: id, itemIds: ['999991', '999992'], by: 'ف' }), h15.id);
  ok(!sp.ok && (await transfers()).length === n15 + 1, 'splitFailed ببنود غير موجودة ⇒ فشل ولا تبقى فاتورة جديدة فارغة', { sp, extra: (await transfers()).length - n15 - 1 });
  const bad = (await dump()).products.filter(p => !(Number(p.haleb) >= 0) || !(Number(p.daraa) >= 0));
  ok(!bad.length, 'لا رصيد سالب ولا NaN في أيّ منتج بعد كلّ الحالات', bad.map(p => [p.name, p.haleb, p.daraa]));
  const real = errs.filter(e => !/favicon|الدالة (add|deduct)_branch_stock مفقودة|Failed to load resource|status of (400|404|406|409|503)|ERR_CONNECTION/.test(e));
  ok(!real.length, 'لا أخطاء JS غير متوقَّعة', real.slice(0, 3));
  await browser.close();
  R.done();
})().catch(e => { console.error(e); process.exit(2); });
