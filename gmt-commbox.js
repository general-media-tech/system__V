/* ═══════════════════════════════════════════════════════════════════════════
   gmt-commbox.js — GMTCommBox «العمولة بمربّعات ملوّنة» (POS-F41 · المالك seq 2513: «شو العمولات اللي سحبها أو ما سحبها
   بانتظار سحب، لازم يكون كلّها مربّع») — نفس حساب نقطة البيع (posCommGroups) لشاشة الإدارة. عرض بس: ما بيكتب شي.
     GMTCommBox.groups(comms, invoices, transfers) ⇒ { L: فاتورة فاتورة, sum: { wait|got|cust|ask|back: { v, n } } }
     GMTCommBox.squares(sum)                       ⇒ HTML المربّعات (كبسة ⇐ data-commsq)
     GMTCommBox.open({ comms, invoices, transfers, branchName(key), filter })
   ═══════════════════════════════════════════════════════════════════════════ */
(function (g) {
  'use strict';
  if (g.GMTCommBox) return;
  var C = { wait: ['ناطرة سحب', '#6d28d9', '#f5f3ff', '#7c3aed'], got: ['انقبضت', '#047857', '#ecfdf5', '#6ee7b7'],
    cust: ['ناطرة الزبون يدفع', '#b45309', '#fffbeb', '#fbbf24'], ask: ['ناطرة موافقتك', '#475569', '#f8fafc', '#cbd5e1'], back: ['رجعت البيعة', '#64748b', '#f8fafc', '#cbd5e1'] };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function r2(v) { return Math.round(v * 100) / 100; }
  function money(v) { return r2(v).toFixed(2) + ' $'; }
  function cnt(n) { return !n ? 'ما في شي' : n === 1 ? 'فاتورة وحدة' : n === 2 ? 'فاتورتين' : n + (n <= 10 ? ' فواتير' : ' فاتورة'); }
  function groups(comms, invs, trs) {
    var no = {}, box = {}, by = {}, sum = {};
    (invs || []).forEach(function (i) { no[String(i.id)] = i; });
    (trs || []).forEach(function (t) { if (t.settlement_id != null && t.status !== 'cancelled' && g.GMTCash && GMTCash.kindOf(t) === 'comm_box') box[String(t.settlement_id)] = 1; });
    (comms || []).filter(function (c) { return !c.zeroed; }).forEach(function (c) {
      var st = c.awaiting_collection ? 'cust' : !c.approved ? 'ask' : c.paid ? 'got' : 'wait', k = c.invoice_id + '|' + st;
      var x = by[k] = by[k] || { st: st, sum: 0, n: 0, inv: no[String(c.invoice_id)] || null, branch: c.branch_key || '', who: c.cashier_name || '', at: '', from: '' };
      x.sum = r2(x.sum + (Number(c.amount) || 0)); x.n++;
      var at = String((st === 'got' && c.paid_at) || c.created_at || ''); if (at > x.at) x.at = at;
      if (st === 'got') x.from = c.paid_from === 'branch_box' || box[String(c.settlement_id)] ? 'من الصندوق' : 'من الإدارة';
    });
    var L = Object.keys(by).map(function (k) { return by[k]; });
    L.forEach(function (x) { if (Math.abs(x.sum) < 0.005) x.st = 'back'; });
    L.forEach(function (x) { var s = sum[x.st] = sum[x.st] || { v: 0, n: 0 }; s.v = r2(s.v + x.sum); s.n++; });
    return { L: L.sort(function (a, b) { return b.at.localeCompare(a.at); }), sum: sum };
  }
  function squares(sum, on) {
    return '<div data-commsq-row style="display:grid;grid-template-columns:repeat(auto-fit,minmax(132px,1fr));gap:8px;margin:0 0 12px">' + ['wait', 'got', 'cust', 'ask'].map(function (k) {
      var x = (sum || {})[k] || { v: 0, n: 0 }, c = C[k]; if (!x.n && k !== 'wait' && k !== 'got') return '';
      return '<button type="button" data-commsq="' + k + '" aria-pressed="' + (on === k) + '" style="text-align:start;font:inherit;cursor:pointer;min-height:64px;border-radius:14px;padding:9px 12px;border:' + (on === k ? 3 : 2) + 'px solid ' + c[3] + ';background:' + c[2] + ';color:' + c[1] + '">' +
        '<small style="display:block;font-size:12px;font-weight:800">' + (k === 'wait' || k === 'got' ? 'عمولات ' : '') + c[0] + '</small><b dir="ltr" style="display:block;font-size:19px;font-weight:900;text-align:right">' + money(x.v) + '</b><i style="font-style:normal;font-size:11px;font-weight:700">' + cnt(x.n) + '</i></button>';
    }).join('') + '</div>';
  }
  function open(o) {
    if (!g.GMTModal) return null; o = o || {};
    var G = groups(o.comms, o.invoices, o.transfers), f = o.filter || '', m = g.GMTModal.open({ id: 'gmt-commbox', size: 'md', title: 'عمولات النقاط' + (o.title ? ' — ' + o.title : '') });
    var bn = o.branchName || function (k) { return k; };
    function draw() {
      var X = G.L.filter(function (x) { return !f || x.st === f; });
      m.setBody(squares(G.sum, f) + (X.length ? X.map(function (x) {
        var c = C[x.st], i = x.inv;
        return '<div data-cb-row="' + x.st + '" style="display:flex;gap:10px;align-items:center;border:1.5px solid ' + c[3] + ';background:' + c[2] + ';border-radius:12px;padding:9px 12px;margin-bottom:7px"><span style="flex:1;min-width:0;font-weight:800;font-size:13px;overflow-wrap:anywhere">' +
          esc(bn(x.branch)) + ' · ' + (i ? 'فاتورة ' + esc(i.inv_number || '') : 'عمولة بلا فاتورة') + (i && i.customer_name ? ' · ' + esc(i.customer_name) + (window.GMTCustFile ? GMTCustFile.icon(i.customer_phone, i.customer_name) : '') : '') +
          '<small style="display:block;font-size:11.5px;font-weight:700;color:' + c[1] + '">' + c[0] + (x.from ? ' ' + x.from : '') + ' · ' + esc(x.at ? new Date(x.at).toLocaleDateString('en-GB', { day: 'numeric', month: 'numeric' }) : '') + (x.who ? ' · ' + esc(x.who) : '') + '</small></span><b dir="ltr" style="color:' + c[1] + ';white-space:nowrap">' + money(x.sum) + '</b></div>';
      }).join('') : '<div style="padding:18px;text-align:center;font-weight:800;color:#64748b">ما في عمولات هون</div>'));
      [].forEach.call(m.body.querySelectorAll('[data-commsq]'), function (b) { b.onclick = function (e) { e.stopPropagation(); var k = b.dataset.commsq; f = f === k ? '' : k; draw(); var n = m.body.querySelector('[data-commsq="' + k + '"]'); if (n) n.focus({ preventScroll: true }); }; });
    }
    draw(); return m;
  }
  g.GMTCommBox = { groups: groups, squares: squares, open: open };
})(window);
