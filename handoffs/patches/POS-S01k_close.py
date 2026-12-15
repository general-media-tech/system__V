p='gmt-staff.js'; s=open(p,encoding='utf-8').read()
o="""              💵 سحب من الصندوق
            </button>
          </div>"""
n="""              💵 سحب من الصندوق
            </button>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px;">
            <button onclick="GMTSettlements.closePeriod('week')" style="flex:1;min-width:130px;background:#eef2ff;color:#3730a3;border:1.5px solid #c7d2fe;border-radius:11px;padding:10px;font-family:inherit;font-weight:900;font-size:12.5px;cursor:pointer;">🗓️ تقفيل أسبوع</button>
            <button onclick="GMTSettlements.closePeriod('month')" style="flex:1;min-width:130px;background:#fff7ed;color:#9a3412;border:1.5px solid #fed7aa;border-radius:11px;padding:10px;font-family:inherit;font-weight:900;font-size:12.5px;cursor:pointer;">🔒 اقفل الشهر</button>
          </div>"""
assert s.count(o)==1, s.count(o); s=s.replace(o,n)
# locks from history
o="""      const rows = await window.sb('GET', `/rest/v1/gmt_settlements?branch_key=eq.${encodeURIComponent(S.branchKey)}&order=created_at.desc&limit=40`);"""
n="""      const rows = await window.sb('GET', `/rest/v1/gmt_settlements?branch_key=eq.${encodeURIComponent(S.branchKey)}&order=created_at.desc&limit=40`);
      try { await loadLocks(S.branchKey); } catch (_) {}"""
assert s.count(o)==1; s=s.replace(o,n)
s=s.replace("""        const icon = wd ? '💵' : r.kind === 'single' ? '💜' : r.kind === 'week_close' ? '🗓️' : '🧾';
        const label = wd ? 'سحب من الصندوق' : r.kind === 'single' ? 'دفع عمولة مفردة' : r.kind === 'week_close' ? 'تقفيل أسبوع' : 'تسوية دورية';""","""        const icon = wd ? '💵' : r.kind === 'single' ? '💜' : r.kind === 'week_close' ? '🗓️' : r.kind === 'month_close' ? '🔒' : '🧾';
        const label = wd ? 'سحب من الصندوق' : r.kind === 'single' ? 'دفع عمولة مفردة' : r.kind === 'week_close' ? 'تقفيل أسبوع ' + esc(String(r.period_from || '').slice(5) + '←' + String(r.period_to || '').slice(5)) : r.kind === 'month_close' ? 'قفل شهر ' + esc(String(r.period_from || '').slice(0, 7)) : 'تسوية دورية';""")
o="""  async function doWithdraw(prefill) {
    prefill = prefill || {};"""
n="""  /* ══ (POS-S01k · A1805 «سجل كل شهر وموازنه في اخر السنه» · A1838 «تقفيل اسبوعي … بايع 288 ومحول 250 باقي عليك سبعه … عادي مبالغ مدوره»)
     🗓️ تقفيل الأسبوع: لقطة وكشف للمشاركة — ما بيقفل الكتابة · الباقي بيترحّل.
     🔒 قفل الشهر: لقطة فريدة لكلّ فرع/شهر + حارس بـGMTCashTx.post بيرفض حركة بتاريخ شهر مقفول (التصحيح بتاريخ الشهر الحالي). */
  async function loadLocks(branchKey) {
    const rows = await window.sb('GET', `/rest/v1/gmt_settlements?branch_key=eq.${encodeURIComponent(branchKey)}&kind=eq.month_close&select=period_from`);
    const L = window.__gmtCashLocks = window.__gmtCashLocks || {};
    L[branchKey] = (Array.isArray(rows) ? rows : []).map((r) => String(r.period_from || '').slice(0, 7)).filter(Boolean);
    return L[branchKey];
  }
  function ymd(d) { return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); }
  function periodSummary(branchKey, from, to) {
    const C = window.GMTCash; if (!C) throw new Error('GMTCash مو محمّل');
    const end = to + 'T99';   /* شامل آخر يوم */
    const w = (x) => String((x && (x.transfer_date || x.created_at || x.date)) || '');
    const inP = (x) => { const v = w(x); return v >= from && v < end; };
    const invs = (window.allInvoices || []).filter((i) => i.branch_key === branchKey);
    const trs = (window.allTransfers || []).filter((t) => t.branch_key === branchKey);
    const pi = invs.filter(inP), pt = trs.filter(inP);
    const r = C.expected(pi, pt), opening = C.asOf(invs, trs, from).balance, closing = C.asOf(invs, trs, end).balance;
    const neg = (k) => r2(-(r.byType[k] || 0));
    const comms = (window.allComm || []).filter((c) => c.branch_key === branchKey && !c.zeroed && inP(c));
    return {
      from, to, invoices: pi.filter((i) => !String(i.customer_name || '').startsWith('[تدريب]')).length,
      sales: r2(r.cashReceived), commissions: r2(comms.reduce((s, c) => s + (Number(c.amount) || 0), 0)),
      commBox: neg('comm_box'), sent: r2(neg('remit') + neg('drawing')), inTransit: r2(r.inTransit),
      expenses: r2(r.cashExpenses), other: r2(neg('kasr') + neg('emp_debt') - (r.collected || 0)), reversals: r2(r.reversals || 0),
      opening: r2(opening), closing: r2(closing),
    };
  }
  function summaryText(b, P, kind) {
    const title = kind === 'month' ? '🔒 قفل شهر ' + P.from.slice(0, 7) : '🗓️ تقفيل أسبوع ' + P.from + ' ← ' + P.to;
    return [title + ' · ' + (b.display_name || S.branchKey),
      'بعت بـ: ' + money(P.sales) + ' (' + P.invoices + ' فاتورة)',
      'عمولاتك: ' + money(P.commissions) + (P.commBox ? ' — منها قبضتها من الصندوق ' + money(P.commBox) : ''),
      'حوّلت للإدارة: ' + money(P.sent) + (P.inTransit ? ' · بالطريق ' + money(P.inTransit) : ''),
      P.expenses ? 'مصاريف: ' + money(P.expenses) : '',
      P.reversals ? 'تصحيحات: ' + money(P.reversals) : '',
      'بالصندوق أوّل الفترة: ' + money(P.opening),
      (P.closing >= 0 ? 'باقي عليك (بالصندوق): ' : 'الإدارة سحبت زيادة: ') + money(Math.abs(P.closing)) + ' — بيترحّل للفترة الجاية'].filter(Boolean).join('\\n');
  }
  async function closePeriod(kind) {
    kind = kind === 'month' ? 'month' : 'week';
    const b = (window.branches || []).find((x) => x.key_name === S.branchKey) || {};
    const now = new Date();
    const prevM = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const defMonth = prevM.getFullYear() + '-' + String(prevM.getMonth() + 1).padStart(2, '0');
    const W = { month: defMonth, to: ymd(now), from: ymd(new Date(now.getTime() - 6 * 864e5)) };
    const range = () => {
      if (kind === 'week') return [W.from, W.to];
      const [y, m] = W.month.split('-').map(Number); const last = new Date(y, m, 0).getDate();
      return [W.month + '-01', W.month + '-' + String(last).padStart(2, '0')];
    };
    dialog(`<div style="font-family:'Cairo',sans-serif;direction:rtl;">
      <div style="font-size:15px;font-weight:900;margin-bottom:8px;">${kind === 'month' ? '🔒 قفل الشهر' : '🗓️ تقفيل أسبوع'} — ${esc(b.display_name || S.branchKey)}</div>
      ${kind === 'month'
        ? `<label style="font-size:11px;font-weight:800;">الشهر</label><input id="cp-month" type="month" value="${W.month}" style="width:100%;box-sizing:border-box;border:1.5px solid #e5e7eb;border-radius:10px;padding:8px;font-family:inherit;margin-bottom:8px;">`
        : `<div style="display:flex;gap:6px;margin-bottom:8px;"><input id="cp-from" type="date" value="${W.from}" style="flex:1;border:1.5px solid #e5e7eb;border-radius:10px;padding:8px;font-family:inherit;"><input id="cp-to" type="date" value="${W.to}" style="flex:1;border:1.5px solid #e5e7eb;border-radius:10px;padding:8px;font-family:inherit;"></div>`}
      <pre id="cp-sum" style="white-space:pre-wrap;background:#f8fafc;border:1.5px solid #e2e8f0;border-radius:12px;padding:10px 12px;font-family:inherit;font-size:12.5px;font-weight:700;line-height:1.9;margin:0 0 8px;"></pre>
      ${kind === 'month' ? '<div style="font-size:11px;color:#9a3412;font-weight:800;margin-bottom:8px;">بعد القفل: ما بتنكتب حركة صندوق بتاريخ هالشهر — أيّ تصحيح بينكتب بتاريخ الشهر الحالي وبيبان بكشفه.</div>' : '<div style="font-size:11px;color:#3730a3;font-weight:800;margin-bottom:8px;">التقفيل الأسبوعي كشف ولقطة بس — ما بيقفل شي · الباقي بيترحّل.</div>'}
      <div id="cp-err" style="min-height:1.1em;color:#b91c1c;font-size:12px;font-weight:800;"></div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px;">
        <button id="cp-go" style="flex:2;min-width:140px;background:${kind === 'month' ? '#9a3412' : '#3730a3'};color:#fff;border:none;border-radius:11px;padding:11px;font-family:inherit;font-weight:900;cursor:pointer;">${kind === 'month' ? '🔒 اقفل الشهر' : '✅ سجّل التقفيل'}</button>
        <button id="cp-share" style="flex:1;min-width:90px;background:#ecfdf5;color:#047857;border:1.5px solid #a7f3d0;border-radius:11px;padding:11px;font-family:inherit;font-weight:900;cursor:pointer;">📤 مشاركة</button>
        <button id="cp-x" style="background:#f1f5f9;border:none;border-radius:11px;padding:11px 14px;font-family:inherit;font-weight:800;cursor:pointer;">إغلاق</button>
      </div></div>`);
    const $ = (id) => document.getElementById(id);
    let P = null;
    const upd = () => {
      if ($('cp-month')) W.month = $('cp-month').value || W.month;
      if ($('cp-from')) { W.from = $('cp-from').value || W.from; W.to = $('cp-to').value || W.to; }
      const [f, t] = range();
      try { P = periodSummary(S.branchKey, f, t); $('cp-sum').textContent = summaryText(b, P, kind); $('cp-err').textContent = ''; }
      catch (e) { P = null; $('cp-err').textContent = (e && e.message) || String(e); }
    };
    ['cp-month', 'cp-from', 'cp-to'].forEach((id) => { const el = $(id); if (el) el.onchange = el.oninput = upd; });
    upd();
    $('cp-x').onclick = () => $('st-dlg')?.remove();
    $('cp-share').onclick = async () => {
      const txt = $('cp-sum').textContent;
      try { if (navigator.share) { await navigator.share({ text: txt }); return; } } catch (_) {}
      try { await navigator.clipboard.writeText(txt); say('✅ انسخ الكشف — الصقه بالواتساب'); } catch (_) { window.open('https://wa.me/?text=' + encodeURIComponent(txt), '_blank'); }
    };
    $('cp-go').onclick = async () => {
      if (!P || S.busy) return; S.busy = true;
      const btn = $('cp-go'); btn.disabled = true;
      try {
        const kd = kind === 'month' ? 'month_close' : 'week_close';
        if (kind === 'month') {
          const locks = await loadLocks(S.branchKey);
          if (locks.includes(P.from.slice(0, 7))) throw new Error('شهر ' + P.from.slice(0, 7) + ' مقفول من قبل');
          if (P.to >= ymd(new Date())) throw new Error('ما بينقفل شهر لسا ما خلص');
        }
        const cp = commParts(S.branchKey, '');
        const rec = await nextNo({ branch_key: S.branchKey, cashier_name: null, kind: kd, period_from: P.from, period_to: P.to,
          comm_total: P.commissions, paid_amount: P.commBox, withdraw_amount: P.sent, cash_before: P.opening, cash_after: P.closing,
          owed_after: r2(cp.approved + cp.negative), invoice_count: P.invoices, note: summaryText(b, P, kind).split('\\n').slice(1).join(' · '), created_by: 'admin', snapshot: { summary: P } });
        if (kind === 'month') await loadLocks(S.branchKey);
        try { window.GMTAudit && GMTAudit.log && GMTAudit.log({ action: 'pos_' + kd, target: S.branchKey, detail: rec.settlement_no + ' · ' + P.from + '→' + P.to }); } catch (_) {}
        $('st-dlg')?.remove();
        await say('✅ ' + (kind === 'month' ? 'انقفل الشهر ' : 'انسجّل التقفيل ') + rec.settlement_no);
        render();
      } catch (e) { $('cp-err').textContent = (e && e.message) || String(e); btn.disabled = false; }
      finally { S.busy = false; }
    };
  }
  async function doWithdraw(prefill) {
    prefill = prefill || {};"""
assert s.count(o)==1; s=s.replace(o,n)
s=s.replace("rejectSent, sentRows, reverseMove };","rejectSent, sentRows, reverseMove, closePeriod, periodSummary, loadLocks };")
open(p,'w',encoding='utf-8').write(s)
# guard in gmt-core
p='gmt-core.js'; s=open(p,encoding='utf-8').read()
o="""  async function post(send, row, opts) {
    opts = opts || {};
    var body = opts.raw ? Object.assign({}, row) : fill(row);"""
n="""  /* (POS-S01k) حارس الشهر المقفول: حركة صندوق بتاريخ شهر مقفول لهالفرع ⇐ مرفوضة (التصحيح بتاريخ الشهر الحالي) */
  function lockedMonth(row) {
    try {
      var L = window.__gmtCashLocks && row && window.__gmtCashLocks[row.branch_key];
      if (!L || !L.length) return null;
      var m = String(row.transfer_date || row.created_at || '').slice(0, 7);
      return m && L.indexOf(m) >= 0 ? m : null;
    } catch (_) { return null; }
  }
  async function post(send, row, opts) {
    opts = opts || {};
    var lk = lockedMonth(row);
    if (lk) return { ok: false, locked: lk, text: '🔒 شهر ' + lk + ' مقفول — سجّل التصحيح بتاريخ الشهر الحالي' };
    var body = opts.raw ? Object.assign({}, row) : fill(row);"""
assert s.count(o)==1; s=s.replace(o,n)
s=s.replace("  window.GMTCashTx = { fill: fill, post: post, uniq: uniq };","  window.GMTCashTx = { fill: fill, post: post, uniq: uniq, lockedMonth: lockedMonth };")
open(p,'w',encoding='utf-8').write(s)
print('ok')
