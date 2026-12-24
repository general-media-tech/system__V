// (WAREH-D01 · س995/س1026) الاستلام الأعمى: الموظّف يعدّ قبل ما يشوف كمّية الفاتورة · «قارن» بيكشف العجز/الزيادة وبيوثّقها · الترحيل بيفرض الكشف أوّلاً · العدسة لقطعة بلا باركود
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  await H.call('/__opts', { transit_trigger: true });
  const [A, B] = await H.call('/rest/v1/products', [{ name: 'أعمى أ', barcode: 'BL-A', price: 10, china: 2, haleb: 0 }, { name: 'أعمى ب', barcode: 'BL-B', price: 10, china: 3, haleb: 0 }]);
  await H.call('/rest/v1/import_log', [{ id: 961, inv_number: 'IMP-BL-1', inv_type: 'china', status: 'transit', supplier: 'م', total_amount: 50, cash_payment: 0, transferred: false,
    items_snapshot: [{ id: A.id, name: A.name, barcode: 'BL-A', qty: 2, unit_price: 10 }, { id: B.id, name: B.name, barcode: 'BL-B', qty: 3, unit_price: 10 }] }]);
  const { browser, pg, errs } = await H.open('purchase.html', { init: H.ADMIN_INIT + ";try{if(!localStorage.getItem('gmt_blind_recv'))localStorage.setItem('gmt_blind_recv','1')}catch(e){}", w: 1366, h: 900, mobile: false, wait: 7000 });
  await pg.evaluate(() => { window.__audit = []; window.GMTAudit = Object.assign(window.GMTAudit || {}, { log: o => window.__audit.push(o) }); window.GMTAsk.confirm = async () => true; });
  await pg.evaluate(() => markArrived('961')); await pg.waitForSelector('#gmt-arrival-ov [data-sr-start]', { timeout: 15000 });
  ok(await pg.evaluate(() => document.querySelector('[data-sr-blind]').checked), 'العدّ الأعمى لمن اختاره (الأصل صار المقارنة الفورية · seq 2636)');
  await pg.click('[data-sr-start]');
  for (const c of ['BL-A', 'BL-A', 'BL-B']) { await pg.fill('[data-sr-in]', c); await pg.press('[data-sr-in]', 'Enter'); }
  const b = await pg.evaluate(() => ({ sum: document.querySelector('[data-sr-sum]').textContent, badges: [...document.querySelectorAll('[data-sr-badge]')].map(x => x.textContent), hid: getComputedStyle(document.querySelector('#arr-body tr td:nth-child(2)')).visibility, rv: getComputedStyle(document.querySelector('[data-sr-reveal]')).display }));
  ok(/مسحت 3 قطعة/.test(b.sum) && !/من 5/.test(b.sum), 'الملخّص بلا كمّية الفاتورة: ' + b.sum);
  ok(b.badges.map(x => x.replace(/[^\d\/]/g, '')).join() === '2,1', 'الشارات أرقام العدّ بس: ' + b.badges.join());
  ok(b.hid === 'hidden', 'عمود «المطلوب» مخفي أثناء العدّ');
  ok(b.rv !== 'none', 'زرّ «خلّصت العدّ — قارن» ظاهر');
  // «نفّذ الترحيل» قبل الكشف ⇒ بيكشف بس
  await pg.click('#arr-go'); await pg.waitForTimeout(400);
  const r = await pg.evaluate(() => ({ badges: [...document.querySelectorAll('[data-sr-badge]')].map(x => x.textContent), diff: document.querySelector('[data-sr]').dataset.blindDiff, aud: window.__audit.map(x => x.action), tr: !!document.querySelector('#gmt-arrival-ov') }));
  ok(/2\/2/.test(r.badges[0]) && /1\/3/.test(r.badges[1]) && /عجز 2/.test(r.diff || ''), 'الكشف: ' + r.badges.join(' · ') + ' · ' + r.diff);
  ok(r.aud.includes('blind_receive') && r.tr, 'العجز انوثّق بسجلّ التدقيق (blind_receive) والنافذة لسّا مفتوحة (ما ترحّل قبل الكشف)');
  // العدسة: قطعة بلا باركود
  const lens = await pg.evaluate(() => { const sc = window._arrScan; sc.countPid(String(document.querySelector('#arr-body tr').dataset.pid)); return Object.values(sc.counts).join(); });
  ok(lens === '3,1', 'العدسة/المعرّف بتعدّ قطعة بلا باركود (أ ⇐ 3)');
  const real = errs.filter(x => !/Failed to load|status of/.test(x)); ok(!real.length, 'لا أخطاء JS: ' + JSON.stringify(real.slice(0, 2)));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
