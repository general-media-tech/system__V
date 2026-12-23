// (B1879/B1880 · P64) مصدر دفع العمولة بالتسوية إجباري + زرّ «💵 سجّل سحب» ظاهر + رابط مباشر من نقطة البيع.
const H = require('./h.js');
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) { pass++; console.log('  ✔ ' + m); } else { fail++; console.log('  ✘ ' + m); } };
const BK = 'daraa';
const AT = (m) => new Date(Date.now() - m * 60000).toISOString();   /* تاريخ نسبي: الاختبار بيفحص «هالأسبوع» — 14/12 الثابت طلع من الأسبوع وصار يفشل على الأساس */
async function seed() {
  await H.seed();
  await H.call('/rest/v1/invoices', [{ id: 9201, inv_number: 'T-1', branch_key: BK, branch_name: 'درعا', total: 130, paid_amount: 130, remaining_amount: 0, payment_status: 'paid', customer_name: 'زبون', sale_type: 'cash', created_at: D0('10:00:00') }]);
  await H.call('/rest/v1/invoice_commissions', [{ id: 8201, invoice_id: 9201, branch_key: BK, amount: 10, approved: true, approved_at: D0('10:05:00'), paid: false, created_at: D0('10:00:00') }]);
}
async function openPage(q) {
  const r = await H.open('admin_pos.html' + (q || ''), { init: H.ADMIN_INIT + `;window.GMTSandbox={active:true};`, w: 390, h: 860, wait: 6000 });
  await r.pg.waitForFunction(() => window.branches && window.branches.length && window.allInvoices && window.allInvoices.length, null, { timeout: 20000 }).catch(() => {});
  return r;
}
async function settle(src, breakPatch) {
  await seed();
  const { browser, pg, errs } = await openPage();
  await pg.evaluate((bk) => { GMTSettlements.open(bk); }, BK);
  await pg.waitForTimeout(800);
  await pg.evaluate(() => { const S = window.GMTSettlements; S.doSettle(); });
  await pg.waitForSelector('#st-go', { timeout: 8000 });
  if (src) await pg.click('.st-src[data-st-src="' + src + '"]');
  if (breakPatch) await pg.evaluate(() => { window.__toasts = []; const t = window.showToast; window.showToast = function (m) { window.__toasts.push(String(m)); return t && t.apply(this, arguments); }; const o = window.sb; window.sb = function (m, u, b) { if (m === 'PATCH' && /gmt_settlements/.test(u) && b && 'cash_after' in b) return Promise.reject(new Error('انقطع النت')); return o.apply(this, arguments); }; });
  await pg.click('#st-go'); await pg.waitForTimeout(2500);
  const msg = await pg.evaluate(() => (document.querySelector('.gmtask-bd') || {}).textContent || '');
  const toasts = await pg.evaluate(() => window.__toasts || []);
  const d = await H.call('/__dump', undefined, 'GET');
  await browser.close();
  return { msg, toasts, trs: (d.branch_transfers || []).filter(t => t.branch_key === BK), st: (d.gmt_settlements || []).filter(t => t.branch_key === BK), cm: (d.invoice_commissions || []).find(c => c.id === 8201) || {}, errs: errs.filter(e => !/404|400|Failed|favicon|ERR_/.test(e)) };
}
/* أوّل يوم بأسبوع التحاسب الحالي (الخميس) — كان تاريخ ثابت 14/12 فالاختبار «كبر» وطلع من الأسبوع */
/* أوّل أسبوع التحاسب (خميس) بتوقيت دمشق — التواريخ بتضلّ جوّاه أيّ يوم وساعة انشغّل الفحص */
const W0 = (() => { const d = new Date(Date.now() + 3 * 36e5); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - ((d.getUTCDay() - 4 + 7) % 7)) - 3 * 36e5; })();
const D0 = t => { const k = t.split(':').reduce((a, x) => a * 60 + Number(x), 0) * 1000, n = Date.now() - W0; return new Date(W0 + (k < n ? k : n * k / 864e5)).toISOString(); };
(async () => {
  let R = await settle(null);
  ok(/اختار أوّل/.test(R.msg) && !R.st.length && !R.cm.paid, '① بلا اختيار المصدر ⇒ ولا كتابة وسؤال «من وين انقبضت»');
  R = await settle('box');
  ok(R.st.length === 1 && R.trs.length === 1 && R.trs[0].type === 'comm_box' && Number(R.trs[0].amount) === 10, '② «من الصندوق» ⇒ حركة comm_box 10: ' + JSON.stringify(R.trs.map(t => [t.type, t.amount])));
  ok(R.cm.paid === true && Number(R.st[0].cash_after) === Number(R.st[0].cash_before) - 10, '② العمولة انختمت والصندوق بعدها نقص 10');
  R = await settle('box', true);
  ok(R.st.length === 1 && R.toasts.some(t => /ما تحدّث/.test(t) && /السبب/.test(t)), '② (SH-F29) تحديث «الصندوق بعدها» فشل ⇒ تنبيه بالسبب (كان بيسكت): ' + JSON.stringify(R.toasts.slice(-2)));
  R = await settle('pocket');
  ok(R.st.length === 1 && !R.trs.length && R.cm.paid === true, '③ «من جيبي» ⇒ ختم بلا حركة صندوق');
  ok(!R.errs.length, 'بلا أخطاء JS: ' + R.errs.slice(0, 2).join(' | '));
  // زرّ ظاهر بكلّ صندوق + رابط مباشر
  await seed();
  let o = await openPage('?tab=transfers&withdraw=' + BK);
  await o.pg.waitForSelector('#wd-go', { timeout: 15000 }).catch(() => {});
  ok(!!(await o.pg.$('#wd-go')), '④ ?tab=transfers&withdraw=daraa بيفتح نافذة السحب مباشرة');
  await o.pg.evaluate(() => document.getElementById('st-dlg')?.remove());
  const net = await o.pg.evaluate(() => { const e = document.querySelector('[data-acct-net]'); return e ? e.innerText.replace(/\s+/g, ' ') : ''; });
  ok(/10\.00/.test(net) && /120\.00/.test(net) && /باقي عليه إلك/.test(net), '⑥ كشف الحساب: مستحق 10 · صندوق 130 ⇒ باقي عليه 120: ' + net.slice(0, 160));
  await o.pg.evaluate(() => { GMTSettlements.statement(); }); await o.pg.waitForTimeout(400);
  const st = await o.pg.evaluate(() => { const e = document.querySelector('[data-stmt]'); return e ? { rows: e.querySelectorAll('tr').length, net: (e.querySelector('[data-stmt-net]') || {}).innerText || '' } : null; });
  ok(st && st.rows >= 2 && /120\.00/.test(st.net) && /إلك عند النقطة/.test(st.net), '⑦ الكشف التفصيلي: عمولة + مبيعات + صافي 120 عليه: ' + JSON.stringify(st).slice(0, 160));
  await o.pg.evaluate(() => document.getElementById('st-dlg')?.remove());
  await o.pg.evaluate(() => { try { switchTab('transfers'); } catch (_) {} }); await o.pg.waitForTimeout(800);
  const vis = await o.pg.evaluate((bk) => { const b = document.querySelector('[data-quick-withdraw="' + bk + '"]'); return !!b && b.offsetParent !== null; }, BK);
  ok(vis, '⑤ زرّ «💵 سجّل سحب» ظاهر على بطاقة الصندوق بلا فتح التفاصيل');
  await o.browser.close();
  // ⑧ «📜 كشفي» بنقطة البيع: نفس الحسبة (statementCore) · مبيع + عمولة + صافي
  await seed();
  { const { browser, pg, errs } = await H.open('pos.html', { init: H.STAFF_INIT, w: 390, mobile: true, wait: 7000 });
    const vis = await pg.evaluate(() => !!document.getElementById('gmt-mystmt-btn'));
    await pg.evaluate(() => { try { branch = { key: 'daraa', name: 'درعا' }; } catch (_) {} openMyStatement(); });
    await pg.waitForSelector('[data-stmt-net]', { timeout: 10000 }).catch(() => {});
    const r = await pg.evaluate(() => { const e = document.querySelector('#gmt-mystmt [data-stmt]'); return e ? { t: e.innerText.replace(/\s+/g, ' '), net: (e.querySelector('[data-stmt-net]') || {}).innerText || '' } : null; });
    const eq = await pg.evaluate(() => { const e = document.querySelector('#gmt-mystmt [data-stmt]'); const sel = e && e.querySelector('[data-stmt-mon]');
      return e ? { sel: sel ? sel.value : '', eq: (e.querySelector('[data-stmt-eq]') || {}).innerText || '', pnet: (e.querySelector('[data-stmt-pnet]') || {}).innerText || '' } : null; });
    ok(vis && r && /فاتورة T-1/.test(r.t) && /120\.00/.test(r.net), '⑧ «📜 كشفي» بنقطة البيع: مبيع T-1 + صافي 120: ' + (r ? r.net.slice(0, 120) : 'لا نافذة'));
    ok(eq && /^W:/.test(eq.sel) && /مبيعات/.test(eq.eq) && /130\.00/.test(eq.eq) && /عليك تسلّم للإدارة/.test(r.net) && /120\.00/.test(r.net), '⑨ B1897/B1900: الافتراضي أسبوع التحاسب · «➕ دخل كمبيع 130» · الصافي = صندوق − عمولة باقية ⇐ «لازم تحوّل 120»: ' + JSON.stringify(eq).slice(0, 220));
    await pg.evaluate(() => { const s = document.querySelector('#gmt-mystmt [data-stmt-mon]'); const o = [...s.options].find(o => /^W:/.test(o.value) && o.value < s.value); if (o) { s.value = o.value; s.dispatchEvent(new Event('change')); } });
    const old = await pg.evaluate(() => (document.querySelector('#gmt-mystmt [data-stmt]') || {}).innerText || '');
    ok(/ما في حركات/.test(old) || !/فاتورة T-1/.test(old), '⑨ أسبوع سابق: حركات هالأسبوع ما بتطلع فيه');
    await pg.evaluate(() => document.getElementById('gmt-mystmt')?.remove());
    // ⑩ B1896: شاشة الإحصائيات لحالها (بلا منتجات تحتها) + قوائم بالسحب لجنب
    await pg.evaluate(() => openBranchStats()); await pg.waitForSelector('#bs-tabs button', { timeout: 10000 }).catch(() => {});
    const sv = await pg.evaluate(() => ({ on: document.body.classList.contains('pos-stats-on'), prods: (() => { const v = document.getElementById('v-products'); return v ? getComputedStyle(v).display : 'x'; })(), tabs: [...document.querySelectorAll('#bs-tabs button')].map(b => b.textContent), panes: document.querySelectorAll('#bs-panes > section').length,
      sales: ((document.querySelector('#bs-panes > section[data-bs-pane="1"]') || {}).innerText || '') }));
    ok(sv.on && sv.prods === 'none' && sv.tabs.length === 6 && sv.panes === 6 && /T-1/.test(sv.sales), '⑩ B1896: الإحصائيات بلا منتجات تحتها · ٦ قوائم (ملخّص/مبيعات/مرتجعات/سحوبات/عمولات/مصاريف) · المبيعات فيها T-1: ' + JSON.stringify(sv).slice(0, 220));
    await pg.evaluate(() => document.querySelector('#bs-tabs [data-bs-tab="3"]').click()); await pg.waitForTimeout(700);
    const on = await pg.evaluate(() => (document.querySelector('#bs-tabs button.on') || {}).dataset?.bsTab);
    await pg.evaluate(() => closeBranchStats());
    const back = await pg.evaluate(() => !document.body.classList.contains('pos-stats-on') && getComputedStyle(document.getElementById('v-products')).display !== 'none');
    ok(on === '3' && back, '⑩ كبسة تبويب «السحوبات» بتنقل للقائمة · «إغلاق» بيرجّع المنتجات');
    ok(!errs.filter(e => !/404|400|Failed|favicon|ERR_/.test(e)).length, '⑧ بلا أخطاء JS بنقطة البيع');
    await browser.close(); }
  console.log(fail ? 'FAIL ' + fail + ' / ' + (pass + fail) : 'ALL PASS (' + pass + ')');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
