/* gmt-scancard.js — شبكة المسح (LNS-F46 · المالك seq 2630 + 2636 + 2644)
   «مجرد ما ادق باركود ايمي · استلام · اوردر · شحن اوروبا · منتج يعرض لي اياه … كل صفحه حسب صلاحيات الحساب … تعمل له شبكه علاقات وتفرعات»
   GMTScanCard.show(code) — بيناديها gmt-wedge.js لمّا الصفحة ما إلها شغل بالمسحة. مسحة تانية والبطاقة مفتوحة ⇒ بتتبدّل.
   ① كلّ «عقدة» بـNODES بتدوّر لحالها بنفس الوقت: when(كود) ⇐ find ⇐ بطاقات {t, title, sub, tag, body, acts}
   ② الصفحة اللي إنت فيها بتقرّر مين أوّل (ORDER) · الباقي «كمان طلع»
   ③ الصلاحية: ادخل للصفحة ⇒ بتشوف معلوماتها (GMTPerm.can) · موظّف ⇒ فرعه بس، وبلا كلفة ولا اسم زبون فرع تاني
   ④ التفرّعات: قطعة ⇐ منتجها وفاتورة بيعها وشرائها وكفالتها · أوردر ⇐ فاتورته ونقله · وهيك
   قراءة بس: ولا سطر بينكتب من هون. نوع باركود جديد = عقدة جديدة. */
(function (g) {
  'use strict';
  if (g.GMTScanCard) return;
  var doc = g.document, M = null, COLS = null, seq = 0, HITS = [];
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function snd(k) { try { if (g.GMTSound) g.GMTSound.play(k); } catch (_) {} }
  function adm() { try { return !!(g.GMTRole && g.GMTRole.isAdmin()); } catch (_) { return false; } }
  function can(f) { try { if (g.GMTPerm && g.GMTPerm.can) return adm() || (g.GMTPerm.can(f) && (!g.GMTPerm.tabGrants || g.GMTPerm.tabGrants(f) === null || !g.GMTPerm.adminOnly(f))); } catch (_) {} return adm(); }
  function me() { try { return JSON.parse(g.localStorage.getItem('gmt_session') || 'null') || {}; } catch (_) { return {}; } }
  function own(b) { if (adm()) return true; var m = me(); return !!b && (b === m.branch_key || b === m.branch_name); }
  function page() { try { return decodeURIComponent(g.location.pathname.split('/').pop() || 'home.html'); } catch (_) { return ''; } }
  async function get(p) {
    var D = g.GMT_DB && g.GMT_DB.MAIN, ac = new AbortController(), t = setTimeout(function () { ac.abort(); }, 9000);
    try { var r = await fetch(D.url + '/rest/v1/' + p, { signal: ac.signal, headers: { apikey: D.key, Authorization: 'Bearer ' + D.key } }); if (!r.ok) throw new Error('HTTP ' + r.status); return await r.json(); } finally { clearTimeout(t); }
  }
  var E = encodeURIComponent;
  function q(v) { return E('"' + String(v).replace(/["\\(),]/g, '') + '"'); }
  function inL(L) { return '(' + L.map(q).join(',') + ')'; }
  function day(t) { var d = new Date(t); return !t || isNaN(d) ? '' : d.toLocaleDateString('en-GB'); }
  async function cols() {
    if (COLS) return COLS; var L = await get('inv_columns?select=key_name,display_name&is_branch=eq.true');
    if (g.GMTTransit && g.GMTTransit.filterOut) L = g.GMTTransit.filterOut(L, function (x) { return x.key_name; });
    return (COLS = L.filter(function (b) { return /^[a-z_][a-z0-9_]*$/.test(b.key_name) && !/^(china|germany)$/.test(b.key_name); }));
  }
  function brn(k) { var b = (COLS || []).filter(function (x) { return x.key_name === k; })[0]; return b ? b.display_name : (k || ''); }

  var B = 'display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:10px 16px;border-radius:12px;font:inherit;font-weight:900;text-decoration:none;cursor:pointer;', RED = B + 'border:0;background:#D5001C;color:#fff', WH = B + 'border:1.5px solid #cbd5e1;background:#fff;color:#0f1219';
  function a(t, href, main, at) { return '<a style="' + (main ? RED : WH) + '" ' + (at || '') + ' href="' + esc(href) + '">' + esc(t) + '</a>'; }
  function tag(t, ok) { return '<div style="margin-top:10px;padding:10px 12px;border-radius:12px;font-weight:900;background:' + (ok === false ? '#fee2e2;color:#991b1b' : ok ? '#ecfdf5;color:#065f46' : '#eff6ff;color:#1e3a8a') + '">' + esc(t) + '</div>'; }
  function money(p) {
    var v = Number(p.price) || 0; if (!(v > 0)) return '<b>ما انحط سعره لسّا</b>';
    var sy = 0; try { sy = g.GMTFx && g.GMTFx.sypOf ? g.GMTFx.sypOf(v, p.id) : 0; } catch (_) {}
    return '<b dir="ltr" style="font-size:26px;font-weight:900">$' + v.toLocaleString('en-US', { maximumFractionDigits: 2 }) + '</b>' + (sy ? ' <span dir="ltr" style="color:#5b6472;font-weight:800">' + Number(sy).toLocaleString('en-US') + ' S.P</span>' : '');
  }
  function lines(L) {
    L = (L || []).filter(function (i) { return i && (i.name || i.product_name || i.product); }); if (!L.length) return '';
    return '<ul style="margin:10px 0 0;padding:0;list-style:none">' + L.slice(0, 8).map(function (i) { return '<li style="display:flex;justify-content:space-between;gap:10px;padding:6px 0;border-top:1px solid #f1f5f9"><span style="min-width:0;overflow-wrap:anywhere">' + esc(i.name || i.product_name || i.product) + '</span><b>× ' + esc(i.qty || i.quantity || 1) + '</b></li>'; }).join('') + '</ul>' + (L.length > 8 ? '<div style="color:#5b6472">و' + (L.length - 8) + ' غيرهم</div>' : '');
  }
  function arr(v) { if (typeof v === 'string') try { v = JSON.parse(v); } catch (_) { v = []; } return Array.isArray(v) ? v : []; }

  /* ── المنتج: بطاقة وحدة للباركود ولرقم القطعة ── */
  async function prod(filter) { var C = await cols(); return get('products?select=id,name,barcode,price,image_url,' + C.map(function (b) { return b.key_name; }).join(',') + '&' + filter); }
  function pBody(p) {
    var m = me().branch_key, R = (COLS || []).map(function (b) { return { n: Number(p[b.key_name]) || 0, k: b.key_name, t: b.display_name }; }); if (!adm() && m) R.sort(function (x, y) { return (y.k === m) - (x.k === m); });
    return '<div style="display:flex;gap:12px;align-items:center">' + (p.image_url ? '<img src="' + esc(p.image_url) + '" alt="" style="width:96px;height:96px;object-fit:contain;flex:none" onerror="this.remove()">' : '') + '<div>' + money(p) + '</div></div>' +
      '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(90px,1fr));gap:8px;margin-top:10px">' + R.map(function (r) { return '<div style="border:1px solid #e5e7eb;border-radius:12px;padding:8px 10px;' + (r.n ? '' : 'color:#64748b') + '"><div style="font-size:12.5px;font-weight:800">' + esc(r.t) + '</div><b style="font-size:18px">' + r.n + '</b></div>'; }).join('') + '</div>';
  }
  function pActs(p, code) {
    return [a('بيعه', 'pos.html?scan=' + E(code), 1, 'data-sc-sell="' + esc(code) + '"')].concat(can('inventory.html') ? [a('افتحه بالجرد', 'inventory.html?pid=' + E(p.id), 0, 'data-sc-pid="' + esc(p.id) + '"'), a('حركته', 'inventory.html?view=mov&pid=' + E(p.id))] : [],
      g.GMTBasket && adm() ? ['<button type="button" style="' + WH + '" data-sc-basket="' + esc(p.id) + '">حطّه بسلّة المسح</button>'] : []);
  }

  /* ORD: حالات الأوردر · TRF: النقل · EU: شحنات أوروبا */
  var ORD = { pending: 'قيد التجهيز', prepared: 'مجهّز', shipped: 'بالطريق للزبون', delivered: 'وصل، ناطر التحصيل', completed: 'تمّ التحصيل', collected: 'تمّ التحصيل', returned: 'مرتجع', cancelled: 'ملغى' };
  var TRF = { pending: 'بالطريق', receiving: 'الاستلام ما كمل', needs_settlement: 'بدّها تسوية', shortage: 'ناقصة', received: 'مستلمة', completed: 'مستلمة', cancelled: 'ملغاة' };
  var EU = { bought: 'انشرت، لسّا ما انشحنت', paid: 'مدفوعة', shipped: 'انشحنت', transit: 'بالطريق', pickup: 'ناطرة استلام من نقطة الشركة', delivered: 'وصلت، ناطرة تأكيد', arrived: 'مستلمة', cancelled: 'ملغاة' };

  /* ── العقد: x = {code, alts[], serial, pid, wid} ── */
  var NODES = {
    product: { n: 'المنتجات', when: function (x) { return x.alts.length || x.pid; }, find: async function (x) {
      return (await prod((x.pid ? 'id=eq.' + E(x.pid) : 'or=(barcode.in.' + inL(x.alts) + ',maker_barcode.in.' + inL(x.alts) + ')') + '&limit=3')).map(function (p) { return { t: 'منتج', title: p.name, body: pBody(p), pid: p.id, acts: pActs(p, p.barcode || x.code) }; });
    } },
    serial: { n: 'أرقام القطع', when: function (x) { return x.serial.length >= 4; }, find: async function (x) {
      var L = await get('gmt_serials?select=code,product_id,product_name,status,branch_key,sale_invoice_id,sale_inv_number,purchase_invoice_id,purchased_at&status=neq.void&code=in.' + inL([x.serial.toUpperCase(), x.serial, x.code]) + '&limit=2'), out = [];
      for (var i = 0; i < L.length; i++) {
        var s = L[i], p = s.product_id ? (await prod('id=eq.' + E(s.product_id) + '&limit=1'))[0] : null, sold = s.status === 'sold', A = [];
        if (!sold && p) A = pActs(p, s.code);
        if (sold && s.sale_invoice_id && own(s.branch_key)) A.push(a('فاتورة البيع', 'pos.html?view=' + E(s.sale_invoice_id) + '&inv=' + E(s.sale_inv_number || ''), 1));
        if (sold && s.product_id && can('inventory.html')) A.push(a('المنتج بالجرد', 'inventory.html?pid=' + E(s.product_id), 0, 'data-sc-pid="' + esc(s.product_id) + '"'));
        if (s.purchase_invoice_id && can('purchase.html')) A.push(a('فاتورة الشراء', 'purchase.html?open=' + E(s.purchase_invoice_id)));
        out.push({ t: 'رقم قطعة', title: s.product_name || (p && p.name) || 'قطعة', tag: sold ? tag('هالقطعة مباعة' + (s.sale_inv_number && own(s.branch_key) ? ' · فاتورة ' + s.sale_inv_number : ''), false) : tag('القطعة عنّا' + (s.branch_key ? ' · ' + brn(s.branch_key) : ''), true), body: p && !sold ? pBody(p) : '', acts: A });
      }
      return out;
    } },
    sale: { n: 'فواتير البيع', when: function (x) { return !!x.sale; }, find: async function (x) {   /* (LNS-F49) باركود فاتورة البيع المطبوعة */
      return (await get('invoices?select=id,inv_number,branch_key,branch_name,items_count,payment_status,is_refund,created_at&inv_number=eq.' + E(x.sale) + '&limit=2')).map(function (s) {
        var ok = own(s.branch_key); return { t: s.is_refund ? 'فاتورة مرتجع' : 'فاتورة بيع', title: s.inv_number, sub: [s.branch_name || brn(s.branch_key), day(s.created_at), ok && s.items_count && s.items_count + ' قطعة'].filter(Boolean).join(' · '), tag: ok ? '' : tag('من فرع تاني'), acts: ok ? [a('افتح الفاتورة', 'pos.html?view=' + E(s.id) + '&inv=' + E(s.inv_number), 1)] : [] };
      });
    } },
    order: { n: 'الأوردرات', when: function (x) { return x.code.length >= 4 && !x.sale; }, find: async function (x) {
      var c = q(x.order || x.code), L = await get('gmt_orders?select=id,name,status,branch,items_json,product,qty,tracking_number,shipping_company,invoice_id,invoice_number,transfer_invoice_no,is_deleted&or=(tracking_number.eq.' + c + ',serial_code.eq.' + c + ',order_number.eq.' + c + ')&order=id.desc&limit=4');
      return L.filter(function (o) { return o.is_deleted !== true; }).map(function (o) {
        if (!own(o.branch)) return { t: 'أوردر', title: 'أوردر لفرع ' + (o.branch || 'تاني'), tag: tag(ORD[o.status] || o.status), acts: [] };
        var it = arr(o.items_json); if (!it.length && o.product) it = [{ name: o.product, qty: o.qty }];
        return { t: 'أوردر', title: 'أوردر ' + (o.name || ''), sub: [o.branch, o.shipping_company, o.tracking_number && 'رقم التتبّع ' + o.tracking_number].filter(Boolean).join(' · '), tag: tag(ORD[o.status] || o.status, o.status === 'returned' || o.status === 'cancelled' ? false : undefined), body: lines(it),
          acts: [a('افتح الأوردر', 'orders.html?order=' + E(o.id), 1, 'data-sc-order="' + esc(o.id) + '"')].concat(o.invoice_id ? [a('فاتورته', 'pos.html?view=' + E(o.invoice_id) + '&inv=' + E(o.invoice_number || '') + '&order=' + E(o.id))] : [], o.transfer_invoice_no && can('inventory.html') ? [a('فاتورة النقل', 'inventory.html?trf=' + E(o.transfer_invoice_no))] : []) };
      });
    } },
    transfer: { n: 'فواتير النقل', when: function (x) { return /^TRF-/i.test(x.code); }, find: async function (x) {
      var L = await get('branch_stock_transfers?select=id,transfer_number,from_branch,from_branch_name,to_branch,to_branch_name,status,created_at,received_at&transfer_number=eq.' + E(x.code.toUpperCase()) + '&limit=1'), t = L[0]; if (!t) return [];
      if (!own(t.to_branch) && !own(t.from_branch)) return [{ t: 'فاتورة نقل', title: t.transfer_number, tag: tag('بين فروع تانية · ' + (TRF[t.status] || t.status)), acts: [] }];
      var it = await get('stock_transfer_items?select=product_name,qty&transfer_id=eq.' + E(t.id) + '&limit=200'), n = it.reduce(function (s, i) { return s + (Number(i.qty) || 0); }, 0), open = /^(pending|receiving|needs_settlement)$/.test(t.status), mine = !adm() && own(t.to_branch);
      return [{ t: 'فاتورة نقل', title: 'من ' + (t.from_branch_name || brn(t.from_branch)) + ' إلى ' + (t.to_branch_name || brn(t.to_branch)), sub: t.transfer_number + ' · ' + n + ' قطعة · ' + day(t.created_at), tag: tag((TRF[t.status] || t.status) + (t.received_at ? ' · ' + day(t.received_at) : ''), open ? undefined : t.status !== 'cancelled' && t.status !== 'shortage'), body: lines(it),
        acts: (open && mine ? [a('استلمها', 'pos.html?go=incoming', 1, 'data-sc-incoming')] : []).concat(can('inventory.html') ? [a('افتحها', 'inventory.html?trf=' + E(t.transfer_number), !mine)] : []) }];
    } },
    parcel: { n: 'شحنات أوروبا', when: function (x) { return (x.code.match(/\d/g) || []).length >= 8 && x.code.replace(/[^0-9a-z]/gi, '').length >= 10; }, find: async function (x) {
      var k = function (v) { return String(v == null ? '' : v).replace(/[^0-9A-Za-z]/g, '').toUpperCase(); }, n = k(x.code), L = await get('gmt_eu_parcels?select=id,title,tracking,status,carrier,seller,invoice_id,photos&status=neq.cancelled&tracking=not.is.null&limit=1000'), E1 = L.filter(function (s) { return k(s.tracking) === n; });
      /* باركود الشركة أطول من رقم التتبّع (DPD · رابط) ⇒ الرقم جوّاه */
      if (!E1.length) E1 = L.filter(function (s) { var t = k(s.tracking); return t.length >= 10 && n.indexOf(t) >= 0; });
      return E1.slice(0, 3).map(function (s) {
        if (!can('purchase.html')) return { t: 'شحنة أوروبا', title: 'شحنة جاية من أوروبا', tag: tag(EU[s.status] || s.status), body: '<p style="margin:10px 0 0">استلامها من حساب الأدمن.</p>', acts: [] };
        var ph = arr(s.photos).filter(function (f) { return f && /^https:/.test(f.url || ''); })[0], done = s.status === 'arrived';
        return { t: 'شحنة أوروبا', title: s.title || 'شحنة', sub: [s.tracking, s.seller].filter(Boolean).join(' · '), tag: tag(EU[s.status] || s.status, done || undefined), body: ph ? '<img src="' + esc(ph.url) + '" alt="" style="max-width:160px;max-height:160px;object-fit:contain;margin-top:10px" onerror="this.remove()">' : '',
          acts: [a(done ? 'افتحها' : 'استلمها', 'purchase.html?eu=1&scan=' + E(s.tracking), 1, 'data-sc-parcel="' + esc(s.tracking) + '"')].concat(s.invoice_id ? [a('فاتورة الشراء', 'purchase.html?open=' + E(s.invoice_id))] : []) };
      });
    } },
    purchase: { n: 'فواتير الشراء', when: function (x) { return /^[A-Z]{2,4}-\d{4}-\d{3,5}$/i.test(x.code); }, find: async function (x) {
      return (await get('import_log?select=id,inv_number,inv_type,status,supplier,items_snapshot&inv_number=eq.' + E(x.code.toUpperCase()) + '&limit=2')).map(function (s) {
        var all = can('purchase.html'), got = s.status === 'arrived';
        return { t: 'فاتورة شراء', title: s.inv_number + (all && s.supplier ? ' · ' + s.supplier : ''), tag: tag(got ? 'مستلمة' : 'بالطريق', got || undefined), body: lines(arr(s.items_snapshot)), acts: (got ? [] : [a('استلمها بالمسح', all ? 'purchase.html?recv=' + E(s.id) : 'مستودع.html', 1)]).concat(all ? [a('افتح الفاتورة', 'purchase.html?open=' + E(s.id), got)] : []) };
      });
    } },
    cargo: { n: 'شحنات المشتريات', when: function (x) { return can('purchase.html') && /[A-Z]/i.test(x.code) && /\d/.test(x.code); }, find: async function (x) {
      var c = q(x.code); return (await get('gmt_po_shipments?select=id,ref,carrier,tracking,status,eta,cartons&or=(tracking.eq.' + c + ',ref.eq.' + c + ',express_no.eq.' + c + ')&limit=2')).map(function (s) { return { t: 'شحنة مشتريات', title: s.ref || s.tracking, sub: [s.carrier, s.cartons && s.cartons + ' كرتونة', s.eta && 'متوقّعة ' + day(s.eta)].filter(Boolean).join(' · '), acts: [a('افتح الشحنات', 'purchase.html?ships=1', 1)] }; });
    } },
    warranty: { n: 'الكفالات', when: function (x) { return x.wid || x.serial.length >= 5; }, find: async function (x) {
      var s = q(x.serial), L = await get('warranties?select=short_id,customer_name,product_name,serial_no,invoice_no,expiry_date,status,branch_name&or=(' + (x.wid ? 'short_id.eq.' + q(x.wid) : 'serial_no.ilike.*' + E(x.serial.replace(/[^\w.\/-]/g, '')) + ',serial_number.eq.' + s + ',imei_no.eq.' + s) + ')&limit=3');
      return L.map(function (w) { var off = /cancel|void|ملغ/i.test(w.status || ''), end = w.expiry_date && w.expiry_date < new Date().toISOString().slice(0, 10); return { t: 'كفالة', title: w.product_name || 'كفالة', sub: own(w.branch_name) && w.customer_name ? 'الزبون: ' + w.customer_name : '', tag: tag(off ? 'الكفالة ملغاة' : end ? 'خلصت الكفالة بـ' + day(w.expiry_date) : 'الكفالة سارية' + (w.expiry_date ? ' لـ' + day(w.expiry_date) : ''), !off && !end), acts: [a('افتح الكفالة', 'guarantee.html?w=' + E(w.short_id), 1)] }; });
    } },
    custody: { n: 'الودائع', when: function (x) { return /^CUS-\d{1,8}$/i.test(x.code); }, find: async function (x) {
      return (await get('gmt_custody?select=no,kind,holder_name,branch_key,items,status&no=eq.' + E(x.code.toUpperCase()) + '&limit=1')).map(function (c) { var ok = own(c.branch_key); return { t: c.kind === 'maintenance' ? 'صيانة' : 'وديعة', title: c.no + (ok ? ' · ' + (c.holder_name || '') : ''), tag: tag(c.status === 'open' ? 'لسّا برّا' : 'مسكّرة', c.status !== 'open' || undefined), body: ok ? lines(arr(c.items)) : '', acts: ok ? [a('سجلّ الودائع', 'pos.html?go=custody', 1)] : [] }; });
    } }
  };
  /* مين أوّل حسب الصفحة */
  var ORDER = { 'orders.html': ['order', 'transfer'], 'purchase.html': ['parcel', 'purchase', 'cargo'], 'مستودع.html': ['purchase', 'transfer', 'parcel'], 'guarantee.html': ['warranty', 'serial'], 'guarantee_admin.html': ['warranty', 'serial'] }, BASE = ['sale', 'product', 'serial', 'order', 'transfer', 'parcel', 'purchase', 'cargo', 'warranty', 'custody'];

  function parse(code) {
    var x = { code: code, alts: [code], serial: code, pid: '', wid: '', sale: '', order: '' }, m;
    if (/^https?:\/\//i.test(code)) {   /* رمز QR من ملصقاتنا */
      x.alts = []; x.serial = ''; if ((m = /guarantee\.html\?(?:.*&)?w=([\w-]+)/i.exec(code))) x.wid = m[1];
      else if ((m = /([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/i.exec(code))) x.pid = m[1].toLowerCase();
      return x;
    }
    if ((m = /^(?:IN-([\x21-\x7e]{1,3})|OR)-(\d\d)(\d\d)(\d{4})(\d{6})$/i.exec(code))) { var no = m[2] + '-' + m[3] + '-' + m[4] + '#' + m[5]; if (m[1]) x.sale = m[1] + ' ' + no; else x.order = no; }   /* gmt-code128.js */
    var W = g.GMTWedge && g.GMTWedge.alts ? g.GMTWedge.alts(code) : { codes: [code] }; x.alts = W.codes.slice(); var sn = g.GMTWedge && g.GMTWedge.serial ? g.GMTWedge.serial(code) : W.serial; if (sn) x.serial = sn;
    if (g.GMTOldCodes) { var o = String(g.GMTOldCodes.to(code)); if (x.alts.indexOf(o) < 0) x.alts.push(o); }
    return x;
  }

  function wrap(h, code) { return '<div data-scan-card>' + h + '<div style="margin-top:12px;color:#5b6472;font-size:13px">انقرأ: <b dir="ltr" style="overflow-wrap:anywhere">' + esc(code) + '</b> · امسح التاني على طول</div></div>'; }
  function paint(h, code) {
    if (M && M.el && M.el.isConnected) { M.setBody(wrap(h, code)); return; }
    M = g.GMTModal.open({ title: 'المسحة', body: wrap(h, code), size: 'sm', id: 'gmt-scancard', onClose: function () { M = null; seq++; } });
    M.el.addEventListener('gmt-scan', function (e) { e.preventDefault(); show(e.detail.code); });
    M.el.addEventListener('click', act);
  }
  /* نفس الصفحة ⇒ بيفتح مكانه بلا تحميل جديد */
  function act(e) {
    var t = function (n) { return e.target.closest('[' + n + ']'); }, b, here = function (fn) { e.preventDefault(); var m = M; if (m) m.close(); fn(); };
    if ((b = t('data-sc-alt'))) { draw(+b.getAttribute('data-sc-alt')); return; }
    if ((b = t('data-sc-basket'))) { var r = g.GMTBasket.add(b.getAttribute('data-sc-basket'), 1, 'scanner'); b.textContent = r && r.ok ? 'بسلّة المسح: ' + r.qty : 'ما انضاف، جرّب من سلّة المسح'; if (r && r.ok) snd('scan'); return; }
    if ((b = t('data-sc-sell')) && typeof g.posWedge === 'function') { var c = b.getAttribute('data-sc-sell'); here(function () { g.posWedge(c, true); }); return; }
    if ((b = t('data-sc-pid')) && typeof g.openDetailModal === 'function' && page() === 'inventory.html') { var p = b.getAttribute('data-sc-pid'); here(function () { g.openDetailModal(p); }); return; }
    if ((b = t('data-sc-order'))) { var o = doc.getElementById('card-' + b.getAttribute('data-sc-order')); if (o && o.getClientRects().length) here(function () { o.scrollIntoView({ block: 'center' }); o.style.outline = '3px solid #f59e0b'; setTimeout(function () { o.style.outline = ''; }, 4000); }); return; }
    if (t('data-sc-incoming') && typeof g.openIncomingTransfers === 'function') { here(function () { g.openIncomingTransfers(); }); return; }
    if ((b = t('data-sc-parcel')) && typeof g.openEuParcels === 'function') { var k = b.getAttribute('data-sc-parcel'); here(function () { g.openEuParcels(k); }); }
  }
  function draw(i) {
    var h = HITS[i], code = HITS.code;
    paint('<div style="font-size:12.5px;font-weight:800;color:#5b6472">' + esc(h.t) + '</div><div style="font-weight:900;font-size:17px;overflow-wrap:anywhere">' + esc(h.title) + '</div>' + (h.sub ? '<div style="color:#5b6472;overflow-wrap:anywhere">' + esc(h.sub) + '</div>' : '') + (h.tag || '') + '<div style="margin-top:10px">' + (h.body || '') + '</div>' +
      (h.acts.length ? '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">' + h.acts.join('') + '</div>' : '') +
      (HITS.length > 1 ? '<div style="margin-top:14px;border-top:1px solid #e5e7eb;padding-top:10px"><b>كمان طلع بنفس الباركود</b><div style="display:flex;flex-direction:column;gap:6px;margin-top:6px">' + HITS.map(function (o, j) { return j === i ? '' : '<button type="button" data-sc-alt="' + j + '" style="' + WH + ';justify-content:flex-start;text-align:start">' + esc(o.t + ': ' + o.title) + '</button>'; }).join('') + '</div></div>' : ''), code);
    guide(h);
  }
  /* (LNS-F47) الصور الإرشادية من الاستلام: للموظّفين بس */
  function guide(h) {
    if (!h.pid) return; var go = function () { var b = doc.querySelector('[data-scan-card]'); if (b && HITS.indexOf(h) >= 0) g.GMTGuidePhoto.strip(b, h.pid, h.title); };
    if (g.GMTGuidePhoto) return go(); var s = doc.createElement('script'); s.src = 'gmt-guidephoto.js?v=20261215b1232'; s.onload = go; doc.head.appendChild(s);
  }
  async function show(code) {
    code = String(code || '').trim(); if (!code || !g.GMTModal) return; var my = ++seq, x = parse(code), pre = ORDER[page()] || [], ids = (x.serial !== code && x.serial ? ['serial'].concat(pre.filter(function (k) { return k !== 'serial'; })) : pre), bad = []; ids = ids.concat(BASE.filter(function (k) { return ids.indexOf(k) < 0; }));
    paint('<div role="status" style="font-weight:800;padding:16px 0">عم دوّر عليه…</div>', code);
    try { await cols(); } catch (_) { /* بلا أسماء الفروع: باقي العقد بتكمّل */ }
    var R = await Promise.all(ids.map(function (k) { if (!NODES[k].when(x)) return []; return NODES[k].find(x).catch(function (e) { bad.push(NODES[k].n); console.warn('[scan]', k, e && e.message); return []; }); }));
    if (my !== seq) return; HITS = [].concat.apply([], R); HITS.code = code;
    if (HITS.length) { snd('scan'); draw(0); return; }
    snd('warn');
    if (bad.length) paint('<div style="font-weight:900;font-size:17px">ما قدرت كمّل البحث</div><p style="margin:6px 0 0">ما وصلت لـ' + esc(bad.join(' و')) + '. تأكّد من النت وامسحه من جديد.</p>', code);
    else paint('<div style="font-weight:900;font-size:17px">هالباركود مو معروف عنّا</div><p style="margin:6px 0 0">دوّرت عليه بالمنتجات وأرقام القطع والأوردرات والشحنات والكفالات. إذا منتج جديد، اربط باركوده من صفحته بالجرد.</p>', code);
  }
  g.GMTScanCard = { show: show, NODES: NODES, parse: parse };
})(window);
