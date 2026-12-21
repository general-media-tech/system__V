// (SH-F08) تأكيدات «عادية» قابلة للعكس ⇒ فوراً + «↶ تراجع ١٠ث»: إعادة ضبط روابط الأدمن السيادي · تفريغ قائمة النقل (نقطة البيع)
const H = require('./h.js'); const fs = require('fs');
let pass = 0, fails = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  // ① ثابت: المكوّن محمّل بالصفحتين + مسار احتياطي للتأكيد القديم
  const pos = fs.readFileSync('pos.html', 'utf8'), sov = fs.readFileSync('admin_sovereign.html', 'utf8');
  ok(/gmt-undo\.js/.test(pos) && /gmt-undo\.js/.test(sov), 'gmt-undo.js محمّل بنقطة البيع وبالسيادي');
  ok(/U\.act\('pos-transfer'/.test(pos) && /GMTAsk\.confirm\('تفريغ قائمة النقل/.test(pos), 'تفريغ النقل: act + احتياط التأكيد القديم بغياب المكوّن');
  ok(/U\.act\('sovereign-urls'/.test(sov) && /GMTAsk\.confirm\('إعادة ضبط كل روابط/.test(sov), 'ضبط الروابط: act + احتياط التأكيد القديم');
  // ② ديناميكي: السيادي
  await H.seed();
  const o = await H.open('admin_sovereign.html', { init: H.ADMIN_INIT, w: 390, h: 844, mobile: true, wait: 4000 });
  const pg = o.pg;
  ok(await pg.evaluate(() => !!(window.GMTUndoCore && GMTUndoCore.act)), 'المكوّن محمّل بصفحة السيادي');
  await pg.evaluate(() => { window.__asked = 0; const old = GMTAsk.confirm; GMTAsk.confirm = async (...a) => { window.__asked++; return old.apply(GMTAsk, a); }; });
  const keys = await pg.evaluate(() => { const ks = Object.keys(TOOLS).slice(0, 2).map(id => urlKey(id)); ks.forEach((k, i) => localStorage.setItem(k, 'https://example.test/' + i)); return ks; });
  await pg.evaluate(() => resetAllUrls()); await sleep(600);
  ok(await pg.evaluate(ks => ks.every(k => localStorage.getItem(k) == null), keys), 'الضبط نُفّذ فوراً (الروابط انمسحت)');
  ok(await pg.evaluate(() => window.__asked) === 0, 'بلا نافذة تأكيد');
  const btn = await pg.$('[data-gmt-undo-bar] [data-u]'); ok(!!btn, 'ظهر شريط «↶ تراجع»');
  if (btn) { await btn.click(); await sleep(500); }
  ok(await pg.evaluate(ks => ks.map(k => localStorage.getItem(k)).join('|'), keys) === 'https://example.test/0|https://example.test/1', 'التراجع أعاد الروابط كما كانت');
  console.log(`\nنجح ${pass} · فشل ${fails}`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
