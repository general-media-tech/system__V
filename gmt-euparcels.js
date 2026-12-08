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
  async function req(method, path, body, prefer) {
    var M = db(), h = { apikey: M.key, Authorization: 'Bearer ' + M.key, 'Content-Type': 'application/json', Prefer: prefer || 'return=representation' };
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

  /* ── تفكيك لقطع + صور الوصول: صافي ── */
  var KINDS = { actual: 'القطعة الفعلية', contents: 'المحتويات/الملحقات', box: 'العلبة', details: 'تفاصيل/عيوب' };
  function arr(v) { if (typeof v === 'string') { try { v = JSON.parse(v); } catch (_) { v = null; } } return Array.isArray(v) ? v : []; }
  function parts(s) { return arr(s && s.parts); }
  function tplKey(s) {
    var it = arr(s && s.items)[0];
    if (it && it.product_id) return 'p:' + it.product_id;
    return 't:' + String((s && s.title) || '').toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim();
  }
  function cleanPart(p) { return { name: String(p.name || '').trim(), pname: p.pname || '', product_id: p.product_id || null, barcode: p.barcode || '', qty: num(p.qty) || 1, sale: p.sale === '' || p.sale == null ? 0 : num(p.sale), pct: p.pct === '' || p.pct == null ? 0 : num(p.pct) }; }
  function distribute(rows) {
    var w = rows.map(function (r) { return num(r.sale) * (num(r.qty) || 1); }), sum = w.reduce(function (a, b) { return a + b; }, 0);
    if (!(sum > 0)) return false;
    var acc = 0; rows.forEach(function (r, i) { if (i === rows.length - 1) r.pct = r2(100 - acc); else { r.pct = r2(w[i] / sum * 100); acc = r2(acc + r.pct); } });
    return true;
  }
  function validUrl(u) { return /^https?:\/\//i.test(String(u || '')); }

  /* ── الواجهة ── */
  var BTN = 'border:1.5px solid #e5e7eb;background:#fff;border-radius:10px;padding:5px 9px;font:inherit;font-size:12px;font-weight:800;cursor:pointer';
  var INP = 'border:1.5px solid #e5e7eb;border-radius:10px;padding:7px 9px;font:inherit;font-size:13px;width:100%;box-sizing:border-box;min-width:0';
  var LBL = 'font-size:11.5px;font-weight:800;min-width:0';
  function opts(map, cur) { return Object.keys(map).map(function (k) { return '<option value="' + k + '"' + (cur === k ? ' selected' : '') + '>' + esc(Array.isArray(map[k]) ? map[k][0] : map[k]) + '</option>'; }).join(''); }
  /* (seq B1492) «بكل فاتوره بحدد متوسط سعر الصرف · هو على اساسها بيحدد سعر مشترياته» — السعر من الفاتورة (import_log.eur_rate) */
  function rateOf(inv) { var r = Number(inv && inv.eur_rate); return r > 0 ? r : 1.10; }
  /* (seq B1493) «بحتفظ بسعر شراء الاصلي … لحتى اعرف اقارن لما اشتري المرات القادمه» — نفس القطعة اشتريتها قبل؟ */
  function toks(t) { return String(t || '').toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/).filter(function (w) { return w.length >= 2 && !/^(mit|und|the|for|ohne|body|only|neu|new|leerer|leer)$/.test(w); }); }
  function similar(list, title, skipId) {
    var a = toks(title); if (!a.length) return [];
    var need = a.length === 1 ? 1 : 2;
    return (list || []).filter(function (x) { if (!x || String(x.id) === String(skipId) || x.status === 'cancelled') return false; var b = toks(x.title); return a.filter(function (w) { return b.indexOf(w) >= 0; }).length >= need; })
      .sort(function (x, y) { return String(y.bought_at || '').localeCompare(String(x.bought_at || '')); }).slice(0, 3);
  }
  function histHTML(list, title, skipId) {
    var L = similar(list, title, skipId); if (!L.length) return '';
    return '<div style="background:#eff6ff;border-radius:10px;padding:6px 9px;font-size:11.5px;font-weight:800;color:#1e3a8a">📊 اشتريت قبل:' + L.map(function (x) {
      return '<div>• ' + esc(x.title) + ' — سعر البائع <b>' + fmt(x.eur_price) + '€</b> · واصل ' + fmt(eurTotal(x)) + '€' + (x.bought_at ? ' · ' + esc(String(x.bought_at).slice(0, 10)) : '') + '</div>';
    }).join('') + '</div>';
  }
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
      (s.invoice_id != null ? '<div style="margin-top:4px"><a href="#" data-eu-inv="' + esc(s.invoice_id) + '" style="display:inline-block;background:#f8fafc;border:1px solid #e5e7eb;border-radius:99px;padding:2px 9px;font-size:11.5px;font-weight:800;color:#1f348f">🧾 ' + esc(inv ? invName(inv) : '#' + s.invoice_id) + '</a>' + (inv && s.status !== 'cancelled' ? '<span data-eu-usd style="font-size:11.5px;font-weight:800;color:#166534;margin-inline-start:6px">≈ ' + fmt(eurTotal(s) * rateOf(inv)) + '$ (1€ = ' + rateOf(inv) + '$)</span>' : '') + '</div>' : '') +
      partsLine(s) + thumbsLine(s) + autoLine(s) + (s.status_note ? '<div style="font-size:11.5px;color:#334155;margin-top:3px">💬 ' + esc(s.status_note) + '</div>' : '') + (s.note ? '<div style="font-size:11.5px;color:#64748b;margin-top:2px">📝 ' + esc(s.note) + '</div>' : '') +
      (s.cancel_reason ? '<div style="font-size:11.5px;color:#991b1b;margin-top:2px">سبب الإلغاء: ' + esc(s.cancel_reason) + '</div>' : '') +
      '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px;align-items:center"><select data-eu-st="' + esc(s.id) + '" style="' + INP + ';width:auto;padding:5px 8px;font-size:12px">' + opts(STATUS, s.status) + '</select>' +
      '<button data-eu-edit="' + esc(s.id) + '" style="' + BTN + '">✏️ تعديل</button>' +
      '<button data-eu-split="' + esc(s.id) + '" style="' + BTN + '">🧩 فكّك لقطع</button>' +
      '<button data-eu-photos="' + esc(s.id) + '" style="' + BTN + '">📷 صور الوصول</button>' + applyBits(s) + '</div>' +
      '<div data-eu-split-slot="' + esc(s.id) + '"></div><div data-eu-ph-slot="' + esc(s.id) + '"></div></div>';
  }
  function partsLine(s) {
    var P = parts(s); if (P.length < 2) return '';
    return '<div data-eu-parts style="font-size:12px;font-weight:800;color:#6d28d9;margin-top:4px;word-break:break-word;overflow-wrap:anywhere">🧩 ' + P.length + ' قطع: ' + P.map(function (p) { return esc(p.name); }).join(' · ') + '</div>';
  }
  function thumbsLine(s) {
    var ph = arr(s.photos).filter(function (p) { return p && validUrl(p.url); }); if (!ph.length) return '';
    return '<div data-eu-thumbs style="display:flex;gap:4px;align-items:center;flex-wrap:wrap;margin-top:5px"><span style="font-size:12px;font-weight:800;color:#475569">📷 ' + ph.length + '</span>' +
      ph.slice(0, 6).map(function (p) { return '<a href="' + esc(p.url) + '" target="_blank" rel="noopener"><img src="' + esc(p.url) + '" alt="" loading="lazy" style="width:48px;height:48px;object-fit:cover;border-radius:8px;border:1px solid #e5e7eb;display:block"></a>'; }).join('') + '</div>';
  }
  function applyBits(s) {
    if (parts(s).length < 2 || s.invoice_id == null) return '';
    if (s.split_applied_at) return '<span data-eu-applied style="border-radius:99px;padding:3px 9px;font-size:11.5px;font-weight:900;background:#dcfce7;color:#166534">✅ مطبّق على الفاتورة</span><button data-eu-undo="' + esc(s.id) + '" style="' + BTN + '">↩️ تراجع</button>';
    return '<button data-eu-apply="' + esc(s.id) + '" style="' + BTN + '">🧾 طبّقها على الفاتورة</button>';
  }
  function form(s, invoices) {
    s = s || {};
    var germ = (invoices || []).filter(function (x) { return x && x.inv_type === 'germany' && (x.status !== 'arrived' || String(x.id) === String(s.invoice_id)); });
    germ.sort(function (a, b) { return String(b.created_at || b.inv_date || '') < String(a.created_at || a.inv_date || '') ? -1 : 1; });
    var curInv = s.id ? (s.invoice_id != null ? String(s.invoice_id) : '') : (germ[0] ? String(germ[0].id) : '');
    var f = function (k, lbl, type, extra) { return '<label style="' + LBL + '">' + lbl + '<input data-ef="' + k + '" type="' + (type || 'text') + '" value="' + esc(s[k] == null ? '' : s[k]) + '" style="' + INP + '"' + (extra || '') + '></label>'; };
    return '<div data-eu-form style="border:1.5px solid #1f348f;border-radius:14px;padding:12px;margin-bottom:10px;background:#f8fafc">' +
      '<div style="font-weight:900;margin-bottom:8px">' + (s.id ? '✏️ تعديل القطعة' : '＋ قطعة جديدة') + '</div>' +
      /* (PUR-F24 · seq B1490/B1491) «لما اضيفني هيك الرساله … وهو يعرف» — الصق ملخّص الشراء أو اكتب «الاسم + الكلفة + رقم التتبّع» */
      (s.id ? '' : '<div data-eu-paste-box style="margin-bottom:8px"><textarea data-eu-paste rows="3" placeholder="📋 الصق رسالة الشراء هون (Kleinanzeigen · eBay) — أو اكتب: اسم القطعة + كلفتها + رقم التتبّع" style="' + INP + ';resize:vertical;min-height:62px"></textarea>' +
        '<div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-top:4px"><button data-eu-parse style="' + BTN + '">✨ عبّي لحاله</button><span data-eu-parse-msg style="font-size:11.5px;font-weight:800;color:#475569"></span></div></div>') +
      '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:8px">' +
      '<label style="' + LBL + ';grid-column:1/-1">القطعة *<input data-ef="title" value="' + esc(s.title || '') + '" placeholder="شو اشتريت؟" style="' + INP + '"></label>' +
      '<div data-eu-hist style="grid-column:1/-1"></div>' +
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
    var st = { f: 'all', q: '', edit: null, autoCarrier: true, split: null, ph: null };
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
      paintBoxes();
      var sm = summary(LIST), chip = function (t) { return '<span style="background:#fff;border-radius:99px;padding:3px 10px;font-size:12px;font-weight:900">' + t + '</span>'; };
      box.querySelector('[data-eu-sum]').innerHTML = chip('🚚 بالطريق ' + sm.open) + chip('✅ وصلتني ' + sm.arrived) + chip('⚠️ مشاكل ' + sm.problem) + chip('💶 مجموع المفتوح €' + fmt(sm.eurOpen)) +
        I.filter(function (x) { return x && x.inv_type === 'germany' && x.status === 'transit'; }).map(function (x) { return '<button data-eu-rate="' + esc(x.id) + '" title="متوسّط سعر الصرف لهالفاتورة — كلّ قطعها بتتسعّر عليه لحدّ ما تنختم" style="' + BTN + ';border-radius:99px">💱 ' + esc(x.inv_number || '#' + x.id) + ': 1€ = ' + rateOf(x) + '$ ✏️</button>'; }).join('');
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
      paintList(); paintBot(); paintHist();
    }
    var BOT = null;
    function paintBot() {
      var el = box.querySelector('[data-eu-bot]'); if (!el) return;
      var v = BOT || {}, txt, col = '#475569', bg = '#fff';
      if (v.err === 'no_key') { txt = '🤖 التتبّع التلقائي جاهز — بانتظار مفتاح التتبّع PKGE_KEY (pkge.net — Hermes) أو DHL_KEY (بيحطّه الأدمن مرّة وحدة)'; col = '#92400e'; bg = '#fef3c7'; }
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
        if (r && r.error === 'no_key') toast('🤖 التتبّع التلقائي جاهز — بانتظار مفتاح التتبّع PKGE_KEY (pkge.net — Hermes) أو DHL_KEY (بيحطّه الأدمن مرّة وحدة)', 'err');
        else if (r && r.ok) toast('انفحصت ' + (r.checked || 0) + ' · تغيّرت ' + (r.changed || 0), 'ok');
        else toast('⚠️ ما زبطت: ' + ((r && r.error) || 'خطأ'), 'err');
        await loadAll(); paintList(); await loadBot();
      } catch (err) { toast('تعذّر التحديث: ' + (err && err.message), 'err'); }
      var b = box.querySelector('[data-eu-sync]'); if (b) b.disabled = false;
    }

    /* ── 🧩 تفكيك لقطع ── */
    function parcelById(id) { return LIST.find(function (x) { return String(x.id) === String(id); }); }
    function rateFor(s) {
      var iv = s && s.invoice_id != null ? inv().find(function (x) { return String(x.id) === String(s.invoice_id); }) : null;
      if (iv) { var its = arr(iv.items_snapshot); for (var i = 0; i < its.length; i++) { var rt = its[i] && its[i].eur && num(its[i].eur.rate); if (rt > 0) return rt; } }
      return 1.10;
    }
    function paintBoxes() {
      box.querySelectorAll('[data-eu-split-slot]').forEach(function (sl) { sl.innerHTML = st.split && String(st.split.id) === sl.getAttribute('data-eu-split-slot') ? splitHtml() : ''; });
      box.querySelectorAll('[data-eu-ph-slot]').forEach(function (sl) { sl.innerHTML = st.ph && String(st.ph.id) === sl.getAttribute('data-eu-ph-slot') ? phHtml() : ''; });
      refreshSplit();
    }
    function splitHtml() {
      var S = st.split, FI = INP + ';padding:6px 8px;font-size:12.5px';
      return '<div data-eu-split-box style="border:1.5px dashed #6d28d9;border-radius:12px;padding:10px;margin-top:8px;background:#faf5ff;min-width:0">' +
        '<div style="font-weight:900;font-size:13px;margin-bottom:6px">🧩 تفكيك «' + esc((parcelById(S.id) || {}).title) + '» لقطع</div>' +
        (S.note ? '<div data-sp-note style="font-size:11.5px;font-weight:800;color:#6d28d9;margin-bottom:6px">' + esc(S.note) + '</div>' : '') +
        (S.loading ? '<div style="font-size:12px;color:#64748b">… عم دوّر على تفكيك سابق</div>' : S.rows.map(function (r, i) {
          return '<div data-sp-row="' + i + '" style="border:1px solid #e9d5ff;border-radius:10px;padding:7px;margin-bottom:6px;background:#fff;min-width:0">' +
            '<input data-sp-n value="' + esc(r.name) + '" placeholder="اسم القطعة" style="' + FI + ';margin-bottom:5px">' +
            '<div style="position:relative;margin-bottom:5px"><input data-sp-q value="' + esc(r.pname || '') + '" placeholder="🔗 اربطها بمنتج (اسم أو باركود)" style="' + FI + '"><div data-sp-sug style="position:absolute;z-index:3;inset-inline:0;top:100%;background:#fff;border-radius:8px;box-shadow:0 6px 20px rgba(0,0,0,.18)"></div></div>' +
            '<div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px">' +
            '<label style="' + LBL + '">الكمّية<input data-sp-qty type="number" min="1" step="any" value="' + esc(r.qty) + '" style="' + FI + '"></label>' +
            '<label style="' + LBL + '">مبيع $<input data-sp-sale type="number" min="0" step="any" value="' + esc(r.sale) + '" style="' + FI + '"></label>' +
            '<label style="' + LBL + '">نسبة %<input data-sp-pct type="number" min="0" step="any" value="' + esc(r.pct) + '" style="' + FI + '"></label></div>' +
            '<div style="display:flex;gap:6px;align-items:center;margin-top:5px"><span data-sp-calc style="flex:1;font-size:12px;font-weight:800;color:#1f348f;min-width:0"></span><button data-sp-del="' + i + '" style="' + BTN + '">🗑</button></div></div>';
        }).join('')) +
        '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center"><button data-sp-add style="' + BTN + '">➕ قطعة</button><button data-sp-dist style="' + BTN + '">⚖️ وزّع حسب سعر المبيع</button><span data-sp-total style="font-size:12.5px;font-weight:900"></span></div>' +
        '<div style="display:flex;gap:6px;margin-top:8px"><button data-sp-save style="border:0;background:#6d28d9;color:#fff;border-radius:10px;padding:8px 14px;font:inherit;font-size:13px;font-weight:900;cursor:pointer">💾 احفظ التفكيك</button><button data-sp-close style="' + BTN + '">رجوع</button></div></div>';
    }
    function refreshSplit() {
      var S = st.split, B = box.querySelector('[data-eu-split-box]'); if (!S || !B || S.loading) return;
      var P = parcelById(S.id) || {}, tot = num(P.eur_total != null ? P.eur_total : eurTotal(P)), rate = rateFor(P), sum = 0;
      B.querySelectorAll('[data-sp-row]').forEach(function (el) {
        var r = S.rows[Number(el.getAttribute('data-sp-row'))]; if (!r) return; var pc = num(r.pct); sum += pc;
        var eur = r2(tot * pc / 100); el.querySelector('[data-sp-calc]').textContent = '≈ ' + fmt(eur) + '€ · ' + fmt(eur * rate) + '$';
      });
      var T = B.querySelector('[data-sp-total]'); if (T) { T.textContent = 'المجموع ' + fmt(sum) + '٪'; T.style.color = Math.abs(sum - 100) > 0.05 ? '#b91c1c' : '#15803d'; }
    }
    function repaintSplit() { var sl = box.querySelector('[data-eu-split-slot="' + String(st.split.id).replace(/"/g, '') + '"]'); if (sl) { sl.innerHTML = splitHtml(); refreshSplit(); } }
    function blankRow() { return { name: '', pname: '', product_id: null, barcode: '', qty: 1, sale: '', pct: '' }; }
    async function openSplit(id) {
      var P = parcelById(id); if (!P) return;
      if (st.split && String(st.split.id) === String(id)) { st.split = null; paintBoxes(); return; }
      var saved = parts(P); st.ph = null;
      st.split = { id: id, rows: saved.map(function (p) { return Object.assign(blankRow(), p); }), note: '', loading: false, sugs: {} };
      if (!saved.length) {
        st.split.loading = true; paintBoxes();
        var S = st.split;
        try { var t = await req('GET', 'gmt_combo_templates?key=eq.' + encodeURIComponent(tplKey(P)) + '&select=*'); var tp = t && t[0];
          if (tp && arr(tp.parts).length) { S.rows = arr(tp.parts).map(function (p) { return Object.assign(blankRow(), p); }); S.note = '💡 اقترحتلك نفس تفكيك المرّة الماضية — عدّل إذا لازم'; } } catch (_) {}
        if (!S.rows.length) S.rows = [blankRow(), blankRow()];
        S.loading = false;
      }
      paintBoxes();
    }
    var spTimer = null;
    function searchProducts(rowEl, q) {
      clearTimeout(spTimer); var sug = rowEl.querySelector('[data-sp-sug]'), i = Number(rowEl.getAttribute('data-sp-row'));
      q = String(q || '').trim().replace(/[*,()]/g, ' ').trim(); if (q.length < 2) { sug.innerHTML = ''; return; }
      spTimer = setTimeout(async function () {
        try {
          var L = await req('GET', 'products?select=id,name,barcode,price&or=(name.ilike.*' + encodeURIComponent(q) + '*,barcode.ilike.*' + encodeURIComponent(q) + '*)&limit=8') || [];
          if (!st.split || !document.body.contains(sug)) return; st.split.sugs[i] = L;
          sug.innerHTML = L.map(function (p, k) { return '<button type="button" data-sp-pick="' + k + '" style="display:block;width:100%;text-align:start;border:0;background:#fff;padding:7px 9px;font:inherit;font-size:12px;cursor:pointer;word-break:break-word">' + esc(p.name) + ' <span dir="ltr" style="color:#64748b">' + esc(p.barcode || '') + '</span></button>'; }).join('') || '<div style="padding:7px 9px;font-size:12px;color:#64748b">ما لقيت</div>';
        } catch (_) { sug.innerHTML = ''; }
      }, 300);
    }
    async function saveSplit() {
      var S = st.split, P = S && parcelById(S.id); if (!P) return;
      var rows = S.rows.map(cleanPart).filter(function (r) { return r.name; });
      if (rows.length < 2) { toast('لازم قطعتين على الأقل بأسماء', 'err'); return; }
      var sum = rows.reduce(function (a, r) { return a + r.pct; }, 0);
      if (Math.abs(sum - 100) > 0.05) { toast('مجموع النسب لازم يكون ١٠٠٪ (هلّق ' + fmt(sum) + ')', 'err'); return; }
      try {
        var r = await req('PATCH', 'gmt_eu_parcels?id=eq.' + encodeURIComponent(P.id), { parts: rows });
        if (r && r[0]) Object.assign(P, r[0]); else P.parts = rows;
        var key = tplKey(P), ttl = (arr(P.items)[0] && arr(P.items)[0].name) || P.title;
        try { await req('POST', 'gmt_combo_templates?on_conflict=key', { key: key, title: ttl, parts: rows, updated_by: who() || null }, 'resolution=merge-duplicates,return=minimal'); } catch (_) { toast('انحفظ التفكيك بس ما انحفظ كقالب', 'err'); }
        audit({ action: 'eu_parcel_split', entity: 'gmt_eu_parcels', entityId: String(P.id), entityName: P.title, newValue: rows.length + ' قطع' });
        st.split = null; paintList(); toast('انحفظ التفكيك ✅', 'ok');
      } catch (err) { toast('تعذّر حفظ التفكيك: ' + err.message, 'err'); }
    }
    async function rpcSplit(fn, id, msg, okMsg) {
      var P = parcelById(id); if (!P || !g.confirm(msg)) return;
      try {
        var r = await req('POST', 'rpc/' + fn, { p_id: id, p_actor: who() || null });
        if (r && r.ok) { toast(okMsg, 'ok'); audit({ action: fn, entity: 'gmt_eu_parcels', entityId: String(id), entityName: P.title }); }
        else toast('⚠️ ' + ((r && r.error) || 'ما زبطت'), 'err');
        await loadAll(); paintList();
      } catch (err) { toast('تعذّرت العملية: ' + err.message, 'err'); }
    }

    /* ── 📷 صور الوصول ── */
    function phHtml() {
      var P = parcelById(st.ph.id) || {}, PP = parts(P), FI = INP + ';padding:6px 8px;font-size:12.5px';
      return '<div data-eu-ph-box style="border:1.5px dashed #0e7490;border-radius:12px;padding:10px;margin-top:8px;background:#ecfeff;min-width:0">' +
        '<div style="font-weight:900;font-size:13px;margin-bottom:6px">📷 صور الوصول</div>' +
        '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:6px">' +
        '<label style="' + LBL + '">الصورة لـ<select data-ph-target style="' + FI + '"><option value="">القطعة كلّها</option>' + PP.map(function (p, i) { return '<option value="' + i + '">' + esc(p.name) + '</option>'; }).join('') + '</select></label>' +
        '<label style="' + LBL + '">النوع<select data-ph-kind style="' + FI + '">' + opts(KINDS, 'actual') + '</select></label></div>' +
        '<label style="display:flex;gap:6px;align-items:center;font-size:12px;font-weight:800;margin:8px 0"><input data-ph-prod type="checkbox" checked> ضيفها لصور المنتج كمان (العدسة والجرد)</label>' +
        '<input data-ph-file type="file" accept="image/*" multiple style="' + FI + '">' +
        '<div data-ph-status style="font-size:12px;font-weight:800;margin-top:6px;color:#0e7490"></div>' +
        '<button data-ph-close style="' + BTN + ';margin-top:6px">رجوع</button></div>';
    }
    async function uploadPhotos(fileEl) {
      var B = fileEl.closest('[data-eu-ph-box]'), P = parcelById(st.ph && st.ph.id), files = Array.prototype.slice.call(fileEl.files || []); if (!P || !files.length) return;
      var stat = B.querySelector('[data-ph-status]'), tv = B.querySelector('[data-ph-target]').value, kind = B.querySelector('[data-ph-kind]').value, toProd = B.querySelector('[data-ph-prod]').checked;
      var idx = tv === '' ? null : Number(tv), PP = parts(P), pid = idx != null ? (PP[idx] && PP[idx].product_id) : (arr(P.items)[0] || {}).product_id;
      var iv = P.invoice_id != null ? inv().find(function (x) { return String(x.id) === String(P.invoice_id); }) : null, M, by = who() || null, got = [];
      try { M = db(); } catch (err) { toast('تعذّر الرفع: ' + err.message, 'err'); return; }
      for (var i = 0; i < files.length; i++) {
        var f = files[i]; if (stat) stat.textContent = '… عم يرفع ' + (i + 1) + '/' + files.length;
        try {
          try { if (g.GMTImgShrink) f = (await g.GMTImgShrink(f)) || f; } catch (_) {}
          var ext = (String(f.type || '').split('/')[1] || 'jpg').replace(/[^a-z0-9]/gi, '').slice(0, 4) || 'jpg', tail = 'eu/' + P.id + '/' + Date.now() + '_' + i + '.' + ext;
          var up = await fetch(M.url + '/storage/v1/object/products-images/' + tail, { method: 'POST', headers: { apikey: M.key, Authorization: 'Bearer ' + M.key, 'Content-Type': f.type || 'image/jpeg', 'x-upsert': 'true' }, body: f });
          if (!up.ok) throw new Error('HTTP ' + up.status);
          got.push({ url: M.url + '/storage/v1/object/public/products-images/' + tail, part: idx, kind: kind, at: new Date().toISOString(), by: by });
        } catch (err) { toast('تعذّر رفع صورة: ' + (err && err.message), 'err'); }
      }
      fileEl.value = '';
      if (!got.length) { if (stat) stat.textContent = ''; return; }
      try {
        var all = arr(P.photos).concat(got), r = await req('PATCH', 'gmt_eu_parcels?id=eq.' + encodeURIComponent(P.id), { photos: all });
        if (r && r[0]) Object.assign(P, r[0]); else P.photos = all;
      } catch (err) { toast('انرفعت الصور بس ما انحفظت بالقطعة: ' + err.message, 'err'); }
      if (toProd && pid) {
        try {
          var pr = await req('GET', 'products?id=eq.' + encodeURIComponent(pid) + '&select=id,image_url,images,image_meta'), p0 = pr && pr[0];
          if (p0) {
            var imgs = arr(p0.images).slice(), meta = p0.image_meta; if (typeof meta === 'string') { try { meta = JSON.parse(meta); } catch (_) { meta = null; } } meta = meta && typeof meta === 'object' && !Array.isArray(meta) ? Object.assign({}, meta) : {};
            got.forEach(function (x) { imgs.push(x.url); var m = { k: kind, src: 'own', at: x.at, by: by }; if (iv && iv.inv_number) m.inv = iv.inv_number; meta[x.url] = m; });
            var patch = { images: imgs, image_meta: meta }; if (!p0.image_url) patch.image_url = got[0].url;
            await req('PATCH', 'products?id=eq.' + encodeURIComponent(pid), patch);
          }
        } catch (err) { toast('انحفظت الصور بس ما انضافت للمنتج: ' + err.message, 'err'); }
      }
      st.ph = null; paintList(); toast('انرفعت ' + got.length + ' صورة ✅', 'ok');
    }
    function readForm() {
      var F = box.querySelector('[data-eu-form]'), v = {};
      F.querySelectorAll('[data-ef]').forEach(function (el) {
        var k = el.getAttribute('data-ef'), x = String(el.value || '').trim();
        if (/^eur_/.test(k)) v[k] = x === '' ? 0 : Number(x); else if (k === 'invoice_id') v[k] = x === '' ? null : Number(x); else v[k] = x === '' ? null : x;
      });
      return v;
    }
    function paintHist() { var F = box.querySelector('[data-eu-form]'), h = F && F.querySelector('[data-eu-hist]'), t = F && F.querySelector('[data-ef="title"]'); if (h && t) h.innerHTML = histHTML(LIST, t.value, st.edit !== 'new' ? st.edit : null); }
    async function setRate(id) {
      var x = inv().find(function (v) { return String(v.id) === String(id); }); if (!x) return;
      var a = g.prompt('متوسّط سعر صرف اليورو لفاتورة ' + (x.inv_number || '#' + id) + ' (كم دولار لكلّ ١ يورو؟ مثلاً 1.10 = 110$ لكلّ 100€):', String(rateOf(x)));
      if (a == null) return; var r = Number(String(a).replace(',', '.').trim()); if (!(r >= 0.5 && r <= 2)) { toast('سعر غلط — اكتب متل 1.10', 'err'); return; }
      try {
        var out = await req('POST', 'rpc/gmt_eu_set_rate', { p_inv: Number(id), p_rate: r, p_actor: who() || null });
        if (!out || !out.ok) { toast((out && out.error) || 'ما زبط', 'err'); return; }
        x.eur_rate = r; if (out.total != null) x.total_amount = out.total; paintList();
        toast('✅ ' + (x.inv_number || '') + ' صارت على ' + r + ' — المجموع ' + out.total + '$', 'ok');
      } catch (e) { toast('تعذّر: ' + (e && e.message), 'err'); }
    }
    function fillFromPaste() {
      var F = box.querySelector('[data-eu-form]'), ta = F && F.querySelector('[data-eu-paste]'), msg = F && F.querySelector('[data-eu-parse-msg]');
      if (!ta || !String(ta.value || '').trim()) return;
      if (!g.GMTEuParse) { if (msg) msg.textContent = 'وحدة القراءة مو محمّلة'; return; }
      var r = g.GMTEuParse.parse(ta.value), set = function (k, v) { var el = F.querySelector('[data-ef="' + k + '"]'); if (el && v != null && v !== '') el.value = v; };
      set('title', r.title); set('tracking', r.tracking); set('source', r.source); set('status', r.status);
      if (r.tracking) set('carrier', carrierOf(r.tracking));
      set('eur_price', r.eur_price || ''); set('eur_protection', r.eur_protection || 0); set('eur_shipping', r.eur_shipping || 0); set('eur_discount', r.eur_discount || 0);
      var nt = [r.landed ? 'كلفة واصلة (شاملة كلّ شي)' : '', r.note].filter(Boolean).join(' · '); if (nt) set('note', nt);
      prev(); paintHist();
      if (msg) { msg.style.color = r.warnings.length ? '#b45309' : '#15803d'; msg.textContent = r.warnings.length ? '⚠️ ' + r.warnings.join(' · ') : '✅ تعبّت — راجعها واحفظ (' + fmt(eurTotal(readForm())) + '€)'; }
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
      var sp = t.closest('[data-eu-split]'); if (sp) { openSplit(sp.getAttribute('data-eu-split')); return; }
      var phb = t.closest('[data-eu-photos]'); if (phb) { var pid0 = phb.getAttribute('data-eu-photos'); st.ph = st.ph && String(st.ph.id) === pid0 ? null : { id: pid0 }; st.split = null; paintBoxes(); return; }
      if (t.closest('[data-ph-close]')) { st.ph = null; paintBoxes(); return; }
      if (t.closest('[data-sp-close]')) { st.split = null; paintBoxes(); return; }
      if (st.split && t.closest('[data-eu-split-box]')) {
        var S = st.split;
        if (t.closest('[data-sp-add]')) { S.rows.push(blankRow()); repaintSplit(); return; }
        var dl = t.closest('[data-sp-del]'); if (dl) { S.rows.splice(Number(dl.getAttribute('data-sp-del')), 1); repaintSplit(); return; }
        if (t.closest('[data-sp-dist]')) { if (!distribute(S.rows)) toast('اكتب سعر المبيع للقطع أوّلاً', 'err'); else repaintSplit(); return; }
        var pk = t.closest('[data-sp-pick]');
        if (pk) { var re = pk.closest('[data-sp-row]'), ri = Number(re.getAttribute('data-sp-row')), pp = (S.sugs[ri] || [])[Number(pk.getAttribute('data-sp-pick'))], rw = S.rows[ri];
          if (pp && rw) { rw.product_id = pp.id; rw.barcode = pp.barcode || ''; rw.pname = pp.name; if (rw.sale === '' || rw.sale == null) rw.sale = pp.price == null ? '' : pp.price; if (!String(rw.name || '').trim()) rw.name = pp.name; repaintSplit(); } return; }
        if (t.closest('[data-sp-save]')) { saveSplit(); return; }
      }
      var ap = t.closest('[data-eu-apply]'); if (ap) { rpcSplit('gmt_eu_apply_split', ap.getAttribute('data-eu-apply'), 'تطبيق التفكيك: سطر القطعة المجمّعة بالفاتورة رح ينستبدل بالقطع المفكّكة بنفس المجموع بالضبط. تكمّل؟', 'انطبّق التفكيك على الفاتورة ✅'); return; }
      var un = t.closest('[data-eu-undo]'); if (un) { rpcSplit('gmt_eu_undo_split', un.getAttribute('data-eu-undo'), 'التراجع: رح يرجع سطر القطعة المجمّعة بالفاتورة متل ما كان. تكمّل؟', 'رجع سطر الفاتورة متل ما كان ✅'); return; }
      if (t.closest('[data-eu-track]')) return;   /* (B1487) رابط عادي target=_blank — المتصفّح ما بيمنعه (كان window.open ⇒ «popup_blocked») */
      if (t.closest('[data-eu-parse]')) { fillFromPaste(); return; }
      var rt = t.closest('[data-eu-rate]'); if (rt) { setRate(rt.getAttribute('data-eu-rate')); return; }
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
      if (t.matches('[data-ef="title"]')) { paintHist(); }
      if (t.matches('[data-eu-paste]')) { if (e.inputType === 'insertFromPaste') setTimeout(fillFromPaste, 0); return; }   /* (B1490) لصق ⇒ تعبئة فوراً */
      var sr = t.closest && t.closest('[data-sp-row]');
      if (sr && st.split) {
        var rw2 = st.split.rows[Number(sr.getAttribute('data-sp-row'))];
        if (rw2) {
          if (t.matches('[data-sp-n]')) rw2.name = t.value; else if (t.matches('[data-sp-qty]')) rw2.qty = t.value; else if (t.matches('[data-sp-sale]')) rw2.sale = t.value; else if (t.matches('[data-sp-pct]')) rw2.pct = t.value;
          else if (t.matches('[data-sp-q]')) { searchProducts(sr, t.value); return; }
          refreshSplit();
        } return;
      }
      if (t.matches('[data-ef="tracking"]') && st.autoCarrier) { var c = box.querySelector('[data-ef="carrier"]'); if (c) c.value = carrierOf(t.value); }
      if (t.matches('[data-ef^="eur_"]')) prev();
    });
    w.addEventListener('change', async function (e) {
      var t = e.target; if (!t || !t.matches) return;
      if (t.matches('[data-ph-file]')) { uploadPhotos(t); return; }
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
