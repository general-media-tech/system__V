/* ═══════════════════════════════════════════════════════════════════════════
   gmt-scanbasket.js — GMTBasket «سلّة المسح» (LNS-D05a · الدراسة docs/studies/LNS-D05.md + docs/دراسة_سلة_المسح.md)
   وحدة بلا واجهة ولا وجهات (المراحل ب/ج للجلسات): تخزين + إضافة/تعديل/تراجع + مستمع ضربة السكانر السريعة.
   «ما في مسار مخزون جديد» — السلّة بتجمع وبتسلّم رابط ?basket=<id> للشاشات الموجودة.
     GMTBasket.setProducts(list) · .add(codeOrPid, qty=1, src) ⇒ {ok,pid,name,qty} | {unknown:true,barcode}
     .set(pid, qty) · .remove(pid) · .undoLast() · .items() · .count() · .clear() · .to(action) ⇒ رابط ?basket=<id>&a=<action>
     .listen() ⇐ ضربة سكانر = ≥٤ حروف بفاصل <٩٠م.ث (سلك أو بلوتوث) تنتهي بـEnter أو Tab خارج input/textarea/select ⇒ add() + حدث gmt-basket-change
   التخزين localStorage gmt_basket_v1 = { id, branch, by, at, items:[{pid, barcode, name, qty, serial?}] } (try/catch)
   ═══════════════════════════════════════════════════════════════════════════ */
(function (g) {
  'use strict';
  if (g.GMTBasket) return;
  /* (LNS-F41) القارئ المربوط بيتفهّم بمكان واحد: gmt-wedge.js */
  if (!g.GMTWedge && g.document && document.querySelector && document.head && !document.querySelector('script[src*="gmt-wedge.js"]')) { var _w = document.createElement('script'); _w.src = 'gmt-wedge.js?v=20261215b3034'; document.head.appendChild(_w); }
  var K = 'gmt_basket_v1', IDX = null, BYID = {}, HIST = [];
  function load() { try { var j = JSON.parse(localStorage.getItem(K) || 'null'); if (j && Array.isArray(j.items)) return j; } catch (_) {} return { id: 'b' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), branch: '', by: '', at: Date.now(), items: [] }; }
  function save(b) { b.at = Date.now(); try { localStorage.setItem(K, JSON.stringify(b)); } catch (_) {} try { document.dispatchEvent(new CustomEvent('gmt-basket-change', { detail: { count: count() } })); } catch (_) {} return b; }
  function setProducts(list) {
    BYID = {}; (list || []).forEach(function (p) { if (p && p.id != null) BYID[String(p.id)] = p; });
    IDX = (g.GMTScanRecv && g.GMTScanRecv.index) ? g.GMTScanRecv.index(list || []) : null;
    if (!IDX) { IDX = Object.create(null); (list || []).forEach(function (p) { var c = String(p && p.barcode || '').replace(/\s+/g, '').toUpperCase(); if (!c) return; IDX[c] = String(p.id); IDX[c.replace(/^0+/, '')] = IDX[c.replace(/^0+/, '')] || String(p.id); }); }
  }
  function resolve(x) {
    x = String(x == null ? '' : x).trim(); if (!x) return null;
    if (BYID[x]) return String(BYID[x].id);
    if (IDX && g.GMTScanRecv && g.GMTScanRecv.match) { var pid = g.GMTScanRecv.match(x, IDX); if (pid) return String(pid); }
    if (IDX) { var c = x.replace(/\s+/g, '').toUpperCase(); if (IDX[c]) return IDX[c]; if (IDX[c.replace(/^0+/, '')]) return IDX[c.replace(/^0+/, '')]; }
    /* (LNS-F53) ناقص من أوّله (ذاكرة القارئ) وآخره بيطابق منتج واحد بس */
    if (IDX && g.GMTWedge && g.GMTWedge.tail && /^\d{8,}$/.test(x)) { var tl = g.GMTWedge.tail(x, Object.keys(BYID).map(function (k) { return [String(BYID[k].barcode || ''), k]; })); if (tl) return tl; }
    return null;
  }
  function add(codeOrPid, qty, src) {
    qty = Number(qty) > 0 ? Math.floor(Number(qty)) : 1;
    var pid = resolve(codeOrPid); if (!pid) return { ok: false, unknown: true, barcode: String(codeOrPid || '') };
    var b = load(), p = BYID[pid] || {}, it = b.items.filter(function (i) { return String(i.pid) === pid; })[0];
    if (it) it.qty += qty; else b.items.push({ pid: pid, barcode: p.barcode || '', name: p.name || '', qty: qty, src: src || '' });
    HIST.push({ pid: pid, qty: qty }); if (HIST.length > 50) HIST.shift(); save(b);
    return { ok: true, pid: pid, name: p.name || '', qty: (it || b.items[b.items.length - 1]).qty };
  }
  /* (LNS-F52) منتج معروف من بطاقة المسحة/الجرد ⇒ بلا فهرس منتجات الصفحة */
  function addItem(p, qty, src) {
    var pid = String(p && (p.pid || p.id) || ''); if (!pid) return { ok: false }; qty = Math.max(1, Math.floor(Number(qty) || 1)); var b = load(), it = b.items.filter(function (i) { return String(i.pid) === pid; })[0];
    if (it) it.qty += qty; else { it = { pid: pid, barcode: p.barcode || '', name: p.name || '', qty: qty, src: src || '' }; b.items.push(it); }
    HIST.push({ pid: pid, qty: qty }); if (HIST.length > 50) HIST.shift(); save(b); return { ok: true, pid: pid, name: it.name, qty: it.qty };
  }
  function set(pid, qty) { var b = load(), it = b.items.filter(function (i) { return String(i.pid) === String(pid); })[0]; if (!it) return false; qty = Math.floor(Number(qty)); if (!(qty > 0)) return remove(pid); it.qty = qty; save(b); return true; }
  function remove(pid) { var b = load(), n = b.items.length; b.items = b.items.filter(function (i) { return String(i.pid) !== String(pid); }); save(b); return b.items.length < n; }
  function undoLast() {
    var h = HIST.pop(); if (!h) return false; var b = load(), it = b.items.filter(function (i) { return String(i.pid) === h.pid; })[0]; if (!it) return false;
    it.qty -= h.qty; if (it.qty <= 0) b.items = b.items.filter(function (i) { return i !== it; }); save(b); return true;
  }
  function items() { return load().items.slice(); }
  function count() { return load().items.reduce(function (a, i) { return a + (Number(i.qty) || 0); }, 0); }
  function clear() { HIST = []; try { localStorage.removeItem(K); } catch (_) {} save(load()); }
  function to(action) { var b = load(); save(b); return '?basket=' + encodeURIComponent(b.id) + '&a=' + encodeURIComponent(action || ''); }
  /* كيبورد الجهاز عربي ⇒ القارئ بيطلع حروف عربية: مناخد الزرّ نفسه (e.code) بدل الحرف */
  function latin(e) {
    if (g.GMTWedge) return g.GMTWedge.usKey(e);
    if (e.key.charCodeAt(0) < 128) return e.key;
    var c = String(e.code || ''), m = /^Key([A-Z])$/.exec(c); if (m) return e.shiftKey ? m[1] : m[1].toLowerCase();
    m = /^(?:Digit|Numpad)(\d)$/.exec(c); return m ? m[1] : c === 'Minus' ? '-' : e.key;
  }
  var bound = false;
  function listen(opts) {
    if (bound) return; bound = true; opts = opts || {};
    if (g.GMTWedge || g.GMTWedgeQ || document.querySelector('script[src*="gmt-wedge.js"]')) {   /* (LNS-F46) الفهم بمكان واحد · opts.when() = السلّة مفتوحة */
      var hear = function (code) { if (opts.when && !opts.when()) return false; var r = add(code, 1, 'scan'); if (typeof opts.onScan === 'function') opts.onScan(r, code); }, out = function (_, f) { return !f; };
      if (g.GMTWedge) g.GMTWedge.on(hear, { when: out }); else (g.GMTWedgeQ = g.GMTWedgeQ || []).push({ fn: hear, minLen: 4, when: out }); return;
    }
    var buf = '', last = 0, GAP = opts.gap || 90;   /* (LNS-F40 · seq 2457) البلوتوث بيبعت الحروف أبطأ من السلك */
    document.addEventListener('keydown', function (e) {
      var t = e.target || {}; if (/^(input|textarea|select)$/i.test(t.tagName || '') || t.isContentEditable || e.ctrlKey || e.metaKey || e.altKey) return;
      var now = Date.now();
      if (e.key === 'Enter' || (e.key === 'Tab' && buf.length >= 4 && now - last <= GAP * 3)) { if (e.key === 'Tab') e.preventDefault(); var code = buf; buf = ''; if (code.length >= 4 && last && now - last <= GAP * 3) { var r = add(code, 1, 'scan'); if (typeof opts.onScan === 'function') opts.onScan(r, code); } return; }
      if (e.key && (e.key.length === 1 || /^لا?[اأإآ]?$/.test(e.key))) { if (buf && now - last > GAP) buf = ''; buf += latin(e); last = now; }
    }, true);
  }
  /* (INV-F36b) ملاحظة لكلّ بند + اسم/غرض للسلّة + لقطة واستعادة (للسلال المسمّاة) — لا تغيير بشكل items القديم */
  var PURPOSE_KEYS = ['count', 'transfer', 'sale', 'maintenance', 'deposit', 'return', 'shortage'];
  function setNote(pid, text) { var b = load(), it = b.items.filter(function (i) { return String(i.pid) === String(pid); })[0]; if (!it) return false; text = String(text == null ? '' : text).trim().slice(0, 200); if (text) it.note = text; else delete it.note; save(b); return true; }
  function setMeta(patch) {
    patch = patch || {}; var b = load();
    if ('name' in patch) { var n = String(patch.name == null ? '' : patch.name).trim().slice(0, 80); if (n) b.name = n; else delete b.name; }
    if ('purpose' in patch) { if (PURPOSE_KEYS.indexOf(patch.purpose) >= 0) b.purpose = patch.purpose; else delete b.purpose; }
    if ('branch' in patch) b.branch = String(patch.branch || '');
    if ('by' in patch) b.by = String(patch.by || '');
    if (patch.from) { b.from = (b.from || []).filter(function (x) { return x !== patch.from; }).concat(String(patch.from)).slice(-20); }   /* (INV-F91) ملفّات السلال اللي انفتحت جوّاها ⇐ ما بتنزل مرّتين */
    save(b); return meta();
  }
  function meta() { var b = load(); return { id: b.id, name: b.name || '', purpose: b.purpose || '', branch: b.branch || '', by: b.by || '', at: b.at || 0, from: b.from || [] }; }
  /* باركود غير معروف: يُحفظ بالسلّة (pid = u:<باركود>) كي لا يضيع بالملف ويُراجَع عند الإدارة (PB-23: لا منتج بلا قرار) */
  function addUnknown(code, qty) {
    code = String(code == null ? '' : code).trim(); if (!code) return { ok: false };
    qty = Number(qty) > 0 ? Math.floor(Number(qty)) : 1;
    var b = load(), pid = 'u:' + code, it = b.items.filter(function (i) { return i.pid === pid; })[0];
    if (it) it.qty += qty; else b.items.push({ pid: pid, barcode: code, name: '', qty: qty, src: 'scan', unknown: true });
    HIST.push({ pid: pid, qty: qty }); if (HIST.length > 50) HIST.shift(); save(b);
    return { ok: true, unknown: true, pid: pid, qty: (it || b.items[b.items.length - 1]).qty };
  }
  function snapshot() { return JSON.parse(JSON.stringify(load())); }
  function restore(snap) { if (!snap || !Array.isArray(snap.items)) return false; HIST = []; var b = JSON.parse(JSON.stringify(snap)); save(b); return true; }
  /* (SH-F08) تعديل على السلّة فوراً + «↶ تراجع»: لقطة قبل ⇐ نفّذ ⇐ التراجع بيرجّع اللقطة. انمسح شي بعدها ⇒ ما منلمسها. بلا المكوّن ⇒ false (المستدعي بيسأل متل قبل) */
  function canUndo() { return !!(g.GMTUndoCore && g.GMTUndoCore.offer); }
  function withUndo(label, run, after) {
    if (!canUndo()) return false;
    var was = snapshot(); run(); var sig = JSON.stringify(snapshot().items);
    g.GMTUndoCore.offer('basket', { label: typeof label === 'function' ? label() : label, undo: function () { if (JSON.stringify(snapshot().items) !== sig) throw new Error('السلّة تغيّرت بعدها، فما لمستها'); restore(was); if (after) after(); } });
    return true;
  }
  g.GMTBasket = { withUndo: withUndo, canUndo: canUndo, setProducts: setProducts, add: add, addItem: addItem, set: set, remove: remove, undoLast: undoLast, items: items, count: count, clear: clear, to: to, listen: listen,
                  setNote: setNote, setMeta: setMeta, addUnknown: addUnknown, meta: meta, snapshot: snapshot, restore: restore, PURPOSE_KEYS: PURPOSE_KEYS };
})(window);
