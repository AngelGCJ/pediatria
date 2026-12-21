/* WHO anthropometry: LMS method with exact age, same rules as the "Cálculos" sheet. */
(function (g) {
  'use strict';
  var P = g.Pedi = g.Pedi || {};
  var U = P.util, A = P.anthro = {};

  /* ------------------------------------------------------------------ texts */
  var TX = {
    pe: {
      names: { es: 'Peso para la edad (P/E) · 0-5 años', en: 'Weight-for-age (W/A) · 0-5 years' },
      unit: 'kg', outAge: { es: 'Edad fuera de rango (0 a 60 meses)', en: 'Age out of range (0 to 60 months)' },
      dx: function (z) {
        return z < -3 ? { es: 'Peso para la edad: Desnutrición severa / Peso muy bajo (<-3 DE)', en: 'Weight-for-age: Severe undernutrition / Very low weight (<-3 SD)' }
          : z < -2 ? { es: 'Peso para la edad: Desnutrición moderada / Peso bajo (-3 a -2 DE)', en: 'Weight-for-age: Moderate undernutrition / Low weight (-3 to -2 SD)' }
          : z < -1 ? { es: 'Peso para la edad: Riesgo de desnutrición / Riesgo de peso bajo (-2 a -1 DE)', en: 'Weight-for-age: Risk of undernutrition / Risk of low weight (-2 to -1 SD)' }
          : { es: 'Peso adecuado para la edad (>= -1 DE)', en: 'Adequate weight for age (>= -1 SD)' };
      },
      normal: function (z) { return z >= -1; }, implausible: function (z) { return z < -6 || z > 5; }
    },
    te: {
      names: { es: 'Talla para la edad (T/E) · 0-19 años', en: 'Length/height-for-age (H/A) · 0-19 years' },
      unit: 'cm', outAge: { es: 'Edad fuera de rango (0 a 19 años)', en: 'Age out of range (0 to 19 years)' },
      dx: function (z) {
        return z < -2 ? { es: 'Talla baja para la edad o retraso en talla para la edad (<-2 DE)', en: 'Short stature for age or stunting (<-2 SD)' }
          : z < -1 ? { es: 'Riesgo de talla baja para la edad (>= -2 a < -1 DE)', en: 'Risk of short stature for age (>= -2 to < -1 SD)' }
          : { es: 'Talla adecuada para la edad (DE >= -1)', en: 'Adequate height for age (SD >= -1)' };
      },
      normal: function (z) { return z >= -1; }, implausible: function (z) { return z < -6 || z > 6; }
    },
    pt: {
      names: { es: 'Peso para la talla (P/T) · 0-5 años', en: 'Weight-for-length/height (W/H) · 0-5 years' },
      unit: 'kg', outAge: { es: 'Edad fuera de rango (0 a 60 meses)', en: 'Age out of range (0 to 60 months)' },
      dx: function (z) {
        return z < -3 ? { es: 'Peso para la talla: Desnutrición severa (<-3 DE)', en: 'Weight-for-height: Severe undernutrition (<-3 SD)' }
          : z < -2 ? { es: 'Peso para la talla: Desnutrición moderada (-3 a -2 DE)', en: 'Weight-for-height: Moderate undernutrition (-3 to -2 SD)' }
          : z < -1 ? { es: 'Peso para la talla: Riesgo de desnutrición (-2 a -1 DE)', en: 'Weight-for-height: Risk of undernutrition (-2 to -1 SD)' }
          : z <= 1 ? { es: 'Peso adecuado para la talla (-1 a +1 DE)', en: 'Adequate weight for height (-1 to +1 SD)' }
          : z <= 2 ? { es: 'Peso para la talla: Riesgo de sobrepeso (+1 a +2 DE)', en: 'Weight-for-height: Risk of overweight (+1 to +2 SD)' }
          : z <= 3 ? { es: 'Peso para la talla: Sobrepeso (+2 a +3 DE)', en: 'Weight-for-height: Overweight (+2 to +3 SD)' }
          : { es: 'Peso para la talla: Obesidad (>+3 DE)', en: 'Weight-for-height: Obesity (>+3 SD)' };
      },
      normal: function (z) { return z >= -1 && z <= 1; }, implausible: function (z) { return z < -5 || z > 5; }
    },
    imc: {
      names: { es: 'IMC para la edad (IMC/E) · 0-19 años', en: 'BMI-for-age (BMI/A) · 0-19 years' },
      unit: 'kg', outAge: { es: 'Edad fuera de rango (0 a 19 años)', en: 'Age out of range (0 to 19 years)' },
      dx: function (z, ageMonths) {
        if (ageMonths <= 60) {
          var u = z > 3 ? { es: 'IMC para la edad: Obesidad (> +3 DE)', en: 'BMI-for-age: Obesity (> +3 SD)' }
            : z > 2 ? { es: 'IMC para la edad: Sobrepeso (> +2 a <= +3 DE)', en: 'BMI-for-age: Overweight (> +2 to <= +3 SD)' }
            : z > 1 ? { es: 'IMC para la edad: Riesgo de sobrepeso (> +1 a <= +2 DE)', en: 'BMI-for-age: Risk of overweight (> +1 to <= +2 SD)' }
            : z >= -1 ? { es: 'IMC adecuado para la edad (>= -1 a <= +1 DE)', en: 'Adequate BMI for age (>= -1 to <= +1 SD)' }
            : z >= -2 ? { es: 'IMC para la edad: Riesgo de delgadez (>= -2 a < -1 DE)', en: 'BMI-for-age: Risk of thinness (>= -2 to < -1 SD)' }
            : { es: 'IMC para la edad: Delgadez (< -2 DE)', en: 'BMI-for-age: Thinness (< -2 SD)' };
          return { es: u.es + ' *<5a*', en: u.en + ' *<5y*' };
        }
        return z > 2 ? { es: 'IMC para la edad: Obesidad (> +2 DE)', en: 'BMI-for-age: Obesity (> +2 SD)' }
          : z > 1 ? { es: 'IMC para la edad: Sobrepeso (> +1 a <= +2 DE)', en: 'BMI-for-age: Overweight (> +1 to <= +2 SD)' }
          : z >= -1 ? { es: 'IMC adecuado para la edad (>= -1 a <= +1 DE)', en: 'Adequate BMI for age (>= -1 to <= +1 SD)' }
          : z >= -2 ? { es: 'IMC para la edad: Riesgo de delgadez (>= -2 a < -1 DE)', en: 'BMI-for-age: Risk of thinness (>= -2 to < -1 SD)' }
          : { es: 'IMC para la edad: Delgadez (< -2 DE)', en: 'BMI-for-age: Thinness (< -2 SD)' };
      },
      normal: function (z) { return z >= -1 && z <= 1; }, implausible: function (z) { return z < -5 || z > 5; }
    },
    pc: {
      names: { es: 'Perímetro cefálico para la edad (PC/E) · 0-5 años', en: 'Head circumference-for-age (HC/A) · 0-5 years' },
      unit: 'cm', outAge: { es: 'Edad fuera de rango (0 a 60 meses)', en: 'Age out of range (0 to 60 months)' },
      dx: function (z) {
        return z > 2 ? { es: 'Factor de riesgo para el neurodesarrollo (> +2 DE)', en: 'Neurodevelopmental risk factor (> +2 SD)' }
          : z < -2 ? { es: 'Factor de riesgo para el neurodesarrollo (< -2 DE)', en: 'Neurodevelopmental risk factor (< -2 SD)' }
          : { es: 'Normal (-2 a +2 DE)', en: 'Normal (-2 to +2 SD)' };
      },
      normal: function (z) { return z >= -2 && z <= 2; }, implausible: function () { return false; }
    },
    pb: {
      names: { es: 'Perímetro braquial para la edad (PB/E) · 3 meses-5 años', en: 'Mid-upper arm circumference-for-age (MUAC/A) · 3 months-5 years' },
      unit: 'cm', outAge: { es: 'Edad fuera de rango (3 a 60 meses)', en: 'Age out of range (3 to 60 months)' },
      dx: function (z) {
        return z < -3 ? { es: 'Desnutrición aguda severa (<-3 DE)', en: 'Severe acute undernutrition (<-3 SD)' }
          : z < -2 ? { es: 'Desnutrición aguda moderada (-3 a -2 DE)', en: 'Moderate acute undernutrition (-3 to -2 SD)' }
          : z < -1 ? { es: 'Riesgo de desnutrición aguda (-2 a -1 DE)', en: 'Risk of acute undernutrition (-2 to -1 SD)' }
          : { es: 'Adecuado para la edad (>= -1 DE)', en: 'Adequate for age (>= -1 SD)' };
      },
      normal: function (z) { return z >= -1; }, implausible: function () { return false; }
    }
  };
  A.TEXT = TX;
  A.ORDER = ['pe', 'te', 'pt', 'imc', 'pc', 'pb'];
  A.MSG = {
    sex: { es: 'Seleccione el sexo', en: 'Select the sex' },
    dates: { es: 'Revise las fechas de nacimiento y medición', en: 'Check the birth and measurement dates' },
    missing: { es: 'Falta un dato de entrada', en: 'An input value is missing' },
    range: function (a, b) { return { es: 'Valor fuera del rango de la tabla (' + a + ' a ' + b + ')', en: 'Value outside the table range (' + a + ' to ' + b + ')' }; },
    implausible: { es: 'Valor biológicamente improbable: verifique los datos', en: 'Biologically implausible value: check the data' }
  };

  /* ------------------------------------------------------------------ table selection */
  /* returns {blk, axis} ; axis: 'weeks' | 'months' | 'height' */
  var PICK = {
    pe: function (c) { return c.days <= 91 ? { blk: 11, axis: 'weeks' } : c.months <= 60 ? { blk: 12, axis: 'months' } : null; },
    te: function (c) { return c.days <= 91 ? { blk: 21, axis: 'weeks' } : c.months < 24 ? { blk: 22, axis: 'months' } : c.months <= 228 ? { blk: 23, axis: 'months' } : null; },
    pt: function (c) { return c.months < 24 ? { blk: 32, axis: 'height' } : c.months <= 60 ? { blk: 33, axis: 'height' } : null; },
    imc: function (c) { return c.days <= 91 ? { blk: 41, axis: 'weeks' } : c.months < 24 ? { blk: 42, axis: 'months' } : c.months <= 228 ? { blk: 43, axis: 'months' } : null; },
    pc: function (c) { return c.days <= 91 ? { blk: 51, axis: 'weeks' } : c.months <= 60 ? { blk: 52, axis: 'months' } : null; },
    pb: function (c) { return c.months >= 3 && c.months <= 60 ? { blk: 62, axis: 'months' } : null; }
  };
  var ADJUST = { pe: true, te: false, pt: true, imc: true, pc: false, pb: false };

  function sdPoint(L, M, S, k) {
    return Math.abs(L) < 1e-9 ? M * Math.exp(S * k) : M * Math.pow(1 + L * S * k, 1 / L);
  }

  /* Z-score & percentile for one indicator. Returns an object with `ok` and either values or `msg`. */
  function lmsCalc(key, ctx, x) {
    var sexN = ctx.sex === 'F' ? 1 : ctx.sex === 'M' ? 2 : 0;
    if (!sexN) return { ok: false, msg: A.MSG.sex };
    if (ctx.days === null) return { ok: false, msg: A.MSG.dates };
    var pk = PICK[key](ctx);
    if (!pk) return { ok: false, msg: TX[key].outAge };
    var meas = x.meas, search = pk.axis === 'weeks' ? ctx.weeks : pk.axis === 'months' ? ctx.months : ctx.adjHeight;
    if (!U.isNum(meas) || meas <= 0 || !U.isNum(search)) return { ok: false, msg: A.MSG.missing };
    var tbl = P.data.lms[String(pk.blk * 10 + sexN)];
    var lo = tbl[0][0], hi = tbl[tbl.length - 1][0];
    if (search < lo || search > hi) return { ok: false, msg: A.MSG.range(lo, hi) };
    var i = 0;
    while (i + 1 < tbl.length && tbl[i + 1][0] <= search + 1e-9) i++;
    var j = i < tbl.length - 1 ? i + 1 : i;
    var w = j === i ? 0 : (search - tbl[i][0]) / (tbl[j][0] - tbl[i][0]);
    var L = tbl[i][1] + w * (tbl[j][1] - tbl[i][1]);
    var M = tbl[i][2] + w * (tbl[j][2] - tbl[i][2]);
    var S = tbl[i][3] + w * (tbl[j][3] - tbl[i][3]);
    var z0 = Math.abs(L) < 1e-9 ? Math.log(meas / M) / S : (Math.pow(meas / M, L) - 1) / (L * S);
    var z = z0;
    if (ADJUST[key]) {
      var sd3 = sdPoint(L, M, S, 3), sd2 = sdPoint(L, M, S, 2), m2 = sdPoint(L, M, S, -2), m3 = sdPoint(L, M, S, -3);
      if (z0 > 3) z = 3 + (meas - sd3) / (sd3 - sd2);
      else if (z0 < -3) z = -3 + (meas - m3) / (m2 - m3);
    }
    return {
      ok: true, z: z, zr: U.round(z, 2), pct: U.normCdf(z) * 100,
      lo1: sdPoint(L, M, S, -1), hi1: sdPoint(L, M, S, 1)
    };
  }

  /* ------------------------------------------------------------------ main entry */
  /* inp: {dob, date (UTC day numbers), sex:'F'|'M'|'', weight, height, position:'auto'|'lying'|'standing', hc, muac} */
  A.compute = function (inp) {
    var days = (U.isNum(inp.dob) && U.isNum(inp.date) && inp.date >= inp.dob) ? inp.date - inp.dob : null;
    var months = days === null ? null : days / 30.4375, weeks = days === null ? null : days / 7;
    var res = { ageDays: days, ageMonths: months, ageWeeks: weeks, ageParts: null, indicators: {} };
    if (days !== null) {
      res.ageParts = { y: U.datedif(inp.dob, inp.date, 'Y'), m: U.datedif(inp.dob, inp.date, 'YM'), d: U.datedif(inp.dob, inp.date, 'MD') };
      res.ageYears = res.ageParts.y;
    }
    var h = inp.height, adj = null;
    if (U.isNum(h) && U.isNum(months)) {
      adj = months < 24 ? (inp.position === 'standing' ? h + 0.7 : h) : (inp.position === 'lying' ? h - 0.7 : h);
    }
    res.adjHeight = adj;
    var bmi = null;
    if (U.isNum(inp.weight) && U.isNum(adj) && adj > 0) bmi = U.round(inp.weight / Math.pow(adj / 100, 2), 2);
    res.bmi = bmi;
    var ctx = { sex: inp.sex, days: days, months: months, weeks: weeks, adjHeight: adj };
    var meas = { pe: inp.weight, te: adj, pt: inp.weight, imc: bmi, pc: inp.hc, pb: inp.muac };
    A.ORDER.forEach(function (key) {
      var r = lmsCalc(key, ctx, { meas: meas[key] });
      var o = { key: key, ok: r.ok, unit: TX[key].unit };
      if (!r.ok) { o.msg = r.msg; res.indicators[key] = o; return; }
      o.z = r.zr; o.pct = r.pct;
      o.dx = TX[key].dx(r.zr, months);
      o.normal = TX[key].normal(r.zr);
      var a = r.lo1, b = r.hi1;
      if (key === 'imc') { var k = Math.pow(adj / 100, 2); a *= k; b *= k; }
      o.range = U.round(a, 1) + ' - ' + U.round(b, 1) + ' ' + TX[key].unit;
      o.implausible = TX[key].implausible(r.zr);
      res.indicators[key] = o;
    });
    return res;
  };

  /* Sentence used in the clinical note (cell G36 of the sheet). */
  A.noteText = function (res, inp, lang) {
    var yrs = res.ageYears;
    if (yrs === undefined) return '';
    var I = res.indicators;
    var elig = {
      pe: yrs < 6, te: yrs < 19, pt: yrs < 6, imc: yrs < 19 && yrs > 4, pc: yrs < 6, pb: yrs < 6
    };
    var en = lang === 'en';
    function fmt(o) {
      var d = U.L(o.dx, lang);
      d += ', ' + (en ? 'Z-score ' : 'Z-score ') + U.fix(o.z, 2) + (en ? ' and percentile ' : ' y percentil ') + U.fix(o.pct, 1) + '. ';
      if (!o.normal && o.range) d += (en ? 'Expected range (-1 to +1 SD): ' : 'Rango esperado (-1 a +1 DE): ') + o.range + '. ';
      return d;
    }
    var med = [];
    if (U.isNum(inp.weight) && inp.weight > 0) med.push((en ? 'Weight ' : 'Peso ') + inp.weight + ' kg');
    if (U.isNum(inp.height) && inp.height > 0) med.push((en ? 'height ' : 'talla ') + inp.height + ' cm');
    if (U.isNum(res.bmi) && res.bmi > 0) med.push((en ? 'BMI ' : 'IMC ') + res.bmi + ' kg/m²');
    var out = med.length ? med.join(', ') + '. ' : '';
    ['pe', 'te', 'pt', 'imc'].forEach(function (k) { if (elig[k] && I[k].ok) out += fmt(I[k]); });
    if (elig.pc && I.pc.ok && U.isNum(inp.hc) && inp.hc > 0) out += (en ? 'Head circumference ' : 'Perímetro cefálico ') + inp.hc + ' cm: ' + fmt(I.pc);
    if (elig.pb && I.pb.ok && U.isNum(inp.muac) && inp.muac > 0) out += (en ? 'Mid-upper arm circumference ' : 'Perímetro braquial ') + inp.muac + ' cm: ' + fmt(I.pb);
    return out.trim();
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = P;
})(typeof window !== 'undefined' ? window : globalThis);
