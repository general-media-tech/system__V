



















(function (global) {
  'use strict';





  const AR2LAT = {
      'كانون':'canon','كنون':'canon','سوني':'sony','نيكون':'nikon','نايكون':'nikon',
      'فوجي':'fuji','فوجيفيلم':'fujifilm','باناسونيك':'panasonic',
      'غودكس':'godox','جودكس':'godox','مانفروتو':'manfrotto','سانديسك':'sandisk','ساندسك':'sandisk',
      'لوبرو':'lowepro','زووم':'zoom','رود':'rode','دجي':'dji',
      'مارك':'mark','برو':'pro','ماكس':'max','ميني':'mini','بلس':'plus','اير':'air',
      'كاميرا':'camera','عدسة':'lens','عدسه':'lens','فلاش':'flash','بطارية':'battery','بطاريه':'battery',
      'شاحن':'charger','حامل':'holder','هولدر':'holder','ترايبود':'tripod','تريبود':'tripod',
      'حقيبة':'bag','حقيبه':'bag',
      'شنطه':'bag','شنطا':'bag','شنط':'bag','شنته':'bag','شنتا':'bag','شنت':'bag','شنتايه':'bag','شنتاي':'bag','شنطايه':'bag','شناتي':'bag','شناطي':'bag','شنتات':'bag','شنطات':'bag','جنطه':'bag','جنط':'bag','جنتايه':'bag','جنته':'bag','جناطي':'bag','جزدان':'bag','حقائب':'bag','حقايب':'bag','حقيبات':'bag','bags':'bag','backpack':'bag',
      'ذاكرة':'memory','ذاكره':'memory','بطاقة':'card','بطاقه':'card','كرت':'card',
      'ميكروفون':'mic','مايك':'mic','مايكروفون':'mic','اضاءة':'light','اضاءه':'light','ضوء':'light',
      'راس':'head','ستاند':'stand','مثبت':'gimbal','جيمبل':'gimbal','طابعة':'printer','طابعه':'printer',

      'جودوكس':'godox','غودوكس':'godox','جودو':'godox','غودو':'godox','نانلايت':'nanlite','نان لايت':'nanlite',
      'هيد':'head','لايت':'light','تيوب':'tube','بانل':'panel','بانيل':'panel',

      'نيو':'neo','كومبو':'combo','كمبو':'combo','افاتا':'avata','فلاي':'fly','اوسمو':'osmo','بوكيت':'pocket','الترا':'ultra',
      'وات':'w','واط':'w','واطي':'w','واطيه':'w','فولت':'v','ملم':'mm','مم':'mm'
  };
  const AR_NUM = { 'واحد':'1','اثنين':'2','تنين':'2','ثلاثة':'3','ثلاثه':'3','اربعة':'4','اربعه':'4' };




  function eastDigits(s) {
      return String(s || '')
          .replace(/[٠-٩]/g, d => String(d.charCodeAt(0) - 0x0660))
          .replace(/[۰-۹]/g, d => String(d.charCodeAt(0) - 0x06F0));
  }


  function _memo(fn) {
      let m = new Map();
      return function (s) {
          const k = String(s == null ? '' : s); let v = m.get(k);
          if (v === undefined) { v = fn(k); if (m.size > 8000) m = new Map(); m.set(k, v); }
          return v;
      };
  }
  const _pkMemo = _memo(_prodKey), _arMemo = _memo(_arNRaw);
  function prodKey(s) { return _pkMemo(s || ''); }
  function _arN(s) { return _arMemo(s); }
  function _prodKey(s) {









      return prodKeyMap(eastDigits(String(s || ''))
          .replace(/([0-9])\s*(i{2,3}|iv)\b/gi, '$1 $2')
          .replace(/[ً-ْـ]/g, '')
          .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
          .toLowerCase()
          .replace(/[^\p{L}\p{N}]+/gu, ' ')





          .replace(UNIT_RE, '$1 $2')
          .replace(/\s+/g, ' ').trim());
  }




  const UNIT_RE = /([0-9])(mm|cm|gb|tb|mb|kb|mah|ah|fps|khz|ghz|hz|mp|nm|inch|kg|ml|in|ft|[wvlgkm])\b/gi;














  const AR_LETTER = {
      'اي':['a','e','i'], 'ايه':['a'], 'آي':['i'],
      'بي':['p','b'], 'سي':['c'], 'دي':['d'], 'اف':['f'],
      'جي':['g','j'], 'جاي':['j'], 'اتش':['h'], 'كي':['k'], 'كيه':['k'],
      'ال':['l'], 'ام':['m'], 'ان':['n'], 'او':['o'],
      'كيو':['q'], 'ار':['r'], 'اس':['s'], 'تي':['t'], 'يو':['u'],
      'في':['v'], 'دبليو':['w'], 'اكس':['x'], 'واي':['y'], 'زد':['z'], 'زي':['z']
  };
  const MAX_READINGS = 6;


  function hasLetterNames(s) {
      const w = String(s || '').split(/[^\p{L}\p{N}]+/u);
      for (let i = 0; i < w.length; i++) {
          const n = w[i].replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').toLowerCase();
          if (AR_LETTER[n]) return true;
      }
      return false;
  }





  function letterReadings(text) {
      const raw = String(text || '');
      if (!hasLetterNames(raw)) return [raw];
      const words = raw.split(/\s+/).filter(Boolean);

      const slots = words.map(w => {
          const n = w.replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').toLowerCase()
                     .replace(/[^\p{L}\p{N}]/gu, '');
          return AR_LETTER[n] ? AR_LETTER[n] : [w];
      });
      let outs = [[]];
      for (const alts of slots) {
          const next = [];
          for (const base of outs) {
              for (const a of alts) {
                  next.push(base.concat([a]));
                  if (next.length >= MAX_READINGS * 4) break;
              }
              if (next.length >= MAX_READINGS * 4) break;
          }
          outs = next;
      }

      const joined = outs.slice(0, MAX_READINGS).map(arr => {
          const parts = [];
          let buf = '';
          for (const t of arr) {
              if (t.length === 1 || /^[0-9]+$/.test(t)) buf += t;
              else { if (buf) { parts.push(buf); buf = ''; } parts.push(t); }
          }
          if (buf) parts.push(buf);
          return parts.join(' ');
      });
      const uniq = [raw];
      joined.forEach(j => { if (j && uniq.indexOf(j) === -1) uniq.push(j); });
      return uniq.slice(0, MAX_READINGS + 1);
  }












  const _D = '[0-9\u0660-\u0669]', _NUM = '(?:' + _D + '{1,3}(?:[.,،٬]' + _D + '{3})+(?:[.,٫]' + _D + '{1,2})?(?!' + _D + ')|' + _D + '{1,9}(?:[.,٫]' + _D + '{1,2}(?!' + _D + '))?)';
  function _money(t) {
      t = digitsToLatin(t); const g = /^([1-9]\d{0,2}(?:[.,،٬]\d{3})+)([.,٫]\d{1,2})?$/.exec(t);
      return parseFloat(g ? g[1].replace(/\D/g, '') + (g[2] ? '.' + g[2].slice(1) : '') : t.replace(/[,٫،]/, '.'));
  }
  const PRICE_RE = new RegExp(
        '(?:(?:ال)?(?:سعر|سعره|السعر|بسعر|الحساب|المبلغ|بمبلغ|القيمة|قيمته)\\s*[:：]?\\s*'
      +   '(' + _NUM + ')\\s*(?:\\$|دولار|usd|د\\.?أ|ل\\.?س|ليرة|ليره)?)'
      + '|(?:(' + _NUM + ')\\s*(?:\\$|دولار|usd))'
      + '|(?:\\$\\s*(' + _NUM + '))'
      + '|(?:(' + _NUM + ')\\s*(?:ل\\.?س|ليرة|ليره|سوري))',
        'gi');





  function priceOf(text) {
      const raw = String(text || '');
      let amount = null, currency = '', phrase = '';
      const cuts = [];
      PRICE_RE.lastIndex = 0;
      let m;
      while ((m = PRICE_RE.exec(raw)) !== null) {
          if (m[0].length === 0) { PRICE_RE.lastIndex++; continue; }
          const tok = m[1] || m[2] || m[3] || m[4] || '';
          if (!tok) continue;
          const v = _money(tok);
          if (!isFinite(v) || v <= 0) continue;
          if (amount === null) {
              amount = v;
              phrase = m[0].trim();




              currency = /\$|دولار|usd/i.test(m[0]) ? 'usd'
                       : /(?:^|[\s\d])(?:ل\.?\s?س|ليرة|ليره|سوري)(?=$|[^\p{L}])/u.test(m[0]) ? 'syp'
                       : '';
          }
          cuts.push([m.index, m.index + m[0].length]);
      }
      let clean = raw;
      for (let i = cuts.length - 1; i >= 0; i--) clean = clean.slice(0, cuts[i][0]) + ' ' + clean.slice(cuts[i][1]);
      clean = clean.replace(/[ \t]+/g, ' ')
                   .replace(/^[\s,،\-–—:|]+/, '').replace(/[\s,،\-–—:|]+$/, '').trim();
      return { amount, currency, clean, phrase };
  }






  function prodFlat(s) { return prodKey(s).replace(/ /g, ''); }
  function isNum(w) { return /^[0-9]+$/.test(w || ''); }

  function prodKeyMap(base) {
      return base.split(' ').map(w => {
          if (AR2LAT[w]) return AR2LAT[w];
          if (AR_NUM[w]) return AR_NUM[w];
          if (w === 'ii')  return '2';
          if (w === 'iii') return '3';
          if (w === 'iv')  return '4';
          if (w === 'eos') return '';
          return w;
      }).filter(Boolean).join(' ');
  }
  function prodTokens(s) { return prodKey(s).split(' ').filter(w => w.length >= 2); }















  function flatWindows(qt) {
      const out = [];
      for (let len = qt.length; len >= 2; len--) {
          for (let i = 0; i + len <= qt.length; i++) {
              const w = qt.slice(i, i + len).join('');
              if (w.length >= 5 && out.indexOf(w) === -1) out.push(w);
          }
      }




      for (let i = 0; i < qt.length; i++)
          if (qt[i].length >= 5 && /[0-9]/.test(qt[i]) && out.indexOf(qt[i]) === -1) out.push(qt[i]);
      return out;
  }

  function scoreOf(pkey, pname, q, qt, qFlat, qWins) {
      if (!pkey) return null;
      const pFlat = pkey.replace(/ /g, '');
      if (pkey === q)                                      return { sc: 1.00, why: 'تطابق تامّ' };
      if (qFlat.length >= 3 && pFlat === qFlat)            return { sc: 0.97, why: 'تطابق بلا فواصل' };




      const weakQ = /^[0-9]{1,3}$/.test(q);
      if (!weakQ && q.length >= 2 && pkey.indexOf(q) !== -1) return { sc: 0.90, why: 'الاسم يحتوي ما كُتب' };







      if (pkey.length >= 4) {
          const at = q.indexOf(pkey);
          if (at !== -1) {
              const rest = (q.slice(0, at) + ' ' + q.slice(at + pkey.length)).trim();
              const undecided = rest.split(/\s+/).some(function (w) {
                  return w && (/[0-9]/.test(w) || (/^[a-z]+$/.test(w) && w.length <= 3));
              });
              return undecided
                  ? { sc: 0.72, why: 'الاسم داخل المكتوب — وبقي ما لم يُفسَّر: ' + rest }
                  : { sc: 0.86, why: 'ما كُتب يحتوي الاسم' };
          }
      }




      let best = null;
      const keep = (sc, why) => { if (!best || sc > best.sc) best = { sc: sc, why: why }; };

      if (qFlat.length >= 4 && pFlat.indexOf(qFlat) !== -1) keep(0.84, 'احتواء بلا فواصل');
      if (qWins) for (let i = 0; i < qWins.length; i++) {
          if (pFlat === qWins[i])             { keep(0.88, 'تطابق جزء من الجملة'); break; }
          if (pFlat.indexOf(qWins[i]) !== -1) { keep(0.82, 'جزء من الجملة في الاسم'); break; }
      }

      const pts = prodTokens(pname);
      if (!pts.length) return best;
      const pset = Object.create(null);
      for (let a = 0; a < pts.length; a++) pset[pts[a]] = 1;

      let hit = 0, qNums = 0, qNumsHit = 0;
      for (let b = 0; b < qt.length; b++) {
          const w = qt[b], num = isNum(w);
          if (num) qNums++;
          if (pset[w]) { hit += 1; if (num) qNumsHit++; continue; }


          const min = num ? 2 : 3;
          if (w.length >= min) {
              for (let c = 0; c < pts.length; c++)
                  if (pts[c].indexOf(w) === 0) { hit += 0.8; if (num) qNumsHit++; break; }
          }
      }
      if (!hit) return best;



      const cover = hit / qt.length;
      const focus = hit / Math.max(pts.length, qt.length);
      let sc = cover * 0.75 + focus * 0.25;


      if (qNums > 0 && qNumsHit >= qNums) sc = Math.min(0.79, sc + 0.12);
      keep(sc, 'تشابه');
      return best;
  }


  function matchProduct(text, catalog) {
      const r = suggest(text, catalog, 1, 0);
      return r.length ? r[0] : null;
  }

  function suggest(query, catalog, limit, minScore) {
    if (!catalog || !catalog.length) return [];



    const cq = condText(query), qBase = cq ? (condStrip(query) || query) : query, qTy = typeHead(qBase);
    const reads = letterReadings(qBase).map(function (r) {
        return { q: prodKey(r), qt: prodTokens(r), flat: prodFlat(r) };
    }).filter(function (r) { return r.q && r.qt.length; });
    if (!reads.length) return [];
    for (let i = 0; i < reads.length; i++) reads[i].wins = flatWindows(reads[i].qt);
    const q = reads[0].q;
    const min = (typeof minScore === 'number') ? minScore : 0.3;


    const digits = String(query || '').match(/\d{6,}/g) || [];
    for (let d = 0; d < digits.length; d++) {
      for (let i = 0; i < catalog.length; i++)
        if (catalog[i].barcode && String(catalog[i].barcode) === digits[d])
          return [{ name: catalog[i].name, score: 1, product: catalog[i], why: 'باركود' }];
    }

    const out = [];
    for (let i = 0; i < catalog.length; i++) {
      const p = catalog[i];
      const pk = (cq && condText(p.name)) ? prodKey(condStrip(p.name)) : (p.k || prodKey(p.name));
      let r = null;
      for (let j = 0; j < reads.length; j++) {
        const rd = reads[j];
        const s1 = scoreOf(pk, p.name, rd.q, rd.qt, rd.flat, rd.wins);
        if (s1 && (!r || s1.sc > r.sc)) r = s1;


        if (p.ak) {



          const ra = scoreOf(p.ak, p.aname, rd.q, rd.qt, rd.flat, rd.wins);
          if (ra) {
            const scA = ra.sc * 0.95;
            if (!r || scA > r.sc) r = { sc: scA, why: 'من المواصفات والتوافقيات' };
          }
        }
      }
      if (r && cq) {
        const pc = condOf(p);
        if (cq === 'open' ? pc !== 'open' : pc === 'open') r = { sc: Math.min(r.sc, 0.70) * 0.9, why: pc === 'open' ? 'هي نسخة أوبن بوكس — والمطلوب جديد' : 'هي النسخة الجديدة — والمطلوب أوبن بوكس' };
      }

      if (r && qTy && r.sc < 0.97) { const pt = typeHead(p.name); if (pt && typeRank(qTy, pt) === 0) r = { sc: r.sc - 0.05, why: r.why }; }
      if (r && r.sc >= min) out.push({ name: p.name, score: r.sc, product: p, why: r.why, _k: pk });
    }





    out.sort(function (x, y) {
      if (y.score !== x.score) return y.score - x.score;
      const dx = Math.abs((x._k || '').length - q.length);
      const dy = Math.abs((y._k || '').length - q.length);
      if (dx !== dy) return dx - dy;
      return (x._k || '').length - (y._k || '').length;
    });









    if (out.length > 1 && out[0].score < 1 && out[0].why !== 'باركود'
        && (out[0].score - out[1].score) <= 0.02) {
      for (let i = 0; i < out.length; i++)
        if ((out[0].score - out[i].score) <= 0.02) out[i].tie = true;
    }


    if (!cq && out.length > 1 && condOf(out[0].product) === 'open') {
      const bk = prodKey(condStrip(out[0].name));
      for (let i = 1; i < out.length; i++)
        if (condOf(out[i].product) !== 'open' && prodKey(condStrip(out[i].name)) === bk) { out[0].tie = out[i].tie = true; out[0].condPair = out[i].condPair = true; }
    }
    for (let i = 0; i < out.length; i++) delete out[i]._k;
    return out.slice(0, limit || 8);
  }



  function prepare(rows) {
    return (rows || []).filter(function (p) { return p && p.name; }).map(function (p) {







      var alias = [p.short, p.search_terms, p.compat, p.group_name]
                    .filter(Boolean).join(' ');
      return { id: p.id, name: String(p.name),
               barcode: p.barcode ? String(p.barcode) : '',
               price: p.price, qty: p.qty,
               image_url: p.image_url, store_url: p.store_url, group_name: p.group_name,
               short: p.short || '', search_terms: p.search_terms || '', compat: p.compat || '',
               k: prodKey(p.name),
               ak: alias ? prodKey(alias) : '',
               aname: alias };
    });
  }























  const QTY_WORDS = {
      'واحد':1,'واحده':1,'واحدة':1,'وحده':1,'وحدة':1,
      'اثنين':2,'أثنين':2,'إثنين':2,'اتنين':2,'أتنين':2,'تنين':2,'اثنتين':2,
      'ثلاثة':3,'ثلاثه':3,'تلاتة':3,'تلاته':3,'ثلاث':3,
      'اربعة':4,'اربعه':4,'أربعة':4,'أربعه':4,'اربع':4,
      'خمسة':5,'خمسه':5,'خمس':5,'ستة':6,'سته':6,'ست':6,
      'سبعة':7,'سبعه':7,'سبع':7,'ثمانية':8,'ثمانيه':8,'تمانية':8,'تمانيه':8,
      'تسعة':9,'تسعه':9,'تسع':9,'عشرة':10,'عشره':10,'عشر':10
  };



  function digitsToLatin(s) { return eastDigits(s); }

  const _W = Object.keys(QTY_WORDS).sort((a, b) => b.length - a.length).join('|');
  const _N = '[0-9٠-٩۰-۹]{1,3}';

  const _L = 'A-Za-z\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u024F\u0370-\u052F\u0620-\u064A\u066E-\u06D3\u06FA-\u06FF';
  const QTY_RE = new RegExp(
      '(?:(?:عدد|العدد|ضرب|[اأإ]كس)\\s*[:：]?\\s*(' + _N + '|' + _W + '))'
    + '|(?:(?:^|[^0-9٠-٩۰-۹' + _L + '])[x×X*✕]\\s*(' + _N + ')(?![' + _L + ']))'
    + '|(?:(' + _N + ')\\s*(?:قطع[ةه]|قطع|حب[ةه]|حبات))',
      'g');





  function qtyOf(text) {
      const raw = String(text || '');
      let qty = 1, found = false, phrase = '';
      const cuts = [];
      QTY_RE.lastIndex = 0;
      let m;
      while ((m = QTY_RE.exec(raw)) !== null) {
          const tok = m[1] || m[2] || m[3] || '';
          if (!tok) continue;
          let v = QTY_WORDS[tok];
          if (v === undefined) v = parseInt(digitsToLatin(tok), 10);
          if (!isFinite(v) || v < 1) continue;
          v = Math.min(999, Math.max(1, v));

          let st = m.index, s0 = m[0];
          if (m[2] && !/^[x×X*✕]/.test(s0)) { st++; s0 = s0.slice(1); }
          if (!found) { qty = v; phrase = s0.trim(); found = true; }
          cuts.push([st, st + s0.length]);
          if (m[0].length === 0) QTY_RE.lastIndex++;
      }
      let clean = raw;
      for (let i = cuts.length - 1; i >= 0; i--) clean = clean.slice(0, cuts[i][0]) + ' ' + clean.slice(cuts[i][1]);
      clean = clean.replace(/[ \t]+/g, ' ').replace(/^[\s,،\-–—:|*×x]+/i, '')
                   .replace(/[\s,،\-–—:|]+$/, '').trim();


      if (!clean) return { qty: 1, clean: raw.trim(), found: false, phrase: '' };
      return { qty, clean, found, phrase };
  }










  function _arNRaw(s) {
      return eastDigits(String(s == null ? '' : s)).replace(/[ً-ْـ]/g, '')
          .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ء/g, '').toLowerCase()
          .replace(/[^\p{L}\p{N}]+/gu, ' ').replace(/\s+/g, ' ').trim();
  }
  function hayOf(text) { return ' ' + _arN(text) + ' ' + prodKey(text) + ' ' + _arN(text).replace(/ /g, '') + ' '; }
  function _wordHit(hay, t) { return t.length === 1 ? (hay.indexOf(' ' + t + ' ') >= 0) : hay.indexOf(t) >= 0; }
  function _queryHit(q, hay) {
      const words = _arN(q).split(' ').filter(Boolean);
      if (!words.length) return true;
      return words.every(w => {
          if (_wordHit(hay, w)) return true;
          const kt = prodKey(w).split(' ').filter(Boolean);
          return kt.length > 0 && kt.every(t => _wordHit(hay, t));
      });
  }
  function hits(query, text) {
      const q = String(query == null ? '' : query).trim();
      if (!q) return true;
      const hay = hayOf(text);
      if (_queryHit(q, hay)) return true;

      if (hasLetterNames(q)) { const rs = letterReadings(q); for (let i = 1; i < rs.length; i++) if (_queryHit(rs[i], hay)) return true; }
      return false;
  }
  const _HAY = (typeof WeakMap !== 'undefined') ? new WeakMap() : null;
  function productText(p) {
      p = p || {};
      return [p.name, p.short, p.barcode, p.group_name, p.category, p.brand, p.alt_names, p.search_terms, p.short_name, p.maker_barcode]
          .filter(Boolean).join(' ');
  }




  const COMPAT_FILLER = new Set(['عدسه', 'لعدسه', 'للعدسه', 'العدسه', 'عدسات', 'لعدسات', 'lens', 'for', 'ل', 'لل', 'على', 'علي', 'مع', 'تبع', 'حق', 'تبعها', 'الخاص', 'الخاصه', 'ب', 'من', 'الى', 'الي', 'يركب', 'متوافق', 'يناسب', 'كاميرا', 'كميرا', 'كمرا', 'camera']);
  function _wordIn(hay, w) {
      if (_wordHit(hay, w)) return true;
      const kt = prodKey(w).split(' ').filter(Boolean);
      return kt.length > 0 && kt.every(t => _wordHit(hay, t));
  }
  function _compatHit(q, hay, chay) {
      const words = _arN(q).split(' ').filter(Boolean);
      if (words.length < 2) return false;
      let own = 0, inC = 0;
      for (const w of words) {
          if (_wordIn(hay, w)) own++;
          else if (/^\d+$/.test(w) ? new RegExp('(^|\\D)' + w + '(\\D|$)').test(chay) : _wordIn(chay, w)) inC++;
          else if (!COMPAT_FILLER.has(w)) return false;
      }
      return own > 0 && inC > 0;
  }




  function _catNorm(v) {
      return String(v || '').toLowerCase().replace(/[\u064B-\u0652\u0640]/g, '').replace(/[إأآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي')
          .split(/\s+/).map(function (w) { return w.replace(/^(وال|بال|لل|ال)/, ''); }).filter(Boolean).join(' ').trim();
  }
  function hitsOwnName(query, p) {
      if (!p || typeof p !== 'object') return hitsProduct(query, p);
      const q2 = Object.assign({}, p, { group_name: '', category: '', _cond: condText(query) ? condOf(p) : '' });
      return hitsProduct(query, q2);
  }

  function _lev(a, b, max) {
      a = String(a); b = String(b); max = max == null ? 3 : max;
      if (Math.abs(a.length - b.length) > max) return max + 1;
      let prev = [], cur = [], i, j;
      for (j = 0; j <= b.length; j++) prev[j] = j;
      for (i = 1; i <= a.length; i++) {
          cur = [i]; let rowMin = i;
          for (j = 1; j <= b.length; j++) {
              cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a.charAt(i - 1) === b.charAt(j - 1) ? 0 : 1));
              if (cur[j] < rowMin) rowMin = cur[j];
          }
          if (rowMin > max) return max + 1;
          prev = cur;
      }
      return prev[b.length];
  }
  function _fzTokens(s) {
      const t = String(s == null ? '' : s).toLowerCase().replace(/[\s\-_.,;:\/\\()\[\]{}"'`~!@#$%^&*+=|<>?\u2013\u2014]+/g, ' ').trim();
      return t ? (t.match(/[0-9]+|[^0-9\s]+/g) || []) : [];
  }
  function _fzWord(qt, tokens) {
      const isNum = /^[0-9]+$/.test(qt), max = qt.length <= 2 ? (isNum && qt.length === 2 ? 1 : 0) : (qt.length <= 4 ? 1 : 2);
      let best = max + 1;
      for (let i = 0; i < tokens.length; i++) {
          const d = _lev(qt, tokens[i], max);
          if (d < best) best = d;
          if (best === 0) break;
      }
      return best <= max ? best : -1;
  }
  function fuzzyProducts(list, query) {
      list = Array.isArray(list) ? list : [];
      const qt = _fzTokens(query);
      if (!qt.length || qt.join('').length < 3) return [];
      const out = [];
      list.forEach(function (p) {
          if (!p || typeof p !== 'object') return;
          const tk = _fzTokens(productText(p));
          let tot = 0;
          for (let i = 0; i < qt.length; i++) { const d = _fzWord(qt[i], tk); if (d < 0) return; tot += d; }
          if (tot === 0) return;
          const cp = Object.assign({}, p, { fuzzy: true, _fuzzyDist: tot });
          try { Object.defineProperty(cp, '_src', { value: p, enumerable: false }); } catch (_) {}
          out.push(cp);
      });
      out.sort(function (a, b) { return a._fuzzyDist - b._fuzzyDist; });
      return out.slice(0, 20);
  }





  const _OPEN = /open[\s\-_]*[bp]ox|(?:^|[^a-z0-9])used(?!\s*(?:for|with|to|in|on|by|as)\b)(?=$|[^a-z0-9])|(?:^|[^\p{L}])(?:ال)?[اأ]وبن(?:[\s\-]*بوكس)?(?=$|[^\p{L}])|(?:^|[^\p{L}])(?:ال)?مستعمل[هة]?(?=$|[^\p{L}])/giu;
  const _NEW = /(?:^|[^a-z0-9])(?:brand[\s\-]*)?new(?=$|[^a-z0-9])|(?:^|[^\p{L}])(?:ال)?جديد[هة]?(?=$|[^\p{L}])/giu;
  function condText(t) {
      t = String(t == null ? '' : t); if (!t) return '';
      _OPEN.lastIndex = 0; _NEW.lastIndex = 0;
      const o = _OPEN.test(t), n = _NEW.test(t);
      return o === n ? '' : o ? 'open' : 'new';
  }
  function condOf(p) {
      if (!p || typeof p !== 'object') return condText(p);
      if (p._cond) return p._cond;
      return condText(p.name) || condText(p.short || p.short_name) || condText(p.group_name) || condText(p.category) || '';
  }
  function condStrip(t) {
      return String(t == null ? '' : t).replace(_OPEN, ' ').replace(_NEW, ' ').replace(/\s*[—–\-·|()]\s*(?=$)/g, ' ').replace(/\(\s*\)/g, ' ').replace(/\s+/g, ' ').trim();
  }


  function hasArabic(p) { return /[\u0600-\u06FF]/.test(typeof p === 'object' && p ? [p.name, p.alt_names].join(' ') : String(p == null ? '' : p)); }
  const NEED_AR = 'اكتب اسم عربي أو تعريف استخدام (متل «هولدر موبايل» · «بطارية كاميرا») — حروف وأرقام بس ما بتبيّن شو هو المنتج وما بينلاقى بالبحث';

  function condTag(p) {
      return condOf(p) === 'open' ? ' <span data-cond="open" style="display:inline-block;background:#fef3c7;color:#92400e;border-radius:99px;padding:0 7px;font-size:10.5px;font-weight:800;white-space:nowrap">🔓 أوبن بوكس</span>' : '';
  }





  const _TW = {};
  [['tripod', 'ترايبود تريبود ترايبودات مونوبود tripod tripods monopod'], ['stand', 'ستاند ستاندات stand stands'], ['stick', 'عصا عصايه stick'],
   ['holder', 'هولدر هولدرات حامل حوامل مسند قاعده holder holders mount bracket'], ['arm', 'ذراع اذرع arm'], ['bag', 'حقيبه حقائب حقايب شنته شنتا شنطه شنتايه شنطايه شنط جنطه جنتايه جنته جزدان حافظه جراب bag bags backpack case holster'],
   ['battery', 'بطاريه بطاريات battery batteries'], ['charger', 'شاحن شواحن charger'], ['lens', 'عدسه عدسات lens lenses'], ['camera', 'كاميرا كاميرات كمرا camera'],
   ['flash', 'فلاش فلاشات flash speedlite'], ['mic', 'مايك مايكات ميكروفون مايكروفون mic microphone'], ['head', 'راس هيد head'], ['light', 'اضاءه ضوء لايت بانل بانيل تيوب light panel tube'],
   ['filter', 'فلتر فلاتر filter'], ['hood', 'هود هودات hood'], ['cap', 'غطاء غطا اغطيه cap'], ['cover', 'كفر كفرات جلده cover'], ['strap', 'حزام قشاط strap'],
   ['adapter', 'محول ادابتر adapter adaptor'], ['cable', 'كبل كابل cable'], ['screen', 'لزقه لزقات'], ['drone', 'درون drone'], ['gimbal', 'جيمبال جيمبل gimbal'],
   ['softbox', 'سوفت سوفتبوكس عاكس softbox reflector'], ['remote', 'ريموت ريمونت remote'], ['kit', 'طقم kit'], ['memory', 'ذاكره رام memory'], ['printer', 'طابعه printer']]
      .forEach(function (x) { x[1].split(' ').forEach(function (w) { _TW[w] = x[0]; }); });
  const _TCUT = { 'for': 1, 'with': 1, 'w': 1, 'مع': 1, 'ل': 1, 'لل': 1 };
  function typeHead(t) {
      const ws = String(t == null ? '' : t).toLowerCase().replace(/[ً-ْـ]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
          .replace(/([a-z0-9])(?=[\u0600-\u06ff])/g, '$1 ').replace(/([\u0600-\u06ff])(?=[a-z0-9])/g, '$1 ').split(/[^\p{L}\p{N}]+/u);
      let lat = '', cut = false;
      for (let i = 0; i < ws.length; i++) {
          const w = ws[i]; if (!w) continue;
          const ar = /[\u0600-\u06ff]/.test(w), k = _TW[w] || (ar ? _TW[w.replace(/^ال/, '')] : '');
          if (ar) { if (k && !(i && _TCUT[ws[i - 1]])) return k; }
          else if (_TCUT[w]) cut = true;
          else if (k && !cut) lat = k;
      }
      return lat;
  }

  const _TNEAR = { tripod: { stand: 1, stick: 1 }, stand: { tripod: 1 }, stick: { tripod: 1, stand: 1 }, light: { head: 1, softbox: 0 }, head: { light: 1 }, cap: { cover: 1 }, cover: { cap: 1 }, camera: { drone: 0 } };
  function typeRank(a, b) { return a === b ? 2 : (_TNEAR[a] && _TNEAR[a][b]) ? 1 : 0; }
  function _typesIn(t) {
      const o = {}; String(t || '').replace(/ة/g, 'ه').replace(/[أإآ]/g, 'ا').toLowerCase().split(/[^\p{L}\p{N}]+/u).forEach(function (w) { const k = _TW[w] || _TW[w.replace(/^و?ال/, '')] || _TW[w.replace(/^و/, '')]; if (k) o[k] = 1; });
      return o;
  }

  function rankScore(q, p) {
      const raw = String(q == null ? '' : q).trim(); if (!raw || !p) return 0;
      if (String(p.barcode || '') === raw || (p.maker_barcode && String(p.maker_barcode) === raw)) return 1000;
      const cq = condText(raw), b = cq ? (condStrip(raw) || raw) : raw;
      const n = prodKey(condStrip(p.name || '')), k = prodKey(b), f = k.replace(/ /g, ''), nf = n.replace(/ /g, ''), ws = k.split(' ').filter(Boolean);
      const al = String(p.alt_names || '').split(/[،,·|\n]+/).map(prodKey), alAll = ' ' + al.join(' ') + ' ';
      const inN = function (w) { return /^\d+$/.test(w) ? new RegExp('(^|\\D)' + w + '(\\D|$)').test(n) : n.indexOf(w) >= 0; };
      let v = !f ? 10 : nf === f ? 330 : nf.indexOf(f) === 0 ? 115 : nf.indexOf(f) >= 0 ? 100
          : ws.every(inN) ? 70 : al.indexOf(k) >= 0 ? 55 : alAll.indexOf(k) >= 0 ? 45 : ws.every(function (w) { return alAll.indexOf(w) >= 0; }) ? 30 : 10;
      const qt = typeHead(b);
      if (qt) {
          const pt = typeHead(p.name);
          if (pt) { const r = typeRank(qt, pt); v += r === 2 ? 200 : r === 1 ? 60 : 0; }
          else if (_typesIn(p.group_name)[qt] || _typesIn(p.category)[qt]) v += 120;
      }
      if (condOf(p) === 'open') v -= cq === 'open' ? 0 : 3;
      return v;
  }
  function rankProducts(q, list) {
      return (Array.isArray(list) ? list : []).map(function (p, i) { return { p: p, i: i, s: rankScore(q, p) }; })
          .sort(function (a, b) { return b.s - a.s || a.i - b.i; }).map(function (x) { return x.p; });
  }



  function filterRows(query, list, get) {
      list = Array.isArray(list) ? list : [];
      const q = String(query == null ? '' : query).trim(); if (!q) return list.slice();
      const ms = get ? list.map(function (r) { return get(r) || {}; }) : list;
      const hit = new Set(filterProducts(q, ms).map(function (x) { return x && x._src || x; }));
      const raw = _arN(q), lit = raw.length >= 2 && !_qKind(q) && !condText(q);
      return list.filter(function (r, i) { const m = ms[i]; return hit.has(m) || (lit && m && _arN(m.name).indexOf(raw) >= 0); });
  }

  function searchProducts(query, list, limit, get) {
      const r = filterRows(query, list, get);
      const o = String(query == null ? '' : query).trim() ? (get ? r.map(function (x, i) { return { x: x, i: i, s: rankScore(query, get(x) || {}) }; }).sort(function (a, b) { return b.s - a.s || a.i - b.i; }).map(function (z) { return z.x; }) : rankProducts(query, r)) : r;
      return limit ? o.slice(0, limit) : o;
  }
  function filterProducts(query, list) {
      list = Array.isArray(list) ? list : [];
      const q = String(query == null ? '' : query).trim();
      if (!q) return list.slice();
      const all = list.filter(function (p) { return hitsProduct(q, p); });
      const own = all.filter(function (p) { return hitsOwnName(q, p); });
      if (!own.length) return all.length ? all : fuzzyProducts(list, q);

      const nq = _catNorm(q);
      return all.filter(function (p) { return own.indexOf(p) >= 0 || _catNorm(p.group_name) === nq || _catNorm(p.category) === nq; });
  }

  function hitsProduct(query, p) {
      const q = String(query == null ? '' : query).trim();
      if (!q) return true;
      if (!p || typeof p !== 'object') return hits(q, p);
      const cq = condText(q);
      if (cq) {
          const pc = condOf(p), rest = condStrip(q);
          if (cq === 'open' ? pc === 'open' : pc !== 'open') { if (rest ? _hitsCore(rest, p) : cq === 'open') return true; }
          else if (pc) return false;
      }
      return _hitsCore(q, p);
  }
  function _hitsCore(q, p) {

      const kb = global.GMTCompatKB && GMTCompatKB.fitsFor ? GMTCompatKB.fitsFor(p) : '';
      const txt = productText(p), ctx = [p.compat ? (Array.isArray(p.compat) ? p.compat.join(' ') : String(p.compat)) : '', kb].filter(Boolean).join(' ');
      let hay, chay;
      const c = _HAY && _HAY.get(p);
      if (c && c.t === txt && c.ct === ctx) { hay = c.h; chay = c.ch; } else { hay = hayOf(txt); chay = ctx ? hayOf(ctx) : ''; if (_HAY) _HAY.set(p, { t: txt, h: hay, ct: ctx, ch: chay }); }



      const KB = global.GMTCompatKB, qk = KB && KB.resolve ? _qKind(q) : '';
      if (qk) {
        const nm = [p.name, p.short_name, p.short].filter(Boolean).join(' ');
        let pk = KB.kindOf(nm); if (pk === 'other') pk = KB.kindOf(p.group_name || '');
        if (pk !== 'other' && pk !== qk) return false;
        const it = KB.resolve(q);

        if (it && it.cams.length) return KB.intentHit(p, it) || (pk === qk && it.cams.some(function (c) { return (' ' + nm.toUpperCase().replace(/[^A-Z0-9]+/g, ' ') + ' ').indexOf(' ' + String(c).toUpperCase().replace(/^(CANON )?EOS /, '').replace(/[^A-Z0-9]+/g, ' ').trim() + ' ') >= 0; }));
        if (it) return KB.intentHit(p, it) || _queryHit(q, hay);
      }
      if (_queryHit(q, hay)) return true;
      if (hasLetterNames(q)) { const rs = letterReadings(q); for (let i = 1; i < rs.length; i++) if (_queryHit(rs[i], hay)) return true; }
      const oq = ocrReading(q); if (oq && _queryHit(oq, hay)) return true;
      if (chay && _compatHit(q, hay, chay)) return true;
      return false;
  }


  function ocrReading(q) {
      let changed = false;
      const out = String(q).split(/(\s+)/).map(w => {
          if (!/\d/.test(w) || !/[OoQIl|]/.test(w)) return w;
          const v = w.replace(/(\d)[Oo](?=[\dOo]|$|[^A-Za-z])/g, '$10').replace(/(\d)[Oo]/g, '$10').replace(/[Oo](?=\d)/g, '0')
                     .replace(/(\d)[Il|](?=\d|$|[^A-Za-z])/g, '$11').replace(/[Il|](?=\d)/g, '1').replace(/(\d)S(?=\d)/g, '$15');
          if (v !== w) changed = true; return v;
      }).join('');
      return changed ? out : '';
  }
  const _QK = {};
  function _qKind(q) {
      if (_QK[q] !== undefined) return _QK[q];
      const KB = global.GMTCompatKB; let k = '';
      if (KB && KB.intentKind) for (const w of _arN(q).split(' ')) { k = KB.intentKind(w); if (k) break; }
      return (_QK[q] = k);
  }

  function compatSay(q) {
      const KB = global.GMTCompatKB; if (!KB || !KB.resolve) return '';
      const it = KB.resolve(String(q == null ? '' : q).trim()); return it ? it.say : '';
  }




  const _GL = (typeof WeakMap !== 'undefined') ? new WeakMap() : null;
  function _glue(s) { return String(s == null ? '' : s).toLowerCase().replace(/[^a-z0-9]+/g, ''); }
  function codeNear(q, p) {
      const g = _glue(ocrReading(q) || q);
      if (g.length < 4 || !/\d/.test(g) || !/[a-z]/.test(g) || !p) return false;
      let hay = _GL && _GL.get(p);
      if (!hay) { hay = String([p.name, p.alt_names, p.search_terms, p.short_name].filter(Boolean).join(' ')).toLowerCase().split(/[،,]/).map(_glue).join('|'); if (_GL) _GL.set(p, hay); }
      if (hay.indexOf(g) >= 0) return true;
      if (g.length < 6) return false;

      const m = g.length; let prev = new Array(m + 1), cur = new Array(m + 1);
      for (let j = 0; j <= m; j++) prev[j] = j;
      for (let i = 1; i <= hay.length; i++) {
          cur[0] = 0; const ch = hay.charCodeAt(i - 1);
          for (let j = 1; j <= m; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (g.charCodeAt(j - 1) === ch ? 0 : 1));
          if (cur[m] <= 1) return true;
          const tmp = prev; prev = cur; cur = tmp;
      }
      return false;
  }

  global.GMTSuggest = {
    codeNear: codeNear,
    hits     : hits,
    hitsProduct: hitsProduct, filterProducts: filterProducts,
    filter: filterRows, search: searchProducts, rank: rankProducts, rankScore: rankScore,
    hasArabic: hasArabic, NEED_AR: NEED_AR, typeOf: typeHead, cond: condOf, condStrip: condStrip, condTag: condTag,
    fuzzyProducts: fuzzyProducts, _lev: _lev, _fzTokens: _fzTokens, hitsOwnName: hitsOwnName,
    ocrReading: ocrReading,
    compatSay: compatSay,
    qty      : qtyOf,
    price    : priceOf,
    readings : letterReadings,
    qtyWords : QTY_WORDS,
    digits   : digitsToLatin,
    key      : prodKey,
    tokens   : prodTokens,
    match    : matchProduct,
    suggest  : suggest,
    prepare  : prepare,
    aliases  : AR2LAT
  };
})(typeof window !== 'undefined' ? window : this);
