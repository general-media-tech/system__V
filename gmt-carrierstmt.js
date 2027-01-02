/* ═════════════════════════════════════════════════════════════════════
   gmt-carrierstmt.js — كشف شركات الشحن (TASK-B0554 · المالك seq B1041 «ملفّ الأوردرات ناقصه كتير: مرتجعات والكشوفات والأجور»
   · طابور Q3 «تحديث شامل للأوردرات» · seq B1089)
   «شو عند الشركة إلنا؟» — لكلّ شركة وفترة: شُحن · بالطريق · وصل وبانتظار التحصيل (مالنا عندهم) · تمّ التحصيل · مرتجعات وأجورها · أجور الشحن.
   قراءة فقط: ما بيغيّر أوردر ولا بيلمس مال.

   GMTCarrierStmt.build(orders, { company, from, to }) ⇒ { companies:[{ name, n, amount, transit, awaiting, collected, returned, retFees, fees, rows }], totals }  (صافٍ)
   GMTCarrierStmt.feeOf(order) ⇒ أجور الشحن المكتوبة بالملاحظات (بلا عمود — كما يحفظها orders.html)
   GMTCarrierStmt.open(orders)
   ═════════════════════════════════════════════════════════════════════ */
(function (g) {
  'use strict';
  if (g.GMTCarrierStmt) return;
  var r2 = function (n) { return Math.round((Number(n) || 0) * 100) / 100; };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var TRANSIT = { shipped: 1, arrived: 1, got: 1 };
  function amountOf(o) { var c = o.collect_amount; return r2(c != null && c !== '' ? c : o.price); }
  /* «أجور شحن مضافة على …: $3» أو «أجور شحن ضمن الإجمالي: $3» */
  function feeOf(o) { var m = String(o.notes || '').match(/أجور شحن[^$\n]*\$\s*([\d.]+)/); return m ? r2(m[1]) : 0; }
  function retInfo(o) { var ri = o.return_info; if (typeof ri === 'string') { try { ri = JSON.parse(ri); } catch (_) { ri = null; } } return ri || null; }
  function retFeesOf(o) {
    var ri = retInfo(o); if (!ri) return 0;
    var one = function (x) { return x ? (Number(x.total) || (Number(x.ship_out) || 0) + (Number(x.ship_back) || 0)) : 0; };
    return r2(one(ri) + (Array.isArray(ri.history) ? ri.history.reduce(function (s, x) { return s + one(x); }, 0) : 0));
  }
  function bucket(o) {
    var ri = retInfo(o);
    if (o.status === 'returned' || (ri && ri.stage && !ri.closed_at && o.status !== 'completed')) return 'returned';
    if (TRANSIT[o.status]) return 'transit';
    if (o.status === 'delivered') return 'awaiting';
    if (o.status === 'completed') return 'collected';
    return 'other';
  }
  var BL = { transit: '🚚 بالطريق', awaiting: '💰 وصل — بانتظار التحصيل', collected: '✅ تمّ التحصيل', returned: '↩️ مرتجع', other: 'قبل الشحن' };
  function build(orders, opt) {
    opt = opt || {};
    var from = opt.from ? new Date(opt.from).getTime() : -Infinity, to = opt.to ? new Date(opt.to).getTime() : Infinity, C = {};
    (orders || []).forEach(function (o) {
      if (!o || o.is_deleted || !o.shipping_company) return;
      if (opt.company && o.shipping_company !== opt.company) return;
      var t = new Date(o.shipped_at || o.created_at || 0).getTime(); if (!(t >= from && t <= to)) return;
      var b = bucket(o); if (b === 'other') return;
      var c = C[o.shipping_company] || (C[o.shipping_company] = { name: o.shipping_company, n: 0, amount: 0, transit: 0, awaiting: 0, collected: 0, returned: 0, retFees: 0, fees: 0, rows: [] });
      var a = amountOf(o), f = feeOf(o), rf = retFeesOf(o);
      c.n++; c.amount = r2(c.amount + a); c.fees = r2(c.fees + f); c.retFees = r2(c.retFees + rf);
      if (b === 'transit') c.transit = r2(c.transit + a); else if (b === 'awaiting') c.awaiting = r2(c.awaiting + a); else if (b === 'collected') c.collected = r2(c.collected + a); else c.returned++;
      c.rows.push({ id: o.id, serial: o.serial_code || o.order_number || ('#' + o.id), name: o.name || '', tracking: o.tracking_number || '', at: String(o.shipped_at || o.created_at || '').slice(0, 10), amount: a, fee: f, retFee: rf, bucket: b });
    });
    var companies = Object.keys(C).map(function (k) { var c = C[k]; c.rows.sort(function (a, b) { return String(b.at || '').localeCompare(a.at || ''); }); /* (SH-D16c) الأحدث فوق */ return c; }).sort(function (a, b) { return b.awaiting - a.awaiting || b.amount - a.amount; });
    var totals = companies.reduce(function (t, c) { ['n', 'amount', 'transit', 'awaiting', 'collected', 'returned', 'retFees', 'fees'].forEach(function (k) { t[k] = r2((t[k] || 0) + c[k]); }); return t; }, {});
    return { companies: companies, totals: totals };
  }
  function csv(c) {
    /* (ORD-D02 · seq A1149 «كشفي») «المستلَم فعلاً» و«الباقي عندهم» لكلّ سطر — لتطابقه مع كشف الشركة سطر بسطر */
    var head = ['الأوردر', 'الزبون', 'رقم التتبّع', 'تاريخ الشحن', 'المبلغ $', 'المستلَم فعلاً $', 'الباقي عندهم $', 'الزيادة (احتياط مرتجعات) $', 'أجور المرتجع $', 'الحالة'];
    var tot = c.rows.reduce(function (t, r) { t[0] = r2(t[0] + r.amount); t[1] = r2(t[1] + recvOf(r)); t[2] = r2(t[2] + dueOf(r)); return t; }, [0, 0, 0]);
    return '﻿' + [head.join(',')].concat(c.rows.map(function (r) { return [r.serial, r.name, r.tracking, r.at, r.amount, recvOf(r), dueOf(r), r.fee, r.retFee, BL[r.bucket]].map(function (v) { v = String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(','); })).concat([['المجموع', '', '', '', tot[0], tot[1], tot[2], '', '', ''].join(',')]).join('\n');
  }
  /* المستلَم = اللي وصلنا (تمّ التحصيل) · الباقي عندهم = بالطريق أو وصل وبانتظار التحصيل · المرتجع ما إله مبلغ عندهم */
  function recvOf(r) { return r.bucket === 'collected' ? r.amount : 0; }
  function dueOf(r) { return (r.bucket === 'transit' || r.bucket === 'awaiting') ? r.amount : 0; }
  function period(k) {
    var d = new Date(), y = d.getFullYear(), m = d.getMonth();
    if (k === 'this') return { from: new Date(y, m, 1).toISOString(), to: null };
    if (k === 'last') return { from: new Date(y, m - 1, 1).toISOString(), to: new Date(y, m, 1, 0, 0, -1).toISOString() };
    return { from: null, to: null };
  }
  /* (PRT-Y05 · seq 3129) نفس الكشف على طابعة الفواتير الصغيرة: اللي وصل وناطرين مصاريه أوّل، بعدين بالطريق. المقبوض والمرتجع بالمجموع بس */
  async function slip(c) {
    if (!g.GMTStockSlip) await new Promise(function (ok) { var s = document.createElement('script'); s.src = 'gmt-stock-slip.js?v=20261215b3061'; s.onload = s.onerror = ok; document.head.appendChild(s); });
    if (!g.GMTStockSlip) { if (g.showToast) g.showToast('ما تحمّلت شاشة الطباعة — تأكّد من النت وجرّب', 'err'); return; }
    var m = function (v) { return '$' + r2(v).toFixed(2); }, L = [];
    [['awaiting', 'وصلت — بانتظار التحصيل'], ['transit', 'في الطريق']].forEach(function (k) { c.rows.filter(function (r) { return r.bucket === k[0]; }).forEach(function (r) { L.push({ name: r.name || '—', barcode: [r.serial, r.tracking].filter(Boolean).join(' · '), note: r.at, big: m(r.amount), group: k[1] }); }); });
    if (!L.length) { if (g.showToast) g.showToast('ما في شي عند ' + c.name + ' هلّق', 'info'); return; }
    return g.GMTStockSlip.open({ title: 'كشف شركة الشحن', list: true, info: [['الشركة', c.name], ['التاريخ', new Date().toLocaleDateString('ar-SY')]], items: L, sum: ['بانتظار التحصيل: ' + m(c.awaiting), 'في الطريق: ' + m(c.transit), 'تمّ تحصيله: ' + m(c.collected) + (c.returned ? ' · مرتجع: ' + c.returned : '')], sign: [] });
  }
  function open(orders) {
    var st = { company: '', per: 'all' }, old = document.getElementById('gmt-carrier'); if (old) { if (old._gmtClose) old._gmtClose(); else old.remove(); }
var _gmtM_SH_D04i_6 = GMTModal.open({ bare: true, dismissible: false, id: 'gmt-carrier' });
    var w = _gmtM_SH_D04i_6.el; w.id = 'gmt-carrier'; w.setAttribute('data-keep-fab', '1');
    /* GMTModal supplies the overlay wrapper. */
    w.setAttribute('data-gmt-modal', '');   /* زرّ رجوع الهاتف بيسكّرها (الملحق «ح» ١ · seq B1117) */
    
    var all = build(orders, {}).companies.map(function (c) { return c.name; });
    function paint() {
      var p = period(st.per), R = build(orders, { company: st.company, from: p.from, to: p.to }), T = R.totals;
      var card = function (k, v, col) { return '<div style="flex:1;min-width:120px;background:#f8fafc;border-radius:12px;padding:7px 10px"><div style="font-size:11px;color:#64748b;font-weight:800">' + k + '</div><b dir="ltr" style="font-size:15px;' + (col ? 'color:' + col : '') + '">' + v + '</b></div>'; };
      var chip = function (attr, val, label, on) { return '<button type="button" ' + attr + '="' + esc(val) + '" style="border:1.5px solid ' + (on ? '#0f1219' : '#e5e7eb') + ';background:' + (on ? '#0f1219' : '#fff') + ';color:' + (on ? '#fff' : '#0f1219') + ';border-radius:99px;padding:5px 11px;font:inherit;font-size:12px;font-weight:800;cursor:pointer">' + esc(label) + '</button>'; };
      _gmtM_SH_D04i_6.body.innerHTML = '<div style="background:#fff;border-radius:18px;width:100%;max-width:900px;padding:14px">' +
        '<div style="display:flex;align-items:center;gap:8px"><b style="flex:1;font-size:16px">📑 كشف شركات الشحن</b><button type="button" data-cs-x style="border:1.5px solid #e5e7eb;background:#fff;border-radius:9px;padding:5px 10px;font:inherit;font-weight:800;cursor:pointer">✕</button></div>' +
        '<div style="font-size:12px;color:#64748b;margin:2px 0 8px">«شو عند الشركة إلنا؟» — قراءة فقط، ما بيغيّر شي. قارنه بكشف الشركة · <b>اضغط أيّ سطر بيفتحلك الأوردر</b>.</div>' +
        '<div style="display:flex;gap:6px;flex-wrap:wrap">' + chip('data-cs-co', '', 'كلّ الشركات', !st.company) + all.map(function (n) { return chip('data-cs-co', n, n, st.company === n); }).join('') + '</div>' +
        '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px">' + [['all', 'الكلّ'], ['this', 'هالشهر'], ['last', 'الشهر الماضي']].map(function (x) { return chip('data-cs-per', x[0], x[1], st.per === x[0]); }).join('') + '</div>' +
        '<div data-cs-stats style="display:flex;gap:6px;flex-wrap:wrap;margin:8px 0">' + [['الشركات', R.companies.length], ['الأوردرات', T.n || 0], ['بانتظار التحصيل', R.companies.filter(function (c) { return c.awaiting > 0; }).length]].map(function (x) { return '<div style="flex:1;min-width:130px;background:#f8fafc;border:1px solid #e5e7eb;border-radius:12px;padding:7px 10px"><div style="font-size:11px;color:#64748b;font-weight:800">' + x[0] + '</div><b dir="ltr" style="font-size:18px;font-weight:900">' + x[1] + '</b></div>'; }).join('') + '</div>' + /* (SH-D16d) */
        '<div style="display:flex;gap:6px;flex-wrap:wrap;margin:10px 0">' + card('💰 عند الشركة إلنا (وصل — بانتظار التحصيل)', (T.awaiting || 0).toFixed(2) + '$', '#b45309') + card('🚚 بالطريق', (T.transit || 0).toFixed(2) + '$') + card('✅ تمّ التحصيل', (T.collected || 0).toFixed(2) + '$', '#15803d') +
          card('↩️ مرتجعات · أجورها', (T.returned || 0) + ' · ' + (T.retFees || 0).toFixed(2) + '$', '#b91c1c') + card('🛡️ زيادة احتياط المرتجعات', (T.fees || 0).toFixed(2) + '$') + card('📦 أوردرات', (T.n || 0) + ' · ' + (T.amount || 0).toFixed(2) + '$') + '</div>' +
        (R.companies.length ? R.companies.map(function (c) {
          return '<div style="border:1px solid #e5e7eb;border-radius:14px;padding:10px;margin-top:8px"><div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap"><b style="flex:1;font-size:14.5px">🚚 ' + esc(c.name) + '</b>' +
            '<span style="font-size:12px;font-weight:800;color:#b45309">عندهم إلنا ' + c.awaiting.toFixed(2) + '$</span><button type="button" data-cs-print="' + esc(c.name) + '" style="border:1.5px solid #e5e7eb;background:#fff;border-radius:9px;padding:4px 9px;font:inherit;font-size:12px;font-weight:800;cursor:pointer">🖨️</button><button type="button" data-cs-slip="' + esc(c.name) + '" title="الكشف ورقة صغيرة على طابعة الفواتير" style="border:1.5px solid #e5e7eb;background:#fff;border-radius:9px;padding:4px 9px;font:inherit;font-size:12px;font-weight:800;cursor:pointer">🧾</button><button type="button" data-cs-csv="' + esc(c.name) + '" style="border:1.5px solid #e5e7eb;background:#fff;border-radius:9px;padding:4px 9px;font:inherit;font-size:12px;font-weight:800;cursor:pointer">⬇️ Excel</button></div>' +
            '<div style="font-size:12px;color:#475569;margin-top:2px">' + c.n + ' أوردر · المستلَم فعلاً ' + c.collected.toFixed(2) + '$ · الباقي عندهم ' + r2(c.transit + c.awaiting).toFixed(2) + '$ (بالطريق ' + c.transit.toFixed(2) + '$) · مرتجع ' + c.returned + ' (أجور ' + c.retFees.toFixed(2) + '$) · زيادة احتياط ' + c.fees.toFixed(2) + '$</div>' +
            '<div style="max-height:260px;overflow:auto;margin-top:6px"><table data-gmt-noprint data-gmt-nocsv style="width:100%;border-collapse:collapse;font-size:12px"><tr style="background:#f1f5f9"><th style="padding:4px;text-align:right">الأوردر</th><th style="text-align:right">الزبون</th><th>الشحن</th><th>المبلغ</th><th>الحالة</th></tr>' +
            c.rows.map(function (r) { return '<tr data-cs-row="' + esc(r.id) + '" title="افتح الأوردر" style="border-bottom:1px solid #f1f5f9;cursor:pointer"><td style="padding:4px" dir="ltr">' + esc(r.serial) + '</td><td>' + esc(r.name) + '</td><td style="text-align:center">' + esc(r.at) + '</td><td style="text-align:center">' + r.amount.toFixed(2) + (r.fee ? ' <span style="color:#64748b">(+' + r.fee + ')</span>' : '') + '</td><td style="text-align:center">' + BL[r.bucket] + '</td></tr>'; }).join('') + '</table></div></div>';
        }).join('') : '<div style="text-align:center;color:#64748b;padding:18px">ما في أوردرات مشحونة بهالفترة.</div>') + '</div>';
      w._R = R;
    }
    w.addEventListener('click', function (e) {
      if (e.target === w || e.target.closest('[data-cs-x]')) { _gmtM_SH_D04i_6.close(); return; }
      var b;
      /* (ORD-S2 · seq B1267 «كلّ رقم بالكشف بينضغط» متل سات · نُفّذ B1275) السطر ⇐ بطاقة الأوردر نفسها */
      if ((b = e.target.closest('[data-cs-row]'))) { var oid = b.getAttribute('data-cs-row'); _gmtM_SH_D04i_6.close();
        if (typeof g.gmtFocusOrder === 'function') g.gmtFocusOrder(oid); else location.href = 'orders.html?order=' + encodeURIComponent(oid); return; }
      if ((b = e.target.closest('[data-cs-co]'))) { st.company = b.getAttribute('data-cs-co'); paint(); return; }
      if ((b = e.target.closest('[data-cs-per]'))) { st.per = b.getAttribute('data-cs-per'); paint(); return; }
      var co = function (attr) { var n = b.getAttribute(attr); return (w._R.companies || []).find(function (c) { return c.name === n; }); };
      if ((b = e.target.closest('[data-cs-csv]'))) { var c = co('data-cs-csv'); if (!c) return; var bl = new Blob([csv(c)], { type: 'text/csv;charset=utf-8' }), a = document.createElement('a'); a.href = URL.createObjectURL(bl); a.download = 'كشف-' + c.name + '-' + new Date().toISOString().slice(0, 10) + '.csv'; document.body.appendChild(a); a.click(); a.remove(); return; }
      if ((b = e.target.closest('[data-cs-slip]'))) { var c3 = co('data-cs-slip'); if (c3) slip(c3); return; }
      if ((b = e.target.closest('[data-cs-print]'))) { var c2 = co('data-cs-print'); if (!c2) return;
        if (!window.GMTPrintOpen) { if (typeof window.showToast === 'function') window.showToast('مكوّن الطباعة ما انحمّل — حدّث الصفحة', 'err'); return; }
        window.GMTPrintOpen('<!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8"><title>كشف ' + esc(c2.name) + '</title><style>body{font-family:Tahoma,sans-serif;padding:18px}table{width:100%;border-collapse:collapse;font-size:12px}td,th{border:1px solid #ddd;padding:5px}</style></head><body><h2>كشف شركة الشحن: ' + esc(c2.name) + '</h2><p>' + new Date().toLocaleDateString('ar-SY') + ' · ' + c2.n + ' أوردر · عندهم إلنا ' + c2.awaiting.toFixed(2) + '$ · بالطريق ' + c2.transit.toFixed(2) + '$ · تمّ التحصيل ' + c2.collected.toFixed(2) + '$ · مرتجع ' + c2.returned + '</p><table data-gmt-noprint data-gmt-nocsv><tr><th>الأوردر</th><th>الزبون</th><th>التتبّع</th><th>الشحن</th><th>المبلغ</th><th>المستلَم فعلاً</th><th>الباقي عندهم</th><th>أجور</th><th>الحالة</th></tr>' +
          c2.rows.map(function (r) { return '<tr><td>' + esc(r.serial) + '</td><td>' + esc(r.name) + '</td><td>' + esc(r.tracking) + '</td><td>' + esc(r.at) + '</td><td>' + r.amount.toFixed(2) + '</td><td>' + (recvOf(r) ? recvOf(r).toFixed(2) : '') + '</td><td>' + (dueOf(r) ? dueOf(r).toFixed(2) : '') + '</td><td>' + (r.fee || '') + '</td><td>' + BL[r.bucket] + '</td></tr>'; }).join('') + '</table></body></html>'); return; }   /* (PRT-D01d) بينطر الخطوط، وإذا انمنعت النافذة بيقول */
    });
    paint();
    return w;
  }
  /* (ACC-D13 · seq A1224 · A1232) «الزيادة» عالأوردر = احتياط مرتجعات (ما منعدفع أجار شحن): المحصَّل منها (أوردرات مكتملة) −
     خسائر المرتجعات (أجور المرتجع + المرتجع التالف — مصاريف غير ملغاة) = صافي الاحتياط · range {from,to} اختياري (ISO) */
  function reserve(orders, expenses, range) {
    range = range || {}; var from = range.from ? new Date(range.from).getTime() : -Infinity, to = range.to ? new Date(range.to).getTime() : Infinity;
    var inR = function (t) { t = new Date(t || 0).getTime(); return t >= from && t <= to; };
    var R = { extra: 0, nExtra: 0, losses: 0, nLoss: 0, net: 0 };
    (orders || []).forEach(function (o) { if (!o || o.is_deleted || o.status !== 'completed') return; var f = feeOf(o); if (!(f > 0) || !inR(o.delivered_at || o.shipped_at || o.created_at)) return; R.extra = r2(R.extra + f); R.nExtra++; });
    (expenses || []).forEach(function (e) {
      if (!e || e.voided) return; var k = String(e.kind || ''), c = String(e.category || '');
      if (!(k === 'مصاريف الأوردرات المرتجعة' || (k === 'خسائر' && /^مرتجع/.test(c)))) return;
      if (!inR(e.created_at)) return; var a = Number(e.amount) || 0; if (String(e.currency || 'usd').toLowerCase() === 'syp') { var fx = Number(e.exchange_rate) || ((window.GMTFx && GMTFx.rateFor) ? GMTFx.rateFor(e) : 0) || 0; a = fx > 0 ? a / fx : 0; }   /* (ACC-D14 · ج٥) */
      R.losses = r2(R.losses + a); R.nLoss++;
    });
    R.net = r2(R.extra - R.losses); return R;
  }
  g.GMTCarrierStmt = { recvOf: recvOf, dueOf: dueOf, reserve: reserve, build: build, amountOf: amountOf, feeOf: feeOf, retFeesOf: retFeesOf, bucket: bucket, csv: csv, open: open };
  if (typeof module !== 'undefined' && module.exports) module.exports = g.GMTCarrierStmt;
})(typeof window !== 'undefined' ? window : globalThis);
