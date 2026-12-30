// (TASK-0247 · المالك seq 165) «في هذه الصفحة فيني ابحث عن صور من غوغل ايضا الربط بالمتجر او الانشاء»
// (TASK-0245 · seq 164) «البحث على جوجل باستخدام الصوره … في العدسه» · (TASK-0241) «البحث عن الصور مع البحث عن المواصفات»
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const inv = id => H.call('/rest/v1/products?id=eq.' + id + '&select=*', undefined, 'GET').then(r => r[0]);
const store = () => H.call('/rest/v1/gmt_store?id=eq.1&select=*', undefined, 'GET').then(r => r[0]);
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
(async () => {
  const { prods } = await H.seed();
  const A = prods[0], B = prods[1];
  await H.call('/rest/v1/products?id=eq.' + A.id, { name: 'رأس إضاءة BD400 شمسي', brand: 'Jinbei', store_url: null, image_url: 'https://img.example/inv-a.png', specs: { 'القدرة': '400W', '__desc': 'رأس إضاءة استوديو.' }, compat: 'Bowens' }, 'PATCH');
  await H.call('/rest/v1/products?id=eq.' + B.id, { name: 'مظلّة تصوير 110', store_url: null, image_url: 'https://img.example/inv-b.png', specs: { 'القطر': '110 سم' } }, 'PATCH');
  await H.call('/rest/v1/gmt_store', [{ id: 1, updated_at: '2026-10-28T10:00:00Z', categories: [{ id: 'c1', name: 'إضاءة', order: 1 }, { id: 'c2', name: 'إكسسوارات', order: 2 }],
    products: [{ id: 's_bd', name: 'رأس إضاءة BD400', price: 120, images: ['https://img.example/s1.png'], category_id: 'c1', description: 'شحن مجاني.' },
      { id: 's_other', name: 'رأس إضاءة آخر', price: 90, inv_id: 'someone-else', images: [], category_id: 'c1' }] }]);
  const { browser, ctx, pg, errs } = await H.open('inventory.html', { w: 390, h: 844, mobile: true, wait: 5000, init: H.ADMIN_INIT });
  await ctx.route('https://img.example/**', r => r.fulfill({ status: 200, body: PNG, headers: { 'Content-Type': 'image/png' } }));
  await pg.evaluate(() => { window.GMTBrain = Object.assign(window.GMTBrain || {}, { productImportDialog: cb => cb({ specs: [{ k: 'الوزن', v: '2 كغ' }], images: ['https://img.example/f1.png', 'https://img.example/f2.png', 'data:x'], source_url: 'https://www.alibaba.com/y' }) }); });
  await pg.evaluate(id => invOpenFullEdit(id), A.id);
  await pg.waitForSelector('#gmt-pe [data-pe-link]', { timeout: 10000 }).catch(() => {});
  // ① البحث عن الصور
  const l = await pg.evaluate(() => ({ g: document.querySelector('#gmt-pe [data-pe-gimg]').href, lens: document.querySelector('#gmt-pe [data-pe-lens]').href }));
  ok(/google\.com\/search\?tbm=isch&q=/.test(l.g) && decodeURIComponent(l.g).includes('رأس إضاءة BD400 شمسي Jinbei') && /lens\.google\.com\/uploadbyurl\?url=https%3A%2F%2Fimg\.example%2Finv-a\.png/.test(l.lens),
    '«🔍 صور من غوغل» باسم المنتج وماركته · «🔎 عدسة غوغل» بصورة المنتج: ' + JSON.stringify(l).slice(0, 160));
  await pg.evaluate(() => { const i = document.querySelector('#gmt-pe [data-f="image_url"]'); i.value = 'data:image/png;base64,xx'; i.dispatchEvent(new Event('change')); });
  ok(await pg.evaluate(() => { const L = document.querySelector('#gmt-pe [data-pe-lens]'); return L.getAttribute('aria-disabled') !== 'true' && L.getAttribute('href') === '#'; }), '(seq 181) صورةٌ مضمَّنة ⇒ العدسة تبقى فعّالة (تُرفع الصورة عند الضغط) لا معطّلة');
  await pg.evaluate(() => { const i = document.querySelector('#gmt-pe [data-f="image_url"]'); i.value = 'https://img.example/inv-a.png'; i.dispatchEvent(new Event('change')); });
  // (TASK-0245 · seq 175 · 176) شريط البحث فوق جدول المواصفات: المواصفات التلقائية · عدسة غوغل · صور غوغل
  const bar = await pg.evaluate(() => { const b = document.querySelector('#gmt-pe [data-pe-searchbar]'); const rows = document.querySelector('#gmt-pe [data-pe-rows]');
    return b && { auto: !!b.querySelector('[data-pe-auto]'), lens: !!b.querySelector('[data-pe-lensgo]'), g: /tbm=isch/.test((b.querySelector('[data-pe-gimg2]') || {}).href || ''), above: !!(b.compareDocumentPosition(rows) & 4) }; });
  ok(bar && bar.auto && bar.lens && bar.g && bar.above, 'شريط البحث ظاهر فوق جدول المواصفات: 🤖 · 🔎 عدسة غوغل · 🔍 صور غوغل: ' + JSON.stringify(bar));
  await pg.evaluate(() => { window.__opened = []; window.open = (u) => { const w = { location: { set href(v) { window.__opened.push(v); } }, close() { window.__opened.push('closed'); } }; window.__opened.push(u); return w; }; });
  await pg.evaluate(() => document.querySelector('#gmt-pe [data-pe-lensgo]').click()); await sleep(300);
  let op = await pg.evaluate(() => window.__opened);
  ok(op[0] === 'about:blank' && /^https:\/\/lens\.google\.com\/uploadbyurl\?url=https%3A%2F%2Fimg\.example%2Finv-a\.png$/.test(op[1] || ''), '«🔎 عدسة غوغل» ⇒ تُفتح بصورة المنتج: ' + JSON.stringify(op));
  await ctx.route(/\/storage\/v1\/object\/products-images\//, r => r.fulfill({ status: 200, body: '{}', headers: { 'Content-Type': 'application/json' } }));
  await pg.evaluate(() => { window.__opened = []; const i = document.querySelector('#gmt-pe [data-f="image_url"]'); i.value = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='; i.dispatchEvent(new Event('change')); document.querySelector('#gmt-pe [data-pe-lensgo]').click(); });
  await sleep(1500);
  op = await pg.evaluate(() => ({ o: window.__opened, img: document.querySelector('#gmt-pe [data-f="image_url"]').value }));
  ok(/products-images\/lens_/.test(op.img) && /lens\.google\.com\/uploadbyurl\?url=.*products-images/.test(op.o[1] || ''), 'صورةٌ مضمَّنة ⇒ تُرفع وتصير رابطاً ثمّ تُفتح العدسة: ' + JSON.stringify(op).slice(0, 200));
  await pg.evaluate(() => { const i = document.querySelector('#gmt-pe [data-f="image_url"]'); i.value = 'https://img.example/inv-a.png'; i.dispatchEvent(new Event('change')); });
  // ② صور البحث التلقائي
  await pg.evaluate(() => document.querySelector('#gmt-pe [data-pe-auto]').click()); await sleep(800);
  const sg = await pg.evaluate(() => ({ shown: !document.querySelector('#gmt-pe [data-pe-suggbox]').hidden, n: document.querySelectorAll('#gmt-pe [data-pe-sugg] figure').length }));
  ok(sg.shown && sg.n === 2, 'المواصفات التلقائية ⇒ «🖼️ صور وجدها البحث» (روابط https فقط): ' + JSON.stringify(sg));
  ok(/إعادة البحث التلقائي/.test(await pg.evaluate(() => document.querySelector('#gmt-pe [data-pe-auto]').textContent)), 'بعد البحث الأوّل يصير الزرّ «🔄 إعادة البحث التلقائي»');
  // (TASK-0259 · seq 184) «+ أضف» ⇒ تُضاف (لا تستبدل) · تُنزَّل لمخزننا · (TASK-0262) زرٌّ واحد: للجرد ونقطة البيع والمتجر
  await pg.evaluate(() => document.querySelector('#gmt-pe [data-pe-sugg] figure [data-a="add"]').click()); await sleep(900);
  let iv = await pg.evaluate(() => ({ main: document.querySelector('#gmt-pe [data-f="image_url"]').value, all: [...document.querySelectorAll('#gmt-pe [data-pe-invimgs] [data-u]')].map(i => i.getAttribute('data-u')) }));
  ok(iv.main === 'https://img.example/inv-a.png' && iv.all[0] === iv.main && /products-images\/lens_/.test(iv.all[iv.all.length - 1]) && !iv.all.includes('https://img.example/f1.png'),
    '«+ أضف» ⇒ تُضاف للصور (الرئيسية تبقى) وتُنزَّل لمخزننا لا رابط المصدر: ' + JSON.stringify(iv).slice(0, 600));
  // ③ الربط بمنتجٍ موجود
  await pg.evaluate(() => document.querySelector('#gmt-pe [data-pe-link]').click()); await sleep(200);
  const c = await pg.evaluate(() => [...document.querySelectorAll('#gmt-pe [data-linkto]')].map(b => b.getAttribute('data-linkto')));
  ok(c.length === 1 && c[0] === 's_bd', 'المرشّحون بالاسم — بلا منتجٍ مربوطٍ بغيره: ' + JSON.stringify(c));
  await pg.evaluate(() => document.querySelector('#gmt-pe [data-linkto="s_bd"]').click());
  await pg.waitForSelector('#gmt-pe [data-s="name"]', { timeout: 10000 }).catch(() => {});
  let st = await store(), sp = st.products.find(x => x.id === 's_bd'), ia = await inv(A.id);
  ok(String(sp.inv_id) === String(A.id) && /store\.html#product=s_bd$/.test(ia.store_url || ''), 'الربط ⇒ المتجر يحمل inv_id · الجرد يحمل رابط المنتج: ' + ia.store_url);
  ok(sp.compat === 'Bowens' && /^رأس إضاءة استوديو\.\nشحن مجاني\.$/.test(sp.description || '') && Array.isArray(sp.specs) && sp.specs.some(r => r.label === 'القدرة'),
    'والجدول والتوافق والوصف انتقلت (وصف المتجر محفوظ): ' + JSON.stringify(sp.description));
  ok(await pg.evaluate(() => !!document.querySelector('#gmt-pe [data-s="name"]') && !document.querySelector('#gmt-pe [data-pe-link]')), 'بعد الربط: قسم المتجر يصير قابلاً للتعديل في الصفحة نفسها');
  // (TASK-0262 · seq 194) «بتتزامن الصور مع الجرد والنقطة والمتجر»: بعد الربط القائمتان فيهما الصور نفسها (كلٌّ بترتيبه)
  const sy = await pg.evaluate(() => ({ inv: [...document.querySelectorAll('#gmt-pe [data-pe-invimgs] [data-u]')].map(i => i.getAttribute('data-u')).sort(), st: [...document.querySelectorAll('#gmt-pe [data-pe-imgs] img')].length }));
  ok(sy.inv.includes('https://img.example/s1.png') && sy.inv.length === sy.st, 'متزامنة: صورة المتجر صارت في الجرد وصور الجرد في المتجر: ' + JSON.stringify({ inv: sy.inv.length, st: sy.st }));
  { const T = v => pg.evaluate(v => { const q = x => document.querySelector('#gmt-pe ' + x), i = q('[data-pe-newimg]'); i.value = v == null ? q('[data-pe-imgs] img').src : v; q('[data-pe-addimg]').click(); const m = q('[data-pe-msg]').textContent; i.value = ''; return m; }, v);
    const e1 = await T(''), e2 = await T('https://img.example/s1.png'); ok(/https/.test(e1) && /موجودة/.test(e2), '«أضف» صورة: رابط ناقص أو مكرّر ⇒ بيحكي السبب (كان يسكت): ' + e1 + ' · ' + e2); }
  // (TASK-0256 · seq 181) روابط الصور · رابط الفيديو في المتجر · زرّ العدسة تحت الصورة
  await pg.evaluate(() => { const i = document.querySelector('#gmt-pe [data-pe-linkimg]'); i.value = 'https://www.google.com/imgres?imgurl=https%3A%2F%2Fimg.example%2Fst2.png&q=x'; document.querySelector('#gmt-pe [data-pe-linkadd]').click();
    const v = document.querySelector('#gmt-pe [data-s="video_url"]'); v.value = 'https://youtu.be/abc123'; });
  await sleep(900);
  await pg.click('#gmt-pe [data-pe-save]'); await pg.waitForFunction(() => /حُفظ|❌/.test((document.querySelector('#gmt-pe [data-pe-msg]') || {}).textContent || ''), null, { timeout: 15000 }).catch(() => {});
  st = await store(); sp = st.products.find(x => x.id === 's_bd');
  ok(!sp.images.some(x => /imgres|st2\.png/.test(x)) && /products-images\/lens_/.test(sp.images[sp.images.length - 1]) && sp.video_url === 'https://youtu.be/abc123', '«🔗 رابط صورة» (+ أضف ⇒ والمتجر · رابط نتيجة غوغل يُفكّ) · «رابط فيديو المنتج» ⇒ في المتجر: ' + JSON.stringify({ i: sp.images, v: sp.video_url }));
  const n0 = await pg.evaluate(() => document.querySelectorAll('#gmt-pe [data-pe-invimgs] [data-u]').length);
  await pg.evaluate(() => { const i = document.querySelector('#gmt-pe [data-pe-linkimg]'); i.value = 'https://img.example/inv-new.png'; document.querySelector('#gmt-pe [data-pe-linkadd]').click(); }); await sleep(900);
  iv = await pg.evaluate(() => ({ main: document.querySelector('#gmt-pe [data-f="image_url"]').value, all: [...document.querySelectorAll('#gmt-pe [data-pe-invimgs] [data-u]')].map(i => i.getAttribute('data-u')), msg: document.querySelector('#gmt-pe [data-pe-msg]').textContent }));
  ok(iv.all.length === n0 + 1 && iv.main === 'https://img.example/inv-a.png' && /products-images\/lens_/.test(iv.all[n0]) && /نُزّلت لمخزننا/.test(iv.msg), '«🔗 رابط صورة» (+ أضف) ⇒ تُنزَّل لمخزننا وتُضاف بعد صور الجرد: ' + JSON.stringify(iv).slice(0, 700));
  // ترتيب الجرد مستقلّ: «›» يقدّم الأخيرة فتصير الثانية ثمّ الأولى (⭐ الرئيسية) · ✕ ⇒ «أخفِها من الجرد فقط» · «💾 احفظ» ⇒ images + image_url + images_hidden
  const last = iv.all[n0];
  for (let k = n0; k > 0; k--) await pg.evaluate(k => document.querySelector('#gmt-pe [data-pe-invimg-i="' + k + '"] [data-a="r"]').click(), k);
  await pg.evaluate(() => { window.__ch = []; GMTAsk.choose = async (m, o) => { window.__ch.push((o.choices || []).map(x => x.k)); return 'hide'; }; document.querySelector('#gmt-pe [data-pe-invimg-i="1"] [data-a="x"]').click(); }); await sleep(300);
  ok(JSON.stringify(await pg.evaluate(() => window.__ch)) === '[["hide","all"]]' && await pg.evaluate(() => !!document.querySelector('#gmt-pe [data-pe-invhid] [data-hid-u="https://img.example/inv-a.png"]')),
    '✕ على صورةٍ موجودة في المتجر أيضاً ⇒ «أخفِها من الجرد فقط» أو «احذفها من الكل» · المخفيّة تظهر تحت القائمة بـ«↺ أظهرها»');
  iv = await pg.evaluate(() => ({ main: document.querySelector('#gmt-pe [data-f="image_url"]').value, all: [...document.querySelectorAll('#gmt-pe [data-pe-invimgs] [data-u]')].map(i => i.getAttribute('data-u')), star: !!document.querySelector('#gmt-pe [data-pe-invimg-i="0"] span[title="الرئيسية"]') }));
  ok(iv.main === last && iv.all[0] === last && !iv.all.includes('https://img.example/inv-a.png') && iv.star, 'الترتيب: المنقولة للأوّل صارت ⭐ الرئيسية · الحذف يعمل: ' + JSON.stringify({ n: iv.all.length }));
  const stBefore = JSON.stringify((await store()).products.find(x => x.id === 's_bd').images);
  await pg.click('#gmt-pe [data-pe-save]'); await sleep(300);
  await pg.waitForFunction(() => /حُفظ|❌|لا تغيير/.test((document.querySelector('#gmt-pe [data-pe-msg]') || {}).textContent || ''), null, { timeout: 15000 }).catch(() => {});
  ia = await inv(A.id);
  ok(Array.isArray(ia.images) && JSON.stringify(ia.images) === JSON.stringify(iv.all) && ia.image_url === last && JSON.stringify(ia.images_hidden) === '["https://img.example/inv-a.png"]',
    '«💾 احفظ» ⇒ الجرد: images بترتيب الجرد · image_url = الأولى · images_hidden (المخفيّة من الجرد): ' + JSON.stringify({ n: (ia.images || []).length, main: ia.image_url === last, h: ia.images_hidden }));
  const stAfter = (await store()).products.find(x => x.id === 's_bd').images;
  ok(JSON.stringify(stAfter) === JSON.stringify(JSON.parse(stBefore).concat([last])) && stAfter.includes('https://img.example/inv-a.png'),
    'المتجر: ترتيبه لم يتغيّر بترتيب الجرد · الجديدة أُضيفت في آخره · المخفيّة من الجرد باقية فيه');
  // (TASK-0262 · seq 193) «تحديد اكثر من صورة معا»
  const nI = await pg.evaluate(() => document.querySelectorAll('#gmt-pe [data-pe-invimgs] [data-u]').length), nS = await pg.evaluate(() => document.querySelectorAll('#gmt-pe [data-pe-imgs] img').length);
  await (await pg.$('#gmt-pe [data-pe-file]')).setInputFiles([{ name: 'a.png', mimeType: 'image/png', buffer: PNG }, { name: 'b.png', mimeType: 'image/png', buffer: PNG }, { name: 'c.png', mimeType: 'image/png', buffer: PNG }]); await sleep(1500);
  const mf = await pg.evaluate(() => ({ i: document.querySelectorAll('#gmt-pe [data-pe-invimgs] [data-u]').length, s: document.querySelectorAll('#gmt-pe [data-pe-imgs] img').length, m: document.querySelector('#gmt-pe [data-pe-msg]').textContent, multi: document.querySelector('#gmt-pe [data-pe-file]').multiple }));
  ok(mf.multi && mf.i === nI + 3 && mf.s === nS + 3 && /أُضيفت 3 صورة/.test(mf.m), '📷 من جهازك: ثلاث صور معاً ⇒ للجرد والمتجر معاً: ' + JSON.stringify(mf));
  // ✕ في المتجر ⇒ «أخفِها من المتجر فقط» ⇒ تبقى في الجرد وتُحفظ في images_hidden لمنتج المتجر
  const sx = await pg.evaluate(() => { GMTAsk.choose = async () => 'hide'; const u = document.querySelector('#gmt-pe [data-pe-imgs] .pe-img img').getAttribute('src'); return u; });
  await pg.evaluate(() => document.querySelector('#gmt-pe [data-pe-imgs] .pe-img [data-a="x"]').click()); await sleep(300);
  await pg.click('#gmt-pe [data-pe-save]'); await sleep(300);
  await pg.waitForFunction(() => /حُفظ|❌|لا تغيير/.test((document.querySelector('#gmt-pe [data-pe-msg]') || {}).textContent || ''), null, { timeout: 15000 }).catch(() => {});
  const sp2 = (await store()).products.find(x => x.id === 's_bd'), ia2 = await inv(A.id);
  ok(Array.isArray(sp2.images_hidden) && sp2.images_hidden.length === 1 && !sp2.images.includes(sp2.images_hidden[0]) && ia2.images.includes(sp2.images_hidden[0]),
    '✕ في المتجر ⇒ أُخفيت من المتجر وحده وبقيت في الجرد: ' + JSON.stringify({ h: sp2.images_hidden }));
  await pg.evaluate(() => { window.__opened = []; const i = document.querySelector('#gmt-pe [data-f="image_url"]'); i.value = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='; i.dispatchEvent(new Event('change')); document.querySelector('#gmt-pe [data-pe-lens]').click(); });
  await sleep(1500);
  const lo = await pg.evaluate(() => window.__opened);
  ok(lo[0] === 'about:blank' && /lens\.google\.com\/uploadbyurl\?url=.*products-images/.test(lo[1] || ''), '«🔎 عدسة غوغل» تحت صورة الجرد تعمل لصورةٍ مضمَّنة أيضاً (ترفعها ثمّ تفتح): ' + JSON.stringify(lo).slice(0, 120));
  await pg.evaluate(() => document.querySelector('#gmt-pe [data-pe-x]').click());
  // ④ الإنشاء في المتجر
  await pg.evaluate(id => invOpenFullEdit(id), B.id);
  await pg.waitForSelector('#gmt-pe [data-pe-create]', { timeout: 10000 }).catch(() => {});
  await pg.evaluate(() => document.querySelector('#gmt-pe [data-pe-create]').click());
  await pg.evaluate(() => document.querySelector('#gmt-pe [data-pe-docreate]').click()); await sleep(300);
  ok(/قسماً واحداً/.test(await pg.evaluate(() => document.querySelector('#gmt-pe [data-pe-msg]').textContent)), 'بلا قسم ⇒ «اختر قسماً واحداً على الأقلّ»');
  await pg.evaluate(() => { document.querySelector('#gmt-pe [data-ccat="c2"]').checked = true; document.querySelector('#gmt-pe [data-pe-docreate]').click(); });
  await pg.waitForSelector('#gmt-pe [data-s="name"]', { timeout: 10000 }).catch(() => {});
  st = await store(); const np = st.products.find(x => String(x.inv_id) === String(B.id)); const ib = await inv(B.id);
  ok(np && np.name === 'مظلّة تصوير 110' && np.category_id === 'c2' && np.images[0] === 'https://img.example/inv-b.png' && np.specs.some(r => r.label === 'القطر') && /store\.html#product=/.test(ib.store_url || ''),
    '«➕ إنشاء في المتجر» ⇒ منتجٌ جديد بالاسم والقسم والصورة والجدول · والجرد مربوط: ' + JSON.stringify(np && { n: np.name, c: np.category_id }));
  const real = errs.filter(e => !/status of (400|401|404|406|409)|Failed to load resource/.test(e));
  ok(!real.length, 'لا أخطاء JS ' + real.slice(0, 2).join(' / '));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
