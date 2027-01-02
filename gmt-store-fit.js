/* gmt-store-fit.js — صفحة المتجر «ما يناسب جهازك» (المالك seq 3112 · 3146 «خليها مدمجه … وخط الكاميرات فوق الدرونات»).
   شاشة وحدة للكاميرا والطائرة: الكاميرات أوّلاً وبعدها الطائرات، ونفس الفلاتر ونفس بطاقة المتجر. ملحقات الكاميرا من gmt-camfinder (أدقّ بالعدسات)، والطائرة من gmt-relnet.
   store.html#fit ⇒ اختر الجهاز · #fit=avata2 ⇒ صفحته مباشرةً (رابط المشاركة) · #cam=r8&k=battery و#drone القدام بيفتحوا هون.
   العلاقات من gmt-relnet (نفس محرّك الجرد) على منتجات المتجر الظاهرة: بلا كمّيات ولا كلفة. النصوص بالفصحى. */
(function (g) {
  'use strict';
  if (g.GMTStoreFit) return;
  var el = null, O = null, key = '', q = '', pushed = false, DEVS = null, ROWS = null, F = '', all = {}, focus = '', LSC = 'gmt_my_cam', LSD = 'gmt_my_drone', FEW = g.innerWidth >= 768 ? 12 : 8;
  var KINDS = [['cam', 'الكاميرات', 'عرض كل الكاميرات'], ['drone', 'الطائرات', 'عرض كل الطائرات'], ['rc', 'أجهزة التحكّم', 'عرض كل أجهزة التحكّم']];
  /* أقسام الكاميرا من محرّكها، والباقي (أحزمة · مثبّتات…) من الشبكة — أقسام الشبكة اللي محرّك الكاميرا بيحسبها أدقّ بتنترك له */
  var CAMK = [['battery', 'بطاريات'], ['charger', 'شواحن'], ['grip', 'قبضات'], ['lens', 'عدسات'], ['adapter', 'محوّلات'], ['cover', 'كفرات وأغطية'], ['general', '']], COVERED = /بطاري|شاحن|شواحن|قبض|عدس|محو[ّ]?ل|كفر|غطا|أغطية|ذاكر|ذواكر|حقائب|حوافظ/;
  var AR = [[/افاتا|افتار/g, 'avata'], [/ميني|مينى/g, 'mini'], [/برو/g, 'pro'], [/اير/g, 'air'], [/نيو/g, 'neo'], [/فليب/g, 'flip'], [/مافيك|مافك/g, 'mavic'], [/كانون|كنون/g, 'canon'], [/تيلو/g, 'tello']];
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function latin(s) { s = String(s == null ? '' : s).toLowerCase().replace(/[٠-٩]/g, function (d) { return String(d.charCodeAt(0) - 0x0660); }).replace(/[أإآ]/g, 'ا'); AR.forEach(function (a) { s = s.replace(a[0], ' ' + a[1] + ' '); }); return s; }
  function hit(d, text) { var hay = latin(d.name).replace(/(\d)[^a-z0-9\u0600-\u06ff]+(?=\d)/g, '$1|').replace(/[^a-z0-9\u0600-\u06ff|]/g, ''), T = latin(text).split(/[^a-z0-9\u0600-\u06ff]+/).filter(Boolean); return T.every(function (t) { return hay.indexOf(t) >= 0; }); }
  function css() {
    if (document.getElementById('gmt-fit-css')) return; var s = document.createElement('style'); s.id = 'gmt-fit-css';
    s.textContent = 'html.gmt-fit-open .modal-overlay{z-index:9450}#gmt-fit{background:#f8fafc;overflow:auto;direction:rtl;color:#0f1219;font-family:inherit;-webkit-overflow-scrolling:touch}' +
      '#gmt-fit *{box-sizing:border-box}#gmt-fit [hidden]{display:none!important}.fit-top{position:sticky;top:0;z-index:2;background:#fff;border-bottom:1px solid #e5e7eb;padding:10px 12px}.fit-w{max-width:1100px;margin:0 auto}' +
      '.fit-h{display:flex;align-items:center;gap:8px}.fit-h h2{margin:0;flex:1;font-size:16px;font-weight:900}.fit-b{min-height:44px;min-width:44px;border:1px solid #e2e8f0;background:#fff;border-radius:12px;padding:0 14px;font:800 13px inherit;font-family:inherit;color:inherit;cursor:pointer}' +
      '.fit-red{background:#D5001C;border-color:#D5001C;color:#fff}.fit-in{width:100%;margin-top:8px;min-height:46px;border:1.5px solid #e2e8f0;border-radius:12px;padding:0 14px;font:600 16px inherit;font-family:inherit;background:#fff;color:inherit}' +
      '.fit-body{padding:12px 12px 48px}.fit-body h3{font-size:15px;font-weight:900;margin:18px 0 8px;border-inline-start:4px solid #D5001C;padding-inline-start:8px}' +
      '.fit-devs{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px}@media(min-width:768px){.fit-devs{grid-template-columns:repeat(auto-fill,minmax(170px,1fr))}}.fit-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}' +
      '.fit-card{display:flex;flex-direction:column;gap:6px;border:1px solid #e5e7eb;background:#fff;border-radius:14px;padding:10px;font:inherit;color:inherit;text-align:center;cursor:pointer;min-width:0}' +
      '.fit-b{font-family:inherit;font-weight:800;font-size:13.5px}.fit-chips{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0 4px}@media(max-width:767px){.fit-chips{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;margin-inline:-12px;padding:0 12px 4px}.fit-chips .fit-b{flex:none}}.fit-chips .fit-b[aria-pressed=true]{background:#111;border-color:#111;color:#fff}.fit-more{display:block;margin:10px auto 0}.fit-slot{display:flex;flex-direction:column;gap:4px;min-width:0}.fit-slot>.pc{width:100%;flex:1}.fit-slot small{color:#5b6472;font-size:12px;text-align:center}.fit-tip{display:flex;align-items:center;min-height:48px;margin-top:22px;padding:12px 16px;background:#fff;border:1px solid #e5e7eb;border-radius:14px;color:#111;font-weight:800;font-size:14px;text-decoration:none}' +
      '.fit-card img,.fit-card i{display:block;width:100%;aspect-ratio:1;object-fit:contain;border-radius:10px;background:#fff}.fit-card i{background:#f1f5f9}.fit-card b{font-size:12.5px;line-height:1.45;font-weight:700;overflow-wrap:anywhere}' +
      '.fit-card small{color:#64748b;font-size:11.5px}.fit-card em{font-style:normal;font-weight:900;font-size:14px;color:#D5001C;margin-top:auto}.fit-dev{flex-direction:row;align-items:center;text-align:start;min-height:64px}.fit-dev img,.fit-dev i{width:46px;flex:none}' +
      '.fit-hero{display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin-bottom:4px}.fit-hero div{flex:1;min-width:180px}.fit-hero strong{display:block;font-size:18px;font-weight:900;line-height:1.4}.fit-hero span{color:#64748b;font-size:12.5px}' +
      '.fit-body .rn-s h4{font-size:15px;font-weight:900;margin:18px 0 8px}.fit-empty{text-align:center;color:#64748b;padding:36px 12px}#gmt-fit button:focus-visible,#gmt-fit input:focus-visible{outline:3px solid #D5001C;outline-offset:2px}';
    document.head.appendChild(s);
  }
  function pic(p) { return p && p.image_url ? '<img src="' + esc(p.image_url) + '" alt="" loading="lazy" onerror="this.replaceWith(document.createElement(\'i\'))">' : '<i></i>'; }
  /* بطاقة المتجر نفسها (سعر · سلّة · مفضّلة) إذا المنتج بالمتجر، وإلا بطاقة بسيطة */
  function sp(id) { return SP[String(id)]; }
  var SP = {};
  function fill() { [].forEach.call(el.querySelectorAll('[data-fit-slot]'), function (b) { try { var c = g._buildProductCard(sp(b.getAttribute('data-fit-slot'))); c.classList.remove('fade-in-up'); b.insertBefore(c, b.firstChild); } catch (e) { console.warn('store-fit', e); b.hidden = true; } }); }
  function card(r) { var p = r.p; if (g._buildProductCard && sp(p.id)) return '<div class="fit-slot" data-fit-slot="' + esc(p.id) + '" data-fit-p="' + esc(p.id) + '">' + (r.why ? '<small>' + esc(r.why) + '</small>' : '') + '</div>';
    return '<button type="button" class="fit-card" data-fit-p="' + esc(p.id) + '">' + pic(p) + '<b>' + esc(p.name) + '</b><small>' + esc(r.why || '') + '</small><em>' + esc(O.price(p)) + '</em></button>'; }
  function device() {
    if (!key) return null;
    if (key.indexOf('p:') === 0) { var p = ROWS.filter(function (x) { return String(x.id) === key.slice(2); })[0]; if (!p) return null; var k = g.GMTRelNet.deviceKey(p); return { key: key, kind: k ? 'dev' : 'item', name: p.name, p: p }; }
    var k = key.toLowerCase(); return DEVS.filter(function (d) { return d.key.toLowerCase() === k; })[0] || DEVS.filter(function (d) { return d.cam && d.cam.key === k; })[0];
  }
  function group(L) { var ks = [], by = {}; L.forEach(function (r) { if (!by[r.k]) { by[r.k] = []; ks.push(r.k); } by[r.k].push(r); }); return ks.map(function (k) { return { t: k, L: by[k] }; }); }
  /* الأجهزة: كاميرات المحرّكين مدموجين بلا تكرار */
  function devs() {
    var D = g.GMTRelNet.devices(ROWS), C = g.GMTCamFinder ? g.GMTCamFinder.cameras() : [], used = {}, cams = [];
    var rel = D.filter(function (d) { return d.kind === 'cam'; }), kf = function (n) { return g.GMTCamFinder ? g.GMTCamFinder.keyOf(String(n).replace(/^canon\s*/i, '')) : ''; };
    C.forEach(function (c) { var d = rel.filter(function (x) { return !used[x.key] && kf(x.name) === c.key; })[0]; if (d) used[d.key] = 1; cams.push({ key: d ? d.key : c.key, kind: 'cam', name: 'Canon ' + c.name, p: d ? d.p : { id: 'cam:' + c.key, name: 'Canon ' + c.name, virtual: true }, cam: c }); });
    rel.forEach(function (d) { if (!used[d.key]) cams.push(d); });
    var pics = function (L) { return L.map(function (d, i) { return [d, i]; }).sort(function (a, b) { return (!!(b[0].p && b[0].p.image_url)) - (!!(a[0].p && a[0].p.image_url)) || a[1] - b[1]; }).map(function (x) { return x[0]; }); };   /* اللي منبيعه أوّل */
    return pics(cams).concat(pics(D.filter(function (d) { return d.kind === 'drone'; })), D.filter(function (d) { return d.kind === 'rc'; }));
  }
  /* «يناسب كلّ الكاميرات»: كلّ قطعة بقسمها (كانت الفلاشات والترايبودات مكوّمة تحت «ذواكر وحقائب») */
  var GEN = [['بطاقات ذاكرة', /ذاكر|memory|\bsd\b|cfexpress/i], ['حقائب', /حقيب|شنط|شنت/], ['ترايبودات وحوامل', /ترايبود|tripod|مونوبود|monopod|ستاند/i], ['فلاشات وملحقاتها', /فلاش|flash|speedlite|سبيدلايت|تريغر|trigger|godox (v|x|ad|tt)/i]];
  function genOf(p, k) { var n = p.name || ''; for (var i = 0; i < GEN.length; i++) if (GEN[i][1].test(n)) return GEN[i][0]; try { if (/فلاش/.test((g._catPath((p.category_ids || [p.category_id])[0]) || [])[1] || '')) return GEN[3][0]; } catch (_) {} return k && k !== 'أخرى' ? k : 'لوازم أخرى'; }
  function camGroups(d, acc) {
    var seen = {}, out = [], CF = g.GMTCamFinder, by = {}; acc.forEach(function (r) { by[String(r.p.id)] = r.k; });
    CAMK.forEach(function (k) { var L = CF.match(d.cam, k[0]).filter(function (p) { return p && !seen[p.id] && (seen[p.id] = 1); }).map(function (p) { return { p: p, why: '', k: k[1] || genOf(p, by[String(p.id)]) }; }); if (L.length) out = out.concat(group(L)); });
    /* الباقي من الشبكة بينضمّ لنفس القسم إذا موجود */
    var more = group(acc.filter(function (r) { return !seen[r.p.id] && !COVERED.test(r.k); }).map(function (r) { return { p: r.p, why: r.why, k: genOf(r.p, r.k) }; })).filter(function (x) { var o = out.filter(function (y) { return y.t === x.t; })[0]; if (o) o.L = o.L.concat(x.L); return !o; });
    var ord = CAMK.map(function (k) { return k[1]; }).filter(Boolean).concat(GEN.map(function (x) { return x[0]; })), at = function (x) { var n = ord.indexOf(x.t); return x.t === 'لوازم أخرى' ? 99 : n < 0 ? 50 : n; };
    return out.concat(more).map(function (x, n) { return [x, at(x), n]; }).sort(function (a, b) { return a[1] - b[1] || a[2] - b[2]; }).map(function (x) { return x[0]; });
  }
  function devBtn(k, p, name) { return '<button type="button" class="fit-card fit-dev" data-fit-d="' + esc(k) + '">' + pic(p) + '<b>' + esc(name) + '</b></button>'; }
  /* (seq 3118) أيّ منتج بالمتجر — مو بس الأجهزة — إله صفحة ارتباطاته */
  function ls(k) { try { return localStorage.getItem(k) || ''; } catch (_) { return ''; } }
  function put(k, v) { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch (_) {} }
  function mine(d) { return d.kind === 'cam' ? !!(d.cam && ls(LSC) === d.cam.key) : d.kind === 'drone' && ls(LSD) === d.key; }
  /* كاميرا الزبون المحفوظة ⇒ شارة «يناسب كاميرتك» على بطاقات المتجر (نفس gmt-camfinder) */
  function keep(d, on) { if (d.kind === 'cam' && d.cam) { if (on) put(LSC, d.cam.key); else g.GMTCamFinder.forget(); try { if (g.GMTCamFinder.onCam) g.GMTCamFinder.onCam(); } catch (_) {} } else if (d.kind === 'drone') put(LSD, on ? d.key : ''); }
  function list() {
    var F2 = q ? DEVS.filter(function (d) { return hit(d, q); }) : DEVS, P = q ? ROWS.filter(function (p) { return hit(p, q); }) : [], M = q ? [] : DEVS.filter(mine);
    if (!F2.length && !P.length) return '<div class="fit-empty">لم نعثر على جهاز أو منتج بهذا الاسم. يُرجى التأكّد من الكتابة، مثل: R50 أو Avata 2.</div>';
    var grid = function (L) { return '<div class="fit-devs">' + L.map(function (d) { return devBtn(d.key, d.p, d.name); }).join('') + '</div>'; };
    return (M.length ? '<h3>أجهزتك</h3>' + grid(M) : '') +
      KINDS.map(function (k) { var L = F2.filter(function (d) { return d.kind === k[0]; }), few = !q && !all[k[0]] && L.length > FEW + 2; return L.length ? '<section data-fit-k="' + k[0] + '"><h3>' + k[1] + '</h3>' + grid(few ? L.slice(0, FEW) : L) + (few ? '<button type="button" class="fit-b fit-more" data-fit-all="' + k[0] + '">' + k[2] + ' (' + L.length + ')</button>' : '') + '</section>' : ''; }).join('') +
      (P.length ? '<h3>المنتجات</h3><div class="fit-devs">' + P.slice(0, 60).map(function (p) { return devBtn('p:' + p.id, p, p.name); }).join('') + '</div>' + (P.length > 60 ? '<div class="fit-empty">يُرجى تحديد البحث أكثر لعرض بقية النتائج.</div>' : '') : (q ? '' : '<div class="fit-empty">ويمكنكم كتابة اسم أيّ منتج لعرض ما يرتبط به.</div>'));
  }
  var PARTS = [['acc', ''], ['host', 'يُستخدم مع'], ['same', 'الموديل نفسه'], ['alt', 'بدائل عنه (لا تُركَّب معه)'], ['near', 'من القسم نفسه']];
  function sheet(d) {
    var R = g.GMTRelNet.relateStore(d.p, ROWS), item = d.kind === 'item' || d.kind === 'dev', G = d.cam ? camGroups(d, R.acc) : group(R.acc), n = G.reduce(function (s, x) { return s + x.L.length; }, 0);
    if (F && !G.some(function (x) { return x.t === F; })) F = '';
    var head = item ? 'المنتجات المرتبطة بـ ' + d.name : 'كلّ ما يتوافق مع ' + d.name;
    var rest = PARTS.slice(1).filter(function (x) { return item || x[0] === 'host' && !d.cam; }).map(function (x) { return R[x[0]].length ? '<section data-fit-r="' + x[0] + '"><h3>' + x[1] + '</h3><div class="fit-grid">' + R[x[0]].map(card).join('') + '</div></section>' : ''; }).join('');
    var total = item ? PARTS.reduce(function (s, x) { return s + R[x[0]].length; }, 0) : n, tip = d.kind === 'cam' ? ['camera-accessories', 'نصائح لاختيار ملحقات الكاميرا'] : d.kind === 'drone' ? ['drone-accessories', 'نصائح لاختيار ملحقات الدرون'] : null;
    return '<div class="fit-hero">' + (item ? '<button type="button" class="fit-card fit-dev" data-fit-p="' + esc(d.p.id) + '" style="flex:none;width:100%">' + pic(d.p) + '<b>' + esc(d.p.name) + '</b><em style="margin:0">' + esc(O.price(d.p)) + '</em></button>' : '') +
      '<div><strong>' + esc(head) + '</strong><span>' + total + (item ? ' من المنتجات المرتبطة' : ' من الملحقات المتوافقة') + '</span></div><button type="button" class="fit-b fit-red" data-fit-share>مشاركة الصفحة</button><button type="button" class="fit-b" data-fit-change>جهاز آخر</button>' +
      (!item && mine(d) ? '<button type="button" class="fit-b" data-fit-forget>إزالة من أجهزتي</button>' : '') + '</div>' + (item ? g.GMTRelNet.compatBox(d.p, true) : '') +
      (G.length > 1 ? '<div class="fit-chips" role="group" aria-label="نوع الملحقات">' + [['', 'الكلّ']].concat(G.map(function (x) { return [x.t, x.t]; })).map(function (x) { return '<button type="button" class="fit-b" data-fit-f="' + esc(x[0]) + '" aria-pressed="' + (F === x[0]) + '">' + esc(x[1]) + '</button>'; }).join('') + '</div>' : '') +
      G.filter(function (x) { return !F || x.t === F; }).map(function (x) { return '<section data-fit-g="' + esc(x.t) + '"><h3>' + esc(x.t) + ' (' + x.L.length + ')</h3><div class="fit-grid">' + x.L.map(card).join('') + '</div></section>'; }).join('') + (F ? '' : rest) +
      (total ? '' : '<div class="fit-empty">لا تتوفّر منتجات مرتبطة مسجّلة حالياً. راسلنا وسنبحث لك عنها.</div>') + (tip ? '<a class="fit-tip" href="guide/' + tip[0] + '.html">' + tip[1] + '</a>' : '');
  }
  function draw() {
    var d = device(); if (key && !d) key = '';
    el.querySelector('.fit-body .fit-w').innerHTML = d ? sheet(d) : list();
    el.querySelector('.fit-in').hidden = !!d; fill(); el.scrollTop = 0;
    if (!d && focus) { var f = el.querySelector('[data-fit-k="' + focus + '"]'); focus = ''; if (f) el.scrollTop = Math.max(0, f.getBoundingClientRect().top - el.querySelector('.fit-top').offsetHeight - 4); }
  }
  function hash() { return '#fit' + (key ? '=' + encodeURIComponent(key) : ''); }
  function setHash(push) { var u = location.pathname + location.search + hash(); if (push) history.pushState({ fit: 1 }, '', u); else history.replaceState(history.state, '', u); }
  function remove() { if (!el) return; el.remove(); el = null; pushed = false; document.documentElement.classList.remove('gmt-fit-open'); document.documentElement.style.overflow = ''; g.removeEventListener('popstate', sync); g.removeEventListener('hashchange', sync); }
  /* زرّ الرجوع: خرج من #fit (وما فتح منتج من جوّاها) ⇒ تنسكّر */
  function sync() { if (el && !/^#(fit|product=|package=)/.test(location.hash)) remove(); }
  function close() { var was = pushed; remove(); if (/^#fit/.test(location.hash)) { if (was) history.back(); else history.replaceState(null, '', location.pathname + location.search); } }
  function share(cur) {
    var d = device(); if (!d) return; var url = location.origin + location.pathname + '?direct=1' + (cur ? '&cur=' + cur : '') + hash(), data = { title: d.name, text: 'كلّ ما يتوافق مع ' + d.name, url: url };
    var copy = function () { var t = data.text + '\n' + url; navigator.clipboard.writeText(t).then(function () { if (g.showToast) g.showToast('تم نسخ الرابط', 'success'); }, function () { g.prompt('انسخ الرابط:', url); }); };
    if (navigator.share) navigator.share(data).catch(function (e) { if (!e || e.name !== 'AbortError') copy(); }); else copy();
  }
  /* open({ rows, price(p), show(id), key }) — نداء تاني بنفس المفتاح والمنتجات ما بيعيد الرسم */
  function open(o) {
    var k = String(o.key || ''), fresh = !el;
    if (!fresh && ROWS === o.rows && k.toLowerCase() === key.toLowerCase() && !o.focus && !o.kind) return;   /* hashchange بعد ما نظّفنا الرابط ⇒ ولا شي */
    O = o; focus = o.focus || ''; if (fresh) q = ''; if (fresh || o.kind || k.toLowerCase() !== key.toLowerCase()) F = ''; /* المنتجات تجدّدت ⇒ الفلتر بيضلّ */ CAMK.forEach(function (x) { if (x[0] === o.kind) F = x[1]; });
    css(); if (ROWS !== o.rows || !DEVS) { ROWS = o.rows; SP = {}; (o.products || []).forEach(function (p) { SP[String(p.id)] = p; }); DEVS = devs(); }
    key = k;
    if (fresh) {
      el = document.createElement('div'); el.id = 'gmt-fit'; g.GMTUI.cover(el, 'z-index:9400').removeAttribute('data-gmt-modal');   /* الرجوع بإيد الصفحة نفسها (#fit)، مو gmt-back */
      el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'ما يناسب جهازك');
      el.innerHTML = '<div class="fit-top"><div class="fit-w"><div class="fit-h"><h2>ما يناسب جهازك</h2><span class="cur-seg" role="group" aria-label="عملة عرض الأسعار"><button type="button" data-store-cur="usd"><b>$</b></button><button type="button" data-store-cur="syp"><b>ل.س</b></button></span><button type="button" class="fit-b" data-fit-x aria-label="إغلاق">✕</button></div><input class="fit-in" type="search" autocomplete="off" placeholder="اكتب اسم الكاميرا أو الطائرة: R50، Avata 2" aria-label="اسم الجهاز أو المنتج"></div></div><div class="fit-body"><div class="fit-w"></div></div>';
      document.body.appendChild(el); document.documentElement.style.overflow = 'hidden'; document.documentElement.classList.add('gmt-fit-open');
      pushed = !/^#fit/.test(location.hash); setHash(pushed);
      el.addEventListener('input', function (e) { if (e.target.classList.contains('fit-in')) { q = e.target.value; draw(); } });
      el.addEventListener('click', function (e) {
        var x;
        if (e.target.closest('[data-fit-x]')) close();
        else if ((x = e.target.closest('[data-fit-d]'))) { key = x.getAttribute('data-fit-d'); F = ''; var d = device(); if (d) keep(d, true); setHash(false); draw(); }
        else if ((x = e.target.closest('[data-fit-f]'))) { F = x.getAttribute('data-fit-f'); draw(); }
        else if ((x = e.target.closest('[data-fit-all]'))) { all[x.getAttribute('data-fit-all')] = 1; var y = el.scrollTop; draw(); el.scrollTop = y; }
        else if (e.target.closest('[data-fit-forget]')) { var m = device(); if (m) keep(m, false); draw(); }
        else if (e.target.closest('[data-fit-change]')) { key = ''; q = ''; F = ''; el.querySelector('.fit-in').value = ''; setHash(false); draw(); }
        else if ((x = e.target.closest('[data-fit-share]'))) g.GMTRelNet.askCur(x, { store: true }, share);
        else if ((x = e.target.closest('[data-fit-p]')) && !(x.hasAttribute('data-fit-slot') && e.target.closest('.pc'))) O.show(x.getAttribute('data-fit-p'));
      });
      g.addEventListener('popstate', sync); g.addEventListener('hashchange', sync);
    }
    draw(); if (g.paintStoreCur) g.paintStoreCur();
  }
  /* (SH-F80) الزائر بدّل العملة ⇐ الأسعار بتتبدّل وهو مكانه */
  document.addEventListener('gmt-fx-disp', function () { if (!el) return; var y = el.scrollTop; draw(); el.scrollTop = y; });
  g.GMTStoreFit = { open: open, close: close, _hit: hit };
})(typeof window !== 'undefined' ? window : globalThis);
