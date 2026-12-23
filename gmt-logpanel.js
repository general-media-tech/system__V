/* ═══════════════════════════════════════════════════════════════════════════
   gmt-logpanel.js — GMTLogPanel «📜 سجلّ هالأداة» للأدمن فقط (SH-F10b · الدراسة docs/studies/SH-F10.md)
   لوحة قراءة فقط تقرأ gmt_audit بفلتر entity أو page (الأحدث فوق · آخر ٥٠). ما بتكتب ولا بتنضاف لأيّ أداة بهالمرحلة.
     GMTLogPanel.open({ entity?, page?, query?, title?, label?, values?, action? }) · GMTLogPanel.button(opts) ⇒ زرّ «📜 سجلّ» (أدمن فقط، وإلّا null)
   كلّ صفّ: متى · مين · الحدث · «من ⇒ إلى» (old_value/new_value) · الجهاز (meta.device_kind) · السبب. قيم تبدو كلمات سرّ/أرقام هواتف تُقنَّع.
   ═══════════════════════════════════════════════════════════════════════════ */
(function (g) {
  'use strict';
  if (g.GMTLogPanel) return;
  function isAdmin() { try { return !!(g.GMTRole && g.GMTRole.isAdmin && g.GMTRole.isAdmin()); } catch (_) { return false; } }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function mask(v) {
    v = String(v == null ? '' : v); if (!v) return '';
    if (/pass|pwd|password|كلمة\s*السر|token|secret/i.test(v)) return '••••';
    return v.replace(/(?:\+?963|0)9\d{8}/g, function (m) { return m.slice(0, 4) + '•••••' + m.slice(-2); }).slice(0, 160);
  }
  function creds() { try { var d = g.GMT_DB && g.GMT_DB.MAIN; return d ? { url: d.url, key: d.key } : {}; } catch (_) { return {}; } }
  async function fetchRows(o) {
    var c = creds(); if (!c.url) return [];
    var f = o.query ? '&' + o.query : o.entity ? '&entity=eq.' + encodeURIComponent(o.entity) : (o.page ? '&page=eq.' + encodeURIComponent(o.page) : '');
    try { var r = await fetch(c.url + '/rest/v1/gmt_audit?select=*' + f + '&order=at.desc&limit=50', { headers: { apikey: c.key, Authorization: 'Bearer ' + c.key } }); return r.ok ? await r.json() : []; } catch (_) { return []; }
  }
  async function open(o) {
    o = o || {}; if (!isAdmin()) return null;
var _gmtM_SH_D04j_14 = GMTModal.open({ bare: true, id: 'gmt-logpanel' });
    var w = _gmtM_SH_D04j_14.el; w.id = 'gmt-logpanel'; w.setAttribute('data-gmt-modal', '');
    /* GMTModal supplies the overlay wrapper. */
    _gmtM_SH_D04j_14.body.innerHTML = '<div style="background:#f8fafc;border-radius:16px;width:100%;max-width:640px;padding:12px"><div style="display:flex;align-items:center;gap:8px"><b style="flex:1;font-size:15px">📜 ' + esc(o.title || 'سجلّ هالأداة') + '</b><button type="button" data-lp-x style="border:0;background:#e5e7eb;border-radius:10px;padding:6px 12px;font:inherit;font-weight:800;cursor:pointer">→ رجوع</button></div><div data-lp-body style="margin-top:8px"><div style="padding:14px;text-align:center;color:#64748b">جارٍ القراءة…</div></div></div>';
    w._gmtClose = function () { _gmtM_SH_D04j_14.close(); };
    w.addEventListener('click', function (e) { if (e.target === w || e.target.closest('[data-lp-x]')) _gmtM_SH_D04j_14.close(); });
    
    var rows = await fetchRows(o), b = w.querySelector('[data-lp-body]');
    rows.sort(function (a, c) { return String(c.at || '').localeCompare(String(a.at || '')); });
    function when(t) { var d = new Date(t); if (isNaN(d)) return String(t || ''); function p(n) { return (n < 10 ? '0' : '') + n; } return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes()); }
    /* (STO-F04) اختياري من الأداة: label(r) اسم الحدث · values(r) ⇒ [من، إلى] · action(r) ⇒ {text, run} زرّ بالسطر · وبحث واحد لمّا تكتر السطور */
    b.innerHTML = (rows.length > 10 ? '<input data-lp-q type="search" placeholder="بحث بالسجلّ" style="width:100%;box-sizing:border-box;margin-top:8px;border:1px solid #e5e7eb;border-radius:10px;padding:8px 10px;font:inherit;font-size:14px">' : '') + (rows.length ? rows.map(function (r, i) {
      var m = r.meta && typeof r.meta === 'object' ? r.meta : {}, V = o.values ? o.values(r) : [r.old_value, r.new_value], act = o.action && o.action(r);
      var ch = (V[0] != null || V[1] != null) ? '<div style="font-size:12px;color:#475569;margin-top:2px;overflow-wrap:anywhere">' + (o.values && V[0] == null ? '' : esc(mask(V[0]) || '—') + ' ⇒ ') + '<b>' + esc(mask(V[1]) || '—') + '</b></div>' : '';
      return '<div data-lp-row style="background:#fff;border:1px solid #e5e7eb;border-radius:12px;padding:8px 10px;margin-top:6px"><div style="font-size:11.5px;color:#64748b;font-weight:800">' + esc(when(r.at)) + ' · ' + esc(r.actor || '—') + (m.device_kind ? ' · ' + esc(m.device_kind) : '') + '</div><div style="font-weight:900;margin-top:2px;overflow-wrap:anywhere">' + esc(o.label ? o.label(r) : (r.action || '')) + (r.entity_name && !(o.label && r.entity === 'store_prices') ? ' — ' + esc(mask(r.entity_name)) : '') + '</div>' + ch + (r.reason ? '<div style="font-size:12px;color:#92400e;margin-top:2px">السبب: ' + esc(r.reason) + '</div>' : '') +
        (act ? '<button type="button" data-lp-act="' + i + '" style="margin-top:6px;border:1px solid #e5e7eb;background:#fff;border-radius:10px;padding:6px 14px;font:inherit;font-size:13px;font-weight:800;cursor:pointer">' + esc(act.text) + '</button>' : '') + '</div>';
    }).join('') : '<div style="padding:14px;text-align:center;color:#64748b">ما في سجلّ لهالأداة بعد.</div>');
    var q = b.querySelector('[data-lp-q]'); if (q) q.oninput = function () { var t = q.value.trim().toLowerCase(); b.querySelectorAll('[data-lp-row]').forEach(function (x) { x.style.display = !t || x.textContent.toLowerCase().indexOf(t) >= 0 ? '' : 'none'; }); };
    b.querySelectorAll('[data-lp-act]').forEach(function (x) { x.onclick = async function () {
      var a = o.action(rows[+x.getAttribute('data-lp-act')]); if (!a) return; x.disabled = true;
      try { if (await a.run()) { _gmtM_SH_D04j_14.close(); setTimeout(function () { open(o); }, 350); return; } } catch (e) { var t = 'ما زبط: ' + (g.GMTApiErr ? GMTApiErr.say(e) : (e && e.message || e)); if (g.GMTAsk) GMTAsk.alert(t); }
      x.disabled = false;
    }; });
    return w;
  }
  function button(o) {
    if (!isAdmin()) return null; var b = document.createElement('button'); b.type = 'button'; b.setAttribute('data-gmt-logbtn', ''); b.textContent = '📜 سجلّ';
    b.style.cssText = 'border:1px solid #e5e7eb;background:#fff;border-radius:10px;padding:5px 10px;font:inherit;font-size:12px;font-weight:800;cursor:pointer'; b.onclick = function () { open(o); }; return b;
  }
  g.GMTLogPanel = { open: open, button: button, _mask: mask };
})(window);
