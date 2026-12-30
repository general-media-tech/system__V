/* gmt-eu-track — تتبّع شحنات أوروبا (DHL · Hermes) تلقائياً عبر 17TRACK API الرسمي (PUR-F24 م٢ · المالك seq B1481/B1483/B1484)
   «ما بدي يفتح لي صفحة شركة، بدي هو لحاله كل خمس دقائق يحدث من مواقعهم متل الاوردرات تماما».
   المفاتيح (أسرار الدالّة — يحطّها المالك من لوحة Supabase، ما بتمرق بالمحادثة ولا بالمستودع):
     PKGE_KEY (B1503/B1504 — pkge.net · Hermes Germany + غيرها · ٥٠ طرد/شهر مجاناً) ⇐ الأوّل لكلّ الأرقام
     DHL_KEY  (B1504 — باب DHL الرسمي · ٢٥٠ طلب/يوم) ⇐ لأرقام DHL إذا موجود (الكنس بيبعت رقم DHL وحد بالدورة بالأكتر)
     TRACK17_KEY / SHIP24_KEY ⇐ بدائل قديمة (17TRACK بدّو إيميل شركة · Ship24 المجاني ١٠ بالشهر)
   قراءة فقط، بلا تخزين — الكتابة بالقاعدة على gmt_eu_sweep (SQL · كلّ ٥ دقايق).
   المدخل: { nums: ["53338169402024", …], carriers?: { "53338169402024": "hermes", … } }  (حتى ٤٠)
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

/* (seq B1495) 17TRACK بيطلب إيميل شركة ⇐ بديل: Ship24 (مفتاح SHIP24_KEY · بيغطّي Hermes + DHL) — نفس شكل الردّ */
export const S24: Record<string, string> = { pending: 'NotFound', info_received: 'InfoReceived', in_transit: 'InTransit', out_for_delivery: 'OutForDelivery',
  available_for_pickup: 'AvailableForPickup', delivered: 'Delivered', failed_attempt: 'DeliveryFailure', exception: 'Exception' };
export function mapShip24(n: string, d: any) {
  const t = d && d.data && d.data.trackings && d.data.trackings[0] || {};
  const ms = String(t.shipment && t.shipment.statusMilestone || 'pending');
  const ev = (t.events || [])[0] || null;
  return mapInfo(n, { carrier: ev && ev.courierCode || null, track_info: { latest_status: { status: S24[ms] || 'NotFound', sub_status: String(t.shipment && t.shipment.statusCode || '') },
    latest_event: ev ? { description: ev.status, location: ev.location, time_utc: ev.occurrenceDatetime || ev.datetime } : null } });
}
async function viaShip24(key: string, nums: string[]) {
  const out: any[] = [];
  for (const n of nums) {
    try {
      const r = await fetch('https://api.ship24.com/public/v1/trackers/track', { method: 'POST', headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json; charset=utf-8' }, body: JSON.stringify({ trackingNumber: n }) });
      const d = await r.json().catch(() => null);
      out.push(r.ok && d ? mapShip24(n, d) : { n, ok: false, error: 'ship24 http ' + r.status });
    } catch (e) { out.push({ n, ok: false, error: String(e).slice(0, 120) }); }
  }
  return out;
}

/* (seq B1503/B1504) pkge.net — X-Api-Key · الرقم بينضاف مرّة (عدّاد الخطّة) وبعدين قراءة + طلب تحديث بالطابور */
/* (seq B1508) الحالة العامّة عند المجمّعات أحياناً «بالطريق» والطرد فعلياً بنقطة الاستلام ⇐ نصحّحها من نصّ الحدث الألماني */
export function refineDe(code: string, txt: string) {
  if (!['InTransit', 'InfoReceived', 'NotFound', 'Expired'].includes(code) || !txt) return code;
  if (/nicht zugestellt|konnte nicht|zurück an|Rücksendung/i.test(txt)) return code;
  /* (seq 2032) «ins Zustellfahrzeug geladen… wird voraussichtlich heute … zugestellt» = لسّا طالعة للتوصيل مو انسلّمت */
  if (/Zustellfahrzeug|wird (voraussichtlich |heute )|voraussichtlich .*zugestellt|wird .*zugestellt|out for delivery/i.test(txt)) return 'OutForDelivery';
  if (/zugestellt|ausgeliefert|wurde übergeben|delivered/i.test(txt)) return 'Delivered';
  if (/zur Abholung bereit|abholbereit|liegt im .*(PaketShop|Paketshop|Filiale)|in (die )?Packstation|ready for pickup/i.test(txt)) return 'AvailableForPickup';
  if (/in Zustellung|heute zugestellt|wird heute|Zustellfahrzeug|out for delivery/i.test(txt)) return 'OutForDelivery';
  return code;
}
const PK = 'https://api.pkge.net/v1';
export const PKS: Record<number, string> = { 0: 'NotFound', 1: 'NotFound', 2: 'NotFound', 8: 'InfoReceived', 3: 'InTransit', 4: 'AvailableForPickup', 5: 'Delivered', 6: 'DeliveryFailure', 7: 'Exception', 9: 'Expired' };
export function mapPkge(n: string, p: any) {
  const cps = (p && p.checkpoints || []).slice().sort((a: any, b: any) => String(b.date || '').localeCompare(String(a.date || '')));
  const ev = cps[0] || null;
  const c0 = refineDe(PKS[Number(p && p.status)] || 'NotFound', String(ev && ev.title || p && p.last_status || ''));
  return mapInfo(n, { carrier: p && p.courier_id || null, track_info: { latest_status: { status: c0, sub_status: String(p && p.last_status || '').slice(0, 120) },
    latest_event: ev ? { description: ev.title, location: ev.location, time_utc: ev.date } : (p && p.last_status ? { description: p.last_status, location: '', time_utc: p.last_status_date || '' } : null) } });
}
async function pk(key: string, method: string, path: string) {
  const r = await fetch(PK + path, { method, headers: { 'X-Api-Key': key, Accept: 'application/json' } });
  const d = await r.json().catch(() => null);
  return { st: r.status, d };
}
async function viaPkge(key: string, nums: string[], carriers: Record<string, string>, zips: Record<string, string> = {}) {
  const out: any[] = []; let courierList: any[] | undefined; const cidOf: Record<string, number | null> = {};
  for (const n of nums) {
    try {
      const g = await pk(key, 'GET', '/packages?trackNumber=' + encodeURIComponent(n));
      if (g.st === 200 && g.d && g.d.payload) {
        const p = g.d.payload; out.push(mapPkge(n, p));
        const last = Date.parse(p.last_tracking_date || '') || 0;
        if (![5, 9].includes(Number(p.status)) && !p.updating && Date.now() - last > 20 * 60000) await pk(key, 'POST', '/packages/update?trackNumber=' + encodeURIComponent(n)).catch(() => null);
        continue;
      }
      if (g.st !== 404) { out.push({ n, ok: false, error: 'pkge get ' + g.st + (g.d && g.d.code ? ' ' + g.d.code : '') }); continue; }
      /* أوّل مرّة: نضيفه — Hermes ألمانيا برقمها إذا لقيناها (بلا كلفة الكشف التلقائي) وإلّا كشف تلقائي (-1) */
      let cid = -1;
      /* (PUR-D14 S2) Hermes وDPD ألمانيا برقم شركتهم من /couriers (طلب واحد لكلّ التشغيلة) — غير هيك كشف تلقائي (-1) */
      const cr = String(carriers[n] || '');
      if (cr === 'hermes' || cr === 'dpd') {
        if (cidOf[cr] === undefined) {
          cidOf[cr] = null;
          if (courierList === undefined) {
            const c = await pk(key, 'GET', '/couriers').catch(() => null);
            courierList = c && c.d && Array.isArray(c.d.payload) ? c.d.payload : [];
          }
          const re = cr === 'hermes' ? /hermes/i : /\bdpd\b/i;
          const h = courierList.find((x) => re.test(String(x.name)) && /(germany|deutschland|\bde\b)/i.test(String(x.name) + ' ' + String(x.slug))) || null;
          cidOf[cr] = h ? Number(h.id) : null;
        }
        if (cidOf[cr]) cid = cidOf[cr] as number;
      }
      const zadd = /^[0-9A-Za-z-]{3,10}$/.test(String(zips[n] || '')) ? '&additional=' + encodeURIComponent(String(zips[n])) : '';   /* (A1916) رمز المستلم البريدي لـDHL */
      const a = await pk(key, 'POST', '/packages?trackNumber=' + encodeURIComponent(n) + '&courierId=' + cid + zadd);
      if (a.st === 200 || (a.d && a.d.code === 902)) {
        await pk(key, 'POST', '/packages/update?trackNumber=' + encodeURIComponent(n)).catch(() => null);
        out.push({ n, ok: true, found: false, code: 'Registered', level: 0, status: 'انضاف للتتبّع — المعلومات بتوصل خلال دقايق' });
      } else out.push({ n, ok: false, error: 'pkge add ' + a.st + (a.d && a.d.code ? ' ' + a.d.code : '') });
    } catch (e) { out.push({ n, ok: false, error: String(e).slice(0, 120) }); }
  }
  return out;
}

/* (seq B1504) باب DHL الرسمي (Shipment Tracking — Unified) · header DHL-API-Key */
export const DHLS: Record<string, string> = { 'pre-transit': 'InfoReceived', transit: 'InTransit', delivered: 'Delivered', failure: 'DeliveryFailure', unknown: 'NotFound' };
export function mapDhl(n: string, d: any) {
  const sh = d && d.shipments && d.shipments[0] || {};
  const st = sh.status || {};
  const loc = st.location && st.location.address && (st.location.address.addressLocality || st.location.address.countryCode) || '';
  return mapInfo(n, { carrier: 'dhl', track_info: { latest_status: { status: refineDe(DHLS[String(st.statusCode || 'unknown')] || 'NotFound', String(st.description || st.status || '')), sub_status: String(st.status || '').slice(0, 120) },
    latest_event: st.description || st.status ? { description: st.description || st.status, location: loc, time_utc: st.timestamp || '' } : null } });
}
/* (PUR-F104 · سجلّ 3253) حدود DHL: طلب كلّ ٥ ثواني و٢٥٠ باليوم. كان الـ404 يعيد الطلب بنفس اللحظة ⇒ 429 ⇒ الشحنة بتعلق وبتوقّف اللي وراها.
   هلّق: طلب واحد للرقم (الألماني ⇐ service=parcel-de من أوّل)، والإعادة بس إذا الطلب نفسه انرفض (400) وبعد مهلة. مفتاح مرفوض ⇐ err بيرجع لحاله. */
export const DHL_GAP = 5200, DHL_MAX = 8;
export function dhlUrl(n: string, zip: string, de: boolean) {
  const z = String(zip || '').replace(/\s+/g, '');
  return 'https://api-eu.dhl.com/track/shipments?trackingNumber=' + encodeURIComponent(n) + (de ? '&service=parcel-de' : '') + (/^[0-9A-Za-z-]{3,10}$/.test(z) ? '&recipientPostalCode=' + encodeURIComponent(z) : '');
}
export async function viaDhl(key: string, nums: string[], zips: Record<string, string> = {}, gap = DHL_GAP) {
  const out: any[] = []; let last = 0, stop = '';
  const get = async (u: string) => {
    const w = last + gap - Date.now(); if (last && w > 0) await new Promise((r) => setTimeout(r, w));
    last = Date.now(); return await fetch(u, { headers: { 'DHL-API-Key': key, Accept: 'application/json' } });
  };
  for (const [i, n] of nums.entries()) {
    if (stop || i >= DHL_MAX) { out.push({ n, ok: false, error: stop || 'dhl later' }); continue; }
    try {
      const de = /^(\d{12}|(00)?\d{20}|JJD\w+)$/i.test(n);
      let r = await get(dhlUrl(n, zips[n], de));
      if (r.status === 400) r = await get(dhlUrl(n, zips[n], !de));
      if (r.status === 404) { out.push({ n, ok: true, found: false, code: 'NotFound', level: 0, status: AR.NotFound[1] }); continue; }
      const d = await r.json().catch(() => null);
      if (r.ok && d) { out.push(mapDhl(n, d)); continue; }
      if ([401, 403, 429].includes(r.status)) stop = 'dhl http ' + r.status;
      out.push({ n, ok: false, error: 'dhl http ' + r.status });
    } catch (e) { out.push({ n, ok: false, error: String(e).slice(0, 120) }); }
  }
  return out;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  const J = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...CORS, 'Content-Type': 'application/json' } });
  const key = Deno.env.get('TRACK17_KEY') || '', k24 = Deno.env.get('SHIP24_KEY') || '', kpk = Deno.env.get('PKGE_KEY') || '', kdhl = Deno.env.get('DHL_KEY') || '';
  if (!key && !k24 && !kpk && !kdhl) return J({ ok: false, error: 'no_key' });
  let nums: string[] = []; let carriers: Record<string, string> = {}; let zips: Record<string, string> = {};
  try { const b = await req.json(); nums = (b && b.nums || []).map((x: unknown) => String(x || '').replace(/\s+/g, '')).filter((x: string) => /^[A-Za-z0-9]{8,40}$/.test(x)); carriers = b && b.carriers && typeof b.carriers === 'object' ? b.carriers : {}; zips = b && b.zips && typeof b.zips === 'object' ? b.zips : {}; } catch (_) { return J({ ok: false, error: 'bad_json' }, 400); }
  nums = [...new Set(nums)].slice(0, 40);
  if (!nums.length) return J({ ok: true, out: [] });
  /* (PUR-F41 · المالك ٢١ ك١ «رمز المستلم ثابت — أنا بعطيك ياه») كنس القاعدة (gmt_eu_sweep) ما بيبعت zips أبداً ⇒ DHL كان ياخد «NotFound» دايماً.
     الآن: لأرقام DHL الناقصة نقرأ الرمز الافتراضي من gmt_settings.eu_default_recipient_zip (خاصّ بالقاعدة — مو بالكود). */
  try {
    const need = nums.filter((n) => carriers[n] === 'dhl' && !zips[n]);
    const su = Deno.env.get('SUPABASE_URL') || '', sk = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
    if (need.length && su && sk) {
      const r = await fetch(su + '/rest/v1/gmt_settings?key=eq.eu_default_recipient_zip&select=value', { headers: { apikey: sk, Authorization: 'Bearer ' + sk } });
      const rows = r.ok ? await r.json().catch(() => []) : [];
      const dz = String(rows && rows[0] && rows[0].value || '').replace(/^"|"$/g, '').replace(/\s+/g, '');
      if (/^[0-9A-Za-z-]{3,10}$/.test(dz)) for (const n of need) zips[n] = dz;
    }
  } catch (_) { /* بلا رمز = السلوك القديم */ }
  /* التوزيع: DHL ⇐ بابها الرسمي (إذا في مفتاح) · الباقي ⇐ pkge · وإلّا البدائل القديمة */
  if (kdhl || kpk) {
    let dhlN = kdhl ? nums.filter((n) => carriers[n] === 'dhl') : [];
    let dhlOut: any[] = dhlN.length ? await viaDhl(kdhl, dhlN, zips) : [], dhlErr = '';
    /* المفتاح مرفوض (غلط أو لسّا ما تفعّل) ⇐ منرجع للطريق القديم ومنحكي ليش، بدل ما الشحنة تعلق */
    if (dhlOut.length && /40[13]$/.test(String(dhlOut[0].error || ''))) { dhlErr = dhlOut[0].error; if (kpk) { dhlN = []; dhlOut = []; } }
    const rest = nums.filter((n) => !dhlN.includes(n));
    const out = [...dhlOut,
      ...(rest.length ? (kpk ? await viaPkge(kpk, rest, carriers, zips) : k24 ? await viaShip24(k24, rest) : rest.map((n) => ({ n, ok: false, error: 'no_key_for_carrier' }))) : [])];
    return J({ ok: true, src: [kdhl && dhlN.length ? 'dhl' : '', kpk && rest.length ? 'pkge' : ''].filter(Boolean).join('+'), dhl: !kdhl ? 'no_key' : dhlErr || 'ok', out });
  }
  if (!key) return J({ ok: true, src: 'ship24', out: await viaShip24(k24, nums) });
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
