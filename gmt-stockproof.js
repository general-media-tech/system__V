/* (INV-F03 · A1172 «ليش لسّا الرقم غلط · وشو في غيره» · A1151) 🧮 المخزون مقابل المستندات — لكلّ (منتج × فرع):
   رقم المستندات = آخر جرد/تسوية (رقم مطلق مكتوب بالفاتورة) أو رصيد أوّل السجلّ + كلّ مستند بعده (بيع · مرتجع · نقل وارد/صادر · شراء/كفالة مرقّمة)
   إذا الرقم الحالي غيره ⇐ السطر بيقول ليش: مين عدّل يدوي وإيمتى · فاتورة ما تحرّك مخزونها · حركة بلا فاتورة · رقم اتغيّر بلا سجلّ — ومجموع الأسباب = الفرق دايماً.
   «📜 حركته» بتفتح gmt-prodmoves (نفس التصنيف kindOf). قراءة فقط: ما بيكتب ولا بيصلّح شي (التصحيح من «🧾 مطابقة الجرد»).
   GMTStockProof.build(data) نقيّة · GMTStockProof.load(branches) · GMTStockProof.open({ products, branches, onReconcile }) */
(function (global) {
  'use strict';
  var doc = global.document;
  function n(v) { var x = Number(v); return isFinite(x) ? x : 0; }
  function r2(v) { v = Math.round(v * 1000) / 1000; return v === 0 ? 0 : v; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function sg(v) { v = r2(n(v)); return v > 0 ? '+' + v : v < 0 ? '−' + (-v) : '0'; }
  function ms(s) { var t = new Date(s || 0).getTime(); return isNaN(t) ? 0 : t; }
  function dt(s) { if (!s) return '—'; var d = new Date(s); if (isNaN(d)) return '—'; return d.getDate() + '/' + (d.getMonth() + 1) + ' ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); }
  var PSEUDO = /^(rebuild|count)$/, DEAD = /cancel|^draft$|^rebuilding$/i;
  function page(s) { return String(s || '').replace(/~[a-z0-9]{8,}$/, ''); }
  function kindOf(m, H) {
    var k = global.GMTProdMoves && GMTProdMoves._kindOf ? GMTProdMoves._kindOf(m, H) : 'manual';
    if (k === 'manual' && /^warranty/.test(m.ref_type || '')) return 'returns_doc';
    if (k === 'manual' && m.ref_type === 'backfill_a1342' && m.ref_id && H[m.ref_id]) return 'transfer_out';   /* حركات انكتبت لاحقاً لفاتورة معروفة */
    return k;
  }
  /* الرقم بعد التسوية مكتوب بملاحظة البند: «قبل 12 ⇐ بعد 0 (−12)» */
  function absAfter(it) { var m = String((it && it.notes) || '').match(/قبل\s*[\d.]+\s*⇐\s*بعد\s*([\d.]+)/); return m ? Number(m[1]) : null; }

  /* ══ الحساب (نقيّ) ══ data: { products, branches:[{key,name}], moves, transfers, titems, sales, relink:{قديم:باقي} } */
  function build(data) {
    var H = {}, relink = data.relink || {}, cutoff = data.moves && data.moves.length ? Math.min.apply(null, data.moves.map(function (m) { return ms(m.created_at); })) : Infinity;
    function pid(x) { x = String(x == null ? '' : x); for (var i = 0; i < 5 && relink[x]; i++) x = String(relink[x]); return x; }
    (data.transfers || []).forEach(function (t) { H[String(t.id)] = t; if (t.transfer_number) H[t.transfer_number] = t; });
    var pairs = {}, keys = {}; (data.branches || []).forEach(function (b) { keys[b.key] = b.name || b.key; });
    function pr(p, b) { if (!(b in keys)) return null; var k = pid(p) + '|' + b; return pairs[k] || (pairs[k] = { mv: [], anc: [], lines: [] }); }
    (data.moves || []).forEach(function (m) { var x = pr(m.item_id, m.branch_key); if (x) x.mv.push(m); });
    (data.titems || []).forEach(function (it) {
      var t = H[String(it.transfer_id)]; if (!t || !it.product_id || DEAD.test(t.status || '')) return;
      var q = n(it.qty), got = it.received_at || (t.status === 'received' ? t.received_at : null), num = t.transfer_number || '';
      var pf = PSEUDO.test(t.from_branch || ''), pt = PSEUDO.test(t.to_branch || ''), ab = absAfter(it), x;
      if (pf || pt) {
        if (!got) return; x = pr(it.product_id, pt ? t.from_branch : t.to_branch); if (!x) return;
        if (ab != null) x.anc.push({ at: ms(got), qty: ab, num: num, t: t });
        else if (q) x.lines.push({ at: ms(got), d: pt ? -q : q, k: 'settle', num: num, id: String(t.id) });
        return;
      }
      if (q && (x = pr(it.product_id, t.from_branch))) x.lines.push({ at: ms(t.sent_at || t.created_at), d: -q, k: 'transfer_out', num: num, id: String(t.id) });
      if (q && got && (x = pr(it.product_id, t.to_branch))) x.lines.push({ at: ms(got), d: q, k: 'transfer_in', num: num, id: String(t.id) });
    });
    (data.sales || []).forEach(function (s) { var x = pr(s.product_id, s.branch_key); if (!x || !n(s.qty)) return; var back = s.refund || n(s.qty) < 0; x.lines.push({ at: ms(s.created_at), d: back ? Math.abs(n(s.qty)) : -Math.abs(n(s.qty)), k: 'sales', num: s.inv_number || '', id: String(s.invoice_id || '') }); });
    var rows = [], okN = 0;
    (data.products || []).forEach(function (p) {
      Object.keys(keys).forEach(function (b) {
        var cur = n(p[b]), x = pairs[String(p.id) + '|' + b]; if (!x && !cur) return;
        x = x || { mv: [], anc: [], lines: [] };
        var mv = x.mv.slice().sort(function (a, c) { return ms(a.created_at) - ms(c.created_at) || n(a.id) - n(c.id); });
        /* آخر رقم مطلق: وقته من الحركة نفسها إن وُجدت (ساعة القاعدة) وإلّا من ختم البند */
        var anc = null;
        x.anc.forEach(function (a) {
          var hit = null; mv.forEach(function (m, i) { if ((m.ref_id === a.num || m.ref_id === String(a.t.id)) && n(m.qty_after) === a.qty) hit = i; });
          var c = { at: hit == null ? a.at : ms(mv[hit].created_at), qty: a.qty, num: a.num, idx: hit };
          if (!anc || c.at >= anc.at) anc = c;
        });
        var rest = anc ? (anc.idx != null ? mv.slice(anc.idx + 1) : mv.filter(function (m) { return ms(m.created_at) > anc.at; })) : mv;
        var first = rest.length ? n(rest[0].qty_before) : null, start = anc ? anc.qty : (first == null ? cur : first), from = anc ? anc.at : cutoff;
        var why = [], add = function (t, d, txt, o) { d = r2(d); if (d) why.push(Object.assign({ t: t, d: d, txt: txt }, o || {})); };
        /* حركات بلا مستند · والباقي بيتجمّع حسب المستند */
        var byDoc = {}, loose = [], sold = 0, prev = anc && anc.idx != null ? anc.qty : first;
        rest.forEach(function (m) {
          var d = n(m.delta), k = kindOf(m, H), h = m.ref_id ? H[String(m.ref_id).replace(/^(EDIT|REOPEN):/, '')] : null;
          if (prev != null && n(m.qty_before) !== prev) add('jump', n(m.qty_before) - prev, 'الرقم اتغيّر بلا سجلّ قبل ' + dt(m.created_at), { at: m.created_at });
          prev = n(m.qty_after);
          if (h) { var dk = String(h.id); (byDoc[dk] = byDoc[dk] || { d: 0, h: h, at: m.created_at }).d += d; }
          else if (k === 'transfer_in' || k === 'transfer_out') loose.push({ m: m, d: d, k: k });
          else if (k === 'sales' || k === 'returns') sold += d;
          else if (k === 'returns_doc' || (k === 'purchase' && m.ref_id) || (k === 'settle' && m.ref_id)) { /* مستند مرقّم */ }
          else if (k === 'purchase') add('nodoc', d, 'شراء دخل بلا رقم فاتورة — ' + dt(m.created_at) + (m.user_name ? ' · ' + m.user_name : ''), { at: m.created_at });
          else add('manual', d, (m.ref_type === 'products_insert' ? 'منتج جديد انضاف بكمّية بلا فاتورة' : k === 'settle' ? 'تسوية بلا رقم فاتورة' : /^RAISE:/.test(m.ref_id || '') ? 'رفع المصدر لإتمام نقل ' + String(m.ref_id).slice(6) : 'تعديل يدوي') + ' — ' + dt(m.created_at) + ' · ' + (m.user_name || 'مين؟ مو مسجّل') + (page(m.note) ? ' · ' + page(m.note) : ''), { at: m.created_at });
        });
        if (prev != null && cur !== prev) add('jump', cur - prev, 'الرقم الحالي ' + cur + ' وآخر حركة مسجّلة وقفت على ' + prev + ' — تغيّر بلا سجلّ');
        /* المستندات بعد نقطة البداية */
        var docSum = 0, pre = 0, soldDoc = 0, lastSale = '', tl = {};
        x.lines.forEach(function (l) {
          var g = byDoc[l.id]; if (!g && !(l.at > from)) return;
          docSum += l.d;
          if (l.at < cutoff && !g) { pre += l.d; return; }
          if (l.k === 'sales') { soldDoc += l.d; lastSale = l.num || lastSale; return; }
          var z = tl[l.id] = tl[l.id] || { d: 0, num: l.num, k: l.k, at: l.at }; z.d += l.d;
        });
        if (anc && anc.idx == null) add('pre', (first == null ? cur : first) - (anc.qty + pre), first == null ? 'تغيّر بعد ' + (anc.num || 'الجرد') + ' وما في ولا حركة بالسجلّ' : 'تغيّر بين الجرد ' + (anc.num || '') + ' وأوّل حركة بالسجلّ');
        Object.keys(tl).concat(Object.keys(byDoc).filter(function (i) { return !tl[i]; })).forEach(function (i) {
          var z = tl[i] || { d: 0, num: (byDoc[i].h.transfer_number || ''), k: 'x' }, got = byDoc[i] ? byDoc[i].d : 0;
          if (!byDoc[i]) for (var j = 0; j < loose.length; j++) if (!loose[j].used && loose[j].k === z.k && loose[j].d === z.d && Math.abs(ms(loose[j].m.created_at) - z.at) < 6e5) { loose[j].used = 1; got = z.d; break; }   /* نقل قديم بلا رقم: نفس الكمّية بنفس الدقائق */
          var df = r2(got - z.d); if (!df) return;
          var st = byDoc[i] ? byDoc[i].h.status : '';
          add('transfer', df, 'فاتورة ' + (z.num || 'نقل') + ': المكتوب ' + sg(z.d) + ' واللي تحرّك فعلاً ' + sg(got) + (/cancel/i.test(st) ? ' (ملغاة وما رجعت كلّها)' : ''), { num: z.num, id: i });
        });
        loose.forEach(function (l) { if (!l.used) add('nodoc', l.d, (l.d > 0 ? 'نقل وارد' : 'نقل صادر') + ' بلا رقم فاتورة — ' + dt(l.m.created_at) + (l.m.user_name ? ' · ' + l.m.user_name : ''), { at: l.m.created_at }); });
        if (r2(sold - soldDoc)) add('sale', sold - soldDoc, Math.abs(sold) > Math.abs(soldDoc) ? 'بيع/مرتجع نزل من المخزون وما إله فاتورة' : 'فاتورة بيع ' + (lastSale ? lastSale + ' ' : '') + 'ما نزلت كمّيتها من المخزون');
        /* المرقّم من برّا جداولنا (شراء · كفالة · تسوية مرقّمة) محسوب كمستند */
        var other = 0; rest.forEach(function (m) { var k = kindOf(m, H), h = m.ref_id ? H[String(m.ref_id).replace(/^(EDIT|REOPEN):/, '')] : null; if (!h && (k === 'returns_doc' || ((k === 'purchase' || k === 'settle') && m.ref_id))) other += n(m.delta); });
        var exp = r2(start + docSum + other), diff = r2(cur - exp), left = r2(diff - why.reduce(function (s, w) { return s + w.d; }, 0));
        if (left) add('unknown', left, 'فرق ما لقينا إله تفسير بالسجلّ');
        var old = !anc && start !== 0;
        if (!diff && !old) { okN++; return; }
        /* أسباب بتلغي بعضها (تعديل +٥ ثمّ −٥) ما بتطلع لحالها: الفرق صفر = مو بالقائمة */
        why.sort(function (a, c) { return Math.abs(c.d) - Math.abs(a.d); });
        rows.push({ p: p, b: b, bn: keys[b], cur: cur, exp: exp, diff: diff, why: diff ? why : [], old: old, start: start, anc: anc && anc.num, st: diff ? 'diff' : 'old' });
      });
    });
    rows.sort(function (a, c) { return Math.abs(c.diff) - Math.abs(a.diff) || c.cur - a.cur; });
    return { rows: rows, ok: okN, diff: rows.filter(function (r) { return r.st === 'diff'; }).length, old: rows.filter(function (r) { return r.st === 'old'; }).length, since: isFinite(cutoff) ? new Date(cutoff).toISOString() : '' };
  }

  /* ══ القراءة ══ أيّ جدول ناقص ⇐ خطأ صريح (نصّ البيانات بتطلّع فروقات كاذبة) */
  async function all(path) {
    var M = (global.GMT_DB && GMT_DB.MAIN) || (global.GMTCreds && GMTCreds()) || {}, out = [];
    if (!M.url || !M.key) throw new Error('إعدادات القاعدة ما انحمّلت');
    for (var off = 0; off < 60000; off += 1000) {
      var r = await fetch(M.url + '/rest/v1/' + path + '&limit=1000&offset=' + off, { headers: { apikey: M.key, Authorization: 'Bearer ' + M.key } });
      var j = await r.json().catch(function () { return null; });
      if (!r.ok || !Array.isArray(j)) throw new Error((j && j.message) || 'HTTP ' + r.status);
      out = out.concat(j); if (j.length < 1000) break;
    }
    return out;
  }
  async function load(branches) {
    var cols = branches.map(function (b) { return b.key; }).filter(function (k) { return /^[a-z_][a-z0-9_]*$/.test(k); });
    var R = await Promise.all([
      all('stock_moves?select=id,created_at,branch_key,item_id,delta,qty_before,qty_after,reason,ref_type,ref_id,user_name,note&order=id.asc'),
      all('branch_stock_transfers?select=id,transfer_number,from_branch,to_branch,status,created_at,sent_at,received_at&order=id.asc'),
      all('stock_transfer_items?select=id,transfer_id,product_id,qty,notes,received_at&order=id.asc'),
      all('gmt_audit?action=eq.product_relink&select=id,entity_id,new_value&order=id.asc')
    ]);
    var c0 = R[0].length ? ms(R[0].reduce(function (a, m) { return m.created_at < a ? m.created_at : a; }, R[0][0].created_at)) : Date.now();
    var since = encodeURIComponent(new Date(c0 - 30 * 864e5).toISOString());
    var S = await Promise.all([all('invoice_items?select=id,invoice_id,product_id,branch_key,qty,created_at&created_at=gte.' + since + '&order=id.asc'), all('invoices?select=id,inv_number,branch_key,sale_type,is_refund&created_at=gte.' + since + '&order=id.asc')]);
    /* الكمّيات آخر شي: كلّ حركة صارت بين القراءتين بتبيّن زيادة ⇐ منقرا المنتجات والسجلّ الجديد مع بعض */
    var P = await all('products?select=id,name,barcode,image_url,' + cols.join(',') + '&order=id.asc');
    var last = R[0].length ? R[0][R[0].length - 1].id : 0, late = await all('stock_moves?id=gt.' + last + '&select=id&order=id.asc');
    if (late.length) return load(branches);
    var inv = {}; S[1].forEach(function (v) { inv[String(v.id)] = v; });
    var relink = {}; R[3].forEach(function (x) { if (x.entity_id && x.new_value) relink[String(x.entity_id)] = String(x.new_value); });
    return { branches: branches, products: P, moves: R[0], transfers: R[1], titems: R[2], relink: relink,
      sales: S[0].map(function (i) { var v = inv[String(i.invoice_id)] || {}; return Object.assign({}, i, { branch_key: i.branch_key || v.branch_key, inv_number: v.inv_number, refund: v.is_refund === true || v.sale_type === 'مرتجع' }); }) };
  }

  /* ══ 🚢 بضاعة الطريق (INV-F15b بالشاشة) ══ كلّ فاتورة شراء مفتوحة بنداً بنداً: انطلب · وصل بالجزئيّات · باقي · وعمود «بالطريق» = مجموع الباقي بكلّ الفواتير المفتوحة؟
     (أداة السطر tools/audit/po_transit_report.js لفاتورة وحدة — هون كلّ المفتوحة بلا أوامر) */
  function arr(v) { if (typeof v === 'string') { try { v = JSON.parse(v); } catch (_) { v = []; } } return Array.isArray(v) ? v : []; }
  function transit(logs, products) {
    var P = {}, BC = {}, open = {}, sumK = {}; (products || []).forEach(function (p) { P[String(p.id)] = p; if (p.barcode) BC[String(p.barcode).trim()] = p; });
    var live = (logs || []).filter(function (l) { return /^(china|germany)$/.test(l.inv_type || '') && !/^(arrived|cancelled)$/.test(l.status || ''); });
    function prod(i) { return i.id ? P[String(i.id)] : BC[String(i.barcode || '').trim()]; }
    function kids(l) { return (logs || []).filter(function (c) { return c.parent_po && c.parent_po === l.inv_number && (c.status === 'arrived' || c.transferred === true); }); }
    live.forEach(function (l) { arr(l.items_snapshot).forEach(function (i) { var p = prod(i); if (!p) return; var k = p.id + '|' + l.inv_type; sumK[k] = (sumK[k] || 0) + Math.max(0, n(i.qty) - n((l.transfer_moved || {})[String(i.id)])); }); });
    return live.map(function (l) {
      var got = {}, extra = [], mine = {}, rows = [];
      arr(l.items_snapshot).forEach(function (i) { var p = prod(i); mine[p ? p.id : 'x' + (i.barcode || i.name)] = 1; });
      kids(l).forEach(function (c) { arr(c.items_snapshot).forEach(function (i) { var p = prod(i), k = p ? p.id : 'x' + (i.barcode || i.name); if (mine[k]) got[k] = (got[k] || 0) + n(i.qty); else extra.push({ name: i.name || (p && p.name) || '—', qty: 0, got: n(i.qty), left: 0, col: null, v: 'extra', num: c.inv_number }); }); });
      arr(l.items_snapshot).forEach(function (i) {
        var p = prod(i), k = p ? p.id : 'x' + (i.barcode || i.name), g = Math.min(n(i.qty), got[k] || 0); got[k] = (got[k] || 0) - g;
        var col = p ? n(p[l.inv_type]) : null, all = p ? sumK[p.id + '|' + l.inv_type] || 0 : null;
        rows.push({ p: p, name: (p && p.name) || i.name || '—', qty: n(i.qty), got: g, left: n(i.qty) - g, col: col, all: all, v: !p ? 'link' : col !== all ? 'col' : g >= n(i.qty) ? 'done' : 'ok' });
      });
      rows = rows.concat(extra);
      return { num: l.inv_number, sup: l.supplier || '', type: l.inv_type, at: l.created_at, id: l.id, rows: rows, bad: rows.filter(function (r) { return r.v === 'link' || r.v === 'col' || r.v === 'extra'; }).length,
        qty: rows.reduce(function (t, r) { return t + r.qty; }, 0), got: rows.reduce(function (t, r) { return t + r.got; }, 0), left: rows.reduce(function (t, r) { return t + r.left; }, 0) };
    }).sort(function (a, b) { return b.bad - a.bad || ms(a.at) - ms(b.at); });
  }
  var TV = { ok: ['بالطريق', '#0369a1'], done: ['وصل كامل', '#15803d'], link: ['غير مربوط بمنتج بالجرد', '#b91c1c'], col: ['', '#b91c1c'], extra: ['وصل بالجزئيّة ومو بالفاتورة الأمّ', '#b45309'] };
  async function loadTransit() {
    var R = await Promise.all([all('import_log?inv_type=in.(china,germany)&select=id,inv_number,inv_type,status,supplier,created_at,parent_po,transferred,transfer_moved,items_snapshot&order=id.asc'), all('products?select=id,name,barcode,china,germany&order=id.asc')]);
    return transit(R[0], R[1]);
  }
  function transitHtml() {
    var q = S.q.trim().toLowerCase();
    return S.tr.map(function (l, i) {
      var rs = l.rows.filter(function (r) { return !q || (r.name + ' ' + l.num).toLowerCase().indexOf(q) >= 0; }); if (!rs.length) return '';
      return '<details data-sp-po="' + esc(l.num) + '"' + (q || (i === 0 && l.bad) ? ' open' : '') + ' class="sp-po"><summary><b>' + esc(l.num) + '</b> <small>' + (l.type === 'china' ? 'الصين' : 'ألمانيا') + (l.sup ? ' · ' + esc(l.sup) : '') + ' · ' + esc(dt(l.at).split(' ')[0]) + '</small><div style="font-size:12.5px;font-weight:800">انطلب ' + l.qty + ' · وصل ' + l.got + ' · باقي ' + l.left + (l.bad ? ' · <span style="color:#b91c1c">' + l.bad + ' بدّه نظرة</span>' : ' · <span style="color:#15803d">مطابق</span>') + '</div></summary>' +
        '<div style="overflow-x:auto"><table><tr><th>المنتج</th><th>انطلب</th><th>وصل</th><th>باقي</th><th>الحكم</th></tr>' + rs.map(function (r) { return '<tr data-sp-v="' + r.v + '"><td>' + esc(r.name) + '</td><td>' + r.qty + '</td><td>' + r.got + '</td><td>' + r.left + '</td><td style="color:' + TV[r.v][1] + ';font-weight:800">' + (r.v === 'col' ? 'عمود الطريق ' + r.col + ' والفواتير المفتوحة ' + r.all : TV[r.v][0] + (r.num ? ' (' + esc(r.num) + ')' : '')) + '</td></tr>'; }).join('') + '</table></div><a href="purchase.html?open=' + encodeURIComponent(l.id) + '">فتح الفاتورة بالمشتريات ←</a></details>';
    }).join('') || '<div class="sp-em">' + (q ? 'ما في نتيجة' : 'ما في بضاعة بالطريق هلّق.') + '</div>';
  }

  /* ══ النافذة ══ */
  var S = null, STEP = 60;
  var CSS = '#gmt-sproof{position:fixed;inset:0;z-index:9500;background:rgba(15,23,42,.55);display:flex;align-items:center;justify-content:center;padding:12px;direction:rtl;font-family:inherit;color:#0f172a}' +
    '#gmt-sproof .sp-box{background:#fff;border-radius:16px;width:min(980px,100%);max-height:94vh;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 20px 60px rgba(0,0,0,.3)}' +
    '#gmt-sproof .sp-hd{display:flex;gap:8px;align-items:center;padding:10px 12px;border-bottom:1px solid #e2e8f0}#gmt-sproof .sp-hd b{flex:1;min-width:0;font-size:15px}' +
    '#gmt-sproof button{font-family:inherit;font-weight:800;border-radius:10px;border:1.5px solid #cbd5e1;background:#fff;color:#0f172a;padding:7px 11px;cursor:pointer;font-size:12.5px;min-height:36px}' +
    '#gmt-sproof .sp-bar{display:flex;gap:6px;flex-wrap:wrap;padding:8px 12px;border-bottom:1px solid #e2e8f0}#gmt-sproof .sp-bar button.on{background:#0f172a;color:#fff;border-color:#0f172a}' +
    '#gmt-sproof .sp-bar input{flex:1;min-width:140px;font-family:inherit;font-size:16px;border:1.5px solid #cbd5e1;border-radius:10px;padding:5px 10px;background:#fff;color:#0f172a}' +
    '#gmt-sproof .sp-note{padding:7px 12px;background:#f8fafc;font-size:12px;color:#475569;font-weight:700;line-height:1.7}#gmt-sproof .sp-bd{flex:1;overflow:auto;padding:8px 10px}' +
    '#gmt-sproof .sp-row{border:1px solid #e2e8f0;border-radius:12px;padding:9px;margin-bottom:7px;display:grid;grid-template-columns:46px 1fr auto;gap:8px 10px;align-items:start}' +
    '#gmt-sproof .sp-row img,#gmt-sproof .sp-row .ph{width:46px;height:46px;border-radius:9px;object-fit:cover;background:#f1f5f9}#gmt-sproof .sp-nm{font-size:13px;font-weight:800;overflow-wrap:anywhere}' +
    '#gmt-sproof small{color:#64748b;font-weight:700;font-size:11.5px}#gmt-sproof .sp-d{font-size:18px;font-weight:900;text-align:center;min-width:52px}' +
    '#gmt-sproof ul{grid-column:1/-1;margin:0;padding:7px 10px;list-style:none;background:#fff7ed;border-radius:9px;font-size:12px;line-height:1.8}#gmt-sproof .sp-row.old ul{background:#f8fafc}#gmt-sproof li b{display:inline-block;min-width:38px}' +
    '#gmt-sproof .sp-em{text-align:center;padding:28px 12px;color:#64748b;font-weight:800;line-height:1.9}' +
    '#gmt-sproof .sp-po{border:1px solid #e2e8f0;border-radius:12px;padding:9px;margin-bottom:7px}#gmt-sproof .sp-po summary{cursor:pointer;line-height:1.8}#gmt-sproof table{width:100%;border-collapse:collapse;font-size:12px;margin:6px 0}#gmt-sproof th,#gmt-sproof td{padding:5px;border-bottom:1px solid #f1f5f9;text-align:right}#gmt-sproof .sp-po a{font-size:12px;font-weight:800;color:#0369a1}' +
    '@media(max-width:600px){#gmt-sproof{padding:0}#gmt-sproof .sp-box{max-height:100vh;height:100%;border-radius:0}}';
  function close() { var e = doc.getElementById('gmt-sproof'); if (e) e.remove(); doc.removeEventListener('keydown', onKey, true); S = null; }
  function onKey(e) { if (e.key === 'Escape' && doc.getElementById('gmt-sproof') && !doc.getElementById('movement-modal')) { e.stopPropagation(); close(); } }
  function shown() {
    if (!S || !S.res) return []; var q = S.q.trim().toLowerCase();
    return S.res.rows.filter(function (r) { return r.st === S.tab && (!S.b || r.b === S.b) && (!q || ((r.p.name || '') + ' ' + (r.p.barcode || '')).toLowerCase().indexOf(q) >= 0); });
  }
  function rowHtml(r, i) {
    var col = r.diff > 0 ? '#b45309' : '#b91c1c';
    return '<div class="sp-row ' + r.st + '" data-sp-row="' + esc(r.p.id) + '|' + esc(r.b) + '">' + (r.p.image_url ? '<img loading="lazy" src="' + esc(r.p.image_url) + '" alt="">' : '<div class="ph"></div>') +
      '<div><div class="sp-nm">' + esc(r.p.name || '') + '</div><small>' + esc(r.bn) + ' · ' + esc(r.p.barcode || 'بلا باركود') + '</small><div style="font-size:12.5px;font-weight:800;margin-top:3px">بالنظام <span dir="ltr">' + r.cur + '</span> · المستندات بتقول <span dir="ltr">' + r.exp + '</span></div></div>' +
      '<div style="text-align:center">' + (r.diff ? '<div class="sp-d" dir="ltr" style="color:' + col + '">' + sg(r.diff) + '</div>' : '') + '<button type="button" data-sp-mv="' + i + '">📜 حركته</button></div>' +
      '<ul>' + (r.st === 'old' ? '<li>الرصيد ' + r.start + ' موجود من قبل ما يبلّش سجلّ الحركة' + (S.res.since ? ' (' + esc(dt(S.res.since).split(' ')[0]) + ')' : '') + ' وما إله جرد يثبّته — كلّ الحركات بعده بمستنداتها.</li>' :
        r.why.slice(0, 6).map(function (w) { return '<li data-sp-why="' + w.t + '"><b dir="ltr" style="color:' + (w.d > 0 ? '#15803d' : '#b91c1c') + '">' + sg(w.d) + '</b> ' + esc(w.txt) + '</li>'; }).join('') + (r.why.length > 6 ? '<li>… و' + (r.why.length - 6) + ' سبب كمان — بـ«حركته»</li>' : '')) + '</ul></div>';
  }
  function paint() {
    var root = doc.getElementById('gmt-sproof'); if (!root || !S || !S.res) return;
    var R = S.res, rows = shown(); S.view = rows;
    root.querySelector('[data-sp-bar]').innerHTML = [['diff', 'مختلفة', R.diff], ['old', 'رصيد قديم بلا جرد', R.old], ['road', '🚢 بضاعة الطريق', S.tr ? S.tr.length : '…']].map(function (t) { return '<button type="button" data-sp-tab="' + t[0] + '" class="' + (S.tab === t[0] ? 'on' : '') + '" aria-pressed="' + (S.tab === t[0]) + '">' + t[1] + ' (' + t[2] + ')</button>'; }).join('') +
      (S.tab === 'road' ? '' : '<span style="width:100%;height:0"></span>') + (S.tab === 'road' ? [] : [{ key: '', name: 'كلّ الفروع' }].concat(S.o.branches)).map(function (b) { var c = R.rows.filter(function (r) { return r.st === S.tab && (!b.key || r.b === b.key); }).length; return '<button type="button" data-sp-br="' + esc(b.key) + '" class="' + (S.b === b.key ? 'on' : '') + '" aria-pressed="' + (S.b === b.key) + '">' + esc(b.name || b.key) + ' ' + c + '</button>'; }).join('');
    if (S.tab === 'road') {
      root.querySelector('[data-sp-note]').innerHTML = 'كلّ فاتورة شراء مفتوحة: شو انطلب، شو وصل بالجزئيّات، وشو باقي — وإذا عمود «بالطريق» بيطابق الفواتير. قراءة بس.';
      root.querySelector('[data-sp-bd]').innerHTML = S.trErr ? '<div class="sp-em" style="color:#b91c1c">ما قدرنا نقرا فواتير الشراء: ' + esc(S.trErr) + '<br><button type="button" data-sp-tab="road">↻ جرّب كمان مرّة</button></div>' : S.tr ? transitHtml() : '<div class="sp-em">⏳ عم نقرا فواتير الشراء…</div>';
      return;
    }
    root.querySelector('[data-sp-note]').innerHTML = S.tab === 'diff' ? '<b>' + rows.length + '</b> رقم مخزون ما بيطابق مجموع مستنداته · ' + R.ok + ' مطابق تماماً. تحت كلّ واحد السبب ومين. هالشاشة قراءة بس — التصحيح من «مطابقة الجرد».' : '<b>' + rows.length + '</b> رقم أساسه قديم من قبل السجلّ — أوّل جرد بيثبّته.';
    root.querySelector('[data-sp-bd]').innerHTML = rows.slice(0, S.max).map(rowHtml).join('') + (rows.length > S.max ? '<button type="button" data-sp-more style="width:100%">اعرض ' + Math.min(STEP, rows.length - S.max) + ' كمان (باقي ' + (rows.length - S.max) + ')</button>' : '') ||
      '<div class="sp-em">' + (S.q ? 'ما في نتيجة لـ«' + esc(S.q) + '»' : S.tab === 'diff' ? '✅ كلّ أرقام المخزون بتطابق مستنداتها.' : '✅ ما في رصيد قديم بلا جرد.') + '</div>';
  }
  function csv() {
    var q = function (s) { return '"' + String(s == null ? '' : s).replace(/"/g, '""') + '"'; }, L = [['المنتج', 'الباركود', 'الفرع', 'بالنظام', 'المستندات', 'الفرق', 'الأسباب'].join(',')];
    if (S.tab === 'road') { L = ['الفاتورة,المنتج,انطلب,وصل,باقي,الحكم']; (S.tr || []).forEach(function (l) { l.rows.forEach(function (r) { L.push([q(l.num), q(r.name), r.qty, r.got, r.left, q(r.v === 'col' ? 'عمود الطريق ' + r.col + ' والفواتير ' + r.all : TV[r.v][0])].join(',')); }); }); }
    else shown().forEach(function (r) { L.push([q(r.p.name), q(r.p.barcode), q(r.bn), r.cur, r.exp, r.diff, q(r.st === 'old' ? 'رصيد قديم بلا جرد' : r.why.map(function (w) { return sg(w.d) + ' ' + w.txt; }).join(' | '))].join(',')); });
    var txt = '\ufeff' + L.join('\n'), root = doc.getElementById('gmt-sproof'); if (root) root._lastCsv = txt;
    var a = doc.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'text/csv;charset=utf-8' })); a.download = 'المخزون_مقابل_المستندات.csv'; doc.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  }
  async function run() {
    var root = doc.getElementById('gmt-sproof'), bd = root.querySelector('[data-sp-bd]'); S.res = null;
    root.querySelector('[data-sp-bar]').innerHTML = ''; bd.innerHTML = '<div class="sp-em">⏳ عم نجمع كلّ المستندات والحركات…</div>';
    try { var me = S, d = await load(S.o.branches), res = build(d); if (S !== me) return; S.res = res; paint(); }
    catch (e) { if (S) bd.innerHTML = '<div class="sp-em" style="color:#b91c1c">ما قدرنا نقرا كلّ البيانات: ' + esc(global.GMTApiErr ? GMTApiErr.say(e) : e.message) + '<br><button type="button" data-sp-again>↻ جرّب كمان مرّة</button></div>'; }
  }
  function open(o) {
    close(); o = o || {}; o.branches = (o.branches || []).filter(function (b) { return b && b.key; });
    if (!doc.getElementById('gmt-sproof-css')) { var st = doc.createElement('style'); st.id = 'gmt-sproof-css'; st.textContent = CSS; doc.head.appendChild(st); }
    S = { o: o, tab: 'diff', b: o.branch || '', q: '', max: STEP, res: null, view: [] };
    var root = doc.createElement('div'); root.id = 'gmt-sproof'; root.setAttribute('data-gmt-modal', 'المخزون مقابل المستندات');
    root.innerHTML = '<div class="sp-box"><div class="sp-hd"><button type="button" data-sp-x>→ رجوع</button><b>🧮 المخزون مقابل المستندات</b><button type="button" data-sp-csv title="تنزيل القائمة الظاهرة">⬇️ Excel</button></div>' +
      '<div class="sp-bar" style="border:0;padding-bottom:0"><input type="search" data-sp-q placeholder="🔎 اسم أو باركود" aria-label="بحث بالاسم أو الباركود">' + (o.onReconcile ? '<button type="button" data-sp-rec>🧾 مطابقة الجرد</button>' : '') + '</div>' +
      '<div class="sp-bar" data-sp-bar></div><div class="sp-note" data-sp-note></div><div class="sp-bd" data-sp-bd></div></div>';
    doc.body.appendChild(root); doc.addEventListener('keydown', onKey, true);
    root.querySelector('[data-sp-q]').oninput = function () { S.q = this.value; S.max = STEP; paint(); };
    root.addEventListener('click', function (e) {
      if (e.target === root) return close();
      var t = e.target.closest('button'); if (!t || !S) return;
      if (t.hasAttribute('data-sp-x')) return close();
      if (t.hasAttribute('data-sp-again')) return run();
      if (t.hasAttribute('data-sp-rec')) { close(); return o.onReconcile(); }
      if (!S.res) return;
      if (t.hasAttribute('data-sp-csv')) return csv();
      if (t.hasAttribute('data-sp-more')) { S.max += STEP; return paint(); }
      if (t.hasAttribute('data-sp-tab')) {
        S.tab = t.getAttribute('data-sp-tab'); S.max = STEP; S.trErr = '';
        if (S.tab === 'road' && !S.tr) { var me = S; loadTransit().then(function (r) { me.tr = r; }).catch(function (e2) { me.trErr = global.GMTApiErr ? GMTApiErr.say(e2) : e2.message; }).then(function () { if (S === me) paint(); }); }
        return paint();
      }
      if (t.hasAttribute('data-sp-br')) { S.b = t.getAttribute('data-sp-br'); S.max = STEP; return paint(); }
      if (t.hasAttribute('data-sp-mv')) { var r = S.view[Number(t.getAttribute('data-sp-mv'))]; if (r && global.GMTProdMoves) GMTProdMoves.open(String(r.p.id), { barcode: r.p.barcode || '', name: r.p.name || '' }); }
    });
    return run();
  }
  global.GMTStockProof = { build: build, transit: transit, load: load, open: open, close: close };
})(window);
