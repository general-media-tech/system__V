/* ═════════════════════════════════════════════════════════════════════
   gmt-inbound.js — 📥 «الشحنات اللي لازم نستلمها» بصفحة الأوردرات (ORD-F16 · المالك seq B1265)
   «هي ايصال الشحن تبعها لحتى نتابعها من الاوردرات في الشحنات اللي لازم نحن نستلمها»
   الأوردرات = شحنات طالعة للزبون · هون: مشترياتنا الجاية إلنا (فاتورة شراء «لسّا ما استلمت» + استيراد بالطريق).
   - (المالك seq B1268 «فواتير الاستيراد ما لازم تدخل في الاوردرات لا تخبّص») ⇐ مشتريات محلّية بس (inv_type=instant) — الاستيراد (الصين/أوروبا) مكانه المشتريات ⇐ «🚢 الشحنات»
   - المصدر: import_log status=transit (ما في جدول جديد) · الشركة والرقم من الفاتورة (shipping_company · tracking_number).
   - الحالة الحيّة من موقع الشركة (المفتي · سات · بابل) بنفس قارئ الأوردرات (carrierFetch) — بلا تخزين.
   - الاستلام نفسه بيضلّ بالمشتريات («📦 استلمت» ⇐ المخزون مرّة وحدة) — هون عرض وربط بس.
   GMTInbound.load() ⇒ rows · GMTInbound.strip(el) · GMTInbound.open() · GMTInbound.providerOf(co) · GMTInbound.stageOf(live)
   ═════════════════════════════════════════════════════════════════════ */
(function (g) {
  'use strict';
  if (g.GMTInbound) return;
  var doc = g.document;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function r2(n) { return Math.round((Number(n) || 0) * 100) / 100; }
  function providerOf(co) {
    var c = String(co || '');
    if (/مفت/.test(c)) return 'mufti';
    if (/(^|\s)(سات|sat)(\s|$)|sat[ -]?cargo/i.test(c)) return 'sat';
    if (/بابل|babel/i.test(c)) return 'babel';
    return null;
  }
  /* المرحلة من ردّ الشركة: road بالطريق · branch وصلت فرع الوجهة (روح استلمها) · got انسلّمت · ret مرتجع · nf الرقم مو موجود */
  function stageOf(r) {
    if (!r) return null;
    if (r.cls && !r.steps && r.provider) return r.cls;   /* محفوظة من الفحص الدوري */
    try { if (g.GMTMuftiLive && GMTMuftiLive.cls) return GMTMuftiLive.cls(r); } catch (_) {}
    var lv = Number(r.level) || 0; return !r.found ? 'nf' : lv >= 4 ? 'got' : lv === 3 ? 'branch' : 'road';
  }
  var STAGE = { road: ['🚚 بالطريق', '#e0e7ff', '#1f348f'], branch: ['📍 وصلت فرع الوجهة — روح استلمها', '#fee2e2', '#b91c1c'], got: ['✅ انسلّمت (حسب الشركة) — أكّد الاستلام', '#dcfce7', '#166534'],
    ret: ['⚠️ مرتجع عند الشركة', '#ffedd5', '#9a3412'], nf: ['❔ الرقم مو موجود عند الشركة', '#f1f5f9', '#475569'], err: ['⚠️ ما قدرنا نقرا الحالة هلّق', '#f1f5f9', '#475569'], wait: ['⏳ عم نقرا…', '#f1f5f9', '#475569'] };
  var ROWS = [], LIVE = {}, BUSY = false;
  function db() { var M = g.GMT_DB && g.GMT_DB.MAIN; if (M && M.url) return M; throw new Error('إعدادات القاعدة غير محمّلة'); }
  function hdr(M) { return g.GMT_DB && GMT_DB.headers ? GMT_DB.headers(M) : { apikey: M.key, Authorization: 'Bearer ' + M.key }; }
  async function load() {
    var M = db();
    var r = await fetch(M.url + '/rest/v1/import_log?status=eq.transit&inv_type=eq.instant&select=id,inv_number,inv_type,supplier,inv_date,eta_date,total_amount,cash_payment,currency,shipping_company,tracking_number,dest_branch,items_count,total_qty,carrier_live&order=inv_date.desc&limit=200', { headers: hdr(M), cache: 'no-store' });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    ROWS = (await r.json()) || []; return ROWS;
  }
  /* الحالة الحيّة: رقم واحد لكلّ شركة بطلب (١٠ بالدفعة) — نفس قارئ الأوردرات */
  async function liveAll() {
    var by = {}; ROWS.forEach(function (x) { var pv = providerOf(x.shipping_company), n = String(x.tracking_number || '').trim(); if (pv && n) (by[pv] = by[pv] || []).push(n); });
    for (var pv in by) {
      var nums = by[pv].filter(function (n, i, a) { return a.indexOf(n) === i; });
      for (var i = 0; i < nums.length; i += 10) {
        try {
          var m = pv === 'mufti' && g.GMTMuftiLive ? await GMTMuftiLive.fetch(nums.slice(i, i + 10)) : (typeof g.carrierFetch === 'function' ? await g.carrierFetch(pv, nums.slice(i, i + 10)) : {});
          Object.keys(m || {}).forEach(function (k) { LIVE[pv + ':' + String(k).replace(/\D/g, '') ] = m[k]; LIVE[pv + ':' + k] = m[k]; });
        } catch (_) { nums.slice(i, i + 10).forEach(function (n) { LIVE[pv + ':' + n] = { __err: 1 }; }); }
      }
    }
  }
  function liveOf(x) { var pv = providerOf(x.shipping_company), n = String(x.tracking_number || '').trim(), st = x.carrier_live && x.carrier_live.cls ? x.carrier_live : null; var fresh = pv && n ? (LIVE[pv + ':' + n] || LIVE[pv + ':' + n.replace(/\D/g, '')] || null) : null; if (fresh && !fresh.__err) return fresh; return st || fresh; }   /* (B1267) القراءة الحيّة أوّلاً · فشلت أو ما في ⇐ آخر حالة حفظها الفحص الدوري (gmt_inbound_sweep كلّ ١٥ د) */
  function dig(n) { return String(n || '').replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); }).replace(/\D/g, ''); }
  /* (seq B1266) «اذا ما حطينا ايصال شحن معناها لسه ما انشحنت» ⇐ بلا رقم = لسّا ما انشحنت · الرقم بينحطّ من هون أو من الماسح */
  function byTracking(n) { var d = dig(n); if (d.length < 4) return null; return ROWS.find(function (x) { return dig(x.tracking_number) === d; }) || null; }
  function pendingShip() { return ROWS.filter(function (x) { return !String(x.tracking_number || '').trim(); }); }
  async function uploadDoc(invId, file, note) {
    var M = db(), ext = ((String(file.name || '').match(/\.([a-z0-9]{1,5})$/i) || [])[1] || 'jpg').toLowerCase();
    var path = 'po/inv-' + String(invId).replace(/[^0-9]/g, '') + '/' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8) + '.' + ext;
    var r = await fetch(M.url + '/storage/v1/object/po-docs/' + path, { method: 'POST', headers: { apikey: M.key, Authorization: 'Bearer ' + M.key, 'Content-Type': file.type || 'image/jpeg', 'x-upsert': 'false' }, body: file });
    if (!r.ok) throw new Error('رفع الصورة HTTP ' + r.status);
    var who = ''; try { who = (g.GMTRole && GMTRole.name && GMTRole.name()) || localStorage.getItem('gmt_operator_name') || ''; } catch (_) {}
    await fetch(M.url + '/rest/v1/gmt_po_docs', { method: 'POST', headers: Object.assign({ 'Content-Type': 'application/json', Prefer: 'return=minimal' }, hdr(M)), body: JSON.stringify({ invoice_id: invId, kind: 'receipt', name: String(file.name || 'إيصال الشحن').slice(0, 200), path: path, size: file.size || null, mime: file.type || null, note: note || null, uploaded_by: who || null }) });
  }
  /* ربط إيصال شحن بفاتورة شراء: الشركة + الرقم (+ الصورة بمستندات الفاتورة — الدلو الخاصّ) */
  async function attach(invId, v) {
    var M = db(), num = dig(v.number) || String(v.number || '').trim(), co = String(v.company || '').trim() || 'المفتي';
    if (!num) throw new Error('ما في رقم إيصال');
    var r = await fetch(M.url + '/rest/v1/import_log?id=eq.' + encodeURIComponent(invId), { method: 'PATCH', headers: Object.assign({ 'Content-Type': 'application/json', Prefer: 'return=representation' }, hdr(M)), body: JSON.stringify({ shipping_company: co, tracking_number: num, updated_at: new Date().toISOString() }) });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    var x = ROWS.find(function (y) { return String(y.id) === String(invId); }); if (x) { x.shipping_company = co; x.tracking_number = num; }
    if (v.file) { try { await uploadDoc(invId, v.file, 'إيصال شحن ' + co + ' ' + num + ' (من الأوردرات)'); } catch (e) { try { g.showToast && showToast('⚠️ الرقم انربط بس الصورة ما انرفعت: ' + e.message, 'err'); } catch (_) {} } }
    try { g.GMTAudit && GMTAudit.log({ action: 'po_ship_link', entity: 'import_log', entityId: String(invId), entityName: x ? x.inv_number : '', newValue: co + ' ' + num, sovereign: false }); } catch (_) {}
    return { company: co, number: num };
  }
  /* الماسح: قراءة رقم الإيصال (المفتي · القدموس · مسارات) — الرقم من القراءة بس إذا مؤكّد، وإلّا بيسألك */
  async function readFile(file) {
    var out = { number: '', company: '' };
    try { if (g.GMTReceipt && GMTReceipt.readMufti) { var r = await GMTReceipt.readMufti(file, {}); var T = r.tracking || {}; out.number = T.number || ''; out.company = (r.other && r.other.company) || (r.company && r.company !== 'المفتي' ? r.company : '') || (out.number ? 'المفتي' : ''); } } catch (_) {}
    return out;
  }
  async function askNumber(def, title) {
    if (!g.GMTAsk || !GMTAsk.form) return null;
    return GMTAsk.form(title || 'رقم إيصال الشحن', { title: '🚚 إيصال الشحن', okText: '✅ اربط', fields: [
      { k: 'company', label: 'شركة الشحن', options: ['المفتي', 'سات', 'بابل', 'القدموس', 'مسارات', 'هافال', 'الرافدين', 'شوفير'].map(function (c) { return { v: c, t: c }; }), value: (def && def.company) || 'المفتي' },
      { k: 'number', label: 'رقم الإيصال / التتبّع', value: (def && def.number) || '', dir: 'ltr' }] });
  }
  async function linkFile(invId, file) {
    var got = file ? await readFile(file) : { number: '', company: '' };
    var v = await askNumber(got, got.number ? 'الماسح قرا الرقم ' + got.number + ' — صح؟ (عدّله إذا لزم)' : (file ? 'ما قدرت إقرا الرقم من الصورة — اكتبه' : 'اكتب شركة الشحن ورقم الإيصال'));
    if (!v || !String(v.number || '').trim()) return null;
    var dupO = byTracking(v.number); if (dupO && String(dupO.id) !== String(invId)) { try { GMTAsk.alert('الرقم ' + v.number + ' مربوط أصلاً بفاتورة ' + (dupO.inv_number || '#' + dupO.id)); } catch (_) {} return null; }
    var res = await attach(invId, { company: v.company, number: v.number, file: file });
    try { g.showToast && showToast('🔗 انربط إيصال ' + res.company + ' ' + res.number + ' بالفاتورة — صار بالطريق ومتابَع', 'ok'); } catch (_) {}
    return res;
  }
  /* من «📥 إدخال الإيصالات» بالأوردرات: إيصال مو لزبون ⇐ «📥 شحنة جاية إلنا» ⇐ اختار الفاتورة */
  async function linkFromBatch(file, read) {
    await load(); var P = pendingShip();
    if (!P.length) { try { GMTAsk.alert('ما في فاتورة شراء «لسّا ما انشحنت» — سجّل الفاتورة بالمشتريات أوّلاً («🕓 لسّا ما استلمت»)'); } catch (_) {} return null; }
    var num = (read && (read.number || (read.tracking && read.tracking.number))) || '';
    var v = await GMTAsk.form('هاد إيصال شحنة جاية إلنا — لأيّ فاتورة شراء؟', { title: '📥 شحنة جاية إلنا', okText: '✅ اربط', fields: [
      { k: 'inv', label: 'فاتورة الشراء', options: P.map(function (x) { return { v: x.id, t: (x.inv_number || '#' + x.id) + ' · ' + (x.supplier || '') + ' · ' + String(x.inv_date || '').slice(0, 10) + ' · ' + r2(x.total_amount) + '$' }; }) },
      { k: 'company', label: 'شركة الشحن', options: ['المفتي', 'سات', 'بابل', 'القدموس', 'مسارات', 'هافال', 'الرافدين', 'شوفير'].map(function (c) { return { v: c, t: c }; }), value: (read && read.company) || 'المفتي' },
      { k: 'number', label: 'رقم الإيصال', value: num, dir: 'ltr' }] });
    if (!v || !v.inv || !String(v.number || '').trim()) return null;
    var res = await attach(v.inv, { company: v.company, number: v.number, file: file });
    var x = ROWS.find(function (y) { return String(y.id) === String(v.inv); });
    return { inv: x, company: res.company, number: res.number };
  }
  function kindLbl(x) { return x.inv_type === 'instant' ? 'شراء محلّي' : x.inv_type === 'china' ? 'استيراد الصين' : x.inv_type === 'germany' ? 'استيراد أوروبا' : 'شراء'; }
  function summary() {
    var n = ROWS.length, arrived = ROWS.filter(function (x) { var st = stageOf(liveOf(x)); return st === 'branch' || st === 'got'; }).length;
    return { n: n, arrived: arrived };
  }
  /* ══ (seq B1267 «المربع اللي فوق يصير فيه اشعارات — اللي وصلت ولسّه بدنا ننقله … والمرتجعات او الفواتير المشتريه وصلت بانتظار الاستلام»)
     المربّع فوق التبويبات = «📥 لازم نستلم»: كلّ شي جاي إلنا — مشتريات ومرتجعات — بسطور إشعار:
     🔴 أحمر = شغلة عليك هلّق (وصلت ⇐ روح استلمها) · رمادي = للعلم (بالطريق · لسّا ما انشحنت). الضغط بياخدك لمكانها. ══ */
  function returnsNow() {
    var O = (typeof g.orders !== 'undefined' && Array.isArray(g.orders)) ? g.orders : (function () { try { return orders; } catch (_) { return []; } })();
    var act = function (o) { try { return o.status !== 'returned' && returnActive(o); } catch (_) { return false; } }, st = function (o) { try { return returnStageOf(o); } catch (_) { return 'transit'; } };
    var R = (O || []).filter(function (o) { return o && !o.is_deleted && act(o); });
    return { atOffice: R.filter(function (o) { return st(o) === 'arrived'; }).length, onWay: R.filter(function (o) { return st(o) === 'transit'; }).length };
  }
  function lines() {
    var L = [], arr = 0, road = 0, unshipped = 0;
    ROWS.forEach(function (x) { var st = stageOf(liveOf(x)); if (st === 'branch' || st === 'got') arr++; else if (String(x.tracking_number || '').trim()) road++; else unshipped++; });
    var R = returnsNow();
    if (arr) L.push({ red: 1, k: 'po_arr', ic: '📦', t: arr + ' شحنة مشتريات وصلت فرع الشركة — روح استلمها', go: 'inbound' });
    if (R.atOffice) L.push({ red: 1, k: 'ret_arr', ic: '↩️', t: R.atOffice + ' مرتجع وصل لمكتب الشحن — روح استلمه', go: 'returned' });
    if (road) L.push({ k: 'po_road', ic: '🚚', t: road + ' شحنة مشتريات بالطريق إلنا', go: 'inbound' });
    if (R.onWay) L.push({ k: 'ret_road', ic: '↩️', t: R.onWay + ' مرتجع بالطريق إلنا', go: 'returned' });
    if (unshipped) L.push({ k: 'po_wait', ic: '🕓', t: unshipped + ' فاتورة شراء لسّا ما انشحنت (بلا إيصال)', go: 'inbound' });
    return L;
  }
  function summary() {
    var n = ROWS.length, arrived = ROWS.filter(function (x) { var st = stageOf(liveOf(x)); return st === 'branch' || st === 'got'; }).length;
    var R = returnsNow(); return { n: n, arrived: arrived, retArrived: R.atOffice, retOnWay: R.onWay };
  }
  function strip(el) {
    if (!el) return; var L = lines();
    if (!L.length) { el.innerHTML = ''; el.style.display = 'none'; return; }
    var red = L.filter(function (x) { return x.red; }).length;
    el.style.display = '';
    el.innerHTML = '<div data-inbound-box style="border:1.5px solid ' + (red ? '#fca5a5' : '#c7d2fe') + ';background:' + (red ? '#fef2f2' : '#eef2ff') + ';border-radius:14px;padding:8px 10px">' +
      '<div style="display:flex;align-items:center;gap:6px;font-size:13px;font-weight:900;color:' + (red ? '#b91c1c' : '#3730a3') + ';margin-bottom:4px"><span style="font-size:17px">📥</span><span style="flex:1">لازم نستلم</span>' +
      (red ? '<span style="background:#dc2626;color:#fff;border-radius:999px;min-width:20px;height:20px;display:inline-flex;align-items:center;justify-content:center;font-size:11px;padding:0 6px">' + red + '</span>' : '') + '</div>' +
      L.map(function (x) { return '<button type="button" data-inbound-go="' + x.go + '" data-inbound-k="' + x.k + '" style="display:flex;width:100%;align-items:center;gap:6px;border:0;background:' + (x.red ? '#fff' : 'transparent') + ';border-radius:10px;padding:6px 8px;margin-top:3px;font:inherit;font-size:12.5px;font-weight:' + (x.red ? 900 : 700) + ';color:' + (x.red ? '#b91c1c' : '#475569') + ';cursor:pointer;text-align:right">' +
        (x.red ? '🔴 ' : '') + x.ic + ' <span style="flex:1">' + esc(x.t) + '</span><span style="opacity:.5">‹</span></button>'; }).join('') + '</div>';
    [].forEach.call(el.querySelectorAll('[data-inbound-go]'), function (b) { b.onclick = function () { var go = b.getAttribute('data-inbound-go'); if (go === 'returned') { try { switchTab('returned'); var t = doc.getElementById('tab-returned'); if (t && t.scrollIntoView) t.scrollIntoView({ block: 'nearest' }); } catch (_) {} } else { try { switchTab('inbound'); var ti = doc.getElementById('tab-inbound'); if (ti && ti.scrollIntoView) ti.scrollIntoView({ block: 'nearest', inline: 'center' }); } catch (_) { open(); } } }; });
  }
  function rowHTML(x) {
    var pv = providerOf(x.shipping_company), L = liveOf(x), st = pv && x.tracking_number ? (L ? (L.__err ? 'err' : stageOf(L)) : 'wait') : null, S = st ? (STAGE[st] || STAGE.err) : null;
    var url = null; try { if (x.tracking_number && g.GMTOffices && GMTOffices.trackUrlOf) url = GMTOffices.trackUrlOf(x.shipping_company, x.tracking_number); } catch (_) {}
    var due = r2((Number(x.total_amount) || 0) - (Number(x.cash_payment) || 0));
    return '<div data-inbound-row="' + esc(x.id) + '" style="border:1px solid #e5e7eb;border-radius:14px;padding:10px 12px;margin-top:8px;background:#fff">' +
      '<div style="display:flex;gap:8px;align-items:flex-start"><div style="flex:1;min-width:0"><div style="font-weight:900;font-size:14px">🏭 ' + esc(x.supplier || 'مورّد') + '</div>' +
      '<div style="font-size:12px;color:#64748b;margin-top:2px">' + esc(kindLbl(x)) + ' · ' + esc(x.inv_number || '#' + x.id) + ' · ' + esc(String(x.inv_date || '').slice(0, 10)) + ' · ' + (Number(x.total_qty) || 0) + ' قطعة · ' + r2(x.total_amount).toFixed(2) + '$' + (due > 0.005 ? ' · <b style="color:#b91c1c">علينا ' + due.toFixed(2) + '$</b>' : '') + '</div>' +
      (x.shipping_company || x.tracking_number ? '<div style="font-size:12.5px;margin-top:4px">🚚 ' + esc(x.shipping_company || 'شركة؟') + (x.tracking_number ? ' · رقم <b dir="ltr">' + esc(x.tracking_number) + '</b>' : ' · <span style="color:#b45309">بلا رقم تتبّع</span>') + '</div>'
        : '<div style="font-size:12px;color:#b45309;margin-top:4px">' + (x.inv_type === 'instant' ? '🕓 لسّا ما انشحنت — ما في إيصال شحن (حطّه لمّا يبعتوها)' : (x.eta_date ? '📅 الوصول المتوقّع ' + esc(x.eta_date) : '🚢 بالطريق (شحنات الاستيراد بالمشتريات)')) + '</div>') +
      '</div></div>' +
      (S ? '<div data-inbound-stage="' + esc(st) + '" style="margin-top:6px;border-radius:10px;padding:6px 10px;background:' + S[1] + ';color:' + S[2] + ';font-size:12.5px;font-weight:900">' + S[0] + (L && L.status ? '<div style="font-weight:700;font-size:12px;margin-top:2px">' + esc(L.status) + (L.status_at ? ' <span dir="ltr" style="opacity:.7">' + esc(L.status_at) + '</span>' : '') + '</div>' : '') + '</div>' : '') +
      '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">' +
      '<a href="purchase.html?inv=' + encodeURIComponent(x.id) + '" style="text-decoration:none;border:1.5px solid #e5e7eb;border-radius:10px;padding:6px 10px;font-size:12.5px;font-weight:900;color:#0f172a">🧾 الفاتورة</a>' +
      (x.inv_type === 'instant' ? '<a href="purchase.html?inv=' + encodeURIComponent(x.id) + '&take=1" data-inbound-take style="text-decoration:none;border:1.5px solid #86efac;background:#f0fdf4;border-radius:10px;padding:6px 10px;font-size:12.5px;font-weight:900;color:#166534">📦 استلمتها</a>' : '') +
      (!String(x.tracking_number || '').trim() ? '<label style="border:1.5px solid #fcd34d;background:#fffbeb;border-radius:10px;padding:6px 10px;font-size:12.5px;font-weight:900;color:#92400e;cursor:pointer">📷 إيصال الشحن<input type="file" accept="image/*" data-inbound-file="' + esc(x.id) + '" style="display:none"></label>' +
        '<button type="button" data-inbound-num="' + esc(x.id) + '" style="border:1.5px solid #e5e7eb;background:#fff;border-radius:10px;padding:6px 10px;font:inherit;font-size:12.5px;font-weight:900;cursor:pointer">✏️ رقم يدوي</button>' : '') +
      (url ? '<a href="' + esc(url) + '" target="_blank" rel="noopener" data-inbound-track="' + esc(x.tracking_number) + '" style="text-decoration:none;border:1.5px solid #c7d2fe;border-radius:10px;padding:6px 10px;font-size:12.5px;font-weight:900;color:#3730a3">🔗 تتبّع عند ' + esc(x.shipping_company) + '</a>' : '') +
      '</div></div>';
  }
  function paint(w) {
    var box = w.querySelector('[data-inbound-list]'); if (!box) return;
    var L = ROWS.slice().sort(function (a, b) { var ra = { branch: 0, got: 1 }[stageOf(liveOf(a))], rb = { branch: 0, got: 1 }[stageOf(liveOf(b))]; return (ra == null ? 9 : ra) - (rb == null ? 9 : rb) || String(b.inv_date || '').localeCompare(String(a.inv_date || '')); });
    box.innerHTML = L.length ? L.map(rowHTML).join('') : '<div style="text-align:center;color:#64748b;padding:18px">ما في ولا شحنة جاية — كلّ المشتريات مستلمة ✅</div>';
  }
  /* ══ (ORD-F18 · المالك seq B1269 «تتعامل معاملة اوردر شحن ولكن لعنا — رقم تتبع · تعرف تلقائي · عرض ايصال الشحن · المراسلات وكلشي — متل المرتجع
     بس مربوط بفاتورة شراء») — كلّ فاتورة شراء «بالشحن» = بطاقة أوردر جاي إلنا بتبويب «📥 لازم نستلمها». البيانات بتضلّ بالفاتورة (مو gmt_orders — P13). ══ */
  var STEPS = ['بانتظار الشحن', 'بالطريق', 'وصلت الفرع', 'استلمناها'];
  function bucketOf(x) { if (!String(x.tracking_number || '').trim()) return 'wait'; var st = stageOf(liveOf(x)); return (st === 'branch' || st === 'got') ? 'arr' : 'road'; }
  function miniBar(lv) {
    return '<div class="ord-mini" data-mini-level="' + lv + '" style="margin-bottom:8px">' + STEPS.map(function (l, i) { var k = (i + 1 < lv) ? 'p' : (i + 1 === lv ? 'c' : 't'); return '<span class="om-' + k + '"><i></i>' + esc(l) + '</span>'; }).join('') + '</div>';
  }
  function docsN(x) { try { return g.GMTPoDocs && GMTPoDocs.countOf ? GMTPoDocs.countOf(x.id) : 0; } catch (_) { return 0; } }
  function cardHTML(x) {
    var b = bucketOf(x), L = liveOf(x), lv = b === 'wait' ? 1 : b === 'road' ? 2 : 3, pv = providerOf(x.shipping_company);
    var url = null; try { if (x.tracking_number && g.GMTOffices && GMTOffices.trackUrlOf) url = GMTOffices.trackUrlOf(x.shipping_company, x.tracking_number); } catch (_) {}
    var due = r2((Number(x.total_amount) || 0) - (Number(x.cash_payment) || 0)), nd = docsN(x);
    var BT = 'border:1.5px solid #e5e7eb;background:#fff;border-radius:10px;padding:6px 10px;font:inherit;font-size:12px;font-weight:900;cursor:pointer;color:#0f172a;text-decoration:none;display:inline-flex;align-items:center;gap:4px';
    var rcv = L && L.receiver && typeof L.receiver === 'object' ? L.receiver.info : (L && L.receiver_info) || '';
    var snd = L && L.sender && typeof L.sender === 'object' ? (L.sender.desc + (L.sender.info ? ' · ' + L.sender.info : '')) : (L && L.sender) || '';
    return '<div class="bg-white rounded-2xl border ' + (b === 'arr' ? 'border-red-300' : 'border-gray-200') + ' p-4 shadow-sm" data-inbound-card="' + esc(x.id) + '" data-inbound-bucket="' + b + '">' +
      miniBar(lv) +
      '<div style="display:flex;gap:8px;align-items:flex-start"><div style="flex:1;min-width:0">' +
        '<div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap"><span style="background:#dbeafe;color:#1e40af;border-radius:999px;padding:1px 8px;font-size:10.5px;font-weight:900">📦 مشتريات جاية</span>' +
        '<span style="font-size:11px;color:#64748b;font-weight:800">' + esc(x.inv_number || '#' + x.id) + ' · ' + esc(String(x.inv_date || '').slice(0, 10)) + '</span></div>' +
        '<div style="font-weight:900;font-size:15px;margin-top:4px">🏭 ' + esc(x.supplier || 'مورّد') + '</div>' +
        '<div style="font-size:12px;color:#475569;margin-top:2px">' + (Number(x.total_qty) || 0) + ' قطعة · ' + (Number(x.items_count) || 0) + ' صنف · ' + r2(x.total_amount).toFixed(2) + '$' + (due > 0.005 ? ' · <b style="color:#b91c1c">علينا ' + due.toFixed(2) + '$</b>' : ' · <b style="color:#15803d">مدفوعة</b>') + '</div>' +
      '</div></div>' +
      (x.tracking_number ? '<div style="margin-top:6px;font-size:12.5px;font-weight:800">🚚 ' + esc(x.shipping_company || 'شركة؟') + ' · 🔖 <b dir="ltr">' + esc(x.tracking_number) + '</b>' + (snd ? '<div style="font-size:11.5px;color:#64748b;font-weight:700">من: ' + esc(snd) + (rcv ? ' ⇐ إلى: ' + esc(rcv) : '') + '</div>' : '') + '</div>'
        : '<div style="margin-top:6px;font-size:12px;font-weight:800;color:#b45309">🕓 بانتظار الشحن — لمّا يبعتها المورّد حطّ إيصال الشحن (الماسح بيقرا الرقم)</div>') +
      (L && L.status && !L.__err ? '<div style="margin-top:6px;border-radius:10px;padding:6px 10px;background:' + (b === 'arr' ? '#fee2e2' : '#eef2ff') + ';color:' + (b === 'arr' ? '#b91c1c' : '#1f348f') + ';font-size:12px;font-weight:800">حالة الشحنة عند ' + esc(x.shipping_company || 'الشركة') + ': <b>' + esc(L.status) + '</b>' + (L.status_at ? ' <span dir="ltr" style="opacity:.7">' + esc(L.status_at) + '</span>' : '') + (b === 'arr' ? '<div style="font-weight:900">📍 وصلت — روح استلمها</div>' : '') + '</div>' : '') +
      '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:10px">' +
        (!x.tracking_number ? '<label style="' + BT + ';border-color:#fcd34d;background:#fffbeb;color:#92400e">📷 إيصال الشحن<input type="file" accept="image/*" data-inbound-file="' + esc(x.id) + '" style="display:none"></label><button type="button" data-inbound-num="' + esc(x.id) + '" style="' + BT + '">✏️ رقم يدوي</button>' : '') +
        (nd ? '<button type="button" data-inbound-docs="' + esc(x.id) + '" style="' + BT + '">📄 الإيصال والمستندات (' + nd + ')</button>' : '') +
        (x.tracking_number ? '<button type="button" data-inbound-msg="' + esc(x.id) + '" style="' + BT + '">💬 راسل مكتب الوجهة</button>' : '') +
        '<button type="button" data-inbound-log="' + esc(x.id) + '" style="' + BT + '">📜 المراسلات</button>' +
        (url ? '<a href="' + esc(url) + '" target="_blank" rel="noopener" style="' + BT + ';border-color:#c7d2fe;color:#3730a3">🔗 تتبّع</a>' : '') +
        '<a href="purchase.html?inv=' + encodeURIComponent(x.id) + '" style="' + BT + '">🧾 فاتورة الشراء</a>' +
        '<a href="purchase.html?inv=' + encodeURIComponent(x.id) + '&take=1" data-inbound-take style="' + BT + ';border-color:#86efac;background:#f0fdf4;color:#166534">📦 استلمتها</a>' +
      '</div></div>';
  }
  var _cardsBusy = false;
  function renderCards() {
    var lists = { arr: doc.getElementById('list-in-arr'), road: doc.getElementById('list-in-road'), wait: doc.getElementById('list-in-wait') };
    if (!lists.arr) return;
    var by = { arr: [], road: [], wait: [] };
    ROWS.forEach(function (x) { by[bucketOf(x)].push(x); });
    Object.keys(by).forEach(function (k) {
      var el = lists[k]; if (!el) return;
      var bd = doc.getElementById('badge-in-' + k); if (bd) bd.textContent = by[k].length;
      el.innerHTML = by[k].length ? by[k].map(cardHTML).join('') : '<p style="font-size:11.5px;color:#94a3b8;font-weight:700;padding:4px 2px">—</p>';
    });
    if (!_cardsBusy && g.GMTPoDocs && GMTPoDocs.loadCounts && !renderCards._docs) { renderCards._docs = 1; _cardsBusy = true; GMTPoDocs.loadCounts().then(function () { _cardsBusy = false; renderCards(); }).catch(function () { _cardsBusy = false; }); }
  }
  /* مراسلة مكتب الوجهة (وين بدنا نستلمها) — من اللي قرأناه عند الشركة (المرسل إليه · الفرع) أو بتختار المكتب · بتنسجّل */
  async function contactOffice(id) {
    var x = ROWS.find(function (y) { return String(y.id) === String(id); }); if (!x) return;
    var L = liveOf(x) || {}, info = (L.receiver && typeof L.receiver === 'object' ? L.receiver.info : L.receiver_info) || '', of = null;
    try { if (g.GMTOffices && GMTOffices.resolve && info) of = GMTOffices.resolve(info, x.shipping_company, info); } catch (_) {}
    if (!of) { try { of = (GMTOffices.search(String(info || '').split(/[-–]/)[0].trim() || 'حلب', x.shipping_company || null, 1) || [])[0]; } catch (_) {} }
    var phone = of && of.phone ? String(of.phone).replace(/\s+/g, '') : '';
    if (!phone) { try { GMTAsk.alert('ما لقيت رقم مكتب الوجهة' + (info ? ' («' + info + '»)' : '') + ' بدليل المكاتب — راسلهم من «🔗 تتبّع» أو ضيف المكتب للدليل.'); } catch (_) {} return; }
    var txt = 'مرحباً، معكم من مجموعة ميديا تيك التجارية.\nبخصوص شحنة جاية إلنا:\n🔖 رقم الإيصال: ' + x.tracking_number + '\n🏭 من: ' + (x.supplier || '') + (L.status ? '\n📍 حالتها عندكم: ' + L.status : '') + '\nإيمتى منقدر نستلمها؟ وشكراً.';
    try { if (typeof copyToClipboard === 'function') copyToClipboard(txt); } catch (_) {}
    var win = null; try { win = typeof openWhatsAppChat === 'function' ? openWhatsAppChat(phone, txt) : g.open('https://wa.me/' + phone.replace(/^0/, '963') + '?text=' + encodeURIComponent(txt), '_blank'); } catch (_) {}
    try { g.GMTAudit && GMTAudit.log({ action: 'order_contact', entity: 'import_log', entityId: String(x.id), entityName: x.inv_number || '', field: 'office', newValue: ((of.city || '') + ' ' + (of.name || '') + ' · ' + phone).trim(), reason: txt.slice(0, 300), sovereign: false }); } catch (_) {}
    try { showToast('📤 فُتحت محادثة مكتب ' + ((of.city || '') + ' ' + (of.name || '')).trim() + ' — الرسالة جاهزة', 'ok'); } catch (_) {}
  }
  async function contactLog(id) {
    var x = ROWS.find(function (y) { return String(y.id) === String(id); }); if (!x) return;
    var M = db(), rows = [];
    try { var r = await fetch(M.url + '/rest/v1/gmt_audit?select=at,actor,action,field,new_value&entity=eq.import_log&entity_id=eq.' + encodeURIComponent(String(id)) + '&action=in.(order_contact,po_ship_link,po_doc_add)&order=at.desc&limit=100', { headers: hdr(M) }); if (r.ok) rows = await r.json(); } catch (_) {}
    var lbl = { order_contact: '💬 مراسلة', po_ship_link: '🔗 انربط إيصال الشحن', po_doc_add: '📄 مستند' };
    var t = rows.map(function (a) { return (lbl[a.action] || a.action) + ' ⇐ ' + (a.new_value || '—') + '\n   ' + new Date(a.at).toLocaleString('ar') + (a.actor ? ' · ' + a.actor : ''); });
    try { GMTAsk.alert(t.length ? t.join('\n\n') : 'ما في مراسلات مسجّلة لهالشحنة لسّا.', { title: '📜 ' + (x.inv_number || '') + ' — المراسلات والسجلّ' }); } catch (_) {}
  }
  async function showDocs(id) {
    if (!g.GMTPoDocs) return;
    var L = []; try { L = (await GMTPoDocs.list({ invoice_id: id })).filter(function (d) { return !d.voided; }); } catch (_) {}
    if (!L.length) { try { showToast('ما في مستندات', 'err'); } catch (_) {} return; }
    var rc = L.filter(function (d) { return d.kind === 'receipt'; })[0];
    if (L.length === 1 || rc) return GMTPoDocs.openDoc(rc || L[0]);
  }
  doc.addEventListener('click', async function (e) {
    var t = e.target && e.target.closest ? e.target : null; if (!t || !t.closest('#section-inbound')) return;
    var b;
    if ((b = t.closest('[data-inbound-num]'))) { try { if (await linkFile(b.getAttribute('data-inbound-num'), null)) refresh(null, true); } catch (er) { try { showToast('⚠️ ' + er.message, 'err'); } catch (_) {} } return; }
    if ((b = t.closest('[data-inbound-msg]'))) { contactOffice(b.getAttribute('data-inbound-msg')); return; }
    if ((b = t.closest('[data-inbound-log]'))) { contactLog(b.getAttribute('data-inbound-log')); return; }
    if ((b = t.closest('[data-inbound-docs]'))) { showDocs(b.getAttribute('data-inbound-docs')); return; }
  });
  doc.addEventListener('change', async function (e) {
    var f = e.target && e.target.closest && e.target.closest('#section-inbound [data-inbound-file]'); if (!f || !f.files || !f.files[0]) return;
    var file = f.files[0]; f.value = '';
    try { if (await linkFile(f.getAttribute('data-inbound-file'), file)) refresh(null, true); } catch (er) { try { showToast('⚠️ ' + er.message, 'err'); } catch (_) {} }
  });
  async function open() {
    var old = doc.getElementById('gmt-inbound'); if (old) { refresh(old, true); return; }   /* مفتوحة ⇐ بس حدّثها (ما في شيل وحطّ) */
    var w = doc.createElement('div'); w.id = 'gmt-inbound'; w.setAttribute('data-gmt-modal', '');
    w.style.cssText = 'position:fixed;inset:0;z-index:9640;background:rgba(15,18,25,.5);display:flex;align-items:flex-start;justify-content:center;padding:3vh 10px;overflow:auto;direction:rtl;font-family:inherit';
    w.innerHTML = '<div style="background:#f8fafc;border-radius:18px;width:100%;max-width:720px;padding:14px">' +
      '<div style="display:flex;align-items:center;gap:8px"><button type="button" data-gmt-close data-inbound-x style="border:1.5px solid #e5e7eb;background:#fff;border-radius:10px;padding:7px 12px;font:inherit;font-size:13px;font-weight:800;cursor:pointer">→ رجوع</button><b style="flex:1;font-size:16px;text-align:center">📥 شحنات لازم نستلمها</b><button type="button" data-inbound-re style="border:1.5px solid #e5e7eb;background:#fff;border-radius:10px;padding:7px 10px;font:inherit;font-size:12.5px;font-weight:800;cursor:pointer">⟳ حدّث الحالة</button></div>' +
      '<div style="font-size:12px;color:#64748b;margin:8px 2px">مشترياتنا اللي لسّا ما استلمناها — الحالة من موقع شركة الشحن نفسه. الاستلام من «🧾 الفاتورة» ⇐ «📦 استلمت» (المخزون بيزيد وقتها مرّة وحدة).</div>' +
      '<div data-inbound-list data-gmt-list data-gmt-title="شحنات لازم نستلمها"></div></div>';
    doc.body.appendChild(w);
    w.addEventListener('click', async function (e) { if (e.target === w || e.target.closest('[data-inbound-x]')) { w.remove(); return; } if (e.target.closest('[data-inbound-re]')) { refresh(w, true); return; }
      var nb = e.target.closest('[data-inbound-num]'); if (nb) { try { if (await linkFile(nb.getAttribute('data-inbound-num'), null)) refresh(w, true); } catch (er) { try { showToast('⚠️ ' + er.message, 'err'); } catch (_) {} } } });
    w.addEventListener('change', async function (e) { var f = e.target.closest && e.target.closest('[data-inbound-file]'); if (!f || !f.files || !f.files[0]) return; var file = f.files[0]; f.value = '';
      try { if (await linkFile(f.getAttribute('data-inbound-file'), file)) refresh(w, true); } catch (er) { try { showToast('⚠️ ' + er.message, 'err'); } catch (_) {} } });
    paint(w); refresh(w, false);
  }
  async function refresh(w, force) {
    if (BUSY) return; BUSY = true;
    try { await load(); if (force) LIVE = {}; if (w) paint(w); await liveAll(); } catch (_) {} finally { BUSY = false; }
    if (w) paint(w); strip(doc.getElementById('inbound-strip')); try { renderCards(); } catch (_) {} try { var bi = doc.getElementById('badge-inbound'); if (bi && typeof render === 'function') render(); } catch (_) {}
  }
  /* تشغيل تلقائي بصفحة الأوردرات: الشريط بعد التحميل ⇐ الحالة الحيّة */
  async function boot() { var el = doc.getElementById('inbound-strip'); if (!el) return; try { await load(); strip(el); try { render(); } catch (_) {} await liveAll(); strip(el); try { render(); } catch (_) {} } catch (_) {} }
  g.GMTInbound = { load: load, open: open, strip: strip, lines: lines, renderCards: renderCards, cardHTML: cardHTML, bucketOf: bucketOf, contactOffice: contactOffice, refresh: refresh, providerOf: providerOf, stageOf: stageOf, summary: summary, rows: function () { return ROWS; }, boot: boot, byTracking: byTracking, pendingShip: pendingShip, attach: attach, linkFile: linkFile, linkFromBatch: linkFromBatch, _setLive: function (k, v) { LIVE[k] = v; } };
  if (doc.readyState === 'complete') setTimeout(boot, 1500); else g.addEventListener('load', function () { setTimeout(boot, 1500); });
})(typeof window !== 'undefined' ? window : globalThis);
