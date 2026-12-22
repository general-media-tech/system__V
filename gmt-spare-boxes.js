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
  /* المشتريات عندها sb (بترجّع الصفوف أو بترمي) · الجرد عنده sbFetch (بيرجّع {data,error}) */
  function api() {
    if (typeof global.sb === 'function') return global.sb;
    if (typeof global.sbFetch !== 'function') return null;
    return async function (m, p, b, h) { var r = await global.sbFetch(m, p, b || null, h || null); if (r && r.error) throw new Error(r.error.message || r.error); return r && r.data; };
  }
  function idOf(n) { for (var h = 0, i = 0; i < n.length; i++) h = (h * 31 + n.charCodeAt(i)) | 0; return 'n' + (h >>> 0).toString(36); }   /* بند قديم بلا معرّف ⇐ معرّف ثابت من اسمه */
  function clean(a) {
    return (Array.isArray(a) ? a : []).map(function (x) {
      return x && typeof x === 'object' ? { id: String(x.id || idOf(String(x.name || ''))), name: String(x.name || '').trim().slice(0, 80), qty: Math.max(0, Math.floor(Number(x.qty) || 0)), place: String(x.place || '').trim().slice(0, 60), note: String(x.note || '').trim().slice(0, 160), at: x.at || '', src: String(x.src || '').slice(0, 120), by: x.by || '' } : null;
    }).filter(function (x) { return x && x.name; });
  }
  /* القراءة الفاشلة بترمي خطأ (كانت ترجّع قائمة فاضية ⇐ أوّل حفظ بعدها بيمسح المسجّل كلّه) */
  async function load() {
    var s = api(); if (!s) throw new Error('الاتصال غير جاهز');
    var r = await s('GET', '/rest/v1/gmt_settings?key=eq.' + KEY + '&select=value'); if (!Array.isArray(r)) throw new Error('ما وصلت القائمة');
    var v = r[0] && r[0].value; if (!v) return []; if (typeof v === 'string') v = JSON.parse(v);
    if (!Array.isArray(v)) throw new Error('القائمة المحفوظة مو مقروءة'); return clean(v);
  }
  async function save(list) {
    var s = api(); if (!s) throw new Error('الاتصال غير جاهز');
    await s('POST', '/rest/v1/gmt_settings?on_conflict=key', { key: KEY, value: JSON.stringify(clean(list)) }, { Prefer: 'resolution=merge-duplicates,return=minimal' });
  }
  /* كلّ تعديل: اقرأ الأحدث ⇐ طبّق التغيير ⇐ احفظ — بالدور، فجهاز تاني أو ضغطات سريعة ما بيمسحوا بعض */
  var Q = Promise.resolve();
  function mutate(fn) { var p = Q.then(async function () { var l = await load(); l = fn(l) || l; await save(l); return l; }); Q = p.catch(function () {}); return p; }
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
      '<button data-sb-qty="' + eh(b.id) + '" title="اكتب العدد" style="min-width:34px;height:30px;padding:0 6px;border-radius:10px;border:1.5px dashed #fca5a5;background:#fff;text-align:center;font-size:16px;font-weight:900;color:#D5001C">' + b.qty + '</button>' +
      '<button data-sb-inc="' + eh(b.id) + '" style="width:30px;height:30px;border-radius:10px;border:1.5px solid #cbd5e1;font-weight:900;background:#fff" aria-label="زِد">+</button>' +
      '<button data-sb-edit="' + eh(b.id) + '" style="height:30px;padding:0 8px;border-radius:10px;border:1.5px solid #cbd5e1;font-size:11px;font-weight:800;background:#fff">✏️</button>' +
      '<button data-sb-del="' + eh(b.id) + '" style="height:30px;padding:0 8px;border-radius:10px;border:1.5px solid #fecaca;font-size:11px;font-weight:800;background:#fff;color:#b91c1c">🗑️</button></div></div>';
  }
  async function open() {
    if (!isAdmin()) { toast('للأدمن بس', 'err'); return; }
    var old = doc.getElementById('gmt-spare-boxes'); if (old) old.remove();
    var list; try { list = await load(); } catch (e) { toast('ما قدرت أقرا الكراتين — تأكّد من النت وجرّب مرّة تانية', 'err'); return; }
    var w = doc.createElement('div'); w.id = 'gmt-spare-boxes'; w.setAttribute('data-gmt-modal', '');
    w.style.cssText = 'position:fixed;inset:0;z-index:9500;background:rgba(0,0,0,.6);display:flex;align-items:flex-end;justify-content:center;padding:12px';
    w.onclick = function (e) { if (e.target === w) w.remove(); };
    function paint() {
      var tot = list.reduce(function (a, b) { return a + b.qty; }, 0), noPlace = list.filter(function (b) { return !b.place; }).length;
      w.innerHTML = '<div role="dialog" aria-label="مخزون الكراتين الاحتياطي" style="background:#fff;border-radius:20px;width:100%;max-width:460px;max-height:90vh;display:flex;flex-direction:column;overflow:hidden">' +
        '<div style="padding:14px 16px;border-bottom:1px solid #f1f5f9;display:flex;justify-content:space-between;align-items:center"><div><div style="font-size:14px;font-weight:900">📦 مخزون الكراتين الاحتياطي</div><div style="font-size:10.5px;color:#64748b;font-weight:700;margin-top:2px">للأدمن فقط · ' + list.length + ' نوع · ' + tot + ' كرتونة' + (noPlace ? ' · ⚠️ ' + noPlace + ' بلا مكان' : '') + '</div></div><button data-sb-close style="width:32px;height:32px;border-radius:10px;background:#f1f5f9;font-weight:900">✕</button></div>' +
        '<div style="padding:12px;overflow:auto;flex:1;background:#f8fafc">' + (list.length ? list.map(row).join('') : '<p data-sb-empty style="text-align:center;color:#64748b;font-size:12px;font-weight:700;padding:18px">ما في كراتين مسجَّلة — أضف أو استورد من فواتير الشراء</p>') + '</div>' +
        '<div style="padding:10px 12px;border-top:1px solid #f1f5f9;display:grid;grid-template-columns:1fr 1fr;gap:8px"><button data-sb-add style="background:#D5001C;color:#fff;border-radius:12px;padding:11px;font-size:12.5px;font-weight:900">➕ إضافة كرتونة</button><button data-sb-imp style="background:#f1f5f9;border-radius:12px;padding:11px;font-size:12.5px;font-weight:900">⬇️ استورد من الفواتير</button></div></div>';
      doc.body.contains(w) || doc.body.appendChild(w);
    }
    async function commit(fn, msg) { try { list = await mutate(fn); if (msg) toast(msg, 'ok'); } catch (e) { toast('ما انحفظ: ' + (e && e.message || e), 'err'); } paint(); }
    function on(id, f) { return function (l) { var x = l.filter(function (y) { return y.id === id; })[0]; if (!x) throw new Error('هالكرتونة انحذفت من جهاز تاني'); f(x); x.at = new Date().toISOString(); x.by = who(); }; }
    function qtyOf(v) { v = String(v).replace(/[٠-٩]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(c); }).trim(); return /^\d{1,6}$/.test(v) ? Number(v) : null; }
    function A() { try { return typeof GMTAsk !== 'undefined' ? GMTAsk : global.GMTAsk; } catch (_) { return global.GMTAsk; } }
    function ask(label, def) { var a = A(); return a && a.prompt ? a.prompt(label, def || '') : Promise.resolve(global.prompt(label, def || '')); }
    function conf(msg) { var a = A(); return a && a.confirm ? a.confirm(msg) : Promise.resolve(true); }
    function ev(e) {
      var t = e.target.closest('button'); if (!t) return;
      var id = ['sbInc', 'sbDec', 'sbEdit', 'sbDel', 'sbQty'].map(function (k) { return t.dataset[k]; }).filter(Boolean)[0];
      var b = list.filter(function (x) { return x.id === id; })[0];
      if (t.hasAttribute('data-sb-close')) { w.remove(); return; }
      if (t.hasAttribute('data-sb-inc') && b) { commit(on(id, function (x) { x.qty++; })); return; }
      if (t.hasAttribute('data-sb-dec') && b) { commit(on(id, function (x) { x.qty = Math.max(0, x.qty - 1); })); return; }
      if (t.hasAttribute('data-sb-qty') && b) { (async function () { var a = await ask('العدد الموجود من «' + b.name + '»:', String(b.qty)); if (a == null) return; var q = qtyOf(a); if (q == null) { toast('اكتب العدد رقماً صحيحاً', 'err'); return; } commit(on(t.dataset.sbQty, function (x) { x.qty = q; }), 'العدد صار ' + q); })(); return; }
      if (t.hasAttribute('data-sb-del') && b) { conf('تحذف «' + b.name + '» ×' + b.qty + ' من المخزون الاحتياطي؟').then(function (y) { if (y) commit(function (l) { return l.filter(function (x) { return x.id !== id; }); }, 'انحذف'); }); return; }
      if (t.hasAttribute('data-sb-edit') && b) { (async function () { var p = await ask('مكان تخزينها (مستودع/رفّ):', b.place); if (p == null) return; var n = await ask('ملاحظة (اختياري):', b.note); commit(on(id, function (x) { x.place = String(p).trim(); if (n != null) x.note = String(n).trim(); }), 'تحدّث'); })(); return; }
      if (t.hasAttribute('data-sb-add')) { (async function () {
        var n = await ask('اسم الكرتونة (مثلاً: كرتونة Canon 700D):', ''); if (!n || !String(n).trim()) return; n = String(n).trim();
        var a = await ask('العدد:', '1'); if (a == null) return; var q = qtyOf(a); if (q == null) { toast('اكتب العدد رقماً صحيحاً', 'err'); return; }
        var p = await ask('مكان تخزينها (مستودع/رفّ):', '');
        commit(function (l) { if (l.some(function (x) { return x.name === n; })) throw new Error('«' + n + '» مسجّلة من قبل — عدّل عددها'); l.push({ id: 'b' + Date.now().toString(36), name: n, qty: q, place: String(p || '').trim(), note: '', at: new Date().toISOString(), by: who() }); }, 'انضافت'); })(); return; }
      if (t.hasAttribute('data-sb-imp')) { (async function () {
        var sug = (await fromInvoices()).filter(function (s) { return !list.some(function (x) { return x.name === s.name; }); }); if (!sug.length) { toast('ما في كراتين جديدة بالفواتير', 'ok'); return; }
        var y = await conf('بنضيف ' + sug.length + ' نوع من الفواتير:\n• ' + sug.map(function (s) { return s.name + ' ×' + s.qty; }).join('\n• ') + '\n\n(بتحدّد المكان بعدين)'); if (!y) return;
        commit(function (l) { sug.forEach(function (s) { if (!l.some(function (x) { return x.name === s.name; })) l.push({ id: 'b' + Math.random().toString(36).slice(2, 8), name: s.name, qty: s.qty, place: '', note: s.note, at: new Date().toISOString(), by: who() }); }); }, 'انضافت ' + sug.length); })(); }
    }
    w.addEventListener('click', ev); paint();
  }
  /* زرّ الصفحة مخفيّ افتراضياً ويظهر للأدمن فقط */
  function reveal() { var n = 0, iv = setInterval(function () { var bs = doc.querySelectorAll('#btn-po-boxes,[data-boxes-btn]'); if (bs.length && isAdmin()) { bs.forEach(function (b) { b.style.display = ''; }); clearInterval(iv); } if (++n > 40) clearInterval(iv); }, 500); }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', reveal); else reveal();
  global.GMTSpareBoxes = { open: open, load: load, save: save, fromInvoices: fromInvoices, _clean: clean };
})(window);
