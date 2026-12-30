/* ═══════════════════════════════════════════════════════════════════════════
   gmt-account.js — الحسابات والصلاحيات الإضافيّة وحارسُ الصفحات
   أُنشئ: 2026-10-04 (ي)

   ══ ما طلبتَه بنصّك ══
   «ما في شخص بيدخل على التطبيق إلا يكون عامل حساب على التطبيق: بيحدّد فرعه
    وبيدخل بياناته… أي حدا بيعمل حساب لأنّ الرابط ما راح يتشارك مع كثير أشخاص.
    وبعد فترة راح أقفل الأجهزة: كل جهاز يرتبط بفرع، والحساب ما بصير يكون على
    أكثر من جهاز».
   «ممكن أعطي لموظف صلاحيات زائدة — مو كل الأدمن — فحدّدلي هالخيارات في
    إدارة الموظفين».
   «الواجهة خليها نفسها: كل الأدوات ظاهرة، بس اللي بدها صلاحية أدمن ما
    بتفتح عنده — مشان لما أعطيه وصول لأداة ما تتغيّر الواجهة».

   ══ بلا SQL — قاعدتك ══
   • الحساب يُكتب في جدول gmt_users **الموجود** بنفس الأعمدة التي تكتبها
     «الأمان والمستخدمون» ونقطة البيع: display_name · username · password_hash
     (نفس الترميز حرفاً) · branch_key · is_active · last_device_id.
   • الحساب الجديد «عامّ» (OPEN-ANY-DEVICE) إلى أن تقفل الأجهزة — وهو نفس
     الزرّ الموجود اليوم في «الأمان والمستخدمون» (عامّ ⇄ جهاز واحد).
   • الصلاحيات الإضافيّة واسم المركز يُحفظان في gmt_settings **بمفتاحٍ لكل
     مستخدم** (tool_grants_<id> · user_profile_<id>) — لا عمود جديد، ولا
     ملفّ مشترك يكتب فوقه جهازان في اللحظة نفسها.

   ⚠️ بصراحة: هذه حمايةُ واجهة. الحمايةُ الحقيقيّة على البيانات هي سياسات
      RLS في Supabase (مذكورة في gmt-auth.js). لكنّ الحارس هنا يمنع فتح الأداة
      من الرابط المباشر أيضاً، لا من الرئيسيّة وحدها — قاعدةُ وثيقتك.
   ═══════════════════════════════════════════════════════════════════════════ */
(function (global) {
  'use strict';
  if (global.GMTAccount) return;

  var OPEN_DEVICE = 'OPEN-ANY-DEVICE';
  var LS_BRANCHES = 'gmt_branches_cache_v1';

  function lsGet(k, d) { try { var v = localStorage.getItem(k); return v == null ? d : v; } catch (_) { return d; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (_) {} }
  /* (TASK-B0424 · seq 803/808) صندوق الإشعارات: عند الدخول الناجح يُوثَّق الجهاز مرّةً بكلمة السرّ لدى الخادم (notify-inbox)
     فيأخذ رمزاً عشوائياً يقرأ به صندوق صاحبه وحده. كلمة السرّ لا تُحفظ — تُرسل مرّةً للتحقّق فقط. فشلُه لا يمسّ الدخول. */
  function inboxReg(body) {
    try { sessionStorage.setItem('gmt_pin_fresh', '1'); } catch (_) {}   /* (HOME-F10) دخول جديد على هالجهاز ⇐ منعرض الرمز والبصمة */
    try {
      var d = global.GMT_DB && global.GMT_DB.MAIN; if (!d || !d.url) return Promise.resolve(null);
      return fetch(d.url + '/functions/v1/notify-inbox', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: d.key, Authorization: 'Bearer ' + d.key },
        body: JSON.stringify(Object.assign({ action: 'register' }, body)) }).then(function (r) { return r.json(); }).then(function (j) {
          if (j && j.ok && j.token) { lsSet('gmt_inbox_token', j.token); lsSet('gmt_inbox_rcpt', j.recipient || ''); try { document.dispatchEvent(new CustomEvent('gmt:inbox-ready')); } catch (_) {} }
          return j;
        }).catch(function () { return null; });
    } catch (_) { return Promise.resolve(null); }
  }

  function db() {
    try { if (global.GMT_DB && GMT_DB.MAIN && GMT_DB.MAIN.url) return GMT_DB.MAIN; } catch (_) {}
    if (global.SUPABASE_URL && global.SUPABASE_KEY) return { url: global.SUPABASE_URL, key: global.SUPABASE_KEY };
    try { if (global.CONFIG && CONFIG.SUPABASE_URL) return { url: CONFIG.SUPABASE_URL, key: CONFIG.SUPABASE_KEY || CONFIG.SUPABASE_ANON_KEY }; } catch (_) {}
    /* (ع) صفحاتٌ تعرّف إعدادها بـ const على المستوى الأعلى (نقطة البيع: CONFIG · الجرد: SUPABASE_URL) —
       لا تصير خاصّيةً على window، لكنّ اسمها مرئيٌّ لكل السكربتات. */
    try { /* global CONFIG */ if (typeof CONFIG !== 'undefined' && CONFIG && CONFIG.SUPABASE_URL) return { url: CONFIG.SUPABASE_URL, key: CONFIG.SUPABASE_KEY || CONFIG.SUPABASE_ANON_KEY || CONFIG.KEY }; } catch (_) {}
    try { /* global SUPABASE_URL, SUPABASE_KEY */ if (typeof SUPABASE_URL !== 'undefined' && typeof SUPABASE_KEY !== 'undefined' && SUPABASE_URL) return { url: SUPABASE_URL, key: SUPABASE_KEY }; } catch (_) {}
    try { var u = localStorage.getItem('inv_url'), k = localStorage.getItem('inv_key'); if (u && k) return { url: u, key: k }; } catch (_) {}
    return null;
  }
  async function rest(method, path, body, prefer, quiet) {
    var d = db();
    if (!d) throw new Error('إعدادات قاعدة البيانات غير محمّلة في هذه الصفحة');
    var h = { apikey: d.key, Authorization: 'Bearer ' + d.key };
    if (body != null) h['Content-Type'] = 'application/json';
    if (prefer) h.Prefer = prefer;
    var res;
    try { res = await (quiet && global.__gmtRealFetch || fetch)(d.url + path, Object.assign({ method: method, headers: h, body: body == null ? undefined : JSON.stringify(body) }, quiet && global.AbortSignal && AbortSignal.timeout ? { signal: AbortSignal.timeout(20000) } : {})); }
    catch (e) { throw new Error('لا اتصال بالإنترنت أو بقاعدة البيانات الآن'); }
    /* res.ok قبل res.json — جوابُ الخطأ لا يُقرأ كـ«لا نتائج» */
    if (!res.ok) {
      var why = ''; try { why = (await res.json()).message || ''; } catch (_) {}
      /* (seq B1634 · لقطة المالك) 402 = Supabase قيّدت القاعدة (حدّ المساحة/الخطّة) — رسالة إنكليزية طويلة للموظّف ⇐ عربي واضح */
      if (res.status === 402 || /restricted|exceed_.*quota/i.test(why)) why = 'القاعدة متوقّفة مؤقّتاً من مزوّد الخدمة (تجاوز حدّ الاستخدام) — الإدارة عم تحلّها · طلبات المتجر محفوظة ورح تنسجّل لحالها';
      throw new Error(why || ('HTTP ' + res.status));
    }
    if (res.status === 204) return null;
    var t = await res.text();
    return t ? JSON.parse(t) : null;
  }

  /* نفسُ ترميز admin_pos.html و«الأمان والمستخدمون» ونقطة البيع حرفاً */
  function b64(str) {
    return btoa(encodeURIComponent(str).replace(/%([0-9A-F]{2})/g, function (_, p) { return String.fromCharCode('0x' + p); }));
  }

  function session() { try { return JSON.parse(lsGet('gmt_session', 'null')) || null; } catch (_) { return null; } }
  function isAdmin() {
    try { if (global.GMTRole && GMTRole.isAdmin) return !!GMTRole.isAdmin(); } catch (_) {}
    try { return sessionStorage.getItem('gmt_admin_mode') === '1'; } catch (_) { return false; }
  }
  /* نفسُ شكل الجلسة الذي تكتبه نقطة البيع — فتفتح نقطة البيع بلا دخولٍ ثانٍ */
  function setSession(u, br) {
    var s = { id: u.id, username: u.username, display_name: u.display_name || u.username,
              branch_key: br.key, branch_name: br.name || br.key, device_id: null,
              pending: u.approved === false };
    lsSet('gmt_session', JSON.stringify(s));
    lsSet('gmt_pending_' + u.id, s.pending ? '1' : '0');
    lsSet('gmt_branch', br.key);
    return s;
  }

  /* الفروع من مصدرها (inv_columns) — وألمانيا والصين مواقعُ بضاعةٍ في الطريق لا فروع */
  async function branches() {
    try {
      var rows = await rest('GET', '/rest/v1/inv_columns?select=key_name,display_name,icon&is_branch=eq.true');
      var list = (rows || []).map(function (r) { return { key: r.key_name, name: r.display_name || r.key_name, icon: r.icon || '' }; });
      if (global.GMTTransit && GMTTransit.filterOut) list = GMTTransit.filterOut(list, function (b) { return b.key; });
      if (list.length) lsSet(LS_BRANCHES, JSON.stringify(list));
      return list;
    } catch (e) {
      try { var c = JSON.parse(lsGet(LS_BRANCHES, '[]')); if (c.length) return c; } catch (_) {}
      throw e;
    }
  }

  function cleanUser(u) { return String(u || '').trim().toLowerCase().replace(/\s+/g, ''); }

  async function signup(o) {
    var name = String(o.display_name || '').trim(), user = cleanUser(o.username), pw = String(o.password || '');
    if (!o.branch || !o.branch.key) throw new Error('اختر فرعك أوّلاً');
    if (global.GMTTransit && GMTTransit.is && GMTTransit.is(o.branch.key)) throw new Error('هذا موقعُ بضاعةٍ في الطريق لا نقطةَ بيع');
    if (!name) throw new Error('اكتب اسمك كما سيظهر على الفاتورة');
    if (!/^[a-z0-9._-]{3,24}$/.test(user)) throw new Error('اسم المستخدم: من ٣ إلى ٢٤ حرفاً إنجليزياً أو رقماً، بلا مسافات');
    if (pw.length < 4) throw new Error('كلمة السرّ: ٤ أحرف على الأقلّ');
    if (o.password2 != null && o.password2 !== pw) throw new Error('كلمتا السرّ غير متطابقتين');
    var ex = await rest('GET', '/rest/v1/gmt_users?username=eq.' + encodeURIComponent(user) +
                               '&branch_key=eq.' + encodeURIComponent(o.branch.key) + '&select=id');
    if (ex && ex.length) throw new Error('اسم المستخدم «' + user + '» مستعمل في هذا الفرع — اختر غيره');
    /* (2026-10-05 ع) قرارك: «المستخدم بينشئ حساب وبيدخل عادي، بس ما بيحسن يعمل شي لحتى الإدارة توافق —
       تصفّح فقط متل وضع التدريب». ⇒ approved=false (SQL ٢٥). بلا العمود: مفتاح user_pending_<id>. */
    var newRow = { display_name: name, username: user, password_hash: GMTPw.PLACEHOLDER,
                   branch_key: o.branch.key, is_active: true, last_device_id: OPEN_DEVICE, approved: false };
    var made, viaKey = false;
    try { made = await rest('POST', '/rest/v1/gmt_users', newRow, 'return=representation'); }
    catch (e1) {
      if (!/approved/i.test(String(e1 && e1.message))) throw e1;
      delete newRow.approved; viaKey = true;
      made = await rest('POST', '/rest/v1/gmt_users', newRow, 'return=representation');
    }
    var row = Array.isArray(made) ? made[0] : made;
    if (!row || row.id == null) {
      var back = await rest('GET', '/rest/v1/gmt_users?username=eq.' + encodeURIComponent(user) +
                                   '&branch_key=eq.' + encodeURIComponent(o.branch.key) + '&select=*');
      row = back && back[0];
    }
    if (!row) throw new Error('أُرسل الحساب لكن تعذّرت قراءته — جرّب تسجيل الدخول');
    await GMTPw.set(row.id, pw);                    /* (TASK-0112) الكلمة إلى الجدول المغلق مشفّرةً */
    if (viaKey) { try { await setKey('user_pending_' + row.id, true); } catch (_) {} }
    row.approved = false;
    var s = setSession(row, o.branch);
    try { document.dispatchEvent(new CustomEvent('gmt:approval', { detail: { pending: true } })); } catch (_) {}
    notifyNewAccount(row, o.branch, o.center);
    if (o.center) {
      /* اسمُ المركز يُطبع تحت اسم الفرع في الفاتورة (centerLine في pos.html يقرأ center_name) */
      s.center_name = String(o.center).trim(); lsSet('gmt_session', JSON.stringify(s));
      lsSet('gmt_profile_' + row.id, JSON.stringify({ center: s.center_name }));
      try { await saveProfile(row.id, { center: s.center_name }); } catch (_) {}
    }
    return s;
  }


  /* (2026-10-04 ك) جوابك «اي»: إشعارٌ لك على تيليغرام كلّما أنشأ أحدٌ حساباً — نفسُ بوت
     نقطة البيع. ثانويٌّ لا يعطّل: مهلة ٦ ثوانٍ، والفشل لا يمنع إنشاء الحساب. */
  function notifyNewAccount(row, br, center) {
    try {
      var T = global.GMT_TELEGRAM; if (!T || !T.token || !T.chat) return;
      var h = function (x) { return String(x == null ? '' : x).replace(/[<>&]/g, function (ch) { return { '<': '&lt;', '>': '&gt;', '&': '&amp;' }[ch]; }); };
      var ua = (navigator.userAgent || '').replace(/\s+/g, ' ').slice(0, 140);
      var text = '<b>🆕 حساب جديد — GMT</b>\n' +
        '<b>الاسم:</b> ' + h(row.display_name) + '\n' +
        '<b>المستخدم:</b> <code>' + h(row.username) + '</code>\n' +
        '<b>الفرع:</b> ' + h(br.name || br.key) + '\n' +
        (center ? '<b>المركز:</b> ' + h(center) + '\n' : '') +
        '<b>الجهاز:</b> ' + h(ua) + '\n' +
        '<b>التوقيت:</b> ' + h(new Date().toLocaleString('ar-SY')) + '\n' +
        '━━━━━━━━━━━━━━━\n⏳ <b>بانتظار موافقتك</b> — يتصفّح فقط حتى توافق من «الأمان والمستخدمون».';
      var ctrl = global.AbortController ? new AbortController() : null;
      var t = setTimeout(function () { try { ctrl && ctrl.abort(); } catch (_) {} }, 6000);
      fetch('https://api.telegram.org/bot' + T.token + '/sendMessage', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: ctrl ? ctrl.signal : undefined,
        body: JSON.stringify({ chat_id: T.chat, text: text, parse_mode: 'HTML' })
      }).then(function () { clearTimeout(t); }, function () { clearTimeout(t); });
    } catch (_) {}
  }

  /* (٧ ي · طلبك «شاشة تسجيل الدخول أوّل ما يدخل الشخص») الدخول صار باسم المستخدم
     وكلمة السرّ فقط: الفرع يُعرَف من الحساب نفسه. وإن تكرّر الاسم نفسُه بكلمة السرّ
     نفسها في فرعين (نادر) نطلب اختيار الفرع — خطأٌ بـ`code:'pick'` يحمل الفروع. */
  function branchByKey(key) {
    var list = [];
    try { list = JSON.parse(lsGet(LS_BRANCHES, '[]')) || []; } catch (_) {}
    for (var i = 0; i < list.length; i++) if (list[i] && list[i].key === key) return list[i];
    return null;
  }
  async function login(o) {
    var user = cleanUser(o.username), pw = String(o.password || '');
    if (!user || !pw) throw new Error('اكتب اسم المستخدم وكلمة السرّ');
    /* (١١ ت١ · Notes ٨ ت١) «الاسم المستخدم … وكلمة السر فبيدخل لصلاحيات إدارية، والباقي بينشئ حساباً»:
       نموذج الدخول واحد. إن كان الاسم حسابَ أدمن وكلمته صحيحة ⇒ وضع الإدارة باسمه (لا فرع ولا جلسة موظّف). */
    var adminKnown = false, adminNet = '';
    try {
      if (global.GMTAuth && GMTAuth.admin && GMTAuth.admin.tryLogin) {
        var ad = await GMTAuth.admin.tryLogin(user, pw);
        if (ad && ad.ok) {
          try { if (global.GMTRole && GMTRole.grant) GMTRole.grant(ad.name); } catch (_) {}
          try { if (global.GMTAuth && GMTAuth.admin && GMTAuth.admin._audit) GMTAuth.admin._audit('admin_login', ad.name); } catch (_) {}
          noteAdmin(ad.name);
          inboxReg({ via: 'admin', name: ad.name, pw: pw });
          var ares = { admin: true, name: ad.name };
          /* (١٨ ت١) «تذكّر هذا الجهاز»: فشلُه لا يُفشل الدخول، لكنّه يُعلَن ولا يُقال «تمّ» قبل أن يثبت في القاعدة */
          if (o.remember) { try { await GMTAuth.admin.rememberDevice(ad.name); ares.remembered = true; } catch (re) { ares.rememberError = (re && re.message) || 'تعذّر تذكّر الجهاز'; } }
          return ares;
        }
        if (ad && ad.known) { try { if (GMTAuth.admin._audit) GMTAuth.admin._audit('admin_login_fail', user, true); } catch (_) {} }
        adminKnown = !!(ad && ad.known);
        if (ad && ad.net) adminNet = ad.error;
        if (ad && ad.error && !ad.known && /محاولات كثيرة/.test(ad.error)) throw new Error(ad.error);
      }
    } catch (e) { if (e && /محاولات كثيرة/.test(e.message || '')) throw e; }
    var q = '/rest/v1/gmt_users?username=eq.' + encodeURIComponent(user) +
            (o.branch && o.branch.key ? '&branch_key=eq.' + encodeURIComponent(o.branch.key) : '') + '&select=*';
    var rows = await rest('GET', q);
    if (!rows || !rows.length) {
      /* (HOME-F22) خادم الإدارة ما ردّ ⇒ ما منعرف إذا الاسم أدمن: لا «غير موجود — أنشئ حساباً» */
      if (adminNet) throw new Error(adminNet);
      if (adminKnown) throw new Error('كلمة السرّ غير صحيحة');      /* حساب أدمن بكلمة خاطئة: لا «غير موجود» المضلِّلة */
      throw new Error(o.branch && o.branch.key ? 'اسم المستخدم غير موجود في هذا الفرع' : 'اسم المستخدم غير موجود — تأكّد منه أو أنشئ حساباً');
    }
    var okPw = [];
    for (var ri = 0; ri < rows.length; ri++) { if (await GMTPw.check(rows[ri], pw)) okPw.push(rows[ri]); }   /* (TASK-0112) الفحص في القاعدة */
    if (!okPw.length) throw new Error('كلمة السرّ غير صحيحة');
    var live = okPw.filter(function (r) { return r.is_active !== false; });
    if (!live.length) throw new Error('هذا الحساب موقوف — تواصل مع الإدارة');
    if (live.length > 1) {
      if (!branchByKey(live[0].branch_key)) { try { await branches(); } catch (_) {} }
      var err = new Error('هذا الاسم موجود في أكثر من فرع — اختر فرعك');
      err.code = 'pick';
      err.branches = live.map(function (r) { return branchByKey(r.branch_key) || { key: r.branch_key, name: r.branch_key }; });
      throw err;
    }
    var u = live[0];
    if (!o.branch || !o.branch.key) {
      o.branch = branchByKey(u.branch_key);
      if (!o.branch) { try { await branches(); } catch (_) {} o.branch = branchByKey(u.branch_key) || { key: u.branch_key, name: u.branch_key }; }
    }
    /* حسابٌ مقفولٌ على جهازٍ بعينه: بصمةُ الجهاز تحسبها نقطة البيع وحدها، فالدخول
       يتمّ من هناك — لا نكرّر خوارزميّتها هنا فتختلفان بصمت. */
    if (u.last_device_id && u.last_device_id !== OPEN_DEVICE) return { needPos: true, user: u };
    var sess = setSession(u, o.branch);
    inboxReg({ via: 'user', user_id: u.id, pw: pw });
    try { document.dispatchEvent(new CustomEvent('gmt:approval', { detail: { pending: !!sess.pending } })); } catch (_) {}
    try {
      var pr = await getKey('user_profile_' + u.id);
      if (pr && pr.center) { sess.center_name = pr.center; lsSet('gmt_session', JSON.stringify(sess)); lsSet('gmt_profile_' + u.id, JSON.stringify(pr)); }
    } catch (_) {}
    noteStaff(sess, !!o.remember);
    return { session: sess };
  }

  /* ── الملفّ الشخصيّ والصلاحيات: مفتاحٌ لكل مستخدم في gmt_settings ── */
  async function getKey(key) {
    var r = await rest('GET', '/rest/v1/gmt_settings?key=eq.' + encodeURIComponent(key) + '&select=value');
    if (!r || !r.length) return null;
    try { return JSON.parse(r[0].value); } catch (_) { return r[0].value; }
  }
  async function setKey(key, val) {
    await rest('POST', '/rest/v1/gmt_settings?on_conflict=key', [{ key: key, value: JSON.stringify(val) }],
               'resolution=merge-duplicates,return=minimal');
  }
  async function saveProfile(id, p) {
    var cur = {}; try { cur = (await getKey('user_profile_' + id)) || {}; } catch (_) {}
    var next = Object.assign({}, cur, p, { updated_at: new Date().toISOString() });
    await setKey('user_profile_' + id, next);
    lsSet('gmt_profile_' + id, JSON.stringify(next));
    return next;
  }
  function profileCached(id) { try { return JSON.parse(lsGet('gmt_profile_' + id, 'null')); } catch (_) { return null; } }

  /* (TASK-B0514 · المالك seq 829 «زر الخروج ما عم يعمل وباكثر من مكان صيد هالنمط») السبب الجذري: أزرار «خروج» في أدمن النقاط
     وأدمن المتجر كانت تمسح علامة الصفحة وحدها (gmt_admin_auth) ثمّ تعيد التحميل — فيُعيد «وضع الإدارة» المفتوح في الجلسة كتابتَها
     فيرجع المستخدم إلى اللوحة نفسها كأنّ الزرّ لا يعمل. الخروج الآن واحدٌ في كل الصفحات: يُغلق وضع الإدارة على هذا الجهاز
     (كخروج الرئيسيّة) ويمسح علامات الصفحات ويعود للرئيسيّة. */
  async function exitAdmin(opts) {
    opts = opts || {};
    var ok = true;
    try { if (global.GMTAsk && GMTAsk.confirm && opts.confirm !== false) ok = await GMTAsk.confirm('تخرج من وضع الإدارة على هذا الجهاز؟', { title: 'تسجيل الخروج', okText: 'خروج' }); } catch (_) {}
    if (!ok) return false;
    try { if (global.GMTSound) GMTSound.play('logout'); } catch (_) {}
    var an = ''; try { an = global.GMTRole && GMTRole.name ? GMTRole.name() : ''; } catch (_) {}
    try { if (global.GMTRole && GMTRole.revoke) GMTRole.revoke(); } catch (_) {}
    try { if (an) await loggedOut('admin', an); } catch (_) {}
    try { localStorage.removeItem('gmt_admin_auth'); } catch (_) {}
    try { ['gmt_admin_mode', 'gmt_admin_name', 'gmt_sov_ok', 'gmt_acting', 'gmt_adm_tok', 'gmt_adm_sess'].forEach(function (k) { sessionStorage.removeItem(k); }); } catch (_) {}
    try { location.href = opts.to || 'home.html'; } catch (_) {}
    return true;
  }
  function grantsCached(id) {
    if (id == null) return [];
    try { var g = JSON.parse(lsGet('gmt_grants_' + id, '[]')); return Array.isArray(g) ? g : []; } catch (_) { return []; }
  }
  async function grants(id) {
    if (id == null) return [];
    try {
      var g = await getKey('tool_grants_' + id);
      g = Array.isArray(g) ? g : [];
      lsSet('gmt_grants_' + id, JSON.stringify(g));
      return g;
    } catch (_) { return grantsCached(id); }
  }
  async function setGrants(id, list) {
    if (!isAdmin()) throw new Error('منحُ الصلاحيات للإدارة وحدها');
    var clean = (list || []).filter(function (f) { return typeof f === 'string' && /\.html$/.test(f); });
    await setKey('tool_grants_' + id, clean);
    return clean;
  }


  /* (2026-10-05 س) البند ١٣٤: «المستخدم يغيّر اسمه وسرّه بلا إذن، وأنت تغيّر بلا إذنه».
     تغيير كلمة السرّ يتطلّب القديمة (كي لا يغيّرها من وجد الجهاز مفتوحاً). والإدارة تغيّر من
     «الأمان والمستخدمون» كما هو. */
  async function updateSelf(o) {
    var s = session(); if (!s || s.id == null) throw new Error('سجّل الدخول أوّلاً');
    var patch = {};
    var nm = String(o.display_name || '').trim();
    if (nm && nm !== s.display_name) patch.display_name = nm;
    /* (٨ ث — تدقيق المطابقة) «المستخدم يغيّر اسمه» — كان اسم الدخول لا يتغيّر إلا من الإدارة.
       يتطلّب كلمة السرّ الحالية (من وجد الجهاز مفتوحاً لا يسرق الحساب)، ويُرفض المكرّر. */
    var un = String(o.username || '').trim().toLowerCase();
    if (un && un !== String(s.username || '').toLowerCase()) {
      if (!/^[a-z0-9_.]{3,30}$/.test(un)) throw new Error('اسم الدخول: ٣ أحرف على الأقلّ — إنجليزيّة صغيرة وأرقام و _ و . فقط');
      var me = await rest('GET', '/rest/v1/gmt_users?id=eq.' + encodeURIComponent(s.id) + '&select=id,password_hash');
      if (!o.oldPw || !(await GMTPw.check(me && me[0], o.oldPw))) throw new Error('لتغيير اسم الدخول اكتب كلمة السرّ الحالية');
      var dup = await rest('GET', '/rest/v1/gmt_users?username=eq.' + encodeURIComponent(un) + '&select=id');
      if (Array.isArray(dup) && dup.some(function (r) { return String(r.id) !== String(s.id); })) throw new Error('اسم الدخول «' + un + '» مأخوذ — اختر غيره');
      patch.username = un;
    }
    if (o.newPw) {
      if (String(o.newPw).length < 4) throw new Error('كلمة السرّ الجديدة: ٤ أحرف على الأقلّ');
      if (o.newPw2 != null && o.newPw2 !== o.newPw) throw new Error('كلمتا السرّ الجديدتان غير متطابقتين');
      /* (TASK-0112) التحقّق والتغيير معاً في القاعدة — لا تُقرأ الكلمة القديمة ولا تُكتب في gmt_users */
      await GMTPw.change(s.id, o.oldPw, o.newPw);
    }
    if (Object.keys(patch).length) await rest('PATCH', '/rest/v1/gmt_users?id=eq.' + encodeURIComponent(s.id), patch, 'return=minimal');
    if (patch.display_name) { s.display_name = patch.display_name; lsSet('gmt_session', JSON.stringify(s)); }
    if (patch.username) { s.username = patch.username; lsSet('gmt_session', JSON.stringify(s)); }
    var prof = {};
    if (o.center != null) { prof.center = String(o.center).trim(); s.center_name = prof.center; lsSet('gmt_session', JSON.stringify(s)); }
    if (o.photo) prof.photo = o.photo;
    if (Object.keys(prof).length) { try { await saveProfile(s.id, prof); } catch (_) { lsSet('gmt_profile_' + s.id, JSON.stringify(Object.assign({}, profileCached(s.id) || {}, prof))); } }
    try { refreshCurrent(); } catch (_) {}      /* (١٨ ت١) قائمة حسابات الجهاز تتبع اسمك الجديد */
    return s;
  }

  /* ═══ GMTPw — كلمات سرّ الموظّفين تُفحص وتُحفظ **في القاعدة** (20 ت1 · TASK-0112) ═══
     كان password_hash مجرّد base64 لكلمة السرّ — يُعكس فوراً — ويقرؤه أيّ أحدٍ بالمفتاح العام، والمقارنة تجري في المتصفّح.
     الآن: الدوال gmt_pw_check / gmt_pw_change / gmt_pw_set (SECURITY DEFINER) تحفظ bcrypt في جدولٍ مغلق
     gmt_user_secrets لا يصل إليه المفتاح العام، وتُرحّل الصيغة القديمة عند أوّل دخولٍ ناجح.
     احتياط: إن لم تكن الدوال في القاعدة بعد (404) نعود للمقارنة القديمة كي لا يتوقّف الدخول. */
  var SESS_LS = 'gmt_sess_tok_v1';
  function sessTokSet(uid, tk) { try { var m = JSON.parse(localStorage.getItem(SESS_LS) || '{}') || {}; if (tk) m[uid] = tk; else delete m[uid]; localStorage.setItem(SESS_LS, JSON.stringify(m)); } catch (_) {} }
  function noRpc(e) { return /404|PGRST202|Could not find the function|does not exist/i.test(String(e && e.message || e)); }
  var GMTPw = {
    check: async function (row, pw) {
      if (!row) return false;
      /* (TASK-B0523 · الأمان م٢) الدخول الصحيح يفتح «جلسة خادم» للموظّف (٩٠ يوماً) تُرسَل مع طلبات القاعدة (x-gmt-session) — تمهيداً لإغلاق
         بيانات الزبائن عن المفتاح العامّ. الرمز يبقى على الجهاز لكلّ حساب (التبديل بضغطة يستعمل رمزه) · بلا الدالّة ⇒ الفحص القديم كما كان */
      try {
        var tk = await rest('POST', '/rest/v1/rpc/gmt_session_open', { p_user: row.id, p_pw: String(pw || '') });
        if (typeof tk === 'string' && tk.length >= 32) { sessTokSet(row.id, tk); return true; }
        if (tk === null) return false;
      } catch (e0) { if (!noRpc(e0)) throw e0; }
      try { return (await rest('POST', '/rest/v1/rpc/gmt_pw_check', { p_user: row.id, p_pw: String(pw || '') })) === true; }
      catch (e) {
        if (!noRpc(e)) throw e;
        var h = row.password_hash; return !!h && h !== '*' && (h === b64(String(pw || '')) || h === String(pw || ''));
      }
    },
    change: async function (id, oldPw, newPw) {
      var r = await rest('POST', '/rest/v1/rpc/gmt_pw_change', { p_user: id, p_old: String(oldPw || ''), p_new: String(newPw || '') });
      if (r !== true) throw new Error('كلمة السرّ الحالية غير صحيحة');
      return true;
    },
    set: async function (id, newPw) {
      var r = await rest('POST', '/rest/v1/rpc/gmt_pw_set', { p_user: id, p_new: String(newPw || '') });
      if (r !== true) throw new Error('تعذّر حفظ كلمة السرّ');
      return true;
    },
    /* القيمة التي تُكتب في password_hash عند الإنشاء (العمود إلزامي): لا شيء يُقرأ منها — الكلمة في الجدول المغلق */
    PLACEHOLDER: '*'
  };
  global.GMTPw = GMTPw;

  /* ═══════════════════════════════════════════════════════════════════════════
     📱 حسابات هذا الجهاز — (١٨ ت١ · وثيقة الطلبات ٩)
     نصّك: «احفظ انت المستخدمين الادمن او لا معهم صلاحيه في كل شيء يعني انا ممكن اسجل نفس الجهاز في اكثر من
     مستخدم عادي ما في كل مره توجعني للمستخدم العادي».

     • كل حسابٍ دخل من هذا الجهاز (أدمن أو موظّف) يُكتب في قائمة الجهاز `gmt_accounts_v1` — الاسم والفرع فقط.
     • «تذكّر هذا الجهاز» عند الدخول ⇒ التبديل إليه **ضغطةٌ واحدة** بلا كلمة سرّ:
         - الموظّف: نحفظ لقطة جلسته نفسها (`gmt_session` — ما يحفظه النظام اليوم أصلاً لكل من دخل)، لا كلمة سرّه.
         - الأدمن: رمز الجهاز وبصمته (GMTAuth.admin.rememberDevice) — لا كلمة سرّ ولا رمزاً في القاعدة.
     • بلا «تذكّر» ⇒ يبقى الاسم في القائمة، والضغط عليه يفتح الدخول باسمه ويطلب كلمة سرّه كما اليوم.
     • `gmt_active_acct` = آخر حسابٍ اخترتَه على هذا الجهاز ⇒ عند فتح التطبيق يُفتح هو (الأدمن لا يُردّ إلى الموظّف).
     ═══════════════════════════════════════════════════════════════════════════ */
  var LS_ACCTS = 'gmt_accounts_v1', LS_ACTIVE = 'gmt_active_acct', MAX_ACCTS = 12;
  function acctsRead() {
    try { var a = JSON.parse(lsGet(LS_ACCTS, '[]')); return Array.isArray(a) ? a.filter(function (x) { return x && (x.t === 'staff' || x.t === 'admin'); }) : []; } catch (_) { return []; }
  }
  function acctsWrite(a) { lsSet(LS_ACCTS, JSON.stringify(a.slice(0, MAX_ACCTS))); }
  function admNorm(n) { try { if (global.GMTAuth && GMTAuth.admin && GMTAuth.admin.normalize) return GMTAuth.admin.normalize(n); } catch (_) {} return String(n || '').replace(/\s+/g, '').toLowerCase(); }
  function acctKey(x) { return x.t === 'admin' ? 'admin:' + x.k : 'staff:' + x.id; }
  function activeKey() { return lsGet(LS_ACTIVE, '') || ''; }
  function setActive(k) { if (k) lsSet(LS_ACTIVE, k); else { try { localStorage.removeItem(LS_ACTIVE); } catch (_) {} } }
  function upsert(e) {
    var a = acctsRead(), k = acctKey(e), cur = null;
    a = a.filter(function (x) { if (acctKey(x) === k) { cur = x; return false; } return true; });
    a.unshift(e); acctsWrite(a);
    return cur;
  }
  /* (المالك seq 2775 «تذكّر هذا الجهاز خليه دوما تلقائي متذكر، لكن إذا أنا شلته معناته ما يتذكر») مفعّل لحاله، والشيل بينحفظ على الجهاز */
  function remDef(v) { if (v === undefined) return lsGet('gmt_rem_off', '') !== '1'; lsSet('gmt_rem_off', v ? '' : '1'); return !!v; }
  /* دخل موظّف (من الرئيسيّة أو نقطة البيع). remember: true/false، أو null = أبقِ ما كان */
  function noteStaff(sess, remember) {
    if (!sess || sess.id == null) return;
    var old = null; acctsRead().forEach(function (x) { if (acctKey(x) === 'staff:' + sess.id) old = x; });
    var rem = remember == null ? remDef() : !!remember;
    var e = { t: 'staff', id: sess.id, username: sess.username || '', name: sess.display_name || sess.username || '',
              branch_key: sess.branch_key || '', branch_name: sess.branch_name || (old && old.branch_name) || '', at: Date.now() };
    if (rem) { e.rem = true; e.sess = sess; }
    upsert(e); setActive('staff:' + sess.id);
  }
  /* دخل أدمن باسمه — «تذكّر» نفسه يُحفظ في GMTAuth (هذه القائمة للعرض والتبديل) */
  function noteAdmin(name) {
    var n = String(name || '').trim(); if (!n) return;
    upsert({ t: 'admin', k: admNorm(n), name: n, at: Date.now() }); setActive('admin:' + admNorm(n));
  }
  /* هل هذا الأدمن «مُذكَّر» على الجهاز؟ — {name,k} أو null. صفحاتٌ تحمّل هذا الملفّ قبل gmt-auth.js (نقطة البيع):
     نقرأ علامة التذكّر نفسها من localStorage مباشرةً. */
  function remInfo(k) {
    try { if (global.GMTAuth && GMTAuth.admin && GMTAuth.admin.remembered) return GMTAuth.admin.remembered(k) || null; } catch (_) {}
    if (global.GMTAuth) return null;
    try {
      var all = JSON.parse(lsGet('gmt_admin_devices_v2', '[]')) || [];
      var o1 = JSON.parse(lsGet('gmt_admin_device_v1', 'null')); if (o1) all.push(o1);
      for (var i = 0; i < all.length; i++) if (all[i] && all[i].k === k && all[i].t) return { name: all[i].n, k: all[i].k };
    } catch (_) {}
    return null;
  }
  /* لقطة الجلسة الحاليّة تُحدَّث قبل الانتقال عنها (الاسم والمركز قد تغيّرا من «حسابي») */
  function refreshCurrent() {
    var s = session(); if (!s || s.id == null) return;
    var a = acctsRead(), ch = false;
    a.forEach(function (x) { if (x.t === 'staff' && String(x.id) === String(s.id)) { x.name = s.display_name || x.name; x.username = s.username || x.username; x.branch_name = s.branch_name || x.branch_name; if (x.rem) x.sess = s; ch = true; } });
    if (ch) acctsWrite(a);
  }
  function savedList() {
    var s = session(), adm = isAdmin(), an = ''; try { an = adm && global.GMTRole && GMTRole.name ? GMTRole.name() : ''; } catch (_) {}
    return acctsRead().map(function (x) {
      var o = { key: acctKey(x), t: x.t, name: x.name || x.username || '', username: x.username || '', branch_key: x.branch_key || '', branch_name: x.branch_name || '', at: x.at || 0 };
      if (x.t === 'admin') { o.rem = !!remInfo(x.k); o.current = adm && admNorm(an) === x.k; }
      else { o.rem = !!(x.rem && x.sess); o.current = !adm && !!s && String(s.id) === String(x.id); }
      return o;
    });
  }
  /* خروجٌ صريح: لا جلسة محفوظة بعده (يبقى الاسم في القائمة ويُطلب سرّه). للأدمن يُمحى رمز الجهاز من القاعدة أيضاً. */
  /* (CRIT-D05 · seq 2405 «تقليل البيانات الشخصية المحفوظة محلياً») «خروج» ⇒ أسماء الزبائن وأرقامهم وعناوينهم ما بتضلّ عالجهاز.
     نسخ للعرض بس، بترجع لحالها مع أوّل دخول. اللي لسّا ما انبعت (طابور بلا نت · تحصيل ناطر · مسودّات) ما بينلمس. تبديل الحساب بضغطة مو خروج. */
  function forgetPeople() {
    try { ['gmt_orders_snapshot', 'gmt_custcache_warm_at'].forEach(function (k) { localStorage.removeItem(k); }); } catch (_) {}
    return new Promise(function (done) {
      var t = setTimeout(done, 1500), end = function () { clearTimeout(t); done(); };
      try {
        var rq = global.indexedDB.open('gmt_custcache', 1);
        rq.onupgradeneeded = function () { rq.result.createObjectStore('c', { keyPath: 'k' }); };
        rq.onerror = rq.onblocked = end;
        rq.onsuccess = function () { try { var x = rq.result.transaction('c', 'readwrite'); x.objectStore('c').clear(); x.oncomplete = x.onerror = x.onabort = function () { try { rq.result.close(); } catch (_) {} end(); }; } catch (_) { end(); } };
      } catch (_) { end(); }
    });
  }
  async function loggedOut(kind, idOrName) {
    var wiped = forgetPeople();
    var k = kind === 'admin' ? 'admin:' + admNorm(idOrName) : 'staff:' + idOrName;
    var a = acctsRead();
    a.forEach(function (x) { if (acctKey(x) === k) { delete x.rem; delete x.sess; } });
    acctsWrite(a);
    if (activeKey() === k) setActive('');
    if (kind === 'admin') { try { await GMTAuth.admin.forgetDevice(admNorm(idOrName)); } catch (_) {} }
    else sessTokSet(idOrName, '');                        /* (TASK-B0523) خروجٌ من الحساب ⇒ رمز جلسته يُمحى من الجهاز */
    try { await wiped; } catch (_) {}
  }
  /* إزالة الحساب من الجهاز كلّياً (الحساب نفسه في القاعدة لا يُلمس) */
  async function forgetAcct(key) {
    var a = acctsRead(), hit = null;
    a = a.filter(function (x) { if (acctKey(x) === key) { hit = x; return false; } return true; });
    acctsWrite(a);
    if (hit && hit.t === 'admin') {
      try { if (remInfo(hit.k)) await GMTAuth.admin.forgetDevice(hit.k); } catch (_) {}
    }
    if (activeKey() === key) setActive('');
    return !!hit;
  }
  /* تشغيل/إيقاف «تذكّر هذا الجهاز» للحساب الحالي — {ok} أو {error} (لا نقول «تمّ» قبل أن يثبت) */
  async function setRemember(key, on) {
    var x = null; acctsRead().forEach(function (y) { if (acctKey(y) === key) x = y; });
    if (!x) return { error: 'الحساب غير موجود على هذا الجهاز' };
    if (x.t === 'staff') {
      var s = session();
      if (!s || String(s.id) !== String(x.id)) return { error: 'ادخل بهذا الحساب أوّلاً ثم فعّل «تذكّر هذا الجهاز»' };
      refreshCurrent(); noteStaff(s, !!on); remDef(!!on);
      return { ok: true, on: !!on };
    }
    try {
      if (on) { if (!isAdmin() || admNorm(global.GMTRole && GMTRole.name ? GMTRole.name() : '') !== x.k) return { error: 'ادخل بهذا الحساب أوّلاً ثم فعّل «تذكّر هذا الجهاز»' }; await GMTAuth.admin.rememberDevice(x.name); }
      else await GMTAuth.admin.forgetDevice(x.k);
    } catch (e) { return { error: (e && e.message) || 'تعذّر الحفظ' }; }
    remDef(!!on); return { ok: true, on: !!on };
  }
  /* هل الحساب ما زال قائماً وفعّالاً؟ — null إن تعذّر السؤال (لا اتصال: جلسات الموظّفين تعمل بلا شبكة كما كانت) */
  async function staffStatus(id) {
    try {
      var rows = await rest('GET', '/rest/v1/gmt_users?id=eq.' + encodeURIComponent(id) + '&select=id,is_active');
      if (!Array.isArray(rows)) return null;
      if (!rows.length) return { gone: true };
      return { active: rows[0].is_active !== false };
    } catch (_) { return null; }
  }
  /* التبديل: {ok,kind} · {needPw:true, kind, username|name} (حسابٌ غير مُذكَّر — اطلب كلمة سرّه) · {error} */
  async function switchTo(key) {
    var x = null; acctsRead().forEach(function (y) { if (acctKey(y) === key) x = y; });
    if (!x) return { error: 'الحساب غير موجود على هذا الجهاز' };
    refreshCurrent();
    if (x.t === 'staff') {
      if (!x.rem || !x.sess) return { needPw: true, kind: 'staff', username: x.username, name: x.name };
      var st = await staffStatus(x.id);
      if (st && st.gone) { await forgetAcct(key); return { error: 'هذا الحساب لم يعد موجوداً — أُزيل من الجهاز' }; }
      if (st && st.active === false) return { error: 'هذا الحساب موقوف — تواصل مع الإدارة' };
      /* موظّفٌ لا أدمن: وضع الإدارة لهذا التبويب يُغلق (حساب الأدمن المُذكَّر يبقى في القائمة) */
      try { if (isAdmin() && global.GMTRole && GMTRole.revoke) GMTRole.revoke(); } catch (_) {}
      try { sessionStorage.removeItem('gmt_admin_mode'); sessionStorage.removeItem('gmt_admin_name'); sessionStorage.removeItem('gmt_acting'); } catch (_) {}
      lsSet('gmt_session', JSON.stringify(x.sess));
      if (x.sess.branch_key) lsSet('gmt_branch', x.sess.branch_key);
      setActive(key);
      try { document.dispatchEvent(new CustomEvent('gmt:approval', { detail: { pending: isPending() } })); } catch (_) {}
      return { ok: true, kind: 'staff', session: x.sess };
    }
    /* أدمن */
    try {
      if (remInfo(x.k) && global.GMTAuth && GMTAuth.admin && GMTAuth.admin.restoreDevice) {
        var r = await GMTAuth.admin.restoreDevice(x.k);
        if (r && r.ok) { setActive(key); return { ok: true, kind: 'admin', name: r.name }; }
        if (r && r.offline) return { error: 'لا اتصال بالقاعدة — تعذّر التحقّق من حساب الإدارة. أعد المحاولة بعد عودة الإنترنت' };
      }
    } catch (_) {}
    lsSet('gmt_admin_last', x.name || '');
    return { needPw: true, kind: 'admin', name: x.name };
  }
  /* هل آخر ما اختير على هذا الجهاز أدمنٌ مُذكَّر؟ (يُفتح عند فتح التطبيق بدل الموظّف) */
  function activeAdmin() {
    var k = activeKey(); if (k.indexOf('admin:') !== 0) return null;
    var r = remInfo(k.slice(6));
    return r ? { k: k.slice(6), name: r.name } : null;
  }
  /* «حساب آخر»: الجلسة الحاليّة تُغلق والحساب يبقى في القائمة (والمُذكَّر منه يعود بضغطة) — بخلاف «خروج» الذي ينسى التذكّر */
  function leaveCurrent() {
    var s = session(), adm = isAdmin();
    if (adm) { try { refreshCurrent(); GMTRole.revoke(); } catch (_) {} try { sessionStorage.removeItem('gmt_acting'); } catch (_) {} }
    else { refreshCurrent(); try { localStorage.removeItem('gmt_session'); } catch (_) {} }
    try { localStorage.removeItem('gmt_inbox_token'); localStorage.removeItem('gmt_inbox_rcpt'); } catch (_) {}
    setActive('');
    return !!(s || adm);
  }

  global.GMTAccount = {
    /* (١٨ ت١) حسابات الجهاز والتبديل بضغطة */
    saved: { list: savedList, remDef: remDef, noteStaff: noteStaff, noteAdmin: noteAdmin, loggedOut: loggedOut, forget: forgetAcct,
             switchTo: switchTo, active: activeKey, setActive: setActive, activeAdmin: activeAdmin, refresh: refreshCurrent,
             setRemember: setRemember, leave: leaveCurrent },
    OPEN_DEVICE: OPEN_DEVICE, branches: branches, signup: signup, login: login, inboxReg: inboxReg,
    session: session, setSession: setSession, isAdmin: isAdmin,
    saveProfile: saveProfile, profile: profileCached,
    exitAdmin: exitAdmin,
    /* (TASK-B0523) موظّفٌ داخلٌ بلا «جلسة خادم» بعد (دخل قبل التحديث أو بضغطة) ⇒ يُطلب منه الدخول مرّةً بكلمة سرّه قبل إغلاق بيانات الزبائن */
    needsServerSession: function () {
      try {
        var s = session(); if (!s || !s.id) return false;
        try { if (sessionStorage.getItem('gmt_adm_sess')) return false; } catch (_) {}
        var m = JSON.parse(localStorage.getItem('gmt_sess_tok_v1') || '{}') || {}; return !m[s.id];
      } catch (_) { return false; }
    },
    askSession: function () { return askSession(true); },
    grants: grants, grantsCached: grantsCached, setGrants: setGrants, b64: b64, updateSelf: updateSelf,
    isPending: function () { return isPending(); }, checkApproval: function () { return checkApproval(); },
    approveUser: function (id) { return approveUser(id); }, pendingUsers: function () { return pendingUsers(); }
  };

  /* ═══ GMTPerm — من يفتح ماذا ═══
     الأدمن: كل شيء. غيرُه: أدواتُ الموظّف والزبون، وما منحتَه له بالاسم. */
  function currentFile() {
    var p = '';
    try { p = decodeURIComponent(location.pathname.split('/').pop() || ''); } catch (_) { p = location.pathname.split('/').pop() || ''; }
    if (p && p.indexOf('.') < 0) p += '.html';           // (ADMIN-F04e) الرابط بلا «.html» = نفس الصفحة
    return p || 'index.html';
  }
  function adminOnly(f) {
    var T = global.GMTTools; if (!T) return false;
    var hits = T.all.filter(function (x) { return x.f === f; });
    if (!hits.length) return false;                      // صفحةٌ ليست في السجلّ ⇒ لا نحكم عليها
    return hits.every(function (x) { return x.a === 'admin'; });
  }
  function can(f, ids) {
    if (isAdmin()) return true;
    if (!adminOnly(f)) return true;
    var s = session();
    var g = ids || (s ? grantsCached(s.id) : []);
    if (g.indexOf(f) >= 0) return true;
    /* (TASK-B0512 · المالك seq 828 «ممكن نعطي مستخدم عادي صلاحيات وصول لادوات معينة») منحُ أداةٍ داخل صفحة (admin_pos.html?tab=expenses)
       يفتح الصفحة نفسها — والصفحة تعرض له الأدوات الممنوحة وحدها (tabGrants). وصفحة «الإدارة» تفتح لمن مُنح أيّاً من أدواتها. */
    if (String(f).indexOf('?') < 0 && g.some(function (x) { return String(x).indexOf(f + '?') === 0; })) return true;
    if (f === 'الإدارة.html' && g.some(function (x) { return /^admin_pos\.html(\?|$)/.test(String(x)) || x === 'العروض_والتسعير.html'; })) return true;
    return false;
  }
  /* تبويبات صفحةٍ مُنحها مستخدمٌ عاديّ منفردةً: null = كلّ الصفحة (أدمن أو منحٌ كامل) · [] = لا شيء · ['expenses', …] */
  function tabGrants(f) {
    if (isAdmin()) return null;
    var s = session(), g = s ? grantsCached(s.id) : [];
    if (g.indexOf(f) >= 0) return null;
    return g.filter(function (x) { return String(x).indexOf(f + '?tab=') === 0; }).map(function (x) { return String(x).slice(f.length + 5).split('&')[0]; });
  }

  /* (ADMIN-F04e · المالك seq 637) زائر (لا موظّف ولا أدمن) على صفحة موظّفين ⇒ بوّابة الدخول نفسها. القائمة بـGMTTools.pageKind.
     «داخل» = نفس تعريف الرئيسية (roleNow): جلسة فيها رقم أو اسم مستخدم. */
  function visitor() { var s = session(); return !isAdmin() && !(s && (s.id != null || s.username)); }
  function needsLogin(f) {
    var T = global.GMTTools, k = T && T.pageKind ? T.pageKind(f, location.search) : null;
    return (k === 'staff' || k === 'admin') && visitor();
  }
  /* وين كان رايح قبل الدخول (نفس التبويب، ربع ساعة) — الرئيسية بترجّعه لهون بعد ما يدخل · ملفّ من عنّا بس */
  var BACK_KEY = 'gmt_after_login', LAND = { f: currentFile(), q: location.search + location.hash };   /* من لحظة الفتح: الصفحة ورا البوّابة ممكن تنضّف الرابط (?tab=…) قبل الضغط */
  function rememberBack() { try { sessionStorage.setItem(BACK_KEY, JSON.stringify({ f: LAND.f, q: LAND.q, at: Date.now() })); } catch (_) {} }
  /* دخل أدمن من البوّابة نفسها ⇒ منعيد فتح الرابط الأصلي كامل */
  function reopen() { try { history.replaceState(null, '', location.pathname + LAND.q); } catch (_) {} location.reload(); }
  function returnTo() {
    var b = null;
    try { b = JSON.parse(sessionStorage.getItem(BACK_KEY) || 'null'); sessionStorage.removeItem(BACK_KEY); } catch (_) {}
    if (!b || !(Date.now() - b.at < 9e5) || visitor()) return '';
    var k = global.GMTTools && GMTTools.pageKind ? GMTTools.pageKind(b.f, '') : null;
    return k === 'staff' || k === 'admin' ? encodeURIComponent(b.f) + (/^[?#]/.test(b.q || '') ? b.q : '') : '';
  }

  /* ── الحارس: يُحمَّل في رأس كل صفحةٍ إداريّة ── */
  var LOCK_ID = 'gmt-lock';
  function lockCss() {
    if (document.getElementById('gmt-lock-css')) return;
    var st = document.createElement('style'); st.id = 'gmt-lock-css';
    /* (١١ ت١) استثناء نوافذ السؤال: «دخول الإدارة» من شاشة القفل يفتح نافذةَ GMTAsk في body — وكانت تُخفى بـdisplay:none
       مع بقيّة الصفحة فلا تظهر أيّ نافذةٍ ولا يمكن فتح الصفحة المقفولة أبداً (اكتُشف باختبار القفل فعلياً). */
    st.textContent = 'html.gmt-locked body>*:not(#' + LOCK_ID + '):not(.gmtask-ov){display:none!important}' +
      '#' + LOCK_ID + '{position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;padding:20px;' +
      'background:radial-gradient(900px 420px at 100% -10%,#ffe3e6 0,transparent 60%),#f7f8fa;' +
      "font:15px/1.7 'Segoe UI',Tahoma,system-ui,sans-serif;color:#0f1219;direction:rtl}" +
      '#' + LOCK_ID + ' .b{width:100%;max-width:440px;background:#fff;border:1px solid rgba(15,18,25,.08);border-radius:22px;' +
      'padding:26px 22px;box-shadow:0 1px 2px rgba(15,18,25,.05),0 10px 30px rgba(15,18,25,.06);text-align:center}' +
      '#' + LOCK_ID + ' .i{width:56px;height:56px;border-radius:16px;margin:0 auto 12px;display:grid;place-items:center;background:#fff1f2;color:#D5001C}' +
      /* (٧ ي-٤) لون العنوان صريح: صفحاتٌ داكنة (لوحة التجريب) تجعل h1 أبيض ⇒ كان العنوان أبيضَ على بطاقةٍ بيضاء */
      '#' + LOCK_ID + ' h1{margin:0 0 6px;font-size:20px;color:#0f1219;text-shadow:none}#' + LOCK_ID + ' p{margin:0 0 18px;color:#4b5563;font-size:14px}' +
      '#' + LOCK_ID + ' .a{display:flex;flex-direction:column;gap:9px}' +
      '#' + LOCK_ID + ' button,#' + LOCK_ID + ' a{display:block;width:100%;padding:12px;border-radius:12px;font:inherit;font-weight:800;' +
      'text-decoration:none;cursor:pointer;border:1px solid rgba(15,18,25,.1);background:#fff;color:#0f1219}' +
      '#' + LOCK_ID + ' .p{background:#D5001C;border-color:#D5001C;color:#fff}' +
      '#' + LOCK_ID + ' .g{margin-top:6px;font-size:13px;color:#4b5563}#' + LOCK_ID + ' .g a{display:inline;width:auto;padding:4px 2px;border:0;background:none;color:#D5001C}' +
      '#' + LOCK_ID + ' .m{margin-top:10px;font-size:12.5px;color:#b91c1c;min-height:1em}';
    (document.head || document.documentElement).appendChild(st);
  }
  function toolTitle(f) { var T = global.GMTTools, x = T && T.find(f); return x ? x.t : f; }
  function ensureAuth() {
    return new Promise(function (res) {
      if (global.GMTAuth) return res(true);
      var add = function (src, done) { var s = document.createElement('script'); s.src = src; s.onload = function () { done(true); }; s.onerror = function () { done(false); }; document.head.appendChild(s); };
      var auth = function () { add('gmt-auth.js?v=20261215b2091', function () { res(!!global.GMTAuth); }); };
      /* (HOME-F08 · seq 2723) صفحات بلا gmt-core/gmt-config («شو الجديد» من إشعار) ⇐ كان الدخول منها مستحيل: «إعدادات القاعدة غير متاحة» */
      if (global.GMT_DB && global.GMT_DB.MAIN) auth(); else add('gmt-config.js?v=20261209b106', auth);
    });
  }
  async function adminUnlock(msg) {
    /* بلا وحدة كلمات السرّ لا نفتح — وحدةُ الأدوار القديمة كانت تفتح بلا سؤال إن غابت */
    if (!(await ensureAuth()) || !global.GMTAuth || !GMTAuth.ask) { msg.textContent = 'تعذّر تحميل وحدة كلمات السرّ — حدّث الصفحة'; return; }
    /* (١١ ت١) حساب أدمن باسمه — لا الكلمة السيادية المشتركة. النافذة تمنح الجلسة بنفسها. */
    var ok;
    if (GMTAuth.admin && GMTAuth.admin.login) ok = !!(await GMTAuth.admin.login('فتح «' + toolTitle(currentFile()) + '»'));
    else {
      ok = await GMTAuth.ask('sovereign', '🔒 فتح «' + toolTitle(currentFile()) + '» — للإدارة');
      if (ok) { try { if (global.GMTRole && GMTRole.grant) GMTRole.grant(); else sessionStorage.setItem('gmt_admin_mode', '1'); } catch (_) {} }
    }
    /* صفحة موظّفين بلّشت «بلا دخول» ⇒ منعيد فتحها لتشتغل بصلاحيّاته */
    if (ok && !adminOnly(currentFile()) && isAdmin()) reopen();
    else if (ok) unlock(); else msg.textContent = 'لم يُفتح — الدخول للأدمن وحده';
  }
  function unlock() {
    document.documentElement.classList.remove('gmt-locked');
    var el = document.getElementById(LOCK_ID); if (el) el.parentNode.removeChild(el);
  }
  function showLock() {
    if (document.getElementById(LOCK_ID) || !document.body) return;
    var f = currentFile(), s = session(), staffPage = !adminOnly(f), guest = visitor();
    var box = document.createElement('div'); box.id = LOCK_ID; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true');
    box.innerHTML = '<div class="b"><div class="i"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg></div>' +
      '<h1>«' + toolTitle(f).replace(/[<>&]/g, '') + '» ' + (staffPage ? 'للموظّفين' : 'تحتاج صلاحية') + '</h1>' +
      '<p>' + (staffPage ? 'سجّل دخولك بحسابك وبترجع لهون لحالك.' : s ? 'هذه الأداة للإدارة. اطلب من المدير أن يمنحك الوصول إليها من «الأمان والمستخدمون ⇠ الصلاحيات»، أو ادخل بوضع الإدارة.'
                 : 'سجّل دخولك أوّلاً من الواجهة الرئيسيّة. هذه الأداة للإدارة أو لمن مُنح صلاحيتها.') + '</p>' +
      '<div class="a">' + (staffPage ? '<button class="p" type="button" data-lk="login">تسجيل الدخول</button><button type="button" data-lk="admin">دخول الإدارة</button>'
                                     : '<button class="p" type="button" data-lk="admin">دخول الإدارة</button><a href="home.html">رجوع للرئيسيّة</a>') + '</div><div class="m" aria-live="polite"></div>' +
      (guest ? '<div class="g">زبون؟ <a data-gwn-off href="store.html">المتجر</a> · <a data-gwn-off href="track_order.html">تتبّع الشحنة</a> · <a data-gwn-off href="search.html">الكفالة</a></div>' : '') + '</div>';
    document.body.appendChild(box);
    var lb = box.querySelector('[data-lk="login"]'); if (lb) lb.addEventListener('click', function () { rememberBack(); location.href = 'home.html'; });
    box.querySelector('[data-lk="admin"]').addEventListener('click', function () { adminUnlock(box.querySelector('.m')); });
  }
  /* (ADMIN-F04e) صفحة بتعيد بناء جسمها بعد التحميل كانت تمحي بطاقة الدخول ⇒ شاشة بيضا بلا مخرج — منرجّعها ما دام القفل قائم */
  function keepLock() {
    var on = function () {
      if (!global.MutationObserver) return;
      var mo = new MutationObserver(function () { if (!document.documentElement.classList.contains('gmt-locked')) mo.disconnect(); else if (!document.getElementById(LOCK_ID)) showLock(); });
      mo.observe(document.documentElement, { childList: true }); mo.observe(document.body, { childList: true });
    };
    if (document.body) on(); else document.addEventListener('DOMContentLoaded', on);
  }
  function guard() {
    var f = currentFile();
    if (!needsLogin(f) && (!adminOnly(f) || can(f))) return;
    lockCss();
    document.documentElement.classList.add('gmt-locked');
    if (document.body) showLock(); else document.addEventListener('DOMContentLoaded', showLock);
    keepLock();
    /* (١٨ ت١) أدمنٌ مُذكَّر على هذا الجهاز وهو آخر من اختير ⇒ نفتح وضع الإدارة من التذكّر بدل شاشة القفل
       (فتح أداةٍ إداريّة برابطٍ مباشر في جلسةٍ جديدة) — الفحص في القاعدة كالدخول تماماً. */
    var _ra = activeAdmin();
    if (_ra) {
      var tryRem = function () {
        ensureAuth().then(function (okA) {
          if (!okA || !global.GMTAuth || !GMTAuth.admin || !GMTAuth.admin.restoreDevice) return;
          GMTAuth.admin.restoreDevice(_ra.k).then(function (r) { if (!(r && r.ok && can(f))) return; if (!adminOnly(f) && isAdmin()) reopen(); else unlock(); }, function () {});
        });
      };
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', tryRem); else tryRem();
    }
    /* الصلاحيةُ قد تكون مُنحت للتوّ ولم تصل نسختُها المحفوظة بعد — نسأل القاعدة */
    var s = session();
    if (s && s.id != null) {
      var later = function () { grants(s.id).then(function (g) { if (can(f, g)) unlock(); }); };
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', later); else later();
    }
  }


  /* ═══ (2026-10-05 ع) الحساب المعلّق: تصفّحٌ فقط حتى موافقة الإدارة ═══
     • كل صفحةٍ داخليّة تسأل القاعدة عن حالة الحساب عند فتحها (فإذا وافقتَ يُفتح عنده تلقائياً).
     • ما دام معلّقاً: **كل كتابةٍ على القاعدة تُمنع** (إضافة · تعديل · حذف · رفع ملفّات) برسالةٍ واضحة،
       والقراءة تعمل — فيتصفّح كلّ شيء كما في وضع التدريب ولا يغيّر شيئاً.
     • المستثنى: تعديلُ ملفّه الشخصيّ فقط (اسمه · مركزه · صورته · كلمة سرّه).
     • صفحاتُ الزبون (المتجر · الموقع · التتبّع · الكفالة · التوظيف) لا تتأثّر أبداً. */
  /* حالةُ الموافقة في مفتاحٍ مستقلّ: نقطة البيع تعيد كتابة gmt_session من ذاكرتها، فلو عاشت الحالة فيه
     لرجعت «معلّقة» بعد أن تُرفع. */
  function isPending() {
    var s = session(); if (!s || isAdmin()) return false;
    var k = lsGet('gmt_pending_' + s.id, null);
    return k != null ? k === '1' : !!s.pending;
  }
  async function checkApproval() {
    var s = session(); if (!s || s.id == null) return null;
    /* (TASK-0311 · seq 397) جلساتٌ قديمة/محلّية بمعرّفٍ ليس uuid (مثل «1») ⇒ كان كل فتح للرئيسية يطلب gmt_users?id=eq.1 ⇒ HTTP 400 في سجلّ الأخطاء */
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(s.id))) return isPending();
    var pending = null;
    try {
      var r = await rest('GET', '/rest/v1/gmt_users?id=eq.' + encodeURIComponent(s.id) + '&select=*');
      var u = r && r[0];
      if (u) {
        if (u.approved === false) pending = true;
        else if (u.approved === true) pending = false;
        else { var k = null; try { k = await getKey('user_pending_' + s.id); } catch (_) {} pending = !!k; }
        if (u.is_active === false) pending = true;
      }
    } catch (_) { return isPending(); }
    if (pending !== null) {
      var was = isPending();
      lsSet('gmt_pending_' + s.id, pending ? '1' : '0');
      if (!!s.pending !== pending) { s.pending = pending; lsSet('gmt_session', JSON.stringify(s)); }
      if (was !== pending) { try { document.dispatchEvent(new CustomEvent('gmt:approval', { detail: { pending: pending } })); } catch (_) {} }
    }
    return pending;
  }
  async function approveUser(id) {
    if (!isAdmin()) throw new Error('الموافقة للإدارة وحدها');
    try { await rest('PATCH', '/rest/v1/gmt_users?id=eq.' + encodeURIComponent(id), { approved: true }, 'return=minimal'); } catch (e) { if (!/approved/i.test(String(e && e.message))) throw e; }
    try { await rest('DELETE', '/rest/v1/gmt_settings?key=eq.user_pending_' + encodeURIComponent(id), null, 'return=minimal'); } catch (_) {}
    _pendF = null;
  }
  /* الرئيسية بتسأل مرّتين بنفس اللحظة ⇐ طلب واحد مشترك وقت الشغل بس. الموافقة بتلغيه ⇐ بعدها القراءة جديدة */
  var _pendF = null;
  function pendingUsers() {
    if (_pendF) return _pendF;
    var p = pendingNow(); _pendF = p; var z = function () { if (_pendF === p) _pendF = null; }; p.then(z, z); return p;
  }
  async function pendingNow() {
    var out = [];
    /* (٨ ج) غياب العمود (SQL 25 لم يُشغَّل) لا يُعاد سؤاله في كل فتحٍ — كان يملأ تقرير الحارس بـ42703 */
    var _noCol = false; try { _noCol = sessionStorage.getItem('gmt_no_users_approved') === '1'; } catch (_) {}
    if (!_noCol) {
      try { out = (await rest('GET', '/rest/v1/gmt_users?approved=is.false&select=id,display_name,username,branch_key,created_at')) || []; }
      catch (e) { out = []; if (/42703|approved|does not exist/i.test(String(e && e.message))) { try { sessionStorage.setItem('gmt_no_users_approved', '1'); } catch (_) {} } }
    }
    try {
      var ks = (await rest('GET', '/rest/v1/gmt_settings?key=like.user_pending_*&select=key')) || [];
      var ids = ks.map(function (k) { return String(k.key).replace('user_pending_', ''); }).filter(function (id) { return !out.some(function (u) { return String(u.id) === id; }); });
      if (ids.length) { var more = (await rest('GET', '/rest/v1/gmt_users?id=in.(' + ids.join(',') + ')&select=id,display_name,username,branch_key,created_at')) || []; out = out.concat(more); }
    } catch (_) {}
    return out;
  }

  function publicPage() {
    var T = global.GMTTools, f = currentFile(); if (!T) return false;
    return T.all.some(function (x) { return x.f === f && x.a === 'public'; });
  }
  function selfWrite(url, method, body) {
    var s = session(); if (!s) return false;
    var id = encodeURIComponent(String(s.id));
    if (/\/rest\/v1\/gmt_users\?id=eq\./.test(url) && url.indexOf('id=eq.' + id) >= 0 && method === 'PATCH') {
      try { var b = JSON.parse(body || '{}'); return Object.keys(b).every(function (k) { return k === 'display_name' || k === 'password_hash' || k === 'username'; }); } catch (_) { return false; }
    }
    if (/\/rest\/v1\/gmt_settings/.test(url)) {
      try { var arr = JSON.parse(body || '[]'); arr = Array.isArray(arr) ? arr : [arr]; return arr.length && arr.every(function (r) { return r && r.key === 'user_profile_' + s.id; }); } catch (_) { return false; }
    }
    return false;
  }
  var _blockToastAt = 0;
  function blockedNotice() {
    if (Date.now() - _blockToastAt < 2500) return; _blockToastAt = Date.now();
    var m = 'حسابك بانتظار موافقة الإدارة — التصفّح متاح، والتعديل يُفتح بعد الموافقة';
    try { if (typeof global.showToast === 'function') { global.showToast('⏳ ' + m, 'err'); return; } } catch (_) {}
    try { if (global.GMTAsk && GMTAsk.toast) { GMTAsk.toast(m); return; } } catch (_) {}
  }
  if (global.fetch && !global.__gmtPendingFetch) {
    global.__gmtPendingFetch = true;
    var _f = global.fetch.bind(global);
    global.fetch = function (input, init) {
      try {
        var url = typeof input === 'string' ? input : (input && input.url) || '';
        var method = String((init && init.method) || (input && input.method) || 'GET').toUpperCase();
        if (method !== 'GET' && method !== 'HEAD' && isPending() && !publicPage() &&
            /\/(rest|storage)\/v1\//.test(url) && !/\/rest\/v1\/rpc\/(?!add_|deduct_)/.test(url) &&
            !selfWrite(url, method, init && init.body)) {
          blockedNotice();
          return Promise.resolve(new Response(JSON.stringify({ message: 'حسابك بانتظار موافقة الإدارة — تصفّحٌ فقط' }),
            { status: 403, headers: { 'Content-Type': 'application/json' } }));
        }
      } catch (_) {}
      return _f(input, init);
    };
  }

  /* ═══ (2026-10-05 ر) البند ١٦: سلّة محذوفات للمشروع كلّه ═══
     نصطاد الحذف عند **طبقة الشبكة** — كما في تراجع الجرد — بدل تعديل عشرات أزرار الحذف:
     قبل أيّ DELETE على جدولٍ داخليّ نقرأ الصفوف المطابقة، وبعد نجاح الحذف ننسخها إلى gmt_trash
     (SQL ٢٧). إن لم يُشغَّل الملف بعد لا يتغيّر شيء — الحذف يمضي كما كان. */
  var TRASH_SKIP = /^(gmt_trash|gmt_settings|gmt_audit\w*|gmt_cache\w*|gmt_sessions?)$/;
  function dbNameOf(url) {
    try { var D = global.GMT_DB || {}; for (var k in D) if (D[k] && D[k].url && url.indexOf(D[k].url) === 0) return k; } catch (_) {}
    return 'MAIN';
  }
  function labelOf(r) { return String(r.name || r.customer_name || r.inv_number || r.title || r.product_name || r.display_name || r.username || r.transfer_number || r.code || r.id || '').slice(0, 120); }
  var _trashOff = false;
  if (global.fetch && !global.__gmtTrashFetch) {
    global.__gmtTrashFetch = true;
    var _tf = global.fetch.bind(global);
    global.fetch = async function (input, init) {
      var url = typeof input === 'string' ? input : (input && input.url) || '';
      var method = String((init && init.method) || 'GET').toUpperCase();
      var m = method === 'DELETE' && !_trashOff && url.match(/\/rest\/v1\/([a-z_0-9]+)\?(.+)$/);
      if (!m || TRASH_SKIP.test(m[1]) || publicPage()) return _tf(input, init);
      var rows = null, hdr = (init && init.headers) || {};
      try {
        var getUrl = url.replace(/([?&])select=[^&]*/,'$1').replace(/&&+/g, '&') + (/[?&]select=/.test(url) ? '' : '&select=*');
        var gr = await _tf(getUrl, { method: 'GET', headers: hdr });
        if (gr.ok) rows = await gr.json();
      } catch (_) {}
      var res = await _tf(input, init);
      /* (٧ ط) بيانات الفاحص الذاتي (موسومة __GMT_TEST__) لا تدخل السلّة — هي تُنشأ لتُحذف */
      if (Array.isArray(rows)) rows = rows.filter(function (r) {
        try { return !(JSON.stringify(r).indexOf('__GMT_TEST__') >= 0 || /^TEST-/.test(r.barcode || '') || /^TESTCP-/.test(r.code || '') || /^gmttest\d+$/.test(r.username || '')); } catch (_) { return true; }
      });
      if (res && res.ok && Array.isArray(rows) && rows.length) {
        try {
          var d = db(); var s = session();
          var who = isAdmin() ? 'الإدارة' : ((s && (s.display_name || s.username)) || '');
          /* (seq A1221) سبب الحذف (إن طلبته الصفحة) بيضلّ مع النسخة بالسلّة */
          var why = String(global.__gmtTrashReason || '').slice(0, 200); global.__gmtTrashReason = '';
          var payload = rows.slice(0, 200).map(function (r) { return { tbl: m[1], db: dbNameOf(url), row_id: String(r.id == null ? '' : r.id), label: labelOf(r) + (why ? ' — سبب: ' + why : ''), data: r, deleted_by: who, page: currentFile() }; });
          if (d) {
            var tr = await _tf(d.url + '/rest/v1/gmt_trash', { method: 'POST', headers: { apikey: d.key, Authorization: 'Bearer ' + d.key, 'Content-Type': 'application/json', Prefer: 'return=minimal' }, body: JSON.stringify(payload) });
            if (!tr.ok && (tr.status === 404 || tr.status === 400)) _trashOff = true;   // SQL ٢٧ لم يُشغَّل
          }
        } catch (_) {}
      }
      return res;
    };
  }

  function pendingBanner() {
    var id = 'gmt-pending-bar', el = document.getElementById(id);
    if (!isPending() || publicPage()) { if (el) el.remove(); return; }
    if (el || !document.body) return;
    el = document.createElement('div'); el.id = id; el.setAttribute('data-keep-fab', '1'); el.setAttribute('role', 'status');
    el.style.cssText = 'position:sticky;top:0;z-index:2147482000;display:flex;align-items:center;justify-content:center;gap:8px;padding:8px 14px;' +
      'background:#fffbeb;border-bottom:1px solid #fde68a;color:#78350f;font:700 13px/1.6 "Segoe UI",Tahoma,system-ui,sans-serif;direction:rtl;text-align:center';
    el.innerHTML = '<span>⏳</span><span>حسابك <b>بانتظار موافقة الإدارة</b> — تتصفّح كلّ شيء، والتعديل يُفتح تلقائياً بعد الموافقة.</span>';
    document.body.insertBefore(el, document.body.firstChild);
  }
  function bootApproval() {
    pendingBanner();
    checkApproval().then(function () { pendingBanner(); });
    document.addEventListener('gmt:approval', pendingBanner);
    /* بعض الصفحات تعيد بناء جسمها بعد التحميل فتمحو الشريط — نُعيده إن غاب */
    setInterval(pendingBanner, 3000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bootApproval); else bootApproval();

  /* ═══ (CRIT-F02 م٢ · موافقة المالك) كلمة السرّ مرّة وحدة ⇒ دخول محميّ للموظّف ═══
     بنفس الصفحة، بلا خروج من الحساب · «بعدين» بتأجّل ٤ ساعات · ما بيوقف أيّ شغل. الدخول المنتهي بيتجدّد بنفس النافذة. */
  var ASK_LATER = 'gmt_sess_later_v1';
  function askSession(force) {
    var s = session(); if (!s || !s.id || document.getElementById('gmt-sess-ask')) return false;
    if (!force) { try { if (Date.now() - (+localStorage.getItem(ASK_LATER) || 0) < 4 * 3600e3) return false; } catch (_) {} }
    var o = document.createElement('div'); o.id = 'gmt-sess-ask'; o.dir = 'rtl'; o.setAttribute('data-gmt-modal', '');
    var css = 'z-index:9700;background:rgba(15,23,42,.55);display:flex;align-items:center;justify-content:center;padding:16px;box-sizing:border-box';
    if (global.GMTUI && GMTUI.cover) GMTUI.cover(o, css); else return false;
    o.innerHTML = '<form style="background:#fff;border-radius:18px;padding:20px;max-width:380px;width:100%;box-sizing:border-box;font-family:inherit"><div style="font-weight:900;font-size:18px;margin-bottom:6px">🔐 كلمة سرّك مرّة وحدة</div>' +
      '<div style="font-size:14px;line-height:1.7;color:#475569;margin-bottom:12px">أهلاً <b data-n></b>. اكتب كلمة سرّ حسابك لنحمي بيانات الشغل على هالجهاز. ما رح نسألك مرّة تانية لثلاث أشهر.</div>' +
      '<input type="password" data-pw autocomplete="current-password" class="u-field" placeholder="كلمة السرّ" style="width:100%;box-sizing:border-box;font-size:16px;min-height:46px">' +
      '<div data-er role="alert" style="color:#b91c1c;font-size:13px;font-weight:700;min-height:22px;padding:6px 2px"></div>' +
      '<button type="submit" data-ok class="u-btn u-btn--primary" style="width:100%">تأكيد</button><button type="button" data-later class="u-btn u-btn--second" style="width:100%;margin-top:8px">بعدين</button>' +
      '<div style="font-size:12px;color:#64748b;margin-top:10px">نسيتها؟ اطلب من الإدارة كلمة جديدة.</div></form>';
    o.querySelector('[data-n]').textContent = s.display_name || s.username || '';
    var pw = o.querySelector('[data-pw]'), er = o.querySelector('[data-er]'), ok = o.querySelector('[data-ok]');
    function later() { try { localStorage.setItem(ASK_LATER, String(Date.now())); } catch (_) {} o.remove(); }
    o._gmtClose = later; o.querySelector('[data-later]').onclick = later;
    o.querySelector('form').onsubmit = async function (e) {
      e.preventDefault(); if (ok.disabled) return; if (!pw.value) { er.textContent = 'اكتب كلمة السرّ'; return; }
      ok.disabled = true; ok.textContent = '⏳ لحظة…'; er.textContent = '';
      try {
        if (!await GMTPw.check({ id: s.id }, pw.value)) er.textContent = 'كلمة السرّ غلط';
        else if (global.GMTAccount.needsServerSession()) er.textContent = 'ما زبط هلّق — جرّب بعد شوي';
        else { try { localStorage.removeItem(ASK_LATER); var n = document.getElementById('sess-note'); if (n) n.remove(); } catch (_) {} o.remove(); if (global.GMTUI && GMTUI.toast) GMTUI.toast('✅ تمام، حسابك صار محميّ', 'ok'); return; }
      } catch (x) { er.textContent = 'النت ضعيف — جرّب مرّة تانية'; }
      ok.disabled = false; ok.textContent = 'تأكيد';
    };
    document.body.appendChild(o); setTimeout(function () { try { pw.focus(); } catch (_) {} }, 60);
    return true;
  }
  async function sessBoot() {
    try {
      if (global.top !== global.self || publicPage() || /[?&]training=1/.test(location.search)) return;
      if (/^(localhost|127\.)/.test(location.hostname) && !global.GMT_SESS_ASK) return;   /* الفحوص الآليّة */
      if (!/^(home|index|pos|orders|inventory|purchase|sales_log)\.html$/.test(currentFile())) return;
      var s = session(); if (!s || !s.id || isAdmin()) return;
      if (!global.GMTAccount.needsServerSession()) {   /* معه دخول ⇒ مرّة باليوم منتأكّد إنّه لسّا شغّال */
        var k = 'gmt_sess_chk_v1', d = new Date().toISOString().slice(0, 10) + s.id; if (localStorage.getItem(k) === d) return;
        var good = await rest('POST', '/rest/v1/rpc/gmt_session_ok', {}); if (good === true) { localStorage.setItem(k, d); return; }
        if (good !== false) return; sessTokSet(s.id, null);
      }
      (function wait(n) {   /* ما منقاطع نافذة مفتوحة ولا بيعة عم تنكتب */
        var a = document.activeElement, busy = [].some.call(document.querySelectorAll('[data-gmt-modal],#gmt-intro,#gmt-scan-ui'), function (x) { return x.getClientRects().length > 0; }) || (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && a.value);
        if (!busy) { askSession(false); return; } if (n < 40) setTimeout(function () { wait(n + 1); }, 5000);
      })(0);
    } catch (_) {}
  }
  global.addEventListener('load', function () { setTimeout(sessBoot, 3500); });

  /* (١١ ت١) سجل العمليات: يُحمَّل على كل صفحةٍ داخليّة (ما عدا أدوات الفحص — تُنشئ بياناتٍ تجريبيّةً وتحذفها) */
  function loadOpLog() {
    try {
      if (global.GMTOpLog || publicPage() || global.GMT_NO_OPLOG) return;
      if (/^(check|checks|central_inspector|guard_bots|guard_bots_19|test_board|system_tools)\.html$/.test(currentFile())) return;
      if (document.querySelector('script[src^="gmt-oplog.js"]')) return;
      var s = document.createElement('script'); s.src = 'gmt-oplog.js?v=20261215b2469'; s.defer = true;
      (document.head || document.documentElement).appendChild(s);
    } catch (_) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', loadOpLog); else loadOpLog();

  /* (١٨ ت١ · وثيقة الطلبات ٩) «المستخدم العادي أوّل ما يفتح التطبيق ⇒ تفتح له نقطته مباشرة»:
     علامةُ «هذا التبويب فُتح» تضعها كلُّ صفحةٍ داخليّةٍ غير الرئيسيّة، فيعرف home.html أنّ الدخول إليه الآن تنقّلٌ داخليّ
     (زرّ «الرئيسية» من نقطة البيع مثلاً) لا فتحُ تطبيقٍ جديد — فلا يرتدّ المستخدم إلى نقطته كلّما أراد الرئيسيّة. */
  try { if (!/^(home|index)\.html$/i.test(currentFile())) sessionStorage.setItem('gmt_tab_seen', '1'); } catch (_) {}

  global.GMTPerm = { needsLogin: needsLogin, returnTo: returnTo, can: can, adminOnly: adminOnly, guard: guard, unlock: unlock, file: currentFile, tabGrants: tabGrants };
  if (!global.GMT_NO_GUARD) guard();

  /* ═══ (HOME-F06 · المالك seq 2683/2727) قفل الشاشة برمز — الإقلاع والعدّاد هون، والشاشات بـgmt-pin.js (بتنزل لمّا تنلزم بس) ═══
     قفل واحد للتطبيق: بالصفحة الأمّ، والطبقات (iframe) بتقول «لسّا عم نشتغل» وبتسجّل اللمس. ما بيقفل بنصّ بيعة أو نافذة مفتوحة،
     إلا إذا انترك أربع أضعاف المدّة. القفل بيغطّي الشاشة ⇐ ولا شي بيضيع. */
  (function () {
    var LS = 'gmt_pin_v1', AT = 'gmt_pin_at', OK = 'gmt_pin_ok', GRACE = 30000, de = document.documentElement, off = false, lib = null, sat = 0, lastTouch = 0;
    function pub() { return publicPage() || !!global.GMT_PUBLIC || /(^|\/)(store|site|search|track_order|guarantee|hiring)\.html$/i.test(location.pathname) || /[?&]training=1/.test(location.search); }
    function all() { try { return JSON.parse(localStorage.getItem(LS) || '{}') || {}; } catch (_) { return {}; } }
    function sid() { var s = session(); return s && s.id != null ? s.id : ''; }
    function admName() { try { return sessionStorage.getItem('gmt_admin_mode') === '1' ? (sessionStorage.getItem('gmt_admin_name') || 'الإدارة') : ''; } catch (_) { return ''; } }
    function who() { var a = admName(); return a ? 'a:' + a : sid() !== '' ? 'u:' + sid() : ''; }
    function get() { var e = all()[who()]; return e && e.hash ? e : null; }
    function put(e) { var A = all(); if (e) A[who()] = e; else delete A[who()]; lsSet(LS, JSON.stringify(A)); }
    function take(r) { var e = get(); if (!r || !r.set) { if (e) put(null); return; } if (!e || e.hash !== r.hash) put({ salt: r.salt, hash: r.hash, bio: e && e.bio, how: e && e.how, day: e && e.day, done: e && e.done }); }
    /* (HOME-F11 · المالك seq 2774 «كل ما طلع يقفل، ولا مرة واحدة يبصم في النهار، ولا بس اذا سكر التطبيق، واذا طلع منه وحافه بالخلفيه») لكلّ حساب على كلّ جهاز */
    function how(v) { var e = get(); if (v && e) { e.how = v; if (ok()) e.day = today(); put(e); } var h = e && e.how; return h === 'day' || h === 'idle' || h === 'leave' ? h : 'screen'; }   /* (seq 2881 «فقط إذا أقفل شاشة الهاتف أو الجهاز … ساويه تلقائياً على كلّ الأجهزة») الأساس = قفل شاشة الجهاز. «out» القديمة كانت الأساس ⇐ بتصير screen؛ اللي بدّه كلّ طلعة بيختار leave */
    function done() { var e = get(); if (e && !e.done) { e.done = 1; put(e); } }
    function today() { return new Date(Date.now() + 108e5).toISOString().slice(0, 10); }   /* يوم دمشق */
    function away(v) { try { if (v === undefined) return +sessionStorage.getItem('gmt_pin_away') || 0; if (v) sessionStorage.setItem('gmt_pin_away', String(v)); else sessionStorage.removeItem('gmt_pin_away'); } catch (_) {} return 0; }
    function idle(v) { if (v) lsSet('gmt_pin_idle', String(v)); return +lsGet('gmt_pin_idle', '15') || 15; }
    function touch(force) { var n = Date.now(); if (!force && n - lastTouch < 4000) return; if (global.top === global.self && de.classList.contains('gmt-pin-on')) return; lastTouch = n; lsSet(AT, String(n)); }
    function ok() { try { return sessionStorage.getItem(OK) === who(); } catch (_) { return true; } }
    function opened() { try { sessionStorage.setItem(OK, who()); } catch (_) {} away(0); var e = get(); if (e && e.day !== today()) { e.day = today(); put(e); } touch(true); if (scr) scr.start(); }
    /* (POS-F56 · المالك seq 3006 «ممكن يلغي البصمه ممكن يلغي كلمه السر») موظّف نقطة البيع بيقدر يشيل القفل عن هالجهاز ويرجّعه وقت ما بدّه. لحساب واحد على جهاز واحد، ومو للأدمن */
    var NL = 'gmt_pin_nolock';
    function noLock(v) { if (admName() || !who()) return false; var L; try { L = JSON.parse(lsGet(NL, '{}')) || {}; } catch (_) { L = {}; } if (v !== undefined) { if (v) L[who()] = 1; else delete L[who()]; lsSet(NL, JSON.stringify(L)); } return !!L[who()]; }
    function need() { return !off && !pub() && !!get() && !noLock(); }
    /* (seq 2894 «خطأ حرج: GMT_LOGIN · gmt_pin_mine») سؤال «شو رمزي؟» بالخلفية ودخول الجهاز انتهت مدّته ⇐ مو عطل: منشيل الدخول المنتهي بس،
       والأدمن بيتجدّد لحاله (renewSession) والموظّف بتطلعله «كلمة سرّك مرّة وحدة». القفل بيضلّ شغّال برمز الجهاز. وفشله بينعاد لحاله ⇐ برّا إنذار «حرج» */
    function tokNow() { try { return admName() ? sessionStorage.getItem('gmt_adm_sess') || '' : (JSON.parse(lsGet('gmt_sess_tok_v1', '{}')) || {})[sid()] || ''; } catch (_) { return ''; } }
    function dead(t) { try { if (!t || tokNow() !== t) return; if (admName()) sessionStorage.removeItem('gmt_adm_sess'); else sessTokSet(sid(), null); } catch (_) {} }   /* تجدّد بين السؤال والجواب ⇐ ما منلمسه */
    async function rpc(fn, b) { var ch = fn !== 'gmt_pin_mine', tk = ch ? '' : tokNow(); if (ch) mq = null; try { return await rest('POST', '/rest/v1/rpc/' + fn, b || {}, null, !ch); } catch (e) { if (/لا اتصال/.test(e.message)) e.net = 1; if (!ch && /GMT_LOGIN/.test(e.message)) dead(tk); throw e; } finally { if (ch) mq = null; } }   /* انحفظ رمز جديد ⇐ الجواب القديم ما عاد يصلح */
    function login(then) { if (admName() || !global.GMTAccount.askSession()) return false; var n = 0, t = setInterval(function () { if (document.getElementById('gmt-sess-ask') && n++ < 600) return; clearInterval(t); if (!global.GMTAccount.needsServerSession()) then(); }, 500); return true; }
    function hasTok() { try { return admName() ? !!sessionStorage.getItem('gmt_adm_sess') : !!(JSON.parse(lsGet('gmt_sess_tok_v1', '{}')) || {})[sid()]; } catch (_) { return false; } }
    var mq;   /* القفل والصفحة بيسألوا سوا ⇐ سؤال واحد بيتشاركوه ثانيتين ونصّ */
    function mine(w) { if (mq && mq.w === w && Date.now() - mq.t < 2500) return mq.p; var m = mq = { w: w, t: Date.now(), p: rpc('gmt_pin_mine') }; m.p.catch(function () { if (mq === m) mq = null; }); return m.p; }
    async function sync(force) {   /* انشال أو تغيّر من الأدمن أو من جهاز تاني — مرّة بالساعة */
      if (!who() || !hasTok() || pub() || (!force && Date.now() - sat < 36e5)) return; sat = Date.now(); var w = who(), r = await mine(w); if (who() !== w) return; var had = !!get(); take(r); if (r.set && !had) opened(); if (noLock()) return; if (!r.set && global.GMTPin) global.GMTPin.cleared();
      if (!ready()) ask(0);
    }
    /* (HOME-F11 · seq 2774/2778 «يطلب من كل الحسابات … والجديدة بعد انشاء الحساب وموافقته») كلّ حساب بيجهّز قفله على كلّ جهاز؛ المعلّق بينطر الموافقة. بينطلب لمّا تفضى الشاشة، مو بنصّ بيعة. */
    function ready() { var e = get(); return !who() || noLock() || (!admName() && isPending()) || !!(e && e.done); }
    var asking = 0;
    function ask(n) { clearTimeout(asking); if (ready() || pub()) return; if (document.readyState !== 'complete' || document.visibilityState !== 'visible' || de.classList.contains('gmt-pin-on') || busy()) { if (n < 360) asking = setTimeout(function () { ask(n + 1); }, n < 5 ? 3000 : 10000); return; } load().then(function (P) { if (!ready() && !busy()) P.settings({ must: true }); }).catch(function () {}); }
    document.addEventListener('gmt:approval', function (e) { if (global.top === global.self && e.detail && !e.detail.pending) setTimeout(function () { sync(true).catch(function () {}); }, 1500); });
    function load() { return lib || (lib = new Promise(function (y, no) { var s = document.createElement('script'); s.src = 'gmt-pin.js?v=20261215b2024'; s.onload = function () { y(global.GMTPin); }; s.onerror = function () { lib = null; s.remove(); no(new Error('النت مقطوع')); }; (document.head || de).appendChild(s); })); }
    /* شغل ناقص بهالصفحة أو بطبقة جوّاها؟ */
    function busy() {
      try {
        /* global cart */
        if (typeof cart !== 'undefined' && cart && Object.keys(cart).length) return true;
        var a = document.activeElement; if (a && /^(INPUT|TEXTAREA)$/.test(a.tagName) && a.value && !/^(checkbox|radio|button)$/.test(a.type)) return true;
        if ([].some.call(document.querySelectorAll('[data-gmt-modal],[role="dialog"][aria-modal="true"],.drw'), function (x) { return x.id !== 'gmt-lb' && x.id !== 'gmt-pin-lock' && x.getClientRects().length > 0 && getComputedStyle(x).visibility !== 'hidden'; })) return true;
        return [].some.call(document.querySelectorAll('iframe'), function (f) { try { return !!(f.contentWindow.GMTPinCore && f.contentWindow.GMTPinCore.busy()); } catch (_) { return false; } });
      } catch (_) { return false; }
    }
    function cover() {
      if (!document.getElementById('gmt-pin-css')) { var st = document.createElement('style'); st.id = 'gmt-pin-css'; st.textContent = 'html.gmt-pin-on{background:#fff}html.gmt-pin-on body{visibility:hidden!important}html.gmt-pin-on iframe{visibility:hidden!important}html.gmt-pin-on:not(.gmt-pin-ask) #gmt-lock-cine,html.gmt-pin-on:not(.gmt-pin-ask) #gmt-intro,html.gmt-pin-on:not(.gmt-pin-ask) #gmt-first-splash[data-boot]{visibility:visible!important;z-index:2147483640!important}'; (document.head || de).appendChild(st); }
      de.classList.add('gmt-pin-on');
    }
    /* (HOME-F17 · المالك seq 2899 «الانترو والبصمة فقط عندما يقفل شاشة الهاتف») الإنترو بيطلع مع القفل بس، والبصمة فوقه. الشاشة مطفية ⇐ منستنّى لتنفتح حتى ينشاف من أوّله */
    function cine() {
      if (document.querySelector('#gmt-lock-cine,#gmt-intro,#gmt-first-splash[data-boot]') || !global.GMTCine) return;
      var h = document.createElement('div'); h.id = 'gmt-lock-cine'; h.style.cssText = 'position:fixed;top:0;left:0;right:0;bottom:0;z-index:2147483640;background:#000'; document.body.appendChild(h);
      h.addEventListener('pointerdown', function () { h._end(); }); h._t0 = Date.now(); h._end = function () { if (!h.isConnected) return; h.remove(); if (h._c) h._c.stop(); };
      try { h._c = global.GMTCine.play(h, { sound: true, onEnd: function () { h._end(); } }); } catch (_) {} if (!h._c) h._end();
    }
    function seenGo(go) { if (document.visibilityState === 'visible') { cine(); go(); return; } load().catch(function () {}); document.addEventListener('visibilitychange', function f() { if (document.visibilityState !== 'visible') return; document.removeEventListener('visibilitychange', f); if (de.classList.contains('gmt-pin-on')) { cine(); go(); } }); }
    function lockNow() {
      if (!need()) return; try { sessionStorage.removeItem(OK); } catch (_) {} away(0); var e0 = get(); if (e0.day) { delete e0.day; put(e0); } lsSet(AT, '0'); cover();
      var go = function () { load().then(function (P) { P.lock(); }).catch(function () { var h = document.getElementById('gmt-lock-cine'); if (h) h._end(); de.classList.remove('gmt-pin-on'); }); };   /* ملفّ القفل ما نزل بنوب ⇐ الشغل ما بيوقف */
      if (document.body && global.GMTUI && global.GMTUI.cover) seenGo(go); else document.addEventListener('DOMContentLoaded', function () { seenGo(go); });
    }
    /* (seq 2847 «لما عم سكر التطبيق ما عم يرجع يطلب تحقق») هالصفحة انفتحت من جوّا التطبيق (رابط أو نافذة منه)؟ index.html بيحوّل للرئيسية ⇐ هاد فتح من برّا */
    var boot = true, seen = 0;
    /* (seq 2881) شاشة الجهاز انقفلت؟ المتصفّحات اللي بتقولها (كروم/إيدج) بإذن مرّة وحدة ⇐ منها حصراً، بعد ما تثبت مرّة على هالجهاز (gmt_pin_scr).
       الآيفون/الآيباد وغيرها ما بتقولها للمواقع ⇐ غياب أكتر من دقيقة بينحسب قفل، والطلعة القصيرة لا */
    var scr = { on: false, hit: false,
      state: async function () { if (!('IdleDetector' in global)) return 'none'; try { return (await navigator.permissions.query({ name: 'idle-detection' })).state; } catch (_) { return 'none'; } },
      start: async function () {
        if (scr.on || scr.busy || global.top !== global.self || !get() || how() !== 'screen') return; scr.busy = true;
        try {
          if (await scr.state() === 'granted') {
            var d = new global.IdleDetector(); d.addEventListener('change', function () { if (d.screenState !== 'locked') return; lsSet('gmt_pin_scr', '1'); if (how() !== 'screen' || !need() || !ok()) return; scr.hit = false; lockNow(); });
            await d.start({ threshold: 60000 }); scr.on = true;
          }
        } catch (_) { /* ما اشتغل ⇐ قاعدة الدقيقة */ } scr.busy = false;
      },
      allow: async function () { try { if (await global.IdleDetector.requestPermission() === 'granted') { await scr.start(); return true; } } catch (_) {} return false; } };
    function inApp() { try { var u = new URL(document.referrer); return u.origin === location.origin && !/(\/|\/index\.html)$/i.test(u.pathname); } catch (_) { return false; } }
    function reloaded() { try { return performance.getEntriesByType('navigation')[0].type === 'reload'; } catch (_) { return false; } }
    function tick() {
      var fresh = boot; boot = false;
      if (de.classList.contains('gmt-pin-on')) { if (Date.now() - sat > 60000) sync(true).catch(function () {}); return; }   /* مقفول: الإدارة شالت الرمز ⇐ بيفتح خلال دقيقة */
      if (!need()) return;
      var q = Date.now() - (+lsGet(AT, '0') || 0), h = how(), o = ok(), a = away(), lim = idle() * 60000;
      if (h === 'day') { if (get().day !== today()) { if (o ? q > 60000 && !busy() : q > 8000) lockNow(); else if (!o) opened(); } else if (!o) opened(); return; }
      /* انفتح من جديد: جلسة جديدة من برّا، أو الموبايل رجّع نفس الجلسة بعد ما تسكّر وهو بالخلفية ⇐ بيطلب، مهما كان سريع.
         الموبايل فضّى الذاكرة لحاله (wasDiscarded) أو تحديث صفحة ⇐ مو تسكير */
      var near = h === 'screen' && q >= 0 && q <= 60000;   /* (HOME-F17 · seq 2899 «فقط عندما يقفل شاشة الهاتف») سكّر التطبيق ورجع خلال دقيقة ⇐ ما انقفلت الشاشة ⇐ بلا بصمة. انسكّر وهو مقفول ⇐ AT=0 ⇐ بيضلّ يطلب */
      if (fresh && !near && !reloaded() && (o ? h !== 'screen' && a && !document.wasDiscarded && !(inApp() && Date.now() - a < 3000) : !inApp())) { lockNow(); return; }
      if (!o) { if (!near && q > (h === 'idle' ? GRACE : 8000)) lockNow(); else opened(); return; }   /* نافذة جديدة من نفس التطبيق ⇐ ما بيسأل */
      if (h === 'screen') {
        var slept = seen && Date.now() - seen > 90000; seen = document.visibilityState === 'visible' ? Date.now() : 0;   /* الصفحة ظاهرة والعدّاد وقف ⇐ الجهاز نام */
        if (!seen) return; if (a) { q = Date.now() - Math.max(a, +lsGet(AT, '0') || 0); away(0); }
        if (scr.hit || slept || (a && q > 60000 && (document.wasDiscarded || !scr.on || lsGet('gmt_pin_scr', '') !== '1'))) { scr.hit = false; lockNow(); }
        return;
      }
      if (h === 'leave') { if (document.visibilityState !== 'visible') return; if (a) { q = Date.now() - Math.max(a, +lsGet(AT, '0') || 0); away(0); if (q > 3000 && (q > 20000 || !busy())) lockNow(); }   /* القفل بيغطّي الشاشة وما بيضيّع شي ⇐ نافذة مفتوحة بتعطيك ٢٠ ثانية بس (كاميرا · اختيار صورة) */ return; }
      if (a && document.visibilityState === 'visible') away(0);
      if (h === 'idle' && q > lim && (!busy() || q > lim * 4)) lockNow();
    }
    global.GMTPinCore = { who: who, id: function () { return admName() ? '' : sid(); }, name: function () { var s = session() || {}; return admName() || s.display_name || s.username || ''; }, get: get, put: put, take: take, idle: idle, how: how, noLock: noLock, canNoLock: function () { return !admName() && !!who(); }, done: done, opened: opened, rpc: rpc, login: login, sync: sync, busy: busy, lockNow: lockNow, tick: tick, scr: scr, stop: function () { off = true; } };
    ['pointerdown', 'touchstart', 'keydown', 'wheel'].forEach(function (n) { global.addEventListener(n, function () { touch(); }, { passive: true, capture: true }); });
    global.GMTPinGo = function () {
      try { if (global.top !== global.self && global.top.GMTPinGo) return global.top.GMTPinGo(); } catch (_) {}
      if (!who()) return; return load().then(function (P) { P.settings(); }).catch(function (e) { try { GMTUI.toast('ما فتح: ' + e.message, 'err'); } catch (_) {} });
    };
    if (global.top !== global.self) return;
    /* (HOME-F10 · المالك seq 2753 «شخص لما بيسجل دخول او بينشأ حساب في اي جهاز … رمز … هو فقط يفتح التطبيق حتى للأدمن») بعد كلّ دخول جديد: مرّة وحدة،
       أوّل ما تفضى الشاشة. الحساب إله رمز من جهاز تاني ⇐ منعرض بصمة/وجه هالجهاز بس. */
    var ft = setInterval(function () {
      var f = ''; try { f = sessionStorage.getItem('gmt_pin_fresh'); } catch (_) {} if (!f) { if (performance.now() > 6e5) clearInterval(ft); return; }
      if (!who() || !hasTok() || pub() || document.readyState !== 'complete' || document.visibilityState !== 'visible' || de.classList.contains('gmt-pin-on') || busy()) return;
      try { sessionStorage.removeItem('gmt_pin_fresh'); } catch (_) {}
      sync(true).catch(function () {});   /* (HOME-F11) وهو بيطلب التجهيز إذا لسّا */
    }, 3000);
    tick(); setInterval(tick, 20000); scr.start();
    /* طلع من التطبيق فعلاً؟ التنقّل بين الصفحات (pagehide) مو طلعة */
    var going = false;
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') tick(); else if (!going && need() && ok() && !de.classList.contains('gmt-pin-on')) away(Date.now()); });
    global.addEventListener('pagehide', function () { going = true; if (document.visibilityState === 'visible') away(0); });   /* كان مخفي قبلها ⇐ هاد تسكير مو تنقّل */
    ['focus', 'resume'].forEach(function (n) { (n === 'resume' ? document : global).addEventListener(n, function () { if (document.visibilityState === 'visible' && away()) tick(); }); });   /* موبايلات ما بتبعت visibilitychange لمّا ترجع */
    global.addEventListener('pageshow', function (e) { going = false; if (e.persisted) tick(); });
    global.addEventListener('load', function () { tick(); setTimeout(function () { sync().catch(function () {}); }, 5000); setInterval(function () { sync().catch(function () {}); }, 6e5); });
  })();
})(window);
