/* ═════════════════════════════════════════════════════════════════
   gmt-custody.js — GMTCustody «العهدة»: قطع رايحة صيانة · بضاعة أمانة عند حدا (INV-F36e · المالك seq 2089/2090)
   • تسليم (من سلّة الجهاز/سلّة المسح): القطع بتطلع من مخزون الفرع بـ«نقل صادر» مرجعه رقم العهدة (CUS-0001) + صفّ gmt_custody مفتوح.
   • رجوع (كلّه أو جزء): «نقل وارد» للفرع · الصيانة: كلفة ⇐ مصروف صيانة على الفرع (✅ اندفع / ⏳ لسّا).
   • الأمانة انباعت وسلّم: القطع بترجع عالفرع وبتنفتح نقطة البيع بفاتورة مبيع باسمه معبّاية (المالك: «فاتورة مبيع لمّا يسلّم»).
   • كلّ حركة بـ log · ما في حذف · الإغلاق لحاله لمّا كلّ شي يرجع/ينباع.
   • مسار المخزون الوحيد GMTStock.move — نوع الحركة نقل صادر/وارد ⇒ الموازنة بتضلّ متوازنة.
     GMTCustody.fromBasket(kind) · openPanel() · summary(pid) · create(o) · giveBack(rec, map, cost) · sold(rec, map)
   ═════════════════════════════════════════════════════════════════ */
(function (g) {
  'use strict';
  if (g.GMTCustody) return;
  var doc = g.document;
  var KIND = { maintenance: ['🔧', 'صيانة', 'محلّ الصيانة / الفنّي'], consign: ['🤝', 'أمانة', 'الشخص يلي عنده الأمانة'] };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function toast(m, k) { try { (g.showToast || function () {})(m, k || 'ok'); } catch (_) {} }
  function db() { return g.GMT_DB && g.GMT_DB.MAIN; }
  async function rest(method, path, body) {
    var D = db(); if (!D) throw new Error('القاعدة مو جاهزة');
    var r = await fetch(D.url + '/rest/v1/' + path, { method: method, headers: { apikey: D.key, Authorization: 'Bearer ' + D.key, 'Content-Type': 'application/json', Prefer: 'return=representation' }, body: body ? JSON.stringify(body) : undefined });
    var t = await r.text(); if (!r.ok) throw new Error((t || ('HTTP ' + r.status)).slice(0, 200));
    return t ? JSON.parse(t) : null;
  }
  function isAdm() { try { return !!(g.GMTRole && g.GMTRole.isAdmin && g.GMTRole.isAdmin()) || sessionStorage.getItem('gmt_admin_mode') === '1'; } catch (_) { return false; } }
  function who() { try { if (g.GMTRole && g.GMTRole.name) return g.GMTRole.name() || ''; } catch (_) {} try { var u = JSON.parse(localStorage.getItem('gmt_session') || localStorage.getItem('gmt_user') || 'null'); return (u && (u.display_name || u.username)) || ''; } catch (_) { return ''; } }
  function myBranch() { try { if (g.branch && g.branch.key) return g.branch.key; var u = JSON.parse(localStorage.getItem('gmt_session') || localStorage.getItem('gmt_user') || 'null'); return (u && (u.branch_key || u.branch)) || ''; } catch (_) { return ''; } }
  function need() {
    if (g.GMTStock) return Promise.resolve();
    return new Promise(function (res, rej) { var s = doc.createElement('script'); s.src = 'gmt-stock.js?v=20261212a102'; s.onload = function () { res(); }; s.onerror = function () { rej(new Error('تعذّر تحميل مكوّن المخزون')); }; doc.head.appendChild(s); });
  }
  /* حركة مخزون بمرجع العهدة: نقل صادر/وارد ⇒ «حركة المنتج» والموازنة بيعرفوها */
  async function mv(dir, pid, br, q, ref) {
    await need();
    try { if (g.GMTStockCtx) g.GMTStockCtx(dir === 'deduct' ? 'transfer_out' : 'transfer_in', ref); } catch (_) {}
    try { return await g.GMTStock.move(dir, pid, br, q); }
    finally { try { g.__gmtStockCtx = null; } catch (_) {} }
  }
  function noOf(r) { return (r && (r.no || ('CUS-' + String(r.id || '').slice(0, 6)))) || ''; }
  function left(it) { return (Number(it.qty) || 0) - (Number(it.back) || 0) - (Number(it.sold) || 0); }
  function ev(act, txt) { return { at: new Date().toISOString(), by: who() || null, act: act, txt: txt }; }

  async function create(o) {
    var items = (o.items || []).filter(function (i) { return i.pid && !i.unknown && Number(i.qty) > 0; });
    if (!items.length) throw new Error('ما في قطع معروفة');
    if (!String(o.holder_name || '').trim()) throw new Error('اكتب ' + KIND[o.kind][2]);
    var rec = ((await rest('POST', 'gmt_custody', { kind: o.kind, holder_name: String(o.holder_name).trim(), holder_phone: o.holder_phone || null, branch_key: o.branch_key, items: [], note: o.note || null, created_by: who() || null, log: [ev('open', 'فتح')] })) || [])[0];
    if (!rec) throw new Error('تعذّر الحفظ');
    var done = [], bad = [];
    for (var i = 0; i < items.length; i++) {
      var it = items[i], r = await mv('deduct', it.pid, o.branch_key, Number(it.qty), rec.no).catch(function (e) { return { ok: false, error: e.message }; });
      if (r && r.ok !== false) done.push({ pid: String(it.pid), barcode: it.barcode || '', name: it.name || '', qty: Number(it.qty), back: 0, sold: 0 });
      else bad.push((it.name || it.barcode) + ': ' + ((r && r.error) || 'فشل'));
    }
    var log = rec.log.concat([ev('out', done.length + ' صنف · ' + done.reduce(function (t, x) { return t + x.qty; }, 0) + ' قطعة طلعت' + (bad.length ? ' · ' + bad.length + ' ما طلع' : ''))]);
    var up = ((await rest('PATCH', 'gmt_custody?id=eq.' + rec.id, { items: done, log: log, status: done.length ? 'open' : 'closed', closed_at: done.length ? null : new Date().toISOString() })) || [])[0] || rec;
    return { rec: up, bad: bad };
  }

  async function giveBack(rec, map, cost) {
    var items = (rec.items || []).map(function (x) { return Object.assign({}, x); }), n = 0, bad = [];
    for (var i = 0; i < items.length; i++) {
      var it = items[i], q = Math.min(Number(map[it.pid]) || 0, left(it)); if (q <= 0) continue;
      var r = await mv('add', it.pid, rec.branch_key, q, noOf(rec)).catch(function (e) { return { ok: false, error: e.message }; });
      if (r && r.ok !== false) { it.back = (Number(it.back) || 0) + q; n += q; } else bad.push(it.name + ': ' + ((r && r.error) || 'فشل'));
    }
    var log = (rec.log || []).concat(n ? [ev('back', n + ' قطعة رجعت')] : []);
    if (cost && Number(cost.amount) > 0) {
      var row = { branch_key: rec.branch_key, title: 'صيانة — ' + rec.holder_name + ' · ' + noOf(rec), amount: Number(cost.amount), currency: cost.currency === 'syp' ? 'syp' : 'usd',
        exchange_rate: cost.currency === 'syp' ? (Number(cost.rate) || (g.GMTFx && g.GMTFx.rate && g.GMTFx.rate()) || null) : null, note: 'عهدة ' + noOf(rec) + (cost.paid ? ' · ✅ اندفع' : ' · ⏳ لسّا ما اندفع'),
        approved: !!cost.paid && isAdm(), approved_at: cost.paid && isAdm() ? new Date().toISOString() : null, is_general: false, category: 'صيانة', kind: 'تشغيلي', requested_by: who() || null };
      await rest('POST', 'gmt_expenses', row);
      log.push(ev('cost', 'كلفة صيانة ' + row.amount + ' ' + (row.currency === 'syp' ? 'S.P' : '$') + (cost.paid ? ' (اندفعت)' : ' (لسّا)')));
    }
    var open = items.some(function (x) { return left(x) > 0; });
    var up = ((await rest('PATCH', 'gmt_custody?id=eq.' + rec.id, { items: items, log: log, status: open ? 'open' : 'closed', closed_at: open ? null : new Date().toISOString() })) || [])[0];
    return { rec: up, n: n, bad: bad };
  }

  /* الأمانة انباعت وسلّم: بترجع عالفرع ⇐ فاتورة مبيع عادية باسمه بنقطة البيع (بتخصم من جديد) */
  async function sold(rec, map) {
    var items = (rec.items || []).map(function (x) { return Object.assign({}, x); }), sale = [], bad = [];
    for (var i = 0; i < items.length; i++) {
      var it = items[i], q = Math.min(Number(map[it.pid]) || 0, left(it)); if (q <= 0) continue;
      var r = await mv('add', it.pid, rec.branch_key, q, noOf(rec)).catch(function (e) { return { ok: false, error: e.message }; });
      if (r && r.ok !== false) { it.sold = (Number(it.sold) || 0) + q; sale.push({ pid: it.pid, qty: q }); } else bad.push(it.name + ': ' + ((r && r.error) || 'فشل'));
    }
    if (!sale.length) return { rec: rec, sale: sale, bad: bad };
    var open = items.some(function (x) { return left(x) > 0; });
    var up = ((await rest('PATCH', 'gmt_custody?id=eq.' + rec.id, { items: items, log: (rec.log || []).concat([ev('sold', sale.reduce(function (t, x) { return t + x.qty; }, 0) + ' قطعة انباعت ⇐ فاتورة مبيع')]), status: open ? 'open' : 'closed', closed_at: open ? null : new Date().toISOString() })) || [])[0];
    try { localStorage.setItem('gmt_custody_sale', JSON.stringify({ id: rec.id, no: rec.no, holder: rec.holder_name, phone: rec.holder_phone || '', branch: rec.branch_key, items: sale, at: Date.now() })); } catch (_) {}
    return { rec: up, sale: sale, bad: bad };
  }

  async function list(q) { return (await rest('GET', 'gmt_custody?select=*&order=created_at.desc&limit=200' + (q || ''))) || []; }
  /* لبطاقة المنتج: كم منه برّا (صيانة/أمانة) وعند مين */
  async function summary(pid) {
    var rows = await list('&status=eq.open').catch(function () { return []; }), m = 0, c = [];
    rows.forEach(function (r) { (r.items || []).forEach(function (it) { if (String(it.pid) !== String(pid)) return; var q = left(it); if (q <= 0) return; if (r.kind === 'maintenance') m += q; else c.push(r.holder_name + ' ' + q); }); });
    return { maintenance: m, consign: c };
  }
  function summaryHTML(s) {
    if (!s || (!s.maintenance && !s.consign.length)) return '';
    return '<div data-custody-sum style="margin-top:8px;padding:7px 10px;background:#ecfeff;border:1px solid #a5f3fc;border-radius:10px;font-size:13px">' +
      (s.maintenance ? '🔧 بالصيانة: <b>' + s.maintenance + '</b>' : '') + (s.maintenance && s.consign.length ? ' · ' : '') + (s.consign.length ? '🤝 أمانة عند: <b>' + esc(s.consign.join('، ')) + '</b>' : '') + '</div>';
  }

  /* من السلّة (GMTBasket) — نموذج الجهة ثمّ التسليم */
  async function fromBasket(kind) {
    var B = g.GMTBasket; if (!B || !B.count()) { toast('السلّة فاضية', 'warning'); return null; }
    var K = KIND[kind], meta = B.meta() || {}, br = meta.branch || myBranch();
    var brs = []; try { brs = (g.GMTBranch && g.GMTBranch.list) ? g.GMTBranch.list('local') : []; } catch (_) {}
    var fields = [{ k: 'holder_name', label: K[2], placeholder: kind === 'maintenance' ? 'مثلاً: صيانة أبو أحمد' : 'اسم الشخص' }, { k: 'holder_phone', label: 'الهاتف', placeholder: 'اختياري', type: 'tel', dir: 'ltr' }];
    if (isAdm() && brs.length) fields.push({ k: 'branch_key', label: 'من أيّ فرع طالعة', value: br, options: brs.map(function (b) { return { v: b.key, t: b.name }; }) });
    fields.push({ k: 'note', label: 'ملاحظة', placeholder: kind === 'maintenance' ? 'شو العطل؟' : 'اختياري' });
    var n = B.items().filter(function (i) { return !i.unknown; }).length;
    var v = await g.GMTAsk.form(K[0] + ' ' + n + ' صنف · ' + B.count() + ' قطعة بتطلع من مخزون الفرع لحدّ ما ترجع' + (kind === 'consign' ? ' أو تنباع' : '') + '.', { title: K[0] + ' تسليم ' + K[1], okText: 'سلّم وطلّعها من المخزون', fields: fields,
      submit: function (x) { if (!String(x.holder_name || '').trim()) return { error: 'اكتب ' + K[2], field: 'holder_name' }; if (!(x.branch_key || br)) return { error: 'ما عرفت الفرع', field: 'holder_name' }; return true; } });
    if (!v) return null;
    var res = await create({ kind: kind, holder_name: v.holder_name, holder_phone: v.holder_phone, branch_key: v.branch_key || br, note: v.note, items: B.items() });
    toast(K[0] + ' ' + res.rec.no + ': طلعت ' + (res.rec.items || []).length + ' صنف' + (res.bad.length ? ' · ' + res.bad.length + ' ما طلع' : ''), res.bad.length ? 'warning' : 'ok');
    if ((res.rec.items || []).length && !res.bad.length) { try { B.clear(); } catch (_) {} }
    return res;
  }

  /* 📋 العهدات المفتوحة */
  var M = null;
  async function panelHTML() {
    var adm = isAdm(), mb = myBranch(), rows = await list('&status=eq.open');
    if (!adm && mb) rows = rows.filter(function (r) { return r.branch_key === mb; });
    if (!rows.length) return '<div style="padding:12px;color:#64748b">ما في عهدات مفتوحة — كلّ القطع رجعت أو انباعت.</div>';
    return '<div data-custody-panel style="display:grid;gap:8px">' + rows.map(function (r) {
      var K = KIND[r.kind] || ['📦', r.kind], its = (r.items || []).filter(function (x) { return left(x) > 0; });
      var days = Math.floor((Date.now() - new Date(r.created_at).getTime()) / 864e5);
      return '<div data-custody="' + esc(r.id) + '" style="border:1px solid #e5e7eb;border-radius:12px;padding:9px 11px">' +
        '<div style="display:flex;justify-content:space-between;gap:6px;flex-wrap:wrap"><b>' + K[0] + ' ' + esc(K[1]) + ' · ' + esc(r.holder_name) + '</b><span style="font-size:12px;color:#64748b" dir="ltr">' + esc(r.no) + '</span></div>' +
        '<div style="font-size:12px;color:#64748b">' + esc(r.branch_key) + ' · من ' + days + ' يوم' + (r.holder_phone ? ' · <span dir="ltr">' + esc(r.holder_phone) + '</span>' : '') + (r.note ? ' · ' + esc(r.note) : '') + '</div>' +
        '<div style="font-size:13px;margin-top:4px">' + its.map(function (x) { return esc(x.name || x.barcode) + ' × <b>' + left(x) + '</b>'; }).join(' · ') + '</div>' +
        '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:7px"><button type="button" data-cu-back="' + esc(r.id) + '" style="flex:1;min-height:36px;border:1px solid #0f1219;border-radius:9px;background:#fff;font-weight:900;font-family:inherit;cursor:pointer">↩️ رجعت</button>' +
        (r.kind === 'consign' ? '<button type="button" data-cu-sold="' + esc(r.id) + '" style="flex:1;min-height:36px;border:0;border-radius:9px;background:#D5001C;color:#fff;font-weight:900;font-family:inherit;cursor:pointer">💵 انباعت وسلّم ⇐ فاتورة</button>' : '') + '</div></div>';
    }).join('') + '</div>';
  }
  async function refresh() { if (!M) return; M.body.innerHTML = await panelHTML().catch(function (e) { return '<div style="color:#b91c1c;padding:10px">تعذّر التحميل: ' + esc(e.message) + '</div>'; }); }
  function qtyFields(rec) { return (rec.items || []).filter(function (x) { return left(x) > 0; }).map(function (x) { return { k: 'q_' + x.pid, label: (x.name || x.barcode) + ' (برّا ' + left(x) + ')', type: 'number', value: String(left(x)) }; }); }
  function qtyMap(v, rec) { var m = {}; (rec.items || []).forEach(function (x) { var q = Math.floor(Number(v['q_' + x.pid]) || 0); if (q > 0) m[x.pid] = q; }); return m; }
  async function onBack(rec) {
    var f = qtyFields(rec);
    if (rec.kind === 'maintenance') f.push({ k: 'cost', label: 'كلفة الصيانة (فاضي = بلا كلفة)', type: 'number', placeholder: '0', attrs: { 'data-fx-usd-hint': '#gcu-cur' } },
      { k: 'currency', label: 'العملة', options: [{ v: 'usd', t: 'دولار $' }, { v: 'syp', t: 'ليرة سورية S.P' }], attrs: { id: 'gcu-cur' } },
      { k: 'paid', label: 'الكلفة', options: [{ v: '0', t: '⏳ لسّا ما اندفعت' }, { v: '1', t: '✅ اندفعت هلّق' }] });
    var v = await g.GMTAsk.form('كم قطعة رجعت من «' + rec.holder_name + '»؟ بترجع عمخزون الفرع.', { title: '↩️ رجوع — ' + rec.no, okText: 'سجّل الرجوع', fields: f,
      submit: function (x) { if (!Object.keys(qtyMap(x, rec)).length && !(Number(x.cost) > 0)) return { error: 'اكتب كمّية', field: f[0].k }; return true; } });
    if (!v) return;
    var r = await giveBack(rec, qtyMap(v, rec), Number(v.cost) > 0 ? { amount: Number(v.cost), currency: v.currency, paid: v.paid === '1' } : null);
    toast('↩️ رجعت ' + r.n + ' قطعة' + (Number(v.cost) > 0 ? ' · انسجّل مصروف صيانة' : '') + (r.bad.length ? ' · ' + r.bad.length + ' فشل' : ''), r.bad.length ? 'warning' : 'ok');
    refresh();
  }
  async function onSold(rec) {
    var v = await g.GMTAsk.form('شو انباع عند «' + rec.holder_name + '» وسلّم حقّه؟ القطع بترجع عالفرع وبتنفتح فاتورة مبيع باسمه — كمّلها بنقطة البيع.', { title: '💵 انباعت — ' + rec.no, okText: 'افتح فاتورة المبيع', fields: qtyFields(rec),
      submit: function (x) { return Object.keys(qtyMap(x, rec)).length ? true : { error: 'اكتب كمّية', field: qtyFields(rec)[0].k }; } });
    if (!v) return;
    var r = await sold(rec, qtyMap(v, rec));
    if (!r.sale.length) { toast('ما رجع شي: ' + r.bad.join(' · '), 'error'); return; }
    if (typeof g.posFillCustodySale === 'function') { if (M) M.close(); g.posFillCustodySale(); }
    else location.href = 'pos.html?go=custody';
  }
  async function openPanel() {
    if (!g.GMTModal) { toast('مكوّن النوافذ ما انحمّل', 'error'); return; }
    if (M) { try { M.close(); } catch (_) {} }
    M = g.GMTModal.open({ title: '📋 العهدات المفتوحة (صيانة · أمانة)', body: '<div style="padding:12px;color:#64748b">جارٍ التحميل…</div>', size: 'md', footer: [{ text: 'إغلاق', kind: 'ghost' }] });
    var my = M, oc = my.close; my.close = function () { if (M === my) M = null; return oc.apply(my, arguments); };
    M.body.addEventListener('click', async function (e) {
      var b = e.target.closest && e.target.closest('[data-cu-back],[data-cu-sold]'); if (!b) return;
      var id = b.getAttribute('data-cu-back') || b.getAttribute('data-cu-sold'), rec = ((await list('&id=eq.' + id)) || [])[0]; if (!rec) return;
      try { if (b.hasAttribute('data-cu-back')) await onBack(rec); else await onSold(rec); } catch (er) { toast('تعذّر: ' + er.message, 'error'); }
    });
    refresh();
  }

  g.GMTCustody = { KIND: KIND, create: create, giveBack: giveBack, sold: sold, list: list, summary: summary, summaryHTML: summaryHTML, fromBasket: fromBasket, openPanel: openPanel, _left: left };
})(window);
