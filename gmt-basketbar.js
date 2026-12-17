/* ═══════════════════════════════════════════════════════════════════════════
   gmt-basketbar.js — شريط «🧺 سلّة المسح» (LNS-D05 مرحلة ب · الدراسة docs/studies/LNS-D05.md)
   واجهة فوق GMTBasket (gmt-scanbasket.js): السكانر شغّال دايماً ⇐ أيّ ضربة سكانر تنضاف للسلّة (+١ لو موجود) ·
   زرّ 🧺 بعدّاد ⇐ نافذة: المنتجات + الكمّية (± · حذف) · تراجع عن آخر مسحة · تفريغ · نسخ القائمة نصّاً.
   للأدمن فقط. **بلا وجهات** (فاتورة/نقل/خسارة… = مرحلة ج بعد قرار المالك) ولا أيّ كتابة بالقاعدة.
   ═══════════════════════════════════════════════════════════════════════════ */
(function (g) {
  'use strict';
  if (g.GMTBasketBar) return;
  var doc = g.document, ready = false, prodsP = null;
  function isAdmin() { try { return !!(g.GMTRole && g.GMTRole.isAdmin && g.GMTRole.isAdmin()); } catch (_) { return false; } }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function sound(k) { try { if (g.GMTSound) g.GMTSound.play(k); } catch (_) {} try { if (k === 'scan' && navigator.vibrate) navigator.vibrate(40); } catch (_) {} }
  function toast(m) { try { if (typeof g.showToast === 'function') g.showToast(m, 'ok'); } catch (_) {} }

  /* المنتجات (id · name · barcode) — قراءة فقط، صفحات ١٠٠٠ */
  function loadProducts() {
    if (prodsP) return prodsP;
    prodsP = (async function () {
      var D = g.GMT_DB && g.GMT_DB.MAIN; if (!D || !D.url) return [];
      var H = { apikey: D.key, Authorization: 'Bearer ' + D.key }, out = [], off = 0;
      for (var n = 0; n < 8; n++) {
        var r = await fetch(D.url + '/rest/v1/products?select=id,name,barcode&order=id&limit=1000&offset=' + off, { headers: H });
        if (!r.ok) break; var rows = await r.json(); if (!Array.isArray(rows)) break;
        out = out.concat(rows); if (rows.length < 1000) break; off += 1000;
      }
      return out;
    })().catch(function () { prodsP = null; return []; });
    return prodsP;
  }

  var btn = null, ov = null;
  function paintBtn() {
    if (!btn) return; var n = g.GMTBasket ? g.GMTBasket.count() : 0;
    btn.textContent = '🧺' + (n ? ' ' + n : ''); btn.setAttribute('data-count', String(n));
    btn.style.display = (n || ready) ? 'inline-flex' : 'none';
  }
  function listText() {
    return g.GMTBasket.items().map(function (i) { return '• ' + (i.name || i.barcode || i.pid) + ' × ' + i.qty; }).join('\n');
  }
  function paintList() {
    if (!ov) return; var B = g.GMTBasket, its = B.items(), box = ov.querySelector('[data-bb-list]');
    box.innerHTML = its.length ? its.map(function (i) {
      return '<div data-bb-row="' + esc(i.pid) + '" style="display:flex;align-items:center;gap:6px;border-top:1px solid #f1f5f9;padding:7px 0">' +
        '<span style="flex:1;min-width:0;font-size:13px;font-weight:700">' + esc(i.name || i.barcode || i.pid) + '<br><span dir="ltr" style="font-size:11px;color:#64748b;font-weight:600">' + esc(i.barcode || '') + '</span></span>' +
        '<button type="button" data-bb-dec="' + esc(i.pid) + '" aria-label="أنقص" style="' + CB + '">−</button>' +
        '<b data-bb-qty style="min-width:26px;text-align:center">' + esc(i.qty) + '</b>' +
        '<button type="button" data-bb-inc="' + esc(i.pid) + '" aria-label="زِد" style="' + CB + '">+</button>' +
        '<button type="button" data-bb-del="' + esc(i.pid) + '" aria-label="احذف" style="' + CB + ';color:#b91c1c">✕</button></div>';
    }).join('') : '<div style="padding:14px 4px;color:#64748b;font-size:13px;font-weight:700">السلّة فاضية — امسح باركود بالسكانر وبينضاف هون.</div>';
    ov.querySelector('[data-bb-total]').textContent = its.length + ' صنف · ' + B.count() + ' قطعة';
  }
  var CB = 'border:1px solid #cbd5e1;background:#f8fafc;border-radius:8px;width:30px;height:30px;font-weight:900;cursor:pointer;font-family:inherit';
  /* 🏷️ ملصقات: ورقة الباركود الموجودة (GMTLabels.openSheet) — طباعة فقط، بلا أيّ كتابة */
  function labels() {
    var its = g.GMTBasket.items().filter(function (i) { return i.barcode; });
    if (!its.length) { toast('ما في باركودات بالسلّة للطباعة'); return; }
    var rows = its.map(function (i) { return { name: i.name || i.barcode, barcode: i.barcode, qty: Number(i.qty) || 1 }; });
    function go() { try { g.GMTLabels.openSheet(rows, { title: 'سلّة المسح' }); } catch (e) { toast('تعذّر فتح ورقة الملصقات'); } }
    if (g.GMTLabels && g.GMTLabels.openSheet) return go();
    var sc = doc.createElement('script'); sc.src = 'gmt-labels.js?v=' + (g.GMT_VER || '20261215b206'); sc.onload = go; sc.onerror = function () { toast('تعذّر تحميل أداة الملصقات'); }; doc.head.appendChild(sc);
  }
  function close() { if (ov) { ov.remove(); ov = null; } }
  function open() {
    if (ov) return; var B = g.GMTBasket;
    ov = doc.createElement('div'); ov.id = 'gmt-basket-ov'; ov.setAttribute('data-gmt-modal', 'static'); ov._gmtClose = close;
    ov.style.cssText = 'position:fixed;inset:0;z-index:99990;background:rgba(15,18,25,.6);display:flex;align-items:center;justify-content:center;padding:14px;direction:rtl';
    ov.innerHTML = '<div style="background:#fff;border-radius:16px;max-width:460px;width:100%;max-height:85vh;display:flex;flex-direction:column;font-family:inherit;overflow:hidden">' +
      '<div style="background:#0f1219;color:#fff;padding:11px 14px;border-bottom:3px solid #D5001C;display:flex;align-items:center;gap:8px"><b style="flex:1">🧺 سلّة المسح</b><span data-bb-total style="font-size:12px;font-weight:700"></span><button type="button" data-bb-close aria-label="إغلاق" style="border:0;background:transparent;color:#fff;font-size:18px;cursor:pointer">✕</button></div>' +
      '<div data-bb-list style="padding:6px 14px;overflow:auto;flex:1"></div>' +
      '<div style="padding:10px 14px;border-top:1px solid #e2e8f0;display:flex;gap:6px;flex-wrap:wrap">' +
      '<button type="button" data-bb-undo style="' + CB + ';width:auto;padding:0 10px">↩︎ تراجع</button>' +
      '<button type="button" data-bb-copy style="' + CB + ';width:auto;padding:0 10px">📋 انسخ القائمة</button>' +
      '<button type="button" data-bb-labels style="' + CB + ';width:auto;padding:0 10px">🏷️ ملصقات</button>' +
      '<button type="button" data-bb-wa style="' + CB + ';width:auto;padding:0 10px">💬 واتساب</button>' +
      '<button type="button" data-bb-clear style="' + CB + ';width:auto;padding:0 10px;color:#b91c1c">🗑️ فرّغ</button></div>' +
      '<div style="padding:0 14px 10px;font-size:11px;color:#64748b;font-weight:700">الوجهات (فاتورة · نقل · تسوية…) قيد التجهيز — هلّق السلّة بتجمع وبتحفظ على جهازك.</div></div>';
    doc.body.appendChild(ov); paintList();
    ov.addEventListener('click', function (e) {
      var t = e.target; if (t === ov || t.closest('[data-bb-close]')) return close();
      var d;
      if ((d = t.closest('[data-bb-inc]'))) { var it = B.items().filter(function (i) { return String(i.pid) === d.dataset.bbInc; })[0]; if (it) B.set(it.pid, (Number(it.qty) || 0) + 1); }
      else if ((d = t.closest('[data-bb-dec]'))) { var it2 = B.items().filter(function (i) { return String(i.pid) === d.dataset.bbDec; })[0]; if (it2) { if ((Number(it2.qty) || 0) > 1) B.set(it2.pid, it2.qty - 1); else B.remove(it2.pid); } }
      else if ((d = t.closest('[data-bb-del]'))) B.remove(d.dataset.bbDel);
      else if (t.closest('[data-bb-undo]')) { if (!B.undoLast()) toast('ما في شي للتراجع'); }
      else if (t.closest('[data-bb-clear]')) { if (!B.count()) return; if (g.GMTAsk && g.GMTAsk.confirm) { g.GMTAsk.confirm('تفريغ السلّة كلّها؟', { title: '🗑️ سلّة المسح' }).then(function (ok) { if (ok) { B.clear(); paintList(); paintBtn(); } }); return; } B.clear(); }
      else if (t.closest('[data-bb-labels]')) { labels(); return; }
      else if (t.closest('[data-bb-wa]')) { var w = listText(); if (w) { try { g.open('https://wa.me/?text=' + encodeURIComponent('🧺 قائمة مسح:\n' + w), '_blank'); } catch (_) {} } return; }
      else if (t.closest('[data-bb-copy]')) { var tx = listText(); try { navigator.clipboard.writeText(tx).then(function () { toast('📋 اننسخت القائمة'); }, function () {}); } catch (_) {} }
      paintList(); paintBtn();
    });
  }

  async function init() {
    if (!g.GMTBasket || !isAdmin()) return;
    btn = doc.createElement('button'); btn.type = 'button'; btn.id = 'gmt-basket-btn'; btn.setAttribute('data-gmt-basket', '1');
    btn.title = 'سلّة المسح — أيّ ضربة سكانر بتنضاف هون'; btn.setAttribute('data-keep-fab', '1');
    btn.style.cssText = 'position:fixed;bottom:14px;left:14px;z-index:9000;display:none;align-items:center;gap:4px;border:0;border-radius:999px;background:#0f1219;color:#fff;padding:9px 14px;font-weight:900;font-size:13px;box-shadow:0 4px 14px rgba(0,0,0,.3);cursor:pointer;font-family:inherit';
    btn.addEventListener('click', open); doc.body.appendChild(btn);
    var list = await loadProducts(); g.GMTBasket.setProducts(list); ready = true;
    g.GMTBasket.listen({ onScan: function (r, code) {
      if (r && r.ok) { sound('scan'); toast('🧺 ' + (r.name || code) + ' × ' + r.qty); } else { sound('warn'); toast('🧺 باركود مجهول: ' + code); }
      paintBtn(); paintList();
    } });
    doc.addEventListener('gmt-basket-change', function () { paintBtn(); });
    paintBtn();
  }
  g.GMTBasketBar = { init: init, open: open, close: close, _labels: labels, _loadProducts: loadProducts };
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', function () { setTimeout(init, 600); }); else setTimeout(init, 600);
})(window);
