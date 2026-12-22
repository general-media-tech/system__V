// PUR-D14f · T5/T6 — نافذة «📤 سلّمناها لـDPD»: زرّ البطاقة ⇐ رقم ⇐ حفظ · PDF ⇐ قراءة الرقم · رفع فاشل ⇐ التسليم محفوظ · موبايل ٣٩٠
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
/* PDF صغير فيه سطر نصّ (بلا مكتبات) — للمسار «PDF ⇐ الرقم بلا ماسح» */
function tinyPdf(text) {
  const objs = ['<</Type/Catalog/Pages 2 0 R>>', '<</Type/Pages/Kids[3 0 R]/Count 1>>', '<</Type/Page/Parent 2 0 R/MediaBox[0 0 300 200]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>',
    null, '<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>'];
  const stream = 'BT /F1 14 Tf 20 100 Td (' + text + ') Tj ET'; objs[3] = '<</Length ' + stream.length + '>>\nstream\n' + stream + '\nendstream';
  let out = '%PDF-1.4\n', off = [];
  objs.forEach((o, i) => { off.push(out.length); out += (i + 1) + ' 0 obj\n' + o + '\nendobj\n'; });
  const x = out.length; out += 'xref\n0 ' + (objs.length + 1) + '\n0000000000 65535 f \n' + off.map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('') + 'trailer\n<</Size ' + (objs.length + 1) + '/Root 1 0 R>>\nstartxref\n' + x + '\n%%EOF';
  return Buffer.from(out, 'latin1');
}
(async () => {
  await H.seed();
  await H.call('/rest/v1/import_log', [{ id: 7701, inv_number: 'EU-2026-0001', inv_type: 'germany', supplier: 'بائع ألماني', inv_date: '2026-12-01', status: 'transit', total_amount: 100, items_snapshot: [] },
    { id: 7702, inv_number: 'IMP-CN-1', inv_type: 'china', supplier: 'مورد', inv_date: '2026-12-01', status: 'transit', total_amount: 100, items_snapshot: [] }]);
  await H.call('/rest/v1/gmt_po_shipments', [{ id: 'ship-eu-1', ref: 'SHP-2026-901', status: 'booked', mode: 'sea', invoice_ids: ['7701'], stage_dates: {} }]);
  const { browser, pg, errs } = await H.open('purchase.html', { init: H.ADMIN_INIT, w: 390, h: 800, wait: 6000 });
  await pg.route('**/storage/v1/object/po-docs/**', r => r.fulfill({ status: 500, body: 'x' }));   /* رفع فاشل ⇐ التسليم محفوظ */
  const btn = '[data-handover-open="7701"]';
  await pg.waitForSelector(btn, { timeout: 10000 }).catch(() => {});
  ok(await pg.$(btn) !== null, 'فاتورة أوروبا «اكتملت» ⇐ زرّ «📤 سلّمناها لـDPD»');
  ok(await pg.$('[data-handover-open="7702"]') === null, 'فاتورة الصين: بلا زرّ');
  await pg.click(btn); await pg.waitForSelector('[data-poship-handover][data-gmt-modal]', { timeout: 6000 }).catch(() => {});
  ok(await pg.$('[data-poship-handover][data-gmt-modal]') !== null, 'النافذة بـdata-gmt-modal');
  ok(await pg.evaluate(() => document.querySelector('[data-ho-carrier]').value === 'dpd'), 'الشركة الافتراضية DPD');
  ok(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'موبايل ٣٩٠: بلا تمرير أفقي');
  /* بلا رقم ⇒ ما بيحفظ */
  await pg.click('[data-ho-save]'); await sleep(500);
  let d = await H.call('/__dump', undefined, 'GET');
  ok(d.gmt_po_shipments[0].status === 'booked', 'بلا رقم طرد ⇒ ما انحفظ شي');
  /* PDF ⇒ الرقم بيتعبّى + الشركة */
  await pg.setInputFiles('[data-ho-file]', { name: 'dpd-label.pdf', mimeType: 'application/pdf', buffer: tinyPdf('DPD Paket 12345678901234') });
  await pg.waitForFunction(() => (document.querySelector('[data-ho-n="0"]') || {}).value, null, { timeout: 15000 }).catch(() => {});
  ok(await pg.evaluate(() => (document.querySelector('[data-ho-n="0"]') || {}).value === '12345678901234'), 'PDF ⇒ رقم الطرد انقرأ بلا ماسح');
  ok(await pg.evaluate(() => document.querySelector('[data-ho-carrier]').value === 'dpd'), 'الشركة من النصّ = dpd');
  /* طرد تاني */
  await pg.click('[data-ho-add]'); await pg.fill('[data-ho-n="1"]', '99887766554433');
  await pg.click('[data-ho-save]'); await sleep(1500);
  d = await H.call('/__dump', undefined, 'GET'); const S = d.gmt_po_shipments[0], h = typeof S.handover === 'string' ? JSON.parse(S.handover) : S.handover;
  ok(S.status === 'warehouse' && S.stage_dates && S.stage_dates.warehouse, 'الشحنة ⇐ warehouse بتاريخ اليوم');
  ok(h && h.carrier === 'dpd' && h.parcels.length === 2 && h.parcels[0].n === '12345678901234' && h.parcels[1].n === '99887766554433', 'handover: الشركة + طردين: ' + JSON.stringify(h));
  ok(await pg.$('[data-poship-handover]') === null, 'النافذة سكّرت بعد الحفظ');
  ok(/ما انرفع/.test(await pg.evaluate(() => document.body.innerText)), 'الرفع فشل ⇐ تنبيه «الإيصال ما انرفع» (التسليم محفوظ)');
  /* T6: ملفّ مو صورة بامتداد صورة ⇒ توجيه بلا انهيار · رجوع الهاتف */
  await H.call('/rest/v1/gmt_po_shipments?id=eq.ship-eu-1', { status: 'booked', handover: {} }, 'PATCH');
  await pg.evaluate(() => openHandover('7701')); await pg.waitForSelector('[data-poship-handover]', { timeout: 5000 }).catch(() => {});
  /* T6: صورة اصطناعية (ورقة بيضاء بخطوط سوداء بلا باركود صالح) ⇒ الماسح بيفتح بعنوانه ⇒ اعتماد ⇒ بلا رقم ⇒ رسالة «اكتب الرقم» */
  const jpg = await pg.evaluate(async () => { const c = document.createElement('canvas'); c.width = 600; c.height = 800; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 600, 800); x.fillStyle = '#000'; for (let i = 0; i < 40; i++) x.fillRect(100 + i * 10, 300, 3 + (i % 3), 120);
    const b = await new Promise(r => c.toBlob(r, 'image/jpeg', .9)); return Array.from(new Uint8Array(await b.arrayBuffer())); });
  await pg.setInputFiles('[data-ho-cam]', { name: 'receipt.jpg', mimeType: 'image/jpeg', buffer: Buffer.from(jpg) });
  await pg.waitForSelector('.gds-top', { timeout: 15000 }).catch(() => {});
  ok(await pg.evaluate(() => /مسح إيصال DPD/.test((document.querySelector('.gds-top') || {}).innerText || '')), 'T6: الماسح انفتح بعنوان «مسح إيصال DPD»');
  ok(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'T6: الماسح بموبايل ٣٩٠ بلا تمرير أفقي');
  const clickBtn = (re) => pg.evaluate((src) => { const b = [...document.querySelectorAll('.gds-top ~ * button')].find(x => new RegExp(src).test(x.textContent) && !x.disabled); if (b) b.click(); return !!b; }, re);
  await clickBtn('قصّ وتحسين'); await pg.waitForFunction(() => [...document.querySelectorAll('button')].some(b => /اعتماد/.test(b.textContent)), null, { timeout: 20000 }).catch(() => {});
  await clickBtn('اعتماد'); await pg.waitForFunction(() => !document.querySelector('.gds-top'), null, { timeout: 15000 }).catch(() => {});
  await pg.waitForFunction(() => /ما انقرأ|راجع|بإيدك|تعذّرت/.test((document.querySelector('[data-ho-msg]') || {}).innerText || ''), null, { timeout: 25000 }).catch(() => {});   /* قراءة الصورة مدّتها حسب الجهاز */
  ok(await pg.$('.gds-top') === null && await pg.$('[data-poship-handover]') !== null, 'T6: بعد الاعتماد النافذة باقية والماسح سكّر');
  ok(await pg.evaluate(() => /ما انقرأ|راجع|بإيدك|تعذّرت/.test((document.querySelector('[data-ho-msg]') || {}).innerText || '')), 'T6: صورة بلا باركود ⇒ «اكتب الرقم بإيدك» (بلا انهيار)');
  await pg.setInputFiles('[data-ho-file]', { name: 'bad.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('not an image') });
  await sleep(2500);
  ok(await pg.evaluate(() => /مو صورة|تعذّر|ما انقرأ/.test((document.querySelector('[data-ho-msg]') || {}).innerText || '')), 'ملفّ تالف ⇒ رسالة توجيه بدل انهيار');
  await pg.goBack().catch(() => {}); await sleep(500);
  ok(await pg.$('[data-poship-handover]') === null, 'زرّ رجوع الهاتف بيسكّر النافذة');
  /* تلميح «تكاليف نقل» (قرار المالك): ظاهر لأوروبا بس */
  const hint = await pg.evaluate(() => { openAddModal(); setType('germany'); const h = document.getElementById('cost-transport-hint'); const eu = h && !h.classList.contains('hidden') && h.offsetParent !== null; setType('china'); return { eu, cn: h && !h.classList.contains('hidden') }; });
  ok(hint.eu === true && hint.cn === false, 'تلميح «تكاليف نقل»: ظاهر لفاتورة أوروبا ومخفي للصين: ' + JSON.stringify(hint));
  const bad = errs.filter(e => !/storage|po-docs|500|Failed to load resource/i.test(String(e)));
  ok(bad.length === 0, 'لا أخطاء JS: ' + JSON.stringify(bad.slice(0, 3)));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
