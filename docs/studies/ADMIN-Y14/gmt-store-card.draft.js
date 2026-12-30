/* gmt-store-card.js — «بطاقتي» بالمتجر (ADMIN-Y14 مرحلة ١ · المالك seq 3150/3151)
   رابط البطاقة …store.html#card=<16> ⇒ «إضافة البطاقة» ⇒ بتنحفظ على هالجهاز ⇒ بالسلّة خيار «الدفع من بطاقتي».
   مرحلة ١ بلا قاعدة: الجهاز بيحفظ رقم البطاقة بس (معرّف مو سرّ) · لا رصيد بيبيّن ولا خصم تلقائي — الموظّف بيتّصل وبيخصم.
   ES5 لأجل iPad القديم · نصوص الزبون فصحى. */
(function (g) {
  'use strict';
  var KEY = 'gmt_store_card', doc = g.document, V = '20261215b2457', loading = null;
  function card(cb) {
    if (g.GMTCard) return g.GMTCard.ready().then(function () { cb(g.GMTCard); });
    if (!loading) loading = new Promise(function (res) {
      var s = doc.createElement('script'); s.src = 'gmt-voucher-card.js?v=' + V;
      s.onload = function () { g.GMTCard.ready().then(function () { res(g.GMTCard); }); };
      s.onerror = function () { loading = null; res(null); }; doc.head.appendChild(s);
    });
    loading.then(function (c) { if (c) cb(c); });
  }
  function saved() { try { var n = localStorage.getItem(KEY) || ''; return /^900010\d{10}$/.test(n) ? n : ''; } catch (_) { return ''; } }
  function last4() { return saved().slice(-4); }

  /* ── إضافة البطاقة من الرابط ── */
  function fromHash() {
    var m = String(g.location.hash || '').match(/^#card=(\d{16})$/); if (!m) return;
    try { g.history.replaceState(g.history.state, '', g.location.pathname + g.location.search); } catch (_) {}
    var num = m[1];
    card(function (C) {
      var code = C.codeOf(num); if (!code) return;
      var old = doc.getElementById('gmt-card-add'); if (old) old.parentNode.removeChild(old);
      var el = doc.createElement('div'); el.id = 'gmt-card-add'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('data-gmt-modal', '');
      el.style.cssText = 'position:fixed;top:0;right:0;bottom:0;left:0;z-index:2147482000;background:rgba(10,12,16,.72);display:flex;align-items:center;justify-content:center;padding:16px';
      el.innerHTML = '<div dir="rtl" style="background:#fff;border-radius:18px;padding:16px;width:100%;max-width:420px;box-sizing:border-box">' +
        '<h3 style="margin:0 0 10px;font-size:17px;font-weight:800">بطاقة رصيد الشراء</h3>' +
        '<img alt="بطاقتكم" style="width:100%;display:block;border-radius:14px">' +
        '<p style="margin:10px 0;font-size:13px;line-height:1.7;color:#4b5563">تُحفظ البطاقة على هذا الجهاز، ويظهر لكم خيار الدفع منها عند إتمام أيّ طلب.</p>' +
        '<button type="button" data-ok style="display:block;width:100%;min-height:46px;border:0;border-radius:10px;background:#D5001C;color:#fff;font-weight:800;font-size:14px;font-family:inherit;margin-bottom:8px">إضافة البطاقة</button>' +
        '<button type="button" data-no style="display:block;width:100%;min-height:44px;border:1px solid #d1d5db;border-radius:10px;background:#fff;color:#111;font-weight:700;font-size:13px;font-family:inherit">ليس الآن</button></div>';
      el.querySelector('img').src = C.front({ code: code, name: '' }).toDataURL('image/png');
      el.addEventListener('click', function (e) {
        var t = e.target;
        if (t.hasAttribute('data-ok')) { try { localStorage.setItem(KEY, num); } catch (_) {} paint(); }
        else if (!t.hasAttribute('data-no') && t !== el) return;
        el.parentNode.removeChild(el);
      });
      doc.body.appendChild(el);
    });
  }

  /* ── خيار الدفع بالسلّة: نفس خانة store-use-voucher، بشكل البطاقة لمّا تكون محفوظة ── */
  var plain = '';
  function paint() {
    var box = doc.getElementById('store-use-voucher'); if (!box) return;
    var lab = box.parentNode, num = saved(), on = box.checked;
    if (!plain) plain = lab.innerHTML;
    var drop = doc.getElementById('gmt-card-drop'); if (drop) drop.parentNode.removeChild(drop);
    if (!num) { lab.innerHTML = plain; return; }
    lab.innerHTML = '<input type="checkbox" id="store-use-voucher" style="margin-top:3px;width:18px;height:18px;accent-color:#D5001C;flex:none">' +
      '<span style="font-size:12px;font-weight:800;color:#713f12;flex:1">الدفع من بطاقتي <span dir="ltr">•••• ' + num.slice(-4) + '</span><br>' +
      '<span style="font-size:11px;font-weight:700;color:#92702a">يتواصل معكم موظّفنا على الرقم المسجَّل للبطاقة لتأكيد الرصيد، ثمّ يخصمه من قيمة الطلب قبل الشحن.</span></span>';
    lab.querySelector('input').checked = on;
    drop = doc.createElement('button'); drop.type = 'button'; drop.id = 'gmt-card-drop'; drop.textContent = 'إزالة البطاقة من هذا الجهاز';
    drop.style.cssText = 'display:block;border:0;background:none;color:#6b7280;font-size:11px;font-weight:700;text-decoration:underline;margin-top:6px;padding:6px 0;font-family:inherit';
    drop.onclick = function () { try { localStorage.removeItem(KEY); } catch (_) {} paint(); };
    lab.parentNode.insertBefore(drop, lab.nextSibling);
  }

  g.GMTStoreCard = { saved: saved, last4: last4, paint: paint, fromHash: fromHash };
  g.addEventListener('hashchange', fromHash);
  paint(); fromHash();
})(window);
