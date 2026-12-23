/* (STO-F72) سعر صفحة المنتج: حيّ من الجرد (مو مكتوب بالملفّ حتى ما يعتق) — نفس عرض المتجر (الرقم الصحيح ينقص سنتاً) + بيانات منظّمة لجوجل.
   منتج بخيارات أو بلا سعر أو تعذّرت القراءة ⇒ «اطّلع على السعر في المتجر» بلا رقم. */
(function () {
  'use strict';
  var b = document.body, el = document.getElementById('price'); if (!b || !el) return;
  function none() { el.textContent = 'اطّلع على السعر في المتجر'; el.className = 'q'; }
  function show(v) { return v >= 1 && Math.abs(v - Math.round(v)) < 1e-9 ? Math.round((Math.round(v) - 0.01) * 100) / 100 : v; }
  window.GMTPagePrice = show;
  var D = window.GMT_DB && GMT_DB.MAIN, inv = b.getAttribute('data-inv');
  if (!D || !D.url || !inv || b.hasAttribute('data-opt')) return none();
  fetch(D.url + '/rest/v1/products?id=eq.' + encodeURIComponent(inv) + '&select=price', { headers: { apikey: D.key, Authorization: 'Bearer ' + D.key } }).then(function (r) { return r.ok ? r.json() : null; }).then(function (a) {
    var v = Number(a && a[0] && a[0].price) || 0; if (!(v > 0)) return none(); v = show(v);
    el.className = ''; el.innerHTML = '<bdi dir="ltr">$' + v.toFixed(2) + '</bdi>';
    var ld = document.getElementById('ld'); if (!ld) return; try { var j = JSON.parse(ld.textContent); j.offers = { '@type': 'Offer', price: v.toFixed(2), priceCurrency: 'USD', url: j.url, seller: { '@type': 'Organization', name: 'General Media Tech' } }; ld.textContent = JSON.stringify(j); } catch (_) {}
  }).catch(none);
})();
