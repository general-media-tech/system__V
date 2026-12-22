/* ═════════════════════════════════════════════════════════════════
   gmt-serial-entry.js — إدخال أرقام IMEI/Serial لبند (كتابة · لصق عدّة أسطر · ماسح USB · كاميرا) — واجهة فقط، بلا كتابة قاعدة
   (INV-F39a · المالك seq 2173–2176 «لما نشتري قطعة نعرف الايمي فورا»)
   الاستعمال: GMTSerialEntry.open({ name, qty, need:'imei'|'serial'|'both'|'', existing:[{code,kind}], check:async(code)=>({ok,why}), onSave:async(list)=>void })
   • يعتمد على GMTSerial.parse (محلّي) — رقم غير واضح ⇒ لا يُحفظ، لا تكرار داخل البند ولا ضدّ check
   • title (اختياري) عنوان بدل «أرقام القطع» · note سطر تحت العنوان · okText نصّ زرّ الحفظ · onMaker(code) لو انمسح باركود الشركة بدل رقم القطعة
   • لا يتجاوز الكمّية (qty) · تراجع/حذف · الحفظ بزرّ واحد (onSave) · Escape يغلق
   ═════════════════════════════════════════════════════════════════ */
(function (g) {
  'use strict';
  if (g.GMTSerialEntry) return;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function open(o) {
    o = o || {}; var doc = g.document, S = g.GMTSerial;
    if (!S) { if (g.toast) g.toast('محلّل الأرقام غير محمَّل', 'err'); return null; }
    var old = doc.getElementById('gmt-serial-entry'); if (old) old.remove();
    var qty = Math.max(0, Number(o.qty) || 0), need = o.need || '', list = (o.existing || []).map(function (x) { return typeof x === 'string' ? { code: S.norm(x), kind: 'serial' } : { code: String(x.code), kind: x.kind === 'imei' ? 'imei' : 'serial' }; });
    var w = doc.createElement('div'); w.id = 'gmt-serial-entry'; w.setAttribute('data-gmt-modal', '');
    w.style.cssText = 'position:fixed;inset:0;z-index:' + (o.z || 150) + ';background:rgba(0,0,0,.6);display:flex;align-items:flex-end;justify-content:center;padding:12px';
    w.innerHTML = '<div role="dialog" aria-label="أرقام القطع" style="background:#fff;border-radius:20px;width:100%;max-width:480px;max-height:90vh;overflow:auto;padding:14px;font-family:inherit">' +
      '<div style="display:flex;justify-content:space-between;align-items:center"><b style="font-size:14px">' + esc(o.title || '🔢 أرقام القطع') + ' — ' + esc(o.name || '') + '</b><button type="button" data-se-x aria-label="إغلاق" style="width:32px;height:32px;border-radius:50%;background:#f1f5f9;font-size:16px">✕</button></div>' +
      '<div style="font-size:11px;color:#64748b;font-weight:700;margin:4px 0 8px">امسح رقم كلّ قطعة أو اكتبه أو الصق عدّة أسطر — ' + (need === 'imei' ? 'IMEI (١٥ خانة)' : need === 'serial' ? 'رقم تسلسلي' : 'IMEI أو رقم تسلسلي') + (o.note ? '<div style="color:#0f1219">' + esc(o.note) + '</div>' : '') + '</div>' +
      '<div style="display:flex;gap:6px"><input data-se-in dir="ltr" autocomplete="off" inputmode="text" placeholder="امسح أو اكتب ثمّ Enter" style="flex:1;padding:9px 10px;border:1.5px solid #e2e8f0;border-radius:10px;font-size:14px"><button type="button" data-se-cam style="border:1.5px solid #cbd5e1;border-radius:10px;padding:0 12px;font-size:16px" title="كاميرا — امسح الباركود" aria-label="كاميرا">📷</button></div>' +
      '<button type="button" data-se-photo style="display:block;width:100%;margin-top:6px;border:1.5px solid #e2e8f0;border-radius:10px;padding:9px;background:#f8fafc;font-size:13px;font-weight:800;font-family:inherit">📸 ما انقرا الباركود؟ صوّر الرقم</button>' +
      '<div data-se-msg style="min-height:20px;font-size:12px;font-weight:800;margin:6px 0"></div><div data-se-list></div>' +
      '<button type="button" data-se-ok style="width:100%;margin-top:8px;background:#D5001C;color:#fff;border-radius:12px;padding:11px;font-size:13px;font-weight:900">' + esc(o.okText || '💾 حفظ الأرقام') + '</button></div>';
    var $ = function (q) { return w.querySelector(q); };
    var msg = function (t, c) { var m = $('[data-se-msg]'); m.textContent = t; m.style.color = c || '#b91c1c'; };
    var paint = function () {
      $('[data-se-list]').innerHTML = '<div style="font-size:12px;font-weight:900;margin-bottom:4px">' + (qty && list.length >= qty ? '<span style="color:#15803d">✅ اكتملت الأرقام</span>' : 'المُدخَل ' + list.length + (qty ? '/' + qty : '')) + '</div>' +
        list.map(function (x, i) { return '<div style="display:flex;align-items:center;gap:6px;border-top:1px solid #f1f5f9;padding:5px 0;font-size:13px"><span style="flex:1;direction:ltr;text-align:left;font-weight:800">' + esc(x.code) + '</span><span style="font-size:10px;color:#64748b">' + (x.kind === 'imei' ? 'IMEI' : 'S/N') + '</span><button type="button" data-se-del="' + i + '" aria-label="حذف" style="color:#b91c1c;font-size:15px">✕</button></div>'; }).join('');
    };
    var take = async function (raw, fromCam) {
      if (!String(raw || '').trim()) return;
      var r = S.parse(raw), c = r.candidates.filter(function (x) { return !need || S.fits(x, need); });
      if (!c.length && !r.candidates.length && (r.makers || []).length) {   /* EAN/UPC على العلبة: واحد لكلّ العلب — مو رقم هالقطعة */
        var mk = r.makers[0].code; msg('ℹ️ ' + mk + ' باركود الشركة (واحد لكلّ العلب) — امسح رقم القطعة نفسه: S/N أو IMEI', '#b45309');
        if (o.onMaker) { try { await o.onMaker(mk, msg); } catch (_) {} } return;
      }
      if (!c.length && !r.candidates.length && (r.model || []).length && g.GMTAsk) {   /* شكله رمز موديل (NE2003) — بس في أرقام قطع قصيرة بتشبهه ⇒ منسأل بدل ما نرفض */
        if (await g.GMTAsk.confirm('«' + r.model[0] + '» شكله رمز موديل مو رقم قطعة.\nمتأكّد إنّه الرقم المكتوب على القطعة نفسها؟', { title: '🔢 تأكيد الرقم', okText: 'إي، رقم القطعة' })) c = [{ code: S.norm(r.model[0]), kind: 'serial', sure: true }];
        else { msg('أُلغي', '#64748b'); return; }
      }
      if (!c.length) { msg('⛔ ' + (r.candidates.length ? 'القراءة لا تحوي ' + (need === 'imei' ? 'IMEI صالحاً' : 'رقماً تسلسلياً') : 'ما لقيت رقم بالقراءة')); return; }
      if (!(c.length === 1 && c[0].sure)) {
        if (!g.GMTAsk) { msg('⛔ رقم غير واضح — ما انحفظ'); return; }
        var k = await g.GMTAsk.choose('القراءة غير واضحة — اختر الرقم الصحيح (ما بنحفظ رقماً غير موثوق):', { title: '🔢 أيّ رقم؟', choices: c.map(function (x, i) { return { k: String(i), t: x.code + ' · ' + (x.kind === 'imei' ? 'IMEI' : 'S/N'), pri: x.sure ? 1 : 0 }; }) });
        if (k == null) { msg('أُلغي', '#64748b'); return; } c = [c[Number(k)]];
      }
      var x = c[0];
      if (list.some(function (y) { return y.code === x.code; })) { msg('⚠️ مكرّر بنفس البند: ' + x.code, '#b45309'); return; }
      if (qty && list.length >= qty) { msg('⛔ اكتملت أرقام الكمّية (' + qty + ') — زِد الكمّية أولاً'); return; }
      if (o.check) { var ck = await o.check(x.code); if (ck && !ck.ok) { msg('⚠️ ' + (ck.why || 'مرفوض'), '#b45309'); return; } }
      list.push({ code: x.code, kind: x.kind }); msg('✅ ' + x.code, '#15803d'); paint();
      try { if (g.GMTSound) g.GMTSound.play('scan'); } catch (_) {}
      if (!fromCam) { try { $('[data-se-in]').focus(); } catch (_) {} }
    };
    var inp = $('[data-se-in]');
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); var v = inp.value; inp.value = ''; take(v); } });
    inp.addEventListener('paste', function (e) { var t = (e.clipboardData || g.clipboardData || {}).getData && (e.clipboardData || g.clipboardData).getData('text'); if (t && /\n/.test(t)) { e.preventDefault(); t.split(/\n+/).reduce(function (p, l) { return p.then(function () { return take(l); }); }, Promise.resolve()); } });
    var close = function () { w.remove(); doc.removeEventListener('keydown', esc_); };
    w._gmtClose = close;
    var esc_ = function (e) { if (e.key === 'Escape' && !doc.querySelector('.gmtask-ov')) close(); }; doc.addEventListener('keydown', esc_);
    w.addEventListener('click', async function (e) {
      if (e.target === w || e.target.closest('[data-se-x]')) return close();
      var d = e.target.closest('[data-se-del]'); if (d) { list.splice(Number(d.dataset.seDel), 1); paint(); return; }
      if (e.target.closest('[data-se-cam]')) { if (g.GMTScan && g.GMTScan.camera) g.GMTScan.camera(function (code) { take(code, true); }, { continuous: true, title: 'امسح أرقام القطع' }); else msg('الكاميرا غير متاحة هون — استعمل الماسح أو اكتب', '#64748b'); return; }
      if (e.target.closest('[data-se-photo]')) { if (g.GMTScan && g.GMTScan.serialPhoto) g.GMTScan.serialPhoto(function (code) { take(code, true); }, { need: need }); else msg('قراءة الصورة غير متاحة هون — اكتب الرقم', '#64748b'); return; }   /* (seq 2296) */
      if (e.target.closest('[data-se-ok]')) { try { await o.onSave(list.map(function (x) { return { code: x.code, kind: x.kind }; })); close(); } catch (err) { msg('⛔ ' + (err && err.message || err)); } }
    });
    doc.body.appendChild(w); paint(); if (o.first) take(o.first, true); setTimeout(function () { try { inp.focus(); } catch (_) {} }, 50);
    return { close: close, list: function () { return list.slice(); } };
  }
  g.GMTSerialEntry = { open: open };
})(typeof window !== 'undefined' ? window : globalThis);
