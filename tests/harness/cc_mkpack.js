// (٢١ ك١) يبني حزمة خارجية من مركز القيادة آلياً بنفس كود زرّ «نزّل ZIP» (CCX.buildPkg+zipPkg) — NO=0066 TOOL=INV IDS=INV-F39a,INV-F39b node tests/harness/cc_mkpack.js ⇒ out/<id>.zip + رسالة البداية (بحاجة خادم 8765 وmock 8197)
const H = require('./h.js'); const fs = require('fs');
(async () => {
  const ids = (process.env.IDS || '').split(','), code = process.env.TOOL, no = process.env.NO || '';
  const { browser, pg } = await H.open('مركز_القيادة.html', { w: 1200, h: 900, wait: 4500, init: H.ADMIN_INIT });
  const out = await pg.evaluate(async ([ids, code, no]) => {
    try {
      const t = CCH.D.tools.find(x => x.code === code);
      await CCX.wsData(code).catch(() => {});
      const pk = CCX.buildPkg({ scope: 'plan', key: 'P-' + code, title: t.name, ids, t, arm: null });
      if (no) pk.id = pk.id.replace(/PKG-\d+/, 'PKG-' + no);
      const F = await CCX.freshness(pk);
      const z = await CCX.zipPkg(pk, F);
      const buf = new Uint8Array(await z.blob.arrayBuffer()); let s = ''; for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000));
      const T = CCX.texts(pk); return { ok: true, id: pk.id, initial: T.initial, mode: T.mode, why: T.why, b64: btoa(s), items: pk.ids || ids, allowed: pk.allowed, reference: pk.reference, fresh: F.ok, stale: F.stale, missing: F.missing, liveVersion: F.liveVersion, size: buf.length };
    } catch (e) { return { ok: false, err: String(e && e.stack || e).slice(0, 400) }; }
  }, [ids, code, no]);
  if (!out.ok) { console.log('ERR', out.err); process.exit(1); }
  const name = process.env.OUT || ('/home/user/system__v/out/' + out.id + '.zip');
  fs.writeFileSync(name, Buffer.from(out.b64, 'base64'));
  fs.writeFileSync('/home/user/system__v/out/رسالة_البداية_' + out.id + '.md', '# رسالة البداية للمنفّذ (' + out.mode + ')\n\n' + out.why + '\n\n---\n\n' + out.initial + '\n');
  console.log(JSON.stringify({ id: out.id, size: out.size, fresh: out.fresh, stale: out.stale, missing: out.missing, allowed: out.allowed, reference: (out.reference || []).length, file: name }));
  await browser.close();
})();
