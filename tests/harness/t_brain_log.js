// (BRAIN-D02 · «سجلّ الأسئلة الفاشلة» · 6و gmt_playbook · seq B1297)
//  ① كلّ سؤال بينسجّل بـgmt_brain_log مع مصدر الجواب · ② العقل بيقرا «دليل العمليات» (gmt_playbook) والأجوبة المشتركة (gmt_brain_answers)
//  ③ للأدمن «📜 أسئلة ما عرف يجاوبها» ⇐ ✍️ علّمه ⇐ نفس السؤال بعدين بيتجاوب لحاله (لكلّ الأجهزة)
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  await H.seed();
  await H.call('/rest/v1/gmt_playbook', [{ key: 'PB-T1', title: 'فحص كاميرا مستعملة قبل الشراء', say: ['شو خطوات فحص الكاميرا المستعملة'], tool: 'نقطة البيع ⇐ مصروف', steps: 'افتح نقطة البيع ⇐ «مصروف» ⇐ اكتب البند والمبلغ', rules: 'بيستنّى موافقة الأدمن' }]);
  await H.call('/rest/v1/gmt_brain_log', [{ id: 901, page: 'pos.html', by_name: 'سامر', q: 'شو رقم مكتب المفتي بدرعا المحطة', src: 'nf', answer: 'ما لقيت هالمعلومة' }]);
  const { browser, pg, errs } = await H.open('orders.html', { init: H.ADMIN_INIT, w: 430, h: 900, wait: 5000 });
  await pg.evaluate(() => GMTBrain.open()); await pg.waitForSelector('#gb-in', { timeout: 8000 });
  const askUI = async (q) => { await pg.fill('#gb-in', q); await pg.press('#gb-in', 'Enter'); await sleep(1500); return pg.evaluate(() => { const m = [...document.querySelectorAll('#gb-log > div')]; return m.length ? m[m.length - 1].innerText : ''; }); };
  const a1 = await askUI('شو خطوات فحص الكاميرا المستعملة؟');
  ok(/فحص كاميرا مستعملة/.test(a1) && /دليل العمليات/.test(a1), '② سؤال موجود بدليل العمليات ⇐ جواب منه بلا ذكاء: ' + a1.slice(0, 80));
  let D = await H.call('/__dump', undefined, 'GET');
  const lg = (D.gmt_brain_log || []).find(x => /الكاميرا المستعملة/.test(x.q));
  ok(lg && lg.src === 'shared' && lg.page === 'orders.html', '① انسجّل بالسجلّ (المصدر: shared · الصفحة): ' + JSON.stringify(lg && { src: lg.src, page: lg.page }));
  // ③ لوحة الأدمن ⇐ علّمه
  await pg.evaluate(() => { window.GMTAsk.prompt = async () => 'مكتب المفتي درعا المحطة: 0151234567'; });
  await askUI('__BRAINLOG__'); await sleep(800);
  const has = await pg.evaluate(() => !!document.querySelector('#gb-blog [data-bl-row="901"]'));
  ok(has, '③ «📜 أسئلة ما عرف يجاوبها» فيها السؤال الفاشل');
  await pg.evaluate(() => document.querySelector('#gb-blog [data-bl-teach="901"]').click()); await sleep(1200);
  D = await H.call('/__dump', undefined, 'GET');
  const ans = (D.gmt_brain_answers || []).find(x => +x.from_log === 901), l901 = (D.gmt_brain_log || []).find(x => x.id === 901);
  ok(ans && /0151234567/.test(ans.answer) && l901.reviewed === 'taught', '③ ✍️ علّمه ⇐ جواب مشترك + السؤال انعلّم «taught»');
  ok(await pg.evaluate(() => !document.querySelector('#gb-blog [data-bl-row="901"]')), '③ طلع من القائمة');
  await pg.evaluate(() => document.querySelector('#gb-blog [data-bl-x]').click());
  const a2 = await askUI('شو رقم مكتب المفتي بدرعا المحطة؟');
  ok(/0151234567/.test(a2) && /علّمها الأدمن/.test(a2), '③ نفس السؤال ⇐ العقل جاوبه لحاله: ' + a2.slice(0, 80));
  ok(!errs.filter(e => !/favicon|404|400|406|503/.test(e)).length, 'لا أخطاء JS: ' + JSON.stringify(errs.filter(e => !/favicon|404|400|406|503/.test(e)).slice(0, 2)));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
