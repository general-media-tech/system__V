// gmt-staff-channels — (NOTIF-Y01 · المالك seq 3031) رابط دخول لقنوات الشغل بتيليغرام للموظّف الجديد.
// للأدمن بس (جلسة gmt_sessions بدور admin). كلّ رابط لشخص واحد وبيخلص بعد ٣ أيّام، وبيتلغى من تيليغرام نفسه.
// القنوات من الجدول المقفول push_config (staff_channels = [{k,chat,t}])، وأرقامها ما بترجع للمتصفّح.
const SB = Deno.env.get("SUPABASE_URL") || "", SVC = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "", TOKEN = Deno.env.get("TG_BOT_TOKEN") || "";
const ORIGIN = "https://general-media-tech.github.io", DAYS = 3;
const CORS = { "Access-Control-Allow-Origin": ORIGIN, "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info, x-gmt-session", "Access-Control-Allow-Methods": "POST, OPTIONS", "Vary": "Origin" };
const out = (st: number, b: unknown) => new Response(JSON.stringify(b), { status: st, headers: { ...CORS, "Content-Type": "application/json", "Cache-Control": "no-store" } });
type Chan = { k: string; chat: string; t: string };
async function db(p: string) {
  const r = await fetch(SB + "/rest/v1/" + p, { headers: { apikey: SVC, Authorization: "Bearer " + SVC }, signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error("db " + r.status); return await r.json();
}
async function tg(m: string, b: Record<string, unknown>) {
  const r = await fetch(`https://api.telegram.org/bot${TOKEN}/${m}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(b), signal: AbortSignal.timeout(12000) }).catch(() => null);
  return r ? await r.json().catch(() => null) : null;
}
async function admin(req: Request): Promise<string | null> {
  const t = req.headers.get("x-gmt-session") || ""; if (!/^[0-9a-f]{64}$/.test(t)) return null;
  const th = Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)))).map((x) => x.toString(16).padStart(2, "0")).join("");
  const s = await db(`gmt_sessions?th=eq.${th}&role=eq.admin&exp=gt.${encodeURIComponent(new Date().toISOString())}&select=name`);
  return s[0] ? String(s[0].name || "admin") : null;
}
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return out(405, { ok: false });
  try {
    const me = await admin(req); if (!me) return out(401, { ok: false, error: "auth" });
    if (!TOKEN) return out(503, { ok: false, error: "no_token" });
    const q = await req.json().catch(() => ({})), c = await db("push_config?k=eq.staff_channels&select=v"), L: Chan[] = c[0] ? JSON.parse(c[0].v) : [];
    if (q.a === "list") {
      const bot = await tg("getMe", {}), id = bot && bot.ok ? bot.result.id : 0; if (!id) return out(502, { ok: false, error: "telegram" });
      return out(200, { ok: true, list: await Promise.all(L.map(async (x) => {
        const [g, m] = await Promise.all([tg("getChat", { chat_id: x.chat }), tg("getChatMember", { chat_id: x.chat, user_id: id })]);
        return { k: x.k, t: (g && g.ok && g.result.title) || x.t, can: !!(m && m.ok && m.result.can_invite_users) };
      })) });
    }
    if (q.a === "links") {
      const want = Array.isArray(q.ks) ? q.ks.map(String) : [], P = L.filter((x) => want.includes(x.k)), u = String(q.user || "");
      if (!P.length) return out(400, { ok: false, error: "bad" });
      let who = "";
      if (q.admin) { const v = await db("gmt_settings?key=eq.admin_accounts&select=value"), A = v[0] ? JSON.parse(v[0].value) : []; const m = A.find((y: { n: string }) => y && y.n === String(q.admin)); who = m ? m.n : ""; }
      else if (/^[0-9a-f-]{36}$/i.test(u)) { const x = (await db(`gmt_users?id=eq.${u}&select=display_name,username,is_active,approved`))[0]; if (x && x.is_active !== false && x.approved !== false) who = String(x.display_name || x.username || "-"); }
      if (!who) return out(403, { ok: false, error: "not_approved" });
      const name = who.slice(0, 32), exp = Math.floor(Date.now() / 1000) + DAYS * 86400;
      const links = await Promise.all(P.map(async (y) => { const r = await tg("createChatInviteLink", { chat_id: y.chat, name, member_limit: 1, expire_date: exp }); return { k: y.k, t: y.t, url: r && r.ok ? String(r.result.invite_link) : "" }; }));
      console.log("invite", me, who, links.map((l) => l.k + (l.url ? "" : "!")).join());
      return out(200, { ok: true, days: DAYS, links });
    }
    return out(400, { ok: false, error: "unknown" });
  } catch (_) { return out(500, { ok: false, error: "server" }); }
});
