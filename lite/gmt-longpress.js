






















(function (global) {
  'use strict';
  if (global.GMTLongPress) return;

  var MS = 500, MOVE_TOL = 10;
  var timer = null, startX = 0, startY = 0, target = null, fired = false;

  function handlerFor(el) {
    var fn = el.getAttribute('data-longpress');
    if (!fn) return null;
    return function () {
      try {


        (0, eval)(fn);
      } catch (e) {
        try { console.warn('longpress:', e && e.message); } catch (_) {}
      }
    };
  }

  function clear() {
    if (timer) { clearTimeout(timer); timer = null; }
    target = null;
  }

  function onStart(ev) {
    var el = ev.target && ev.target.closest && ev.target.closest('[data-longpress]');
    if (!el) return;

    if (ev.target.closest('button, a, input, select, textarea, [role="button"]')) return;
    var t = (ev.touches && ev.touches[0]) || ev;
    startX = t.clientX; startY = t.clientY;
    target = el; fired = false;
    timer = setTimeout(function () {
      timer = null;
      if (!target) return;
      fired = true;
      try { if (navigator.vibrate) navigator.vibrate(12); } catch (_) {}
      try { if (global.GMTSound) GMTSound.play('pop'); } catch (_) {}
      var h = handlerFor(target);
      if (h) h();
      target = null;
    }, MS);
  }

  function onMove(ev) {
    if (!timer) return;
    var t = (ev.touches && ev.touches[0]) || ev;
    if (Math.abs(t.clientX - startX) > MOVE_TOL || Math.abs(t.clientY - startY) > MOVE_TOL) clear();
  }

  function onEnd() { clear(); }


  function onClick(ev) {
    if (!fired) return;
    fired = false;
    var el = ev.target && ev.target.closest && ev.target.closest('[data-longpress]');
    if (el) { ev.preventDefault(); ev.stopPropagation(); }
  }

  function onContext(ev) {
    var el = ev.target && ev.target.closest && ev.target.closest('[data-longpress]');
    if (!el) return;
    if (ev.target.closest('button, a, input, select, textarea')) return;
    ev.preventDefault();
    var h = handlerFor(el);
    if (h) h();
  }

  var opts = { passive: true, capture: true };
  document.addEventListener('touchstart', onStart, opts);
  document.addEventListener('touchmove',  onMove,  opts);
  document.addEventListener('touchend',   onEnd,   opts);
  document.addEventListener('touchcancel', onEnd,  opts);
  document.addEventListener('mousedown',  onStart, opts);
  document.addEventListener('mousemove',  onMove,  opts);
  document.addEventListener('mouseup',    onEnd,   opts);
  document.addEventListener('click',      onClick, true);
  document.addEventListener('contextmenu', onContext, false);

  global.GMTLongPress = {
    ms: function (v) { if (v) MS = v; return MS; },

    fire: function (el) { var h = handlerFor(el); if (h) h(); return !!h; }
  };
})(window);
