/* gmt-eurusd.js — سعر الدولار مقابل اليورو (لوحة يدوية) · PUR-F39
   طلب المالك ٢١ ك١: «نضيف سعر الدولار على اليورو مبدئياً كلوحة … فقط على اللوحة الرئيسية وبالمشتريات، وأنا بحدّث السعر
   إذا بدّي … ما في تحديث تلقائي مثل نقطة البيع» + «الجبر لأعلى ٥» + «أنا بكتبه + يظهر آخر تحديث».
   - يدوي فقط: لا جلب تلقائي ولا مؤقّت.  - يُحفظ بـ gmt_settings (مفتاح eur_usd_rate) كنصّ JSON {rate, raw, at, by}.
   - الجبر لأعلى ٥ = لأقرب ٠٫٠٥ للأعلى (١٫١٧ ⇐ ١٫٢٠ · ١٫٢٠ تبقى ١٫٢٠).  */
(function (g) {
  'use strict';
  var KEY = 'eur_usd_rate', MIN = 0.5, MAX = 3, mem = null, MK = null, MKKEY = 'gmt_eurusd_mkt', MKTTL = 3 * 3600e3;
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
  /* (المالك ٢١ ك١ «يتحدّث على الشاشة تلقائياً ولكن الاعتماد يدوي … انت تحدّثه») سعر السوق اليومي: البنك المركزي الأوروبي عبر Frankfurter (بلا مفتاح، CORS مفتوح) ثمّ open.er-api احتياطاً.
     بيتخزّن بالمتصفّح ٣ ساعات (بلا كتابة بالقاعدة) — المعتمَد (اللي بيتسعّر فيه) يضلّ يدوي. */
  function market(force) {
    if (MK && !force && Date.now() - MK.t < MKTTL) return Promise.resolve(MK);
    try { var c = JSON.parse(localStorage.getItem(MKKEY) || 'null'); if (c && !force && Date.now() - c.t < MKTTL && c.rate > 0) { MK = c; return Promise.resolve(MK); } } catch (_) {}
    var fin = function (rate, date, src, hist) { var r = Number(rate); if (!(r > 0.5 && r < 3)) return null; var hs = Array.isArray(hist) ? hist.map(Number).filter(function (x) { return x > 0.5 && x < 3; }).slice(-14) : []; if (!hs.length || hs[hs.length - 1] !== r) hs.push(r); MK = { rate: r, date: date || '', src: src, hist: hs, t: Date.now() }; try { localStorage.setItem(MKKEY, JSON.stringify(MK)); } catch (_) {} return MK; };
    var E = g.GMTEndpoint, dbp = E && E.settingFresh ? Promise.resolve((!force && E.setting && E.setting('eur_usd_market')) || E.settingFresh('eur_usd_market')).then(function (v) { try { var o = typeof v === 'string' ? JSON.parse(v) : v; var age = Date.now() - Date.parse(o && o.at || ''); return o && o.rate > 0.5 && o.rate < 3 && age < 36 * 3600e3 ? fin(o.rate, o.date, (o.src || 'السوق') + ' · تلقائي', o.hist) : null; } catch (_) { return null; } }).catch(function () { return null; }) : Promise.resolve(null);
    return dbp.then(function (m0) { var st = new Date(Date.now() - 21 * 864e5).toISOString().slice(0, 10); return m0 || fetch('https://api.frankfurter.dev/v1/' + st + '..?base=EUR&symbols=USD').then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) { if (!d || !d.rates) return null; var ks = Object.keys(d.rates).sort(), ser = ks.filter(function (k) { return d.rates[k] && typeof d.rates[k] === 'object'; }); if (ser.length) return fin(d.rates[ser[ser.length - 1]].USD, ser[ser.length - 1], 'البنك المركزي الأوروبي', ser.map(function (k) { return d.rates[k].USD; })); return fin(d.rates.USD, d.date, 'البنك المركزي الأوروبي'); })
      .then(function (m) { if (m) return m; return fetch('https://open.er-api.com/v6/latest/EUR').then(function (r) { return r.ok ? r.json() : null; }).then(function (d) { return d && d.rates ? fin(d.rates.USD, String(d.time_last_update_utc || '').slice(5, 16), 'open.er-api') : null; }); })
      .catch(function () { return MK; }); });
  }
  /* نفس بطاقة «سعر الصرف المعتمد» بالرئيسية (gmt-fx.js · homeCardHTML): بطاقة بيضا · رقم كبير · السوق مع ▲/▼ ونسبة · خطّ آخر القراءات · صندوق «سعر مقترح» */
  function spark(vals) {
    if (!vals || vals.length < 2) return '';
    var W = 120, H = 34, mn = Math.min.apply(null, vals), mx = Math.max.apply(null, vals), rg = (mx - mn) || 1;
    var pts = vals.map(function (v, i) { return (i * W / (vals.length - 1)).toFixed(1) + ',' + (H - 3 - (v - mn) / rg * (H - 6)).toFixed(1); }).join(' ');
    var up = vals[vals.length - 1] >= vals[0];
    return '<svg width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" aria-hidden="true"><polyline fill="none" stroke="' + (up ? '#D5001C' : '#166534') + '" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round" points="' + pts + '"/></svg>';
  }
  function mvOf(mk) {
    var h = mk && mk.hist || [], prev = h.length > 1 ? Number(h[h.length - 2]) : null;
    if (!(prev > 0)) return { prev: null, dir: 0, pct: 0 };
    var d = Math.round((mk.rate - prev) / prev * 10000) / 100;
    return { prev: prev, dir: d > 0 ? 1 : d < 0 ? -1 : 0, pct: Math.abs(d) };
  }
  function card(m, mk, compact) {
    var has = m && m.rate > 0, adm = isAdmin(), mv = mvOf(mk);
    var T = 'font-size:12px;font-weight:800;color:#5b6472', DIM = 'font-size:11px;color:#64748b';
    var dirTxt = !mk ? '' : mv.prev == null ? '<span style="color:#64748b;font-weight:800">● أوّل قراءة</span>'
      : mv.dir > 0 ? '<span style="color:#D5001C;font-weight:900">▲ صعود ' + mv.pct + '%</span>'
      : mv.dir < 0 ? '<span style="color:#166534;font-weight:900">▼ نزول ' + mv.pct + '%</span>'
      : '<span style="color:#64748b;font-weight:900">● ثابت</span>';
    var big = has ? '<div data-eurusd-val style="font-size:26px;font-weight:900;color:#0f1219;line-height:1.25" dir="ltr">1€ = ' + m.rate.toFixed(2) + '$</div>' +
        (m.raw && Math.abs(m.raw - m.rate) > 0.0004 ? '<div style="' + DIM + '">كتبت ' + m.raw + ' ⇐ جبر للأعلى</div>' : '')
      : '<div data-eurusd-val style="font-size:15px;font-weight:900;color:#b45309;line-height:1.5">! ما في سعر محدّد بعد' + (adm ? ' — اضغط «حدّث السعر»' : '') + '</div>';
    var mkt = mk && mk.rate > 0 ? '<div data-eurusd-mkt style="min-width:130px"><div style="' + T + '">السوق: <b dir="ltr" style="color:#0f1219">1€ = ' + mk.rate.toFixed(4) + '$</b></div>' +
        '<div style="font-size:15px">' + dirTxt + '</div><div style="' + DIM + '">' + esc(mk.src) + (mk.date ? ' · ' + esc(mk.date) : '') + '</div></div>' +
        '<div data-eurusd-spark>' + spark(mk.hist) + '</div>'
      : '<div data-eurusd-mkt style="min-width:130px;' + DIM + '">سعر السوق: تعذّر الجلب هلّق — حاول بعد شوي</div>';
    var box = '';
    if (mk && mk.rate > 0) {
      var sug = ceil5(mk.rate), cur = has ? m.rate : 0, diff = cur ? Math.round((sug - cur) * 100) : 0;
      if (cur && diff === 0) box = '<div data-eurusd-match style="margin-top:8px;background:#f0fdf4;border:1px solid #bbf7d0;border-radius:10px;padding:6px 10px;font-size:12.5px;font-weight:800;color:#166534">✓ المعتمد مطابق للسوق</div>';
      else if (adm) box = '<button type="button" data-eurusd-adopt="' + mk.rate + '" style="all:unset;box-sizing:border-box;display:block;width:100%;cursor:pointer;margin-top:8px;background:#fff7ed;border:1px solid #fed7aa;border-radius:10px;padding:6px 10px;font-size:12.5px;font-weight:800;color:#9a3412">🔔 سعر مقترح ' + sug.toFixed(2) + '$ بانتظار قرارك' + (cur ? ' (' + (diff > 0 ? 'السوق طلع' : 'السوق نزل') + ')' : '') + ' — اضغط للاعتماد</button>';
    }
    var foot = '<div style="margin-top:10px;display:flex;align-items:center;gap:10px;flex-wrap:wrap;border-top:1px solid #f1f5f9;padding-top:8px"><div data-eurusd-at style="flex:1;min-width:140px;' + DIM + '">' + (has ? 'آخر تحديث: ' + esc(when(m.at) || '—') + (m.by ? ' · ' + esc(String(m.by).split(' (')[0].slice(0, 24)) : '') : 'ما انكتب سعر بعد') + '</div>' +
      (adm ? '<button type="button" data-eurusd-set style="all:unset;box-sizing:border-box;cursor:pointer;display:inline-flex;align-items:center;gap:6px;background:#fff;border:1.5px solid #e5e7eb;border-radius:999px;padding:7px 14px;font-size:12.5px;font-weight:900;color:#0f1219;box-shadow:0 1px 3px rgba(0,0,0,.05)">✏️ حدّث السعر</button>' : '') + '</div>';
    return '<div data-eurusd style="box-sizing:border-box;background:#fff;border:1.5px solid #e5e7eb;border-radius:16px;padding:12px 14px;margin-bottom:12px;box-shadow:0 1px 3px rgba(0,0,0,.05)">' +
      '<div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap"><div style="flex:1;min-width:150px"><div style="' + T + '">💶 سعر الدولار مقابل اليورو' + (compact ? '' : ' · المعتمد يدوي') + '</div>' + big + '</div>' + mkt + '</div>' + box + foot + '</div>';
  }
  function mount(el) {
    if (!el) return;
    var paint = function (m) { el.innerHTML = card(m, MK, false); };
    load().then(function (m) { paint(m); market().then(function () { paint(mem || m); }); });
    if (el.__eurusd) return; el.__eurusd = 1;
    el.addEventListener('click', function (e) {
      var ad = e.target.closest && e.target.closest('[data-eurusd-adopt]');
      if (ad) { save(String(ad.getAttribute('data-eurusd-adopt'))).then(function (r) { try { if (typeof g.showToast === 'function') g.showToast(r.system ? 'اعتمدت: 1€ = ' + r.rate.toFixed(2) + '$' : (r.why || 'ما انحفظ'), r.system ? 'ok' : 'err'); } catch (_) {} if (r.system) { paint(mem); try { document.dispatchEvent(new CustomEvent('gmt-eurusd-changed', { detail: mem })); } catch (_) {} } }); return; }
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
  g.GMTEurUsd = { KEY: KEY, market: market, ceil5: ceil5, parseNum: parseNum, load: load, save: save, card: card, mount: mount, current: function () { return mem; } };
})(window);
