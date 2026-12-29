// gmt-tg — الوسيط الآمن لمفاتيح الطرف الثالث (تيليغرام + نسخة JSONBin الاحتياطيّة لطلبات المتجر)
// (17 ت1 2026) بلاغ المالك: البوت اختُرق (غُيّر اسمه وصار يعمل لغيرنا) فحذفته تيليغرام — والمفتاح كان مكتوباً في صفحات مستودعٍ عامّ.
// القاعدة: لا مفتاح في أي صفحة. الصفحات تكتب علامة «gmt-relay» وتُرسل إلى هذه الدالّة، والمفاتيح أسرارٌ هنا فقط:
//   TG_BOT_TOKEN          مفتاح البوت (من @BotFather)                         — إلزامي لتيليغرام
//   TG_ALLOWED_CHATS      محادثات إضافية (نصّ فقط) مفصولة بفواصل               — اختياري
//   JSONBIN_MASTER_KEY    مفتاح JSONBin بعد تدويره                             — اختياري
//   JSONBIN_ORDERS_BIN    رقم صندوق الطلبات (الافتراضي صندوق المتجر الحالي)    — اختياري
//
// (v2 · بعد مراجعتين عدائيّتين) لا يستطيع أحدٌ التحقّق من هويّة المتصفّح (مفتاح القاعدة العامّ منشور)، لذلك الوسيط يحدّ ممّا يُرسَل:
//   • لكل قناة عمليّاتها فقط (المتجر: نصّ · الكفالات: نصّ + ملفّ · الأوردرات والأدمن: نصّ + صورة).
//   • يُعاد بناء الطلب من حقولٍ مسموحة فقط: لا أزرار ولا ردود ولا روابط مجهولة (تُنزع الروابط إلا لنطاقاتٍ معروفة) ولا معاينة روابط.
//   • لا حذف رسائل إلا «الاستبدال» (v4 · TASK-0171 · المالك seq 85/86 «أعِد الحذف بأمان»): رسالة أوردرٍ أرسلها الوسيط نفسه
//     (مسجَّلة في gmt_tg_ledger — جدولٌ لا يقرؤه ولا يكتبه إلا الخادم) لنفس الأوردر، خلال ٤٧ ساعة، وبعد أن تُرسَل المعدَّلة بنجاح.
//     نصّ المحذوفة يبقى في السجلّ ⇒ لا يُمحى أثرٌ (كان الحذف المفتوح يُستغلّ لمحو سجلّ القنوات). ولا تغيير اسم البوت ولا webhook ولا قراءة رسائله.
//   • الردّ: {ok, result:{message_id}} فقط — لا تُكشف معلومات القناة.
//   • حدّ معدّل لكل قناة ولكل عنوان، وسقف بايتات يُفرض أثناء القراءة لا بعدها.
//   • JSONBin: لا كتابة إلا بعد قراءةٍ ناجحة (لا يُمحى الصندوق أبداً) + تحقّق حقول الطلب + سقف الحجم.

const CHATS: Record<string, string[]> = {
  "-1003870992994": ["sendMessage", "sendPhoto"],      // الأدمن · نقاط البيع · الجرد · حساب جديد · تقارير العقل
  "-1003859889022": ["sendMessage", "sendPhoto"],      // الأوردرات
  "-1003815557954": ["sendMessage"],                   // طلبات المتجر
  "-5536441340": ["sendMessage", "sendDocument"],      // الكفالات
};
const ORIGINS = ["https://general-media-tech.github.io"];
const ORDERS_CHAT = "-1003859889022", REPLACE_MAX_MS = 47 * 3600 * 1000, ORDER_REF = /^[A-Za-z0-9_-]{1,40}$/;
const LINK_HOSTS = [/(^|\.)general-media-tech\.github\.io$/, /^wa\.me$/, /^api\.whatsapp\.com$/, /^(www\.|maps\.)?google\.com$/,
  /^(maps\.app\.)?goo\.gl$/, /^(ysawzwtmodkqqbqoiojj|abppuwylukzpqckazegk)\.supabase\.co$/, /(^|\.)alkadmous\.com$/, /(^|\.)babel-express\.com$/, /^90\.153\.255\.28$/];
const MAX_JSON = 64 * 1024, MAX_FORM = 20 * 1024 * 1024, MAX_ORDER = 32 * 1024;

const cors = (origin: string | null) => ({
  ...(origin && ORIGINS.includes(origin) ? { "Access-Control-Allow-Origin": origin, "Vary": "Origin" } : {}),
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
});
type J = (status: number, body: unknown) => Response;
const mkJson = (origin: string | null): J => (status, body) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors(origin), "Content-Type": "application/json" } });

/* (NOTIF-F12 · المالك seq 2895 «مجموعة جديدة للأخطاء») رسائل الأخطاء المبعوتة لمجموعة الأدمن بتتحوّل لمجموعتها: الرقم بـpush_config.tg_chat_errors (الخادم بس بيقراه).
   فاضي أو غلط أو تيليغرام رفض ⇒ مجموعة الأدمن متل قبل: ولا إنذار بيضيع. الطالب ما بيختار المحادثة. */
const ADMIN_CHAT = "-1003870992994";
const isErrorText = (t: string): boolean => /^\s*(?:<b>)?\s*(?:🚨|🛡️?|🔁)\s*(?:<b>)?\s*(?:خطأ حرج|رجع خطأ)/u.test(t);
let errChat = "", errAt = 0;
async function errorsChat(): Promise<string> {
  if (Date.now() - errAt < 300_000) return errChat;
  const r = await fetch(`${SB_URL()}/rest/v1/push_config?k=eq.tg_chat_errors&select=v`, { headers: sbH(), signal: AbortSignal.timeout(4000) }).catch(() => null);
  const rows = r && r.ok ? await r.json().catch(() => null) : null;
  if (!Array.isArray(rows)) return errChat;   // ما انقرت ⇒ آخر قيمة معروفة
  const v = rows[0] ? String(rows[0].v || "").trim() : "";
  errChat = /^-\d{6,20}$/.test(v) ? v : ""; errAt = Date.now();
  return errChat;
}

/* حدّ المعدّل (ذاكرة النسخة العاملة) */
const hits = new Map<string, number[]>();
function limited(key: string, max: number, winMs: number): boolean {
  const now = Date.now();
  const arr = (hits.get(key) || []).filter((t) => now - t < winMs);
  arr.push(now); hits.set(key, arr);
  if (hits.size > 5000) for (const k of hits.keys()) { hits.delete(k); if (hits.size < 2500) break; }
  return arr.length > max;
}
function clientIp(req: Request): string {
  return req.headers.get("cf-connecting-ip") || req.headers.get("x-real-ip") ||
    (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "?";
}

/* قراءة الجسم بسقفٍ يُفرض أثناء القراءة (لا تُحمَّل ٥٠ ميغابايت ثم تُرفض) */
async function readCapped(req: Request, cap: number): Promise<Uint8Array | null> {
  const len = Number(req.headers.get("content-length") || "0");
  if (len > cap) return null;
  if (!req.body) return new Uint8Array(0);
  const reader = req.body.getReader(); const parts: Uint8Array[] = []; let n = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    n += value.length; if (n > cap) { try { await reader.cancel(); } catch { /* */ } return null; }
    parts.push(value);
  }
  const out = new Uint8Array(n); let o = 0; for (const p of parts) { out.set(p, o); o += p.length; }
  return out;
}

/* الروابط: يبقى رابطُ نطاقٍ معروف، وغيره يُنزع (HTML/Markdown) أو يُعطَّل (رابط مكتوب نصّاً) */
function hostOk(u: string): boolean {
  try { const h = new URL(u).hostname.toLowerCase(); return LINK_HOSTS.some((rx) => rx.test(h)); } catch { return false; }
}
function cleanText(s: string): string {
  s = s.replace(/<a\s[^>]*href\s*=\s*["']?([^"'\s>]+)["']?[^>]*>([\s\S]*?)<\/a>/gi, (m, href, txt) => hostOk(href) ? m : txt);
  s = s.replace(/\[([^\]]*)\]\(([^)\s]+)\)/g, (m, txt, href) => hostOk(href) ? m : txt);
  s = s.replace(/\b((?:https?:\/\/|www\.)[^\s<>"')\]]+)/gi, (u) => {
    const full = /^www\./i.test(u) ? "https://" + u : u;
    return hostOk(full) ? u : u.replace(/:\/\//, "[:]//").replace(/\./g, "[.]");
  });
  return s;
}
const PARSE = new Set(["HTML", "Markdown", "MarkdownV2"]);
function normChat(v: unknown): string {
  if (typeof v === "number" && Number.isSafeInteger(v)) return String(v);
  if (typeof v === "string" && /^-?\d{1,20}$/.test(v.trim())) return v.trim();
  return "";
}

/* (v4) سجلّ رسائل الأوردرات — بمفتاح الخادم (لا يصل المتصفّح) */
const SB_URL = () => Deno.env.get("SUPABASE_URL") || "", SB_SVC = () => Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
const sbH = () => ({ apikey: SB_SVC(), Authorization: "Bearer " + SB_SVC(), "Content-Type": "application/json" });
async function ledgerAdd(chat: string, mid: number, order: string, caption: string): Promise<void> {
  if (!SB_URL() || !SB_SVC() || !mid) return;
  await fetch(`${SB_URL()}/rest/v1/gmt_tg_ledger?on_conflict=chat_id,message_id`, { method: "POST", headers: { ...sbH(), Prefer: "resolution=ignore-duplicates,return=minimal" },
    body: JSON.stringify({ chat_id: chat, message_id: mid, order_ref: order, kind: "order", caption: caption.slice(0, 4096) }), signal: AbortSignal.timeout(8000) }).catch(() => null);
}
// deno-lint-ignore no-explicit-any
async function ledgerGet(chat: string, mid: string): Promise<any | null> {
  if (!SB_URL() || !SB_SVC()) return null;
  const r = await fetch(`${SB_URL()}/rest/v1/gmt_tg_ledger?chat_id=eq.${encodeURIComponent(chat)}&message_id=eq.${mid}&select=order_ref,sent_at,deleted_at`, { headers: sbH(), signal: AbortSignal.timeout(8000) }).catch(() => null);
  if (!r || !r.ok) return null;
  const rows = await r.json().catch(() => null);
  return Array.isArray(rows) && rows[0] ? rows[0] : null;
}
async function ledgerMark(chat: string, mid: string, newId: number): Promise<void> {
  await fetch(`${SB_URL()}/rest/v1/gmt_tg_ledger?chat_id=eq.${encodeURIComponent(chat)}&message_id=eq.${mid}`, { method: "PATCH", headers: { ...sbH(), Prefer: "return=minimal" },
    body: JSON.stringify({ deleted_at: new Date().toISOString(), replaced_by: newId }), signal: AbortSignal.timeout(8000) }).catch(() => null);
}
// deno-lint-ignore no-explicit-any
async function tgCall(token: string, method: string, body: BodyInit, headers: Record<string, string>): Promise<{ status: number; d: any } | null> {
  const r = await fetch(`https://api.telegram.org/bot${token}/${method}`, { method: "POST", headers, body, signal: AbortSignal.timeout(20000) }).catch(() => null);
  if (!r) return null;
  return { status: r.status, d: await r.json().catch(() => ({})) };
}
// deno-lint-ignore no-explicit-any
function tgReply(json: J, x: { status: number; d: any } | null, extra?: Record<string, unknown>): Response {
  if (!x) return json(502, { ok: false, description: "telegram unreachable" });
  const d = x.d;
  if (d && d.ok) return json(200, { ok: true, result: { message_id: d.result && d.result.message_id }, ...(extra || {}) });
  return json(x.status >= 400 ? x.status : 502, { ok: false, error_code: d && d.error_code, description: String((d && d.description) || "telegram error").slice(0, 200) });
}

const ORDER_FIELDS: Record<string, number> = { id: 40, name: 100, phone: 30, address: 400, product: 3000, price: 20, subtotal: 20, delivery: 20,
  branch: 60, notes: 600, status: 30, payment: 30, coupon: 60, discount: 20, created_at: 40, source: 40 };
async function jsonbinOrder(json: J, req: Request): Promise<Response> {
  const key = Deno.env.get("JSONBIN_MASTER_KEY") || "", bin = Deno.env.get("JSONBIN_ORDERS_BIN") || "" /* النشر: الافتراضي بالنسخة الحيّة بس — خدوه منها قبل أيّ نشر */;
  if (!key) return json(503, { ok: false, relay: "not_configured", description: "JSONBin not configured" });
  const raw = await readCapped(req, MAX_ORDER);
  if (!raw) return json(413, { ok: false, description: "order too large" });
  // deno-lint-ignore no-explicit-any
  let src: any = {};
  try { src = (JSON.parse(new TextDecoder().decode(raw)) || {}).order || {}; } catch { return json(400, { ok: false, description: "bad json" }); }
  if (!src || typeof src !== "object" || Array.isArray(src)) return json(400, { ok: false, description: "bad order" });
  const order: Record<string, string> = {};
  for (const [k, max] of Object.entries(ORDER_FIELDS)) {
    const v = src[k];
    if (v == null || v === "") continue;
    if (typeof v !== "string" && typeof v !== "number") continue;
    order[k] = String(v).slice(0, max);
  }
  if (!/^[A-Za-z0-9_-]{3,40}$/.test(order.id || "") || !/^\+?[0-9\s-]{6,20}$/.test(order.phone || "")) return json(400, { ok: false, description: "bad order" });
  order.relay_at = new Date().toISOString();
  const H = { "X-Master-Key": key, "Content-Type": "application/json" };
  const cur = await fetch(`https://api.jsonbin.io/v3/b/${bin}/latest`, { headers: H, signal: AbortSignal.timeout(8000) }).catch(() => null);
  if (!cur || !cur.ok) return json(502, { ok: false, description: "jsonbin read failed — nothing written" });   // لا كتابة فوق ما لم نقرأه
  // deno-lint-ignore no-explicit-any
  const d: any = await cur.json().catch(() => null);
  if (!d || typeof d.record !== "object" || d.record === null) return json(502, { ok: false, description: "jsonbin read invalid — nothing written" });
  const rec = d.record;
  const orders = Array.isArray(rec.orders) ? rec.orders : [];
  if (!orders.some((o: { id?: unknown }) => o && String(o.id) === order.id)) orders.push(order);
  while (orders.length > 3000) orders.shift();
  const body = JSON.stringify({ ...rec, orders });
  if (body.length > 900 * 1024) return json(507, { ok: false, description: "bin full" });
  const w = await fetch(`https://api.jsonbin.io/v3/b/${bin}`, { method: "PUT", headers: H, body, signal: AbortSignal.timeout(8000) }).catch(() => null);
  return w && w.ok ? json(200, { ok: true }) : json(502, { ok: false, description: "jsonbin write failed" });
}

Deno.serve(async (req) => {
  const ORIGIN = req.headers.get("origin");
  const json = mkJson(ORIGIN);
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors(ORIGIN) });
  if (req.method !== "POST") return json(405, { ok: false, description: "POST only" });
  if (ORIGIN && !ORIGINS.includes(ORIGIN)) return json(403, { ok: false, description: "origin not allowed" });

  try {
    const ip = clientIp(req);
    const route = new URL(req.url).pathname.split("/").filter(Boolean).pop() || "";

    if (route === "jsonbin-order") {
      if (limited("jb:" + ip, 6, 60_000) || limited("jb", 60, 60_000)) return json(429, { ok: false, description: "too many requests" });
      return await jsonbinOrder(json, req);
    }

    if (limited("ip:" + ip, 40, 60_000)) return json(429, { ok: false, description: "too many requests" });
    const token = Deno.env.get("TG_BOT_TOKEN") || "";
    if (!token) return json(503, { ok: false, relay: "not_configured", description: "TG relay not configured" });

    if (route === "getMe") {     // فحص صحّة: الاسم والمعرّف فقط
      const r = await fetch(`https://api.telegram.org/bot${token}/getMe`, { method: "POST", signal: AbortSignal.timeout(10000) }).catch(() => null);
      // deno-lint-ignore no-explicit-any
      const d: any = r ? await r.json().catch(() => ({})) : {};
      return json(d && d.ok ? 200 : 502, { ok: !!(d && d.ok), result: d && d.result ? { id: d.result.id, username: d.result.username, first_name: d.result.first_name } : null });
    }
    if (!["sendMessage", "sendPhoto", "sendDocument", "replacePhoto"].includes(route)) return json(400, { ok: false, description: "method not allowed: " + route });

    const extra = (Deno.env.get("TG_ALLOWED_CHATS") || "").split(",").map((s) => s.trim()).filter(Boolean);
    const allowedFor = (chat: string) => CHATS[chat] || (extra.includes(chat) ? ["sendMessage"] : []);
    const media = (req.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();

    if (route === "sendMessage") {
      const raw = await readCapped(req, MAX_JSON);
      if (!raw) return json(413, { ok: false, description: "body too large" });
      // deno-lint-ignore no-explicit-any
      let obj: any = {};
      try { obj = raw.length ? JSON.parse(new TextDecoder().decode(raw)) : {}; } catch { return json(400, { ok: false, description: "bad json" }); }
      const chat = normChat(obj && obj.chat_id);
      if (!chat || !allowedFor(chat).includes("sendMessage")) return json(403, { ok: false, description: "chat not allowed" });
      if (limited("chat:" + chat, 40, 60_000)) return json(429, { ok: false, description: "too many requests" });
      const text = typeof obj.text === "string" ? obj.text : "";
      if (!text || text.length > 4096) return json(400, { ok: false, description: "bad text" });
      const out: Record<string, unknown> = { chat_id: chat, text: cleanText(text), link_preview_options: { is_disabled: true } };
      if (PARSE.has(obj.parse_mode)) out.parse_mode = obj.parse_mode;
      if (obj.disable_notification === true) out.disable_notification = true;
      const to = chat === ADMIN_CHAT && isErrorText(text) ? await errorsChat() : "";
      if (to && to !== chat) {
        const ex = await tgCall(token, "sendMessage", JSON.stringify({ ...out, chat_id: to }), { "Content-Type": "application/json" });
        if (ex && ex.d && ex.d.ok) return tgReply(json, ex);
      }
      const sx = await tgCall(token, "sendMessage", JSON.stringify(out), { "Content-Type": "application/json" });
      const ord = typeof obj.gmt_order === "string" || typeof obj.gmt_order === "number" ? String(obj.gmt_order) : "";
      if (chat === ORDERS_CHAT && ORDER_REF.test(ord) && sx && sx.d && sx.d.ok) await ledgerAdd(chat, Number(sx.d.result && sx.d.result.message_id), ord, String(out.text));
      return tgReply(json, sx);
    }

    // sendPhoto / sendDocument / replacePhoto — multipart فقط، والملفّ ملفٌّ حقيقي (لا رابط ولا معرّف ملفّ)
    if (media !== "multipart/form-data") return json(400, { ok: false, description: "multipart required" });
    // (لا نشترط content-length: قد تمرّره البوّابة مقطّعاً — السقف يُفرض أثناء القراءة في readCapped)
    const raw = await readCapped(req, MAX_FORM);
    if (!raw) return json(413, { ok: false, description: "file too large" });
    let fd: FormData;
    try { fd = await new Response(raw, { headers: { "content-type": req.headers.get("content-type") || "" } }).formData(); }
    catch { return json(400, { ok: false, description: "bad form" }); }
    const chats = fd.getAll("chat_id");
    const chat = chats.length === 1 ? normChat(String(chats[0])) : "";
    const rep = route === "replacePhoto";
    if (!chat || !allowedFor(chat).includes(rep ? "sendPhoto" : route) || (rep && chat !== ORDERS_CHAT)) return json(403, { ok: false, description: "chat not allowed" });
    const ordV = fd.get("gmt_order"), ord = typeof ordV === "string" && ORDER_REF.test(ordV) ? ordV : "";
    const oldV = fd.get("replace_id"), oldId = typeof oldV === "string" && /^\d{1,15}$/.test(oldV) ? oldV : "";
    if (rep && (!ord || !oldId)) return json(400, { ok: false, description: "gmt_order and replace_id required" });
    if (rep && (limited("rep:" + ord, 12, 3600_000) || limited("repip:" + ip, 30, 3600_000))) return json(429, { ok: false, description: "too many requests" });
    if (limited("chat:" + chat, 40, 60_000)) return json(429, { ok: false, description: "too many requests" });
    const field = route === "sendDocument" ? "document" : "photo";
    const files = fd.getAll(field);
    const file = files.length === 1 ? files[0] : null;
    if (!file || typeof file === "string") return json(400, { ok: false, description: "file required" });
    const out = new FormData();
    out.append("chat_id", chat);
    out.append(field, file, (file as File).name || (field === "photo" ? "image.png" : "file.pdf"));
    const cap = fd.get("caption");
    if (typeof cap === "string" && cap) { if (cap.length > 1024) return json(400, { ok: false, description: "caption too long" }); out.append("caption", cleanText(cap)); }
    const pm = fd.get("parse_mode");
    if (typeof pm === "string" && PARSE.has(pm)) out.append("parse_mode", pm);
    const capTxt = typeof cap === "string" ? cap : "";
    const px = await tgCall(token, field === "photo" ? "sendPhoto" : "sendDocument", out, {});
    const newId = px && px.d && px.d.ok ? Number(px.d.result && px.d.result.message_id) : 0;
    if (newId && chat === ORDERS_CHAT && ord) await ledgerAdd(chat, newId, ord, capTxt);
    if (!rep || !newId) return tgReply(json, px);
    /* الاستبدال: المعدَّلة وصلت ⇐ تُحذف القديمة فقط إن سجّلها الوسيط لهذا الأوردر نفسه، حديثة، ولم تُحذف من قبل */
    const row = await ledgerGet(chat, oldId);
    const why = !SB_URL() || !SB_SVC() ? "no-ledger" : !row ? "not-recorded" : String(row.order_ref) !== ord ? "other-order" : row.deleted_at ? "already-deleted"
      : !(Date.now() - Date.parse(row.sent_at) < REPLACE_MAX_MS) ? "too-old" : "";
    if (why) return tgReply(json, px, { replaced: false, why });
    const dx = await tgCall(token, "deleteMessage", JSON.stringify({ chat_id: chat, message_id: Number(oldId) }), { "Content-Type": "application/json" });
    if (!(dx && dx.d && dx.d.ok)) return tgReply(json, px, { replaced: false, why: "telegram: " + String((dx && dx.d && dx.d.description) || "unreachable").slice(0, 120) });
    await ledgerMark(chat, oldId, newId);
    return tgReply(json, px, { replaced: true });
  } catch (e) {
    return json(500, { ok: false, description: "relay error" });
  }
});
