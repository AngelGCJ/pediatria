// End-to-end check: the sample patient of the workbook must produce the same clinical note as cell F22.
const fs = require('fs'), path = require('path');
const P = require('../js/util.js');
['lms', 'bp', 'vitals-ref', 'ead', 'content'].forEach(f => require('../js/data/' + f + '.js'));
['anthro', 'vitals', 'ead', 'notes', 'record'].forEach(f => require('../js/' + f + '.js'));
const fx = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/sample_note.json'), 'utf8'));
const st = Object.assign(P.record.emptyState(), fx.state);
const r = P.record.compute(st, 'es', P.notes.defaults('es'), P.util.toDay(fx.today));
const norm = s => s.split('\n\n').map(x => x.trim()).join('\n\n');
let ok = true;
if (norm(r.note) !== norm(fx.note)) {
  ok = false; console.log('NOTE DIFFERS');
  const a = norm(r.note).split('\n\n'), b = norm(fx.note).split('\n\n');
  for (let i = 0; i < Math.max(a.length, b.length); i++) if (a[i] !== b[i]) console.log(`-- paragraph ${i}\napp  : ${a[i]}\nsheet: ${b[i]}`);
}
const bp = r.vitals.bp;
const checks = { 'PA text': [bp.text, fx.bpText], 'HR range': [r.vitals.hr.range + ' lpm', fx.hrRange], 'RR range': [r.vitals.rr.range + ' rpm', fx.rrRange] };
Object.keys(checks).forEach(k => { if (checks[k][0] !== checks[k][1]) { ok = false; console.log(k, checks[k]); } });
console.log(ok ? 'sample note reproduced exactly' : 'FAILED'); process.exit(ok ? 0 : 1);
