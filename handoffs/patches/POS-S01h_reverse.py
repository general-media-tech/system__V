p='gmt-staff.js'; s=open(p,encoding='utf-8').read()
o="""          ${sentHtml(S.branchKey)}"""
n="""          ${sentHtml(S.branchKey)}
          ${movesHtml(S.branchKey)}"""
assert s.count(o)==1; s=s.replace(o,n)
o="""  async function doWithdraw(prefill) {
    prefill = prefill || {};"""
n="""  /* ══ (POS-S01h · A1804 «ما فيها اخطاء» · دستور: لا حذف للمال) ↩️ عكس حركة صندوق غلط ══
     صفّ reversal بـkind='reversal:<id>' (GMTCash بيعكس أثرها) · سبب إجباري · فحص «ما انعكست قبل» من الخادم ·
     عكس comm_box ⇐ صفّ عمولة موجب origin_key='unpay:<id>' (دين العمولة بيرجع) · الأصل بيضلّ بالسجلّ مشطوب. */
  const TYPE_AR = { remit: 'سحب للإدارة', drawing: 'مسحوبات شخصية', comm_box: 'عمولة من الصندوق', kasr: 'كسر', emp_debt: 'من جيب الموظّف', collection: 'تحصيل', expense: 'مصروف', reversal: '↩️ عكس' };
  function reversedSet(list) {
    const set = new Set();
    (list || []).forEach((t) => { if (t.type === 'reversal') { const m = /^reversal:(.+)$/.exec(String(t.kind || '')); if (m) set.add(String(m[1])); if (t.reversed_of) set.add(String(t.reversed_of)); } });
    return set;
  }
  function movesHtml(branchKey) {
    const L = (window.allTransfers || []).filter((t) => t.branch_key === branchKey && t.status !== 'cancelled')
      .sort((a, b) => String(b.created_at || '').localeCompare(String(a.created_at || ''))).slice(0, 25);
    if (!L.length) return '';
    const rev = reversedSet(window.allTransfers);
    return `<details id="st-moves" style="border:1.5px solid #e2e8f0;border-radius:14px;padding:8px 12px;margin-bottom:14px;">
      <summary style="cursor:pointer;font-size:13px;font-weight:900;color:#0f172a;">🧾 حركات الصندوق (آخر ${L.length}) — ↩️ عكس حركة غلط</summary>
      ${L.map((t) => {
        const done = rev.has(String(t.id)), isRev = t.type === 'reversal', canRev = !done && !isRev && t.status === 'received';
        return `<div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px;padding:6px 0;border-top:1px dashed #e2e8f0;font-size:12px;${done ? 'opacity:.55;' : ''}">
          <b dir="ltr" style="min-width:64px;${done ? 'text-decoration:line-through;' : ''}">${money(t.amount)}</b>
          <span style="flex:1;min-width:140px;color:#475569;">${esc(TYPE_AR[t.type] || t.type || 'حركة')}${t.status === 'pending' ? ' · ⏳ بالطريق' : ''} · ${esc(String(t.created_at || '').slice(0, 10))}${t.note ? '<br><small>' + esc(String(t.note).slice(0, 110)) + '</small>' : ''}${done ? '<br><small style="color:#b91c1c;font-weight:800;">↩️ معكوسة</small>' : ''}</span>
          ${canRev ? `<button data-rev="${esc(t.id)}" style="background:#fff;border:1px solid #fca5a5;color:#b91c1c;border-radius:8px;padding:4px 9px;font-family:inherit;font-weight:800;cursor:pointer;">↩️ عكس</button>` : ''}
        </div>`;
      }).join('')}
    </details>`;
  }
  async function reverseMove(id) {
    const t = (window.allTransfers || []).find((x) => String(x.id) === String(id)); if (!t) return;
    if (t.type === 'reversal' || t.status !== 'received') return say('هالحركة ما بتنعكس (ناطرة أو عكس أصلاً)');
    const ask = window.GMTAsk && GMTAsk.prompt ? GMTAsk.prompt : (m) => Promise.resolve(window.prompt(m));
    const why = String(await ask('↩️ عكس «' + (TYPE_AR[t.type] || t.type) + '» ' + money(t.amount) + '\\nليش؟ (إجباري — الأصل بيضلّ بالسجلّ مشطوب)') || '').trim();
    if (!why) return;
    if (S.busy) return; S.busy = true;
    try {
      const fresh = await window.sb('GET', `/rest/v1/branch_transfers?branch_key=eq.${encodeURIComponent(t.branch_key)}&type=eq.reversal&select=id,kind,reversed_of`);
      if (reversedSet(Array.isArray(fresh) ? fresh.map((x) => Object.assign({ type: 'reversal' }, x)) : []).has(String(t.id))) throw new Error('هالحركة انعكست قبل (من جهاز تاني) — حدّث الصفحة');
      const r = await cashPost({ branch_key: t.branch_key, type: 'reversal', kind: 'reversal:' + t.id, status: 'received', amount: Math.abs(Number(t.amount) || 0),
        note: '↩️ عكس ' + (TYPE_AR[t.type] || t.type) + ' ' + money(t.amount) + ' — ' + why, transfer_date: today(), confirmed_by: 'admin', settlement_id: t.settlement_id || null,
        transfer_number: 'REV-' + String(t.id).slice(0, 8) + '-' + Date.now().toString(36) });
      const r0 = Array.isArray(r) ? r[0] : r; if (r0) (window.allTransfers = window.allTransfers || []).push(r0);
      if (t.type === 'comm_box') {   /* العمولة رجعت دين على الإدارة */
        const stamped = (window.allComm || []).filter((c) => t.settlement_id && String(c.settlement_id) === String(t.settlement_id) && c.paid);
        const first = stamped[0];
        if (first) {
          const row = { invoice_id: first.invoice_id, branch_key: t.branch_key, amount: Math.abs(Number(t.amount) || 0), approved: true, approved_at: new Date().toISOString(), paid: false, zeroed: false,
            cashier_name: first.cashier_name || null, origin_key: 'unpay:' + t.id, note: '↩️ رجعت العمولة دين — عكس دفعها من الصندوق · ' + why, created_by: 'admin' };
          const c = await window.sb('POST', '/rest/v1/invoice_commissions', row, { Prefer: 'return=representation' });
          const c0 = Array.isArray(c) ? c[0] : c; if (c0) (window.allComm = window.allComm || []).push(c0);
        }
      }
      try { window.GMTAudit && GMTAudit.log && GMTAudit.log({ action: 'pos_cash_reverse', target: t.branch_key, detail: (t.type || '') + ' ' + money(t.amount) + ' · ' + why }); } catch (_) {}
      await say('↩️ انعكست — ' + money(t.amount));
      render();
    } catch (e) { await say('تعذّر العكس: ' + ((e && e.message) || e)); }
    finally { S.busy = false; }
  }
  async function doWithdraw(prefill) {
    prefill = prefill || {};"""
assert s.count(o)==1; s=s.replace(o,n)
o="""    try { wireSent(ov); } catch (_) {}"""
n="""    try { wireSent(ov); } catch (_) {}
    try { ov.querySelectorAll('[data-rev]').forEach((b) => { b.onclick = () => reverseMove(b.dataset.rev); }); } catch (_) {}"""
assert s.count(o)==1; s=s.replace(o,n)
s=s.replace("rejectSent, sentRows };","rejectSent, sentRows, reverseMove };")
open(p,'w',encoding='utf-8').write(s)
print('ok')
