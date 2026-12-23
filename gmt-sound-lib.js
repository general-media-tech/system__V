/* gmt-sound-lib.js — مكتبة الأصوات الجاهزة (A1859 · طلب المالك «مكتبة أصوات كاملة»)
   390 صوت CC0 (sounds/ · الفهرس sounds/catalog.json · الرخص sounds/LICENSES.md) — mp3 أحادي بحجم ٢٫٩MB، مو بالـprecache: بيتحمّل الصوت لحظة استعماله مرّة وحدة ويتخبّأ بالمتصفّح.
   لا يلمس gmt-sound.js (الأصوات المولَّدة)، وبيحترم نفس مفتاح الكتم `gmt_sound` ومستوى الصوت `gmt_pro_vol`.
   API: GMTSoundLib.play('interface/click_003' | 'click' | 'success' …, {volume, rate}) · .load() ⇒ Promise(catalog) · .list(filter) · .aliases · .stop() */
(function (global) {
  'use strict';
  if (global.GMTSoundLib) return;
  var BASE = 'sounds/', cat = null, catP = null, ctx = null, bufs = {}, loading = {}, live = [];
  /* أسماء مختصرة للأحداث الشائعة ⇐ ملفّ بالمكتبة (قابلة للتبديل بلا لمس الشاشات) */
  var ALIASES = { click: 'interface/click_003', select: 'interface/select_001', back: 'interface/back_001', close: 'interface/close_001', open: 'interface/open_001',
    confirm: 'interface/confirmation_001', error: 'interface/error_001', question: 'interface/question_001', drop: 'interface/drop_001', pluck: 'interface/pluck_001',
    toggle: 'interface/toggle_001', tick: 'interface/tick_001', scroll: 'interface/scroll_001', maximize: 'interface/maximize_001', minimize: 'interface/minimize_001',
    coin: 'coins/coin01', success: 'coins/upper01', fail: 'coins/downer01', alarm: 'coins/alarm', rise: 'coins/rise01',
    whoosh: 'swishes/swish-1', rollover: 'ui51/rollover1', switch: 'ui51/switch1', chip: 'casino/chip-lay-1', card: 'casino/card-place-1', dice: 'casino/dice-throw-1' };
  function isOn() { try { var v = localStorage.getItem('gmt_sound'); if (v === 'on') return true; if (v === 'off') return false; } catch (_) {} try { return !matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) { return true; } }
  function vol() { try { var v = parseFloat(localStorage.getItem('gmt_pro_vol')); if (v >= 0 && v <= 1) return v; } catch (_) {} return 1; }
  /* محرّك الأصوات (gmt-sound.js revive) بيسكّر السياق العالق وبيعمل جديد ⇒ ما منحتفظ بنسخة قديمة: منسأله كلّ مرّة،
     والسياق المسكّر بينرمى (كانت أصوات المكتبة بتسكت لحتى تتحدّث الصفحة + خطأ «AudioContext is closed.») */
  function hush(p) { try { if (p && p.catch) p.catch(function () {}); } catch (_) {} }
  function ac() {
    if (global.GMTSound && global.GMTSound.context) { try { var g = global.GMTSound.context(); if (g) ctx = g; } catch (_) {} }
    if (ctx && ctx.state === 'closed') ctx = null;
    if (!ctx) { var C = global.AudioContext || global.webkitAudioContext; if (!C) return null; try { ctx = new C(); } catch (_) { return null; } }
    if (ctx.state === 'suspended') try { hush(ctx.resume()); } catch (_) {}
    return ctx; }
  function load() {
    if (cat) return Promise.resolve(cat);
    return catP || (catP = fetch(BASE + 'catalog.json').then(function (r) { return r.json(); }).then(function (j) { cat = j; return j; }).catch(function () { catP = null; return { items: [], packs: {} }; }));
  }
  function resolve(id) { return ALIASES[id] || id; }
  function fileOf(id) { return BASE + resolve(id) + '.mp3'; }
  /* XHR مو fetch عن قصد: gmt-core بيراقب كلّ fetch ⇒ صوت الكبسة كان ينحسب «أثر شبكة» فكاشف الأزرار الميّتة ما بيبلّغ عن شي، وانقطاع النت بملفّ صوت كان ينسجّل «خطأ حرج» */
  function bytes(u) {
    return new Promise(function (res, rej) {
      var x = new XMLHttpRequest(); x.open('GET', u); x.responseType = 'arraybuffer'; x.timeout = 60000;
      x.onload = function () { if (x.status >= 200 && x.status < 300 && x.response) res(x.response); else rej(new Error('404')); };
      x.onerror = x.ontimeout = x.onabort = function () { rej(new Error('net')); }; x.send();
    });
  }
  function buffer(id) {
    var key = resolve(id); if (bufs[key]) return Promise.resolve(bufs[key]); if (loading[key]) return loading[key];
    var a = ac(); if (!a) return Promise.reject(new Error('no-audio'));
    return loading[key] = bytes(fileOf(id))
      .then(function (ab) { return new Promise(function (res, rej) { hush(a.decodeAudioData(ab, res, rej)); }); })
      .then(function (b) { bufs[key] = b; delete loading[key]; return b; }, function (e) { delete loading[key]; throw e; });
  }
  function play(id, o) {
    o = o || {}; if (!o.force && !isOn()) return Promise.resolve(false);
    return buffer(id).then(function (b) {
      var a = ac(); if (!a) return false; var s = a.createBufferSource(), g = a.createGain();
      s.buffer = b; s.playbackRate.value = o.rate || 1; g.gain.value = (o.volume == null ? 1 : o.volume) * vol();
      s.connect(g); g.connect(a.destination); s.start(0); live.push(s);
      s.onended = function () { var i = live.indexOf(s); if (i >= 0) live.splice(i, 1); };
      return true;
    }).catch(function () { return false; });
  }
  function stop() { live.slice().forEach(function (s) { try { s.stop(); } catch (_) {} }); live = []; }
  function list(f) {
    f = f || {}; var q = (f.q || '').toLowerCase();
    return ((cat && cat.items) || []).filter(function (i) { return (!f.pack || i.pack === f.pack) && (!f.group || i.group === f.group) && (!q || (i.id + ' ' + i.group).toLowerCase().indexOf(q) >= 0); });
  }
  /* جاهزٌ بالذاكرة؟ (متزامن) — المحرّك بيستعمله ليقرّر مكتبة أو مولَّد بلا تأخير */
  function ready(id) { return !!bufs[resolve(id)]; }
  global.GMTSoundLib = { ready: ready, load: load, play: play, stop: stop, list: list, preload: function (ids) { return Promise.all((ids || []).map(function (i) { return buffer(i).catch(function () {}); })); }, aliases: ALIASES, file: fileOf, isOn: isOn };
})(window);
