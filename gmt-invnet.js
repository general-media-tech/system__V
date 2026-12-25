/* gmt-invnet.js — «📜 فواتير هالمنتج» (SH-F52 · المالك seq 2671 «وتوسع بهالشغل وابني شبكة»)
   من المنتج لكلّ فاتورة هو فيها: مبيع (نقطة البيع) · شراء (المشتريات) · نقل بين الفروع — كلّ سطر بزرّ «عرض الفاتورة» بيفتحها بصفحتها.
   ومن الفاتورة للزبون: كبسة على اسم الزبون ⇒ فواتيره كلّها (نفس النافذة) · ورجوع خطوة خطوة.
   فواتير الشراء للأدمن بس (opt.admin) · عرض بس · ما بيعرض كلفة شراء ولا رقم تلفون · بحث جوّا القائمة (اسم · رقم · زبون · فرع) بأرقام عربية أو إنكليزية.
   صافٍ (Node كمان): GMTInvNet.rows({sales, purchases, transfers}, pid) ⇒ [{kind, id, no, at, who, where, qty, price, refund, href}]
   واجهة: GMTInvNet.open(prod, { get(path), admin, z })  ·  GMTInvNet.openCustomer(name, { get }) */
(function (g) {
  'use strict';
  if (g.GMTInvNet) return;
  var doc = g.document;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function norm(s) { return String(s == null ? '' : s).toLowerCase().replace(/[٠-٩]/g, function (d) { return d.charCodeAt(0) - 0x660; }).replace(/[\u064b-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[^\p{L}\p{N}]+/gu, ' ').trim(); }
  function n(v) { v = Number(v); return isFinite(v) ? v : 0; }
  function day(s) { return s ? String(s).slice(0, 10) : ''; }
  var KIND = { sale: ['🧾', 'مبيع'], refund: ['↩️', 'مرتجع'], buy: ['📦', 'شراء'], move: ['🚚', 'نقل'] };

  /* ── صافٍ: كلّ مصدر ⇒ سطر بشكل واحد، الأحدث أوّل ── */
  function rows(src, pid) {
    var out = [], P = String(pid == null ? '' : pid);
    (src.sales || []).forEach(function (it) {
      var v = it.invoices || it.invoice || {}; if (!v.id && !it.invoice_id) return;
      var id = v.id || it.invoice_id, no = v.inv_number || v.invoice_number || '';
      out.push({ kind: v.is_refund ? 'refund' : 'sale', id: id, no: no, at: v.created_at || it.created_at, who: v.customer_name || '', where: v.branch_name || it.branch_key || '',
        qty: n(it.qty), price: n(it.actual_price || it.unit_price), href: 'pos.html?view=' + encodeURIComponent(id) + (no ? '&inv=' + encodeURIComponent(no) : '') });
    });
    (src.purchases || []).forEach(function (v) {
      var q = 0; (v.items_snapshot || []).forEach(function (x) { if (x && String(x.id) === P) q += n(x.qty); });
      out.push({ kind: 'buy', id: v.id, no: v.inv_number || '', at: v.created_at, who: '', where: v.status === 'transit' ? 'بالطريق' : '', qty: q, price: null, href: 'purchase.html?open=' + encodeURIComponent(v.id) });
    });
    (src.transfers || []).forEach(function (it) {
      var t = it.branch_stock_transfers || it.transfer || {}; if (!t.id && !it.transfer_id) return;
      out.push({ kind: 'move', id: t.id || it.transfer_id, no: t.transfer_number || '', at: t.created_at || it.created_at, who: '', where: [t.from_branch_name, t.to_branch_name].filter(Boolean).join(' ⇐ '),
        qty: n(it.qty), price: null, href: 'inventory.html?trf=' + encodeURIComponent(t.id || it.transfer_id) });
    });
    return out.sort(function (a, b) { return String(b.at || '').localeCompare(String(a.at || '')); });
  }
  function hit(r, q) {
    var w = norm(q).split(' ').filter(Boolean); if (!w.length) return true;
    var t = norm([KIND[r.kind][1], r.no, r.who, r.where, day(r.at), r.name || ''].join(' '));
    return w.every(function (x) { return t.indexOf(x) >= 0; });
  }

  /* ── واجهة ── */
  function css() {
    if (doc.getElementById('gin-css')) return; var s = doc.createElement('style'); s.id = 'gin-css';
    s.textContent = '.gin{direction:rtl;display:flex;flex-direction:column;font-family:inherit;color:#0f1219}' +
      '.gin .gin-sub{outline:0;font-size:12.5px;color:#475569;margin-bottom:8px}' +
      '.gin input{width:100%;box-sizing:border-box;min-height:44px;border:1.5px solid #cbd5e1;border-radius:12px;padding:8px 14px;font:inherit;font-size:16px;font-weight:700}' +
      '.gin-tabs{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0}.gin-tabs button{border:1.5px solid #cbd5e1;background:#fff;border-radius:10px;padding:6px 11px;min-height:38px;font:inherit;font-size:12.5px;font-weight:800;cursor:pointer}.gin-tabs button[aria-pressed=true]{background:#0f1219;color:#fff;border-color:#0f1219}' +
      '.gin-l{overflow:auto;max-height:54vh;min-height:120px}.gin-r{display:flex;gap:8px;align-items:center;border-bottom:1px solid #eef2f7;padding:9px 2px}.gin-r .gin-k{font-size:20px}.gin-r .gin-m{flex:1;min-width:0}' +
      '.gin-r b{font-size:14px}.gin-r .gin-d{font-size:12px;color:#475569}.gin-r a,.gin-r .gin-who{white-space:nowrap}.gin-v{border:1.5px solid #0f1219;background:#fff;color:#0f1219;border-radius:10px;padding:7px 10px;font-size:12.5px;font-weight:800;text-decoration:none;min-height:38px;display:inline-flex;align-items:center}' +
      '.gin-who{border:0;background:none;color:#1d4ed8;font:inherit;font-size:12px;font-weight:800;cursor:pointer;padding:0;text-decoration:underline}' +
      '.gin-foot{display:flex;gap:8px;margin-top:8px}.gin-foot button{flex:1;min-height:44px;border-radius:12px;font:inherit;font-weight:800;cursor:pointer;border:1.5px solid #0f1219;background:#fff}.gin-foot [data-gin-x]{background:#0f1219;color:#fff}' +
      '.gin-sum{font-size:12.5px;color:#334155;margin:2px 0 4px}.gin-e{padding:24px 6px;text-align:center;color:#64748b}';
    doc.head.appendChild(s);
  }
  /* النافذة = المكوّن المشترك GMTModal (SH-D04) · OV = جسمها · .gin-ov على الغلاف حتى «حركة المنتج» تعرف إنّو في نافذة فوقها */
  var STACK = [], OV = null, M = null;
  function close() { if (M) M.close(); }
  function needModal() {
    if (g.GMTModal) return Promise.resolve();
    return new Promise(function (res, rej) { var sc = doc.createElement('script'); sc.src = 'gmt-modal.js?v=20261215b1318'; sc.onload = res; sc.onerror = function () { rej(new Error('gmt-modal.js')); }; doc.head.appendChild(sc); });
  }
  function frame() {
    if (M) return OV; css();
    M = g.GMTModal.open({ id: 'gmt-invnet', size: 'lg', body: '',
      onBack: function () { if (STACK.length < 2) return false; STACK.pop(); draw(STACK[STACK.length - 1]); return true; },
      onClose: function () { M = OV = null; STACK = []; } });
    M.el.classList.add('gin-ov'); M.el.setAttribute('data-gmt-modal', 'invnet'); OV = M.body;
    OV.addEventListener('click', function (e) {
      if (e.target.closest('[data-gin-x]')) return close();
      if (e.target.closest('[data-gin-back]')) { STACK.pop(); var top = STACK[STACK.length - 1]; if (top) draw(top); else close(); return; }
      var w = e.target.closest('[data-gin-who]'); if (w) { openCustomer(w.getAttribute('data-gin-who'), STACK[STACK.length - 1].opt); return; }
      var t = e.target.closest('[data-gin-t]'); if (t) { var S = STACK[STACK.length - 1]; S.tab = S.tab === t.getAttribute('data-gin-t') ? '' : t.getAttribute('data-gin-t'); list(S); }
    });
    return OV;
  }
  function list(S) {
    var box = OV.querySelector('.gin-l'), q = OV.querySelector('input').value;
    var vis = (S.rows || []).filter(function (r) { return (!S.tab || r.kind === S.tab || (S.tab === 'sale' && r.kind === 'refund')) && hit(r, q); });
    var cnt = {}; (S.rows || []).forEach(function (r) { var k = r.kind === 'refund' ? 'sale' : r.kind; cnt[k] = (cnt[k] || 0) + 1; });
    OV.querySelector('.gin-tabs').innerHTML = ['sale', 'buy', 'move'].filter(function (k) { return cnt[k]; }).map(function (k) { return '<button type="button" data-gin-t="' + k + '" aria-pressed="' + (S.tab === k) + '">' + KIND[k][0] + ' ' + KIND[k][1] + ' ' + cnt[k] + '</button>'; }).join('');
    var sold = vis.filter(function (r) { return r.kind === 'sale'; }).reduce(function (a, r) { return a + r.qty; }, 0), back = vis.filter(function (r) { return r.kind === 'refund'; }).reduce(function (a, r) { return a + r.qty; }, 0);
    OV.querySelector('.gin-sum').textContent = S.rows == null ? '' : vis.length + ' فاتورة' + (sold ? ' · انباع ' + sold + ' قطعة' : '') + (back ? ' · رجع ' + back : '');
    if (S.rows == null) { box.innerHTML = '<div class="gin-e">جارٍ التحميل…</div>'; return; }
    if (S.err) { box.innerHTML = '<div class="gin-e">ما قدرت جيب الفواتير (' + esc(S.err) + '). جرّب كمان شوي.</div>'; return; }
    box.innerHTML = vis.length ? vis.map(function (r) {
      return '<div class="gin-r" data-gin-row="' + r.kind + '"><span class="gin-k" aria-hidden="true">' + KIND[r.kind][0] + '</span><div class="gin-m"><b>' + KIND[r.kind][1] + (r.no ? ' #' + esc(r.no) : '') + '</b>' + (r.name ? ' · ' + esc(r.name) : '') +
        '<div class="gin-d">' + esc(day(r.at)) + (r.where ? ' · ' + esc(r.where) : '') + (r.qty ? ' · ' + r.qty + ' قطعة' : '') + (r.price ? ' · $' + r.price : '') +
        (r.who && !S.customer ? ' · <button type="button" class="gin-who" data-gin-who="' + esc(r.who) + '">' + esc(r.who) + '</button>' : '') + '</div></div>' +
        '<a class="gin-v" href="' + esc(r.href) + '" target="_blank" rel="noopener" data-gin-view>عرض الفاتورة</a></div>';
    }).join('') : '<div class="gin-e">' + (S.rows.length ? 'ما في فاتورة بهالبحث.' : 'ما في ولا فاتورة إلها.') + '</div>';
  }
  function draw(S) {
    var o = frame();
    M.setTitle(S.title);
    o.innerHTML = '<div class="gin"><div class="gin-sub" tabindex="-1" autofocus>' + esc(S.sub) + '</div>' +
      '<input type="search" data-gin-q autocomplete="off" placeholder="ابحث: رقم الفاتورة · الزبون · الفرع · التاريخ" aria-label="ابحث بالفواتير"><div class="gin-tabs"></div><div class="gin-sum" role="status"></div><div class="gin-l"></div>' +
      '<div class="gin-foot">' + (STACK.length > 1 ? '<button type="button" data-gin-back>→ رجوع</button>' : '') + '<button type="button" data-gin-x>إغلاق</button></div></div>';
    var T = 0; o.querySelector('input').addEventListener('input', function () { clearTimeout(T); T = setTimeout(function () { list(S); }, 90); });
    list(S);
  }
  function enc(s) { return encodeURIComponent(s); }
  async function open(prod, opt) {
    var S = { title: '📜 فواتير ' + (prod.name || ''), sub: 'كلّ فاتورة فيها هالمنتج: مبيع' + (opt.admin ? ' · شراء' : '') + ' · نقل', rows: null, opt: opt };
    await needModal(); STACK.push(S); draw(S);
    try {
      var id = enc(prod.id), get = opt.get, A = await Promise.all([
        get('invoice_items?select=invoice_id,qty,actual_price,unit_price,branch_key,created_at,invoices(id,inv_number,created_at,customer_name,branch_name,is_refund)&product_id=eq.' + id + '&order=created_at.desc&limit=300'),
        !opt.admin ? Promise.resolve([]) : get('import_log?select=id,inv_number,created_at,status,items_snapshot&items_snapshot=cs.' + enc(JSON.stringify([{ id: prod.id }])) + '&order=created_at.desc&limit=100').catch(function () { return []; }),
        get('stock_transfer_items?select=transfer_id,qty,created_at,branch_stock_transfers(id,transfer_number,created_at,from_branch_name,to_branch_name)&product_id=eq.' + id + '&order=created_at.desc&limit=200').catch(function () { return []; })
      ]);
      S.rows = rows({ sales: A[0], purchases: A[1], transfers: A[2] }, prod.id);
    } catch (e) { S.rows = []; S.err = e && e.message || 'خطأ'; }
    if (STACK[STACK.length - 1] === S) list(S);
  }
  async function openCustomer(name, opt) {
    var S = { title: '👤 فواتير ' + name, sub: 'كلّ فواتير الزبون بكلّ الفروع', rows: null, opt: opt, customer: name };
    await needModal(); STACK.push(S); draw(S);
    if (opt.z) M.el.style.zIndex = opt.z;
    try {
      var inv = await opt.get('invoices?select=id,inv_number,created_at,customer_name,branch_name,is_refund,total,items_count&customer_name=eq.' + enc(name) + '&order=created_at.desc&limit=300');
      S.rows = (inv || []).map(function (v) { return { kind: v.is_refund ? 'refund' : 'sale', id: v.id, no: v.inv_number || '', at: v.created_at, who: v.customer_name, where: v.branch_name || '', qty: 0, price: n(v.total), href: 'pos.html?view=' + enc(v.id) + (v.inv_number ? '&inv=' + enc(v.inv_number) : '') }; });
    } catch (e) { S.rows = []; S.err = e && e.message || 'خطأ'; }
    if (STACK[STACK.length - 1] === S) list(S);
  }
  g.GMTInvNet = { rows: rows, _hit: hit, open: open, openCustomer: openCustomer, close: close };
  if (typeof module !== 'undefined' && module.exports) module.exports = g.GMTInvNet;
})(typeof window !== 'undefined' ? window : globalThis);
