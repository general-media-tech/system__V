// (LNS-F43 · seq 2609 · 2624) شاشة فحص السعر للزبون: مسحة ⇐ سعر البيع بس. ممنوع توصل كلفة أو جملة أو كمّيات للشاشة العامّة.
const H = require('./h.js'), fs = require('fs');
let bad = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) bad++; };
const src = fs.readFileSync(__dirname + '/t_wedge.js', 'utf8'), SCAN = eval('`' + /const SCAN = `([\s\S]*?)`;/.exec(src)[1] + '`');
(async () => {
  await H.seed();
  for (const [w, h, mobile] of [[390, 844, true], [1280, 800, false]]) {
    const o = await H.open('فحص_السعر.html', { w, h, mobile, wait: 2500, init: `window.__q=[];const f0=window.fetch;window.fetch=function(u,x){__q.push([decodeURIComponent(String(u&&u.url||u)),(x&&x.method)||'GET']);if(window.__down&&/products/.test(String(u)))return Promise.reject(new TypeError('Failed to fetch'));return f0.apply(this,arguments)};` }), pg = o.pg, W = w + '';
    await pg.evaluate(SCAN);
    const t = () => pg.evaluate(() => ({ idle: !document.getElementById('idle').hidden, item: !document.getElementById('item').hidden, none: !document.getElementById('none').hidden, tx: document.querySelector('main').innerText.replace(/[\u2066\u2069]/g, ''), over: document.documentElement.scrollWidth - innerWidth }));
    const P = await pg.evaluate(async () => { const D = GMT_DB.MAIN; return (await (await fetch(D.url + '/rest/v1/products?select=id,name,barcode,price&order=id.asc&limit=5', { headers: { apikey: D.key } })).json()); });
    let r = await t(); ok(r.idle && r.over <= 0, W + ': شاشة الانتظار وبلا فيض');
    await pg.evaluate(c => __scan(c, {}), P[1].barcode); await pg.waitForTimeout(700); r = await t();
    ok(r.item && r.tx.includes(P[1].name) && r.tx.includes('$' + P[1].price) && /S\.P/.test(r.tx) && r.over <= 0, W + ': مسحة ⇐ ' + r.tx.replace(/\s+/g, ' ').slice(0, 90));
    if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT + '/pc' + w + '.png' });
    /* السعر تغيّر بعد ما نزلت القائمة ⇐ الشاشة بتعرض الجديد */
    await pg.evaluate(async id => { const D = GMT_DB.MAIN; await fetch(D.url + '/rest/v1/products?id=eq.' + id, { method: 'PATCH', headers: { apikey: D.key, 'Content-Type': 'application/json' }, body: '{"price":777}' }); }, P[1].id);
    await pg.fill('#code', P[1].barcode); await pg.click('button:has-text("عرض السعر")'); await pg.waitForTimeout(900); r = await t(); ok(/\$777\b/.test(r.tx), W + ': تغيّر السعر بالنظام ⇐ بيبيّن فوراً');
    await pg.evaluate(async ([id, p]) => { const D = GMT_DB.MAIN; await fetch(D.url + '/rest/v1/products?id=eq.' + id, { method: 'PATCH', headers: { apikey: D.key, 'Content-Type': 'application/json' }, body: JSON.stringify({ price: p }) }); }, [P[1].id, P[1].price]);
    await pg.evaluate(() => __scan('ZZ99887766', {})); await pg.waitForTimeout(900); r = await t(); ok(r.none && /لم نتعرّف/.test(r.tx), W + ': باركود غريب ⇐ رسالة واضحة');
    await pg.evaluate(() => { window.__down = 1; }); await pg.evaluate(c => __scan(c, {}), P[2].barcode); await pg.waitForTimeout(500); r = await t(); ok(r.item && r.tx.includes('$' + P[2].price), W + ': النت مقطوع ⇐ السعر المحفوظ بيبيّن');
    await pg.evaluate(() => __scan('ZZ11223344', {})); await pg.waitForTimeout(500); r = await t(); ok(/تعذّر/.test(r.tx), W + ': مقطوع ورمز غريب ⇐ ما بيقول «غير معروف»'); await pg.evaluate(() => { window.__down = 0; });
    const zero = await pg.evaluate(async () => { const D = GMT_DB.MAIN, a = (await (await fetch(D.url + '/rest/v1/products?select=id,barcode,price&order=id.asc&limit=5', { headers: { apikey: D.key } })).json())[3]; await fetch(D.url + '/rest/v1/products?id=eq.' + a.id, { method: 'PATCH', headers: { apikey: D.key, 'Content-Type': 'application/json' }, body: '{"price":0}' }); return a; });
    await pg.evaluate(c => __scan(c, {}), zero.barcode); await pg.waitForTimeout(900); r = await t(); ok(/سؤال الموظّف/.test(r.tx) && !/\$0/.test(r.tx), W + ': بلا سعر ⇐ ما بيكتب 0$');
    await pg.evaluate(async a => { const D = GMT_DB.MAIN; await fetch(D.url + '/rest/v1/products?id=eq.' + a.id, { method: 'PATCH', headers: { apikey: D.key, 'Content-Type': 'application/json' }, body: JSON.stringify({ price: a.price }) }); }, zero);
    const q = await pg.evaluate(() => __q.filter(x => /products\?/.test(x[0]) && x[1] === 'GET').map(x => x[0])); ok(q.length > 2 && !q.some(u => /cost|wholesale|select=\*|homs|haleb|daraa/.test(u)), W + ': ولا طلب جاب كلفة أو جملة أو كمّيات');
    ok(!(await pg.evaluate(() => /[\u{1F300}-\u{1FAFF}\u2705\u274C]/u.test(document.body.innerText))), W + ': بلا رموز تعبيرية');
    ok(await pg.evaluate(() => [...document.querySelectorAll('button')].filter(b => b.offsetParent).every(b => b.getBoundingClientRect().height >= 44)) && await pg.locator('button:has-text("الكاميرا")').count() === 1 && await pg.locator('button:has-text("ملء الشاشة")').count() === 1, W + ': الأزرار مقاس اللمس');
    const js = o.errs.filter(e => !/Failed to|favicon|status of|ERR_/.test(e)); ok(!js.length, W + ': بلا أخطاء ' + js.slice(0, 1)); await o.browser.close();
  }
  console.log(bad ? `FAIL ${bad} / ${n}` : `ALL PASS (${n})`); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
