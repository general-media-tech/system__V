/* ═════════════════════════════════════════════════════════════════════
   gmt-euparcels.js — «📦 شحناتي بأوروبا»: كلّ قطعة بتشتريها فرادى من أوروبا (Kleinanzeigen/eBay) برقم تتبّعها وسعرها باليورو وحالتها،
   ومربوطة بفاتورة التجميع الأوروبية (import_log · inv_type='germany') اللي بتنشحن لسوريا لمّا تتعبّى. جدول gmt_eu_parcels.
   لا حذف: الإلغاء بالحالة مع سبب.
   صافٍ (يُختبر): carrierOf · trackUrl · eurTotal · summary    واجهة: loadAll() · open({ invoices(), onOpenInv(id) })
   ═════════════════════════════════════════════════════════════════════ */
(function (g) {
  'use strict';
  /* (SH-D08n) رسالة خطأ عربية موحّدة — GMTApiErr إن توفّر، وإلّا النصّ الأصلي */
  function emsg(e) { try { if (window.GMTApiErr && GMTApiErr.say) return GMTApiErr.say(e); } catch (_) {} return (e && e.message) || String(e || ''); }
  if (g.GMTEuParcels) return;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var STATUS = {
    bought: ['🛒 اشتريتها', '#f1f5f9', '#334155'], shipped: ['📤 انبعتت', '#e0f2fe', '#075985'], transit: ['🚚 بالطريق', '#e0e7ff', '#0f172a'],
    pickup: ['🏪 بمحطّة الاستلام', '#fef3c7', '#92400e'], delivered: ['📬 سلّمتها الشركة', '#ecfeff', '#155e75'], arrived: ['✅ وصلتني', '#dcfce7', '#166534'], problem: ['⚠️ مشكلة', '#fee2e2', '#991b1b'], cancelled: ['✖️ ملغاة', '#e5e7eb', '#6b7280']
  };
  var CARRIERS = { hermes: 'Hermes', dhl: 'DHL', dpd: 'DPD', gls: 'GLS', ups: 'UPS', post: 'Deutsche Post', other: 'غيرها' };
  var SOURCES = { kleinanzeigen: 'Kleinanzeigen', ebay: 'eBay', shop: 'متجر', other: 'غيره' };
  /* (PUR-D14c) رقم ١٤ خانة وحده ما بيميّز Hermes عن DPD؛ نصّ البائع هو المرجع إذا ذكر الشركة. */
  /* (T1) مصدر واحد لقرائن اسم الشركة بالنصّ — '' إذا ما ذُكرت شركة (gmt-poship.carrierHint بيستعمله) */
  function hint(ctx) {
    var c = String(ctx || '');
    if (/\bdpd\b/i.test(c)) return 'dpd';
    if (/hermes/i.test(c)) return 'hermes';
    if (/\bdhl\b|deutsche\s+post/i.test(c)) return 'dhl';
    if (/\bgls\b/i.test(c)) return 'gls';
    if (/\bups\b/i.test(c)) return 'ups';
    return '';
  }
  function carrierOf(t, ctx) {
    var hh = hint(ctx);
    if (hh) return hh;
    t = String(t || '').replace(/\s+/g, '');
    if (/^1Z[0-9A-Z]{16}$/i.test(t)) return 'ups';
    if (/^\d{14}$/.test(t)) return 'hermes';
    if (/^(00)?\d{18,20}$/.test(t) || /^JJD\d+/i.test(t)) return 'dhl';
    if (/^\d{11}$/.test(t)) return 'gls';
    if (/^\d{12}$/.test(t)) return 'dhl';   /* (PUR-F40) DHL Paket ١٢ رقم — مثل 358110318601 عندنا */
    return 'other';
  }
  function carrierWarning(tracking, carrier, ctx) {
    return /^\d{14}$/.test(String(tracking || '').replace(/\s+/g, '')) && carrier === 'hermes' && !/hermes/i.test(String(ctx || ''));
  }
  var URLS = {
    hermes: 'https://www.myhermes.de/empfangen/sendungsverfolgung/sendungsinformation#', dhl: 'https://www.dhl.de/de/privatkunden/pakete-empfangen/verfolgen.html?piececode=',
    dpd: 'https://tracking.dpd.de/status/de_DE/parcel/', gls: 'https://gls-group.com/DE/de/paketverfolgung?match=', ups: 'https://www.ups.com/track?tracknum=',
    post: 'https://www.deutschepost.de/de/s/sendungsverfolgung.html?piececode='
  };
  /* (A1916 «ما في مكان لوضع رابط التتبع») رابط تتبّع من البائع ⇒ بنطلّع الرقم والشركة منه (صافٍ) */
  function fromLink(u) {
    var t = String(u || '').trim(), m;
    if (!/^https?:\/\//i.test(t)) return null;
    var host = ''; try { host = new URL(t).hostname.toLowerCase(); } catch (_) { return null; }
    var carrier = /(^|\.)dhl\./.test(host) ? 'dhl' : /hermes/.test(host) ? 'hermes' : /dpd\./.test(host) ? 'dpd' : /gls-/.test(host) || /(^|\.)gls\./.test(host) ? 'gls' : /ups\./.test(host) ? 'ups' : '';
    var q = ''; try { q = new URL(t).search; } catch (_) {}
    m = q.match(/[?&](?:idc|piececode|tracking-?id|trackingNumber|tracking_?no|trackingNo|parcelno|trackNr|tracknum|number|no|id|code|sendungsnummer|barcode)=([A-Za-z0-9]{8,40})/i);
    if (!m) m = t.split(/[?#]/)[0].match(/\/([A-Za-z0-9]{10,40})\/?$/);
    return m ? { number: m[1], carrier: carrier } : (carrier ? { number: '', carrier: carrier } : null);
  }
  function trackUrl(carrier, tracking, own) { if (/^https?:\/\//i.test(String(own || ''))) return String(own); var n = String(tracking || '').replace(/\s+/g, ''); if (!n || !URLS[carrier]) return ''; return URLS[carrier] + encodeURIComponent(n); }
  function num(v) { var x = Number(v); return isFinite(x) ? x : 0; }
  function r2(x) { return Math.round(x * 100) / 100; }
  function eurTotal(p) { p = p || {}; return r2(num(p.eur_price) + num(p.eur_protection) + num(p.eur_shipping) - num(p.eur_discount)); }
  /* (B1904 «شحنات ما اعطوني تحديث … اكتب النواقف فوق») شحنة مفتوحة بلا تحديث فعلي من شركة الشحن:
     ما في فحص أبداً · أو ما في حدث جديد من >٤٨ ساعة (بالطريق/انبعتت) · أو «لسّا ما في معلومات» · أو ما في رقم تتبّع */
  function stallWhy(s) {
    if (!isOpen(s)) return '';
    var t = String(s.tracking || '').trim(), e = s.auto_event || {}, code = s.auto_code || e.code || '', H = 3600e3, now = Date.now();
    /* (A1916 «بسجّل المشتريات وما معي رقم تتبّع ⇒ كلّ ٢٤ ساعة تنبيه … ورابط الشراء أرجع أدخل عليه وأشوف حطّوا رقم ولا لا») اشتريتها وبلا رقم أكتر من ٢٤ ساعة ⇒ تنبيه دائم بالقائمة لحدّ ما ينكتب الرقم */
    if (!t && s.status === 'bought') { var cr = Date.parse(s.created_at || ''); if (!isFinite(cr)) cr = Date.parse(String(s.bought_at || '') + 'T00:00:00Z'); if (!isFinite(cr) || now - cr <= 24 * H) return '';
      var hrs = Math.floor((now - cr) / H); return 'بلا رقم تتبّع من ' + (hrs < 48 ? hrs + ' ساعة' : Math.floor(hrs / 24) + ' يوم') + (/^https?:\/\//i.test(String(s.item_url || '')) ? ' — افتح رابط الإعلان وشوف إذا البائع حطّ رقم' : ' — حطّ رابط الإعلان وراجعه'); }
    if (!t) return 'ما في رقم تتبّع';
    if (!s.auto_checked_at) return 'ما انفحصت لسّا';
    var ev = Date.parse(e.event_at || ''), ck = Date.parse(s.auto_checked_at);
    if ((code === 'NotFound' || code === 'Registered') && s.carrier === 'dhl') return 'DHL ما عم تعطي النظام حالتها (ناقص مفتاح DHL الرسمي) فما بيوصلك إشعار عنها — افتح 🔎 تتبّع وشوفها بإيدك';
    if (code === 'NotFound' || code === 'Registered') return 'لسّا ما في معلومات عند شركة الشحن' + (isFinite(ck) ? ' (آخر فحص ' + relT(s.auto_checked_at) + ')' : '');
    if (isFinite(ev) && now - ev > 48 * H && (s.status === 'transit' || s.status === 'shipped')) return 'آخر حدث قبل ' + Math.round((now - ev) / H / 24 * 10) / 10 + ' يوم';
    if (isFinite(ck) && now - ck > 6 * H) return 'التتبّع ما انفحص من ' + Math.round((now - ck) / H) + ' س';
    return '';
  }
  /* (PUR-F102 · سجلّ 3230) شحنة DHL ساكتة من 3 أيام أو أكتر: ما في إشعار بيجي عنها ⇒ بتطلع بـ«لازم تتصرّف» لحالها. بيرجّع عدد الأيام أو 0 */
  function dhlQuiet(s) {
    var code = s.auto_code || (s.auto_event || {}).code || '';
    if (s.carrier !== 'dhl' || !String(s.tracking || '').trim() || ['bought', 'shipped', 'transit'].indexOf(s.status) < 0 || (code && code !== 'NotFound' && code !== 'Registered')) return 0;
    var d = daysSince(s.bought_at || s.created_at); return d != null && d >= 3 ? d : 0;
  }
  function isOpen(s) { return s.status !== 'arrived' && s.status !== 'cancelled'; }
  function summary(list) {
    var o = { open: 0, arrived: 0, problem: 0, eurOpen: 0, eurAll: 0 };
    (list || []).forEach(function (s) {
      var t = num(s.eur_total != null ? s.eur_total : eurTotal(s));
      if (isOpen(s)) { o.open++; o.eurOpen += t; }
      if (s.status === 'arrived') o.arrived++;
      if (s.status === 'problem') o.problem++;
      if (s.status !== 'cancelled') o.eurAll += t;
    });
    o.eurOpen = r2(o.eurOpen); o.eurAll = r2(o.eurAll); return o;
  }
  function today() { try { if (g.GMTClock && GMTClock.today) return GMTClock.today(); } catch (_) {} var d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); }
  function daysSince(d) { if (!d) return null; return Math.floor((new Date(today() + 'T00:00:00Z') - new Date(String(d).slice(0, 10) + 'T00:00:00Z')) / 864e5); }
  function fmt(x) { return String(r2(num(x))); }
  function money2(x) { return r2(num(x)).toFixed(2); }

  /* ═══ (PUR-F24 م٦ · seq B1518) «الواجهه تحتاج الى كثير تحسينات … القراءه والسهوله … الفكري … الميزات» ═══ */
  /* مراحل الطرد ⇐ شريط تقدّم */
  var STEPS = [['bought', 'اشتريت'], ['shipped', 'انبعتت'], ['transit', 'بالطريق'], ['pickup', 'وصل/للاستلام'], ['arrived', 'وصلتني']];
  function stageOf(st) { if (st === 'delivered') st = 'pickup'; for (var i = 0; i < STEPS.length; i++) if (STEPS[i][0] === st) return i; return -1; }
  /* ترجمة أحداث Hermes/DHL الألمانية للعربي — الترتيب مهمّ (الأخصّ أوّل) · فاضي = ما عرفناه (بيبيّن الأصل) */
  var DE = [
    [/liegt (?:im|in der|in einer)\s+(?:Hermes\s+)?(?:PaketShop|Paketshop|Filiale|Packstation)\s+(.+?)\s+(?:max\.?|maximal|bis zu)\s*(\d+)\s*Werktage/i, function (m) { return 'ناطرك بنقطة الاستلام «' + m[1].replace(/[,.]\s*$/, '') + '» — استلمه خلال ' + m[2] + ' أيام شغل'; }],
    [/vom Empf[äa]nger (?:im \S+ )?abgeholt|durch den Empf[äa]nger abgeholt/i, 'انستلم من نقطة الاستلام ✅'],
    [/zur Abholung bereit|abholbereit|liegt .*(?:PaketShop|Paketshop|Filiale|Packstation)/i, 'جاهز بنقطة الاستلام'],
    [/nicht zugestellt|konnte nicht|Zustellversuch|nicht angetroffen/i, 'ما قدروا يسلّموه ⚠️'],
    [/zur[üu]ck an den Absender|R[üu]cksendung|zur[üu]ckgeschickt|Retoure/i, 'راجع للبائع ⚠️'],
    [/Zustellfahrzeug|in (?:der )?Zustellung|wird heute zugestellt|zur Zustellung/i, 'طالع للتوصيل اليوم 🚚'],
    [/zugestellt|ausgeliefert|[üu]bergeben/i, 'انسلّم ✅'],
    [/in\s+(.+?)\s+f[üu]r den Weiterversand vorbereitet/i, function (m) { return 'انجهّز بـ ' + m[1] + ' ليكمّل الطريق'; }],
    [/Start-Paketzentrum/i, 'انعالج بمركز الطرود (أوّل الطريق)'],
    [/Ziel-Paketzentrum/i, 'وصل لآخر مركز طرود قبل التوصيل'],
    [/Zustellbasis|Zustelldepot/i, 'وصل لمركز التوصيل بالمنطقة'],
    [/Logistik-?Center|Verteilzentrum|Paketzentrum|Sortierzentrum|Depot|sortiert/i, 'انفرز بمركز شركة الشحن'],
    [/aus dem PaketShop abgeholt|beim Absender abgeholt|wurde abgeholt/i, 'شركة الشحن أخدت الطرد وبلّش طريقه'],
    [/abgegeben|eingeliefert/i, 'البائع سلّم الطرد لشركة الشحن'],
    [/elektronisch angek[üu]ndigt|Auftragsdaten|Sendungsdaten/i, 'البائع سجّل الشحنة — لسّا ما سلّم الطرد'],
    [/umgeleitet|weitergeleitet/i, 'انحوّل لعنوان أو محلّ تاني'],
    [/Zoll|Grenze/i, 'بالجمرك'],
    [/unterwegs|auf dem Weg|Transport/i, 'بالطريق']];
  function arEvent(txt) {
    txt = String(txt || '').trim(); if (!txt || /[؀-ۿ]/.test(txt)) return txt;
    for (var i = 0; i < DE.length; i++) { var m = DE[i][0].exec(txt); if (m) return typeof DE[i][1] === 'function' ? DE[i][1](m) : DE[i][1]; }
    return '';
  }
  /* أيام الشغل بألمانيا (الإثنين–السبت) */
  function addWorkdays(d, n) { var x = new Date(String(d).slice(0, 10) + 'T12:00:00Z'); if (isNaN(x)) return ''; var k = 0; while (k < n) { x.setUTCDate(x.getUTCDate() + 1); if (x.getUTCDay() !== 0) k++; } return x.toISOString().slice(0, 10); }
  function daysTo(d) { if (!d) return null; return Math.round((new Date(String(d).slice(0, 10) + 'T00:00:00Z') - new Date(today() + 'T00:00:00Z')) / 864e5); }
  /* نقطة الاستلام: المحلّ + آخر يوم (من نصّ الحدث) */
  function pickupInfo(txt, at) {
    var m = /liegt (?:im|in der|in einer)\s+(?:Hermes\s+)?(?:PaketShop|Paketshop|Filiale|Packstation)\s+(.+?)\s+(?:max\.?|maximal|bis zu)\s*(\d+)\s*Werktage/i.exec(String(txt || ''));
    if (!m) return null;
    var shop = m[1].replace(/[,.]\s*$/, '').trim(), days = Number(m[2]), until = at ? addWorkdays(at, days) : '';
    return { shop: shop, days: days, until: until, left: until ? daysTo(until) : null, map: 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(shop) };
  }
  /* (B1518) مراجع داخلية (seq/B1234) ما بتنعرض للمالك */
  function cleanTxt(t) { return String(t || '').replace(/\s*(?:·\s*)?\(?\s*(?:seq\s*)?[AB]\d{3,4}(?:\s*\(\s*[AB]\d{3,4}\s*\))?\s*\)?/g, '').replace(/\s*(?:من|·)\s*$/, '').trim(); }
  function ago(d) { var n = daysSince(d); if (n == null) return ''; return n <= 0 ? 'اليوم' : n === 1 ? 'مبارح' : n === 2 ? 'من يومين' : 'من ' + n + ' أيام'; }

  /* ── القاعدة ── */
  function db() { var M = g.GMT_DB && g.GMT_DB.MAIN; if (M && M.url) return M; if (g.SB && g.KEY) return { url: g.SB, key: g.KEY }; throw new Error('إعدادات القاعدة غير محمّلة'); }
  async function req(method, path, body, prefer) {
    var M = db(), h = { apikey: M.key, Authorization: 'Bearer ' + M.key, 'Content-Type': 'application/json', Prefer: prefer || 'return=representation' };
    var r = await fetch(M.url + '/rest/v1/' + path, { method: method, headers: h, body: body == null ? undefined : JSON.stringify(body), cache: 'no-store' });
    if (!r.ok) { var t = ''; try { t = await r.text(); } catch (_) {} throw new Error('HTTP ' + r.status + (t ? ' · ' + t.slice(0, 160) : '')); }
    var s = await r.text(); return s ? JSON.parse(s) : null;
  }
  function who() { try { return (g.GMTRole && GMTRole.name && GMTRole.name()) || localStorage.getItem('gmt_operator_name') || ''; } catch (_) { return ''; } }
  var LIST = [];
  var LOADERR = '';   /* (B1544 «ليش فارغة؟») فشل التحميل ≠ «ما في قطع» */
  /* (A1916 «دوماً رمز المستلم البريدي لـDHL») الافتراضي من gmt_settings.eu_default_recipient_zip (خاصّ بالقاعدة — مو بالكود) */
  var DEFAULT_ZIP = '';
  function loadDefaultZip() { return req('GET', 'gmt_settings?key=eq.eu_default_recipient_zip&select=value').then(function (r) { DEFAULT_ZIP = String(r && r[0] && r[0].value || '').trim(); }).catch(function () {}); }
  /* (PUR-F40 · المالك ٢١ ك١ «غيّرها إنت تلقائياً») رقم تتبّع + شركة «غيرها»/فاضية + الشكل بيدلّ على شركة ⇒ بنعيّنها لحالنا (مرّة لكلّ قطعة بالجلسة) + سجلّ */
  var AUTOC = {}, REPAINT = null;
  function autoCarriers() {
    LIST.forEach(function (x) {
      if (!x || AUTOC[x.id] || !String(x.tracking || '').trim() || x.status === 'cancelled' || (x.carrier && x.carrier !== 'other')) return;
      var cg = carrierOf(x.tracking, [x.title, x.note, x.status_note].join(' ')); if (!cg || cg === 'other') return;
      AUTOC[x.id] = 1;
      req('PATCH', 'gmt_eu_parcels?id=eq.' + encodeURIComponent(x.id) + '&carrier=eq.' + encodeURIComponent(x.carrier || 'other'), { carrier: cg, updated_at: new Date().toISOString(), updated_by: (who() || 'تلقائي') + ' (شركة تلقائياً)' }).then(function (r) {
        if (r && r.length) { x.carrier = cg; audit({ action: 'eu_parcel_carrier', entity: 'gmt_eu_parcels', entityId: String(x.id), entityName: x.title, field: 'شركة الشحن', oldValue: 'other', newValue: cg + ' (تلقائي)' }); try { if (REPAINT) REPAINT(); } catch (_) {} }
      }).catch(function () {});
    });
  }
  async function loadAll() { loadDefaultZip(); var e0 = null, rows = await req('GET', 'gmt_eu_parcels?select=*&order=created_at.desc&limit=2000').catch(function (e) { e0 = e; return null; }); if (rows) { LIST = rows; LOADERR = ''; autoCarriers(); } else LOADERR = (e0 && e0.message) || 'تعذّر الاتصال'; return LIST; }
  function ask(msg, def) { return g.GMTAsk && GMTAsk.prompt ? GMTAsk.prompt(msg, { value: def == null ? '' : String(def) }) : Promise.resolve(g.prompt(msg, def == null ? '' : String(def))); }
  /* (SH-Y02) سبب إلزامي بكبسة */
  function askWhy(msg) { return g.GMTAsk && GMTAsk.prompt ? GMTAsk.prompt(msg, { title: 'سبب الإلغاء', must: true, suggest: ['انلغى من البائع', 'انطلب بالغلط', 'مكرّر', 'رجّعوا المصاري'] }) : ask(msg); }
  function sure(msg) { return g.GMTAsk && GMTAsk.confirm ? GMTAsk.confirm(msg) : Promise.resolve(g.confirm(msg)); }
  /* (B1541 · المالك B1541 «الادمن بس بيحقله») الاستلام = للأدمن بس */
  function isAdm() { try { return !!(g.GMTRole && GMTRole.isAdmin && GMTRole.isAdmin()); } catch (_) { return false; } }
  function toast(m, k) { if (typeof g.toast === 'function') g.toast(m, k); }
  /* (SH-F10) السجلّ بيقول شو تغيّر بالقطعة: الخانة · قبل · بعد */
  var EF_AR = { title: 'الاسم', status: 'الحالة', tracking: 'رقم التتبّع', carrier: 'شركة الشحن', source: 'المصدر', seller: 'البائع', item_url: 'رابط القطعة', track_url: 'رابط التتبّع', status_note: 'ملاحظة الحالة', recipient_zip: 'الرمز البريدي', eur_price: 'السعر €', eur_protection: 'الحماية €', eur_shipping: 'الشحن €', eur_discount: 'الخصم €', invoice_id: 'الفاتورة', bought_at: 'تاريخ الشراء', note: 'الملاحظة', cancel_reason: 'سبب الإلغاء' };
  function stName(k) { return (STATUS[k] || [k || ''])[0]; }
  function efText(ch, o) { return Object.keys(ch).filter(function (k) { return EF_AR[k]; }).map(function (k) { var x = o ? o[k] : null; return EF_AR[k] + ': ' + (x == null || x === '' ? '—' : k === 'status' ? stName(x) : k === 'carrier' ? (CARRIERS[x] || x) : k === 'source' ? (SOURCES[x] || x) : String(x).slice(0, 80)); }).join(' · '); }
  function audit(a) { try { g.GMTAudit && GMTAudit.log(a); } catch (_) {} }
  function byNewest(a, b) { return String(b.created_at || '') < String(a.created_at || '') ? -1 : String(b.created_at || '') > String(a.created_at || '') ? 1 : 0; }

  /* ── تفكيك لقطع + صور الوصول: صافي ── */
  var KINDS = { actual: 'القطعة الفعلية', contents: 'المحتويات/الملحقات', box: 'العلبة', details: 'تفاصيل/عيوب' };
  function arr(v) { if (typeof v === 'string') { try { v = JSON.parse(v); } catch (_) { v = null; } } return Array.isArray(v) ? v : []; }
  function parts(s) { return arr(s && s.parts); }
  /* (PUR-R11b/c · س1534) حقول البحث من مكان واحد: البحث بيدوّر فيها، وشارة «تطابق» بتقول من وين طلع الطرد */
  function searchFields(s, invById) {
    s = s || {}; var inv = s.invoice_id != null ? (invById || {})[String(s.invoice_id)] : null;
    var F = [['', s.title], ['التتبّع', s.tracking], ['البائع', s.seller], ['الملاحظة', s.note], ['الشركة', s.carrier && s.carrier !== 'other' ? s.carrier + ' ' + (CARRIERS[s.carrier] || '') : ''],
      ['الفاتورة', s.invoice_id != null ? '#' + s.invoice_id + ' ' + String(inv && inv.inv_number || '') : '']];
    parts(s).forEach(function (p) { p = p || {}; F.push(['قطعة مفكّكة: ' + String(p.name || p.pname || '').slice(0, 24), String(p.name || '') + ' ' + String(p.pname || '')]); });
    F.push(['الحالة', STATUS[s.status] ? STATUS[s.status][0].replace(/^[^\u0621-\u064Aa-z]+/i, '') : ''], ['المصدر', s.source && s.source !== 'other' ? s.source + ' ' + (SOURCES[s.source] || '') : '']);
    return F.map(function (f) { return [f[0], String(f[1] == null ? '' : f[1]).toLowerCase()]; });
  }
  function searchText(s, invById) { return searchFields(s, invById).map(function (f) { return f[1]; }).filter(Boolean).join(' \n '); }
  function matchWhy(s, q, invById) {
    q = String(q || '').trim().toLowerCase(); if (!q) return [];
    var F = searchFields(s, invById); if (F[0][1].indexOf(q) >= 0) return [];   /* العنوان ظاهر أصلاً */
    return F.slice(1).filter(function (f) { return f[1].indexOf(q) >= 0; }).map(function (f) { return f[0]; }).slice(0, 3);
  }
  function tplKey(s) {
    var it = arr(s && s.items)[0];
    if (it && it.product_id) return 'p:' + it.product_id;
    return 't:' + String((s && s.title) || '').toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim();
  }
  function cleanPart(p) { return { name: String(p.name || '').trim(), pname: p.pname || '', product_id: p.product_id || null, barcode: p.barcode || '', qty: num(p.qty) || 1, sale: p.sale === '' || p.sale == null ? 0 : num(p.sale), pct: p.pct === '' || p.pct == null ? 0 : num(p.pct) }; }
  function distribute(rows) {
    var w = rows.map(function (r) { return num(r.sale) * (num(r.qty) || 1); }), sum = w.reduce(function (a, b) { return a + b; }, 0);
    if (!(sum > 0)) return false;
    var acc = 0; rows.forEach(function (r, i) { if (i === rows.length - 1) r.pct = r2(100 - acc); else { r.pct = r2(w[i] / sum * 100); acc = r2(acc + r.pct); } });
    return true;
  }
  function validUrl(u) { return /^https?:\/\//i.test(String(u || '')); }

  /* ── الواجهة ── */
  var BTN = 'border:1.5px solid #e5e7eb;background:#fff;border-radius:10px;padding:5px 9px;font:inherit;font-size:12px;font-weight:800;cursor:pointer';
  var INP = 'border:1.5px solid #e5e7eb;border-radius:10px;padding:7px 9px;font:inherit;font-size:13px;width:100%;box-sizing:border-box;min-width:0';
  var LBL = 'font-size:11.5px;font-weight:800;min-width:0';
  function opts(map, cur) { return Object.keys(map).map(function (k) { return '<option value="' + k + '"' + (cur === k ? ' selected' : '') + '>' + esc(Array.isArray(map[k]) ? map[k][0] : map[k]) + '</option>'; }).join(''); }
  /* (seq B1492) «بكل فاتوره بحدد متوسط سعر الصرف · هو على اساسها بيحدد سعر مشترياته» — السعر من الفاتورة (import_log.eur_rate) */
  /* (B1541) بلا سعر افتراضي — رقم مفترض ما بيدخل حساب: 0 = «سعر الصرف ناقص» */
  function rateOf(inv) { var r = Number(inv && inv.eur_rate); return r > 0 ? r : 0; }
  /* (seq B1493) «بحتفظ بسعر شراء الاصلي … لحتى اعرف اقارن لما اشتري المرات القادمه» — نفس القطعة اشتريتها قبل؟ */
  function toks(t) { return String(t || '').toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/).filter(function (w) { return w.length >= 2 && !/^(mit|und|the|for|ohne|body|only|neu|new|leerer|leer)$/.test(w); }); }
  function similar(list, title, skipId) {
    var a = toks(title); if (!a.length) return [];
    var need = a.length === 1 ? 1 : 2;
    return (list || []).filter(function (x) { if (!x || String(x.id) === String(skipId) || x.status === 'cancelled') return false; var b = toks(x.title); return a.filter(function (w) { return b.indexOf(w) >= 0; }).length >= need; })
      .sort(function (x, y) { return String(y.bought_at || '').localeCompare(String(x.bought_at || '')); }).slice(0, 3);
  }
  function histHTML(list, title, skipId) {
    var L = similar(list, title, skipId); if (!L.length) return '';
    return '<div style="background:#eff6ff;border-radius:10px;padding:6px 9px;font-size:11.5px;font-weight:800;color:#1e3a8a">📊 اشتريت قبل:' + L.map(function (x) {
      return '<div>• ' + esc(x.title) + ' — سعر البائع <b>' + fmt(x.eur_price) + '€</b> · واصل ' + fmt(eurTotal(x)) + '€' + (x.bought_at ? ' · ' + esc(String(x.bought_at).slice(0, 10)) : '') + '</div>';
    }).join('') + '</div>';
  }
  function invName(inv) { return (globalThis.GMTPoName?GMTPoName.of(inv):(inv.inv_number||'#'+inv.id)); }
  function breakdown(s) {
    var p = [fmt(s.eur_price)]; if (num(s.eur_protection)) p.push('+ حماية ' + fmt(s.eur_protection)); if (num(s.eur_shipping)) p.push('+ شحن ' + fmt(s.eur_shipping)); if (num(s.eur_discount)) p.push('− خصم ' + fmt(s.eur_discount));
    return p.join(' ') + ' = ' + fmt(s.eur_total != null ? s.eur_total : eurTotal(s)) + '€';
  }
  function relT(t) {
    var ms = Date.parse(t); if (!isFinite(ms)) return '';
    var m = Math.round((Date.now() - ms) / 60000), ar = function (n) { return String(n).replace(/\d/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[d]; }); };
    if (m < 1) return 'هلّق'; if (m < 60) return 'قبل ' + ar(m) + ' د'; if (m < 1440) return 'قبل ' + ar(Math.round(m / 60)) + ' س';
    return String(t).slice(5, 16).replace('T', ' ');
  }
  /* (B1518) سطر الحدث: عربي واضح + الوقت · الأصل الألماني تحت «الأصل» */
  function autoLine(s) {
    if (!s.auto_status && !s.auto_checked_at) return '';
    var e = s.auto_event || {}, code = s.auto_code || e.code || '', de = cleanTxt(e.event || ''), ar = arEvent(de);
    if (code === 'Registered' || code === 'NotFound') ar = ar || (code === 'Registered' ? 'انضاف للتتبّع — أوّل معلومات بتوصل خلال دقايق' : 'لسّا ما في معلومات عند شركة الشحن');
    var col = code === 'Exception' || code === 'DeliveryFailure' ? '#b91c1c' : code === 'Delivered' ? '#15803d' : '#334155';
    var when = e.event_at ? relT(e.event_at) : '';
    if (s.status === 'pickup' && pickupInfo(e.event, e.event_at)) ar = '';   /* صندوق الاستلام فوق فيه كلّ شي — بلا تكرار */
    return '<div data-eu-auto style="margin-top:7px;background:#f8fafc;border-radius:10px;padding:6px 9px;min-width:0">' +
      (ar || s.status !== 'pickup' ? '<div style="font-size:12.5px;font-weight:800;color:' + col + ';word-break:break-word;overflow-wrap:anywhere">🤖 ' + esc(ar || s.auto_status || '—') + (e.place ? ' · ' + esc(e.place) : '') + '</div>' : '') +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;font-size:11px;color:#64748b;margin-top:2px">' + (when ? '<span>🕑 ' + esc(when) + '</span>' : '') + (s.auto_checked_at ? '<span>آخر فحص ' + esc(relT(s.auto_checked_at)) + '</span>' : '') +
      (de && de !== ar ? '<details data-eu-orig style="min-width:0"><summary style="cursor:pointer">النصّ الأصلي</summary><div dir="ltr" style="text-align:left;word-break:break-word;overflow-wrap:anywhere">' + esc(de) + '</div></details>' : '') + '</div></div>';
  }
  function stepper(s) {
    var i = stageOf(s.status); if (i < 0) return '';
    return '<div data-eu-steps style="display:flex;align-items:center;gap:0;margin:8px 0 2px;min-width:0">' + STEPS.map(function (x, k) {
      var on = k <= i, cur = k === i, c = s.status === 'arrived' ? '#16a34a' : '#0f172a';
      return (k ? '<div style="flex:1;height:3px;min-width:6px;background:' + (on ? c : '#e2e8f0') + '"></div>' : '') +
        '<div title="' + esc(x[1]) + '" style="display:flex;flex-direction:column;align-items:center;gap:2px;min-width:0"><span style="width:' + (cur ? 14 : 10) + 'px;height:' + (cur ? 14 : 10) + 'px;border-radius:99px;background:' + (on ? c : '#e2e8f0') + ';box-shadow:' + (cur ? '0 0 0 3px ' + (s.status === 'arrived' ? '#bbf7d0' : '#c7d2fe') : 'none') + '"></span>' +
        '<span style="font-size:9.5px;font-weight:' + (cur ? 900 : 700) + ';color:' + (on ? '#0f172a' : '#94a3b8') + ';white-space:nowrap">' + esc(x[1]) + '</span></div>';
    }).join('') + '</div>';
  }
  /* (B1518) «لازم تروح تستلمها»: المحلّ + آخر يوم + خريطة */
  function pickupBox(s) {
    if (s.status !== 'pickup') return '';
    var e = s.auto_event || {}, P = pickupInfo(e.event, e.event_at);
    if (!P) return '<div data-eu-pickup style="margin-top:7px;background:#fff;border:1.5px solid var(--gmt-warning,#b45309);border-radius:var(--u-r2,14px);padding:8px 10px;font-size:12.5px;font-weight:900;color:#92400e">📍 الطرد ناطرك بنقطة الاستلام — روح استلمه</div>';
    var urgent = P.left != null && P.left <= 2, left = P.left == null ? '' : P.left < 0 ? 'انتهت المهلة من ' + (-P.left) + ' يوم!' : P.left === 0 ? 'اليوم آخر يوم!' : 'باقي ' + P.left + ' أيام';
    return '<div data-eu-pickup style="margin-top:7px;background:#fff;border:1.5px solid ' + (urgent ? 'var(--u-brand,#D5001C)' : 'var(--gmt-warning,#b45309)') + ';border-radius:var(--u-r2,14px);padding:8px 10px;min-width:0">' +
      '<div style="font-size:13px;font-weight:900;color:' + (urgent ? '#991b1b' : '#92400e') + '">📍 روح استلمه' + (P.until ? ' قبل ' + esc(P.until.slice(8, 10) + '/' + P.until.slice(5, 7)) : '') + (left ? ' · ' + esc(left) : '') + '</div>' +
      '<div style="font-size:12px;font-weight:700;color:#334155;margin-top:3px;word-break:break-word;overflow-wrap:anywhere">🏪 ' + esc(P.shop) + '</div>' +
      '<a data-eu-map href="' + esc(P.map) + '" target="_blank" rel="noopener" style="' + BTN + ';display:inline-block;text-decoration:none;margin-top:5px">🗺️ عالخريطة</a></div>';
  }
  /* (PUR-F37 · المالك ٢١ ك١ «أبسط وأسهل وفيه كلّ شي وبنفس فلسفتنا») — نسخة ٣ على «الهوية البصرية ٢٫٠» (gmt-ui.css):
     • هويّة واحدة: أبيض + أحمر GMT للفعل الأساسي فقط · لا نيلي/تركواز/بنفسجي/أخضر ممتلئ
     • الحالة تُقال بأيقونة + نصّ + لون دلالي (✓ نجاح · ! تنبيه · ✕ خطأ) لا باللون وحده
     • بطاقة معلومات عمودين: تسمية رمادية صغيرة فوق قيمة عريضة (نمط الفاتورة ③) — وأحمر ممتلئ للإجراء الأهمّ فقط */
  var PILL = { bought: ['u-pill--quiet', '🛒 اشتريتها'], shipped: ['u-pill--quiet', '📤 انبعتت'], transit: ['u-pill--quiet', '🚚 بالطريق'], pickup: ['u-pill--warn', '! 🏪 بمحطّة الاستلام'],
    delivered: ['u-pill--warn', '! 📬 سلّمتها الشركة'], arrived: ['u-pill--ok', '✓ وصلتني'], problem: ['u-pill--danger', '✕ مشكلة'], cancelled: ['u-pill--quiet', '✕ ملغاة'] };
  var CARR_DOT = { hermes: '#0a67c2', dhl: '#e0a800', dpd: '#dc0032', gls: '#1d4ed8', ups: '#7c4a1d', post: '#d4a000' };
  var NUM = 'direction:ltr;unicode-bidi:isolate;font-variant-numeric:tabular-nums';
  function slimSteps(s) {
    var i = stageOf(s.status); if (i < 0) return '';
    var c = s.status === 'arrived' ? 'var(--gmt-success,#15803d)' : 'var(--u-ink,#0f1219)';
    return '<div data-eu-steps style="display:flex;gap:3px;margin-top:10px">' + STEPS.map(function (x, k) { return '<span title="' + esc(x[1]) + '" style="flex:1;height:4px;border-radius:99px;background:' + (k <= i ? c : '#e5e7eb') + '"></span>'; }).join('') + '</div>';
  }
  function cell(k, v, o) { o = o || {}; return '<div style="padding:10px 14px;' + (o.span ? 'grid-column:1/-1;' : '') + (o.top ? 'border-top:1px solid var(--u-border,#e5e7eb);' : '') + (o.sep ? 'border-inline-start:1px solid var(--u-border,#e5e7eb);' : '') + 'min-width:0"><div class="u-info__k">' + k + '</div><div class="u-info__v" style="' + (o.vs || '') + '">' + v + '</div></div>'; }
  /* ═══ (PUR-F70 · seq 2518) سيريال/IMEI القطعة عند الاستلام — بينكتب بسطرها بفاتورة التجميع (serials)، ومن هناك بيوصل لسجلّ الأجهزة لمّا توصل الفاتورة.
     السطر المدموج (٥ فلاشات) بيجمع كذا شحنة ⇒ الرقم معه parcel حتى نعرف أيّ شحنة إلها. الكراتين الفاضية وغير المربوط بمنتج ⇒ بلا زرّ */
  function serSpot(v, s) {
    var L = v && v.items_snapshot; if (typeof L === 'string') { try { L = JSON.parse(L); } catch (_) { L = null; } }
    if (!Array.isArray(L) || !s) return null;
    var id = String(s.id), pid = String((arr(s.items)[0] || {}).product_id || ''), hit = [];
    L.forEach(function (x, i) {
      var e = x && x.eur; if (!e || e.carved_from || e.from_combo || x.id == null || x.id === '' || Number(x.id) < 0 || /كرتون/.test(String(x.name || ''))) return;
      var one = String(e.from_parcel || '') === id, many = arr(e.from_parcels).some(function (q) { return String(q && typeof q === 'object' ? q.id : q) === id; });
      if (one || many) hit.push({ i: i, line: x, many: !one, pid: String(x.id) });
    });
    if (!hit.length) return null;
    var h = hit.filter(function (x) { return x.pid === pid; })[0] || hit[0], all = arr(h.line.serials);
    h.mine = h.many ? all.filter(function (x) { return x && String(x.parcel || '') === id; }) : all;
    h.rest = h.many ? all.filter(function (x) { return !(x && String(x.parcel || '') === id); }) : [];
    h.qty = h.many ? Math.max(1, Math.floor(num((arr(s.items)[0] || {}).qty)) || 1) : Math.max(1, Math.floor(num(h.line.qty)) || 1);
    return h;
  }
  function serCode(x) { return String(x && typeof x === 'object' ? x.code || '' : x || ''); }
  function serOpen(v) { return !!v && v.status !== 'arrived' && v.status !== 'cancelled' && !v.transferred && !v.sealed_at; }
  function serBtn(s, inv) {
    if (s.status !== 'arrived' || !isAdm() || !serOpen(inv)) return ''; var h = serSpot(inv, s); if (!h) return '';
    return '<button data-eu-ser="' + esc(s.id) + '" class="u-btn u-btn--second u-btn--sm">🔢 ' + (h.mine.length ? '<span dir="ltr">' + esc(h.mine.map(serCode).join(' · ')) + '</span>' + (h.mine.length < h.qty ? ' (' + h.mine.length + '/' + h.qty + ')' : '') : 'امسح السيريال') + '</button>';
  }
  function card(s, invById, more, q) {
    var why = q ? matchWhy(s, q, invById) : [];
    var c = STATUS[s.status] || STATUS.bought, pl = PILL[s.status] || PILL.bought, d = daysSince(s.bought_at), late = ['bought', 'shipped', 'transit'].indexOf(s.status) >= 0 && d != null && d > 10, inv = s.invoice_id != null ? invById[String(s.invoice_id)] : null;
    var url = trackUrl(s.carrier, s.tracking, s.track_url), tot = num(s.eur_total != null ? s.eur_total : eurTotal(s)), sNote = cleanTxt(s.status_note), nNote = cleanTxt(s.note);
    if (/^تلقائي:/.test(sNote)) sNote = '';   /* (B1518) الحالة التلقائية ظاهرة بالشارة والحدث — بلا تكرار */
    var bits = [num(s.eur_price) ? 'سعر البائع ' + money2(s.eur_price) : '', num(s.eur_protection) ? 'حماية ' + money2(s.eur_protection) : '', num(s.eur_shipping) ? 'شحن ' + money2(s.eur_shipping) : '', num(s.eur_discount) ? 'خصم −' + money2(s.eur_discount) : ''].filter(Boolean);
    var hasTr = !!String(s.tracking || '').trim(), dim = s.status === 'cancelled', rt = inv ? rateOf(inv) : 0, act = s.status === 'pickup' || s.status === 'delivered' || s.status === 'problem';
    var carr = s.carrier && s.carrier !== 'other' ? '<span data-eu-carrier style="display:inline-flex;align-items:center;gap:6px"><span aria-hidden="true" style="width:10px;height:10px;border-radius:99px;background:' + (CARR_DOT[s.carrier] || '#64748b') + '"></span>' + esc(CARRIERS[s.carrier]) + '</span>' : '<span style="color:var(--u-ink-3,#5b6472)">—</span>';
    var usd = inv && s.status !== 'cancelled' ? (rt ? '<span data-eu-usd title="1€ = ' + rt + '$" style="' + NUM + '">≈ ' + money2(tot * rt) + '$</span><span data-eu-rate-note style="' + NUM + ';display:block;text-align:right;font-size:11px;font-weight:700;color:var(--u-ink-3,#5b6472)">\u200E1€ = ' + rt + '$\u200E</span>' : '<span data-eu-norate style="font-size:12px;font-weight:800;color:var(--gmt-warning,#b45309)">! سعر صرف الفاتورة ناقص</span>') : '<span style="color:var(--u-ink-3,#5b6472)">—</span>';
    /* (المالك ٢١ ك١) لون لكلّ حالة: بانتظار الاستلام = أحمر GMT · واصلة وما أكّدتها = عنبري · بلا رقم تتبّع = برتقالي متقطّع (تنبيه) · بالطريق = أزرق · وصلتني = أخضر · مشكلة = أحمر غامق · ملغاة = رمادي */
    var noTr = !hasTr && ['bought', 'shipped', 'transit'].indexOf(s.status) >= 0;
    /* (PUR-F40 · المالك ٢١ ك١ «لها رقم تتبّع وما في زرّ تتبّع أو تحديد الشركة») الرقم موجود والشركة «غيرها» ⇒ ما في رابط ولا فحص تلقائي. هلّق: صفّ تنبيه + اقتراح من شكل الرقم بكبسة + باقي الشركات */
    var carG = hasTr && (!s.carrier || s.carrier === 'other') ? carrierOf(s.tracking, '') : '';
    var noCarr = hasTr && (!s.carrier || s.carrier === 'other') && s.status !== 'cancelled' ? '<div data-eu-nocarrier style="margin-top:8px;padding:8px 10px;border:1.5px solid var(--gmt-warning,#b45309);border-radius:var(--u-r2,14px)"><div style="font-size:12.5px;font-weight:800;color:var(--gmt-warning,#b45309);margin-bottom:6px">! شركة الشحن غير محدّدة — لهيك ما في تتبّع</div><div style="display:flex;gap:6px;flex-wrap:wrap">' +
      (carG && carG !== 'other' ? '<button type="button" data-eu-setcarr="' + carG + '" data-eu-id="' + esc(s.id) + '" class="u-btn u-btn--primary u-btn--sm">✓ هي ' + esc(CARRIERS[carG]) + '</button>' : '') +
      Object.keys(CARRIERS).filter(function (k) { return k !== 'other' && k !== carG; }).map(function (k) { return '<button type="button" data-eu-setcarr="' + k + '" data-eu-id="' + esc(s.id) + '" class="u-btn u-btn--second u-btn--sm">' + esc(CARRIERS[k]) + '</button>'; }).join('') + '</div></div>' : '';
    var CT = s.status === 'pickup' ? ['#D5001C', '#fef2f2', '🏪 بانتظار استلامك — روح خدها'] : s.status === 'delivered' ? ['#b45309', '#fffbeb', '📬 واصلة — أكّد إنها وصلتك'] : s.status === 'problem' ? ['#dc2626', '#fef2f2', '⚠️ فيها مشكلة'] : noTr ? ['#ea580c', '#fff7ed', '🔢 بلا رقم تتبّع — ما فينا نتتبّعها'] : dhlQuiet(s) ? ['#b45309', '#fffbeb', '🔎 صار إلها ' + dhlQuiet(s) + (dhlQuiet(s) > 10 ? ' يوم' : ' أيام') + ' وDHL ما بتخبّرنا — شيك عليها، ممكن تكون وصلت'] : s.status === 'arrived' ? ['#15803d', '#f0fdf4', ''] : s.status === 'cancelled' ? ['#64748b', '#f1f5f9', ''] : ['#2563eb', '#eff6ff', ''];
    return '<div data-eu-card="' + esc(s.id) + '" data-eu-tone="' + (noTr ? 'notrack' : s.status) + '" class="u-card u-card--tight" style="margin-bottom:10px;min-width:0;overflow:hidden;border-color:' + CT[0] + '55;' + (noTr ? 'border-style:dashed;border-width:1.5px;' : '') + 'background:linear-gradient(180deg,' + CT[1] + ' 0,#fff 46px);box-shadow:inset -5px 0 0 ' + CT[0] + ',var(--u-sh-1,0 1px 2px rgba(15,18,25,.05));' + (dim ? 'opacity:.85;' : '') + '">' +
      (CT[2] ? '<div data-eu-ribbon style="margin:-2px -4px 8px 0;padding:5px 10px;font-size:12px;font-weight:800;color:' + CT[0] + ';border-bottom:1px solid ' + CT[0] + '33">' + CT[2] + '</div>' : '') +
      /* الاسم + الحالة */
      '<div style="display:flex;gap:8px;align-items:flex-start;min-width:0"><b style="flex:1;min-width:0;font-size:16px;line-height:1.5;word-break:break-word;color:var(--u-ink,#0f1219)">' + esc(s.title) + '</b>' +
      '<span data-eu-pill class="u-pill ' + pl[0] + '" style="flex-shrink:0;font-size:12px">' + pl[1] + '</span></div>' +
      (why.length ? '<div data-eu-why style="font-size:12px;font-weight:700;color:var(--gmt-warning,#b45309);margin-top:2px">🔎 تطابق: ' + esc(why.join(' · ')) + '</div>' : '') +
      (late ? '<div data-eu-late class="u-pill u-pill--danger" style="margin-top:6px">✕ متأخّرة — ' + d + ' يوم من الشراء</div>' : '') +
      /* بطاقة المعلومات: التتبّع (سطر كامل) ثمّ الشركة | الشراء ثمّ € | $ */
      '<div class="u-info" style="grid-template-columns:1fr 1fr;margin-top:10px;border-radius:var(--u-r2,14px)">' +
      (hasTr ? '<div data-eu-trackbox style="grid-column:1/-1;padding:10px 14px;min-width:0"><div class="u-info__k">رقم التتبّع</div><div style="' + NUM + ';font-size:19px;font-weight:900;letter-spacing:.3px;color:var(--u-ink,#0f1219);word-break:break-all;text-align:right">' + esc(s.tracking) + '</div>' +
        '<div style="display:flex;gap:8px;margin-top:8px"><button data-eu-copy="' + esc(s.tracking) + '" title="انسخ الرقم" aria-label="نسخ رقم التتبّع" class="u-btn u-btn--second u-btn--sm" style="flex:1">📋 نسخ</button>' +
        (url ? '<a data-eu-track href="' + esc(url) + '" target="_blank" rel="noopener" class="u-btn u-btn--dark u-btn--sm" style="flex:1;text-decoration:none">🔎 تتبّع</a>' : '') + '<a data-eu-track4 href="https://www.4tracking.net/ar/tjax/track?nums=' + encodeURIComponent(String(s.tracking).replace(/\s+/g, '')) + '" target="_blank" rel="noopener" title="تتبّع بموقع 4tracking — بيجمع شركات كتير" class="u-btn u-btn--ghost u-btn--sm" style="text-decoration:none">4tracking</a></div>' + noCarr + '</div>'
        : (s.status !== 'cancelled' ? '<div data-eu-notrack style="grid-column:1/-1;padding:10px 14px;display:flex;gap:8px;align-items:center;flex-wrap:wrap"><div style="flex:1"><div class="u-info__k">رقم التتبّع</div><div class="u-info__v" style="color:var(--gmt-warning,#b45309)">! لسّا ما انكتب</div></div><button data-eu-addtrack="' + esc(s.id) + '" class="u-btn u-btn--second u-btn--sm">🔢 أضف الرقم</button></div>' : '')) +
      cell('شركة الشحن', carr, { top: hasTr || s.status !== 'cancelled' }) + cell('الشراء', s.bought_at ? esc(ago(s.bought_at)) : '—', { top: hasTr || s.status !== 'cancelled', sep: true }) +
      cell('المبلغ', '<span style="' + NUM + '">' + money2(tot) + '€</span>', { top: true, vs: 'font-size:17px' }) + cell('بالدولار', usd, { top: true, sep: true, vs: 'font-size:17px' }) + '</div>' +
      pickupBox(s) + autoLine(s) + slimSteps(s) +
      partsLine(s) + thumbsLine(s) + (sNote ? '<div style="font-size:12px;font-weight:700;color:var(--u-ink-2,#334155);margin-top:8px">💬 ' + esc(sNote) + '</div>' : '') +
      (s.cancel_reason ? '<div style="font-size:12px;color:var(--gmt-danger,#dc2626);margin-top:4px">سبب الإلغاء: ' + esc(s.cancel_reason) + '</div>' : '') +
      /* الأزرار: الإجراء الأساسيّ أحمر ممتلئ (وحده) · الباقي إطار/شفّاف */
      '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:11px;align-items:center">' +
      (s.status === 'pickup' || s.status === 'delivered' ? '<button data-eu-got="' + esc(s.id) + '" class="u-btn u-btn--primary">' + (s.status === 'delivered' ? '✅ صارت بإيدي' : '✅ استلمتها') + '</button>' : '') +
      (s.status === 'arrived' && !arr(s.photos).length ? '<button data-eu-photos="' + esc(s.id) + '" class="u-btn u-btn--primary">📷 صوّرها</button>' : '') + serBtn(s, inv) +
      '<button data-eu-edit="' + esc(s.id) + '" class="u-btn u-btn--second u-btn--sm">✏️ تعديل</button>' + applyBits(s) +
      (s.invoice_id != null ? '<a href="#" data-eu-inv="' + esc(s.invoice_id) + '" class="u-pill u-pill--quiet" style="text-decoration:none">🧾 ' + esc(inv ? (globalThis.GMTPoName?GMTPoName.of(inv):(inv.inv_number||'#'+inv.id)) : '#' + s.invoice_id) + '</a>' + (inv && inv.sealed_at && !inv.transferred ? '<span data-eu-sealed class="u-pill" title="مختومة «جاهزة للشحن» — التعديل مقفول لحدّ فتح الختم" style="background:#0f172a;color:#fff;font-weight:900">🔒 جاهزة للشحن</span>' : '') : '') +
      '<button data-eu-more="' + esc(s.id) + '" aria-expanded="' + (more ? 'true' : 'false') + '" class="u-btn u-btn--ghost u-btn--sm" style="margin-inline-start:auto">' + (more ? '▴ أقلّ' : '⋯ المزيد') + '</button></div>' +
      (more ? '<div data-eu-more-box style="margin-top:8px;padding-top:8px;border-top:1px dashed var(--u-border,#e5e7eb)">' +
        '<div data-eu-meta style="font-size:12px;color:var(--u-ink-2,#334155);display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-bottom:6px">' + [s.seller ? '👤 ' + esc(s.seller) : '', SOURCES[s.source] ? esc(SOURCES[s.source]) : ''].filter(Boolean).map(function (x) { return '<span>' + x + '</span>'; }).join('') +
        (/^https?:\/\//i.test(String(s.item_url || '')) ? '<a href="' + esc(s.item_url) + '" target="_blank" rel="noopener" style="color:var(--u-ink,#0f1219)">🔗 الإعلان</a>' : '') + '</div>' +
        (bits.length > 1 ? '<div data-eu-bits style="font-size:12px;color:var(--u-ink-3,#5b6472);margin-bottom:6px">' + esc(bits.join(' · ')) + '</div>' : '') +
        (nNote ? '<div style="font-size:12px;color:var(--u-ink-3,#5b6472);margin-bottom:6px">📝 ' + esc(nNote) + '</div>' : '') +
        '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">' +
        '<label style="font-size:11.5px;font-weight:800;display:flex;gap:4px;align-items:center">الحالة يدوي<select data-eu-st="' + esc(s.id) + '" style="' + INP + ';width:auto;padding:4px 7px;font-size:12px">' + opts(STATUS, s.status) + '</select></label>' +
        '<button data-eu-split="' + esc(s.id) + '" class="u-btn u-btn--second u-btn--sm">🧩 فكّك لقطع</button>' +
        (s.status === 'arrived' && !arr(s.photos).length ? '' : '<button data-eu-photos="' + esc(s.id) + '" class="u-btn u-btn--second u-btn--sm">📷 صور الوصول</button>') +
        (arr(s.auto_hist).length ? '<button data-eu-hist-btn="' + esc(s.id) + '" class="u-btn u-btn--second u-btn--sm">📜 مسار الطرد</button>' : '') + '</div></div>' : '') +
      '<div data-eu-hist-slot="' + esc(s.id) + '"></div><div data-eu-split-slot="' + esc(s.id) + '"></div><div data-eu-ph-slot="' + esc(s.id) + '"></div></div>';
  }
  /* 📜 مسار الطرد (auto_hist) — كلّ محطّة بالعربي */
  function histPath(s) {
    var H = arr(s.auto_hist).filter(function (h) { return h && h.code !== 'Registered'; }), seen = {};
    H = H.filter(function (h) { var k = (h.event || h.status) + '|' + (h.event_at || ''); if (seen[k]) return false; seen[k] = 1; return true; });
    if (!H.length) return '<div data-eu-path style="font-size:12px;color:#64748b;margin-top:6px">لسّا ما في محطّات</div>';
    return '<div data-eu-path style="margin-top:7px;border-inline-start:2px solid #c7d2fe;padding-inline-start:10px">' + H.map(function (h) {
      return '<div style="margin-bottom:6px;font-size:12px"><b>' + esc(arEvent(h.event) || h.status || '') + '</b><div style="font-size:11px;color:#64748b">' + esc(h.event_at ? String(h.event_at).slice(0, 16).replace('T', ' ') : relT(h.at)) + '</div></div>';
    }).join('') + '</div>';
  }
  function partsLine(s) {
    var P = parts(s); if (P.length < 2) return '';
    return '<div data-eu-parts style="font-size:12px;font-weight:800;color:#6d28d9;margin-top:4px;word-break:break-word;overflow-wrap:anywhere">🧩 ' + P.length + ' قطع: ' + P.map(function (p) { return esc(p.name); }).join(' · ') + '</div>';
  }
  function thumbsLine(s) {
    var ph = arr(s.photos).filter(function (p) { return p && validUrl(p.url); }); if (!ph.length) return '';
    return '<div data-eu-thumbs style="display:flex;gap:4px;align-items:center;flex-wrap:wrap;margin-top:5px"><span style="font-size:12px;font-weight:800;color:#475569">📷 ' + ph.length + '</span>' +
      ph.slice(0, 6).map(function (p) { return '<a href="' + esc(p.url) + '" target="_blank" rel="noopener"><img src="' + esc(p.url) + '" alt="" loading="lazy" style="width:48px;height:48px;object-fit:cover;border-radius:8px;border:1px solid #e5e7eb;display:block"></a>'; }).join('') + '</div>';
  }
  function applyBits(s) {
    if (parts(s).length < 2 || s.invoice_id == null) return '';
    if (s.split_applied_at) return '<span data-eu-applied style="border-radius:99px;padding:3px 9px;font-size:11.5px;font-weight:900;background:#dcfce7;color:#166534">✅ مطبّق على الفاتورة</span><button data-eu-undo="' + esc(s.id) + '" style="' + BTN + '">↩️ تراجع</button>';
    return '<button data-eu-apply="' + esc(s.id) + '" style="' + BTN + '">🧾 طبّقها على الفاتورة</button>';
  }
  function form(s, invoices) {
    s = s || {};
    var germ = (invoices || []).filter(function (x) { return x && x.inv_type === 'germany' && (x.status !== 'arrived' || String(x.id) === String(s.invoice_id)); });
    germ.sort(function (a, b) { return String(b.created_at || b.inv_date || '') < String(a.created_at || a.inv_date || '') ? -1 : 1; });
    var curInv = s.id ? (s.invoice_id != null ? String(s.invoice_id) : '') : (germ.length ? String(germ.slice().sort(function (a, b) { return Number(b.id) - Number(a.id); })[0].id) : '')   /* (B1998) أحدث فاتورة تجميع «بالطريق» — مو أوّل وحدة بالقائمة (كانت ممكن EU-0001 القديمة) */;
    var f = function (k, lbl, type, extra) { return '<label style="' + LBL + '">' + lbl + '<input data-ef="' + k + '" type="' + (type || 'text') + '" value="' + esc(s[k] == null ? '' : s[k]) + '" style="' + INP + '"' + (extra || '') + '></label>'; };
    return '<div data-eu-form style="border:1.5px solid #0f172a;border-radius:14px;padding:12px;margin-bottom:10px;background:#f8fafc">' +
      '<div style="font-weight:900;margin-bottom:8px">' + (s.id ? '✏️ تعديل القطعة' : '＋ قطعة جديدة') + '</div>' +
      /* (PUR-F24 · seq B1490/B1491) «لما اضيفني هيك الرساله … وهو يعرف» — الصق ملخّص الشراء أو اكتب «الاسم + الكلفة + رقم التتبّع» */
      (s.id ? '' : '<div data-eu-paste-box style="margin-bottom:8px"><textarea data-eu-paste rows="3" placeholder="📋 الصق رسالة الشراء هون (Kleinanzeigen · eBay) — أو اكتب: اسم القطعة + كلفتها + رقم التتبّع" style="' + INP + ';resize:vertical;min-height:62px"></textarea>' +
        '<div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-top:4px"><button data-eu-parse style="' + BTN + '">✨ عبّي لحاله</button><span data-eu-parse-msg style="font-size:11.5px;font-weight:800;color:#475569"></span></div></div>') +
      '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:8px">' +
      '<label style="' + LBL + ';grid-column:1/-1">القطعة *<input data-ef="title" value="' + esc(s.title || '') + '" placeholder="شو اشتريت؟" style="' + INP + '"></label>' +
      '<div data-eu-hist style="grid-column:1/-1"></div>' +
      '<label style="' + LBL + '">رقم التتبّع<input data-ef="tracking" dir="ltr" value="' + esc(s.tracking || '') + '" style="' + INP + '"></label>' +
      f('track_url', 'رابط التتبّع (لو بعتلك ياه البائع — بيطلّع الرقم والشركة لحاله)', 'text', ' dir="ltr" placeholder="https://..."') + '<label style="' + LBL + '">الرمز البريدي للمستلم (DHL بيطلبه ليبيّن التفاصيل)<input data-ef="recipient_zip" dir="ltr" inputmode="numeric" value="' + esc(s.recipient_zip || (String(s.carrier || '') === 'dhl' ? DEFAULT_ZIP : '')) + '" style="' + INP + '"></label>' +
      '<label style="' + LBL + '">شركة الشحن<select data-ef="carrier" style="' + INP + '">' + opts(CARRIERS, s.carrier || 'other') + '</select><small data-eu-carrier-warn style="display:none;color:#b45309;font-size:11px;font-weight:800;margin-top:3px">⚠️ رقم ١٤ خانة ممكن يكون Hermes أو DPD — تأكّد من الشركة</small></label>' +
      '<label style="' + LBL + '">المصدر<select data-ef="source" style="' + INP + '">' + opts(SOURCES, s.source || 'kleinanzeigen') + '</select></label>' +
      f('seller', 'البائع') + f('item_url', 'رابط الإعلان', 'text', ' dir="ltr"') +
      f('eur_price', 'السعر €', 'number', ' min="0" step="any"') + f('eur_protection', 'حماية المشتري €', 'number', ' min="0" step="any"') + f('eur_shipping', 'الشحن €', 'number', ' min="0" step="any"') + f('eur_discount', 'الخصم €', 'number', ' min="0" step="any"') +
      '<div data-eu-preview style="font-size:13px;font-weight:900;color:#0f172a;align-self:end;padding-bottom:8px">الإجمالي: <span data-eu-prev-val>' + fmt(eurTotal(s)) + '</span>€</div>' +
      '<label style="' + LBL + '">تاريخ الشراء<input data-ef="bought_at" type="date" value="' + esc(String(s.bought_at || today()).slice(0, 10)) + '" style="' + INP + '"></label>' +
      '<label style="' + LBL + '">فاتورة التجميع<select data-ef="invoice_id" style="' + INP + '"><option value="">— بلا فاتورة —</option>' + germ.map(function (x) { return '<option value="' + esc(x.id) + '"' + (String(x.id) === curInv ? ' selected' : '') + '>' + esc(invName(x)) + '</option>'; }).join('') + '</select></label>' +
      '<label style="' + LBL + '">الحالة<select data-ef="status" style="' + INP + '">' + opts(STATUS, s.status || 'bought') + '</select></label>' +
      '<label style="' + LBL + ';grid-column:1/-1">ملاحظة الحالة<input data-ef="status_note" value="' + esc(s.status_note || '') + '" style="' + INP + '"></label>' +
      '<label style="' + LBL + ';grid-column:1/-1">ملاحظة<input data-ef="note" value="' + esc(s.note || '') + '" style="' + INP + '"></label></div>' +
      '<div style="display:flex;gap:6px;margin-top:10px"><button data-eu-save style="border:0;background:#0f1219;color:#fff;border-radius:10px;padding:8px 14px;font:inherit;font-size:13px;font-weight:900;cursor:pointer">💾 حفظ</button><button data-eu-cancel-form style="' + BTN + '">رجوع</button></div></div>';
  }

  /* (PUR-F60 · seq 2483) رقم ممسوح عن إشعار الشركة ⇐ القطعة: مطابقة تامّة أوّلاً، وإلّا الرقم جوّا باركود أطول (DPD/رابط QR) أو العكس */
  function arDigits(x) { return String(x == null ? '' : x).replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); }).replace('٫', '.'); }
  /* رقم التتبّع من مسحة خام: باركود DPD الطويل (٧ رمز بريدي + ١٤ الرقم + ٦) · رابط · أو الرقم متل ما هو */
  function trackFrom(code) {
    var c = arDigits(code).trim(), m = /^%?[0-9A-Z]{7}(\d{14})\d{6}$/i.exec(c); if (m) return m[1];
    if (/^https?:/i.test(c)) { m = c.match(/\d{10,22}/g); return m ? m.sort(function (a, b) { return b.length - a.length; })[0] : ''; }
    return c.replace(/[^0-9A-Za-z]/g, '').toUpperCase();
  }
  function matchTrack(code, list) {
    var k = function (x) { return String(x == null ? '' : x).replace(/[٠-٩]/g, function (d) { return d.charCodeAt(0) - 0x660; }).replace(/[^0-9A-Za-z]/g, '').toUpperCase(); };
    var n = k(code); if (n.length < 6) return [];
    var L = (list || []).filter(function (x) { return x && x.status !== 'cancelled' && k(x.tracking); });
    var ex = L.filter(function (x) { return k(x.tracking) === n; }); if (ex.length) return ex;
    return L.filter(function (x) { var t = k(x.tracking); return (t.length >= 10 && n.indexOf(t) >= 0) || (n.length >= 10 && t.indexOf(n) >= 0); });
  }
  function open(o) {
    o = o || {};
    var old = document.querySelector('[data-euparcels]'); if (old) old.remove();
    var w = document.createElement('div'); w.setAttribute('data-euparcels', ''); w.setAttribute('data-gmt-modal', '');
    GMTUI.cover(w,'z-index:9500;background:rgba(15,18,25,.55);display:flex;align-items:flex-start;justify-content:center;padding:12px;overflow:auto;box-sizing:border-box');
    var box = document.createElement('div'); box.dir = 'rtl';
    box.style.cssText = 'background:#f1f5f9;border-radius:16px;padding:12px;width:100%;max-width:760px;box-sizing:border-box;box-shadow:0 20px 60px rgba(0,0,0,.25);font-family:inherit;overflow-x:hidden';
    w.appendChild(box); document.body.appendChild(w);
    REPAINT = function () { try { paintList(); } catch (_) {} };
    var st = { f: 'all', q: '', edit: null, autoCarrier: true, carrierContext: '', split: null, ph: null, more: {}, hist: null, showDone: false };
    var inv = function () { try { return (typeof o.invoices === 'function' ? o.invoices() : o.invoices) || []; } catch (_) { return []; } };
    var FILTERS = [['all', 'الكلّ'], ['open', 'مفتوحة'], ['arrived', 'وصلتني'], ['problem', 'مشاكل'], ['cancelled', 'ملغاة']];
    /* (PUR-F38 · المالك ٢١ ك١ «بنرات تقلب فيها يمين يسار: بالطريق · واصلة · بانتظار الاستلام · مستلمة … وبس انختمت الفاتورة بيروحوا من قوائم الشراء») */
    var BANS = [['pickup', '🏪', 'بانتظار الاستلام', ['pickup']], ['delivered', '📬', 'واصلة', ['delivered']], ['way', '🚚', 'بالطريق', ['bought', 'shipped', 'transit']], ['arrived', '✅', 'مستلمة', ['arrived']]];
    /* لون كل مجموعة = دلالي من الهوية (أزرق معلومة · عنبري تنبيه · أحمر GMT للمطلوب منك · أخضر نجاح · رمادي أرشيف) — بالحركة نفسها: دخول متتابع + نبض لـ«بانتظار الاستلام» + ضغط */
    var TONE = { way: ['#2563eb', '#eff6ff'], delivered: ['#b45309', '#fffbeb'], pickup: ['#D5001C', '#fef2f2'], arrived: ['#15803d', '#f0fdf4'], problem: ['#dc2626', '#fef2f2'], cancelled: ['#64748b', '#f1f5f9'], closed: ['#64748b', '#f1f5f9'] };
    (function () {
      if (document.querySelector('style[data-eu-anim]')) return;
      var st0 = document.createElement('style'); st0.setAttribute('data-eu-anim', '');
      st0.textContent = '@keyframes euIn{from{opacity:0;transform:translateY(10px) scale(.97)}to{opacity:1;transform:none}}' +
        '@keyframes euPulse{0%{box-shadow:0 0 0 0 rgba(213,0,28,.45)}70%{box-shadow:0 0 0 10px rgba(213,0,28,0)}100%{box-shadow:0 0 0 0 rgba(213,0,28,0)}}' +
        '@keyframes euGrow{from{transform:scaleX(0)}to{transform:scaleX(1)}}' +
        '[data-eu-ban]{animation:euIn .45s cubic-bezier(.2,.8,.2,1) both;animation-delay:calc(var(--i,0)*70ms);transition:transform .18s ease,box-shadow .18s ease,border-color .18s ease}' +
        '[data-eu-ban]:hover{transform:translateY(-3px);box-shadow:0 8px 18px rgba(15,18,25,.12)}[data-eu-ban]:active{transform:scale(.96)}' +
        '[data-eu-ban] [data-eu-chip]{transition:transform .25s ease}[data-eu-ban]:hover [data-eu-chip]{transform:rotate(-8deg) scale(1.12)}' +
        '[data-eu-ban][data-eu-hot] [data-eu-chip]{animation:euPulse 1.8s ease-out infinite}' +
        '[data-eu-card]{animation:euIn .4s cubic-bezier(.2,.8,.2,1) both}[data-eu-steps] > *{transform-origin:right center;animation:euGrow .6s ease-out both}' +
        '@media (prefers-reduced-motion:reduce){[data-eu-ban],[data-eu-card],[data-eu-steps] > *,[data-eu-ban][data-eu-hot] [data-eu-chip]{animation:none!important;transition:none!important}}';
      document.head.appendChild(st0);
    })();
    function invClosed(s) { var iv = s && s.invoice_id != null ? inv().find(function (x) { return String(x.id) === String(s.invoice_id); }) : null; return !!iv && iv.status === 'arrived'; }   /* فاتورة التجميع انختمت (وصلت كلّها) ⇒ قطعها بالأرشيف */
    function shown() {
      var q = st.q.trim().toLowerCase(), byId = {}; if (q) inv().forEach(function (x) { byId[String(x.id)] = x; });
      return LIST.filter(function (s) {
        var cl = invClosed(s);
        if (st.f === 'closed') { if (!cl) return false; } else if (cl) return false;
        if (st.f === 'open' && !isOpen(s)) return false;
        var B = BANS.filter(function (b) { return b[0] === st.f; })[0];
        if (B && B[3].indexOf(s.status) < 0) return false;
        if ((st.f === 'problem' || st.f === 'cancelled') && s.status !== st.f) return false;
        return !q || searchText(s, byId).indexOf(q) >= 0;
      }).sort(byNewest);
    }
    /* (B1518) الترتيب حسب «شو لازم أعمل»: لازم تتصرّف ⇐ بالطريق ⇐ وصلتني (آخر ٣ + عرض الكلّ) ⇐ ملغاة (مطويّة) */
    var GROUPS = [['act', '📍 لازم تتصرّف', ['pickup', 'delivered', 'problem']], ['way', '🚚 بالطريق', ['bought', 'shipped', 'transit']], ['done', '✅ وصلتني', ['arrived']], ['x', '✖️ ملغاة', ['cancelled']]];

    /* ── (PUR-F47 · المالك seq 2223) تتبّع حيّ عبر إضافة كروم المثبَّتة بمتصفّح المالك (tools/ext-tracking): تُفتح 4tracking بتبويب خلفيّ والنتيجة تُعرض هنا.
       عرض فقط: لا تغيّر حالة أيّ شحنة ولا تكتب بالقاعدة — «وصلتني» تبقى بقرار المالك. ── */
    var LIVE = { ready: '', cache: {} };
    function liveClass(t) {
      t = String(t || '');
      if (/delivered|تم التسليم|zugestellt|livr[ée]|consegnat|entregad/i.test(t) && !/not delivered|undelivered/i.test(t)) return { k: 'done', t: '✅ سُلّمت (حسب 4tracking) — تأكّد ثمّ اضغط «وصلتني»' };
      if (/out for delivery|in zustellung|خارج للتسليم|en cours de livraison/i.test(t)) return { k: 'out', t: '🚚 خرجت للتسليم' };
      if (/not found|no information|لم يتم العثور|لا توجد معلومات|keine informationen/i.test(t)) return { k: 'none', t: '❔ لسّا ما في معلومات' };
      if (/in transit|transit|unterwegs|sorting|processed|departed|arrived at|في الطريق|قيد النقل/i.test(t)) return { k: 'way', t: '📦 بالطريق' };
      return { k: 'raw', t: '🔎 وصلت نتيجة — افتح التتبّع للتفاصيل' };
    }
    function applyLive() {
      Object.keys(LIVE.cache).forEach(function (num) {
        var b = box.querySelector('[data-eu-copy="' + num + '"]'), tb = b && b.closest('[data-eu-trackbox]'); if (!tb) return;
        var d = tb.querySelector('.eu-live'); if (!d) { d = document.createElement('div'); d.className = 'eu-live'; d.style.cssText = 'margin-top:6px;font-size:12px;font-weight:800;border-radius:8px;padding:5px 8px;background:#eff6ff;color:#1d4ed8'; tb.appendChild(d); }
        var c = LIVE.cache[num]; d.textContent = c.t + ' · ' + c.at; d.title = c.raw; d.style.background = c.k === 'done' ? '#dcfce7' : c.k === 'none' ? '#fef3c7' : '#eff6ff'; d.style.color = c.k === 'done' ? '#166534' : c.k === 'none' ? '#92400e' : '#1d4ed8';
      });
    }
    /* (PUR-F101 · سجلّ 3221) إضافات كروم ما بتشتغل على الموبايل أصلاً ⇒ الزرّين بيختفوا هناك (التتبّع التلقائيّ من السيرفر شغّال بالجهتين) */
    var ON_PHONE = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '') || (/Macintosh/.test(navigator.userAgent || '') && navigator.maxTouchPoints > 1);
    function setLiveBtn() { var b = box.querySelector('[data-eu-live-go]'), x = box.querySelector('[data-eu-ext]'); if (ON_PHONE) { if (b) b.style.display = 'none'; if (x) x.style.display = 'none'; return; } if (b) b.style.opacity = LIVE.ready ? '1' : '.55'; if (x) x.style.display = LIVE.ready ? 'none' : ''; }
    g.addEventListener('message', function (e) {
      if (e.source !== g || e.origin !== g.location.origin || !e.data) return;
      if (e.data.gmtTrackReady) { LIVE.ready = String(e.data.gmtTrackReady); try { setLiveBtn(); } catch (_) {} }
      if (Array.isArray(e.data.gmtTrackResult)) { var hh = new Date(); e.data.gmtTrackResult.forEach(function (it) { var c = liveClass(it.text); LIVE.cache[String(it.number)] = { k: c.k, t: c.t, raw: String(it.text || '').slice(0, 400), at: ('0' + hh.getHours()).slice(-2) + ':' + ('0' + hh.getMinutes()).slice(-2) }; }); try { applyLive(); } catch (_) {} toast('🔄 وصل تحديث ' + e.data.gmtTrackResult.length + ' شحنة', 'ok'); }
    });
    try { g.postMessage({ gmtTrackPing: 1 }, g.location.origin); } catch (_) {}
    function paintList() {
      var I = inv(), byId = {}; I.forEach(function (x) { byId[String(x.id)] = x; });
      var L = shown(), el = box.querySelector('[data-eu-list]'), C = function (s) { return card(s, byId, !!st.more[String(s.id)], st.q); };
      if (LOADERR && !LIST.length) el.innerHTML = '<div data-eu-loaderr role="alert" style="text-align:center;background:#fee2e2;color:#991b1b;border-radius:12px;font-size:13px;font-weight:800;padding:16px">⚠️ ما قدرت جيب القطع من القاعدة (الاتصال ضعيف أو مقطوع) — الأصفار فوق مو حقيقية.<br><button data-eu-retry style="margin-top:8px;border:0;background:#991b1b;color:#fff;border-radius:10px;padding:7px 14px;font:inherit;font-weight:900;cursor:pointer">🔄 جرّب كمان مرّة</button></div>';
      else if (!L.length) el.innerHTML = '<div style="text-align:center;color:#64748b;font-size:13px;padding:20px">ما في قطع هون.</div>';
      else if (st.f !== 'all' || st.q.trim()) el.innerHTML = L.map(C).join('');
      else el.innerHTML = GROUPS.map(function (G) {
        var R = L.filter(function (s) { return dhlQuiet(s) ? G[0] === 'act' : G[2].indexOf(s.status) >= 0; }); if (!R.length) return '';
        if (G[0] === 'act') R = G[2].reduce(function (a, k) { return a.concat(R.filter(function (s) { return s.status === k; })); }, []).concat(R.filter(dhlQuiet));   /* (seq 2485) بانتظار الاستلام أوّل شي، بعدها واصلة */
        var lim = G[0] === 'done' && !st.showDone ? 3 : G[0] === 'x' && !st.showDone ? 0 : R.length;
        return '<div data-eu-group="' + G[0] + '" style="margin-bottom:6px"><div class="u-section" style="margin-top:14px">' + G[1] + ' <span style="color:var(--u-ink-3,#5b6472);font-weight:800">(' + R.length + ')</span></div>' +
          R.slice(0, lim).map(C).join('') + (R.length > lim ? '<button data-eu-showdone style="' + BTN + ';width:100%;margin-bottom:6px">عرض الكلّ (' + R.length + ')</button>' : '') + '</div>';
      }).join('');
      paintBoxes();
      var ACTV = LIST.filter(function (s) { return !invClosed(s); }), noRate = 0, sm = summary(ACTV), usd = 0;
      ACTV.forEach(function (s) { if (isOpen(s)) { var iv = s.invoice_id != null ? byId[String(s.invoice_id)] : null; var rt0 = iv ? rateOf(iv) : 0; if (rt0) usd += num(s.eur_total != null ? s.eur_total : eurTotal(s)) * rt0; else noRate++; } });
      (function () { var el = box.querySelector('[data-eu-stalled]'); if (!el) return;
        var rows = LIST.map(function (s) { return [s, stallWhy(s)]; }).filter(function (x) { return x[1]; });
        el.innerHTML = rows.length ? '<details data-eu-stalled-list style="border:1.5px solid var(--gmt-warning,#b45309);background:#fff;border-radius:var(--u-r2,14px);padding:8px 12px;margin-bottom:8px"><summary style="cursor:pointer;font-weight:900;font-size:13px;color:var(--gmt-warning,#b45309)">! ⏸️ شحنات بلا تحديث (' + rows.length + ') <span style="font-weight:700;color:var(--u-ink-3,#5b6472)">— اضغط للتفاصيل</span></summary><div style="margin-top:4px">' +
          rows.map(function (x) { return '<div style="font-size:12px;font-weight:700;color:#451a03;padding:2px 0">• ' + esc(x[0].title || x[0].name || x[0].item || x[0].tracking) + ' — <span style="color:#b45309">' + esc(x[1]) + '</span>' + (/^https?:\/\//i.test(String(x[0].item_url || '')) ? ' <a href="' + esc(x[0].item_url) + '" target="_blank" rel="noopener" style="color:#0f172a;font-weight:900">🔗 افتح الإعلان</a>' : '') + '</div>'; }).join('') + '</div></details>' : ''; })();
      /* البنرات: تُقلَّب يميناً/يساراً (scroll-snap) · الضغط يصفّي · الضغط على الفعّال يرجع للكلّ */
      var banOf = function (key, ico, title, sts, hot, ix) {
        var R = ACTV.filter(function (x) { return key === 'closed' ? false : key === 'problem' || key === 'cancelled' ? x.status === key : sts.indexOf(x.status) >= 0; });
        if (key === 'closed') R = LIST.filter(invClosed);
        var eur = 0, u2 = 0; R.forEach(function (x) { var t = num(x.eur_total != null ? x.eur_total : eurTotal(x)), iv = x.invoice_id != null ? byId[String(x.invoice_id)] : null, r = iv ? rateOf(iv) : 0; eur += t; u2 += r ? t * r : 0; });
        var on = st.f === key, heads = R.slice(0, 2).map(function (x) { return '<div style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">• ' + esc(String(x.title || '').slice(0, 26)) + '</div>'; }).join('');
        var tn = TONE[key] || TONE.closed, hotOn = hot && R.length > 0;
        return '<button type="button" data-eu-f="' + key + '" data-eu-ban' + (hotOn ? ' data-eu-hot' : '') + ' aria-pressed="' + (on ? 'true' : 'false') + '" class="u-card u-card--tight u-card--flat" style="--i:' + (ix || 0) + ';flex:0 0 46%;min-width:146px;scroll-snap-align:start;text-align:start;cursor:pointer;font:inherit;position:relative;overflow:hidden;padding-top:14px;border-color:' + (on ? tn[0] : 'var(--u-border,#e2e8f0)') + ';background:' + (on ? tn[1] : '#fff') + ';box-shadow:inset 0 4px 0 ' + tn[0] + (on ? ',0 0 0 2px ' + tn[0] + '33' : '') + '">' +
          '<div style="display:flex;align-items:center;gap:8px"><span data-eu-chip style="display:inline-flex;align-items:center;justify-content:center;width:34px;height:34px;border-radius:50%;background:' + tn[1] + ';color:' + tn[0] + ';font-size:17px;flex:none">' + ico + '</span>' +
          '<span style="font-size:12.5px;font-weight:800;color:var(--u-ink-2,#334155);line-height:1.25">' + title + '</span></div>' +
          '<div style="display:flex;align-items:baseline;gap:6px;margin-top:6px"><span data-eu-count style="font-size:30px;line-height:1.1;font-weight:900;color:' + (R.length ? tn[0] : 'var(--u-ink-3,#94a3b8)') + '">' + R.length + '</span><span style="font-size:11px;font-weight:700;color:var(--u-ink-3,#5b6472)">' + (R.length === 1 ? 'شحنة' : 'شحنات') + '</span></div>' +
          '<div dir="ltr" style="text-align:right;font-size:11.5px;font-weight:800;color:var(--u-ink-2,#334155);font-variant-numeric:tabular-nums">' + money2(eur) + '€' + (u2 ? ' ≈ ' + money2(u2) + '$' : '') + '</div>' +
          '<div style="margin-top:4px;font-size:11px;font-weight:600;color:var(--u-ink-3,#5b6472);min-height:30px">' + heads + '</div></button>';
      };
      var bans = BANS.map(function (b, k) { return banOf(b[0], b[1], b[2], b[3], b[0] === 'pickup', k); }).join('');
      var nProb = ACTV.filter(function (x) { return x.status === 'problem'; }).length, nCan = ACTV.filter(function (x) { return x.status === 'cancelled'; }).length, nClosed = LIST.filter(invClosed).length;
      if (nProb) bans += banOf('problem', '⚠️', 'مشاكل', [], true, 4);
      if (nCan) bans += banOf('cancelled', '✖️', 'ملغاة', [], false, 5);
      if (nClosed) bans += banOf('closed', '🗄️', 'فواتير مختومة', [], false, 6);
      box.querySelector('[data-eu-sum]').innerHTML =
        '<div data-eu-total style="font-size:12.5px;font-weight:800;color:var(--u-ink-2,#334155);margin-bottom:6px">💶 المفتوح ≈ <span dir="ltr" style="font-variant-numeric:tabular-nums">' + money2(usd) + '$</span> · <span dir="ltr" style="font-variant-numeric:tabular-nums">' + money2(sm.eurOpen) + '€</span>' + (noRate ? ' (+' + noRate + ' بلا سعر صرف)' : '') + '</div>' +
        '<div style="position:relative"><div data-eu-bans role="group" aria-label="مجموعات الشحنات — اسحب يميناً أو يساراً" style="display:flex;gap:8px;overflow-x:auto;scroll-snap-type:x mandatory;-webkit-overflow-scrolling:touch;padding:2px 1px 6px;scrollbar-width:thin">' + bans + '</div>' +
        '<div style="display:flex;gap:6px;justify-content:flex-end;align-items:center;margin-top:2px"><span style="flex:1;font-size:11px;font-weight:700;color:var(--u-ink-3,#5b6472)">↔ اسحب لتشوف باقي المجموعات</span>' +
        '<button type="button" data-eu-nav="-1" class="u-btn u-btn--ghost u-btn--sm" aria-label="السابق">›</button><button type="button" data-eu-nav="1" class="u-btn u-btn--ghost u-btn--sm" aria-label="التالي">‹</button></div></div>' +
        (st.f !== 'all' ? '<button type="button" data-eu-f="all" class="u-btn u-btn--second u-btn--sm" style="margin-top:4px">✕ عرض الكلّ</button>' : '') +
        '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px">' + I.filter(function (x) { return x && x.inv_type === 'germany' && x.status === 'transit'; }).map(function (x) { return '<button data-eu-rate="' + esc(x.id) + '" title="متوسّط سعر الصرف لهالفاتورة — كلّ قطعها بتتسعّر عليه لحدّ ما تنختم" class="u-btn u-btn--second u-btn--sm">💱 سعر الصرف · ' + esc(x.inv_number || '#' + x.id) + ': <bdi dir="ltr">\u200E1€ = ' + (rateOf(x) || '؟') + '$\u200E</bdi> ✏️</button>'; }).join('') + '</div>';
      box.querySelectorAll('.u-tab[data-eu-f]').forEach(function (b) { b.classList.toggle('is-on', b.getAttribute('data-eu-f') === st.f); });
      box.querySelectorAll('[data-eu-ban]').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-eu-f') === st.f ? 'true' : 'false'); });
      try { applyLive(); setLiveBtn(); } catch (_) {}
    }
    function paint() {
      var cur = st.edit && st.edit !== 'new' ? LIST.find(function (s) { return String(s.id) === String(st.edit); }) : null;
      box.innerHTML = '<div class="u-head" style="align-items:center"><span class="u-head__name">📦 شحناتي بأوروبا</span><span class="u-head__sep"></span><span class="u-head__sub">المشتريات الأوروبية</span>' +
        '<span style="margin-inline-start:auto;display:flex;flex-wrap:wrap;justify-content:flex-end;gap:6px;align-items:center;max-width:100%"><button data-eu-scan class="u-btn u-btn--dark u-btn--sm">📷 امسح واستلم</button><button data-eu-new class="u-btn u-btn--primary u-btn--sm">＋ قطعة جديدة</button><button data-eu-track4all title="بينسخ الأرقام المفتوحة (حتى ١٠) ويفتح موقع 4tracking — بتلصقهم هناك رقم بكلّ سطر" class="u-btn u-btn--second u-btn--sm">🔎 تتبّع الكل</button><button data-eu-live-go class="u-btn u-btn--primary u-btn--sm" title="بيفتح 4tracking بتبويب خلفيّ بمتصفّحك ويرجّع الحالة هون (بحاجة إضافة كروم)">🔄 تحديث حيّ</button><a data-eu-ext href="gmt-track-ext.zip" download class="u-btn u-btn--second u-btn--sm" style="text-decoration:none" title="اختيارية: النظام بيتتبّع الطرود لحاله بدونها. إضافة كروم على الكمبيوتر بس — فكّ الضغط ثمّ chrome://extensions ⇐ وضع المطوّر ⇐ تحميل إضافة غير مضغوطة">🧩 إضافة للكمبيوتر (اختيارية)</a><button data-eu-copyall title="انسخ أرقام كلّ الطرود اللي لسّا ما وصلت — الصقها بموقع الشركة مرّة وحدة" class="u-btn u-btn--second u-btn--sm">📋 الأرقام</button><button data-eu-x class="u-btn u-btn--ghost u-btn--sm" aria-label="إغلاق">✕</button></span></div>' +
        '<details data-eu-where style="margin-bottom:8px;border:1.5px solid #e2e8f0;border-radius:12px;padding:6px 10px;background:#f8fafc"><summary style="cursor:pointer;font-size:12.5px;font-weight:900;color:#0f172a">✏️ وين بعدّل أو بضيف منتجات مع الشحنة؟</summary>' +
          '<div style="font-size:12px;font-weight:700;line-height:1.9;color:#334155;margin-top:4px">' +
          '① <b>قطعة وحدة فيها كذا شي</b> (كاميرا + بطارية…) ⇐ عالقطعة ⇐ <b>🧩 فكّك</b> ⇐ كلّ قطعة باسمها ونسبتها ⇐ «تطبيق عالفاتورة»<br>' +
          '② <b>منتج مو معرّف</b> ⇐ جوّا التفكيك اكتب اسمه ⇐ <b>＋ عرّف منتج جديد</b><br>' +
          '③ <b>إجا شي زيادة ما كان بالفاتورة</b> ⇐ افتح فاتورة التجميع ⇐ ✏️ تعديل ⇐ <b>➕ استلمت زيادة</b> (كانت جوّا سطر · مجّاناً · بكلفة إضافية)<br>' +
          '④ <b>بعد الاستلام</b> ⇐ أيّ فرق بيصير بتسوية (أداة التسويات)</div></details>' +
        '<div data-eu-bot style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-bottom:8px;font-size:12px;font-weight:800;color:#475569"></div>' +
        '<div data-eu-stalled></div>' +
        '<div data-eurusd-slot></div>' +         '<div data-eu-sum style="display:block;min-width:0;max-width:100%;margin-bottom:8px"></div>' +
        (st.edit !== null ? form(cur, inv()) : '') +
        '<input data-eu-q type="search" value="' + esc(st.q) + '" placeholder="🔍 ابحث: القطعة · رقم التتبّع · البائع · الشركة · الفاتورة · الحالة · الملاحظة" class="u-field" style="margin-bottom:8px">' +
        '<div class="u-tabs" style="margin-bottom:6px">' + FILTERS.map(function (t) { return '<button data-eu-f="' + t[0] + '" class="u-tab">' + t[1] + '</button>'; }).join('') + '</div>' +
        '<div data-eu-list data-gmt-list data-gmt-title="شحناتي بأوروبا"></div>';
      try { if (window.GMTEurUsd) GMTEurUsd.mount(box.querySelector('[data-eurusd-slot]')); } catch (_) {}
      paintList(); paintBot(); paintHist();
    }
    var BOT = null;
    function paintBot() {
      var el = box.querySelector('[data-eu-bot]'); if (!el) return;
      var v = BOT || {}, txt, col = '#475569', bg = '#fff';
      if (v.err === 'no_key') { txt = '🤖 التتبّع التلقائي جاهز — بانتظار مفتاح التتبّع PKGE_KEY (pkge.net — Hermes) أو DHL_KEY (بيحطّه الأدمن مرّة وحدة)'; col = '#92400e'; bg = '#fef3c7'; }
      else if (v.err) { txt = '⚠️ آخر دورة ما زبطت: ' + v.err; col = '#991b1b'; bg = '#fee2e2'; }
      else txt = '🤖 بيتحدّث لحاله كلّ ٥ دقايق' + (v.ok_at || v.at ? ' · آخر نجاح ' + relT(v.ok_at || v.at) : '') + (v.err_at ? ' · آخر فشل ' + relT(v.err_at) : '');
      if (!v.err && v.ok_at && Date.now() - new Date(v.ok_at).getTime() > 3 * 3600e3) { txt = '⚠️ التتبّع واقف — آخر نجاح ' + relT(v.ok_at) + (v.last_err ? ' · ' + v.last_err : ''); col = '#991b1b'; bg = '#fee2e2'; }
      el.innerHTML = '<span style="flex:1;min-width:150px;' + (v.err || bg !== '#fff' ? 'background:' + bg + ';border-radius:10px;padding:5px 9px;' : '') + 'color:' + col + ';font-size:11.5px;word-break:break-word">' + esc(txt) + '</span><button data-eu-sync style="' + BTN + '">🔄 حدّث هلّق</button>';
      /* (B1541 · «ادمج الشغلات المتعلّقة ببعض») صحّة بوتات التتبّع التانية بنفس السطر — gmt_tracking_health (قراءة بس) */
      var oth = (HEALTH && HEALTH.bots || []).filter(function (b) { return b && b.key !== 'eu'; });
      if (oth.length) el.innerHTML += '<div data-eu-health style="flex-basis:100%;display:flex;gap:6px;flex-wrap:wrap">' + oth.map(function (b) {
        /* (B1902 «بوت الوارد ليش واقف؟») ok_at = آخر مرّة اتشيّك فيها طرد — إذا ما في طرود لسّا ماشية (كلّها انسلّمت) ما بيتغيّر
           فكان يطلع «واقف» غلط والـcron شغّال كلّ ١٥ دقيقة بلا فشل. هلّق: الصحّة من آخر تشغيل ناجح للـcron كمان */
        var cr = b.cron || {}, dead = cr.active === false || (cr.fails24 || 0) > 3;
        var ran = cr.last && cr.last.status === 'succeeded' && cr.last.at && Date.now() - new Date(cr.last.at).getTime() < 3 * 3600e3;
        var ok = (b.ok_at && Date.now() - new Date(b.ok_at).getTime() < 3 * 3600e3) || ran;
        var good = ok && !dead, ic = b.key === 'orders' ? '🚚' : '📥', okAt = ran ? cr.last.at : b.ok_at;
        return '<span data-eu-health-bot="' + esc(b.key) + '" data-ok="' + (good ? 1 : 0) + '" title="' + esc(b.name || '') + '" style="border-radius:999px;padding:3px 9px;font-size:11.5px;font-weight:800;background:' + (good ? '#f0fdf4' : '#fee2e2') + ';color:' + (good ? '#166534' : '#991b1b') + '">' +
          ic + ' ' + esc(b.key === 'orders' ? 'بوت الأوردرات' : 'بوت الوارد') + ' ' + (good ? '✓ ' + relT(okAt) + (ran && !(b.n > 0) ? ' · ما في شي ماشي' : '') : '⚠️ ' + (okAt ? 'واقف من ' + relT(okAt) : 'ما اشتغل')) + '</span>';
      }).join('') + '</div>';
    }
    var HEALTH = null;
    async function loadBot() {
      try { var r = await req('GET', 'gmt_settings?key=eq.eu_track_last&select=value'); var x = r && r[0] && r[0].value; BOT = x ? (typeof x === 'string' ? JSON.parse(x) : x) : null; } catch (_) { BOT = null; }
      try { HEALTH = await req('POST', 'rpc/gmt_tracking_health', {}); } catch (_) { HEALTH = null; }
      paintBot();
    }
    async function syncNow(btn) {
      if (btn) btn.disabled = true;
      try {
        var r = await req('POST', 'rpc/gmt_eu_sweep', { p_source: 'manual' });
        if (r && r.error === 'no_key') toast('🤖 التتبّع التلقائي جاهز — بانتظار مفتاح التتبّع PKGE_KEY (pkge.net — Hermes) أو DHL_KEY (بيحطّه الأدمن مرّة وحدة)', 'err');
        else if (r && r.ok) toast('انفحصت ' + (r.checked || 0) + ' · تغيّرت ' + (r.changed || 0), 'ok');
        else toast('⚠️ ما زبطت: ' + ((r && r.error) || 'خطأ'), 'err');
        await loadAll(); paintList(); await loadBot();
      } catch (err) { toast('تعذّر التحديث: ' + emsg(err), 'err'); }
      var b = box.querySelector('[data-eu-sync]'); if (b) b.disabled = false;
    }

    /* ── 🧩 تفكيك لقطع ── */
    function parcelById(id) { return LIST.find(function (x) { return String(x.id) === String(id); }); }
    /* (PUR-F36 · المالك ٢١ ك١ «امنع نفس رقم التتبّع لشحنتين … ممكن تختلط بالاستلام») رقم تتبّع واحد = شحنة واحدة (غير الملغاة) */
    function normTrack(x) { return String(x == null ? '' : x).replace(/\s+/g, '').toUpperCase(); }
    function dupTrack(tv, exceptId) { var n = normTrack(tv); if (!n) return null; return LIST.find(function (x) { return x.status !== 'cancelled' && String(x.id) !== String(exceptId) && normTrack(x.tracking) === n; }) || null; }
    function dupMsg(d) { return '⛔ هذا الرقم مستعمل لقطعة تانية: «' + String(d.title || '').slice(0, 45) + '» — الرقم الواحد لشحنة وحدة. تأكد من الرقم الصحيح'; }
    function rateFor(s) {
      var iv = s && s.invoice_id != null ? inv().find(function (x) { return String(x.id) === String(s.invoice_id); }) : null;
      if (iv) { if (rateOf(iv)) return rateOf(iv); var its = arr(iv.items_snapshot); for (var i = 0; i < its.length; i++) { var rt = its[i] && its[i].eur && num(its[i].eur.rate); if (rt > 0) return rt; } }
      return 0;
    }
    function paintBoxes() {
      box.querySelectorAll('[data-eu-split-slot]').forEach(function (sl) { sl.innerHTML = st.split && String(st.split.id) === sl.getAttribute('data-eu-split-slot') ? splitHtml() : ''; });
      box.querySelectorAll('[data-eu-ph-slot]').forEach(function (sl) { sl.innerHTML = st.ph && String(st.ph.id) === sl.getAttribute('data-eu-ph-slot') ? phHtml() : ''; });
      box.querySelectorAll('[data-eu-hist-slot]').forEach(function (sl) { var P = st.hist && String(st.hist) === sl.getAttribute('data-eu-hist-slot') ? parcelById(st.hist) : null; sl.innerHTML = P ? histPath(P) : ''; });
      refreshSplit();
    }
    function splitHtml() {
      var S = st.split, FI = INP + ';padding:6px 8px;font-size:12.5px';
      return '<div data-eu-split-box style="border:1.5px dashed #6d28d9;border-radius:12px;padding:10px;margin-top:8px;background:#faf5ff;min-width:0">' +
        '<div style="font-weight:900;font-size:13px;margin-bottom:6px">🧩 تفكيك «' + esc((parcelById(S.id) || {}).title) + '» لقطع</div>' +
        (S.note ? '<div data-sp-note style="font-size:11.5px;font-weight:800;color:#6d28d9;margin-bottom:6px">' + esc(S.note) + '</div>' : '') +
        (S.loading ? '<div style="font-size:12px;color:#64748b">… عم دوّر على تفكيك سابق</div>' : S.rows.map(function (r, i) {
          return '<div data-sp-row="' + i + '" style="border:1px solid #e9d5ff;border-radius:10px;padding:7px;margin-bottom:6px;background:#fff;min-width:0">' +
            '<input data-sp-n value="' + esc(r.name) + '" placeholder="اسم القطعة" style="' + FI + ';margin-bottom:5px">' +
            '<div style="position:relative;margin-bottom:5px"><input data-sp-q value="' + esc(r.pname || '') + '" placeholder="🔗 اربطها بمنتج (اسم أو باركود)" style="' + FI + '"><div data-sp-sug style="position:absolute;z-index:3;inset-inline:0;top:100%;background:#fff;border-radius:8px;box-shadow:0 6px 20px rgba(0,0,0,.18)"></div></div>' +
            '<div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px">' +
            '<label style="' + LBL + '">الكمّية<input data-sp-qty type="number" min="1" step="any" value="' + esc(r.qty) + '" style="' + FI + '"></label>' +
            '<label style="' + LBL + '">مبيع $<input data-sp-sale type="number" min="0" step="any" value="' + esc(r.sale) + '" style="' + FI + '"></label>' +
            '<label style="' + LBL + '">نسبة %<input data-sp-pct type="number" min="0" step="any" value="' + esc(r.pct) + '" style="' + FI + '"></label></div>' +
            '<div style="display:flex;gap:6px;align-items:center;margin-top:5px"><span data-sp-calc style="flex:1;font-size:12px;font-weight:800;color:#0f172a;min-width:0"></span><button data-sp-del="' + i + '" style="' + BTN + '">🗑</button></div></div>';
        }).join('')) +
        '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center"><button data-sp-add style="' + BTN + '">➕ قطعة</button><button data-sp-dist style="' + BTN + '">⚖️ وزّع حسب سعر المبيع</button><span data-sp-total style="font-size:12.5px;font-weight:900"></span></div>' +
        '<div style="display:flex;gap:6px;margin-top:8px"><button data-sp-save style="border:0;background:#6d28d9;color:#fff;border-radius:10px;padding:8px 14px;font:inherit;font-size:13px;font-weight:900;cursor:pointer">💾 احفظ التفكيك</button><button data-sp-close style="' + BTN + '">رجوع</button></div></div>';
    }
    function refreshSplit() {
      var S = st.split, B = box.querySelector('[data-eu-split-box]'); if (!S || !B || S.loading) return;
      var P = parcelById(S.id) || {}, tot = num(P.eur_total != null ? P.eur_total : eurTotal(P)), rate = rateFor(P), sum = 0;
      B.querySelectorAll('[data-sp-row]').forEach(function (el) {
        var r = S.rows[Number(el.getAttribute('data-sp-row'))]; if (!r) return; var pc = num(r.pct); sum += pc;
        var eur = r2(tot * pc / 100); el.querySelector('[data-sp-calc]').textContent = '≈ ' + fmt(eur) + '€' + (rate ? ' · ' + fmt(eur * rate) + '$' : ' · سعر الصرف ناقص');
      });
      var T = B.querySelector('[data-sp-total]'); if (T) { T.textContent = 'المجموع ' + fmt(sum) + '٪'; T.style.color = Math.abs(sum - 100) > 0.05 ? '#b91c1c' : '#15803d'; }
    }
    function repaintSplit() { var sl = box.querySelector('[data-eu-split-slot="' + String(st.split.id).replace(/"/g, '') + '"]'); if (sl) { sl.innerHTML = splitHtml(); refreshSplit(); } }
    function blankRow() { return { name: '', pname: '', product_id: null, barcode: '', qty: 1, sale: '', pct: '' }; }
    async function openSplit(id) {
      var P = parcelById(id); if (!P) return;
      if (st.split && String(st.split.id) === String(id)) { st.split = null; paintBoxes(); return; }
      var saved = parts(P); st.ph = null;
      st.split = { id: id, rows: saved.map(function (p) { return Object.assign(blankRow(), p); }), note: '', loading: false, sugs: {} };
      if (!saved.length) {
        st.split.loading = true; paintBoxes();
        var S = st.split;
        try { var t = await req('GET', 'gmt_combo_templates?key=eq.' + encodeURIComponent(tplKey(P)) + '&select=*'); var tp = t && t[0];
          if (tp && arr(tp.parts).length) { S.rows = arr(tp.parts).map(function (p) { return Object.assign(blankRow(), p); }); S.note = '💡 اقترحتلك نفس تفكيك المرّة الماضية — عدّل إذا لازم'; } } catch (_) {}
        if (!S.rows.length) S.rows = [blankRow(), blankRow()];
        S.loading = false;
      }
      paintBoxes();
    }
    var spTimer = null;
    function searchProducts(rowEl, q) {
      clearTimeout(spTimer); var sug = rowEl.querySelector('[data-sp-sug]'), i = Number(rowEl.getAttribute('data-sp-row'));
      q = String(q || '').trim().replace(/[*,()]/g, ' ').trim(); if (q.length < 2) { sug.innerHTML = ''; return; }
      spTimer = setTimeout(async function () {
        try {
          var L = await req('GET', 'products?select=id,name,barcode,price&or=(name.ilike.*' + encodeURIComponent(q) + '*,barcode.ilike.*' + encodeURIComponent(q) + '*)&limit=8') || [];
          if (!st.split || !document.body.contains(sug)) return; st.split.sugs[i] = L;
          sug.innerHTML = L.map(function (p, k) { return '<button type="button" data-sp-pick="' + k + '" style="display:block;width:100%;text-align:start;border:0;background:#fff;padding:7px 9px;font:inherit;font-size:12px;cursor:pointer;word-break:break-word">' + esc(p.name) + ' <span dir="ltr" style="color:#64748b">' + esc(p.barcode || '') + '</span></button>'; }).join('') + (L.length ? '' : '<div style="padding:7px 9px;font-size:12px;color:#64748b">ما لقيت</div>') +
            '<button type="button" data-sp-new style="display:block;width:100%;text-align:start;border:0;border-top:1px dashed #c4b5fd;background:#faf5ff;color:#6d28d9;padding:7px 9px;font:inherit;font-size:12px;font-weight:900;cursor:pointer">＋ عرّف «' + esc(q) + '» منتج جديد</button>';
        } catch (_) { sug.innerHTML = ''; }
      }, 300);
    }
    /* (B1680 «وين فيني … عرّف منتجات») التفكيك كان بيقبل منتج موجود بس ⇐ «＋ عرّف منتج جديد» من جوّا الصفّ:
       الاسم + سعر المبيع (منسألك — ما منخترع سعر) + باركود تلقائي · كمّيات صفر (المخزون بيجي من استلام الفاتورة) */
    async function newPartProduct(ri, q) {
      var S = st.split, rw = S && S.rows[ri]; if (!rw) return;
      var nm = await ask('اسم المنتج الجديد؟', String(q || rw.name || '').trim()); nm = String(nm || '').trim(); if (!nm) return;
      /* (CAT-F03 · س1170) القطعة من بائع أوروبا اسمها لاتيني ⇐ منسأل عن تعريفها بالعربي (إلزامي للمنتج الجديد) */
      var alt = '', AR = /[\u0600-\u06FF]/;
      if (!AR.test(nm)) { alt = await ask('شو هي بالعربي؟ (متل «عدسة كانون 50» · «بطارية كاميرا»)', ''); if (alt == null) return; alt = String(alt).trim(); if (!AR.test(alt)) { toast('لازم اسم عربي أو تعريف استخدام للمنتج الجديد', 'err'); return; } }
      var pr = await ask('سعر مبيع «' + nm + '» بالدولار؟', rw.sale === '' || rw.sale == null ? '' : rw.sale); if (pr == null) return;
      pr = num(pr); if (!(pr > 0)) { toast('سعر المبيع لازم يكون أكبر من صفر — بيلزم لتقسيم الكلفة', 'err'); return; }
      var bc = '6' + String(Date.now()).slice(-11) + String(Math.floor(Math.random() * 100)).padStart(2, '0');
      try {
        var r = await req('POST', 'products', Object.assign({ name: nm, price: pr, barcode: bc }, alt ? { alt_names: alt } : {}));
        var np = Array.isArray(r) ? r[0] : r; if (!np || np.id == null) throw new Error('ما رجع المنتج');
        if (!st.split || st.split !== S) return;
        rw.product_id = np.id; rw.barcode = np.barcode || bc; rw.pname = np.name; rw.sale = pr; if (!String(rw.name || '').trim()) rw.name = np.name;
        audit({ action: 'product_create', entity: 'products', entityId: String(np.id), entityName: np.name, newValue: 'من تفكيك شحناتي بأوروبا (B1680)' });
        repaintSplit(); toast('✅ انعرّف «' + np.name + '» وانربط بالقطعة', 'ok');
      } catch (err) { toast('تعذّر تعريف المنتج: ' + emsg(err), 'err'); }
    }
    async function saveSplit() {
      var S = st.split, P = S && parcelById(S.id); if (!P) return;
      var rows = S.rows.map(cleanPart).filter(function (r) { return r.name; });
      if (rows.length < 2) { toast('لازم قطعتين على الأقل بأسماء', 'err'); return; }
      var sum = rows.reduce(function (a, r) { return a + r.pct; }, 0);
      if (Math.abs(sum - 100) > 0.05) { toast('مجموع النسب لازم يكون ١٠٠٪ (هلّق ' + fmt(sum) + ')', 'err'); return; }
      try {
        var r = await req('PATCH', 'gmt_eu_parcels?id=eq.' + encodeURIComponent(P.id), { parts: rows });
        if (r && r[0]) Object.assign(P, r[0]); else P.parts = rows;
        var key = tplKey(P), ttl = (arr(P.items)[0] && arr(P.items)[0].name) || P.title;
        try { await req('POST', 'gmt_combo_templates?on_conflict=key', { key: key, title: ttl, parts: rows, updated_by: who() || null }, 'resolution=merge-duplicates,return=minimal'); } catch (_) { toast('انحفظ التفكيك بس ما انحفظ كقالب', 'err'); }
        audit({ action: 'eu_parcel_split', entity: 'gmt_eu_parcels', entityId: String(P.id), entityName: P.title, newValue: rows.length + ' قطع' });
        st.split = null; paintList(); toast('انحفظ التفكيك ✅', 'ok');
      } catch (err) { toast('تعذّر حفظ التفكيك: ' + emsg(err), 'err'); }
    }
    /* (SH-F08) فوراً + تراجع: التطبيق والرجوع كلّ واحد عكس التاني كامل بالقاعدة (نفس المجموع)، وما بيمشوا إذا الفاتورة انستلمت */
    async function rpcSplit(fn, id, msg, okMsg, back) {
      var P = parcelById(id), U = g.GMTUndoCore && GMTUndoCore.offer ? GMTUndoCore : null; if (!P || !(back || U || await sure(msg))) return;
      try {
        var r = await req('POST', 'rpc/' + fn, { p_id: id, p_actor: who() || null });
        if (back && !(r && r.ok)) throw new Error((r && r.error) || 'ما زبطت');
        if (r && r.ok) { if (U && !back) U.offer('euparcels', { label: okMsg.replace(' ✅', ''), undo: function () { return rpcSplit(fn === 'gmt_eu_apply_split' ? 'gmt_eu_undo_split' : 'gmt_eu_apply_split', id, '', '', true); } }); else if (!back) toast(okMsg, 'ok'); audit({ action: fn, entity: 'gmt_eu_parcels', entityId: String(id), entityName: P.title }); }
        else toast('⚠️ ' + ((r && r.error) || 'ما زبطت'), 'err');
        await loadAll(); paintList();
      } catch (err) { if (back) throw err; toast('تعذّرت العملية: ' + emsg(err), 'err'); }
    }

    /* ── 📷 صور الوصول ── */
    function phHtml() {
      var P = parcelById(st.ph.id) || {}, PP = parts(P), FI = INP + ';padding:6px 8px;font-size:12.5px';
      return '<div data-eu-ph-box style="border:1.5px dashed #0e7490;border-radius:12px;padding:10px;margin-top:8px;background:#ecfeff;min-width:0">' +
        '<div style="font-weight:900;font-size:13px;margin-bottom:6px">📷 صور الوصول</div>' +
        '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:6px">' +
        '<label style="' + LBL + '">الصورة لـ<select data-ph-target style="' + FI + '"><option value="">القطعة كلّها</option>' + PP.map(function (p, i) { return '<option value="' + i + '">' + esc(p.name) + '</option>'; }).join('') + '</select></label>' +
        '<label style="' + LBL + '">النوع<select data-ph-kind style="' + FI + '">' + opts(KINDS, 'actual') + '</select></label></div>' +
        '<label style="display:flex;gap:6px;align-items:center;font-size:12px;font-weight:800;margin:8px 0"><input data-ph-prod type="checkbox" checked> ضيفها لصور المنتج كمان (العدسة والجرد)</label>' +
        '<input data-ph-file type="file" accept="image/*" multiple style="' + FI + '">' +
        '<div data-ph-status style="font-size:12px;font-weight:800;margin-top:6px;color:#0e7490"></div>' +
        '<button data-ph-close style="' + BTN + ';margin-top:6px">رجوع</button></div>';
    }
    async function uploadPhotos(fileEl) {
      var B = fileEl.closest('[data-eu-ph-box]'), P = parcelById(st.ph && st.ph.id), files = Array.prototype.slice.call(fileEl.files || []); if (!P || !files.length) return;
      var stat = B.querySelector('[data-ph-status]'), tv = B.querySelector('[data-ph-target]').value, kind = B.querySelector('[data-ph-kind]').value, toProd = B.querySelector('[data-ph-prod]').checked;
      var idx = tv === '' ? null : Number(tv), PP = parts(P), pid = idx != null ? (PP[idx] && PP[idx].product_id) : (arr(P.items)[0] || {}).product_id;
      var iv = P.invoice_id != null ? inv().find(function (x) { return String(x.id) === String(P.invoice_id); }) : null, M, by = who() || null, got = [];
      try { M = db(); } catch (err) { toast('تعذّر الرفع: ' + emsg(err), 'err'); return; }
      for (var i = 0; i < files.length; i++) {
        var f = files[i]; if (stat) stat.textContent = '… عم يرفع ' + (i + 1) + '/' + files.length;
        try {
          try { if (g.GMTImgShrink) f = (await g.GMTImgShrink(f)) || f; } catch (_) {}
          var ext = (String(f.type || '').split('/')[1] || 'jpg').replace(/[^a-z0-9]/gi, '').slice(0, 4) || 'jpg', tail = 'eu/' + P.id + '/' + Date.now() + '_' + i + '.' + ext;
          var up = await fetch(M.url + '/storage/v1/object/products-images/' + tail, { method: 'POST', headers: { apikey: M.key, Authorization: 'Bearer ' + M.key, 'Content-Type': f.type || 'image/jpeg', 'x-upsert': 'true' }, body: f });
          if (!up.ok) throw new Error('HTTP ' + up.status);
          got.push({ url: M.url + '/storage/v1/object/public/products-images/' + tail, part: idx, kind: kind, at: new Date().toISOString(), by: by });
        } catch (err) { toast('تعذّر رفع صورة: ' + emsg(err), 'err'); }
      }
      fileEl.value = '';
      if (!got.length) { if (stat) stat.textContent = ''; return; }
      try {
        var all = arr(P.photos).concat(got), r = await req('PATCH', 'gmt_eu_parcels?id=eq.' + encodeURIComponent(P.id), { photos: all });
        if (r && r[0]) Object.assign(P, r[0]); else P.photos = all;
      } catch (err) { toast('انرفعت الصور بس ما انحفظت بالقطعة: ' + emsg(err), 'err'); }
      if (toProd && pid) {
        try {
          var pr = await req('GET', 'products?id=eq.' + encodeURIComponent(pid) + '&select=id,image_url,images,image_meta'), p0 = pr && pr[0];
          if (p0) {
            var imgs = arr(p0.images).slice(), meta = p0.image_meta; if (typeof meta === 'string') { try { meta = JSON.parse(meta); } catch (_) { meta = null; } } meta = meta && typeof meta === 'object' && !Array.isArray(meta) ? Object.assign({}, meta) : {};
            got.forEach(function (x) { imgs.push(x.url); var m = { k: kind, src: 'own', at: x.at, by: by }; if (iv && iv.inv_number) m.inv = iv.inv_number; meta[x.url] = m; });
            var patch = { images: imgs, image_meta: meta }; if (!p0.image_url) patch.image_url = got[0].url;
            await req('PATCH', 'products?id=eq.' + encodeURIComponent(pid), patch);
          }
        } catch (err) { toast('انحفظت الصور بس ما انضافت للمنتج: ' + emsg(err), 'err'); }
      }
      st.ph = null; paintList(); toast('انرفعت ' + got.length + ' صورة ✅', 'ok');
    }
    function readForm() {
      var F = box.querySelector('[data-eu-form]'), v = {};
      F.querySelectorAll('[data-ef]').forEach(function (el) {
        var k = el.getAttribute('data-ef'), x = String(el.value || '').trim();
        if (/^eur_/.test(k)) v[k] = x === '' ? 0 : Number(x); else if (k === 'invoice_id') v[k] = x === '' ? null : Number(x); else v[k] = x === '' ? null : x;
      });
      return v;
    }
    function paintHist() { var F = box.querySelector('[data-eu-form]'), h = F && F.querySelector('[data-eu-hist]'), t = F && F.querySelector('[data-ef="title"]'); if (h && t) h.innerHTML = histHTML(LIST, t.value, st.edit !== 'new' ? st.edit : null); }
    async function setRate(id) {
      var x = inv().find(function (v) { return String(v.id) === String(id); }); if (!x) return;
      var a = await ask('متوسّط سعر صرف اليورو لفاتورة ' + (x.inv_number || '#' + id) + ' (كم دولار لكلّ ١ يورو؟ مثلاً 1.10 = 110$ لكلّ 100€):', rateOf(x) || '');
      if (a == null) return; var r = Number(String(a).replace(',', '.').trim()); if (!(r >= 0.5 && r <= 2)) { toast('سعر غلط — اكتب متل 1.10', 'err'); return; }
      try {
        var out = await req('POST', 'rpc/gmt_eu_set_rate', { p_inv: Number(id), p_rate: r, p_actor: who() || null });
        if (!out || !out.ok) { toast((out && out.error) || 'ما زبط', 'err'); return; }
        x.eur_rate = r; if (out.total != null) x.total_amount = out.total; paintList();
        toast('✅ ' + (x.inv_number || '') + ' صارت على ' + r + ' — المجموع ' + out.total + '$', 'ok');
      } catch (e) { toast('تعذّر: ' + emsg(e), 'err'); }
    }
    function fillFromPaste() {
      var F = box.querySelector('[data-eu-form]'), ta = F && F.querySelector('[data-eu-paste]'), msg = F && F.querySelector('[data-eu-parse-msg]');
      if (!ta || !String(ta.value || '').trim()) return;
      if (!g.GMTEuParse) { if (msg) msg.textContent = 'وحدة القراءة مو محمّلة'; return; }
      var r = g.GMTEuParse.parse(ta.value), set = function (k, v) { var el = F.querySelector('[data-ef="' + k + '"]'); if (el && v != null && v !== '') el.value = v; };
      st.carrierContext = ta.value;
      set('title', r.title); set('tracking', r.tracking); set('source', r.source); set('status', r.status);
      if (r.tracking) set('carrier', carrierOf(r.tracking, ta.value));
      var warning = F.querySelector('[data-eu-carrier-warn]');
      if (warning) warning.style.display = carrierWarning(r.tracking, carrierOf(r.tracking, ta.value), ta.value) ? '' : 'none';
      set('eur_price', r.eur_price || ''); set('eur_protection', r.eur_protection || 0); set('eur_shipping', r.eur_shipping || 0); set('eur_discount', r.eur_discount || 0);
      var nt = [r.landed ? 'كلفة واصلة (شاملة كلّ شي)' : '', r.note].filter(Boolean).join(' · '); if (nt) set('note', nt);
      prev(); paintHist();
      if (msg) { msg.style.color = r.warnings.length ? '#b45309' : '#15803d'; msg.textContent = r.warnings.length ? '⚠️ ' + r.warnings.join(' · ') : '✅ تعبّت — راجعها واحفظ (' + fmt(eurTotal(readForm())) + '€)'; }
    }
    function prev() { var F = box.querySelector('[data-eu-form]'); if (!F) return; var v = readForm(); F.querySelector('[data-eu-prev-val]').textContent = fmt(eurTotal(v)); }
    async function patchStatus(s, k) {
      if (k === 'arrived' && !isAdm()) { toast('تأكيد «وصلتني» للأدمن بس', 'err'); return false; }
      var patch = { status: k, updated_at: new Date().toISOString(), updated_by: who() || null };
      if (k === 'cancelled') { var why = await askWhy('سبب إلغاء القطعة؟ (ما بتنحذف — بتضلّ بالسجلّ)'); if (!why || !String(why).trim()) { toast('لازم تكتب سبب الإلغاء', 'err'); return false; } patch.cancel_reason = String(why).trim(); }
      /* (B1541) مشروط على الحالة اللي شايفها — إذا البوت غيّرها بالأثناء ما منكتب فوقها */
      var r = await req('PATCH', 'gmt_eu_parcels?id=eq.' + encodeURIComponent(s.id) + '&status=eq.' + encodeURIComponent(s.status), patch);
      if (!r || !r.length) { toast('الحالة انتغيّرت من مكان تاني (البوت أو جهاز تاني) — حدّثتلك القائمة، جرّب مرّة تانية', 'err'); await loadAll(); return false; }
      audit({ action: 'eu_parcel_status', entity: 'gmt_eu_parcels', entityId: String(s.id), entityName: s.title, field: 'الحالة', oldValue: stName(s.status), newValue: stName(k) + (patch.cancel_reason ? ' — ' + patch.cancel_reason : '') });
      return r;
    }
    /* يفتح نافذة الرقم لشحنة مستلمة. quiet = فتح تلقائي بعد «استلمتها» ⇒ بلا رسائل إذا القطعة ما إلها رقم */
    async function openSer(s, quiet) {
      var say = function (m) { if (!quiet) toast(m, 'err'); };
      if (!s || !isAdm() || s.invoice_id == null) { say('القطعة مو مربوطة بفاتورة'); return null; }
      if (!g.GMTSerialEntry || !g.GMTSerial) { say('وحدة الأرقام لسّا عم تتحمّل — جرّب بعد ثانية'); return null; }
      var P = 'import_log?id=eq.' + encodeURIComponent(s.invoice_id), v, p = null, h;
      var fresh = async function () { return ((await req('GET', P + '&select=id,inv_number,status,transferred,sealed_at,updated_at,items_snapshot')) || [])[0]; };
      try {
        v = await fresh(); h = serOpen(v) && serSpot(v, s);
        if (h) p = ((await req('GET', 'products?id=eq.' + encodeURIComponent(h.pid) + '&select=id,name,serial_req,maker_barcode')) || [])[0] || null;
      } catch (err) { say('تعذّر القراءة: ' + emsg(err)); return null; }
      if (!h) { say(v && !serOpen(v) ? 'الفاتورة مختومة أو واصلة — سجّل الرقم من «سجلّ الأجهزة»' : 'اربط القطعة بمنتج أوّلاً (✏️ تعديل)'); return null; }
      if (quiet && h.mine.length >= h.qty) return null;
      var box = '';
      var E = g.GMTSerialEntry.open({
        product: p, name: (p && p.name) || h.line.name || s.title, qty: h.qty, existing: h.mine, z: 99500, auto: !h.mine.length, title: '🔢 سيريال القطعة', okText: '💾 سجّل الرقم',
        note: 'امسح S/N أو IMEI عن العلبة أو القطعة — بينحفظ لحاله. ما في رقم؟ سكّرها، الاستلام مسجَّل.',
        pre: parcelNo,
        check: async function (code) {
          var pw = parcelNo(code); if (pw) return { ok: false, why: pw };
          try {
            var r = ((await req('GET', 'gmt_serials?code=eq.' + encodeURIComponent(code) + '&status=neq.void&select=product_name,status&limit=1')) || [])[0];
            if (r) return { ok: false, why: 'مسجَّل من قبل: ' + (r.product_name || '') + (r.status === 'sold' ? ' (مبيع)' : '') };
            var I = (await req('GET', 'import_log?items_snapshot=cs.' + encodeURIComponent(JSON.stringify([{ serials: [{ code: code }] }])) + '&select=id,inv_number&limit=1')) || [];
            if (!I.length) return { ok: true };
            return h.mine.some(function (x) { return serCode(x) === code; }) ? { ok: true } : { ok: false, why: 'موجود بفاتورة ' + (I[0].inv_number || '#' + I[0].id) + ' — كلّ قطعة إلها رقمها' };
          } catch (_) { return { ok: false, why: 'تعذّر التحقّق من تكرار الرقم — افحص النت وجرّب' }; }
        },
        /* باركود الشركة على العلبة: بيكشف الموديل الغلط (430EX بدل 430EX II) */
        onMaker: async function (code, msg) {
          box = code; var cur = String((p && p.maker_barcode) || '').trim();
          /* (PUR-F75 · C2559) «ماسح يمسح الباركود ويمسح السيريال ويمسح كل شي لما بستلم»: منتج بلا باركود شركة ⇐ أوّل علبة بتعلّمه.
             السطر المدموج من كذا طرد (درون + ريموت) ⇐ كلّ علبة إلها باركودها ⇒ بينحفظ مع رقم القطعة (box) مو عالمنتج. */
          if (!cur && p && p.id && !h.many) {
            try {
              var dup = ((await req('GET', 'products?maker_barcode=eq.' + encodeURIComponent(code) + '&id=neq.' + encodeURIComponent(p.id) + '&select=name&limit=1')) || [])[0];
              if (dup) { msg('⚠️ باركود العلبة ' + code + ' مسجَّل لـ«' + (dup.name || '') + '» — تأكّد إنّها نفس القطعة', '#b45309'); return; }
              var w = await req('PATCH', 'products?id=eq.' + encodeURIComponent(p.id) + '&or=(maker_barcode.is.null,maker_barcode.eq.)', { maker_barcode: code });
              if (w && w.length) { p.maker_barcode = code; audit({ action: 'product_maker_barcode', entity: 'products', entityId: String(p.id), entityName: p.name, field: 'باركود الشركة', oldValue: '', newValue: code }); msg('✅ انحفظ باركود العلبة للمنتج — هلّق امسح رقم القطعة (S/N أو IMEI)', '#15803d'); }
            } catch (_) {}
            return;
          }
          if (!cur) { msg('✅ انقرا باركود العلبة ' + code + ' — بينحفظ مع رقم القطعة · هلّق امسح S/N أو IMEI', '#15803d'); return; }
          if (cur === code) msg('✅ العلبة مطابقة للمنتج — هلّق امسح رقم القطعة (S/N أو IMEI)', '#15803d');
          else msg('⚠️ باركود العلبة ' + code + ' مو لهالمنتج — ممكن موديل تاني، تأكّد قبل ما تكمّل', '#b45309');
        },
        onSave: async function (list) {
          var f = await fresh(), k = serOpen(f) && serSpot(f, s); if (!k) throw new Error('الفاتورة تغيّرت — سكّر وجرّب من جديد');
          var day = s.bought_at ? String(s.bought_at).slice(0, 10) : '', mine = list.map(function (x) { var o = Object.assign({}, x, { parcel: String(s.id) }); if (day && !o.at) o.at = day; if (box && !o.box) o.box = box; return o; });
          /* (PUR-F75) السطر المدموج (درون + ريموت = قطعة وحدة) ⇒ كلّ طرد إلو رقمه: الحدّ كمّية الطرد نفسه، مو كمّية السطر */
          var next = k.rest.concat(mine);
          if (k.many ? mine.length > k.qty : next.length > num(k.line.qty)) throw new Error('الأرقام صارت أكتر من كمّية ' + (k.many ? 'الطرد (' + k.qty + ')' : 'السطر (' + k.line.qty + ')'));
          var snap = (typeof f.items_snapshot === 'string' ? JSON.parse(f.items_snapshot) : f.items_snapshot).slice(); snap[k.i] = Object.assign({}, snap[k.i], { serials: next });
          var at = new Date().toISOString(), r = await req('PATCH', P + '&updated_at=' + (f.updated_at ? 'eq.' + encodeURIComponent(f.updated_at) : 'is.null'), { items_snapshot: snap, updated_at: at });
          if (!r || !r.length) throw new Error('الفاتورة انعدّلت هلّق من مكان تاني — اكبس حفظ مرّة تانية');
          var mem = inv().find(function (x) { return String(x.id) === String(f.id); }); if (mem) { mem.items_snapshot = snap; mem.updated_at = r[0].updated_at || at; }
          audit({ action: 'eu_parcel_serial', entity: 'gmt_eu_parcels', entityId: String(s.id), entityName: s.title, field: 'السيريال', oldValue: k.mine.map(serCode).join(' · '), newValue: list.map(serCode).join(' · ') });
          toast(list.length ? '✅ انحفظ الرقم ' + list.map(serCode).join(' · ') : 'انشال الرقم', 'ok'); paintList(); if (typeof serDone === 'function') serDone();
        }
      });
      if (E && !h.mine.length && g.GMTScan && GMTScan.camera && !(g.matchMedia && matchMedia('(pointer:fine)').matches)) { var cb = document.querySelector('#gmt-serial-entry [data-se-cam]'); if (cb) cb.click(); }   /* عالموبايل: الكاميرا بتفتح لحالها */
      return E;
    }
    var serDone = null;
    /* رقم باكيت انمسح بشاشة السيريال ⇒ رسالة واضحة بدل «ما انقرا» */
    function parcelNo(raw) {
      var t = String(raw == null ? '' : raw).replace(/\s+/g, ''), m = /^\d{11,}$/.test(t) || /5\d{13}/.test(t) ? matchTrack(t, LIST)[0] : null;
      return m || /^5\d{13}$/.test(t) ? 'هاد رقم باكيت' + (m ? ' «' + String(m.title || '').slice(0, 40) + '»' : '') + ' مو رقم الجهاز. سكّر هالشاشة وامسحه من «📷 امسح واستلم»' : '';
    }
    /* في باكيتات تانية بنقطة الاستلام أو طالعة اليوم؟ */
    function othersNow() { return LIST.some(function (x) { return isOpen(x) && (x.status === 'pickup' || x.status === 'delivered' || x.auto_code === 'OutForDelivery'); }); }
    /* ═══ (PUR-F60 · seq 2483) «بمسح رقم التتبّع عن الإشعار وبأكّد الاستلام» — كذا إشعار ورا بعض (كاميرا · قارئ لاسلكي · كتابة) ⇐ كلّ رقم قطعته ⇐ تأكيد واحد.
       ما بتنكتب ولا حالة قبل كبسة التأكيد، والكتابة من patchStatus نفسها. */
    function scanReceive(c0) {   /* c0: رقم جاي من شبكة المسح (gmt-scancard.js) */
      var S = [], busy = false;   /* {code, ids[], done} */
      var v = document.createElement('div'); v.setAttribute('data-eu-scanbox', ''); v.setAttribute('data-gmt-modal', '');
      GMTUI.cover(v, 'z-index:9600;background:#f1f5f9;overflow:auto;box-sizing:border-box');
      v.dir = 'rtl';
      v.innerHTML = '<div style="max-width:620px;margin:0 auto;padding:12px;box-sizing:border-box"><div class="u-head" style="align-items:center"><span class="u-head__name">📷 امسح واستلم</span><button type="button" data-sc-x class="u-btn u-btn--second u-btn--sm" style="margin-inline-start:auto">✕ إغلاق</button></div>' +
        '<div style="font-size:12.5px;font-weight:700;color:#475569;margin-bottom:8px">قرّب الكاميرا على الباركود أو الرقم — بيقرا لحاله، وبعدها أكّد فوراً.</div>' +
        '<button type="button" data-sc-cam class="u-btn u-btn--primary" style="width:100%;margin-bottom:8px">📷 افتح الكاميرا</button>' +
        '<div style="display:flex;gap:6px;margin-bottom:10px"><input data-sc-in dir="ltr" autocomplete="off" placeholder="أو اكتب الرقم / القارئ اللاسلكي" class="u-field" style="flex:1;min-width:0"><button type="button" data-sc-add class="u-btn u-btn--second">أضف</button></div>' +
        '<div data-sc-list></div><div data-sc-left></div></div>';
      document.body.appendChild(v); serDone = function () { if (v.isConnected) paintScan(); };
      var row = function (id) { return parcelById(id); };
      function pend() { return S.filter(function (x) { return x.ids.length === 1 && row(x.ids[0]) && isOpen(row(x.ids[0])); }); }
      function pick(s) { var ph = arr(s.photos).filter(function (p) { return p && validUrl(p.url); })[0]; return ph ? '<img src="' + esc(ph.url) + '" alt="" style="width:52px;height:52px;object-fit:cover;border-radius:10px;flex:none">' : '<span style="width:52px;height:52px;border-radius:10px;background:#e2e8f0;display:flex;align-items:center;justify-content:center;font-size:22px;flex:none">📦</span>'; }
      /* (PUR-F103 · سجلّ 3236 «كيف هذا الطرد مو مسجل عندك؟») رقم ما إلو قطعة ⇒ بيتسجّل من هون: الاسم إلزامي، والكلفة إذا معروفة. بعدها بيصير «جاهز للتأكيد» متل غيره */
      function newBox(x, i) {
        var n = x.nw; if (!n) return '<button type="button" data-sc-new="' + i + '" class="u-btn u-btn--second u-btn--sm" style="margin-top:6px">＋ سجّله كقطعة جديدة</button>';
        var inp = function (k, ph, ex) { return '<input data-sc-nf="' + k + '" data-i="' + i + '" value="' + esc(n[k]) + '" placeholder="' + ph + '" class="u-field" style="margin-top:6px;width:100%;box-sizing:border-box"' + (ex || '') + '>'; };
        return inp('title', 'شو القطعة؟') + inp('eur', 'كلفتها كلّها € (إذا بتعرفها)', ' inputmode="decimal" dir="ltr"') + inp('tracking', 'رقم التتبّع', ' dir="ltr"') +
          '<button type="button" data-sc-newok="' + i + '"' + (busy ? ' disabled' : '') + ' class="u-btn u-btn--dark u-btn--sm" style="margin-top:6px">💾 سجّلها</button>';
      }
      async function addNew(x) {
        var n = x.nw, title = String(n.title || '').trim(), tv = normTrack(n.tracking), raw = arDigits(n.eur).replace(/[€\s]/g, '').replace(',', '.'), eur = raw === '' ? 0 : Number(raw);
        if (!title) { toast('اكتب شو القطعة', 'err'); return; }
        if (!/^[A-Z0-9]{8,40}$/.test(tv)) { toast('رقم التتبّع مو كامل، صحّحه', 'err'); return; }
        if (!isFinite(eur) || eur < 0) { toast('الكلفة لازم تكون رقم', 'err'); return; }
        var d = dupTrack(tv, null); if (d) { toast(dupMsg(d), 'err'); return; }
        var iv = eur ? inv().filter(function (q) { return q && q.inv_type === 'germany' && q.status === 'transit'; }).sort(function (a, b) { return Number(b.id) - Number(a.id); })[0] : null;
        busy = true; paintScan();
        try {
          var v0 = { title: title, tracking: tv, carrier: carrierOf(tv, title) || 'other', source: 'other', status: 'delivered', eur_price: r2(eur), eur_protection: 0, eur_shipping: 0, eur_discount: 0, invoice_id: iv ? iv.id : null,
            note: 'انضافت من «امسح واستلم»' + (eur ? '' : ' · ناقص السعر، لهيك مو مربوطة بفاتورة'), updated_at: new Date().toISOString(), created_by: who() || null, updated_by: who() || null };
          var rr = await req('POST', 'gmt_eu_parcels', v0), nr = rr && rr[0]; if (!nr) throw new Error('ما رجع تأكيد الحفظ');
          audit({ action: 'eu_parcel_add', entity: 'gmt_eu_parcels', entityId: String(nr.id), entityName: title, field: '', oldValue: '', newValue: tv + ' · ' + r2(eur) + '€ · ' + stName('delivered') });
          x.ids = [nr.id]; x.code = tv; x.nw = null; toast('انحفظت ✅ هلّق أكّد استلامها', 'ok');
          await loadAll();
        } catch (err) { toast('تعذّر الحفظ: ' + emsg(err), 'err'); }
        busy = false; paintScan();
      }
      function paintScan() {
        var P = pend(), noTr = LIST.filter(function (s) { return isOpen(s) && !String(s.tracking || '').trim(); });
        v.querySelector('[data-sc-list]').innerHTML = S.map(function (x, i) {
          var M = x.ids.map(row).filter(Boolean), s = M[0], one = M.length === 1, col, msg, act = '';
          if (!M.length) { col = '#dc2626'; msg = 'ما في قطعة بهالرقم'; act = noTr.length ? '<select data-sc-link="' + i + '" class="u-field" style="margin-top:6px"><option value="">اربطه بقطعة لسّا بلا رقم…</option>' + noTr.map(function (q) { return '<option value="' + esc(q.id) + '">' + esc(q.title) + '</option>'; }).join('') + '</select>' : ''; act += newBox(x, i); }
          else if (!one) { col = '#dc2626'; msg = 'هالرقم على ' + M.length + ' قطع — صحّح الرقم أوّلاً: ' + M.map(function (q) { return esc(q.title); }).join(' · '); }
          else if (x.done) { col = '#15803d'; msg = '✅ تأكّد استلامها هلّق'; act = '<div style="margin-top:6px">' + serBtn(s, inv().find(function (q) { return String(q.id) === String(s.invoice_id); })) + '</div>'; }
          else if (s.status === 'arrived') { col = '#64748b'; msg = 'مستلمة من قبل'; }
          else { col = '#1d4ed8'; msg = 'جاهزة للتأكيد · ' + esc(stName(s.status)); if (P.length > 1) act = '<button type="button" data-sc-one="' + esc(s.id) + '"' + (busy ? ' disabled' : '') + ' class="u-btn u-btn--second u-btn--sm" style="margin-top:6px">✅ أكّد هي بس</button>'; }
          return '<div data-sc-row="' + esc(x.code) + '" class="u-card u-card--tight" style="margin-bottom:8px;border-inline-start:5px solid ' + col + '"><div style="display:flex;gap:10px;align-items:center">' + (one ? pick(s) : '') +
            '<div style="flex:1;min-width:0"><div style="font-weight:900;font-size:15px;overflow-wrap:anywhere">' + (one ? esc(s.title) : '❓') + '</div>' + (one && s.seller ? '<div style="font-size:12px;color:#475569">👤 ' + esc(s.seller) + '</div>' : '') +
            '<div dir="ltr" style="font-size:12px;color:#64748b;text-align:right;overflow-wrap:anywhere">' + esc(x.code) + '</div><div style="font-size:12.5px;font-weight:800;color:' + col + '">' + msg + '</div>' + act + '</div>' +
            (x.done ? '' : '<button type="button" data-sc-del="' + i + '" aria-label="شيل من القائمة" class="u-btn u-btn--second u-btn--sm">✕</button>') + '</div></div>';
        }).join('') + (P.length ? '<button type="button" data-sc-ok class="u-btn u-btn--primary" style="width:100%;position:sticky;bottom:8px"' + (busy ? ' disabled' : '') + '>' + (busy ? '⏳ عم أكّد…' : '✅ أكّد استلام ' + (P.length === 1 ? 'القطعة' : 'الـ' + P.length + ' قطع')) + '</button>' : '');
        var seen = {}; S.forEach(function (x) { x.ids.forEach(function (id) { seen[String(id)] = 1; }); });
        var left = LIST.filter(function (s) { return (s.status === 'pickup' || s.status === 'delivered') && !seen[String(s.id)]; });
        /* (المالك 3211 «واصلني ٣ والتراكينج بيقول ٢») المحلّ بيسلّم الباكيت قبل ما موقع الشركة يحدّث بنصّ ساعة ⇐ الطالعين للتوصيل اليوم بيبيّنوا هون كمان */
        var soon = LIST.filter(function (s) { return isOpen(s) && s.status !== 'pickup' && s.status !== 'delivered' && s.auto_code === 'OutForDelivery' && !seen[String(s.id)]; });
        v.querySelector('[data-sc-left]').innerHTML = left.length ? '<div style="margin-top:12px;font-size:12.5px;font-weight:800;color:#92400e;background:#fffbeb;border-radius:12px;padding:8px 12px">📍 لسّا ناطرين استلام وما انمسحوا (' + left.length + '):' + left.map(function (s) { return '<div>• ' + esc(s.title) + '</div>'; }).join('') + '</div>' : '';
        if (soon.length) v.querySelector('[data-sc-left]').innerHTML += '<div data-sc-soon style="margin-top:8px;font-size:12.5px;font-weight:800;color:#1e40af;background:#eff6ff;border-radius:12px;padding:8px 12px">🚚 طالعين للتوصيل اليوم، وممكن المحلّ يعطيك ياهن قبل ما يتحدّث موقع الشركة (' + soon.length + '):' + soon.map(function (s) { return '<div>• ' + esc(s.title) + '</div>'; }).join('') + '<div style="font-weight:700">إذا صاروا بإيدك امسحهم عادي.</div></div>';
      }
      function take(code) {
        code = String(code == null ? '' : code).trim(); if (!code) return '';
        var M = matchTrack(code, LIST), key = M.length ? M.map(function (s) { return s.id; }).join() : normTrack(code);
        if (S.some(function (x) { return (x.ids.length ? x.ids.join() : normTrack(x.code)) === key; })) return 'ممسوح قبل شوي' + (M[0] ? ': ' + M[0].title : '');
        S.unshift({ code: M.length === 1 ? M[0].tracking : code, ids: M.map(function (s) { return s.id; }) }); paintScan();
        try { if (!M.length && g.GMTSound) GMTSound.play('warn'); } catch (_) {}
        return !M.length ? '⚠️ ما في قطعة بهالرقم: ' + code : M.length > 1 ? '⚠️ الرقم على كذا قطعة' : M[0].title + (isOpen(M[0]) ? '' : ' — مستلمة من قبل');
      }
      var inp = v.querySelector('[data-sc-in]'), buf = '', last = 0;
      function fromInput() { var c = inp.value; if (!c.trim()) { inp.focus(); toast('اكتب رقم الطرد بالخانة أوّل، أو افتح الكاميرا', 'err'); return; }   /* (سجلّ الأخطاء 30 ك1) كان بيسكت */
        inp.value = ''; var m = take(c); if (/^(⚠️|ممسوح)/.test(m)) toast(m, 'err'); }
      inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); fromInput(); } });
      /* القارئ اللاسلكي والتركيز برّا الخانة */
      function keys(e) {
        if (!v.isConnected) { document.removeEventListener('keydown', keys, true); return; }
        if (/^(input|select|textarea)$/i.test((e.target && e.target.tagName) || '') || e.ctrlKey || e.metaKey || e.altKey) return;
        var now = Date.now();
        if (e.key === 'Enter' || e.key === 'Tab') { var c = buf; buf = ''; if (c.length >= 6 && now - last < 300) { e.preventDefault(); e.stopPropagation(); var m = take(c); if (/^(⚠️|ممسوح)/.test(m)) toast(m, 'err'); } return; }
        if (e.key && e.key.length === 1) { if (now - last > 120) buf = ''; buf += e.key; last = now; }
      }
      document.addEventListener('keydown', keys, true);
      function shut() { document.removeEventListener('keydown', keys, true); v.remove(); paintList(); }
      v.addEventListener('input', function (e) { var k = e.target.getAttribute && e.target.getAttribute('data-sc-nf'), x = k && S[Number(e.target.getAttribute('data-i'))]; if (x && x.nw) x.nw[k] = e.target.value; });
      v._gmtClose = shut;
      v.addEventListener('change', async function (e) {
        var se = e.target.closest && e.target.closest('[data-sc-link]'); if (!se || !se.value) return;
        var x = S[Number(se.getAttribute('data-sc-link'))], q = row(se.value); if (!x || !q) return; se.disabled = true;
        try {
          var tv = normTrack(x.code), d = dupTrack(tv, q.id); if (d) { toast(dupMsg(d), 'err'); paintScan(); return; }
          var pt = { tracking: tv, updated_at: new Date().toISOString(), updated_by: who() || null }, cg = carrierOf(tv, [q.title, q.note, q.status_note].join(' '));
          if ((!q.carrier || q.carrier === 'other') && cg && cg !== 'other') pt.carrier = cg;
          var rr = await req('PATCH', 'gmt_eu_parcels?id=eq.' + encodeURIComponent(q.id) + '&or=(tracking.is.null,tracking.eq.)', pt);
          if (!rr || !rr.length) toast('القطعة صار إلها رقم من مكان تاني — حدّثتلك القائمة', 'err');
          else { audit({ action: 'eu_parcel_tracking', entity: 'gmt_eu_parcels', entityId: String(q.id), entityName: q.title, field: 'رقم التتبّع', oldValue: q.tracking || '', newValue: tv }); x.ids = [q.id]; x.code = tv; }
          await loadAll();
        } catch (err) { toast('تعذّر الربط: ' + emsg(err), 'err'); }
        paintScan();
      });
      v.addEventListener('click', async function (e) {
        var t = e.target; if (!t.closest) return; e.stopPropagation();
        if (t.closest('[data-sc-x]')) { shut(); return; }
        var nb = t.closest('[data-sc-new]'); if (nb) { var nx0 = S[Number(nb.getAttribute('data-sc-new'))]; if (nx0 && !busy) { nx0.nw = { title: '', eur: '', tracking: trackFrom(nx0.code) }; paintScan(); var nf = v.querySelector('[data-sc-nf="title"]'); if (nf) nf.focus(); } return; }
        var nk = t.closest('[data-sc-newok]'); if (nk) { var nx1 = S[Number(nk.getAttribute('data-sc-newok'))]; if (nx1 && nx1.nw && !busy) await addNew(nx1); return; }
        var sr = t.closest('[data-eu-ser]'); if (sr) { openSer(row(sr.getAttribute('data-eu-ser'))); return; }
        if (t.closest('[data-sc-add]')) { fromInput(); return; }
        var dl = t.closest('[data-sc-del]'); if (dl) { if (!busy) { S.splice(Number(dl.getAttribute('data-sc-del')), 1); paintScan(); } return; }
        if (t.closest('[data-sc-cam]')) {
          if (!(g.GMTScan && GMTScan.camera)) { toast('الماسح لسّا عم يتحمّل — جرّب بعد ثانية', 'err'); return; }
          GMTScan.camera(function (c) {
            var n0 = S.length, m = take(c), x = S[0];
            if (S.length > n0 && x.ids.length === 1) {   /* مسحة وحدة ⇒ الكاميرا بتسكّر وزرّ التأكيد قدّامك */
              var cb = v.querySelector('[data-sc-cam]'); if (cb) { cb.textContent = '📷 امسح قطعة تانية'; cb.className = 'u-btn u-btn--second'; } v.scrollTop = 0; toast('✓ ' + m, 'ok'); return { close: true };
            }
            return m;
          }, { continuous: true, track: true, title: '📷 امسح الباركود أو الرقم المكتوب (Sendungs-ID)', showLabelText: false, known: function () { return LIST.filter(isOpen).map(function (s) { return String(s.tracking || '').replace(/\s+/g, ''); }).filter(Boolean); } });
          return;
        }
        var o1 = t.closest('[data-sc-one]'); if (o1 || t.closest('[data-sc-ok]')) {
          if (busy) return; if (!isAdm()) { toast('تأكيد «وصلتني» للأدمن بس', 'err'); return; }
          var P = pend(), ok = 0; if (o1) P = P.filter(function (x) { return String(x.ids[0]) === o1.getAttribute('data-sc-one'); }); busy = true; paintScan();
          for (var i = 0; i < P.length; i++) {
            var s = row(P[i].ids[0]); if (!s || !isOpen(s)) continue;
            var d3 = dupTrack(s.tracking, s.id); if (d3) { toast(dupMsg(d3), 'err'); continue; }
            try { if (await patchStatus(s, 'arrived')) { P[i].done = true; ok++; } } catch (err) { toast('«' + String(s.title || '').slice(0, 30) + '»: ' + emsg(err), 'err'); }
          }
          try { await loadAll(); } catch (_) {}
          busy = false; paintScan(); paintList();
          /* (PUR-F100 · المالك 3211 «الأوّل انمسح والتاني صار يتصوّر وما ينمسح») كانت كاميرا «سيريال القطعة» تنفتح لحالها بعد التأكيد، والباكيت التاني ينمسح فيها وهي بتدوّر على S/N. هلّق إذا في غيره ناطر: السيريال بكبسة من سطر القطعة، والكاميرا للباكيت اللي بعده */
          if (ok === 1 && P.length === 1 && !othersNow()) openSer(row(P[0].ids[0]), true);
          else if (ok && v.isConnected) { var nx = v.querySelector('[data-sc-cam]'); if (nx) { nx.textContent = '📷 امسح الباكيت اللي بعده'; nx.className = 'u-btn u-btn--primary'; } v.scrollTop = 0; }
          if (ok) toast('✅ تأكّد استلام ' + ok + (ok < P.length ? ' من ' + P.length + ' — الباقي لسّا بالقائمة' : ''), ok < P.length ? 'err' : 'ok');
        }
      });
      paintScan(); if (c0) { take(c0); return; }
      if (g.GMTScan && GMTScan.camera && !(g.matchMedia && matchMedia('(pointer:fine)').matches)) v.querySelector('[data-sc-cam]').click();   /* عالموبايل: الكاميرا بتفتح لحالها */
      if (g.matchMedia && matchMedia('(pointer:fine)').matches) inp.focus();
    }
    w.addEventListener('click', async function (e) {
      var t = e.target; if (!t.closest) return;
      if (t === w || t.closest('[data-eu-x]')) { w.remove(); return; }
      if (t.closest('[data-eu-scan]')) { scanReceive(); return; }
      if (t.closest('[data-eu-new]')) { st.edit = 'new'; st.autoCarrier = true; paint(); return; }
      if (t.closest('[data-eu-cancel-form]')) { st.edit = null; paint(); return; }
      var nv = t.closest('[data-eu-nav]'); if (nv) { var bs = box.querySelector('[data-eu-bans]'); if (bs) bs.scrollBy({ left: Number(nv.getAttribute('data-eu-nav')) * -Math.max(140, bs.clientWidth * 0.7), behavior: 'smooth' }); return; }   /* RTL: scrollLeft سالب ⇒ التالي = يسار */
      var f = t.closest('[data-eu-f]'); if (f) { var fk = f.getAttribute('data-eu-f'); st.f = (f.hasAttribute('data-eu-ban') && st.f === fk) ? 'all' : fk; paintList(); return; }
      var ed = t.closest('[data-eu-edit]'); if (ed) { st.edit = ed.getAttribute('data-eu-edit'); st.autoCarrier = false; paint(); var F = box.querySelector('[data-eu-form]'); if (F) F.scrollIntoView({ block: 'start' }); return; }
      /* (PUR-F35 · المالك B1947 «حتى القطعة القديمة اللي ما لها رقم تتبّع ممكن أضيف رقم بدل الإيصال») زرّ سريع: الرقم بكبسة بلا ما تفتح نموذج التعديل */
      var at = t.closest('[data-eu-addtrack]'); if (at) {
        var ps = parcelById(at.getAttribute('data-eu-addtrack')); if (!ps) return;
        var tv = await ask('رقم التتبّع للقطعة «' + String(ps.title || '').slice(0, 40) + '»؟ (الصقه أو اكتبه)');
        tv = String(tv == null ? '' : tv).replace(/\s+/g, '').trim(); if (!tv) return;
        var d1 = dupTrack(tv, ps.id); if (d1) { toast(dupMsg(d1), 'err'); return; }
        var pt = { tracking: tv, updated_at: new Date().toISOString(), updated_by: who() || null };
        if (!ps.carrier || ps.carrier === 'other') { var cg = carrierOf(tv, [ps.title, ps.note, ps.status_note].join(' ')); if (cg && cg !== 'other') pt.carrier = cg; }
        try {
          var rr = await req('PATCH', 'gmt_eu_parcels?id=eq.' + encodeURIComponent(ps.id), pt);
          if (!rr || !rr.length) { toast('ما انحفظ الرقم — جرّب مرّة تانية', 'err'); return; }
          audit({ action: 'eu_parcel_tracking', entity: 'gmt_eu_parcels', entityId: String(ps.id), entityName: ps.title, field: 'رقم التتبّع', oldValue: ps.tracking || '', newValue: tv });
          await loadAll(); paintList(); toast('✅ انحفظ رقم التتبّع' + (pt.carrier ? ' · الشركة: ' + (CARRIERS[pt.carrier] || pt.carrier) : '') + (carrierWarning(tv, pt.carrier || ps.carrier, [ps.title, ps.note, ps.status_note].join(' ')) ? ' — ⚠️ رقم ١٤ خانة ممكن يكون Hermes أو DPD: تأكّد من الشركة (✏️ تعديل)' : ''), 'ok');
        } catch (err) { toast('تعذّر الحفظ: ' + emsg(err), 'err'); }
        return;
      }
      var sc = t.closest('[data-eu-setcarr]'); if (sc) {
        var pc = parcelById(sc.getAttribute('data-eu-id')), nk = sc.getAttribute('data-eu-setcarr'); if (!pc || !CARRIERS[nk]) return;
        try {
          var rc = await req('PATCH', 'gmt_eu_parcels?id=eq.' + encodeURIComponent(pc.id), { carrier: nk, updated_at: new Date().toISOString(), updated_by: who() || null });
          if (!rc || !rc.length) { toast('ما انحفظت الشركة — جرّب مرّة تانية', 'err'); return; }
          audit({ action: 'eu_parcel_carrier', entity: 'gmt_eu_parcels', entityId: String(pc.id), entityName: pc.title, field: 'شركة الشحن', oldValue: pc.carrier || '', newValue: nk });
          await loadAll(); paintList(); toast('✅ الشركة: ' + CARRIERS[nk] + ' — صار فيه زرّ تتبّع وبينفحص تلقائياً');
        } catch (err) { toast('تعذّر الحفظ: ' + emsg(err), 'err'); }
        return;
      }
      var mo = t.closest('[data-eu-more]'); if (mo) { var mid = mo.getAttribute('data-eu-more'); st.more[mid] = !st.more[mid]; paintList(); return; }
      if (t.closest('[data-eu-showdone]')) { st.showDone = true; paintList(); return; }
      var hb = t.closest('[data-eu-hist-btn]'); if (hb) { var hid = hb.getAttribute('data-eu-hist-btn'); st.hist = st.hist === hid ? null : hid; paintBoxes(); return; }
      if (t.closest('[data-eu-retry]')) { t.closest('[data-eu-retry]').disabled = true; await loadAll(); paintList(); if (LOADERR) toast('لسّا الاتصال مقطوع — جرّب بعد شوي', 'err'); return; }
      var sr = t.closest('[data-eu-ser]'); if (sr) { openSer(parcelById(sr.getAttribute('data-eu-ser'))); return; }
      var gt = t.closest('[data-eu-got]'); if (gt) { var gs = parcelById(gt.getAttribute('data-eu-got')); if (!gs) return; var d3 = dupTrack(gs.tracking, gs.id); if (d3) { toast('⛔ ما بنأكّد الوصول: رقم هالقطعة نفسه على «' + String(d3.title || '').slice(0, 40) + '» — صحّح الرقم أولاً (ممكن تختلط الشحنتين)', 'err'); return; } gt.disabled = true;
        try { var gr = await patchStatus(gs, 'arrived'); if (gr) { await loadAll(); toast('✅ تمام — صارت «وصلتني». صوّرها بـ«📷 صوّرها»', 'ok'); } paintList(); if (gr) openSer(parcelById(gs.id), true); } catch (err) { toast('تعذّر: ' + emsg(err), 'err'); paintList(); } return; }
      if (t.closest('[data-eu-live-go]')) {
        if (!LIVE.ready) { toast('الإضافة غير مثبّتة — وهي اختيارية: النظام بيتتبّع الطرود لحاله', 'err'); return; }
        var nl = LIST.filter(function (x) { return isOpen(x) && x.tracking; }).map(function (x) { return String(x.tracking).replace(/\s+/g, ''); }); nl = nl.filter(function (x, i) { return nl.indexOf(x) === i; }).slice(0, 10);
        if (!nl.length) { toast('ما في أرقام تتبّع مفتوحة', 'err'); return; }
        g.postMessage({ gmtTrackAsk: { nums: nl } }, g.location.origin); toast('🔄 عم يتحدّث ' + nl.length + ' رقم… (تبويب خلفيّ بيفتح ويسكّر لحاله)', 'ok'); return;
      }
      if (t.closest('[data-eu-track4all]')) {
        var n4 = LIST.filter(function (x) { return isOpen(x) && x.tracking; }).map(function (x) { return String(x.tracking).replace(/\s+/g, ''); });
        n4 = n4.filter(function (x, i) { return n4.indexOf(x) === i; });
        if (!n4.length) { toast('ما في أرقام تتبّع مفتوحة', 'err'); return; }
        var cut4 = n4.length > 10; n4 = n4.slice(0, 10);   /* الموقع بيقبل حتى ١٠ أرقام، رقم لكلّ سطر */
        try { await navigator.clipboard.writeText(n4.join('\n')); toast('اننسخ ' + n4.length + ' رقم' + (cut4 ? ' (أوّل ١٠ بس — الموقع حدّه ١٠)' : '') + ' ✅ — الصقهم بخانة الموقع', 'ok'); } catch (_) { toast('انسخهم يدوياً: ' + n4.join(' '), 'err'); }
        try { window.open('https://www.4tracking.net/ar', '_blank', 'noopener'); } catch (_) {}
        return;
      }
      if (t.closest('[data-eu-copyall]')) {
        var nums = LIST.filter(function (x) { return isOpen(x) && x.tracking; }).map(function (x) { return String(x.tracking).replace(/\s+/g, ''); });
        nums = nums.filter(function (x, i) { return nums.indexOf(x) === i; });
        if (!nums.length) { toast('ما في أرقام تتبّع مفتوحة', 'err'); return; }
        try { await navigator.clipboard.writeText(nums.join('\n')); toast('اننسخ ' + nums.length + ' رقم ✅ — الصقهم بموقع الشركة', 'ok'); } catch (_) { toast('انسخهم يدوياً: ' + nums.join(' '), 'err'); } return;
      }
      if (t.closest('[data-eu-map]')) return;
      var sp = t.closest('[data-eu-split]'); if (sp) { openSplit(sp.getAttribute('data-eu-split')); return; }
      var phb = t.closest('[data-eu-photos]'); if (phb) { var pid0 = phb.getAttribute('data-eu-photos'); st.ph = st.ph && String(st.ph.id) === pid0 ? null : { id: pid0 }; st.split = null; paintBoxes(); return; }
      if (t.closest('[data-ph-close]')) { st.ph = null; paintBoxes(); return; }
      if (t.closest('[data-sp-close]')) { st.split = null; paintBoxes(); return; }
      if (st.split && t.closest('[data-eu-split-box]')) {
        var S = st.split;
        if (t.closest('[data-sp-add]')) { S.rows.push(blankRow()); repaintSplit(); return; }
        var dl = t.closest('[data-sp-del]'); if (dl) { S.rows.splice(Number(dl.getAttribute('data-sp-del')), 1); repaintSplit(); return; }
        if (t.closest('[data-sp-dist]')) { if (!distribute(S.rows)) toast('اكتب سعر المبيع للقطع أوّلاً', 'err'); else repaintSplit(); return; }
        var spn = t.closest('[data-sp-new]'); if (spn) { var rn = spn.closest('[data-sp-row]'); newPartProduct(Number(rn.getAttribute('data-sp-row')), (rn.querySelector('[data-sp-q]') || {}).value); return; }
        var pk = t.closest('[data-sp-pick]');
        if (pk) { var re = pk.closest('[data-sp-row]'), ri = Number(re.getAttribute('data-sp-row')), pp = (S.sugs[ri] || [])[Number(pk.getAttribute('data-sp-pick'))], rw = S.rows[ri];
          if (pp && rw) { rw.product_id = pp.id; rw.barcode = pp.barcode || ''; rw.pname = pp.name; if (rw.sale === '' || rw.sale == null) rw.sale = pp.price == null ? '' : pp.price; if (!String(rw.name || '').trim()) rw.name = pp.name; repaintSplit(); } return; }
        if (t.closest('[data-sp-save]')) { saveSplit(); return; }
      }
      var ap = t.closest('[data-eu-apply]'); if (ap) { rpcSplit('gmt_eu_apply_split', ap.getAttribute('data-eu-apply'), 'تطبيق التفكيك: سطر القطعة المجمّعة بالفاتورة رح ينستبدل بالقطع المفكّكة بنفس المجموع بالضبط. تكمّل؟', 'انطبّق التفكيك على الفاتورة ✅'); return; }
      var un = t.closest('[data-eu-undo]'); if (un) { rpcSplit('gmt_eu_undo_split', un.getAttribute('data-eu-undo'), 'التراجع: رح يرجع سطر القطعة المجمّعة بالفاتورة متل ما كان. تكمّل؟', 'رجع سطر الفاتورة متل ما كان ✅'); return; }
      if (t.closest('[data-eu-track]') || t.closest('[data-eu-track4]')) return;   /* (B1487) رابط عادي target=_blank — المتصفّح ما بيمنعه (كان window.open ⇒ «popup_blocked») */
      if (t.closest('[data-eu-parse]')) { fillFromPaste(); return; }
      var rt = t.closest('[data-eu-rate]'); if (rt) { setRate(rt.getAttribute('data-eu-rate')); return; }
      var sy = t.closest('[data-eu-sync]'); if (sy) { syncNow(sy); return; }
      var cp = t.closest('[data-eu-copy]'); if (cp) { var tx = cp.getAttribute('data-eu-copy'); try { await navigator.clipboard.writeText(tx); toast('اننسخ ✅', 'ok'); } catch (_) { toast('تعذّر النسخ — انسخه يدوياً: ' + tx, 'err'); } return; }
      var ii = t.closest('[data-eu-inv]'); if (ii) { e.preventDefault(); if (o.onOpenInv) { w.remove(); o.onOpenInv(ii.getAttribute('data-eu-inv')); } return; }
      if (t.closest('[data-eu-save]')) {
        var v = readForm(); if (!v.title) { toast('اكتب اسم القطعة', 'err'); return; }
        var isNew = st.edit === 'new', cur = isNew ? null : LIST.find(function (s) { return String(s.id) === String(st.edit); });
        var d2 = v.status !== 'cancelled' ? dupTrack(v.tracking, isNew ? null : st.edit) : null; if (d2) { toast(dupMsg(d2), 'err'); return; }
        if (v.status === 'cancelled' && (!cur || cur.status !== 'cancelled')) { var why = await askWhy('سبب إلغاء القطعة؟ (ما بتنحذف — بتضلّ بالسجلّ)'); if (!why || !String(why).trim()) { toast('لازم تكتب سبب الإلغاء', 'err'); return; } v.cancel_reason = String(why).trim(); }
        try {
          var r, ch = {};
          if (v.status === 'arrived' && (!cur || cur.status !== 'arrived') && !isAdm()) { toast('تأكيد «وصلتني» للأدمن بس', 'err'); return; }
          if (isNew) { v.updated_at = new Date().toISOString(); v.created_by = who() || null; v.updated_by = v.created_by; r = await req('POST', 'gmt_eu_parcels', v); }
          else {
            /* (B1541) بنبعت اللي تغيّر بس، ومشروط على آخر تعديل شفناه — ما منمسح حالة غيّرها البوت بالأثناء */
            Object.keys(v).forEach(function (k) { var a0 = cur ? cur[k] : undefined, b0 = v[k]; if (/^eur_/.test(k)) { if (num(a0) !== num(b0)) ch[k] = b0; } else if (String(a0 == null ? '' : a0) !== String(b0 == null ? '' : b0)) ch[k] = b0; });
            if (!Object.keys(ch).length) { st.edit = null; paint(); toast('ما في تغيير', 'ok'); return; }
            ch.updated_at = new Date().toISOString(); ch.updated_by = who() || null;
            r = await req('PATCH', 'gmt_eu_parcels?id=eq.' + encodeURIComponent(st.edit) + (cur && cur.updated_at ? '&updated_at=eq.' + encodeURIComponent(cur.updated_at) : ''), ch);
            if (!r || !r.length) { await loadAll(); toast('القطعة انعدّلت من مكان تاني (البوت أو جهاز تاني) بالأثناء — فتحتلك آخر نسخة، عيد تعديلك', 'err'); paint(); return; }
          }
          var row = r && r[0];
          audit({ action: isNew ? 'eu_parcel_add' : (cur && cur.status !== v.status ? 'eu_parcel_status' : 'eu_parcel_edit'), entity: 'gmt_eu_parcels', entityId: String(row ? row.id : st.edit), entityName: v.title,
            field: isNew ? '' : Object.keys(ch).filter(function (k) { return EF_AR[k]; }).map(function (k) { return EF_AR[k]; }).join('، '),
            oldValue: isNew ? '' : efText(ch, cur), newValue: isNew ? (v.tracking ? v.tracking + ' · ' : '') + eurTotal(v) + '€ · ' + stName(v.status) : efText(ch, v) });
          await loadAll(); st.edit = null; paint(); toast('انحفظت ✅', 'ok');
        } catch (err) { toast('تعذّر الحفظ: ' + emsg(err), 'err'); }
      }
    });
    w.addEventListener('input', function (e) {
      var t = e.target; if (!t || !t.matches) return;
      if (t.matches('[data-eu-q]')) { st.q = t.value; paintList(); return; }
      if (t.matches('[data-ef="title"]')) { paintHist(); }
      if (t.matches('[data-eu-paste]')) { st.carrierContext = ''; if (e.inputType === 'insertFromPaste') setTimeout(fillFromPaste, 0); return; }   /* (B1490) لصق ⇒ تعبئة فوراً */
      var sr = t.closest && t.closest('[data-sp-row]');
      if (sr && st.split) {
        var rw2 = st.split.rows[Number(sr.getAttribute('data-sp-row'))];
        if (rw2) {
          if (t.matches('[data-sp-n]')) rw2.name = t.value; else if (t.matches('[data-sp-qty]')) rw2.qty = t.value; else if (t.matches('[data-sp-sale]')) rw2.sale = t.value; else if (t.matches('[data-sp-pct]')) rw2.pct = t.value;
          else if (t.matches('[data-sp-q]')) { searchProducts(sr, t.value); return; }
          refreshSplit();
        } return;
      }
      if (t.matches('[data-ef="tracking"],[data-ef="carrier"],[data-ef="track_url"]')) {   /* (A1916) شحنة DHL ⇒ الرمز البريدي الافتراضي إذا فاضي */
        var cz = box.querySelector('[data-ef="carrier"]'), zz = box.querySelector('[data-ef="recipient_zip"]');
        setTimeout(function () { if (cz && zz && cz.value === 'dhl' && !String(zz.value || '').trim() && DEFAULT_ZIP) zz.value = DEFAULT_ZIP; }, 0);
      }
      if (t.matches('[data-ef="track_url"]')) {   /* (A1916) رابط التتبّع ⇒ الرقم والشركة منه (إذا الخانتين فاضيين/آليّتين) */
        var fl = fromLink(t.value), tkEl = box.querySelector('[data-ef="tracking"]'), cEl = box.querySelector('[data-ef="carrier"]');
        if (fl && tkEl && fl.number && !String(tkEl.value || '').trim()) { tkEl.value = fl.number; try { tkEl.dispatchEvent(new Event('input', { bubbles: true })); } catch (_) {} }
        if (fl && fl.carrier && cEl && (cEl.value === 'other' || !cEl.value)) cEl.value = fl.carrier;
      }
      if (t.matches('[data-ef="tracking"]')) {
        var c = box.querySelector('[data-ef="carrier"]'), warning = box.querySelector('[data-eu-carrier-warn]');
        if (st.autoCarrier && c) c.value = carrierOf(t.value, st.carrierContext);
        if (warning) warning.style.display = carrierWarning(t.value, c && c.value, st.carrierContext) ? '' : 'none';
      }
      if (t.matches('[data-ef^="eur_"]')) prev();
    });
    w.addEventListener('change', async function (e) {
      var t = e.target; if (!t || !t.matches) return;
      if (t.matches('[data-ph-file]')) { uploadPhotos(t); return; }
      if (t.matches('[data-ef="carrier"]')) {
        st.autoCarrier = false; st.carrierContext = '';
        var tr = box.querySelector('[data-ef="tracking"]'), warning = box.querySelector('[data-eu-carrier-warn]');
        if (warning) warning.style.display = carrierWarning(tr && tr.value, t.value, '') ? '' : 'none';
        return;
      }
      if (t.matches('[data-eu-st]')) {
        var s = LIST.find(function (x) { return String(x.id) === String(t.getAttribute('data-eu-st')); }); if (!s || s.status === t.value) return;
        try { var r = await patchStatus(s, t.value); if (r) { await loadAll(); toast('انحفظت ✅', 'ok'); } paintList(); }
        catch (err) { toast('تعذّر التحديث: ' + emsg(err), 'err'); paintList(); }
      }
    });
    paint();
    loadAll().then(function () { if (document.body.contains(w)) { paintList(); if (o.scan) scanReceive(o.scan); } }); loadBot();
    return w;
  }
  g.GMTEuParcels = { searchText: searchText, matchWhy: matchWhy, serSpot: serSpot, trackFrom: trackFrom, matchTrack: matchTrack, _fromLink: fromLink, _trackUrl: trackUrl, _stallWhy: stallWhy, _dhlQuiet: dhlQuiet, STATUS: STATUS, CARRIERS: CARRIERS, carrierOf: carrierOf, hint: hint, trackUrl: trackUrl, eurTotal: eurTotal, summary: summary, arEvent: arEvent, pickupInfo: pickupInfo, addWorkdays: addWorkdays, cleanTxt: cleanTxt, stageOf: stageOf, ago: ago, loadAll: loadAll, open: open };
  if (typeof module !== 'undefined' && module.exports) module.exports = g.GMTEuParcels;
})(typeof window !== 'undefined' ? window : globalThis);
