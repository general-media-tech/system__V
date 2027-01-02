/* (STO-F76 · STO-F77 · seq 2432 «صورة تجهيزات استديو كل ما ما تاشر على منتج يعرضلك ياه») صورة استوديو تفاعلية
   التخزين: gmt_settings · key=store_scene = {on,title,img,ratio,points:[{x,y,id}]} — س/ص نسبة مئوية من الصورة · id = منتج المتجر.
   لا سعر ولا اسم محفوظ: بينقروا من منتجات المتجر لحظة العرض. نقطة منتجها مو ظاهر ⇒ ما بتبيّن · ما في نقاط ⇒ القسم كلّه ما بيبيّن.
   GMTScene: load() · view(host, scene, opt) للمتجر · edit(host, opt) لأدمن المتجر · clean(v) تنظيف أيّ قيمة جاية من القاعدة */
(function (g) {
  'use strict';
  if (g.GMTScene) return;
  var d = g.document, KEY = 'store_scene', MAX = 20;
  function num(v) { var n = Number(v); return isFinite(n) ? Math.min(100, Math.max(0, Math.round(n * 100) / 100)) : null; }
  function clean(v) {
    v = v && typeof v === 'object' ? v : {}; var r = Number(v.ratio);
    return { on: v.on !== false, title: String(v.title || '').slice(0, 80), img: typeof v.img === 'string' ? v.img : '', ratio: r > 0.4 && r < 4 ? Math.round(r * 1000) / 1000 : 1.6,
      points: (Array.isArray(v.points) ? v.points : []).map(function (p) { if (!p) return p; var o = { x: num(p.x), y: num(p.y), id: String(p.id == null ? '' : p.id) }, r = Number(p.r); if (r >= 6 && r <= 50) o.r = Math.round(r * 10) / 10; return o; }).filter(function (p) { return p && p.id && p.x != null && p.y != null; }).slice(0, MAX) };
  }
  function db() { var D = g.GMT_DB && g.GMT_DB.MAIN; return D && D.url ? { u: D.url + '/rest/v1/gmt_settings', h: { apikey: D.key, Authorization: 'Bearer ' + D.key, 'Content-Type': 'application/json' } } : null; }
  function load() {
    var D = db(); if (!D) return Promise.reject(new Error('إعداد القاعدة غير متاح'));
    return fetch(D.u + '?key=eq.' + KEY + '&select=value', { headers: D.h }).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (a) { var v = {}; try { v = JSON.parse((a[0] && a[0].value) || '{}'); } catch (_) {} return clean(v); });
  }
  async function save(v) {
    var D = db(); if (!D) throw new Error('إعداد القاعدة غير متاح');
    var r = await fetch(D.u + '?on_conflict=key', { method: 'POST', headers: Object.assign({}, D.h, { Prefer: 'resolution=merge-duplicates,return=representation' }), body: JSON.stringify({ key: KEY, value: JSON.stringify(clean(v)), updated_at: new Date().toISOString() }) });
    if (!r.ok) throw new Error('HTTP ' + r.status); var b = await r.json().catch(function () { return []; }); if (!Array.isArray(b) || !b.length) throw new Error('لم يُحفظ');
  }
  function el(t, cls, txt) { var e = d.createElement(t); if (cls) e.className = cls; if (txt != null) e.textContent = txt; if (t === 'button') e.type = 'button'; return e; }
  function pic(u) { return g.safeImg ? g.safeImg(u, '') : (/^https:\/\/|^[\w./-]+$/.test(String(u || '')) ? u : ''); }
  function css() {
    if (d.getElementById('gsc-css')) return; var s = el('style'); s.id = 'gsc-css';
    s.textContent = '.gsc{position:relative}.gsc-im{position:relative;border-radius:18px;overflow:hidden;background:#15171c;direction:ltr}.gsc-im>img{display:block;width:100%;height:100%;object-fit:cover}' +
      '.gsc-p{position:absolute;width:44px;height:44px;margin:-22px 0 0 -22px;border:0;padding:0;background:none;cursor:pointer;display:flex;align-items:center;justify-content:center;z-index:1}' +
/* (seq 3107 «اعتمد الزجاجي») زجاج غامق خفيف بإطار أبيض ⇒ بيبيّن على البضاعة السودا والبيضا · المختارة بيضا بقلب أحمر */
      '.gsc-p::before{content:"";position:absolute;width:32px;height:32px;border-radius:50%;box-sizing:border-box;background:rgba(18,20,26,.3);border:1.5px solid #fff;-webkit-backdrop-filter:blur(5px);backdrop-filter:blur(5px);box-shadow:0 0 0 1px rgba(0,0,0,.14),0 3px 12px rgba(0,0,0,.38);transition:background .25s,transform .25s}' +
      '.gsc-p::after{content:"";position:absolute;width:9px;height:9px;border-radius:50%;background:#fff;box-shadow:0 0 3px rgba(0,0,0,.45);transition:background .25s,transform .25s}.gsc-p.on{z-index:4}.gsc-p.on::before,.gsc-p:hover::before{background:#fff;transform:scale(1.12)}.gsc-p.on::after,.gsc-p:hover::after{background:#D5001C;box-shadow:none;transform:scale(1.4)}.gsc-p:focus-visible{outline:3px solid #fff;border-radius:50%}' +
      /* التضوية: دائرة فاتحة على القطعة وباقي الصورة بيعتم */
      '.gsc-spot{position:absolute;border-radius:50%;transform:translate(-50%,-50%);box-shadow:0 0 34px 3000px rgba(8,10,16,.58);opacity:0;pointer-events:none;transition:opacity .35s,left .5s ease,top .5s ease,width .5s ease,height .5s ease;z-index:0}.gsc-spot.on{opacity:1}.gsc-im.lit .gsc-p:not(.on){opacity:.6}' +
      '.gsc-tag{position:absolute;z-index:5;pointer-events:none;max-width:84%;display:flex;gap:8px;align-items:center;direction:rtl;background:rgba(255,255,255,.97);color:#111;border-radius:12px;padding:6px 11px;font:700 12.5px/1.5 Cairo,sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.35);opacity:0;transition:opacity .25s}.gsc-tag.on{opacity:1}.gsc-tag b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:700}.gsc-tag em{font-style:normal;font-weight:800;color:#D5001C;white-space:nowrap}' +
      '.gsc-c{display:flex;gap:12px;align-items:center;background:#fff;border:1px solid #eceef1;border-radius:16px;padding:12px;margin-top:10px;box-shadow:0 6px 20px rgba(15,20,30,.08);direction:rtl;min-height:98px}.gsc-c[hidden]{display:none}' +
      '.gsc-c>img{width:84px;height:84px;object-fit:contain;border-radius:12px;background:#f6f7f8;flex-shrink:0;cursor:pointer}.gsc-t{flex:1;min-width:0}.gsc-n{font:700 14px/1.5 Cairo,sans-serif;color:#111;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;cursor:pointer}.gsc-pr{font:800 15px Cairo,sans-serif;color:#D5001C;margin:2px 0 8px}' +
      '.gsc-b{display:flex;gap:8px}.gsc-b button,.gsc-all,.gsc-nav button{border:0;border-radius:11px;min-height:40px;padding:0 14px;font:800 13px Cairo,sans-serif;cursor:pointer}.gsc-1{background:#D5001C;color:#fff}.gsc-2{background:#f1f3f5;color:#111}' +
      '.gsc-f{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:10px;flex-wrap:wrap}.gsc-nav{display:flex;align-items:center;gap:8px;font:700 13px Cairo,sans-serif;color:#4b5563}.gsc-nav button{background:#f1f3f5;width:42px;padding:0;font-size:18px}.gsc-all{background:#111;color:#fff;min-height:44px}' +
      '@media(min-width:1024px){.gsc>.gsc-c{position:absolute;width:320px;margin:0;z-index:5;box-shadow:0 14px 40px rgba(0,0,0,.3)}.gsc>.gsc-c>img{width:96px;height:96px}}' +
      '@media(prefers-reduced-motion:no-preference){.gsc-im:not(.lit) .gsc-p::before{animation:gscp 2.4s ease-in-out infinite}@keyframes gscp{50%{box-shadow:0 0 0 8px rgba(255,255,255,.2),0 3px 12px rgba(0,0,0,.38)}}}';
    d.head.appendChild(s);
  }
  function money(v) { try { return g.smU ? g.smU(v) : '$' + v; } catch (_) { return '$' + v; } }
  function price(p) { return parseFloat(p && p.price || 0) || 0; }
  /* منتج بخيارات لازم ينختار منها ⇒ بيفتح صفحته بدل ما ينضاف أعمى */
  function mustPick(p) { return (p.options || []).some(function (o) { return o && Array.isArray(o.values) && o.values.length > 1; }); }

  /* (seq 3088 «طبّقها حرفياً على البكجات») opt.cardHost ⇒ النقاط فوق صورة الباقة جوّا العارض، والبطاقة والأسهم بمكان تاني (تحت الصورة) · price(p) نصّ السعر ·
     lone(p) = قطعة مو بالمتجر (بلا أزرار) · tap() كبسة على الصورة نفسها · all {label,run} بدل «أضف الكلّ» · hint · onShow() */
  /* opt: products · sum([p]) نصّ المجموع بنفس حساب السلّة · add(p) · open(id) · addAll([{id,qty}]) ⇒ عدد اللي انضاف · state(p) */
  function view(host, scene, opt) {
    scene = clean(scene); var by = {}; (opt.products || []).forEach(function (p) { by[String(p.id)] = p; });
    var pts = scene.points.filter(function (p) { return by[p.id]; }), src = pic(scene.img); host.innerHTML = '';
    if (!scene.on || !src || !pts.length) { host.hidden = true; return 0; }
    css(); host.hidden = false;
    var root = el('div', 'gsc'), im = el('div', 'gsc-im'), img = el('img'), card = el('div', 'gsc-c'), cur = -1, btns = [], away = opt.cardHost || null, wide = function () { return !away && g.innerWidth >= 1024; };
    im.style.aspectRatio = String(scene.ratio); if (!away) { root.style.maxWidth = 'max(320px,' + Math.round(scene.ratio * 72) + 'vh)'; root.style.margin = '0 auto'; } img.loading = 'lazy'; img.src = src;   /* lazy قبل src: بالعكس كانت تنزل فوراً */ img.alt = scene.title || 'تجهيزات استوديو'; img.onerror = function () { host.hidden = true; }; im.appendChild(img);
    if (scene.title && !away) root.appendChild(el('h3', 'font-medium text-[18px] mb-3', scene.title));
    card.hidden = true; card.setAttribute('aria-live', 'polite');
    /* التضوية + اسم القطعة وسعرها فوقها (بلا لمس البطاقة — الجولة بتستعملها لحالها) */
    var spot = el('div', 'gsc-spot'), tag = el('div', 'gsc-tag'), tour = null; im.appendChild(spot); im.appendChild(tag);
    function ptxt(p) { var n = price(p); return n > 0 ? (opt.price ? opt.price(p) : money(n)) : 'السعر عند الطلب'; }
    function mark(i) { cur = i; btns.forEach(function (b, k) { b.classList.toggle('on', k === i); b.setAttribute('aria-pressed', k === i ? 'true' : 'false'); }); im.classList.toggle('lit', i >= 0); if (i < 0) { spot.classList.remove('on'); tag.classList.remove('on'); } }
    function light(i) {
      mark(i); var pt = pts[i], p = by[pt.id], W = im.clientWidth, H = im.clientHeight, D = (pt.r || 17) * 2 / 100 * W;
      spot.style.width = spot.style.height = D + 'px'; spot.style.left = pt.x + '%'; spot.style.top = pt.y + '%'; spot.classList.add('on');
      if (wide()) { tag.classList.remove('on'); return; }   /* الكمبيوتر: البطاقة نفسها جنب النقطة */
      tag.innerHTML = ''; tag.appendChild(el('b', '', p.short_name || p.name)); tag.appendChild(el('em', '', ptxt(p)));
      var w = tag.offsetWidth, h = tag.offsetHeight, x = pt.x / 100 * W, y = pt.y / 100 * H;
      tag.style.left = Math.min(Math.max(6, x - w / 2), Math.max(6, W - w - 6)) + 'px'; tag.style.top = (y - 26 - h > 4 ? y - 26 - h : y + 26) + 'px'; tag.classList.add('on');
    }
    function clear() { mark(-1); card.hidden = true; count.textContent = hint; }
    /* جولة: أوّل ما تبيّن الصورة بتمرّ على القطع وحدة وحدة، وأيّ لمسة بتوقّفها. مرّة لكلّ باقة بالزيارة · «تقليل الحركة» ⇒ بلا جولة */
    function endTour() { if (!tour) return false; g.clearTimeout(tour); tour = null; d.removeEventListener('pointerdown', onTap, true); mark(-1); return true; }
    function onTap(e) { endTour(); if (im.contains(e.target) && !(e.target.closest && e.target.closest('.gsc-p'))) skipTap = Date.now(); }
    var skipTap = 0, hint = opt.hint || 'اضغط على أيّ نقطة لعرض المنتج';
    function startTour() {
      var K = 'gmt_scene_tour'; try { var seen = JSON.parse(g.sessionStorage.getItem(K) || '[]'); if (seen.indexOf(opt.tour) !== -1) return; seen.push(opt.tour); g.sessionStorage.setItem(K, JSON.stringify(seen.slice(-60))); } catch (_) {}
      if (g.matchMedia && g.matchMedia('(prefers-reduced-motion:reduce)').matches) return;
      d.addEventListener('pointerdown', onTap, true); var i = 0;
      (function step() { if (!im.isConnected || !im.getClientRects().length || i >= pts.length) { endTour(); return; } light(i++); tour = g.setTimeout(step, 1500); })();
    }
    function show(i) {
      endTour(); cur = (i + pts.length) % pts.length; var pt = pts[cur], p = by[pt.id], pr = price(p); light(cur);
      card.innerHTML = ''; var th = el('img'); th.alt = ''; th.src = pic((p.images || [])[0]) || 'logo.jpg'; th.onerror = function () { this.onerror = null; this.src = 'logo.jpg'; };
      var t = el('div', 'gsc-t'), n = el('div', 'gsc-n', p.short_name || p.name), b = el('div', 'gsc-b'); th.onclick = n.onclick = function () { opt.open(p.id); };
      t.appendChild(n); t.appendChild(el('div', 'gsc-pr', ptxt(p)));
      if (opt.lone && opt.lone(p)) { th.onclick = n.onclick = null; th.style.cursor = n.style.cursor = 'default'; }
      else { if (pr > 0) { var a = el('button', 'gsc-1', mustPick(p) ? 'اختر النوع' : opt.state && opt.state(p) === 'order' ? 'اطلبه' : 'إضافة للسلة'); a.setAttribute('data-scene-add', p.id); a.onclick = function () { if (mustPick(p)) opt.open(p.id); else opt.add(p); }; b.appendChild(a); }
      var m = el('button', 'gsc-2', 'التفاصيل'); m.onclick = function () { opt.open(p.id); }; b.appendChild(m); t.appendChild(b); } card.appendChild(th); card.appendChild(t); card.hidden = false; count.textContent = (cur + 1) + ' من ' + pts.length;
      card.style.left = card.style.top = '';
      if (opt.onShow) opt.onShow();
      if (!wide() && card.scrollIntoView) { card.style.scrollMarginBottom = '150px'; card.scrollIntoView({ block: 'nearest' }); }
      if (wide()) { var W = im.clientWidth, H = im.clientHeight, x = pt.x / 100 * W, y = pt.y / 100 * H, cw = 320, ch = card.offsetHeight; card.style.left = Math.max(8, x + 30 + cw < W ? x + 30 : x - 30 - cw) + 'px'; card.style.top = im.offsetTop + Math.min(Math.max(8, y - ch / 2), H - ch - 8) + 'px'; }
    }
    pts.forEach(function (pt, i) {
      var b = el('button', 'gsc-p'); b.style.left = pt.x + '%'; b.style.top = pt.y + '%'; b.setAttribute('aria-label', by[pt.id].short_name || by[pt.id].name); b.setAttribute('aria-pressed', 'false'); b.setAttribute('data-scene-p', pt.id);
      b.onclick = function (e) {
        e.stopPropagation(); if (!e.detail) return show(i);   /* لوحة مفاتيح */
        /* نقطتين قراب من بعض ⇒ الأقرب للإصبع هي المقصودة */
        var r = im.getBoundingClientRect(), best = i, bd = 1e9; pts.forEach(function (q, k) { var dx = r.left + q.x / 100 * r.width - e.clientX, dy = r.top + q.y / 100 * r.height - e.clientY, dd = dx * dx + dy * dy; if (dd < bd) { bd = dd; best = k; } }); show(best);
      };
      b.onpointerenter = function (e) { if (e.pointerType === 'mouse' && wide()) show(i); }; btns.push(b); im.appendChild(b);
    });
    im.onclick = function () { if (Date.now() - skipTap < 700) return; if (cur >= 0) clear(); else if (away && opt.tap) opt.tap(); };   /* كبسة برّا النقاط: بتطفّي التضوية، والتانية بتكبّر الصورة */
    var foot = el('div', 'gsc-f'), nav = el('div', 'gsc-nav'), prev = el('button', '', '›'), next = el('button', '', '‹'), count = el('span', '', hint);
    prev.setAttribute('aria-label', 'المنتج السابق'); next.setAttribute('aria-label', 'المنتج التالي'); prev.onclick = function () { show(cur < 0 ? 0 : cur - 1); }; next.onclick = function () { show(cur + 1); };
    nav.appendChild(prev); nav.appendChild(count); nav.appendChild(next); foot.appendChild(nav);
    /* الكلّ: كلّ منتج مرّة · بلا اللي بلا سعر أو بدّه اختيار (وبينقال العدد بصراحة) */
    var ids = {}, all = pts.map(function (p) { return by[p.id]; }).filter(function (p) { if (ids[p.id] || !(price(p) > 0) || mustPick(p)) return false; ids[p.id] = 1; return true; });
    if (opt.all) { var P = el('button', 'gsc-all', opt.all.label); P.setAttribute('data-scene-pkg', ''); P.onclick = opt.all.run; foot.appendChild(P); }
    else if (all.length > 1 && opt.addAll) { var A = el('button', 'gsc-all', 'أضف ' + all.length + (all.length > 10 ? ' منتجاً' : ' منتجات') + ' للسلّة — ' + (opt.sum ? opt.sum(all) : money(all.reduce(function (s, p) { return s + price(p); }, 0)))); A.setAttribute('data-scene-all', all.length); A.onclick = function () { opt.addAll(all.map(function (p) { return { id: p.id, qty: 1 }; })); }; foot.appendChild(A); }
    if (away) {
      /* الصورة كاملة جوّا العارض بلا قصّ: القياس الأصغر بين العرض والطول (العارض مخفي لحظة البناء ⇒ بينقاس لمّا يبيّن) */
      var fit = function () { var w = host.clientWidth, h = host.clientHeight; if (!w || !h) return; var k = Math.min(w, h * scene.ratio); im.style.width = k + 'px'; im.style.height = k / scene.ratio + 'px'; };
      im.style.borderRadius = '0'; im.style.background = 'none'; im.style.height = '100%'; host.appendChild(im); away.innerHTML = ''; away.appendChild(card); away.appendChild(foot); fit();
      if (g.ResizeObserver) new g.ResizeObserver(fit).observe(host); else { g.setTimeout(fit, 60); g.addEventListener('resize', fit); }
      if (opt.tour) { var go = function () { g.setTimeout(startTour, 900); }; if (g.IntersectionObserver) { var io = new g.IntersectionObserver(function (E) { if (E[0].isIntersecting) { io.disconnect(); if (img.complete) go(); else img.addEventListener('load', go, { once: true }); } }, { threshold: .6 }); io.observe(im); } }
      return pts.length;
    }
    root.appendChild(im); root.appendChild(card); root.appendChild(foot); host.appendChild(root); return pts.length;
  }

  /* ── أدمن المتجر: صورة ⇐ اكبس على المكان ⇐ اختار المنتج ⇐ احفظ ── */
  function edit(host, opt) {
    css(); var S = null, sel = -1, drag = null; host.innerHTML = '';
    var top = el('div', 'flex flex-wrap items-center gap-2 mb-3'), title = el('input', 'border border-gray-200 rounded-[10px] px-3 py-2 text-sm flex-1'), file = el('input'), up = el('button', 'bg-dark text-white text-sm px-4 py-2 rounded-[10px]', '🖼️ اختر الصورة'), onL = el('label', 'text-sm flex items-center gap-1'), on = el('input');
    title.placeholder = 'العنوان للزبون (مثلاً: استوديو متكامل)'; title.maxLength = 80; title.id = 'scene-title'; file.type = 'file'; file.accept = 'image/*'; file.hidden = true; on.type = 'checkbox'; onL.appendChild(on); onL.appendChild(d.createTextNode(' ظاهر بالمتجر')); up.onclick = function () { file.click(); };
    [title, up, file, onL].forEach(function (x) { top.appendChild(x); });
    var im = el('div', 'gsc-im'), img = el('img'), hint = el('p', 'text-xs text-gray-500 my-2'), pick = el('div', 'border border-gray-200 rounded-[12px] p-3 my-2'), q = el('input', 'w-full border border-gray-200 rounded-[10px] px-3 py-2 text-sm'), res = el('div'), list = el('div', 'flex flex-col gap-1 my-2'), saveB = el('button', 'bg-primary text-white text-sm px-5 py-2 rounded-[10px]', 'احفظ'), msg = el('span', 'text-sm mx-2');
    q.placeholder = 'اكتب اسم المنتج أو الباركود…'; q.id = 'scene-q'; pick.hidden = true; pick.appendChild(q); pick.appendChild(res); saveB.id = 'scene-save'; msg.id = 'scene-msg'; saveB.disabled = true; msg.textContent = 'عم اقرا الصورة الحالية…'; im.style.maxWidth = '900px'; im.id = 'scene-stage';
    [top, im, hint, pick, list, saveB, msg].forEach(function (x) { host.appendChild(x); });
    function prod(id) { return (opt.products() || []).find(function (p) { return String(p.id) === String(id); }); }
    function dirty() { msg.textContent = '● في تعديل ما انحفظ'; }
    function paint() {
      im.hidden = !S.img; if (S.img) { img.src = pic(S.img); im.style.aspectRatio = String(S.ratio); } im.querySelectorAll('.gsc-p').forEach(function (b) { b.remove(); });
      hint.textContent = !S.img ? 'اختر صورة استوديو أو معرض، وبعدها اكبس على كلّ قطعة فيها واختار منتجها.' : S.points.length >= MAX ? 'وصلت للحدّ (' + MAX + ' نقطة).' : 'اكبس على أيّ قطعة بالصورة لتضيف نقطة · اسحب النقطة لتنقلها.';
      S.points.forEach(function (p, i) {
        var b = el('button', 'gsc-p' + (i === sel ? ' on' : '')); b.style.left = p.x + '%'; b.style.top = p.y + '%'; b.style.touchAction = 'none'; b.title = (prod(p.id) || {}).name || 'بلا منتج';
        b.onpointerdown = function (e) { e.preventDefault(); e.stopPropagation(); drag = { i: i, moved: false, x: e.clientX, y: e.clientY }; b.setPointerCapture(e.pointerId); };
        b.onpointermove = function (e) { if (!drag || drag.i !== i) return; if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6) return; drag.moved = true; var c = at(e); p.x = c.x; p.y = c.y; b.style.left = p.x + '%'; b.style.top = p.y + '%'; };
        b.onpointerup = function () { if (!drag) return; var mv = drag.moved; drag = null; if (mv) dirty(); choose(i); }; b.onclick = function (e) { e.stopPropagation(); }; im.appendChild(b);
      });
      list.innerHTML = ''; S.points.forEach(function (p, i) { var r = el('div', 'flex items-center gap-2 text-sm bg-light rounded-[10px] px-3 py-2'), pr = prod(p.id), n = el('button', 'flex-1 text-right', (i + 1) + ' · ' + (pr ? pr.name : p.id ? '⚠️ منتج ما عاد موجود' : 'اختار المنتج')); n.onclick = function () { choose(i); }; var x = el('button', 'text-red-600 px-2', '✕'); x.setAttribute('aria-label', 'شيل النقطة'); x.onclick = function () { S.points.splice(i, 1); sel = -1; pick.hidden = true; dirty(); paint(); }; r.appendChild(n); r.appendChild(x); list.appendChild(r); });
    }
    function at(e) { var r = im.getBoundingClientRect(); return { x: num((e.clientX - r.left) / r.width * 100), y: num((e.clientY - r.top) / r.height * 100) }; }
    function choose(i) { sel = i; pick.hidden = false; q.value = ''; find(); paint(); q.focus({ preventScroll: true }); }
    function find() {
      var w = q.value.trim().toLowerCase().split(/\s+/).filter(Boolean); res.innerHTML = ''; if (!w.length) return;
      (opt.products() || []).filter(function (p) { var t = ((p.name || '') + ' ' + (p.short_name || '') + ' ' + (p.barcode || '')).toLowerCase(); return w.every(function (x) { return t.indexOf(x) !== -1; }); }).slice(0, 8).forEach(function (p) {
        var b = el('button', 'block w-full text-right text-sm px-3 py-2 border-b border-gray-100', p.name); b.setAttribute('data-scene-pick', p.id); b.onclick = function () { if (S.points[sel]) S.points[sel].id = String(p.id); sel = -1; pick.hidden = true; dirty(); paint(); }; res.appendChild(b); });
      if (!res.children.length) res.appendChild(el('p', 'text-xs text-gray-500 p-2', 'ما في منتج بهالاسم'));
    }
    im.appendChild(img); q.oninput = find; title.oninput = function () { S.title = title.value; dirty(); }; on.onchange = function () { S.on = on.checked; dirty(); };
    im.onclick = function (e) { if (!S || !S.img || S.points.length >= MAX) return; var c = at(e); S.points = S.points.filter(function (p) { return p.id; }); S.points.push({ x: c.x, y: c.y, id: '' }); choose(S.points.length - 1); };
    file.onchange = async function () {
      var f = file.files[0]; file.value = ''; if (!f || !S) return; up.disabled = true; msg.textContent = 'عم ترتفع الصورة…';
      try { var u = await opt.upload(f), ratio = await new Promise(function (res2, rej) { var t = new Image(); t.onload = function () { res2(t.naturalWidth / t.naturalHeight); }; t.onerror = function () { rej(new Error('ما انفتحت الصورة')); }; t.src = u; }); S.img = u; S.ratio = clean({ ratio: ratio }).ratio; dirty(); paint(); }
      catch (e) { msg.textContent = '⚠️ ما ارتفعت الصورة: ' + e.message; } up.disabled = false;
    };
    saveB.onclick = async function () {
      saveB.disabled = true; msg.textContent = 'عم احفظ…';
      try { var v = clean(S); await opt.save(v); S = v; paint(); msg.textContent = '✓ انحفظت'; } catch (e) { msg.textContent = '⚠️ ما انحفظت: ' + e.message; } saveB.disabled = false;
    };
    function fill(v) { S = clean(v); title.value = S.title; on.checked = S.on; paint(); }
    return load().then(function (v) { fill(v); saveB.disabled = false; msg.textContent = ''; if (opt.loaded) opt.loaded(v); return { fill: fill }; })
      .catch(function (e) { top.hidden = im.hidden = true; msg.textContent = '⚠️ ما قدرت أقرا الصورة الحالية — حدّث الصفحة قبل ما تعدّل (' + e.message + ')'; return null; });   /* حتى ما نمسح شغلاً محفوظاً */
  }
  g.GMTScene = { load: load, save: save, view: view, edit: edit, clean: clean, KEY: KEY };
})(window);
