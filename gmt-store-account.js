/* ═══ (seq B1328 · STO-D10 + STO-D12) «حسابي» بالمتجر + «شارك ستوري واحصل على كوبون» ═══
   المالك: «لازم يكون في عنده هو بالحساب حسابه الخاص وفي عنده مثلا كوبونات مخزنه … تعطينا نحن اياها لما يشارك ستوري …
            نعطيه رابط ويدخل عليه ويشاركنا ستوري وياخذ كوبون»
   · «حسابي» (أيقونة بأعلى المتجر · store.html?open=account من الإشعارات): كوبوناته كلّها (ترحيب · ترشيح · هديّة منّا · ستوري) مع «استعمله»
     + «رشّح لصديق» (GMTStoreRef) + «شارك ستوري» — بينقرا بعنوان اشتراك الإشعارات على الجهاز نفسه (gmt_store_me)
   · الستوري (store.html?story=1 — الرابط اللي منبعته للزبون): (B1329) بيصوّر اللي استلمه منّا + رأيه + منشن لحسابنا ⇐ بيكتب اسم حسابه ⇐ طلب
     (صورة الستوري الجاهزة بالشعار صارت اختيارية) · والموظّف بيقدر يعطي كوبون الستوري من ملفّ العميل مباشرة (admin_pos ⇐ 📸 ستوري)
     ⇐ الموظّف بيتأكّد من «زبائن المتجر» ⇐ كوبون لحسابه + إشعار · ما في فحص آلي للستوري (إنستغرام ما بيسمح)
   · شاشة للزبون ⇐ فصحى رسمية · بلا إيموجي · أبيض/أسود + أحمر الهويّة (P15) · النوافذ data-gmt-modal */
(function (global) {
  'use strict';
  var doc = global.document, RED = '#D5001C';
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (_) { return null; } }
  function db() { return global.GMT_DB && global.GMT_DB.MAIN; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function toast(m, t) { try { global.showToast && global.showToast(m, t); } catch (_) {} }
  function rpc(fn, body) {
    var d = db(); if (!d) return Promise.resolve(null);
    return fetch(d.url + '/rest/v1/rpc/' + fn, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: d.key, Authorization: 'Bearer ' + d.key }, body: JSON.stringify(body || {}) })
      .then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
  }
  function ep() { return ls('gmt_store_push_ep') || ''; }
  function regd() { return !!ls('gmt_store_reg') && !!ep(); }
  function money(t, v) { if (t === 'percent') return Math.round(v) + '%'; if (typeof global.gmtMoney === 'function') { try { var _m = global.gmtMoney(v); if (_m) return _m; } catch (_) {} } return (Math.round(v * 100) / 100) + '$'; }   /* (seq 2082) عملة العرض */
  function day(s) { return s ? String(s).slice(0, 10) : ''; }
  var KIND = { welcome: 'هديّة الترحيب', referral: 'مكافأة ترشيح صديق', story: 'مكافأة مشاركة الستوري', gift: 'هديّة من GMT' };

  var CSS = '#gmt-acc{position:fixed;inset:0;z-index:2147482000;background:rgba(17,17,17,.5);display:flex;align-items:flex-end;justify-content:center;font-family:Tajawal,Cairo,system-ui,sans-serif;direction:rtl;color:#111}' +
    '#gmt-acc .ac-s{position:relative;background:#fff;width:100%;max-width:460px;border-radius:18px 18px 0 0;padding:20px 18px calc(18px + env(safe-area-inset-bottom));max-height:92vh;overflow:auto;box-shadow:0 -8px 30px rgba(0,0,0,.12)}' +
    '@media(min-width:700px){#gmt-acc{align-items:center}#gmt-acc .ac-s{border-radius:18px}}' +
    '#gmt-acc h3{margin:0 0 2px;font-size:18px;font-weight:800}#gmt-acc .ac-sub{color:#6b7280;font-size:13px;line-height:1.7;margin:0 0 12px}' +
    '#gmt-acc .ac-x{position:absolute;inset-inline-end:14px;top:12px;border:0;background:none;font-size:22px;cursor:pointer;color:#6b7280}' +
    '#gmt-acc .ac-h{font-size:13px;font-weight:800;color:#374151;margin:14px 0 6px;display:flex;gap:6px;align-items:center}#gmt-acc .ac-h i{color:' + RED + ';font-size:17px}' +
    '#gmt-acc .ac-cp{border:1.5px dashed ' + RED + ';border-radius:12px;padding:10px 12px;margin-bottom:8px;display:flex;gap:10px;align-items:center}' +
    '#gmt-acc .ac-cp .v{font:800 20px/1.1 Inter,sans-serif;color:' + RED + ';min-width:58px;text-align:center}#gmt-acc .ac-cp .m{flex:1;min-width:0;font-size:12px;color:#374151;line-height:1.6}' +
    '#gmt-acc .ac-cp code{font:800 13px Inter,monospace;letter-spacing:1px;direction:ltr;display:inline-block}' +
    '#gmt-acc .ac-b{border:0;border-radius:10px;padding:10px 12px;font:700 13px Tajawal,Cairo,sans-serif;cursor:pointer;background:' + RED + ';color:#fff;display:inline-flex;gap:6px;align-items:center;justify-content:center}' +
    '#gmt-acc .ac-b.g{background:#fff;color:#111;border:1px solid #d1d5db}#gmt-acc .ac-b.w{width:100%}#gmt-acc .ac-b[disabled]{opacity:.5;cursor:default}' +
    '#gmt-acc .ac-row{display:flex;gap:10px;align-items:center;border:1px solid #e5e7eb;border-radius:12px;padding:10px 12px;margin-bottom:8px;font-size:13px;line-height:1.55}#gmt-acc .ac-row>i{font-size:22px;color:' + RED + ';flex:none}#gmt-acc .ac-row>div{flex:1;min-width:0}' +
    '#gmt-acc .ac-empty{color:#6b7280;font-size:12.5px;border:1px solid #e5e7eb;border-radius:12px;padding:12px;text-align:center}' +
    '#gmt-acc .ac-st{display:flex;gap:10px;align-items:flex-start;margin-bottom:10px;font-size:13px;line-height:1.6}#gmt-acc .ac-st b.n{flex:none;width:24px;height:24px;border-radius:50%;background:' + RED + ';color:#fff;display:flex;align-items:center;justify-content:center;font-size:12px}' +
    '#gmt-acc .ac-in{width:100%;border:1px solid #d1d5db;border-radius:10px;padding:10px 12px;font:600 14px Inter,sans-serif;direction:ltr;margin:6px 0 10px}' +
    '#gmt-acc .ac-note{color:#6b7280;font-size:11.5px;line-height:1.6;margin-top:10px}#gmt-acc img.ac-prev{display:block;width:120px;border-radius:10px;border:1px solid #e5e7eb;margin:6px 0}';
  function css() { if (doc.getElementById('gmt-acc-css')) return; var s = doc.createElement('style'); s.id = 'gmt-acc-css'; s.textContent = CSS; doc.head.appendChild(s); }

  var _box = null, _me = null, _after = '';
  function close() { if (_box) { _box.remove(); _box = null; } }
  function sheet(kind, inner) {
    css(); close();
    _box = doc.createElement('div'); _box.id = 'gmt-acc'; _box.setAttribute('data-gmt-modal', kind);
    _box.innerHTML = '<div class="ac-s"><button type="button" class="ac-x" data-ac="close" aria-label="إغلاق"><i class="ph ph-x"></i></button>' + inner + '</div>';
    _box.addEventListener('click', function (e) {
      if (e.target === _box) return close();
      var b = e.target.closest && e.target.closest('[data-ac]'); if (!b) return;
      act(b.getAttribute('data-ac'), b);
    });
    doc.body.appendChild(_box);
    return _box;
  }
  function act(a, b) {
    if (a === 'close') return close();
    if (a === 'sg-give') return staffGive(false);
    if (a === 'sg-wa') return staffWa();
    if (a === 'sg-cust') return story();
    if (a === 'reg') { close(); if (global.GMTStoreOnboard) global.GMTStoreOnboard.open(); return; }
    if (a === 'use') return useCoupon(b.getAttribute('data-code'));
    if (a === 'ref') { close(); if (global.GMTStoreRef) global.GMTStoreRef.open(); return; }
    if (a === 'story') return story();
    if (a === 'back') return open();
    if (a === 'img') return shareImage(b);
    if (a === 'insta') { var u = 'https://instagram.com/' + encodeURIComponent((_me && _me.story && _me.story.handle) || ''); if (global.GMTOpenExt) global.GMTOpenExt(u); else global.open(u, '_blank'); return; }
    if (a === 'claim') return claim(b);
  }
  function useCoupon(code) {
    close();
    try {
      var i = doc.getElementById('store-coupon-code'); if (i) i.value = code;
      if (global.renderCartItems) global.renderCartItems();
      if (global.openModal) global.openModal('cart-modal');
      if (global.validateStoreCoupon) global.validateStoreCoupon();
    } catch (_) {}
  }

  /* ── حسابي ── */
  function load() {
    if (!regd()) return Promise.resolve({ ok: false, why: 'not_registered' });
    return rpc('gmt_store_me', { p_endpoint: ep() }).then(function (r) { _me = r; return r || { ok: false, why: 'net' }; });
  }
  function couponHTML(c) {
    var cond = [];
    if (Number(c.min_purchase) > 0) cond.push('على طلب بقيمة ' + c.min_purchase + '$ أو أكثر');
    if (c.scope === 'acc') cond.push('على الإكسسوارات');
    else if (c.scope === 'cap') cond.push('الكاميرات والعدسات بحدّ أقصى ' + (c.main_cap || 25) + '$');
    if (c.discount_type === 'percent' && Number(c.max_discount) > 0) cond.push('بحدّ أقصى ' + c.max_discount + '$');
    if (c.expires_at) cond.push('صالح حتى ' + day(c.expires_at));
    return '<div class="ac-cp" data-ac-coupon="' + esc(c.code) + '"><div class="v">' + esc(money(c.discount_type, Number(c.discount_value))) + '</div>' +
      '<div class="m"><b>' + esc(KIND[c.kind] || KIND.gift) + '</b><br><code>' + esc(c.code) + '</code>' + (cond.length ? '<br>' + esc(cond.join(' · ')) : '') + '</div>' +
      '<button type="button" class="ac-b" data-ac="use" data-code="' + esc(c.code) + '">استعمله</button></div>';
  }
  function storyRow(s) {
    if (!s || !s.on) return '';
    var r = money(s.discount_type, Number(s.discount_value)), st = '';
    if (s.pending) st = '<small style="color:#b45309">طلبك قيد المراجعة — يصلك الكوبون بإشعار عند الموافقة.</small>';
    else if (s.next_at) st = '<small style="color:#6b7280">متاح مجدّداً بتاريخ ' + esc(day(s.next_at)) + '.</small>';
    var can = !s.pending && !s.next_at;
    return '<div class="ac-row" data-ac-story-row><i class="ph ph-instagram-logo"></i><div><b>شارك ستوري واحصل على ' + esc(r) + '</b><br>' + (st || '<small style="color:#6b7280">صوّر ما استلمته منّا، واكتب رأيك، واذكر حسابنا.</small>') + '</div>' +
      (can ? '<button type="button" class="ac-b" data-ac="story">ابدأ</button>' : '') + '</div>';
  }
  function open() {
    if (!regd()) {
      _after = 'account';
      sheet('store-account', '<h3>حسابي</h3><p class="ac-sub">سجّل حسابك وفعّل الإشعارات لتُحفظ كوبوناتك وهداياك في حسابك وتصلك عروض المتجر.</p>' +
        '<button type="button" class="ac-b w" data-ac="reg"><i class="ph ph-user-plus"></i> تسجيل</button>');
      return Promise.resolve();
    }
    sheet('store-account', '<h3>حسابي</h3><p class="ac-sub">جارٍ التحميل…</p>');
    return Promise.all([load(), global.GMTStoreRef ? global.GMTStoreRef.load(true) : Promise.resolve(null)]).then(function (x) {
      var r = x[0], ref = x[1];
      if (!_box) return;
      if (!r || !r.ok) {
        sheet('store-account', '<h3>حسابي</h3><p class="ac-sub">' + (r && r.why === 'not_registered' ? 'لم نجد حسابك على هذا الجهاز — سجّل الدخول برقمك مجدّداً.' : 'تعذّر التحميل — تحقّق من الاتصال وأعد المحاولة.') + '</p>' +
          (r && r.why === 'not_registered' ? '<button type="button" class="ac-b w" data-ac="reg"><i class="ph ph-sign-in"></i> تسجيل الدخول</button>' : ''));
        return;
      }
      var cps = (r.coupons || []);
      sheet('store-account', '<h3>حسابي</h3><p class="ac-sub">مرحباً ' + esc(r.name || '') + '</p>' +
        '<div class="ac-h"><i class="ph ph-ticket"></i> كوبوناتي (' + cps.length + ')</div>' +
        (cps.length ? cps.map(couponHTML).join('') : '<div class="ac-empty" data-ac-empty>لا توجد كوبونات في حسابك حالياً.</div>') +
        (r.used ? '<div class="ac-note">استعملت ' + r.used + (r.used === 1 ? ' كوبوناً' : ' كوبونات') + ' سابقاً.</div>' : '') +
        '<div class="ac-h"><i class="ph ph-gift"></i> احصل على المزيد</div>' + storyRow(r.story) +
        (ref && ref.on && ref.ok ? '<div class="ac-row"><i class="ph ph-users-three"></i><div><b>رشّح لصديق</b><br><small style="color:#6b7280">يصلك كوبون عندما يستلم صديقك أوّل طلب له.</small></div><button type="button" class="ac-b g" data-ac="ref">رابطي</button></div>' : '') +
        (!(r.story && r.story.on) && !(ref && ref.on) ? '<div class="ac-empty">لا توجد عروض إضافية حالياً.</div>' : ''));
    });
  }

  /* ── الستوري ── */
  function story() {
    if (!regd()) {
      _after = 'story';
      sheet('store-story', '<h3>شارك ستوري واحصل على كوبون</h3><p class="ac-sub">سجّل حسابك وفعّل الإشعارات أوّلاً، ليصل الكوبون إلى حسابك.</p>' +
        '<button type="button" class="ac-b w" data-ac="reg"><i class="ph ph-user-plus"></i> تسجيل</button>');
      return Promise.resolve();
    }
    var go = _me && _me.ok ? Promise.resolve(_me) : load();
    sheet('store-story', '<h3>شارك ستوري</h3><p class="ac-sub">جارٍ التحميل…</p>');
    return go.then(function (r) {
      if (!_box) return;
      var s = r && r.ok && r.story;
      if (!s || !s.on) { sheet('store-story', '<h3>شارك ستوري</h3><p class="ac-sub">العرض غير متاح حالياً.</p><button type="button" class="ac-b g w" data-ac="back">حسابي</button>'); return; }
      if (s.pending || s.next_at) {
        sheet('store-story', '<h3>شارك ستوري</h3><p class="ac-sub" data-ac-story-state>' + (s.pending ? 'طلبك قيد المراجعة — يصلك الكوبون بإشعار عند الموافقة.' : 'شاركت مؤخّراً — العرض متاح مجدّداً بتاريخ ' + esc(day(s.next_at)) + '.') + '</p><button type="button" class="ac-b g w" data-ac="back">حسابي</button>');
        return;
      }
      var h = esc(s.handle);
      sheet('store-story', '<h3>شارك ستوري واحصل على ' + esc(money(s.discount_type, Number(s.discount_value))) + '</h3>' +
        '<p class="ac-sub">شاركنا تجربتك على ستوري إنستغرام، وبعد مراجعتها يُضاف الكوبون إلى حسابك.</p>' +
        '<div class="ac-st" data-ac-step="photo"><b class="n">1</b><div>صوّر المنتج الذي استلمته منّا (صورة أو فيديو قصير)</div></div>' +
        '<div class="ac-st" data-ac-step="post"><b class="n">2</b><div>انشره على ستوري حسابك، واكتب رأيك فيه، واذكر حسابنا <b dir="ltr">@' + h + '</b><br><button type="button" class="ac-b g" data-ac="insta" style="margin-top:6px"><i class="ph ph-instagram-logo"></i> فتح إنستغرام</button>' +
        ' <button type="button" class="ac-b g" data-ac="img" style="margin-top:6px" title="ملصق اختياري بشعارنا"><i class="ph ph-sticker"></i> ملصق GMT (اختياري)</button></div></div>' +
        '<div class="ac-st" data-ac-step="claim"><b class="n">3</b><div style="flex:1">اكتب اسم حسابك على إنستغرام لنتحقّق من الستوري<input class="ac-in" data-ac-handle placeholder="username" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="31">' +
        '<button type="button" class="ac-b w" data-ac="claim"><i class="ph ph-paper-plane-tilt"></i> أرسلت الستوري</button></div></div>' +
        '<div class="ac-note">تُراجَع الطلبات يدوياً خلال ساعات العمل · أبقِ الستوري منشوراً حتى المراجعة · كوبون واحد كلّ فترة.</div>');
    });
  }
  function claim(b) {
    var i = _box && _box.querySelector('[data-ac-handle]'), h = String((i && i.value) || '').trim().replace(/^@/, '');
    if (!/^[A-Za-z0-9._]{2,30}$/.test(h)) { toast('اكتب اسم حسابك على إنستغرام كما هو (أحرف إنكليزية وأرقام)', 'error'); return; }
    b.disabled = true;
    rpc('gmt_story_claim', { p_endpoint: ep(), p_handle: h }).then(function (r) {
      b.disabled = false;
      if (r && r.ok) {
        try { if (typeof global.sendTG === 'function') global.sendTG('<b>طلب ستوري جديد</b>\nالزبون: ' + String((JSON.parse(ls('gmt_store_reg') || '{}') || {}).name || '').replace(/[<>&]/g, '') + '\ninstagram.com/' + h + '\nراجعه من «زبائن المتجر» ⇐ طلبات الستوري'); } catch (_) {}
        if (_me && _me.story) _me.story.pending = true;
        sheet('store-story', '<h3>تم استلام طلبك</h3><p class="ac-sub" data-ac-story-state>سنراجع الستوري ونضيف الكوبون إلى حسابك، ويصلك إشعار عند الموافقة.</p><button type="button" class="ac-b g w" data-ac="back">حسابي</button>');
        return;
      }
      var w = r && r.why;
      toast(w === 'pending' ? 'لديك طلب قيد المراجعة' : w === 'wait' ? 'العرض متاح مجدّداً بتاريخ ' + day(r.next_at) : w === 'handle' ? 'اسم الحساب غير صحيح' : w === 'off' ? 'العرض غير متاح حالياً' : 'تعذّر الإرسال — أعد المحاولة', 'error');
    });
  }
  /* صورة ستوري 1080×1920 بالشعار واسم الحساب — من الكانفاس (بلا ملفّات جديدة) */
  function storyImage(handle) {
    return new Promise(function (res) {
      var c = doc.createElement('canvas'); c.width = 1080; c.height = 1920; var g = c.getContext('2d');
      g.fillStyle = '#fff'; g.fillRect(0, 0, 1080, 1920);
      g.fillStyle = RED; g.fillRect(0, 0, 1080, 18); g.fillRect(0, 1902, 1080, 18);
      var done = function () {
        g.textAlign = 'center'; g.direction = 'rtl'; g.fillStyle = '#111';
        g.font = '800 92px Tajawal, Cairo, sans-serif'; g.fillText('GMT Shop', 540, 1020);
        g.font = '700 58px Tajawal, Cairo, sans-serif'; g.fillText('منتجات تصوير أصلية', 540, 1130);
        g.fillStyle = '#6b7280'; g.font = '500 44px Tajawal, Cairo, sans-serif'; g.fillText('كاميرات · عدسات · إضاءة · إكسسوارات', 540, 1215);
        g.fillStyle = RED; g.font = '800 64px Inter, sans-serif'; g.direction = 'ltr'; g.fillText('@' + handle, 540, 1460);
        c.toBlob(function (b) { res(b); }, 'image/png');
      };
      var im = new Image(); im.onload = function () { try { g.drawImage(im, 340, 420, 400, 400); } catch (_) {} done(); }; im.onerror = done; im.src = 'logo.jpg';
    });
  }
  function shareImage(b) {
    var h = (_me && _me.story && _me.story.handle) || '';
    b.disabled = true;
    storyImage(h).then(function (blob) {
      b.disabled = false; if (!blob) return;
      var f = null; try { f = new File([blob], 'gmt-story.png', { type: 'image/png' }); } catch (_) {}
      if (f && navigator.canShare && navigator.canShare({ files: [f] })) { navigator.share({ files: [f] }).catch(function () {}); return; }
      var u = URL.createObjectURL(blob), a = doc.createElement('a'); a.href = u; a.download = 'gmt-story.png'; doc.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(u); }, 4000);
      var p = _box && _box.querySelector('img.ac-prev'); if (!p && _box) { p = doc.createElement('img'); p.className = 'ac-prev'; p.alt = 'صورة الستوري'; b.parentNode.appendChild(p); }
      if (p) p.src = u;
    });
  }


  /* ══ (seq 2098) نفس رابط الستوري من جهاز الأدمن/الموظّف ⇐ «أعطه كوبون الستوري» — المالك: «نفس الرابط ولكن من جهاز
     الادمن او جهاز الموظف يفتح وينشا له الكوبون بعد ما الشخص يشاركنا ستوري … ندخل على محادثته وندخل من نفس الرابط».
     · الرابط بالرسالة: store.html?story=1&o=<رقم الأوردر> (من الأوردرات) أو &inv=<رقم الفاتورة> (من نقطة البيع) ⇐ بيعبّي الاسم والرقم.
     · الكوبون من gmt_story_grant نفسها (نفس قيمة وشروط إعداد الستوري · «مرّة كلّ N يوم» بتنسأل) — الخادم بيرفض بلا جلسة موظّف.
     · الزبون ما بيشوف هالورقة أبداً: جهاز بلا جلسة موظّف ⇐ مسار الزبون العادي. ══ */
  function staffDev() { try { return !!JSON.parse(ls('gmt_session') || 'null'); } catch (_) { return false; } }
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
  var _sg = null;
  function staffStory() {
    var q = new URLSearchParams(global.location.search);
    sheet('store-story-staff', '<h3>📸 كوبون ستوري</h3><p class="ac-sub">جارٍ التحميل…</p>');
    whoFromLink(q).then(function (w) {
      _sg = w || {};
      sheet('store-story-staff', '<h3>📸 كوبون ستوري — من جهاز الموظّف</h3>' +
        '<p class="ac-sub">الزبون شارك الستوري؟ عبّي/تأكّد من بياناته واكبس «أعطه الكوبون» — بينضاف لحسابه بالمتجر وبيمشي برقمه بس.' + (_sg.ref ? '<br><b>' + esc(_sg.ref) + '</b>' : '') + '</p>' +
        '<label style="font-size:12px;font-weight:700">الاسم</label><input class="ac-in" style="direction:rtl;font-family:Tajawal,Cairo,sans-serif" data-sg-name value="' + esc(_sg.name || '') + '">' +
        '<label style="font-size:12px;font-weight:700">رقم الموبايل</label><input class="ac-in" inputmode="tel" data-sg-phone value="' + esc(_sg.phone || '') + '">' +
        '<label style="font-size:12px;font-weight:700">حسابه على إنستغرام (اختياري)</label><input class="ac-in" data-sg-handle placeholder="username" autocomplete="off">' +
        '<button type="button" class="ac-b w" data-ac="sg-give"><i class="ph ph-gift"></i> شارك ستوري — أعطه الكوبون</button>' +
        '<div data-sg-res style="margin-top:10px"></div>' +
        '<button type="button" class="ac-b g w" style="margin-top:8px" data-ac="sg-cust">شوف الصفحة متل الزبون</button>');
    });
  }
  function staffGive(force) {
    var g = function (k) { var i = _box && _box.querySelector('[data-sg-' + k + ']'); return String((i && i.value) || '').trim(); };
    var name = g('name'), phone = g('phone').replace(/[^\d+]/g, ''), handle = g('handle').replace(/^@/, '').replace(/^https?:\/\/(www\.)?instagram\.com\//i, '').replace(/[/?].*$/, '');
    if (phone.replace(/\D/g, '').length < 9) { toast('اكتب رقم موبايل الزبون صحيح', 'error'); return; }
    if (handle && !/^[A-Za-z0-9._]{2,30}$/.test(handle)) { toast('اسم حساب إنستغرام غلط — أحرف إنكليزية وأرقام ونقطة وشحطة سفلية بس', 'error'); return; }
    var b = _box && _box.querySelector('[data-ac="sg-give"]'); if (b) b.disabled = true;
    rpc('gmt_story_grant', { p_phone: phone, p_name: name, p_handle: handle || null, p_by: staffBy(), p_force: !!force }).then(function (r) {
      if (b) b.disabled = false;
      var out = _box && _box.querySelector('[data-sg-res]');
      if (r && r.why === 'wait') {
        var again = global.confirm('آخر كوبون ستوري إله انعطى بتاريخ ' + day(r.last_at) + ' — والإعداد مرّة كلّ ' + r.every_days + ' يوم.\nبدّك تعطيه كوبون كمان؟');
        if (again) staffGive(true); return;
      }
      if (!r || !r.ok || !r.code) {
        var w = r && r.why;
        toast(w === 'staff_only' ? 'لازم تكون داخل بحساب موظّف على هالجهاز' : w === 'no_reward' ? 'إعداد الستوري لسّا بلا قيمة كوبون — من إدارة نقطة البيع ⇐ 📸 ستوري وخذ كوبون' : w === 'phone' ? 'رقم الموبايل غلط' : 'تعذّر إنشاء الكوبون — جرّب مرّة تانية', 'error');
        return;
      }
      _sg.code = r.code; _sg.phone = phone; _sg.name = name;
      _sg.msg = 'مرحباً' + (name ? ' ' + name : '') + '،\nشكراً لمشاركتك الستوري 🙏 هذا كوبون الخصم الخاص بك على متجر GMT: ' + r.code +
        (r.discount_value ? ' (' + money(r.discount_type, Number(r.discount_value)) + ')' : '') + '\nالكوبون مضاف إلى حسابك ويعمل برقمك فقط.' +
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
  /* ── الدخول: أيقونة بأعلى المتجر · ?open=account (من الإشعارات) · ?story=1 (الرابط اللي منبعته للزبون) ── */
  function boot() {
    try {
      var i = doc.querySelector('[data-action="account"]'); if (i && !i.__acc) { i.__acc = 1; i.addEventListener('click', function (e) { e.preventDefault(); open(); }); }
      var q = new URLSearchParams(global.location.search);
      if (q.get('open') === 'account') setTimeout(open, 900);
      else if (q.get('story') === '1') setTimeout(staffDev() ? staffStory : story, 900);
    } catch (_) {}
  }
  /* سجّل من نافذة «أهلاً فيك» وهو جاي من رابط الستوري/حسابي ⇐ بعد ما تتسكّر بيرجع لنفس المكان */
  global.addEventListener('gmt-store-coupon', function () {
    if (!_after) return; var to = _after, n = 0; _after = '';
    var t = setInterval(function () { n++; if (doc.getElementById('gmt-ob') && n < 240) return; clearInterval(t); if (regd()) (to === 'story' ? story : open)(); }, 500);
  });
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', boot); else boot();
  global.GMTStoreAccount = { open: open, story: story, staffStory: staffStory, close: close, load: load };
})(window);
