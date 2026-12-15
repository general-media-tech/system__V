/* ═════════════════════════════════════════════════════════════════════
   gmt-pcenter.js — 🧭 مركز المشتريات «وين صارت» (seq B1542 · م٢ من دراسة اللوجستيات · PUR-M2)
   «انا لما حكيت عن سات او عن بابل نستفيد من طريقه العرض عندهم طريقه الواجهات مثلا المرتجعات والسجل والكشف»

   قراءة بس — كلّ شي جاي لعنا بمكان واحد: فواتير الفوري والصين وتجميع أوروبا · قطع أوروبا · الوارد من شخص/محافظة.
   الكتابة بتضلّ بأداة كلّ سجلّ («↗️ افتح») — والاستلام للأدمن (B1541).

   GMTPCenter.build(data, now?) ⇒ rows   (صافية · بتنختبر بلا متصفّح)
     data = { invoices: import_log[], poShips: gmt_po_shipments[], parcels: gmt_eu_parcels[], inbound: gmt_shipments[] }
   GMTPCenter.counts(rows) · GMTPCenter.filter(rows, st) · GMTPCenter.statement(rows) · GMTPCenter.hist(row)
   GMTPCenter.open({ onOpenInv(id), onEu(), onPoShip() })   — النافذة
   ═════════════════════════════════════════════════════════════════════ */
(function (g) {
  'use strict';
  if (g.GMTPCenter) return;

  /* قوالب المراحل حسب المسار (الدراسة §١١.٥) — بتنقرا من gmt_settings.route_templates إذا انضافت */
  var TPL = {
    local: { name: 'شراء محلّي', icon: '🛒', steps: ['اشتريناها', 'بالطريق', 'وصلت الفرع', 'استلمناها'], short: ['اشترينا', 'بالطريق', 'الفرع', 'عندنا'] },
    /* (B1543) «الصين مراحلها مو زابطة — دخول المستودع والتحميل وهيك» + «انسى كلمة انطلبت» (المعنى من A1336: دفعة أولى ⇐ جاهزة = دفعنا حقّها) */
    china: { name: 'استيراد الصين', icon: '🇨🇳', steps: ['قيد التجهيز', 'جاهزة للإرسال', 'دخلت مستودع الشاحن', 'تحمّلت', 'انشحنت', 'وصلت سوريا', 'بالتخليص', 'بمستودعنا'], short: ['تجهيز', 'جاهزة', 'مستودع', 'تحميل', 'شحن', 'سوريا', 'تخليص', 'عندنا'] },
    /* (B1543) «فاتورة أوروبا القديمة انختمت = اكتملت وجاهزة للشحن · اللي جارية قيد التجميع» */
    eu_consol: { name: 'تجميع أوروبا', icon: '🇪🇺', steps: ['قيد التجميع', 'اكتملت — جاهزة للشحن', 'سلّمناها للشاحن', 'تحمّلت', 'انشحنت', 'وصلت سوريا', 'بالتخليص', 'بمستودعنا'], short: ['تجميع', 'جاهزة', 'للشاحن', 'تحميل', 'شحن', 'سوريا', 'تخليص', 'عندنا'] },
    eu_parcel: { name: 'قطعة من أوروبا', icon: '📦', steps: ['اشتريت', 'انبعتت', 'بالطريق', 'للاستلام', 'صارت بإيدي'], short: ['اشتريت', 'انبعتت', 'بالطريق', 'للاستلام', 'بإيدي'] },
    inbound: { name: 'وارد من شخص/محافظة', icon: '📥', steps: ['انبعتت', 'بالطريق', 'بفرع الشركة', 'استلمناها'], short: ['انبعتت', 'بالطريق', 'الفرع', 'عندنا'] }
  };
  /* مراحل شحنة المشتريات (gmt_po_shipments.status) حسب المسار — نفس الكلام بكلّ مكان */
  var SHIP_LBL = {
    china: { booked: 'محجوزة', warehouse: 'دخلت مستودع الشاحن', loaded: 'تحمّلت', transit: 'انشحنت', syria: 'وصلت سوريا', customs: 'بالتخليص', arrived: 'دخلت مستودعنا' },
    eu_consol: { booked: 'محجوزة', warehouse: 'سلّمناها للشاحن', loaded: 'تحمّلت', transit: 'انشحنت', syria: 'وصلت سوريا', customs: 'بالتخليص', arrived: 'دخلت مستودعنا' }
  };
  var SHIP_IDX = { booked: 1, warehouse: 2, loaded: 3, transit: 4, syria: 5, customs: 6, arrived: 7 };
  /* الموقع (المحور التاني) — بلاطات فوق متل لوحة شركة الشحن */
  var LOC = {
    supplier: ['🏭', 'عند المورّد/البائع'], abroad: ['✈️', 'برّا بالطريق'], syria: ['🚚', 'بسوريا (طريق/تخليص)'],
    branch: ['📍', 'بفرع الشركة / للاستلام'], done: ['✅', 'استلمناها'], x: ['✖️', 'ملغاة']
  };
  var TABS = [['all', 'الكلّ'], ['way', '🚚 بالطريق'], ['act', '📍 لازم تتصرّف'], ['done', '✅ استُلمت'], ['ret', '↩️ المرتجعات والمشاكل']];
  var EU_LBL = { bought: 'اشتريت', shipped: 'انبعتت', transit: 'بالطريق', pickup: 'بنقطة الاستلام', delivered: 'سلّمتها الشركة', arrived: 'صارت بإيدي', problem: 'مشكلة', cancelled: 'ملغاة' };
  var BR = { haleb: 'حلب', damascus: 'دمشق', sham: 'دمشق', homs: 'حمص' };
  var DAY = 864e5, RECENT = 30;

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function num(v) { var x = Number(v); return isFinite(x) ? x : 0; }
  function r2(x) { return Math.round(num(x) * 100) / 100; }
  function obj(v) { if (typeof v === 'string') { try { v = JSON.parse(v); } catch (_) { return {}; } } return v && typeof v === 'object' ? v : {}; }
  function arr(v) { if (typeof v === 'string') { try { v = JSON.parse(v); } catch (_) { return []; } } return Array.isArray(v) ? v : []; }
  function norm(s) { return String(s == null ? '' : s).toLowerCase().replace(/[إأآا]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[ًٌٍَُِّْـ]/g, '').replace(/[٠-٩]/g, function (c) { return c.charCodeAt(0) - 0x660; }).replace(/\s+/g, ' ').trim(); }
  function ts(d) { if (!d) return 0; var t = new Date(String(d).length === 10 ? d + 'T12:00:00Z' : d).getTime(); return isFinite(t) ? t : 0; }
  function br(k) { return BR[k] || k || 'حلب'; }
  function cls(live) { var l = obj(live); if (l.cls) return l.cls; var lv = num(l.level); return !l.status ? null : lv >= 4 ? 'got' : lv === 3 ? 'branch' : 'road'; }

  /* ── (B1543) مرحلة الفاتورة — دالّة وحدة لبطاقات المشتريات ومركز «وين صارت» والشحنات ── */
  function shipsFor(p, poShips) {
    return (poShips || []).filter(function (x) { return x && x.status !== 'cancelled' && arr(x.invoice_ids).map(String).indexOf(String(p.id)) >= 0; })
      .sort(function (a, b) { return (SHIP_IDX[b.status] || 0) - (SHIP_IDX[a.status] || 0) || ts(b.updated_at || b.created_at) - ts(a.updated_at || a.created_at); });
  }
  function routeOfInv(p) { return !p ? null : p.inv_type === 'instant' ? 'local' : p.inv_type === 'china' ? 'china' : p.inv_type === 'germany' ? 'eu_consol' : null; }
  /* ctx = { poShips, parcels, paid } ⇒ { route, idx (من 0), steps, short, label, next, note, dates[], done, pending, ship, nParcels, openParcels } */
  function stageOf(p, ctx) {
    ctx = ctx || {}; p = p || {};
    var done = p.status === 'arrived', o = { route: routeOfInv(p) || 'local', done: done, note: '', dates: [], pending: false };
    if (o.route === 'local') {
      var c = cls(p.carrier_live); o.cls = c;
      o.idx = done ? 3 : !String(p.tracking_number || '').trim() ? 0 : (c === 'branch' || c === 'got') ? 2 : 1;
      o.dates = [p.inv_date || p.created_at, null, null, done ? p.arrived_at : null];
      if (!done && c === 'got') o.note = 'الشركة سلّمتها — أكّد الاستلام';
      else if (!done && c === 'branch') o.note = 'بفرع الشركة — روح استلمها';
      else if (!done && o.idx === 0) o.note = 'حطّ رقم الإيصال لنتتبّعها';
    } else {
      var s = shipsFor(p, ctx.poShips)[0] || null, k = s ? (SHIP_IDX[s.status] || 0) : 0, sd = s ? obj(s.stage_dates) : {};
      o.ship = s;
      if (o.route === 'eu_consol') {
        var ps = (ctx.parcels || []).filter(function (x) { return x && String(x.invoice_id) === String(p.id) && x.status !== 'cancelled'; });
        var open = ps.filter(function (x) { return x.status !== 'arrived'; });
        o.nParcels = ps.length; o.openParcels = open.length;
        /* «انختمت» = اكتملت: كلّ قطعها وصلتني بأوروبا — أو فاتورة قديمة بلا قطع وانحجزلها شحنة */
        var ready = !open.length && (ps.length > 0 || !!s);
        var lastIn = ps.reduce(function (a, x) { var d = obj(x.stage_dates).arrived || null; return d && (!a || d > a) ? d : a; }, null);
        o.idx = done ? 7 : k >= 2 ? k : ready ? 1 : 0;
        if (!done && o.idx === 0) o.note = open.length ? open.length + ' من ' + ps.length + ' قطع لسّا ما وصلتني بأوروبا' : 'لسّا ما في قطع ولا شحنة';
        o.dates = [p.inv_date || p.created_at, ready ? (lastIn || (s && String(s.created_at || '').slice(0, 10)) || null) : null];
      } else {
        o.idx = done ? 7 : k >= 2 ? k : ctx.paid ? 1 : 0;
        o.dates = [p.inv_date || p.created_at, null];
      }
      ['warehouse', 'loaded', 'transit', 'syria', 'customs'].forEach(function (st) { o.dates[SHIP_IDX[st]] = o.idx >= SHIP_IDX[st] ? (sd[st] || null) : null; });
      o.dates[7] = done ? (p.arrived_at || sd.arrived || null) : (sd.arrived || null);
      if (!done && s && s.status === 'arrived') { o.idx = 7; o.pending = true; o.note = 'وصلت — اكبس «وصلت — ترحيل للمخزون»'; }
      else if (!done && s && k <= 1) o.note = (o.note ? o.note + ' · ' : '') + 'الشحنة ' + (s.ref || '') + ' محجوزة';
      else if (!done && !s && o.idx <= 1 && !o.note) o.note = 'لسّا ما انربطت بشحنة';
    }
    var t = TPL[o.route]; o.steps = t.steps; o.short = t.short;
    o.label = o.pending ? 'وصلت حلب — ناطرة التأكيد' : t.steps[o.idx];
    o.next = done || o.pending || o.idx >= t.steps.length - 1 ? '' : t.steps[o.idx + 1];
    return o;
  }
  /* الشريط الجديد (B1543 «الشريط مو حلو»): نقطة لكلّ مرحلة باسمها القصير وتاريخها + المرحلة الحاليّة كبيرة + «التالي» */
  var CSS_ON = false;
  function css() {
    if (CSS_ON || typeof document === 'undefined' || !document.head) return; CSS_ON = true;
    var el = document.createElement('style'); el.setAttribute('data-gsb-css', '');
    el.textContent = '.gsb{margin:8px 0 4px;direction:rtl}.gsb-h{display:flex;align-items:baseline;gap:6px;flex-wrap:wrap}' +
      '.gsb-cur{font-size:13px;font-weight:900;color:#D5001C}.gsb.done .gsb-cur{color:#15803d}.gsb.pend .gsb-cur{color:#b45309}' +
      '.gsb-dt{font-size:11px;color:#64748b;font-weight:700}.gsb-n{margin-inline-start:auto;font-size:10.5px;color:#94a3b8;font-weight:800}' +
      '.gsb-t{position:relative;display:flex;margin-top:7px}.gsb-line{position:absolute;top:5px;height:2px;background:#e2e8f0;z-index:0}.gsb-line i{display:block;height:100%;background:#0f172a}' +
      '.gsb.done .gsb-line i{background:#16a34a}.gsb-s{flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;position:relative;z-index:1}' +
      '.gsb-d{width:12px;height:12px;border-radius:50%;background:#fff;border:2px solid #cbd5e1;box-sizing:border-box}' +
      '.gsb-s.p .gsb-d{background:#0f172a;border-color:#0f172a}.gsb-s.c .gsb-d{background:#D5001C;border-color:#D5001C;box-shadow:0 0 0 3px #fecaca}' +
      '.gsb.done .gsb-d{background:#16a34a;border-color:#16a34a;box-shadow:none}.gsb.pend .gsb-s.c .gsb-d{background:#f59e0b;border-color:#f59e0b;box-shadow:0 0 0 3px #fde68a}' +
      '.gsb-l{font-size:9.5px;font-weight:800;color:#94a3b8;margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}' +
      '.gsb-s.p .gsb-l{color:#334155}.gsb-s.c .gsb-l{color:#D5001C;font-weight:900}.gsb.done .gsb-l{color:#166534}' +
      '.gsb-x{font-size:9px;color:#94a3b8;font-weight:700;direction:ltr;min-height:11px}.gsb-nx{font-size:11.5px;color:#475569;font-weight:700;margin-top:4px;word-break:break-word}';
    document.head.appendChild(el);
  }
  function dm(d) { var t = ts(d); if (!t) return ''; var x = new Date(t); return x.getDate() + '/' + (x.getMonth() + 1); }
  function bar(o, opt) {
    css(); opt = opt || {};
    var n = o.steps.length, i = Math.max(0, Math.min(n - 1, o.idx)), half = 50 / n, pct = n > 1 ? Math.round(i / (n - 1) * 100) : 0;
    var cd = o.dates && o.dates[i];
    return '<div class="gsb' + (o.done ? ' done' : o.pending ? ' pend' : '') + '" data-gsb data-pur-stage="' + (i + 1) + '" data-stage-route="' + esc(o.route) + '" title="' + esc(o.label + ' (' + (i + 1) + '/' + n + ')') + '">' +
      '<div class="gsb-h"><b class="gsb-cur" data-gsb-cur>' + (o.done ? '✅ ' : '📍 ') + esc(o.label) + '</b>' + (cd ? '<span class="gsb-dt">' + esc(dm(cd)) + '</span>' : '') + '<span class="gsb-n">' + (i + 1) + '/' + n + '</span></div>' +
      '<div class="gsb-t"><div class="gsb-line" style="right:' + half + '%;left:' + half + '%"><i style="width:' + pct + '%"></i></div>' +
      o.steps.map(function (st, k) {
        var c = k < i || (o.done && k === i) ? 'p' : k === i ? 'c' : 'f', d = o.dates && o.dates[k] && k <= i ? dm(o.dates[k]) : '';
        return '<div class="gsb-s ' + c + '" title="' + esc(st) + (d ? ' · ' + d : '') + '"><span class="gsb-d"></span><span class="gsb-l">' + esc((o.short || o.steps)[k]) + '</span><span class="gsb-x">' + esc(d) + '</span></div>';
      }).join('') + '</div>' +
      (!opt.noNext && (o.next || o.note) ? '<div class="gsb-nx" data-gsb-next>' + (o.next ? '⏭️ التالي: <b>' + esc(o.next) + '</b>' : '') + (o.next && o.note ? ' · ' : '') + (o.note ? esc(o.note) : '') + '</div>' : '') + '</div>';
  }

  /* ── بناء الصفوف: سجلّ أصلي واحد لكلّ حركة، بلا تكرار ── */
  function build(data, now) {
    data = data || {}; now = now || Date.now();
    var inv = (data.invoices || []).filter(Boolean), po = (data.poShips || []).filter(function (s) { return s && s.status !== 'cancelled'; });
    var byNo = {}, byId = {}; inv.forEach(function (p) { if (p.inv_number) byNo[norm(p.inv_number)] = p; byId[String(p.id)] = p; });
    var rows = [];
    function late(eta, done) { var t = ts(eta); return !done && t && t < now - DAY / 2; }
    function push(r) { r.search = norm([r.ref, r.title, r.from, r.to, r.carrier, r.tracking, r.extra].join(' ')); rows.push(r); }

    inv.forEach(function (p) {
      var type = p.inv_type, done = p.status === 'arrived';
      if (type !== 'instant' && type !== 'china' && type !== 'germany') return;
      var live = obj(p.carrier_live), r = {
        key: 'inv:' + p.id, kind: 'invoice', src: { tbl: 'import_log', id: p.id }, ref: p.inv_number || ('#' + p.id),
        title: (p.supplier || 'بلا مورّد') + (num(p.items_count) ? ' · ' + num(p.items_count) + ' صنف' : ''),
        to: br(p.dest_branch), carrier: p.shipping_company || '', tracking: p.tracking_number || '',
        amount: r2(p.total_amount), cur: (p.currency || 'USD').toUpperCase() === 'SYP' ? 'SYP' : 'USD',
        at: p.created_at || p.inv_date, doneAt: done ? (p.arrived_at || p.updated_at) : null, eta: p.eta_date || null,
        hist: [], flags: [], ret: false, cancelled: false, raw: p
      };
      r.hist.push({ at: p.created_at || p.inv_date, t: 'انسجّلت الفاتورة', src: 'يدوي' });
      arr(p.carrier_hist).forEach(function (h) { if (h && h.at) r.hist.push({ at: h.at, t: h.status || h.cls, src: 'بوت التتبّع' }); });
      var so = stageOf(p, { poShips: po, parcels: data.parcels, paid: data.paidIds ? !!data.paidIds[String(p.id)] : false });
      r.route = so.route; r.stage = so.idx; r.so = so; r.where = so.note || '';
      if (type === 'instant') {
        r.from = (live.sender && live.sender.info) || p.supplier || '';
        var c = so.cls;
        if (done) r.loc = 'done';
        else if (so.idx === 0) { r.loc = 'supplier'; if (now - ts(p.created_at) > DAY) r.flags.push('بلا رقم تتبّع'); }
        else if (so.idx === 2) { r.loc = 'branch'; r.flags.push(c === 'got' ? 'الشركة سلّمتها — أكّد الاستلام' : 'بفرع الشركة — روح استلمها'); }
        else { r.loc = 'syria'; if (c === 'ret') { r.ret = true; r.flags.push('مرتجع عند الشركة'); } if (c === 'nf') r.flags.push('الرقم مو موجود عند الشركة'); }
        r.where = live.status || so.note || '';
      } else {
        r.from = type === 'china' ? 'الصين' : 'أوروبا';
        r.loc = done ? 'done' : so.pending ? 'branch' : so.idx <= 1 ? (type === 'germany' && so.idx === 1 ? 'abroad' : 'supplier') : so.idx <= 4 ? 'abroad' : 'syria';
        var s = so.ship;
        if (s) {
          r.ship = { id: s.id, ref: s.ref, status: s.status, mode: s.mode }; if (!r.carrier) r.carrier = s.carrier || ''; if (!r.tracking) r.tracking = s.tracking || '';
          if (s.eta) r.eta = s.eta; r.extra = s.ref;
          var sd = obj(s.stage_dates); Object.keys(sd).forEach(function (st) { if (sd[st]) r.hist.push({ at: sd[st], t: 'الشحنة ' + (s.ref || '') + ': ' + ((SHIP_LBL[so.route] || {})[st] || st), src: 'يدوي' }); });
          /* PUR-D14g: handover JSON is read-only; malformed/absent values remain empty. */
          var ho = obj(s.handover), hcarrier = String(ho.carrier || s.carrier || '');
          arr(ho.hist).forEach(function (h) { if (h && h.at) r.hist.push({ at: h.at, t: (hcarrier ? hcarrier + ': ' : '') + (h.status || ''), src: 'بوت التتبّع' }); });
          var hnos = arr(ho.parcels).map(function (p) { return p && p.n != null ? String(p.n) : ''; }).filter(Boolean);
          if (hnos.length) r.extra = [r.extra || '', hnos.join(' ')].filter(Boolean).join(' ');
        }
        if (so.pending) r.flags.push('وصلت حلب — ناطرة تأكيد الوصول');
        if (type === 'germany') {
          r.parts = so.nParcels || 0;
          r.eur = r2((data.parcels || []).filter(function (x) { return x && String(x.invoice_id) === String(p.id) && x.status !== 'cancelled'; }).reduce(function (a, x) { return a + num(x.eur_total); }, 0));
        }
      }
      if (late(r.eta, done)) r.flags.push('متأخّرة عن الموعد');
      if (done) r.hist.push({ at: r.doneAt, t: 'استلمناها ودخلت المخزون', src: 'الأدمن' });
      push(r);
    });

    (data.parcels || []).forEach(function (x) {
      if (!x) return;
      var st = x.status || 'bought', iv = x.invoice_id != null ? byId[String(x.invoice_id)] : null;
      var stage = { bought: 0, shipped: 1, transit: 2, pickup: 3, delivered: 3, arrived: 4, problem: 2, cancelled: 0 }[st];
      var r = {
        key: 'eu:' + x.id, kind: 'parcel', src: { tbl: 'gmt_eu_parcels', id: x.id }, route: 'eu_parcel', ref: iv ? (iv.inv_number || '#' + iv.id) : 'بلا فاتورة',
        title: x.title || 'قطعة', from: x.seller || x.source || 'البائع', to: 'مستودع أوروبا', carrier: x.carrier || '', tracking: x.tracking || '',
        amount: r2(x.eur_total), cur: 'EUR', at: x.bought_at || x.created_at, stage: stage == null ? 0 : stage, eta: null,
        loc: st === 'cancelled' ? 'x' : st === 'bought' ? 'supplier' : (st === 'pickup' || st === 'delivered') ? 'branch' : 'abroad',
        where: x.auto_status || EU_LBL[st] || '', flags: [], ret: st === 'problem' || st === 'cancelled', cancelled: st === 'cancelled',
        inside: iv ? (iv.inv_number || '#' + iv.id) : null, invDone: !!(iv && iv.status === 'arrived'), doneAt: st === 'arrived' ? (obj(x.stage_dates).arrived || x.updated_at) : null, hist: [], raw: x
      };
      r.partDone = st === 'arrived';   /* وصلتني بأوروبا — الحركة الكاملة صارت بفاتورة التجميع */
      if (st === 'pickup') r.flags.push('بنقطة الاستلام — روح استلمها');
      if (st === 'delivered') r.flags.push('الشركة سلّمتها — أكّد «صارت بإيدي»');
      if (st === 'problem') r.flags.push('مشكلة بالطرد');
      if (st !== 'arrived' && st !== 'cancelled' && now - ts(x.bought_at || x.created_at) > 10 * DAY && stage <= 2) r.flags.push('متأخّرة — أكتر من ١٠ أيام');
      r.hist.push({ at: x.created_at || x.bought_at, t: 'انسجّلت القطعة', src: x.created_by || 'يدوي' });
      var sd = obj(x.stage_dates); Object.keys(sd).forEach(function (k) { if (sd[k]) r.hist.push({ at: sd[k], t: EU_LBL[k] || k, src: 'يدوي' }); });
      arr(x.auto_hist).forEach(function (h) { if (h && h.at) r.hist.push({ at: h.at, t: (h.status || h.code || '') + (h.place ? ' · ' + h.place : ''), src: 'بوت التتبّع' }); });
      if (x.cancel_reason) r.extra = x.cancel_reason;
      push(r);
    });

    (data.inbound || []).forEach(function (x) {
      if (!x || x.voided || x.ref_type !== 'inbound') return;
      if (x.link_ref && byNo[norm(x.link_ref)]) return;   /* مربوطة بفاتورة ⇐ الفاتورة بتمثّلها (بلا تكرار) */
      var live = obj(x.carrier_live), c = cls(live), done = !!x.received_at;
      var r = {
        key: 'in:' + x.id, kind: 'inbound', src: { tbl: 'gmt_shipments', id: x.id }, route: 'inbound', ref: x.tracking_number || x.ref_no || 'بلا رقم',
        title: (x.reason === 'ret' ? '↩️ مرتجع زبون' : x.reason === 'repair' ? '🔧 صيانة راجعة' : '📨 وارد') + (x.sender_name ? ' · ' + x.sender_name : ''),
        from: (live.sender && live.sender.info) || x.sender_name || '', to: br(x.dest_branch), carrier: x.shipping_company || '', tracking: x.tracking_number || '',
        amount: 0, cur: 'USD', at: x.created_at, doneAt: done ? x.received_at : null, eta: null, where: live.status || '',
        flags: [], ret: x.reason === 'ret' || c === 'ret', cancelled: false, hist: [], raw: x
      };
      if (done) { r.stage = 3; r.loc = 'done'; }
      else if (c === 'branch') { r.stage = 2; r.loc = 'branch'; r.flags.push('بفرع الشركة — روح استلمها'); }
      else if (c === 'got') { r.stage = 2; r.loc = 'branch'; r.flags.push('الشركة سلّمتها — أكّد الاستلام'); }
      else { r.stage = c ? 1 : 0; r.loc = c ? 'syria' : 'supplier'; if (c === 'nf') r.flags.push('الرقم مو موجود عند الشركة'); if (c === 'ret') r.flags.push('مرتجع عند الشركة'); }
      r.hist.push({ at: x.created_at, t: 'انسجّلت الشحنة', src: x.created_by || 'يدوي' });
      arr(x.carrier_hist).forEach(function (h) { if (h && h.at) r.hist.push({ at: h.at, t: h.status || h.cls, src: 'بوت التتبّع' }); });
      if (done) r.hist.push({ at: x.received_at, t: 'استلمناها', src: x.received_by || 'يدوي' });
      push(r);
    });

    rows.forEach(function (r) {
      var t = TPL[r.route]; r.steps = t.steps; r.final = r.stage >= t.steps.length - 1 || r.loc === 'done' || (r.kind === 'parcel' && r.partDone);
      r.done = r.loc === 'done' || (r.kind === 'parcel' && r.partDone);
      r.act = !r.done && !r.cancelled && r.flags.length > 0;
      r.late = r.flags.some(function (f) { return /متأخّرة/.test(f); });
      r.recent = r.done && r.doneAt && now - ts(r.doneAt) <= RECENT * DAY;
      /* القطعة اللي وصلتني بأوروبا وجوّا فاتورة تجميع ⇐ الفاتورة بتمثّلها (ما بتنعدّ حركة مفتوحة لحالها) */
      r.hidden = r.kind === 'parcel' && r.partDone && !!r.inside;
      /* المحاور التلاتة (الدراسة §٦.٣) */
      r.axes = { buy: r.cancelled ? 'ملغى' : 'مسجّل', loc: LOC[r.loc][1], recv: r.loc === 'done' ? 'استُلم' : r.kind === 'parcel' && r.partDone ? 'استلمتها بأوروبا' : 'لم يُستلم' };
      r.hist.sort(function (a, b) { return ts(b.at) - ts(a.at); });   /* الأحدث فوق */
      r.sort = r.act ? 3e13 + ts(r.at) : r.done ? ts(r.doneAt) : 2e13 + ts(r.at);
    });
    rows.sort(function (a, b) { return b.sort - a.sort; });
    return rows;
  }

  function inTab(r, tab) {
    if (tab === 'ret') return r.ret || r.cancelled;
    if (r.cancelled) return false;
    if (tab === 'act') return r.act;
    if (tab === 'way') return !r.done && !r.hidden;
    if (tab === 'done') return r.done && (r.recent || r.kind === 'parcel');
    return !r.hidden && (!r.done || r.recent);   /* الكلّ = المفتوح + المستلم آخر ٣٠ يوم */
  }
  function filter(rows, st) {
    st = st || {}; var words = norm(st.q || '').split(' ').filter(Boolean);
    return rows.filter(function (r) {
      if (words.length) return words.every(function (w) { return r.search.indexOf(w) >= 0; });   /* البحث بيدوّر بالكلّ (حتى القديم) */
      if (!inTab(r, st.tab || 'all')) return false;
      if (st.loc && r.loc !== st.loc) return false;
      if (st.route && r.route !== st.route) return false;
      if (st.carrier != null && carrierKey(r) !== st.carrier) return false;
      if (st.metric === 'late' && !r.late) return false;
      if (st.metric === 'act' && !r.act) return false;
      if (st.metric === 'open' && r.done) return false;
      return true;
    });
  }
  function counts(rows) {
    var c = { tab: {}, loc: {} }; TABS.forEach(function (t) { c.tab[t[0]] = 0; }); Object.keys(LOC).forEach(function (k) { c.loc[k] = 0; });
    rows.forEach(function (r) {
      TABS.forEach(function (t) { if (inTab(r, t[0])) c.tab[t[0]]++; });
      if (r.hidden || r.cancelled) return; if (r.loc === 'done' && !r.recent) return; c.loc[r.loc]++;
    });
    return c;
  }
  function carrierKey(r) { return norm(r.carrier) || '—'; }
  /* 📊 الكشف (على طريقة SAT: كلّ رقم بينكبس ⇐ الحركات اللي جاي منها) — الدولار لحاله واليورو لحاله */
  function statement(rows) {
    function agg(keyFn, nameFn) {
      var m = {};
      rows.forEach(function (r) {
        if (r.cancelled || r.hidden) return; var k = keyFn(r);
        var x = m[k] || (m[k] = { key: k, name: nameFn(r), open: 0, act: 0, late: 0, usd: 0, eur: 0, syp: 0, done30: 0 });
        if (!r.done) { x.open++; if (r.act) x.act++; if (r.late) x.late++; if (r.cur === 'USD') x.usd += r.amount; else if (r.cur === 'EUR') x.eur += r.amount; else x.syp += r.amount; }
        else if (r.recent) x.done30++;
      });
      return Object.keys(m).map(function (k) { var x = m[k]; x.usd = r2(x.usd); x.eur = r2(x.eur); x.syp = r2(x.syp); return x; })
        .filter(function (x) { return x.open || x.done30; }).sort(function (a, b) { return b.open - a.open || b.done30 - a.done30; });
    }
    var byRoute = agg(function (r) { return r.route; }, function (r) { return TPL[r.route].icon + ' ' + TPL[r.route].name; });
    var byCarrier = agg(carrierKey, function (r) { return r.carrier || 'بلا شركة'; });
    var tot = byRoute.reduce(function (a, x) { ['open', 'act', 'late', 'usd', 'eur', 'syp', 'done30'].forEach(function (k) { a[k] = r2(a[k] + x[k]); }); return a; }, { open: 0, act: 0, late: 0, usd: 0, eur: 0, syp: 0, done30: 0 });
    return { byRoute: byRoute, byCarrier: byCarrier, total: tot };
  }

  /* ═════════ الواجهة ═════════ */
  function db() { var M = g.GMT_DB && g.GMT_DB.MAIN; if (M && M.url) return M; if (g.SB && g.KEY) return { url: g.SB, key: g.KEY }; throw new Error('إعدادات القاعدة غير محمّلة'); }
  async function get(path) {
    var M = db(), r = await fetch(M.url + '/rest/v1/' + path, { headers: { apikey: M.key, Authorization: 'Bearer ' + M.key }, cache: 'no-store' });
    if (!r.ok) throw new Error('HTTP ' + r.status); return r.json();
  }
  async function load() {
    var since = new Date(Date.now() - 120 * DAY).toISOString();
    var q = await Promise.all([
      get('import_log?select=*&or=(status.eq.transit,arrived_at.gte.' + since + ')&order=created_at.desc&limit=600').catch(function () { return []; }),
      get('gmt_po_shipments?select=*&order=created_at.desc&limit=300').catch(function () { return []; }),
      get('gmt_eu_parcels?select=*&order=created_at.desc&limit=1000').catch(function () { return []; }),
      get('gmt_shipments?select=*&ref_type=eq.inbound&order=created_at.desc&limit=500').catch(function () { return []; }),
      get('gmt_settings?key=eq.route_templates&select=value').catch(function () { return []; })
    ]);
    try { var o = q[4] && q[4][0] && obj(q[4][0].value); Object.keys(o || {}).forEach(function (k) { if (TPL[k] && Array.isArray(o[k].steps) && o[k].steps.length === TPL[k].steps.length) TPL[k].steps = o[k].steps.map(String); }); } catch (_) {}
    return { invoices: q[0] || [], poShips: q[1] || [], parcels: q[2] || [], inbound: q[3] || [] };
  }
  function day(d) { var t = ts(d); if (!t) return ''; var x = new Date(t); return x.getDate() + '/' + (x.getMonth() + 1) + (x.getFullYear() !== new Date().getFullYear() ? '/' + x.getFullYear() : ''); }
  function ago(d) { var t = ts(d); if (!t) return ''; var n = Math.floor((Date.now() - t) / DAY); return n <= 0 ? 'اليوم' : n === 1 ? 'مبارح' : 'من ' + n + ' يوم'; }
  function money(r) { if (!r.amount) return ''; return r.cur === 'EUR' ? r.amount.toFixed(2) + '€' : r.cur === 'SYP' ? Math.round(r.amount).toLocaleString('en') + ' ل.س' : r.amount.toFixed(2) + '$'; }
  var BTN = 'border:1px solid #cbd5e1;background:#fff;color:#0f172a;border-radius:10px;padding:6px 10px;font:inherit;font-size:12px;font-weight:800;cursor:pointer';

  function card(r) {
    var t = TPL[r.route];
    return '<div data-pc-row="' + esc(r.key) + '" style="background:#fff;border:1px solid ' + (r.act ? '#fca5a5' : '#e2e8f0') + ';border-radius:14px;padding:10px 12px;min-width:0">' +
      '<div style="display:flex;gap:8px;align-items:flex-start;min-width:0"><span style="font-size:18px">' + t.icon + '</span>' +
      '<div style="flex:1;min-width:0"><b style="font-size:14px;word-break:break-word">' + esc(r.title) + '</b>' +
      '<div style="font-size:11.5px;color:#64748b;font-weight:700;word-break:break-word"><span dir="ltr">' + esc(r.ref) + '</span> · ' + esc(t.name) + (r.inside && r.kind === 'parcel' ? ' · ضمن ' + esc(r.inside) : '') + (r.parts ? ' · ' + r.parts + ' قطع' : '') + '</div></div>' +
      '<div style="text-align:left;flex-shrink:0"><b dir="ltr" style="font-size:14px">' + esc(money(r)) + '</b>' + (r.eur && r.cur !== 'EUR' ? '<div dir="ltr" style="font-size:11px;color:#64748b">' + r.eur.toFixed(2) + '€</div>' : '') + '</div></div>' +
      '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px;font-size:11.5px;font-weight:800">' +
        '<span data-pc-loc style="border-radius:99px;padding:2px 8px;background:' + (r.done ? '#dcfce7' : r.cancelled ? '#f1f5f9' : '#eef2ff') + ';color:' + (r.done ? '#166534' : '#1e293b') + '">' + LOC[r.loc][0] + ' ' + esc(r.axes.loc) + '</span>' +
        '<span style="border-radius:99px;padding:2px 8px;background:#f8fafc;color:#475569">📥 ' + esc(r.axes.recv) + '</span>' +
        (r.from || r.to ? '<span style="color:#475569">' + esc(r.from || '؟') + ' ⇐ ' + esc(r.to || '؟') + '</span>' : '') + '</div>' +
      bar(r.so || { route: r.route, idx: r.stage, steps: r.steps, short: TPL[r.route].short, label: r.steps[r.stage], done: r.done, dates: [] }, { noNext: true }) +
      (r.where ? '<div style="font-size:12px;color:#334155;margin-top:5px;word-break:break-word">' + esc(r.where) + '</div>' : '') +
      (r.flags.length && !r.done ? '<div data-pc-flags style="display:flex;gap:4px;flex-wrap:wrap;margin-top:5px">' + r.flags.map(function (f) { return '<span style="background:#fee2e2;color:#991b1b;border-radius:8px;padding:2px 7px;font-size:11.5px;font-weight:900">⚠️ ' + esc(f) + '</span>'; }).join('') + '</div>' : '') +
      '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-top:7px;font-size:12px;color:#475569">' +
        (r.carrier ? '<b>' + esc(r.carrier) + '</b>' : '') + (r.tracking ? '<span dir="ltr" style="font-family:monospace;font-weight:800;word-break:break-all">' + esc(r.tracking) + '</span><button data-pc-copy="' + esc(r.tracking) + '" style="' + BTN + ';padding:3px 7px">📋</button>' : '') +
        '<span style="flex:1"></span><span>' + esc(r.done ? 'استُلمت ' + day(r.doneAt) : ago(r.at)) + (r.eta && !r.done ? ' · متوقّع ' + day(r.eta) : '') + '</span></div>' +
      '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:7px"><button data-pc-hist="' + esc(r.key) + '" style="' + BTN + '">📜 السجل</button><button data-pc-open="' + esc(r.key) + '" style="' + BTN + '">↗️ افتح</button></div>' +
      '<div data-pc-histbox="' + esc(r.key) + '" hidden></div></div>';
  }
  function histHtml(r) {
    if (!r.hist.length) return '<div style="font-size:12px;color:#64748b;margin-top:6px">ما في أحداث مسجّلة.</div>';
    return '<ol data-pc-timeline style="list-style:none;margin:8px 0 0;padding:0 10px 0 0;border-right:2px solid #e2e8f0">' + r.hist.map(function (h, i) {
      return '<li style="position:relative;padding:0 10px 7px 0;font-size:12px"><span style="position:absolute;right:-17px;top:3px;width:10px;height:10px;border-radius:9px;background:' + (i === 0 ? '#D5001C' : '#94a3b8') + '"></span>' +
        '<b>' + esc(h.t) + '</b><div style="color:#64748b;font-size:11px">' + esc(day(h.at)) + ' · ' + esc(h.src) + '</div></li>';
    }).join('') + '</ol>';
  }
  function stmtHtml(sm) {
    function cell(v, f, txt) { return v ? '<button data-pc-stmt=\'' + esc(JSON.stringify(f)) + '\' style="border:0;background:none;color:#1d4ed8;font:inherit;font-weight:900;text-decoration:underline;cursor:pointer;padding:0">' + esc(txt == null ? v : txt) + '</button>' : '<span style="color:#cbd5e1">—</span>'; }
    function table(title, list, field) {
      return '<div style="margin-bottom:12px"><b style="font-size:13.5px">' + title + '</b><div style="overflow-x:auto;margin-top:5px"><table data-pc-stmt-table style="width:100%;border-collapse:collapse;font-size:12px;min-width:520px">' +
        '<tr style="background:#f1f5f9;text-align:right">' + ['', 'مفتوحة', 'لازم تتصرّف', 'متأخّرة', 'بالطريق $', 'بالطريق €', 'استُلمت (٣٠ يوم)'].map(function (h) { return '<th style="padding:6px;font-weight:900">' + h + '</th>'; }).join('') + '</tr>' +
        list.map(function (x) {
          var b = {}; b[field] = x.key;
          return '<tr style="border-top:1px solid #e2e8f0"><td style="padding:6px;font-weight:800">' + esc(x.name) + '</td>' +
            '<td style="padding:6px">' + cell(x.open, Object.assign({ metric: 'open' }, b)) + '</td><td style="padding:6px">' + cell(x.act, Object.assign({ metric: 'act' }, b)) + '</td>' +
            '<td style="padding:6px">' + cell(x.late, Object.assign({ metric: 'late' }, b)) + '</td><td style="padding:6px" dir="ltr">' + cell(x.usd, Object.assign({ metric: 'open' }, b), x.usd.toFixed(2) + '$') + '</td>' +
            '<td style="padding:6px" dir="ltr">' + cell(x.eur, Object.assign({ metric: 'open' }, b), x.eur.toFixed(2) + '€') + '</td><td style="padding:6px">' + cell(x.done30, Object.assign({ tab: 'done' }, b)) + '</td></tr>';
        }).join('') + '</table></div></div>';
    }
    var t = sm.total;
    return '<div data-pc-stmt-view>' +
      '<div style="font-size:12px;color:#475569;margin-bottom:8px">كشف الشحن الجاي لعنا — <b>كبوس على أيّ رقم</b> بيبيّنلك الحركات اللي جاي منها. الدولار لحاله واليورو لحاله (قطع أوروبا اللي جوّا فاتورة تجميع محسوبة بالفاتورة بس). الفلوس والدفعات: «📒 الآجلة» و«🏭 الموردون».</div>' +
      '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px">' +
        [['مفتوحة', t.open], ['لازم تتصرّف', t.act], ['متأخّرة', t.late]].map(function (x) { return '<div style="flex:1;min-width:90px;background:#f8fafc;border-radius:12px;padding:8px;text-align:center"><b style="font-size:18px">' + x[1] + '</b><div style="font-size:11.5px;color:#64748b;font-weight:800">' + x[0] + '</div></div>'; }).join('') +
        '<div style="flex:1;min-width:120px;background:#f0fdf4;border-radius:12px;padding:8px;text-align:center"><b dir="ltr" style="font-size:16px">' + t.usd.toFixed(2) + '$</b>' + (t.eur ? '<div dir="ltr" style="font-size:12px;font-weight:800">' + t.eur.toFixed(2) + '€</div>' : '') + '<div style="font-size:11.5px;color:#64748b;font-weight:800">قيمة البضاعة بالطريق</div></div></div>' +
      table('حسب المسار', sm.byRoute, 'route') + table('حسب شركة الشحن', sm.byCarrier, 'carrier') + '</div>';
  }

  function open(o) {
    o = o || {};
    var prev = document.querySelector('[data-pcenter]'); if (prev) prev.remove();
    var w = document.createElement('div'); w.setAttribute('data-pcenter', ''); w.setAttribute('data-gmt-modal', '');
    GMTUI.cover(w,'z-index:9500;background:rgba(15,23,42,.45);display:flex;justify-content:center;align-items:stretch;direction:rtl');
    w.innerHTML = '<div style="background:#f8fafc;width:100%;max-width:980px;height:100%;overflow:auto;padding:12px;box-sizing:border-box;font-family:inherit"><div data-pc-box style="min-width:0"></div></div>';
    document.body.appendChild(w);
    var box = w.querySelector('[data-pc-box]'), ROWS = [], st = { tab: 'all', view: 'list', q: '' }, loading = true, err = '';
    function close() { w.remove(); }
    function paint() {
      var c = counts(ROWS), list = filter(ROWS, st), chips = [];
      if (st.loc) chips.push(['loc', LOC[st.loc][1]]); if (st.route) chips.push(['route', TPL[st.route].name]); if (st.carrier != null) chips.push(['carrier', 'الشركة: ' + (st.carrier === '—' ? 'بلا شركة' : st.carrier)]);
      if (st.metric) chips.push(['metric', { late: 'متأخّرة', act: 'لازم تتصرّف', open: 'مفتوحة' }[st.metric]]);
      box.innerHTML =
        '<div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-bottom:8px"><div style="flex:1;min-width:150px"><div style="font-weight:900;font-size:16px">🧭 وين صارت؟ — كلّ شي جاي لعنا</div><div style="font-size:11.5px;color:#64748b;font-weight:700">فوري · صين · أوروبا · قطع أوروبا · وارد — قراءة بس، والتعديل من أداة كلّ سجلّ</div></div>' +
          '<button data-pc-view="list" style="' + BTN + (st.view === 'list' ? ';background:#0f172a;color:#fff' : '') + '">📋 القائمة</button><button data-pc-view="stmt" style="' + BTN + (st.view === 'stmt' ? ';background:#0f172a;color:#fff' : '') + '">📊 الكشف</button>' +
          '<button data-pc-reload style="' + BTN + '">🔄</button><button data-pc-x style="' + BTN + '">✕</button></div>' +
        (err ? '<div style="background:#fee2e2;color:#991b1b;border-radius:10px;padding:8px;font-size:12.5px;font-weight:800;margin-bottom:8px">تعذّر التحميل: ' + esc(err) + '</div>' : '') +
        '<div data-pc-tiles style="display:grid;grid-template-columns:repeat(auto-fit,minmax(118px,1fr));gap:6px;margin-bottom:8px">' + ['supplier', 'abroad', 'syria', 'branch', 'done'].map(function (k) {
          var on = st.loc === k;
          return '<button data-pc-tile="' + k + '" style="border:1px solid ' + (on ? '#0f172a' : '#e2e8f0') + ';background:' + (on ? '#0f172a' : k === 'branch' && c.loc[k] ? '#fff1f2' : '#fff') + ';color:' + (on ? '#fff' : '#0f172a') + ';border-radius:12px;padding:8px 6px;font:inherit;cursor:pointer;text-align:center">' +
            '<div style="font-size:19px;font-weight:900">' + LOC[k][0] + ' ' + c.loc[k] + '</div><div style="font-size:11px;font-weight:800;opacity:.8">' + esc(LOC[k][1]) + (k === 'done' ? ' (٣٠ يوم)' : '') + '</div></button>';
        }).join('') + '</div>' +
        (st.view === 'stmt' ? stmtHtml(statement(ROWS)) :
          '<input data-pc-q type="search" value="' + esc(st.q) + '" placeholder="🔍 رقم الفاتورة · رقم التتبّع · المورّد أو المرسل · اسم القطعة" style="width:100%;box-sizing:border-box;border:1px solid #cbd5e1;border-radius:12px;padding:9px 11px;font:inherit;font-size:13px;margin-bottom:8px">' +
          '<div data-pc-tabs style="display:flex;gap:4px;flex-wrap:wrap;margin-bottom:8px">' + TABS.map(function (t) {
            var on = st.tab === t[0] && !st.q;
            return '<button data-pc-tab="' + t[0] + '" style="border:0;border-radius:999px;padding:6px 11px;font:inherit;font-size:12px;font-weight:900;cursor:pointer;background:' + (on ? '#0f172a' : '#e2e8f0') + ';color:' + (on ? '#fff' : '#0f172a') + '">' + t[1] + ' <span data-pc-count="' + t[0] + '" style="opacity:.75">' + c.tab[t[0]] + '</span></button>';
          }).join('') + '</div>' +
          (chips.length ? '<div style="display:flex;gap:5px;flex-wrap:wrap;margin-bottom:8px">' + chips.map(function (x) { return '<button data-pc-unchip="' + x[0] + '" style="' + BTN + ';background:#eef2ff;border-color:#c7d2fe">' + esc(x[1]) + ' ✕</button>'; }).join('') + '</div>' : '') +
          (loading ? '<div style="text-align:center;color:#64748b;padding:20px;font-weight:800">⏳ عم حمّل…</div>' :
            list.length ? '<div data-pc-list data-gmt-list data-gmt-title="وين صارت" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,420px),1fr));gap:8px">' + list.map(card).join('') + '</div>'
              : '<div data-pc-empty style="text-align:center;color:#64748b;padding:20px;font-weight:800">' + (st.q ? 'ما لقيت شي بهالبحث' : 'ما في شي هون 👌') + '</div>'));
      var qi = box.querySelector('[data-pc-q]'); if (qi && st._focus) { qi.focus(); qi.setSelectionRange(qi.value.length, qi.value.length); st._focus = false; }
    }
    async function reload() {
      loading = true; err = ''; paint();
      try { ROWS = build(await load()); } catch (e) { err = (e && e.message) || 'خطأ'; ROWS = []; }
      loading = false; paint();
    }
    box.addEventListener('input', function (e) { if (e.target.matches('[data-pc-q]')) { st.q = e.target.value; st._focus = true; paint(); } });
    box.addEventListener('click', function (e) {
      var t = e.target, b;
      if (t.closest('[data-pc-x]')) return close();
      if (t.closest('[data-pc-reload]')) return reload();
      if ((b = t.closest('[data-pc-view]'))) { st.view = b.getAttribute('data-pc-view'); return paint(); }
      if ((b = t.closest('[data-pc-tile]'))) { var k = b.getAttribute('data-pc-tile'); st.loc = st.loc === k ? null : k; st.view = 'list'; st.q = ''; if (k === 'done') st.tab = st.loc ? 'done' : 'all'; else if (st.tab === 'done') st.tab = 'all'; return paint(); }
      if ((b = t.closest('[data-pc-tab]'))) { st.tab = b.getAttribute('data-pc-tab'); st.q = ''; return paint(); }
      if ((b = t.closest('[data-pc-unchip]'))) { st[b.getAttribute('data-pc-unchip')] = null; return paint(); }
      if ((b = t.closest('[data-pc-stmt]'))) {
        var f = {}; try { f = JSON.parse(b.getAttribute('data-pc-stmt')); } catch (_) {}
        st.view = 'list'; st.q = ''; st.loc = null; st.route = f.route || null; st.carrier = f.carrier != null ? f.carrier : null; st.metric = f.metric || null; st.tab = f.tab || 'all';
        return paint();
      }
      if ((b = t.closest('[data-pc-copy]'))) { var v = b.getAttribute('data-pc-copy'); try { navigator.clipboard.writeText(v); if (g.toast) g.toast('📋 انسخ ' + v, 'ok'); } catch (_) {} return; }
      if ((b = t.closest('[data-pc-hist]'))) {
        var key = b.getAttribute('data-pc-hist'), hb = box.querySelector('[data-pc-histbox="' + key.replace(/"/g, '') + '"]'), r = ROWS.find(function (x) { return x.key === key; });
        if (hb && r) { if (hb.hidden) { hb.innerHTML = histHtml(r); hb.hidden = false; } else hb.hidden = true; } return;
      }
      if ((b = t.closest('[data-pc-open]'))) {
        var r2_ = ROWS.find(function (x) { return x.key === b.getAttribute('data-pc-open'); }); if (!r2_) return;
        if (r2_.kind === 'invoice') { close(); if (o.onOpenInv) o.onOpenInv(r2_.src.id); }
        else if (r2_.kind === 'parcel') { close(); if (o.onEu) o.onEu(r2_.src.id); }
        else location.href = 'orders.html?inbound=1';   /* الوارد من شخص بيندار من «📥 لازم نستلمها» بالأوردرات */
      }
    });
    paint(); reload();
    return { close: close, reload: reload, state: st, rows: function () { return ROWS; } };
  }

  g.GMTPCenter = { TPL: TPL, LOC: LOC, TABS: TABS, SHIP_LBL: SHIP_LBL, SHIP_IDX: SHIP_IDX, stageOf: stageOf, shipsFor: shipsFor, bar: bar, build: build, filter: filter, counts: counts, statement: statement, open: open };
  if (typeof module !== 'undefined' && module.exports) module.exports = g.GMTPCenter;
})(typeof window !== 'undefined' ? window : globalThis);
