// Maakt de Engelse bron: elke tekst die een speler ziet wordt vervangen door de vertaling uit en.json.
// Code, id's en opmaak blijven onaangeroerd. Onvertaalde teksten komen in i18n/missing.json.
const fs = require('fs'), path = require('path'), S = require('./seg.js');
const EN = require('./en.json'), W = require('./words.json');
const dir = path.join(__dirname, '..', 'src'), out = path.join(__dirname, 'out');
fs.mkdirSync(out, { recursive: true });
const files = ['01_data.js', '02_core.js', '03_logic.js', '04_render.js', '04b_sprites.js', '05_ui.js', '06_main.js'];
const missing = new Set(); let done = 0;
function lookup(key, whole) { if (S.lowerId(key)) return whole ? W.whole[key] : W.part[key]; return EN[key]; }
// vertaalt de teksten in één aaneengesloten stuk (met plaatshouders); geeft het nieuwe stuk terug
function trJoined(j, quote) {
  const segs = S.segments(j); let res = j;
  for (let n = segs.length - 1; n >= 0; n--) {
    const sg = segs[n], text = j.slice(sg.a, sg.b), { key, map } = S.keyOf(text);
    if (!S.isText(key)) continue;
    let tr = lookup(key, sg.a === 0 && sg.b === j.length);
    if (tr === undefined) { if (!S.lowerId(key)) missing.add(key); continue; }
    let a = sg.a;
    if (tr === '∅') tr = '';
    if (tr[0] === '⌫') { tr = tr.slice(1); while (a > 0 && /\s/.test(res[a - 1])) a--; }
    if (quote === '`') tr = tr.replace(/`/g, '\\`').replace(/\$\{/g, '\\${'); else if (quote) tr = tr.split(quote).join('\\' + quote);
    tr = tr.replace(/\{(\d+)\}/g, (m, d) => map[+d] === undefined ? m : S.P0 + map[+d] + S.P1);
    res = res.slice(0, a) + tr + res.slice(sg.b); done++;
  }
  return res;
}
for (const f of files) {
  const src = fs.readFileSync(path.join(dir, f), 'utf8'), lits = S.literals(src);
  const emit = (a, b) => { let o = '', cur = a; for (const L of lits) { if (L.start < cur || L.end > b) continue; o += src.slice(cur, L.start) + trLit(L); cur = L.end; } return o + src.slice(cur, b); };
  function trLit(L) {
    const j = S.joined(src, L), q = src[L.start], t = trJoined(j, q);
    if (L.kind === 's') return t === j ? src.slice(L.start, L.end) : q + t + q;
    return '`' + t.replace(/\u0001(\d+)\u0002/g, (m, d) => '${' + emit(L.exprs[+d][0], L.exprs[+d][1]) + '}') + '`';
  }
  fs.writeFileSync(path.join(out, f), emit(0, src.length));
}
const body = fs.readFileSync(path.join(dir, 'body.html'), 'utf8');
fs.writeFileSync(path.join(out, 'body.html'), trJoined(body, null));
fs.writeFileSync(path.join(__dirname, 'missing.json'), JSON.stringify([...missing], null, 1));
console.log('vertaald', done, 'tekststukken; onvertaald', missing.size);
