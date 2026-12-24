// (seq 2586) Esc بيسكّر النافذة اللي فوق ولو التركيز طلع لبرّاها — وما بيسكّر اللي ممنوع تتسكّر، ولا نافذة فوقها سؤال، وكلّ كبسة نافذة وحدة.
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  const { browser, pg, errs } = await H.open('purchase.html', { init: H.ADMIN_INIT, wait: 4000, w: 1366, h: 900, mobile: false });
  const n = () => pg.evaluate(() => GMTModal.count());
  const blur = () => pg.evaluate(() => { document.activeElement && document.activeElement.blur(); return document.activeElement === document.body; });
  const esc = async () => { await pg.keyboard.press('Escape'); await pg.waitForTimeout(200); };
  const open = o => pg.evaluate(o => { GMTModal.open(o); }, o).then(() => pg.waitForTimeout(150));
  await open({ id: 'a1', title: 'أ', body: 'نصّ' }); await open({ id: 'a2', title: 'ب', body: 'نصّ' });
  ok(await blur(), 'التركيز برّا النافذتين'); await esc(); ok(await n() === 1, 'أوّل Esc سكّر اللي فوق بس');
  await blur(); await esc(); ok(await n() === 0, 'والتاني سكّر الباقية');
  await open({ id: 'a3', title: 'ج', body: '<input id="zz">' }); await pg.focus('#zz'); await esc(); ok(await n() === 0, 'والتركيز جوّاها ⇒ متل ما كان');
  await open({ id: 'a4', title: 'د', body: 'نصّ', dismissible: false }); await blur(); await esc(); ok(await n() === 1, 'الممنوع تتسكّر ما تسكّرت');
  await pg.evaluate(() => GMTModal.closeAll());
  await open({ id: 'a5', title: 'هـ', body: 'نصّ' }); await pg.evaluate(() => { GMTAsk.confirm('متأكّد؟'); }); await pg.waitForTimeout(300); await blur(); await esc();
  ok(await n() === 1, 'سؤال فوق النافذة ⇒ Esc ما سكّر اللي تحته'); await pg.evaluate(() => GMTModal.closeAll());
  await pg.evaluate(() => GMTPoPay.open(null, {})).catch(() => {}); await pg.waitForTimeout(600);
  if (await n()) { await blur(); await esc(); ok(await n() === 0, 'دفعات المشتريات ⇒ Esc بيسكّرها'); }
  const js = errs.filter(e => !/Failed to load|favicon|status of/.test(e)); ok(!js.length, 'بلا أخطاء ' + js.slice(0, 1));
  await browser.close(); console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
