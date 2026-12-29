/* ═══════════════════════════════════════════════════════════════════════════
   💾 GMTImageGuard — حارس الصور: يوقف استهلاك egress من صور المنتجات
   2026-08-24

   المشكلة (بلاغ المالك — الأهمّ في المشروع):
     «عم يتم استهلاك cached egress حوالي 280% يعني 13 غيغا… المطلوب تقليل
      هذا السحب بنسبة 30% عبر تحميل الصور مرّة واحدة في بيانات المتصفّح
      عشان ما كل مرّة يجيبهم من قاعدة البيانات.»

   السبب الجذري المكتشَف:
     الصفحات ترسم الصورة هكذا:  <img src="${p.image_url}">
     و`image_url` رابط **Supabase Storage مباشر** ⇒ المتصفّح ينزّلها **فوراً من
     القاعدة**، ثم يأتي مُحلّل الكاش لاحقاً ويستبدلها بالنسخة المحلية.
     ⇒ **الكاش لا يمنع التنزيل إطلاقاً** — كل فتحة صفحة تُعيد تنزيل كل الصور.
     رُصد: 24 موضع رسم مباشر عبر الصفحات (الجرد 12 · المشتريات 10 · الأدمن 2).

   لماذا وحدة عامّة بدل تعديل 24 موضعاً:
     الترقيع الموضعي هشّ — أي `<img>` جديد يعيد المشكلة. هذا الحارس يعترض **كل**
     صورة تدخل الصفحة (حالية أو مستقبلية) قبل أن تلمس الشبكة.

   كيف يعمل:
     ① يعترض ضبط `src` على مستوى `HTMLImageElement.prototype` — قبل أي طلب شبكي.
     ② الروابط الخارجية (Storage) تُحوَّل فوراً إلى عنصر نائب، ويُحفظ الأصل في
        `data-orig-src`، ثم تُخدَم من IndexedDB إن كانت مخزَّنة.
     ③ غير المخزَّنة تُنزَّل **مرّة واحدة** وتُخزَّن، فلا تتكرّر أبداً.
     ④ يراقب DOM فيغطّي أي صورة تُضاف لاحقاً.

   🛡️ لا يمسّ: الصور المدمجة (data:) · blob: · الأصول المحلية (logo.jpg…).
   ═══════════════════════════════════════════════════════════════════════════ */
(function (global) {
  'use strict';

  const PLACEHOLDER =
    "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='1' height='1'%3E%3Crect width='1' height='1' fill='%23eef1f5'/%3E%3C/svg%3E";

  const stats = { served: 0, downloaded: 0, skipped: 0, failed: 0 };
  const inflight = new Map();          // رابط ⇐ وعد (يمنع تنزيل نفس الصورة مرّتين)

  /* هل هذا رابط بعيد يستهلك egress؟ */
  function isRemote(url) {
    if (!url || typeof url !== 'string') return false;
    if (url.startsWith('data:') || url.startsWith('blob:') || url.startsWith('#')) return false;
    if (!/^https?:\/\//i.test(url)) return false;          // أصل محلي (logo.jpg…)
    try {
      const h = new URL(url, location.href).hostname;
      return h !== location.hostname;                       // خارج نطاق الموقع
    } catch (_) { return false; }
  }

  async function fromCache(url) {
    if (!global.GMTCache || !GMTCache.cacheImage) return null;
    if (inflight.has(url)) return inflight.get(url);
    const p = (async () => {
      try { return await GMTCache.cacheImage(url); }
      catch (_) { return null; }
      finally { setTimeout(() => inflight.delete(url), 0); }
    })();
    inflight.set(url, p);
    return p;
  }

  /* ══════════════════════════════════════════════════════════════════════
     (٧ ي · طلبك «تحميل الصور عند أوّل تنزيل للتطبيق، مو عند أوّل زيارة لنقطة البيع»)
     المحفوظ على الجهاز يُعرض فوراً. وغير المحفوظ **لا يُنزَّل إلا حين يقترب من الشاشة**:
     كانت نقطة البيع ترسم كل المنتجات فيطلب الحارس كل صورها في أوّل زيارة — أي تنزيلاً
     جماعياً متخفّياً على باقتك. التنزيل الجماعي مكانه لحظة التثبيت (gmt-warmup).
     ══════════════════════════════════════════════════════════════════════ */
  let io = null;
  try {
    if ('IntersectionObserver' in global) {
      io = new IntersectionObserver((entries) => {
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          const im = e.target; io.unobserve(im);
          im.dataset.gimgNear = '1'; delete im.dataset.gimgDone;
          resolve(im);
        });
      }, { rootMargin: '400px 0px' });
    }
  } catch (_) { io = null; }

  async function resolve(img) {
    const url = img.getAttribute('data-orig-src');
    if (!url || img.dataset.gimgDone) return;
    img.dataset.gimgDone = '1';
    if (io && !img.dataset.gimgNear && global.GMTCache && GMTCache.cachedImage) {
      let have = null;
      try { have = await GMTCache.cachedImage(url); } catch (_) {}
      if (have) { stats.served++; try { nativeSet.call(img, have); } catch (_) {} return; }
      stats.waiting = (stats.waiting || 0) + 1;
      io.observe(img);                       // يُنزَّل حين يقترب من الشاشة
      return;
    }
    const local = await fromCache(url);
    if (local) {
      stats.served++;
      try { nativeSet.call(img, local); } catch (_) {}
      return;
    }
    /* ══════════════════════════════════════════════════════════════════════
       🔴 (2026-10-03 · بلاغ المالك) «في الأوردرات عندما أختار منتجاً معيّناً
       لا يظهر لي صورته فوراً — **لا أعرف لماذا** — أو لا تظهر لي الصور عندما
       أختار من القائمة المنسدلة».

       «لا أعرف لماذا» هي وصفٌ دقيق: كان السطر هنا:
           img.dataset.gimgFailed = '1';   // أبقِ النائب ولا تُعد المحاولة
       أي أنّ أي إخفاقٍ واحد — انقطاعٌ لحظي، أو حدّ egress، أو صورةٌ لم تُخزَّن
       بعد — يترك الصورة **مربّعاً شفافاً ١×١ إلى آخر الجلسة**، بلا رسالة ولا
       سجلّ ولا إعادة محاولة (لأنّ `gimgDone` يُوضَع قبل المحاولة أصلاً).
       فالمستخدم يرى فراغاً ولا يملك سبيلاً لمعرفة السبب.

       والمقايضة التي بُني عليها هذا الحارس (توفير egress) لا تبرّر إخفاء
       المنتج: الكاش **تحسينٌ** لا سببٌ لعرض لا شيء. فإن تعذّر الكاش نعرض
       الصورة من مصدرها مباشرةً — تُكلّفنا تنزيلاً واحداً وتُري المالك منتجه.
       ونسمح بمحاولةٍ ثانية لاحقاً (قد تكون صفحةٌ أخرى خزّنتها بيننا).
       ══════════════════════════════════════════════════════════════════════ */
    stats.failed++;
    const tries = Number(img.dataset.gimgTries || 0) + 1;
    img.dataset.gimgTries = String(tries);
    try {
      img.dataset.gimgAllow = '1';          // لا يُعترَض هذا الضبط
      nativeSet.call(img, url);             // المصدر الأصلي — أن يراها خيرٌ من فراغ
    } catch (_) {}
    if (tries < 2) {
      /* أتِح محاولة كاشٍ واحدة لاحقاً — قد تكون خُزِّنت بين الحين والحين */
      delete img.dataset.gimgDone;
    } else {
      img.dataset.gimgFailed = '1';
    }
  }

  /* ── ① اعتراض ضبط src قبل أي طلب شبكي ── */
  const proto = global.HTMLImageElement && global.HTMLImageElement.prototype;
  if (!proto) return;
  const desc = Object.getOwnPropertyDescriptor(proto, 'src');
  if (!desc || !desc.set) return;
  const nativeSet = desc.set, nativeGet = desc.get;

  Object.defineProperty(proto, 'src', {
    configurable: true,
    enumerable: desc.enumerable,
    get: function () { return nativeGet.call(this); },
    set: function (v) {
      try {
        if (isRemote(v) && !this.dataset.gimgAllow) {
          this.setAttribute('data-orig-src', v);
          nativeSet.call(this, PLACEHOLDER);                // لا طلب شبكي الآن
          resolve(this);
          return;
        }
      } catch (_) {}
      stats.skipped++;
      nativeSet.call(this, v);
    }
  });

  /* ── ② اعتراض السمة المكتوبة في HTML (innerHTML) ── */
  const nativeSetAttr = proto.setAttribute;
  proto.setAttribute = function (name, value) {
    if (String(name).toLowerCase() === 'src') { this.src = value; return; }
    return nativeSetAttr.call(this, name, value);
  };

  /* ── ③ التقاط ما يُضاف عبر innerHTML (لا يمرّ بالـsetter) ── */
  function sweep(root) {
    try {
      (root || document).querySelectorAll('img[src^="http"]').forEach((img) => {
        const cur = img.getAttribute('src');
        if (!isRemote(cur) || img.dataset.gimgDone || img.dataset.gimgAllow) return;   // (TASK-0216) المسموح (شعار Canon) لا يُعترَض — كان يعلق نائباً فارغاً في الانترو
        img.setAttribute('data-orig-src', cur);
        nativeSet.call(img, PLACEHOLDER);
        resolve(img);
      });
      (root || document).querySelectorAll('img[data-orig-src]:not([data-gimg-done])').forEach(resolve);
    } catch (_) {}
  }

  function init() {
    sweep(document);
    try {
      new MutationObserver((muts) => {
        for (const m of muts) {
          for (const n of m.addedNodes || []) {
            if (n.nodeType !== 1) continue;
            if (n.tagName === 'IMG') sweep(n.parentNode || document);
            else if (n.querySelector && n.querySelector('img')) sweep(n);
          }
        }
      }).observe(document.documentElement, { childList: true, subtree: true });
    } catch (_) {}
    [400, 1200, 3000].forEach((ms) => setTimeout(() => sweep(document), ms));
  }

  global.GMTImageGuard = {
    stats: () => ({ ...stats, inflight: inflight.size }),
    sweep,
    /* للحالات النادرة التي تريد فيها تحميلاً مباشراً (رفع صورة جديدة مثلاً) */
    allow: (img) => { if (img) img.dataset.gimgAllow = '1'; }
  };

  /* (seq 2777) الصور صارت على الموقع: رابط تخزين قديم (فاتورة أو جرد قديم) وصورته راحت من التخزين ⇒ نفس الصورة من img/p بدل مربّع فاضي */
  global.addEventListener('error', function (e) {
    const im = e.target; if (!im || im.tagName !== 'IMG' || im.dataset.gimgSite) return;
    const m = /\/storage\/v1\/object\/public\/products-images\/([^?#]+)/.exec(im.currentSrc || nativeGet.call(im) || ''); if (!m) return;
    im.dataset.gimgSite = '1'; e.stopImmediatePropagation();
    try { nativeSet.call(im, new URL('img/p/' + m[1].split('/').map((x) => (/^[_.]/.test(x) ? 'x' + x : x)).join('/'), document.baseURI).href); } catch (_) {}
  }, true);

  /* (سجلّ 3134 · CRIT-Y07) الصور القديمة بتنتقل لمستودع لحالها: سجلّ قديم رابطه من هون وصورته انتقلت ⇒ نفس المسار من مستودع الصور.
     مطفي لحتى ينعمل المستودع وتنطبق كلّ الملفّات (tools/media_split.py live) */
  const MEDIA_ON = false, MEDIA = 'https://general-media-tech.github.io/gmt-images/';
  global.addEventListener('error', function (e) {
    if (!(MEDIA_ON || global.GMT_MEDIA_ON)) return;
    const im = e.target; if (!im || im.tagName !== 'IMG') return;
    const m = /^(https?:\/\/[^/]+(?:\/system__V)?)\/(img\/[pt]\/[^?#]+)/.exec(im.currentSrc || nativeGet.call(im) || '');
    if (!m || (m[1] !== location.origin && m[1] !== location.origin + '/system__V' && m[1] !== 'https://general-media-tech.github.io/system__V') || im.dataset.gimgRepo === m[2]) return;
    im.dataset.gimgRepo = m[2]; e.stopImmediatePropagation();      // ما لقاها هنيك كمان ⇒ الخطأ التاني بيكمّل لمعالج الصورة متل ما كان
    try { nativeSet.call(im, (global.GMT_MEDIA_BASE || MEDIA) + m[2]); } catch (_) {}
  }, true);

  if (document.readyState !== 'loading') init();
  else document.addEventListener('DOMContentLoaded', init);
})(window);
/* ══ (CAT-F19 · المالك seq 2726 «شيل منهن الحد الأسود وعيف فقط الصورة») لقطة شاشة من الموبايل (صورة بنصّها وفوقها وتحتها أسود) ⇒ بتنقصّ لحالها وقت الرفع.
   محافظ: طولية متل شاشة الموبايل بس، والشريطين فوق وتحت، وحدّهم حادّ. أيّ شكّ أو خطأ ⇒ الصورة متل ما هي. بيمرق عليها كلّ رفع لـproducts-images (بعد تصغير gmt-core) ══ */
(function (g) {
  'use strict';
  if (!g.fetch || g.GMTImgTrim) return;
  function bounds(px, w, h) {
    var dark = [], med = [], y, x, i;
    for (y = 0; y < h; y++) { var n = 0, L = []; for (x = 0; x < w; x++) { i = (y * w + x) * 4; var v = (px[i] + px[i + 1] + px[i + 2]) / 3; if (v < 34) n++; L.push(v); } dark.push(n / w); L.sort(function (a, b) { return a - b; }); med.push(L[w >> 1]); }
    function side(at) { var last = 0, gap = 0; for (var k = 0; k < h * .48; k++) { var r = at(k); if (dark[r] >= .8 && med[r] < 30) { last = k + 1; gap = 0; } else if (++gap > Math.max(6, h * .035)) break; } return last; }
    var t = side(function (k) { return k; }), b = side(function (k) { return h - 1 - k; });
    if (t < h * .08 || b < h * .08 || h - t - b < h * .22) return null;
    if (Math.abs(med[Math.min(h - 1, t + 4)] - med[Math.max(0, t - 3)]) < 25 || Math.abs(med[Math.max(0, h - b - 5)] - med[Math.min(h - 1, h - b + 2)]) < 25) return null;
    return [t / h, b / h];
  }
  async function trim(blob) {
    try {
      if (!blob || !/^image\/(jpe?g|png|webp)$/i.test(blob.type || '')) return blob;
      var bmp = await createImageBitmap(blob), W = bmp.width, H = bmp.height; if (H / W < 1.5 || W < 200) { bmp.close(); return blob; }
      var h = 700, w = Math.round(W * h / H), c = document.createElement('canvas'); c.width = w; c.height = h; var x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(bmp, 0, 0, w, h);
      var B = bounds(x.getImageData(0, 0, w, h).data, w, h); if (!B) { bmp.close(); return blob; }
      var pad = Math.max(2, Math.round(H * .003)), y0 = Math.round(B[0] * H) + pad, y1 = Math.round(H - B[1] * H) - pad, o = document.createElement('canvas'); o.width = W; o.height = y1 - y0; o.getContext('2d').drawImage(bmp, 0, y0, W, y1 - y0, 0, 0, W, y1 - y0); bmp.close();
      return await new Promise(function (ok) { o.toBlob(function (b) { ok(b && b.size ? b : blob); }, blob.type, .92); });
    } catch (_) { return blob; }
  }
  g.GMTImgTrim = trim;
  var f0 = g.fetch.bind(g), isImg = function (b) { return typeof Blob !== 'undefined' && b instanceof Blob && /^image\//i.test(b.type || ''); };
  g.fetch = function (input, init) {
    try {
      var u = typeof input === 'string' ? input : (input && input.url) || '';
      if (init && init.body && /^(POST|PUT)$/i.test(init.method || '') && /\/storage\/v1\/object\/products-images\//.test(u)) {
        if (isImg(init.body)) return trim(init.body).then(function (b) { return f0(input, Object.assign({}, init, { body: b })); });
        if (typeof FormData !== 'undefined' && init.body instanceof FormData) { var E = []; init.body.forEach(function (v, k) { E.push([k, v]); });
          if (E.some(function (e) { return isImg(e[1]); })) return Promise.all(E.map(function (e) { return isImg(e[1]) ? trim(e[1]).then(function (b) { return [e[0], b, e[1].name || 'image']; }) : e; })).then(function (L) { var fd = new FormData(); L.forEach(function (e) { if (e[1] instanceof Blob) fd.append(e[0], e[1], e[2]); else fd.append(e[0], e[1]); }); return f0(input, Object.assign({}, init, { body: fd })); }); }
      }
    } catch (_) { /* الرفع بيكمّل بالأصل */ }
    return f0(input, init);
  };
})(window);
