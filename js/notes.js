/* Clinical note composer (cell F22 of "Pediatría" and the helper cells of "notas_b"). */
(function (g) {
  'use strict';
  var P = g.Pedi = g.Pedi || {};
  var U = P.util, N = P.notes = {};

  N.TEMPLATE_KEYS = ['asiste', 'enf', 'antecedentes', 'examen', 'alimBase', 'alimLt6', 'alim6a24', 'alimGt24'];
  N.defaults = function (lang) {
    var t = P.data.content.templates[lang === 'en' ? 'en' : 'es'], o = {};
    N.TEMPLATE_KEYS.forEach(function (k) { o[k] = t[k]; });
    return o;
  };
  N.snippetDefaults = function (lang) {
    var s = P.data.content.snippets[lang === 'en' ? 'en' : 'es'];
    return { foods: s.foods, adolescent: s.adolescent };
  };

  N.sexLabel = function (sex, lang) {
    if (lang === 'en') return sex === 'F' ? 'Female' : sex === 'M' ? 'Male' : '';
    return sex === 'F' ? 'Femenino' : sex === 'M' ? 'Masculino' : '';
  };

  N.patientLine = function (o, lang) {
    var years = o.ageYears, n = years === 0 ? o.ageMonths : years, en = lang === 'en';
    var unit = years === 0 ? (en ? (n === 1 ? 'month' : 'months') : (n === 1 ? 'mes' : 'meses'))
                           : (en ? (n === 1 ? 'year' : 'years') : (n === 1 ? 'año' : 'años'));
    var sex = N.sexLabel(o.sex, lang);
    return en ? (sex ? sex + ' patient' : 'Patient') + ', ' + n + ' ' + unit + ' old.'
              : 'Paciente' + (sex ? ' ' + sex : '') + ' de ' + n + ' ' + unit + ' de edad.';
  };

  N.mchatText = function (o, lang) {
    var en = lang === 'en';
    if (o.mchatApplies) {
      var sc = U.isNum(o.mchatScore) ? o.mchatScore : 0;
      return en ? 'm-CHAT applied because the child is within the age range (18 to 30 months), with a score of ' + sc
                : 'm-CHAT aplicado por estar en rango de edad (18 a 30 meses), con puntaje de ' + sc;
    }
    return en ? 'm-CHAT does not apply for age (it is done between 18 and 30 months)'
              : 'm-CHAT no aplica por edad (se realiza entre 18 y 30 meses)';
  };

  /* o: {lang, tpl, sex, ageYears, ageMonths (completed months), ageMonthsTotal, dob, date, caregiver,
         anthro, vitals, ead, mchatApplies, mchatScore} */
  N.compose = function (o) {
    var lang = o.lang, t = o.tpl, parts = [];
    var cg = (o.caregiver || '').trim();
    var head = N.patientLine(o, lang);
    if (cg) head += ' ' + t.asiste + ' ' + cg + ' ' + t.enf;
    else head += ' ' + t.enf.charAt(0).toUpperCase() + t.enf.slice(1);
    parts.push(head, t.antecedentes, t.examen);
    if (o.anthro) parts.push(o.anthro);
    if (o.vitals) parts.push(o.vitals);
    var alim = t.alimBase;
    if (U.isNum(o.dob) && U.isNum(o.date)) {
      alim += o.date < U.edate(o.dob, 6) ? t.alimLt6 : o.date < U.edate(o.dob, 24) ? t.alim6a24 : t.alimGt24;
    }
    parts.push(alim);
    if (o.ageMonthsTotal <= 84) {
      var dev = o.ead || '';
      if (o.ageMonthsTotal < 60) dev = (dev ? dev + ' ' : '') + N.mchatText(o, lang) + '.';
      if (dev) parts.push(dev);
    }
    return parts.filter(Boolean).join('\n\n');
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = P;
})(typeof window !== 'undefined' ? window : globalThis);
