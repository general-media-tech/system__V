// (seq A1752/A1754 · CC-W7) رابط حزمة Claude العادي: صفحة نصّ + ملفّات مفردة + ZIP — بالرمز السرّي بالرابط بس.
// ?t=TOKEN ⇐ فهرس (تعليمات + روابط الملفّات) · &f=PATH ⇐ ملفّ واحد خام · &zip=1 ⇐ الحزمة ZIP · &all=1 ⇐ كلّ النصوص بصفحة وحدة
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
const URL_ = Deno.env.get("SUPABASE_URL")!, KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const H = { apikey: KEY, Authorization: "Bearer " + KEY };
const txt = (b: string, s = 200, type = "text/plain; charset=utf-8") =>
  new Response(b, { status: s, headers: { "Content-Type": type, "Cache-Control": "no-store", "Access-Control-Allow-Origin": "*", "X-Robots-Tag": "noindex" } });
Deno.serve(async (req) => {
  const u = new URL(req.url), t = (u.searchParams.get("t") || "").replace(/[^a-f0-9]/g, "");
  if (t.length < 16) return txt("رابط ناقص", 400);
  const r = await fetch(`${URL_}/rest/v1/gmt_cc_links?token=eq.${t}&select=*`, { headers: H });
  const row = (await r.json())[0];
  if (!row) return txt("الرابط مو موجود", 404);
  if (row.expires_at && new Date(row.expires_at) < new Date()) return txt("الرابط انتهى — اطلب رابط جديد من مركز القيادة", 410);
  let acc = "";
  if (row.account_id) { const a = (await (await fetch(`${URL_}/rest/v1/gmt_cc_accounts?id=eq.${row.account_id}&select=kind,label,hint`, { headers: H })).json())[0]; if (a) acc = `${a.kind} · ${a.label}${a.hint ? " · " + a.hint : ""}`; }
  const files: Record<string, string> = row.files || {};
  const base = `${URL_.replace(/^http:/, "https:")}/functions/v1/cc-pkg?t=${t}`;
  if (u.searchParams.get("zip")) {
    if (!row.zip_b64) return txt("ما في ZIP لهالرابط", 404);
    const bin = Uint8Array.from(atob(row.zip_b64), (c) => c.charCodeAt(0));
    return new Response(bin, { headers: { "Content-Type": "application/zip", "Content-Disposition": `attachment; filename="${(row.zip_name || "pkg.zip").replace(/[^A-Za-z0-9._-]/g, "_")}"`, "Cache-Control": "no-store", "Access-Control-Allow-Origin": "*" } });
  }
  const f = u.searchParams.get("f");
  if (f) return f in files ? txt(files[f]) : txt("ملفّ مو موجود بالحزمة: " + f, 404);
  const names = Object.keys(files).sort((a, b) => (a.startsWith("00_") ? -1 : b.startsWith("00_") ? 1 : a.localeCompare(b)));
  if (u.searchParams.get("all")) return txt(names.map((n) => `\n\n===== FILE: ${n} =====\n${files[n]}`).join("").slice(0, 3_000_000));
  const start = files["00_ابدأ_هون.md"] || files["START.md"] || "";
  const head = [
    `# ${row.kind === "answer" ? "جواب Claude Code" : "حزمة شغل"} · ${row.package || ""}`,
    acc ? `**الحساب المسؤول:** ${acc}` : "",
    row.note ? `\n${row.note}\n` : "",
    `## طريقة القراءة`,
    `- كلّ ملفّ لحاله: افتح الرابط جنبه (نصّ خام).`,
    `- كلّ الملفّات بصفحة وحدة: ${base}&all=1`,
    `- الحزمة كاملة ZIP: ${base}&zip=1`,
    `- إذا احتجت ملفّات أو صلاحيات مو موجودة هون: **ما تخمّن** — اكتب بآخر جوابك بلوك \`GMT-QUESTIONS\` (شو ناقصك وليش) ووقّف؛ المالك بيرجّعلك جواب أو رابط جديد.`,
    `## الملفّات (${names.length})`,
    ...names.map((n) => `- ${n} (${(files[n] || "").length} حرف): ${base}&f=${encodeURIComponent(n)}`),
    start ? `\n---\n${start}` : "",
  ].filter(Boolean).join("\n");
  return txt(head, 200, "text/markdown; charset=utf-8");
});
