// (CAT-F07 · CAT-F04 · CAT-D01 · CAT-D02) «نواقص الكتالوج» جوّا المنتجات: العدّاد بيفلتر · الكلفة والأدوات للأدمن بس · تعريف الاستخدام موافق/عدّل/تخطّي/رجوع وبيكمّل ·
// الاستخدام المجهول بينقال مو معروف · كلفة ناقصة من آخر فاتورة بكبسة ورجوع
const H = require('./h.js'), C = require('../../gmt-catalog-care.js'), A = require('../../tools/catalog/catalog_audit.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms)); const real = e => e.filter(x => !/Failed to load resource|status of|ERR_|أصول ناقصة/.test(x));
const dump = () => H.call('/__dump', undefined, 'GET'); const page = encodeURI('المنتجات.html');
(async () => {
  /* ① منطق صافٍ */
  ok(JSON.stringify(C.TYPE) === JSON.stringify(A.TYPE), 'قاموس الأنواع = قاموس تقرير الكتالوج حرفيّاً');
  const s1 = C.suggestDef({ name: 'YM-S100', group_name: 'هيد لايت ورؤوس اضائة', specs: { 'القدرة': '100 وات', 'اللون': 'أسود' } });
  ok(s1.known && s1.text === C.TYPE['هيد لايت ورؤوس اضائة'] + ' 100 وات' && /المجموعة.*القدرة/.test(s1.from), 'الاقتراح من المجموعة والمواصفة بس، وبيقول من وين: ' + JSON.stringify(s1));
  const s2 = C.suggestDef({ name: 'RC-N3', group_name: 'مجموعة غريبة', category: 'متفرقات' }), s3 = C.suggestDef({ name: 'X1', group_name: '' });
  ok(!s2.known && !s2.text && !s3.known, 'مجموعة مو معروفة ⇐ «مو معروف» بلا تخمين');
  ok(C.addAlt('هيد، راس', 'هولدر موبايل') === 'هيد، راس، هولدر موبايل' && C.addAlt('هيد', 'هيد') === null && C.addAlt(null, 'هيد') === 'هيد', 'بينضاف للأسماء البديلة بلا تكرار');
  const h = C.costHints([{ inv_number: 'OLD', inv_date: '2026-01-01', currency: 'USD', items_snapshot: [{ id: 'a', unit_price: 10 }] }, { inv_number: 'NEW', inv_date: '2026-05-01', currency: 'USD', items_snapshot: [{ id: 'a', unit_price: 14 }] },
    { inv_number: 'EUR', inv_date: '2026-06-01', currency: 'EUR', items_snapshot: [{ id: 'a', unit_price: 99 }] }, { inv_number: 'CX', inv_date: '2026-07-01', status: 'cancelled', items_snapshot: [{ id: 'a', unit_price: 77 }] }]);
  ok(h.a.cost === 14 && h.a.inv === 'NEW' && h.a.wide, 'اقتراح الكلفة = آخر فاتورة بالدولار (مو اليورو ولا الملغية) + تنبيه الفرق');
  ok(C.oddPrice({ price: 0 }, null, 3).join() === 'zero' && C.oddPrice({ price: 5 }, { cost_price: 7, net_cost: 6 }, 0).join() === 'loss,floor' && !C.oddPrice({ price: 9 }, { cost_price: 7, net_cost: 8 }, 1).length, 'الأسعار الغريبة');

  /* ② الشاشة */
  await H.seed();
  for (const p of (await dump()).products) await H.call('/rest/v1/products?id=eq.' + p.id, { brand: 'x', group_name: 'عدسات', image_url: 'img/logo.png', specs: { a: 1 }, price: 100, cost_price: 5, net_cost: 6, name: 'منتج ' + p.barcode }, 'PATCH');
  const [U1, U2, U3] = await H.call('/rest/v1/products', [
    { name: 'YM-S100', barcode: 'CC1', price: 90, cost_price: 0, haleb: 2, group_name: 'هيد لايت ورؤوس اضائة', image_url: 'img/logo.png', specs: { 'القدرة': '100 وات' }, brand: null },
    { name: 'RC-N3', barcode: 'CC2', price: 50, cost_price: 80, haleb: 1, group_name: 'مجموعة غريبة', image_url: null, alt_names: null, specs: null, brand: 'DJI' },
    { name: 'AD200', barcode: 'CC3', price: 0, cost_price: 20, haleb: 4, group_name: 'فلاشات', image_url: 'img/logo.png', alt_names: 'فلاش قديم', specs: { 'x': 'y' }, brand: 'Godox' },
    { name: 'خلصان بلا سعر', barcode: 'CC9', price: 0, cost_price: 0, haleb: 0, group_name: 'فلاشات', image_url: 'img/logo.png', alt_names: 'x', specs: { 'x': 'y' }, brand: 'Godox' }]);
  await H.call('/rest/v1/import_log', [{ inv_number: 'IMP-9', supplier: 'مورّد', inv_date: new Date().toISOString().slice(0, 10), created_at: new Date().toISOString(), status: 'arrived', currency: 'USD', items_snapshot: [{ id: U1.id, name: 'YM-S100', qty: 2, unit_price: 41.5 }] }]);

  /* موظّف: بلا كلفة ولا أدوات أدمن */
  {
    const { browser, pg, reqs, errs } = await H.open(page, { init: H.STAFF_INIT, w: 390, h: 844, wait: 3000 });
    const R = []; pg.on('request', r => R.push(r.url()));
    await pg.click('#care [data-c="open"]'); await sleep(600);
    const t = await pg.evaluate(() => document.getElementById('care').innerText);
    ok(/بلا ماركة\s*1/.test(t) && /بلا صور\s*1/.test(t) && /بلا مواصفات\s*1/.test(t) && !/بلا كلفة|تعريف الاستخدام \d|تحت الكلفة/.test(t), 'الموظّف: العدّادات العاديّة بلا كلفة: ' + t.replace(/\s+/g, ' ').slice(0, 160));
    ok(!R.some(u => /cost_price|import_log/.test(decodeURIComponent(u))), 'والموظّف: ما في ولا طلب للكلفة أو فواتير الشراء من الأداة');
    await pg.click('#care [data-k="brand"]'); await sleep(200);
    ok(await pg.evaluate(() => document.querySelectorAll('#grid .card').length === 1 && /YM-S100/.test(document.querySelector('#grid').innerText) && /بلا ماركة/.test(document.getElementById('cnt').textContent)), 'كبسة على «بلا ماركة 1» ⇐ المنتج نفسه بس');
    await pg.click('#care [data-c="all"]'); await sleep(200); ok(await pg.evaluate(() => document.querySelectorAll('#grid .card').length > 3), '«كلّ المنتجات» بترجّعهم');
    ok(!real(errs).length, 'الموظّف: لا أخطاء JS ' + real(errs).slice(0, 2).join(' / ')); await browser.close();
  }
  for (const [w, mob] of [[390, true], [1366, false]]) {
    const { browser, pg, errs } = await H.open(page + '?care=new', { init: H.ADMIN_INIT, w, h: 850, mobile: mob, wait: 3500 });
    if (mob) {
      ok(await pg.evaluate(() => document.querySelectorAll('#grid .card').length === 1 && /YM-S100/.test(document.getElementById('grid').innerText)), 'رابط فاتورة الشراء (?care=new) ⇐ منتج الفاتورة الناقص بس');
      const t = await pg.evaluate(() => document.getElementById('care').innerText.replace(/\s+/g, ' '));
      ok(/بلا سعر بيع 1/.test(t), '(seq 2794) الخلصان بلا سعر وبلا كلفة ما بينعدّ'); ok(/بلا كلفة 1/.test(t) && /البيع تحت الكلفة 1/.test(t) && /بلا سعر وعليه مخزون 1/.test(t) && /تعريف الاستخدام 3/.test(t), 'الأدمن: الكلفة والأسعار الغريبة والتعريفات: ' + t.slice(0, 260));
      await pg.click('#care [data-k="loss"]'); await sleep(200);
      ok(/كلفة \$80/.test(await pg.textContent('#grid')), '«البيع تحت الكلفة» ⇐ سطر الكلفة ظاهر للأدمن');
      /* تعريف الاستخدام */
      await pg.click('#care [data-c="def"]'); await pg.waitForSelector('#gc-def #gc-in', { timeout: 6000 });
      const D = () => pg.evaluate(() => { const b = document.getElementById('gc-def'); return { n: (b.querySelector('[data-pid]') || {}).textContent, v: (b.querySelector('#gc-in') || {}).value, t: b.innerText, sw: b.querySelector('.gc-b').scrollWidth <= b.querySelector('.gc-b').clientWidth + 1 }; });
      let d = await D(), seen = [d.n];
      ok(d.sw && /باقي 3/.test(d.t), '390: النافذة بلا طفح و«باقي 3»');
      const step = async () => { const n0 = (await D()).n; for (let i = 0; i < 20; i++) { await sleep(150); if ((await D()).n !== n0) return; } };
      for (let i = 0; i < 3; i++) {
        d = await D(); if (!d.n) break;
        if (d.n === 'RC-N3') { ok(/مو معروف عنّا/.test(d.t) && d.v === '', 'RC-N3: «استخدامه مو معروف» والخانة فاضية'); pg.click('#gc-def [data-a="skip"]'); }
        else if (d.n === 'YM-S100') { ok(/100 وات/.test(d.v), 'YM-S100: الاقتراح جاهز: ' + d.v); pg.click('#gc-def [data-a="ok"]'); }
        else { await pg.fill('#gc-in', 'latin only'); await pg.click('#gc-def [data-a="ok"]'); await sleep(300); ok(/اكتب التعريف بالعربي/.test((await D()).t), 'تعريف بلا عربي ⇐ مرفوض'); await pg.fill('#gc-in', 'فلاش كاميرا خارجي'); pg.click('#gc-def [data-a="ok"]'); }
        await step();
      }
      let q = await dump(); const u = id => q.products.find(p => p.id === id);
      ok(/100 وات/.test(u(U1.id).alt_names) && u(U3.id).alt_names === 'فلاش قديم، فلاش كاميرا خارجي' && !u(U2.id).alt_names && u(U3.id).name === 'AD200', 'انكتب بالأسماء البديلة بس (القديمة ضلّت) والمتخطّى ما انلمس');
      ok(q.gmt_audit.filter(x => x.action === 'usage_def').length === 2 && q.gmt_audit.some(x => x.action === 'usage_def_skip' && x.actor), 'كلّ قرار بالسجلّ: مين وشو');
      const lastN = q.gmt_audit.filter(x => /^usage_def/.test(x.action)).pop();
      await pg.click('#gc-def [data-a="undo"]'); await sleep(900); q = await dump();
      ok(q.gmt_audit.some(x => x.action === 'usage_def_undo' && x.entity_id === lastN.entity_id) && (lastN.action === 'usage_def_skip' || String(u(lastN.entity_id).alt_names || '') === String(lastN.old_value || '')) && /باقي 1/.test((await D()).t), '«رجّع آخر قرار» رجّع القيمة والمنتج للقائمة');
      await pg.click('#gc-def [data-x]');
    } else {
      await pg.click('#care [data-c="def"]'); await pg.waitForSelector('#gc-def [data-prog]', { timeout: 6000 });
      ok(/باقي 1/.test(await pg.textContent('#gc-def [data-prog]')), 'جهاز تاني: بيكمّل من محلّ ما وقف (باقي 1)'); await pg.click('#gc-def [data-x]');
      /* الكلفة الناقصة */
      await pg.click('#care [data-c="costs"]'); await pg.waitForSelector('#gc-cost [data-s]', { timeout: 6000 });
      ok(/IMP-9/.test(await pg.textContent('#gc-cost')) && Number((await dump()).products.find(p => p.id === U1.id).cost_price) === 0, 'اقتراح $41.5 من IMP-9 وما انحفظ شي لحاله');
      await pg.click('#gc-cost [data-s]'); await pg.waitForSelector('#gc-cost [data-u]', { timeout: 5000 }).catch(() => {});
      let q = await dump(); ok(Number(q.products.find(p => p.id === U1.id).cost_price) === 41.5 && Number(q.products.find(p => p.id === U1.id).price) === 90 && q.gmt_audit.some(x => x.action === 'cost_fill'), 'بكبسته انحفظت الكلفة وبالسجلّ، والسعر ما تغيّر');
      await pg.click('#gc-cost [data-u]'); await sleep(900); ok(!(Number((await dump()).products.find(p => p.id === U1.id).cost_price) > 0), '«رجّعها» ⇐ رجعت فاضية');
      await pg.click('#gc-cost [data-x]');
      await pg.click('#care [data-c="close"]'); ok(await pg.evaluate(() => document.querySelectorAll('#grid .card').length > 3 && !document.querySelector('#grid [data-cost]')), 'سكّر الأداة ⇐ كلّ المنتجات وبلا كلفة');
    }
    ok(!real(errs).length, w + ': لا أخطاء JS ' + real(errs).slice(0, 2).join(' / ')); await browser.close();
  }
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
