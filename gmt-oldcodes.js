/* ═══ gmt-oldcodes.js — الملصق القديم بيشتغل متل الجديد (المالك A1948 · INV-F48) ═══
   منتج اندمج أو تغيّر باركوده ⇒ باركوده القديم بيضلّ يفتح نفس المنتج بكلّ مكان بينمسح أو بينكتب فيه.
   التخزين: gmt_settings مفتاح لكلّ باركود «bcalias:<القديم>» = معرّف المنتج (الباركود الحاليّ بينقرا من المنتج نفسه، فما بيتقادم).
   باركود قديم صار على منتج حيّ ⇒ الحيّ أولى وبينلغى الربط لحاله.
   GMTOldCodes.to(code) ⇒ الباركود الحاليّ (أو الرمز نفسه إذا مو قديم) · add(old, pid, {from}) ⇒ ربط جديد. */
(function (g) {
  'use strict';
  if (g.GMTOldCodes) return;
  var doc = g.document, LS = 'gmt_oldcodes_v1', PRE = 'bcalias:', M = Object.create(null);
  function db() { var D = g.GMT_DB && g.GMT_DB.MAIN; return D && D.url ? D : null; }
  function norm(c) { return String(c == null ? '' : c).replace(/[٠-٩]/g, function (d) { return d.charCodeAt(0) - 0x660; }).trim(); }
  function set(o) { var n = Object.create(null); Object.keys(o || {}).forEach(function (k) { if (o[k] && o[k] !== k) n[k] = String(o[k]); }); M = n; }
  try { set(JSON.parse(localStorage.getItem(LS) || '{}')); } catch (_) {}
  function to(c) { var k = norm(c); return M[k] || c; }

  async function rest(m, path, body, prefer) {
    var D = db(); if (!D) throw new Error('لا اتصال');
    var h = { apikey: D.key, Authorization: 'Bearer ' + D.key }; if (body) h['Content-Type'] = 'application/json'; if (prefer) h.Prefer = prefer;
    var r = await fetch(D.url + '/rest/v1/' + path, { method: m, headers: h, body: body ? JSON.stringify(body) : undefined });
    if (!r.ok) throw new Error('HTTP ' + r.status); return m === 'GET' ? r.json() : null;
  }
  async function load() {
    var rows = await rest('GET', 'gmt_settings?key=like.' + encodeURIComponent(PRE + '*') + '&select=key,value&limit=1000');
    rows = (Array.isArray(rows) ? rows : []).filter(function (r) { return r && String(r.key).indexOf(PRE) === 0 && r.value; });
    var cur = {}, live = {}, out = {}, N = 80, i, ids = rows.map(function (r) { return String(r.value).replace(/"/g, ''); }).filter(function (x, n, a) { return a.indexOf(x) === n; }), old = rows.map(function (r) { return String(r.key).slice(PRE.length); });
    for (i = 0; i < ids.length; i += N) (await rest('GET', 'products?id=in.(' + ids.slice(i, i + N).map(encodeURIComponent).join(',') + ')&select=id,barcode')).forEach(function (p) { if (p.barcode) cur[String(p.id)] = norm(p.barcode); });
    for (i = 0; i < old.length; i += N) (await rest('GET', 'products?barcode=in.(' + old.slice(i, i + N).map(encodeURIComponent).join(',') + ')&select=id,barcode')).forEach(function (p) { live[norm(p.barcode)] = 1; });
    rows.forEach(function (r, n) { var b = cur[String(r.value).replace(/"/g, '')]; if (b && !live[old[n]]) out[old[n]] = b; });
    set(out); try { localStorage.setItem(LS, JSON.stringify(out)); } catch (_) {}
    return Object.keys(out).length;
  }
  /* ربط جديد (دمج منتجين · تغيير باركود) — from = معرّف المنتج المحذوف: روابطه القديمة بتنتقل للباقي */
  async function add(old, pid, o) {
    old = norm(old); if (!pid) return false;
    if (o && o.from) await rest('PATCH', 'gmt_settings?key=like.' + encodeURIComponent(PRE + '*') + '&value=eq.' + encodeURIComponent(o.from), { value: String(pid) }, 'return=minimal');
    if (old) await rest('POST', 'gmt_settings?on_conflict=key', [{ key: PRE + old, value: String(pid), updated_at: new Date().toISOString() }], 'resolution=merge-duplicates,return=minimal');
    try { await load(); } catch (_) {} return true;
  }

  /* السكانر المربوط بيكتب بالخانة متل الكيبورد: لمّا تكتمل بباركود قديم بتنقلب للحاليّ قبل ما يشوفها البحث.
     خانات تعديل الباركود نفسه وكلمات السرّ والنصّ الطويل ما بتنلمس. */
  function box(e) { var t = e.target; return t && t.tagName === 'INPUT' && /^(text|search|tel|number|)$/i.test(t.getAttribute('type') || '') && t.id !== 'f-barcode' && !/^(barcode|maker_barcode)$/.test(t.getAttribute('data-f') || '') ? t : null; }
  function swap(t) { var k = norm(t.value), n = M[k]; if (!n) return false; t.value = n; return true; }
  if (doc) {
    g.addEventListener('input', function (e) { var t = box(e); if (t) swap(t); }, true);
    g.addEventListener('keydown', function (e) { if (e.key !== 'Enter') return; var t = box(e); if (t && swap(t)) t.dispatchEvent(new Event('input', { bubbles: true })); }, true);
  }
  var api = g.GMTOldCodes = { to: to, add: add, load: load, count: function () { return Object.keys(M).length; }, ready: null };
  function boot() { api.ready = load().catch(function () { return -1; }); }
  if (doc && doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', boot); else boot();
}(typeof window !== 'undefined' ? window : this));
