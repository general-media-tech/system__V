// (STO-F62 · SH-F08) حذف منتج/قسم/بانر بإدارة المتجر: فوراً بلا سؤال ⇐ نسخة بالسلّة قبل الحذف ⇐ «↶ تراجع» بنفس المكان ⇐ استرجاع من صفحة السلّة
// كان: تأكيدان، والوعد «النسخة بسلّة المحذوفات» بلا أيّ نسخة (الحذف تعديل JSON مو DELETE)
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const store = async () => (await H.call('/rest/v1/gmt_store?id=eq.1&select=*', undefined, 'GET'))[0];
const trash = () => H.call('/rest/v1/gmt_trash?select=*', undefined, 'GET');
const ids = l => (l || []).map(x => x.id).join();
(async () => {
  await H.seed();
  const mk = i => ({ id: 'p' + i, name: 'منتج ' + i, price: 10 * i, category_id: 'c1', category_ids: ['c1'], images: [H.BASE + 'logo.jpg'], stock: 3 });
  await H.call('/rest/v1/gmt_store', [{ id: 1, updated_at: '2026-12-01T10:00:00Z', categories: [{ id: 'c1', name: 'إضاءة', order: 1 }, { id: 'c2', name: 'صوت', order: 2 }], products: [mk(1), mk(2), mk(3)], banners: [{ id: 'b1', title: 'بنر', image: H.BASE + 'logo.jpg' }], offers: [] }]);
  const o = await H.open('admin_store.html', { init: H.ADMIN_INIT, w: 390, h: 844, mobile: true, wait: 4500 }), pg = o.pg;
  await pg.evaluate(() => { window.__ask = []; window.__yes = true; GMTAsk.confirm = async t => { window.__ask.push(t); return window.__yes; }; });
  const undo = () => pg.evaluate(() => { const b = document.querySelector('[data-gmt-undo-bar] [data-u]'); if (b) b.click(); return !!b; });
  // ① بلا مكوّن التراجع ⇒ السؤال القديم، ورفضه ⇒ ولا شي
  await pg.evaluate(async () => { window.__yes = false; const u = GMTUndoCore; window.GMTUndoCore = null; await confirmDelete('prod', 'p2'); window.__yes = true; window.GMTUndoCore = u; });
  ok(ids((await store()).products) === 'p1,p2,p3' && !(await trash()).length, '① «إلغاء» ⇒ ما انحذف شي ولا انكتبت نسخة');
  // ② حذف منتج
  await pg.evaluate(() => { window.__ask = []; window.__after = 0; return confirmDelete('prod', 'p2', () => window.__after++); });
  let t = await trash(), asks = await pg.evaluate(() => window.__ask);
  ok(ids((await store()).products) === 'p1,p3', '② انحذف المنتج من قاعدة المتجر');
  ok(!asks.length && await pg.evaluate(() => /منتج 2/.test(document.querySelector('[data-gmt-undo-bar]').innerText)), '② بلا سؤال، والشريط فيه اسم المنتج');
  ok(t.length === 1 && t[0].tbl === 'gmt_store.products' && t[0].data.store_item.price === 20 && t[0].data.index === 1, '② النسخة الكاملة بالسلّة (مع مكانه بالترتيب)');
  ok(await undo(), '② ظهر شريط «↶ تراجع»'); await sleep(900);
  t = await trash();
  ok(ids((await store()).products) === 'p1,p2,p3' && !!t[0].restored_at, '③ التراجع رجّعه بنفس مكانه، والسلّة علّمته مسترجَع');
  // ④ قسم: الشريط بيقول الحقيقة والمنتجات بتضلّ
  await pg.evaluate(() => { window.__ask = []; return confirmDelete('cat', 'c1'); });
  asks = [await pg.evaluate(() => document.querySelector('[data-gmt-undo-bar]').innerText)];
  const s4 = await store();
  ok(ids(s4.categories) === 'c2' && s4.products.length === 3 && /الـ3 باقية/.test(asks[0]), '④ حذف قسم: المنتجات باقية والشريط بيقولها: ' + asks[0]);
  // ⑤ السلّة واقفة ⇒ ما منحذف
  await o.ctx.route(/rest\/v1\/gmt_trash/, r => r.request().method() === 'POST' ? r.fulfill({ status: 503, body: '{}' }) : r.fallback());
  await pg.evaluate(() => confirmDelete('banner', 'b1'));
  ok(ids((await store()).banners) === 'b1', '⑤ ما قدرنا نحفظ نسخة ⇒ البانر ما انحذف');
  await o.ctx.unroute(/rest\/v1\/gmt_trash/);
  // ⑥ المحرّر المرئي ما عاد يسأل مرّتين · والنافذة القديمة انشالت
  const src = require('fs').readFileSync(require('path').join(__dirname, '../../admin_store.html'), 'utf8');
  ok(!/confirm-delete-btn|وجميع منتجاته/.test(src) && (src.match(/await confirmDelete\(/g) || []).length === 3, '⑥ المحرّر المرئي: مسار حذف واحد للمنتج والقسم والبانر');
  const e1 = o.errs.filter(e => !/favicon|status of|Failed to load/.test(e)); await o.browser.close();
  // ⑦ الاسترجاع من صفحة السلّة بعد ما راح الشريط
  const o2 = await H.open('سلة_المحذوفات.html', { init: H.ADMIN_INIT, w: 390, h: 844, mobile: true, wait: 3000 });
  await o2.pg.evaluate(() => { GMTAsk.confirm = async () => true; window.__al = []; GMTAsk.alert = m => { window.__al.push(m); }; });
  const row = await o2.pg.evaluate(() => (document.querySelector('.it') || {}).innerText || '');
  ok(/قسم بالمتجر/.test(row) && /إضاءة/.test(row), '⑦ السلّة بتعرض «قسم بالمتجر — إضاءة»');
  await o2.pg.evaluate(() => document.querySelector('.it [data-a="restore"]').click()); await sleep(1500);
  const s7 = await store();
  ok(ids(s7.categories) === 'c1,c2' && s7.products.length === 3 && (await trash()).every(x => x.restored_at), '⑦ الاسترجاع رجّع القسم بمكانه بلا ما يلمس شي تاني: ' + ids(s7.categories) + ' ' + JSON.stringify(await o2.pg.evaluate(() => window.__al)));
  ok(!e1.length, 'لا أخطاء JS ' + e1.slice(0, 2).join(' / '));
  await o2.browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
