// ACC-F34 — أوّل يوم بالسنة الجديدة: الشاشات بتفتح بلا أخطاء، الأرقام بتاخد السنة الجديدة، والسجلّ المالي ما بيفتح على أصفار.
const H = require('./h.js'); let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const NOW = new Date('2027-01-01T07:30:00Z');
const open = async f => { const o = await H.open('robots.txt', { init: H.ADMIN_INIT + ";try{localStorage.setItem('gmt_admin_onboard_v2','1');localStorage.setItem('tour_done_admin','true')}catch(e){}", w: 1366, h: 900, wait: 50, mobile: false }); await o.ctx.clock.install({ time: NOW }); o.errs.length = 0; await o.pg.goto(H.BASE + f, { waitUntil: 'domcontentloaded' }); await o.pg.waitForTimeout(5000); return o; };
(async () => {
  await H.seed(); const Q = ['pos.html', 'orders.html', 'purchase.html', 'home.html', 'inventory.html', 'sales_log.html', 'admin_pos.html'], R = {};
  await Promise.all([0, 1, 2].map(async () => { for (let f; (f = Q.shift());) { const o = await open(f);
    R[f] = await o.pg.evaluate(async () => { const g = {}; try { g.inv = buildInvNumber(7); } catch (_) {} try { g.ord = generateSerialCode(251); } catch (_) {} try { g.imp = await nextInvNum('IMP'); } catch (_) {} return { g, bad: (document.body.innerText.match(/NaN|Invalid Date/g) || []).length }; });
    R[f].errs = o.errs.filter(x => !/Failed to load|status of|ERR_/.test(x));
    if (f === 'admin_pos.html') R.books = await o.pg.evaluate(async () => { const S = ms => new Promise(r => setTimeout(r, ms)), out = {}, box = () => document.querySelector('[data-books]'), yr = () => box().querySelector('[data-bk-year]').value, inv = at => ({ id: at, inv_number: 'A', total: 90, paid_amount: 90, remaining_amount: 0, sale_type: 'نقدي', payment_status: 'paid', created_at: at, branch_key: 'haleb' });
      const go = async (c, op) => { GMTBooks.open(() => c, op); await S(1800); }, shut = async () => { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await S(300); if (box()) box()._gmtClose ? box()._gmtClose() : box().remove(); };
      await go({ invoices: [inv('2026-12-20T10:00:00Z')], expenses: [] }); out.y1 = yr(); out.note = !!box().querySelector('[data-bk-newyear]'); out.opts = [...box().querySelectorAll('[data-bk-year] option')].map(x => x.textContent).join();
      const s = box().querySelector('[data-bk-year]'); s.value = '2027'; s.dispatchEvent(new Event('change', { bubbles: true })); await S(200); out.pick = yr(); out.pickNote = !!box().querySelector('[data-bk-newyear]'); await shut();
      await go({ invoices: [inv('2026-12-20T10:00:00Z'), inv('2027-01-01T06:00:00Z')], expenses: [] }); out.y2 = yr(); out.note2 = !!box().querySelector('[data-bk-newyear]'); await shut();
      return out; }).catch(e => ({ e: e.message.slice(0, 200) }));
    await o.browser.close(); } }));
  for (const f of Object.keys(R).filter(k => k !== 'books')) ok(!R[f].bad && !R[f].errs.length, f + ' بيفتح نضيف' + (R[f].errs[0] ? ' ' + R[f].errs[0].slice(0, 120) : ''));
  ok(/01-01-2027#000007/.test(R['pos.html'].g.inv) && /01-01-2027#000251/.test(R['orders.html'].g.ord) && /^IMP-2027-\d{4}$/.test(R['purchase.html'].g.imp), 'أرقام الفاتورة والأوردر والشراء بالسنة الجديدة: ' + [R['pos.html'].g.inv, R['orders.html'].g.ord, R['purchase.html'].g.imp].join(' · '));
  const b = R.books; ok(b.y1 === '2026' && b.note && /2027/.test(b.opts), 'السجلّ المالي: ٢٠٢٧ بلا حركات ⇒ بيفتح على ٢٠٢٦ وبيقولها، و٢٠٢٧ بالقائمة ' + JSON.stringify(b));
  ok(b.pick === '2027' && !b.pickNote, 'اختيار ٢٠٢٧ باليد بيثبت'); ok(b.y2 === '2027' && !b.note2, 'أوّل حركة بـ٢٠٢٧ ⇒ بيفتح عليها');
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('CRASH', e.message); process.exit(1); });
