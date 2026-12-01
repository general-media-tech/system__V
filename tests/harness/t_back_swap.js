// (seq B1266 · gmt-back) نافذة بتنشال وبتنحطّ بدالها بنفس اللحظة ⇐ التاريخ ما بيخرب: «رجوع» بيسكّر الجديدة وبعدين ما بيطلّعك من الصفحة
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  await H.seed();
  const { browser, pg, errs } = await H.open('orders.html', { init: H.ADMIN_INIT, w: 390, h: 800, wait: 5000 });
  const url0 = pg.url();
  const mk = id => `(() => { const d = document.createElement('div'); d.id = '${id}'; d.setAttribute('data-gmt-modal', ''); d.innerHTML = '<button data-gmt-close onclick="this.closest(\\'[data-gmt-modal]\\').remove()">x</button>'; return d; })()`;
  await pg.evaluate(`document.body.appendChild(${mk('mA')})`); await sleep(300);
  await pg.evaluate(`document.getElementById('mA').remove(); document.body.appendChild(${mk('mB')})`); await sleep(500);
  ok(await pg.evaluate(() => GMTBack._stack.length === 1 && GMTBack._stack[0].id === 'mB'), 'التبديل ⇐ الجديدة أخدت خطوة القديمة (خطوة وحدة بالتاريخ)');
  await pg.goBack().catch(() => {}); await sleep(700);
  ok(pg.url() === url0 && await pg.evaluate(() => !document.getElementById('mB')), '«رجوع» ⇐ سكّر الجديدة وضلّينا بالصفحة');
  await pg.evaluate(`document.body.appendChild(${mk('mC')})`); await sleep(300);
  await pg.evaluate(() => document.querySelector('#mC [data-gmt-close]').click()); await sleep(700);
  ok(pg.url() === url0 && await pg.evaluate(() => typeof orders !== 'undefined'), '✕ من جوّا ⇐ ما في رجوع زايد يطلّعك من الصفحة');
  ok(!errs.filter(e => !/favicon|404|400|406|status of 503/.test(e)).length, 'لا أخطاء JS');
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
