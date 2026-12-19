/* GMT Shell — opt-in ordered script loader for two pilot pages. */
(function (g) {
  'use strict';
  var state = { error: null, page: null, started: 0, loaded: 0 };

  function banner(message) {
    var old = document.getElementById('gmt-shell-error');
    if (old) old.remove();
    var el = document.createElement('div');
    el.id = 'gmt-shell-error';
    el.setAttribute('role', 'alert');
    el.dir = 'rtl';
    el.style.cssText = 'position:fixed;top:0;left:0;right:0;z-index:2147483647;background:#fff1f2;color:#991b1b;border:2px solid #e11d48;padding:12px 16px;font:800 13px/1.8 system-ui,sans-serif;box-shadow:0 4px 18px rgba(0,0,0,.18)';
    el.textContent = 'تعذّر تحميل مكوّن من مكوّنات GMT: ' + String(message || 'خطأ غير معروف') + ' — أعد تحميل الصفحة أو أزل ?shell=1 للعودة إلى التحميل الأصلي.';
    (document.body || document.documentElement).appendChild(el);
  }

  function pageName(value) {
    if (value) return String(value).split(/[?#]/)[0].split('/').pop();
    return String(location.pathname || '').split('/').pop();
  }

  function writeScriptTag(item) {
    var src = String(item.src || '');
    if (!src || /^(?:javascript:|data:)/i.test(src)) throw new Error('مصدر سكربت غير صالح');
    var url = new URL(src, location.href);
    if (item.v) url.searchParams.set('v', String(item.v));
    var attrs = ' src="' + url.href.replace(/&/g, '&amp;').replace(/"/g, '&quot;') + '"';
    if (item.defer) attrs += ' defer';
    if (item.async) attrs += ' async';
    attrs += ' onload="window.GMTShell._scriptLoaded()" onerror="window.GMTShell._scriptError(\'' + src.replace(/\\/g, '\\\\').replace(/'/g, "\\'") + '\')"';
    return '<script' + attrs + '><\/script>';
  }

  function load(page) {
    state.page = pageName(page);
    state.started = (g.performance && performance.now) ? performance.now() : Date.now();
    state.error = null;
    state.loaded = 0;

    return new Promise(function (resolve, reject) {
      try {
        if (document.readyState !== 'loading') {
          reject(new Error('يجب استدعاء GMTShell.load أثناء تحليل الصفحة'));
          banner('يجب تشغيل المحمّل مبكراً داخل <head>');
          return;
        }
        var xhr = new XMLHttpRequest();
        xhr.open('GET', 'data/shell_manifest.json', false);
        xhr.send(null);
        if (xhr.status < 200 || xhr.status >= 300) throw new Error('data/shell_manifest.json · HTTP ' + xhr.status);
        var manifest = JSON.parse(xhr.responseText || '{}');
        var list = manifest && manifest.pages && manifest.pages[state.page];
        if (!Array.isArray(list) || !list.length) throw new Error('لا يوجد ترتيب سكربتات للصفحة ' + state.page);
        var html = list.map(writeScriptTag).join('\n');
        html += '\n<script>window.GMTShell._parserInserted(' + list.length + ');<\/script>';
        document.write(html);
        document.addEventListener('DOMContentLoaded', function () {
          var ended = (g.performance && performance.now) ? performance.now() : Date.now();
          if (state.error) { banner(state.error); reject(new Error(state.error)); return; }
          resolve({ page: state.page, loaded: state.loaded, expected: list.length, elapsed_ms: Math.max(0, Math.round(ended - state.started)) });
        }, { once: true });
      } catch (e) {
        state.error = e && e.message ? e.message : String(e);
        banner(state.error);
        reject(e);
      }
    });
  }

  function execInline(code) {
    var script = document.createElement('script');
    script.text = String(code || '');
    (document.head || document.documentElement).appendChild(script);
    script.remove();
  }

  g.GMTShell = {
    load: load,
    execInline: execInline,
    _parserInserted: function (expected) { state.expected = expected; },
    _scriptLoaded: function () { state.loaded += 1; },
    _scriptError: function (name) { state.error = 'تعذّر تحميل ' + String(name || 'ملفّ JavaScript'); banner(state.error); }
  };
})(window);
