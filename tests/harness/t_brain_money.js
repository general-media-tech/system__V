/* BRAIN-Y02 — العقل بيجاوب عن صندوق الإدارة والديون من المحاسبة: فهم السؤال · الأرقام من الدوالّ المشتركة · بلا رقم إذا مصدر ما انقرا */
const H = require('./h');
let bad = 0; const ok = (c, t) => { console.log((c ? '✔ ' : '✘ ') + t); if (!c) bad++; };
(async () => {
  const { browser, pg, errs } = await H.open('home.html', { init: H.ADMIN_INIT, wait: 2500 });
  for (const f of ['gmt-brain.js', 'gmt-brain-money.js']) if (!await pg.evaluate(f => !!(f === 'gmt-brain.js' ? window.GMTBrain : window.GMTBrainMoney), f)) await pg.addScriptTag({ url: f });
  const I = q => pg.evaluate(q => { const n = q.replace(/[\u064B-\u0652]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[؟?]/g, ''); return JSON.stringify(GMTBrainMoney.intent(n)); }, q);
  for (const [q, want] of [['قديش بصندوق الإدارة', '{"box":true}'], ['قديش بالصندوق', '{"box":true}'], ['مين عليه دين', '{"dir":"me"}'], ['قديش علينا ديون للموردين', '{"dir":"i"}'],
    ['قديش ديون الزباين', '{"dir":"me"}'], ['كم الدين على فرع درعا', '{"dir":null}'], ['كيف بيتحسب رقم الصندوق', 'null'], ['قديش بصندوق حلب', 'null'], ['ضيف دين على أحمد', 'null'], ['كم عنا كاميرا', 'null'], ['قديش دينار', 'null']]) {
    const r = await I(q); ok(r === want, '«' + q + '» ⇒ ' + r);
  }
  const run = (q, fail) => pg.evaluate(async ([q, fail]) => {
    GMTBrainMoney._reset();
    const data = { invoices: [{ id: 'i1', inv_number: '7', sale_type: 'آجل (شحن)', remaining_amount: 40, total: 100, payment_status: 'partial', customer_name: 'سامر', branch_name: 'درعا', branch_key: 'daraa' }],
      branch_transfers: [{ id: 't1', type: 'collection', invoice_id: 'i1', amount: 15, status: 'ok' }], gmt_manual_debts: [{ id: 'm1', person_name: 'خالد', direction: 'i_owe', amount: 70 }, { id: 'm2', person_name: 'جمعية: الحي', direction: 'i_owe', amount: 999 }],
      gmt_debt_events: [{ id: 'e1', debt_id: 'm1', kind: 'payment', amount: 20 }] };
    const io = { get: async p => p.indexOf(fail || '~') === 0 ? null : data[p.split('?')[0]] || [], all: async p => p.indexOf(fail || '~') === 0 ? null : data[p.split('?')[0]] || [] };
    const n = q.replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي');
    return (await GMTBrainMoney.answer(GMTBrainMoney.intent(n), q, io, s => String(s), s => String(s).replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي'))).replace(/<[^>]+>/g, ' ');
  }, [q, fail]);
  let a = await run('مين عليه دين'); ok(/\$25\.00/.test(a) && /سامر/.test(a) && !/خالد/.test(a), 'إلنا: الباقي ٤٠ ناقص التحصيل ١٥ = ٢٥ · بلا اللي علينا: ' + a.slice(0, 80));
  a = await run('قديش علينا ديون'); ok(/\$50\.00/.test(a) && /خالد/.test(a) && !/999|جمعية/.test(a), 'علينا: ٧٠ ناقص دفعة ٢٠ = ٥٠ · بلا الجمعية: ' + a.slice(0, 80));
  a = await run('قديش دين خالد'); ok(/خالد/.test(a) && !/سامر/.test(a), 'باسم الشخص بس');
  a = await run('قديش بصندوق الإدارة'); ok(/صندوق الإدارة/.test(a) && /\$/.test(a), 'الصندوق: ' + a.slice(0, 80));
  a = await run('مين عليه دين', 'gmt_debt_events'); ok(/ما قدرت أقرا/.test(a) && !/\$/.test(a), 'مصدر ما انقرا ⇒ بلا أيّ رقم');
  ok(await I('ملخّص اليوم') === '{"brief":true}' && await I('شو صار بخطة المتجر') === 'null', 'فهم «ملخّص اليوم»');
  // الملخّص بيطلع لحاله أوّل فتحة باليوم، ومرّة تانية لأ، و«لا تعرضه» بيطفيه
  const brief = () => pg.evaluate(async () => { GMTBrain.open(); for (let i = 0; i < 40; i++) { await new Promise(r => setTimeout(r, 200)); if (/ملخّص اليوم/.test(document.getElementById('gb-log').innerText)) return true; } return false; });
  ok(await brief(), 'أوّل فتحة ⇒ ملخّص اليوم لحاله');
  ok(!(await brief()), 'تاني فتحة بنفس اليوم ⇒ لأ');
  await pg.evaluate(() => localStorage.removeItem('gmt_brain_brief')); await brief(); await pg.click('[data-gb-briefoff]');
  ok(await pg.evaluate(() => localStorage.getItem('gmt_brain_brief')) === 'off' && !(await brief()), '«لا تعرضه لحاله» ⇒ بينطفى');
  const real = errs.filter(e => !/Failed to load resource/.test(e)); ok(!real.length, 'بلا أخطاء صفحة: ' + real.slice(0, 2).join(' | '));
  await browser.close(); console.log(bad ? 'FAIL ' + bad : 'ALL PASS'); process.exit(bad ? 1 : 0);
})();
