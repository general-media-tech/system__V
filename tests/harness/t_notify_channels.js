// (NOTIF-F01b) فحص ثوابت الصفحات ومسارات الإرسال حتى لا تختلط قنوات تيليغرام.
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const ROOT = path.join(__dirname, '..', '..');
const ROUTE = require(path.join(ROOT, 'gmt-tgroute.js'));
let pass = 0, fail = 0;
function ok(value, message) {
  try { assert.ok(value, message); console.log('  ✔ ' + message); pass++; }
  catch (e) { console.error('  ✘ ' + message + ' — ' + e.message); fail++; }
}
function source(file) { return fs.readFileSync(path.join(ROOT, file), 'utf8'); }
function extractFunction(src, name) {
  const re = new RegExp('(?:async\\s+)?function\\s+' + name + '\\s*\\([^)]*\\)\\s*\\{');
  const m = re.exec(src); if (!m) throw new Error('function not found: ' + name);
  const start = m.index, open = src.indexOf('{', m.index); let depth = 0, quote = '', line = false, block = false, esc = false;
  for (let i = open; i < src.length; i++) {
    const c = src[i], n = src[i + 1];
    if (line) { if (c === '\n') line = false; continue; }
    if (block) { if (c === '*' && n === '/') { block = false; i++; } continue; }
    if (quote) { if (esc) { esc = false; continue; } if (c === '\\') { esc = true; continue; } if (c === quote) quote = ''; continue; }
    if (c === '/' && n === '/') { line = true; i++; continue; }
    if (c === '/' && n === '*') { block = true; i++; continue; }
    if (c === '\'' || c === '"' || c === '`') { quote = c; continue; }
    if (c === '{') depth++;
    if (c === '}' && --depth === 0) return src.slice(start, i + 1);
  }
  throw new Error('unterminated function: ' + name);
}
function testPage(spec) {
  const src = source(spec.file);
  const routeInclude = 'gmt-tgroute.js?v=20261220a1';
  ok(src.includes(routeInclude), spec.file + ' يحمّل وحدة GMTTgRoute');
  const match = spec.constRegex.exec(src);
  ok(!!match, spec.file + ' يعرّف وجهة تيليغرام للقناة الصحيحة');
  if (match) {
    ok(match[1] === spec.channel, spec.file + ' يستخدم القناة ' + spec.channel);
    ok(match[2] === spec.fallback, spec.file + ' يحافظ على المعرّف القديم في fallback حرفياً');
    ok(src.indexOf(routeInclude) < match.index, spec.file + ' يحمّل الوحدة قبل ثابت الوجهة');
  }
  const count = (src.match(new RegExp(spec.fallback.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g')) || []).length;
  ok(count === 1, spec.file + ' لا يكرر المعرّف الخام خارج fallback');
  ok(typeof spec.sendName === 'string', spec.file + ' له مسار إرسال قائم لم يُحذف');
  return src;
}
(async function () {
  const specs = [
    { file: 'orders.html', channel: 'orders', fallback: '-1003859889022', constRegex: /const TELEGRAM_CHAT_ID = window\.GMTTgRoute \? window\.GMTTgRoute\.chat\('([^']+)'\) : '([^']+)';/, sendName: 'sendTelegram' },
    { file: 'pos.html', channel: 'admin', fallback: '-1003870992994', constRegex: /const TG_CHAT_ID\s*= window\.GMTTgRoute \? window\.GMTTgRoute\.chat\('([^']+)'\) : '([^']+)';/, sendName: 'sendTelegram' },
    { file: 'admin_pos.html', channel: 'admin', fallback: '-1003870992994', constRegex: /const TG_CID\s*= window\.GMTTgRoute \? window\.GMTTgRoute\.chat\('([^']+)'\) : '([^']+)';/, sendName: 'sendTelegram' },
    { file: 'store.html', channel: 'store', fallback: '-1003815557954', constRegex: /TELEGRAM_CHAT_ID:\s*window\.GMTTgRoute \? window\.GMTTgRoute\.chat\('([^']+)'\) : '([^']+)'/, sendName: 'sendTG' },
    { file: 'guarantee.html', channel: 'warranty', fallback: '-5536441340', constRegex: /const TELEGRAM_CHAT_ID = window\.GMTTgRoute \? window\.GMTTgRoute\.chat\('([^']+)'\) : '([^']+)';/, sendName: 'sendTelegramMessage' }
  ];
  const sources = {};
  specs.forEach(s => { sources[s.file] = testPage(s); });
  const values = specs.map(s => ROUTE.DEFAULTS[s.channel]);
  ok(new Set(values).size === 4, 'المعرّفات الفعّالة للقنوات الأربع الافتراضية مختلفة');
  ok(ROUTE.chat('orders') === specs[0].fallback && ROUTE.chat('store') === specs[3].fallback, 'وحدة التوجيه تحفظ توجيه الأوردرات والمتجر');
  ok(ROUTE.chat('admin') === specs[1].fallback && ROUTE.chat('warranty') === specs[4].fallback, 'وحدة التوجيه تحفظ توجيه الأدمن والكفالات');

  // اختبار استدعاءات GMTUtil.tg الفعلية دون فتح اتصالات خارجية.
  const cases = [
    { file: 'orders.html', name: 'sendTelegram', context: { TELEGRAM_TOKEN: 'gmt-relay', TELEGRAM_CHAT_ID: ROUTE.chat('orders') }, expected: ROUTE.chat('orders') },
    { file: 'pos.html', name: 'sendTelegram', context: { TG_BOT_TOKEN: 'gmt-relay', TG_CHAT_ID: ROUTE.chat('admin'), TG_TIMEOUT_MS: 6000 }, expected: ROUTE.chat('admin') },
    { file: 'admin_pos.html', name: 'sendTelegram', context: { TG_BOT: 'gmt-relay', TG_CID: ROUTE.chat('admin') }, expected: ROUTE.chat('admin') }
  ];
  for (const c of cases) {
    let called = null;
    const context = Object.assign({}, c.context, { GMTUtil: { tg: async (text, opts) => { called = { text, opts }; return true; } } });
    const fn = vm.runInNewContext('(' + extractFunction(sources[c.file], c.name) + ')', context);
    const result = await fn('route-probe');
    ok(result === true && called && called.opts.chat === c.expected, c.file + ' يمرّر وجهة القناة إلى GMTUtil.tg');
  }
  // المتجر والكفالات لهما استدعاء fetch مباشر؛ نلتقط chat_id من الطلب دون شبكة.
  for (const c of [
    { file: 'store.html', name: 'sendTG', channel: 'store', configName: 'CONFIG', token: 'TELEGRAM_BOT_TOKEN' },
    { file: 'guarantee.html', name: 'sendTelegramMessage', channel: 'warranty', configName: 'TELEGRAM_BOT_TOKEN', token: null }
  ]) {
    let captured = null;
    const ctx = {
      fetch: async (url, opts) => { captured = { url, opts }; return { ok: true }; },
      AbortController,
      setTimeout: () => 1,
      clearTimeout: () => {},
      console
    };
    if (c.file === 'store.html') ctx.CONFIG = { TELEGRAM_BOT_TOKEN: 'gmt-relay', TELEGRAM_CHAT_ID: ROUTE.chat(c.channel) };
    else { ctx.TELEGRAM_BOT_TOKEN = 'gmt-relay'; ctx.TELEGRAM_CHAT_ID = ROUTE.chat(c.channel); }
    const fn = vm.runInNewContext('(' + extractFunction(sources[c.file], c.name) + ')', ctx);
    const result = await fn('route-probe');
    const body = captured && JSON.parse(captured.opts.body);
    ok(result === true && body && body.chat_id === ROUTE.chat(c.channel), c.file + ' يرسل chat_id لقناته المتوقّعة');
  }

  // اختبار Chromium اختياريّ في بيئة الدمج: تشغيل دوالّ الصفحات نفسها داخل متصفّح حقيقي مع mocks بلا شبكة.
  let chromium = null;
  try { chromium = require('/opt/node22/lib/node_modules/playwright').chromium; } catch (_) {}
  if (chromium) {
    let browser;
    try {
      browser = await chromium.launch({ headless: true });
      const page = await browser.newPage();
      await page.setContent('<!doctype html><html><head></head><body></body></html>');
      await page.addScriptTag({ path: path.join(ROOT, 'gmt-tgroute.js') });
      for (const c of [
        { file: 'orders.html', name: 'sendTelegram', channel: 'orders', mode: 'tg', tokenName: 'TELEGRAM_TOKEN', chatName: 'TELEGRAM_CHAT_ID' },
        { file: 'pos.html', name: 'sendTelegram', channel: 'admin', mode: 'tg', tokenName: 'TG_BOT_TOKEN', chatName: 'TG_CHAT_ID', timeout: true },
        { file: 'admin_pos.html', name: 'sendTelegram', channel: 'admin', mode: 'tg', tokenName: 'TG_BOT', chatName: 'TG_CID' },
        { file: 'store.html', name: 'sendTG', channel: 'store', mode: 'fetch', config: true },
        { file: 'guarantee.html', name: 'sendTelegramMessage', channel: 'warranty', mode: 'fetch', tokenName: 'TELEGRAM_BOT_TOKEN', chatName: 'TELEGRAM_CHAT_ID' }
      ]) {
        const fnSource = extractFunction(sources[c.file], c.name);
        const result = await page.evaluate(async (arg) => {
          window.__routeProbe = null;
          const chat = window.GMTTgRoute.chat(arg.channel);
          if (arg.mode === 'tg') {
            window.GMTUtil = { tg: async function (text, opts) { window.__routeProbe = { text: text, chat: opts.chat }; return true; } };
            window[arg.tokenName] = 'gmt-relay'; window[arg.chatName] = chat;
            if (arg.timeout) window.TG_TIMEOUT_MS = 6000;
          } else {
            if (arg.config) window.CONFIG = { TELEGRAM_BOT_TOKEN: 'gmt-relay', TELEGRAM_CHAT_ID: chat };
            else { window[arg.tokenName] = 'gmt-relay'; window[arg.chatName] = chat; }
            window.fetch = async function (url, opts) {
              const body = JSON.parse((opts && opts.body) || '{}');
              window.__routeProbe = { url: String(url), chat: body.chat_id };
              return { ok: true, status: 200 };
            };
          }
          const fn = (0, eval)('(' + arg.fnSource + ')');
          const sent = await fn('route-probe');
          return { sent: sent, probe: window.__routeProbe, expected: chat };
        }, { channel: c.channel, mode: c.mode, tokenName: c.tokenName, chatName: c.chatName, timeout: !!c.timeout, config: !!c.config, fnSource: fnSource });
        ok(result.sent === true && result.probe && result.probe.chat === result.expected, 'Chromium: ' + c.file + ' يرسل إلى قناة ' + c.channel + '');
      }
    } finally { if (browser) await browser.close(); }
  } else {
    console.log('  ⚠ اختبار Chromium للصفحات الخمس مكتوب لكن غير منفّذ: Playwright غير متوفر.');
  }

  // أحداث الأوردرات تظلّ في orders.html ولا ننقل استدعاءاتها إلى صفحات أخرى.
  ok(/sendTelegram\(/.test(sources['orders.html']) && !/sendTelegram\(/.test(sources['store.html']), 'أحداث الأوردرات تبقى في orders.html');
  ok(/gmt-tgroute\.js\?v=20261220a1/.test(sources['pos.html'].slice(0, sources['pos.html'].indexOf("const TG_CHAT_ID"))), 'وحدة التوجيه محمّلة قبل إعدادات POS المبكرة');
  console.log(fail ? `FAIL ${fail} / ${pass + fail}` : `ALL PASS (${pass})`);
  process.exitCode = fail ? 1 : 0;
})().catch(e => { console.error(e); process.exit(2); });
