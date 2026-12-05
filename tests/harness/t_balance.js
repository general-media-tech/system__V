// (BAL-B1 · seq A1177 / A1342) «📊 الموازنة»: لقطة مخزون ⇐ البداية + شراء ± نقل − مبيعات ± تسويات الجرد = المتوقَّع مقابل الحالي
// + «فرق السجلّ» لأيّ كمّية تغيّرت بلا سطر · إلغاء اللقطة بسبب (ما بتنحذف) · Excel · دستور الأداة (data-gmt-modal · رجوع · موبايل 390).
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  const { prods } = await H.seed();
  const P = prods.map(p => String(p.id));
  const { browser, pg, errs } = await H.open('inventory.html', { init: H.ADMIN_INIT + `window.__ask=[];`, w: 390, h: 820, wait: 5000 });
  ok(await pg.evaluate(() => { const b = document.getElementById('balance-btn'), r = document.getElementById('reconcile-btn'); return !!b && b.style.display === r.style.display; }), 'زرّ «📊 الموازنة» جنب «مطابقة الجرد» وبنفس ظهوره (أدمن)');

  /* ١) بلا لقطات ⇐ شرح + زرّ لقطة */
  await pg.evaluate(() => openBalance()); await pg.waitForTimeout(900);
  const empty = await pg.evaluate(() => { const r = document.getElementById('gmt-bal'); return r && { modal: r.hasAttribute('data-gmt-modal'), t: r.innerText }; });
  ok(empty && empty.modal && /ما في لقطة مخزون لسّا/.test(empty.t) && /افتتاحي/.test(empty.t), 'بلا لقطات: شرح شو يعمل + «لقطة افتتاحي» (data-gmt-modal)');

  /* ٢) لقطة افتتاحي */
  await pg.evaluate(() => { GMTAsk.prompt = async () => 'افتتاحي بعد تسويات الفروع'; });
  await pg.click('#gmt-bal [data-snap]'); await pg.waitForTimeout(1200);
  const s1 = await H.call('/__dump', undefined, 'GET');
  const snap = (s1.gmt_stock_snapshots || [])[0];
  ok(snap && snap.kind === 'opening' && snap.taken_by === 'فاحص النظام' && (s1.gmt_stock_snapshot_lines || []).length === 24, 'اللقطة انحفظت «افتتاحي» باسم المشغّل + سطر لكلّ منتج × فرع (24): ' + (snap && snap.kind));
  ok(/انأخدت «افتتاحي بعد تسويات الفروع».*حلب 72/.test(await pg.locator('#gmt-bal [data-msg]').innerText()), 'رسالة تأكيد بمجاميع الفروع');

  /* ٣) حركات بعد اللقطة: شراء +5 · بيع −2 · تسوية جرد −1 (عجز) · تغيير بلا سطر (+3) */
  const at = '2099-01-01T00:00:00+00:00';
  await H.call('/rest/v1/stock_moves', [
    { branch_key: 'haleb', item_id: P[0], delta: 5, reason: 'purchase', ref_type: 'purchase', created_at: at },
    { branch_key: 'haleb', item_id: P[0], delta: -2, reason: 'sale', ref_type: 'sale', created_at: at },
    { branch_key: 'daraa', item_id: P[1], delta: -1, reason: 'adjust_down', ref_type: 'rebuild', created_at: at }]);
  await H.call('/rest/v1/products?id=eq.' + P[0], { haleb: 9 }, 'PATCH');          // 6 + 5 − 2 = 9 ✔
  await H.call('/rest/v1/products?id=eq.' + P[1], { daraa: 1 }, 'PATCH');          // 2 − 1 = 1 ✔
  await H.call('/rest/v1/products?id=eq.' + P[2], { haleb: 9 }, 'PATCH');          // 6 ⇐ 9 بلا سطر ⇐ فرق +3
  await pg.selectOption('#gmt-bal [data-s]', String(snap.id)); await pg.waitForTimeout(1000);
  const t = await pg.evaluate(() => document.getElementById('gmt-bal').innerText);
  ok(/عجز الجرد\s*1 قطعة/.test(t) && !/(^|\s)-0 /.test(t), 'بطاقة «🔻 عجز الجرد» = 1 قطعة (من فاتورة التسوية بعد اللقطة)');
  ok(/سلامة السجلّ\s*\S*\s*1 منتج تغيّر بلا سطر/.test(t), 'سلامة السجلّ: ⚠️ 1 منتج تغيّر بلا سطر');
  const rows = await pg.evaluate(() => [...document.querySelectorAll('#gmt-bal [data-bal-rows] tr')].slice(1).map(r => [...r.cells].map(c => c.textContent.trim())));
  ok(rows.length === 3, 'فلتر «فيه حركة» بيعرض بس المنتجات اللي تحرّكت (3): ' + rows.length);
  ok(rows[0] && rows[0][0] === 'كاميرا تجربة 2' && rows[0][13] === '+3', 'فرق السجلّ أوّلاً (+3 لكاميرا 2) ومعلَّم أحمر: ' + JSON.stringify(rows[0]));
  const r0 = rows.find(r => r[0] === 'كاميرا تجربة 0' && r[1] === 'حلب');
  ok(r0 && r0[2] === '6' && r0[3] === '+5' && r0[6] === '−2' && r0[11] === '9' && r0[12] === '9' && r0[13] === '·', 'حلب/كاميرا 0: البداية 6 + شراء 5 − بيع 2 = المتوقَّع 9 = الحالي 9: ' + JSON.stringify(r0));
  await pg.click('#gmt-bal [data-f] [data-k="short"]'); await pg.waitForTimeout(200);
  ok(await pg.evaluate(() => document.querySelectorAll('#gmt-bal [data-bal-rows] tr').length) === 2, 'فلتر «🔻 عجز» ⇐ سطر واحد');
  await pg.click('#gmt-bal [data-f] [data-k="all"]'); await pg.fill('#gmt-bal [data-q]', 'تجربة 11'); await pg.waitForTimeout(200);
  ok(await pg.evaluate(() => document.querySelectorAll('#gmt-bal [data-bal-rows] tr').length) === 3, 'البحث بالاسم ⇐ منتج 11 بفرعيه');
  await pg.fill('#gmt-bal [data-q]', '');
  await pg.click('#gmt-bal [data-csv]'); await pg.waitForTimeout(200);
  const csv = await pg.evaluate(() => document.getElementById('gmt-bal')._lastCsv || '');
  ok(csv.charCodeAt(0) === 0xfeff && csv.split('\n').length === 25 && /فرق السجلّ/.test(csv), 'Excel: BOM + عنوان + 24 سطر بالأعمدة');

  /* ٤) إلغاء اللقطة بسبب ⇐ بتضلّ معلَّمة */
  await pg.evaluate(() => { GMTAsk.prompt = async () => 'لقطة تجريبية'; });
  await pg.click('#gmt-bal [data-void]'); await pg.waitForTimeout(1000);
  const s2 = await H.call('/__dump', undefined, 'GET');
  ok(s2.gmt_stock_snapshots.length === 1 && s2.gmt_stock_snapshots[0].void_reason === 'لقطة تجريبية', 'الإلغاء بسبب — اللقطة ما انحذفت');
  ok(/هاللقطة ملغاة: لقطة تجريبية/.test(await pg.evaluate(() => document.getElementById('gmt-bal').innerText)) && await pg.evaluate(() => document.querySelector('#gmt-bal [data-void]').hidden), 'معلَّمة ملغاة + زرّ الإلغاء اختفى');

  /* ٥) موبايل + رجوع */
  ok(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'موبايل 390: بلا تمرير أفقي للصفحة');
  await pg.click('#gmt-bal [data-x]'); await pg.waitForTimeout(200);
  ok(await pg.evaluate(() => !document.getElementById('gmt-bal')), '«→ رجوع» بيسكّرها');
  ok(!errs.filter(e => !/favicon|net::|Failed to load resource/.test(e)).length, 'بلا أخطاء JS: ' + JSON.stringify(errs.slice(0, 3)));
  await browser.close();
  console.log(fails ? 'FAIL ' + fails + ' / ' + (pass + fails) : 'ALL PASS (' + pass + ')'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
