#!/usr/bin/env node
/* (seq 2520) المتجر ضلّ ٣ ساعات ونصّ بلا ولا منتج والفحوص المحلّية كلّها ناجحة ⇐ بعد كلّ نشرة منفتح الموقع الحيّ كزبون ومنتأكّد إنّ المحتوى ظاهر.
   node tools/live_smoke.js            ⇐ المتجر (زيارة أولى + زيارة تانية، موبايل + كمبيوتر) · الموقع الرسمي · شاشات دخول الموظّفين
   خروج 1 = في صفحة فاضية. قراءة بس: بلا دخول وبلا كتابة. BASE=… لغير عنوان */
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'https://general-media-tech.github.io/system__V/';
const cards = n => ({ why: 'بطاقات منتجات ≥ ' + n, fn: m => document.querySelectorAll('[data-category-section] .pc').length >= m, arg: n });
const text = n => ({ why: 'نصّ ظاهر ≥ ' + n + ' حرف', fn: m => (document.body.innerText || '').replace(/\s+/g, '').length >= m, arg: n });
const PAGES = [['store.html?skip_intro=1', cards(50), true], ['site.html', text(400)], ['pos.html', text(20)], ['home.html', text(20)], ['orders.html', text(20)]];
(async () => {
  const b = await chromium.launch(); let bad = 0;
  await Promise.all(PAGES.flatMap(([u, c, twice]) => (twice ? [390, 1366] : [390]).map(async w => {
    const x = await b.newContext({ viewport: { width: w, height: 844 }, isMobile: w < 500, hasTouch: w < 500 }), p = await x.newPage(), er = []; p.on('pageerror', e => er.push(e.message.slice(0, 90)));
    for (const visit of twice ? ['أوّل زيارة', 'زيارة تانية'] : ['']) {
      let ok = false; try { await p.goto(BASE + u, { waitUntil: 'domcontentloaded', timeout: 30000 }); ok = await p.waitForFunction(c.fn, c.arg, { timeout: 20000 }).then(() => true).catch(() => false);
        if (ok && twice) { await p.waitForTimeout(4000); ok = await p.evaluate(c.fn, c.arg); } } catch (e) { er.push(e.message.slice(0, 90)); }
      if (!ok) bad++; console.log((ok ? '  ✔ ' : '  ✘ ') + u.split('?')[0] + ' ' + w + ' ' + visit + ' — ' + c.why + (er.length ? ' · أخطاء: ' + er.slice(0, 2).join(' / ') : ''));
    }
    await x.close();
  })));
  await b.close(); console.log(bad ? '✘ ' + bad + ' صفحة فاضية بالموقع الحيّ — صلّح أو ارجع للنسخة اللي قبلها' : '✅ الموقع الحيّ عم يعرض محتواه'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('✘ ' + e.message); process.exit(1); });
