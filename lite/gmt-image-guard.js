




























(function (global) {
  'use strict';

  const PLACEHOLDER =
    "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='1' height='1'%3E%3Crect width='1' height='1' fill='%23eef1f5'/%3E%3C/svg%3E";

  const stats = { served: 0, downloaded: 0, skipped: 0, failed: 0 };
  const inflight = new Map();


  function isRemote(url) {
    if (!url || typeof url !== 'string') return false;
    if (url.startsWith('data:') || url.startsWith('blob:') || url.startsWith('#')) return false;
    if (!/^https?:\/\//i.test(url)) return false;
    try {
      const h = new URL(url, location.href).hostname;
      return h !== location.hostname;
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
      io.observe(img);
      return;
    }
    const local = await fromCache(url);
    if (local) {
      stats.served++;
      try { nativeSet.call(img, local); } catch (_) {}
      return;
    }

















    stats.failed++;
    const tries = Number(img.dataset.gimgTries || 0) + 1;
    img.dataset.gimgTries = String(tries);
    try {
      img.dataset.gimgAllow = '1';
      nativeSet.call(img, url);
    } catch (_) {}
    if (tries < 2) {

      delete img.dataset.gimgDone;
    } else {
      img.dataset.gimgFailed = '1';
    }
  }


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
          nativeSet.call(this, PLACEHOLDER);
          resolve(this);
          return;
        }
      } catch (_) {}
      stats.skipped++;
      nativeSet.call(this, v);
    }
  });


  const nativeSetAttr = proto.setAttribute;
  proto.setAttribute = function (name, value) {
    if (String(name).toLowerCase() === 'src') { this.src = value; return; }
    return nativeSetAttr.call(this, name, value);
  };


  function sweep(root) {
    try {
      (root || document).querySelectorAll('img[src^="http"]').forEach((img) => {
        const cur = img.getAttribute('src');
        if (!isRemote(cur) || img.dataset.gimgDone || img.dataset.gimgAllow) return;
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

    allow: (img) => { if (img) img.dataset.gimgAllow = '1'; }
  };


  global.addEventListener('error', function (e) {
    const im = e.target; if (!im || im.tagName !== 'IMG' || im.dataset.gimgSite) return;
    const m = /\/storage\/v1\/object\/public\/products-images\/([^?#]+)/.exec(im.currentSrc || nativeGet.call(im) || ''); if (!m) return;
    im.dataset.gimgSite = '1'; e.stopImmediatePropagation();
    try { nativeSet.call(im, new URL('img/p/' + m[1].split('/').map((x) => (/^[_.]/.test(x) ? 'x' + x : x)).join('/'), document.baseURI).href); } catch (_) {}
  }, true);

  if (document.readyState !== 'loading') init();
  else document.addEventListener('DOMContentLoaded', init);
})(window);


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
    } catch (_) {   }
    return f0(input, init);
  };
})(window);
