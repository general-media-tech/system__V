// SH-D04h — payment and aging windows use GMTModal; never presses pay/void controls.
const H = require('./h.js');
(async () => {
  await H.seed();
  const { browser, pg, errs } = await H.open('purchase.html', { init: H.ADMIN_INIT, wait: 4500, w: 1366, h: 900, mobile: false });
  try {
    const r = await pg.evaluate(async () => {
      if (!window.GMTPoPay || !window.GMTModal) return { loaded: false };
      const p = { id: 1, inv_number: 'TEST-PO', supplier: 'مورد اختبار', inv_type: 'china', status: 'arrived', total: 100, items_snapshot: [], created_at: '2026-01-01' };
      const before = GMTModal.count();
      await GMTPoPay.open(p, {});
      await new Promise(resolve => setTimeout(resolve, 350));
      const payOpen = !!document.querySelector('#gmt-popay[data-gmt-modal]') && GMTModal.count() === before + 1;
      [...document.querySelectorAll('.gmt-modal-ov[data-gmt-modal]')].pop()?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      await new Promise(resolve => setTimeout(resolve, 80));
      GMTPoPay.openAging([p], () => {});
      const agingOpen = !!document.querySelector('#gmt-poaging[data-gmt-modal]');
      [...document.querySelectorAll('.gmt-modal-ov[data-gmt-modal]')].pop()?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      await new Promise(resolve => setTimeout(resolve, 80));
      return { loaded: true, payOpen, payClosed: !document.getElementById('gmt-popay'), agingOpen, agingClosed: !document.getElementById('gmt-poaging') };
    });
    if (!r.loaded || !r.payOpen || !r.payClosed || !r.agingOpen || !r.agingClosed || errs.length) throw new Error(JSON.stringify({ r, errs }));
    console.log('ALL PASS (5)');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
