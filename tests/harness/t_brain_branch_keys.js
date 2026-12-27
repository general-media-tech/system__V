// (BRAIN-F24 · seq 2546) مفتاح ذكاء لكلّ نقطة بيع بدالّة gmt-brain-chat — بلا شبكة وبمفاتيح وهميّة (Node 22.18+ بيستورد .ts).
// مفتاح النقطة أوّلاً ⇒ خلص حدّه ⇒ المشتركة ⇒ ولا نقطة بتاخد من مفتاح نقطة تانية ⇒ والمشتركة ما بتتبدّل على 429 (BRAIN-F34).
const fs = require('fs'), os = require('os'), path = require('path'), { pathToFileURL } = require('url');
const SRC = path.join(__dirname, '../../tools/edge/gmt-brain-chat/index.ts');
let bad = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) bad++; };
let ENV = {}, handler = null, used = [], status = {}, ip = 0, inst = 0;
globalThis.Deno = { env: { get: (k) => ENV[k] }, serve: (h) => { handler = h; } };
globalThis.fetch = async (url, init) => {
  const k = init.headers['x-goog-api-key'] || init.headers['x-api-key'] || (init.headers.authorization || '').replace('Bearer ', '');
  used.push(k);
  const st = status[k] || 200;
  if (st !== 200) return new Response('{}', { status: st });
  return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: 'تمام' }] } }] }), { status: 200 });
};
const base = { GEMINI_MODELS: 'm-lite', GEMINI_API_KEY: 'sh1', GEMINI_API_KEY_2: 'sh2', GEMINI_API_KEY_BR_DARAA: 'daraa', GEMINI_API_KEY_BR_HALEB: 'haleb' };
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'brkeys-'));
async function fresh(env) { ENV = env; status = {}; const f = path.join(TMP, 'fn' + (++inst) + '.ts'); fs.copyFileSync(SRC, f); await import(pathToFileURL(f).href); }   // نسخة نظيفة (بلا تبريد)
async function ask(branch) {
  used = [];
  const res = await handler(new Request('http://fn.local/', { method: 'POST', headers: { origin: 'https://general-media-tech.github.io', 'x-forwarded-for': '10.0.0.' + (++ip) }, body: JSON.stringify({ question: 'سؤال', branch }) }));
  return { status: res.status, keys: used.join(',') };
}
(async () => {
  let r;
  await fresh(base);
  r = await ask('daraa'); ok(r.status === 200 && r.keys === 'daraa', 'مفتاح النقطة أوّلاً: ' + r.keys);
  r = await ask('haleb'); ok(r.keys === 'haleb', 'كلّ نقطة بمفتاحها: ' + r.keys);
  r = await ask('damas'); ok(r.keys === 'sh1', 'نقطة بلا مفتاح ⇒ المشتركة: ' + r.keys);
  r = await ask(''); ok(r.keys === 'sh1', 'بلا فرع ⇒ المشتركة: ' + r.keys);
  status = { daraa: 429 };
  r = await ask('daraa'); ok(r.status === 200 && r.keys === 'daraa,sh1', 'خلص حدّ النقطة ⇒ المشتركة: ' + r.keys);
  r = await ask('daraa'); ok(r.status === 200 && r.keys === 'sh1', 'وهي مبرّدة ما منرجع نضربها: ' + r.keys);
  r = await ask('haleb'); ok(r.keys === 'haleb', 'النقطة التانية ما تأثّرت: ' + r.keys);
  await fresh(base); status = { daraa: 429, sh1: 429 };
  r = await ask('daraa'); ok(r.status === 429 && r.keys === 'daraa,sh1', 'المشتركة 429 ⇒ وقّف (بلا sh2 ولا مفتاح حلب): ' + r.keys);
  r = await ask('daraa'); ok(r.status === 429 && r.keys === '', 'الاتنين مبرّدين ⇒ بلا نداء: ' + r.status);
  await fresh(base); status = { daraa: 401 };
  r = await ask('daraa'); ok(r.status === 200 && r.keys === 'daraa,sh1', 'مفتاح النقطة مرفوض ⇒ المشتركة: ' + r.keys);
  await fresh(base); status = { sh1: 401 };
  r = await ask(''); ok(r.status === 200 && r.keys === 'sh1,sh2', 'المشتركة المرفوض ⇒ اللي بعده: ' + r.keys);
  await fresh({ GEMINI_MODELS: 'm-lite', GEMINI_API_KEY_BR_DARAA: 'daraa', GEMINI_API_KEY_BR_HALEB: 'haleb' }); status = { daraa: 429 };
  r = await ask('daraa'); ok(r.status === 429 && r.keys === 'daraa', 'بلا مشتركة ⇒ ما بياخد من مفتاح حلب: ' + r.keys);
  r = await ask('damas'); ok(r.keys === '', 'نقطة بلا مفتاح ولا مشتركة ⇒ ولا مفتاح نقطة: «' + r.keys + '»');
  fs.rmSync(TMP, { recursive: true, force: true });
  console.log(bad ? `FAIL ${bad} / ${n}` : `ALL PASS (${n})`); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(String(e).slice(0, 500)); process.exit(2); });
