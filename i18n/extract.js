const fs = require('fs'), path = require('path'), S = require('./seg.js');
const dir = path.join(__dirname, '..', 'src'), files = ['01_data.js', '02_core.js', '03_logic.js', '04_render.js', '04b_sprites.js', '05_ui.js', '06_main.js'];
const seen = new Map(), low = new Map();
const add = (key, where) => { const m = S.lowerId(key) ? low : seen; if (!m.has(key)) m.set(key, { n: 0, where }); m.get(key).n++; };
for (const f of files) {
  const src = fs.readFileSync(path.join(dir, f), 'utf8');
  for (const lit of S.literals(src)) { const j = S.joined(src, lit); for (const sg of S.segments(j)) { const { key } = S.keyOf(j.slice(sg.a, sg.b)); if (S.isText(key)) add(key, f.slice(0, 3)); } }
}
const body = fs.readFileSync(path.join(dir, 'body.html'), 'utf8');
for (const sg of S.segments(body)) { const key = body.slice(sg.a, sg.b); if (S.isText(key)) add(key, 'bod'); }
const arr = [...seen.keys()], lowArr = [...low.keys()];
fs.writeFileSync(path.join(__dirname, 'strings.json'), JSON.stringify(arr, null, 0));
fs.writeFileSync(path.join(__dirname, 'lower.json'), JSON.stringify(lowArr, null, 0));
const per = {}; for (const [k, v] of seen) per[v.where] = (per[v.where] || 0) + 1;
console.log('teksten', arr.length, 'tekens', arr.join('').length, JSON.stringify(per), '| kleine-letter-woorden', lowArr.length);
