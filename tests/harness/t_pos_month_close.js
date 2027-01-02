// (POS-S01k) 🔒 قفل الشهر + حارس GMTCashTx: لقطة month_close فريدة · حركة بتاريخ شهر مقفول مرفوضة · شهر تاني/فرع تاني/بلا أقفال ⇐ تمرّ · القفل مرّتين مرفوض.
const H = require('./h.js');
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) { pass++; console.log('  ✔ ' + m); } else { fail++; console.log('  ✘ ' + m); } };
const BK = 'daraa';
(async () => {
  await H.seed();
  const { browser, pg, errs } = await H.open('admin_pos.html', { init: H.ADMIN_INIT + `;window.GMTSandbox={active:true};`, w: 390, h: 860, wait: 6000 });
  await pg.waitForFunction(() => window.branches && window.branches.length && window.GMTSettlements && window.GMTCashTx, null, { timeout: 20000 }).catch(() => {});
  // ١) الحارس (نقيّ): بلا أقفال ⇐ يمرّ
  const g = await pg.evaluate(async (bk) => {
    const calls = []; const send = async (m, u, b) => { calls.push(b); return [b]; };
    const row = (o) => Object.assign({ branch_key: bk, type: 'kasr', amount: 5, kind: 'x' }, o);
    const out = {};
    window.__gmtCashLocks = {};
    out.free = await GMTCashTx.post(send, row({ transfer_date: '2026-11-20' }));
    window.__gmtCashLocks = { [bk]: ['2026-11'] };
    const n0 = calls.length;
    out.locked = await GMTCashTx.post(send, row({ transfer_date: '2026-11-20' }));
    out.lockedByCreated = await GMTCashTx.post(send, row({ created_at: '2026-11-03T10:00:00Z' }));
    out.sent = calls.length - n0;
    out.otherMonth = await GMTCashTx.post(send, row({ transfer_date: '2026-12-02' }));
    out.otherBranch = await GMTCashTx.post(send, row({ branch_key: 'homs', transfer_date: '2026-11-20' }));
    return out;
  }, BK);
  ok(g.free && g.free.ok !== false, 'بلا أقفال ⇐ الحركة تمرّ');
  ok(g.locked && g.locked.ok === false && g.locked.locked === '2026-11' && /مقفول/.test(g.locked.text || ''), 'تاريخ داخل شهر مقفول ⇐ مرفوضة برسالة');
  ok(g.lockedByCreated && g.lockedByCreated.ok === false, 'نفس الشي بـcreated_at');
  ok(g.sent === 0, 'المرفوضة ما انبعتت للخادم');
  ok(g.otherMonth && g.otherMonth.ok !== false, 'شهر تاني (تصحيح بالشهر الحالي) ⇐ يمرّ');
  ok(g.otherBranch && g.otherBranch.ok !== false, 'فرع تاني ⇐ يمرّ');
  // ٢) لقطة month_close من الواجهة
  await pg.evaluate((bk) => { window.__gmtCashLocks = {}; return GMTSettlements.open(bk); }, BK); await pg.waitForTimeout(700);
  const fire = (month) => pg.evaluate(async (m) => {
    await GMTSettlements.closePeriod('month'); await new Promise(r => setTimeout(r, 300));
    const el = document.getElementById('cp-month'); el.value = m; el.dispatchEvent(new Event('change')); await new Promise(r => setTimeout(r, 300));
    document.getElementById('cp-go').click(); await new Promise(r => setTimeout(r, 1200));
    return { err: (document.getElementById('cp-err') || {}).textContent || '', dlg: !!document.getElementById('st-dlg') };
  }, month);
  await fire('2026-11');
  /* say() نافذة تأكيد (GMTAsk.alert) ⇐ نضغط موافق حتى ينتهي render() وينزل S.busy قبل الفتح التاني */
  await pg.waitForSelector('.gmtask-ov button', { timeout: 5000 }).catch(() => {});
  await pg.evaluate(() => { const b = document.querySelector('.gmtask-ov button'); if (b) b.click(); });
  await pg.waitForTimeout(2000);
  let d = await H.call('/__dump', undefined, 'GET');
  const mc = (d.gmt_settlements || []).filter(s => s.kind === 'month_close' && s.branch_key === BK);
  ok(mc.length === 1 && String(mc[0].period_from).startsWith('2026-11-01') && String(mc[0].period_to).startsWith('2026-11-30'), 'قفل نوفمبر ⇐ لقطة month_close وحدة (١→٣٠)');
  const lk = await pg.evaluate((bk) => (window.__gmtCashLocks || {})[bk] || [], BK);
  ok(lk.includes('2026-11'), 'الأقفال بالصفحة اتحدّثت');
  // ٣) قفل مرّتين ⇐ مرفوض بلا لقطة تانية
  const r2 = await fire('2026-11');
  d = await H.call('/__dump', undefined, 'GET');
  ok(/مقفول/.test(r2.err) && (d.gmt_settlements || []).filter(s => s.kind === 'month_close').length === 1, 'القفل مرّتين ⇒ مرفوض برسالة (لقطة وحدة): ' + r2.err);
  // ٤) شهر ما خلص ⇐ مرفوض
  const r3 = await fire(new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Damascus' }).slice(0, 7))   /* الشهر الجاري من التاريخ — كان 2026-12 ثابت وخلص */;
  ok(/ما خلص/.test(r3.err), 'شهر جاري ⇒ ما بينقفل: ' + r3.err);
  // ٥) (POS-S01k) الكشف بيقول «مقفول وما تغيّر شي»، وإذا انضاف/انلغى شي بتاريخ الشهر بعد القفل ⇒ تحذير بالرقم قبل وبعد
  const view = () => pg.evaluate(async (bk) => {
    const d = document.createElement('div'); document.body.appendChild(d);
    GMTSettlements.statementMount(d, GMTSettlements.statementRows(bk, ''), 'كشف', { month: '2026-11' }); await new Promise(r => setTimeout(r, 900));
    const e = d.querySelector('[data-stmt-lock]'), o = { st: e && e.getAttribute('data-stmt-lock'), t: e ? e.innerText.replace(/\s+/g, ' ') : '' };
    const m = d.querySelector('[data-stmt-mon]'); m.value = '2026-12'; m.dispatchEvent(new Event('change')); await new Promise(r => setTimeout(r, 200)); o.dec = !!d.querySelector('[data-stmt-lock]');
    d.style.display = 'none'; return o;
  }, BK);
  let v = await view();
  ok(v.st === 'ok' && /مقفول/.test(v.t) && /ما تغيّر شي/.test(v.t) && !v.dec, 'شهر مقفول بلا تعديل ⇒ أخضر · الشهر المفتوح بلا شارة: ' + v.t);
  await pg.evaluate((bk) => { allInvoices.push({ id: 99001, branch_key: bk, inv_number: '#late', total: 70, paid_amount: 70, sale_type: 'نقدي', customer_name: 'متأخّر', created_at: '2026-11-15T10:00:00Z' }); window.allInvoices = allInvoices; }, BK);
  v = await view();
  ok(v.st === 'changed' && /المبيع النقدي/.test(v.t) && /رصيد الإقفال/.test(v.t) && /→/.test(v.t) && /70\.00/.test(v.t), 'فاتورة انكتبت بتاريخ شهر مقفول ⇒ ⚠️ قبل → بعد: ' + v.t.slice(0, 220));
  ok(!errs.filter(e => !/404|400|Failed|favicon|ERR_/.test(e)).length, 'بلا أخطاء JS: ' + errs.slice(0, 2).join(' | '));
  await browser.close();
  console.log(fail ? 'FAIL ' + fail + ' / ' + (pass + fail) : 'ALL PASS (' + pass + ')');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
