// SH-D04f — GMTBooks uses the shared bare modal; no financial action is invoked.
const H = require('./h.js');
(async () => {
  await H.seed();
  const { browser, pg, errs } = await H.open('admin_pos.html', { init: H.ADMIN_INIT, wait: 4500, w: 1366, h: 900, mobile: false });
  try {
    const r = await pg.evaluate(async () => {
      if (!window.GMTBooks || !window.GMTModal) return { loaded: false };
      const before = GMTModal.count();
      const w = GMTBooks.open({}, { year: 2026 });
      await new Promise(resolve => setTimeout(resolve, 700));
      const opened = !!document.querySelector('[data-books][data-gmt-modal]') && GMTModal.count() === before + 1;
      document.querySelector('[data-gmt-modal]')?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      await new Promise(resolve => setTimeout(resolve, 80));
      return { loaded: true, opened, closed: !document.querySelector('[data-books]'), count: GMTModal.count() };
    });
    if (!r.loaded || !r.opened || !r.closed || errs.length) throw new Error(JSON.stringify({ r, errs }));
    console.log('ALL PASS (3)');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
