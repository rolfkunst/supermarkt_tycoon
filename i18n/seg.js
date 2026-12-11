// Gedeelde hulpfuncties: vind in een stuk broncode de teksten die een speler te zien krijgt.
const acorn = require('acorn');       // eenmalig: npm install
const TR_ATTR = new Set(['data-tip', 'title', 'placeholder', 'aria-label', 'alt']);
const P0 = '\u0001', P1 = '\u0002';
// tekststukken in een (html-achtige) string: gewone tekst tussen tags, plus de waarde van uitleg-attributen
function segments(s) {
  const out = [], n = s.length; let i = 0, state = 'T', t0 = 0;
  const gt = s.indexOf('>'), lt = s.indexOf('<');
  if (gt >= 0 && (lt < 0 || gt < lt) && /["'=]/.test(s.slice(0, gt))) state = 'G';
  const flush = (a, b) => { if (b > a) out.push([a, b]); };
  while (i < n) {
    const ch = s[i];
    if (state === 'T') {
      if (ch === '<' && /[a-zA-Z\/!]/.test(s[i + 1] || '')) { flush(t0, i); state = 'G'; }
      i++;
    } else {
      if (ch === '>') { state = 'T'; i++; t0 = i; continue; }
      if (ch === '"' || ch === "'") {
        const m = /([a-zA-Z-]+)\s*=\s*$/.exec(s.slice(Math.max(0, i - 40), i)); let j = i + 1;
        while (j < n && s[j] !== ch) j++;
        if (m && TR_ATTR.has(m[1].toLowerCase())) flush(i + 1, j);
        i = j + 1; continue;
      }
      i++;
    }
  }
  if (state === 'T') flush(t0, n);
  const res = [];
  for (const [a0, b0] of out) {
    let a = a0, b = b0;
    while (a < b && !/[A-Za-zÀ-ÿ0-9\u0001]/.test(s[a])) a++;          // emoji, spaties en leestekens vooraan laten staan
    while (b > a && /\s/.test(s[b - 1])) b--;
    if (b > a) res.push({ a, b });
  }
  return res;
}
// sleutel voor het woordenboek: plaatshouders genummerd in volgorde van voorkomen
function keyOf(text) { let k = 0; const map = []; const key = text.replace(/\u0001(\d+)\u0002/g, (m, d) => { map.push(+d); return '{' + (k++) + '}'; }); return { key, map }; }
const CODEISH = [/^\d*\s*\d*(px|em|%)\b/, /^rgba?\(/, /^#[0-9a-fA-F]{3,8}$/, /^[MmLlHhVvCcQqAaZzTtSs0-9 .,\-]+$/, /^[a-z]+:[a-z0-9]/, /sans-serif|monospace/, /^(data|image)[:/]/, /^[\d.,\s%+\-*/{}()]+$/, /^https?:/, /^nl-NL$/];
function isText(key) {
  if (!/[A-Za-zÀ-ÿ]{2,}/.test(key.replace(/\{\d+\}/g, ''))) return false;
  if (CODEISH.some(r => r.test(key))) return false;
  return true;
}
const lowerId = key => /^[a-z0-9_.:#,()\-\/]+$/.test(key);       // één woord in kleine letters: meestal een code, soms tekst
function literals(src) {
  const ast = acorn.parse(src, { ecmaVersion: 'latest', sourceType: 'script' }), list = [];
  (function walk(node, parent) {
    if (!node || typeof node.type !== 'string') return;
    if (node.type === 'Literal' && typeof node.value === 'string') { if (!(parent && parent.type === 'Property' && parent.key === node && !parent.computed)) list.push({ kind: 's', start: node.start, end: node.end }); }
    else if (node.type === 'TemplateLiteral') list.push({ kind: 't', start: node.start, end: node.end, quasis: node.quasis.map(q => [q.start, q.end]), exprs: node.expressions.map(e => [e.start, e.end]) });
    for (const k in node) { const v = node[k]; if (k === 'type' || k === 'start' || k === 'end') continue; if (Array.isArray(v)) v.forEach(c => walk(c, node)); else if (v && typeof v.type === 'string') walk(v, node); }
  })(ast, null);
  return list.sort((a, b) => a.start - b.start);
}
// de tekst van een literal met plaatshouders voor de ${...}-stukken
function joined(src, lit) {
  if (lit.kind === 's') return src.slice(lit.start + 1, lit.end - 1);
  let s = ''; lit.quasis.forEach((q, i) => { s += src.slice(q[0], q[1]); if (i < lit.exprs.length) s += P0 + i + P1; }); return s;
}
module.exports = { segments, keyOf, isText, lowerId, literals, joined, P0, P1 };
