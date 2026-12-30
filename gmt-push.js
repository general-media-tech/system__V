/* ═══════════════════════════════════════════════════════════════════════════
   gmt-push.js — الإشعارات الفوريّة (Web Push) لنقطة البيع والأوردرات
   (TASK-B0420 · المالك seq 794 «نظام إشعارات متل كل التطبيقات: أوردر · تحديث · عرض · تغيير سعر · فاتورة نقل — للنقطة»)
   الخطّة: docs/دراسة_الإشعارات_الفورية.md · الخلفيّة: Edge Functions push-subscribe/push-dispatch + Triggers (tools/push/).
   قواعد: لا شيء إطلاقاً في صفحات الزبون · الإذن يُطلب من **لمسة** فقط · لا زرّ عائم · الصوت من gmt-sound.js ·
   التطبيق مفتوح ⇒ حدثٌ 'gmt-push' تتفاعل معه الصفحة (تحديث الوارد/العروض/الأسعار/الأوردرات) + صوت + شريط 6 ث.
   ═══════════════════════════════════════════════════════════════════════════ */
(function (global) {
  'use strict';
  if (global.GMTPush) return;
  var doc = global.document, LS = global.localStorage;
  var PUBLIC = !!global.GMT_PUBLIC || /(^|\/)(store|site|search|track_order|guarantee)\.html$/i.test(location.pathname);
  /* (TASK-B0423 · seq 802) مجموعات التفضيلات — مفتاحٌ لكلّ مجموعة يُطفئ كلّ أنواعها (الخادم يقرأ prefs[group]) */
  var KINDS = [['orders', '🛒 الأوردرات (جديد · تأكيد · شحن · وصول · تحصيل · مرتجع · حجز · محادثة)'], ['transfer', '📦 فواتير النقل (واردة · استُلمت · متأخّرة)'], ['offer', '🎁 العروض والباقات'], ['price', '💲 تغيير الأسعار'],
    ['stock', '📥 المخزون (بضاعة واصلة · جرد · منتج جديد)'], ['sales', '🧾 المبيعات والمرتجعات (للأدمن)'], ['money', '💵 المالية (مصاريف · تحويل نقدي · إقفال يومي · عمولات)'], ['store', '⭐ المتجر (تقييمات · توظيف · كفالات)'], ['version', '🔄 تحديثات النظام']];
  /* (NOTIF-X02) أنواع كانت بلا مفتاح ⇐ ما حدا بيقدر يسكّتها. المفاتيح اللي بتنبعت = أسماء الأنواع نفسها (الخادم wants بيفهمها). أخطاء النظام ما إلها مفتاح عمداً */
  var PSEUDO = [['ship', '🚚 الشحن والمشتريات الواصلة (وصلت لشركة الشحن · استلمتها · مرتجع · شحنة مشتريات)', ['carrier_arrived', 'carrier_got', 'carrier_returned', 'po_arrived']],
    ['sale_review', '🧾 كلّ فاتورة بيع لحالها (للأدمن — بتفتح على الموافقة والعمولة)', ['sale_review']],
    ['reports', '📊 التقارير الدوريّة (تقرير المبيعات الأسبوعي · أوردرات عالقة)', ['sales_weekly', 'order_stuck']],
    ['center_late', '🏪 مركز معتمد متأخّر بالدفع أكتر من أسبوع', ['center_late']],
    ['deficit', '⚠️ نقص بالجرد (عجز ٣ قطع أو أكتر · أو قطعة غالية · أو قطعة تالفة)', ['stock_deficit']]];
  var CUE = { order: 'order', order_new: 'order', order_confirmed: 'success', order_shipped: 'truck', order_delivered: 'notify', order_completed: 'cash', order_returned: 'warn',
    transfer: 'truck', transfer_received: 'success', transfer_aging: 'warn', stock_in: 'truck', stock_count: 'notify', stock_deficit: 'warn', product_new: 'notify',
    offer: 'notify', price: 'notify', version: 'update', expense: 'notify', expense_approved: 'success', cash_transfer: 'cash', daily_close: 'notify', settlement: 'notify',
    sale: 'cash', sale_review: 'cash', refund: 'warn', chat: 'notify', review: 'notify', reservation: 'order', job: 'notify', warranty_on: 'success', test: 'success',
    stock_low: 'warn', stock_out: 'warn', order_late: 'warn', sales_low: 'warn', escalate: 'warn',
    carrier_arrived: 'truck', carrier_got: 'truck', carrier_returned: 'warn', po_arrived: 'truck', sales_weekly: 'cash', error_new: 'warn', error_reopened: 'warn', order_stuck: 'warn', center_late: 'warn' };
  function lsGet(k, d) { try { var v = LS.getItem(k); return v == null ? d : v; } catch (_) { return d; } }
  function lsSet(k, v) { try { LS.setItem(k, v); } catch (_) {} }
  function session() { try { return JSON.parse(lsGet('gmt_session', 'null')) || null; } catch (_) { return null; } }
  function db() { return global.GMT_DB && global.GMT_DB.MAIN; }
  function fnUrl() { var d = db(); return d ? d.url + '/functions/v1/push-subscribe' : ''; }
  function anon() { var d = db(); return d ? d.key : ''; }
  /* نفس الطلب (feed · key · subscribe) وهوّ لسّا بالطريق ⇒ نفس الجواب للكلّ، بلا طلب تاني (كان ينكتب «خطر ازدواج» بسجلّ الأخطاء) */
  var FLY = {};
  function call(body) {
    if (['feed', 'key', 'subscribe'].indexOf(body.action) < 0) return send(body);
    var k = JSON.stringify(body); if (FLY[k]) return FLY[k];
    var p = FLY[k] = send(body); var off = function () { if (FLY[k] === p) delete FLY[k]; }; p.then(off, off); return p;
  }
  function send(body) {
    var u = fnUrl(); if (!u) return Promise.resolve({ ok: false, msg: 'إعداد القاعدة غير متاح' });
    return fetch(u, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: anon(), Authorization: 'Bearer ' + anon() }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().catch(function () { return { ok: false, msg: 'ردّ غير مفهوم' }; }); })
      .catch(function () { return { ok: false, msg: 'تعذّر الاتصال — تحقّق من الإنترنت' }; });
  }
  function b64urlToU8(s) { var pad = '='.repeat((4 - s.length % 4) % 4), raw = atob((s + pad).replace(/-/g, '+').replace(/_/g, '/')), o = new Uint8Array(raw.length); for (var i = 0; i < raw.length; i++) o[i] = raw.charCodeAt(i); return o; }
  function isIOS() { return /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); }
  function standalone() { return !!navigator.standalone || (global.matchMedia && matchMedia('(display-mode: standalone)').matches); }
  function platform() { return /Android/i.test(navigator.userAgent) ? 'android' : isIOS() ? 'ios' : 'desktop'; }
  function supported() { return 'serviceWorker' in navigator && 'PushManager' in global && 'Notification' in global; }
  function getReg() { return navigator.serviceWorker.ready; }
  function prefsOf() { try { return JSON.parse(lsGet('gmt_push_prefs', '{}')) || {}; } catch (_) { return {}; } }
  function topicsStored() { try { return JSON.parse(lsGet('gmt_push_topics', '[]')) || []; } catch (_) { return []; } }

  /* الحالة: unsupported · ios-install · denied · off · on */
  async function status() {
    if (PUBLIC) return 'unsupported';
    if (!supported()) return (isIOS() && !standalone()) ? 'ios-install' : 'unsupported';
    if (Notification.permission === 'denied') return 'denied';
    try { var reg = await getReg(), sub = await reg.pushManager.getSubscription(); if (sub && lsGet('gmt_push_on', '') === '1') return 'on'; } catch (_) {}
    return 'off';
  }

  /* الموظّف: حسابه في gmt_users. المالك/الأدمن: لا حساب له (وضعٌ في الواجهة) ⇒ ادّعاءٌ مقيَّد يقبله الخادم لموضوعَي pos/orders فقط */
  function whoAmI() {
    var s = session(); if (s && s.id) return { user_id: String(s.id), username: s.username || '', branch_key: s.branch_key || null };
    var adm = false; try { adm = !!((global.GMTRole && GMTRole.isAdmin && GMTRole.isAdmin()) || sessionStorage.getItem('gmt_admin_mode') === '1'); } catch (_) {}
    if (adm) return { claim: 'admin', username: 'admin', branch_key: (s && s.branch_key) || lsGet('gmt_branch', '') || 'haleb' };
    return null;
  }

  /* (NOTIF-F14) الأدمن: الفرع المحفوظ عالجهاز ممكن يكون تسكّر أو انشال (حمص · الكوراني) ⇒ الخادم كان يرفض التسجيل «فرع غير معروف» والإشعارات توقف بصمت.
     منتأكّد إنّه فرع شغّال، وإلّا حلب (الأدمن بتوصله إشعارات كلّ الفروع بأيّ حال) */
  async function liveBranch(b) {
    if (b === 'haleb') return b;
    try { var d = db(), r = await fetch(d.url + '/rest/v1/inv_columns?select=key_name&is_branch=eq.true&key_name=eq.' + encodeURIComponent(b), { headers: { apikey: anon(), Authorization: 'Bearer ' + anon() } }); if (!r.ok) return b; return (await r.json()).length ? b : 'haleb'; } catch (_) { return b; }
  }

  async function enable(topics) {
    var me = whoAmI(); if (me && me.claim === 'admin') me.branch_key = await liveBranch(me.branch_key); if (!me) return { ok: false, msg: 'سجّل الدخول بحسابك أوّلاً ثمّ فعّل الإشعارات' };
    if (!supported()) return { ok: false, msg: 'جهازك أو متصفّحك لا يدعم الإشعارات' };
    var perm = await Notification.requestPermission();
    if (perm !== 'granted') return { ok: false, msg: 'لم يُمنح الإذن — يمكنك السماح من إعدادات الموقع في المتصفّح' };
    var keyRes = lsGet('gmt_push_vapid', '') ? { ok: true, key: lsGet('gmt_push_vapid', '') } : await call({ action: 'key' });
    if (!keyRes.ok || !keyRes.key) return { ok: false, msg: keyRes.msg || 'تعذّر جلب مفتاح الإشعارات' };
    lsSet('gmt_push_vapid', keyRes.key);
    var reg = await getReg(), sub = await reg.pushManager.getSubscription();
    if (!sub) { try { sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64urlToU8(keyRes.key) }); } catch (e) { return { ok: false, msg: 'تعذّر الاشتراك: ' + ((e && e.message) || 'خطأ') }; } }
    var all = topicsStored(); (me.claim === 'admin' ? ['pos', 'orders', 'admin'] : (topics || ['pos'])).forEach(function (t) { if (all.indexOf(t) === -1) all.push(t); });
    var j = sub.toJSON(), body = Object.assign({ action: 'subscribe', sub: { endpoint: j.endpoint, keys: j.keys }, topics: all, prefs: prefsOf(), platform: platform() }, me);
    var r = await call(body);
    if (!r.ok) return { ok: false, msg: r.msg || 'تعذّر تسجيل الجهاز' };
    lsSet('gmt_push_on', '1'); lsSet('gmt_push_sync', String(Date.now())); lsSet('gmt_push_topics', JSON.stringify(all));
    try { var ctl = (reg.active || navigator.serviceWorker.controller); if (ctl) ctl.postMessage({ type: 'gmt-push-cfg', cfg: { fn: fnUrl(), anon: anon(), vapid: keyRes.key, sub: { user_id: me.user_id, claim: me.claim, username: me.username, branch_key: me.branch_key, topics: all, prefs: prefsOf(), platform: platform() }, old: { endpoint: j.endpoint, auth: j.keys.auth } } }); } catch (_) {}
    return { ok: true };
  }
  async function disable() {
    try { var reg = await getReg(), sub = await reg.pushManager.getSubscription();
      if (sub) { var j = sub.toJSON(); await call({ action: 'unsubscribe', endpoint: j.endpoint, auth: j.keys.auth }); await sub.unsubscribe(); } } catch (_) {}
    lsSet('gmt_push_on', ''); return { ok: true };
  }
  async function currentSub() { var reg = await getReg(), sub = await reg.pushManager.getSubscription(); if (!sub) return null; var j = sub.toJSON(); return { endpoint: j.endpoint, auth: j.keys.auth }; }
  async function setPref(kind, on) { var m = {}; m[kind] = !!on; return setPrefs(m); }
  async function setPrefs(map) {   /* كم مفتاح سوا = طلب واحد */
    var p = prefsOf(); Object.keys(map || {}).forEach(function (k) { p[k] = !!map[k]; }); lsSet('gmt_push_prefs', JSON.stringify(p));
    try { var s = await currentSub(); if (s) await call({ action: 'prefs', at: Date.now(), endpoint: s.endpoint, auth: s.auth, prefs: p }); } catch (_) {}
  }
  async function feed() { var s = await currentSub(); if (!s) return { ok: false, items: [] }; return call({ action: 'feed', endpoint: s.endpoint, auth: s.auth }); }
  function ago(iso) { try { var m = Math.round((Date.now() - new Date(iso).getTime()) / 60000); return m < 1 ? 'الآن' : m < 60 ? 'قبل ' + m + ' د' : m < 1440 ? 'قبل ' + Math.round(m / 60) + ' س' : 'قبل ' + Math.round(m / 1440) + ' يوم'; } catch (_) { return ''; } }
  /* (المالك seq 2236 «🚨 خطأ حرج HTTP 429 push-subscribe — تجارب كثيرة»): الخادم يحدّ «تجربة إشعار» بـ٣/ساعة وبيردّ 429 ⇒ gmt-core بيسجّلها خطأً حرجاً.
     الجهاز بيعدّ تجاربه محلّياً ويرفض الرابعة برسالة واضحة بدون طلب شبكة ⇒ لا 429 ولا تنبيه تيليغرام. */
  var TEST_MAX = 3, TEST_WIN = 3600000;
  function testQuota() {
    var now = Date.now(), a = [];
    try { a = (JSON.parse(lsGet('gmt_push_tests', '[]')) || []).filter(function (t) { return now - t < TEST_WIN; }); } catch (_) { a = []; }
    return { list: a, left: Math.max(0, TEST_MAX - a.length), waitMin: a.length >= TEST_MAX ? Math.max(1, Math.ceil((TEST_WIN - (now - a[0])) / 60000)) : 0 };
  }
  async function test() {
    var s = await currentSub(); if (!s) return { ok: false, msg: 'الجهاز غير مشترك' };
    var q = testQuota();
    if (!q.left) return { ok: false, err: 'rate', msg: 'جرّبت ٣ مرّات هالساعة — جرّب بعد ' + q.waitMin + ' دقيقة' };
    q.list.push(Date.now()); lsSet('gmt_push_tests', JSON.stringify(q.list));
    return call({ action: 'test', endpoint: s.endpoint, auth: s.auth });
  }
  /* مزامنة أسبوعيّة (أو عند تغيّر الحساب/الفرع) — تُبقي last_seen_at وتنقل الاشتراك للمستخدم الجديد */
  async function resync() {
    if (PUBLIC || !supported() || lsGet('gmt_push_on', '') !== '1') return;
    var me = whoAmI(); if (!me) return;
    var last = Number(lsGet('gmt_push_sync', '0')), who = (me.user_id || me.claim) + '|' + me.branch_key;
    if (Date.now() - last < 7 * 86400000 && lsGet('gmt_push_who', who) === who) { lsSet('gmt_push_who', who); return; }
    lsSet('gmt_push_who', who); var r = await enable(topicsStored().length ? topicsStored() : ['pos']); if (!r.ok) lsSet('gmt_push_sync', String(Date.now() - 6 * 86400000));
  }

  /* ── الواجهة ── */
  var CSS = '#gmt-push-ov{position:fixed;inset:0;z-index:2147482600;background:rgba(15,18,25,.5);display:grid;place-items:center;padding:12px;direction:rtl;font-family:Cairo,Tajawal,Tahoma,sans-serif}' +
    '#gmt-push-ov .bx{width:100%;max-width:420px;max-height:90vh;overflow:auto;background:#fff;border-radius:20px;padding:16px;box-sizing:border-box}' +
    '#gmt-push-ov h3{margin:0 0 8px;font-size:17px}#gmt-push-ov p{margin:6px 0;font-size:13px;color:#4b5563;line-height:1.7}' +
    '#gmt-push-ov .go{width:100%;margin-top:8px;background:#D5001C;color:#fff;border:0;border-radius:12px;padding:12px;font:inherit;font-weight:800;font-size:14px;cursor:pointer}#gmt-push-ov .go.sec{background:#f1f5f9;color:#0f172a}' +
    '#gmt-push-ov label.tg{display:flex;align-items:center;gap:10px;padding:9px 4px;border-bottom:1px solid #f1f5f9;font-size:13.5px;font-weight:700}#gmt-push-ov label.tg input{flex:0 0 18px;width:18px;height:18px;accent-color:#D5001C}' +
    '#gmt-push-ov .msg{min-height:1.2em;font-size:12.5px;font-weight:800;color:#b91c1c;margin-top:6px}#gmt-push-ov .msg.ok{color:#067647}';
  function ensureCss() { if (!doc.getElementById('gmt-push-css')) { var s = doc.createElement('style'); s.id = 'gmt-push-css'; s.textContent = CSS; doc.head.appendChild(s); } }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  async function openPanel(topics) {
    if (PUBLIC) return; ensureCss();
    var old = doc.getElementById('gmt-push-ov'); if (old) { if (old._gmtClose) old._gmtClose(); else old.remove(); }
    var ov = doc.createElement('div'); ov.id = 'gmt-push-ov'; ov.setAttribute('data-nosound', ''); ov.setAttribute('data-gmt-modal', '');   /* رجوع الهاتف بيسكّرها (seq 2444) */
    ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-labelledby', 'gmt-push-h');
    var onKey = function (e) { if (e.key === 'Escape') { e.stopPropagation(); closeOv(); } }, closeOv = function () { doc.removeEventListener('keydown', onKey, true); ov.remove(); };
    doc.addEventListener('keydown', onKey, true); ov._gmtClose = closeOv;
    async function paint() {
      var st = await status(), h = '<div class="bx"><h3 id="gmt-push-h">🔔 الإشعارات</h3>';
      if (st === 'unsupported') h += '<p>جهازك أو متصفّحك لا يدعم الإشعارات — استعمل Chrome على أندرويد أو الكمبيوتر.</p>';
      else if (st === 'ios-install') h += '<p>على آيفون تعمل الإشعارات فقط للتطبيق المثبَّت:</p><p>١) زرّ المشاركة ⇐ ٢) «أضف إلى الشاشة الرئيسية» ⇐ ٣) افتح GMT من الأيقونة ثمّ اضغط «فعّل الإشعارات». (يتطلّب iOS 16.4 أو أحدث)</p>';
      else if (st === 'denied') h += '<p>الإذن مرفوض من المتصفّح. افتح إعدادات الموقع ⇐ الإشعارات ⇐ «سماح» ثمّ أعد فتح هذه النافذة.</p>';
      else if (st === 'off') h += '<p>فعّل الإشعارات لتصلك الأوردرات والعروض وتغيّر الأسعار وفواتير النقل <b>حتى والتطبيق مغلق</b>.</p><button class="go" data-en>🔔 فعّل الإشعارات</button>';
      else { var p = prefsOf(); h += '<p>✅ مفعَّلة على هذا الجهاز. اختر ما يصلك:</p>' + KINDS.map(function (k) { return '<label class="tg"><input type="checkbox" data-k="' + k[0] + '"' + (p[k[0]] === false ? '' : ' checked') + '>' + esc(k[1]) + '</label>'; }).join('') +
        PSEUDO.map(function (g) { return '<label class="tg"><input type="checkbox" data-kg="' + g[0] + '"' + (g[2].some(function (x) { return p[x] === false; }) ? '' : ' checked') + '>' + esc(g[1]) + '</label>'; }).join('') +
        (Object.keys(p).some(function (x) { return p[x] === false; }) ? '<button class="go sec" data-all-on>فعّل كلّ الأنواع</button>' : '') +
        '<p data-quiet>🌙 من الساعة 11 مساءً إلى 8 صباحاً بيوصلك المستعجل بس: أوردر جديد · تأكيد الزبون · فاتورة نقل · محادثة زبون. الباقي بيوصل الصبح.</p>' + '<button class="go sec" data-test>أرسل إشعار تجربة</button><button class="go sec" data-off>أوقف الإشعارات على هذا الجهاز</button><h3 style="margin-top:14px">🕘 آخر الإشعارات</h3><div data-feed style="font-size:13px;color:#6b7280">جارٍ التحميل…</div>'; }
      h += '<div class="msg" data-msg></div><button class="go sec" data-close>إغلاق</button></div>'; ov.innerHTML = h;
      var $ = function (q) { return ov.querySelector(q); }, say = function (t, ok) { var m = $('[data-msg]'); if (m) { m.textContent = t; m.className = 'msg' + (ok ? ' ok' : ''); } };
      $('[data-close]').onclick = closeOv;
      if ($('[data-en]')) $('[data-en]').onclick = async function () { say('جارٍ التفعيل…', true); var r = await enable(topics || ['pos']); if (r.ok) { try { global.GMTSound && GMTSound.play('success'); } catch (_) {} paint(); } else say(r.msg); };
      if ($('[data-test]')) $('[data-test]').onclick = async function () { say('جارٍ الإرسال…', true); var r = await test(); say(r.ok ? 'أُرسل إشعار التجربة — انتظر ثوانٍ' : (r.msg || 'تعذّر الإرسال'), r.ok); };
      if ($('[data-off]')) $('[data-off]').onclick = async function () { await disable(); paint(); };
      ov.querySelectorAll('input[data-k]').forEach(function (i) { i.onchange = function () { setPref(i.getAttribute('data-k'), i.checked); }; });
      ov.querySelectorAll('input[data-kg]').forEach(function (i) { i.onchange = async function () { var g = PSEUDO.filter(function (x) { return x[0] === i.getAttribute('data-kg'); })[0], m = {}; g[2].forEach(function (k) { m[k] = i.checked; }); await setPrefs(m); paint(); }; });
      if ($('[data-all-on]')) $('[data-all-on]').onclick = async function () { var m = {}, p = prefsOf(); KINDS.forEach(function (k) { m[k[0]] = true; }); PSEUDO.forEach(function (g) { g[2].forEach(function (k) { m[k] = true; }); }); Object.keys(p).forEach(function (k) { m[k] = true; }); await setPrefs(m); paint(); };
      var fd = $('[data-feed]'); if (fd) feed().then(function (r) {
        var it = (r && r.items) || []; if (!it.length) { fd.textContent = 'لا إشعارات خلال الأيّام السبعة الماضية.'; return; }
        fd.innerHTML = it.map(function (x) { return '<a href="' + esc(x.u || '#') + '" style="display:block;padding:9px 4px;border-bottom:1px solid #f1f5f9;text-decoration:none;color:#111"><div style="font-weight:800;font-size:13px">' + esc(x.t) + '</div><div style="font-size:12px;color:#4b5563">' + esc(x.b) + '</div><div style="font-size:10.5px;color:#9ca3af">' + esc(ago(x.at)) + '</div></a>'; }).join('');
      });
    }
    ov.addEventListener('click', function (e) { if (e.target === ov) closeOv(); });
    doc.body.appendChild(ov); await paint();
  }
  /* السطر التعريفي: مرّةً كلّ 7 أيّام إن كانت الحالة off/ios-install — شريطٌ علويّ لا عائم */
  async function mountCTA(topics) {
    if (PUBLIC) return;
    try {
      var st = await status(); if (st !== 'off' && st !== 'ios-install') return;
      if (Date.now() - Number(lsGet('gmt_push_cta', '0')) < 7 * 86400000) return;
      ensureCss(); var b = doc.createElement('div'); b.id = 'gmt-push-cta'; b.setAttribute('data-nosound', '');
      b.style.cssText = 'background:#111;color:#fff;font:700 12.5px Cairo,sans-serif;padding:8px 12px;display:flex;gap:8px;align-items:center;direction:rtl';
      b.innerHTML = '<span style="flex:1">🔔 فعّل الإشعارات لتصلك الأوردرات وفواتير النقل حتى والتطبيق مغلق</span><button data-y style="background:#D5001C;color:#fff;border:0;border-radius:8px;padding:5px 10px;font:inherit;cursor:pointer">فعّل</button><button data-n style="background:transparent;color:#cbd5e1;border:0;font:inherit;cursor:pointer">لاحقاً</button>';
      b.querySelector('[data-y]').onclick = function () { b.remove(); openPanel(topics); };
      b.querySelector('[data-n]').onclick = function () { lsSet('gmt_push_cta', String(Date.now())); b.remove(); };
      doc.body.insertBefore(b, doc.body.firstChild);
    } catch (_) {}
  }

  /* ── استقبال ما يصل من عامل الخدمة ── */
  function strip(d) {
    try {
      var s = doc.getElementById('gmt-push-strip'); if (s) s.remove();
      s = doc.createElement('div'); s.id = 'gmt-push-strip'; s.setAttribute('data-nosound', '');
      s.style.cssText = 'position:sticky;top:0;z-index:2147482400;background:#D5001C;color:#fff;font:800 13px Cairo,sans-serif;padding:8px 12px;direction:rtl;cursor:pointer';
      s.textContent = (d.t || '') + ' — ' + (d.b || ''); s.onclick = function () { s.remove(); global.dispatchEvent(new CustomEvent('gmt-push-open', { detail: { u: d.u } })); };
      doc.body.insertBefore(s, doc.body.firstChild); setTimeout(function () { try { s.remove(); } catch (_) {} }, 6000);
    } catch (_) {}
  }
  /* صوتٌ واحد للحدث نفسه عبر كلّ التبويبات (٨ث) */
  function sndOnce(k) {
    try {
      var v = JSON.parse(localStorage.getItem('gmt_snd_once') || '{}'), n = Date.now();
      if (v.k === k && n - v.t < 8000) return false;
      localStorage.setItem('gmt_snd_once', JSON.stringify({ k: k, t: n }));
    } catch (_) {}
    return true;
  }
  if (!PUBLIC && 'serviceWorker' in navigator) {
    navigator.serviceWorker.addEventListener('message', function (e) {
      var m = e.data || {};
      if (m.type === 'gmt-push' && m.d) {
        global.dispatchEvent(new CustomEvent('gmt-push', { detail: m.d }));
        /* (TASK-A0566) الصفحة المخفيّة لا تُصدر صوتاً (إشعار الهاتف له صوته ⇒ كان صوتين) · وتبويبان ظاهران ⇒ صوتٌ واحد */
        global.__gmtPushSndAt = Date.now();
        try {
          var key = CUE[m.d.k] || 'notify';
          if (doc.visibilityState === 'visible' && sndOnce('push|' + (m.d.tag || m.d.k || '') + '|' + (m.d.t || '') + '|' + (m.d.b || ''))) {
            if (global.GMTAudio) { if (!(GMTAudio.emit && GMTAudio.emit(key, { force: true }))) GMTAudio.play(key, { force: true }); }
          }
        } catch (_) {}
        strip(m.d);
      } else if (m.type === 'gmt-push-open') global.dispatchEvent(new CustomEvent('gmt-push-open', { detail: { u: m.u } }));
    });
    doc.addEventListener('visibilitychange', function () { if (doc.visibilityState === 'visible') { try { navigator.serviceWorker.ready.then(function (r) { r.active && r.active.postMessage({ type: 'gmt-badge-clear' }); }); } catch (_) {} } });
    if (doc.readyState === 'complete') setTimeout(resync, 3000); else global.addEventListener('load', function () { setTimeout(resync, 3000); });
  }
  global.GMTPush = { feed: feed, status: status, enable: enable, disable: disable, setPref: setPref, setPrefs: setPrefs, test: test, resync: resync, openPanel: openPanel, mountCTA: mountCTA, KINDS: KINDS };
})(window);
