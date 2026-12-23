/* (INV-D06 ⑧ + ② · الخطّ٤ §٦ اقتراح ٢ و٨ · seq A1389 «كمل») — مكوّن واحد:
   ⑧ «🎯 ثقة الرقم» لكلّ منتج (٠–١٠٠): آخر عدّ بكلّ فرع عنده كمّية (فاتورة تسوية من الجرد · جرد نقطة البيع · العدّ الدوّار — المطابق كمان بينحسب عدّ)
      − التعديلات اليدوية للكمّية بعد آخر عدّ (stock_moves ref_type=products_update) − مصدر الكلفة (فاتورة شراء · يدوي · بلا كلفة).
      الأضعف بين الفروع هو رقم المنتج — لأنّ الموازنة بتنكسر بأضعف فرع.
   ② «🔄 العدّ الدوّار»: كلّ أسبوع الأعلى قيمة×حركة بكلّ فرع (≈١٠٪، أقلّه ٥) واللي ما انعدّ آخر ٢٨ يوم ⇐ عدّ أعمى (ما بتشوف رقم النظام)
      ⇐ «📤 أرسل للمراجعة» ⇐ stock_counts {source:'cycle', status:'submitted', items:[{id, actual, sys_at}]} — نفس صيغة جرد نقطة البيع،
      فبيوصل «🧾 مطابقة الجرد» (📥 بانتظار المراجعة) والتسوية بتطبّق **الفرق** على الحيّ لحظة الاعتماد. المخزون ما بيتغيّر من هون أبداً.
   GMTTrust.load({force}) · GMTTrust.of(p, branches) ⇒ {score, level, reasons[], per:{key:{last, manual}}, cost}
   GMTTrust.cycleList(products, branch, opts) · GMTTrust.open({ products, branches, who, onOpenProduct, onSubmitted, tab }) */
(function (global) {
  'use strict';
  var doc = global.document;
  var DAY = 864e5, CYCLE_FRESH_DAYS = 28, CYCLE_PCT = 0.10, CYCLE_MIN = 5, CYCLE_MAX = 40;
  var LV = { hi: ['🟢', 'موثوق', '#15803d', '#dcfce7'], mid: ['🟡', 'متوسّط', '#a16207', '#fef9c3'], lo: ['🔴', 'ضعيف', '#b91c1c', '#fee2e2'] };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function n(v) { var x = Number(v); return isFinite(x) ? x : 0; }
  function dt(s) { if (!s) return ''; var d = new Date(s); return isNaN(d) ? '' : d.getDate() + '/' + (d.getMonth() + 1) + '/' + d.getFullYear(); }
  function ago(s) { if (!s) return Infinity; var t = new Date(s).getTime(); return isNaN(t) ? Infinity : Math.max(0, Math.floor((Date.now() - t) / DAY)); }
  /* (P17) رقم صحيح بس — «12abc» أو «-3» ما بينقرو بصمت */
  function int(v) { if (v === '' || v == null) return null; var t = String(v).trim().replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); }); return /^\d{1,6}$/.test(t) ? parseInt(t, 10) : null; }

  function creds() { var M = (global.GMT_DB && GMT_DB.MAIN) || (global.GMTCreds && GMTCreds()) || {}; if (!M.url || !M.key) throw new Error('إعدادات القاعدة ما انحمّلت'); return M; }
  async function rest(method, path, body, extra) {
    var M = creds(), h = Object.assign({ apikey: M.key, Authorization: 'Bearer ' + M.key }, extra || {});
    if (body !== undefined) h['Content-Type'] = 'application/json';
    var r = await fetch(M.url + '/rest/v1/' + path, { method: method, headers: h, body: body === undefined ? undefined : JSON.stringify(body) });
    var t = await r.text(), j = null; try { j = t ? JSON.parse(t) : null; } catch (_) {}
    if (!r.ok) throw new Error((j && (j.message || j.hint)) || ('HTTP ' + r.status));
    return j;
  }
  async function all(path) {
    if (global.GMTFetchAll) { var M = creds(); return GMTFetchAll(GMTFetchAll.rest(M.url, { apikey: M.key, Authorization: 'Bearer ' + M.key }), '/rest/v1/' + path); }
    return rest('GET', path + (path.indexOf('limit=') < 0 ? '&limit=5000' : ''));
  }

  /* ══ البيانات: آخر عدّ لكلّ (منتج·فرع) · التعديلات اليدوية · الحركة ٣٠ يوم · مين انشرى بفاتورة ══ */
  var D = null, Dat = 0, Dp = null;
  function key(id, b) { return String(id) + '|' + b; }
  function bump(map, k, at) { if (at && (!map[k] || map[k] < at)) map[k] = at; }
  async function load(o) {
    o = o || {};
    if (D && !o.force && Date.now() - Dat < 5 * 60000) return D;
    if (Dp && !o.force) return Dp;
    Dp = (async function () {
      var d = { last: {}, manual: {}, moves: {}, bought: {}, errs: [] };
      /* ① فواتير التسوية من الجرد (GMTStock.rebuild — «فاتورة إعادة إنشاء» من/إلى «rebuild») */
      try {
        var tr = await all('branch_stock_transfers?title=like.' + encodeURIComponent('فاتورة إعادة إنشاء*') + '&select=id,from_branch,to_branch,created_at,received_at,status');
        var tb = {}; (tr || []).forEach(function (t) {
          if (t.status === 'cancelled' || t.status === 'rebuilding') return;
          var b = t.from_branch === 'rebuild' ? t.to_branch : t.to_branch === 'rebuild' ? t.from_branch : '';
          if (b) tb[t.id] = { b: b, at: t.received_at || t.created_at };
        });
        var ids = Object.keys(tb);
        for (var i = 0; i < ids.length; i += 60) {
          var it = await all('stock_transfer_items?transfer_id=in.(' + ids.slice(i, i + 60).map(encodeURIComponent).join(',') + ')&select=transfer_id,product_id');
          (it || []).forEach(function (x) { var t = tb[x.transfer_id]; if (t && x.product_id) bump(d.last, key(x.product_id, t.b), t.at); });
        }
      } catch (e) { d.errs.push('التسويات: ' + e.message); }
      /* ② الجرد المرسَل (نقطة البيع · المطابقة · العدّ الدوّار) — كلّ سطر انعدّ، حتى المطابق */
      try {
        var sc = await rest('GET', 'stock_counts?select=id,branch_key,created_at,details&order=id.desc&limit=300');
        (sc || []).forEach(function (r) {
          var det = r.details || {}; if (det.source === 'pos_wip' || !Array.isArray(det.items) || !r.branch_key) return;
          det.items.forEach(function (x) { if (x && x.id && x.actual != null && x.actual !== '') bump(d.last, key(x.id, r.branch_key), r.created_at); });
        });
      } catch (e) { d.errs.push('الجرد: ' + e.message); }
      /* ③ حركات الكمّية: اليدوي (products_update) لكلّ الوقت · وكلّ الحركات آخر ٣٠ يوم للأولوية */
      try {
        var since = new Date(Date.now() - 30 * DAY).toISOString();
        var mv = await all('stock_moves?or=(ref_type.eq.products_update,created_at.gte.%22' + encodeURIComponent(since) + '%22)&select=item_id,branch_key,created_at,ref_type');
        (mv || []).forEach(function (m) {
          if (!m.item_id || !m.branch_key) return; var k = key(m.item_id, m.branch_key);
          if (m.ref_type === 'products_update') (d.manual[k] = d.manual[k] || []).push(m.created_at);
          if (m.created_at >= since) d.moves[k] = (d.moves[k] || 0) + 1;
        });
      } catch (e) { d.errs.push('الحركات: ' + e.message); }
      /* ④ مصدر الكلفة: المنتج إجا بفاتورة شراء؟ */
      try {
        var il = await rest('GET', 'import_log?select=inv_number,items_snapshot&order=created_at.desc&limit=500');
        (il || []).forEach(function (inv) { (Array.isArray(inv.items_snapshot) ? inv.items_snapshot : []).forEach(function (x) {
          if (x.id) d.bought['i:' + x.id] = d.bought['i:' + x.id] || inv.inv_number || '✓';
          if (x.barcode) d.bought['b:' + String(x.barcode).trim()] = d.bought['b:' + String(x.barcode).trim()] || inv.inv_number || '✓';
        }); });
      } catch (e) { d.errs.push('المشتريات: ' + e.message); }
      D = d; Dat = Date.now(); Dp = null; return d;
    })();
    return Dp;
  }

  /* ══ ⑧ ثقة الرقم ══ */
  function costSrc(p, d) {
    if (!(n(p.cost_price) > 0)) return 'none';
    var inv = d && (d.bought['i:' + p.id] || (p.barcode && d.bought['b:' + String(p.barcode).trim()]));
    return inv ? 'invoice' : 'manual';
  }
  function of(p, branches, d) {
    d = d || D || { last: {}, manual: {}, moves: {}, bought: {} };
    var held = (branches || []).filter(function (b) { return n(p[b.key]) !== 0; });
    var per = {}, score = 100, why = [], worst = null;
    held.forEach(function (b) {
      var k = key(p.id, b.key), last = d.last[k] || '', man = (d.manual[k] || []).filter(function (at) { return !last || at > last; }).length;
      var a = ago(last), pen = (a === Infinity ? 35 : a > 90 ? 25 : a > 30 ? 10 : 0) + Math.min(30, man * 10);
      per[b.key] = { last: last, days: a, manual: man, pen: pen, name: b.name || b.key };
      if (!worst || pen > worst.pen) worst = per[b.key];
    });
    if (worst) {
      score -= worst.pen;
      why.push(worst.days === Infinity ? '«' + worst.name + '»: ما انعدّ ولا مرّة' : '«' + worst.name + '»: آخر عدّ ' + dt(worst.last) + ' (من ' + worst.days + ' يوم)');
      if (worst.manual) why.push('«' + worst.name + '»: ' + worst.manual + ' تعديل يدوي للكمّية بعد آخر عدّ');
    }
    var cs = costSrc(p, d);
    if (held.length && cs === 'none') { score -= 25; why.push('بلا كلفة'); }
    else if (cs === 'manual') { score -= 10; why.push('الكلفة مكتوبة يدوي (ما في فاتورة شراء)'); }
    if (!held.length) why.push('ما في كمّية بأيّ فرع');
    score = Math.max(0, Math.min(100, score));
    return { score: score, level: score >= 80 ? 'hi' : score >= 50 ? 'mid' : 'lo', reasons: why, per: per, cost: cs };
  }
  function badge(t) { var L = LV[t.level]; return '<span data-trust-badge="' + t.level + '" title="' + esc(t.reasons.join(' · ')) + '" style="display:inline-flex;gap:4px;align-items:center;padding:2px 9px;border-radius:999px;background:' + L[3] + ';color:' + L[2] + ';font-weight:900;font-size:12px">' + L[0] + ' ' + t.score + ' ' + L[1] + '</span>'; }
  /* سطر جاهز لبطاقة المنتج (يتعبّى بعد التحميل) */
  function detailHtml(p, branches) {
    var id = 'trust-' + String(p.id).replace(/[^a-z0-9-]/gi, '');
    setTimeout(function () { load().then(function () { var el = doc.getElementById(id); if (!el) return; var t = of(p, branches);
      el.innerHTML = '🎯 ثقة الرقم: ' + badge(t) + (t.reasons.length ? '<div style="font-size:11.5px;color:#475569;margin-top:4px;font-weight:600">' + t.reasons.map(esc).join(' · ') + '</div>' : ''); }).catch(function () {}); }, 0);
    return '<div id="' + id + '" data-trust-line style="margin-top:10px;padding:8px 10px;border-radius:11px;background:#f8fafc;border:1px solid #e2e8f0;font-size:12.5px;font-weight:800">🎯 ثقة الرقم: …</div>';
  }

  /* ══ ② العدّ الدوّار — قائمة الأسبوع لفرع ══ */
  function cycleList(products, b, o) {
    o = o || {}; var d = o.data || D || { last: {}, manual: {}, moves: {}, bought: {} };
    var held = (products || []).filter(function (p) { return p && !p._is_offer && n(p[b.key]) > 0; });
    var rows = held.map(function (p) {
      var k = key(p.id, b.key), unit = n(p.cost_price) || n(p.wholesale_price) || n(p.price);
      return { p: p, value: n(p[b.key]) * unit, moves: d.moves[k] || 0, last: d.last[k] || '', days: ago(d.last[k]), manual: (d.manual[k] || []).filter(function (at) { return !d.last[k] || at > d.last[k]; }).length };
    });
    rows.forEach(function (r) { r.prio = r.value * (1 + Math.min(r.moves, 10) * 0.2) * (1 + Math.min(r.manual, 3) * 0.5); });
    var due = rows.filter(function (r) { return r.days > CYCLE_FRESH_DAYS; }).sort(function (a, c) { return c.prio - a.prio; });
    var size = Math.min(CYCLE_MAX, Math.max(CYCLE_MIN, Math.ceil(held.length * CYCLE_PCT)));
    return { due: due.slice(0, size), size: size, held: held.length, fresh: rows.length - due.length };
  }

  /* ══ النافذة ══ */
  var S = null;
  var CSS = '#gmt-trust{position:fixed;inset:0;z-index:10050;background:rgba(15,23,42,.55);display:flex;align-items:center;justify-content:center;padding:12px;direction:rtl;font-family:inherit}' +
    '#gmt-trust .tb-box{background:#fff;border-radius:16px;width:min(980px,100%);max-height:94vh;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 20px 60px rgba(0,0,0,.3)}' +
    '#gmt-trust .tb-hd{display:flex;gap:8px;align-items:center;padding:10px 12px;border-bottom:1px solid #e2e8f0;flex-wrap:wrap}' +
    '#gmt-trust .tb-hd b{font-size:15px;flex:1;min-width:150px}#gmt-trust button{font-family:inherit;font-weight:800;border-radius:10px;border:1.5px solid #cbd5e1;background:#fff;padding:7px 11px;cursor:pointer;font-size:12.5px}' +
    '#gmt-trust button.on{background:#0f172a;color:#fff;border-color:#0f172a}#gmt-trust button.go{background:#047857;color:#fff;border-color:#047857}' +
    '#gmt-trust select,#gmt-trust input{font-family:inherit;font-size:13px;border:1.5px solid #cbd5e1;border-radius:9px;padding:6px 8px;min-width:0;background:#fff}' +
    '#gmt-trust .tb-note{padding:7px 12px;background:#f8fafc;font-size:12px;color:#475569;font-weight:700;border-bottom:1px solid #e2e8f0}' +
    '#gmt-trust .tb-body{flex:1;overflow:auto;padding:8px 10px}' +
    '#gmt-trust .tb-row{display:flex;gap:10px;align-items:center;border:1px solid #e2e8f0;border-radius:12px;padding:8px;margin-bottom:6px}' +
    '#gmt-trust .tb-row img,#gmt-trust .tb-row .ph{width:46px;height:46px;border-radius:9px;object-fit:cover;background:#f1f5f9;flex:none}' +
    '#gmt-trust .tb-row .nm{flex:1;min-width:0}#gmt-trust .tb-row .nm b{display:block;font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;cursor:pointer}' +
    '#gmt-trust .tb-row .nm small{display:block;color:#64748b;font-size:11px;font-weight:700}' +
    '#gmt-trust .tb-row input{width:78px;text-align:center;font-size:16px;font-weight:900}#gmt-trust .tb-row.ok{border-color:#86efac;background:#f0fdf4}' +
    '#gmt-trust .tb-ft{display:flex;gap:8px;align-items:center;padding:10px 12px;border-top:1px solid #e2e8f0;flex-wrap:wrap}#gmt-trust .tb-ft span{flex:1;font-size:12.5px;font-weight:800;color:#334155}' +
    '@media(max-width:600px){#gmt-trust{padding:0}#gmt-trust .tb-box{max-height:100vh;height:100%;border-radius:0}}';
  function draftKey(b) { return 'gmt_cycle_' + b; }
  function readDraft(b) { try { return JSON.parse(localStorage.getItem(draftKey(b)) || '{}') || {}; } catch (_) { return {}; } }
  function writeDraft(b, v) { try { if (Object.keys(v).length) localStorage.setItem(draftKey(b), JSON.stringify(v)); else localStorage.removeItem(draftKey(b)); } catch (_) {} }
  function close() { var el = doc.getElementById('gmt-trust'); if (el) el.remove(); doc.removeEventListener('keydown', onKey, true); S = null; }
  function onKey(e) { if (e.key === 'Escape' && doc.getElementById('gmt-trust')) { e.stopPropagation(); close(); } }
  function toast(m, k) { try { (global.showToast || function () {})(m, k || 'info'); } catch (_) {} }

  async function open(o) {
    close(); o = o || {};
    if (!doc.getElementById('gmt-trust-css')) { var st = doc.createElement('style'); st.id = 'gmt-trust-css'; st.textContent = CSS; doc.head.appendChild(st); }
    var brs = (o.branches || []).filter(function (b) { return b && b.key; });
    S = { o: o, tab: o.tab === 'trust' ? 'trust' : 'cycle', b: (brs[0] || {}).key || '', q: '', lv: '' };
    try { var lb = localStorage.getItem('gmt_cycle_branch'); if (lb && brs.some(function (b) { return b.key === lb; })) S.b = lb; } catch (_) {}
    var root = doc.createElement('div'); root.id = 'gmt-trust'; root.setAttribute('data-gmt-modal', 'العدّ الدوّار وثقة الرقم');
    root.innerHTML = '<div class="tb-box"><div class="tb-hd"><b>🔄 العدّ الدوّار · 🎯 ثقة الرقم</b>' +
      '<button data-tab="cycle">🔄 عدّ هالأسبوع</button><button data-tab="trust">🎯 الأضعف ثقة</button>' +
      '<select data-br>' + brs.map(function (b) { return '<option value="' + esc(b.key) + '">' + esc(b.name || b.key) + '</option>'; }).join('') + '</select>' +
      '<input data-q type="search" placeholder="🔎 اسم أو باركود" style="flex:1;min-width:120px">' +
      '<button data-csv title="تنزيل القائمة الظاهرة">⬇️ Excel</button><button data-x title="رجوع (Esc)">✕</button></div>' +
      '<div class="tb-note" data-note>⏳ عم إحسب…</div><div class="tb-body" data-body></div>' +
      '<div class="tb-ft" data-ft><span data-sum></span><button data-send class="go">📤 أرسل للمراجعة</button></div></div>';
    doc.body.appendChild(root); doc.addEventListener('keydown', onKey, true);
    var $ = function (s) { return root.querySelector(s); };
    $('[data-br]').value = S.b;
    $('[data-x]').onclick = close; root.addEventListener('click', function (e) { if (e.target === root) close(); });
    root.querySelectorAll('[data-tab]').forEach(function (bt) { bt.onclick = function () { S.tab = bt.getAttribute('data-tab'); paint(); }; });
    $('[data-br]').onchange = function () { S.b = this.value; try { localStorage.setItem('gmt_cycle_branch', S.b); } catch (_) {} paint(); };
    $('[data-q]').oninput = function () { S.q = this.value.trim().toLowerCase(); paint(); };
    $('[data-csv]').onclick = csv; $('[data-send]').onclick = send;
    $('[data-body]').addEventListener('input', function (e) {
      var inp = e.target.closest('[data-cnt]'); if (!inp) return;
      var dr = readDraft(S.b), v = inp.value.trim(), id = inp.getAttribute('data-cnt');
      if (v === '') delete dr[id]; else dr[id] = v; writeDraft(S.b, dr);
      var row = inp.closest('.tb-row'); if (row) row.classList.toggle('ok', int(v) != null); sum();
    });
    $('[data-body]').addEventListener('click', function (e) { var t = e.target.closest('[data-open]'); if (t && o.onOpenProduct) { var p = byId(t.getAttribute('data-open')); if (p) { close(); o.onOpenProduct(p); } } });
    try { await load(); } catch (_) {}
    if (S) paint();
  }
  function prods() { var p = S.o.products; return (typeof p === 'function' ? p() : p) || []; }
  function byId(id) { return prods().find(function (p) { return String(p.id) === String(id); }); }
  function brName(k) { var b = (S.o.branches || []).find(function (x) { return x.key === k; }); return b ? (b.name || b.key) : k; }
  function match(p) { if (!S.q) return true; if (global.GMTSuggest && GMTSuggest.hitsProduct) return GMTSuggest.hitsProduct(S.q, p);   /* (CAT-F02) البحث المشترك */
    return ((p.name || '') + ' ' + (p.barcode || '')).toLowerCase().indexOf(S.q) >= 0; }
  function img(p) { return p.image_url ? '<img loading="lazy" src="' + esc(p.image_url) + '" alt="">' : '<div class="ph"></div>'; }
  function cur() {
    var root = doc.getElementById('gmt-trust'); if (!root) return [];
    if (S.tab === 'cycle') { var c = cycleList(prods(), { key: S.b }); S.c = c; return c.due.filter(function (r) { return match(r.p); }); }
    var brs = S.o.branches || [];
    return prods().filter(function (p) { return p && !p._is_offer && brs.some(function (b) { return n(p[b.key]) !== 0; }) && match(p); })
      .map(function (p) { return { p: p, t: of(p, brs) }; }).filter(function (r) { return r.t.level !== 'hi'; })
      .sort(function (a, b) { return a.t.score - b.t.score; });
  }
  function paint() {
    var root = doc.getElementById('gmt-trust'); if (!root || !S) return;
    var $ = function (s) { return root.querySelector(s); };
    root.querySelectorAll('[data-tab]').forEach(function (bt) { bt.classList.toggle('on', bt.getAttribute('data-tab') === S.tab); });
    $('[data-br]').style.display = S.tab === 'cycle' ? '' : 'none'; $('[data-ft]').style.display = S.tab === 'cycle' ? '' : 'none';
    var rows = cur(), errs = (D && D.errs) || [];
    if (S.tab === 'cycle') {
      var dr = readDraft(S.b), c = S.c;
      $('[data-note]').innerHTML = '🙈 <b>عدّ أعمى</b>: اكتب شو في <b>فعلياً</b> بـ«' + esc(brName(S.b)) + '» — رقم النظام مخفي عن قصد. ' +
        'القائمة = الأعلى قيمة وحركة اللي ما انعدّت آخر ' + CYCLE_FRESH_DAYS + ' يوم (' + (c ? c.size : 0) + ' من ' + (c ? c.held : 0) + ' منتج بالفرع · ' + (c ? c.fresh : 0) + ' معدود مؤخّراً). المخزون ما بيتغيّر من هون — بيروح «🧾 مطابقة الجرد».' +
        (errs.length ? '<br>⚠️ ' + esc(errs.join(' · ')) : '');
      $('[data-body]').innerHTML = rows.map(function (r) {
        var v = dr[r.p.id] != null ? dr[r.p.id] : '';
        return '<div class="tb-row' + (int(v) != null ? ' ok' : '') + '" data-row="' + esc(r.p.id) + '">' + img(r.p) +
          '<div class="nm"><b data-open="' + esc(r.p.id) + '">' + esc(r.p.name || '') + '</b><small>' + esc(r.p.barcode || 'بلا باركود') + ' · ' +
          (r.days === Infinity ? 'ما انعدّ ولا مرّة' : 'آخر عدّ ' + dt(r.last)) + (r.manual ? ' · ' + r.manual + ' تعديل يدوي بعده' : '') + (r.moves ? ' · ' + r.moves + ' حركة/٣٠ي' : '') + '</small></div>' +
          '<input data-cnt="' + esc(r.p.id) + '" inputmode="numeric" placeholder="العدد" value="' + esc(v) + '" aria-label="العدد الفعلي"></div>';
      }).join('') || '<div style="padding:24px;text-align:center;color:#15803d;font-weight:800">✅ ما في شي مستحقّ العدّ بهالفرع هالأسبوع.</div>';
      sum();
    } else {
      var cnt = { lo: 0, mid: 0 }; rows.forEach(function (r) { cnt[r.t.level]++; });
      $('[data-note]').innerHTML = '🎯 <b>ثقة الرقم</b> = آخر عدّ بكلّ فرع عنده كمّية − التعديلات اليدوية بعده − مصدر الكلفة. الأضعف أوّل: 🔴 ' + cnt.lo + ' · 🟡 ' + cnt.mid + ' (🟢 الموثوقة مخفية).' + (errs.length ? '<br>⚠️ ' + esc(errs.join(' · ')) : '');
      $('[data-body]').innerHTML = rows.slice(0, 300).map(function (r) {
        return '<div class="tb-row" data-row="' + esc(r.p.id) + '">' + img(r.p) + '<div class="nm"><b data-open="' + esc(r.p.id) + '">' + esc(r.p.name || '') + '</b><small>' + r.t.reasons.map(esc).join(' · ') + '</small></div>' + badge(r.t) + '</div>';
      }).join('') + (rows.length > 300 ? '<div style="padding:10px;text-align:center;color:#64748b">… و' + (rows.length - 300) + ' كمان — ضيّق بالبحث أو نزّل Excel</div>' : '') ||
        '<div style="padding:24px;text-align:center;color:#15803d;font-weight:800">✅ كلّ الأرقام موثوقة.</div>';
    }
  }
  function sum() {
    var root = doc.getElementById('gmt-trust'); if (!root || !S || S.tab !== 'cycle') return;
    var dr = readDraft(S.b), ids = Object.keys(dr).filter(function (id) { return int(dr[id]) != null; }), bad = Object.keys(dr).filter(function (id) { return dr[id] !== '' && int(dr[id]) == null; });
    root.querySelector('[data-sum]').textContent = 'معدود ' + ids.length + (S.c ? ' من ' + S.c.due.length : '') + (bad.length ? ' · ⚠️ ' + bad.length + ' رقم غلط' : '') + ' — العدّ محفوظ عالجهاز لحدّ ما تبعته';
  }
  function csv() {
    var rows = cur(), L = ['المنتج,الباركود,' + (S.tab === 'cycle' ? 'آخر عدّ,تعديلات يدوية بعده,حركة 30 يوم,العدد الفعلي' : 'الثقة,المستوى,الأسباب')];
    var dr = readDraft(S.b), q = function (s) { return '"' + String(s == null ? '' : s).replace(/"/g, '""') + '"'; };
    rows.forEach(function (r) { L.push(S.tab === 'cycle' ? [q(r.p.name), q(r.p.barcode), q(r.days === Infinity ? 'أبداً' : dt(r.last)), r.manual, r.moves, q(dr[r.p.id] || '')].join(',') : [q(r.p.name), q(r.p.barcode), r.t.score, q(LV[r.t.level][1]), q(r.t.reasons.join(' · '))].join(',')); });
    var a = doc.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + L.join('\n')], { type: 'text/csv;charset=utf-8' }));
    a.download = (S.tab === 'cycle' ? 'العد_الدوار_' + S.b : 'ثقة_الرقم') + '.csv'; doc.body.appendChild(a); a.click(); setTimeout(function () { a.remove(); }, 1500);
  }
  async function send() {
    var root = doc.getElementById('gmt-trust'); if (!root || !S) return;
    var btn = root.querySelector('[data-send]'); if (btn.disabled) return;
    var b = S.b, dr = readDraft(b), ids = Object.keys(dr).filter(function (id) { return int(dr[id]) != null; });
    var bad = Object.keys(dr).filter(function (id) { return dr[id] !== '' && int(dr[id]) == null; });
    if (bad.length) { toast('⚠️ في ' + bad.length + ' رقم غلط — اكتب أرقام صحيحة بس', 'warning'); return; }
    if (!ids.length) { toast('اكتب عدد منتج واحد عالأقلّ', 'warning'); return; }
    btn.disabled = true; var old = btn.textContent; btn.textContent = '⏳ عم إبعت…';
    try {
      /* رقم النظام لحظة العدّ من الخادم (sys_at) ⇐ التسوية بتطبّق الفرق على الحيّ لحظة الاعتماد */
      var live = {};
      for (var i = 0; i < ids.length; i += 60) {
        var r = await rest('GET', 'products?id=in.(' + ids.slice(i, i + 60).map(encodeURIComponent).join(',') + ')&select=id,name,barcode,' + encodeURIComponent(b));
        (r || []).forEach(function (p) { live[String(p.id)] = p; });
      }
      var who = (S.o.who && S.o.who()) || '';
      var items = ids.filter(function (id) { return live[id]; }).map(function (id) {
        var p = live[id], sys = n(p[b]), act = int(dr[id]);
        return { id: String(id), name: p.name || '', barcode: p.barcode || '', counted_as: p.name || '', actual: act, sys_at: sys, system: sys, diff: act - sys, include: true,
                 note: act === sys ? '' : (act < sys ? 'نقص ' + (sys - act) : 'زيادة ' + (act - sys)) };
      });
      if (!items.length) throw new Error('المنتجات ما انلقت بالقاعدة');
      var sh = items.filter(function (x) { return x.diff < 0; }).length, sp = items.filter(function (x) { return x.diff > 0; }).length;
      var at = new Date().toISOString();
      var ins = await rest('POST', 'stock_counts?select=id', [{ branch_key: b, branch_name: brName(b), counted_by: who || null, total_counted: items.length, total_uncounted: 0,
        shortages_count: sh, surplus_count: sp, created_at: at,
        details: { status: 'submitted', source: 'cycle', mode: 'count', items: items, live_at: at, uncounted: 0, sources: [{ label: '🔄 العدّ الدوّار «' + brName(b) + '» — ' + (who || '—') }] } }], { Prefer: 'return=representation' });
      var id = ins && ins[0] && ins[0].id;
      try { if (global.GMTAudit && GMTAudit.log) GMTAudit.log({ action: 'cycle_count_submit', entity: 'stock_counts', entityId: id, entityName: 'عدّ دوّار ' + brName(b), reason: items.length + ' منتج · مطابق ' + (items.length - sh - sp) + ' · نقص ' + sh + ' · زيادة ' + sp, meta: { branch: b } }); } catch (_) {}
      writeDraft(b, {});
      if (D) items.forEach(function (x) { bump(D.last, key(x.id, b), at); });
      toast('📤 انبعت للمراجعة' + (id ? ' #' + id : '') + ' · مطابق ' + (items.length - sh - sp) + (sh ? ' · نقص ' + sh : '') + (sp ? ' · زيادة ' + sp : '') + ' — المخزون ما تغيّر لحدّ ما تعتمد بـ«🧾 مطابقة الجرد»', 'success');
      try { if (S.o.onSubmitted) S.o.onSubmitted({ id: id, items: items, branch: b }); } catch (_) {}
      paint();
    } catch (e) { toast('⚠️ ما انبعت: ' + (window.GMTApiErr ? GMTApiErr.say(e) : e.message) + ' — العدّ لسّا محفوظ عالجهاز', 'error'); }
    finally { if (btn) { btn.disabled = false; btn.textContent = old; } }
  }

  global.GMTTrust = { load: load, of: of, badge: badge, detailHtml: detailHtml, cycleList: cycleList, open: open, close: close, LV: LV,
    _reset: function () { D = null; Dat = 0; Dp = null; } };
})(window);
