/* gmt-store-watch.js — «أعلمني عند التوفّر» بصفحة المنتج (STO-D01e · المالك seq 685)
   منتج غير موجود بالمحلّات ⇒ زرّ واحد. الزبون المسجّل بالإشعارات بيوصله إشعار واحد بس يوصل المنتج؛ غير المسجّل بتنفتحله نافذة التسجيل وبيكمّل طلبه لحاله.
   و«راقب السعر» (سجلّ 745 · 3167): نفس الطريقة لأيّ منتج إله سعر ⇒ إشعار واحد لمّا ينزل سعره. GMTStoreWatch.price
   الخادم: gmt_store_watch_set (tools/sql/sto_d01_watch.sql) · gmt_price_watch_set (tools/sql/sto_d01p_price_watch.sql). ما بينبعت رقم هاتف. نصوص الزبون فصحى. */
(function (g) {
  'use strict';
  if (g.GMTStoreWatch) return;
  function ls(k, v) { try { if (v === undefined) return g.localStorage.getItem(k); g.localStorage.setItem(k, v); } catch (_) { return null; } }
  /* C = {k: مفتاح الجهاز, fn: دالّة الخادم, show(p, state), on:[عنوان, شرح], off:[…], done} */
  function make(C) {
  var K = C.k, busy = false, wait = null;
  function all() { try { return JSON.parse(ls(K) || '{}') || {}; } catch (_) { return {}; } }
  function has(id) { return !!all()[id]; }
  function mark(id, on) { var a = all(); if (on) a[id] = Date.now(); else delete a[id]; ls(K, JSON.stringify(a)); }
  function ready() { var O = g.GMTStoreOnboard; return !!ls('gmt_store_reg') && !!ls('gmt_store_push_ep') && !!(O && O.notifState && O.notifState() === 'on'); }
  function say(t, k) { if (g.showToast) g.showToast(t, k || 'success'); }
  /* أرقام الجرد للمنتج: خياره المحدّد وحده، أو كلّ خياراته */
  function ids(p, sel) { var L = sel && sel.length ? sel : [].concat.apply([], (p.options || []).map(function (o) { return (o && o.values) || []; })).map(function (v) { return v && v.inv_id; }).filter(Boolean); if (!L.length && p.inv_id) L = [p.inv_id]; return L.filter(function (x, i) { return L.indexOf(x) === i; }).slice(0, 60); }
  var WHY = { limit: 'بلغتَ الحدّ الأقصى للتنبيهات، وهو 20 منتجاً.', in_stock: 'هذا المنتج متوفّر الآن.', product: 'تعذّر حفظ التنبيه لهذا المنتج.', net: 'تعذّر الحفظ. يُرجى التحقّق من الاتصال والمحاولة مجدداً.' };
  async function set(p, sel, on) {
    var d = g.GMT_DB && g.GMT_DB.MAIN, r;
    try { r = await g.fetch(d.url + '/rest/v1/rpc/' + C.fn, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: d.key, Authorization: 'Bearer ' + d.key }, body: JSON.stringify({ p_endpoint: ls('gmt_store_push_ep') || '', p_store_id: String(p.id), p_inv: ids(p, sel), p_on: on }) }); r = r.ok ? await r.json() : { ok: false, why: 'net' }; } catch (_) { r = { ok: false, why: 'net' }; }
    return r || { ok: false, why: 'net' };
  }
  function paint(el, p, state) {
    if (!el) return; var show = !!p && C.show(p, state) && ids(p).length > 0; el.hidden = !show; if (!show) return; var on = has(p.id);
    el.setAttribute('aria-pressed', on); var T = on ? C.on : C.off; el.querySelector('b').textContent = T[0]; el.querySelector('small').textContent = T[1];
  }
  async function toggle(el, p, sel, state) {
    if (busy || !p) return; var on = !has(p.id);
    if (on && !ready()) { wait = { el: el, p: p, sel: sel, state: state, at: Date.now() }; if (g.GMTStoreOnboard) g.GMTStoreOnboard.open(); return; }
    busy = true; el.disabled = true; var r = await set(p, sel, on); busy = false; el.disabled = false;
    if (r.why === 'not_registered') { wait = { el: el, p: p, sel: sel, state: state, at: Date.now() }; if (g.GMTStoreOnboard) g.GMTStoreOnboard.open(); return; }
    if (!r.ok) { say(WHY[r.why] || WHY.net, 'error'); return; }
    mark(p.id, on); if (!el.dataset.pid || el.dataset.pid === String(p.id)) paint(el, p, state); say(on ? C.done : 'أُلغي التنبيه.');
  }
  /* سجّل الآن ⇒ يكمّل نفس الطلب بلا كبسة تانية (خلال ١٠ دقائق) */
  g.addEventListener('gmt-store-coupon', function () { var w = wait; wait = null; if (w && Date.now() - w.at < 6e5 && ready() && !has(w.p.id)) toggle(w.el, w.p, w.sel, w.state); });
  return { paint: paint, toggle: toggle, has: has, ids: ids };
  }
  g.GMTStoreWatch = make({ k: 'gmt_store_watch', fn: 'gmt_store_watch_set', show: function (p, st) { return st === 'order'; }, on: ['سنُعلمك عند توفّره', 'اضغط لإلغاء التنبيه'], off: ['أعلمني عند التوفّر', 'يصلك إشعار واحد فور وصول المنتج'], done: 'تمّ تسجيل طلبك. سنرسل لك إشعاراً عند توفّر المنتج.' });
  g.GMTStoreWatch.price = make({ k: 'gmt_price_watch', fn: 'gmt_price_watch_set', show: function (p) { return parseFloat(p.price) > 0 && !p.package_items; }, on: ['نتابع السعر لأجلك', 'اضغط لإلغاء المتابعة'], off: ['راقب السعر', 'يصلك إشعار واحد إذا انخفض'], done: 'سنرسل لك إشعاراً إذا انخفض سعر هذا المنتج.' });
})(window);
