/* ═══ gmt-repairs.js — «طلبات الصيانة» عند الموظّفين (WEB-F30 · المالك 2804–2808 · 2860) ═══
   الزبون بيسجّل من repair.html وبيشحن بالمفتي؛ هون: القائمة · الإيصال · الحالة · تقرير الفحص · رسالة واتساب جاهزة.
   البيانات بجدول مسكّر (gmt_repairs) وبتنقرا بجلسة الموظّف عبر gmt_repair_staff. الشحنة نفسها بتطلع كمان بـ«شحنات لازم نستلمها» بحالتها الحيّة.
   GMTRepairs.open() · GMTRepairs.reportText({...}) — نصّ التقرير فصحى رسمية لأنّه للزبون */
(function (g) {
  'use strict';
  if (g.GMTRepairs) return;
  var doc = g.document, L = [], m = null, F = 'open', BR = '';
  var ST = { new: 'ناطر يشحن', shipped: 'بالطريق إلنا', received: 'وصل لعنّا', checking: 'عم ينفحص', report: 'ناطر موافقة الزبون', repairing: 'عم يتصلّح', ready: 'جاهز للإرجاع', returned: 'رجع للزبون', cancelled: 'ملغى' };
  var NEXT = { new: 'received', shipped: 'received', received: 'checking', checking: 'report', report: 'repairing', repairing: 'ready', ready: 'returned' };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function say(t, k) { try { g.GMTUI.toast(t, k || 'ok'); } catch (_) {} }
  function r2(n) { return Math.round((Number(n) || 0) * 100) / 100; }
  async function rpc(op, p) {
    var D = g.GMT_DB.MAIN, r = await g.fetch(D.url + '/rest/v1/rpc/gmt_repair_staff', { method: 'POST', headers: { apikey: D.key, Authorization: 'Bearer ' + D.key, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_op: op, p: p || {} }) }), j = null;
    try { j = await r.json(); } catch (_) {}
    if (!r.ok) { var t = String((j && j.message) || 'HTTP ' + r.status); throw new Error(/GMT_LOGIN/.test(t) ? 'ادخل على حسابك من جديد، وبعدها افتح الصيانة' : t.replace(/^GMT: /, '')); }
    if (op === 'list' && !Array.isArray(j)) throw new Error('ما وصل الجواب كامل. تأكّد من النت وافتحها مرّة تانية');   /* (CRIT-F60) ردّ مقطوع كان يطلّع «Cannot read properties of null» بوجه الموظّف */
    return j;
  }
  function dot(s) { s = String(s || '').trim(); return s ? s.replace(/[.،\s]+$/, '') + '.' : ''; }
  /* (WAR-Y02 · المالك 2808 «مشتراي من عندنا ما بتدفع أجور إصلاح فقط سعر القطع · اللي عليها ضمان حتى لو منتهي فقط سعر القطع بالراس مال»)
     full = سعر القطع + أجور · parts = سعر القطع بس · care = القطع برأس المال بلا أجور.
     رأس المال ما بيبيّن للموظّف: بيكتب القطعة بس، والأدمن بيفتح التقرير وبتتسعّر لحالها. أسماء القواعد محايدة لأنّ التقرير بينقرا من صفحة الزبون. */
  var RULE = { full: 'مو من عنّا: سعر القطع + أجور', parts: 'من عنّا: قطع بس، بلا أجور', care: 'إلو كفالة عنّا (ولو منتهية): القطع برأس المال' };
  var RTXT = { parts: 'الجهاز من مبيعاتنا، فتُحتسب قيمة القطع فقط دون أجور إصلاح.', care: 'يُعامل الجهاز معاملة الأجهزة المكفولة لدينا: تُحتسب القطع بسعر خاص دون أجور إصلاح.' };
  function ruleOf(x) { var R = x.report || {}; return RULE[R.rule] ? R.rule : x.warranty ? 'care' : x.from_us ? 'parts' : 'full'; }
  function admin() { try { return !!g.GMTRole.isAdmin(); } catch (_) { return false; } }
  /* سعر قطعة من الجرد حسب القاعدة. null = بدّها الإدارة (موظّف على كفالة، أو منتج بلا سعر/كلفة) */
  async function partPrice(id, rule) {
    if (rule === 'care' && !admin()) return null;
    var D = g.GMT_DB.MAIN, k = rule === 'care' ? 'cost_price' : 'price', r = await g.fetch(D.url + '/rest/v1/products?id=eq.' + encodeURIComponent(id) + '&select=' + k, { headers: { apikey: D.key, Authorization: 'Bearer ' + D.key } });
    if (!r.ok) throw new Error('ما انجاب سعر القطعة. اكتبه بإيدك'); var v = Number(((await r.json())[0] || {})[k]); return v > 0 ? r2(v) : null;
  }
  /* الفنّي بيكتب كلمات، والتقرير بيطلع جمل كاملة */
  function reportText(o) {
    var P = (o.parts || []).filter(function (p) { return p && p.name; }), away = P.filter(function (p) { return p.order; }), out = [];
    out.push('ورد الجهاز (' + String(o.device || '').trim() + ') إلى مركز الصيانة، والشكوى المذكورة: ' + dot(o.problem));
    if (o.found) out.push('بعد الفحص الفني تبيّن ما يلي: ' + dot(o.found));
    if (o.cause) out.push('ويعود السبب إلى: ' + dot(o.cause));
    if (o.fix) out.push('الإجراء المطلوب: ' + dot(o.fix));
    if (P.length) out.push(P.length === 1 ? 'القطعة المطلوب تبديلها: ' + P[0].name + '.' : 'القطع المطلوب تبديلها: ' + P.map(function (p) { return p.name; }).join('، ') + '.');
    if (away.length) out.push((away.length === 1 ? 'القطعة (' + away[0].name + ') غير متوفرة حالياً' : 'القطع (' + away.map(function (p) { return p.name; }).join('، ') + ') غير متوفرة حالياً') + '، ويمكن طلبها من خارج سوريا بعد موافقتكم.');
    if (!o.fixable) out.push('نعتذر، لا يمكن إصلاح الجهاز، وتُستحق أجرة الفحص فقط.'); else { if (RTXT[o.rule]) out.push(RTXT[o.rule]); out.push('لا تُستحق أجرة الفحص عند إتمام الإصلاح لدينا.'); }
    return out.join('\n');
  }
  /* (seq 2807 «نحن فقط نكتب شو لقينا وشو بده … العقل لحاله يصير تقرير كامل … بلغة احترافية») صياغة بس: بلا اسم الزبون ورقمه والأسعار،
     وأيّ رقم مو مكتوب من الفنّي ⇐ بينرفض والقالب بيضلّ */
  var SYS = 'أنت كاتب تقارير فنية في مركز صيانة معدات تصوير. حوّل ملاحظات الفني المختصرة إلى تقرير فحص موجّه للزبون بالعربية الفصحى الرسمية، من ثلاث إلى ست جمل قصيرة بترتيب: الشكوى، نتيجة الفحص، السبب وأثره، الإجراء المطلوب، القطع المطلوب تبديلها. التزم بالملاحظات حرفياً في المعنى: لا تضف عطلاً أو قطعة أو سبباً أو وعداً أو مدة أو سعراً أو رقماً غير مذكور. إذا كانت معلومة ناقصة فتجاهلها ولا تخمّن. بلا تحية ولا توقيع ولا رموز تعبيرية ولا عناوين. أجب بصيغة JSON فقط: {"text":"..."}';
  function digits(t) { return String(t || '').replace(/[٠-٩]/g, function (d) { return d.charCodeAt(0) - 0x660; }).match(/\d+/g) || []; }
  function okText(t, src) { var have = digits(src); return t.length > 40 && t.length < 2500 && !/[<>$]|دولار|ليرة/.test(t) && digits(t).every(function (d) { return have.indexOf(d) >= 0; }); }
  async function aiText(o) {
    var P = o.parts.map(function (p) { return p.name + (p.order ? ' (غير متوفرة، تُطلب من الخارج بعد موافقة الزبون)' : ''); });
    var src = 'الجهاز: ' + o.device + '\nشكوى الزبون: ' + o.problem + '\nما وجده الفني: ' + o.found + (o.cause ? '\nالسبب: ' + o.cause : '') + (o.fix ? '\nالمطلوب: ' + o.fix : '') + (P.length ? '\nالقطع: ' + P.join('، ') : '') + (o.fixable ? '' : '\nالنتيجة: لا يمكن إصلاح الجهاز');
    var D = g.GMT_DB.MAIN, r = await g.fetch(D.url + '/functions/v1/gmt-brain-chat', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + D.key }, body: JSON.stringify({ mode: 'json', system: SYS, question: src }), signal: g.AbortSignal && AbortSignal.timeout ? AbortSignal.timeout(45000) : undefined }), j = await r.json().catch(function () { return {}; });
    if (!j.answer) throw new Error('العقل مشغول هلّق. التقرير الجاهز تحت بيمشي، أو جرّب بعد شوي');
    var t = ''; try { t = String(JSON.parse(String(j.answer).replace(/^```(json)?|```$/g, '').trim()).text || '').trim(); } catch (_) {}
    if (!okText(t, src)) throw new Error('صياغة العقل ما كانت مضبوطة، فتركنا التقرير الجاهز');
    return t + '\n' + (o.fixable ? (RTXT[o.rule] ? RTXT[o.rule] + '\n' : '') + 'لا تُستحق أجرة الفحص عند إتمام الإصلاح لدينا.' : 'نعتذر، لا يمكن إصلاح الجهاز، وتُستحق أجرة الفحص فقط.');
  }
  function wa(x) { return String(x.whatsapp || x.phone || '').replace(/\D/g, '').replace(/^0(?=9)/, '963').replace(/^9(?=\d{8}$)/, '9639'); }
  function msg(x) {
    var R = x.report || {}, hi = 'مرحباً ' + String(x.name || '').split(' ')[0] + '،\nمعكم مركز صيانة جنرال ميديا تيك بخصوص الطلب ' + x.code + ' (' + x.device + ').\n\n', u = '\n\nمتابعة الطلب: https://general-media-tech.github.io/system__V/repair.html?code=' + x.code;
    var B = { new: 'تم تسجيل طلبكم. يرجى شحن الجهاز عبر شركة المفتي إلى: مجموعة ميديا تيك التجارية، حلب — السريان، ثم إرسال رقم الإيصال من صفحة الطلب.', shipped: 'وصلتنا بيانات الشحن، وسنبلغكم فور وصول الجهاز.', received: 'وصل جهازكم إلى مركزنا بسلامة، وسيبدأ الفحص قريباً.', checking: 'جهازكم قيد الفحص الآن، وسنرسل إليكم التقرير فور الانتهاء.',
      report: 'صدر تقرير الفحص:\n\n' + (R.text || '') + (R.total != null ? '\n\nالكلفة الإجمالية: $' + R.total : '') + (R.days ? '\nالمدة المتوقعة: ' + R.days : '') + '\n\nهل توافقون على البدء بالإصلاح؟', repairing: 'بدأ إصلاح جهازكم، وسنبلغكم فور الانتهاء.', ready: 'جهازكم جاهز. يرجى تأكيد عنوان الاستلام لإعادته إليكم، وأجور الشحن على المستلم.', returned: 'أُعيد الجهاز إليكم. شكراً لثقتكم، ونسعد برأيكم.', cancelled: 'أُلغي الطلب بناءً على رغبتكم.' };
    return hi + (B[x.status] || '') + u;
  }
  var BT = 'min-height:44px;border-radius:11px;padding:8px 14px;font:inherit;font-size:13.5px;font-weight:800;cursor:pointer;', B1 = BT + 'border:0;background:#D5001C;color:#fff', B2 = BT + 'border:1.5px solid #cbd5e1;background:#fff;color:#0f172a', IN = 'width:100%;box-sizing:border-box;min-height:46px;border:1.5px solid #cbd5e1;border-radius:11px;padding:9px 12px;font:inherit;font-size:16px';
  function open_(x) { return ['returned', 'cancelled'].indexOf(x.status) < 0; }
  /* (CEN-Y04 · seq 2819) المركز المعتمد بيستلم بس: الفحص والتقرير والسعر والتسليم عنّا (القاعدة بترفضهم منّه) ⇐ ما منعرضله أزرارهم */
  function cen() { try { return !!(g.GMTCenter && g.GMTCenter.on()); } catch (_) { return false; } }
  function card(x) {
    var C = cen(), n = C && ['new', 'shipped'].indexOf(x.status) < 0 ? '' : NEXT[x.status], d = Math.floor((Date.now() - new Date(x.updated_at)) / 864e5), rule = (x.report || {}).need ? 'ناقص سعر القطع من الإدارة' : x.from_us || x.warranty || (x.report || {}).rule ? RULE[ruleOf(x)] : '';
    return '<div data-rp="' + x.id + '" style="border:1px solid #e2e8f0;border-radius:14px;padding:12px;margin-bottom:10px;background:#fff"><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><b dir="ltr">' + esc(x.code) + '</b><span style="background:#f1f5f9;border-radius:99px;padding:2px 10px;font-size:12.5px;font-weight:800">' + ST[x.status] + '</span><small style="color:#5b6472;margin-inline-start:auto">' + (d < 1 ? 'اليوم' : d === 1 ? 'من مبارح' : 'من ' + d + (d <= 10 ? ' أيّام' : ' يوم')) + '</small></div>' +
      '<div style="font-weight:800;margin-top:6px;overflow-wrap:anywhere">' + esc(x.device) + (x.serial ? ' <small dir="ltr" style="color:#5b6472">' + esc(x.serial) + '</small>' : '') + '</div><div style="font-size:14px;color:#334155;overflow-wrap:anywhere">' + esc(x.problem) + '</div>' +
      '<div style="font-size:13px;color:#5b6472;margin-top:4px">' + esc(x.name) + ' · <span dir="ltr">' + esc(x.phone) + '</span>' + (at(x) ? ' · استلمتها نقطة ' + esc(at(x)) : '') + (x.province ? ' · ' + esc(x.province) : '') + (x.extras ? ' · معه: ' + esc(x.extras) : '') + (x.tracking ? ' · المفتي <span dir="ltr">' + esc(x.tracking) + '</span>' : '') + (x.fee_syp ? ' · الفحص ' + Number(x.fee_syp).toLocaleString('en-US') + ' ل.س' : '') + '</div>' + (rule ? '<div style="font-size:13px;font-weight:800;color:#166534;margin-top:4px">' + rule + '</div>' : '') +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">' + (n ? '<button type="button" data-a="next" style="' + B1 + '">' + (n === 'report' ? 'اكتب تقرير الفحص' : n === 'repairing' ? 'الزبون وافق' : ST[n]) + '</button>' : '') + (C && x.status === 'report' ? '' : '<button type="button" data-a="wa" style="' + B2 + '">رسالة واتساب</button>') + '<button type="button" data-a="pr" style="' + B2 + '">اطبع ورقة</button>' + (x.has_receipt && !C ? '<button type="button" data-a="rc" style="' + B2 + '">الإيصال</button>' : '') + (x.report && !C ? '<button type="button" data-a="rep" style="' + B2 + '">التقرير</button>' : '') + '<button type="button" data-a="hs" style="' + B2 + '">تاريخ الجهاز</button>' + (open_(x) && !C ? '<button type="button" data-a="no" style="' + B2 + '">إلغاء الطلب</button>' : '') + '</div>' + (C && !n && open_(x) ? '<div data-rp-cen style="font-size:13px;font-weight:700;color:#5b6472;margin-top:8px">الفحص والتصليح والتسليم عند الإدارة، وهون بتشوف وين صار.</div>' : '') + '</div>';
  }
  function draw() {
    var V = L.filter(function (x) { return !BR || at(x) === BR; }), A = V.filter(function (x) { return F === 'all' || open_(x); }), n = V.filter(open_).length;
    m.setBody('<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px">' + [['open', 'المفتوحة (' + n + ')'], ['all', 'الكلّ (' + V.length + ')']].map(function (f) { return '<button type="button" data-f="' + f[0] + '" aria-pressed="' + (F === f[0]) + '" style="' + (F === f[0] ? BT + 'border:1.5px solid #111;background:#111;color:#fff' : B2) + '">' + f[1] + '</button>'; }).join('') + '<button type="button" data-new style="' + B1 + ';margin-inline-start:auto">استلام جهاز</button><button type="button" data-link style="' + B2 + '">انسخ رابط الزبون</button></div>' + (A.map(card).join('') || '<div style="padding:26px;text-align:center;color:#5b6472;font-weight:700">ما في طلبات صيانة هون</div>'));
    m.body.onclick = async function (e) {
      var b = e.target.closest('button'); if (!b || b.disabled) return;
      if (b.dataset.f) { F = b.dataset.f; draw(); return; }
      if (b.hasAttribute('data-new')) { intake({ branch: BR }); return; }
      if (b.hasAttribute('data-link')) { try { await g.navigator.clipboard.writeText('https://general-media-tech.github.io/system__V/repair.html'); say('انتسخ الرابط'); } catch (_) { say('ما انتسخ', 'warn'); } return; }
      var h = b.closest('[data-rp]'), x = h && L.find(function (y) { return String(y.id) === h.dataset.rp; }), a = b.dataset.a; if (!x || !a) return;
      if (a === 'wa' && x.status === 'report' && (x.report || {}).need) { say('التقرير ناقص سعر القطع. الإدارة بتفتحه وبتسعّره أوّل', 'warn'); return; }
      if (a === 'wa') { g.open('https://wa.me/' + wa(x) + '?text=' + encodeURIComponent(msg(x)), '_blank', 'noopener'); return; }
      if (a === 'hs') { b.disabled = true; try { await hist(x); } catch (er) { say(er.message, 'err'); } b.disabled = false; return; }
      if (a === 'pr') { b.disabled = true; try { await paper(x); } catch (er) { say(er.message, 'err'); } b.disabled = false; return; }
      if (a === 'rep' || (a === 'next' && NEXT[x.status] === 'report')) { form(x); return; }
      b.disabled = true;
      try {
        if (a === 'rc') { var i = await rpc('receipt', { id: x.id }); if (/^data:image\//.test(i || '')) g.GMTModal.open({ title: 'إيصال ' + x.code, body: '<img src="' + i + '" alt="إيصال الشحن" style="width:100%;border-radius:10px">' }); b.disabled = false; return; }
        if (a === 'no' && !await g.GMTAsk.confirm('تلغي طلب ' + x.code + '؟', { title: 'إلغاء الطلب', okText: 'إلغاء الطلب', cancelText: 'رجوع' })) { b.disabled = false; return; }
        await set(x, { status: a === 'no' ? 'cancelled' : NEXT[x.status] });
      } catch (er) { b.disabled = false; say(er.message, 'err'); }
    };
  }
  /* (PRT-Y05 · seq 3132) ورقة صغيرة على طابعة الفواتير. اللي للزبون فصحى، وورقة الجهاز داخلية وبلا أسعار. قراءة بس — ما بتغيّر حالة الطلب */
  function slip(x, kind) {
    var R = x.report || {}, day = new Date().toLocaleString('ar-SY', { dateStyle: 'short', timeStyle: 'short' }), dev = { name: x.device, barcode: x.serial || '', note: x.problem }, inHand = ['new', 'shipped'].indexOf(x.status) < 0;
    var o = { ref: x.code, bar: /^R-\d+$/.test(x.code || '') ? x.code : '', list: true, sum: [], items: [dev], info: [['الاسم', x.name], ['الهاتف', x.phone], ['التاريخ', day]] };
    if (kind === 'tag') return Object.assign(o, { title: 'جهاز صيانة', info: [['الزبون', x.name], ['الهاتف', x.phone], ['معه', x.extras], ['التاريخ', day]] });
    if (kind === 'rep') return Object.assign(o, { title: 'تقرير فحص', foot: (R.text || '') + (R.fixable !== false && R.total != null ? '\n\nالكلفة الإجمالية: $' + R.total : '') + (R.fixable !== false && R.days ? '\nالمدة المتوقعة: ' + R.days : '') });
    dev.note = 'الشكوى: ' + x.problem; o.info.push(['المرفقات', x.extras], ['نقطة الاستلام', at(x)]);
    return Object.assign(o, { title: inHand ? 'إيصال استلام جهاز' : 'طلب صيانة', foot: (x.fee_syp ? 'أجرة الفحص: ' + Number(x.fee_syp).toLocaleString('en-US') + ' ليرة سورية.\n' : '') + 'لا تُستحق أجرة الفحص عند إتمام الإصلاح لدينا.\nيرجى الاحتفاظ برقم الطلب لمتابعته أو استلام الجهاز.', sign: inHand ? ['المستلِم من المركز'] : [] });
  }
  /* (SH-Y01) تاريخ الجهاز من سجلّ القطع: كلّ خطوة ومين عملها، وإذا نفس السيريال انباع من عنّا بيطلع معه */
  async function hist(x) {
    if (!g.GMTUnits) await new Promise(function (ok, no) { var s = doc.createElement('script'); s.src = 'gmt-units.js?v=20261215b2537'; s.onload = ok; s.onerror = function () { no(new Error('ما تحمّل سجلّ القطع. تأكّد من النت وجرّب من جديد')); }; doc.head.appendChild(s); });
    await g.GMTUnits.open(x.code);
  }
  async function paper(x) {
    var R = x.report || {}, C = [{ k: 'in', t: 'إيصال للزبون' }, { k: 'tag', t: 'ورقة تنحطّ مع الجهاز' }]; if (R.text && !cen()) C.push({ k: 'rep', t: 'تقرير الفحص' });
    var k = await g.GMTAsk.choose('شو بدّك تطبع لـ' + x.code + '؟', { title: 'اطبع ورقة', cancelText: 'رجوع', choices: C }); if (!k) return;
    if (k === 'rep' && R.need) { say('التقرير ناقص سعر القطع. الإدارة بتفتحه وبتسعّره أوّل', 'warn'); return; }
    await printSlip(x, k);
  }
  async function printSlip(x, k) {
    if (!g.GMTStockSlip) await new Promise(function (ok, no) { var s = doc.createElement('script'); s.src = 'gmt-stock-slip.js?v=20261215b3061'; s.onload = ok; s.onerror = function () { no(new Error('ما تحمّلت شاشة الطباعة — تأكّد من النت وجرّب')); }; doc.head.appendChild(s); });
    await g.GMTStockSlip.open(slip(x, k));
  }
  async function set(x, p) { var r = await rpc('set', Object.assign({ id: x.id }, p)); Object.assign(x, r); if (m) draw(); say(x.code + ': ' + ST[x.status]); return x; }
  function form(x) {
    var R = x.report || {}, P = (R.parts || []).slice(), w = g.GMTModal.open({ title: 'تقرير فحص ' + x.code, size: 'md' }); if (!P.length) P.push({});
    var f = function (k, t, v) { return '<label for="rp-' + k + '" style="display:block;font-weight:800;font-size:14px;margin:12px 0 4px">' + t + '</label><textarea id="rp-' + k + '" rows="2" style="' + IN + '">' + esc(v || '') + '</textarea>'; };
    w.setBody('<div style="background:#f8fafc;border-radius:11px;padding:10px 12px;font-size:14px"><b>' + esc(x.device) + '</b><br>' + esc(x.problem) + '</div>' + f('found', 'شو لقيت؟', R.found) + f('cause', 'شو السبب؟', R.cause) + f('fix', 'شو بدّه؟', R.fix) +
      '<label for="rp-rule" style="display:block;font-weight:800;font-size:14px;margin:12px 0 4px">كيف منحاسبه؟</label><select id="rp-rule" style="' + IN + '">' + Object.keys(RULE).map(function (k) { return '<option value="' + k + '"' + (k === ruleOf(x) ? ' selected' : '') + '>' + RULE[k] + '</option>'; }).join('') + '</select>' +
      '<div style="font-weight:800;font-size:14px;margin:14px 0 4px">القطع وسعرها</div><div data-ps></div><button type="button" data-add style="' + B2 + '">زيد قطعة</button>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:6px"><div><label for="rp-work" style="display:block;font-weight:800;font-size:14px;margin:10px 0 4px">أجور الإصلاح $</label><input id="rp-work" type="number" min="0" step="0.5" inputmode="decimal" style="' + IN + '" value="' + esc(R.work != null ? R.work : '') + '"></div><div><label for="rp-days" style="display:block;font-weight:800;font-size:14px;margin:10px 0 4px">قدّيش بيطوّل؟</label><input id="rp-days" style="' + IN + '" value="' + esc(R.days || '') + '" placeholder="ثلاثة أيام"></div></div>' +
      '<div data-rnote style="font-size:13px;font-weight:800;color:#166534;margin-top:8px"></div>' +
      '<label style="display:flex;gap:9px;align-items:center;font-weight:800;margin-top:12px;min-height:44px"><input type="checkbox" id="rp-nofix" style="width:20px;height:20px"' + (R.fixable === false ? ' checked' : '') + '> ما بيتصلّح</label><div style="font-weight:800;font-size:14px;margin:12px 0 4px">هيك بيوصل للزبون</div><button type="button" data-ai style="' + B2 + ';width:100%;margin-bottom:8px">خلّي العقل يصيغه</button><textarea id="rp-text" rows="9" style="' + IN + ';line-height:1.8"></textarea><div data-sum style="font-weight:900;margin:8px 0"></div><button type="button" data-save style="' + B1 + ';width:100%">احفظ التقرير</button>');
    var q = function (s) { return w.body.querySelector(s); }, hand = !!R.edited, T = q('#rp-text'), C = [], wkWas = R.work || ''; if (hand) T.value = R.text || '';
    function rows() { var lock = rule() === 'care' && !admin(); q('[data-ps]').innerHTML = P.map(function (p, i) { return '<div data-i="' + i + '" style="position:relative;display:flex;gap:8px;align-items:center;margin-bottom:8px;flex-wrap:wrap"><input data-k="name" aria-label="اسم القطعة" placeholder="القطعة" style="' + IN + ';flex:2 1 150px;width:auto" value="' + esc(p.name || '') + '"><input data-k="price" aria-label="سعر القطعة" type="number" min="0" step="0.5" inputmode="decimal" placeholder="' + (lock ? 'الإدارة' : '$') + '"' + (lock ? ' readonly' : '') + ' style="' + IN + ';flex:1 1 80px;width:auto" value="' + esc(p.price != null ? p.price : '') + '"><label style="display:flex;gap:6px;align-items:center;font-size:13px;font-weight:700;min-height:44px"><input data-k="order" type="checkbox" style="width:20px;height:20px"' + (p.order ? ' checked' : '') + '>نوصّي عليها</label><div data-sg hidden style="position:absolute;top:48px;right:0;left:0;z-index:5;background:#fff;border:1px solid #cbd5e1;border-radius:11px;box-shadow:0 8px 24px rgba(15,23,42,.18);max-height:230px;overflow:auto"></div></div>'; }).join(''); }
    function rule() { return q('#rp-rule').value; }
    /* القاعدة تغيّرت ⇒ الأجور والقطع المأخوذة من الجرد بتتسعّر من جديد؛ السعر المكتوب بالإيد ما بينلمس */
    async function price(p) { if (!p.id || p.hand) return; var k = rule(); try { var v = await partPrice(p.id, k); if (rule() === k && !p.hand) p.price = v; } catch (er) { p.price = null; say(er.message, 'warn'); } }
    async function reprice() { await Promise.all(P.map(price)); if (w.body.isConnected) { rows(); live(); } }
    function note() {
      var k = rule(), W = q('#rp-work'); if (k === 'full') { if (W.readOnly) { W.readOnly = false; W.value = wkWas; } } else if (!W.readOnly) { wkWas = W.value; W.value = 0; W.readOnly = true; }
      q('[data-rnote]').textContent = k === 'care' ? (admin() ? 'بلا أجور، والقطع برأس المال. ' : 'بلا أجور. اكتب القطع بس، والإدارة بتسعّرها. ') + (x.warranty ? 'لقينا كفالة لهالزبون: تأكّد إنها لهالجهاز نفسه.' : '') : k === 'parts' ? 'قطع بس، بلا أجور إصلاح.' : '';
    }
    async function suggest(el, i) {
      var box = el.parentNode.querySelector('[data-sg]'), t = el.value.trim(); if (!box) return; if (t.length < 2 || !g.GMTSuggest || !g.loadProductCatalog) { box.hidden = true; return; }
      try { if (!C.length) C = await g.loadProductCatalog() || []; } catch (_) {} if (el.value.trim() !== t || !el.isConnected) return;
      var S = g.GMTSuggest.suggest(t, C, 6, .28).filter(function (r) { return r.product && r.product.id; }); box.hidden = !S.length;
      box.innerHTML = S.map(function (r) { return '<button type="button" data-pick="' + esc(r.product.id) + '" data-n="' + esc(r.name) + '" style="display:block;width:100%;min-height:44px;text-align:right;border:0;border-bottom:1px solid #f1f5f9;background:#fff;padding:8px 12px;font:inherit;font-size:13.5px;font-weight:700;cursor:pointer">' + esc(r.name) + '</button>'; }).join('');
    }
    function data() { var ps = P.filter(function (p) { return String(p.name || '').trim(); }).map(function (p) { return Object.assign({ name: p.name.trim(), price: p.price === '' || p.price == null ? null : r2(p.price), order: !!p.order }, p.id ? { id: p.id } : {}); }), fx = !q('#rp-nofix').checked, wk = rule() === 'full' ? r2(q('#rp-work').value) : 0, need = fx && ps.some(function (p) { return p.price == null; }); return { rule: rule(), need: need, found: q('#rp-found').value.trim(), cause: q('#rp-cause').value.trim(), fix: q('#rp-fix').value.trim(), parts: fx ? ps : [], work: wk, days: q('#rp-days').value.trim(), fixable: fx, total: fx && !need ? r2(ps.reduce(function (t, p) { return t + p.price; }, 0) + wk) : null, edited: hand }; }
    function live() { var o = data(); if (!hand) T.value = reportText(Object.assign({ device: x.device, problem: x.problem }, o)); q('[data-sum]').textContent = o.need ? 'ناقص سعر القطع' + (rule() === 'care' && !admin() ? ': الإدارة بتكتبه' : '') : o.fixable ? 'الكلفة على الزبون: $' + o.total : 'بيدفع أجرة الفحص بس'; }
    note(); rows(); live(); if (admin() && P.some(function (p) { return p.id && p.price == null; })) reprice();   /* الأدمن فتح تقرير موظّف ناقص سعر ⇒ بيتسعّر */
    q('#rp-rule').addEventListener('change', function () { note(); reprice(); });
    w.body.addEventListener('input', function (e) { var i = e.target.closest('[data-i]'), k = e.target.dataset.k; if (i && k) { var pp = P[+i.dataset.i]; pp[k] = k === 'order' ? e.target.checked : e.target.value; if (k === 'price') pp.hand = e.target.value !== ''; if (k === 'name') { if (pp.id) { delete pp.id; if (!pp.hand) { pp.price = null; i.querySelector('[data-k=price]').value = ''; } } suggest(e.target, +i.dataset.i); } } if (e.target === T) hand = !!T.value.trim(); live(); });
    w.body.addEventListener('click', async function (e) {
      if (e.target.closest('[data-add]')) { P.push({}); rows(); return; }
      var pk = e.target.closest('[data-pick]'); if (pk) { var pi = P[+pk.closest('[data-i]').dataset.i]; pi.id = pk.dataset.pick; pi.name = pk.dataset.n; pi.hand = false; pi.price = null; await price(pi); if (w.body.isConnected) { rows(); live(); } return; }
      var ai = e.target.closest('[data-ai]');
      if (ai) {
        if (ai.disabled) return; var d = Object.assign({ device: x.device, problem: x.problem }, data()); if (!d.found) { say('اكتب شو لقيت بالجهاز', 'warn'); q('#rp-found').focus(); return; }
        var U = g.GMTUndoCore && g.GMTUndoCore.offer ? g.GMTUndoCore : null, mine = hand && !!T.value.trim(); if (mine && !U && !(await g.GMTAsk.confirm('العقل رح يكتب بدل النصّ اللي عدّلته. نكمّل؟', { title: 'صياغة جديدة', okText: 'صيغه', cancelText: 'اترك نصّي' }))) return;
        var was = T.value; ai.disabled = true; ai.textContent = 'العقل عم يكتب…';
        try { var t = await aiText(d); if (T.value === was) { T.value = t; hand = true; say('جاهز. اقراه قبل ما تحفظ'); if (mine && U) U.offer('repair', { label: 'العقل كتب بدل نصّك', undo: function () { if (!T.isConnected || T.value !== t) throw new Error('النصّ تغيّر بعدها، فما لمسته'); T.value = was; live(); } }); } } catch (er) { say(er.message, 'warn'); }
        ai.disabled = false; ai.textContent = 'خلّي العقل يصيغه'; return;
      }
      var b = e.target.closest('[data-save]'); if (!b || b.disabled) return; var o = data(); if (!o.found) { say('اكتب شو لقيت بالجهاز', 'warn'); q('#rp-found').focus(); return; }
      o.text = T.value.trim(); b.disabled = true;
      try { await set(x, Object.assign({ report: o }, NEXT[x.status] === 'report' ? { status: 'report' } : {})); w.close(); if (o.need) { say('انحفظ. ناطر سعر القطع من الإدارة قبل ما ينبعت', 'warn'); return; } if (await g.GMTAsk.confirm('تبعت التقرير لـ' + x.name + ' بالواتساب؟', { title: 'انحفظ التقرير', okText: 'افتح الواتساب', cancelText: 'بعدين' })) g.open('https://wa.me/' + wa(x) + '?text=' + encodeURIComponent(msg(x)), '_blank', 'noopener'); }
      catch (er) { b.disabled = false; say(er.message, 'err'); }
    });
  }
  /* (seq 3169 «حط تقرير استلام صيانه في نقاط البيع») الزبون جاب الجهاز بإيده: نفس طلب الصيانة (gmt_repair_new) وفوراً «وصل لعنّا»،
     والنقطة بتنكتب بالملاحظة. بلا مال ولا مخزون. إذا انقطع النت بالنصّ: بيتأكّد من القائمة قبل ما يسجّل مرّة تانية */
  var AT = 'استلام نقطة ';
  function at(x) { var n = String((x && x.note) || ''); return n.indexOf(AT) === 0 ? n.slice(AT.length).split(' — ')[0] : ''; }
  function dig(v) { return String(v || '').replace(/[٠-٩]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(c); }).replace(/\D/g, ''); }
  async function create(p) {
    var D = g.GMT_DB.MAIN, r = await g.fetch(D.url + '/rest/v1/rpc/gmt_repair_new', { method: 'POST', headers: { apikey: D.key, Authorization: 'Bearer ' + D.key, 'Content-Type': 'application/json' }, body: JSON.stringify({ p: p }) }), j = null;
    try { j = await r.json(); } catch (_) {}
    if (!r.ok || !j || !j.code) { var e = new Error(String((j && j.message) || 'ما وصل الجواب. اكبس مرّة تانية').replace(/^GMT: /, '')); e.sure = r.status >= 400 && r.status < 500; throw e; }
    return j.code;
  }
  function intake(o) {
    o = o || {}; var br = String(o.branch || '').replace(/ — /g, ' '), by = String(o.by || ''), code = '', unsure = false, x = null;
    var fld = function (k, t, a) { return '<label for="ri-' + k + '" style="display:block;font-weight:800;font-size:14px;margin:12px 0 4px">' + t + '</label>' + (k === 'problem' ? '<textarea id="ri-problem" rows="3" maxlength="2000" style="' + IN + '"></textarea>' : '<input id="ri-' + k + '" ' + (a || '') + ' autocomplete="off" style="' + IN + '">'); };
    var w = g.GMTModal.open({ id: 'gmt-repair-in', title: 'استلام جهاز للصيانة', size: 'md' });
    w.setBody('<div data-ri-form>' + fld('name', 'اسم الزبون', 'maxlength="80"') + fld('phone', 'رقم الجوال', 'type="tel" inputmode="tel" dir="ltr" maxlength="20"') + fld('device', 'نوع الجهاز', 'maxlength="120" placeholder="Canon 700D"') + fld('serial', 'الرقم التسلسلي (إذا موجود)', 'dir="ltr" maxlength="40"') + fld('problem', 'شو العطل؟') + fld('extras', 'شو استلمت معه؟', 'maxlength="300" placeholder="شاحن، بطارية، شنتة"') +
      '<label style="display:flex;gap:9px;align-items:center;font-weight:800;margin-top:12px;min-height:44px"><input type="checkbox" id="ri-us" style="width:20px;height:20px;flex:0 0 20px">الجهاز مشترى من عنّا</label>' +
      '<div data-ri-err role="alert" style="color:#b91c1c;font-weight:800;font-size:14px;min-height:20px;margin-top:6px"></div><button type="button" data-ri-save style="' + B1 + ';width:100%;font-size:15px">سجّل الاستلام</button>' + (o.list ? '<button type="button" data-ri-list style="' + B2 + ';width:100%;margin-top:8px">أجهزة استلمتها النقطة</button>' : '') + '</div>');
    var q = function (s) { return w.body.querySelector(s); }, v = function (k) { return q('#ri-' + k).value.trim(); };
    function same(y, p) { return dig(y.phone).slice(-9) === dig(p.phone).slice(-9) && y.device === p.device && y.problem === p.problem && Date.now() - new Date(y.created_at) < 36e5; }
    function done() {
      w.setBody('<div data-ri-done style="text-align:center;padding:6px 0 12px"><div style="font-weight:800">انسجّل الاستلام، رقم الطلب</div><div dir="ltr" style="font-size:28px;font-weight:900;margin:6px 0">' + esc(x.code) + '</div><div style="font-weight:700;color:#334155;overflow-wrap:anywhere">' + esc(x.device) + ' · ' + esc(x.name) + '</div></div>' +
        '<div style="display:grid;gap:8px"><button type="button" data-ri-p="in" style="' + B1 + '">اطبع إيصال الاستلام للزبون</button><button type="button" data-ri-p="tag" style="' + B2 + '">اطبع ورقة للجهاز</button><button type="button" data-ri-wa style="' + B2 + '">ابعت رسالة واتساب للزبون</button><button type="button" data-ri-new style="' + B2 + '">جهاز تاني</button></div>');
    }
    w.body.addEventListener('click', async function (e) {
      var b = e.target.closest('button'); if (!b || b.disabled) return;
      if (b.hasAttribute('data-ri-list')) { w.close(); open({ branch: br }); return; }
      if (b.hasAttribute('data-ri-new')) { w.close(); intake(o); return; }
      if (b.hasAttribute('data-ri-wa')) { g.open('https://wa.me/' + wa(x) + '?text=' + encodeURIComponent(msg(x)), '_blank', 'noopener'); return; }
      if (b.dataset.riP) { b.disabled = true; try { await printSlip(x, b.dataset.riP); } catch (er) { say(er.message, 'err'); } b.disabled = false; return; }
      if (!b.hasAttribute('data-ri-save')) return;
      var E = q('[data-ri-err]'), p = { name: v('name'), phone: v('phone'), device: v('device'), serial: v('serial'), problem: v('problem'), extras: v('extras'), from_us: q('#ri-us').checked };
      var miss = p.name.length < 2 ? ['name', 'اكتب اسم الزبون'] : dig(p.phone).length < 9 ? ['phone', 'رقم الجوال ناقص'] : p.device.length < 2 ? ['device', 'اكتب نوع الجهاز'] : p.problem.length < 5 ? ['problem', 'اكتب شو العطل بكلمتين عالأقلّ'] : null;
      if (miss) { E.textContent = miss[1]; q('#ri-' + miss[0]).focus(); return; }
      E.textContent = ''; b.disabled = true; b.textContent = 'لحظة…';
      try {
        if (!code && unsure) { var f = (await rpc('list', { phone9: dig(p.phone).slice(-9) })).filter(function (y) { return same(y, p); })[0]; if (f) code = f.code; unsure = false; }
        if (!code) { try { code = await create(p); } catch (er) { unsure = !er.sure; throw er.sure || er.message.indexOf('ما وصل') === 0 ? er : new Error('انقطع النت. اكبس «سجّل الاستلام» مرّة تانية، وما رح يتسجّل مرّتين'); } }
        w.body.querySelectorAll('[data-ri-form] input,[data-ri-form] textarea').forEach(function (n) { n.disabled = true; });   /* انسجّل ⇐ ما بيتعدّل من هون */
        var all = await rpc('list', { code: code }), y = all.filter(function (z) { return z.code === code; })[0]; if (!y) throw new Error('انسجّل الطلب ' + code + ' بس ما قدرت أفتحه. اكبس مرّة تانية');
        if (y.status === 'new') y = Object.assign(y, await rpc('set', { id: y.id, status: 'received', note: AT + (br || 'الإدارة') + (by ? ' — ' + by : '') }));
        x = y; done(); if (m) { L = all; draw(); }
      } catch (er2) { E.textContent = (code ? 'الطلب ' + code + ' انسجّل، وباقي خطوة: ' : '') + er2.message; b.disabled = false; b.textContent = code ? 'كمّل' : 'سجّل الاستلام'; }
    });
    setTimeout(function () { try { q('#ri-name').focus(); } catch (_) {} }, 250);
  }
  async function open(o) {
    BR = (o && o.branch) || '';
    m = g.GMTModal.open({ id: 'gmt-repairs', title: 'طلبات الصيانة', size: 'md', onClose: function () { m = null; } }); m.setBody('<div style="padding:26px;text-align:center;font-weight:700;color:#5b6472">لحظة…</div>');
    try { L = await rpc('list'); if (m) draw(); } catch (e) { if (m) m.setBody('<div role="alert" style="padding:20px;text-align:center;font-weight:800;color:#b91c1c">' + esc(e.message) + '</div>'); }
  }
  g.GMTRepairs = { ruleOf: ruleOf, open: open, intake: intake, reportText: reportText, message: msg, wa: wa };
  function boot() { if (/[?&]repairs=1/.test(g.location.search)) setTimeout(open, 1500); }
  if (doc.readyState === 'complete') boot(); else g.addEventListener('load', boot);
})(window);
