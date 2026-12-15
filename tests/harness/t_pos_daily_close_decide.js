// (POS-S01l · B1926) تقفيل اليوم: مصير العجز (كسر/على الموظّف/اتركه) بوضع الأدمن بس · الموظّف ما بيشوف · صفّ وحيد بـbranch_transfers
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  const { browser, pg, errs } = await H.open('pos.html', { init: H.ADMIN_INIT, w: 390, h: 900, mobile: true, wait: 6000 });
  const r = await pg.evaluate(async () => {
    const R = {}, sleep = ms => new Promise(x => setTimeout(x, ms));
    window.__bt = []; window.__toasts = [];
    window.showToast = (m, t) => { window.__toasts.push(String(m)); };
    window.open = () => ({ document: { write() {}, close() {} }, focus() {}, print() {} });
    if (!branch || !branch.key) branch = { key: 'alp', name: 'فرع حلب' };
    window.fetch = async (u, o) => { u = String(u); const json = a => ({ ok: true, status: 200, json: async () => a, text: async () => JSON.stringify(a) });
      if (/branch_transfers/.test(u) && o && o.method === 'POST') { window.__bt.push(JSON.parse(o.body)); return json([{ id: 1 }]); }
      if (/gmt_daily_closes/.test(u)) return o && o.method === 'POST' ? { ok: true, status: 201, json: async () => [], text: async () => '' } : json([]);
      return json([]); };
    const mk = () => { _dcData = { branchKey: 'alp', branchName: 'فرع حلب', warn: [], box: { expected: 100, cashReceived: 100, collected: 0, transferred: 0, cashExpenses: 0, balance: 100 }, S: { salesTotal: 100, invCount: 1, cashSales: 100, creditSales: 0, refunds: 0, discounts: 0, coupons: 0, commissions: 0, expenses: 0 } }; renderDailyCloseModal(); };
    // موظّف
    sessionStorage.removeItem('gmt_admin_mode'); mk(); document.getElementById('dc-counted').value = '90'; dcUpdateVariance();
    R.empBtns = document.querySelectorAll('[data-dc-pick]').length;
    // أدمن + عجز
    sessionStorage.setItem('gmt_admin_mode', '1'); mk(); document.getElementById('dc-counted').value = '90'; dcUpdateVariance();
    R.admBtns = document.querySelectorAll('[data-dc-pick]').length;
    // زيادة ⇒ ما في أزرار
    document.getElementById('dc-counted').value = '110'; dcUpdateVariance(); R.surplusBtns = document.querySelectorAll('[data-dc-pick]').length;
    // على الموظّف بلا ملاحظة ⇒ مرفوض
    document.getElementById('dc-counted').value = '90'; dcUpdateVariance(); dcPick('emp_debt'); await saveDailyClose(); R.noNoteWrites = window.__bt.length;
    // كسر ⇒ صفّ واحد
    document.getElementById('dc-note').value = 'فرق عدّ'; dcPick('kasr'); await saveDailyClose(); await sleep(400);
    R.rows = window.__bt.map(x => ({ type: x.type, amount: x.amount, bk: x.branch_key })); R.toasts = window.__toasts.slice(-3);
    // اتركه ⇒ ما بيكتب
    mk(); window.__bt.length = 0; document.getElementById('dc-counted').value = '90'; dcUpdateVariance(); await saveDailyClose(); await sleep(300); R.leaveWrites = window.__bt.length;
    return R;
  });
  ok(r.empBtns === 0, 'الموظّف ما بيشوف أزرار مصير العجز');
  ok(r.admBtns === 3, 'الأدمن بيشوف ٣ أزرار عند العجز: ' + r.admBtns);
  ok(r.surplusBtns === 0, 'زيادة ⇒ ما في أزرار');
  ok(r.noNoteWrites === 0, '«على الموظّف» بلا ملاحظة ⇒ مرفوض بلا كتابة');
  ok(r.rows.length === 1 && r.rows[0].type === 'kasr' && r.rows[0].amount === 10 && r.rows[0].bk === 'alp', 'كسر ⇒ صفّ واحد kasr بالفرق ١٠: ' + JSON.stringify(r.rows));
  ok(r.leaveWrites === 0, '«اتركه» ⇒ ما بيكتب');
  const real = errs.filter(e => !/Failed to load resource/.test(e)); ok(!real.length, 'لا أخطاء JS: ' + JSON.stringify(real).slice(0, 200));
  await browser.close(); console.log(fails ? 'FAIL ' + fails : 'ALL PASS (' + pass + ')'); process.exit(fails ? 1 : 0);
})();
