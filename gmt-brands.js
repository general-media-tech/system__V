/* gmt-brands.js — بنرات الماركات (STO-F90 · المالك seq 2467–2471)
   «البنر المجمع اسمنا مع كانون كثير سيء شيله … حمل من النت … هذول البنرات يتغيروا كل شوي ونحطهم في الموقع نفسهم كمان»
   مصدر واحد للمتجر والموقع: زيادة ماركة = سطر هون + شعارها SVG بـimg/brands/<k>.svg (رسم شعاعي ⇒ حادّ بكلّ قياس).
   slides(products) ⇒ الماركات بترتيبها مع عدد منتجات كلّ وحدة بالمتجر (بلا منتجات ⇒ الشعار بس بلا زرّ) ·
   mount(el, {products, onPick}) ⇒ بنر جاهز بيتبدّل لحاله لأيّ صفحة. */
(function (g) {
  'use strict';
  var L = [
    ['canon', 'Canon', /canon|كانون/i], ['dji', 'DJI', /\bdji\b|دي جي ?آ?اي/i], ['godox', 'Godox', /godox|جودوكس|غودوكس/i], ['sigma', 'SIGMA', /sigma|سيغما|سيجما/i], ['tamron', 'TAMRON', /tamron|تامرون|تمرون/i],
    ['nicefoto', 'NiceFoto', /nice ?f?h?oto|nice ?photo|نايس ?فوتو/i], ['neewer', 'NEEWER', /neewer|نيوير/i], ['yongnuo', 'YONGNUO', /yongnuo|yonu?gnuo|\byongo\b|يونغ/i], ['lensgo', 'LENSGO', /lensgo/i], ['mamen', 'MAMEN', /mamen/i],
    ['ulanzi', 'Ulanzi', /ulanzi|يولانزي/i], ['hollyland', 'Hollyland', /hollyland|هوليلاند/i], ['telesin', 'Telesin', /telesin/i], ['sandisk', 'SanDisk', /sandisk|سان ?ديسك/i],
    ['yuanman', 'YUANMAN', /yuanman|\bym[- ]?s?\d{2,4}|وايمن/i], ['plokama', 'PLOKAMA', /plokama|بلوكاما/i], ['tokqi', 'TOKQI', /tokqi/i], ['zsyb', 'ZSYB', /zsyb/i], ['amaran', 'amaran', /amaran|أماران|امران/i], ['kf', 'K&F CONCEPT', /k ?& ?f\b/i], ['triopo', 'TRIOPO', /triopo/i]
  ].map(function (x) { return { k: x[0], n: x[1], re: x[2], logo: 'img/brands/' + x[0] + '.svg' + (x[0] === 'sigma' ? '?v=2' : '') }; });
  /* بنرات الشعارات القديمة (المدموج مع اسمنا · كانون وسيغما بدقّة ضعيفة) — ما بتنعرض ولو رجعت من نسخة محفوظة */
  var OLD = /1000571728_|1000576972_|1000554967_|Logo__2__1779359037369/;
  function text(p) { var s = (Array.isArray(p.specs) ? p.specs : []).filter(function (x) { return x && /الماركة|brand/i.test(x.label || ''); }).map(function (x) { return x.value; }).join(' '); return [p.name, p.short_name, p.brand, s].join(' '); }
  function has(b, p) { return b.re.test(text(p)); }
  /* نصّ كلّ منتج بينبنى مرّة وحدة (كان ١٩ مرّة — مرّة لكلّ ماركة) */
  function slides(products) { var X = (products || []).filter(Boolean).map(text); return L.map(function (b) { return { brand: b, n: X.filter(function (t) { return b.re.test(t); }).length }; }); }
  function old(u) { return OLD.test(String(u || '')); }
  /* كلّ زيارة بتبلّش من ماركة تانية */
  function rotate(a) { var i = a.length ? Math.floor(Math.random() * a.length) : 0; return a.slice(i).concat(a.slice(0, i)); }
  function css() { if (document.getElementById('gmt-brands-css')) return; var s = document.createElement('style'); s.id = 'gmt-brands-css';
    s.textContent = '.gbr{position:absolute;inset:0;width:100%;height:100%;border:0;padding:0 16px 14px;background:radial-gradient(120% 120% at 50% 0,#fff 45%,#eef0f3 100%);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;font-family:inherit;color:#111}button.gbr{cursor:pointer}' +
      '.gbr img{width:min(62%,430px);height:38%;object-fit:contain}.gbr span{font:700 13.5px Cairo,Tajawal,sans-serif;background:#111;color:#fff;border-radius:999px;padding:7px 18px}' +
      '.gbr-box{position:relative;overflow:hidden;border-radius:18px;height:clamp(170px,26vw,300px);background:#fff}.gbr-box>.gbr{opacity:0;pointer-events:none;transition:opacity .5s}.gbr-box>.gbr.on{opacity:1;pointer-events:auto}@media (prefers-reduced-motion:reduce){.gbr-box>.gbr{transition:none}}';
    document.head.appendChild(s); }
  /* محتوى بنر وحدة: زرّ إذا إلها منتجات، وإلا الشعار لحاله. الصورة بتتحمّل بـload() وقت دورها */
  function el(s, onPick) { css(); var click = s.n > 0 && onPick, e = document.createElement(click ? 'button' : 'div'); e.className = 'gbr'; e.dataset.brand = s.brand.k;
    if (click) { e.type = 'button'; e.setAttribute('aria-label', 'عرض منتجات ' + s.brand.n); e.addEventListener('click', function () { onPick(s.brand, s.n); }); }
    e.dataset.logo = s.brand.logo; e.dataset.name = s.brand.n;
    if (click) { var t = document.createElement('span'); t.textContent = 'تصفّح منتجات ' + s.brand.n; e.appendChild(t); }
    return e; }
  /* الصورة بتنخلق وقت الدور (مو <img> بلا مصدر ناطر) · e = البنر نفسه أو الشريحة اللي فيها */
  function load(e) { var b = e && (e.dataset && e.dataset.logo ? e : e.querySelector && e.querySelector('.gbr[data-logo]')); if (!b) return; var i = document.createElement('img'); i.alt = b.dataset.name; i.decoding = 'async'; i.src = b.dataset.logo; b.removeAttribute('data-logo'); b.insertBefore(i, b.firstChild); }
  function mount(box, o) { o = o || {}; css(); box.classList.add('gbr-box'); box.innerHTML = ''; var S = o.slides || slides(o.products), R = box._gbrO = box._gbrO || rotate(L), E = R.map(function (b) { return S.filter(function (x) { return x.brand === b; })[0]; }).filter(Boolean).map(function (s) { return el(s, o.onPick); }), at = -1;
    E.forEach(function (e) { box.appendChild(e); });
    function go(i) { if (E[at]) E[at].classList.remove('on'); at = box._gbrI = i % E.length; E[at].classList.add('on'); load(E[at]); load(E[(at + 1) % E.length]); }
    if (!E.length) return; go(box._gbrI || 0); clearInterval(box._gbrT); box._gbrT = setInterval(function () { if (!document.hidden && box.isConnected) go(at + 1); }, o.every || 3500); }
  g.GMTBrands = { list: L, slides: slides, has: has, old: old, rotate: rotate, el: el, load: load, mount: mount };
})(typeof window !== 'undefined' ? window : globalThis);
