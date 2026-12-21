/* Oral liquid dosing (sheets "Dosis Jarabes" / "Calculo de dosis 1" / "albendazol" / "ivermectina" /
   "AMPICILINA ORAL" / "AZITROMICINA DOSIS"). All calculations follow the workbook; deviations are listed
   in docs/DATOS_A_VERIFICAR.md. */
(function (g) {
  'use strict';
  var P = g.Pedi = g.Pedi || {};
  var U = P.util, D = P.dosing = {};

  var r1 = function (x) { return U.round(x, 1); };
  var half = function (x) { return U.round(x * 2, 0) / 2; };          // ROUND(x*2,0)/2
  var f2 = function (x) { return String(U.round(x, 2)); };            // volumes shown with at most 2 decimals
  var f1 = function (x) { return String(U.round(x, 1)); };

  function unitCc(lang) { return lang === 'en' ? 'mL' : 'cc'; }
  function bottles(n, lang) { return lang === 'en' ? (n === 1 ? 'bottle' : 'bottles') : (n === 1 ? 'frasco' : 'frascos'); }
  var W = {   // short wording
    es: { bottle: 'frasco de', take: 'Tomar', takeLc: 'tomar', every: 'cada', hours: 'horas', approx: 'aprox.', forW: 'para', rx: 'Fórmula por', forDays: 'para', days: 'días', po: 'VO' },
    en: { bottle: 'bottle', take: 'Take', takeLc: 'take', every: 'every', hours: 'hours', approx: 'approx.', forW: 'for', rx: 'Prescribe', forDays: 'for', days: 'days', po: 'PO' }
  };
  function bottleLabel(ml, lang) { return lang === 'en' ? ml + ' ' + unitCc(lang) + ' bottle' : 'frasco de ' + ml + ' cc'; }

  /* ---------------------------------------------------------------- generic mg/kg/day engine */
  /* p: {mgPerMl, minMgKgDay, maxMgKgDay, hours, days, maxMgDay, bottleMl}  -> numbers or null if invalid */
  D.engine = function (w, p) {
    if (!(w > 0) || !(p.hours > 0) || !(p.days > 0) || !(p.bottleMl > 0)) return null;
    var dpd = 24 / p.hours, c = p.mgPerMl;
    var vMin = (p.minMgKgDay * w / dpd) / c, vMax = (p.maxMgKgDay * w / dpd) / c;
    var vMed = (((p.minMgKgDay + p.maxMgKgDay) / 2) * w / dpd) / c;
    var vol = Math.max(vMin, Math.min(vMax, half(vMed)));
    var maxVol = half((p.maxMgDay / dpd) / c);
    var cc = Math.min(maxVol, vol);
    var mgDay = cc * dpd * c;
    return {
      cc: cc, hours: p.hours, days: p.days, bottleMl: p.bottleMl,
      mgKgDay: r1(cc * c * dpd / w), mgDay: mgDay,
      bottles: U.ceil(cc * dpd * p.days / p.bottleMl),
      overMax: mgDay > p.maxMgDay + 1e-6, maxMgDay: p.maxMgDay
    };
  };

  function engineSentence(group, r, lang) {
    var w = W[lang], u = unitCc(lang), pres = U.L(group.presentation, lang);
    var head = group.style === 'colon' ? pres + ': ' : pres + ', ' + bottleLabel(r.bottleMl, lang) + ': ';
    var mgd = lang === 'en' ? 'mg/kg/day' : 'mg/Kg/día';
    return head + w.take + ' ' + f2(r.cc) + ' ' + u + ' ' + w.every + ' ' + r.hours + ' ' + w.hours +
      ' (' + w.approx + ' ' + r.mgKgDay + ' ' + mgd + ' ' + w.forW + ' ' + f1(r.mgDay) + ' mg/' + (lang === 'en' ? 'day' : 'día') + '). ' +
      w.rx + ' ' + r.bottles + ' ' + bottles(r.bottles, lang) + ' ' + w.forDays + ' ' + r.days + ' ' + w.days + '.';
  }

  /* ---------------------------------------------------------------- build all sections */
  /* ov: user overrides {bottle:{key:ml}, hours:{rowId:h}, days:{rowId:d}, ...}. Returns array of sections. */
  D.sections = function (weight, ov, lang) {
    ov = ov || {}; ov.bottle = ov.bottle || {}; ov.hours = ov.hours || {}; ov.days = ov.days || {};
    var data = P.data.dosing, w = weight, out = [];
    var en = lang === 'en';
    function num(v, dflt) { return U.isNum(v) ? v : dflt; }
    function hint(h) { return h ? U.L(h, lang) : ''; }

    /* ---- analgesics / antipyretics (acetaminophen, tramadol, naproxen) ---- */
    var simple = data.simple, wA = Math.min(w, 80);
    var rowsA = [];
    simple.acetaminofen.forEach(function (p, i) {
      var id = 'ac' + i, bottle = num(ov.bottle[id], p.bottleMl), days = num(ov.days[id], p.days);
      var row = { id: id, label: U.L(p.label, lang), hint: hint(p.hint), bottle: bottle, days: days, fields: ['bottle', 'days'] };
      if (w > 0 && bottle > 0 && days > 0) {
        var c = p.mgPerMl, B = 10 * wA / c, C = 12.5 * wA / c, Dd = 15 * wA / c;
        var E = Math.max(B, Math.min(Dd, half(C)));
        var mgKg = r1(E * c / wA);
        var nb = U.ceil(days / (bottle / (E * 4)));
        row.text = U.L(p.label, lang) + ', ' + bottleLabel(bottle, lang) + ': ' + W[lang].takeLc + ' ' + f2(E) + ' ' + unitCc(lang) + ' ' + W[lang].po + ' ' + W[lang].every + ' 6 ' + W[lang].hours +
          ' (' + W[lang].approx + ' ' + mgKg + ' ' + (en ? 'mg/kg/dose' : 'mg/Kg/dosis') + '). ' + W[lang].rx + ' ' + nb + ' ' + bottles(nb, lang) + ' ' + W[lang].forDays + ' ' + days + ' ' + W[lang].days + '.';
        row.warns = [];
        if (E * c * 4 > 4000) row.warns.push(en ? 'Exceeds 4,000 mg/day' : 'Supera 4.000 mg/día');
        row.calc = { cc: E, mgKgDose: mgKg, bottles: nb };
      }
      rowsA.push(row);
    });
    var tr = simple.tramadol, trId = 'tr', trBottle = num(ov.bottle[trId], tr.bottleMl), trDays = num(ov.days[trId], tr.days);
    var trRow = { id: trId, label: U.L(tr.label, lang), hint: hint(tr.hint), bottle: trBottle, days: trDays, fields: ['bottle', 'days'] };
    if (w > 0 && trBottle > 0 && trDays > 0) {
      var cT = 7.5, bT = w * 1 / cT, cT2 = w * 1.5 / cT, dT = w * 2 / cT;
      var eT = Math.max(bT, Math.min(dT, half(cT2)));
      var tKg = r1(eT * cT / w), aKg = r1(eT * 65 / w), nbT = U.ceil((trDays * 4) / (trBottle / eT));
      trRow.text = U.L(tr.label, lang) + ', ' + bottleLabel(trBottle, lang) + ': ' + W[lang].take + ' ' + f2(eT) + ' ' + unitCc(lang) + ' ' + W[lang].po + ' ' + W[lang].every + ' 6 ' + W[lang].hours +
        ' (' + W[lang].approx + ' ' + tKg + (en ? ' mg/kg/dose of tramadol, and approx. ' : ' mg/Kg/dosis de tramadol, y aprox. ') + aKg + (en ? ' mg/kg/dose of acetaminophen' : ' mg/Kg/dosis de ACT') + '). ' +
        W[lang].rx + ' ' + nbT + ' ' + bottles(nbT, lang) + ' ' + W[lang].forDays + ' ' + trDays + ' ' + W[lang].days + '.';
      trRow.warns = [];
      var tMg = eT * cT;
      if (tMg > 100 + 1e-6) trRow.warns.push(en ? 'Exceeds 100 mg tramadol per dose (' + r1(tMg) + ' mg)' : 'Supera 100 mg de tramadol por dosis (' + r1(tMg) + ' mg)');
      if (tMg * 4 > 400 + 1e-6) trRow.warns.push(en ? 'Exceeds 400 mg tramadol/day' : 'Supera 400 mg de tramadol/día');
      if (tKg * 4 > 8 + 1e-6) trRow.warns.push(en ? 'Exceeds 8 mg/kg/day of tramadol' : 'Supera 8 mg/Kg/día de tramadol');
      trRow.calc = { cc: eT, bottles: nbT };
    }
    rowsA.push(trRow);
    var nx = simple.naproxeno, nxId = 'nx', nxBottle = num(ov.bottle[nxId], nx.bottleMl), nxDays = num(ov.days[nxId], nx.days);
    var nxRow = { id: nxId, label: U.L(nx.label, lang), hint: hint(nx.hint), bottle: nxBottle, days: nxDays, fields: ['bottle', 'days'] };
    if (w > 0 && nxBottle > 0 && nxDays > 0) {
      var cN = 30, bN = 5 * w / cN, cN2 = 6 * w / cN, dN = 7 * w / cN;
      var eN = Math.max(bN, Math.min(dN, half(cN2)));
      var fN = Math.min(eN, 11.5);                       // cap 11.5 cc (~345 mg) per dose, as in the sheet
      var nKg = r1(fN * cN / w), nbN = U.ceil((nxDays * 3) / (nxBottle / fN));
      nxRow.text = U.L(nx.label, lang) + ', ' + bottleLabel(nxBottle, lang) + ': ' + W[lang].take + ' ' + f2(fN) + ' ' + unitCc(lang) + ' ' + W[lang].po + ' ' + W[lang].every + ' 8 ' + W[lang].hours +
        ' (' + W[lang].approx + ' ' + nKg + ' ' + (en ? 'mg/kg/dose' : 'mg/Kg/dosis') + '). ' + W[lang].rx + ' ' + nbN + ' ' + bottles(nbN, lang) + ' ' + W[lang].forDays + ' ' + nxDays + ' ' + W[lang].days + '.';
      nxRow.warns = [];
      if (fN * cN * 3 > 1000 + 1e-6) nxRow.warns.push(en ? 'Above 1 g/day (pain/migraine maximum)' : 'Supera 1 g/día (máximo para dolor y migraña)');
      nxRow.calc = { cc: fN, bottles: nbN };
    }
    rowsA.push(nxRow);
    out.push({
      id: 'analgesicos', title: en ? 'Analgesics and antipyretics' : 'Analgésicos y antipiréticos',
      notes: en ? [
        'Acetaminophen: 10-15 mg/kg/dose every 4-6 hours. Maximum 4,000 mg/day.',
        'Tramadol: 1-2 mg/kg/dose every 4-6 h. Max 100 mg/dose and 8 mg/kg/day or 400 mg/day.',
        'Naproxen: 5-7 mg/kg/dose every 8-12 h. Max 1 g/day for pain and migraine.',
        'For drugs given every 6 h, the 4 doses can also be given every 4 hours during the day.'
      ] : [
        'Acetaminofén: 10-15 mg/Kg/dosis cada 4-6 horas. Máxima de 4000 mg/día.',
        'Tramadol: 1-2 mg/Kg/dosis c/4-6h. Máx 100 mg/dosis y 8 mg/Kg/día o 400 mg/día.',
        'Naproxeno: 5-7 mg/Kg/dosis c/8-12h. Máx. 1g/día para dolor y migraña.',
        'En medicamentos de c/6h, también puede administrar las 4 dosis c/4 horas durante el día.'
      ],
      extraHint: hint(simple.naproxenoHint), rows: rowsA
    });

    /* ---- amoxicillin / metronidazole / albendazole (weight-based): generic engine ---- */
    function engineSection(key, titleEs, titleEn, notes, opts) {
      var grp = data[key], bKey = 'b_' + key, bottle = num(ov.bottle[bKey], grp.bottleMl);
      var rows = grp.rows.map(function (p) {
        var hours = num(ov.hours[p.id], p.hours), days = num(ov.days[p.id], p.days);
        var row = { id: p.id, label: U.L(p.label, lang), hint: hint(p.hint) || hint(p.note), hours: hours, days: days, fields: opts.fields };
        var r = D.engine(w, { mgPerMl: grp.mgPerMl, minMgKgDay: p.minMgKgDay, maxMgKgDay: p.maxMgKgDay, hours: hours, days: days, maxMgDay: p.maxMgDay, bottleMl: bottle });
        if (r) {
          row.text = engineSentence(grp, r, lang); row.calc = r; row.warns = [];
          if (r.overMax) row.warns.push(en ? 'Exceeds the daily maximum (' + p.maxMgDay + ' mg) because of rounding' : 'Supera el máximo diario (' + p.maxMgDay + ' mg) por redondeo');
        }
        return row;
      });
      return { id: key, title: lang === 'en' ? titleEn : titleEs, presentation: U.L(grp.presentation, lang), bottleKey: bKey, bottle: bottle, notes: notes, rows: rows };
    }
    out.push(engineSection('amoxicilina', 'Amoxicilina', 'Amoxicillin',
      en ? ['Standard dose 40-45 mg/kg/day divided every 8 h. Maximum 1-1.5 g/day. Or high dose 80-90 mg/kg/day divided every 12 h. Max 4 g/day.',
            'Each indication has a different regimen. Daily maximum 4 g for CAP and high-dose AOM, 1 g for pharyngotonsillitis, 1.5 g for UTI.',
            'To prepare: use bottled or previously boiled and cooled water, add a small amount of water to the bottle and shake vigorously, then add water up to the mark. Shake before each use.']
         : ['Dosis estándar de 40-45 mg/Kg/día dividido c/8h. Máximo 1-1.5 g/día. O dosis alta de 80-90 mg/Kg/día dividido c/12h. Máx 4g/día.',
            'Cada indicación tiene un régimen diferente. Máxima diaria 4g para NAC y OMA esquema alto, 1g faringoamigdalitis, 1.5g IVU.',
            'Para preparar: usar agua embotellada o previamente hervida y dejada enfriar, añadir una pequeña cantidad de agua al frasco y mezclar vigorosamente, luego añadir agua hasta la marca. Mezclar antes de cada uso.'],
      { fields: ['hours', 'days'] }));
    out.push(engineSection('metronidazol', 'Metronidazol', 'Metronidazole', [], { fields: ['hours', 'days'] }));

    /* ---- azithromycin ---- */
    (function () {
      var grp = data.azitromicina, bKey = 'b_azitromicina', bottle = num(ov.bottle[bKey], grp.bottleMl);
      var daysPO = num(ov.days.az_po, grp.daysPO);
      var O = {}, sub = {};
      Object.keys(grp.doses).forEach(function (k) {
        var d = grp.doses[k];
        O[k] = w > 0 ? Math.min(half(w * d.mgKg / grp.mgPerMl), d.maxMg / grp.mgPerMl) : null;
        sub['[' + k + ']'] = w > 0 ? f2(O[k]) + ' ' + unitCc(lang) + ' (' + W[lang].approx + ' ' + d.mgKg + ' mg/' + (en ? 'kg' : 'Kg') + ' - ' + (en ? 'max.' : 'máx.') + ' ' + d.maxMg + ' mg)' : '';
      });
      function subst(s) { return s.replace(/\[[A-E]\]/g, function (m) { return sub[m]; }); }
      var rows = grp.rows.map(function (p) {
        var row = { id: p.id, label: U.L(p.label, lang), fields: p.id === 'az5' ? ['days_po'] : [], daysPO: daysPO };
        if (!(w > 0) || !(bottle > 0)) return row;
        var total = 0;
        Object.keys(p.vol).forEach(function (k) {
          var coef = p.vol[k];
          if (k === 'const') total += coef;
          else total += (coef === 'daysPO' ? daysPO : coef) * O[k];
        });
        var n = U.ceil(total / bottle), scheme = subst(U.L(p.scheme, lang));
        var tail = p.id === 'az5'
          ? (en ? ' ' + W.en.rx + ' ' + n + ' ' + bottles(n, lang) + ' for ' + daysPO + ' PO days, and to complete 10 days of treatment.' : ' Fórmula por ' + n + ' ' + bottles(n, lang) + ' para ' + daysPO + ' días VO, y completar 10 días de manejo.')
          : (en ? ' ' + W.en.rx + ' ' + n + ' ' + bottles(n, lang) + ' for ' + U.L(p.duration, lang) + '.' : ' Fórmula por ' + n + ' ' + bottles(n, lang) + ' para ' + U.L(p.duration, lang) + '.');
        row.text = U.L(grp.presentation, lang) + ', ' + scheme + tail;
        row.hint = p.extra ? subst(U.L(p.extra, lang)) : '';
        row.calc = { total: total, bottles: n };
        return row;
      });
      out.push({
        id: 'azitromicina', title: en ? 'Azithromycin' : 'Azitromicina', presentation: U.L(grp.presentation, lang),
        bottleKey: bKey, bottle: bottle, notes: en
          ? ['[A] = 5, [B] = 10, [C] = 12, [D] = 20 mg/kg per dose (maximum 250, 500, 500 and 1000 mg).']
          : ['Dosis: 5, 10, 12 y 20 mg/Kg por dosis (máximo 250, 500, 500 y 1000 mg).'],
        rows: rows
      });
    })();

    /* ---- albendazole ---- */
    var alb = engineSection('albendazolPeso', 'Albendazol', 'Albendazole', [], { fields: [] });
    alb.rows.forEach(function (r) { r.fields = []; });
    alb.fixed = data.albendazolFijo.map(function (f) {
      return { id: f.id, label: U.L(f.label, lang), text: U.L(f.text, lang), hint: hint(f.note) };
    });
    alb.fixedTitle = en ? 'Fixed doses' : 'Dosis fijas';
    alb.weightTitle = en ? 'Weight-based doses' : 'Dosis dependientes del peso';
    alb.bottleLocked = true;
    out.push(alb);

    /* ---- ivermectin ---- */
    (function () {
      var grp = data.ivermectina, bKey = 'b_ivermectina', bottle = num(ov.bottle[bKey], 5);
      var rows = grp.rows.map(function (p) {
        var row = { id: p.id, label: U.L(p.label, lang), fields: [] };
        var hintTxt = [];
        if (p.freq) hintTxt.push(U.L(p.freq, lang));
        if (p.note) hintTxt.push(U.L(p.note, lang));
        row.hint = hintTxt.join(' ');
        if (!(w > 0) || !(bottle > 0)) return row;
        var dose = (p.minMcgKg + p.maxMcgKg) / 2, drops = U.ceil(w * dose / grp.mcgPerDrop);
        var totalDrops = drops * p.times, nb = U.ceil(totalDrops / grp.dropsPerMl / bottle);
        var sched = U.L(p.schedule, lang);
        row.text = U.L(grp.presentation, lang) + ', ' + W[lang].take + ' ' + drops + (en ? ' drops (approx. ' + dose + ' mcg/kg) ' : ' gotas (aprox. ' + dose + ' mcg/Kg) ') + sched + '. ' +
          W[lang].rx + ' ' + nb + ' ' + bottles(nb, lang) + '.';
        row.calc = { drops: drops, bottles: nb };
        return row;
      });
      out.push({
        id: 'ivermectina', title: en ? 'Ivermectin' : 'Ivermectina', presentation: U.L(grp.presentation, lang),
        bottleKey: bKey, bottle: bottle, notes: en ? ['1 drop = 200 mcg (30 drops per mL).'] : ['1 gota = 200 mcg (30 gotas por mL).'], rows: rows
      });
    })();

    /* ---- ampicillin ---- */
    (function () {
      var grp = data.ampicilina, bKey = 'b_ampicilina', bottle = num(ov.bottle[bKey], grp.bottleMl);
      var rows = grp.rows.map(function (p) {
        var row = { id: p.id, label: U.L(p.label, lang), hint: hint(p.note), days: num(ov.days[p.id], 10), fields: ['days'] };
        if (!(w > 0) || !(bottle > 0) || !(row.days > 0)) return row;
        var perDose = (p.mgKgDay * w / 4) / grp.mgPerMl;
        var cc = Math.min(p.maxMgDose / grp.mgPerMl, half(perDose));
        var mgKgDay = r1(cc * 4 * grp.mgPerMl / w);
        var nb = U.ceil(cc * 4 * row.days / bottle);
        row.text = U.L(grp.presentation, lang) + ', ' + f2(cc) + ' ' + unitCc(lang) + ' ' + W[lang].every + ' 6 ' + W[lang].hours + ' (' + mgKgDay + (en ? ' mg/kg/day' : ' mg/Kg/día') + '), ' +
          W[lang].rx + ' ' + nb + ' ' + bottles(nb, lang) + (en ? ', for ' : ', para ') + row.days + ' ' + W[lang].days + '.';
        row.calc = { cc: cc, bottles: nb };
        return row;
      });
      var gon = { id: 'amp3', label: U.L(grp.gonorrhea.label, lang), fields: [] };
      if (w > 0 && bottle > 0) {
        if (w > 20) {
          var ccG = half(grp.gonorrhea.mgOver20kg / grp.mgPerMl), nbG = U.ceil(ccG / bottle);
          gon.text = U.L(grp.presentation, lang) + ', ' + ccG + ' ' + unitCc(lang) + (en ? ', single dose (approx. 3.5 g), ' : ', dosis única (aprox. 3.5g), ') + W[lang].rx + ' ' + nbG + ' ' + bottles(nbG, lang) + (en ? ' for a single dose.' : ' para dosis única.');
        } else gon.text = en ? 'Only for children over 20 kg.' : 'Solo para pacientes de más de 20 Kg.';
      }
      rows.push(gon);
      out.push({ id: 'ampicilina', title: en ? 'Ampicillin' : 'Ampicilina', presentation: U.L(grp.presentation, lang), bottleKey: bKey, bottle: bottle, notes: [], rows: rows });
    })();

    return out;
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = P;
})(typeof window !== 'undefined' ? window : globalThis);
