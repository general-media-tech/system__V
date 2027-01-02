/* gmt-btnguide.js — «كلّ زرّ: شو بيعمل ووينه» لنقطة البيع (HOME-F07 · المالك seq 2683 + 2689 «نظره عامه عن كل زر شو بيعمل وين في موجود»)
   GMTBtnGuide.open()  ⇒ لائحة كلّ الأزرار حسب مكانها + بحث + «ورّيني وينه» (بيفتح المكان وبيضوّي الزرّ الحقيقي)
   GMTBtnGuide.tour()  ⇒ جولة على الكلّ واحد ورا واحد (التالي · السابق · خلص)
   ما بيكبس ولا زرّ عن الموظّف: بيأشّر بس، وبيرجّعه لمكانه لمّا يخلص. السلّة ما بتتغيّر.
   السطر: [الاسم, الشرح ('' = data-hint تبع الزرّ نفسه), محدّد الزرّ, إيمت بيطلع (إذا مو دايماً)]
   زرّ جديد بقائمة ☰ بلا سطر هون ⇒ t_btnguide بيوقع. */
(function (g) {
  'use strict';
  if (g.GMTBtnGuide) return;
  var doc = g.document, M = '.hdr-more-item';
  var S = [
    { k: 'top', t: 'فوق بالشاشة', w: 'أعلى نقطة البيع', L: [
      ['☰ كلّ الأدوات', 'بتفتح القائمة اللي فيها كلّ شي مو ظاهر بالشاشة: الأوردرات، الكفالة، الجرد، كشفك…', '#hdr-more-btn'],
      ['حالة الاتصال', 'أخضر: متصل والأسعار والكمّيات محدَّثة. أحمر: ما في نت، والبيع بيكمّل من ذاكرة الجهاز. كبسة عليها بتحدّث.', '#pos-sync'],
      ['الوارد', 'بضاعة جاية لفرعك من فرع تاني. افتحها، تأكّد من القطع، وأكّد الاستلام لتدخل مخزونك.', '#inc-trf-btn', 'بيطلع بس لمّا يكون في بضاعة بالطريق لفرعك'],
      ['مرتجع', 'زبون رجّع قطعة: دوّر على فاتورته واختار شو رجّع.', '#pos-refund-entry'],
      ['الفواتير', 'كلّ فواتير فرعك القديمة: بتعرضها، بتطبعها، وبتعمل منها مرتجع أو كفالة.', '[onclick="openInvoiceHistory()"]'] ] },
    { k: 'menu', t: 'القائمة ☰', w: 'اكبس ☰ فوق', open: 'menu', L: [
      ['صفحتي', '', '#pos-home-btn'],
      ['استلام صيانة', '', '#pos-repair-in'], ['إنشاء كفالة', 'شهادة كفالة للزبون على كاميرا أو عدسة.', M + '[onclick*="openGuaranteeSystem"]'],
      ['الأوردرات', 'طلبات الشحن والمتجر: شو لازم يتجهّز، شو انشحن، وشو ناطر تحصيل.', '#orders-link'],
      ['استقبال سلّة جهاز', '', M + '[onclick*="GMTBasketRecv"]'], ['زبائني', '', '#gmt-mycust-menu'], ['أماكن الوصول', 'مكاتب شركات الشحن وأرقامها بكلّ مدينة', '#pos-offices-link'], ['عرض سعر', '', '#pos-quotes-link'], ['زبون طلب شي ما عنّا', '', '#pos-wanted-link'],
      ['ملف الفاتورة', '', '#gmt-invoice-profile-menu'], ['طباعة باركود', '', M + '[onclick*="openBarcodeModal"]'],
      ['فرعي', '', '#gmt-branch-btn'], ['سجل الحركة', 'كلّ قطعة دخلت فرعك أو طلعت منه: نقل، شراء، مبيع، مرتجع، تسوية.', '#moves-btn'], ['جرد أعمى (دقّ وابعت)', '', '#gmt-blind-menu'], ['أجهزة ناقصها رقم', '', '#gmt-noserial-menu'], ['جرد المخزون', '', M + '[onclick*="openStockCount()"]'],
      ['عدّ الكراتين الفارغة', '', '#pos-boxes-btn'], ['سجلّ الودائع', '', '[data-pos-custody]'],
      ['إحصائيات الفرع', 'مبيعات اليوم وصندوقك. ومن جوّاها بتسجّل مصروف وبتعمل «تقفيل اليوم».', M + '[onclick*="openBranchStats"]'], ['تقرير المنتجات', '', M + '[onclick*="openProductsReport"]'],
      ['نقل بالمسح', '', '#gmt-scantransfer-menu', 'للأدمن بس'], ['ورقة أوامر الكاشير', '', '#gmt-poscmd-menu'], ['إعدادات قارئ الباركود', '', '#gmt-scanner-menu'], ['ماسح الأدمن', '', '#gmt-adminscan-menu', 'للأدمن بس'],
      ['إعدادات نقطتي', '', '#gmt-posset-menu'], ['سجلّ حركات صندوقي', '', '#gmt-cashlog-menu'], ['كشفي', '', '#gmt-mystmt-menu'], ['بعت للإدارة', '', '#gmt-sendremit-menu'],
      ['إعدادات الأجهزة', '', '#gmt-devices-menu'], ['أضف طابعة', '', '#gmt-addprinter-menu'], ['رسائل الإدارة', '', '#gmt-talk-menu'], ['البصمة · الوجه · رمز الفتح', '', '#gmt-pin-menu'], ['النسخة الكاملة', '', '#gmt-full-menu'], ['صندوق الإشعارات', '', M + '[data-gmt-bell]'], ['الإشعارات', '', M + '[onclick*="GMTPush"]'],
      ['تحديث البيانات', 'إذا سعر أو كمّية ما تغيّرت عندك: بيجيب آخر نسخة من النظام.', M + '[onclick*="forceRefreshCache"]'], ['عقل النظام', 'اسأله أيّ شي بالكتابة أو بالصوت: سعر، كمّية، وين الأوردر.', M + '[onclick*="GMTBrain"]'],
      ['كلّ زرّ: شو بيعمل ووينه', '', '#gmt-btnguide-menu'], ['شو هالزر؟', 'بيمشي على الأزرار الظاهرة قدّامك هلّق وبيشرحها.', M + '[onclick*="GMTHints"]'], ['الجولة التعليمية', 'دروس خطوة بخطوة: كيف تبيع، كيف ترجّع، كيف تقفّل اليوم. وفيها وضع تدريب ما بيغيّر شي.', M + '[onclick*="restartTour"]'], ['شرح النظام', 'شاشات تعريف بنقطة البيع وقواعدها.', M + '[onclick*="showWelcomeSlidesForce"]'],
      ['ثبّت القائمة على الجنب', 'بتضلّ القائمة مفتوحة جنب الشاشة.', '#pos-side-pin', 'بالكمبيوتر بس'] ] },
    { k: 'prod', t: 'المنتجات', w: 'أوّل شاشة بنقطة البيع', view: 'v-products', L: [
      ['خانة البحث', 'اكتب الاسم أو الباركود، أو امسح بالقارئ.', '#searchInput'], ['العدسة (الكاميرا)', 'صوّر المنتج أو علبته وبيتعرّف عليه بالصورة.', '#v-products [onclick="posOpenLens()"]'], ['مسح الباركود بالكاميرا', 'إذا القارئ مو معك: وجّه كاميرا الموبايل على الباركود.', '#v-products [onclick="openScanner()"]'],
      ['المجموعات', 'بتفلتر المنتجات حسب النوع: كاميرات، إضاءة…', '#v-products [onclick="posToggleGroups()"]'], ['الترتيب', '', '#posSort'], ['دولار / ليرة', 'بأيّ عملة تبيّن الأسعار على الشاشة. ما بتغيّر السعر.', '#v-products [onclick="posSetCur(\'usd\')"]'],
      ['+ على المنتج', 'بيضيف قطعة للسلّة. كبسة تانية بتضيف قطعة تانية.', '#prodsGrid button[onclick*="toggleProd"]', 'لمّا يكون في منتجات ظاهرة'] ] },
    { k: 'cart', t: 'السلّة', w: 'من المنتجات ← الزرّ الأحمر تحت', view: 'v-cart', L: [
      ['مسح الكل', '', '#v-cart [onclick="clearCart()"]'], ['إضافة', 'بترجع للمنتجات لتزيد قطعة، والسلّة بتضلّ متل ما هي.', '#v-cart [onclick="goTo(\'v-products\')"]:not([title])', 'لمّا يكون في قطع بالسلّة'], ['التالي — بيانات العميل', '', '#v-cart [onclick*="renderCheckout"]'] ] },
    { k: 'pay', t: 'بيانات الزبون والدفع', w: 'من السلّة ← التالي', view: 'v-checkout', L: [
      ['نقدي', '', '#v-checkout [onclick^="setSaleType(\'نقدي\'"]'], ['آجل (شحن)', '', '#v-checkout [onclick^="setSaleType(\'آجل"]'], ['شحن (مدفوعة نقداً)', '', '#cashShipBtn'],
      ['دفعة من المبلغ', 'إذا الزبون دفع قسم بس: اكتب شو دفع، والباقي بينكتب عليه.', '#partialPaymentAmount', 'مع البيع الآجل'], ['وين اندفع', 'شام كاش، حوالة، أو غيرها: مشان المصاري تنعرف وين.', '#prepaidWhere', 'لمّا يكون في دفعة'],
      ['أوردر موجود', '', '#order-mode-existing', 'مع بيع الشحن'], ['إنشاء أوردر جديد', '', '#order-mode-new', 'مع بيع الشحن'], ['عنوان التسليم', 'وين رح ينبعت الطرد.', '#order-new-address', 'مع أوردر جديد'], ['شركة الشحن', 'مين رح يوصّل.', '#order-new-company', 'مع أوردر جديد'],
      ['الفاتورة بالدولار', '', '#checkout-btn-usd'], ['الفاتورة بالليرة', '', '#checkout-btn-syp'], ['من عرض سعر', 'عملت عرض سعر لزبون ووافق: بتجيبه هون بدل ما تكتب من جديد.', '#pos-quote-imp'],
      ['اسم الزبون', 'اكتب أوّل حرفين وبيطلع إذا اشترى من قبل.', '#custName'], ['رقم الزبون', 'لازم للكفالة والشحن، وبيربط فواتيره ببعض.', '#custPhone'], ['التالي — مراجعة الفاتورة', '', '#v-checkout [onclick*="validateCheckout"]'] ] },
    { k: 'save', t: 'الحفظ والطباعة', w: 'من بيانات الزبون ← التالي', L: [
      ['تعديل الأسعار', 'بترجع للسلّة لتعدّل سعر أو كمّية قبل الحفظ.', '#v-print [onclick="goTo(\'v-cart\')"]'], ['+ إضافة منتج', '', '#v-print [onclick="openAddProductToInvoice()"]'], ['كوبون', '', '#v-print [onclick="applyCouponCode()"]'],
      ['حفظ الفاتورة نهائياً', '', '#btn-save-invoice'], ['اطبع بطابعتي', '', '#v-print [onclick="printByProfile()"]'], ['طباعة A4', 'ورقة كاملة على طابعة عاديّة.', '#v-print [onclick="openPrintA4()"]'], ['طباعة حرارية', '', '#v-print [onclick="openPrintThermal()"]'], ['صورة — A4', '', '#v-print [onclick="exportPNG(\'a4\')"]'], ['صورة — حراري', '', '#v-print [onclick="exportPNG(\'thermal\')"]'],
      ['كفالة لهالفاتورة', '', '#success-warranty-manual'], ['فاتورة جديدة', '', '#v-success [onclick="newInvoice()"]'] ] },
    { k: 'inv', t: 'الفواتير القديمة', w: 'فوق ← الفواتير', view: 'v-invoices', L: [
      ['البحث بالفواتير', 'باسم الزبون أو رقمه أو رقم الفاتورة.', '#inv-hist-q'], ['نقدي · آجل · مرتجع', 'بتفلتر القائمة حسب نوع الفاتورة.', '#v-invoices [data-ihf="مرتجع"]'], ['عليه باقي', 'الفواتير اللي لسّا ما اندفعت كلّها.', '#v-invoices [onclick*="__left"]', 'لمّا يكون في فاتورة عليها باقي'], ['↻ تحديث', '', '#v-invoices [onclick="loadInvoiceHistory()"]'] ] },
    { k: 'ref', t: 'المرتجع', w: 'الفواتير ← افتح الفاتورة ← مرتجع', L: [
      ['مرتجع كلي', '', '#refund-type-full'], ['مرتجع جزئي', '', '#refund-type-partial'], ['حالة القطعة', 'سليمة: بترجع للمخزون. تالفة: ما بتنباع من جديد.', '#refund-condition'], ['استبدال', '', '#btn-exchange'], ['تأكيد الإرجاع', '', '#btn-confirm-refund'] ] }
  ];
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function el(r) { try { var L = [].slice.call(doc.querySelectorAll(r[2])); return L.filter(vis)[0] || L[0] || null; } catch (_) { return null; } }
  function clean(s) { return String(s || '').replace(/[\u{1F000}-\u{1FAFF}\u2190-\u21FF\u25A0-\u27BF\uFE0F]/gu, '').replace(/\s+/g, ' ').trim(); }
  function txt(r) { if (r[1]) return r[1]; var e = el(r); return clean(e && (e.getAttribute('data-hint') || e.title)) || ''; }
  function off(e) { for (; e && e !== doc.body; e = e.parentElement) if (e.style && e.style.display === 'none' && e.classList.contains('hdr-more-item')) return true; return false; }
  function rows() { var out = []; S.forEach(function (s) { s.L.forEach(function (r) { var e = el(r); if (e ? off(e) : !r[3]) return; out.push({ s: s, r: r, can: !!e && (!!s.view || !!s.open || s.k === 'top') }); }); }); return out; }
  function vis(e) { if (!e) return false; var b = e.getBoundingClientRect(); return b.width > 2 && b.height > 2 && getComputedStyle(e).visibility !== 'hidden'; }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function css() {
    if (doc.getElementById('gmt-bg-css')) return; var s = doc.createElement('style'); s.id = 'gmt-bg-css';
    s.textContent = '.bgd{font:15px/1.7 Cairo,system-ui,sans-serif;color:#0f1219}.bgd input{width:100%;min-height:46px;border:1.5px solid #cbd5e1;border-radius:12px;padding:0 12px;font:inherit;font-size:16px;color:#0f1219;background:#fff}.bgd h3{font-size:16px;font-weight:900;margin:18px 0 2px}.bgd h3+small{color:#5b6472;font-weight:700}' +
      '.bgd-r{display:flex;gap:10px;align-items:center;border-bottom:1px solid #eef0f3;padding:10px 0}.bgd-r>div{flex:1;min-width:0;overflow-wrap:anywhere}.bgd-r b{display:block}.bgd-r small{color:#92400e;font-weight:700}.bgd-b{border:1.5px solid #cbd5e1;background:#fff;color:#0f1219;border-radius:12px;min-height:44px;padding:0 12px;font:800 13.5px Cairo,sans-serif;cursor:pointer;flex:none}.bgd-b.k{background:#0f1219;color:#fff;border-color:#0f1219}' +
      '#gmt-bg-ring{position:fixed;z-index:2147483200;border:3px solid #D5001C;border-radius:14px;box-shadow:0 0 0 9999px rgba(10,12,18,.62);pointer-events:none;transition:all .2s}' +
      '#gmt-bg-card{position:fixed;z-index:2147483201;left:12px;right:12px;margin:0 auto;max-width:460px;background:#fff;color:#0f1219;border-radius:18px;padding:14px 16px;font:15px/1.7 Cairo,system-ui,sans-serif;direction:rtl;box-shadow:0 16px 44px rgba(0,0,0,.35)}#gmt-bg-card b{font-size:17px}#gmt-bg-card small{display:block;color:#5b6472;font-weight:700}#gmt-bg-card .f{display:flex;gap:8px;margin-top:10px;align-items:center}#gmt-bg-card .f span{flex:1;color:#5b6472;font-weight:800;font-size:13px}';
    doc.head.appendChild(s);
  }
  var T = null, home = null;
  function view() { var v = doc.querySelector('.view.active'); return v ? v.id : 'v-products'; }
  function menuOpen(on) { var m = doc.getElementById('hdr-more-menu'); if (!m) return; var is = !m.classList.contains('hidden') && vis(m); if (on && !is && typeof g.toggleHdrMoreMenu === 'function') doc.getElementById('hdr-more-btn').click(); if (!on && is && typeof g.closeHdrMoreMenu === 'function') g.closeHdrMoreMenu(); }
  function stop() {
    if (!T) return; T = null; ['gmt-bg-ring', 'gmt-bg-card'].forEach(function (i) { var e = doc.getElementById(i); if (e) e.remove(); }); g.removeEventListener('resize', put); doc.removeEventListener('keydown', key, true); doc.removeEventListener('click', eat, true);
    menuOpen(false); if (home && view() !== home && typeof g.goTo === 'function') g.goTo(home); home = null;
  }
  /* الجولة بتأشّر بس: الكبسات برّا بطاقتها ما بتوصل للصفحة (ما بينحفظ شي بالغلط) */
  function eat(e) { if (!T || T.moving || (e.target.closest && e.target.closest('#gmt-bg-card,#gmt-prod-none'))) return; if (!e.isTrusted) return; e.preventDefault(); e.stopPropagation(); }
  function key(e) { if (!T) return; if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); stop(); } else if (e.key === 'ArrowLeft') step(1); else if (e.key === 'ArrowRight') step(-1); }
  function put() {
    if (!T) return; var x = T.L[T.i], e = el(x.r), ring = doc.getElementById('gmt-bg-ring'), c = doc.getElementById('gmt-bg-card'), ok = vis(e);
    if (ok) { var b = e.getBoundingClientRect(); ring.style.cssText = 'left:' + (b.left - 5) + 'px;top:' + (b.top - 5) + 'px;width:' + (b.width + 10) + 'px;height:' + (b.height + 10) + 'px'; var low = b.top > g.innerHeight / 2; c.style.top = low ? '12px' : 'auto'; c.style.bottom = low ? 'auto' : 'calc(12px + env(safe-area-inset-bottom))'; }
    else { ring.style.cssText = 'left:-99px;top:-99px;width:1px;height:1px'; c.style.top = '30%'; c.style.bottom = 'auto'; }
    c.innerHTML = '<b>' + esc(x.r[0]) + '</b><div>' + esc(txt(x.r)) + '</div><small>وينه؟ ' + esc(x.s.w) + (!ok ? ' · ' + esc(x.r[3] ? 'بيطلع ' + x.r[3].replace(/^بيطلع /, '') : 'مو ظاهر هلّق') : '') + '</small><div class="f"><span>' + (T.L.length > 1 ? (T.i + 1) + ' من ' + T.L.length : '') + '</span>' +
      (T.L.length > 1 && T.i ? '<button type="button" class="bgd-b" data-bg="-1">السابق</button>' : '') + (T.L.length > 1 && T.i < T.L.length - 1 ? '<button type="button" class="bgd-b k" data-bg="1">التالي</button>' : '') + '<button type="button" class="bgd-b" data-bg="0">' + (T.i === T.L.length - 1 ? 'خلص' : 'سكّر') + '</button></div>';
  }
  async function go() {
    var me = T, x = T.L[T.i], s = x.s; T.moving = true;
    if (s.open !== 'menu') menuOpen(false); if (s.view && view() !== s.view && typeof g.goTo === 'function') { g.goTo(s.view); if (s.view === 'v-checkout' && typeof g.renderCheckout === 'function') try { g.renderCheckout(); } catch (_) {} }
    if (s.open === 'menu') { await wait(60); if (T !== me) return; menuOpen(true); } await wait(260); if (T !== me) return;
    var e = el(x.r); if (vis(e)) { e.scrollIntoView({ block: 'center', inline: 'nearest' }); await wait(160); } if (T !== me) return; T.moving = false; put();
  }
  function step(d) { if (!T || T.moving) return; if (!d) return stop(); T.i = Math.max(0, Math.min(T.L.length - 1, T.i + d)); go(); }
  function run(L) {
    css(); stop(); home = view(); T = { L: L, i: 0 }; var r = doc.createElement('div'), c = doc.createElement('div'); r.id = 'gmt-bg-ring'; c.id = 'gmt-bg-card'; c.setAttribute('role', 'dialog'); c.setAttribute('aria-live', 'polite'); doc.body.appendChild(r); doc.body.appendChild(c);
    c.onclick = function (e) { var b = e.target.closest('[data-bg]'); e.stopPropagation(); if (b) step(+b.getAttribute('data-bg')); };   /* بلا stopPropagation القائمة ☰ بتفكّرها كبسة برّا وبتسكّر */ g.addEventListener('resize', put); doc.addEventListener('keydown', key, true); doc.addEventListener('click', eat, true); go();
  }
  function open() {
    css(); var R = rows(), m = g.GMTModal.open({ title: 'كلّ زرّ: شو بيعمل ووينه', size: 'lg', id: 'gmt-btnguide', body: '<div class="bgd"><input data-bg-q data-no-focus aria-label="دوّر على زرّ" placeholder="شو بدّك تعمل؟ مثلاً: كفالة، مصروف، جرد"><div style="margin-top:10px"><button type="button" class="bgd-b k" data-bg-all style="width:100%">جولة على كلّ الأزرار (' + R.filter(function (x) { return x.can; }).length + ')</button></div><div data-bg-l></div></div>' });
    var box = m.body.querySelector('[data-bg-l]'), q = m.body.querySelector('[data-bg-q]'), nz = function (s) { return String(s).replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[\u064B-\u0652]/g, '').toLowerCase(); };
    function paint() {
      var W = nz(q.value).split(/\s+/).filter(Boolean), last = null, h = '';
      R.forEach(function (x, i) { var t = txt(x.r), all = nz(x.r[0] + ' ' + t + ' ' + x.s.t); if (!W.every(function (w) { return all.indexOf(w) >= 0; })) return; if (last !== x.s) { last = x.s; h += '<h3>' + esc(x.s.t) + '</h3><small>' + esc(x.s.w) + '</small>'; }
        h += '<div class="bgd-r"><div><b>' + esc(x.r[0]) + '</b>' + esc(t) + (x.r[3] ? '<br><small>' + esc(x.r[3]) + '</small>' : '') + '</div>' + (x.can ? '<button type="button" class="bgd-b" data-bg-i="' + i + '">ورّيني وينه</button>' : '') + '</div>'; });
      box.innerHTML = h || '<p style="margin:18px 0">ما لقينا زرّ بهالاسم. جرّب كلمة تانية، أو اسأل «عقل النظام» من القائمة ☰.</p>';
    }
    q.oninput = paint; paint();
    m.body.onclick = function (e) { var b = e.target.closest('[data-bg-i],[data-bg-all]'); if (!b) return; var L = b.hasAttribute('data-bg-all') ? R.filter(function (x) { return x.can; }) : [R[+b.getAttribute('data-bg-i')]]; m.close(); setTimeout(function () { run(L); }, 80); };
  }
  g.GMTBtnGuide = { open: open, tour: function () { run(rows().filter(function (x) { return x.can; })); }, stop: stop, _rows: rows, _S: S, _txt: txt };
})(window);
