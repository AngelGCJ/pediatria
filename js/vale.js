/* VALE: auditory/language/communication screening questionnaire (rules from the sheet "Interpretación"). */
(function (g) {
  'use strict';
  var P = g.Pedi = g.Pedi || {};
  var V = P.vale = {};
  function D() { return P.data.vale; }

  /* index of the age range for completed months, or -1 when the child is outside 0-12y11m */
  V.rangeOf = function (months) {
    var r = D().ranges;
    for (var i = 0; i < r.length; i++) if (months >= r[i].min && months <= r[i].max) return i;
    return -1;
  };
  V.itemsFor = function (rango) { return D().items.filter(function (x) { return x.range === rango; }); };
  V.vestFor = function (months) { return D().vest.filter(function (x) { return months >= x.min && months <= x.max; }); };
  V.homeFor = function (rango) { return D().home.filter(function (x) { return x.range === rango; }); };
  V.riskFor = function (months) { return D().risk.filter(function (x) { return !x.under2 || months < 24; }); };

  /* ans: {risk:{id:'Y'|'N'}, struct:{id:{p:'Y'|'N', i:'Y'|'N'}}, items:{id:'Y'|'N'}}
     Positive findings: risk "Y"; structure absent or not intact ("N"); item "N" (the expected behavior was not seen). */
  V.compute = function (months, ans) {
    ans = ans || {};
    var rango = V.rangeOf(months), o = { rango: rango, months: months };
    var risk = V.riskFor(months), st = D().struct;
    var items = rango < 0 ? [] : V.itemsFor(rango).concat(V.vestFor(months));
    o.total = risk.length + st.length * 2 + items.length;
    var a = (ans.risk || {}), s = (ans.struct || {}), it = (ans.items || {});
    o.riskPos = risk.filter(function (x) { return a[x.id] === 'Y'; }).length;
    o.structPos = st.filter(function (x) { var r = s[x.id] || {}; return r.p === 'N' || r.i === 'N'; }).length;
    o.itemPos = items.filter(function (x) { return it[x.id] === 'N'; }).length;
    var answered = risk.filter(function (x) { return a[x.id]; }).length + items.filter(function (x) { return it[x.id]; }).length;
    st.forEach(function (x) { var r = s[x.id] || {}; if (r.p) answered++; if (r.i) answered++; });
    o.answered = answered;
    o.fail = o.riskPos > 1 || o.structPos > 1 || o.itemPos > 1;
    o.routeRisk = o.riskPos >= 1;
    o.routeStruct = o.structPos >= 1;
    return o;
  };

  V.TEXT = {
    pass: { es: 'Pasa: continuar con las valoraciones periódicas según la ruta de atención en salud.', en: 'Pass: continue periodic assessments according to the health care pathway.' },
    fail: { es: 'Falla: remitir a Fonoaudiología y a un especialista en Audiología para una evaluación completa de los procesos de audición, lenguaje, habla y comunicación, y hacer seguimiento al resultado para determinar la conducta a seguir.',
            en: 'Fail: refer to a speech-language therapist and an audiology specialist for a full evaluation of hearing, language, speech and communication, and follow the result to decide next steps.' },
    risk: { es: 'Condición prenatal o perinatal positiva: ingresar a la ruta del grupo de riesgo y al Programa Nacional de detección temprana y atención de la hipoacusia, que orienta el tamizaje auditivo con tecnología dura.',
            en: 'Positive prenatal or perinatal condition: enter the risk-group pathway and the national program for early detection and care of hearing loss, which guides screening with objective technology.' },
    struct: { es: 'Condición estructural positiva: verificar el diligenciamiento del carné de salud infantil con el registro de los resultados del VALE y del tamizaje auditivo, e inscribir al niño en el programa de detección temprana y atención de la hipoacusia.',
              en: 'Positive structural finding: check that the child health record has the VALE and hearing screening results, and enroll the child in the early detection and care program for hearing loss.' }
  };

  function clean(q) { return String(q).replace(/\s+/g, ' ').trim(); }
  function joinList(arr, en) { return arr.length < 2 ? arr.join('') : arr.slice(0, -1).join(', ') + (en ? ' and ' : ' y ') + arr[arr.length - 1]; }
  /* Narrative report for the clinical record. ctx: {ans, txt (answers to the "which one?" of the risk questions)} */
  V.summary = function (o, lang, ctx) {
    var en = lang === 'en', L = P.util.L, d = D(), ans = (ctx && ctx.ans) || {}, txt = (ctx && ctx.txt) || {};
    var months = o.months, A = { risk: ans.risk || {}, struct: ans.struct || {}, items: ans.items || {} };
    var CAT = { C: en ? 'comprehension' : 'comprensión', E: en ? 'expression' : 'expresión', I: en ? 'interaction' : 'interacción', V: en ? 'vestibular' : 'vestibular' };
    var out = [], first = [];

    /* risks */
    var risks = V.riskFor(months).filter(function (x) { return A.risk[x.id] === 'Y'; });
    if (risks.length) {
      first.push((en ? 'General and perinatal risks are identified (' : 'Se identifican riesgos generales y perinatales (') + risks.map(function (x) {
        return (en ? 'to the question "' : 'a la pregunta "') + clean(x.q) + (en ? '", the answer was: ' : '", se respondió: ') + (txt[x.id] ? txt[x.id] : (en ? 'yes' : 'sí'));
      }).join('; ') + ')');
    } else first.push(en ? 'No general or perinatal risks are identified' : 'No se identifican riesgos generales y perinatales');

    /* structures */
    var absent = d.struct.filter(function (x) { return (A.struct[x.id] || {}).p === 'N'; }).map(function (x) { return x.name.toLowerCase(); });
    var broken = d.struct.filter(function (x) { return (A.struct[x.id] || {}).i === 'N'; }).map(function (x) { return x.name.toLowerCase(); });
    if (!absent.length && !broken.length) first.push(en ? 'all anatomical structures related to communication are present and intact' : 'todas las estructuras anatómicas relacionadas con la comunicación se encuentran presentes e íntegras');
    else {
      if (absent.length) first.push((en ? 'the following anatomical structures related to communication are absent: ' : 'se encuentran ausentes las siguientes estructuras anatómicas relacionadas con la comunicación: ') + absent.join(', '));
      if (broken.length) first.push((en ? 'the integrity of the following anatomical structures related to language is compromised: ' : 'se encuentra compromiso en la integridad de las siguientes estructuras anatómicas relacionadas con el lenguaje: ') + broken.join(', '));
    }
    out.push(first.join(', ') + '.');

    /* items */
    var list = o.rango < 0 ? [] : V.itemsFor(o.rango).concat(V.vestFor(months));
    var hasVest = V.vestFor(months).length > 0;
    var cats = en ? 'comprehension, expression and interaction' : 'comprensión, expresión e interacción';
    if (hasVest) cats += en ? ' and vestibular function' : ' y valoración vestibular';
    var neg = list.filter(function (x) { return A.items[x.id] === 'N'; });
    if (neg.length) out.push((en ? 'In the assessment items for ' + cats + ' within the age range, the answer is negative to ' : 'En ítems de valoración para ' + cats + ' en su rango de edad se responde de forma negativa a ') +
      joinList(neg.map(function (x) { return '"' + clean(x.q) + '" (' + CAT[x.cat || 'V'] + ')'; }), en) + '.');
    else out.push((en ? 'Assessment items for ' + cats + ' within the age range with positive answers.' : 'Ítems de valoración para ' + cats + ' en su rango de edad con respuestas positivas.'));

    /* result */
    if (o.fail) out.push(en ? 'The patient "fails" the VALE test and needs referral to speech-language therapy and to an audiology specialist for a full evaluation of hearing, language, speech and communication, and follow-up of the result to decide next steps.'
                            : 'El paciente "falla" el test VALE, y requiere de remitir a fonoaudiología y a un especialista en Audiología para una evaluación completa de los procesos de audición, lenguaje, habla y comunicación, y hacer seguimiento al resultado para determinar la conducta a seguir.');
    else {
      out.push(en ? 'The patient "passes" and may continue periodic assessments according to the health care pathway.' : 'El paciente "pasa", y puede continuar valoraciones periódicas según la ruta de atención en salud.');
      if (o.routeRisk) out.push(L(V.TEXT.risk, lang));
      if (o.routeStruct) out.push(L(V.TEXT.struct, lang));
    }
    return out.join(' ');
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = P;
})(typeof window !== 'undefined' ? window : globalThis);
