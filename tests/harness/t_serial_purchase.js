// (PUR-F72 · seq 2537 «عندي أكتر من فلاش … بسجّل السيريال نمبر تبعهم، السيريال يتبع لفاتورة الشراء») — أرقام اصطناعية
const H = require('./h.js'), PAGE = 'سجل_الأجهزة.html', OUT = process.env.GMT_OUT || '/tmp/gmt-out';
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); c ? pass++ : fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms)), dump = () => H.call('/__dump', undefined, 'GET');
const T = (pg, q) => pg.evaluate(q => { const e = document.querySelector(q); return e ? e.innerText.replace(/\s+/g, ' ') : ''; }, q);
const press = async (pg, re) => { await pg.waitForSelector('.gmtask-b'); await pg.evaluate(r => { [...document.querySelectorAll('.gmtask-b')].find(b => new RegExp(r).test(b.textContent)).click(); }, re.source); await sleep(1100); };
(async () => {
  { const D = require('../../gmt-serial.js').isDevice, c = 'الإضاءة › فلاشات', y = ['Canon 430ex iiفلاش', 'Canon Speedlite 430EX II — أوبن بوكس', 'Godox TT600 فلاش', 'Godox v1 pro'], n = ['Canon Speedlite Mini Stand ستاند فلاش صغير', 'سوفت بوكس فلاش 25x25سم', 'تريغر فلاش يونغو', 'Godox X5C مُطلِق لفلاش iT32 — كانون', 'براكيت معدني V لفلاشين', '15*17cm diffuser softboxes دفيوزر فلاش'];
    ok(y.every(x => D({ name: x, category: c })) && !n.some(x => D({ name: x, category: c })), 'الفلاش جهاز إله رقم · الستاند والسوفت والتريغر لأ'); }
  await H.seed();
  const [F] = await H.call('/rest/v1/products', [{ name: 'فلاش تجربة', barcode: '5481000000024', price: 120, cost_price: 41, haleb: 6, daraa: 0, category: 'الإضاءة › فلاشات' }]);
  const line = (qty, u) => ({ id: F.id, name: F.name, qty, unit_price: u, orig_unit_price: u });
  await H.call('/rest/v1/import_log', [
    { id: 901, inv_number: 'EU-T-1', inv_type: 'china', status: 'arrived', transferred: true, inv_date: '2026-10-01', items_snapshot: [line(3, 40)] },
    { id: 902, inv_number: 'EU-T-2', inv_type: 'china', status: 'arrived', transferred: true, inv_date: '2026-11-01', items_snapshot: [line(1, 55)] },
    { id: 903, inv_number: 'EU-T-3', inv_type: 'china', status: 'transit', inv_date: '2026-12-01', items_snapshot: [Object.assign(line(2, 41), { serials: [{ code: 'FLTRANSIT77', kind: 'serial', at: '2026-12-20' }] })] }]);
  const st0 = JSON.stringify((await dump()).products.map(p => [p.id, p.haleb, p.cost_price, p.price]));
  const { browser, pg, errs } = await H.open(PAGE + '?tab=need', { init: H.ADMIN_INIT, w: 390, h: 844, wait: 3500 });
  const add = async codes => { await pg.click('[data-gss-add="' + F.id + '|haleb"]'); await pg.waitForSelector('#gmt-serial-entry'); for (const c of codes) { await pg.fill('#gmt-serial-entry [data-se-in]', c); await pg.press('#gmt-serial-entry [data-se-in]', 'Enter'); await sleep(450); } await pg.click('#gmt-serial-entry [data-se-ok]'); await sleep(1700); };
  const row = async c => (await dump()).gmt_serials.find(x => x.code === c) || {};
  // ① قطعتين من نفس الفاتورة ⇐ كبسة وحدة
  await add(['SN43000011', 'SN43000022']); let q = await T(pg, '.gmtask-bx');
  ok(/هالـ2 قطع/.test(q) && /1\/10\/2026/.test(q) && !/1\/11\/2026/.test(q) && !/1\/12\/2026/.test(q), 'بيعرض بس الواصلة اللي بتساع القطعتين (T-2 فيها وحدة · T-3 بالطريق): ' + q.slice(0, 150)); await pg.screenshot({ path: OUT + '/serpur_ask.png' });
  await press(pg, /1\/10\/2026/); await sleep(900); const a = await row('SN43000011'), b = await row('SN43000022');
  ok([a, b].every(x => x.purchase_ref === 'EU-T-1' && String(x.purchase_invoice_id) === '901' && Number(x.purchase_cost) === 40 && String(x.purchased_at).slice(0, 10) === '2026-10-01'), 'كبسة وحدة ⇐ القطعتين انربطوا: الفاتورة والكلفة والتاريخ');
  // ② قطعتين كلّ وحدة من فاتورة
  await add(['SN43000033', 'SN43000044']); q = await T(pg, '.gmtask-bx');
  ok(/SN43000033/.test(q) && /1 من 2/.test(q) && /مربوط 2\/3/.test(q) && /1\/11\/2026/.test(q), 'ما في فاتورة بتساعهم سوا ⇐ بيسأل قطعة قطعة وبيبيّن كم انربط'); await press(pg, /1\/11\/2026/); await sleep(900);
  q = await T(pg, '.gmtask-bx'); ok(/SN43000044/.test(q) && !/1\/11\/2026/.test(q), 'الفاتورة اللي خلصت كمّيتها ما بتنعرض للقطعة التانية'); await press(pg, /1\/10\/2026/); await sleep(1200);
  ok((await row('SN43000033')).purchase_ref === 'EU-T-2' && Number((await row('SN43000033')).purchase_cost) === 55 && (await row('SN43000044')).purchase_ref === 'EU-T-1', 'كلّ سيريال راح لفاتورته وسعرها');
  // ③ خلص المكان ⇐ ما في سؤال، والرقم محفوظ بلا فاتورة مخترعة
  await add(['SN43000055']); ok(!(await pg.$('.gmtask-bx')) && (await row('SN43000055')).status === 'in_stock' && (await row('SN43000055')).purchase_invoice_id == null, 'ما ضلّ مكان بأيّ فاتورة ⇐ محفوظ بلا ربط ولا سؤال');
  // ④ القائمة والبحث
  await pg.click('[data-gss-list="' + F.id + '|haleb"]'); await sleep(500); const l = await pg.evaluate(() => [...document.querySelectorAll('[data-gss-dev]')].map(x => x.innerText.replace(/\s+/g, ' ')));
  ok(l.some(x => /SN43000011.*EU-T-1/.test(x)) && l.some(x => /SN43000033.*EU-T-2/.test(x)) && l.some(x => /SN43000055.*بلا فاتورة شراء/.test(x)), 'جنب كلّ سيريال رقم فاتورته: ' + l.join(' | ')); await pg.screenshot({ path: OUT + '/serpur_list.png' });
  ok(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'بلا طفح أفقي');
  // (PUR-F99) فاتورتين توأم: نفس المورّد واليوم والسعر ⇐ رقم كلّ وحدة تحت اسمها، والكبسة بتربط باللي انكبست
  await H.call('/rest/v1/import_log', [904, 905].map(id => ({ id, inv_number: 'EU-T-' + (id - 900), inv_type: 'instant', supplier: 'مورّد تجربة', status: 'arrived', transferred: true, inv_date: '2026-11-20', items_snapshot: [line(1, 60)] })));
  await add(['SN43000066']); const o = await pg.evaluate(() => [...document.querySelectorAll('.gmtask-b')].filter(b => b.querySelector('[data-inv-num]')).map(b => ({ num: b.querySelector('[data-inv-num]').innerText, t: b.textContent }))); o.sort((x, y) => x.num < y.num ? -1 : 1);   /* اسم الفاتورة صار فيه «رقم N» كمان */
  ok(o.length === 2 && o.map(x => x.num).sort().join() === 'EU-T-4,EU-T-5' && o[0].t.replace(o[0].num, '').replace('رقم 4', '') === o[1].t.replace(o[1].num, '').replace('رقم 5', ''), 'توأم ⇐ الاسم نفسه والرقم بيفرّقهم: ' + JSON.stringify(o)); await pg.screenshot({ path: OUT + '/serpur_twins.png' });
  if (o.length === 2) { await press(pg, new RegExp(o[1].num)); await sleep(900); const z = await row('SN43000066'); ok(z.purchase_ref === o[1].num && String(z.purchase_invoice_id) === '90' + o[1].num.slice(-1) && Number(z.purchase_cost) === 60, 'انربط بالفاتورة اللي انكبست: ' + z.purchase_ref); }
  await pg.click('[data-tab="find"]'); await pg.fill('#q', 'FLTRANSIT77'); await pg.click('#go'); await pg.waitForSelector('[data-in-pur]', { timeout: 8000 }).catch(() => {}); q = await T(pg, '[data-in-pur]');
  ok(/بالطريق/.test(q) && /EU-T-3/.test(q) && /فلاش تجربة/.test(q) && /2026-12-20/.test(q), 'سيريال فاتورته بالطريق ⇐ بيلاقيه مع فاتورته: ' + q); await pg.screenshot({ path: OUT + '/serpur_find.png' });
  await pg.fill('#q', 'NOTHERE9999'); await pg.click('#go'); await pg.waitForSelector('[data-reg]', { timeout: 8000 }); ok(true, 'رقم مو موجود ⇐ متل قبل «سجّله»');
  ok(JSON.stringify((await dump()).products.map(p => [p.id, p.haleb, p.cost_price, p.price])) === st0, 'ولا كمّية ولا كلفة ولا سعر منتج تغيّر');
  ok(!errs.filter(e => !/favicon|404|400|406|Failed to load/.test(e)).length, 'لا أخطاء JS ' + JSON.stringify(errs.slice(0, 2)));
  await browser.close(); console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('✘ ' + e.stack); process.exit(1); });
