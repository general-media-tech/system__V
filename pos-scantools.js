/* ═══════════════════════════════════════════════════════════════
   pos-scantools.js — نوافذ «مرتجع من هالنقطة» · «ماسح الأدمن» · «نقل بالمسح» بنقطة البيع
   (SH-D13 · 22 ك1) انتقلت من pos.html بلا أيّ تغيير بالسلوك أو النصوص (كانت ٤٨ كيلو بتتحمّل بكلّ فتحة ونادراً ما بتنفتح)؛
   بتتحمّل عند أوّل فتح عبر GMTLazyLib.need('posscantools') — والأزرار/ظهور القائمة للأدمن ضلّوا بـpos.html.
   ═══════════════════════════════════════════════════════════════ */
/* POS-D09r/s/t/w + POS-D06b — واجهات القراءة/المسح؛ الكتابات الحساسة تفوّض للمسارات القائمة. */
(function (global) {
  'use strict';
  const esc = v => typeof escH === 'function' ? escH(String(v == null ? '' : v)) : String(v == null ? '' : v).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const isAdmin = () => { try { return !!(global.GMTRole && GMTRole.isAdmin && GMTRole.isAdmin()); } catch (_) { return false; } };
  const norm = v => global.GMTSerial && GMTSerial.norm ? GMTSerial.norm(v) : String(v || '').replace(/[^A-Z0-9]/gi, '').toUpperCase();
  const modal = (id, html, closeFn) => {
    const old = document.getElementById(id); if (old) old.remove();
var _gmtM_SH_D04w_7 = GMTModal.open({ bare: true, dismissible: false });
    const root = _gmtM_SH_D04w_7.el; root.id = id; root.setAttribute('data-gmt-modal', ''); root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true');
    /* GMTModal supplies the overlay wrapper. */
    _gmtM_SH_D04w_7.body.innerHTML = html; root._gmtModal = _gmtM_SH_D04w_7; root._gmtClose = function () { try { if (closeFn) closeFn(); } finally { _gmtM_SH_D04w_7.close(); } };  return root;
  };
  function apiError(message) { try { showToast(message, 'err'); } catch (_) { alert(message); } }
  function addToHistory(inv) {
    if (!inv || !inv.id) return;
    if (typeof allHistoryInvoices !== 'undefined' && Array.isArray(allHistoryInvoices) && !allHistoryInvoices.some(x => String(x.id) === String(inv.id))) allHistoryInvoices.unshift(inv);
  }
  async function getInvoiceByValue(value, field) {
    const q = String(value || '').trim(); if (!q) return null;
    let rows = [];
    const url = CONFIG.SUPABASE_URL + '/rest/v1/invoices?' + field + '=eq.' + encodeURIComponent(q) + '&select=*&limit=5';
    const r = await sbFetchTimeout(url, { headers: sbHeaders() }, 8000);
    if (!r.ok) throw new Error('تعذّر قراءة الفاتورة (HTTP ' + r.status + ')');
    rows = await r.json(); return Array.isArray(rows) ? (rows[0] || null) : null;
  }
  async function safeRefundInvoice(inv) {
    if (!inv) { apiError('لم نعثر على الفاتورة'); return false; }
    if (String(inv.branch_key || '') !== String(branch && branch.key || '')) { apiError('هذه الفاتورة تخص نقطة بيع أخرى؛ لا يمكن إرجاعها من هذه النقطة'); return false; }
    if (inv.is_refund || Number(inv.total) < 0 || /refund|مرتجع/i.test(String(inv.sale_type || ''))) { apiError('هذه فاتورة مرتجع وليست فاتورة بيع أصلية'); return false; }
    if (inv.order_id || inv.order_serial) { apiError('هذه فاتورة مرتبطة بأوردر؛ مرتجع الأوردر يُدار من مسار الأوردرات'); return false; }
    addToHistory(inv);
    await startRefundFromHistory(inv.id);
    return true;
  }

  /* POS-D09w: مدخل مرتجع واضح؛ بحث واحد لرقم الفاتورة أو IMEI/SN أو اسم/هاتف الزبون. */
  let _refundCamStop = null, _refundBusy = false;
  function closeRefundFinder() { try { if (_refundCamStop) _refundCamStop(); } catch (_) {} _refundCamStop = null; const x = document.getElementById('gmt-refund-finder'); if (x) { if (x._gmtModal) x._gmtModal.close(); else x.remove(); } }
  function openPosRefundFinder() {
    if (!branch || !branch.key) return apiError('اختر نقطة البيع أولاً');
    const root = modal('gmt-refund-finder', '<section style="width:min(560px,100%);max-height:92vh;overflow:auto;background:#fff;border-radius:16px;padding:14px;box-shadow:0 20px 60px #0004"><header style="display:flex;align-items:center;gap:8px;margin-bottom:12px"><b style="font-size:16px;flex:1">↩️ إنشاء مرتجع</b><button type="button" data-close style="border:1px solid #cbd5e1;background:#fff;border-radius:9px;padding:8px 11px;font:800 12px Cairo">→ رجوع</button></header><div style="font-size:12px;color:#475569;margin-bottom:10px">ابحث برقم الفاتورة أو IMEI / الرقم التسلسلي أو اسم الزبون أو هاتفه. سيُفتح مسار المرتجع الأصلي بعد التحقق من الفرع.</div><div style="display:flex;gap:7px;align-items:stretch"><input id="gmt-refund-q" type="search" autocomplete="off" placeholder="رقم فاتورة / IMEI / اسم أو هاتف" style="min-width:0;flex:1;border:1px solid #cbd5e1;border-radius:10px;padding:11px;font:14px Cairo"><button type="button" data-search style="background:#111827;color:#fff;border:0;border-radius:10px;padding:0 14px;font:900 12px Cairo">بحث</button><button type="button" data-camera title="مسح IMEI أو سيريال" style="border:1px solid #cbd5e1;background:#fff;border-radius:10px;padding:0 12px;font-size:18px">▦</button></div><div data-status role="status" style="min-height:22px;margin-top:8px;font-size:12px;color:#64748b"></div><div data-results style="display:grid;gap:7px;margin-top:8px"></div></section>', closeRefundFinder);
    root.querySelector('[data-close]').onclick = closeRefundFinder;
    const input = root.querySelector('#gmt-refund-q'), status = root.querySelector('[data-status]'), results = root.querySelector('[data-results]');
    async function presentInvoice(inv) {
      const valid = inv && String(inv.branch_key || '') === String(branch.key) && !inv.is_refund && Number(inv.total) >= 0 && !inv.order_id && !inv.order_serial && !/refund|مرتجع/i.test(String(inv.sale_type || ''));
      if (!valid) {
        const reason = !inv ? 'فاتورة غير موجودة' : String(inv.branch_key || '') !== String(branch.key) ? 'نقطة بيع مختلفة' : (inv.order_id || inv.order_serial) ? 'مرتبطة بأوردر — تُرجع من الأوردرات' : 'فاتورة مرتجع أو غير صالحة';
        results.innerHTML = '<div style="border:1px solid #fecaca;background:#fff7f7;border-radius:10px;padding:10px;color:#991b1b;font-size:12px;font-weight:800">' + esc(reason) + '</div>'; return;
      }
      results.innerHTML = '<button type="button" data-invoice="' + esc(inv.id) + '" style="text-align:right;border:1px solid #cbd5e1;background:#fff;border-radius:10px;padding:11px;font:13px Cairo"><b>فاتورة #' + esc(inv.inv_number || inv.id) + '</b><div style="font-size:11px;color:#64748b">' + esc(inv.customer_name || '—') + ' · ' + esc(inv.customer_phone || '—') + ' · ' + esc(inv.branch_name || inv.branch_key) + '</div><div style="font-weight:900;margin-top:4px">' + (Number(inv.total) || 0).toFixed(2) + '</div><div style="font-size:11px;color:#047857">اضغط لفتح مسار المرتجع القائم</div></button>';
      results.querySelector('[data-invoice]').onclick = async () => { if (_refundBusy) return; _refundBusy = true; status.textContent = 'جارٍ فتح مسار المرتجع…'; try { closeRefundFinder(); await safeRefundInvoice(inv); } catch (e) { apiError('تعذّر فتح المرتجع: ' + e.message); } finally { _refundBusy = false; } };
    }
    async function search() {
      if (_refundBusy) return; const q = input.value.trim(); if (!q) { status.textContent = 'اكتب رقم الفاتورة أو السيريال أو بيانات الزبون.'; return; }
      _refundBusy = true; status.textContent = 'جارٍ البحث ضمن فواتير هذه النقطة…'; results.innerHTML = '';
      try {
        const local = (typeof allHistoryInvoices !== 'undefined' ? allHistoryInvoices : []).filter(inv => String(inv.branch_key || '') === String(branch.key) && (
          String(inv.inv_number || '') === q || String(inv.customer_phone || '').replace(/\D/g,'').includes(q.replace(/\D/g,'')) || String(inv.customer_name || '').toLowerCase().includes(q.toLowerCase())
        ));
        if (local.length) {
          results.innerHTML = local.slice(0, 15).map(inv => '<button type="button" data-local="' + esc(inv.id) + '" style="text-align:right;border:1px solid #e2e8f0;background:#fff;border-radius:9px;padding:9px;font:12px Cairo"><b>#' + esc(inv.inv_number || inv.id) + '</b> · ' + esc(inv.customer_name || '—') + ' · ' + esc(inv.customer_phone || '—') + ' · ' + (Number(inv.total)||0).toFixed(2) + '</button>').join('');
          results.querySelectorAll('[data-local]').forEach(btn => btn.onclick = () => presentInvoice(local.find(x => String(x.id) === btn.dataset.local)));
          status.textContent = 'نتائج من سجل هذه الجلسة؛ اختر الفاتورة المطلوبة.'; return;
        }
        let inv = await getInvoiceByValue(q, 'inv_number');
        if (!inv) {
          const parsed = global.GMTSerial && GMTSerial.parse ? GMTSerial.parse(q) : null;
          const candidate = parsed && parsed.candidates && parsed.candidates[0];
          if (candidate) {
            const srUrl = CONFIG.SUPABASE_URL + '/rest/v1/gmt_serials?code=eq.' + encodeURIComponent(candidate.code) + '&status=neq.void&select=sale_invoice_id,sale_inv_number,branch_key,status&limit=1';
            const sr = await sbFetchTimeout(srUrl, { headers: sbHeaders() }, 7000);
            if (sr.ok) { const ar = await sr.json(); const row = Array.isArray(ar) && ar[0]; if (row && row.branch_key && row.branch_key !== branch.key) throw new Error('السيريال تابع لنقطة بيع أخرى'); if (row && row.sale_invoice_id) inv = await getInvoiceByValue(row.sale_invoice_id, 'id'); if (!inv && row && row.sale_inv_number) inv = await getInvoiceByValue(row.sale_inv_number, 'inv_number'); }
          }
        }
        if (!inv) {
          const digits = q.replace(/\D/g,'');
          const f = digits.length >= 7 ? 'customer_phone' : 'customer_name';
          const filter = f + '=ilike.*' + encodeURIComponent(q.replace(/[(),.*%]/g, '')) + '*';
          const url = CONFIG.SUPABASE_URL + '/rest/v1/invoices?branch_key=eq.' + encodeURIComponent(branch.key) + '&' + filter + '&select=id,inv_number,branch_key,branch_name,total,customer_name,customer_phone,created_at,sale_type,is_refund,order_id,order_serial&order=created_at.desc&limit=20';
          const r = await sbFetchTimeout(url, { headers: sbHeaders() }, 8000); if (!r.ok) throw new Error('HTTP ' + r.status); const rows = await r.json();
          if (Array.isArray(rows) && rows.length) {
            results.innerHTML = rows.map(x => '<button type="button" data-remote="' + esc(x.id) + '" style="text-align:right;border:1px solid #e2e8f0;background:#fff;border-radius:9px;padding:9px;font:12px Cairo"><b>#' + esc(x.inv_number || x.id) + '</b> · ' + esc(x.customer_name || '—') + ' · ' + esc(x.customer_phone || '—') + ' · ' + (Number(x.total)||0).toFixed(2) + '</button>').join('');
            results.querySelectorAll('[data-remote]').forEach(btn => btn.onclick = () => presentInvoice(rows.find(x => String(x.id) === btn.dataset.remote)));
            status.textContent = 'اختر الفاتورة المطابقة؛ سيُرفض أي بيع مرتبط بأوردر أو بفرع آخر.'; return;
          }
        }
        if (!inv) { status.textContent = 'لم نعثر على فاتورة مطابقة في هذا الفرع.'; return; }
        await presentInvoice(inv); status.textContent = 'تحقّق من الفاتورة قبل المتابعة.';
      } catch (e) { status.textContent = 'تعذّر البحث: ' + e.message; }
      finally { _refundBusy = false; }
    }
    root.querySelector('[data-search]').onclick = search;
    input.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); search(); } });
    root.querySelector('[data-camera]').onclick = () => {
      if (!global.GMTScan || !GMTScan.camera) { status.textContent = 'الكاميرا غير متاحة في هذا الجهاز.'; return; }
      try { if (_refundCamStop) _refundCamStop(); _refundCamStop = GMTScan.camera(code => { input.value = code; search(); }, { continuous: false, title: 'امسح IMEI أو الرقم التسلسلي' }) || null; }
      catch (e) { status.textContent = 'تعذّر تشغيل الكاميرا: ' + e.message; }
    };
    setTimeout(() => input.focus(), 80);
  }
  global.openPosRefundFinder = openPosRefundFinder;

  /* POS-D09r/s/t: واجهة الماسح للأدمن. لا كتابة مخزون، والإجراء الوحيد الظاهر مسجّل وله run. */
  let _as = null, _asRoot = null, _asCameraStop = null, _asCard = null, _asBusy = false, _asUnknowns = [], _asUnknownUndo = [], _asActionKinds = [];
  function asUnknownKey() { return 'gmt_ascan_unknown_' + String(branch && branch.key || 'x'); }
  function asUnknownPersist() { try { localStorage.setItem(asUnknownKey(), JSON.stringify(_asUnknowns)); } catch (_) {} }
  function asUnknownRestore() { try { const x = JSON.parse(localStorage.getItem(asUnknownKey()) || '[]'); _asUnknowns = Array.isArray(x) ? x.filter(v => v && String(v.code || '').trim() && Number(v.qty) > 0) : []; } catch (_) { _asUnknowns = []; } }
  function asUnknownAdd(code) {
    const q = String(code || '').trim(); if (!q) return;
    _asUnknownUndo.push(_asUnknowns.map(x => ({ ...x })));
    const old = _asUnknowns.find(x => x.code === q);
    if (old) { old.qty = Number(old.qty || 0) + 1; old.at = Date.now(); _asUnknowns = [old].concat(_asUnknowns.filter(x => x !== old)); }
    else _asUnknowns.unshift({ code: q, qty: 1, at: Date.now() });
    _asActionKinds.push('unknown'); asUnknownPersist();
  }
  function closeAdminScanner() {
    if (_asBusy) { apiError('هناك إجراء قيد التنفيذ؛ انتظر انتهاؤه قبل الإغلاق'); return; }
    const finish = () => { try { if (_asCameraStop) _asCameraStop(); } catch (_) {} _asCameraStop = null; const r = document.getElementById('gmt-admin-scanner'); if (r) { if (r._gmtModal) r._gmtModal.close(); else r.remove(); } _asRoot = null; };
    if (_as && (_as.list().length || _asUnknowns.length) && global.GMTAsk && GMTAsk.confirm) GMTAsk.confirm('المسودّة محفوظة محلياً لهذا الفرع. هل تريد إغلاق الماسح؟', { title: 'إغلاق الماسح', okText: 'إغلاق', cancelText: 'متابعة المسح' }).then(ok => { if (ok) finish(); });
    else finish();
  }
  async function resolveScanSerial(code) {
    const url = CONFIG.SUPABASE_URL + '/rest/v1/gmt_serials?code=eq.' + encodeURIComponent(code) + '&status=neq.void&select=*&limit=1';
    const r = await sbFetchTimeout(url, { headers: sbHeaders() }, 7000); if (!r.ok) throw new Error('تعذّر قراءة سجل الجهاز (HTTP ' + r.status + ')');
    const rows = await r.json(), sr = Array.isArray(rows) && rows[0];
    if (!sr) return { status: 'unregistered', code };
    const sk = String(sr.branch_key || sr.branch || '');
    if (sk && branch && sk !== String(branch.key)) return Object.assign({}, sr, { status: 'wrong_branch', real_status: sr.status, product: (allProducts || []).find(p => String(p.id) === String(sr.product_id)) || null });
    const product = (allProducts || []).find(p => String(p.id) === String(sr.product_id)) || (allProducts || []).find(p => String(p.name || '') === String(sr.product_name || '')) || null;
    return Object.assign({}, sr, { product });
  }
  function asRender() {
    const root = _asRoot; if (!root || !root.isConnected) return;
    const rows = _as.list();
    const view = rows.map(x => Object.assign({ _unknown: false }, x)).concat(_asUnknowns.map((x,i) => Object.assign({ _unknown: true, _unknownIndex: i, name: '❓ غير معروف' }, x))).sort((a,b) => Number(b.at || 0) - Number(a.at || 0));
    const actions = _as.availableActions();
    root.querySelector('[data-scan-list]').innerHTML = view.length ? view.map(x => x._unknown
      ? '<article style="display:flex;gap:8px;align-items:center;border:1px solid #fecaca;background:#fff7f7;border-radius:10px;padding:9px;margin-bottom:7px"><div style="min-width:0;flex:1"><b style="font-size:12px;display:block;color:#b91c1c">❓ غير معروف</b><small style="color:#991b1b;direction:ltr;display:block;overflow-wrap:anywhere">' + esc(x.code) + '</small></div><button data-unknown-row="dec" data-i="' + x._unknownIndex + '" style="border:1px solid #fecaca;background:#fff;border-radius:8px;padding:5px 9px">−</button><b style="min-width:20px;text-align:center">' + Number(x.qty || 0) + '</b><button data-unknown-row="inc" data-i="' + x._unknownIndex + '" style="border:1px solid #fecaca;background:#fff;border-radius:8px;padding:5px 9px">+</button><button data-unknown-row="remove" data-i="' + x._unknownIndex + '" style="border:1px solid #fecaca;background:#fff;color:#b91c1c;border-radius:8px;padding:5px 8px">حذف</button></article>'
      : '<article style="display:flex;gap:8px;align-items:center;border:1px solid #e2e8f0;border-radius:10px;padding:9px;margin-bottom:7px"><div style="min-width:0;flex:1"><b style="font-size:12px;display:block;overflow-wrap:anywhere">' + esc(x.name || x.code || 'منتج') + '</b><small style="color:#64748b;direction:ltr;display:block">' + esc(x.barcode || x.code || '') + (x.serial ? ' · Serial' : '') + (x.serialStatus === 'in_stock' ? ' · بالمخزون' : '') + '</small>' + (x.pid != null ? '<span data-ser-chip="' + esc(String(x.pid)) + '"></span>' : '') + '</div><button data-row="dec" data-key="' + esc(x.key) + '" style="border:1px solid #cbd5e1;background:#fff;border-radius:8px;padding:5px 9px">−</button><b style="min-width:20px;text-align:center">' + Number(x.qty || 0) + '</b><button data-row="inc" data-key="' + esc(x.key) + '" style="border:1px solid #cbd5e1;background:#fff;border-radius:8px;padding:5px 9px">+</button><button data-row="remove" data-key="' + esc(x.key) + '" style="border:1px solid #fecaca;background:#fff7f7;color:#b91c1c;border-radius:8px;padding:5px 8px">حذف</button></article>').join('') : '<div style="padding:28px 8px;text-align:center;color:#64748b">امسح باركوداً أو سيريال لإضافة أول بند.</div>';
    asSerialChips(root);   /* (INV-F40b) «n مسجَّلة من m» لمنتجات serial_req */
    root.querySelector('[data-count]').textContent = (rows.length + _asUnknowns.length) + ' صنف · ' + (rows.reduce((n,x)=>n+(Number(x.qty)||0),0) + _asUnknowns.reduce((n,x)=>n+(Number(x.qty)||0),0)) + ' قطعة';
    root.querySelector('[data-actions]').innerHTML = actions.map(a => '<button type="button" data-run="' + esc(a.id) + '" style="border:0;border-radius:10px;padding:11px 12px;background:#0f766e;color:#fff;font:900 12px Cairo">' + esc(a.icon || '') + ' ' + esc(a.label) + '</button>').join('');
  }
  /* ═══ (INV-F40b · المالك A2173–A2177) بطاقة «n مسجَّلة من m بالمخزون» عند مسح باركودنا لمنتج serial_req — عرض فقط (لا كتابة) ═══
     n = أرقام gmt_serials بحالة in_stock للمنتج بهالفرع · m = رصيد المنتج بالفرع (p[branch.key]) · استعلام واحد مجمَّع لكلّ المنتجات الظاهرة + كاش ٣٠ث */
  const _serCnt = { t: 0, key: '', map: {} };
  async function asSerialCounts(pids) {
    const key = pids.slice().sort().join(',') + '|' + (branch && branch.key);
    if (_serCnt.key === key && Date.now() - _serCnt.t < 30000) return _serCnt.map;
    const url = CONFIG.SUPABASE_URL + '/rest/v1/gmt_serials?product_id=in.(' + pids.map(encodeURIComponent).join(',') + ')&status=eq.in_stock&branch_key=eq.' + encodeURIComponent(branch && branch.key || '') + '&select=product_id,code&limit=5000';
    const r = await sbFetchTimeout(url, { headers: sbHeaders() }, 7000); if (!r.ok) throw new Error('HTTP ' + r.status);
    const map = {}; (await r.json()).forEach(x => { (map[String(x.product_id)] = map[String(x.product_id)] || []).push(x.code); });
    _serCnt.t = Date.now(); _serCnt.key = key; _serCnt.map = map; return map;
  }
  async function asSerialChips(root) {
    try {
      const spans = [].slice.call(root.querySelectorAll('[data-ser-chip]')); if (!spans.length || !window.GMTSerial) return;
      const prods = {}; spans.forEach(sp => { const pid = sp.getAttribute('data-ser-chip'), p = (allProducts || []).find(q => String(q.id) === pid); if (p && (GMTSerial.need(p) || (GMTSerial.isDevice && GMTSerial.isDevice(p)))) prods[pid] = p; });
      const pids = Object.keys(prods); if (!pids.length) return;
      const map = await asSerialCounts(pids);
      spans.forEach(sp => {
        const pid = sp.getAttribute('data-ser-chip'), p = prods[pid]; if (!p) return;
        const codes = map[pid] || [], n = codes.length, m = Number(p[branch && branch.key]) || 0;
        const note = n === 0 ? 'ما في أرقام مسجَّلة بعد' : (n < m ? 'الباقي ' + (m - n) + ' بلا رقم' : (n > m ? '⚠️ أرقام أكثر من الرصيد' : 'مكتملة'));
        sp.innerHTML = '<span style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-top:4px"><span data-ser-n style="font-size:11.5px;font-weight:800;background:' + (n > m ? '#fffbeb' : '#eff6ff') + ';border:1px solid ' + (n > m ? '#fcd34d' : '#bfdbfe') + ';border-radius:999px;padding:2px 9px">🔢 ' + n + ' مسجَّلة من ' + m + '</span><small style="color:#64748b">' + esc(note) + '</small>' + (n ? '<button type="button" data-ser-list="' + esc(pid) + '" style="border:1px solid #cbd5e1;background:#fff;border-radius:8px;padding:2px 8px;font:inherit;font-size:11px;cursor:pointer">🔍 الأرقام</button>' : '') + (n < m ? '<button type="button" data-ser-add="' + esc(pid) + '" style="border:0;background:#D5001C;color:#fff;border-radius:8px;padding:3px 9px;font:inherit;font-size:11px;font-weight:800;cursor:pointer">➕ إضافة رقم</button>' : '') + '</span>';
        /* (INV-F40c) القطع بلا رقم ⇒ نافذة الإدخال المشتركة (gmt-serial-stock) */
        const ab = sp.querySelector('[data-ser-add]'); if (ab) ab.onclick = () => withSerialStock(S => S.addFor(pid, branch.key, { onDone: () => { _serCnt.t = 0; asSerialChips(root); } }));
        const b = sp.querySelector('[data-ser-list]');
        if (b) b.onclick = () => {
          const pm = modal('gmt-adminscan-serials', '<section data-gmt-modal style="width:min(440px,100%);max-height:80vh;overflow:auto;background:#fff;border-radius:14px;padding:14px"><header style="display:flex;justify-content:space-between;align-items:center"><b>' + esc(p.name || '') + ' — ' + n + ' رقم</b><button data-close style="border:0;background:#f1f5f9;border-radius:8px;padding:4px 10px">إغلاق</button></header><div style="margin-top:8px">' + codes.map(c => '<button type="button" data-ser-code="' + esc(c) + '" style="display:block;width:100%;text-align:right;direction:ltr;border:1px solid #e2e8f0;background:#fff;border-radius:8px;padding:8px;margin-bottom:5px;font:inherit;cursor:pointer">' + esc(c) + '</button>').join('') + '</div></section>');
          pm.querySelector('[data-close]').onclick = () => pm._gmtClose();
          pm.querySelectorAll('[data-ser-code]').forEach(cb => cb.onclick = async () => { try { const rs = await resolveScanSerial(cb.getAttribute('data-ser-code')); pm._gmtClose(); openScanCard(rs); } catch (e) { apiError('تعذّر فتح الجهاز: ' + e.message); } });
        };
      });
    } catch (_) { /* العدّاد اختياريّ — الفشل ما يكسر الماسح */ }
  }
  const withSerialStock = fn => global.withSerialStock(fn);   /* معرَّفة بـpos.html (كشف الفاتورة بيستعملها كمان) */
  async function openScanCard(result) {
    _asCard = result.serial || result;
    const s = _asCard, history = (() => { let h=s.history; if (typeof h === 'string') { try { h=JSON.parse(h); } catch (_) { h=[]; } } return Array.isArray(h) ? h.slice().sort((a,b)=>Date.parse(b.at||0)-Date.parse(a.at||0)) : []; })();
    const wrong = s.status === 'wrong_branch', unreg = s.status === 'unregistered';
    const status = wrong ? 'تابع لنقطة بيع أخرى' : unreg ? 'رقم غير مسجّل' : (s.status || 'حالة غير معروفة');
    const root = modal('gmt-adminscan-serial-card', '<section style="width:min(520px,100%);max-height:90vh;overflow:auto;background:#fff;border-radius:16px;padding:15px"><header style="display:flex;align-items:center;gap:8px"><b style="font-size:15px;flex:1">جهاز / رقم تسلسلي</b><button data-close style="border:1px solid #cbd5e1;background:#fff;border-radius:8px;padding:6px 9px;font:800 12px Cairo">إغلاق</button></header><div style="margin:12px 0;padding:12px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px"><div dir="ltr" style="font-weight:900;overflow-wrap:anywhere">' + esc(s.code || s.serial_no || '') + '</div><div style="font-weight:800;margin-top:5px">' + esc(s.product_name || (s.product && s.product.name) || 'جهاز غير معروف') + '</div><div style="font-size:12px;color:' + (wrong||unreg?'#b91c1c':'#475569') + ';font-weight:800;margin-top:5px">' + esc(status) + '</div><div style="font-size:12px;margin-top:4px">الزبون: ' + esc(s.customer_name || '—') + ' · الفاتورة: ' + esc(s.sale_inv_number || s.sale_invoice_id || '—') + '</div><div style="font-size:12px">تاريخ البيع: ' + esc(s.sold_at || s.sale_date || '—') + '</div></div><div style="display:flex;gap:7px;flex-wrap:wrap" data-card-actions>' + (!wrong&&!unreg ? '<button data-card="invoice" style="flex:1;border:0;background:#111827;color:#fff;border-radius:9px;padding:9px;font:800 12px Cairo">🧾 الفاتورة</button><button data-card="warranty" style="flex:1;border:1px solid #cbd5e1;background:#fff;border-radius:9px;padding:9px;font:800 12px Cairo">🛡️ الكفالة</button><button data-card="refund" style="flex:1;border:1px solid #fecaca;background:#fff7f7;color:#b91c1c;border-radius:9px;padding:9px;font:800 12px Cairo">↩️ مرتجع</button>' : '') + '</div><div style="margin-top:12px;font-weight:900;font-size:12px">🕘 السجلّ الزمني</div><div style="margin-top:6px">' + (history.length ? history.map(ev=>'<div style="border-top:1px solid #e2e8f0;padding:7px 0;font-size:11px"><b>' + esc(ev.ev || 'حدث') + '</b> · ' + esc(ev.at || '—') + '<div style="color:#64748b">' + esc(ev.ref || '') + ' · ' + esc(ev.by || '') + '</div></div>').join('') : '<div style="font-size:11px;color:#64748b;padding:8px 0">لا توجد أحداث محفوظة في history.</div>') + '</div></section>');
    root.querySelector('[data-close]').onclick = () => root._gmtClose();
    if (s.id && isAdmin()) { const cx = document.createElement('div'); root.querySelector('[data-card-actions]').before(cx); withSerialStock(S => S.mountCard(cx, wrong ? Object.assign({}, s, { status: s.real_status || '' }) : s)); }   /* (INV-F41a) الكلفة الفعلية وتاريخ الشراء (أدمن) + النواقص */
    root.querySelectorAll('[data-card]').forEach(b => b.onclick = async () => {
      const act = b.dataset.card;
      if (act === 'invoice') {
        let inv = null;
        try { if (s.sale_invoice_id) inv = await getInvoiceByValue(s.sale_invoice_id, 'id'); if (!inv && s.sale_inv_number) inv = await getInvoiceByValue(s.sale_inv_number, 'inv_number'); if (inv) { addToHistory(inv); root._gmtClose(); await openInvDetailModal(inv.id); } else apiError('لم نعثر على فاتورة البيع المرتبطة بهذا الجهاز'); }
        catch (e) { apiError('تعذّر جلب الفاتورة: ' + e.message); }
      } else if (act === 'warranty') {
        const W = global.GMT_DB && GMT_DB.WARRANTY; if (!W || !W.url || !W.key) { apiError('تعذّر جلب قسم الكفالة الآن؛ بطاقة الجهاز بقيت مفتوحة'); return; }
        try { const wr = await fetch(W.url + '/rest/v1/warranties?serial_no=eq.' + encodeURIComponent(s.code || '') + '&select=short_id,product_name,status,expiry_date&limit=5', { headers:{ apikey:W.key, Authorization:'Bearer '+W.key } }); if (!wr.ok) throw new Error('HTTP '+wr.status); const wa = await wr.json(); const w = Array.isArray(wa)&&wa[0]; if (w && w.short_id) global.open('guarantee.html?w='+encodeURIComponent(w.short_id),'_blank','noopener'); else { let inv = null; if (s.sale_invoice_id) inv = await getInvoiceByValue(s.sale_invoice_id,'id'); if (!inv && s.sale_inv_number) inv = await getInvoiceByValue(s.sale_inv_number,'inv_number'); if (inv) { addToHistory(inv); await warrantyFromHistory(inv.id); } else apiError('لا توجد كفالة محفوظة ولا فاتورة بيع قابلة للفتح'); } }
        catch (e) { apiError('تعذّر جلب الكفالة: '+e.message); }
      } else if (act === 'refund') {
        try { let inv = null; if (s.sale_invoice_id) inv = await getInvoiceByValue(s.sale_invoice_id,'id'); if (!inv && s.sale_inv_number) inv = await getInvoiceByValue(s.sale_inv_number,'inv_number'); if (inv) { root._gmtClose(); await safeRefundInvoice(inv); } else apiError('فاتورة البيع غير موجودة'); } catch (e) { apiError(e.message); }
      }
    });
  }
  async function addAdminScanValue(value) {
    if (!_as || _asBusy) return; const code = String(value || '').trim(); if (!code) return;
    _asBusy = true;
    try {
      const r = await _as.add(code);
      if (r.type === 'pick') {
        const list = (r.candidates || []).map((c,i)=>'<button data-candidate="'+i+'" style="display:block;width:100%;text-align:right;border:1px solid #cbd5e1;background:#fff;border-radius:8px;padding:8px;margin:4px 0;font:12px Cairo">'+esc(c.code)+' · '+esc(c.kind||'')+' · '+esc(c.why||'')+'</button>').join('');
        const pick = modal('gmt-adminscan-pick','<section style="width:min(440px,100%);background:#fff;border-radius:14px;padding:14px"><b>اختر الرقم الصحيح</b><div style="margin-top:8px">'+list+'</div><button data-close style="margin-top:7px;border:1px solid #cbd5e1;background:#fff;border-radius:8px;padding:8px;font:12px Cairo">إلغاء</button></section>');
        pick.querySelector('[data-close]').onclick=()=>pick.remove();
        pick.querySelectorAll('[data-candidate]').forEach(b=>b.onclick=async()=>{ pick.remove(); const chosen=await _as.choose(r.candidates[Number(b.dataset.candidate)]); await handleAdminScanResult(chosen); });
      } else await handleAdminScanResult(r);
      try { if (navigator.vibrate) navigator.vibrate(r.type === 'unknown' ? [40,35,40] : 25); } catch (_) {}
      try { if (global.GMTSound && GMTSound.play) GMTSound.play(r.type === 'unknown' ? 'error' : 'scan'); } catch (_) {}
      asRender();
    } catch (e) { apiError('تعذّر تحليل المسح: ' + e.message); }
    finally { _asBusy = false; }
  }
  async function handleAdminScanResult(r) {
    if (!r) return;
    if (r.type === 'serial-sold') { await openScanCard(r); return; }
    if (r.type === 'unknown') { const code = r.code || r.raw || ''; asUnknownAdd(code); const root = _asRoot; if (root) root.querySelector('[data-status]').textContent = '❓ قراءة غير معروفة؛ أُبقيت في القائمة الحمراء ويمكن إرسالها للجرد للمراجعة.'; }
    else if (_asRoot) { _asActionKinds.push('known'); _asRoot.querySelector('[data-status]').textContent = r.type === 'dup' ? 'زادت كمية البند الموجود.' : 'أُضيف البند إلى القائمة.'; }
  }
  function openAdminScanner() {
    if (!isAdmin()) return apiError('الماسح الموحّد متاح للأدمن فقط');
    if (!global.GMTAdminScan || !global.GMTSerial) return apiError('نواة الماسح أو محلّل السيريال غير محمّل');
    if (!branch || !branch.key) return apiError('لم يتم تحديد فرع نقطة البيع');
    _as = GMTAdminScan.create({ products: (allProducts || []).filter(p => !p._is_offer), branch: branch.key, resolveSerial: resolveScanSerial });
    _as.registerAction({ id:'count', label:'إرسال البنود إلى الجرد', icon:'📋', when: rows => rows.length > 0, run: async rows => {
      if (typeof _scCounts === 'undefined' || typeof _scPersist !== 'function') throw new Error('شاشة الجرد غير جاهزة');
      const countRows = rows.concat(_asUnknowns.map(x => ({ code: x.code, qty: x.qty })));
      for (const row of countRows) {
        const pid = row.pid != null ? String(row.pid) : (row.product && row.product.id != null ? String(row.product.id) : '');
        if (pid) {
          const old = _scCounts[pid]; let next = Number(row.qty) || 1;
          if (old !== undefined && global.GMTAsk && GMTAsk.choose) {
            const choice = await GMTAsk.choose('للمنتج «' + (row.name || '') + '» يوجد عدّ سابق (' + old + ').', { title:'تحديث العدد في الجرد', choices:[{k:'add',t:'أضف على المعدود',pri:1},{k:'replace',t:'استبدل بالعدد الممسوح'}] });
            if (!choice) continue; next = choice === 'replace' ? next : Number(old) + next;
          } else if (old !== undefined) next = Number(old) + next;
          _scCounts[pid] = next; _scOrder = [pid].concat((_scOrder || []).filter(x=>String(x)!==pid));
        } else {
          const unknown = String(row.code || row.barcode || row.name || '').trim(); if (unknown) _scUnk[unknown] = (Number(_scUnk[unknown]) || 0) + (Number(row.qty) || 1);
        }
      }
      _scPersist();
      _asUnknowns = []; _asUnknownUndo = []; _asActionKinds = []; asUnknownPersist();
      try { if (_asCameraStop) _asCameraStop(); } catch (_) {} _asCameraStop = null;
      const _asModal = document.getElementById('gmt-admin-scanner'); if (_asModal) { if (_asModal._gmtModal) _asModal._gmtModal.close(); else _asModal.remove(); } _asRoot = null;
      openStockCount(); return { added: rows.length };
    }});
    _asRoot = modal('gmt-admin-scanner','<section style="width:min(700px,100%);max-height:94vh;display:flex;flex-direction:column;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 20px 60px #0004"><header style="background:#111827;color:#fff;padding:12px 14px;display:flex;align-items:center;gap:8px"><b style="flex:1">📡 ماسح الأدمن</b><button data-close style="border:1px solid #ffffff66;background:#ffffff16;color:#fff;border-radius:8px;padding:7px 10px;font:800 12px Cairo">→ رجوع</button></header><div style="padding:12px;display:flex;gap:7px"><input data-entry type="search" placeholder="امسح أو اكتب باركود / IMEI / Serial" autocomplete="off" style="min-width:0;flex:1;border:1px solid #cbd5e1;border-radius:10px;padding:11px;font:14px Cairo"><button data-camera style="border:1px solid #cbd5e1;background:#fff;border-radius:10px;padding:0 13px;font-size:20px" title="الكاميرا">▦</button></div><div data-status role="status" style="padding:0 13px 8px;color:#64748b;font-size:11px;min-height:20px">امسح عدة منتجات؛ الماسح لا يغيّر المخزون.</div><div style="padding:0 13px 8px;font-size:12px;font-weight:900" data-count></div><div data-scan-list style="overflow:auto;min-height:120px;max-height:43vh;padding:0 12px 10px"></div><div data-actions style="padding:10px 12px;border-top:1px solid #e2e8f0;display:flex;gap:7px;flex-wrap:wrap"></div><footer style="padding:10px 12px;border-top:1px solid #e2e8f0;display:flex;gap:7px"><button data-undo style="flex:1;border:1px solid #cbd5e1;background:#fff;border-radius:9px;padding:10px;font:800 12px Cairo">تراجع</button><button data-clear style="flex:1;border:1px solid #fecaca;background:#fff7f7;color:#b91c1c;border-radius:9px;padding:10px;font:800 12px Cairo">تفريغ القائمة</button></footer></section>', closeAdminScanner);
    _asRoot.querySelector('[data-close]').onclick = closeAdminScanner;
    const entry = _asRoot.querySelector('[data-entry]');
    entry.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); const v=entry.value; entry.value=''; addAdminScanValue(v); } });
    _asRoot.querySelector('[data-camera]').onclick = () => {
      if (!global.GMTScan || !GMTScan.camera) { _asRoot.querySelector('[data-status]').textContent = 'الكاميرا غير متاحة؛ استخدم قارئ الباركود أو حقل الإدخال.'; return; }
      try { if (_asCameraStop) _asCameraStop(); _asCameraStop = GMTScan.camera(code => addAdminScanValue(code), { continuous:true, title:'📷 امسح المنتجات بالتتابع' }) || null; }
      catch (e) { apiError('تعذّر تشغيل الكاميرا: ' + e.message); }
    };
    _asRoot.querySelector('[data-undo]').onclick = () => {
      const kind = _asActionKinds.pop();
      if (kind === 'unknown') { _asUnknowns = _asUnknownUndo.pop() || []; asUnknownPersist(); asRender(); }
      else if (kind === 'both-known') { _as.undo(); _asUnknowns = _asUnknownUndo.pop() || []; asUnknownPersist(); asRender(); }
      else if (kind === 'both-unknown') { _asUnknowns = _asUnknownUndo.pop() || []; asUnknownPersist(); asRender(); }
      else if (kind === 'known' || _as.undo()) { if (kind !== 'known') _asActionKinds = []; asRender(); }
      else apiError('لا يوجد إجراء للتراجع عنه');
    };
    _asRoot.querySelector('[data-clear]').onclick = async () => { if (!_as.list().length && !_asUnknowns.length) return apiError('القائمة فارغة'); const ok = global.GMTAsk ? await GMTAsk.confirm('تفريغ قائمة المسح؟ ستُحذف المسودة المحلية لهذا الفرع.',{title:'تأكيد التفريغ',danger:true}) : confirm('تفريغ قائمة المسح؟'); if (ok) { _asUnknownUndo.push(_asUnknowns.map(x=>({...x}))); _asActionKinds.push(_as.list().length ? 'both-known' : 'both-unknown'); _as.clear(); _asUnknowns=[]; asUnknownPersist(); asRender(); } };
    _asRoot.querySelector('[data-scan-list]').addEventListener('click', e => {
      const u=e.target.closest('[data-unknown-row]');
      if (u) { const i=Number(u.dataset.i),x=_asUnknowns[i]; if(!x)return; _asUnknownUndo.push(_asUnknowns.map(v=>({...v}))); _asActionKinds.push('unknown'); if(u.dataset.unknownRow==='inc')x.qty++; else if(u.dataset.unknownRow==='dec')x.qty=Math.max(0,Number(x.qty)-1); else _asUnknowns.splice(i,1); _asUnknowns=_asUnknowns.filter(v=>Number(v.qty)>0); asUnknownPersist(); asRender(); return; }
      const b=e.target.closest('[data-row]'); if (!b) return; const k=b.dataset.key; _asActionKinds.push('known'); if(b.dataset.row==='inc')_as.inc(k); else if(b.dataset.row==='dec')_as.dec(k); else _as.remove(k); asRender();
    });
    _asRoot.querySelector('[data-actions]').addEventListener('click', async e => { const b=e.target.closest('[data-run]'); if(!b)return; _asBusy=true; try { const r=await _as.runAction(b.dataset.run); if(!r.ok) apiError('تعذّر تنفيذ الإجراء: '+r.error); else if(b.dataset.run!=='count') showToast('تم تنفيذ الإجراء','ok'); } finally { _asBusy=false; if(_asRoot)asRender(); } });
    asRender(); setTimeout(()=>entry.focus(),100);
  }
  global.openAdminScanner = openAdminScanner;

  /* POS-D06b: نقل مستقلّ؛ مسودّة منفصلة عن _sc*، والتنفيذ حصراً عبر GMTStock.createTransfer. */
  let _stRows = [], _stUnknown = [], _stBranches = [], _stFrom = '', _stTo = '', _stBusy = false, _stCamStop = null, _stRoot = null;
  function stKey() { return 'gmt_pos_scan_transfer_' + _stFrom + '_' + _stTo; }
  function stPersist() { try { localStorage.setItem(stKey(), JSON.stringify({rows:_stRows,unknown:_stUnknown})); } catch (_) {} }
  function stRestore() { try { const x=JSON.parse(localStorage.getItem(stKey())||'{}'); _stRows=Array.isArray(x.rows)?x.rows:[]; _stUnknown=Array.isArray(x.unknown)?x.unknown:[]; } catch (_) { _stRows=[]; _stUnknown=[]; } }
  function stRender() {
    if (!_stRoot || !_stRoot.isConnected) return;
    const units=_stRows.reduce((n,x)=>n+Number(x.qty||0),0);
    _stRoot.querySelector('[data-st-count]').textContent = _stRows.length + ' صنف · ' + units + ' قطعة';
    _stRoot.querySelector('[data-st-rows]').innerHTML = _stRows.map((x,i)=>'<div style="display:flex;gap:7px;align-items:center;border:1px solid #e2e8f0;border-radius:9px;padding:8px;margin:5px 0"><div style="min-width:0;flex:1"><b style="font-size:12px">'+esc(x.name)+'</b><small style="display:block;color:#64748b;direction:ltr">'+esc(x.barcode)+'</small></div><button data-st="dec" data-i="'+i+'">−</button><input data-st="qty" data-i="'+i+'" type="number" min="1" value="'+Number(x.qty||1)+'" style="width:54px;padding:5px;border:1px solid #cbd5e1;border-radius:7px"><button data-st="inc" data-i="'+i+'">+</button><button data-st="del" data-i="'+i+'" style="color:#b91c1c">حذف</button></div>').join('') || '<div style="padding:18px;text-align:center;color:#64748b">لم تُضف أي قطعة بعد.</div>';
    _stRoot.querySelector('[data-st-unknown]').innerHTML = _stUnknown.map(x=>'<div style="padding:6px 8px;margin:4px 0;background:#fff1f2;color:#b91c1c;border:1px solid #fecaca;border-radius:8px;font-size:11px">❓ غير معروف: <span dir="ltr">'+esc(x)+'</span> — لم يُدرج في الفاتورة</div>').join('');
  }
  function stAdd(code) {
    const q=String(code||'').trim(); if(!q||!_stRoot)return;
    let hits=(allProducts||[]).filter(p=>!p._is_offer && String(p.barcode||'').trim()===q);
    if (!hits.length && global.GMTSuggest && GMTSuggest.hitsProduct) hits=(allProducts||[]).filter(p=>!p._is_offer && GMTSuggest.hitsProduct(q.toLowerCase(),p));
    const p=hits[0];
    if(!p){ if(!_stUnknown.includes(q))_stUnknown.unshift(q); stRender(); stPersist(); _stRoot.querySelector('[data-st-msg]').textContent='هذا الباركود غير معروف؛ لم نضفه إلى الفاتورة.'; try{if(navigator.vibrate)navigator.vibrate([40,40,40]);}catch(_){} return; }
    const old=_stRows.find(x=>String(x.id)===String(p.id)); if(old){old.qty=Number(old.qty||0)+1; _stRows=[old].concat(_stRows.filter(x=>x!==old));} else _stRows.unshift({id:p.id,name:p.name,barcode:p.barcode||q,image_url:p.image_url||null,qty:1,unit_cost:Number(p.cost_price)||0,sale_price:Number(p.price)||0});
    stPersist(); stRender(); _stRoot.querySelector('[data-st-msg]').textContent='أُضيف: '+(p.name||q); try{if(navigator.vibrate)navigator.vibrate(25);if(global.GMTSound&&GMTSound.play)GMTSound.play('scan');}catch(_){}
  }
  async function openScanTransfer() {
    if (!isAdmin()) return apiError('نقل المخزون بالمسح متاح للأدمن فقط');
    if (!global.GMTStock || typeof GMTStock.createTransfer !== 'function') return apiError('مسار نقل المخزون غير محمّل؛ لم يتم إنشاء أي فاتورة');
    if (!branch || !branch.key) return apiError('اختر فرع نقطة البيع أولاً');
    _stBusy=false; _stFrom=String(branch.key); _stTo=String(branch.key); _stRows=[]; _stUnknown=[];
    const root=modal('gmt-scan-transfer','<section style="width:min(720px,100%);max-height:94vh;display:flex;flex-direction:column;background:#fff;border-radius:16px;overflow:hidden"><header style="background:#111827;color:#fff;padding:12px;display:flex;align-items:center;gap:8px"><b style="flex:1">🔁 نقل بالمسح</b><button data-st-close style="background:#ffffff20;color:#fff;border:1px solid #ffffff66;border-radius:8px;padding:7px 10px">→ رجوع</button></header><div style="padding:12px;display:grid;grid-template-columns:1fr 1fr;gap:8px"><label style="font-size:11px;font-weight:800">من فرع<select data-from style="display:block;width:100%;padding:9px;border:1px solid #cbd5e1;border-radius:8px;font:12px Cairo"></select></label><label style="font-size:11px;font-weight:800">إلى فرع<select data-to style="display:block;width:100%;padding:9px;border:1px solid #cbd5e1;border-radius:8px;font:12px Cairo"></select></label></div><div style="padding:0 12px 9px;display:flex;gap:7px"><input data-st-entry placeholder="امسح الباركود ثم Enter" style="min-width:0;flex:1;padding:10px;border:1px solid #cbd5e1;border-radius:9px;font:14px Cairo"><button data-st-camera title="الكاميرا" style="border:1px solid #cbd5e1;border-radius:9px;background:#fff;padding:0 13px">▦</button></div><div data-st-msg style="padding:0 12px 6px;min-height:20px;color:#64748b;font-size:11px"></div><div data-st-count style="padding:0 12px 8px;font-weight:900;font-size:12px"></div><div data-st-unknown style="padding:0 12px;max-height:80px;overflow:auto"></div><div data-st-rows style="padding:0 12px 10px;overflow:auto;min-height:100px;max-height:42vh"></div><footer style="padding:10px 12px;border-top:1px solid #e2e8f0;display:flex;gap:7px"><button data-st-create style="flex:1;border:0;border-radius:9px;background:#15803d;color:#fff;padding:11px;font:900 12px Cairo">✅ أنشئ فاتورة النقل</button><button data-st-clear style="border:1px solid #cbd5e1;border-radius:9px;background:#fff;padding:11px;font:800 12px Cairo">تفريغ</button></footer></section>');
    _stRoot=root;
    const d=CONFIG.SUPABASE_URL+'/rest/v1/inv_columns?is_branch=eq.true&select=key_name,display_name&order=sort_order.asc';
    try{const r=await sbFetchTimeout(d,{headers:sbHeaders()},8000);if(!r.ok)throw new Error('HTTP '+r.status);_stBranches=await r.json();if(!Array.isArray(_stBranches))_stBranches=[];}catch(e){_stBranches=[];root.querySelector('[data-st-msg]').textContent='تعذّر تحميل قائمة الفروع: '+e.message;}
    if(!_stBranches.some(x=>x.key_name===branch.key))_stBranches.unshift({key_name:branch.key,display_name:branch.name||branch.key});
    const opt=_stBranches.map(x=>'<option value="'+esc(x.key_name)+'">'+esc(x.display_name||x.key_name)+'</option>').join('');
    root.querySelector('[data-from]').innerHTML=opt;root.querySelector('[data-to]').innerHTML=opt;root.querySelector('[data-to]').value=branch.key;
    const reload=()=>{_stFrom=root.querySelector('[data-from]').value;_stTo=root.querySelector('[data-to]').value;stRestore();stRender();};
    root.querySelector('[data-from]').onchange=reload;root.querySelector('[data-to]').onchange=reload;reload();
    const entry=root.querySelector('[data-st-entry]');entry.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();const q=entry.value;entry.value='';stAdd(q);}});
    root.querySelector('[data-st-rows]').addEventListener('click',e=>{const b=e.target.closest('[data-st]');if(!b)return;const i=Number(b.dataset.i),x=_stRows[i];if(!x)return;if(b.dataset.st==='inc')x.qty++;else if(b.dataset.st==='dec')x.qty=Math.max(1,Number(x.qty)-1);else if(b.dataset.st==='del')_stRows.splice(i,1);stPersist();stRender();});
    root.querySelector('[data-st-rows]').addEventListener('change',e=>{const inp=e.target.closest('[data-st="qty"]');if(!inp)return;const x=_stRows[Number(inp.dataset.i)];if(x)x.qty=Math.max(1,Math.floor(Number(inp.value)||1));stPersist();stRender();});
    root.querySelector('[data-st-camera]').onclick=()=>{if(!global.GMTScan||!GMTScan.camera){root.querySelector('[data-st-msg]').textContent='الكاميرا غير متاحة؛ استخدم قارئ الباركود.';return;}try{if(_stCamStop)_stCamStop();_stCamStop=GMTScan.camera(stAdd,{continuous:true,title:'امسح منتجات النقل بالتتابع'})||null;}catch(e){apiError(e.message);}};
    root.querySelector('[data-st-close]').onclick=()=>{if(_stCamStop)_stCamStop();root._gmtClose();};
    root.querySelector('[data-st-clear]').onclick=async()=>{/* SH-F08: تفريغ محلّي قابل للاسترجاع ⇒ فوراً + «↶ تراجع»؛ بدون المكوّن ⇒ التأكيد القديم */const U=global.GMTUndoCore;if(U&&U.act){if(!_stRows.length&&!_stUnknown.length)return;const sr=_stRows,su=_stUnknown;U.act('pos-transfer',{label:'تفريغ قائمة النقل',run:()=>{_stRows=[];_stUnknown=[];stPersist();stRender();},undo:()=>{_stRows=sr;_stUnknown=su;stPersist();stRender();}},{seconds:10});return;}const ok=global.GMTAsk?await GMTAsk.confirm('تفريغ قائمة النقل الحالية؟',{title:'تأكيد',danger:true}):confirm('تفريغ قائمة النقل؟');if(ok){_stRows=[];_stUnknown=[];stPersist();stRender();}};
    root.querySelector('[data-st-create]').onclick=async()=>{
      if(_stBusy)return; if(!_stRows.length)return apiError('امسح منتجاً واحداً على الأقل'); if(!_stFrom||!_stTo||_stFrom===_stTo)return apiError('يجب اختيار فرعين مختلفين');
      const from=_stBranches.find(x=>x.key_name===_stFrom)||{},to=_stBranches.find(x=>x.key_name===_stTo)||{};
      const units=_stRows.reduce((n,x)=>n+Number(x.qty||0),0);const ok=global.GMTAsk?await GMTAsk.confirm('إنشاء نقل من '+(from.display_name||from.key_name)+' إلى '+(to.display_name||to.key_name)+'؟\n'+_stRows.length+' صنف · '+units+' قطعة',{title:'تأكيد فاتورة النقل',okText:'إنشاء'}):confirm('إنشاء فاتورة النقل؟');if(!ok)return;
      _stBusy=true;const btn=root.querySelector('[data-st-create]');btn.disabled=true;btn.textContent='جارٍ إنشاء النقل…';
      try{
        const res=await GMTStock.createTransfer({from:_stFrom,fromName:from.display_name||_stFrom,to:_stTo,toName:to.display_name||_stTo,items:_stRows.map(x=>({id:x.id,name:x.name,barcode:x.barcode,image_url:x.image_url,qty:Number(x.qty),unit_cost:Number(x.unit_cost)||0,sale_price:Number(x.sale_price)||0})),creator:(global.GMTRole&&GMTRole.name&&GMTRole.name())||(currentUser&&currentUser.display_name)||'الأدمن',title:'نقل بالمسح من نقطة البيع'});
        if(!res||!res.ok)throw new Error(res&&res.error||'لم تنشأ فاتورة النقل');
        const failed=Array.isArray(res.failedItems)?res.failedItems:[];try{localStorage.removeItem(stKey());}catch(_){} _stRows=[];_stUnknown=[];stRender();
        btn.textContent='✅ تم إنشاء النقل';root.querySelector('[data-st-msg]').innerHTML='<b style="color:#047857">✅ فاتورة نقل #'+esc(res.transfer&&res.transfer.transfer_number||res.transfer&&res.transfer.id||'—')+'</b>'+(failed.length?'<div style="color:#b91c1c;margin-top:6px">تحتاج هذه البنود إلى تسوية: '+failed.map(x=>esc(x.name||x.product_name||x.id||'بند')).join('، ')+'</div>':'');
        showToast('تم إنشاء فاتورة النقل','ok');
      }catch(e){btn.disabled=false;btn.textContent='✅ أنشئ فاتورة النقل';apiError('فشل إنشاء فاتورة النقل: '+e.message);}finally{_stBusy=false;}
    };
    setTimeout(()=>entry.focus(),100);
  }
  global.openScanTransfer = openScanTransfer;
  global.GMTPosScanTools = true;

})(typeof window !== 'undefined' ? window : globalThis);
