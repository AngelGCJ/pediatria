/* M-CHAT-R scoring (no item wording is reproduced here: the form is copyrighted; use the official one). */
(function (g) {
  'use strict';
  var P = g.Pedi = g.Pedi || {};
  var M = P.mchat = {};
  M.N = 20;
  M.INVERSE = [2, 5, 12];            // for these items "YES" indicates risk; for the rest "NO" does
  M.score = function (checked) { var n = 0; for (var i = 1; i <= M.N; i++) if (checked && checked[i]) n++; return n; };
  M.level = function (score) { return score >= 8 ? 'high' : score >= 3 ? 'mid' : 'low'; };
  M.ITEMS = [
    { q: 'Si usted indica algo al otro lado de la pieza, ¿su hijo/a mira al objeto?', ex: 'si usted señala un juguete, un peluche o un animal, ¿su hijo lo mira?' },
    { q: '¿Alguna vez se ha preguntado si su hijo/a es sordo?' },
    { q: '¿Su hijo/a realiza juegos de fantasía o imaginación?', ex: '¿hace como si bebiera de una taza vacía, habla por teléfono o da de comer a una muñeca o peluche?' },
    { q: '¿A su hijo/a le gusta subirse a cosas?', ex: 'a una silla, a una escalera o a un resbalín' },
    { q: '¿Su hijo/a hace movimientos raros con sus dedos frente a sus propios ojos?' },
    { q: '¿Su hijo/a indica o apunta con el dedo cuando quiere pedir algo o pedir ayuda?', ex: 'señala un juguete o algo para comer que no puede alcanzar o tomar' },
    { q: '¿Su hijo/a señala con un dedo cuando quiere mostrarle algo que le llama la atención?', ex: 'señala un avión en el cielo o un camión muy grande en la calle' },
    { q: '¿Su hijo/a muestra interés en otros niños?', ex: 'mira con atención a otros niños, les sonríe o se les acerca' },
    { q: '¿Su hijo le muestra o acerca cosas para que usted las vea - no para pedir ayuda sino solamente para compartirlas con usted?', ex: 'le muestra una flor, un peluche o un coche de juguete' },
    { q: '¿Su hijo/a responde cuando usted lo llama por su nombre?', ex: 'se vuelve, habla o balbucea, o deja de hacer lo que está haciendo para mirarle' },
    { q: '¿Cuándo usted le sonríe a su hijo/a, él/ella también le sonríe?' },
    { q: '¿Le molestan a su hijo/a los ruidos comunes?', ex: 'el ruido de la aspiradora o de la música, incluso cuando no está excesivamente alta' },
    { q: '¿Su hijo/a camina solo?' },
    { q: '¿Su hijo/a lo mira a los ojos cuando usted le habla, lo viste o juega con él/ella?' },
    { q: '¿Su hijo/a imita sus movimientos?', ex: 'decir adiós con la mano, aplaudir o algún ruido gracioso que usted haga' },
    { q: 'Si usted se da vuelta a ver algo, ¿su hijo/a trata de mirar hacia lo que usted está mirando?' },
    { q: '¿Su hijo/a intenta que usted lo mire o le preste atención?', ex: 'le dice a usted "mira" o "mírame" o busca que usted lo felicite' },
    { q: '¿Su hijo/a le entiende cuando usted le pide que haga algo sin hacerle ningún gesto?', ex: 'su hijo/a entiende "pon el libro encima de la silla" o "tráeme la manta"' },
    { q: 'Si ocurre algo que llame la atención de su hijo/a, ¿él/ella lo mira a usted para ver su reacción?', ex: 'si escucha un ruido extraño o ve un juguete nuevo, ¿se da vuelta para ver su cara?' },
    { q: '¿Le gustan a su hijo/a los juegos con movimiento?', ex: 'le gusta que lo balancee en el columpio o que juegue al "caballito" sentándolo en sus rodillas' }
  ];
  /* ans: {1..20: 'Y'|'N'}; an answer is at risk when NO (items 2, 5, 12: YES) */
  M.atRisk = function (i, ans) { var a = ans && ans[i]; return M.INVERSE.indexOf(+i) >= 0 ? a === 'Y' : a === 'N'; };
  M.scoreAns = function (ans) { var n = 0; for (var i = 1; i <= M.N; i++) if (M.atRisk(i, ans)) n++; return n; };
  M.answered = function (ans) { var n = 0; for (var i = 1; i <= M.N; i++) if (ans && ans[i]) n++; return n; };
  M.LEVELNAME = { low: { es: 'riesgo bajo', en: 'low risk' }, mid: { es: 'riesgo medio', en: 'medium risk' }, high: { es: 'riesgo alto', en: 'high risk' } };
  /* Report for the clinical record: score, level and the items that gave points, with the answer given. */
  M.report = function (ans, score, lang, outOfRange) {
    var en = lang === 'en', U = P.util, lv = M.level(score), pts = [];
    for (var i = 1; i <= M.N; i++) if (M.atRisk(i, ans)) pts.push((en ? 'answered ' : 'respondió ') + (ans[i] === 'Y' ? (en ? 'Yes' : 'Sí') : 'No') + (en ? ' to: "' : ' a: "') + M.ITEMS[i - 1].q + '"');
    var out = [(en ? 'M-CHAT-R' : 'M-CHAT-R') + (outOfRange ? (en ? ' (outside the 18 to 30 month range)' : ' (fuera del rango de edad de 18 a 30 meses)') : '') +
      (en ? ': score ' : ': puntaje de ') + score + ' (' + U.L(M.LEVELNAME[lv], lang) + ').'];
    if (pts.length) out.push((en ? 'Items that scored points: ' : 'Ítems que otorgaron puntos: ') + pts.join('; ') + '.');
    else if (M.answered(ans)) out.push(en ? 'No item scored points.' : 'Ningún ítem otorgó puntos.');
    out.push(U.L(M.TEXT[lv], lang));
    return out.join(' ');
  };
  M.TEXT = {
    low: { es: 'Bajo riesgo (0 a 2). Si el niño es menor de 24 meses, repetir el M-CHAT-R a los 24 meses. No se requiere otra medida a menos que la vigilancia del desarrollo indique riesgo de TEA.',
           en: 'Low risk (0 to 2). If the child is younger than 24 months, repeat the M-CHAT-R at 24 months. No other action is needed unless developmental surveillance suggests ASD risk.' },
    mid: { es: 'Riesgo medio (3 a 7). Aplicar la entrevista de seguimiento (M-CHAT-R/F). Si la puntuación se mantiene en 2 o más, el resultado es positivo: remitir a evaluación diagnóstica y a atención temprana. Si es 0 o 1, resultado negativo: control de rutina.',
           en: 'Medium risk (3 to 7). Administer the follow-up interview (M-CHAT-R/F). If the score stays at 2 or more, the result is positive: refer for diagnostic evaluation and early intervention. If 0 or 1, negative: routine care.' },
    high: { es: 'Alto riesgo (8 a 20). Se puede omitir la entrevista de seguimiento: remitir de inmediato para evaluación diagnóstica y atención temprana.',
            en: 'High risk (8 to 20). The follow-up interview may be skipped: refer immediately for diagnostic evaluation and early intervention.' }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = P;
})(typeof window !== 'undefined' ? window : globalThis);
