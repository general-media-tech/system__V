// (INV-F41a · seq 2176) «الفاتورة بالمتوسط ولكن لما بمسح القطعة تحديداً بعرف شو راس مالها الأساسي وتاريخ شرائها الفعلي» — أرقام اصطناعية
const H = require('./h.js'), R = require('../../gmt-serial-receive.js'); let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); c ? pass++ : fails++; };
(async () => {
  // ① الحساب
  const inv = { id: 9, inv_number: 'EU-T', dest_branch: 'haleb', inv_date: '2026-12-10', arrived_at: '2026-12-22T10:00:00Z', cost_shipping: 30, cost_customs: 10 };
  const items = [{ id: 'aaaaaaaa-0000-0000-0000-000000000001', name: 'كاميرا', qty: 3, unit_price: 120, serials: [{ code: 'C1', cost: 100, at: '2026-11-30' }, { code: 'C2', cost: 140 }, { code: 'C3' }] }, { id: 'aaaaaaaa-0000-0000-0000-000000000002', name: 'فلاش', qty: 1, unit_price: 40, serials: ['F1'] }];
  const rows = R.rowsFor(inv, items, { costOf: R.landedOf(inv, items) }).rows, by = c => rows.find(r => r.code === c);
  // المصاريف 40 على قيمة 400 ⇒ 10%
  ok(by('C1').purchase_cost === 112 && by('C2').purchase_cost === 152, 'كلفة القطعة الأصلية + حصّتها من المصاريف: ' + by('C1').purchase_cost + ' · ' + by('C2').purchase_cost);
  ok(by('C3').purchase_cost === 132 && by('C3').history[0].avg === true && !by('C1').history[0].avg, 'بلا كلفة خاصّة ⇒ متوسط السطر الواصل ومعلَّم «متوسط»');
  ok(by('F1').purchase_cost === 44 && !by('F1').history[0].avg, 'سطر بقطعة وحدة ⇒ كلفتها فعلية مو متوسط');
  ok(by('C1').purchased_at.slice(0, 10) === '2026-11-30' && by('C2').purchased_at.slice(0, 10) === '2026-12-10', 'تاريخ الشراء: الخاصّ بالقطعة، وإلّا تاريخ الفاتورة (مو الوصول)');
  ok(R.landedOf({}, items)(items[0]) === 120 && R.rowsFor({}, [{ id: 'x', qty: 1, unit_price: 0, serials: ['Z'] }], {}).rows[0].purchase_cost === null, 'بلا مصاريف = سعر السطر · بلا سعر ⇒ فاضي مو صفر');
  // ② نافذة الإدخال
  await H.seed();
  const { browser, pg, errs } = await H.open('purchase.html', { init: H.ADMIN_INIT, w: 390, h: 844, wait: 6000 });
  const open = money => pg.evaluate(money => { window.__r = null; GMTSerialEntry.open({ product: { name: 'كاميرا', serial_req: 'serial' }, qty: 2, money, unitCost: 120, existing: [{ code: 'SNAA1001', kind: 'serial', cost: 100, at: '2026-11-30' }, { code: 'SNAA1002', kind: 'serial' }], onSave: async l => { window.__r = l; } }); }, money);
  await open(true); ok(await pg.locator('[data-se-cost]').count() === 2 && await pg.inputValue('[data-se-cost="0"]') === '100' && await pg.inputValue('[data-se-at="0"]') === '2026-11-30', 'الأدمن بيشوف الكلفة والتاريخ المحفوظين');
  await pg.fill('[data-se-cost="1"]', '130'); ok(/⚠️.*230\.00.*240\.00/.test(await pg.textContent('[data-se-sum]')), 'المجموع ما بيساوي السطر ⇒ تنبيه: ' + await pg.textContent('[data-se-sum]'));
  await pg.fill('[data-se-cost="1"]', '140'); ok(/✅/.test(await pg.textContent('[data-se-sum]')), 'المجموع مظبوط ⇒ ✅'); await pg.fill('[data-se-at="1"]', '2026-12-05');
  ok(await pg.evaluate(() => { const b = document.querySelector('#gmt-serial-entry [role=dialog]'); return b.scrollWidth <= b.clientWidth + 1; }), 'النافذة ضمن عرض الهاتف'); if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT });
  await pg.click('[data-se-ok]'); await pg.waitForFunction(() => window.__r); let r = await pg.evaluate(() => window.__r);
  ok(r[0].cost === 100 && r[1].cost === 140 && r[1].at === '2026-12-05', 'انحفظت مع الأرقام: ' + JSON.stringify(r));
  await open(false); ok(await pg.locator('[data-se-cost]').count() === 0, 'الموظّف ما بيشوف الكلفة'); await pg.click('[data-se-ok]'); await pg.waitForFunction(() => window.__r); r = await pg.evaluate(() => window.__r);
  ok(r[0].cost === 100 && r[0].at === '2026-11-30' && !('cost' in r[1]), 'وحفظه ما بيمسح كلفة الأدمن');
  ok(!errs.filter(e => !/favicon|ERR_|Failed to load|404|400/.test(e)).length, 'بلا أخطاء JS ' + errs.slice(0, 2)); await browser.close();
  // ③ بطاقة الجهاز
  await H.call('/rest/v1/gmt_serials', [{ code: 'SNCOST0001', kind: 'serial', product_name: 'كاميرا', status: 'in_stock', branch_key: 'haleb', purchase_ref: 'EU-T', purchase_cost: 112, purchased_at: '2026-11-30T00:00:00Z', history: [{ at: '2026-12-22T10:00:00Z', ev: 'purchase_received', ref: 'EU-T' }] }, { code: 'SNCOST0002', kind: 'serial', product_name: 'كاميرا', status: 'in_stock', purchase_cost: 132, history: [{ at: '2026-12-22T10:00:00Z', ev: 'purchase_received', avg: true }] }, { code: 'SNCOST0003', kind: 'serial', product_name: 'كاميرا', status: 'in_stock', history: [] }]);
  const d = await H.open('سجل_الأجهزة.html?q=SNCOST0001', { init: H.ADMIN_INIT, w: 390, h: 844, wait: 4500 }); await d.pg.waitForSelector('[data-dev]'); const t = async c => { await d.pg.evaluate(c => GMTDeviceLookup.search(c), c); if (await d.pg.evaluate(() => GMTRole.isAdmin())) await d.pg.waitForSelector('[data-gss-cost]'); else await H.sleep?.(700); return d.pg.textContent('[data-dev]'); };
  const a = await t('SNCOST0001');
  ok(/رأس مالها: \$112\.00/.test(a) && !/متوسط/.test(a) && /EU-T/.test(a) && /٢٠٢٦|2026/.test(a), 'مسح الرقم ⇒ رأس مالها الفعلي وتاريخ شرائها: ' + a.replace(/\s+/g, ' ').slice(0, 130));
  ok(/\$132\.00 \(متوسط الفاتورة\)/.test(await t('SNCOST0002')), 'المتوسط مكتوب إنّه متوسط'); ok(/مو مسجّل/.test(await t('SNCOST0003')), 'قطعة قديمة بلا كلفة ⇒ «مو مسجّل» مو صفر');
  await d.pg.evaluate(() => { GMTRole.isAdmin = () => false; }); const st = await t('SNCOST0001'); ok(/SNCOST0001/.test(st) && !/رأس مالها|112/.test(st), 'موظّف معه صلاحية الصفحة ⇒ بيشوف الجهاز بلا رأس المال'); await d.browser.close();
  const e = await H.open('سجل_الأجهزة.html?q=SNCOST0001', { init: H.STAFF_INIT, w: 390, h: 844, wait: 4500 }); const lk = await e.pg.evaluate(() => ({ t: document.body.innerText, all: document.body.textContent })); ok(/تحتاج صلاحية/.test(lk.t) && !/رأس مالها: \$/.test(lk.all), 'موظّف بلا صلاحية ⇒ الصفحة مقفولة وما في كلفة حتى ورا القفل'); await e.browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('✘ ' + e.message); process.exit(1); });
