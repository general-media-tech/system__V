// (INV-X13 · SH-D07 · seq A1939) المجموعات والتصنيفات والاستيراد بالجرد: كلّ دالّة فعل + حالة سلبيّة، و«تمّ» ما بتطلع إلا إذا انحفظ.
// saveGroupCreate · gmSaveGroup · gmApplyAssign · gmSetProdGroup · gmOpenProdGroupModal · gmConfirmDeleteGroup · gmCatDelete · importJsonData · importExcelData · saveBulkImages · openMissingReport · stHandleSignatureFile
const H = require('./h.js');
let pass = 0, fails = 0;
const ok = (c, m) => { if (c) { pass++; console.log('  ✔', m); } else { fails++; console.log('  ✘', m); } };
const get = q => H.call('/rest/v1/' + q, undefined, 'GET');
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
(async () => {
  await H.seed();
  const mk = (name, o) => Object.assign({ name, barcode: 'G' + name.length + Math.random().toString().slice(2, 9), price: 10, haleb: 1, daraa: 1, group_name: '', category: '' }, o);
  const [A, B, C, D] = await H.call('/rest/v1/products', [mk('عدسة سيغما'), mk('حقيبة ظهر'), mk('ميكروفون رود'), mk('بطارية شاهد', { group_name: "ثابتة's", category: 'تصنيف شاهد' })]);
  const [T1, T2] = await H.call('/rest/v1/branch_stock_transfers', ['TRF-SG1', 'TRF-SG2'].map(n => ({ transfer_number: n, from_branch: 'haleb', from_branch_name: 'حلب', to_branch: 'homs', to_branch_name: 'حمص', status: 'pending', created_at: new Date().toISOString() })));
  const { browser, pg, errs } = await H.open('inventory.html', { w: 1366, h: 900, wait: 5000, mobile: false, init: H.ADMIN_INIT });
  let down = false;
  await pg.route(/\/rest\/v1\/products(\?|$)/, r => down && r.request().method() !== 'GET' ? r.fulfill({ status: 403, contentType: 'application/json', body: '{"message":"permission denied"}' }) : r.fallback());
  await pg.route(/\/storage\/v1\/object\//, r => r.request().method() === 'GET' ? r.fulfill({ status: 200, contentType: 'image/png', body: PNG }) : r.fulfill({ status: 200, contentType: 'application/json', body: '{"Key":"x"}' }));
  await pg.evaluate(async () => { window.__m = [];
    GMTAsk.confirm = async m => { __m.push(String(m)); return window.__yes !== false; }; GMTAsk.alert = async m => { __m.push(String(m)); };
    if (window.GMTAuth) GMTAuth.ask = async () => true;
    const t0 = showToast; showToast = window.showToast = function (m) { __m.push(String(m)); return t0.apply(this, arguments); }; await gmLoad(); });
  const act = async (f, a) => { await pg.evaluate(() => { __m.length = 0; }); await pg.evaluate(f, a); await pg.waitForTimeout(500); return pg.evaluate(() => __m.join(' | ')); };
  const row = async p => (await get('products?id=eq.' + p.id + '&select=*'))[0];
  const count = async () => (await get('products?select=id&limit=2000')).length;
  const shown = p => pg.evaluate(id => [allProducts, gmAllProducts].map(L => (L.find(x => x.id === id) || {}).group_name || '').join('/'), p.id);
  const n0 = await count(); let m;

  /* saveGroupCreate */
  const create = (name, ids) => act(async ([n, ids]) => { document.getElementById('gc-name').value = n; gcSelectedIds = new Set(ids); await saveGroupCreate(); await gmLoad(); }, [name, ids]);
  m = await create('أولى', [A.id, B.id]);
  ok((await row(A)).group_name === 'أولى' && (await row(B)).group_name === 'أولى' && !(await row(C)).group_name, 'saveGroupCreate: المختارين بس');
  m = await create('', [C.id]); ok(/اسم المجموعة/.test(m) && !(await row(C)).group_name, 'saveGroupCreate: اسم فاضي مرفوض');
  down = true; m = await create('كذبة', [C.id]); down = false;
  ok(/ما انحفظ/.test(m) && !/✅|بنجاح/.test(m) && await shown(C) === '/', 'saveGroupCreate: انرفض الحفظ ⇐ بيقولها والمعروض ما بيكذب: ' + m);

  /* gmSaveGroup */
  const ren = (o, n) => act(async ([o, n]) => { await gmOpenGroupModal(o); document.getElementById('gm-group-name-input').value = n; await gmSaveGroup(); }, [o, n]);
  down = true; m = await ren('أولى', 'فاشلة'); down = false;
  ok(!/✅/.test(m) && m && await shown(A) === 'أولى/أولى', 'gmSaveGroup: انرفض ⇐ ما في «تمّ»: ' + m);
  m = await ren('أولى', 'معدّلة'); ok((await row(A)).group_name === 'معدّلة' && (await row(B)).group_name === 'معدّلة' && /✅/.test(m), 'gmSaveGroup: الاسم الجديد عالمنتجين');
  m = await ren('معدّلة', ' '); ok((await row(A)).group_name === 'معدّلة' && /أدخل اسم/.test(m), 'gmSaveGroup: اسم فاضي مرفوض');
  await pg.evaluate(() => { window.__yes = false; gmCloseModal('gm-group-modal'); });
  m = await ren('معدّلة', "ثابتة's"); ok(/من قبل/.test(m) && (await row(A)).group_name === 'معدّلة', 'gmSaveGroup: اسم موجود ⇐ بيسأل قبل الدمج، و«لا» ما بتغيّر شي');
  await pg.evaluate(() => { window.__yes = true; gmCloseModal('gm-group-modal'); });

  /* gmApplyAssign */
  const asg = ids => act(async ids => { await gmOpenAssignModal('معدّلة'); gmAssignSelected = new Set(ids); await gmApplyAssign(); }, ids);
  down = true; m = await asg([A.id, B.id, C.id]); down = false; ok(!/✅/.test(m) && m && await shown(C) === '/', 'gmApplyAssign: انرفض ⇐ ما في «تمّ»: ' + m);
  m = await asg([A.id, C.id]);
  ok((await row(C)).group_name === 'معدّلة' && !(await row(B)).group_name && (await row(D)).group_name === "ثابتة's", 'gmApplyAssign: ج دخل · ب طلع · الشاهد ثابت');

  /* gmOpenProdGroupModal · gmSetProdGroup — والاسم فيه فاصلة علوية */
  await pg.evaluate(id => gmOpenProdGroupModal(id), B.id);
  ok(await pg.evaluate(() => { const t = document.querySelector('#gm-group-modal .modal-body').textContent; return t.includes('معدّلة') && t.includes("ثابتة's"); }), 'gmOpenProdGroupModal: بتعرض المجموعات');
  await pg.evaluate(() => { __m.length = 0; [...document.querySelectorAll('#gm-group-modal .modal-body [onclick^="gmSetProdGroup"]')].find(e => e.textContent.includes("ثابتة's")).click(); }); await pg.waitForTimeout(600);
  ok((await row(B)).group_name === "ثابتة's", 'gmSetProdGroup: كبسة على مجموعة اسمها فيه فاصلة علوية بتشتغل');
  down = true; m = await act(async id => gmSetProdGroup(id, 'معدّلة'), B.id); down = false;
  ok(!/✅/.test(m) && m && await shown(B) === "ثابتة's/ثابتة's", 'gmSetProdGroup: انرفض ⇐ ما في «تمّ»: ' + m);
  await pg.evaluate(async () => { try { gmCloseModal('gm-group-modal'); } catch (_) {} await gmOpenGroupModal(); });
  ok(await pg.evaluate(() => !!document.getElementById('gm-group-name-input')), 'gmOpenProdGroupModal: نافذة «مجموعة جديدة» بترجع بخانة الاسم'); await pg.evaluate(() => gmCloseModal('gm-group-modal'));
  await pg.evaluate(() => { gmSwitchTab('groups'); [...document.querySelectorAll('#gm-groups-list [title="حذف"]')].find(b => b.getAttribute('onclick').includes('ثابتة')).click(); }); await pg.waitForTimeout(300);
  ok(/ثابتة's/.test(await pg.evaluate(() => document.getElementById('gm-confirm-title').textContent)), 'زرّ حذف مجموعة اسمها فيه فاصلة علوية بيفتح التأكيد');

  /* gmConfirmDeleteGroup */
  const del = g => act(async g => { await gmConfirmDeleteGroup(g); document.getElementById('gm-confirm-ok-btn').click(); await new Promise(r => setTimeout(r, 500)); }, g);
  down = true; m = await del('معدّلة'); down = false; ok(!/✅/.test(m) && m && (await row(A)).group_name === 'معدّلة' && await shown(A) === 'معدّلة/معدّلة', 'gmConfirmDeleteGroup: انرفض ⇐ ما في «تمّ»: ' + m);
  await del('معدّلة'); ok(!(await row(A)).group_name && !(await row(C)).group_name && (await row(D)).group_name === "ثابتة's" && await count() === n0, 'gmConfirmDeleteGroup: انفكّ الربط والمنتجات كلّها موجودة');

  /* gmCatDelete */
  await H.call('/rest/v1/products?id=eq.' + A.id, { category: 'تصنيف تجربة' }, 'PATCH'); await pg.evaluate(async () => { await loadProducts(); await gmLoad(); });
  await pg.evaluate(() => { window.__yes = false; }); await act(async () => gmCatDelete('تصنيف تجربة')); ok((await row(A)).category === 'تصنيف تجربة', 'gmCatDelete: «لا» ⇐ ما تغيّر شي');
  await pg.evaluate(() => { window.__yes = true; }); await act(async () => gmCatDelete('تصنيف تجربة'));
  ok(!(await row(A)).category && (await row(D)).category === 'تصنيف شاهد' && await count() === n0, 'gmCatDelete: التصنيف راح والمنتجات باقية');

  /* importJsonData */
  await pg.evaluate(() => { GMTAsk.prompt = async () => 'رصيد افتتاحي — اختبار'; });   /* استيراد بكمّيات ⇒ سبب إلزامي */
  const file = [{ name: 'استيراد ١', price: 5, barcode: 'IMP1', group: 'مستورد', branches: { haleb: 3 } }, { name: 'استيراد ٢', barcode: 'IMP2' }, { name: 'استيراد ٣' }];
  const imp = async txt => { await pg.evaluate(() => { __m.length = 0; pendingImportData = null; openImportModal(); }); await pg.setInputFiles('#f-json-file', { name: 'a.json', mimeType: 'application/json', buffer: Buffer.from(txt) }); await pg.waitForTimeout(300); await pg.evaluate(() => importJsonData()); await pg.waitForTimeout(500); return pg.evaluate(() => __m.join(' | ')); };
  down = true; m = await imp(JSON.stringify(file)); down = false; ok(await count() === n0 && /3 ما انحفظ/.test(m) && !/✅/.test(m), 'importJsonData: القاعدة رفضت ⇐ بيقول ما انحفظ: ' + m);
  m = await imp(JSON.stringify(file)); let i1 = (await get('products?barcode=eq.IMP1&select=*'))[0];
  ok(await count() === n0 + 3 && i1 && i1.haleb === 3 && i1.price === 5 && i1.group_name === 'مستورد' && !('group' in i1), 'importJsonData: ٣ منتجات انضافوا بكمّياتهم ومجموعتهم: ' + m);
  await H.call('/rest/v1/products?barcode=eq.IMP1', { price: 99, haleb: 8 }, 'PATCH'); m = await imp(JSON.stringify(file)); i1 = (await get('products?barcode=eq.IMP1&select=*'))[0];
  ok(await count() === n0 + 3 && i1.price === 99 && i1.haleb === 8 && /3 موجود/.test(m), 'importJsonData: نفس الملفّ مرّتين ⇐ لا تكرار ولا لمس للسعر والمخزون: ' + m);
  m = await imp('{تالف'); ok(await count() === n0 + 3 && /[؀-ۿ]/.test(m), 'importJsonData: ملفّ تالف ⇐ رسالة عربيّة بلا كتابة: ' + m);
  m = await imp('{"x":1}'); ok(await count() === n0 + 3 && !/✅/.test(m), 'importJsonData: شكل غلط ⇐ بلا كتابة');
  const bk = { _schema: 'gmt_inventory_backup', products: [Object.assign({}, await row(D), { price: 1, _branches: { haleb: 0 } }), { name: 'ناقص من النسخة', barcode: 'IMP9', _branches: { haleb: 4 } }] };
  m = await imp(JSON.stringify(bk)); const i9 = (await get('products?barcode=eq.IMP9&select=*'))[0]; ok(i9 && i9.haleb === 4 && (await row(D)).price === 10 && (await row(D)).haleb === 1, 'importJsonData: النسخة الكاملة بترجّع الناقص، والموجود ما بينلمس: ' + m);

  /* importExcelData */
  m = await act(async () => { excelHeaders = ['name', 'barcode', 'price']; excelRawData = [['إكسل ١', 'XL1', 12], ['إكسل ١', 'XL2', 13], ['', 'XL3', 1], ['استيراد ١', 'IMP1', 1]]; openImportModal(); showExcelPreview(excelHeaders, excelRawData); [['name', 0], ['barcode', 1], ['price', 2]].forEach(([k, i]) => { document.getElementById('map-' + k).value = i; }); await importExcelData(); });
  ok((await get('products?name=eq.' + encodeURIComponent('إكسل ١') + '&select=id')).length === 2 && (await get('products?barcode=eq.IMP1&select=price'))[0].price === 99 && /انضاف 2/.test(m) && /1 موجود/.test(m), 'importExcelData: اتنين جداد (نفس الاسم بباركودين) والموجود ثابت: ' + m);

  /* saveBulkImages */
  await pg.evaluate(() => openBulkImgModal()); await pg.waitForTimeout(1200);
  m = await act(async () => saveBulkImages()); ok(m && !(await row(A)).image_url, 'saveBulkImages: بلا صور ⇐ تنبيه بلا كتابة: ' + m);
  await pg.evaluate(async ([b, n1, n2]) => { const u = Uint8Array.from(atob(b), c => c.charCodeAt(0)); await handleBulkImgSelect([new File([u], n1 + '.png', { type: 'image/png' }), new File([u.slice()], n2 + '.png', { type: 'image/png' })]); }, [PNG.toString('base64'), 'عدسة سيغما', 'حقيبة ظهر']);
  await pg.waitForTimeout(1500); m = await act(async () => saveBulkImages()); await pg.waitForTimeout(800);
  ok((await row(A)).image_url && (await row(B)).image_url && !(await row(C)).image_url && !(await row(D)).image_url, 'saveBulkImages: الصورتين عالمنتجين الصحيحين بس: ' + m);
  await pg.evaluate(() => closeModal('bulk-img-modal'));

  /* openMissingReport */
  await pg.evaluate(async () => { await loadProducts(); openMissingReport(); }); await pg.waitForTimeout(500);
  const rep = await pg.evaluate(() => ({ t: document.getElementById('gmt-missing').textContent.replace(/\s+/g, ' '), img: allProducts.filter(p => !p.image_url && invHasStock(p)).length, grp: allProducts.filter(p => !p.group_name && invHasStock(p)).length }));
  const num = (l, n) => new RegExp(l + '\\D{0,4}' + n + '(?!\\d)|(?<!\\d)' + n + '\\D{0,4}' + l).test(rep.t);
  ok(num('بلا صورة', rep.img) && num('بلا مجموعة', rep.grp), 'openMissingReport: العدّادات = الحساب اليدوي: ' + [rep.img, rep.grp] + ' ' + rep.t.slice(0, 90)); await pg.evaluate(() => document.getElementById('gmt-missing').remove());

  /* stHandleSignatureFile */
  await H.call('/rest/v1/stock_transfer_items', [{ transfer_id: T1.id, product_id: A.id, product_name: 'عدسة سيغما', qty: 1 }]);
  const sig = (id, type, name) => act(async ([id, type, b]) => { await loadStockTransfers(); let e = document.getElementById('st-received-by'); if (!e) { e = document.createElement('input'); e.id = 'st-received-by'; document.body.appendChild(e); } e.value = 'مستلم تجربة'; const u = Uint8Array.from(atob(b), c => c.charCodeAt(0)); stHandleSignatureFile({ target: { files: [new File([u], 'x', { type })], value: 'x' } }, id); await new Promise(r => setTimeout(r, 3000)); }, [id, type, PNG.toString('base64')]);
  const tr = async t => (await get('branch_stock_transfers?id=eq.' + t.id + '&select=*'))[0];
  m = await sig(T1.id, 'application/pdf'); ok(/لازم يكون صورة/.test(m) && (await tr(T1)).status === 'pending', 'stHandleSignatureFile: ملفّ مو صورة ⇐ مرفوض والنقل ما تحرّك');
  m = await sig(T1.id, 'image/png'); const t1 = await tr(T1), t2 = await tr(T2);
  ok(t1.status === 'received' && String(t1.signature_url || '').includes(T1.id) && t2.status === 'pending' && !t2.signature_url, 'stHandleSignatureFile: التوقيع عالنقل الصحيح بس: ' + [t1.status, t2.status, m]);

  const bad = errs.filter(e => !/favicon|Failed to load resource|\[sbFetch\]|permission denied/.test(e)); ok(!bad.length, 'لا أخطاء JS: ' + JSON.stringify(bad.slice(0, 3)));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
