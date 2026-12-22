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
  var KIND = { maintenance: ['🔧', 'صيانة', 'محلّ الصيانة / الفنّي'], consign: ['🤝', 'أمانة', 'الشخص يلي عنده الأمانة'],
    /* (ACC-D06 · A1179 «في اشخاص بعطيهم معدات … او للتصوير … بيبقوا خارج المخزون ولكن بيدخل في الجرد» · seq 2293) إعارة: بالقاعدة kind=consign
       والغرض وموعد الرجوع بأوّل سطر بالسجلّ (log[0].purpose/due) — بلا تغيير بنية */
    loan: ['🎥', 'إعارة (تصوير/استعمال)', 'الشخص يلي أخد المعدّات'] };
  function openEv(r) { return ((r && r.log) || []).filter(function (e) { return e && e.act === 'open'; })[0] || {}; }
  function kindOf(r) { return r && r.kind === 'consign' && openEv(r).purpose === 'loan' ? 'loan' : (r && r.kind); }
  function dueOf(r) { var d = String(openEv(r).due || ''); return /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : ''; }
  function today() { try { return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Damascus' }).format(new Date()); } catch (_) { return new Date().toISOString().slice(0, 10); } }
  function isLate(r) { var d = dueOf(r); return !!d && d < today(); }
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
    var rec = ((await rest('POST', 'gmt_custody', { kind: o.kind === 'loan' ? 'consign' : o.kind, holder_name: String(o.holder_name).trim(), holder_phone: o.holder_phone || null, branch_key: o.branch_key, items: [], note: o.note || null, created_by: who() || null, log: [Object.assign(ev('open', 'فتح'), o.kind === 'loan' ? { purpose: 'loan' } : {}, o.due ? { due: o.due } : {})] })) || [])[0];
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

  async function list(q) { return (await rest('GET', 'gmt_custody?select=*&order=created_at.desc&limit=1000' + (q || ''))) || []; }
  /* لبطاقة المنتج: كم منه برّا (صيانة/أمانة) وعند مين */
  async function summary(pid) {
    var rows = await list('&status=eq.open').catch(function () { return []; }), m = 0, c = [];
    rows.forEach(function (r) { (r.items || []).forEach(function (it) { if (String(it.pid) !== String(pid)) return; var q = left(it); if (q <= 0) return; if (r.kind === 'maintenance') m += q; else c.push(r.holder_name + ' ' + q + (kindOf(r) === 'loan' ? ' (إعارة)' : '')); }); });
    return { maintenance: m, consign: c };
  }
  function summaryHTML(s) {
    if (!s || (!s.maintenance && !s.consign.length)) return '';
    return '<div data-custody-sum style="margin-top:8px;padding:7px 10px;background:#ecfeff;border:1px solid #a5f3fc;border-radius:10px;font-size:13px">' +
      (s.maintenance ? '🔧 بالصيانة: <b>' + s.maintenance + '</b>' : '') + (s.maintenance && s.consign.length ? ' · ' : '') + (s.consign.length ? '🤝 عند ناس: <b>' + esc(s.consign.join('، ')) + '</b>' : '') + '</div>';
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
      var K = KIND[kindOf(r)] || ['📦', r.kind], due = dueOf(r), late = isLate(r), its = (r.items || []).filter(function (x) { return left(x) > 0; });
      var days = Math.floor((Date.now() - new Date(r.created_at).getTime()) / 864e5);
      return '<div data-custody="' + esc(r.id) + '" style="border:1px solid #e5e7eb;border-radius:12px;padding:9px 11px">' +
        '<div style="display:flex;justify-content:space-between;gap:6px;flex-wrap:wrap"><b>' + K[0] + ' ' + esc(K[1]) + ' · ' + esc(r.holder_name) + '</b><span style="font-size:12px;color:#64748b" dir="ltr">' + esc(r.no) + '</span></div>' +
        '<div style="font-size:12px;color:#64748b">' + esc(r.branch_key) + ' · من ' + days + ' يوم' + (due ? ' · <b style="color:' + (late ? '#b91c1c' : '#0f172a') + '">' + (late ? '⏰ كان لازم يرجع ' : 'بيرجع ') + '<span dir="ltr">' + esc(due) + '</span></b>' : '') + (r.holder_phone ? ' · <span dir="ltr">' + esc(r.holder_phone) + '</span>' : '') + (r.note ? ' · ' + esc(r.note) : '') + '</div>' +
        '<div style="font-size:13px;margin-top:4px">' + its.map(function (x) { return esc(x.name || x.barcode) + ' × <b>' + left(x) + '</b>'; }).join(' · ') + '</div>' +
        '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:7px"><button type="button" data-cu-back="' + esc(r.id) + '" style="flex:1;min-height:36px;border:1px solid #0f1219;border-radius:9px;background:#fff;font-weight:900;font-family:inherit;cursor:pointer">↩️ رجعت</button>' +
        (r.kind === 'consign' ? '<button type="button" data-cu-sold="' + esc(r.id) + '" style="flex:1;min-height:36px;border:0;border-radius:9px;background:#D5001C;color:#fff;font-weight:900;font-family:inherit;cursor:pointer">💵 انباعت وسلّم ⇐ فاتورة</button>' : '') + '</div></div>';
    }).join('') + '</div>';
  }
  async function refresh() { changed(); if (!M) return; M.body.innerHTML = await panelHTML().catch(function (e) { return '<div style="color:#b91c1c;padding:10px">تعذّر التحميل: ' + esc(e.message) + '</div>'; }); }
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
    DIRTY = true; toast('↩️ رجعت ' + r.n + ' قطعة' + (Number(v.cost) > 0 ? ' · انسجّل مصروف صيانة' : '') + (r.bad.length ? ' · ' + r.bad.length + ' فشل' : ''), r.bad.length ? 'warning' : 'ok');
    refresh();
  }
  async function onSold(rec) {
    var v = await g.GMTAsk.form('شو انباع عند «' + rec.holder_name + '» وسلّم حقّه؟ القطع بترجع عالفرع وبتنفتح فاتورة مبيع باسمه — كمّلها بنقطة البيع.', { title: '💵 انباعت — ' + rec.no, okText: 'افتح فاتورة المبيع', fields: qtyFields(rec),
      submit: function (x) { return Object.keys(qtyMap(x, rec)).length ? true : { error: 'اكتب كمّية', field: qtyFields(rec)[0].k }; } });
    if (!v) return;
    var r = await sold(rec, qtyMap(v, rec));
    DIRTY = true; changed(); if (!r.sale.length) { toast('ما رجع شي: ' + r.bad.join(' · '), 'error'); return; }
    if (typeof g.posFillCustodySale === 'function') { if (M) M.close(); g.posFillCustodySale(); }
    else location.href = 'pos.html?go=custody';
  }
  async function openPanel() {
    if (!g.GMTModal) { toast('مكوّن النوافذ ما انحمّل', 'error'); return; }
    if (M) { try { M.close(); } catch (_) {} }
    M = g.GMTModal.open({ title: '📋 عند ناس (إعارة · أمانة · صيانة)', body: '<div style="padding:12px;color:#64748b">جارٍ التحميل…</div>', size: 'md', footer: [{ text: 'إغلاق', kind: 'ghost' }] });
    var my = M, oc = my.close; my.close = function () { if (M === my) M = null; return oc.apply(my, arguments); };
    M.body.addEventListener('click', async function (e) {
      var b = e.target.closest && e.target.closest('[data-cu-back],[data-cu-sold]'); if (!b) return;
      var id = b.getAttribute('data-cu-back') || b.getAttribute('data-cu-sold'), rec = ((await list('&id=eq.' + id)) || [])[0]; if (!rec) return;
      try { if (b.hasAttribute('data-cu-back')) await onBack(rec); else await onSold(rec); } catch (er) { toast('تعذّر: ' + er.message, 'error'); }
    });
    refresh();
  }

  /* ═════════ (ACC-D06 · seq 2293 «اعمل خانة «عند ناس» بالجرد») كلّ القطع يلي برّا: العدد · القيمة بالكلفة · مع مين · المتأخّر ═════════
     المصدر الوحيد لرقم «عند ناس» بالجرد والموازنة والميزانية. القطع مو من «المتاح للبيع» (طلعت من الفرع) بس لسّا إلنا. */
  function nameKey(n) { return String(n || '').trim().replace(/\s+/g, ' ').toLowerCase().replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي'); }
  function r2(n) { return Math.round(n * 100) / 100; }
  function outOf(rows, costOf, branch, pid) {
    var O = { qty: 0, value: 0, noCost: 0, late: 0, recs: 0, people: [], branches: {}, prods: {} }, by = {};
    (rows || []).forEach(function (r) {
      if (!r || r.status !== 'open' || (branch && r.branch_key !== branch)) return;
      var its = (r.items || []).filter(function (x) { return left(x) > 0 && (!pid || String(x.pid) === String(pid)); }); if (!its.length) return;
      var k = nameKey(r.holder_name), P = by[k] || (by[k] = { name: String(r.holder_name || '').trim(), phone: r.holder_phone || '', qty: 0, value: 0, late: false, since: r.created_at, items: [], lines: [], kinds: {} });
      var B = O.branches[r.branch_key] || (O.branches[r.branch_key] = { key: r.branch_key, qty: 0, value: 0 });
      O.recs++; if (isLate(r)) { O.late++; P.late = true; } if (String(r.created_at) < String(P.since)) P.since = r.created_at; P.kinds[kindOf(r)] = 1;
      its.forEach(function (x) {
        var q = left(x), id = String(x.pid), c = Number(costOf ? costOf(id) : 0) || 0, G = O.prods[id] || (O.prods[id] = { qty: 0, by: {} });
        O.qty += q; P.qty += q; B.qty += q; G.qty += q; G.by[P.name] = (G.by[P.name] || 0) + q;
        if (c > 0) { O.value += q * c; P.value += q * c; B.value += q * c; } else O.noCost += q;
        P.items.push((x.name || x.barcode || '') + ' × ' + q); P.lines.push({ pid: id, name: x.name || x.barcode || '', qty: q, branch: r.branch_key, kind: kindOf(r), due: dueOf(r), late: isLate(r), no: noOf(r) });
      });
    });
    O.value = r2(O.value); Object.keys(O.branches).forEach(function (k) { O.branches[k].value = r2(O.branches[k].value); });
    O.people = Object.keys(by).map(function (k) { by[k].value = r2(by[k].value); return by[k]; }).sort(function (a, b) { return (b.late - a.late) || b.qty - a.qty; });
    return O;
  }
  async function lateCount() { return (await list('&status=eq.open')).filter(function (r) { return isLate(r) && (r.items || []).some(function (x) { return left(x) > 0; }); }).length; }
  var HOST = null, LAST = null, ROWS = null, DIRTY = false;   /* HOST = { el, products(), brName(key), onData(), onChange() } — خانة الجرد */
  function changed() { if (!HOST || !DIRTY) return; DIRTY = false; mountOut(HOST); try { if (HOST.onChange) HOST.onChange(); } catch (_) {} }
  function brn(k) { try { return (HOST && HOST.brName && HOST.brName(k)) || k; } catch (_) { return k; } }
  function pcs(n) { return n === 1 ? 'قطعة' : n === 2 ? 'قطعتين' : n + (n <= 10 ? ' قطع' : ' قطعة'); }
  function compute(branch, pid) {
    var P = {}; ((HOST && HOST.products()) || []).forEach(function (p) { P[String(p.id)] = p; });
    return outOf(ROWS || [], function (id) { return P[id] ? Number(P[id].cost_price != null ? P[id].cost_price : P[id].costPrice) : 0; }, isAdm() ? (branch || '') : myBranch(), pid);
  }
  async function mountOut(h) {
    HOST = h; if (!h.el) return; bindOut(h.el);
    try { ROWS = await list('&status=eq.open'); } catch (e) { h.el.innerHTML = '<div data-out-err style="' + CARD + 'color:#b45309;font-weight:800">🤝 عند ناس: ما قدرنا نجيبها — <button type="button" data-out-retry style="' + BTN + '">جرّب كمان مرّة</button></div>'; return; }
    paintOut(); try { if (h.onData) h.onData(); } catch (_) {}
  }
  /* رسم من الذاكرة (بلا جلب) — بينادى كلّ ما تغيّرت المنتجات/الكلفة بالصفحة */
  function paintOut() {
    if (!HOST || !HOST.el || !ROWS) return null;
    var el = HOST.el, adm = isAdm(), O = LAST = compute();
    var brs = Object.keys(O.branches).map(function (k) { return O.branches[k]; }).sort(function (a, b) { return b.qty - a.qty; });
    el.innerHTML = '<div data-out-card style="' + CARD + '"><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">' +
      (O.qty ? '<button type="button" data-cust-who="" data-cust-br="" title="اضغط لتشوف مع مين" style="' + BTN + 'flex:1 1 170px;text-align:right;border-color:#a5f3fc;background:#ecfeff;font-size:14px">🤝 عند ناس: <span data-out-qty>' + O.qty + '</span> قطعة <span style="color:#0e7490;font-size:12px">— مع مين؟</span></button>' : '<b style="flex:1 1 150px;font-size:14px">🤝 عند ناس</b>') +
      (O.late ? '<span data-out-late style="background:#fee2e2;color:#991b1b;border-radius:99px;padding:3px 9px;font-size:11.5px;font-weight:900">⏰ ' + O.late + ' فات موعدها</span>' : '') +
      '<button type="button" data-out-new style="' + BTN + 'background:#0f1219;color:#fff">➕ سلّم معدّات لحدا</button></div>' +
      (O.qty && adm ? '<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px">' + brs.map(function (b) { return '<button type="button" data-cust-who="" data-cust-br="' + esc(b.key) + '" data-out-br="' + esc(b.key) + '" style="border:1.5px solid #e2e8f0;background:#fff;border-radius:999px;padding:6px 12px;min-height:36px;font-family:inherit;font-size:12.5px;font-weight:800;color:#334155;cursor:pointer">من ' + esc(brn(b.key)) + ': <b>' + b.qty + '</b></button>'; }).join('') + '</div>' : '') +
      '<div style="font-size:12px;color:#64748b;font-weight:700;line-height:1.8;margin-top:6px">' + (O.qty ? 'مع ' + (O.people.length === 1 ? 'شخص واحد' : O.people.length === 2 ? 'شخصين' : O.people.length + ' أشخاص') + (adm ? ' · قيمتها بالكلفة <b data-out-value dir="ltr" style="color:#0f172a">' + O.value.toFixed(2) + '$</b>' + (O.noCost ? ' (+ ' + O.noCost + ' قطعة بلا كلفة)' : '') : '') + ' · مو من المتاح للبيع، بس لسّا إلنا.' : 'ما في شي برّا هلّق. المعدّات يلي بتعطيها لحدا بتطلع من المتاح للبيع وبتضلّ محسوبة هون.') + '</div></div>';
    return O;
  }
  /* عدد يلي برّا لكلّ فرع: { haleb: 3 } — لبطاقات الفروع (GMTDist) */
  function outByBranch() { var O = ROWS ? compute() : null, m = {}; if (O) Object.keys(O.branches).forEach(function (k) { m[k] = O.branches[k].qty; }); return m; }
  /* شارة سطر المنتج: 🤝 3 — الضغط بيفتح «مع مين» لهالمنتج */
  function badge(pid, branch) {
    if (!LAST || !LAST.prods[String(pid)]) return ''; var n = branch ? ((compute(branch, pid).prods[String(pid)] || {}).qty || 0) : LAST.prods[String(pid)].qty; if (!n) return '';
    return '<button type="button" data-cust-who="' + esc(pid) + '" data-cust-br="' + esc(branch || '') + '" title="' + n + ' عند ناس — اضغط لتشوف مع مين" style="border:1px solid #a5f3fc;background:#ecfeff;color:#0e7490;border-radius:99px;padding:3px 9px;min-height:28px;font-family:inherit;font-size:11.5px;font-weight:900;cursor:pointer;white-space:nowrap">🤝 ' + n + ' عند ناس</button>';
  }
  /* لبطاقة تفاصيل المنتج: «🤝 عند ناس 3: عبيدة × 2 · بلال × 1» */
  function prodHTML(pid) {
    var G = LAST && LAST.prods[String(pid)]; if (!G) return '';
    return '<button type="button" data-cust-who="' + esc(pid) + '" data-cust-br="" data-cust-prod style="display:block;width:100%;box-sizing:border-box;text-align:right;margin:8px 0;padding:9px 11px;min-height:40px;background:#ecfeff;border:1px solid #a5f3fc;border-radius:10px;font-family:inherit;font-size:13px;color:#0f172a;cursor:pointer">🤝 عند ناس <b>' + G.qty + '</b>: ' +
      Object.keys(G.by).map(function (n) { return esc(n) + ' × <b>' + G.by[n] + '</b>'; }).join(' · ') + '</button>';
  }
  /* نافذة «مع مين؟» — الكلّ · أو فرع واحد · أو منتج واحد */
  function openWho(o) {
    if (!g.GMTModal || !HOST) return null; o = o || {};
    var O = compute(o.branch, o.pid), adm = isAdm(), pr = o.pid ? (HOST.products() || []).filter(function (p) { return String(p.id) === String(o.pid); })[0] : null;
    var multi = !o.branch && Object.keys(O.branches).length > 1;
    var W = g.GMTModal.open({ id: 'gmt-custwho', title: '🤝 عند ناس' + (o.branch ? ' — من ' + brn(o.branch) : '') + ': ' + pcs(O.qty), size: 'md', body: '<div data-who>' +
      (pr ? '<div style="font-weight:800;font-size:13px;color:#475569;margin-bottom:6px">' + esc(pr.name) + '</div>' : '') +
      (O.people.length ? O.people.map(function (p) {
        return '<div data-out-person style="border:1px solid #e5e7eb;border-radius:12px;padding:10px 12px;margin-bottom:8px"><div style="display:flex;gap:8px;align-items:baseline;flex-wrap:wrap"><b style="font-size:15px;flex:1 1 120px">' + esc(p.name) + '</b><b data-who-n style="font-size:15px;color:#0e7490">' + pcs(p.qty) + '</b></div>' +
          '<div style="font-size:12px;color:#64748b;font-weight:700">' + (p.late ? '<b style="color:#b91c1c">⏰ متأخّر</b> · ' : '') + 'من <span dir="ltr">' + esc(String(p.since).slice(0, 10)) + '</span>' + (p.phone ? ' · <span dir="ltr">' + esc(p.phone) + '</span>' : '') + (adm && p.value ? ' · بالكلفة <span dir="ltr">' + p.value.toFixed(2) + '$</span>' : '') + '</div>' +
          p.lines.map(function (x) { return '<div style="display:flex;gap:8px;font-size:13px;line-height:1.7;margin-top:5px;border-top:1px dashed #eef2f7;padding-top:5px"><span style="flex:1;min-width:0">' + (KIND[x.kind] || ['📦'])[0] + ' ' + (pr ? esc((KIND[x.kind] || ['', ''])[1]) : esc(x.name)) + (multi ? ' <span style="color:#64748b;font-size:11.5px">· من ' + esc(brn(x.branch)) + '</span>' : '') + (x.due ? ' <span style="color:' + (x.late ? '#b91c1c' : '#64748b') + ';font-size:11.5px">· بيرجع <span dir="ltr">' + esc(x.due) + '</span></span>' : '') + '</span><b>× ' + x.qty + '</b></div>'; }).join('') + '</div>';
      }).join('') + '<button type="button" data-out-open style="' + BTN + 'width:100%">↩️ سجّل رجوع أو بيع</button>' : '<div style="padding:12px;color:#64748b">ما في شي برّا.</div>') + '</div>' });
    W.body.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('[data-out-open]')) { W.close(); openPanel(); } });
    return W;
  }
  var CARD = 'background:#fff;border:1px solid #e5e7eb;border-radius:16px;padding:12px 14px;font-family:inherit;', BTN = 'border:1.5px solid #0f1219;background:#fff;color:#0f1219;border-radius:10px;padding:7px 11px;min-height:36px;font-family:inherit;font-weight:900;font-size:12.5px;cursor:pointer;';
  function bindOut(el) {
    if (!el.__outBound) {
      el.__outBound = true;
      el.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-out-new],[data-out-retry]'); if (!b) return; if (b.hasAttribute('data-out-new')) handOut(); else mountOut(HOST); });
    }
    if (!doc.__custWho) {   /* التقاط قبل ضغطة السطر/بطاقة الفرع: الشارة جوّاهن */
      doc.__custWho = true;
      doc.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-cust-who]'); if (!b) return; e.preventDefault(); e.stopPropagation(); openWho({ pid: b.getAttribute('data-cust-who') || '', branch: b.getAttribute('data-cust-br') || '' }); }, true);
    }
  }
  /* ➕ تسليم بلا مسح: دوّر على المنتج ⇐ الكمّية ⇐ مين ⇐ إيمتى بيرجع */
  function handOut() {
    if (!g.GMTModal || !HOST) { toast('الشاشة لسّا عم تتحمّل — جرّب بعد ثانية', 'warning'); return; }
    var adm = isAdm(), brs = []; try { brs = (g.GMTBranch && g.GMTBranch.list) ? g.GMTBranch.list('local') : []; } catch (_) {}
    var S = { br: myBranch() || (brs[0] && brs[0].key) || '', items: [], busy: false }, IN = 'width:100%;box-sizing:border-box;border:1.5px solid #d9dee7;border-radius:10px;padding:10px;font-family:inherit;font-size:14px;font-weight:700;background:#fff;color:#0f172a', LB = 'display:block;font-size:12px;font-weight:900;color:#475569;margin:10px 0 4px';
    if (adm && brs.length && !brs.some(function (b) { return b.key === S.br; })) S.br = brs[0].key;
    var qtyAt = function (p) { return Math.max(0, Number(p[S.br] != null ? p[S.br] : (p.quantities || p.qty || {})[S.br]) || 0); };
    var W = g.GMTModal.open({ id: 'gmt-handout', title: '➕ سلّم معدّات لحدا', size: 'md', body: '<div data-ho>' +
      '<label style="' + LB + '">لشو؟</label><select data-ho-kind style="' + IN + '"><option value="loan">🎥 إعارة (تصوير/استعمال) — بترجع</option><option value="consign">🤝 أمانة — ممكن تنباع</option><option value="maintenance">🔧 صيانة</option></select>' +
      (adm && brs.length ? '<label style="' + LB + '">من أيّ فرع طالعة؟</label><select data-ho-br style="' + IN + '">' + brs.map(function (b) { return '<option value="' + esc(b.key) + '"' + (b.key === S.br ? ' selected' : '') + '>' + esc(b.name) + '</option>'; }).join('') + '</select>' : '') +
      '<label style="' + LB + '">شو القطع؟</label><input data-ho-q type="search" placeholder="اكتب اسم المنتج أو الباركود" style="' + IN + '"><div data-ho-res></div><div data-ho-items></div>' +
      '<label style="' + LB + '">مع مين؟</label><input data-ho-name maxlength="80" placeholder="اسم الشخص" style="' + IN + '" list="gmt-ho-people"><datalist id="gmt-ho-people">' + ((LAST && LAST.people) || []).map(function (p) { return '<option value="' + esc(p.name) + '">'; }).join('') + '</datalist>' +
      '<label style="' + LB + '">هاتفه (اختياري)</label><input data-ho-phone type="tel" dir="ltr" style="' + IN + '">' +
      '<label style="' + LB + '">إيمتى بيرجّعها؟ (اختياري — بيذكّرك إذا تأخّر)</label><input data-ho-due type="date" min="' + today() + '" style="' + IN + '">' +
      '<label style="' + LB + '">ملاحظة (اختياري)</label><input data-ho-note maxlength="200" style="' + IN + '"><div data-ho-err style="color:#b91c1c;font-weight:800;font-size:12.5px;min-height:20px;margin-top:8px"></div>' +
      '<button type="button" data-ho-save style="' + BTN + 'width:100%;background:#D5001C;border-color:#D5001C;color:#fff;font-size:14.5px;padding:12px">سلّم — وبتطلع من المتاح للبيع</button></div>' });
    var q = function (s) { return W.body.querySelector(s); }, err = function (t) { q('[data-ho-err]').textContent = t || ''; };
    var norm = function (s) { return String(s || '').toLowerCase().replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي'); };
    var find = function () {
      var t = norm(q('[data-ho-q]').value).trim(), R = q('[data-ho-res]'); if (t.length < 2) { R.innerHTML = ''; return; }
      var ws = t.split(/\s+/), L = (HOST.products() || []).filter(function (p) { var h = norm([p.name, p.alt_names || p.altNames, p.barcode].join(' ')); return ws.every(function (w) { return h.indexOf(w) >= 0; }); }).sort(function (a, b) { return (qtyAt(b) > 0) - (qtyAt(a) > 0); }).slice(0, 8);
      R.innerHTML = L.length ? L.map(function (p) { var n = qtyAt(p); return '<button type="button" data-ho-pick="' + esc(p.id) + '"' + (n ? '' : ' disabled') + ' style="display:flex;width:100%;justify-content:space-between;gap:8px;text-align:right;border:1px solid #e5e7eb;background:' + (n ? '#fff' : '#f8fafc') + ';color:' + (n ? '#0f172a' : '#94a3b8') + ';border-radius:9px;padding:9px 10px;margin-top:5px;font-family:inherit;font-size:13px;font-weight:800;cursor:' + (n ? 'pointer' : 'default') + '"><span>' + esc(p.name) + '</span><span style="white-space:nowrap">' + (n ? 'موجود ' + n : 'ما في') + '</span></button>'; }).join('') : '<div style="color:#64748b;font-size:12.5px;font-weight:700;padding:8px 2px">ما لقينا منتج بهالاسم</div>';
    };
    var paint = function () { q('[data-ho-items]').innerHTML = S.items.map(function (x, i) { return '<div data-ho-item style="display:flex;gap:7px;align-items:center;background:#f8fafc;border-radius:10px;padding:8px 10px;margin-top:6px"><b style="flex:1;font-size:13px">' + esc(x.name) + '</b><input data-ho-n="' + i + '" type="number" inputmode="numeric" min="1" max="' + x.max + '" value="' + x.qty + '" aria-label="الكمّية" style="width:64px;border:1.5px solid #d9dee7;border-radius:9px;padding:7px;text-align:center;font-family:inherit;font-weight:900"><button type="button" data-ho-del="' + i + '" aria-label="شيل" style="' + BTN + 'padding:4px 10px">✕</button></div>'; }).join(''); };
    W.body.addEventListener('input', function (e) { if (e.target.matches('[data-ho-q]')) find(); if (e.target.matches('[data-ho-n]')) S.items[+e.target.getAttribute('data-ho-n')].qty = Math.floor(Number(e.target.value) || 0); });
    W.body.addEventListener('change', function (e) { if (e.target.matches('[data-ho-br]')) { S.br = e.target.value; S.items = []; paint(); find(); } });
    W.body.addEventListener('click', async function (e) {
      var b = e.target.closest && e.target.closest('button'); if (!b) return;
      if (b.hasAttribute('data-ho-pick')) { var id = b.getAttribute('data-ho-pick'), p = (HOST.products() || []).filter(function (x) { return String(x.id) === id; })[0]; if (p && !S.items.some(function (x) { return x.pid === id; })) S.items.push({ pid: id, name: p.name, barcode: p.barcode || '', qty: 1, max: qtyAt(p) }); q('[data-ho-q]').value = ''; q('[data-ho-res]').innerHTML = ''; err(''); paint(); return; }
      if (b.hasAttribute('data-ho-del')) { S.items.splice(+b.getAttribute('data-ho-del'), 1); paint(); return; }
      if (!b.hasAttribute('data-ho-save') || S.busy) return;
      var nm = q('[data-ho-name]').value.trim(), kind = q('[data-ho-kind]').value, over = S.items.filter(function (x) { return !(x.qty > 0) || x.qty > x.max; })[0];
      if (!S.items.length) return err('اختار قطعة وحدة عالأقلّ'); if (over) return err('«' + over.name + '»: الكمّية من 1 لـ' + over.max); if (!nm) return err('اكتب اسم الشخص'); if (!S.br) return err('اختار الفرع');
      S.busy = true; b.disabled = true; b.textContent = 'عم تنسجّل…'; err('');
      try {
        var r = await create({ kind: kind, holder_name: nm, holder_phone: q('[data-ho-phone]').value.trim(), branch_key: S.br, note: q('[data-ho-note]').value.trim(), due: q('[data-ho-due]').value || '', items: S.items });
        try { g.GMTAudit && GMTAudit.log({ action: 'custody_out', entity: 'gmt_custody', entityId: r.rec.id, entityName: nm, newValue: (r.rec.items || []).map(function (x) { return x.name + ' × ' + x.qty; }).join('، ') }); } catch (_) {}
        DIRTY = true; W.close(); toast(r.bad.length ? 'انسجّل ' + r.rec.no + ' بس في قطع ما طلعت: ' + r.bad.join(' · ') : '✅ ' + r.rec.no + ' — انسجّلت على ' + nm, r.bad.length ? 'warning' : 'ok'); changed();
      } catch (er) { S.busy = false; b.disabled = false; b.textContent = 'سلّم — وبتطلع من المتاح للبيع'; err('ما انحفظ: ' + er.message); }
    });
    return W;
  }

  g.GMTCustody = { paintOut: paintOut, outByBranch: outByBranch, badge: badge, prodHTML: prodHTML, openWho: openWho, outOf: outOf, mountOut: mountOut, handOut: handOut, lateCount: lateCount, kindOf: kindOf, dueOf: dueOf, isLate: isLate, KIND: KIND, create: create, giveBack: giveBack, sold: sold, list: list, summary: summary, summaryHTML: summaryHTML, fromBasket: fromBasket, openPanel: openPanel, _left: left };
})(window);
