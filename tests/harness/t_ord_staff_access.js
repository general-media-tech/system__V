// (ORD-F53 · seq 2457) موظّف النقطة بالأوردرات: إضافة · شحن · تحصيل — بلا تعديل ولا حذف · (seq 2458) التحصيل ما بيقرا عمود مو موجود
const H = require('./h.js'); let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const O = (id, x) => Object.assign({ id, name: 'زبون ' + id, phone: '093000000' + id, address: 'درعا', product: 'كاميرا', qty: 1, price: 100, branch: 'درعا', status: 'pending', serial_code: 'G-' + id, created_at: new Date().toISOString(), updated_at: new Date().toISOString() }, x);
async function open(init) { const o = await H.open('orders.html', { init, w: 390, h: 844, wait: 6000 }); return o; }
(async () => {
  await H.seed(); await H.call('/rest/v1/gmt_orders', [O(501, {}), O(502, { status: 'shipped', shipping_company: 'القدموس', branch: 'حلب' }), O(503, { status: 'delivered', name: '', invoice_id: 'inv-1', invoice_number: '77' })]);
  const s = await open(H.STAFF_INIT), bad = []; s.pg.on('request', r => { if (/select=center_name/.test(r.url())) bad.push(r.url()); });
  const a = await s.pg.evaluate(async () => { const T = async f => { try { await f(); return 'ok'; } catch (e) { return e.message; } }; const asked = []; GMTRole.requireAdmin = async w => { asked.push(w); return false; };
    const vis = q => [...document.querySelectorAll(q)].filter(x => x.offsetParent).length;
    const r = { staff: document.documentElement.classList.contains('ord-staff'), n: orders.length, edit: vis('[data-adm-only]'), all: document.querySelectorAll('[data-adm-only]').length, br: document.getElementById('filter-branch').value, brs: [...document.getElementById('filter-branch').options].length };
    await openEditModal(501); r.modal = !document.getElementById('editModal').classList.contains('hidden'); await requestConfirm(501, 'delete'); r.asked = asked.join(' · ');
    r.price = await T(() => sbUpdate(501, { price: 5 })); r.del = await T(() => sbDelete(501)); r.fill = await T(() => sbUpdate(503, { name: 'اسم جديد' })); r.same = await T(() => sbUpdate(501, { name: 'زبون 501', status: 'prepared' }));
    r.ship = await T(() => sbUpdate(501, { status: 'shipped', shipping_company: 'القدموس', tracking_number: 'T1' })); r.coll = await T(() => sbUpdate(502, { status: 'completed' })); r.add = await T(() => sbInsert({ name: 'جديد', phone: '0999', product: 'x', price: 1, status: 'pending', branch: 'درعا' })); return r; });
  ok(a.staff && a.all > 0 && a.edit === 0, 'أزرار التعديل مخفية عن الموظّف (' + a.all + ' بالصفحة · ظاهر ' + a.edit + ')');
  ok(!a.modal && /تعديل الأوردر/.test(a.asked) && /حذف الأوردر/.test(a.asked), 'التعديل والحذف بيطلبوا دخول الأدمن: ' + a.asked);
  ok(/السعر|قيمة الطلب/.test(a.price) && /للأدمن/.test(a.price) && /للأدمن/.test(a.del), 'مكان الكتابة بيرفض كمان: ' + a.price + ' | ' + a.del);
  ok(a.fill === 'ok' && a.same === 'ok', 'خانة فاضية بتتعبّى، وحفظ نفس القيمة مو تعديل ' + a.fill + ' ' + a.same);
  ok(a.ship === 'ok' && a.coll === 'ok' && a.add === 'ok', 'شحن · تحصيل · إضافة شغّالين ' + [a.ship, a.coll, a.add]); ok(a.br === 'درعا' && a.brs > 1, 'بيفتح على فرعه وبيقدر يبدّل: ' + a.br);
  const db = await H.call('/rest/v1/gmt_orders?select=id,price,status,name&id=in.(501,502,503)', undefined, 'GET'); const g = i => db.find(x => +x.id === i) || {}; ok(+g(501).price === 100 && g(501).status === 'shipped' && g(502).status === 'completed', 'بالقاعدة: السعر ما تغيّر والحالات انحفظت');
  const e = s.errs.filter(x => !/Failed to load|favicon|status of|ERR_/.test(x)); ok(!e.length && !bad.length, 'بلا أخطاء JS وبلا قراءة center_name ' + e.slice(0, 2)); await s.browser.close();
  const m = await open(H.ADMIN_INIT); const b = await m.pg.evaluate(async () => { await openEditModal(503); const r = { staff: document.documentElement.classList.contains('ord-staff'), modal: !document.getElementById('editModal').classList.contains('hidden') }; try { await sbUpdate(501, { price: 90 }); r.p = 'ok'; } catch (x) { r.p = x.message; } return r; }); await m.browser.close();
  ok(!b.staff && b.modal && b.p === 'ok', 'الأدمن متل ما كان: ' + JSON.stringify(b));
  const src = require('fs').readFileSync(require('path').join(__dirname, '../../orders.html'), 'utf8'); ok(!/select=center_name/.test(src), 'ما في قراءة لعمود center_name بالأوردرات');
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('✘ ' + e.stack.slice(0, 400)); process.exit(1); });
