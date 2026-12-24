// (بروفة ١/١ · seq 2590) فترة التحاسب: عمولة من الشهر الماضي ما اندفعت ⇒ الفترة بتبلّش منها · بلا قديم ⇒ أوّل الشهر · تاريخ اختاره الأدمن ما بيتغيّر.
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed(); const { browser, pg, errs } = await H.open('admin_pos.html', { init: H.ADMIN_INIT, w: 390, h: 844, wait: 5000 });
  const go = o => pg.evaluate(o => { GMTClock.today = () => '2027-01-01'; const c = (id, at, x) => Object.assign({ id, branch_key: 'daraa', cashier_name: 'سامر', amount: 10, approved: true, paid: false, approved_at: at, created_at: at }, x);
    window.allComm = [c(1, '2026-12-15T10:00:00Z', { paid: true }), c(2, '2026-12-20T22:30:00Z'), c(3, '2026-12-31T09:00:00Z')].filter(x => o.old || x.paid); document.querySelectorAll('[id="settl-ov"]').forEach(x => x._stClose && x._stClose());
    GMTSettlements.open('daraa'); if (o.set) { const f = document.getElementById('st-from'); f.value = o.set; f.onchange({ target: f }); }
    return { from: document.getElementById('st-from').value, to: document.getElementById('st-to').value }; }, o);
  let r = await go({ old: true }); ok(r.from === '2026-12-21' && r.to === '2027-01-01', 'عمولات كانون الأول لسّا ما اندفعت ⇒ الفترة من ' + r.from + ' لـ' + r.to + ' (بيوم دمشق)');
  await pg.evaluate(() => { GMTSettlements.doSettle(); }); await pg.waitForTimeout(600); const t = await pg.evaluate(() => (document.getElementById('st-dlg') || {}).innerText || '');
  ok(/2 فاتورة/.test(t) && /\$20\.00/.test(t), 'والتسوية فيها العمولتين 20$'); await pg.evaluate(() => { const d = document.getElementById('st-dlg'); d && d._gmtClose && d._gmtClose(); });
  r = await go({ old: false }); ok(r.from.endsWith('-01'), 'ما في قديم ⇒ من أوّل الشهر: ' + r.from);
  r = await go({ old: true, set: '2026-12-25' }); ok(r.from === '2026-12-25', 'تاريخ اختاره الأدمن بيضلّ: ' + r.from);
  const js = errs.filter(e => !/Failed to load|favicon|status of/.test(e)); ok(!js.length, 'بلا أخطاء ' + js.slice(0, 1));
  await browser.close(); console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
