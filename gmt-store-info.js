/* gmt-store-info.js — «التوصيل والكفالة والتواصل» بالمتجر (STO-F61 · المالك seq A1727 «لازم يكون عندنا هيك شي بالمتجر … وحتى الضمان»)
   كلّ المعلومات من مصادرها: رسم الطلب من storeOrderFee (نفس حساب السلّة) · شروط الكفالة = نصوص guarantee.html حرفياً (الاختبار بيقارنها) ·
   رقم التواصل من GMTContact · الفروع من نافذة الفروع. الإرجاع: نصّ المالك من إدارة المتجر ⇐ الفروع (gmt_settings.store_info)؛ فارغ ⇒ القسم مخفي — ما منخترع سياسة.
   فتح: GMTStoreInfo.open('delivery'|'warranty'|'returns'|'contact') · رابط مباشر store.html#info أو #info=warranty */
(function (g) {
  'use strict';
  if (g.GMTStoreInfo) return;
  var doc = g.document;
  var WARRANTY = [
    ['Standard', [
      'يشمل هذا الضمان عيوب التصنيع فقط، ولا يشمل أي أعطال ناتجة عن سوء الاستخدام، أو الكسر، أو السوائل، أو الصدمات، أو التعديلات غير المعتمدة.',
      'يشمل الضمان بطارية الجهاز وفق شروط الشركة المصنعة.',
      'يسقط الضمان في حال فتح الجهاز أو العبث به من قبل جهة غير معتمدة.']],
    ['Plus', [
      'يشمل هذا الضمان عيوب التصنيع فقط، إضافة إلى خصم بنسبة 50% من تكلفة أجور الصيانة للأعطال الناتجة عن سوء الاستخدام .',
      'لا يشمل الخصم سعر قطع التبديل، ويتم احتسابها بشكل كامل على العميل.',
      'يشمل الضمان بطارية الجهاز وفق شروط الشركة المصنعة.',
      'يسقط الضمان في حال وجود كسر متعمد، أو أضرار جسيمة، أو فتح الجهاز من قبل جهة غير معتمدة.']],
    ['Extreme', [
      'يشمل هذا الضمان عيوب التصنيع فقط، ولا يشمل أي أعطال ناتجة عن سوء الاستخدام، أو الكسر، أو السوائل، أو الصدمات',
      'يشمل هذا الضمان صيانة مجانية كاملة لمدة سنة واحدة من تاريخ الشراء، وتشمل أجور الصيانة فقط.',
      'لا يشمل الضمان سعر قطع التبديل، ويتم احتسابها بشكل منفصل على العميل.',
      'لا يشمل الضمان الأضرار الناتجة عن الإهمال الشديد، أو الكسر المتعمد، أو السوائل، أو الاستخدام غير الطبيعي للجهاز.',
      'يسقط الضمان في حال فتح الجهاز أو التعديل عليه من قبل جهة غير معتمدة.']]
  ];
  var TITLES = { delivery: 'التوصيل والدفع', warranty: 'الكفالة', returns: 'الإرجاع والاستبدال', contact: 'تواصل معنا' };
  var ICONS = { delivery: 'ph-truck', warranty: 'ph-shield-check', returns: 'ph-arrow-u-up-left', contact: 'ph-chat-circle-dots' };
  var _own = null;
  function el(t, css, txt) { var e = doc.createElement(t); if (css) e.style.cssText = css; if (txt != null) e.textContent = txt; return e; }
  function money(v) { try { return typeof g.sm === 'function' ? g.sm(v) : v + '$'; } catch (_) { return v + '$'; } }
  /* نصوص المالك — فشل القراءة ⇒ بلا قسم الإرجاع (ما منعرض شي ناقص كأنه الشروط) */
  function owner() {
    if (_own) return _own;
    var D = g.GMT_DB && g.GMT_DB.MAIN; if (!D || !D.url) return Promise.resolve({});
    _own = fetch(D.url + '/rest/v1/gmt_settings?key=eq.store_info&select=value', { headers: { apikey: D.key, Authorization: 'Bearer ' + D.key } })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (rows) { try { return JSON.parse((rows[0] && rows[0].value) || '{}') || {}; } catch (_) { return {}; } })
      .catch(function () { _own = null; return {}; });
    return _own;
  }
  function lines(t) { return String(t || '').split('\n').map(function (x) { return x.trim(); }).filter(Boolean); }
  function list(items) { var u = el('ul', 'margin:0;padding-inline-start:18px;list-style:disc;font-size:13.5px;line-height:1.9;color:#374151'); items.forEach(function (t) { u.appendChild(el('li', '', t)); }); return u; }
  function btn(txt, primary, fn) { var b = el('button', 'flex:1;min-width:130px;border-radius:12px;padding:11px;font:800 13.5px inherit;font-family:inherit;cursor:pointer;' + (primary ? 'border:0;background:#D5001C;color:#fff' : 'border:1.5px solid #111;background:#fff;color:#111'), txt); b.type = 'button'; b.onclick = fn; return b; }
  function fees() {
    var F = g.storeOrderFee; if (typeof F !== 'function') return [];
    return ['رسم الطلب ' + money(F(100)) + ' — وهو المبلغ الظاهر في السلّة قبل تأكيد الطلب.',
      'للطلبات التي تقلّ قيمتها عن ' + money(20) + '، الرسم ' + money(F(19)),
      'للطلبات التي تزيد قيمتها على ' + money(500) + '، الرسم ' + money(F(501))];
  }
  function content(k, o, m) {
    var b = el('div', 'padding:2px 2px 12px');
    if (k === 'delivery') {
      b.appendChild(list(fees().concat(['يتمّ التوصيل عبر مكاتب شركات الشحن في محافظتك، أو الاستلام من فروعنا، ويُحدَّد المكان عند تقديم الطلب.',
        'طرق الدفع: عند الاستلام، أو عبر شام كاش، أو بالتنسيق معنا على واتساب.'], lines(o.delivery))));
      var t = el('a', 'display:inline-block;margin-top:10px;font-size:13px;font-weight:800;color:#D5001C', 'تتبّع طلبك'); t.href = 'track_order.html'; b.appendChild(t);
    } else if (k === 'warranty') {
      b.appendChild(el('p', 'margin:0 0 8px;font-size:13.5px;line-height:1.8;color:#374151', 'يُحدَّد نوع الكفالة ومدّتها في بطاقة الكفالة، وتُطبَّق الشروط بحسب النوع:'));
      WARRANTY.forEach(function (w) { b.appendChild(el('div', 'margin:10px 0 4px;font-weight:900;font-size:14px;direction:ltr;text-align:right', w[0])); b.appendChild(list(w[1])); });
    } else if (k === 'returns') b.appendChild(list(lines(o.returns)));
    else {
      var r = el('div', 'display:flex;flex-wrap:wrap;gap:8px');
      r.appendChild(btn('واتساب', true, function () { var n = ''; try { n = CONFIG.WHATSAPP_NUMBER; } catch (_) {} if (n) (g.GMTOpenExt || g.open)('https://wa.me/' + n + '?text=' + encodeURIComponent('مرحباً، عندي استفسار')); }));
      r.appendChild(btn('فروعنا', false, function () { m.close(); setTimeout(function () { if (g.openBranchesModal) g.openBranchesModal(); }, 250); }));
      b.appendChild(r);
    }
    return b;
  }
  function need() {
    if (g.GMTModal) return Promise.resolve();
    return new Promise(function (res, rej) { var s = doc.createElement('script'); s.src = 'gmt-modal.js?v=20261222b351'; s.onload = res; s.onerror = function () { rej(new Error('ما تحمّلت النافذة')); }; doc.head.appendChild(s); });
  }
  var _opening = false;
  function open(which) {
    if (_opening || doc.getElementById('gmt-store-info')) return Promise.resolve();
    _opening = true;
    return Promise.all([need(), owner()]).then(function (z) {
      var o = z[1] || {}, body = el('div'), m = g.GMTModal.open({ title: 'التوصيل والكفالة', body: body, size: 'md', id: 'gmt-store-info' });
      var keys = ['delivery', 'warranty'].concat(lines(o.returns).length ? ['returns'] : [], ['contact']); if (keys.indexOf(which) < 0) which = 'delivery';
      keys.forEach(function (k) {
        var d = el('details', 'border-bottom:1px solid #f0f0f0'); d.setAttribute('data-info', k); if (k === which) d.open = true;
        var s = el('summary', 'display:flex;align-items:center;gap:10px;padding:14px 2px;cursor:pointer;font-weight:800;font-size:15px;list-style:none'), i = el('i', 'font-size:20px;color:#D5001C'); i.className = 'ph ' + ICONS[k];
        var c = el('i', 'margin-inline-start:auto;font-size:14px;color:#6b7280'); c.className = 'ph ph-caret-down';
        s.appendChild(i); s.appendChild(el('span', '', TITLES[k])); s.appendChild(c); d.appendChild(s); d.appendChild(content(k, o, m)); body.appendChild(d);
      });
    }).catch(function (e) { if (g.showToast) g.showToast('تعذّر فتح الصفحة — يُرجى المحاولة مرّة أخرى', 'error'); }).then(function () { _opening = false; });
  }
  function fromHash() { var h = /^#info(?:=(\w+))?$/.exec(g.location.hash || ''); if (h) { try { g.history.replaceState(null, '', g.location.pathname + g.location.search); } catch (_) {} open(h[1]); } }
  g.GMTStoreInfo = { open: open, WARRANTY: WARRANTY };
  g.addEventListener('hashchange', fromHash);
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', function () { setTimeout(fromHash, 400); }); else setTimeout(fromHash, 400);
})(window);
