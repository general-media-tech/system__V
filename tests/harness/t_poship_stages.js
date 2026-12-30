// (PUR-D12 · seq A1336) مراحل شحنة الصين بكلام المالك: «انطلبت دفعنا أوّل دفعة ⇐ جاهزة للإرسال معناها دفعنا حقّها ⇐ دخلت المستودع ⇐ تحمّلت ⇐ انشحنت ⇐ وصلت لسوريا ⇐ بالتخليص ⇐ دخلت مستودعنا معناها دفعنا أجور الشحن والجمارك»
// + لصق إشعار الشاحن (واتس) ⇐ الحقول · أجور الشحن المتوقّعة = م³ × سعر المتر · المرحلة بتفتح نافذة الدفع (ما في تعليم صامت)
const H = require('./h.js');
const PS = require('../../gmt-poship.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
/* إشعار تجريبي بنفس صيغة إشعارات الشاحن (أرقام وهميّة) */
const NOTICE = '*إشعار بتحميل الشحنة من مستودعاتنا في الصين واصل مستودع بحلب 🚢*\n*رقم الرحلة : 6LCL-T100*\nبيانات الشحنة:\n       تاريخ دخول المستودع : 2026-10-01\nتاريخ التحميل :2026-10-03\n•\tنوع البضاعة: Softbox / Stand\n        عدد الطرود: 12 طرد\n•\tالحجم المبدئي :  2.5  مترمكعب\n•\tالوزن المبدئي :  300.5 كغ\nرقم الاكسبريس : TESTEXP123\n•\tأجور الشحن:  200 $ على المتر المكعب اجور شحن فقط غير متضمن الرسوم الجمركية\n1.\tمتوسط مدة الشحن 45 يوماً من تاريخ مغادرة السفينة';
const PARTIAL = '*اعلام تحميل بحري جزئي في مستودعاتنا في الصين غوانزو 🚢*\n*رقم الرحلة : 6LCL-T200*\nتاريخ دخول المستودع : 2026-11-20\nعدد الطرود: 40  طرد \n•\tالحجم المبدئي:  4  مترمكعب\n•\tالوزن المبدئي : \t500 كغ\n•\tأجور الشحن : 210 $ على المتر المكعب\n1.\tمتوسط مدة الشحن 50 يوماً';
(async () => {
  /* ١) صافي */
  ok(PS.FLOW.join() === 'booked,warehouse,loaded,transit,syria,customs,arrived', 'المراحل بالترتيب: محجوزة ⇐ بمستودع الشاحن ⇐ تحمّلت ⇐ انشحنت ⇐ وصلت سوريا ⇐ بالتخليص ⇐ دخلت مستودعنا');
  ok(['warehouse', 'loaded', 'syria'].every(k => PS.STATUS[k]) && /مستودعنا/.test(PS.STATUS.arrived[0]) && /انشحنت/.test(PS.STATUS.transit[0]) && /التخليص/.test(PS.STATUS.customs[0]), 'أسماء المراحل بكلام المالك');
  const N = PS.parseNotice(NOTICE);
  ok(N.ok && N.tracking === '6LCL-T100' && N.warehouse === '2026-10-01' && N.loaded === '2026-10-03' && N.cartons === 12 && N.cbm === 2.5 && N.kg === 300.5 && N.express_no === 'TESTEXP123' && N.rate_cbm === 200 && N.days === 45 && N.mode === 'sea', 'قراءة الإشعار: الرحلة · المستودع · التحميل · الطرود · الحجم · الوزن · الاكسبريس · سعر المتر · المدّة');
  const N2 = PS.parseNotice(PARTIAL);
  ok(N2.ok && N2.tracking === '6LCL-T200' && N2.cartons === 40 && N2.cbm === 4 && N2.kg === 500 && N2.rate_cbm === 210 && N2.partial && N2.isLoad && !N2.loaded, 'إشعار تحميل جزئي بلا تاريخ تحميل ⇐ «تحمّلت» (جزئي)');
  ok(!PS.parseNotice('مرحبا كيفك').ok, 'نصّ عادي ⇐ ما في بيانات');
  ok(PS.expected({ cbm: 2.5, rate_cbm: 200 }) === 500 && PS.expected({ cbm: 2.5 }) === 0, 'أجور الشحن المتوقّعة = م³ × سعر المتر (500$)');
  ok(PS.progress({ status: 'syria' }) > PS.progress({ status: 'transit' }) && PS.progress({ status: 'arrived' }) === 1, 'شريط التقدّم ماشي مع المراحل');

  /* ٢) الواجهة */
  await H.seed();
  const [P1] = await H.call('/rest/v1/products', [{ name: 'سوفت بوكس تجربة', barcode: 'SB-1', price: 10, cost_price: 5 }]);
  await H.call('/rest/v1/import_log', [
    { id: 995, inv_number: 'CN-T-1', inv_type: 'china', supplier: 'مورد', inv_date: '2026-11-01', status: 'transit', total_amount: 100, cash_payment: 40, cost_shipping: 450, cost_customs: 300, items_snapshot: [{ id: P1.id, name: P1.name, barcode: 'SB-1', qty: 2, unit_price: 50 }], created_at: '2026-11-01T00:00:00Z' }]);
  const { browser, pg, errs } = await H.open('purchase.html?ships=1', { init: H.ADMIN_INIT, w: 1366, h: 900, mobile: false, wait: 7000 });
  await pg.waitForSelector('[data-poship]', { timeout: 12000 }).catch(() => {});
  await pg.click('[data-poship] button[data-ship-new]'); await sleep(200);
  ok(await pg.evaluate(() => !!document.querySelector('[data-ship-paste]') && !!document.querySelector('[data-sf="rate_cbm"]') && !!document.querySelector('[data-sd="warehouse"]')), 'النموذج فيه «📋 الصق إشعار الشاحن» + سعر المتر + تاريخ دخول المستودع');
  await pg.click('[data-ship-paste]'); await pg.fill('[data-ship-paste-txt]', NOTICE); await pg.click('[data-ship-paste-go]'); await sleep(200);
  const f = await pg.evaluate(() => { const q = k => (document.querySelector('[data-sf="' + k + '"],[data-sd="' + k + '"]') || {}).value; return { tr: q('tracking'), c: q('cartons'), cbm: q('cbm'), kg: q('kg'), r: q('rate_cbm'), w: q('warehouse'), l: q('loaded'), eta: q('eta'), car: q('carrier'), msg: document.querySelector('[data-ship-paste-msg]').textContent }; });
  ok(f.tr === '6LCL-T100' && f.c === '12' && f.cbm === '2.5' && f.kg === '300.5' && f.r === '200' && f.w === '2026-10-01' && f.l === '2026-10-03' && f.eta === '2026-12-01' && !!f.car, 'اللصق عبّى الخانات + الوصول المتوقّع = التحميل + ١٤ للانطلاق + 45 يوم (B1523): ' + JSON.stringify(f));
  /* «جاهزة للإرسال» = مدفوعة ⇐ الفاتورة لسّا عليها باقي ⇐ بيسأل يسجّل الدفعة */
  const asked = [];
  await pg.evaluate(() => { window.__asked = []; GMTAsk.confirm = async (m, o) => { window.__asked.push((o && o.title || '') + '|' + m); return false; }; });
  await pg.evaluate(() => document.querySelectorAll('[data-sf-inv]').forEach(c => c.checked = true));
  await pg.click('[data-ship-save]'); await sleep(900);
  let d = await H.call('/__dump', undefined, 'GET'); let S = (d.gmt_po_shipments || [])[0];
  const q1 = await pg.evaluate(() => window.__asked.slice());
  ok(q1.some(x => /دفعة المورّد/.test(x) && /60\$/.test(x)), '«تحمّلت» يعني «جاهزة للإرسال» = مدفوعة ⇐ باقي 60$ ⇐ بيسأل يسجّل الدفعة: ' + JSON.stringify(q1).slice(0, 140));
  ok(S && S.status === 'loaded' && S.stage_dates && S.stage_dates.warehouse === '2026-10-01' && S.stage_dates.loaded === '2026-10-03' && Number(S.rate_cbm) === 200 && S.express_no === 'TESTEXP123', 'انحفظت «📦 تحمّلت» بتاريخ كلّ مرحلة + سعر المتر + الاكسبريس: ' + JSON.stringify(S && [S.status, S.stage_dates]));
  const card = await pg.evaluate(() => document.querySelector('[data-poship]').innerText);
  ok(/أجور الشحن المتوقّعة ≈ 500\$/.test(card) && /بالفواتير: 450\$/.test(card), 'البطاقة: أجور الشحن المتوقّعة 500$ جنب المكتوب بالفاتورة 450$');
  ok(/مستودع الشاحن 2026-10-01/.test(card) && /تحمّلت 2026-10-03/.test(card), 'البطاقة: تاريخ كلّ مرحلة');
  /* المرحلة التالية بكبسة ⇐ تاريخ اليوم */
  await pg.evaluate(() => document.querySelectorAll('[data-ship-more]').forEach(d => d.open = true)); await pg.click('[data-ship-st="syria"]'); await sleep(700);
  d = await H.call('/__dump', undefined, 'GET'); S = d.gmt_po_shipments[0];
  const today = await pg.evaluate(() => GMTClock.today());   /* يوم دمشق — UTC بيفشل بعد نصّ الليل */
  ok(S.status === 'syria' && S.stage_dates.syria === today, '«🇸🇾 وصلت سوريا» بتاريخ اليوم');
  /* «دخلت مستودعنا» ⇐ بيسأل عن الشحن والجمارك (لكيو كارجو) — «بعدين» ⇐ بتضلّ دين */
  await pg.evaluate(() => { window.__asked = []; });
  await pg.evaluate(() => document.querySelectorAll('[data-ship-more]').forEach(d => d.open = true)); await pg.click('[data-ship-st="arrived"]'); await sleep(900);
  const q2 = await pg.evaluate(() => window.__asked.slice());
  ok(q2.some(x => /الشحن والجمارك/.test(x) && /450/.test(x) && /300/.test(x)), 'دخلت مستودعنا ⇐ سؤال «الشحن والجمارك مدفوعة؟» بالمبالغ: ' + JSON.stringify(q2).slice(0, 160));
  d = await H.call('/__dump', undefined, 'GET');
  const inv = d.import_log.find(x => x.id === 995);
  ok(!(inv.cost_status && inv.cost_status.cost_shipping && inv.cost_status.cost_shipping.state === 'paid'), '«بعدين» ⇐ ما انعلّم شي مدفوع (بيضلّ دين)');
  /* شريط المراحل بالفاتورة: ٨ مراحل · الحاليّة «بمستودعنا» */
  await pg.evaluate(() => { const o = document.querySelector('[data-poship]'); if (o) o.remove(); render(); }); await sleep(400);
  const bar = await pg.evaluate(() => { const b = document.querySelector('.card-shadow .gsb[data-gsb]') || document.querySelector('.gsb[data-gsb]'); return b ? { n: b.querySelectorAll('.gsb-s').length, lv: b.getAttribute('data-pur-stage'), cur: (b.querySelector('[data-gsb-cur]') || {}).textContent, lbl: [].map.call(b.querySelectorAll('.gsb-l'), x => x.textContent) } : null; });
  ok(bar && bar.n === 8 && bar.lv === '8' && /مستودعنا|ناطرة التأكيد|✅/.test(bar.cur || ''), 'شريط الفاتورة الصينية ٨ مراحل · الحاليّة «بمستودعنا»: ' + JSON.stringify(bar));
  await pg.setViewportSize({ width: 390, height: 844 }); await sleep(300);
  ok(await pg.evaluate(() => document.documentElement.scrollWidth <= 392), 'عالهاتف: الشريط ما بيدفع البطاقة برّا الشاشة');
  ok(!errs.filter(e => !/favicon|404|400|406|status of 503/.test(e)).length, 'لا أخطاء JS: ' + JSON.stringify(errs.filter(e => !/favicon|404|400|406|status of 503/.test(e)).slice(0, 2)));
  await browser.close();
  /* (B1523) مدّة شحن الصين المتعلَّمة من ٣ رحلات: تحميل +١٤ انطلاق ⇐ +٢٧ سوريا ⇐ +٨ تخليص ⇐ +٧ عندنا */
  { const PS = (() => { const w = { document: undefined }; new Function('window', require('fs').readFileSync(require('path').join(__dirname, '../../gmt-poship.js'), 'utf8'))(w); return w.GMTPoShip; })();
    const L = ((GMTPoShip) => [GMTPoShip.leadPlan({ status: 'loaded', stage_dates: { loaded: '2026-12-05' } }), GMTPoShip.leadPlan({ status: 'syria', stage_dates: { syria: '2027-01-10' } }), GMTPoShip.leadPlan({ status: 'arrived', stage_dates: {} })])(PS);
    ok(L[0].depart === '2026-12-19' && L[0].syria === '2027-01-15' && L[0].customs === '2027-01-23' && L[0].home === '2027-01-30' && L[1].home === '2027-01-25' && L[2] === null, 'leadPlan: المواعيد المتوقّعة من آخر مرحلة معروفة: ' + JSON.stringify(L)); }
  console.log(fails ? 'FAIL ' + fails + ' / ' + (pass + fails) : 'ALL PASS (' + pass + ')'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
