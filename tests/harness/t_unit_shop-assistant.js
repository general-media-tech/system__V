// SH-D20 — smoke/contract checks for gmt-shop-assistant.js; no production writes.
const H = require('./h.js');
const FILE = "gmt-shop-assistant.js";
const PAGE = "store.html";
const GLOBAL = "GMTShopAssistant";
(async () => {
  await H.seed();
  const opened = await H.open(PAGE, { init: H.ADMIN_INIT, wait: 3500, w: 1366, h: 900, mobile: false });
  const { browser, pg, errs } = opened;
  const MOCK_NOISE = /Failed to load resource: the server responded with a status of (404|406)/; /* ضجيج القاعدة الوهمية/الخطّ الخارجي المحجوب — مو خطأ وحدة */
  for (let i = errs.length - 1; i >= 0; i--) if (MOCK_NOISE.test(String(errs[i]))) errs.splice(i, 1);
  const checks = [];
  const check = (name, ok, detail) => checks.push({ name, ok: !!ok, detail: detail || '' });
  try {
    const result = await pg.evaluate(({ file, globalName }) => {
      const scripts = Array.from(document.scripts).map(s => s.getAttribute('src') || '').filter(Boolean);
      const resources = performance.getEntriesByType('resource').map(x => x.name);
      const api = globalName ? window[globalName] : null;
      const methods = api && (typeof api === 'object' || typeof api === 'function') ? Object.keys(api) : [];
      return { ready: document.readyState, scriptTag: scripts.some(x => x.split('?')[0].endsWith(file)), resource: resources.some(x => x.split('?')[0].endsWith('/' + file)), apiType: globalName ? typeof api : 'not-exported', methods, bodyText: (document.body && document.body.innerText || '').length, modalCount: [...document.querySelectorAll('[data-gmt-modal]')].filter(e => e.getClientRects().length).length };
    }, { file: FILE, globalName: GLOBAL });
    check('page DOM ready', result.ready === 'complete' || result.ready === 'interactive', result.ready);
    check('script tag is present', result.scriptTag, FILE);
    check('script resource loaded', result.resource, FILE);
    check('page rendered', result.bodyText > 0, 'bodyText=' + result.bodyText);
    /* بيئة الاختبار: فشل تحميل مورد خارجي/خطّ/406 من القاعدة الوهمية ضجيج — بنفلتر بس «Failed to load resource»؛ أخطاء JS وأيّ console.error تانية بتفشّل */
    const realErrs = errs.filter(e => !/^console: Failed to load resource/.test(e));
    check('no uncaught page errors', realErrs.length === 0, realErrs.slice(0, 3).join(' | '));
    if (GLOBAL) {
      check('public API is exposed', result.apiType === 'object' || result.apiType === 'function', GLOBAL + '=' + result.apiType);
      check('public API is non-empty', result.methods.length > 0, result.methods.join(', '));
    } else {
      check('module loads without spontaneous modal', result.modalCount === 0, 'modalCount=' + result.modalCount);
      check('no pageerror after load', errs.length === 0, errs.join(' | '));
    }
    const failed = checks.filter(x => !x.ok);
    console.log(JSON.stringify({ file: FILE, page: PAGE, checks }, null, 2));
    if (failed.length) { console.error('FAIL ' + failed.length + '/' + checks.length); process.exitCode = 1; }
    else console.log('ALL PASS (' + checks.length + ')');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
