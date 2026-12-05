// (SH-F12 · seq 1138 «كتابة مزدوجة على gmt_orders#296 خلال ثانيتين» · seq 1099 «HTTP 409 قيمة مكرّرة gmt_expenses»)
//  قبول: «جهازان بنفس الكتابة ⇒ واحدة تنجح»
//  ① جهازين بيأكّدوا «تم التحصيل» لنفس الأوردر ⇐ واحد بس · التحصيل للصندوق مرّة وحدة · التاني بيشوف السبب
//  ② تعديل الطلب: جهاز تاني غيّر حقل ما لمسته ⇐ الاتنين بينحفظوا (دمج) · غيّر نفس الحقل ⇐ ما منكتب فوقه
//  ③ إنشاء بمفتاح ثابت مرّتين / ردّ ضاع ⇐ صفّ واحد ونتيجة ناجحة (مو «خطأ حرج 409»)
//  ④ تعديل شرطيّ بالطابور (بلا نت) وصل بعد ما جهاز تاني غيّر ⇐ ما كتب فوقه وضلّ ظاهر «تعارض» — لا ضياع صامت
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const get = async (t, q) => (await fetch(H.M + '/rest/v1/' + t + '?' + q)).json();
const noise = e => /favicon|404|400|406|409|503|Failed to load|Failed to fetch|net::ERR/.test(e);
(async () => {
  await H.seed();
  await H.call('/__opts', { touch_updated: ['gmt_orders'], pk_unique: ['gmt_expenses'] });
  const T0 = '2026-12-01T10:00:00.000000+00:00';
  const [oC, oE, oX] = await H.call('/rest/v1/gmt_orders', [
    { name: 'سباق تحصيل', phone: '0933000801', product: 'كاميرا', qty: 1, price: 40, status: 'delivered', branch: 'حلب', address: 'دمشق', shipping_company: 'المفتي', updated_at: T0 },
    { name: 'سباق تعديل', phone: '0933000802', product: 'عدسة', qty: 1, price: 30, status: 'pending', branch: 'حلب', address: 'حمص', notes: 'قديم', updated_at: T0 },
    { name: 'سباق تصادم', phone: '0933000803', product: 'حامل', qty: 1, price: 20, status: 'pending', branch: 'حلب', address: 'حماة', notes: '', updated_at: T0 }]);
  const A = await H.open('orders.html', { init: H.ADMIN_INIT, w: 390, mobile: true, wait: 5000 });
  const B = await H.open('orders.html', { init: H.ADMIN_INIT, w: 390, mobile: true, wait: 5000 });
  const prep = pg => pg.evaluate(() => { window.__cash = 0; window.addCollectionToBranchCashbox = async () => { window.__cash++; };
    window.__toasts = []; const t0 = window.showToast; window.showToast = (m, k) => { window.__toasts.push(String(m)); try { t0 && t0(m, k); } catch (_) {} }; });
  await prep(A.pg); await prep(B.pg);

  /* ① التحصيل من جهازين */
  const conf = (pg, id) => pg.evaluate(id => { requestConfirm(id, 'completed'); return executeConfirm(); }, id);
  await conf(A.pg, oC.id); await sleep(600);
  await conf(B.pg, oC.id); await sleep(900);
  const cA = await A.pg.evaluate(() => window.__cash), cB = await B.pg.evaluate(() => window.__cash);
  const tB = await B.pg.evaluate(() => window.__toasts.join(' | '));
  const sB = await B.pg.evaluate(id => (orders.find(o => String(o.id) === String(id)) || {}).status, oC.id);
  const [rowC] = await get('gmt_orders', 'id=eq.' + oC.id);
  ok(rowC.status === 'completed' && cA === 1 && cB === 0, '① التحصيل نجح من جهاز واحد بس ⇐ الصندوق انضافلو مرّة وحدة: ' + JSON.stringify({ status: rowC.status, cA, cB }));
  ok(/سبقك جهاز تاني/.test(tB) && sB === 'completed', '① الجهاز التاني شاف السبب وتحدّثت نسختو للحالة الجديدة: ' + JSON.stringify({ tB: tB.slice(0, 120), sB }));

  /* ② تعديل: جهاز A فاتح التعديل · جهاز B غيّر الملاحظات ⇐ A بيغيّر العنوان بس ⇐ الاتنين محفوظين */
  const openEdit = (pg, id) => pg.evaluate(id => openEditModal(id), id);
  const submit = pg => pg.evaluate(() => { const f = document.getElementById('formEdit'); f.requestSubmit ? f.requestSubmit() : f.onsubmit({ preventDefault() {} }); });
  await openEdit(A.pg, oE.id); await sleep(700);
  await B.pg.evaluate(id => sbUpdateOrThrow(id, { notes: 'ملاحظة من الجهاز التاني' }), oE.id); await sleep(300);
  await A.pg.evaluate(() => { const a = document.getElementById('edit-addr'); a.value = 'حمص — الوعر'; a.dispatchEvent(new Event('input', { bubbles: true })); });
  await submit(A.pg); await sleep(2200);
  const [rowE] = await get('gmt_orders', 'id=eq.' + oE.id);
  ok(rowE.address === 'حمص — الوعر' && rowE.notes === 'ملاحظة من الجهاز التاني', '② دمج: تعديل العنوان انحفظ وملاحظة الجهاز التاني ما انمسحت: ' + JSON.stringify({ a: rowE.address, n: rowE.notes }));

  /* ② تصادم: الاتنين غيّروا العنوان لقيمتين مختلفتين ⇐ اللي سبق بيضلّ · التاني بيشوف اسم الحقل */
  await openEdit(A.pg, oX.id); await sleep(700);
  await B.pg.evaluate(id => sbUpdateOrThrow(id, { address: 'حماة — B' }), oX.id); await sleep(300);
  await A.pg.evaluate(() => { window.__toasts = []; const a = document.getElementById('edit-addr'); a.value = 'حماة — A'; a.dispatchEvent(new Event('input', { bubbles: true })); });
  await submit(A.pg); await sleep(2200);
  const [rowX] = await get('gmt_orders', 'id=eq.' + oX.id);
  const tA = await A.pg.evaluate(() => window.__toasts.join(' | '));
  ok(rowX.address === 'حماة — B' && /سبقك جهاز تاني/.test(tA) && /العنوان/.test(tA), '② تصادم بنفس الحقل ⇐ ما كتبنا فوق تعديل الجهاز التاني وقلنا أيّ حقل: ' + JSON.stringify({ a: rowX.address, t: tA.slice(0, 140) }));

  /* ③ إنشاء بمفتاح ثابت مرّتين ⇐ صفّ واحد · التانية «موجود» ناجحة */
  const w3 = await A.pg.evaluate(async () => {
    const o = { base: SUPA_URL, headers: SB_HEADERS, table: 'gmt_expenses', row: { id: 'PO:race-1', amount: 5, branch_key: 'haleb', note: 'سباق' } };
    const r1 = await GMTApi.write(o), r2 = await GMTApi.write(o); return { r1: r1.ok, r2: r2.ok, dup: r2.dup };
  });
  let ex = await get('gmt_expenses', 'id=eq.PO:race-1');
  ok(w3.r1 && w3.r2 && w3.dup && ex.length === 1, '③ نفس الإنشاء مرّتين ⇐ صفّ واحد والتانية «موجود مسبقاً» ناجحة: ' + JSON.stringify(Object.assign(w3, { rows: ex.length })));
  /* ③ معرّف تصادف مع سجلّ تاني مختلف ⇐ مو «نجاح» — خطأ صريح والسجلّ الأصلي ما تغيّر */
  const w5 = await A.pg.evaluate(async () => (await GMTApi.write({ base: SUPA_URL, headers: SB_HEADERS, table: 'gmt_expenses', row: { id: 'PO:race-1', amount: 999, branch_key: 'haleb', note: 'غير' } })).ok);
  ex = await get('gmt_expenses', 'id=eq.PO:race-1');
  ok(w5 === false && ex.length === 1 && Number(ex[0].amount) === 5, '③ نفس المعرّف بمحتوى مختلف ⇐ خطأ صريح (مو نجاح كاذب) والأصل ما تغيّر: ' + JSON.stringify({ w5, amount: ex[0] && ex[0].amount }));
  /* ③ الردّ ضاع (انقطاع بعد ما وصل الإنشاء) ⇐ الطابور بيعيد ⇐ 409 = نجاح · لا صفّين ولا «لم تُرسل» */
  await H.call('/__opts', { drop_reply: ['gmt_expenses'] });
  const w4 = await A.pg.evaluate(async () => {
    const r = await GMTApi.write({ base: SUPA_URL, headers: SB_HEADERS, table: 'gmt_expenses', row: { id: 'PO:race-2', amount: 7, branch_key: 'haleb', note: 'ردّ ضايع' } });
    await GMTSync.flush(); const s = await GMTSync.status(); return { ok: r.ok, failed: s.failed, pending: s.pending };
  });
  ex = await get('gmt_expenses', 'id=eq.PO:race-2');
  ok(w4.ok && ex.length === 1 && w4.failed === 0 && w4.pending === 0, '③ الردّ ضاع وانعاد الإرسال ⇐ صفّ واحد والطابور فاضي بلا فشل: ' + JSON.stringify(Object.assign(w4, { rows: ex.length })));

  /* ④ تعديل شرطيّ بلا نت ⇐ بالطابور · جهاز تاني غيّر ⇐ لمّا رجع النت ما كتب فوقه وضلّ ظاهر «تعارض» */
  const [oQ] = await H.call('/rest/v1/gmt_orders', [{ name: 'طابور', phone: '0933000804', product: 'شاحن', qty: 1, price: 9, status: 'pending', branch: 'حلب', address: 'حلب', updated_at: T0 }]);
  await A.ctx.setOffline(true);
  const q1 = await A.pg.evaluate(async id => { const r = await GMTApi.write({ base: SUPA_URL, headers: SB_HEADERS, table: 'gmt_orders', id, patch: { address: 'من الطابور' }, ifUpdatedAt: '2026-12-01T10:00:00.000000+00:00' }); return r; }, oQ.id);
  await H.call('/rest/v1/gmt_orders?id=eq.' + oQ.id, { address: 'من جهاز تاني' }, 'PATCH');
  await A.ctx.setOffline(false);
  const q2 = await A.pg.evaluate(async () => { await GMTSync.flush(); const s = await GMTSync.status(); const d = s.items.find(x => x.dead); return { failed: s.failed, err: d && d.lastError }; });
  const [rowQ] = await get('gmt_orders', 'id=eq.' + oQ.id);
  ok(q1.ok && q1.queued && rowQ.address === 'من جهاز تاني' && q2.failed === 1 && /سبقك جهاز تاني/.test(q2.err || ''), '④ الطابور ما كتب فوق جهاز تاني والعمليّة ضلّت ظاهرة «تعارض»: ' + JSON.stringify({ q1: q1.queued, a: rowQ.address, q2 }));
  await A.pg.evaluate(() => GMTSync.clearFailed());

  const real = [...A.errs, ...B.errs].filter(e => !noise(e));
  ok(!real.length, 'لا أخطاء JS: ' + JSON.stringify(real.slice(0, 3)));
  await A.browser.close(); await B.browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
