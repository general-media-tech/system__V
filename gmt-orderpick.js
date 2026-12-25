/* gmt-orderpick.js — «تجهيز بالمسح»: امسح قطع الأوردر وحدة وحدة ⇐ بيعلّم الصح، وبينبّه عالغلط والزايد والناقص (ORD-F51 · المالك seq 2609 + 2624)
   GMTOrderPick.open(order) ⇐ نافذة أوردر واحد · .list(orders) ⇐ اختار الأوردر (أو امسح رقمه / امسح قطعة ⇐ مين الأوردرات اللي بدها ياها)
   .chip(order) ⇐ شارة «انفحصت القطع» عالبطاقة · .sync(orders, cb) ⇐ بيجيب اللي انفحص من باقي الأجهزة
   ما بيغيّر حالة الأوردر ولا المخزون ولا الفاتورة: فحص بس، والنتيجة بسجلّ العمليات (order_pick). الناقص بينحفظ بالجهاز وبيكمّل من محلّه. */
(function (g) {
  'use strict';
  if (g.GMTOrderPick) return;
  var doc = g.document, KEY = 'gmt_orderpick_v1', cur = null, done = {}, Q = Promise.resolve();
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function norm(c) { return String(c == null ? '' : c).replace(/[٠-٩]/g, function (d) { return d.charCodeAt(0) - 0x660; }).replace(/\s+/g, '').toUpperCase(); }
  /* قارئ بيبعت UPC بصفر قدّامه (١٢ ⇄ ١٣ رقم) ⇐ نفس الباركود */
  function codes(code) { var c = norm(code), s = /^\d{11,14}$/.test(c) ? c.replace(/^0+/, '') : ''; return s ? [c, '0' + c, c.replace(/^0/, ''), s].filter(function (x, i, a) { return a.indexOf(x) === i; }) : [String(code).trim()]; }
  function eq(a, b) { a = norm(a); b = norm(b); return !!a && (a === b || (/^\d{11,14}$/.test(a) && /^\d{11,14}$/.test(b) && a.replace(/^0+/, '') === b.replace(/^0+/, ''))); }
  function nkey(s) { return g.GMTSuggest && g.GMTSuggest.key ? g.GMTSuggest.key(s) : String(s || '').toLowerCase().replace(/\s+/g, ' ').trim(); }
  function store() { try { return JSON.parse(g.localStorage.getItem(KEY) || '{}') || {}; } catch (_) { return {}; } }
  function save(id, v) { var s = store(); if (v) s[id] = v; else delete s[id]; var k = Object.keys(s); if (k.length > 60) k.sort(function (a, b) { return (s[a].at || 0) - (s[b].at || 0); }).slice(0, k.length - 60).forEach(function (x) { delete s[x]; }); try { g.localStorage.setItem(KEY, JSON.stringify(s)); } catch (_) { /* تخزين مقفول: بيكمّل بالذاكرة */ } }
  function snd(k) { try { if (g.GMTSound) g.GMTSound.play(k); } catch (_) {} }
  async function get(path) {
    var D = g.GMT_DB && g.GMT_DB.MAIN, ac = new AbortController(), t = setTimeout(function () { ac.abort(); }, 10000);
    try { var r = await fetch(D.url + '/rest/v1/' + path, { signal: ac.signal, headers: { apikey: D.key, Authorization: 'Bearer ' + D.key } }); if (!r.ok) throw new Error('HTTP ' + r.status); return await r.json(); } finally { clearTimeout(t); }
  }
  function q(v) { return encodeURIComponent('"' + String(v).replace(/["\\]/g, '\\$&') + '"'); }
  /* بنود الأوردر: المكرّر بينجمع بسطر واحد */
  function linesOf(o) {
    var a = []; try { a = typeof o.items_json === 'string' ? JSON.parse(o.items_json) : (o.items_json || []); } catch (_) { a = []; }
    if (!Array.isArray(a) || !a.length) a = g.parseItemsFromOrder ? g.parseItemsFromOrder(o) : [{ name: o.product || '', qty: o.qty }];
    var out = [], by = {}; a.forEach(function (x) {
      if (!x || !(x.name || x.barcode)) return; var n = Math.max(1, Math.round(Number(x.qty) || 1)), k = String(x.product_id || '') || norm(x.barcode) || nkey(x.name);
      if (by[k]) { by[k].need += n; return; } by[k] = { k: k, pid: x.product_id ? String(x.product_id) : '', bc: norm(x.barcode), name: String(x.name || x.barcode), img: x.image_url || '', need: n, got: 0, hand: 0 }; out.push(by[k]);
    }); return out;
  }
  function sig(L) { return L.map(function (l) { return l.k + '×' + l.need; }).sort().join('|').slice(0, 700); }
  function same(l, p) { return !!p && ((l.pid && l.pid === String(p.id)) || eq(l.bc, p.barcode) || nkey(l.name) === nkey(p.name)); }
  function sum(L, f) { return L.reduce(function (t, l) { return t + l[f]; }, 0); }
  /* الرمز ⇐ المنتج: باركودنا · القديم · باركود الشركة · سيريال القطعة */
  async function product(code) {
    var a = g.GMTOldCodes ? g.GMTOldCodes.to(code) : code, c = 'id,name,barcode,maker_barcode,image_url';
    var r = await get('products?select=' + c + '&or=(barcode.in.(' + [String(a)].concat(codes(code)).map(q).join(',') + '),maker_barcode.in.(' + codes(code).map(q).join(',') + '))&limit=2'); if (r[0]) return { p: r[0] };
    var s = await get('gmt_serials?select=product_id,product_name,status&code=eq.' + encodeURIComponent(code) + '&status=neq.void&limit=1').catch(function () { return []; });
    return s[0] ? { p: { id: s[0].product_id, name: s[0].product_name }, sold: s[0].status === 'sold' } : null;
  }
  /* صور وباركودات البنود المكتوبة بالاسم بس */
  async function fill(L) {
    var need = L.filter(function (l) { return !l.bc || !l.img; }); if (!need.length) return;
    var ids = need.filter(function (l) { return /^[0-9a-f-]{36}$/i.test(l.pid); }).map(function (l) { return q(l.pid); }), nm = need.map(function (l) { return q(l.name); }), bc = need.filter(function (l) { return l.bc; }).map(function (l) { return q(l.bc); });
    var or = [ids.length && 'id.in.(' + ids.join(',') + ')', bc.length && 'barcode.in.(' + bc.join(',') + ')', 'name.in.(' + nm.join(',') + ')'].filter(Boolean).join(',');
    var r = await get('products?select=id,name,barcode,image_url&or=(' + or + ')&limit=100');
    need.forEach(function (l) { var p = r.find(function (x) { return same(l, x); }); if (p) { l.pid = l.pid || String(p.id); l.bc = l.bc || norm(p.barcode); l.img = l.img || p.image_url || ''; } });
  }
  function css() {
    if (doc.getElementById('gmt-op-css')) return; var s = doc.createElement('style'); s.id = 'gmt-op-css';
    s.textContent = '.gop{font:14px/1.6 Cairo,system-ui,sans-serif;color:#0f1219;direction:rtl}.gop *{box-sizing:border-box}' +
      '.gop-m{border:2px solid #e5e7eb;border-radius:16px;padding:12px 14px;margin-bottom:10px;font-weight:900;font-size:15.5px;background:#fff;text-align:center;overflow-wrap:anywhere}.gop-m small{display:block;font-weight:700;font-size:12.5px;color:#5b6472}' +
      '.gop-m.ok{background:#ecfdf5;border-color:#6ee7b7;color:#065f46}.gop-m.no{background:#fef2f2;border-color:#fca5a5;color:#991b1b}.gop-m.am{background:#fff7ed;border-color:#fdba74;color:#9a3412}' +
      '.gop-bar{height:10px;border-radius:9px;background:#f1f5f9;overflow:hidden;margin-bottom:10px}.gop-bar i{display:block;height:100%;background:#059669;transition:width .25s}' +
      '.gop-l{display:flex;gap:10px;align-items:center;border:1.5px solid #e5e7eb;border-radius:16px;padding:8px 10px;margin-bottom:8px;background:#fff}.gop-l.ok{border-color:#6ee7b7;background:#f0fdf4}' +
      '.gop-l img{width:52px;height:52px;border-radius:12px;object-fit:contain;background:#fff;border:1px solid #eef0f3;flex:none}.gop-l div.n{flex:1;min-width:0;font-weight:800;overflow-wrap:anywhere}.gop-l small{display:block;color:#5b6472;font-weight:700;font-size:12px}' +
      '.gop-c{font-weight:900;font-size:17px;min-width:48px;text-align:center;direction:ltr}.gop-b{min-width:44px;min-height:44px;border:1.5px solid #e5e7eb;border-radius:12px;background:#fff;color:#0f1219;font:900 17px Cairo,sans-serif;cursor:pointer}.gop-b:disabled{opacity:.35}' +
      '.gop-r{display:flex;gap:8px;margin-bottom:10px}.gop-r input{flex:1;min-width:0;border:1.5px solid #e5e7eb;border-radius:12px;min-height:44px;padding:0 12px;font:inherit;font-size:16px;color:#0f1219;background:#fff}.gop-r .gop-b,.gop-t{font-size:13.5px;padding:0 14px}' +
      '.gop-o{display:block;width:100%;text-align:right;border:1.5px solid #e5e7eb;border-radius:16px;background:#fff;color:#0f1219;padding:10px 12px;margin-bottom:8px;font:800 14px/1.6 Cairo,sans-serif;cursor:pointer}.gop-o small{display:block;color:#5b6472;font-weight:700;font-size:12px}' +
      '.gop-chip{display:inline-flex;align-items:center;background:#ecfdf5;border:1px solid #a7f3d0;color:#065f46;border-radius:99px;padding:1px 9px;font-size:10.5px;font-weight:900}';
    doc.head.appendChild(s);
  }
  function say(t, k, sub) { cur.msg = { t: t, k: k || '', sub: sub || '' }; paint(); }
  function paint() {
    if (!cur) return; var b = cur.m.body, h = '<div class="gop"><div class="gop-m ' + cur.msg.k + '" role="status">' + esc(cur.msg.t) + (cur.msg.sub ? '<small>' + esc(cur.msg.sub) + '</small>' : '') + '</div>';
    var tools = '<div class="gop-r"><input data-op-code data-no-mic dir="ltr" autocomplete="off" aria-label="اكتب الباركود" placeholder="أو اكتب الباركود"><button type="button" class="gop-b" data-op-go>دوّر</button><button type="button" class="gop-b" data-op-cam>كاميرا</button></div>';
    if (cur.orders) {
      h += tools + (cur.show.length ? cur.show.map(function (o) { var L = linesOf(o), s = store()[o.id], st = okOf(o) ? 'انفحصت القطع' : (s && s.sig === sig(L) && Object.keys(s.got || {}).length ? 'بلّشت فيه' : ''); return '<button type="button" class="gop-o" data-op-o="' + esc(o.id) + '">' + esc(o.name || 'بلا اسم') + (st ? ' <span class="gop-chip">' + st + '</span>' : '') + '<small>' + sum(L, 'need') + ' قطعة · ' + esc(L.map(function (l) { return l.name + (l.need > 1 ? ' ×' + l.need : ''); }).join(' · ').slice(0, 130)) + '</small></button>'; }).join('') : '<div class="gop-m">ما في أوردرات ناطرة تجهيز</div>');
      if (cur.show.length < cur.orders.length) h += '<button type="button" class="gop-b gop-t" data-op-all style="width:100%">كلّ الأوردرات</button>';
    } else {
      var L = cur.L, G = sum(L, 'got'), N = sum(L, 'need');
      h += '<div class="gop-bar" aria-label="تقدّم التجهيز"><i style="width:' + Math.round(100 * G / Math.max(1, N)) + '%"></i></div>';
      if (cur.ask) h += '<div class="gop-m am">أيّ قطعة هي؟<small dir="ltr">' + esc(cur.ask) + '</small></div>' + L.filter(function (l) { return l.got < l.need; }).map(function (l) { return '<button type="button" class="gop-o" data-op-is="' + esc(l.k) + '">' + esc(l.name) + '</button>'; }).join('') + '<button type="button" class="gop-b gop-t" data-op-none style="width:100%;margin-bottom:10px">ولا وحدة — شيلها من الأوردر</button>';
      else h += tools;
      h += L.map(function (l) { return '<div class="gop-l' + (l.got >= l.need ? ' ok' : '') + '">' + (l.img ? '<img alt="" src="' + esc(l.img) + '">' : '') + '<div class="n">' + esc(l.name) + '<small>' + (l.got >= l.need ? 'كاملة' : 'ناقص ' + (l.need - l.got)) + (l.hand ? ' · ' + l.hand + ' بالإيد' : '') + '</small></div><button type="button" class="gop-b" data-op-dec="' + esc(l.k) + '" aria-label="نقّص قطعة"' + (l.got ? '' : ' disabled') + '>−</button><span class="gop-c">' + l.got + '/' + l.need + '</span><button type="button" class="gop-b" data-op-inc="' + esc(l.k) + '" aria-label="زيد قطعة بالإيد"' + (l.got < l.need ? '' : ' disabled') + '>+</button></div>'; }).join('');
    }
    b.innerHTML = h + '</div>';
    b.querySelectorAll('img').forEach(function (i) { i.onerror = function () { i.onerror = null; i.style.visibility = 'hidden'; }; });
  }
  function keep() { if (!cur || cur.orders) return; var got = {}; cur.L.forEach(function (l) { if (l.got) got[l.k] = [l.got, l.hand]; }); save(cur.o.id, Object.keys(got).length ? { sig: sig(cur.L), got: got, at: Date.now() } : null); }
  function add(l, hand) {
    if (l.got >= l.need) { snd('error'); return say('زيادة: ' + l.name, 'am', 'المطلوب ' + l.need + ' وانمسحوا كلّهم. رجّع هالقطعة.'); }
    l.got++; if (hand) l.hand++; cur.ask = ''; keep(); snd('scan.success'); var left = sum(cur.L, 'need') - sum(cur.L, 'got');
    if (left > 0) return say('صح: ' + l.name, 'ok', 'ضايل ' + left + ' قطعة'); finish();
  }
  function finish() {
    var L = cur.L, n = sum(L, 'need'), h = sum(L, 'hand'), o = cur.o; done[o.id] = sig(L);
    try { if (g.GMTAudit) g.GMTAudit.log({ action: 'order_pick', entity: 'gmt_orders', entityId: String(o.id), entityName: o.name || '', newValue: 'القطع كاملة ' + n + '/' + n + (h ? ' · ' + h + ' بالإيد' : ' · كلّها بالمسح'), meta: { sig: sig(L) } }); } catch (_) {}
    snd('success'); say('الأوردر كامل — ' + n + ' من ' + n, 'ok', 'سكّره وابعته للشحن'); try { if (cur.onDone) cur.onDone(o); } catch (_) {}
  }
  async function feed(code) {
    code = String(code || '').trim(); if (!cur || !code) return; var me = cur, k = norm(code), a = norm(g.GMTOldCodes ? g.GMTOldCodes.to(code) : code);
    if (cur.orders) {   /* رقم الأوردر أو رقم تتبّعه ⇐ بيفتح لحاله */
      var dc = g.GMTCode128 && g.GMTCode128.doc(code); if (dc && dc.kind === 'order') k = norm(dc.no);   /* (LNS-F49) باركود ورقة الأوردر OR-… */
      var hit = cur.orders.find(function (o) { return [o.serial_code, o.order_number, o.tracking_number, o.invoice_number, o.id].some(function (x) { return x && norm(x) === k; }); }); if (hit) return start(hit, cur.onDone);
    } else { var d = cur.L.find(function (l) { return eq(l.bc, a); }); if (d) return add(d); }
    var r = null, bad = false; try { r = await product(code); } catch (_) { bad = true; } if (cur !== me) return;
    if (bad) { snd('error'); return say('ما قدرنا نتأكّد من القطعة', 'am', 'النت ضعيف. امسحها مرّة تانية.'); }
    if (cur.orders) {
      if (!r) { snd('error'); return say('الرمز مو معروف', 'am', 'امسح رقم الأوردر أو قطعة منه.'); }
      var w = cur.orders.filter(function (o) { return linesOf(o).some(function (l) { return same(l, r.p); }); });
      if (!w.length) { snd('error'); return say('ولا أوردر بدّه هالقطعة', 'no', r.p.name); } snd('scan.success'); if (w.length === 1) return start(w[0], cur.onDone, r.p);
      cur.show = w; return say(w.length + ' أوردرات بدها هالقطعة — اختار', 'ok', r.p.name);
    }
    if (!r) { if (cur.L.every(function (l) { return l.got >= l.need; })) { snd('error'); return say('الأوردر كامل، وهالقطعة زيادة', 'am', code); } snd('error'); cur.ask = code; return say('الرمز مو معروف عنّا', 'am', 'ممكن يكون باركود الشركة أو سيريال القطعة.'); }
    var l = cur.L.find(function (x) { return same(x, r.p); });
    if (!l) { snd('error'); return say('غلط: هالقطعة مو من هالأوردر', 'no', r.p.name); }
    if (r.sold) { snd('error'); return say('هالقطعة مسجّلة مبيعة', 'no', r.p.name + ' · تأكّد من الرقم قبل ما تبعتها'); }
    add(l);
  }
  var lc = '', lt = 0;   /* المسحة جوّا الخانة بتوصل من القارئ ومن Enter سوا */
  function once(code) { var n = Date.now(); if (!code || (code === lc && n - lt < 90)) return; lc = code; lt = n; Q = Q.then(function () { return feed(code); }).catch(function (e) { try { console.error('[GMTOrderPick]', e); } catch (_) {} }); }   /* بالدور: مسحة سريعة ورا مسحة ما بتضيع */
  function win(title, body) {
    css(); if (cur) { var old = cur; cur = null; old.m.close(); }
    var m = g.GMTModal.open({ title: title, body: '<div></div>', size: 'md', id: 'gmt-orderpick', onClose: function () { if (cur && cur.m === m) cur = null; } });
    m.body.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.matches('[data-op-code]')) { e.preventDefault(); var v = e.target.value.trim(); e.target.value = ''; once(v); } });
    m.body.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b || !cur) return; var a = function (n) { return b.getAttribute('data-op-' + n); }, line = function (k) { return cur.L.find(function (l) { return l.k === k; }); };
      if (b.hasAttribute('data-op-go')) { var i = m.body.querySelector('[data-op-code]'), v = i.value.trim(); i.value = ''; return once(v); }
      if (b.hasAttribute('data-op-cam')) return camera();
      if (b.hasAttribute('data-op-all')) { cur.show = cur.orders; return say('امسح رقم الأوردر أو أيّ قطعة منه', '', 'أو اختاره من هون'); }
      if (b.hasAttribute('data-op-none')) { cur.ask = ''; return say('شيل هالقطعة وكمّل', 'no', 'مو من هالأوردر'); }
      if (a('o')) return start(cur.orders.find(function (o) { return String(o.id) === a('o'); }), cur.onDone);
      if (a('is')) return add(line(a('is')), true); if (a('inc')) return add(line(a('inc')), true);
      if (a('dec')) { var l = line(a('dec')), was = done[cur.o.id]; l.got--; delete done[cur.o.id];
        if (was) { try { if (g.GMTAudit) g.GMTAudit.log({ action: 'order_pick', entity: 'gmt_orders', entityId: String(cur.o.id), entityName: cur.o.name || '', newValue: 'انشالت قطعة بعد الفحص: ' + l.name, meta: { sig: '' } }); } catch (_) {} if (cur.onDone) try { cur.onDone(cur.o); } catch (_) {} }
        if (l.hand > l.got) l.hand = l.got; keep(); return say('انشالت قطعة: ' + l.name, 'am', 'ضايل ' + (sum(cur.L, 'need') - sum(cur.L, 'got'))); }
    });
    return m;
  }
  function camera() {
    var run = function () { g.GMTScan.camera(function (c) { once(String(c)); }); }; if (g.GMTScan) return run();
    var s = doc.createElement('script'); s.src = 'gmt-scan.js?v=20261215b1332'; s.onload = run; s.onerror = function () { if (cur) say('الكاميرا ما فتحت', 'am', 'جرّب مرّة تانية أو اكتب الباركود.'); }; doc.head.appendChild(s);
  }
  function start(o, onDone, first) {
    var L = linesOf(o), s = store()[o.id], S = sig(L), m = win('تجهيز: ' + (o.name || 'أوردر'));
    if (s && s.sig === S) L.forEach(function (l) { var g0 = s.got[l.k]; if (g0) { l.got = Math.min(l.need, g0[0]); l.hand = Math.min(l.got, g0[1] || 0); } });
    var left = sum(L, 'need') - sum(L, 'got'); cur = { m: m, o: o, L: L, onDone: onDone, ask: '', msg: left ? { t: 'امسح القطع وحدة وحدة', k: '', sub: 'ضايل ' + left + ' من ' + sum(L, 'need') } : { t: 'الأوردر كامل', k: 'ok', sub: 'انفحصت قطعه من قبل' } };
    paint(); var me = cur; fill(L).then(function () { if (cur === me) paint(); }).catch(function () { /* الصور والباركود زيادة: المسح بيسأل السيرفر */ });
    if (first) { var l = L.find(function (x) { return same(x, first); }); if (l) add(l); }
  }
  function okOf(o) { var S = sig(linesOf(o)); if (done[o.id] === S) return true; var s = store()[o.id]; if (!s || s.sig !== S) return false; return linesOf(o).every(function (l) { return s.got[l.k] && s.got[l.k][0] >= l.need; }); }
  function hear(code) { if (!cur) return false; once(code); }   /* (LNS-F46) النافذة مسكّرة ⇒ المسحة مو إلنا */
  if (g.GMTWedge) g.GMTWedge.on(hear); else (g.GMTWedgeQ = g.GMTWedgeQ || []).push({ fn: hear, minLen: 4 });
  g.GMTOrderPick = {
    open: function (o, opt) { if (o) start(o, opt && opt.onDone); },
    list: function (orders, opt) { var m = win('تجهيز بالمسح'); cur = { m: m, orders: orders || [], show: orders || [], onDone: opt && opt.onDone, msg: { t: 'امسح رقم الأوردر أو أيّ قطعة منه', k: '', sub: 'أو اختاره من هون' } }; paint(); },
    chip: function (o) { css(); return o && /^(pending|prepared)$/.test(o.status) && okOf(o) ? '<span class="gop-chip" data-op-chip>انفحصت القطع</span>' : ''; },
    sync: async function (orders, cb) {
      var ids = (orders || []).map(function (o) { return o.id; }).slice(0, 150); if (!ids.length) return;
      try { var r = await get('gmt_audit?select=entity_id,meta&action=eq.order_pick&entity=eq.gmt_orders&entity_id=in.(' + ids.map(q).join(',') + ')&order=at.asc&limit=500'), n = 0, last = {}; r.forEach(function (x) { last[x.entity_id] = (x.meta && x.meta.sig) || ''; }); Object.keys(last).forEach(function (k) { if ((done[k] || '') !== last[k]) { if (last[k]) done[k] = last[k]; else delete done[k]; n++; } }); if (n && cb) cb(); } catch (_) { /* الشارة زيادة: بتجي بالمرّة الجاية */ }
    },
    _lines: linesOf, _sig: sig
  };
})(typeof window !== 'undefined' ? window : globalThis);
