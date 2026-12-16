// (B2002 · طلب المالك) شريحة الهيرو: صورة موبايل منفصلة (site_settings.hero_mobile_<id>) — موبايل ⇐ صورة الموبايل · كمبيوتر ⇐ صورة الكمبيوتر
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const D = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="40" height="10"><rect width="40" height="10" fill="red"/></svg>');
const M = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"><rect width="10" height="10" fill="blue"/></svg>');
async function run(w, mobile) {
  await H.seed();
  await fetch('http://127.0.0.1:' + (process.env.MOCK_PORT || 8197) + '/rest/v1/hero_slides', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify([{ id: 'hs1', sort_order: 1, is_active: true, title_ar: 'ت', subtitle_ar: 'عنوان', description_ar: 'وصف', image_url: D, bg_color: '#111' }, { id: 'hs2', sort_order: 2, is_active: true, title_ar: 'ت2', subtitle_ar: 'عنوان2', description_ar: 'وصف2', image_url: D, bg_color: '#111' }]) });
  await fetch('http://127.0.0.1:' + (process.env.MOCK_PORT || 8197) + '/rest/v1/site_settings', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify([{ key: 'hero_mobile_hs1', value: M }]) });
  const { browser, pg, errs } = await H.open('site.html', { w, h: 900, wait: 3500, mobile });
  const r = await pg.evaluate(() => [...document.querySelectorAll('.slide')].map(s => { const i = s.querySelector('img.bgimg'); return { src: i ? (i.currentSrc || i.src) : null, src2: !!s.querySelector('source') }; }));
  const real = errs.filter(e => !/Failed to load resource|favicon/.test(e));
  await browser.close(); return { r, real };
}
(async () => {
  const d = await run(1280, false), m = await run(390, true);
  ok(d.r.length === 2, 'شريحتين: ' + d.r.length);
  ok(/red/.test(decodeURIComponent(d.r[0].src || '')), 'كمبيوتر ⇐ صورة الكمبيوتر');
  ok(/blue/.test(decodeURIComponent(m.r[0].src || '')), 'موبايل ⇐ صورة الموبايل');
  ok(!m.r[1].src2 && /red/.test(decodeURIComponent(m.r[1].src || '')), 'شريحة بلا صورة موبايل ⇐ صورة الكمبيوتر حتى على الموبايل');
  ok(!d.real.length && !m.real.length, 'بلا أخطاء جافاسكربت: ' + d.real.concat(m.real).slice(0, 2).join(' | '));
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
