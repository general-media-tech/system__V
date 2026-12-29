/* gmt-droneguide.js — «أشياء لمحترف تصوير الدرون» (STO-Y11 · المالك seq 3113)
   نافذة بالمتجر: ستّة أقسام من فيديو المالك، لكلّ قسم تعريف قصير ومنتجاته من المتجر نفسه (نفس البطاقة والسعر والسلّة) · «اختر طائرتك» بيفلتر.
   الرابط: store.html#drone10  أو  store.html#drone10=mini4pro  ·  رابط المشاركة للفيديو: drone.html
   GMTDroneGuide.open({ drone }) · .fits(منتج, موديل) · .pick(قسم, منتجات) */
(function (g) {
  'use strict';
  if (g.GMTDroneGuide) return;
  var doc = g.document, LS = 'gmt_my_drone', M = null, V = { drone: '', all: {} };
  /* رموز الموديلات = gmt-kit.droneModels */
  var NAME = { neo: 'Neo', neo2: 'Neo 2', flip: 'Flip', mini2: 'Mini 2', mini2se: 'Mini 2 SE', minise: 'Mini SE', mini4k: 'Mini 4K', mini3: 'Mini 3', mini3pro: 'Mini 3 Pro', mini4pro: 'Mini 4 Pro', mini5pro: 'Mini 5 Pro', mavicmini: 'Mavic Mini',
    air2: 'Air 2', air2s: 'Air 2S', air3: 'Air 3', air3s: 'Air 3S', mavicair2: 'Mavic Air 2', mavicpro: 'Mavic Pro', mavic2: 'Mavic 2', mavic3: 'Mavic 3', avata: 'Avata', avata2: 'Avata 2', avata360: 'Avata 360', lito1: 'Lito 1', litox1: 'Lito X1', tello: 'Tello', fimi: 'FIMI X8SE' };
  var SEC = [
    { k: 'pad', t: 'منصّة الهبوط', re: /منص[ةه] هبوط|landing ?pad/i,
      d: 'تمنح الطائرة نقطة واضحة للإقلاع والعودة، وتحمي الكاميرا والمراوح من الغبار والرمل والعشب عند الإقلاع من أرض غير مستوية.' },
    { k: 'legs', t: 'أرجل الهبوط المرتفعة', re: /[أا]رجل (ال)?هبوط/,
      d: 'تزيد المسافة بين الطائرة والأرض، فتحمي الحسّاسات والكاميرا والجزء السفلي من الخدوش.' },
    { k: 'guard', t: 'المصدّات والحماية', re: /مصد[ّ]? ?(حماي|اصطدام)|واقي (ال)?(مراوح|جيمبل)|حماية (ال)?(جيمبل|مراوح)|غطاء (حماية )?(ال)?جيمبل/,
      d: 'إضافات صغيرة تخفّف ضرر الاحتكاك والاصطدام وتحمي المراوح والجيمبل، وتفيد عند التصوير قرب الأشجار أو في الأماكن الضيّقة.' },
    { k: 'mount', t: 'حوامل كاميرا الأكشن', re: /حامل (علوي|تمديد)|strap ?mount|expander/i,
      d: 'تتيح تركيب كاميرا أكشن أو إكسسوار فوق الطائرة، فتحصل على زاويتين في طلعة واحدة. راعِ وزن ما تضيفه، فهو يقلّل مدّة الطيران.' },
    { k: 'drop', t: 'نظام الإسقاط', re: /[إا]سقاط|air ?drop/i,
      d: 'يحمل غرضاً خفيفاً ويُفلته بأمر من جهاز التحكّم، كتقديم خاتم الخطوبة في لحظة مميّزة. لا تحلّق فوق الناس، والتزم وزن الحمولة المسموح لطائرتك.' },
    { k: 'bag', t: 'الحقائب', re: /حقيب[ةه]|شنط[ةه]/, no: /combo|كومبو|ريموت|بطاري/i,
      d: 'تحمي الطائرة وملحقاتها أثناء التنقّل: حقيبة كتف، أو حقيبة ظهر، أو حقيبة صلبة مقاومة للماء، أو حقيبة بقياس يناسب فئة طائرتك.' }
  ];
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function store() { try { return (g.__gmtStore && g.__gmtStore()) || {}; } catch (_) { return {}; } }
  function isDrone(p) { return /درون|drone|DJI|FIMI/i.test(p.name || ''); }
  function models(p) {
    var a = g.GMTKit.droneModels(p.name || ''), fams = a.fams.slice(), m = a.models.slice();
    if (/\bair\b(?! ?\d)/i.test(p.name || '')) fams.push('air');   /* «قياس L (Air / Avata)» = كلّ عائلة Air */
    if (/قياس/.test(p.name || '') && /avata(?! ?\d)/i.test(p.name)) fams.push('avata');   /* حقيبة بالقياس «Air / Avata» = كلّ فئة أفاتا */
    return { models: m, fams: fams };
  }
  /* 2 = مخصّص لطرازه · 1 = عامّ (بلا طراز) · 0 = لطراز تاني */
  function fits(p, dm) {
    var a = models(p); if (!a.models.length && !a.fams.length) return 1;
    if (!dm || a.models.indexOf(dm) >= 0) return 2;
    var f = /^mini|^mavicmini/.test(dm) ? 'mini' : /^air/.test(dm) ? 'air' : /^avata/.test(dm) ? 'avata' : '';
    return f && a.fams.indexOf(f) >= 0 ? 2 : 0;
  }
  function pick(s, list) { return list.filter(function (p) { return s.re.test(p.name || '') && !(s.no && s.no.test(p.name)) && isDrone(p); }); }
  function choices(list) {
    var seen = {};
    SEC.forEach(function (s) { pick(s, list).forEach(function (p) { models(p).models.forEach(function (m) { if (NAME[m]) seen[m] = 1; }); }); });
    var keys = Object.keys(NAME); return keys.filter(function (k) { return seen[k]; });
  }
  function css() {
    if (doc.getElementById('gdg-css')) return;
    var st = doc.createElement('style'); st.id = 'gdg-css';
    st.textContent = '#gmt-droneguide .dg{direction:rtl;font-family:Cairo,Tajawal,sans-serif}#gmt-droneguide .dg-in{margin:0 0 10px;color:#475569;font-size:14px;line-height:1.9}' +
      '#gmt-droneguide .dg-l{font-weight:800;font-size:13px;color:#111;margin:4px 0 8px}#gmt-droneguide .dg-ch{display:flex;flex-wrap:wrap;gap:6px}' +
      '#gmt-droneguide .dg-c{border:1.5px solid #e5e7eb;background:#fff;border-radius:999px;padding:7px 13px;font:700 13px Cairo,sans-serif;color:#111;cursor:pointer;direction:ltr}#gmt-droneguide .dg-c.on{background:#D5001C;border-color:#D5001C;color:#fff}' +
      '#gmt-droneguide .dg-nav{display:flex;gap:6px;overflow-x:auto;padding:12px 0 4px}#gmt-droneguide .dg-nav button{flex:0 0 auto;border:0;background:#f1f5f9;border-radius:10px;padding:8px 11px;font:700 12.5px Cairo,sans-serif;color:#0f172a;cursor:pointer}' +
      '#gmt-droneguide .dg-s{margin-top:22px;scroll-margin-top:8px}#gmt-droneguide .dg-h{display:flex;align-items:center;gap:9px;margin:0 0 6px;font:900 18px Cairo,sans-serif;color:#111}' +
      '#gmt-droneguide .dg-n{flex:0 0 auto;width:30px;height:30px;border-radius:50%;background:#D5001C;color:#fff;display:flex;align-items:center;justify-content:center;font-size:14px}' +
      '#gmt-droneguide .dg-d{margin:0 0 10px;color:#334155;font-size:14px;line-height:1.9}#gmt-droneguide .dg-g{display:flex;flex-wrap:wrap;gap:12px;justify-content:center}' +
      '#gmt-droneguide .dg-g>.pc{width:calc(50% - 6px);max-width:220px}#gmt-droneguide .dg-none{color:#64748b;font-size:13px;background:#f8fafc;border-radius:12px;padding:12px}' +
      '#gmt-droneguide .dg-more{display:block;margin:12px auto 0;border:1.5px solid #e5e7eb;background:#fff;border-radius:999px;padding:8px 18px;font:800 13px Cairo,sans-serif;color:#111;cursor:pointer}' +
      '#gmt-droneguide .dg-next{margin-top:26px;text-align:center;color:#D5001C;font:800 14px Cairo,sans-serif;border-top:1px solid #eef2f7;padding-top:14px}';
    doc.head.appendChild(st);
  }
  function list() { return (store().products || []).filter(function (p) { return p && !(p._hidden && p._hidden.length); }); }
  function render() {
    if (!M) return; var L = list(), ch = choices(L);
    if (V.drone && ch.indexOf(V.drone) < 0) V.drone = '';
    var chip = function (k, t) { return '<button type="button" class="dg-c' + (V.drone === k ? ' on' : '') + '" data-dg-drone="' + k + '" aria-pressed="' + (V.drone === k) + '">' + esc(t) + '</button>'; };
    var h = '<div class="dg"><p class="dg-in">ستّة أشياء تحمي طائرتك وتوسّع ما تصوّره بها، مع القطع المتوفّرة لدينا لكلّ منها.</p>' +
      '<div class="dg-l">اختر طائرتك لترى ما يناسبها</div><div class="dg-ch">' + chip('', 'الكلّ') + ch.map(function (k) { return chip(k, NAME[k]); }).join('') + '</div>' +
      '<div class="dg-nav">' + SEC.map(function (s, i) { return '<button type="button" data-dg-go="' + s.k + '">' + (i + 1) + ' · ' + s.t + '</button>'; }).join('') + '</div>';
    var rows = SEC.map(function (s, i) {
      var all = pick(s, L).map(function (p) { return { p: p, f: fits(p, V.drone) }; }).filter(function (x) { return x.f; })
        .sort(function (a, b) { return (V.drone ? b.f - a.f : 0) || String(a.p.name).localeCompare(String(b.p.name), 'en', { numeric: true }); }).map(function (x) { return x.p; });
      h += '<section class="dg-s" data-dg-sec="' + s.k + '"><h4 class="dg-h"><span class="dg-n">' + (i + 1) + '</span>' + s.t + '</h4><p class="dg-d">' + s.d + '</p>' +
        (all.length ? '<div class="dg-g" data-dg-grid="' + s.k + '"></div>' + (all.length > 6 && !V.all[s.k] ? '<button type="button" class="dg-more" data-dg-all="' + s.k + '">عرض الكلّ (' + all.length + ')</button>' : '')
          : '<div class="dg-none">' + (L.length ? 'لا تتوفّر حالياً قطعة لطرازك في هذا القسم. راسلنا وسنبحث لك عنها.' : 'جارٍ تحميل المنتجات…') + '</div>') + '</section>';
      return { k: s.k, items: V.all[s.k] ? all : all.slice(0, 6) };
    });
    M.setBody(h + '<div class="dg-next">الجزء الثاني قريباً</div></div>');
    rows.forEach(function (r) {
      var box = M.body.querySelector('[data-dg-grid="' + r.k + '"]'); if (!box || !g._buildProductCard) return;
      r.items.forEach(function (p) { try { var c = g._buildProductCard(p); c.classList.remove('fade-in-up'); box.appendChild(c); } catch (e) { console.warn('droneguide', e); } });
    });
  }
  function setDrone(k) {
    V.drone = k; V.all = {};
    try { if (k) localStorage.setItem(LS, k); else localStorage.removeItem(LS); } catch (_) {}
    var y = M.body.scrollTop; render(); M.body.scrollTop = y;
  }
  function share() {
    var u = new URL('drone.html', g.location.href).href + (V.drone ? '?d=' + V.drone : '');
    if (navigator.share) navigator.share({ title: 'أشياء لمحترف تصوير الدرون', url: u }).catch(function () {});
    else navigator.clipboard.writeText(u).then(function () { if (g.showToast) g.showToast('نُسخ الرابط', 'success'); }, function () { g.prompt('انسخ الرابط', u); });
  }
  function open(o) {
    o = o || {}; css(); if (M) { M.close(); M = null; }
    var saved = ''; try { saved = localStorage.getItem(LS) || ''; } catch (_) {}
    V.drone = o.drone || saved; V.all = {};
    M = g.GMTModal.open({ title: 'أشياء لمحترف تصوير الدرون — الجزء الأول', size: 'lg', id: 'gmt-droneguide', body: '', footer: [{ text: 'مشاركة الرابط', kind: 'ghost', onClick: function () { share(); return false; } }], onClose: function () { M = null; } });
    M.el.style.setProperty('z-index', '90', 'important');   /* تحت نافذة المنتج والسلّة (١٠٠) ⇐ تسكيرها بيرجّعه للأقسام */
    M.el.addEventListener('click', function (e) {
      var d = e.target.closest('[data-dg-drone]'); if (d) return setDrone(d.getAttribute('data-dg-drone'));
      var go = e.target.closest('[data-dg-go]'); if (go) { var s = M.body.querySelector('[data-dg-sec="' + go.getAttribute('data-dg-go') + '"]'); if (s) s.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
      var a = e.target.closest('[data-dg-all]'); if (a) { V.all[a.getAttribute('data-dg-all')] = 1; var y = M.body.scrollTop; render(); M.body.scrollTop = y; }
    });
    render();
    /* فتح من الرابط قبل ما توصل المنتجات ⇒ بيرسم لمّا توصل */
    var n = 0, had = list().length;
    (function wait() { if (!M || had || n++ > 60) return; if (list().length) return render(); setTimeout(wait, 250); })();
  }
  doc.addEventListener('gmt-fx-disp', function () { if (M) { var y = M.body.scrollTop; render(); M.body.scrollTop = y; } });
  g.GMTDroneGuide = { open: open, fits: fits, pick: pick, sections: SEC };
})(window);
