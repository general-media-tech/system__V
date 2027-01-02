/* ═══════════════════════════════════════════════════════════════════════════
   gmt-notify.js — لوحةُ الإشعارات المركزية
   أُنشئ: 2026-10-03 · طلبك ٩١

   طلبُك: «لوحة إشعاراتٍ مركزية لكل حدثٍ في أي ملفّ».

   المشكلة التي يحلّها: الأحداث المهمّة تحدث في عشر أدواتٍ مستقلّة ثمّ
   **تذوب**. فاتورةُ نقلٍ وصلت ولم تُؤكَّد · طلبٌ شُحن ولم يُبلَّغ زبونه ·
   عرضٌ انتهت مدّته والسعر ما زال مخفّضاً · أوردرٌ من المتجر لم يُفوتر ·
   منتجٌ بلا قسمٍ في المتجر. كلُّ واحدٍ منها يظهر — إن ظهر — داخل أداته
   وحدها، فمن لا يفتح تلك الأداة اليوم لا يعرف.

   التصميم — وهذا هو الجزء المهمّ:
     • **لا جدولَ جديد ولا SQL.** أنت لم تُشغّل أيّ SQL، فلوحةٌ تعتمد على
       جدول إشعاراتٍ في القاعدة كانت ستُولَد ميتة. فاللوحة **تستنتج** من
       البيانات الموجودة أصلاً: تسأل القاعدة أسئلةً محدّدةً جاهزة.
     • **لا تخترع رقماً.** كلُّ بندٍ يحمل عددَه الحقيقيّ من القاعدة، وإن
       تعذّرت القراءة قال «تعذّرت القراءة» ولم يقل «صفر» — الصفرُ الكاذب
       أسوأ من الاعتراف، لأنّه يُطمئنك بالخطأ.
     • **كلُّ بندٍ له زرٌّ يفتح مكانه** — لا إشعارٌ بلا طريقٍ إلى الحلّ.
     • الأعمدةُ التي قد لا توجد (مثل علامات التبليغ من SQL ٣٤) تُقرأ
       **بتدرّج**: إن رفضت القاعدة السؤال سقط ذلك البند وحده ولا تسقط اللوحة.

   تُستعمل: `GMTNotify.open()` أو الزرّ الذي يُحقن في الشريط العلوي.
   ═══════════════════════════════════════════════════════════════════════════ */
(function (global) {
  'use strict';
  if (global.GMTNotify) return;

  var Z = 2147482500;
  var LAST_SEEN_KEY = 'gmt_notify_seen_at';

  function db() {
    try {
      if (global.GMT_DB && global.GMT_DB.MAIN) return global.GMT_DB.MAIN;
      if (global.GMT_CONFIG) return { url: global.GMT_CONFIG.SUPABASE_URL, key: global.GMT_CONFIG.SUPABASE_ANON_KEY };
    } catch (e) {}
    return null;
  }

  /* سؤالٌ واحد للقاعدة يُرجع العدد فقط (Prefer: count=exact · بلا تنزيل صفوف) */
  /* (LNS-F54) كم جهاز بالمحلّات (الموظّف: محلّه) ما إله رقم مسجّل: رصيد الأجهزة ناقص أرقامها الموجودة */
  async function noSerial() {
    var d = db(); if (!d) return { err: 'لا مفاتيح قاعدة في هذه الصفحة' }; var H = { headers: { apikey: d.key, Authorization: 'Bearer ' + d.key } };
    var get = async function (q) { var r = await fetch(d.url + '/rest/v1/' + q, H); if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }, mine = '';
    try {
      if (!isAdmin()) { try { mine = (JSON.parse(localStorage.getItem('gmt_session') || '{}') || {}).branch_key || ''; } catch (_) {} if (!mine) return { n: 0 }; }
      var B = (await get('inv_columns?select=key_name&is_branch=eq.true')).map(function (b) { return b.key_name; }).filter(function (k) { return /^[a-z_][a-z0-9_]*$/.test(k) && k !== 'germany' && k !== 'china' && (!mine || k === mine); }); if (!B.length) return { n: 0 };
      var R = await Promise.all([get('products?select=id,' + B.join(',') + '&or=(' + encodeURIComponent('serial_req.in.(serial,imei,both),category.like.الكاميرات*,category.like.الدرونات › درونات*') + ')&limit=1000'), get('gmt_serials?select=product_id,branch_key&status=in.(in_stock,returned)&limit=1000')]), by = {}, n = 0;
      R[1].forEach(function (s) { var k = s.product_id + '|' + s.branch_key; by[k] = (by[k] || 0) + 1; });
      R[0].forEach(function (p) { B.forEach(function (b) { n += Math.max(0, (Number(p[b]) || 0) - (by[p.id + '|' + b] || 0)); }); });
      return { n: n };
    } catch (e) { return { err: e.message }; }
  }
  async function countOf(table, query) {
    var d = db();
    if (!d) return { err: 'لا مفاتيح قاعدة في هذه الصفحة' };
    var url = d.url + '/rest/v1/' + table + '?select=id&limit=1' + (query ? '&' + query : '');
    try {
      var r = await fetch(url, {
        headers: {
          apikey: d.key, Authorization: 'Bearer ' + d.key,
          Prefer: 'count=exact', Range: '0-0'
        }
      });
      /* ⚠️ `res.ok` قبل أي قراءةٍ للجسم — قاعدةٌ مُسجَّلة عندنا: جسمُ الخطأ
         المقروءُ كنتيجةٍ يقول «لا يوجد» وهو في الحقيقة «لم نسأل بنجاح». */
      if (!r.ok) {
        var t = await r.text().catch(function () { return ''; });
        return { err: 'HTTP ' + r.status + (t ? ' · ' + t.slice(0, 90) : '') };
      }
      var cr = r.headers.get('content-range') || '';
      var n = parseInt(String(cr).split('/')[1], 10);
      if (isFinite(n)) return { n: n };
      var rows = await r.json().catch(function () { return []; });
      return { n: Array.isArray(rows) ? rows.length : 0 };
    } catch (e) {
      return { err: (e && e.message) || 'تعذّر الاتصال' };
    }
  }

  /* 🐞 (NOTIF-F07) يوم دمشق + n: كان يوم UTC/الجهاز ⇒ لحدّ ٣ الصبح دين استحقّ اليوم ما بيبيّن */
  function damDay(n) { return new Date(Date.now() + 3 * 36e5 + n * 864e5).toISOString().slice(0, 10); }

  /* ── البنود: كلٌّ يعرف سؤالَه ووجهتَه ومعنى عددِه ─────────────────────── */
  var ITEMS = [
    {
      id: 'transfers_unconfirmed',
      admin: true,
      title: 'فواتير نقلٍ بانتظار تأكيد الاستلام',
      why: 'بضاعةٌ خرجت من فرعٍ ولم يُقِرّ الفرعُ الآخر باستلامها — فرقُ الجرد يبقى معلّقاً.',
      go: { label: 'فواتير النقل', href: 'inventory.html' },
      run: function () { return countOf('branch_stock_transfers', 'status=neq.received'); },
      tone: 'warn'
    },
    {
      id: 'orders_shipped_no_tracking',
      title: 'طلباتٌ شُحنت بلا رقم تتبّع',
      why: 'الزبون لا يستطيع تتبّع شحنته، ولا نحن.',
      go: { label: 'الأوردرات', href: 'orders.html' },
      run: function () { return countOf('gmt_orders', 'status=eq.shipped&or=(tracking_number.is.null,tracking_number.eq.)'); },
      tone: 'warn'
    },
    {
      id: 'orders_pending',
      title: 'طلباتٌ بانتظار التجهيز',
      why: 'أوردراتٌ لم تُجهَّز بعد.',
      go: { label: 'الأوردرات', href: 'orders.html' },
      run: function () { return countOf('gmt_orders', 'status=eq.pending&frozen_at=is.null'); },   /* (TASK-0316) المجمَّد لا يُحسب «بانتظار التجهيز» */
      tone: 'info'
    },
    {
      id: 'orders_frozen',
      title: '❄️ أوردراتٌ مجمَّدة بانتظار الدفعة',
      why: 'أوردراتٌ جُمِّدت (دفعة لم تصل أو بياناتٌ تحتاج مراجعة) — لا تُجهَّز ولا تُشحن حتى فكّ التجميد.',
      go: { label: 'الأوردرات', href: 'orders.html' },
      run: function () { return countOf('gmt_orders', 'frozen_at=not.is.null&status=in.(pending,prepared)'); },
      tone: 'info'
    },
    {
      id: 'imports_not_transferred',
      admin: true,
      title: 'فواتير استيرادٍ وصلت ولم تُرحَّل للمخزون',
      why: 'بضاعةٌ وصلت ولا تظهر في الجرد — فالبيعُ يرفضها وهي موجودةٌ في المستودع.',
      go: { label: 'المشتريات', href: 'purchase.html' },
      /* (seq B1043 · نفس نمط الفاحص العميق) كان يعدّ ٥٦: ٥٤ **شراء فوري** (لا ترحيل له — ينزل على الفرع مباشرةً) + ٢ قديمتان (٢٠٢٥ «للربط فقط»
         قبل بدء دفتر الاستلام ٢٠٢٦-٠٨-١٨) ⇒ تنبيهٌ كاذب دائم. الآن: فواتير الاستيراد بعد بدء الدفتر فقط */
      run: function () { return countOf('import_log', 'status=eq.arrived&transferred=is.false&inv_type=neq.instant&arrived_at=gte.2026-08-18'); },
      tone: 'warn'
    },
    {
      id: 'po_ships_overdue',
      admin: true,
      title: 'شحنات مشتريات متأخّرة عن موعد وصولها',
      why: 'شحنة فات موعد وصولها المتوقّع وما انعلّمت «وصلت» — تابع مع شركة الشحن أو حدّث الموعد (TASK-B0559 · A1004 P6).',
      go: { label: 'المشتريات ⇐ 🚢 الشحنات', href: 'purchase.html?ships=1' },
      run: async function () {
        var d = db(); if (!d) return { err: 'لا مفاتيح قاعدة في هذه الصفحة' };
        var H = { apikey: d.key, Authorization: 'Bearer ' + d.key }, t = damDay(0);
        try {
          var r = await fetch(d.url + '/rest/v1/gmt_po_shipments?status=in.(booked,warehouse,loaded,transit,syria,customs)&eta=lt.' + t + '&select=id&limit=1000', { headers: H });
          if (!r.ok) return { err: 'HTTP ' + r.status };
          return { n: (await r.json()).length };
        } catch (e) { return { err: (e && e.message) || 'تعذّر الاتصال' }; }
      },
      tone: 'warn'
    },
    /* (ORD-F16 · seq B1267 «المربع اللي فوق يصير فيه اشعارات … الفواتير المشتريه وصلت بانتظار الاستلام … والمرتجعات») */
    {
      id: 'po_inbound_arrived',
      admin: true,   /* المشتريات (import_log) للأدمن بس — t_notify_perm */
      title: '📦 شحنات مشتريات وصلت فرع شركة الشحن — روح استلمها',
      why: 'مشترياتنا وصلت عند المفتي/سات/بابل (حسب موقعهن — الفحص كلّ ١٥ د) ولسّا ما استلمناها — بعد الاستلام «📦 استلمتها» بتدخل المخزون.',
      go: { label: 'الأوردرات ⇐ 📥 لازم نستلم ⇐ وصلت', href: 'orders.html?tab=inbound&in=po&stage=arr' },
      run: function () { return countOf('import_log', 'status=eq.transit&inv_type=eq.instant&carrier_live->>cls=in.(branch,got)'); },
      tone: 'warn'
    },
    /* (ORD-F24 · seq B1274 «كمل» — شبكة مركز الشحن: النقل الجاي اللي وصل مكتب الشركة ما كان إلو سطر) */
    {
      id: 'trf_inbound_arrived',
      title: '🔁 بضاعة نقل وصلت مكتب شركة الشحن — روح استلمها',
      why: 'فاتورة نقل بين الفروع انشحنت ووصلت مكتب الشركة بمدينة الفرع المستلِم (الفحص كلّ ١٥ د) — بعد الاستلام أكّدها من البطاقة.',
      go: { label: 'الأوردرات ⇐ 📥 لازم نستلم ⇐ نقل', href: 'orders.html?tab=inbound&in=trf&stage=arr' },
      run: async function () {
        var d = db(); if (!d) return { err: 'لا مفاتيح قاعدة في هذه الصفحة' };
        var H = { apikey: d.key, Authorization: 'Bearer ' + d.key };
        try {
          var r = await fetch(d.url + '/rest/v1/gmt_shipments?ref_type=eq.transfer&voided=is.false&carrier_live->>cls=in.(branch,got)&select=ref_id&limit=500', { headers: H });
          if (!r.ok) return { err: 'HTTP ' + r.status };
          var ids = (await r.json()).map(function (x) { return x.ref_id; }).filter(Boolean);
          if (!ids.length) return { n: 0 };
          var t = await fetch(d.url + '/rest/v1/branch_stock_transfers?status=eq.pending&id=in.(' + ids.map(encodeURIComponent).join(',') + ')&select=id&limit=500', { headers: H });
          if (!t.ok) return { err: 'HTTP ' + t.status };
          return { n: (await t.json()).length };
        } catch (e) { return { err: (e && e.message) || 'تعذّر الاتصال' }; }
      },
      tone: 'warn'
    },
    /* (ORD-F30 · seq A1373) شحنة جاية من شخص (بلا فاتورة) وصلت مكتب الشركة */
    {
      id: 'free_inbound_arrived',
      title: '📨 شحنة جاية إلك من شخص وصلت مكتب شركة الشحن — روح استلمها',
      why: 'شحنة سجّلتها من «➕ شحنة جاية إلي» (مرتجع/شي بعتلك ياه شخص) وصلت مكتب الشركة (الفحص كلّ ١٥ د) — بعد ما تستلمها اضغط «✅ استلمتها».',
      go: { label: 'الأوردرات ⇐ 📥 لازم نستلم ⇐ من أشخاص', href: 'orders.html?tab=inbound&in=in&stage=arr' },
      run: function () { return countOf('gmt_shipments', 'ref_type=eq.inbound&voided=is.false&received_at=is.null&carrier_live->>cls=in.(branch,got)'); },
      tone: 'warn'
    },
    {
      id: 'returns_at_office',
      title: '↩️ مرتجعات وصلت لمكتب الشحن — روح استلمها',
      why: 'مرتجع وصل لمكتب شركة الشحن ولسّا ما أكّدنا استلامه — بيضلّ بالمجموع لحين «✅ استلمناه».',
      go: { label: 'الأوردرات ⇐ 📥 لازم نستلم ⇐ مرتجعات', href: 'orders.html?tab=inbound&in=ret&stage=arr' },
      run: function () { return countOf('gmt_orders', 'return_info->>stage=eq.arrived&status=neq.returned'); },
      tone: 'warn'
    },
    {
      id: 'po_payments_due',
      admin: true,
      title: 'دفعات للمورّدين مستحقّة أو متأخّرة',
      why: 'فاتورة شراء باقي عليها مبلغ وموعد استحقاقه اليوم أو فات (TASK-B0545 · A1004 P1).',
      go: { label: 'المشتريات ⇐ 📒 الآجلة', href: 'purchase.html?aging=1' },
      run: async function () {
        var d = db(); if (!d) return { err: 'لا مفاتيح قاعدة في هذه الصفحة' };
        var H = { apikey: d.key, Authorization: 'Bearer ' + d.key }, t = damDay(0);
        try {
          var r = await fetch(d.url + '/rest/v1/gmt_po_payments?voided=is.false&due_at=not.is.null&select=purchase_id,due_at&limit=5000', { headers: H });
          if (!r.ok) return { err: 'HTTP ' + r.status };
          var rows = await r.json(), last = {};
          rows.forEach(function (x) { var k = String(x.purchase_id); if (!last[k] || String(x.due_at) > last[k]) last[k] = String(x.due_at).slice(0, 10); });
          var ids = Object.keys(last).filter(function (k) { return last[k] <= t; }); if (!ids.length) return { n: 0 };
          var r2 = await fetch(d.url + '/rest/v1/import_log?id=in.(' + ids.join(',') + ')&select=id,total_amount,cash_payment', { headers: H });
          if (!r2.ok) return { err: 'HTTP ' + r2.status };
          var inv = await r2.json();
          return { n: inv.filter(function (p) { return (Number(p.total_amount) || 0) - (Number(p.cash_payment) || 0) > 0.005; }).length };
        } catch (e) { return { err: (e && e.message) || 'تعذّر الاتصال' }; }
      },
      tone: 'warn'
    },
    {
      id: 'products_zero',
      title: 'منتجاتٌ نفد مخزونها كلّياً',
      why: 'تظهر للزبون في المتجر ولا يمكن تسليمُها.',
      go: { label: 'الجرد', href: 'inventory.html' },
      /* (HOME-F03 · B16/12) كان `count=eq.0` = عمود قديم مات ⇒ كلّ المنتجات (692) «نفد». الآن: المنتج اللي كلّ أعمدة المخزون المحسوبة بالمجموع (inv_columns.include_in_total) صفر/فاضية/سالبة */
      run: async function () {
        var d = db(); if (!d) return { err: 'لا مفاتيح قاعدة في هذه الصفحة' };
        try {
          var r = await fetch(d.url + '/rest/v1/inv_columns?select=key_name&include_in_total=eq.true', { headers: { apikey: d.key, Authorization: 'Bearer ' + d.key } });
          if (!r.ok) return { err: 'HTTP ' + r.status };
          var keys = (await r.json()).map(function (x) { return String(x.key_name || ''); }).filter(function (k) { return /^[A-Za-z0-9_]+$/.test(k); });
          if (!keys.length) return { err: 'لا أعمدة مخزون محسوبة' };
          return countOf('products', 'and=(' + keys.map(function (k) { return 'or(' + k + '.is.null,' + k + '.lte.0)'; }).join(',') + ')');
        } catch (e) { return { err: (e && e.message) || 'تعذّر الاتصال' }; }
      },
      tone: 'info'
    },
    {
      id: 'hiring_new',
      admin: true,
      title: 'طلباتُ توظيفٍ جديدة',
      why: 'طلبٌ وصل ولم يُراجَع.',
      go: { label: 'التوظيف', href: 'أدمن_التوظيف.html' },   /* (٨ ت) كان يفتح استمارة المتقدّم لا لوحة الإدارة */
      run: function () { return countOf('gmt_job_applications', 'status=eq.' + encodeURIComponent('جديد')); },   /* (ر) كان يسأل gmt_applications · new ⇒ 404 — الجدول الحقيقيّ وحالته من SQL 19 */
      tone: 'info'
    }
  ];

  /* (٨ ت — تدقيق المطابقة) طلبك: «لوحة الإشعارات فيها كل جديد» — كانت ستّة عدّادات. أُضيف ما يحتاج تدخّلك
     ونعرف جدوله يقيناً: طلبات المتجر الجديدة · المصاريف بانتظار الموافقة · العمولات بانتظار المراجعة ·
     الحسابات الجديدة بانتظار الموافقة. (ما لا جدول له — التقييمات والتعليقات — لا يُخترَع له عدّاد.) */
  ITEMS.push(
    {
      id: 'store_orders_new',
      title: 'طلباتٌ جديدة من المتجر الإلكتروني',
      why: 'زبونٌ طلب من المتجر وما زال الطلب بانتظار التجهيز.',
      go: { label: 'الأوردرات', href: 'orders.html' },
      run: function () { return countOf('gmt_orders', 'status=eq.pending&branch=eq.' + encodeURIComponent('المتجر الإلكتروني')); },
      tone: 'warn'
    },
    {
      /* (LNS-F54 · seq 2682 «كل الاشياء اللي لها سيريال نمبر … لازم تعملها كنقص ادخالات سيريال نمبر») */
      id: 'devices_no_serial',
      title: 'أجهزة ناقصها رقم (سيريال/IMEI)',
      why: 'كاميرات ودرونات وأجهزة موجودة بالمحل ورقمها مو مسجّل. امسح رقم كلّ وحدة.',
      get go() { return isAdmin() ? { label: 'سجلّ الأجهزة', href: 'سجل_الأجهزة.html?tab=need' } : { label: 'امسح أرقامها', href: 'pos.html?go=noserial' }; },
      run: noSerial,
      tone: 'info'
    },
    {
      id: 'expenses_pending',
      admin: true,
      title: 'مصاريف بانتظار موافقتك',
      why: 'مصروفٌ سجّلته نقطة بيع ولم يُعتمد — الصندوق لا يُخصم حتى توافق.',
      go: { label: 'أدمن نقاط البيع', href: 'admin_pos.html' },
      run: function () { return countOf('gmt_expenses', 'approved=is.false'); },
      tone: 'warn'
    },
    {
      /* (TASK-A0574 · المالك seq 972) جرد نقطة البيع لا يُنقص المخزون — ينتظر «اعتماد التسوية» أو «إرجاع للفرع» */
      id: 'stock_counts_pending',
      admin: true,
      title: 'جرود نقاط بيع بانتظار مراجعتك',
      why: 'نقطة بيع عدّت بضاعتها وأرسلت الجرد — المخزون لا يتغيّر حتى تعتمد التسوية أو تُرجعه بملاحظة.',
      go: { label: 'جرود النقاط', href: 'admin_pos.html?counts=1' },
      run: function () { return countOf('stock_counts', 'details->>status=eq.submitted'); },
      tone: 'warn'
    },
    {
      id: 'commissions_pending',
      admin: true,
      title: 'عمولاتٌ بانتظار مراجعتك',
      why: 'فواتير بيعٍ عمولتها لم تُعتمد بعد.',
      go: { label: 'أدمن نقاط البيع', href: 'admin_pos.html' },
      /* (POS-F61 · seq 3128 «ادخل فورا واوافق على الفاتوره») بيفتح على أحدث فاتورة ناطرة موافقتك، مو على الصفحة العامّة */
      run: async function () {
        var q = 'approved=is.false&paid=is.false', c = await countOf('invoice_commissions', q); if (c.err || !(c.n > 0)) return c;
        try {
          var d = db(), r = await fetch(d.url + '/rest/v1/invoice_commissions?select=invoice_id&invoice_id=not.is.null&order=created_at.desc&limit=1&' + q, { headers: { apikey: d.key, Authorization: 'Bearer ' + d.key } });
          var x = r.ok ? (await r.json())[0] : null; if (x && x.invoice_id) c.href = 'admin_pos.html?invoice=' + encodeURIComponent(x.invoice_id);
        } catch (_) {}
        return c;
      },
      tone: 'info'
    },
    {
      id: 'transfers_received_today',
      admin: true,
      title: 'فواتير نقلٍ أكّد فرعُها استلامَها اليوم',
      why: 'الفرع المستلِم أقرّ بوصول البضاعة وأُضيفت لمخزونه — للاطّلاع.',
      go: { label: 'فواتير النقل', href: 'inventory.html' },
      run: function () { var d = new Date(Date.now() - 24 * 3600 * 1000).toISOString(); return countOf('branch_stock_transfers', 'status=eq.received&received_at=gte.' + encodeURIComponent(d)); },
      tone: 'info'
    },
    {
      id: 'accounts_pending',
      admin: true,
      title: 'حساباتٌ جديدة بانتظار الموافقة',
      why: 'مستخدمٌ أنشأ حساباً ويتصفّح فقط حتى توافق.',
      go: { label: 'الأمان والمستخدمون', href: 'الأمان_والمستخدمون.html' },
      /* (٨ ج) عمود gmt_users.approved لا يوجد في قاعدتك (SQL 25 لم يُشغَّل) فكان كلُّ فحصٍ يرمي 42703 ويُسجَّل «حرجاً» —
         نتذكّر غيابه لهذه الجلسة فلا نعيد السؤال. (مفتاح user_pending_<id> يغطّي الموافقة بدونه.) */
      run: function () {
        try { if (sessionStorage.getItem('gmt_no_users_approved') === '1') return Promise.resolve({ n: 0 }); } catch (_) {}
        return Promise.resolve(countOf('gmt_users', 'approved=is.false')).then(function (res) {
          if (res && res.err && /42703|approved|does not exist/i.test(String(res.err))) { try { sessionStorage.setItem('gmt_no_users_approved', '1'); } catch (_) {} return { n: 0 }; }
          return res;
        });
      },
      tone: 'warn'
    }
  );
  /* (HOME · B1977 «بلّش شغل بالرئيسية ولوحة المالك») بطاقتان للأدمن بـ«ينتظرك الآن»: منتج دخل (شراء/شحن) وسعر بيعه ما انحدّد ⇐ ما بيتباع صح + فواتير الشراء اللي بالطريق */
  ITEMS.push(
    {
      id: 'products_unpriced',
      admin: true,
      title: 'منتجات بانتظار تسعيرك (سعر البيع صفر)',
      why: 'منتجٌ عنده كمّية أو بالطريق وسعر بيعه صفر — ما بينباع بسعرٍ صحيح لحدّ ما تحدّد الأدنى والجملة والبيع.',
      go: { label: 'المنتجات والكتالوج', href: 'المنتجات.html' },
      run: function () { return countOf('products', 'price=eq.0&or=(china.gt.0,germany.gt.0,homs.gt.0,daraa.gt.0,haleb.gt.0,kurani.gt.0,sarmada.gt.0,fakhouri.gt.0,hny_sbyl.gt.0)'); },
      tone: 'warn'
    },
    /* (STO · seq 2408 «حطهم للمراجعة داخل النظام») أسعار مقترحة ناطرة ضغطة المالك — gmt_settings.price_review */
    {
      id: 'price_proposals',
      admin: true,
      title: 'أسعار ناطرة موافقتك',
      why: 'أسعار مقترحة لمنتجات سعرها غلط — ولا واحد بيتغيّر قبل ما تكبس «اعتمد».',
      go: { label: 'مراجعة الأسعار', href: 'مراجعة_الأسعار_والمشتريات.html' },
      run: function () {
        var d = db(); if (!d) return { err: 'لا مفاتيح قاعدة في هذه الصفحة' };
        return fetch(d.url + '/rest/v1/gmt_settings?key=eq.price_review&select=value', { headers: { apikey: d.key, Authorization: 'Bearer ' + d.key } })
          .then(function (r) { return r.ok ? r.json() : []; })
          .then(function (a) { var v = {}; try { v = JSON.parse((a[0] && a[0].value) || '{}') || {}; } catch (_) {} return { n: (v.items || []).filter(function (x) { return x && x.status === 'pending'; }).length }; })
          .catch(function (e) { return { err: String(e && e.message || e) }; });
      },
      tone: 'warn'
    },
    {
      id: 'debts_overdue',
      admin: true,
      title: 'ديون استحقاقها فات',
      why: 'دين (علينا أو لنا) تاريخ استحقاقه عدّى ولسّا مو مسدَّد — بيحتاج تحصيل أو سداد.',
      go: { label: 'الديون', href: 'admin_pos.html?tab=debts' },
      run: function () { return countOf('gmt_manual_debts', 'settled=is.false&voided=is.false&due_date=lt.' + damDay(0)); },
      tone: 'warn'
    },
    /* (ACC-D11 «تذكير دفع») الديون يلي موعدها اليوم أو خلال ٣ أيّام — المتأخّر سطره فوق */
    {
      id: 'debts_due_soon',
      admin: true,
      title: 'ديون موعدها قرب',
      why: 'دين (علينا أو لنا) موعده اليوم أو خلال ٣ أيّام ولسّا مو مسدَّد.',
      go: { label: 'الديون', href: 'admin_pos.html?tab=debts' },
      run: function () { var d = damDay; return countOf('gmt_manual_debts', 'settled=is.false&voided=is.false&due_date=gte.' + d(0) + '&due_date=lte.' + d(3)); },
      tone: 'info'
    },
    /* (ACC-D03) ربح الودائع: قبل ٣ أيّام ولحدّ ما يندفع — سطر واحد لكلّ استحقاق (وديعة + شهر). الجدول مو موجود (404) ⇐ صفر بهدوء وما منعيد السؤال بنفس الجلسة */
    {
      id: 'deposits_due',
      admin: true,
      title: 'أرباح ودائع لازم تندفع',
      why: 'ربح شهري لمودِع موعده فات أو جاي خلال ٣ أيّام.',
      go: { label: 'الودائع', href: 'admin_pos.html?tab=debts' },
      run: async function () {
        try { if (sessionStorage.getItem('gmt_no_deposits') === '1') return { n: 0 }; } catch (_) {}
        var d = db(); if (!d) return { err: 'لا مفاتيح قاعدة في هذه الصفحة' };
        try {
          var r = await fetch(d.url + '/rest/v1/gmt_deposits?select=id&limit=1', { headers: { apikey: d.key, Authorization: 'Bearer ' + d.key }, gmtMaybeMissing: true });
          if (r.status === 404) { try { sessionStorage.setItem('gmt_no_deposits', '1'); } catch (_) {} return { n: 0 }; }
          if (!r.ok) return { err: 'HTTP ' + r.status };
          if (!(await r.json()).length) return { n: 0 };
          if (!global.GMTDeposits) await new Promise(function (res, rej) { var s = document.createElement('script'); s.src = 'gmt-deposits.js?v=20261215b2239'; s.onload = res; s.onerror = function () { rej(new Error('تعذّر تحميل وحدة الودائع')); }; document.head.appendChild(s); });
          return await global.GMTDeposits.dueCount();
        } catch (e) { return { err: (e && e.message) || 'تعذّر الاتصال' }; }
      },
      tone: 'warn'
    },
    {
      /* (ACC-D05) اشتراك قرب موعده (٣ أيام) أو حان أو تأخّر — كلّ دورة بتنعدّ مرّة وحدة لحتى تندفع أو تتخطّاها. الحساب بـgmt-subs.js (بينحمّل بس إذا في اشتراكات) */
      id: 'subs_due',
      admin: true,
      title: 'اشتراكات لازم تندفع (قريبة أو متأخّرة)',
      why: 'اشتراك أو مصروف متكرّر موعده خلال 3 أيام أو فات — ما بينحسب مصروف لحتى تسجّل دفعته.',
      go: { label: 'الاشتراكات', href: 'admin_pos.html?tab=accounting&subs=1' },
      run: async function () {
        var d = db(); if (!d) return { err: 'لا مفاتيح قاعدة في هذه الصفحة' };
        try {
          var r = await fetch(d.url + '/rest/v1/gmt_settings?key=eq.acc_subscriptions&select=value', { headers: { apikey: d.key, Authorization: 'Bearer ' + d.key } });
          if (!r.ok) return { err: 'HTTP ' + r.status };
          var row = (await r.json())[0], doc = null; try { doc = row && JSON.parse(row.value); } catch (_) { return { err: 'قائمة الاشتراكات ما عم تنقرا' }; }
          if (!doc || !(doc.items || []).length) return { n: 0 };
          if (!global.GMTSubs) await new Promise(function (ok, no) { var s = document.createElement('script'); s.src = 'gmt-subs.js?v=20261215b2659'; s.onload = ok; s.onerror = function () { no(new Error('تعذّر تحميل الاشتراكات')); }; document.head.appendChild(s); });
          return { n: await global.GMTSubs.dueNow() };
        } catch (e) { return { err: (e && e.message) || 'تعذّر الاتصال' }; }
      },
      tone: 'warn'
    },
    {
      /* (ACC-D06 · A1179) معدّات عند حدا فات موعد رجوعها — الحساب بـgmt-custody.js (بينحمّل بس إذا في شي برّا) */
      id: 'custody_late',
      admin: true,
      title: 'معدّات عند ناس فات موعد رجوعها',
      why: 'أعطيناها لحدا (إعارة/أمانة/صيانة) وحدّدت موعد رجوع وفات — اتّصل فيه أو سجّل رجوعها.',
      go: { label: 'عند ناس', href: 'inventory.html?out=1' },
      run: async function () {
        var d = db(); if (!d) return { err: 'لا مفاتيح قاعدة في هذه الصفحة' };
        try {
          var r = await fetch(d.url + '/rest/v1/gmt_custody?select=id&status=eq.open&limit=1', { headers: { apikey: d.key, Authorization: 'Bearer ' + d.key } });
          if (!r.ok) return { err: 'HTTP ' + r.status };
          if (!(await r.json()).length) return { n: 0 };
          if (!global.GMTCustody) await new Promise(function (ok, no) { var s = document.createElement('script'); s.src = 'gmt-custody.js?v=20261215b3041'; s.onload = ok; s.onerror = function () { no(new Error('تعذّر تحميل «عند ناس»')); }; document.head.appendChild(s); });
          return { n: await global.GMTCustody.lateCount() };
        } catch (e) { return { err: (e && e.message) || 'تعذّر الاتصال' }; }
      },
      tone: 'warn'
    },
    {
      id: 'quotes_followup',
      admin: true,
      title: 'عروض سعر بانتظار متابعتك',
      why: 'عرض سعر وصل موعد متابعته وما انتحوّل لفاتورة — الزبون ممكن يروح لغيرنا.',
      go: { label: 'عروض السعر', href: 'quote.html' },
      run: function () { return countOf('gmt_quotes', 'follow_up_at=lt.' + encodeURIComponent(new Date().toISOString()) + '&invoice_id=is.null'); },
      tone: 'info'
    },
    {
      id: 'purchases_in_transit',
      admin: true,
      title: 'فواتير شراء بالطريق (بانتظار الوصول)',
      why: 'فواتير استيراد لسّا ما وصلت — بتحتاج متابعة تتبّع/وصول.',
      go: { label: 'المشتريات', href: 'purchase.html' },
      run: function () { return countOf('import_log', 'status=eq.transit&inv_type=neq.instant'); },
      tone: 'info'
    }
  );

  var _lastResults = null;

  /* (19 ت1 · TASK-0108) طلب المالك بلقطة اللوحة: «هذه الأشياء لا يجب أن تُدخل مستخدماً عادياً إلى فواتير النقل
     والأشياء السياديّة». كانت اللوحة تعرض البنود كلّها لكلّ من يفتحها، وزرُّ «افتح فواتير النقل» يوصله للجرد.
     الآن: البنود الموسومة admin لا تظهر لغير الأدمن **ولا تُسأل القاعدة عنها** (فلا يتسرّب عددها)، إلا بندُ
     صفحةٍ إداريّة منحها الأدمن له بالاسم (GMTPerm). بنودُ فواتير النقل وجهتُها الجرد (صفحة موظّف) فلا تظهر له أبداً. */
  function isAdmin() {
    try { if (global.GMTRole && GMTRole.isAdmin) return !!GMTRole.isAdmin(); } catch (_) {}
    try { return sessionStorage.getItem('gmt_admin_mode') === '1'; } catch (_) { return false; }
  }
  function canOpen(href) {
    var P = global.GMTPerm;
    return !P || !P.can || P.can(href);
  }
  function visible(it) {
    if (isAdmin()) return true;
    var P = global.GMTPerm;
    if (it.admin) return !!(P && P.adminOnly && P.adminOnly(it.go.href) && P.can(it.go.href));
    return canOpen(it.go.href);
  }
  function visibleItems() { return ITEMS.filter(visible); }

  /* (HOME-F12) الرئيسية والشارة كانوا يحسبوها مرّتين بنفس اللحظة وبند ورا بند (~٥ث) ⇐ حساب واحد مشترك، ٤ بنود مع بعض، بنفس الترتيب */
  var _collecting = null, _lastAt = 0;
  function collect() {
    if (_collecting) return _collecting;
    var list = visibleItems(), out = new Array(list.length), i = 0;
    async function lane() { while (i < list.length) { var k = i++, r; try { r = await list[k].run(); } catch (e) { r = { err: (e && e.message) || 'خطأ' }; } r = r || {}; out[k] = { item: list[k], n: r.n, err: r.err, href: r.href }; } }
    _collecting = Promise.all([lane(), lane(), lane(), lane()]).then(function () { _lastResults = out; _lastAt = Date.now(); _collecting = null; saveBadge(out); return out; }, function (e) { _collecting = null; throw e; });
    return _collecting;
  }

  function style() {
    if (document.getElementById('gmtnotify-style')) return;
    var css = [
      '.gn-ov{position:fixed;inset:0;background:rgba(15,23,42,.55);display:flex;align-items:flex-start;',
      'justify-content:center;padding:22px 14px;z-index:' + Z + ';font-family:Cairo,Tajawal,system-ui,sans-serif;',
      'opacity:0;transition:opacity .16s;overflow-y:auto}',
      '.gn-ov.in{opacity:1}',
      '.gn-bx{background:#fff;border-radius:18px;max-width:560px;width:100%;direction:rtl;text-align:right;',
      'box-shadow:0 24px 60px rgba(2,6,23,.3);overflow:hidden}',
      '.gn-hd{padding:16px 18px;background:linear-gradient(135deg,#15171d,#8a000d 75%,#D5001C);color:#fff}',
      '.gn-hd h3{margin:0;font-size:17px;font-weight:900}',
      '.gn-hd p{margin:5px 0 0;font-size:12px;opacity:.9;line-height:1.8}',
      '.gn-bd{padding:12px 14px 6px;max-height:62vh;overflow-y:auto}',
      '.gn-row{border:1.5px solid #e5e7eb;border-radius:13px;padding:11px 13px;margin-bottom:9px;display:flex;',
      'gap:11px;align-items:flex-start}',
      '.gn-row.warn{border-color:#fdba74;background:#fff7ed}',
      '.gn-row.quiet{opacity:.6}',
      '.gn-row.err{border-color:#fca5a5;background:#fef2f2}',
      '.gn-n{flex:0 0 auto;min-width:36px;height:36px;border-radius:11px;display:flex;align-items:center;',
      'justify-content:center;font-weight:900;font-size:15px;background:#f1f5f9;color:#334155;padding:0 7px}',
      '.gn-row.warn .gn-n{background:#D5001C;color:#fff}',
      '.gn-row.err .gn-n{background:#fee2e2;color:#991b1b;font-size:12px}',
      '.gn-t{font-size:13.5px;font-weight:800;color:#0f172a;line-height:1.7}',
      '.gn-w{font-size:11.5px;color:#526077;line-height:1.75;margin-top:2px}',
      '.gn-go{margin-top:6px;display:inline-block;font-size:11.5px;font-weight:800;color:#D5001C;',
      'background:#fef2f2;border:1px solid #fecaca;border-radius:8px;padding:4px 10px;text-decoration:none}',
      '.gn-ft{padding:12px 16px 16px;display:flex;gap:8px}',
      '.gn-b{flex:1;padding:11px;border:0;border-radius:11px;font-weight:800;font-size:13.5px;',
      'font-family:inherit;cursor:pointer}',
      '.gn-b.pri{background:#D5001C;color:#fff}.gn-b.sec{background:#f1f5f9;color:#475569}',
      '.gn-dot{position:absolute;top:-2px;left:-2px;min-width:16px;height:16px;border-radius:99px;',
      'background:#D5001C;color:#fff;font-size:9px;font-weight:900;display:flex;align-items:center;',
      'justify-content:center;padding:0 4px;border:1.5px solid #fff}'
    , '.gn-ts{flex:0 0 auto;white-space:nowrap;align-self:center;font-size:11.5px;color:#5b6472;text-align:center}'].join('');
    var st = document.createElement('style');
    st.id = 'gmtnotify-style'; st.textContent = css;
    (document.head || document.documentElement).appendChild(st);
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  async function open() {
    if (document.querySelector('.gn-ov')) return;   /* (NOTIF-X03) كبستين ⇒ نافذة وحدة */
    style();
    var ov = document.createElement('div');
    ov.className = 'gn-ov';
    ov.setAttribute('data-gmt-modal', ''); ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-labelledby', 'gn-title');   /* رجوع الهاتف بيسكّرها هي بس */
    ov.innerHTML =
      '<div class="gn-bx">' +
        '<div class="gn-hd"><h3 id="gn-title">📋 ينتظرك — ما يحتاج تدخّلك</h3>' +
        '<p>كلُّ ما يحتاج تدخّلاً الآن، من كل أدوات النظام في مكانٍ واحد.</p></div>' +
        '<div class="gn-bd" id="gn-body"><div style="padding:22px;text-align:center;color:#5b6472;font-size:13px">جارٍ السؤال…</div></div>' +
        '<div class="gn-ft">' +
          '<button class="gn-b pri" id="gn-refresh">تحديث</button>' +
          '<span class="gn-ts" id="gn-ts" aria-live="polite"></span>' +
          '<button class="gn-b sec" id="gn-close" data-gmt-close>إغلاق</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(ov);
    requestAnimationFrame(function () { ov.classList.add('in'); });

    var closed = false;
    function close() {
      if (closed) return; closed = true; document.removeEventListener('keydown', onKey, true);
      ov.classList.remove('in'); ov.removeAttribute('data-gmt-modal');
      try { localStorage.setItem(LAST_SEEN_KEY, String(Date.now())); } catch (e) {}
      setTimeout(function () { try { ov.remove(); } catch (e) {} }, 180);
      paintBadge(0);
    }
    function onKey(e) { if (e.key === 'Escape') { e.stopPropagation(); close(); } }
    document.addEventListener('keydown', onKey, true); ov._gmtClose = close;
    ov.addEventListener('click', function (e) { if (e.target === ov) close(); });
    ov.querySelector('#gn-close').onclick = close;
    ov.querySelector('#gn-refresh').onclick = function () { fill(); };

    async function fill() {
      var body = ov.querySelector('#gn-body'), rb = ov.querySelector('#gn-refresh'); rb.disabled = true;
      try {
      body.innerHTML = '<div style="padding:22px;text-align:center;color:#5b6472;font-size:13px">جارٍ السؤال…</div>';
      var rows = await collect();
      var html = '';
      var anyAction = 0;
      rows.forEach(function (r) {
        var cls = r.err ? 'err' : (r.n > 0 ? (r.item.tone === 'warn' ? 'warn' : '') : 'quiet');
        var num = r.err ? 'تعذّر' : String(r.n);
        if (!r.err && r.n > 0) anyAction++;
        html += '<div class="gn-row ' + cls + '">' +
          '<div class="gn-n">' + esc(num) + '</div>' +
          '<div style="flex:1;min-width:0">' +
            '<div class="gn-t">' + esc(r.item.title) + '</div>' +
            '<div class="gn-w">' + esc(r.err ? ('تعذّرت القراءة: ' + r.err + ' — لا أكتب «صفر» لأنّي لا أعرف.') : r.item.why) + '</div>' +
            ((!r.err && r.n > 0 && (isAdmin() || canOpen(r.item.go.href))) ? '<a class="gn-go" href="' + esc(r.href || r.item.go.href) + '">افتح ' + esc(r.item.go.label) + ' ↗</a>' : '') +
          '</div></div>';
      });
      if (!anyAction) {
        html = '<div style="padding:16px;text-align:center;background:#f0fdf4;border:1.5px solid #86efac;' +
               'border-radius:13px;color:#166534;font-size:13.5px;font-weight:800;margin-bottom:9px">' +
               '✅ لا شيء ينتظر تدخّلك الآن</div>' + html;
      }
      if (!ov.isConnected) return;
      body.innerHTML = html;
      ov.querySelector('#gn-ts').textContent = 'آخر تحديث ' + (window.GMTClock && GMTClock.now ? GMTClock.now() : new Date()).toLocaleTimeString('ar-SY-u-nu-latn', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Damascus' });
      } finally { rb.disabled = false; }
    }
    fill();
  }

  /* ── الزرّ في الشريط العلوي + شارةُ العدد ───────────────────────────────── */
  function paintBadge(n) {
    var dot = document.getElementById('gn-badge');
    if (!dot) return;
    if (n > 0) { dot.textContent = n > 99 ? '99+' : String(n); dot.style.display = 'flex'; }
    else dot.style.display = 'none';
  }

  function mountButton() {
    if (document.getElementById('gmt-notify-btn')) return;
    if (!global.GMT_INTERNAL) return;          /* صفحاتُ الزبون لا تحمل هذا الزرّ */
    /* (٨ ت — تدقيق المطابقة) صفحتا التوظيف والكفالة «داخليّتان» لكنّ الزبون يفتحهما (الاستمارة · شهادة الكفالة ?w=)
       فكان يرى جرسنا بأرقام القاعدة. الجرس لمن عنده جلسة موظّف، ولا يظهر على الشهادة العامّة أبداً. */
    try { if (!localStorage.getItem('gmt_session') || /[?&]w=/.test(location.search)) return; } catch (_) { return; }
    var b = document.createElement('button');
    b.id = 'gmt-notify-btn';
    b.type = 'button';
    b.title = 'ينتظرك — كلُّ ما يحتاج تدخّلاً';
    b.setAttribute('aria-label', 'ينتظرك — ما يحتاج تدخّلاً');
    b.style.cssText = 'position:relative;display:inline-flex;align-items:center;justify-content:center;' +
      'width:30px;height:30px;border-radius:9px;border:1px solid rgba(15,23,42,.10);background:#fff;' +
      'cursor:pointer;font-size:14px;line-height:1;padding:0;transition:background .14s,border-color .14s;';
    b.onmouseenter = function () { b.style.background = '#f8fafc'; };
    b.onmouseleave = function () { b.style.background = '#fff'; };
    /* 🎨 جرسٌ مرسومٌ لا إيموجي: الإيموجي يُرسَم بألوان النظام (أصفرُ صارخ)
       فيسحب العين إلى الكروم بدل العمل. الرسمُ يأخذ لونَ النصّ فيتنحّى. */
    b.innerHTML =
      '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#475569" ' +
      'stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      /* (TASK-B0509) كان جرساً مثل جرس «مركز الإشعارات» فصار في الشريط جرسان لمعنيين مختلفين.
         هذا «ينتظرك» (أعمالٌ معلّقة تُستنتج من القاعدة) ⇒ أيقونة قائمة مهامّ · والجرسُ لمركز الإشعارات وحده */
      '<rect x="5" y="3.5" width="14" height="18" rx="2.5"/><path d="M9 3.5h6v3H9z"/>' +
      '<path d="m8.5 13 2.2 2.2 4.8-4.8"/></svg>' +
      '<span class="gn-dot" id="gn-badge" style="display:none"></span>';
    b.onclick = function () { open(); };
    style();
    /* (TASK-B0509) جرسُ «مركز الإشعارات» في الشريط العلويّ الموحَّد لكل صفحةٍ داخليّة — كان في بعض الصفحات زرّاً داخل ترويستها
       وفي غيرها غائباً. الرئيسيّة لها جرسها في ترويستها (GMT_HOME_SHELL) فلا نكرّره. العدّاد يضعه gmt-inbox.js على كل [data-gmt-bell]. */
    var ib = null;
    if (!global.GMT_HOME_SHELL && !document.getElementById('gmt-inbox-btn') && !/مركز_الإشعارات/.test(decodeURIComponent(location.pathname))) {
      ib = document.createElement('a');
      ib.id = 'gmt-inbox-btn'; ib.href = 'مركز_الإشعارات.html'; ib.setAttribute('data-gmt-bell', ''); ib.setAttribute('data-keep-fab', '1');
      ib.title = 'مركز الإشعارات — كل إشعاراتك'; ib.setAttribute('aria-label', 'مركز الإشعارات');
      ib.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>';
    }

    /* 🎨 يُركَّب في **أوّل** الشريط (جهة اليمين في العربية) لا في آخره —
       فتتوزّع الزاويتان: إشعاراتٌ يميناً وتحديثٌ يساراً، بدل تكدّسٍ في طرف. */
    /* ⚠️ عطلٌ كشفته لقطةُ الواجهة: هذا الملفّ مؤجَّل (`defer`) وقد يعمل
       **قبل** أن يبني شريطُ التحديث نفسه. فكان الجرس يسقط إلى زرٍّ عائم —
       وهو بالضبط ما طلب المالك إزالته ثلاث مرّات. فننتظر الشريط بدل أن
       نسقط فوراً، ولا نعوم إلّا إن لم يظهر إطلاقاً خلال ثانيتين. */
    var tries = 0;
    (function attach() {
      var host = document.getElementById('gmt-refresh-bar') ||
                 document.querySelector('.gmt-refresh-bar');
      if (host) { host.insertBefore(b, host.firstChild); if (ib) host.insertBefore(ib, b); return; }
      if (++tries < 20) { setTimeout(attach, 100); return; }
      /* بلا شريطٍ إطلاقاً: زاويةٌ ثابتة صغيرة — آخرُ حلّ لا أوّلُه */
      b.style.cssText += 'position:fixed;top:8px;inset-inline-start:8px;z-index:' + (Z - 50) + ';';
      document.body.appendChild(b);
    })();
  }

  /* (ADMIN-Y10 · seq 3197) الجرس كان يعيد ~38 طلب بكلّ صفحة بتنفتح ⇐ عدد الشارة بيتذكّره الجهاز دقيقتين لنفس الشخص.
     الشارة بس: فتح اللوحة و«تحديث» والرئيسية بيسألوا القاعدة دايماً. والحساب الناقص (في بند فشل) ما بينحفظ */
  var CACHE_KEY = 'gmt_notify_badge', CACHE_MS = 120000;
  function whoKey() { var u = {}; try { u = JSON.parse(localStorage.getItem('gmt_session') || '{}') || {}; } catch (_) {} return [isAdmin() ? 'A' : 'S', u.id || u.username || u.name || '', u.branch_key || '', visibleItems().map(function (i) { return i.id; }).join(',')].join('|'); }
  function countUp(rows) { return rows.reduce(function (s, r) { return s + ((!r.err && r.n > 0) ? 1 : 0); }, 0); }
  function saveBadge(rows) { try { if (rows.some(function (r) { return r.err; })) localStorage.removeItem(CACHE_KEY); else localStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), who: whoKey(), n: countUp(rows) })); } catch (_) {} }
  function cachedN() { try { var c = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null'), age = c ? Date.now() - c.at : -1; return c && age >= 0 && age < CACHE_MS && c.who === whoKey() && c.n >= 0 ? c.n : null; } catch (_) { return null; } }

  /* عدُّ ما يحتاج تدخّلاً مرّةً بعد الإقلاع — بهدوء، بلا إبطاء الصفحة */
  async function quietCount() {
    try {
      var rows = _lastResults && Date.now() - _lastAt < 20000 ? _lastResults : null, n = rows ? null : cachedN();
      if (n == null) n = countUp(rows || await collect());
      paintBadge(n);
      try { global.dispatchEvent(new CustomEvent('gmt-notify-count', { detail: { n: n } })); } catch (_) {}   /* (TASK-0032) صوت «وصول إشعار» حين يزيد العدد */
    } catch (e) {}
  }

  global.GMTNotify = {
    open: open,
    items: ITEMS,
    visibleItems: visibleItems,
    collect: collect,
    last: function () { return _lastResults; },
    mount: mountButton
  };

  function boot() {
    mountButton();
    /* التأجيل مقصود: اللوحة لا تُزاحم أوّلَ رسمٍ للصفحة (درسُ البلاغ ١٦٩) */
    setTimeout(quietCount, 2500);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})(window);
