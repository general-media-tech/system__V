/* gmt-custfile.js — (SH-Y04 · المالك seq 3025) «أيقونة شخص جنب اسم كلّ عميل» ⇐ ملفّه وأوردراته وفواتيره وكفالاته.
   مكوّن واحد مشترك (كان جوّا admin_pos.html). قراءة فقط. المفتاح: رقم الهاتف. للأدمن.
   GMTCustFile.open(phone, name) — بلا رقم بيدوّر بالاسم · GMTCustFile.icon(phone, name) ⇒ HTML زرّ (فاضي لغير الأدمن أو بلا رقم) */
(function () {
  'use strict';
  if (window.GMTCustFile) return;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function norm(p) { return window.GMTPhone ? GMTPhone.norm(p) : String(p || '').replace(/\D/g, '').replace(/^(00963|963|0)/, ''); }
  function main() {
    var C = window.GMT_CONFIG || {};
    return (window.GMT_DB && GMT_DB.MAIN) || (C.DATABASES && C.DATABASES.MAIN) || (window.SUPABASE_URL ? { url: window.SUPABASE_URL, key: window.SUPABASE_KEY } : null);
  }
  function sbAll(path) {
    var d = main();
    if (!d || !window.GMTFetchAll) return Promise.reject(new Error('اتصال القاعدة غير مهيّأ'));
    return GMTFetchAll(GMTFetchAll.rest(d.url, { apikey: d.key, Authorization: 'Bearer ' + d.key }), path);
  }
  function thumb(src) { return window.admThumb ? window.admThumb(src) : ''; }
  function isAdmin() { try { return !!(window.GMTRole && GMTRole.isAdmin()); } catch (_) { return false; } }
  function realName(n) { n = String(n == null ? '' : n).trim(); return n && !/^(—|-+|بلا اسم|زبون نقدي|نقدي)$/.test(n) ? n : ''; }
  /* بلا رقم (الديون · بعض الإيداعات): بندوّر على رقمه بالاسم المطابق؛ وإذا في أكتر من رقم بيختار الأدمن */
  async function openByName(phone, name) {
    if (norm(phone).length >= 8) return openCustomerProfile(phone, name);
    var n = realName(name), seen = {}, list = [];
    try {
      var q = encodeURIComponent(n);
      var res = await Promise.all([
        sbAll('/rest/v1/gmt_customers?select=phone&name=eq.' + q),
        sbAll('/rest/v1/invoices?select=customer_phone&customer_name=eq.' + q),
        sbAll('/rest/v1/gmt_orders?select=phone&name=eq.' + q)
      ]);
      res.forEach(function (rows) { (rows || []).forEach(function (r) { var p = r.phone || r.customer_phone, k = norm(p); if (k.length >= 8 && !seen[k]) { seen[k] = 1; list.push(p); } }); });
    } catch (e) { if (window.GMTAsk) await GMTAsk.alert('تعذّر البحث عن رقم «' + n + '» — جرّب مرّة تانية'); return; }
    if (!list.length) { if (window.GMTAsk) await GMTAsk.alert('«' + n + '» ما إله رقم هاتف مسجّل، فما في ملف نفتحه.'); return; }
    if (list.length === 1) return openCustomerProfile(list[0], n);
    if (!window.GMTAsk) return;
    var k = await GMTAsk.choose('في أكتر من رقم باسم «' + n + '» — أيّ واحد؟', { title: '👤 ملف العميل', choices: list.slice(0, 8).map(function (p) { return { k: p, t: p }; }), cancelText: 'إغلاق' });
    if (k) return openCustomerProfile(k, n);
  }
  function icon(phone, name) {
    if (!isAdmin() || (norm(phone).length < 8 && !realName(name))) return '';
    return '<button type="button" data-cust-file="' + esc(phone || '') + '" data-cust-name="' + esc(name || '') + '" title="ملف العميل" aria-label="ملف العميل ' + esc(name || '') + '" style="border:1px solid #cbd5e1;background:#fff;border-radius:8px;width:28px;height:28px;padding:0;cursor:pointer;vertical-align:middle;margin-inline-start:4px">👤</button>';
  }

/* ══ ملف الزبون الموحّد (2026-08-26 · طلب المالك: «موجود بس مو موسّع — زبّطه») ══
   كان يعرض عدد الفواتير والمجموع فقط. الآن يجمع **كل** ما يخصّ الزبون من:
     • نقطة البيع (invoices + invoice_items)  — قاعدة MAIN
     • الأوردرات (gmt_orders)                 — قاعدة MAIN
     • الكفالات (warranties)                  — قاعدة WARRANTY
   المفتاح: رقم الهاتف. قراءة فقط. */

/* (ADMIN-Y13 · seq 3139) رصيد قسائم الزبون — بجلسة موظّف · ما قدرنا ⇒ ما منعرض شي */
async function voucherBal(phone) {
  try {
    if (!window.GMTVoucher) await new Promise(function (res) { var s = document.createElement('script'); s.src = 'gmt-voucher.js?v=20261215b2463'; s.onload = s.onerror = res; document.head.appendChild(s); });
    return window.GMTVoucher ? (await GMTVoucher.balanceOf(phone)) || 0 : 0;
  } catch (_) { return 0; }
}
async function openCustomerProfile(phone, name) {
  const key = norm(phone);
  const old = document.getElementById('cust-profile'); if (old) { if (old._gmtClose) old._gmtClose(); else old.remove(); }
var _gmtM_SH_D04r_3 = GMTModal.open({ bare: true, id: 'cust-profile' });
  const w = _gmtM_SH_D04r_3.el;
  w.id = 'cust-profile';
  /* GMTModal supplies the overlay wrapper. */
  w.onclick = e => { if (e.target === w) _gmtM_SH_D04r_3.close(); };
  const shell = (inner) => '<div style="background:var(--bg,#f8fafc);width:100%;max-width:620px;max-height:92vh;overflow:auto;border-radius:20px 20px 0 0">' +
    '<div style="background:#0f172a;color:#fff;padding:16px 18px;display:flex;justify-content:space-between;align-items:center;position:sticky;top:0;z-index:2">' +
    '<div><div style="font-size:16px;font-weight:900">👤 ' + esc(name || '—') + '</div>' +
    '<div style="font-size:11px;opacity:.7;font-weight:700;direction:ltr;text-align:right">' + esc(phone || '') + '</div></div>' +
    '<button onclick="document.getElementById(\'cust-profile\')._gmtClose()" style="background:rgba(255,255,255,.15);border:0;color:#fff;width:32px;height:32px;border-radius:10px;font-size:16px;cursor:pointer">✕</button></div>' +
    '<div style="padding:14px 16px">' + inner + '</div></div>';
  _gmtM_SH_D04r_3.body.innerHTML = shell('<div style="text-align:center;padding:30px;color:#5b6472;font-weight:700">⏳ جارٍ جمع ملف الزبون من كل الأقسام…</div>');
  

  /* (ADMIN-F06-R1) البحث بآخر 8 أرقام صار مفتاح اكتشاف فقط؛ لا نعرض أي سجلّ قبل مطابقة الرقم كاملاً بعد التطبيع.
     كما تُقرأ الصفوف صفحةً صفحةً بدل حدّ 30/60 الذي كان يُسقط السجلّات القديمة من ملف العميل. */
  const errors = [];
  /* (SH-Y10) رقمين لنفس الزبون ⇒ الملفّ بيجمع الاتنين */
  const keys = new Set([key]);
  if (key && key.length >= 8) {
    try {
      const sfx = encodeURIComponent(key.slice(-8));
      (await sbAll('/rest/v1/gmt_customers?or=(phone.ilike.*' + sfx + '*,phone2.ilike.*' + sfx + '*)&select=phone,phone2'))
        .filter(c => norm(c.phone) === key || (c.phone2 && norm(c.phone2) === key))
        .forEach(c => [c.phone, c.phone2].forEach(p => { if (p && norm(p).length >= 8) keys.add(norm(p)); }));
    } catch (e) { errors.push('الرقم التاني: ' + ((e && e.message) || 'تعذّر التحميل')); }
  }
  const sameP = p => keys.has(norm(p));
  const many = async (make) => { const out = []; for (const k of keys) out.push(...await make(encodeURIComponent(k.slice(-8)))); return [...new Map(out.map(r => [r.id || r.short_id || JSON.stringify(r), r])).values()]; };
  let invs = [], items = [], orders = [], warr = [];
  if (!key || key.length < 8) errors.push('رقم الهاتف غير صالح لفتح ملف العميل.');
  else {
    try {
      const rawInvs = await many(suffix => sbAll('/rest/v1/invoices?customer_phone=ilike.*' + suffix +
        '*&select=id,inv_number,branch_key,branch_name,total,items_count,customer_name,customer_phone,created_at,sale_type,payment_status,paid_amount,remaining_amount,cashier_name'));
      if (rawInvs.length >= 60000) throw new Error('تجاوزت الفواتير حدّ القراءة الآمن 60,000 صف؛ الملفّ غير مكتمل.');
      invs = rawInvs.filter(i => sameP(i.customer_phone))
        .sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));
    } catch (e) { errors.push('فواتير نقطة البيع: ' + ((e && e.message) || 'تعذّر التحميل')); }
    try {
      const rawOrders = await many(suffix => sbAll('/rest/v1/gmt_orders?phone=ilike.*' + suffix +
        '*&select=id,phone,serial_code,status,price,product,qty,shipping_company,tracking_number,created_at,entered_by,created_by,branch,invoice_id,invoice_number,receipt_img&order=created_at.desc'));
      if (rawOrders.length >= 60000) throw new Error('تجاوزت الأوردرات حدّ القراءة الآمن 60,000 صف؛ الملفّ غير مكتمل.');
      orders = rawOrders.filter(o => sameP(o.phone))
        .sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));
    } catch (e) { errors.push('أوردرات الشحن: ' + ((e && e.message) || 'تعذّر التحميل')); }
    try {
      const W = window.GMT_DB && GMT_DB.WARRANTY;
      if (!W || !W.url || !W.key) throw new Error('اتصال قاعدة الكفالات غير مهيّأ');
      const getW = GMTFetchAll.rest(W.url, { apikey: W.key, Authorization: 'Bearer ' + W.key });
      const rawWarr = await many(suffix => GMTFetchAll(getW, '/rest/v1/warranties?phone_no=ilike.*' + suffix +
        '*&select=short_id,phone_no,product_name,serial_no,warranty_type,expiry_date,created_at&order=created_at.desc'));
      if (rawWarr.length >= 60000) throw new Error('تجاوزت الكفالات حدّ القراءة الآمن 60,000 صف؛ الملفّ غير مكتمل.');
      warr = rawWarr.filter(x => sameP(x.phone_no))
        .sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));
    } catch (e) { errors.push('الكفالات: ' + ((e && e.message) || 'تعذّر التحميل')); }
    if (invs.length) {
      try {
        const ids = invs.map(i => i.id);
        for (let k = 0; k < ids.length; k += 80) {
          const part = ids.slice(k, k + 80).map(encodeURIComponent).join(',');
          const rows = await sbAll('/rest/v1/invoice_items?invoice_id=in.(' + part + ')&select=invoice_id,product_id,product_name,qty,unit_price,total');
          if (rows.length >= 60000) throw new Error('تجاوزت بنود الفواتير حدّ القراءة الآمن 60,000 صف؛ المشتريات غير مكتملة.');
          items.push(...rows);
        }
      } catch (e) { errors.push('بنود الفواتير: ' + ((e && e.message) || 'تعذّر التحميل')); }
    }
  }

  /* (ADM-X04) صور المنتجات تُقرأ بعد جلب البنود، بلا تأثير على الإجماليات أو الترتيب المالي. */
  const _cpImgMap = window.admProdImgs ? await window.admProdImgs(items.map(it => it.product_id)) : {};

  // ── الحساب ──
  const f = n => (Number(n) || 0).toFixed(2);
  const sales   = invs.filter(i => Number(i.total) > 0);
  const refunds = invs.filter(i => Number(i.total) < 0);
  const spent   = sales.reduce((s, i) => s + (Number(i.total) || 0), 0);
  const refunded= Math.abs(refunds.reduce((s, i) => s + (Number(i.total) || 0), 0));
  const unpaid  = invs.reduce((s, i) => s + (Number(i.remaining_amount) || 0), 0);
  const ordTotal= orders.reduce((s, o) => s + (Number(o.price) || 0), 0);
  const first   = [...invs, ...orders].map(x => x.created_at).filter(Boolean).sort()[0];
  const last    = [...invs, ...orders].map(x => x.created_at).filter(Boolean).sort().pop();
  // أكثر ما يشتريه
  const byProd = {};
  items.forEach(it => {
    const k = it.product_name || '—';
    byProd[k] = byProd[k] || { qty: 0, total: 0 };
    byProd[k].qty += Number(it.qty) || 0; byProd[k].total += Number(it.total) || 0;
  });
  const top = Object.entries(byProd).sort((a, b) => b[1].total - a[1].total).slice(0, 8);
  const now = Date.now();
  const activeW = warr.filter(x => x.expiry_date && new Date(x.expiry_date) > now).length;

  const stat = (lbl, val, col) => '<div style="background:#fff;border:1px solid #e5e7eb;border-radius:12px;padding:10px 12px">' +
    '<div style="font-size:10px;color:#5b6472;font-weight:800">' + lbl + '</div>' +
    '<div style="font-size:16px;font-weight:900;color:' + col + '">' + val + '</div></div>';
  const sec = (t) => '<div style="font-size:12px;font-weight:900;color:#0f172a;margin:16px 0 8px">' + t + '</div>';
  const d = s => s ? new Date(s).toLocaleDateString('ar-SY') : '—';
  const stAr = { pending:'⏳ بالانتظار', prepared:'📦 جاهز', shipped:'🚚 بالطريق', delivered:'📍 للتحصيل', completed:'✅ مكتمل', returned:'↩️ مرتجع' };
  /* (TASK-0242 · المالك seq 164) «ملف العميل لازم يطلع عندي اوردرات وكل اوردر اكبس عليه يعطيني الفاتوره تبعيت الاوردر او الملصق ·
     اذا مرتبط بفاتوره فيعطيني الفاتوره · ايصال شحن · شو اشترى من عندنا ومين ادخله انا مستخدم او اي نقطه تبيع»:
     الصفوف قابلة للضغط · «أدخله: …» لكل فاتورة وأوردر · «🧾 كل ما اشتراه» بنداً بنداً بتاريخه ومن أدخله. */
  window.__cpOrders = orders; window.__cpInvs = invs;
  const row = (attr, left, right, sub) => '<button type="button" ' + attr + ' style="display:block;width:100%;text-align:right;padding:8px 10px;background:#fff;border:1px solid #f1f5f9;border-radius:9px;margin-bottom:4px;font:inherit;font-size:12px;font-weight:700;cursor:pointer">' +
    '<span style="display:flex;justify-content:space-between;gap:8px"><span>' + left + '</span><b>' + right + '</b></span>' + (sub ? '<span style="display:block;font-size:10.5px;color:#526077;font-weight:700;margin-top:2px">' + sub + '</span>' : '') + '</button>';
  const invById = {}; invs.forEach(i => { invById[i.id] = i; });

  const voucher = await voucherBal(phone);
  let html = (errors.length ? '<div role="status" style="padding:9px 11px;background:#fff7ed;border:1px solid #fed7aa;color:#9a3412;border-radius:10px;font-size:11px;font-weight:800;margin-bottom:10px">تعذّر تحميل بعض بيانات الملف؛ النتائج أدناه جزئية ولا تعتبر كشفاً كاملاً:<br>' + errors.map(escH).join('<br>') + '</div>' : '') +
    '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">' +
      stat('إجمالي مشترياته (نقطة البيع)', f(spent) + ' $', '#047857') +
      stat('أوردرات الشحن', orders.length + ' · ' + f(ordTotal) + ' $', '#334155') +
      stat('عدد الفواتير', sales.length + (refunds.length ? ' · ' + refunds.length + ' مرتجع' : ''), '#0f172a') +
      stat('عليه (آجل غير مدفوع)', f(unpaid) + ' $', unpaid > 0 ? '#dc2626' : '#94a3b8') +
      (voucher > 0 ? stat('🎫 إله (رصيد قسيمة)', f(voucher) + ' $', '#854d0e') : '') +   /* (ADMIN-Y13) */
      stat('الكفالات', warr.length + (activeW ? ' · ' + activeW + ' سارية' : ''), '#D5001C') +
      stat('زبون منذ', d(first), '#475569') +
    '</div>' +
    (refunded > 0 ? '<div style="font-size:11px;color:#b91c1c;font-weight:800;margin-top:8px">↩️ مرتجعات بقيمة ' + f(refunded) + ' $</div>' : '') +
    (last ? '<div style="font-size:11px;color:#526077;font-weight:700;margin-top:4px">آخر نشاط: ' + d(last) + '</div>' : '');

  if (top.length) {
    html += sec('🛍️ أكثر ما يشتريه');
    html += top.map(([n, v]) => '<div style="display:flex;justify-content:space-between;padding:7px 10px;background:#fff;border:1px solid #f1f5f9;border-radius:9px;margin-bottom:4px;font-size:12px;font-weight:700">' +
      '<span>' + esc(n) + ' <span style="color:#526077">×' + v.qty + '</span></span><b>' + f(v.total) + ' $</b></div>').join('');
  }
  if (invs.length) {
    html += sec('🧾 فواتير نقطة البيع (' + invs.length + ')');
    html += invs.map(i => row('data-cp-inv="' + esc(i.id) + '"',
      d(i.created_at) + ' · #' + esc(i.inv_number || '') + ' · ' + esc(i.sale_type || ''),
      '<span style="color:' + (Number(i.total) < 0 ? '#dc2626' : '#0f172a') + '">' + f(i.total) + ' $</span>',
      'أدخلها: ' + esc(i.cashier_name || '—') + ' · نقطة البيع: ' + esc(i.branch_name || i.branch_key || '—') + ' · اضغط لفتحها')).join('');
  }
  if (orders.length) {
    html += sec('🚚 أوردرات الشحن (' + orders.length + ')');
    html += orders.map(o => row('data-cp-ord="' + esc(o.id) + '"',
      d(o.created_at) + ' · ' + esc(o.serial_code || '#' + o.id) + ' · ' + (stAr[o.status] || esc(o.status || '')),
      f(o.price) + ' $',
      esc(o.product || '') + (o.shipping_company ? ' · ' + esc(o.shipping_company) : '') + ' · أدخله: ' + esc(o.entered_by || o.created_by || '—') +
      (o.invoice_number || o.invoice_id ? ' · 🧾 فاتورة #' + esc(o.invoice_number || '') : '') + ' · اضغط: الفاتورة · الملصق · الإيصال')).join('');
  }
  /* «شو اشترى من عندنا ومين ادخله» — كل بندٍ بتاريخه وفاتورته ومن أدخله (نقطة البيع) + أوردرات الشحن غير المفوترة */
  const bought = items.map(it => { const i = invById[it.invoice_id] || {}; return { at: i.created_at, what: it.product_name || '—', qty: Number(it.qty) || 0, total: Number(it.total) || 0,
      image: _cpImgMap[String(it.product_id)] || '', who: (i.cashier_name || '—') + ' · ' + (i.branch_name || i.branch_key || ''), ref: '#' + (i.inv_number || ''), refund: Number(i.total) < 0 }; })
    .concat(orders.filter(o => !o.invoice_id && !o.invoice_number && o.status !== 'returned').map(o => ({ at: o.created_at, what: o.product || '—', qty: Number(o.qty) || 1, total: Number(o.price) || 0,
      image: '', who: (o.entered_by || o.created_by || '—') + ' · أوردر شحن', ref: o.serial_code || '#' + o.id, refund: false })))
    .sort((a, b) => new Date(b.at || 0) - new Date(a.at || 0));
  if (bought.length) {
    html += sec('🧾 كل ما اشتراه (' + bought.length + ')');
    html += bought.map(x => '<div data-cp-bought style="display:flex;align-items:center;gap:8px;padding:7px 10px;background:#fff;border:1px solid #f1f5f9;border-radius:9px;margin-bottom:4px;font-size:12px;font-weight:700">' +
      thumb(x.image) + '<div style="flex:1;min-width:0"><span style="display:flex;justify-content:space-between;gap:8px"><span>' + esc(x.what) + ' <span style="color:#526077">×' + x.qty + '</span>' + (x.refund ? ' <span style="color:#dc2626">(مرتجع)</span>' : '') + '</span><b>' + f(x.total) + ' $</b></span>' +
      '<span style="display:block;font-size:10.5px;color:#526077;margin-top:2px">' + d(x.at) + ' · ' + esc(x.ref) + ' · أدخله: ' + esc(x.who) + '</span></div></div>').join('');
  }
  if (warr.length) {
    html += sec('🛡️ الكفالات (' + warr.length + ')');
    html += warr.map(x => {
      const alive = x.expiry_date && new Date(x.expiry_date) > now;
      return '<div style="padding:7px 10px;background:#fff;border:1px solid #f1f5f9;border-radius:9px;margin-bottom:4px;font-size:12px;font-weight:700">' +
        esc(x.product_name || '—') + (x.serial_no ? ' <span style="color:#526077">· ' + esc(x.serial_no) + '</span>' : '') +
        '<div style="font-size:10px;margin-top:2px;color:' + (alive ? '#047857' : '#94a3b8') + '">' +
        (alive ? '✅ سارية حتى ' : '⏹️ منتهية ') + d(x.expiry_date) + ' · ' + esc(x.short_id || '') + '</div></div>';
    }).join('');
  }
  if (!invs.length && !orders.length && !warr.length && !errors.length) {
    html += '<div style="text-align:center;padding:24px;color:#5b6472;font-weight:700">لا توجد مشتريات أو أوردرات أو كفالات مسجّلة لهذا الرقم</div>';
  }
  _gmtM_SH_D04r_3.body.innerHTML = shell(html);
  w.addEventListener('click', e => {
    const bi = e.target.closest('[data-cp-inv]');
    if (bi) { const i = invById[bi.getAttribute('data-cp-inv')]; if (i) window.open('pos.html?' + new URLSearchParams({ view: String(i.id), inv: String(i.inv_number || '') }).toString(), '_blank'); return; }
    const bo = e.target.closest('[data-cp-ord]'); if (bo) custProfileOrder(bo.getAttribute('data-cp-ord'));
  }, true);   // التقاط: محتوى الملف يوقف الانتشار (كي لا يُغلقه الضغط داخله)
}
window.openCustomerProfile = openCustomerProfile;
/* (TASK-0242) الضغط على أوردر في ملف العميل: فاتورته (إن كان مرتبطاً) · الملصق/ورقة الأوردر للطباعة · إيصال الشحن · فتح الأوردر */
async function custProfileOrder(id) {
  const o = (window.__cpOrders || []).find(x => String(x.id) === String(id)); if (!o) return;
  const ch = [];
  if (o.invoice_id || o.invoice_number) ch.push({ k: 'inv', t: '🧾 فاتورته #' + (o.invoice_number || ''), pri: 1 });
  ch.push({ k: 'print', t: '🏷️ الملصق / ورقة الأوردر — طباعة' });
  if (o.receipt_img) ch.push({ k: 'receipt', t: '📦 إيصال الشحن' });
  ch.push({ k: 'open', t: '📂 افتح الأوردر في الأوردرات' });
  const k = await GMTAsk.choose((o.serial_code || '#' + o.id) + ' · ' + (o.product || '') + '\n' + (o.shipping_company || '') + (o.tracking_number ? ' · ' + o.tracking_number : '') + ' · أدخله: ' + (o.entered_by || o.created_by || '—'),
    { title: '🚚 أوردر الشحن', choices: ch, cancelText: 'إغلاق' });
  if (!k) return;
  if (k === 'inv') { window.open('pos.html?' + new URLSearchParams({ view: String(o.invoice_id || ''), inv: String(o.invoice_number || ''), order: String(o.id) }).toString(), '_blank'); return; }
  window.open('orders.html?' + new URLSearchParams({ order: String(o.id), do: k }).toString(), '_blank');
}
window.custProfileOrder = custProfileOrder;

  /* التقاط: الأيقونة جوّا بطاقة قابلة للضغط ما لازم تفتح البطاقة كمان */
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-cust-file]'); if (!b) return;
    e.preventDefault(); e.stopPropagation();
    openByName(b.getAttribute('data-cust-file'), b.getAttribute('data-cust-name'));
  }, true);
  window.GMTCustFile = { open: openByName, icon: icon, norm: norm };
})();
