/* gmt-promo.js: بجلسة ⇒ الدالّة · بلا جلسة أو خطأ ⇒ الطريق القديم */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const code = fs.readFileSync(path.join(__dirname, '../../gmt-promo.js'), 'utf8');
let ok = 0, bad = 0;
const t = (name, c) => { if (c) ok++; else { bad++; console.log('✘ ' + name); } };
const U = 'https://abc.supabase.co/rest/v1/', ID = '11111111-2222-3333-4444-555555555555';

function env(tok, rpc) {
  const calls = [];
  const store = v => ({ getItem: k => v[k] || null });
  const w = {
    Headers, Response,
    sessionStorage: store(tok ? { gmt_adm_sess: tok } : {}), localStorage: store({}),
    fetch: async (url, init) => {
      calls.push({ url, init });
      if (/\/rpc\//.test(url)) return rpc();
      return new Response('direct', { status: 200 });
    },
  };
  w.window = w;
  vm.runInNewContext(code, w);
  return { w, calls };
}
const good = v => () => new Response(JSON.stringify(v), { status: 200 });
const post = (prefer) => ({ method: 'POST', headers: { apikey: 'k', Prefer: prefer }, body: '{"code":"A"}' });

(async () => {
  let e = env('', good(null));
  await e.w.fetch(U + 'gmt_coupons', post('return=minimal'));
  t('بلا جلسة: مباشر', e.calls.length === 1 && !/rpc/.test(e.calls[0].url));

  e = env('x'.repeat(40), good({ id: ID, code: 'A' }));
  let r = await e.w.fetch(U + 'gmt_coupons', post('return=representation'));
  t('إضافة عبر الدالّة', e.calls.length === 1 && /rpc\/gmt_promo_save$/.test(e.calls[0].url));
  t('شكل الردّ', r.status === 201 && (await r.json())[0].code === 'A');
  t('الترويسات', e.calls[0].init.headers.get('x-gmt-session') === 'x'.repeat(40) && e.calls[0].init.headers.get('apikey') === 'k');

  e = env('x'.repeat(40), good(true));
  r = await e.w.fetch(U + 'gmt_offers?id=eq.' + ID, { method: 'DELETE', headers: {} });
  t('حذف', /gmt_promo_delete$/.test(e.calls[0].url) && r.status === 204);

  e = env('x'.repeat(40), good({ id: ID }));
  r = await e.w.fetch(U + 'gmt_offers?id=eq.' + ID, { method: 'PATCH', headers: { Prefer: 'return=minimal,count=exact' }, body: '{"is_active":false}' });
  t('تعديل + العدد', r.status === 204 && r.headers.get('content-range') === '*/1' && JSON.parse(e.calls[0].init.body).p_id === ID);

  e = env('x'.repeat(40), () => new Response('{}', { status: 401 }));
  r = await e.w.fetch(U + 'gmt_coupons', post('return=minimal'));
  t('خطأ الدالّة ⇒ مباشر', e.calls.length === 2 && !/rpc/.test(e.calls[1].url) && await r.text() === 'direct');

  e = env('x'.repeat(40), good(null));
  await e.w.fetch(U + 'gmt_coupons?code=eq.A', { method: 'PATCH', headers: {}, body: '{}' });
  await e.w.fetch(U + 'gmt_coupons?select=*', { headers: {} });
  await e.w.fetch(U + 'products', post(''));
  t('غير المفهوم ⇒ مباشر', e.calls.length === 3 && e.calls.every(c => !/rpc/.test(c.url)));

  console.log(`t_promo: ${ok} نجح · ${bad} فشل`);
  process.exit(bad ? 1 : 0);
})();
