/* ═══════════════════════════════════════════════════════════════════════════
   gmt-catalog-care.js — GMTCare: «نواقص الكتالوج» جوّا المنتجات.html (CAT-F07 · CAT-F04 · CAT-D01 · CAT-D02)
   ① عدّادات النواقص (ماركة · قسم · صور · مواصفات · سعر · والكلفة للأدمن) — كبسة على الرقم بتفلتر المنتجات.
   ② أسعار غريبة (للأدمن · عرض فقط): بلا سعر وعليه مخزون · البيع تحت الكلفة · البيع تحت الحدّ الأدنى.
   ③ 🆕 منتجات فواتير الشراء (٦٠ يوم) اللي لسّا ناقصة (للأدمن).
   ④ تعريف الاستخدام (للأدمن): صورة المنتج + اقتراح من المعلومات الموجودة بس ⇐ موافق / عدّل / تخطّي ⇐ بينكتب بالأسماء البديلة.
      القرارات بسجلّ gmt_audit ⇐ بتكمّل من محلّ ما وقفت من أيّ جهاز. الاستخدام مو معروف ⇐ بينقال «مو معروف» بلا تخمين.
   ⑤ كلفة ناقصة (للأدمن): اقتراح من آخر فاتورة شراء ⇐ ما بينحفظ شي إلا بكبسته، ومع «رجّعها».
   الكلفة ما بتدخل قائمة الصفحة أبداً: بتنقرا لحالها بعد حساب الأدمن.
   GMTCare.mount(host, { list(), get(path), stock(p), onFilter(fn|null, label), repaint() }) · .line(p) سطر الأدمن على البطاقة · منطق صافٍ للفحص: gaps/suggestDef/costHints/oddPrice
   ═══════════════════════════════════════════════════════════════════════════ */
(function (g) {
  'use strict';
  /* نوع المنتج من مجموعته — نفس قاموس tools/catalog/catalog_audit.js حرفيّاً (t_catalog_care بيقارنهم) */
  var TYPE = { 'بانيل ليد': 'بانيل إضاءة ليد', 'عدسات': 'عدسة', 'مايك وتوابعه': 'مايك', 'كاميرات جديد فقط': 'كاميرا', 'اوبن بوكس ومستعمل': 'كاميرا (أوبن بوكس/مستعمل)',
  'اوزمو ورونين': 'جيمبل تثبيت', 'بطاريات وشواحن': 'بطارية/شاحن', 'كف لد واضائة صغيرة': 'إضاءة ليد صغيرة', 'تيوب لايت': 'تيوب لايت (عصا إضاءة)', 'فلاشات': 'فلاش',
  'ستاندات وترايبود': 'ستاند/ترايبود', 'هيد لايت ورؤوس اضائة': 'هيد لايت (رأس إضاءة)', 'ملحقات واكسسوار درون': 'ريموت/ملحق درون', 'سوفت بوكس وعواكس': 'سوفت بوكس',
  'درونات': 'درون', 'إضاءة دائرية': 'رينغ لايت (إضاءة دائرية)', 'هولدرات ومساند وملحقات هاتف': 'هولدر موبايل', 'كروت ذاكرة وملحقاتها ووصلات': 'كرت ذاكرة', 'متفرقات': '' };
  var AR = /[؀-ۿ]/;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function n(x) { var v = Number(x); return isFinite(v) ? v : 0; }
  function t(s) { return String(s == null ? '' : s).trim(); }
  function arr(v) { if (typeof v === 'string') { try { v = JSON.parse(v); } catch (_) { v = null; } } return Array.isArray(v) ? v : []; }
  function specs(p) { var s = p && p.specs; if (typeof s === 'string') { try { s = JSON.parse(s); } catch (_) { s = null; } } return s && typeof s === 'object' && !Array.isArray(s) ? s : {}; }
  function specKeys(p) { var s = specs(p); return Object.keys(s).filter(function (k) { return k.indexOf('__') !== 0 && t(s[k]); }); }

  /* ── منطق صافٍ ── */
  var GAPS = [
    ['brand', 'بلا ماركة', function (p) { return !t(p.brand); }],
    ['group', 'بلا قسم', function (p) { return !t(p.group_name); }],
    ['img', 'بلا صور', function (p) { return !t(p.image_url) && !arr(p.images).filter(Boolean).length; }],
    ['specs', 'بلا مواصفات', function (p) { return !specKeys(p).length; }],
    ['price', 'بلا سعر بيع', function (p) { return !(n(p.price) > 0); }]
  ];
  function gaps(p) { return GAPS.filter(function (x) { return x[2](p); }).map(function (x) { return x[0]; }); }
  function gapName(k) { for (var i = 0; i < GAPS.length; i++) if (GAPS[i][0] === k) return GAPS[i][1]; return k; }
  /* الاسم حروف وأرقام بس (بلا عربي) ⇐ بدّو تعريف استخدام */
  function needsDef(p) { return !!t(p.name) && !AR.test(p.name); }
  /* من المعلومات الموجودة حصراً: النوع من المجموعة · وإلا التصنيف العربي · + مواصفة وحدة بتوضّح (قدرة/قطر/حربة/سعة) · + التوافق إذا قصير */
  var KEYS = /^(القدرة|القوة|القطر|قطر الفلتر|الحربة|السعة|المقاس|القياس|البعد البؤري)$/;
  function suggestDef(p) {
    var gr = t(p.group_name), ty = gr in TYPE ? TYPE[gr] : '', cat = t(p.category), from = [];
    if (ty) from.push('المجموعة «' + gr + '»');
    else if (cat && AR.test(cat) && !/متفرق|أخرى|اخرى|عام/.test(cat)) { ty = cat; from.push('التصنيف «' + cat + '»'); }
    if (!ty) return { known: false, text: '', from: '' };
    var s = specs(p), k = specKeys(p).filter(function (x) { return KEYS.test(t(x)) && typeof s[x] !== 'object' && t(s[x]).length <= 24; })[0], out = ty;
    if (k) { out += ' ' + t(s[k]); from.push('المواصفة «' + k + '»'); }
    var c = typeof p.compat === 'string' ? t(p.compat) : ''; if (c && c.length <= 40) { out += ' لـ' + c; from.push('التوافق'); }
    return { known: true, text: out, from: from.join(' + ') };
  }
  /* بينضاف للأسماء البديلة بلا تكرار · false = موجود أصلاً */
  function addAlt(alt, def) {
    var L = t(alt).split(/\s*[،,]\s*/).filter(Boolean), k = t(def).replace(/\s+/g, ' ');
    if (!k || L.some(function (x) { return x.replace(/\s+/g, ' ').toLowerCase() === k.toLowerCase(); })) return null;
    return L.concat([k]).join('، ');
  }
  /* اقتراح كلفة: آخر فاتورة شراء فيها سعر للمنتج (بالدولار) + الفرق عن الفواتير التانية · فواتير الإلغاء برّا */
  function costHints(invs) {
    var m = {};
    (invs || []).slice().sort(function (a, b) { return String(b.inv_date || b.created_at || '').localeCompare(String(a.inv_date || a.created_at || '')); }).forEach(function (v) {
      if (/cancel/i.test(v.status || '') || (v.currency && v.currency !== 'USD')) return;
      arr(v.items_snapshot).forEach(function (i) {
        var u = n(i && i.unit_price); if (!i || i.id == null || !(u > 0)) return;
        var h = m[String(i.id)] || (m[String(i.id)] = { cost: Math.round(u * 100) / 100, inv: v.inv_number || '', sup: v.supplier || '', at: String(v.inv_date || v.created_at || '').slice(0, 10), transit: v.status === 'transit', n: 0, min: u, max: u });
        h.n++; h.min = Math.min(h.min, u); h.max = Math.max(h.max, u);
      });
    });
    Object.keys(m).forEach(function (k) { m[k].wide = m[k].min > 0 && m[k].max / m[k].min > 1.2; });
    return m;
  }
  function oddPrice(p, c, stock) {
    var pr = n(p.price), out = [];
    if (!(pr > 0) && stock > 0) out.push('zero');
    if (c && pr > 0 && n(c.cost_price) > 0 && pr < n(c.cost_price)) out.push('loss');
    if (c && pr > 0 && n(c.net_cost) > 0 && pr < n(c.net_cost)) out.push('floor');
    return out;
  }
  var ODD = [['zero', 'بلا سعر وعليه مخزون'], ['loss', 'البيع تحت الكلفة'], ['floor', 'البيع تحت الحدّ الأدنى']];
  var PURE = { TYPE: TYPE, GAPS: GAPS, gaps: gaps, needsDef: needsDef, suggestDef: suggestDef, addAlt: addAlt, costHints: costHints, oddPrice: oddPrice };
  if (typeof module !== 'undefined' && module.exports) { module.exports = PURE; return; }
  if (g.GMTCare) return;

  /* ── الواجهة ── */
  var O = null, host = null, on = false, cur = '', COST = null, INV = null, INVERR = '', DEC = null, DECERR = '', showCost = false, last = null, busy = false, prep = null, preErr = '';
  var isAdm = function () { try { return !!(g.GMTRole && GMTRole.isAdmin()); } catch (_) { return false; } };
  var who = function () { try { return (g.GMTRole && GMTRole.name && GMTRole.name()) || 'الأدمن'; } catch (_) { return 'الأدمن'; } };
  async function rest(method, path, body) {
    var d = g.GMT_DB.MAIN, r = await fetch(d.url + '/rest/v1/' + path, { method: method, headers: { apikey: d.key, Authorization: 'Bearer ' + d.key, 'Content-Type': 'application/json', Prefer: 'return=representation' }, body: body == null ? undefined : JSON.stringify(body) });
    var j = null; try { j = await r.json(); } catch (_) {}
    if (!r.ok) throw new Error((j && j.message) || 'HTTP ' + r.status); return j;
  }
  function audit(o) { return rest('POST', 'gmt_audit', [Object.assign({ actor: who(), page: 'المنتجات.html', entity: 'products', sovereign: false }, o)]); }
  async function needAdmin(why) { if (isAdm()) return true; if (g.GMTRole && GMTRole.requireAdmin) await GMTRole.requireAdmin(why); return isAdm(); }
  /* كلفة + فواتير — للأدمن بس، ومرّة وحدة */
  function prepare() {
    if (!isAdm()) return Promise.resolve(false);
    if (!prep) prep = (async function () {
      preErr = '';
      try {
        var rows = g.GMTFetchAll ? await GMTFetchAll(O.get, 'products?select=id,cost_price,net_cost&order=id.asc') : await O.get('products?select=id,cost_price,net_cost&limit=5000');
        COST = {}; rows.forEach(function (r) { COST[String(r.id)] = r; });
      } catch (e) { preErr = 'ما قدرنا نقرا الكلفة'; prep = null; }
      try { INV = await (g.GMTFetchAll ? GMTFetchAll(O.get, 'import_log?select=id,inv_number,supplier,inv_date,created_at,status,currency,items_snapshot&order=id.asc') : O.get('import_log?select=id,inv_number,supplier,inv_date,created_at,status,currency,items_snapshot&limit=1000')); INVERR = ''; }
      catch (e) { INV = null; INVERR = 'ما قدرنا نقرا فواتير الشراء'; prep = null; }
      return true;
    })();
    return prep;
  }
  function costOf(p) { var c = COST && COST[String(p.id)]; return c ? (g.GMTFields ? n(GMTFields.cost(c)) : n(c.cost_price)) : null; }
  function noCost(p) { var c = costOf(p); return c != null && !(c > 0); }
  /* (seq 2794) ولا قطعة بالفروع ولا بالطريق ⇐ ما منطلب سعره ولا كلفته. وصلت منه قطعة ⇐ بيرجع لحاله */
  var WAY = null, wayOf = null;
  function live(p) {
    if (INV && wayOf !== INV) { wayOf = INV; WAY = {}; INV.forEach(function (v) { if (v.status === 'transit') arr(v.items_snapshot).forEach(function (i) { if (i && i.id != null) WAY[String(i.id)] = 1; }); }); }
    return O.stock(p) > 0 || n(p.germany) > 0 || n(p.china) > 0 || !!(WAY && WAY[String(p.id)]);
  }
  function newIds() {
    var m = {}, since = Date.now() - 60 * 864e5;
    (INV || []).forEach(function (v) { if (/cancel/i.test(v.status || '') || new Date(v.created_at || v.inv_date).getTime() < since) return; arr(v.items_snapshot).forEach(function (i) { if (i && i.id != null && !m[String(i.id)]) m[String(i.id)] = v.inv_number || 'فاتورة'; }); });
    return m;
  }
  function filters() {
    var F = GAPS.map(function (x) { return { k: x[0], t: x[1], f: x[0] === 'price' ? function (p) { return x[2](p) && live(p); } : x[2] }; });
    if (isAdm() && COST) {
      F.push({ k: 'cost', t: 'بلا كلفة', f: function (p) { return noCost(p) && live(p); } });
      ODD.forEach(function (o) { F.push({ k: o[0], t: o[1], odd: true, f: function (p) { return oddPrice(p, COST[String(p.id)], O.stock(p)).indexOf(o[0]) >= 0; } }); });
    }
    if (isAdm() && INV) { var N = newIds(); F.push({ k: 'new', t: 'من فواتير الشراء وناقصة', isNew: true, f: function (p) { return !!N[String(p.id)] && (gaps(p).filter(function (k) { return k !== 'price' || live(p); }).length > 0 || noCost(p) && live(p)); } }); }
    return F;
  }
  function css() {
    if (document.getElementById('gmt-care-css')) return; var s = document.createElement('style'); s.id = 'gmt-care-css';
    s.textContent = '.gc{margin:8px 14px 0;background:#fff;border:1px solid rgba(15,18,25,.08);border-radius:16px;padding:10px 12px}.gc-h{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.gc-h b{flex:1;font-size:14px}' +
      '.gc button,.gc-w button{font:inherit;font-weight:800;font-size:13px;border:1px solid rgba(15,18,25,.12);background:#fff;color:#0f1219;border-radius:11px;padding:8px 12px;cursor:pointer;min-height:38px}.gc button.on{background:#D5001C;border-color:#D5001C;color:#fff}.gc button.p,.gc-w button.p{background:#D5001C;border-color:#D5001C;color:#fff}' +
      '.gc-r{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}.gc-s{width:100%;font-size:12px;font-weight:800;color:#5b6472;margin-top:4px}.gc-e{color:#b91c1c;font-size:12.5px;font-weight:800;margin-top:6px}.gc-m{color:#5b6472;font-size:12.5px}' +
      '.gc-w{position:fixed;inset:0;z-index:60;background:rgba(15,18,25,.5);display:grid;place-items:center;padding:12px}.gc-b{background:#fff;border-radius:20px;width:100%;max-width:560px;max-height:92vh;overflow:auto;padding:14px;box-sizing:border-box}' +
      '.gc-b img{width:100%;height:210px;object-fit:contain;background:#f8fafc;border-radius:14px}.gc-b h3{margin:0;font-size:16px;flex:1}.gc-b input{width:100%;box-sizing:border-box;border:1.5px solid #cbd5e1;border-radius:12px;padding:11px;font:inherit;font-weight:700}' +
      '.gc-l{display:flex;gap:10px;align-items:center;padding:9px 0;border-top:1px solid #f1f5f9}.gc-l img{width:48px;height:48px;border-radius:10px;flex:0 0 auto}.gc-l>div{flex:1;min-width:0;font-size:13.5px}.gc-l small{display:block;color:#5b6472}.gc-l small.w{color:#b45309;font-weight:800}';
    document.head.appendChild(s);
  }
  function paint() {
    if (!host) return; css(); host.className = 'gc'; host.hidden = false;
    if (!on) { host.innerHTML = '<div class="gc-h"><b>نواقص الكتالوج</b><button type="button" data-c="open">اعرضها</button></div>'; return; }
    var L = O.list(), F = filters(), adm = isAdm();
    var btn = function (f) { var c = L.filter(f.f).length; return '<button type="button" data-k="' + f.k + '" class="' + (cur === f.k ? 'on' : '') + '">' + esc(f.t) + ' <b>' + c + '</b></button>'; };
    var defs = adm ? L.filter(needsDef).length : 0;
    host.innerHTML = '<div class="gc-h"><b>نواقص الكتالوج</b>' + (cur ? '<button type="button" data-c="all">كلّ المنتجات</button>' : '') + '<button type="button" data-c="close">سكّر</button></div>' +
      '<div class="gc-r">' + F.filter(function (f) { return !f.odd && !f.isNew; }).map(btn).join('') + '</div>' +
      (adm ? (COST ? '<div class="gc-r"><span class="gc-s">أسعار غريبة (عرض بس)</span>' + F.filter(function (f) { return f.odd; }).map(btn).join('') + '</div>' : '<div class="gc-m">عم نجيب الكلفة…</div>') +
        '<div class="gc-r"><span class="gc-s">للمراجعة</span>' + F.filter(function (f) { return f.isNew; }).map(btn).join('') +
        '<button type="button" data-c="def">تعريف الاستخدام <b>' + defs + '</b></button>' + (COST ? '<button type="button" data-c="costs">عبّي الكلفة الناقصة</button><button type="button" data-c="show" class="' + (showCost ? 'on' : '') + '">' + (showCost ? 'خبّي الكلفة' : 'اعرض الكلفة') + '</button>' : '') + '</div>' +
        (preErr || INVERR ? '<div class="gc-e">' + esc([preErr, INVERR].filter(Boolean).join(' · ')) + ' <button type="button" data-c="retry">جرّب مرّة تانية</button></div>' : '')
        : '<div class="gc-r"><button type="button" data-c="adm">أدوات الأدمن: الكلفة والأسعار وتعريف الاستخدام</button></div>');
  }
  function pick(k) {
    cur = cur === k ? '' : k; var f = filters().filter(function (x) { return x.k === cur; })[0]; if (!f) cur = '';
    O.onFilter(f ? f.f : null, f ? f.t : ''); paint();
  }
  /* سطر الأدمن على بطاقة المنتج: الكلفة إذا طلبها أو إذا الفلتر عن الأسعار */
  function line(p) {
    if (!isAdm() || !COST || !(showCost || /^(cost|loss|floor)$/.test(cur))) return '';
    var c = costOf(p), m = COST[String(p.id)]; return '<div class="st" data-cost style="font-weight:800;color:#1f348f">كلفة ' + (c > 0 ? '$' + c : '—') + (cur === 'floor' && m && n(m.net_cost) > 0 ? ' · أدنى $' + n(m.net_cost) : '') + '</div>';
  }
  function win(id, title) {
    var w = document.createElement('div'); w.className = 'gc-w'; w.id = id; w.setAttribute('data-gmt-modal', ''); w.innerHTML = '<div class="gc-b" role="dialog" aria-label="' + esc(title) + '"><div class="gc-h"><h3>' + esc(title) + '</h3><button type="button" data-x data-gmt-close>سكّر</button></div><div data-in></div><div class="gc-e" data-er role="alert"></div></div>';
    var close = function () { w.remove(); paint(); O.repaint(); }; w._gmtClose = close;
    w.addEventListener('click', function (e) { if (e.target === w || e.target.closest('[data-x]')) close(); });
    document.body.appendChild(w); return { el: w, box: w.querySelector('[data-in]'), err: function (m) { w.querySelector('[data-er]').textContent = m || ''; } };
  }

  /* ── ④ تعريف الاستخدام ── */
  async function loadDec() {
    try {
      var r = await (g.GMTFetchAll ? GMTFetchAll(O.get, 'gmt_audit?action=in.(usage_def,usage_def_skip,usage_def_undo)&select=id,entity_id,action&order=id.asc') : O.get('gmt_audit?action=in.(usage_def,usage_def_skip,usage_def_undo)&select=id,entity_id,action&order=id.asc&limit=1000'));
      DEC = {}; (r || []).forEach(function (x) { if (x.action === 'usage_def_undo') delete DEC[String(x.entity_id)]; else DEC[String(x.entity_id)] = x.action === 'usage_def' ? 'ok' : 'skip'; }); DECERR = '';
    } catch (e) { DEC = DEC || {}; DECERR = 'ما قدرنا نجيب شو راجعت قبل — ممكن يطلعلك شي مراجَع'; }
  }
  async function openDefs() {
    if (!await needAdmin('مراجعة تعريف الاستخدام')) return; if (document.getElementById('gc-def')) return;
    var W = win('gc-def', 'تعريف الاستخدام'), skipped = false; W.box.innerHTML = '<div class="gc-m">لحظة…</div>'; await loadDec();
    function queue() {
      return O.list().filter(function (p) { var d = DEC[String(p.id)]; return needsDef(p) && (skipped ? d === 'skip' : !d); })
        .sort(function (a, b) { return (AR.test(a.alt_names || '') ? 1 : 0) - (AR.test(b.alt_names || '') ? 1 : 0) || String(a.group_name || '~').localeCompare(String(b.group_name || '~'), 'ar') || String(a.name).localeCompare(String(b.name)); });
    }
    function draw() {
      if (!W.el.isConnected) return; var q = queue(), all = O.list().filter(needsDef), ok = all.filter(function (p) { return DEC[String(p.id)] === 'ok'; }).length, sk = all.filter(function (p) { return DEC[String(p.id)] === 'skip'; }).length, p = q[0];
      var top = '<div class="gc-m" data-prog>تعرّف ' + ok + ' · تخطّيت ' + sk + ' · باقي ' + (all.length - ok - sk) + '</div>' + (DECERR ? '<div class="gc-e">' + esc(DECERR) + '</div>' : '');
      var tail = '<div class="gc-r">' + (last ? '<button type="button" data-a="undo">رجّع آخر قرار</button>' : '') + (sk || skipped ? '<button type="button" data-a="sk">' + (skipped ? 'رجوع للباقي' : 'اللي تخطّيتهم ' + sk) + '</button>' : '') + '</div>';
      if (!p) { W.box.innerHTML = top + '<p style="text-align:center;font-weight:800;padding:20px 0">' + (skipped ? 'ما في شي متخطّى' : 'خلصوا كلّهم') + '</p>' + tail; return; }
      var s = suggestDef(p), im = t(p.image_url) || arr(p.images)[0] || '';
      W.box.innerHTML = top + (im ? '<img alt="" src="' + esc(im) + '">' : '<div class="gc-m" style="text-align:center;padding:26px;background:#f8fafc;border-radius:14px">بلا صورة</div>') +
        '<h3 style="margin:10px 0 2px" dir="auto" data-pid="' + esc(p.id) + '">' + esc(p.name) + '</h3><div class="gc-m">' + esc(p.group_name || 'بلا قسم') + (t(p.alt_names) ? ' · أسماؤه هلّق: ' + esc(t(p.alt_names).slice(0, 140)) : ' · بلا أسماء بديلة') + '</div>' +
        '<label class="gc-s" style="display:block;margin:10px 0 4px" for="gc-in">' + (s.known ? 'الاقتراح (من ' + esc(s.from) + ') — عدّله إذا بدّك' : 'استخدامه مو معروف عنّا — اكتبه إنت أو تخطّاه') + '</label>' +
        '<input id="gc-in" maxlength="120" value="' + esc(s.text) + '" placeholder="مثلاً: هولدر موبايل">' +
        '<div class="gc-r"><button type="button" class="p" data-a="ok" style="flex:2">موافق، احفظه</button><button type="button" data-a="skip" style="flex:1">تخطّي</button></div>' + tail;
      W.box._p = p;
    }
    W.box.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.id === 'gc-in') { e.preventDefault(); var b = W.box.querySelector('[data-a="ok"]'); if (b) b.click(); } });
    W.box.addEventListener('click', async function (e) {
      var b = e.target.closest('[data-a]'); if (!b || busy) return; var a = b.getAttribute('data-a'), p = W.box._p; W.err('');
      if (a === 'sk') { skipped = !skipped; draw(); return; }
      busy = true; b.disabled = true;
      try {
        if (a === 'ok') {
          var v = t(W.box.querySelector('#gc-in').value); if (!AR.test(v)) throw new Error('اكتب التعريف بالعربي');
          /* القيمة الحاليّة من القاعدة (مو من الشاشة) ⇐ ما مندوس تعديل عمله غيرك */
          var now = (await O.get('products?id=eq.' + encodeURIComponent(p.id) + '&select=id,alt_names'))[0]; if (!now) throw new Error('المنتج ما عاد موجود');
          var old = now.alt_names == null ? null : now.alt_names, nx = addAlt(old, v);
          if (nx != null) { var up = await rest('PATCH', 'products?id=eq.' + encodeURIComponent(p.id), { alt_names: nx, updated_at: new Date().toISOString() }); if (!Array.isArray(up) || !up.length) throw new Error('ما انحفظ'); p.alt_names = nx; }
          DEC[String(p.id)] = 'ok'; last = { p: p, old: old, nx: nx };
          await audit({ action: 'usage_def', entity_id: String(p.id), entity_name: p.name, field: 'alt_names', old_value: old, new_value: nx == null ? old : nx, reason: 'تعريف الاستخدام: ' + v }).catch(function () { W.err('انحفظ التعريف، بس ما تسجّل القرار — ممكن يرجع يطلعلك'); });
        } else if (a === 'skip') {
          await audit({ action: 'usage_def_skip', entity_id: String(p.id), entity_name: p.name, field: 'alt_names', reason: 'تخطّي تعريف الاستخدام' });
          DEC[String(p.id)] = 'skip'; last = { p: p, skip: true };
        } else if (a === 'undo' && last) {
          var L = last;
          if (!L.skip && L.nx != null) {
            var c = (await O.get('products?id=eq.' + encodeURIComponent(L.p.id) + '&select=id,alt_names'))[0]; if (!c || t(c.alt_names) !== t(L.nx)) throw new Error('أسماء «' + L.p.name + '» تغيّرت بعدك — رجّعها من صفحة المنتج');
            var u2 = await rest('PATCH', 'products?id=eq.' + encodeURIComponent(L.p.id), { alt_names: L.old, updated_at: new Date().toISOString() }); if (!Array.isArray(u2) || !u2.length) throw new Error('ما انحفظ'); L.p.alt_names = L.old;
          }
          await audit({ action: 'usage_def_undo', entity_id: String(L.p.id), entity_name: L.p.name, field: 'alt_names', old_value: L.skip ? null : L.nx, new_value: L.skip ? null : L.old, reason: 'رجوع عن قرار تعريف الاستخدام' });
          delete DEC[String(L.p.id)]; last = null;
        }
        draw();
      } catch (er) { W.err('ما زبط: ' + ((er && er.message) || er)); b.disabled = false; }
      busy = false;
    });
    draw();
  }

  /* ── ⑤ كلفة ناقصة ── */
  async function openCosts() {
    if (!await needAdmin('الكلفة الناقصة')) return; await prepare(); if (document.getElementById('gc-cost') || !COST) { paint(); return; }
    var W = win('gc-cost', 'كلفة ناقصة'), H = costHints(INV), done = {};
    function draw() {
      var L = O.list().filter(function (p) { return noCost(p) && live(p) || done[p.id]; }), a = L.filter(function (p) { return H[String(p.id)]; }), b = L.length - a.length;
      W.box.innerHTML = '<div class="gc-m">الاقتراح = سعر القطعة بآخر فاتورة شراء بالدولار. ما بينحفظ شي بلا كبستك.</div>' + (INVERR ? '<div class="gc-e">' + esc(INVERR) + '</div>' : '') +
        (a.length ? a.map(function (p) {
          var h = H[String(p.id)], d = done[p.id], im = t(p.image_url);
          return '<div class="gc-l" data-id="' + esc(p.id) + '">' + (im ? '<img alt="" loading="lazy" src="' + esc(im) + '">' : '') + '<div><b>' + esc(p.name) + '</b><small>' + esc([h.inv, h.sup, h.at].filter(Boolean).join(' · ')) + (h.transit ? ' · لسّا بالطريق' : '') + '</small>' + (h.wide ? '<small class="w">⚠️ سعره اختلف بين الفواتير: $' + h.min + ' – $' + h.max + '</small>' : '') + '</div>' +
            (d ? '<button type="button" data-u="' + esc(p.id) + '">رجّعها</button>' : '<button type="button" class="p" data-s="' + esc(p.id) + '">احفظ $' + h.cost + '</button>') + '</div>';
        }).join('') : '<p style="font-weight:800;text-align:center">ما في اقتراحات من الفواتير</p>') + (b ? '<div class="gc-m" style="margin-top:10px">وكمان ' + b + ' منتج بلا كلفة وما إلهم سعر بأيّ فاتورة — بينكتبوا من صفحة المنتج.</div>' : '');
    }
    W.box.addEventListener('click', async function (e) {
      var s = e.target.closest('[data-s],[data-u]'); if (!s || busy) return; busy = true; s.disabled = true; W.err('');
      var undo = s.hasAttribute('data-u'), id = s.getAttribute(undo ? 'data-u' : 'data-s'), p = O.list().filter(function (x) { return String(x.id) === id; })[0], h = H[id];
      try {
        /* الشرط بالقاعدة نفسها: بيكتب بس إذا لسّا فاضية · والرجوع بس إذا لسّا القيمة اللي كتبناها */
        var old = COST[id].cost_price == null ? null : COST[id].cost_price, to = undo ? done[id].old : h.cost;
        var r = await rest('PATCH', 'products?id=eq.' + encodeURIComponent(id) + (undo ? '&cost_price=eq.' + h.cost : '&or=(cost_price.is.null,cost_price.lte.0)'), { cost_price: to, updated_at: new Date().toISOString() });
        if (!Array.isArray(r) || !r.length) throw new Error('الكلفة تغيّرت من مكان تاني — حدّث الصفحة');
        COST[id].cost_price = to; if (undo) delete done[id]; else done[id] = { old: old };
        await audit({ action: undo ? 'cost_fill_undo' : 'cost_fill', entity_id: id, entity_name: p && p.name, field: 'cost_price', old_value: undo ? String(h.cost) : (old == null ? null : String(old)), new_value: to == null ? null : String(to), reason: undo ? 'رجوع عن تعبئة الكلفة' : 'كلفة من فاتورة ' + (h.inv || '') }).catch(function () { W.err('انحفظت الكلفة، بس ما تسجّلت بالسجلّ'); });
        draw();
      } catch (er) { W.err('ما زبط: ' + ((er && er.message) || er)); s.disabled = false; }
      busy = false;
    });
    draw();
  }

  async function onClick(e) {
    var k = e.target.closest('[data-k]'); if (k) { pick(k.getAttribute('data-k')); return; }
    var b = e.target.closest('[data-c]'); if (!b) return; var c = b.getAttribute('data-c');
    if (c === 'open') { on = true; paint(); await prepare(); paint(); }
    else if (c === 'close') { on = false; if (cur) { cur = ''; O.onFilter(null, ''); } paint(); }
    else if (c === 'all') pick(cur);
    else if (c === 'adm') { if (await needAdmin('نواقص الكتالوج')) { paint(); await prepare(); paint(); wantNew(); } }
    else if (c === 'retry') { prep = null; await prepare(); paint(); }
    else if (c === 'show') { showCost = !showCost; paint(); O.repaint(); }
    else if (c === 'def') openDefs(); else if (c === 'costs') openCosts();
  }
  var want = /[?&]care=new\b/.test(location.search);
  function wantNew() { if (want && isAdm() && INV) { want = false; if (cur !== 'new') pick('new'); } }
  async function mount(el, o) { O = o; host = el; if (!host._gc) { host._gc = 1; host.addEventListener('click', onClick); } if (want) on = true; paint(); if (on) { await prepare(); paint(); wantNew(); } }
  g.GMTCare = Object.assign({ mount: mount, line: line, openDefs: openDefs, openCosts: openCosts }, PURE);
})(typeof window !== 'undefined' ? window : globalThis);
