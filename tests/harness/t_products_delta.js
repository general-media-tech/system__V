// (SH-F51 · seq 2657) كاش المنتجات: أوّل فتحة كاملة، وبعدها بس اللي تغيّر — والنتيجة لازم تكون نفس التنزيل الكامل بالضبط
const H = require('./h.js'); let f = 0, n = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); c ? n++ : f++; };
(async () => {
  const { browser, pg, errs } = await H.open('purchase.html', { init: H.ADMIN_INIT, w: 390, h: 800, wait: 3000 });
  const R = await pg.evaluate(async () => {
    const mk = (i, x) => Object.assign({ id: 'p' + String(i).padStart(4, '0'), name: 'منتج ' + i, haleb: i % 5, price: 10 + i, updated_at: '2026-12-01T00:00:00.' + String(i).padStart(6, '0') + '+00:00' }, x || {});
    let cut = 0, die = false, DB = Array.from({ length: 1300 }, (_, i) => mk(i)), log = [], down = false, t = 0; const real = window.fetch;
    window.fetch = async function (u, o) {
      const s = decodeURIComponent(String((u && u.url) || u)); if (!/dtest/.test(s)) return real.apply(this, arguments);
      if (down) throw new TypeError('Failed to fetch'); const Q = new URL(s).searchParams; let r = DB.slice().sort((a, b) => a.id < b.id ? -1 : 1);
      const inn = Q.get('id'); if (inn && die) throw new TypeError('Failed to fetch'); if (cut && Q.get('select')) r = r.slice(0, r.length - cut); if (die && !inn && !Q.get('select')) throw new TypeError('Failed to fetch'); if (inn) { const ids = inn.slice(4, -1).split(','); r = r.filter(x => ids.includes(x.id)); }
      const off = Number(Q.get('offset') || 0), lim = Math.min(1000, Number(Q.get('limit') || 1000)); r = r.slice(off, off + lim);
      const sel = Q.get('select'); if (sel && sel !== '*') r = r.map(x => Object.fromEntries(sel.split(',').map(k => [k, x[k]])));
      const h = (o && o.headers) || {}, rg = (h.Range || h.range); if (rg) { const [a, b] = rg.split('-').map(Number); r = r.slice(a, b + 1); }
      log.push({ kind: inn ? 'some' : (sel && sel !== '*' ? 'index' : 'full'), n: r.length }); return new Response(JSON.stringify(r), { status: 200, headers: { 'content-type': 'application/json', 'content-range': '0-' + (r.length - 1) + '/' + r.length } }); };
    const sync = async () => { log = []; const x = await GMTCache.syncCollection({ name: 'dtest', table: 'products', sbConfig: { url: 'https://dtest.local', key: 'k' } }); const want = JSON.stringify(DB.slice().sort((a, b) => a.id < b.id ? -1 : 1));
      return { same: JSON.stringify(x.rows) === want, off: x.offline, kinds: log.map(l => l.kind).filter((k, i, a) => a.indexOf(k) === i).join('+'), some: log.filter(l => l.kind === 'some').reduce((s, l) => s + l.n, 0) }; };
    const touch = (i, x) => { DB[i] = Object.assign({}, DB[i], x, { updated_at: '2026-12-24T10:00:' + String(++t).padStart(2, '0') + '+00:00' }); }, o = {};
    o.first = await sync(); o.again = await sync(); touch(3, { haleb: 99 }); touch(650, { price: 1 }); o.edit = await sync();
    DB = DB.filter((_, i) => i !== 10); o.del = await sync(); DB.push(mk(9999)); o.add = await sync();
    for (let i = 0; i < 130; i++) touch(i + 20, { haleb: 1 }); o.many = await sync(); for (let i = 0; i < 300; i++) touch(i, { haleb: 2 }); o.bulk = await sync(); o.after = await sync();
    DB = DB.map(x => Object.assign({}, x, { new_col: null })); o.col = await sync(); o.colAfter = await sync();
    await GMTCache.bulkPut('dtest', [{ id: DB[5].id, haleb: 777 }]); o.local = await sync();
    await GMTCache.bulkPut('dtest', [Object.assign({}, DB[5], { id: 'zzz' })]); o.ladd = await sync(); await GMTCache.bulkPut('dtest', [{ id: DB[5].id, extra: 1 }]); o.part = await sync();
    await GMTCache.replaceCollection('dtest', JSON.parse(JSON.stringify(DB))); o.repl = await sync(); await GMTCache.replaceCollection('dtest', DB.map(x => ({ id: x.id, updated_at: x.updated_at }))); o.replBad = await sync();
    const N = Date.now; Date.now = () => N() + 25 * 3600e3; o.day = await sync(); Date.now = N; o.clock = await sync();
    cut = 100; o.cut = await sync(); cut = 0;
    const keep = JSON.stringify(DB); touch(7, { haleb: 55 }); die = true; { const x = await GMTCache.syncCollection({ name: 'dtest', table: 'products', sbConfig: { url: 'https://dtest.local', key: 'k' } }); o.die = { off: x.offline, old: x.rows.length === DB.length && x.rows.find(r => r.id === DB[7].id).haleb !== 55 }; } die = false; o.back = await sync(); void keep;
    down = true; o.off = await sync(); window.fetch = real; return o; });
  const is = (k, kinds, m, some) => ok(R[k].same && !R[k].off && R[k].kinds === kinds && (some == null || R[k].some === some), m + ' ' + JSON.stringify(R[k]));
  is('first', 'full', 'أوّل مرّة ⇒ كامل'); is('again', 'index+some', 'ما تغيّر شي ⇒ فهرس وصفّ واحد بس', 1); is('edit', 'index+some', 'كمّية وسعر تغيّروا ⇒ بس الصفّين', 2);
  is('del', 'index+some', 'منتج انحذف ⇒ بيختفي'); is('add', 'index+some', 'منتج جديد ⇒ بيظهر', 1); is('many', 'index+some', '١٣٠ تغيّروا ⇒ على دفعات', 130); is('bulk', 'index+full', '٣٠٠ تغيّروا ⇒ كامل'); is('after', 'index+some', 'وبعده بيرجع خفيف');
  is('col', 'index+some+full', 'عمود جديد بالجدول ⇒ كامل'); is('colAfter', 'index+some', 'وبعده خفيف'); is('local', 'index+some', 'تعديل محلّي ما انتأكّد ⇒ هالصفّ بس بينقرا، والقاعدة بتغلب', 1); is('ladd', 'index+some', 'صفّ محلّي مو بالقاعدة ⇒ بيختفي'); is('part', 'index+some+full', 'صفّ محلّي ناقص أعمدة ⇒ كامل'); is('repl', 'index+some', 'التجهيز نزّل الكلّ ⇒ الفتحة بعده خفيفة', 1); is('replBad', 'index+some+full', 'التجهيز نزّل أعمدة ناقصة ⇒ كامل'); is('day', 'full', 'مرّ يوم ⇒ كامل'); is('clock', 'full', 'ساعة الجهاز رجعت ⇒ كامل');
  is('cut', 'index+full', 'فهرس وصل ناقص ⇒ ولا منتج بينشال، تنزيل كامل'); ok(R.die.off === true && R.die.old, 'النت انقطع بين الفهرس والتغييرات ⇒ «بلا اتصال» والنسخة القديمة كاملة ' + JSON.stringify(R.die)); is('back', 'index+some', 'رجع النت ⇒ التعديل بيوصل', 1);
  ok(R.off.off === true && R.off.same, 'بلا نت ⇒ المحفوظ متل قبل ' + JSON.stringify(R.off));
  const own = errs.filter(e => !/status of 40[04]/.test(e)); ok(!own.length, 'بلا أخطاء JS ' + own.join(' | ')); await browser.close();
  console.log(f ? 'FAIL ' + f + ' / ' + (n + f) : 'ALL PASS ' + n); process.exit(f ? 1 : 0);
})().catch(e => { console.error('CRASH', e.message); process.exit(2); });
