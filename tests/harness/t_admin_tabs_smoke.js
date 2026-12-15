// ADM-X05 — اختبار دخان لتنقّل تبويبات الإدارة على الهاتف واللابتوب دون أيّ إجراء كتابة.
const H = require('./h.js');
let fails = 0, pass = 0;
const ok = (condition, message) => {
  console.log((condition ? '  ✔ ' : '  ✘ ') + message);
  if (condition) pass++; else fails++;
};
const ignoredError = /favicon|404|Failed to load|Failed to fetch|net::ERR/i;
const viewports = [
  { w: 390, h: 844, mobile: true, label: '390×844' },
  { w: 1366, h: 768, mobile: false, label: '1366×768' }
];
const mainTabs = ['overview', 'invoices', 'transfers', 'stocktransfers', 'openPosCounts', 'closings', 'debts', 'expenses', 'accounting'];
const soloTabs = ['assets', 'customers', 'users', 'offers', 'coupons'];

async function checkPage(opened, label, tab) {
  const { pg, errs } = opened;
  const state = await pg.evaluate(tabName => {
    const app = document.getElementById('app-content');
    const selected = [...document.querySelectorAll('.main-tab.active')].some(button =>
      (button.getAttribute('onclick') || '').includes("switchTab('" + tabName + "')"));
    return {
      appVisible: !!app && getComputedStyle(app).display !== 'none' && app.getClientRects().length > 0,
      selected,
      textLength: app ? app.innerText.trim().length : 0,
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth
    };
  }, tab);
  const recentErrors = errs.filter(e => !ignoredError.test(e));
  ok(state.appVisible && state.selected && state.textLength > 0, label + ' / ' + tab + ': لوحة ظاهرة ومحدّدة ومحتوى=' + state.textLength + ' selected=' + state.selected);
  ok(state.scrollWidth <= state.innerWidth + 1, label + ' / ' + tab + ': scrollWidth=' + state.scrollWidth + ' / innerWidth=' + state.innerWidth);
  ok(recentErrors.length === 0, label + ' / ' + tab + ': أخطاء JS غير المتجاهلة=' + recentErrors.length);
}

(async () => {
  await H.seed();
  for (const viewport of viewports) {
    let opened;
    try {
      opened = await H.open('admin_pos.html', { init: H.ADMIN_INIT, w: viewport.w, h: viewport.h, mobile: viewport.mobile, wait: 5000 });
      const tabsWithButtons = await opened.pg.evaluate(tabs => tabs.filter(tab =>
        [...document.querySelectorAll('.main-tab')].some(button => {
          const match = (button.getAttribute('onclick') || '').match(/switchTab\('([^']+)'\)/);
          return match && match[1] === tab;
        })
      ), mainTabs);
      for (const tab of tabsWithButtons) {
        const beforeErrors = opened.errs.length;
        await opened.pg.evaluate(tabName => switchTab(tabName), tab);
        await opened.pg.waitForTimeout(800);
        const freshErrors = opened.errs.slice(beforeErrors).filter(e => !ignoredError.test(e));
        const state = await opened.pg.evaluate(tabName => {
          const app = document.getElementById('app-content');
          const selected = [...document.querySelectorAll('.main-tab.active')].some(button =>
            (button.getAttribute('onclick') || '').includes("switchTab('" + tabName + "')"));
          return { selected, textLength: app ? app.innerText.trim().length : 0, scrollWidth: document.documentElement.scrollWidth, innerWidth: window.innerWidth };
        }, tab);
        ok(state.selected && state.textLength > 0, viewport.label + ' / ' + tab + ': تبويب محدّد ومحتوى=' + state.textLength + ' selected=' + state.selected);
        ok(state.scrollWidth <= state.innerWidth + 1, viewport.label + ' / ' + tab + ': scrollWidth=' + state.scrollWidth + ' / innerWidth=' + state.innerWidth);
        ok(freshErrors.length === 0, viewport.label + ' / ' + tab + ': أخطاء جديدة=' + freshErrors.length);
      }
      const countsButton = await opened.pg.locator('#admin-sc-tab').count();
      if (countsButton) {
        const beforeTextLength = await opened.pg.evaluate(() => document.body.innerText.length);
        const beforeErrors = opened.errs.length;
        await opened.pg.evaluate(() => openPosCounts());
        await opened.pg.waitForTimeout(800);
        const countsState = await opened.pg.evaluate(before => {
          const text = document.body.innerText;
          return { text, addedLength: text.length - before, scrollWidth: document.documentElement.scrollWidth, innerWidth: window.innerWidth };
        }, beforeTextLength);
        const countsErrors = opened.errs.slice(beforeErrors).filter(e => !ignoredError.test(e));
        ok(countsState.addedLength > 0 && !/أداة المراجعة لم تُحمَّل/.test(countsState.text),
          viewport.label + ' / openPosCounts(): واجهة المراجعة أضافت محتوى (+' + countsState.addedLength + ' حرفاً)');
        ok(countsState.scrollWidth <= countsState.innerWidth + 1,
          viewport.label + ' / openPosCounts(): scrollWidth=' + countsState.scrollWidth + ' / innerWidth=' + countsState.innerWidth);
        ok(countsErrors.length === 0, viewport.label + ' / openPosCounts(): أخطاء جديدة=' + countsErrors.length);
      } else {
        ok(true, viewport.label + ' / openPosCounts: تخطٍّ — لا يوجد زرّ مراجعة في DOM');
      }
    } catch (e) {
      ok(false, viewport.label + ' / التبويبات الرئيسية: تعذّر الفتح أو الفحص — ' + String(e.message || e));
    } finally {
      if (opened) await opened.browser.close();
    }

    for (const tab of soloTabs) {
      let solo;
      try {
        solo = await H.open('admin_pos.html?tab=' + encodeURIComponent(tab), {
          init: H.ADMIN_INIT, w: viewport.w, h: viewport.h, mobile: viewport.mobile, wait: 5000
        });
        await solo.pg.waitForTimeout(800);
        await checkPage(solo, viewport.label, tab);
      } catch (e) {
        ok(false, viewport.label + ' / solo ' + tab + ': تعذّر الفتح أو الفحص — ' + String(e.message || e));
      } finally {
        if (solo) await solo.browser.close();
      }
    }
  }
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`);
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
