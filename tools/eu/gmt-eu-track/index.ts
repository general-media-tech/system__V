/* gmt-eu-track — تتبّع شحنات أوروبا (DHL · Hermes) تلقائياً عبر 17TRACK API الرسمي (PUR-F24 م٢ · المالك seq B1481/B1483/B1484)
   «ما بدي يفتح لي صفحة شركة، بدي هو لحاله كل خمس دقائق يحدث من مواقعهم متل الاوردرات تماما».
   المفتاح: سرّ الدالّة TRACK17_KEY (يحطّه المالك من لوحة Supabase — ما بيمرق بالمحادثة ولا بالمستودع).
   قراءة فقط، بلا تخزين — الكتابة بالقاعدة على gmt_eu_sweep (SQL · كلّ ٥ دقايق).
   المدخل: { nums: ["53338169402024", …] }  (حتى ٤٠)
   المخرج: { ok, out: [{ n, ok, found, code, sub, level, status, event, place, event_at, carrier }] }
   level: 0 ما في معلومات · 1 الشركة استلمت البيانات · 2 بالطريق · 3 جاهزة بنقطة الاستلام/طالعة للتوصيل · 4 انسلّمت · -1 مشكلة */
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
const API = 'https://api.17track.net/track/v2.2/';

export const AR: Record<string, [number, string]> = {
  NotFound: [0, 'لسّا ما في معلومات عند شركة الشحن'],
  InfoReceived: [1, 'الشركة استلمت بيانات الشحنة — لسّا ما استلمت الطرد'],
  InTransit: [2, 'بالطريق'],
  Expired: [2, 'التتبّع طوّل بلا تحديث'],
  AvailableForPickup: [3, 'جاهزة بنقطة الاستلام'],
  OutForDelivery: [3, 'طالعة للتوصيل اليوم'],
  Delivered: [4, 'انسلّمت'],
  DeliveryFailure: [-1, 'فشل التسليم'],
  Exception: [-1, 'مشكلة بالشحنة'],
};

async function call(key: string, path: string, body: unknown) {
  const r = await fetch(API + path, { method: 'POST', headers: { '17token': key, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const t = await r.text();
  let d: any = null; try { d = JSON.parse(t); } catch (_) { /* */ }
  if (!r.ok || !d) throw new Error('17track ' + path + ' http ' + r.status);
  if (d.code !== 0) throw new Error('17track ' + path + ' code ' + d.code);
  return d.data || {};
}

export function mapInfo(n: string, a: any) {
  const ti = a && a.track_info || {};
  const code = String(ti.latest_status && ti.latest_status.status || 'NotFound');
  const sub = String(ti.latest_status && ti.latest_status.sub_status || '');
  const ev = ti.latest_event || null;
  const m = AR[code] || [0, code];
  return {
    n, ok: true, found: code !== 'NotFound', code, sub, level: m[0], status: m[1],
    event: ev ? String(ev.description || '').slice(0, 300) : '', place: ev ? String(ev.location || '').slice(0, 120) : '',
    event_at: ev ? String(ev.time_utc || ev.time_iso || '') : '', carrier: a && a.carrier || null,
  };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  const J = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...CORS, 'Content-Type': 'application/json' } });
  const key = Deno.env.get('TRACK17_KEY') || '';
  if (!key) return J({ ok: false, error: 'no_key' });
  let nums: string[] = [];
  try { const b = await req.json(); nums = (b && b.nums || []).map((x: unknown) => String(x || '').replace(/\s+/g, '')).filter((x: string) => /^[A-Za-z0-9]{8,40}$/.test(x)); } catch (_) { return J({ ok: false, error: 'bad_json' }, 400); }
  nums = [...new Set(nums)].slice(0, 40);
  if (!nums.length) return J({ ok: true, out: [] });
  try {
    const d = await call(key, 'gettrackinfo', nums.map((number) => ({ number })));
    const out: any[] = (d.accepted || []).map((a: any) => mapInfo(String(a.number), a));
    const miss = (d.rejected || []).map((r: any) => String(r.number)).filter(Boolean);
    if (miss.length) {
      /* أوّل مرّة: نسجّل الرقم عند 17TRACK (الناقل بيتعرّف لحاله) — المعلومات بتوصل بالدورة الجاية */
      let reg: any = {}; try { reg = await call(key, 'register', miss.map((number: string) => ({ number }))); } catch (e) { reg = { err: String(e) }; }
      const bad = new Set((reg.rejected || []).filter((r: any) => !/-18019901/.test(String(r.error && r.error.code))).map((r: any) => String(r.number)));
      miss.forEach((n: string) => out.push(bad.has(n) ? { n, ok: false, error: 'rejected' } : { n, ok: true, found: false, code: 'Registered', level: 0, status: 'انضاف للتتبّع — المعلومات بتوصل خلال دقايق' }));
    }
    return J({ ok: true, out });
  } catch (e) {
    return J({ ok: false, error: String(e && (e as Error).message || e).slice(0, 180) });
  }
});
