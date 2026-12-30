/* gmt-store-card.js — «بطاقتي» بالمتجر: الرصيد والحركات · رمز الدفع بالفرع · الدفع التلقائي بالسلّة · التنبيهات (ADMIN-Y15/Y16 · المالك seq 3156/3163)
   رابط الموظّف  …store.html#card=<16>&k=<رمز مرّة وحدة>  ⇒ «إضافة البطاقة» ⇒ مفتاح عشوائي بيتولّد على الجهاز (القاعدة بتحفظ بصمته بس).
   QR البطاقة المطبوعة (#card= بلا k) معرّف بس ⇒ بيفتح البطاقة إذا مفعّلة، وإلّا بيقول كيف تتفعّل.
   الدفع: charge(رقم الطلب, ثمن البضاعة) **قبل** إرسال الطلب · نفس الطلب ما بينخصم مرّتين · done() بعد نجاح الطلب.
   كلّ الحساب بالقاعدة (gmt_card_* · tools/sql/admin_y15_card_pay.sql) · نصوص الزبون فصحى · ES5 لأجل iPad القديم */
(function (g) {
  'use strict';
  if (g.GMTStoreCard) return;
  var doc = g.document, KEY = 'gmt_store_card', PEND = 'gmt_store_card_pay', OFF = 'gmt_store_card_off', V = '20261230y15', RED = '#D5001C';
  var me = null, loading = null, box = null, timer = 0, goods = 0;
  function get(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (_) { return null; } }
  function set(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); return true; } catch (_) { return false; } }
  function r2(v) { return Math.round((Number(v) || 0) * 100) / 100; }
  function money(v) { return r2(v).toFixed(2) + ' $'; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function toast(t, k) { try { g.showToast && g.showToast(t, k); } catch (_) {} }
  function rest(v) { try { if (typeof smP === 'function') return smP(r2(v)); } catch (_) {} return money(v); }   /* الباقي بعملة السلّة · رصيد البطاقة دايماً دولار */
  function saved() { var s = get(KEY); return s && /^[A-Za-z0-9_-]{43}$/.test(s.k || '') && /^900010\d{10}$/.test(s.n || '') ? s : null; }
  function last4() { var s = saved(); return s ? s.n.slice(-4) : ''; }
  /* ⇒ جواب القاعدة · null = ما في اتّصال */
  function rpc(fn, body) {
    var d = g.GMT_DB && g.GMT_DB.MAIN; if (!d) return Promise.resolve(null);
    var call = g.fetch(d.url + '/rest/v1/rpc/' + fn, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: d.key, Authorization: 'Bearer ' + d.key }, body: JSON.stringify(body || {}) })
      .then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
    return Promise.race([call, new Promise(function (ok) { setTimeout(function () { ok(null); }, 15000); })]);
  }
  function newKey() {
    var a = new Uint8Array(32), s = ''; g.crypto.getRandomValues(a);
    for (var i = 0; i < 32; i++) s += String.fromCharCode(a[i]);
    return g.btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function art(cb) {   /* رسم البطاقة ومولّد الـQR بيتحمّلوا عند الحاجة */
    if (g.GMTCard) return g.GMTCard.ready().then(function () { cb(g.GMTCard); });
    if (!loading) loading = new Promise(function (res) {
      var s = doc.createElement('script'); s.src = 'gmt-voucher-card.js?v=' + V;
      s.onload = function () { g.GMTCard.ready().then(function () { res(g.GMTCard); }); };
      s.onerror = function () { loading = null; res(null); }; doc.head.appendChild(s);
    });
    return loading.then(function (c) { if (c) cb(c); });
  }
  function load() {
    var s = saved(); if (!s) { me = null; return Promise.resolve(null); }
    return rpc('gmt_card_me', { p_key: s.k }).then(function (r) {
      if (r && r.ok) me = r;
      else if (r && r.why === 'card') { me = null; set(KEY, null); }   /* انوقفت البطاقة أو طلع الجهاز */
      again(); return r;
    });
  }

  /* ── النافذة ── */
  var B = 'display:block;width:100%;min-height:46px;border-radius:10px;font-family:inherit;font-weight:800;font-size:14px;cursor:pointer;margin-top:8px;';
  function btn(act, t, main) { return '<button type="button" data-cd="' + act + '" style="' + B + (main ? 'border:0;background:' + RED + ';color:#fff' : 'border:1px solid #d1d5db;background:#fff;color:#111') + '">' + t + '</button>'; }
  function p(t) { return '<p style="margin:10px 0;font-size:13.5px;line-height:1.8;color:#374151">' + t + '</p>'; }
  function close() { clearInterval(timer); timer = 0; if (box && box.parentNode) box.parentNode.removeChild(box); box = null; }
  function sheet(html, on) {
    close(); box = doc.createElement('div'); box.id = 'gmt-card'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'بطاقة رصيد الشراء'); box.setAttribute('data-gmt-modal', 'store-card');
    box.style.cssText = 'position:fixed;top:0;right:0;bottom:0;left:0;z-index:2147482000;background:rgba(10,12,16,.66);display:flex;align-items:center;justify-content:center;padding:14px;font-family:Tajawal,Cairo,sans-serif;direction:rtl;color:#111';
    box.innerHTML = '<div data-in style="position:relative;background:#fff;border-radius:18px;padding:16px;width:100%;max-width:430px;max-height:94vh;overflow:auto;box-sizing:border-box">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px"><h3 style="margin:0;font-size:17px;font-weight:800">بطاقة رصيد الشراء</h3>' +
      '<button type="button" data-cd="close" aria-label="إغلاق" style="border:0;background:none;min-width:44px;min-height:44px;font-size:22px;line-height:1;color:#6b7280;cursor:pointer">×</button></div>' + html + '</div>';
    box.addEventListener('click', function (e) {
      if (e.target === box) return close();
      var b = e.target.closest ? e.target.closest('[data-cd]') : null; if (!b) return;
      var a = b.getAttribute('data-cd'); if (a === 'close') return close(); if (on) on(a, b);
    });
    doc.body.appendChild(box); return box;
  }
  function wa(t) { var n = g.CONFIG_WA || (typeof CONFIG !== 'undefined' && CONFIG.WHATSAPP_NUMBER) || '', u = 'https://wa.me/' + n + '?text=' + encodeURIComponent(t); if (g.GMTOpenExt) g.GMTOpenExt(u); else g.open(u, '_blank'); }
  function face(num, name) { art(function (C) { var i = box && box.querySelector('[data-face]'); if (i) { i.src = C.front({ code: C.codeOf(num), name: name || '' }).toDataURL('image/png'); i.style.minHeight = '0'; } }); }
  var FACE = '<img data-face alt="بطاقتكم" style="width:100%;display:block;border-radius:14px;background:#1b1c1f;min-height:200px">';

  /* ── الإضافة على الجهاز ── */
  var WHY = { used: 'استُعمل هذا الرابط على جهاز آخر. يُرجى طلب رابط جديد من موظّفنا.', expired: 'انتهت مدّة هذا الرابط. يُرجى طلب رابط جديد من موظّفنا.', link: 'هذا الرابط غير صالح. يُرجى طلب رابط جديد من موظّفنا.',
    blocked: 'هذه البطاقة موقوفة. يُرجى مراسلتنا لإعادة تفعيلها.', devices: 'بلغت البطاقة الحدّ الأقصى للأجهزة (خمسة). يُرجى مراسلتنا.' };
  function needLink(num, msg) {
    sheet(FACE + p(msg || 'تُضاف البطاقة إلى جهازكم برابط خاصّ نرسله إلى رقم الهاتف المسجَّل لديها.') + btn('wa', 'طلب الرابط عبر واتساب', 1), function (a) {
      if (a === 'wa') wa('مرحباً، أرغب بإضافة بطاقة رصيد الشراء إلى جهازي. البطاقة المنتهية بالأرقام ' + num.slice(-4) + '.');
    }); face(num);
  }
  function add(num, token) {
    var key = newKey(), busy = false;
    sheet(FACE + p('تُحفظ البطاقة على هذا الجهاز، فتدفعون من رصيدها في المتجر وفي فروعنا.') + btn('ok', 'إضافة البطاقة إلى جهازي', 1) + btn('close', 'ليس الآن'), function (a, b) {
      if (a !== 'ok' || busy) return; busy = true; b.textContent = 'جارٍ الإضافة…';
      rpc('gmt_card_activate', { p_token: token, p_key: key }).then(function (r) {
        busy = false;
        if (r && r.ok) {
          if (!set(KEY, { k: key, n: r.number })) return needLink(num, 'لا يسمح المتصفّح بحفظ البطاقة (وضع التصفّح الخفيّ). يُرجى فتح المتجر في نافذة عاديّة وطلب رابط جديد.');
          set(OFF, null); toast('أُضيفت البطاقة إلى جهازكم', 'success'); return open();
        }
        if (!r) { b.textContent = 'إضافة البطاقة إلى جهازي'; return toast('تعذّر الاتصال — يُرجى إعادة المحاولة', 'error'); }
        needLink(num, WHY[r.why] || WHY.link);
      });
    }); face(num);
  }
  function fromURL() {
    var m = String(g.location.hash || '').match(/^#card=(\d{16})(?:&k=([A-Za-z0-9_-]{43}))?$/), q = /[?&]open=card(&|$)/.test(g.location.search);
    if (!m && !q) return;
    try { g.history.replaceState(g.history.state, '', g.location.pathname + g.location.search.replace(/([?&])open=card(&|$)/, function (x, a, b) { return b ? a : ''; })); } catch (_) {}   /* الرمز ما بيضلّ بشريط العنوان */
    if (!m) { if (saved()) open(); return; }
    var s = saved(); if (s && s.n === m[1]) return open();
    if (m[2]) add(m[1], m[2]); else needLink(m[1]);
  }

  /* ── بطاقتي: الرصيد · رمز الفرع · الحركات ── */
  var KIND = { add: ['إضافة رصيد', 1], restore: ['إعادة إلى الرصيد', 1], spend: ['خصم', -1], 'void': ['إلغاء رصيد', -1] };
  function when(iso) { var d = new Date(iso), z = function (n) { return ('0' + n).slice(-2); }; return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()) + ' ' + z(d.getHours()) + ':' + z(d.getMinutes()); }
  function movesHTML(r) {
    if (!(r.moves || []).length) return '';
    return '<div style="font-size:13px;font-weight:800;margin:16px 0 4px">حركات البطاقة</div>' + r.moves.map(function (m) {
      var k = KIND[m.kind] || [m.kind, -1];
      return '<div style="display:flex;justify-content:space-between;gap:10px;border-top:1px solid #eef0f2;padding:9px 0;font-size:13px"><span><b>' + esc(k[0]) + '</b>' +
        '<br><span style="color:#6b7280;font-size:12px"><span dir="ltr">' + esc(when(m.at)) + '</span>' + (m.order ? ' · طلب <span dir="ltr">' + esc(m.order) + '</span>' : m.kind === 'spend' ? ' · في الفرع' : '') + '</span></span>' +
        '<b dir="ltr" style="white-space:nowrap;color:' + (k[1] > 0 ? '#15803d' : '#111') + '">' + (k[1] > 0 ? '+' : '−') + money(m.amount) + '</b></div>'; }).join('');
  }
  function pushOn() { return get('gmt_store_card_push') === last4(); }
  function open() {
    var s = saved(); if (!s) return;
    sheet(FACE + '<div style="display:flex;justify-content:space-between;align-items:baseline;margin:12px 2px 0"><span style="font-size:13px;color:#4b5563;font-weight:700">الرصيد المتاح</span><b data-bal dir="ltr" style="font-size:26px">…</b></div>' +
      '<div data-pay style="margin-top:12px;border:1px solid #e5e7eb;border-radius:14px;padding:12px;text-align:center"><div style="font-size:14px;font-weight:800">للدفع في الفرع: اعرضوا هذا الرمز على الموظّف</div>' +
      '<canvas data-qr width="600" height="600" style="width:200px;height:200px;margin:10px auto 4px;display:block"></canvas><b data-code dir="ltr" style="font-size:22px;letter-spacing:3px">…</b><div data-left style="font-size:12px;color:#6b7280;margin-top:2px">&nbsp;</div></div>' +
      '<div data-wait></div>' + (pushOn() ? '' : btn('push', 'تفعيل التنبيهات عند كلّ حركة')) + '<div data-moves></div>' +
      '<div style="display:flex;justify-content:space-between;gap:8px;margin-top:14px;border-top:1px solid #eef0f2;padding-top:6px">' +
      ['drop|إزالة من هذا الجهاز', 'stop|إيقاف البطاقة'].map(function (x) { x = x.split('|'); return '<button type="button" data-cd="' + x[0] + '" style="border:0;background:none;min-height:44px;font-family:inherit;font-size:12.5px;font-weight:700;color:#6b7280;text-decoration:underline;cursor:pointer">' + x[1] + '</button>'; }).join('') + '</div>', act);
    face(s.n, me && me.name); refresh(); code();
  }
  function refresh() {
    return load().then(function (r) {
      if (!box || !box.querySelector('[data-bal]')) return;
      if (r && !r.ok) { close(); return toast('هذه البطاقة لم تعد مفعّلة على هذا الجهاز', 'error'); }
      if (!me) { box.querySelector('[data-bal]').textContent = '—'; return toast('تعذّر تحميل الرصيد — يُرجى التحقّق من الاتصال', 'error'); }
      box.querySelector('[data-bal]').textContent = money(me.balance);
      box.querySelector('[data-moves]').innerHTML = movesHTML(me);
      box.querySelector('[data-wait]').innerHTML = (me.waiting || []).map(function (w) {
        return '<div style="margin-top:8px;border:1px solid #fcd34d;background:#fffbeb;border-radius:12px;padding:10px 12px;font-size:13px;line-height:1.7">خُصم مبلغ <b dir="ltr">' + money(w.amount) + '</b> لطلب لم يكتمل إرساله.' + '<button type="button" data-cd="back" data-o="' + esc(w.order) + '" style="' + B + 'border:1px solid #d1d5db;background:#fff;color:#111">إعادته إلى رصيدي</button></div>'; }).join('');
      if (me.name) face(me.number, me.name);
    });
  }
  function code() {   /* رمز جديد كلّ دقيقتين ونصّ طول ما البطاقة مفتوحة */
    var s = saved(); if (!s || !box) return; clearInterval(timer);
    rpc('gmt_card_show', { p_key: s.k }).then(function (r) {
      var q = box && box.querySelector('[data-qr]'); if (!q) return;
      var c = box.querySelector('[data-code]'), l = box.querySelector('[data-left]');
      if (!r || !r.ok) { c.textContent = '—'; l.innerHTML = '<button type="button" data-cd="code" style="border:0;background:none;min-height:44px;color:' + RED + ';font:inherit;font-weight:800;text-decoration:underline">تعذّر إظهار الرمز — إعادة المحاولة</button>'; return; }
      c.textContent = r.code.slice(0, 4) + ' ' + r.code.slice(4);
      art(function (C) { if (box && box.contains(q)) C.qr(q, 'GMTC:' + r.code); });
      var end = Date.now() + 150000, tick = function () {
        if (!box || !box.contains(q)) return clearInterval(timer);
        var n = Math.ceil((end - Date.now()) / 1000); if (n <= 0) { clearInterval(timer); return doc.hidden ? doc.addEventListener('visibilitychange', function f() { doc.removeEventListener('visibilitychange', f); code(); }) : (refresh(), code()); }
        l.textContent = 'يتجدّد الرمز بعد ' + n + ' ثانية';
      }; tick(); timer = setInterval(tick, 1000);
    });
  }
  function act(a, b) {
    var s = saved(); if (!s) return close();
    if (a === 'code') return code();
    if (a === 'push') return push(b);
    if (a === 'back') { b.disabled = true; return rpc('gmt_card_unpay', { p_key: s.k, p_order: b.getAttribute('data-o') }).then(function (r) { toast(r && r.ok ? 'أُعيد المبلغ إلى رصيدكم' : r && r.why === 'order' ? 'وصلنا هذا الطلب، ويبقى المبلغ مدفوعًا له' : 'تعذّر الاتصال — يُرجى إعادة المحاولة', r && r.ok ? 'success' : 'error'); refresh(); }); }
    if (a === 'drop' || a === 'stop') {   /* تأكيد بالنافذة نفسها */
      return sheet(p(a === 'drop' ? 'تُزال البطاقة من هذا الجهاز فقط، ويبقى رصيدكم محفوظًا. لإضافتها مجدّدًا يلزم رابط جديد من موظّفنا.' : 'تتوقّف البطاقة على جميع الأجهزة، ويبقى رصيدكم محفوظًا. لإعادة تفعيلها يلزم رابط جديد من موظّفنا.') +
        btn('yes', a === 'drop' ? 'إزالة من هذا الجهاز' : 'إيقاف البطاقة', 1) + btn('no', 'رجوع'), function (x) {
        if (x === 'no') return open(); if (x !== 'yes') return;
        if (a === 'drop') { set(KEY, null); me = null; close(); again(); return; }
        rpc('gmt_card_stop', { p_key: s.k }).then(function (r) { if (!r) return toast('تعذّر الاتصال — يُرجى إعادة المحاولة', 'error'); set(KEY, null); me = null; close(); again(); toast('أُوقفت البطاقة، ورصيدكم محفوظ', 'success'); });
      });
    }
  }

  /* ── التنبيهات (نفس اشتراك المتجر) ── */
  function u8(s) { var pad = '===='.slice(0, (4 - s.length % 4) % 4), raw = g.atob((s + pad).replace(/-/g, '+').replace(/_/g, '/')), o = new Uint8Array(raw.length); for (var i = 0; i < raw.length; i++) o[i] = raw.charCodeAt(i); return o; }
  function push(b) {
    var ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    if (!('serviceWorker' in navigator && 'PushManager' in g && 'Notification' in g)) return toast(ios ? 'على أجهزة آيفون: أضيفوا المتجر إلى الشاشة الرئيسية أوّلًا، ثمّ أضيفوا البطاقة من داخله' : 'لا يدعم هذا المتصفّح التنبيهات', 'error');
    var s = saved(), t = b.textContent, stop = function (m) { b.disabled = false; b.textContent = t; toast(m, 'error'); }; b.disabled = true; b.textContent = 'جارٍ التفعيل…';
    g.Notification.requestPermission().then(function (perm) {
      if (perm !== 'granted') return stop('لم يُسمح بالتنبيهات — يمكن السماح بها من إعدادات المتصفّح');
      var d = g.GMT_DB.MAIN;
      return navigator.serviceWorker.getRegistration().then(function (r) { return r || navigator.serviceWorker.register('store-sw.js'); }).then(function () { return navigator.serviceWorker.ready; }).then(function (reg) {
        return reg.pushManager.getSubscription().then(function (x) {
          return x || g.fetch(d.url + '/functions/v1/customer-push', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: d.key, Authorization: 'Bearer ' + d.key }, body: '{"action":"key"}' }).then(function (r) { return r.json(); })
            .then(function (k) { return reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: u8(k.key) }); });
        });
      }).then(function (sub) { var j = sub.toJSON(); return rpc('gmt_card_subscribe', { p_key: s.k, p_endpoint: j.endpoint, p_p256dh: j.keys.p256dh, p_auth: j.keys.auth }); })
        .then(function (r) { if (!r || !r.ok) return stop('تعذّر تفعيل التنبيهات — يُرجى إعادة المحاولة'); set('gmt_store_card_push', last4()); b.parentNode.removeChild(b); toast('سيصلكم تنبيه عند كلّ حركة على البطاقة', 'success'); });
    }).catch(function () { stop('تعذّر تفعيل التنبيهات — يُرجى إعادة المحاولة'); });
  }

  /* ── السلّة: بتنخصم لحالها إذا البطاقة على الجهاز (وبيقدر يطفّيها) ── */
  var plain = '';
  function again() { try { if (typeof renderCartItems === 'function') return renderCartItems(); } catch (_) {} paint(); }   /* المبلغ على زرّ التأكيد كمان */
  function on() { return !!(saved() && me && me.balance > 0 && !get(OFF)); }
  function share(x) { return on() ? r2(Math.min(me.balance, Math.max(0, x))) : 0; }
  function paint(x) {   /* x = ثمن البضاعة بعد الخصم */
    if (x != null) goods = r2(x);
    var el = doc.getElementById('store-use-voucher'), lab = el && el.parentNode; if (!lab) return 0;
    if (!plain) plain = lab.innerHTML;
    if (!saved()) { if (lab.getAttribute('data-card')) { lab.removeAttribute('data-card'); lab.innerHTML = plain; } return 0; }
    var pend = get(PEND), held = !!(pend && pend.goods === goods && !get(OFF)), a = held ? pend.amt : share(goods);
    lab.setAttribute('data-card', '1');
    lab.innerHTML = '<input type="checkbox" id="store-use-voucher" style="margin-top:2px;width:22px;height:22px;accent-color:' + RED + ';flex:none"' + (on() || held ? ' checked' : '') + (me && !(me.balance > 0) && !held ? ' disabled' : '') + '>' +
      '<span style="font-size:13px;font-weight:800;color:#111;flex:1;line-height:1.7">الدفع من بطاقتي <span dir="ltr">•••• ' + last4() + '</span><br><span style="font-size:12.5px;font-weight:700;color:#4b5563">' +
      (held ? 'يُدفع من البطاقة <b dir="ltr" style="color:#111">' + money(a) + '</b>. يُرجى تأكيد الطلب مجدّدًا لإتمامه.' : !me ? 'جارٍ تحميل الرصيد…' : !(me.balance > 0) ? 'لا يوجد رصيد متاح حاليًا.' : a > 0 ? 'يُدفع من البطاقة <b dir="ltr" style="color:#111">' + money(a) + '</b>، ويبقى فيها <b dir="ltr" style="color:#111">' + money(me.balance - a) + '</b>' + (a < goods ? '. الباقي من ثمن البضاعة <b dir="ltr" style="color:#111">' + rest(goods - a) + '</b>' : '') + '. أجرة التوصيل تُدفع عند الاستلام.' : 'الرصيد المتاح <b dir="ltr">' + money(me.balance) + '</b>') + '</span></span>';
    lab.querySelector('input').onchange = function () { set(OFF, this.checked ? null : 1); again(); };
    return a;
  }
  /* قبل إرسال الطلب ⇒ null = بلا بطاقة · { amt, last } = انخصم · { stop: نصّ } = ما منبعت الطلب */
  function charge(order, x) {
    var s = saved(), old = get(PEND); x = r2(x);
    var NET = { stop: 'تعذّر الاتصال ببطاقتكم — يُرجى إعادة المحاولة، أو إلغاء خيار الدفع منها' };
    if (!s) return Promise.resolve(null);
    var same = old && old.order === order && old.goods === x && !get(OFF);
    var first = !old || same ? Promise.resolve({ ok: true }) : rpc('gmt_card_unpay', { p_key: s.k, p_order: old.order });   /* محاولة قديمة ما كملت ⇒ ترجع أوّل */
    return first.then(function (u) {
      if (!u) return NET;
      if (old && !same) {
        if (u.why === 'order' && old.order === order) return rpc('gmt_card_pay', { p_key: s.k, p_order: order, p_amount: old.amt }).then(function (z) { return z && z.ok ? { amt: old.amt, last: last4() } : null; });   /* الطلب نفسه واصل ومدفوع */
        set(PEND, null); if (u.balance != null && me) me.balance = u.balance;
      }
      return (me ? Promise.resolve() : load()).then(function () {
        if (!me && saved() && !get(OFF)) return NET;
        var a = same ? old.amt : share(x); if (!(a > 0)) return null;
        set(PEND, { order: order, goods: x, amt: a });
        return rpc('gmt_card_pay', { p_key: s.k, p_order: order, p_amount: a }).then(function (r) {
          if (!r) return NET;
          if (r.ok) { if (me) me.balance = r.balance; return { amt: a, last: last4() }; }
          set(PEND, null);
          return load().then(function () { return { stop: r.why === 'balance' ? 'تغيّر رصيد بطاقتكم — يُرجى مراجعة المبلغ ثمّ تأكيد الطلب' : r.why === 'card' ? 'البطاقة لم تعد مفعّلة على هذا الجهاز — يُرجى مراجعة السلّة ثمّ تأكيد الطلب' : 'تعذّر الدفع من البطاقة — يُرجى مراجعة السلّة ثمّ تأكيد الطلب' }; });
        });
      });
    });
  }
  function done() { if (get(PEND)) { set(PEND, null); load(); } }
  /* سطر «حسابي» */
  function row() { return saved() ? '<div class="ac-row" data-ac-card><i class="ph ph-credit-card"></i><div><b>بطاقتي <span dir="ltr">•••• ' + last4() + '</span></b><br><small style="color:#6b7280">' + (me ? 'الرصيد المتاح <span dir="ltr">' + money(me.balance) + '</span>' : 'الرصيد والحركات والدفع في الفرع') + '</small></div><button type="button" class="ac-b" data-ac="card">فتح</button></div>' : ''; }

  g.GMTStoreCard = { open: open, paint: paint, charge: charge, done: done, saved: function () { return !!saved(); }, row: row, load: load };
  g.addEventListener('hashchange', fromURL);
  fromURL(); if (saved()) load();
})(window);
