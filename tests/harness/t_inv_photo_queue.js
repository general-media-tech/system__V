// (INV-D05 · المالك seq 993/994 «المنتجات التي تحتاج إلى تصوير … لوحة متابعة التصوير … نسبة اكتمال الأرشيف البصري … تخزين نوع كل صورة ومصدرها وتاريخها»)
//  ① العدّادات: بلا صورة · نت فقط · صورتنا بلا تصنيف · علبة فقط · مكتملة · وصلت بفاتورة وما تصوّرت — بس اللي بالمخزن
//  ② 📸 صوّر ⇐ النوع ⇐ أساسية ⇐ PATCH (image_url · images · image_meta) + سطر سجلّ — والأساسية ما بتتغيّر إذا ما انختارت
//  ③ تصنيف صورة موجودة · ⭐ اعتمادها أساسية · «✔️ تمّ تصويره» ورجوعه · ④ بطاقة المنتج: «📸 يحتاج تصوير» بتفتح اللوحة عليه
//  ⑤ بحث · قسم · Excel · Esc · ٣٩٠px بلا تمرير أفقي · زرّ «📸 التصوير (N)» بوضع المنتجات
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const ST = 'https://ysawzwtmodkqqbqoiojj.supabase.co/storage/v1/object/public/products-images/';
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
(async () => {
  await H.seed();
  const own = ST + 'own1.jpg', box = ST + 'box1.jpg', act = ST + 'act1.jpg', net = ST + 'catalog/x/net1.jpg';
  await H.call('/rest/v1/products', [
    { name: 'PQ بلا صورة', barcode: 'PQ001', price: 10, haleb: 2, brand: 'Canon', category: 'عدسات' },
    { name: 'PQ نت فقط', barcode: 'PQ002', price: 10, haleb: 1, image_url: net, images: [net], brand: 'Sigma', category: 'عدسات' },
    { name: 'PQ صورتنا', barcode: 'PQ003', price: 10, haleb: 1, image_url: own, images: [own], category: 'إضاءة' },
    { name: 'PQ علبة', barcode: 'PQ004', price: 10, haleb: 1, image_url: box, images: [box, net], image_meta: { [box]: { k: 'box', src: 'own' } }, category: 'إضاءة' },
    { name: 'PQ مكتمل', barcode: 'PQ005', price: 10, haleb: 1, image_url: act, images: [act], image_meta: { [act]: { k: 'actual', src: 'own' } }, category: 'إضاءة' },
    { name: 'PQ صفر مخزون', barcode: 'PQ006', price: 10, category: 'إضاءة' },
    { name: 'PQ واصل', barcode: 'PQ007', price: 10, daraa: 3, category: 'إضاءة' }]);
  let D = await H.call('/__dump', undefined, 'GET'); const P = D.products || [], id = b => (P.find(x => x.barcode === b) || {}).id;
  await H.call('/rest/v1/import_log', [{ inv_number: 'PUR-PQ7', inv_type: 'instant', status: 'arrived', created_at: new Date().toISOString(), transfer_moved: {}, items_snapshot: [{ id: id('PQ007'), name: 'PQ واصل', qty: 3 }] }]);

  const o = await H.open('inventory.html', { w: 390, h: 860, mobile: true, wait: 6000, init: H.ADMIN_INIT });
  const pg = o.pg; const ups = [];
  await o.ctx.route('**/storage/v1/object/products-images/**', r => { ups.push(r.request().url()); r.fulfill({ status: 200, contentType: 'application/json', body: '{"Key":"x"}' }); });
  await pg.waitForFunction(() => window.GMTPhotoBoard && window.allProducts && allProducts.some(p => p.barcode === 'PQ007'), null, { timeout: 10000 }).catch(() => {});
  await pg.evaluate(() => { try { switchAppMode('products'); } catch (_) {} }); await sleep(600);
  /* الشريط مخفيّ بالموبايل (متل «بحاجة مراجعة») ⇐ الوصول من «المزيد» */
  const btn = await pg.evaluate(() => { const b = document.getElementById('photo-btn'); const mo = [...document.querySelectorAll('.more-action-btn')].find(x => /openPhotoBoard/.test(x.getAttribute('onclick') || ''));
    return b ? { disp: b.style.display, n: (document.getElementById('photo-n') || {}).textContent, more: !!mo } : null; });
  ok(btn && btn.disp !== 'none' && /\(\s*\d+\s*\)/.test(btn.n || '') && btn.more, '⑤ زرّ «📸 التصوير (N)» بوضع المنتجات + بـ«المزيد» للموبايل: ' + JSON.stringify(btn));

  await pg.evaluate(() => openPhotoBoard()); await sleep(1500);
  const cnt = () => pg.evaluate(() => { const g = k => Number(((document.querySelector('#photo-board [data-pb-n="' + k + '"]') || {}).textContent) || -1);
    return { none: g('none'), ref: g('ref'), own: g('own'), box: g('box'), done: g('done'), arrived: g('arrived'), pct: (document.querySelector('#photo-board [data-pb-pct]') || {}).textContent, modal: !!document.querySelector('#photo-board[data-gmt-modal]') }; });
  let c = await cnt();
  /* القاعدة فيها منتجات البذرة كمان ⇒ تحقّق مستقلّ بالصفحة بنفس القاعدة */
  const ind = await pg.evaluate(() => { const keys = columns.filter(x => x.includeInTotal && x.isBranch && !x.isTransit).map(x => x.key);
    const b = allProducts.filter(p => !p._is_offer && keys.some(k => Number(p[k]) > 0)); const r = {}; b.forEach(p => { const s = GMTPhotoBoard.statusOf(p); r[s] = (r[s] || 0) + 1; }); r.total = b.length; return r; });
  ok(c.modal && c.none === (ind.none || 0) && c.ref === (ind.ref || 0) && c.own === (ind.own || 0) && c.box === (ind.box || 0) && c.done === (ind.done || 0), '① العدّادات = الحساب المستقلّ (بس اللي بالمخزن): ' + JSON.stringify(c) + ' ' + JSON.stringify(ind));
  const st = await pg.evaluate(() => ['PQ001', 'PQ002', 'PQ003', 'PQ004', 'PQ005', 'PQ006'].map(b => GMTPhotoBoard.statusOf(allProducts.find(p => p.barcode === b))));
  ok(st.join(',') === 'none,ref,own,box,done,none', '① حالة كلّ منتج: ' + st.join(','));
  ok(c.arrived >= 1, '① «🧾 وصلت بفاتورة وما تصوّرت» فيها PQ007: ' + c.arrived);
  ok(Math.round(ind.done / ind.total * 100) + '٪' === c.pct, '① نسبة الاكتمال: ' + c.pct);
  const z = await pg.evaluate(() => !document.querySelector('#photo-board [data-pb-row="' + allProducts.find(p => p.barcode === 'PQ006').id + '"]'));
  await pg.evaluate(() => document.querySelector('#photo-board [data-pb-st="arrived"]').click()); await sleep(400);
  const arr = await pg.evaluate(() => [...document.querySelectorAll('#photo-board [data-pb-row]')].map(r => r.querySelector('.pb-nm').textContent + '|' + r.innerText.includes('PUR-PQ7')));
  ok(z && arr.length === 1 && arr[0] === 'PQ واصل|true', '① فلتر «وصلت بفاتورة» + رقم الفاتورة · اللي مخزونه صفر مو بالقائمة: ' + JSON.stringify(arr));

  /* ② صوّر ⇐ «العلبة» ⇐ أساسية */
  await pg.evaluate(() => document.querySelector('#photo-board [data-pb-st="none"]').click()); await sleep(300);
  const pid1 = id('PQ001');
  const [fc] = await Promise.all([pg.waitForEvent('filechooser', { timeout: 5000 }), pg.evaluate(i => document.querySelector('#photo-board [data-pb-shot="' + i + '"]').click(), pid1)]);
  await fc.setFiles({ name: 'box.png', mimeType: 'image/png', buffer: PNG }); await sleep(500);
  const ed = await pg.evaluate(() => { const e = document.querySelector('#photo-board [data-pb-edit]'); return e ? { kinds: e.querySelectorAll('[data-pb-k]').length, main: e.querySelector('[data-pb-main]').checked, on: (e.querySelector('[data-pb-k].on') || {}).getAttribute && e.querySelector('[data-pb-k].on').getAttribute('data-pb-k') } : null; });
  ok(ed && ed.kinds === 7 && ed.main && ed.on === 'actual', '② بعد الصورة: ٧ أنواع (الافتراضي «القطعة الفعلية») + «اعتمدها أساسية» مأشّرة لأنّه ما إله أساسية: ' + JSON.stringify(ed));
  await pg.evaluate(() => { const e = document.querySelector('#photo-board [data-pb-edit]'); e.querySelector('[data-pb-k="box"]').click(); e.querySelector('[data-pb-save]').click(); }); await sleep(1500);
  D = await H.call('/__dump', undefined, 'GET'); let p1 = (D.products || []).find(x => x.id === pid1) || {}; const m1 = p1.image_meta || {}; const u1 = p1.image_url || '';
  ok(ups.length === 1 && /products-images\/photos\//.test(ups[0]) && u1 && (p1.images || [])[0] === u1 && m1[u1] && m1[u1].k === 'box' && m1[u1].src === 'own' && m1[u1].at, '② انرفعت لـphotos/ وصارت الأساسية + نوعها «علبة» ومصدرها «صوّرناها» وتاريخها: ' + JSON.stringify({ ups: ups.length, u1: u1.slice(-30), m: m1[u1] }));
  const au = (D.gmt_audit || []).filter(a => a.action === 'photo_add' && String(a.entity_id) === String(pid1));
  ok(au.length === 1, '② سطر بالسجلّ (photo_add): ' + au.length);
  const st1 = await pg.evaluate(i => GMTPhotoBoard.statusOf(allProducts.find(p => p.id === i)), pid1);
  ok(st1 === 'box', '② الحالة صارت «علبة فقط — بدها صورة فعلية» (مو مكتملة): ' + st1);

  /* ② صورة تانية «فعلية» بلا أساسية ⇐ الأساسية ما بتتغيّر */
  await pg.evaluate(() => document.querySelector('#photo-board [data-pb-st=""]').click()); await sleep(300);
  await pg.evaluate(i => { const s = document.querySelector('#photo-board [data-pb-q]'); s.value = 'PQ001'; s.dispatchEvent(new Event('input', { bubbles: true })); }, pid1); await sleep(600);
  const [fc2] = await Promise.all([pg.waitForEvent('filechooser', { timeout: 5000 }), pg.evaluate(i => document.querySelector('#photo-board [data-pb-shot="' + i + '"]').click(), pid1)]);
  await fc2.setFiles({ name: 'a.png', mimeType: 'image/png', buffer: PNG }); await sleep(500);
  await pg.evaluate(() => { const e = document.querySelector('#photo-board [data-pb-edit]'); e.querySelector('[data-pb-main]').checked = false; e.querySelector('[data-pb-save]').click(); }); await sleep(1500);
  D = await H.call('/__dump', undefined, 'GET'); p1 = (D.products || []).find(x => x.id === pid1) || {};
  const u2 = (p1.images || [])[1] || '';
  ok(p1.image_url === u1 && (p1.images || []).length === 2 && (p1.image_meta || {})[u2] && p1.image_meta[u2].k === 'actual', '② «فعلية» بلا «أساسية» ⇐ الأساسية ضلّت العلبة (seq 993 «لا تتغير تلقائياً») والجديدة بالآخر: ' + JSON.stringify((p1.images || []).map(u => u.slice(-18))));
  const st2 = await pg.evaluate(i => GMTPhotoBoard.statusOf(allProducts.find(p => p.id === i)), pid1);
  ok(st2 === 'done', '② صار عنده صورة فعلية ⇐ مكتمل: ' + st2);

  /* ③ ⭐ اعتماد الفعلية أساسية */
  await pg.evaluate(i => document.querySelector('#photo-board [data-pb-img="' + i + '"][data-pb-i="1"]').click(), pid1); await sleep(400);
  await pg.evaluate(() => document.querySelector('#photo-board [data-pb-edit] [data-pb-setmain]').click()); await sleep(1200);
  D = await H.call('/__dump', undefined, 'GET'); p1 = (D.products || []).find(x => x.id === pid1) || {};
  ok(p1.image_url === u2 && p1.images[0] === u2 && p1.images.includes(u1), '③ ⭐ اعتمدها أساسية ⇐ image_url والأولى بالصور = الفعلية والعلبة ضلّت: ' + (p1.image_url || '').slice(-18));

  /* ③ تصنيف صورة موجودة (صورتنا بلا نوع ⇐ فعلية) */
  const pid3 = id('PQ003');
  await pg.evaluate(() => { const s = document.querySelector('#photo-board [data-pb-q]'); s.value = 'PQ003'; s.dispatchEvent(new Event('input', { bubbles: true })); }); await sleep(600);
  await pg.evaluate(i => document.querySelector('#photo-board [data-pb-img="' + i + '"][data-pb-i="0"]').click(), pid3); await sleep(400);
  await pg.evaluate(() => document.querySelector('#photo-board [data-pb-edit] [data-pb-k="actual"]').click()); await sleep(1200);
  D = await H.call('/__dump', undefined, 'GET'); const p3 = (D.products || []).find(x => x.id === pid3) || {};
  ok(p3.image_meta && p3.image_meta[own] && p3.image_meta[own].k === 'actual' && p3.image_url === own, '③ «صورتنا بلا تصنيف» ⇐ «القطعة الفعلية» (الصورة نفسها ما تغيّرت): ' + JSON.stringify(p3.image_meta && p3.image_meta[own]));
  ok((D.gmt_audit || []).some(a => a.action === 'photo_kind' && String(a.entity_id) === String(pid3)), '③ سطر سجلّ photo_kind');

  /* ③ «✔️ تمّ تصويره» ورجوعه */
  const pid2 = id('PQ002');
  await pg.evaluate(() => { const s = document.querySelector('#photo-board [data-pb-q]'); s.value = 'PQ002'; s.dispatchEvent(new Event('input', { bubbles: true })); }); await sleep(600);
  await pg.evaluate(i => document.querySelector('#photo-board [data-pb-done="' + i + '"]').click(), pid2); await sleep(1200);
  D = await H.call('/__dump', undefined, 'GET'); let p2 = (D.products || []).find(x => x.id === pid2) || {};
  const s2 = await pg.evaluate(i => GMTPhotoBoard.statusOf(allProducts.find(p => p.id === i)), pid2);
  ok(p2.image_meta && p2.image_meta.__done && p2.image_meta.__done.at && s2 === 'done', '③ «✔️ تمّ تصويره» ⇐ __done ومكتمل: ' + s2);
  await pg.evaluate(i => document.querySelector('#photo-board [data-pb-undone="' + i + '"]').click(), pid2); await sleep(1200);
  D = await H.call('/__dump', undefined, 'GET'); p2 = (D.products || []).find(x => x.id === pid2) || {};
  ok(!(p2.image_meta || {}).__done && await pg.evaluate(i => GMTPhotoBoard.statusOf(allProducts.find(p => p.id === i)), pid2) === 'ref', '③ «↶ رجّعه للقائمة» ⇐ رجع «صور نت فقط»');

  /* ⑤ قسم · Excel · ٣٩٠ · Esc */
  await pg.evaluate(() => { const s = document.querySelector('#photo-board [data-pb-q]'); s.value = ''; s.dispatchEvent(new Event('input', { bubbles: true })); }); await sleep(500);
  await pg.evaluate(() => { const s = document.querySelector('#photo-board [data-pb-cat]'); s.value = 'عدسات'; s.dispatchEvent(new Event('change', { bubbles: true })); }); await sleep(400);
  const cat = await pg.evaluate(() => [...document.querySelectorAll('#photo-board [data-pb-row] .pb-nm')].map(x => x.textContent));
  ok(cat.length >= 1 && cat.every(n => /PQ بلا صورة|PQ نت فقط/.test(n) || !/^PQ/.test(n)) && !cat.some(n => /PQ صورتنا|PQ علبة/.test(n)), '⑤ فلتر القسم «عدسات»: ' + cat.filter(n => /^PQ/.test(n)).join('، '));
  const [dl] = await Promise.all([pg.waitForEvent('download', { timeout: 5000 }).catch(() => null), pg.evaluate(() => document.querySelector('#photo-board [data-pb-csv]').click())]);
  const csvTxt = dl ? require('fs').readFileSync(await dl.path(), 'utf8') : '';
  ok(/المنتج,الباركود/.test(csvTxt) && /PQ نت فقط/.test(csvTxt) && !/PQ علبة/.test(csvTxt), '⑤ ⬇️ Excel بالمعروض (فلتر القسم): ' + csvTxt.split('\n').length + ' سطر');
  const ov = await pg.evaluate(() => { const b = document.querySelector('#photo-board .pb-box'); return b.scrollWidth - b.clientWidth; });
  ok(ov <= 2, '⑤ ٣٩٠px بلا تمرير أفقي: ' + ov);
  await pg.keyboard.press('Escape'); await sleep(300);
  ok(!(await pg.evaluate(() => !!document.getElementById('photo-board'))), '⑤ Esc ⇐ رجوع');

  /* ④ بطاقة المنتج */
  const pid7 = id('PQ007');
  await pg.evaluate(i => openDetailModal(i), pid7); await sleep(800);
  const bd = await pg.evaluate(() => { const b = document.querySelector('#detail-modal-body [data-photo-need]'); return b ? b.textContent.trim() : ''; });
  ok(/يحتاج تصوير/.test(bd) && /بلا صورة/.test(bd), '④ بطاقة المنتج: «📸 يحتاج تصوير — بلا صورة»: ' + bd);
  await pg.evaluate(() => document.querySelector('#detail-modal-body [data-photo-need]').click()); await sleep(700);
  const only = await pg.evaluate(() => [...document.querySelectorAll('#photo-board [data-pb-row]')].map(r => r.querySelector('.pb-nm').textContent));
  ok(only.length === 1 && only[0] === 'PQ واصل', '④ بتفتح اللوحة على المنتج نفسه: ' + JSON.stringify(only));
  await pg.evaluate(i => openDetailModal(i), id('PQ005')); await sleep(600);
  ok(!(await pg.evaluate(() => !!document.querySelector('#detail-modal-body [data-photo-need]'))), '④ المكتمل ما إله تنبيه');

  const errs = o.errs.filter(e => !/favicon|404|Failed to load resource|ERR_/.test(e));
  ok(errs.length === 0, 'بلا أخطاء JS: ' + errs.slice(0, 3).join(' | '));
  await o.browser.close();
  console.log(fails ? `FAIL ${fails} · PASS ${pass}` : `ALL PASS (${pass})`);
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
