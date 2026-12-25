/* gmt-perms.js — (HOME-F05 · المالك seq 2681 «أوّل ما ينزّلوا التطبيق ياخد كلّ الصلاحيات مرّة وحدة») أذونات الجهاز
   الكاميرا · المايك · الإشعارات · الموقع: شاشة وحدة، كبسة وحدة، والجهاز بيسأل عن كلّ واحد ورا التاني.
   بتطلع لحالها مرّة وحدة بعد تثبيت التطبيق (standalone) لموظّف داخل بحسابه — وبأيّ وقت من «إعدادات الأجهزة».
   الكاميرا من GMTCamera والمايك من GMTMic (ما في فتح مباشر) · ما بينحفظ ولا صوت ولا صورة ولا موقع. */
(function (g) {
  'use strict';
  if (g.GMTPerms) return;
  var doc = document, KEY = 'gmt_perms_v1', M = null;
  var L = [['camera', 'camera', 'الكاميرا', 'لمسح الباركود وتصوير القطع والمرتجع'], ['mic', 'mic', 'المايك', 'للبحث بالصوت والكلام مع عقل النظام'], ['push', 'bell', 'الإشعارات', 'أوردر جديد · نقل واصل · ردّ الإدارة'], ['geo', 'pin', 'الموقع', 'لتسجيل مكان الدخول ومكان التسليم']];
  function can(k) { var n = g.navigator; return k === 'camera' ? !!(g.GMTCamera && g.GMTCamera.supported()) : k === 'mic' ? !!(g.GMTMic && g.GMTMic.allow && (g.SpeechRecognition || g.webkitSpeechRecognition)) : k === 'push' ? 'Notification' in g : !!n.geolocation; }
  async function state(k) {
    if (!can(k)) return 'none';
    if (k === 'push') return Notification.permission === 'default' ? 'ask' : Notification.permission;
    try { var r = await g.navigator.permissions.query({ name: k === 'camera' ? 'camera' : k === 'mic' ? 'microphone' : 'geolocation' }); return r.state === 'prompt' ? 'ask' : r.state; } catch (_) { return 'ask'; }
  }
  async function ask(k) {
    try {
      if (k === 'camera') { var s = await g.GMTCamera.open({ owner: 'perms' }); g.GMTCamera.stop(s); return 'granted'; }
      if (k === 'mic') { var m = await g.GMTMic.allow(); return m ? 'granted' : 'denied'; }
      if (k === 'push') { if (g.GMTPush && g.GMTPush.enable) { var r = await g.GMTPush.enable(); return r && r.ok ? 'granted' : Notification.permission === 'granted' ? 'granted' : 'denied'; } return (await Notification.requestPermission()) === 'granted' ? 'granted' : 'denied'; }
      return await new Promise(function (ok) { g.navigator.geolocation.getCurrentPosition(function () { ok('granted'); }, function (e) { ok(e && e.code === 1 ? 'denied' : 'granted'); }, { timeout: 8000, maximumAge: 6e5 }); });
    } catch (e) { return e && e.gmtWhy === 'nodevice' ? 'none' : 'denied'; }
  }
  var T = { granted: ['مسموح', '#166534'], denied: ['ممنوع', '#b91c1c'], ask: ['ما انسأل بعد', '#5b6472'], none: ['مو موجود بهالجهاز', '#5b6472'] };
  function row(x, s) { return '<div data-perm="' + x[0] + '" data-s="' + s + '" style="display:flex;gap:12px;align-items:center;padding:12px 0;border-top:1px solid #eef1f5"><i data-icon="' + x[1] + '" data-icon-size="24"></i><span style="flex:1;min-width:0"><b>' + x[2] + '</b><br><small style="color:#5b6472">' + x[3] + '</small></span><b style="color:' + T[s][1] + ';white-space:nowrap">' + T[s][0] + '</b></div>'; }
  async function paint() { if (!M) return []; var S = await Promise.all(L.map(function (x) { return state(x[0]); })), b = M && M.body.querySelector('[data-perms]'); if (b) { b.innerHTML = L.map(function (x, i) { return row(x, S[i]); }).join(''); try { g.GMTIcon && g.GMTIcon.paint && g.GMTIcon.paint(b); } catch (_) {} } return S; }
  function note(t) { var n = M && M.body.querySelector('[data-perm-note]'); if (n) n.textContent = t; }
  async function all(btn) {
    if (btn) btn.disabled = true;
    for (var i = 0; i < L.length; i++) {   /* ورا بعض: الجهاز بيعرض سؤال واحد بالمرّة */
      if (!M) break; if ((await state(L[i][0])) !== 'ask') continue; note('عم يسأل عن ' + L[i][2] + '. اكبس «سماح».'); var r = await ask(L[i][0]), el = M && M.body.querySelector('[data-perm="' + L[i][0] + '"]'); if (el) el.outerHTML = row(L[i], r);
    }
    mark(); if (btn) btn.disabled = false; var bad = M ? [].map.call(M.body.querySelectorAll('[data-s="denied"]'), function (e) { return e.querySelector('b').textContent; }) : [];
    note(bad.length ? 'ضلّ ممنوع: ' + bad.join(' · ') + '. افتح إعدادات الجهاز ⇐ التطبيقات ⇐ النظام ⇐ الأذونات واسمح.' : 'كلّه جاهز.');
  }
  function mark() { try { g.localStorage.setItem(KEY, String(Date.now())); } catch (_) {} }
  function open() {
    if (M) return M;
    M = g.GMTModal.open({ title: 'أذونات الجهاز', size: 'sm', id: 'gmt-perms', body: '<p style="margin:0 0 8px">مرّة وحدة بس، حتى ما يوقفك الجهاز بنصّ الشغل.</p><div data-perms></div><p data-perm-note role="status" style="margin:12px 0 0;font-weight:800;min-height:1.5em"></p>',
      footer: [{ text: 'اسمح للكلّ', id: 'gmt-perms-all', kind: 'primary', keepOpen: true, onClick: function (m) { all(m.footer.querySelector('#gmt-perms-all')); } }, { text: 'بعدين' }], onClose: function () { M = null; mark(); } });
    paint(); return M;
  }
  function staff() { try { if (g.GMTRole && g.GMTRole.isAdmin()) return true; } catch (_) {} try { var s = JSON.parse(g.localStorage.getItem('gmt_session') || 'null'); return !!(s && (s.id != null || s.username)); } catch (_) { return false; } }
  function app() { try { return g.matchMedia('(display-mode: standalone)').matches || g.navigator.standalone === true; } catch (_) { return false; } }
  /* لحالها: التطبيق مثبّت + داخل بحسابه + ولا نافذة مفتوحة + ما طلعت قبل + في شي لسّا ما انسأل */
  async function auto() {
    if (!app() || !staff() || !g.GMTModal || g.localStorage.getItem(KEY)) return false;
    if (doc.querySelector('[data-gmt-modal],[aria-modal="true"],#gmt-intro')) { setTimeout(auto, 4000); return false; }
    var S = await Promise.all(L.map(function (x) { return state(x[0]); })); if (S.indexOf('ask') < 0) { mark(); return false; }
    open(); return true;
  }
  g.GMTPerms = { open: open, auto: auto, state: state };
  if (!g.GMT_PERMS_MANUAL) setTimeout(function () { auto().catch(function () {}); }, 6000);
})(window);
