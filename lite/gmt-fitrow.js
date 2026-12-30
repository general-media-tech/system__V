

























(function (global) {
  'use strict';
  var doc = global.document;
  if (!doc || global.GMTFitRow) return;

  var MARK = 'data-gmt-fit';

  function styles() {
    if (doc.getElementById('gmt-fitrow-css')) return;
    var st = doc.createElement('style');
    st.id = 'gmt-fitrow-css';
    st.textContent = [
      '[' + MARK + '="1"]{overflow-x:auto;overflow-y:hidden;-webkit-overflow-scrolling:touch;',
      'scrollbar-width:thin;scroll-behavior:smooth}',
      '[' + MARK + '="1"]::-webkit-scrollbar{height:4px}',
      '[' + MARK + '="1"]::-webkit-scrollbar-thumb{background:rgba(0,0,0,.18);border-radius:99px}',

      '[' + MARK + '="1"].gmt-fit-more{-webkit-mask-image:linear-gradient(to left,#000 86%,transparent 100%);',
      'mask-image:linear-gradient(to left,#000 86%,transparent 100%)}',
      '[' + MARK + '="1"] > *{flex-shrink:0}'
    ].join('');
    (doc.head || doc.documentElement).appendChild(st);
  }


  function sameRow(el) {
    var ks = [], i;
    for (i = 0; i < el.children.length && ks.length < 2; i++) {
      var k = el.children[i];
      var r = k.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) ks.push(r);
    }
    if (ks.length < 2) return false;
    var overlapY = Math.min(ks[0].bottom, ks[1].bottom) - Math.max(ks[0].top, ks[1].top);
    return overlapY > Math.min(ks[0].height, ks[1].height) * 0.5;
  }


  function candidates() {
    var out = [];


    var NOT = ':not([data-skip-fit] *):not(#prodsGrid *):not(#cards-grid *):not(#table-body *):not(#gc-products-grid *):not([id^="list-"] *):not(.pc):not(.pc *)';
    var all = doc.querySelectorAll(['div', 'nav', 'header', 'section', 'ul'].map(function (t) { return t + NOT; }).join(','));
    for (var i = 0; i < all.length; i++) {
      var el = all[i];



      var cw = el.clientWidth;
      if (!cw) continue;
      var over = el.scrollWidth - cw;
      if (over < 8) continue;
      if (el.clientHeight > 220) continue;
      if (el.hasAttribute('data-skip-fit')) continue;

      if (el.closest('.gg4,#gmt-intro,#gmt-wn-ov,#gmt-refresh-bar,.gl-card')) continue;
      var cs;
      try { cs = getComputedStyle(el); } catch (_) { continue; }
      if (cs.flexWrap === 'wrap' || cs.flexWrap === 'wrap-reverse') continue;
      if (cs.flexDirection === 'column' || cs.flexDirection === 'column-reverse') continue;
      if (cs.position === 'fixed' || cs.position === 'absolute') continue;
      if (cs.overflowX === 'auto' || cs.overflowX === 'scroll') continue;



      if (!el.querySelector('button,a,[role=button],select,input,[onclick],[data-tab]')) continue;







      var isFlexRow = (cs.display === 'flex' || cs.display === 'inline-flex');
      if (!isFlexRow && !sameRow(el)) continue;
      out.push(el);
    }
    return out;
  }

  function markMore(el) {
    try {
      var atEnd = Math.abs(el.scrollLeft) + el.clientWidth >= el.scrollWidth - 4;
      el.classList.toggle('gmt-fit-more', !atEnd);
    } catch (_) {}
  }

  var applied = 0;
  function apply() {
    if (doc.hidden) return;
    try {
      styles();
      candidates().forEach(function (el) {
        if (el.getAttribute(MARK) === '1') { markMore(el); return; }
        el.setAttribute(MARK, '1');
        applied++;
        markMore(el);
        el.addEventListener('scroll', function () { markMore(el); }, { passive: true });
      });

      doc.querySelectorAll('[' + MARK + '="1"]').forEach(function (el) {
        if (el.scrollWidth - el.clientWidth < 4) {
          el.removeAttribute(MARK);
          el.classList.remove('gmt-fit-more');
        }
      });
    } catch (_) {}
  }

  global.GMTFitRow = { apply: apply, count: function () { return applied; } };





  function hScroller(el) {
    for (var a = el && el.parentElement; a && a !== doc.body; a = a.parentElement) {
      if (a.scrollWidth - a.clientWidth > 4) {
        var o = getComputedStyle(a).overflowX;
        if (o === 'auto' || o === 'scroll') return a;
      }
    }
    return null;
  }
  function centerIn(row, item) {
    try {
      var rr = row.getBoundingClientRect(), ir = item.getBoundingClientRect();
      var delta = (ir.left + ir.width / 2) - (rr.left + rr.width / 2);
      if (Math.abs(delta) < 8) return;
      row.scrollBy({ left: delta, behavior: 'smooth' });
    } catch (_) {}
  }
  doc.addEventListener('click', function (e) {
    var item = e.target && e.target.closest && e.target.closest('button,a,[role=tab],.tab,[onclick]');
    if (!item) return;
    var row = hScroller(item);

    if (!row || row === doc.documentElement || row.clientHeight > 96 || row.querySelector('table')) return;
    setTimeout(function () { if (doc.contains(item)) centerIn(row, item); }, 30);
  }, true);

  function init() {
    setTimeout(apply, 80);
    [500, 1400, 3000, 5000].forEach(function (ms) { setTimeout(apply, ms); });
    try {
      global.addEventListener('resize', function () { setTimeout(apply, 120); });
      global.addEventListener('orientationchange', function () { setTimeout(apply, 300); });
      doc.addEventListener('visibilitychange', function () { if (!doc.hidden) setTimeout(apply, 150); });

      var idle = global.requestIdleCallback || function (f) { return setTimeout(f, 1); };
      new MutationObserver(function (muts) {
        var real = false;
        for (var m = 0; m < muts.length && !real; m++) {
          var ns = muts[m].addedNodes;
          for (var n = 0; n < ns.length; n++) { if (ns[n].nodeType === 1) { real = true; break; } }
        }
        if (!real) return;
        clearTimeout(init._t);
        init._t = setTimeout(function () { if (!doc.hidden) idle(apply, { timeout: 1500 }); }, 400);
      }).observe(doc.documentElement, { childList: true, subtree: true });
    } catch (_) {}
  }

  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', init);
  else init();
})(window);
