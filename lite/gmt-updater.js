






(function () {
  'use strict';


  var BUILD = '20260728-2200';
  var KEY = 'gmt_build_version';






  var saved = null;
  try { saved = localStorage.getItem(KEY); } catch (e) {}
  if (saved !== BUILD) {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.getRegistrations().then(function (regs) {
        regs.forEach(function (reg) {
          var w = reg.active || reg.waiting || reg.installing;
          var url = (w && w.scriptURL) || '';
          if (!/\/sw\.js(\?|$)/.test(url)) reg.unregister();
        });
      }).catch(function () {});
    }
    if ('caches' in window) {
      caches.keys().then(function (names) {
        names.forEach(function (n) { if (n.indexOf('gmt-') !== 0) caches.delete(n); });
      }).catch(function () {});
    }
    try { localStorage.setItem(KEY, BUILD); } catch (e) {}
  }

  window.GMT_BUILD = BUILD;
})();
