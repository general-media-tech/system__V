/* gmt-resv.js — 🛒 «الحجز المسبق بعربون ٢٠٪» (STO-Y14 · سجلّ المالك 745 · 3193 · 3194)
   مصدر واحد للنسبة والشروط (نصّ المالك) — بتقراه صفحة المنتج بالمتجر وقسم الحجوزات بالأوردرات.
   المتجر: منتج مو موجود بالمحلّات وجاي بالطريق ⇒ زرّ «احجزه الآن» ⇒ gmt_preorder_request (الخادم بيحسب السعر والعربون والكمّية الباقية — tools/sql/sto_y14_preorder.sql).
   الطلب بيوصل للأوردرات «ناطر العربون» وما بيصير حجز لحتى موظّف يأكّد وصول العربون (gmt-resv-staff.js). الدالّة مو موجودة ⇒ الزرّ مخفي. نصوص الزبون فصحى. */
(function (g) {
  'use strict';
  if (g.GMTResv) return;
  var PCT = 20, TERMS = [
    'يعتبر دفع العربون أو توقيع العميل على هذه الفاتورة موافقةً على جميع الشروط والأحكام الواردة فيها.',
    'مدة التوريد التقديرية من 25 إلى 30 يومًا، وقد تمتد إلى 60 يومًا أو أكثر بحسب ظروف الشحن أو الجمارك أو المورد أو أي ظروف خارجة عن إرادة المتجر.',
    'لا يتحمل المتجر أي مسؤولية عن التأخير الناتج عن شركات الشحن أو الجمارك أو المورد أو أي ظرف خارج عن إرادته.',
    'العربون غير قابل للاسترداد بعد تأكيد الطلب وبدء إجراءات الشراء، إلا في حال تعذر توفير المنتج.',
    'لا يحق للعميل إلغاء الطلب بعد تأكيده وبدء شرائه، وفي حال الإلغاء يتحمل العميل جميع التكاليف والخسائر المترتبة على ذلك.',
    'يلتزم العميل باستلام الطلب خلال 7 أيام من تاريخ إشعاره بوصوله، وإلا يحق للمتجر اتخاذ ما يراه مناسبًا بشأن الطلب.',
    'يخضع المنتج لضمان الوكيل أو الشركة المصنعة فقط (إن وجد)، ولا يقدم المتجر أي ضمان إضافي ما لم يُذكر خلاف ذلك.',
    'قد تختلف عبوة المنتج أو بلد المنشأ أو رقم الإصدار باختلاف دفعات التصنيع، مع بقاء مواصفات المنتج الأساسية مطابقة للطلب.',
    'في حال مصادرة الشحنة أو احتجازها أو منع دخولها من قبل الجهات الجمركية أو أي جهة رسمية لأسباب خارجة عن إرادة المتجر، يتحمل المتجر كامل المسؤولية، ولا يتحمل العميل أي مسؤولية أو تكاليف إضافية.',
    'يحتفظ المتجر بحقه في رفض أي مطالبة أو طلب يخالف الشروط والأحكام المذكورة أعلاه.',
  ];
  function dep(full) { full = Number(full) || 0; return full > 0 ? Math.max(1, Math.round(full * PCT / 100)) : 0; }
  g.GMTResv = { PCT: PCT, TERMS: TERMS, dep: dep, paint: paint, open: open };

  var doc = g.document, cur = null, seq = 0, K = 'gmt_store_resv';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function usd(v) { v = Number(v) || 0; return '$' + (v % 1 ? v.toFixed(2) : v.toLocaleString('en-US')); }
  function money(v) { var t = g.gmtMoney && g.gmtMoney(v); return '<bdi dir="ltr">' + esc(t || usd(v)) + '</bdi>'; }
  function day(s) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s || '')); return m ? (+m[3]) + '/' + (+m[2]) + '/' + m[1] : ''; }
  function mine() { try { return JSON.parse(g.localStorage.getItem(K) || '{}') || {}; } catch (_) { return {}; } }
  function keep(inv, r) { var a = mine(); a[inv] = r; try { g.localStorage.setItem(K, JSON.stringify(a)); } catch (_) {} }
  function kept(inv) { var r = mine()[inv]; return r && Date.now() - r.at < 3 * 864e5 ? r : null; }   /* ثلاثة أيّام = مدّة انتظار العربون بالخادم */
  async function rpc(fn, body) {
    var d = g.GMT_DB && g.GMT_DB.MAIN; if (!d) return null;
    var ac = g.AbortController ? new AbortController() : null, t = ac && setTimeout(function () { ac.abort(); }, 15000);
    try { var r = await g.fetch(d.url + '/rest/v1/rpc/' + fn, { method: 'POST', signal: ac ? ac.signal : undefined, headers: { 'Content-Type': 'application/json', apikey: d.key, Authorization: 'Bearer ' + d.key }, body: JSON.stringify(body) }); return r.ok ? await r.json() : null; }
    catch (_) { return null; } finally { clearTimeout(t); }
  }
  /* نسخة التجربة (try/) ما بتحفظ شي ⇒ بنعرض الشكل من موعد المتجر نفسه */
  function demo(p) { return g.GMT_TRY && p.incoming && parseFloat(p.price) >= 25 ? { ok: true, price: parseFloat(p.price), eta: String(p.incoming.eta) > new Date().toISOString().slice(0, 10) ? p.incoming.eta : null, max: 3 } : null; }

  /* زرّ صفحة المنتج: p المنتج · inv رقم الجرد (الخيار المحدّد) · null ⇒ مخفي */
  async function paint(btn, p, inv) {
    if (!btn) return; var n = ++seq; btn.hidden = true; if (!p || !inv) return;
    var i = demo(p) || await rpc('gmt_preorder_info', { p_inv: inv }), old = kept(inv);
    if (n !== seq || !i || (!i.ok && !old)) return;
    cur = { p: p, inv: inv, i: i }; btn.setAttribute('aria-pressed', !!old);
    btn.querySelector('b').textContent = old ? 'حجزك رقم ' + old.id + ' بانتظار العربون' : 'احجزه الآن بعربون ' + PCT + '٪';
    btn.querySelector('small').innerHTML = old ? 'اضغط لإتمام الدفع' : (i.eta ? 'موعد الوصول التقديري: <bdi dir="ltr">' + day(i.eta) + '</bdi>' : 'قادم في الطريق، ويُؤكَّد لك موعد الوصول');
    btn.hidden = false;
  }

  var CSS = '#gmt-resv{position:fixed;inset:0;z-index:100050;display:flex;align-items:flex-end;justify-content:center;background:rgba(15,18,25,.55);font-family:Cairo,sans-serif;direction:rtl}' +
    '#gmt-resv .bx{background:#fff;color:#111;width:100%;max-width:480px;max-height:92vh;overflow:auto;border-radius:22px 22px 0 0;padding:18px 18px calc(18px + env(safe-area-inset-bottom))}@media(min-width:640px){#gmt-resv{align-items:center}#gmt-resv .bx{border-radius:22px}}' +
    '#gmt-resv h3{font-size:18px;font-weight:800;margin:0;line-height:1.5}#gmt-resv .hd{display:flex;align-items:flex-start;gap:10px;justify-content:space-between;margin-bottom:12px}#gmt-resv .hd p{font-size:13px;color:#4b5563;margin:2px 0 0;line-height:1.6}' +
    '#gmt-resv .x{width:44px;height:44px;border:0;border-radius:12px;background:#f3f4f6;color:#111;font-size:18px;line-height:44px;padding:0;text-align:center;cursor:pointer;flex:none}' +
    '#gmt-resv dl{margin:0 0 12px;border:1px solid #e5e7eb;border-radius:14px;padding:4px 14px}#gmt-resv dl div{display:flex;justify-content:space-between;gap:12px;padding:9px 0;font-size:14px;border-bottom:1px solid #f1f2f4}#gmt-resv dl div:last-child{border:0}#gmt-resv dt{color:#4b5563}#gmt-resv dd{margin:0;font-weight:700}#gmt-resv .dep{font-size:17px}#gmt-resv .dep dt{color:#111;font-weight:800}#gmt-resv .dep dd{color:#D5001C;font-weight:800}' +
    '#gmt-resv label{display:block;font-size:13px;font-weight:700;margin:0 0 10px}#gmt-resv label input:not([type=checkbox]){display:block;width:100%;min-height:48px;margin-top:4px;border:1px solid #d1d5db;border-radius:12px;padding:10px 12px;font:600 16px Cairo,sans-serif;background:#fff;color:#111}#gmt-resv input:focus-visible,#gmt-resv button:focus-visible,#gmt-resv summary:focus-visible{outline:3px solid #1d4ed8;outline-offset:2px}' +
    '#gmt-resv .q{display:flex;align-items:center;gap:10px}#gmt-resv .q button{width:44px;height:44px;border:1px solid #d1d5db;border-radius:12px;background:#fff;font-size:20px;cursor:pointer}#gmt-resv .q button:disabled{opacity:.35}' +
    '#gmt-resv .tm{background:#f8fafc;border:1px solid #e2e8f0;border-radius:14px;padding:10px 14px;font-size:13px;line-height:1.8;margin-bottom:10px}#gmt-resv .tm summary{cursor:pointer;font-weight:800;min-height:32px}#gmt-resv ol{list-style:decimal;margin:6px 0 0;padding-inline-start:20px}#gmt-resv li{margin-bottom:4px}' +
    '#gmt-resv .ck{display:flex;gap:10px;align-items:center;min-height:44px;font-weight:700}#gmt-resv .ck input{width:22px;height:22px;accent-color:#D5001C;flex:none}#gmt-resv .er{color:#b91c1c;font-size:13.5px;font-weight:700;min-height:0;margin:0 0 8px}' +
    '#gmt-resv .go{width:100%;min-height:52px;border:0;border-radius:14px;background:#D5001C;color:#fff;font:800 16px Cairo,sans-serif;cursor:pointer}#gmt-resv .go:disabled{opacity:.6}#gmt-resv .wa{background:#15803d}';
  function close() { var e = doc.getElementById('gmt-resv'); if (e) e.remove(); doc.removeEventListener('keydown', key, true); if (cur && cur.back) try { cur.back.focus(); } catch (_) {} }
  function key(e) { if (e.key === 'Escape') { e.stopPropagation(); close(); } }
  function sheet(html, title) {
    if (!doc.getElementById('gmt-resv-css')) { var c = doc.createElement('style'); c.id = 'gmt-resv-css'; c.textContent = CSS; doc.head.appendChild(c); }
    var e = doc.getElementById('gmt-resv'); if (!e) { e = doc.createElement('div'); e.id = 'gmt-resv'; e.setAttribute('data-gmt-modal', 'gmt-resv'); e.setAttribute('role', 'dialog'); e.setAttribute('aria-modal', 'true'); e.addEventListener('click', function (v) { if (v.target === e || v.target.closest('[data-x]')) close(); }); doc.body.appendChild(e); doc.addEventListener('keydown', key, true); }
    e.setAttribute('aria-label', title); e.innerHTML = '<div class="bx">' + html + '</div>'; return e;
  }
  function head(t, sub) { return '<div class="hd"><div><h3>' + t + '</h3><p>' + sub + '</p></div><button type="button" class="x" data-x aria-label="إغلاق">✕</button></div>'; }
  function who() { var v = function (id) { var e = doc.getElementById(id); return e ? e.value.trim() : ''; }, r = {}; try { r = JSON.parse(g.localStorage.getItem('gmt_store_reg') || '{}') || {}; } catch (_) {} return { name: v('cust-name') || r.name || '', phone: v('cust-phone') }; }
  function open() {
    if (!cur) return; cur.back = doc.activeElement; var old = kept(cur.inv); if (old) return done(old);
    var W = who(), q = 1, e = sheet(head('حجز مسبق', esc(cur.p.name)) + '<dl data-sum></dl>' +
      (cur.i.max > 1 ? '<div class="q" style="margin-bottom:12px"><b style="font-size:14px;flex:1">الكمية</b><button type="button" data-q="-1" aria-label="إنقاص الكمية">−</button><b data-n aria-live="polite">1</b><button type="button" data-q="1" aria-label="زيادة الكمية">+</button></div>' : '') +
      '<label>الاسم الكامل<input data-f="name" autocomplete="name" maxlength="80" value="' + esc(W.name) + '"></label><label>رقم الهاتف<input data-f="phone" type="tel" dir="ltr" autocomplete="tel" maxlength="20" value="' + esc(W.phone) + '"></label><label>المحافظة أو العنوان<input data-f="address" autocomplete="street-address" maxlength="160"></label>' +
      '<div class="tm">يُثبَّت الحجز عند استلام العربون. العربون غير قابل للاسترداد بعد التأكيد، إلا إذا تعذّر توفير المنتج.<details><summary>الشروط والأحكام كاملة</summary><ol>' + TERMS.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ol></details></div>' +
      '<label class="ck"><input type="checkbox" data-ok><span>أوافق على شروط الحجز وأحكامه</span></label><p class="er" role="alert"></p><button type="button" class="go" data-go>تأكيد طلب الحجز</button>', 'حجز مسبق');
    var er = function (t) { e.querySelector('.er').textContent = t || ''; };
    function sum() {
      var f = Math.round(cur.i.price * q * 100) / 100, d = dep(f);
      e.querySelector('[data-sum]').innerHTML = '<div><dt>السعر الكامل</dt><dd>' + money(f) + '</dd></div><div class="dep"><dt>العربون الآن (' + PCT + '٪)</dt><dd data-dep>' + money(d) + '</dd></div><div><dt>المتبقّي عند الاستلام</dt><dd>' + money(f - d) + '</dd></div><div><dt>موعد الوصول التقديري</dt><dd>' + (cur.i.eta ? '<bdi dir="ltr">' + day(cur.i.eta) + '</bdi>' : 'يُؤكَّد لاحقاً') + '</dd></div>';
      var n = e.querySelector('[data-n]'); if (n) { n.textContent = q; e.querySelector('[data-q="-1"]').disabled = q < 2; e.querySelector('[data-q="1"]').disabled = q >= cur.i.max; }
    }
    sum(); e.querySelectorAll('[data-q]').forEach(function (b) { b.onclick = function () { q = Math.min(cur.i.max, Math.max(1, q + Number(b.dataset.q))); sum(); }; });
    e.querySelector('[data-go]').onclick = async function () {
      var v = function (k) { return e.querySelector('[data-f="' + k + '"]').value.trim(); }, b = this, c = cur, ph = g.GMTPhone ? g.GMTPhone.sy09(v('phone')) || v('phone').replace(/[٠-٩]/g, function (x) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(x); }).replace(/\D/g, '') : v('phone');
      if (v('name').length < 2) return er('يُرجى كتابة الاسم الكامل.');
      if (ph.replace(/\D/g, '').length < 9) return er('يُرجى كتابة رقم هاتف صحيح.');
      if (!e.querySelector('[data-ok]').checked) return er('يُرجى الموافقة على شروط الحجز وأحكامه.');
      er(''); b.disabled = true; b.textContent = 'جارٍ الإرسال…';
      var f0 = Math.round(c.i.price * q * 100) / 100, r = g.GMT_TRY ? { ok: true, id: '—', qty: q, full: f0, deposit: dep(f0) } : await rpc('gmt_preorder_request', { p: { inv: c.inv, qty: q, seen: c.i.price, name: v('name'), phone: ph, address: v('address') } });
      b.disabled = false; b.textContent = 'تأكيد طلب الحجز';
      if (!r) return er('تعذّر إرسال الطلب. يُرجى التحقّق من الاتصال وإعادة المحاولة.');
      if (!r.ok) {
        if (r.why === 'price') { c.i.price = Number(r.price); sum(); return er('تغيّر سعر المنتج. يُرجى مراجعة المبلغ ثم التأكيد.'); }
        if (r.why === 'left' && r.max > 0) { c.i.max = r.max; q = Math.min(q, r.max); sum(); return er('الكمية المتاحة للحجز: ' + r.max + '.'); }
        return er({ left: 'اكتمل حجز الكمية القادمة من هذا المنتج.', in_stock: 'المنتج متوفّر الآن، ويمكنك طلبه مباشرة.', limit: 'بلغتَ الحدّ الأقصى لطلبات الحجز المعلّقة. يُرجى التواصل معنا.', phone: 'يُرجى كتابة رقم هاتف صحيح.', name: 'يُرجى كتابة الاسم الكامل.' }[r.why] || 'تعذّر حجز هذا المنتج حالياً.');
      }
      var x = { id: r.id, name: c.p.name, qty: r.qty, full: Number(r.full), deposit: Number(r.deposit), at: Date.now() };
      if (!g.GMT_TRY) {
        keep(c.inv, x);
        if (!r.again) { try { g.sendTG && g.sendTG('🛒 <b>طلب حجز مسبق رقم ' + esc(r.id) + '</b>\n👤 ' + esc(v('name')) + '\n📱 ' + esc(ph) + '\n📦 ' + esc(c.p.name) + ' × ' + r.qty + '\n💰 الكامل ' + usd(r.full) + ' · العربون ' + usd(r.deposit) + '\n⏳ ناطر العربون'); } catch (_) {} try { var M = g.GMT_DB.MAIN; g.gmtSaveStoreCustomer && g.gmtSaveStoreCustomer(M.url, M.key, v('name'), ph); } catch (_) {} }
        var B = doc.getElementById('pm-resv'); if (B) paint(B, c.p, c.inv);
      }
      done(x);
    };
  }
  function done(x) {
    var rest = Math.round((x.full - x.deposit) * 100) / 100, e = sheet(head('سُجّل طلب الحجز رقم ' + esc(x.id), esc(x.name) + (x.qty > 1 ? ' × ' + x.qty : '')) +
      '<dl><div class="dep"><dt>العربون المطلوب</dt><dd>' + money(x.deposit) + '</dd></div><div><dt>المتبقّي عند الاستلام</dt><dd>' + money(rest) + '</dd></div></dl><div class="tm">يُثبَّت حجزك فور استلام العربون. تُحفظ لك الكمية ثلاثة أيام بانتظار الدفع.</div><button type="button" class="go wa" data-wa>إتمام دفع العربون عبر واتساب</button>', 'تم تسجيل طلب الحجز');
    e.querySelector('[data-wa]').onclick = function () {
      var n = ''; try { n = CONFIG.WHATSAPP_NUMBER; } catch (_) {} var t = 'مرحباً، أودّ دفع عربون الحجز رقم ' + x.id + '.\nالمنتج: ' + x.name + (x.qty > 1 ? ' × ' + x.qty : '') + '\nالسعر الكامل: ' + usd(x.full) + '\nالعربون: ' + usd(x.deposit) + '\nيُرجى إرسال تفاصيل الدفع.';
      (g.GMTOpenExt || g.open)('https://wa.me/' + n + '?text=' + encodeURIComponent(t));
    };
    e.querySelector('[data-wa]').focus();
  }
})(window);
