// Every UI key used in app.js / index.html must exist in i18n.js
const fs = require('fs'), path = require('path');
require('../js/i18n.js');
const keys = new Set(globalThis.Pedi.i18n.keys());
const root = path.join(__dirname, '..');
const src = fs.readFileSync(path.join(root, 'js/app.js'), 'utf8') + fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const used = new Set();
for (const m of src.matchAll(/\bt\('([a-zA-Z0-9_.]+)'\)/g)) used.add(m[1]);
for (const m of src.matchAll(/data-i18n(?:-ph)?="([a-zA-Z0-9_.]+)"/g)) used.add(m[1]);
for (const m of src.matchAll(/t\('(tpl|snip)\.'\s*\+/g)) {}
['asiste','enf','antecedentes','examen','alimBase','alimLt6','alim6a24','alimGt24'].forEach(k => used.add('tpl.' + k));
['foods','adolescent'].forEach(k => used.add('snip.' + k));
['empty.title','empty.body','theme.auto','theme.light','theme.dark','cat.C','cat.E','cat.I','cat.V','ead.itemsPrev','ead.itemsNext','bp.sex','bp.age','bp.height','hr.title','rr.title'].forEach(k => used.add(k));
const missing = [...used].filter(k => !keys.has(k));
for (const [k, v] of Object.entries(globalThis.Pedi.i18n.strings)) if (!v[1] && k !== 'ead.itemsNote') missing.push('EMPTY EN ' + k);
if (missing.length) { console.error('Missing:', missing); process.exit(1); }
console.log('i18n OK:', used.size, 'keys used');
