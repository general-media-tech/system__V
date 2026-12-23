// (INV-F39c/F39d · المالك seq 2173–2183) مسار الاستلام كامل من الواجهة: جزئي بتحديد الأرقام ⇐ باقي ⇐ كامل · تكرار · فكّ الختم · رقم مكرّر/لمنتج ثاني · إضافة وحذف بعد الوصول
// + ظهور الأرقام بسطر الفاتورة وبنافذة التفاصيل وبالطباعة. كلّ الأرقام اصطناعية.
const H = require('./h.js'), OUT = process.env.GMT_OUT || '/tmp/gmt-out';
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); c ? pass++ : fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const ser = async () => (await H.call('/__dump', undefined, 'GET')).gmt_serials || [];
const live = a => a.filter(x => x.status !== 'void');
(async () => {
  await H.seed(); await H.call('/__opts', { transit_trigger: true });
  const [A, B, C, X] = await H.call('/rest/v1/products', [
    { name: 'كاميرا اختبار الاستلام', barcode: 'RF-A', price: 200, china: 3, haleb: 0, daraa: 0, serial_req: 'serial', cost_price: 100 },
    { name: 'درون اختبار', barcode: 'RF-B', price: 300, china: 1, haleb: 0, daraa: 0, category: 'الدرونات › درونات' },
    { name: 'حقيبة', barcode: 'RF-C', price: 5, china: 1, haleb: 0, daraa: 0 }, { name: 'منتج ثاني', barcode: 'RF-X', price: 5, haleb: 1 }]);
  const S = c => ({ code: c, kind: 'serial' });
  const items = [
    { id: A.id, name: A.name, barcode: 'RF-A', qty: 3, unit_price: 100, orig_unit_price: 100, serials: [S('RFA0001A'), S('RFA0002A'), S('RFA0003A')], missing: [{ k: 'كرتونة', n: 2 }] },
    { id: B.id, name: B.name, barcode: 'RF-B', qty: 1, unit_price: 200, orig_unit_price: 200, serials: [S('RFB0001B')], missing: [{ k: 'شاحن', n: 1 }], eur: { from_parcel: '11111111-1111-4111-8111-111111111111', rate: 1.1, total: 180 } },
    { id: C.id, name: C.name, barcode: 'RF-C', qty: 1, unit_price: 10, orig_unit_price: 10 }];
  await H.call('/rest/v1/gmt_eu_parcels', [{ id: '11111111-1111-4111-8111-111111111111', bought_at: '2026-11-05' }]);
  await H.call('/rest/v1/import_log', [
    { id: 971, inv_number: 'IMP-RF-1', inv_type: 'china', status: 'transit', supplier: 'م', inv_date: '2026-12-01', dest_branch: 'haleb', total_amount: 510, cost_shipping: 51, cash_payment: 0, transferred: false, items_snapshot: items },
    { id: 972, inv_number: 'PO-RF-2', inv_type: 'instant', status: 'transit', supplier: 'م', inv_date: '2026-12-03', dest_branch: 'daraa', total_amount: 90, cash_payment: 0, items_snapshot: [{ id: A.id, name: A.name, barcode: 'RF-A', qty: 1, unit_price: 90, orig_unit_price: 90, serials: [S('RFI0001I')] }] }]);
  const { browser, pg, errs } = await H.open('purchase.html', { init: H.ADMIN_INIT + ";try{localStorage.setItem('gmt_blind_recv','0')}catch(e){}", w: 1366, h: 900, mobile: false, wait: 7000 });
  try {
    await pg.evaluate(() => { window.__al = []; window.alert = m => window.__al.push(String(m)); window.__asks = []; GMTAsk.alert = async m => { window.__asks.push(m); }; GMTAsk.confirm = async m => { window.__asks.push(m); return true; }; window.__pick = null; GMTAsk.choose = async (m, o) => { window.__asks.push(m); return window.__pick; }; GMTAsk.form = async () => ({ fee: 0 }); });
    // ── العرض (F39c)
    await pg.evaluate(() => openInvFromList('971')); await sleep(900);
    let v = await pg.evaluate(() => ({ lines: [...document.querySelectorAll('#invPage [data-inv-serials]')].map(l => l.querySelectorAll('[data-ser-code]').length), btns: [...document.querySelectorAll('[data-ser-open]')].map(b => b.textContent.trim()), name: document.querySelector('#inv-items-tbl .inv-name').textContent.trim(), t: document.querySelector('#invPage [data-inv-serials="0"]').innerText }));
    ok(v.lines.join() === '3,1,0', 'سطر الفاتورة: الأرقام تحت اسم البند (٣ · ١ · بلا أرقام ⇒ فاضي) ' + v.lines);
    ok(/RFA0001A/.test(v.t) && /RFA0003A/.test(v.t) && /3\/3/.test(v.t), 'العدد وكلّ الأرقام ظاهرين: ' + v.t.replace(/\s+/g, ' ').slice(0, 90));
    ok(v.name === A.name, 'اسم البند القابل للتعديل نظيف (بلا نصّ الأرقام/اليورو): ' + v.name);
    ok(await pg.evaluate(() => [...document.querySelectorAll('#inv-items-tbl .inv-name')][1].textContent.trim()) === B.name, 'سطر اليورو كمان برّا الاسم (كان يتلوّث اسم المنتج عند الحفظ)');
    ok(v.btns.length === 2, 'زرّ «🔢 أرقام» للمفعَّل وللدرون حسب تصنيفه — والحقيبة لأ (' + v.btns.length + ')');
    await pg.screenshot({ path: OUT + '/ser_inv_1366.png' });
    await pg.evaluate(() => document.querySelector('#invPage [data-pi-open]').click()); await pg.waitForSelector('[data-pi-serials]', { timeout: 8000 });
    v = await pg.evaluate(() => ({ n: document.querySelectorAll('[data-pi-serials] a').length, vis: document.querySelector('[data-pi-serials]').getBoundingClientRect().height > 0, href: decodeURIComponent(document.querySelector('[data-pi-serials] a').getAttribute('href')) }));
    ok(v.n === 3 && v.vis && v.href === 'سجل_الأجهزة.html?q=RFA0001A', 'نافذة «ℹ️ تفاصيل»: ٣ أرقام مفتوحة وكلّ رقم رابط لبطاقته');
    await pg.screenshot({ path: OUT + '/ser_poitem_1366.png' });
    await pg.evaluate(() => { document.querySelector('#gmt-poitem [data-pi-x]').click(); doPrint(); }); await sleep(1500); await pg.emulateMedia({ media: 'print' });
    v = await pg.evaluate(() => { const d = document.getElementById('inv-print-iframe').contentDocument; return { n: d.querySelectorAll('[data-ser-code]').length, vis: [...d.querySelectorAll('[data-ser-code]')].every(e => e.getBoundingClientRect().height > 0), btn: [...d.querySelectorAll('[data-ser-open]')].filter(b => b.getBoundingClientRect().height > 0).length }; });
    ok(v.n === 4 && v.vis && v.btn === 0, 'الطباعة: الأرقام الأربعة ظاهرة والأزرار مخفية ' + JSON.stringify(v)); await pg.emulateMedia({ media: 'screen' });
    // ── استلام جزئي: ٢ من ٣ كاميرات + الدرون لدرعا
    const arrive = async () => { await pg.evaluate(() => markArrived('971')); await pg.waitForSelector('#gmt-arrival-ov #arr-go', { timeout: 15000 }); };
    await arrive();
    ok(await pg.evaluate(() => document.querySelectorAll('#arr-body [data-arr-code]').length) === 4, 'نافذة الوصول بتعرض الأرقام للمطابقة');
    await pg.evaluate(() => { const t = document.querySelectorAll('#arr-body tr'); t[0].querySelector('[data-mv]').value = 2; t[1].querySelector('[data-dest]').value = 'daraa'; });
    await pg.click('#arr-go'); await sleep(700);
    ok(await pg.evaluate(() => !!document.querySelector('#arr-go') && /أيّ أرقام وصلت/.test(window.__asks.join())) && !(await ser()).length, 'واصل ٢ والمحدَّد ٣ ⇒ بيسأل وما بيرحّل ولا بيخمّن');
    await pg.screenshot({ path: OUT + '/ser_arrive_1366.png' });
    await pg.evaluate(() => { document.querySelector('[data-arr-code="RFA0002A"]').checked = false; }); await pg.click('#arr-go'); await sleep(3500);
    let L = await ser(); const by = c => L.find(x => x.code === c && x.status !== 'void') || {};
    ok(L.length === 3 && !by('RFA0002A').code, 'جزئي ⇒ تسجّلت الأرقام المحدَّدة بس (' + L.map(x => x.code).join(' ') + ')');
    ok(by('RFA0001A').status === 'in_stock' && String(by('RFA0001A').purchase_invoice_id) === '971' && by('RFA0001A').purchase_ref === 'IMP-RF-1' && by('RFA0001A').branch_key === 'haleb', 'فاتورة الشراء والفرع صحّ');
    ok(Math.abs(Number(by('RFA0001A').purchase_cost) - 110) < 0.001 && Math.abs(Number(by('RFB0001B').purchase_cost) - 220) < 0.001, 'الكلفة = الواصلة بعد توزيع الشحن (١٠٠⇐١١٠ · ٢٠٠⇐٢٢٠): ' + by('RFA0001A').purchase_cost + ' · ' + by('RFB0001B').purchase_cost);
    ok(String(by('RFA0001A').purchased_at).slice(0, 10) === '2026-12-01' && String(by('RFB0001B').purchased_at).slice(0, 10) === '2026-11-05', 'تاريخ الشراء = تاريخ الفاتورة · وللطرد الأوروبي تاريخ شرائه الفعلي');
    ok(by('RFB0001B').branch_key === 'daraa', 'الدرون بفرع وجهته الفعلية (درعا) مو الافتراضي');
    ok(/شاحن/.test(by('RFB0001B').missing || '') && !by('RFA0001A').missing, 'نقص أكيد (١ من ١) انتقل للقطعة · «كرتونتين من ٣» ما انخمّن لأيّ قطعة');
    let D = await H.call('/__dump', undefined, 'GET');
    ok(D.import_log.find(x => x.id === 971).transferred === false && Number(D.products.find(p => p.id === A.id).haleb) === 2, 'الفاتورة بقيت مفتوحة والمخزون ٢');
    // ── الباقي
    await arrive();
    v = await pg.evaluate(() => ({ codes: [...document.querySelectorAll('#arr-body [data-arr-code]')].map(c => c.dataset.arrCode).join(), t: document.querySelector('#arr-body [data-arr-ser]').innerText }));
    ok(v.codes === 'RFA0002A' && /2 رقم مسجَّل/.test(v.t), 'الاستلام الثاني: الرقم الباقي بس · «' + v.t.split('\n')[0] + '»');
    await pg.click('#arr-go'); await sleep(3500); L = await ser(); D = await H.call('/__dump', undefined, 'GET');
    ok(L.length === 4 && D.import_log.find(x => x.id === 971).transferred === true, 'الباقي وصل ⇒ ٤ أرقام والفاتورة انختمت');
    // ── تكرار / فكّ ختم
    await pg.evaluate(async () => { GMTAuth.gate = async () => true; GMTAsk.prompt = async () => 'اختبار'; await unsealTransfer('971'); }); await sleep(500);
    await pg.evaluate(() => markArrived('971')); await sleep(2500);
    ok((await ser()).length === 4 && Number((await H.call('/__dump', undefined, 'GET')).products.find(p => p.id === A.id).haleb) === 3, 'فكّ الختم ثمّ إعادة الوصول ⇒ بلا أرقام ولا مخزون مكرّر');
    // ── بعد الوصول: شيل رقم وحطّ غيره
    const edit = async (id, idx, del, add) => { await pg.evaluate(i => openInvFromList(i), id); await sleep(700); await pg.evaluate(i => openSerials(i), idx); await sleep(300);
      return pg.evaluate(async ({ del, add }) => { const w = document.getElementById('gmt-serial-entry'), out = []; for (const d of del) { const r = [...w.querySelectorAll('[data-se-del]')].find(b => b.parentElement.innerText.includes(d)); r.click(); } for (const a of add) { const i = w.querySelector('[data-se-in]'); i.value = a; i.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); await new Promise(r => setTimeout(r, 450)); out.push(w.querySelector('[data-se-msg]').textContent); } w.querySelector('[data-se-ok]').click(); await new Promise(r => setTimeout(r, 2500)); return out; }, { del, add }); };
    { const mm = await edit('971', 0, ['RFA0003A'], ['RFA0009A']); if (process.env.DBG) console.log(mm, await pg.evaluate(() => (document.querySelector('#gmt-serial-entry [data-se-msg]') || {}).textContent)); } L = await ser();
    ok((L.find(x => x.code === 'RFA0003A') || {}).status === 'void' && by('RFA0009A').status === 'in_stock' && by('RFA0009A').branch_key === 'haleb' && Math.abs(by('RFA0009A').purchase_cost - 110) < 0.001, 'تعديل بعد الوصول: القديم «ملغى» (بلا حذف) والجديد تسجّل فوراً بكلفته وفرعه');
    ok(await pg.evaluate(() => /RFA0009A/.test(document.querySelector('#invPage [data-inv-serials="0"]').innerText)), 'سطر الفاتورة تحدّث بالرقم الجديد');
    // ── رقم مكرّر / لمنتج ثاني / أثر رجعي
    await H.call('/rest/v1/gmt_serials', [{ code: 'RFX0001X', kind: 'serial', product_id: X.id, product_name: X.name, status: 'in_stock', history: [] }, { code: 'RFA0010A', kind: 'serial', product_id: A.id, product_name: A.name, status: 'in_stock', branch_key: 'haleb', history: [{ ev: 'registered' }] }]);
    let m = await edit('971', 0, ['RFA0009A'], ['RFX0001X', 'RFA0001A', 'RFB0001B', 'RFA0010A']);
    ok(/لمنتج (ثاني|آخر)/.test(m[0]) && /مكرّر/.test(m[1]) && /ببند ثاني/.test(m[2]), 'رقم لمنتج ثاني · مكرّر بالبند · موجود ببند ثاني ⇒ كلّهم مرفوضين');
    L = await ser(); ok(live(L).filter(x => x.code === 'RFA0010A').length === 1 && String(by('RFA0010A').purchase_invoice_id) === '971' && Math.abs(by('RFA0010A').purchase_cost - 110) < 0.001 && by('RFA0010A').history.length === 2, 'رقم مسجَّل قبل (أثر رجعي) ⇒ انربط بفاتورته وكلفته بلا سجلّ مكرّر');
    ok(new Set(live(L).map(x => x.code)).size === live(L).length, 'ولا رقم فعّال مكرّر بالسجلّ (' + live(L).length + ')');
    // ── شراء فوري «لسّا ما استلمت» ⇒ 📦 استلمت
    await pg.evaluate(async () => { window.__pick = 'now'; await receivePendingInstant('972'); }); await sleep(2500); L = await ser();
    ok(by('RFI0001I').branch_key === 'daraa' && Number(by('RFI0001I').purchase_cost) === 90 && String(by('RFI0001I').purchased_at).slice(0, 10) === '2026-12-03', '«📦 استلمت» للشراء الفوري ⇒ الرقم تسجّل بفرعه وكلفته وتاريخه');
    // ── تعارض وقت الاستلام ⇒ منتجه بس بيوقف، والباقي بيتسجّل
    v = await pg.evaluate(async ({ a, b, x }) => { const r = await GMTSerialReceive.forInvoice({ id: 973, inv_number: 'IMP-RF-3', inv_type: 'china', dest_branch: 'haleb', inv_date: '2026-12-05', items_snapshot: [{ id: a, name: 'A', qty: 1, unit_price: 5, serials: ['RFX0001X'] }, { id: b, name: 'B', qty: 1, unit_price: 7, serials: ['RFB0077B'] }] }, {}); return { i: r.inserted, c: r.conflicts.map(z => z.why).join(), s: GMTSerialReceive.sayOf(r) }; }, { a: A.id, b: B.id });
    ok(v.i === 1 && v.c === 'other_product' && v.s.bad && /RFX0001X/.test(v.s.text), 'تعارض بمنتج ما بيوقف تسجيل غيره وبينذكر الرقم: ' + v.s.text.slice(0, 110));
    ok(errs.filter(e => !/favicon|ERR_|Failed to load resource/i.test(e)).length === 0, 'بلا أخطاء JS ' + errs.filter(e => !/favicon|ERR_|Failed to load resource/i.test(e)).slice(0, 2));
  } finally { await browser.close(); }
  // موبايل
  { const { browser, pg } = await H.open('purchase.html', { init: H.ADMIN_INIT, w: 390, h: 844, wait: 6500 }); await pg.evaluate(() => openInvFromList('971')); await sleep(900); await pg.evaluate(() => document.querySelector('#invPage [data-inv-serials="0"]').scrollIntoView({ block: 'center' })); await sleep(200); await pg.screenshot({ path: OUT + '/ser_inv_390.png' });
    await pg.evaluate(() => document.querySelector('#invPage [data-pi-open]').click()); await pg.waitForSelector('[data-pi-serials]'); await sleep(200); await pg.screenshot({ path: OUT + '/ser_poitem_390.png' });
    ok(await pg.evaluate(() => { const r = document.querySelector('[data-pi-serials]').getBoundingClientRect(); return r.left >= 0 && r.right <= 391; }), 'موبايل: الأرقام ضمن الشاشة'); await browser.close(); }
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('✘ ' + e.stack); process.exit(1); });
