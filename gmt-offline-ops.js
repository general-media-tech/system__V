/* gmt-offline-ops.js — GMTOfflineOps: مصروف · تحويل للإدارة · مرتجع بلا إنترنت (POS-F53 · المالك seq 2946)
   «المصروف والتحويل والمرتجع كمان خليهم ينحفظوا بلا إنترنت»
   • المصروف والتحويل: بينحفظوا بطابور على الجهاز وبينبعتوا لحالهم لمّا يرجع النت.
     ما بيتكرّروا: التحويل رقمه فريد بالقاعدة (transfer_number بينولد مرّة وحدة)، والمصروف منتأكّد إنّه مو موجود قبل ما نبعته.
   • المرتجع: منحفظ اختيار الموظّف بس. التنفيذ بشاشة المرتجع نفسها بكلّ فحوصها (ما انرجع قبل · دين الزبون · العمولة)
     بكبسة وحدة لمّا يرجع النت — ما منعيد كتابة منطق المال هون.
   • نسخة من آخر الفواتير وبنودها بتنحفظ عالجهاز ليقدر يختار فاتورة المرتجع بلا نت. */
(function (g) {
  'use strict';
  if (g.GMTOfflineOps) return;
  var DB = 'gmt_offline_ops', H = null, running = null, count = 0;
  var ITEMS_EVERY = 6 * 3600e3, ITEMS_OF = 120;

  function open() {
    return new Promise(function (res, rej) {
      var q = indexedDB.open(DB, 1);
      q.onupgradeneeded = function () { var d = q.result; if (!d.objectStoreNames.contains('ops')) d.createObjectStore('ops', { keyPath: 'id' }); if (!d.objectStoreNames.contains('kv')) d.createObjectStore('kv'); };
      q.onsuccess = function () { res(q.result); }; q.onerror = function () { rej(q.error); };
    });
  }
  function tx(store, mode, fn) {
    return open().then(function (d) {
      return new Promise(function (res, rej) {
        var t = d.transaction(store, mode), out = fn(t.objectStore(store));
        t.oncomplete = function () { d.close(); res(out && 'result' in out ? out.result : out); };
        t.onerror = t.onabort = function () { d.close(); rej(t.error); };
      });
    });
  }
  var list = function () { return tx('ops', 'readonly', function (s) { return s.getAll(); }).then(function (a) { return (a || []).sort(function (x, y) { return x.at < y.at ? -1 : 1; }); }); };
  var put = function (op) { return tx('ops', 'readwrite', function (s) { s.put(op); }).then(function () { return op; }); };
  var del = function (id) { return tx('ops', 'readwrite', function (s) { s.delete(id); }); };
  var kvGet = function (k) { return tx('kv', 'readonly', function (s) { return s.get(k); }); };
  var kvSet = function (k, v) { return tx('kv', 'readwrite', function (s) { s.put(v, k); }); };

  /* انقطاع أو خادم واقف (مو رفض للبيانات) ⇒ منحفظ ومنعيد */
  function isNet(e) {
    if (g.navigator && navigator.onLine === false) return true;
    var m = String((e && (e.message || e.text || e.error)) || e || '');
    return /failed to fetch|networkerror|network request|load failed|timeout|timed out|abort|ERR_INTERNET|HTTP (5\d\d|402|408|429)|\(HTTP (5\d\d|402)\)|exceed_|restricted due|service unavailable/i.test(m);
  }
  function newId(p) { return p + '-' + Date.now().toString(36).toUpperCase() + '-' + Math.random().toString(36).slice(2, 6).toUpperCase(); }

  function add(op) {
    op.id = op.id || newId('OFF'); op.at = op.at || new Date().toISOString(); op.err = '';
    return put(op).then(function () { return paint(); }).then(function () { return op; });
  }

  /* ── الإرسال ── */
  async function call(path, opt) {
    var h = Object.assign({}, H.headers(), (opt && opt.headers) || {});
    return H.fetch(H.url + path, Object.assign({}, opt, { headers: h }), 12000);
  }
  async function sendExpense(op) {
    var r = op.row;
    var q = '/rest/v1/gmt_expenses?select=id&limit=1&branch_key=eq.' + encodeURIComponent(r.branch_key) + '&created_at=eq.' + encodeURIComponent(r.created_at) +
      '&amount=eq.' + encodeURIComponent(r.amount) + '&title=eq.' + encodeURIComponent(r.title);
    var f = await call(q); if (!f.ok) throw new Error('HTTP ' + f.status);
    if ((await f.json()).length) return;                                  /* وصل من قبل */
    var x = await call('/rest/v1/gmt_expenses', { method: 'POST', headers: { 'Content-Type': 'application/json', Prefer: 'return=minimal' }, body: JSON.stringify(r) });
    if (!x.ok) throw new Error('HTTP ' + x.status + ' ' + (await x.text()).slice(0, 120));
  }
  async function sendRemit(op) {
    if (op.row.transfer_number) {
      var f = await call('/rest/v1/branch_transfers?select=id&limit=1&transfer_number=eq.' + encodeURIComponent(op.row.transfer_number)); if (!f.ok) throw new Error('HTTP ' + f.status);
      if ((await f.json()).length) return;                                /* وصل من قبل */
    }
    if (op.photo) {
      var h = H.headers(); delete h['Content-Type'];
      var u = await fetch(H.url + '/storage/v1/object/po-docs/' + op.path, { method: 'POST', headers: Object.assign(h, { 'Content-Type': op.photo.type || 'image/jpeg', 'x-upsert': 'false' }), body: op.photo });
      if (!u.ok) { var t = await u.text(); if (!/duplicate|already exists|409/i.test(t + u.status)) throw new Error('رفع الصورة (HTTP ' + u.status + ')'); }
      op.photo = null; await put(op);
    }
    var res = await g.GMTCashTx.post(async function (body) {
      try { var x = await call('/rest/v1/branch_transfers', { method: 'POST', headers: { 'Content-Type': 'application/json', Prefer: 'return=minimal' }, body: JSON.stringify(body) }); var tt = await x.text(); return { ok: x.ok, status: x.status, text: tt }; }
      catch (e) { return { ok: false, text: String((e && e.message) || e) }; }
    }, op.row, { raw: false });
    if (res && res.ok) return;
    var why = String((res && res.text) || '');
    if (/duplicate key|23505/i.test(why) && /transfer_number/i.test(why)) return;   /* وصل من قبل */
    throw new Error((res && res.status ? 'HTTP ' + res.status + ' ' : '') + why.slice(0, 140));
  }
  /* (INV-F79) تعديل كمّية يدوي: بينبعت **الفرق** بمسار المخزون الوحيد، برقم عمليّة ثابت (فرادة op_key بالقاعدة) ⇒ ما بيتكرّر
     وما بيدوس على بيع صار بالأثناء */
  async function sendQty(op) {
    var keys = Object.keys(op.deltas || {});
    for (var i = 0; i < keys.length; i++) {
      var br = keys[i], d = Number(op.deltas[br]) || 0; if (!d || (op.done && op.done[br])) continue;
      if (g.GMTStockCtx) g.GMTStockCtx('manual', op.id);
      var r = await g.GMTStock.move(d > 0 ? 'add' : 'deduct', op.pid, br, Math.abs(d), op.id + ':' + br);
      if (!r || !r.ok) throw new Error(r && (r.net || r.unknown) ? 'timeout' : (r && r.error) || 'ما تعدّلت الكمّية');
      op.done = op.done || {}; op.done[br] = 1; await put(op);
    }
    try { await call('/rest/v1/products?id=eq.' + encodeURIComponent(op.pid), { method: 'PATCH', headers: { 'Content-Type': 'application/json', Prefer: 'return=minimal' }, body: JSON.stringify({ qty_manual_reason: op.why, qty_manual_at: op.at }) }); }
    catch (e) { if (g.gmtSwallow) g.gmtSwallow(e, 'سبب تعديل الكمّية ما انحفظ عالمنتج (الكمّية انكتبت)'); else console.warn('[offline] qty_manual_reason', e); }
    try { g.GMTAudit && g.GMTAudit.log && g.GMTAudit.log({ action: 'qty_manual_offline', entity: 'products', entityId: op.pid, entityName: op.name, reason: op.why, meta: { deltas: op.deltas, at_device: op.at, by: op.by } }); } catch (_) {}
  }
  async function syncNow() {
    if (!H || (g.navigator && navigator.onLine === false)) return { sent: 0 };
    var sent = 0, all = await list();
    for (var i = 0; i < all.length; i++) {
      var op = all[i]; if (op.type === 'refund' || (op.type === 'qty' && !g.GMTStock) || (op.type === 'remit' && !g.GMTCashTx)) continue;
      try {
        if (op.type === 'expense') await sendExpense(op); else if (op.type === 'remit') await sendRemit(op); else if (op.type === 'qty') await sendQty(op); else continue;
        await del(op.id); sent++;
        if (op.tg && H.telegram) { try { H.telegram(op.tg + '\n(انحفظ بلا إنترنت ووصل هلّق)'); } catch (_) {} }
      } catch (e) {
        if (isNet(e)) break;                                              /* لسّا مقطوع — منكمّل بعدين */
        op.err = String((e && e.message) || e).slice(0, 160); await put(op);
      }
    }
    await paint();
    if (sent && H.toast) H.toast('✅ انبعت ' + sent + ' من المحفوظ بلا إنترنت', 'ok');
    return { sent: sent };
  }
  function sync() {
    if (running) return running;
    var run = function () { return syncNow(); };
    running = ((g.navigator && navigator.locks) ? navigator.locks.request('gmt-offline-ops', { ifAvailable: true }, function (l) { return l ? run() : { sent: 0 }; }) : run())
      .finally(function () { running = null; });
    return running;
  }

  /* ── نسخة الفواتير للمرتجع بلا نت ── */
  async function cacheHistory(branch, invoices) {
    if (!branch || !Array.isArray(invoices) || !invoices.length) return;
    try {
      await kvSet('hist:' + branch, invoices.slice(0, 400));
      var last = (await kvGet('items_at:' + branch)) || 0;
      if (!H || Date.now() - last < ITEMS_EVERY) return;
      var ids = invoices.slice(0, ITEMS_OF).map(function (x) { return x.id; }).filter(Boolean), map = {};
      for (var k = 0; k < ids.length; k += 60) {
        var r = await call('/rest/v1/invoice_items?select=*&invoice_id=in.(' + ids.slice(k, k + 60).join(',') + ')'); if (!r.ok) return;
        (await r.json()).forEach(function (it) { (map[it.invoice_id] = map[it.invoice_id] || []).push(it); });
      }
      await kvSet('items:' + branch, map); await kvSet('items_at:' + branch, Date.now());
    } catch (_) {}
  }
  /* مرّة كلّ ٦ ساعات بعد الدخول: آخر الفواتير وبنودها، ليشتغل المرتجع حتى لو ما انفتح السجلّ على هالجهاز */
  async function warm(branch) {
    try {
      if (!H || (g.navigator && navigator.onLine === false) || Date.now() - ((await kvGet('items_at:' + branch)) || 0) < ITEMS_EVERY) return;
      var r = await call('/rest/v1/invoices?select=*&order=created_at.desc&limit=200&branch_key=eq.' + encodeURIComponent(branch));
      if (r.ok) await cacheHistory(branch, await r.json());
    } catch (_) {}
  }
  var history = function (branch) { return kvGet('hist:' + branch).then(function (a) { return a || []; }).catch(function () { return []; }); };
  var items = function (branch, invId) { return kvGet('items:' + branch).then(function (m) { return (m && m[invId]) || []; }).catch(function () { return []; }); };

  /* ── المرتجع: نفّذ المحفوظ من شاشته ── */
  async function runRefund(id) {
    var op = (await list()).find(function (o) { return o.id === id; }); if (!op || !H || !H.openRefund) return;
    if (g.navigator && navigator.onLine === false) { H.toast && H.toast('ما في إنترنت — المرتجع محفوظ، بينعمل لمّا يرجع النت', 'inf'); return; }
    try {   /* انعمل من قبل (انقطع قبل ما ننشطب المحفوظ)؟ */
      var r = await call('/rest/v1/invoices?select=id&limit=1&original_invoice_id=eq.' + encodeURIComponent(op.invoice.id) + '&notes=like.' + encodeURIComponent('*[' + op.id + ']*'));
      if (r.ok && (await r.json()).length) { await del(op.id); await paint(); H.toast && H.toast('هالمرتجع منفَّذ من قبل — انشطب من المحفوظ', 'inf'); return; }
    } catch (_) {}
    H.openRefund(op);
  }
  var done = function (id) { return del(id).then(paint); };

  /* ── الشارة والقائمة ── */
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var LABEL = { expense: '💸 مصروف', remit: '📤 تحويل للإدارة', refund: '↩️ مرتجع', qty: '📦 تعديل كمّية' };
  async function paint() {
    var all = []; try { all = await list(); } catch (_) {}
    count = all.length;
    var b = document.getElementById('gmt-offq');
    if (!all.length) { if (b) b.remove(); var p = document.getElementById('gmt-offq-panel'); if (p) { if (p._gmtClose) p._gmtClose(); else p.remove(); } return; }
    if (!b) {
      b = document.createElement('button'); b.id = 'gmt-offq'; b.type = 'button';
      /* شريط حالة بعرض الشاشة (مو زرّ عائم صغير): gmt-nofab كان يشيل الزرّ الصغير فما يقدر الموظّف يوصل للمحفوظ */
      b.setAttribute('data-keep-fab', '1');
      b.style.cssText = 'position:fixed;left:8px;right:8px;bottom:calc(env(safe-area-inset-bottom,0px) + 84px);z-index:9000;border:0;border-radius:12px;padding:9px 12px;font:inherit;font-size:12.5px;font-weight:900;background:#b45309;color:#fff;box-shadow:0 8px 24px rgba(0,0,0,.22);cursor:pointer';
      b.onclick = panel; document.body.appendChild(b);
    }
    b.textContent = '⏳ ' + all.length + ' محفوظة بلا إنترنت — اضغط لعرضها';
  }
  async function panel() {
    var old = document.getElementById('gmt-offq-panel'); if (old) { if (old._gmtClose) old._gmtClose(); else old.remove(); }
    var all = await list(); if (!all.length || !g.GMTModal) return;
    var m = g.GMTModal.open({ bare: true, id: 'gmt-offq-panel' }), w = m.el; w.id = 'gmt-offq-panel'; w.setAttribute('dir', 'rtl'); w.setAttribute('data-gmt-modal', ''); w.setAttribute('data-keep-fab', '1');
    var btn = 'border:0;border-radius:10px;padding:8px 12px;font:inherit;font-size:12.5px;font-weight:900;cursor:pointer;';
    m.body.innerHTML = '<div style="width:100%;max-width:460px;max-height:80vh;overflow:auto;background:#fff;border-radius:18px;padding:16px"><div style="font-weight:900;font-size:16px;color:#0f172a">محفوظة على هالجهاز</div>' +
      all.map(function (o) {
        return '<div style="border:1px solid #e2e8f0;border-radius:12px;padding:10px;margin-top:8px"><b>' + LABEL[o.type] + '</b> — <bdi dir="auto">' + esc(o.label || '') + '</bdi>' +
          (o.err ? '<div style="color:#b91c1c;font-size:12px;font-weight:800;margin-top:4px">⚠️ ' + esc(o.err) + '</div>' : '') +
          '<div style="display:flex;gap:8px;margin-top:8px">' +
          (o.type === 'refund' ? '<button type="button" data-offq-run="' + o.id + '" style="' + btn + 'background:#047857;color:#fff">نفّذ المرتجع</button>' : '') +
          '<button type="button" data-offq-del="' + o.id + '" style="' + btn + 'background:#f1f5f9;color:#b91c1c">إلغاء</button></div></div>';
      }).join('') +
      '<div style="display:flex;gap:8px;margin-top:12px"><button type="button" data-offq-sync style="' + btn + 'flex:1;background:#0f172a;color:#fff">ابعت هلّق</button><button type="button" data-offq-x style="' + btn + 'background:#f1f5f9;color:#334155">إغلاق</button></div></div>';
    w.addEventListener('click', async function (e) {
      if (e.target === w || e.target.closest('[data-offq-x]')) return m.close();
      var r = e.target.closest('[data-offq-run]'); if (r) { m.close(); return runRefund(r.getAttribute('data-offq-run')); }
      var d = e.target.closest('[data-offq-del]');
      if (d) {
        var ok = !g.GMTAsk || await g.GMTAsk.confirm('ما انبعتت للنظام لسّا. تلغيها؟', { title: 'إلغاء المحفوظ', danger: true });
        if (ok) { await del(d.getAttribute('data-offq-del')); await paint(); m.close(); if (count) panel(); }
        return;
      }
      if (e.target.closest('[data-offq-sync]')) { m.close(); await sync(); if (count) panel(); }
    });
  }

  function init(host) {
    H = host;
    g.addEventListener('online', function () { setTimeout(sync, 1500); });
    setInterval(function () { if (count) sync(); }, 45000);
    paint().then(function () { if (count) sync(); });
  }
  g.GMTOfflineOps = { init: init, add: add, list: list, remove: done, sync: sync, warm: warm, isNet: isNet, newId: newId, cacheHistory: cacheHistory, history: history, items: items, runRefund: runRefund, panel: panel };
})(window);
