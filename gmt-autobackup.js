/* ═══════════════════════════════════════════════════════════════════════════
   gmt-autobackup.js — نسخٌ احتياطيّ تلقائيّ على الجهاز (البند ١٤٩) · ٦ تشرين الأول ٢٠٢٦
   «نسخ احتياطي دوري + نسخة محلية لكل جهاز + استرجاع ذكي».
   • على أجهزة الإدارة فقط: مرّةً كل ٢٤ ساعة، وبعد ١٥ ثانية من فتح الصفحة (لا يبطئ الإقلاع)،
     تُنسخ الجداول المهمّة من القاعدة الرئيسيّة إلى IndexedDB على هذا الجهاز. تُحفظ آخر ٧ نسخ.
   • «النسخ الاحتياطي» تعرضها: تنزيل JSON · واسترجاع جدولٍ بعينه بنفس دمج الاستعادة الموجود
     (الموجود يُحدَّث والناقص يُضاف — لا حذف).
   • لا يكتب في القاعدة شيئاً بنفسه — قراءةٌ فقط.
   ═══════════════════════════════════════════════════════════════════════════ */
(function (global) {
  'use strict';
  var DBN = 'gmt_autobackup', ST = 'snaps', KEEP = 7, EVERY = 24 * 3600 * 1000, LS = 'gmt_autobk_last';
  var since = function (d) { return new Date(Date.now() - d * 864e5).toISOString(); };
  var TABLES = [
    ['products', ''], ['inv_columns', ''], ['gmt_customers', ''], ['gmt_settings', ''], ['gmt_offers', ''], ['gmt_coupons', ''],
    ['gmt_expenses', '&created_at=gte.' + since(180)], ['invoices', '&created_at=gte.' + since(90)], ['invoice_items', ''],   /* (seq 2477) كانت الفواتير تنسخ بلا بنودها */
    ['gmt_orders', '&created_at=gte.' + since(150)], ['branch_stock_transfers', '&created_at=gte.' + since(150)],
    ['branch_transfers', '&created_at=gte.' + since(120)],
    /* (VER-3#REQ-0326) توحيد القائمة مع backup.html: السجل وسلة المحذوفات والإقفال اليومي */
    ['gmt_audit', '&at=gte.' + since(90)], ['gmt_trash', '&deleted_at=gte.' + since(90)], ['gmt_daily_closes', ''],
    /* (P0-أ · seq A1371–A1372) المال كلّه — جداول صغيرة بتنسخ كاملة: الدفعات · الضخّ/السحب · الديون وأحداثها · الأصول · الإقفال · الموردين · فواتير الشراء · العمولات */
    ['gmt_po_payments', ''], ['gmt_fin_moves', ''], ['gmt_manual_debts', ''], ['gmt_debt_events', ''], ['gmt_assets', ''], ['gmt_fiscal_years', ''],
    ['gmt_suppliers', ''], ['import_log', ''], ['invoice_commissions', ''], ['gmt_shipments', '']
  ];
  /* (ACC-D03) جداول بانتظار موافقة المالك: 404 = لسّا ما انعملت ⇐ بتنتخطّى بلا خطأ · ولمّا تنعمل بتنسخ لحالها */
  var OPTIONAL = [['gmt_deposits', ''], ['gmt_deposit_events', '']];
  function isAdmin() { try { return !!(global.GMTRole && GMTRole.isAdmin()); } catch (_) { return false; } }
  function db() { var D = global.GMT_DB && global.GMT_DB.MAIN; return D && D.url && D.key ? D : null; }
  function idb() {
    return new Promise(function (res, rej) {
      if (!global.indexedDB) return rej(new Error('IndexedDB غير متاح'));
      var r = indexedDB.open(DBN, 1);
      r.onupgradeneeded = function () { r.result.createObjectStore(ST, { keyPath: 'id' }); };
      r.onsuccess = function () { res(r.result); }; r.onerror = function () { rej(r.error); };
    });
  }
  function tx(mode, fn) { return idb().then(function (d) { return new Promise(function (res, rej) { var t = d.transaction(ST, mode); var s = t.objectStore(ST); var out = fn(s); t.oncomplete = function () { res(out && out.result !== undefined ? out.result : out); }; t.onerror = function () { rej(t.error); }; }); }); }
  function list() { return idb().then(function (d) { return new Promise(function (res) { var r = d.transaction(ST).objectStore(ST).getAll(); r.onsuccess = function () { res((r.result || []).sort(function (a, b) { return a.id < b.id ? 1 : -1; })); }; r.onerror = function () { res([]); }; }); }); }
  /* (seq 2477 «خطأ حرج … gmt_trash … statement timeout») القاعدة بتقطع القراءة بعد ٣ ثواني إذا كانت مضغوطة لحظتها.
     كانت النسخة الخلفية تطلّع إنذار حرج للمالك من أوّل تعثّر، والجدول ينقص من النسخة ٢٤ ساعة. هلّق: صفحات أصغر · ترتيب ثابت بالمفتاح
     (بلا ترتيب ممكن سطر ينتقل من صفحة لصفحة ويضيع) · ٣ محاولات · والفشل النهائي بينكتب بالنسخة نفسها وبتنعاد بعد ساعة.
     XHR: قراءة خلفية بتنعاد لحالها ⇒ مو «خطأ حرج أثناء العمل» (gmt-core بيراقب fetch). */
  var PK = { gmt_settings: 'key', gmt_fiscal_years: 'year' }, STEP = { gmt_trash: 100, products: 250, import_log: 50 }, WAIT = [1500, 6000];
  function sess() { try { var a = sessionStorage.getItem('gmt_adm_sess'); if (a) return a; var u = JSON.parse(localStorage.getItem('gmt_session') || 'null'), m = JSON.parse(localStorage.getItem('gmt_sess_tok_v1') || '{}') || {}; return (u && u.id && m[u.id]) || ''; } catch (_) { return ''; } }
  var gotBytes = 0;
  function read(D, path) {
    return new Promise(function (res) {
      var x = new XMLHttpRequest(); x.open('GET', D.url + '/rest/v1/' + path); x.timeout = 30000;
      x.setRequestHeader('apikey', D.key); x.setRequestHeader('Authorization', 'Bearer ' + D.key); var t = sess(); if (t) x.setRequestHeader('x-gmt-session', t);
      x.onload = function () { var j = null; gotBytes += (x.responseText || '').length; try { j = JSON.parse(x.responseText); } catch (_) {} res({ status: x.status, rows: x.status < 300 && Array.isArray(j) ? j : null }); };
      x.onerror = x.ontimeout = function () { res({ status: 0, rows: null }); }; x.send();
    });
  }
  var pause = function (ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); };
  async function fetchAll(D, t, q, optional) {
    var out = [], from = 0, step = STEP[t] || 500;
    for (;;) {
      var path = t + '?select=*' + q + '&order=' + (PK[t] || 'id') + '.asc&limit=' + step + '&offset=' + from, r;
      for (var k = 0; ; k++) {
        r = await read(D, path);
        if (r.rows || (r.status >= 400 && r.status < 500 && r.status !== 408 && r.status !== 429) || k >= WAIT.length) break;
        await pause(WAIT[k]);
      }
      if (optional && r.status === 404) return null;
      if (!r.rows) throw new Error('HTTP ' + r.status);
      out = out.concat(r.rows);
      if (r.rows.length < step || out.length > 60000) break; from += step;
    }
    return out;
  }
  async function snapshot(manual) {
    var D = db(); if (!D) throw new Error('إعدادات القاعدة غير محمّلة');
    var tables = {}, counts = {}, errs = []; gotBytes = 0;
    for (var i = 0; i < TABLES.length; i++) {
      try { var rows = await fetchAll(D, TABLES[i][0], TABLES[i][1]); tables[TABLES[i][0]] = rows; counts[TABLES[i][0]] = rows.length; }
      catch (e) { errs.push(TABLES[i][0] + ': ' + (e && e.message)); }
    }
    for (var j = 0; j < OPTIONAL.length; j++) {
      try { var ro = await fetchAll(D, OPTIONAL[j][0], OPTIONAL[j][1], true); if (ro === null) break; tables[OPTIONAL[j][0]] = ro; counts[OPTIONAL[j][0]] = ro.length; }
      catch (e) { errs.push(OPTIONAL[j][0] + ': ' + (e && e.message)); }
    }
    /* (CRIT-F06) كان JSON.stringify لكلّ الجداول (~٨ م.ب) دفعة وحدة بس ليعرف الحجم ⇒ تعليق. الحجم من طول النصّ اللي وصل أصلاً */
    var snap = { id: new Date().toISOString(), manual: !!manual, tables: tables, counts: counts, errors: errs, bytes: gotBytes };
    await tx('readwrite', function (s) { return s.put(snap); });
    /* (CRIT-F06) كان يقرا آخر ٧ نسخ كاملة (~٥٠ م.ب بالذاكرة) بس ليحذف الأقدم ⇒ المفاتيح بس */
    var all = (await tx('readonly', function (s) { return s.getAllKeys(); }) || []).sort().reverse();
    for (var k = KEEP; k < all.length; k++) await tx('readwrite', function (s) { return s.delete(all[k]); });
    try { localStorage.setItem(LS, String(Date.now() - (errs.length ? EVERY - 3600 * 1000 : 0)));   /* ناقصة ⇐ بتنعاد بعد ساعة */ } catch (_) {}
    return snap;
  }
  function due() { try { return Date.now() - Number(localStorage.getItem(LS) || 0) > EVERY; } catch (_) { return true; } }
  function auto() {
    if (!isAdmin() || !due() || !db()) return;
    var run = function () {
      /* (CRIT-F06 · seq 2495) ~٨ م.ب قراءة: صفحة وحدة بس بتاخدها (كانت كلّ صفحة مفتوحة تسحبها سوا) · ومو على نت ضعيف أو توفير بيانات (بتستنّى فتحة تانية، ليومين بالأكتر) */
      if (!due()) return;
      var c = global.navigator && navigator.connection, last = 0; try { last = Number(localStorage.getItem(LS) || 0); } catch (_) {}
      if (c && (c.saveData || /2g/.test(c.effectiveType || '')) && last && Date.now() - last < 2 * EVERY) return;
      try { localStorage.setItem(LS, String(Date.now() - EVERY + 20 * 60 * 1000)); } catch (_) {}   /* حجز ٢٠ دقيقة: إذا تسكّرت الصفحة بالنص بترجع تنعمل */
      snapshot(false).then(function (s) { try { console.info('[GMT] نسخةٌ احتياطيّة تلقائيّة على هذا الجهاز:', s.counts); } catch (_) {} }).catch(function (e) { try { console.warn('[GMT] تعذّرت النسخة التلقائيّة:', e && e.message); } catch (_) {} }); };
    /* (٨ ج) requestIdleCallback(fn, 2000) يرمي TypeError («not of type IdleRequestOptions») — الوسيط الثاني كائنٌ {timeout} لا رقم */
    setTimeout(function () { if (global.requestIdleCallback) { try { global.requestIdleCallback(run, { timeout: 2000 }); } catch (_) { setTimeout(run, 2000); } } else setTimeout(run, 2000); }, 45000);   /* كانت ١٥ث ⇒ بتزاحم فتح الصفحة */
  }
  global.GMTAutoBackup = { _wait: WAIT, snapshot: snapshot, list: list, remove: function (id) { return tx('readwrite', function (s) { return s.delete(id); }); }, due: due };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', auto); else auto();
})(window);
