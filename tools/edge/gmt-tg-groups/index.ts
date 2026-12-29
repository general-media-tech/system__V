// gmt-tg-groups — (المالك seq 2819 · 2820 · 2860) إشعارات المشتريات والمحاسبة لمجموعتين تيليغرام منفصلتين.
// بيناديها مشغّل القاعدة gmt_tg_groups_trg برقم الإشعار بس، والنصّ بيتركّب هون. الدخول بسرّ السيرفر (push_config.cron_secret)،
// فما حدا من المتصفّح بيقدر يبعت. مستقلّة عن gmt-tg (الأوردرات والأدمن) ⇐ تعطّلها ما بيأثّر عليه.
const URL_ = Deno.env.get("SUPABASE_URL") || "", SVC = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "", TOKEN = Deno.env.get("TG_BOT_TOKEN") || "";
const SITE = "https://general-media-tech.github.io/system__V/";
const CHAT: Record<string, string> = { purchases: "-1005947147766", accounting: "-1006090864170" };
type D = Record<string, unknown>;
const s = (v: unknown) => v == null ? "" : String(v);
const at = (d: D) => d.branch ? " · " + s(d.branch) : "";
const KIND: Record<string, [string, (d: D) => string, string]> = {
  po_arrived: ["purchases", () => "شحنة", "purchase.html"],
  stock_in: ["purchases", (d) => "دخلت بضاعة" + at(d) + (d.n ? " — " + s(d.n) + " صنف" : ""), "inventory.html"],
  product_new: ["purchases", (d) => "منتج جديد: " + s(d.name) + (Number(d.n) > 1 ? " و" + (Number(d.n) - 1) + " غيره" : ""), "inventory.html"],
  stock_low: ["purchases", (d) => "قارب يخلص: " + s(d.name) + (Number(d.n) > 1 ? " و" + (Number(d.n) - 1) + " غيره" : ""), "inventory.html"],
  stock_out: ["purchases", (d) => "خلص من المخزون: " + s(d.name), "inventory.html"],
  expense: ["accounting", (d) => "مصروف جديد ناطر الموافقة" + at(d), "admin_pos.html"],
  settlement: ["accounting", (d) => "تسوية جديدة" + (d.num ? " " + s(d.num) : "") + at(d), "admin_pos.html"],
  cash_transfer: ["accounting", () => "حركة صندوق", "admin_pos.html"],
  sales_weekly: ["accounting", () => "التقرير الأسبوعي", "sales_log.html"],
  fx: ["accounting", () => "سعر الصرف", "home.html"],
};
const db = (p: string) => fetch(URL_ + "/rest/v1/" + p, { headers: { apikey: SVC, Authorization: "Bearer " + SVC }, signal: AbortSignal.timeout(8000) }).then((r) => r.ok ? r.json() : null).catch(() => null);
const out = (st: number, b: unknown) => new Response(JSON.stringify(b), { status: st, headers: { "Content-Type": "application/json" } });
const tg = async (chat: string, text: string) => {
  const r = await fetch(`https://api.telegram.org/bot${TOKEN}/sendMessage`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ chat_id: chat, text: text.slice(0, 3900), link_preview_options: { is_disabled: true } }), signal: AbortSignal.timeout(15000) }).catch(() => null);
  const d = r ? await r.json().catch(() => null) : null;
  return { ok: !!(d && d.ok), why: d && !d.ok ? s(d.description).slice(0, 160) : r ? "" : "unreachable" };
};
Deno.serve(async (req) => {
  if (req.method !== "POST") return out(405, { ok: false });
  const c = await db("push_config?k=eq.cron_secret&select=v"), secret = Array.isArray(c) && c[0] ? s(c[0].v) : "";
  if (!secret || req.headers.get("x-push-secret") !== secret) return out(401, { ok: false });
  if (!TOKEN) return out(503, { ok: false, why: "no token" });
  const b = await req.json().catch(() => ({}));
  if (b.hello === true) {
    return out(200, { purchases: await tg(CHAT.purchases, "اشتغلت مجموعة المشتريات. من هلّق بيوصلكم هون: الشحنات، البضاعة اللي بتدخل، المنتجات الجديدة، واللي قارب يخلص."),
      accounting: await tg(CHAT.accounting, "اشتغلت مجموعة المحاسبة. من هلّق بيوصلكم هون: المصاريف، التسويات، حركات الصندوق، سعر الصرف، والتقرير الأسبوعي.") });
  }
  const q = await db("gmt_push_queue?id=eq." + encodeURIComponent(s(b.id)) + "&select=kind,data"), e = Array.isArray(q) ? q[0] : null, k = e && KIND[e.kind];
  if (!k) return out(200, { ok: false, why: "skip" });
  const d: D = e.data || {}, text = [d.t ? s(d.t) : k[1](d), s(d.b), SITE + k[2]].filter(Boolean).join("\n");
  return out(200, await tg(CHAT[k[0]], text));
});
