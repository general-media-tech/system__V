// (seq 2627 · سجلّ الأخطاء: gmt_trash «statement timeout») السلّة كانت تنزّل كلّ النسخ كاملة (٦ ميغا) لتعرض أسماء
//  ① القائمة بلا نسخ · ② «التفاصيل» بتجيب نسخة سطرها بس · ③ البحث برقم جوّا المحتوى لسّا بيلاقي · ④ الاسترجاع كامل · ⑤ ما وصلت النسخة ⇒ ما منسترجع
//  ⑥ الفحص الذاتي: النت واقع ⇒ ما بينبعت فحص المخزون (كان يطلع «خطأ حرج: add_branch_stock»)
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  const rows = []; for (let i = 1; i <= 120; i++) rows.push({ id: i, tbl: i % 2 ? 'gmt_customers' : 'gmt_expenses', db: 'MAIN', row_id: 'r' + i, label: 'سطر ' + i, deleted_by: 'أمين', page: 'فحص', deleted_at: new Date(Date.UTC(2026, 11, 1, 0, i)).toISOString(), restored_at: null, data: { id: 'r' + i, name: 'زبون ' + i, phone: '09900' + (10000 + i), big: 'x'.repeat(300) } });
  await H.call('/rest/v1/gmt_trash', rows);
  const { browser, pg, errs } = await H.open('سلة_المحذوفات.html', { init: H.ADMIN_INIT, w: 390, h: 844, mobile: true, wait: 2500 });
  const urls = []; pg.on('request', r => { if (/gmt_trash/.test(r.url())) urls.push(decodeURIComponent(r.url().split('/rest/v1/')[1])); });
  await pg.click('button:has-text("تحديث")'); await pg.waitForTimeout(700);
  const n = () => pg.evaluate(() => document.querySelectorAll('.it').length);
  ok(await n() === 120 && urls.length === 1 && !/select=\*|\bdata\b/.test(urls[0]), '① القائمة كاملة بطلب واحد وبلا النسخ: ' + urls[0].slice(0, 90));
  urls.length = 0; await pg.click('.it[data-id="7"] button:has-text("التفاصيل")'); await pg.waitForTimeout(500);
  ok(urls.length === 1 && /id=eq\.7&select=data/.test(urls[0]) && /زبون 7/.test(await pg.innerText('.it[data-id="7"] pre')), '② التفاصيل بتجيب نسخة سطرها بس');
  await pg.click('.it[data-id="7"] button:has-text("التفاصيل")'); ok(await pg.evaluate(() => document.querySelector('.it[data-id="7"] pre').hidden) && urls.length === 1, '② كبسة تانية بتسكّرها بلا طلب جديد');
  urls.length = 0; await pg.fill('#f-q', '0990010055'); await pg.waitForTimeout(1500);
  ok(await n() === 1 && await pg.$('.it[data-id="55"]') && urls.length === 3 && !(await pg.innerText('#q-st')), '③ البحث برقم الهاتف لقاه (٣ دفعات): ' + urls.length);
  urls.length = 0; await pg.fill('#f-q', '0990010056'); await pg.waitForTimeout(900); ok(await n() === 1 && !urls.length, '③ البحث التاني من الذاكرة بلا طلبات');
  await pg.fill('#f-q', ''); await pg.click('button:has-text("تحديث")'); await pg.waitForTimeout(700);
  await pg.evaluate(() => { GMTAsk.confirm = async () => true; window.__al = []; GMTAsk.alert = m => { window.__al.push(m); }; });
  await pg.route(/gmt_trash\?id=eq\.9&select=data/, r => r.fulfill({ status: 503, body: '{}' }));
  const cust = async () => (await H.call('/rest/v1/gmt_customers?select=*', undefined, 'GET')).filter(x => /^r\d/.test(x.id));
  await pg.click('.it[data-id="9"] button:has-text("استرجاع")'); await pg.waitForTimeout(600);
  ok(!(await cust()).length && /ما استرجعنا شي/.test((await pg.evaluate(() => __al)).join()) && await n() === 120, '⑤ النسخة ما وصلت ⇒ ولا سطر انكتب والسطر باقي');
  await pg.click('.it[data-id="11"] button:has-text("استرجاع")'); await pg.waitForTimeout(800);
  const c = await cust(), t = (await H.call('/rest/v1/gmt_trash?id=eq.11&select=*', undefined, 'GET'))[0];
  ok(c.length === 1 && c[0].phone === '0990010011' && c[0].big.length === 300 && t.restored_at && await n() === 119, '④ الاسترجاع رجّع السطر كامل وعلّمه مسترجَع');
  const e = errs.filter(x => !/Failed to load|net::|status of/.test(x)); ok(!e.length, 'بلا أخطاء JS ' + e.slice(0, 2).join(' | '));
  const post = []; pg.on('request', r => { if (/rpc\/add_branch_stock/.test(r.url())) post.push(r.postData()); });
  const run = () => pg.evaluate(async () => (await GMTSelfCheck.run(false)).map(r => r.level + '|' + r.title));
  if (!(await pg.evaluate(() => !!window.GMTSelfCheck))) await pg.addScriptTag({ url: 'gmt-selfcheck.js' });
  post.length = 0; let r1 = await run(); ok(post.length === 1 && r1.some(x => /^ok\|الدوال الذرّية/.test(x)), '⑥ القاعدة بتردّ ⇒ الفحص بينبعت متل قبل');
  await pg.route(/inv_columns\?select=key_name&limit=1/, r => r.abort('failed')); post.length = 0; r1 = await run();
  ok(!post.length && r1.some(x => /^info\|فحص دوال المخزون تأجّل/.test(x)), '⑥ النت واقع ⇒ ما بينبعت طلب المخزون ولا بيطلع إنذار');
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
