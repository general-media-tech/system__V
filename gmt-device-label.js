/* ═════════════════════════════════════════════════════════════════
   gmt-device-label.js — 🏷️ ملصق الجهاز برقمه (IMEI / S-N) من بطاقته بسجلّ الأجهزة (PRT-F10c)
   GMTDeviceLabel.open(row)  — row = سطر gmt_serials (code · product_name · product_id · sale_inv_number …)
   • القالب: الافتراضي اللي اختاره الأدمن لنوع «رقم تسلسلي» بمحرّر القوالب، وإلّا sys_serial — وبيتمدّد لمقاس الرول المركّب.
   • رقم طويل وخطّه رح يطلع أرفع من نقطتين (الماسح ما بيقراه) ⇒ QR + الرقم مكتوب — بدل باركود ما بينقرا.
   • معاينة قبل الطباعة · عدد النسخ · نفس محرّك الطابعة الصغيرة (GMTPrint) · ولا كتابة على القاعدة.
   ═════════════════════════════════════════════════════════════════ */
(function (g) {
  'use strict';
  if (g.GMTDeviceLabel) return;
  var doc = g.document;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function ld(src, ok) { return ok() ? Promise.resolve() : new Promise(function (res, rej) { var s = doc.createElement('script'); s.src = src; s.onload = function () { res(); }; s.onerror = function () { rej(new Error('تعذّر تحميل أداة الطباعة — تأكّد من الإنترنت')); }; doc.head.appendChild(s); }); }
  async function deps() {
    await ld('gmt-phomemo.js?v=20261215b3051', function () { return !!g.GMTPhomemo; });
    await ld('gmt-print.js?v=20261215b3051', function () { return !!g.GMTPrint; });
    await ld('gmt-print-ui.js?v=20261215b3051', function () { return !!(g.GMTPrint && g.GMTPrint.bar); });
    await ld('gmt-print-tpl.js?v=20261215b2349', function () { return !!g.GMTTpl; });
    g.GMTPrint.ensureDefaults();
  }
  async function barcodeOf(pid) {
    if (!pid) return '';
    try {
      var M = (g.GMT_DB && g.GMT_DB.MAIN) || { url: g.SB, key: g.KEY };
      var r = await fetch(M.url + '/rest/v1/products?id=eq.' + encodeURIComponent(pid) + '&select=barcode', { cache: 'no-store', headers: { apikey: M.key, Authorization: 'Bearer ' + M.key } });
      var j = r.ok ? await r.json() : []; return (j[0] && j[0].barcode) || '';
    } catch (_) { return ''; }
  }
  /* نسخة QR لنفس المقاس: QR يسار · الاسم والرقم يمين (القالب المعدَّل من المالك ما بينلمس — بس القالب الجاهز) */
  function qrTpl(w, h) {
    var T = g.GMTTpl, E = T.E, q = Math.min(h - 2, w * 0.45), x = q + 2.5, t = T.clone(T.get('sys_serial'));
    t.w = w; t.h = h; t.els = [E.q({ name: 'QR الرقم', value: '{{serial}}', x: 1, y: (h - q) / 2, w: q, h: q }), E.t({ name: 'الاسم', x: x, y: 1.5, w: w - x - 1, h: h * 0.42, size: Math.min(3.4, h * 0.13), lines: 3 }),
      E.t({ name: 'الرقم', text: '{{serial}}', x: x, y: h * 0.5, w: w - x - 1, h: h * 0.2, size: Math.min(3, h * 0.12), font: 'mono', rtl: 'ltr' }), E.t({ name: 'باركود المنتج', text: '{{barcode}}', x: x, y: h * 0.74, w: w - x - 1, h: h * 0.16, size: 2.3, weight: 600, font: 'mono', rtl: 'ltr' })];
    return t;
  }
  /* الملصق على مقاس الرول: مقطّع ⇒ مقاسه · متّصل/بلا رول ⇒ عرض الرول بارتفاع القالب */
  function sizeFor(tpl, media) {
    if (!media || media.type === 'a4') return { w: tpl.w, h: tpl.h };
    var w = Math.min(media.w, 48), h = media.type === 'die-cut' ? media.h : Math.min(tpl.h, 30);
    return { w: w, h: h };
  }
  async function render(row, barcode) {
    var T = g.GMTTpl, P = g.GMTPrint, media = P.active().media, base = T.defaultFor('serial') || T.get('sys_serial'), own = !base.sys, s = sizeFor(base, media);
    var data = { name: row.product_name || '', serial: row.code, barcode: barcode || '', invoice_no: row.sale_inv_number || '', sale_date: row.sold_at ? String(row.sold_at).slice(0, 10) : '', buy_date: row.purchased_at ? String(row.purchased_at).slice(0, 10) : '' };
    var tpl = base; if (Math.abs(base.w - s.w) > .01 || Math.abs(base.h - s.h) > .01) tpl = T.resizeTemplate(base, s.w, s.h).tpl;
    var r = await T.renderTemplate(tpl, data, { dpm: 8 }), thin = r.errors.concat(r.warnings).some(function (x) { return /الباركود/.test(x) && /أرقّ|لا يتّسع/.test(x); });
    if (!own && thin) { tpl = qrTpl(s.w, s.h); r = await T.renderTemplate(tpl, data, { dpm: 8 }); r.qr = true; }
    r.tpl = tpl; r.media = media; return r;
  }
  async function open(row) {
    if (!row || !row.code) return null;
    var old = doc.getElementById('gmt-device-label'); if (old) old.remove();
    var w = doc.createElement('div'); w.id = 'gmt-device-label'; w.setAttribute('data-gmt-modal', '');
    w.style.cssText = 'position:fixed;inset:0;z-index:99400;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;padding:12px;font-family:inherit';
    w.innerHTML = '<div role="dialog" aria-modal="true" aria-label="ملصق الجهاز" dir="rtl" style="background:#fff;color:#0f1219;border-radius:20px;width:100%;max-width:420px;max-height:92vh;overflow:auto;padding:14px;box-sizing:border-box">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><b style="font-size:15px">🏷️ ملصق الجهاز</b><button type="button" data-x aria-label="إغلاق" style="width:36px;height:36px;border:0;border-radius:50%;background:#f1f5f9;font-size:16px;cursor:pointer">✕</button></div>' +
      '<div data-prev style="background:#eef2f7;border-radius:14px;padding:16px;margin:10px 0;text-align:center;min-height:120px;display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:800;color:#64748b">⏳ عم نجهّز المعاينة…</div>' +
      '<div data-note style="font-size:12px;font-weight:700;color:#64748b;min-height:16px"></div><div data-bar style="font-size:12px;margin:8px 0;line-height:2"></div>' +
      '<div style="display:flex;gap:8px;align-items:center"><label style="font-size:13px;font-weight:800;flex:none">النسخ <input data-n type="number" inputmode="numeric" min="1" max="20" value="1" style="width:62px;box-sizing:border-box;padding:9px;border:1.5px solid #d5dae2;border-radius:10px;font:inherit;text-align:center"></label>' +
      '<button type="button" data-go disabled style="flex:1;min-height:46px;border:0;border-radius:12px;background:#D5001C;color:#fff;font:inherit;font-size:14px;font-weight:900;cursor:pointer">🖨️ اطبع</button></div></div>';
    var $ = function (q) { return w.querySelector(q); }, closed = false, R = null, bc = '', on = null, last = null;   /* last = نتيجة آخر طباعة: إعادة الرسم (بعد حدث الطابعة) ما بتمحيها */
    function note(t, bad) { var n = $('[data-note]'); n.textContent = t || ''; n.style.color = bad ? '#b91c1c' : '#64748b'; }
    function close() { if (closed) return; closed = true; w.remove(); doc.removeEventListener('keydown', key); if (on) g.removeEventListener('gmt-print-changed', on); }
    function key(e) { if (e.key === 'Escape' && !doc.querySelector('.gmtask-ov')) close(); }
    w._gmtClose = close; doc.addEventListener('keydown', key); doc.body.appendChild(w);
    var paint = async function () {
      try {
        R = await render(row, bc); if (closed) return;
        var c = R.canvas, box = $('[data-prev]'); box.textContent = ''; c.style.cssText = 'max-width:100%;height:auto;background:#fff;border-radius:4px;box-shadow:0 2px 10px rgba(0,0,0,.18);image-rendering:pixelated'; c.setAttribute('role', 'img'); c.setAttribute('aria-label', 'معاينة ملصق ' + row.code); box.appendChild(c);
        $('[data-go]').disabled = !!R.errors.length;
        if (last && !R.errors.length) return note(last[0], last[1]);
        note(R.errors.length ? '⛔ ' + R.errors[0] : R.qr ? 'الرقم طويل على هالرول ⇐ طلع QR بدل الباركود حتى ينقرا بالكاميرا.' : '', R.errors.length);
      } catch (e) { if (!closed) { $('[data-prev]').textContent = 'تعذّرت المعاينة'; note(e && e.message || String(e), true); } }
    };
    w.addEventListener('click', async function (e) {
      if (e.target === w || e.target.closest('[data-x]')) return close();
      var b = e.target.closest('[data-go]'); if (!b || b.disabled || !R) return;
      var n = Math.max(1, Math.min(20, Math.floor(Number($('[data-n]').value)) || 1)); b.disabled = true; b.textContent = '⏳ عم تنطبع…'; last = null; note('');
      try {
        var r = await g.GMTPrint.printCanvas(R.canvas, { op: 'device-label', kind: 'serial', ref: row.code, title: row.code + ' · ' + (row.product_name || ''), labelW: R.tpl.w, labelH: R.tpl.h, mediaId: R.media ? R.media.id : undefined, copies: n });
        if (!r.ok) throw new Error((r.errors || []).join(' · ') || r.error || 'تعذّرت الطباعة');
        last = ['✅ انبعت ' + (n === 1 ? 'الملصق' : n === 2 ? 'ملصقين' : n + ' ملصقات') + ' للطابعة', false];
      } catch (err) { last = ['⛔ ' + (err && err.message || err), true]; }
      if (!closed) { note(last[0], last[1]); b.disabled = false; b.textContent = '🖨️ اطبع'; }
    });
    try { var got = await Promise.all([deps(), barcodeOf(row.product_id)]); bc = got[1]; } catch (e) { $('[data-prev]').textContent = 'تعذّر التحميل'; note(e.message, true); return { close: close }; }
    if (closed) return null;
    try { g.GMTPrint.bar($('[data-bar]')); } catch (_) {}
    on = function () { paint(); }; g.addEventListener('gmt-print-changed', on);   /* غيّر الرول/الطابعة ⇒ المعاينة على المقاس الجديد */
    await paint(); return { close: close, repaint: paint };
  }
  g.GMTDeviceLabel = { open: open, render: render };
})(typeof window !== 'undefined' ? window : globalThis);
