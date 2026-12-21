/* Development: corrected age, EAD-3 range / scaled score / zone, m-CHAT window. */
(function (g) {
  'use strict';
  var P = g.Pedi = g.Pedi || {};
  var U = P.util, E = P.ead = {};

  E.AREAS = [
    { key: 'mg', code: 'MG', name: { es: 'Motricidad gruesa', en: 'Gross motor' }, short: { es: 'MG', en: 'GM' } },
    { key: 'mf', code: 'MF', name: { es: 'Motricidad fina-adaptativa', en: 'Fine motor-adaptive' }, short: { es: 'MF', en: 'FM' } },
    { key: 'al', code: 'AL', name: { es: 'Audición-lenguaje', en: 'Hearing-language' }, short: { es: 'AL', en: 'HL' } },
    { key: 'ps', code: 'PS', name: { es: 'Personal-social', en: 'Personal-social' }, short: { es: 'PS', en: 'PS' } }
  ];
  E.ZONES = {
    R: { es: 'Roja', en: 'Red', tone: 'bad' },
    A: { es: 'Amarilla', en: 'Yellow', tone: 'warn' },
    V: { es: 'Verde', en: 'Green', tone: 'ok' }
  };
  /* Age ranges in days of corrected age (upper bounds, inclusive) -> range number 1..12 (as in the sheet) */
  var BOUNDS = [30, 90, 180, 270, 365, 548, 730, 1095, 1460, 1825, 2190, 2555];
  var LABELS = [
    ['0 días a 1 mes y 0 días', '0 days to 1 month and 0 days'],
    ['1 mes y 1 día a 3 meses y 0 días', '1 month and 1 day to 3 months and 0 days'],
    ['3 meses y 1 día a 6 meses y 0 días', '3 months and 1 day to 6 months and 0 days'],
    ['6 meses y 1 día a 9 meses y 0 días', '6 months and 1 day to 9 months and 0 days'],
    ['9 meses y 1 día a 12 meses y 0 días', '9 months and 1 day to 12 months and 0 days'],
    ['12 meses y 1 día a 18 meses y 0 días', '12 months and 1 day to 18 months and 0 days'],
    ['18 meses y 1 día a 24 meses y 0 días', '18 months and 1 day to 24 months and 0 days'],
    ['2 a 3 años (24 meses y 1 día a 36 meses y 0 días)', '2 to 3 years (24 months and 1 day to 36 months and 0 days)'],
    ['3 a 4 años (36 meses y 1 día a 48 meses y 0 días)', '3 to 4 years (36 months and 1 day to 48 months and 0 days)'],
    ['4 a 5 años (48 meses y 1 día a 60 meses y 0 días)', '4 to 5 years (48 months and 1 day to 60 months and 0 days)'],
    ['5 a 6 años (60 meses y 1 día a 72 meses y 0 días)', '5 to 6 years (60 months and 1 day to 72 months and 0 days)'],
    ['6 a 7 años (72 meses y 1 día a 84 meses y 0 días)', '6 to 7 years (72 months and 1 day to 84 months and 0 days)']
  ];
  E.rangeLabel = function (r, lang) { return LABELS[r - 1][lang === 'en' ? 1 : 0]; };
  E.rangeFull = function (r, lang) { return (lang === 'en' ? 'Range ' : 'Rango ') + r + ': ' + E.rangeLabel(r, lang); };
  E.rangeOf = function (days) {
    if (!U.isNum(days) || days < 0) return null;
    for (var i = 0; i < BOUNDS.length; i++) if (days <= BOUNDS[i]) return i + 1;
    return null;
  };

  function zone(pt, rango, area) {
    if (!U.isNum(pt)) return null;
    var d = P.data.ead;
    if (pt < d.colorStartPT) return 'R';
    if (pt > d.colorEndPT) return 'V';
    return d.colors[String(rango)][area.code][pt - d.colorStartPT];
  }

  /* inp: {dob, date, weeks (gestational age at birth, default 40), pd:{mg,mf,al,ps}} */
  E.compute = function (inp) {
    var o = { correctedDay: null, ageDays: null, rango: null, areas: [] };
    if (!(U.isNum(inp.dob) && U.isNum(inp.date))) return o;
    var weeks = U.isNum(inp.weeks) ? inp.weeks : 40;
    o.correctedDay = inp.dob + (40 - weeks) * 7;
    o.ageDays = inp.date - o.correctedDay;
    if (o.ageDays >= 0) {
      o.corrected = {
        y: U.datedif(o.correctedDay, inp.date, 'Y'), m: U.datedif(o.correctedDay, inp.date, 'YM'), d: U.datedif(o.correctedDay, inp.date, 'MD')
      };
    }
    o.rango = E.rangeOf(o.ageDays);
    E.AREAS.forEach(function (a) {
      var pd = inp.pd ? inp.pd[a.key] : null, r = { area: a, pd: pd, pt: null, zone: null };
      if (o.rango && U.isNum(pd)) {
        var row = P.data.ead.pt[a.key][String(pd)];
        var v = row ? row[o.rango - 1] : null;
        r.pt = U.isNum(v) ? v : null;
        r.zone = zone(r.pt, o.rango, a);
        if (!row || r.pt === null) r.notFound = true;
      }
      o.areas.push(r);
    });
    return o;
  };

  /* items evaluated in a given range, grouped by area */
  E.items = function (rango) {
    var out = {};
    P.data.ead.items.forEach(function (it) {
      if (it[1] === rango) (out[it[0]] = out[it[0]] || []).push({ item: it[2], text: it[3] });
    });
    return out;
  };

  /* m-CHAT applies between 18 and 30 months (cell notas_b!C16) */
  E.mchatWindow = function (dob, date) {
    return U.isNum(dob) && U.isNum(date) && date >= U.edate(dob, 18) && date <= U.edate(dob, 30);
  };
  /* the sheet shows the link a little wider (17 to 31 months) */
  E.mchatNear = function (dob, date) {
    var m = U.datedif(dob, date, 'M');
    return m >= 17 && m <= 31;
  };

  /* "Valoración con EAD-3 ..." sentence for the note (cell 'Colores EAD-3'!C51) */
  E.noteText = function (o, lang) {
    var en = lang === 'en';
    var filled = o.areas.filter(function (r) { return U.isNum(r.pd) && r.zone; });
    if (!o.rango || !filled.length) return '';
    var parts = filled.map(function (r) {
      return U.L(r.area.name, lang) + (en ? ' zone ' : ' zona ') + U.L(E.ZONES[r.zone], lang) + ' (PD: ' + r.pd + ', PT: ' + r.pt + ')';
    });
    var last = parts.pop();
    var list = parts.length ? parts.join(', ') + (en ? ' and ' : ' y ') + last : last;
    return (en ? 'EAD-3 assessment for ' : 'Valoración con EAD-3 para ') + E.rangeFull(o.rango, lang) + (en ? ' with ' : ' con ') + list + '.';
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = P;
})(typeof window !== 'undefined' ? window : globalThis);
