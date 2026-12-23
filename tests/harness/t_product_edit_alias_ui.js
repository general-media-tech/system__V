// (CAT-F03a) بالمتصفّح: اسم بديل مشترك مع مجموعة تانية ⇒ سؤال قبل الحفظ · «ارجع» ما بيكتب · «احفظ» بيكتب · نفس المنتج ما بيتعارض مع حاله
const H = require('./h.js'); let f = 0, n = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); n++; if (!c) f++; };
const inv = id => H.call('/rest/v1/products?id=eq.' + id + '&select=*', undefined, 'GET').then(r => r[0]);
(async () => {
  for (const W of [390, 1366]) {
    const { prods } = await H.seed(), A = prods[0], B = prods[1];
    await H.call('/rest/v1/products?id=eq.' + A.id, { name: 'عدسة تجربة', group_name: 'عدسات', alt_names: 'قديم أوّل' }, 'PATCH'); await H.call('/rest/v1/products?id=eq.' + B.id, { name: 'حامل تجربة', group_name: 'ستاندات', alt_names: 'ترايبود' }, 'PATCH');
    const { browser, pg, errs } = await H.open('inventory.html', { w: W, h: 844, mobile: W < 500, wait: 5000, init: H.ADMIN_INIT });
    await pg.evaluate(id => openDetailModal(id), A.id); await pg.evaluate(() => document.getElementById('detail-full-btn').click()); await pg.waitForSelector('#gmt-pe [data-f="alt_names"]');
    const set = o => pg.evaluate(o => { for (const k in o) { const e = document.querySelector('#gmt-pe [data-f="' + k + '"]'); e.value = o[k]; e.dispatchEvent(new Event('input', { bubbles: true })); } }, o);
    const save = () => pg.evaluate(() => document.querySelector('#gmt-pe [data-pe-save]').click()), btn = t => pg.locator('button:visible', { hasText: new RegExp('^\\s*' + t + '\\s*$') }).last(), msg = () => pg.textContent('#gmt-pe [data-pe-msg]');
    await set({ alt_names: 'ترايبود' }); await save(); await pg.waitForTimeout(500);
    const t = await pg.evaluate(() => document.body.innerText); ok(/أسماء بديلة مشتركة/.test(t) && /حامل تجربة/.test(t), W + ': طلع السؤال وفيه اسم المنتج التاني');
    await btn('ارجع أعدّل').click(); await pg.waitForTimeout(500); ok((await inv(A.id)).alt_names === 'قديم أوّل' && await pg.evaluate(() => !document.querySelector('#gmt-pe [data-pe-save]').disabled), W + ': «ارجع أعدّل» ⇒ ما انكتب شي والزرّ شغّال');
    await save(); await pg.waitForTimeout(500); await btn('احفظ').click(); await pg.waitForFunction(() => /حُفظ|❌/.test(document.querySelector('#gmt-pe [data-pe-msg]').textContent), null, { timeout: 12000 }).catch(() => {});
    ok(/حُفظ/.test(await msg()) && (await inv(A.id)).alt_names === 'ترايبود', W + ': «احفظ» ⇒ انحفظ');
    await H.call('/rest/v1/products?id=eq.' + B.id, { alt_names: null }, 'PATCH'); await pg.reload(); await pg.waitForTimeout(5000);
    await pg.evaluate(id => openDetailModal(id), A.id); await pg.evaluate(() => document.getElementById('detail-full-btn').click()); await pg.waitForSelector('#gmt-pe [data-f="alt_names"]');
    await set({ alt_names: 'ترايبود، حامل ثلاثي', group_name: 'مجموعة تانية' }); await save(); await pg.waitForTimeout(700); ok(!/أسماء بديلة مشتركة/.test(await pg.evaluate(() => document.body.innerText)), W + ': غيّر مجموعته واسمه البديل سوا ⇒ ما بيتعارض مع حاله');
    ok(!errs.filter(e => /TypeError|ReferenceError/.test(e)).length, W + ': بلا أخطاء جافاسكربت ' + errs.slice(0, 1)); await browser.close();
  }
  console.log(f ? 'FAIL ' + f + ' / ' + n : 'ALL PASS (' + n + ')'); process.exit(f ? 1 : 0);
})().catch(e => { console.log('  ✘ ' + e.message.slice(0, 300)); process.exit(1); });
