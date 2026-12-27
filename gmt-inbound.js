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
    if (g.GMTCarrierProfile) return g.GMTCarrierProfile.liveOf(co);
    var c = String(co || '');
    if (/مفت/.test(c)) return 'mufti';
    if (/(^|\s)(سات|sat)(\s|$)|sat[ -]?cargo|سات كارغو/i.test(c)) return 'sat';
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
    ret: ['⚠️ مرتجع عند الشركة', '#ffedd5', '#9a3412'], nf: ['❔ الرقم مو موجود عند الشركة — تأكّد من رقم الإيصال أو آخر ٤ أرقام من جوال المستلم (✏️ تعديل)', '#fef2f2', '#991b1b'], err: ['⚠️ ما قدرنا نقرا الحالة هلّق', '#f1f5f9', '#475569'], wait: ['⏳ عم نقرا…', '#f1f5f9', '#475569'] };
  var ROWS = [], TRF = [], SHP = {}, FREE = [], LIVE = {}, BUSY = false, DONE = null, DONE_BUSY = false;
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
    var r = await fetch(M.url + '/rest/v1/import_log?status=eq.transit&inv_type=eq.instant&select=id,inv_number,inv_type,supplier,supplier_inv,inv_date,eta_date,total_amount,cash_payment,currency,shipping_company,tracking_number,dest_branch,items_count,total_qty,items_snapshot,shipping_notes,ship_fee_usd,carrier_live,carrier_hist,created_at,phone4&order=inv_date.desc&limit=200', { headers: hdr(M), cache: 'no-store' });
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
    dedupFree(); autoGotFree();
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
  /* (ORD-F07b2) قائمة الشركات من ملفّ الشركة الواحد. */
  var CO_LIST = g.GMTCarrierProfile ? g.GMTCarrierProfile.names() : ['المفتي', 'بابل', 'مسارات', 'سات', 'القدموس', 'الرافدين', 'هافال', 'شوفير'];
  if (g.GMTOffices && GMTOffices.sortCompanies) CO_LIST = GMTOffices.sortCompanies(CO_LIST);   /* (المالك seq 3000) ترتيب الشركات من مصدر واحد */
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
  async function addFree(file, read, pre) {
    if (!g.GMTAsk || !GMTAsk.form) return null;
    var got = read ? { number: (read.number || (read.tracking && read.tracking.number) || ''), company: read.company || '', sure: !!(read.sure || (read.tracking && /^(match|barcode)$/.test(read.tracking.status || ''))) } : (file ? await readFile(file) : { number: '', company: '' });
    var brs = [], seen = {}; Object.keys(BRN).forEach(function (k) { var n = BRN[k]; if (!seen[n]) { seen[n] = 1; brs.push({ v: k, t: n }); } });
    var fb = curBranch(), defBr = ''; brs.forEach(function (b) { if (b.t === fb) defBr = b.v; });
    /* (ORD-F31 · A1383 «بكفّي ارفع صورة الإيصال وهو بيقرا المعلومات وبيسجّل لحاله») الرقم ⇐ موقع الشركة ⇐ المرسل + مكتبه + فرعنا من مكتب الوجهة */
    if (got.number) { try { showToast('📸 الرقم ' + got.number + ' — عم إسأل الشركة مين باعتها ولوين…', 'info'); } catch (_) {} }
    /* (ORD-F44 · seq A1442) جوال المستلم من الإيصال فوراً (خانة «الموبايل» باليسار) ⇐ بيدخل بسؤال الشركة وبيتسجّل مع الشحنة */
    var rcv = got.phone4 ? { phone4: got.phone4 } : (got.phoneP ? await got.phoneP : null);   /* (ORD-F47) انقرا مع الرقم بنفس الوقت */
    if (!rcv && read && file && (got.company || 'المفتي') === 'المفتي' && g.GMTReceipt && GMTReceipt.readRecvPhone) { try { rcv = await GMTReceipt.readRecvPhone(file, {}); } catch (_) { rcv = null; } }   /* الرقم انقرا برّا (إدخال الإيصالات) */
    var r4 = rcv && rcv.phone4 ? rcv.phone4 : '';
    var lk = got.number ? await lookupSender(got.number, got.company, r4) : null;
    var dKey = lk && lk.to ? branchOfText(lk.to) : '';
    var dupN = got.number && byTracking(got.number);
    var v = null;
    if (file && got.sure && lk && lk.found && lk.name && dKey && !dupN) {   /* كلّ شي واضح ⇐ بتنسجّل لحالها (الرقم من الباركود — مو تقديري) */
      v = { reason: 'sent', sender_name: lk.name, sender_phone: '', company: got.company || 'المفتي', number: got.number, phone4: r4, dest_branch: dKey, link_ref: '', note: lk.from ? 'من مكتب ' + lk.from : '', _auto: true };
    }
    if (!v) v = await UI.free({ msg: got.number ? 'الماسح قرا الرقم ' + got.number + (lk && lk.name ? ' — والشركة قالت المرسل «' + lk.name + '»' : '') + ' — تأكّد وكمّل' : 'صوّر الإيصال هون ⇐ الرقم والمرسل بيتعبّوا لحالهن · أو اربطها بفاتورة شراء أو نقل جاي — بتنتابع متل الأوردر لحدّ ما تستلمها',
      file: file, got: got, lk: lk, brs: brs,
      values: { kind: (pre && pre.kind) || 'sent', sender_name: (lk && lk.name) || '', sender_phone: '', company: got.company || 'المفتي', number: got.number || '', phone4: r4, dest_branch: dKey || defBr || (brs[0] && brs[0].v), link_ref: '', note: lk && lk.from ? 'من مكتب ' + lk.from : '' },
      submit: function (x) { var kd = String(x.kind || x.reason || 'sent'), inv = /^(po|trf):/.test(kd);
        if (!inv && !String(x.sender_name || '').trim()) return { error: 'اكتب مين باعتها', field: 'sender_name' };
        if (inv && !String(x.number || '').trim()) return { error: 'اكتب رقم الإيصال (أو صوّره فوق) لتنربط بالفاتورة', field: 'number' };
        var dp = x.number && byTracking(x.number); if (dp && !(inv && String(kd.split(':')[1]) === String(dp.id))) return { error: 'الرقم ' + x.number + ' مسجّل أصلاً (' + (dp.inv_number || '') + ')', field: 'number' }; return true; } });
    if (!v) return null;
    if (v._file) file = v._file; if (v._got) got = v._got; if (v._lk) lk = v._lk;
    /* (ORD-F32 · A1391 «اربط بفاتوره سواء نقل سواء شراء او مرتجع») فاتورة شراء أو نقل جاي ⇐ نفس ربط الإيصال تبعها (ما في سطر مكرّر) */
    var kd = String(v.kind || v.reason || 'sent');
    if (/^po:/.test(kd)) { var pid = kd.slice(3), rp = await attach(pid, { company: v.company, number: v.number, file: file, phone4: v.phone4 }), px = ROWS.find(function (y) { return String(y.id) === String(pid); });
      try { showToast('🔗 انربط إيصال ' + rp.company + ' ' + rp.number + ' بفاتورة الشراء ' + ((px && px.inv_number) || '') + ' — صارت بالطريق ومتابَعة', 'ok'); } catch (_) {}
      return { linked: 'po', inv: px || { inv_number: '' }, shipping_company: rp.company, tracking_number: rp.number, sender_name: (px && px.supplier) || '' }; }
    if (/^trf:/.test(kd)) { var tid = kd.slice(4), rt = await attachTrf(tid, { company: v.company, number: v.number, file: file, phone4: v.phone4 }), tx = TRF.find(function (y) { return String(y.id) === String(tid); });
      try { showToast('🔗 انربط إيصال ' + rt.company + ' ' + rt.number + ' بالنقل ' + ((tx && tx.transfer_number) || '') + ' — صار بالطريق ومتابَع', 'ok'); } catch (_) {}
      return { linked: 'trf', inv: { inv_number: (tx && tx.transfer_number) || '' }, shipping_company: rt.company, tracking_number: rt.number, sender_name: tx ? brName(tx.from_branch, tx.from_branch_name) : '' }; }
    v.reason = REASONS[kd] ? kd : 'other';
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
  /* ══ (ORD-F32 · A1391 «هون فورا ارفع الايصال ويتعرف عليه … اربط بفاتوره سواء نقل سواء شراء او مرتجع») نافذة «📨 شحنة جاية إلي» لحالها:
     الإيصال بينرفع جوّاها ⇐ الرقم (الماسح) ⇐ الشركة بتقول المرسل ومكتب الوجهة ⇐ الحقول بتتعبّى قدّامك · «شو هي؟» فيها فواتير الشراء الفوريّة والنقل الجاي كخيارات
     UI.free(o) ⇒ القيم (+ _file · _got · _lk) أو null — الاختبار بيبدّلها (GMTInbound.ui.free) ══ */
  function kindOptsHTML(cur) {
    var P = ROWS.filter(function (x) { return x.inv_type === 'instant' || !x.inv_type; }), T = TRF;
    var h = '<optgroup label="بلا فاتورة">' + Object.keys(REASONS).map(function (k) { return '<option value="' + k + '"' + (cur === k ? ' selected' : '') + '>' + esc(REASONS[k]) + '</option>'; }).join('') + '</optgroup>';
    if (P.length) h += '<optgroup label="📦 فاتورة شراء فوريّة جاية (لسّا ما انستلمت)">' + P.map(function (x) { var v = 'po:' + x.id; return '<option value="' + esc(v) + '"' + (cur === v ? ' selected' : '') + '>📦 ' + esc((globalThis.GMTPoName?GMTPoName.of(x):(x.inv_number||'#'+x.id)) + (x.tracking_number ? ' · فيها رقم ' + x.tracking_number : '')) + '</option>'; }).join('') + '</optgroup>';
    if (T.length) h += '<optgroup label="🔁 نقل بين الفروع جاي">' + T.map(function (x) { var v = 'trf:' + x.id, sh = SHP[String(x.id)]; return '<option value="' + esc(v) + '"' + (cur === v ? ' selected' : '') + '>🔁 ' + esc((x.transfer_number || '') + ' · ' + brName(x.from_branch, x.from_branch_name) + ' ⇐ ' + brName(x.to_branch, x.to_branch_name) + (sh && sh.tracking_number ? ' · فيه رقم ' + sh.tracking_number : '')) + '</option>'; }).join('') + '</optgroup>';
    return h;
  }
  function freeWin(o) {
    return new Promise(function (resolve) {
      var old = doc.getElementById('gmt-inwin'); if (old) { if (old._gmtClose) old._gmtClose(); else old.remove(); }
      var V = Object.assign({}, o.values || {}), file = o.file || null, got = o.got || null, lk = o.lk || null, done = false;
var _gmtM_SH_D04i_10 = GMTModal.open({ bare: true, dismissible: false, id: 'gmt-inwin' });
      var w = _gmtM_SH_D04i_10.el; w.id = 'gmt-inwin'; w.setAttribute('data-gmt-modal', '');
      /* GMTModal supplies the overlay wrapper. */
      var IN = 'width:100%;box-sizing:border-box;border:1.5px solid #e5e7eb;border-radius:10px;padding:9px 10px;font:inherit;font-size:14px;background:#fff';
      var LB = 'display:block;font-size:12px;font-weight:900;color:#475569;margin:9px 2px 3px';
      var row = function (k, lbl, inner) { return '<div data-inw-row="' + k + '"><label style="' + LB + '">' + lbl + '</label>' + inner + '</div>'; };
      var inp = function (k, ph, dir) { return '<input data-inw="' + k + '" value="' + esc(V[k] || '') + '" placeholder="' + esc(ph || '') + '"' + (dir ? ' dir="' + dir + '"' : '') + ' style="' + IN + '">'; };
      _gmtM_SH_D04i_10.body.innerHTML = '<div style="background:#f8fafc;border-radius:18px;width:100%;max-width:520px;padding:14px">' +
        '<div style="display:flex;align-items:center;gap:8px"><button type="button" data-gmt-close data-inw-x style="border:1.5px solid #e5e7eb;background:#fff;border-radius:10px;padding:7px 12px;font:inherit;font-size:13px;font-weight:800;cursor:pointer">→ رجوع</button><b style="flex:1;font-size:16px;text-align:center">📨 شحنة جاية إلي</b></div>' +
        '<div data-inw-msg style="font-size:12.5px;color:#475569;margin:8px 2px;font-weight:700">' + esc(o.msg || '') + '</div>' +
        '<label data-inw-zone style="display:flex;gap:10px;align-items:center;border:2px dashed #93c5fd;background:#eff6ff;border-radius:14px;padding:10px;cursor:pointer">' +
          '<img data-inw-thumb alt="" style="width:64px;height:64px;object-fit:cover;border-radius:10px;background:#dbeafe;display:' + (file ? 'block' : 'none') + '">' +
          '<span style="flex:1;font-size:13px;font-weight:900;color:#1d4ed8">📷 <span data-inw-ztxt>' + (file ? 'الإيصال انرفع ✅ — بدّلو؟' : 'صوّر أو ارفع إيصال الشحن') + '</span><span data-inw-st style="display:block;font-size:11.5px;font-weight:700;color:#475569;margin-top:2px"></span></span>' +
          '<input type="file" accept="image/*" data-inw-file style="display:none"></label>' +
        row('kind', 'شو هي؟ / مربوطة بـ', '<select data-inw="kind" style="' + IN + '">' + kindOptsHTML(V.kind || 'sent') + '</select>') +
        row('sender_name', 'مين باعتها؟', inp('sender_name', 'اسم المرسل')) +
        row('sender_phone', 'رقمه (اختياري)', inp('sender_phone', '09…', 'ltr')) +
        row('company', 'شركة الشحن', '<select data-inw="company" style="' + IN + '">' + CO_LIST.map(function (c) { return '<option' + (V.company === c ? ' selected' : '') + '>' + esc(c) + '</option>'; }).join('') + '</select>') +
        row('number', 'رقم الإيصال / التتبّع (فاضي إذا لسّا ما انبعتت)', inp('number', '', 'ltr')) +
        row('phone4', 'آخر ٤ أرقام من جوال المستلم (المفتي بيطلبها — رقمنا إذا جاية إلنا)' + (US4 ? '' : ' <b style="color:#b91c1c">— ناقصة: بلاها ما منعرف حالتها</b>'), '<input data-inw="phone4" value="' + esc(V.phone4 || US4 || '') + '" placeholder="1234" dir="ltr" inputmode="numeric" maxlength="4" style="' + IN + '">') +
        row('dest_branch', 'لأيّ فرع جاية؟', '<select data-inw="dest_branch" style="' + IN + '">' + (o.brs || []).map(function (b) { return '<option value="' + esc(b.v) + '"' + (V.dest_branch === b.v ? ' selected' : '') + '>' + esc(b.t) + '</option>'; }).join('') + '</select>') +
        row('link_ref', 'رقم أوردر أو فاتورة مربوطة (اختياري)', inp('link_ref', 'مثلاً رقم الأوردر المرتجع', 'ltr')) +
        row('note', 'شو فيها؟ (اختياري)', inp('note', 'مثلاً: عدسة أوبن بوكس')) +
        '<div data-inw-err style="color:#b91c1c;font-size:12.5px;font-weight:900;min-height:18px;margin-top:8px"></div>' +
        '<div style="display:flex;gap:8px;margin-top:6px"><button type="button" data-inw-ok style="flex:1;border:0;background:#2563eb;color:#fff;border-radius:12px;padding:12px;font:inherit;font-size:14px;font-weight:900;cursor:pointer">✅ سجّلها</button>' +
        '<button type="button" data-inw-x style="border:1.5px solid #e5e7eb;background:#fff;border-radius:12px;padding:12px 16px;font:inherit;font-size:13px;font-weight:800;cursor:pointer">إلغاء</button></div></div>';
      
      var q = function (k) { return w.querySelector('[data-inw="' + k + '"]'); }, st = w.querySelector('[data-inw-st]'), err = w.querySelector('[data-inw-err]');
      function sync() {
        var kd = q('kind').value, inv = /^(po|trf):/.test(kd), mufti = q('company').value === 'المفتي';
        ['sender_name', 'sender_phone', 'dest_branch', 'link_ref'].forEach(function (k) { w.querySelector('[data-inw-row="' + k + '"]').style.display = inv ? 'none' : ''; });
        w.querySelector('[data-inw-row="phone4"]').style.display = mufti ? '' : 'none';
        w.querySelector('[data-inw-ok]').textContent = /^po:/.test(kd) ? '🔗 اربط الإيصال بفاتورة الشراء' : /^trf:/.test(kd) ? '🔗 اربط الإيصال بالنقل' : '✅ سجّلها';
      }
      function setIf(k, v, force) { var el = q(k); if (el && v && (force || !String(el.value || '').trim())) el.value = v; }
      function finish(val) { if (done) return; done = true; try { _gmtM_SH_D04i_10.close(); } catch (_) {} resolve(val); }
      w.addEventListener('click', function (e) { if (e.target === w || e.target.closest('[data-inw-x]')) { finish(null); return; }
        if (e.target.closest('[data-inw-ok]')) {
          var vals = {}; ['kind', 'sender_name', 'sender_phone', 'company', 'number', 'phone4', 'dest_branch', 'link_ref', 'note'].forEach(function (k) { vals[k] = q(k).value; });
          var r = o.submit ? o.submit(vals) : true;
          if (r !== true && r && r.error) { err.textContent = r.error; try { var f = q(r.field); if (f) f.focus(); } catch (_) {} try { g.GMTSound && GMTSound.play('error'); } catch (_) {} return; }
          vals._file = file; vals._got = got; vals._lk = lk; finish(vals);
        } });
      w.addEventListener('change', async function (e) {
        if (e.target.closest('[data-inw="kind"],[data-inw="company"]')) { sync(); return; }
        var fi = e.target.closest('[data-inw-file]'); if (!fi || !fi.files || !fi.files[0]) return;
        file = fi.files[0]; fi.value = '';
        try { var th = w.querySelector('[data-inw-thumb]'); th.src = URL.createObjectURL(file); th.style.display = 'block'; } catch (_) {}
        w.querySelector('[data-inw-ztxt]').textContent = 'الإيصال انرفع ✅ — بدّلو؟'; st.textContent = '📷 عم إقرا الرقم…';
        got = await readFile(file);
        /* (ORD-F44 · seq A1442 «تقرا الرقم من الايصال فورا · اعرف مكانه») جوال المستلم من خانة «الموبايل» بنصّ الإيصال اليسار ⇐ آخر ٤ بالخانة لحالها */
        var rcv = null;
        if ((q('company').value === 'المفتي' || got.company === 'المفتي') && !String(q('phone4').value || '').trim() && g.GMTReceipt && GMTReceipt.readRecvPhone) {
          if (got.phone4) rcv = { phone4: got.phone4 };
          else if (got.phoneP) { st.textContent = '📱 عم إقرا جوال المستلم من الإيصال…'; rcv = await got.phoneP; }
          if (rcv && rcv.phone4) setIf('phone4', rcv.phone4);
        }
        var rcvTxt = rcv && rcv.phone4 ? ' · 📱 جوال المستلم ••' + rcv.phone4 + ' (من الإيصال)' : '';
        if (!got.number) { st.textContent = '⚠️ ما قدرت إقرا الرقم — اكتبه بالخانة (الصورة رح تنحفظ)' + rcvTxt; return; }
        setIf('number', got.number, true); if (got.company) { q('company').value = got.company; sync(); }
        var dp = byTracking(got.number); if (dp) { st.textContent = '⚠️ الرقم ' + got.number + ' مسجّل أصلاً (' + (dp.inv_number || '') + ')'; return; }
        st.textContent = '🔎 الرقم ' + got.number + ' — عم إسأل الشركة مين باعتها ولوين…';
        lk = await lookupSender(got.number, q('company').value, q('phone4').value);
        if (lk && lk.found) { setIf('sender_name', lk.name); var dk = lk.to ? branchOfText(lk.to) : ''; if (dk) q('dest_branch').value = dk; if (lk.from) setIf('note', 'من مكتب ' + lk.from);
          st.textContent = '✅ الرقم ' + got.number + rcvTxt + (lk.name ? ' · المرسل «' + lk.name + '»' : '') + (lk.to ? ' · لـ' + lk.to : '') + ' — تأكّد وسجّل'; }
        else st.textContent = '✅ الرقم ' + got.number + rcvTxt + (lk && lk.found === false ? ' — الشركة ما لقتو لسّا (يمكن لسّا ما انشحن) · كمّل الباقي' : ' — كمّل الباقي');
      });
      sync();
      try { if (o.file && got && got.number) st.textContent = '✅ الرقم ' + got.number; } catch (_) {}
    });
  }
  var UI = { free: freeWin };
  /* ══ (ORD-F32 · A1392 «عرض ايصال الشحن ما عم يطلع مثل الاوردرات») نفس نافذة إيصال الأوردر (#receiptViewer): الصورة + معلوماتها + تنزيل — جوّا الصفحة ══ */
  async function viewRcpt(o) {
    var P = (o.paths || []).filter(function (p) { return p && p.path; });
    if (!P.length) { try { showToast('ما في صورة إيصال محفوظة لهالشحنة', 'err'); } catch (_) {} return null; }
    if (!g.GMTPoDocs || !GMTPoDocs.urlOf) return null;
    try { showToast('⏳ عم يفتح الإيصال…', 'info'); } catch (_) {}
    var urls = [];
    try { for (var i = 0; i < P.length && i < 6; i++) urls.push(await GMTPoDocs.urlOf(P[i].path)); } catch (e) { if (!urls.length) { try { showToast('⚠️ ' + ((e && e.message) || e), 'err'); } catch (_) {} return null; } }
    if (!urls[0]) return null;
    var old = doc.getElementById('receiptViewer'); if (old) old.remove();
    var pdf = function (p) { return /\.pdf$/i.test(p.path || '') || /pdf/.test(p.mime || ''); };
    var main = pdf(P[0]) ? '<a href="' + esc(urls[0]) + '" target="_blank" rel="noopener" style="display:block;padding:40px 10px;text-align:center;font-weight:900;color:#1d4ed8">📄 فتح ملف الإيصال (PDF)</a>' : '<img src="' + esc(urls[0]) + '" alt="إيصال الشحن" style="width:100%;max-height:65vh;object-fit:contain;background:#f8fafc;display:block">';
    var w = doc.createElement('div'); w.id = 'receiptViewer'; w.setAttribute('data-gmt-modal', ''); w.setAttribute('data-inbound-rcpt', '');
    w.style.cssText = 'position:fixed;inset:0;z-index:9660;background:rgba(0,0,0,.8);display:flex;align-items:center;justify-content:center;padding:16px;direction:rtl;font-family:inherit';
    w.innerHTML = '<div style="background:#fff;border-radius:18px;width:100%;max-width:448px;overflow:hidden;box-shadow:0 20px 50px rgba(0,0,0,.4)">' +
      '<div style="padding:12px 16px;border-bottom:1px solid #f1f5f9;display:flex;align-items:center;justify-content:space-between"><div><h3 style="margin:0;font-size:14px;font-weight:900;color:#1f2937">إيصال الشحن</h3>' +
        '<p style="margin:2px 0 0;font-size:11px;color:#9ca3af;font-weight:700">' + esc(o.sub || '') + '</p></div><button type="button" data-gmt-close data-rv-x style="width:32px;height:32px;border:0;border-radius:8px;background:#f1f5f9;color:#64748b;font-weight:900;cursor:pointer">✕</button></div>' +
      main +
      '<div style="padding:8px 16px 0;font-size:11px;font-weight:700;color:#4b5563;text-align:right">' + (o.meta || []).filter(Boolean).map(function (m) { return '<p style="margin:2px 0">' + esc(m) + '</p>'; }).join('') + '</div>' +
      (urls.length > 1 ? '<div style="padding:8px 16px 0"><p style="margin:0 0 4px;font-size:11px;font-weight:900;color:#374151">🗂️ إيصالات ومستندات تانية (' + (urls.length - 1) + ')</p><div style="display:flex;gap:8px;overflow-x:auto">' +
        urls.slice(1).map(function (u, i) { var p = P[i + 1]; return u ? '<a href="' + esc(u) + '" target="_blank" rel="noopener" style="flex-shrink:0;text-align:center;text-decoration:none">' + (pdf(p) ? '<span style="display:block;height:80px;width:64px;line-height:80px;border:1px solid #e5e7eb;border-radius:8px">📄</span>' : '<img src="' + esc(u) + '" alt="" style="height:80px;border-radius:8px;border:1px solid #e5e7eb;background:#f8fafc">') +
          '<span style="display:block;font-size:9px;color:#9ca3af">' + esc(p.at ? String(p.at).slice(0, 10) : '') + '</span></a>' : ''; }).join('') + '</div></div>' : '') +
      '<div style="padding:12px 16px;display:flex;gap:8px"><a href="' + esc(urls[0]) + '" target="_blank" rel="noopener" download style="flex:1;text-align:center;background:#1f2937;color:#fff;padding:10px;border-radius:12px;font-size:12px;font-weight:900;text-decoration:none">⬇️ تنزيل</a>' +
        '<button type="button" data-rv-x style="padding:10px 20px;border:0;background:#f1f5f9;color:#475569;border-radius:12px;font-size:12px;font-weight:900;cursor:pointer;font-family:inherit">إغلاق</button></div></div>';
    w.addEventListener('click', function (e) { if (e.target === w || e.target.closest('[data-rv-x]')) w.remove(); });
    doc.body.appendChild(w);
    return w;
  }
  function liveMeta(L, co, num) { var m = []; m.push('🔖 ' + (co || 'الشركة') + (num ? ' · رقم ' + num : '')); if (L && L.status) m.push('📍 حالتها عند الشركة: ' + L.status + (L.status_at ? ' · ' + L.status_at : ''));
    var S = L && L.sender && typeof L.sender === 'object' ? L.sender : null, R = L && L.receiver && typeof L.receiver === 'object' ? L.receiver : null;
    if (S && (S.desc || S.info)) m.push('🏭 من: ' + [S.desc, S.info].filter(Boolean).join(' · ')); if (R && R.info) m.push('📍 لـ: ' + R.info); return m; }
  async function rcptPo(id) {
    var x = ROWS.find(function (y) { return String(y.id) === String(id); }) || {}, L = [];
    try { L = (await GMTPoDocs.list({ invoice_id: id })).filter(function (d) { return !d.voided; }); } catch (_) {}
    L.sort(function (a, b) { return (a.kind === 'receipt' ? 0 : 1) - (b.kind === 'receipt' ? 0 : 1) || String(b.created_at || '').localeCompare(String(a.created_at || '')); });
    var d0 = L[0] || {};
    return viewRcpt({ sub: (x.inv_number || '') + ' · ' + (x.supplier || ''), paths: L.map(function (d) { return { path: d.path, at: d.created_at, mime: d.mime }; }),
      meta: liveMeta(liveOf(x), x.shipping_company, x.tracking_number).concat(['👤 ' + (d0.uploaded_by || 'غير معروف') + (d0.created_at ? ' · ' + new Date(d0.created_at).toLocaleString('ar-SY', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) : '')]) });
  }
  function rcptShp(sh, sub, L) {
    return viewRcpt({ sub: sub, paths: sh && sh.doc_path ? [{ path: sh.doc_path, at: sh.updated_at || sh.created_at }] : [],
      meta: liveMeta(L, sh && sh.shipping_company, sh && sh.tracking_number).concat([sh && sh.created_by ? '👤 ' + sh.created_by + (sh.created_at ? ' · ' + new Date(sh.created_at).toLocaleString('ar-SY', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) : '') : '']) });
  }
  function freeOf(id) { return FREE.find(function (x) { return String(x.id) === String(id); }); }
  /* (🐞 ORD-F34 · seq A1408) الإيصال انسجّل «شحنة جاية» حرّة، وبعدين فاتورة الشراء/النقل أخدت نفس رقم التتبّع ⇐ كرتين لنفس الطرد.
     الحرّة اللي رقمها (نفس الشركة) صار على فاتورة شراء بالطريق أو نقل ⇐ بتنشال من القائمة وبتنربط وبتنلغى مرّة وحدة (الإيصال بيضلّ برابطها) */
  function dupOf(x) {
    var n = dig(x.tracking_number); if (n.length < 4) return null;
    var co = String(x.shipping_company || '').trim(), same = function (c) { c = String(c || '').trim(); return !co || !c || c === co; };
    var p = ROWS.find(function (y) { return dig(y.tracking_number) === n && same(y.shipping_company); });
    if (p) return p.inv_number || ('#' + p.id);
    for (var k in SHP) { var sh = SHP[k]; if (sh && dig(sh.tracking_number) === n && same(sh.shipping_company)) { var t = TRF.find(function (y) { return String(y.id) === String(k); }); return (t && t.transfer_number) || sh.ref_no || 'نقل'; } }
    return null;
  }
  /* (ORD-F37 · seq A1413 «يقول لي هاي انتم استلمتوها وهو استلم — افتح التطبيق لحتى تحدث حالتها») شحنة من شخص (بلا فاتورة ولا مخزون)
     والشركة بتقول «انسلّمت للمرسل إليه» ⇐ بتنسجّل مستلمة لحالها (السيرفر كمان بيعملها كلّ ربع ساعة — gmt_inbound_sweep) · المشتريات والنقل لأ: فيها مخزون ⇐ بتضلّ «أكّد» */
  function autoGotFree() {
    var keep = [];
    FREE.forEach(function (x) {
      if (stageOf(freeLive(x)) !== 'got') { keep.push(x); return; }
      patchFree(x.id, { received_at: new Date().toISOString(), received_by: 'تلقائي — ' + (x.shipping_company || 'شركة الشحن') + ' سلّمتها' }).catch(function () {});
      try { showToast('✅ ' + (x.sender_name || 'شحنة') + (x.tracking_number ? ' (' + x.tracking_number + ')' : '') + ' — الشركة سلّمتها ⇐ انسجّلت «استلمناها»' + (x.reason === 'ret' ? ' · ↩️ إذا مرتجع أوردر: رجّعه للمخزون من بطاقة الأوردر' : ''), 'ok'); } catch (_) {}
    });
    FREE = keep;
  }
  function dedupFree() {
    var keep = [];
    FREE.forEach(function (x) {
      var ref = dupOf(x); if (!ref) { keep.push(x); return; }
      patchFree(x.id, { voided: true, voided_at: new Date().toISOString(), voided_by: whoNow() || 'الأوردرات', link_ref: ref,
        note: ((x.note ? x.note + ' · ' : '') + 'مكرّرة: نفس الإيصال صار مربوط بـ' + ref + ' (ORD-F34)') }).catch(function () {});
    });
    FREE = keep;
  }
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
    var k = await GMTAsk.choose('خيارات الشحنة', { title: '⋮ خيارات', choices: [{ k: 'log', t: '📜 المراسلات' }, { k: 'edit', t: '✏️ تعديل المرسل / السبب / الفرع' }, { k: 'num', t: '✏️ تغيير رقم التتبّع / الشركة' }, { k: 'fee', t: Number(x.fee_usd) > 0 ? '💵 تعديل الأجرة (' + Number(x.fee_usd) + '$)' : '💵 أجرة الشحن دفعناها نحنا' }, { k: 'recv', t: '✅ استلمتها' }, { k: 'void', t: '🗑️ إلغاء (انسجّلت غلط)' }] });
    if (k === 'log') return contactLog('free', id);
    if (k === 'edit') { try { if (await editFree(id)) refresh(null, true); } catch (e) { try { showToast('⚠️ ' + (window.GMTApiErr ? GMTApiErr.say(e) : e.message), 'err'); } catch (_) {} } return; }
    if (k === 'num') { try { if (await numFree(id, null)) refresh(null, true); } catch (e) { try { showToast('⚠️ ' + (window.GMTApiErr ? GMTApiErr.say(e) : e.message), 'err'); } catch (_) {} } return; }
    if (k === 'fee') return feeFree(id);
    if (k === 'recv') return recvFree(id);
    if (k === 'void') { var why = await GMTAsk.prompt('ليش بدّك تلغيها؟ (بتضلّ بالسجلّ)', { title: 'إلغاء شحنة جاية' }); if (!why || !String(why).trim()) return;
      try { if (x.fee_expense_id) { var M = db(), rv = await fetch(M.url + '/rest/v1/gmt_expenses?id=eq.' + encodeURIComponent(x.fee_expense_id), { method: 'PATCH', headers: Object.assign({ 'Content-Type': 'application/json' }, hdr(M)), body: JSON.stringify({ voided: true, voided_at: new Date().toISOString(), voided_by: whoNow() || 'الأوردرات', void_reason: 'إلغاء الشحنة الجاية: ' + String(why).trim() }) });
          if (!rv.ok) throw new Error('ما قدرت ألغي مصروف أجرتها (HTTP ' + rv.status + ') — ما انلغت الشحنة'); }   /* (A1375) أجرتها بتنلغى معها — ما بيضلّ مصروف يتيم */
        await patchFree(id, { voided: true, voided_at: new Date().toISOString(), voided_by: whoNow() || null, note: ((x.note ? x.note + ' · ' : '') + 'أُلغيت: ' + String(why).trim()) });
        FREE = FREE.filter(function (y) { return String(y.id) !== String(id); });
        try { g.GMTAudit && GMTAudit.log({ action: 'inbound_void', entity: 'gmt_shipments', entityId: String(id), entityName: x.sender_name || '', newValue: String(why).trim(), sovereign: false }); } catch (_) {}
        refresh(null, false); } catch (e) { try { showToast('⚠️ ' + (window.GMTApiErr ? GMTApiErr.say(e) : e.message), 'err'); } catch (_) {} } }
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
    var d = await fetch(M.url + '/rest/v1/gmt_po_docs', { method: 'POST', headers: Object.assign({ 'Content-Type': 'application/json', Prefer: 'return=minimal' }, hdr(M)), body: JSON.stringify({ invoice_id: invId, kind: 'receipt', name: String(file.name || 'إيصال الشحن').slice(0, 200), path: path, size: file.size || null, mime: file.type || null, note: note || null, uploaded_by: who || null }) });
    if (!d.ok) throw new Error('حفظ الصورة HTTP ' + d.status);
  }
  /* ربط إيصال شحن بفاتورة شراء: الشركة + الرقم (+ الصورة بمستندات الفاتورة — الدلو الخاصّ) */
  async function attach(invId, v) {
    var M = db(), num = dig(v.number) || String(v.number || '').trim(), co = String(v.company || '').trim() || 'المفتي';
    if (!num) throw new Error('ما في رقم إيصال');
    var r = await fetch(M.url + '/rest/v1/import_log?id=eq.' + encodeURIComponent(invId), { method: 'PATCH', headers: Object.assign({ 'Content-Type': 'application/json', Prefer: 'return=representation' }, hdr(M)), body: JSON.stringify({ shipping_company: co, tracking_number: num, updated_at: new Date().toISOString(), phone4: await own4(v.phone4) }) });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    var x = ROWS.find(function (y) { return String(y.id) === String(invId); }); if (x) { x.shipping_company = co; x.tracking_number = num; }
    if (v.file) { try { await uploadDoc(invId, v.file, 'إيصال شحن ' + co + ' ' + num + ' (من الأوردرات)'); } catch (e) { try { g.showToast && showToast('⚠️ الرقم انربط بس الصورة ما انرفعت: ' + (window.GMTApiErr ? GMTApiErr.say(e) : e.message), 'err'); } catch (_) {} } }
    try { g.GMTAudit && GMTAudit.log({ action: 'po_ship_link', entity: 'import_log', entityId: String(invId), entityName: x ? x.inv_number : '', newValue: co + ' ' + num, sovereign: false }); } catch (_) {}
    return { company: co, number: num };
  }
  /* الماسح: قراءة رقم الإيصال (المفتي · القدموس · مسارات) — الرقم من القراءة بس إذا مؤكّد، وإلّا بيسألك */
  /* (🐞 seq A1388 «حط ايصال الشحن بالاوردرات مو شغال»): كانت تستنّى القراءة الكاملة (باركود + نصّ الفرع + تحميل مكتبة القراءة) بلا ولا إشارة —
     ٢٢ث وأكتر عالموبايل أو بتعلق إذا المكتبة ما انحمّلت ⇐ بتبيّن «ما صار شي». هلّق: إشارة فورية · بنرجع أوّل ما يطلع رقم الباركود (ما بدنا الفرع هون) ·
     وبعد READ_MS بنوقّف وبنفتح الخانة لتكتب الرقم (الصورة بتنحفظ بكلّ الأحوال) */
  var READ_MS = 15000, PHONE_MS = 2500;
  async function readFile(file) {
    var out = { number: '', company: '' };
    if (!g.GMTReceipt || !GMTReceipt.readMufti) return out;
    try { showToast('📷 عم إقرا رقم الإيصال… ثواني', 'info'); } catch (_) {}
    var stop = false, early = null, timer = null;
    /* (ORD-F47 · seq A1446 «قراءة الرقم بتصير بعد ما ارفع · سريعة جداً · بس للشحنات اللي جاي إلنا») جوال المستلم بيبلّش بنفس لحظة الرفع
       بالتوازي مع رقم الإيصال، واتّجاه الصورة من الـQR تبع قارئ الرقم ⇐ لمّا يخلص الرقم بيكون الجوال جاهز غالباً (الأوردرات الطالعة: جوال الزبون من الأوردر) */
    var upOk = null, upP = new Promise(function (z) { upOk = z; }), phStop = false;
    var phoneP = GMTReceipt.readRecvPhone ? GMTReceipt.readRecvPhone(file, { rotP: upP, cancel: function () { return phStop; } }).catch(function () { return null; }) : Promise.resolve(null);
    var withPhone = async function (o) {
      if (o.company && o.company !== 'المفتي') { phStop = true; return o; }
      var ph = await Promise.race([phoneP, new Promise(function (z) { setTimeout(function () { z(undefined); }, PHONE_MS); })]);
      if (ph && ph.phone4) { o.phone4 = ph.phone4; o.phoneVia = ph.via; } else if (ph === undefined) o.phoneP = phoneP;   // لسّا عم يقرا ⇐ اللي بدّو يستنّى
      return o;
    };
    try {
      var r = await Promise.race([
        GMTReceipt.readMufti(file, { cancel: function () { return stop; }, onUpright: function (u) { upOk(u); }, onTracking: function (T) { if (T && T.number && !early) { early = T; stop = true; } } }),
        new Promise(function (ok) { var iv = setInterval(function () { if (early) { clearInterval(iv); ok({ tracking: early }); } }, 150); timer = setTimeout(function () { clearInterval(iv); ok(early ? { tracking: early } : { timeout: true }); }, READ_MS); })]);
      stop = true; clearTimeout(timer);
      upOk(null);
      if (r && r.timeout) { try { showToast('⏱️ ما قدرت إقرا الرقم بسرعة — اكتبه بالخانة (الصورة رح تنحفظ)', 'warning'); } catch (_) {} return await withPhone(out); }
      var T = (r && r.tracking) || {}; out.number = T.number || ''; out.sure = T.status === 'match' || T.status === 'barcode';
      out.company = (r && r.other && r.other.company) || (r && r.company && r.company !== 'المفتي' ? r.company : '') || (out.number ? 'المفتي' : '');
      out.rot = r && r.rot != null ? r.rot : (r && r.other && r.other.rot != null ? r.other.rot : null);   /* (ORD-F44) اتّجاه الصورة لقارئ جوال المستلم */
    } catch (_) { stop = true; clearTimeout(timer); }
    return await withPhone(out);
  }
  g.__gmtInboundReadMs = function (ms) { READ_MS = ms; };   /* للاختبار */
  async function askNumber(def, title) {
    if (!g.GMTAsk || !GMTAsk.form) return null;
    return GMTAsk.form(title || 'رقم إيصال الشحن', { title: '🚚 إيصال الشحن', okText: '✅ اربط', fields: [
      { k: 'company', label: 'شركة الشحن', options: CO_LIST.map(function (c) { return { v: c, t: c }; }), value: (def && def.company) || 'المفتي' },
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
    /* (ORD-F32) نفس نافذة «📨 شحنة جاية إلي» (فيها فواتير الشراء والنقل الجاي كخيارات) — مسار واحد بدل فورمين */
    await load(); var fr = await addFree(file, read, { kind: pendingShip().length ? 'po:' + pendingShip()[0].id : 'sent' });
    return fr ? { inv: fr.inv || { inv_number: 'شحنة من ' + (fr.sender_name || 'شخص') }, company: fr.shipping_company || '', number: fr.tracking_number || '' } : null;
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
  /* (ORD-F32 · A1399 السبب الجذري لـ«ما في حالة»: المفتي بيطلب آخر ٤ أرقام من جوال المستلم و mufti_phone4 فاضي ⇐ كلّ قراءة بتفشل) */
  function us4Missing() { if (US4) return false; var m = function (co, n) { return providerOf(co) === 'mufti' && String(n || '').trim(); };
    return ROWS.some(function (x) { return m(x.shipping_company, x.tracking_number) && !x.phone4; }) || FREE.some(function (x) { return m(x.shipping_company, x.tracking_number) && !x.phone4; }) ||
      TRF.some(function (x) { var sh = SHP[String(x.id)]; return sh && m(sh.shipping_company, sh.tracking_number) && !sh.phone4; }); }
  async function askUs4() {
    var v = g.GMTAsk && GMTAsk.prompt ? await GMTAsk.prompt('شركة المفتي صارت بتطلب آخر ٤ أرقام من جوال المستلم مع رقم الشحنة.\nالشحنات الجاية إلنا المستلم فيها = إحنا ⇐ اكتب آخر ٤ أرقام من الجوال اللي بنعطيه للمرسلين (مرّة وحدة — بتنحفظ للكلّ وللبوت).', { title: '🛑 تتبّع المفتي واقف', placeholder: '1234', inputType: 'tel', dir: 'ltr' }) : null;
    if (v == null) return false; if (p4(v).length !== 4) { try { showToast('لازم ٤ أرقام', 'err'); } catch (_) {} return false; }
    await saveUs4(v); LIVE = {}; try { showToast('✅ انحفظت — عم إقرا حالة الشحنات من جديد', 'ok'); } catch (_) {} refresh(null, true); return true;
  }
  function lines() {
    /* (A1916 «محسوبة بالشريط وما بتظهر بالتبويب») الشريط كان يعدّ كلّ الفروع والقائمة تحت بتحترم فلتر الفرع ⇒ ٤ بالشريط و٢ بالقائمة. هلّق نفس الفلتر */
    var fb = curBranch(), PR = ROWS.filter(function (x) { return !fb || brName(x.dest_branch) === fb; }),
        TR = TRF.filter(function (x) { return !fb || brName(x.to_branch, x.to_branch_name) === fb; }),
        FR = FREE.filter(function (x) { return !fb || brName(x.dest_branch) === fb; });
    var L = [], arr = 0, road = 0, unshipped = 0;
    PR.forEach(function (x) { var st = stageOf(liveOf(x)); if (st === 'branch' || st === 'got') arr++; else if (String(x.tracking_number || '').trim()) road++; else unshipped++; });
    var R = returnsNow();
    if (us4Missing()) L.push({ red: 1, k: 'us4', ic: '🛑', t: 'تتبّع المفتي واقف — صار بيطلب آخر ٤ أرقام من جوالنا (المستلم). اضغط واكتبها مرّة وحدة', go: 'us4' });
    if (arr) L.push({ red: 1, k: 'po_arr', ic: '📦', t: arr + ' شحنة مشتريات وصلت فرع الشركة — روح استلمها', go: 'inbound' });
    if (R.atOffice) L.push({ red: 1, k: 'ret_arr', ic: '↩️', t: R.atOffice + ' مرتجع وصل لمكتب الشحن — روح استلمه', go: 'returned' });
    if (road) L.push({ k: 'po_road', ic: '🚚', t: road + ' شحنة مشتريات بالطريق إلنا', go: 'inbound' });
    if (R.onWay) L.push({ k: 'ret_road', ic: '↩️', t: R.onWay + ' مرتجع بالطريق إلنا', go: 'returned' });
    var tArr = TR.filter(function (x) { return trfBucket(x) === 'arr'; }).length;
    if (tArr) L.push({ red: 1, k: 'trf_arr', ic: '🔁', t: tArr + ' نقل وصل فرع شركة الشحن — روح استلمه', go: 'inbound' });
    if (TR.length - tArr) L.push({ k: 'trf', ic: '🔁', t: (TR.length - tArr) + ' نقل بين الفروع جاي', go: 'inbound' });
    var fArr = FR.filter(function (x) { return freeBucket(x) === 'arr'; }).length;
    if (fArr) L.push({ red: 1, k: 'free_arr', ic: '📨', t: fArr + ' شحنة من أشخاص وصلت فرع شركة الشحن — روح استلمها', go: 'inbound' });
    if (FR.length - fArr) L.push({ k: 'free', ic: '📨', t: (FR.length - fArr) + ' شحنة جاية من أشخاص', go: 'inbound' });
    var stale = PR.filter(poStale).length + TR.filter(trStale).length + FR.filter(freeStale).length;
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
    [].forEach.call(el.querySelectorAll('[data-inbound-go]'), function (b) { b.onclick = function () { var go = b.getAttribute('data-inbound-go'); if (go === 'us4') { askUs4(); return; } if (go === 'returned') { try { switchTab('returned'); var t = doc.getElementById('tab-returned'); if (t && t.scrollIntoView) t.scrollIntoView({ block: 'nearest' }); } catch (_) {} } else { try { switchTab('inbound'); var ti = doc.getElementById('tab-inbound'); if (ti && ti.scrollIntoView) ti.scrollIntoView({ block: 'nearest', inline: 'center' }); } catch (_) { open(); } } }; });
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
  function waOf(ph, txt) { var d = String(ph || '').replace(/\D/g, ''); if (/^0/.test(d)) d = '963' + d.slice(1); else if (/^9\d{8}$/.test(d)) d = '963' + d; return 'https://wa.me/' + d + (txt ? '?text=' + encodeURIComponent(txt) : ''); }
  /* (ORD-F39 · A1413 + دستور الأداة: بحث واحد) «بحث سريع» فوق صار يفلتر الشحنات الجاية كمان: رقم الفاتورة/النقل · المورّد/المرسل · رقم الإيصال · القطع */
  function qNow() { var e = doc.getElementById('searchInput'); return e ? String(e.value || '').toLowerCase().trim() : ''; }
  function hit(q, parts) { if (!q) return true; var t = parts.filter(Boolean).join(' ').toLowerCase(); return q.split(/\s+/).every(function (w) { return t.indexOf(w) !== -1; }); }
  function qPo(q, x) { return hit(q, [x.inv_number, x.supplier, x.tracking_number, x.shipping_company, brName(x.dest_branch), itemsLine(x)]); }
  function qTrf(q, x) { var sh = trfShip(x); return hit(q, [x.transfer_number, x.title, x.note, brName(x.from_branch, x.from_branch_name), brName(x.to_branch, x.to_branch_name), sh && sh.tracking_number, sh && sh.shipping_company]); }
  function qFree(q, x) { return hit(q, [x.sender_name, x.sender_phone, x.tracking_number, x.shipping_company, x.link_ref, x.note, brName(x.dest_branch)]); }
  function lucI(n) { return '<i data-lucide="' + n + '" class="w-4 h-4"></i>'; }
  function rowOf(primary, icons) {   /* نفس otherButtonsHTML: لحدّ ٣ أيقونات جنب الزرّ الكبير — الزيادة لسطر تاني */
    var html = icons.filter(Boolean).join(''), n = icons.filter(Boolean).length;
    return n <= 3 ? '<div class="flex gap-2">' + primary + html + '</div>' : '<div class="flex gap-2">' + primary + '</div><div class="flex gap-1.5 mt-2 justify-end flex-nowrap overflow-x-auto" data-card-icons>' + html + '</div>';
  }
  function liveChip(L, b, co) {
    if (!L || !L.status || L.__err) return '';
    /* (ORD-F37 · seq A1413) «انتم استلمتوها» عند الشركة ⇐ مو «روح استلمها» — أخضر «سلّمتها إلنا — أكّد» */
    var m = stageOf(L) === 'got' ? ['✅ الشركة سلّمتها إلنا — أكّد الاستلام', 'bg-emerald-50 border-emerald-300 text-emerald-800']
      : b === 'arr' ? ['📍 وصلت — روح استلمها', 'bg-red-50 border-red-300 text-red-700'] : ['🚚 على الطريق', 'bg-yellow-50 border-yellow-200 text-yellow-800'];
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
  /* (ORD-F45c) سطر إيصال واضح داخل البطاقة ويحافظ على مستمع فتح الإيصال القائم. */
  function rcptLineHTML(attr, id, n, path) {
    var thumb = path && !/\.pdf$/i.test(String(path)) ? '<img data-in-thumb="' + esc(path) + '" alt="" width="40" height="40" style="width:40px;height:40px;object-fit:cover;border-radius:6px;display:none;vertical-align:middle;margin-left:6px">' : '';
    var count = Number(n) > 1 ? ' (' + Number(n) + ')' : '';
    return '<button type="button" ' + attr + '="' + esc(id) + '" data-in-rcpt-line class="w-full flex items-center justify-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 text-amber-800 py-2 px-3 text-[11px] font-black">' + thumb + '🧾 إيصال الشحن مرفق' + count + ' — اعرضه</button>';
  }
  /* (ORD-F45d) صور الإيصالات: تحميل عند الظهور فقط، حدّ ٤ طلبات، ولا نخزّن روابط موقّعة. */
  var THUMB = Object.create(null), THUMB_PENDING = Object.create(null), THUMB_QUEUE = [], THUMB_ACTIVE = 0, THUMB_OBSERVER = null;
  function pumpThumbs() {
    while (THUMB_ACTIVE < 4 && THUMB_QUEUE.length) {
      var job = THUMB_QUEUE.shift(); THUMB_ACTIVE++;
      (async function (j) {
        try {
          var url = THUMB[j.path];
          if (!url) { url = await g.GMTPoDocs.urlOf(j.path); if (!url) throw new Error('no url'); THUMB[j.path] = url; }
          j.images.forEach(function (img) { if (img && img.isConnected) { img.src = url; img.style.display = ''; } });
        } catch (_) { /* تبقى الصورة مخفية عند الفشل */ }
        finally { delete THUMB_PENDING[j.path]; THUMB_ACTIVE--; pumpThumbs(); }
      })(job);
    }
  }
  function watchReceiptThumbs() {
    if (THUMB_OBSERVER) { try { THUMB_OBSERVER.disconnect(); } catch (_) {} THUMB_OBSERVER = null; }
    if (typeof g.IntersectionObserver !== 'function') return;
    var imgs = Array.prototype.slice.call(doc.querySelectorAll('#section-inbound img[data-in-thumb],#section-intrf img[data-in-thumb],#section-infree img[data-in-thumb]'));
    if (!imgs.length) return;
    THUMB_OBSERVER = new g.IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var img = entry.target, path = img.getAttribute('data-in-thumb');
        try { THUMB_OBSERVER.unobserve(img); } catch (_) {}
        if (!path) return;
        if (THUMB[path]) { img.src = THUMB[path]; img.style.display = ''; return; }
        if (THUMB_PENDING[path]) { THUMB_PENDING[path].images.push(img); return; }
        THUMB_PENDING[path] = { path: path, images: [img] }; THUMB_QUEUE.push(THUMB_PENDING[path]); pumpThumbs();
      });
    }, { rootMargin: '200px' });
    imgs.forEach(function (img) { THUMB_OBSERVER.observe(img); });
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
      x.tracking_number ? icoBtn('data-inbound-branch', id, b === 'arr' ? 'bg-red-50 border border-red-300 text-red-700' : 'bg-white border border-gray-200 text-gray-600', 'بلّغ فرعنا المستلم', lucI('megaphone')) : '',
      '<button type="button" data-inbound-fee="' + esc(id) + '" class="h-10 px-2.5 ' + (Number(x.ship_fee_usd) > 0 ? 'bg-emerald-50 border border-emerald-200 text-emerald-700' : 'bg-amber-50 border border-amber-200 text-amber-800') + ' rounded-xl flex items-center justify-center text-[11px] font-black shrink-0 whitespace-nowrap" title="أجرة الشحن (تكاليف على المنتجات) — اكتبها أو عدّلها">💵 ' + (Number(x.ship_fee_usd) > 0 ? 'أجرة ' + esc(Number(x.ship_fee_usd)) + '$ ✏️' : 'أجرة الشحن') + '</button>',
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
        (nd ? rcptLineHTML('data-inbound-docs', id, nd, null) : '') +
        (x.shipping_company ? '<p>🏭 ' + (snd ? 'من: ' + esc(snd) + ' — ' : '') + '<span class="text-orange-500">' + esc(x.shipping_company) + '</span></p>' : '') +
        (x.tracking_number ? '<p class="text-yellow-700 font-black" dir="rtl">🔖 <span dir="ltr">' + esc(x.tracking_number) + '</span></p>' : '<p class="text-amber-700 font-black">🕓 بانتظار الشحن — لمّا يبعتها المورّد حطّ إيصال الشحن (الماسح بيقرا الرقم)</p>') +
        (poStale(x) ? '<p data-inbound-stale class="text-orange-700 font-black">⚠️ ما تحرّكت عند الشركة من ' + poStale(x) + ' يوم — راسل مكتب الوجهة أو تأكّد من الرقم</p>' : '') +
        histHTML(x.created_at, x.carrier_hist) +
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
    cnt.done = DONE === null ? '…' : doneFor(sub, fb, qNow()).length;
    var stages = [['all', 'كلّ المراحل'], ['arr', '📍 وصلت — لازم نستلمها'], ['road', '🚚 على الطريق'], ['wait', '🕓 بانتظار الشحن'], ['done', '✅ استلمناها (' + DONE_DAYS + ' يوم)']];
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
    el.innerHTML = (us4Missing() ? '<button type="button" data-in-us4 class="w-full text-right rounded-xl border-2 border-red-300 bg-red-50 text-red-700 font-black text-[12.5px] px-3 py-2.5 mb-2">🛑 تتبّع المفتي واقف: صار بيطلب آخر ٤ أرقام من جوال المستلم (إحنا) — اضغط واكتبها مرّة وحدة ⇐ بترجع الحالات والإشعارات</button>' : '') +
      '<div class="flex gap-2 overflow-x-auto no-scrollbar pb-1 snap-x" data-in-tabs>' + tabs.map(function (t) { var on = sub === t[0];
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
    if ((b = t.closest('[data-in-us4]'))) { askUs4(); return; }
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
      icoBtn('data-trf-doc', id, (sh && sh.doc_path ? 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50' : 'bg-gray-50 border border-dashed border-gray-300 text-gray-400'), sh && sh.doc_path ? 'عرض الإيصال' : 'عرض الإيصال — ما في صورة محفوظة', lucI('receipt')),
      hasN ? icoBtn('data-trf-msg', id, 'bg-white border border-gray-200 text-gray-600 hover:text-red-600', 'فرع شركة الشحن (الوجهة)', '🏢') : '',
      hasN ? icoBtn('data-trf-branch', id, b === 'arr' ? 'bg-red-50 border border-red-300 text-red-700' : 'bg-white border border-gray-200 text-gray-600', 'بلّغ فرعنا المستلم', lucI('megaphone')) : '',
      sh ? (fee ? '<button type="button" data-trf-fee="' + esc(id) + '" data-trf-fee-done class="h-10 px-2.5 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center justify-center text-emerald-700 text-[11px] font-black shrink-0 whitespace-nowrap" title="أجرة الشحن مسجّلة مصروف على ' + esc(to) + ' — اضغط لتعدّلها">💵 أجرة ' + esc(fee) + '$ ⇐ مصروف ' + esc(to) + ' ✏️</button>'
        : '<button type="button" data-trf-fee="' + esc(id) + '" class="h-10 px-2.5 bg-amber-50 border border-amber-200 rounded-xl flex items-center justify-center text-amber-800 text-[11px] font-black shrink-0 whitespace-nowrap" title="أجرة الشحن ⇐ مصروف على ' + esc(to) + '">💵 أجرة الشحن</button>') : '',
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
        (sh && sh.doc_path ? rcptLineHTML('data-trf-doc', id, 1, sh.doc_path) : '') +
        (sh && sh.shipping_company ? '<p>🏭 ' + (snd ? 'من: ' + esc(snd) + ' — ' : '') + '<span class="text-orange-500">' + esc(sh.shipping_company) + '</span></p>' : '') +
        (hasN ? '<p class="text-yellow-700 font-black">🔖 <span dir="ltr">' + esc(sh.tracking_number) + '</span></p>' : '<p class="text-amber-700 font-black">🕓 بانتظار الشحن — إذا انبعت مع شركة شحن حطّ الإيصال (الماسح بيقرا الرقم)</p>') +
        (trStale(x) ? '<p data-inbound-stale class="text-orange-700 font-black">⚠️ ما تحرّكت عند الشركة من ' + trStale(x) + ' يوم — راسل مكتب الوجهة</p>' : '') +
        histHTML(x.sent_at || x.created_at, sh && sh.carrier_hist) +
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
      /* (ORD-F45f · A1860) «هون لازم يكون زرّ عرض الإيصال» — دايماً ظاهر؛ بلا صورة ⇐ تنبيه واضح بدل ما يختفي */
      icoBtn('data-free-doc', id, (x.doc_path ? 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50' : 'bg-gray-50 border border-dashed border-gray-300 text-gray-400'), x.doc_path ? 'عرض الإيصال' : 'عرض الإيصال — ما في صورة محفوظة', lucI('receipt')),
      hasN ? icoBtn('data-free-msg', id, 'bg-white border border-gray-200 text-gray-600 hover:text-red-600', 'فرع شركة الشحن (الوجهة)', '🏢') : '',
      hasN ? icoBtn('data-free-branch', id, b === 'arr' ? 'bg-red-50 border border-red-300 text-red-700' : 'bg-white border border-gray-200 text-gray-600', 'بلّغ فرعنا المستلم', lucI('megaphone')) : '',
      x.sender_phone ? '<a href="tel:' + esc(x.sender_phone) + '" class="' + IB + ' bg-white border border-gray-200 text-gray-700 hover:bg-gray-50" title="اتّصل بالمرسل">📞</a>' : '',
      /* (ORD-F39 · A1413 «شو في شغلات موجوده في الاوردرات … نحتاجه») واتساب للمرسل — متل زرّ الزبون بالأوردر */
      x.sender_phone ? '<a href="' + esc(waOf(x.sender_phone, 'مرحباً، معكم من مجموعة ميديا تيك.\nبخصوص الشحنة اللي بعتّوها إلنا' + (x.tracking_number ? ' (إيصال ' + (x.shipping_company || '') + ' ' + x.tracking_number + ')' : '') + ':\n')) + '" target="_blank" rel="noopener" data-free-wa="' + esc(id) + '" class="' + IB + ' bg-green-50 border border-green-200 text-green-700 hover:bg-green-100" title="واتساب للمرسل">💬</a>' : '',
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
        (x.doc_path ? rcptLineHTML('data-free-doc', id, 1, x.doc_path) : '') +
        (x.shipping_company ? '<p>🏭 <span class="text-orange-500">' + esc(x.shipping_company) + '</span></p>' : '') +
        (!hasN ? '<p class="text-amber-700 font-black">🕓 بانتظار الشحن — لمّا يبعتها حطّ الإيصال</p>' : '') +
        (st ? '<p data-inbound-stale class="text-orange-700 font-black">⚠️ ما تحرّكت عند الشركة من ' + st + ' يوم — راسل مكتب الوجهة</p>' : '') +
        histHTML(x.created_at, x.carrier_hist) +
      '</div>' + rowOf(primary, icons) + '</div>';
  }
  /* ⋮ — نفس فكرة «خيارات أخرى» بالأوردر: كلّ اللي ما إلو مكان بالسطر */
  async function moreMenu(kind, id) {
    var ch = kind === 'po'
      ? [{ k: 'log', t: '📜 المراسلات' }, { k: 'num', t: '✏️ تغيير رقم التتبّع / الشركة' }, { k: 'inv', t: '🧾 فتح فاتورة الشراء' }, { k: 'recv', t: '✅ تأكيد الاستلام' }]
      : [{ k: 'log', t: '📜 المراسلات' }, { k: 'num', t: '✏️ تغيير رقم التتبّع / الشركة' }, { k: 'recv', t: '✅ تأكيد الاستلام (نقطة البيع)' }];
    var k = g.GMTAsk && GMTAsk.choose ? await GMTAsk.choose('خيارات الشحنة', { title: '⋮ خيارات', choices: ch }) : null;
    if (!k) return;
    if (kind === 'po') {
      if (k === 'log') return contactLog('po', id);
      if (k === 'num') { try { if (await linkFile(id, null)) refresh(null, true); } catch (er) { try { showToast('⚠️ ' + er.message, 'err'); } catch (_) {} } return; }
      if (k === 'inv') { location.href = 'purchase.html?inv=' + encodeURIComponent(id); return; }
      if (k === 'recv') return recvPurchase(id, null);
    } else {
      if (k === 'log') return contactLog('trf', id);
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
  /* ══ (ORD-F41 · A1413 مقارنة) سجلّ المراحل: كلّ تغيّر عند شركة الشحن بوقته (carrier_hist — بيكتبه gmt_inbound_sweep) + الإنشاء + الاستلام ══ */
  var HIST_L = { nf: '🔎 مو مسجّلة عند الشركة', wait: '🕓 بانتظار', road: '🚚 انشحنت', branch: '📍 وصلت الفرع', got: '✅ سلّمتها الشركة', ret: '↩️ مرتجع', err: '⚠️ ما انقرت' };
  function shortAt(v) { var d = new Date(v); if (!v || isNaN(d)) return ''; var p = function (n) { return (n < 10 ? '0' : '') + n; }; return d.getDate() + '/' + (d.getMonth() + 1) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes()); }
  function histSteps(created, H, recvAt, recvBy) {
    var out = []; if (created) out.push({ l: '🆕 انسجّلت', at: created });
    (Array.isArray(H) ? H : []).forEach(function (h) { if (h && h.cls && h.cls !== 'err') out.push({ l: HIST_L[h.cls] || h.cls, at: h.at, t: h.status }); });
    if (recvAt) out.push({ l: '📦 استلمناها', at: recvAt, t: recvBy });
    return out;
  }
  function histHTML(created, H, recvAt, recvBy) {
    var S = histSteps(created, H, recvAt, recvBy); if (S.length < 2) return '';
    return '<p data-in-hist class="text-[10.5px] text-gray-500 font-bold leading-relaxed">🕒 ' + S.map(function (x) { return '<span' + (x.t ? ' title="' + esc(x.t) + '"' : '') + ' style="white-space:nowrap">' + esc(x.l) + ' <span dir="ltr" class="text-gray-400">' + esc(shortAt(x.at)) + '</span></span>'; }).join(' ⇐ ') + '</p>';
  }
  /* ══ (ORD-F40 · A1413 «شو في بالأوردرات ناقص») «✅ استلمناها» — أرشيف آخر ٣٠ يوم متل «مكتمل» بالأوردرات (قراءة بس — بتنحمّل لمّا تفتح التبويب) ══ */
  var DONE_DAYS = 30;
  async function loadDone() {
    if (DONE_BUSY) return DONE; DONE_BUSY = true;
    try {
      var M = db(), since = new Date(Date.now() - DONE_DAYS * 864e5).toISOString(), out = [], get = async function (q) { var r = await fetch(M.url + '/rest/v1/' + q, { headers: hdr(M), cache: 'no-store' }); return r.ok ? ((await r.json()) || []) : []; };
      var P = await get('import_log?status=eq.arrived&inv_type=eq.instant&arrived_at=gte.' + encodeURIComponent(since) + '&select=id,inv_number,supplier,shipping_company,tracking_number,dest_branch,arrived_at,created_at,carrier_hist,items_snapshot,total_amount&order=arrived_at.desc&limit=200');
      var who = {}; if (P.length) { (await get('gmt_audit?select=entity_id,actor,at&entity=eq.import_log&action=eq.instant_received&entity_id=in.(' + P.map(function (x) { return x.id; }).join(',') + ')&order=at.desc')).forEach(function (a) { if (!who[a.entity_id]) who[a.entity_id] = a.actor; }); }
      P.forEach(function (x) { out.push({ k: 'po', id: x.id, ref: x.inv_number || '#' + x.id, who: x.supplier || '', br: brName(x.dest_branch), co: x.shipping_company, n: x.tracking_number, at: x.arrived_at, by: who[String(x.id)] || '', created: x.created_at, hist: x.carrier_hist, items: itemsLine(x) }); });
      var T = await get('branch_stock_transfers?status=eq.received&received_at=gte.' + encodeURIComponent(since) + '&from_branch=neq.rebuild&select=id,transfer_number,from_branch,from_branch_name,to_branch,to_branch_name,title,note,created_at,sent_at,received_at,received_by&order=received_at.desc&limit=200');
      T = T.filter(function (x) { return x.from_branch !== x.to_branch; });
      var SH = {}; if (T.length) (await get('gmt_shipments?ref_type=eq.transfer&voided=eq.false&ref_id=in.(' + T.map(function (x) { return x.id; }).join(',') + ')&select=ref_id,shipping_company,tracking_number,carrier_hist')).forEach(function (r) { SH[String(r.ref_id)] = r; });
      T.forEach(function (x) { var sh = SH[String(x.id)] || {}; out.push({ k: 'trf', id: x.id, ref: x.transfer_number || '', who: brName(x.from_branch, x.from_branch_name) + ' ⇐ ' + brName(x.to_branch, x.to_branch_name), br: brName(x.to_branch, x.to_branch_name), co: sh.shipping_company, n: sh.tracking_number, at: x.received_at, by: x.received_by || '', created: x.sent_at || x.created_at, hist: sh.carrier_hist, items: x.title || x.note || '' }); });
      var F = await get('gmt_shipments?ref_type=eq.inbound&voided=eq.false&received_at=gte.' + encodeURIComponent(since) + '&select=id,sender_name,sender_phone,reason,shipping_company,tracking_number,dest_branch,link_ref,note,created_at,received_at,received_by,carrier_hist&order=received_at.desc&limit=200');
      F.forEach(function (x) { out.push({ k: 'in', id: x.id, ref: x.tracking_number || '', who: '👤 ' + (x.sender_name || 'مرسل') + ' · ' + (REASONS[x.reason] || REASONS.other), br: brName(x.dest_branch), co: x.shipping_company, n: x.tracking_number, at: x.received_at, by: x.received_by || '', created: x.created_at, hist: x.carrier_hist, items: x.note || x.link_ref || '' }); });
      out.sort(function (a, b) { return String(b.at || '').localeCompare(String(a.at || '')); });
      DONE = out;
    } catch (_) { DONE = DONE || []; } finally { DONE_BUSY = false; }
    return DONE;
  }
  function doneFor(sub, fb, q) { return (DONE || []).filter(function (x) { return (sub === 'all' || sub === x.k) && (!fb || x.br === fb) && hit(q, [x.ref, x.who, x.co, x.n, x.br, x.by, x.items]); }); }
  function doneCardHTML(x) {
    var ico = { po: '📦 مشتريات', trf: '🔁 نقل', in: '📨 من شخص' }[x.k], auto = /^تلقائي/.test(String(x.by || ''));
    return '<div class="order-card card-shadow relative mb-3" data-in-done="' + esc(x.k + ':' + x.id) + '" data-status="completed">' +
      '<div class="mb-2 flex items-center gap-2 flex-wrap"><span style="background:#ecfdf5;border:1px solid #a7f3d0;border-radius:6px;padding:2px 7px;font-size:9px;font-weight:900;color:#065f46;">' + ico + ' — ✅ انستلمت</span>' +
        (x.ref ? '<span class="inline-block bg-gray-100 text-gray-600 font-black font-mono text-[11px] px-2 py-0.5 rounded-lg" dir="ltr">' + esc(x.ref) + '</span>' : '') +
        (x.k === 'po' ? '<a href="purchase.html?inv=' + encodeURIComponent(x.id) + '" style="' + LINKBTN + '">🧾 الفاتورة</a>' : '') + '</div>' +
      '<h4 class="font-black text-gray-800 text-sm mb-1">' + esc(x.who) + '</h4>' +
      '<div class="text-[11px] text-gray-500 space-y-1">' +
        (x.items ? '<div class="font-bold">' + esc(String(x.items).slice(0, 140)) + '</div>' : '') +
        '<p>📍 ' + esc(x.br) + (x.co ? ' · 🏭 ' + esc(x.co) : '') + (x.n ? ' · 🔖 <span dir="ltr">' + esc(x.n) + '</span>' : '') + '</p>' +
        '<p class="text-emerald-700 font-black">✅ انستلمت ' + esc(shortAt(x.at)) + (x.by ? ' · ' + (auto ? '🤖 ' : '👤 ') + esc(x.by) : '') + '</p>' +
        histHTML(x.created, x.hist, x.at, x.by) +
      '</div></div>';
  }
  function renderCards() {
    var lists = { arr: doc.getElementById('list-in-arr'), road: doc.getElementById('list-in-road'), wait: doc.getElementById('list-in-wait') };
    if (!lists.arr) return;
    var by = { arr: [], road: [], wait: [] }, fb = curBranch(), stg = g.__inStage || 'all';
    var q = qNow();
    var ld = doc.getElementById('list-in-done');
    if (ld) { if (stg === 'done') { if (DONE === null) { ld.innerHTML = '<p style="font-size:11.5px;color:#94a3b8;font-weight:700;padding:4px 2px">⏳ عم حمّل اللي استلمناه بآخر ' + DONE_DAYS + ' يوم…</p>'; loadDone().then(function () { try { renderHead(); renderCards(); } catch (_) {} }); }
      else { var D = doneFor(g.__inSub || 'all', fb, q); ld.innerHTML = D.length ? D.map(doneCardHTML).join('') : '<p style="font-size:11.5px;color:#94a3b8;font-weight:700;padding:4px 2px">ما في شي انستلم بآخر ' + DONE_DAYS + ' يوم' + (q || fb ? ' بهالفلتر' : '') + '.</p>'; } }
      else ld.innerHTML = ''; }
    ROWS.forEach(function (x) { if (fb && brName(x.dest_branch) !== fb) return; if (!qPo(q, x)) return; by[bucketOf(x)].push(x); });
    var lt = doc.getElementById('list-in-trf');
    if (lt) { var T = TRF.filter(function (x) { return (!fb || brName(x.to_branch, x.to_branch_name) === fb) && (stg === 'all' || trfBucket(x) === stg) && qTrf(q, x); }); T.sort(function (a, b) { var o = { arr: 0, road: 1, wait: 2 }; return o[trfBucket(a)] - o[trfBucket(b)]; }); lt.innerHTML = T.length ? T.map(trfCardHTML).join('') : '<p style="font-size:11.5px;color:#94a3b8;font-weight:700;padding:4px 2px">ما في نقل جاي لسّا ما انستلم.</p>'; }
    var lf = doc.getElementById('list-in-free');
    if (lf) { var F = FREE.filter(function (x) { return (!fb || brName(x.dest_branch) === fb) && (stg === 'all' || freeBucket(x) === stg) && qFree(q, x); }); F.sort(function (a, b) { var o = { arr: 0, road: 1, wait: 2 }; return o[freeBucket(a)] - o[freeBucket(b)]; });
      lf.innerHTML = F.length ? F.map(freeCardHTML).join('') : '<p style="font-size:11.5px;color:#94a3b8;font-weight:700;padding:4px 2px">ما في شحنات جاية من أشخاص — «➕ شحنة جاية إلي» فوق</p>'; }
    var showGrp = function (el, on) { if (!el) return; el.style.display = on ? '' : 'none'; var h = el.previousElementSibling; if (h && /^H3$/i.test(h.tagName)) h.style.display = on ? '' : 'none'; };
    ['transit', 'arrived', 'received'].forEach(function (k) { var map = { transit: 'road', arrived: 'arr', received: 'done' }; showGrp(doc.getElementById('list-ret-' + k), stg === 'all' || stg === map[k]); });
    Object.keys(by).forEach(function (k) {
      var el = lists[k]; if (!el) return;
      showGrp(el, stg === 'all' || stg === k);
      var bd = doc.getElementById('badge-in-' + k); if (bd) bd.textContent = by[k].length;
      el.innerHTML = by[k].length ? by[k].map(cardHTML).join('') : '<p style="font-size:11.5px;color:#94a3b8;font-weight:700;padding:4px 2px">—</p>';
    });
    orderSections(fb);
    /* (ORD-F45d) */
    watchReceiptThumbs();
    try { if (g.lucide && lucide.createIcons) lucide.createIcons(); } catch (_) {}
    if (!_cardsBusy && g.GMTPoDocs && GMTPoDocs.loadCounts && !renderCards._docs) { renderCards._docs = 1; _cardsBusy = true; GMTPoDocs.loadCounts().then(function () { _cardsBusy = false; renderCards(); }).catch(function () { _cardsBusy = false; }); }
  }
  /* (ORD-F37 · seq A1413 «لازم يطلع لي وصلت اولا في الاعلى») الأقسام التلاتة (مشتريات · نقل · من أشخاص) بتترتّب حسب الأهمّ:
     سلّمتها الشركة (أكّد) ⇐ وصلت (روح استلمها) ⇐ بالطريق ⇐ بانتظار الشحن — جوّا كلّ قسم كمان الواصلة فوق */
  /* (ORD-F52 · seq 2426) الجاي لعنّا اللي طوّل: سلّمتها الشركة/وصلت وما استلمناها يوم · التتبّع واقف يومين · بلا رقم تتبّع ٥ أيام — نفس البطاقة وأزرارها، وفوقها ليش واقفة */
  function stuckOne(k, x, L, bucket, from, paint) {
    var now = Date.now(), days = function (t) { return t ? Math.max(0, Math.floor((now - new Date(t).getTime()) / 864e5)) : 0; }, d, why, todo, st = stageOf(L);
    if (bucket === 'arr') { d = days(L && L.changed_at); if (d < 1) return null; why = st === 'got' ? 'الشركة بتقول سلّمتها ولسّا ما تأكّد استلامنا' : 'وصلت ولسّا ما استلمناها'; todo = st === 'got' ? 'تأكّد إنها عندك واكبس استلمت' : 'روح استلمها من المكتب'; }
    else if (bucket === 'road') { d = staleL(L, 'road'); if (!d) return null; why = 'التتبّع ما تحرّك'; todo = 'اسأل مكتب الشحن عنها'; }
    else { d = days(from); if (d < 5) return null; why = k === 'trf' ? 'نقل ما انستلم وما إله رقم شحنة' : 'ما انحطّ رقم تتبّع'; todo = k === 'trf' ? 'إذا وصلت البضاعة أكّدوا استلامها بنقطة البيع، وإلّا حطّ رقم الشحنة' : 'اسأل المورّد: انشحنت؟ وحطّ رقم التتبّع، أو استلمها إذا وصلت'; }
    return { k: k, id: x.id, days: d, reason: why, html: function (strip) { return '<div data-stuck-in="' + esc(k + ':' + x.id) + '">' + strip(d, why, todo) + paint(x) + '</div>'; } };
  }
  function stuck() {
    return ROWS.map(function (x) { return stuckOne('po', x, liveOf(x), bucketOf(x), x.created_at, cardHTML); })
      .concat(TRF.map(function (x) { return stuckOne('trf', x, trfLive(x), trfBucket(x), x.sent_at || x.created_at, trfCardHTML); }))
      .concat(FREE.map(function (x) { return stuckOne('in', x, freeLive(x), freeBucket(x), x.created_at, freeCardHTML); })).filter(Boolean);
  }
  function urg(st, hasN) { return st === 'got' ? 4 : st === 'branch' ? 3 : hasN ? 1 : 0; }
  function orderSections(fb) {
    var S = [{ id: 'section-inbound', u: 0 }, { id: 'section-intrf', u: 0 }, { id: 'section-infree', u: 0 }];
    ROWS.forEach(function (x) { if (!fb || brName(x.dest_branch) === fb) S[0].u = Math.max(S[0].u, urg(stageOf(liveOf(x)), !!String(x.tracking_number || '').trim())); });
    TRF.forEach(function (x) { var sh = trfShip(x); if (!fb || brName(x.to_branch, x.to_branch_name) === fb) S[1].u = Math.max(S[1].u, urg(stageOf(trfLive(x)), !!(sh && String(sh.tracking_number || '').trim()))); });
    FREE.forEach(function (x) { if (!fb || brName(x.dest_branch) === fb) S[2].u = Math.max(S[2].u, urg(stageOf(freeLive(x)), !!String(x.tracking_number || '').trim())); });
    var els = S.map(function (o) { o.el = doc.getElementById(o.id); return o; }).filter(function (o) { return o.el && o.el.parentNode; });
    if (els.length < 2) return;
    var par = els[0].el.parentNode; if (els.some(function (o) { return o.el.parentNode !== par; })) return;
    /* الأقسام متتالية ⇐ بنحطّهن مرتّبين بعد اللي قبل أوّلهن بالصفحة («inbound-head») */
    var first = els.map(function (o) { return o.el; }).sort(function (a, b) { return (a.compareDocumentPosition(b) & 4) ? -1 : 1; })[0];
    var anchor = first.previousSibling;
    els.sort(function (a, b) { return b.u - a.u || ['section-intrf', 'section-infree', 'section-inbound'].indexOf(a.id) - ['section-intrf', 'section-infree', 'section-inbound'].indexOf(b.id); });
    els.forEach(function (o) { par.insertBefore(o.el, anchor ? anchor.nextSibling : par.firstChild); anchor = o.el; });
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
  /* (ORD-F45b) رسالة جاهزة للفرع المستلم — لا رقم هاتف مفترض ولا إرسال تلقائي. */
  function branchMsgText(kind, x) {
    if (!x) return '';
    var sh = kind === 'trf' ? trfShip(x) : x;
    var dest = kind === 'trf' ? brName(x.to_branch, x.to_branch_name) : brName(x.dest_branch);
    var co = (sh && sh.shipping_company) || '';
    var no = (sh && sh.tracking_number) || '';
    var lines = ['مرحبا، في شحنة جاية لعندكم بالفرع:', '🏢 الفرع: ' + dest, '🚚 الشركة: ' + (co || '—'), '🔖 رقم الإيصال: ' + (no || '—')];
    if (kind === 'po') lines.push('🧾 فاتورة شراء: ' + (x.inv_number || '—') + ' · من ' + (x.supplier || '—'));
    else if (kind === 'trf') lines.push('🔁 نقل: ' + (x.transfer_number || '—') + ' · من ' + brName(x.from_branch, x.from_branch_name));
    else lines.push('👤 من: ' + (x.sender_name || '—'));
    var live = kind === 'po' ? liveOf(x) : kind === 'trf' ? trfLive(x) : freeLive(x);
    var stage = stageOf(live);
    lines.push(stage === 'branch' || stage === 'got' ? '📍 وصلت لمكتب الشركة — روحوا استلموها' : '🕓 لسّا بالطريق — بلّغونا لمّا توصل');
    lines.push('وبعد الاستلام أكّدوه من النظام. شكراً');
    return lines.join('\n');
  }
  function branchMsg(kind, id) {
    var x = kind === 'po' ? ROWS.find(function (y) { return String(y.id) === String(id); })
      : kind === 'trf' ? TRF.find(function (y) { return String(y.id) === String(id); }) : freeOf(id);
    if (!x) return;
    var sh = kind === 'trf' ? trfShip(x) : x;
    var txt = branchMsgText(kind, x), entity = kind === 'po' ? 'import_log' : kind === 'trf' ? 'branch_stock_transfers' : 'gmt_shipments';
    var entityName = kind === 'po' ? (x.inv_number || '') : kind === 'trf' ? (x.transfer_number || '') : (x.sender_name || '');
    var branch = kind === 'trf' ? brName(x.to_branch, x.to_branch_name) : brName(x.dest_branch);
    try { if (typeof copyToClipboard === 'function') copyToClipboard(txt); } catch (_) {}
    /* (المالك seq 2126–2127 «الارقام انساها وحط واحد فقط حاليا… اي (رقم المتجر)») رقم واتساب واحد لكلّ الفروع هلّق = رقم المتجر (GMT_STORE_WHATSAPP)؛
       رقم لكلّ فرع لاحقاً: g.GMT_BRANCH_WA = { haleb: '9639…', homs: '…' } — ما بيلزم تعديل بغير هالسطر */
    var bkey = kind === 'trf' ? x.to_branch : x.dest_branch;
    var bwa = String(((g.GMT_BRANCH_WA || {})[bkey]) || g.GMT_STORE_WHATSAPP || '').replace(/\D/g, '');
    try { g.open('https://wa.me/' + bwa + '?text=' + encodeURIComponent(txt), '_blank'); } catch (_) {}
    try { g.GMTAudit && GMTAudit.log({ action: 'order_contact', entity: entity, entityId: String(id), entityName: entityName, field: 'branch', newValue: 'الفرع ' + branch, reason: txt.slice(0, 300), sovereign: false }); } catch (_) {}
    try { showToast(bwa ? '📋 الرسالة منسوخة وانفتحت محادثة واتساب — الرسالة جاهزة' : '📋 الرسالة منسوخة — اختار محادثة الفرع بواتساب', 'ok'); } catch (_) {}
    return txt;
  }
  async function contactLog(kind, id) {
    if (arguments.length === 1) { id = kind; kind = 'po'; }
    if (kind !== 'po' && kind !== 'trf' && kind !== 'free') kind = 'po';
    var entity = kind === 'po' ? 'import_log' : kind === 'trf' ? 'branch_stock_transfers' : 'gmt_shipments';
    var x = kind === 'po' ? ROWS.find(function (y) { return String(y.id) === String(id); })
      : kind === 'trf' ? TRF.find(function (y) { return String(y.id) === String(id); }) : freeOf(id);
    if (!x) return;
    var title = kind === 'po' ? (x.inv_number || '') : kind === 'trf' ? (x.transfer_number || '') : (x.sender_name || 'شحنة من شخص');
    var M = db(), rows = [];
    try { var r = await fetch(M.url + '/rest/v1/gmt_audit?select=at,actor,action,field,new_value&entity=eq.' + entity + '&entity_id=eq.' + encodeURIComponent(String(id)) + '&action=in.(order_contact,po_ship_link,po_doc_add)&order=at.desc&limit=100', { headers: hdr(M) }); if (r.ok) rows = await r.json(); } catch (_) {}
    var lbl = { order_contact: '💬 مراسلة', po_ship_link: '🔗 انربط إيصال الشحن', po_doc_add: '📄 مستند', branch: '📣 تبليغ الفرع' };
    var t = rows.map(function (a) { return (a.field === 'branch' ? lbl.branch : (lbl[a.action] || a.action)) + ' ⇐ ' + (a.new_value || '—') + '\n   ' + new Date(a.at).toLocaleString('ar') + (a.actor ? ' · ' + a.actor : ''); });
    try { GMTAsk.alert(t.length ? t.join('\n\n') : 'ما في مراسلات مسجّلة لهالشحنة لسّا.', { title: '📜 ' + title + ' — المراسلات والسجلّ' }); } catch (_) {}
  }
  async function showDocs(id) { return rcptPo(id); }   /* (ORD-F32) نفس نافذة إيصال الأوردر */

  doc.addEventListener('click', async function (e) {
    var t = e.target && e.target.closest ? e.target : null; if (!t || !t.closest('#section-inbound')) return;
    var b;
    if ((b = t.closest('[data-inbound-num]'))) { try { if (await linkFile(b.getAttribute('data-inbound-num'), null)) refresh(null, true); } catch (er) { try { showToast('⚠️ ' + er.message, 'err'); } catch (_) {} } return; }
    if ((b = t.closest('[data-inbound-msg]'))) { contactOffice(b.getAttribute('data-inbound-msg')); return; }
    if ((b = t.closest('[data-inbound-branch]'))) { branchMsg('po', b.getAttribute('data-inbound-branch')); return; }
    if ((b = t.closest('[data-inbound-log]'))) { contactLog(b.getAttribute('data-inbound-log')); return; }
    if ((b = t.closest('[data-inbound-docs]'))) { rcptPo(b.getAttribute('data-inbound-docs')); return; }
    if ((b = t.closest('[data-inbound-fee]'))) { feePo(b.getAttribute('data-inbound-fee')); return; }
    if ((b = t.closest('[data-inbound-more]'))) { moreMenu('po', b.getAttribute('data-inbound-more')); return; }
    if ((b = t.closest('[data-inbound-recv]'))) { recvPurchase(b.getAttribute('data-inbound-recv'), b); return; }
  });
  doc.addEventListener('click', async function (e) {
    var t = e.target && e.target.closest ? e.target : null; if (!t || !t.closest('#section-intrf')) return; var b;
    if ((b = t.closest('[data-trf-num]'))) { try { if (await linkTrf(b.getAttribute('data-trf-num'), null)) refresh(null, true); } catch (er) { try { showToast('⚠️ ' + er.message, 'err'); } catch (_) {} } return; }
    if ((b = t.closest('[data-trf-msg]'))) { contactTrfOffice(b.getAttribute('data-trf-msg')); return; }
    if ((b = t.closest('[data-trf-branch]'))) { branchMsg('trf', b.getAttribute('data-trf-branch')); return; }
    if ((b = t.closest('[data-trf-fee]'))) { feeTrf(b.getAttribute('data-trf-fee')); return; }
    if ((b = t.closest('[data-trf-more]'))) { moreMenu('trf', b.getAttribute('data-trf-more')); return; }
    if ((b = t.closest('[data-trf-doc]'))) { var tx0 = TRF.find(function (y) { return String(y.id) === b.getAttribute('data-trf-doc'); }) || {}; rcptShp(SHP[b.getAttribute('data-trf-doc')], (tx0.transfer_number || '') + ' · نقل ' + brName(tx0.from_branch, tx0.from_branch_name) + ' ⇐ ' + brName(tx0.to_branch, tx0.to_branch_name), trfLive(tx0)); return; }
  });
  doc.addEventListener('click', async function (e) {
    var t = e.target && e.target.closest ? e.target : null; if (!t || !t.closest('#section-infree')) return; var b;
    if ((b = t.closest('[data-free-recv]'))) { recvFree(b.getAttribute('data-free-recv')); return; }
    if ((b = t.closest('[data-free-num]'))) { try { if (await numFree(b.getAttribute('data-free-num'), null)) refresh(null, true); } catch (er) { try { showToast('⚠️ ' + er.message, 'err'); } catch (_) {} } return; }
    if ((b = t.closest('[data-free-msg]'))) { contactFreeOffice(b.getAttribute('data-free-msg')); return; }
    if ((b = t.closest('[data-free-branch]'))) { branchMsg('free', b.getAttribute('data-free-branch')); return; }
    if ((b = t.closest('[data-free-fee]'))) { feeFree(b.getAttribute('data-free-fee')); return; }
    if ((b = t.closest('[data-free-more]'))) { moreFree(b.getAttribute('data-free-more')); return; }
    if ((b = t.closest('[data-free-doc]'))) { var fx = freeOf(b.getAttribute('data-free-doc')); if (fx) rcptShp(fx, (REASONS[fx.reason] || '') + ' · من ' + (fx.sender_name || 'شخص'), freeLive(fx)); return; }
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
var _gmtM_SH_D04i_12 = GMTModal.open({ bare: true, id: 'gmt-inbound' });
    var w = _gmtM_SH_D04i_12.el; w.id = 'gmt-inbound'; w.setAttribute('data-gmt-modal', '');
    /* GMTModal supplies the overlay wrapper. */
    _gmtM_SH_D04i_12.body.innerHTML = '<div style="background:#f8fafc;border-radius:18px;width:100%;max-width:720px;padding:14px">' +
      '<div style="display:flex;align-items:center;gap:8px"><button type="button" data-gmt-close data-inbound-x style="border:1.5px solid #e5e7eb;background:#fff;border-radius:10px;padding:7px 12px;font:inherit;font-size:13px;font-weight:800;cursor:pointer">→ رجوع</button><b style="flex:1;font-size:16px;text-align:center">📥 شحنات لازم نستلمها</b><button type="button" data-inbound-re style="border:1.5px solid #e5e7eb;background:#fff;border-radius:10px;padding:7px 10px;font:inherit;font-size:12.5px;font-weight:800;cursor:pointer">⟳ حدّث الحالة</button></div>' +
      '<div style="font-size:12px;color:#64748b;margin:8px 2px">مشترياتنا اللي لسّا ما استلمناها — الحالة من موقع شركة الشحن نفسه. الاستلام من «🧾 الفاتورة» ⇐ «📦 استلمت» (المخزون بيزيد وقتها مرّة وحدة).</div>' +
      '<div data-inbound-list data-gmt-list data-gmt-title="شحنات لازم نستلمها"></div></div>';
    
    w.addEventListener('click', async function (e) { if (e.target === w || e.target.closest('[data-inbound-x]')) { _gmtM_SH_D04i_12.close(); return; } if (e.target.closest('[data-inbound-re]')) { refresh(w, true); return; }
      var nb = e.target.closest('[data-inbound-num]'); if (nb) { try { if (await linkFile(nb.getAttribute('data-inbound-num'), null)) refresh(w, true); } catch (er) { try { showToast('⚠️ ' + er.message, 'err'); } catch (_) {} } } });
    w.addEventListener('change', async function (e) { var f = e.target.closest && e.target.closest('[data-inbound-file]'); if (!f || !f.files || !f.files[0]) return; var file = f.files[0]; f.value = '';
      try { if (await linkFile(f.getAttribute('data-inbound-file'), file)) refresh(w, true); } catch (er) { try { showToast('⚠️ ' + er.message, 'err'); } catch (_) {} } });
    paint(w); refresh(w, false);
  }
  async function refresh(w, force) {
    /* (🐞 B1520) «⟳ حدّث الحالة» كان بيرجع بصمت إذا في قراءة شغّالة (dead_click) ⇐ دايماً في ردّ بالشاشة */
    function say(m, k) { try { showToast(m, k || 'ok'); } catch (_) {} }
    if (BUSY) { if (force) say('⏳ لسّا عم إقرا الحالة من شركات الشحن — لحظة'); return; } BUSY = true;
    if (force) say('⏳ عم إقرا الحالة من شركات الشحن…');
    try { await load(); if (force) { LIVE = {}; if (DONE !== null) { DONE = null; if ((g.__inStage || 'all') === 'done') await loadDone(); } } if (w) paint(w); await liveAll(); autoGotFree(); } catch (_) {} finally { BUSY = false; }
    if (w) paint(w); strip(doc.getElementById('inbound-strip')); try { renderCards(); } catch (_) {} try { var bi = doc.getElementById('badge-inbound'); if (bi && typeof render === 'function') (g.renderBg || render)(); } catch (_) {}
    if (force) { var nf = 0, er = 0; Object.keys(LIVE).forEach(function (k) { var v = LIVE[k]; if (v && v.__err) er++; }); FREE.concat(ROWS).forEach(function (x) { var l = liveOf(x); if (l && l.cls === 'nf') nf++; });
      say('✅ اتحدّثت الحالة' + (nf ? ' · ' + nf + ' رقم مو موجود عند الشركة (تأكّد من الرقم)' : '') + (er ? ' · ' + er + ' ما انقرت' : ''), nf || er ? 'warn' : 'ok'); }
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
  async function boot() { var el = doc.getElementById('inbound-strip'); if (!el) return; try { await load(); strip(el); try { (g.renderBg || render)(); } catch (_) {} await liveAll(); strip(el); try { (g.renderBg || render)(); } catch (_) {} notifyNew(); } catch (_) {} }
  g.GMTInbound = { stuck: stuck, loadDone: loadDone, done: function () { return DONE; }, histSteps: histSteps, ui: UI, viewRcpt: viewRcpt, rcptPo: rcptPo, us4: function () { return US4; }, saveUs4: saveUs4, addFree: addFree, editFree: editFree, lookupSender: lookupSender, branchOfText: branchOfText, recvFree: recvFree, free: function () { return FREE; }, freeBucket: freeBucket, REASONS: REASONS, load: load, open: open, strip: strip, lines: lines, renderCards: renderCards, renderHead: renderHead, transfers: function () { return TRF; }, shipments: function () { return SHP; }, trfBucket: trfBucket, attachTrf: attachTrf, linkTrf: linkTrf, cardHTML: cardHTML, bucketOf: bucketOf, contactOffice: contactOffice, recvPurchase: recvPurchase, refresh: refresh, providerOf: providerOf, stageOf: stageOf, summary: summary, rows: function () { return ROWS; }, boot: boot, feeTrf: feeTrf, feeFree: feeFree, branchMsgText: branchMsgText, branchMessageText: branchMsgText, branchMsg: branchMsg, contactLog: contactLog, rcptLineHTML: rcptLineHTML, poStale: poStale, trStale: trStale, notifyNew: notifyNew, byTracking: byTracking, pendingShip: pendingShip, attach: attach, linkFile: linkFile, linkFromBatch: linkFromBatch, _setLive: function (k, v) { LIVE[k] = v; } };
  if (doc.readyState === 'complete') setTimeout(boot, 1500); else g.addEventListener('load', function () { setTimeout(boot, 1500); });
})(typeof window !== 'undefined' ? window : globalThis);
