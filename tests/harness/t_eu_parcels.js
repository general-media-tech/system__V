// شحناتي بأوروبا — gmt-euparcels.js
const H = require('./h.js');
const EU = require('../../gmt-euparcels.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  /* صافٍ (node + المتصفّح) */
  ok(EU.carrierOf('53338169402024') === 'hermes' && EU.carrierOf('1Z999AA10123456784') === 'ups' && EU.carrierOf('00340434161094042557') === 'dhl' && EU.carrierOf('12345678901') === 'gls' && EU.carrierOf('abc') === 'other', 'carrierOf');
  ok(/myhermes/.test(EU.trackUrl('hermes', '53338169402024')) && /53338169402024/.test(EU.trackUrl('hermes', '53338169402024')) && EU.trackUrl('other', '123') === '' && EU.trackUrl('dhl', '') === '', 'trackUrl');
  ok(EU.eurTotal({ eur_price: 110, eur_protection: 5.45, eur_shipping: 5.9, eur_discount: 2.41 }) === 118.94, 'eurTotal = 118.94');
  const sm = EU.summary([{ status: 'transit', eur_total: 10 }, { status: 'arrived', eur_total: 20 }, { status: 'problem', eur_total: 5 }, { status: 'cancelled', eur_total: 100 }]);
  ok(sm.open === 2 && sm.arrived === 1 && sm.problem === 1 && sm.eurOpen === 15 && sm.eurAll === 35, 'summary ' + JSON.stringify(sm));
  await H.seed();
  await H.call('/rest/v1/import_log', [{ id: 981, inv_number: 'DE-TEST-1', inv_type: 'germany', supplier: 'تجميع ألمانيا', inv_date: '2026-12-01', status: 'transit', total_amount: 0, items_snapshot: [], created_at: '2026-12-01T00:00:00Z' }]);
  const { browser, pg, errs } = await H.open('purchase.html', { init: H.ADMIN_INIT, w: 1366, h: 900, mobile: false, wait: 6000 });
  ok(await pg.evaluate(() => EU_ok = !!window.GMTEuParcels && GMTEuParcels.carrierOf('53338169402024') === 'hermes'), 'الوحدة محمّلة بالصفحة');
  await pg.click('#btn-eu-parcels'); await pg.waitForSelector('[data-euparcels]', { timeout: 8000 });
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
ok(await pg.evaluate(() => { const c = document.querySelector('[data-eu-card]'); return !!c && /عدسة كاميرا/.test(c.innerText) && /تتبّع/.test(c.innerText) && /118\.94€/.test(c.innerText) && /DE-TEST-1/.test(c.innerText); }), 'البطاقة: تتبّع + 118.94€ + الفاتورة');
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
  await pg.selectOption('[data-eu-card] [data-eu-st]', 'cancelled'); await sleep(500);
  d = await H.call('/__dump', undefined, 'GET');
  ok(d.gmt_eu_parcels.every(x => x.status === 'bought'), 'الإلغاء بلا سبب مرفوض');
  /* وصلتني */
  await pg.evaluate(() => document.querySelectorAll('[data-eu-card]')[1].querySelector('[data-eu-st]').id = 'tgt');
  await pg.selectOption('#tgt', 'arrived'); await sleep(800);
  d = await H.call('/__dump', undefined, 'GET'); const A = d.gmt_eu_parcels.find(x => x.title === 'عدسة كاميرا');
  ok(A.status === 'arrived' && A.stage_dates.arrived, 'الحالة arrived بالقاعدة');
  ok(await pg.evaluate(() => /وصلتني/.test([...document.querySelectorAll('[data-eu-pill]')].map(p => p.innerText).join('|')) && /وصلتني 1/.test(document.querySelector('[data-eu-sum]').innerText)), 'الشارة والملخّص تحدّثوا');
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
  await pg.click('[data-eu-x]'); await pg.click('#btn-eu-parcels'); await pg.waitForSelector('[data-euparcels]', { timeout: 8000 }); await sleep(800);
  ok(await pg.evaluate(() => { const a = document.querySelector('[data-eu-auto]'); return !!a && /بالطريق/.test(a.innerText) && /Sendung in Zustellung/.test(a.innerText) && /Leipzig/.test(a.innerText); }), 'سطر التتبّع التلقائي بالبطاقة');
  ok(await pg.evaluate(() => { const b = document.querySelector('[data-eu-bot]'); return !!b && /17TRACK/.test(b.innerText) && !!b.querySelector('[data-eu-sync]'); }), 'شريط البوت: بانتظار مفتاح 17TRACK + زر تحديث');
  await pg.click('[data-eu-sync]'); await sleep(800);
  ok(await pg.evaluate(() => !document.querySelector('[data-eu-sync]').disabled && !!document.querySelector('[data-eu-auto]')), 'زر «حدّث الآن» اشتغل وانفكّ');
  await pg.setViewportSize({ width: 390, height: 844 }); await sleep(300);
  ok(await pg.evaluate(() => { const b = document.querySelector('[data-euparcels] > div'); return document.documentElement.scrollWidth <= 392 && b.scrollWidth <= b.clientWidth + 1; }), 'عالهاتف 390: بلا تمرير أفقي');
  const real = errs.filter(e => !/favicon|404|400|406|status of 503/.test(e));
  ok(!real.length, 'لا أخطاء JS: ' + JSON.stringify(real.slice(0, 2)));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
