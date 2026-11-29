// (seq A1228 «دراسة تأثيراته شو بتعلق فيه») أثر ACC #١ على لوحة المحاسبة: «تكاليف غير مدفوعة» بتحسب حسب حالة كلّ تكلفة + «✅ تسجيل الدفع» بيمرق من setCostState (الدفتر)
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  const [P] = await H.call('/rest/v1/import_log', [{ inv_number: 'EU-T-88', inv_type: 'germany', status: 'arrived', supplier: 'DE', currency: 'USD', total_amount: 1000, cost_shipping: 80, cost_customs: 20, cash_payment: 1000, costs_paid: false,
    cost_status: { cost_shipping: { state: 'paid', paid_at: '2026-11-29', src: 'box' }, cost_customs: { state: 'unpaid' } }, items_snapshot: [] }]);
  const { browser, pg, errs } = await H.open('admin_pos.html', { w: 390, h: 844, mobile: true, wait: 6000, init: H.ADMIN_INIT + ' window.GMT_BOX={cash:100000};' });
  const due = await pg.evaluate(async id => { await loadPurchases(); const p = allPurchases.find(x => String(x.id) === String(id)); return { due: _costsDueOf(p), html: purchaseCostsPendingRowHtml(p) }; }, P.id);
  ok(Math.abs(due.due - 20) < 0.01, 'الباقي = الجمارك بس (20$) — الشحن مدفوع مسبقاً (كانت 100$ لأنّو costs_paid=false): ' + due.due);
  ok(/data-acc-cst="cost_customs"/.test(due.html) && /⏳/.test(due.html) && /✅/.test(due.html), 'بطاقة الفاتورة بتبيّن حالة كلّ تكلفة (✅ الشحن · ⏳ الجمارك)');
  await pg.evaluate(id => { window.__mpc = 'run'; markPurchaseCostsPaid(String(id)).then(() => { window.__mpc = 'done'; }, e => { window.__mpc = 'err ' + e.message; }); }, P.id);
  await pg.waitForTimeout(1200);
  const asked = await pg.evaluate(() => { const o = [...document.querySelectorAll('.gmtask-ov')].find(v => /من وين المصاري/.test(v.innerText)); if (!o) return false; const b = [...o.querySelectorAll('button')].find(x => /ضخّ منّي/.test(x.textContent)); if (b) b.click(); return !!b; });
  ok(asked, 'الكاش ما بيكفّي ⇐ سأل «من وين المصاري؟» (جاوبنا: 💼 ضخّ منّي)');
  for (let i = 0; i < 40 && (await pg.evaluate(() => window.__mpc).catch(() => 'closed')) === 'run'; i++) await pg.waitForTimeout(500);
  const d = await H.call('/__dump', undefined, 'GET'), row = d.import_log.find(x => x.id === P.id);
  const cs = typeof row.cost_status === 'string' ? JSON.parse(row.cost_status) : row.cost_status;
  ok(cs.cost_customs.state === 'paid' && cs.cost_shipping.state === 'paid' && row.costs_paid === true, '«✅ تسجيل الدفع» ⇐ الجمارك صارت مدفوعة (والشحن ضلّ) · costs_paid=true');
  const led = (d.gmt_expenses || []).filter(e => /\[PO:/.test((e.note || '') + (e.title || '')) && !e.voided).reduce((s, e) => s + Number(e.amount), 0);
  ok(Math.abs(led - 1100) < 0.01, 'الدفتر = 1000 بضاعة + 80 شحن + 20 جمارك = 1100: ' + led);
  const real = errs.filter(e => !/Failed to load resource/.test(e)); ok(!real.length, 'لا أخطاء JS ' + real.slice(0, 2).join(' / '));
  await browser.close();
  console.log(fails ? 'FAIL ' + fails + ' / ' + (pass + fails) : 'ALL PASS (' + pass + ')'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
