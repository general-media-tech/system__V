// gmt-mufti — قارئ حالة شحنات المفتي (الصفحة الحيّة + البوت gmt_carrier_sweep/gmt_inbound_sweep)
// (🐞 A1392 · ٦ ك١) من ٢ ك١ كلّ الدورات «page_changed»: المفتي ضاف خانة «آخر ٤ أرقام من جوال المرسل» (P5_PHONE_LAST4)
//   ⇐ pageItems صار "#P5_SHIPMENT_NUM,#P5_PHONE_LAST4" والنمط القديم كان بيطلب الرقم لحالو بالضبط ⇐ ما لقى المناطق.
//   الإصلاح: النمط بيقبل خانات زيادة · الخانة الجديدة بتنبعت (nums[i] = "رقم" أو {n, phone4}) · كلّ خانة بالصفحة بتنحكى بـitems
//   · بلا آخر ٤ أرقام المفتي بيقول «ما لقينا» دايماً ⇐ need_phone (خطأ، مو «nf» ⇐ لا إشعار مرتجع/ضياع كاذب).
const ORIGIN = 'http://90.153.255.28:8080';
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
const UA = 'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36';
type Jar = Record<string, string>;
async function go(url: string, jar: Jar, init: RequestInit = {}) {
  for (let i = 0; i < 6; i++) {
    const ck = Object.entries(jar).map(([k, v]) => k + '=' + v).join('; ');
    const ctl = new AbortController(); const tm = setTimeout(() => ctl.abort(), 20000);
    const r = await fetch(url, { ...init, redirect: 'manual', signal: ctl.signal, headers: { 'User-Agent': UA, 'Accept-Language': 'ar,en;q=0.8', ...(ck ? { Cookie: ck } : {}), ...((init.headers as Record<string, string>) || {}) } });
    clearTimeout(tm);
    const sc: string[] = (r.headers as any).getSetCookie ? (r.headers as any).getSetCookie() : [r.headers.get('set-cookie') || ''];
    for (const c of sc) { const m = /^([^=;]+)=([^;]*)/.exec(c || ''); if (m) jar[m[1]] = m[2]; }
    const loc = r.headers.get('location');
    if (r.status >= 300 && r.status < 400 && loc) { url = new URL(loc, url).href; init = {}; await r.text(); continue; }
    return { status: r.status, body: await r.text(), url };
  }
  throw new Error('redirects');
}
const pick = (s: string, re: RegExp) => { const m = re.exec(s); return m ? m[1] : ''; };
async function openSession() {
  const jar: Jar = {};
  const a = await go(ORIGIN + '/ords/f?p=102:03', jar);
  const s = a.body;
  return {
    jar, page: a.url,
    flow: pick(s, /name="p_flow_id" value="([^"]*)"/),
    step: pick(s, /name="p_flow_step_id" value="([^"]*)"/),
    inst: pick(s, /name="p_instance" value="([^"]*)"/),
    salt: pick(s, /value="([^"]*)" id="pSalt"/),
    prot: pick(s, /id="pPageItemsProtected" value="([^"]*)"/),
    /* المناطق اللي بتتحدّث برقم الشحنة — مع أيّ خانات زيادة جنبه */
    regions: [...s.matchAll(/apex\.widget\.report\.init\("([^"]+)","([^"]+)",\{"pageItems":"([^"]*#P5_SHIPMENT_NUM[^"]*)"/g)].map(m => ({ id: m[1], ajax: m[2], items: m[3].split(',').map(x => x.replace(/^#/, '')) })),
  };
}
async function region(ctx: any, rg: any, num: string, phone4: string) {
  const vals: Record<string, string> = { P5_SHIPMENT_NUM: num, P5_PHONE_LAST4: phone4 || '' };
  const items = (rg.items as string[]).map(n => ({ n, v: vals[n] != null ? vals[n] : '' }));
  const json = { pageItems: { itemsToSubmit: items, protected: ctx.prot, rowVersion: '', formRegionChecksums: [] }, salt: ctx.salt };
  const body = new URLSearchParams({ p_flow_id: ctx.flow, p_flow_step_id: ctx.step, p_instance: ctx.inst, p_debug: '', p_request: 'PLUGIN=' + rg.ajax, p_widget_action: 'reset', p_json: JSON.stringify(json) });
  return go(ORIGIN + '/ords/wwv_flow.ajax', ctx.jar, { method: 'POST', body: body.toString(), headers: { 'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8', 'X-Requested-With': 'XMLHttpRequest', 'Referer': ctx.page } });
}
const dec = (t: string) => t.replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d))
  .replace(/&quot;/g, '"').replace(/&apos;|&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');
const txt = (h: string) => dec(h.replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
/* صفحة تتبّع المفتي: «مسار الشحنة» (خطوات is-active + تاريخ) و«shipment_hero» (بطاقات: المرسل · المستلم · حالة الشحنة) */
function parse(steps: string, hero: string) {
  const st = [...steps.matchAll(/<li class="([^"]*)">([\s\S]*?)<\/li>/g)].map(m => ({ label: txt(m[2]), active: /\bis-active\b/.test(m[1]) }));
  const date = txt((/headers="STATUS_DATE">([\s\S]*?)<\/td>/.exec(steps) || [])[1] || '');
  const cards: Record<string, { desc: string; info: string }> = {};
  for (const m of hero.matchAll(/<h3 class="t-Card-title">([\s\S]*?)<\/h3>[\s\S]*?<div class="t-Card-desc">([\s\S]*?)<\/div>\s*<div class="t-Card-info">([\s\S]*?)<\/div>/g)) cards[txt(m[1])] = { desc: txt(m[2]), info: txt(m[3]) };
  const found = st.length > 0 || Object.keys(cards).length > 0;
  let level = 0; st.forEach((x, i) => { if (x.active) level = i + 1; });
  const status = cards['حالة الشحنة'] || null;
  return { found, steps: st, date, level, sender: cards['المرسل'] || null, receiver: cards['المستلم'] || null, status: status ? status.desc : '', status_at: status ? status.info : '' };
}
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  const t0 = Date.now();
  const J = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...CORS, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
  try {
    const q = await req.json().catch(() => ({}));
    const seen = new Set<string>(); const list: { n: string; p: string }[] = [];
    for (const x of (Array.isArray(q.nums) ? q.nums : [])) {
      const n = String(x && typeof x === 'object' ? x.n : x).replace(/[^0-9A-Za-z-]/g, '').slice(0, 30);
      const p = String(x && typeof x === 'object' ? (x.phone4 || '') : '').replace(/\D/g, '').slice(-4);
      if (n && !seen.has(n)) { seen.add(n); list.push({ n, p }); }
    }
    if (!list.length) return J({ ok: false, error: 'no_nums' }, 400);
    const ctx = await openSession();
    const rs = ctx.regions.find((r: any) => r.id !== 'shipment_hero'), rh = ctx.regions.find((r: any) => r.id === 'shipment_hero');
    if (!rs || !rh || !ctx.inst || !ctx.salt) return J({ ok: false, error: 'page_changed', ms: Date.now() - t0, regions: ctx.regions.map((r: any) => r.id) });
    const out: any[] = [];
    for (const { n, p } of list.slice(0, 10)) {
      try {
        const [a, b] = await Promise.all([region(ctx, rs, n, p), region(ctx, rh, n, p)]);
        if (a.status !== 200 || b.status !== 200) { out.push({ n, ok: false, error: 'http_' + a.status + '_' + b.status }); continue; }
        const r = parse(a.body, b.body);
        if (!r.found && !p) { out.push({ n, ok: false, error: 'need_phone' }); continue; }
        out.push({ n, ok: true, ...r });
      } catch (e) { out.push({ n, ok: false, error: String(e).slice(0, 120) }); }
    }
    return J({ ok: true, ms: Date.now() - t0, at: new Date().toISOString(), items: rs.items, out });
  } catch (e) {
    return J({ ok: false, ms: Date.now() - t0, error: String(e).slice(0, 200) });
  }
});
