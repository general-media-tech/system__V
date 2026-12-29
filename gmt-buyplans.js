/* ═══════════════════════════════════════════════════════════════════════════
   🛒 خطط الشراء — PUR-F21 (المالك seq 1393 · 1394 · 1395)
   «اداه جديده اسمها خطط الشراء … احدد انا المنتجات اللي بدي اياها وافضرها كملف اكسيل … يدويا بتضيف عليه سعر الشراء والصوره
    والاسم او عبر كلاود او عبر العقل او كامنيات … لما اشتري فاتوره … اشتريت في التاريخ كذا عدد قطع كذا … اكتب له كم قطعه بدي …
    اكتب لي سعرها او ممكن اعطي سعر اللي عندي» (1393)
   «ممكن انا انشئ فاتوره وابعتها للمورد او ممكن اطلب منه منتجات عرض سعر … احذف السعر … اعدل عليه كملف اكسل» (1394)
   «نحن قاسمين الشراء على دفعات … صفّرت منتج او حذفته تلقائيا يروح للدفعه التي باسفلها … كان 30 وحطيت 15 فينزل الباقي للدفعة
    التي بعدها … ويعطيني دراسه ان هذا الصنف عنا منه في المخزون كذا او على الطريق كذا … واربطه في كل الادوات» (1395)

   الجداول: gmt_buy_plans (خطّة = مورّد/مصدر) · gmt_buy_plan_items (بند: batch = رقم الدفعة · moved_from = نزل من بند)
   القواعد (خريطة الأثر بقسم PUR-F21 في docs/الخطط/حسب_الأداة.md):
   ١) تنقيص الكمّية ⇐ الفرق ينزل للدفعة التالية (لنفس الصنف إن وُجد · وإلّا بند جديد) · تصفير/حذف ⇐ الكلّ ينزل · «إلغاء نهائي» بس بسبب.
   ٢) «✅ اشترينا» بكمّية أقلّ ⇐ الباقي ينزل. ٣) لا حذف من القاعدة: voided + سجلّ العمليات التلقائي (GMTOpLog.before).
   ٤) الدراسة لكلّ بند: بالفروع · على الطريق (عمودا الصين/ألمانيا) · مبيع ٩٠ يوم · آخر شراء (import_log) — ربط بالمنتج يدوي أو تلقائي بالموديل.
   ═══════════════════════════════════════════════════════════════════════════ */
(function (g) {
  'use strict';
  if (g.GMTBuyPlans) return;
  var TP = 'gmt_buy_plans', TI = 'gmt_buy_plan_items';
  var STS = { want: { t: 'بدّي ياه', c: '#475569', b: '#f1f5f9' }, asked: { t: 'طلبنا سعر', c: '#1d4ed8', b: '#eff6ff' }, ordered: { t: 'طلبناه', c: '#b45309', b: '#fffbeb' },
    undecided: { t: 'لسّا ما قرّرنا', c: '#7c3aed', b: '#f5f3ff' }, bought: { t: 'اشتريناه ✓', c: '#15803d', b: '#ecfdf5' }, dropped: { t: 'ألغيناه', c: '#94a3b8', b: '#f8fafc' } };
  var ORG = { china: '🇨🇳 الصين', syria: '🇸🇾 سوريا', local: '🏪 محلي', germany: '🇩🇪 ألمانيا', other: '🌐 غير ذلك' };
  var TRANSIT = ['china', 'germany'];          /* أعمدة «على الطريق» بالجرد (inv_columns) */
  var S = { plans: [], items: [], buys: null, sales: {}, cur: null, q: '', st: '', sel: {}, undo: [], fold: {} };
  var $ = function (s, r) { return (r || document).querySelector(s); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function db() { return (g.GMT_DB && g.GMT_DB.MAIN) || null; }
  function num(v) { var n = parseFloat(String(v == null ? '' : v).replace(/[٠-٩]/g, function (d) { return d.charCodeAt(0) - 1632; }).replace(/,/g, '')); return isFinite(n) ? n : 0; }
  function fq(n) { n = num(n); return Number.isInteger(n) ? String(n) : n.toFixed(2).replace(/\.?0+$/, ''); }
  function money(n) { return '$' + num(n).toFixed(2); }
  function who() { try { var ss = JSON.parse(localStorage.getItem('gmt_session') || 'null'); return (ss && (ss.display_name || ss.username)) || localStorage.getItem('gmt_operator_name') || ''; } catch (_) { return ''; } }
  function N(s) { return String(s || '').toLowerCase().replace(/[\u064B-\u0652]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/\s+/g, ' ').trim(); }
  function arErr(st, t) {
    if (st === 401 || st === 403 || /42501|permission/i.test(t)) return 'ما عندك صلاحية لهالعملية (سجّل دخول كأدمن)';
    if (st === 404 || /42P01|PGRST205/.test(t)) return 'جدول خطط الشراء مو موجود بالقاعدة — بلّغ المطوّر';
    if (/23514|check/i.test(t)) return 'قيمة مو مقبولة بالقاعدة';
    if (!st) return 'ما في اتصال بالإنترنت — جرّب كمان شوي';
    return 'القاعدة رفضت العملية (' + st + ')';
  }
  async function rest(method, path, body, prefer) {
    var d = db(); if (!d) throw new Error('إعدادات القاعدة مو محمّلة');
    var h = { apikey: d.key, Authorization: 'Bearer ' + d.key };
    if (body !== undefined) h['Content-Type'] = 'application/json';
    if (prefer) h.Prefer = prefer;
    var r;
    try { r = await fetch(d.url + '/rest/v1/' + path, { method: method, headers: h, body: body !== undefined ? JSON.stringify(body) : undefined, cache: 'no-store' }); }
    catch (e) { throw new Error(arErr(0, '')); }
    var tx = await r.text();
    if (!r.ok) throw new Error(arErr(r.status, tx));
    return tx ? JSON.parse(tx) : null;
  }
  function toast(msg, undoFn) {
    var t = $('#bp-toast'); if (!t) { t = document.createElement('div'); t.id = 'bp-toast'; t.setAttribute('data-keep-fab', '1'); t.setAttribute('role', 'status'); document.body.appendChild(t); }
    t.innerHTML = '<span>' + esc(msg) + '</span>' + (undoFn ? '<button type="button">↶ تراجع</button>' : '');
    t.className = 'on';
    var UC = window.GMTUndoCore, entry = null;
    if (undoFn && UC && UC.offer) entry = UC.offer('buyplans', { label: String(msg).slice(0, 80), undo: undoFn, onFail: fail }, { bar: false });   /* (SH-D05d) بنسجّلها بالمكوّن الموحّد (Ctrl+Z/القائمة) والزرّ هون بيمرّ منه */
    if (undoFn) t.querySelector('button').onclick = async function () {
      t.className = '';
      if (entry) { var r = await UC.undoEntry('buyplans', entry); if (r && r.ok) toast('رجّعناها متل ما كانت'); return; }
      try { await undoFn(); toast('رجّعناها متل ما كانت'); } catch (e) { fail(e); }
    };
    clearTimeout(toast._t); toast._t = setTimeout(function () { t.className = ''; }, undoFn ? 9000 : 3500);
  }
  function fail(e) { try { GMTAsk.alert('ما زبطت: ' + ((e && e.message) || e) + '\nجرّب مرّة تانية — ما انمسح شي.', { title: 'ما انحفظ', icon: 'danger' }); } catch (_) { alert(e && e.message); } }

  /* ── المنتجات (من صفحة «الناقص» إن جاهزة) ── */
  function host() { return g.GMTBuyHost || null; }
  function prods() { var h = host(); return (h && h.prods && h.prods()) || []; }
  function cols() { var h = host(); return (h && h.cols && h.cols()) || []; }
  /* (PUR-D21b) قياس حيّ: «150w» و«60*90cm» كانوا ينحسبوا رمز موديل ⇒ YM-800BI 150W انربط بـSY-1280 150W غلط. القدرة والمقاس مو موديل. */
  var UNIT = /^(\d+(\.\d+)?(w|mm|cm|m|mah|wh|v|k|kg|g|ml|l|pcs|pc|in|inch)|\d+[*x×]\d+\w*)$/;
  function codes(s) {   /* رموز الموديل: حرف + رقم · ≥٤ (EW-63C ⇐ ew63c · LP-E6 ⇐ lpe6) */
    var out = []; String(s || '').toLowerCase().replace(/[()（）,،/+]/g, ' ').split(/\s+/).forEach(function (t) {
      t = t.replace(/[-_.]/g, ''); if (t.length >= 4 && /[a-z]/.test(t) && /\d/.test(t) && !UNIT.test(t) && out.indexOf(t) < 0) out.push(t);
    }); return out;
  }
  var CATS = [['hood', 'هود'], ['case', 'كفر', 'silicon', 'سيليكون', 'feathery'], ['charger', 'شاحن'], ['battery', 'بطاري'], ['cap', 'غطاء'], ['stand', 'ستاند', 'حامل'], ['softbox', 'سوفت'], ['bag', 'شنط']];
  function catOf(s) { s = N(s); var c = null; CATS.some(function (k) { if (k.some(function (w) { return s.indexOf(w) >= 0; })) { c = k; return true; } }); return c; }
  /* (PUR-D21b) كوبي ≠ أصلي: «بطارية كوبي ون E6» ما بتنربط لحالها بـ«LP-E6 بطارية أصلية» (أنماط تصحيحات المالك: الكوبي والأصلي منتجين) */
  var COPY = /كوبي|copy|تقليد|غير [اأ]صلي|non[- ]?original/i, ORIG = /[اأ]صلي|original|genuine/i;
  /* (PUR-D21c · المالك seq 1765 «خطه لشراء كثير تافهه» + C2598 «اي» = الأداة) البنود بتتجمّع حسب القسم متل إكسل المالك، وكلّ قسم إلو TOTAL.
     القسم بينحسب من الكلمات (اسم البند + المواصفة + اسم المنتج المربوط) — بلا عمود جديد بالقاعدة. الترتيب مهمّ: «شاحن E6» قبل «بطارية»، و«Light stands» ستاند مو إضاءة. */
  var SECS = [
    ['هودات', /\bhood|هود/],
    ['شواحن', /charger|شاحن/],
    ['بطاريات', /batter(y|ies)(?! compartment)|بطاري|\blp-?e\d|\bnp-?[a-z]?\d|\ben-?el/],
    ['فلاشات وتريغر', /flash|speedlite|فلاش|\btt\d{3}|\bit32|\bv1\b|\bv8\d0|\bms ?300|\bsk\d{3}|\bx[12]t|trigger|تريغر/],
    ['ستاندات وترايبودات', /light stands?\b|ستاندات|tripod|ترايبود|monopod|yunteng|\bvct-/],
    ['خلفيات', /backdrop|background|خلفي/],
    ['إضاءة', /\bled|light|lamp|\brgb|rgb\b|إضاء|ضوء|رينغ|ring|\brl-|\bym-|\bay-|هيد/],
    ['سوفت بوكس وعاكسات وصناديق تصوير', /softbox|soft box|سوفت|reflector|عاكس|umbrella|شمسي|studio box|photo box/],
    ['ستاندات وترايبودات', /stand|ستاند|حامل/],
    ['قشاطات وسترات', /strap|قشاط|dual shoulder|\bvest|سترة/],
    ['شنط', /bags?\b|backpack|شنط|حقيب/],
    ['كفرات وحماية', /\bcase|silicon|سيليكون|كفر|feathery|protector/],
    ['أغطية', /\bcaps?\b|غطاء|أغطي|cover/]
  ];
  var SEC_OTHER = 'متفرّقات';
  var SEC_EN = {"هودات": "Lens hoods", "شواحن": "Chargers", "بطاريات": "Batteries", "فلاشات وتريغر": "Flashes & triggers", "خلفيات": "Backdrops", "إضاءة": "Lighting", "سوفت بوكس وعاكسات وصناديق تصوير": "Softboxes, reflectors & photo boxes", "قشاطات وسترات": "Straps & vests", "شنط": "Bags", "كفرات وحماية": "Cases & protection", "أغطية": "Caps & covers", "ستاندات وترايبودات": "Stands & tripods", "متفرّقات": "Others" };

  function secOf(x) {
    var pr = x.product_id && prodIndex().byId[x.product_id];
    var t = String([x.spec, x.name, pr && pr.name].join(' ')).toLowerCase();
    for (var i = 0; i < SECS.length; i++) if (SECS[i][1].test(t)) return SECS[i][0];
    return SEC_OTHER;
  }
  function secRank(n) { for (var i = 0; i < SECS.length; i++) if (SECS[i][0] === n) return i; return 99; }
  function bySecOn() { try { return localStorage.getItem('gmt_bp_bysec') !== '0'; } catch (_) { return true; } }
  function gradeOk(item, name) { var a = String((item.spec || '') + ' ' + (item.name || '')), b = String(name || ''); return !((COPY.test(a) && ORIG.test(b) && !COPY.test(b)) || (COPY.test(b) && ORIG.test(a) && !COPY.test(a))); }
  function catOk(item, name) { var c = catOf((item.spec || '') + ' ' + (item.name || '')); if (!c) return true; var n = N(name); return c.some(function (w) { return n.indexOf(w) >= 0; }); }
  function tokSet(s) { var o = {}; codes(s).forEach(function (t) { o[t] = 1; }); return o; }
  var _pIdx = null, _pLen = -1;
  function prodIndex() {
    var ps = prods(); if (_pIdx && _pLen === ps.length) return _pIdx;
    _pLen = ps.length; _pIdx = { byId: {}, byTok: {} };
    ps.forEach(function (p) { _pIdx.byId[p.id] = p; Object.keys(tokSet(p.name)).forEach(function (t) { (_pIdx.byTok[t] = _pIdx.byTok[t] || []).push(p); }); });
    return _pIdx;
  }
  /* المنتج المربوط: يدوي (product_id) أو تلقائي (رمز موديل واحد بيطابق منتج واحد بنفس النوع) */
  function prodOf(it) {
    var ix = prodIndex();
    if (it.product_id && ix.byId[it.product_id]) return { p: ix.byId[it.product_id], auto: false };
    var hit = null, many = false;
    codes((it.spec || '') + ' ' + (it.name || '')).forEach(function (t) {
      (ix.byTok[t] || []).forEach(function (p) { if (!catOk(it, p.name) || !gradeOk(it, p.name)) return; if (hit && hit !== p) many = true; hit = hit || p; });
    });
    return hit && !many ? { p: hit, auto: true } : null;
  }
  function stockStudy(it) {
    var m = prodOf(it); if (!m) return null;
    var p = m.p, br = 0, tr = 0, parts = [];
    cols().forEach(function (c) {
      var v = num(p[c.key_name]); if (!v) return;
      if (TRANSIT.indexOf(c.key_name) >= 0) tr += v; else if (c.include_in_total) { br += v; parts.push((c.display_name || c.key_name) + ' ' + fq(v)); }
    });
    return { p: p, auto: m.auto, br: br, tr: tr, parts: parts, sold: S.sales[p.id] };
  }

  /* ── سجلّ الشراء: «اشترينا بتاريخ كذا عدد كذا» من فواتير الشراء (import_log) ── */
  function g_poSup(v) { return g.GMTPoName ? GMTPoName.sup(v) : (v.supplier || ''); }   /* (PUR-F96) اسم المورّد بدل رقم النظام */
  async function loadBuys() {
    if (S.buys) return S.buys;
    var rows = [];
    if (g.GMTBuyTrend) await GMTBuyTrend.loadParcels(function (p) { return rest('GET', p); });
    try {
      for (var off = 0; ; off += 100) {
        var r = await rest('GET', 'import_log?select=id,inv_number,inv_type,inv_date,supplier,supplier_inv,status,items_snapshot,created_at&order=created_at.desc&limit=100&offset=' + off);
        rows = rows.concat(r || []); if (!r || r.length < 100 || off > 3000) break;
      }
    } catch (_) { rows = []; }
    var out = [];
    rows.forEach(function (v) {
      if (/cancel|void|ملغ/i.test(v.status || '') || /return|مرتجع/i.test(v.inv_type || '')) return;
      var its = v.items_snapshot; if (typeof its === 'string') { try { its = JSON.parse(its); } catch (_) { its = []; } }
      (its || []).forEach(function (x) {
        if (!x || !num(x.qty)) return;
        var _u = num(x.orig_unit_price) > 0 ? num(x.orig_unit_price) : num(x.unit_price);
        out.push({ no: v.inv_number, sup: g_poSup(v), type: v.inv_type, date: v.inv_date || String(v.created_at || '').slice(0, 10), qty: num(x.qty), name: x.name || '', bc: String(x.barcode || '').toLowerCase(), pid: x.id, tok: tokSet(x.name), inv: v.id, settle: /تسوية/.test((v.supplier || '') + ' ' + (v.inv_number || '')), unit: _u, parts: g.GMTBuyTrend ? GMTBuyTrend.split(x, _u) : null });
      });
    });
    S.buys = out; return out;
  }
  function boughtOf(it) {
    if (!S.buys) return [];
    var m = prodOf(it), bc = m && String(m.p.barcode || '').toLowerCase(), pid = m && m.p.id, cs = codes((it.spec || '') + ' ' + (it.name || ''));
    return S.buys.filter(function (b) {
      if (pid && (b.pid === pid || (bc && b.bc === bc))) return true;
      if (m && !m.auto) return false;
      return cs.some(function (t) { return b.tok[t]; }) && catOk(it, b.name);
    });
  }
  /* (PUR-F51) تغيّر سعر الشراء: بس من سطور منتج واحد (المربوط، أو كلّ السطور لنفس المنتج) — ما منخلط سعر قطعتين */
  function trendOf(it, b) {
    if (!g.GMTBuyTrend) return null; b = b || boughtOf(it); var m = prodOf(it), pid = m && m.p.id, bc = m && String(m.p.barcode || '').toLowerCase(), one = pid || (b[0] && b[0].pid);
    var L = b.filter(function (y) { return !y.settle && y.unit > 0 && one && (y.pid === one || (bc && y.bc === bc)); });
    if (!pid && b.some(function (y) { return y.pid !== one; })) return null;
    var R = []; L.forEach(function (y) { (y.parts || [y.unit]).forEach(function (u) { R.push({ unit: u, qty: y.parts ? 1 : y.qty, at: y.date, inv: y.no, invId: y.inv != null ? y.inv : y.no }); }); });
    return GMTBuyTrend.calc(R);
  }
  function dateAr(d) { try { return new Date(d + 'T12:00:00').toLocaleDateString('ar-SY', { day: 'numeric', month: 'short', year: 'numeric' }); } catch (_) { return d; } }
  async function loadSales(ids) {
    ids = ids.filter(function (id) { return id && S.sales[id] == null; }); if (!ids.length) return;
    var since = new Date(Date.now() - 90 * 864e5).toISOString().slice(0, 10);
    for (var i = 0; i < ids.length; i += 60) {
      var ch = ids.slice(i, i + 60);
      try {
        var r = await rest('GET', 'invoice_items?select=product_id,qty&created_at=gte.' + since + '&product_id=in.(' + ch.join(',') + ')&limit=5000');
        ch.forEach(function (id) { S.sales[id] = 0; }); (r || []).forEach(function (x) { S.sales[x.product_id] = (S.sales[x.product_id] || 0) + num(x.qty); });
      } catch (_) { }
    }
  }

  /* ── التحميل ── */
  async function load() {
    var ps = await rest('GET', TP + '?voided=eq.false&order=updated_at.desc&select=*');
    var its = [];
    for (var off = 0; ; off += 1000) { var r = await rest('GET', TI + '?voided=eq.false&order=batch.asc,sort.asc,created_at.asc&select=*&limit=1000&offset=' + off); its = its.concat(r || []); if (!r || r.length < 1000) break; }
    S.plans = ps || []; S.items = its;
    try { var h = host(); if (h && h.repaint) h.repaint(); } catch (_) {}
  }
  function itemsOf(pid) { return S.items.filter(function (x) { return x.plan_id === pid && !x.voided; }); }
  function planOf(id) { return S.plans.find(function (p) { return p.id === id; }); }
  function batchSet(pid) { var o = {}, pl = planOf(pid); itemsOf(pid).forEach(function (x) { o[x.batch || 1] = 1; }); Object.keys((pl && pl.batch_names) || {}).forEach(function (k) { if (+k > 0) o[+k] = 1; }); return o; }
  function batchName(pl, b) { var n = pl && pl.batch_names && pl.batch_names[String(b)]; return n || ('الدفعة ' + b); }

  /* ══ قائمة الخطط ══ */
  var CSS = '#bp-root .bp-top{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:10px}#bp-root .bp-top .in{flex:1;min-width:180px}' +
    '.bp-cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:10px}' +
    '.bp-card{background:#fff;border:1px solid rgba(15,18,25,.1);border-radius:18px;padding:12px 14px;cursor:pointer;box-shadow:0 1px 2px rgba(15,18,25,.05);text-align:right;font:inherit;color:inherit}' +
    '.bp-card:hover{border-color:#D5001C}.bp-card h3{margin:0 0 4px;font-size:15px;line-height:1.5}.bp-card .m{font-size:12px;color:#5b6472;display:flex;gap:8px;flex-wrap:wrap}' +
    '.bp-strip{display:flex;gap:4px;margin-top:8px;overflow:hidden}.bp-strip img{width:38px;height:38px;border-radius:8px;object-fit:cover;background:#f1f3f6}' +
    '.bp-pill{display:inline-block;border-radius:99px;padding:0 8px;font-size:11.5px;font-weight:900}' +
    '#bp-m{position:fixed;inset:0;z-index:9000;background:#f7f8fa;overflow:auto;-webkit-overflow-scrolling:touch}' +
    '#bp-m .hd{position:sticky;top:0;z-index:3;background:rgba(255,255,255,.97);backdrop-filter:blur(8px);border-bottom:1px solid rgba(15,18,25,.1);padding:8px 12px;display:flex;gap:8px;align-items:center;flex-wrap:wrap}' +
    '#bp-m .hd h2{margin:0;font-size:16px;flex:1;min-width:160px;line-height:1.5}#bp-m .bd{max-width:1280px;margin:0 auto;padding:10px 12px 90px}' +
    '.bp-kp{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px;margin-bottom:10px}.bp-kp div{background:#fff;border:1px solid rgba(15,18,25,.1);border-radius:14px;padding:8px 10px;font-size:12px;color:#5b6472;font-weight:800}.bp-kp b{display:block;font-size:19px;color:#0f1219}' +
    '.bp-tools{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px}.bp-tools .btn{padding:7px 11px;font-size:13px}' +
    '.bp-bh{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:14px 0 6px;padding:8px 10px;background:#0f1219;color:#fff;border-radius:12px;font-weight:900;font-size:13.5px}.bp-bh .sp{flex:1}.bp-bh button{background:rgba(255,255,255,.14);border:0;color:#fff;border-radius:9px;padding:4px 9px;font:inherit;font-size:12px;font-weight:800;cursor:pointer}' +
    '.bp-hdr,.bp-r{display:grid;grid-template-columns:26px 56px minmax(0,1fr) 72px 86px 84px 86px 118px minmax(110px,180px) 34px;gap:7px;align-items:center}' +
    /* (PUR-F22 · A1400 «فورا يظهر عندي توتال الفاتوره … نفس ملف الاكسل») توتال السطر + TOTAL كلّ دفعة + شريط الأحجام فوق */
    '.bp-r .tt{font-weight:900;font-size:13.5px;color:#0f1219;text-align:center;font-variant-numeric:tabular-nums}.bp-r .tt.no{color:#b45309;font-size:11.5px}' +
    '.bp-sh{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:8px 0 2px;padding:5px 10px;border-inline-start:5px solid #D5001C;background:#fff1f2;border-radius:8px;font-size:13px}.bp-sh b{font-size:14px;font-weight:900}.bp-sh span{color:#5b6472;font-weight:800;margin-inline-start:auto}' +
    '.bp-tot{display:flex;gap:10px;flex-wrap:wrap;align-items:center;justify-content:flex-end;margin:4px 0 2px;padding:8px 12px;border:2px solid #0f1219;border-radius:12px;background:#fffbea;font-weight:900;font-size:13.5px}.bp-tot b{font-size:17px}.bp-tot .no{color:#b45309;font-size:12px}' +
    '.bp-sum{position:sticky;top:0;z-index:3;display:flex;gap:6px;overflow-x:auto;padding:6px 0 8px;background:#f5f6f8;margin:0 0 6px}.bp-sum button{flex-shrink:0;border:1.5px solid rgba(15,18,25,.15);background:#fff;border-radius:12px;padding:6px 10px;font:inherit;font-size:11.5px;font-weight:800;color:#5b6472;cursor:pointer;text-align:right}.bp-sum button b{display:block;font-size:16px;color:#0f1219}.bp-sum button.all{background:#0f1219;color:#cbd5e1}.bp-sum button.all b{color:#fff}' +
    '.bp-hdr{font-size:11.5px;font-weight:900;color:#5b6472;padding:0 10px 3px}' +
    '.bp-r{background:#fff;border:1px solid rgba(15,18,25,.1);border-radius:14px;padding:7px 10px;margin-bottom:6px}.bp-r.dn{opacity:.6}.bp-r.dr{opacity:.45}' +
    '.bp-r img,.bp-r .ph{width:56px;height:56px;border-radius:10px;object-fit:cover;background:#f1f3f6;display:grid;place-items:center;color:#94a3b8;font-size:10px;cursor:pointer}' +
    '.bp-r .nm{font-weight:900;font-size:13.5px;line-height:1.45;word-break:break-word}.bp-r .sp2{font-size:11.5px;color:#5b6472;direction:ltr;text-align:right;word-break:break-word}' +
    '.bp-r .st{font-size:11.5px;color:#334155;display:flex;gap:4px 8px;flex-wrap:wrap;margin-top:3px}.bp-r .st span{white-space:nowrap}.bp-r .st .ok{color:#15803d;font-weight:800}.bp-r .st .wy{color:#1d4ed8;font-weight:800}.bp-r .st .lo{color:#b91c1c;font-weight:800}' +
    '.bp-r input.in,.bp-r select{padding:6px 7px;font-size:13.5px;border-radius:9px;width:100%;min-width:0}.bp-r .f small{display:none}' +
    '.bp-r .mv{font-size:11px;color:#b45309;font-weight:800}.bp-r .ac{border:0;background:#f1f5f9;border-radius:9px;height:34px;cursor:pointer;font-size:16px}' +
    '@media (max-width:820px){.bp-hdr{display:none}.bp-r{grid-template-columns:24px 52px minmax(0,1fr) 34px}.bp-r .fs{grid-column:1/-1;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}.bp-r .tt{align-self:end;padding:8px 0;border-radius:10px;background:#f1f5f9}.bp-r .f small{display:block;font-size:10.5px;color:#5b6472;font-weight:800}.bp-r .nt{grid-column:1/-1}.bp-r img,.bp-r .ph{width:52px;height:52px}}' +
    '@media (min-width:821px){.bp-r .fs{display:contents}}' +
    '#bp-toast{position:fixed;bottom:16px;left:50%;transform:translateX(-50%) translateY(140%);z-index:9500;background:#0f1219;color:#fff;border-radius:14px;padding:10px 14px;font-weight:800;font-size:13.5px;display:flex;gap:10px;align-items:center;transition:transform .2s;max-width:92vw}#bp-toast.on{transform:translateX(-50%) translateY(0)}#bp-toast button{background:#D5001C;border:0;color:#fff;border-radius:9px;padding:5px 10px;font:inherit;font-weight:900;cursor:pointer}' +
    '.bp-pick{position:fixed;inset:0;z-index:9200;background:rgba(15,18,25,.5);display:flex;align-items:flex-start;justify-content:center;padding:4vh 10px}.bp-pick .bx{background:#fff;border-radius:18px;width:min(720px,100%);max-height:90vh;display:flex;flex-direction:column;overflow:hidden}' +
    '.bp-pick .bx .h{display:flex;gap:8px;align-items:center;padding:10px 12px;border-bottom:1px solid rgba(15,18,25,.1)}.bp-pick .bx .h b{flex:1}.bp-pick .bx .c{overflow:auto;padding:10px 12px}' +
    '.bp-pick textarea{width:100%;min-height:220px;border:1.5px solid rgba(15,18,25,.1);border-radius:12px;padding:10px;font:inherit;font-size:14px}' +
    '.bp-pr{display:flex;gap:8px;align-items:center;padding:6px;border-radius:12px;cursor:pointer}.bp-pr:hover{background:#f8fafc}.bp-pr img{width:44px;height:44px;border-radius:8px;object-fit:cover;background:#f1f3f6}';
  function css() { if (!document.getElementById('bp-css')) { var s = document.createElement('style'); s.id = 'bp-css'; s.textContent = CSS; document.head.appendChild(s); } }

  function planStats(pid) {
    var its = itemsOf(pid), c = { n: its.length, pcs: 0, val: 0, want: 0, asked: 0, ordered: 0, bought: 0, dropped: 0, batches: {} };
    its.forEach(function (x) { c[x.status] = (c[x.status] || 0) + 1; c.batches[x.batch || 1] = 1; if (x.status !== 'dropped') { c.pcs += num(x.qty); c.val += num(x.qty) * num(x.sup_price); } });
    c.nb = Object.keys(c.batches).length; return c;
  }
  function mount(root) {
    css(); S.root = root;
    root.innerHTML = '<div class="bp-top"><input class="in" id="bp-q" type="search" placeholder="🔎 دوّر بالخطط والبنود (اسم · موديل · ملاحظة)"><button class="btn p" id="bp-new" type="button">➕ خطّة جديدة</button></div>' +
      '<p class="sub" style="margin:0 0 10px">كلّ خطّة = مورّد أو مصدر، مقسومة لدفعات. افتح الخطّة ⇐ عدّل الكمّيات والأسعار متل الإكسل ⇐ صدّر فاتورة أو عرض سعر للمورّد. تنقيص كمّية بدفعة ⇐ الباقي بينزل للدفعة اللي بعدها لحاله.</p>' +
      '<div id="bp-list" class="bp-cards"><div class="em">جارٍ التحميل…</div></div>';
    $('#bp-new').onclick = newPlan;
    $('#bp-q').oninput = function () { S.q = this.value; paintList(); };
    reload();
  }
  async function reload() {
    try { await load(); paintList(); if (S.cur) paintPlan(); }
    catch (e) { var l = $('#bp-list'); if (l) l.innerHTML = '<div class="warn">ما قدرت حمّل خطط الشراء: ' + esc(e.message) + ' — اضغط «تحديث البيانات».</div>'; }
  }
  function paintList() {
    var l = $('#bp-list'); if (!l) return;
    var q = N(S.q);
    var ps = S.plans.slice().sort(function (a, b) { return String(b.updated_at || b.created_at).localeCompare(String(a.updated_at || a.created_at)); });
    if (!ps.length) { l.innerHTML = '<div class="em">ما في خطط لسّا — اضغط «➕ خطّة جديدة».</div>'; return; }
    var html = ps.map(function (p) {
      var its = itemsOf(p.id), hits = q ? its.filter(function (x) { return N([x.name, x.spec, x.note].join(' ')).indexOf(q) >= 0; }) : [];
      if (q && !hits.length && N([p.name, p.supplier, p.note].join(' ')).indexOf(q) < 0) return '';
      var c = planStats(p.id), imgs = its.filter(function (x) { return x.image_url; }).slice(0, 8);
      return '<button type="button" class="bp-card" data-plan="' + esc(p.id) + '"><h3>' + esc(p.name) + '</h3><div class="m">' +
        (p.origin && ORG[p.origin] ? '<span>' + ORG[p.origin] + '</span>' : '') + '<span>' + c.n + ' بند · ' + fq(c.pcs) + ' قطعة' + (c.nb > 1 ? ' · ' + c.nb + ' دفعات' : '') + '</span>' +
        (c.val ? '<span>≈ ' + money(c.val) + '</span>' : '') + '</div><div class="m" style="margin-top:4px">' +
        ['want', 'undecided', 'asked', 'ordered', 'bought'].filter(function (k) { return c[k]; }).map(function (k) { return '<span class="bp-pill" style="background:' + STS[k].b + ';color:' + STS[k].c + '">' + STS[k].t + ' ' + c[k] + '</span>'; }).join('') + '</div>' +
        (q && hits.length ? '<div class="m" style="margin-top:4px;color:#D5001C;font-weight:800">🔎 ' + hits.length + ' بند: ' + esc(hits.slice(0, 3).map(function (x) { return x.name; }).join(' · ')) + '</div>' : '') +
        '<div class="bp-strip">' + imgs.map(function (x) { return '<img loading="lazy" alt="" src="' + esc(x.image_url) + '">'; }).join('') + '</div></button>';
    }).join('');
    l.innerHTML = html || '<div class="em">ما في نتيجة لـ«' + esc(S.q) + '».</div>';
    l.querySelectorAll('[data-plan]').forEach(function (b) { b.onclick = function () { openPlan(b.getAttribute('data-plan'), S.q); }; });
  }
  async function planForm(p) {
    p = p || {};
    return GMTAsk.form('كلّ خطّة = مورّد أو مصدر شراء. البنود بتتقسّم لدفعات جوّاها.', { title: p.id ? 'تعديل الخطّة' : '➕ خطّة شراء جديدة', okText: 'حفظ',
      fields: [{ k: 'name', label: 'اسم الخطّة *', value: p.name || '', placeholder: 'مثلاً: الصين — إكسسوارات الشتوية' },
        { k: 'origin', label: 'المصدر', value: p.origin || 'china', options: Object.keys(ORG).map(function (k) { return { v: k, t: ORG[k] }; }) },
        { k: 'supplier', label: 'المورّد (اختياري)', value: p.supplier || '' },
        { k: 'note', label: 'ملاحظة (اختياري)', value: p.note || '' }],
      submit: function (v) { return String(v.name || '').trim() ? v : { error: 'اكتب اسم الخطّة' }; } });
  }
  async function newPlan(seed) {
    var v = await planForm(); if (!v) return null;
    try {
      var r = await rest('POST', TP, { name: v.name.trim(), origin: v.origin, supplier: v.supplier || null, note: v.note || null, created_by: who() || null }, 'return=representation');
      S.plans.unshift(r[0]); paintList(); if (seed !== true) openPlan(r[0].id); return r[0];
    } catch (e) { fail(e); return null; }
  }

  /* ══ الخطّة (نافذة كاملة · data-gmt-modal) ══ */
  function openPlan(id, q) {
    var pl = planOf(id); if (!pl) return;
    S.cur = id; S.sel = {}; S.st = ''; S.iq = q || '';
    var m = document.getElementById('bp-m'); if (m) m.remove();
    m = document.createElement('div'); m.id = 'bp-m'; m.setAttribute('data-gmt-modal', ''); m.setAttribute('role', 'dialog');
    m._gmtClose = function () { S.cur = null; paintList(); };
    document.body.appendChild(m);
    paintPlan();
    loadBuys().then(function () { if (S.cur === id) paintPlan(); });
    var ids = []; itemsOf(id).forEach(function (x) { var s = prodOf(x); if (s) ids.push(s.p.id); });
    loadSales(ids).then(function () { if (S.cur === id) paintPlan(); });
  }
  function closePlan() { var m = document.getElementById('bp-m'); if (m) m.remove(); S.cur = null; paintList(); }
  /* (PUR-D21d · جداول إكسل المالك الأربعة) «الفاتورة النهائية» = اشتريناه · «غير محدّد» = لسّا ما قرّرنا · «الكميات المخفّضة» = كمّيته نزلت عن الأصل · «المتبقّي للطلب القادم» = اللي نزل من دفعة لدفعة بعدها */
  var VIEWS = [['final', '✅ الفاتورة النهائية'], ['undecided', '❔ غير محدّد'], ['reduced', '➖ الكميات المخفّضة'], ['next', '⏭️ المتبقّي للطلب القادم']];
  function inView(x, v) {
    if (v === 'final') return x.status === 'bought';
    if (v === 'undecided') return x.status === 'undecided';
    if (v === 'reduced') return x.status !== 'dropped' && num(x.orig_qty) > num(x.qty);
    if (v === 'next') return x.status !== 'dropped' && !!x.moved_from;
    return true;
  }
  function visItems() {
    var q = N(S.iq);
    return itemsOf(S.cur).filter(function (x) {
      if (S.st && x.status !== S.st) return false;
      if (S.vw && !inView(x, S.vw)) return false;
      if (q && N([x.name, x.spec, x.note, x.link].join(' ')).indexOf(q) < 0) return false;
      return true;
    });
  }
  function rowHtml(x) {
    var s = stockStudy(x), b = boughtOf(x), st = STS[x.status] || STS.want;
    var info = [];
    if (s) {
      info.push('<span class="' + (s.br ? 'ok' : 'lo') + '" title="' + esc(s.parts.join(' · ')) + '">📦 عنّا ' + fq(s.br) + '</span>');
      if (s.tr) info.push('<span class="wy">🚢 على الطريق ' + fq(s.tr) + '</span>');
      if (s.sold != null) info.push('<span>🛒 مبيع ٩٠ يوم ' + fq(s.sold) + '</span>');
      info.push('<span style="color:#94a3b8">' + (s.auto ? '≈ ' : '🔗 ') + esc(String(s.p.name).slice(0, 40)) + '</span>');
    }
    if (b.length) info.push('<span class="ok">🧾 اشترينا ' + b.slice(0, 2).map(function (y) { return fq(y.qty) + ' · ' + dateAr(y.date) + ' (' + esc([y.sup, y.no].filter(Boolean).join(' · ')) + ')'; }).join(' · ') + (b.length > 2 ? ' +' + (b.length - 2) : '') + '</span>');
    var tr = b.length ? trendOf(x, b) : null; if (tr) info.push(GMTBuyTrend.line(tr));
    var img = x.image_url ? '<img loading="lazy" alt="" data-a="img" src="' + esc(x.image_url) + '" onerror="this.outerHTML=\'<div class=ph data-a=img>بلا صورة</div>\'">' : '<div class="ph" data-a="img">📷 صورة</div>';
    return '<div class="bp-r' + (x.status === 'bought' ? ' dn' : x.status === 'dropped' ? ' dr' : '') + '" data-grid-row data-it="' + esc(x.id) + '">' +
      '<input type="checkbox" class="ck"' + (S.sel[x.id] ? ' checked' : '') + ' aria-label="تحديد">' + img +
      '<div><div class="nm">' + esc(x.name) + '</div>' + (x.spec && N(x.spec) !== N(x.name) ? '<div class="sp2">' + esc(x.spec) + '</div>' : '') +
      (x.moved_from ? '<div class="mv">↓ نزل من دفعة أعلى</div>' : '') + (num(x.orig_qty) && num(x.orig_qty) !== num(x.qty) && !x.moved_from ? '<div class="mv">كانت ' + fq(x.orig_qty) + '</div>' : '') +
      (info.length ? '<div class="st">' + info.join('') + '</div>' : '') + '</div>' +
      '<div class="fs"><label class="f"><small>الكمّية</small><input class="in" data-f="qty" type="number" min="0" inputmode="decimal" value="' + esc(fq(x.qty)) + '" aria-label="الكمّية"></label>' +
      '<label class="f"><small>سعر المورّد $</small><input class="in" data-f="sup_price" type="number" min="0" step="0.01" inputmode="decimal" value="' + (x.sup_price != null ? esc(fq(x.sup_price)) : '') + '" placeholder="—" aria-label="سعر المورّد"></label>' +
      '<label class="f"><small>التوتال $</small><div class="tt' + (rowTot(x) == null ? ' no' : '') + '" data-tt-row="' + esc(x.id) + '">' + (rowTot(x) == null ? 'بلا سعر' : money(rowTot(x))) + '</div></label>' +
      '<label class="f"><small>سعرنا $</small><input class="in" data-f="our_price" type="number" min="0" step="0.01" inputmode="decimal" value="' + (x.our_price != null ? esc(fq(x.our_price)) : '') + '" placeholder="—" aria-label="سعرنا"></label>' +
      '<label class="f"><small>الحالة</small><select data-f="status" class="in" style="color:' + st.c + ';background:' + st.b + '" aria-label="الحالة">' + Object.keys(STS).map(function (k) { return '<option value="' + k + '"' + (k === x.status ? ' selected' : '') + '>' + STS[k].t + '</option>'; }).join('') + '</select></label></div>' +
      '<input class="in nt" data-f="note" value="' + esc(x.note || '') + '" placeholder="ملاحظة" aria-label="ملاحظة">' +
      '<button class="ac" type="button" data-a="menu" aria-label="المزيد">⋯</button></div>';
  }
  /* (PUR-F22 · A1400) التوتال متل ملف الإكسل: سطر = الكمّية × سعر المورّد · الدفعة = مجموع سطورها (بلا الملغى) · بلا سعر ⇐ ما منخمّن، منعدّها */
  function rowTot(x, ov) { var q = ov && ov.f === 'qty' ? num(ov.v) : num(x.qty), pr = ov && ov.f === 'sup_price' ? ov.v : x.sup_price; if (pr == null || String(pr).trim() === '') return q > 0 ? null : 0; return q * num(pr); }
  function totals(all, ov) {
    var R = { b: {}, all: { n: 0, pcs: 0, val: 0, nop: 0 } };
    all.forEach(function (x) { if (x.status === 'dropped') return; var o = ov && ov.id === x.id ? ov : null, bn = x.batch || 1, B = R.b[bn] || (R.b[bn] = { n: 0, pcs: 0, val: 0, nop: 0 });
      var q = o && o.f === 'qty' ? num(o.v) : num(x.qty), t = rowTot(x, o);
      var sk = bn + '|' + secOf(x), SB = (R.s || (R.s = {}))[sk] || (R.s[sk] = { n: 0, pcs: 0, val: 0, nop: 0 });
      [B, R.all, SB].forEach(function (k) { k.n++; k.pcs += q; if (t == null) k.nop++; else k.val += t; }); });
    R.s = R.s || {};
    return R;
  }
  function secTxt(T) { return T.n + ' بند · ' + fq(T.pcs) + ' قطعة · TOTAL ' + money(T.val) + (T.nop ? ' · ⚠️ ' + T.nop + ' بلا سعر' : ''); }
  function totTxt(T) { return T.n + ' بند · ' + fq(T.pcs) + ' قطعة · ' + money(T.val) + (T.nop ? ' · ⚠️ ' + T.nop + ' بلا سعر' : ''); }
  function totRow(T, nm) { return '<span>TOTAL ' + esc(nm) + '</span><span>' + fq(T.pcs) + ' قطعة</span><b data-tt-val>' + money(T.val) + '</b>' + (T.nop ? '<span class="no">+ ' + T.nop + ' بند بلا سعر (مو محسوب)</span>' : ''); }
  function sumBar(TT, pl, bnums) {
    return bnums.map(function (bn) { var T = TT.b[bn] || { pcs: 0, val: 0, nop: 0 }; return '<button type="button" data-go-b="' + bn + '">' + esc(batchName(pl, bn)) + '<b>' + money(T.val) + '</b>' + fq(T.pcs) + ' قطعة' + (T.nop ? ' · ⚠️' + T.nop : '') + '</button>'; }).join('') +
      '<button type="button" class="all" data-go-b="">🧮 الخطّة كلّها<b>' + money(TT.all.val) + '</b>' + fq(TT.all.pcs) + ' قطعة</button>';
  }
  /* بنفس اللحظة اللي عم تكتب فيها (قبل الحفظ) — بلا إعادة رسم */
  function liveTot(ov) {
    var m = document.getElementById('bp-m'), pl = planOf(S.cur); if (!m || !pl) return;
    var all = itemsOf(S.cur), TT = totals(all, ov), x = ov && itemById(ov.id);
    if (x) { var c = m.querySelector('[data-tt-row="' + x.id + '"]'), t = rowTot(x, ov); if (c) { c.textContent = t == null ? 'بلا سعر' : money(t); c.classList.toggle('no', t == null); } }
    Object.keys(TT.b).forEach(function (bn) { var T = TT.b[bn], h = m.querySelector('[data-tt-bh="' + bn + '"]'), r = m.querySelector('[data-tt-bt="' + bn + '"]'); if (h) h.textContent = totTxt(T); if (r) r.innerHTML = totRow(T, batchName(pl, +bn)); });
    Object.keys(TT.s).forEach(function (sk) { var e2 = m.querySelector('[data-tt-sh="' + sk.replace(/"/g, '') + '"]'); if (e2) e2.textContent = secTxt(TT.s[sk]); });
    var sb = m.querySelector('[data-tt-sum]'); if (sb) { var bn2 = Object.keys(batchSet(S.cur)).map(Number).sort(function (a, b) { return a - b; }); sb.innerHTML = sumBar(TT, pl, bn2.length ? bn2 : [1]); }
  }
  function paintPlan() {
    var m = document.getElementById('bp-m'), pl = planOf(S.cur); if (!m || !pl) return;
    var keep = m.scrollTop, all = itemsOf(S.cur), its = visItems(), c = planStats(S.cur);
    var cnt = {}; all.forEach(function (x) { cnt[x.status] = (cnt[x.status] || 0) + 1; });
    var nsel = Object.keys(S.sel).filter(function (k) { return S.sel[k]; }).length;
    var batches = batchSet(S.cur);
    var bnums = Object.keys(batches).map(Number).sort(function (a, b) { return a - b; }); if (!bnums.length) bnums = [1];
    var bought = all.filter(function (x) { return x.status === 'bought'; }).length;
    var TT = totals(all);
    var h = '<div class="hd"><button class="btn" type="button" data-gmt-close data-a="close">→ رجوع</button><h2>' + esc(pl.name) + (pl.supplier ? ' <small style="color:#5b6472;font-weight:700">· ' + esc(pl.supplier) + '</small>' : '') + '</h2>' +
      '<button class="btn" type="button" data-a="editplan">✎ الخطّة</button><button class="btn" type="button" data-a="voidplan">🗑</button></div><div class="bd">' +
      (pl.note ? '<div class="sub">' + esc(pl.note) + '</div>' : '') +
      '<div class="bp-kp"><div>البنود<b>' + c.n + '</b></div><div>القطع<b>' + fq(c.pcs) + '</b></div><div>تقدير بسعر المورّد<b>' + money(c.val) + '</b></div><div>اشتريناها<b>' + bought + ' / ' + c.n + '</b></div></div>' +
      '<div class="bp-sum" data-tt-sum>' + sumBar(TT, pl, bnums) + '</div>' +
      '<div class="bp-tools"><button class="btn p" type="button" data-a="add">➕ بند</button><button class="btn" type="button" data-a="inv">📦 من الجرد</button><button class="btn" type="button" data-a="paste">📋 لصق قائمة / إكسل</button>' +
        (function () { var u = all.filter(function (x) { return !x.product_id; }), au = u.filter(function (x) { var m = prodOf(x); return m && m.auto; }).length; return u.length ? '<button class="btn" type="button" data-a="autolink" title="البنود بلا منتج ما إلها دراسة مخزون">🔗 ربط البنود بالجرد (' + au + ' مقترح · ' + u.length + ' بلا منتج)</button>' : ''; })() +
      '<button class="btn" type="button" data-a="impq">📥 رجّع عرض المورّد</button><span style="flex:1"></span>' +
      '<button class="btn k" type="button" data-a="xl">⬇️ Excel</button><button class="btn" type="button" data-a="pdf">🖨️ PDF</button><button class="btn" type="button" data-a="slip">🧾 ورقة صغيرة</button><button class="btn" type="button" data-a="send">📤 ابعت للمورّد</button><button class="btn" type="button" data-a="copy">نسخ نصّ</button></div>' +
      '<div class="bp-tools"><input class="in" id="bp-iq" type="search" style="flex:1;min-width:170px" placeholder="🔎 دوّر بالبنود" value="' + esc(S.iq) + '">' +
      '<button class="chip' + (!S.st ? ' on' : '') + '" type="button" data-st="">الكلّ ' + all.length + '</button>' +
      Object.keys(STS).filter(function (k) { return cnt[k]; }).map(function (k) { return '<button class="chip' + (S.st === k ? ' on' : '') + '" type="button" data-st="' + k + '">' + STS[k].t + ' ' + cnt[k] + '</button>'; }).join('') +
      '</div><div class="bp-tools bp-views">' + VIEWS.map(function (v) { var n = all.filter(function (x) { return inView(x, v[0]); }).length; return '<button class="chip' + (S.vw === v[0] ? ' on' : '') + '" type="button" data-vw="' + v[0] + '"' + (n ? '' : ' disabled') + '>' + v[1] + ' ' + n + '</button>'; }).join('') +
      '<button class="chip' + (bySecOn() ? ' on' : '') + '" type="button" data-a="bysec" title="تجميع البنود حسب القسم (هودات · بطاريات · إضاءة…) وكلّ قسم مع مجموعه">🗂️ حسب القسم</button>' +
      '<button class="chip" type="button" data-a="selall">☑ تحديد الظاهر</button>' + (nsel ? '<button class="chip on" type="button" data-a="selnone">✕ ' + nsel + ' محدّد</button><button class="chip" type="button" data-a="bulk">⚙️ للمحدّد…</button>' : '') + '</div>' +
      '<div class="bp-hdr"><span></span><span></span><span>البند · الدراسة (عنّا · على الطريق · مبيع · اشترينا)</span><span>الكمّية</span><span>سعر المورّد $</span><span>التوتال $</span><span>سعرنا $</span><span>الحالة</span><span>ملاحظة</span><span></span></div><div data-grid>';
    bnums.forEach(function (bn) {
      var bi = its.filter(function (x) { return (x.batch || 1) === bn; }), ball = all.filter(function (x) { return (x.batch || 1) === bn; });
      var T = TT.b[bn] || { n: 0, pcs: 0, val: 0, nop: 0 };
      var fk = S.cur + ':' + bn;
      h += '<div class="bp-bh" data-batch="' + bn + '" id="bp-b' + bn + '"><span>' + esc(batchName(pl, bn)) + '</span><span style="opacity:.85;font-weight:700" data-tt-bh="' + bn + '">' + totTxt(T) + '</span><span class="sp"></span>' +
        '<button type="button" data-a="bxl">⬇️ Excel الدفعة</button><button type="button" data-a="bname">✎ الاسم</button><button type="button" data-a="bfold">' + (S.fold[fk] ? '▸ فتح' : '▾ طيّ') + '</button></div>';
      if (!S.fold[fk]) {
        if (!bi.length) h += '<div class="em" style="padding:10px">' + (ball.length ? 'ما في بنود بهالفلتر' : 'فاضية') + '</div>';
        else if (!bySecOn()) h += bi.map(rowHtml).join('');
        else {
          var G = {}; bi.forEach(function (x) { var k = secOf(x); (G[k] = G[k] || []).push(x); });
          Object.keys(G).sort(function (a, b) { return secRank(a) - secRank(b); }).forEach(function (k) {
            var sk = bn + '|' + k, ST = TT.s[sk] || { n: 0, pcs: 0, val: 0, nop: 0 };
            h += '<div class="bp-sh" data-sec="' + esc(k) + '"><b>' + esc(k) + '</b><span data-tt-sh="' + esc(sk) + '">' + secTxt(ST) + '</span></div>' + G[k].map(rowHtml).join('');
          });
        }
      }
      if (ball.length) h += '<div class="bp-tot" data-tt-bt="' + bn + '">' + totRow(T, batchName(pl, bn)) + '</div>';
    });
    h += '</div><div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap"><button class="btn" type="button" data-a="newbatch">➕ دفعة جديدة</button></div></div>';
    m.innerHTML = h; m.scrollTop = keep;
    var iq = $('#bp-iq', m); iq.oninput = function () { S.iq = this.value; var p = this.selectionStart; paintPlan(); var n = $('#bp-iq'); n.focus(); try { n.setSelectionRange(p, p); } catch (_) {} };
    m.onclick = onPlanClick; m.onchange = onPlanChange;
    m.oninput = function (e) { var el = e.target, f = el && el.getAttribute && el.getAttribute('data-f'), row = el.closest && el.closest('[data-it]'); if (row && (f === 'qty' || f === 'sup_price')) liveTot({ id: row.getAttribute('data-it'), f: f, v: el.value }); };
  }
  function itemById(id) { return S.items.find(function (x) { return x.id === id; }); }
  async function patch(x, body, quiet) {
    var old = {}; Object.keys(body).forEach(function (k) { old[k] = x[k]; });
    body.updated_at = new Date().toISOString();
    await rest('PATCH', TI + '?id=eq.' + encodeURIComponent(x.id), body, 'return=minimal');
    Object.assign(x, body);
    touchPlan(x.plan_id);
    if (!quiet) toast('انحفظ ✓');
    return old;
  }
  function touchPlan(pid) { var pl = planOf(pid); if (pl) { pl.updated_at = new Date().toISOString(); rest('PATCH', TP + '?id=eq.' + pid, { updated_at: pl.updated_at }, 'return=minimal').catch(function () {}); } }
  async function insert(rows) {
    rows = (Array.isArray(rows) ? rows : [rows]).map(function (r) { return Object.assign({ status: 'want', batch: 1, created_by: who() || null }, r); });
    var out = await rest('POST', TI, rows, 'return=representation');
    S.items = S.items.concat(out || []); if (rows[0]) touchPlan(rows[0].plan_id); return out || [];
  }
  function sameKey(a, b) { if (a.product_id && b.product_id) return a.product_id === b.product_id; return N(a.spec || a.name) === N(b.spec || b.name); }
  /* ١) القاعدة: الباقي بينزل للدفعة التالية (لنفس الصنف إن وُجد) — بترجّع دالّة تراجع */
  async function pushDown(x, q, why) {
    if (!(q > 0)) return null;
    var nb = (x.batch || 1) + 1;
    var t = S.items.find(function (y) { return y.plan_id === x.plan_id && !y.voided && (y.batch || 1) === nb && y.status !== 'dropped' && y.status !== 'bought' && sameKey(y, x); });
    if (t) { var before = num(t.qty); await patch(t, { qty: before + q }, true); return { nb: nb, undo: function () { return patch(t, { qty: before }, true); } }; }
    var nw = (await insert({ plan_id: x.plan_id, product_id: x.product_id || null, name: x.name, spec: x.spec, image_url: x.image_url, link: x.link, qty: q, orig_qty: q, sup_price: x.sup_price, our_price: x.our_price,
      note: why || null, src: x.src || 'manual', batch: nb, moved_from: x.id, sort: x.sort }))[0];
    return { nb: nb, undo: function () { return patch(nw, { voided: true }, true); } };
  }
  async function setQty(x, nq) {
    var old = num(x.qty); nq = Math.max(0, num(nq));
    if (nq === old) return;
    if (nq > old) { var o = await patch(x, { qty: nq }, true); toast('انحفظ ✓', function () { return patch(x, o, true).then(paintPlan); }); return; }
    var rest_ = old - nq, zero = nq === 0;
    var o2 = await patch(x, zero ? { qty: 0, voided: true } : { qty: nq }, true);
    var mv = await pushDown(x, rest_, (zero ? 'نزل كلّه' : 'نزل الباقي (' + fq(rest_) + ')') + ' من ' + batchName(planOf(x.plan_id), x.batch || 1));
    if (zero) S.items = S.items.filter(function (y) { return y !== x; });
    toast((zero ? 'شلناه من هالدفعة و' : '') + 'نزل ' + fq(rest_) + ' للدفعة ' + mv.nb, async function () { await mv.undo(); if (zero) { await patch(x, { qty: old, voided: false }, true); S.items.push(x); } else await patch(x, o2, true); await reload(); });
  }
  async function onPlanChange(e) {
    var el = e.target, row = el.closest('[data-it]');
    if (!row) return;
    var x = itemById(row.getAttribute('data-it')); if (!x) return;
    if (el.classList.contains('ck')) { S.sel[x.id] = el.checked; paintPlan(); return; }
    var f = el.getAttribute('data-f'); if (!f) return;
    try {
      if (f === 'qty') { await setQty(x, el.value); paintPlan(); return; }
      if (f === 'status' && el.value === 'bought') { await markBought(x); paintPlan(); return; }
      var v = el.value, body = {};
      body[f] = (f === 'sup_price' || f === 'our_price') ? (String(v).trim() === '' ? null : num(v)) : (f === 'note' ? (String(v).trim() || null) : v);
      var o = await patch(x, body, true);
      toast('انحفظ ✓', function () { return patch(x, o, true).then(paintPlan); });
      if (f === 'status' || f === 'sup_price') paintPlan();
    } catch (er) { fail(er); paintPlan(); }
  }
  /* ٢) «✅ اشترينا» بكمّية أقلّ ⇐ الباقي ينزل */
  async function markBought(x) {
    var v = await GMTAsk.form('كم قطعة اشترينا فعلاً من «' + x.name + '»؟ إذا أقلّ من ' + fq(x.qty) + ' ⇐ الباقي بينزل للدفعة اللي بعدها.', { title: '✅ اشترينا', okText: 'تمّ',
      fields: [{ k: 'q', label: 'الكمّية المشتراة', type: 'number', value: fq(x.qty) }, { k: 'p', label: 'سعر الشراء $ (اختياري)', type: 'number', value: x.sup_price != null ? fq(x.sup_price) : '' }],
      submit: function (v) { return num(v.q) > 0 ? v : { error: 'اكتب كمّية أكبر من صفر' }; } });
    if (!v) return;
    var q = num(v.q), old = num(x.qty), body = { status: 'bought', qty: q }; if (String(v.p).trim() !== '') body.sup_price = num(v.p);
    var o = await patch(x, body, true), mv = q < old ? await pushDown(x, old - q, 'باقي بعد شراء ' + fq(q) + ' بـ' + batchName(planOf(x.plan_id), x.batch || 1)) : null;
    toast('✅ اشترينا ' + fq(q) + (mv ? ' · نزل ' + fq(old - q) + ' للدفعة ' + mv.nb : ''), async function () { if (mv) await mv.undo(); await patch(x, o, true); paintPlan(); });
  }
  async function onPlanClick(e) {
    var st = e.target.closest('[data-st]'); if (st) { S.st = st.getAttribute('data-st'); paintPlan(); return; }
    var vw = e.target.closest('[data-vw]'); if (vw) { var v0 = vw.getAttribute('data-vw'); S.vw = S.vw === v0 ? '' : v0; paintPlan(); return; }
    var gb = e.target.closest('[data-go-b]'); if (gb) { var tg = gb.getAttribute('data-go-b'), el = tg ? document.getElementById('bp-b' + tg) : document.getElementById('bp-m'); if (el && el.scrollIntoView && tg) el.scrollIntoView({ block: 'start', behavior: 'smooth' }); else if (el) el.scrollTop = 0; return; }
    var b = e.target.closest('[data-a]'); if (!b) return;
    var a = b.getAttribute('data-a'), row = b.closest('[data-it]'), x = row && itemById(row.getAttribute('data-it'));
    var bh = b.closest('[data-batch]'), bn = bh && +bh.getAttribute('data-batch'), pl = planOf(S.cur);
    try {
      if (a === 'close') return closePlan();
      if (a === 'img' && x) return imgMenu(x);
      if (a === 'menu' && x) return itemMenu(x);
      if (a === 'add') return addManual();
      if (a === 'inv') return pickProducts(function (p) { return addFromProduct(p); });
      if (a === 'autolink') return autoLink();
      if (a === 'paste') return pasteList();
      if (a === 'impq') return importQuote();
      if (a === 'xl') return exportXlsx(exportSet());
      if (a === 'bxl') return exportXlsx(itemsOf(S.cur).filter(function (y) { return (y.batch || 1) === bn && y.status !== 'dropped'; }), batchName(pl, bn));
      if (a === 'pdf') return printPlan(exportSet());
      if (a === 'slip') return printSlip(exportSet());
      if (a === 'send') return sendSupplier(exportSet());
      if (a === 'copy') return copyText(exportSet());
      if (a === 'bysec') { try { localStorage.setItem('gmt_bp_bysec', bySecOn() ? '0' : '1'); } catch (_) {} return paintPlan(); }
      if (a === 'selall') { visItems().forEach(function (y) { S.sel[y.id] = true; }); return paintPlan(); }
      if (a === 'selnone') { S.sel = {}; return paintPlan(); }
      if (a === 'bulk') return bulkMenu();
      if (a === 'bfold') { var fk = S.cur + ':' + bn; S.fold[fk] = !S.fold[fk]; return paintPlan(); }
      if (a === 'bname') return renameBatch(bn);
      if (a === 'newbatch') { var mx = Math.max.apply(null, Object.keys(batchSet(S.cur)).map(Number).concat([0])); return renameBatch(mx + 1, true); }
      if (a === 'editplan') { var v = await planForm(pl); if (!v) return; var o = { name: pl.name, origin: pl.origin, supplier: pl.supplier, note: pl.note };
        var nb = { name: v.name.trim(), origin: v.origin, supplier: v.supplier || null, note: v.note || null, updated_at: new Date().toISOString() };
        await rest('PATCH', TP + '?id=eq.' + pl.id, nb, 'return=minimal'); Object.assign(pl, nb); paintPlan(); return toast('انحفظ ✓'); }
      if (a === 'voidplan') {
        var why = await GMTAsk.prompt('ليش بدّك تلغي خطّة «' + pl.name + '»؟ (البنود بتضلّ بالسجلّ وما بتنمسح)', { title: 'إلغاء الخطّة', placeholder: 'السبب' });
        if (!why || !String(why).trim()) return;
        await rest('PATCH', TP + '?id=eq.' + pl.id, { voided: true, voided_at: new Date().toISOString(), voided_by: who() || null, note: (pl.note ? pl.note + ' · ' : '') + 'أُلغيت: ' + String(why).trim() }, 'return=minimal');
        S.plans = S.plans.filter(function (p) { return p !== pl; }); closePlan(); return toast('انلغت الخطّة');
      }
    } catch (er) { fail(er); }
  }
  async function renameBatch(bn, isNew) {
    var pl = planOf(S.cur), cur = (pl.batch_names || {})[String(bn)] || '';
    var v = await GMTAsk.prompt(isNew ? 'اسم الدفعة ' + bn + ' الجديدة (مثلاً: شحنة شباط). بعدها انقل بنود لإلها من «⋯» أو نقّص كمّيات بالدفعة اللي فوقها.' : 'اسم الدفعة ' + bn, { title: isNew ? '➕ دفعة جديدة' : '✎ اسم الدفعة', value: cur || ('الدفعة ' + bn) });
    if (v == null) return;
    var names = Object.assign({}, pl.batch_names || {}); names[String(bn)] = String(v).trim() || ('الدفعة ' + bn);
    await rest('PATCH', TP + '?id=eq.' + pl.id, { batch_names: names, updated_at: new Date().toISOString() }, 'return=minimal');
    pl.batch_names = names;
    paintPlan();
  }
  function exportSet() {
    var ids = Object.keys(S.sel).filter(function (k) { return S.sel[k]; });
    var all = itemsOf(S.cur).filter(function (x) { return x.status !== 'dropped' && num(x.qty) > 0; });
    return ids.length ? all.filter(function (x) { return S.sel[x.id]; }) : all;
  }

  /* ── الإضافة ── */
  function nextSort() { var m = 0; itemsOf(S.cur).forEach(function (x) { m = Math.max(m, num(x.sort)); }); return m + 1; }
  function curBatch() { var bs = itemsOf(S.cur).map(function (x) { return x.batch || 1; }); return bs.length ? Math.min.apply(null, bs) : 1; }
  async function itemForm(x, title) {
    x = x || {};
    var bs = batchSet(S.cur); bs[x.batch || curBatch()] = 1;
    var pl = planOf(S.cur);
    return GMTAsk.form('اسم البند كما بدّك ياه بالفاتورة/عرض السعر. الصورة: رابط أو بعد الحفظ اضغط على مربّع الصورة وارفع من الجهاز.', { title: title || '➕ بند', okText: 'حفظ',
      fields: [{ k: 'name', label: 'الاسم *', value: x.name || '' }, { k: 'spec', label: 'الموديل / المواصفات (للمورّد)', value: x.spec || '', dir: 'ltr' },
        { k: 'qty', label: 'الكمّية', type: 'number', value: x.qty != null ? fq(x.qty) : 1 }, { k: 'sup_price', label: 'سعر المورّد $ (اختياري)', type: 'number', value: x.sup_price != null ? fq(x.sup_price) : '' },
        { k: 'our_price', label: 'سعرنا المقترح $ (اختياري)', type: 'number', value: x.our_price != null ? fq(x.our_price) : '' },
        { k: 'batch', label: 'الدفعة', value: x.batch || curBatch(), options: Object.keys(bs).map(Number).sort(function (a, b) { return a - b; }).map(function (k) { return { v: k, t: batchName(pl, k) }; }) },
        { k: 'image_url', label: 'رابط صورة (اختياري)', value: x.image_url || '', dir: 'ltr', placeholder: 'https://…' },
        { k: 'link', label: 'رابط المنتج (اختياري)', value: x.link || '', dir: 'ltr', placeholder: 'https://…' }, { k: 'note', label: 'ملاحظة', value: x.note || '' }],
      submit: function (v) {
        if (!String(v.name || '').trim()) return { error: 'اكتب الاسم' };
        if (['image_url', 'link'].some(function (k) { return String(v[k] || '').trim() && !/^https?:\/\//i.test(String(v[k]).trim()); })) return { error: 'الرابط لازم يبلّش بـ https://' };
        return v;
      } });
  }
  function cleanForm(v) {
    return { name: v.name.trim(), spec: String(v.spec || '').trim() || null, qty: Math.max(0, num(v.qty)), sup_price: String(v.sup_price).trim() === '' ? null : num(v.sup_price),
      our_price: String(v.our_price).trim() === '' ? null : num(v.our_price), batch: +v.batch || 1, image_url: String(v.image_url || '').trim() || null, link: String(v.link || '').trim() || null, note: String(v.note || '').trim() || null };
  }
  async function addManual() {
    var v = await itemForm(); if (!v) return;
    var r = Object.assign(cleanForm(v), { plan_id: S.cur, src: 'manual', sort: nextSort() }); r.orig_qty = r.qty;
    await insert(r); paintPlan(); toast('انضاف ✓');
  }
  async function addFromProduct(p) {
    var ex = itemsOf(S.cur).find(function (x) { return x.product_id === p.id && x.status !== 'bought'; });
    if (ex) { toast('موجود بالخطّة (' + batchName(planOf(S.cur), ex.batch || 1) + ')'); return; }
    var o = (host() && host().originOf) ? host().originOf(p) : null, cost = o && o.rec && o.rec.last ? num(o.rec.last.cost) : null;
    await insert({ plan_id: S.cur, product_id: p.id, name: p.name, image_url: p.image_url || null, qty: 1, orig_qty: 1, sup_price: cost || null, batch: curBatch(), src: 'lowstock', sort: nextSort(), note: p.barcode ? 'باركود ' + p.barcode : null });
    paintPlan(); toast('انضاف «' + p.name + '»');
  }
  function sheet(title, inner, onClose) {
    var w = document.createElement('div'); w.className = 'bp-pick'; w.setAttribute('data-gmt-modal', '');
    w.innerHTML = '<div class="bx"><div class="h"><b>' + esc(title) + '</b><button class="btn" type="button" data-gmt-close>✕</button></div><div class="c">' + inner + '</div></div>';
    var close = function () { w.remove(); if (onClose) onClose(); };
    w._gmtClose = function () { if (onClose) onClose(); };
    w.querySelector('[data-gmt-close]').onclick = close;
    w.addEventListener('click', function (e) { if (e.target === w) close(); });
    document.body.appendChild(w); return { el: w, close: close };
  }
  /* (PUR-D21b · قياس 23 ك1: ٦ من ١٢١ بند مربوطين) الربط التلقائي بالموديل كان «≈» بس ومو محفوظ ⇒ مراجعة وتثبيت دفعة وحدة.
     ما في ربط بلا كبسة: كلّ اقتراح بمربّع، والغلط بتشيل علامته. اللي بلا اقتراح ⇐ «اربطه» يدوي من ⋯ البند. */
  function autoLink() {
    var u = itemsOf(S.cur).filter(function (x) { return !x.product_id; }), L = u.map(function (x) { var m = prodOf(x); return m && m.auto ? { x: x, p: m.p } : null; }).filter(Boolean);
    var none = u.length - L.length;
    var sh = sheet('🔗 ربط البنود بمنتجات الجرد', !L.length ? '<div class="em">ما في اقتراحات — ' + none + ' بند بلا منتج: اربطهم من ⋯ كلّ بند</div>' :
      '<div class="sub" style="margin-bottom:8px">اقتراح بالموديل لـ' + L.length + ' بند — شيل العلامة عن الغلط ثمّ ثبّت' + (none ? ' · ' + none + ' بند بلا اقتراح (من ⋯ البند)' : '') + '</div>' +
      L.map(function (r, i) { return '<label class="bp-pr" data-al="' + i + '" style="gap:8px;align-items:center"><input type="checkbox" checked data-alc="' + i + '"><div style="flex:1;min-width:0"><b style="font-size:13px">' + esc(r.x.name) + '</b><div style="font-size:12px;color:#475569">⇐ ' + esc(r.p.name) + '</div></div></label>'; }).join('') +
      '<button class="btn p" type="button" data-alok style="width:100%;margin-top:10px">✅ ثبّت الربط</button>');
    var ok = sh.el.querySelector('[data-alok]'); if (!ok) return sh;
    ok.onclick = async function () {
      var pick = L.filter(function (r, i) { var c = sh.el.querySelector('[data-alc="' + i + '"]'); return c && c.checked; }); if (!pick.length) { sh.close(); return; }
      ok.disabled = true; var n = 0, bad = 0;
      for (var i = 0; i < pick.length; i++) { try { await patch(pick[i].x, { product_id: pick[i].p.id, image_url: pick[i].x.image_url || pick[i].p.image_url || null }, true); n++; } catch (_) { bad++; } }
      sh.close(); try { await loadSales(pick.map(function (r) { return r.p.id; })); } catch (_) {}
      paintPlan(); toast('🔗 انربط ' + n + ' بند بالجرد' + (bad ? ' · ⚠️ ' + bad + ' ما زبط' : ''));
    };
    return sh;
  }
  function pickProducts(onPick, title) {
    var sh = sheet(title || '📦 ضيف من الجرد', '<input class="in" id="bp-pq" type="search" placeholder="🔎 اسم · باركود · موديل" style="width:100%;margin-bottom:8px"><div id="bp-pl"></div>');
    var paint = function () {
      var q = N($('#bp-pq', sh.el).value), ps = prods();
      if (!ps.length) { $('#bp-pl', sh.el).innerHTML = '<div class="em">المنتجات لسّا عم تتحمّل…</div>'; return; }
      var G = window.GMTSuggest, r = q && G && G.search ? G.search($('#bp-pq', sh.el).value, ps) : q ? ps.filter(function (p) { return N(p.name + ' ' + (p.barcode || '')).indexOf(q) >= 0; }) : ps.slice(0, 0);
      $('#bp-pl', sh.el).innerHTML = !q ? '<div class="em">اكتب اسم أو باركود</div>' : r.slice(0, 40).map(function (p) {
        var s = stockStudy({ product_id: p.id, name: p.name });
        return '<div class="bp-pr" data-p="' + esc(p.id) + '">' + (p.image_url ? '<img loading="lazy" alt="" src="' + esc(p.image_url) + '">' : '<img alt="">') + '<div style="flex:1"><b style="font-size:13.5px">' + esc(p.name) + '</b><div style="font-size:11.5px;color:#5b6472">' + esc(p.barcode || '') + (s ? ' · عنّا ' + fq(s.br) + (s.tr ? ' · على الطريق ' + fq(s.tr) : '') : '') + '</div></div><span class="btn">＋</span></div>';
      }).join('') + (r.length > 40 ? '<div class="em">' + r.length + ' نتيجة — ضيّق البحث</div>' : '') || '<div class="em">ما في</div>';
    };
    $('#bp-pq', sh.el).oninput = paint; paint(); setTimeout(function () { $('#bp-pq', sh.el).focus(); }, 50);
    $('#bp-pl', sh.el).onclick = async function (e) { var r = e.target.closest('[data-p]'); if (!r) return; var p = prods().find(function (y) { return String(y.id) === r.getAttribute('data-p'); }); if (!p) return; try { await onPick(p); r.style.opacity = .4; } catch (er) { fail(er); } };
    return sh;
  }
  /* لصق قائمة: كلّ سطر بند · من الإكسل (اسم ⇥ كمّية ⇥ سعر) أو «اسم × 10» أو «اسم 10 قطع» */
  function parseLines(t) {
    return String(t || '').split(/\r?\n/).map(function (l) { return l.trim(); }).filter(Boolean).map(function (l) {
      var c = l.split('\t').map(function (s) { return s.trim(); });
      if (c.length >= 2) { var nums = c.slice(1).filter(function (s) { return /^[\d٠-٩.,$\s]+$/.test(s) && s.replace(/[$\s]/g, ''); }).map(num); return { name: c[0], qty: nums[0] || 1, price: nums.length > 1 ? nums[1] : null }; }
      /* «اسم × 20» · «اسم: 20» · «اسم 20 قطعة» — رقم آخر السطر بلا فاصل أو وحدة بيضلّ من الاسم («ستاند 280» = طول مو كمّية) */
      var m = /^(.*\S)\s*[x×*:]\s*([\d٠-٩]+)\s*(?:قطع[ةه]?|pcs|pc|حب[ةه])?\s*$/i.exec(l) || /^(.*\S)\s+([\d٠-٩]+)\s*(?:قطع[ةه]?|pcs|pc|حب[ةه])\s*$/i.exec(l);
      if (m && m[1].replace(/^[•\-\*]\s*/, '').trim().length > 1) return { name: m[1].replace(/^[•\-\*]\s*/, '').trim(), qty: num(m[2]), price: null };
      return { name: l.replace(/^[•\-\*]\s*/, ''), qty: 1, price: null };
    });
  }
  function pasteList() {
    var sh = sheet('📋 لصق قائمة', '<div class="sub">الصق من الإكسل (اسم ⇥ كمّية ⇥ سعر) أو اكتب كلّ بند بسطر: «ستاند ٢٨٠ × 5». الأمنيات بلا كمّية بتنضاف بكمّية ١.</div><textarea id="bp-pt" placeholder="ترايبود\nهودات EW-63C × 20\nشنطة كتف L\t25\t5.43"></textarea><div id="bp-pv" class="sub"></div><button class="btn p" type="button" id="bp-pgo">➕ ضيف</button>');
    var t = $('#bp-pt', sh.el), pv = $('#bp-pv', sh.el);
    t.oninput = function () { var r = parseLines(t.value); pv.textContent = r.length ? r.length + ' بند: ' + r.slice(0, 4).map(function (x) { return x.name + ' ×' + fq(x.qty) + (x.price != null ? ' @' + x.price : ''); }).join(' · ') : ''; };
    $('#bp-pgo', sh.el).onclick = async function () {
      var r = parseLines(t.value); if (!r.length) return;
      var s = nextSort(), b = curBatch(), tab = /\t/.test(t.value);
      try { await insert(r.map(function (x, i) { return { plan_id: S.cur, name: x.name, qty: x.qty, orig_qty: x.qty, sup_price: x.price, batch: b, src: tab ? 'file' : 'wish', sort: s + i }; })); sh.close(); paintPlan(); toast('انضاف ' + r.length + ' بند'); }
      catch (e) { fail(e); }
    };
    setTimeout(function () { t.focus(); }, 50);
  }
  function imgMenu(x) {
    var sh = sheet('📷 صورة «' + x.name + '»', (x.image_url ? '<img src="' + esc(x.image_url) + '" alt="" style="width:100%;max-height:50vh;object-fit:contain;border-radius:12px;background:#f8fafc;margin-bottom:8px">' : '') +
      '<div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn p" type="button" data-i="up">⬆️ من الجهاز / الكاميرا</button><button class="btn" type="button" data-i="url">🔗 رابط</button>' + (x.image_url ? '<button class="btn" type="button" data-i="rm">إزالة</button>' : '') + '</div>');
    sh.el.querySelector('.c').onclick = async function (e) {
      var b = e.target.closest('[data-i]'); if (!b) return; var a = b.getAttribute('data-i');
      try {
        if (a === 'rm') { var o = await patch(x, { image_url: null }, true); sh.close(); paintPlan(); return toast('انشالت', function () { return patch(x, o, true).then(paintPlan); }); }
        if (a === 'url') { var u = await GMTAsk.prompt('رابط الصورة', { title: 'رابط', dir: 'ltr', placeholder: 'https://…' }); if (!u || !/^https?:\/\//i.test(u.trim())) return; await patch(x, { image_url: u.trim() }, true); sh.close(); return paintPlan(); }
        var inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*';
        inp.onchange = async function () {
          var f = inp.files && inp.files[0]; if (!f) return; var d = db();
          try {
            var path = 'buyplan/u-' + Date.now().toString(36) + '.' + ((f.type || '').split('/')[1] || 'jpg').replace(/[^a-z0-9]/gi, '');
            var r = await fetch(d.url + '/storage/v1/object/products-images/' + path, { method: 'POST', headers: { apikey: d.key, Authorization: 'Bearer ' + d.key, 'x-upsert': 'true', 'Content-Type': f.type || 'image/jpeg' }, body: f });
            if (!r.ok) throw new Error(arErr(r.status, ''));
            await patch(x, { image_url: d.url + '/storage/v1/object/public/products-images/' + path }, true); sh.close(); paintPlan(); toast('انرفعت الصورة ✓');
          } catch (er) { fail(er); }
        };
        inp.click();
      } catch (er) { fail(er); }
    };
  }
  async function itemMenu(x) {
    var pl = planOf(x.plan_id), bs = batchSet(x.plan_id);
    var k = await GMTAsk.choose('«' + x.name + '» — ' + batchName(pl, x.batch || 1) + ' · ' + fq(x.qty) + ' قطعة', { title: 'البند', choices: [
      { k: 'edit', t: '✎ تعديل (اسم · موديل · صورة · رابط)', pri: 1 }, { k: 'bought', t: '✅ اشترينا (بكمّية)' }, { k: 'down', t: '⬇️ نزّله للدفعة اللي بعدها' }, { k: 'move', t: '↕ انقله لدفعة…' },
      { k: 'link', t: x.product_id ? '🔗 غيّر المنتج المربوط' : '🔗 اربطه بمنتج بالجرد (للدراسة)' }, { k: 'copy', t: '⧉ انسخه لخطّة تانية' }, { k: 'drop', t: '🗑 إلغاء نهائي (بسبب)' }] });
    try {
      if (k === 'edit') { var v = await itemForm(x, '✎ تعديل البند'); if (!v) return; var o = await patch(x, cleanForm(v), true); paintPlan(); return toast('انحفظ ✓', function () { return patch(x, o, true).then(paintPlan); }); }
      if (k === 'bought') { await markBought(x); return paintPlan(); }
      if (k === 'down') return setQty(x, 0).then(paintPlan);
      if (k === 'move') {
        var mx = Math.max.apply(null, Object.keys(bs).map(Number)) + 1; bs[mx] = 1;
        var nb = await GMTAsk.choose('لأيّ دفعة؟', { title: '↕ نقل', choices: Object.keys(bs).map(Number).filter(function (b) { return b !== (x.batch || 1); }).sort(function (a, b) { return a - b; }).map(function (b) { return { k: String(b), t: batchName(pl, b) + (b === mx ? ' (جديدة)' : '') }; }) });
        if (!nb) return; var o2 = await patch(x, { batch: +nb }, true); paintPlan(); return toast('انتقل لـ' + batchName(pl, +nb), function () { return patch(x, o2, true).then(paintPlan); });
      }
      if (k === 'link') { var sh = pickProducts(async function (p) { await patch(x, { product_id: p.id, image_url: x.image_url || p.image_url || null }, true); sh.close(); S.sales[p.id] == null && await loadSales([p.id]); paintPlan(); toast('انربط بـ«' + p.name + '»'); }, '🔗 اربط «' + x.name + '» بمنتج'); return; }
      if (k === 'copy') {
        var others = S.plans.filter(function (p) { return p.id !== x.plan_id; });
        var to = await GMTAsk.choose('لأيّ خطّة؟', { title: '⧉ نسخ', choices: others.map(function (p) { return { k: p.id, t: p.name }; }).concat([{ k: '__new', t: '➕ خطّة جديدة' }]) });
        if (!to) return; if (to === '__new') { var np = await newPlan(true); if (!np) return; to = np.id; }
        await insert({ plan_id: to, product_id: x.product_id, name: x.name, spec: x.spec, image_url: x.image_url, link: x.link, qty: x.qty, orig_qty: x.qty, sup_price: x.sup_price, our_price: x.our_price, src: x.src, note: 'منسوخ من «' + pl.name + '»' });
        return toast('انْنسخ ✓');
      }
      if (k === 'drop') {
        var why = await GMTAsk.prompt('ليش بدّك تلغيه نهائياً؟ (ما رح ينزل لدفعة تانية — إذا بدّك ياه بعدين اختار «نزّله» بدل)', { title: 'إلغاء نهائي', placeholder: 'السبب' });
        if (!why || !String(why).trim()) return;
        var o3 = await patch(x, { status: 'dropped', note: (x.note ? x.note + ' · ' : '') + 'أُلغي: ' + String(why).trim() }, true); paintPlan();
        return toast('انلغى', function () { return patch(x, o3, true).then(paintPlan); });
      }
    } catch (er) { fail(er); }
  }
  async function bulkMenu() {
    var ids = Object.keys(S.sel).filter(function (k) { return S.sel[k]; }), its = ids.map(itemById).filter(Boolean); if (!its.length) return;
    var k = await GMTAsk.choose(its.length + ' بند محدّد', { title: '⚙️ للمحدّد', choices: [{ k: 'asked', t: '📨 علّمهم «طلبنا سعر»', pri: 1 }, { k: 'ordered', t: '🧾 علّمهم «طلبناه»' }, { k: 'down', t: '⬇️ نزّلهم للدفعة اللي بعدها' }, { k: 'want', t: '↺ رجّعهم «بدّي ياه»' }] });
    if (!k) return;
    try {
      if (k === 'down') { for (var i = 0; i < its.length; i++) await setQty(its[i], 0); }
      else { var olds = []; for (var j = 0; j < its.length; j++) olds.push([its[j], await patch(its[j], { status: k }, true)]); toast(its.length + ' بند ⇐ ' + STS[k].t, async function () { for (var z = 0; z < olds.length; z++) await patch(olds[z][0], olds[z][1], true); paintPlan(); }); }
      S.sel = {}; paintPlan();
    } catch (er) { fail(er); paintPlan(); }
  }

  /* ── التصدير: فاتورة بالأسعار · عرض سعر بلا أسعار («اكتب لي سعرك») · بسعرنا ── */
  var MODES = { quote: { t: '📨 طلب عرض سعر — بلا أسعار (المورّد بيكتب سعره)', col: 'Your unit price $ / سعرك' }, invoice: { t: '🧾 فاتورة / طلب شراء بأسعار المورّد', col: 'Unit price $ / السعر' }, ours: { t: '🏷️ بسعرنا المقترح (عرض مضاد)', col: 'Our target price $ / سعرنا' } };
  async function askMode() { return GMTAsk.choose('شو بدّك تطلّع؟ (ملاحظاتنا الداخلية ما بتطلع للمورّد)', { title: 'تصدير', choices: Object.keys(MODES).map(function (k, i) { return { k: k, t: MODES[k].t, pri: i === 0 ? 1 : 0 }; }) }); }
  function priceOf(x, mode) { return mode === 'invoice' ? x.sup_price : mode === 'ours' ? x.our_price : null; }
  function thumb(url) {
    return new Promise(function (res) {
      if (!url) return res(null);
      var im = new Image(); im.crossOrigin = 'anonymous'; var done = false, t = setTimeout(function () { if (!done) { done = true; res(null); } }, 8000);
      im.onload = function () { if (done) return; done = true; clearTimeout(t); try { var W = 110, r = Math.min(W / im.naturalWidth, W / im.naturalHeight, 1), w = Math.max(1, Math.round(im.naturalWidth * r)), h = Math.max(1, Math.round(im.naturalHeight * r)); var c = document.createElement('canvas'); c.width = w; c.height = h; var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.drawImage(im, 0, 0, w, h); res({ data: c.toDataURL('image/jpeg', 0.82), w: w, h: h }); } catch (_) { res(null); } };
      im.onerror = function () { if (!done) { done = true; clearTimeout(t); res(null); } }; im.src = url;
    });
  }
  async function buildXlsx(items, mode, title) {
    await GMTLazyLib.need('exceljs');
    var pl = planOf(S.cur), wb = new ExcelJS.Workbook(); wb.creator = 'GMT';
    var ws = wb.addWorksheet('Items', { views: [{ rightToLeft: false, state: 'frozen', ySplit: 3 }] });
    ws.mergeCells('A1:I1'); ws.getCell('A1').value = (mode === 'quote' ? 'Request for Quotation' : mode === 'ours' ? 'Purchase request — target prices' : 'Purchase order') + ' — General Media Tech · ' + new Date().toISOString().slice(0, 10) + (title ? ' · ' + title : '');
    ws.getCell('A1').font = { bold: true, size: 14 };
    ws.mergeCells('A2:I2'); ws.getCell('A2').value = mode === 'quote' ? 'Please fill your unit price (USD) in column F and your notes in column H. Do not change column I (ID).' : 'Do not change column I (ID) — we use it to match your reply.';
    ws.getCell('A2').font = { italic: true, color: { argb: 'FF64748B' } };
    var hdr = ['#', 'Photo', 'Item', 'Model / spec', 'Qty', MODES[mode].col, 'Total $', 'Supplier notes', 'ID'];
    ws.getRow(3).values = hdr; ws.getRow(3).height = 24;
    ws.getRow(3).eachCell(function (c) { c.font = { bold: true, color: { argb: 'FFFFFFFF' } }; c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD5001C' } }; c.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true }; });
    [5, 14, 36, 34, 8, 14, 12, 26, 10].forEach(function (w, i) { ws.getColumn(i + 1).width = w; });
    /* (PUR-F22 · A1400 «متل ملف الإكسل») أكتر من دفعة ⇐ كلّ دفعة لحالها مع TOTAL تبعها + TOTAL الكلّ بالآخر (سطور بلا ID ⇐ رجوع العرض بيتجاهلها) */
    var groups = {}; items.forEach(function (x) { var bn = x.batch || 1; (groups[bn] = groups[bn] || []).push(x); });
    var gk = Object.keys(groups).map(Number).sort(function (a, b) { return a - b; }), multi = gk.length > 1, oneSec = null, rn = 4, no = 0, rowOf = [], ord = [], subs = [];
    var totLine = function (r, lbl, e, gg) { r.getCell(4).value = lbl; r.getCell(5).value = { formula: e }; r.getCell(7).value = { formula: gg }; r.getCell(7).numFmt = '#,##0.00'; r.font = { bold: true }; r.eachCell({ includeEmpty: true }, function (c, i) { if (i <= 9) c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFF3C4' } }; }); };
    gk.forEach(function (bn) {
      if (multi) { ws.mergeCells('A' + rn + ':I' + rn); var hc = ws.getCell('A' + rn); hc.value = 'Batch ' + bn; hc.font = { bold: true, color: { argb: 'FFFFFFFF' } }; hc.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F1219' } }; rn++; }
      var first = rn, secSubs = [];
      var parts = [groups[bn]];
      if (bySecOn()) { var SG = {}; groups[bn].forEach(function (x) { var k = secOf(x); (SG[k] = SG[k] || []).push(x); }); parts = Object.keys(SG).sort(function (a, b) { return secRank(a) - secRank(b); }).map(function (k) { var a = SG[k]; a.sec = k; return a; }); }
      parts.forEach(function (part) {
      var sfirst = rn;
      if (part.sec) { ws.mergeCells('A' + rn + ':I' + rn); var sc = ws.getCell('A' + rn); sc.value = (SEC_EN[part.sec] || part.sec) + ' — ' + part.sec; sc.font = { bold: true, color: { argb: 'FF7F1D1D' } }; sc.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFF1F2' } }; rn++; sfirst = rn; }
      part.forEach(function (x) {
        var p = priceOf(x, mode), r = ws.getRow(rn); no++;
        r.values = [no, '', x.name || '', x.spec || '', num(x.qty), p != null ? num(p) : null, { formula: 'IF(F' + rn + '="","",E' + rn + '*F' + rn + ')' }, '', x.id];
        r.height = 66; r.alignment = { vertical: 'middle', wrapText: true };
        r.getCell(6).numFmt = '#,##0.00'; r.getCell(7).numFmt = '#,##0.00';
        if (mode === 'quote') r.getCell(6).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFF7CC' } };
        r.getCell(9).font = { size: 8, color: { argb: 'FF94A3B8' } };
        rowOf.push(rn); ord.push(x); rn++;
      });
      if (part.sec) { totLine(ws.getRow(rn), 'TOTAL ' + (SEC_EN[part.sec] || part.sec), 'SUM(E' + sfirst + ':E' + (rn - 1) + ')', 'SUM(G' + sfirst + ':G' + (rn - 1) + ')'); secSubs.push(rn); rn++; }
      });
      if (secSubs.length) {
        if (multi) { totLine(ws.getRow(rn), 'TOTAL Batch ' + bn, secSubs.map(function (r) { return 'E' + r; }).join('+'), secSubs.map(function (r) { return 'G' + r; }).join('+')); subs.push(rn); rn += 2; }
        else oneSec = secSubs;
      } else if (multi) { totLine(ws.getRow(rn), 'TOTAL Batch ' + bn, 'SUM(E' + first + ':E' + (rn - 1) + ')', 'SUM(G' + first + ':G' + (rn - 1) + ')'); subs.push(rn); rn += 2; }
      else subs.push([first, rn - 1]);
    });
    if (multi) totLine(ws.getRow(rn), 'TOTAL (all batches)', subs.map(function (r) { return 'E' + r; }).join('+'), subs.map(function (r) { return 'G' + r; }).join('+'));
    else if (oneSec) totLine(ws.getRow(rn), 'TOTAL', oneSec.map(function (r) { return 'E' + r; }).join('+'), oneSec.map(function (r) { return 'G' + r; }).join('+'));
    else totLine(ws.getRow(rn), 'TOTAL', 'SUM(E4:E' + (rn - 1) + ')', 'SUM(G4:G' + (rn - 1) + ')');
    var done = 0;
    await (async function () { var i = 0; await Promise.all([0, 1, 2, 3, 4, 5].map(async function () { while (i < items.length) { var k = i++; var t = await thumb(ord[k].image_url); if (t) { var id = wb.addImage({ base64: t.data, extension: 'jpeg' }); ws.addImage(id, { tl: { col: 1.06, row: rowOf[k] - 1 + 0.06 }, ext: { width: t.w * 0.75, height: t.h * 0.75 } }); } done++; } })); })();
    g.__lastBuyPlanBook = wb;
    var buf = await wb.xlsx.writeBuffer();
    var slug = String((pl && pl.origin) || 'plan') + '_' + (g.GMTClock && GMTClock.today ? GMTClock.today() : new Date().toISOString().slice(0, 10));
    return { blob: new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), name: 'GMT_' + (mode === 'quote' ? 'RFQ' : mode === 'ours' ? 'TARGET' : 'PO') + '_' + slug + '.xlsx' };
  }
  function dl(f) { var a = document.createElement('a'); a.href = URL.createObjectURL(f.blob); a.download = f.name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 4000); }
  async function exportXlsx(items, title) {
    if (!items.length) return GMTAsk.alert('ما في بنود (بكمّية) للتصدير.', { title: 'فاضي' });
    var mode = await askMode(); if (!mode) return;
    toast('عم جهّز الملف… (' + items.length + ' بند مع الصور)');
    try { var f = await buildXlsx(items, mode, title); dl(f); toast('نزل الملف ✓ ' + items.length + ' بند'); return f; } catch (e) { fail(e); }
  }
  async function sendSupplier(items) {
    if (!items.length) return GMTAsk.alert('ما في بنود للإرسال.', { title: 'فاضي' });
    var mode = await askMode(); if (!mode) return;
    try {
      var f = await buildXlsx(items, mode), file = new File([f.blob], f.name, { type: f.blob.type });
      if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], title: f.name }); } catch (x) { if (x && x.name === 'AbortError') return; } } else dl(f);   /* سكّر المشاركة ⇒ ما انبعت شي، ما منعلّم */
      var want = items.filter(function (x) { return x.status === 'want'; });
      if (mode === 'quote' && want.length) {   /* (SH-F08) فوراً + تراجع */
        for (var i = 0; i < want.length; i++) await patch(want[i], { status: 'asked' }, true);
        paintPlan();
        toast('تعلّم ' + want.length + ' بند «طلبنا سعر»', async function () { for (var j = 0; j < want.length; j++) if (want[j].status === 'asked') await patch(want[j], { status: 'want' }, true); paintPlan(); });
      }
    } catch (e) { fail(e); }
  }
  async function importQuote() {
    var inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.xlsx';
    inp.onchange = async function () {
      var f = inp.files && inp.files[0]; if (!f) return;
      try {
        await GMTLazyLib.need('exceljs');
        var wb = new ExcelJS.Workbook(); await wb.xlsx.load(await f.arrayBuffer());
        await applyQuote(wb);
      } catch (e) { fail(e); }
    };
    inp.click();
  }
  async function applyQuote(wb) {
        var ws = wb.worksheets[0], hr = 0, col = {};
        ws.eachRow(function (r, n) { if (hr) return; var v = r.values.map(function (c) { return String(c && c.text != null ? c.text : c == null ? '' : c); }); if (v.indexOf('ID') >= 0) { hr = n; v.forEach(function (t, i) { if (t === 'ID') col.id = i; else if (/\$/.test(t) && !/total/i.test(t)) col.p = i; else if (/^qty/i.test(t)) col.q = i; else if (/supplier notes/i.test(t)) col.n = i; }); } });
        if (!hr || !col.id) return GMTAsk.alert('هالملف مو من «خطط الشراء» (ما فيه عمود ID). صدّر من هون وابعته للمورّد، وهو بيرجّعه.', { title: 'ملف مو معروف' });
        var ups = [];
        ws.eachRow(function (r, n) {
          if (n <= hr) return; var id = String(r.getCell(col.id).value || '').trim(), x = itemById(id); if (!x) return;
          var cv = function (i) { var c = r.getCell(i).value; return c && typeof c === 'object' ? (c.result != null ? c.result : c.text) : c; };
          var p = col.p ? cv(col.p) : null, q = col.q ? cv(col.q) : null, nt = col.n ? cv(col.n) : null, b = {};
          if (p != null && String(p).trim() !== '' && num(p) !== num(x.sup_price)) b.sup_price = num(p);
          if (q != null && String(q).trim() !== '' && num(q) !== num(x.qty)) b.qty_sup = num(q);
          if (nt && String(nt).trim()) b.note = (x.note ? x.note + ' · ' : '') + 'المورّد: ' + String(nt).trim();
          if (Object.keys(b).length) ups.push([x, b]);
        });
        if (!ups.length) return GMTAsk.alert('ما في أسعار جديدة بالملف.', { title: 'ما تغيّر شي' });
        var prs = ups.filter(function (u) { return u[1].sup_price != null; }).length, qs = ups.filter(function (u) { return u[1].qty_sup != null; });
        if (!(await GMTAsk.confirm(prs + ' سعر جديد من المورّد' + (qs.length ? ' · و' + qs.length + ' بند غيّر كمّيته (بتنكتب بالملاحظة — إنت بتقرّر)' : '') + '. أطبّق؟', { title: '📥 عرض المورّد', okText: 'طبّق' }))) return;
        for (var i = 0; i < ups.length; i++) {
          var x = ups[i][0], b = ups[i][1];
          if (b.qty_sup != null) { b.note = (b.note || x.note || '') + (b.note || x.note ? ' · ' : '') + 'المورّد عرض كمّية ' + fq(b.qty_sup); delete b.qty_sup; }
          if (b.sup_price != null && x.status === 'asked') b.status = 'want';
          await patch(x, b, true);
        }
        paintPlan(); toast('انطبّق عرض المورّد على ' + ups.length + ' بند');
        return ups.length;
  }
  async function printPlan(items) {
    if (!items.length) return GMTAsk.alert('ما في بنود.', { title: 'فاضي' });
    var mode = await askMode(); if (!mode) return;
    var pl = planOf(S.cur), byB = {}; items.forEach(function (x) { (byB[x.batch || 1] = byB[x.batch || 1] || []).push(x); });
    var html = '<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="UTF-8"><title>' + esc(pl.name) + '</title><style>body{font-family:Cairo,Tahoma,Arial,sans-serif;margin:10mm;color:#1e293b}h1{font-size:17px;margin:0;color:#D5001C}h2{font-size:14px;margin:14px 0 4px;border-bottom:2px solid #D5001C}table{width:100%;border-collapse:collapse;font-size:11.5px}th{background:#f1f5f9;padding:4px;border:1px solid #e2e8f0;text-align:right}td{padding:3px 5px;border:1px solid #e2e8f0;vertical-align:middle}td img{width:46px;height:46px;object-fit:cover;border-radius:6px}.c{text-align:center}.ltr{direction:ltr;text-align:left;font-size:10.5px}</style></head><body><h1>' +
      esc(MODES[mode].t.replace(/^\S+\s/, '')) + ' — ' + esc(pl.name) + '</h1><div>' + new Date().toLocaleDateString('ar-SY') + ' · ' + items.length + ' بند</div>';
    Object.keys(byB).sort(function (a, b) { return a - b; }).forEach(function (bn) {
      var tot = 0;
      html += '<h2>' + esc(batchName(pl, +bn)) + '</h2><table><thead><tr><th class="c">#</th><th>الصورة</th><th>البند</th><th>الموديل</th><th class="c">الكمّية</th><th class="c">' + (mode === 'quote' ? 'السعر (اكتب)' : 'السعر $') + '</th><th class="c">المجموع</th></tr></thead><tbody>';
      byB[bn].forEach(function (x, i) { var p = priceOf(x, mode), t = p != null ? num(p) * num(x.qty) : null; if (t) tot += t; html += '<tr><td class="c">' + (i + 1) + '</td><td>' + (x.image_url ? '<img src="' + esc(x.image_url) + '">' : '') + '</td><td>' + esc(x.name) + '</td><td class="ltr">' + esc(x.spec || '') + '</td><td class="c"><b>' + fq(x.qty) + '</b></td><td class="c">' + (p != null ? num(p).toFixed(2) : '') + '</td><td class="c">' + (t != null ? t.toFixed(2) : '') + '</td></tr>'; });
      html += '</tbody>' + (tot ? '<tfoot><tr><td colspan="6"><b>المجموع</b></td><td class="c"><b>' + tot.toFixed(2) + '</b></td></tr></tfoot>' : '') + '</table>';
    });
    html += '</body></html>'; g.__lastBuyPlanPrint = html;
    g.GMTPrintOpen(html, { frame: true });   /* (PRT-D01d) */
  }
  /* (PRT-Y05) الخطّة على طابعة الفواتير الصغيرة — بلا أسعار، دفعة دفعة */
  function printSlip(items) {
    if (!items.length) return GMTAsk.alert('ما في بنود.', { title: 'فاضي' });
    if (!g.GMTStockSlip) return GMTAsk.alert('ما تحمّلت شاشة الطباعة — تأكّد من النت وجرّب', { title: 'الطباعة' });
    var pl = planOf(S.cur), L = items.map(function (x, i) { return [x, i]; }).sort(function (a, b) { return (a[0].batch || 1) - (b[0].batch || 1) || a[1] - b[1]; }), many = L.some(function (r) { return (r[0].batch || 1) !== (L[0][0].batch || 1); });
    return g.GMTStockSlip.open({ title: 'خطّة شراء', info: [['الخطّة', pl.name], ['التاريخ', new Date().toLocaleDateString('ar-SY')]], items: L.map(function (r) { var x = r[0]; return { name: x.name, qty: x.qty, note: x.spec, group: many ? batchName(pl, x.batch || 1) : '' }; }) });
  }
  function copyText(items) {
    var pl = planOf(S.cur), t = pl.name + ' — ' + (g.GMTClock && GMTClock.today ? GMTClock.today() : new Date().toISOString().slice(0, 10)) + '\n';
    var byB = {}; items.forEach(function (x) { (byB[x.batch || 1] = byB[x.batch || 1] || []).push(x); });
    Object.keys(byB).sort(function (a, b) { return a - b; }).forEach(function (bn) { t += '\n' + batchName(pl, +bn) + '\n' + byB[bn].map(function (x) { return '• ' + x.name + (x.spec && N(x.spec) !== N(x.name) ? ' (' + x.spec + ')' : '') + ' × ' + fq(x.qty); }).join('\n') + '\n'; });
    try { navigator.clipboard.writeText(t); toast('انْنسخ النصّ'); } catch (_) { GMTAsk.alert(t, { title: 'انسخ' }); }
  }

  /* ── ربط بالأدوات: «الناقص بالمخزون» بيعرض «🛒 بخطّة …» ويضيف المحدّد لخطّة ── */
  function badgeFor(p) {
    var hits = S.items.filter(function (x) { if (x.voided || x.status === 'dropped' || x.status === 'bought') return false; var m = prodOf(x); return m && m.p.id === p.id; });
    if (!hits.length) return '';
    return hits.slice(0, 2).map(function (x) { var pl = planOf(x.plan_id); return '<span class="og" style="background:#fef2f2;color:#b91c1c" title="' + esc(pl ? pl.name : '') + '">🛒 ' + fq(x.qty) + ' بـ' + esc(pl ? String(pl.name).slice(0, 22) : 'خطّة') + ' · ' + esc(batchName(pl, x.batch || 1)) + '</span>'; }).join('');
  }
  async function addMany(list, label) {
    if (!list.length) return GMTAsk.alert('حدّد منتجاً واحداً على الأقلّ.', { title: 'لا شيء محدّد' });
    if (!S.plans.length) { try { await load(); } catch (_) {} }
    var to = await GMTAsk.choose(list.length + ' ' + (label || 'منتج') + ' ⇐ لأيّ خطّة؟', { title: '🛒 لخطّة شراء', choices: S.plans.map(function (p) { return { k: p.id, t: p.name }; }).concat([{ k: '__new', t: '➕ خطّة جديدة', pri: !S.plans.length }]) });
    if (!to) return;
    try {
      if (to === '__new') { var np = await newPlan(true); if (!np) return; to = np.id; }
      var ex = itemsOf(to), b = ex.length ? Math.min.apply(null, ex.map(function (x) { return x.batch || 1; })) : 1, s0 = ex.reduce(function (m, x) { return Math.max(m, num(x.sort)); }, 0) + 1, skip = 0;
      var rows = list.filter(function (r) { if (r.product_id && ex.some(function (x) { return x.product_id === r.product_id && x.status !== 'bought'; })) { skip++; return false; } return true; })
        .map(function (r, i) { return Object.assign({ plan_id: to, batch: b, sort: s0 + i, orig_qty: r.qty }, r); });
      if (rows.length) await insert(rows);
      toast('انضاف ' + rows.length + ' للخطّة' + (skip ? ' · ' + skip + ' كانوا موجودين' : ''));
      try { var h = host(); if (h && h.repaint) h.repaint(); } catch (_) {}
      openPlan(to);
    } catch (e) { fail(e); }
  }

  try { if (g.GMTOpLog) { GMTOpLog.before(TI, function (id) { var x = itemById(String(id)); return x ? JSON.parse(JSON.stringify(x)) : null; }); if (GMTOpLog.labels && GMTOpLog.labels.tables) { GMTOpLog.labels.tables[TI] = 'بنود خطط الشراء'; GMTOpLog.labels.tables[TP] = 'خطط الشراء'; } } } catch (_) {}
  g.GMTBuyPlans = { mount: mount, reload: reload, open: openPlan, badgeFor: badgeFor, addMany: addMany, _S: S, _parseLines: parseLines, _codes: codes, _prodOf: prodOf, _setQty: setQty, _boughtOf: boughtOf, _loadBuys: loadBuys, _trendOf: trendOf, _build: buildXlsx, _applyQuote: applyQuote };
})(window);
