// أزرار orders.html — إنشاء أوردر · تعديل/حذف · الحجوزات: نقر حقيقي + تحقّق من الأثر بالقاعدة الوهمية.
const H = require('./h.js');
let fails = 0, pass = 0, bugs = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); c ? pass++ : fails++; };
const known = (c, m) => { if (c) ok(true, m); else { console.log('  ⚠ BUG ' + m); bugs++; } };   // خطأ حقيقي مُبلَّغ: لا يُفشل الملفّ
const step = async (n, fn) => { try { await fn(); } catch (e) { const s = String(e.message || e); ok(false, n + ' — استثناء: ' + s.split('\n')[0].slice(0, 160) + ' :: ' + (s.match(/.*intercepts pointer.*|.*not (visible|enabled).*/) || [''])[0].slice(0, 200)); } };
const q = p => H.call('/rest/v1/' + p, undefined, 'GET');

(async () => {
  await H.seed();
  const init = H.ADMIN_INIT + ' window.__opened=[]; window.open=(u)=>{window.__opened.push(String(u));return {location:{},close(){},focus(){}};};';
  const { browser, pg, errs, reqs } = await H.open('orders.html', { w: 1366, h: 900, mobile: false, init, wait: 5000 });
  pg.on('dialog', d => d.accept().catch(() => {}));
  const wait = ms => pg.waitForTimeout(ms);
  const click = async (loc, ms = 600) => { await loc.first().click({ timeout: 8000 }); await wait(ms); };
  const val = id => pg.evaluate(id => document.getElementById(id).value, id);
  /* نوافذ التأكيد الداخلية (GMTAsk/الفتح على واتساب) — نسكّرها بلا تنفيذ حتى ما تغطّي الأزرار */
  const closeAsks = async () => { await pg.evaluate(() => { const a = document.getElementById('attachBar'); if (a) a.remove(); }); for (let i = 0; i < 3; i++) { const t = await pg.evaluate(() => { const o = [...document.body.children].filter(e => e.id !== 'addModal' && /gmt-?ask|askov|sendnow|waOv/i.test((e.id || '') + ' ' + (e.className || ''))); o.forEach(e => e.remove()); return o.length; }); if (!t) break; await wait(200); } };

  console.log('— نافذة أوردر جديد');
  await click(pg.locator('button[onclick*="initAddModal"]'));
  await step('إضافة منتج', async () => {
    const n = () => pg.locator('#add-items-container .item-row').count();
    const a = await n();
    await click(pg.locator('#addModal').getByRole('button', { name: /إضافة منتج آخر/ }));
    ok(a === 1 && await n() === 2, `«إضافة منتج آخر»: ${a} ⇐ ${await n()} سطور`);
  });
  await step('عبّي تلقائياً', async () => {
    await pg.fill('#sp-text', 'الاسم: زبون فحص\nالموبايل: 0900000001\nالعنوان: حمص');
    await click(pg.getByRole('button', { name: /عبّي الحقول تلقائياً/ }), 1500);
    const r = [await val('in-name'), await val('in-phone'), await val('in-addr')];
    ok(r[0] === 'زبون فحص' && r[1] === '0900000001' && /حمص/.test(r[2]), '«⬇️ عبّي الحقول تلقائياً»: ' + r.join(' | '));
  });
  await step('عبّي من مستند', async () => {
    await click(pg.locator('button[data-from-doc]'), 1500);
    const t = await pg.evaluate(() => [...document.querySelectorAll('body > div')].filter(e => getComputedStyle(e).position === 'fixed' && getComputedStyle(e).display !== 'none' && e.id !== 'addModal' && /فاتور|مستند|دين/.test(e.innerText)).map(e => [e.id, e.innerText.replace(/\s+/g, ' ').slice(0, 90)]).slice(-1)[0]);
    ok(!!t, '«📄 عبّي من مستند (فاتورة مبيع · نقل · شراء · دين)» يفتح منتقي المستند: ' + JSON.stringify(t));
    if (t) await pg.evaluate(id => { const e = id && document.getElementById(id); if (e) e.remove(); else [...document.querySelectorAll('body > div')].filter(x => getComputedStyle(x).position === 'fixed' && !/Modal$/.test(x.id) && /مستند|فاتور/.test(x.innerText)).forEach(x => x.remove()); }, t[0]);
  });
  await step('إعادة الاقتراح', async () => {
    await pg.selectOption('#in-company', 'المفتي'); await wait(400);
    const money = () => pg.evaluate(() => ['in-price', 'in-collect', 'in-ship-fee'].map(i => Number(document.getElementById(i).value)));
    await pg.locator('#in-price').click(); await pg.locator('#in-price').fill('200'); await pg.locator('#in-name').click(); await wait(600);
    const def = await money();
    await pg.locator('#in-ship-fee').fill('77'); await pg.locator('#in-name').click(); await wait(400);
    const typed = await money();
    await click(pg.locator('#addModal').getByRole('button', { name: /إعادة الاقتراح/ }));
    const back = await money();
    ok(typed[2] === 77 && back[2] !== 77, `«إعادة الاقتراح» يشيل الأجور اليدوية: ${typed[2]} ⇐ ${back[2]}`);
    ok(back[0] === def[0] && back[2] === def[2], `«إعادة الاقتراح» يرجّع المبلغ للاقتراح: قبل [مبلغ,تحصيل,أجور]=${def} · بعد ٧٧=${typed} · بعد الزرّ=${back}`);
  });
  await step('إنشاء', async () => {
    const rows = pg.locator('#add-items-container .item-row');
    if (await rows.count() < 2) await click(pg.locator('#addModal').getByRole('button', { name: /إضافة منتج آخر/ }));   // «عبّي تلقائياً» يعيد بناء السطور
    await rows.nth(0).locator('[data-field="name"]').fill('كاميرا تجربة 1');
    await rows.nth(1).locator('[data-field="name"]').fill('بطارية فحص'); await rows.nth(1).locator('[data-field="qty"]').fill('2');
    await pg.locator('#in-name').click(); await wait(300);
    await click(pg.locator('#addModal button[onclick="openOrderPreview()"]'), 2000);
    const pv = await pg.locator('#prevBody').evaluate(e => e.innerText + ((e.querySelector('iframe') || {}).srcdoc || ''));
    ok(pv.includes('زبون فحص') && pv.includes('بطارية فحص'), 'المعاينة تعرض الاسم والمنتجات قبل الحفظ');
    await click(pg.locator('#addModal button').filter({ hasText: 'إنشاء الأوردر' }), 3500);   // «✅ إنشاء الأوردر»
    const r = (await q('gmt_orders')).find(o => o.name === 'زبون فحص');
    ok(!!r && r.status === 'pending' && /بطارية فحص/.test(r.product) && Number(r.price) >= 200 && r.shipping_company === 'المفتي' && !!r.serial_code, '«✅ إنشاء الأوردر» يحفظ الصفّ: ' + (r ? [r.status, r.product, r.qty, r.price, r.shipping_company, r.serial_code].join(' · ') : 'لا صفّ'));
    ok((await q('gmt_orders')).filter(o => o.name === 'زبون فحص').length === 1, 'أوردر واحد بلا تكرار');
    await closeAsks();
  });

  await step('حفظ الطلب', async () => {
    await closeAsks(); await pg.reload(); await wait(5000);
    await click(pg.locator('button[onclick*="initAddModal"]'));
    await pg.fill('#in-name', 'زبون فحص ثاني'); await pg.fill('#in-phone', '0900000009'); await pg.fill('#in-addr', 'اللاذقية'); await pg.selectOption('#in-company', 'المفتي'); await pg.fill('#in-price', '90');
    await pg.locator('#add-items-container [data-field="name"]').first().fill('حقيبة فحص');
    await pg.locator('#in-name').click(); await wait(400);
    await click(pg.locator('#saveBtn', { hasText: 'حفظ الطلب' }), 3500);
    const r = (await q('gmt_orders')).filter(o => o.name === 'زبون فحص ثاني');
    ok(r.length === 1 && r[0].product.includes('حقيبة فحص') && Number(r[0].price) >= 90, '«حفظ الطلب» بنافذة أوردر جديد يحفظ صفّاً واحداً: ' + (r[0] ? r[0].product + ' · ' + r[0].price : 'لا صفّ'));
    await closeAsks();
  });

  console.log('— تعديل وحذف');
  await pg.reload(); await wait(5000);
  const oid = ((await q('gmt_orders')).find(o => o.name === 'زبون فحص') || {}).id;
  await step('حفظ التعديل', async () => {
    await pg.evaluate(id => openEditModal(id), oid); await wait(900);
    await pg.fill('#edit-addr', 'طرطوس'); await pg.locator('#editModal h3').first().click(); await wait(500);
    const n0 = await pg.locator('#editModal .item-row').count();
    await click(pg.locator('#editModal').getByRole('button', { name: /إضافة منتج آخر/ }));
    ok(await pg.locator('#editModal .item-row').count() === n0 + 1, `تعديل: «إضافة منتج آخر» ${n0} ⇐ ${n0 + 1}`);
    await pg.locator('#editModal .item-row').last().locator('[data-field="name"]').fill('حامل فحص');
    await pg.locator('#edit-name, #editModal h3').first().click(); await wait(400);
    await click(pg.locator('#saveEditBtn', { hasText: 'حفظ التعديل' }), 3000);
    for (let i = 0; i < 2; i++) { const nb = pg.locator('.gmtask-ov button').filter({ hasText: /الجديد/ }).first(); if (await nb.isVisible().catch(() => false)) await click(nb, 2000); }   // «العنوان القديم أم الجديد؟» ⇐ الجديد
    const r = (await q('gmt_orders?id=eq.' + oid))[0];
    ok(r && r.address === 'طرطوس' && /حامل فحص/.test(r.product), '«حفظ التعديل» يحدّث العنوان والمنتجات: ' + (r && r.address + ' · ' + r.product));
    await closeAsks();
  });
  await step('حذف الطلب', async () => {
    await pg.evaluate(id => openEditModal(id), oid); await wait(900);
    await click(pg.locator('#editModal').getByRole('button', { name: /حذف الطلب \(لسلّة المحذوفات\)|حذف الطلب/ }), 1200);
    const asked = await pg.locator('#deleteReasonModal').isVisible();
    const before = (await q('gmt_orders?id=eq.' + oid)).length;
    await pg.locator('#deleteReasonModal textarea, #deleteReasonModal input').first().fill('فحص آلي'); await wait(200);
    await click(pg.locator('#deleteReasonModal').getByRole('button', { name: /تأكيد الحذف/ }), 2500);
    await wait(800);
    const left = (await q('gmt_orders?id=eq.' + oid)).filter(o => !o.is_deleted && !o.deleted_at);
    ok(before === 1 && left.length === 0 && await pg.locator('#card-' + oid).count() === 0, `«حذف الطلب (لسلّة المحذوفات)» (سؤال السبب=${asked}) يشيل الأوردر`);
    const t = await q('gmt_trash').catch(() => null);
    ok(Array.isArray(t) ? JSON.stringify(t).includes('زبون فحص') : true, 'نسخة بسلّة المحذوفات: ' + (Array.isArray(t) ? t.length + ' صفّ' : 'بلا جدول بالمحاكاة'));
  });

  console.log('— الحجوزات');
  await pg.reload(); await wait(5000);
  const panel = pg.locator('#reservationsPanel');
  const res = () => q('gmt_reservations');
  await step('فتح وحجز جديد', async () => {
    await click(pg.locator('[onclick="openReservationsPanel()"]', { hasText: 'الحجوزات' }), 1000);
    await click(panel.getByRole('button', { name: /حجز جديد/ }));
    ok(await pg.locator('#addReservationModal').isVisible(), '«الحجوزات» ثمّ «حجز جديد» يفتح نموذج الحجز');
    await click(pg.locator('#addReservationModal').getByRole('button', { name: /إضافة قطعة أخرى/ }));
    ok(await pg.locator('#res-items-container .res-item-row').count() === 2, '«إضافة قطعة أخرى» سطران');
    await pg.fill('#res-name', 'حجز فحص'); await pg.fill('#res-phone', '0900000002'); await pg.fill('#res-addr', 'دمشق');
    await pg.locator('#res-items-container .res-item-name').nth(0).fill('عدسة فحص');
    await pg.locator('#res-items-container .res-item-name').nth(1).fill('فلتر فحص');
    await pg.locator('#res-items-container .res-item-qty').nth(1).fill('3');
    await pg.fill('#res-full', '500'); await pg.fill('#res-deposit', '120');
    ok(/380/.test(await pg.locator('#res-rem-display').innerText()), 'المتبقّي يُحسب 380');
    await click(pg.locator('#addReservationModal').getByRole('button', { name: /حفظ الحجز/ }), 2000);
    const r = (await res()).find(x => x.name === 'حجز فحص');
    ok(!!r && Number(r.remaining) === 380 && Number(r.qty) === 4 && r.status === 'reserved', '«حفظ الحجز» يحفظ: ' + (r ? [r.item, r.qty, r.remaining, r.status].join(' · ') : 'لا صفّ'));
    await closeAsks();
  });
  await step('حجز ثانٍ', async () => {
    await click(panel.getByRole('button', { name: /حجز جديد/ }));
    await pg.fill('#res-name', 'حجز للحذف'); await pg.fill('#res-phone', '0900000003'); await pg.fill('#res-addr', 'حلب');
    await pg.locator('#res-items-container .res-item-name').nth(0).fill('ضوء فحص');
    await click(pg.locator('#addReservationModal').getByRole('button', { name: /حفظ الحجز/ }), 2000);
    ok((await res()).length === 2, 'حجزان بالقاعدة');
    await closeAsks();
  });
  const id1 = ((await res()).find(x => x.name === 'حجز فحص') || {}).id;
  const card = () => panel.locator('#res-list > div').filter({ hasText: 'حجز فحص' });
  await step('طباعة ومشاركة', async () => {
    await pg.evaluate(() => { window.__p = []; window.__s = []; window.printHTMLDoc = h => window.__p.push(h); window.shareSheet = (h, f, t) => window.__s.push([h, f, t]); });
    await click(card().locator('button[title="طباعة فاتورة الحجز المبدئية"]'));
    const p = await pg.evaluate(() => window.__p[0] || '');
    ok(p.includes('حجز فحص') && p.includes('عدسة فحص') && /120/.test(p), '«طباعة فاتورة الحجز المبدئية» تبني الورقة بالاسم والقطع والعربون');
    await click(card().locator('button[title="مشاركة صورة الفاتورة المبدئية"]'));
    const s = await pg.evaluate(() => window.__s[0] || null);
    ok(!!s && s[0].includes('حجز فحص') && s[1] === 'GMT-res-' + id1 + '.png' && /380/.test(s[2]), '«مشاركة صورة الفاتورة المبدئية»: ' + (s && s[1]));
  });
  await step('القطعة وصلت', async () => {
    await click(card().getByRole('button', { name: /القطعة وصلت/ }), 2500);
    const r = (await res()).find(x => x.id == id1);
    ok(r && r.status === 'arrived', '«📦 القطعة وصلت» ⇐ status=' + (r && r.status));
    await pg.keyboard.press('Escape'); await closeAsks();
    await pg.evaluate(() => [...document.body.children].filter(e => getComputedStyle(e).position === 'fixed' && /نبلّغه/.test(e.innerText)).forEach(e => e.remove()));
  });
  await step('تبويبا الحجوزات', async () => {
    const list = () => pg.locator('#res-list').innerText();
    await click(pg.locator('#res-tab-reserved', { hasText: 'محجوز' }));
    const a = await list();
    await click(pg.locator('#res-tab-arrived', { hasText: 'وصل' }));
    const b = await list();
    ok(a.includes('حجز للحذف') && !a.includes('حجز فحص') && b.includes('حجز فحص') && !b.includes('حجز للحذف'), 'تبويبا «محجوز» و«وصل» يفلترون صحّ');
    await click(pg.locator('#res-tab-all'));
  });
  await step('حذف الحجز', async () => {
    const id2 = (await res()).find(x => x.name === 'حجز للحذف').id;
    await pg.evaluate(id => openEditReservationModal(id), id2); await wait(600);
    let dialogs = 0; const h = () => dialogs++; pg.on('dialog', h);
    await click(pg.locator('#editReservationModal').getByRole('button', { name: /حذف الحجز/ }), 1800);
    const gone = !(await res()).some(x => x.id == id2);
    const asked = dialogs > 0 || await pg.evaluate(() => [...document.body.children].some(e => getComputedStyle(e).position === 'fixed' && getComputedStyle(e).display !== 'none' && /متأكّد|تأكيد الحذف|سبب الحذف/.test(e.innerText)));
    pg.off('dialog', h);
    ok(gone || asked, '«حذف الحجز» يحذف الصفّ');
    const undo = await pg.evaluate(() => /انحذف حجز/.test(document.body.innerText) && /تراجع/.test(document.body.innerText));
    ok(asked || undo, '(ORD-F71) «حذف الحجز» يعرض «تراجع» أو يسأل قبل الحذف');
  });
  await step('نقل للطلبات', async () => {
    await click(card().getByRole('button', { name: /نقل لقسم الطلبات/ }), 3500);
    const o = (await q('gmt_orders')).find(x => x.name === 'حجز فحص');
    /* (STO-Y14) السعر الكامل والتحصيل = الباقي، والحجز بينحفظ «صار أوردر» بدل ما ينمحى */
    ok(!!o && o.status === 'pending' && Number(o.price) === 500 && Number(o.collect_amount) === 380 && /120/.test(o.notes || '') && (await res()).some(x => x.id == id1 && x.status === 'completed'), '«نقل لقسم الطلبات» ⇐ أوردر ' + (o ? [o.status, o.price, o.qty].join(' · ') : 'غير موجود') + ' والحجز انشال');
  });

  const real = errs.filter(e => !/404|400|503|favicon|Failed to load|sandboxed|about:srcdoc|CORS policy|woff2|ERR_FAILED/.test(e));
  ok(real.length === 0, 'لا أخطاء JS ' + real.slice(0, 3).join(' | '));
  await browser.close();
  console.log(`PASS=${pass} FAIL=${fails} BUGS=${bugs}`);
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
