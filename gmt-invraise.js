/* (LNS-F55 م٢ · المالك seq 2682 «يغير سعر للاعلى وليس للاوطى … فورا يتسجل في النقطة» · موافقة 2727) رفع سعر قطعة بفاتورة محفوظة.
   الكتابة كلّها بدالّة وحدة بالقاعدة (gmt_invoice_raise): البند + الفاتورة سوا أو ولا شي. الصندوق تراكمي ⇐ المقبوض بيبيّن فيه لحاله، بلا حركة زيادة. */
(function (g) {
  'use strict';
  if (g.GMTInvRaise) return;
  var doc = g.document;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function n2(v) { return Math.round((Number(v) || 0) * 100) / 100; }
  function usd(v) { return '$' + n2(v).toFixed(2); }
  function price(i) { return n2(i.unit_price); }
  function uid() { try { return g.crypto.randomUUID(); } catch (_) { return 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 12); } }
  /* ليش ما بيترفع؟ نصّ، أو '' إذا بيمشي. القاعدة بترجع تفحص كلّ شي */
  function why(inv) {
    if (!inv || Number(inv.total) <= 0 || inv.is_refund || inv.original_invoice_id || /مرتجع/.test(inv.sale_type || '')) return 'مرتجع';
    if (inv.order_id || inv.order_serial) return 'أوردر';
    if (String(inv.customer_name || '').indexOf('[تدريب]') === 0) return 'تدريب';
    return '';
  }
  function mount(box, inv, items, o) {
    if (!box) return; box.innerHTML = ''; items = (items || []).filter(function (i) { return Number(i.qty) > 0 && price(i) > 0; });
    if (why(inv) || !items.length) return;
    var b = doc.createElement('button'); b.type = 'button'; b.className = 'u-btn'; b.setAttribute('data-inv-raise', ''); b.style.cssText = 'width:100%;min-height:44px;margin-bottom:12px'; b.textContent = 'ارفع سعر قطعة';
    b.onclick = function () { open(inv, items, o); }; box.appendChild(b);
  }
  function open(inv, items, o) {
    var ov = doc.createElement('div'), op = uid(), sel = items.length === 1 ? items[0] : null, pay = '', busy = false;
    ov.dir = 'rtl'; ov.id = 'gmt-invraise';
    g.GMTUI.cover(ov, 'z-index:10060;background:rgba(15,23,42,.55);display:flex;align-items:flex-start;justify-content:center;padding:12px;overflow:auto;box-sizing:border-box');
    function lbl(t) { return '<div style="font-weight:800;font-size:14px;margin:14px 0 6px">' + t + '</div>'; }
    function opt(a, k, t, on) { return '<button type="button" ' + a + '="' + esc(k) + '" aria-pressed="' + !!on + '" style="display:flex;justify-content:space-between;gap:8px;align-items:center;width:100%;min-height:46px;text-align:right;font:inherit;font-size:14px;font-weight:700;padding:9px 12px;margin-bottom:6px;border-radius:10px;cursor:pointer;color:#0f172a;background:' + (on ? '#eef2ff' : '#fff') + ';border:2px solid ' + (on ? '#1d4ed8' : '#d7dce3') + '">' + t + '</button>'; }
    ov.innerHTML = '<div role="dialog" aria-label="ارفع سعر قطعة" style="background:#fff;border-radius:16px;padding:16px;max-width:440px;width:100%;box-sizing:border-box;font-family:inherit;color:#0f172a;margin:auto">' +
      '<div style="display:flex;justify-content:space-between;align-items:center"><b style="font-size:17px">ارفع سعر قطعة — فاتورة ' + esc(inv.inv_number || '') + '</b><button type="button" data-gmt-close class="u-btn" aria-label="إغلاق" style="min-width:44px;min-height:44px">✕</button></div>' +
      (items.length > 1 ? lbl('أيّ قطعة؟') : '') + '<div data-r-items></div>' +
      lbl('السعر الجديد للقطعة ($)') + '<input id="inv-raise-price" type="number" inputmode="decimal" step="0.01" min="0" class="u-field" style="width:100%;box-sizing:border-box;font-size:18px;min-height:48px" autocomplete="off">' +
      '<div data-r-diff style="min-height:24px;font-size:14px;font-weight:800;padding-top:6px"></div>' +
      lbl('قبضت الفرق؟') + '<div data-r-pay></div>' +
      lbl('ليش تغيّر السعر؟') + '<input data-r-why type="text" maxlength="200" class="u-field" placeholder="متلاً: زاد معها بطارية" style="width:100%;box-sizing:border-box;font-size:16px;min-height:46px">' +
      '<div data-r-err role="alert" style="color:#b91c1c;font-size:13px;font-weight:700;min-height:22px;padding:8px 2px 4px"></div>' +
      '<button type="button" data-r-ok class="u-btn u-btn--primary" style="width:100%;min-height:48px">احفظ السعر الجديد</button></div>';
    var q = function (s) { return ov.querySelector(s); }, inp = q('#inv-raise-price'), err = q('[data-r-err]'), ok = q('[data-r-ok]');
    function val() { return n2(String(inp.value).replace(',', '.')); }
    function bad() {
      if (!sel) return 'اختار القطعة'; if (!inp.value) return 'اكتب السعر الجديد';
      if (!(val() > price(sel))) return 'لازم يكون أعلى من ' + usd(price(sel)) + '. النقصان بيصير بمرتجع.';
      if (!pay) return 'قلّنا إذا قبضت الفرق'; if (!q('[data-r-why]').value.trim()) return 'اكتب ليش تغيّر السعر'; return '';
    }
    function paint() {
      q('[data-r-items]').innerHTML = items.length > 1 ? items.map(function (i, k) { return opt('data-r-it', k, '<span style="overflow-wrap:anywhere">' + esc(i.product_name) + (i.qty > 1 ? ' × ' + i.qty : '') + '</span><span dir="ltr">' + usd(price(i)) + '</span>', i === sel); }).join('') : '<div style="font-size:14px;margin-top:8px;overflow-wrap:anywhere">' + esc(sel.product_name) + ' — السعر هلّق <b dir="ltr">' + usd(price(sel)) + '</b></div>';
      q('[data-r-pay]').innerHTML = opt('data-r-p', 'cash', 'إي، كاش بالصندوق', pay === 'cash') + opt('data-r-p', 'ext', 'إي، وصل للإدارة (شام كاش أو حوالة)', pay === 'ext') + opt('data-r-p', 'debt', 'لسّا، دين عالزبون', pay === 'debt');
      diff();
    }
    function diff() {
      var d = q('[data-r-diff]'), up = sel && inp.value ? n2((val() - price(sel)) * sel.qty) : 0;
      d.style.color = up > 0 ? '#15803d' : '#b91c1c';
      d.textContent = !sel || !inp.value ? '' : up > 0 ? 'الفرق ' + usd(up) + (sel.qty > 1 ? ' لـ' + sel.qty + ' قطع' : '') + ' — الفاتورة بتصير ' + usd(n2(inv.total) + up) : 'السعر للأعلى بس. النقصان بيصير بمرتجع.';
    }
    ov.oninput = function (e) { if (e.target === inp) diff(); err.textContent = ''; };
    ov.onclick = async function (e) {
      var t = e.target.closest('button'); if (!t || busy) return;
      if (t.hasAttribute('data-gmt-close')) { ov.remove(); return; }
      if (t.hasAttribute('data-r-it')) { sel = items[+t.getAttribute('data-r-it')]; return paint(); }
      if (t.hasAttribute('data-r-p')) { pay = t.getAttribute('data-r-p'); return paint(); }
      if (t !== ok) return;
      err.textContent = bad(); if (err.textContent) return;
      busy = true; ok.disabled = true; ok.textContent = 'لحظة…'; var r = null, x = null;
      try {
        r = await fetch(o.url + '/rest/v1/rpc/gmt_invoice_raise', { method: 'POST', headers: Object.assign({}, o.headers(), { 'Content-Type': 'application/json' }), body: JSON.stringify({ p: { op: op, item_id: sel.id, seen: price(sel), price: val(), collected: pay !== 'debt', external: pay === 'ext', reason: q('[data-r-why]').value.trim(), actor: o.who || '', page: o.page || '' } }) });
        x = await r.json();
      } catch (z) { r = null; }
      busy = false; ok.disabled = false; ok.textContent = 'احفظ السعر الجديد';
      /* انقطع النت: نفس رقم العملية بيضلّ ⇒ الكبسة التانية ما بتزيد مرّتين */
      if (!r) { err.textContent = 'النت انقطع. اكبس مرّة تانية، وما رح ينحسب مرّتين.'; return; }
      if (!r.ok || !x || !x.ok) { err.textContent = (x && x.message) || 'ما انحفظ — جرّب بعد شوي'; op = uid(); return; }
      sel.unit_price = sel.actual_price = sel.sale_price = x.now;
      ['total', 'paid_amount', 'paid_external', 'remaining_amount', 'payment_status'].forEach(function (k) { if (x[k] !== undefined) inv[k] = x[k]; });
      ov.remove(); (o.say || function () {})('ارتفع السعر لـ' + usd(x.now) + '، والفرق ' + usd(x.diff) + (x.collected ? (x.external ? ' عند الإدارة' : ' صار بالصندوق') : ' دين عالزبون'), 'ok');
      if (o.after) o.after(inv, x);
    };
    paint(); doc.body.appendChild(ov); setTimeout(function () { try { inp.focus(); } catch (_) {} }, 60);
  }
  g.GMTInvRaise = { mount: mount, open: open, why: why };
})(window);
