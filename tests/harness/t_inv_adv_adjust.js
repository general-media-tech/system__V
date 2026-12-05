// (INV-F13) اختبارات عدائية: «تعديل الكميات / فاتورة التسوية» (invQtyAdjust · inventory.html) فوق GMTStock.rebuild.
// المدخلات الفاسدة (سالب · صفر · نصّ · ضخم · «12abc» · «1e5») · بلا تغيير · فرعان معاً · إلغاء عند التأكيد/الكلمة السيادية · السبب · جهازان معاً.
const { H, mkRunner, sleep, dump, prodRow, transfers, items, resetBase, mkProducts } = require('./_inv_adv_lib.js');
const R = mkRunner('t_inv_adv_adjust');
const ok = R.ok;
(async () => {
  await resetBase();
  const P = await mkProducts(24, { haleb: 6, daraa: 2 });
  const { browser, pg, errs } = await H.open('inventory.html', { init: H.ADMIN_INIT, w: 1366, h: 900, mobile: false, wait: 5500 });
  await pg.waitForFunction(() => !!window.GMTStock && typeof invQtyAdjust === 'function' && Array.isArray(allProducts) && allProducts.length >= 24, null, { timeout: 20000 });
  /* يشغّل invQtyAdjust بالمدقّق الحقيقيّ (submit) — النافذة تُحاكى فقط */
  const run = (page, pid, vals, o) => page.evaluate(async ([pid, vals, o]) => {
    o = o || {}; const seen = { errs: [], toasts: [], alerts: [], confirms: 0, auth: 0, form: 0 };
    window.showToast = (m) => { seen.toasts.push(String(m)); };
    GMTAsk.form = async (msg, opts) => { seen.form++; const x = Object.assign({}, ...opts.fields.map(f => ({ [f.k]: f.value })), vals);
      const r = opts.submit ? opts.submit(x) : { result: x }; if (r && r.error) { seen.errs.push(r.error); return null; } return r; };
    GMTAsk.confirm = async () => { seen.confirms++; return o.confirm !== false; };
    GMTAsk.alert = async (m) => { seen.alerts.push(String(m)); };
    window.GMTRole = Object.assign(window.GMTRole || {}, { requireAdmin: async () => true });
    GMTAuth.ask = async () => { seen.auth++; return o.auth !== false; };
    let res, thrown = null; try { res = await invQtyAdjust(pid); } catch (e) { thrown = String(e); }
    return { res, thrown, seen };
  }, [pid, vals, o]);
  const T0 = (await transfers()).length;
  const nT = async () => (await transfers()).length;

  // ① سالب
  let r = await run(pg, P[0].id, { haleb: '-3' });
  let row = await prodRow(P[0].id);
  ok(r.seen.errs.length === 1 && row.haleb === 6 && await nT() === T0, 'كمّية سالبة (−3) ⇒ يرفضها المدقّق · المخزون 6 · لا فاتورة', { errs: r.seen.errs, haleb: row.haleb });
  // ② نصّ غير رقمي
  r = await run(pg, P[1].id, { haleb: 'abc' });
  row = await prodRow(P[1].id);
  ok(r.seen.errs.length === 1 && row.haleb === 6 && await nT() === T0, 'نصّ غير رقمي «abc» ⇒ مرفوض · لا تغيير', { errs: r.seen.errs, haleb: row.haleb });
  // ③ خانة فارغة
  r = await run(pg, P[2].id, { haleb: '' });
  row = await prodRow(P[2].id);
  ok(r.seen.errs.length === 1 && row.haleb === 6 && await nT() === T0, 'خانة فارغة ⇒ مرفوضة (لا تُعتبر صفراً)', { errs: r.seen.errs, haleb: row.haleb });
  // ④ نصّ بذيلٍ رقميّ/علميّ لا يُقبل بصمت كرقمٍ آخر («12abc» ⇒ 12 · «1e5» ⇒ 1)
  r = await run(pg, P[3].id, { haleb: '12abc' });
  row = await prodRow(P[3].id);
  ok(row.haleb === 6 && await nT() === T0, 'مُدخَل «12abc» لا يُحفظ بصمت كـ12', { haleb: row.haleb, errs: r.seen.errs });
  r = await run(pg, P[4].id, { haleb: '1e5' });
  row = await prodRow(P[4].id);
  ok(row.haleb === 6 && await nT() === T0, 'مُدخَل «1e5» (مئة ألف) لا يُحفظ بصمت كـ1', { haleb: row.haleb, errs: r.seen.errs });
  // ⑤ كسر عشري لا يُقصّ بصمت
  r = await run(pg, P[5].id, { haleb: '2.9' });
  row = await prodRow(P[5].id);
  ok(row.haleb === 6 && await nT() === T0 || row.haleb === 2.9, 'كمّية عشريّة «2.9» لا تُقصّ بصمت إلى 2', { haleb: row.haleb, errs: r.seen.errs });
  // ⑥ رقمٌ ضخم
  r = await run(pg, P[6].id, { haleb: '99999999999999' });
  row = await prodRow(P[6].id);
  ok(row.haleb === 6 || row.haleb <= 2147483647, 'رقمٌ ضخم (١٠¹⁴) لا يُكتب كرصيدٍ فوق حدّ int4 (2147483647)', { haleb: row.haleb, errs: r.seen.errs, toasts: r.seen.toasts });
  // ⑦ صفر مسموح — يُصفّر الفرع بفاتورة خصم 6
  r = await run(pg, P[7].id, { haleb: '0', __why: 'قطعة تالفة' });
  row = await prodRow(P[7].id);
  let tr = (await transfers()).filter(t => t.from_branch === 'haleb' && /تسوية/.test((t.title || '') + (t.note || '')));
  ok(r.res && r.res.done === 1 && row.haleb === 0 && tr.length >= 1 && tr[tr.length - 1].status === 'received', 'صفر ⇒ مسموح: يُصفَّر الفرع بفاتورة خصم مستلَمة', { res: r.res, haleb: row.haleb });
  // ⑧ أرقام عربيّة ومسافات
  r = await run(pg, P[8].id, { haleb: ' ٧ ' });
  row = await prodRow(P[8].id);
  ok(row.haleb === 7, 'أرقام عربيّة ومسافات « ٧ » ⇒ 7', { haleb: row.haleb, errs: r.seen.errs });
  // ⑨ بلا تغيير ⇒ لا فاتورة ولا تأكيد
  const n9 = await nT();
  r = await run(pg, P[9].id, { haleb: '6', daraa: '2' });
  ok(r.res === undefined && await nT() === n9 && r.seen.confirms === 0 && r.seen.auth === 0, 'قيمة غير متغيّرة ⇒ لا فاتورة ولا نافذة تأكيد ولا كلمة سيادية', { confirms: r.seen.confirms });
  // ⑩ فرعان معاً ⇒ فاتورتان منفصلتان (واحدة لكلّ فرع) بأرقام مختلفة
  const n10 = await nT();
  r = await run(pg, P[10].id, { haleb: '9', daraa: '0', __why: 'جرد' });
  row = await prodRow(P[10].id);
  const t10 = (await transfers()).slice(n10);
  const up = t10.find(t => t.to_branch === 'haleb'), dn = t10.find(t => t.from_branch === 'daraa');
  ok(row.haleb === 9 && row.daraa === 0 && t10.length === 2 && up && dn && up.transfer_number !== dn.transfer_number && up.status === 'received' && dn.status === 'received',
     'فرعان معاً (حلب +3 · درعا −2) ⇒ فاتورتان مستلَمتان برقمين مختلفين', { row: [row.haleb, row.daraa], n: t10.length });
  const its = (await items()).filter(i => String(i.product_id) === String(P[10].id));
  ok(its.length === 2 && its.some(i => i.qty === 3 && /قبل 6 ⇐ بعد 9/.test(i.notes || '')) && its.some(i => i.qty === 2 && /قبل 2 ⇐ بعد 0/.test(i.notes || '')) && its.every(i => i.received_at), 'بنود الفاتورتين: +3 و−2 بقبل/بعد وكلّها مختومة «استُلمت»');
  // ⑪ إلغاء عند نافذة التأكيد
  const n11 = await nT();
  r = await run(pg, P[11].id, { haleb: '99', daraa: '77' }, { confirm: false });
  row = await prodRow(P[11].id);
  ok(row.haleb === 6 && row.daraa === 2 && await nT() === n11 && r.seen.auth === 0, 'إلغاء عند التأكيد ⇒ المخزون لم يُمسّ ولا فاتورة ولا طُلبت كلمة السرّ', { row: [row.haleb, row.daraa], auth: r.seen.auth });
  // ⑫ إلغاء عند الكلمة السيادية
  r = await run(pg, P[12].id, { haleb: '50' }, { auth: false });
  row = await prodRow(P[12].id);
  ok(row.haleb === 6 && await nT() === n11 && r.seen.auth === 1, 'رفض الكلمة السيادية ⇒ المخزون لم يُمسّ ولا فاتورة', { haleb: row.haleb, auth: r.seen.auth });
  ok(allProductsLocal(await pg.evaluate(id => { const p = allProducts.find(x => String(x.id) === String(id)); return p.haleb; }, P[12].id), 6), 'الجرد المعروض (محلّياً) لم يتغيّر بعد الإلغاء');
  // ⑬ السبب إلزاميّ؟ (المالك: «السبب مطلوب») — التصميم الحاليّ يكتب «اختياري»
  r = await run(pg, P[13].id, { haleb: '8', __why: '' });
  row = await prodRow(P[13].id);
  /* قرار (seq A1160 «أشياء سخيفة» · INV-F11): السبب **اختياري** بتعديل الكمّيات — الفاتورة نفسها هي السجلّ (قبل/بعد · مين · إيمتى) */
  ok(row.haleb === 8 && /فاتورة تسوية من الجرد/.test(((await transfers()).slice(-1)[0] || {}).note || ''), 'بلا سبب ⇒ الفاتورة بتنعمل وموسومة «فاتورة تسوية من الجرد» (السبب اختياري بقرار)', { haleb: row.haleb, note: ((await transfers()).slice(-1)[0] || {}).note });
  // ⑭ السبب المكتوب يصل إلى الفاتورة والتدقيق، ولا يكسر ترميزاً بأقواس/علامات
  const why = 'جرد "خاص" <b>تجربة</b> & نصّ';
  r = await run(pg, P[14].id, { haleb: '5', __why: why });
  const last = (await transfers()).slice(-1)[0];
  ok(last && (last.note || '').indexOf(why) >= 0, 'السبب بعلامات خاصّة يُحفظ حرفياً على الفاتورة', { note: last && last.note });
  // ⑮ منتجٌ غير موجود ⇒ لا استثناء ولا فاتورة
  const n15 = await nT();
  r = await run(pg, 'no-such-product', { haleb: '3' });
  ok(!r.thrown && r.res === undefined && await nT() === n15, 'منتجٌ غير موجود ⇒ عودة هادئة بلا فاتورة ولا استثناء', { thrown: r.thrown });
  // ⑯ ضغطتان معاً من الجهاز نفسه على الهدف نفسه ⇒ فاتورة واحدة والرصيد = الهدف (لا يتضاعف)
  const n16 = await nT();
  const [a, b] = await Promise.all([run(pg, P[15].id, { haleb: '9' }), run(pg, P[15].id, { haleb: '9' })]);
  row = await prodRow(P[15].id);
  ok(row.haleb === 9 && (await nT()) - n16 === 1, 'ضغطتان معاً على «اعتماد» لنفس الهدف 9 ⇒ الرصيد 9 (لا 12) وفاتورة واحدة', { haleb: row.haleb, invoices: (await nT()) - n16 });
  // ⑰ جهازان معاً (صفحتان) بهدفين مختلفين لنفس المنتج ⇒ الرصيد النهائيّ أحد الهدفين تماماً (مطلق لا تراكميّ)
  const dev2 = await H.open('inventory.html', { init: H.ADMIN_INIT, w: 1366, h: 900, mobile: false, wait: 5500 });
  await dev2.pg.waitForFunction(() => !!window.GMTStock && typeof invQtyAdjust === 'function' && Array.isArray(allProducts) && allProducts.length >= 24, null, { timeout: 20000 });
  await Promise.all([run(pg, P[16].id, { haleb: '9' }), run(dev2.pg, P[16].id, { haleb: '4' })]);
  row = await prodRow(P[16].id);
  ok(row.haleb === 9 || row.haleb === 4, 'جهازان معاً (هدف 9 وهدف 4 من رصيد 6) ⇒ النهاية أحد الهدفين تماماً وليس مجموعاً/ضعفاً', { haleb: row.haleb });
  await dev2.browser.close();
  // ⑱ بعد كلّ ما سبق: لا رصيد سالب ولا NaN في أيّ منتج
  const bad = (await dump()).products.filter(p => !(Number(p.haleb) >= 0) || !(Number(p.daraa) >= 0));
  ok(!bad.length, 'لا رصيد سالب ولا NaN في أيّ منتج بعد كلّ الحالات', bad.map(p => [p.name, p.haleb, p.daraa]));
  const real = errs.filter(e => !/favicon|Failed to load resource|status of (400|404|406|409)/.test(e));
  ok(!real.length, 'لا أخطاء JS غير متوقَّعة', real.slice(0, 3));
  await browser.close();
  R.done();
})().catch(e => { console.error(e); process.exit(2); });
function allProductsLocal(a, b) { return a === b; }
