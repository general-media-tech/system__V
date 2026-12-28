/* ═════════════════════════════════════════════════════════════════
   gmt-basketstore.js — GMTBasketStore «سلالي المحفوظة» (INV-F36b · docs/studies/INV-F36.md · seq 2046)
   المالك: «يحفظها باسم … أعملها فاتورة بعدين … وفيها استئناف». يحفظ لقطات من GMTBasket بالجهاز نفسه (localStorage).
     .list() (الأحدث أوّلاً) · .save(name?) · .open(id, {force}) ⇒ {ok}|{ok:false,why:'dirty'} · .remove(id) · .current()
   التخزين: gmt_baskets_v1 = { v:1, items:[{id,name,purpose,branch,by,saved_at,basket}] } — الحدّ ٣٠ (الأقدم يُحذف).
   ═════════════════════════════════════════════════════════════════ */
(function (g) {
  'use strict';
  if (g.GMTBasketStore) return;
  var K = 'gmt_baskets_v1', MAX = 30;
  function rd() { try { var j = JSON.parse(localStorage.getItem(K) || 'null'); if (j && j.v === 1 && Array.isArray(j.items)) return j; } catch (_) {} return { v: 1, items: [] }; }
  function wr(db) { try { localStorage.setItem(K, JSON.stringify(db)); return true; } catch (_) { return false; } }
  function B() { return g.GMTBasket; }
  function list() { return rd().items.map(function (x, i) { return { x: x, i: i }; }).sort(function (a, b) { return ((b.x.saved_at || 0) - (a.x.saved_at || 0)) || (b.i - a.i); }).map(function (o) { return o.x; }); }
  function current() { return B() ? B().snapshot() : null; }
  function dirty() { return !!(B() && B().items().length); }
  /* يحفظ نسخة من السلّة الحاليّة. نفس الـid ⇒ تحديث (لا تكرار). الحاليّة تبقى كما هي. */
  function save(name) {
    if (!B()) return { ok: false, why: 'basket' };
    var snap = B().snapshot(); if (!snap.items.length) return { ok: false, why: 'empty' };
    if (name != null && String(name).trim()) { B().setMeta({ name: name }); snap = B().snapshot(); }
    if (!snap.name) return { ok: false, why: 'name' };
    var db = rd(), row = { id: snap.id, name: snap.name, purpose: snap.purpose || '', branch: snap.branch || '', by: snap.by || '', saved_at: Date.now(), basket: snap };
    var i = db.items.findIndex(function (x) { return x.id === row.id; });
    if (i >= 0) db.items[i] = row; else db.items.push(row);
    var dropped = 0;
    while (db.items.length > MAX) { var oldest = db.items.reduce(function (m, x, k) { return (x.saved_at || 0) < (db.items[m].saved_at || 0) ? k : m; }, 0); db.items.splice(oldest, 1); dropped++; }
    return wr(db) ? { ok: true, id: row.id, dropped: dropped } : { ok: false, why: 'storage' };
  }
  /* يستبدل الحاليّة بالمحفوظة. الحاليّة غير فارغة وغير مطابقة لمحفوظة ⇒ dirty (النافذة تسأل) */
  function open(id, o) {
    if (!B()) return { ok: false, why: 'basket' };
    var row = rd().items.filter(function (x) { return x.id === id; })[0]; if (!row) return { ok: false, why: 'missing' };
    if (!(o && o.force) && dirty()) {
      var cur = B().snapshot(), saved = rd().items.filter(function (x) { return x.id === cur.id; })[0];
      var same = saved && JSON.stringify(saved.basket.items) === JSON.stringify(cur.items);
      if (!same && cur.id !== id) return { ok: false, why: 'dirty' };
    }
    return B().restore(row.basket) ? { ok: true } : { ok: false, why: 'restore' };
  }
  function remove(id) { var db = rd(), n = db.items.length; db.items = db.items.filter(function (x) { return x.id !== id; }); wr(db); return db.items.length < n; }
  /* (SH-F08) تراجع عن الحذف: بترجع بمكانها إذا ما رجعت لحالها */
  function put(row) { var db = rd(); if (!row || db.items.some(function (x) { return x.id === row.id; })) return; db.items.push(row); if (!wr(db)) throw new Error('ذاكرة الجهاز مليانة'); }
  g.GMTBasketStore = { put: put, list: list, save: save, open: open, remove: remove, current: current, MAX: MAX };
})(window);
