/* ═════════════════════════════════════════════════════════════════════
   gmt-inbound.js — 📥 «الشحنات اللي لازم نستلمها» بصفحة الأوردرات (ORD-F16 · المالك seq B1265)
   «هي ايصال الشحن تبعها لحتى نتابعها من الاوردرات في الشحنات اللي لازم نحن نستلمها»
   الأوردرات = شحنات طالعة للزبون · هون: مشترياتنا الجاية إلنا (فاتورة شراء «لسّا ما استلمت» + استيراد بالطريق).
   - المصدر: import_log status=transit (ما في جدول جديد) · الشركة والرقم من الفاتورة (shipping_company · tracking_number).
   - الحالة الحيّة من موقع الشركة (المفتي · سات · بابل) بنفس قارئ الأوردرات (carrierFetch) — بلا تخزين.
   - الاستلام نفسه بيضلّ بالمشتريات («📦 استلمت» ⇐ المخزون مرّة وحدة) — هون عرض وربط بس.
   GMTInbound.load() ⇒ rows · GMTInbound.strip(el) · GMTInbound.open() · GMTInbound.providerOf(co) · GMTInbound.stageOf(live)
   ═════════════════════════════════════════════════════════════════════ */
(function (g) {
  'use strict';
  if (g.GMTInbound) return;
  var doc = g.document;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function r2(n) { return Math.round((Number(n) || 0) * 100) / 100; }
  function providerOf(co) {
    var c = String(co || '');
    if (/مفت/.test(c)) return 'mufti';
    if (/(^|\s)(سات|sat)(\s|$)|sat[ -]?cargo/i.test(c)) return 'sat';
    if (/بابل|babel/i.test(c)) return 'babel';
    return null;
  }
  /* المرحلة من ردّ الشركة: road بالطريق · branch وصلت فرع الوجهة (روح استلمها) · got انسلّمت · ret مرتجع · nf الرقم مو موجود */
  function stageOf(r) {
    if (!r) return null;
    try { if (g.GMTMuftiLive && GMTMuftiLive.cls) return GMTMuftiLive.cls(r); } catch (_) {}
    var lv = Number(r.level) || 0; return !r.found ? 'nf' : lv >= 4 ? 'got' : lv === 3 ? 'branch' : 'road';
  }
  var STAGE = { road: ['🚚 بالطريق', '#e0e7ff', '#1f348f'], branch: ['📍 وصلت فرع الوجهة — روح استلمها', '#fee2e2', '#b91c1c'], got: ['✅ انسلّمت (حسب الشركة) — أكّد الاستلام', '#dcfce7', '#166534'],
    ret: ['⚠️ مرتجع عند الشركة', '#ffedd5', '#9a3412'], nf: ['❔ الرقم مو موجود عند الشركة', '#f1f5f9', '#475569'], err: ['⚠️ ما قدرنا نقرا الحالة هلّق', '#f1f5f9', '#475569'], wait: ['⏳ عم نقرا…', '#f1f5f9', '#475569'] };
  var ROWS = [], LIVE = {}, BUSY = false;
  function db() { var M = g.GMT_DB && g.GMT_DB.MAIN; if (M && M.url) return M; throw new Error('إعدادات القاعدة غير محمّلة'); }
  function hdr(M) { return g.GMT_DB && GMT_DB.headers ? GMT_DB.headers(M) : { apikey: M.key, Authorization: 'Bearer ' + M.key }; }
  async function load() {
    var M = db();
    var r = await fetch(M.url + '/rest/v1/import_log?status=eq.transit&select=id,inv_number,inv_type,supplier,inv_date,eta_date,total_amount,cash_payment,currency,shipping_company,tracking_number,dest_branch,items_count,total_qty&order=inv_date.desc&limit=200', { headers: hdr(M), cache: 'no-store' });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    ROWS = (await r.json()) || []; return ROWS;
  }
  /* الحالة الحيّة: رقم واحد لكلّ شركة بطلب (١٠ بالدفعة) — نفس قارئ الأوردرات */
  async function liveAll() {
    var by = {}; ROWS.forEach(function (x) { var pv = providerOf(x.shipping_company), n = String(x.tracking_number || '').trim(); if (pv && n) (by[pv] = by[pv] || []).push(n); });
    for (var pv in by) {
      var nums = by[pv].filter(function (n, i, a) { return a.indexOf(n) === i; });
      for (var i = 0; i < nums.length; i += 10) {
        try {
          var m = pv === 'mufti' && g.GMTMuftiLive ? await GMTMuftiLive.fetch(nums.slice(i, i + 10)) : (typeof g.carrierFetch === 'function' ? await g.carrierFetch(pv, nums.slice(i, i + 10)) : {});
          Object.keys(m || {}).forEach(function (k) { LIVE[pv + ':' + String(k).replace(/\D/g, '') ] = m[k]; LIVE[pv + ':' + k] = m[k]; });
        } catch (_) { nums.slice(i, i + 10).forEach(function (n) { LIVE[pv + ':' + n] = { __err: 1 }; }); }
      }
    }
  }
  function liveOf(x) { var pv = providerOf(x.shipping_company), n = String(x.tracking_number || '').trim(); if (!pv || !n) return null; return LIVE[pv + ':' + n] || LIVE[pv + ':' + n.replace(/\D/g, '')] || null; }
  function kindLbl(x) { return x.inv_type === 'instant' ? 'شراء محلّي' : x.inv_type === 'china' ? 'استيراد الصين' : x.inv_type === 'germany' ? 'استيراد أوروبا' : 'شراء'; }
  function summary() {
    var n = ROWS.length, arrived = ROWS.filter(function (x) { var st = stageOf(liveOf(x)); return st === 'branch' || st === 'got'; }).length;
    return { n: n, arrived: arrived };
  }
  /* الشريط فوق تبويبات الأوردرات — بيطلع بس إذا في شي جاي */
  function strip(el) {
    if (!el) return; var s = summary();
    if (!s.n) { el.innerHTML = ''; el.style.display = 'none'; return; }
    el.style.display = '';
    el.innerHTML = '<button type="button" data-inbound-open style="width:100%;display:flex;align-items:center;gap:8px;border:1.5px solid ' + (s.arrived ? '#fca5a5' : '#c7d2fe') + ';background:' + (s.arrived ? '#fef2f2' : '#eef2ff') + ';color:' + (s.arrived ? '#b91c1c' : '#3730a3') + ';border-radius:14px;padding:9px 12px;font:inherit;font-size:13px;font-weight:900;cursor:pointer;text-align:right">' +
      '<span style="font-size:18px">📥</span><span style="flex:1">' + s.n + ' شحنة لازم نستلمها (مشترياتنا الجاية)' + (s.arrived ? ' · 🔴 ' + s.arrived + ' وصلت — روح استلمها' : '') + '</span><span style="opacity:.6">‹</span></button>';
    el.querySelector('[data-inbound-open]').onclick = open;
  }
  function rowHTML(x) {
    var pv = providerOf(x.shipping_company), L = liveOf(x), st = pv && x.tracking_number ? (L ? (L.__err ? 'err' : stageOf(L)) : 'wait') : null, S = st ? (STAGE[st] || STAGE.err) : null;
    var url = null; try { if (x.tracking_number && g.GMTOffices && GMTOffices.trackUrlOf) url = GMTOffices.trackUrlOf(x.shipping_company, x.tracking_number); } catch (_) {}
    var due = r2((Number(x.total_amount) || 0) - (Number(x.cash_payment) || 0));
    return '<div data-inbound-row="' + esc(x.id) + '" style="border:1px solid #e5e7eb;border-radius:14px;padding:10px 12px;margin-top:8px;background:#fff">' +
      '<div style="display:flex;gap:8px;align-items:flex-start"><div style="flex:1;min-width:0"><div style="font-weight:900;font-size:14px">🏭 ' + esc(x.supplier || 'مورّد') + '</div>' +
      '<div style="font-size:12px;color:#64748b;margin-top:2px">' + esc(kindLbl(x)) + ' · ' + esc(x.inv_number || '#' + x.id) + ' · ' + esc(String(x.inv_date || '').slice(0, 10)) + ' · ' + (Number(x.total_qty) || 0) + ' قطعة · ' + r2(x.total_amount).toFixed(2) + '$' + (due > 0.005 ? ' · <b style="color:#b91c1c">علينا ' + due.toFixed(2) + '$</b>' : '') + '</div>' +
      (x.shipping_company || x.tracking_number ? '<div style="font-size:12.5px;margin-top:4px">🚚 ' + esc(x.shipping_company || 'شركة؟') + (x.tracking_number ? ' · رقم <b dir="ltr">' + esc(x.tracking_number) + '</b>' : ' · <span style="color:#b45309">بلا رقم تتبّع</span>') + '</div>'
        : '<div style="font-size:12px;color:#b45309;margin-top:4px">' + (x.inv_type === 'instant' ? '🕓 عند المورّد — ما في شركة شحن ولا رقم على الفاتورة' : (x.eta_date ? '📅 الوصول المتوقّع ' + esc(x.eta_date) : '🚢 بالطريق (شحنات الاستيراد بالمشتريات)')) + '</div>') +
      '</div></div>' +
      (S ? '<div data-inbound-stage="' + esc(st) + '" style="margin-top:6px;border-radius:10px;padding:6px 10px;background:' + S[1] + ';color:' + S[2] + ';font-size:12.5px;font-weight:900">' + S[0] + (L && L.status ? '<div style="font-weight:700;font-size:12px;margin-top:2px">' + esc(L.status) + (L.status_at ? ' <span dir="ltr" style="opacity:.7">' + esc(L.status_at) + '</span>' : '') + '</div>' : '') + '</div>' : '') +
      '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">' +
      '<a href="purchase.html?inv=' + encodeURIComponent(x.id) + '" style="text-decoration:none;border:1.5px solid #e5e7eb;border-radius:10px;padding:6px 10px;font-size:12.5px;font-weight:900;color:#0f172a">🧾 الفاتورة</a>' +
      (x.inv_type === 'instant' ? '<a href="purchase.html?inv=' + encodeURIComponent(x.id) + '&take=1" data-inbound-take style="text-decoration:none;border:1.5px solid #86efac;background:#f0fdf4;border-radius:10px;padding:6px 10px;font-size:12.5px;font-weight:900;color:#166534">📦 استلمتها</a>' : '') +
      (url ? '<a href="' + esc(url) + '" target="_blank" rel="noopener" data-inbound-track="' + esc(x.tracking_number) + '" style="text-decoration:none;border:1.5px solid #c7d2fe;border-radius:10px;padding:6px 10px;font-size:12.5px;font-weight:900;color:#3730a3">🔗 تتبّع عند ' + esc(x.shipping_company) + '</a>' : '') +
      '</div></div>';
  }
  function paint(w) {
    var box = w.querySelector('[data-inbound-list]'); if (!box) return;
    var L = ROWS.slice().sort(function (a, b) { var ra = { branch: 0, got: 1 }[stageOf(liveOf(a))], rb = { branch: 0, got: 1 }[stageOf(liveOf(b))]; return (ra == null ? 9 : ra) - (rb == null ? 9 : rb) || String(b.inv_date || '').localeCompare(String(a.inv_date || '')); });
    box.innerHTML = L.length ? L.map(rowHTML).join('') : '<div style="text-align:center;color:#64748b;padding:18px">ما في ولا شحنة جاية — كلّ المشتريات مستلمة ✅</div>';
  }
  async function open() {
    var old = doc.getElementById('gmt-inbound'); if (old) old.remove();
    var w = doc.createElement('div'); w.id = 'gmt-inbound'; w.setAttribute('data-gmt-modal', '');
    w.style.cssText = 'position:fixed;inset:0;z-index:9640;background:rgba(15,18,25,.5);display:flex;align-items:flex-start;justify-content:center;padding:3vh 10px;overflow:auto;direction:rtl;font-family:inherit';
    w.innerHTML = '<div style="background:#f8fafc;border-radius:18px;width:100%;max-width:720px;padding:14px">' +
      '<div style="display:flex;align-items:center;gap:8px"><button type="button" data-gmt-close data-inbound-x style="border:1.5px solid #e5e7eb;background:#fff;border-radius:10px;padding:7px 12px;font:inherit;font-size:13px;font-weight:800;cursor:pointer">→ رجوع</button><b style="flex:1;font-size:16px;text-align:center">📥 شحنات لازم نستلمها</b><button type="button" data-inbound-re style="border:1.5px solid #e5e7eb;background:#fff;border-radius:10px;padding:7px 10px;font:inherit;font-size:12.5px;font-weight:800;cursor:pointer">⟳ حدّث الحالة</button></div>' +
      '<div style="font-size:12px;color:#64748b;margin:8px 2px">مشترياتنا اللي لسّا ما استلمناها — الحالة من موقع شركة الشحن نفسه. الاستلام من «🧾 الفاتورة» ⇐ «📦 استلمت» (المخزون بيزيد وقتها مرّة وحدة).</div>' +
      '<div data-inbound-list data-gmt-list data-gmt-title="شحنات لازم نستلمها"></div></div>';
    doc.body.appendChild(w);
    w.addEventListener('click', function (e) { if (e.target === w || e.target.closest('[data-inbound-x]')) { w.remove(); return; } if (e.target.closest('[data-inbound-re]')) refresh(w, true); });
    paint(w); refresh(w, false);
  }
  async function refresh(w, force) {
    if (BUSY) return; BUSY = true;
    try { await load(); if (force) LIVE = {}; if (w) paint(w); await liveAll(); } catch (_) {} finally { BUSY = false; }
    if (w) paint(w); strip(doc.getElementById('inbound-strip'));
  }
  /* تشغيل تلقائي بصفحة الأوردرات: الشريط بعد التحميل ⇐ الحالة الحيّة */
  async function boot() { var el = doc.getElementById('inbound-strip'); if (!el) return; try { await load(); strip(el); await liveAll(); strip(el); } catch (_) {} }
  g.GMTInbound = { load: load, open: open, strip: strip, refresh: refresh, providerOf: providerOf, stageOf: stageOf, summary: summary, rows: function () { return ROWS; }, boot: boot, _setLive: function (k, v) { LIVE[k] = v; } };
  if (doc.readyState === 'complete') setTimeout(boot, 1500); else g.addEventListener('load', function () { setTimeout(boot, 1500); });
})(typeof window !== 'undefined' ? window : globalThis);
