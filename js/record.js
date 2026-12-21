/* Glue: turns the form state into all computed results (used by the UI and by the tests). */
(function (g) {
  'use strict';
  var P = g.Pedi = g.Pedi || {};
  var U = P.util, R = P.record = {};

  R.emptyState = function () {
    return { dob: '', date: '', weeks: '', sex: '', caregiver: '', weight: '', height: '', position: 'auto', hc: '', muac: '',
             sbp: '', dbp: '', hr: '', rr: '', pd: { mg: '', mf: '', al: '', ps: '' }, mchat: '' };
  };

  /* st: state (strings from inputs); lang: 'es'|'en'; tpl: note templates for that language */
  R.compute = function (st, lang, tpl, today) {
    var dob = U.toDay(st.dob), date = U.toDay(st.date) || today || U.todayDay();
    var out = { dob: dob, date: date, valid: false };
    if (dob === null || date < dob) return out;
    out.valid = true;
    var n = U.num;
    var inp = { dob: dob, date: date, sex: st.sex, weight: n(st.weight), height: n(st.height), position: st.position || 'auto', hc: n(st.hc), muac: n(st.muac) };
    out.input = inp;
    out.ageParts = { y: U.datedif(dob, date, 'Y'), m: U.datedif(dob, date, 'YM'), d: U.datedif(dob, date, 'MD') };
    out.ageMonthsTotal = U.datedif(dob, date, 'M');
    out.anthro = P.anthro.compute(inp);
    out.vitals = P.vitals.compute({ dob: dob, date: date, sex: st.sex, height: inp.height, sbp: n(st.sbp), dbp: n(st.dbp), hr: n(st.hr), rr: n(st.rr) });
    out.ead = P.ead.compute({ dob: dob, date: date, weeks: n(st.weeks), pd: { mg: n(st.pd.mg), mf: n(st.pd.mf), al: n(st.pd.al), ps: n(st.pd.ps) } });
    out.mchatApplies = P.ead.mchatWindow(dob, date);
    out.mchatNear = P.ead.mchatNear(dob, date);
    var anthroTxt = P.anthro.noteText(out.anthro, inp, lang);
    var vitalsTxt = P.vitals.noteText(out.vitals, { height: inp.height, hr: n(st.hr), rr: n(st.rr) }, lang);
    var eadTxt = P.ead.noteText(out.ead, lang);
    out.eadReport = eadTxt ? (out.ageMonthsTotal < 60 ? eadTxt + ' ' + P.notes.mchatText({ mchatApplies: out.mchatApplies, mchatScore: n(st.mchat) }, lang) + '.' : eadTxt) : '';
    out.note = P.notes.compose({
      lang: lang, tpl: tpl, sex: st.sex, ageYears: out.ageParts.y, ageMonths: out.ageMonthsTotal, ageMonthsTotal: out.ageMonthsTotal,
      dob: dob, date: date, caregiver: st.caregiver, anthro: anthroTxt, vitals: vitalsTxt, ead: eadTxt,
      mchatApplies: out.mchatApplies, mchatScore: n(st.mchat)
    });
    return out;
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = P;
})(typeof window !== 'undefined' ? window : globalThis);
