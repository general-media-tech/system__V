/* gmt-buyfrom.js — «🧾 من وين اشتريناه» (INV-F33 · طلب المالك seq A1735)
   GMTBuyFrom.forProducts(ids) ⇒ Promise<{ [productId]: [{inv, inv_number, supplier, date, status, qty, lines}] }>  (الأقدم أوّلاً)
   طلب واحد لـimport_log مخزَّن بالذاكرة · بلا أسعار أبداً · الفشل صامت ({}) .
   GMTBuyFrom.text(list) ⇒ سطر العرض (أوّل فاتورتين و«+n») — يُكتب بـtextContent فقط. */
(function (g) {
  'use strict';
  if (g.GMTBuyFrom && g.GMTBuyFrom.__real) return;
  var _p = null;
  function arr(v) { if (typeof v === 'string') { try { v = JSON.parse(v); } catch (_) { return []; } } return Array.isArray(v) ? v : []; }
  function load() {
    if (_p) return _p;
    _p = (async function () {
      var M = g.GMT_DB && g.GMT_DB.MAIN;
      if (!M || !M.url) throw new Error('no db');
      var r = await fetch(M.url + '/rest/v1/import_log?select=inv_number,inv_type,supplier,supplier_inv,inv_date,status,items_snapshot&order=inv_date.asc&limit=2000',
        { headers: { apikey: M.key, Authorization: 'Bearer ' + M.key }, cache: 'no-store' });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      var rows = await r.json(), buys = {};
      (Array.isArray(rows) ? rows : []).forEach(function (inv) {
        arr(inv.items_snapshot).forEach(function (it) {
          var pid = String((it && it.id) == null ? '' : it.id); if (!pid) return;
          var L = buys[pid] || (buys[pid] = []), same = null;
          for (var i = 0; i < L.length; i++) if (L[i].inv === inv.inv_number) { same = L[i]; break; }
          if (same) { same.qty += Number(it.qty) || 0; same.lines++; }
          else L.push({ name: globalThis.GMTPoName ? GMTPoName.of(inv) : '', inv: inv.inv_number, inv_number: inv.inv_number, supplier: inv.supplier || '', date: inv.inv_date || '', status: inv.status || '', qty: Number(it.qty) || 0, lines: 1 });
        });
      });
      return buys;
    })();
    _p.catch(function () { _p = null; });   /* فشل ⇐ لا نُخزّن الفشل (يُعاد المحاولة لاحقاً) */
    return _p;
  }
  async function forProducts(ids) {
    var out = {};
    try {
      var buys = await load();
      (ids || []).forEach(function (id) { var k = String(id); out[k] = (buys[k] || []).slice(); });
    } catch (_) { return {}; }
    return out;
  }
  function text(list) {
    if (!list || !list.length) return '🧾 ما لقينا فاتورة شراء';
    var s = list.slice(0, 2).map(function (b) {
      return (b.name ? [b.name, b.qty > 0 ? '×' + b.qty : ''] : [b.inv, b.supplier, b.date, b.qty > 0 ? '×' + b.qty : '']).filter(Boolean).join(' · ');
    }).join(' ، ');
    return '🧾 ' + s + (list.length > 2 ? ' · +' + (list.length - 2) : '');
  }
  g.GMTBuyFrom = { __real: true, forProducts: forProducts, text: text, _reset: function () { _p = null; } };
})(window);
