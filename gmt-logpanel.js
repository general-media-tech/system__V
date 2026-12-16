/* ═══════════════════════════════════════════════════════════════════════════
   gmt-logpanel.js — GMTLogPanel «📜 سجلّ هالأداة» للأدمن فقط (SH-F10b · الدراسة docs/studies/SH-F10.md)
   لوحة قراءة فقط تقرأ gmt_audit بفلتر entity أو page (الأحدث فوق · آخر ٥٠). ما بتكتب ولا بتنضاف لأيّ أداة بهالمرحلة.
     GMTLogPanel.open({ entity?, page?, title? }) · GMTLogPanel.button(opts) ⇒ زرّ «📜 سجلّ» (أدمن فقط، وإلّا null)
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
    var f = o.entity ? '&entity=eq.' + encodeURIComponent(o.entity) : (o.page ? '&page=eq.' + encodeURIComponent(o.page) : '');
    try { var r = await fetch(c.url + '/rest/v1/gmt_audit?select=*' + f + '&order=at.desc&limit=50', { headers: { apikey: c.key, Authorization: 'Bearer ' + c.key } }); return r.ok ? await r.json() : []; } catch (_) { return []; }
  }
  async function open(o) {
    o = o || {}; if (!isAdmin()) return null;
    var w = document.createElement('div'); w.id = 'gmt-logpanel'; w.setAttribute('data-gmt-modal', '');
    w.style.cssText = 'position:fixed;inset:0;z-index:2147483250;background:rgba(15,18,25,.55);display:flex;align-items:flex-start;justify-content:center;padding:12px;overflow:auto;direction:rtl;font-family:inherit';
    w.innerHTML = '<div style="background:#f8fafc;border-radius:16px;width:100%;max-width:640px;padding:12px"><div style="display:flex;align-items:center;gap:8px"><b style="flex:1;font-size:15px">📜 ' + esc(o.title || 'سجلّ هالأداة') + '</b><button type="button" data-lp-x style="border:0;background:#e5e7eb;border-radius:10px;padding:6px 12px;font:inherit;font-weight:800;cursor:pointer">→ رجوع</button></div><div data-lp-body style="margin-top:8px"><div style="padding:14px;text-align:center;color:#64748b">جارٍ القراءة…</div></div></div>';
    w._gmtClose = function () { w.remove(); };
    w.addEventListener('click', function (e) { if (e.target === w || e.target.closest('[data-lp-x]')) w.remove(); });
    document.body.appendChild(w);
    var rows = await fetchRows(o), b = w.querySelector('[data-lp-body]');
    rows.sort(function (a, c) { return String(c.at || '').localeCompare(String(a.at || '')); });
    b.innerHTML = rows.length ? rows.map(function (r) {
      var m = r.meta && typeof r.meta === 'object' ? r.meta : {}, ch = (r.old_value != null || r.new_value != null) ? '<div style="font-size:12px;color:#475569;margin-top:2px">' + esc(mask(r.old_value) || '—') + ' ⇒ <b>' + esc(mask(r.new_value) || '—') + '</b></div>' : '';
      return '<div data-lp-row style="background:#fff;border:1px solid #e5e7eb;border-radius:12px;padding:8px 10px;margin-top:6px"><div style="font-size:11.5px;color:#64748b;font-weight:800">' + esc(String(r.at || '').replace('T', ' ').slice(0, 16)) + ' · ' + esc(r.actor || '—') + (m.device_kind ? ' · ' + esc(m.device_kind) : '') + '</div><div style="font-weight:900;margin-top:2px">' + esc(r.action || '') + (r.entity_name ? ' — ' + esc(mask(r.entity_name)) : '') + '</div>' + ch + (r.reason ? '<div style="font-size:12px;color:#92400e;margin-top:2px">السبب: ' + esc(r.reason) + '</div>' : '') + '</div>';
    }).join('') : '<div style="padding:14px;text-align:center;color:#64748b">ما في سجلّ لهالأداة بعد.</div>';
    return w;
  }
  function button(o) {
    if (!isAdmin()) return null; var b = document.createElement('button'); b.type = 'button'; b.setAttribute('data-gmt-logbtn', ''); b.textContent = '📜 سجلّ';
    b.style.cssText = 'border:1px solid #e5e7eb;background:#fff;border-radius:10px;padding:5px 10px;font:inherit;font-size:12px;font-weight:800;cursor:pointer'; b.onclick = function () { open(o); }; return b;
  }
  g.GMTLogPanel = { open: open, button: button, _mask: mask };
})(window);
