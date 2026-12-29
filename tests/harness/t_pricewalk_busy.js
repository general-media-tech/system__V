// (INV-F83 · سجلّ الأخطاء ٢٧ ك١) «التصنيفات» انضغط ×١٠ بلا أثر وقت الحفظ عالنت البطيء · وسجلّ المتجر ما بينرفع إلا رفعة ورا رفعة
const H = require('./h.js'); let bad = 0; const ok = (c, m) => { console.log((c ? '✔ ' : '✘ ') + m); if (!c) bad = 1; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  await H.seed();
  const [A, B] = await H.call('/rest/v1/products', [
    { name: 'لوح ليد', barcode: 'PB1', category: 'فحص › إضاءة', group_name: 'بانيل', price: 50, wholesale_price: 40, net_cost: 35, cost_price: 20, haleb: 2 },
    { name: 'مايك', barcode: 'PB2', category: 'فحص › صوت', group_name: 'مايكات', price: 30, wholesale_price: 25, net_cost: 0, cost_price: 10, haleb: 3 }]);
  await H.call('/rest/v1/gmt_store', { id: 1, updated_at: '2026-11-01T00:00:00Z', products: [{ id: 'sA', inv_id: A.id, name: 'لوح', price: 1 }, { id: 'sB', inv_id: B.id, name: 'مايك', price: 1 }, { id: 'sZ', name: 'غيره', price: 7 }] });
  const one = async id => (await H.call('/rest/v1/products?id=eq.' + id, undefined, 'GET'))[0];
  const { browser, pg, errs } = await H.open('inventory.html', { init: H.ADMIN_INIT, w: 1366, h: 844, mobile: false, wait: 6000 });
  try {
    await pg.waitForFunction(() => { try { return allProducts.length > 1 && window.GMTPriceWalk && window.GMTStoreSync; } catch (_) { return false; } }, null, { timeout: 15000 });
    /* نت بطيء: حفظ المنتج بيستنّى إشارة، وسجلّ المتجر بياخد ٧٠٠م.ث */
    await pg.evaluate(() => {
      window.__asked = 0; GMTAsk.confirm = async () => { window.__asked++; return true; }; GMTAsk.alert = async m => { window.__alert = m; };
      window.__st = { now: 0, max: 0, patch: 0, sig: 0 }; window.__hold = true; window.__failNext = false;
      const f = window.fetch;
      window.fetch = async function (u, o) {
        const x = String(u), m = (o && o.method) || 'GET', big = /\/gmt_store\?/.test(x) && (m === 'PATCH' || /updated_at,products/.test(x));
        if (m === 'PATCH' && /\/rest\/v1\/products\?/.test(x)) { while (window.__hold) await new Promise(r => setTimeout(r, 50)); if (window.__failNext) { window.__failNext = false; throw new TypeError('Failed to fetch'); } }
        if (!big) return f.apply(this, arguments);
        const s = window.__st; s.now++; s.max = Math.max(s.max, s.now); if (m === 'PATCH') s.patch++; if (o && o.signal) s.sig++;
        try { await new Promise(r => setTimeout(r, 700)); return await f.apply(this, arguments); } finally { s.now--; }
      };
      GMTPriceWalk.open();
    });
    const W = '#gmt-pricewalk ', cat = c => W + `[data-cat="${c}"]`, F = (p, f) => W + `[data-pw="${p.id}"] [data-f="${f}"]`, has = s => pg.locator(s).count();
    const idle = () => pg.waitForFunction(() => { const b = document.querySelector('#gmt-pricewalk [data-save]'); return b && !/عم يحفظ/.test(b.textContent); }, null, { timeout: 9000 });
    /* ① التنقّل وقت الحفظ */
    await pg.click(cat('فحص › إضاءة')); await pg.fill(F(A, 'price'), '55'); await pg.click(W + '[data-save]'); await sleep(300);
    await pg.click(W + '[data-miss]'); ok(/اعرض الكلّ/.test(await pg.textContent(W + '[data-miss]')), '«الناقص بس» شغّال وقت الحفظ');
    await pg.click(W + '[data-back]'); await sleep(200);
    ok(await has(cat('فحص › صوت')) === 1, '«التصنيفات» بيرجّع عالتصنيفات والحفظ شغّال');
    if (!(await has(cat('فحص › صوت')))) throw new Error('الزرّ ميت وقت الحفظ');
    ok(/عم يحفظ/.test(await pg.textContent(W + '[data-prog]')) && await pg.evaluate(() => window.__asked) === 0, 'ومبيّن إنّه عم يحفظ، بلا سؤال «تطلع بلا حفظ»');
    /* ② كتابة بتصنيف تاني والحفظ شغّال ⇐ ما بتضيع */
    await pg.click(cat('فحص › صوت')); await pg.fill(F(B, 'price'), '33');
    await pg.evaluate(() => { window.__hold = false; }); await idle();
    ok(Number((await one(A.id)).price) === 55 && Number((await one(B.id)).price) === 30, 'الأوّل انحفظ، والتاني لسّا ناطر');
    ok(await pg.inputValue(F(B, 'price')) === '33' && /احفظ \(1/.test(await pg.textContent(W + '[data-save]')) && await pg.evaluate(() => document.activeElement.dataset.f) === 'price', 'اللي انكتب وقت الحفظ ضلّ مكانه وبدّه حفظ');
    /* ③ نفس الخانة انكتب فوقها وقت الحفظ ⇐ الرقم الجديد بيضلّ */
    await pg.evaluate(() => { window.__hold = true; }); await pg.click(W + '[data-save]'); await sleep(200); await pg.fill(F(B, 'price'), '30');
    await pg.evaluate(() => { window.__hold = false; }); await idle();
    ok(Number((await one(B.id)).price) === 33 && await pg.inputValue(F(B, 'price')) === '30' && /احفظ \(1/.test(await pg.textContent(W + '[data-save]')), 'رقم جديد فوق اللي عم ينحفظ ما انمسح');
    /* ④ فشل الحفظ بعد ما طلع من التصنيف ⇐ الرقم موجود */
    await pg.evaluate(() => { window.__hold = true; window.__failNext = true; }); await pg.click(W + '[data-save]'); await sleep(200); await pg.click(W + '[data-back]');
    await pg.evaluate(() => { window.__hold = false; }); await pg.waitForFunction(() => window.__alert, null, { timeout: 9000 });
    ok(/1 منتج ما انحفظ/.test(await pg.textContent(W + '[data-prog]')), 'فشل ⇐ مبيّن إنّه ما انحفظ'); await pg.click(cat('فحص › صوت'));
    ok(await pg.inputValue(F(B, 'price')) === '30', 'والرقم اللي كتبه ضلّ');
    /* ⑤ إغلاق وقت الحفظ ⇐ بيقول، وبيسكّر لحاله بعد ما يخلص */
    await pg.evaluate(() => { window.__hold = true; }); await pg.click(W + '[data-save]'); await sleep(200); await pg.click(W + '[data-back]'); await pg.click(W + '[data-back]');
    ok(await has(W) === 1 && /بتسكّر لحالها/.test(await pg.textContent(W + '[data-prog]')), 'إغلاق وقت الحفظ ⇐ بيقول إنّه رح يسكّر لحاله');
    await pg.evaluate(() => { window.__hold = false; }); await pg.waitForFunction(() => !document.getElementById('gmt-pricewalk'), null, { timeout: 9000 }).catch(() => {});
    ok(await has(W) === 0 && Number((await one(B.id)).price) === 30, 'خلص ⇐ انحفظ وسكّر');
    /* ⑥ المتجر: ٣ أسعار ورا بعض والرفع شغّال ⇐ رفعة وحدة بالمرّة */
    await sleep(6000); await pg.evaluate(() => { Object.assign(window.__st, { max: 0, patch: 0, sig: 0 }); });
    await pg.evaluate(async ([a, b]) => { const S = GMTStoreSync, w = ms => new Promise(r => setTimeout(r, ms)); S.queuePrice(a, 61); const p1 = S.flushPrices(); await w(900); S.queuePrice(b, 41); const p2 = S.flushPrices(); await w(50); S.queuePrice(a, 62); const p3 = S.flushPrices(); await Promise.all([p1, p2, p3]); }, [A.id, B.id]);
    const st = (await H.call('/rest/v1/gmt_store?id=eq.1', undefined, 'GET'))[0].products, pr = id => Number(st.find(x => x.id === id).price), s = await pg.evaluate(() => window.__st);
    ok(pr('sA') === 62 && pr('sB') === 41 && pr('sZ') === 7, 'آخر الأسعار وصلت المتجر: ' + [pr('sA'), pr('sB'), pr('sZ')]);
    ok(s.max === 1 && s.patch === 2, 'رفعة ورا رفعة بلا تصادم وبلا إعادة: ' + JSON.stringify(s));
    ok(s.sig === 4, 'سجلّ المتجر الكبير إله مهلته (مو ٢٠ث)');
    ok(errs.filter(e => !/favicon|ERR_|Failed to (load resource|fetch)/i.test(e)).length === 0, 'بلا أخطاء JS ' + errs.slice(0, 2));
  } finally { await browser.close(); }
  process.exit(bad);
})().catch(e => { console.log('✘ ' + e.message); process.exit(1); });
