// (LNS-F51 · seq 2660) شاشة الأسعار للأجهزة القديمة: لغة قديمة بس · بتشتغل بلا fetch/Promise · نفس السعر بالليرة · الصفحات الحديثة بتحوّل الجهاز القديم لإلها
const H = require('./h.js'), fs = require('fs'), path = require('path'), R = path.join(__dirname, '../..');
let bad = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) bad++; };
const OLD = `(() => { const F = window.Function; window.Function = function () { const s = [].join.call(arguments); if (/\\?\\.|\\?\\?|async/.test(s)) throw new SyntaxError('old'); return F.apply(this, arguments); }; window.Function.prototype = F.prototype; })();`;
const ANC = `window.fetch = undefined; window.URL = undefined; window.CustomEvent = undefined; String.prototype.padStart = undefined; window.requestIdleCallback = undefined;`;   /* Promise بيحتاجها Playwright نفسه — الفحص النصّي فوق بيغطّيها */
(async () => {
  const h = fs.readFileSync(path.join(R, 'price.html'), 'utf8'), js = [...h.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]).join('\n').replace(/\/\*[\s\S]*?\*\//g, ''), css = /<style>([\s\S]*?)<\/style>/.exec(h)[1];
  ok(!/=>|\b(let|const|async|await|class)\s|`|\?\.(?!\d)|\?\?|\bfetch\(|Promise|\.(includes|find|assign|padStart|closest|matches|append|remove)\(/.test(js.replace(/\bfind\(/g, 'F(')), 'الكود كلّه جافاسكربت قديمة');
  ok(!/<script[^>]+src="(?!gmt-dbmove\.js)/.test(h) && !/display:\s*(grid|flex)|var\(|clamp\(|inset:|\bgap:/.test(css), 'بلا ملفّات النظام وبلا CSS حديث');
  ok(!/cost|wholesale|select=\*|\b(homs|haleb|daraa)\b/.test(js), 'ما بتطلب كلفة أو جملة أو كمّيات');
  await H.seed(); await H.call('/rest/v1/gmt_fx_rates', [{ id: 9001, status: 'approved', approved: 150, source: 'manual', raw: 150, decided_at: '2026-12-20T00:00:00Z', fetched_at: '2026-12-20T00:00:00Z' }]); const P = JSON.parse(require('child_process').execFileSync('curl', ['-s', `http://127.0.0.1:${process.env.MOCK_PORT || 8199}/rest/v1/products?select=id,name,barcode,price&order=id.asc&limit=6`]));
  for (const [w, hh, mobile] of [[768, 1024, true], [390, 800, true]]) {
    const o = await H.open('price.html', { w, h: hh, mobile, wait: 2500, init: ANC }), pg = o.pg, W = w + 'px';
    const t = () => pg.evaluate(() => ({ x: document.getElementById('main').textContent, over: document.documentElement.scrollWidth - innerWidth, foc: document.activeElement.id }));
    const L = P; let r = await t(); ok(/اكتب اسم المنتج/.test(r.x) && r.over <= 0, W + ': جاهزة وبلا فيض');
    /* مسحة قارئ: سريعة + Enter ⇐ السعر، والخانة بتضلّ ناطرة */
    await pg.focus('#code'); await pg.keyboard.type(String(L[1].barcode), { delay: 8 }); await pg.keyboard.press('Enter'); await pg.waitForTimeout(700); r = await t();
    ok(r.x.includes(L[1].name) && r.x.includes('$' + L[1].price) && /S\.P/.test(r.x) && r.foc === 'code' && r.over <= 0, W + ': مسحة ⇐ ' + r.x.slice(0, 80));
    if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT + '/po' + w + '.png' });
    /* بالاسم */
    const wd = L[2].name.split(' ')[0]; await pg.fill('#code', wd); await pg.click('button:has-text("عرض السعر")'); await pg.waitForTimeout(500); r = await t(); ok(r.x.includes(L[2].name) && r.over <= 0, W + ': بحث بالاسم «' + wd + '»');
    if (await pg.locator('.r').count()) { if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT + '/pl' + w + '.png' }); await pg.click('.r >> nth=0'); await pg.waitForTimeout(400); ok(await pg.locator('#price').count() === 1, W + ': كبسة عالاسم ⇐ سعره'); }
    await pg.fill('#code', 'ZZ99887766'); await pg.press('#code', 'Enter'); await pg.waitForTimeout(300); ok(/لم نتعرّف/.test((await t()).x), W + ': غريب ⇐ رسالة واضحة');
    ok(!(await pg.evaluate(() => /[\u{1F300}-\u{1FAFF}\u2705\u274C]/u.test(document.body.innerText))), W + ': بلا رموز');
    const e = o.errs.filter(x => !/Failed to|favicon|status of|ERR_/.test(x)); ok(!e.length, W + ': بلا أخطاء ' + e.slice(0, 1)); await o.browser.close();
  }
  /* نفس السعر بالليرة متل GMTFx لكلّ المنتجات */
  const a = await H.open('فحص_السعر.html', { w: 800, h: 900, wait: 2500 }), LS = await a.pg.evaluate(async () => { await GMTFx.load(); await GMTFx.units(); const L = JSON.parse(localStorage.getItem('gmt_pricecheck_v1')).list.filter(p => Number(p.price) > 0).slice(0, 60); return { rate: GMTFx.rate(), L: L.map(p => [p.id, p.price, GMTFx.sypOf(p.price, p.id)]) }; });
  const f = new Function('S', js.match(/function syp\(p\)[^\n]*/)[0] + '; return syp;'), S1 = await a.pg.evaluate(() => JSON.parse(localStorage.getItem('gmt_fx_units_v1') || '{"u":{},"d":50}')), sy = f({ rate: LS.rate, u: S1.u || {}, du: Number(S1.d) || 50 });
  ok(LS.L.length > 3 && LS.L.every(x => sy({ id: x[0], price: x[1] }) === x[2]), 'الليرة مطابقة لـGMTFx (' + LS.L.length + ' منتج)'); await a.browser.close();
  /* الجهاز القديم بيتحوّل · والحديث ما بيتأثّر · و«على أيّ حال» بتمشي */
  const T = async (page, init) => { const o = await H.open(page, { init, w: 768, h: 1024, wait: 1500 }), u = decodeURIComponent(o.pg.url()), v = await o.pg.evaluate(() => { const d = document.getElementById('old'); return !!d && d.offsetHeight > 0; }); await o.browser.close(); return [u, v]; };
  const [x1, x2, x3, x4, x5] = await Promise.all([T('home.html', H.STAFF_INIT + OLD), T('pos.html', H.STAFF_INIT + OLD), T('فحص_السعر.html', OLD), T('home.html', H.STAFF_INIT), T('home.html?force=1', H.STAFF_INIT + OLD)]);
  ok(/\/old\/pos\.html/.test(x1[0]), 'الرئيسية بجهاز قديم ⇐ نقطة البيع الخفيفة مباشرة (HOME-F10 · seq 2753)'); ok(/\/old\/pos\.html/.test(x2[0]), 'نقطة البيع ⇐ نسختها المحوّلة (SH-F67)'); ok(/price\.html$/.test(x3[0]) && !x3[1], 'شاشة الزبون ⇐ الخفيفة بلا توضيح داخلي');
  ok(/home\.html$/.test(x4[0]), 'الجهاز الحديث ما بيتأثّر'); ok(/home\.html\?force=1/.test(x5[0]), '«متابعة على أيّ حال» بتمشي');
  console.log(bad ? `FAIL ${bad} / ${n}` : `ALL PASS (${n})`); process.exit(bad ? 1 : 0);
})().catch(e => { console.error('CRASH', e); process.exit(2); });
