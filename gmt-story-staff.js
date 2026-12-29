/* gmt-story-staff.js — (seq 2098) ورقة الموظّف لرابط الستوري: نفس الرابط اللي منبعته للزبون، من جهاز موظّف/أدمن
   بيفتح «أعطه كوبون الستوري» معبّى من الأوردر/الفاتورة. شاشة موظّفين (مو شاشة زبون) — بتنحمّل من gmt-store-account.js بس
   لمّا الجهاز فيه جلسة موظّف. الخادم (gmt_story_grant) بيرفض بلا جلسة موظّف. */
(function (global) {
  'use strict';
  var A = global.GMTStoreAccount && global.GMTStoreAccount._k; if (!A) return;
  var sheet = A.sheet, rpc = A.rpc, esc = A.esc, money = A.money, day = A.day, toast = A.toast, ls = A.ls, db = A.db, box = A.box;

  /* ══ (seq 2098) نفس رابط الستوري من جهاز الأدمن/الموظّف ⇐ «أعطه كوبون الستوري» — المالك: «نفس الرابط ولكن من جهاز
     الادمن او جهاز الموظف يفتح وينشا له الكوبون بعد ما الشخص يشاركنا ستوري … ندخل على محادثته وندخل من نفس الرابط».
     · الرابط بالرسالة: store.html?story=1&o=<رقم الأوردر> (من الأوردرات) أو &inv=<رقم الفاتورة> (من نقطة البيع) ⇐ بيعبّي الاسم والرقم.
     · الكوبون من gmt_story_grant نفسها (شروط إعداد الستوري · والمبلغ بيحدّده الموظّف وقتها لحدّ قيمة الإعداد — seq 2900 · «مرّة كلّ N يوم» بتنسأل) — الخادم بيرفض بلا جلسة موظّف.
     · الزبون ما بيشوف هالورقة أبداً: جهاز بلا جلسة موظّف ⇐ مسار الزبون العادي. ══ */
  function staffBy() { try { var s = JSON.parse(ls('gmt_session') || 'null') || {}; return String(s.display_name || s.name || s.username || ''); } catch (_) { return ''; } }
  function rest(path) {
    var d = db(); if (!d) return Promise.resolve(null);
    return fetch(d.url + '/rest/v1/' + path, { headers: { apikey: d.key, Authorization: 'Bearer ' + d.key } })
      .then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
  }
  function whoFromLink(q) {
    var o = q.get('o'), inv = q.get('inv');
    if (o) return rest('gmt_orders?select=name,phone,serial_code&or=(serial_code.eq.' + encodeURIComponent(o) + (/^\d+$/.test(o) ? ',id.eq.' + o : '') + ')&limit=1')
      .then(function (r) { var x = Array.isArray(r) && r[0]; return x ? { name: x.name || '', phone: x.phone || '', ref: 'أوردر ' + (x.serial_code || o) } : { ref: 'أوردر ' + o }; });
    if (inv && /^\d+$/.test(inv)) return rest('invoices?select=customer_name,customer_phone,inv_number&id=eq.' + inv + '&limit=1')
      .then(function (r) { var x = Array.isArray(r) && r[0]; return x ? { name: x.customer_name || '', phone: x.customer_phone || '', ref: 'فاتورة ' + (x.inv_number || inv) } : { ref: 'فاتورة ' + inv }; });
    return Promise.resolve({});
  }
  /* ══ ملف الزبون بورقة الموظّف — «نشوف ملفه وفواتيره»: نفس القراءة اللي بيعملها ملفّ العميل بـadmin_pos.html (invoices + gmt_orders بمطابقة آخر ٩ أرقام)،
     ومعها ترويسة x-gmt-session تلقائياً من gmt-core.js. إذا القاعدة رفضت القراءة (rest ⇐ null) منبيّن «تعذّر» ومنكمّل — ما في التفاف على الأمان. ══ */
  function phKey(p) { var d = String(p || '').replace(/\D/g, ''); return d.length >= 9 ? d.slice(-9) : ''; }
  function waNum(p) { var d = String(p || '').replace(/\D/g, ''); if (/^00/.test(d)) d = d.slice(2); else if (/^0\d{9}$/.test(d)) d = '963' + d.slice(1); else if (/^9\d{8}$/.test(d)) d = '963' + d; return d; }
  function num(v) { v = Number(v); return isFinite(v) ? v : 0; }
  function row(a, b, c) { return '<div style="display:flex;justify-content:space-between;gap:8px;font-size:12px;padding:3px 0;border-bottom:1px solid rgba(128,128,128,.18)"><span>' + a + '</span><span>' + b + '</span><b>' + c + '</b></div>'; }
  function profHtml(k, invs, ords, phone, name) {
    var tot = 0, due = 0;
    invs.forEach(function (i) { var t = num(i.total), neg = i.is_refund || t < 0; tot += neg ? -Math.abs(t) : t; if (!neg) due += Math.max(0, num(i.remaining_amount)); });
    var more = function (a) { return a.length >= 500 ? '+' : ''; }, wa = waNum(phone);
    var h = '<div data-sg-profbox style="border:1px solid rgba(128,128,128,.3);border-radius:12px;padding:10px">' +
      '<div style="font-weight:800;font-size:14px">' + esc(name || 'زبون') + ' <span style="direction:ltr;display:inline-block;font-weight:600;font-size:12px">' + esc(phone) + '</span></div>' +
      '<div style="font-size:12px;margin:6px 0">أوردرات: <b>' + ords.length + more(ords) + '</b> · فواتير: <b>' + invs.length + more(invs) + '</b> · مشتريات الفواتير: <b>$' + (Math.round(tot * 100) / 100) + '</b> · عليه: <b style="' + (due > 0 ? 'color:#c0392b' : '') + '">$' + (Math.round(due * 100) / 100) + '</b></div>';
    h += '<div style="font-size:12px;font-weight:700;margin-top:6px">آخر الفواتير</div>' + (invs.slice(0, 5).map(function (i) {
      var rem = num(i.remaining_amount);
      return row(esc(i.inv_number || i.id), esc(day(i.created_at)), '$' + num(i.total) + (rem > 0 ? ' · باقي $' + rem : (i.is_refund ? ' · مرتجع' : ' · مسدّدة')));
    }).join('') || '<div style="font-size:12px;opacity:.7">ما في فواتير</div>');
    h += '<div style="font-size:12px;font-weight:700;margin-top:6px">آخر الأوردرات</div>' + (ords.slice(0, 5).map(function (o) {
      return row(esc(o.serial_code || o.id), esc(day(o.created_at)), '$' + num(o.price) + ' · ' + esc(o.status || ''));
    }).join('') || '<div style="font-size:12px;opacity:.7">ما في أوردرات</div>');
    if (wa.length >= 11) h += '<a class="ac-b g w" style="margin-top:8px;text-align:center;text-decoration:none;display:block" target="_blank" rel="noopener" href="https://wa.me/' + wa + '"><i class="ph ph-whatsapp-logo"></i> افتح محادثته بواتساب</a>';
    return h + '</div>';
  }
  var _pk = '';
  function staffProfile() {
    var bx = box(), out = bx && bx.querySelector('[data-sg-prof]'), inp = bx && bx.querySelector('[data-sg-phone]'); if (!out || !inp) return;
    var phone = String(inp.value || '').trim(), k = phKey(phone), nm = (bx.querySelector('[data-sg-name]') || {}).value || '';
    if (!k) { _pk = ''; out.innerHTML = ''; return; }
    if (k === _pk && out.firstChild) return; _pk = k;
    out.innerHTML = '<p class="ac-sub">جارٍ تحميل ملفّه…</p>';
    var sfx = encodeURIComponent(k.slice(-8));
    Promise.all([
      rest('invoices?customer_phone=ilike.*' + sfx + '*&select=id,inv_number,total,paid_amount,remaining_amount,created_at,is_refund,customer_phone&order=created_at.desc&limit=500'),
      rest('gmt_orders?phone=ilike.*' + sfx + '*&is_deleted=not.is.true&select=id,serial_code,status,price,created_at,phone&order=created_at.desc&limit=500')
    ]).then(function (r) {
      if (k !== _pk) return;
      if (!Array.isArray(r[0]) && !Array.isArray(r[1])) { out.innerHTML = '<p class="ac-sub">تعذّر تحميل ملفّه — ما انسمحت القراءة أو ما في اتصال.</p>'; return; }
      var f = function (a) { return (Array.isArray(a) ? a : []).filter(function (x) { return phKey(x.customer_phone || x.phone) === k; }); };
      out.innerHTML = profHtml(k, f(r[0]), f(r[1]), phone, nm) + (Array.isArray(r[0]) && Array.isArray(r[1]) ? '' : '<p class="ac-sub">جزء من الملفّ تعذّر تحميله.</p>');
    });
  }
  var _sg = null;
  function staffStory() {
    var q = new URLSearchParams(global.location.search);
    sheet('store-story-staff', '<h3>📸 كوبون ستوري</h3><p class="ac-sub">جارٍ التحميل…</p>');
    whoFromLink(q).then(function (w) {
      _sg = w || {};
      return rpc('gmt_story_public', {}).then(function (p) { _sg.max = Number((p || {}).discount_value) || 0; _sg.type = (p || {}).discount_type || 'fixed'; }, function () {});
    }).then(function () {
      sheet('store-story-staff', '<h3>📸 كوبون ستوري — من جهاز الموظّف</h3>' +
        '<p class="ac-sub">الزبون شارك الستوري؟ عبّي/تأكّد من بياناته واكبس «أعطه الكوبون» — بينضاف لحسابه بالمتجر وبيمشي برقمه بس.' + (_sg.ref ? '<br><b>' + esc(_sg.ref) + '</b>' : '') + '</p>' +
        '<label style="font-size:12px;font-weight:700">الاسم</label><input class="ac-in" style="direction:rtl;font-family:Tajawal,Cairo,sans-serif" data-sg-name value="' + esc(_sg.name || '') + '">' +
        '<label style="font-size:12px;font-weight:700">رقم الموبايل</label><input class="ac-in" inputmode="tel" data-sg-phone value="' + esc(_sg.phone || '') + '">' +
        '<button type="button" class="ac-b g w" style="margin:4px 0 8px" data-ac="sg-prof"><i class="ph ph-user"></i> شوف ملفّه وفواتيره</button><div data-sg-prof style="margin-bottom:8px"></div>' +
        '<label style="font-size:12px;font-weight:700">حسابه على إنستغرام (اختياري)</label><input class="ac-in" data-sg-handle placeholder="username" autocomplete="off">' +
        '<label style="font-size:12px;font-weight:700">قدّيش الكوبون؟ ' + (_sg.type === 'percent' ? '(%)' : '($)') + (_sg.max ? ' — لحدّ ' + _sg.max : '') + '</label><input class="ac-in" inputmode="decimal" data-sg-value placeholder="إنت بتقرّر المبلغ" autocomplete="off">' +
        '<button type="button" class="ac-b w" data-ac="sg-give"><i class="ph ph-gift"></i> شارك ستوري — أعطه الكوبون</button>' +
        '<div data-sg-res style="margin-top:10px"></div>' +
        '<button type="button" class="ac-b g w" style="margin-top:8px" data-ac="sg-cust">شوف الصفحة متل الزبون</button>');
      var pi = box() && box().querySelector('[data-sg-phone]'); if (pi) pi.addEventListener('change', staffProfile);
      _pk = ''; staffProfile();
    });
  }
  /* seq 2102/2114: قبل الإعطاء نسأل القاعدة «الزبون مسجّل بالمتجر؟» — غير مسجّل ⇒ تأكيد (الكوبون بيستنّاه لحتى يسجّل بالاسم والهاتف ويفعّل الإشعارات) */
  function staffGive(force, regOk) {
    var g = function (k) { var i = box() && box().querySelector('[data-sg-' + k + ']'); return String((i && i.value) || '').trim(); };
    var name = g('name'), phone = g('phone').replace(/[^\d+]/g, ''), handle = g('handle').replace(/^@/, '').replace(/^https?:\/\/(www\.)?instagram\.com\//i, '').replace(/[/?].*$/, '');
    if (phone.replace(/\D/g, '').length < 9) { toast('اكتب رقم موبايل الزبون صحيح', 'error'); return; }
    if (handle && !/^[A-Za-z0-9._]{2,30}$/.test(handle)) { toast('اسم حساب إنستغرام غلط — أحرف إنكليزية وأرقام ونقطة وشحطة سفلية بس', 'error'); return; }
    var val = Number(g('value').replace(/[٠-٩]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(c); }).replace(/[,٫]/g, '.'));
    if (!(val > 0) || (_sg.max && val > _sg.max)) { toast('اكتب مبلغ الكوبون' + (_sg.max ? ' — لحدّ ' + _sg.max : ''), 'error'); return; }
    if (!regOk) {
      var bb = box() && box().querySelector('[data-ac="sg-give"]'); if (bb) bb.disabled = true;
      rpc('gmt_story_registered', { p_phone: phone }).then(function (c) {
        if (bb) bb.disabled = false;
        if (c && c.ok && c.registered === false && !global.confirm('هالزبون لسّا مو مسجّل بالمتجر.\nلازم يسجّل دخول بالاسم ورقم الهاتف نفسه ويفعّل الإشعارات لحتى يشوف الكوبون.\nبدّك تعطيه الكوبون وهو بيستنّاه؟')) return;
        staffGive(force, true);
      }).catch(function () { if (bb) bb.disabled = false; staffGive(force, true); });
      return;
    }
    var b = box() && box().querySelector('[data-ac="sg-give"]'); if (b) b.disabled = true;
    rpc('gmt_story_grant_v', { p_phone: phone, p_value: val, p_name: name, p_handle: handle || null, p_by: staffBy(), p_force: !!force }).then(function (r) {
      if (b) b.disabled = false;
      var out = box() && box().querySelector('[data-sg-res]');
      if (r && r.why === 'wait') {
        var again = global.confirm('آخر كوبون ستوري إله انعطى بتاريخ ' + day(r.last_at) + ' — والإعداد مرّة كلّ ' + r.every_days + ' يوم.\nبدّك تعطيه كوبون كمان؟');
        if (again) staffGive(true, true); return;
      }
      if (!r || !r.ok || !r.code) {
        var w = r && r.why;
        toast(w === 'staff_only' ? 'لازم تكون داخل بحساب موظّف على هالجهاز' : w === 'no_reward' ? 'إعداد الستوري لسّا بلا قيمة كوبون — من إدارة نقطة البيع ⇐ 📸 ستوري وخذ كوبون' : w === 'phone' ? 'رقم الموبايل غلط' : w === 'value' ? 'المبلغ لازم يكون أكبر من صفر ولحدّ ' + r.max : 'تعذّر إنشاء الكوبون — جرّب مرّة تانية', 'error');
        return;
      }
      _sg.code = r.code; _sg.phone = phone; _sg.name = name;
      _sg.msg = 'مرحباً' + (name ? ' ' + name : '') + '،\nشكراً لمشاركتك الستوري 🙏 هذا كوبون الخصم الخاص بك على متجر GMT: ' + r.code +
        (r.discount_value ? ' (' + money(r.discount_type, Number(r.discount_value)) + ')' : '') + '\nلاستخدامه: ادخل إلى المتجر ' + (global.location ? global.location.origin + '/store.html' : '') + ' وسجّل الدخول بالاسم ورقم الهاتف نفسه، وفعّل الإشعارات؛ تجد الكوبون في حسابك ويعمل برقمك فقط.' +
        (r.expires_at ? '\nصالح حتى ' + day(r.expires_at) + '.' : '');
      if (out) out.innerHTML = '<div class="ac-cp" data-sg-done><div class="v">' + esc(r.discount_value ? money(r.discount_type, Number(r.discount_value)) : '🎁') + '</div><div class="m">انعمل الكوبون: <code>' + esc(r.code) + '</code>' +
        (r.registered ? '<br>بينضاف لحسابه + إشعار' : '<br>الزبون لسّا مو مسجّل بالمتجر — الكوبون بيستنّاه لمّا يسجّل برقمه') + '</div></div>' +
        '<button type="button" class="ac-b w" data-ac="sg-wa"><i class="ph ph-whatsapp-logo"></i> ابعتله الكوبون بواتساب</button>';
      try { if (global.GMTAudit && global.GMTAudit.log) global.GMTAudit.log({ action: 'story_grant', entity: 'gmt_coupons', entityId: r.code, reason: 'كوبون ستوري من رابط الستوري · ' + (name || '') + (_sg.ref ? ' · ' + _sg.ref : '') }); } catch (_) {}
    });
  }
  function staffWa() {
    if (!_sg || !_sg.msg) return;
    var d = String(_sg.phone || '').replace(/\D/g, ''); if (/^0/.test(d)) d = '963' + d.slice(1);
    var u = 'https://wa.me/' + d + '?text=' + encodeURIComponent(_sg.msg);
    if (global.GMTWhatsApp && global.GMTWhatsApp.open) { try { global.GMTWhatsApp.open(_sg.phone, _sg.msg); return; } catch (_) {} }
    global.open(u, '_blank');
  }

  global.GMTStoryStaff = {
    open: staffStory,
    act: function (a) { if (a === 'sg-give') return staffGive(false); if (a === 'sg-wa') return staffWa(); if (a === 'sg-prof') { _pk = ''; return staffProfile(); } }
  };
})(window);
