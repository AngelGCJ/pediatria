// Compares js/anthro.js with the workbook recalculated by LibreOffice for several patients.
const fs = require('fs'), path = require('path');
const P = require('../js/util.js'); require('../js/data/lms.js'); require('../js/anthro.js');
const cases = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/anthro_cases.json'), 'utf8'));
const U = P.util, A = P.anthro;
let bad = 0, checks = 0;
const fail = (i, k, what, a, b) => { bad++; console.log(`case ${i} ${k} ${what}: app=${JSON.stringify(a)} sheet=${JSON.stringify(b)}`); };
cases.forEach((c, i) => {
  const res = A.compute({ dob: U.toDay(c.dob), date: U.toDay(c.date), sex: c.sex, weight: c.weight, height: c.height, position: c.position, hc: c.hc, muac: c.muac });
  const age = `${res.ageParts.y} años, ${res.ageParts.m} meses y ${res.ageParts.d} días`;
  checks++; if (age !== c.age) fail(i, '-', 'age', age, c.age);
  checks++; if (Math.abs(res.adjHeight - Number(c.adjHeight)) > 1e-9) fail(i, '-', 'adjHeight', res.adjHeight, c.adjHeight);
  checks++; if (Math.abs(res.bmi - Number(c.bmi)) > 1e-9) fail(i, '-', 'bmi', res.bmi, c.bmi);
  Object.keys(c.expected).forEach(k => {
    const [z, pct, dx, , range, obs] = c.expected[k], o = res.indicators[k];
    checks++;
    if (z === null || z === undefined) {                       // sheet shows a message instead of a value
      if (o.ok) fail(i, k, 'should not compute', o.z, z);
      else if (A.MSG && U.L(o.msg, 'es') !== dx) fail(i, k, 'message', U.L(o.msg, 'es'), dx);
      return;
    }
    if (!o.ok) { fail(i, k, 'not computed', U.L(o.msg, 'es'), z); return; }
    if (Math.abs(o.z - z) > 0.0101) fail(i, k, 'z', o.z, z);
    if (Math.abs(o.pct - pct) > 0.06) fail(i, k, 'pct', o.pct, pct);
    if (U.L(o.dx, 'es') !== dx) fail(i, k, 'dx', U.L(o.dx, 'es'), dx);
    if (range && o.range !== range) fail(i, k, 'range', o.range, range);
  });
});
console.log(`${checks - bad}/${checks} checks passed (${cases.length} patients)`); process.exit(bad ? 1 : 0);
