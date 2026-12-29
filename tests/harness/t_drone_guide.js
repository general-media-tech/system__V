/* STO-Y11 · seq 3113 — «أشياء لمحترف الدرون»: ستّة أقسام · «اختر طائرتك» بيفلتر · العامّ بيضلّ · طراز بلا قطعة ⇒ جملة واضحة */
const H = require('./h');
let bad = 0; const ok = (c, t) => { console.log((c ? '✔ ' : '✘ ') + t); if (!c) bad++; };
(async () => {
  const { browser, pg, errs } = await H.open('home.html', { init: H.ADMIN_INIT, wait: 1500, w: 390, h: 844, mobile: true });
  await pg.evaluate(() => {
    const P = n => ({ id: n, name: n, price: 10, cat_main: 'الدرونات', cat_sub: / — كومبو$|Fly More/.test(n) ? 'درونات' : /^حقيبة/.test(n) ? 'حقائب' : 'ملحقات أخرى', compat: /قياس L/.test(n) ? 'DJI Air 3 / DJI Air 3S / DJI Avata 2' : /قياس S/.test(n) ? 'DJI Mini 4 Pro / DJI Neo / DJI Flip' : '' });
    const list = ['منصة هبوط درون 50*50', 'أرجل هبوط مرتفعة DJI Mini 4 Pro', 'أرجل هبوط مرتفعة DJI Avata 2', 'واقي مراوح DJI Mini 3 / DJI Mini 3 Pro', 'مصدّ حماية من الاصطدام DJI Neo 2', 'حامل علوي عام (Strap Mount) للدرون', 'حامل تابلت لريموت الدرون', 'نظام إسقاط (Airdrop) للدرون Mavic / Air 2S',
      'حقيبة DJI الأصلية — قياس L (Air / Avata)', 'حقيبة DJI الأصلية — قياس S (Mini / Neo / Flip)', 'DJI Mini 5 Pro — Fly More Combo (3 بطاريات + حقيبة)', 'حقيبة كاميرا كانون', 'DJI Mini 4 Pro — كومبو', 'DJI Avata 2 — كومبو', 'DJI Mini 5 Pro — كومبو'].map(P).concat([{ id: 'h', name: 'حقيبة ظهر DJI Mini 4 Pro', price: 1, _hidden: ['x'] }]);
    window.__gmtStore = () => ({ products: list });
    window._buildProductCard = p => { const d = document.createElement('div'); d.className = 'pc'; d.textContent = p.name; return d; };
    localStorage.removeItem('gmt_my_drone');
    window.__rows = list.filter(p => !p._hidden);
    window.__open = d => GMTDroneGuide.open({ drone: d, load: async () => window.__rows, openFit: k => { window.__fit = k; } });
  });
  for (const [f, n] of [['gmt-modal.js', 'GMTModal'], ['gmt-kit.js', 'GMTKit'], ['gmt-compat-kb.js', 'GMTCompatKB'], ['gmt-relnet.js', 'GMTRelNet'], ['gmt-droneguide.js', 'GMTDroneGuide']]) if (!await pg.evaluate(n => !!window[n], n)) await pg.addScriptTag({ url: f });
  await pg.evaluate(() => __open(''));
  await pg.waitForSelector('[data-dg-drone="mini4pro"]');
  const sec = () => pg.evaluate(() => Object.fromEntries([...document.querySelectorAll('[data-dg-sec]')].map(s => [s.dataset.dgSec, [...s.querySelectorAll('.pc')].map(c => c.textContent)])));
  let S = await sec();
  ok(Object.keys(S).join() === 'pad,legs,guard,mount,drop,bag', 'ستّة أقسام بترتيب الفيديو: ' + Object.keys(S).join());
  ok(S.pad.length === 1 && S.legs.length === 2 && S.guard.length === 2 && S.mount.length === 1 && S.drop.length === 1, 'كلّ قطعة بقسمها · حامل التابلت مو حامل كاميرا');
  ok(S.bag.length === 2, 'الحقائب: بلا كومبو الدرون ولا حقيبة الكاميرا ولا المخفي (' + S.bag.length + ')');
  await pg.click('[data-dg-drone="mini4pro"]'); S = await sec();
  ok(S.legs.join() === 'أرجل هبوط مرتفعة DJI Mini 4 Pro' && !S.guard.length, 'Mini 4 Pro ⇒ أرجله بس · واقي Mini 3 ما بيطلع');
  ok(S.pad.length === 1 && S.mount.length === 1 && S.bag.join().includes('قياس S') && !S.bag.join().includes('قياس L'), 'العامّ بيضلّ · حقيبة فئة Mini لا فئة Air');
  ok(/لا تتوفّر حالياً قطعة لطرازك/.test(await pg.evaluate(() => document.querySelector('[data-dg-sec="guard"]').textContent)), 'قسم بلا قطعة ⇒ جملة واضحة');
  ok(await pg.evaluate(() => localStorage.getItem('gmt_my_drone')) === 'mini4pro', 'طرازه بينحفظ');
  await pg.evaluate(() => __open('avata2')); await pg.waitForSelector('[data-dg-fit]'); S = await sec();
  ok(S.legs.join() === 'أرجل هبوط مرتفعة DJI Avata 2', 'الرابط بيحدّد الطراز (Avata 2): ' + S.legs.join() + ' | ' + S.bag.join()); ok(S.bag.join().includes('قياس L'), 'حقيبة فئة Avata');
  await pg.click('[data-dg-fit]'); await pg.waitForTimeout(600);
  ok(await pg.evaluate(() => window.__fit === 'avata2' && !document.getElementById('gmt-droneguide')), '«كلّ ما يتوافق مع…» بيسكّر الدليل وبيفتح صفحة الطراز');
  await pg.evaluate(() => __open(''));
  ok(await pg.evaluate(() => +getComputedStyle(document.getElementById('gmt-droneguide')).zIndex) === 90, 'تحت نافذة المنتج');
  ok(await pg.evaluate(() => { const b = document.querySelector('#gmt-droneguide .dg'); return b.scrollWidth <= b.parentElement.clientWidth; }), 'بلا فيض أفقي على التلفون');
  ok(!errs.filter(e => !/Failed to load resource/.test(e)).length, 'بلا أخطاء');
  await browser.close(); console.log(bad ? 'FAIL ' + bad : 'ALL PASS'); process.exit(bad ? 1 : 0);
})();
