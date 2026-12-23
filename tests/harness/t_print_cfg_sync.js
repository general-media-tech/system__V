// (PRT-F46/F47) إعدادات الطباعة بين جهازين: جهاز جديد ما بيكتب فوق ضبط الطابعة · وقفة الرول بالاستئناف من لوحة المهامّ
const H = require('./h.js'); let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const db = async () => { const r = await H.call('/rest/v1/gmt_settings?key=eq.print_config', undefined, 'GET'); let v = (r[0] || {}).value; if (typeof v === 'string') v = JSON.parse(v); return v; };
const open = () => H.open('labels.html', { init: H.ADMIN_INIT, w: 1200, h: 900, mobile: false, wait: 3500 });
const lib = pg => pg.evaluate(async () => { const L = u => new Promise((o, b) => { const s = document.createElement('script'); s.src = u; s.onload = o; s.onerror = b; document.head.appendChild(s); }); if (!window.GMTPrint) await L('gmt-print.js'); await GMTPrint.sync; await new Promise(r => setTimeout(r, 700)); });
(async () => {
  await H.seed();
  const [A, B] = [await open(), null];
  await lib(A.pg);
  const a = await A.pg.evaluate(async () => { const p = GMTPrint.addPrinter({ model: 'quin-m102', name: 'M102 تبع المحلّ' }); GMTPrint.setDefaultPrinter(p.id); const m = GMTPrint.media()[0].id; GMTPrint.setSettings(p.id, m, { head: 1, headX: 1.5, headY: -0.5 }); await GMTPrint.sync(); return { p: p.id, m }; });
  let v = await db(); ok(v && v.printers.length === 1 && v.profiles[a.p + '|' + a.m].headX === 1.5, 'الجهاز ١: الطابعة وضبط المكان محفوظين بالقاعدة');
  // جهاز جديد فاضي: بيعمل الافتراضية قبل ما يوصل المحفوظ (سباق) وبعدها بيحفظ شي
  const C = await H.open('labels.html', { init: H.ADMIN_INIT, w: 1200, h: 900, mobile: false, wait: 3000 });
  const b = await C.pg.evaluate(async () => { const L = u => new Promise((o, b) => { const s = document.createElement('script'); s.src = u; s.onload = o; s.onerror = b; document.head.appendChild(s); }); localStorage.removeItem('gmt_print_v1'); localStorage.removeItem('gmt_print_v1_sync'); const F = window.fetch; window.fetch = async function (u) { if (/print_config/.test(String(u))) await new Promise(r => setTimeout(r, 900)); return F.apply(this, arguments); }; delete window.GMTPrint; await L('gmt-print.js?t=' + Date.now()); GMTPrint.ensureDefaults(); const m = GMTPrint.addMedia({ name: 'رول الجهاز ٢', w: 44, h: 22 }); await new Promise(r => setTimeout(r, 4500)); const c = GMTPrint.config(); return { n: c.printers.map(x => x.name), def: c.def.printer, prof: Object.keys(c.profiles).length, m: m.id }; });
  v = await db(); ok(v.printers.length === 1 && v.profiles[a.p + '|' + a.m] && v.profiles[a.p + '|' + a.m].headX === 1.5, 'جهاز جديد حفظ رول ⇒ ضبط الطابعة بالقاعدة ضلّ متل ما هو (كان ينمحي) ' + JSON.stringify(v.printers.map(x => x.name)));
  ok(v.media.some(x => x.id === b.m) && v.def.printer === a.p, 'والرول الجديد انضاف، والافتراضية ضلّت طابعة المحلّ');
  ok(b.n.length === 1 && b.def === a.p && b.prof === 1, 'والجهاز الجديد أخد الطابعة وضبطها بلا «Phomemo M110» مكرّرة ' + JSON.stringify(b));
  // حذف من جهاز وتعديل من التاني
  await A.pg.evaluate(async id => { await GMTPrint.pull(); GMTPrint.removeMedia(id); await GMTPrint.sync(); }, b.m);
  await C.pg.evaluate(async x => { GMTPrint.setSettings(x.p, x.m, { dens: 14 }); await GMTPrint.sync(); }, a);
  v = await db(); const pr = v.profiles[a.p + '|' + a.m]; ok(!v.media.some(x => x.id === b.m) && pr.dens === 14 && pr.headX === 1.5, 'المحذوف من جهاز ما بيرجع من التاني، والتعديلين سوا');
  // القراءة فاشلة ⇒ ولا كتابة، وبعد ما يرجع النت بيرتفع لحاله
  const off = await C.pg.evaluate(async x => { const F = window.fetch; let posts = 0; window.fetch = function (u, o) { if (/print_config|gmt_settings/.test(String(u))) { if (o && o.method === 'POST') posts++; return Promise.reject(new Error('offline')); } return F.apply(this, arguments); }; GMTPrint.setSettings(x.p, x.m, { dens: 9 }); const r = await GMTPrint.sync(); window.fetch = F; await GMTPrint.pull(); await GMTPrint.sync(); return { ok: r.ok, posts }; }, a);
  v = await db(); ok(!off.ok && off.posts === 0 && v.profiles[a.p + '|' + a.m].dens === 9, 'النت مقطوع ⇒ ولا كتابة عالعمياني، وبعد ما يرجع بيرتفع التعديل ' + JSON.stringify(off));
  // وقفة كلّ N بالاستئناف من لوحة المهامّ
  const q = await C.pg.evaluate(async () => { const Q = GMTPrint.queue; const seen = []; const j = Q.add({ items: [{ name: 'x', barcode: '6290000000017', qty: 12 }], cfg: { w: 40, h: 20, rollN: 5 } }); const o = Q.run; Q.run = async (id, x) => { seen.push(x.max); return { ok: false, stopped: 'roll', job: Q.get(id) }; }; window.GMTPhomemo = window.GMTPhomemo || { open() {}, printItems() {} }; window.JsBarcode = window.JsBarcode || function () {}; const L = u => new Promise((k, b) => { const s = document.createElement('script'); s.src = u; s.onload = k; s.onerror = b; document.head.appendChild(s); }); if (!GMTPrint.openSettings) await L('gmt-print-ui.js'); GMTPrint.openSettings('tasks'); await new Promise(r => setTimeout(r, 600)); const b = document.querySelector('[data-jid="' + j.id + '"] [data-ja="run"]'); if (b) b.click(); await new Promise(r => setTimeout(r, 700)); Q.run = o; return { b: !!b, seen, roll: /بدّل الرول/.test(document.body.innerText) }; });
  ok(q.b && q.seen[0] === 5 && q.roll, '«كمّل» من لوحة المهامّ بيحترم «وقفة كلّ ٥» وبيقول بدّل الرول ' + JSON.stringify(q));
  const e = A.errs.concat(C.errs).filter(x => !/favicon|ERR_|status of|Failed to load resource/.test(x)); ok(!e.length, 'بلا أخطاء JS ' + e.slice(0, 2));
  await A.browser.close(); await C.browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('✘ ' + e.message); process.exit(1); });
