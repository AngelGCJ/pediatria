/* Vital signs: blood pressure percentiles (AAP 2017 tables), heart rate and respiratory rate ranges. */
(function (g) {
  'use strict';
  var P = g.Pedi = g.Pedi || {};
  var U = P.util, V = P.vitals = {};

  var LEVELS = {
    1: { es: 'Normalidad (<p90)', en: 'Normal (<p90)', tone: 'ok' },
    2: { es: 'Elevada (≥p90 a <p95)', en: 'Elevated (≥p90 to <p95)', tone: 'warn' },
    3: { es: 'Hipertensión estadio 1 (≥p95 a <p95+12)', en: 'Stage 1 hypertension (≥p95 to <p95+12)', tone: 'bad' },
    4: { es: 'Hipertensión estadio 2 (≥p95+12)', en: 'Stage 2 hypertension (≥p95+12)', tone: 'bad' }
  };
  V.LEVELS = LEVELS;

  function bpTable(sex, ageYears, ageMonthsTotal, heightCm) {
    var bp = P.data.bp;
    if (ageYears < 1) {
      var t = bp.under1[sex][String(ageMonthsTotal)];
      if (!t) return null;
      return { p50: t.p50, p90: t.p90, p95: t.p95, heightPct: null };
    }
    var rows = bp.age1to17[sex][String(ageYears)];
    if (!rows) return null;
    if (!U.isNum(heightCm)) return { needHeight: true };
    var best = rows[0];
    rows.forEach(function (r) { if (Math.abs(r.cm - heightCm) < Math.abs(best.cm - heightCm)) best = r; });
    return { p50: best.p50, p90: best.p90, p95: best.p95, heightPct: Math.round(best.pct * 100) };
  }

  function lookupRange(table, months) {
    var row = table[0];
    for (var i = 0; i < table.length; i++) if (table[i][0] <= months) row = table[i];
    return row;
  }

  /* inp: {dob, date (days), sex, height, sbp, dbp, hr, rr} */
  V.compute = function (inp) {
    var o = { bp: null, hr: null, rr: null };
    if (!(U.isNum(inp.dob) && U.isNum(inp.date) && inp.date >= inp.dob)) return o;
    var years = U.datedif(inp.dob, inp.date, 'Y'), months = U.datedif(inp.dob, inp.date, 'M');
    o.ageYears = years; o.ageMonths = months;

    /* heart / respiratory rate (columns: minMonths, maxMonthsExcl, p1, p10, p90, p99) */
    var hr = lookupRange(P.data.vitals.hr, months), rr = lookupRange(P.data.vitals.rr, months);
    o.hr = { range: hr[3] + ' a ' + hr[4], low: hr[3], high: hr[4] };
    o.rr = { range: rr[3] + ' a ' + rr[4], low: rr[3], high: rr[4] };
    if (U.isNum(inp.hr) && inp.hr > 0) o.hr.status = inp.hr < hr[3] ? 'brady' : inp.hr > hr[4] ? 'tachy' : 'normal';
    if (U.isNum(inp.rr) && inp.rr > 0) o.rr.status = inp.rr < rr[3] ? 'brady' : inp.rr > rr[4] ? 'tachy' : 'normal';

    /* blood pressure */
    if (inp.sex !== 'F' && inp.sex !== 'M') { o.bp = { error: 'sex' }; return o; }
    if (years > 17) { o.bp = { error: 'age' }; return o; }
    var t = bpTable(inp.sex, years, months, inp.height);
    if (!t) { o.bp = { error: 'age' }; return o; }
    if (t.needHeight) { o.bp = { error: 'height' }; return o; }
    var bp = { p50: t.p50, p90: t.p90, p95: t.p95, p95p12: [t.p95[0] + 12, t.p95[1] + 12], heightPct: t.heightPct, under1: years < 1 };
    if (U.isNum(inp.sbp) && U.isNum(inp.dbp) && inp.sbp > 0 && inp.dbp > 0) {
      var s = inp.sbp, d = inp.dbp;
      var ls = s >= Math.min(bp.p95p12[0], 140) ? 4 : s >= Math.min(bp.p95[0], 130) ? 3 : s >= Math.min(bp.p90[0], 120) ? 2 : 1;
      var ld = d >= Math.min(bp.p95p12[1], 90) ? 4 : d >= Math.min(bp.p95[1], 80) ? 3 : d >= Math.min(bp.p90[1], 80) ? 2 : 1;
      bp.level = Math.max(ls, ld);
      bp.map = U.round((s + 2 * d) / 3, 0);
      bp.short = s + '/' + d + '(' + bp.map + ')';
      bp.text = bp.short + ' mmHg';
    }
    o.bp = bp;
    return o;
  };

  V.statusText = function (kind, status, lang) {
    var T = {
      hr: { brady: { es: 'Bradicardia', en: 'Bradycardia' }, tachy: { es: 'Taquicardia', en: 'Tachycardia' }, normal: { es: 'Normocardia', en: 'Normal heart rate' } },
      rr: { brady: { es: 'Bradipnea', en: 'Bradypnea' }, tachy: { es: 'Taquipnea', en: 'Tachypnea' }, normal: { es: 'FR normal', en: 'RR normal' } }
    };
    return status ? U.L(T[kind][status], lang) : '';
  };

  /* Sentence used in the clinical note (cell B15 of "SV Pediatría"). */
  V.noteText = function (v, inp, lang) {
    if (!v || !v.bp || v.bp.error || !v.bp.level) return '';
    var en = lang === 'en', bp = v.bp, f = function (a) { return a[0] + '/' + a[1]; };
    var s = en ? 'According to sex' + (bp.under1 ? ' and age' : ', age and height (' + inp.height + ' cm - p' + bp.heightPct + ')') + ', blood pressure percentiles are: '
               : 'Según su sexo' + (bp.under1 ? ' y edad ' : ', edad y talla (' + inp.height + ' cm - p' + bp.heightPct + ') ') + 'sus percentiles de tensión arterial son: ';
    s += 'p50(' + f(bp.p50) + '), p90(' + f(bp.p90) + '), p95(' + f(bp.p95) + '), p95+12(' + f(bp.p95p12) + '). ';
    s += (en ? 'Current blood pressure is ' : 'La tensión arterial actual es de ') + bp.short + (en ? ', in range of ' : ', En rango de ') + U.L(LEVELS[bp.level], lang) + '. ';
    if (v.hr.status) s += (en ? 'Current heart rate: ' : 'Frecuencia cardíaca actual: ') + inp.hr + ' lpm (' + V.statusText('hr', v.hr.status, lang).toLowerCase() + '). ' + (en ? 'Normal range for age: ' : 'Rango normal para la edad: ') + v.hr.range + ' lpm.';
    else s += (en ? 'Normal heart rate range for age: ' : 'Rango de frecuencia cardíaca normal para la edad: ') + v.hr.range + ' lpm.';
    s += ' ';
    var rrTxt = v.rr.status ? V.statusText('rr', v.rr.status, lang).toLowerCase().replace('fr ', '').replace('rr ', '') : '';
    if (v.rr.status) s += (en ? 'Current respiratory rate: ' : 'Frecuencia respiratoria actual: ') + inp.rr + ' rpm (' + rrTxt + '). ' + (en ? 'Normal range for age: ' : 'Rango normal para la edad: ') + v.rr.range + ' rpm.';
    else s += (en ? 'Normal respiratory rate range for age: ' : 'Rango de frecuencia respiratoria normal para la edad: ') + v.rr.range + ' rpm.';
    return s;
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = P;
})(typeof window !== 'undefined' ? window : globalThis);
