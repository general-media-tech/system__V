// (SH-D21 · المالك seq 2095 «طلّعها حزم لكلاود العادي») معايرة قوائم «الزرّ يفعل شيء» على الصفحة الحيّة (mock):
// لكلّ زرّ بقوائم SH-D21a…v ⇐ موجود؟ ظاهر عند الفتح؟ محدِّد ثابت (id · onclick · data-*) ⇐ data/btn_calib/<ID>.json
// الخارجي ما عنده متصفّح ⇒ بيكتب الاختبار من هالملفّ بدل التخمين. ما بيكبس ولا زرّ.
// التشغيل: (خوادم الاختبار شغّالة) node tools/btn_calib.js [SH-D21a …]
const fs = require('fs'), path = require('path');
const H = require('../tests/harness/h.js');
const ROOT = path.join(__dirname, '..');
const doc = fs.readFileSync(path.join(ROOT, 'docs/studies/SH-D21.md'), 'utf8').split('\n');
const want = process.argv.slice(2);

const tickets = {}; let cur = null;
for (const l of doc) {
  const h = l.match(/^### (SH-D21[a-z])\s*$/); if (h) { cur = h[1]; tickets[cur] = []; continue; }
  if (/^## /.test(l)) cur = null;
  const m = cur && l.match(/^\s+- `([^`]+\.html)` — (الآمنة|الخطرة) \(\d+\): (.*)$/);
  if (m) tickets[cur].push({ page: m[1], kind: m[2] === 'الآمنة' ? 'safe' : 'danger', items: m[3].trim() === '—' ? [] : m[3].split(' ؛ ').map(s => s.trim()).filter(Boolean) });
}

const EMO = /[\u{1F000}-\u{1FAFF}\u2190-\u21FF\u2300-\u23FF\u2460-\u27BF\u2900-\u297F\u2B00-\u2BFF\uFE0F\u200d\u2713\u2714\u2717\u2718]/gu;
const norm = s => String(s || '').replace(EMO, '').replace(/\s+/g, ' ').trim();

(async () => {
  await H.seed();
  const ids = Object.keys(tickets).filter(k => !want.length || want.includes(k));
  const pages = {}; ids.forEach(k => tickets[k].forEach(g => { (pages[g.page] = pages[g.page] || new Set()); g.items.forEach(t => pages[g.page].add(t)); }));
  const found = {};
  for (const pg of Object.keys(pages)) {
    const { browser, pg: page } = await H.open(pg, { init: H.ADMIN_INIT, w: 1366, h: 900, wait: 4500 });
    const texts = [...pages[pg]].map(t => ({ raw: t, n: norm(t) }));
    const res = await page.evaluate(({ texts }) => {
      const EMO = /[\u{1F000}-\u{1FAFF}\u2190-\u21FF\u2300-\u23FF\u2460-\u27BF\u2900-\u297F\u2B00-\u2BFF\uFE0F\u200d\u2713\u2714\u2717\u2718]/gu;
      const norm = s => String(s || '').replace(EMO, '').replace(/\s+/g, ' ').trim();
      const els = [...document.querySelectorAll('button, [role=button], a, [onclick], input[type=button], input[type=submit], summary, label[for]')];
      const vis = e => { const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && !e.closest('[hidden]'); };
      const txt = e => norm(e.innerText || e.value || e.getAttribute('aria-label') || e.getAttribute('title') || '');
      const sel = e => {
        if (e.id) return '#' + e.id;
        const oc = e.getAttribute('onclick'); if (oc && oc.length < 90) return '[onclick="' + oc.replace(/"/g, '\\"') + '"]';
        for (const a of e.getAttributeNames()) if (/^data-/.test(a) && !/^data-(hint|admin|tip|gmt-ei)$/.test(a)) { const v = e.getAttribute(a); return '[' + a + (v && v.length < 40 ? '="' + v.replace(/"/g, '\\"') + '"' : '') + ']'; }
        return null;
      };
      return texts.map(({ raw, n }) => {
        if (!n || n.length < 2 || /[(){}=+]|\?\s*'|'\s*:/.test(raw)) return { raw, status: 'code' };   // شظيّة كود من الاستخراج الساكن
        const m = els.filter(e => { const t = txt(e); return t === n || (n.length >= 4 && t.indexOf(n) >= 0 && t.length <= n.length + 30); });
        if (!m.length) return { raw, status: 'absent' };
        const v = m.filter(vis);
        const pick = v[0] || m[0];
        return { raw, status: v.length ? 'visible' : 'hidden', count: m.length, selector: sel(pick), tag: pick.tagName.toLowerCase(),
          inside: (() => { const c = pick.closest('[data-gmt-modal],[role=dialog],.modal,[id$="Modal"],[id$="-modal"],[data-tab],[id^="tab-"],section[id],div[id]'); return c ? (c.id ? '#' + c.id : c.tagName.toLowerCase()) : null; })() };
      });
    }, { texts });
    res.forEach(r => { found[pg + '\u0000' + r.raw] = r; });
    await browser.close();
    const c = res.reduce((m, r) => (m[r.status] = (m[r.status] || 0) + 1, m), {});
    console.log(pg, JSON.stringify(c));
  }
  fs.mkdirSync(path.join(ROOT, 'data/btn_calib'), { recursive: true });
  const sum = {};
  for (const k of ids) {
    const out = { id: k, at: new Date().toISOString().slice(0, 10), note: 'معايرة الجلسة A بمتصفّح حقيقي على mock — visible=ظاهر عند الفتح · hidden=موجود بس مخفي (افتح تبويبه/نافذته أوّلاً) · absent=مو موجود عند الفتح (بيطلع بعد بيانات/حالة — «ما انوصل» مسموح) · code=شظيّة كود من الاستخراج (تجاهلها)', groups: [] };
    for (const g of tickets[k]) out.groups.push({ page: g.page, kind: g.kind, buttons: g.items.map(t => found[g.page + '\u0000' + t] || { raw: t, status: 'absent' }) });
    fs.writeFileSync(path.join(ROOT, 'data/btn_calib', k + '.json'), JSON.stringify(out, null, 1));
    const c = {}; out.groups.forEach(g => g.buttons.forEach(b => { c[b.status] = (c[b.status] || 0) + 1; })); sum[k] = c;
  }
  console.log(JSON.stringify(sum));
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
