/* ═════════════════════════════════════════════════════════════════
   gmt-serial-entry.js — مكوّن واجهة لإدخال IMEI / Serial داخل سطر شراء.
   (INV-F39a) عقد مستقلّ: GMTSerialEntry.open({product, qty, existing, check, onSave}).
   • يستنتج النوع من GMTSerial.need(product) · لا يكتب قاعدة البيانات بنفسه.
   • يدعم الكتابة واللصق متعدد الأسطر وماسح USB والكاميرا عند توفرها.
   • title · note · okText (اختياري) نصوص النافذة · first رقم أوّل · z طبقة · onMaker(code,msg) لو انمسح باركود الشركة بدل رقم القطعة
   • (INV-F41a · seq 2176) `money:true` (أدمن) + `unitCost` ⇒ خانتا «كلفتها» و«تاريخ شرائها» لكلّ رقم (اختياريّتان)؛ بلا money تبقى القيم المحفوظة كما هي ولا تُعرض.
   • auto:true ⇒ أوّل ما تكتمل الكمّية بينحفظ لحاله (مسحة وحدة عند الاستلام · seq 2518)
   • لا يقبل مرشحاً غامضاً دون اختيار صريح، ولا يقبل تكراراً أو تجاوزاً للكمية.
   ═════════════════════════════════════════════════════════════════ */
(function (g) {
  'use strict';
  if (g.GMTSerialEntry) return;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function norm(S, code) {
    try { return S && S.norm ? S.norm(code) : String(code || '').trim().toUpperCase(); }
    catch (_) { return String(code || '').trim().toUpperCase(); }
  }
  /* ينسخ الكلفة/التاريخ الخاصّين بالرقم فقط إن وُجدا (العقد القديم {code,kind} لا يتغيّر) */
  function own(out, x) {
    if (x && Number(x.cost) > 0) out.cost = Number(x.cost);
    if (x && typeof x === 'object' && x.at) out.at = String(x.at).slice(0, 10);
    if (x && typeof x === 'object' && x.parcel) out.parcel = String(x.parcel);   /* (PUR · seq 2518) من أيّ شحنة أوروبية إجت القطعة */
    return out;
  }
  function open(o) {
    o = o || {};
    var doc = g.document, S = g.GMTSerial;
    if (!doc || !S || typeof S.parse !== 'function') {
      if (g.toast) g.toast('محلّل الأرقام غير محمَّل', 'err');
      return null;
    }

    var product = o.product || null;
    var need = (typeof S.need === 'function' ? S.need(product) : '') || o.need || '';
    var qty = Math.max(0, Math.floor(Number(o.qty) || 0));
    var name = (product && product.name) || o.name || '';
    var existing = Array.isArray(o.existing) ? o.existing : [];
    var list = existing.map(function (x) {
      var code = typeof x === 'string' ? x : x && x.code;
      if (!code) return null;
      return own({ code: norm(S, code), kind: x && x.kind === 'imei' ? 'imei' : 'serial' }, x);
    }).filter(function (x) { return x && x.code; });
    var start = list.length;

    var old = doc.getElementById('gmt-serial-entry');
    if (old && typeof old._gmtSerialClose === 'function') old._gmtSerialClose(true);
    else if (old) old.remove();

    var cameraAvailable = !!(g.GMTScan && typeof g.GMTScan.camera === 'function');
    var photoAvailable = !!(g.GMTScan && typeof g.GMTScan.serialPhoto === 'function');
    var w = doc.createElement('div');
    w.id = 'gmt-serial-entry';
    w.setAttribute('data-gmt-modal', '');
    w.style.cssText = 'position:fixed;inset:0;z-index:' + (o.z || 150) + ';background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;padding:12px;';
    w.innerHTML = '<div role="dialog" aria-modal="true" aria-label="أرقام القطع" style="background:#fff;border-radius:20px;width:100%;max-width:480px;max-height:90vh;overflow:auto;padding:14px;font-family:inherit;box-shadow:0 18px 60px rgba(0,0,0,.25)">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><b style="font-size:14px">' + esc(o.title || '🔢 أرقام القطع') + ' — ' + esc(name) + '</b><button type="button" data-se-x aria-label="إغلاق" style="width:32px;height:32px;border:0;border-radius:50%;background:#f1f5f9;font-size:16px;cursor:pointer">✕</button></div>' +
      '<div style="font-size:11px;color:#64748b;font-weight:700;margin:4px 0 8px">اكتب رقم كل قطعة أو الصق عدة أسطر — ' + (need === 'imei' ? 'IMEI (١٥ خانة)' : need === 'serial' ? 'رقم تسلسلي' : 'IMEI أو رقم تسلسلي') + (o.note ? '<br>' + esc(o.note) : '') + '</div>' +
      '<div style="display:flex;gap:6px"><input data-se-in dir="ltr" autocomplete="off" inputmode="text" placeholder="امسح أو اكتب ثم Enter" style="flex:1;min-width:0;padding:9px 10px;border:1.5px solid #e2e8f0;border-radius:10px;font-size:14px"><button type="button" data-se-cam title="الكاميرا" aria-label="الكاميرا" style="display:' + (cameraAvailable ? 'inline-flex' : 'none') + ';border:1.5px solid #cbd5e1;border-radius:10px;padding:0 12px;font-size:16px;cursor:pointer">📷</button></div>' +
      '<button type="button" data-se-photo style="display:' + (photoAvailable ? 'block' : 'none') + ';width:100%;margin-top:6px;border:1.5px solid #e2e8f0;border-radius:10px;padding:9px;background:#f8fafc;font-size:13px;font-weight:800;font-family:inherit;cursor:pointer">📸 ما انقرا الباركود؟ صوّر الرقم</button>' +
      '<div data-se-msg role="status" aria-live="polite" style="min-height:20px;font-size:12px;font-weight:800;margin:6px 0"></div><div data-se-list></div>' +
      '<button type="button" data-se-ok style="width:100%;margin-top:8px;border:0;background:#D5001C;color:#fff;border-radius:12px;padding:11px;font-size:13px;font-weight:900;cursor:pointer">' + esc(o.okText || '💾 حفظ الأرقام') + '</button></div>';

    var $ = function (q) { return w.querySelector(q); };
    var busy = false, closed = false, queue = Promise.resolve(), historyPushed = false;
    function msg(t, c) {
      var m = $('[data-se-msg]');
      if (m) { m.textContent = t; m.style.color = c || '#b91c1c'; }
    }
    var money = !!o.money, unitCost = Number(o.unitCost) || 0;
    var lab = 'flex:1;min-width:0;font-size:10.5px;font-weight:800;color:#64748b';
    var fld = 'display:block;width:100%;box-sizing:border-box;min-width:0;padding:6px 8px;border:1.5px solid #e2e8f0;border-radius:8px;font-family:inherit;font-size:13px;font-weight:800;background:#fff';
    /* مجموع الكلف المكتوبة مقابل سطر الفاتورة (متوسط × كمية) — تنبيه بس، ما بيمنع الحفظ */
    function sumNote() {
      var el = $('[data-se-sum]'); if (!el) return;
      var got = list.filter(function (x) { return x.cost > 0; }), t = got.reduce(function (a, x) { return a + x.cost; }, 0), want = unitCost * qty;
      var full = qty > 0 && got.length === qty, off = full && want > 0 && Math.abs(t - want) > 0.05;
      el.style.color = off ? '#b45309' : '#64748b';
      el.textContent = !got.length ? 'بلا كلفة خاصّة ⇐ بتنحسب على متوسط السطر $' + unitCost.toFixed(2)
        : off ? '⚠️ مجموع كلف القطع $' + t.toFixed(2) + ' وسطر الفاتورة $' + want.toFixed(2)
        : full ? '✅ مجموع كلف القطع = سطر الفاتورة ($' + t.toFixed(2) + ')' : 'انكتبت كلفة ' + got.length + ' من ' + qty;
    }
    function paint() {
      if (closed) return;
      var target = $('[data-se-list]');
      target.innerHTML = '<div style="font-size:12px;font-weight:900;margin-bottom:4px">' +
        (qty && list.length >= qty ? '<span style="color:#15803d">✅ اكتملت الأرقام</span>' : 'المُدخَل ' + list.length + (qty ? '/' + qty : '')) + '</div>' +
        list.map(function (x, i) {
          return '<div style="display:flex;align-items:center;gap:6px;border-top:1px solid #f1f5f9;padding:5px 0;font-size:13px"><span style="flex:1;direction:ltr;text-align:left;font-weight:800">' + esc(x.code) + '</span><span style="font-size:10px;color:#64748b">' + (x.kind === 'imei' ? 'IMEI' : 'S/N') + '</span><button type="button" data-se-del="' + i + '" aria-label="حذف" style="border:0;background:transparent;color:#b91c1c;font-size:15px;cursor:pointer">✕</button></div>' +
            (money ? '<div style="display:flex;gap:6px;padding:0 0 6px"><label style="' + lab + '">كلفتها $<input data-se-cost="' + i + '" type="text" inputmode="decimal" dir="ltr" placeholder="' + unitCost.toFixed(2) + '" value="' + (x.cost > 0 ? x.cost : '') + '" style="' + fld + '"></label><label style="' + lab + '">تاريخ شرائها<input data-se-at="' + i + '" type="date" value="' + esc(x.at || '') + '" style="' + fld + '"></label></div>' : '');
        }).join('') + (money && list.length ? '<div data-se-sum style="font-size:11.5px;font-weight:800;margin-top:4px"></div>' : '');
      if (money) sumNote();
      $('[data-se-ok]').disabled = busy;
    }
    async function take(raw, fromCam) {
      if (busy || closed || !String(raw || '').trim()) return;
      busy = true; paint();
      try {
        /* o.pre(raw) ⇒ نصّ = القراءة مو لهالشاشة أصلاً (مثلاً رقم باكيت) */
        var pw = typeof o.pre === 'function' ? o.pre(raw) : ''; if (pw) { msg('⚠️ ' + pw, '#b45309'); return; }
        var r = S.parse(raw), candidates = (r.candidates || []).filter(function (x) {
          if (need && !S.fits(x, need)) return false;
          /* IMEI لا يُقبل إلا بعد Luhn صحيح، حتى لو اقترح parser مرشحاً غير موثوقاً. */
          if (x && x.kind === 'imei') return typeof S.luhn === 'function' && S.luhn(x.code);
          return true;
        });
        if (!candidates.length && !(r.candidates || []).length && (r.makers || []).length) {   /* EAN/UPC على العلبة: واحد لكلّ العلب — مو رقم هالقطعة */
          var mk = r.makers[0].code; msg('ℹ️ ' + mk + ' باركود الشركة (واحد لكلّ العلب) — امسح رقم القطعة نفسه: S/N أو IMEI', '#b45309');
          if (o.onMaker) { try { await o.onMaker(mk, msg); } catch (_) {} }
          return;
        }
        if (!candidates.length && !(r.candidates || []).length && (r.model || []).length && need !== 'imei' && g.GMTAsk && g.GMTAsk.confirm) {   /* شكله رمز موديل (NE2003) — بس في أرقام قطع قصيرة بتشبهه ⇒ منسأل بدل ما نرفض */
          if (!(await g.GMTAsk.confirm('«' + r.model[0] + '» شكله رمز موديل مو رقم قطعة.\nمتأكّد إنّه الرقم المكتوب على القطعة نفسها؟', { title: '🔢 تأكيد الرقم', okText: 'إي، رقم القطعة' }))) { msg('أُلغي', '#64748b'); return; }
          candidates = [{ code: r.model[0], kind: 'serial', sure: true }];
        }
        /* سيريال قصير كلّه أرقام (فلاشات Canon: ٥–٧ خانات) ⇒ بسؤال، ما منقبله لحاله */
        if (!candidates.length && !(r.candidates || []).length && need !== 'imei' && /^\d{5,7}$/.test(String(raw).trim()) && g.GMTAsk && g.GMTAsk.confirm) {
          if (!(await g.GMTAsk.confirm('«' + String(raw).trim() + '» رقم قصير.\nمتأكّد إنّه السيريال المكتوب على القطعة نفسها؟', { title: '🔢 تأكيد الرقم' }))) { msg('أُلغي', '#64748b'); return; }
          candidates = [{ code: String(raw).trim(), kind: 'serial', sure: true }];
        }
        if (!candidates.length) {
          msg('⛔ ' + ((r.candidates || []).length ? 'القراءة لا تحوي ' + (need === 'imei' ? 'IMEI صالحاً' : 'رقماً تسلسلياً مناسباً') : 'ما لقيت رقم بالقراءة'));
          return;
        }
        if (!(candidates.length === 1 && candidates[0].sure)) {
          if (!g.GMTAsk || typeof g.GMTAsk.choose !== 'function') {
            msg('⛔ رقم غير واضح — ما انحفظ');
            return;
          }
          var choice = await g.GMTAsk.choose('القراءة غير واضحة — اختر الرقم الصحيح (ما بنحفظ رقماً غير موثوق):', {
            title: '🔢 أيّ رقم؟', cancelText: 'إلغاء',
            choices: candidates.map(function (x, i) {
              return { k: String(i), t: x.code + ' · ' + (x.kind === 'imei' ? 'IMEI' : 'S/N') + (x.why ? ' — ' + x.why : ''), pri: x.sure ? 1 : 0 };
            })
          });
          if (choice == null || !/^\d+$/.test(String(choice)) || !candidates[Number(choice)]) {
            msg('أُلغي الاختيار', '#64748b');
            return;
          }
          candidates = [candidates[Number(choice)]];
        }
        var x = candidates[0], code = norm(S, x.code);
        if (!code || (need && !S.fits(x, need))) { msg('⛔ نوع الرقم لا يطابق إعداد المنتج'); return; }
        if (list.some(function (y) { return norm(S, y.code) === code; })) {
          msg('⚠️ مكرّر بنفس البند: ' + code, '#b45309');
          return;
        }
        if (qty && list.length >= qty) { msg('⛔ اكتملت أرقام الكمّية (' + qty + ') — زِد الكمّية أولاً'); return; }
        if (typeof o.check === 'function') {
          var ck;
          try { ck = await o.check(code); }
          catch (checkErr) { msg('⛔ تعذّر التحقّق من الرقم: ' + ((checkErr && checkErr.message) || 'خطأ اتصال')); return; }
          if (ck && ck.ok === false) { msg('⚠️ ' + (ck.why || 'الرقم مرفوض'), '#b45309'); return; }
          if (!ck || ck.ok !== true) { msg('⛔ لم يكتمل التحقّق من الرقم — لم يُضَف'); return; }
        }
        list.push({ code: code, kind: x.kind === 'imei' ? 'imei' : 'serial' });
        msg('✅ ' + code, '#15803d'); paint();
        try { if (g.GMTSound && g.GMTSound.play) g.GMTSound.play('scan'); } catch (_) {}
        if (!fromCam) { try { $('[data-se-in]').focus(); } catch (_) {} }
      } finally {
        busy = false; paint();
      }
      if (o.auto && !closed && qty && list.length >= qty && list.length > start) { var okb = $('[data-se-ok]'); if (okb) okb.click(); }
    }
    function queueLine(raw) { queue = queue.then(function () { return take(raw); }).catch(function (e) { msg('⛔ ' + ((e && e.message) || e)); }); return queue; }
    function close(fromPop) {
      if (closed) return;
      closed = true; w.remove(); doc.removeEventListener('keydown', onEsc);
      if (historyPushed) {
        g.removeEventListener('popstate', onPop);
        if (!fromPop) {
          try { if (g.history && g.history.state && g.history.state.__gmtSerialEntry) g.history.back(); } catch (_) {}
        }
      }
    }
    function onEsc(e) { if (e.key === 'Escape' && !doc.querySelector('.gmtask-ov')) close(false);   /* سؤال مفتوح فوقها ⇒ Escape إله هو */ }
    function onPop() { close(true); }

    var inp = $('[data-se-in]');
    inp.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter') return;
      e.preventDefault(); var v = inp.value; inp.value = ''; queueLine(v);
    });
    inp.addEventListener('paste', function (e) {
      var cd = e.clipboardData || g.clipboardData;
      var t = cd && cd.getData ? cd.getData('text') : '';
      if (!t || !/[\r\n]/.test(t)) return;
      e.preventDefault();
      t.split(/[\r\n]+/).map(function (x) { return x.trim(); }).filter(Boolean).forEach(queueLine);
    });
    w.addEventListener('input', function (e) {
      var c = e.target.getAttribute && e.target.getAttribute('data-se-cost'), a = e.target.getAttribute && e.target.getAttribute('data-se-at');
      if (c != null && list[+c]) { var v = Number(String(e.target.value).replace(',', '.')); if (v > 0) list[+c].cost = v; else delete list[+c].cost; sumNote(); }
      if (a != null && list[+a]) { if (e.target.value) list[+a].at = e.target.value; else delete list[+a].at; }
    });
    doc.addEventListener('keydown', onEsc);
    try {
      var state = g.history && g.history.state;
      var nextState = Object.assign({}, state && typeof state === 'object' ? state : {}, { __gmtSerialEntry: true });
      g.history.pushState(nextState, '', g.location && g.location.href ? g.location.href : undefined);
      historyPushed = true;
      g.addEventListener('popstate', onPop);
    } catch (_) { historyPushed = false; }
    w._gmtSerialClose = close; w._gmtClose = close;
    w.addEventListener('click', async function (e) {
      if (e.target === w || (e.target.closest && e.target.closest('[data-se-x]'))) { close(); return; }
      var d = e.target.closest && e.target.closest('[data-se-del]');
      if (d) { list.splice(Number(d.dataset.seDel), 1); paint(); return; }
      if (e.target.closest && e.target.closest('[data-se-cam]')) {
        if (cameraAvailable && g.GMTScan && g.GMTScan.camera) g.GMTScan.camera(function (code) {
          queueLine(code); if (!o.auto || !qty || list.length + 1 < qty) return;
          var r = S.parse(code);   /* آخر رقم ⇒ الكاميرا بتسكّر وبينحفظ · باركود الشركة ⇒ بتضلّ مفتوحة */
          return (r.candidates || []).some(function (x) { return !need || S.fits(x, need); }) ? { close: true } : 'ℹ️ هاد مو رقم القطعة — امسح S/N أو IMEI';
        }, { continuous: true, title: 'امسح أرقام القطع' });
        return;
      }
      if (e.target.closest && e.target.closest('[data-se-photo]')) {
        if (photoAvailable && g.GMTScan && g.GMTScan.serialPhoto) g.GMTScan.serialPhoto(function (code) { queueLine(code); }, { need: need });
        return;
      }
      if (e.target.closest && e.target.closest('[data-se-ok]')) {
        if (busy) return;
        if (typeof o.onSave !== 'function') { msg('⛔ لا توجد دالة حفظ لهذا السطر'); return; }
        busy = true; paint();
        try {
          var result = list.map(function (x) { return own({ code: x.code, kind: x.kind }, x); });
          await o.onSave(result);
          close();
        } catch (err) {
          msg('⛔ ' + ((err && err.message) || err));
        } finally { busy = false; paint(); }
      }
    });
    doc.body.appendChild(w); paint();
    if (o.first) queueLine(o.first);
    try { inp.focus(); } catch (_) {}
    return { close: close, list: function () { return list.map(function (x) { return own({ code: x.code, kind: x.kind }, x); }); } };
  }
  g.GMTSerialEntry = { open: open };
})(typeof window !== 'undefined' ? window : globalThis);
