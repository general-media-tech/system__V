/* (INV-B4 · INV-D01 + INV-D03 · seq A1147 «حطّ قيود على الدخول والخروج والكمّيات» · B1032 «بكبس عليه وبشوف تفاصيله من وين اجى وكم كمياته» · A1350)
   📜 حركة المنتج — مكوّن واحد لكلّ الصفحات (الجرد · لوحة الفحص · نقطة البيع …):
   ① الكمّية الآن بكلّ فرع (+ بالطريق) — كبسة على الفرع بتفلتر
   ② «من وين أجا»: شراء · نقل وارد/صادر · بيع · مرتجع · جرد/تسوية · تعديل يدوي بلا مستند — كبسة على النوع بتفلتر
   ③ كلّ حركة من سجلّ الكمّيات (stock_moves) بمين وإيمتى وقبل/بعد + زرّ «المستند» بيفتحه جوّا النافذة (فاتورة نقل/تسوية ببنودها · فاتورة بيع · فاتورة شراء)
   ④ تنبيه: الرقم الحالي بفرع ≠ آخر حركة إله ⇐ تغيّر بلا سجلّ
   ⑤ قبل ما يبلّش سجلّ الحركة (٢٨ ت٢): الحركات من المستندات نفسها (مطويّة)
   ⑥ ⬇️ Excel (CSV) · رجوع/Esc · قراءة فقط (ما بيغيّر شي)
   التصنيف نفس gmt_stock_move_kind بالقاعدة (الموازنة) — فاتورة التصفير (rebuild/count) = تسوية حتى لو انستلمت كنقل.
   GMTProdMoves.open(productId, { barcode, name }) */
(function (global) {
  'use strict';
  var doc = global.document;
  var BR = { haleb: 'حلب', homs: 'حمص', daraa: 'درعا', china: 'بالطريق — الصين', germany: 'بالطريق — ألمانيا', rebuild: 'تسوية', count: 'جرد' };
  var KINDS = [
    ['purchase', 'شراء', '#0369a1'], ['transfer_in', 'نقل وارد', '#7c3aed'], ['transfer_out', 'نقل صادر', '#7c3aed'],
    ['sales', 'بيع', '#15803d'], ['returns', 'مرتجع', '#b45309'], ['settle', 'جرد/تسوية', '#b45309'], ['manual', 'تعديل يدوي — بلا مستند', '#dc2626']];
  var STAT = { received: 'مستلمة', pending: 'بانتظار الاستلام', sent: 'مرسلة', shortage: 'فيها عجز', cancelled: 'ملغاة', arrived: 'واصلة', transit: 'بالطريق' };
  function stName(x) { return STAT[x] || x || ''; }
  function kName(k) { var f = KINDS.find(function (x) { return x[0] === k; }); return f ? f[1] : k; }
  function kColor(k) { var f = KINDS.find(function (x) { return x[0] === k; }); return f ? f[2] : '#475569'; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function n(v) { var x = Number(v); return isFinite(x) ? x : 0; }
  function fmt(v) { v = n(v) + 0; if (Math.abs(v) < 1e-9) v = 0; return (Math.round(v * 100) / 100).toLocaleString('en-US'); }
  function sg(v) { v = n(v); return v > 0 ? '+' + fmt(v) : v < 0 ? '−' + fmt(-v) : '0'; }
  function dt(s) { if (!s) return '—'; var d = new Date(s); if (isNaN(d)) return '—'; return d.getDate() + '/' + (d.getMonth() + 1) + '/' + d.getFullYear() + ' ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); }
  var UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i, TRF = /^TRF-/i;
  async function rest(path) {
    var M = (global.GMT_DB && GMT_DB.MAIN) || (global.GMTCreds && GMTCreds()) || {};
    if (!M.url || !M.key) throw new Error('إعدادات القاعدة ما انحمّلت');
    var r = await fetch(M.url + '/rest/v1/' + path, { headers: { apikey: M.key, Authorization: 'Bearer ' + M.key } });
    var t = await r.text(), j = null; try { j = t ? JSON.parse(t) : null; } catch (_) {}
    if (!r.ok) throw new Error((j && (j.message || j.hint)) || ('HTTP ' + r.status));
    return j;
  }
  function soft(p) { return rest(p).catch(function (e) { console.warn('[GMTProdMoves] ' + p.split('?')[0] + ': ' + e.message); return null; }); }

  /* نفس gmt_stock_move_kind (tools/sql/a1345_bal_b4.sql) */
  function kindOf(m, H) {
    var rt = m.ref_type || '', h = m.ref_id ? H[String(m.ref_id)] : null;
    if (rt === 'rebuild' || rt === 'count') return 'settle';
    if (h && (/^(rebuild|count)$/.test(h.from_branch || '') || /^(rebuild|count)$/.test(h.to_branch || ''))) return 'settle';
    if (m.reason === 'purchase') return 'purchase';
    if (m.reason === 'transfer_in') return 'transfer_in';
    if (m.reason === 'transfer_out') return 'transfer_out';
    if (/^(sale|store_order|admin_invoice)$/.test(m.reason || '')) return 'sales';
    if (m.reason === 'return') return 'returns';
    return 'manual';
  }

  var S = null;
  function brName(k) { return (S && S.brLbl[k]) || BR[k] || k; }

  async function load(id, o) {
    var pid = encodeURIComponent(String(id));
    var bc = String(o.barcode || '').trim();
    /* (INV-F04 · seq A1427) منتج انمدج فيه منتج تاني: حركات الرقم القديم (stock_moves إضافة فقط — ما بتنقل) بتنقرا معه */
    var mg = await soft('gmt_audit?action=eq.product_relink&new_value=eq.' + pid + '&select=entity_id&limit=50');
    var mids = [String(id)].concat((mg || []).map(function (x) { return String(x.entity_id || ''); }).filter(function (v) { return UUID.test(v); }));
    var mvq = mids.length > 1 ? 'item_id=in.(' + mids.map(encodeURIComponent).join(',') + ')' : 'item_id=eq.' + pid;
    var imOr = ['items_snapshot.cs.' + JSON.stringify([{ id: String(id) }])].concat(bc ? [bc, bc.toUpperCase(), bc.toLowerCase()].filter(function (v, i, a) { return a.indexOf(v) === i; }).map(function (v) { return 'items_snapshot.cs.' + JSON.stringify([{ barcode: v }]); }) : []);
    var R = await Promise.all([
      soft('products?id=eq.' + pid + '&select=*&limit=1'),
      soft('inv_columns?is_branch=eq.true&select=key_name,display_name,sort_order&order=sort_order.asc'),
      rest('stock_moves?' + mvq + '&select=id,item_id,created_at,branch_key,delta,qty_before,qty_after,reason,ref_type,ref_id,user_name,actor,note&order=created_at.desc&limit=1000'),
      soft('stock_moves?select=created_at&order=created_at.asc&limit=1'),
      soft('invoice_items?product_id=eq.' + pid + '&select=invoice_id,qty,unit_price,created_at,branch_key&order=created_at.desc&limit=300'),
      soft('stock_transfer_items?product_id=eq.' + pid + '&select=transfer_id,qty,created_at&order=created_at.desc&limit=300'),
      soft('import_log?or=(' + encodeURIComponent(imOr.join(',')) + ')&select=id,inv_number,inv_type,supplier,supplier_inv,inv_date,status,created_at,items_snapshot&order=created_at.desc&limit=100')
    ]);
    var p = (R[0] && R[0][0]) || {}, cols = R[1] || [], moves = R[2] || [];
    var brLbl = {}; cols.forEach(function (c) { brLbl[c.key_name] = c.display_name || c.key_name; });
    var keys = cols.map(function (c) { return c.key_name; }).concat(['china', 'germany']).filter(function (k, i, a) { return a.indexOf(k) === i; });
    var refs = {}; moves.forEach(function (m) { if (m.ref_id && (UUID.test(m.ref_id) || TRF.test(m.ref_id))) refs[m.ref_id] = 1; });
    (R[5] || []).forEach(function (x) { if (x.transfer_id) refs[x.transfer_id] = 1; });
    var ids = Object.keys(refs).filter(function (r) { return UUID.test(r); }), nums = Object.keys(refs).filter(function (r) { return TRF.test(r); });
    var H = {};
    if (ids.length || nums.length) {
      var q = [].concat(ids.length ? ['id.in.(' + ids.join(',') + ')'] : [], nums.length ? ['transfer_number.in.(' + nums.map(function (x) { return '"' + x + '"'; }).join(',') + ')'] : []);
      var hs = await soft('branch_stock_transfers?or=(' + encodeURIComponent(q.join(',')) + ')&select=id,transfer_number,from_branch,to_branch,from_branch_name,to_branch_name,status,created_at,created_by,received_at,received_by&limit=500');
      (hs || []).forEach(function (h) { H[String(h.id)] = h; if (h.transfer_number) H[h.transfer_number] = h; });
    }
    var cutoff = R[3] && R[3][0] ? R[3][0].created_at : null;
    moves.forEach(function (m) { m._k = kindOf(m, H); m._h = m.ref_id ? H[String(m.ref_id)] : null; });
    /* ما قبل سجلّ الحركة: من المستندات */
    var legacy = [], before = function (d) { return !cutoff || (d && d < cutoff); };
    (R[4] || []).forEach(function (it) { if (!before(it.created_at)) return; var q = n(it.qty); legacy.push({ at: it.created_at, k: q < 0 ? 'returns' : 'sales', d: -q, br: it.branch_key || '', doc: { t: 'invoice', id: it.invoice_id }, note: 'فاتورة #' + (it.invoice_id || '—') + ' · ' + fmt(it.unit_price) + '$' }); });
    (R[5] || []).forEach(function (it) {
      if (!before(it.created_at)) return; var h = H[String(it.transfer_id)] || {}; if (/cancel/i.test(h.status || '')) return;
      var st = /^(rebuild|count)$/.test(h.from_branch || '') || /^(rebuild|count)$/.test(h.to_branch || '');
      legacy.push({ at: it.created_at, k: st ? 'settle' : 'transfer_in', d: /^(rebuild|count)$/.test(h.to_branch || '') ? -n(it.qty) : n(it.qty), br: st ? (/^(rebuild|count)$/.test(h.to_branch || '') ? h.from_branch : h.to_branch) : (h.from_branch || '') + ' ⇐ ' + (h.to_branch || ''),
        doc: { t: 'transfer', id: it.transfer_id }, note: (h.transfer_number || 'فاتورة نقل') + ' · ' + brName(h.from_branch) + ' ⇐ ' + brName(h.to_branch) });
    });
    (R[6] || []).forEach(function (lg) {
      if (!before(lg.created_at) || /cancel/i.test(lg.status || '')) return;
      var snap = lg.items_snapshot; if (typeof snap === 'string') { try { snap = JSON.parse(snap); } catch (_) { snap = []; } }
      var hit = (Array.isArray(snap) ? snap : []).find(function (s) { return s && (s.id ? String(s.id) === String(id) : (bc && String(s.barcode || '').toLowerCase() === bc.toLowerCase())); });
      if (hit) legacy.push({ at: lg.created_at, k: 'purchase', d: n(hit.qty), br: '', doc: { t: 'purchase', id: lg.id, num: lg.inv_number }, note: 'شراء ' + (globalThis.GMTPoName?GMTPoName.of(lg):(lg.inv_number||'#'+lg.id)) });
    });
    legacy.sort(function (a, b) { return String(b.at).localeCompare(String(a.at)); });
    /* (SH-F52 · seq 2671 «كل فاتورة الها اسم المشتري ويمكن البحث والها رقم فريد») رقم الفاتورة واسم الزبون بسطر المبيع بدل المعرّف */
    var sids = {}; legacy.forEach(function (e) { if (e.doc && e.doc.t === 'invoice' && e.doc.id) sids[e.doc.id] = 1; }); moves.forEach(function (m) { if (m._k === 'sales' && m.ref_id && /^\d+$/.test(String(m.ref_id))) sids[m.ref_id] = 1; });
    var INV = {}, sl = Object.keys(sids);
    for (var i = 0; i < sl.length; i += 100) (await soft('invoices?id=in.(' + sl.slice(i, i + 100).map(encodeURIComponent).join(',') + ')&select=id,inv_number,customer_name') || []).forEach(function (v) { INV[String(v.id)] = v; });
    legacy.forEach(function (e) { var v = e.doc && e.doc.t === 'invoice' && INV[String(e.doc.id)]; if (v) e.note = e.note.replace('#' + e.doc.id, '#' + (v.inv_number || v.id) + (v.customer_name ? ' · ' + v.customer_name : '')); });
    return { id: String(id), inv: INV, p: p, name: o.name || p.name || '', bc: bc, keys: keys, brLbl: brLbl, moves: moves, H: H, cutoff: cutoff, legacy: legacy, br: '', k: '' };
  }

  function stockChips() {
    var p = S.p, tot = 0, has = {};
    S.moves.forEach(function (m) { has[m.branch_key] = 1; });
    var chips = S.keys.filter(function (k) { return n(p[k]) || has[k]; }).map(function (k) {
      var q = n(p[k]); if (!/^(china|germany)$/.test(k)) tot += q;
      return '<button type="button" data-pm-br="' + esc(k) + '" class="' + (S.br === k ? 'on' : '') + '">' + esc(brName(k)) + ': <b dir="ltr">' + fmt(q) + '</b></button>';
    });
    return '<button type="button" data-pm-br="" class="' + (S.br ? '' : 'on') + '">كلّ الفروع: <b dir="ltr">' + fmt(tot) + '</b></button>' + chips.join('');
  }
  function warnings() {
    var last = {}, out = [];
    S.moves.forEach(function (m) { if (String(m.item_id || S.id) === S.id && !(m.branch_key in last)) last[m.branch_key] = m; });   /* الأحدث أوّلاً · (A1427) حركات الرقم المدموج ما بتنقاس على رقم الباقي */
    Object.keys(last).forEach(function (k) {
      if (!(k in S.p)) return; var cur = n(S.p[k]), a = n(last[k].qty_after);
      if (Math.abs(cur - a) > 1e-9) out.push('⚠️ <b>' + esc(brName(k)) + '</b>: الرقم الحالي <b dir="ltr">' + fmt(cur) + '</b> غير آخر حركة مسجّلة (<b dir="ltr">' + fmt(a) + '</b> · ' + esc(dt(last[k].created_at)) + ') — تغيّر بلا سطر بالسجلّ');
    });
    var man = S.moves.filter(function (m) { return m._k === 'manual' && (!S.br || m.branch_key === S.br); });
    if (man.length) out.push('✋ ' + man.length + ' تعديل يدوي بلا مستند (صافي <b dir="ltr">' + sg(man.reduce(function (t, m) { return t + n(m.delta); }, 0)) + '</b>) — مين عدّلها مكتوب جنب كلّ وحدة');
    return out.map(function (x) { return '<div>' + x + '</div>'; }).join('');
  }
  function rows() { return S.moves.filter(function (m) { return (!S.br || m.branch_key === S.br) && (!S.k || m._k === S.k); }); }
  function summary() {
    var base = S.moves.filter(function (m) { return !S.br || m.branch_key === S.br; }), sum = {}, net = 0;
    base.forEach(function (m) { sum[m._k] = (sum[m._k] || 0) + n(m.delta); net += n(m.delta); });
    return '<button type="button" data-pm-k="" class="' + (S.k ? '' : 'on') + '">الكلّ · صافي <b dir="ltr">' + sg(net) + '</b></button>' +
      KINDS.filter(function (k) { return k[0] in sum; }).map(function (k) {
        return '<button type="button" data-pm-k="' + k[0] + '" class="' + (S.k === k[0] ? 'on' : '') + '" style="border-color:' + k[2] + '55"><span style="color:' + k[2] + '">' + esc(k[1]) + '</span> <b dir="ltr">' + sg(sum[k[0]]) + '</b></button>';
      }).join('');
  }
  function docBtn(i, d) { return d ? '<button type="button" data-pm-doc="' + i + '" class="pm-doc">📄 المستند</button>' : '<span class="pm-nodoc">بلا مستند</span>'; }
  function moveDoc(m) {
    if (m._h) return { t: 'transfer', id: m._h.id, num: m._h.transfer_number };
    if (m._k === 'sales' && m.ref_id && /^\d+$/.test(String(m.ref_id))) return { t: 'invoice', id: m.ref_id };
    if (m._k === 'purchase' && m.ref_id) return { t: 'purchase', id: m.ref_id };
    return null;
  }
  function list() {
    var R = rows(); S._docs = [];
    var h = R.map(function (m) {
      var d = moveDoc(m), i = S._docs.push(d) - 1, dl = n(m.delta), who = m.user_name || m.actor || '';
      var sv = m._k === 'sales' && m.ref_id && S.inv && S.inv[String(m.ref_id)];
      var ref = m._h ? (m._h.transfer_number || '') + ' · ' + brName(m._h.from_branch) + ' ⇐ ' + brName(m._h.to_branch) : sv ? 'فاتورة #' + (sv.inv_number || sv.id) + (sv.customer_name ? ' · ' + sv.customer_name : '') : (m.ref_id && !UUID.test(m.ref_id) ? m.ref_id : '');
      return '<div data-pm-row class="pm-row"><b class="pm-d" dir="ltr" style="color:' + (dl >= 0 ? '#15803d' : '#dc2626') + '">' + sg(dl) + '</b>' +
        '<div class="pm-m"><div><span style="color:' + kColor(m._k) + ';font-weight:900">' + esc(kName(m._k)) + '</span> · ' + esc(brName(m.branch_key)) + ' <span class="pm-s" dir="ltr">(' + fmt(m.qty_before) + ' ⇐ ' + fmt(m.qty_after) + ')</span></div>' +
        '<div class="pm-s">' + esc(dt(m.created_at)) + (who ? ' · ' + esc(who) : ' · <b style="color:#dc2626">مين؟ مو مسجّل</b>') + (ref ? ' · ' + esc(ref) : '') + (m.note ? ' · ' + esc(m.note) : '') + '</div></div>' + docBtn(i, d) + '</div>';
    }).join('');
    if (!h) h = '<div class="pm-empty">' + (S.moves.length ? 'ما في حركات بهالفلتر' : 'ما في حركات بسجلّ الكمّيات لهالمنتج') + '</div>';
    var L = S.legacy.filter(function (e) { return (!S.k || e.k === S.k); });
    if (L.length) {
      h += '<details data-pm-legacy class="pm-leg"><summary>📁 قبل ما يبلّش سجلّ الحركة' + (S.cutoff ? ' (قبل ' + esc(dt(S.cutoff).split(' ')[0]) + ')' : '') + ' — من المستندات (' + L.length + ')</summary>' +
        L.map(function (e) { var i = S._docs.push(e.doc) - 1; return '<div data-pm-lrow class="pm-row"><b class="pm-d" dir="ltr" style="color:' + (e.d >= 0 ? '#15803d' : '#dc2626') + '">' + sg(e.d) + '</b><div class="pm-m"><div><span style="color:' + kColor(e.k) + ';font-weight:900">' + esc(kName(e.k)) + '</span>' + (e.br ? ' · ' + esc(brName(e.br)) : '') + '</div><div class="pm-s">' + esc(dt(e.at)) + ' · ' + esc(e.note) + '</div></div>' + docBtn(i, e.doc) + '</div>'; }).join('') + '</details>';
    }
    return h;
  }
  function paint() {
    var b = doc.getElementById('movement-modal'); if (!b) return;
    b.querySelector('[data-pm-stock]').innerHTML = stockChips();
    var w = warnings(); var we = b.querySelector('[data-pm-warn]'); we.innerHTML = w; we.style.display = w ? 'block' : 'none';
    b.querySelector('[data-pm-sum]').innerHTML = summary();
    b.querySelector('[data-pm-list]').innerHTML = list();
    find();
  }
  /* (SH-F52 · المالك seq 2671 «خانة البحث … الفواتير السجل وكلشي») بحث بسطور الحركة — عرض بس · بأرقام عربية أو إنكليزية */
  function norm(v) { return String(v == null ? '' : v).toLowerCase().replace(/[٠-٩]/g, function (d) { return d.charCodeAt(0) - 0x660; }).replace(/[\u064b-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/\s+/g, ' ').trim(); }
  function find() {
    var b = doc.getElementById('movement-modal'); if (!b) return;
    var q = b.querySelector('[data-pm-q]'), R = [].slice.call(b.querySelectorAll('[data-pm-list] [data-pm-row], [data-pm-list] [data-pm-lrow]')), w = norm(q.value).split(' ').filter(Boolean), hits = 0;
    q.style.display = R.length >= 5 ? '' : 'none';
    R.forEach(function (r) { var t = norm(r.textContent), ok = w.every(function (x) { return t.indexOf(x) >= 0; }); r.style.display = ok ? '' : 'none'; if (ok) hits++; });
    var leg = b.querySelector('[data-pm-legacy]'); if (leg && w.length && leg.querySelector('[data-pm-lrow]:not([style*="none"])')) leg.open = true;
    var none = b.querySelector('[data-pm-none]'); if (none) none.remove();
    if (w.length && !hits) b.querySelector('[data-pm-list]').insertAdjacentHTML('beforeend', '<div class="pm-empty" data-pm-none>ما في حركة بهالبحث</div>');
  }
  /* (SH-F52) من فاتورة المبيع: «عرض الفاتورة» بصفحتها · «كلّ فواتير الزبون» (gmt-invnet.js) */
  function custInvoices(name) {
    var go = function () { if (global.GMTInvNet) global.GMTInvNet.openCustomer(name, { get: rest, z: 100050 }); };
    if (global.GMTInvNet) return go();
    var sc = doc.createElement('script'); sc.src = 'gmt-invnet.js?v=20261215b1565'; sc.onload = go; doc.head.appendChild(sc);
  }

  /* 📄 المستند جوّا النافذة */
  async function openDoc(d) {
    var b = doc.getElementById('movement-modal'), v = b.querySelector('[data-pm-docv]'), c = v.querySelector('[data-pm-docc]');
    v.style.display = 'flex'; c.innerHTML = '<div class="pm-empty">⏳ جارٍ فتح المستند…</div>';
    try {
      if (d.t === 'transfer') {
        var h = (await rest('branch_stock_transfers?id=eq.' + encodeURIComponent(d.id) + '&select=*&limit=1'))[0];
        if (!h) throw new Error('الفاتورة مو موجودة');
        var it = await rest('stock_transfer_items?transfer_id=eq.' + encodeURIComponent(d.id) + '&select=product_id,product_name,qty,requested_qty,waived_qty&order=product_name.asc&limit=1000') || [];
        var st = /^(rebuild|count)$/.test(h.from_branch || '') || /^(rebuild|count)$/.test(h.to_branch || '');
        c.innerHTML = '<div class="pm-dh"><b>' + (st ? 'فاتورة تسوية' : 'فاتورة نقل') + ' ' + esc(h.transfer_number || '') + '</b><div class="pm-s">' + esc(brName(h.from_branch)) + ' ⇐ ' + esc(brName(h.to_branch)) + ' · ' + esc(stName(h.status)) + '</div>' +
          '<div class="pm-s">انعملت ' + esc(dt(h.created_at)) + (h.created_by ? ' · ' + esc(h.created_by) : '') + (h.received_at ? ' · استلمها ' + esc(h.received_by || '') + ' ' + esc(dt(h.received_at)) : '') + '</div>' +
          (h.signature_url ? '<img src="' + esc(h.signature_url) + '" alt="التوقيع" style="max-width:160px;margin-top:6px;border:1px solid #e5e7eb;border-radius:8px">' : '') + (h.notes || h.note ? '<div class="pm-s">' + esc(h.notes || h.note) + '</div>' : '') + '</div>' +
          '<table class="pm-t"><tr><th>المنتج</th><th>الكمّية</th></tr>' + it.map(function (x) { return '<tr' + (String(x.product_id) === S.id ? ' class="me"' : '') + '><td>' + esc(x.product_name || '') + '</td><td dir="ltr">' + fmt(x.qty) + '</td></tr>'; }).join('') + '</table>' +
          (typeof global.openStockTransferDetail === 'function' ? '<button type="button" data-pm-inv="' + esc(h.id) + '" class="pm-doc" style="margin-top:8px">فتحها بالجرد ←</button>' : '');
      } else if (d.t === 'invoice') {
        var iv = (await rest('invoices?id=eq.' + encodeURIComponent(d.id) + '&select=id,inv_number,branch_name,customer_name,total,sale_type,cashier_name,created_at&limit=1'))[0];
        if (!iv) throw new Error('الفاتورة مو موجودة');
        var ii;
        try { ii = await rest('invoice_items?invoice_id=eq.' + encodeURIComponent(d.id) + '&select=product_id,product_name,qty,unit_price,serials&limit=500') || []; }
        catch (_) { ii = await rest('invoice_items?invoice_id=eq.' + encodeURIComponent(d.id) + '&select=product_id,product_name,qty,unit_price&limit=500') || []; } /* (WAR-D01c) fallback لقواعد قديمة بلا عمود serials. */
        function serialCodesOf(x) { var v = x && x.serials; if (typeof v === 'string') { try { v = JSON.parse(v); } catch (_) { v = []; } } return (Array.isArray(v) ? v : []).map(function (z) { return z && (z.code || z); }).filter(Boolean); }
        c.innerHTML = '<div class="pm-dh"><b>فاتورة بيع ' + esc(iv.inv_number || iv.id) + '</b><div class="pm-s">' + esc(iv.branch_name || '') + ' · ' + esc(iv.sale_type || '') + ' · ' + esc(dt(iv.created_at)) + (iv.cashier_name ? ' · ' + esc(iv.cashier_name) : '') + (iv.customer_name ? ' · الزبون ' + esc(iv.customer_name) : '') + '</div></div>' +
          '<table class="pm-t"><tr><th>المنتج</th><th>الكمّية</th><th>السعر</th></tr>' + ii.map(function (x) { var sn = serialCodesOf(x); return '<tr' + (String(x.product_id) === S.id ? ' class="me"' : '') + '><td>' + esc(x.product_name || '') + (sn.length ? '<div dir="ltr" style="font-size:10.5px;color:#475569;word-break:break-all;text-align:right">SN: ' + sn.map(esc).join(' · ') + '</div>' : '') + '</td><td dir="ltr">' + fmt(x.qty) + '</td><td dir="ltr">' + fmt(x.unit_price) + '$</td></tr>'; }).join('') + '</table><div class="pm-s" style="margin-top:6px">الإجمالي <b dir="ltr">' + fmt(iv.total) + '$</b></div>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px"><a class="pm-doc" data-pm-view target="_blank" rel="noopener" style="text-decoration:none" href="pos.html?view=' + encodeURIComponent(iv.id) + (iv.inv_number ? '&inv=' + encodeURIComponent(iv.inv_number) : '') + '">عرض الفاتورة ←</a>' +
          (iv.customer_name ? '<button type="button" class="pm-doc" data-pm-cust="' + esc(iv.customer_name) + '">👤 كلّ فواتير الزبون</button>' : '') + '</div>';
      } else if (d.t === 'purchase') {
        var lg = (await rest('import_log?id=eq.' + encodeURIComponent(d.id) + '&select=id,inv_number,inv_type,supplier,supplier_inv,inv_date,status,created_at,items_snapshot&limit=1'))[0];
        if (!lg) throw new Error('الفاتورة مو موجودة');
        var sn = lg.items_snapshot; if (typeof sn === 'string') { try { sn = JSON.parse(sn); } catch (_) { sn = []; } }
        c.innerHTML = '<div class="pm-dh"><b>فاتورة شراء ' + esc((globalThis.GMTPoName?GMTPoName.of(lg):(lg.inv_number||'—'))) + '</b><div class="pm-s">' + esc(lg.supplier || '') + ' · ' + esc(stName(lg.status)) + ' · ' + esc(dt(lg.created_at)) + '</div></div>' +
          '<table class="pm-t"><tr><th>المنتج</th><th>الكمّية</th></tr>' + (Array.isArray(sn) ? sn : []).map(function (x) { return '<tr' + (String(x.id || '') === S.id ? ' class="me"' : '') + '><td>' + esc(x.name || x.barcode || '') + '</td><td dir="ltr">' + fmt(x.qty) + '</td></tr>'; }).join('') + '</table>' +
          '<a class="pm-doc" style="display:inline-block;margin-top:8px;text-decoration:none" href="purchase.html?open=' + encodeURIComponent(lg.id) + '">فتحها بالمشتريات ←</a>';
      }
    } catch (e) { c.innerHTML = '<div class="pm-empty" style="color:#b91c1c">تعذّر فتح المستند: ' + esc(e.message) + '</div>'; }
  }

  function csv() {
    var L = [['التاريخ', 'الفرع', 'النوع', 'الحركة', 'قبل', 'بعد', 'مين', 'المستند', 'ملاحظة']];
    rows().forEach(function (m) { L.push([dt(m.created_at), brName(m.branch_key), kName(m._k), n(m.delta), n(m.qty_before), n(m.qty_after), m.user_name || m.actor || '', m._h ? m._h.transfer_number || '' : (m.ref_id || ''), m.note || '']); });
    var txt = '﻿' + L.map(function (r) { return r.map(function (x) { x = String(x == null ? '' : x); return /[",\n]/.test(x) ? '"' + x.replace(/"/g, '""') + '"' : x; }).join(','); }).join('\n');
    var b = doc.getElementById('movement-modal'); if (b) b._lastCsv = txt;
    try { var a = doc.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'text/csv;charset=utf-8' })); a.download = 'حركة_' + (S.name || S.id).replace(/[\\/:*?"<>|]/g, '_').slice(0, 40) + '.csv'; doc.body.appendChild(a); a.click(); setTimeout(function () { a.remove(); }, 500); } catch (_) {}
  }

  function close() { var b = doc.getElementById('movement-modal'); if (b) b.remove(); doc.removeEventListener('keydown', onKey, true); }
  function onKey(e) {
    if (e.key !== 'Escape' || doc.querySelector('.gin-ov')) return; var b = doc.getElementById('movement-modal'); if (!b) return;   /* نافذة فواتير الزبون فوقنا ⇒ Esc إلها */
    var v = b.querySelector('[data-pm-docv]'); e.stopPropagation();
    if (v && getComputedStyle(v).display !== 'none') v.style.display = 'none'; else close();   /* كانت أوّل Esc ما بتعمل شي (style.display فاضي قبل ما ينفتح مستند) */
  }
  var CSS = '#movement-modal{position:fixed;inset:0;z-index:9600;background:rgba(15,23,42,.55);display:flex;align-items:center;justify-content:center;padding:10px;direction:rtl;font-family:inherit}' +
    '#movement-modal .pm-box{background:#fff;border-radius:16px;width:100%;max-width:700px;max-height:94vh;display:flex;flex-direction:column;overflow:hidden;position:relative;box-shadow:0 20px 50px rgba(0,0,0,.3)}' +
    '#movement-modal .pm-hd{display:flex;gap:8px;align-items:center;padding:10px 12px;border-bottom:1px solid #eee}' +
    '#movement-modal .pm-hd button,#movement-modal .pm-doc{border:1px solid #e2e8f0;background:#f8fafc;border-radius:9px;padding:6px 10px;font-weight:800;font-size:12px;cursor:pointer;color:#0f172a;font-family:inherit}' +
    '#movement-modal .pm-bd{overflow:auto;padding:10px 12px}' +
    '#movement-modal .pm-chips{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px}' +
    '#movement-modal .pm-chips button{border:1px solid #e2e8f0;background:#fff;border-radius:999px;padding:5px 10px;font-size:12px;font-weight:700;cursor:pointer;font-family:inherit}' +
    '#movement-modal .pm-chips button.on{background:#0f172a;color:#fff;border-color:#0f172a}#movement-modal .pm-chips button.on span{color:#fff!important}' +
    '#movement-modal [data-pm-warn]{background:#fff7ed;border:1px solid #fed7aa;border-radius:10px;padding:8px 10px;font-size:12px;line-height:1.8;margin-bottom:8px;color:#7c2d12}' +
    '#movement-modal .pm-row{display:flex;gap:8px;align-items:center;padding:7px 2px;border-bottom:1px solid #f1f5f9;font-size:12px}' +
    '#movement-modal .pm-d{min-width:48px;font-size:14px}#movement-modal .pm-m{flex:1;min-width:0}#movement-modal .pm-s{color:#64748b;font-size:11px}' +
    '#movement-modal .pm-nodoc{font-size:10.5px;color:#dc2626;font-weight:800;white-space:nowrap}#movement-modal .pm-empty{text-align:center;color:#64748b;padding:24px;font-weight:700}' +
    '#movement-modal .pm-leg{margin-top:10px;border:1px dashed #cbd5e1;border-radius:10px;padding:6px 8px}#movement-modal .pm-leg summary{cursor:pointer;font-weight:900;font-size:12px}' +
    '#movement-modal [data-pm-docv]{position:absolute;inset:0;background:#fff;display:none;flex-direction:column}' +
    '#movement-modal .pm-t{width:100%;border-collapse:collapse;font-size:12px;margin-top:8px}#movement-modal .pm-t th,#movement-modal .pm-t td{border-bottom:1px solid #f1f5f9;padding:5px;text-align:right}#movement-modal .pm-t tr.me td{background:#fef9c3;font-weight:900}' +
    '#movement-modal .pm-dh{line-height:1.8}' +
    '@media(max-width:600px){#movement-modal{padding:0;align-items:flex-end}#movement-modal .pm-box{border-radius:16px 16px 0 0;max-height:96vh}}';

  async function open(id, o) {
    o = o || {}; if (!id) return;
    close();
    if (!doc.getElementById('gmt-pm-css')) { var st = doc.createElement('style'); st.id = 'gmt-pm-css'; st.textContent = CSS; doc.head.appendChild(st); }
    var b = doc.createElement('div'); b.id = 'movement-modal'; b.setAttribute('data-gmt-modal', 'حركة المنتج');
    b.innerHTML = '<div class="pm-box"><div class="pm-hd"><button type="button" data-pm-x>→ رجوع</button><div style="display:flex;align-items:center;gap:8px;flex:1;min-width:0"><img data-pm-img width="48" height="48" style="display:none;object-fit:cover;border-radius:8px;flex:none" alt=""><div style="flex:1;min-width:0"><div style="font-weight:900">📜 حركة المنتج</div><div class="pm-s" data-pm-name style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(o.name || '') + '</div></div></div><button type="button" data-pm-csv>⬇️ Excel</button></div>' +
      '<div class="pm-bd"><div class="pm-s" style="margin-bottom:4px">الكمّية الآن — كبسة على الفرع بتفلتر:</div><div class="pm-chips" data-pm-stock></div><div data-pm-warn style="display:none"></div>' +
      '<div class="pm-s" style="margin-bottom:4px">من وين أجا ولوين راح — كبسة على النوع بتفلتر:</div><div class="pm-chips" data-pm-sum></div><input type="search" data-pm-q autocomplete="off" placeholder="ابحث بالحركة: رقم الفاتورة · الفرع · مين · التاريخ" aria-label="ابحث بحركة المنتج" style="display:none;width:100%;box-sizing:border-box;min-height:44px;margin:6px 0;border:1.5px solid #cbd5e1;border-radius:12px;padding:8px 14px;font:inherit;font-size:16px;font-weight:700"><div data-pm-list><div class="pm-empty">⏳ جارٍ تجميع حركة المنتج…</div></div></div>' +
      '<div data-pm-docv><div class="pm-hd"><button type="button" data-pm-docx>→ رجوع للحركة</button><b>📄 المستند</b></div><div class="pm-bd" data-pm-docc></div></div></div>';
    doc.body.appendChild(b);
    rest('products?id=eq.' + encodeURIComponent(id) + '&select=image_url&limit=1').then(function (rows) {
      var product = Array.isArray(rows) ? rows[0] : (rows && Array.isArray(rows.data) ? rows.data[0] : null);
      var image = product && product.image_url, img = b.querySelector('[data-pm-img]');
      if (image && img && doc.getElementById('movement-modal') === b) { img.src = image; img.style.display = 'block'; }
    }).catch(function () {});
    doc.addEventListener('keydown', onKey, true);
    var qT = 0; b.addEventListener('input', function (e) { if (e.target.hasAttribute && e.target.hasAttribute('data-pm-q')) { clearTimeout(qT); qT = setTimeout(find, 90); } });
    b.addEventListener('click', function (e) {
      if (e.target === b) return close();
      var t = e.target.closest('button,[data-pm-inv]'); if (!t) return;
      if (t.hasAttribute('data-pm-x')) return close();
      if (t.hasAttribute('data-pm-docx')) { b.querySelector('[data-pm-docv]').style.display = 'none'; return; }
      if (t.hasAttribute('data-pm-csv')) { if (S) csv(); return; }
      if (t.hasAttribute('data-pm-cust')) { custInvoices(t.getAttribute('data-pm-cust')); return; }
      if (t.hasAttribute('data-pm-inv')) { var tid = t.getAttribute('data-pm-inv'); close(); openInInventory(tid); return; }
      if (!S) return;
      if (t.hasAttribute('data-pm-br')) { S.br = t.getAttribute('data-pm-br'); return paint(); }
      if (t.hasAttribute('data-pm-k')) { S.k = t.getAttribute('data-pm-k'); return paint(); }
      if (t.hasAttribute('data-pm-doc')) { var d = S._docs[Number(t.getAttribute('data-pm-doc'))]; if (d) openDoc(d); }
    });
    try {
      S = await load(id, o);
      if (!doc.getElementById('movement-modal')) return;
      b.querySelector('[data-pm-name]').textContent = (S.name || '') + (S.bc ? ' · ' + S.bc : '');
      paint();
    } catch (e) {
      var l = b.querySelector('[data-pm-list]'); if (l) l.innerHTML = '<div class="pm-empty" style="color:#b91c1c">تعذّر تحميل الحركة: ' + esc(e.message) + ' — جرّب كمان مرّة</div>';
    }
  }
  /* «فتحها بالجرد»: openStockTransferDetail بتجيب الفاتورة من القاعدة إذا القائمة لسّا ما انحمّلت (seq A1350) */
  async function openInInventory(tid) {
    try { await global.openStockTransferDetail(tid); } catch (e) { try { (global.showToast || global.alert)('تعذّر فتح الفاتورة: ' + e.message, 'error'); } catch (_) {} }
  }
  global.GMTProdMoves = { open: open, close: close, _kindOf: kindOf };
})(window);
