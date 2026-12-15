// (ORD-D09e · موافقة المالك ١٦ ك١) 💸 حوالات الشركات: تسجيل حوالة ⇐ transfer_state='received' للمعلَّم · الفرق يتطلّب سبب · الإلغاء بسبب بلا حذف
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const dump = () => H.call('/__dump', undefined, 'GET');
(async () => {
  await H.seed();
  const base = { phone: '0933000700', product: 'كاميرا', qty: 1, branch: 'حلب', address: 'دمشق', shipping_company: 'المفتي', status: 'delivered' };
  const [a, b, c, d1, e1] = await H.call('/rest/v1/gmt_orders', [{ ...base, name: 'A', price: 60, collect_amount: 60 }, { ...base, name: 'B', price: 40, collect_amount: 40 }, { ...base, name: 'C', price: 25, collect_amount: 25, transfer_state: 'received' }, { ...base, name: 'D', price: 30, collect_amount: 30 }, { ...base, name: 'E', price: 40, collect_amount: 40 }]);
  const { browser, pg, errs } = await H.open('orders.html', { w: 390, h: 844, wait: 5000, init: H.ADMIN_INIT });
  const pure = await pg.evaluate(() => ({ n: remitCandidates(orders, 'المفتي').length, d: remitDiff(90, 100), d0: remitDiff(100, 100) }));
  ok(pure.n === 4 && pure.d === -10 && pure.d0 === 0, 'المرشَّحة 4 (المستلَمة حوالتها مستثناة) · الفرق: ' + JSON.stringify(pure));
  await pg.evaluate(() => openCarrierRemits('المفتي')); await pg.waitForSelector('#carrierRemits [data-rm-save]', { timeout: 8000 });
  ok(await pg.evaluate(() => document.getElementById('carrierRemits').hasAttribute('data-gmt-modal')), 'النافذة data-gmt-modal');
  await pg.check(`#carrierRemits [data-rm-o="${a.id}"]`); await pg.check(`#carrierRemits [data-rm-o="${b.id}"]`); await pg.fill('#carrierRemits [data-rm-amt]', '90'); await pg.waitForTimeout(200);
  ok(await pg.evaluate(() => /-10/.test(document.querySelector('#carrierRemits [data-rm-diff]').textContent) && !document.querySelector('#carrierRemits [data-rm-reason]').classList.contains('hidden')), 'فرق -10 ⇒ خانة السبب ظهرت');
  await pg.click('#carrierRemits [data-rm-save]'); await pg.waitForTimeout(300);
  ok(await pg.evaluate(() => /اكتب سببه/.test(document.querySelector('#carrierRemits [data-rm-msg]').textContent)), 'بلا سبب ⇒ ما بيحفظ');
  ok(!(await dump()).gmt_carrier_remits || !(await dump()).gmt_carrier_remits.length, 'ولا سطر انكتب');
  await pg.fill('#carrierRemits [data-rm-reason]', 'الشركة خصمت أجور'); await pg.fill('#carrierRemits [data-rm-ref]', 'H-TEST-1');
  await pg.click('#carrierRemits [data-rm-save]'); await pg.waitForTimeout(1500);
  let D = await dump(); const R = (D.gmt_carrier_remits || [])[0];
  ok(R && Number(R.amount_usd) === 90 && Number(R.expected_usd) === 100 && R.company === 'المفتي' && R.status !== 'void' && (R.order_ids || []).length === 2 && R.diff_reason === 'الشركة خصمت أجور', 'سطر الحوالة: ' + JSON.stringify(R && { a: R.amount_usd, e: R.expected_usd, ids: R.order_ids, s: R.status }));
  const st = id => D.gmt_orders.find(o => o.id === id).transfer_state;
  ok(st(a.id) === 'received' && st(b.id) === 'received', 'الأوردران انعلّموا «وصلت الحوالة»');
  // إلغاء
  await pg.evaluate(() => { window.GMTAsk.prompt = async () => 'غلط بالمبلغ'; });
  await pg.click('#carrierRemits [data-rm-void]'); await pg.waitForTimeout(1500);
  D = await dump(); const R2 = D.gmt_carrier_remits[0];
  ok(R2.status === 'void' && R2.void_reason === 'غلط بالمبلغ' && D.gmt_carrier_remits.length === 1, 'الإلغاء بسبب · بلا حذف (السطر موجود void)');
  ok(st(a.id) === 'asked' && st(b.id) === 'asked' && st(c.id) === 'received', 'الأوردران رجعوا «بانتظار الحوالة» · اللي قبلهم ما انلمس');
    // التحصيل هو الحوالة: فرق 0 ⇒ «تم التحصيل» للمعلَّم (D+E = 70) مرّة وحدة
  await pg.evaluate(() => { document.querySelector('#carrierRemits [data-rm-o]'); });
  await pg.check(`#carrierRemits [data-rm-o="${d1.id}"]`); await pg.check(`#carrierRemits [data-rm-o="${e1.id}"]`);
  await pg.fill('#carrierRemits [data-rm-amt]', '70'); await pg.waitForTimeout(200);
  ok(await pg.evaluate(() => { const c = document.querySelector('#carrierRemits [data-rm-collect]'); return c && c.checked && !c.disabled; }), 'فرق 0 ⇒ خيار «التحصيل هو الحوالة» مفعّل');
  await pg.click('#carrierRemits [data-rm-save]'); await pg.waitForTimeout(3500);
  D = await dump(); const stt = id => D.gmt_orders.find(o => o.id === id).status;
  ok(stt(d1.id) === 'completed' && stt(e1.id) === 'completed' && stt(a.id) === 'delivered', 'D و E انحصّلوا (completed) · A لسّا delivered');
  ok(D.gmt_carrier_remits.length === 2 && Number(D.gmt_carrier_remits[1].diff_usd || 0) === 0, 'حوالة ثانية فرقها 0');
  const cash = (D.branch_transfers || []).filter(x => x.type === 'collection' && [d1.id, e1.id].includes(x.order_id));
  ok(cash.length === 2 && cash.reduce((t, x) => t + Number(x.amount), 0) === 70, 'قيد التحصيل بالصندوق مرّة لكلّ أوردر (2 · $70) — الحوالة نفسها ما كتبت قيد: ' + cash.length);
  const real = errs.filter(x => !/Failed to load|status of/.test(x)); ok(!real.length, 'لا أخطاء JS: ' + JSON.stringify(real.slice(0, 2)));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
