require('../js/util.js'); require('../js/data/vale.js'); require('../js/vale.js'); require('../js/mchat.js');
const P = globalThis.Pedi, V = P.vale, assert = require('assert');
const D = P.data.vale;
// every month 0..155 falls in exactly one range, 156+ in none; ranges are contiguous
for (let m = 0; m <= 155; m++) assert(V.rangeOf(m) >= 0, 'month ' + m);
assert.strictEqual(V.rangeOf(156), -1);
assert.strictEqual(V.rangeOf(36), 7); assert.strictEqual(V.rangeOf(37), 8);
// every range has 3 items (C, E, I) or 4 where the sheet has a feeding item
D.ranges.forEach((r, i) => { const n = V.itemsFor(i).length; assert(n === 3 || n === 4, r.label + ' ' + n); assert(V.homeFor(i).length >= 7, 'home ' + r.label); });
assert.strictEqual(D.items.length, 39); assert.strictEqual(D.home.length, 107);
// risk questions: first three only under 2 years
assert.strictEqual(V.riskFor(23).length, 7); assert.strictEqual(V.riskFor(24).length, 4);
// vestibular only from 3 years
assert.strictEqual(V.vestFor(35).length, 0); assert.strictEqual(V.vestFor(40).length, 2); assert.strictEqual(V.vestFor(61).length, 3);
// scoring
let o = V.compute(20, {}); assert(!o.fail && o.answered === 0);
const its = V.itemsFor(6); let a = { items: {} }; a.items[its[0].id] = 'N'; o = V.compute(20, a); assert(!o.fail && o.itemPos === 1);
a.items[its[1].id] = 'N'; o = V.compute(20, a); assert(o.fail && o.itemPos === 2);
o = V.compute(20, { risk: { rk0: 'Y' } }); assert(!o.fail && o.routeRisk);
o = V.compute(20, { struct: { st0: { p: 'Y', i: 'N' } } }); assert(!o.fail && o.routeStruct && o.structPos === 1);
o = V.compute(20, { struct: { st0: { p: 'N' }, st1: { i: 'N' } } }); assert(o.fail && o.structPos === 2);
// m-CHAT
const M = P.mchat; assert.strictEqual(M.level(2), 'low'); assert.strictEqual(M.level(3), 'mid'); assert.strictEqual(M.level(7), 'mid'); assert.strictEqual(M.level(8), 'high');
assert.strictEqual(M.score({ 1: true, 2: true, 20: true, 3: false }), 3);
console.log('vale/mchat OK');
// reports
{
  const M = P.mchat; assert.strictEqual(M.ITEMS.length, 20);
  // item 1: NO scores; item 2: YES scores; item 3: YES does not score; item 5: NO does not score; item 12: YES scores
  const ans = { 1: 'N', 2: 'Y', 3: 'Y', 5: 'N', 12: 'Y', 13: 'N' };
  assert.strictEqual(M.scoreAns(ans), 4);
  const r = M.report(ans, 4, 'es');
  assert(/puntaje de 4 \(riesgo medio\)/.test(r), r);
  assert(r.includes('respondió No a: "Si usted indica algo al otro lado de la pieza, ¿su hijo/a mira al objeto?"'), r);
  assert(r.includes('respondió Sí a: "¿Alguna vez se ha preguntado si su hijo/a es sordo?"'), r);
  assert(r.includes('respondió Sí a: "¿Le molestan a su hijo/a los ruidos comunes?"') && r.includes('respondió No a: "¿Su hijo/a camina solo?"'), r);
  assert(!r.includes('realiza juegos de fantasía') && !r.includes('movimientos raros'), r);
  assert.strictEqual(M.scoreAns({}), 0);
  // VALE: normal child
  const none = V.compute(20, {});
  const norm = V.summary(none, 'es', { ans: { risk: { rk3: 'N' }, struct: {}, items: {} }, txt: {} });
  assert(norm.startsWith('No se identifican riesgos generales y perinatales, todas las estructuras anatómicas relacionadas con la comunicación se encuentran presentes e íntegras.'), norm);
  assert(norm.includes('Ítems de valoración para comprensión, expresión e interacción en su rango de edad con respuestas positivas.') && norm.endsWith('El paciente "pasa", y puede continuar valoraciones periódicas según la ruta de atención en salud.'), norm);
  // VALE: abnormal child (19-24 months)
  const its = V.itemsFor(6), A = { risk: { rk4: 'Y', rk6: 'Y' }, struct: { st3: { p: 'N' }, st4: { i: 'N' }, st1: { i: 'N' } }, items: {} };
  A.items[its[1].id] = 'N'; A.items[its[2].id] = 'N';
  const ab = V.compute(20, A);
  const txt = V.summary(ab, 'es', { ans: A, txt: { rk4: 'Neurofibromatosis', rk6: 'mala técnica de agarre del lápiz' } });
  assert(txt.includes('Se identifican riesgos generales y perinatales (a la pregunta "¿El niño / niña ha sido diagnosticado(a) con alguna condición de salud? ¿Cuál diagnóstico?", se respondió: Neurofibromatosis; a la pregunta'), txt);
  assert(txt.includes('se encuentran ausentes las siguientes estructuras anatómicas relacionadas con la comunicación: nariz') && txt.includes('integridad de las siguientes estructuras anatómicas relacionadas con el lenguaje: labios, paladar'), txt);
  assert(txt.includes('se responde de forma negativa a "' + its[1].q.trim() + '" (expresión) y "' + its[2].q.trim() + '" (interacción).'), txt);
  assert(txt.includes('El paciente "falla" el test VALE, y requiere de remitir a fonoaudiología y a un especialista en Audiología'), txt);
}
console.log('reports OK');
