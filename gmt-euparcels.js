/* ═════════════════════════════════════════════════════════════════════
   gmt-euparcels.js — «📦 شحناتي بأوروبا»: كلّ قطعة بتشتريها فرادى من أوروبا (Kleinanzeigen/eBay) برقم تتبّعها وسعرها باليورو وحالتها،
   ومربوطة بفاتورة التجميع الأوروبية (import_log · inv_type='germany') اللي بتنشحن لسوريا لمّا تتعبّى. جدول gmt_eu_parcels.
   لا حذف: الإلغاء بالحالة مع سبب.
   صافٍ (يُختبر): carrierOf · trackUrl · eurTotal · summary    واجهة: loadAll() · open({ invoices(), onOpenInv(id) })
   ═════════════════════════════════════════════════════════════════════ */
(function (g) {
  'use strict';
  if (g.GMTEuParcels) return;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var STATUS = {
    bought: ['🛒 اشتريتها', '#f1f5f9', '#334155'], shipped: ['📤 انبعتت', '#e0f2fe', '#075985'], transit: ['🚚 بالطريق', '#e0e7ff', '#1f348f'],
    pickup: ['🏪 بمحطّة الاستلام', '#fef3c7', '#92400e'], arrived: ['✅ وصلتني', '#dcfce7', '#166534'], problem: ['⚠️ مشكلة', '#fee2e2', '#991b1b'], cancelled: ['✖️ ملغاة', '#e5e7eb', '#6b7280']
  };
  var CARRIERS = { hermes: 'Hermes', dhl: 'DHL', dpd: 'DPD', gls: 'GLS', ups: 'UPS', post: 'Deutsche Post', other: 'غيرها' };
  var SOURCES = { kleinanzeigen: 'Kleinanzeigen', ebay: 'eBay', shop: 'متجر', other: 'غيره' };
  function carrierOf(t) {
    t = String(t || '').replace(/\s+/g, '');
    if (/^1Z[0-9A-Z]{16}$/i.test(t)) return 'ups';
    if (/^\d{14}$/.test(t)) return 'hermes';
    if (/^(00)?\d{18,20}$/.test(t) || /^JJD\d+/i.test(t)) return 'dhl';
    if (/^\d{11}$/.test(t)) return 'gls';
    return 'other';
  }
  var URLS = {
    hermes: 'https://www.myhermes.de/empfangen/sendungsverfolgung/sendungsinformation#', dhl: 'https://www.dhl.de/de/privatkunden/pakete-empfangen/verfolgen.html?piececode=',
    dpd: 'https://tracking.dpd.de/status/de_DE/parcel/', gls: 'https://gls-group.com/DE/de/paketverfolgung?match=', ups: 'https://www.ups.com/track?tracknum=',
    post: 'https://www.deutschepost.de/de/s/sendungsverfolgung.html?piececode='
  };
  function trackUrl(carrier, tracking) { var n = String(tracking || '').replace(/\s+/g, ''); if (!n || !URLS[carrier]) return ''; return URLS[carrier] + encodeURIComponent(n); }
  function num(v) { var x = Number(v); return isFinite(x) ? x : 0; }
  function r2(x) { return Math.round(x * 100) / 100; }
  function eurTotal(p) { p = p || {}; return r2(num(p.eur_price) + num(p.eur_protection) + num(p.eur_shipping) - num(p.eur_discount)); }
  function isOpen(s) { return s.status !== 'arrived' && s.status !== 'cancelled'; }
  function summary(list) {
    var o = { open: 0, arrived: 0, problem: 0, eurOpen: 0, eurAll: 0 };
    (list || []).forEach(function (s) {
      var t = num(s.eur_total != null ? s.eur_total : eurTotal(s));
      if (isOpen(s)) { o.open++; o.eurOpen += t; }
      if (s.status === 'arrived') o.arrived++;
      if (s.status === 'problem') o.problem++;
      if (s.status !== 'cancelled') o.eurAll += t;
    });
    o.eurOpen = r2(o.eurOpen); o.eurAll = r2(o.eurAll); return o;
  }
  function today() { return new Date().toISOString().slice(0, 10); }
  function daysSince(d) { if (!d) return null; return Math.floor((new Date(today() + 'T00:00:00Z') - new Date(String(d).slice(0, 10) + 'T00:00:00Z')) / 864e5); }
  function fmt(x) { return String(r2(num(x))); }

  /* ── القاعدة ── */
  function db() { var M = g.GMT_DB && g.GMT_DB.MAIN; if (M && M.url) return M; if (g.SB && g.KEY) return { url: g.SB, key: g.KEY }; throw new Error('إعدادات القاعدة غير محمّلة'); }
  async function req(method, path, body) {
    var M = db(), h = { apikey: M.key, Authorization: 'Bearer ' + M.key, 'Content-Type': 'application/json', Prefer: 'return=representation' };
    var r = await fetch(M.url + '/rest/v1/' + path, { method: method, headers: h, body: body == null ? undefined : JSON.stringify(body), cache: 'no-store' });
    if (!r.ok) { var t = ''; try { t = await r.text(); } catch (_) {} throw new Error('HTTP ' + r.status + (t ? ' · ' + t.slice(0, 160) : '')); }
    var s = await r.text(); return s ? JSON.parse(s) : null;
  }
  function who() { try { return (g.GMTRole && GMTRole.name && GMTRole.name()) || localStorage.getItem('gmt_operator_name') || ''; } catch (_) { return ''; } }
  var LIST = [];
  async function loadAll() { var rows = await req('GET', 'gmt_eu_parcels?select=*&order=created_at.desc&limit=2000').catch(function () { return null; }); if (rows) LIST = rows; return LIST; }
  function ask(msg) { return g.GMTAsk && GMTAsk.prompt ? GMTAsk.prompt(msg, '') : Promise.resolve(g.prompt(msg, '')); }
  function toast(m, k) { if (typeof g.toast === 'function') g.toast(m, k); }
  function audit(a) { try { g.GMTAudit && GMTAudit.log(a); } catch (_) {} }
  function byNewest(a, b) { return String(b.created_at || '') < String(a.created_at || '') ? -1 : String(b.created_at || '') > String(a.created_at || '') ? 1 : 0; }

  /* ── الواجهة ── */
  var BTN = 'border:1.5px solid #e5e7eb;background:#fff;border-radius:10px;padding:5px 9px;font:inherit;font-size:12px;font-weight:800;cursor:pointer';
  var INP = 'border:1.5px solid #e5e7eb;border-radius:10px;padding:7px 9px;font:inherit;font-size:13px;width:100%;box-sizing:border-box;min-width:0';
  var LBL = 'font-size:11.5px;font-weight:800;min-width:0';
  function opts(map, cur) { return Object.keys(map).map(function (k) { return '<option value="' + k + '"' + (cur === k ? ' selected' : '') + '>' + esc(Array.isArray(map[k]) ? map[k][0] : map[k]) + '</option>'; }).join(''); }
  function invName(inv) { return (inv.inv_number || '#' + inv.id) + (inv.supplier ? ' · ' + inv.supplier : ''); }
  function breakdown(s) {
    var p = [fmt(s.eur_price)]; if (num(s.eur_protection)) p.push('+ حماية ' + fmt(s.eur_protection)); if (num(s.eur_shipping)) p.push('+ شحن ' + fmt(s.eur_shipping)); if (num(s.eur_discount)) p.push('− خصم ' + fmt(s.eur_discount));
    return p.join(' ') + ' = ' + fmt(s.eur_total != null ? s.eur_total : eurTotal(s)) + '€';
  }
  function relT(t) {
    var ms = Date.parse(t); if (!isFinite(ms)) return '';
    var m = Math.round((Date.now() - ms) / 60000), ar = function (n) { return String(n).replace(/\d/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[d]; }); };
    if (m < 1) return 'هلّق'; if (m < 60) return 'قبل ' + ar(m) + ' د'; if (m < 1440) return 'قبل ' + ar(Math.round(m / 60)) + ' س';
    return String(t).slice(5, 16).replace('T', ' ');
  }
  function autoLine(s) {
    if (!s.auto_status && !s.auto_checked_at) return '';
    var e = s.auto_event || {}, code = s.auto_code || e.code || '';
    var col = code === 'Exception' || code === 'DeliveryFailure' ? '#b91c1c' : code === 'Delivered' ? '#15803d' : '#475569';
    var tx = '🤖 تلقائي: ' + esc(s.auto_status || '—') + (e.event ? ' — ' + esc(e.event) : '') + (e.place ? ' · ' + esc(e.place) : '') + (s.auto_checked_at ? ' · آخر فحص ' + esc(relT(s.auto_checked_at)) : '');
    return '<div data-eu-auto style="font-size:11.5px;font-weight:700;color:' + col + ';margin-top:4px;word-break:break-word;overflow-wrap:anywhere">' + tx + '</div>';
  }
  function card(s, invById) {
    var c = STATUS[s.status] || STATUS.bought, d = daysSince(s.bought_at), late = ['bought', 'shipped', 'transit'].indexOf(s.status) >= 0 && d != null && d > 10, inv = s.invoice_id != null ? invById[String(s.invoice_id)] : null;
    var url = trackUrl(s.carrier, s.tracking);
    return '<div data-eu-card="' + esc(s.id) + '" style="border:1.5px solid ' + (late || s.status === 'problem' ? '#fca5a5' : '#e5e7eb') + ';border-radius:14px;padding:10px 12px;margin-bottom:8px;background:#fff;min-width:0">' +
      '<div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap"><b style="font-size:14px;word-break:break-word">' + esc(s.title) + '</b>' +
      '<span data-eu-pill style="border-radius:99px;padding:2px 9px;font-size:11px;font-weight:900;background:' + c[1] + ';color:' + c[2] + '">' + c[0] + '</span>' +
      (late ? '<span data-eu-late style="border-radius:99px;padding:2px 9px;font-size:11px;font-weight:900;background:#fee2e2;color:#991b1b">⏳ متأخّرة</span>' : '') + '</div>' +
      '<div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-top:6px;font-size:12px;color:#475569"><span>' + esc(CARRIERS[s.carrier] || '') + '</span>' +
      (s.tracking ? '<span dir="ltr" style="font-family:monospace;font-weight:800;word-break:break-all">' + esc(s.tracking) + '</span>' : '<span style="color:#b45309">بلا رقم تتبّع</span>') +
      (url ? '<a data-eu-track href="' + esc(url) + '" target="_blank" rel="noopener" style="' + BTN + ';text-decoration:none;display:inline-block">🔎 تتبّع</a>' : '') + (s.tracking ? '<button data-eu-copy="' + esc(s.tracking) + '" style="' + BTN + '">📋 نسخ</button>' : '') + '</div>' +
      '<div data-eu-money dir="rtl" style="font-size:12.5px;font-weight:800;color:#1f348f;margin-top:5px">' + esc(breakdown(s)) + '</div>' +
      '<div style="font-size:11.5px;color:#64748b;margin-top:3px;display:flex;gap:8px;flex-wrap:wrap">' + [s.seller ? '👤 ' + esc(s.seller) : '', SOURCES[s.source] ? esc(SOURCES[s.source]) : '', s.bought_at ? '🗓 ' + esc(String(s.bought_at).slice(0, 10)) : '', d != null ? 'من ' + d + ' يوم' : ''].filter(Boolean).map(function (x) { return '<span>' + x + '</span>'; }).join('') +
      (/^https?:\/\//i.test(String(s.item_url || '')) ? '<a href="' + esc(s.item_url) + '" target="_blank" rel="noopener" style="color:#1f348f">🔗 الإعلان</a>' : '') + '</div>' +
      (s.invoice_id != null ? '<div style="margin-top:4px"><a href="#" data-eu-inv="' + esc(s.invoice_id) + '" style="display:inline-block;background:#f8fafc;border:1px solid #e5e7eb;border-radius:99px;padding:2px 9px;font-size:11.5px;font-weight:800;color:#1f348f">🧾 ' + esc(inv ? invName(inv) : '#' + s.invoice_id) + '</a></div>' : '') +
      autoLine(s) + (s.status_note ? '<div style="font-size:11.5px;color:#334155;margin-top:3px">💬 ' + esc(s.status_note) + '</div>' : '') + (s.note ? '<div style="font-size:11.5px;color:#64748b;margin-top:2px">📝 ' + esc(s.note) + '</div>' : '') +
      (s.cancel_reason ? '<div style="font-size:11.5px;color:#991b1b;margin-top:2px">سبب الإلغاء: ' + esc(s.cancel_reason) + '</div>' : '') +
      '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px;align-items:center"><select data-eu-st="' + esc(s.id) + '" style="' + INP + ';width:auto;padding:5px 8px;font-size:12px">' + opts(STATUS, s.status) + '</select>' +
      '<button data-eu-edit="' + esc(s.id) + '" style="' + BTN + '">✏️ تعديل</button></div></div>';
  }
  function form(s, invoices) {
    s = s || {};
    var germ = (invoices || []).filter(function (x) { return x && x.inv_type === 'germany' && (x.status !== 'arrived' || String(x.id) === String(s.invoice_id)); });
    germ.sort(function (a, b) { return String(b.created_at || b.inv_date || '') < String(a.created_at || a.inv_date || '') ? -1 : 1; });
    var curInv = s.id ? (s.invoice_id != null ? String(s.invoice_id) : '') : (germ[0] ? String(germ[0].id) : '');
    var f = function (k, lbl, type, extra) { return '<label style="' + LBL + '">' + lbl + '<input data-ef="' + k + '" type="' + (type || 'text') + '" value="' + esc(s[k] == null ? '' : s[k]) + '" style="' + INP + '"' + (extra || '') + '></label>'; };
    return '<div data-eu-form style="border:1.5px solid #1f348f;border-radius:14px;padding:12px;margin-bottom:10px;background:#f8fafc">' +
      '<div style="font-weight:900;margin-bottom:8px">' + (s.id ? '✏️ تعديل القطعة' : '＋ قطعة جديدة') + '</div>' +
      '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:8px">' +
      '<label style="' + LBL + ';grid-column:1/-1">القطعة *<input data-ef="title" value="' + esc(s.title || '') + '" placeholder="شو اشتريت؟" style="' + INP + '"></label>' +
      '<label style="' + LBL + '">رقم التتبّع<input data-ef="tracking" dir="ltr" value="' + esc(s.tracking || '') + '" style="' + INP + '"></label>' +
      '<label style="' + LBL + '">شركة الشحن<select data-ef="carrier" style="' + INP + '">' + opts(CARRIERS, s.carrier || 'other') + '</select></label>' +
      '<label style="' + LBL + '">المصدر<select data-ef="source" style="' + INP + '">' + opts(SOURCES, s.source || 'kleinanzeigen') + '</select></label>' +
      f('seller', 'البائع') + f('item_url', 'رابط الإعلان', 'text', ' dir="ltr"') +
      f('eur_price', 'السعر €', 'number', ' min="0" step="any"') + f('eur_protection', 'حماية المشتري €', 'number', ' min="0" step="any"') + f('eur_shipping', 'الشحن €', 'number', ' min="0" step="any"') + f('eur_discount', 'الخصم €', 'number', ' min="0" step="any"') +
      '<div data-eu-preview style="font-size:13px;font-weight:900;color:#1f348f;align-self:end;padding-bottom:8px">الإجمالي: <span data-eu-prev-val>' + fmt(eurTotal(s)) + '</span>€</div>' +
      '<label style="' + LBL + '">تاريخ الشراء<input data-ef="bought_at" type="date" value="' + esc(String(s.bought_at || today()).slice(0, 10)) + '" style="' + INP + '"></label>' +
      '<label style="' + LBL + '">فاتورة التجميع<select data-ef="invoice_id" style="' + INP + '"><option value="">— بلا فاتورة —</option>' + germ.map(function (x) { return '<option value="' + esc(x.id) + '"' + (String(x.id) === curInv ? ' selected' : '') + '>' + esc(invName(x)) + '</option>'; }).join('') + '</select></label>' +
      '<label style="' + LBL + '">الحالة<select data-ef="status" style="' + INP + '">' + opts(STATUS, s.status || 'bought') + '</select></label>' +
      '<label style="' + LBL + ';grid-column:1/-1">ملاحظة الحالة<input data-ef="status_note" value="' + esc(s.status_note || '') + '" style="' + INP + '"></label>' +
      '<label style="' + LBL + ';grid-column:1/-1">ملاحظة<input data-ef="note" value="' + esc(s.note || '') + '" style="' + INP + '"></label></div>' +
      '<div style="display:flex;gap:6px;margin-top:10px"><button data-eu-save style="border:0;background:#0f1219;color:#fff;border-radius:10px;padding:8px 14px;font:inherit;font-size:13px;font-weight:900;cursor:pointer">💾 حفظ</button><button data-eu-cancel-form style="' + BTN + '">رجوع</button></div></div>';
  }

  function open(o) {
    o = o || {};
    var old = document.querySelector('[data-euparcels]'); if (old) old.remove();
    var w = document.createElement('div'); w.setAttribute('data-euparcels', ''); w.setAttribute('data-gmt-modal', '');
    w.style.cssText = 'position:fixed;inset:0;z-index:9500;background:rgba(15,18,25,.55);display:flex;align-items:flex-start;justify-content:center;padding:12px;overflow:auto;box-sizing:border-box';
    var box = document.createElement('div'); box.dir = 'rtl';
    box.style.cssText = 'background:#f1f5f9;border-radius:16px;padding:12px;width:100%;max-width:760px;box-sizing:border-box;box-shadow:0 20px 60px rgba(0,0,0,.25);font-family:inherit;overflow-x:hidden';
    w.appendChild(box); document.body.appendChild(w);
    var st = { f: 'all', q: '', edit: null, autoCarrier: true };
    var inv = function () { try { return (typeof o.invoices === 'function' ? o.invoices() : o.invoices) || []; } catch (_) { return []; } };
    var FILTERS = [['all', 'الكلّ'], ['open', 'مفتوحة'], ['arrived', 'وصلتني'], ['problem', 'مشاكل'], ['cancelled', 'ملغاة']];
    function shown() {
      var q = st.q.trim().toLowerCase();
      return LIST.filter(function (s) {
        if (st.f === 'open' && !isOpen(s)) return false; if ((st.f === 'arrived' || st.f === 'problem' || st.f === 'cancelled') && s.status !== st.f) return false;
        return !q || [s.title, s.tracking, s.seller, s.note].some(function (x) { return String(x || '').toLowerCase().indexOf(q) >= 0; });
      }).sort(byNewest);
    }
    function paintList() {
      var I = inv(), byId = {}; I.forEach(function (x) { byId[String(x.id)] = x; });
      var L = shown(), el = box.querySelector('[data-eu-list]');
      el.innerHTML = L.length ? L.map(function (s) { return card(s, byId); }).join('') : '<div style="text-align:center;color:#64748b;font-size:13px;padding:20px">ما في قطع هون.</div>';
      var sm = summary(LIST), chip = function (t) { return '<span style="background:#fff;border-radius:99px;padding:3px 10px;font-size:12px;font-weight:900">' + t + '</span>'; };
      box.querySelector('[data-eu-sum]').innerHTML = chip('🚚 بالطريق ' + sm.open) + chip('✅ وصلتني ' + sm.arrived) + chip('⚠️ مشاكل ' + sm.problem) + chip('💶 مجموع المفتوح €' + fmt(sm.eurOpen));
      box.querySelectorAll('[data-eu-f]').forEach(function (b) { var on = b.getAttribute('data-eu-f') === st.f; b.style.background = on ? '#0f1219' : '#fff'; b.style.color = on ? '#fff' : '#334155'; });
    }
    function paint() {
      var cur = st.edit && st.edit !== 'new' ? LIST.find(function (s) { return String(s.id) === String(st.edit); }) : null;
      box.innerHTML = '<div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-bottom:8px"><div style="flex:1;font-weight:900;font-size:16px;min-width:140px">📦 شحناتي بأوروبا</div>' +
        '<button data-eu-new style="border:0;background:#1f348f;color:#fff;border-radius:10px;padding:7px 12px;font:inherit;font-size:12.5px;font-weight:900;cursor:pointer">＋ قطعة جديدة</button><button data-eu-x style="' + BTN + '">✕</button></div>' +
        '<div data-eu-bot style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-bottom:8px;font-size:12px;font-weight:800;color:#475569"></div>' +
        '<div data-eu-sum style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px"></div>' +
        (st.edit !== null ? form(cur, inv()) : '') +
        '<input data-eu-q type="search" value="' + esc(st.q) + '" placeholder="🔍 ابحث: القطعة · رقم التتبّع · البائع · ملاحظة" style="' + INP + ';margin-bottom:8px">' +
        '<div style="display:flex;gap:4px;flex-wrap:wrap;margin-bottom:10px">' + FILTERS.map(function (t) { return '<button data-eu-f="' + t[0] + '" style="border:0;border-radius:999px;padding:6px 12px;font:inherit;font-size:12px;font-weight:900;cursor:pointer">' + t[1] + '</button>'; }).join('') + '</div>' +
        '<div data-eu-list data-gmt-list data-gmt-title="شحناتي بأوروبا"></div>';
      paintList(); paintBot();
    }
    var BOT = null;
    function paintBot() {
      var el = box.querySelector('[data-eu-bot]'); if (!el) return;
      var v = BOT || {}, txt, col = '#475569', bg = '#fff';
      if (v.err === 'no_key') { txt = '🤖 التتبّع التلقائي جاهز — بانتظار مفتاح 17TRACK (بيحطّه الأدمن مرّة وحدة)'; col = '#92400e'; bg = '#fef3c7'; }
      else if (v.err) { txt = '⚠️ آخر دورة ما زبطت: ' + v.err; col = '#991b1b'; bg = '#fee2e2'; }
      else txt = '🤖 التتبّع التلقائي كلّ ٥ دقايق' + (v.at ? ' · آخر دورة ' + relT(v.at) : '');
      el.innerHTML = '<span style="flex:1;min-width:150px;background:' + bg + ';color:' + col + ';border-radius:10px;padding:5px 9px;word-break:break-word">' + esc(txt) + '</span><button data-eu-sync style="' + BTN + '">🔄 حدّث الآن</button>';
    }
    async function loadBot() {
      try { var r = await req('GET', 'gmt_settings?key=eq.eu_track_last&select=value'); var x = r && r[0] && r[0].value; BOT = x ? (typeof x === 'string' ? JSON.parse(x) : x) : null; } catch (_) { BOT = null; }
      paintBot();
    }
    async function syncNow(btn) {
      if (btn) btn.disabled = true;
      try {
        var r = await req('POST', 'rpc/gmt_eu_sweep', { p_source: 'manual' });
        if (r && r.error === 'no_key') toast('🤖 التتبّع التلقائي جاهز — بانتظار مفتاح 17TRACK (بيحطّه الأدمن مرّة وحدة)', 'err');
        else if (r && r.ok) toast('انفحصت ' + (r.checked || 0) + ' · تغيّرت ' + (r.changed || 0), 'ok');
        else toast('⚠️ ما زبطت: ' + ((r && r.error) || 'خطأ'), 'err');
        await loadAll(); paintList(); await loadBot();
      } catch (err) { toast('تعذّر التحديث: ' + (err && err.message), 'err'); }
      var b = box.querySelector('[data-eu-sync]'); if (b) b.disabled = false;
    }
    function readForm() {
      var F = box.querySelector('[data-eu-form]'), v = {};
      F.querySelectorAll('[data-ef]').forEach(function (el) {
        var k = el.getAttribute('data-ef'), x = String(el.value || '').trim();
        if (/^eur_/.test(k)) v[k] = x === '' ? 0 : Number(x); else if (k === 'invoice_id') v[k] = x === '' ? null : Number(x); else v[k] = x === '' ? null : x;
      });
      return v;
    }
    function prev() { var F = box.querySelector('[data-eu-form]'); if (!F) return; var v = readForm(); F.querySelector('[data-eu-prev-val]').textContent = fmt(eurTotal(v)); }
    async function patchStatus(s, k) {
      var patch = { status: k, updated_at: new Date().toISOString() };
      if (k === 'cancelled') { var why = await ask('سبب إلغاء القطعة؟ (ما بتنحذف — بتضلّ بالسجلّ)'); if (!why || !String(why).trim()) { toast('لازم تكتب سبب الإلغاء', 'err'); return false; } patch.cancel_reason = String(why).trim(); }
      var r = await req('PATCH', 'gmt_eu_parcels?id=eq.' + encodeURIComponent(s.id), patch);
      audit({ action: 'eu_parcel_status', entity: 'gmt_eu_parcels', entityId: String(s.id), entityName: s.title, newValue: s.status + ' → ' + k });
      return r;
    }
    w.addEventListener('click', async function (e) {
      var t = e.target; if (!t.closest) return;
      if (t === w || t.closest('[data-eu-x]')) { w.remove(); return; }
      if (t.closest('[data-eu-new]')) { st.edit = 'new'; st.autoCarrier = true; paint(); return; }
      if (t.closest('[data-eu-cancel-form]')) { st.edit = null; paint(); return; }
      var f = t.closest('[data-eu-f]'); if (f) { st.f = f.getAttribute('data-eu-f'); paintList(); return; }
      var ed = t.closest('[data-eu-edit]'); if (ed) { st.edit = ed.getAttribute('data-eu-edit'); st.autoCarrier = false; paint(); var F = box.querySelector('[data-eu-form]'); if (F) F.scrollIntoView({ block: 'start' }); return; }
      if (t.closest('[data-eu-track]')) return;   /* (B1487) رابط عادي target=_blank — المتصفّح ما بيمنعه (كان window.open ⇒ «popup_blocked») */
      var sy = t.closest('[data-eu-sync]'); if (sy) { syncNow(sy); return; }
      var cp = t.closest('[data-eu-copy]'); if (cp) { var tx = cp.getAttribute('data-eu-copy'); try { await navigator.clipboard.writeText(tx); toast('اننسخ ✅', 'ok'); } catch (_) { toast('تعذّر النسخ — انسخه يدوياً: ' + tx, 'err'); } return; }
      var ii = t.closest('[data-eu-inv]'); if (ii) { e.preventDefault(); if (o.onOpenInv) { w.remove(); o.onOpenInv(ii.getAttribute('data-eu-inv')); } return; }
      if (t.closest('[data-eu-save]')) {
        var v = readForm(); if (!v.title) { toast('اكتب اسم القطعة', 'err'); return; }
        var isNew = st.edit === 'new', cur = isNew ? null : LIST.find(function (s) { return String(s.id) === String(st.edit); });
        if (v.status === 'cancelled' && (!cur || cur.status !== 'cancelled')) { var why = await ask('سبب إلغاء القطعة؟ (ما بتنحذف — بتضلّ بالسجلّ)'); if (!why || !String(why).trim()) { toast('لازم تكتب سبب الإلغاء', 'err'); return; } v.cancel_reason = String(why).trim(); }
        try {
          v.updated_at = new Date().toISOString(); var r;
          if (isNew) { v.created_by = who() || null; r = await req('POST', 'gmt_eu_parcels', v); }
          else r = await req('PATCH', 'gmt_eu_parcels?id=eq.' + encodeURIComponent(st.edit), v);
          var row = r && r[0];
          audit({ action: isNew ? 'eu_parcel_add' : (cur && cur.status !== v.status ? 'eu_parcel_status' : 'eu_parcel_edit'), entity: 'gmt_eu_parcels', entityId: String(row ? row.id : st.edit), entityName: v.title, newValue: v.tracking + ' · ' + eurTotal(v) + '€ · ' + v.status });
          await loadAll(); st.edit = null; paint(); toast('انحفظت ✅', 'ok');
        } catch (err) { toast('تعذّر الحفظ: ' + err.message, 'err'); }
      }
    });
    w.addEventListener('input', function (e) {
      var t = e.target; if (!t || !t.matches) return;
      if (t.matches('[data-eu-q]')) { st.q = t.value; paintList(); return; }
      if (t.matches('[data-ef="tracking"]') && st.autoCarrier) { var c = box.querySelector('[data-ef="carrier"]'); if (c) c.value = carrierOf(t.value); }
      if (t.matches('[data-ef^="eur_"]')) prev();
    });
    w.addEventListener('change', async function (e) {
      var t = e.target; if (!t || !t.matches) return;
      if (t.matches('[data-ef="carrier"]')) { st.autoCarrier = false; return; }
      if (t.matches('[data-eu-st]')) {
        var s = LIST.find(function (x) { return String(x.id) === String(t.getAttribute('data-eu-st')); }); if (!s || s.status === t.value) return;
        try { var r = await patchStatus(s, t.value); if (r) { await loadAll(); toast('انحفظت ✅', 'ok'); } paintList(); }
        catch (err) { toast('تعذّر التحديث: ' + err.message, 'err'); paintList(); }
      }
    });
    paint();
    loadAll().then(function () { if (document.body.contains(w)) paintList(); }); loadBot();
    return w;
  }
  g.GMTEuParcels = { STATUS: STATUS, CARRIERS: CARRIERS, carrierOf: carrierOf, trackUrl: trackUrl, eurTotal: eurTotal, summary: summary, loadAll: loadAll, open: open };
  if (typeof module !== 'undefined' && module.exports) module.exports = g.GMTEuParcels;
})(typeof window !== 'undefined' ? window : globalThis);
