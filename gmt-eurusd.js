/* gmt-eurusd.js — سعر الدولار مقابل اليورو (لوحة يدوية) · PUR-F39
   طلب المالك ٢١ ك١: «نضيف سعر الدولار على اليورو مبدئياً كلوحة … فقط على اللوحة الرئيسية وبالمشتريات، وأنا بحدّث السعر
   إذا بدّي … ما في تحديث تلقائي مثل نقطة البيع» + «الجبر لأعلى ٥» + «أنا بكتبه + يظهر آخر تحديث».
   - يدوي فقط: لا جلب تلقائي ولا مؤقّت.  - يُحفظ بـ gmt_settings (مفتاح eur_usd_rate) كنصّ JSON {rate, raw, at, by}.
   - الجبر لأعلى ٥ = لأقرب ٠٫٠٥ للأعلى (١٫١٧ ⇐ ١٫٢٠ · ١٫٢٠ تبقى ١٫٢٠).  */
(function (g) {
  'use strict';
  var KEY = 'eur_usd_rate', MIN = 0.5, MAX = 3, mem = null;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function parseNum(s) { s = String(s == null ? '' : s).replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); }).replace(/[٫,]/g, '.').replace(/[^0-9.]/g, ''); var n = parseFloat(s); return isFinite(n) ? n : NaN; }
  /* للأعلى لأقرب ٠٫٠٥ — بالسنتات الصحيحة لتفادي ١٫٢٠٠٠٠٠١ */
  function ceil5(x) { var c = Math.round(Number(x) * 1000) / 1000; return Math.ceil(Math.round(c * 100 * 1000) / 1000 / 5) * 5 / 100; }
  function ok(n) { return n >= MIN && n <= MAX; }
  function who() { try { return (g.GMTRole && g.GMTRole.name && g.GMTRole.name()) || ''; } catch (_) { return ''; } }
  function isAdmin() { try { return !!(g.GMTRole && g.GMTRole.isAdmin && g.GMTRole.isAdmin()); } catch (_) { return false; } }
  function when(t) { try { return t ? new Date(t).toLocaleString('ar', { dateStyle: 'medium', timeStyle: 'short' }) : ''; } catch (_) { return ''; } }
  function parse(v) { try { var o = typeof v === 'string' ? JSON.parse(v) : v; var r = Number(o && o.rate); return r > 0 ? { rate: r, raw: Number(o.raw) || r, at: o.at || '', by: o.by || '' } : null; } catch (_) { return null; } }
  function load(force) {
    if (mem && !force) return Promise.resolve(mem);
    var E = g.GMTEndpoint;
    var p = E && E.settingFresh ? E.settingFresh(KEY) : (E && E.setting ? E.setting(KEY) : Promise.resolve(null));
    return Promise.resolve(p).then(function (v) { mem = parse(v) || { rate: 0, raw: 0, at: '', by: '' }; return mem; }).catch(function () { return mem || { rate: 0, raw: 0, at: '', by: '' }; });
  }
  function save(raw) {
    var n = parseNum(raw);
    if (!ok(n)) return Promise.resolve({ system: false, why: 'اكتب سعراً منطقياً بين ' + MIN + ' و ' + MAX + ' (مثلاً 1.17)' });
    var r = ceil5(n), val = JSON.stringify({ rate: r, raw: n, at: new Date().toISOString(), by: who() });
    var E = g.GMTEndpoint; if (!E || !E.setSetting) return Promise.resolve({ system: false, why: 'لا اتصال بالقاعدة' });
    return E.setSetting(KEY, val).then(function (res) { if (res && res.system) { mem = parse(val); return { system: true, rate: r, raw: n }; } return res || { system: false, why: 'لم يُحفظ' }; });
  }
  function card(m, compact) {
    var has = m && m.rate > 0, adm = isAdmin();
    return '<div data-eurusd class="u-card u-card--tight" style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:8px;border-color:#2563eb55;box-shadow:inset -5px 0 0 #2563eb;background:linear-gradient(180deg,#eff6ff 0,#fff 40px)">' +
      '<span aria-hidden="true" style="display:inline-flex;align-items:center;justify-content:center;width:34px;height:34px;border-radius:50%;background:#eff6ff;color:#2563eb;font-size:17px;flex:none">💶</span>' +
      '<div style="flex:1;min-width:150px"><div style="font-size:12px;font-weight:800;color:var(--u-ink-3,#5b6472)">سعر الدولار مقابل اليورو' + (compact ? '' : ' · يدوي') + '</div>' +
      (has ? '<div data-eurusd-val dir="ltr" style="text-align:right;font-size:22px;font-weight:900;color:var(--u-ink,#0f1219);font-variant-numeric:tabular-nums">1€ = ' + m.rate.toFixed(2) + '$' + (m.raw && Math.abs(m.raw - m.rate) > 0.0004 ? ' <span style="font-size:11.5px;font-weight:700;color:var(--u-ink-3,#5b6472)">(كتبت ' + m.raw + ' ⇐ جبر للأعلى)</span>' : '') + '</div>' +
        '<div data-eurusd-at style="font-size:11.5px;font-weight:700;color:var(--u-ink-3,#5b6472)">آخر تحديث: ' + esc(when(m.at) || '—') + (m.by ? ' · ' + esc(m.by) : '') + '</div>'
        : '<div data-eurusd-val style="font-size:14px;font-weight:800;color:#b45309">! ما في سعر محدّد بعد' + (adm ? ' — اضغط «حدّث»' : '') + '</div>') + '</div>' +
      (adm ? '<button type="button" data-eurusd-set class="u-btn u-btn--second u-btn--sm">✏️ حدّث السعر</button>' : '') + '</div>';
  }
  function mount(el) {
    if (!el) return;
    var paint = function (m) { el.innerHTML = card(m, false); };
    load().then(paint);
    if (el.__eurusd) return; el.__eurusd = 1;
    el.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-eurusd-set]'); if (!b) return;
      var A = g.GMTAsk || { prompt: function (m) { return Promise.resolve(g.prompt(m)); } };
      Promise.resolve(A.prompt('كم دولار = 1 يورو؟ مثلاً 1.17 — بيتجبر للأعلى لأقرب 5 سنت', { title: 'سعر الدولار مقابل اليورو', value: mem && mem.raw ? String(mem.raw) : '', inputType: 'text', dir: 'ltr' })).then(function (v) {
        if (v == null || v === '') return;
        return save(v).then(function (r) {
          try { if (typeof g.showToast === 'function') g.showToast(r.system ? 'تثبّت: 1€ = ' + r.rate.toFixed(2) + '$' : (r.why || 'ما انحفظ'), r.system ? 'ok' : 'err'); } catch (_) {}
          if (r.system) { paint(mem); try { document.dispatchEvent(new CustomEvent('gmt-eurusd-changed', { detail: mem })); } catch (_) {} }
        });
      });
    });
  }
  g.GMTEurUsd = { KEY: KEY, ceil5: ceil5, parseNum: parseNum, load: load, save: save, card: card, mount: mount, current: function () { return mem; } };
})(window);
