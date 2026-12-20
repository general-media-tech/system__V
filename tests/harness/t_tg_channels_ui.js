// (NOTIF-F01c) اختبار واجهة قنوات تيليغرام على Chromium مع قاعدة وTelegram وهميين.
'use strict';
const assert = require('assert');
const fs = require('fs');
const http = require('http');
const path = require('path');
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const ROOT = path.join(__dirname, '..', '..');
const centerFile = path.join(ROOT, 'مركز_الإشعارات.html');
const routeFile = path.join(ROOT, 'gmt-tgroute.js');
let pass = 0, fail = 0;
function ok(value, message) {
  try { assert.ok(value, message); console.log('  ✔ ' + message); pass++; }
  catch (e) { console.error('  ✘ ' + message + ' — ' + e.message); fail++; }
}
function makeHtml() {
  let html = fs.readFileSync(centerFile, 'utf8');
  const route = fs.readFileSync(routeFile, 'utf8');
  html = html.replace(/<script\s+src="gmt-tgroute\.js\?v=[^"]+"><\/script>/, '<script>' + route + '\n</script>');
  html = html.replace(/<script\b(?=[^>]*\bsrc=)[^>]*>\s*<\/script>/gi, '');
  html = html.replace(/<link\b(?=[^>]*\brel="(?:manifest|icon)")[^>]*>/gi, '');
  return html;
}
function initScript(admin) {
  return `
    window.__isAdmin = ${admin ? 'true' : 'false'};
    window.localStorage.setItem('gmt_tg_channels', JSON.stringify({ orders: '-1009988776655' }));
    window.__posts = []; window.__audit = []; window.__tgCalls = [];
    window.__settingsRow = null; window.__tgResult = true;
    window.GMT_DB = { MAIN: { url: 'https://mock.invalid', key: 'test-key' }, headers: function (db, extra) { return Object.assign({ apikey: db.key, Authorization: 'Bearer ' + db.key, 'Content-Type': 'application/json' }, extra || {}); } };
    window.GMTUtil = { tg: async function (text, opts) { window.__tgCalls.push({ text: text, opts: opts }); return window.__tgResult; } };
    window.GMTRole = { isAdmin: function () { return window.__isAdmin; }, name: function () { return 'فاحص'; } };
    window.GMTInbox = { ready: function () { return true; }, list: async function () { return { ok: true, items: [], more: null }; }, paint: function () {}, viaPush: async function () { return { ok: true }; }, act: async function () { return { ok: true }; } };
    window.GMTAudit = { log: async function (entry) { window.__audit.push(entry); return true; } };
    window.GMTPush = { openPanel: function () {} };
    window.GMTAsk = { confirm: async function () { return true; } };
    window.fetch = async function (url, options) {
      options = options || {};
      if (String(url).indexOf('/rest/v1/gmt_settings') < 0) throw new Error('Unexpected fetch: ' + url);
      if (options.method === 'POST') {
        var payload = JSON.parse(options.body || '{}');
        window.__posts.push({ url: String(url), options: options, payload: payload });
        window.__settingsRow = { key: payload.key, value: payload.value };
        return new Response(JSON.stringify([window.__settingsRow]), { status: 201, headers: { 'Content-Type': 'application/json' } });
      }
      return new Response(JSON.stringify(window.__settingsRow ? [window.__settingsRow] : []), { status: 200, headers: { 'Content-Type': 'application/json' } });
    };
  `;
}
(async function () {
  let browser, server;
  try {
    const html = makeHtml();
    server = http.createServer((req, res) => { res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); res.end(html); });
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    const port = server.address().port;
    browser = await chromium.launch({ headless: true });

    const admin = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await admin.addInitScript(initScript(true));
    await admin.goto('http://127.0.0.1:' + port + '/', { waitUntil: 'domcontentloaded' });
    await admin.waitForSelector('#tg-channels');
    await admin.waitForFunction(() => document.querySelectorAll('#tg-rows .tg-row').length === 4);

    ok(await admin.locator('#tg-channels').isVisible(), 'قسم قنوات تيليغرام ظاهر للأدمن');
    ok(await admin.locator('#tg-rows .tg-row').count() === 4, 'الواجهة تعرض القنوات الأربع');
    ok(await admin.locator('[data-tg-row="admin"]').innerText().then(x => x.includes('الأدمن')), 'صف الأدمن ظاهر باسمه');
    ok(await admin.locator('[data-tg-row="orders"]').innerText().then(x => x.includes('الأوردرات')), 'صف الأوردرات ظاهر باسمه');
    ok(await admin.locator('[data-tg-row="store"]').innerText().then(x => x.includes('المتجر')), 'صف المتجر ظاهر باسمه');
    ok(await admin.locator('[data-tg-row="warranty"]').innerText().then(x => x.includes('الكفالات')), 'صف الكفالات ظاهر باسمه');
    ok(await admin.locator('[data-tg-row] [data-tg-source]').allTextContents().then(xs => xs.every(x => x.trim() === 'افتراضي')), 'المصدر الافتراضي مبيّن قبل أي تعديل');
    ok(await admin.locator('[data-tg-effective]').count() === 4, 'كل قناة تعرض معرّفاً مقنّعاً فعّالاً');
    ok(await admin.locator('[data-tg-row="orders"] [data-tg-effective]').innerText() === '••••9022', 'القراءة الناجحة بلا سجل تزيل تجاوز localStorage القديم');

    await admin.locator('[data-tg-input="orders"]').fill('-1001111222333');
    await admin.locator('[data-tg-action="save"][data-tg-channel="orders"]').click();
    await admin.waitForFunction(() => window.__posts.length === 1);
    await admin.waitForFunction(() => window.__audit.length === 1);   // التدقيق بعد ردّ الحفظ (غير متزامن)
    await admin.waitForFunction(() => document.querySelector('[data-tg-row="orders"] [data-tg-source]').innerText === 'معدّل');
    const saved = await admin.evaluate(() => ({ post: window.__posts[0], row: document.querySelector('[data-tg-row="orders"]'), audit: window.__audit }));
    ok(saved.post.payload.key === 'tg_channels', 'الحفظ يرسل المفتاح tg_channels');
    ok(JSON.parse(saved.post.payload.value).orders === '-1001111222333', 'الحفظ يرسل التجاوز الصحيح للقناة المختارة');
    ok(await admin.locator('[data-tg-row="orders"] [data-tg-source]').innerText() === 'معدّل', 'المصدر يتحوّل إلى معدّل بعد تأكيد الحفظ');
    ok(await admin.locator('[data-tg-row="orders"] [data-tg-effective]').innerText() === '••••2333', 'المعرّف الفعّال يبقى مقنّعاً بعد الحفظ');
    ok(saved.audit.length === 1 && saved.audit[0].action === 'setting_change' && saved.audit[0].field === 'tg_channels', 'GMTAudit يسجّل تعديل الإعداد');
    ok(!JSON.stringify(saved.audit).includes('-1001111222333'), 'سجل التدقيق لا يحتوي المعرّف الكامل');

    await admin.locator('[data-tg-input="orders"]').fill('invalid-id');
    await admin.locator('[data-tg-action="save"][data-tg-channel="orders"]').click();
    ok(await admin.evaluate(() => window.__posts.length) === 1, 'الصيغة الخاطئة تمنع POST إلى القاعدة');
    ok((await admin.locator('#tg-status').innerText()).includes('غير صحيحة'), 'الصيغة الخاطئة تعرض رسالة مفهومة');

    await admin.locator('[data-tg-action="reset"][data-tg-channel="orders"]').click();
    await admin.waitForFunction(() => window.__posts.length === 2);
    await admin.waitForFunction(() => document.querySelector('[data-tg-row="orders"] [data-tg-source]').innerText === 'افتراضي');
    const resetValue = await admin.evaluate(() => JSON.parse(window.__posts[1].payload.value));
    ok(!Object.prototype.hasOwnProperty.call(resetValue, 'orders'), 'إعادة الافتراضي تزيل تجاوز القناة المحددة فقط');
    ok(await admin.locator('[data-tg-row="orders"] [data-tg-source]').innerText() === 'افتراضي', 'إعادة الافتراضي تعيد وسم المصدر');

    await admin.locator('[data-tg-action="test"][data-tg-channel="store"]').click();
    await admin.waitForFunction(() => window.__tgCalls.length === 1);
    const testCall = await admin.evaluate(() => window.__tgCalls[0]);
    ok(testCall.opts.chat === '-1003815557954', 'رسالة التجربة تُرسل إلى معرّف قناة المتجر المتوقّع');
    ok(testCall.text === '✅ تجربة قناة المتجر — GMT', 'نص رسالة التجربة يستخدم اسم القناة المحددة');

    ok(await admin.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), 'لا يوجد تمرير أفقي على عرض 390px');
    await admin.setViewportSize({ width: 1366, height: 900 });
    ok(await admin.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), 'لا يوجد تمرير أفقي على عرض 1366px');

    const staff = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await staff.addInitScript(initScript(false));
    await staff.goto('http://127.0.0.1:' + port + '/', { waitUntil: 'domcontentloaded' });
    await staff.waitForSelector('#tg-channels', { state: 'attached' });
    ok(!(await staff.locator('#tg-channels').isVisible()), 'الموظف لا يرى قسم قنوات تيليغرام');
    ok(await staff.evaluate(() => document.querySelector('#tg-channels').hidden), 'قسم القنوات يبقى مخفياً في DOM لغير الأدمن');

    await browser.close(); browser = null;
    console.log(fail ? `FAIL ${fail} / ${pass + fail}` : `ALL PASS (${pass})`);
    process.exitCode = fail ? 1 : 0;
  } catch (e) {
    console.error('BLOCKED/FAIL:', e && e.stack || e);
    process.exitCode = 2;
  } finally {
    if (browser) await browser.close().catch(() => {});
    if (server) await new Promise(resolve => server.close(resolve));
  }
})();
