/* ═══ GMTWarrantyAuto — كفالة تلقائية عند البيع (INV-F41c · المالك seq 2173/2265) ═══
   بعد نجاح حفظ الفاتورة: كلّ كاميرا/عدسة مسجَّل رقمها (IMEI/سيريال) ⇒ كفالة باسم الزبون ورقم القطعة ورقم الفاتورة.
   • كاميرات وعدسات فقط (قرار ق١٤) — من صنف المنتج نفسه، لا من كلمة «كاميرا» داخل اسم صنف الإكسسوارات.
   • نفس نتيجة الإنشاء اليدوي: ٣ أشهر · standard · «غير مفعَّلة» (التفعيل يبقى للزبون). لا تصميم ولا طباعة هنا.
   • كفالة واحدة لكلّ رقم بالفاتورة (إعادة المحاولة لا تكرّر) · لا توقف البيع ولا تؤخّره إن فشلت: تُقال بشاشة النجاح. */
(function (global) {
  'use strict';
  if (global.GMTWarrantyAuto) return;
  var doc = global.document, TERM_MONTHS = 3, BTN = 'border:0;border-radius:9px;padding:9px 12px;font:inherit;font-size:12.5px;font-weight:800;cursor:pointer;text-decoration:none;min-height:40px;display:inline-flex;align-items:center;';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  /* الجذر أوّل الصنف: «الكاميرات › …» · «العدسات › …» — و«إكسسوارات الكاميرا» لا تُكفَل */
  function eligible(p) {
    p = p || {}; var c = String(p.category || p.category_name || '').trim(), g = String(p.group_name || '').trim(), re = /^(ال)?(كاميرات|عدسات)(\s|$|›)/;
    return re.test(c || g);
  }
  function condition(p) { var t = [p.category, p.group_name, p.name].join(' '); return /[اأ]وبن\s*بوكس|open\s*box/i.test(t) ? 'Open box' : /كاميرات (كانون )?جديد/.test(t) ? 'New' : null; }
  function addMonths(iso, n) { var a = String(iso).slice(0, 10).split('-').map(Number), d = new Date(Date.UTC(a[0], a[1] - 1 + n, 1)), last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate(); d.setUTCDate(Math.min(a[2], last)); return d.toISOString().slice(0, 10); }
  function shortId() { var ch = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789', b = new Uint32Array(6), r = ''; global.crypto.getRandomValues(b); for (var i = 0; i < 6; i++) r += ch[b[i] % 36]; return r; }
  function linkOf(id) { var u = new URL('guarantee.html', global.location.href); u.search = ''; u.hash = ''; return u.href + '?w=' + id; }
  /* القطع المستحقّة من بنود البيع + عدد القطع المستحقّة بلا رقم */
  function plan(items) {
    var out = [], noCode = 0, seen = {};
    (items || []).forEach(function (i) {
      if (!i || !i.prod || !eligible(i.prod)) return;
      var codes = (i.serials || []).map(function (s) { return String(s && s.code || s || '').trim(); }).filter(function (c) { var k = c.toUpperCase(); if (!c || seen[k]) return false; seen[k] = 1; return true; });
      codes.forEach(function (c) { out.push({ code: c, prod: i.prod }); }); noCode += Math.max(0, (Number(i.qty) || 0) - codes.length);
    });
    return { pieces: out, noCode: noCode };
  }
  function call(url, opt) { var ac = new AbortController(), t = setTimeout(function () { ac.abort(); }, 9000); return fetch(url, Object.assign({ signal: ac.signal }, opt)).finally(function () { clearTimeout(t); }); }
  async function one(W, h, sale, pc) {
    var base = W.url + '/rest/v1/warranties';
    var g = await call(base + '?serial_no=eq.' + encodeURIComponent(pc.code) + '&invoice_no=eq.' + encodeURIComponent(sale.inv) + '&status=neq.cancelled&select=short_id&limit=1', { headers: h });
    if (!g.ok) throw new Error('HTTP ' + g.status);
    var ex = (await g.json())[0]; if (ex) return { id: ex.short_id, existed: true };
    var row = { customer_name: sale.customer, product_name: pc.prod.name, serial_no: pc.code, invoice_no: String(sale.inv), product_condition: condition(pc.prod), purchase_date: sale.date, expiry_date: addMonths(sale.date, TERM_MONTHS),
      warranty_type: 'standard', phone_no: sale.phone || null, status: 'active', activation_status: 'not_activated' };
    if (sale.by) row.created_by = sale.by;
    for (var k = 0; k < 3; k++) {
      row.short_id = shortId();
      var r = await call(base, { method: 'POST', headers: Object.assign({}, h, { 'Content-Type': 'application/json', Prefer: 'return=minimal' }), body: JSON.stringify(row) });
      if (r.ok) return { id: row.short_id };
      var t = await r.text(); if (!(r.status === 409 && /short_id/.test(t))) throw new Error('HTTP ' + r.status);
    }
    throw new Error('تعذّر توليد رقم كفالة');
  }
  /* sale = { inv, customer, phone, date, by, items:[{prod,qty,serials}] } */
  async function run(sale) {
    var p = plan(sale.items), res = { inv: String(sale.inv || ''), customer: String(sale.customer || '').trim(), created: [], failed: [], noCode: p.noCode, noName: false };
    if (!p.pieces.length) return res;
    if (!res.customer) { res.noName = true; return res; }
    var W = global.GMT_DB && GMT_DB.WARRANTY; if (!res.inv || !W || !W.url || !W.key) { res.failed = p.pieces.map(function (x) { return { code: x.code, name: x.prod.name }; }); return res; }
    var h = { apikey: W.key, Authorization: 'Bearer ' + W.key }, s = Object.assign({}, sale, { customer: res.customer });
    for (var i = 0; i < p.pieces.length; i++) {
      var pc = p.pieces[i];
      try {
        var w = await one(W, h, s, pc); res.created.push({ id: w.id, code: pc.code, name: pc.prod.name, link: linkOf(w.id), existed: !!w.existed });
        if (w.existed) continue;
        try { if (global.GMTOpLog && GMTOpLog.log) GMTOpLog.log({ entity: 'warranties', action: 'create:warranties', entityId: w.id, entityName: pc.prod.name + ' — ' + s.customer, field: 'إصدار كفالة تلقائي', newValue: 'فاتورة ' + s.inv }); } catch (_) {}
        var M = GMT_DB.MAIN; if (M && M.url) call(M.url + '/rest/v1/rpc/gmt_serial_warranty_event', { method: 'POST', headers: Object.assign({}, GMT_DB.headers(M), { 'Content-Type': 'application/json' }), body: JSON.stringify({ p_code: pc.code, p_ref: w.id }) }).catch(function () {});
      } catch (e) { res.failed.push({ code: pc.code, name: pc.prod.name, why: e && e.message || String(e) }); }
    }
    return res;
  }
  function sticker(link, name) {
    var go = function () { GMTSticker.open({ link: link, name: name }); };
    if (global.GMTSticker) return go();
    var s = doc.createElement('script'); s.src = 'gmt-sticker.js?v=20261215b528'; s.onload = go; s.onerror = function () { if (global.showToast) showToast('تعذّر فتح ملصق الكفالة — تأكّد من الإنترنت', 'err'); }; doc.head.appendChild(s);
  }
  /* بطاقة شاشة النجاح · زرّ «إنشاء كفالة» اليدوي يختفي فقط إذا انعملت كفالة كلّ القطع المستحقّة */
  function paint(el, res, manual) {
    if (manual) manual.style.display = res && res.created.length && !res.failed.length && !res.noCode ? 'none' : '';
    if (!el) return; if (!res || !(res.created.length || res.failed.length || res.noName)) { el.style.display = 'none'; el.innerHTML = ''; return; }
    el.style.display = 'block';
    el.innerHTML = '<div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:12px;text-align:right;font-weight:700">' +
      (res.created.length ? '<div style="font-weight:900;margin-bottom:6px">🛡️ ' + (res.created.length === 1 ? 'انعملت الكفالة' : 'انعملت ' + res.created.length + ' كفالات') + ' — الزبون بيفعّلها من الرابط</div>' : '') +
      res.created.map(function (w, i) { return '<div data-war="' + esc(w.id) + '" style="border-top:1px solid #e2e8f0;padding:8px 0"><div style="font-size:13px;overflow-wrap:anywhere">' + esc(w.name) + '</div><div dir="ltr" style="font-size:12px;color:#64748b;text-align:right">' + esc(w.code) + '</div><div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px"><a href="' + esc(w.link) + '" target="_blank" rel="noopener" style="' + BTN + 'background:#0f1219;color:#fff">افتح الكفالة</a><button type="button" data-wst="' + i + '" style="' + BTN + 'background:#e2e8f0;color:#0f1219">🏷️ الملصق</button></div></div>'; }).join('') +
      (res.failed.length ? '<div style="color:#b91c1c;font-size:12.5px;margin-top:6px">⚠️ ما انعملت كفالة: ' + res.failed.map(function (f) { return esc(f.name); }).join('، ') + ' — البيع محفوظ، اعملها من الزر تحت.</div>' : '') +
      (res.noName ? '<div style="color:#92400e;font-size:12.5px">🛡️ ما انعملت كفالة لأن الفاتورة بلا اسم زبون — اعملها من الزر تحت.</div>' : '') + '</div>';
    el.querySelectorAll('[data-wst]').forEach(function (b) { b.onclick = function () { sticker(res.created[+b.getAttribute('data-wst')].link, res.customer); }; });
  }
  global.GMTWarrantyAuto = { eligible: eligible, plan: plan, run: run, paint: paint, addMonths: addMonths };
})(window);
