// (LNS-F52 + F53 + F54 · المالك seq 2681/2682) «بسحب بسحب وكل شيء بيتسجل» · الجرد الأعمى: مسح ⇐ ختم ⇐ نقص/زيادة ⇐ إرسال للإدارة · باركود غريب باسم · سيريال الكاميرا — بيانات اصطناعية
const H = require('./h.js'), fs = require('fs');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const src = fs.readFileSync(__dirname + '/t_wedge.js', 'utf8'), SCAN = eval('`' + /const SCAN = `([\s\S]*?)`;/.exec(src)[1] + '`');
const real = e => !/Failed to load|favicon|status of|ERR_|404|400/.test(e), W = (pg, ms) => pg.waitForTimeout(ms);
const PART = process.env.PART || '1234';   /* PART=2 ⇒ جزء لحاله (للتجربة بالتوازي) */
(async () => {
  await H.seed();
  const [CAM, FLT, BAG, LMP] = await H.call('/rest/v1/products', [
    { name: 'كاميرا الجرد', barcode: '67921593913708', category: 'الكاميرات › كاميرات كانون جديدة', serial_req: 'both', price: 300, daraa: 2, haleb: 1 },
    { name: 'فلتر الجرد', barcode: '67921594034760', category: 'فلاتر', price: 10, daraa: 5 },
    { name: 'حقيبة الجرد', barcode: '67900000000017', category: 'حقائب', price: 20, daraa: 0 },
    { name: 'لمبة ما انمسحت', barcode: '67900000000024', category: 'إضاءة', price: 20, daraa: 3 }]);
  const open = async (page, init, o) => { const a = await H.open(page, Object.assign({ init: init + SCAN, wait: 4500 }, o || {})); a.S = c => a.pg.evaluate(c => __scan(c, {}), c); return a; };
  const st = pg => pg.evaluate(() => { const x = GMTBlind._state(); return { step: x.step, pend: x.pend, q: Object.fromEntries(Object.entries(x.S.items).map(([k, v]) => [k, v.q])), s: Object.fromEntries(Object.entries(x.S.items).map(([k, v]) => [k, v.s])), unk: x.S.unk.map(u => [u.code, u.name, u.qty]) }; });
  const btn = (pg, t) => pg.locator('.gmtask-ov button', { hasText: t }).first();

  /* ── ① شاشة المسح السريعة (الموظّف بالرئيسية) ── */
  if (PART.includes('1')) { const { browser, pg, errs, S } = await open('home.html', H.STAFF_INIT, { w: 390 });
    await S('67921594034760'); await pg.waitForSelector('[data-sc-ok]', { timeout: 12000 });
    const c1 = await pg.evaluate(() => document.querySelector('[data-scan-card]').textContent);
    ok(/فلتر الجرد/.test(c1) && /انسجّلت · العدد 1/.test(c1) && /انمسح: 1 صنف/.test(c1), 'أوّل مسحة ⇒ الاسم + انسجّلت لحالها بلا أيّ كبسة');
    await S('67921594034760'); await S('67921593913708'); await S('NOPE778899'); await W(pg, 2500);
    ok(await pg.evaluate(() => /انمسح: 3 صنف · 4 قطعة/.test(document.querySelector('[data-sc-list]').textContent)), 'مسحات ورا بعض بسرعة ⇒ ولا وحدة ضاعت: ' + await pg.evaluate(() => document.querySelector('[data-sc-list] b').textContent));
    await pg.locator('[data-sc-q]', { hasText: 'فلتر' }).locator('[data-sc-less]').click();
    ok(await pg.evaluate(() => /3 قطعة/.test(document.querySelector('[data-sc-list]').textContent)), 'زرّ − بيشيل وحدة');
    await S('67921594034760'); await pg.waitForSelector('[data-sc-ok]'); await W(pg, 600);
    await pg.evaluate(() => { window.GMTLabels = { print: r => { window.__lbl = r; return true; } }; });
    await pg.click('text=اطبع باركوده'); await pg.fill('.gmtask-ov input', '7'); await btn(pg, 'اطبع').click(); await W(pg, 400);
    ok(await pg.evaluate(() => window.__lbl && __lbl[0].qty === 7 && __lbl[0].barcode === '67921594034760'), 'اطبع باركوده ⇒ بالعدد اللي كتبه');
    await pg.click('[data-scan-card] >> text=المزيد'); const ch = await pg.evaluate(() => document.querySelector('.gmtask-ov').textContent);
    ok(/ابعتهم للإدارة/.test(ch) && !/نقل/.test(ch), 'الموظّف: «المزيد» بلا فاتورة نقل (للأدمن بس)');
    await btn(pg, 'كمّلهم جرد').click(); await pg.waitForSelector('#gmt-blind [data-bl-step="scan"]', { timeout: 12000 });
    const s = await st(pg); ok(s.q[FLT.id] === 2 && s.q[CAM.id] === 1 && s.unk[0][0] === 'NOPE778899', '«كمّلهم جرد» ⇒ كلّ اللي انمسح انتقل: ' + JSON.stringify(s.q));
    ok(await pg.evaluate(() => !localStorage.getItem('gmt_quickscan_v1')), 'والقائمة السريعة فضيت (ما بتنعدّ مرّتين)');
    ok(!errs.filter(real).length, 'بلا أخطاء ' + JSON.stringify(errs.filter(real)).slice(0, 200)); await browser.close(); }

  await H.call('/rest/v1/stock_counts?id=neq.x', undefined, 'DELETE').catch(() => {});
  /* ── ② الجرد الأعمى بنقطة البيع ── */
  if (PART.includes('2')) { const { browser, pg, errs, S } = await open('pos.html?go=blind', H.STAFF_INIT, { w: 390, wait: 7000 });
    await pg.waitForSelector('#gmt-blind', { timeout: 15000 });
    await pg.evaluate(() => { window.__tg = []; window.sendTelegram = async t => { __tg.push(t); return true; }; });
    await S('67921593913708'); await W(pg, 400); let s = await st(pg);
    let t = await pg.evaluate(() => document.querySelector('#gmt-blind').textContent);
    ok(s.pend === CAM.id && /امسح رقم القطعة/.test(t) && /كاميرا الجرد/.test(t) && /جديد/.test(t), 'كاميرا ⇒ اسمها + حالتها + بيطلب رقمها فوراً');
    ok(!/المسجّل|بالنظام/.test(t), 'أعمى: ولا رقم من النظام قبل الختم');
    await S('SNTEST00012'); await W(pg, 300); s = await st(pg); ok(s.s[CAM.id][0] === 'SNTEST00012' && s.q[CAM.id] === 1 && !s.pend, 'المسحة الجاية = رقمها، والعدد ما زاد');
    await S('67921593913708'); await S('SNTEST00012'); await W(pg, 300); s = await st(pg); ok(s.q[CAM.id] === 2 && s.s[CAM.id].length === 1, 'نفس الرقم لقطعة تانية ⇒ مرفوض');
    await pg.click('text=بعدين');
    await S('7921594034760'); await W(pg, 300); s = await st(pg); ok(s.q[FLT.id] === 1 && !s.unk.length, 'باركود وصل ناقص رقم من أوّله ⇒ انعرف (متل صورة المالك)');
    await S('594034760'); await W(pg, 200); s = await st(pg); ok(s.q[FLT.id] === 2, '«594034760» كمان');
    await S('67900000000017'); await S('XX-UNKNOWN-55'); await W(pg, 400); t = await pg.evaluate(() => document.querySelector('[data-bl-last]').textContent);
    ok(/مو معروف/.test(t), 'باركود مو معروف ⇒ بيقول فوراً');
    await pg.focus('[data-bl-un]'); await pg.keyboard.type('كشاف غريب'); await S('67921594034760'); await W(pg, 400); s = await st(pg);
    ok(s.unk[0][1] === 'كشاف غريب' && s.q[FLT.id] === 3, 'المؤشّر بخانة الاسم والقارئ دقّ ⇒ الاسم انحفظ والمسحة للجرد: ' + JSON.stringify(s.unk));
    await S('GMT-DO-UNDO'); await W(pg, 300); s = await st(pg); ok(s.q[FLT.id] === 2, 'ورقة الأوامر: «تراجع» بيرجّع آخر مسحة');
    await pg.click('[data-bl="note"][data-x="' + FLT.id + '"]'); await pg.fill('.gmtask-ov input', 'علبتها مفتوحة'); await btn(pg, 'احفظ').click(); await W(pg, 600);
    ok(await pg.evaluate(() => __tg.some(x => /علبتها مفتوحة/.test(x) && /فلتر الجرد/.test(x))), 'ملاحظة ⇒ خبر للإدارة فوراً');
    const w = await H.call('/rest/v1/stock_counts?select=*', undefined, 'GET'); ok(w.length === 1 && w[0].details.source === 'blind_wip' && !w[0].details.items, 'نسخة عالخادم (بلا ما تطلع بالمراجعة)');
    /* سكّر وارجع ⇒ مكانك */
    await pg.click('#gmt-blind >> text=كمّل بعدين'); await W(pg, 500); await pg.evaluate(() => { localStorage.removeItem('gmt_blind_v1_daraa'); posBlind(); }); await pg.waitForSelector('#gmt-blind'); await W(pg, 900); s = await st(pg);
    ok(s.q[FLT.id] === 2 && s.s[CAM.id].length === 1, 'سكّر وفتح (كأنّه جهاز تاني) ⇒ رجع كلّ شي');
    await pg.click('#gmt-blind >> text=خلصت'); await btn(pg, 'كلّ المحل').click(); await pg.waitForSelector('[data-bl-step="check"]', { timeout: 9000 });
    t = await pg.evaluate(() => document.querySelector('#gmt-blind').textContent);
    ok(/عندك نقص/.test(t) && /فلتر الجردناقص 3/.test(t) && /لمبة ما انمسحتناقص 3/.test(t) && /حقيبة الجردزيادة 1/.test(t) && /أجهزة بلا رقم/.test(t), 'بعد الختم: النقص (وحتى اللي ما انمسح) · الزيادة · الأجهزة بلا رقم');
    await pg.click('[data-bl="recount"][data-x="' + FLT.id + '"]'); await pg.fill('.gmtask-ov input', '5'); await btn(pg, 'احفظ').click(); await W(pg, 300);
    await pg.click('[data-bl="gone"][data-x="' + LMP.id + '"]'); await W(pg, 300);
    ok(await pg.evaluate(() => /صار مطابق/.test(document.querySelector('#gmt-blind').textContent)), 'لقاها وكتب العدد ⇒ «صار مطابق»');
    await pg.click('#gmt-blind >> text=ابعت للإدارة'); await btn(pg, 'ابعته').click(); await pg.waitForSelector('[data-bl-step="done"]', { timeout: 12000 });
    const L = await H.call('/rest/v1/stock_counts?select=*&details->>source=eq.blind', undefined, 'GET'), d = L[0].details, it = id => d.items.find(x => x.id === id);
    ok(L.length === 1 && d.status === 'submitted' && L[0].branch_key === 'daraa' && it(FLT.id).actual === 5 && it(FLT.id).diff === 0, 'وصل للإدارة بانتظار المراجعة');
    ok(it(LMP.id).include === true && it(LMP.id).diff === -3 && d.items.filter(x => !x.confirmed).every(x => x.include === false), 'النقص المؤكّد جوّا التسوية، واللي ما تأكّد برّاها');
    ok(d.unknown[0].name === 'كشاف غريب' && d.no_serial[0].n === 1 && it(FLT.id).staff_note === 'علبتها مفتوحة', 'الغريب باسمه · الجهاز اللي بلا رقم · الملاحظة');
    const sn = await H.call('/rest/v1/gmt_serials?select=*&code=eq.SNTEST00012', undefined, 'GET'); ok(sn.length === 1 && sn[0].status === 'in_stock' && sn[0].branch_key === 'daraa' && sn[0].product_id === CAM.id, 'رقم الكاميرا تسجّل بسجلّ الأجهزة');
    const P = await H.call('/rest/v1/products?select=id,daraa&id=eq.' + LMP.id, undefined, 'GET'); ok(P[0].daraa === 3, 'المخزون ما تغيّر');
    const wp = await H.call('/rest/v1/stock_counts?select=*&details->>source=eq.blind_wip', undefined, 'GET'); ok(wp.every(x => x.details.status !== 'wip'), 'المسودّة تسكّرت (ما بترجع بالجرد الجاي)');
    ok(!errs.filter(real).length, 'بلا أخطاء ' + JSON.stringify(errs.filter(real)).slice(0, 300)); await browser.close(); }

  /* ── ②ب المراجعة عند الإدارة ── */
  if (PART.includes('2')) { const { browser, pg } = await H.open('admin_pos.html', { init: H.ADMIN_INIT, w: 1366, h: 900, mobile: false, wait: 5000 });
    await pg.waitForFunction(() => !!window.GMTReconcile && !!window.GMTStock, null, { timeout: 9000 }); await pg.evaluate(() => openPosCounts()); await pg.waitForSelector('#gmt-rc [data-ix]', { timeout: 9000 }); await W(pg, 600);
    const r = await pg.evaluate(() => ({ t: document.querySelector('#gmt-rc').textContent, z: document.querySelector('#gmt-rc [data-zero]').checked }));
    ok(!r.z, 'المراجعة: «تصفير ما لم يُعدّ» مو مؤشّر لحاله'); ok(/جرد أعمى/.test(r.t) && /كشاف غريب/.test(r.t) && /أجهزة بلا رقم/.test(r.t) && /علبتها مفتوحة/.test(r.t), 'وبتبيّن: اسم الغريب · الأجهزة بلا رقم · ملاحظة الفرع'); await browser.close();
    const n = await H.open('home.html', { init: H.STAFF_INIT, wait: 4000 }); const c = await n.pg.evaluate(async () => { const x = GMTNotify.items.find(i => i.id === 'devices_no_serial'); return x ? Object.assign({ go: x.go.href }, await x.run()) : null; }); await n.browser.close();
    ok(c && c.n > 0 && /go=noserial/.test(c.go), 'الموظّف: «أجهزة ناقصها رقم» بالإشعارات ⇒ ' + JSON.stringify(c)); }

  /* ── ③ الأدمن: «المزيد» ⇒ سلّة المسح · المراجعة ── */
  if (PART.includes('3')) { const { browser, pg, errs, S } = await open('home.html', H.ADMIN_INIT, { w: 1366, h: 900, mobile: false });
    await S('67921594034760'); await pg.waitForSelector('[data-sc-ok]', { timeout: 12000 }); await pg.click('[data-scan-card] >> text=المزيد'); await pg.waitForSelector('#gmt-basket-ov', { timeout: 9000 });
    ok(await pg.evaluate(() => GMTBasket.count() === 1), 'الأدمن: «المزيد» ⇒ سلّة المسح وفيها اللي انمسح');
    await S('67921593913708'); await W(pg, 700);
    ok(await pg.evaluate(() => { const o = document.getElementById('gmt-basket-ov'), l = o.querySelector('[data-bb-last]'); return GMTBasket.count() === 2 && o.querySelector('[data-bb-qtybox]').style.display === 'none' && /كاميرا الجرد/.test(l.textContent) && /العدد 1/.test(l.textContent); }), 'بالسلّة: اسم آخر قطعة وعددها، بلا «تم» كلّ مرّة');
    await pg.click('[data-bb-done]'); ok(await pg.evaluate(() => { const t = document.querySelector('[data-bb-list]').textContent; return /جرد أعمى/.test(t) && /إنشاء نقل/.test(t) && /مبيع/.test(t); }), 'كلّ الخيارات: جرد أعمى · نقل · بيع');
    ok(!errs.filter(real).length, 'بلا أخطاء ' + JSON.stringify(errs.filter(real)).slice(0, 200)); await browser.close(); }
  /* ── ④ المداخل: نقطة البيع · المستودع · ذاكرة القارئ ── */
  if (PART.includes('4')) await Promise.all([(async () => {
    const { browser, pg, S } = await open('home.html', H.STAFF_INIT, { w: 390, wait: 4000 }); await S('GMT-DO-COUNT'); ok(await pg.waitForSelector('#gmt-blind [data-bl-step="scan"]', { timeout: 9000 }).then(() => 1, () => 0), 'ورقة الأوامر: «ابدأ الجرد» من الرئيسية بيفتح الجرد'); await browser.close();
  })(), (async () => {
    const { browser, pg } = await H.open('pos.html', { init: H.STAFF_INIT, w: 1366, h: 900, mobile: false, wait: 6000 });
    const hit = async (t, sel) => { await pg.evaluate(t => { const b = [...document.querySelectorAll('.hdr-more-item')].find(x => x.textContent.includes(t)); b.click(); }, t); return pg.waitForSelector(sel, { timeout: 9000 }).then(() => 1, () => 0); };
    ok(await hit('أجهزة ناقصها رقم', '[data-ns] *'), 'نقطة البيع · القائمة: «أجهزة ناقصها رقم» بتفتح'); await pg.keyboard.press('Escape'); await W(pg, 500);
    ok(await hit('جرد أعمى (دقّ وابعت)', '#gmt-blind [data-bl-step="scan"]'), 'نقطة البيع · القائمة: «جرد أعمى (دقّ وابعت)» بيفتح'); await browser.close();   /* click( على الاسم */
  })(), (async () => {
    const { browser, pg } = await H.open('مستودع.html', { init: H.STAFF_INIT, w: 390, wait: 4000 }); await pg.locator('.card:has-text("جرد أعمى")').click(); ok(await pg.waitForSelector('#gmt-blind', { timeout: 9000 }).then(() => 1, () => 0), 'جهاز المستودع: بطاقة «جرد أعمى» بتفتح'); await browser.close();
  })(), (async () => {
    const { browser, pg, S } = await open('قارئ_الباركود.html', H.STAFF_INIT, { w: 390, wait: 4000 });
    await pg.click('#b-on'); await S('67921594034760'); await S('7921594034760'); await S('ZZTOP12345'); await W(pg, 900);
    ok(/وصل ناقص وعرفناه/.test(await pg.evaluate(() => document.getElementById('b-list').textContent)), 'ذاكرة القارئ: الناقص من أوّله انعرف');
    await pg.click('button:has-text("نزّلهم إكسل")'); ok(await pg.waitForFunction(() => window.GMTBasketFile, null, { timeout: 9000 }).then(() => 1, () => 0), 'ذاكرة القارئ ⇒ إكسل'); await W(pg, 1200);
    await pg.click('button:has-text("اعملهم جرد وابعته للإدارة")'); await pg.waitForSelector('#gmt-blind', { timeout: 9000 }); await W(pg, 700); const s = await st(pg); ok(s.q[FLT.id] === 2 && s.unk.length === 1, 'ذاكرة القارئ ⇒ جرد: ' + JSON.stringify(s.q)); await browser.close();
  })()]);
  console.log(fails ? 'FAIL ' + fails : 'ALL PASS (' + pass + ')'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
