// PRT-F92 (seq 2922/2925): مجموعات الملصقات على كلّ أجهزة الحساب · الطابور لكلّ جهاز · حساب تاني ما بيشوفها · انقطاع النت ما بيضيّع شي
const H = require('./h.js'); let bad = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) bad++; };
(async () => {
  const { chromium } = require('playwright'); const b = await chromium.launch(), db = {}; let down = false, posts = 0;
  const dev = async who => {
    const cx = await b.newContext({ viewport: { width: 390, height: 844 } }), pg = await cx.newPage(); pg.errs = []; pg.on('pageerror', e => pg.errs.push(e.message));
    await cx.route('https://db.test/**', async r => { const q = r.request(), h = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }; if (q.method() === 'OPTIONS') return r.fulfill({ status: 200, headers: h }); if (down) return r.abort();
      if (q.method() === 'POST') { const x = JSON.parse(q.postData()); db[x.key] = x.value; if (/groups/.test(x.key)) posts++; return r.fulfill({ status: 201, headers: h, body: '' }); }
      const k = (q.url().match(/key=eq\.([^&]+)/) || [])[1]; return r.fulfill({ status: 200, headers: h, contentType: 'application/json', body: JSON.stringify(db[k] ? [{ value: db[k] }] : []) }); });
    await pg.goto(H.BASE + 'robots.txt'); await pg.setContent('<html><body dir="rtl"></body></html>');
    await pg.evaluate(w => { window.GMT_DB = { MAIN: { url: 'https://db.test', key: 'k' } }; window.__who = w; window.GMTRole = { isAdmin: () => true, name: () => window.__who }; }, who);
    for (const f of ['lib/JsBarcode.all.min.js', 'gmt-modal.js', 'gmt-ask.js', 'gmt-print.js', 'gmt-print-ui.js', 'gmt-phomemo.js', 'gmt-print-groups.js']) await pg.addScriptTag({ url: H.BASE + f });
    await pg.waitForFunction(() => window.GMTPrint && GMTPrint.queue && window.GMTPrintGroups); return pg;
  };
  const save = (pg, nm, q) => pg.evaluate(async ([nm, q]) => { GMTAsk.prompt = async () => nm; GMTAsk.confirm = async () => true; const r = await GMTPrintGroups.saveFrom([{ name: 'بطارية', barcode: '6290000000011', qty: q, data: { cust: 'سرّ' } }], {}); await GMTPrintGroups.sync(); return r; }, [nm, q]);
  const names = pg => pg.evaluate(async () => { await GMTPrintGroups.sync(); return GMTPrintGroups.list().map(g => g.name + ':' + g.items[0].qty); });
  const act = (pg, id, a, nm) => pg.evaluate(async ([id, a, nm]) => { GMTAsk.prompt = async () => nm; GMTAsk.confirm = async () => true; const el = await GMTPrintGroups.open(); await new Promise(r => setTimeout(r, 300)); el.querySelector('[data-gid="' + id + '"] [data-a="' + a + '"]').click(); await new Promise(r => setTimeout(r, 200)); await GMTPrintGroups.sync(); const t = el.textContent; el._gmtClose(); return t; }, [id, a, nm]);
  const A = await dev('عمرو'), B = await dev('عمرو'), C = await dev('خالد');
  const id = (await save(A, 'كراتين', 3)).group.id;
  ok((await names(B)).join() === 'كراتين:3', 'حفظ باللابتوب ⇒ بيّنت بالموبايل'); ok(!(await names(C)).length, 'حساب تاني ما بيشوفها'); ok(!JSON.stringify(db).includes('سرّ'), 'بيانات البند الخاصّة ما بتطلع من الجهاز');
  const t = await act(B, id, 'ren', 'كراتين DJI'); ok(/كلّ أجهزة حسابك/.test(t) && !/هذا الجهاز فقط/.test(t), 'النافذة بتقول «على كلّ أجهزة حسابك»'); ok((await names(A)).join() === 'كراتين DJI:3', 'التسمية رجعت للجهاز الأوّل');
  await act(A, id, 'enq'); const p0 = posts; await names(A); ok(posts === p0, 'الطابور لحاله ما بيكتب شي عالسيرفر'); ok(await B.evaluate(() => GMTPrintGroups.queue().length) === 0 && await A.evaluate(() => GMTPrintGroups.queue().length) === 1, 'طابور كلّ جهاز لحاله');
  down = true; await save(B, 'بلا نت', 1); ok((await B.evaluate(() => GMTPrintGroups.list().length)) === 2, 'بلا نت: انحفظت محلّياً'); down = false; await names(B); ok((await names(A)).includes('بلا نت:1'), 'رجع النت ⇒ لحقت');
  await act(B, id, 'del'); ok((await names(A)).join() === 'بلا نت:1' && (await names(B)).join() === 'بلا نت:1', 'الحذف بيمشي عالكلّ وما بترجع'); ok(await A.evaluate(() => GMTPrintGroups.queue().length) === 0, 'وطلعت من الطابور');
  await A.evaluate(() => { window.__who = 'خالد'; }); ok(!(await names(A)).length && !(await names(C)).length, 'تبديل الحساب على نفس الجهاز: ما بتختلط'); await save(A, 'لخالد', 2); await A.evaluate(() => { window.__who = 'عمرو'; }); ok((await names(A)).join() === 'بلا نت:1' && (await names(C)).join() === 'لخالد:2', 'وكلّ حساب مجموعاته محفوظة');
  ok(![A, B, C].some(p => p.errs.length), 'بلا أخطاء ' + [A, B, C].map(p => p.errs[0] || '').join('')); await b.close();
  console.log(bad ? `FAIL ${bad} / ${n}` : `ALL PASS (${n})`); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(String(e).slice(0, 500)); process.exit(2); });
