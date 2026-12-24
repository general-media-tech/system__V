/* gmt-scanner-setup.js — أوامر إعداد القارئ بالعربي (LNS-F46 · المالك seq 2630 + 2637 «ترجمهم للعربي وضيفهم على إعدادات السكنر»)
   المصدر: دليل الشركة الصانعة Foshan Xincode (GTCODESTAR) لقارئاتها اللاسلكية 2D — نسخة V:W2009. الرموز نفسها بخمس نسخ من الدليل (2020–2022).
   موديل المحلّ MG-829WB ما إله دليل لحاله بموقعهم ⇒ الأمر اللي ما بيعرفه القارئ بيوصلنا كتابة (gmt-wedge.js · onSetup) وبنقول إنّه ما اشتغل.
   (seq 2646 «نفس التصميم ولكن بالعربي») متل صفحات الكتالوك: كلّ باركود وتحته اسمه، بينمسح من الشاشة على طول · اللي بيمحي أو بيخرّب بيستنّى كبسة.
   GMTScannerSetup.mount(host)  ·  .LIST */
(function (g) {
  'use strict';
  if (g.GMTScannerSetup) return;
  var C = '%%SpecCode', MANUAL = 'https://s3.xincode.com/uploads/doc/4ec22f71bac4aa3587696316644e622e.pdf';
  /* [الرمز، الاسم، شو بيعمل، تحذير] */
  var LIST = [
    ['الوصل: بلوتوث ولاسلكي', [
      ['A8', 'وضع اللاسلكي (2.4G)', 'للكمبيوتر مع قطعة الـUSB الصغيرة.'],
      ['99', 'اربط من جديد', 'امسحه بعد «وضع اللاسلكي» أو بعد «وضع البلوتوث». الضو بيصير يغمز، وبس يثبت أزرق بيكون انوصل.'],
      ['AA', 'وضع البلوتوث', 'للآيباد والموبايل. بعده امسح «اربط من جديد»، ودوّر ببلوتوث الجهاز على Barcode Scanner HID.'],
      ['AC', 'بلوتوث BLE', 'لبرامج خاصّة بس. نظامنا ما بيحتاجه.'],
      ['AB', 'بلوتوث SPP', 'لبرامج خاصّة بس. نظامنا ما بيحتاجه.'],
      ['AE', 'منفذ COM', 'لبرامج خاصّة بس. نظامنا ما بيحتاجه.']]],
    ['الصوت', [['97', 'صوت عالي', ''], ['96', 'صوت وسط', ''], ['95', 'صوت واطي', ''], ['94', 'بلا صوت', '']]],
    ['كيبورد الآيباد والآيفون', [
      ['1A', 'أظهر الكيبورد أو خبّيه', 'لمّا القارئ يوصل بلوتوث بيختفي كيبورد الشاشة. امسحه مرّة ليرجع، ومرّة تانية ليختفي.'],
      ['7B', 'كبستين عالزناد بيظهّروا الكيبورد', 'أسهل شي للآيباد: بعده كبستين سريعات عالزناد بيظهّروا الكيبورد أو بيخبّوه.'],
      ['7A', 'وقّف الكبستين', 'بيلغي الأمر اللي قبله.']]],
    ['شو يبعت بعد الباركود', [
      ['9C', 'Enter (الصحّ لنظامنا)', 'إذا القارئ بيقرا وما بيصير شي، امسح هاد.'],
      ['9D', 'سطر جديد (LF)', ''], ['9E', 'Enter وسطر جديد', ''], ['A2', 'Tab', 'النظام بيفهمه كمان.'], ['9F', 'ولا شي', 'النظام بيعرف المسحة، بس أبطأ شوي.']]],
    ['سرعة الإرسال', [['B0', 'سريع', ''], ['B1', 'وسط', 'إذا عم تنقص أرقام من الباركود، جرّب الوسط.'], ['B2', 'بطيء', 'للأجهزة القديمة.'], ['B3', 'أبطأ شي', 'إذا «بطيء» ما اشتغل.']]],
    ['النوم لتوفير البطّارية', [['30', 'بعد ٣٠ ثانية', ''], ['31', 'بعد دقيقة', ''], ['32', 'بعد دقيقتين', ''], ['33', 'بعد ٥ دقايق', ''], ['34', 'بعد ١٠ دقايق', ''], ['35', 'بعد نصّ ساعة', ''], ['36', 'ما ينام', 'بيخلّص البطّارية أسرع.'], ['38', 'اطفيه هلّق', '']]],
    ['المسح بلا جهاز (تخزين)', [
      ['11', 'ابدأ التخزين', 'بتمشي وبتمسح والقارئ بيحفظ، بلا موبايل ولا كمبيوتر.'],
      ['16', 'فرّغ المخزّن', 'بيبعت كلّ اللي حفظه. اكبس «ابدأ الاستقبال» تحت قبل ما تمسحه.'],
      ['17', 'كم باركود محفوظ', 'بيكتب العدد تحت الباركود.'],
      ['10', 'ارجع للوضع العادي', 'كلّ مسحة بتنبعت فوراً.'],
      ['18', 'امحي المخزّن', '', 'رح ينمحى كلّ اللي محفوظ جوّا القارئ. فرّغته قبل؟']]],
    ['لغة الكيبورد', [
      ['40', 'إنكليزي (الصحّ لنظامنا)', 'خلّيه إنكليزي ولو كيبورد الجهاز عربي: النظام بيصلّح الأرقام والحروف لحاله.'],
      ['41', 'ألماني', ''], ['4C', 'روسي', ''], ['42', 'فرنسي', ''], ['43', 'إسباني', ''], ['4B', 'برتغالي (البرازيل)', ''], ['45', 'ياباني', ''], ['44', 'إيطالي', ''], ['46', 'لكلّ اللغات (ويندوز بس)', 'أبطأ. لبرامج برّا نظامنا إذا عم تطلع حروف غلط.']]],
    ['حروف زيادة أو ناقصة بالباركود (نادر)', [
      ['9A', 'ضيف قبل الباركود', 'بعده اكتب الحرف بالخانة اللي تحت وامسح باركوده.', 'أيّ حرف زيادة بيخلّي النظام ما يلاقي المنتج. متأكّد إنّك بدّك ياه؟'],
      ['9B', 'ضيف بعد الباركود', 'بعده اكتب الحرف بالخانة اللي تحت وامسح باركوده.', 'أيّ حرف زيادة بيخلّي النظام ما يلاقي المنتج. متأكّد إنّك بدّك ياه؟'],
      ['A0', 'خبّي من أوّل الباركود', 'بعده امسح كم خانة بدّك تخبّي.', 'أيّ رقم ناقص بيخلّي النظام ما يلاقي المنتج. متأكّد إنّك بدّك ياه؟'],
      ['A1', 'خبّي من آخر الباركود', 'بعده امسح كم خانة بدّك تخبّي.', 'أيّ رقم ناقص بيخلّي النظام ما يلاقي المنتج. متأكّد إنّك بدّك ياه؟'],
      ['%%01', 'خانة وحدة', ''], ['%%02', 'خانتين', ''], ['%%03', '٣ خانات', ''], ['%%04', '٤ خانات', '']]],
    ['معلومات وضبط المصنع', [
      ['15', 'كم باقي شحن', 'بيكتب نسبة البطّارية تحت الباركود.'],
      ['39', 'معلومات القارئ', 'بيكتب رقم نسخته تحت الباركود.'],
      ['93', 'رجّعه متل ما إجا من المصنع', 'إذا تخربط بعد أيّ أمر.', 'رح ترجع كلّ إعدادات القارئ متل ما كانت، وممكن بدّه ربط من جديد.']]]
  ];
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function zx() {
    if (g.ZXing && g.ZXing.QRCodeWriter) return Promise.resolve(g.ZXing);
    return new Promise(function (ok, bad) { var s = g.document.createElement('script'); s.src = 'lib/zxing.min.js?v=20261003'; s.onload = function () { ok(g.ZXing); }; s.onerror = function () { bad(new Error('net')); }; g.document.head.appendChild(s); });
  }
  function svg(Z, t) {
    var hi = new Map(); hi.set(Z.EncodeHintType.MARGIN, 4); var m = new Z.QRCodeWriter().encode(t, Z.BarcodeFormat.QR_CODE, 0, 0, hi), W = m.getWidth(), d = '';
    for (var y = 0; y < W; y++) for (var x = 0; x < W; x++) if (m.get(x, y)) d += 'M' + x + ' ' + y + 'h1v1h-1z';
    return '<svg viewBox="0 0 ' + W + ' ' + W + '" shape-rendering="crispEdges" role="img" aria-label="باركود الأمر" style="width:min(240px,70vw);height:auto;display:block;margin:auto;background:#fff"><path d="' + d + '" fill="#000"/></svg>';
  }
  function txt(c) { return c[0].slice(0, 2) === '%%' ? c[0] : C + c[0]; }
  function mount(host) {
    var now = null;
    var hid = function (c) { return c[3] || /^(15|17|39)$/.test(c[0]); };
    host.innerHTML = '<p>امسح أيّ باركود من الشاشة، والقارئ بيتغيّر فوراً وبيزمّر. اكبس عليه إذا بدّك ياه كبير.</p><nav class="ss-n" aria-label="أقسام الإعدادات">' + LIST.map(function (G, i) { return '<button type="button" data-ss-go="' + i + '">' + esc(G[0].replace(/[:(].*$/, '').trim()) + '</button>'; }).join('') + '</nav>' +
      LIST.map(function (G, i) { return '<section class="ss-g" id="ss-g' + i + '"><h3>' + esc(G[0]) + '</h3><div class="ss-b">' + G[1].map(function (c, j) { return '<button type="button" class="ss-i" data-ss="' + i + '.' + j + '"><span class="ss-q">' + (hid(c) ? '<span>اكبس ليطلع</span>' : '') + '</span><b>' + esc(c[1]) + '</b>' + (c[2] ? '<small>' + esc(c[2]) + '</small>' : '') + '</button>'; }).join('') + '</div>' +
        (G[1][0][0] === '9A' ? '<div class="ss-c"><label for="ss-ch">الحرف اللي بدّك تضيفه</label><input id="ss-ch" maxlength="1" dir="ltr" autocomplete="off"><button type="button" class="ss-go" data-ss-ch>طلّع باركود الحرف</button></div>' : '') + '</section>'; }).join('') +
      '<p style="font-size:13px;margin-top:10px">الأوامر مترجمة من دليل الشركة الصانعة لقارئاتها اللاسلكية. موديلنا MG-829WB ما إله دليل لحاله بموقعهم، فإذا أمر ما اشتغل منقلّك فوراً، واستعمل ورقة العلبة. <a href="' + MANUAL + '" target="_blank" rel="noopener">الدليل الأصلي بالإنكليزي</a></p>';
    if (!g.document.getElementById('ss-css')) { var st = g.document.createElement('style'); st.id = 'ss-css'; st.textContent = '.ss-n{display:flex;gap:8px;flex-wrap:wrap;margin:4px 0 6px}.ss-n button,.ss-go{border:1.5px solid rgba(15,18,25,.14);background:#fff;border-radius:12px;padding:8px 14px;min-height:44px;font:inherit;font-weight:800;cursor:pointer;color:#0f1219}.ss-g{border-top:1px solid #e5e7eb;padding:14px 0 18px;scroll-margin-top:70px}.ss-g h3{font-size:16px;margin:0 0 12px}.ss-b{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:26px 18px}.ss-i{border:0;background:none;padding:0;font:inherit;color:#0f1219;cursor:pointer;display:flex;flex-direction:column;align-items:center;text-align:center;min-width:0}.ss-i small{color:#5b6472;font-size:12.5px;line-height:1.6}.ss-q{width:132px;height:132px;display:grid;place-items:center;background:#fff;margin-bottom:6px}.ss-q svg{width:132px!important}.ss-q span{border:2px dashed #cbd5e1;border-radius:14px;width:112px;height:112px;display:grid;place-items:center;font-weight:800;font-size:13px;color:#5b6472}.ss-c{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-top:16px}.ss-c label{font-weight:800;font-size:13px}.ss-c input{width:64px!important;text-align:center}'; g.document.head.appendChild(st); }
    zx().then(function (Z) { LIST.forEach(function (G, i) { G[1].forEach(function (c, j) { if (!hid(c)) host.querySelector('[data-ss="' + i + '.' + j + '"] .ss-q').innerHTML = svg(Z, txt(c)); }); }); }).catch(function () { host.querySelectorAll('.ss-q:empty').forEach(function (q) { q.innerHTML = '<span>اكبس ليطلع</span>'; }); });
    host.onclick = async function (e) {
      var go = e.target.closest('[data-ss-go]'); if (go) { g.document.getElementById('ss-g' + go.getAttribute('data-ss-go')).scrollIntoView({ block: 'start', behavior: 'smooth' }); go.blur(); return; }
      var b = e.target.closest('[data-ss],[data-ss-ch]'), c; if (!b) return; b.blur();
      if (b.hasAttribute('data-ss-ch')) { var i = host.querySelector('#ss-ch'), n = i.value.charCodeAt(0); if (!(n > 32 && n < 127)) { i.value = ''; i.focus(); g.GMTAsk.alert('اكتب حرف إنكليزي أو رقم أو رمز.'); return; } c = ['%%' + n.toString(16).toUpperCase(), 'الحرف ' + i.value, 'لازم تكون ماسح «ضيف قبل» أو «ضيف بعد» قبله.']; }
      else { var k = b.getAttribute('data-ss').split('.'); c = LIST[k[0]][1][k[1]]; }
      if (c[3] && !(await g.GMTAsk.confirm(c[3], { title: c[1], okText: 'طلّع الباركود', cancelText: 'لأ' }))) return;
      now = { c: c }; var m = now.m = g.GMTModal.open({ title: c[1], size: 'sm', id: 'gmt-ss', body: '<div style="text-align:center"><div data-q style="min-height:200px;display:grid;place-items:center">عم حضّر الباركود…</div><p style="margin:10px 0 0;font-weight:800">امسحه بالقارئ مرّة وحدة</p>' + (c[2] ? '<p style="margin:4px 0 0">' + esc(c[2]) + '</p>' : '') + (/^(15|17|39)$/.test(c[0]) ? '<input data-out dir="ltr" inputmode="none" autocomplete="off" aria-label="جواب القارئ" placeholder="الجواب بيطلع هون" style="width:100%;margin-top:10px;text-align:center;border:1.5px solid #cbd5e1;border-radius:12px;padding:11px;font:inherit;font-weight:900">' : '') + '<div data-m role="status" style="margin-top:10px;font-weight:900"></div></div>', footer: [{ text: 'تمّ', kind: 'primary' }], onClose: function () { now = null; } });
      m.el.addEventListener('gmt-scan', function (ev) { ev.preventDefault(); say('القارئ عم يقرا: ' + ev.detail.code, '#065f46'); });
      var out = m.body.querySelector('[data-out]'); if (out) setTimeout(function () { out.focus(); }, 60);
      try { var Z = await zx(); m.body.querySelector('[data-q]').innerHTML = svg(Z, txt(c)); } catch (_) { m.body.querySelector('[data-q]').textContent = 'ما طلع الباركود. تأكّد من النت وجرّب من جديد.'; }
    };
    function say(t, col) { var x = now && now.m.body.querySelector('[data-m]'); if (x) { x.textContent = t; x.style.color = col; } else if (g.GMTAsk) g.GMTAsk.alert(t); }
    if (g.GMTWedge) g.GMTWedge.onSetup(function () { say('القارئ ما عرف هالأمر، وما تغيّر فيه شي. جرّب نفس الأمر من ورقة العلبة.', '#991b1b'); });
  }
  g.GMTScannerSetup = { LIST: LIST, PREFIX: C, mount: mount, _svg: svg };
})(typeof window !== 'undefined' ? window : globalThis);
