// gmt-brain-chat — محادثة عقل النظام فقط (question · understand · json) مع قياس الاستهلاك (BRAIN-F34 · المالك seq 2707)
// الأسرار نفسها تبع gmt-brain. ما بتقرا ولا بتكتب أيّ بيانات غير سطر القياس gmt_ai_usage (بلا نصّ السؤال).
// 429 ⇒ ما منبدّل المفتاح لنهرب من الحصّة: نموذج تاني أو مزوّد تاني مرخّص، وإلا رسالة واضحة. المفتاح التالي بس إذا الأوّل مرفوض (401/403).
// (BRAIN-F24 · seq 2546) الاستثناء الوحيد: مفتاح النقطة نفسها (*_BR_<الفرع>) خلص حدّه ⇒ المفاتيح المشتركة. ولا نقطة بتاخد من مفتاح نقطة تانية.
// (seq 2740) الذكاء مشغول ⇒ 200 + busy (مو عطل بالنظام) · 503 ⇒ محاولة تانية بعد نصّ ثانية · النموذج الأوّل 6 ثواني بس (seq 2918: كان 14 والجواب يوصل بعد ما المتصفّح يقطع).
const VERSION = "2026-12-27-chat4";
const ORIGINS = ["https://general-media-tech.github.io"];
const env = (k: string) => (Deno.env.get(k) || "").trim();
const list = (v: string) => v.split(",").map((x) => x.trim()).filter(Boolean);
const GEMINI = list(env("GEMINI_MODELS") || env("GEMINI_MODEL") || "gemini-flash-lite-latest,gemini-flash-latest");
const isLite = (m: string) => /lite/i.test(m);
const LITE = [...GEMINI.filter(isLite), ...GEMINI.filter((m) => !isLite(m))];
const SMART = env("GEMINI_SMART_MODELS") ? list(env("GEMINI_SMART_MODELS")) : [...GEMINI.filter((m) => !isLite(m)), ...GEMINI.filter(isLite)];
const CTX_MAX = 24000;
const CTX_ORDER = ["liveData", "errors", "page", "when", "warden", "money", "guide", "newFeatures", "shippingTracking", "shippingOffices", "rules"];
type Msg = { role: "user" | "assistant"; content: string };
type Req = { mode: string; branch: string; system: string; messages: Msg[]; max: number; temp: number; json: boolean; timeout: number };
type Hit = { text: string; provider: string; model: string; tin: number; tout: number };
type State = { errors: string[]; quota: boolean; wait: number };

const scrub = (s: unknown) => String(s || "").replace(/AIza[\w-]{20,}/g, "AIza…").replace(/sk-[\w-]{20,}/g, "sk-…").replace(/gsk_\w{20,}/g, "gsk_…").replace(/Bearer\s+[\w.-]{16,}/gi, "Bearer …").replace(/\s+/g, " ").trim();
type Keys = string[][];   // مجموعات بالترتيب: مفتاح النقطة (إذا إلها) ثمّ المشتركة
function keys(prefix: string, branch: string): Keys {
  const own = branch ? list(env(`${prefix}_BR_${branch}`)) : [], shared = [...list(env(prefix)), ...list(env(prefix + "S"))];
  for (let i = 1; i <= 20; i++) shared.push(...list(env(`${prefix}_${i}`)));
  return [[...new Set(own)], [...new Set(shared)].filter((k) => !own.includes(k))].filter((g) => g.length);
}
const cool = new Map<string, number>();
async function call(id: string, groups: Keys, st: State, send: (k: string) => Promise<Response>): Promise<Response | null> {
  for (const ks of groups) {   // 429 بيخلّص المجموعة كلّها: مفتاح النقطة ⇒ المشتركة، والمشتركة ⇒ وقّف
    const ck = id + "|" + ks[0], until = cool.get(ck) || 0;
    if (until > Date.now()) { st.quota = true; st.wait = Math.max(st.wait, Math.ceil((until - Date.now()) / 1000)); st.errors.push(`${id}: ناطر الحصّة`); continue; }
    for (const k of ks) {
      let r: Response;
      try {
        r = await send(k);
        if (r.status === 503) { await r.body?.cancel().catch(() => {}); st.errors.push(`${id}: HTTP 503`); await new Promise((ok) => setTimeout(ok, 500)); r = await send(k); }
      } catch (e) { st.errors.push(`${id}: ${scrub((e as Error).message || e).slice(0, 100)}`); return null; }
      if (r.ok) return r;
      st.errors.push(`${id}: HTTP ${r.status}`);
      await r.body?.cancel().catch(() => {});
      if (r.status === 429) {
        const ra = Math.min(3600, Math.max(20, Number(r.headers.get("retry-after")) || 60));
        cool.set(ck, Date.now() + ra * 1000); st.quota = true; st.wait = Math.max(st.wait, ra); break;
      }
      if (r.status !== 401 && r.status !== 403) return null;
    }
  }
  return null;
}
const POST = (headers: Record<string, string>, body: unknown, ms: number): RequestInit => ({ method: "POST", redirect: "error", headers: { "content-type": "application/json", ...headers }, body: JSON.stringify(body), signal: AbortSignal.timeout(ms) });

async function gemini(q: Req, st: State): Promise<Hit | null> {
  const ks = keys("GEMINI_API_KEY", q.branch); if (!ks.length) return null;
  const body = {
    ...(q.system ? { systemInstruction: { parts: [{ text: q.system }] } } : {}),
    contents: q.messages.map((m) => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.content }] })),
    generationConfig: { maxOutputTokens: q.max, temperature: q.temp, ...(q.json ? { responseMimeType: "application/json" } : {}) },
  };
  const L = q.json ? LITE : SMART;
  for (let i = 0; i < L.length; i++) {
    const model = L[i], ms = !q.json && i === 0 && L.length > 1 ? 6_000 : q.timeout;   // الأوّل علقان ⇒ التاني بسرعة
    const r = await call("gemini:" + model, ks, st, (k) => fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, POST({ "x-goog-api-key": k }, body, ms)));
    if (!r) continue;
    // deno-lint-ignore no-explicit-any
    const j: any = await r.json().catch(() => null);
    const text = (j?.candidates?.[0]?.content?.parts || []).map((p: { text?: string }) => p?.text || "").join("\n").trim(), u = j?.usageMetadata || {};
    if (text) return { text, provider: "gemini", model, tin: Number(u.promptTokenCount) || 0, tout: (Number(u.candidatesTokenCount) || 0) + (Number(u.thoughtsTokenCount) || 0) };
    st.errors.push(`gemini:${model}: ردّ فارغ`);
  }
  return null;
}
async function anthropic(q: Req, st: State): Promise<Hit | null> {
  const ks = keys("ANTHROPIC_API_KEY", q.branch), model = env("ANTHROPIC_MODEL"); if (!ks.length || !model) return null;
  const r = await call("anthropic", ks, st, (k) => fetch("https://api.anthropic.com/v1/messages", POST({ "x-api-key": k, "anthropic-version": "2023-06-01" }, { model, max_tokens: q.max, system: q.system, messages: q.messages }, q.timeout)));
  // deno-lint-ignore no-explicit-any
  const j: any = r ? await r.json().catch(() => null) : null;
  const text = (j?.content || []).map((c: { text?: string }) => c?.text || "").join("\n").trim();
  return text ? { text, provider: "anthropic", model, tin: Number(j.usage?.input_tokens) || 0, tout: Number(j.usage?.output_tokens) || 0 } : null;
}
const COMPAT: [string, string, string][] = [
  ["groq", "https://api.groq.com/openai/v1", "llama-3.3-70b-versatile"], ["mistral", "https://api.mistral.ai/v1", "mistral-small-latest"],
  ["openrouter", "https://openrouter.ai/api/v1", "meta-llama/llama-3.3-70b-instruct:free"], ["compat", "", ""], ["openai", "https://api.openai.com/v1", "gpt-4o-mini"],
];
async function compat(q: Req, st: State): Promise<Hit | null> {
  for (const [name, base0, models0] of COMPAT) {
    const P = name.toUpperCase(), ks = keys(P + "_API_KEY", q.branch), base = (env(P + "_BASE_URL") || base0).replace(/\/+$/, "");
    if (!ks.length || !/^https:\/\//i.test(base)) continue;
    for (const model of list(env(P + "_MODELS") || env(P + "_MODEL") || models0)) {
      const r = await call(`${name}:${model}`, ks, st, (k) => fetch(base + "/chat/completions", POST({ authorization: "Bearer " + k }, { model, max_tokens: q.max, temperature: q.temp, messages: [...(q.system ? [{ role: "system", content: q.system }] : []), ...q.messages], ...(q.json ? { response_format: { type: "json_object" } } : {}) }, q.timeout)));
      // deno-lint-ignore no-explicit-any
      const j: any = r ? await r.json().catch(() => null) : null, text = String(j?.choices?.[0]?.message?.content || "").trim();
      if (text) return { text, provider: name, model, tin: Number(j.usage?.prompt_tokens) || 0, tout: Number(j.usage?.completion_tokens) || 0 };
    }
  }
  return null;
}
function logUse(q: Req, hit: Hit | null, st: State, ms: number): void {
  const url = env("SUPABASE_URL"), key = env("SUPABASE_SERVICE_ROLE_KEY"); if (!url || !key) return;
  const row = { mode: q.mode, branch: q.branch || null, provider: hit?.provider || null, model: hit?.model || null, tok_in: hit?.tin ?? null, tok_out: hit?.tout ?? null, ms, ok: !!hit, err: st.errors.length ? scrub(st.errors.join(" | ")).slice(0, 200) : null };
  const p = fetch(url + "/rest/v1/gmt_ai_usage", POST({ apikey: key, authorization: "Bearer " + key, prefer: "return=minimal" }, row, 5000))
    .then((r) => { if (!r.ok) console.warn("usage HTTP", r.status); }).catch((e) => console.warn("usage", scrub(e)));
  // deno-lint-ignore no-explicit-any
  (globalThis as any).EdgeRuntime?.waitUntil?.(p);
}
function pack(raw: unknown): string {   // الأهمّ أوّلاً، واللي ما بيساع بينكتب إنّو انقصّ
  const c = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>, o: Record<string, unknown> = {}, cut: string[] = [];
  let left = CTX_MAX;
  for (const k of [...CTX_ORDER.filter((x) => x in c), ...Object.keys(c).filter((x) => !CTX_ORDER.includes(x))]) {
    const v = c[k], s = JSON.stringify(v); if (s === undefined) continue;
    if (s.length + k.length + 8 <= left) { o[k] = v; left -= s.length + k.length + 8; continue; }
    if (left > 200 && Array.isArray(v)) {
      const keep: unknown[] = []; for (const it of v) { const n = (JSON.stringify(it) || "").length + 1; if (n + 100 > left) break; keep.push(it); left -= n; }
      if (keep.length) o[k] = keep; cut.push(`${k} (${keep.length}/${v.length})`);
    } else if (left > 200 && typeof v === "string") { o[k] = v.slice(0, left - 100); left = 0; cut.push(k); } else cut.push(k);
  }
  if (cut.length) o._cut = cut;
  return JSON.stringify(o);
}
const hits = new Map<string, number[]>();
function limited(k: string, max: number, win: number): boolean {
  const now = Date.now(), a = (hits.get(k) || []).filter((t) => now - t < win); a.push(now); hits.set(k, a);
  if (hits.size > 5000) for (const x of hits.keys()) { hits.delete(x); if (hits.size < 2500) break; }
  return a.length > max;
}
Deno.serve(async (req) => {
  const origin = req.headers.get("origin") || "", okO = ORIGINS.includes(origin);
  const headers = { "Access-Control-Allow-Origin": okO ? origin : ORIGINS[0], "Access-Control-Allow-Headers": "content-type, authorization, apikey", "Access-Control-Allow-Methods": "POST, OPTIONS", "Content-Type": "application/json; charset=utf-8", "Vary": "Origin" };
  const out = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers });
  if (req.method === "OPTIONS") return new Response("ok", { headers });
  if (req.method !== "POST") return out({ error: "POST فقط" }, 405);
  if (!okO) return out({ error: "نطاق غير مسموح" }, 403);
  const ip = req.headers.get("cf-connecting-ip") || (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "?";
  if (limited("m:" + ip, 20, 60_000) || limited("d:" + ip, 400, 86_400_000) || limited("all", 300, 60_000)) return out({ error: "طلبات كثيرة جداً — انتظر دقيقة ثم أعد المحاولة" }, 429);
  // deno-lint-ignore no-explicit-any
  let b: any; try { b = await req.json(); } catch (_) { return out({ error: "طلب غير مفهوم" }, 400); }
  if (b?.mode === "status") return out({ version: VERSION, smart: SMART, lite: LITE });
  const json = b?.mode === "understand" || b?.mode === "json", question = String(b?.question || "").slice(0, json ? 6000 : 2000);
  if (!question.trim()) return out({ error: "لا يوجد سؤال" }, 400);
  const br = String(b.branch || "").trim().toUpperCase();
  const hist: Msg[] = json ? [] : (Array.isArray(b.history) ? b.history : []).slice(-6).flatMap((h: { q?: string; a?: string }): Msg[] => h?.q && h?.a ? [{ role: "user", content: String(h.q).slice(0, 800) }, { role: "assistant", content: String(h.a).slice(0, 1200) }] : []);
  const q: Req = {
    mode: json ? String(b.mode) : "question", branch: /^[A-Z0-9_]{2,30}$/.test(br) ? br : "", system: String(b.system || "").slice(0, 8000), json,
    messages: [...hist, { role: "user", content: json ? question : `سياق النظام الحالي (JSON):\n${pack(b.context)}\n\n────────\nالسؤال: ${question}` }],
    max: json ? 900 : 3000, temp: json ? 0 : 0.3, timeout: json ? 7000 : 25_000,
  };
  const st: State = { errors: [], quota: false, wait: 0 }, t0 = Date.now();
  let hit: Hit | null = null;
  try { hit = await gemini(q, st) || await anthropic(q, st) || await compat(q, st); } catch (e) { st.errors.push(scrub((e as Error).message || e).slice(0, 120)); }
  const ms = Date.now() - t0;
  logUse(q, hit, st, ms);
  if (!hit) return st.quota ? out({ error: "وصلنا لحدّ استخدام الذكاء هلّق. جرّب بعد شوي — أسئلة الأرقام بتضلّ شغّالة من النظام.", retry_after: st.wait }, 429) : out({ busy: true, error: "الذكاء ما ردّ" });
  return out({ answer: hit.text, provider: hit.provider, model: hit.model, usage: { in: hit.tin, out: hit.tout, ms } });
});
