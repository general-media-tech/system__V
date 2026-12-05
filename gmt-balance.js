/* (BAL-B1 · BAL-F01/F02 · seq A1177) «بس نجرد كل المخزون … فواتير التسوية هي الإدخالات الحالية … آخر السنة موازنة عامة … العجز والنقص والربح»
   📊 الموازنة: لقطة مخزون (افتتاحي/ختامي/يدوي) ⇐ لكلّ فرع ومنتج: البداية + شراء ± نقل − مبيعات + مرتجعات ± تسويات الجرد ± تعديلات = المتوقَّع
   مقابل الحالي. «فرق السجلّ» ≠ 0 ⇐ كمّية تغيّرت بلا سطر بسجلّ الحركة (خلل لازم ينفحص).
   القاعدة: gmt_stock_snapshot · gmt_stock_balance · gmt_stock_snapshot_void (tools/sql/a1342_bal_snapshots.sql) — اللقطة إضافة فقط، الغلط ⇐ «إلغاء بسبب».
   GMTBalance.open({ operator, branches:[{key,name}] }) */
(function (global) {
  'use strict';
  var doc = global.document;
  var BR = { haleb: 'حلب', homs: 'حمص', daraa: 'درعا', china: 'بالطريق — الصين', germany: 'بالطريق — ألمانيا', fakhouri: 'الفاخوري', hny_sbyl: 'هاني سبيل', sarmada: 'سرمدا', kurani: 'الكوراني' };
  var KIND = { opening: '🟢 افتتاحي', closing: '🔴 ختامي', manual: '📸 يدوي', monthly: '🗓️ شهري' };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function n(v) { var x = Number(v); return isFinite(x) ? x : 0; }
  function fmt(v) { v = n(v) + 0; if (Math.abs(v) < 1e-9) v = 0; return (Math.round(v * 100) / 100).toLocaleString('en-US'); }
  function sg(v) { v = n(v); return v > 0 ? '+' + fmt(v) : v < 0 ? '−' + fmt(-v) : '0'; }
  function money(v) { return fmt(Math.round(n(v))) + '$'; }
  function brName(k) { return BR[k] || k; }
  async function rest(method, path, body) {
    var M = global.GMT_DB && GMT_DB.MAIN; if (!M) throw new Error('إعدادات القاعدة ما انحمّلت');
    var r = await fetch(M.url + '/rest/v1/' + path, { method: method, headers: Object.assign({ apikey: M.key, Authorization: 'Bearer ' + M.key, 'Content-Type': 'application/json' }, method === 'GET' ? {} : { Prefer: 'return=representation' }), body: body ? JSON.stringify(body) : undefined });
    var t = await r.text(), j = null; try { j = t ? JSON.parse(t) : null; } catch (_) {}
    if (!r.ok) throw new Error((j && (j.message || j.hint)) || ('HTTP ' + r.status));
    return j;
  }
  function css() {
    if (doc.getElementById('gmt-bal-css')) return;
    var s = doc.createElement('style'); s.id = 'gmt-bal-css';
    s.textContent =
      '#gmt-bal{position:fixed;inset:0;z-index:2147483000;background:#f3f4f6;display:flex;flex-direction:column;direction:rtl;font-family:Cairo,Tajawal,system-ui,sans-serif;color:#0f1219}' +
      '#gmt-bal .top{display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:10px 12px;background:#fff;border-bottom:1px solid #e5e7eb}#gmt-bal .top b{font-size:15px;flex:1;min-width:160px}' +
      '#gmt-bal button,#gmt-bal select,#gmt-bal input{font-family:inherit;font-size:12.5px;border:1.5px solid #d1d5db;border-radius:9px;background:#fff;padding:6px 9px;min-width:0}#gmt-bal button{font-weight:800;cursor:pointer}' +
      '#gmt-bal button.p{background:#1d4ed8;border-color:#1d4ed8;color:#fff}#gmt-bal button.g{background:#047857;border-color:#047857;color:#fff}#gmt-bal[aria-busy=true] button{opacity:.55;cursor:progress}' +
      '#gmt-bal .bar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:8px 12px;background:#fff;border-bottom:1px solid #e5e7eb}#gmt-bal .bar input[type=search]{flex:1 1 180px}' +
      '#gmt-bal .body{flex:1;overflow:auto;padding:10px 12px 40px}' +
      '#gmt-bal .cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;margin-bottom:10px}#gmt-bal .cd{background:#fff;border:1px solid #e5e7eb;border-radius:14px;padding:10px 12px}' +
      '#gmt-bal .cd small{display:block;color:#6b7280;font-weight:700;font-size:11.5px}#gmt-bal .cd b{font-size:19px;font-weight:900}#gmt-bal .cd.r b{color:#b91c1c}#gmt-bal .cd.k b{color:#047857}#gmt-bal .cd.o b{color:#b45309}' +
      '#gmt-bal .ex{font-size:12px;color:#374151;background:#fff;border:1px dashed #cbd5e1;border-radius:12px;padding:8px 12px;margin-bottom:10px;line-height:1.8}' +
      '#gmt-bal .tw{overflow:auto;background:#fff;border:1px solid #e5e7eb;border-radius:12px;margin-bottom:12px;max-width:100%}' +
      '#gmt-bal table{border-collapse:collapse;width:100%;font-size:12px;white-space:nowrap}#gmt-bal th,#gmt-bal td{border-bottom:1px solid #f1f5f9;padding:5px 8px;text-align:center}#gmt-bal th{background:#f8fafc;font-size:11px;color:#475569;position:sticky;top:0}' +
      '#gmt-bal td.nm{text-align:right;white-space:normal;min-width:150px;font-weight:700}#gmt-bal td.m{color:#b91c1c;font-weight:800}#gmt-bal td.pl{color:#1d4ed8;font-weight:800}#gmt-bal td.bad{background:#fef2f2;color:#b91c1c;font-weight:900}#gmt-bal tr.tot td{font-weight:900;background:#f8fafc}' +
      '#gmt-bal .chips{display:flex;gap:6px;flex-wrap:wrap}#gmt-bal .chips button{border-radius:999px;padding:4px 10px}#gmt-bal .chips button.on{background:#0f172a;color:#fff;border-color:#0f172a}' +
      '#gmt-bal .msg{font-size:12px;font-weight:800;color:#374151;padding:2px 12px}#gmt-bal .em{padding:30px 10px;text-align:center;color:#475569;line-height:2}' +
      '#gmt-bal .vd{font-size:11px;color:#b91c1c;font-weight:800}';
    doc.head.appendChild(s);
  }
  function close() { var o = doc.getElementById('gmt-bal'); if (o) o.remove(); }

  async function open(ctx) {
    ctx = ctx || {}; css(); close();
    var root = doc.createElement('div'); root.id = 'gmt-bal'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true');
    root.setAttribute('data-gmt-modal', ''); root.setAttribute('data-keep-fab', '1'); root._gmtClose = close;   /* زرّ رجوع الهاتف بيسكّرها (الملحق «ح» ١) */
    root.innerHTML = '<div class="top"><button type="button" data-x aria-label="رجوع">→ رجوع</button><b>📊 الموازنة — من اللقطة لهلّق</b>' +
      '<button type="button" class="g" data-snap>📸 لقطة جديدة…</button><button type="button" data-csv>⬇️ Excel</button><button type="button" data-print>🖨️ طباعة</button></div>' +
      '<div class="bar"><select data-s aria-label="اللقطة"></select><select data-b aria-label="الفرع"><option value="">كلّ الفروع</option></select>' +
      '<input type="search" data-q placeholder="بحث: اسم · باركود"><div class="chips" data-f>' +
      '<button type="button" data-k="moved" class="on">فيه حركة</button><button type="button" data-k="short">🔻 عجز</button><button type="button" data-k="over">🔺 زيادة</button><button type="button" data-k="gap">⚠️ فرق بالسجلّ</button><button type="button" data-k="all">الكلّ</button></div>' +
      '<button type="button" data-void hidden>🚫 إلغاء اللقطة…</button></div>' +
      '<div class="msg" data-msg></div><div class="body" data-body><div class="em">⏳ جارٍ التحميل…</div></div>';
    doc.body.appendChild(root);
    var $ = function (s) { return root.querySelector(s); };
    var S = { snaps: [], snap: null, rows: [], f: 'moved', q: '', b: '' };
    var busy = false;
    function guard(fn) { return async function () { if (busy) return; busy = true; root.setAttribute('aria-busy', 'true'); try { return await fn.apply(this, arguments); } catch (e) { say('❌ ' + (e && e.message || e)); } finally { busy = false; root.removeAttribute('aria-busy'); } }; }
    function say(t) { $('[data-msg]').textContent = t || ''; }
    function audit(action, reason) { try { if (global.GMTAudit && GMTAudit.log) GMTAudit.log({ action: action, entity: 'gmt_stock_snapshots', entityId: S.snap && S.snap.id, entityName: S.snap && S.snap.label, reason: reason }); } catch (_) {}
      try { if (global.GMTOpLog && GMTOpLog.log) GMTOpLog.log(action, reason); } catch (_) {} }
    $('[data-x]').onclick = function () { close(); if (ctx.onClose) ctx.onClose(); };

    async function loadSnaps(pick) {
      S.snaps = (await rest('GET', 'gmt_stock_snapshots?select=*&order=taken_at.desc&limit=100')) || [];
      var live = S.snaps.filter(function (s) { return !s.voided_at; });
      $('[data-s]').innerHTML = S.snaps.length ? S.snaps.map(function (s) {
        return '<option value="' + s.id + '">' + (s.voided_at ? '🚫 ' : '') + esc(KIND[s.kind] || s.kind) + ' · ' + esc(s.label) + ' · ' + esc(String(s.taken_at).slice(0, 16).replace('T', ' ')) + '</option>'; }).join('') : '<option value="">— ما في لقطات —</option>';
      var s = (pick && S.snaps.find(function (x) { return String(x.id) === String(pick); })) || live.find(function (x) { return x.kind === 'opening'; }) || live[0] || null;
      S.snap = s; if (s) $('[data-s]').value = String(s.id);
    }
    async function loadBal() {
      if (!S.snap) { S.rows = []; paint(); return; }
      say('⏳ حساب الموازنة…');
      var r = await rest('POST', 'rpc/gmt_stock_balance', { p_snapshot: S.snap.id, p_to: null, p_branch: null });
      S.rows = Array.isArray(r) ? r : [];
      var bs = {}; S.rows.forEach(function (x) { bs[x.branch_key] = 1; }); Object.keys(S.snap.totals || {}).forEach(function (k) { bs[k] = 1; });
      $('[data-b]').innerHTML = '<option value="">كلّ الفروع</option>' + Object.keys(bs).sort().map(function (k) { return '<option value="' + esc(k) + '"' + (S.b === k ? ' selected' : '') + '>' + esc(brName(k)) + '</option>'; }).join('');
      say(''); paint();
    }
    function moved(x) { return n(x.purchase) || n(x.transfer_in) || n(x.transfer_out) || n(x.sales) || n(x.returns) || n(x.settle_up) || n(x.settle_down) || n(x.manual) || n(x.gap); }
    function pass(x) {
      if (S.b && x.branch_key !== S.b) return false;
      var f = S.f; if (f === 'moved' && !moved(x)) return false; if (f === 'short' && !(n(x.settle_down) < 0)) return false; if (f === 'over' && !(n(x.settle_up) > 0)) return false; if (f === 'gap' && !n(x.gap)) return false;
      if (S.q) { var t = (String(x.product_name || '') + ' ' + String(x.product_id || '')).toLowerCase(); if (t.indexOf(S.q.toLowerCase()) < 0) return false; }
      return true;
    }
    function sum(rows, k) { return rows.reduce(function (s, x) { return s + n(x[k]); }, 0); }
    function val(rows, k) { return rows.reduce(function (s, x) { return s + n(x[k]) * n(x.cost_price); }, 0); }
    var COLS = [['opening', 'البداية'], ['purchase', '+ شراء'], ['transfer_in', '+ نقل وارد'], ['transfer_out', '− نقل صادر'], ['sales', '− مبيعات'], ['returns', '+ مرتجع'], ['settle_down', '🔻 عجز الجرد'], ['settle_up', '🔺 زيادة الجرد'], ['manual', '± تعديل'], ['expected', '= المتوقَّع'], ['current_qty', 'الحالي'], ['gap', '⚠️ فرق السجلّ']];
    function cell(k, v) { v = n(v); var c = k === 'gap' && v ? 'bad' : (k === 'settle_down' || k === 'transfer_out' || k === 'sales') && v < 0 ? 'm' : (k === 'settle_up' || k === 'purchase' || k === 'transfer_in') && v > 0 ? 'pl' : ''; return '<td class="' + c + '">' + (k === 'opening' || k === 'expected' || k === 'current_qty' ? fmt(v) : (v ? sg(v) : '·')) + '</td>'; }
    function paint() {
      var det = S.snap;
      $('[data-void]').hidden = !det || !!det.voided_at;
      if (!det) {
        $('[data-body]').innerHTML = '<div class="em">ما في لقطة مخزون لسّا.<br>بعد ما تخلص تسويات الفروع (حمص · درعا · حلب) خذ <b>«🟢 لقطة افتتاحي»</b> — هيّ نقطة البداية (طلبك: «فواتير التسوية هي الإدخالات الحاليّة»).<br>من بعدها كلّ شراء ونقل وبيع وجرد بينحسب لحالو، وآخر السنة <b>«🔴 لقطة ختامي»</b> بتطلّع العجز والزيادة.<br><br><button type="button" class="g" data-snap2>📸 خذ لقطة هلّق…</button></div>';
        var b2 = $('[data-snap2]'); if (b2) b2.onclick = $('[data-snap]').onclick; return;
      }
      var all = S.rows.filter(function (x) { return !S.b || x.branch_key === S.b; });
      var rows = S.rows.filter(pass).sort(function (a, b) { return (Math.abs(n(b.gap)) - Math.abs(n(a.gap))) || (n(a.settle_down) - n(b.settle_down)) || String(a.product_name).localeCompare(String(b.product_name), 'ar'); });
      var shortQ = -sum(all, 'settle_down'), shortV = -val(all, 'settle_down'), overQ = sum(all, 'settle_up'), overV = val(all, 'settle_up'), gaps = all.filter(function (x) { return n(x.gap); }).length;
      var cards = '<div class="cards">' +
        '<div class="cd"><small>البداية (' + esc(String(det.taken_at).slice(0, 10)) + ')</small><b>' + fmt(sum(all, 'opening')) + '</b> قطعة · ' + money(val(all, 'opening')) + '</div>' +
        '<div class="cd"><small>الحالي</small><b>' + fmt(sum(all, 'current_qty')) + '</b> قطعة · ' + money(val(all, 'current_qty')) + '</div>' +
        '<div class="cd r"><small>🔻 عجز الجرد</small><b>' + fmt(shortQ) + '</b> قطعة · ' + money(shortV) + '</div>' +
        '<div class="cd k"><small>🔺 زيادة الجرد</small><b>' + fmt(overQ) + '</b> قطعة · ' + money(overV) + '</div>' +
        '<div class="cd ' + (gaps ? 'r' : 'k') + '"><small>سلامة السجلّ</small><b>' + (gaps ? '⚠️ ' + gaps : '✅') + '</b> ' + (gaps ? 'منتج تغيّر بلا سطر' : 'كلّ تغيير مسجّل') + '</div></div>';
      var ex = '<div class="ex"><b>شو هاد؟</b> لكلّ منتج بكلّ فرع: البداية من اللقطة «' + esc(det.label) + '» + الشراء والنقل الوارد والمرتجع − النقل الصادر والمبيعات ± فواتير التسوية (الجرد) ± التعديلات اليدويّة = المتوقَّع. ' +
        'العجز والزيادة = فواتير التسوية من الجرد بعد اللقطة · القيمة بالكلفة. «فرق السجلّ» لازم يكون صفر — غيره يعني كمّية تغيّرت بلا أثر (بلّغ).' +
        (det.voided_at ? '<div class="vd">🚫 هاللقطة ملغاة: ' + esc(det.void_reason || '') + ' — ' + esc(det.voided_by || '') + '</div>' : '') +
        '<div style="color:#64748b">📸 ' + esc(KIND[det.kind] || det.kind) + ' · أخدها ' + esc(det.taken_by || '—') + ' · ' + esc(String(det.taken_at).slice(0, 16).replace('T', ' ')) + ' · بصمة ' + esc(String(det.hash || '').slice(0, 8)) + (det.note ? ' · ' + esc(det.note) : '') + '</div></div>';
      /* ملخّص الفروع */
      var bk = {}; all.forEach(function (x) { (bk[x.branch_key] = bk[x.branch_key] || []).push(x); });
      var bt = '<div class="tw"><table data-bal-branches><tr><th>الفرع</th>' + COLS.map(function (c) { return '<th>' + c[1] + '</th>'; }).join('') + '<th>قيمة العجز</th></tr>' +
        Object.keys(bk).sort().map(function (k) { var r = bk[k]; return '<tr><td class="nm">' + esc(brName(k)) + '</td>' + COLS.map(function (c) { return cell(c[0], sum(r, c[0])); }).join('') + '<td class="m">' + money(-val(r, 'settle_down')) + '</td></tr>'; }).join('') + '</table></div>';
      var pt = '<div class="tw"><table data-bal-rows><tr><th>المنتج</th><th>الفرع</th>' + COLS.map(function (c) { return '<th>' + c[1] + '</th>'; }).join('') + '</tr>' +
        rows.slice(0, 600).map(function (x) { return '<tr><td class="nm">' + esc(x.product_name) + '</td><td>' + esc(brName(x.branch_key)) + '</td>' + COLS.map(function (c) { return cell(c[0], x[c[0]]); }).join('') + '</tr>'; }).join('') +
        (rows.length ? '' : '<tr><td colspan="14" class="em">ما في شي بهالفلتر.</td></tr>') + '</table></div>' + (rows.length > 600 ? '<div class="msg">عرض أوّل ٦٠٠ من ' + rows.length + ' — استعمل البحث أو الفرع أو ⬇️ Excel للكلّ</div>' : '');
      $('[data-body]').innerHTML = cards + ex + bt + pt;
    }
    function csv() {
      var rows = S.rows.filter(pass), H = ['المنتج', 'المعرّف', 'الفرع'].concat(COLS.map(function (c) { return c[1]; })).concat(['الكلفة', 'قيمة العجز']);
      var q = function (v) { v = v == null ? '' : String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
      return '﻿' + [H].concat(rows.map(function (x) { return [x.product_name, x.product_id, brName(x.branch_key)].concat(COLS.map(function (c) { return n(x[c[0]]); })).concat([n(x.cost_price), Math.round(-n(x.settle_down) * n(x.cost_price) * 100) / 100]); })).map(function (r) { return r.map(q).join(','); }).join('\n');
    }
    $('[data-csv]').onclick = function () {
      if (!S.snap) { say('ما في لقطة'); return; }
      var t = csv(); root._lastCsv = t;
      try { var a = doc.createElement('a'); a.href = URL.createObjectURL(new Blob([t], { type: 'text/csv;charset=utf-8' })); a.download = 'الموازنة-' + String(S.snap.label).replace(/[\\/:*?"<>|]/g, '_') + '.csv'; doc.body.appendChild(a); a.click(); a.remove(); } catch (_) {}
      say('⬇️ انحفظ ملف Excel (' + S.rows.filter(pass).length + ' سطر)');
    };
    $('[data-print]').onclick = function () {
      if (!S.snap) return; var w = global.open('', '_blank'); if (!w) { say('⚠️ اسمح بالنوافذ المنبثقة للطباعة'); return; }
      var body = $('[data-body]').innerHTML;
      w.document.write('<!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8"><title>الموازنة — ' + esc(S.snap.label) + '</title><style>body{font-family:Cairo,Tahoma,sans-serif;margin:12px;color:#111}table{border-collapse:collapse;width:100%;font-size:10.5px;margin-bottom:12px}th,td{border:1px solid #ccc;padding:3px 5px;text-align:center}td.nm{text-align:right}.cards{display:flex;gap:8px;flex-wrap:wrap}.cd{border:1px solid #ccc;border-radius:8px;padding:6px 10px}.cd small{display:block;color:#555}.m,.bad{color:#b91c1c;font-weight:800}.pl{color:#1d4ed8}.ex{font-size:11px;margin:8px 0}button{display:none}@media print{tr{page-break-inside:avoid}}</style></head><body><h2>📊 الموازنة — ' + esc(S.snap.label) + (S.b ? ' · ' + esc(brName(S.b)) : '') + '</h2><div>' + new Date().toLocaleString('ar-SY') + '</div>' + body + '<script>print()<\/script></body></html>');
      w.document.close();
    };
    $('[data-snap]').onclick = guard(async function () {
      if (global.GMTRole && GMTRole.isAdmin && !GMTRole.isAdmin()) { say('🔒 للأدمن بس'); return; }
      var lbl = global.GMTAsk && GMTAsk.prompt ? await GMTAsk.prompt('اسم اللقطة', { title: '📸 لقطة مخزون جديدة', okText: 'التالي', suggest: ['افتتاحي بعد تسويات الفروع', 'افتتاحي ٢٠٢٧', 'ختامي ٢٠٢٦', 'نهاية الشهر'] }) : global.prompt('اسم اللقطة');
      if (lbl == null || !String(lbl).trim()) return; lbl = String(lbl).trim();
      var kind = /افتتاح/.test(lbl) ? 'opening' : /ختام/.test(lbl) ? 'closing' : /شهر/.test(lbl) ? 'monthly' : 'manual';
      say('⏳ عم تنأخد لقطة كلّ الفروع…');
      var r = await rest('POST', 'rpc/gmt_stock_snapshot', { p_label: lbl, p_kind: kind, p_by: ctx.operator || 'الأدمن', p_note: null });
      var id = r && r.id; audit('stock_snapshot', lbl + ' · ' + (KIND[kind] || kind));
      await loadSnaps(id); await loadBal();
      var t = r && r.totals || {}; say('✅ انأخدت «' + lbl + '» (' + (KIND[kind] || kind) + '): ' + Object.keys(t).map(function (k) { return brName(k) + ' ' + fmt(t[k].qty); }).join(' · ') + ' قطعة');
    });
    $('[data-void]').onclick = guard(async function () {
      if (!S.snap) return;
      var why = global.GMTAsk && GMTAsk.prompt ? await GMTAsk.prompt('ليش بدّك تلغيها؟ (بتضلّ محفوظة ومعلَّمة ملغاة)', { title: '🚫 إلغاء اللقطة «' + S.snap.label + '»', okText: 'إلغاء اللقطة', suggest: ['انأخدت قبل ما تخلص التسويات', 'لقطة تجريبية', 'انأخدت بالغلط'] }) : global.prompt('سبب الإلغاء');
      if (why == null || !String(why).trim()) return;
      await rest('POST', 'rpc/gmt_stock_snapshot_void', { p_id: S.snap.id, p_reason: String(why).trim(), p_by: ctx.operator || 'الأدمن' });
      audit('stock_snapshot_void', S.snap.label + ' — ' + why);
      await loadSnaps(S.snap.id); await loadBal(); say('🚫 انلغت اللقطة — بتضلّ بالقائمة معلَّمة');
    });
    $('[data-s]').onchange = guard(async function () { var v = this.value; S.snap = S.snaps.find(function (x) { return String(x.id) === v; }) || null; await loadBal(); });
    $('[data-b]').onchange = function () { S.b = this.value; paint(); };
    $('[data-q]').oninput = function () { S.q = this.value.trim(); paint(); };
    $('[data-f]').onclick = function (e) { var b = e.target.closest('[data-k]'); if (!b) return; S.f = b.getAttribute('data-k'); root.querySelectorAll('[data-f] [data-k]').forEach(function (x) { x.classList.toggle('on', x === b); }); paint(); };
    try { await loadSnaps(ctx.pick); await loadBal(); } catch (e) { $('[data-body]').innerHTML = '<div class="em">❌ تعذّر التحميل: ' + esc(e && e.message || e) + '</div>'; }
  }
  global.GMTBalance = { open: open, close: close };
})(window);
