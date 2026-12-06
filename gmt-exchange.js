/* (POS-D01 · الخطّ٢ م٥ ب٢ · seq A1390 «كمل») 🔁 الاستبدال بنقطة البيع = مرتجع + بيع بفرق السعر — من شاشة المرتجع
   الدراسة (حسب_الأداة.md ⇐ POS-D01): ما في نوع فاتورة جديد ولا مسار مال جديد — مساران مفحوصين:
   ① «🔁 استبدال» بشاشة المرتجع ⇐ نفس «تأكيد الإرجاع» (المخزون · عكس العمولة · إلغاء الكفالة · أرقام الأجهزة · دين الأصل) ⇐ فاتورة R-…
      بـpaid_amount = −النقد الراجع
   ② بعدها مباشرة: الشريط «🔁 استبدال» فوق كلّ الشاشات برصيد الزبون (= النقد اللي كان رح يرجعله) ⇐ يضيف البضاعة الجديدة ⇐ نفس «حفظ الفاتورة»
      والفاتورة الجديدة مدفوعة كاملة (الرصيد جزء من الدفع) + ملاحظة «🔁 استبدال من #… · رصيد …».
   ⇐ الصندوق = −الرصيد + الجديدة = **الفرق** بالضبط · العمولة: عكس القديمة + عمولة الجديدة · الكفالة: القديمة انلغت والجديدة بتنعمل عادي.
   الشريط بيقلّ للكاشير «خود من الزبون X» أو «رجّعله X» · «✕ إلغاء الاستبدال» ⇐ المرتجع بيضل وبيقلّه «رجّعله الرصيد كاش».
   GMTExchange.begin({ refundNo, refundId, origNo, origId, credit, debt, customer, phone, items }) · credit() · note(total) · done() · cancel() · active() */
(function (global) {
  'use strict';
  var doc = global.document, KEY = 'gmt_pos_exchange', A = null, tick = null;
  function r2(n) { return Math.round((Number(n) || 0) * 100) / 100; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function toast(m, k) { try { (global.showToast || function () {})(m, k || 'inf'); } catch (_) {} }
  function save() { try { if (A) sessionStorage.setItem(KEY, JSON.stringify(A)); else sessionStorage.removeItem(KEY); } catch (_) {} }
  function total() { try { if (typeof global.computeOrderLinkedTotal === 'function') return r2(global.computeOrderLinkedTotal().finalTotal); } catch (_) {} try { return r2(global.cartTotal()); } catch (_) { return 0; } }
  function audit(action, reason, meta) { try { if (global.GMTAudit && GMTAudit.log) GMTAudit.log({ action: action, entity: 'invoices', entityId: A && A.refundId, entityName: '🔁 استبدال من #' + (A && A.origNo || ''), sovereign: false, reason: reason, meta: meta || {} }); } catch (_) {} }

  function bar() {
    var b = doc.getElementById('exch-bar');
    if (!A) { if (b) { b.remove(); doc.body.style.paddingTop = ''; } if (tick) { clearInterval(tick); tick = null; } return; }
    if (!b) {
      b = doc.createElement('div'); b.id = 'exch-bar'; b.setAttribute('role', 'status');
      b.style.cssText = 'position:fixed;top:0;left:0;right:0;z-index:9000;direction:rtl;display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:7px 10px;background:#ecfeff;border-bottom:2px solid #0891b2;color:#164e63;font:800 12.5px Cairo,system-ui,sans-serif;box-shadow:0 2px 8px rgba(0,0,0,.08)';
      doc.body.appendChild(b);
    }
    var t = total(), diff = r2(t - A.credit);
    var due = !t ? '➕ ضيف البضاعة الجديدة للسلّة' : diff > 0.004 ? '💵 خود من الزبون <b data-exch-due>$' + diff.toFixed(2) + '</b>' : diff < -0.004 ? '↩️ رجّع للزبون <b data-exch-back>$' + (-diff).toFixed(2) + '</b>' : '✅ بلا فرق';
    b.innerHTML = '<span style="font-size:16px">🔁</span><span style="flex:1;min-width:190px">استبدال #' + esc(String(A.origNo).split('#').pop()) + ' · رصيد <b data-exch-credit>$' + A.credit.toFixed(2) + '</b>' +
      (t ? ' · الجديدة $' + t.toFixed(2) : '') + ' ⇐ ' + due + '</span>' +
      '<button type="button" data-exch-cancel title="إلغاء الاستبدال — المرتجع بيضل وبترجّعله رصيده كاش" style="background:#fff;border:1.5px solid #0891b2;color:#0e7490;border-radius:9px;padding:4px 10px;font:inherit;cursor:pointer">✕ إلغاء</button>';
    b.querySelector('[data-exch-cancel]').onclick = function () { cancel(); };
    try { doc.body.style.paddingTop = b.offsetHeight + 'px'; } catch (_) {}   /* ما يغطّي راس الصفحة */
  }
  function start() { bar(); if (!tick) tick = setInterval(bar, 900); }

  function begin(o) {
    o = o || {};
    A = { refundNo: o.refundNo || '', refundId: o.refundId || null, origNo: o.origNo || '', origId: o.origId || null, credit: r2(Math.max(0, o.credit)), debt: r2(o.debt),
          customer: o.customer || '', phone: o.phone || '', items: o.items || [], at: new Date().toISOString(), lastTotal: null };
    save();
    try { var n = doc.getElementById('custName'); if (n && !n.value.trim() && A.customer) n.value = A.customer; var p = doc.getElementById('custPhone'); if (p && !p.value.trim() && A.phone) p.value = A.phone; } catch (_) {}
    audit('pos_exchange_start', 'رصيد $' + A.credit.toFixed(2) + (A.debt > 0 ? ' · انلغى من الدين $' + A.debt.toFixed(2) : '') + ' · ' + (A.items || []).join('، '), { refund: A.refundNo, original: A.origId });
    start();
    toast('🔁 المرتجع انحفظ — ضيف البضاعة الجديدة، والرصيد ($' + A.credit.toFixed(2) + ') بينحسب من الدفع', 'ok');
    return A;
  }
  function credit() { return A ? A.credit : 0; }
  /* ملاحظة الفاتورة الجديدة (بتنكتب بالحفظ) */
  function note(grand) {
    if (!A) return '';
    A.lastTotal = r2(grand); save();
    var d = r2(A.lastTotal - A.credit);
    return '🔁 استبدال من #' + A.origNo + ' · مرتجع ' + A.refundNo + ' · رصيد $' + A.credit.toFixed(2) + ' · ' + (d > 0.004 ? 'قبضنا الفرق $' + d.toFixed(2) : d < -0.004 ? 'رجّعنا للزبون $' + (-d).toFixed(2) : 'بلا فرق');
  }
  function done() {
    if (!A) return null;
    var t = A.lastTotal != null ? A.lastTotal : total(), d = r2(t - A.credit), x = A;
    audit('pos_exchange_done', 'الجديدة $' + t.toFixed(2) + ' − رصيد $' + x.credit.toFixed(2) + ' = ' + (d >= 0 ? 'قبضنا $' + d.toFixed(2) : 'رجّعنا $' + (-d).toFixed(2)), { refund: x.refundNo, original: x.origId, diff: d });
    A = null; save(); bar();
    try { global.GMTAsk && GMTAsk.alert((d > 0.004 ? '💵 خود من الزبون: $' + d.toFixed(2) : d < -0.004 ? '↩️ رجّع للزبون: $' + (-d).toFixed(2) : '✅ بلا فرق — ما في مصاري'), { title: '🔁 الاستبدال خلص' }); } catch (_) {}
    return { total: t, credit: x.credit, diff: d };
  }
  async function cancel() {
    if (!A) return;
    var ok = true;
    try { if (global.GMTAsk && GMTAsk.confirm) ok = await GMTAsk.confirm('تلغي الاستبدال؟ المرتجع ' + A.refundNo + ' بيضل محفوظ ⇐ رجّع للزبون رصيده كاش: $' + A.credit.toFixed(2), { title: '🔁 إلغاء الاستبدال', okText: 'إلغاء ورجّعتله المصاري' }); } catch (_) {}
    if (!ok) return;
    audit('pos_exchange_cancel', 'انلغى الاستبدال ⇐ رجع للزبون $' + A.credit.toFixed(2) + ' كاش (المرتجع ضلّ)', { refund: A.refundNo });
    toast('↩️ انلغى الاستبدال — رجّع للزبون $' + A.credit.toFixed(2) + ' (المرتجع محفوظ)', 'inf');
    A = null; save(); bar();
  }
  /* بعد تحديث الصفحة بنص الاستبدال ⇐ بيرجع الشريط */
  try { var s = sessionStorage.getItem(KEY); if (s) { A = JSON.parse(s); if (A && A.credit != null) { if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', start); else start(); } else A = null; } } catch (_) { A = null; }

  global.GMTExchange = { begin: begin, credit: credit, note: note, done: done, cancel: cancel, active: function () { return A; }, paint: bar };
})(window);
