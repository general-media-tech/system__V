// SH-D02b — compare the original fallback and the opt-in manifest loader on two pilot pages.
const H = require('./h.js');
async function snapshot(url, shell) {
  await H.seed();
  const { browser, pg, errs } = await H.open(url + (shell ? '?shell=1' : ''), { init: H.ADMIN_INIT, wait: shell ? 1000 : 3500, w: 1366, h: 900, mobile: false });
  try {
    if (shell) await pg.waitForFunction(() => window.__GMT_SHELL_DONE || window.__GMT_SHELL_ERROR, null, { timeout: 30000 });
    else await pg.waitForLoadState('load', { timeout: 30000 }).catch(() => {});
    await pg.waitForTimeout(600);
    const dom = await pg.evaluate(() => ({
      title: document.title,
      h1: Array.from(document.querySelectorAll('h1')).map(x => x.innerText.trim()),
      buttons: Array.from(document.querySelectorAll('button')).map(x => (x.innerText || x.getAttribute('aria-label') || '').trim()).filter(Boolean).slice(0, 40),
      bodyChildren: Array.from(document.body.children).filter(x => x.tagName !== 'SCRIPT').length,
      horizontalOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth + 2,
      bodyText: (document.body.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 900),
      shellDone: window.__GMT_SHELL_DONE || null,
      shellError: window.__GMT_SHELL_ERROR || null,
      ready: document.readyState
    }));
    return { dom, errs: errs.filter(e => !/favicon|ERR_|Failed to load resource|404/.test(e)), browser };
  } catch (e) { await browser.close(); throw e; }
}
(async () => {
  let failures = 0;
  for (const page of ['weekly_report.html', 'sales_log.html']) {
    const fallback = await snapshot(page, false);
    const pilot = await snapshot(page, true);
    const a = fallback.dom, b = pilot.dom;
    const same = a.title === b.title && JSON.stringify(a.h1) === JSON.stringify(b.h1) && a.buttons.length === b.buttons.length && a.bodyChildren === b.bodyChildren && !a.horizontalOverflow && !b.horizontalOverflow;
    const ok = same && !fallback.errs.length && !pilot.errs.length && !!b.shellDone && !b.shellError && b.shellDone.loaded === b.shellDone.expected;
    console.log((ok ? '✔ ' : '✘ ') + page + ' — fallback/shell DOM ' + (same ? 'متوافق' : 'مختلف') + ' · scripts ' + (b.shellDone ? b.shellDone.loaded + '/' + b.shellDone.expected : 'لم يكتمل') + ' · الزمن ' + (b.shellDone ? b.shellDone.elapsed_ms + 'ms' : '—'));
    if (!ok) { failures++; console.log(JSON.stringify({ fallback: a, pilot: b, fallbackErrors: fallback.errs, pilotErrors: pilot.errs }, null, 2)); }
    await fallback.browser.close(); await pilot.browser.close();
  }
  console.log(failures ? `FAIL ${failures}/2` : 'ALL PASS (2 pages × 2 modes)');
  process.exit(failures ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
