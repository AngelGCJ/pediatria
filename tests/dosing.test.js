// Compares the JS dosing engine with the values cached in the original workbook (weight in fixture).
const fs = require('fs'), path = require('path');
require('../js/util.js'); require('../js/data/dosing.js'); const P = require('../js/dosing.js');
const files = fs.readdirSync(path.join(__dirname, 'fixtures')).filter(f => /^dosing_.*\.json$/.test(f));
const nums = s => (s.match(/\d+(?:\.\d+)?/g) || []).map(Number);
const close = (a, b) => a.length === b.length && a.every((x, i) => Math.abs(x - b[i]) <= 0.006 + 1e-9);
// Known, intentional deviation: the sheet prints the UNcapped naproxen volume (> 11.5 cc) in its text.
const knownNaproxen = (c, m) => /Naproxeno/.test(c.text) && m && /Naproxeno/.test(m.text) && Number(nums(m.text)[3]) === 11.5;
let total = 0;
files.forEach(f => {
 const fx = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', f), 'utf8'));
const secs = P.dosing.sections(fx.weight, { bottle: { b_ivermectina: 6 } }, 'es');   // the sheet divides by 6 mL
const mine = [];
secs.forEach(s => { (s.rows || []).forEach(r => r.text && mine.push({ sec: s.id, label: r.label, text: r.text }));
  (s.fixed || []).forEach(r => mine.push({ sec: s.id, label: r.label, text: r.text })); });
let bad = 0;
fx.rows.forEach(c => { c.text = c.text.replace('Metronidazol Suspensión Oral 5 g / 100 mL', 'Metronidazol 250 mg / 5 mL, Suspensión oral');
  const hit = mine.find(m => close(nums(m.text), nums(c.text))) || mine.find(m => knownNaproxen(c, m) && m.label === c.label);
  if (!hit) { bad++; console.log('NO MATCH row', c.row, '\n  sheet:', c.text, '\n  nearest:', (mine.find(m => m.label.slice(0, 20) === c.label.slice(0, 20)) || {}).text); }
});
console.log(`${fx.rows.length - bad}/${fx.rows.length} cached texts reproduced (weight ${fx.weight} kg)`);
total += bad;

});
process.exit(total ? 1 : 0);
