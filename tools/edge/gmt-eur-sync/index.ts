// gmt-eur-sync — سعر السوق اليومي يورو⇒دولار (PUR-F39c · المالك ٢١ ك١: «بدي اياه يتحدّث تلقائياً»)
// • مصدر: البنك المركزي الأوروبي عبر Frankfurter (api.frankfurter.dev) — بلا مفتاح · احتياط: open.er-api.com.
// • بتكتب فقط gmt_settings.eur_usd_market = {rate, date, src, at} — «سعر السوق» للعرض والاقتراح.
//   المعتمَد (gmt_settings.eur_usd_rate) يدوي دايماً وما بتلمسه هالدالّة أبداً.
// • مهمّة مجدولة مرّتين باليوم (cron gmt_eur_sync) · محاولة وحدة · أيّ خطأ/رقم غير منطقي ⇒ ما بتكتب شي والقديم بيضلّ.
// • بلا مدخلات من برّا (مسار ثابت · مفتاح إعداد ثابت) ⇒ آمنة بلا JWT.
import { createClient } from 'npm:@supabase/supabase-js@2';

const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
const H = { 'Content-Type': 'application/json' };
const j = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: H });
const ok = (r: number) => r > 0.5 && r < 3;

async function get(url: string) {
  const ac = new AbortController(); const to = setTimeout(() => ac.abort(), 12000);
  try { const r = await fetch(url, { signal: ac.signal, headers: { Accept: 'application/json' } }); return r.ok ? await r.json() : null; }
  catch (_) { return null; } finally { clearTimeout(to); }
}

Deno.serve(async () => {
  let rate = NaN, date = '', src = '', hist: number[] = [];
  // سلسلة ٢١ يوم من Frankfurter: آخر يوم = السعر، والباقي = خطّ الصعود/النزول بلوحة الرئيسية
  const st = new Date(Date.now() - 21 * 864e5).toISOString().slice(0, 10);
  const a = await get('https://api.frankfurter.dev/v1/' + st + '..?base=EUR&symbols=USD');
  if (a && a.rates) {
    const ks = Object.keys(a.rates).filter((k) => a.rates[k] && ok(Number(a.rates[k].USD))).sort();
    if (ks.length) { const k = ks[ks.length - 1]; rate = Number(a.rates[k].USD); date = k; src = 'البنك المركزي الأوروبي'; hist = ks.map((x) => Number(a.rates[x].USD)).slice(-14); }
  }
  if (!ok(rate)) {
    const b = await get('https://open.er-api.com/v6/latest/EUR');
    if (b && b.rates && ok(Number(b.rates.USD))) { rate = Number(b.rates.USD); date = String(b.time_last_update_utc || '').slice(5, 16); src = 'open.er-api'; }
    // بلا سلسلة: نكمّل على آخر خطّ محفوظ ونضيف الجديد
    const { data } = await sb.from('gmt_settings').select('value').eq('key', 'eur_usd_market').maybeSingle();
    try { const o = JSON.parse(String(data && data.value || '{}')); if (Array.isArray(o.hist)) hist = o.hist.map(Number).filter(ok).slice(-13); } catch (_) { /* لا شي */ }
  }
  if (!ok(rate)) return j({ ok: false, error: 'no_rate' });
  if (!hist.length || hist[hist.length - 1] !== rate) hist.push(rate);
  const value = JSON.stringify({ rate: Math.round(rate * 10000) / 10000, date, src, hist: hist.slice(-14).map((x) => Math.round(x * 10000) / 10000), at: new Date().toISOString() });
  const { error } = await sb.from('gmt_settings').upsert({ key: 'eur_usd_market', value }, { onConflict: 'key' });
  if (error) return j({ ok: false, error: 'save_failed' });
  return j({ ok: true, rate, date, src, points: hist.length });
});
