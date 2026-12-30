/* gmt-resv-staff.js — الحجز المسبق عند الموظّف (STO-Y14 · سجلّ 3194): قسم «الحجوزات» بـorders.html
   • عربون الحجز = حركة وحدة بصندوق الإدارة (gmt_fin_moves · other_in · ref=resv:<رقم الحجز>)، متل الدفع المسبق بالأوردر (gmt-prepaid.js). الفهرس الفريد على ref ⇐ مرّة وحدة.
     مو مبيع ولا ربح: بيضلّ أمانة لحتى يصير أوردر — ساعتها نفس الحركة بتصير prepaid:<الأوردر> وما بينحسب مرّتين.
   • paid(id) وصل العربون ⇒ requested بيصير reserved · after(id) بعد حفظ/تعديل · cancel(r) إلغاء مع سؤال الردّ · tag/moved التحويل لأوردر · chip/askBtns البطاقة · load() الحركات والجاي */
(function (g) {
  'use strict';
  if (g.GMTResvStaff) return;
  var CH = { sham: 'شام كاش', hawala: 'حوالة', cash: 'نقدي', other: 'طريقة تانية' }, mv = {}, road = {}, busy = {}, got = 0;
  function n(v) { return Number(v) || 0; }
  function r2(v) { return Math.round(v * 100) / 100; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function say(t, k) { try { g.showToast(t, k || 'ok'); } catch (_) {} }
  function who() { try { return (g.getOperatorName && g.getOperatorName()) || (g.GMTRole && g.GMTRole.name && g.GMTRole.name()) || null; } catch (_) { return null; } }
  function day() { return new Date(Date.now() + 10800000).toISOString().slice(0, 10); }   /* يوم دمشق */
  /* reservations بـorders.html معرّفة بـlet ⇒ مو على window */
  function list() { try { return reservations || []; } catch (_) { return []; } }
  function find(id) { return list().find(function (x) { return x.id == id; }); }
  function draw() { try { renderReservations(); } catch (_) {} }
  function due(r) { return g.GMTResv ? g.GMTResv.dep(r.full_price) : r2(n(r.full_price) * 0.2); }
  function how(m) { return (/ · طريقة الدفع: (.+)$/.exec(String(m && m.note || '')) || [])[1] || CH.other; }
  async function req(method, path, body) {
    var D = g.GMT_DB && g.GMT_DB.MAIN; if (!D) throw new Error('القاعدة مو جاهزة');
    var r = await fetch(D.url + '/rest/v1/' + path, { method: method, headers: { apikey: D.key, Authorization: 'Bearer ' + D.key, 'Content-Type': 'application/json', Prefer: 'return=representation' }, body: body ? JSON.stringify(body) : undefined });
    var t = await r.text(); if (!r.ok) { var e = new Error(t.slice(0, 160) || 'HTTP ' + r.status); e.dup = r.status === 409; throw e; }
    return t ? JSON.parse(t) : [];
  }
  async function of(id) { var m = (await req('GET', 'gmt_fin_moves?select=id,ref,amount,note&voided=is.false&ref=eq.' + encodeURIComponent('resv:' + id) + '&limit=1'))[0] || null; if (m) mv[id] = m; else delete mv[id]; return m; }
  async function set(r, d) { var x = await req('PATCH', 'gmt_reservations?id=eq.' + r.id, d); if (!x.length) throw new Error('الحجز مو موجود — حدّث الصفحة'); Object.assign(r, d); }
  function audit(r, act, v) { try { g.GMTAudit && g.GMTAudit.log({ action: act, entity: 'gmt_reservations', entityId: String(r.id), entityName: 'حجز #' + r.id, newValue: v }); } catch (_) {} }

  /* الحركات المسجّلة + كم قطعة جاية من كلّ منتج محجوز (بلا كلفة) — فشلها ما بيوقّف الشاشة */
  async function load() {
    try {
      var M = await req('GET', 'gmt_fin_moves?select=id,ref,amount,note&voided=is.false&ref=like.resv:*'); mv = {}; M.forEach(function (m) { mv[String(m.ref).slice(5)] = m; }); got = 1; draw();
      var ids = {}; list().forEach(function (r) { if (r.product_id) ids[r.product_id] = { way: 0, eta: '', here: 0, held: 0 }; }); if (!Object.keys(ids).length) return;
      var first = list().map(function (r) { return String(r.created_at || ''); }).sort()[0].slice(0, 10) || day();
      var L = await req('GET', 'import_log?select=status,eta_date,arrived_at,items_snapshot&or=(status.eq.transit,arrived_at.gte.' + first + ')');
      L.forEach(function (l) { var J = l.items_snapshot; if (typeof J === 'string') try { J = JSON.parse(J); } catch (_) { J = []; }
        (Array.isArray(J) ? J : []).forEach(function (i) { var k = i && ids[i.id]; if (!k) return; if (l.status === 'transit') { k.way += n(i.qty); var e = String(l.eta_date || '').slice(0, 10); if (e && (!k.eta || e < k.eta)) k.eta = e; } else if (l.arrived_at) k.here += n(i.qty); }); });
      list().forEach(function (r) { if (ids[r.product_id] && r.status === 'reserved') ids[r.product_id].held += n(r.qty) || 1; });
      road = ids; draw();
    } catch (e) { console.warn('[resv]', e && e.message); }
  }

  function chip(r) {
    var o = '', m = mv[r.id], k = r.product_id && road[r.product_id], w = '';
    if (n(r.deposit) > 0 && got) o = m && Math.abs(n(m.amount) - n(r.deposit)) < 0.005 ? '<span data-resv-money="done" class="text-[11px] font-bold text-gray-600">💵 العربون بصندوق الإدارة: ' + esc(how(m)) + '</span>'
      : '<button type="button" data-resv-money="ask" onclick="GMTResvStaff.after(' + Number(r.id) + ',1)" class="rounded-lg border border-amber-300 bg-amber-50 text-amber-900 text-[11px] font-black px-3" style="min-height:44px">💵 العربون ' + n(r.deposit) + '$ — وين وصل؟</button>';
    if (k && r.status !== 'arrived') w = r.status === 'reserved' && k.here > 0 ? '📦 وصلت شحنة فيها هالقطعة — تأكّد واكبس «القطعة وصلت»' : k.way > 0 ? '🚢 جاي ' + k.way + (k.eta ? ' · ' + k.eta.split('-').reverse().map(Number).join('/') : '') + ' · محجوز منهن ' + k.held : '⚠️ ما في شحنة جاية فيها هالقطعة';
    return o || w ? '<div class="flex flex-wrap items-center gap-2 mb-3">' + o + (w ? '<span data-resv-road class="text-[11px] font-bold text-gray-600">' + esc(w) + '</span>' : '') + '</div>' : '';
  }
  function askBtns(r) {
    return '<button type="button" data-resv-paid onclick="GMTResvStaff.paid(' + Number(r.id) + ')" class="flex-1 bg-emerald-700 text-white rounded-xl text-xs font-black active:scale-95 transition-transform px-3" style="min-height:44px">💵 وصل العربون ' + due(r) + '$</button>' +
      '<button type="button" data-resv-off onclick="GMTResvStaff.off(' + Number(r.id) + ')" class="bg-gray-100 text-gray-700 rounded-xl text-xs font-black px-4" style="min-height:44px">إلغاء</button>';
  }

  async function put(r, a, h) {
    try { var x = await req('POST', 'gmt_fin_moves', { kind: 'other_in', amount: a, box: 'admin', at: day(), party: 'حجز #' + r.id, note: 'عربون حجز مسبق #' + r.id + ' · طريقة الدفع: ' + h, created_by: who(), voided: false, ref: 'resv:' + r.id }); mv[r.id] = x[0] || { ref: 'resv:' + r.id, amount: a, note: ' · طريقة الدفع: ' + h }; }
    catch (e) { if (!e.dup) throw e; var m = await of(r.id); if (!m || Math.abs(n(m.amount) - a) > 0.004) throw new Error('العربون مسجّل من جهاز تاني بمبلغ غير — حدّث الصفحة'); return; }
    audit(r, 'resv_deposit', a + '$ · ' + h);
  }
  async function voidIt(m, why) { var x = await req('PATCH', 'gmt_fin_moves?id=eq.' + encodeURIComponent(m.id) + '&voided=is.false', { voided: true, voided_at: new Date().toISOString(), voided_by: who(), void_reason: why }); if (!x.length) throw new Error('الحركة تعدّلت من جهاز تاني'); }
  async function where(a) {
    var k = await g.GMTAsk.choose('عربون الحجز ' + a + '$ — وين وصل؟', { title: '💵 العربون', cancelText: 'لسا ما وصل', choices: [{ k: 'sham', t: '📱 شام كاش', pri: 1 }, { k: 'hawala', t: '🏦 حوالة' }, { k: 'cash', t: '💵 نقدي' }, { k: 'other', t: 'طريقة تانية' }] });
    return k ? CH[k] : '';
  }
  async function calm() { for (var i = 0; i < 240 && g.document.querySelector('.gmtask-ov'); i++) await new Promise(function (r) { setTimeout(r, 250); }); }
  async function once(id, fn) {
    if (busy[id]) return null; busy[id] = 1;
    try { return await fn(find(id)); } catch (e) { say('⚠️ ما اكتملت: ' + (g.GMTApiErr ? g.GMTApiErr.say(e) : e && e.message || e), 'err'); return null; } finally { delete busy[id]; draw(); }
  }
  /* طلب من المتجر: المصاري أوّلاً (مرّة وحدة) ثمّ الحالة ⇒ انقطع النت بالنصّ؟ الكبسة التانية بتكمّل */
  function paid(id) {
    return once(id, async function (r) {
      if (!r || r.status !== 'requested') return null; var a = due(r), m = await of(id), h = m ? how(m) : await where(a); if (!h) return null;
      if (!m) await put(r, a, h); else a = n(m.amount);
      await set(r, { status: 'reserved', deposit: a, remaining: Math.max(0, r2(n(r.full_price) - a)) });
      say('✅ تثبّت الحجز — ' + a + '$ بصندوق الإدارة (' + h + ')');
      (async function () { try { await notifyResCreated(r); } catch (_) {} try { await saveResReceipt(r); } catch (_) {} })(); return h;
    });
  }
  /* بعد حفظ حجز بإيد الموظّف أو تعديل عربونه */
  function after(id, force) {
    return once(id, async function (r) {
      if (!r) return null; var a = n(r.deposit), m = await of(id); if (m && Math.abs(n(m.amount) - a) < 0.005) return how(m); if (!m && !a) return null; await calm();
      if (m) {
        if (!(await g.GMTAsk.confirm('مسجّل بالصندوق عربون ' + n(m.amount) + '$ لهالحجز، وهلّق صار ' + a + '$. نعدّل المسجّل؟', { title: '💵 العربون', okText: a ? 'عدّله لـ' + a + '$' : 'الغي المسجّل' }))) return null;
        var h0 = how(m); await voidIt(m, 'تعدّل العربون من الحجز'); delete mv[id]; if (a) await put(r, a, h0); say('💵 تعدّل العربون: ' + a + '$'); return h0;
      }
      var h = await where(a); if (!h) return null; await put(r, a, h); if (r.status === 'requested') await set(r, { status: 'reserved' }); say('💵 دخل صندوق الإدارة: ' + a + '$ عربون (' + h + ')'); return h;
    });
  }
  async function drop(r, why) { await set(r, { status: 'cancelled', note: why }); try { reservations = list().filter(function (x) { return x.id != r.id; }); } catch (_) {} audit(r, 'resv_cancel', why); }
  function off(id) { return once(id, async function (r) { if (r && !(await cancel(r))) say('الحجز بقي متل ما هو'); }); }
  /* true = خلص هون (انلغى أو المستخدم تراجع) · false = حجز عادي بلا عربون مسجّل ⇒ الحذف القديم */
  async function cancel(r) {
    var m = await of(r.id);
    if (!m) { if (r.status !== 'requested') return false; if (await g.GMTAsk.confirm('نلغي طلب الحجز؟ الكمّية بترجع متاحة لغيره.', { title: 'إلغاء الحجز', okText: 'الغيه', danger: true })) { await drop(r, 'انلغى قبل العربون'); say('انلغى طلب الحجز'); draw(); } return true; }
    var a = n(m.amount), k = await g.GMTAsk.choose('الزبون دافع عربون ' + a + '$. رجّعتوه إله؟', { title: 'إلغاء الحجز', cancelText: 'تراجع', choices: [{ k: 'back', t: '↩️ إي، رجّعنا ' + a + '$', pri: 1 }, { k: 'keep', t: 'لأ، بيضلّ عنّا حسب الشروط' }] });
    if (!k) return true;
    if (k === 'back') { try { await req('POST', 'gmt_fin_moves', { kind: 'other_out', amount: a, box: 'admin', at: day(), party: 'حجز #' + r.id, note: 'ردّ عربون حجز مسبق #' + r.id + ' · طريقة الدفع: ' + how(m), created_by: who(), voided: false, ref: 'resv_back:' + r.id }); } catch (e) { if (!e.dup) throw e; } }
    await drop(r, k === 'back' ? 'انلغى ورجع العربون ' + a + '$' : 'انلغى والعربون ' + a + '$ بقي حسب الشروط');
    say(k === 'back' ? '💵 انلغى الحجز، وطلع من صندوق الإدارة ' + a + '$ ردّ للزبون' : 'انلغى الحجز، والعربون بقي بالصندوق'); draw(); return true;
  }
  /* التحويل لأوردر: سطر «💵 الدفع المسبق» (gmt-prepaid بيقراه فما بيسأل) ثمّ نفس الحركة بتصير تبع الأوردر */
  async function tag(r) { if (!(n(r.deposit) > 0)) return ''; var m = await of(r.id); return m && Math.abs(n(m.amount) - n(r.deposit)) < 0.005 ? '\n💵 الدفع المسبق ' + n(r.deposit) + '$: ' + how(m) : ''; }
  async function moved(r, o) {
    try { var m = mv[r.id]; if (m && m.id && o && o.id != null) await req('PATCH', 'gmt_fin_moves?id=eq.' + encodeURIComponent(m.id) + '&voided=is.false', { ref: 'prepaid:' + o.id, note: 'دفع مسبق — أوردر ' + (o.serial_code || '#' + o.id) + ' · طريقة الدفع: ' + how(m) }); }
    catch (e) { say('⚠️ الأوردر انعمل، بس حركة العربون ضلّت مكتوبة على الحجز: ' + (e && e.message || e), 'err'); }
    try { await set(r, { status: 'completed', note: 'صار أوردر ' + (o && (o.serial_code || '#' + o.id) || '') }); }
    catch (e) { say('⚠️ الأوردر انعمل، بس الحجز ضلّ ظاهر — لا تنقله مرّة تانية: ' + (e && e.message || e), 'err'); }
  }
  g.GMTResvStaff = { load: load, chip: chip, askBtns: askBtns, paid: paid, after: after, off: off, cancel: cancel, tag: tag, moved: moved };
})(window);
