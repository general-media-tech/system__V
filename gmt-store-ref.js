/* ═══ (seq B1326 · STO-D04 + STO-D06) «👥 رشّح لصديق» / «انشره وخذ» — متجر الزبون ═══
   · الزبون المسجّل (بجهاز مفعّل الإشعارات) بياخد رابط شخصي store.html?ref=<كوده> ⇐ مشاركة · نسخ · واتساب
   · الصديق بيفوت من الرابط ⇐ الكود بينحفظ ٣٠ يوم ⇐ أوّل طلب إله (زبون جديد) بيسجّل ترشيح «بالانتظار» (gmt_ref_claim)
   · لمّا الصديق يتسلّم طلبه ⇐ اللي رشّح بياخد كوبون شخصي + إشعار (المهمّة الساعيّة gmt_ref_rewards) — مو لمجرّد النشر
   · الصديق نفسه بياخد هديّة الترحيب العاديّة لمّا يسجّل · النافذة data-gmt-modal (زرّ الرجوع بيسكّرها) · تصميم رسمي بلا إيموجي
   · الإعداد من الكوبونات ⇐ «👥 رشّح لصديق» (gmt_settings.store_referral) — مطفي ⇐ ما بيبيّن شي */
(function (global) {
  'use strict';
  var doc = global.document;
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (_) { return null; } }
  function db() { return global.GMT_DB && global.GMT_DB.MAIN; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function toast(m, t) { try { global.showToast && global.showToast(m, t); } catch (_) {} }
  function rpc(fn, body) {
    var d = db(); if (!d) return Promise.resolve(null);
    return fetch(d.url + '/rest/v1/rpc/' + fn, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: d.key, Authorization: 'Bearer ' + d.key }, body: JSON.stringify(body || {}) })
      .then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
  }

  /* ── الصديق: ?ref= بينحفظ (آخر رابط بيغلب) ── */
  function capture() {
    try {
      var q = (new URLSearchParams(global.location.search).get('ref') || '').replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 12);
      if (q && q !== (mine() || {}).code) ls('gmt_store_ref', JSON.stringify({ c: q, at: Date.now() }));
    } catch (_) {}
  }
  function savedRef() { try { var o = JSON.parse(ls('gmt_store_ref') || 'null'); return o && o.c && Date.now() - o.at < 30 * 864e5 ? o.c : ''; } catch (_) { return ''; } }
  /* بيتنادى بعد ما الطلب يوصل — بلا انتظار ولا رسائل للزبون */
  function claim(phone, orderRef) {
    var c = savedRef(); if (!c) return Promise.resolve(null);
    return rpc('gmt_ref_claim', { p_code: c, p_phone: String(phone || ''), p_ref: String(orderRef || '') }).then(function (r) {
      if (r && (r.ok || /^(already|old_customer|self|missing)$/.test(r.why || ''))) ls('gmt_store_ref', null);
      return r;
    });
  }

  /* ── اللي بيرشّح: رابطه وحالته (من عنوان اشتراك الإشعارات على جهازه) ── */
  var _mine = null, _at = 0;
  function mine() { try { return JSON.parse(ls('gmt_store_refme') || 'null'); } catch (_) { return null; } }
  function load(force) {
    if (!force && _mine && Date.now() - _at < 5 * 60000) return Promise.resolve(_mine);
    var ep = ls('gmt_store_push_ep') || '';
    if (!ep) return Promise.resolve({ on: null, ok: false, why: 'no_push' });
    return rpc('gmt_ref_mine', { p_endpoint: ep }).then(function (r) {
      _mine = r || { on: null, ok: false, why: 'net' }; _at = Date.now();
      if (r && r.ok && r.code) ls('gmt_store_refme', JSON.stringify({ code: r.code }));
      return _mine;
    });
  }
  function base() {
    var b = '';
    try { b = (global.GMT_LINKS && global.GMT_LINKS.base) || ''; if (!/^https?:\/\//.test(b)) b = ''; } catch (_) {}   /* (B1328) كان publicBase (مو موجود) ⇐ بعد الدومين كان الرابط بيضلّ عالعنوان القديم */
    if (!b) b = global.location.origin + global.location.pathname.replace(/[^/]*$/, '');
    return b.replace(/\/?$/, '/');
  }
  function link(code) { return base() + 'store.html?ref=' + encodeURIComponent(code) + '&src=ref'; }
  function mny(v) { v = Math.round((Number(v) || 0) * 100) / 100; if (typeof window.gmtMoney === 'function') { try { var m = window.gmtMoney(v); if (m) return m; } catch (_) {} } return v + '$'; }   /* (seq 2100) عملة العرض */
  function reward(r) { return r.discount_type === 'percent' ? Math.round(r.discount_value) + '%' : mny(r.discount_value); }

  var CSS = '#gmt-ref{position:fixed;inset:0;z-index:2147482000;background:rgba(17,17,17,.5);display:flex;align-items:flex-end;justify-content:center;font-family:Tajawal,Cairo,system-ui,sans-serif;direction:rtl;color:#111}' +
    '#gmt-ref .rf-s{background:#fff;width:100%;max-width:460px;border-radius:18px 18px 0 0;padding:20px 18px calc(18px + env(safe-area-inset-bottom));max-height:92vh;overflow:auto;box-shadow:0 -8px 30px rgba(0,0,0,.12)}' +
    '@media(min-width:700px){#gmt-ref{align-items:center}#gmt-ref .rf-s{border-radius:18px}}' +
    '#gmt-ref h3{margin:0 0 4px;font-size:18px;font-weight:800}#gmt-ref .rf-sub{color:#6b7280;font-size:13px;line-height:1.7;margin:0 0 12px}' +
    '#gmt-ref .rf-steps{display:grid;gap:8px;margin-bottom:12px}#gmt-ref .rf-st{display:flex;gap:10px;align-items:center;border:1px solid #e5e7eb;border-radius:12px;padding:10px 12px;font-size:13px;line-height:1.55}' +
    '#gmt-ref .rf-st i{font-size:20px;color:#D5001C;flex:none}' +
    '#gmt-ref .rf-link{display:flex;border:1px solid #d1d5db;border-radius:10px;overflow:hidden;margin:4px 0 10px}#gmt-ref .rf-link input{flex:1;min-width:0;border:0;padding:10px 12px;font:600 12.5px Inter,sans-serif;direction:ltr;background:#fafafa;color:#111}' +
    '#gmt-ref .rf-btns{display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px}#gmt-ref .rf-b{border:0;border-radius:10px;padding:11px 8px;font:700 13px Tajawal,Cairo,sans-serif;cursor:pointer;background:#D5001C;color:#fff;display:flex;gap:6px;align-items:center;justify-content:center}' +
    '#gmt-ref .rf-b.g{background:#fff;color:#111;border:1px solid #d1d5db}#gmt-ref .rf-x{position:absolute;inset-inline-end:14px;top:12px;border:0;background:none;font-size:22px;cursor:pointer;color:#6b7280}' +
    '#gmt-ref .rf-kpi{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:12px 0}#gmt-ref .rf-kpi div{border:1px solid #e5e7eb;border-radius:10px;padding:8px;text-align:center}#gmt-ref .rf-kpi b{display:block;font-size:20px}#gmt-ref .rf-kpi small{color:#6b7280;font-size:12px}' +
    '#gmt-ref .rf-cp{border:1.5px dashed #D5001C;border-radius:12px;padding:10px;text-align:center;margin-top:8px}#gmt-ref .rf-cp code{display:block;font:800 20px/1.3 Inter,monospace;letter-spacing:2px;direction:ltr}#gmt-ref .rf-cp small{color:#374151;font-size:12px}' +
    '#gmt-ref .rf-note{color:#6b7280;font-size:11.5px;line-height:1.6;margin-top:10px}';
  function css() { if (doc.getElementById('gmt-ref-css')) return; var s = doc.createElement('style'); s.id = 'gmt-ref-css'; s.textContent = CSS; doc.head.appendChild(s); }

  var _box = null;
  function close() { if (_box) { _box.remove(); _box = null; } }
  function sheet(inner) {
    css(); close();
    _box = doc.createElement('div'); _box.id = 'gmt-ref'; _box.setAttribute('data-gmt-modal', 'store-ref');
    _box.innerHTML = '<div class="rf-s" style="position:relative"><button type="button" class="rf-x" data-rf="close" aria-label="إغلاق"><i class="ph ph-x"></i></button>' + inner + '</div>';
    _box.addEventListener('click', function (e) {
      if (e.target === _box) return close();
      var b = e.target.closest && e.target.closest('[data-rf]'); if (!b) return;
      var a = b.getAttribute('data-rf'), u = (_box.querySelector('[data-rf-link]') || {}).value || '';
      if (a === 'close') return close();
      if (a === 'reg') { close(); if (global.GMTStoreOnboard) global.GMTStoreOnboard.open(); return; }
      var txt = 'تسوّق من GMT Shop — منتجات تصوير أصلية، وخذ هديّة ترحيب بأوّل طلب: ' + u;
      if (a === 'share') { if (navigator.share) navigator.share({ title: 'GMT Shop', text: txt }).catch(function () {}); else a = 'copy'; }
      if (a === 'copy') { try { navigator.clipboard.writeText(u); toast('تمّ نسخ الرابط', 'success'); } catch (_) { var i = _box.querySelector('[data-rf-link]'); i.select(); } }
      if (a === 'wa') { var w = 'https://wa.me/?text=' + encodeURIComponent(txt); if (global.GMTOpenExt) global.GMTOpenExt(w); else global.open(w, '_blank'); }
    });
    doc.body.appendChild(_box);
    return _box;
  }
  function open() {
    sheet('<h3>رشّح لصديق</h3><p class="rf-sub">جارٍ التحميل…</p>');
    return load(true).then(function (r) {
      if (!_box) return;
      if (r && r.on === false) { sheet('<h3>رشّح لصديق</h3><p class="rf-sub">العرض غير متاح حالياً.</p>'); return; }
      if (!r || !r.ok) {
        sheet('<h3>رشّح لصديق واحصل على هديّة</h3><p class="rf-sub">سجّل حسابك وفعّل الإشعارات أوّلاً، ليظهر لك رابطك الخاصّ.</p>' +
          '<button type="button" class="rf-b" style="width:100%" data-rf="reg"><i class="ph ph-user-plus"></i> تسجيل</button>');
        return;
      }
      var cps = (r.coupons || []).map(function (c) {
        return '<div class="rf-cp" data-rf-coupon><code>' + esc(c.code) + '</code><small>خصم ' + (c.discount_type === 'percent' ? Math.round(c.discount_value) + '%' : mny(c.discount_value)) +
          (c.expires_at ? ' — صالح حتى ' + esc(String(c.expires_at).slice(0, 10)) : '') + ' · أدخله في خانة الكوبون في السلّة</small></div>';
      }).join('');
      sheet('<h3>رشّح لصديق واحصل على ' + esc(reward(r)) + '</h3>' +
        '<p class="rf-sub">شارك رابطك الخاصّ — عندما يطلب صديقك لأوّل مرّة ويستلم طلبه، يصلك كوبون خصم ' + esc(reward(r)) + (r.min_purchase > 0 ? ' (على طلب بقيمة ' + r.min_purchase + '$ أو أكثر)' : '') + '.</p>' +
        '<div class="rf-steps"><div class="rf-st"><i class="ph ph-share-network"></i><span>شارك الرابط مع أصدقائك</span></div>' +
        '<div class="rf-st"><i class="ph ph-shopping-bag"></i><span>يسجّل صديقك ويحصل على هديّة الترحيب ثمّ يطلب</span></div>' +
        '<div class="rf-st"><i class="ph ph-gift"></i><span>عند استلامه طلبه — يصلك كوبونك بإشعار</span></div></div>' +
        '<div class="rf-link"><input readonly data-rf-link value="' + esc(link(r.code)) + '" aria-label="رابطك الخاصّ"></div>' +
        '<div class="rf-btns"><button type="button" class="rf-b" data-rf="share"><i class="ph ph-share-network"></i> مشاركة</button>' +
        '<button type="button" class="rf-b g" data-rf="wa"><i class="ph ph-whatsapp-logo"></i> واتساب</button>' +
        '<button type="button" class="rf-b g" data-rf="copy"><i class="ph ph-copy"></i> نسخ</button></div>' +
        '<div class="rf-kpi"><div><b data-rf-pending>' + (r.pending || 0) + '</b><small>بالانتظار</small></div><div><b data-rf-done>' + (r.rewarded || 0) + '</b><small>هدايا حصلت عليها</small></div></div>' +
        cps + '<div class="rf-note">المكافأة عن الأصدقاء الجدد (أوّل طلب لهم) — مرّة واحدة لكلّ صديق · تصل بعد الاستلام، ولا يُحتسب الطلب المرتجع.</div>');
    });
  }

  /* ── بطاقة صغيرة بأعلى المتجر للمسجّل (لمّا العرض شغّال) — «لاحقاً» بتخفيها ٧ أيام ·
        المرجع محفوظ لأنّ إعادة رسم القائمة (innerHTML) بتفصلها — متل بطاقة الإشعارات ── */
  var _cardEl = null;
  function put(content, el) { var p = content.querySelector('#notif-prompt.show'); if (p) p.after(el); else content.prepend(el); }
  function card(content) {
    try {
      if (!content) return;
      if (!ls('gmt_store_reg')) return;
      var hid = Number(ls('gmt_store_ref_hide') || 0); if (hid && Date.now() < hid) return;
      if (!ls('gmt_store_push_ep')) return;
      if (_cardEl) { put(content, _cardEl); return; }
      load().then(function (r) {
        if (!r || !r.on || !r.ok || _cardEl) return;
        var el = _cardEl = doc.createElement('div'); el.id = 'gmt-ref-card'; el.setAttribute('data-ref-card', '1');
        el.style.cssText = 'margin-bottom:14px;padding:11px 12px;border:1px solid #e5e7eb;border-inline-start:3px solid #D5001C;border-radius:12px;background:#fff;display:flex;gap:10px;align-items:center;font-family:Tajawal,Cairo,sans-serif';
        el.innerHTML = '<i class="ph ph-users-three" style="font-size:22px;color:#D5001C;flex:none"></i><div style="flex:1;min-width:0"><b style="font-size:13.5px;display:block">رشّح لصديق واحصل على ' + esc(reward(r)) + '</b>' +
          '<small style="color:#6b7280;font-size:12px">عندما يطلب صديقك لأوّل مرّة ويستلم طلبه</small></div>' +
          '<button type="button" data-ref-open style="background:#D5001C;color:#fff;border:0;border-radius:10px;padding:8px 12px;font:700 12.5px Tajawal,Cairo,sans-serif;cursor:pointer">رابطي</button>' +
          '<button type="button" data-ref-later aria-label="لاحقاً" style="border:0;background:none;color:#9ca3af;font-size:18px;cursor:pointer"><i class="ph ph-x"></i></button>';
        el.querySelector('[data-ref-open]').onclick = open;
        el.querySelector('[data-ref-later]').onclick = function () { ls('gmt_store_ref_hide', String(Date.now() + 7 * 864e5)); el.remove(); };
        if (content.isConnected) put(content, el);
      });
    } catch (_) {}
  }

  capture();
  global.GMTStoreRef = { open: open, close: close, claim: claim, card: card, load: load, savedRef: savedRef, link: link };
})(window);
