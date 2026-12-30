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
    if (/^sg-/.test(a)) { if (a === 'sg-cust') return story(); if (global.GMTStoryStaff) return global.GMTStoryStaff.act(a); return; }
    if (a === 'reg') { close(); if (global.GMTStoreOnboard) global.GMTStoreOnboard.open(); return; }
    if (a === 'use') return useCoupon(b.getAttribute('data-code'));
    if (a === 'ref') { close(); if (global.GMTStoreRef) global.GMTStoreRef.open(); return; }
    if (a === 'story') return story();
    if (a === 'card') { close(); return global.GMTStoreCard.open(); }
    if (a === 'back') return open();
    if (a === 'img') return shareImage(b);
    if (a === 'insta' || a === 'insta-cam') return instaCamera();
    if (a === 'insta-page') { var u = 'https://instagram.com/' + encodeURIComponent(_pubHandle || (_me && _me.story && _me.story.handle) || ''); if (global.GMTOpenExt) global.GMTOpenExt(u); else global.open(u, '_blank'); return; }
    if (a === 'copy-tag') return copyTag();
    if (a === 'photo') return pickPhoto(b);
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
    if (Number(c.min_purchase) > 0) cond.push('على طلب بقيمة ' + money('fixed', Number(c.min_purchase)) + ' أو أكثر');
    if (c.scope === 'acc') cond.push('على الإكسسوارات');
    else if (c.scope === 'cap') cond.push('الكاميرات والعدسات بحدّ أقصى ' + money('fixed', Number(c.main_cap || 25)));
    if (c.discount_type === 'percent' && Number(c.max_discount) > 0) cond.push('بحدّ أقصى ' + money('fixed', Number(c.max_discount)));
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
    return '<div class="ac-row" data-ac-story-row><i class="ph ph-instagram-logo"></i><div><b>شارك ستوري واحصل على كوبون قد يصل إلى ' + esc(r) + '</b><br>' + (st || '<small style="color:#6b7280">صوّر ما استلمته منّا، واكتب رأيك، واذكر حسابنا.</small>') + '</div>' +
      (can ? '<button type="button" class="ac-b" data-ac="story">ابدأ</button>' : '') + '</div>';
  }
  function cardRow() { return global.GMTStoreCard ? global.GMTStoreCard.row() : ''; }   /* (ADMIN-Y15) */
  function open() {
    if (!regd()) {
      _after = 'account';
      sheet('store-account', '<h3>حسابي</h3><p class="ac-sub">سجّل حسابك وفعّل الإشعارات لتُحفظ كوبوناتك وهداياك في حسابك وتصلك عروض المتجر.</p>' + cardRow() +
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
      sheet('store-account', '<h3>حسابي</h3><p class="ac-sub">مرحباً ' + esc(r.name || '') + '</p>' + cardRow() +
        '<div class="ac-h"><i class="ph ph-ticket"></i> كوبوناتي (' + cps.length + ')</div>' +
        (cps.length ? cps.map(couponHTML).join('') : '<div class="ac-empty" data-ac-empty>لا توجد كوبونات في حسابك حالياً.</div>') +
        (r.used ? '<div class="ac-note">استعملت ' + r.used + (r.used === 1 ? ' كوبوناً' : ' كوبونات') + ' سابقاً.</div>' : '') +
        '<div class="ac-h"><i class="ph ph-gift"></i> احصل على المزيد</div>' + storyRow(r.story) +
        (ref && ref.on && ref.ok ? '<div class="ac-row"><i class="ph ph-users-three"></i><div><b>رشّح لصديق</b><br><small style="color:#6b7280">يصلك كوبون عندما يستلم صديقك أوّل طلب له.</small></div><button type="button" class="ac-b g" data-ac="ref">رابطي</button></div>' : '') +
        (!(r.story && r.story.on) && !(ref && ref.on) ? '<div class="ac-empty">لا توجد عروض إضافية حالياً.</div>' : ''));
    });
  }

  /* ── الستوري ── */
  /* (STO-D16a · المالك seq 2103 «لازم تفتح عنده تعليمات كيف نشارك ستوري ورابط صفحتنا مباشرة مع الكاميرا ومع تاغ لنا») الزائر بلا حساب
     بيشوف التعليمات والمكافأة فوراً (gmt_story_public — بلا بيانات زبائن) · زرّ كاميرا الستوري · نسخ التاغ · وبعدها «سجّل بالاسم ورقم الهاتف» */
  var _pubHandle = '';
  function pub() {
    return rpc('gmt_story_public', {}).then(function (r) { return r && typeof r === 'object' ? r : { err: true }; });
  }
  function instaCamera() {
    var h = _pubHandle || (_me && _me.story && _me.story.handle) || '';
    var mobile = /Android|iPhone|iPad/i.test((global.navigator && global.navigator.userAgent) || '');
    var web = 'https://instagram.com/' + (h ? encodeURIComponent(h) : '');
    if (!mobile) { if (global.GMTOpenExt) global.GMTOpenExt('https://instagram.com/'); else global.open('https://instagram.com/', '_blank'); return; }
    var left = false, onHide = function () { left = true; };
    doc.addEventListener('visibilitychange', onHide, { once: true });
    global.location.href = 'instagram://story-camera';
    setTimeout(function () { doc.removeEventListener('visibilitychange', onHide); if (!left && !doc.hidden) { if (global.GMTOpenExt) global.GMTOpenExt(web); else global.open(web, '_blank'); } }, 1200);
  }
  function copyTag() {
    var h = _pubHandle || (_me && _me.story && _me.story.handle) || ''; if (!h) return;
    var t = '@' + h;
    try { if (global.navigator.clipboard && global.navigator.clipboard.writeText) { global.navigator.clipboard.writeText(t).then(function () { toast('تم نسخ ' + t, 'success'); }, function () { toast(t, 'success'); }); return; } } catch (_) {}
    toast(t, 'success');
  }
  function story() {
    if (!regd()) {
      _after = 'story';
      sheet('store-story', '<h3>شارك ستوري</h3><p class="ac-sub" data-ac-guest>جارٍ التحميل…</p>');
      return pub().then(function (p) {
        if (!_box) return;
        if (p.err) { sheet('store-story', '<h3>شارك ستوري</h3><p class="ac-sub">تعذّر التحميل — أعد المحاولة.</p><button type="button" class="ac-b g w" data-ac="story">إعادة المحاولة</button>'); return; }
        if (!p.on || !p.handle) { sheet('store-story', '<h3>شارك ستوري</h3><p class="ac-sub">العرض غير متاح حالياً.</p><button type="button" class="ac-b g w" data-ac="close">إغلاق</button>'); return; }
        _pubHandle = String(p.handle); var h = esc(_pubHandle);
        sheet('store-story', '<h3>شارك ستوري واحصل على كوبون قد يصل إلى ' + esc(money(p.discount_type, Number(p.discount_value))) + '</h3>' +
          '<p class="ac-sub">شاركنا تجربتك مع منتجاتنا على ستوري إنستغرام، ونضيف لك كوبون خصم.</p>' +
          '<div class="ac-st" data-ac-step="photo"><b class="n">1</b><div>صوّر المنتج الذي استلمته منّا (صورة أو فيديو قصير).'+
          '<div style="margin-top:8px"><button type="button" class="ac-b" data-ac="photo"><i class="ph ph-camera"></i> صوّر منتجك — والتاغ يُكتب تلقائياً</button><div class="ac-note" style="margin-top:6px">يُكتب @' + h + ' نصّاً على صورتك (وليس ملصق إشارة تفاعلياً)، ونسخناه لك احتياطاً.</div></div></div></div>' +
          '<div class="ac-st" data-ac-step="post"><b class="n">2</b><div>انشره على ستوري حسابك، واكتب رأيك فيه، واذكر حسابنا <b dir="ltr">@' + h + '</b> بالإشارة (منشن).' +
            '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">' +
            '<button type="button" class="ac-b" data-ac="insta-cam"><i class="ph ph-camera"></i> افتح كاميرا الستوري</button>' +
            '<button type="button" class="ac-b g" data-ac="insta-page"><i class="ph ph-instagram-logo"></i> صفحتنا على إنستغرام</button>' +
            '<button type="button" class="ac-b g" data-ac="copy-tag"><i class="ph ph-copy"></i> نسخ @' + h + '</button></div></div></div>' +
          '<div class="ac-st" data-ac-step="reg"><b class="n">3</b><div style="flex:1">بعد نشر الستوري، ادخل إلى المتجر وسجّل بالاسم ورقم الهاتف وفعّل الإشعارات؛ يصلك الكوبون بإشعار ويظهر في حسابك بعد مراجعة الستوري.' +
            '<button type="button" class="ac-b w" style="margin-top:8px" data-ac="reg"><i class="ph ph-user-plus"></i> سجّل بالاسم ورقم الهاتف</button></div></div>');
      });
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
      sheet('store-story', '<h3>شارك ستوري واحصل على كوبون قد يصل إلى ' + esc(money(s.discount_type, Number(s.discount_value))) + '</h3>' +
        '<p class="ac-sub">شاركنا تجربتك على ستوري إنستغرام، وبعد مراجعتها يُضاف الكوبون إلى حسابك.</p>' +
        '<div class="ac-st" data-ac-step="photo"><b class="n">1</b><div>صوّر المنتج الذي استلمته منّا (صورة أو فيديو قصير)'+
        '<div style="margin-top:8px"><button type="button" class="ac-b" data-ac="photo"><i class="ph ph-camera"></i> صوّر منتجك — والتاغ يُكتب تلقائياً</button><div class="ac-note" style="margin-top:6px">يُكتب @' + h + ' نصّاً على صورتك (وليس ملصق إشارة تفاعلياً)، ونسخناه لك احتياطاً.</div></div></div></div>' +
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
  /* (المالك) صوّر منتجك ⇐ التاغ يُكتب تلقائياً على صورة الزبون نفسها ⇐ مشاركة JPEG · النسخ للحافظة احتياط فقط.
     التاغ نصّ على الصورة وليس ملصق «إشارة» تفاعلياً (إنستغرام لا يسمح للمواقع بإضافته). */
  function tagHandle() { return _pubHandle || (_me && _me.story && _me.story.handle) || ''; }
  function rrect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function composeStory(photo, handle) {
    return new Promise(function (res) {
      var W = 1080, H = 1920, c = doc.createElement('canvas'); c.width = W; c.height = H; var g = c.getContext('2d');
      g.fillStyle = '#111'; g.fillRect(0, 0, W, H);
      var sc = Math.max(W / photo.width, H / photo.height), pw = photo.width * sc, ph = photo.height * sc;
      g.drawImage(photo, (W - pw) / 2, (H - ph) / 2, pw, ph);
      var gr = g.createLinearGradient(0, 1200, 0, H); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.78)');
      g.fillStyle = gr; g.fillRect(0, 1200, W, H - 1200);
      var t = '@' + handle; g.font = '800 64px Inter, Tajawal, sans-serif'; g.direction = 'ltr'; g.textAlign = 'center'; g.textBaseline = 'middle';
      var pwid = Math.min(W - 120, g.measureText(t).width + 120), ph2 = 120, px = (W - pwid) / 2, py = 1510;
      g.save(); g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 24; g.fillStyle = '#fff'; rrect(g, px, py, pwid, ph2, ph2 / 2); g.fill(); g.restore();
      g.fillStyle = RED; g.fillText(t, W / 2, py + ph2 / 2 + 3, pwid - 60);
      var done = function () {
        g.fillStyle = '#fff'; g.font = '700 34px Tajawal, Cairo, sans-serif'; g.direction = 'rtl'; g.textAlign = 'left';
        g.fillText('General Media Tech · موزّع كانون المعتمد', 200, 1790, 820);
        c.toBlob(function (b) { res(b); }, 'image/jpeg', 0.92);
      };
      var lg = new Image();
      lg.onload = function () { try { g.save(); rrect(g, 60, 1730, 120, 120, 24); g.clip(); g.drawImage(lg, 60, 1730, 120, 120); g.restore(); } catch (_) {} done(); };
      lg.onerror = done; lg.src = 'logo.png';
    });
  }
  function pickPhoto(b) {
    var h = tagHandle(); if (!h) return;
    var i = doc.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.setAttribute('capture', 'environment'); i.style.display = 'none';
    i.addEventListener('change', function () {
      var f = i.files && i.files[0]; i.remove(); if (!f) return;
      if (b) b.disabled = true;
      var u = URL.createObjectURL(f), im = new Image(), fin = function () { if (b) b.disabled = false; URL.revokeObjectURL(u); };
      im.onload = function () {
        composeStory(im, h).then(function (blob) {
          fin(); if (!blob) { toast('تعذّر تجهيز الصورة — جرّب صورة أخرى', 'error'); return; }
          try { if (global.navigator.clipboard && global.navigator.clipboard.writeText) global.navigator.clipboard.writeText('@' + h).catch(function () {}); } catch (_) {}
          var file = null; try { file = new File([blob], 'gmt-story.jpg', { type: 'image/jpeg' }); } catch (_) {}
          if (file && global.navigator.canShare && global.navigator.canShare({ files: [file] })) { global.navigator.share({ files: [file] }).catch(function () {}); return; }
          var d = URL.createObjectURL(blob), a = doc.createElement('a'); a.href = d; a.download = 'gmt-story.jpg'; doc.body.appendChild(a); a.click(); a.remove();
          setTimeout(function () { URL.revokeObjectURL(d); }, 4000);
          toast('نُزِّلت الصورة وعليها @' + h + ' — افتح كاميرا الستوري وأضفها من المعرض', 'success');
        });
      };
      im.onerror = function () { fin(); toast('تعذّر قراءة الصورة', 'error'); };
      im.src = u;
    });
    doc.body.appendChild(i); i.click();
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


  /* (seq 2098) رابط الستوري من جهاز موظّف ⇐ ورقة «أعطه الكوبون» بملفّ الموظّف gmt-story-staff.js (بينحمّل بس على جهاز فيه جلسة موظّف) */
  function staffDev() { try { return !!JSON.parse(ls('gmt_session') || 'null'); } catch (_) { return false; } }
  function staffStory() {
    if (global.GMTStoryStaff) return global.GMTStoryStaff.open();
    var sc = doc.createElement('script'); sc.src = 'gmt-story-staff.js?v=20261215b1724';
    sc.onload = function () { if (global.GMTStoryStaff) global.GMTStoryStaff.open(); else story(); };
    sc.onerror = function () { story(); };
    doc.head.appendChild(sc);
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
  global.GMTStoreAccount = { open: open, story: story, staffStory: staffStory, close: close, load: load,
    _k: { sheet: sheet, rpc: rpc, esc: esc, money: money, day: day, toast: toast, ls: ls, db: db, box: function () { return _box; } } };
})(window);
