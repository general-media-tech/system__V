/* gmt-invphoto.js — صورة فاتورة البيع لتيليغرام (POS-F61 · المالك seq 3128 «ما بعثت معه هالفاتوره»)
   كانت الصورة تنرسم مرّة وحدة بعد البيع، وإذا طوّلت أكتر من ١٢ ثانية (موبايل أو نت ضعيف) أو تسكّرت الصفحة كانت تضيع بلا أيّ خبر.
   هلّق: كلّ فاتورة بتنحطّ بطابور على الجهاز أوّل شي ⇐ الصورة الأصلية، وإذا ما طلعت ⇐ صورة مبسّطة فيها كلّ البنود ⇐ وما بتنشال من الطابور إلّا لمّا تيليغرام يقول وصلت.
   اللي ما انبعت بيرجع ينبعت لحاله: أوّل ما يرجع النت، أو ينفتح التطبيق (لحدّ ٤٨ ساعة). */
(function (g) {
  'use strict';
  var KEY = 'gmt_inv_photo_q', MAX_AGE = 48 * 36e5, busy = {}, cfg = null;
  function read() { try { var a = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(a) ? a : []; } catch (_) { return []; } }
  function write(a) { try { localStorage.setItem(KEY, JSON.stringify(a.slice(-30))); } catch (_) {} }
  function drop(id) { write(read().filter(function (x) { return x.id !== id; })); }
  function put(s) { write(read().filter(function (x) { return x.id !== s.id; }).concat([s])); }
  function n2(v) { return (Number(v) || 0).toFixed(2); }

  /* الصورة المبسّطة: رسم مباشر بلا مكتبات ولا إطار */
  function draw(s) {
    return new Promise(function (done) {
      try {
        var W = 794, P = 40, rows = s.items || [], H = 330 + rows.length * 44 + 130, c = document.createElement('canvas'); c.width = W; c.height = H;
        var x = c.getContext('2d'), y;
        var t = function (txt, px, py, font, color, align) { x.font = font + ' Cairo, Tahoma, Arial'; x.fillStyle = color || '#111'; x.textAlign = align || 'right'; x.direction = 'rtl'; x.fillText(String(txt), px, py); };
        x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.fillStyle = '#D5001C'; x.fillRect(0, 0, W, 96);
        t('General Media Tech', W / 2, 44, 'bold 26px', '#fff', 'center'); t('فاتورة مبيعات — ' + (s.branch || ''), W / 2, 76, '16px', '#fff', 'center');
        t('فاتورة رقم \u2066' + s.no + '\u2069', W - P, 134, 'bold 20px'); t(s.date || '', P, 134, '15px', '#555', 'left');
        t('الكاشير: ' + (s.seller || '—'), W - P, 164, '15px', '#444'); t('نوع البيع: ' + (s.type || '—'), P, 164, '15px', '#444', 'left');
        t('الزبون: ' + (s.cust || '—') + (s.phone ? ' · ' + s.phone : ''), W - P, 194, '15px', '#444'); if (s.note) t('ملاحظة: ' + String(s.note).slice(0, 80), W - P, 222, '14px', '#444');
        y = 242; x.fillStyle = '#f3f4f6'; x.fillRect(P, y, W - P * 2, 34);
        t('المنتج', W - P - 8, y + 23, 'bold 14px', '#374151'); t('الكمية', 330, y + 23, 'bold 14px', '#374151', 'center'); t('السعر', 220, y + 23, 'bold 14px', '#374151', 'center'); t('المجموع', 100, y + 23, 'bold 14px', '#374151', 'center');
        y += 34;
        rows.forEach(function (i, k) {
          if (k % 2) { x.fillStyle = '#fafafa'; x.fillRect(P, y, W - P * 2, 44); }
          var nm = String(i.n || '—'); x.font = '16px Cairo, Tahoma, Arial'; while (nm.length > 4 && x.measureText(nm).width > 330) nm = nm.slice(0, -2); if (nm !== String(i.n || '—')) nm += '…';
          t(nm, W - P - 8, y + 28, '16px'); t('× ' + i.q, 330, y + 28, '15px', '#444', 'center'); t(n2(i.p) + ' $', 220, y + 28, '15px', '#444', 'center'); t(n2(i.p * i.q) + ' $', 100, y + 28, 'bold 15px', '#111', 'center'); y += 44;
        });
        y += 16; x.fillStyle = '#D5001C'; x.fillRect(P, y, W - P * 2, 52); t('الإجمالي: ' + n2(s.total) + ' $', W - P - 14, y + 35, 'bold 23px', '#fff');
        c.toBlob(function (b) { done(b || null); }, 'image/png');
      } catch (_) { done(null); }
    });
  }
  async function send(s, blob) {
    if (!cfg || !blob) return false;
    var fd = new FormData(); fd.append('chat_id', cfg.chat); fd.append('photo', blob, 'invoice_' + String(s.no).replace(/[^\w-]+/g, '_') + '.png'); fd.append('caption', String(s.caption || '').slice(0, 1000));
    try { var r = await fetch('https://api.telegram.org/bot' + cfg.token + '/sendPhoto', { method: 'POST', body: fd }); return !!(r && r.ok); } catch (_) { return false; }
  }
  async function run(s, first) {
    if (busy[s.id]) return false; busy[s.id] = 1;
    try {
      s.tries = (s.tries || 0) + 1; s.last = Date.now(); put(s);
      var blob = first ? await first().catch(function () { return null; }) : null;
      if (!blob) blob = await draw(s);
      if (!blob || !(await send(s, blob))) return false;
      drop(s.id); return true;
    } finally { delete busy[s.id]; }
  }
  /* first = دالّة بترجّع الصورة الأصلية أو null · بيرجّع true إذا وصلت */
  function start(s, first) { put(s); return run(s, first); }
  async function flush() {
    if (!cfg || navigator.onLine === false) return 0;
    var L = read(), now = Date.now(), ok = 0; write(L.filter(function (x) { return now - x.at < MAX_AGE; }));
    for (var i = 0; i < L.length; i++) { var x = L[i]; if (now - x.at >= MAX_AGE || busy[x.id] || now - (x.last || 0) < 60000) continue; if (await run(x)) ok++; }
    return ok;
  }
  function locked() { try { if (navigator.locks && navigator.locks.request) return navigator.locks.request('gmt-inv-photo', { ifAvailable: true }, function (l) { return l ? flush() : 0; }); } catch (_) {} return flush(); }
  function init(c) {
    cfg = c; setTimeout(locked, 12000); g.addEventListener('online', function () { setTimeout(locked, 3000); });
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') setTimeout(locked, 4000); });
  }
  g.GMTInvPhoto = { init: init, start: start, flush: flush, draw: draw, pending: read };
})(window);
