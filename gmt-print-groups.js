/* ═══════════════════════════════════════════════════════════════════════════
   gmt-print-groups.js — مجموعات ملصقات محفوظة + طابور طباعة (PRT-F11)
   «كراتين فاتورة» تُحفظ بالاسم من نافذة الملصقات ⇒ تُفتح/تُسمّى/تُحذف/تُطبع · والطابور يطبع مجموعة ورا مجموعة ويتوقّف بينها، ويكمل بعد أيّ انقطاع.
   GMTPrintGroups.saveFrom(items, {name,w,h}) · .open() · .list() · .queue()
   • (PRT-F92) المجموعات على كلّ أجهزة الحساب (gmt_settings · print_groups_<الحساب>)؛ بلا حساب ⇒ هالجهاز بس. الطابور و«ما طُبع» محلّيين: كلّ جهاز طابعته.
   • «ما طُبع» = نفس ذاكرة الوحدات بنافذة الملصقات (GMTPhomemo.units · gmt_print_units_v1) — لا ذاكرة ثانية.
   • الكفالة ممنوعة هنا نهائياً (المالك seq 2241): لا حفظ ولا طابور ولا طباعة جماعية.
   ═══════════════════════════════════════════════════════════════════════════ */
(function (global) {
  'use strict';
  if (global.GMTPrintGroups) return;
  var doc = global.document, LS = 'gmt_print_groups_v1', MAX = 40;
  var BASE = (function () { try { return doc.currentScript.src.replace(/gmt-print-groups\.js.*$/, ''); } catch (_) { return ''; } })();
  var W_MSG = 'ملصق الكفالة يُطبع مرّة واحدة من صفحته — لا يُحفظ بمجموعة ولا يدخل الطابور';
  var R = { busy: false, stop: false };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var PM = function () { return global.GMTPhomemo; };

  /* ── التخزين ── */
  function raw() { var d; try { d = JSON.parse(localStorage.getItem(LS) || 'null'); } catch (_) {} d = d && typeof d === 'object' ? d : {}; return { g: Array.isArray(d.g) ? d.g : [], q: Array.isArray(d.q) ? d.q : [] }; }
  function put(d) { try { localStorage.setItem(LS, JSON.stringify(d)); return true; } catch (_) { return false; } }
  /* ══ (PRT-F92 · seq 2925 «كل ما كان فيه هيك سبب بتصيد هذا النمط») نفس فكرة مهامّ الطباعة (PRT-F90): الأحدث (u) بيغلب · المحذوف بيتسجّل بـgone · منقرا وندمج قبل ما نكتب ══ */
  var DAYS = 14, chain = Promise.resolve(), tm = 0;
  function key() { try { var k = global.GMTPrint.queue.cloud.key(); return k ? k.replace('print_jobs_', 'print_groups_') : ''; } catch (_) { return ''; } }
  function mine(g, k) { return !k || !g.acc || g.acc === k; }
  function uOf(g) { return g.u || Date.parse(g.at) || 0; }
  function goneMap(add) { var g = {}, t = Date.now(); try { g = JSON.parse(localStorage.getItem(LS + '_gone') || '{}') || {}; } catch (_) {} Object.assign(g, add || {}); Object.keys(g).forEach(function (k) { if (t - g[k] > DAYS * 864e5) delete g[k]; }); if (add) try { localStorage.setItem(LS + '_gone', JSON.stringify(g)); } catch (_) {} return g; }
  var body = function (g) { return JSON.stringify([g.name, g.w, g.h, g.items]); };
  function load() { var d = raw(), k = key(); return { g: d.g.filter(function (g) { return mine(g, k); }), q: d.q }; }
  /* كلّ حفظ/تسمية/حذف بيمرّ من هون: منعرف شو تغيّر لحالنا، والطابور لحاله ما بيزامن */
  function store(d) {
    var k = key(), o = raw(), by = {}, now = Date.now(), del = {}, ch = 0; o.g.forEach(function (g) { by[g.id] = g; });
    d.g.forEach(function (g) { var p = by[g.id]; if (!p || body(p) !== body(g)) { g.u = now; if (k) g.acc = k; ch++; } delete by[g.id]; });
    var hid = Object.keys(by).map(function (i) { return by[i]; }).filter(function (g) { if (!mine(g, k)) return true; del[g.id] = now; ch++; return false; });
    if (!put({ g: d.g.concat(hid), q: d.q })) return false;
    if (Object.keys(del).length) goneMap(del);
    if (ch && k) { clearTimeout(tm); tm = setTimeout(sync, 400); }
    return true;
  }
  var cst = '';
  function sync() { return (chain = chain.then(go, go)); }
  async function go() {
    var D = global.GMT_DB && global.GMT_DB.MAIN, k = key(); if (!D || !D.url || !k) return false;
    var H = { apikey: D.key, Authorization: 'Bearer ' + D.key };
    try {
      var r = await global.fetch(D.url + '/rest/v1/gmt_settings?key=eq.' + k + '&select=value', { headers: H }); if (!r.ok) throw new Error('HTTP ' + r.status);
      var v = ((await r.json())[0] || {}).value; if (typeof v === 'string') { try { v = JSON.parse(v); } catch (_) { v = null; } } v = v && Array.isArray(v.g) ? v : { g: [], gone: {} };
      if (k !== key()) return false;   /* تبدّل الحساب بالنصّ */
      var dead = goneMap(v.gone || {}), d = raw(), by = {}, sig = function (l) { return l.map(function (g) { return g.id + ':' + uOf(g); }).sort().join(); };
      var loc = d.g.filter(function (g) { return mine(g, k); }), hid = d.g.filter(function (g) { return !mine(g, k); });
      v.g.concat(loc).forEach(function (g) { if (!g || !g.id || dead[g.id]) return; if (!by[g.id] || uOf(g) > uOf(by[g.id])) by[g.id] = g; });
      var all = Object.keys(by).map(function (i) { return Object.assign({}, by[i], { u: uOf(by[i]), acc: k }); }).sort(function (a, b) { return b.u - a.u; }), top = all.slice(0, MAX), ch = sig(top) !== sig(loc);
      if (ch || loc.some(function (g) { return !g.acc; })) { var live = {}; top.concat(hid).forEach(function (g) { live[g.id] = 1; }); put({ g: top.concat(hid), q: d.q.filter(function (i) { return live[i]; }) }); }
      if (sig(all) !== sig(v.g) || Object.keys(dead).sort().join() !== Object.keys(v.gone || {}).sort().join()) {
        var w = await global.fetch(D.url + '/rest/v1/gmt_settings?on_conflict=key', { method: 'POST', headers: Object.assign({ 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' }, H), body: JSON.stringify({ key: k, value: JSON.stringify({ v: 1, at: new Date().toISOString(), g: all.slice(0, 150), gone: dead }) }) });
        if (!w.ok) throw new Error('HTTP ' + w.status);
      }
      cst = 'ok'; return ch;
    } catch (e) { cst = 'off'; return false; }
  }
  function get(id) { return load().g.filter(function (g) { return g.id === id; })[0] || null; }
  function total(items) { return items.reduce(function (n, x) { return n + x.qty; }, 0); }
  function norm(n) { return String(n || '').replace(/\s+/g, ' ').trim().slice(0, 60); }

  /* ── الكفالة ممنوعة: بالنوع · أو برابط/اسم ملصق الكفالة ── */
  function isWarranty(items, name) {
    if (/كفال|warrant|guarantee/i.test(name || '')) return true;
    return (items || []).some(function (x) { return /warrant|guarantee|كفال/i.test(String(x.kind || '') + ' ' + (x.tpl || '') + ' ' + (x.barcode || '')) || /^\s*(?:ملصق\s+|شهادة\s+)?(?:ال)?كفال/.test((x.name || '')) || /^\s*(?:ملصق\s+|شهادة\s+)?(?:ال)?كفال/.test(String(x.grp || '')); });
  }

  function script(src, ok) { return ok() ? Promise.resolve() : new Promise(function (res, rej) { var s = doc.createElement('script'); s.src = BASE + src; s.onload = res; s.onerror = function () { rej(new Error('تعذّر تحميل ' + src.split('?')[0])); }; doc.head.appendChild(s); }); }
  function ensure() {
    return script('gmt-modal.js?v=20261215b1565', function () { return !!global.GMTModal; })
      .then(function () { return script('gmt-ask.js?v=20261215b2469', function () { return !!global.GMTAsk; }); })
      .then(function () { return script('lib/JsBarcode.all.min.js?v=20261003', function () { return !!global.JsBarcode; }); })
      .then(function () { return script('gmt-print.js?v=20261215b2349', function () { return !!global.GMTPrint; }); })
      .then(function () { return script('gmt-phomemo.js?v=20261215b2469', function () { return !!global.GMTPhomemo; }); });
  }

  /* ── حفظ القائمة الحاليّة باسم ── */
  async function saveFrom(items, o) {
    o = o || {}; items = (items || []).filter(function (x) { return x.barcode && x.qty > 0; });
    if (!items.length) return { ok: false, error: 'لا ملصقات محدَّدة لحفظها' };
    if (isWarranty(items)) return { ok: false, error: W_MSG };
    try { await ensure(); } catch (e) { return { ok: false, error: e.message }; }
    var name = await global.GMTAsk.prompt('اسم المجموعة (' + total(items) + ' ملصق). ' + (key() ? 'بتبيّن على كلّ أجهزة حسابك.' : 'تُحفظ على هذا الجهاز فقط.'), { title: '💾 حفظ مجموعة ملصقات', value: o.name || '', placeholder: 'مثلاً: كراتين فاتورة EU-0010', okText: 'حفظ' });
    if (name == null) return null;
    name = norm(name); if (!name) return { ok: false, error: 'اكتب اسماً للمجموعة' };
    if (isWarranty(null, name)) return { ok: false, error: W_MSG };
    var old = load().g.filter(function (g) { return g.name === name; })[0];
    var U = global.GMTUndoCore && global.GMTUndoCore.offer ? global.GMTUndoCore : null, was = old && JSON.parse(JSON.stringify(old));   /* (SH-F08) فوراً + تراجع */
    if (old && !U && !(await global.GMTAsk.confirm('في مجموعة محفوظة باسم «' + name + '» (' + total(old.items) + ' ملصق). استبدال محتواها؟', { title: 'الاسم موجود', okText: 'استبدال', cancelText: 'رجوع' }))) return null;
    var d = load(), rec = { id: old ? old.id : 'g_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), name: name, at: new Date().toISOString(), w: o.w || 0, h: o.h || 0,
      items: items.map(function (x) { var y = { name: x.name || '', barcode: String(x.barcode), qty: x.qty }; if (x.grp != null && x.grp !== '') y.grp = x.grp; return y; }) };
    d.g = d.g.filter(function (g) { return g.id !== rec.id; });
    if (d.g.length >= MAX) return { ok: false, error: 'وصلت للحدّ (' + MAX + ' مجموعة على الجهاز) — احذف مجموعة قديمة أوّلاً' };
    d.g.unshift(rec);
    if (!store(d)) return { ok: false, error: 'ذاكرة المتصفّح ممتلئة — احذف مجموعة قديمة وأعد الحفظ' };
    if (old && U) U.offer('print', { label: 'تبدّل محتوى «' + name + '» (كان ' + total(was.items) + ' ملصق وصار ' + total(rec.items) + ')', undo: function () { var x = load(), i = x.g.findIndex(function (q) { return q.id === was.id; }); if (i < 0) throw new Error('المجموعة انحذفت'); x.g[i] = was; if (!store(x)) throw new Error('ذاكرة المتصفّح ممتلئة'); } });
    return { ok: true, group: rec };
  }

  /* ── تقدّم مجموعة من ذاكرة الوحدات المشتركة ── */
  function progress(g) {
    var us = PM().units.of(g.items).filter(function (u) { return u.count > 0; }), left = us.filter(function (u) { return !PM().units.isPrinted(g.items, u.key); });
    return { units: us.length, done: us.length - left.length, left: left, leftLabels: left.reduce(function (n, u) { return n + u.count; }, 0) };
  }
  function queueGroups() { var d = load(); return d.q.map(function (id) { return d.g.filter(function (g) { return g.id === id; })[0]; }).filter(Boolean); }
  var nextInQueue = function () { return queueGroups().filter(function (g) { return progress(g).left.length; })[0] || null; };

  /* مجموعة فيها وحدات مطبوعة من قبل: نسأل بدل ما نعيد أو نتخطّى بصمت */
  async function askPrinted(g) {
    var p = progress(g); if (!p.done) return true;
    var k = await global.GMTAsk.choose('«' + g.name + '»: ' + p.done + ' من ' + p.units + ' وحدة مطبوعة من قبل على هذا الجهاز.', { title: 'مطبوعة سابقاً', choices: (p.left.length ? [{ k: 'rest', t: 'اطبع الباقي فقط (' + p.left.length + ')', pri: 1 }] : []).concat([{ k: 'all', t: 'أعد طباعتها كلّها' }]), cancelText: 'إلغاء' });
    if (k === 'all') PM().units.clear(g.items);
    return k === 'all' || k === 'rest';
  }

  /* ── طباعة مجموعة وحدةً وحدة: كلّ وحدة تُعلَّم فور انتهائها ⇒ الانقطاع لا يعيد ما خلص ── */
  async function printGroup(g, say) {
    if (R.busy || PM()._S.busy) throw new Error('في طباعة جارية — انتظر انتهاءها');
    if (isWarranty(g.items, g.name)) throw new Error(W_MSG);
    R.busy = true; R.stop = false; PM()._S.busy = true;
    var pe = global.GMTPrint, sent = 0, base = 0, v = null, tot = progress(g).leftLabels;
    var rec = function (o) { try { pe.log(Object.assign({ op: 'print-group', kind: 'group', printerId: v && v.printer && v.printer.id, mediaId: v && v.media && v.media.id, count: sent, title: PM().units.of(g.items).length + ' وحدة', group: g.name }, o)); } catch (_) {} };
    try {
      pe.ensureDefaults(); var c = PM().jobCfg(); v = pe.validate({ labelW: c.w, labelH: c.h });
      if (!v.ok) throw new Error(v.errors.join(' · '));
      say('📶 الاتّصال بالطابعة…');
      for (var u = progress(g).left[0]; u; u = progress(g).left[0]) {
        if (R.stop) { rec({ ok: true, result: 'أوقفها المستخدم بعد ' + sent + ' من ' + tot + ' ملصق' }); return { done: false, sent: sent }; }
        base = sent; await PM().printItems(u.items, c, function (i) { sent = base + i; say('🖨️ «' + g.name + '» — ' + u.label + ': ' + sent + ' / ' + tot); });
        PM().units.mark(g.items, u.key);
        if (progress(g).left[0] && progress(g).left[0].key === u.key) throw new Error('ذاكرة المتصفّح ممتلئة — ما قدرت أحفظ أنّ «' + u.label + '» طُبعت، توقّفت حتى لا تتكرّر');
      }
      rec({ ok: true, result: sent + ' ملصق أُرسل للطابعة' }); return { done: true, sent: sent };
    } catch (e) { rec({ ok: false, reason: e && e.message || String(e), result: 'توقّفت بعد ' + sent + ' من ' + tot + ' — الوحدات المنتهية محفوظة ولا تُعاد' }); try { e.sent = sent; } catch (_) {} throw e; }
    finally { R.busy = false; PM()._S.busy = false; }
  }

  /* ── النافذة ── */
  var CSS = '#gmt-pg,#gmt-pg *{box-sizing:border-box}#gmt-pg:focus{outline:none}#gmt-pg .pg-c{border:1px solid #e5e7eb;border-radius:12px;padding:10px;margin-bottom:8px;background:#fff}#gmt-pg .pg-r{display:flex;flex-wrap:wrap;gap:6px;align-items:center}' +
    '#gmt-pg .pg-n{flex:1 1 140px;min-width:0;font-weight:900;font-size:13.5px;overflow-wrap:anywhere}#gmt-pg .pg-s{font-size:12px;color:#475569;font-weight:700;margin:3px 0 7px}#gmt-pg .pg-b{border:0;border-radius:9px;padding:8px 11px;min-height:36px;font:inherit;font-weight:800;font-size:12.5px;cursor:pointer;background:#e2e8f0;color:#0f172a}' +
    '#gmt-pg .pg-b:disabled{opacity:.5;cursor:default}#gmt-pg .pg-b.p{background:#D5001C;color:#fff}#gmt-pg .pg-b.r{background:#fee2e2;color:#b91c1c}#gmt-pg .pg-q{background:#f8fafc;border-color:#cbd5e1}#gmt-pg .ok{color:#0f766e}#gmt-pg [data-m]{font-size:12.5px;font-weight:800;min-height:18px;margin:4px 0;overflow-wrap:anywhere}';
  async function open() {
    try { await ensure(); } catch (e) { if (global.GMTAsk) global.GMTAsk.alert('❌ ' + e.message); return null; }
    var old = doc.getElementById('gmt-pg'); if (old && old._gmtClose) old._gmtClose();
    global.GMTPrint.ensureDefaults();
    var M = global.GMTModal.open({ id: 'gmt-pg', title: '🗂️ مجموعات الملصقات والطابور', body: '<style>' + CSS + '</style><div class="pg-s" style="margin:0 0 6px">' + (key() ? '☁️ المجموعات على كلّ أجهزة حسابك · الطابور لهالجهاز بس' : '📱 محفوظة على هذا الجهاز فقط — لا تظهر على جهاز آخر، ومسح بيانات المتصفّح يمسحها.') + '<span data-cst></span></div><div data-m role="status"></div><div data-b></div>',
      onClose: function () { R.stop = true; } });   /* إغلاق أثناء الطباعة ⇒ تنتهي الوحدة الحاليّة وتتوقّف، والباقي يُستأنف */
    var el = M.el; el.setAttribute('data-gmt-modal', ''); el.setAttribute('dir', 'rtl'); el.tabIndex = -1;
    var $ = function (s) { return el.querySelector(s); };
    var say = function (t, bad) { var m = $('[data-m]'); if (m) { m.textContent = t || ''; m.style.color = bad ? '#b91c1c' : '#0f766e'; } };
    var refocus = function () { if (el.isConnected && !el.contains(doc.activeElement) && !doc.querySelector('.gmtask-ov.in')) el.focus({ preventScroll: true }); };   /* Esc يبقى يعمل بعد إعادة الرسم */

    function draw() {
      if (!el.isConnected) return;
      var d = load(), q = queueGroups(), nx = nextInQueue(), c = PM().jobCfg(), h = '', dis = R.busy ? ' disabled' : '';
      if (q.length) {
        h += '<div class="pg-c pg-q" data-queue><div class="pg-r"><b class="pg-n">▶ الطابور (' + q.length + ')</b><button class="pg-b" data-a="qclear"' + dis + '>تفريغ الطابور</button></div><div class="pg-s">بعد كلّ مجموعة أتوقّف حتى تقصّ أو تبدّل الرول ثمّ تضغط للتالية. لو انقطعت، أكمل من حيث وقفت.</div>';
        q.forEach(function (g, i) { var p = progress(g), fin = !p.left.length;
          h += '<div class="pg-r" data-qid="' + esc(g.id) + '" style="padding:4px 0;border-top:1px solid #e5e7eb"><span class="pg-n' + (fin ? ' ok' : '') + '">' + (fin ? '✔ ' : (i + 1) + '. ') + esc(g.name) + '</span><span style="font-size:12px;font-weight:700">' + (fin ? 'انتهت' : p.done + ' / ' + p.units + ' وحدة') + '</span><button class="pg-b" data-a="qup" aria-label="قدّمها بالطابور"' + (i && !R.busy ? '' : ' disabled') + '>▲</button><button class="pg-b" data-a="qdel" aria-label="أخرجها من الطابور"' + dis + '>✕</button></div>'; });
        h += '<div class="pg-r" style="margin-top:8px">' + (R.busy ? '<button class="pg-b r" data-a="stop" style="flex:1">⏸ أوقف بعد الوحدة الحاليّة</button>' : nx ? '<button class="pg-b p" data-a="qgo" style="flex:1">▶ ' + (progress(nx).done ? 'أكمل' : 'اطبع') + ' «' + esc(nx.name.slice(0, 26)) + '» (' + progress(nx).leftLabels + ' ملصق)</button>' : '<b class="ok">✅ انتهى الطابور كلّه</b>') + '</div></div>';
      } else if (R.busy) h += '<div class="pg-c pg-q"><button class="pg-b r" data-a="stop" style="width:100%">⏸ أوقف بعد الوحدة الحاليّة</button></div>';
      if (!d.g.length) h += '<div class="pg-s">لا مجموعات بعد. من نافذة طابعة الملصقات اضغط «💾 احفظها كمجموعة».</div>';
      d.g.forEach(function (g) { var p = progress(g), inQ = d.q.indexOf(g.id) >= 0;
        h += '<div class="pg-c" data-gid="' + esc(g.id) + '"><div class="pg-r"><b class="pg-n">' + esc(g.name) + '</b>' + (p.done ? '<span class="ok" style="font-size:12px;font-weight:800">✔ ' + p.done + ' / ' + p.units + ' مطبوعة</span>' : '') + '</div>' +
          '<div class="pg-s">' + total(g.items) + ' ملصق · ' + p.units + ' وحدة · ' + new Date(g.at).toLocaleDateString('ar-SY') + (g.w && (g.w !== c.w || g.h !== c.h) ? ' · <span style="color:#b45309">حُفظت بمقاس ' + g.w + '×' + g.h + ' والمقاس الآن ' + c.w + '×' + c.h + '</span>' : '') + '</div>' +
          '<div class="pg-r"><button class="pg-b p" data-a="print"' + dis + '>🖨️ اطبع</button><button class="pg-b" data-a="open"' + dis + '>فتح ومعاينة</button><button class="pg-b" data-a="enq"' + (inQ || R.busy ? ' disabled' : '') + '>' + (inQ ? '✔ بالطابور' : '➕ للطابور') + '</button><button class="pg-b" data-a="ren"' + dis + '>✏️ الاسم</button><button class="pg-b r" data-a="del"' + dis + '>حذف</button></div></div>'; });
      $('[data-b]').innerHTML = h; refocus();
    }
    /* بالطابور لا نسأل عن المطبوع: السؤال صار عند الإضافة، والمتابعة = الباقي فقط */
    async function run(g, inQueue) {
      try {
        if (!inQueue && !(await askPrinted(g))) return;
        var t = printGroup(g, say); draw(); var r = await t, nx = inQueue && nextInQueue();
        say(r.done ? '✅ أُرسلت «' + g.name + '» (' + r.sent + ' ملصق)' + (inQueue ? (nx ? ' — قصّ أو بدّل الرول، ثمّ اضغط للتالية «' + nx.name + '»' : ' — انتهى الطابور') : '') : '⏸ توقّفت — اضغط «' + (inQueue ? 'أكمل' : 'اطبع') + '» لتتابع من نفس المكان');
      } catch (e) { say('❌ ' + (e && e.message || e) + (e && e.sent ? ' — ما انتهى محفوظ ولا يُعاد' : ''), true); }
    }
    el.addEventListener('click', async function (ev) {
      var b = ev.target.closest('[data-a]'); if (!b || b.disabled) return;
      var a = b.getAttribute('data-a'), host = b.closest('[data-gid],[data-qid]'), id = host && (host.getAttribute('data-gid') || host.getAttribute('data-qid')), g = id && get(id), d;
      if (a === 'stop') { R.stop = true; b.disabled = true; b.textContent = '⏳ أنهي الوحدة الحاليّة ثمّ أتوقّف…'; return; }
      if (R.busy) return;
      if (host && !g) return draw();
      if (a === 'qgo') { var n = nextInQueue(); if (n) await run(n, true); }
      else if (a === 'print') await run(g);
      else if (a === 'open') { el._gmtClose(); PM().open(g.items, { base: BASE, group: { id: g.id, name: g.name } }); return; }
      else if (a === 'enq') {
        if (isWarranty(g.items, g.name)) { say('⛔ ' + W_MSG, true); return; }
        var twin = queueGroups().filter(function (x) { return PM().units.sig(x.items) === PM().units.sig(g.items); })[0];
        if (twin) { say('⛔ نفس محتوى «' + twin.name + '» الموجودة بالطابور', true); return; }
        if (await askPrinted(g)) { d = load(); if (d.q.indexOf(id) < 0) d.q.push(id); if (store(d)) say('➕ «' + g.name + '» صارت بالطابور'); else say('⛔ ذاكرة المتصفّح ممتلئة', true); }
      }
      else if (a === 'ren') {
        var nm = await global.GMTAsk.prompt('الاسم الجديد للمجموعة', { title: '✏️ إعادة تسمية', value: g.name, okText: 'حفظ' });
        if (nm != null) { nm = norm(nm); d = load();
          if (!nm) say('⛔ اكتب اسماً', true); else if (isWarranty(null, nm)) say('⛔ ' + W_MSG, true); else if (d.g.some(function (x) { return x.name === nm && x.id !== id; })) say('⛔ في مجموعة ثانية بنفس الاسم', true);
          else { d.g.forEach(function (x) { if (x.id === id) x.name = nm; }); say(store(d) ? '✔ صار اسمها «' + nm + '»' : '⛔ ذاكرة المتصفّح ممتلئة'); } }
      }
      else if (a === 'del') {
        var U = global.GMTUndoCore && global.GMTUndoCore.offer ? global.GMTUndoCore : null;
        if (U) {   /* (SH-F08) بترجع بهويّة جديدة: القديمة انكتبت «محذوفة» وممكن تكون وصلت لباقي الأجهزة */
          d = load(); var gi = d.g.findIndex(function (x) { return x.id === id; }), qi = d.q.indexOf(id), gw = JSON.parse(JSON.stringify(g)); d.g = d.g.filter(function (x) { return x.id !== id; }); d.q = d.q.filter(function (x) { return x !== id; }); store(d); say('');
          U.offer('print', { label: 'انحذفت «' + g.name + '»' + (qi >= 0 ? ' وطلعت من الطابور' : ''), undo: function () { var x = load(); gw.id = 'g_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5); x.g.splice(gi, 0, gw); if (qi >= 0) x.q.splice(qi, 0, gw.id); if (!store(x)) throw new Error('ذاكرة المتصفّح ممتلئة'); if (el.isConnected) draw(); } });
        }
        else if (await global.GMTAsk.confirm('حذف مجموعة «' + g.name + '» ' + (key() ? 'من كلّ أجهزتك' : 'من هذا الجهاز') + '؟' + (load().q.indexOf(id) >= 0 ? ' وستخرج من الطابور.' : '') + ' المنتجات والفواتير لا تتأثّر.', { title: 'حذف مجموعة', danger: true, okText: 'حذف', cancelText: 'رجوع' })) {
          d = load(); d.g = d.g.filter(function (x) { return x.id !== id; }); d.q = d.q.filter(function (x) { return x !== id; }); store(d); say('حُذفت «' + g.name + '»'); }
      }
      else if (a === 'qup' || a === 'qdel') { d = load(); var i = d.q.indexOf(id); if (i >= 0) { d.q.splice(i, 1); if (a === 'qup') d.q.splice(Math.max(0, i - 1), 0, id); store(d); } }
      else if (a === 'qclear') { d = load(); d.q = []; store(d); say('فُرّغ الطابور — المجموعات باقية محفوظة'); }
      draw();
    });
    draw(); sync().then(function (ch) { if (!el.isConnected) return; var c = el.querySelector('[data-cst]'); if (c && cst === 'off') c.textContent = ' · ⚠️ المزامنة ما نجحت هلّق، محفوظة على هالجهاز'; if (ch && !R.busy) draw(); });
    var nx0 = nextInQueue(); if (nx0 && queueGroups().some(function (g) { return progress(g).done; })) say('⏸ في طابور ما اكتمل — اضغط «' + (progress(nx0).done ? 'أكمل' : 'اطبع') + '» لتتابع');
    return el;
  }

  global.GMTPrintGroups = { open: open, saveFrom: saveFrom, list: function () { return load().g; }, queue: queueGroups, sync: sync, isWarranty: isWarranty, KEY: LS };
})(window);
