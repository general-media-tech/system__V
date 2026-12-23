/* (BAL-B1 · BAL-F01/F02 · seq A1177) «بس نجرد كل المخزون … فواتير التسوية هي الإدخالات الحالية … آخر السنة موازنة عامة … العجز والنقص والربح»
   📊 الموازنة: لقطة مخزون (افتتاحي/ختامي/يدوي) ⇐ لكلّ فرع ومنتج: البداية + شراء ± نقل − مبيعات + مرتجعات ± تسويات الجرد ± تعديلات = المتوقَّع
   مقابل الحالي. «فرق السجلّ» ≠ 0 ⇐ كمّية تغيّرت بلا سطر بسجلّ الحركة (خلل لازم ينفحص).
   القاعدة: gmt_stock_snapshot · gmt_stock_balance · gmt_stock_snapshot_void (tools/sql/a1342_bal_snapshots.sql) — اللقطة إضافة فقط، الغلط ⇐ «إلغاء بسبب».
   (BAL-B2 · F03/F04 · D01 · seq A1344) تبويبات: 📋 الورقة · 🗂️ الأقسام · 🔻 العجز وأسبابه (تصنيف جماعي — gmt_stock_loss_classify) · ❔ بلا مستند
   + «حتى تاريخ» (ورقة شهريّة). التسوية بتنعرف من مصدرها (gmt_stock_move_kind) حتى لو انستلمت بنقطة البيع كنقل وارد.
   (BAL-B4 · F07/F11 · seq A1345) «🔒 إقفال الموازنة» (gmt_stock_close): لقطة ختامي + تجميد الورقة والعجز بأسبابه والنقل المعلّق (بصمة)
   ⇐ اللقطة الختاميّة بداية الفترة الجاية (افتتاحي ٢٠٢٧) · تبويب «🗄️ الإقفالات» (JSON/Excel للأرشيف) · «🚚 نقل معلّق» (طلع ولسّا ما وصل).
   إقفال المخزون هون — إقفال المال (السنة) بـgmt-books.js.
   GMTBalance.open({ operator }) */
(function (global) {
  'use strict';
  var doc = global.document;
  var BR = (function () { var o = (global.GMTBranch && global.GMTBranch.names) ? global.GMTBranch.names() : { haleb: 'حلب', homs: 'حمص', daraa: 'درعا', fakhouri: 'الفاخوري', hny_sbyl: 'هاني سبيل', sarmada: 'سرمدا' }; o.china = 'بالطريق — الصين'; o.germany = 'بالطريق — ألمانيا'; return o; })();
  var LOSS = [['damaged', 'تالف'], ['ship_break', 'كسر بالشحن'], ['transfer_loss', 'ضياع بالنقل'], ['personal', 'استخدام شخصي'], ['gift', 'هديّة / عيّنة'], ['entry_error', 'خطأ عدّ أو إدخال'], ['unknown', 'غير معروف']];
  function lossName(k) { var f = LOSS.find(function (x) { return x[0] === k; }); return f ? f[1] : (k ? k : '❔ بلا سبب'); }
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
      '#gmt-bal .vd{font-size:11px;color:#b91c1c;font-weight:800}' +
      '#gmt-bal .tabs{display:flex;gap:4px;flex-wrap:wrap;padding:6px 12px 0;background:#fff;border-bottom:1px solid #e5e7eb}#gmt-bal .tabs button{border:0;border-bottom:3px solid transparent;border-radius:0;background:none;padding:7px 10px;color:#475569}#gmt-bal .tabs button.on{border-bottom-color:#1d4ed8;color:#1d4ed8}' +
      '#gmt-bal .bulk{display:flex;flex-wrap:wrap;gap:6px;align-items:center;background:#fff7ed;border:1px solid #fed7aa;border-radius:12px;padding:8px 10px;margin-bottom:10px;font-size:12px;font-weight:700}' +
      '#gmt-bal .rs{display:inline-block;border-radius:999px;padding:1px 8px;font-size:11px;font-weight:800;background:#f1f5f9;color:#334155}#gmt-bal .rs.no{background:#fef2f2;color:#b91c1c}' +
      '#gmt-bal td.ck{width:28px}#gmt-bal td.ck input{width:18px;height:18px}#gmt-bal .sub{font-size:11px;color:#64748b;font-weight:600}';
    doc.head.appendChild(s);
  }
  function close() { var o = doc.getElementById('gmt-bal'); if (o) o.remove(); }

  async function open(ctx) {
    ctx = ctx || {}; css(); close();
    var root = doc.createElement('div'); root.id = 'gmt-bal'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true');
    root.setAttribute('data-gmt-modal', ''); root.setAttribute('data-keep-fab', '1'); root._gmtClose = close;   /* زرّ رجوع الهاتف بيسكّرها (الملحق «ح» ١) */
    root.innerHTML = '<div class="top"><button type="button" data-x aria-label="رجوع">→ رجوع</button><b>📊 الموازنة — من اللقطة لهلّق</b>' +
      '<button type="button" class="g" data-snap>📸 لقطة جديدة…</button><button type="button" class="p" data-close hidden>🔒 إقفال الموازنة…</button><button type="button" data-csv>⬇️ Excel</button><button type="button" data-print>🖨️ طباعة</button></div>' +
      '<div class="bar"><select data-s aria-label="اللقطة"></select><select data-b aria-label="الفرع"><option value="">كلّ الفروع</option></select>' +
      '<input type="search" data-q placeholder="بحث: اسم · باركود"><div class="chips" data-f>' +
      '<button type="button" data-k="moved" class="on">فيه حركة</button><button type="button" data-k="short">🔻 عجز</button><button type="button" data-k="over">🔺 زيادة</button><button type="button" data-k="gap">⚠️ فرق بالسجلّ</button><button type="button" data-k="all">الكلّ</button></div>' +
      '<label class="sub" title="فارغ = لهلّق · تاريخ = ورقة لحدّ هاليوم (شهريّة)">حتى <input type="date" data-to></label><button type="button" data-void hidden>🚫 إلغاء اللقطة…</button></div>' +
      '<div class="tabs" data-t><button type="button" data-tab="sheet" class="on">📋 الورقة</button><button type="button" data-tab="cats">🗂️ الأقسام</button><button type="button" data-tab="loss">🔻 العجز وأسبابه <span data-nl></span></button><button type="button" data-tab="unsrc">❔ بلا مستند <span data-nu></span></button><button type="button" data-tab="pend">🚚 نقل معلّق <span data-np></span></button><button type="button" data-tab="arch">🗄️ الإقفالات <span data-na></span></button><button type="button" data-tab="boxes">📦 كراتين</button></div>' +
      '<div class="msg" data-msg></div><div class="body" data-body><div class="em">⏳ جارٍ التحميل…</div></div>';
    doc.body.appendChild(root);
    var $ = function (s) { return root.querySelector(s); };
    var S = { closings: [], closedFrom: {}, pend: null, snaps: [], snap: null, rows: [], f: 'moved', q: '', b: '', tab: 'sheet', to: '', mv: {}, sel: {} };
    var busy = false;
    function guard(fn) { return async function () { if (busy) return; busy = true; root.setAttribute('aria-busy', 'true'); try { return await fn.apply(this, arguments); } catch (e) { say('❌ ' + (e && e.message || e)); } finally { busy = false; root.removeAttribute('aria-busy'); } }; }
    function say(t) { $('[data-msg]').textContent = t || ''; }
    function audit(action, reason) { try { if (global.GMTAudit && GMTAudit.log) GMTAudit.log({ action: action, entity: 'gmt_stock_snapshots', entityId: S.snap && S.snap.id, entityName: S.snap && S.snap.label, reason: reason }); } catch (_) {}
      try { if (global.GMTOpLog && GMTOpLog.log) GMTOpLog.log(action, reason); } catch (_) {} }
    $('[data-x]').onclick = function () { close(); if (ctx.onClose) ctx.onClose(); };

    async function loadSnaps(pick) {
      S.snaps = (await rest('GET', 'gmt_stock_snapshots?select=*&order=taken_at.desc&limit=100')) || [];
      S.closings = (await rest('GET', 'gmt_stock_closings?select=id,closed_at,label,from_snapshot,to_snapshot,closed_by,note,summary,hash&order=closed_at.desc&limit=50')) || [];
      S.closedFrom = {}; S.closings.forEach(function (c) { S.closedFrom[c.from_snapshot] = c; });
      $('[data-na]').textContent = S.closings.length ? '(' + S.closings.length + ')' : '';
      var live = S.snaps.filter(function (s) { return !s.voided_at; });
      $('[data-s]').innerHTML = S.snaps.length ? S.snaps.map(function (s) {
        return '<option value="' + s.id + '">' + (s.voided_at ? '🚫 ملغاة · ' : S.closedFrom[s.id] ? '🔒 مقفولة · ' : '') + esc(KIND[s.kind] || s.kind) + ' · ' + esc(s.label) + ' · ' + esc(String(s.taken_at).slice(0, 16).replace('T', ' ')) + '</option>'; }).join('') : '<option value="">— ما في لقطات —</option>';
      var s = (pick && S.snaps.find(function (x) { return String(x.id) === String(pick); })) || live.find(function (x) { return (x.kind === 'opening' || x.kind === 'closing') && !S.closedFrom[x.id]; }) || live[0] || null;   /* بداية الفترة المفتوحة */
      S.snap = s; if (s) $('[data-s]').value = String(s.id);
    }
    /* (seq 2327) 🧊 مجمّد = وديعة/إعارة عند ناس: محسوبة على فرعها (حلب) بس برّاه ومو للبيع، ولمّا ترجع بترجع لعنده. ما بتغيّر المعادلة — بتنعرض لحالها */
    async function loadCus() {
      try {
        S.cus = (await rest('GET', 'gmt_custody?select=*&status=eq.open&limit=5000')) || []; S.cusCost = {};
        S.fz = null; if (!S.cus.length) return;
        if (!global.GMTCustody) await new Promise(function (ok, no) { var s = document.createElement('script'); s.src = 'gmt-custody.js?v=20261215b601'; s.onload = ok; s.onerror = function () { no(new Error('custody')); }; document.head.appendChild(s); });
        var ids = {}; S.cus.forEach(function (r) { (r.items || []).forEach(function (x) { ids[String(x.pid)] = 1; }); });
        ((await rest('GET', 'products?select=id,cost_price&id=in.(' + Object.keys(ids).map(encodeURIComponent).join(',') + ')')) || []).forEach(function (p) { S.cusCost[String(p.id)] = n(p.cost_price); });
      } catch (_) { S.cus = null; }
    }
    function frozen(b) { return S.cus && S.cus.length && global.GMTCustody ? global.GMTCustody.outOf(S.cus, function (id) { return (S.cusCost || {})[id] || 0; }, b || '') : null; }
    /* سطر ثابت بيترك أثر المجمّد مع اللقطة/الإقفال نفسه */
    function frozenNote() { var O = frozen(''); return O && O.heldQty ? '🧊 مجمّد عند ناس: ' + Object.keys(O.branches).filter(function (k) { return O.branches[k].held; }).map(function (k) { return brName(k) + ' ' + O.branches[k].held + ' قطعة (' + money(O.branches[k].heldValue) + ')'; }).join(' · ') : ''; }
    async function loadBal() {
      if (!S.snap) { S.rows = []; await loadCus(); paint(); return; }
      say('⏳ حساب الموازنة…');
      var r = await rest('POST', 'rpc/gmt_stock_balance', { p_snapshot: S.snap.id, p_to: pto(), p_branch: null }); S.mv = {}; S.sel = {};
      S.rows = Array.isArray(r) ? r : [];
      var bs = {}; S.rows.forEach(function (x) { bs[x.branch_key] = 1; }); Object.keys(S.snap.totals || {}).forEach(function (k) { bs[k] = 1; });
      $('[data-b]').innerHTML = '<option value="">كلّ الفروع</option>' + Object.keys(bs).sort().map(function (k) { return '<option value="' + esc(k) + '"' + (S.b === k ? ' selected' : '') + '>' + esc(brName(k)) + '</option>'; }).join('');
      try { S.pend = (await rest('POST', 'rpc/gmt_stock_pending_transfers', {})) || []; } catch (_) { S.pend = S.pend || []; }
      $('[data-np]').textContent = S.pend.length ? '(' + S.pend.length + ')' : '';
      await loadCus();
      say(''); if (S.tab === 'loss' || S.tab === 'unsrc') await loadMoves(S.tab === 'loss' ? 'loss' : 'unsourced'); paint();
      var bad = function (e) { say('⚠️ ما انقرت حركات النقص والحركات بلا مصدر — العدّاد مو كامل: ' + (e && e.message || e)); };   /* (SH-F29) كانت بتسكت والعدّاد يضلّ فاضي كأنّه صفر */
      loadMoves('loss').then(function () { counts(); }).catch(bad); loadMoves('unsourced').then(function () { counts(); }).catch(bad);
    }
    function pto() { return S.to ? S.to + 'T23:59:59' : null; }
    async function loadMoves(kind, force) {
      if (!S.snap) return [];
      if (!force && S.mv[kind]) return S.mv[kind];
      var r = await rest('POST', 'rpc/gmt_stock_moves_list', { p_snapshot: S.snap.id, p_to: pto(), p_branch: null, p_kind: kind });
      S.mv[kind] = Array.isArray(r) ? r : []; return S.mv[kind];
    }
    function counts() {
      var l = (S.mv.loss || []).filter(function (x) { return !x.loss_reason; }).length, u = (S.mv.unsourced || []).length;
      $('[data-nl]').textContent = S.mv.loss ? (l ? '(' + l + ' بلا سبب)' : '✓') : '';
      $('[data-nu]').textContent = S.mv.unsourced ? '(' + u + ')' : '';
    }
    function mpass(x) {
      if (S.b && x.branch_key !== S.b) return false;
      if (S.q && !txtHit(String(x.item_name || '') + ' ' + String(x.item_id || '') + ' ' + String(x.ref_label || '') + ' ' + String(x.user_name || ''))) return false;
      return true;
    }
    function when(t) { return esc(String(t || '').slice(0, 16).replace('T', ' ')); }
    function src(x) { return x.kind === 'settle' ? '🧾 تسوية ' + esc(x.ref_label || '') : '✏️ تعديل يدوي' + (x.user_name ? ' — ' + esc(x.user_name) : ''); }
    function moved(x) { return n(x.purchase) || n(x.transfer_in) || n(x.transfer_out) || n(x.sales) || n(x.returns) || n(x.settle_up) || n(x.settle_down) || n(x.manual) || n(x.gap); }
    /* (CAT-F02) البحث المشترك باسم المنتج/القسم — بلا الوحدة: النصّ الخام */
    function txtHit(t) { return global.GMTSuggest && GMTSuggest.hits ? GMTSuggest.hits(S.q, t) : t.toLowerCase().indexOf(S.q.toLowerCase()) >= 0; }
    function pass(x) {
      if (S.b && x.branch_key !== S.b) return false;
      var f = S.f; if (f === 'moved' && !moved(x)) return false; if (f === 'short' && !(n(x.settle_down) < 0)) return false; if (f === 'over' && !(n(x.settle_up) > 0)) return false; if (f === 'gap' && !n(x.gap)) return false;
      if (S.q && !txtHit(String(x.product_name || '') + ' ' + String(x.product_id || ''))) return false;
      return true;
    }
    function sum(rows, k) { return rows.reduce(function (s, x) { return s + n(x[k]); }, 0); }
    function val(rows, k) { return rows.reduce(function (s, x) { return s + n(x[k]) * n(x.cost_price); }, 0); }
    var COLS = [['opening', 'البداية'], ['purchase', '+ شراء'], ['transfer_in', '+ نقل وارد'], ['transfer_out', '− نقل صادر'], ['sales', '− مبيعات'], ['returns', '± مرتجع/كفالة'], ['settle_down', '🔻 عجز الجرد'], ['settle_up', '🔺 زيادة الجرد'], ['manual', '± تعديل'], ['expected', '= المتوقَّع'], ['current_qty', 'الحالي'], ['gap', '⚠️ فرق السجلّ']];
    function cell(k, v) { if (v == null && (k === 'current_qty' || k === 'gap')) return '<td class="sub">—</td>'; v = n(v); var c = k === 'gap' && v ? 'bad' : (k === 'settle_down' || k === 'transfer_out' || k === 'sales') && v < 0 ? 'm' : (k === 'settle_up' || k === 'purchase' || k === 'transfer_in') && v > 0 ? 'pl' : ''; return '<td class="' + c + '">' + (k === 'opening' || k === 'expected' || k === 'current_qty' ? fmt(v) : (v ? sg(v) : '·')) + '</td>'; }
    /* (seq 2439/2445) 📦 الكراتين الفارغة لكلّ فرع — عرض وعدّ بس (gmt-spare-boxes.js)، ما بتدخل بأيّ رقم هون */
    function needBoxes() {
      if (global.GMTSpareBoxes) return Promise.resolve();
      return new Promise(function (ok, no) { var s = doc.createElement('script'); s.src = 'gmt-spare-boxes.js?v=20261215b601'; s.onload = function () { ok(); }; s.onerror = function () { no(new Error('ما انحمّلت شاشة الكراتين — تأكّد من النت')); }; doc.head.appendChild(s); });
    }
    function boxesTab() {
      var el = doc.createElement('div'); $('[data-body]').replaceChildren(el); el.innerHTML = '<div class="em">⏳ جارٍ التحميل…</div>';
      needBoxes().then(function () { return global.GMTSpareBoxes.mountBalance(el, { branch: S.b, alive: function () { return el.isConnected; } }); }).catch(function (e) { el.innerHTML = '<div class="em">⚠️ ' + esc(e.message) + '</div>'; });
    }
    function paint() {
      var det = S.snap;
      $('[data-void]').hidden = !det || !!det.voided_at || !!S.closedFrom[det.id] || S.closings.some(function (c) { return String(c.to_snapshot) === String(det.id) && S.closedFrom[det.id]; });
      $('[data-close]').hidden = !det || !!det.voided_at || !!S.closedFrom[det.id] || !!S.to;
      if (S.tab === 'boxes') { $('[data-f]').style.display = 'none'; boxesTab(); return; }
      if (!det && S.tab === 'arch') { $('[data-body]').innerHTML = archHtml(); return; }
      if (!det) {
        $('[data-body]').innerHTML = '<div class="em">ما في لقطة مخزون لسّا.<br>بعد ما تخلص تسويات الفروع (حمص · درعا · حلب) خذ <b>«🟢 لقطة افتتاحي»</b> — هيّ نقطة البداية (طلبك: «فواتير التسوية هي الإدخالات الحاليّة»).<br>من بعدها كلّ شراء ونقل وبيع وجرد بينحسب لحالو، وآخر السنة <b>«🔴 لقطة ختامي»</b> بتطلّع العجز والزيادة.<br><br><button type="button" class="g" data-snap2>📸 خذ لقطة هلّق…</button></div>';
        var fz = cusCard(); if (fz) $('[data-body]').insertAdjacentHTML('beforeend', '<div class="cards">' + fz + '</div>');
        var b2 = $('[data-snap2]'); if (b2) b2.onclick = $('[data-snap]').onclick; return;
      }
      var all = S.rows.filter(function (x) { return !S.b || x.branch_key === S.b; });
      var rows = S.rows.filter(pass).sort(function (a, b) { return (Math.abs(n(b.gap)) - Math.abs(n(a.gap))) || (n(a.settle_down) - n(b.settle_down)) || String(a.product_name).localeCompare(String(b.product_name), 'ar'); });
      var shortQ = -sum(all, 'settle_down'), shortV = -val(all, 'settle_down'), overQ = sum(all, 'settle_up'), overV = val(all, 'settle_up'), gaps = all.filter(function (x) { return n(x.gap); }).length;
      var cards = '<div class="cards">' +
        '<div class="cd"><small>البداية (' + esc(String(det.taken_at).slice(0, 10)) + ')</small><b>' + fmt(sum(all, 'opening')) + '</b> قطعة · ' + money(val(all, 'opening')) + '</div>' +
        (S.to ? '<div class="cd"><small>المتوقَّع بـ' + esc(S.to) + '</small><b>' + fmt(sum(all, 'expected')) + '</b> قطعة · ' + money(val(all, 'expected')) + '</div>'
              : '<div class="cd"><small>الحالي</small><b>' + fmt(sum(all, 'current_qty')) + '</b> قطعة · ' + money(val(all, 'current_qty')) + '</div>') +
        '<div class="cd r"><small>🔻 عجز الجرد</small><b>' + fmt(shortQ) + '</b> قطعة · ' + money(shortV) + '</div>' +
        '<div class="cd k"><small>🔺 زيادة الجرد</small><b>' + fmt(overQ) + '</b> قطعة · ' + money(overV) + '</div>' +
        (S.pend && S.pend.length ? '<div class="cd o"><small>🚚 طلع ولسّا ما وصل</small><b>' + fmt(S.pend.reduce(function (s, x) { return s + n(x.qty); }, 0)) + '</b> قطعة · ' + S.pend.length + ' نقل</div>' : '') +
        cusCard() +
        (S.to ? '' : '<div class="cd ' + (gaps ? 'r' : 'k') + '"><small>سلامة السجلّ</small><b>' + (gaps ? '⚠️ ' + gaps : '✅') + '</b> ' + (gaps ? 'منتج تغيّر بلا سطر' : 'كلّ تغيير مسجّل') + '</div>') + '</div>';
      var ex = '<div class="ex"><b>شو هاد؟</b> لكلّ منتج بكلّ فرع: البداية من اللقطة «' + esc(det.label) + '» + الشراء والنقل الوارد والمرتجع ± بديل الكفالة − النقل الصادر والمبيعات ± فواتير التسوية (الجرد) ± التعديلات اليدويّة = المتوقَّع. ' +
        'العجز والزيادة = فواتير التسوية من الجرد بعد اللقطة · القيمة بالكلفة. «فرق السجلّ» لازم يكون صفر — غيره يعني كمّية تغيّرت بلا أثر (بلّغ).' +
        (S.closedFrom[det.id] ? '<div class="vd" style="color:#1d4ed8">🔒 هالفترة انقفلت «' + esc(S.closedFrom[det.id].label) + '» (' + when(S.closedFrom[det.id].closed_at) + ') — الأرقام المحفوظة بتبويب «🗄️ الإقفالات»، والفترة الجاية بتبلش من لقطتها الختاميّة.</div>' : '') +
        (det.voided_at ? '<div class="vd">🚫 هاللقطة ملغاة: ' + esc(det.void_reason || '') + ' — ' + esc(det.voided_by || '') + '</div>' : '') +
        '<div style="color:#64748b">📸 ' + esc(KIND[det.kind] || det.kind) + ' · أخدها ' + esc(det.taken_by || '—') + ' · ' + esc(String(det.taken_at).slice(0, 16).replace('T', ' ')) + ' · بصمة ' + esc(String(det.hash || '').slice(0, 8)) + (det.note ? ' · ' + esc(det.note) : '') + '</div></div>';
      /* ملخّص الفروع */
      var bk = {}; all.forEach(function (x) { (bk[x.branch_key] = bk[x.branch_key] || []).push(x); });
      var bt = '<div class="tw"><table data-bal-branches><tr><th>الفرع</th>' + COLS.map(function (c) { return '<th>' + c[1] + '</th>'; }).join('') + '<th>قيمة العجز</th></tr>' +
        Object.keys(bk).sort().map(function (k) { var r = bk[k]; return '<tr><td class="nm">' + esc(brName(k)) + '</td>' + COLS.map(function (c) { return cell(c[0], sum(r, c[0])); }).join('') + '<td class="m">' + money(-val(r, 'settle_down')) + '</td></tr>' + frozenRow(k, r); }).join('') + '</table></div>';
      var pt = '<div class="tw"><table data-bal-rows><tr><th>المنتج</th><th>الفرع</th>' + COLS.map(function (c) { return '<th>' + c[1] + '</th>'; }).join('') + '</tr>' +
        rows.slice(0, 600).map(function (x) { return '<tr><td class="nm">' + esc(x.product_name) + frozenTag(x) + '</td><td>' + esc(brName(x.branch_key)) + '</td>' + COLS.map(function (c) { return cell(c[0], x[c[0]]); }).join('') + '</tr>'; }).join('') +
        (rows.length ? '' : '<tr><td colspan="14" class="em">ما في شي بهالفلتر.</td></tr>') + '</table></div>' + (rows.length > 600 ? '<div class="msg">عرض أوّل ٦٠٠ من ' + rows.length + ' — استعمل البحث أو الفرع أو ⬇️ Excel للكلّ</div>' : '');
      $('[data-f]').style.display = S.tab === 'sheet' ? '' : 'none';
      var main = S.tab === 'pend' ? pendHtml() : S.tab === 'arch' ? archHtml() : S.tab === 'cats' ? catsHtml(all) : S.tab === 'loss' ? lossHtml() : S.tab === 'unsrc' ? unsHtml() : bt + pt;
      $('[data-body]').innerHTML = cards + (S.tab === 'sheet' ? ex : '') + main;
    }
    /* 🗂️ الأقسام: فرع × قسم — القيمة بالبداية والمتوقَّع والعجز والزيادة (BAL-F04 ملخّص الفرع/الفئة) */
    function frozenRow(k, r) {
      if (S.to) return ''; var O = frozen(k), B = O && O.branches[k]; if (!B || !B.held) return '';
      return '<tr data-bal-frozen="' + esc(k) + '"><td class="nm" style="color:#0e7490">↳ 🧊 مجمّد عند ناس</td><td colspan="' + (COLS.length + 1) + '" style="text-align:right;color:#0e7490;font-weight:800;white-space:normal">' + fmt(B.held) + ' قطعة · ' + money(B.heldValue) + ' — محسوبة على ' + esc(brName(k)) + ' بس برّاها. الموجود فيها فعلياً: ' + fmt(sum(r, 'current_qty') - B.held) + '</td></tr>';
    }
    function frozenTag(x) { if (S.to) return ''; var O = S.fz || (S.fz = frozen('')), B = O && O.branches[x.branch_key], q = B && B.prods[String(x.product_id)]; return q ? ' <span class="rs" data-bal-fz style="background:#ecfeff;color:#0e7490" title="مجمّد عند ناس">🧊 ' + q + '</span>' : ''; }
    function cusCard() {
      if (S.to) return ''; var O = frozen(S.b); if (!O || !O.qty) return ''; var all = O.heldQty === O.qty;
      return '<div class="cd o" data-bal-custody title="' + esc(O.people.map(function (p) { return p.name + ' × ' + p.qty; }).join(' · ')) + '"><small>' + (all ? '🧊 مجمّد عند ناس (محسوب على فرعه)' : '🤝 عند ناس (لسّا إلنا)') + '</small><b>' + fmt(O.qty) + '</b> قطعة · ' + money(O.value) + (O.heldQty && !all ? ' <small>🧊 مجمّد منها: ' + fmt(O.heldQty) + '</small>' : '') +
        '<small>' + esc(O.people.slice(0, 4).map(function (p) { return p.name + ' ' + p.qty; }).join(' · ')) + '</small></div>';
    }
    function catsHtml(all) {
      var g = {}; all.filter(function (x) { return !S.q || txtHit(String(x.category || '') + ' ' + String(x.product_name || '')); })
        .forEach(function (x) { var k = x.branch_key + '\u0001' + x.category; (g[k] = g[k] || []).push(x); });
      var ks = Object.keys(g).sort(function (a, b) { return val(g[a], 'settle_down') - val(g[b], 'settle_down') || a.localeCompare(b, 'ar'); });
      return '<div class="ex">لكلّ قسم بكلّ فرع: قيمة البداية والمتوقَّع بالكلفة، والعجز والزيادة من فواتير التسوية. الأكبر عجزاً فوق.</div><div class="tw"><table data-bal-cats><tr><th>الفرع</th><th>القسم</th><th>منتجات</th><th>قيمة البداية</th><th>قيمة المتوقَّع</th><th>🔻 عجز (قطعة)</th><th>قيمة العجز</th><th>🔺 زيادة (قطعة)</th><th>قيمة الزيادة</th><th>± تعديل يدوي</th></tr>' +
        ks.map(function (k) { var r = g[k], p = k.split('\u0001'); return '<tr><td>' + esc(brName(p[0])) + '</td><td class="nm">' + esc(p[1]) + '</td><td>' + r.length + '</td><td>' + money(val(r, 'opening')) + '</td><td>' + money(val(r, 'expected')) + '</td>' +
          cell('settle_down', sum(r, 'settle_down')) + '<td class="m">' + (val(r, 'settle_down') ? money(-val(r, 'settle_down')) : '·') + '</td>' + cell('settle_up', sum(r, 'settle_up')) + '<td class="pl">' + (val(r, 'settle_up') ? money(val(r, 'settle_up')) : '·') + '</td>' + cell('manual', sum(r, 'manual')) + '</tr>'; }).join('') +
        (ks.length ? '' : '<tr><td colspan="10" class="em">ما في شي.</td></tr>') + '</table></div>';
    }
    /* 🔻 العجز وأسبابه (BAL-F03): كلّ حركة ناقصة (تسوية أو تعديل يدوي) ⇐ سبب — تصنيف جماعي، والتصنيف الجديد بيغلب القديم (القديم محفوظ) */
    function lossHtml() {
      var L = S.mv.loss; if (!L) return '<div class="em">⏳ جارٍ تحميل حركات العجز…</div>';
      var rows = L.filter(mpass), by = {};
      rows.forEach(function (x) { var k = x.loss_reason || ''; var o = by[k] = by[k] || { q: 0, v: 0, n: 0 }; o.q += -n(x.delta); o.v += -n(x.delta) * n(x.cost_price); o.n++; });
      var sumT = '<div class="tw"><table data-loss-sum><tr><th>السبب</th><th>حركات</th><th>قطع</th><th>القيمة بالكلفة</th></tr>' +
        Object.keys(by).sort(function (a, b) { return by[b].v - by[a].v; }).map(function (k) { return '<tr><td class="nm">' + (k ? esc(lossName(k)) : '<span class="rs no">❔ بلا سبب</span>') + '</td><td>' + by[k].n + '</td><td class="m">' + fmt(by[k].q) + '</td><td class="m">' + money(by[k].v) + '</td></tr>'; }).join('') +
        (rows.length ? '' : '<tr><td colspan="4" class="em">ما في عجز بعد هاللقطة 👍</td></tr>') + '</table></div>';
      var nsel = Object.keys(S.sel).length;
      var bulk = '<div class="bulk"><span data-nsel>محدَّد: ' + nsel + '</span><button type="button" data-allun>☑️ حدّد اللي بلا سبب</button><button type="button" data-none>✖ إلغاء التحديد</button>' +
        '<select data-lr aria-label="السبب"><option value="">— السبب —</option>' + LOSS.map(function (x) { return '<option value="' + x[0] + '">' + esc(x[1]) + '</option>'; }).join('') + '</select>' +
        '<input data-ln placeholder="ملاحظة (اختياري)" style="flex:1 1 140px"><button type="button" class="p" data-cls>✅ صنّف المحدَّد</button></div>';
      var list = '<div class="tw"><table data-loss-rows><tr><th></th><th>التاريخ</th><th>الفرع</th><th>المنتج</th><th>الكمّية</th><th>القيمة</th><th>المصدر</th><th>السبب</th></tr>' +
        rows.slice(0, 800).map(function (x) { return '<tr><td class="ck"><input type="checkbox" data-ck="' + x.id + '"' + (S.sel[x.id] ? ' checked' : '') + ' aria-label="تحديد"></td><td>' + when(x.created_at) + '</td><td>' + esc(brName(x.branch_key)) + '</td><td class="nm">' + esc(x.item_name) + '</td><td class="m">' + sg(x.delta) + '</td><td class="m">' + money(-n(x.delta) * n(x.cost_price)) + '</td><td class="sub">' + src(x) + '</td><td>' +
          (x.loss_reason ? '<span class="rs">' + esc(lossName(x.loss_reason)) + '</span>' + (x.loss_note ? '<div class="sub">' + esc(x.loss_note) + '</div>' : '') + (x.loss_by ? '<div class="sub">— ' + esc(x.loss_by) + '</div>' : '') : '<span class="rs no">❔ بلا سبب</span>') + '</td></tr>'; }).join('') + '</table></div>' +
        (rows.length > 800 ? '<div class="msg">عرض أوّل ٨٠٠ من ' + rows.length + ' — ⬇️ Excel للكلّ</div>' : '');
      return '<div class="ex">كلّ نقص بعد اللقطة (فواتير التسوية والتعديلات اليدويّة). حدّد الحركات واختار السبب ⇐ بينحسب بالملخّص. التصنيف ما بيمحي القديم — بيضلّ محفوظ، والجديد هو المعتمد.</div>' + sumT + (rows.length ? bulk + list : '');
    }
    /* 🚚 نقل معلّق (BAL-F11): نقل انخصم من فرع ولسّا ما انستلم ⇐ قطع بين الفروع — لازم تنستلم أو تنلغى قبل الإقفال */
    function pendHtml() {
      var P = (S.pend || []).filter(function (x) { return !S.b || x.from_branch === S.b || x.to_branch === S.b; });
      return '<div class="ex">نقل طلع من فرع ولسّا ما انستلم بالتاني — القطع مو بأيّ فرع هلّق. استلمه أو ألغيه من «النقل بين الفروع» قبل الإقفال.</div><div class="tw"><table data-pend-rows><tr><th>الرقم</th><th>من</th><th>لـ</th><th>الحالة</th><th>التاريخ</th><th>مين</th><th>أصناف</th><th>قطع</th><th>القيمة</th></tr>' +
        P.map(function (x) { return '<tr><td>' + esc(x.transfer_number) + '</td><td>' + esc(brName(x.from_branch)) + '</td><td>' + esc(brName(x.to_branch)) + '</td><td>' + esc(({ pending: '⏳ بالطريق', sent: '🚚 انبعت', shortage: '⚠️ نقص بالاستلام' })[x.status] || x.status) + '</td><td>' + when(x.created_at) + '</td><td>' + esc(x.created_by || '—') + '</td><td>' + x.items + '</td><td class="m">' + fmt(x.qty) + '</td><td>' + money(x.value) + '</td></tr>'; }).join('') +
        (P.length ? '' : '<tr><td colspan="9" class="em">ما في نقل معلّق 👍</td></tr>') + '</table></div>';
    }
    /* 🗄️ الإقفالات (BAL-F07): نتيجة كلّ فترة محفوظة متل ما كانت ساعة الإقفال (ما بتتغيّر لو تعدّل شي بعدين) */
    function archHtml() {
      if (!S.closings.length) return '<div class="em">ما في إقفال لسّا.<br>آخر الفترة (آخر السنة): اختار لقطة البداية ⇐ «🔒 إقفال الموازنة» ⇐ بتنحفظ النتيجة هون، والختاميّة بتصير بداية الفترة الجاية.</div>';
      return S.closings.map(function (c) { var m = c.summary || {}, f = m.from || {};
        return '<div class="cd" style="margin-bottom:8px" data-arch="' + c.id + '"><small>🔒 ' + esc(c.label) + ' · ' + when(c.closed_at) + ' · ' + esc(c.closed_by || '—') + ' · بصمة ' + esc(String(c.hash || '').slice(0, 8)) + '</small>' +
          '<div style="font-size:12.5px;line-height:1.9">من «' + esc(f.label || '') + '» (' + when(f.at) + ') ⇐ ' + when((m.to || {}).at) + '<br>' +
          'قيمة البداية <b>' + money(m.opening_value) + '</b> · قيمة النهاية <b>' + money(m.closing_value) + '</b><br>' +
          '<span class="m">🔻 عجز ' + fmt(m.short_qty) + ' قطعة · ' + money(m.short_value) + '</span> · <span class="pl">🔺 زيادة ' + fmt(m.over_qty) + ' · ' + money(m.over_value) + '</span> · ± يدوي ' + sg(m.manual_qty) + '<br>' +
          (n(m.unclassified) ? '<span class="rs no">❔ ' + m.unclassified + ' عجز بلا سبب ساعة الإقفال</span> ' : '<span class="rs">✓ كلّ عجز إله سبب</span> ') + (n(m.pending_transfers) ? '<span class="rs no">🚚 ' + m.pending_transfers + ' نقل معلّق</span>' : '') + '</div>' +
          '<div style="display:flex;gap:6px;margin-top:6px;flex-wrap:wrap"><button type="button" data-arx="' + c.id + '">⬇️ Excel</button><button type="button" data-arj="' + c.id + '">⬇️ نسخة أرشيف (JSON)</button></div></div>'; }).join('');
    }
    function dl(name, text, type) { try { var a = doc.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: type })); a.download = name; doc.body.appendChild(a); a.click(); a.remove(); } catch (_) {} root._lastDl = { name: name, text: text }; }
    /* ❔ بلا مستند (ADJ-D01 · BAL-F04 «بلا فاتورة»): تغيير كمّية مو من شراء/نقل/بيع/مرتجع/تسوية ⇐ مين ومن وين */
    function unsHtml() {
      var U = S.mv.unsourced; if (!U) return '<div class="em">⏳ جارٍ التحميل…</div>';
      var rows = U.filter(mpass), up = rows.filter(function (x) { return n(x.delta) > 0; }), dn = rows.filter(function (x) { return n(x.delta) < 0; });
      return '<div class="ex">تغييرات كمّية انعملت يدويّاً (تعديل بالجرد أو مصدر ما بينعرف) — بلا فاتورة شراء ولا نقل ولا بيع ولا تسوية. ' +
        '<b>' + up.length + '</b> زيادة (+' + fmt(up.reduce(function (s, x) { return s + n(x.delta); }, 0)) + ') · <b>' + dn.length + '</b> نقص (' + sg(dn.reduce(function (s, x) { return s + n(x.delta); }, 0)) + '). النقص منها بيظهر كمان بتبويب «العجز وأسبابه» لتصنّفه.</div>' +
        '<div class="tw"><table data-uns-rows><tr><th>التاريخ</th><th>الفرع</th><th>المنتج</th><th>الكمّية</th><th>مين</th><th>من وين</th><th>النوع</th></tr>' +
        rows.slice(0, 800).map(function (x) { return '<tr><td>' + when(x.created_at) + '</td><td>' + esc(brName(x.branch_key)) + '</td><td class="nm">' + esc(x.item_name) + '</td><td class="' + (n(x.delta) < 0 ? 'm' : 'pl') + '">' + sg(x.delta) + '</td><td>' + esc(x.user_name || '—') + '</td><td class="sub">' + esc(String(x.page || '—').slice(0, 40)) + '</td><td class="sub">' + esc(x.reason || '') + (x.ref_type && x.ref_type !== 'products_update' ? ' · ' + esc(x.ref_type) : '') + '</td></tr>'; }).join('') +
        (rows.length ? '' : '<tr><td colspan="7" class="em">ما في تعديل يدوي بعد اللقطة 👍</td></tr>') + '</table></div>';
    }
    function csv() {
      var q0 = function (v) { v = v == null ? '' : String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }, out = function (A) { return '\ufeff' + A.map(function (r) { return r.map(q0).join(','); }).join('\n'); };
      if (S.tab === 'loss' || S.tab === 'unsrc') {
        var M = (S.mv[S.tab === 'loss' ? 'loss' : 'unsourced'] || []).filter(mpass);
        return out([['التاريخ', 'الفرع', 'المنتج', 'الكمّية', 'الكلفة', 'القيمة', 'المصدر', 'مين', 'السبب', 'ملاحظة']].concat(M.map(function (x) { return [String(x.created_at).slice(0, 16).replace('T', ' '), brName(x.branch_key), x.item_name, n(x.delta), n(x.cost_price), Math.round(n(x.delta) * n(x.cost_price) * 100) / 100, x.kind === 'settle' ? 'تسوية ' + (x.ref_label || '') : 'تعديل يدوي', x.user_name || '', x.loss_reason ? lossName(x.loss_reason) : '', x.loss_note || '']; })));
      }
      if (S.tab === 'pend') return out([['الرقم', 'من', 'لـ', 'الحالة', 'التاريخ', 'مين', 'أصناف', 'قطع', 'القيمة']].concat((S.pend || []).map(function (x) { return [x.transfer_number, brName(x.from_branch), brName(x.to_branch), x.status, String(x.created_at).slice(0, 16).replace('T', ' '), x.created_by || '', x.items, n(x.qty), Math.round(n(x.value))]; })));
      if (S.tab === 'cats') {
        var all = S.rows.filter(function (x) { return !S.b || x.branch_key === S.b; }), g = {};
        all.forEach(function (x) { var k = x.branch_key + '\u0001' + x.category; (g[k] = g[k] || []).push(x); });
        return out([['الفرع', 'القسم', 'منتجات', 'قيمة البداية', 'قيمة المتوقَّع', 'عجز قطع', 'قيمة العجز', 'زيادة قطع', 'قيمة الزيادة', 'تعديل يدوي']].concat(Object.keys(g).map(function (k) { var r = g[k], p = k.split('\u0001'); return [brName(p[0]), p[1], r.length, Math.round(val(r, 'opening')), Math.round(val(r, 'expected')), sum(r, 'settle_down'), Math.round(-val(r, 'settle_down')), sum(r, 'settle_up'), Math.round(val(r, 'settle_up')), sum(r, 'manual')]; })));
      }
      var rows = S.rows.filter(pass), H = ['المنتج', 'المعرّف', 'الفرع'].concat(COLS.map(function (c) { return c[1]; })).concat(['الكلفة', 'قيمة العجز']);
      var q = function (v) { v = v == null ? '' : String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
      return '﻿' + [H].concat(rows.map(function (x) { return [x.product_name, x.product_id, brName(x.branch_key)].concat(COLS.map(function (c) { return n(x[c[0]]); })).concat([n(x.cost_price), Math.round(-n(x.settle_down) * n(x.cost_price) * 100) / 100]); })).map(function (r) { return r.map(q).join(','); }).join('\n');
    }
    $('[data-csv]').onclick = async function () {
      if (S.tab === 'boxes') {
        try {
          await needBoxes(); if (global.GMTRole && GMTRole.isAdmin && !GMTRole.isAdmin()) { say('🔒 للأدمن بس'); return; }
          var R = await global.GMTSpareBoxes.balanceRows(S.b), bt = '\ufeff' + R.map(function (r) { return r.map(function (v) { v = String(v == null ? '' : v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(','); }).join('\n'); root._lastCsv = bt;
          dl('الكراتين-الفارغة.csv', bt, 'text/csv;charset=utf-8'); say('⬇️ انحفظ ملف Excel (' + (R.length - 1) + ' سطر)');
        } catch (e) { say('⚠️ ما طلع الملف: ' + ((e && e.message) || e)); }
        return;
      }
      if (!S.snap) { say('ما في لقطة'); return; }
      var t = csv(); root._lastCsv = t;
      try { var a = doc.createElement('a'); a.href = URL.createObjectURL(new Blob([t], { type: 'text/csv;charset=utf-8' })); a.download = 'الموازنة-' + ({ sheet: '', cats: 'الأقسام-', loss: 'العجز-', unsrc: 'بلا-مستند-' })[S.tab] + String(S.snap.label).replace(/[\\/:*?"<>|]/g, '_') + '.csv'; doc.body.appendChild(a); a.click(); a.remove(); } catch (_) {}
      say('⬇️ انحفظ ملف Excel (' + (t.split('\n').length - 1) + ' سطر)');
    };
    $('[data-print]').onclick = function () {
      if (!S.snap && S.tab !== 'boxes') return;
      var body = $('[data-body]').innerHTML;
      global.GMTPrintOpen('<!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8"><title>الموازنة — ' + esc(S.tab === 'boxes' ? 'الكراتين الفارغة' : S.snap.label) + '</title><style>body{font-family:Cairo,Tahoma,sans-serif;margin:12px;color:#111}table{border-collapse:collapse;width:100%;font-size:10.5px;margin-bottom:12px}th,td{border:1px solid #ccc;padding:3px 5px;text-align:center}td.nm{text-align:right}.cards{display:flex;gap:8px;flex-wrap:wrap}.cd{border:1px solid #ccc;border-radius:8px;padding:6px 10px}.cd small{display:block;color:#555}.m,.bad{color:#b91c1c;font-weight:800}.pl{color:#1d4ed8}.ex{font-size:11px;margin:8px 0}button,input,select{display:none}@media print{tr{page-break-inside:avoid}}</style></head><body><h2>📊 الموازنة — ' + esc(S.tab === 'boxes' ? 'الكراتين الفارغة' : S.snap.label) + (S.b ? ' · ' + esc(brName(S.b)) : '') + '</h2><div>' + new Date().toLocaleString('ar-SY') + '</div>' + body + '</body></html>', { say: function (m) { say('⚠️ ' + m); } });   /* (PRT-D01d) */
    };
    $('[data-snap]').onclick = guard(async function () {
      if (global.GMTRole && GMTRole.isAdmin && !GMTRole.isAdmin()) { say('🔒 للأدمن بس'); return; }
      var lbl = global.GMTAsk && GMTAsk.prompt ? await GMTAsk.prompt('اسم اللقطة', { title: '📸 لقطة مخزون جديدة', okText: 'التالي', suggest: ['افتتاحي بعد تسويات الفروع', 'افتتاحي ٢٠٢٧', 'ختامي ٢٠٢٦', 'نهاية الشهر'] }) : global.prompt('اسم اللقطة');
      if (lbl == null || !String(lbl).trim()) return; lbl = String(lbl).trim();
      var kind = /افتتاح/.test(lbl) ? 'opening' : /ختام/.test(lbl) ? 'closing' : /شهر/.test(lbl) ? 'monthly' : 'manual';
      say('⏳ عم تنأخد لقطة كلّ الفروع…');
      var r = await rest('POST', 'rpc/gmt_stock_snapshot', { p_label: lbl, p_kind: kind, p_by: ctx.operator || 'الأدمن', p_note: (await loadCus(), frozenNote()) || null });
      var id = r && r.id; audit('stock_snapshot', lbl + ' · ' + (KIND[kind] || kind));
      await loadSnaps(id); await loadBal();
      var t = r && r.totals || {}; say('✅ انأخدت «' + lbl + '» (' + (KIND[kind] || kind) + '): ' + Object.keys(t).map(function (k) { return brName(k) + ' ' + fmt(t[k].qty); }).join(' · ') + ' قطعة');
    });
    $('[data-close]').onclick = guard(async function () {
      if (!S.snap || S.snap.voided_at || S.closedFrom[S.snap.id]) return;
      if (global.GMTRole && GMTRole.isAdmin && !GMTRole.isAdmin()) { say('🔒 للأدمن بس'); return; }
      var L = await loadMoves('loss'), U = await loadMoves('unsourced'), un = L.filter(function (x) { return !x.loss_reason; }).length, gp = S.rows.filter(function (x) { return n(x.gap); }).length, pd = (S.pend || []).length;
      var warn = [un ? '❔ ' + un + ' عجز بلا سبب' : '', gp ? '⚠️ ' + gp + ' فرق بالسجلّ' : '', pd ? '🚚 ' + pd + ' نقل لسّا ما وصل' : '', U.length ? '✏️ ' + U.length + ' تعديل يدوي بلا مستند' : ''].filter(Boolean);
      var msg = 'رح تنقفل الفترة من «' + S.snap.label + '» لهلّق:\n• بتنأخد لقطة «ختامي» لكلّ الفروع\n• الورقة والعجز بأسبابه بينحفظوا ثابتين (ما بيتغيّروا بعدين)\n• الختاميّة بتصير بداية الفترة الجاية\n' +
        (warn.length ? '\n⚠️ لسّا في:\n' + warn.join('\n') + '\n(الأفضل تخلّصهم قبل — بينحفظوا متل ما هنّي)' : '\n✅ كلّ شي نظيف');
      var ok = global.GMTAsk && GMTAsk.confirm ? await GMTAsk.confirm(msg, { title: '🔒 إقفال الموازنة', okText: 'كمّل للإقفال' }) : global.confirm(msg);
      if (!ok) return;
      var lbl = global.GMTAsk && GMTAsk.prompt ? await GMTAsk.prompt('اسم الإقفال', { title: '🔒 إقفال الموازنة', okText: 'اقفل', suggest: ['ختامي ٢٠٢٦', 'نهاية الشهر', 'ختامي بعد الجرد'] }) : global.prompt('اسم الإقفال');
      if (lbl == null || !String(lbl).trim()) return; lbl = String(lbl).trim();
      say('⏳ عم ينقفل…');
      var r = await rest('POST', 'rpc/gmt_stock_close', { p_snapshot: S.snap.id, p_label: lbl, p_by: ctx.operator || 'الأدمن', p_note: [warn.length ? 'ساعة الإقفال: ' + warn.join(' · ') : '', (await loadCus(), frozenNote())].filter(Boolean).join(' · ') || null });
      audit('stock_close', lbl + ' · من «' + S.snap.label + '»' + (warn.length ? ' · ' + warn.join(' · ') : ''));
      /* (BAL-F05) قيود الجرد: خسارة المخزون بند منفصل (غير نقدي ⇐ ما بتلمس الصندوق ولا الربح النقدي) — بتنرحّل بعد الإقفال؛ فشلها ما بيلغي الإقفال */
      var stk = ''; try { var pr = await rest('POST', 'rpc/gmt_stocktake_post', { p_closing: r && r.id, p_by: ctx.operator || 'الأدمن' }); stk = ' · 🧾 ' + (pr && pr.entries || 0) + ' قيد جرد (صافي ' + money(pr && pr.net_effect_usd) + ')'; audit('stocktake_post', lbl + ' · ' + JSON.stringify(pr || {})); } catch (e) { stk = ' · ⚠️ قيود الجرد ما انرحّلت: ' + String(e && e.message || e).slice(0, 80); }
      await loadSnaps(r && r.to_snapshot); S.tab = 'arch'; root.querySelectorAll('[data-t] [data-tab]').forEach(function (x) { x.classList.toggle('on', x.getAttribute('data-tab') === 'arch'); });
      await loadBal(); var m = r && r.summary || {};
      say('🔒 انقفلت «' + lbl + '»: عجز ' + fmt(m.short_qty) + ' قطعة (' + money(m.short_value) + ') · زيادة ' + fmt(m.over_qty) + ' — والفترة الجاية بلشت من الختاميّة' + stk);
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
    $('[data-to]').onchange = guard(async function () { S.to = this.value || ''; await loadBal(); });
    $('[data-t]').onclick = guard(async function (e) {
      var b = e.target.closest('[data-tab]'); if (!b) return; S.tab = b.getAttribute('data-tab');
      root.querySelectorAll('[data-t] [data-tab]').forEach(function (x) { x.classList.toggle('on', x === b); });
      paint(); if (S.tab === 'loss' || S.tab === 'unsrc') { await loadMoves(S.tab === 'loss' ? 'loss' : 'unsourced'); counts(); paint(); }
    });
    $('[data-body]').addEventListener('change', function (e) {
      var c = e.target.closest('[data-ck]'); if (!c) return; var id = c.getAttribute('data-ck');
      if (c.checked) S.sel[id] = 1; else delete S.sel[id]; var t = $('[data-nsel]'); if (t) t.textContent = 'محدَّد: ' + Object.keys(S.sel).length;
    });
    function closingCsv(c) {
      var q0 = function (v) { v = v == null ? '' : String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
      var H = ['المنتج', 'المعرّف', 'الفرع', 'القسم'].concat(COLS.filter(function (x) { return x[0] !== 'current_qty' && x[0] !== 'gap'; }).map(function (x) { return x[1]; })).concat(['الكلفة']);
      return '\ufeff' + [H].concat((c.rows || []).map(function (x) { return [x.product_name, x.product_id, brName(x.branch_key), x.category].concat(COLS.filter(function (k) { return k[0] !== 'current_qty' && k[0] !== 'gap'; }).map(function (k) { return n(x[k[0]]); })).concat([n(x.cost_price)]); })).map(function (r) { return r.map(q0).join(','); }).join('\n');
    }
    $('[data-body]').addEventListener('click', guard(async function (e) {
      var ax = e.target.closest('[data-arx],[data-arj]');
      if (ax) {
        var id = ax.getAttribute('data-arx') || ax.getAttribute('data-arj'), full = ((await rest('GET', 'gmt_stock_closings?select=*&id=eq.' + encodeURIComponent(id))) || [])[0];
        if (!full) { say('❌ ما لقيت الإقفال'); return; }
        var nm = 'إقفال-' + String(full.label).replace(/[\\/:*?"<>|]/g, '_');
        if (ax.hasAttribute('data-arx')) dl(nm + '.csv', closingCsv(full), 'text/csv;charset=utf-8'); else dl(nm + '.json', JSON.stringify(full, null, 1), 'application/json');
        say('⬇️ انحفظ «' + full.label + '» — احفظه بمكان آمن (بصمة ' + String(full.hash || '').slice(0, 8) + ')'); return;
      }
      if (e.target.closest('[data-allun]')) { (S.mv.loss || []).filter(mpass).forEach(function (x) { if (!x.loss_reason) S.sel[x.id] = 1; }); paint(); return; }
      if (e.target.closest('[data-none]')) { S.sel = {}; paint(); return; }
      if (!e.target.closest('[data-cls]')) return;
      var ids = Object.keys(S.sel).map(Number), r = $('[data-lr]').value, note = $('[data-ln]').value.trim();
      if (!ids.length) { say('⚠️ حدّد حركة وحدة عالأقل'); return; }
      if (!r) { say('⚠️ اختار السبب'); $('[data-lr]').focus(); return; }
      var k = await rest('POST', 'rpc/gmt_stock_loss_classify', { p_ids: ids, p_reason: r, p_note: note || null, p_by: ctx.operator || 'الأدمن' });
      audit('stock_loss_classify', lossName(r) + ' × ' + ids.length + (note ? ' — ' + note : ''));
      S.sel = {}; await loadMoves('loss', true); counts(); paint(); say('✅ انصنّف ' + (k || ids.length) + ' حركة: ' + lossName(r));
    }));
    $('[data-q]').oninput = function () { S.q = this.value.trim(); paint(); };
    $('[data-f]').onclick = function (e) { var b = e.target.closest('[data-k]'); if (!b) return; S.f = b.getAttribute('data-k'); root.querySelectorAll('[data-f] [data-k]').forEach(function (x) { x.classList.toggle('on', x === b); }); paint(); };
    try { await loadSnaps(ctx.pick); await loadBal(); } catch (e) { $('[data-body]').innerHTML = '<div class="em">❌ تعذّر التحميل: ' + esc(e && e.message || e) + '</div>'; }
  }
  global.GMTBalance = { open: open, close: close, LOSS: LOSS, lossName: lossName };   /* (INV-D06d) نافذة «سبب العجز» بالمطابقة بتستعمل نفس القائمة */
})(window);
