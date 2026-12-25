/* (LNS-F55 م١ · المالك seq 2682: الفاتورة المختومة «ممكن يكتب فيها اشياء») ملاحظات داخليّة على فاتورة محفوظة:
   بتنزاد وما بتنمحى، وكلّ سطر معه مين كتبه وأيمتى. بتنحفظ بعمود invoices.note (داخلي) مو notes ⇐ ما بتنطبع للزبون.
   ولا رقم مالي بيتغيّر من هون. */
(function (g) {
  'use strict';
  if (g.GMTInvNote) return;
  var doc = g.document;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function html(note) {
    var L = String(note || '').split('\n').filter(function (x) { return x.trim(); });
    return '<div style="display:flex;align-items:center;gap:8px;justify-content:space-between"><b style="font-size:13px">ملاحظات على الفاتورة</b>' +
      '<button type="button" data-invnote-add class="u-btn" style="min-height:44px">أضف ملاحظة</button></div>' +
      (L.length ? '<div data-invnote-list style="margin-top:6px;display:flex;flex-direction:column;gap:6px">' + L.map(function (x) {
        var m = /^\[([^\]]+)\]\s*(.*)$/.exec(x);
        return '<div style="background:#f8fafc;border-radius:8px;padding:8px 10px;font-size:13px;overflow-wrap:anywhere">' + esc(m ? m[2] : x) + (m ? '<div style="font-size:12px;color:#526077;margin-top:2px">' + esc(m[1]) + '</div>' : '') + '</div>';
      }).join('') + '</div>' : '<div style="font-size:12px;color:#526077;margin-top:4px">ما في ملاحظات. اللي بتكتبه هون للموظّفين والإدارة بس، وما بينطبع للزبون.</div>');
  }
  async function add(o, inv, text) {
    var t = String(text || '').replace(/\s*\n\s*/g, ' · ').trim().slice(0, 500); if (!t) return null;
    var d = new Date(), line = '[' + d.toLocaleDateString('en-GB', { timeZone: 'Asia/Damascus' }) + ' ' + d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Damascus' }) + ' · ' + String(o.who || 'موظّف').replace(/[\[\]\n]/g, ' ') + '] ' + t;
    var U = o.url + '/rest/v1/invoices?id=eq.' + encodeURIComponent(inv.id);
    for (var k = 0; k < 3; k++) {
      var r = await fetch(U + '&select=note', { headers: o.headers() }); if (!r.ok) throw new Error('HTTP ' + r.status);
      var row = (await r.json())[0]; if (!row) throw new Error('الفاتورة مو موجودة');
      var old = row.note, nw = (old ? old + '\n' : '') + line;
      /* بشرط إنّو ما حدا كتب بنفس اللحظة ⇐ ولا ملاحظة بتضيع */
      var p = await fetch(U + '&note=' + (old == null ? 'is.null' : 'eq.' + encodeURIComponent(old)), { method: 'PATCH', headers: Object.assign({}, o.headers(), { 'Content-Type': 'application/json', Prefer: 'return=representation' }), body: JSON.stringify({ note: nw }) });
      if (!p.ok) throw new Error('HTTP ' + p.status);
      var out = await p.json(); if (out && out.length === 1) return nw;
    }
    throw new Error('حدا تاني عم يكتب عليها هلّق — جرّب مرّة تانية');
  }
  function mount(box, inv, o) {
    if (!box || !inv) return;
    box.setAttribute('data-invnote', ''); box.style.cssText = 'border:1px solid #e5e7eb;border-radius:10px;padding:10px 12px;margin-bottom:12px;text-align:right';
    var draw = function () { box.innerHTML = html(inv.note); };
    draw();
    /* قائمة الإدارة ما بتجيب عمود note ⇐ منجيبه هون */
    if (inv.note === undefined) fetch(o.url + '/rest/v1/invoices?id=eq.' + encodeURIComponent(inv.id) + '&select=note', { headers: o.headers() })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }).then(function (j) { inv.note = (j[0] || {}).note || null; if (box.isConnected) draw(); }).catch(function (x) { console.warn('[invnote]', x.message); });
    box.onclick = async function (e) {
      var b = e.target.closest('[data-invnote-add]'); if (!b || b.disabled) return;
      var t = await g.GMTAsk.prompt('شو بدّك تكتب على الفاتورة ' + (inv.inv_number || '') + '؟', { title: 'ملاحظة على الفاتورة', okText: 'احفظ', multiline: true });
      if (t == null || !String(t).trim()) return;
      b.disabled = true;
      try { inv.note = await add(o, inv, t); draw(); (o.say || function () {})('انحفظت الملاحظة', 'ok'); }
      catch (x) { b.disabled = false; (o.say || g.alert)('ما انحفظت الملاحظة: ' + (g.GMTApiErr ? g.GMTApiErr.say(x) : x.message), 'err'); }
    };
  }
  g.GMTInvNote = { mount: mount, add: add, html: html };
})(window);
