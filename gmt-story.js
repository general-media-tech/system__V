/* gmt-story.js — «القصّة من أوّلها لآخرها» (SH-F69 · المالك seq 2710 «سجل موحد للشركة … تاريخ أي قطعة أو مبلغ أو طلبية من البداية للنهاية»)
   سجلّ موحّد للقراءة: بيلمّ الآثار الموجودة (الشراء · دفعاته · الوصول · الاستلام · النقل · البيع · التحصيل · العمولة · الكفالة · المرتجع · تعديل السعر والكمّية) ويرتّبها بالوقت.
   ما في جدول جديد ولا كتابة: كلّ حدث بضلّ بدفتره الأصلي (مصدر واحد)، وهون بينقرا بس. للأدمن بس (فيه كلفة وزباين) — اللي بينادي بيفحص الصلاحية.
   GMTStory.tell(سؤال, {get, h, products}) ⇒ html | null */
(function (G) {
  'use strict';
  function num(v) { var x = Number(v); return isFinite(x) ? x : 0; }
  function r2(v) { return Math.round((num(v) + 1e-9) * 100) / 100; }
  function arr(v) { if (typeof v === 'string') { try { v = JSON.parse(v); } catch (_) { return []; } } return Array.isArray(v) ? v : []; }
  function lat(s) { return String(s == null ? '' : s).replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); }); }
  function norm(s) { return lat(s).toLowerCase().replace(/[\u064B-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[؟?!.،,«»"]+/g, ' ').replace(/\s+/g, ' ').trim(); }
  var E = encodeURIComponent;
  function q(v) { return E('"' + String(v).replace(/["\\(),]/g, '') + '"'); }
  function inL(L) { return 'in.(' + L.map(q).join(',') + ')'; }

  /* ══ ① شو المطلوب؟ ══ */
  var ASK = /(^| )(قصه|قصت|قصته|قصتها|رحله|سيره|تاريخ|احكيلي عن|خبرني عن|شو صار ب|شو صار مع|من البدايه للنهايه|من اولها لاخرها|من اوله لاخره)( |$)/;
  function target(text) {
    var t = lat(text), n = norm(text); if (!ASK.test(n) && !/شو صار (ب|مع )/.test(n)) return null; if (/^(كيف|شلون|ليش)( |$)/.test(n) || /تاريخ (اليوم|الاستحقاق|الميلاد)/.test(n)) return null;
    var m = /\b((?:PO|EU|CN|IMP|TR|DE)-\d{4}-\d{2,6})\b/i.exec(t); if (m) return { k: 'purchase', v: m[1].toUpperCase() };
    m = /(\d{1,3} \d{1,2}-\d{1,2}-\d{4}#\d+)/.exec(t); if (m) return { k: 'invoice', v: m[1] };
    m = /(\d{1,2}-\d{1,2}-\d{4}#\d+)/.exec(t); if (m) return { k: 'order', v: m[1] };
    if (/(اوردر|طلبيه|طلب|شحنه)( |$)/.test(n)) { m = /(?:SAT)?\d{5,}/i.exec(t); if (m) return { k: 'order', v: m[0] }; }
    var rest = n.replace(/(من )?(ال)?بدايه (لل|الي ال|ل)نهايه|من اوله?ا? لا?اخره?ا?/g, ' ').replace(/شو صار (ب|مع )/, ' ').replace(ASK, ' ').replace(/(^| )(شو|هي|هو|لي|يا|عقل|عطيني|اعطيني|هات|من|لحد|هلق|كامله|كامل|القطعه|قطعه|المنتج|منتج|سيريال|ايمي|رقم|كل|عن)(?= |$)/g, ' ').replace(/\s+/g, ' ').trim();
    if (!rest || rest.length < 2 || /^(ال)?(اوردر|طلبيه|طلب)( |$)/.test(rest)) return null; var one = rest.replace(/ /g, '');   /* «شو صار بطلب أحمد» أوردر مو منتج */
    if (/^[a-z0-9-]{8,}$/i.test(one) && /\d{4}/.test(one)) return { k: 'serial', v: one.toUpperCase(), name: rest };
    return { k: 'product', v: rest };
  }

  /* ══ ② بناء القصّة (صافٍ) ══ حدث = { at, t, s, m } */
  function ev(at, t, s, m) { return at ? { at: String(at), t: t, s: s || '', m: m == null ? null : r2(m) } : null; }
  function order(L) { return L.filter(Boolean).sort(function (a, b) { return +new Date(a.at) - +new Date(b.at); }); }
  function itemOf(imp, ids) { return arr(imp.items_snapshot).filter(function (x) { return ids.indexOf(String(x.id || x.product_id)) >= 0; }); }
  function unitCost(x) { return num(x.landed_cost) || num(x.unit_price); }
  var ORD = { pending: 'جديد', prepared: 'مجهّز', shipped: 'مشحون', delivered: 'وصل للزبون', completed: 'مكتمل', returned: 'مرتجع' };
  function product(D, p, br) {
    var id = String(p.id), B = function (k) { return br[k] || k || '—'; }, L = [], bought = 0, sold = 0, rev = 0, cost = 0, noCost = 0;
    (D.imports || []).forEach(function (x) { var it = itemOf(x, [id]); if (!it.length) return; var n = it.reduce(function (s, y) { return s + num(y.qty); }, 0), u = unitCost(it[0]); if (/cancel/i.test(x.status || '')) return;
      L.push(ev(x.inv_date || x.created_at, 'اشترينا ' + n + ' قطعة من ' + (x.supplier || 'مورّد مو مكتوب'), x.inv_number + (u ? ' · سعر القطعة ' + r2(u) + ' ' + (num(it[0].landed_cost) ? 'USD' : x.currency || 'USD') : '')));
      if (x.status === 'arrived') { bought += n; L.push(ev(x.arrived_at, 'وصلت ' + (x.dest_branch ? 'على ' + B(x.dest_branch) : ''), x.inv_number)); } });
    (D.titems || []).forEach(function (x) { var t = (D.transfers || []).filter(function (y) { return y.id === x.transfer_id; })[0]; if (!t || t.status !== 'received' || t.from_branch === 'rebuild' || t.to_branch === 'rebuild') return; L.push(ev(t.received_at || t.created_at, 'انتقلت ' + num(x.qty) + ' من ' + (t.from_branch_name || B(t.from_branch)) + ' إلى ' + (t.to_branch_name || B(t.to_branch)), t.transfer_number)); });
    (D.items || []).forEach(function (x) { var i = (D.invoices || []).filter(function (y) { return y.id === x.invoice_id; })[0]; if (!i || /^\[تدريب\]/.test(i.customer_name || '')) return; var n = Math.abs(num(x.qty)), c = num(x.cost_price) || num(p.cost_price), v = Math.abs(num(x.total)), k = i.is_refund ? -1 : 1; sold += k * n; rev += k * v; if (c) cost += k * c * n; else noCost += k * v;
      L.push(ev(i.created_at, (i.is_refund ? 'رجع ' : 'انباع ') + n + ' من ' + (i.branch_name || B(i.branch_key)), [i.inv_number, i.cashier_name && 'البائع ' + i.cashier_name, i.customer_name && 'الزبون ' + i.customer_name, num(i.remaining_amount) > 0 && 'باقي عليه $' + r2(i.remaining_amount), c && !i.is_refund && 'ربح $' + r2(v - c * n)].filter(Boolean).join(' · '), k * v)); });
    (D.orders || []).forEach(function (o) { if (o.is_deleted) return; L.push(ev(o.shipped_at || o.created_at, 'أوردر ' + (ORD[o.status] || o.status) + ' للزبون ' + (o.name || '—'), [o.serial_code, o.shipping_company, o.tracking_number].filter(Boolean).join(' · '))); });
    (D.moves || []).forEach(function (x) { if (!/adjust|correction|count|rebuild|stocktake/i.test(x.reason || '') || !num(x.delta) || /^(china|germany)$/.test(x.branch_key)) return;   /* خانات «بالطريق» حساب داخلي مو تعديل */ L.push(ev(x.created_at, 'تعديل كمّية ' + B(x.branch_key) + ': ' + (num(x.delta) > 0 ? '+' : '') + num(x.delta), [/^(postgres|authenticator|anon|service_role)$/.test(x.user_name || x.actor || '') ? 'النظام' : x.user_name || x.actor, x.note].filter(Boolean).join(' · '))); });
    (D.warranties || []).forEach(function (w) { L.push(ev(w.purchase_date || w.created_at, 'كفالة للزبون ' + (w.customer_name || '—'), (w.short_id || '') + (w.expiry_date ? ' · لغاية ' + String(w.expiry_date).slice(0, 10) : ''))); });
    (D.audit || []).forEach(function (a) { L.push(ev(a.at, 'تغيّر السعر' + (a.old_value ? ' من ' + a.old_value : '') + ' إلى ' + a.new_value, a.actor)); });
    return { L: order(L), sum: { bought: bought, sold: sold, rev: r2(rev), profit: r2(rev - noCost - cost), noCost: r2(noCost) } };
  }
  function invoice(D) {
    var i = D.invoice, L = [ev(i.created_at, (i.is_refund ? 'مرتجع' : 'بيع') + ' من ' + (i.branch_name || i.branch_key || '—'), [i.cashier_name && 'البائع ' + i.cashier_name, i.customer_name && 'الزبون ' + i.customer_name].filter(Boolean).join(' · '), i.total)], cost = 0, miss = 0;
    (D.items || []).forEach(function (x) { L.push(ev(i.created_at, Math.abs(num(x.qty)) + ' × ' + (x.product_name || '—'), 'بـ$' + r2(x.total))); if (num(x.cost_price)) cost += num(x.cost_price) * Math.abs(num(x.qty)); else miss++; });
    (D.moneys || []).forEach(function (m) { if (/^(cancel|reject)/.test(m.status || '')) return; L.push(ev(m.created_at, m.type === 'collection' ? 'تحصيل دفعة' + (m.status === 'pending' ? ' (ناطرة استلام الإدارة)' : '') : 'حركة صندوق', [m.method, m.note].filter(Boolean).join(' · ').slice(0, 120), m.amount)); });
    (D.comm || []).forEach(function (c) { L.push(ev(c.created_at, 'عمولة ' + (c.cashier_name || 'الموظّف'), c.zeroed ? 'تصفّرت' : c.paid ? 'انقبضت' : c.approved ? 'معتمدة وما انقبضت' : 'ناطرة موافقة', c.amount)); });
    (D.refunds || []).forEach(function (r) { L.push(ev(r.created_at, 'رجع منها', r.inv_number, -Math.abs(num(r.total)))); });
    (D.warranties || []).forEach(function (w) { L.push(ev(w.created_at || w.purchase_date, 'كفالة ' + (w.product_name || ''), (w.short_id || '') + (w.expiry_date ? ' · لغاية ' + String(w.expiry_date).slice(0, 10) : ''))); });
    return { L: order(L), sum: { total: r2(i.total), left: r2(i.remaining_amount), profit: miss ? null : r2(num(i.total) - cost) } };
  }
  function orderStory(D) {
    var o = D.order, c = o.collect_amount == null || o.collect_amount === '' ? num(o.price) : num(o.collect_amount), L = [ev(o.created_at, 'انكتب الأوردر' + (o.branch ? ' · ' + o.branch : ''), [o.entered_by && 'كتبه ' + o.entered_by, 'الزبون ' + (o.name || '—'), o.product].filter(Boolean).join(' · '), o.price),
      ev(o.prepared_at, 'تجهّز', o.prepared_by), ev(o.shipped_at, 'انشحن مع ' + (o.shipping_company || '—'), [o.ship_from_office, o.tracking_number].filter(Boolean).join(' · ')), ev(o.delivered_at, 'استلمه الزبون', o.shipping_company), ev(o.returned_at, 'رجع', ''),
      ev(o.transfer_at, o.transfer_state === 'received' ? 'وصلت حوالته' : 'انطلبت حوالته من الشركة', '', c)];
    var end = o.status === 'returned' ? 'مرتجع' : c <= 0 ? 'مدفوع مسبقاً، ما في شي للتحصيل' : o.status === 'completed' && o.transfer_state !== 'asked' ? 'مكتمل ومحصّل' : o.status === 'completed' || o.status === 'delivered' ? 'وصل، والتحصيل ($' + r2(c) + ') لسّا ناطر' : (ORD[o.status] || o.status);
    return { L: order(L), end: end };
  }
  function purchase(D, br) {
    var x = D.imp, I = arr(x.items_snapshot), L = [ev(x.inv_date || x.created_at, 'اشترينا من ' + (x.supplier || 'مورّد مو مكتوب'), I.length + ' بند · ' + I.reduce(function (s, y) { return s + num(y.qty); }, 0) + ' قطعة', x.total_amount)], paid = 0;
    (D.pays || []).forEach(function (p) { if (p.voided) return; paid += num(p.usd); L.push(ev(p.paid_at || p.created_at, 'دفعنا', [p.method, p.paid_by].filter(Boolean).join(' · '), p.usd)); });
    (D.ships || []).forEach(function (s) { L.push(ev(s.created_at, 'انشحنت' + (s.carrier ? ' مع ' + s.carrier : ''), s.ref)); L.push(ev(s.arrived_at, 'وصلت الشحنة', s.ref)); });
    if (x.status === 'arrived') L.push(ev(x.arrived_at, 'وصلت' + (x.dest_branch ? ' على ' + (br[x.dest_branch] || x.dest_branch) : ''), ''));
    var g = {}; (D.receipts || []).forEach(function (r) { var k = String(r.created_at).slice(0, 10) + '|' + r.branch_key; g[k] = g[k] || { at: r.created_at, b: r.branch_key, q: 0 }; g[k].q += num(r.qty); }); Object.keys(g).forEach(function (k) { L.push(ev(g[k].at, 'دخل المخزون ' + g[k].q + ' قطعة', br[g[k].b] || g[k].b)); });
    /* نفس قاعدة gmt-popay (summary): بلا سطور دفعات ⇒ المكتوب على الفاتورة، وفاضي = مدفوعة كاملة */
    if (!(D.pays || []).some(function (p) { return !p.voided; })) paid = x.cash_payment == null || x.cash_payment === '' ? num(x.total_amount) : num(x.cash_payment);
    (D.costs || []).forEach(function (c) { if (!c.voided) L.push(ev(c.created_at, 'جمارك أو شحن', String(c.title || '').split('—')[0].trim(), c.amount)); });
    return { L: order(L), sum: { total: r2(x.total_amount), paid: r2(paid), usd: String(x.currency || 'USD').toUpperCase() === 'USD', status: x.status } };
  }
  function serial(s, br) {
    var L = [ev(s.purchased_at || s.created_at, s.purchased_at ? 'اشتريناها' : 'انسجّل رقمها', [s.purchase_ref, num(s.purchase_cost) && 'كلفتها $' + r2(s.purchase_cost)].filter(Boolean).join(' · '))];
    arr(s.history).forEach(function (h) { L.push(ev(h.at || h.date || h.ts, h.t || h.action || h.event || h.status || 'حركة', [h.by, h.note, br[h.branch] || h.branch].filter(Boolean).join(' · '))); });
    L.push(ev(s.sold_at, 'انباعت' + (s.customer_name ? ' للزبون ' + s.customer_name : ''), s.sale_inv_number)); return { L: order(L), end: s.status === 'sold' ? 'مباعة' : s.status === 'void' ? 'ملغاة' : 'عنّا' + (s.branch_key ? ' · ' + (br[s.branch_key] || s.branch_key) : '') };
  }

  /* ══ ③ التحميل والعرض ══ */
  function soft(p, miss, what) { return p.then(function (r) { if (!Array.isArray(r)) { miss.push(what); return []; } return r; }, function () { miss.push(what); return []; }); }
  function show(title, S, foot, o, miss) {
    var h = o.h, max = 25, L = S.L, cut = L.length > max ? L.slice(0, 5).concat([null], L.slice(-(max - 5))) : L;
    return '🧾 <b>' + title + '</b>' + (cut.length ? cut.map(function (e) { if (!e) return '<br>… ' + (L.length - max) + ' حدث بالنصّ …'; return '<br>• <span dir="ltr" style="color:#526077">' + h(new Date(e.at).toLocaleDateString('en-GB')) + '</span> <b>' + h(e.t) + '</b>' + (e.m != null ? ' <span dir="ltr">' + (e.m < 0 ? '-' : '') + '$' + Math.abs(e.m).toFixed(2) + '</span>' : '') + (e.s ? '<br><span style="font-size:12px;color:#526077">' + h(e.s) + '</span>' : ''); }).join('') : '<br>ما في أحداث مسجّلة.') +
      (foot ? '<br><br>' + foot : '') + (miss.length ? '<br>⚠️ ما قدرت أقرا: ' + h(miss.join(' · ')) + ' ⇐ القصّة ناقصة، جرّب كمان مرّة.' : '') + '<br><span style="font-size:11px;color:#526077">⚡ من دفاتر النظام نفسها مرتّبة بالوقت — بلا استهلاك رصيد</span>';
  }
  async function war(o, path) { var W = G.GMT_DB && G.GMT_DB.WARRANTY; if (!W || !W.url) return []; var r = await fetch(W.url + '/rest/v1/' + path, { headers: { apikey: W.key, Authorization: 'Bearer ' + W.key } }); if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }
  async function tell(text, o) {
    var T = target(text); if (!T) return null; var get = o.get, h = o.h, miss = [], one = async function (p) { var r = await get(p); return Array.isArray(r) ? r[0] || null : undefined; };
    var br = {}; (await soft(get('inv_columns?select=key_name,display_name&order=sort_order.asc'), miss, 'أسماء الفروع')).forEach(function (c) { br[c.key_name] = c.display_name || c.key_name; });
    if (T.k === 'purchase') {
      var x = await one('import_log?inv_number=eq.' + E(T.v) + '&select=*&order=id.asc'); if (x === undefined) return null; if (!x) return '🧾 ما لقيت فاتورة شراء رقمها <b>' + h(T.v) + '</b>.';
      var R = await Promise.all([soft(get('gmt_po_payments?purchase_id=eq.' + x.id + '&select=*&order=created_at.asc'), miss, 'الدفعات'), soft(get('gmt_po_shipments?invoice_ids=ov.%7B' + x.id + '%7D&select=ref,carrier,status,created_at,arrived_at&order=created_at.asc'), miss, 'الشحنات'), soft(get('stock_receipts?import_id=eq.' + x.id + '&select=qty,branch_key,created_at&order=id.asc'), miss, 'الاستلام'), soft(get('gmt_expenses?note=like.*' + E('[PO:' + x.id + ':c:') + '*&select=title,amount,created_at,voided&order=created_at.asc'), miss, 'الجمارك والشحن')]);
      var P = purchase({ imp: x, pays: R[0], ships: R[1], receipts: R[2], costs: R[3] }, br), s = P.sum; return show('قصّة فاتورة الشراء ' + h(x.inv_number), P, 'المدفوع: <b dir="ltr">$' + s.paid.toFixed(2) + '</b>' + (s.usd ? ' من <b dir="ltr">$' + s.total.toFixed(2) + '</b>' : ''), o, miss);
    }
    if (T.k === 'invoice') {
      var i = await one('invoices?inv_number=eq.' + E(T.v) + '&select=*&order=id.asc'); if (i === undefined) return null; if (!i) return '🧾 ما لقيت فاتورة رقمها <b>' + h(T.v) + '</b>.'; var ie = E(i.id);
      var V = await Promise.all([soft(get('invoice_items?invoice_id=eq.' + ie + '&select=product_name,qty,total,cost_price&order=id.asc'), miss, 'البنود'), soft(get('branch_transfers?or=(invoice_id.eq.' + ie + ',note.ilike.*invoice_id%3D' + ie + '*)&select=*&order=created_at.asc'), miss, 'حركات الصندوق'), soft(get('invoice_commissions?invoice_id=eq.' + ie + '&select=*&order=created_at.asc'), miss, 'العمولة'), soft(get('invoices?original_invoice_id=eq.' + ie + '&select=inv_number,total,created_at&order=created_at.asc'), miss, 'المرتجعات'), soft(war(o, 'warranties?invoice_no=eq.' + E(i.inv_number) + '&select=short_id,product_name,expiry_date,purchase_date,created_at'), miss, 'الكفالة')]);
      var I = invoice({ invoice: i, items: V[0], moneys: V[1], comm: V[2], refunds: V[3], warranties: V[4] }); return show('قصّة الفاتورة ' + h(i.inv_number), I, (I.sum.left > 0 ? 'باقي على الزبون <b dir="ltr">$' + I.sum.left.toFixed(2) + '</b>' : 'مدفوعة كاملة') + (I.sum.profit == null ? ' · الربح مو معروف (بند بلا كلفة)' : ' · الربح قبل العمولة <b dir="ltr">$' + I.sum.profit.toFixed(2) + '</b>'), o, miss);
    }
    if (T.k === 'order') {
      var f = /#/.test(T.v) ? 'serial_code=eq.' + E(T.v) : 'tracking_number=ilike.*' + E(T.v) + '*', ol = await get('gmt_orders?' + f + '&select=*&order=created_at.desc'); if (!Array.isArray(ol)) return null; var od = ol.filter(function (y) { return !y.is_deleted; })[0]; if (!od) return '🧾 ما لقيت أوردر رقمه <b>' + h(T.v) + '</b>.';
      var O = orderStory({ order: od }); return show('قصّة الأوردر ' + h(od.serial_code || T.v), O, 'هلّق: <b>' + h(O.end) + '</b>', o, miss);
    }
    if (T.k === 'serial') {
      var sr = await one('gmt_serials?code=eq.' + E(T.v) + '&select=*&order=id.desc'); if (sr) { var Z = serial(sr, br); return show('قصّة القطعة ' + h(sr.code) + ' — ' + h(sr.product_name || ''), Z, 'هلّق: <b>' + h(Z.end) + '</b>', o, miss); } T.v = T.name;
    }
    var L = o.products ? await o.products(T.v) : null; if (!Array.isArray(L)) return null; if (!L.length) return '🧾 ما لقيت منتج ولا رقم بهالاسم: «' + h(T.v) + '». جرّب اسم أوضح، أو رقم الفاتورة أو التتبّع.';
    var ex = L.filter(function (p) { return norm(p.name) === norm(T.v); }); if (ex.length === 1) L = ex;
    if (L.length > 1) return '🧾 في ' + L.length + ' منتجات بهالاسم. أيّ واحد؟ اكتب «قصّة» واسمه كامل:' + L.slice(0, 8).map(function (p) { return '<br>• ' + h(p.name); }).join('');
    var p = await one('products?id=eq.' + E(L[0].id) + '&select=id,name,cost_price,price&order=id.asc'); if (!p) return null; var id = E(p.id), cs = E(JSON.stringify([{ id: String(p.id) }]));
    var A = await Promise.all([soft(get('import_log?items_snapshot=cs.' + cs + '&select=id,inv_number,supplier,inv_date,created_at,arrived_at,status,dest_branch,currency,items_snapshot&order=id.asc'), miss, 'فواتير الشراء'), soft(get('stock_transfer_items?product_id=eq.' + id + '&select=transfer_id,qty&order=created_at.asc'), miss, 'النقل'), soft(get('invoice_items?product_id=eq.' + id + '&select=invoice_id,qty,total,cost_price&order=id.asc'), miss, 'البيع'),
      soft(get('stock_moves?item_id=eq.' + id + '&select=created_at,branch_key,delta,reason,user_name,actor,note&order=created_at.asc'), miss, 'حركة المخزون'), soft(get('gmt_audit?entity_id=eq.' + id + '&or=(field.eq.price,action.in.(price_set,price_set_review))&select=at,old_value,new_value,actor&order=at.asc'), miss, 'تعديل السعر'), soft(get('gmt_orders?items_json=ilike.*' + E(String(p.name).replace(/[*%,()"\\]/g, '_')) + '*&select=name,status,is_deleted,serial_code,shipping_company,tracking_number,created_at,shipped_at&order=created_at.asc'), miss, 'الأوردرات')]);
    var ti = A[1].map(function (y) { return y.transfer_id; }).filter(function (v, k, a) { return v && a.indexOf(v) === k; }), ii = A[2].map(function (y) { return y.invoice_id; }).filter(function (v, k, a) { return v != null && a.indexOf(v) === k; });
    var C = await Promise.all([ti.length ? soft(get('branch_stock_transfers?id=' + inL(ti.slice(0, 80)) + '&select=*&order=created_at.asc'), miss, 'فواتير النقل') : [], ii.length ? soft(get('invoices?id=' + inL(ii.slice(0, 80)) + '&select=id,inv_number,branch_key,branch_name,cashier_name,customer_name,created_at,is_refund,remaining_amount&order=id.asc'), miss, 'فواتير البيع') : []]);
    var nos = C[1].map(function (v) { return v.inv_number; }).filter(Boolean), w = nos.length ? await soft(war(o, 'warranties?invoice_no=' + inL(nos) + '&select=short_id,customer_name,product_name,expiry_date,purchase_date,created_at'), miss, 'الكفالات') : [];
    var S = product({ imports: A[0], titems: A[1], items: A[2], moves: A[3], audit: A[4], orders: A[5], transfers: C[0], invoices: C[1], warranties: w }, p, br), u = S.sum;
    return show('قصّة ' + h(p.name), S, 'وصل منه ' + u.bought + ' · انباع بالفواتير ' + u.sold + (u.rev ? ' بـ<b dir="ltr">$' + u.rev.toFixed(2) + '</b> · ربحه المعروف <b dir="ltr">$' + u.profit.toFixed(2) + '</b>' : ''), o, miss);
  }
  var api = { target: target, tell: tell, core: { product: product, invoice: invoice, order: orderStory, purchase: purchase, serial: serial } };
  G.GMTStory = api; if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
