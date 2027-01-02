/* ═════════════════════════════════════════════════════════════════════
   gmt-poship.js — شحنات المشتريات N↔N (A1004 P6 م٢ · الخطّة 1.8 · طابور Q1 · seq B1095)
   «شحنة وحدة فيها عدّة فواتير · فاتورة ممكن تنقسم على شحنتين» — جدول gmt_po_shipments (invoice_ids[]).
   وصول الشحنة ≠ استلام البضاعة: الوصول بيفتح لكلّ فاتورة زرّ «📦 استلم» (الاستلام بالمسح كما هو) — ما في مسار مخزون جديد.
   لا حذف: الإلغاء بالحالة مع سبب.

   صافٍ (يُختبر):  nextRef(list, year) · stateOf(s, today) · forInvoice(list, id) · unshipped(invoices, list) · progress(s)
   واجهة:          loadAll() · of(id) · chipFor(id) · open(getInvoices, { onRecv(id), onOpenInv(id), focus })
   ═════════════════════════════════════════════════════════════════════ */
(function (g) {
  'use strict';
  if (g.GMTPoShip) return;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  /* (PUR-D12 · seq A1336) مراحل شحنة الصين بكلام المالك: «دخلت المستودع ⇐ تحمّلت ⇐ انشحنت ⇐ وصلت لسوريا ⇐ بالتخليص ⇐ دخلت مستودعنا»
     (انطلبت/دفعة أولى ⇐ جاهزة للإرسال/مدفوعة = على الفاتورة — purStageHTML) · booked = محجوزة لسّا ما دخلت مستودع الشاحن */
  var STATUS = { booked: ['📝 محجوزة', '#f1f5f9', '#334155'], warehouse: ['🏬 بمستودع الشاحن', '#ecfeff', '#155e75'], loaded: ['📦 تحمّلت', '#e0f2fe', '#075985'], transit: ['🚢 انشحنت', '#e0e7ff', '#1f348f'], syria: ['🇸🇾 وصلت سوريا', '#f3e8ff', '#6b21a8'], customs: ['🛃 بالتخليص', '#fef3c7', '#92400e'], arrived: ['✅ دخلت مستودعنا', '#dcfce7', '#166534'], cancelled: ['✖ ملغاة', '#fee2e2', '#991b1b'], overdue: ['⏰ متأخّرة', '#fee2e2', '#991b1b'] };
  var MODE = { sea: '🚢 بحري', air: '✈️ جوّي', land: '🚚 برّي', express: '📦 سريع (DHL…)' };
  var FLOW = ['booked', 'warehouse', 'loaded', 'transit', 'syria', 'customs', 'arrived'];
  function rank(st) { var i = FLOW.indexOf(st); return i < 0 ? 0 : i; }
  function dates(s) { var d = s && s.stage_dates; if (typeof d === 'string') { try { d = JSON.parse(d); } catch (_) { d = null; } } return (d && typeof d === 'object') ? d : {}; }
  /* (PUR-D12) كلفة الشحن المتوقّعة من إشعار الشاحن = م³ × سعر المتر (شحن فقط — بلا جمارك) */
  function expected(s) { var c = Number(s && s.cbm) || 0, r = Number(s && s.rate_cbm) || 0; return c > 0 && r > 0 ? Math.round(c * r * 100) / 100 : 0; }
  /* (PUR-D12) قراءة إشعار التحميل من الواتس (كيو كارجو) ⇐ الحقول — صافٍ (يُختبر) */
  function parseNotice(t) {
    t = String(t || '').replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); }).replace(/\*/g, '');
    var m = function (re) { var x = t.match(re); return x ? x[1].trim() : ''; }, n = function (re) { var x = m(re); return x ? Number(x) : null; };
    var o = { tracking: m(/رقم الرحلة\s*:\s*([A-Za-z0-9-]+)/), warehouse: m(/تاريخ دخول المستودع\s*:\s*(\d{4}-\d{2}-\d{2})/), loaded: m(/تاريخ التحميل\s*:\s*(\d{4}-\d{2}-\d{2})/),
      cartons: n(/عدد الطرود\s*:\s*(\d+)/), cbm: n(/الحجم[^:\n]*:\s*([\d.]+)/), kg: n(/الوزن[^:\n]*:\s*([\d.]+)/), express_no: m(/رقم الاكسبريس\s*:\s*([A-Za-z0-9]+)/),
      rate_cbm: n(/أجور الشحن\s*:\s*([\d.]+)\s*\$/), days: n(/متوسط مدة الشحن\s*(\d+)/) };
    o.isLoad = /تحميل/.test(t) && /(إشعار|اعلام|إعلام)/.test(t);
    o.mode = /بحري|🚢/.test(t) ? 'sea' : /جوي|جوّي|✈/.test(t) ? 'air' : '';
    o.partial = /جزئي/.test(t);
    var ok = !!(o.tracking || o.cbm || o.warehouse || o.loaded);
    o.ok = ok; return o;
  }
  function today() { try { if (g.GMTClock && GMTClock.today) return GMTClock.today(); } catch (_) {} var d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); }
  function ids(s) { return (s && s.invoice_ids || []).map(String); }

  function nextRef(list, year) {
    year = year || new Date().getFullYear(); var pre = 'SHP-' + year + '-', max = 0;
    (list || []).forEach(function (s) { var m = String(s.ref || '').indexOf(pre) === 0 ? parseInt(String(s.ref).slice(pre.length), 10) : 0; if (m > max) max = m; });
    return pre + String(max + 1).padStart(3, '0');
  }
  /* الحالة الظاهرة: متأخّرة إذا فات موعد الوصول وهي لسّا ما وصلت · days = كم يوم للوصول (سالب = تأخير) */
  function stateOf(s, t) {
    t = t || today(); var st = s.status || 'booked', days = null;
    if (s.eta) days = Math.round((new Date(s.eta + 'T00:00:00Z') - new Date(t + 'T00:00:00Z')) / 864e5);
    var k = (st !== 'arrived' && st !== 'cancelled' && days != null && days < 0) ? 'overdue' : st;
    return { k: k, status: st, days: days, label: STATUS[k][0] };
  }
  function progress(s) { var i = FLOW.indexOf(s.status); return i < 0 ? 0 : i / (FLOW.length - 1); }
  function forInvoice(list, id) { id = String(id); return (list || []).filter(function (s) { return s.status !== 'cancelled' && ids(s).indexOf(id) >= 0; }); }
  /* فواتير استيراد لسّا ما وصلت وما إلها شحنة فعّالة ⇒ «بلا شحنة» */
  function unshipped(invoices, list) {
    var used = {}; (list || []).forEach(function (s) { if (s.status !== 'cancelled') ids(s).forEach(function (i) { used[i] = 1; }); });
    /* (seq B1283 · بدل A1211) الشراء الفوري = شراء محلّي من سوريا ⇐ شحنته محلّية بالأوردرات («📥 لازم نستلمها» · شركات الشحن السورية) — مو شحنة استيراد.
       «مدى وعالم الاكسسوار … شحن محلي في سوريا يعني مشتريات فوريه من سوريا وليست مع من ربط شحنه» ⇐ ما بتطلع هون أبداً */
    return (invoices || []).filter(function (x) { return x && x.inv_type !== 'instant' && x.status !== 'arrived' && !/cancel/i.test(x.status || '') && !used[String(x.id)]; });
  }

  /* PUR-D14b: استخراج رقم الطرد — قواعد عامة، بلا تخمين لناقل غير مصرّح به. */
  function carrierHint(text) {
    text = String(text || '');
    var E = g.GMTEuParcels;
    if (E && typeof E.hint === 'function') return E.hint(text);   /* (T1) مصدر واحد */
    if (/\bdpd\b/i.test(text)) return 'dpd';
    if (/hermes/i.test(text)) return 'hermes';
    if (/\bdhl\b|deutsche\s+post/i.test(text)) return 'dhl';
    if (/\bgls\b/i.test(text)) return 'gls';
    if (/\bups\b/i.test(text)) return 'ups';
    return '';
  }
  function parcelNo(text) {
    var raw = String(text == null ? '' : text);
    /* أرقام الهاتف لا تتحوّل إلى أرقام طرود إذا وُسمت قريباً كرقم اتصال. */
    var phone = /(^|[^\d])(?:\+49|0049|01)\s*[\d\s().\/-]{6,}/g, pm;
    while ((pm = phone.exec(raw))) {
      var near = raw.slice(Math.max(0, pm.index - 28), Math.min(raw.length, pm.index + pm[0].length + 28));
      if (/\b(?:tel|telefon|handy)\b/i.test(near)) return null;
    }
    var cleaned = raw.replace(/[\s-]+/g, ''), m, hint = carrierHint(raw);
    if ((m = cleaned.match(/JJD\d{14,20}/i))) return { n: m[0].toUpperCase(), carrier: 'dhl', how: 'dhl_jjd' };
    if ((m = cleaned.match(/(?:^|[^0-9])((?:00)?\d{18,20})(?!\d)/))) return { n: m[1], carrier: 'dhl', how: 'dhl_numeric' };
    if ((m = cleaned.match(/1Z[0-9A-Z]{16}/i))) return { n: m[0].toUpperCase(), carrier: 'ups', how: 'ups_1z' };
    /* (T2) DHL ١٠/١٢ خانة: فقط مع ذكر DHL صراحةً — بلا قرينة ما منخمّن */
    if (hint === 'dhl' && (m = raw.replace(/[\s-]+/g, ' ').match(/(?:^|[^0-9])(\d{12}|\d{10})(?!\d)/))) return { n: m[1], carrier: 'dhl', how: 'dhl_short' };
    if (/%/.test(raw) || /\d{24,}/.test(cleaned)) {
      m = cleaned.match(/\d{14}/);
      if (m) return { n: m[0], carrier: 'dpd', how: 'dpd_long' };
    }
    if (hint && (m = cleaned.match(/\d{14}/))) return { n: m[0], carrier: hint, how: '14_digit' };
    if (/^\d{14}$/.test(cleaned)) return { n: cleaned, carrier: hint, how: '14_digit' };
    return null;
  }
  /* ── القاعدة ── */
  function db() { var M = g.GMT_DB && g.GMT_DB.MAIN; if (M && M.url) return M; if (g.SB && g.KEY) return { url: g.SB, key: g.KEY }; throw new Error('إعدادات القاعدة غير محمّلة'); }
  async function req(method, path, body, prefer) {
    var M = db(), h = { apikey: M.key, Authorization: 'Bearer ' + M.key, 'Content-Type': 'application/json' }; if (prefer) h.Prefer = prefer;
    var r = await fetch(M.url + '/rest/v1/' + path, { method: method, headers: h, body: body == null ? undefined : JSON.stringify(body), cache: 'no-store' });
    if (!r.ok) { var t = ''; try { t = await r.text(); } catch (_) {} throw new Error('HTTP ' + r.status + (t ? ' · ' + t.slice(0, 160) : '')); }
    var s = await r.text(); return s ? JSON.parse(s) : null;
  }
  function who() { try { return (g.GMTRole && GMTRole.name && GMTRole.name()) || localStorage.getItem('gmt_operator_name') || ''; } catch (_) { return ''; } }
  var LIST = [];
  async function loadAll() { var rows = await req('GET', 'gmt_po_shipments?select=*&order=created_at.desc&limit=1000').catch(function () { return null; }); if (rows) LIST = rows; return LIST; }
  function of(id) { return forInvoice(LIST, id); }
  async function save(v, id) {
    v.updated_at = new Date().toISOString();
    if (id) { var r = await req('PATCH', 'gmt_po_shipments?id=eq.' + encodeURIComponent(id), v, 'return=representation'); var k = LIST.findIndex(function (x) { return String(x.id) === String(id); }); if (r && r[0]) { if (k >= 0) LIST[k] = r[0]; else LIST.unshift(r[0]); } try { g.GMTAudit && await GMTAudit.log({ action: 'purchase_shipment_update', entity: 'gmt_po_shipments', entityId: String(id), entityName: String((r && r[0] && r[0].ref) || v.ref || ''), newValue: 'تحديث بيانات الشحنة', sovereign: false }); } catch (_) {} /* (SH-D16e) */ return r && r[0]; }
    /* الرقم فريد: إذا تصادم (جهازين بنفس اللحظة) ⇒ نعيد بالرقم التالي */
    if (!v.status) v.status = 'booked'; if (!v.mode) v.mode = 'sea'; if (!v.invoice_ids) v.invoice_ids = [];
    for (var tries = 0; tries < 3; tries++) {
      try { if (tries) await loadAll(); v.ref = nextRef(LIST); v.created_by = who() || null; var c = await req('POST', 'gmt_po_shipments', v, 'return=representation'); if (c && c[0]) LIST.unshift(c[0]); try { g.GMTAudit && await GMTAudit.log({ action: 'purchase_shipment_add', entity: 'gmt_po_shipments', entityId: String((c && c[0] && c[0].id) || ''), entityName: String((c && c[0] && c[0].ref) || v.ref || ''), newValue: 'إنشاء شحنة مشتريات', sovereign: false }); } catch (_) {} /* (SH-D16e) */ return c && c[0]; }
      catch (e) { if (!/23505|duplicate/i.test(e.message) || tries === 2) throw e; }
    }
  }
  function chipFor(id) {
    return of(id).map(function (s) { var x = stateOf(s), c = STATUS[x.k];
      return '<span data-poship-chip="' + esc(s.id) + '" title="' + esc((s.carrier || '') + (s.tracking ? ' · ' + s.tracking : '')) + '" style="display:inline-block;border-radius:99px;padding:2px 9px;font-size:10.5px;font-weight:900;margin-inline-end:4px;background:' + c[1] + ';color:' + c[2] + '">' +
        esc(s.ref) + ' · ' + c[0] + (x.days != null && x.k !== 'arrived' && x.k !== 'cancelled' ? (x.days >= 0 ? ' · ' + x.days + ' يوم' : ' · ' + (-x.days) + ' يوم تأخير') : '') + '</span>'; }).join('');
  }
  function ask(msg, def) { return g.GMTAsk && GMTAsk.prompt ? GMTAsk.prompt(msg, def || '') : Promise.resolve(g.prompt(msg, def || '')); }
  /* (SH-Y02) سبب إلزامي بكبسة */
  function askWhy(msg) { return g.GMTAsk && GMTAsk.prompt ? GMTAsk.prompt(msg, { title: 'سبب الإلغاء', must: true, suggest: ['انلغى من البائع', 'انطلب بالغلط', 'مكرّر', 'رجّعوا المصاري'] }) : ask(msg); }
  function toast(m, k) { if (typeof g.toast === 'function') g.toast(m, k); }

  /* ── الواجهة ── */
  var BTN = 'border:1.5px solid #e5e7eb;background:#fff;border-radius:10px;padding:6px 10px;font:inherit;font-size:12px;font-weight:800;cursor:pointer';
  var INP = 'border:1.5px solid #e5e7eb;border-radius:10px;padding:7px 9px;font:inherit;font-size:13px;width:100%;box-sizing:border-box';
  function invName(inv) { return (globalThis.GMTPoName?GMTPoName.of(inv):(inv.inv_number||'#'+inv.id)); }
  /* (B1543–B1544) نفس المراحل والشريط بكلّ مكان — المسار من فواتير الشحنة (ألمانيا ⇐ أوروبا) */
  function routeOf(s, invById) { var r = 'china'; ids(s).forEach(function (i) { var v = invById && invById[i]; if (v && v.inv_type === 'germany') r = 'eu_consol'; }); return r; }
  function handoverOf(s) {
    var h = s && s.handover;
    if (typeof h === 'string') { try { h = JSON.parse(h); } catch (_) { h = {}; } }
    return h && typeof h === 'object' && !Array.isArray(h) ? h : {};
  }
  function carrierName(c) {
    var k = String(c || '').toLowerCase();
    return ({ dpd: 'DPD', dhl: 'DHL', ups: 'UPS', hermes: 'Hermes', gls: 'GLS' })[k] || String(c || '');
  }
  /* (PUR-D14 · S3 · جواب ⑧ س١ = زرّ بيضغطه المالك) تاني يوم من تسليم آخر طرد (أو علم الكنس handover.ready_loaded) ⇐ سؤال «تحمّلت؟» — بلا تغيير حالة آلي */
  function loadedPrompt(s, today) {
    if (!s || s.status !== 'warehouse') return false;
    var h = handoverOf(s), ps = Array.isArray(h.parcels) ? h.parcels : [];
    if (h.ready_loaded === true) return true;
    if (!ps.length || !ps.every(function (p) { return p && p.delivered_at; })) return false;
    var last = ps.map(function (p) { return String(p.delivered_at).slice(0, 10); }).sort().pop();
    return String(today || (window.GMTClock && GMTClock.today ? GMTClock.today() : new Date().toISOString().slice(0, 10))) > last;
  }
  function lbl(k, rt, ship) { var h = ship && handoverOf(ship); if (rt === 'eu_consol' && k === 'warehouse' && h.carrier) return 'سلّمناها لـ' + carrierName(h.carrier); var P = g.GMTPCenter, L = P && P.SHIP_LBL && P.SHIP_LBL[rt]; return L && L[k] ? L[k] : (STATUS[k] ? STATUS[k][0].replace(/^\S+\s/, '') : k); }
  var ICON = { booked: '📝', warehouse: '🏬', loaded: '📦', transit: '🚢', syria: '🇸🇾', customs: '🛃', arrived: '✅' };
  function shipBar(s, rt) {
    var P = g.GMTPCenter; if (!P || !P.bar || s.status === 'cancelled') return '';
    var D = dates(s), i = Math.max(0, FLOW.indexOf(s.status));
    var short = { booked: 'محجوزة', warehouse: rt === 'eu_consol' ? 'للشاحن' : 'مستودع', loaded: 'تحميل', transit: 'شحن', syria: 'سوريا', customs: 'تخليص', arrived: 'عندنا' };
    return P.bar({ route: rt, idx: i, steps: FLOW.map(function (k) { return lbl(k, rt, s); }), short: FLOW.map(function (k) { return short[k]; }), label: lbl(s.status, rt, s),
      next: s.status === 'arrived' ? '' : lbl(FLOW[i + 1], rt, s), note: '', done: s.status === 'arrived', dates: FLOW.map(function (k, j) { return j === 0 ? String(s.created_at || '').slice(0, 10) : (D[k] || (k === 'arrived' ? s.arrived_at : null)); }) }, { noNext: true });
  }
  function card(s, invById, o) {
    var x = stateOf(s), c = STATUS[x.k], invs = ids(s), rt = routeOf(s, invById);
    return '<div data-ship="' + esc(s.id) + '" style="border:1.5px solid ' + (x.k === 'overdue' ? '#fca5a5' : '#e5e7eb') + ';border-radius:14px;padding:10px 12px;margin-bottom:8px;background:#fff">' +
      '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><b style="font-size:14px">' + esc(s.ref) + '</b><span style="border-radius:99px;padding:2px 9px;font-size:11px;font-weight:900;background:' + c[1] + ';color:' + c[2] + '">' + (ICON[x.k] && x.k === s.status ? ICON[x.k] + ' ' + esc(lbl(x.k, rt, s)) : c[0]) + '</span>' +
      '<span style="font-size:11.5px;color:#475569">' + esc(MODE[s.mode] || '') + (s.carrier ? ' · ' + esc(s.carrier) : '') + (s.tracking ? ' · <span dir="ltr" style="font-weight:800">' + esc(s.tracking) + '</span>' : '') + '</span>' +
      '<span style="flex:1"></span>' + (g.GMTPoDocs ? '<button data-ship-docs="' + esc(s.id) + '" data-ref="' + esc(s.ref) + '" title="📎 مستندات الشحنة (البوليصة · الباكينج …)" style="' + BTN + '">📎</button>' : '') + (s.status !== 'cancelled' && s.status !== 'arrived' ? '<button data-ship-edit="' + esc(s.id) + '" style="' + BTN + '">✏️</button>' : '') + '</div>' +
      (shipBar(s, rt) || '<div style="height:5px;background:#f1f5f9;border-radius:99px;margin:8px 0;overflow:hidden"><div style="height:100%;width:' + Math.round(progress(s) * 100) + '%;background:' + (s.status === 'cancelled' ? '#fca5a5' : '#1f348f') + '"></div></div>') +
      '<div style="font-size:12px;color:#334155">' + (s.etd ? 'انطلقت: ' + esc(s.etd) + ' · ' : '') + (s.eta ? 'الوصول المتوقّع: <b>' + esc(s.eta) + '</b>' + (x.days != null && s.status !== 'arrived' && s.status !== 'cancelled' ? (x.days >= 0 ? ' (بعد ' + x.days + ' يوم)' : ' <b style="color:#b91c1c">(متأخّرة ' + (-x.days) + ' يوم)</b>') : '') : 'بلا موعد وصول') +
      (s.arrived_at ? ' · وصلت ' + esc(String(s.arrived_at).slice(0, 10)) : '') + (s.cartons || s.kg || s.cbm ? ' · ' + [s.cartons ? s.cartons + ' كرتونة' : '', s.kg ? s.kg + ' كغ' : '', s.cbm ? s.cbm + ' م³' : ''].filter(Boolean).join(' · ') : '') + '</div>' +
      (function () {
        var h = handoverOf(s), ps = Array.isArray(h.parcels) ? h.parcels : [];
        if (!ps.length) return '';
        var co = carrierName(h.carrier || s.carrier || '');
        return '<div data-ship-handover style="font-size:11.5px;color:#334155;margin-top:4px">📤 ' + esc(co) + ' · ' + ps.map(function (p) {
          p = p || {}; var live = p.live && typeof p.live === 'object' ? p.live : {}, n = p.n == null ? '' : String(p.n), url = g.GMTEuParcels && typeof g.GMTEuParcels.trackUrl === 'function' && n ? g.GMTEuParcels.trackUrl(h.carrier || s.carrier || '', n) : '';
          var ev = live.event && g.GMTEuParcels && typeof g.GMTEuParcels.arEvent === 'function' ? g.GMTEuParcels.arEvent(live.event) : '';
          var status = [live.status || '', ev || ''].filter(Boolean).join(' · ');
          return '<span><span dir="ltr">' + esc(n) + '</span>' + (url ? ' <a href="' + esc(url) + '" target="_blank" rel="noopener" aria-label="تتبّع الطرد">🔗</a>' : '') + (status ? ' — ' + esc(status) : '') + (p.delivered_at ? ' — انسلّم ✅' : '') + (!p.doc_id ? ' — ⚠️ بلا إيصال' : '') + '</span>';
        }).join(' · ') + '</div>';
      })() +
      (loadedPrompt(s) && rt === 'eu_consol' ? '<div data-ship-loaded-ask style="margin-top:6px;background:#fffbeb;border:1px solid #fde68a;border-radius:10px;padding:6px 10px;font-size:12px;font-weight:800">📦 مرّ يوم على تسليم الطرد — تحمّلت؟ <button data-ship-st="loaded" data-id="' + esc(s.id) + '" style="' + BTN + ';margin-inline-start:6px">✅ إي، تحمّلت</button></div>' : '') +
      (function () { var P = leadPlan(s); if (!P) return ''; function dm(d) { return d ? d.slice(8, 10) + '/' + d.slice(5, 7) : ''; }
        return '<div data-ship-lead style="font-size:11.5px;color:#475569;margin-top:3px" title="محسوب من ' + LEAD.trips.length + ' رحلات سابقة مع نفس الشاحن (' + LEAD.trips.join(' · ') + ')">📅 المتوقّع: ' + [P.depart && (P.from === 'loaded' ? 'انطلاق ~' : 'انطلقت ') + dm(P.depart), P.syria && 'سوريا ~' + dm(P.syria), P.customs && 'تخليص ~' + dm(P.customs), '<b>عندنا ~' + dm(P.home) + '</b>'].filter(Boolean).join(' ⇐ ') + '</div>'; })() +
      (function () { var D = dates(s), ks = FLOW.slice(1).filter(function (k) { return D[k]; });
        return ks.length ? '<div data-ship-dates style="font-size:11.5px;color:#334155;margin-top:2px">' + ks.map(function (k) { return (ICON[k] || '') + ' ' + esc(lbl(k, rt, s)) + ' ' + esc(D[k]); }).join(' · ') + '</div>' : ''; })() +
      (expected(s) ? '<div data-ship-exp style="font-size:11.5px;color:#1f348f;font-weight:800;margin-top:2px">💵 أجور الشحن المتوقّعة ≈ ' + expected(s) + '$ (' + esc(s.cbm) + ' م³ × ' + esc(s.rate_cbm) + '$ — شحن بس بلا جمارك)' + (function () { var tot = invs.reduce(function (a, i) { var v = invById[i]; return a + (v ? Number(v.cost_shipping) || 0 : 0); }, 0); return tot ? ' · بالفواتير: ' + Math.round(tot * 100) / 100 + '$' : ''; })() + '</div>' : '') +
      (s.express_no ? '<div style="font-size:11px;color:#64748b;margin-top:2px">اكسبريس: <span dir="ltr">' + esc(s.express_no) + '</span></div>' : '') +
      (s.note ? '<div style="font-size:11.5px;color:#64748b;margin-top:2px">📝 ' + esc(s.note) + '</div>' : '') + (s.cancel_reason ? '<div style="font-size:11.5px;color:#991b1b;margin-top:2px">سبب الإلغاء: ' + esc(s.cancel_reason) + '</div>' : '') +
      '<div style="display:flex;gap:4px;flex-wrap:wrap;margin-top:6px">' + (invs.length ? invs.map(function (i) { var inv = invById[i];
        return '<span style="display:inline-flex;align-items:center;gap:4px;background:#f8fafc;border:1px solid #e5e7eb;border-radius:99px;padding:2px 4px 2px 9px;font-size:11.5px;font-weight:800">' +
          '<a href="#" data-ship-inv="' + esc(i) + '" style="color:#1f348f">' + esc(inv ? invName(inv) : '#' + i) + '</a>' +
          (inv && inv.status === 'arrived' ? '<span style="color:#15803d">✅ مستلمة</span>' : (s.status === 'arrived' || s.status === 'customs') && o.onRecv ? '<button data-ship-recv="' + esc(i) + '" style="border:0;background:#0f1219;color:#fff;border-radius:99px;padding:2px 8px;font:inherit;font-size:11px;font-weight:900;cursor:pointer">📦 استلم</button>' : '') + '</span>'; }).join('') : '<span style="font-size:11.5px;color:#b45309">ما في فواتير مربوطة</span>') + '</div>' +
      (s.status !== 'cancelled' && s.status !== 'arrived' ? '<div style="display:flex;gap:4px;flex-wrap:wrap;margin-top:8px">' +
        /* (B1544 «شو هالتخبيص») زرّ وحيد للمرحلة الجاية + الباقي مطوي تحت «⋯ مرحلة تانية» */
        (function () { var rest = FLOW.slice(FLOW.indexOf(s.status) + 1), nx = rest[0];
          return (nx === 'warehouse' && rt === 'eu_consol' ? '<button data-ship-ho="' + esc(s.id) + '" data-id="' + esc(s.id) + '" style="' + BTN + ';background:#0f172a;color:#fff;border-color:#0f172a">📤 سلّمناها لـDPD</button>' : '') + (nx && !(nx === 'warehouse' && rt === 'eu_consol') ? '<button data-ship-st="' + nx + '" data-ship-next data-id="' + esc(s.id) + '" style="' + BTN + ';background:#0f172a;color:#fff;border-color:#0f172a">⏭️ ' + esc(lbl(nx, rt, s)) + '</button>' : '') +
            '<details data-ship-more style="display:inline-block"><summary style="' + BTN + ';list-style:none;display:inline-block">⋯ مرحلة تانية</summary><div style="display:flex;gap:4px;flex-wrap:wrap;margin-top:6px">' +
            rest.slice(1).map(function (k) { return '<button data-ship-st="' + k + '" data-id="' + esc(s.id) + '" style="' + BTN + '">' + (ICON[k] || '') + ' ' + esc(lbl(k, rt, s)) + '</button>'; }).join('') +
            '<button data-ship-st="cancelled" data-id="' + esc(s.id) + '" style="' + BTN + ';color:#991b1b">✖ إلغاء الشحنة</button></div></details>'; })() + '</div>' : '') + '</div>';
  }
  /* (PUR-F19 · seq B1284 «لما بنشيء شحنة خاصة الصينية لحالك عبّي بيانات من البكينج ليست الشحنة … وحط تاريخ وصول متوقع بعد 40 يوم تقريبا»)
     ① الكراتين/الوزن/الحجم = مجموع الباكينج ليست للفواتير المختارة (البيان المحفوظ customs_decl.totals ⇐ وإلّا ملفّ «📦 باكينج ليست» المرفوع على الفاتورة بيتقرا)
     ② الصينية ⇐ الوصول المتوقّع = الانطلاق (أو اليوم) + ٤٠ يوم — بس للخانة الفاضية أو اللي عبّيناها نحن (data-auto) · اللي بتكتبه بإيدك ما بينلمس */
  /* (seq B1523 «تعلم كم المده التقريبيه المتوقعه من بعد التحميل … بين التحميل والشحن · الشحن والوصول · والتخريج · بعد التخريج اسبوع لتوصل لعندنا»)
     تعلّم من ٣ رحلات بحرية سابقة مع نفس الشاحن (كود SC-11570): 5LCL-S314 · 6LCL-S79 · 6LCL-S170
       تحميل⇐انطلاق 16·12·14 يوم ⇒ ١٤ · بحر 20·38·22 ⇒ ٢٧ · وصول⇐تخليص 5·12·8 ⇒ ٨ · تخليص⇐عندنا ٧ (المالك)
     ⇒ من التحميل لعندنا ≈ ٥٦ يوم (٤٨–٦٩) · من الانطلاق ≈ ٤٢ */
  var LEAD = { depart: 14, sail: 27, clear: 8, home: 7, min: 48, max: 69, trips: ['5LCL-S314', '6LCL-S79', '6LCL-S170'] };
  var CN_DAYS = LEAD.sail + LEAD.clear + LEAD.home;   /* من الانطلاق لعندنا (كان ٤٠ تقدير) */
  /* المواعيد المتوقّعة لكلّ مرحلة من آخر مرحلة معروفة (صافٍ) — {depart, syria, customs, home, from} */
  function leadPlan(s) {
    var D = dates(s), st = s && s.status; if (!s || st === 'arrived' || st === 'cancelled') return null;
    var dep = D.transit || s.etd || '', ld = D.loaded || '', sy = D.syria || '', cu = D.customs || '';
    if (cu) return { customs: cu, home: addDays(cu, LEAD.home), from: 'customs' };
    if (sy) { var c1 = addDays(sy, LEAD.clear); return { syria: sy, customs: c1, home: addDays(c1, LEAD.home), from: 'syria' }; }
    if (!dep && ld) dep = addDays(ld, LEAD.depart);
    if (!dep) return null;
    var a = addDays(dep, LEAD.sail), c = addDays(a, LEAD.clear);
    return { depart: dep, syria: a, customs: c, home: addDays(c, LEAD.home), from: D.transit || s.etd ? 'transit' : 'loaded' };
  }
  function addDays(d, n) { var x = d ? new Date(d + 'T12:00:00') : new Date(); x.setDate(x.getDate() + n); return x.toISOString().slice(0, 10); }
  function declTotals(x) { var d = x && x.customs_decl; if (typeof d === 'string') { try { d = JSON.parse(d); } catch (_) { d = null; } } return d && d.totals ? d.totals : null; }
  var PACK = {};   /* invoice id ⇒ {cartons,kg,cbm} من ملفّ الباكينج (بعد أوّل قراءة) */
  async function packOf(x) {
    var k = String(x.id); if (PACK[k] !== undefined) return PACK[k];
    var t = declTotals(x); if (t) return (PACK[k] = { cartons: t.cartons || 0, kg: t.kg || 0, cbm: t.cbm || 0, src: 'decl' });
    PACK[k] = null;
    if (!g.GMTPoDocs || !GMTPoDocs.list || !GMTPoDocs.blobOf || !g.GMTPacking || !g.GMTLazyLib) return null;
    try {
      var docs = (await GMTPoDocs.list({ invoice_id: x.id })).filter(function (d) { return !d.voided && d.kind === 'packing' && /\.(xlsx|xls|csv)$/i.test(d.name || ''); });
      if (!docs.length) return null;
      var b = await GMTPoDocs.blobOf(docs[0]); if (!b) return null;
      await GMTLazyLib.need('xlsx');
      var wb = XLSX.read(await b.arrayBuffer(), { type: 'array' }), best = null;
      wb.SheetNames.forEach(function (n) { var ws = wb.Sheets[n], rows = XLSX.utils.sheet_to_json(ws, { header: 1, raw: true, defval: '' }), mg = (ws['!merges'] || []).map(function (m) { return { r1: m.s.r, c1: m.s.c, r2: m.e.r, c2: m.e.c }; });
        var P = GMTPacking.parse(rows, mg); if (P.ok && (!best || P.lines.length > best.lines.length)) best = P; });
      if (best) PACK[k] = { cartons: best.totals.cartons || 0, kg: best.totals.kg || 0, cbm: best.totals.cbm || 0, src: 'file', file: docs[0].name };
    } catch (_) {}
    return PACK[k];
  }
  async function autoFill(f, invoices) {
    if (!f) return;
    var byId = {}; (invoices || []).forEach(function (x) { byId[String(x.id)] = x; });
    var sel = [].slice.call(f.querySelectorAll('[data-sf-inv]:checked')).map(function (el) { return byId[el.getAttribute('data-sf-inv')]; }).filter(Boolean);
    var put = function (k, v) { var el = f.querySelector('[data-sf="' + k + '"]'); if (!el) return; if (el.value && el.getAttribute('data-auto') !== '1') return; el.value = v == null || v === '' ? '' : v; el.setAttribute('data-auto', '1'); };
    var china = sel.some(function (x) { return x.inv_type === 'china'; }), etd = (f.querySelector('[data-sf="etd"]') || {}).value || '';
    if (china) put('eta', addDays(etd, CN_DAYS));
    var note = f.querySelector('[data-sf-pack]');
    if (!sel.length) { if (note) note.textContent = ''; return; }
    if (note) note.textContent = '⏳ عم اقرا الباكينج ليست…';
    var T = { cartons: 0, kg: 0, cbm: 0 }, got = 0, miss = [];
    for (var i = 0; i < sel.length; i++) { var P = await packOf(sel[i]); if (P) { got++; T.cartons += P.cartons; T.kg += P.kg; T.cbm += P.cbm; } else miss.push(sel[i].inv_number || ('#' + sel[i].id)); }
    if (got) { put('cartons', T.cartons || ''); put('kg', Math.round(T.kg * 100) / 100 || ''); put('cbm', Math.round(T.cbm * 1000) / 1000 || ''); }
    if (note) note.textContent = got ? '📦 الكراتين والوزن والحجم من الباكينج ليست' + (miss.length ? ' · ما في باكينج لـ' + miss.join('، ') : '') + (china ? ' · الوصول المتوقّع بعد ' + CN_DAYS + ' يوم' : '')
      : (miss.length ? '📦 ما في باكينج ليست مرفوع لـ' + miss.join('، ') + ' — ارفعه من 📎 المستندات بالفاتورة' : '') + (china ? (miss.length ? ' · ' : '') + 'الوصول المتوقّع بعد ' + CN_DAYS + ' يوم' : '');
  }
  function form(s, invoices, list) {
    s = s || {}; var sel = ids(s), carriers = {};
    (list || []).forEach(function (x) { if (x.carrier) carriers[x.carrier] = 1; }); (invoices || []).forEach(function (x) { if (x.shipping_company) carriers[String(x.shipping_company).trim()] = 1; });
    var pick = (invoices || []).filter(function (x) { return (x.inv_type !== 'instant' || sel.indexOf(String(x.id)) >= 0) && (x.status !== 'arrived' || sel.indexOf(String(x.id)) >= 0) && !/cancel/i.test(x.status || ''); });
    var other = {}; (list || []).forEach(function (x) { if (String(x.id) !== String(s.id) && x.status !== 'cancelled') ids(x).forEach(function (i) { (other[i] = other[i] || []).push(x.ref); }); });
    return '<div data-ship-form style="border:1.5px solid #1f348f;border-radius:14px;padding:12px;margin-bottom:10px;background:#f8fafc">' +
      '<div style="display:flex;gap:6px;align-items:center;margin-bottom:8px"><div style="font-weight:900;flex:1">' + (s.id ? '✏️ تعديل ' + esc(s.ref) : '➕ شحنة جديدة') + '</div>' +
      '<button type="button" data-ship-paste style="' + BTN + ';color:#1f348f">📋 الصق إشعار الشاحن</button></div>' +
      '<div data-ship-paste-box hidden style="margin-bottom:8px"><textarea data-ship-paste-txt rows="5" placeholder="الصق رسالة الواتس (إشعار التحميل) هون — بتتعبّى الخانات لحالها" style="' + INP + ';font-size:12px"></textarea>' +
      '<div style="display:flex;gap:6px;margin-top:6px"><button type="button" data-ship-paste-go style="border:0;background:#1f348f;color:#fff;border-radius:10px;padding:6px 12px;font:inherit;font-size:12px;font-weight:900;cursor:pointer">عبّي من الإشعار</button><span data-ship-paste-msg style="font-size:11.5px;font-weight:800;color:#1f348f;align-self:center"></span></div></div>' +
      '<input type="hidden" data-sf-status value="">' +
      '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px">' +
      '<label style="font-size:11.5px;font-weight:800">شركة الشحن<input data-sf="carrier" list="poship-carriers" value="' + esc(s.carrier || '') + '" style="' + INP + '"></label>' +
      '<label style="font-size:11.5px;font-weight:800">رقم التتبّع / البوليصة<input data-sf="tracking" dir="ltr" value="' + esc(s.tracking || '') + '" style="' + INP + '"></label>' +
      '<label style="font-size:11.5px;font-weight:800">الطريقة<select data-sf="mode" style="' + INP + '">' + Object.keys(MODE).map(function (k) { return '<option value="' + k + '"' + ((s.mode || 'sea') === k ? ' selected' : '') + '>' + MODE[k] + '</option>'; }).join('') + '</select></label>' +
      '<label style="font-size:11.5px;font-weight:800">تاريخ الانطلاق<input data-sf="etd" type="date" value="' + esc(s.etd || '') + '" style="' + INP + '"></label>' +
      '<label style="font-size:11.5px;font-weight:800">الوصول المتوقّع<input data-sf="eta" type="date" value="' + esc(s.eta || '') + '" style="' + INP + '"></label>' +
      '<label style="font-size:11.5px;font-weight:800">كراتين<input data-sf="cartons" type="number" min="0" value="' + esc(s.cartons || '') + '" style="' + INP + '"></label>' +
      '<label style="font-size:11.5px;font-weight:800">الوزن كغ<input data-sf="kg" type="number" min="0" step="any" value="' + esc(s.kg || '') + '" style="' + INP + '"></label>' +
      '<label style="font-size:11.5px;font-weight:800">الحجم م³<input data-sf="cbm" type="number" min="0" step="any" value="' + esc(s.cbm || '') + '" style="' + INP + '"></label>' +
      '<label style="font-size:11.5px;font-weight:800">أجور الشحن $/م³<input data-sf="rate_cbm" type="number" min="0" step="any" value="' + esc(s.rate_cbm || '') + '" style="' + INP + '"></label>' +
      '<label style="font-size:11.5px;font-weight:800">رقم الاكسبريس<input data-sf="express_no" dir="ltr" value="' + esc(s.express_no || '') + '" style="' + INP + '"></label>' +
      ['warehouse', 'loaded'].map(function (k) { return '<label style="font-size:11.5px;font-weight:800">' + STATUS[k][0] + '<input data-sd="' + k + '" type="date" value="' + esc(dates(s)[k] || '') + '" style="' + INP + '"></label>'; }).join('') + '</div>' +
      '<datalist id="poship-carriers">' + Object.keys(carriers).map(function (c) { return '<option value="' + esc(c) + '">'; }).join('') + '</datalist>' +
      '<div data-sf-pack style="font-size:11.5px;font-weight:800;color:#1f348f;margin-top:6px"></div>' +
      '<label style="display:block;font-size:11.5px;font-weight:800;margin-top:8px">ملاحظة<input data-sf="note" value="' + esc(s.note || '') + '" style="' + INP + '"></label>' +
      '<div style="font-size:12px;font-weight:900;margin:10px 0 4px">الفواتير بهالشحنة <span style="font-weight:700;color:#64748b">(فاتورة ممكن تكون بأكتر من شحنة إذا انقسمت)</span></div>' +
      '<div style="max-height:200px;overflow:auto;border:1px solid #e5e7eb;border-radius:10px;background:#fff">' + (pick.length ? pick.map(function (x) { var on = sel.indexOf(String(x.id)) >= 0;
        return '<label style="display:flex;gap:8px;align-items:center;padding:6px 8px;border-bottom:1px solid #f1f5f9;font-size:12.5px;cursor:pointer"><input type="checkbox" data-sf-inv="' + esc(x.id) + '"' + (on ? ' checked' : '') + '>' +
          '<span style="flex:1"><b>' + esc((globalThis.GMTPoName?GMTPoName.of(x):(x.inv_number||'#'+x.id))) + '</b> <span dir="ltr" style="color:#64748b">' + esc(x.inv_number || '') + '</span>' + (x.tracking_number ? ' <span dir="ltr" style="color:#64748b">· ' + esc(x.tracking_number) + '</span>' : '') + '</span>' +
          (other[x.id] ? '<span style="font-size:10.5px;color:#b45309;font-weight:800">كمان بـ' + esc(other[x.id].join('، ')) + '</span>' : '') + '</label>'; }).join('') : '<div style="padding:8px;font-size:12px;color:#64748b">ما في فواتير استيراد بالطريق.</div>') + '</div>' +
      '<div style="display:flex;gap:6px;margin-top:10px"><button data-ship-save style="border:0;background:#0f1219;color:#fff;border-radius:10px;padding:8px 14px;font:inherit;font-size:13px;font-weight:900;cursor:pointer">💾 حفظ</button><button data-ship-cancel-form style="' + BTN + '">رجوع</button></div></div>';
  }
  /* ── (PUR-D14f · T3) «📤 سلّمناها لـDPD»: إيصال ⇐ مسح ⇐ رقم ⇐ حفظ — شحنات أوروبا بس (الصين ما بتتغيّر) ── */
  var HO_CARRIERS = ['dpd', 'dhl', 'gls', 'hermes', 'ups', 'other'];
  function hoCarrierName(k) { var C = g.GMTEuParcels && g.GMTEuParcels.CARRIERS; return (C && C[k]) || ({ dpd: 'DPD', dhl: 'DHL', gls: 'GLS', hermes: 'Hermes', ups: 'UPS', other: 'غيرها' })[k] || k; }
  async function pdfText(file) {
    await g.GMTLazyLib.need('pdfjs');
    var buf = await file.arrayBuffer(), pdf = await g.pdfjsLib.getDocument({ data: buf }).promise, pg = await pdf.getPage(1), tc = await pg.getTextContent();
    return tc.items.map(function (i) { return i.str; }).join(' ');
  }
  /* صافٍ: يجمع أرقام الطرود (بلا تكرار/فاضي) */
  function cleanParcels(list) { var seen = {}, out = []; (list || []).forEach(function (x) { var n = String(x == null ? '' : x).replace(/\s+/g, ''); if (n && !seen[n]) { seen[n] = 1; out.push(n); } }); return out; }
  async function handover(ship, inv, o) {
    o = o || {}; inv = inv || {};
    var old = document.querySelector('[data-poship-handover]'); if (old) { if (old._gmtClose) old._gmtClose(); else old.remove(); }
    var st = { carrier: ((ship && handoverOf(ship).carrier) || 'dpd'), parcels: [''], file: null, busy: false };
var _gmtM_SH_D04i_3 = GMTModal.open({ bare: true, dismissible: false });
    var w = _gmtM_SH_D04i_3.el; w.setAttribute('data-poship-handover', ''); w.setAttribute('data-gmt-modal', '');
    /* GMTModal supplies the overlay wrapper. */
    var box = document.createElement('div'); box.dir = 'rtl';
    box.style.cssText = 'background:#fff;border-radius:16px;padding:14px;width:100%;max-width:460px;box-shadow:0 20px 60px rgba(0,0,0,.25);font-family:inherit';
    _gmtM_SH_D04i_3.body.appendChild(box); 
    var BTNH = BTN + ';min-height:44px;display:inline-flex;align-items:center;justify-content:center', INP2 = 'width:100%;box-sizing:border-box;border:1.5px solid #e5e7eb;border-radius:10px;padding:11px 10px;font:inherit;font-size:14px';
    var pushed = false; try { history.pushState({ gmtHandover: 1 }, ''); pushed = true; } catch (_) {}
    function close(fromPop) { try { _gmtM_SH_D04i_3.close(); } catch (_) {} window.removeEventListener('popstate', onPop); if (pushed && !fromPop) { try { history.back(); } catch (_) {} } pushed = false; }
    function onPop() { pushed = false; close(true); }
    window.addEventListener('popstate', onPop);
    function paint(msg) {
      box.innerHTML = '<div style="display:flex;align-items:center;gap:8px"><b style="flex:1;font-size:15px">📤 سلّمناها لـ' + esc(hoCarrierName(st.carrier)) + '</b><button type="button" data-ho-back style="' + BTNH + '">رجوع</button></div>' +
        '<div style="font-size:11.5px;color:#64748b;margin-top:2px">' + esc(invName(inv)) + '</div>' +
        '<label style="display:block;font-size:11.5px;font-weight:800;margin-top:10px">شركة الشحن<select data-ho-carrier style="' + INP2 + '">' + HO_CARRIERS.map(function (k) { return '<option value="' + k + '"' + (k === st.carrier ? ' selected' : '') + '>' + esc(hoCarrierName(k)) + '</option>'; }).join('') + '</select></label>' +
        '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:10px"><label style="' + BTNH + '">📷 صوّر الإيصال<input data-ho-cam type="file" accept="image/*" capture="environment" hidden></label>' +
        '<label style="' + BTNH + '">🖼️ صورة/PDF من الجهاز<input data-ho-file type="file" accept="image/*,application/pdf" hidden></label></div>' +
        '<div data-ho-msg style="font-size:11.5px;color:#475569;margin-top:6px;min-height:16px">' + esc(msg || (st.file ? '📎 الإيصال جاهز: ' + st.file.name : '')) + '</div>' +
        '<div style="font-size:11.5px;font-weight:800;margin-top:8px">رقم الطرد</div>' +
        st.parcels.map(function (n, i) { return '<input data-ho-n="' + i + '" dir="ltr" value="' + esc(n) + '" placeholder="رقم الطرد" style="' + INP2 + ';margin-top:4px">'; }).join('') +
        '<div style="display:flex;gap:6px;margin-top:8px"><button type="button" data-ho-add style="' + BTNH + '">➕ طرد تاني</button></div>' +
        '<div style="display:flex;gap:6px;margin-top:12px"><button type="button" data-ho-save style="' + BTNH + ';flex:1;background:#0f172a;color:#fff;border-color:#0f172a"' + (st.busy ? ' disabled' : '') + '>💾 احفظ التسليم</button></div>';
    }
    function setN(n, carrierGuess) {
      var cur = st.parcels.filter(function (x) { return String(x).trim(); });
      if (n && cur.indexOf(n) < 0) { if (!String(st.parcels[0] || '').trim()) st.parcels[0] = n; else st.parcels.push(n); }   /* ما منكتب فوق رقم كتبه المستعمل */
      if (carrierGuess && HO_CARRIERS.indexOf(carrierGuess) >= 0 && carrierGuess !== st.carrier) { st.carrier = carrierGuess; }
    }
    async function onFile(file) {
      if (!file) return;
      var isPdf = /pdf/i.test(file.type || '') || /\.pdf$/i.test(file.name || '');
      try {
        if (isPdf) {
          st.file = file; var tx = await pdfText(file), pn = parcelNo(tx), hn = carrierHint(tx);
          setN(pn && pn.n, (pn && pn.carrier) || hn); paint(pn ? '✅ انقرأ الرقم من الـPDF — راجعه' : 'ما لقينا رقم بالـPDF — اكتبه بإيدك');
          return;
        }
        await g.GMTLazyLib.needAll(['docscan', 'receipt']);
        var r = await g.GMTDocScan.open(file, { title: 'مسح إيصال ' + hoCarrierName(st.carrier), onRetake: function () { var c = box.querySelector('[data-ho-cam]'); if (c) { c.value = ''; c.click(); } } });
        if (r && r.retake) return;
        var use = r && r.scanned ? new File([r.scanned], 'handover-receipt.jpg', { type: 'image/jpeg' }) : file;
        st.file = use; paint('⏳ عم نقرأ رقم الطرد…');
        var rd = null; try { rd = await g.GMTReceipt.readTracking(use, {}); } catch (_) {}
        var pr = rd && rd.number ? parcelNo(rd.number) : null;
        if (pr) { setN(pr.n, pr.carrier || carrierHint(rd.raw || '')); paint('✅ انقرأ الرقم' + (rd.method === 'ocr' ? ' (بالنصّ — راجعه)' : '') + ' — راجعه قبل الحفظ'); }
        else if (rd && rd.number) { setN(String(rd.number).replace(/\s+/g, ''), carrierHint(rd.raw || '')); paint('⚠️ قراءة غير مؤكّدة — راجع الرقم'); }
        else paint('ما انقرأ رقم — اكتبه بإيدك');
      } catch (e) {
        if (e && e.code === 'bad-image') { st.file = null; paint('⚠️ هاد الملف مو صورة مفتوحة — صوّر الإيصال أو اختر PDF'); return; }
        st.file = st.file || file; paint('⚠️ تعذّرت القراءة (' + (e && e.message || e) + ') — اكتب الرقم بإيدك');
      }
    }
    async function doSave() {
      if (st.busy) return;
      var nums = cleanParcels(st.parcels);
      if (!nums.length) { toast('حطّ رقم الطرد', 'err'); return; }
      st.busy = true; paint(st.file ? '' : '');
      var today = window.GMTClock && GMTClock.today ? GMTClock.today() : new Date().toISOString().slice(0, 10), saved = null, shipId = ship && ship.id;
      try {
        await loadAll();
        var cur = shipId ? LIST.find(function (x) { return String(x.id) === String(shipId); }) : null;
        if (cur && cur.status !== 'booked' && cur.status !== 'warehouse') { toast('الشحنة تقدّمت من جهاز تاني — راجعها', 'err'); st.busy = false; paint(); return; }
        var prev = cur ? handoverOf(cur) : {}, prevP = Array.isArray(prev.parcels) ? prev.parcels : [];
        var parcels = nums.map(function (n) { var e = prevP.find(function (p) { return p && String(p.n) === n; }); return e || { n: n, at: new Date().toISOString(), doc_id: null }; });
        var ho = Object.assign({}, prev, { carrier: st.carrier, parcels: parcels });
        if (cur) { var D = Object.assign({}, dates(cur)); D.warehouse = D.warehouse || today; saved = await save({ status: 'warehouse', stage_dates: D, handover: ho, carrier: cur.carrier || hoCarrierName(st.carrier) }, cur.id); }
        else saved = await save({ invoice_ids: [String(inv.id)], status: 'warehouse', stage_dates: { warehouse: today }, handover: ho, carrier: hoCarrierName(st.carrier) });
        if (!saved) throw new Error('ما رجع صفّ الشحنة');
        shipId = saved.id;
      } catch (err) { st.busy = false; paint(); toast('تعذّر الحفظ: ' + err.message, 'err'); return; }
      try { g.GMTAudit && GMTAudit.log({ action: 'po_handover', entity: 'gmt_po_shipments', entityId: String(shipId), entityName: saved.ref || '', newValue: st.carrier + ' ' + nums.join(',') }); } catch (_) {}
      var upErr = false;
      if (st.file && g.GMTPoDocs) {
        try {
          var d0 = await g.GMTPoDocs.upload(st.file, { shipment_id: shipId, invoice_id: null, kind: 'bl', note: 'إيصال تسليم ' + hoCarrierName(st.carrier) + ' ' + nums[0] });
          if (d0 && d0.id != null) {
            var h2 = handoverOf(saved), ps2 = (Array.isArray(h2.parcels) ? h2.parcels : []).map(function (p, i) { return i === 0 && p ? Object.assign({}, p, { doc_id: d0.id }) : p; });
            await save({ handover: Object.assign({}, h2, { parcels: ps2 }) }, shipId);
            var others = ids(saved).filter(function (x) { return String(x) !== String(inv.id); });
            for (var i2 = 0; i2 < others.length; i2++) { try { await g.GMTPoDocs.link(d0, { invoice_id: others[i2] }); } catch (_) {} }
          }
        } catch (_) { upErr = true; }
      }
      st.busy = false; close();
      toast(upErr ? 'انحفظ التسليم بس الإيصال ما انرفع — ارفعه من 📎' : '✅ انحفظ التسليم', upErr ? 'err' : 'ok');
      if (o.onChange) { try { o.onChange(saved); } catch (_) {} }
    }
    w.addEventListener('click', function (e) {
      var t = e.target; if (!t || !t.closest) return;
      if (t === w || t.closest('[data-ho-back]')) { close(); return; }
      if (t.closest('[data-ho-add]')) { syncN(); st.parcels.push(''); paint(); return; }
      if (t.closest('[data-ho-save]')) { syncN(); doSave(); }
    });
    function syncN() { box.querySelectorAll('[data-ho-n]').forEach(function (i) { st.parcels[Number(i.getAttribute('data-ho-n'))] = i.value; }); }
    w.addEventListener('change', function (e) {
      var t = e.target; if (!t || !t.matches) return;
      if (t.matches('[data-ho-carrier]')) { syncN(); st.carrier = t.value; paint(); }
      else if (t.matches('[data-ho-cam],[data-ho-file]')) { syncN(); var f = t.files && t.files[0]; t.value = ''; onFile(f); }
    });
    paint();
    return w;
  }
  function open(getInvoices, o) {
    o = o || {};
    var old = document.querySelector('[data-poship]'); if (old) { if (old._gmtClose) old._gmtClose(); else old.remove(); }
var _gmtM_SH_D04i_4 = GMTModal.open({ bare: true, dismissible: false });
    var w = _gmtM_SH_D04i_4.el; w.setAttribute('data-poship', '');
    /* GMTModal supplies the overlay wrapper. */
    var box = document.createElement('div'); box.dir = 'rtl';
    box.style.cssText = 'background:#f1f5f9;border-radius:16px;padding:14px;width:100%;max-width:820px;box-shadow:0 20px 60px rgba(0,0,0,.25);font-family:inherit';
    _gmtM_SH_D04i_4.body.appendChild(box); w.setAttribute('data-gmt-modal', ''); 
    var st = { f: 'active', edit: null };
    var inv = function () { return (typeof getInvoices === 'function' ? getInvoices() : getInvoices) || []; };
    function paint() {
      var I = inv(), byId = {}; I.forEach(function (x) { byId[String(x.id)] = x; });
      var L = LIST.filter(function (s) { return st.f === 'all' || (st.f === 'active' ? s.status !== 'arrived' && s.status !== 'cancelled' : st.f === 'overdue' ? stateOf(s).k === 'overdue' : s.status === st.f); });
      L.sort(function (a, b) { var ka = stateOf(a), kb = stateOf(b); if ((ka.k === 'overdue') !== (kb.k === 'overdue')) return ka.k === 'overdue' ? -1 : 1; return String(a.eta || '9999') < String(b.eta || '9999') ? -1 : 1; });
      var un = unshipped(I, LIST), cnt = function (f) { return LIST.filter(function (s) { return f === 'overdue' ? stateOf(s).k === 'overdue' : f === 'active' ? s.status !== 'arrived' && s.status !== 'cancelled' : s.status === f; }).length; };
      box.innerHTML = '<div style="display:flex;gap:8px;align-items:center;margin-bottom:10px"><div style="flex:1;font-weight:900;font-size:16px">🚢 شحنات المشتريات</div>' +
        '<button data-ship-new style="border:0;background:#1f348f;color:#fff;border-radius:10px;padding:7px 12px;font:inherit;font-size:12.5px;font-weight:900;cursor:pointer">➕ شحنة جديدة</button><button data-ship-x style="' + BTN + '">✕</button></div>' +
        '<div data-ship-stats style="display:flex;gap:6px;flex-wrap:wrap;margin:8px 0">' + [['كلّ الشحنات', LIST.length], ['الفعّالة', cnt('active')], ['المتأخّرة', cnt('overdue')], ['فواتير بلا شحنة', un.length]].map(function (x) { return '<div style="flex:1;min-width:130px;background:#f8fafc;border:1px solid #e5e7eb;border-radius:12px;padding:7px 10px"><div style="font-size:11px;color:#64748b;font-weight:800">' + x[0] + '</div><b dir="ltr" style="font-size:18px;font-weight:900">' + x[1] + '</b></div>'; }).join('') + '</div>' + /* (SH-D16d) */
        (st.edit !== null ? form(st.edit === 'new' ? null : LIST.find(function (s) { return String(s.id) === String(st.edit); }), I, LIST) : '') +
        (un.length ? '<div data-ship-unshipped style="background:#fffbeb;border:1px solid #fde68a;border-radius:12px;padding:8px 10px;margin-bottom:10px;font-size:12px"><b>📭 ' + un.length + ' فاتورة استيراد بالطريق بلا شحنة:</b> ' + un.slice(0, 8).map(function (x) { return esc((globalThis.GMTPoName?GMTPoName.of(x):(x.inv_number||'#'+x.id))); }).join('، ') + (un.length > 8 ? '…' : '') + ' — <a href="#" data-ship-new style="font-weight:900;color:#1f348f">اربطها بشحنة</a></div>' : '') +
        '<div style="display:flex;gap:4px;flex-wrap:wrap;margin-bottom:10px">' + [['active', 'الفعّالة'], ['overdue', '⏰ المتأخّرة'], ['arrived', '✅ وصلت'], ['cancelled', 'الملغاة'], ['all', 'الكلّ']].map(function (t) {
          return '<button data-ship-f="' + t[0] + '" style="border:0;border-radius:999px;padding:6px 12px;font:inherit;font-size:12px;font-weight:900;cursor:pointer;background:' + (st.f === t[0] ? '#0f1219;color:#fff' : '#fff;color:#334155') + '">' + t[1] + ' (' + (t[0] === 'all' ? LIST.length : cnt(t[0])) + ')</button>'; }).join('') + '</div>' +
        (L.length ? '<div data-gmt-list data-gmt-title="شحنات المشتريات">' + L.map(function (s) { return card(s, byId, o); }).join('') + '</div>' : '<div style="text-align:center;color:#64748b;font-size:13px;padding:20px">ما في شحنات هون.</div>');
    }
    function readForm() {
      var f = box.querySelector('[data-ship-form]'), v = {};
      f.querySelectorAll('[data-sf]').forEach(function (el) { var k = el.getAttribute('data-sf'), x = String(el.value || '').trim(); v[k] = x === '' ? null : (/cartons/.test(k) ? parseInt(x, 10) : /kg|cbm/.test(k) ? Number(x) : x); });
      /* (PUR-D12) تواريخ المراحل + الحالة المقترحة من الإشعار (بس لقدّام — ما منرجّع شحنة لورا) */
      var cur = st.edit && st.edit !== 'new' ? LIST.find(function (x) { return String(x.id) === String(st.edit); }) : null, D = Object.assign({}, dates(cur));
      f.querySelectorAll('[data-sd]').forEach(function (el) { var k = el.getAttribute('data-sd'), x = String(el.value || '').trim(); if (x) D[k] = x; else delete D[k]; });
      v.stage_dates = D;
      var want = (f.querySelector('[data-sf-status]') || {}).value || '';
      ['warehouse', 'loaded'].forEach(function (k) { if (D[k] && rank(k) > rank(want)) want = k; });
      if (want && rank(want) > rank(cur ? cur.status : 'booked') && (!cur || cur.status !== 'cancelled')) v.status = want;
      v.invoice_ids = [].slice.call(f.querySelectorAll('[data-sf-inv]:checked')).map(function (el) { return Number(el.getAttribute('data-sf-inv')); });
      return v;
    }
    w.addEventListener('click', async function (e) {
      var t = e.target;
      if (t === w || t.closest('[data-ship-x]')) { _gmtM_SH_D04i_4.close(); return; }
      if (t.closest('[data-ship-new]')) { e.preventDefault(); st.edit = 'new'; paint(); box.scrollIntoView({ block: 'start' }); return; }
      var dc = t.closest('[data-ship-docs]'); if (dc) { GMTPoDocs.panel({ shipment_id: dc.getAttribute('data-ship-docs'), title: dc.getAttribute('data-ref'), expect: false }); return; }
      var ed = t.closest('[data-ship-edit]'); if (ed) { st.edit = ed.getAttribute('data-ship-edit'); paint(); return; }
      if (t.closest('[data-ship-cancel-form]')) { st.edit = null; paint(); return; }
      if (t.closest('[data-ship-paste]')) { var pb = box.querySelector('[data-ship-paste-box]'); if (pb) { pb.hidden = !pb.hidden; var ta = pb.querySelector('textarea'); if (!pb.hidden && ta) ta.focus(); } return; }
      if (t.closest('[data-ship-paste-go]')) {
        var F = box.querySelector('[data-ship-form]'), N = parseNotice((F.querySelector('[data-ship-paste-txt]') || {}).value), msg = F.querySelector('[data-ship-paste-msg]');
        if (!N.ok) { if (msg) msg.textContent = '⚠️ ما لقيت بيانات بالنصّ — تأكّد إنّك لصقت الإشعار كامل'; return; }
        var set = function (k, val) { var el = F.querySelector('[data-sf="' + k + '"],[data-sd="' + k + '"]'); if (el && val != null && val !== '') { el.value = val; el.removeAttribute('data-auto'); } };
        set('tracking', N.tracking); set('cartons', N.cartons); set('cbm', N.cbm); set('kg', N.kg); set('rate_cbm', N.rate_cbm); set('express_no', N.express_no); set('warehouse', N.warehouse);
        if (N.mode) set('mode', N.mode);
        var ld = N.loaded || (N.isLoad ? today() : ''); set('loaded', ld);
        if (N.days && (ld || N.warehouse)) set('eta', addDays(addDays(ld || N.warehouse, LEAD.depart), N.days));   /* (B1523) مدّة الإشعار «من المغادرة» ⇐ التحميل + ١٤ يوم للانطلاق (من الرحلات السابقة) */
        var cr = F.querySelector('[data-sf="carrier"]'); if (cr && !cr.value) cr.value = (g.GMTPoPay && GMTPoPay.DEFAULT_CN_PAYEE) || 'كيو كارجو';
        var hs = F.querySelector('[data-sf-status]'); if (hs) hs.value = ld ? 'loaded' : N.warehouse ? 'warehouse' : '';
        if (msg) msg.textContent = '✅ تعبّت: ' + [N.tracking && 'الرحلة', N.cartons && 'الطرود', N.cbm && 'الحجم', N.kg && 'الوزن', N.rate_cbm && 'سعر المتر', N.warehouse && 'دخول المستودع', ld && 'التحميل', N.days && 'الوصول المتوقّع'].filter(Boolean).join(' · ') + (N.partial ? ' · (تحميل جزئي)' : '') + ' — راجعها واحفظ';
        return;
      }
      var f = t.closest('[data-ship-f]'); if (f) { st.f = f.getAttribute('data-ship-f'); paint(); return; }
      var ii = t.closest('[data-ship-inv]'); if (ii) { e.preventDefault(); if (o.onOpenInv) { _gmtM_SH_D04i_4.close(); o.onOpenInv(ii.getAttribute('data-ship-inv')); } return; }
      var rc = t.closest('[data-ship-recv]'); if (rc) { if (o.onRecv) { _gmtM_SH_D04i_4.close(); o.onRecv(rc.getAttribute('data-ship-recv')); } return; }
      if (t.closest('[data-ship-save]')) {
        var v = readForm();
        if (!v.invoice_ids.length && !(g.GMTAsk && GMTAsk.confirm ? await GMTAsk.confirm('الشحنة بلا فواتير — تحفظها هيك؟') : g.confirm('الشحنة بلا فواتير — تحفظها هيك؟'))) return;
        if (v.etd && v.eta && v.eta < v.etd) { toast('موعد الوصول قبل الانطلاق — صحّحه', 'err'); return; }
        var prevSt = st.edit === 'new' ? 'booked' : ((LIST.find(function (x) { return String(x.id) === String(st.edit); }) || {}).status || 'booked');
        try { var r = await save(v, st.edit === 'new' ? null : st.edit); st.edit = null; paint(); toast('✅ انحفظت الشحنة ' + (r ? r.ref : ''), 'ok'); if (o.onChange) o.onChange();
          /* (PUR-D12) المرحلة تقدّمت من اللصق/التواريخ ⇐ نفس سؤال الدفع متل زرّ المرحلة */
          if (r && o.onStage && v.status && rank(v.status) > rank(prevSt)) { try { await o.onStage(v.status, r); } catch (_) {} } }
        catch (err) { toast('تعذّر الحفظ: ' + (window.GMTApiErr ? GMTApiErr.say(err) : err.message), 'err'); }
        return;
      }
      var hb = t.closest('[data-ship-ho]'); if (hb) { var hs = LIST.find(function (x) { return String(x.id) === String(hb.getAttribute('data-ship-ho')); }), hi = hs && (inv().find(function (x) { return String(x.id) === String(ids(hs)[0]); }) || {}); if (hs) handover(hs, hi, { onChange: function () { paint(); if (o.onChange) o.onChange(); } }); return; }
      var sb = t.closest('[data-ship-st]'); if (sb) {
        var k = sb.getAttribute('data-ship-st'), id = sb.getAttribute('data-id'), patch = { status: k };
        if (k === 'cancelled') { var why = await askWhy('سبب إلغاء الشحنة؟ (الشحنة ما بتنحذف — بتضلّ بالسجلّ)'); if (!why || !String(why).trim()) return; patch.cancel_reason = String(why).trim(); }
        if (k === 'arrived') patch.arrived_at = new Date().toISOString();
        /* (PUR-D12) كلّ مرحلة بتاريخها (اليوم) — وبتنعدّل من ✏️ */
        var cur0 = LIST.find(function (x) { return String(x.id) === String(id); }) || {};
        if (k !== 'cancelled') { var D0 = Object.assign({}, dates(cur0)); D0[k] = today(); patch.stage_dates = D0; if (k === 'transit' && !cur0.etd) patch.etd = D0[k]; }
        try { var saved = await save(patch, id); paint(); if (k === 'arrived') toast('✅ دخلت مستودعنا — استلم كلّ فاتورة من زرّ «📦 استلم» (بالمسح)', 'ok'); if (o.onChange) o.onChange();
          if (o.onStage && k !== 'cancelled') { try { await o.onStage(k, saved || Object.assign({}, cur0, patch)); } catch (_) {} } }
        catch (err) { toast('تعذّر التحديث: ' + (window.GMTApiErr ? GMTApiErr.say(err) : err.message), 'err'); }
      }
    });
    w.addEventListener('change', function (e) {
      var t = e.target; if (!t || !t.closest) return;
      if (t.matches('[data-sf]')) t.removeAttribute('data-auto');   /* كتبتها بإيدك ⇐ ما منغيّرها */
      if (t.matches('[data-sf-inv]') || t.matches('[data-sf="etd"]')) autoFill(box.querySelector('[data-ship-form]'), inv());
    });
    loadAll().then(function () { if (o.focus === 'new') st.edit = 'new'; paint(); });
    paint();
    return w;
  }
  g.GMTPoShip = { LEAD: LEAD, leadPlan: leadPlan, parseNotice: parseNotice, expected: expected, dates: dates, rank: rank, FLOW: FLOW, addDays: addDays, autoFill: autoFill, packOf: packOf, CN_DAYS: CN_DAYS, nextRef: nextRef, stateOf: stateOf, forInvoice: forInvoice, unshipped: unshipped, progress: progress, loadAll: loadAll, of: of, chipFor: chipFor, save: save, open: open, STATUS: STATUS, parcelNo: parcelNo, carrierHint: carrierHint, card: card, handover: handover, loadedPrompt: loadedPrompt, _cleanParcels: cleanParcels };
  if (typeof module !== 'undefined' && module.exports) module.exports = g.GMTPoShip;
})(typeof window !== 'undefined' ? window : globalThis);
