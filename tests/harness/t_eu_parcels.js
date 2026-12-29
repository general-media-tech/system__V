// شحناتي بأوروبا — gmt-euparcels.js
const H = require('./h.js');
const EU = require('../../gmt-euparcels.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  /* صافٍ (node + المتصفّح) */
  ok(EU.carrierOf('53338169402024') === 'hermes' && EU.carrierOf('1Z999AA10123456784') === 'ups' && EU.carrierOf('00340434161094042557') === 'dhl' && EU.carrierOf('12345678901') === 'gls' && EU.carrierOf('abc') === 'other', 'carrierOf');
  ok(EU.carrierOf('01234567890123', 'Versand mit DPD') === 'dpd' && EU.carrierOf('53338169402024') === 'hermes', '(PUR-D14c) نصّ البائع يقدّم DPD مع بقاء السلوك القديم');
  ok(/myhermes/.test(EU.trackUrl('hermes', '53338169402024')) && /53338169402024/.test(EU.trackUrl('hermes', '53338169402024')) && EU.trackUrl('other', '123') === '' && EU.trackUrl('dhl', '') === '', 'trackUrl');
  ok(EU.eurTotal({ eur_price: 110, eur_protection: 5.45, eur_shipping: 5.9, eur_discount: 2.41 }) === 118.94, 'eurTotal = 118.94');
  const sm = EU.summary([{ status: 'transit', eur_total: 10 }, { status: 'arrived', eur_total: 20 }, { status: 'problem', eur_total: 5 }, { status: 'cancelled', eur_total: 100 }]);
  ok(sm.open === 2 && sm.arrived === 1 && sm.problem === 1 && sm.eurOpen === 15 && sm.eurAll === 35, 'summary ' + JSON.stringify(sm));
  /* (B1518) صافٍ: ترجمة الأحداث + نقطة الاستلام + تنظيف المراجع */
  ok(/ناطرك بنقطة الاستلام «HOTO Service, SchloesserStr\. 13, 99084 Erfurt» — استلمه خلال 7 أيام/.test(EU.arEvent('Die Sendung liegt im Hermes PaketShop HOTO Service, SchloesserStr. 13, 99084 Erfurt max. 7 Werktage zur Abholung bereit.')) &&
     EU.arEvent('Die Sendung wurde von Hermes aus dem PaketShop abgeholt.') === 'شركة الشحن أخدت الطرد وبلّش طريقه' && /Hückelhoven/.test(EU.arEvent('Die Sendung wurde in Hückelhoven (Mönchengladbach) für den Weiterversand vorbereitet.')) &&
     /ما قدروا/.test(EU.arEvent('Die Sendung konnte nicht zugestellt werden.')) && /انسلّم/.test(EU.arEvent('Die Sendung wurde erfolgreich zugestellt.')) && /نقطة الاستلام ✅/.test(EU.arEvent('Die Sendung wurde vom Empfänger abgeholt.')) && EU.arEvent('qwerty') === '', '(B1518) arEvent: أحداث Hermes/DHL بالعربي (والمجهول فاضي)');
  const PI = EU.pickupInfo('Die Sendung liegt im Hermes PaketShop HOTO Service, SchloesserStr. 13, 99084 Erfurt max. 7 Werktage zur Abholung bereit.', '2026-12-07T15:33:00+02:00');
  ok(PI && PI.shop === 'HOTO Service, SchloesserStr. 13, 99084 Erfurt' && PI.days === 7 && PI.until === '2026-12-15' && /google\.com\/maps/.test(PI.map) && EU.addWorkdays('2026-12-12', 1) === '2026-12-14', '(B1518) pickupInfo: المحلّ + آخر يوم (أيام شغل الإثنين–السبت) ' + JSON.stringify(PI && PI.until));
  ok(EU.cleanTxt('300€ واصلة لعند المالك بألمانيا (B1479)') === '300€ واصلة لعند المالك بألمانيا' && EU.cleanTxt('كرتونة فارغة · seq B1490') === 'كرتونة فارغة' && EU.stageOf('pickup') === 3 && EU.stageOf('cancelled') === -1, '(B1518) cleanTxt بيشيل مراجع seq الداخلية · stageOf');
  /* (PUR-R11b) البحث بكلّ الحقول */
  const IV = { 981: { id: 981, inv_number: 'DE-TEST-1' } }, has = (s, q, iv) => EU.searchText(s, iv || {}).includes(q);
  const PX = { title: 'Blitz', tracking: 'AB12', seller: 'Max', note: 'Karton', carrier: 'dpd', status: 'transit', source: 'kleinanzeigen', invoice_id: '981', parts: JSON.stringify([{ name: 'بطارية LP-E6', pname: 'Canon Akku' }]) };
  ok(has(PX, 'dpd') && has({ title: 'x', carrier: 'post' }, 'deutsche'), '(R11b) الشركة'); ok(has(PX, 'lp-e6') && has(PX, 'canon akku'), '(R11b) القطع المفكّكة (نصّ JSON كمان)');
  ok(has(PX, 'بالطريق') && EU.searchText({ status: 'transit' }, {}).startsWith('بالطريق'), '(R11b) الحالة بلا إيموجي'); ok(has(PX, 'kleinanzeigen') && has({ source: 'ebay' }, 'ebay'), '(R11b) المصدر');
  ok(has(PX, 'de-test-1', IV) && has(PX, '#981') && has({ invoice_id: 981 }, 'de-test-1', IV), '(R11b) الفاتورة: رقم أو نصّ'); ok(['blitz', 'ab12', 'max', 'karton'].every(q => has(PX, q)), '(R11b) الحقول القديمة لسّا بتلاقي');
  ok(EU.searchText({}) === '' && EU.searchText(null, {}) === '' && !has({ title: 'x', carrier: 'other', source: 'other' }, 'غير'), '(R11b) الفاضي و«غيرها» ما بيعطوا شي');
  /* (PUR-R11c) شارة «تطابق» */
  const W = (q, iv) => EU.matchWhy(PX, q, iv).join('|');
  ok(W('dpd') === 'الشركة' && W('de-test', IV) === 'الفاتورة' && W('ab12') === 'التتبّع' && W('max') === 'البائع' && W('karton') === 'الملاحظة', '(R11c) تسمية كلّ حقل'); ok(W('بالطريق') === 'الحالة' && W('kleinanz') === 'المصدر' && W('lp-e6') === 'قطعة مفكّكة: بطارية LP-E6', '(R11c) الحالة · المصدر · القطعة');
  ok(W('') === '' && W('blitz') === '' && EU.matchWhy(null, 'x').length === 0, '(R11c) بلا بحث أو بالعنوان ⇒ بلا شارة'); ok(EU.matchWhy({ tracking: 'zz', seller: 'zz', note: 'zz', parts: [{ name: 'zz' }] }, 'zz').length === 3, '(R11c) ٣ بالكتير');
  ok(EU.matchWhy({ parts: [{ name: '<b>q1' }] }, 'q1')[0] === 'قطعة مفكّكة: <b>q1', '(R11c) النصّ متل ما هو (التهريب بالعرض)');
  await H.seed();
  await H.call('/rest/v1/import_log', [{ id: 981, inv_number: 'DE-TEST-1', inv_type: 'germany', supplier: 'تجميع ألمانيا', inv_date: '2026-12-01', status: 'transit', total_amount: 0, eur_rate: 1.10, items_snapshot: [], created_at: '2026-12-01T00:00:00Z' }]);
  await H.call('/rest/v1/import_log', [{ id: 982, inv_number: 'EU-TEST-2', inv_type: 'germany', supplier: 'تجميع', inv_date: '2026-11-01', status: 'arrived', total_amount: 130.83, eur_rate: 1.1, created_at: '2026-11-01T00:00:00Z',
    items_snapshot: [{ id: null, name: 'Canon 700D', qty: 1, unit_price: 130.83, unlinked: true, eur: { rate: 1.1, price: 110, protection: 5.45, eu_shipping: 5.9, discount: -2.41, total: 118.94 } }] }]);
  const { browser, pg, errs } = await H.open('purchase.html', { init: H.ADMIN_INIT, w: 1366, h: 900, mobile: false, wait: 6000 });
  ok(await pg.evaluate(() => EU_ok = !!window.GMTEuParcels && GMTEuParcels.carrierOf('53338169402024') === 'hermes'), 'الوحدة محمّلة بالصفحة');
  await pg.evaluate(() => openEuParcels()); await pg.waitForSelector('[data-euparcels]', { timeout: 8000 });
  ok(await pg.evaluate(() => document.querySelector('[data-euparcels]').hasAttribute('data-gmt-modal')), 'النافذة ظاهرة + data-gmt-modal');
  await pg.click('[data-eu-new]'); await sleep(200);
  ok(await pg.evaluate(() => document.querySelector('[data-ef="invoice_id"]').value === '981'), 'الفاتورة الافتراضية = أحدث تجميع ألماني');
  await pg.fill('[data-ef="title"]', 'عدسة كاميرا'); await pg.fill('[data-ef="seller"]', 'هانز');
  await pg.type('[data-ef="tracking"]', '53338169402024');
  ok(await pg.evaluate(() => document.querySelector('[data-ef="carrier"]').value === 'hermes'), 'الناقل تلقائي = hermes');
  await pg.fill('[data-ef="eur_price"]', '110'); await pg.fill('[data-ef="eur_protection"]', '5.45'); await pg.fill('[data-ef="eur_shipping"]', '5.9'); await pg.fill('[data-ef="eur_discount"]', '2.41');
  ok(await pg.evaluate(() => document.querySelector('[data-eu-prev-val]').textContent === '118.94'), 'المعاينة 118.94');
  await pg.click('[data-eu-save]'); await sleep(800);
  let d = await H.call('/__dump', undefined, 'GET'); let P = (d.gmt_eu_parcels || [])[0];
  ok(P && P.eur_total === 118.94 && P.carrier === 'hermes' && P.invoice_id === 981 && P.stage_dates && P.stage_dates.bought, 'انحفظت بالقاعدة: ' + JSON.stringify(P && [P.eur_total, P.carrier, P.invoice_id]));
ok(await pg.evaluate(() => { const c = document.querySelector('[data-eu-card]'); return !!c && /عدسة كاميرا/.test(c.innerText) && /تتبّع/.test(c.innerText) && /118\.94€/.test(c.innerText) && /تجميع ألمانيا · 1\/12\/2026/.test(c.innerText); }), 'البطاقة: تتبّع + 118.94€ + الفاتورة');
  ok(await pg.evaluate(() => { const a = document.querySelector('a[data-eu-track]'); return !!a && a.target === '_blank' && /myhermes/.test(a.href); }), '(B1487) «تتبّع» رابط عادي target=_blank — مو window.open (كان popup_blocked)');
  ok(await pg.evaluate(() => { const L = []; const b = window.GMTBug && GMTBug.log; if (!b) return true; GMTBug.log = function () { L.push([].slice.call(arguments)); }; try { window.open('about:blank#x', '_blank', 'noopener'); } catch (_) {} GMTBug.log = b; return !L.some(x => x[2] && x[2].type === 'popup_blocked'); }), '(B1487) window.open مع noopener ⇒ لا بلاغ «popup_blocked» كاذب');
  /* ثانية لاختبار الترتيب والبحث */
  await pg.click('[data-eu-new]'); await pg.fill('[data-ef="title"]', 'كيبل'); await pg.fill('[data-ef="eur_price"]', '10'); await pg.click('[data-eu-save]'); await sleep(800);
  ok(await pg.evaluate(() => document.querySelectorAll('[data-eu-card]').length === 2 && /كيبل/.test(document.querySelector('[data-eu-card]').innerText)), 'الأحدث فوق');
  await pg.fill('[data-eu-q]', '5333816'); await sleep(200);
  ok(await pg.evaluate(() => document.querySelectorAll('[data-eu-card]').length === 1 && /عدسة/.test(document.querySelector('[data-eu-card]').innerText)), 'البحث برقم التتبّع');
  await pg.fill('[data-eu-q]', ''); await sleep(100);
  /* إلغاء بلا سبب */
  await pg.evaluate(() => { window.GMTAsk = Object.assign(window.GMTAsk || {}, { prompt: () => Promise.resolve('') }); });
  await pg.click('[data-eu-card] [data-eu-more]'); await sleep(150);
  await pg.selectOption('[data-eu-card] [data-eu-st]', 'cancelled'); await sleep(500);
  d = await H.call('/__dump', undefined, 'GET');
  ok(d.gmt_eu_parcels.every(x => x.status === 'bought'), 'الإلغاء بلا سبب مرفوض');
  /* وصلتني */
  await pg.evaluate(() => document.querySelectorAll('[data-eu-card]')[1].querySelector('[data-eu-more]').click()); await sleep(150);
  await pg.evaluate(() => document.querySelectorAll('[data-eu-card]')[1].querySelector('[data-eu-st]').id = 'tgt');
  await pg.selectOption('#tgt', 'arrived'); await sleep(800);
  d = await H.call('/__dump', undefined, 'GET'); const A = d.gmt_eu_parcels.find(x => x.title === 'عدسة كاميرا');
  ok(A.status === 'arrived' && A.stage_dates.arrived, 'الحالة arrived بالقاعدة');
  ok(await pg.evaluate(() => /وصلتني/.test([...document.querySelectorAll('[data-eu-pill]')].map(p => p.innerText).join('|')) && /مستلمة\s*\n?\s*1/.test(document.querySelector('[data-eu-sum]').innerText)), 'الشارة والملخّص تحدّثوا');
  await pg.click('[data-eu-f="arrived"]'); await sleep(150);
  ok(await pg.evaluate(() => document.querySelectorAll('[data-eu-card]').length === 1), 'فلتر وصلتني');
  /* تعديل */
  await pg.click('[data-eu-edit]'); await sleep(200);
  ok(await pg.evaluate(() => document.querySelector('[data-ef="title"]').value === 'عدسة كاميرا' && document.querySelector('[data-eu-prev-val]').textContent === '118.94'), 'التعديل معبّأ مسبقاً');
  await pg.fill('[data-ef="status_note"]', 'وصلت سليمة'); await pg.click('[data-eu-save]'); await sleep(700);
  d = await H.call('/__dump', undefined, 'GET'); ok(d.gmt_eu_parcels.find(x => x.title === 'عدسة كاميرا').status_note === 'وصلت سليمة' && d.gmt_eu_parcels.find(x => x.title === 'عدسة كاميرا').eur_total === 118.94, 'PATCH ملاحظة الحالة');
  /* التتبّع التلقائي (البوت) */
  await H.call('/rest/v1/gmt_eu_parcels', [{ id: 'auto-1', title: 'قطعة تلقائية', status: 'transit', carrier: 'dhl', tracking: '00340434161094042557', eur_price: 7, eur_total: 7, created_at: '2026-12-02T00:00:00Z', auto_status: 'بالطريق', auto_code: 'InTransit', auto_event: { code: 'InTransit', event: 'Sendung in Zustellung', place: 'Leipzig', event_at: new Date().toISOString() }, auto_checked_at: new Date(Date.now() - 180000).toISOString() }]);
  await H.call('/rest/v1/gmt_settings', [{ key: 'eu_track_last', value: JSON.stringify({ at: new Date().toISOString(), err: 'no_key' }) }]);
  await pg.click('[data-eu-x]'); await pg.evaluate(() => openEuParcels()); await pg.waitForSelector('[data-euparcels]', { timeout: 8000 }); await sleep(800);
  ok(await pg.evaluate(() => { const a = document.querySelector('[data-eu-auto]'); const o = a && a.querySelector('[data-eu-orig]'); return !!a && /طالع للتوصيل اليوم/.test(a.innerText) && /Leipzig/.test(a.innerText) && !!o && /Sendung in Zustellung/.test(o.textContent) && !/Sendung in Zustellung/.test(a.innerText); }), '(B1518) سطر التتبّع التلقائي بالعربي + الأصل الألماني مطويّ');
  ok(await pg.evaluate(() => { const b = document.querySelector('[data-eu-bot]'); return !!b && /PKGE_KEY/.test(b.innerText) && !!b.querySelector('[data-eu-sync]'); }), 'شريط البوت: بانتظار مفتاح PKGE + زر تحديث');
  await pg.click('[data-eu-sync]'); await sleep(800);
  ok(await pg.evaluate(() => !document.querySelector('[data-eu-sync]').disabled && !!document.querySelector('[data-eu-auto]')), 'زر «حدّث الآن» اشتغل وانفكّ');
  /* ── 🧩 تفكيك + 📷 صور ── */
  const prods = (await H.call('/__dump', undefined, 'GET')).products;
  const P1 = prods[0], P2 = prods[1];
  await H.call('/rest/v1/gmt_eu_parcels', [
    { id: 'sp-1', title: 'باقة كاميرا + عدسة', status: 'transit', carrier: 'dhl', eur_price: 300, invoice_id: 981, items: [{ qty: 1, name: 'باقة', product_id: 'combo-9' }], created_at: '2026-12-03T00:00:00Z' },
    { id: 'sp-2', title: 'باقة كاميرا + عدسة (2)', status: 'transit', carrier: 'dhl', eur_price: 200, invoice_id: 981, items: [{ qty: 1, name: 'باقة', product_id: 'combo-9' }], created_at: '2026-12-04T00:00:00Z' }]);
  await pg.click('[data-eu-x]'); await pg.evaluate(() => openEuParcels()); await pg.waitForSelector('[data-euparcels]', { timeout: 8000 }); await sleep(800);
  const card = id => `[data-eu-card="${id}"]`;
  await pg.click(card('sp-1') + ' [data-eu-more]'); await sleep(150);
  await pg.click(card('sp-1') + ' [data-eu-split]'); await sleep(300);
  ok(await pg.evaluate(() => document.querySelectorAll('[data-eu-split-box] [data-sp-row]').length === 2), 'محرّر التفكيك: قطعتين فاضيتين');
  await pg.click(card('sp-1') + ' [data-sp-row="0"] [data-sp-n]'); await pg.fill(card('sp-1') + ' [data-sp-row="0"] [data-sp-n]', 'الكاميرا');
  await pg.fill(card('sp-1') + ' [data-sp-row="1"] [data-sp-n]', 'العدسة');
  await pg.fill(card('sp-1') + ' [data-sp-row="0"] [data-sp-sale]', '600'); await pg.fill(card('sp-1') + ' [data-sp-row="1"] [data-sp-sale]', '100');
  await pg.click(card('sp-1') + ' [data-sp-dist]'); await sleep(150);
  ok(await pg.evaluate(() => { const v = [...document.querySelectorAll('[data-eu-split-box] [data-sp-pct]')].map(x => x.value); return v.join() === '85.71,14.29'; }), '⚖️ توزيع 85.71 + 14.29');
  ok(await pg.evaluate(() => /257\.13€/.test(document.querySelector('[data-sp-calc]').innerText) && /282\.84\$/.test(document.querySelector('[data-sp-calc]').innerText) && /100/.test(document.querySelector('[data-sp-total]').innerText)), 'المعاينة ≈ 257.13€ · 282.84$ والمجموع 100');
  /* ربط منتج */
  await pg.fill(card('sp-1') + ' [data-sp-row="0"] [data-sp-q]', P1.barcode); await sleep(900);
  await pg.click(card('sp-1') + ' [data-sp-row="0"] [data-sp-pick="0"]'); await sleep(200);
  await pg.fill(card('sp-1') + ' [data-sp-row="1"] [data-sp-q]', P2.barcode); await sleep(900);
  await pg.click(card('sp-1') + ' [data-sp-row="1"] [data-sp-pick="0"]'); await sleep(200);
  ok(await pg.evaluate(() => document.querySelector('[data-sp-row="0"] [data-sp-q]').value.length > 0), 'ربط المنتج عبر البحث');
  await pg.click(card('sp-1') + ' [data-sp-save]'); await sleep(900);
  d = await H.call('/__dump', undefined, 'GET'); const S1 = d.gmt_eu_parcels.find(x => x.id === 'sp-1');
  ok(S1.parts.length === 2 && S1.parts[0].product_id === P1.id && S1.parts[1].product_id === P2.id && S1.parts[0].pct === 85.71, 'parts انحفظت مع ربط المنتجات');
  ok((d.gmt_combo_templates || []).some(x => x.key === 'p:combo-9' && x.parts.length === 2), 'القالب انحفظ بالمفتاح p:combo-9');
  ok(await pg.evaluate(() => /2 قطع|٢ قطع/.test(document.querySelector('[data-eu-card="sp-1"] [data-eu-parts]').innerText) && /الكاميرا/.test(document.querySelector('[data-eu-card="sp-1"] [data-eu-parts]').innerText)), 'سطر «🧩 N قطع» بالبطاقة');
  /* تدريب: نفس المنتج ⇒ تعبئة من القالب */
  await pg.click(card('sp-2') + ' [data-eu-more]'); await sleep(150);
  await pg.click(card('sp-2') + ' [data-eu-split]'); await sleep(500);
  ok(await pg.evaluate(() => { const b = document.querySelector('[data-eu-card="sp-2"] [data-eu-split-box]'); return !!b && /نفس تفكيك المرّة الماضية/.test(b.innerText) && b.querySelector('[data-sp-row="0"] [data-sp-n]').value === 'الكاميرا'; }), 'تعبئة مقترحة من القالب + الملاحظة');
  await pg.click(card('sp-2') + ' [data-sp-close]');
  /* تطبيق / تراجع */
  await pg.evaluate(() => { window.__cf = 0; GMTAsk.confirm = async () => { window.__cf++; return true; }; });   /* (B1541) GMTAsk بدل confirm الأصلي */
  await pg.click(card('sp-1') + ' [data-eu-apply]'); await sleep(700);
  d = await H.call('/__dump', undefined, 'GET');
  ok(!!d.gmt_eu_parcels.find(x => x.id === 'sp-1').split_applied_at && await pg.evaluate(() => /مطبّق على الفاتورة/.test(document.querySelector('[data-eu-card="sp-1"]').innerText) && !!document.querySelector('[data-eu-card="sp-1"] [data-eu-undo]')), 'تطبيق على الفاتورة: split_applied_at + شارة ✅');
  await pg.click(card('sp-1') + ' [data-eu-undo]'); await sleep(700);
  d = await H.call('/__dump', undefined, 'GET');
  ok(!d.gmt_eu_parcels.find(x => x.id === 'sp-1').split_applied_at && await pg.evaluate(() => !!document.querySelector('[data-eu-card="sp-1"] [data-eu-apply]') && window.__cf === 0 && !!document.querySelector('[data-gmt-undo-bar] [data-u]')), 'تراجع: انمسح + رجع زرّ التطبيق (بلا سؤال + شريط «↶ تراجع» · SH-F08)');
  const split = async () => !!(await H.call('/__dump', undefined, 'GET')).gmt_eu_parcels.find(x => x.id === 'sp-1').split_applied_at;
  await pg.click('[data-gmt-undo-bar] [data-u]'); await sleep(900); ok(await split(), 'شريط التراجع بعد الرجوع ⇒ انطبّق التفكيك من جديد');
  await pg.click(card('sp-1') + ' [data-eu-undo]'); await sleep(700); ok(!(await split()), 'وبيرجع كمان من زرّه');
  /* صور الوصول */
  await pg.click(card('sp-1') + ' [data-eu-photos]'); await sleep(200);
  ok(await pg.evaluate(() => document.querySelectorAll('[data-eu-ph-box] [data-ph-target] option').length === 3 && document.querySelector('[data-ph-prod]').checked && document.querySelectorAll('[data-ph-kind] option').length === 4), 'صناديق الصور: هدف (كلّها + قطعتين) · 4 أنواع · خيار المنتج مفعّل');
  await pg.selectOption(card('sp-1') + ' [data-ph-target]', '0'); await pg.selectOption(card('sp-1') + ' [data-ph-kind]', 'box');
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGP4z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg==', 'base64');
  await pg.setInputFiles(card('sp-1') + ' [data-ph-file]', { name: 'a.png', mimeType: 'image/png', buffer: png }); await sleep(1500);
  d = await H.call('/__dump', undefined, 'GET'); const S1b = d.gmt_eu_parcels.find(x => x.id === 'sp-1'), PR = d.products.find(x => x.id === P1.id);
  ok(S1b.photos.length === 1 && S1b.photos[0].part === 0 && S1b.photos[0].kind === 'box' && /products-images\/eu\/sp-1\//.test(S1b.photos[0].url), 'parcel.photos فيها صورة (part=0, kind=box)');
  ok(await pg.evaluate(() => { const t = document.querySelector('[data-eu-card="sp-1"] [data-eu-thumbs]'); return !!t && t.querySelectorAll('a[target="_blank"]').length === 1 && /1/.test(t.innerText); }), 'الصورة المصغّرة ظاهرة مع العدّاد');
  ok(PR && (PR.images || []).indexOf(S1b.photos[0].url) >= 0 && PR.image_url === S1b.photos[0].url && PR.image_meta && PR.image_meta[S1b.photos[0].url] && PR.image_meta[S1b.photos[0].url].k === 'box', 'صور المنتج: images + image_url + image_meta');
  await pg.setViewportSize({ width: 390, height: 844 }); await sleep(300);
  await pg.click(card('sp-2') + ' [data-eu-split]'); await sleep(500);
  ok(await pg.evaluate(() => { const b = document.querySelector('[data-euparcels] > div'); return document.documentElement.scrollWidth <= 392 && b.scrollWidth <= b.clientWidth + 1; }), 'محرّر التفكيك عالهاتف 390: بلا تمرير أفقي');
  await pg.click(card('sp-2') + ' [data-sp-close]');
  /* (B1518) نقطة الاستلام: صندوق «روح استلمه» + آخر يوم + خريطة + «✅ استلمتها» · المجموعات · نسخ كلّ الأرقام · بلا مراجع داخلية */
  await H.call('/rest/v1/gmt_eu_parcels', [{ id: 'pk-1', title: 'كاميرا للاستلام', status: 'pickup', carrier: 'hermes', tracking: '53338169402099', eur_price: 50, eur_total: 50, invoice_id: 981, note: 'من البائع (B1470)', status_note: 'تلقائي: جاهزة بنقطة الاستلام', created_at: '2026-12-05T00:00:00Z',
    auto_code: 'AvailableForPickup', auto_status: 'جاهزة بنقطة الاستلام', auto_event: { code: 'AvailableForPickup', event: 'Die Sendung liegt im Hermes PaketShop Kiosk Mitte, Hauptstr. 1, 10115 Berlin max. 7 Werktage zur Abholung bereit.', event_at: new Date().toISOString() },
    auto_hist: [{ code: 'AvailableForPickup', status: 'جاهزة بنقطة الاستلام', event: 'Die Sendung liegt im Hermes PaketShop Kiosk Mitte, Hauptstr. 1, 10115 Berlin max. 7 Werktage zur Abholung bereit.', at: new Date().toISOString() }, { code: 'InTransit', status: 'بالطريق', event: 'Die Sendung wurde von Hermes aus dem PaketShop abgeholt.', at: new Date().toISOString() }] }]);
  await pg.setViewportSize({ width: 1366, height: 900 });
  await pg.click('[data-eu-x]'); await pg.evaluate(() => openEuParcels()); await pg.waitForSelector('[data-euparcels]', { timeout: 8000 }); await sleep(800);
  ok(await pg.evaluate(() => { const g = document.querySelector('[data-eu-group]'); return !!g && g.getAttribute('data-eu-group') === 'act' && !!g.querySelector('[data-eu-card="pk-1"]') && !!document.querySelector('[data-eu-group="way"]'); }), '(B1518) المجموعات: «لازم تتصرّف» فوق (نقطة الاستلام) ثمّ «بالطريق»');
  ok(await pg.evaluate(() => { const c = document.querySelector('[data-eu-card="pk-1"]'), b = c.querySelector('[data-eu-pickup]'); return !!b && /روح استلمه قبل/.test(b.innerText) && /باقي [789] أيام/.test(b.innerText) && /Kiosk Mitte/.test(b.innerText) && /maps/.test(b.querySelector('[data-eu-map]').href) && !!c.querySelector('[data-eu-got]') && !!c.querySelector('[data-eu-steps]'); }), '(B1518) صندوق الاستلام: المحلّ + آخر يوم + خريطة + «استلمتها» + شريط المراحل');
  ok(await pg.evaluate(() => { const c = document.querySelector('[data-eu-card="pk-1"]').innerText; return !/B1470|seq/.test(c) && !/تلقائي: جاهزة/.test(c); }), '(B1518) بلا مراجع داخلية (seq) ولا تكرار «تلقائي:»');
  /* (PUR-F37) الملاحظة الطويلة صارت تحت «المزيد» (كتابة أقلّ بالكرت) */
  await pg.click('[data-eu-card="pk-1"] [data-eu-more]'); await sleep(200);
  ok(await pg.evaluate(() => { const c = document.querySelector('[data-eu-card="pk-1"]').innerText; return /من البائع/.test(c) && !/B1470|seq/.test(c); }), '(PUR-F37) الملاحظة بتظهر تحت «المزيد» ومن غير مراجع داخلية');
  await pg.click('[data-eu-card="pk-1"] [data-eu-more]'); await sleep(150);
  ok(await pg.evaluate(() => /بانتظار الاستلام\s*\n?\s*1/.test(document.querySelector('[data-eu-sum]').innerText) && !!document.querySelector('[data-eu-bans] [data-eu-ban]') && /المفتوح ≈/.test(document.querySelector('[data-eu-sum]').innerText)), '(B1518) الملخّص: لازم تتصرّف + المفتوح بالدولار');
  await pg.click('[data-eu-card="pk-1"] [data-eu-more]'); await sleep(150); await pg.click('[data-eu-card="pk-1"] [data-eu-hist-btn]'); await sleep(150);
  ok(await pg.evaluate(() => { const p = document.querySelector('[data-eu-card="pk-1"] [data-eu-path]'); return !!p && /ناطرك بنقطة الاستلام/.test(p.innerText) && /أخدت الطرد/.test(p.innerText); }), '(B1518) «📜 مسار الطرد» بالعربي');
  await pg.evaluate(() => { window.__clip = null; try { Object.defineProperty(navigator, 'clipboard', { value: { writeText: t => { window.__clip = t; return Promise.resolve(); } }, configurable: true }); } catch (_) {} });
  await pg.click('[data-eu-copyall]'); await sleep(200);
  ok(await pg.evaluate(() => typeof window.__clip === 'string' && /53338169402099/.test(window.__clip) && window.__clip.split('\n').length >= 2), '(B1502/B1518) «📋 كلّ الأرقام» بينسخ أرقام الطرود المفتوحة سطر سطر');
  await pg.click('[data-eu-card="pk-1"] [data-eu-got]'); await sleep(800);
  d = await H.call('/__dump', undefined, 'GET');
  ok(d.gmt_eu_parcels.find(x => x.id === 'pk-1').status === 'arrived' && await pg.evaluate(() => !!document.querySelector('[data-eu-group="done"] [data-eu-card="pk-1"] [data-eu-photos]')), '(B1518) «✅ استلمتها» ⇒ وصلتني + زرّ «📷 صوّرها»');
  /* (B1492) متوسّط سعر الصرف لكلّ فاتورة — زرّ 💱 ⇒ rpc ⇒ الدولار بالبطاقة */
  ok(await pg.evaluate(() => { const b = document.querySelector('[data-eu-rate="981"]'); return !!b && /1€ = 1\.1\$/.test(b.textContent); }), '(B1492) زرّ سعر صرف فاتورة التجميع المفتوحة (1.1 من الفاتورة — بلا افتراضي B1541)');
  await pg.evaluate(() => { GMTAsk.prompt = async () => '1.2'; });   /* (B1541) GMTAsk.prompt بدل prompt الأصلي */
  await pg.click('[data-eu-rate="981"]'); await sleep(600);
  d = await H.call('/__dump', undefined, 'GET');
  ok(Number((d.import_log || []).find(x => x.id === 981).eur_rate) === 1.2 && await pg.evaluate(() => /1€ = 1\.2\$/.test(document.querySelector('[data-eu-rate="981"]').textContent) && [...document.querySelectorAll('[data-eu-usd]')].some(e => /1€ = 1\.2\$/.test(e.getAttribute('title') || ''))), '(B1492) السعر انحفظ بالفاتورة + البطاقات بالدولار على 1.2');
  /* (B1541) «سلّمتها الشركة» ≠ «وصلتني» · التأكيد للأدمن بس · الحفظ المشروط · بلا سعر صرف افتراضي */
  await H.call('/rest/v1/gmt_eu_parcels', [{ id: 'dl-1', title: 'طرد سلّمته الشركة', status: 'delivered', carrier: 'dhl', tracking: '00340434161094049999', eur_price: 20, eur_total: 20, created_at: '2026-12-05T00:00:00Z', updated_at: '2026-12-05T00:00:00Z', auto_code: 'Delivered', auto_status: 'انسلّمت' },
    { id: 'nr-1', title: 'قطعة فاتورتها بلا سعر', status: 'transit', carrier: 'dhl', eur_price: 30, eur_total: 30, invoice_id: 983, created_at: '2026-12-05T00:00:00Z' }]);
  await H.call('/rest/v1/import_log', [{ id: 983, inv_number: 'DE-NORATE', inv_type: 'germany', supplier: 'تجميع', inv_date: '2026-12-05', status: 'transit', total_amount: 0, items_snapshot: [], created_at: '2026-12-05T00:00:00Z' }]);
  await H.call('/rest/v1/gmt_tracking_health', [{ id: 1, bots: [{ key: 'orders', name: 'تتبّع الأوردرات', ok_at: new Date().toISOString(), cron: { active: true, fails24: 0 } }, { key: 'inbound', name: 'تتبّع الوارد', ok_at: new Date(Date.now() - 5 * 3600e3).toISOString(), cron: { active: true, fails24: 0 } }, { key: 'eu', ok_at: new Date().toISOString() }] }]);
  await pg.evaluate(() => { document.querySelectorAll('[data-euparcels]').forEach(x => x.remove()); }); await pg.evaluate(() => { ships.push({ id: 983, inv_number: 'DE-NORATE', inv_type: 'germany', supplier: 'تجميع', status: 'transit', total_amount: 0 }); openEuParcels(); }); await sleep(1200);
  await pg.waitForSelector('[data-eu-health-bot]', { timeout: 5000 }).catch(() => {});
  ok(await pg.evaluate(() => { const o = document.querySelector('[data-eu-health-bot="orders"]'), i = document.querySelector('[data-eu-health-bot="inbound"]'); return !!o && o.dataset.ok === '1' && !/واقف/.test(o.textContent) && !!i && i.dataset.ok === '0' && /واقف/.test(i.textContent) && !document.querySelector('[data-eu-health-bot="eu"]'); }), '(B1541) صحّة بوتات التتبّع التلاتة بسطر واحد: الأوردرات ✓ · الوارد ⚠️ واقف (أوروبا بسطرها)');
  ok(await pg.evaluate(() => { const c = document.querySelector('[data-eu-group="act"] [data-eu-card="dl-1"]'); return !!c && /سلّمتها الشركة/.test(c.innerText) && /صارت بإيدي/.test(c.querySelector('[data-eu-got]').innerText); }), '(B1541) Delivered ⇒ «📬 سلّمتها الشركة» بـ«لازم تتصرّف» + «✅ صارت بإيدي» (مو وصلتني لحالها)');
  ok(await pg.evaluate(() => { const c = document.querySelector('[data-eu-card="nr-1"]'); return !!c && !!c.querySelector('[data-eu-norate]') && !c.querySelector('[data-eu-usd]'); }), '(B1541) فاتورة بلا سعر صرف ⇒ «⚠️ سعر صرف الفاتورة ناقص» بدل 1.10 مخترع');
  ok(await pg.evaluate(() => { const l = document.querySelector('[data-eu-stalled-list]'); return !l || /⏸️ شحنات بلا تحديث/.test(l.innerText); }), '(B1904) شريط «⏸️ شحنات بلا تحديث» بأعلى الشاشة (إن وُجدت واقفة) وما بيكسر العرض');
  await pg.evaluate(() => sessionStorage.removeItem('gmt_admin_mode'));
  await pg.click('[data-eu-card="dl-1"] [data-eu-got]'); await sleep(700);
  d = await H.call('/__dump', undefined, 'GET');
  ok(d.gmt_eu_parcels.find(x => x.id === 'dl-1').status === 'delivered', '(B1541) غير الأدمن ما بيقدر يأكّد «وصلتني» (الاستلام للأدمن بس)');
  ok(await pg.evaluate(async () => { const r = await GMTPoReceive.receive({ id: 1, inv_type: 'instant', status: 'transit' }, {}); return !!(r && r.error && /للأدمن/.test(r.error)); }), '(B1541) الاستلام الموحّد GMTPoReceive.receive للأدمن بس');
  await pg.evaluate(() => sessionStorage.setItem('gmt_admin_mode', '1'));
  await H.call('/rest/v1/gmt_eu_parcels?id=eq.dl-1', { updated_at: '2026-12-06T09:00:00Z', title: 'طرد سلّمته الشركة (عدّله غيري)' }, 'PATCH');
  await pg.click('[data-eu-card="dl-1"] [data-eu-got]'); await sleep(800);
  d = await H.call('/__dump', undefined, 'GET'); const DL = d.gmt_eu_parcels.find(x => x.id === 'dl-1');
  ok(DL.status === 'arrived' && DL.updated_by === 'فاحص النظام', '(B1541) الأدمن ⇒ وصلتني + updated_by (للسجلّ)');
  /* (B1493) «اشتريت قبل» — المقارنة بسعر البائع الأصلي */
  await pg.click('[data-eu-new]'); await sleep(200);
  await pg.fill('[data-ef="title"]', 'عدسة كاميرا كانون'); await sleep(150);
  ok(await pg.evaluate(() => /اشتريت قبل/.test(document.querySelector('[data-eu-hist]').textContent) && /سعر البائع/.test(document.querySelector('[data-eu-hist]').textContent)), '(B1493) «📊 اشتريت قبل» بسعر البائع الأصلي والواصل');
  await pg.click('[data-eu-cancel-form]'); await sleep(150);
  /* (B1490/B1491) الصق رسالة الشراء ⇒ تعبئة لحالها */
  await pg.evaluate(() => { const x = document.querySelector('[data-eu-cancel-form]'); if (x) x.click(); });
  await pg.click('[data-eu-new]'); await sleep(200);
  await pg.fill('[data-eu-paste]', 'Reserviert. DJI AIR 3S leerer\n\nVersandkarton\nVerfügbarkeit bestätigt\n\n13,40 €\n\nBetrag\n\nKäuferschutz\n\nVersand\n\nAktionsrabatt\n\n9,00 €\n\n0,91 €\n\n5,90 €\n\n-2,41 €\n53339169400249');
  await pg.click('[data-eu-parse]'); await sleep(150);
  ok(await pg.evaluate(() => { const q = k => document.querySelector('[data-ef="' + k + '"]').value; return q('title') === 'DJI AIR 3S leerer Versandkarton' && q('tracking') === '53339169400249' && q('carrier') === 'hermes' && q('eur_price') === '9' && q('eur_discount') === '2.41' && document.querySelector('[data-eu-prev-val]').textContent === '13.4' && /تعبّت/.test(document.querySelector('[data-eu-parse-msg]').textContent); }), '(B1490) لصق ملخّص Kleinanzeigen ⇒ الاسم + التتبّع + هيرمس + 13.40€');
  await pg.fill('[data-eu-paste]', 'DJI Mini 4 Pro كلفتني 420 يورو 53339169400250'); await pg.click('[data-eu-parse]'); await sleep(150);
  ok(await pg.evaluate(() => { const q = k => document.querySelector('[data-ef="' + k + '"]').value; return q('title') === 'DJI Mini 4 Pro' && q('eur_price') === '420' && /واصلة/.test(q('note')); }), '(B1491) «الاسم + الكلفة + التتبّع» ⇒ كلفة واصلة');
  /* (PUR-D14c) نصّ البائع يميّز DPD عن Hermes عند رقم ١٤ خانة، والنصّ الغائب يُظهر التحذير. */
  await pg.fill('[data-eu-paste]', 'DJI Mini 4 Pro\nالشحن DPD\n53339169400251'); await pg.click('[data-eu-parse]'); await sleep(150);
  ok(await pg.evaluate(() => document.querySelector('[data-ef="carrier"]').value === 'dpd' && getComputedStyle(document.querySelector('[data-eu-carrier-warn]')).display === 'none'), '(PUR-D14c) لصق DPD + رقم ١٤ خانة ⇒ DPD بلا تحذير');
  await pg.fill('[data-ef="tracking"]', '53339169400253'); await sleep(100);
  ok(await pg.evaluate(() => document.querySelector('[data-ef="carrier"]').value === 'dpd' && getComputedStyle(document.querySelector('[data-eu-carrier-warn]')).display === 'none'), '(PUR-D14c) تعديل رقم التتبّع بعد اللصق يحافظ على سياق DPD');
  await pg.fill('[data-eu-paste]', 'DJI Mini 4 Pro\n53339169400252'); await pg.click('[data-eu-parse]'); await sleep(150);
  ok(await pg.evaluate(() => document.querySelector('[data-ef="carrier"]').value === 'hermes' && getComputedStyle(document.querySelector('[data-eu-carrier-warn]')).display !== 'none'), '(PUR-D14c) رقم ١٤ خانة بلا اسم شركة ⇒ Hermes مع التحذير');
  await pg.click('[data-eu-cancel-form]'); await sleep(150);
  await pg.setViewportSize({ width: 390, height: 844 }); await sleep(300);
  ok(await pg.evaluate(() => { const b = document.querySelector('[data-euparcels] > div'); return document.documentElement.scrollWidth <= 392 && b.scrollWidth <= b.clientWidth + 1; }), 'عالهاتف 390: بلا تمرير أفقي');
  /* (B1493) «فاتوره فيها صف لليورو» + «سعر الشراء الاصلي» */
  await pg.evaluate(() => { document.querySelectorAll('[data-euparcels]').forEach(x => x.remove()); openInvFromList('982'); }); await sleep(900);
  ok(await pg.evaluate(() => { const l = document.querySelector('#invPage [data-inv-eur]'), t = document.querySelector('#invPage [data-inv-eur-total]'); return !!l && /118\.94€/.test(l.textContent) && /سعر البائع 110\.00€/.test(l.textContent) && !!t && /118\.94€ · 110\.00€/.test(t.textContent) && /1€ = 1\.1\$/.test(t.textContent); }), '(B1493) الفاتورة الأوروبية: سطر اليورو لكلّ قطعة + صفّ «باليورو (واصل · سعر البائع الأصلي)»');
  /* (22 ك١) كلفة اليورو كانت جوّا خانة الاسم ⇒ بالحفظ انكتبت باسم المنتج وظهرت بالمتجر — لازم تضلّ برّاها */
  ok(await pg.evaluate(() => { const L = document.querySelectorAll('#invPage [data-inv-eur]'); return L.length > 0 && ![...L].some(x => x.closest('[contenteditable="true"]')) && ![...document.querySelectorAll('#invPage .inv-name')].some(n => /€|سعر البائع|× 1\.1/.test(n.textContent)); }), 'خانة اسم البند بالفاتورة ما فيها سعر الشراء (ما بينحفظ باسم المنتج)');
  const real = errs.filter(e => !/favicon|404|400|406|status of 503/.test(e));
  ok(!real.length, 'لا أخطاء JS: ' + JSON.stringify(real.slice(0, 2)));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
