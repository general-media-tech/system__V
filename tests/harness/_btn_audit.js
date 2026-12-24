// SH-D21 — مدقّق «الزرّ يفعل شيء» المشترك (E3). الأزرار الخطرة ما بتنضغط أبداً (وجود بالصفحة بس) · الآمنة المرئية بتنضغط والأثر بيتقاس
// · ولا كتابة بالقاعدة الوهمية بعد أيّ نقرة · الزرّ المخفي بسياق (نافذة/تبويب مسكّر) بيتسجّل «فجوة تغطية» (STRICT_REACH=1 ⇒ فشل) — مو بيتخفّى.
const H = require('./h.js');
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const SEL = 'button, [role="button"], a, input[type="button"], input[type="submit"]';
/* أزرار أثرها مش بالـDOM بالبيئة المحاكاة — مراجَعة يدوياً (SH-D21 · ١٩ ك١): window.print/open مخرَّسين بـADMIN_INIT · تبويب/فلتر هو الافتراضي أصلاً · تحديث ببيانات فاضية */
const NO_DOM_OK = [
  [/اطبع|طباعة|🖨/, 'window.print مخرَّس بالاختبار'], [/نافذة مستقلة/, 'window.open مخرَّس بالاختبار'],
  [/تحديث التقرير/, 'إعادة تحميل بنفس البيانات'], [/^(كل الشركات|🏠 نظرة عامة|البانر الرئيسي|📊 الإحصائيات)$/, 'التبويب/الفلتر الافتراضي مفعّل أصلاً'], [/صفّر العلامات/, 'العلامات مصفّرة أصلاً بالبيئة النظيفة'],
  [/^(٣ أيام|صارت فاتورة|ما تمّت)$/, 'فلتر على قائمة فاضية بالقاعدة الوهمية']];
const IGNORE_ERR = /favicon|Failed to load resource|\b503\b/i;
/* بعض الملصقات انسحبت من onclick="…">نصّ — منحتفظ بالنصّ الظاهر بس */
const clean = l => { const m = String(l).split(/">|'>/); return m[m.length - 1].replace(/\s+/g, ' ').trim(); };
/* مصدر الصفحة + سكربتاتها المحلية — للتفريق بين زرّ «ينبني ديناميكياً» (نصّه بالمصدر) وملصق «قديم» (ما بيوجد بأيّ مكان) */
function sourceOf(url) {
  let html = ''; try { html = fs.readFileSync(path.join(ROOT, url), 'utf8'); } catch (_) {}
  let all = html; (html.match(/<script[^>]+src="([^"?]+)/g) || []).forEach(m => { const f = m.replace(/.*src="/, ''); if (!/^https?:/.test(f)) { try { all += '\n' + fs.readFileSync(path.join(ROOT, f), 'utf8'); } catch (_) {} } });
  /* والملفّات اللي بتنحمّل كسول (GMTLazyLib.need('…')) — زرّها موجود بس مو بالتحميل الأوّل */
  let lz = ''; try { lz = fs.readFileSync(path.join(ROOT, 'gmt-lazylib.js'), 'utf8'); } catch (_) {}
  new Set([...html.matchAll(/GMTLazyLib\.need\('(\w+)'/g)].map(m => m[1])).forEach(k => { const m = lz.match(new RegExp('\\b' + k + ":\\s*\\{\\s*src:\\s*'([^']+)'")); if (m) try { all += '\n' + fs.readFileSync(path.join(ROOT, m[1]), 'utf8'); } catch (_) {} });
  return all;
}
/* قلب الملصق: أطول مقطع حروف (عربي/لاتيني) ≥٣ بعد شطب الإيموجي والأرقام */
function core(label) { const runs = String(label).replace(/[0-9٠-٩]+/g, ' ').match(/[A-Za-z\u0600-\u06FF]{2,}(?:[ \u00a0][A-Za-z\u0600-\u06FF]{2,})*/g) || []; const best = runs.sort((a, b) => b.length - a.length)[0] || ''; return best.split(/[ \u00a0]/).slice(0, 2).join(' '); }   /* أوّل كلمتين: ممكن بينهم وسم span بالمصدر */
/* النصّ مقسوم بين وسوم (span) ⇒ Playwright hasText ما بيلقاه: مقارنة بلا فراغات */
const presentLoose = (pg, raw) => pg.evaluate(({ sel, l }) => { const w = s => String(s).replace(/\s+/g, ''); return Array.from(document.querySelectorAll(sel)).filter(e => w(e.textContent).includes(w(l))).length; }, { sel: SEL, l: clean(raw) }).catch(() => 0);
/* (SH-D21 · الجولة ٢ → SH-D22 · ٢٠ ك١) خريطة «الوصول» للأزرار المخفيّة/الديناميكية: tests/harness/reach/<المهمّة>.js
     module.exports = { 'inventory.html': { 'نصّ الزرّ': async (pg) => { …يفتح النافذة/التبويب/الوضع اللي بيظهّره… } } }
   قبل ما نبحث عن الزرّ بننفّذ دالّة وصوله (لو موجودة) **داخل نافذة قياس الكتابة**: أيّ POST/PATCH/PUT/DELETE أثناء الوصول = فشل («reach يكتب»).
   فشلها بيتسجّل بـreachFailed (مو فشل اختبار) والأزرار الخطرة ما بتنضغط ولو وصلنا لها. بعد النقر: Escape. */
function loadReach(task) { try { return require('./reach/' + task + '.js'); } catch (_) { return {}; } }
async function run(task, PAGES) {
  const strict = process.env.STRICT_REACH === '1', REACH = loadReach(task);
  const r = { clicked: 0, changed: 0, absent: [], dynamicNotInDom: [], noDomExpected: [], backgroundWrites: [], rpcCalls: [], hiddenContextual: [], reachRun: 0, reachFailed: [], possiblyDead: [], writes: [], errors: [], dangerPresent: 0 };
  for (const [url, groups] of Object.entries(PAGES)) {
    await H.seed();
    const opened = await H.open(url, { init: H.ADMIN_INIT, w: 1366, h: 900, wait: 4000, mobile: false });
    const { browser, pg } = opened;
    try {
      const VP0 = pg.viewportSize();
      pg.on('dialog', d => d.dismiss().catch(() => {}));
      /* الكتابة تُقاس بالطلبات (POST/PATCH/PUT/DELETE على جدول) — مو بلقطة القاعدة (القراءة بتظهّر جداول فاضية ⇒ إنذار كاذب). rpc ⇒ قائمة مراجعة (أغلبها قراءة). */
      let win = null;
      pg.on('request', q => { if (!win || q.method() === 'GET' || !/\/rest\/v1\//.test(q.url())) return; const t = q.url().split('/rest/v1/')[1].split('?')[0]; if (/^gmt_telemetry$/.test(t)) return; (/^rpc\//.test(t) ? win.rpc : win.tables).push(q.method() + ' ' + t); });
      pg.on('pageerror', e => r.errors.push(url + ' :: ' + String(e).slice(0, 160)));
      const loc = label => pg.locator(SEL).filter({ hasText: clean(label) });
      /* كتابات الخلفية (افتراضيات/مجسّات بالتحميل) بتوصل بعد ثواني من فتح الصفحة — منستنزفها أوّلاً وبنسجّلها كمعلومة بدل ما تنتسب لنقرة */
      win = { tables: [], rpc: [] }; await pg.waitForTimeout(7000);
      if (win.tables.length || win.rpc.length) r.backgroundWrites.push(url + ' ⇐ ' + win.tables.concat(win.rpc).join(', ')); win = null;
      const src = sourceOf(url);
      const missing = (grp, raw) => { const c = core(clean(raw)); (c && (src.includes(c) || (c.split(' ')[0].length >= 4 && src.includes(c.split(' ')[0]))) ? r.dynamicNotInDom : r.absent).push(url + ' :: [' + grp + '] ' + clean(raw)); };
      for (const raw of groups.danger) {
        const n = await loc(raw).count().catch(() => 0) || await presentLoose(pg, raw);
        if (n > 0) r.dangerPresent++; else missing('danger', raw);
      }
      for (const raw of groups.safe) {
        const label = clean(raw), l = loc(raw);
        { const cur = pg.viewportSize(); if (VP0 && cur && (cur.width !== VP0.width || cur.height !== VP0.height)) await pg.setViewportSize(VP0).catch(() => {}); }   /* (وصول للجوّال بيغيّر الحجم) رجّعه قبل كلّ زرّ */
        const rr = (REACH[url] || {})[label] || (REACH[url] || {})[raw];
        if (rr) {
          win = { tables: [], rpc: [] };
          try { await rr(pg); r.reachRun++; await pg.waitForTimeout(350); } catch (e) { r.reachFailed.push(url + ' :: ' + label + ' — ' + String(e).slice(0, 90)); }
          if (win.tables.length || win.rpc.length) r.writes.push(url + ' :: [reach] ' + label + ' ⇐ ' + win.tables.concat(win.rpc).join(', '));
          win = null;
        }
        const n = await l.count().catch(() => 0);
        if (!n) { if (await presentLoose(pg, raw)) { r.hiddenContextual.push(url + ' :: ' + label + ' [نصّ بأكثر من وسم]'); } else missing('safe', raw); continue; }
        let target = null;
        for (let i = 0; i < Math.min(n, 6) && !target; i++) { const c = l.nth(i); if (await c.isVisible().catch(() => false) && await c.isEnabled().catch(() => false)) target = c; }
        if (!target) { r.hiddenContextual.push(url + ' :: ' + label); continue; }
        try {
          win = { tables: [], rpc: [] };
          const before = await pg.evaluate(() => ({ n: document.querySelectorAll('body *').length, t: document.body.innerText.length, href: location.href }));
          await target.click({ timeout: 1500, noWaitAfter: true });
          r.clicked++; await pg.waitForTimeout(700);   /* ننتظر الكتابات المتأخّرة (debounce) ⇒ ما تنتسب لنقرة تالية */
          const after = await pg.evaluate(() => ({ n: document.querySelectorAll('body *').length, t: document.body.innerText.length, href: location.href, modals: Array.from(document.querySelectorAll('[data-gmt-modal]')).filter(e => e.getClientRects().length).length }));
          if (after.n !== before.n || after.t !== before.t || after.href !== before.href || after.modals) r.changed++;
          else { const ex = NO_DOM_OK.find(x => x[0].test(label)); (ex ? r.noDomExpected : r.possiblyDead).push(url + ' :: ' + label + (ex ? ' — ' + ex[1] : '')); }
          if (after.href !== before.href && win.tables.length) { r.backgroundWrites.push(url + ' :: ' + label + ' → ' + after.href.replace(/^https?:\/\/[^/]+\//, '') + ' (تحميل صفحة الوجهة) ⇐ ' + win.tables.join(', ')); win.tables = []; }
          if (win.tables.length) r.writes.push(url + ' :: ' + label + ' ⇐ ' + win.tables.join(', ')); if (win.rpc.length) r.rpcCalls.push(url + ' :: ' + label + ' ⇐ ' + win.rpc.join(', ')); win = null;
          await pg.keyboard.press('Escape').catch(() => {});
          if (after.href !== before.href) { await pg.goto(H.BASE + url, { waitUntil: 'domcontentloaded' }).catch(() => {}); win = { tables: [], rpc: [] }; await pg.waitForTimeout(7000); if (win.tables.length || win.rpc.length) r.backgroundWrites.push(url + ' (بعد إعادة التحميل) ⇐ ' + win.tables.concat(win.rpc).join(', ')); win = null; }   /* إعادة التحميل بتكتب إعدادات افتراضية ⇒ ننتظرها قبل النقرة الجاية */
        } catch (e) { r.hiddenContextual.push(url + ' :: ' + label + ' [click: ' + String(e).slice(0, 60) + ']'); }
      }
      r.errors.push(...opened.errs.filter(e => !IGNORE_ERR.test(e)).map(e => url + ' :: ' + e));
    } finally { await browser.close(); }
  }
  console.log(JSON.stringify({ task, ...r }, null, 2));
  const bad = r.errors.length + r.absent.length + r.writes.length + r.possiblyDead.length + (strict ? r.hiddenContextual.length + r.dynamicNotInDom.length : 0);
  if (bad) { console.error('FAIL — errors=' + r.errors.length + ' absent=' + r.absent.length + ' writes=' + r.writes.length + ' possiblyDead=' + r.possiblyDead.length + (strict ? ' hidden=' + r.hiddenContextual.length : '')); process.exitCode = 1; }
  else console.log('ALL PASS (clicked=' + r.clicked + ' changed=' + r.changed + ' · danger present=' + r.dangerPresent + ' · فجوة تغطية: مخفية بسياق=' + r.hiddenContextual.length + ' · كتابات خلفية بالتحميل (معلومة)=' + r.backgroundWrites.length + ' · rpc بالنقر (للمراجعة)=' + r.rpcCalls.length + ' · بلا أثر DOM متوقّع=' + r.noDomExpected.length + ' · ديناميكية خارج الـDOM=' + r.dynamicNotInDom.length + ')');
}
module.exports = { run, clean };
