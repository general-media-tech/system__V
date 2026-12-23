/* gmt-poextra.js — «➕ استلمت زيادة» بفاتورة الشراء قبل الاستلام (PUR-R14 · المالك seq B1676 + B1680)
 * B1676 حرفياً: «بدنا نعمل هيك اضافات يدويه انا بضيف شو استلمت شو هاي فاتوره كلفتني … ويتقسم بالفاتوره … توسع فيه بشكل كثير كثير كبير»
 * B1680 حرفياً: «وين فيني عدل او ضيف منتجات مع الشحنة او عرف منتجات»
 *
 * بيشتغل جوّا نافذة «تعديل الشحنة» بـpurchase.html (نفس سلّة `cart`) ⇐ ما بيكتب شي بالقاعدة لحاله:
 * المعاينة ⇐ «ضيفها» ⇐ بتنضاف للسلّة ⇐ المالك بيضغط «حفظ» العادي (الكتابة الشرطيّة · سجلّ التعديلات · مزامنة «بالطريق» بالجرد).
 * مصدر القطعة الزيادة:
 *   (أ) inside — كانت جوّا سطر موجود ⇐ كلفة السطر بتنقسم حسب سعر المبيع × الكمّية (المجموع ثابت بالسنت)
 *   (ب) free   — مجّاناً ⇐ كلفة صفر (ملاحظة «هديّة» ⇐ ما بتنعدّ «بند بسعر صفر») والشحن بيضلّ موزّع عالباقي
 *   (ج) paid   — بكلفة إضافية ⇐ سطر جديد + «دفعتها ولا لأ» (MONEY_INPUTS: xr-cost)
 * تراجع: «↩️ تراجع عن آخر زيادة» قبل الحفظ · بعد الحفظ ⇐ تعديل الشحنة متل أيّ سطر.
 * قبل الاستلام بس — بعد الاستلام الزيادة بتصير بتسوية (أداة التسويات). */
(function (g) {
  'use strict';
  var U = [];   /* مكدّس التراجع: { key, cart, cash } */
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var num = function (v) { var n = parseFloat(String(v == null ? '' : v).replace(/[٠-٩]/g, function (d) { return d.charCodeAt(0) - 0x660; })); return isFinite(n) ? n : 0; };
  var r2 = function (n) { return Math.round(n * 100) / 100; }, r4 = function (n) { return Math.round(n * 10000) / 10000; };
  var fmt = function (n) { return '$' + r2(n).toFixed(2); };
  var say = function (m, k) { (g.toast || g.showToast || g.alert)(m, k); };
  function C() { try { return cart; } catch (_) { return null; } }            /* سلّة purchase.html (let عام) */
  function EID() { try { return editId; } catch (_) { return null; } }
  function row() { var id = EID(); if (id == null) return null; try { return (ships || []).find(function (x) { return String(x.id) === String(id); }) || null; } catch (_) { return null; } }
  function key() { return String(EID() == null ? 'new' : EID()); }
  function who() { try { return (g.GMTRole && GMTRole.name && GMTRole.name()) || g._lastUserName || ''; } catch (_) { return ''; } }
  function total(c) { return (c || []).reduce(function (a, x) { return a + num(x.qty) * num(x.unitPrice); }, 0); }
  function saleOf(x) { return num(x.salePrice) || num(x.product && x.product.price); }
  function copyLine(x) { var o = Object.assign({}, x); if (x._raw) o._raw = JSON.parse(JSON.stringify(x._raw)); return o; }

  /* ── الحساب (بلا DOM — بيتجرّب لحاله) ── */
  function plan(cartArr, o) {
    var q = Math.max(1, Math.round(num(o.qty) || 1)), before = total(cartArr), out = { ok: false, q: q, before: before };
    if (!o.product) { out.err = 'اختار المنتج أو عرّف واحد جديد'; return out; }
    if (o.kind === 'inside') {
      var X = cartArr[o.from]; if (!X) { out.err = 'اختار السطر اللي كانت جوّاه'; return out; }
      var sx = num(o.saleFrom) || saleOf(X), sn = num(o.sale), V = num(X.qty) * num(X.unitPrice);
      if (!(V > 0)) { out.err = 'السطر «' + (X.product && X.product.name) + '» كلفته صفر — ما في شي ينقسم'; return out; }
      if (!(sx > 0) || !(sn > 0)) { out.err = 'لازم سعر مبيع للسطر وللقطعة الزيادة حتى تنقسم الكلفة'; return out; }
      var ratio = (q * sn) / (num(X.qty) * sx + q * sn), share = r2(V * ratio);
      out.unit = r4(share / q); out.fromUnit = r4((V - share) / num(X.qty)); out.pct = r2(ratio * 100); out.share = share;
      out.fromName = X.product && X.product.name;
      var e = X._raw && X._raw.eur; if (e && num(e.total) > 0) { out.eurShare = r2(num(e.total) * ratio); out.eurRest = r2(num(e.total) - out.eurShare); out.eurRate = e.rate; }
    } else if (o.kind === 'free') { out.unit = 0;
    } else if (o.kind === 'paid') { out.unit = r4(num(o.costUsd)); if (!(out.unit > 0)) { out.err = 'اكتب كلفة القطعة الزيادة (أو اختار «مجّاناً»)'; return out; }
    } else { out.err = 'اختار من وين إجت القطعة'; return out; }
    out.after = o.kind === 'inside' ? before - V + num(X.qty) * out.fromUnit + q * out.unit : before + q * out.unit;
    out.ok = true; return out;
  }

  function apply(cartArr, o, P) {
    var p = o.product, at = new Date().toISOString(), ex = { kind: o.kind, at: at, by: who() || null, seq: 'B1676' };
    var note = o.kind === 'inside' ? '➕ زيادة — كانت جوّا «' + P.fromName + '» (' + P.pct + '٪ من كلفته حسب سعر المبيع)'
      : o.kind === 'free' ? '➕ زيادة — هديّة مجّاناً ضمن الشحنة (كلفتها صفر)'
      : '➕ زيادة — بكلفة إضافية (' + (o.paid ? 'دفعتها' : 'لسّا ما اندفعت') + ')';
    var L = { product: p, qty: P.q, isNew: !!p._pending, unitPrice: P.unit, origUnitPrice: P.unit, _origUnitPrice: P.unit,
      minPrice: num(p.net_cost), wholePrice: num(p.wholesale_price), salePrice: num(p.price) || num(o.sale), notes: note, _raw: { extra: ex } };
    if (o.kind === 'inside') {
      var X = cartArr[o.from], f = num(X.unitPrice) > 0 ? P.fromUnit / num(X.unitPrice) : 1;
      ex.from = X.product && X.product.id; ex.from_name = P.fromName; ex.pct = P.pct;
      if (X.origUnitPrice != null) X.origUnitPrice = r4(num(X.origUnitPrice) * f);
      if (X._origUnitPrice != null) X._origUnitPrice = r4(num(X._origUnitPrice) * f);
      X.unitPrice = P.fromUnit;
      X.notes = (X.notes ? X.notes + ' · ' : '') + 'طلع منه «' + (p.name || '') + '» ×' + P.q + ' (' + P.pct + '٪ من الكلفة)';
      if (P.eurShare != null) { X._raw = Object.assign({}, X._raw, { eur: Object.assign({}, X._raw.eur, { total: P.eurRest }) }); L._raw.eur = { rate: P.eurRate, total: P.eurShare, pct: P.pct, from_line: ex.from }; }
    }
    if (o.kind === 'paid') ex.paid = !!o.paid;
    cartArr.unshift(L);
    return L;
  }

  /* ── الواجهة ── */
  var S = null;
  function close() { var m = document.querySelector('[data-xr-modal]'); if (m) m.remove(); S = null; }
  function lineOpts(c) { return c.map(function (x, i) { return num(x.unitPrice) > 0 ? '<option value="' + i + '">' + esc((x.product && x.product.name) || '') + ' · ' + x.qty + '× ' + fmt(x.unitPrice) + '</option>' : ''; }).join(''); }
  function paint() {
    var m = document.querySelector('[data-xr-modal]'); if (!m || !S) return;
    var c = C() || [], p = S.product, B = m.querySelector('[data-xr-body]');
    var I = 'width:100%;box-sizing:border-box;border:1.5px solid #e5e7eb;border-radius:10px;padding:8px 10px;font:inherit;font-size:13px;font-weight:700;background:#fff';
    var Lb = 'display:block;font-size:11.5px;font-weight:900;color:#475569;margin:9px 0 4px';
    var kind = function (k, t, d) { return '<label style="display:flex;gap:8px;align-items:flex-start;border:1.5px solid ' + (S.kind === k ? '#0e7490' : '#e5e7eb') + ';background:' + (S.kind === k ? '#ecfeff' : '#fff') + ';border-radius:12px;padding:8px 10px;margin-bottom:6px;cursor:pointer"><input type="radio" name="xr-kind" data-xr-kind="' + k + '"' + (S.kind === k ? ' checked' : '') + ' style="margin-top:3px"><span><b style="font-size:13px">' + t + '</b><br><span style="font-size:11.5px;color:#64748b">' + d + '</span></span></label>'; };
    B.innerHTML =
      '<label style="' + Lb + '">١. شو القطعة الزيادة؟</label>' +
      (p ? '<div style="display:flex;gap:8px;align-items:center;border:1.5px solid #86efac;background:#f0fdf4;border-radius:12px;padding:8px 10px"><b style="flex:1;font-size:13px;word-break:break-word">' + esc(p.name) + (p._pending ? ' <span style="color:#b45309">(جديد — بينحفظ مع الفاتورة)</span>' : '') + '</b><button type="button" data-xr-unpick style="border:0;background:#fff;border-radius:8px;padding:4px 8px;font:inherit;font-size:12px;cursor:pointer">غيّر</button></div>'
        : '<input data-xr-q type="search" value="' + esc(S.q) + '" placeholder="🔍 ابحث بالاسم أو الباركود" style="' + I + '"><div data-xr-sug></div>' +
          '<button type="button" data-xr-newprod style="margin-top:6px;border:1.5px dashed #0e7490;background:#fff;color:#0e7490;border-radius:10px;padding:7px 10px;font:inherit;font-size:12.5px;font-weight:900;cursor:pointer;width:100%">＋ عرّف منتج جديد' + (S.q ? ' «' + esc(S.q) + '»' : '') + '</button>') +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><label style="' + Lb + '">الكمّية<input data-xr-qty type="number" min="1" step="1" value="' + esc(S.qty) + '" style="' + I + '"></label>' +
      '<label style="' + Lb + '">سعر مبيعها $<input data-xr-sale type="number" min="0" step="0.01" value="' + esc(S.sale) + '" style="' + I + '"></label></div>' +
      '<label style="' + Lb + '">٢. من وين إجت؟</label>' +
      kind('inside', '📦 كانت جوّا سطر موجود', 'مثلاً بطارية جوّا علبة الكاميرا ⇐ كلفة السطر بتنقسم بينهن حسب سعر المبيع — مجموع الفاتورة ما بيتغيّر') +
      (S.kind === 'inside' ? '<div style="margin:-2px 0 8px;padding:0 4px"><select data-xr-from style="' + I + '"><option value="">— اختار السطر —</option>' + lineOpts(c) + '</select>' +
        '<label style="' + Lb + '">سعر مبيع السطر $ (للتقسيم)<input data-xr-salefrom type="number" min="0" step="0.01" value="' + esc(S.saleFrom) + '" style="' + I + '"></label></div>' : '') +
      kind('free', '🎁 مجّاناً', 'البائع حطّها هديّة ⇐ كلفتها صفر وكلفة الشحن بتضلّ عالباقي') +
      kind('paid', '💵 بكلفة إضافية', 'دفعت حقّها زيادة ⇐ سطر جديد بكلفته') +
      (S.kind === 'paid' ? '<div style="margin:-2px 0 8px;padding:0 4px;display:grid;grid-template-columns:1fr;gap:6px"><label style="' + Lb + '">كلفة القطعة الوحدة (بعملة الفاتورة)<input type="number" id="xr-cost" data-xr-cost min="0" step="0.01" value="' + esc(S.cost) + '" style="' + I + '"></label>' +
        '<select data-xr-paid style="' + I + '"><option value="0"' + (S.paid ? '' : ' selected') + '>⏳ لسّا ما دفعتها — بتزيد على المتبقّي للمورّد</option><option value="1"' + (S.paid ? ' selected' : '') + '>✅ دفعتها للمورّد — بتنضاف للمدفوع</option></select></div>' : '') +
      '<div data-xr-prev></div>';
    prev();
  }
  function opts() {
    var conv = function (v) { try { return toUSD(num(v)); } catch (_) { return num(v); } };
    return { product: S.product, qty: S.qty, sale: S.sale, kind: S.kind, from: S.from === '' ? -1 : Number(S.from), saleFrom: S.saleFrom, costUsd: conv(S.cost), paid: S.paid };
  }
  function prev() {
    var m = document.querySelector('[data-xr-modal]'); if (!m || !S) return; var el = m.querySelector('[data-xr-prev]'), go = m.querySelector('[data-xr-go]');
    var P = plan(C() || [], opts()); S.P = P;
    if (go) go.disabled = !P.ok;
    el.innerHTML = '<div style="margin-top:10px;border-radius:12px;padding:9px 11px;font-size:12.5px;font-weight:800;line-height:1.7;background:' + (P.ok ? '#f8fafc' : '#fff7ed') + ';border:1.5px solid ' + (P.ok ? '#cbd5e1' : '#fed7aa') + '">' +
      (P.ok ? '<div>👀 <b>المعاينة قبل ما تضيف</b></div>' +
        '<div>القطعة الزيادة: ' + P.q + ' × ' + fmt(P.unit) + ' = <b>' + fmt(P.q * P.unit) + '</b>' + (P.pct != null ? ' (' + P.pct + '٪)' : '') + '</div>' +
        (P.fromName ? '<div>«' + esc(P.fromName) + '»: الوحدة ' + fmt((C()[S.from] || {}).unitPrice) + ' ⇐ <b>' + fmt(P.fromUnit) + '</b></div>' : '') +
        '<div>مجموع الفاتورة: ' + fmt(P.before) + ' ⇐ <b>' + fmt(P.after) + '</b>' + (Math.abs(P.after - P.before) < 0.01 ? ' ✅ ما تغيّر' : '') + '</div>' +
        '<div style="color:#64748b;font-weight:700">بعد «ضيفها» ⇐ لازم تضغط «حفظ» الفاتورة حتى تتثبّت · فيك تتراجع قبل الحفظ</div>'
        : '⚠️ ' + esc(P.err)) + '</div>';
  }
  function suggest(q) {
    var s = String(q || '').trim().toLowerCase(), box = document.querySelector('[data-xr-sug]'); if (!box) return;
    if (s.length < 2) { box.innerHTML = ''; return; }
    var L = []; try { L = g.GMTSuggest && GMTSuggest.search ? GMTSuggest.search(q, prods || [], 8) : (prods || []).filter(function (p) { return p && ((p.name || '').toLowerCase().indexOf(s) >= 0 || String(p.barcode || '').indexOf(s) >= 0 || String(p.alt_names || '').toLowerCase().indexOf(s) >= 0); }).slice(0, 8); } catch (_) {}
    S.sugs = L;
    box.innerHTML = L.map(function (p, k) { return '<button type="button" data-xr-pick="' + k + '" style="display:block;width:100%;text-align:start;border:0;border-bottom:1px solid #f1f5f9;background:#fff;padding:7px 9px;font:inherit;font-size:12.5px;cursor:pointer;word-break:break-word">' + esc(p.name) + ' <span dir="ltr" style="color:#64748b">' + esc(p.barcode || '') + '</span></button>'; }).join('') || '<div style="padding:7px 9px;font-size:12px;color:#64748b">ما لقيت — عرّفه منتج جديد ⬇️</div>';
  }
  function pick(p) { S.product = p; if (!num(S.sale)) S.sale = num(p.price) || ''; paint(); }
  function newProd() {
    if (typeof g.openNpModal !== 'function') { say('نافذة تعريف المنتج مو موجودة هون', 'err'); return; }
    g.__xrNewProdCb = function (p) { g.__xrNewProdCb = null; if (S) pick(p); };
    g.openNpModal(S.q || '');
    var np = document.getElementById('npModal'); if (np) np.style.zIndex = '10060';
  }
  function go() {
    var P = S && S.P; if (!P || !P.ok) return; var c = C(); if (!c) return;
    var o = opts(), cashEl = document.getElementById('in-cash-payment');
    U.push({ key: key(), cart: c.map(copyLine), cash: cashEl ? cashEl.value : null, label: 'زيادة «' + ((o.product && o.product.name) || '') + '»', at: Date.now() });
    apply(c, o, P);
    if (o.kind === 'paid' && cashEl) {
      var add = P.q * P.unit;
      if (o.paid) { if (cashEl.value !== '') cashEl.value = r2(num(cashEl.value) + add); }     /* فاضية = «كلّه مدفوع» أصلاً */
      else if (cashEl.value === '') cashEl.value = r2(P.before);                                /* فاضية كانت تعني كلّه مدفوع ⇐ الزيادة بس بتضلّ عليك */
    }
    try { renderCart(); updateSum(); } catch (_) {}
    close(); undoBtn();
    say('✅ انضافت «' + (o.product.name || '') + '» — اضغط «حفظ» الفاتورة لتتثبّت', 'ok');
  }
  function undo() {
    var u = U.pop(); if (!u || u.key !== key()) { U = []; undoBtn(); return false; }
    var c = C(); c.splice.apply(c, [0, c.length].concat(u.cart));
    var cashEl = document.getElementById('in-cash-payment'); if (cashEl && u.cash != null) cashEl.value = u.cash;
    try { renderCart(); updateSum(); } catch (_) {}
    undoBtn(); say('↩️ رجعت الفاتورة متل ما كانت قبل آخر زيادة', 'ok'); return true;
  }
  function undoBtn() {
    var b = document.querySelector('[data-xr-undo]'); if (!b) return;
    U = U.filter(function (u) { return u.key === key(); });
    b.style.display = U.length ? '' : 'none';
  }
  function open() {
    var r = row();
    if (r && r.status === 'arrived') { say('الفاتورة انستلمت — الزيادة بعد الاستلام بتنعمل بتسوية (أداة التسويات)', 'err'); return; }
    if (!C()) return; close();
    S = { product: null, q: '', qty: 1, sale: '', kind: 'inside', from: '', saleFrom: '', cost: '', paid: false, sugs: [] };
    var m = document.createElement('div');
    m.setAttribute('data-xr-modal', ''); m.setAttribute('data-gmt-modal', '');
    GMTUI.cover(m,'z-index:10050;background:rgba(15,23,42,.55);display:flex;align-items:flex-end;justify-content:center');
    m.innerHTML = '<div dir="rtl" style="background:#fff;width:100%;max-width:520px;max-height:92vh;overflow:auto;border-radius:18px 18px 0 0;padding:14px 16px 16px;box-sizing:border-box;font-family:inherit">' +
      '<div style="display:flex;align-items:center;gap:8px;margin-bottom:4px"><b style="flex:1;font-size:15px">➕ استلمت زيادة بالفاتورة</b><button type="button" data-xr-close style="border:0;background:#f1f5f9;border-radius:10px;padding:6px 12px;font:inherit;font-weight:900;cursor:pointer">رجوع</button></div>' +
      '<div style="font-size:11.5px;color:#64748b;font-weight:700">قطعة إجت مع الشحنة وما كانت بالفاتورة — قبل الاستلام بس</div>' +
      '<div data-xr-body></div>' +
      '<button type="button" data-xr-go style="margin-top:10px;width:100%;border:0;background:#0e7490;color:#fff;border-radius:12px;padding:11px;font:inherit;font-size:14px;font-weight:900;cursor:pointer">✅ ضيفها للفاتورة</button></div>';
    document.body.appendChild(m);
    m.addEventListener('click', function (e) {
      var t = e.target;
      if (t === m || t.closest('[data-xr-close]')) return close();
      if (t.closest('[data-xr-go]')) return go();
      if (t.closest('[data-xr-newprod]')) return newProd();
      if (t.closest('[data-xr-unpick]')) { S.product = null; return paint(); }
      var pk = t.closest('[data-xr-pick]'); if (pk) return pick(S.sugs[Number(pk.getAttribute('data-xr-pick'))]);
      var k = t.closest('[data-xr-kind]'); if (k) { S.kind = k.getAttribute('data-xr-kind'); return paint(); }
    });
    m.addEventListener('input', function (e) {
      var t = e.target;
      if (t.matches('[data-xr-q]')) { S.q = t.value; return suggest(t.value); }
      if (t.matches('[data-xr-qty]')) S.qty = t.value; else if (t.matches('[data-xr-sale]')) S.sale = t.value;
      else if (t.matches('[data-xr-salefrom]')) S.saleFrom = t.value; else if (t.matches('[data-xr-cost]')) S.cost = t.value;
      else return; prev();
    });
    m.addEventListener('change', function (e) {
      var t = e.target;
      if (t.matches('[data-xr-from]')) { S.from = t.value; var X = (C() || [])[Number(t.value)]; S.saleFrom = X ? (saleOf(X) || '') : ''; return paint(); }
      if (t.matches('[data-xr-paid]')) { S.paid = t.value === '1'; prev(); }
    });
    paint();
    var q = m.querySelector('[data-xr-q]'); if (q) setTimeout(function () { try { q.focus(); } catch (_) {} }, 60);
  }

  g.GMTPoExtra = { open: open, undo: undo, refresh: undoBtn, plan: plan, apply: apply };
  /* (SH-D05d) نفس المخزن (مكدّس الذاكرة المربوط بالفاتورة المفتوحة) عبر المكوّن الموحّد — المحوّل بس بيوحّد القائمة/المصفوفة، والتنفيذ هو `undo` نفسه */
  function attachCore() {
    try {
      if (g.GMTUndoCore && g.GMTUndoCore.attach) g.GMTUndoCore.attach('poextra', {
        undo: async function () { return undo() ? { ok: true, msg: '↩️ رجعت الفاتورة' } : { ok: false, msg: 'لا زيادة للتراجع عنها' }; },
        redo: async function () { return { ok: false, msg: 'ما في إعادة للزيادة — ضيفها من جديد' }; },
        list: function () { return { undo: U.filter(function (u) { return u.key === key(); }).slice().reverse().map(function (u) { return { label: u.label || 'زيادة', at: u.at, risky: false }; }), redo: [] }; }
      });
    } catch (_) {}
  }
  if (g.GMTUndoCore) attachCore(); else if (typeof document !== 'undefined') document.addEventListener('DOMContentLoaded', attachCore);
})(window);
