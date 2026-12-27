/* ═══════════════════════════════════════════════════════════════════════════
   gmt-fx.js — سعر الصرف المركزي (ACC-D14 · طلب المالك seq 2056–2064: «سعر مركزي واحد تديره الإدارة»)
   • المصدر الوحيد: جدول gmt_fx_rates (آخر سعر «معتمد») عبر gmt_fx_current() — بدل الرقم الثابت 140 بالكود.
   • يضبط window.GMT_DEFAULT_RATE = السعر المعتمد (من الكاش فوراً، ثمّ من القاعدة) ⇒ كلّ الأماكن اللي كانت تقرأ 140
     صارت تقرأ السعر المركزي بلا تعديل عليها. البذرة = 140 ⇒ ما تغيّر ولا رقم لحدّ ما الأدمن يعتمد سعراً جديداً.
   • لوحة «💵 الليرة الآن» (أدمن): السعر المعتمد · الاقتراح المعلّق (خام ⇒ مقترح = تقريب لأعلى لأقرب ٥) ·
     اعتمد / اعتمد رقماً آخر / أبقِ الحالي · إدخال سعر السوق يدوياً · سجلّ الاعتماد. الكتابة فقط عبر دوالّ الخادم.
   • ما بيغيّر أيّ فاتورة أو قيد قديم: العمليات بتحفظ سعرها لحظة التأكيد (exchange_rate) متل قبل.
   ═══════════════════════════════════════════════════════════════════════════ */
(function (g) {
  'use strict';
  if (g.GMTFx) return;
  var doc = g.document, K = 'gmt_fx_rate_v1', MIN = 50, MAX = 1000, state = { rate: null, at: null, by: null, pending: null };
  function ok(n) { n = Number(n); return n >= MIN && n <= MAX ? n : null; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function apply(r, src) {
    r = ok(r); if (!r) return;
    var old = state.rate; state.rate = r; g.GMT_DEFAULT_RATE = r;
    if (old !== r) { try { doc.dispatchEvent(new CustomEvent('gmt-fx-change', { detail: { rate: r, old: old, src: src } })); } catch (_) {} }
  }
  /* ١) فوراً من الكاش (قبل سكربتات الصفحة) */
  try { var c = JSON.parse(localStorage.getItem(K) || 'null'); if (c && ok(c.rate)) { apply(c.rate, 'cache'); state.at = c.at; state.by = c.by; } } catch (_) {}

  function db() { var D = g.GMT_DB && g.GMT_DB.MAIN; return (D && D.url) ? D : null; }
  async function call(path, body) {
    var D = db(); if (!D) throw new Error('لا اتصال بالقاعدة');
    var r = await fetch(D.url + '/rest/v1/' + path, { method: body ? 'POST' : 'GET', headers: { apikey: D.key, Authorization: 'Bearer ' + D.key, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
    var t = await r.text(), j = null; try { j = t ? JSON.parse(t) : null; } catch (_) {}
    if (!r.ok) throw new Error((j && (j.message || j.hint)) || ('HTTP ' + r.status));
    return j;
  }
  /* ٢) من القاعدة */
  var okAt = 0, autoBusy = false;
  async function load() {
    var rows = await call('gmt_fx_rates?select=id,status,raw,raw_buy,raw_sell,proposed,approved,source,market,fetched_at,decided_by,decided_at&order=id.desc&limit=40');
    /* seq 2107: السعر اليدوي يبقى كما كتبه المالك (162 ما يصير 165) — الرفع لأقرب ٥ للمصدر الآلي بس؛ جبر القطع بوحدة الجبر منفصل */
    (rows || []).forEach(function (x) { if (x.source === 'manual' && x.raw != null) { x._dbProposed = x.proposed; x.proposed = Number(x.raw); } });
    state.rows = rows || []; state.move = moveOf(state.rows); okAt = Date.now();
    var a = (rows || []).filter(function (x) { return x.status === 'approved'; }).sort(function (x, y) { return String(y.decided_at).localeCompare(String(x.decided_at)) || y.id - x.id; })[0];
    state.pending = (rows || []).filter(function (x) { return x.status === 'proposed'; })[0] || null;
    state.manual = !!(a && a.source === 'manual');   /* (seq 2863) الآلي بيتطبّق لحاله، واليدوي بيضلّ لحتى «رجّعه آلي» */
    if (a && ok(a.approved)) {
      apply(Number(a.approved), 'db'); state.at = a.decided_at; state.by = a.decided_by;
      try { localStorage.setItem(K, JSON.stringify({ rate: Number(a.approved), at: a.decided_at, by: a.decided_by })); } catch (_) {}
    }
    loadUnits(); paintChip(); try { paintHome(); } catch (_) {} return state;
  }
  /* وحدات الجبر: الخاصّة بكلّ منتج (القليلة) + الافتراضية من إعدادات الصرف — كاش محلّي لأوّل رسم */
  var units = {}, defUnit = 50, KU = 'gmt_fx_units_v1';
  try { var cu = JSON.parse(localStorage.getItem(KU) || 'null'); if (cu) { units = cu.u || {}; defUnit = Number(cu.d) || 50; } } catch (_) {}
  var unitsP = null;
  function loadUnits() {
    if (unitsP) return unitsP;
    unitsP = (async function () {
      try {
        var r = await call('gmt_product_syp?select=product_id,unit&unit=not.is.null&limit=5000'), c = await cfg(), m = {};
        (r || []).forEach(function (x) { m[x.product_id] = Number(x.unit); });
        units = m; defUnit = [10, 50, 100].indexOf(Number(c.default_unit)) >= 0 ? Number(c.default_unit) : 50;
        try { localStorage.setItem(KU, JSON.stringify({ u: units, d: defUnit })); } catch (_) {}
        if (disp() === 'syp') { try { doc.dispatchEvent(new CustomEvent('gmt-fx-disp', { detail: { cur: 'syp' } })); } catch (_) {} }
      } catch (_) {}
    })();
    return unitsP;
  }
  /* سعر قطعة بالليرة = لأعلى(سعر$ × السعر ÷ الوحدة) × الوحدة · نفس معادلة gmt_fx_reprice بالقاعدة */
  function sypOf(usd, pid, rate) {
    usd = Number(usd) || 0; rate = Number(rate) || state.rate || g.GMT_DEFAULT_RATE || 140; if (usd <= 0) return 0;
    var u = units[pid] || defUnit || 50, v = Math.round(usd * rate * 1e6) / 1e6;
    return Math.ceil(v / u) * u;
  }
  /* سعر الإدارة المعتمد بتاريخ معيّن (لعلامة سعر الكاشير بالفواتير القديمة) */
  function rateAt(ts) {
    var t = String(ts || ''), a = (state.rows || []).filter(function (x) { return x.status === 'approved' && x.decided_at && String(x.decided_at) <= t; })
      .sort(function (x, y) { return String(y.decided_at).localeCompare(String(x.decided_at)); })[0];
    return a ? Number(a.approved) : null;
  }
  /* (ACC-D14 · ج٣/ج٥) سعر سطر بالليرة: سعره المحفوظ؛ إذا ما إله ⇒ سعر الإدارة المعتمد بتاريخه (مو الحيّ ولا الصفر) */
  function rateFor(line, rateKey) {
    line = line || {}; var x = Number(line[rateKey || 'exchange_rate']) || 0; if (x > 0) return x;
    return rateAt(line.created_at || line.at || line.date) || state.rate || g.GMT_DEFAULT_RATE || 140;
  }
  /* الحركة: من آخر قراءتين **خام** (مو المقرّبة) — صعود/نزول/استقرار */
  function moveOf(rows) {
    /* seq 2111: «سعر السوق» = قراءات الموقع الحقيقية فقط — الرقم اللي المالك كتبه يدوياً ما بيحلّ محلّ سعر السوق */
    var r = (rows || []).filter(function (x) { return x.raw != null && x.status !== 'error' && x.source !== 'manual'; });
    if (r.length < 2) return { dir: 0, last: r[0] ? Number(r[0].raw) : null, prev: null, pct: 0, at: r[0] ? r[0].fetched_at : null, city: r[0] ? (r[0].market || '') : '' };
    var a = Number(r[0].raw), b = Number(r[1].raw);
    return { dir: a > b ? 1 : a < b ? -1 : 0, last: a, prev: b, city: r[0].market || '', at: r[0].fetched_at, pct: b ? Math.round((a - b) / b * 10000) / 100 : 0 };
  }
  function autoOf(raw) { return Math.ceil(Number(raw) / 5) * 5 + 5; }
  function arrow(d) { return d > 0 ? '<b style="color:#D5001C">▲ صعود</b>' : d < 0 ? '<b style="color:#166534">▼ نزول</b>' : '<b style="color:#64748b">● استقرار</b>'; }
  async function cfg() { try { var r = await call('gmt_settings?select=value&key=eq.fx_cfg'); return JSON.parse((r && r[0] && r[0].value) || '{}'); } catch (_) { return {}; } }
  /* موعد المزامنة القادمة (توقيت دمشق UTC+3 · بلا أيام العطلة) */
  function nextSync(c) {
    var times = (c.times || ['12:00', '19:30']).slice().sort(), off = c.off_days || [5], hol = c.holidays || [];
    var now = new Date(Date.now() + 3 * 3600e3);
    for (var d = 0; d < 9; d++) {
      var day = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + d)), iso = day.toISOString().slice(0, 10);
      if (off.indexOf(day.getUTCDay()) >= 0 || hol.indexOf(iso) >= 0) continue;
      for (var i = 0; i < times.length; i++) { var hm = times[i].split(':'), t = new Date(day.getTime() + (Number(hm[0]) * 60 + Number(hm[1] || 0)) * 60e3); if (t > now) return (d === 0 ? 'اليوم' : d === 1 ? 'بكرا' : iso) + ' ' + times[i]; }
    }
    return '—';
  }
  var ready = (function () { return new Promise(function (res) { function go() { load().then(res, function () { res(state); }); } if (db()) go(); else setTimeout(go, 400); }); })();

  function who() { try { return (g.GMTRole && g.GMTRole.name && g.GMTRole.name()) || ''; } catch (_) { return ''; } }
  function isAdmin() { try { return !!(g.GMTRole && g.GMTRole.isAdmin && g.GMTRole.isAdmin()); } catch (_) { return false; } }
  function when(t) { try { return t ? new Date(t).toLocaleString('ar', { dateStyle: 'medium', timeStyle: 'short' }) : '—'; } catch (_) { return String(t || '—'); } }
  function ask() { return g.GMTAsk || { prompt: function (m) { return Promise.resolve(g.prompt(m)); }, confirm: function (m) { return Promise.resolve(g.confirm(m)); } }; }
  function toast(m, k) { try { if (typeof g.showToast === 'function') g.showToast(m, k || 'ok'); } catch (_) {} }
  function parseNum(s) { s = String(s == null ? '' : s).replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); }).replace(/[٫,]/g, '.').replace(/[^\d.]/g, ''); return Number(s); }

  /* ── لوحة «💵 الليرة الآن» ── */
  var M = null;

  /* حالة الاتصال من آخر محاولة جلب (gmt_fx_sync_runs) */
  function connTxt(r) {
    if (!r) return '<b style="color:#b45309">ما صار جلب بعد — بانتظار مفتاح الـAPI</b>';
    var S = { ok: ['#166534', '✅ متّصل'], same: ['#166534', '✅ متّصل (السعر ما تغيّر)'], running: ['#b45309', '⏳ عم يجلب'], no_key: ['#b45309', '🔑 بانتظار مفتاح الـAPI'], no_config: ['#b45309', '🔧 بانتظار إعداد رابط الـAPI'], invalid: ['#D5001C', '⚠️ قيمة غير منطقية'], error: ['#D5001C', '❌ فشل'] }[r.status] || ['#64748b', r.status];
    return '<b style="color:' + S[0] + '">' + S[1] + '</b> · آخر محاولة ' + esc(when(r.finished_at || r.started_at)) + (String(r.slot || '').indexOf('test') === 0 ? ' (اختبار)' : '') + (r.message && r.status !== 'ok' ? ' — ' + esc(String(r.message).slice(0, 120)) : '');
  }
  var DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  function settingsHTML(c) {
    var t = c.times || ['12:00', '19:30'], off = c.off_days || [5], u = Number(c.default_unit || 50), IN = 'border:1px solid #cbd5e1;border-radius:8px;padding:5px 7px;font:inherit;font-size:12.5px';
    return '<details data-fx-settings style="margin-top:12px;border:1px solid #e2e8f0;border-radius:12px;padding:8px 10px"><summary style="font-weight:900;font-size:13px;cursor:pointer">⚙️ إعدادات الصرف</summary>' +
      '<div style="display:grid;gap:8px;margin-top:8px;font-size:12.5px">' +
        '<label>🕐 مواعيد الجلب (توقيت دمشق — بعد تحديث الموقع بنصّ ساعة): <input data-fx-t1 type="time" value="' + esc(t[0] || '') + '" style="' + IN + '"> و <input data-fx-t2 type="time" value="' + esc(t[1] || '') + '" style="' + IN + '"></label>' +
        '<div>📅 أيام العطلة (ما في جلب): ' + DAYS.map(function (n, i) { return '<label style="white-space:nowrap;margin-inline-end:6px"><input type="checkbox" data-fx-off="' + i + '"' + (off.indexOf(i) >= 0 ? ' checked' : '') + '> ' + n + '</label>'; }).join('') + '</div>' +
        '<label>🎉 عطل رسمية (تواريخ مفصولة بفاصلة، مثل 2027-01-01): <input data-fx-hol value="' + esc((c.holidays || []).join(', ')) + '" style="' + IN + ';width:100%" dir="ltr"></label>' +
        '<label>🔢 وحدة الجبر الافتراضية للمنتجات: <select data-fx-defunit style="' + IN + '">' + [10, 50, 100].map(function (v) { return '<option value="' + v + '"' + (v === u ? ' selected' : '') + '>' + v + ' ل.س</option>'; }).join('') + '</select></label>' +
        '<div style="display:flex;gap:6px;flex-wrap:wrap">' +
          '<button type="button" data-fx-savecfg style="min-height:36px;border:0;border-radius:10px;background:#0f1219;color:#fff;font-weight:900;font-family:inherit;cursor:pointer;padding:0 12px">💾 احفظ الإعدادات</button>' +
          '<button type="button" data-fx-reprice style="min-height:36px;border:1px solid #0f1219;border-radius:10px;background:#fff;font-weight:900;font-family:inherit;cursor:pointer;padding:0 12px">🔄 أعد تسعير المنتجات بالسعر المعتمد</button>' +
          '<button type="button" data-fx-test style="min-height:36px;border:1px solid #cbd5e1;border-radius:10px;background:#fff;font-weight:800;font-family:inherit;cursor:pointer;padding:0 12px">🔌 اختبار الاتصال</button></div>' +
        '<div style="font-size:11px;color:#64748b">اختبار الاتصال بيستهلك طلب واحد من باقة الموقع — مرّة وحدة باليوم بس. الجلب بيصير بالمواعيد فقط، ما بيصير عند فتح الصفحة. تغيير وحدة الجبر الافتراضية بيبيّن بالأسعار بعد «أعد التسعير».</div>' +
      '</div></details>';
  }
  async function saveCfg() {
    var b = M.body, q = function (x) { return b.querySelector(x); };
    var times = [q('[data-fx-t1]').value, q('[data-fx-t2]').value].filter(Boolean);
    var off = [].slice.call(b.querySelectorAll('[data-fx-off]:checked')).map(function (x) { return Number(x.getAttribute('data-fx-off')); });
    var hol = String(q('[data-fx-hol]').value || '').split(/[,،\s]+/).filter(Boolean);
    var actor = who() || String((await ask().prompt('اسمك (للسجلّ):', { title: '⚙️ إعدادات الصرف' })) || '').trim(); if (!actor) return;
    try { await call('rpc/gmt_fx_save_cfg', { p_cfg: { times: times, off_days: off, holidays: hol, default_unit: Number(q('[data-fx-defunit]').value) }, p_actor: actor }); toast('💾 انحفظت إعدادات الصرف'); unitsP = null; }
    catch (e) { toast('تعذّر الحفظ: ' + e.message, 'error'); return; }
    await refresh();
  }
  async function repriceNow(t) {
    if (!(await ask().confirm('إعادة تسعير كلّ المنتجات بالليرة بالسعر المعتمد ' + state.rate + ' (كلّ منتج حسب وحدة جبره)؟\nالفواتير القديمة ما بتتغيّر.', { title: '🔄 إعادة التسعير' }))) return;
    var actor = who() || String((await ask().prompt('اسمك (للسجلّ):', { title: '🔄 إعادة التسعير' })) || '').trim(); if (!actor) return;
    t.disabled = true;
    try { var r = await call('rpc/gmt_fx_reprice_current', { p_actor: actor }); toast('🔄 انسعّر ' + (r && r.repriced != null ? r.repriced : '') + ' منتج'); }
    catch (e) { toast('تعذّر: ' + e.message, 'error'); }
    await refresh();
  }
  async function testConn(t) {
    var D = db(); if (!D) return;
    var k = 'gmt_fx_test_day', day = new Date(Date.now() + 3 * 3600e3).toISOString().slice(0, 10);
    try { if (localStorage.getItem(k) === day) { toast('اختبار الاتصال مرّة باليوم — جرّب بكرا', 'warn'); return; } } catch (_) {}
    if (!(await ask().confirm('اختبار الاتصال بيستهلك طلب واحد من باقة SP-Today. نكمّل؟', { title: '🔌 اختبار الاتصال' }))) return;
    t.disabled = true;
    try {
      var r = await fetch(D.url + '/functions/v1/gmt-fx-sync', { method: 'POST', headers: { apikey: D.key, Authorization: 'Bearer ' + D.key, 'Content-Type': 'application/json' }, body: JSON.stringify({ test: true }) });
      var j = await r.json().catch(function () { return {}; }), good = j.status === 'ok' || j.status === 'same';
      try { localStorage.setItem(k, day); } catch (_) {}
      toast(j.skip ? 'انعمل اختبار اليوم قبل — النتيجة بحالة الاتصال' : good ? '✅ الاتصال شغّال — السعر ' + (j.raw || '') : '⚠️ ' + (j.message || j.status || 'تعذّر'), good ? 'ok' : 'warn');
    } catch (e) { toast('تعذّر: ' + e.message, 'error'); }
    await refresh();
  }
  async function panelHTML() {
    await load().catch(function () {});
    var log = [], c = await cfg(), run = null;
    try { log = await call('gmt_fx_log?select=at,actor,action,old_rate,new_rate,detail&order=id.desc&limit=12') || []; } catch (_) {}
    var sync = null; try { sync = ((await call('gmt_fx_sync_runs?select=day,slot,status,http,raw,message,started_at,finished_at&order=id.desc&limit=1')) || [])[0] || null; } catch (_) {}
    try { run = ((await call('gmt_fx_reprice_runs?select=id,rate,actor,status,finished_at,total,repriced,skipped,failed&order=id.desc&limit=1')) || [])[0] || null; } catch (_) {}
    var p = state.pending, mv = state.move || { dir: 0 }, A = { approve: '✅ اعتماد', keep: '⏸️ إبقاء', propose: '📥 قراءة', seed: '🌱 بداية', unit: '🔧 وحدة جبر', cfg: '⚙️ إعدادات', reprice: '🔄 إعادة تسعير' };
    var BOX = 'border-radius:12px;padding:9px 10px;text-align:center';
    var hist = (state.rows || []).filter(function (x) { return x.raw != null; }).slice(0, 15);
    return '<div data-fx-panel style="direction:rtl">' +
      '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px">' +
        '<div style="' + BOX + ';background:#0f1219;color:#fff;border-bottom:3px solid #D5001C"><div style="font-size:11px;opacity:.8">المعتمد بالنظام</div><div data-fx-rate style="font-size:22px;font-weight:900">1$ = ' + esc(state.rate || '—') + '</div></div>' +
        '<div style="' + BOX + ';background:#f1f5f9;color:#0f1219"><div style="font-size:11px;color:#64748b">آخر سعر سوق حقيقي' + (mv.city ? ' · ' + esc(cityOf(mv.city)) : '') + (mv.at ? ' · ' + esc(new Date(new Date(mv.at).getTime() + 3 * 3600e3).toISOString().slice(5, 16).replace('T', ' ')) : '') + '</div><div data-fx-raw style="font-size:20px;font-weight:900">' + esc(mv.last != null ? mv.last : '—') + '</div><div style="font-size:11px">' + arrow(mv.dir) + (mv.prev != null ? ' <span dir="ltr">' + (mv.pct > 0 ? '+' : '') + mv.pct + '%</span>' : '') + '</div></div>' +
        '<div style="' + BOX + ';background:#fff;border:2px dashed ' + (p ? '#f59e0b' : '#cbd5e1') + '"><div style="font-size:11px;color:#64748b">الآلي (السوق لأعلى ٥ ثمّ +٥)</div><div style="font-size:20px;font-weight:900;color:' + (p ? '#b45309' : '#64748b') + '">' + esc(p ? p.proposed : mv.last != null ? autoOf(mv.last) : '—') + '</div><div style="font-size:11px;color:#64748b">' + (p ? 'بانتظار قرارك' : state.manual ? 'السعر هلّق يدوي' : 'بيتطبّق لحاله') + '</div></div></div>' +
      '<div style="font-size:11px;color:#64748b;margin-top:6px">اعتمده ' + esc(state.by || '—') + ' · ' + esc(when(state.at)) + ' · المزامنة القادمة: <b data-fx-next>' + esc(nextSync(c)) + '</b> · المصدر: SP-Today — <span data-fx-conn>' + connTxt(sync) + '</span></div>' +
      (p ? '<div data-fx-pending style="margin-top:10px;padding:10px;border:2px solid #f59e0b;background:#fffbeb;border-radius:12px">' +
          '<div style="font-weight:900">🔔 سعر جديد مقترح بانتظار قرارك</div>' +
          '<div style="font-size:13px;margin-top:4px">سعر السوق: <b>' + esc(p.raw) + '</b>' + (p.raw_buy || p.raw_sell ? ' (شراء ' + esc(p.raw_buy != null ? scale(p.raw_buy) : '—') + ' · مبيع ' + esc(p.raw_sell != null ? scale(p.raw_sell) : '—') + ')' : '') +
          ' ⇐ المقترح: <b style="font-size:16px">' + esc(p.proposed) + '</b> بدل المعتمد <b>' + esc(state.rate) + '</b></div>' +
          '<div style="font-size:11px;color:#64748b">المصدر: ' + esc(p.source === 'sp-today' ? 'SP-Today' + (p.market ? ' · أعلى سعر: ' + cityOf(p.market) : '') : 'إدخال يدوي') + ' · ' + esc(when(p.fetched_at)) + '</div>' +
          adviceHTML(p) +
          '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">' +
            '<button type="button" data-fx-approve="' + p.id + '" style="flex:1;min-height:40px;border:0;border-radius:10px;background:#D5001C;color:#fff;font-weight:900;font-family:inherit;cursor:pointer">✅ اعتمد ' + esc(p.proposed) + ' وحدّث الأسعار</button>' +
            '<button type="button" data-fx-keep="' + p.id + '" style="min-height:40px;border:1px solid #0f1219;border-radius:10px;background:#fff;font-weight:900;font-family:inherit;cursor:pointer;padding:0 10px">⏸️ أبقِ ' + esc(state.rate) + '</button>' +
            '<button type="button" data-fx-other="' + p.id + '" style="min-height:40px;border:1px solid #cbd5e1;border-radius:10px;background:#fff;font-weight:800;font-family:inherit;cursor:pointer;padding:0 10px">✏️ رقم آخر</button></div>' +
          '<div style="font-size:11px;color:#92400e;margin-top:6px">الاعتماد بيعيد تسعير المنتجات بالليرة (كلّ منتج حسب وحدة جبره) — الفواتير والقيود القديمة ما بتتغيّر. الإبقاء ما بيغيّر ولا سعر.</div></div>'
        : '') +
      (state.manual ? '<div data-fx-manual-on style="margin-top:10px;padding:10px;border:1px solid #0f1219;background:#f8fafc;border-radius:12px;font-size:13px"><b>✍️ السعر هلّق يدوي: ' + esc(state.rate) + '</b> — بيضلّ هيك لحتى ترجّعه آلي.' + (mv.last != null ? '<button type="button" data-fx-auto style="display:block;width:100%;min-height:40px;margin-top:8px;border:0;border-radius:10px;background:#0f1219;color:#fff;font-weight:900;font-family:inherit;cursor:pointer">🔄 رجّعه آلي (بيصير ' + esc(autoOf(mv.last)) + ')</button>' : '') + '</div>'
        : '<div data-fx-auto-on style="margin-top:10px;font-size:12.5px;color:#166534;font-weight:800">🔄 السعر آلي: بيتطبّق لحاله مع كلّ مزامنة وبيوصلك تنبيه بس.</div>') +
      '<button type="button" data-fx-manual style="margin-top:10px;width:100%;min-height:38px;border:1px dashed #94a3b8;border-radius:10px;background:#f8fafc;font-weight:800;font-family:inherit;cursor:pointer">➕ أدخل سعر السوق يدوياً</button>' +
      '<div style="margin-top:12px;font-weight:900;font-size:13px">🏷️ أسعار المنتجات بالليرة</div>' +
      '<div data-fx-run style="font-size:12px;margin-top:3px">' + (run ? 'آخر تسعير: بسعر <b>' + esc(run.rate) + '</b> · ' + esc(when(run.finished_at)) + ' · انسعّر <b>' + esc(run.repriced) + '</b> منتج' + (run.skipped ? ' · ' + esc(run.skipped) + ' بلا سعر دولار' : '') + (run.failed ? ' · <b style="color:#D5001C">' + esc(run.failed) + ' فشل</b>' : '') + (run.status !== 'done' ? ' · <b style="color:#D5001C">' + esc(run.status) + '</b>' : '') : 'ما انعمل تسعير بعد.') + ' · وحدة الجبر الافتراضية: <b>' + esc(c.default_unit || 50) + '</b></div>' +
      '<div style="display:flex;gap:6px;margin-top:6px"><input data-fx-q placeholder="ابحث منتج (اسم أو باركود) لتشوف سعره أو تغيّر وحدة جبره" style="flex:1;min-width:0;border:1px solid #cbd5e1;border-radius:8px;padding:6px 8px;font:inherit;font-size:12.5px"><button type="button" data-fx-find style="border:1px solid #cbd5e1;border-radius:8px;background:#f8fafc;font-weight:800;font-family:inherit;cursor:pointer;padding:0 10px">🔎</button></div>' +
      '<div data-fx-prods style="font-size:12.5px"></div>' +
      settingsHTML(c) +
      '<div style="margin-top:12px;font-weight:900;font-size:13px">📈 سجلّ القراءات</div>' +
      '<div style="overflow:auto"><table data-fx-hist style="width:100%;border-collapse:collapse;font-size:12px;margin-top:4px"><thead><tr style="background:#f0f1f4"><th style="padding:4px;text-align:right">التاريخ</th><th>الوقت</th><th>الخام</th><th>المقترح</th><th>المعتمد</th><th>الحركة</th></tr></thead><tbody>' +
        (hist.length ? hist.map(function (x, k) {
          var nx = hist[k + 1], d = nx ? (Number(x.raw) > Number(nx.raw) ? 1 : Number(x.raw) < Number(nx.raw) ? -1 : 0) : null, t = new Date(x.fetched_at), h = Number(new Date(t.getTime() + 3 * 3600e3).toISOString().slice(11, 13));
          var ap = x.status === 'approved' ? '<b>' + esc(x.approved) + '</b>' : x.status === 'kept' ? 'ضلّ اليدوي' : x.status === 'proposed' ? '<span style="color:#b45309">معلّق</span>' : x.status === 'same' ? '<span style="color:#64748b">= نفس المعتمد</span>' : x.status === 'superseded' ? '<span style="color:#94a3b8">تجاوزته قراءة أحدث</span>' : '—';
          return '<tr style="border-top:1px solid #f1f5f9"><td style="padding:4px">' + esc(new Date(t.getTime() + 3 * 3600e3).toISOString().slice(0, 10)) + '</td><td style="text-align:center">' + (h < 13 ? 'صباحاً' : 'مساءً') + '</td><td style="text-align:center">' + esc(x.raw) + '</td><td style="text-align:center">' + esc(x.proposed) + '</td><td style="text-align:center">' + ap + '</td><td style="text-align:center">' + (d == null ? '—' : arrow(d)) + '</td></tr>';
        }).join('') : '<tr><td colspan="6" style="padding:6px;color:#64748b">لا قراءات بعد.</td></tr>') + '</tbody></table></div>' +
      '<div style="margin-top:12px;font-weight:900;font-size:13px">🧾 سجلّ الاعتماد</div>' +
      '<div data-fx-log style="font-size:12px">' + (log.length ? log.map(function (l) {
        var rp = l.detail && l.detail.reprice, pc = l.detail && l.detail.pct;
        return '<div style="display:flex;gap:6px;border-top:1px solid #f1f5f9;padding:5px 0"><span style="min-width:74px;font-weight:800">' + (A[l.action] || esc(l.action)) + '</span><span style="flex:1">' +
          (l.action === 'cfg' ? 'تعديل إعدادات الصرف' : l.action === 'unit' ? 'وحدة ' + esc((l.detail || {}).old_unit || 'افتراضي') + ' ⇐ ' + esc((l.detail || {}).new_unit || 'افتراضي') :
          (l.old_rate != null && l.new_rate != null && l.old_rate !== l.new_rate ? esc(l.old_rate) + ' ⇐ <b>' + esc(l.new_rate) + '</b>' : '<b>' + esc(l.new_rate != null ? l.new_rate : '—') + '</b>') +
          (pc != null ? ' <span dir="ltr">(' + (pc > 0 ? '+' : '') + esc(pc) + '%)</span>' : '') + (rp ? ' · انسعّر ' + esc(rp.repriced) + ' منتج' : '')) +
          (l.actor ? ' · ' + esc(l.actor) : '') + '</span><span style="color:#64748b">' + esc(when(l.at)) + '</span></div>';
      }).join('') : '<div style="color:#64748b">لا حركات بعد.</div>') + '</div></div>';
  }
  /* بحث منتج: الدولار · الليرة · وحدة الجبر (تغييرها بيعيد حسابه بالسعر المعتمد) */
  async function findProducts(q) {
    var box = M && M.body.querySelector('[data-fx-prods]'); if (!box) return; q = String(q || '').trim();
    if (q.length < 2) { box.innerHTML = '<div style="color:#64748b;padding:4px">اكتب حرفين عالأقل.</div>'; return; }
    box.innerHTML = '<div style="color:#64748b;padding:4px">جارٍ البحث…</div>';
    try {
      var e = encodeURIComponent('*' + q.replace(/[*,()]/g, ' ') + '*');
      var ps = await call('products?select=id,name,barcode,price&or=(name.ilike.' + e + ',barcode.ilike.' + e + ')&limit=8') || [];
      var sy = ps.length ? await call('gmt_product_syp?select=product_id,unit,syp_price,rate&product_id=in.(' + ps.map(function (x) { return x.id; }).join(',') + ')') || [] : [];
      var by = {}; sy.forEach(function (x) { by[x.product_id] = x; });
      box.innerHTML = ps.length ? ps.map(function (x) { var s2 = by[x.id] || {};
        return '<div data-fx-prow="' + esc(x.id) + '" style="display:flex;align-items:center;gap:6px;border-top:1px solid #f1f5f9;padding:6px 0"><span style="flex:1;min-width:0"><b>' + esc(x.name) + '</b><br><span style="color:#64748b">' + esc(x.price != null ? x.price : '—') + '$ ⇐ <b style="color:#0f1219">' + (s2.syp_price != null ? Number(s2.syp_price).toLocaleString('en') + ' ل.س' : '—') + '</b>' + (s2.rate ? ' (بسعر ' + esc(s2.rate) + ')' : '') + '</span></span>' +
          '<select data-fx-unit="' + esc(x.id) + '" style="border:1px solid #cbd5e1;border-radius:8px;padding:4px;font:inherit;font-size:12px"><option value="">افتراضي</option>' + [10, 50, 100].map(function (u) { return '<option value="' + u + '"' + (s2.unit === u ? ' selected' : '') + '>جبر ' + u + '</option>'; }).join('') + '</select></div>';
      }).join('') : '<div style="color:#64748b;padding:4px">ما في نتائج.</div>';
    } catch (er) { box.innerHTML = '<div style="color:#D5001C;padding:4px">تعذّر البحث: ' + esc(er.message) + '</div>'; }
  }
  async function refresh() { if (!M) { paintChip(); return; } var op = !!M.body.querySelector('[data-fx-settings][open]'), h = await panelHTML(); if (!M) return; M.setBody(h); if (op) { var d = M.body.querySelector('[data-fx-settings]'); if (d) d.open = true; } paintChip(); }
  async function decide(id, action, rate) {
    var actor = who(); if (!actor) { actor = String((await ask().prompt('اسمك (للسجلّ):', { title: '💵 الليرة الآن' })) || '').trim(); if (!actor) return; }
    if (action === 'approve' && rate == null && state.pending && String(state.pending.id) === String(id) && state.pending._dbProposed != null) rate = Number(state.pending.proposed);
    try { var r = await call('rpc/gmt_fx_decide', { p_id: Number(id), p_action: action, p_actor: actor, p_rate: rate == null ? null : rate }); if (action === 'approve') { var lg = ((await call('gmt_fx_log?select=detail&action=eq.approve&order=id.desc&limit=1')) || [])[0], rp = lg && lg.detail && lg.detail.reprice;
        toast('✅ صار السعر المعتمد ' + r + (rp ? ' · انسعّر ' + rp.repriced + ' منتج' + (rp.skipped ? ' (' + rp.skipped + ' بلا سعر دولار)' : '') : '')); } else toast('⏸️ بقي السعر ' + r + ' — ما تغيّر ولا سعر'); }
    catch (e) { toast('تعذّر: ' + e.message, 'error'); }
    await refresh();
  }
  var _pt = null;
  async function openPanel() {
    if (!isAdmin()) { toast('للإدارة فقط', 'warn'); return; }
    if (!g.GMTModal) { toast('مكوّن النوافذ ما تحمّل', 'error'); return; }
    M = g.GMTModal.open({ title: '💵 الليرة الآن', body: '<div style="padding:16px;color:#64748b">جارٍ التحميل…</div>', size: 'md', id: 'gmt-fx-panel', onClose: function () { M = null; if (_pt) { clearInterval(_pt); _pt = null; } }, footer: [{ text: 'إغلاق', kind: 'ghost' }] });
    M.el.setAttribute('data-gmt-modal', 'static');
    /* seq 2111: الشاشة بتتحدّث لحالها كلّ دقيقة وهي مفتوحة (قراءة من القاعدة بس — ولا طلب لـSP-Today) ما لم يكن المستخدم عم يكتب */
    if (_pt) clearInterval(_pt);
    _pt = setInterval(function () { if (!M || doc.visibilityState !== 'visible') return; var ae = doc.activeElement; if (ae && M.body.contains(ae) && /^(INPUT|SELECT|TEXTAREA)$/.test(ae.tagName)) return; refresh().catch(function () {}); }, 60000);
    M.body.addEventListener('click', async function (e) {
      var t = e.target.closest('button'); if (!t) return;
      if (t.hasAttribute('data-fx-approve')) {
        var p = state.pending; if (!p) return;
        if (await ask().confirm('اعتماد السعر ' + p.proposed + ' ل.س بدل ' + state.rate + ' وإعادة تسعير المنتجات بالليرة؟\nالفواتير القديمة ما بتتغيّر.', { title: '✅ اعتماد السعر وتحديث الأسعار' })) { t.disabled = true; decide(p.id, 'approve'); }
      } else if (t.hasAttribute('data-fx-keep')) { decide(t.getAttribute('data-fx-keep'), 'keep'); }
      else if (t.hasAttribute('data-fx-other')) {
        var v = ok(parseNum(await ask().prompt('السعر اللي بدّك تعتمده (ليرة جديدة لكلّ دولار، بين ' + MIN + ' و' + MAX + '):', { title: '✏️ اعتماد رقم آخر' })));
        if (!v) { toast('رقم غير منطقي — بالليرة الجديدة (مثلاً 145)', 'warn'); return; }
        decide(t.getAttribute('data-fx-other'), 'approve', v);
      } else if (t.hasAttribute('data-fx-auto')) {
        var au = autoOf((state.move || {}).last), nm = who() || String((await ask().prompt('اسمك (للسجلّ):', { title: '🔄 رجّعه آلي' })) || '').trim(); if (!nm) return;
        if (!(await ask().confirm('السعر بيصير ' + au + ' ل.س بدل ' + state.rate + '، وبعدها بيتحدّث لحاله مع السوق.\nالفواتير القديمة ما بتتغيّر.', { title: '🔄 رجّعه آلي' }))) return;
        t.disabled = true; try { toast('✅ رجع آلي — السعر صار ' + await call('rpc/gmt_fx_auto', { p_actor: nm })); } catch (e3) { toast('تعذّر: ' + e3.message, 'error'); } await refresh();
      } else if (t.hasAttribute('data-fx-savecfg')) { saveCfg();
      } else if (t.hasAttribute('data-fx-reprice')) { repriceNow(t);
      } else if (t.hasAttribute('data-fx-test')) { testConn(t);
      } else if (t.hasAttribute('data-fx-find')) { findProducts(M.body.querySelector('[data-fx-q]').value);
      } else if (t.hasAttribute('data-fx-manual')) {
        var raw = ok(parseNum(await ask().prompt('سعر السوق الحالي (ليرة جديدة لكلّ دولار — مثلاً 147):', { title: '➕ سعر السوق' })));
        if (!raw) { toast('رقم غير منطقي — بالليرة الجديدة بين ' + MIN + ' و' + MAX, 'warn'); return; }
        try { await call('rpc/gmt_fx_propose', { p_raw: raw, p_source: 'manual', p_actor: who() || null }); } catch (e2) { toast('تعذّر: ' + e2.message, 'error'); }
        await refresh();
      }
    });
    M.body.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.matches && e.target.matches('[data-fx-q]')) { e.preventDefault(); findProducts(e.target.value); } });
    M.body.addEventListener('change', async function (e) {
      var sel = e.target.closest && e.target.closest('[data-fx-unit]'); if (!sel) return;
      var actor = who() || String((await ask().prompt('اسمك (للسجلّ):', { title: '🔧 وحدة الجبر' })) || '').trim(); if (!actor) return;
      try { var v = await call('rpc/gmt_fx_set_unit', { p_product: sel.getAttribute('data-fx-unit'), p_unit: sel.value ? Number(sel.value) : null, p_actor: actor }); toast('🔧 انحفظت الوحدة — السعر صار ' + (v != null ? Number(v).toLocaleString('en') + ' ل.س' : '—')); }
      catch (er) { toast('تعذّر: ' + er.message, 'error'); }
      unitsP = null; findProducts(M.body.querySelector('[data-fx-q]').value);
    });
    await refresh();
  }

  /* ── عملة العرض لكلّ مستخدم (seq 2056–2058): الدولار أساس الحساب، والعرض $ أو ل.س حسب اختيار كلّ مستخدم على جهازه ──
     العرض بس: المبالغ المخزّنة ما بتتغيّر. المبالغ الإجمالية بالليرة = $ × السعر المعتمد (بلا تدوير — seq 2072)، وسعر القطعة بجبر منتجها. */
  var KD = 'gmt_disp_cur';
  function dispKey() { return KD + ':' + (who() || '-'); }
  function disp() { try { var v = localStorage.getItem(dispKey()) || localStorage.getItem(KD); return v === 'syp' ? 'syp' : 'usd'; } catch (_) { return 'usd'; } }
  function setDisp(v) {
    v = v === 'syp' ? 'syp' : 'usd';
    try { localStorage.setItem(dispKey(), v); localStorage.setItem(KD, v); } catch (_) {}
    try { doc.dispatchEvent(new CustomEvent('gmt-fx-disp', { detail: { cur: v } })); } catch (_) {}
    paintToggle();
  }
  function money(usd, o) {
    o = o || {}; var n = Number(usd) || 0, cur = o.cur || disp();
    if (cur === 'syp') { var r = state.rate || g.GMT_DEFAULT_RATE || 140, v = o.pid ? sypOf(n, o.pid, r) : Math.round(n * r); return '\u2066' + v.toLocaleString('en-US') + ' S.P\u2069'; }   /* (seq 2105) «الأرقام معكوسة S.P 60,450» — بصفحة عربيّة (RTL) كان «S.P» يطلع يسار الرقم ⇐ عزل LTR فيظهر «60,450 S.P» */
    return '$' + n.toLocaleString('en-US', { maximumFractionDigits: 2 });
  }
  /* زرّ التبديل: صفحات بتطلبه بـ<span data-fx-toggle></span> (أو GMTFx.toggle(el)) */
  function toggleHTML() {
    var c = disp(), B = 'border:0;padding:4px 9px;font:inherit;font-size:11.5px;font-weight:900;cursor:pointer;';
    return '<span style="display:inline-flex;border:1px solid #cbd5e1;border-radius:999px;overflow:hidden;background:#fff;vertical-align:middle" title="عملة العرض (عرض بس — الحساب بالدولار)">' +
      '<button type="button" data-fx-disp="usd" style="' + B + (c === 'usd' ? 'background:#0f1219;color:#fff' : 'background:#fff;color:#0f1219') + '">$</button>' +
      '<button type="button" data-fx-disp="syp" style="' + B + (c === 'syp' ? 'background:#D5001C;color:#fff' : 'background:#fff;color:#0f1219') + '">S.P</button></span>';
  }
  function paintToggle() { [].forEach.call(doc.querySelectorAll('[data-fx-toggle]'), function (el) { el.innerHTML = toggleHTML(); }); }
  doc.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-fx-disp]'); if (b) { e.preventDefault(); setDisp(b.getAttribute('data-fx-disp')); } });
  doc.addEventListener('gmt-fx-change', function () { if (disp() === 'syp') { try { doc.dispatchEvent(new CustomEvent('gmt-fx-disp', { detail: { cur: 'syp' } })); } catch (_) {} } });
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', paintToggle); else setTimeout(paintToggle, 0);

  /* ── شارة الرئيسية (أدمن): «💵 140 ل.س» + نقطة لما في سعر معلّق ── */
  var chip = null;
  function paintChip() {
    if (!chip) return;
    var mv = state.move || {}; chip.innerHTML = '💵 ' + esc(state.rate || '—') + ' S.P' + (mv.prev != null ? (mv.dir > 0 ? ' <span style="color:#D5001C">▲</span>' : mv.dir < 0 ? ' <span style="color:#166534">▼</span>' : '') : '') + (state.pending ? ' <span data-fx-dot style="display:inline-block;width:9px;height:9px;border-radius:50%;background:#f59e0b;margin-inline-start:4px"></span>' : '');
    chip.title = state.pending ? 'سعر مقترح جديد بانتظار قرارك: ' + state.pending.proposed + ' (السوق ' + state.pending.raw + ')' : 'سعر الصرف المعتمد' + (mv.last != null ? ' · آخر سعر سوق ' + mv.last : '') + ' — اكبس للتفاصيل';
  }
  /* (المالك seq 2078) «سعر الصرف وتقلّباته مؤشّر صعود ونزول … على الواجهة الرئيسية عندي — حطّله مكان مباشر»:
     بطاقة بالرئيسية (أدمن): السعر المعتمد كبير + آخر سعر سوق مع سهم ونسبة التغيّر + وقت آخر قراءة + خطّ آخر القراءات + السعر المقترح المعلّق.
     بتتحدّث لحالها لما ينجلب سعر جديد (gmt-fx-change) وكل ١٠ دقايق — والضغط بيفتح لوحة الصرف. */
  function spark(vals) {
    if (!vals || vals.length < 2) return '';
    var W = 120, H = 34, mn = Math.min.apply(null, vals), mx = Math.max.apply(null, vals), rg = (mx - mn) || 1;
    var pts = vals.map(function (v, i) { return (i * W / (vals.length - 1)).toFixed(1) + ',' + (H - 3 - (v - mn) / rg * (H - 6)).toFixed(1); }).join(' ');
    var up = vals[vals.length - 1] >= vals[0];
    return '<svg width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" aria-hidden="true"><polyline fill="none" stroke="' + (up ? '#D5001C' : '#166534') + '" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round" points="' + pts + '"/></svg>';
  }
  /* (seq 2085) مستشار القرار: لمّا يجي سعر مقترح — شو عم يصير بالسوق (صعود/نزول/تذبذب، أعلى/أدنى الأسبوع، فرق الشراء والمبيع)
     وشو بيصير لو اعتمدت أو أبقيت · التوصية رأي بس — القرار للمالك دايماً (ما في شي بينعتمد لحاله) */
  function scale(v) { v = Number(v); return isFinite(v) && v > 1000 ? v / 100 : v; }
  function advise(p, rows, rate) {
    if (!p) return null;
    var cur = Number(rate) || 0, raw = Number(p.raw), prop = Number(p.proposed);
    var reads = (rows || []).filter(function (x) { return x.raw != null && x.status !== 'error'; });
    var r2 = function (n) { return Math.round(n * 100) / 100; };
    var gap = cur ? r2((raw - cur) / cur * 100) : 0, chg = cur ? r2((prop - cur) / cur * 100) : 0;
    var vals = reads.slice(0, 6).map(function (x) { return Number(x.raw); }), dirs = [];
    for (var i = 0; i + 1 < vals.length; i++) dirs.push(vals[i] > vals[i + 1] ? 1 : vals[i] < vals[i + 1] ? -1 : 0);
    var streak = 0; for (var k = 0; k < dirs.length && dirs[k] !== 0 && dirs[k] === dirs[0]; k++) streak++;
    var flips = 0; for (var f = 0; f + 1 < Math.min(dirs.length, 3); f++) if (dirs[f] && dirs[f + 1] && dirs[f] !== dirs[f + 1]) flips++;
    var since = Date.now() - 7 * 864e5, wk = reads.filter(function (x) { return new Date(x.fetched_at).getTime() >= since; }).map(function (x) { return Number(x.raw); });
    var hi = wk.length ? Math.max.apply(null, wk) : raw, lo = wk.length ? Math.min.apply(null, wk) : raw;
    var buy = p.raw_buy != null ? scale(p.raw_buy) : null, sell = p.raw_sell != null ? scale(p.raw_sell) : null;
    var a = Math.abs(gap), up = gap > 0, v, why;
    if (a < 1.5) { v = 'keep'; why = 'الفرق بين السوق والمعتمد صغير (' + a + '%) — تغيير كلّ الأسعار ما بيستاهل.'; }
    else if (flips && a < 5) { v = 'wait'; why = 'السوق عم يطلع وينزل (متذبذب) والفرق ' + a + '% بس — الأحسن تستنى القراءة الجاية قبل ما تغيّر.'; }
    else if (up) { v = 'approve'; why = 'السوق أعلى من المعتمد بـ' + a + '% — كلّ مبيع بالليرة عم يدخلك أقلّ من قيمته بالدولار بحوالي ' + a + '%.'; }
    else if (a >= 3) { v = 'approve'; why = 'السوق نزل تحت المعتمد بـ' + a + '% — زبون الليرة عم يدفع أكتر من السوق، النزول بيخلّيك منافس.'; }
    else { v = 'keep'; why = 'السوق نزل شوي (' + a + '%) — الإبقاء ما بيخسّرك، بس راقب القراءات الجاية.'; }
    var ex = 100, now = Math.round(ex * cur), aft = Math.round(ex * prop);
    return {
      verdict: v, why: why, gap: gap, chg: chg, up: up, streak: streak, sdir: dirs[0] || 0, flips: flips, hi: hi, lo: lo, buy: buy, sell: sell,
      ifApprove: 'أسعار الليرة بت' + (chg >= 0 ? 'طلع' : 'نزل') + ' حوالي ' + Math.abs(chg) + '% (مثلاً منتج بـ' + ex + '$: ' + now.toLocaleString('en-US') + ' ⇐ ' + aft.toLocaleString('en-US') + ' S.P) · الفواتير القديمة ما بتتغيّر.',
      ifKeep: up ? 'الأسعار بتضلّ متل ما هي، والفرق ' + a + '% بيضلّ عليك بكلّ قبض بالليرة لحدّ ما تعتمد.' : 'الأسعار بتضلّ متل ما هي، والزبون بالليرة بيدفع أعلى من السوق بـ' + a + '%.'
    };
  }
  function adviceHTML(p, compact) {
    var a = advise(p, state.rows, state.rate); if (!a) return '';
    var V = { approve: ['✅', 'التوصية: اعتمد', '#166534', '#f0fdf4'], keep: ['⏸️', 'التوصية: أبقِ المعتمد', '#334155', '#f8fafc'], wait: ['⏳', 'التوصية: استنى القراءة الجاية', '#92400e', '#fffbeb'] }[a.verdict];
    var dir = a.sdir > 0 ? '<b style="color:#D5001C">▲ صعود</b>' : a.sdir < 0 ? '<b style="color:#166534">▼ نزول</b>' : '<b style="color:#64748b">● ثابت</b>';
    var trend = dir + (a.streak > 1 ? ' (' + a.streak + ' قراءات ورا بعض)' : '') + (a.flips ? ' · <b style="color:#b45309">متذبذب</b>' : '');
    if (compact) return '<div data-fx-advice="' + a.verdict + '" style="margin-top:4px;font-size:12px;color:' + V[2] + '">' + V[0] + ' ' + V[1] + ' — ' + esc(a.why) + '</div>';
    var row = function (k, v) { return '<div style="display:flex;gap:6px;padding:2px 0"><span style="color:#64748b;min-width:92px">' + k + '</span><span>' + v + '</span></div>'; };
    return '<div data-fx-advice="' + a.verdict + '" style="margin-top:8px;border:1px solid #e5e7eb;border-radius:10px;padding:8px 10px;background:' + V[3] + ';font-size:12.5px">' +
      '<div style="font-weight:900;color:' + V[2] + '">' + V[0] + ' ' + V[1] + '</div><div style="margin:2px 0 6px">' + esc(a.why) + '</div>' +
      row('اتّجاه السوق', trend) +
      row('السوق ↔ المعتمد', '<b dir="ltr">' + (a.gap > 0 ? '+' : '') + a.gap + '%</b> (' + (a.up ? 'السوق أعلى' : a.gap < 0 ? 'السوق أدنى' : 'متساويين') + ')') +
      row('أعلى/أدنى أسبوع', '<b dir="ltr">' + esc(a.hi) + '</b> / <b dir="ltr">' + esc(a.lo) + '</b>') +
      (a.buy != null || a.sell != null ? row('شراء · مبيع', '<b dir="ltr">' + esc(a.buy != null ? a.buy : '—') + '</b> · <b dir="ltr">' + esc(a.sell != null ? a.sell : '—') + '</b>' + (a.buy != null && a.sell != null ? ' (الفرق ' + esc(Math.round((a.sell - a.buy) * 100) / 100) + ')' : '')) : '') +
      row('لو اعتمدت', esc(a.ifApprove)) + row('لو أبقيت', esc(a.ifKeep)) +
      '<div style="font-size:11px;color:#64748b;margin-top:4px">التوصية رأي بس — القرار إلك.</div></div>';
  }
  var CITY = { damascus: 'دمشق', aleppo: 'حلب', homs: 'حمص', hama: 'حماة', idlib: 'إدلب', latakia: 'اللاذقية', tartus: 'طرطوس', daraa: 'درعا', deir_ez_zor: 'دير الزور', raqqa: 'الرقة', hasakah: 'الحسكة', qamishli: 'القامشلي' };
  function cityOf(m) { return m ? (CITY[m] || m) : ''; }
  function homeCardHTML() {
    var mv = state.move || {}, r = state.rate || g.GMT_DEFAULT_RATE || 140;
    var reads = (state.rows || []).filter(function (x) { return x.raw != null && x.status !== 'error'; }).slice(0, 14).reverse();
    var lastRead = (state.rows || []).filter(function (x) { return x.raw != null && x.status !== 'error'; })[0];
    var when = lastRead && (lastRead.fetched_at || lastRead.decided_at) ? new Date(lastRead.fetched_at || lastRead.decided_at).toLocaleString('ar', { weekday: 'short', hour: '2-digit', minute: '2-digit' }) : '';
    var dirTxt = mv.prev == null ? '<span style="color:#64748b;font-weight:800">● أوّل قراءة</span>'
      : mv.dir > 0 ? '<span style="color:#D5001C;font-weight:900">▲ صعود ' + Math.abs(mv.pct) + '%</span>'
      : mv.dir < 0 ? '<span style="color:#166534;font-weight:900">▼ نزول ' + Math.abs(mv.pct) + '%</span>'
      : '<span style="color:#64748b;font-weight:900">● ثابت</span>';
    var pend = state.pending ? '<div data-fx-home-pend style="margin-top:8px;background:#fff7ed;border:1px solid #fed7aa;border-radius:10px;padding:6px 10px;font-size:12.5px;font-weight:800;color:#9a3412">🔔 سعر مقترح ' + esc(state.pending.proposed) + ' S.P بانتظار قرارك — اضغط للاعتماد' + adviceHTML(state.pending, true) + '</div>' : '';
    return '<button type="button" data-fx-home-card onclick="GMTFx.openPanel()" style="all:unset;box-sizing:border-box;display:block;width:100%;cursor:pointer;background:#fff;border:1.5px solid #e5e7eb;border-radius:16px;padding:12px 14px;margin-bottom:12px;box-shadow:0 1px 3px rgba(0,0,0,.05)" aria-label="سعر الصرف — فتح لوحة الصرف">' +
      '<div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap">' +
        '<div style="flex:1;min-width:150px"><div style="font-size:12px;font-weight:800;color:#5b6472">💱 سعر الصرف <span data-fx-home-mode>' + (state.manual ? '(يدوي)' : '(آلي)') + '</span></div>' +
          '<div style="font-size:26px;font-weight:900;color:#0f1219;line-height:1.25" dir="ltr">1$ = <span data-fx-home-rate>' + esc(Number(r).toLocaleString('en-US')) + '</span> S.P</div></div>' +
        '<div style="min-width:130px"><div style="font-size:12px;font-weight:800;color:#5b6472">السوق' + (lastRead && lastRead.market ? ' (' + esc(cityOf(lastRead.market)) + ')' : '') + (mv.last != null ? ': <b dir="ltr" style="color:#0f1219">' + esc(Number(mv.last).toLocaleString('en-US')) + '</b>' : '') + '</div>' +
          '<div data-fx-home-move style="font-size:15px">' + dirTxt + '</div>' + (when ? '<div style="font-size:11px;color:#64748b">آخر قراءة: ' + esc(when) + '</div>' : '') + '</div>' +
        '<div data-fx-home-spark>' + spark(reads.map(function (x) { return Number(x.raw); })) + '</div>' +
      '</div>' + pend + '</button>';
  }
  function homeCard() { return isAdmin() ? '<section data-fx-home aria-label="سعر الصرف">' + homeCardHTML() + '</section>' : ''; }
  function paintHome() { var els = doc.querySelectorAll('[data-fx-home]'); for (var i = 0; i < els.length; i++) els[i].innerHTML = homeCardHTML(); }
  /* (HOME-F21 · seq 2910 «ما في مانع يكون عندهم سعر الصرف … بس ما فيه يعدّل») للموظّف: رقم للقراءة بس، بلا لوحة ولا توصية ولا سعر سوق */
  function roTxt() { return 'سعر الصرف: 1$ = <b dir="ltr">' + esc(Number(state.rate || g.GMT_DEFAULT_RATE || 140).toLocaleString('en-US')) + '</b> ل.س'; }
  function staffLine() { return '<span data-fx-ro>' + roTxt() + '</span>'; }
  function paintRo() { var e = doc.querySelectorAll('[data-fx-ro]'); for (var i = 0; i < e.length; i++) e[i].innerHTML = roTxt(); }
  doc.addEventListener('gmt-fx-change', paintRo); ready.then(paintRo);
  doc.addEventListener('gmt-fx-change', paintHome);
  /* (seq 2861) صفحة مفتوحة طول النهار (نقطة البيع) كانت تضلّ على سعر وقت ما انفتحت، والسعر المعتمد الجديد ما بيوصلها إلّا بإعادة التحميل.
     هلّق كلّ صفحة بتاخده لحالها: كلّ ١٠ دقايق وهي قدّامك · لمّا ترجعلها بعد ٣ دقايق · ولمّا يرجع النت. الفاتورة المفتوحة بالليرة سعرها ما بيتغيّر (gmt-fx-change بالصفحة) */
  function auto(minAge) {
    if (autoBusy || doc.visibilityState !== 'visible' || g.navigator.onLine === false || Date.now() - okAt < minAge) return;
    autoBusy = true; var end = function () { autoBusy = false; }; load().then(end, end);
  }
  setInterval(function () { auto(0); }, 600000);
  doc.addEventListener('visibilitychange', function () { auto(180000); });
  g.addEventListener('online', function () { setTimeout(function () { auto(180000); }, 1500); });
  /* (المالك seq 2078) «الفواتير اللي بتنحط فوراً يقلي كم بتساوي بالدولار إذا كانت ليرة سوري»:
     أيّ خانة مبلغ عليها data-fx-usd-hint="<محدّد خانة العملة>" (واختياري data-fx-rate-from="<محدّد خانة السعر>")
     ⇐ تحتها سطر حيّ «≈ $X» لما العملة ليرة — بسعر الخانة إذا انكتب، وإلا بسعر الإدارة. */
  function usdHint(inp) {
    try {
      var curSel = inp.getAttribute('data-fx-usd-hint'), curEl = curSel ? doc.querySelector(curSel) : null;
      var cur = String(curEl ? curEl.value : (inp.getAttribute('data-fx-cur') || 'syp')).toLowerCase();
      var rSel = inp.getAttribute('data-fx-rate-from'), rEl = rSel ? doc.querySelector(rSel) : null;
      var rate = (rEl && Number(rEl.value) > 0) ? Number(rEl.value) : (state.rate || g.GMT_DEFAULT_RATE || 140);
      var amt = Number(inp.value) || 0, out = inp.nextElementSibling && inp.nextElementSibling.hasAttribute('data-fx-usd-out') ? inp.nextElementSibling : null;
      if (!out) { out = doc.createElement('div'); out.setAttribute('data-fx-usd-out', ''); out.style.cssText = 'font-size:12.5px;font-weight:900;color:#0f766e;margin-top:4px;direction:rtl'; inp.insertAdjacentElement('afterend', out); }
      out.textContent = (cur === 'syp' && amt > 0) ? '≈ $' + (Math.round(amt / rate * 100) / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' بالدولار' : '';
    } catch (_) {}
  }
  doc.addEventListener('input', function (e) { var t = e.target; if (!t || !t.closest) return; if (t.hasAttribute && t.hasAttribute('data-fx-usd-hint')) usdHint(t); else { var all = doc.querySelectorAll('[data-fx-usd-hint]'); for (var i = 0; i < all.length; i++) { var sel = all[i].getAttribute('data-fx-usd-hint'), rs = all[i].getAttribute('data-fx-rate-from'); if ((sel && t.matches(sel)) || (rs && t.matches(rs))) usdHint(all[i]); } } }, true);
  doc.addEventListener('change', function (e) { var t = e.target; if (!t || !t.matches) return; var all = doc.querySelectorAll('[data-fx-usd-hint]'); for (var i = 0; i < all.length; i++) { var sel = all[i].getAttribute('data-fx-usd-hint'); if (sel && t.matches(sel)) usdHint(all[i]); } }, true);
  function mountChip() {
    if (chip || !doc.body || !isAdmin() || !/(^|\/)(home\.html)?$/.test(location.pathname.replace(/index\.html$/, 'home.html'))) return;
    chip = doc.createElement('button'); chip.type = 'button'; chip.id = 'gmt-fx-chip'; chip.setAttribute('data-keep-fab', '1');
    chip.style.cssText = 'position:fixed;bottom:60px;left:14px;z-index:9000;display:inline-flex;align-items:center;border:0;border-radius:999px;background:#fff;color:#0f1219;padding:7px 12px;font-weight:900;font-size:12.5px;box-shadow:0 4px 14px rgba(0,0,0,.22);cursor:pointer;font-family:inherit;border:1px solid #e2e8f0';
    chip.addEventListener('click', openPanel); doc.body.appendChild(chip); paintChip();
    try { if (/[?&]fx=1(&|$)/.test(location.search)) openPanel(); } catch (_) {}
  }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', function () { setTimeout(mountChip, 700); }); else setTimeout(mountChip, 700);

  g.GMTFx = { rate: function () { return state.rate || g.GMT_DEFAULT_RATE || 140; }, state: function () { return state; }, ready: ready, load: load, openPanel: openPanel, homeCard: homeCard, staffLine: staffLine, usdHint: usdHint, sypOf: sypOf, rateAt: rateAt, rateFor: rateFor, units: loadUnits, disp: disp, setDisp: setDisp, money: money, toggleHTML: toggleHTML, paintToggle: paintToggle, MIN: MIN, MAX: MAX, _advise: advise, _parse: parseNum };
})(window);
