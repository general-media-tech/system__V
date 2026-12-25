// (CRIT-D10 · المالك seq 2719 «فحص شامل لكل أزرار النظام») بيكبس فعلياً كلّ زرّ ظاهر بالصفحة، وكلّ زرّ جوّا النوافذ اللي بتنفتح، على القاعدة الوهمية.
//   node crawl_buttons.js صفحة.html [admin|staff] [390|1366] [ثواني]   ⇒ JSON بـCRAWL_OUT وملخّص
// بيسجّل: خطأ JS · نافذة متصفّح · نصّ مكسور (undefined/NaN/[object) · رسالة «تعذّر/خطأ» · زرّ بلا أيّ أثر. ما بيكبس: خروج · طباعة/نوافذ برّا (بتنسجّل وما بتنفتح)
const H = require('./h.js'), fs = require('fs'), path = require('path');
const [page, role = 'admin', W = '390', SEC = '170'] = process.argv.slice(2), w = +W, OUT = process.env.CRAWL_OUT || '/tmp/gmt-out';
const SKIPB = /تسجيل الخروج|^خروج|سجّل خروج|اخرج/;
const INIT = (role === 'admin' ? H.ADMIN_INIT : H.STAFF_INIT) + `;window.print=function(){(window.__fx=window.__fx||[]).push('print')};window.open=function(u){(window.__fx=window.__fx||[]).push('open '+u);return {closed:false,close(){},focus(){},print(){},addEventListener(){},location:{},document:{write(){},close(){},open(){},body:{},head:{appendChild(){}},createElement(){return document.createElement('div')}}}};`;
/* مفتاح ثابت لكلّ زرّ + علامة عليه */
const LIST = scope => `(() => { const vis = e => { if (!e.getClientRects().length || e.disabled) return false; const s = getComputedStyle(e); return s.visibility !== 'hidden' && s.pointerEvents !== 'none' && +s.opacity > 0.05; };
  const ovs = [...document.querySelectorAll('body *')].filter(e => { const s = getComputedStyle(e); return s.position === 'fixed' && e.getClientRects().length && e.getBoundingClientRect().width > innerWidth * .55 && e.getBoundingClientRect().height > innerHeight * .4 && s.visibility !== 'hidden' && s.pointerEvents !== 'none' && +s.opacity > .1; }); const top = ovs.sort((a, b) => (+getComputedStyle(a).zIndex || 0) - (+getComputedStyle(b).zIndex || 0)).pop() || null;
  const root = ${scope === 'top' ? 'top' : 'document'}; if (!root) return { top: false, L: [] }; const seen = {}, L = [];
  root.querySelectorAll('button,[role=button],[role=tab],[onclick],summary').forEach(e => { if (!vis(e) || e.closest('#gmt-mic')) return; const t = (e.innerText || e.getAttribute('aria-label') || e.title || '').replace(/\\s+/g, ' ').trim().slice(0, 50), g = (e.id ? '#' + e.id : '') + '|' + (e.getAttribute('onclick') || '').replace(/['"][^'"]{6,}['"]|\\d+/g, '·').slice(0, 60) + '|' + [...e.attributes].filter(a => /^data-/.test(a.name)).map(a => a.name).join(',') + '|' + (e.id ? '' : t.replace(/\\d+/g, '·')); seen[g] = (seen[g] || 0) + 1; if (seen[g] > 1 && !e.id && L.filter(x => x.g === g).length >= 1) return; const k = 'cb' + L.length; e.setAttribute('data-crawl', k); L.push({ k, g, t }); });
  return { top: !!top, topId: top ? (top.id || top.className || 'x').toString().slice(0, 40) : '', L }; })()`;
(async () => {
  if (process.env.SEED !== '0') await H.seed(); const T0 = Date.now(), left = () => +SEC * 1000 - (Date.now() - T0), R = { page, role, w, clicked: 0, js: [], dialog: [], broken: [], msg: [], dead: [], skipped: 0, timeout: false }, done = new Set();
  let o, pg, nav = false, errAt = 0;
  const boot = async () => { if (o) await o.browser.close().catch(() => {}); o = await H.open(page, { init: INIT, w, h: w < 700 ? 844 : 860, mobile: w < 700, wait: 3500 }); pg = o.pg; errAt = o.errs.length; pg.on('dialog', async d => { R.dialog.push([cur, d.type() + ': ' + d.message().slice(0, 90)]); await d.dismiss().catch(() => {}); }); pg.on('framenavigated', f => { if (f === pg.mainFrame()) nav = true; }); pg.on('filechooser', () => { fx.file = 1; }); nav = false; await pg.evaluate(() => { window.__mut = 0; new MutationObserver(m => window.__mut += m.length).observe(document, { childList: true, subtree: true, attributes: true, characterData: true, attributeFilter: ['class', 'style', 'hidden', 'aria-pressed', 'aria-expanded', 'open', 'value'] }); }); };
  let cur = '', fx = {};
  const state = () => pg.evaluate(() => ({ m: window.__mut, fx: (window.__fx || []).length, n: performance.getEntriesByType('resource').length, f: document.activeElement && document.activeElement.id, y: scrollY })).catch(() => null);
  const press = async (b, trail) => {
    cur = trail + ' › ' + (b.t || b.g); fx = {}; const s0 = await state(); if (!s0) return 'nav'; nav = false; R.clicked++;
    const hit = await pg.locator('[data-crawl="' + b.k + '"]').first().click({ timeout: 1500, noWaitAfter: true }).then(() => true, () => false); if (!hit) { const ok2 = await pg.evaluate(k => { const e = document.querySelector('[data-crawl="' + k + '"]'); if (!e) return false; e.click(); return true; }, b.k).catch(() => false); if (!ok2) { R.skipped++; R.clicked--; return 'gone'; } fx.cover = 1; }
    await pg.waitForTimeout(420); if (nav) { nav = false; return 'nav'; }
    const es = o.errs.slice(errAt); errAt = o.errs.length; es.filter(e => !/Failed to load|status of|ERR_|favicon|net::|manifest/.test(e)).forEach(e => R.js.push([cur, e.slice(0, 170)]));
    const s1 = await state(); if (!s1) return 'nav'; const x = await pg.evaluate(() => { const t = document.body.innerText; return { br: (t.match(/[^\n]{0,30}(?:\bundefined\b|\bNaN\b|\[object )[^\n]{0,30}/) || [''])[0], ms: [...document.querySelectorAll('#toast,.toast,[class*=toast],[role=alert],[role=status]')].filter(e => e.getClientRects().length).map(e => e.innerText).join(' ').match(/[^\n]{0,20}(?:تعذّر|تعذر|خطأ|فشل|error)[^\n]{0,70}/i) }; }).catch(() => ({}));
    if (x.br && !R.broken.some(z => z[1] === x.br)) R.broken.push([cur, x.br]); if (x.ms) R.msg.push([cur, x.ms[0]]);
    if (s1.m === s0.m && s1.fx === s0.fx && s1.n === s0.n && s1.f === s0.f && Math.abs(s1.y - s0.y) < 3 && !fx.file) R.dead.push(cur + ' ⟨' + b.g.slice(0, 90) + '⟩'); return 'ok';
  };
  const closeTop = async () => { for (let i = 0; i < 4; i++) { const t = await pg.evaluate(LIST('top')).catch(() => null); if (!t || !t.top) return true; await pg.keyboard.press('Escape'); await pg.waitForTimeout(260); const u = await pg.evaluate(LIST('top')).catch(() => null); if (u && u.top && u.topId === t.topId) { const c = u.L.find(b => /^(✕|×|إغلاق|إلغاء|سكّر|رجوع|تم|لا|مو هلّق)/.test(b.t) || /close|cancel|modal-x/i.test(b.g)); if (!c) return false; await pg.evaluate(k => { const e = document.querySelector('[data-crawl="' + k + '"]'); e && e.click(); }, c.k).catch(() => {}); await pg.waitForTimeout(260); } } return !((await pg.evaluate(LIST('top')).catch(() => ({ top: true }))).top); };
  await boot(); await closeTop(); const base = await pg.evaluate(LIST('doc')); R.found = base.L.length;
  const walk = async (path0, trail, depth) => {   // path0: مفاتيح الضغط للوصول لهالمستوى
    for (;;) {
      if (left() < 8000) { R.timeout = true; return; }
      const cl = await pg.evaluate(LIST(depth ? 'top' : 'doc')).catch(() => null); if (!cl) return; if (depth && !cl.top) return;
      const b = cl.L.find(x => !done.has((depth ? cl.topId : '') + x.g) && !SKIPB.test(x.t)); if (!b) return; done.add((depth ? cl.topId : '') + b.g);
      const r = await press(b, trail); if (r === 'nav') { await boot(); await closeTop(); if (depth) return; continue; }
      const t = await pg.evaluate(LIST('top')).catch(() => null);
      if (t && t.top && (!depth || t.topId !== cl.topId)) { if (depth < 3) await walk(path0.concat(b), trail + ' › ' + (b.t || b.g).slice(0, 26), depth + 1); if (R.timeout) return; if (!depth) { if (!(await closeTop())) { await boot(); await closeTop(); } } else { const z = await pg.evaluate(LIST('top')).catch(() => null); if (z && z.top && z.topId !== cl.topId) { await pg.keyboard.press('Escape'); await pg.waitForTimeout(250); } } }
    }
  };
  await walk([], page.replace('.html', ''), 0); await o.browser.close().catch(() => {}); R.sec = Math.round((Date.now() - T0) / 1000);
  fs.mkdirSync(OUT, { recursive: true }); fs.writeFileSync(path.join(OUT, page + '_' + role + '_' + w + '.json'), JSON.stringify(R, null, 1));
  console.log(`${page} ${role} ${w}: كبس ${R.clicked} · JS ${R.js.length} · متصفّح ${R.dialog.length} · نصّ مكسور ${R.broken.length} · رسائل ${R.msg.length} · بلا أثر ${R.dead.length}${R.timeout ? ' · خلص الوقت' : ''} · ${R.sec}ث`);
})().catch(e => { console.error(page, String(e).slice(0, 300)); process.exit(2); });
