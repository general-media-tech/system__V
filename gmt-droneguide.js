/* gmt-droneguide.js — «أشياء لمحترف تصوير الدرون» (STO-Y11 · المالك seq 3113)
   نافذة بالمتجر: ستّة أقسام من فيديو المالك، لكلّ قسم تعريف قصير ومنتجاته من المتجر نفسه (نفس البطاقة والسعر والسلّة) · «اختر طائرتك» بيفلتر.
   الرابط: store.html#drone10  أو  store.html#drone10=mini4pro  ·  رابط المشاركة للفيديو: drone.html
   التوافق من محرّك المتجر نفسه (GMTRelNet.relateStore / devices — متل صفحة #fit، ما في محرّك تاني).
   GMTDroneGuide.open({ drone, load: async () => صفوف relnet, openFit(مفتاح) }) · .pick(قسم, منتجات) */
(function (g) {
  'use strict';
  if (g.GMTDroneGuide) return;
  var doc = g.document, LS = 'gmt_my_drone', M = null, O = {}, V = { drone: '', all: {} }, ROWS = null, DEVS = [], FIT = {};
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
  function pick(s, list) { return list.filter(function (p) { return s.re.test(p.name || '') && !(s.no && s.no.test(p.name)) && isDrone(p); }); }
  /* معرّفات ملحقات الطراز بترتيب المحرّك (البطارية أوّل…) */
  function fit(key) {
    if (FIT[key]) return FIT[key];
    var d = DEVS.filter(function (x) { return x.key === key; })[0], m = {};
    if (d) g.GMTRelNet.relateStore(d.p, ROWS).acc.forEach(function (r, i) { m[String(r.p.id)] = i + 1; });
    return (FIT[key] = m);
  }
  function choices(list) {
    var inSec = {}; SEC.forEach(function (s) { pick(s, list).forEach(function (p) { inSec[String(p.id)] = 1; }); });
    /* بس الطرازات اللي إلها قطعة خاصّة: اللي ما إلها غير العامّ (منصّة · إسقاط · حامل) بتشوفه تحت «الكلّ» */
    var own = DEVS.map(function (d) { return { d: d, ids: Object.keys(fit(d.key)).filter(function (id) { return inSec[id]; }) }; }).filter(function (x) { return x.ids.length; }), seen = {};
    own.forEach(function (x) { x.ids.forEach(function (id) { seen[id] = (seen[id] || 0) + 1; }); });
    return own.filter(function (x) { return x.d.key === V.drone || x.ids.some(function (id) { return seen[id] < own.length / 2; }); }).map(function (x) { return x.d; });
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
    if (!M) return; var L = list(), ch = choices(L), cur = ch.filter(function (d) { return d.key === V.drone; })[0];
    if (V.drone && !cur && ROWS) V.drone = '';
    var chip = function (k, t) { return '<button type="button" class="dg-c' + (V.drone === k ? ' on' : '') + '" data-dg-drone="' + k + '" aria-pressed="' + (V.drone === k) + '">' + esc(t) + '</button>'; };
    var h = '<div class="dg"><p class="dg-in">ستّة أشياء تحمي طائرتك وتوسّع ما تصوّره بها، مع القطع المتوفّرة لدينا لكلّ منها.</p>' +
      '<div class="dg-l">اختر طائرتك لترى ما يناسبها</div><div class="dg-ch">' + chip('', 'الكلّ') + ch.map(function (d) { return chip(d.key, d.name.replace(/^DJI /, '')); }).join('') + '</div>' +
      (cur && O.openFit ? '<button type="button" class="dg-more" data-dg-fit="' + esc(cur.key) + '">كلّ ما يتوافق مع ' + esc(cur.name) + '</button>' : '') +
      '<div class="dg-nav">' + SEC.map(function (s, i) { return '<button type="button" data-dg-go="' + s.k + '">' + (i + 1) + ' · ' + s.t + '</button>'; }).join('') + '</div>';
    var rows = SEC.map(function (s, i) {
      var F = cur ? fit(cur.key) : null, all = pick(s, L).filter(function (p) { return !F || F[String(p.id)]; })
        .sort(function (a, b) { return F ? F[String(a.id)] - F[String(b.id)] : String(a.name).localeCompare(String(b.name), 'en', { numeric: true }); });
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
    o = o || {}; O = o; css(); if (M) { M.close(); M = null; }
    ROWS = null; DEVS = []; FIT = {};
    var saved = ''; try { saved = localStorage.getItem(LS) || ''; } catch (_) {}
    V.drone = o.drone || saved; V.all = {};
    M = g.GMTModal.open({ title: 'أشياء لمحترف تصوير الدرون — الجزء الأول', size: 'lg', id: 'gmt-droneguide', body: '', footer: [{ text: 'مشاركة الرابط', kind: 'ghost', onClick: function () { share(); return false; } }], onClose: function () { M = null; } });
    M.el.style.setProperty('z-index', '90', 'important');   /* تحت نافذة المنتج والسلّة (١٠٠) ⇐ تسكيرها بيرجّعه للأقسام */
    M.el.addEventListener('click', function (e) {
      var d = e.target.closest('[data-dg-drone]'); if (d) return setDrone(d.getAttribute('data-dg-drone'));
      var go = e.target.closest('[data-dg-go]'); if (go) { var s = M.body.querySelector('[data-dg-sec="' + go.getAttribute('data-dg-go') + '"]'); if (s) s.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
      var f = e.target.closest('[data-dg-fit]'); if (f) { var k = f.getAttribute('data-dg-fit'); M.close(); setTimeout(function () { O.openFit(k); }, 350); return; }   /* تسكير النافذة بيرجّع بالتاريخ ⇒ منفتح بعده */
      var a = e.target.closest('[data-dg-all]'); if (a) { V.all[a.getAttribute('data-dg-all')] = 1; var y = M.body.scrollTop; render(); M.body.scrollTop = y; }
    });
    render();
    /* فتح من الرابط قبل ما توصل المنتجات ⇒ بيستنّاها، وبعدها التوافق من المحرّك */
    var n = 0, me = M;
    (function wait() {
      if (M !== me) return;
      if (!list().length) { if (n++ < 60) setTimeout(wait, 250); return; }
      Promise.resolve(O.load ? O.load() : list()).then(function (rows) {
        if (M !== me) return; ROWS = rows; DEVS = g.GMTRelNet.devices(rows).filter(function (d) { return d.kind === 'drone'; }); FIT = {}; render();
      }).catch(function (e) { console.warn('droneguide', e); });
    })();
  }
  doc.addEventListener('gmt-fx-disp', function () { if (M) { var y = M.body.scrollTop; render(); M.body.scrollTop = y; } });
  g.GMTDroneGuide = { open: open, pick: pick, sections: SEC };
})(window);
