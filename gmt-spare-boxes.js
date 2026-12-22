/* ═════════════════════════════════════════════════════════════════
   gmt-spare-boxes.js — «📦 مخزون الكراتين الاحتياطي» (PUR-F43 · المالك seq 2171/2187)
   كراتين فارغة (كاميرات/دورن/فلاش…) محفوظة للاستفادة منها بالبيع/الإرجاع: لكلّ بند اسم + عدد + «المكان» (مستودع/رفّ) + ملاحظة.
   للأدمن فقط. التخزين gmt_settings.spare_boxes = [{id,name,qty,place,note,at,by}] — بلا جداول جديدة.
   «استورد من الفواتير» يقترح سطور الكراتين الفارغة المسجَّلة بفواتير الشراء (يبقى للأدمن يقبل/يعدّل).
   ═════════════════════════════════════════════════════════════════ */
(function (global) {
  'use strict';
  var KEY = 'spare_boxes', doc = global.document;
  var BOX_RE = /كرتونة\s+(شحن\s+)?فارغة|كراتين|كرتونتين|كرتونة\s+\S+\s+فارغة/;
  function isAdmin() { try { return !!(global.GMTRole && GMTRole.isAdmin && GMTRole.isAdmin()); } catch (_) { return false; } }
  function eh(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function who() { try { return (global.GMTRole && GMTRole.name && GMTRole.name()) || 'admin'; } catch (_) { return 'admin'; } }
  function toast(m, k) { try { if (global.toast) return global.toast(m, k); if (global.showToast) return global.showToast(m, k); } catch (_) {} }
  function api() { return global.sb || null; }
  function clean(a) {
    return (Array.isArray(a) ? a : []).map(function (x) {
      return x && typeof x === 'object' ? { id: String(x.id || ('b' + Math.random().toString(36).slice(2, 8))), name: String(x.name || '').trim().slice(0, 80), qty: Math.max(0, Math.floor(Number(x.qty) || 0)), place: String(x.place || '').trim().slice(0, 60), note: String(x.note || '').trim().slice(0, 160), at: x.at || '', by: x.by || '' } : null;
    }).filter(function (x) { return x && x.name; });
  }
  async function load() {
    var s = api(); if (!s) return [];
    try { var r = await s('GET', '/rest/v1/gmt_settings?key=eq.' + KEY + '&select=value'), row = (Array.isArray(r) ? r : [])[0]; return row && row.value ? clean(JSON.parse(row.value)) : []; } catch (_) { return []; }
  }
  async function save(list) {
    var s = api(); if (!s) throw new Error('الاتصال غير جاهز');
    await s('POST', '/rest/v1/gmt_settings?on_conflict=key', { key: KEY, value: JSON.stringify(clean(list)) }, { Prefer: 'resolution=merge-duplicates,return=minimal' });
  }
  /* اقتراح من فواتير الشراء: أسطر الكراتين الفارغة (items_snapshot) غير المنقولة للمخزون */
  async function fromInvoices() {
    var s = api(); if (!s) return [];
    var out = {};
    try {
      var r = await s('GET', '/rest/v1/import_log?select=inv_number,items_snapshot&order=id.desc&limit=200');
      (Array.isArray(r) ? r : []).forEach(function (inv) {
        var it = inv.items_snapshot; if (typeof it === 'string') { try { it = JSON.parse(it); } catch (_) { it = []; } }
        (Array.isArray(it) ? it : []).forEach(function (x) {
          var n = String((x && x.name) || ''); if (!BOX_RE.test(n)) return;
          var q = Number(x.qty); if (!(q > 0)) return;
          out[n] = out[n] || { name: n, qty: 0, note: 'من فاتورة ' + (inv.inv_number || '') }; out[n].qty += q;
        });
      });
    } catch (_) {}
    return Object.keys(out).map(function (k) { return out[k]; });
  }
  function row(b) {
    return '<div data-sb-row="' + eh(b.id) + '" style="display:grid;grid-template-columns:1fr auto;gap:6px;border:1.5px solid #e2e8f0;border-radius:14px;padding:10px;margin-bottom:8px;background:#fff">' +
      '<div style="min-width:0"><div style="font-size:13px;font-weight:900;color:#0f172a">' + eh(b.name) + '</div>' +
      '<div style="font-size:11.5px;font-weight:700;color:#475569;margin-top:2px">📍 ' + (b.place ? eh(b.place) : '<span style="color:#b45309">لم يُحدَّد المكان</span>') + (b.note ? ' · ' + eh(b.note) : '') + '</div></div>' +
      '<div style="display:flex;align-items:center;gap:4px"><button data-sb-dec="' + eh(b.id) + '" style="width:30px;height:30px;border-radius:10px;border:1.5px solid #cbd5e1;font-weight:900;background:#fff" aria-label="نقّص">−</button>' +
      '<span data-sb-qty style="min-width:28px;text-align:center;font-size:16px;font-weight:900;color:#D5001C">' + b.qty + '</span>' +
      '<button data-sb-inc="' + eh(b.id) + '" style="width:30px;height:30px;border-radius:10px;border:1.5px solid #cbd5e1;font-weight:900;background:#fff" aria-label="زِد">+</button>' +
      '<button data-sb-edit="' + eh(b.id) + '" style="height:30px;padding:0 8px;border-radius:10px;border:1.5px solid #cbd5e1;font-size:11px;font-weight:800;background:#fff">✏️</button>' +
      '<button data-sb-del="' + eh(b.id) + '" style="height:30px;padding:0 8px;border-radius:10px;border:1.5px solid #fecaca;font-size:11px;font-weight:800;background:#fff;color:#b91c1c">🗑️</button></div></div>';
  }
  async function open() {
    if (!isAdmin()) { toast('للأدمن بس', 'err'); return; }
    var old = doc.getElementById('gmt-spare-boxes'); if (old) old.remove();
    var list = await load(), w = doc.createElement('div'); w.id = 'gmt-spare-boxes'; w.setAttribute('data-gmt-modal', '');
    w.style.cssText = 'position:fixed;inset:0;z-index:130;background:rgba(0,0,0,.6);display:flex;align-items:flex-end;justify-content:center;padding:12px';
    w.onclick = function (e) { if (e.target === w) w.remove(); };
    function paint() {
      var tot = list.reduce(function (a, b) { return a + b.qty; }, 0), noPlace = list.filter(function (b) { return !b.place; }).length;
      w.innerHTML = '<div role="dialog" aria-label="مخزون الكراتين الاحتياطي" style="background:#fff;border-radius:20px;width:100%;max-width:460px;max-height:90vh;display:flex;flex-direction:column;overflow:hidden">' +
        '<div style="padding:14px 16px;border-bottom:1px solid #f1f5f9;display:flex;justify-content:space-between;align-items:center"><div><div style="font-size:14px;font-weight:900">📦 مخزون الكراتين الاحتياطي</div><div style="font-size:10.5px;color:#64748b;font-weight:700;margin-top:2px">للأدمن فقط · ' + list.length + ' نوع · ' + tot + ' كرتونة' + (noPlace ? ' · ⚠️ ' + noPlace + ' بلا مكان' : '') + '</div></div><button data-sb-close style="width:32px;height:32px;border-radius:10px;background:#f1f5f9;font-weight:900">✕</button></div>' +
        '<div style="padding:12px;overflow:auto;flex:1;background:#f8fafc">' + (list.length ? list.map(row).join('') : '<p data-sb-empty style="text-align:center;color:#64748b;font-size:12px;font-weight:700;padding:18px">ما في كراتين مسجَّلة — أضف أو استورد من فواتير الشراء</p>') + '</div>' +
        '<div style="padding:10px 12px;border-top:1px solid #f1f5f9;display:grid;grid-template-columns:1fr 1fr;gap:8px"><button data-sb-add style="background:#D5001C;color:#fff;border-radius:12px;padding:11px;font-size:12.5px;font-weight:900">➕ إضافة كرتونة</button><button data-sb-imp style="background:#f1f5f9;border-radius:12px;padding:11px;font-size:12.5px;font-weight:900">⬇️ استورد من الفواتير</button></div></div>';
      doc.body.contains(w) || doc.body.appendChild(w);
    }
    async function commit(msg) { try { await save(list); if (msg) toast(msg, 'ok'); } catch (e) { toast('تعذّر الحفظ: ' + (e && e.message || e), 'err'); } paint(); }
    function A() { try { return typeof GMTAsk !== 'undefined' ? GMTAsk : global.GMTAsk; } catch (_) { return global.GMTAsk; } }
    function ask(label, def) { var a = A(); return a && a.prompt ? a.prompt(label, def || '') : Promise.resolve(global.prompt(label, def || '')); }
    function conf(msg) { var a = A(); return a && a.confirm ? a.confirm(msg) : Promise.resolve(true); }
    function ev(e) {
      var t = e.target.closest('button'); if (!t) return;
      var id = ['sbInc', 'sbDec', 'sbEdit', 'sbDel'].map(function (k) { return t.dataset[k]; }).filter(Boolean)[0];
      var b = list.filter(function (x) { return x.id === id; })[0];
      if (t.hasAttribute('data-sb-close')) { w.remove(); return; }
      if (t.hasAttribute('data-sb-inc') && b) { b.qty++; b.at = new Date().toISOString(); b.by = who(); commit(); return; }
      if (t.hasAttribute('data-sb-dec') && b) { b.qty = Math.max(0, b.qty - 1); b.at = new Date().toISOString(); b.by = who(); commit(); return; }
      if (t.hasAttribute('data-sb-del') && b) { conf('تحذف «' + b.name + '» من المخزون الاحتياطي؟').then(function (y) { if (y) { list = list.filter(function (x) { return x !== b; }); commit('انحذف'); } }); return; }
      if (t.hasAttribute('data-sb-edit') && b) { (async function () { var p = await ask('مكان تخزينها (مستودع/رفّ):', b.place); if (p == null) return; b.place = String(p).trim(); var n = await ask('ملاحظة (اختياري):', b.note); if (n != null) b.note = String(n).trim(); b.at = new Date().toISOString(); b.by = who(); commit('تحدّث'); })(); return; }
      if (t.hasAttribute('data-sb-add')) { (async function () { var n = await ask('اسم الكرتونة (مثلاً: كرتونة Canon 700D):', ''); if (!n || !String(n).trim()) return; var q = Number(await ask('العدد:', '1')) || 1; var p = await ask('مكان تخزينها (مستودع/رفّ):', ''); list.push({ id: 'b' + Date.now().toString(36), name: String(n).trim(), qty: Math.max(0, Math.floor(q)), place: String(p || '').trim(), note: '', at: new Date().toISOString(), by: who() }); commit('انضافت'); })(); return; }
      if (t.hasAttribute('data-sb-imp')) { (async function () { var sug = (await fromInvoices()).filter(function (s) { return !list.some(function (x) { return x.name === s.name; }); }); if (!sug.length) { toast('ما في كراتين جديدة بالفواتير', 'ok'); return; } var y = await conf('بنضيف ' + sug.length + ' نوع من الفواتير:\n• ' + sug.map(function (s) { return s.name + ' ×' + s.qty; }).join('\n• ') + '\n\n(بتحدّد المكان بعدين)'); if (!y) return; sug.forEach(function (s) { list.push({ id: 'b' + Math.random().toString(36).slice(2, 8), name: s.name, qty: s.qty, place: '', note: s.note, at: new Date().toISOString(), by: who() }); }); commit('انضافت ' + sug.length); })(); }
    }
    w.addEventListener('click', ev); paint();
  }
  /* زرّ الصفحة مخفيّ افتراضياً ويظهر للأدمن فقط */
  function reveal() { var n = 0, iv = setInterval(function () { var b = doc.getElementById('btn-po-boxes'); if (b && isAdmin()) { b.style.display = ''; clearInterval(iv); } if (++n > 40) clearInterval(iv); }, 500); }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', reveal); else reveal();
  global.GMTSpareBoxes = { open: open, load: load, save: save, fromInvoices: fromInvoices, _clean: clean };
})(window);
