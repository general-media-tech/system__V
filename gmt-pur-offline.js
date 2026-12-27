/* gmt-pur-offline.js — GMTPurOffline: المشتريات بلا إنترنت (PUR-F94 · المالك seq 2955)
   ما منعيد تنفيذ الشراء لحالنا (بيمسّ المخزون ووسطي الكلفة والصندوق): بلا نت منحفظ النموذج عالجهاز،
   ولمّا يرجع النت «افتحها» بتعبّي النافذة وبتنحفظ بزرّ الحفظ العادي بكلّ فحوصه.
   فاتورة الاستيراد مسودّتها محفوظة من قبل (GMTDraft). */
(function (g) {
  'use strict';
  if (g.GMTPurOffline) return;
  var KEY = 'gmt_pur_offline_v1', doc = g.document, opened = '';
  var FIELDS = ['ins-branch', 'ins-date', 'ins-sup-inv', 'ins-supplier', 'ins-sup-phone', 'ins-sup-address', 'ins-sup-contact', 'ins-sector', 'ins-notes', 'ins-cash-payment', 'ins-currency', 'ins-payer', 'ins-receive', 'ins-expenses', 'ins-ship-co', 'ins-ship-tn'];
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  function list() { try { return JSON.parse(g.localStorage.getItem(KEY) || '[]') || []; } catch (_) { return []; } }
  function store(a) { g.localStorage.setItem(KEY, JSON.stringify(a)); paint(); }
  var offline = function () { return !!(g.navigator && g.navigator.onLine === false); };
  var say = function (m, t) { if (typeof g.toast === 'function') g.toast(m, t); };

  /* أوّل زرّ الحفظ: بلا نت ⇒ منمسكها هون (true) */
  function hold(kind) {
    if (!offline()) return false;
    if (kind === 'ship') { try { g.GMTDraft && g.GMTDraft.save(); } catch (_) {} say('⏳ بلا إنترنت — الفاتورة محفوظة مسودّة على هالجهاز. احفظها لمّا يرجع النت.', 'warn'); return true; }
    if (typeof insEditId !== 'undefined' && insEditId) { say('تعديل فاتورة محفوظة بدّه إنترنت — خلّي النافذة مفتوحة.', 'err'); return true; }
    var form = {}; FIELDS.forEach(function (id) { var el = doc.getElementById(id); if (el) form[id] = el.value; });
    var nm = doc.querySelector('#instantModal [data-payer-name]');
    var total = insCart.reduce(function (s, c) { return s + (Number(c.qty) || 0) * (Number(c.unitPrice) || 0); }, 0);
    var rec = { id: opened || 'PUR-' + Date.now().toString(36), at: new Date().toISOString(), cart: insCart, form: form, payer: nm ? nm.value : '', label: (form['ins-supplier'] || 'بلا مورّد') + ' · ' + insCart.length + ' صنف · ' + total.toFixed(2) };
    try { store(list().filter(function (x) { return x.id !== rec.id; }).concat([rec])); } catch (_) { say('ذاكرة الجهاز مليانة — خلّي النافذة مفتوحة', 'err'); return true; }
    opened = ''; say('⏳ انحفظت فاتورة الشراء على هالجهاز — لمّا يرجع النت افتحها واحفظها', 'ok');
    if (typeof g.closeInstantModal === 'function') g.closeInstantModal();
    return true;
  }
  function open(id) {
    var rec = list().filter(function (x) { return x.id === id; })[0]; if (!rec) return;
    g.openInstantModal(); opened = id;
    insCart = rec.cart;
    FIELDS.forEach(function (f) { var el = doc.getElementById(f); if (!el || rec.form[f] == null) return; el.value = rec.form[f]; if (f === 'ins-payer' && el.onchange) el.onchange(); });
    var nm = doc.querySelector('#instantModal [data-payer-name]'); if (nm) nm.value = rec.payer || '';
    g.renderInsCart();
  }
  /* نجح الحفظ العادي ⇒ منشطب المحفوظة */
  function done() { if (!opened) return; var id = opened; opened = ''; store(list().filter(function (x) { return x.id !== id; })); }

  function paint() {
    var a = list(), box = doc.getElementById('gmt-pur-off');
    if (!a.length) { if (box) box.remove(); return; }
    if (!box) {
      box = doc.createElement('div'); box.id = 'gmt-pur-off'; box.setAttribute('dir', 'rtl');
      box.style.cssText = 'margin:8px 12px;border:1px solid #fcd34d;background:#fffbeb;border-radius:14px;padding:10px 12px;font-weight:800;font-size:13px;color:#92400e';
      box.addEventListener('click', async function (e) {
        var o = e.target.closest('[data-po-open]'); if (o) return open(o.getAttribute('data-po-open'));
        var d = e.target.closest('[data-po-del]'); if (!d) return;
        if (g.GMTAsk && !(await g.GMTAsk.confirm('ما انحفظت بالنظام لسّا. تشطبها من الجهاز؟', { title: 'فاتورة محفوظة بلا إنترنت', danger: true }))) return;
        store(list().filter(function (x) { return x.id !== d.getAttribute('data-po-del'); }));
      });
      doc.body.insertBefore(box, doc.body.firstChild);
    }
    var btn = 'border:0;border-radius:10px;padding:7px 11px;font:inherit;font-size:12px;font-weight:900;cursor:pointer;';
    box.innerHTML = '⏳ مشتريات محفوظة بلا إنترنت (' + a.length + ')' + a.map(function (x) {
      return '<div style="display:flex;gap:8px;align-items:center;margin-top:7px"><span style="flex:1;min-width:0;overflow-wrap:anywhere">' + esc(x.label) + '</span>' +
        '<button type="button" data-po-open="' + x.id + '" style="' + btn + 'background:#047857;color:#fff">افتحها</button>' +
        '<button type="button" data-po-del="' + x.id + '" style="' + btn + 'background:#fff;color:#b91c1c">شطب</button></div>';
    }).join('');
  }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', paint); else paint();
  g.GMTPurOffline = { hold: hold, open: open, done: done, list: list };
})(window);
