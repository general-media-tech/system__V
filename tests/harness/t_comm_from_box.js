// POS-F48 (المالك 2809 · 2860): الموافقة على العمولة ⇒ بتنزل من صندوق النقطة حركة لحالها، مرّة وحدة، وبس إذا الزبون دافع والصندوق بيكفّي
const H = require('./h.js'); let bad = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) bad++; };
(async () => {
  await H.seed(); await H.call('/__opts', { box_fn: true }); const B = 'daraa', at = new Date().toISOString();
  for (const t of ['invoices', 'branch_transfers', 'invoice_commissions', 'gmt_settlements']) { const D0 = await H.call('/__dump', undefined, 'GET'); for (const x of (D0[t] || []).filter(x => x.branch_key === B)) await H.call('/rest/v1/' + t + '?id=eq.' + x.id, undefined, 'DELETE').catch(() => {}); }
  const inv = (no, total, o) => Object.assign({ inv_number: no, customer_name: 'زبون ' + no, total, paid_amount: total, remaining_amount: 0, branch_key: B, payment_status: 'paid', sale_type: 'نقدي', created_at: at }, o);
  const com = (i, amount, o) => Object.assign({ invoice_id: i.id, branch_key: B, amount, approved: false, paid: false, awaiting_collection: false, zeroed: false, created_at: at }, o);
  const add = async (i, a, o) => { const [I] = await H.call('/rest/v1/invoices', [i]); const [C] = await H.call('/rest/v1/invoice_commissions', [com(I, a, o)]); return [I, C]; };
  const [I1, C1] = await add(inv('A1', 100), 10);
  const { browser, pg, errs } = await H.open('admin_pos.html', { init: H.ADMIN_INIT, w: 1280, h: 900, mobile: false, wait: 7000 });
  const db = async () => { const D = await H.call('/__dump', undefined, 'GET'), t = (D.branch_transfers || []).filter(x => x.branch_key === B && x.status !== 'cancelled'), v = (D.invoices || []).filter(x => x.branch_key === B), c = (D.invoice_commissions || []).filter(x => x.branch_key === B);
    const cash = await pg.evaluate(([v, t]) => { const x = GMTCash.expected(v, t); return x.balance != null ? x.balance : x.expected; }, [v, t]); return { cash: Math.round(cash * 100) / 100, cb: t.filter(x => x.type === 'comm_box').map(x => Number(x.amount)), c, st: (D.gmt_settlements || []).filter(x => x.branch_key === B).length }; };
  const load = () => pg.evaluate(async () => { for (const f of ['loadInvoices', 'loadCommissions', 'loadTransfers']) if (typeof window[f] === 'function') await window[f](); });
  const approve = async (C, a) => { await load(); return pg.evaluate(async ([id, b, a]) => { window.sendAdminTG = async t => { window.__tg = t; }; try { sendAdminTG = window.sendAdminTG; } catch (_) {} let x = allComm.find(c => String(c.id) === String(id)); if (!x) { const r = await sb('GET', '/rest/v1/invoice_commissions?id=eq.' + id); allComm.push(r[0]); } await quickApproveCommission(id, b, a); return window.__tg || ''; }, [C.id, B, a]); };
  const pay = () => pg.evaluate(b => GMTSettlements.payCommBox(b).catch(e => ({ err: e.message })), B), of = (d, C) => d.c.find(x => x.id === C.id);
  const s0 = await db(); const tg = await approve(C1, 10), d1 = await db();
  ok(s0.cash === 100 && d1.cash === 90 && d1.cb.join() === '10' && of(d1, C1).paid && of(d1, C1).paid_from === 'branch_box', 'بيعة 100 وعمولتها 10 ⇒ الصندوق 100 ⇐ 90، حركة وحدة: ' + JSON.stringify([s0.cash, d1.cash, d1.cb]));
  ok(/نزل 10\.00\$ عمولة من صندوق/.test(tg), 'رسالة الفرع بتقول إنّها نزلت'); 
  const [p1, p2] = await Promise.all([pay(), pay()]), d2 = await db(); ok(d2.cash === 90 && d2.cb.length === 1 && !p1.paid && !p2.paid, 'إعادة/كبستين ⇒ ما بتنزل مرّة تانية');
  const [, C2] = await add(inv('A2', 50, { paid_amount: 20, remaining_amount: 30, payment_status: 'partial', sale_type: 'آجل' }), 5); const c2 = (await db()).cash; await approve(C2, 5); const d3 = await db(); ok(!of(d3, C2).paid && of(d3, C2).approved && d3.cash === c2, 'الزبون ضلّ عليه ⇒ معتمدة وما بتنزل');
  await H.call('/rest/v1/branch_transfers', [{ branch_key: B, type: 'remit', status: 'received', amount: d3.cash - 3, created_at: at }]);
  const [, C3] = await add(inv('A3', 4), 8); const c3 = (await db()).cash; await approve(C3, 8); const d4 = await db(); ok(!of(d4, C3).paid && d4.cash === c3 && c3 === 7, 'الصندوق 7 والعمولة 8 ⇒ ما بيصير سالب، بتضلّ إلو عند الإدارة: ' + d4.cash);
  const [, C4] = await add(inv('A4', 60), 6); await approve(C4, 6); const d5 = await db(); ok(of(d5, C3).paid && of(d5, C4).paid && d5.cash === 53, 'أوّل بيعة بيكفّي فيها ⇒ القديمة أوّل وبعدها الجديدة: 7+60−8−6 = ' + d5.cash);
  const [I5] = await H.call('/rest/v1/invoices', [inv('A5', 0)]); await H.call('/rest/v1/invoice_commissions', [com(I5, -4, { approved: true, approved_at: at })]); const [, C6] = await add(inv('A6', 100), 10); await approve(C6, 10); const d6 = await db(); ok(of(d6, C6).paid && d6.cash === 53 + 100 - 6 && d6.cb.slice(-1)[0] === 6, 'عمولة مرتجع −4 ⇒ بتنخصم من الجاية (10 ⇐ 6): ' + d6.cash);
  await H.call('/__opts', { box_fn: false }); const [, C7] = await add(inv('A7', 100), 9); const c7 = (await db()).cash; await approve(C7, 9); const d7 = await db(); ok(of(d7, C7).approved && !of(d7, C7).paid && d7.cash === c7, 'التنزيل ما زبط ⇒ الموافقة بتضلّ والصندوق ما بيتغيّر');
  ok(d7.c.filter(x => x.paid).reduce((t, x) => t + Number(x.amount), 0) === d7.cb.reduce((t, x) => t + x, 0), 'مجموع العمولات المقبوضة = مجموع اللي نزل من الصندوق');
  const e = errs.filter(x => !/Failed to load|status of|favicon|ERR_/.test(x)); ok(!e.length, 'بلا أخطاء ' + e.slice(0, 1));
  await browser.close(); console.log(bad ? 'FAIL ' + bad + ' / ' + n : 'ALL PASS (' + n + ')'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('CRASH', e.message.slice(0, 400)); process.exit(1); });
