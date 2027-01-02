/* gmt-devices.js — أجهزة المحلّ كجزء من النظام (LNS-F90 · المالك 3293 · 3301 «يتعرّف لحاله على الآيباد وعلى كل الأجهزة»)
   · أوّل مسحة بأيّ جهاز ⇒ القارئ بيتسجّل لحاله عند الإدارة (اسم الفرع والموظّف)، بلا ما حدا يسمّيه. اسم مكتوب بالإيد ما بينلمس.
   · آيباد ما عليه قارئ معروف ⇒ سطر «وصّل قارئ الباركود» فوق المنتجات لحاله. «بعدين» بيخبّيه ٣ أيام.
   · open('scan' | 'print' | '') ⇒ الوصل وكلّ الإعدادات بنافذة وحدة، بلا صفحة تانية ولا إنترنت: الآيباد القديم (old/) ما بيفتح صفحات الأجهزة العاديّة.
   الآيباد ما بيخلّي أيّ موقع يفتح البلوتوث لحاله: أوّل وصلة من إعدادات الآيباد، وبعدها بيرجع ينوصل لحاله. */
(function (g) {
  'use strict';
  if (g.GMTDevices || !g.document) return;
  var doc = g.document, TEST = 'GMT-2026', LATER = 'gmt_scan_later', REG = 'gmt_scanner_reg', M = null;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function get(k) { try { return g.localStorage.getItem(k) || ''; } catch (_) { return ''; } }
  function put(k, v) { try { g.localStorage.setItem(k, v); } catch (_) { /* تخزين مقفول */ } }
  function obj(k) { try { return JSON.parse(get(k) || 'null') || {}; } catch (_) { return {}; } }
  function ipad() { var n = g.navigator || {}, u = n.userAgent || ''; return /iPad/.test(u) || (/Macintosh/.test(u) && n.maxTouchPoints > 1); }
  function info() { return g.GMTWedge ? g.GMTWedge.info() : null; }
  function when(t) { var d = new Date(t), p = function (n) { return (n < 10 ? '0' : '') + n; }; return isNaN(d) ? '' : d.getDate() + '/' + (d.getMonth() + 1) + ' الساعة ' + p(d.getHours()) + ':' + p(d.getMinutes()); }

  /* ── التسجيل لحاله ── */
  function devId() { var d = get('gmt_scanner_dev'); if (!d) { d = 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); put('gmt_scanner_dev', d); } return d; }
  function register() {
    var db = (g.GMT_DB && g.GMT_DB.MAIN) || {}, i = info(), s = obj('gmt_session'), b = obj('gmt_branch'), u = g.navigator.userAgent || ''; if (!i || !db.url || get(REG)) return Promise.resolve(false);
    var by = s.display_name || s.username || get('gmt_operator_name') || '', who = [b.name || b.key || '', by].filter(Boolean).join(' · '); if (!who) return Promise.resolve(false);
    var row = { no: '', who: who, device: ipad() ? 'آيباد' : /iPhone/.test(u) ? 'آيفون' : /Android/.test(u) ? 'موبايل أندرويد' : /Windows/.test(u) ? 'كمبيوتر ويندوز' : 'كمبيوتر', conn: ipad() ? 'phone' : '', model: '', end: i.end || '', arabic: !!i.arabic, at: new Date().toISOString(), by: by, auto: true };
    /* ignore-duplicates: اسم كتبه حدا بإيده بيضلّ */
    return g.fetch(db.url + '/rest/v1/gmt_settings?on_conflict=key', { method: 'POST', headers: { apikey: db.key, Authorization: 'Bearer ' + db.key, 'Content-Type': 'application/json', Prefer: 'resolution=ignore-duplicates,return=minimal' }, body: JSON.stringify({ key: 'scanner_dev:' + devId(), value: JSON.stringify(row) }) })
      .then(function (r) { if (r.ok) put(REG, '1'); return r.ok; }).catch(function () { return false; });   /* بلا نت ⇒ بينعاد بالفتحة الجاية */
  }
  function found() { bar(false); register(); paint(); }

  /* ── سطر الآيباد ── */
  function bar(on) {
    var e = doc.getElementById('gmt-scan-bar'); if (!on) { if (e && e.parentNode) e.parentNode.removeChild(e); return; }
    var P = doc.getElementById('prodsGrid'); if (e || !P || !P.getClientRects().length) return;
    e = doc.createElement('div'); e.id = 'gmt-scan-bar'; e.setAttribute('role', 'status');
    e.style.cssText = 'display:flex;align-items:center;margin:8px 10px;padding:8px 12px;border:1.5px solid #cbd5e1;border-radius:14px;background:#fff;color:#0f172a;font-weight:800;font-size:14px';
    e.innerHTML = '<span style="flex:1">وصّل قارئ الباركود بهالآيباد</span><button type="button" data-go style="min-height:44px;padding:0 18px;border:0;border-radius:12px;background:#D5001C;color:#fff;font:inherit;cursor:pointer">وصّله</button><button type="button" data-no style="min-height:44px;padding:0 14px;margin-right:8px;border:1.5px solid #cbd5e1;border-radius:12px;background:#fff;color:#0f172a;font:inherit;cursor:pointer">بعدين</button>';
    e.querySelector('[data-go]').onclick = function () { open('scan'); };
    e.querySelector('[data-no]').onclick = function () { put(LATER, String(Date.now())); bar(false); };
    P.parentNode.insertBefore(e, P);
  }
  function boot() {
    if (info()) { register(); return; }
    if (!ipad() || Date.now() - Number(get(LATER) || 0) < 3 * 864e5) return;
    var n = 0, t = setInterval(function () { if (info() || doc.getElementById('gmt-scan-bar') || ++n > 400) { clearInterval(t); return; } if (obj('gmt_session').username) bar(true); }, 3000);
  }

  /* ── النافذة ── */
  function lib(name, src) {
    if (g[name]) return Promise.resolve(g[name]);
    return new Promise(function (ok, no) { var s = doc.createElement('script'); s.src = src; s.onload = function () { ok(g[name]); }; s.onerror = function () { no(new Error('net')); }; doc.head.appendChild(s); });
  }
  var CARD = 'border:1.5px solid #e2e8f0;border-radius:16px;background:#fff;color:#0f172a;padding:14px;margin-bottom:12px', BTN = 'min-height:46px;padding:0 18px;border:1.5px solid #cbd5e1;border-radius:12px;background:#fff;color:#0f172a;font:inherit;font-weight:800;cursor:pointer;margin:8px 0 0 8px';
  function paint(code) {
    var e = M && M.body.querySelector('[data-dv-st]'), i = info(); if (!e) return;
    e.style.background = i ? '#ecfdf5' : '#f8fafc'; e.style.color = i ? '#065f46' : '#0f172a';
    e.innerHTML = i ? '<b>القارئ موصول وشغّال</b><br>' + (code ? 'انقرأ: <b dir="ltr">' + esc(code) + '</b>' : 'آخر مسحة: ' + esc(when(i.at))) : '<b>ناطرين أوّل مسحة…</b><br>أوّل ما تمسح، النظام بيعرف القارئ لحاله.';
  }
  function scanHtml() {
    var q = function (c, t) { return '<div style="display:inline-block;width:46%;min-width:150px;margin:6px 1%;text-align:center;vertical-align:top"><div data-dv-q="' + c + '" style="height:170px"></div><b>' + t + '</b></div>'; }, old = ipad();
    return '<div data-dv-st style="padding:12px 14px;border-radius:14px;margin-bottom:12px;line-height:1.8"></div>' +
      '<div style="' + CARD + '"><b>١) امسح هدول الاتنين بالقارئ، واحد ورا التاني</b><div style="text-align:center">' + q('AA', 'الأوّل: وضع البلوتوث') + q('99', 'التاني: اربط من جديد') + '</div></div>' +
      '<div style="' + CARD + ';line-height:1.9"><b>٢) ' + (old ? 'من إعدادات الآيباد افتح Bluetooth' : 'افتح بلوتوث الجهاز') + '</b><br>اختار <b dir="ltr">Barcode Scanner HID</b>. هالخطوة مرّة وحدة، وبعدها بينوصل لحاله. إذا كان القارئ موصول بجهاز تاني، افصله عنه أوّل.</div>' +
      '<div style="' + CARD + ';text-align:center"><b>٣) ارجع لهون وامسح هالباركود</b><div data-dv-bc style="margin:10px auto;max-width:280px"></div><input data-dv-in data-wedge dir="ltr" autocomplete="off" autocorrect="off" autocapitalize="off" aria-label="المسحة" placeholder="اكبس هون وامسح" style="width:100%;max-width:280px;min-height:46px;text-align:center;border:1.5px solid #cbd5e1;border-radius:12px;font:inherit;font-size:16px"></div>' +
      '<div style="' + CARD + '"><b>كلّ إعدادات القارئ</b><br>الصوت، الكيبورد، السرعة، والشحن.<br><button type="button" data-dv-all style="' + BTN + '">افتحها</button><div data-dv-ss></div></div>';
  }
  function printHtml() {
    return '<div style="' + CARD + ';line-height:1.9" data-dv-p><b>الطابعة</b><br>' + (ipad() ? 'الآيباد بيطبع على طابعة AirPrint موصولة بنفس الواي فاي. بتطلع لحالها لمّا تكبس «اطبع»، وما بدها تعريف. طابعات البلوتوث ما بتشتغل من الآيباد؛ اطبع عليها من أندرويد أو كمبيوتر.' : 'اختار طابعتك مرّة وحدة، وبعدها النظام بيوصلها لحاله.') +
      (g.GMTPrint && g.GMTPrint.openSettings ? '<br><button type="button" data-dv-ps style="' + BTN + '">إعدادات الطباعة</button>' : '') + '</div>';
  }
  function open(w) {
    var m = M = g.GMTModal.open({ title: w === 'scan' ? 'قارئ الباركود' : w === 'print' ? 'الطابعة' : 'الأجهزة', size: 'lg', id: 'gmt-devices', body: (w === 'print' ? '' : scanHtml()) + (w === 'scan' ? '' : printHtml()) }), B = m.body;
    paint(); var inp = B.querySelector('[data-dv-in]');
    if (inp) {
      var done = function (c) { inp.value = ''; if (!info() && g.GMTWedge && g.GMTWedge.mark) g.GMTWedge.mark(); paint(c); try { g.GMTSound && g.GMTSound.play('ok'); } catch (_) {} };
      inp.addEventListener('input', function () { if (inp.value.toUpperCase() === TEST) done(TEST); });   /* بلوتوث بطيء أو بلا Enter: الباركود نفسه بيكفّي */
      inp.addEventListener('keydown', function (e) { if (e.key !== 'Enter' && e.keyCode !== 13) return; e.preventDefault(); var v = inp.value.trim(); if (v.length > 3) done(v); });
      m.el.addEventListener('gmt-scan', function (e) { e.preventDefault(); done(e.detail.code); });
      B.querySelector('[data-dv-bc]').innerHTML = g.GMTCode128 ? g.GMTCode128.svg(TEST, { h: 70, style: 'width:100%;height:80px;background:#fff' }) : '';
      lib('GMTScannerSetup', 'gmt-scanner-setup.js?v=20261215b3041').then(function (S) { [].forEach.call(B.querySelectorAll('[data-dv-q]'), function (q) { q.innerHTML = S.qr(q.getAttribute('data-dv-q'), 'height:170px;width:170px;display:block;margin:auto;background:#fff'); }); })
        .catch(function () { [].forEach.call(B.querySelectorAll('[data-dv-q]'), function (q) { q.textContent = 'ما طلع الباركود. تأكّد من النت وافتحها من جديد.'; }); });
      B.querySelector('[data-dv-all]').onclick = function () { var b = this; lib('GMTScannerSetup', 'gmt-scanner-setup.js?v=20261215b3041').then(function (S) { b.style.display = 'none'; S.mount(B.querySelector('[data-dv-ss]')); }).catch(function () { b.textContent = 'ما فتحت. تأكّد من النت وجرّب.'; }); };
      try { inp.focus(); } catch (_) {}
    }
    var ps = B.querySelector('[data-dv-ps]'); if (ps) ps.onclick = function () { g.GMTPrint.openSettings('printers'); };
    return m;
  }
  g.GMTDevices = { open: open, found: found, register: register };
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', boot); else boot();
})(typeof window !== 'undefined' ? window : globalThis);
