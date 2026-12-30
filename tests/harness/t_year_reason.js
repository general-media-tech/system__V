// (BAL-F06) سنة مقفولة: القاعدة بتطلب سبب ⇒ سؤال واحد للعملية كلّها وبيتعاد الطلب بالسبب · إلغاء ⇒ ما بينحفظ شي · بلا قفل ⇒ ولا سؤال · الزبون ما بينسأل
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed(); const o = await H.open('home.html', { init: H.ADMIN_INIT, wait: 3500 }), pg = o.pg, seen = []; let lock = false;
  await o.ctx.route(/\/rest\/v1\/(invoices|invoice_items|gmt_expenses|gmt_receipts|gmt_manual_debts|gmt_po_payments|rpc\/zz_\w+)(\?|$)/, r => { const q = r.request(); if (q.method() === 'GET' || q.method() === 'OPTIONS') return r.fallback(); const h = q.headers(), why = h['x-gmt-reason'] ? decodeURIComponent(h['x-gmt-reason']) : ''; seen.push({ u: q.url().split('/v1/')[1].split('?')[0], why, who: h['x-gmt-actor'] || '', b: q.postData() });
    const cors = { 'access-control-allow-origin': '*' }; if (lock && !why) return r.fulfill({ status: 400, headers: cors, contentType: 'application/json', body: JSON.stringify({ code: 'P0001', message: 'GMT_REASON_REQUIRED: هالتاريخ من سنة مقفولة. اكتب سبب التعديل حتى ينحفظ.' }) }); r.fulfill({ status: 201, headers: cors, contentType: 'application/json', body: '[]' }); });
  await pg.evaluate(() => { window.__w = (t, m) => fetch(GMT_DB.MAIN.url + '/rest/v1/' + t, { method: m || 'PATCH', headers: { apikey: 'k', 'Content-Type': 'application/json' }, body: '{"total":5}' }).then(r => r.status); });
  const T = ['invoices?id=eq.1', 'invoice_items?id=eq.1', 'gmt_expenses?id=eq.1', 'gmt_receipts?id=eq.1', 'gmt_manual_debts?id=eq.1', 'gmt_po_payments?id=eq.1', 'rpc/zz_x'];
  const dlg = () => pg.locator('input.gmtask-in');
  ok((await pg.evaluate(t => Promise.all(t.map(x => __w(x, /^rpc/.test(x) ? 'POST' : 'PATCH'))), T)).every(x => x === 201) && seen.length === 7 && !seen.some(x => x.why) && !(await dlg().count()), 'بلا قفل ⇒ كلّ الكتابات متل اليوم وبلا سؤال');
  lock = true; seen.length = 0; const p = pg.evaluate(t => Promise.all(t.map(x => __w(x, /^rpc/.test(x) ? 'POST' : 'PATCH'))), T); await dlg().first().waitFor({ timeout: 5000 }); await pg.waitForTimeout(400);
  ok(await dlg().count() === 1 && /سنة مقفولة/.test(await pg.evaluate(() => document.body.innerText)), 'السنة مقفولة ⇒ سؤال واحد لسبع كتابات'); if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT });
  await dlg().fill('.'); await pg.locator('.gmtask-ft .pri').last().click(); await pg.waitForTimeout(200); ok(await dlg().count() === 1, '«.» ما بينقبل سبب');
  await dlg().fill('تصحيح غلط بالإدخال'); await pg.locator('.gmtask-ft .pri').last().click(); const st = await p, re = seen.filter(x => x.why);
  ok(st.every(x => x === 201) && re.length === 7 && re.every(x => x.why === 'تصحيح غلط بالإدخال' && x.who && x.b === '{"total":5}'), 'السبب انكتب ⇒ السبعة انحفظوا بالسبب والاسم ونفس المحتوى');
  await pg.waitForTimeout(500); seen.length = 0; ok(await pg.evaluate(() => __w('invoices?id=eq.2')) === 201 && !(await dlg().count()), 'نفس العملية (دقيقتين) ⇒ ما بينسأل مرّة تانية');
  await pg.evaluate(() => { window.__gmtPurReason = null; }); seen.length = 0; const c = pg.evaluate(() => __w('invoices?id=eq.3')); await dlg().first().waitFor({ timeout: 5000 }); await pg.keyboard.press('Escape'); ok(await c === 400 && seen.length === 1, 'إلغاء ⇒ ما انحفظ شي');
  await pg.waitForTimeout(500); await pg.evaluate(() => { sessionStorage.removeItem('gmt_admin_mode'); ['gmt_session', 'gmt_user', 'gmt_operator_name'].forEach(k => localStorage.removeItem(k)); }); ok(await pg.evaluate(() => __w('rpc/zz_x', 'POST')) === 400 && !(await dlg().count()), 'مو موظّف ⇒ ولا نافذة');
  const E = o.errs.filter(x => !/Failed to load|status of|ERR_|40\d/.test(x)); ok(!E.length, 'بلا أخطاء ' + E.slice(0, 2).join('|').slice(0, 200));
  await o.browser.close(); console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('CRASH', e.message); process.exit(1); });
