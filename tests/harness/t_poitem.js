// SH-D04g — both PO item and customs declaration windows use GMTModal; no write actions.
const H = require('./h.js');
(async () => {
  await H.seed();
  const { browser, pg, errs } = await H.open('purchase.html', { init: H.ADMIN_INIT, wait: 4500, w: 1366, h: 900, mobile: false });
  try {
    const r = await pg.evaluate(async () => {
      if (!window.GMTPoItem || !window.GMTModal) return { loaded: false };
      GMTPoItem.open(null, {}); await new Promise(resolve => setTimeout(resolve, 350));
      const itemOpen = !!document.querySelector('#gmt-poitem[data-gmt-modal]');
      [...document.querySelectorAll('.gmt-modal-ov[data-gmt-modal]')].pop()?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      await new Promise(resolve => setTimeout(resolve, 80));
      GMTPoItem.openDecl({ id: 1, inv_number: 'TEST', items_snapshot: [], customs_decl: {} });
      const declOpen = !!document.querySelector('#gmt-decl[data-gmt-modal]');
      [...document.querySelectorAll('.gmt-modal-ov[data-gmt-modal]')].pop()?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      await new Promise(resolve => setTimeout(resolve, 80));
      return { loaded: true, itemOpen, itemClosed: !document.getElementById('gmt-poitem'), declOpen, declClosed: !document.getElementById('gmt-decl') };
    });
    if (!r.loaded || !r.itemOpen || !r.itemClosed || !r.declOpen || !r.declClosed || errs.length) throw new Error(JSON.stringify({ r, errs }));
    console.log('ALL PASS (5)');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
