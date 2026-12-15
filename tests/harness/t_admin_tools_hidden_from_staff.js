// ADM-X01 — أدوات الإدارة لا تظهر للموظّف، والبوابة داخل الصفحة تبقى فعّالة.
const H = require('./h.js');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
let fails = 0, pass = 0;
const ok = (condition, message) => {
  console.log((condition ? '  ✔ ' : '  ✘ ') + message);
  if (condition) pass++; else fails++;
};
const ignoredError = /favicon|404|Failed to load|Failed to fetch|net::ERR/i;

(async () => {
  await H.seed();

  // Node خالص: اختبار مصدر الأدوات من دون DOM أو متصفح.
  const toolsPath = path.join(__dirname, '../../gmt-tools.js');
  const toolsSource = fs.readFileSync(toolsPath, 'utf8');
  const fakeWindow = {};
  vm.runInNewContext(toolsSource, { window: fakeWindow, console, Date, Promise, setTimeout, clearTimeout });
  const staffTools = fakeWindow.GMTTools.forRole('staff').filter(x => String(x.f || '').startsWith('admin_pos.html'));
  const adminTools = fakeWindow.GMTTools.forRole('admin').filter(x => String(x.f || '').startsWith('admin_pos.html'));
  ok(staffTools.length === 0, 'Node: forRole(staff) لا يعيد أي أداة admin_pos.html — العدد ' + staffTools.length);
  ok(adminTools.length >= 10, 'Node: forRole(admin) يعيد 10 أدوات admin_pos.html على الأقل — العدد ' + adminTools.length);

  // واجهة الرئيسية: روابط الأدمن غير مرئية للموظّف على المقاسين.
  for (const viewport of [{ w: 390, h: 844, label: '390×844' }, { w: 1366, h: 768, label: '1366×768' }]) {
    for (const role of [{ name: 'staff', init: H.STAFF_INIT, min: 0 }, { name: 'admin', init: H.ADMIN_INIT, min: 1 }]) {
      let opened;
      try {
        opened = await H.open('home.html', { init: role.init, w: viewport.w, h: viewport.h, mobile: viewport.w < 700, wait: 4500 });
        const count = await opened.pg.locator('a[href*="admin_pos.html"]').evaluateAll(els => els.filter(el => {
          const style = getComputedStyle(el), rect = el.getBoundingClientRect();
          return style.display !== 'none' && style.visibility !== 'hidden' && Number(style.opacity) > 0 && rect.width > 0 && rect.height > 0;
        }).length);
        ok(role.name === 'staff' ? count === 0 : count >= role.min,
          'home.html ' + viewport.label + ' / ' + role.name + ': روابط admin_pos المرئية=' + count);
        const real = opened.errs.filter(e => !ignoredError.test(e));
        ok(real.length === 0, 'home.html ' + viewport.label + ' / ' + role.name + ': أخطاء JS غير المتجاهلة=' + real.length);
      } catch (e) {
        ok(false, 'home.html ' + viewport.label + ' / ' + role.name + ': تعذّر الفتح — ' + String(e.message || e));
      } finally {
        if (opened) await opened.browser.close();
      }
    }
  }

  // بوابة admin_pos: تغطية التبويبات التي حددتها الخطة بالدورين.
  for (const tab of ['customers', 'coupons', 'offers', 'users', 'assets', 'debts', 'expenses']) {
    for (const role of [{ name: 'staff', init: H.STAFF_INIT }, { name: 'admin', init: H.ADMIN_INIT }]) {
      let opened;
      try {
        opened = await H.open('admin_pos.html?tab=' + encodeURIComponent(tab), {
          init: role.init, w: 390, h: 844, mobile: true, wait: 5000
        });
        const state = await opened.pg.evaluate(() => {
          const app = document.getElementById('app-content');
          const login = document.getElementById('login-screen');
          const visible = el => !!el && getComputedStyle(el).display !== 'none' && getComputedStyle(el).visibility !== 'hidden' && el.getClientRects().length > 0;
          return { appVisible: visible(app), loginVisible: visible(login) };
        });
        ok(role.name === 'staff'
          ? (!state.appVisible || state.loginVisible)
          : state.appVisible,
          'admin_pos.html?tab=' + tab + ' / ' + role.name + ': ' + JSON.stringify(state));
        const real = opened.errs.filter(e => !ignoredError.test(e));
        ok(real.length === 0, 'admin_pos.html?tab=' + tab + ' / ' + role.name + ': أخطاء JS غير المتجاهلة=' + real.length);
      } catch (e) {
        ok(false, 'admin_pos.html?tab=' + tab + ' / ' + role.name + ': تعذّر الفتح — ' + String(e.message || e));
      } finally {
        if (opened) await opened.browser.close();
      }
    }
  }

  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`);
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
