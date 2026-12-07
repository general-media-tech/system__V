// (ORD-F31 · المالك seq A1383) «بالنسبه للاوردرات القادمه خلاص انا بكفي ارفع له صوره الايصال هو حاله بيقرا المعلومات بيسجلك اوردر»
//  ① صورة إيصال (رقم من الباركود) + الشركة بتعرف المرسل ومكتب الوجهة ⇐ بتنسجّل لحالها بلا فورم: المرسل · فرعنا · مكتبه بالملاحظة · حالة الشركة
//  ② مكتب الوجهة مو فرع عنّا ⇐ ما بتنسجّل لحالها ⇐ الفورم معبّى بالمرسل (بتكمّل الفرع بس)
//  ③ رقم تقديري (OCR مو باركود) ⇐ أبداً ما بتنسجّل لحالها · ④ نفس الرقم مرّة تانية ⇐ ما بتتكرّر · ⑤ ✏️ تعديل السبب ⇐ بس اللي تغيّر + سجلّ قبل/بعد
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const get = async (t, q) => (await fetch(H.M + '/rest/v1/' + t + '?' + q)).json();
(async () => {
  await H.seed();
  const { browser, pg, errs } = await H.open('orders.html', { init: H.ADMIN_INIT, w: 390, h: 900, wait: 10000 });
  await pg.evaluate(() => { window.__forms = []; window.__ans = []; window.__toasts = [];
    GMTAsk.form = async (m, o) => { window.__forms.push({ m, f: o.fields.map(x => [x.k, x.value]) }); const v = window.__ans.shift(); if (!v) return null; if (o.submit) { const r = o.submit(v); if (r !== true) return null; } return v; };
    /* (ORD-F32) «شحنة جاية إلي» صارت نافذة لحالها (GMTInbound.ui.free) */
    GMTInbound.ui.free = async (o) => { window.__forms.push({ m: o.msg, f: Object.entries(o.values || {}) }); const v = window.__ans.shift(); if (!v) return null; if (o.submit) { const r = o.submit(v); if (r !== true) return null; } return v; };
    GMTAsk.choose = async () => window.__choose;
    const st = window.showToast; window.showToast = (m, k) => { window.__toasts.push(m); try { st && st(m, k); } catch (_) {} };
    window.__read = {}; GMTReceipt.readMufti = async () => window.__read;
    window.__live = {}; GMTMuftiLive.fetch = async (nums) => { const o = {}; nums.forEach(n => { n = n && typeof n === 'object' ? n.n : n;   /* (A1392) {n, phone4} */ if (window.__live[n]) o[n] = window.__live[n]; }); return o; };
    window.__file = new File([new Uint8Array([1, 2, 3])], 'r.jpg', { type: 'image/jpeg' }); });
  await pg.evaluate(() => switchTab('inbound')); await sleep(1200);
  /* ① كلّ شي واضح */
  await pg.evaluate(async () => { window.__read = { tracking: { status: 'barcode', number: '53339169401482' } };
    window.__live['53339169401482'] = { found: true, level: 2, status: 'بالطريق', sender: { desc: 'أبو سامر', info: 'دمشق-البرامكة' }, receiver: { desc: 'الشركة', info: 'حلب-الفرقان' } };
    window.__forms = []; await GMTInbound.addFree(window.__file); });
  await sleep(800);
  let rows = await get('gmt_shipments', 'tracking_number=eq.53339169401482');
  const f1 = await pg.evaluate(() => window.__forms.length), t1 = await pg.evaluate(() => window.__toasts.slice(-1)[0] || '');
  ok(rows.length === 1 && f1 === 0 && rows[0].sender_name === 'أبو سامر' && rows[0].dest_branch === 'haleb' && /دمشق-البرامكة/.test(rows[0].note || '') && rows[0].reason === 'sent' && rows[0].ref_type === 'inbound',
    '① صورة واضحة ⇐ انسجّلت لحالها بلا فورم: ' + JSON.stringify(rows[0] && { s: rows[0].sender_name, b: rows[0].dest_branch, n: rows[0].note, forms: f1 }));
  ok(rows[0] && rows[0].carrier_live && rows[0].carrier_live.status === 'بالطريق' && rows[0].doc_path !== undefined && /سجّلتها لحالها/.test(t1) && /تعديل/.test(t1), '① حالة الشركة محفوظة من أوّل لحظة + إشعار «سجّلتها لحالها … ✏️ تعديل»: ' + t1);
  /* ② الوجهة مو فرع عنّا */
  await pg.evaluate(async () => { window.__read = { tracking: { status: 'match', number: '700100' } };
    window.__live['700100'] = { found: true, level: 1, status: 'تم الاستلام', sender: { desc: 'محلّ النور', info: 'حمص-المركز' }, receiver: { info: 'مكتب طرطوس' } };
    window.__forms = []; await GMTInbound.addFree(window.__file); });
  await sleep(500);
  const fm2 = await pg.evaluate(() => window.__forms[0] || null);
  rows = await get('gmt_shipments', 'tracking_number=eq.700100');
  const sv = fm2 && (fm2.f.find(x => x[0] === 'sender_name') || [])[1];
  ok(fm2 && !rows.length && sv === 'محلّ النور' && /محلّ النور/.test(fm2.m), '② الوجهة مو فرع عنّا ⇐ الفورم معبّى بالمرسل (ما انسجّلت لحالها): ' + JSON.stringify(fm2 && fm2.m));
  /* ③ رقم تقديري */
  await pg.evaluate(async () => { window.__read = { tracking: { status: 'printed', number: '700200' } };
    window.__live['700200'] = { found: true, sender: { desc: 'حدا', info: 'دمشق' }, receiver: { info: 'حلب' } };
    window.__forms = []; await GMTInbound.addFree(window.__file); });
  await sleep(500);
  rows = await get('gmt_shipments', 'tracking_number=eq.700200');
  ok(!rows.length && await pg.evaluate(() => window.__forms.length === 1), '③ رقم من قراءة النصّ (مو باركود) ⇐ ما بتنسجّل لحالها — الفورم للتأكيد');
  /* ④ نفس الرقم */
  await pg.evaluate(async () => { window.__read = { tracking: { status: 'barcode', number: '53339169401482' } }; window.__forms = []; await GMTInbound.addFree(window.__file); });
  await sleep(500);
  rows = await get('gmt_shipments', 'tracking_number=eq.53339169401482');
  ok(rows.length === 1, '④ نفس الإيصال مرّة تانية ⇐ ما بتتكرّر: ' + rows.length);
  /* ⑤ تعديل */
  const id = rows[0].id;
  await pg.evaluate(async (id) => { window.__ans.push({ reason: 'ret', sender_name: 'أبو سامر', sender_phone: '', dest_branch: 'haleb', link_ref: '', note: 'من مكتب دمشق-البرامكة' }); await GMTInbound.editFree(id); }, id);
  await sleep(600);
  const r5 = (await get('gmt_shipments', 'id=eq.' + id))[0];
  const au = (await get('gmt_audit', 'action=eq.inbound_edit')).slice(-1)[0] || {};
  ok(r5.reason === 'ret' && r5.sender_name === 'أبو سامر' && /"reason":"sent"/.test(au.old_value || '') && /"reason":"ret"/.test(au.new_value || '') && !/sender_name/.test(au.new_value || ''),
    '⑤ ✏️ تعديل السبب ⇐ بس هو تغيّر + سجلّ قبل/بعد: ' + JSON.stringify({ o: au.old_value, n: au.new_value }));
  const menu = await pg.evaluate(() => /editFree|'edit'/.test(String(GMTInbound.editFree)) );
  const real = errs.filter(e => !/favicon|404|400|406|503|Failed to load/.test(e));
  ok(!real.length, 'لا أخطاء JS: ' + JSON.stringify(real.slice(0, 2)));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
