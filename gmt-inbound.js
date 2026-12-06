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
  var ROWS = [], TRF = [], SHP = {}, FREE = [], LIVE = {}, BUSY = false;
  /* (🐞 A1392 · ٦ ك١) المفتي صار بيطلب «آخر ٤ أرقام من جوال المرسل إليه» مع رقم الشحنة. الشحنات الجاية إلنا: المستلم = إحنا
     ⇐ رقمنا محفوظ مرّة وحدة بـgmt_settings.mufti_phone4 (البوت بيقراه كمان) · وكلّ شحنة فيها phone4 لحالها إذا المستلم غير */
  var US4 = '';
  function p4(v) { return dig(v).slice(-4); }
  async function own4(v) { var x = p4(v); if (x.length !== 4) return null; if (!US4) await saveUs4(x); return x !== US4 ? x : null; }   /* رقمنا ⇐ الإعداد · رقم غير ⇐ مع الشحنة */
  async function loadUs4() { try { var M = db(), r = await fetch(M.url + '/rest/v1/gmt_settings?key=eq.mufti_phone4&select=value', { headers: hdr(M), cache: 'no-store' }); if (r.ok) { var a = await r.json(); US4 = p4(a && a[0] && a[0].value); } } catch (_) {} return US4; }
  async function saveUs4(v) { v = p4(v); if (v.length !== 4 || v === US4) return; try { var M = db(); await fetch(M.url + '/rest/v1/gmt_settings', { method: 'POST', headers: Object.assign({ 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' }, hdr(M)), body: JSON.stringify({ key: 'mufti_phone4', value: v, updated_at: new Date().toISOString() }) }); US4 = v;
    try { g.GMTAudit && GMTAudit.log({ action: 'settings_edit', entity: 'gmt_settings', entityId: 'mufti_phone4', entityName: 'آخر ٤ أرقام جوالنا (المفتي)', newValue: '••' + v.slice(2), sovereign: false }); } catch (_) {} } catch (_) {} }
  var P4_FIELD = function (v) { return { k: 'phone4', label: 'آخر ٤ أرقام من جوال المستلم (المفتي بيطلبها — رقمنا إذا جاية إلنا)', dir: 'ltr', placeholder: '1234', value: v || US4 || '' }; };
  var BRN = { haleb: 'حلب', aleppo: 'حلب', daraa: 'درعا', homs: 'حمص', hama: 'حماة', damascus: 'دمشق', dimashq: 'دمشق', latakia: 'اللاذقية' };
  function brName(k, nm) { return nm || BRN[String(k || '').toLowerCase()] || k || '—'; }
  function db() { var M = g.GMT_DB && g.GMT_DB.MAIN; if (M && M.url) return M; throw new Error('إعدادات القاعدة غير محمّلة'); }
  function hdr(M) { return g.GMT_DB && GMT_DB.headers ? GMT_DB.headers(M) : { apikey: M.key, Authorization: 'Bearer ' + M.key }; }
  async function load() {
    var M = db();
    var r = await fetch(M.url + '/rest/v1/import_log?status=eq.transit&inv_type=eq.instant&select=id,inv_number,inv_type,supplier,inv_date,eta_date,total_amount,cash_payment,currency,shipping_company,tracking_number,dest_branch,items_count,total_qty,items_snapshot,shipping_notes,ship_fee_usd,carrier_live&order=inv_date.desc&limit=200', { headers: hdr(M), cache: 'no-store' });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    ROWS = (await r.json()) || [];
    /* (ORD-F19 · seq B1270) النقل بين الفروع اللي لسّا ما انستلم — عرض بس (الاستلام بنقطة البيع) · التسويات (rebuild) والعجز مو شحنات */
    try { var t = await fetch(M.url + '/rest/v1/branch_stock_transfers?status=eq.pending&from_branch=neq.rebuild&select=id,transfer_number,from_branch,from_branch_name,to_branch,to_branch_name,status,title,note,created_at,sent_at,created_by&order=created_at.desc&limit=200', { headers: hdr(M), cache: 'no-store' });
      if (t.ok) TRF = ((await t.json()) || []).filter(function (x) { return x.from_branch !== x.to_branch; }); } catch (_) {}
    /* (ORD-F20 · B1271) شحنة كلّ نقل (gmt_shipments — طبقة الشحن تبع الأوردرات) */
    SHP = {};
    if (TRF.length) { try { var sh = await fetch(M.url + '/rest/v1/gmt_shipments?ref_type=eq.transfer&voided=eq.false&ref_id=in.(' + TRF.map(function (x) { return x.id; }).join(',') + ')&select=*', { headers: hdr(M), cache: 'no-store' });
      if (sh.ok) ((await sh.json()) || []).forEach(function (r) { SHP[String(r.ref_id)] = r; }); } catch (_) {} }
    /* (ORD-F30 · seq A1373) شحنة جاية إلنا من شخص بلا فاتورة (مرتجع · شي بعتلي · صيانة) — لسّا ما انستلمت */
    try { var fr = await fetch(M.url + '/rest/v1/gmt_shipments?ref_type=eq.inbound&voided=eq.false&received_at=is.null&select=*&order=created_at.desc', { headers: hdr(M), cache: 'no-store' });
      FREE = fr.ok ? ((await fr.json()) || []) : FREE; } catch (_) {}
    if (!US4) await loadUs4();
    return ROWS;
  }
  /* الحالة الحيّة: رقم واحد لكلّ شركة بطلب (١٠ بالدفعة) — نفس قارئ الأوردرات */
  async function liveAll() {
    /* (🐞 A1392) المفتي بدّه آخر ٤ أرقام من جوال المستلم ⇐ phone4 المحفوظ بالفاتورة/الشحنة بيروح مع الرقم */
    var by = {}, ph = {}; function add(pv, n, p4) { if (!pv || !n) return; (by[pv] = by[pv] || []).push(n); if (p4 && !ph[n]) ph[n] = String(p4); }
    ROWS.forEach(function (x) { add(providerOf(x.shipping_company), String(x.tracking_number || '').trim(), x.phone4); });
    TRF.forEach(function (x) { var sh = SHP[String(x.id)]; if (!sh) return; add(providerOf(sh.shipping_company), String(sh.tracking_number || '').trim(), sh.phone4); });
    FREE.forEach(function (x) { add(providerOf(x.shipping_company), String(x.tracking_number || '').trim(), x.phone4); });
    for (var pv in by) {
      var nums = by[pv].filter(function (n, i, a) { return a.indexOf(n) === i; });
      for (var i = 0; i < nums.length; i += 10) {
        try {
          var m = pv === 'mufti' && g.GMTMuftiLive ? await GMTMuftiLive.fetch(nums.slice(i, i + 10).map(function (n) { return { n: n, phone4: p4(ph[n]) || US4 }; })) : (typeof g.carrierFetch === 'function' ? await g.carrierFetch(pv, nums.slice(i, i + 10)) : {});
          Object.keys(m || {}).forEach(function (k) { LIVE[pv + ':' + String(k).replace(/\D/g, '') ] = m[k]; LIVE[pv + ':' + k] = m[k]; });
        } catch (_) { nums.slice(i, i + 10).forEach(function (n) { LIVE[pv + ':' + n] = { __err: 1 }; }); }
      }
    }
  }
  function liveOf(x) { var pv = providerOf(x.shipping_company), n = String(x.tracking_number || '').trim(), st = x.carrier_live && x.carrier_live.cls ? x.carrier_live : null; var fresh = pv && n ? (LIVE[pv + ':' + n] || LIVE[pv + ':' + n.replace(/\D/g, '')] || null) : null; if (fresh && !fresh.__err) return fresh; return st || fresh; }   /* (B1267) القراءة الحيّة أوّلاً · فشلت أو ما في ⇐ آخر حالة حفظها الفحص الدوري (gmt_inbound_sweep كلّ ١٥ د) */
  function dig(n) { return String(n || '').replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); }).replace(/\D/g, ''); }
  /* (seq B1266) «اذا ما حطينا ايصال شحن معناها لسه ما انشحنت» ⇐ بلا رقم = لسّا ما انشحنت · الرقم بينحطّ من هون أو من الماسح */
  function byTracking(n) { var d = dig(n); if (d.length < 4) return null; var po = ROWS.find(function (x) { return dig(x.tracking_number) === d; }); if (po) return po;
    var t = TRF.find(function (x) { var s = SHP[String(x.id)]; return s && dig(s.tracking_number) === d; });
    if (t) return { id: t.id, kind: 'trf', inv_number: t.transfer_number, supplier: 'نقل ' + brName(t.from_branch, t.from_branch_name) + ' ⇐ ' + brName(t.to_branch, t.to_branch_name) };
    var f = FREE.find(function (x) { return dig(x.tracking_number) === d; });
    return f ? { id: f.id, kind: 'free', inv_number: 'شحنة من ' + (f.sender_name || 'شخص'), supplier: f.sender_name || '' } : null; }
  function trfShip(x) { return SHP[String(x.id)] || null; }
  function trfLive(x) { var sh = trfShip(x); if (!sh) return null; var pv = providerOf(sh.shipping_company), n = String(sh.tracking_number || '').trim(); var fr = pv && n ? (LIVE[pv + ':' + n] || LIVE[pv + ':' + n.replace(/\D/g, '')]) : null; if (fr && !fr.__err) return fr; return sh.carrier_live && sh.carrier_live.cls ? sh.carrier_live : fr; }
  function trfBucket(x) { var sh = trfShip(x); if (!sh || !String(sh.tracking_number || '').trim()) return 'wait'; var st = stageOf(trfLive(x)); return (st === 'branch' || st === 'got') ? 'arr' : 'road'; }
  /* ══ (ORD-F30 · seq A1373) «اذا بعث لي شخص شحنه واعطاني الايصال او مرتجع كيف بسجله عشان اراقب الشحنات ؟ … لازم عندي اضافه شحنه عكسيه شحنه قادمه»
     شحنة جاية إلنا بلا فاتورة ⇐ سطر gmt_shipments (ref_type='inbound') بنفس طبقة الشحن (الحالة الحيّة · الإيصال بالدلو الخاصّ · مراسلة المكتب)
     الاستلام هون = «وصلتنا» بس (ما بيمسّ المخزون ولا المال لحالو) — مرتجع أوردر بالنظام ⇐ استلامه من بطاقة المرتجع (gmt-refund) ══ */
  var REASONS = { ret: '↩️ مرتجع زبون', sent: '📨 شي بعتلي ياه شخص', repair: '🔧 صيانة راجعة', other: '📦 غيره' };
  function freeLive(x) { var pv = providerOf(x.shipping_company), n = String(x.tracking_number || '').trim(); var fr = pv && n ? (LIVE[pv + ':' + n] || LIVE[pv + ':' + n.replace(/\D/g, '')]) : null;
    if (fr && !fr.__err) return fr; return x.carrier_live && x.carrier_live.cls ? x.carrier_live : fr; }
  function freeBucket(x) { if (!String(x.tracking_number || '').trim()) return 'wait'; var st = stageOf(freeLive(x)); return (st === 'branch' || st === 'got') ? 'arr' : 'road'; }
  function freeStale(x) { return staleL(freeLive(x), freeBucket(x)); }
  function uid() { try { if (g.crypto && crypto.randomUUID) return crypto.randomUUID(); } catch (_) {} return 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, function () { return (Math.random() * 16 | 0).toString(16); }); }
  function whoNow() { try { return (g.GMTRole && GMTRole.name && GMTRole.name()) || localStorage.getItem('gmt_operator_name') || ''; } catch (_) { return ''; } }
  var CO_LIST = ['المفتي', 'سات', 'بابل', 'القدموس', 'مسارات', 'هافال', 'الرافدين', 'شوفير'];
  /* (ORD-F31) سؤال الشركة بالرقم — المفتي بيرجّع المرسل (desc) ومكتبه (info) ومكتب الوجهة (receiver.info) · نفس GMTMuftiLive تبع إدخال الأوردر */
  async function lookupSender(num, company, ph4) {
    try {
      var ML = g.GMTMuftiLive; num = dig(num) || String(num || '').trim();
      if (!ML || !num || (company && company !== 'المفتي')) return null;
      if (!US4) await loadUs4(); var m = await ML.fetch([{ n: num, phone4: p4(ph4) || US4 }], { timeoutMs: 20000 }), r = m && (m[num] || m['mufti:' + num]);
      if (!r || !r.found) return { found: false };
      var S = r.sender && typeof r.sender === 'object' ? r.sender : {}, R = r.receiver && typeof r.receiver === 'object' ? r.receiver : {};
      var cls = ML.cls ? ML.cls(r) : '';
      return { found: true, name: String(S.desc || '').trim(), from: String(S.info || '').trim(), to: String(R.info || R.desc || '').trim(),
        live: { cls: cls, provider: 'mufti', level: r.level || 0, status: r.status || '', status_at: r.status_at || '', sender: r.sender || null, receiver: r.receiver || null, checked_at: new Date().toISOString(), changed_at: new Date().toISOString(), src: 'page' } };
    } catch (_) { return null; }
  }
  function normAr(t) { return String(t || '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي'); }
  /* مكتب الوجهة «حلب-الفرقان» ⇐ فرعنا (حلب) — وإذا ما في تطابق واضح ⇐ فاضي (الفورم بيسأل) */
  function branchOfText(t) {
    var n = normAr(t), hit = '', cnt = 0, seen = {};
    Object.keys(BRN).forEach(function (k) { var nm = BRN[k]; if (seen[nm]) return; seen[nm] = 1; if (n.indexOf(normAr(nm)) >= 0) { hit = k; cnt++; } });
    return cnt === 1 ? hit : '';
  }
  async function addFree(file, read) {
    if (!g.GMTAsk || !GMTAsk.form) return null;
    var got = read ? { number: (read.number || (read.tracking && read.tracking.number) || ''), company: read.company || '', sure: !!(read.sure || (read.tracking && /^(match|barcode)$/.test(read.tracking.status || ''))) } : (file ? await readFile(file) : { number: '', company: '' });
    var brs = [], seen = {}; Object.keys(BRN).forEach(function (k) { var n = BRN[k]; if (!seen[n]) { seen[n] = 1; brs.push({ v: k, t: n }); } });
    var fb = curBranch(), defBr = ''; brs.forEach(function (b) { if (b.t === fb) defBr = b.v; });
    /* (ORD-F31 · A1383 «بكفّي ارفع صورة الإيصال وهو بيقرا المعلومات وبيسجّل لحاله») الرقم ⇐ موقع الشركة ⇐ المرسل + مكتبه + فرعنا من مكتب الوجهة */
    if (got.number) { try { showToast('📸 الرقم ' + got.number + ' — عم إسأل الشركة مين باعتها ولوين…', 'info'); } catch (_) {} }
    var lk = got.number ? await lookupSender(got.number, got.company) : null;
    var dKey = lk && lk.to ? branchOfText(lk.to) : '';
    var dupN = got.number && byTracking(got.number);
    var v = null;
    if (file && got.sure && lk && lk.found && lk.name && dKey && !dupN) {   /* كلّ شي واضح ⇐ بتنسجّل لحالها (الرقم من الباركود — مو تقديري) */
      v = { reason: 'sent', sender_name: lk.name, sender_phone: '', company: got.company || 'المفتي', number: got.number, dest_branch: dKey, link_ref: '', note: lk.from ? 'من مكتب ' + lk.from : '', _auto: true };
    }
    if (!v) v = await GMTAsk.form(got.number ? 'الماسح قرا الرقم ' + got.number + (lk && lk.name ? ' — والشركة قالت المرسل «' + lk.name + '»' : '') + ' — تأكّد وكمّل' : 'شحنة جاية إلك من شخص (بلا فاتورة شراء) — بتنتابع متل الأوردر لحدّ ما تستلمها', { title: '📨 شحنة جاية إلي', okText: '✅ سجّلها', fields: [
      { k: 'reason', label: 'شو هي؟', options: Object.keys(REASONS).map(function (k) { return { v: k, t: REASONS[k] }; }), value: 'sent' },
      { k: 'sender_name', label: 'مين باعتها؟', placeholder: 'اسم المرسل', value: (lk && lk.name) || '' },
      { k: 'sender_phone', label: 'رقمه (اختياري)', dir: 'ltr', placeholder: '09…' },
      { k: 'company', label: 'شركة الشحن', options: CO_LIST.map(function (c) { return { v: c, t: c }; }), value: got.company || 'المفتي' },
      { k: 'number', label: 'رقم الإيصال / التتبّع (فاضي إذا لسّا ما بعتها)', value: got.number || '', dir: 'ltr' },
      P4_FIELD(''),
      { k: 'dest_branch', label: 'لأيّ فرع جاية؟', options: brs, value: dKey || defBr || (brs[0] && brs[0].v) },
      { k: 'link_ref', label: 'رقم أوردر أو فاتورة مربوطة (اختياري)', dir: 'ltr' },
      { k: 'note', label: 'شو فيها؟ (اختياري)', placeholder: 'مثلاً: كيس بحري درون', value: lk && lk.from ? 'من مكتب ' + lk.from : '' }],
      submit: function (x) { if (!String(x.sender_name || '').trim()) return { error: 'اكتب مين باعتها', field: 'sender_name' };
        var dp = x.number && byTracking(x.number); if (dp) return { error: 'الرقم ' + x.number + ' مسجّل أصلاً (' + (dp.inv_number || '') + ')', field: 'number' }; return true; } });
    if (!v) return null;
    var M = db(), id = uid(), num = dig(v.number) || String(v.number || '').trim(), docPath = null;
    if (file) { try { var ext = ((String(file.name || '').match(/\.([a-z0-9]{1,5})$/i) || [])[1] || 'jpg').toLowerCase(); var pth = 'po/in-' + id.slice(0, 8) + '/' + Date.now().toString(36) + '.' + ext;
      var up = await fetch(M.url + '/storage/v1/object/po-docs/' + pth, { method: 'POST', headers: { apikey: M.key, Authorization: 'Bearer ' + M.key, 'Content-Type': file.type || 'image/jpeg', 'x-upsert': 'false' }, body: file }); if (up.ok) docPath = pth; } catch (_) {} }
    var row = { id: id, ref_type: 'inbound', ref_id: id, ref_no: num || null, shipping_company: v.company || null, tracking_number: num || null, doc_path: docPath, note: String(v.note || '').trim() || null,
      sender_name: String(v.sender_name || '').trim(), sender_phone: String(v.sender_phone || '').replace(/[^0-9+]/g, '') || null, reason: v.reason || 'other', dest_branch: v.dest_branch || null,
      link_ref: String(v.link_ref || '').trim() || null, created_by: whoNow() || null, voided: false };
    if (p4(v.phone4).length === 4) { if (!US4) await saveUs4(v.phone4); if (p4(v.phone4) !== US4) row.phone4 = p4(v.phone4); }   /* رقم غير رقمنا ⇐ بينحفظ مع الشحنة */
    if (lk && lk.found && lk.live && num && dig(num) === dig(got.number)) row.carrier_live = lk.live;   /* حالة الشركة من أوّل لحظة (السحب الدوري بيكمّل) */
    var r = await fetch(M.url + '/rest/v1/gmt_shipments', { method: 'POST', headers: Object.assign({ 'Content-Type': 'application/json', Prefer: 'return=representation' }, hdr(M)), body: JSON.stringify(row) });
    if (!r.ok) throw new Error('ما انسجّلت الشحنة (HTTP ' + r.status + ')');
    var out = await r.json(); out = Array.isArray(out) ? out[0] : out; FREE.unshift(out || row);
    try { g.GMTAudit && GMTAudit.log({ action: 'inbound_add', entity: 'gmt_shipments', entityId: id, entityName: row.sender_name, newValue: REASONS[row.reason] + ' · ' + (row.shipping_company || '') + ' ' + (num || 'بلا رقم'), sovereign: false }); } catch (_) {}
    try { showToast(v._auto ? '📸 قريت الإيصال وسجّلتها لحالها: من ' + row.sender_name + ' ⇐ ' + brName(row.dest_branch) + ' · ' + (row.shipping_company || '') + ' ' + num + ' — إذا في شي غلط: ⋮ ⇐ ✏️ تعديل'
      : '📨 انسجّلت شحنة جاية من ' + row.sender_name + (num ? ' — رقم ' + num + ' ومتابَعة من موقع الشركة' : ' — حطّ الإيصال لمّا يبعتها'), 'ok'); } catch (_) {}
    return out || row;
  }
  function freeOf(id) { return FREE.find(function (x) { return String(x.id) === String(id); }); }
  async function patchFree(id, body) {
    var M = db(), r = await fetch(M.url + '/rest/v1/gmt_shipments?id=eq.' + encodeURIComponent(id), { method: 'PATCH', headers: Object.assign({ 'Content-Type': 'application/json', Prefer: 'return=representation' }, hdr(M)), body: JSON.stringify(Object.assign({ updated_at: new Date().toISOString() }, body)) });
    if (!r.ok) throw new Error('HTTP ' + r.status); var o = await r.json(); return Array.isArray(o) ? o[0] : o;
  }
  async function recvFree(id) {
    var x = freeOf(id); if (!x) return;
    var msg = 'استلمت شحنة ' + (x.sender_name || '') + (x.tracking_number ? ' (' + x.tracking_number + ')' : '') + '؟' + (x.reason === 'ret' ? '\n\n↩️ إذا هي مرتجع أوردر مسجّل بالنظام: رجّعها للمخزون من بطاقة الأوردر («استلمنا المرتجع») — هون بس بتتعلّم إنها وصلت.' : '');
    if (!(await GMTAsk.confirm(msg, { title: '✅ وصلتنا', okText: '✅ استلمتها' }))) return;
    try { await patchFree(id, { received_at: new Date().toISOString(), received_by: whoNow() || null }); FREE = FREE.filter(function (y) { return String(y.id) !== String(id); });
      try { g.GMTAudit && GMTAudit.log({ action: 'inbound_received', entity: 'gmt_shipments', entityId: String(id), entityName: x.sender_name || '', newValue: 'استلمناها', sovereign: false }); } catch (_) {}
      try { showToast('✅ انستلمت شحنة ' + (x.sender_name || ''), 'ok'); } catch (_) {} refresh(null, false);
    } catch (e) { try { showToast('⚠️ ' + ((e && e.message) || e), 'err'); } catch (_) {} }
  }
  async function numFree(id, file) {
    var x = freeOf(id); if (!x) return null;
    var got = file ? await readFile(file) : { number: x.tracking_number || '', company: x.shipping_company || '' };
    var v = await askNumber(got, got.number ? 'رقم الإيصال ' + got.number + ' — صح؟' : 'اكتب شركة الشحن ورقم الإيصال');
    if (!v || !String(v.number || '').trim()) return null;
    var dp = byTracking(v.number); if (dp && String(dp.id) !== String(id)) { try { GMTAsk.alert('الرقم ' + v.number + ' مسجّل أصلاً (' + (dp.inv_number || '') + ')'); } catch (_) {} return null; }
    var body = { shipping_company: v.company, tracking_number: dig(v.number) || String(v.number).trim(), ref_no: dig(v.number) || String(v.number).trim(), carrier_live: null, phone4: await own4(v.phone4) };
    if (file) { try { var M = db(), ext = ((String(file.name || '').match(/\.([a-z0-9]{1,5})$/i) || [])[1] || 'jpg').toLowerCase(), pth = 'po/in-' + String(id).slice(0, 8) + '/' + Date.now().toString(36) + '.' + ext;
      var up = await fetch(M.url + '/storage/v1/object/po-docs/' + pth, { method: 'POST', headers: { apikey: M.key, Authorization: 'Bearer ' + M.key, 'Content-Type': file.type || 'image/jpeg', 'x-upsert': 'false' }, body: file }); if (up.ok) body.doc_path = pth; } catch (_) {} }
    var o = await patchFree(id, body); Object.assign(x, o || body);
    try { g.GMTAudit && GMTAudit.log({ action: 'po_ship_link', entity: 'gmt_shipments', entityId: String(id), entityName: x.sender_name || '', newValue: body.shipping_company + ' ' + body.tracking_number, sovereign: false }); } catch (_) {}
    return x;
  }
  /* (ORD-F31) تعديل اللي انسجّل (لحاله من الإيصال أو بإيدك) بلا ضياع: بس الحقول اللي تغيّرت + سجلّ قبل/بعد */
  async function editFree(id) {
    var x = freeOf(id); if (!x || !g.GMTAsk || !GMTAsk.form) return null;
    var brs = [], seen = {}; Object.keys(BRN).forEach(function (k) { var n = BRN[k]; if (!seen[n]) { seen[n] = 1; brs.push({ v: k, t: n }); } });
    var v = await GMTAsk.form('عدّل اللي بدّك ياه — الباقي بيضلّ متل ما هو', { title: '✏️ شحنة جاية', okText: '💾 احفظ', fields: [
      { k: 'reason', label: 'شو هي؟', options: Object.keys(REASONS).map(function (k) { return { v: k, t: REASONS[k] }; }), value: x.reason || 'sent' },
      { k: 'sender_name', label: 'مين باعتها؟', value: x.sender_name || '' },
      { k: 'sender_phone', label: 'رقمه (اختياري)', dir: 'ltr', value: x.sender_phone || '' },
      { k: 'dest_branch', label: 'لأيّ فرع جاية؟', options: brs, value: x.dest_branch || (brs[0] && brs[0].v) },
      { k: 'link_ref', label: 'رقم أوردر أو فاتورة مربوطة (اختياري)', dir: 'ltr', value: x.link_ref || '' },
      { k: 'note', label: 'شو فيها؟ (اختياري)', value: x.note || '' }],
      submit: function (y) { return String(y.sender_name || '').trim() ? true : { error: 'اكتب مين باعتها', field: 'sender_name' }; } });
    if (!v) return null;
    var nv = { reason: v.reason || 'other', sender_name: String(v.sender_name || '').trim(), sender_phone: String(v.sender_phone || '').replace(/[^0-9+]/g, '') || null,
      dest_branch: v.dest_branch || null, link_ref: String(v.link_ref || '').trim() || null, note: String(v.note || '').trim() || null };
    var patch = {}, before = {}; Object.keys(nv).forEach(function (k) { if (String(nv[k] == null ? '' : nv[k]) !== String(x[k] == null ? '' : x[k])) { patch[k] = nv[k]; before[k] = x[k] == null ? null : x[k]; } });
    if (!Object.keys(patch).length) { try { showToast('ما تغيّر شي', 'info'); } catch (_) {} return null; }
    var o = await patchFree(id, patch); Object.assign(x, o || patch);
    try { g.GMTAudit && GMTAudit.log({ action: 'inbound_edit', entity: 'gmt_shipments', entityId: String(id), entityName: x.sender_name || '', oldValue: JSON.stringify(before), newValue: JSON.stringify(patch), sovereign: false }); } catch (_) {}
    try { showToast('✏️ انحفظ التعديل', 'ok'); } catch (_) {}
    return x;
  }
  async function moreFree(id) {
    var x = freeOf(id); if (!x) return;
    var k = await GMTAsk.choose('خيارات الشحنة', { title: '⋮ خيارات', choices: [{ k: 'edit', t: '✏️ تعديل المرسل / السبب / الفرع' }, { k: 'num', t: '✏️ تغيير رقم التتبّع / الشركة' }, { k: 'fee', t: Number(x.fee_usd) > 0 ? '💵 تعديل الأجرة (' + Number(x.fee_usd) + '$)' : '💵 أجرة الشحن دفعناها نحنا' }, { k: 'recv', t: '✅ استلمتها' }, { k: 'void', t: '🗑️ إلغاء (انسجّلت غلط)' }] });
    if (k === 'edit') { try { if (await editFree(id)) refresh(null, true); } catch (e) { try { showToast('⚠️ ' + e.message, 'err'); } catch (_) {} } return; }
    if (k === 'num') { try { if (await numFree(id, null)) refresh(null, true); } catch (e) { try { showToast('⚠️ ' + e.message, 'err'); } catch (_) {} } return; }
    if (k === 'fee') return feeFree(id);
    if (k === 'recv') return recvFree(id);
    if (k === 'void') { var why = await GMTAsk.prompt('ليش بدّك تلغيها؟ (بتضلّ بالسجلّ)', { title: 'إلغاء شحنة جاية' }); if (!why || !String(why).trim()) return;
      try { if (x.fee_expense_id) { var M = db(), rv = await fetch(M.url + '/rest/v1/gmt_expenses?id=eq.' + encodeURIComponent(x.fee_expense_id), { method: 'PATCH', headers: Object.assign({ 'Content-Type': 'application/json' }, hdr(M)), body: JSON.stringify({ voided: true, voided_at: new Date().toISOString(), voided_by: whoNow() || 'الأوردرات', void_reason: 'إلغاء الشحنة الجاية: ' + String(why).trim() }) });
          if (!rv.ok) throw new Error('ما قدرت ألغي مصروف أجرتها (HTTP ' + rv.status + ') — ما انلغت الشحنة'); }   /* (A1375) أجرتها بتنلغى معها — ما بيضلّ مصروف يتيم */
        await patchFree(id, { voided: true, voided_at: new Date().toISOString(), voided_by: whoNow() || null, note: ((x.note ? x.note + ' · ' : '') + 'أُلغيت: ' + String(why).trim()) });
        FREE = FREE.filter(function (y) { return String(y.id) !== String(id); });
        try { g.GMTAudit && GMTAudit.log({ action: 'inbound_void', entity: 'gmt_shipments', entityId: String(id), entityName: x.sender_name || '', newValue: String(why).trim(), sovereign: false }); } catch (_) {}
        refresh(null, false); } catch (e) { try { showToast('⚠️ ' + e.message, 'err'); } catch (_) {} } }
  }
  async function contactFreeOffice(id) {
    var x = freeOf(id); if (!x || !x.tracking_number) return;
    var L = freeLive(x) || {}, info = (L.receiver && typeof L.receiver === 'object' ? L.receiver.info : L.receiver_info) || brName(x.dest_branch), of = null;
    try { if (g.GMTOffices && GMTOffices.resolve) of = GMTOffices.resolve(info, x.shipping_company, info); } catch (_) {}
    if (!of) { try { of = (GMTOffices.search(String(info).split(/[-–]/)[0].trim(), x.shipping_company || null, 1) || [])[0]; } catch (_) {} }
    var phone = of && of.phone ? String(of.phone).replace(/\s+/g, '') : '';
    if (!phone) { try { GMTAsk.alert('ما لقيت رقم مكتب الوجهة («' + info + '») بدليل المكاتب.'); } catch (_) {} return; }
    var txt = 'مرحباً، معكم من مجموعة ميديا تيك التجارية.\nبخصوص شحنة جاية إلنا:\n🔖 رقم الإيصال: ' + x.tracking_number + (x.sender_name ? '\n👤 من: ' + x.sender_name : '') + (L.status ? '\n📍 حالتها عندكم: ' + L.status : '') + '\nوين صارت ومتى فينا نستلمها؟ وشكراً';
    try { if (typeof copyToClipboard === 'function') copyToClipboard(txt); } catch (_) {}
    try { if (typeof openWhatsAppChat === 'function') openWhatsAppChat(phone, txt); } catch (_) {}
    try { g.GMTAudit && GMTAudit.log({ action: 'order_contact', entity: 'gmt_shipments', entityId: String(x.id), entityName: x.sender_name || '', field: 'office', newValue: ((of.city || '') + ' ' + (of.name || '') + ' · ' + phone).trim(), sovereign: false }); } catch (_) {}
  }
  /* ربط شحنة نقل: سطر بـgmt_shipments (أوّل مرّة) أو تعديله + صورة الإيصال بالدلو الخاصّ */
  async function attachTrf(trfId, v) {
    var M = db(), x = TRF.find(function (y) { return String(y.id) === String(trfId); }); if (!x) throw new Error('النقل مو موجود');
    var num = dig(v.number) || String(v.number || '').trim(), co = String(v.company || '').trim() || 'المفتي'; if (!num) throw new Error('ما في رقم إيصال');
    var who = ''; try { who = (g.GMTRole && GMTRole.name && GMTRole.name()) || localStorage.getItem('gmt_operator_name') || ''; } catch (_) {}
    var docPath = null;
    if (v.file) { try { var ext = ((String(v.file.name || '').match(/\.([a-z0-9]{1,5})$/i) || [])[1] || 'jpg').toLowerCase(); docPath = 'po/trf-' + String(trfId).replace(/[^0-9a-z]/gi, '').slice(0, 24) + '/' + Date.now().toString(36) + '.' + ext;
      var up = await fetch(M.url + '/storage/v1/object/po-docs/' + docPath, { method: 'POST', headers: { apikey: M.key, Authorization: 'Bearer ' + M.key, 'Content-Type': v.file.type || 'image/jpeg', 'x-upsert': 'false' }, body: v.file }); if (!up.ok) docPath = null; } catch (_) { docPath = null; } }
    var cur = SHP[String(trfId)], body = { shipping_company: co, tracking_number: num, carrier_live: null, updated_at: new Date().toISOString(), phone4: await own4(v.phone4) }; if (docPath) body.doc_path = docPath;
    var r = cur ? await fetch(M.url + '/rest/v1/gmt_shipments?id=eq.' + encodeURIComponent(cur.id), { method: 'PATCH', headers: Object.assign({ 'Content-Type': 'application/json', Prefer: 'return=representation' }, hdr(M)), body: JSON.stringify(body) })
      : await fetch(M.url + '/rest/v1/gmt_shipments', { method: 'POST', headers: Object.assign({ 'Content-Type': 'application/json', Prefer: 'return=representation' }, hdr(M)), body: JSON.stringify(Object.assign({ ref_type: 'transfer', ref_id: String(trfId), ref_no: x.transfer_number || null, created_by: who || null, voided: false }, body)) });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    var out = await r.json(); SHP[String(trfId)] = Array.isArray(out) ? out[0] : out;
    try { g.GMTAudit && GMTAudit.log({ action: 'po_ship_link', entity: 'branch_stock_transfers', entityId: String(trfId), entityName: x.transfer_number || '', newValue: co + ' ' + num, sovereign: false }); } catch (_) {}
    return { company: co, number: num };
  }
  async function linkTrf(trfId, file) {
    var got = file ? await readFile(file) : { number: '', company: '' };
    var v = await askNumber(got, got.number ? 'الماسح قرا الرقم ' + got.number + ' — صح؟' : (file ? 'ما قدرت إقرا الرقم من الصورة — اكتبه' : 'شركة الشحن ورقم الإيصال تبع النقل'));
    if (!v || !String(v.number || '').trim()) return null;
    var dupO = byTracking(v.number); if (dupO && String(dupO.id) !== String(trfId)) { try { GMTAsk.alert('الرقم ' + v.number + ' مربوط أصلاً بـ' + (dupO.inv_number || '')); } catch (_) {} return null; }
    var res = await attachTrf(trfId, { company: v.company, number: v.number, file: file, phone4: v.phone4 });
    try { showToast('🔗 انربط إيصال ' + res.company + ' ' + res.number + ' بالنقل — صار بالطريق ومتابَع', 'ok'); } catch (_) {}
    return res;
  }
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
    var r = await fetch(M.url + '/rest/v1/import_log?id=eq.' + encodeURIComponent(invId), { method: 'PATCH', headers: Object.assign({ 'Content-Type': 'application/json', Prefer: 'return=representation' }, hdr(M)), body: JSON.stringify({ shipping_company: co, tracking_number: num, updated_at: new Date().toISOString(), phone4: await own4(v.phone4) }) });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    var x = ROWS.find(function (y) { return String(y.id) === String(invId); }); if (x) { x.shipping_company = co; x.tracking_number = num; }
    if (v.file) { try { await uploadDoc(invId, v.file, 'إيصال شحن ' + co + ' ' + num + ' (من الأوردرات)'); } catch (e) { try { g.showToast && showToast('⚠️ الرقم انربط بس الصورة ما انرفعت: ' + e.message, 'err'); } catch (_) {} } }
    try { g.GMTAudit && GMTAudit.log({ action: 'po_ship_link', entity: 'import_log', entityId: String(invId), entityName: x ? x.inv_number : '', newValue: co + ' ' + num, sovereign: false }); } catch (_) {}
    return { company: co, number: num };
  }
  /* الماسح: قراءة رقم الإيصال (المفتي · القدموس · مسارات) — الرقم من القراءة بس إذا مؤكّد، وإلّا بيسألك */
  /* (🐞 seq A1388 «حط ايصال الشحن بالاوردرات مو شغال»): كانت تستنّى القراءة الكاملة (باركود + نصّ الفرع + تحميل مكتبة القراءة) بلا ولا إشارة —
     ٢٢ث وأكتر عالموبايل أو بتعلق إذا المكتبة ما انحمّلت ⇐ بتبيّن «ما صار شي». هلّق: إشارة فورية · بنرجع أوّل ما يطلع رقم الباركود (ما بدنا الفرع هون) ·
     وبعد READ_MS بنوقّف وبنفتح الخانة لتكتب الرقم (الصورة بتنحفظ بكلّ الأحوال) */
  var READ_MS = 15000;
  async function readFile(file) {
    var out = { number: '', company: '' };
    if (!g.GMTReceipt || !GMTReceipt.readMufti) return out;
    try { showToast('📷 عم إقرا رقم الإيصال… ثواني', 'info'); } catch (_) {}
    var stop = false, early = null, timer = null;
    try {
      var r = await Promise.race([
        GMTReceipt.readMufti(file, { cancel: function () { return stop; }, onTracking: function (T) { if (T && T.number && !early) { early = T; stop = true; } } }),
        new Promise(function (ok) { var iv = setInterval(function () { if (early) { clearInterval(iv); ok({ tracking: early }); } }, 150); timer = setTimeout(function () { clearInterval(iv); ok(early ? { tracking: early } : { timeout: true }); }, READ_MS); })]);
      stop = true; clearTimeout(timer);
      if (r && r.timeout) { try { showToast('⏱️ ما قدرت إقرا الرقم بسرعة — اكتبه بالخانة (الصورة رح تنحفظ)', 'warning'); } catch (_) {} return out; }
      var T = (r && r.tracking) || {}; out.number = T.number || ''; out.sure = T.status === 'match' || T.status === 'barcode';
      out.company = (r && r.other && r.other.company) || (r && r.company && r.company !== 'المفتي' ? r.company : '') || (out.number ? 'المفتي' : '');
    } catch (_) { stop = true; clearTimeout(timer); }
    return out;
  }
  g.__gmtInboundReadMs = function (ms) { READ_MS = ms; };   /* للاختبار */
  async function askNumber(def, title) {
    if (!g.GMTAsk || !GMTAsk.form) return null;
    return GMTAsk.form(title || 'رقم إيصال الشحن', { title: '🚚 إيصال الشحن', okText: '✅ اربط', fields: [
      { k: 'company', label: 'شركة الشحن', options: ['المفتي', 'سات', 'بابل', 'القدموس', 'مسارات', 'هافال', 'الرافدين', 'شوفير'].map(function (c) { return { v: c, t: c }; }), value: (def && def.company) || 'المفتي' },
      { k: 'number', label: 'رقم الإيصال / التتبّع', value: (def && def.number) || '', dir: 'ltr' }, P4_FIELD(def && def.phone4)] });
  }
  async function linkFile(invId, file) {
    var got = file ? await readFile(file) : { number: '', company: '' };
    var v = await askNumber(got, got.number ? 'الماسح قرا الرقم ' + got.number + ' — صح؟ (عدّله إذا لزم)' : (file ? 'ما قدرت إقرا الرقم من الصورة — اكتبه' : 'اكتب شركة الشحن ورقم الإيصال'));
    if (!v || !String(v.number || '').trim()) return null;
    var dupO = byTracking(v.number); if (dupO && String(dupO.id) !== String(invId)) { try { GMTAsk.alert('الرقم ' + v.number + ' مربوط أصلاً بفاتورة ' + (dupO.inv_number || '#' + dupO.id)); } catch (_) {} return null; }
    var res = await attach(invId, { company: v.company, number: v.number, file: file, phone4: v.phone4 });
    try { g.showToast && showToast('🔗 انربط إيصال ' + res.company + ' ' + res.number + ' بالفاتورة — صار بالطريق ومتابَع', 'ok'); } catch (_) {}
    return res;
  }
  /* من «📥 إدخال الإيصالات» بالأوردرات: إيصال مو لزبون ⇐ «📥 شحنة جاية إلنا» ⇐ اختار الفاتورة */
  async function linkFromBatch(file, read) {
    await load(); var P = pendingShip(), TP = TRF.filter(function (x) { var sh = SHP[String(x.id)]; return !sh || !String(sh.tracking_number || '').trim(); });
    /* (ORD-F30 · A1373) ما في فاتورة شراء ولا نقل ناطر ⇐ شحنة من شخص (مرتجع · شي بعتلي) مباشرة */
    if (!P.length && !TP.length) { var fr0 = await addFree(file, read); return fr0 ? { inv: { inv_number: 'شحنة من ' + (fr0.sender_name || 'شخص') }, company: fr0.shipping_company || '', number: fr0.tracking_number || '' } : null; }
    var num = (read && (read.number || (read.tracking && read.tracking.number))) || '';
    var v = await GMTAsk.form('هاد إيصال شحنة جاية إلنا — لأيّ فاتورة شراء؟', { title: '📥 شحنة جاية إلنا', okText: '✅ اربط', fields: [
      { k: 'inv', label: 'لأيّ شحنة جاية؟', options: P.map(function (x) { return { v: x.id, t: '📦 ' + (x.inv_number || '#' + x.id) + ' · ' + (x.supplier || '') + ' · ' + String(x.inv_date || '').slice(0, 10) + ' · ' + r2(x.total_amount) + '$' }; }).concat(TP.map(function (x) { return { v: 'trf:' + x.id, t: '🔁 ' + (x.transfer_number || '') + ' · نقل ' + brName(x.from_branch, x.from_branch_name) + ' ⇐ ' + brName(x.to_branch, x.to_branch_name) }; })).concat([{ v: 'free', t: '📨 شحنة من شخص (مرتجع · شي بعتلي — بلا فاتورة)' }]) },
      { k: 'company', label: 'شركة الشحن', options: ['المفتي', 'سات', 'بابل', 'القدموس', 'مسارات', 'هافال', 'الرافدين', 'شوفير'].map(function (c) { return { v: c, t: c }; }), value: (read && read.company) || 'المفتي' },
      { k: 'number', label: 'رقم الإيصال', value: num, dir: 'ltr' }] });
    if (v && v.inv === 'free') { var fr1 = await addFree(file, { number: v.number, company: v.company }); return fr1 ? { inv: { inv_number: 'شحنة من ' + (fr1.sender_name || 'شخص') }, company: fr1.shipping_company || '', number: fr1.tracking_number || '' } : null; }
    if (!v || !v.inv || !String(v.number || '').trim()) return null;
    if (String(v.inv).indexOf('trf:') === 0) { var tid = String(v.inv).slice(4), rt = await attachTrf(tid, { company: v.company, number: v.number, file: file }), tx = TRF.find(function (y) { return String(y.id) === tid; }); return { inv: { inv_number: tx ? tx.transfer_number : '' }, company: rt.company, number: rt.number }; }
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
  /* (B1273 · شبكة التأثيرات ⑤ «الراكد ٤٨ س» متل الأوردرات R3) شحنة جاية بالطريق وحالتها عند الشركة ما تغيّرت من ٤٨ ساعة ⇐ تنبيه «تابع مع الشركة» */
  var STALE_MS = 48 * 3600 * 1000;
  function staleL(L, bucket) { if (bucket !== 'road' || !L || !L.changed_at) return 0; var a = Date.now() - new Date(L.changed_at).getTime(); return a > STALE_MS ? Math.floor(a / 86400000) : 0; }
  function poStale(x) { return staleL(liveOf(x), bucketOf(x)); }
  function trStale(x) { return staleL(trfLive(x), trfBucket(x)); }
  function lines() {
    var L = [], arr = 0, road = 0, unshipped = 0;
    ROWS.forEach(function (x) { var st = stageOf(liveOf(x)); if (st === 'branch' || st === 'got') arr++; else if (String(x.tracking_number || '').trim()) road++; else unshipped++; });
    var R = returnsNow();
    if (arr) L.push({ red: 1, k: 'po_arr', ic: '📦', t: arr + ' شحنة مشتريات وصلت فرع الشركة — روح استلمها', go: 'inbound' });
    if (R.atOffice) L.push({ red: 1, k: 'ret_arr', ic: '↩️', t: R.atOffice + ' مرتجع وصل لمكتب الشحن — روح استلمه', go: 'returned' });
    if (road) L.push({ k: 'po_road', ic: '🚚', t: road + ' شحنة مشتريات بالطريق إلنا', go: 'inbound' });
    if (R.onWay) L.push({ k: 'ret_road', ic: '↩️', t: R.onWay + ' مرتجع بالطريق إلنا', go: 'returned' });
    var tArr = TRF.filter(function (x) { return trfBucket(x) === 'arr'; }).length;
    if (tArr) L.push({ red: 1, k: 'trf_arr', ic: '🔁', t: tArr + ' نقل وصل فرع شركة الشحن — روح استلمه', go: 'inbound' });
    if (TRF.length - tArr) L.push({ k: 'trf', ic: '🔁', t: (TRF.length - tArr) + ' نقل بين الفروع جاي', go: 'inbound' });
    var fArr = FREE.filter(function (x) { return freeBucket(x) === 'arr'; }).length;
    if (fArr) L.push({ red: 1, k: 'free_arr', ic: '📨', t: fArr + ' شحنة من أشخاص وصلت فرع شركة الشحن — روح استلمها', go: 'inbound' });
    if (FREE.length - fArr) L.push({ k: 'free', ic: '📨', t: (FREE.length - fArr) + ' شحنة جاية من أشخاص', go: 'inbound' });
    var stale = ROWS.filter(poStale).length + TRF.filter(trStale).length + FREE.filter(freeStale).length;
    if (stale) L.push({ red: 1, k: 'stale', ic: '⚠️', t: stale + ' شحنة جاية ما تحرّكت عند الشركة من ٤٨ ساعة — تابع معهن', go: 'inbound' });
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
  /* ══ (ORD-F27 · seq B1283 «ليش لسه اوردر اللي جاي لعندنا لسه مختلف عن الاوردرات العاديه … طريقه الازرار او طريقه عرض الايصال او حتى الفاتوره المرتبطه»)
     البطاقة الجاية = نفس بطاقة الأوردر حرفياً (P14): نفس الإطار (order-card) · رقم بشريحة · شريط المراحل · شريحة حالة الشركة · «🔗 مرتبط» + زرّ الفاتورة ·
     الاسم والمبلغ · سطور 📍 🏭 🔖 🕒 📝 · زرّ رئيسي كبير + أيقونات ٤٠px (تتبّع · 🏢 المكتب · إيصال الشحن بنفس أيقونته · ⋮). ══ */
  var IB = 'w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors';
  function icoBtn(attr, id, cls, title, inner) { return '<button type="button" ' + attr + '="' + esc(id) + '" class="' + IB + ' ' + cls + '" title="' + esc(title) + '">' + inner + '</button>'; }
  function rcptI() { try { return typeof rcptIcon === 'function' ? rcptIcon() : '🧾'; } catch (_) { return '🧾'; } }
  function lucI(n) { return '<i data-lucide="' + n + '" class="w-4 h-4"></i>'; }
  function rowOf(primary, icons) {   /* نفس otherButtonsHTML: لحدّ ٣ أيقونات جنب الزرّ الكبير — الزيادة لسطر تاني */
    var html = icons.filter(Boolean).join(''), n = icons.filter(Boolean).length;
    return n <= 3 ? '<div class="flex gap-2">' + primary + html + '</div>' : '<div class="flex gap-2">' + primary + '</div><div class="flex gap-1.5 mt-2 justify-end flex-nowrap overflow-x-auto" data-card-icons>' + html + '</div>';
  }
  function liveChip(L, b, co) {
    if (!L || !L.status || L.__err) return '';
    var m = b === 'arr' ? ['📍 وصلت — روح استلمها', 'bg-red-50 border-red-300 text-red-700'] : ['🚚 على الطريق', 'bg-yellow-50 border-yellow-200 text-yellow-800'];
    return '<div class="mb-2 flex flex-wrap gap-1.5 items-center"><span class="inline-block border rounded-lg px-2 py-0.5 text-[11px] font-black ' + m[1] + '">' + m[0] + '</span>' +
      '<span class="text-[11px] font-bold text-gray-500">' + esc(co || 'الشركة') + ': ' + esc(L.status) + (L.status_at ? ' <span dir="ltr">' + esc(L.status_at) + '</span>' : '') + '</span></div>';
  }
  var LINKBTN = 'background:#f0fdf4;border:1.5px solid #bbf7d0;border-radius:8px;padding:2px 9px;font-size:10px;font-weight:900;color:#15803d;cursor:pointer;font-family:inherit;text-decoration:none';
  function itemsLine(x) {
    var it = []; try { it = typeof x.items_snapshot === 'string' ? JSON.parse(x.items_snapshot) : (x.items_snapshot || []); } catch (_) {}
    var names = (Array.isArray(it) ? it : []).filter(Boolean).slice(0, 3).map(function (i) { return (i.name || '') + (Number(i.qty) > 1 ? ' ×' + i.qty : ''); }).join(' · ');
    var more = Array.isArray(it) && it.length > 3 ? ' +' + (it.length - 3) : '';
    return names ? names + more : ((Number(x.items_count) || 0) + ' صنف · ' + (Number(x.total_qty) || 0) + ' قطعة');
  }
  function cardHTML(x) {
    var b = bucketOf(x), L = liveOf(x), lv = b === 'wait' ? 1 : b === 'road' ? 2 : 3;
    var url = null; try { if (x.tracking_number && g.GMTOffices && GMTOffices.trackUrlOf) url = GMTOffices.trackUrlOf(x.shipping_company, x.tracking_number); } catch (_) {}
    var due = r2((Number(x.total_amount) || 0) - (Number(x.cash_payment) || 0)), nd = docsN(x), id = x.id;
    var rcv = L && L.receiver && typeof L.receiver === 'object' ? L.receiver.info : (L && L.receiver_info) || '';
    var snd = L && L.sender && typeof L.sender === 'object' ? (L.sender.desc + (L.sender.info ? ' · ' + L.sender.info : '')) : (L && L.sender) || '';
    var primary = b === 'wait'
      ? '<label class="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-xl text-xs font-black transition-colors text-center cursor-pointer">📷 حطّ إيصال الشحن<input type="file" accept="image/*" data-inbound-file="' + esc(id) + '" style="display:none"></label>'
      : '<button type="button" data-inbound-recv="' + esc(id) + '" class="flex-1 ' + (b === 'arr' ? 'bg-red hover:bg-red-800 text-white' : 'bg-yellow-400 hover:bg-yellow-500 !text-gray-900') + ' py-3 rounded-xl text-xs font-black transition-colors">✅ تأكيد الاستلام</button>';
    var icons = [
      x.tracking_number ? (url ? '<a href="' + esc(url) + '" target="_blank" rel="noopener" class="' + IB + ' bg-white border border-gray-200 text-gray-700 hover:bg-gray-50" title="تتبّع الشحنة بموقع الشركة">' + lucI('map-pin') + '</a>' : '')
        : icoBtn('data-inbound-num', id, 'bg-amber-50 border border-amber-200 text-amber-600 hover:bg-amber-100', 'بلا رقم تتبّع — اكتبه بإيدك', lucI('search-x')),
      x.tracking_number ? icoBtn('data-inbound-msg', id, 'bg-white border border-gray-200 text-gray-600 hover:text-red-600', 'فرع شركة الشحن (الوجهة)', '🏢') : '',
      '<button type="button" data-inbound-fee="' + esc(id) + '" class="h-10 px-2.5 ' + (Number(x.ship_fee_usd) > 0 ? 'bg-emerald-50 border border-emerald-200 text-emerald-700' : 'bg-amber-50 border border-amber-200 text-amber-800') + ' rounded-xl flex items-center justify-center text-[11px] font-black shrink-0" title="أجرة الشحن (تكاليف على المنتجات) — اكتبها أو عدّلها">💵 ' + (Number(x.ship_fee_usd) > 0 ? 'أجرة ' + esc(Number(x.ship_fee_usd)) + '$ ✏️' : 'أجرة الشحن') + '</button>',
      nd ? icoBtn('data-inbound-docs', id, 'bg-amber-50 border border-amber-200 text-amber-600 hover:bg-amber-100', 'عرض إيصال الشحن والمستندات (' + nd + ')', rcptI()) : '',
      b === 'wait' ? '<button type="button" data-inbound-recv="' + esc(id) + '" class="h-10 px-2.5 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center justify-center text-emerald-700 text-[11px] font-black shrink-0" title="وصلت بدون شركة شحن (باليد) — تأكيد الاستلام">✅ استلمناها</button>' : '',
      icoBtn('data-inbound-more', id, 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50 text-lg font-black leading-none', 'خيارات أخرى: المراسلات · تغيير الرقم · الفاتورة', '⋮')
    ];
    return '<div class="order-card card-shadow relative mb-3' + (b === 'arr' ? ' ring-2 ring-red-200' : '') + '" data-inbound-card="' + esc(id) + '" data-inbound-bucket="' + b + '" data-status="shipped">' +
      '<div class="mb-2 flex items-center gap-2 flex-wrap" dir="ltr"><span class="inline-block bg-gray-100 text-gray-600 font-black font-mono text-xs px-3 py-1 rounded-lg tracking-wider">' + esc(x.inv_number || '#' + id) + '</span></div>' +
      miniBar(lv) + liveChip(L, b, x.shipping_company) +
      '<div class="mb-2 flex items-center gap-2 flex-wrap"><span class="order-linked-badge">🔗 فاتورة شراء ' + esc(x.inv_number || '') + '</span>' +
        '<a href="purchase.html?inv=' + encodeURIComponent(id) + '" data-inbound-inv style="' + LINKBTN + '" title="بطاقة فاتورة الشراء: بنودها ودفعها">🧾 الفاتورة</a></div>' +
      '<div class="mb-1"><span style="background:#eff6ff;border:1px solid #bfdbfe;border-radius:6px;padding:2px 7px;font-size:9px;font-weight:900;color:#1e3a8a;">📥 مشتريات جاية إلنا</span></div>' +
      '<div class="flex justify-between items-start mb-3"><div><h4 class="font-black text-gray-800 text-sm">' + esc(x.supplier || 'مورّد') + '</h4>' +
        '<p class="text-[10px] text-gray-400 font-bold">' + esc(String(x.inv_date || '').slice(0, 10)) + '</p></div>' +
        '<span class="text-left leading-tight shrink-0"><span class="text-yellow-700 font-black text-lg">$' + r2(x.total_amount).toLocaleString() + '</span>' +
        (due > 0.005 ? '<span class="block text-[10px] font-black text-red-700">علينا $' + due.toFixed(2) + '</span>' : '<span class="block text-[10px] font-black text-emerald-700">مدفوعة</span>') + '</span></div>' +
      '<div class="text-[11px] text-gray-500 mb-4 pt-3 border-t border-gray-50 space-y-1">' +
        '<div class="font-bold">' + esc(itemsLine(x)) + '</div>' +
        '<p>📍 الوجهة: <span style="font-weight:900">' + esc(brName(x.dest_branch)) + '</span>' + (rcv ? ' — ' + esc(rcv) : '') + '</p>' +
        (x.shipping_company ? '<p>🏭 ' + (snd ? 'من: ' + esc(snd) + ' — ' : '') + '<span class="text-orange-500">' + esc(x.shipping_company) + '</span></p>' : '') +
        (x.tracking_number ? '<p class="text-yellow-700 font-black" dir="rtl">🔖 <span dir="ltr">' + esc(x.tracking_number) + '</span></p>' : '<p class="text-amber-700 font-black">🕓 بانتظار الشحن — لمّا يبعتها المورّد حطّ إيصال الشحن (الماسح بيقرا الرقم)</p>') +
        (poStale(x) ? '<p data-inbound-stale class="text-orange-700 font-black">⚠️ ما تحرّكت عند الشركة من ' + poStale(x) + ' يوم — راسل مكتب الوجهة أو تأكّد من الرقم</p>' : '') +
        (x.shipping_notes ? '<p class="text-gray-600">📝 ' + esc(String(x.shipping_notes).slice(0, 160)) + '</p>' : '') +
      '</div>' + rowOf(primary, icons) + '</div>';
  }
  /* ══ (ORD-F19 · المالك seq B1270 «تبويب مشتريات والنقل وتبويب لحاله للمرتجعات وتبويب يجمع كلّ الشحنات … ومربعات فوق متل الجرد: حلب · حمص …»)
     فوق «لازم نستلمها»: تبويبات بعدّاداتها + مربّع لكلّ فرع وجهة (كم جاي · كم وصل). مربّع الفرع = نفس فلتر الفرع تحت (filter-branch) ══ */
  function curBranch() { var el = doc.getElementById('filter-branch'); return el ? el.value : ''; }
  function activeReturns() { try { return (orders || []).filter(function (o) { return o && !o.is_deleted && o.status !== 'returned' && returnActive(o); }); } catch (_) { return []; } }
  function renderHead() {
    var el = doc.getElementById('inbound-head'); if (!el) return;
    var sub = g.__inSub || 'all', R = activeReturns(), fb = curBranch();
    var n = { po: ROWS.length, trf: TRF.length, ret: R.length, in: FREE.length }; n.all = n.po + n.trf + n.ret + n.in;
    var tabs = [['all', '📥 الكلّ'], ['po', '📦 مشتريات'], ['trf', '🔁 نقل'], ['ret', '↩️ مرتجعات'], ['in', '📨 من أشخاص']];
    /* (seq B1272 «تبويباته مثل الاوردرات … تصنيفات وصلت او على الطريق …») صفّ تاني: المرحلة — نفس شكل تبويبات الأوردرات */
    var stg = g.__inStage || 'all', retSt = function (o) { try { return returnStageOf(o); } catch (_) { return 'transit'; } };
    var inType = function (t) { return sub === 'all' || sub === t; };
    var cnt = { arr: 0, road: 0, wait: 0 };
    if (inType('po')) ROWS.forEach(function (x) { cnt[bucketOf(x)]++; });
    if (inType('trf')) TRF.forEach(function (x) { cnt[trfBucket(x)]++; });
    if (inType('in')) FREE.forEach(function (x) { cnt[freeBucket(x)]++; });
    if (inType('ret')) R.forEach(function (o) { var r = retSt(o); if (r === 'arrived') cnt.arr++; else if (r === 'transit') cnt.road++; });
    cnt.all = cnt.arr + cnt.road + cnt.wait;
    var stages = [['all', 'كلّ المراحل'], ['arr', '📍 وصلت — لازم نستلمها'], ['road', '🚚 على الطريق'], ['wait', '🕓 بانتظار الشحن']];
    var TABC = function (on) { return 'snap-start shrink-0 px-5 py-2.5 rounded-xl text-sm ' + (on ? 'font-black bg-dark text-white shadow-md' : 'font-bold bg-white text-gray-500 border border-gray-200'); };
    var B = {};
    var add = function (nm, red) { if (!nm) return; var b = B[nm] || (B[nm] = { n: 0, red: 0 }); b.n++; if (red) b.red++; };
    if (sub === 'all' || sub === 'po') ROWS.forEach(function (x) { add(brName(x.dest_branch), bucketOf(x) === 'arr'); });
    if (sub === 'all' || sub === 'trf') TRF.forEach(function (x) { add(brName(x.to_branch, x.to_branch_name), trfBucket(x) === 'arr'); });
    if (sub === 'all' || sub === 'in') FREE.forEach(function (x) { add(brName(x.dest_branch), freeBucket(x) === 'arr'); });
    if (sub === 'all' || sub === 'ret') R.forEach(function (o) { var st = 'transit'; try { st = returnStageOf(o); } catch (_) {} add(o.branch || '—', st === 'arrived'); });
    var names = Object.keys(B).sort(function (a, b) { return B[b].n - B[a].n; });
    if (fb && names.indexOf(fb) === -1) names.unshift(fb);
    var tot = names.reduce(function (t, k) { return t + (B[k] ? B[k].n : 0); }, 0), totRed = names.reduce(function (t, k) { return t + (B[k] ? B[k].red : 0); }, 0);
    var tile = function (k, lbl, v, on) { return '<button type="button" data-in-br="' + esc(k) + '" class="shrink-0 rounded-2xl border-2 px-3 py-2 text-right ' + (on ? 'bg-dark text-white border-dark' : 'bg-white border-gray-200') + '" style="min-width:92px">' +
      '<div class="text-[11px] font-black ' + (on ? 'text-gray-300' : 'text-gray-500') + '">' + esc(lbl) + '</div><div class="text-lg font-black leading-tight">' + (v ? v.n : 0) + '</div>' +
      (v && v.red ? '<div class="text-[10.5px] font-black ' + (on ? 'text-red-300' : 'text-red-600') + '">🔴 ' + v.red + ' وصلت</div>' : '<div class="text-[10.5px] font-bold ' + (on ? 'text-gray-400' : 'text-gray-400') + '">جاية</div>') + '</button>'; };
    el.innerHTML = '<div class="flex gap-2 overflow-x-auto no-scrollbar pb-1 snap-x" data-in-tabs>' + tabs.map(function (t) { var on = sub === t[0];
        return '<button type="button" data-in-sub="' + t[0] + '" class="' + TABC(on) + '">' + t[1] + ' <span class="inline-block ' + (on ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-500') + ' px-2 py-0.5 rounded-full text-xs mr-1">' + n[t[0]] + '</span></button>'; }).join('') + '</div>' +
      '<div class="flex gap-2 overflow-x-auto no-scrollbar pb-1 snap-x" data-in-stages>' + stages.map(function (t) { var on = stg === t[0], red = t[0] === 'arr' && cnt.arr > 0;
        return '<button type="button" data-in-stage="' + t[0] + '" class="' + TABC(on) + '">' + t[1] + ' <span class="inline-block ' + (red ? 'bg-red-600 text-white animate-pulse' : on ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-500') + ' px-2 py-0.5 rounded-full text-xs mr-1">' + cnt[t[0]] + '</span></button>'; }).join('') + '</div>' +
      '<div class="flex gap-2 overflow-x-auto no-scrollbar pb-1" data-in-tiles>' + tile('', 'كلّ الفروع', { n: tot, red: totRed }, !fb) + names.map(function (k) { return tile(k, k, B[k], fb === k); }).join('') + '</div>' +
      /* (ORD-F30 · A1373) «لازم عندي اضافه شحنه عكسيه شحنه قادمه» */
      '<div class="flex gap-2"><button type="button" data-in-add class="flex-1 rounded-xl border-2 border-dashed border-blue-300 bg-blue-50 text-blue-700 font-black text-sm py-2.5">➕ شحنة جاية إلي (من شخص · مرتجع · صيانة)</button>' +
      '<label class="rounded-xl border-2 border-blue-300 bg-white text-blue-700 font-black text-sm py-2.5 px-3 cursor-pointer" title="صوّر إيصال الشحن ⇐ الرقم بينقرا لحالو">📷<input type="file" accept="image/*" data-in-add-file style="display:none"></label></div>';
  }
  doc.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target : null; if (!t || !t.closest('#inbound-head')) return;
    var b;
    if ((b = t.closest('[data-in-add]'))) { addFree(null).then(function (r) { if (r) refresh(null, true); }, function (er) { try { showToast('⚠️ ' + er.message, 'err'); } catch (_) {} }); return; }
    if ((b = t.closest('[data-in-sub]'))) { g.__inSub = b.getAttribute('data-in-sub'); try { render(); } catch (_) {} return; }
    if ((b = t.closest('[data-in-stage]'))) { g.__inStage = b.getAttribute('data-in-stage'); try { render(); } catch (_) {} return; }
    if ((b = t.closest('[data-in-br]'))) { var sel = doc.getElementById('filter-branch'), v = b.getAttribute('data-in-br') || ''; if (!sel) return;
      if (v && ![].some.call(sel.options, function (o) { return o.value === v; })) { var op = doc.createElement('option'); op.value = v; op.textContent = v; sel.appendChild(op); }
      sel.value = sel.value === v ? '' : v; try { render(); } catch (_) {} }
  });
  function trfCardHTML(x) {
    var sh = trfShip(x), L = trfLive(x), b = trfBucket(x), lv = b === 'wait' ? 1 : b === 'road' ? 2 : 3, to = brName(x.to_branch, x.to_branch_name), id = x.id;
    var url = null; try { if (sh && sh.tracking_number && g.GMTOffices && GMTOffices.trackUrlOf) url = GMTOffices.trackUrlOf(sh.shipping_company, sh.tracking_number); } catch (_) {}
    var rcv = L && L.receiver && typeof L.receiver === 'object' ? L.receiver.info : '', snd = L && L.sender && typeof L.sender === 'object' ? L.sender.info : '';
    var hasN = !!(sh && sh.tracking_number), fee = sh && Number(sh.fee_usd) > 0 ? Number(sh.fee_usd) : 0;
    var primary = !hasN
      ? '<label class="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-xl text-xs font-black transition-colors text-center cursor-pointer">📷 حطّ إيصال الشحن<input type="file" accept="image/*" data-trf-file="' + esc(id) + '" style="display:none"></label>'
      : '<a href="pos.html?go=incoming" data-trf-recv class="flex-1 text-center ' + (b === 'arr' ? 'bg-red hover:bg-red-800 text-white' : 'bg-yellow-400 hover:bg-yellow-500 !text-gray-900') + ' py-3 rounded-xl text-xs font-black transition-colors" title="استلام النقل بالتوقيع بنقطة البيع">✅ تأكيد الاستلام (' + esc(to) + ')</a>';
    var icons = [
      hasN ? (url ? '<a href="' + esc(url) + '" target="_blank" rel="noopener" class="' + IB + ' bg-white border border-gray-200 text-gray-700 hover:bg-gray-50" title="تتبّع الشحنة بموقع الشركة">' + lucI('map-pin') + '</a>' : '')
        : icoBtn('data-trf-num', id, 'bg-amber-50 border border-amber-200 text-amber-600 hover:bg-amber-100', 'بلا رقم تتبّع — اكتبه بإيدك', lucI('search-x')),
      !hasN ? '<a href="pos.html?go=incoming" data-trf-recv class="h-10 px-2.5 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center justify-center text-emerald-700 text-[11px] font-black shrink-0" title="وصلت بدون شركة شحن (باليد) — تأكيد الاستلام بنقطة البيع">✅ استلمناها</a>' : '',
      hasN ? icoBtn('data-trf-msg', id, 'bg-white border border-gray-200 text-gray-600 hover:text-red-600', 'فرع شركة الشحن (الوجهة)', '🏢') : '',
      sh && sh.doc_path ? icoBtn('data-trf-doc', id, 'bg-amber-50 border border-amber-200 text-amber-600 hover:bg-amber-100', 'عرض إيصال الشحن', rcptI()) : '',
      sh ? (fee ? '<button type="button" data-trf-fee="' + esc(id) + '" data-trf-fee-done class="h-10 px-2.5 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center justify-center text-emerald-700 text-[11px] font-black shrink-0" title="أجرة الشحن مسجّلة مصروف على ' + esc(to) + ' — اضغط لتعدّلها">💵 أجرة ' + esc(fee) + '$ ⇐ مصروف ' + esc(to) + ' ✏️</button>'
        : '<button type="button" data-trf-fee="' + esc(id) + '" class="h-10 px-2.5 bg-amber-50 border border-amber-200 rounded-xl flex items-center justify-center text-amber-800 text-[11px] font-black shrink-0" title="أجرة الشحن ⇐ مصروف على ' + esc(to) + '">💵 أجرة الشحن</button>') : '',
      icoBtn('data-trf-more', id, 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50 text-lg font-black leading-none', 'خيارات أخرى: المراسلات · تغيير الرقم', '⋮')
    ];
    return '<div class="order-card card-shadow relative mb-3' + (b === 'arr' ? ' ring-2 ring-red-200' : '') + '" data-inbound-trf="' + esc(id) + '" data-trf-bucket="' + b + '" data-status="shipped">' +
      '<div class="mb-2 flex items-center gap-2 flex-wrap" dir="ltr"><span class="inline-block bg-gray-100 text-gray-600 font-black font-mono text-xs px-3 py-1 rounded-lg tracking-wider">' + esc(x.transfer_number || '') + '</span></div>' +
      miniBar(lv) + liveChip(L, b, sh && sh.shipping_company) +
      '<div class="mb-2 flex items-center gap-2 flex-wrap"><span class="order-linked-badge">🔗 فاتورة نقل ' + esc(x.transfer_number || '') + '</span></div>' +
      '<div class="mb-1"><span style="background:#eff6ff;border:1px solid #bfdbfe;border-radius:6px;padding:2px 7px;font-size:9px;font-weight:900;color:#1e3a8a;">🚚 نقلٌ بين الفروع — جاي إلنا</span></div>' +
      '<div class="flex justify-between items-start mb-3"><div><h4 class="font-black text-gray-800 text-sm">' + esc(brName(x.from_branch, x.from_branch_name)) + ' ⇐ ' + esc(to) + '</h4>' +
        '<p class="text-[10px] text-gray-400 font-bold">' + esc(String(x.sent_at || x.created_at || '').slice(0, 10)) + (x.created_by ? ' · بعتها ' + esc(x.created_by) : '') + '</p></div></div>' +
      '<div class="text-[11px] text-gray-500 mb-4 pt-3 border-t border-gray-50 space-y-1">' +
        ((x.title || x.note) ? '<div class="font-bold">' + esc(String(x.title || x.note).slice(0, 140)) + '</div>' : '') +
        '<p>📍 الوجهة: <span style="font-weight:900">' + esc(to) + '</span>' + (rcv ? ' — ' + esc(rcv) : '') + '</p>' +
        (sh && sh.shipping_company ? '<p>🏭 ' + (snd ? 'من: ' + esc(snd) + ' — ' : '') + '<span class="text-orange-500">' + esc(sh.shipping_company) + '</span></p>' : '') +
        (hasN ? '<p class="text-yellow-700 font-black">🔖 <span dir="ltr">' + esc(sh.tracking_number) + '</span></p>' : '<p class="text-amber-700 font-black">🕓 بانتظار الشحن — إذا انبعت مع شركة شحن حطّ الإيصال (الماسح بيقرا الرقم)</p>') +
        (trStale(x) ? '<p data-inbound-stale class="text-orange-700 font-black">⚠️ ما تحرّكت عند الشركة من ' + trStale(x) + ' يوم — راسل مكتب الوجهة</p>' : '') +
      '</div>' + rowOf(primary, icons) + '</div>';
  }
  /* (ORD-F30) بطاقة الشحنة الجاية من شخص — نفس إطار بطاقة النقل/الأوردر (P14) */
  function freeCardHTML(x) {
    var L = freeLive(x), b = freeBucket(x), lv = b === 'wait' ? 1 : b === 'road' ? 2 : 3, id = x.id, hasN = !!String(x.tracking_number || '').trim();
    var url = null; try { if (hasN && g.GMTOffices && GMTOffices.trackUrlOf) url = GMTOffices.trackUrlOf(x.shipping_company, x.tracking_number); } catch (_) {}
    var rcv = L && L.receiver && typeof L.receiver === 'object' ? L.receiver.info : '', st = freeStale(x);
    var primary = !hasN
      ? '<label class="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-xl text-xs font-black transition-colors text-center cursor-pointer">📷 حطّ إيصال الشحن<input type="file" accept="image/*" data-free-file="' + esc(id) + '" style="display:none"></label>'
      : '<button type="button" data-free-recv="' + esc(id) + '" class="flex-1 ' + (b === 'arr' ? 'bg-red hover:bg-red-800 text-white' : 'bg-yellow-400 hover:bg-yellow-500 !text-gray-900') + ' py-3 rounded-xl text-xs font-black transition-colors">✅ استلمتها</button>';
    var icons = [
      hasN ? (url ? '<a href="' + esc(url) + '" target="_blank" rel="noopener" class="' + IB + ' bg-white border border-gray-200 text-gray-700 hover:bg-gray-50" title="تتبّع الشحنة بموقع الشركة">' + lucI('map-pin') + '</a>' : '')
        : icoBtn('data-free-num', id, 'bg-amber-50 border border-amber-200 text-amber-600 hover:bg-amber-100', 'بلا رقم تتبّع — اكتبه بإيدك', lucI('search-x')),
      hasN ? icoBtn('data-free-msg', id, 'bg-white border border-gray-200 text-gray-600 hover:text-red-600', 'فرع شركة الشحن (الوجهة)', '🏢') : '',
      x.doc_path ? icoBtn('data-free-doc', id, 'bg-amber-50 border border-amber-200 text-amber-600 hover:bg-amber-100', 'عرض إيصال الشحن', rcptI()) : '',
      x.sender_phone ? '<a href="tel:' + esc(x.sender_phone) + '" class="' + IB + ' bg-white border border-gray-200 text-gray-700 hover:bg-gray-50" title="اتّصل بالمرسل">📞</a>' : '',
      Number(x.fee_usd) > 0 ? '<button type="button" data-free-fee="' + esc(id) + '" class="h-10 px-2.5 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center justify-center text-emerald-700 text-[11px] font-black shrink-0" title="الأجرة اللي دفعناها مسجّلة مصروف — اضغط لتعدّلها">💵 ' + esc(Number(x.fee_usd)) + '$ ✏️</button>' : '',
      icoBtn('data-free-more', id, 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50 text-lg font-black leading-none', 'خيارات أخرى: تغيير الرقم · أجرة دفعناها · استلمتها · إلغاء', '⋮')
    ];
    return '<div class="order-card card-shadow relative mb-3' + (b === 'arr' ? ' ring-2 ring-red-200' : '') + '" data-inbound-free="' + esc(id) + '" data-free-bucket="' + b + '" data-status="shipped">' +
      (hasN ? '<div class="mb-2 flex items-center gap-2 flex-wrap" dir="ltr"><span class="inline-block bg-gray-100 text-gray-600 font-black font-mono text-xs px-3 py-1 rounded-lg tracking-wider">' + esc(x.tracking_number) + '</span></div>' : '') +
      miniBar(lv) + liveChip(L, b, x.shipping_company) +
      '<div class="mb-1"><span style="background:#eff6ff;border:1px solid #bfdbfe;border-radius:6px;padding:2px 7px;font-size:9px;font-weight:900;color:#1e3a8a;">' + esc(REASONS[x.reason] || REASONS.other) + ' — جاية إلنا</span>' +
        (x.link_ref ? ' <span class="order-linked-badge">🔗 ' + esc(x.link_ref) + '</span>' : '') + '</div>' +
      '<div class="flex justify-between items-start mb-3"><div><h4 class="font-black text-gray-800 text-sm">👤 ' + esc(x.sender_name || 'مرسل') + '</h4>' +
        '<p class="text-[10px] text-gray-400 font-bold">' + esc(String(x.created_at || '').slice(0, 10)) + (x.created_by ? ' · سجّلها ' + esc(x.created_by) : '') + '</p></div></div>' +
      '<div class="text-[11px] text-gray-500 mb-4 pt-3 border-t border-gray-50 space-y-1">' +
        (x.note ? '<div class="font-bold">' + esc(String(x.note).slice(0, 140)) + '</div>' : '') +
        '<p>📍 الوجهة: <span style="font-weight:900">' + esc(brName(x.dest_branch)) + '</span>' + (rcv ? ' — ' + esc(rcv) : '') + '</p>' +
        (x.shipping_company ? '<p>🏭 <span class="text-orange-500">' + esc(x.shipping_company) + '</span></p>' : '') +
        (!hasN ? '<p class="text-amber-700 font-black">🕓 بانتظار الشحن — لمّا يبعتها حطّ الإيصال</p>' : '') +
        (st ? '<p data-inbound-stale class="text-orange-700 font-black">⚠️ ما تحرّكت عند الشركة من ' + st + ' يوم — راسل مكتب الوجهة</p>' : '') +
      '</div>' + rowOf(primary, icons) + '</div>';
  }
  /* ⋮ — نفس فكرة «خيارات أخرى» بالأوردر: كلّ اللي ما إلو مكان بالسطر */
  async function moreMenu(kind, id) {
    var ch = kind === 'po'
      ? [{ k: 'log', t: '📜 المراسلات' }, { k: 'num', t: '✏️ تغيير رقم التتبّع / الشركة' }, { k: 'inv', t: '🧾 فتح فاتورة الشراء' }, { k: 'recv', t: '✅ تأكيد الاستلام' }]
      : [{ k: 'num', t: '✏️ تغيير رقم التتبّع / الشركة' }, { k: 'recv', t: '✅ تأكيد الاستلام (نقطة البيع)' }];
    var k = g.GMTAsk && GMTAsk.choose ? await GMTAsk.choose('خيارات الشحنة', { title: '⋮ خيارات', choices: ch }) : null;
    if (!k) return;
    if (kind === 'po') {
      if (k === 'log') return contactLog(id);
      if (k === 'num') { try { if (await linkFile(id, null)) refresh(null, true); } catch (er) { try { showToast('⚠️ ' + er.message, 'err'); } catch (_) {} } return; }
      if (k === 'inv') { location.href = 'purchase.html?inv=' + encodeURIComponent(id); return; }
      if (k === 'recv') return recvPurchase(id, null);
    } else {
      if (k === 'num') { try { if (await linkTrf(id, null)) refresh(null, true); } catch (er) { try { showToast('⚠️ ' + er.message, 'err'); } catch (_) {} } return; }
      if (k === 'recv') { location.href = 'pos.html?go=incoming'; }
    }
  }
  /* (ORD-F28 · seq B1285) أجرة شحن المشتريات من البطاقة بأيّ وقت + تعديل — نفس GMTPoReceive (تكاليف على المنتجات) */
  async function feePo(id) {
    if (!g.GMTPoReceive || !GMTPoReceive.editFee) return;
    var x = ROWS.find(function (y) { return String(y.id) === String(id); }); if (!x) return;
    try { var F = await GMTPoReceive.editFee(x); if (!F || F.skipped) return;
      x.ship_fee_usd = F.fee; showToast('💵 ' + (F.oldFee > 0 ? 'تعدّلت أجرة الشحن ' + F.oldFee + '$ ⇐ ' : 'انسجّلت أجرة ') + F.fee + '$ — انقسمت على المنتجات (المصاريف ' + F.cost_local + '$)', 'ok'); refresh(null, true);
    } catch (e) { try { showToast('⚠️ ما انسجّلت الأجرة: ' + ((e && e.message) || e), 'err'); } catch (_) {} }
  }
  /* (ORD-F26 · seq B1280 «فاتورة النقل اجور شحنها مصروف من المستلم» · «كله بالدولار») أجرة شحن النقل ⇐ مصروف على الفرع المستلِم:
     سطر gmt_expenses (فرع الوجهة · تشغيلي · «أجور شحن نقل») — الأدمن بيختار «انخصمت هلّق» (معتمد) أو «للموافقة» · الموظّف ⇐ للموافقة متل مصروف نقطة البيع
     + gmt_shipments.fee_usd/fee_expense_id (ما بتنسجّل مرّتين) + gmt_audit trf_ship_fee */
  async function feeTrf(id) {
    var x = TRF.find(function (y) { return String(y.id) === String(id); }), sh = x && trfShip(x);
    if (!x || !sh) return;
    var old = Number(sh.fee_usd) > 0 ? Number(sh.fee_usd) : 0;   /* (ORD-F28 · B1285) مسجّلة ⇐ تعديل: المصروف القديم بيتلغى بسبب والجديد بينسجّل (ما في حذف) */
    var to = brName(x.to_branch, x.to_branch_name), adm = false; try { adm = !!(g.GMTRole && GMTRole.isAdmin && GMTRole.isAdmin()); } catch (_) {}
    var fields = [{ k: 'fee', label: 'أجرة الشحن $' + (old ? ' (فاضي أو ٠ = ما في أجرة)' : ''), type: 'number', placeholder: '0', value: old || '' }];
    if (adm) fields.push({ k: 'ap', label: 'من صندوق ' + to, options: [{ v: 'yes', t: '✅ انخصمت من صندوق ' + to + ' هلّق' }, { v: 'no', t: '⏳ لسّا — للموافقة' }], value: 'yes' });
    var v = g.GMTAsk && GMTAsk.form ? await GMTAsk.form((old ? 'الأجرة المسجّلة: ' + old + '$ — عدّلها:\n' : '') + 'أجرة شحن ' + (x.transfer_number || 'النقل') + ' (' + (sh.shipping_company || '') + ' ' + (sh.tracking_number || '') + ')\nبتنسجّل مصروف على ' + to + ' (الفرع المستلِم) · بالدولار', { title: '💵 أجرة شحن النقل', okText: 'سجّل', fields: fields }) : null;
    if (!v) return;
    var fee = Math.round((parseFloat(String(v.fee == null ? '' : v.fee).replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); }).replace(',', '.')) || 0) * 100) / 100;
    if (!(fee > 0) && !old) { try { showToast('اكتب مبلغ الأجرة', 'err'); } catch (_) {} return; }
    if (Math.abs(fee - old) < 0.005) return;
    var who = ''; try { who = (g.GMTRole && GMTRole.name && GMTRole.name()) || ''; } catch (_) {}
    var ap = adm && v.ap !== 'no';
    var row = { branch_key: x.to_branch, title: 'أجور شحن نقل ' + (x.transfer_number || '') + ' — ' + brName(x.from_branch, x.from_branch_name) + ' ⇐ ' + to, amount: fee, currency: 'usd', exchange_rate: null,
      note: [sh.shipping_company, sh.tracking_number ? 'تتبّع ' + sh.tracking_number : '', 'من الأوردرات ⇐ لازم نستلم'].filter(Boolean).join(' · '),
      is_general: false, approved: ap, kind: 'تشغيلي', category: 'أجور شحن نقل', requested_by: who || 'الأوردرات', created_by: who || null, voided: false };
    await feeSave(sh, old, fee, row, who, to, { action: 'trf_ship_fee', entity: 'branch_stock_transfers', entityId: String(x.id), entityName: x.transfer_number || '' });
  }
  /* (ORD-F30 · A1375) كتابة أجرة شحنة واحدة (نقل أو شحنة جاية): المصروف القديم بيتلغى بسبب (ما في حذف) ⇐ الجديد ⇐ gmt_shipments.fee_usd/fee_expense_id ⇐ سجلّ */
  async function feeSave(sh, old, fee, row, who, to, au) {
    var ap = !!row.approved, at = new Date().toISOString(), M = db(), H = Object.assign({ 'Content-Type': 'application/json', Prefer: 'return=representation' }, hdr(M));
    row.approved_at = ap ? at : null;
    try {
      if (old && sh.fee_expense_id) {
        var rv = await fetch(M.url + '/rest/v1/gmt_expenses?id=eq.' + encodeURIComponent(sh.fee_expense_id), { method: 'PATCH', headers: H, body: JSON.stringify({ voided: true, voided_at: at, voided_by: who || 'الأوردرات', void_reason: 'تعديل أجرة الشحن ' + old + '$ ⇐ ' + fee + '$' }) });
        if (!rv.ok) throw new Error('ما قدرت ألغي المصروف القديم (HTTP ' + rv.status + ')');
      }
      var nid = null;
      if (fee > 0) { var r = await fetch(M.url + '/rest/v1/gmt_expenses', { method: 'POST', headers: H, body: JSON.stringify(row) });
        var j = r.ok ? await r.json() : null; if (!r.ok || !Array.isArray(j) || !j[0]) throw new Error('HTTP ' + r.status); nid = j[0].id; }
      var r2 = await fetch(M.url + '/rest/v1/gmt_shipments?id=eq.' + encodeURIComponent(sh.id), { method: 'PATCH', headers: H, body: JSON.stringify({ fee_usd: fee > 0 ? fee : null, fee_expense_id: nid, updated_at: at }) });
      if (r2.ok) { sh.fee_usd = fee > 0 ? fee : null; sh.fee_expense_id = nid; }
      try { g.GMTAudit && GMTAudit.log(Object.assign({ oldValue: old ? old + '$' : null, newValue: fee + '$ ⇐ مصروف ' + to + (ap ? ' (معتمد)' : ' (للموافقة)'), sovereign: false }, au)); } catch (_) {}
      try { showToast(fee > 0 ? '💵 ' + (old ? 'تعدّلت الأجرة ' + old + '$ ⇐ ' : 'انسجّلت أجرة ') + fee + '$ مصروف على ' + to + (ap ? ' — انخصمت من صندوقه' : ' — بانتظار الموافقة') : '💵 انلغت الأجرة (المصروف القديم انلغى بسبب)', 'ok'); } catch (_) {}
      try { render(); } catch (_) {}
    } catch (e) { try { showToast('⚠️ ما انسجّلت الأجرة: ' + ((e && e.message) || e), 'err'); } catch (_) {} }
  }
  /* (ORD-F30 · A1375) أجرة شحنة جاية من شخص: إذا نحنا دفعناها عند الاستلام ⇐ مصروف على فرع الوجهة (نفس مسار أجرة النقل) · إذا المرسل دافعها ⇐ ما في شي */
  async function feeFree(id) {
    var x = freeOf(id); if (!x) return;
    var old = Number(x.fee_usd) > 0 ? Number(x.fee_usd) : 0, to = x.dest_branch ? brName(x.dest_branch) : 'الشركة (عام)', adm = false; try { adm = !!(g.GMTRole && GMTRole.isAdmin && GMTRole.isAdmin()); } catch (_) {}
    var fields = [{ k: 'fee', label: 'الأجرة اللي دفعناها $' + (old ? ' (فاضي أو ٠ = ما دفعنا شي)' : ''), type: 'number', placeholder: '0', value: old || '' }];
    if (adm) fields.push({ k: 'ap', label: 'من صندوق ' + to, options: [{ v: 'yes', t: '✅ انخصمت من صندوق ' + to + ' هلّق' }, { v: 'no', t: '⏳ لسّا — للموافقة' }], value: 'yes' });
    var v = await GMTAsk.form((old ? 'الأجرة المسجّلة: ' + old + '$ — عدّلها:\n' : '') + 'أجرة شحنة ' + (x.sender_name || '') + ' (' + (x.shipping_company || '') + ' ' + (x.tracking_number || '') + ')\nإذا المرسل دافعها ⇐ لا تسجّل شي · إذا دفعناها نحنا ⇐ بتنسجّل مصروف على ' + to + ' · بالدولار', { title: '💵 أجرة الشحنة الجاية', okText: 'سجّل', fields: fields });
    if (!v) return;
    var fee = Math.round((parseFloat(String(v.fee == null ? '' : v.fee).replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); }).replace(',', '.')) || 0) * 100) / 100;
    if (!(fee > 0) && !old) { try { showToast('اكتب مبلغ الأجرة', 'err'); } catch (_) {} return; }
    if (Math.abs(fee - old) < 0.005) return;
    var who = whoNow();
    var row = { branch_key: x.dest_branch || null, title: 'أجور شحن واردة — ' + (REASONS[x.reason] || '').replace(/^\S+\s/, '') + ' من ' + (x.sender_name || 'شخص'), amount: fee, currency: 'usd', exchange_rate: null,
      note: [x.shipping_company, x.tracking_number ? 'تتبّع ' + x.tracking_number : '', x.link_ref ? 'مربوطة ' + x.link_ref : '', 'من الأوردرات ⇐ لازم نستلم ⇐ من أشخاص'].filter(Boolean).join(' · '),
      is_general: !x.dest_branch, approved: adm && v.ap !== 'no', kind: 'تشغيلي', category: 'أجور شحن واردة', requested_by: who || 'الأوردرات', created_by: who || null, voided: false };
    await feeSave(x, old, fee, row, who, to, { action: 'inbound_ship_fee', entity: 'gmt_shipments', entityId: String(x.id), entityName: x.sender_name || '' });
  }
  /* مراسلة مكتب الوجهة لشحنة نقل (نفس مراسلة المشتريات) */
  async function contactTrfOffice(id) {
    var x = TRF.find(function (y) { return String(y.id) === String(id); }), sh = x && trfShip(x); if (!sh) return;
    var L = trfLive(x) || {}, info = (L.receiver && typeof L.receiver === 'object' ? L.receiver.info : '') || brName(x.to_branch, x.to_branch_name), of = null;
    try { if (g.GMTOffices && GMTOffices.resolve) of = GMTOffices.resolve(info, sh.shipping_company, info); } catch (_) {}
    if (!of) { try { of = (GMTOffices.search(String(info).split(/[-–]/)[0].trim(), sh.shipping_company || null, 1) || [])[0]; } catch (_) {} }
    var phone = of && of.phone ? String(of.phone).replace(/\s+/g, '') : '';
    if (!phone) { try { GMTAsk.alert('ما لقيت رقم مكتب الوجهة («' + info + '») بدليل المكاتب.'); } catch (_) {} return; }
    var txt = 'مرحباً، معكم من مجموعة ميديا تيك التجارية.\nبخصوص شحنة نقل بين فروعنا:\n🔖 رقم الإيصال: ' + sh.tracking_number + (L.status ? '\n📍 حالتها عندكم: ' + L.status : '') + '\nإيمتى منقدر نستلمها؟ وشكراً.';
    try { if (typeof copyToClipboard === 'function') copyToClipboard(txt); } catch (_) {}
    try { if (typeof openWhatsAppChat === 'function') openWhatsAppChat(phone, txt); } catch (_) {}
    try { g.GMTAudit && GMTAudit.log({ action: 'order_contact', entity: 'branch_stock_transfers', entityId: String(x.id), entityName: x.transfer_number || '', field: 'office', newValue: ((of.city || '') + ' ' + (of.name || '') + ' · ' + phone).trim(), reason: txt.slice(0, 300), sovereign: false }); } catch (_) {}
  }
  var _cardsBusy = false;
  function renderCards() {
    var lists = { arr: doc.getElementById('list-in-arr'), road: doc.getElementById('list-in-road'), wait: doc.getElementById('list-in-wait') };
    if (!lists.arr) return;
    var by = { arr: [], road: [], wait: [] }, fb = curBranch(), stg = g.__inStage || 'all';
    ROWS.forEach(function (x) { if (fb && brName(x.dest_branch) !== fb) return; by[bucketOf(x)].push(x); });
    var lt = doc.getElementById('list-in-trf');
    if (lt) { var T = TRF.filter(function (x) { return (!fb || brName(x.to_branch, x.to_branch_name) === fb) && (stg === 'all' || trfBucket(x) === stg); }); T.sort(function (a, b) { var o = { arr: 0, road: 1, wait: 2 }; return o[trfBucket(a)] - o[trfBucket(b)]; }); lt.innerHTML = T.length ? T.map(trfCardHTML).join('') : '<p style="font-size:11.5px;color:#94a3b8;font-weight:700;padding:4px 2px">ما في نقل جاي لسّا ما انستلم.</p>'; }
    var lf = doc.getElementById('list-in-free');
    if (lf) { var F = FREE.filter(function (x) { return (!fb || brName(x.dest_branch) === fb) && (stg === 'all' || freeBucket(x) === stg); }); F.sort(function (a, b) { var o = { arr: 0, road: 1, wait: 2 }; return o[freeBucket(a)] - o[freeBucket(b)]; });
      lf.innerHTML = F.length ? F.map(freeCardHTML).join('') : '<p style="font-size:11.5px;color:#94a3b8;font-weight:700;padding:4px 2px">ما في شحنات جاية من أشخاص — «➕ شحنة جاية إلي» فوق</p>'; }
    var showGrp = function (el, on) { if (!el) return; el.style.display = on ? '' : 'none'; var h = el.previousElementSibling; if (h && /^H3$/i.test(h.tagName)) h.style.display = on ? '' : 'none'; };
    ['transit', 'arrived', 'received'].forEach(function (k) { var map = { transit: 'road', arrived: 'arr', received: 'done' }; showGrp(doc.getElementById('list-ret-' + k), stg === 'all' || stg === map[k]); });
    Object.keys(by).forEach(function (k) {
      var el = lists[k]; if (!el) return;
      showGrp(el, stg === 'all' || stg === k);
      var bd = doc.getElementById('badge-in-' + k); if (bd) bd.textContent = by[k].length;
      el.innerHTML = by[k].length ? by[k].map(cardHTML).join('') : '<p style="font-size:11.5px;color:#94a3b8;font-weight:700;padding:4px 2px">—</p>';
    });
    try { if (g.lucide && lucide.createIcons) lucide.createIcons(); } catch (_) {}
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
  /* (ORD-F21 · seq B1272 «تأكيد الاستلام من الاوردر نفسه») — نفس «📦 استلمت» تبع المشتريات (gmt-poreceive.js) من البطاقة هون */
  async function recvPurchase(id, btn) {
    if (!g.GMTPoReceive) { try { showToast('وحدة الاستلام ما انحمّلت — حدّث الصفحة', 'err'); } catch (_) {} return; }
    if (btn) btn.disabled = true;
    try {
      var M = db(), r = await fetch(M.url + '/rest/v1/import_log?id=eq.' + encodeURIComponent(id) + '&select=*', { headers: hdr(M), cache: 'no-store' });
      var s = r.ok ? ((await r.json()) || [])[0] : null; if (!s) throw new Error('الفاتورة مو موجودة');
      var R = await GMTPoReceive.receive(s, { branchName: brName(s.dest_branch), from: 'الأوردرات' });
      if (!R) return;
      if (R.error) { try { showToast('⛔ ' + R.error, 'err'); } catch (_) {} return; }
      try { showToast('✅ انستلمت ' + (s.inv_number || '') + (R.how === 'settle' ? ' — انضمّت للتسوية ' + R.settlement.transfer_number : ' — زادت مخزون ' + brName(s.dest_branch) + ' (' + R.added + ' صنف)') + (R.feeText || ''), (R.fee && R.fee.error) ? 'err' : 'ok'); } catch (_) {}
      await refresh(null, true);
    } catch (e) { try { showToast('⚠️ ' + ((e && e.message) || e), 'err'); } catch (_) {} }
    finally { if (btn) btn.disabled = false; }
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
    if ((b = t.closest('[data-inbound-fee]'))) { feePo(b.getAttribute('data-inbound-fee')); return; }
    if ((b = t.closest('[data-inbound-more]'))) { moreMenu('po', b.getAttribute('data-inbound-more')); return; }
    if ((b = t.closest('[data-inbound-recv]'))) { recvPurchase(b.getAttribute('data-inbound-recv'), b); return; }
  });
  doc.addEventListener('click', async function (e) {
    var t = e.target && e.target.closest ? e.target : null; if (!t || !t.closest('#section-intrf')) return; var b;
    if ((b = t.closest('[data-trf-num]'))) { try { if (await linkTrf(b.getAttribute('data-trf-num'), null)) refresh(null, true); } catch (er) { try { showToast('⚠️ ' + er.message, 'err'); } catch (_) {} } return; }
    if ((b = t.closest('[data-trf-msg]'))) { contactTrfOffice(b.getAttribute('data-trf-msg')); return; }
    if ((b = t.closest('[data-trf-fee]'))) { feeTrf(b.getAttribute('data-trf-fee')); return; }
    if ((b = t.closest('[data-trf-more]'))) { moreMenu('trf', b.getAttribute('data-trf-more')); return; }
    if ((b = t.closest('[data-trf-doc]'))) { var sh = SHP[b.getAttribute('data-trf-doc')]; if (sh && sh.doc_path && g.GMTPoDocs) GMTPoDocs.openDoc({ path: sh.doc_path }); return; }
  });
  doc.addEventListener('click', async function (e) {
    var t = e.target && e.target.closest ? e.target : null; if (!t || !t.closest('#section-infree')) return; var b;
    if ((b = t.closest('[data-free-recv]'))) { recvFree(b.getAttribute('data-free-recv')); return; }
    if ((b = t.closest('[data-free-num]'))) { try { if (await numFree(b.getAttribute('data-free-num'), null)) refresh(null, true); } catch (er) { try { showToast('⚠️ ' + er.message, 'err'); } catch (_) {} } return; }
    if ((b = t.closest('[data-free-msg]'))) { contactFreeOffice(b.getAttribute('data-free-msg')); return; }
    if ((b = t.closest('[data-free-fee]'))) { feeFree(b.getAttribute('data-free-fee')); return; }
    if ((b = t.closest('[data-free-more]'))) { moreFree(b.getAttribute('data-free-more')); return; }
    if ((b = t.closest('[data-free-doc]'))) { var fx = freeOf(b.getAttribute('data-free-doc')); if (fx && fx.doc_path && g.GMTPoDocs) GMTPoDocs.openDoc({ path: fx.doc_path }); return; }
  });
  doc.addEventListener('change', async function (e) {
    var af = e.target && e.target.closest && e.target.closest('#inbound-head [data-in-add-file]');
    if (af && af.files && af.files[0]) { var afile = af.files[0]; af.value = ''; try { if (await addFree(afile)) refresh(null, true); } catch (er) { try { showToast('⚠️ ' + er.message, 'err'); } catch (_) {} } return; }
    var ff = e.target && e.target.closest && e.target.closest('#section-infree [data-free-file]');
    if (ff && ff.files && ff.files[0]) { var ffile = ff.files[0]; ff.value = ''; try { if (await numFree(ff.getAttribute('data-free-file'), ffile)) refresh(null, true); } catch (er) { try { showToast('⚠️ ' + er.message, 'err'); } catch (_) {} } return; }
    var tf = e.target && e.target.closest && e.target.closest('#section-intrf [data-trf-file]');
    if (tf && tf.files && tf.files[0]) { var tfile = tf.files[0]; tf.value = ''; try { if (await linkTrf(tf.getAttribute('data-trf-file'), tfile)) refresh(null, true); } catch (er) { try { showToast('⚠️ ' + er.message, 'err'); } catch (_) {} } return; }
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
  /* (seq B1272 «الشحنة لما توصل يعطينا اشعار انه لازم نستلمها») — غير إشعار الموبايل: بالصفحة نفسها لمّا يوصل شي جديد ⇐ تنبيه + صوت (مرّة لكلّ شحنة بكلّ جهاز) */
  var SEEN_K = 'gmt_inbound_arrived_seen';
  function notifyNew() {
    var seen = {}; try { seen = JSON.parse(localStorage.getItem(SEEN_K) || '{}') || {}; } catch (_) {}
    var fresh = [];
    ROWS.forEach(function (x) { if (bucketOf(x) === 'arr' && !seen['po:' + x.id]) { fresh.push('📦 ' + (x.inv_number || '') + ' · ' + (x.supplier || '')); seen['po:' + x.id] = 1; } });
    TRF.forEach(function (x) { if (trfBucket(x) === 'arr' && !seen['trf:' + x.id]) { fresh.push('🔁 ' + (x.transfer_number || '') + ' ⇐ ' + brName(x.to_branch, x.to_branch_name)); seen['trf:' + x.id] = 1; } });
    FREE.forEach(function (x) { if (freeBucket(x) === 'arr' && !seen['free:' + x.id]) { fresh.push('📨 ' + (x.sender_name || '') + ' ⇐ ' + brName(x.dest_branch)); seen['free:' + x.id] = 1; } });
    if (!fresh.length) return 0;
    try { localStorage.setItem(SEEN_K, JSON.stringify(seen)); } catch (_) {}
    try { showToast('📍 وصلت ' + (fresh.length === 1 ? 'شحنة' : fresh.length + ' شحنات') + ' — لازم نستلمها: ' + fresh.slice(0, 3).join(' · '), 'ok'); } catch (_) {}
    try { if (g.GMTSound && GMTSound.cue) GMTSound.cue('notify'); } catch (_) {}
    return fresh.length;
  }
  async function boot() { var el = doc.getElementById('inbound-strip'); if (!el) return; try { await load(); strip(el); try { render(); } catch (_) {} await liveAll(); strip(el); try { render(); } catch (_) {} notifyNew(); } catch (_) {} }
  g.GMTInbound = { addFree: addFree, editFree: editFree, lookupSender: lookupSender, branchOfText: branchOfText, recvFree: recvFree, free: function () { return FREE; }, freeBucket: freeBucket, REASONS: REASONS, load: load, open: open, strip: strip, lines: lines, renderCards: renderCards, renderHead: renderHead, transfers: function () { return TRF; }, shipments: function () { return SHP; }, trfBucket: trfBucket, attachTrf: attachTrf, linkTrf: linkTrf, cardHTML: cardHTML, bucketOf: bucketOf, contactOffice: contactOffice, recvPurchase: recvPurchase, refresh: refresh, providerOf: providerOf, stageOf: stageOf, summary: summary, rows: function () { return ROWS; }, boot: boot, feeTrf: feeTrf, feeFree: feeFree, poStale: poStale, trStale: trStale, notifyNew: notifyNew, byTracking: byTracking, pendingShip: pendingShip, attach: attach, linkFile: linkFile, linkFromBatch: linkFromBatch, _setLive: function (k, v) { LIVE[k] = v; } };
  if (doc.readyState === 'complete') setTimeout(boot, 1500); else g.addEventListener('load', function () { setTimeout(boot, 1500); });
})(typeof window !== 'undefined' ? window : globalThis);
