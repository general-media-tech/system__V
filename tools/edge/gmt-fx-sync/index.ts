// gmt-fx-sync — جلب سعر الدولار من SP-Today (ACC-D14 · مواصفة المالك seq 2060 البند ٢–٣ و١٥)
// • بتشغّلها مهمّة مجدولة كلّ نصّ ساعة؛ هي بتقرّر إذا في موعد مستحقّ (gmt_settings.fx_cfg.times بتوقيت دمشق،
//   بلا أيام العطلة) — ولا طلب لـSP-Today خارج الموعد · فتح الصفحات ما بيطلب شي.
// • صفّ واحد لكلّ (يوم، موعد) بـgmt_fx_sync_runs (unique) ⇒ ما في طلبين لنفس الموعد ولا تشغيلين بنفس الوقت ولا تعويض.
// • محاولة وحدة بلا إعادة · أيّ خطأ/رد غريب/رقم غير منطقي ⇒ بيتسجّل والمعتمد بيضلّ متل ما هو.
// • المفتاح من أسرار الخادم (SPTODAY_API_KEY) — ما بينكتب بأيّ سجلّ ولا رد.
// • {test:true} = «اختبار الاتصال» من اللوحة — مرّة وحدة باليوم كحدّ أقصى (موعد 'test').
import { createClient } from 'npm:@supabase/supabase-js@2';

const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info', 'Content-Type': 'application/json' };
const j = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: CORS });

function damascus(d = new Date()) {
  const p = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Damascus', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', weekday: 'short', hour12: false }).formatToParts(d);
  const g = (t: string) => p.find((x) => x.type === t)?.value || '';
  const wd = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(g('weekday'));
  return { day: g('year') + '-' + g('month') + '-' + g('day'), mins: (Number(g('hour')) % 24) * 60 + Number(g('minute')), wd };
}
function pick(o: any, path: string): any {
  if (!path) return undefined;
  return path.split('.').reduce((a: any, k) => (a == null ? undefined : (Array.isArray(a) && /^\d+$/.test(k) ? a[Number(k)] : a[k])), o);
}
const num = (v: any) => { const n = Number(String(v ?? '').replace(/,/g, '').trim()); return isFinite(n) && String(v ?? '').trim() !== '' ? n : NaN; };

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  let body: any = {}; try { body = await req.json(); } catch (_) { /* {} */ }
  const { data: cr } = await sb.from('gmt_settings').select('value').eq('key', 'fx_cfg').maybeSingle();
  let cfg: any = {}; try { cfg = JSON.parse(cr?.value || '{}'); } catch (_) { cfg = {}; }
  const now = damascus();
  let slot = '';
  if (body.test) slot = 'test@' + String(Math.floor(now.mins / 60)).padStart(2, '0') + ':' + String(now.mins % 60).padStart(2, '0');   /* (seq 2083) اختبار فاشل ما بيحجز اختبار اليوم — الواجهة بتحدّ مرّة باليوم */
  else {
    if ((cfg.off_days || [5]).indexOf(now.wd) !== -1) return j({ ok: true, skip: 'off_day' });
    if ((cfg.holidays || []).indexOf(now.day) !== -1) return j({ ok: true, skip: 'holiday' });
    for (const t of (cfg.times || ['12:00', '19:30'])) {
      const [h, m] = String(t).split(':').map(Number); const at = h * 60 + (m || 0);
      if (now.mins >= at && now.mins < at + 30) { slot = String(t); break; }
    }
    if (!slot) return j({ ok: true, skip: 'not_due' });
  }
  // حجز الموعد (ذرّي): لو انحجز قبل ⇒ ولا طلب
  const { data: run, error: e1 } = await sb.from('gmt_fx_sync_runs').insert({ day: now.day, slot }).select('id').maybeSingle();
  if (e1 || !run) return j({ ok: true, skip: 'already_done', slot });
  const fin = (patch: any) => sb.from('gmt_fx_sync_runs').update({ ...patch, finished_at: new Date().toISOString() }).eq('id', run.id);

  const key = Deno.env.get('SPTODAY_API_KEY') || '';
  if (!key) { await fin({ status: 'no_key', message: 'ما في مفتاح SP-Today بأسرار الخادم' }); return j({ ok: false, status: 'no_key' }); }
  const api = cfg.api || {};
  if (!api.url || !(api.path || api.path_sell || api.path_buy || api.path_cities)) { await fin({ status: 'no_config', message: 'رابط الـAPI أو مسار السعر مو مضبوط بالإعدادات' }); return j({ ok: false, status: 'no_config' }); }

  let url = String(api.url); const headers: Record<string, string> = { Accept: 'application/json' };
  if (api.auth === 'query') url += (url.includes('?') ? '&' : '?') + encodeURIComponent(api.name || 'api_key') + '=' + encodeURIComponent(key);
  else if (api.auth === 'bearer') headers.Authorization = 'Bearer ' + key;
  else headers[api.name || 'X-API-Key'] = key;

  let res: Response | null = null, txt = '';
  try {
    const ac = new AbortController(); const to = setTimeout(() => ac.abort(), 15000);
    res = await fetch(url, { headers, signal: ac.signal }); clearTimeout(to);
    txt = await res.text();
  } catch (e) {
    await fin({ status: 'error', message: 'تعذّر الاتصال: ' + String((e as Error)?.name === 'AbortError' ? 'انتهت المهلة' : 'الشبكة') });
    return j({ ok: false, status: 'error' });
  }
  const safe = (s: string) => s.split(key).join('***').slice(0, 300);
  if (!res.ok) {
    const why = res.status === 401 || res.status === 403 ? 'المفتاح مرفوض أو منتهي' : res.status === 429 ? 'تجاوز حدّ الطلبات' : 'رد غير ناجح';
    await fin({ status: 'error', http: res.status, message: why + ' · ' + safe(txt) });
    return j({ ok: false, status: 'error', http: res.status });
  }
  let o: any = null; try { o = JSON.parse(txt); } catch (_) { /* */ }
  if (!o) { await fin({ status: 'invalid', http: res.status, message: 'الرد مو JSON' }); return j({ ok: false, status: 'invalid' }); }
  let buy = num(pick(o, api.path_buy || '')), sell = num(pick(o, api.path_sell || ''));
  const one = num(pick(o, api.path || ''));
  let w = api.use || 'sell', market: string | null = api.market || null;
  /* (seq 2086) «أعلى سعر»: من كلّ المدن، أعلى رقم بين الشراء والمبيع — والسوق = المدينة يلي طلع منها */
  if (w === 'max' && api.path_cities) {
    const cs = pick(o, api.path_cities) || {};
    let best = NaN;
    for (const c of Object.keys(cs)) {
      const b = num(cs[c]?.buy), sl = num(cs[c]?.sell), top = Math.max(isFinite(b) ? b : -1, isFinite(sl) ? sl : -1);
      if (top > 0 && !(top <= best)) { best = top; buy = b; sell = sl; market = c; }
    }
    w = 'max';
  }
  let raw = isFinite(one) ? one : w === 'max' ? Math.max(isFinite(buy) ? buy : -1, isFinite(sell) ? sell : -1) : w === 'buy' ? buy : w === 'mid' && isFinite(buy) && isFinite(sell) ? (buy + sell) / 2 : sell;
  if (!isFinite(raw) || raw <= 0) { await fin({ status: 'invalid', http: res.status, message: 'ما لقيت رقم صحيح بالمسار المحدّد · ' + safe(txt) }); return j({ ok: false, status: 'invalid' }); }
  let fac = 1;
  if (api.divide) { fac = Number(api.divide) || 1; raw = raw / fac; }
  /* (seq 2083) SP-Today بيرجّع بالليرة القديمة (14850) ⇒ الجديدة ÷100 (148.5) — احتياط حتى لو ما انضبط divide · والشراء/المبيع بنفس القسمة */
  if (raw > 1000 && raw / 100 >= 50 && raw / 100 <= 1000) { raw = raw / 100; fac = fac * 100; }
  if (raw < 50 || raw > 1000) { await fin({ status: 'invalid', http: res.status, raw, message: raw > 1000 ? 'الرقم كبير — يبدو بالليرة القديمة، ما انعتمد' : 'رقم غير منطقي، ما انعتمد' }); return j({ ok: false, status: 'invalid', raw }); }
  raw = Math.round(raw * 100) / 100;
  const { data: rid, error: e2 } = await sb.rpc('gmt_fx_propose', { p_raw: raw, p_source: 'sp-today', p_actor: 'SP-Today', p_note: slot.indexOf('test') === 0 ? 'اختبار اتصال' : null, p_buy: isFinite(buy) ? Math.round(buy / fac * 100) / 100 : null, p_sell: isFinite(sell) ? Math.round(sell / fac * 100) / 100 : null, p_market: market });
  if (e2) { await fin({ status: 'error', http: res.status, raw, message: 'تعذّر الحفظ: ' + e2.message }); return j({ ok: false, status: 'error' }); }
  await fin({ status: 'ok', http: res.status, raw, rate_id: rid, message: 'تمام' });
  return j({ ok: true, status: 'ok', raw, slot });
});
