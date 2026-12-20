// gmt-weekly-tg — (SALES-D01 · seq A1758) يرسل نصّ التقرير الأسبوعي لمجموعة الأدمن بتيليغرام.
// ما بيستدعيه إلّا pg_cron (gmt_sales_weekly) بالسرّ الداخلي push_config.cron_secret — بدون السرّ = 401.
// المحادثة ثابتة هون (مجموعة الأدمن) — الطالب ما بيختار المحادثة. المفتاح TG_BOT_TOKEN سرّ بالخادم بس.
const ADMIN_CHAT = "-1003870992994";
const SB_URL = Deno.env.get("SUPABASE_URL") || "", SVC = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
const j = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { "Content-Type": "application/json" } });
function eq(a: string, b: string) { if (a.length !== b.length) return false; let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i); return r === 0; }
async function secret(): Promise<string> {
  const r = await fetch(`${SB_URL}/rest/v1/push_config?k=eq.cron_secret&select=v`, { headers: { apikey: SVC, Authorization: "Bearer " + SVC } }).catch(() => null);
  const rows = r && r.ok ? await r.json().catch(() => []) : [];
  return Array.isArray(rows) && rows[0] ? String(rows[0].v || "") : "";
}
// (NOTIF-D01a) قناة التقرير الأسبوعي: push_config.tg_chat_reports إن كانت معرّفاً رقمياً صالحاً، وإلّا مجموعة الأدمن (السلوك القديم). @اسم مرفوض عمداً.
function pickChat(val: unknown, fallback: string): string {
  return typeof val === "string" && /^-?\d{5,20}$/.test(val) ? val : fallback;
}
async function reportChat(): Promise<string> {
  const r = await fetch(`${SB_URL}/rest/v1/push_config?k=eq.tg_chat_reports&select=v`, { headers: { apikey: SVC, Authorization: "Bearer " + SVC } }).catch(() => null);
  const rows = r && r.ok ? await r.json().catch(() => []) : [];
  return pickChat(Array.isArray(rows) && rows[0] ? rows[0].v : null, ADMIN_CHAT);
}
Deno.serve(async (req) => {
  if (req.method !== "POST") return j({ ok: false }, 405);
  const sec = await secret();
  if (!sec || !eq(req.headers.get("x-push-secret") || "", sec)) return j({ ok: false, err: "unauthorized" }, 401);
  const body = await req.json().catch(() => ({}));
  const text = typeof body.text === "string" ? body.text.slice(0, 4000) : "";
  if (!text) return j({ ok: false, err: "no text" }, 400);
  const tok = Deno.env.get("TG_BOT_TOKEN") || "";
  if (!tok) return j({ ok: false, err: "no bot token" }, 503);
  const r = await fetch(`https://api.telegram.org/bot${tok}/sendMessage`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: await reportChat(), text, parse_mode: "HTML", link_preview_options: { is_disabled: true } }),
    signal: AbortSignal.timeout(15000),
  }).catch(() => null);
  const d = r ? await r.json().catch(() => ({})) : {};
  return j({ ok: !!(d && d.ok) }, d && d.ok ? 200 : 502);
});
