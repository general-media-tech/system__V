// SH-D04 (n..r) — دخان النوافذ المرحَّلة لـGMTModal(raw): الفتح ⇒ غلاف GMTModal بنفس id القديم ⇒ الإغلاق القديم (el.remove) بيفكّ التكديس وقفل التمرير
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const CASES = {
  'admin_pos.html': [['openBranchNames', 'bn-ov'], ['openStatement', 'gmt-stmt'], ['openCustomerProfile', 'cust-profile', '0999111222'], ['showOnboarding', 'onboard-overlay', true]],
};
(async () => {
  for (const [page, list] of Object.entries(CASES)) {
    await H.seed();
    const { browser, pg, errs } = await H.open(page, { init: H.ADMIN_INIT, w: 1366, h: 900, mobile: false, wait: 5500 });
    for (const [fn, id, arg] of list) {
      const r = await pg.evaluate(async ({ fn, id, arg }) => {
        if (typeof window[fn] !== 'function') return { missing: true };
        try { const p = window[fn](arg); if (p && p.then) await p.catch(() => {}); } catch (e) { return { err: String(e).slice(0, 80) }; }
        await new Promise(r => setTimeout(r, 400));
        const el = document.getElementById(id); const res = { found: !!el, raw: !!el && el.className === 'gmt-modal-raw', count: GMTModal.count(), locked: document.body.classList.contains('gmt-modal-open') };
        if (el) el.remove(); await new Promise(r => setTimeout(r, 80));
        res.after = GMTModal.count(); res.unlocked = !document.body.classList.contains('gmt-modal-open'); return res;
      }, { fn, id, arg });
      ok(r.found && r.raw && r.count >= 1 && r.locked && r.after === 0 && r.unlocked, page + ' · ' + fn + ' ⇐ #' + id + ': ' + JSON.stringify(r));
    }
    const bad = errs.filter(e => !/Failed to load resource/.test(e)); ok(bad.length === 0, page + ': لا أخطاء JS ' + JSON.stringify(bad.slice(0, 2)));
    await browser.close();
  }
  console.log(fails ? 'FAIL ' + fails : 'ALL PASS (' + pass + ')'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
