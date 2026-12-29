/* ═════════════════════════════════════════════════════════════════════
   gmt-suppliers.js — الموردون (P3 · A1004 §6 · الخطّة 1.5 · طابور Q1 · seq B1078)
   قبل: المورّد نصٌّ حرّ على كلّ فاتورة (import_log.supplier) — بلا ملفّ ولا كشف حساب، والاسم الواحد بأكثر من كتابة.
   الآن: جدول gmt_suppliers (اسم + أسماء بديلة + بيانات) · import_log.supplier_id (اختياري) · ملفّ مورّد بفواتيره ودفعاته · كشف حساب.
   القواعد: لا اختراع بيانات — البيانات من فواتيره أو مما تكتبه أنت · الربط بالأسماء القديمة **بضغطتك** (لا تلقائي) · لا حذف.

   GMTSuppliers.groups(ships, sups) ⇒ [{ key, name, sup, names[], invs[], value, paid, remaining, last, phone, address }]   (صافٍ)
   GMTSuppliers.statement(group, payOf) ⇒ { rows:[{at, kind, ref, debit, credit, balance}], balance }   (صافٍ)
   GMTSuppliers.open(ships, { onOpenInv(id, kind, {addProduct}), onPay(id), onChange(), products(), branchKeys() })   — نافذة «🏭 الموردون»
   (PUR-B2 م٢) منتج بلا فاتورة ⇐ «🔗 اربط»: بفاتورة موجودة (تنفتح ومعها المنتج) أو «بضاعة قديمة» ⇐ gmt_product_basis
   ═════════════════════════════════════════════════════════════════════ */
(function (g) {
  'use strict';
  if (g.GMTSuppliers) return;
  var r2 = function (n) { return Math.round((Number(n) || 0) * 100) / 100; };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function arr(v) { if (typeof v === 'string') { try { v = JSON.parse(v); } catch (_) { return []; } } return Array.isArray(v) ? v : []; }
  /* مفتاح الاسم: بلا «شركة/Co., Ltd/Trading…» وبلا رموز — لاقتراح الأسماء المتشابهة فقط (الربط بيدك) */
  function key(s) {
    return String(s || '').toLowerCase().replace(/[إأآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي')
      .replace(/\(.*?\)/g, ' ').replace(/\b(co|ltd|limited|inc|llc|trading|company|corp|store|shop)\b\.?/g, ' ').replace(/(^|\s)(شركه|شركة|صاله|صالة|مؤسسه|مؤسسة|محل)(\s|$)/g, ' ')
      .replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  }
  function sumOf(p, pays) {
    if (g.GMTPoPay && GMTPoPay.summary) return GMTPoPay.summary(p, pays || []);
    var v = Number(p.total_amount) || 0, c = p.cash_payment == null || p.cash_payment === '' ? v : Number(p.cash_payment) || 0;
    return { value: v, paid: c, remaining: Math.max(0, v - c) };
  }
  function groups(ships, sups, payOf) {
    sups = sups || []; var byId = {}, byName = {};
    sups.forEach(function (s) { byId[s.id] = s; [s.name].concat(s.aliases || []).forEach(function (n) { if (n) byName[String(n).trim().toLowerCase()] = s; }); });
    var G = {};
    (ships || []).forEach(function (p) {
      if (!p || /cancel/i.test(p.status || '')) return;
      var nm = String(p.supplier || '').trim(), sup = (p.supplier_id && byId[p.supplier_id]) || byName[nm.toLowerCase()] || null;
      var k = sup ? 'S:' + sup.id : 'N:' + (nm || '—');
      var x = G[k] || (G[k] = { key: k, name: sup ? sup.name : (nm || 'بلا مورّد'), sup: sup, names: [], invs: [], value: 0, paid: 0, remaining: 0, last: '', phone: '', address: '' });
      if (nm && x.names.indexOf(nm) < 0) x.names.push(nm);
      var s = sumOf(p, payOf ? payOf(p.id) : []);
      x.invs.push(p); x.value = r2(x.value + s.value); x.paid = r2(x.paid + s.paid); if (String(p.status || '') === 'transit') x.coming = r2((x.coming || 0) + s.remaining); else x.remaining = r2(x.remaining + s.remaining);   /* (ACC-F27 · seq 2917) ما استلمناها ⇒ مو دين */  x.credit = r2((x.credit || 0) + Math.max(0, s.paid - s.value));   /* (seq B1238 «شو عليّ وشو إلي») دفع زيادة = إلي عنده */
      var d = String(p.inv_date || p.created_at || '').slice(0, 10); if (d > x.last) x.last = d;
      if (!x.phone && p.supplier_phone) x.phone = p.supplier_phone; if (!x.address && p.supplier_address) x.address = p.supplier_address;
    });
    sups.forEach(function (s) { if (!G['S:' + s.id]) G['S:' + s.id] = { key: 'S:' + s.id, name: s.name, sup: s, names: [], invs: [], value: 0, paid: 0, remaining: 0, last: '', phone: '', address: '' }; });
    return Object.keys(G).map(function (k) { return G[k]; }).sort(function (a, b) { return b.value - a.value; });
  }
  /* أسماء غير مسجّلة تشبه مورّداً مسجّلاً (أو بعضها) — اقتراح للربط بضغطتك */
  function similar(list) {
    var out = [];
    list.forEach(function (a, i) { list.slice(i + 1).forEach(function (b) {
      var ka = key(a.name), kb = key(b.name); if (!ka || !kb) return;
      if (ka === kb || (ka.length >= 4 && kb.indexOf(ka) >= 0) || (kb.length >= 4 && ka.indexOf(kb) >= 0)) out.push([a, b]);
    }); });
    return out;
  }
  function statement(grp, payOf) {
    var rows = [];
    (grp.invs || []).forEach(function (p) {
      var s = sumOf(p, payOf ? payOf(p.id) : []), at = String(p.inv_date || p.created_at || '').slice(0, 10);
      rows.push({ at: at, kind: 'inv', ref: (globalThis.GMTPoName?GMTPoName.short(p):(p.inv_number||'#'+p.id)), text: 'فاتورة شراء' + (p.inv_type === 'instant' ? ' فورية' : '') + (s.ship ? ' (بضاعة ' + r2(s.goods).toFixed(2) + ' + شحن ' + r2(s.ship).toFixed(2) + ')' : ''), debit: s.value, credit: 0, id: p.id, st: s.status, costsDue: s.costsDue || 0 });
      var pays = (payOf ? payOf(p.id) : []).filter(function (x) { return x && !x.voided; });
      if (pays.length) pays.forEach(function (x) { rows.push({ at: String(x.paid_at || x.created_at || at).slice(0, 10), kind: 'pay', ref: (globalThis.GMTPoName?GMTPoName.short(p):(p.inv_number||'#'+p.id)), text: (x.kind === 'opening' ? 'دفعة قديمة' : 'دفعة') + (x.ref_no ? ' · إيصال ' + x.ref_no : '') + (String(x.currency || 'USD').toUpperCase() !== 'USD' ? ' · ' + x.amount + ' ' + x.currency : ''), debit: 0, credit: r2(x.usd), id: p.id }); });
      else if (s.paid > 0.004) rows.push({ at: at, kind: 'pay', ref: (globalThis.GMTPoName?GMTPoName.short(p):(p.inv_number||'#'+p.id)), text: 'دفعة مسجّلة على الفاتورة (بلا سجلّ دفعة بتاريخها — تاريخ الفاتورة)', debit: 0, credit: s.paid, id: p.id });
    });
    rows.sort(function (a, b) { return a.at < b.at ? -1 : a.at > b.at ? 1 : (a.kind === 'inv' ? -1 : 1); });
    var bal = 0; rows.forEach(function (r) { bal = r2(bal + r.debit - r.credit); r.balance = bal; });
    /* (seq B1238 · خطّة PUR-B1) سنة محدّدة ⇐ «رصيد سابق» من قبلها + سطور السنة بس (للموازنة ١/١) */
    var years = []; rows.forEach(function (r) { var y = String(r.at || '').slice(0, 4); if (/^\d{4}$/.test(y) && years.indexOf(y) < 0) years.push(y); }); years.sort().reverse();
    return { rows: rows, newest: rows.slice().reverse(), balance: bal, years: years,
      year: function (y) { if (!y) return { rows: rows, newest: rows.slice().reverse(), opening: 0, balance: bal };
        var before = rows.filter(function (r) { return String(r.at).slice(0, 4) < y; }), inY = rows.filter(function (r) { return String(r.at).slice(0, 4) === y; });
        var op = before.length ? before[before.length - 1].balance : 0;
        return { rows: inY, newest: inY.slice().reverse(), opening: op, balance: inY.length ? inY[inY.length - 1].balance : op }; } };   /* (B1112) العرض: الأحدث فوق — الرصيد محسوب من الأقدم */
  }

  /* ── القاعدة ── */
  function db() { var M = g.GMT_DB && g.GMT_DB.MAIN; if (M && M.url) return M; throw new Error('إعدادات القاعدة غير محمّلة'); }
  async function req(method, path, body, prefer) {
    var M = db(), h = { apikey: M.key, Authorization: 'Bearer ' + M.key, 'Content-Type': 'application/json' }; if (prefer) h.Prefer = prefer;
    var r = await fetch(M.url + '/rest/v1/' + path, { method: method, headers: h, body: body == null ? undefined : JSON.stringify(body), cache: 'no-store' });
    if (!r.ok) { var t = ''; try { t = await r.text(); } catch (_) {} throw new Error('HTTP ' + r.status + (t ? ' · ' + t.slice(0, 160) : '')); }
    var s = await r.text(); return s ? JSON.parse(s) : null;
  }
  function who() { try { return (g.GMTRole && GMTRole.name && GMTRole.name()) || ''; } catch (_) { return ''; } }
  var SUPS = [];
  var BASIS = [];   /* (PUR-B2 م٢) ربط منتج بلا فاتورة بمورّد كـ«بضاعة قديمة قبل النظام» — gmt_product_basis */
  async function load() {
    SUPS = (await req('GET', 'gmt_suppliers?select=*&order=name.asc&limit=1000').catch(function () { return null; })) || SUPS;
    BASIS = (await req('GET', 'gmt_product_basis?select=*&voided=eq.false&order=created_at.desc&limit=5000').catch(function () { return null; })) || BASIS;
    return SUPS;
  }
  async function register(grp) {
    var row = { name: grp.name, aliases: [], phone: grp.phone || null, address: grp.address || null, created_by: who() || null };
    var out = await req('POST', 'gmt_suppliers', row, 'return=representation');
    var sup = out && out[0]; if (!sup) throw new Error('ما انحفظ');
    for (var i = 0; i < grp.invs.length; i++) await req('PATCH', 'import_log?id=eq.' + encodeURIComponent(grp.invs[i].id), { supplier_id: sup.id }, 'return=minimal');
    try { g.GMTAudit && GMTAudit.log({ action: 'supplier_add', entity: 'gmt_suppliers', entityId: sup.id, entityName: sup.name }); } catch (_) {}
    return sup;
  }
  /* ضمّ اسم قديم لمورّد مسجّل: الاسم يصير «اسماً بديلاً» وفواتيره تُربط بالمعرّف — النصّ القديم على الفاتورة يبقى كما هو */
  async function link(sup, grp) {
    var al = (sup.aliases || []).slice(); grp.names.forEach(function (n) { if (n !== sup.name && al.indexOf(n) < 0) al.push(n); });
    await req('PATCH', 'gmt_suppliers?id=eq.' + encodeURIComponent(sup.id), { aliases: al, updated_at: new Date().toISOString() }, 'return=minimal');
    for (var i = 0; i < grp.invs.length; i++) await req('PATCH', 'import_log?id=eq.' + encodeURIComponent(grp.invs[i].id), { supplier_id: sup.id }, 'return=minimal');
    try { g.GMTAudit && GMTAudit.log({ action: 'supplier_link', entity: 'gmt_suppliers', entityId: sup.id, entityName: sup.name, newValue: grp.names.join(' · ') }); } catch (_) {}
  }
  async function saveInfo(sup, v) {
    var patch = {}; ['legal_name', 'country', 'city', 'address', 'phone', 'email', 'web', 'contact', 'currencies', 'pay_terms', 'incoterms', 'notes'].forEach(function (k) { if (v[k] !== undefined) patch[k] = String(v[k] || '').trim() || null; });
    if (v.lead_days !== undefined) patch.lead_days = v.lead_days === '' || v.lead_days == null ? null : Number(v.lead_days);
    patch.updated_at = new Date().toISOString();
    await req('PATCH', 'gmt_suppliers?id=eq.' + encodeURIComponent(sup.id), patch, 'return=minimal');
  }

  /* ── الواجهة ── */
  var FIELDS = [['legal_name', 'الاسم القانوني'], ['country', 'البلد'], ['city', 'المدينة'], ['address', 'العنوان'], ['phone', 'الهاتف'], ['email', 'الإيميل'], ['web', 'الموقع'], ['contact', 'الشخص المسؤول'], ['currencies', 'عملات التعامل'], ['pay_terms', 'شروط الدفع'], ['incoterms', 'شروط التسليم (Incoterms)'], ['lead_days', 'مدّة التوريد (أيام)'], ['notes', 'ملاحظات']];
  async function open(ships, o) {
    o = o || {};
    var payOf = g.GMTPoPay ? GMTPoPay.of : null;
    try { if (g.GMTPoPay && GMTPoPay.loadAll) await GMTPoPay.loadAll(); } catch (_) {}
    await load();
    var old = document.getElementById('gmt-suppliers'); if (old) { if (old._gmtClose) old._gmtClose(); else old.remove(); }
var _gmtM_SH_D04i_5 = GMTModal.open({ bare: true, dismissible: false, id: 'gmt-suppliers' });
    var w = _gmtM_SH_D04i_5.el; w.id = 'gmt-suppliers';
    /* GMTModal supplies the overlay wrapper. */
    w.setAttribute('data-gmt-modal', ''); 
    var cur = null, payAll = null, stYear = '';
    /* (seq B1127 «الرائد وعالم الإكسسوار كلّهن مدفوع · مدى كلّهن إلّا آخر فاتورة · ضيف إنّو بحسن حطّلهن تسجيل دفعة»)
       دفعة لفواتير مورّد دفعة وحدة: الفواتير اللي عليها باقي معلّمة كلّها ⇐ شيل العلامة عن اللي لسّا ما اندفعت ⇐ ✅ سجّل.
       كلّ فاتورة بتاخد دفعتها عبر GMTPoPay.add (نفس الدفعات والتدقيق) ⇐ onChange(ids) ⇐ الصفحة بتزامن الدفتر. */
    function unpaidOf(x) {
      return x.invs.map(function (p) { return { p: p, rem: String(p.status || '') === 'transit' ? 0 : GMTPoPay.summary(p, payOf ? payOf(p.id) : []).remaining }; })
        .filter(function (r) { return r.rem > 0.005; }).sort(function (a, b) { return String(b.p.inv_date || '').localeCompare(String(a.p.inv_date || '')); });
    }
    function payPanel(x) {
      var L = unpaidOf(x);
      return '<div data-sp-paypanel style="border:2px solid #86efac;background:#f0fdf4;border-radius:14px;padding:10px 12px;margin-bottom:10px">' +
        '<div style="font-weight:900;font-size:14px;margin-bottom:4px">✅ سجّل دفعة — الفواتير اللي عليها باقي</div>' +
        '<div style="font-size:12px;color:#166534;margin-bottom:8px">كلّها معلّمة: شيل العلامة عن الفاتورة اللي <b>لسّا ما اندفعت</b>. كلّ فاتورة معلّمة بتنسجّل مدفوعة كاملة (الباقي عليها) — ما في شي بينحذف، والدفعة بتنلغى من 💳 إذا لزم.</div>' +
        L.map(function (r) { return '<label style="display:flex;gap:8px;align-items:center;padding:6px 4px;border-bottom:1px solid #dcfce7;font-size:13px;cursor:pointer"><input type="checkbox" data-sp-pi="' + esc(r.p.id) + '" checked style="width:18px;height:18px">' +
          '<span style="flex:1;font-weight:800">' + esc((globalThis.GMTPoName?GMTPoName.of(r.p):(r.p.inv_number||'#'+r.p.id))) + ' <span style="color:#64748b;font-weight:600" dir="ltr">' + esc(r.p.inv_date || '') + '</span></span><b dir="ltr">' + r.rem.toFixed(2) + '$</b></label>'; }).join('') +
        '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:8px"><label style="font-size:12.5px;font-weight:800">تاريخ الدفع <select data-sp-pdate style="border:1.5px solid #bbf7d0;border-radius:9px;padding:5px;font:inherit"><option value="inv">تاريخ كلّ فاتورة (قديمة اندفعت وقتها)</option><option value="today">اليوم</option></select></label>' +
        '<span style="flex:1"></span><button type="button" data-sp-paycancel style="' + BTN + '">إلغاء</button><button type="button" data-sp-paygo style="border:0;background:#15803d;color:#fff;border-radius:10px;padding:8px 14px;font:inherit;font-weight:900;cursor:pointer">✅ سجّل المعلّم</button></div></div>';
    }
    /* (B1115) زرّ الرجوع بالهاتف: بملفّ المورّد ⇐ القائمة · بالقائمة ⇐ بيسكّر النافذة (gmt-back.js) */
    w._gmtBack = function () { if (cur && !o.start) { cur = null; list(); return true; } return false; };
    var q = '';
    var BTN = 'border:1.5px solid #e5e7eb;background:#fff;border-radius:10px;padding:7px 12px;font:inherit;font-size:13px;font-weight:800;cursor:pointer';
    /* (seq B1112 «خلّيها مفهومة أكتر وأسهل») قائمة الموردين: بحث · اللي إلهم باقي فوق · مجموع اللي علينا */
    /* (seq B1238 «ما في شي اسمه بلا مورّد … الشي اللي ما إله أساس مشتريات نضبطه ونربطه مع مورّد» · خطّة PUR-B2)
       منتج إله مخزون بأيّ فرع وما بيطلع بولا فاتورة شراء ⇐ «بلا أساس شراء» — قائمة للضبط قبل الموازنة */
    function noBasis() {
      if (!o.products) return [];
      var seen = {}; (ships() || []).forEach(function (p) { if (/cancel|ملغ/i.test(String(p.status || ''))) return; (p.items_snapshot || []).forEach(function (it) { if (it && it.id) seen[String(it.id)] = 1; }); });
      var keys = o.branchKeys ? o.branchKeys() : ['daraa', 'haleb'];
      return (o.products() || []).map(function (pr) { var q = keys.reduce(function (t, k) { return t + (Number(pr[k]) || 0); }, 0); return { p: pr, q: q }; })
        .filter(function (r) { return r.q > 0 && !seen[String(r.p.id)] && !basisOf(r.p.id); }).sort(function (a, b) { return b.q - a.q; });
    }
    function basisOf(pid) { return BASIS.find(function (b) { return String(b.product_id) === String(pid) && !b.voided; }) || null; }
    /* (PUR-B2 م٢ · seq B1238 «نضبطه ونربطه مع مورّد») 🔗 اربط: ① بفاتورة موجودة ⇐ تنفتح الفاتورة وبتضيف السطر (بيتغيّر حسابها متل أيّ تعديل)
       ② بضاعة قديمة قبل النظام ⇐ سطر بـgmt_product_basis (المورّد · الكمّية · الكلفة إذا معروفة) — بلا ما يتغيّر أيّ مبلغ أو فاتورة */
    async function linkFlow(pid) {
      var r = noBasis().find(function (x) { return String(x.p.id) === String(pid); }); if (!r || !g.GMTAsk) return;
      var G = groups(ships(), SUPS, payOf).sort(function (a, b) { return String(a.name).localeCompare(String(b.name), 'ar'); });
      if (!G.length) { await GMTAsk.alert('ما في موردين بعد — سجّل فاتورة شراء أوّلاً.'); return; }
      var v = await GMTAsk.form('«' + (r.p.name || '') + '» — ' + r.q + ' قطعة بالمخزون بلا فاتورة شراء. من مين اشتريناه؟', { title: '🔗 اربط المنتج بمورّد', icon: 'link', okText: 'التالي', fields: [
        { k: 'sup', label: 'المورّد', options: G.map(function (x) { return { v: x.key, t: x.name + ' (' + x.invs.length + ' فاتورة)' }; }) },
        { k: 'how', label: 'كيف؟', options: [{ v: 'inv', t: '🧾 موجود بفاتورة من فواتيره — افتحها وضيفه' }, { v: 'old', t: '📦 بضاعة قديمة من قبل النظام (بلا فاتورة)' }] }] });
      if (!v) return;
      var x = G.find(function (y) { return y.key === v.sup; }); if (!x) return;
      if (v.how === 'inv') {
        var invs = x.invs.slice().sort(function (a, b) { return String(b.inv_date || '').localeCompare(String(a.inv_date || '')); });
        var v2 = await GMTAsk.form('اختار الفاتورة ⇐ بتنفتح ⇐ ضيف «' + (r.p.name || '') + '» بكمّيتها وسعرها واحفظ.', { title: '🧾 فواتير ' + x.name, icon: 'link', okText: 'افتح الفاتورة', fields: [
          { k: 'inv', label: 'الفاتورة', options: invs.map(function (p) { return { v: p.id, t: (globalThis.GMTPoName?GMTPoName.of(p):(p.inv_number||'#'+p.id)) + ' · ' + r2(p.total_amount).toFixed(2) + '$' }; }) }] });
        if (!v2) return;
        var p = invs.find(function (y) { return String(y.id) === String(v2.inv); }); if (!p || !o.onOpenInv) return;
        _gmtM_SH_D04i_5.close(); o.onOpenInv(p.id, p.inv_type, { addProduct: r.p }); return;
      }
      var v3 = await GMTAsk.form('بضاعة قديمة من «' + x.name + '» — ما بيتغيّر أيّ مبلغ ولا فاتورة، بس بينسجّل أساس الشراء.', { title: '📦 بضاعة قديمة', icon: 'link', okText: '✅ اربط', fields: [
        { k: 'qty', label: 'الكمّية', type: 'number', value: String(r.q), dir: 'ltr' },
        { k: 'cost', label: 'كلفة القطعة $ (إذا بتعرفها — وإلّا فاضي)', type: 'number', placeholder: 'فاضي = ما منعرفها', dir: 'ltr' },
        { k: 'note', label: 'ملاحظة', placeholder: 'مثلاً: من شحنة ٢٠٢٥' }] });
      if (!v3) return;
      var qn = Number(v3.qty), cn = v3.cost === '' || v3.cost == null ? null : Number(v3.cost);
      if (!(qn > 0)) { await GMTAsk.alert('الكمّية لازم تكون أكبر من صفر.'); return; }
      if (cn != null && !(cn >= 0)) { await GMTAsk.alert('الكلفة لازم تكون رقم.'); return; }
      var row = { product_id: String(r.p.id), product_name: String(r.p.name || '').slice(0, 200), supplier_id: x.sup ? x.sup.id : null, supplier_name: x.name, kind: 'old', qty: qn, unit_cost: cn, note: String(v3.note || '').trim() || null, created_by: who() || null };
      var out = await req('POST', 'gmt_product_basis', row, 'return=representation');
      if (out && out[0]) BASIS.unshift(out[0]);
      try { g.GMTAudit && GMTAudit.log({ action: 'product_basis_add', entity: 'gmt_product_basis', entityId: out && out[0] && out[0].id, entityName: row.product_name, newValue: x.name + ' · ' + qn + (cn != null ? ' × ' + cn + '$' : '') }); } catch (_) {}
      list();
    }
    async function unlinkBasis(id) {
      var b = BASIS.find(function (y) { return String(y.id) === String(id); }); if (!b) return;
      var U = g.GMTUndoCore && GMTUndoCore.offer ? GMTUndoCore : null;   /* (SH-F08) فوراً + تراجع: السطر بيضلّ بالقاعدة ملغى، والتراجع بيلغي الإلغاء */
      if (!U && !(await GMTAsk.confirm('تفكّ ربط «' + (b.product_name || '') + '» عن «' + b.supplier_name + '»؟ (بيضلّ بالسجلّ ملغى)'))) return;
      await req('PATCH', 'gmt_product_basis?id=eq.' + encodeURIComponent(b.id), { voided: true, voided_by: who() || null, voided_at: new Date().toISOString() }, 'return=minimal');
      b.voided = true; BASIS = BASIS.filter(function (y) { return !y.voided; });
      try { g.GMTAudit && GMTAudit.log({ action: 'product_basis_void', entity: 'gmt_product_basis', entityId: b.id, entityName: b.product_name, oldValue: b.supplier_name }); } catch (_) {}
      list();
      if (U) U.offer('suppliers', { label: 'فُكّ ربط «' + (b.product_name || '') + '» عن «' + b.supplier_name + '»', undo: async function () {
        await req('PATCH', 'gmt_product_basis?id=eq.' + encodeURIComponent(b.id), { voided: false, voided_by: null, voided_at: null }, 'return=minimal');
        b.voided = false; if (BASIS.indexOf(b) < 0) BASIS.unshift(b);
        try { g.GMTAudit && GMTAudit.log({ action: 'product_basis_add', entity: 'gmt_product_basis', entityId: b.id, entityName: b.product_name, oldValue: 'ملغى', newValue: b.supplier_name + ' (تراجع)' }); } catch (_) {}
        list();
      } });
    }
    var showNB = false, showPY = false, openPY = '';
    /* (seq B1237 · خطّة PUR-B3) حساب جهات التكاليف: شحن الصين⇐سوريا بيندفع لكيو كارجو مو للمورّد ⇐ لكلّ جهة: المجموع · المدفوع · الباقي · سطورها */
    var NOPAYEE = 'ما انكتب لمين اندفعت';
    function payees() {
      if (!g.GMTPoPay) return [];
      var M = {};
      (ships() || []).forEach(function (p) {
        if (!p || /cancel|ملغ/i.test(String(p.status || ''))) return;
        var sc = GMTPoPay.summary(p, payOf ? payOf(p.id) : []);
        (sc.costStates || []).forEach(function (c) {
          if (!(c.amount > 0)) return;
          var k = c.payee || NOPAYEE, x = M[k] || (M[k] = { name: k, total: 0, paid: 0, due: 0, rows: [] });
          var paid = c.state === 'paid' || (sc.costsPaid && !c.info);
          x.total = r2(x.total + c.amount); if (paid) x.paid = r2(x.paid + c.amount); else x.due = r2(x.due + c.amount);
          x.rows.push({ id: p.id, inv: (globalThis.GMTPoName?GMTPoName.of(p):(p.inv_number||'#'+p.id)), at: String(p.inv_date || '').slice(0, 10), label: c.label, amount: c.amount, paid: paid, state: c.state });
        });
      });
      return Object.keys(M).map(function (k) { M[k].rows.sort(function (a, b) { return String(b.at).localeCompare(String(a.at)); }); return M[k]; })
        .sort(function (a, b) { return (a.name === NOPAYEE) - (b.name === NOPAYEE) || b.due - a.due || b.total - a.total; });
    }
    function list() {
      var G = groups(ships(), SUPS, payOf), sim = similar(G), qq = q.trim().toLowerCase(), NB = noBasis();
      var F = G.filter(function (x) { return !qq || (x.name + ' ' + x.names.join(' ')).toLowerCase().indexOf(qq) >= 0; })
        .sort(function (a, b) { return (b.remaining > 0.005) - (a.remaining > 0.005) || b.remaining - a.remaining || String(b.last || '').localeCompare(String(a.last || '')); });
      var owe = G.reduce(function (t, x) { return t + (x.remaining > 0.005 ? x.remaining : 0); }, 0), nOwe = G.filter(function (x) { return x.remaining > 0.005; }).length;
      _gmtM_SH_D04i_5.body.innerHTML = '<div style="background:#fff;border-radius:18px;width:100%;max-width:760px;padding:14px">' +
        '<div style="display:flex;align-items:center;gap:8px"><button type="button" data-sp-x style="' + BTN + '">→ رجوع</button><b style="flex:1;font-size:17px;text-align:center">🏭 الموردون</b><span style="width:70px"></span></div>' +
        '<div style="display:flex;gap:6px;margin:10px 0"><div style="flex:1;background:' + (owe > 0.005 ? '#fef2f2' : '#f0fdf4') + ';border-radius:12px;padding:8px 12px"><div style="font-size:11.5px;color:#64748b;font-weight:800">الباقي علينا لكلّ الموردين</div><div style="font-size:19px;font-weight:900;color:' + (owe > 0.005 ? '#b91c1c' : '#15803d') + '" dir="ltr">' + owe.toFixed(2) + '$</div><div style="font-size:11px;color:#64748b">' + (nOwe ? nOwe + ' مورّد إلهم باقي' : 'كلّه مسدّد') + '</div></div></div>' +
        (function () { var PY = payees(); if (!PY.length) return '';
          var dueAll = PY.reduce(function (t, x) { return t + x.due; }, 0);
          return '<button type="button" data-sp-py style="width:100%;border:1.5px solid #c7d2fe;background:#eef2ff;color:#3730a3;border-radius:12px;padding:8px 12px;font:inherit;font-size:13px;font-weight:900;cursor:pointer;margin-bottom:8px;text-align:right">🚚 لمين دفعنا الشحن والجمارك (' + PY.length + ')' + (dueAll > 0.005 ? ' · لسّا علينا ' + r2(dueAll).toFixed(2) + '$' : ' · كلّها مدفوعة') + ' ' + (showPY ? '▾' : '◂') + '</button>' +
            (showPY ? '<div data-sp-pybox style="margin-bottom:10px">' + PY.map(function (x) {
              var op = openPY === x.name;
              return '<div style="border:1px solid #e0e7ff;border-radius:12px;margin-bottom:6px;overflow:hidden"><div data-sp-pyk="' + esc(x.name) + '" style="display:flex;gap:8px;align-items:center;padding:8px 10px;cursor:pointer;background:#fff"><b style="flex:1">🚚 ' + esc(x.name) + '</b>' +
                '<span style="font-size:11.5px;color:#64748b">كلّها <b dir="ltr">' + x.total.toFixed(2) + '$</b> · دفعنا <b dir="ltr" style="color:#15803d">' + x.paid.toFixed(2) + '$</b></span>' +
                (x.due > 0.005 ? '<b dir="ltr" style="color:#b91c1c">' + x.due.toFixed(2) + '$ باقي</b>' : '<b style="color:#15803d">✅</b>') + '</div>' +
                (op ? '<div data-gmt-list data-gmt-title="' + esc('حساب ' + x.name) + '">' + x.rows.map(function (r) { return '<div data-sp-pay="' + esc(r.id) + '" style="display:flex;gap:8px;padding:6px 10px;border-top:1px solid #eef2ff;font-size:12.5px;cursor:pointer"><span style="flex:1">' + esc(r.label) + ' · ' + esc(r.inv) + ' <span dir="ltr" style="color:#64748b">' + esc(r.at) + '</span></span><b dir="ltr">' + r.amount.toFixed(2) + '$</b><span style="font-weight:900;color:' + (r.paid ? '#15803d' : '#b91c1c') + '">' + (r.paid ? 'مدفوع' : (r.state === 'on_receipt' ? 'عند الاستلام' : 'مو مدفوع')) + '</span></div>'; }).join('') + '</div>' : '') + '</div>';
            }).join('') + '<div style="font-size:11px;color:#64748b">هدول تكاليف الفواتير غير ثمن البضاعة: شحن · جمارك · نقل. اضغط على السطر بتشوف من أيّ فاتورة، ومن «الدفعات» بتكتب «لمين؟». شحن وجمارك الصين بينكتبوا لكيو كارجو لحالهم</div></div>' : '');
        })() +
        (NB.length || BASIS.length ? '<button type="button" data-sp-nb style="width:100%;border:1.5px dashed #f59e0b;background:#fffbeb;color:#92400e;border-radius:12px;padding:8px 12px;font:inherit;font-size:13px;font-weight:900;cursor:pointer;margin-bottom:8px;text-align:right">⚠️ ' + (NB.length ? NB.length + ' منتج بالمخزون بلا أساس شراء (بلا مورّد ولا فاتورة)' : 'كلّ المنتجات إلها أساس شراء') + (BASIS.length ? ' · ✅ ' + BASIS.length + ' انربطوا' : '') + ' ' + (showNB ? '▾' : '◂') + '</button>' +
          (showNB ? '<div data-sp-nbbox style="border:1px solid #fde68a;border-radius:12px;padding:8px;margin-bottom:10px"><div style="font-size:12px;color:#92400e;margin-bottom:6px">«ما في شي اسمه بلا مورّد» — هدول بالمخزون وما إلهم فاتورة شراء ⇐ اضغط «🔗 اربط» جنب كلّ واحد: إمّا بفاتورة من فواتير مورّده (بتنفتح وبينضاف سطر)، أو «بضاعة قديمة من قبل النظام» (بينسجّل المورّد بلا ما يتغيّر أيّ مبلغ).</div><div data-gmt-list data-gmt-title="منتجات بلا أساس شراء">' +
            NB.map(function (r) { return '<div style="display:flex;gap:8px;align-items:center;padding:5px 2px;border-bottom:1px solid #fef3c7;font-size:12.5px"><span style="flex:1;font-weight:800">' + esc(r.p.name || '') + '</span><span dir="ltr" style="color:#64748b">' + esc(r.p.barcode || '') + '</span><b>' + r.q + ' قطعة</b><button type="button" data-sp-nblink="' + esc(r.p.id) + '" style="border:1.5px solid #f59e0b;background:#fff;color:#92400e;border-radius:9px;padding:3px 9px;font:inherit;font-size:12px;font-weight:900;cursor:pointer">🔗 اربط</button></div>'; }).join('') + '</div>' +
            (BASIS.length ? '<div style="font-size:12px;font-weight:900;color:#166534;margin:10px 0 4px">✅ انربطوا بمورّد كبضاعة قديمة (' + BASIS.length + ')</div><div data-gmt-list data-gmt-title="منتجات مربوطة كبضاعة قديمة">' +
              BASIS.map(function (b) { return '<div style="display:flex;gap:8px;align-items:center;padding:5px 2px;border-bottom:1px solid #dcfce7;font-size:12.5px"><span style="flex:1;font-weight:800">' + esc(b.product_name || '') + '</span><span>🏭 ' + esc(b.supplier_name) + '</span><b dir="ltr">' + esc(b.qty) + (b.unit_cost != null ? ' × ' + r2(b.unit_cost).toFixed(2) + '$' : '') + '</b><span style="color:#94a3b8;font-size:11px">' + esc(String(b.created_at || '').slice(0, 10)) + (b.created_by ? ' · ' + esc(b.created_by) : '') + '</span><button type="button" data-sp-nbun="' + esc(b.id) + '" title="فكّ الربط (بيضلّ بالسجلّ)" style="border:1px solid #e5e7eb;background:#fff;border-radius:8px;padding:2px 7px;font:inherit;font-size:11.5px;cursor:pointer">↩ فكّ</button></div>'; }).join('') + '</div>' : '') + '</div>' : '') : '') +
        '<div data-sp-order style="font-size:12px;color:#475569;font-weight:700;margin:2px 2px 6px">الترتيب: اللي إلهم باقي علينا فوق (الأكبر أوّل)، وبعدهم المسدّدين حسب آخر شراء.</div>' +
        '<input data-sp-q value="' + esc(q) + '" placeholder="🔎 ابحث عن مورّد…" style="width:100%;box-sizing:border-box;border:1.5px solid #e5e7eb;border-radius:12px;padding:9px 12px;font:inherit;font-size:14px;margin-bottom:6px">' +
        (sim.length ? '<div data-sp-sim style="background:#fffbeb;border:1px solid #fde68a;border-radius:12px;padding:8px 10px;margin-bottom:8px;font-size:12.5px;font-weight:700">🔗 أسماء متشابهة — يمكن نفس المورّد؟ ' + sim.map(function (pr) { return '<div style="margin-top:4px">«' + esc(pr[0].name) + '» و«' + esc(pr[1].name) + '»</div>'; }).join('') + '<div style="font-weight:600;color:#64748b;margin-top:4px">إذا نفسه: افتح واحد منهم ⇐ «🔗 ضمّ اسم»</div></div>' : '') +
        (F.length ? '<div data-gmt-list data-gmt-nosearch data-gmt-title="الموردين — الباقي علينا">' + F.map(function (x) {
          return '<div data-sp-key="' + esc(x.key) + '" style="border:1px solid #e5e7eb;border-radius:14px;padding:10px 12px;margin-top:6px;cursor:pointer;display:flex;gap:10px;align-items:center">' +
            '<div style="flex:1;min-width:0"><div style="font-weight:900;font-size:14.5px;overflow-wrap:anywhere">' + (x.sup ? '⭐ ' : '') + esc(x.name) + '</div>' +
            '<div style="font-size:12px;color:#64748b;margin-top:2px">' + x.invs.length + ' فاتورة' + (x.last ? ' · آخر شراء ' + esc(x.last) : '') + (x.names.length > 1 ? ' · كمان: ' + esc(x.names.filter(function (n) { return n !== x.name; }).join('، ')) : '') + '</div></div>' +
            '<div style="text-align:left;flex:none">' + (x.remaining > 0.005 ? '<div style="font-size:11px;color:#64748b">باقي علينا</div><div style="font-weight:900;color:#b91c1c;font-size:15px" dir="ltr">' + x.remaining.toFixed(2) + '$</div>' : ((x.coming || 0) > 0.005 ? '<div style="font-size:11px;color:#475569;font-weight:800">بعد الاستلام</div><div style="font-weight:900;color:#475569;font-size:15px" dir="ltr">' + x.coming.toFixed(2) + '$</div>' : '<div style="font-weight:900;color:#15803d">✅ مسدّد</div>')) + '</div><span style="color:#94a3b8;font-size:18px">‹</span></div>';
        }).join('') + '</div>' : '<div style="color:#64748b;text-align:center;padding:14px">ما لقيت مورّد بهالاسم.</div>') +
        '<div style="font-size:11px;color:#94a3b8;margin-top:8px">⭐ = إله ملفّ (بيانات وأسماء بديلة) · الباقي محسوب من الفواتير ودفعاتها (فواتير الصين مع شحنها)</div></div>';
      var qi = w.querySelector('[data-sp-q]'); if (qi && list._focus) { qi.focus(); try { qi.setSelectionRange(q.length, q.length); } catch (_) {} }
    }
    /* ملفّ المورّد: الاسم لحاله · الأزرار تحته · كشف الحساب الأحدث فوق والقديم لتحت */
    function profile(x) {
      cur = x; var st = statement(x, payOf), s = x.sup || {};
      if (stYear && st.years.indexOf(stYear) < 0) stYear = ''; var view = st.year(stYear);   /* (B1238) فلترة السنة */
      var info = x.sup ? FIELDS.filter(function (f) { return s[f[0]] && f[0] !== 'notes'; }).map(function (f) { return '<b>' + f[1] + ':</b> ' + esc(s[f[0]]); }) : [];
      if (x.sup && (s.aliases || []).length) info.push('<b>بيعرف كمان باسم:</b> ' + esc(s.aliases.join(' · ')));
      if (!x.sup && x.phone) info.push('☎ ' + esc(x.phone)); if (!x.sup && x.address) info.push(esc(x.address));
      _gmtM_SH_D04i_5.body.innerHTML = '<div style="background:#fff;border-radius:18px;width:100%;max-width:760px;padding:14px">' +
        '<div style="display:flex;align-items:center;gap:8px"><button type="button" data-sp-back style="' + BTN + '">→ رجوع</button><span style="flex:1"></span><button type="button" data-sp-x style="' + BTN + '">✕</button></div>' +
        '<div style="font-weight:900;font-size:18px;margin:10px 0 6px;overflow-wrap:anywhere">' + (x.sup ? '⭐ ' : '') + esc(x.name) + '</div>' +
        '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px"><button type="button" data-sp-print style="' + BTN + '">🖨️ اطبع كشف الحساب</button>' +
        (x.remaining > 0.005 && g.GMTPoPay ? '<button type="button" data-sp-payall style="border:0;background:#15803d;color:#fff;border-radius:10px;padding:7px 12px;font:inherit;font-size:13px;font-weight:800;cursor:pointer">✅ سجّل دفعة (' + x.remaining.toFixed(2) + '$ باقي)</button>' : '') +
        (x.sup ? '<button type="button" data-sp-edit style="' + BTN + '">✏️ بياناته</button><button type="button" data-sp-link style="' + BTN + '">🔗 ضمّ اسم تاني إله</button>'
          : '<button type="button" data-sp-reg style="border:0;background:#0f1219;color:#fff;border-radius:10px;padding:7px 12px;font:inherit;font-size:13px;font-weight:800;cursor:pointer">⭐ اعمله ملفّ</button>') + '</div>' +
        '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px">' + [['اشترينا منه', x.value, '#0f1219'], ['دفعنالو', x.paid, '#15803d'], ['الباقي علينا', x.remaining, x.remaining > 0.005 ? '#b91c1c' : '#15803d']].concat((x.coming || 0) > 0.005 ? [['بالطريق — بعد الاستلام', x.coming, '#475569']] : []).concat((x.credit || 0) > 0.005 ? [['إلنا عنده (دفعنا زيادة)', x.credit, '#1d4ed8']] : []).map(function (c) { return '<div style="flex:1;min-width:100px;background:#f8fafc;border-radius:12px;padding:8px 10px"><div style="font-size:11.5px;color:#64748b;font-weight:800">' + c[0] + '</div><div style="font-weight:900;font-size:16px;color:' + c[2] + '" dir="ltr">' + c[1].toFixed(2) + '$</div></div>'; }).join('') + '</div>' +
        (info.length ? '<div style="font-size:12.5px;line-height:1.9;margin-bottom:10px;color:#334155">' + info.join(' · ') + '</div>' : '') +
        (payAll && payAll.key === x.key ? payPanel(x) : '') +
        '<div style="display:flex;align-items:center;margin-bottom:6px"><b style="flex:1;font-size:14px">📒 كشف الحساب</b><span style="font-size:11px;color:#64748b">الأحدث فوق · 🧾 بيفتح الفاتورة · 💵 بيفتح الدفعات</span></div>' +
        (st.years.length > 1 ? '<div data-sp-years style="display:flex;gap:5px;flex-wrap:wrap;margin-bottom:6px">' + [''].concat(st.years).map(function (y) { return '<button type="button" data-sp-year="' + y + '" style="border:0;border-radius:999px;padding:5px 11px;font:inherit;font-size:12px;font-weight:900;cursor:pointer;background:' + (stYear === y ? '#0f1219;color:#fff' : '#f1f5f9;color:#334155') + '">' + (y || 'كلّ السنين') + '</button>'; }).join('') + '</div>' : '') +
        (view.rows.length || view.opening ? '<div data-sp-st data-gmt-list data-gmt-noprint style="border:1px solid #eef1f5;border-radius:12px;overflow:hidden">' + view.newest.map(function (r) {
          var inv = r.kind === 'inv';
          var stc = inv ? ({ paid: ['✅ مدفوعة', '#15803d'], partial: ['🟡 جزئية', '#b45309'], unpaid: ['🔴 مو مدفوعة', '#b91c1c'], over: ['🔵 دفعنا زيادة', '#1d4ed8'] }[r.st] || null) : null;
          return '<div ' + (inv ? 'data-sp-inv' : 'data-sp-pay') + '="' + esc(r.id) + '" style="display:flex;gap:8px;align-items:center;padding:8px 10px;border-bottom:1px solid #f1f5f9;cursor:pointer;background:' + (inv ? '#fff' : '#f7fdf9') + '">' +
            '<span style="font-size:18px;flex:none">' + (inv ? '🧾' : '💵') + '</span>' +
            '<div style="flex:1;min-width:0"><div style="font-weight:800;font-size:13px">' + esc(r.text) + (stc ? ' <span style="font-size:11px;font-weight:900;color:' + stc[1] + '">' + stc[0] + '</span>' : '') + (inv && r.costsDue > 0.005 ? ' <span style="font-size:11px;font-weight:900;color:#b91c1c">· 🧾 تكاليف لسّا ' + r.costsDue.toFixed(2) + '$</span>' : '') + '</div><div style="font-size:11px;color:#64748b"><span dir="ltr" style="white-space:nowrap">' + esc(r.at) + '</span> · <span dir="auto" style="white-space:nowrap">' + esc(r.ref) + '</span></div></div>' +
            '<div style="text-align:left;flex:none"><div style="font-weight:900;font-size:13.5px;color:' + (inv ? '#b91c1c' : '#15803d') + '" dir="ltr">' + (inv ? '+' + r.debit.toFixed(2) : '−' + r.credit.toFixed(2)) + '$</div><div style="font-size:10.5px;color:#64748b">الباقي بعدها <b dir="ltr">' + r.balance.toFixed(2) + '$</b></div></div></div>';
        }).join('') + (stYear && Math.abs(view.opening) > 0.004 ? '<div data-sp-opening style="display:flex;justify-content:space-between;padding:8px 10px;background:#f8fafc;font-size:12.5px;font-weight:800"><span>↩️ رصيد سابق (قبل ' + stYear + ')</span><b dir="ltr">' + view.opening.toFixed(2) + '$</b></div>' : '') + '</div><div style="display:flex;justify-content:space-between;align-items:center;margin-top:8px;background:' + (st.balance > 0.005 ? '#fef2f2' : '#f0fdf4') + ';border-radius:12px;padding:8px 12px"><b>الباقي علينا هلّق</b><b dir="ltr" style="font-size:16px;color:' + (st.balance > 0.005 ? '#b91c1c' : '#15803d') + '">' + st.balance.toFixed(2) + '$</b></div>'
          : '<div style="color:#64748b">ما في فواتير.</div>') + '</div>';
    }
    function printSt(x) {
      var st = statement(x, payOf);
      window.GMTPrintOpen('<!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8"><title>كشف حساب ' + esc(x.name) + '</title><style>body{font-family:Tahoma,sans-serif;padding:20px}table{width:100%;border-collapse:collapse;font-size:12px}td,th{border:1px solid #ddd;padding:5px}</style></head><body><h2>كشف حساب المورّد: ' + esc(x.name) + '</h2><p>' + new Date().toLocaleDateString('ar-SY') + ' · اشترينا ' + x.value.toFixed(2) + '$ · دفعنا ' + x.paid.toFixed(2) + '$ · الباقي علينا ' + st.balance.toFixed(2) + '$ · (الأحدث فوق)</p><table><tr><th>التاريخ</th><th>البيان</th><th>المرجع</th><th>فاتورة</th><th>دفعنا</th><th>الباقي بعدها</th></tr>' +
        st.newest.map(function (r) { return '<tr><td>' + esc(r.at) + '</td><td>' + esc(r.text) + '</td><td dir="auto">' + esc(r.ref) + '</td><td>' + (r.debit ? r.debit.toFixed(2) : '') + '</td><td>' + (r.credit ? r.credit.toFixed(2) : '') + '</td><td><b>' + r.balance.toFixed(2) + '</b></td></tr>'; }).join('') + '</table></body></html>');   /* (PRT-D01d) */
    }
    async function refresh(keyWant) { await load(); var G = groups(ships(), SUPS, payOf), x = G.find(function (y) { return y.key === keyWant; }); if (x) profile(x); else list(); if (o.onChange) o.onChange(); }
    w.addEventListener('input', function (e) { var t = e.target.closest('[data-sp-q]'); if (t) { q = t.value; list._focus = true; list(); list._focus = false; } });
    w.addEventListener('click', async function (e) {
      try {
        if (e.target === w || e.target.closest('[data-sp-x]')) { _gmtM_SH_D04i_5.close(); return; }
        if (e.target.closest('[data-sp-back]')) { if (o.start) { _gmtM_SH_D04i_5.close(); return; } cur = null; list(); return; }
        var k = e.target.closest('[data-sp-key]'); if (k) { var G = groups(ships(), SUPS, payOf), x = G.find(function (y) { return y.key === k.getAttribute('data-sp-key'); }); if (x) profile(x); return; }
        var nbl = e.target.closest('[data-sp-nblink]'); if (nbl) { await linkFlow(nbl.getAttribute('data-sp-nblink')); return; }
        var nbu = e.target.closest('[data-sp-nbun]'); if (nbu) { await unlinkBasis(nbu.getAttribute('data-sp-nbun')); return; }
        if (e.target.closest('[data-sp-nb]')) { showNB = !showNB; list(); return; }
        if (e.target.closest('[data-sp-py]')) { showPY = !showPY; list(); return; }
        var pk = e.target.closest('[data-sp-pyk]'); if (pk) { openPY = openPY === pk.getAttribute('data-sp-pyk') ? '' : pk.getAttribute('data-sp-pyk'); list(); return; }
        if (!cur) { var pr0 = e.target.closest('[data-sp-pay]'); if (pr0 && o.onPay) { o.onPay(pr0.getAttribute('data-sp-pay')); return; } }
        if (!cur) return;
        if (e.target.closest('[data-sp-print]')) { printSt(cur); return; }
        var yb = e.target.closest('[data-sp-year]'); if (yb) { stYear = yb.getAttribute('data-sp-year'); profile(cur); return; }
        var pr = e.target.closest('[data-sp-pay]'); if (pr) { var pp = cur.invs.find(function (y) { return String(y.id) === pr.getAttribute('data-sp-pay'); }); if (pp && o.onPay) { o.onPay(pp.id); } else if (pp && o.onOpenInv) { _gmtM_SH_D04i_5.close(); o.onOpenInv(pp.id, pp.inv_type); } return; }   /* (B1238) 💵 ⇐ نافذة الدفعات */
        if (e.target.closest('[data-sp-payall]')) { payAll = { key: cur.key }; profile(cur); return; }
        if (e.target.closest('[data-sp-paycancel]')) { payAll = null; profile(cur); return; }
        if (e.target.closest('[data-sp-paygo]')) {
          var ids = [].map.call(w.querySelectorAll('[data-sp-pi]:checked'), function (c) { return c.getAttribute('data-sp-pi'); });
          if (!ids.length) { GMTAsk.alert('ما علّمت ولا فاتورة.'); return; }
          var useInv = (w.querySelector('[data-sp-pdate]') || {}).value !== 'today', rows = unpaidOf(cur).filter(function (r) { return ids.indexOf(String(r.p.id)) >= 0; });
          var tot = rows.reduce(function (t, r) { return t + r.rem; }, 0);
          if (!(await GMTAsk.confirm('تسجيل ' + rows.length + ' فاتورة لـ«' + cur.name + '» مدفوعة كاملة؟\nالمجموع ' + tot.toFixed(2) + '$'))) return;
          var btn = e.target.closest('[data-sp-paygo]'); btn.disabled = true; btn.textContent = '⏳ عم سجّل…';
          var done = [], bad = [];
          for (var i = 0; i < rows.length; i++) {
            var r = rows[i];
            try { await GMTPoPay.add(r.p, { amount: r.rem, currency: 'USD', kind: 'final', paid_at: useInv && r.p.inv_date ? String(r.p.inv_date).slice(0, 10) : undefined, note: 'دفعة كاملة من ملفّ المورّد (✅ سجّل دفعة)' }); r.p.cash_payment = r2(Number(r.p.cash_payment || 0) + r.rem); done.push(r.p.id); }
            catch (er2) { bad.push((r.p.inv_number || r.p.id) + ': ' + (er2 && er2.message || er2)); }
          }
          try { await GMTPoPay.loadAll(); } catch (_) {}
          if (o.onChange) { try { await o.onChange(done); } catch (_) {} }
          payAll = null; await refresh(cur.key);
          if (bad.length) GMTAsk.alert('انسجّل ' + done.length + ' · ما انسجّل ' + bad.length + ':\n' + bad.join('\n'), { title: 'الموردون' });
          else if (g.showToast) showToast('✅ انسجّلت ' + done.length + ' فاتورة مدفوعة', 'ok');
          return;
        }
        var inv = e.target.closest('[data-sp-inv]'); if (inv && o.onOpenInv) { var p = cur.invs.find(function (y) { return String(y.id) === inv.getAttribute('data-sp-inv'); }); if (p) { _gmtM_SH_D04i_5.close(); o.onOpenInv(p.id, p.inv_type); } return; }
        if (e.target.closest('[data-sp-reg]')) { if (!(await GMTAsk.confirm('تسجيل «' + cur.name + '» كمورّد بملفّ؟ (' + cur.invs.length + ' فاتورة بتنربط فيه — النصّ على الفواتير بيضلّ متل ما هو)'))) return; var sp = await register(cur); await refresh('S:' + sp.id); return; }
        if (e.target.closest('[data-sp-edit]')) {
          var s = cur.sup, v = await GMTAsk.form('بيانات «' + s.name + '» — اكتب بس يلي بتعرفه (لا شي مخترع)', { title: '✏️ بيانات المورّد', okText: 'احفظ', fields: FIELDS.map(function (f) { return { k: f[0], label: f[1], value: s[f[0]] == null ? '' : s[f[0]], type: f[0] === 'lead_days' ? 'number' : undefined }; }) });
          if (!v) return; await saveInfo(s, v); await refresh(cur.key); return;
        }
        if (e.target.closest('[data-sp-link]')) {
          var others = groups(ships(), SUPS, payOf).filter(function (y) { return !y.sup && y.invs.length; });
          if (!others.length) { GMTAsk.alert('ما في أسماء غير مسجّلة للضمّ.'); return; }
          var v2 = await GMTAsk.form('اختر الاسم المكتوب على فواتير قديمة لنفس المورّد «' + cur.name + '» — بيصير اسماً بديلاً وفواتيره بتنربط فيه.', { title: '🔗 ضمّ اسم', okText: 'ضمّ', fields: [{ k: 'n', label: 'الاسم', options: others.map(function (y) { return { v: y.key, t: y.name + ' (' + y.invs.length + ' فاتورة)' }; }) }] });
          if (!v2) return; var grp = others.find(function (y) { return y.key === v2.n; }); if (!grp) return;
          await link(cur.sup, grp); await refresh(cur.key); return;
        }
      } catch (er) { if (g.GMTAsk) GMTAsk.alert('تعذّر: ' + (er && er.message || er), { title: 'الموردون' }); }
    });
    var first = o.start && groups(ships(), SUPS, payOf).find(function (y) { return y.key === o.start; });   /* (PUR-Y01) من قسم «الموردون» ⇐ ملفّه مباشرةً، والرجوع بيسكّر */
    if (first) profile(first); else { o.start = ''; list(); }
    return w;
  }
  /* (seq B1097) الاسم الموحّد للمورّد: من supplier_id أو من أسمائه البديلة — «Shenzhen Shixin» و«وايمن شنزن» مورّد واحد
     بالمقارنات والتقارير (نصّ الفاتورة نفسه ما بيتغيّر) */
  function canon(inv) {
    inv = inv || {}; var nm = String(inv.supplier || '').replace(/\s+/g, ' ').trim();
    if (inv.supplier_id) { var a = SUPS.find(function (s) { return s.id === inv.supplier_id; }); if (a) return a.name; }
    var l = nm.toLowerCase(); if (!l) return nm;
    var b = SUPS.find(function (s) { return [s.name].concat(s.aliases || []).some(function (n) { return String(n || '').replace(/\s+/g, ' ').trim().toLowerCase() === l; }); });
    return b ? b.name : nm;
  }
  function loaded() { return SUPS.length > 0; }
  function _setSups(l) { SUPS = l || []; }
  g.GMTSuppliers = { groups: groups, current: function (ships) { return groups(ships, SUPS, g.GMTPoPay ? GMTPoPay.of : null); }, statement: statement, similar: similar, key: key, open: open, load: load, register: register, link: link, canon: canon, loaded: loaded, _setSups: _setSups };
  if (typeof module !== 'undefined' && module.exports) module.exports = g.GMTSuppliers;
})(typeof window !== 'undefined' ? window : globalThis);
