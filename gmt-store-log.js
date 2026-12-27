/* ═══════════════════════════════════════════════════════════════════════════
   gmt-store-log.js — GMTStoreLog «سجلّ تعديل المتجر» (STO-F04 · seq B2359)
   كان: تعديل قسم/بانر/فرع/منتج/نصوص من إدارة المتجر ما بيترك أثر (عميل supabase ما بيمرّ بلاقط fetch) ⇐ ما منعرف مين غيّر شو.
   هلّق: كلّ حفظ ناجح ⇒ سطر واحد بـgmt_audit (entity=gmt_store · action=store_edit) فيه مين/إيمتى/من ⇐ إلى، وزرّ «رجّع».
     GMTStoreLog.snap(field, list)          أساس المقارنة (بعد التحميل)
     GMTStoreLog.wrote(field, list)         بعد حفظ ناجح: بيقارن، بيسجّل، وبيجدّد الأساس
     GMTStoreLog.open()                     اللوحة (GMTLogPanel المشتركة) + الكوبونات
     GMTStoreLog.host({get, set})           الصفحة بتعطي القراءة والكتابة ⇐ «رجّع» بيمرّ بنفس مسار الحفظ العادي
   ═══════════════════════════════════════════════════════════════════════════ */
(function (g) {
  'use strict';
  if (g.GMTStoreLog) return;
  var KIND = { products: 'منتج', categories: 'قسم', banners: 'بانر', branches: 'فرع', store_info: 'نصوص المتجر', store_scene: 'صورة الاستوديو' }, ONE = { store_info: 1, store_scene: 1 };   /* ONE: قيمة وحدة مو قائمة */
  var F = { name: 'الاسم', short_name: 'الاسم القصير', title: 'العنوان', subtitle: 'العنوان الفرعي', price: 'السعر', old_price: 'السعر القديم', images: 'الصور', image: 'الصورة', order: 'الترتيب', category_orders: 'الترتيب بالقسم',
    category_id: 'القسم', category_ids: 'الأقسام', description: 'الوصف', specs: 'المواصفات', compat: 'التوافق', options: 'الخيارات', stock: 'المخزون', incoming: 'القادم', barcode: 'الباركود', alt_names: 'أسماء البحث', link: 'الرابط', icon: 'الأيقونة',
    province: 'المحافظة', address: 'العنوان', phone: 'الرقم', returns: 'نصّ الإرجاع', delivery: 'نصّ التوصيل', hidden: 'الإخفاء', points: 'النقاط', img: 'الصورة', on: 'الظهور', ratio: 'القياس', inv_id: 'ربط الجرد' };
  var MAX = 30000, base = {}, H = null;
  function j(v) { return v === undefined ? undefined : JSON.stringify(v); }
  function nameOf(x) { return String((x && (x.name || x.title)) || '').trim(); }
  function asList(field, v) { return ONE[field] ? [Object.assign({ id: field }, v || {})] : (Array.isArray(v) ? v : []); }
  function snap(field, v) { var m = {}; asList(field, v).forEach(function (x) { if (x) m[String(x.id)] = JSON.stringify(x); }); base[field] = m; }

  function diff(field, v) {
    var b = base[field]; if (!b) return null;
    var out = [], seen = {};
    asList(field, v).forEach(function (x) {
      if (!x) return; var id = String(x.id); seen[id] = 1;
      if (!(id in b)) { out.push({ id: id, name: nameOf(x), kind: 'add' }); return; }
      var now = JSON.parse(JSON.stringify(x)); if (JSON.stringify(now) === b[id]) return;
      var old = JSON.parse(b[id]), bf = {}, af = {}, keys = {};
      Object.keys(old).concat(Object.keys(now)).forEach(function (k) { keys[k] = 1; });
      Object.keys(keys).forEach(function (k) { if (j(old[k]) !== j(now[k])) { bf[k] = old[k] === undefined ? null : old[k]; af[k] = now[k] === undefined ? null : now[k]; } });
      if (Object.keys(af).length) out.push({ id: id, name: nameOf(x) || nameOf(old), kind: 'edit', before: bf, after: af });
    });
    Object.keys(b).forEach(function (id) { if (!seen[id]) out.push({ id: id, name: nameOf(JSON.parse(b[id])), kind: 'del' }); });
    return out;
  }
  function val(k, v) {
    if (v == null || v === '') return 'فاضي';
    if (k === 'images') return (Array.isArray(v) ? v.length : 1) + ' صور';
    if (typeof v === 'object') return (Array.isArray(v) ? v.length : Object.keys(v).length) + ' بند';
    return String(v).slice(0, 60);
  }
  function side(o) { return Object.keys(o || {}).map(function (k) { return (F[k] || k) + ': ' + val(k, o[k]); }).join(' · ').slice(0, 400); }
  function onlyOrder(it) { return it.kind === 'edit' && Object.keys(it.after).every(function (k) { return k === 'order' || k === 'category_orders'; }); }

  function rowOf(field, items) {
    var K = KIND[field] || field, one = items.length === 1 ? items[0] : null, what, ov = null, nv = null;
    if (one) {
      what = (one.kind === 'add' ? K + ' جديد' : one.kind === 'del' ? 'حذف ' + K : 'تعديل ' + K);
      if (one.kind === 'edit') { ov = side(one.before); nv = side(one.after); }
    } else if (items.every(onlyOrder)) { what = 'ترتيب ' + items.length + ' ' + K; }
    else { what = 'تعديل ' + items.length + ' ' + K; nv = items.slice(0, 12).map(function (i) { return i.name || i.id; }).join(' · ').slice(0, 400); }
    var meta = { what: what, items: items };
    if (JSON.stringify(meta).length > MAX) meta = { what: what, cut: true, items: items.slice(0, 200).map(function (i) { return { id: i.id, name: String(i.name || '').slice(0, 60), kind: i.kind }; }) };
    return { action: 'store_edit', entity: 'gmt_store', entityId: one ? one.id : null, entityName: one ? (one.name || K) : null, field: field, oldValue: ov, newValue: nv, sovereign: false, meta: meta };
  }
  function wrote(field, v, saved) {
    try {
      var items = diff(field, v); snap(field, saved === undefined ? v : saved);
      if (!items || !items.length || !(g.GMTAudit && GMTAudit.log)) return Promise.resolve(false);
      return Promise.resolve(GMTAudit.log(rowOf(field, items))).catch(function () { return false; });
    } catch (e) { console.warn('[GMTStoreLog]', e); return Promise.resolve(false); }
  }

  /* «رجّع»: الحقول اللي تغيّرت بهالسطر بس. إذا حدا غيّرها بعده ⇒ منقولها ومنسأل، ما منمسح بصمت */
  function canBack(r) { var m = r.meta || {}; return !!(H && r.action === 'store_edit' && !m.cut && (m.items || []).some(function (i) { return i.kind === 'edit'; })); }
  async function back(r) {
    var field = r.field, its = r.meta.items.filter(function (i) { return i.kind === 'edit'; }), cur0 = await H.get(field), cur = JSON.parse(JSON.stringify(cur0));
    var list = asList(field, cur), later = [], gone = 0, hit = 0, rev = [], U = g.GMTUndoCore && GMTUndoCore.offer ? GMTUndoCore : null;
    its.forEach(function (it) {
      var x = list.find(function (y) { return String(y.id) === String(it.id); }); if (!x) { gone++; return; }
      hit++; rev.push({ kind: 'edit', id: it.id, name: it.name, before: Object.keys(it.after).reduce(function (o, k) { o[k] = x[k] === undefined ? null : x[k]; return o; }, {}), after: it.before });
      Object.keys(it.after).forEach(function (k) {
        if (j(x[k] === undefined ? null : x[k]) !== j(it.after[k])) later.push((it.name || KIND[field] || '') + ' (' + (F[k] || k) + ')');
        if (it.before[k] === null) delete x[k]; else x[k] = it.before[k];
      });
    });
    if (!hit) { await GMTAsk.alert('ما عاد موجود بالمتجر — شوف سلّة المحذوفات.'); return false; }
    var q = 'رجّع ' + (its.length === 1 ? '«' + (its[0].name || KIND[field]) + '»' : hit + ' ' + (KIND[field] || '')) + ' متل ما كان؟' + (its.length === 1 ? '\n' + side(its[0].after) + '\n⇐ ' + side(its[0].before) : '') +
      (later.length ? '\n⚠️ تغيّر بعدها كمان: ' + later.slice(0, 5).join('، ') + ' — الرجوع بيلغي هالتعديل الأحدث.' : '') + (gone ? '\n' + gone + ' انحذف وما بيرجع من هون.' : '');
    /* (SH-F08) فوراً + تراجع بنفس الدالّة (القيم معكوسة)؛ في تعديل أحدث أو شي انحذف ⇒ التحذير بيضلّ */
    if ((!U || later.length || gone) && !await GMTAsk.confirm(q, { title: 'رجوع عن تعديل', okText: 'رجّع' })) return false;
    var v = list; if (ONE[field]) { v = Object.assign({}, list[0]); delete v.id; }
    snap(field, cur0); await H.set(field, v);
    if (U && !r.undo) U.offer('store-admin', { label: 'رجع ' + (its.length === 1 ? '«' + (its[0].name || KIND[field]) + '»' : hit + ' ' + (KIND[field] || '')) + ' متل ما كان', undo: async function () { if (!(await back({ field: field, undo: 1, meta: { items: rev } }))) throw new Error('ما تغيّر شي'); } });
    return true;
  }

  function coupon(v) { v = String(v || ''); function p(k) { var m = v.match(new RegExp('"' + k + '":"?([^",}]*)')); return m ? m[1] : ''; } return { code: p('code'), amt: p('discount_value'), pct: /percent/.test(p('discount_type')), used: p('is_used') }; }
  function label(r) {
    if (r.action === 'store_edit') return (r.meta && r.meta.what) || 'تعديل بالمتجر';
    if (r.entity === 'store_prices') return /undo/.test(r.entity_name || '') ? 'رجوع عن تسعير ‎.99' : 'تسعير ‎.99 لـ' + (r.new_value || '') + ' منتج';
    if (/^create/.test(r.action)) return 'كوبون جديد'; if (/^delete/.test(r.action)) return 'حذف كوبون';
    if (r.action === 'story_grant') return 'كوبون ستوري'; return 'تعديل كوبون';
  }
  function values(r) {
    if (r.action === 'store_edit') return [r.old_value, r.new_value];
    if (r.entity !== 'gmt_coupons') return [null, null];
    var c = coupon(r.new_value), t = [c.code, c.amt && (c.amt + (c.pct ? '%' : '$')), c.used === 'true' ? 'مستعمل' : c.used === 'false' ? 'رجع صالح' : ''].filter(Boolean).join(' · ');
    return [null, t || null];
  }
  function open() {
    if (!g.GMTLogPanel) return null;
    return GMTLogPanel.open({ title: 'سجلّ تعديل المتجر والكوبونات', query: 'entity=in.(gmt_store,gmt_coupons,store_prices)&action=in.(store_edit,update,story_grant,"create:gmt_coupons","update:gmt_coupons","delete:gmt_coupons")',
      label: label, values: values, action: function (r) { return canBack(r) ? { text: 'رجّع', run: function () { return back(r); } } : null; } });
  }
  g.GMTStoreLog = { snap: snap, wrote: wrote, open: open, host: function (h) { H = h; }, _diff: diff, _row: rowOf };
})(window);
