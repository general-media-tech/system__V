// (ADMIN-F07 · المالك seq 2325) نظرة عامة: لكلّ فرع «عليه إلك · إله عندك · الصافي» + كشف الحساب متل نقطة البيع
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  const put = async (t, L) => { for (const x of L) { const r = await H.call('/rest/v1/' + t, [x]); if (!Array.isArray(r)) ok(false, 'زرع ' + t + ' ' + JSON.stringify(r).slice(0, 160)); } };
  const now = Date.now(), at = h => new Date(now - h * 36e5).toISOString();
  await put('invoices', [{ id: 7101, branch_key: 'daraa', inv_number: '#D1', total: 130, created_at: at(60), sale_type: 'نقدي', customer_name: 'أ' }, { id: 7102, branch_key: 'haleb', inv_number: '#H1', total: 500, created_at: at(50), sale_type: 'نقدي', customer_name: 'ب' }]);
  await put('invoice_commissions', [{ id: 811, invoice_id: 7101, branch_key: 'daraa', cashier_name: 'هاني', amount: 10, approved: true, paid: true, approved_at: at(55), paid_at: at(54), created_at: at(60) }, { id: 812, invoice_id: 7102, branch_key: 'haleb', cashier_name: '<img src=x onerror=window.__x=1>', amount: 20, approved: true, paid: false, approved_at: at(45), created_at: at(50) }]);
  await put('branch_transfers', [{ id: 911, branch_key: 'daraa', amount: 120, status: 'received', type: 'remit', created_at: at(30) }, { id: 912, branch_key: 'daraa', amount: 200, status: 'received', type: 'remit', created_at: at(1), note: '<b>x</b>' }]);
  const { browser, pg, errs } = await H.open('admin_pos.html', { init: H.ADMIN_INIT, w: 390, h: 844, mobile: true, wait: 5000 });
  await pg.waitForSelector('#ov-acct [data-acct]', { timeout: 15000 });
  const T = k => pg.evaluate(k => { const c = document.querySelector('[data-acct="' + k + '"]'); return c && c.innerText.replace(/\s+/g, ' '); }, k);
  let d = await T('daraa'), h = await T('haleb');
  ok(/إله عندك \$190\.00/.test(d) && /حوّل زيادة عن الصندوق/.test(d), 'درعا حوّل أكتر من صندوقه ⇒ «إله عندك 190» مو رقم سالب ⇐ ' + d);
  ok(/لازم يحوّلك \$480\.00/.test(h) && /عليه إلك \$500\.00/.test(h) && /إله عندك \$20\.00/.test(h), 'حلب: عليه 500 · إله 20 · الصافي 480 ⇐ ' + h);
  ok(await pg.evaluate(() => ['daraa', 'haleb'].every(k => { const A = GMTSettlements.acctOf(k), R = GMTSettlements.statementRows(k, ''); return Math.abs((A.mine - A.his) - R.net) < 0.01; })), 'عليه − إله = صافي «كشفي» بالزبط');
  ok(!(await pg.evaluate(() => window.__x)), 'نصوص القاعدة مهرَّبة');
  ok(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'بلا تمرير أفقي بـ390');
  /* (ADMIN-F09) لوحة الأسئلة الأربعة */
  { const B = await pg.evaluate(() => { const e = document.getElementById('ov-board'), row = (k) => (e.querySelector('[data-board-row="' + k + '"]') || {}).innerText.replace(/\s+/g, ' '), D = GMTSettlements.boardData(['daraa', 'haleb']);
      return { t: e.innerText.replace(/\s+/g, ' '), d: row('daraa'), h: row('haleb'), g: e.querySelector('[data-board-gaps]').innerText.replace(/\s+/g, ' '), emo: (e.innerText.match(/\p{Extended_Pictographic}/gu) || []).length, same: ['daraa', 'haleb'].every(k => { const A = GMTSettlements.acctOf(k), x = D.L.find(y => y.k === k); return x.mine === A.mine && x.his === A.his; }), top: e.getBoundingClientRect().top < document.querySelector('.overview-grid').getBoundingClientRect().top }; });
    if (process.env.SHOT_B) { await pg.evaluate(() => document.getElementById('ov-board').scrollIntoView()); await pg.screenshot({ path: process.env.SHOT_B }); }
    ok(B.same && B.top && !B.emo && /إلك عند الفروع \$0\.00/.test(B.t) && /حلب صندوق الإدارة \$500\.00/.test(B.t) && /عليك \$210\.00/.test(B.t) && /لسّا عند الزباين \$0\.00/.test(B.t) && /\$500\.00/.test(B.h) && /\$20\.00/.test(B.h) && /\$190\.00/.test(B.d), 'لوحة الإدارة فوق: حلب (500) صندوق الإدارة وما بتنجمع مع الفروع · الفاتورة النقدية القديمة مقبوضة · عليك 210 (190 + 20) · ونفس أرقام الكشف ⇐ ' + B.t.slice(0, 220));
    ok(/درعا: حوّل \$190\.00 أكتر من صندوقه/.test(B.g), 'وين في فرق: ' + B.g.slice(0, 160));
    await pg.click('[data-board-row="haleb"]'); await pg.waitForSelector('#gmt-acct-stmt [data-stmt]', { timeout: 8000 }); await pg.click('#gmt-acct-stmt #stmt-x'); await pg.waitForTimeout(400); ok(true, 'الكبسة على الفرع بتفتح كشفه'); }
  await pg.click('[data-acct="haleb"] [data-acct-open]'); await pg.waitForSelector('#gmt-acct-stmt [data-stmt]', { timeout: 8000 });
  let s = await pg.evaluate(() => document.querySelector('#gmt-acct-stmt [data-stmt]').innerText.replace(/\s+/g, ' '));
  ok(/كشف حساب حلب/.test(s) && /إلك عند النقطة \$480\.00/.test(s), 'زرّ الكشف بيفتح كشف نقطة البيع نفسه بنفس الصافي');
  await pg.click('#gmt-acct-stmt #stmt-x'); await pg.waitForTimeout(500);
  ok(!(await pg.$('#gmt-acct-stmt')) && !(await pg.$('#settl-ov')), '«رجوع» بيسكّره وما بيفتح لوحة تانية');
  await pg.evaluate(() => { activeBranch = 'daraa'; renderOverview(); }); await pg.waitForTimeout(300);
  ok(await pg.evaluate(() => document.querySelectorAll('#ov-acct [data-acct]').length) === 1, 'فلتر فرع ⇒ حسابه لحاله');
  d = await T('daraa'); ok(/مبيع/.test(d) && /-200\.00/.test(d) && /\(إله\) \+10\.00/.test(d) && /من جيب الإدارة\)[^0-9+-]*(— GMT-S-\d+ )?-10\.00/.test(d), 'وبتبيّن من وين إجا الرقم: مبيع · تحويل · عمولة ⇐ ' + d.slice(60, 260));
  const c = await pg.evaluate(() => document.querySelector('.ov-card.warn').innerText.replace(/\s+/g, ' ')); ok(!/-\d/.test(c) && /حوّل زيادة 190/.test(c), 'بطاقة «غير مرحّل» بلا رقم سالب ⇐ ' + c);
  if (process.env.SHOT) { await pg.evaluate(() => document.querySelector('.overview-grid').scrollIntoView()); await pg.waitForTimeout(300); await pg.screenshot({ path: process.env.SHOT }); }
  await pg.click('.ov-card.purple[data-acct-open]'); await pg.waitForSelector('#gmt-acct-stmt [data-stmt]', { timeout: 8000 }); ok(true, 'الكبسة على «عمولات مستحقة» بتفتح كشف الفرع');
  const E = errs.filter(e => !/Failed to load|status of|favicon/.test(e)); ok(!E.length, 'لا أخطاء JS ' + E.slice(0, 2).join('|'));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
