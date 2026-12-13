
/* ============================ 4. RENDERING ============================ */
const cv = document.getElementById('cv'), ctx = cv.getContext('2d');
const cam = { x: 0, y: 0, ts: 40, user: false };
let dpr = 1, VW = 800, VH = 600, bg = null, bgKey = '', bgSc = 40, animT = 0;
const BGX = -7, BGY = -3;
const EMOJI_FONT = '"Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif';
const X = wx => cam.x + wx * cam.ts, Y = wy => cam.y + wy * cam.ts;

function resizeCanvas() {
  const r = document.getElementById('stage').getBoundingClientRect();
  dpr = Math.min(2, window.devicePixelRatio || 1);
  VW = Math.max(240, Math.floor(r.width)); VH = Math.max(240, Math.floor(r.height));
  cv.width = Math.round(VW * dpr); cv.height = Math.round(VH * dpr);
  cv.style.width = VW + 'px'; cv.style.height = VH + 'px';
  if (!cam.user) fitCam();
}
const compactUI = () => window.matchMedia('(max-width:820px),(max-height:560px)').matches;
function fitCam() {
  const cp = compactUI(), w = gw() + (cp ? 0.9 : 2.6), h = gh() + (cp ? 3.3 : 5.45) + PARK_D;      // op een telefoon zo min mogelijk rand; de parkeerplaats hoort in beeld
  cam.ts = clamp(Math.min(VW / w, VH / h), 12, 72);
  cam.x = (VW - gw() * cam.ts) / 2;
  cam.y = cp ? (VH - (gh() + 2.5 + PARK_D) * cam.ts) / 2 + 0.75 * cam.ts : (VH - (gh() + 4.4 + PARK_D) * cam.ts) / 2 + 1.05 * cam.ts;
  cam.user = false;
}
function rr(c, x, y, w, h, r) {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
const shadeCache = new Map();
function shade(hex, f) {
  const key = hex + f; let v = shadeCache.get(key);
  if (v) return v;
  const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  if (f < 0) { r *= 1 + f; g *= 1 + f; b *= 1 + f; } else { r += (255 - r) * f; g += (255 - g) * f; b += (255 - b) * f; }
  v = 'rgb(' + (r | 0) + ',' + (g | 0) + ',' + (b | 0) + ')'; shadeCache.set(key, v);
  return v;
}
function seeded(i) { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }

/* ---------- statische achtergrond (vloer, muren) in een aparte laag ---------- */
function ensureBg() {
  const style = S.upgrades.reno2 ? 2 : S.upgrades.reno1 ? 1 : 0;
  const sc = Math.round(Math.min(cam.ts * dpr, 56));
  const se = season();
  const key = gw() + '|' + gh() + '|' + style + '|' + sc + '|' + S.expansion + '|' + doorX() + '|' + se;
  const stg = S.expansion, tent = stg === 0;
  const band = tent ? '#d94a3d' : stg === 1 ? '#3f9d6b' : stg === 2 ? '#2f8f9d' : stg === 3 ? '#e8843f' : '#e8573f';
  if (key === bgKey && bg) return;
  bgKey = key; bgSc = sc;
  const w = gw(), h = gh();
  if (!bg) bg = document.createElement('canvas');
  bg.width = Math.ceil((w + 14) * sc); bg.height = Math.ceil((h + 7.2) * sc);
  const c = bg.getContext('2d');
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, bg.width, bg.height);
  const T = v => (v - BGX) * sc, U = v => (v - BGY) * sc;
  const R4 = (x, y, ww, hh, col) => { c.fillStyle = col; c.fillRect(Math.round(T(x)), Math.round(U(y)), Math.ceil(ww * sc), Math.ceil(hh * sc)); };
  // struiken en bomen naast het gebouw
  for (let i = 0; i < 26; i++) {
    const left = i % 2 === 0, bx = left ? -1.2 - seeded(i) * 4.6 : w + 1.2 + seeded(i) * 4.6, by = -1.5 + seeded(i + 50) * (h + 1.6), r = 0.35 + seeded(i + 90) * 0.5;
    c.fillStyle = 'rgba(0,0,0,.12)'; c.beginPath(); c.ellipse(T(bx + 0.1), U(by + r * 0.6), r * sc, r * 0.5 * sc, 0, 0, 6.3); c.fill();
    c.fillStyle = BUSH_COL[se][i % 4]; c.beginPath(); c.arc(T(bx), U(by), r * sc, 0, 6.3); c.fill();
    c.fillStyle = 'rgba(255,255,255,.14)'; c.beginPath(); c.arc(T(bx - r * 0.25), U(by - r * 0.25), r * 0.45 * sc, 0, 6.3); c.fill();
    if (se === 3) {        // winter: een dikke laag sneeuw op de struik
      c.fillStyle = '#f7fafd'; c.beginPath(); c.ellipse(T(bx - r * 0.06), U(by - r * 0.2), r * 0.82 * sc, r * 0.68 * sc, 0, 0, 6.3); c.fill();
      c.fillStyle = 'rgba(160,185,215,.35)'; c.beginPath(); c.ellipse(T(bx + r * 0.12), U(by + r * 0.05), r * 0.45 * sc, r * 0.3 * sc, 0, 0, 6.3); c.fill();
    } else if (se === 0 ? i % 2 === 0 : se === 1 ? i % 5 === 0 : i % 3 === 0) {        // lente: volop bloemen · zomer: hier en daar · herfst: bessen
      c.fillStyle = se === 2 ? ['#c8322b', '#8e2a4f'][i % 2] : ['#ff7aa8', '#ffd24d', '#fff'][i % 3];
      for (let k = 0; k < (se === 0 ? 6 : 4); k++) { c.beginPath(); c.arc(T(bx + (seeded(i * 7 + k) - 0.5) * r), U(by + (seeded(i * 9 + k) - 0.5) * r), 0.06 * sc, 0, 6.3); c.fill(); }
    }
  }
  // schaduw + buitenmuren
  R4(-0.1, -0.85, w + 0.75, h + 1.95, 'rgba(20,30,50,.16)');
  R4(-0.3, -1.02, w + 0.6, h + 1.32, '#a89f88');
  // achtermuur (magazijn)
  R4(0, -0.82, w, 0.82, '#dfe3e8'); R4(0, -0.82, w, 0.08, '#c6ccd4'); R4(0, -0.14, w, 0.14, '#b9c0ca');
  if (se === 3) { c.fillStyle = '#f7fafd'; for (let x = -0.3; x < w + 0.3; x += 0.42) { c.beginPath(); c.ellipse(T(x + 0.21), U(-0.96 - seeded(x * 9 + 3) * 0.04), 0.3 * sc, (0.09 + seeded(x * 5 + 1) * 0.05) * sc, 0, 0, 6.3); c.fill(); } }      // sneeuwrand op de achtergevel
  if (tent) for (let i = 0; i < w * 2; i++) R4(i / 2, -0.82, 0.5, 0.68, i % 2 ? '#f7f3ea' : '#d94a3d');      // tentdoek van de marktkraam
  for (let x = 0; x < w; x += 4) R4(x + 0.9, -0.62, 1.6, 0.36, '#cfd5dc');
  // vloer
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const k = tileKind(x, y);
    if (k === 'mag' || k === 'door') {
      R4(x, y, 1, 1, (x + y) % 2 ? '#c6cad1' : '#cdd1d7');
      c.fillStyle = 'rgba(0,0,0,.05)'; for (let i = 0; i < 3; i++) c.fillRect(T(x + seeded(x * 31 + y * 17 + i)), U(y + seeded(x * 13 + y * 29 + i)), sc * 0.05, sc * 0.05);
    } else if (k === 'floor') {
      if (tent && style === 0) {       // marktplein: klinkers
        R4(x, y, 1, 1, '#c9c2b4');
        for (let q = 0; q < 4; q++) { const ox = (q % 2) * 0.5, oy = (q >> 1) * 0.5, sd = seeded(x * 19 + y * 7 + q); c.fillStyle = ['#d6cfc0', '#cfc7b6', '#dbd4c6', '#c8c0af'][Math.floor(sd * 4)]; rr(c, T(x + ox + 0.03), U(y + oy + 0.03), 0.44 * sc, 0.44 * sc, 0.06 * sc); c.fill(); }
      }
      else if (style === 0) R4(x, y, 1, 1, stg === 1 ? ((x + y) % 2 ? '#f0e6cf' : '#e6dabd') : (x + y) % 2 ? '#f6efe0' : '#ede4d0');
      else if (style === 1) {
        for (let p = 0; p < 3; p++) {
          const sd = seeded(x * 7 + (y * 3 + p) * 13);
          R4(x, y + p / 3, 1, 1 / 3, ['#dcb685', '#d5ad7a', '#e2be90', '#cfa672'][Math.floor(sd * 4)]);
          c.fillStyle = 'rgba(110,70,30,.25)'; c.fillRect(T(x), U(y + p / 3), sc, Math.max(1, sc * 0.02));
          if (sd > 0.45) c.fillRect(T(x + sd * 0.9), U(y + p / 3), Math.max(1, sc * 0.02), sc / 3);
        }
      } else {
        R4(x, y, 1, 1, (x + y) % 2 ? '#f8f7f4' : '#e6e3dd');
        c.strokeStyle = 'rgba(150,140,125,.22)'; c.lineWidth = Math.max(1, sc * 0.02); c.beginPath();
        const a = seeded(x * 3 + y * 11), b2 = seeded(x * 17 + y * 5);
        c.moveTo(T(x + a), U(y)); c.lineTo(T(x + b2), U(y + 1)); c.stroke();
        c.fillStyle = '#c9b27f'; c.beginPath(); c.arc(T(x), U(y), sc * 0.05, 0, 6.3); c.fill();
      }
    }
  }
  if (style !== 1 && !tent) { c.fillStyle = 'rgba(120,100,70,.10)'; for (let x = 0; x <= w; x++) c.fillRect(Math.round(T(x)), U(WALL_ROW + 1), 1, (h - WALL_ROW - 1) * sc); for (let y = WALL_ROW + 1; y <= h; y++) c.fillRect(T(0), Math.round(U(y)), w * sc, 1); }
  // laadperron
  const d = dockTile();
  R4(d.x, d.y, 1, 1, '#b9bec6');
  c.save(); c.beginPath(); c.rect(T(d.x), U(d.y), sc, sc); c.clip(); c.strokeStyle = '#f2c230'; c.lineWidth = sc * 0.09;
  for (let i = -2; i < 4; i++) { c.beginPath(); c.moveTo(T(d.x + i * 0.4), U(d.y + 1)); c.lineTo(T(d.x + i * 0.4 + 1), U(d.y)); c.stroke(); }
  c.restore();
  R4(d.x + 0.12, d.y + 0.12, 0.76, 0.76, '#c9cdd3');
  R4(w, d.y - 0.45, 0.3, 1.9, '#6f7a8a'); for (let i = 0; i < 6; i++) R4(w + 0.03, d.y - 0.4 + i * 0.31, 0.24, 0.04, '#59626f');
  // tussenmuur met deur
  for (let x = 0; x < w; x++) {
    if (tileKind(x, WALL_ROW) === 'wall') { R4(x, WALL_ROW, 1, 0.42, '#c2b9a2'); R4(x, WALL_ROW + 0.42, 1, 0.58, '#f3ead7'); R4(x, WALL_ROW + 0.8, 1, 0.08, tent ? '#d94a3d' : '#35a7a0'); R4(x, WALL_ROW + 0.92, 1, 0.08, '#d8ceb8'); }
    else { R4(x, WALL_ROW, 1, 0.07, '#f2c230'); R4(x, WALL_ROW + 0.93, 1, 0.07, '#f2c230'); }
  }
  R4(doorX() - 0.1, WALL_ROW, 0.1, 1, '#8c8371'); R4(doorX() + 2, WALL_ROW, 0.1, 1, '#8c8371');
  c.fillStyle = '#6b7a8c'; c.font = '600 ' + Math.round(sc * 0.22) + 'px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
  if (sc >= 24) { const mx = doorX() + 4 <= w - 1.3 ? doorX() + 4 : doorX() - 2.1; if (mx >= 1.2) c.fillText(tent ? 'OPSLAG' : 'MAGAZIJN', T(mx), U(WALL_ROW + 0.6)); if (!tent) c.fillText('LAADPERRON', T(w - 2.2), U(-0.42)); }
  // voorgevel
  R4(-0.3, h, w + 0.6, 0.3, '#a89f88');
  R4(-0.3, h + 0.3, w + 0.6, 0.52, band); R4(-0.3, h + 0.3, w + 0.6, 0.07, 'rgba(255,255,255,.28)'); R4(-0.3, h + 0.76, w + 0.6, 0.06, 'rgba(0,0,0,.22)');
  if (tent) {                          // gestreepte luifel met schulprand
    const nS = Math.round((w + 0.6) * 2);
    for (let i = 0; i < nS; i++) { const x0 = -0.3 + i * (w + 0.6) / nS; R4(x0, h + 0.3, (w + 0.6) / nS, 0.46, i % 2 ? '#f7f3ea' : '#d94a3d'); c.fillStyle = i % 2 ? '#f7f3ea' : '#d94a3d'; c.beginPath(); c.arc(T(x0 + (w + 0.6) / nS / 2), U(h + 0.76), (w + 0.6) / nS / 2 * sc, 0, Math.PI); c.fill(); }
  }
  for (let x = 0; x < w; x++) {
    if (tent || x >= ENT_X - 1 && x <= ENT_X + 8) continue;
    R4(x + 0.12, h + 0.42, 0.76, 0.3, '#bfe8f7'); R4(x + 0.12, h + 0.42, 0.76, 0.06, '#e8f8ff');
  }
  // ingang
  R4(ENT_X, h, 2, 0.82, '#566074'); R4(ENT_X + 0.08, h + 0.05, 1.84, 0.72, '#3f4759');
  R4(ENT_X - 0.1, h, 0.1, 0.82, '#f4f4f4'); R4(ENT_X + 2, h, 0.1, 0.82, '#f4f4f4'); R4(ENT_X + 0.97, h, 0.06, 0.82, '#737d90');
  c.fillStyle = '#7d8794'; rr(c, T(ENT_X + 0.1), U(h - 0.62), 1.8 * sc, 0.56 * sc, 0.08 * sc); c.fill();
  c.fillStyle = '#939dab'; for (let i = 0; i < 8; i++) c.fillRect(T(ENT_X + 0.2 + i * 0.21), U(h - 0.54), 0.1 * sc, 0.4 * sc);
  c.fillStyle = 'rgba(255,255,255,.85)'; c.font = '700 ' + Math.round(sc * 0.3) + 'px sans-serif';
  c.fillText('▲', T(ENT_X + 0.5), U(h + 0.42)); c.fillText('▼', T(ENT_X + 1.5), U(h + 0.42));
  // naambord: de naam van het huidige winkelformaat, passend gemaakt op de beschikbare breedte
  const label = EXPANSIONS[stg].name.toUpperCase(), avail = (w + 0.1 - (ENT_X + 2.35)) * sc;
  let fs = Math.round(sc * 0.36); c.font = '800 ' + fs + 'px "Segoe UI",sans-serif';
  const tw0 = c.measureText(label).width; if (tw0 > avail - sc * 0.5) { fs = Math.max(8, Math.floor(fs * (avail - sc * 0.5) / tw0)); c.font = '800 ' + fs + 'px "Segoe UI",sans-serif'; }
  const twl = c.measureText(label).width, lx = T(ENT_X + 2.35);
  if (tent) { c.fillStyle = '#fffaf0'; rr(c, lx - sc * 0.12, U(h + 0.36), twl + sc * 0.5, sc * 0.4, sc * 0.1); c.fill(); }
  c.fillStyle = tent ? '#b8342a' : '#fff'; c.textAlign = 'left';
  c.fillText(label, lx + sc * 0.12, U(h + 0.57));
}

/* ---------- objecten ---------- */
const SHELF_STYLE = {
  schap: { top: '#f4efe6', front: '#8a93a6', edge: '#737c92', slot: '#ddd6c8' },
  drank: { top: '#eaf1fb', front: '#4f78b8', edge: '#3d5f96', slot: '#cfdcf0' },
  kraam: { top: '#c58a4b', front: '#8f5f2f', edge: '#7a4f25', slot: '#ecd7ae' },
  brood: { top: '#d7a565', front: '#9b6a34', edge: '#84572a', slot: '#f3e0b8' },
  koel:  { top: '#eef8fc', front: '#f5f8fb', edge: '#86b6cf', slot: '#cfeaf5' },
  vries: { top: '#d5ecf9', front: '#e6f0f8', edge: '#6fa6cf', slot: '#b6daf0' }
};
function drawSlot(c, s, f, st, sx, sy, sw, sh, ts, opt, spr, cap, lv) {
  if (!spr) { c.fillStyle = st.slot; rr(c, sx, sy, sw, sh, ts * 0.05); c.fill(); }
  c.textAlign = 'center'; c.textBaseline = 'middle';
  if (!s.pid) { c.fillStyle = 'rgba(0,0,0,.2)'; c.font = 'bold ' + Math.round(ts * 0.3) + 'px sans-serif'; c.fillText('+', sx + sw / 2, sy + sh / 2); return; }
  const p = PROD[s.pid], q = opt.icon ? cap * 0.8 : bq(s.b), frac = clamp(q / cap, 0, 1);
  const img = spr ? itemSprite(p) : null;
  const cell = ts * (img ? 0.235 : 0.21) * (lv ? 0.76 : 1), cols = Math.max(1, Math.floor(sw / cell)), rows = Math.max(1, Math.floor(sh / cell)), fill = Math.ceil(frac * cols * rows);
  const cw = sw / cols, ch = sh / rows;
  c.fillStyle = p.color;
  for (let i = 0; i < fill; i++) {
    const cx = sx + (i % cols + 0.5) * cw, cy = sy + ((i / cols | 0) + 0.5) * ch;
    if (img) { const d = Math.min(cw, ch) * 1.12; sprBlit(c, img, cx - d / 2, cy - d / 2, d, d); }
    else if (f.disp === 'kraam') { c.beginPath(); c.arc(cx, cy, Math.min(cw, ch) * 0.4, 0, 6.3); c.fill(); }
    else if (f.disp === 'brood') { c.beginPath(); c.ellipse(cx, cy, cw * 0.43, ch * 0.3, 0, 0, 6.3); c.fill(); }
    else c.fillRect(cx - cw * 0.38, cy - ch * 0.38, cw * 0.76, ch * 0.76);
  }
  if (q <= 0) { c.fillStyle = 'rgba(235,70,60,' + (0.2 + 0.12 * Math.sin(animT * 5)) + ')'; rr(c, sx, sy, sw, sh, ts * 0.05); c.fill(); }
  if (ts >= 24 && !(img && q > 0)) {      // met sprites alleen nog een vaag plaatje als het vak leeg is
    const fs = Math.round(Math.min(sw, sh, ts * 0.5) * (img ? 0.8 : 0.72));
    c.globalAlpha *= q > 0 ? 1 : 0.5;
    if (!img) { c.fillStyle = 'rgba(255,255,255,.78)'; c.beginPath(); c.arc(sx + sw / 2, sy + sh / 2, fs * 0.64, 0, 6.3); c.fill(); }
    if (img) sprBlit(c, img, sx + sw / 2 - fs * 0.62, sy + sh / 2 - fs * 0.62, fs * 1.24, fs * 1.24);
    else { c.fillStyle = '#000'; c.font = fs + 'px ' + EMOJI_FONT; c.fillText(p.icon, sx + sw / 2, sy + sh / 2 + fs * 0.06); }
    c.globalAlpha /= q > 0 ? 1 : 0.5;
  }
}
function drawShelf(c, o, f, x, y, w, h, ts, opt) {
  const st = SHELF_STYLE[f.disp], m = ts * 0.07, lift = ts * 0.26;
  const spr = sprOn() ? shelfSprite(f.disp, w / ts, h / ts, o.slots.length) : null;
  if (spr) sprBlit(c, spr, x, y - ts * SPR_TOP / 64, w, h + ts * (SPR_TOP + SPR_BOT) / 64);
  else {
  c.fillStyle = 'rgba(30,30,60,.17)'; rr(c, x + m * 0.3, y + h - lift * 0.6, w - m * 0.6, lift * 0.8, ts * 0.08); c.fill();
  c.fillStyle = st.front; rr(c, x + m, y + h - m - lift - ts * 0.05, w - 2 * m, lift + ts * 0.05, ts * 0.06); c.fill();
  if (f.disp === 'koel' || f.disp === 'vries') { c.fillStyle = f.disp === 'koel' ? '#4fb3e8' : '#3a8ed6'; c.fillRect(x + m, y + h - m - lift * 0.5, w - 2 * m, lift * 0.18); }
  else if (f.disp === 'schap') { c.fillStyle = '#fff'; c.fillRect(x + m + ts * 0.06, y + h - m - lift * 0.68, w - 2 * m - ts * 0.12, lift * 0.22); c.fillStyle = '#e8573f'; c.fillRect(x + m + ts * 0.1, y + h - m - lift * 0.62, ts * 0.14, lift * 0.1); }
  else { c.fillStyle = 'rgba(0,0,0,.14)'; for (let i = 1; i < 4; i++) c.fillRect(x + m + (w - 2 * m) * i / 4, y + h - m - lift, Math.max(1, ts * 0.025), lift); }
  }
  const tx = x + m, ty = y + m - lift, tw = w - 2 * m, th = h - 2 * m;
  if (!spr) { c.fillStyle = st.top; rr(c, tx, ty, tw, th, ts * 0.08); c.fill(); c.lineWidth = Math.max(1, ts * 0.035); c.strokeStyle = st.edge; c.stroke(); }
  const n = o.slots.length, horiz = tw >= th, pad = ts * 0.07;
  for (let i = 0; i < n; i++) {
    let sx, sy, sw, sh;
    if (n === 4 && Math.abs(tw - th) < 1) { sw = (tw - pad * 3) / 2; sh = (th - pad * 3) / 2; sx = tx + pad + (i % 2) * (sw + pad); sy = ty + pad + (i >> 1) * (sh + pad); }      // 2 × 2 kratten
    else if (horiz) { sw = (tw - pad * (n + 1)) / n; sh = th - 2 * pad; sx = tx + pad + i * (sw + pad); sy = ty + pad; }
    else { sh = (th - pad * (n + 1)) / n; sw = tw - 2 * pad; sx = tx + pad; sy = ty + pad + i * (sh + pad); }
    drawSlot(c, o.slots[i], f, st, sx, sy, sw, sh, ts, opt, !!spr, capOf(o), o.lv | 0);
  }
  if (o.spot) {        // spotje: lichtkegel op het schap
    const cx = x + w / 2, cy = ty + th / 2, g = c.createRadialGradient(cx, cy, ts * 0.05, cx, cy, ts * 0.8);
    g.addColorStop(0, 'rgba(255,244,190,.55)'); g.addColorStop(1, 'rgba(255,244,190,0)'); c.fillStyle = g; c.beginPath(); c.arc(cx, cy, ts * 0.8, 0, 6.3); c.fill();
    c.fillStyle = '#2f3545'; rr(c, cx - ts * 0.1, ty - ts * 0.22, ts * 0.2, ts * 0.12, ts * 0.03); c.fill(); c.fillStyle = '#ffe9a3'; c.fillRect(cx - ts * 0.07, ty - ts * 0.12, ts * 0.14, ts * 0.035);
  }
  for (let i = 0; i < (o.lv | 0); i++) {      // gouden sterretjes: zo vaak is dit schap uitgebreid
    const gx = x + m + ts * (0.13 + i * 0.17), gy = y + h - m - lift * 0.3;
    c.fillStyle = '#ffd84d'; c.strokeStyle = '#a8791a'; c.lineWidth = Math.max(1, ts * 0.02); c.beginPath();
    for (let k = 0; k < 10; k++) { const r = ts * (k % 2 ? 0.035 : 0.075), an = -Math.PI / 2 + k * Math.PI / 5; c.lineTo(gx + Math.cos(an) * r, gy + Math.sin(an) * r); }
    c.closePath(); c.fill(); c.stroke();
  }
  if (f.disp === 'kraam' && n > 1) {      // gestreepte luifel
    const ah = ts * 0.2, nS = Math.max(4, Math.round(tw / (ts * 0.22)));
    for (let i = 0; i < nS; i++) { c.fillStyle = i % 2 ? '#fff' : '#43a85c'; c.fillRect(tx + tw * i / nS, ty - ah * 0.7, tw / nS + 0.5, ah); }
    c.fillStyle = 'rgba(0,0,0,.12)'; c.fillRect(tx, ty + ah * 0.3, tw, ts * 0.03);
  }
  if (f.disp === 'koel' || f.disp === 'vries') {   // glasreflectie
    c.save(); rr(c, tx, ty, tw, th, ts * 0.08); c.clip();
    c.fillStyle = 'rgba(255,255,255,.22)'; c.beginPath(); c.moveTo(tx + tw * 0.1, ty); c.lineTo(tx + tw * 0.45, ty); c.lineTo(tx + tw * 0.05, ty + th); c.lineTo(tx - tw * 0.3, ty + th); c.fill();
    c.restore();
    c.strokeStyle = '#fff'; c.lineWidth = Math.max(1, ts * 0.05); rr(c, tx + ts * 0.02, ty + ts * 0.02, tw - ts * 0.04, th - ts * 0.04, ts * 0.07); c.stroke();
  }
  if (o.fl > 0) { c.fillStyle = 'rgba(255,255,255,' + (o.fl * 0.5) + ')'; rr(c, tx, ty, tw, th, ts * 0.08); c.fill(); }
}
function drawKassa(c, o, f, x, y, w, h, ts, opt) {
  const m = ts * 0.08, lift = ts * 0.22;
  const open = opt.icon ? true : kassaOpen(o), q = opt.icon ? null : R.kq[o.id];
  const bs = beltSeat(o);
  c.fillStyle = 'rgba(30,30,60,.17)'; rr(c, x + m * 0.3, y + h - lift * 0.6, w - m * 0.6, lift * 0.8, ts * 0.08); c.fill();
  const spS = f.self && sprOn() ? kassaSelfSprite(w / ts, h / ts, open) : null;
  if (spS) sprDraw(c, spS, x, y, w, h, ts, SPR_TOP);
  else if (f.self) {
    c.fillStyle = '#39425c'; rr(c, x + m, y + h - m - lift - ts * 0.05, w - 2 * m, lift + ts * 0.05, ts * 0.06); c.fill();
    c.fillStyle = '#55627f'; rr(c, x + m, y + m - lift, w - 2 * m, h - 2 * m, ts * 0.12); c.fill();
    c.fillStyle = open ? '#7fe9ff' : '#59657a'; rr(c, x + ts * 0.2, y + ts * 0.16 - lift, ts * 0.6, ts * 0.34, ts * 0.05); c.fill();
    c.fillStyle = '#2b3246'; rr(c, x + ts * 0.2, y + ts * 0.58 - lift, ts * 0.6, ts * 0.24, ts * 0.05); c.fill();
    c.fillStyle = open ? '#ff5a5a' : '#555'; c.fillRect(x + ts * 0.26, y + ts * 0.69 - lift, ts * 0.48, Math.max(1, ts * 0.03));
    if (open && ts >= 24) { c.fillStyle = '#12506b'; c.font = '700 ' + Math.round(ts * 0.16) + 'px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('SCAN', x + ts * 0.5, y + ts * 0.34 - lift); }
  } else {
    const spr = sprOn() ? kassaSprite(w / ts, h / ts, bs.belt.x - o.x, bs.belt.y - o.y, bs.seat.x - o.x, bs.seat.y - o.y, open) : null;
    if (spr) sprDraw(c, spr, x, y, w, h, ts, SPR_TOP);
    else {
    c.fillStyle = '#46526f'; rr(c, x + m, y + h - m - lift - ts * 0.05, w - 2 * m, lift + ts * 0.05, ts * 0.06); c.fill();
    c.fillStyle = '#e8ebf2'; rr(c, x + m, y + m - lift, w - 2 * m, h - 2 * m, ts * 0.1); c.fill();
    c.lineWidth = Math.max(1, ts * 0.035); c.strokeStyle = '#98a4bd'; c.stroke();
    }
    const bx = x + (bs.belt.x - o.x) * ts, by = y + (bs.belt.y - o.y) * ts - lift;
    const sx = x + (bs.seat.x - o.x) * ts, sy = y + (bs.seat.y - o.y) * ts - lift;
    if (!spr) {c.fillStyle = '#2a3040'; rr(c, bx + ts * 0.17, by + ts * 0.15, ts * 0.66, ts * 0.7, ts * 0.06); c.fill(); }
    const vert = bs.belt.x === bs.seat.x, mv = q && q.serving ? animT * 0.9 : 0;
    c.fillStyle = '#454d63';
    for (let k = 0; k < 4; k++) {
      const p = ((k / 4 + mv) % 1);
      if (vert) c.fillRect(bx + ts * 0.2, by + ts * 0.17 + p * ts * 0.64, ts * 0.6, Math.max(1, ts * 0.03));
      else c.fillRect(bx + ts * 0.19 + p * ts * 0.6, by + ts * 0.18, Math.max(1, ts * 0.03), ts * 0.64);
    }
    if (q && q.serving) { const cc = R.cmap.get(q.serving); if (cc) { let i = 0; for (const it of cc.cart) { if (i >= 3) break; c.fillStyle = PROD[it.pid].color; c.fillRect(bx + ts * (0.26 + i * 0.17), by + ts * (0.3 + (i % 2) * 0.2), ts * 0.14, ts * 0.14); i++; } } }
    if (!spr) {
    c.fillStyle = '#cfd5e2'; rr(c, sx + ts * 0.14, sy + ts * 0.14, ts * 0.72, ts * 0.72, ts * 0.14); c.fill();
    // kassa-apparaat
    const rx = sx + ts * 0.5 + (bs.belt.x - bs.seat.x) * ts * 0.34, ry = sy + ts * 0.5 + (bs.belt.y - bs.seat.y) * ts * 0.34;
    c.fillStyle = '#2f3750'; rr(c, rx - ts * 0.15, ry - ts * 0.13, ts * 0.3, ts * 0.26, ts * 0.04); c.fill();
    c.fillStyle = open ? '#8ff0c0' : '#6b7386'; c.fillRect(rx - ts * 0.1, ry - ts * 0.09, ts * 0.2, ts * 0.09);
    }
  }
  if (!opt.icon) {
    // statuslamp op paal
    const sx = x + (bs.seat.x - o.x + 0.84) * ts, sy = y + (bs.seat.y - o.y) * ts - lift - ts * 0.02;
    c.fillStyle = '#7b849a'; c.fillRect(sx - ts * 0.02, sy - ts * 0.38, ts * 0.04, ts * 0.42);
    c.fillStyle = open ? '#35d07f' : '#e5484d'; c.beginPath(); c.arc(sx, sy - ts * 0.42, ts * 0.09, 0, 6.3); c.fill();
    c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.arc(sx - ts * 0.03, sy - ts * 0.45, ts * 0.03, 0, 6.3); c.fill();
    if (q && q.serving) { const p = clamp(q.prog / q.need, 0, 1); c.fillStyle = 'rgba(20,25,45,.6)'; rr(c, x + ts * 0.1, y - lift - ts * 0.2, w - ts * 0.2, ts * 0.11, ts * 0.05); c.fill(); c.fillStyle = '#5be39a'; rr(c, x + ts * 0.12, y - lift - ts * 0.18, (w - ts * 0.24) * p, ts * 0.07, ts * 0.04); c.fill(); }
  }
}
function drawStore(c, o, f, x, y, w, h, ts, opt) {
  const m = ts * 0.06, lift = ts * 0.3;
  const fill = opt.icon ? 0.6 : (R.whFill ? R.whFill[f.cls] : 0);
  if (sprOn() && drawStoreSprite(c, o, f, x, y, w, h, ts, fill)) return;
  c.fillStyle = 'rgba(30,30,60,.17)'; rr(c, x + m * 0.3, y + h - lift * 0.6, w - m * 0.6, lift * 0.8, ts * 0.08); c.fill();
  const tx = x + m, ty = y + m - lift, tw = w - 2 * m, th = h - 2 * m;
  if (f.cls === 'amb') {
    c.fillStyle = '#56627c'; c.fillRect(tx, y + h - m - lift, tw, lift);
    c.fillStyle = '#f0983a'; c.fillRect(tx, y + h - m - lift * 0.62, tw, lift * 0.18);
    c.fillStyle = '#7d8aa6'; rr(c, tx, ty, tw, th, ts * 0.04); c.fill();
    c.fillStyle = '#93a0ba'; rr(c, tx + ts * 0.05, ty + ts * 0.05, tw - ts * 0.1, th - ts * 0.1, ts * 0.03); c.fill();
    const cell = ts * 0.28, cols = Math.max(1, Math.floor((tw - ts * 0.1) / cell)), rows = Math.max(1, Math.floor((th - ts * 0.1) / cell)), n = Math.ceil(fill * cols * rows);
    const cw = (tw - ts * 0.1) / cols, ch = (th - ts * 0.1) / rows;
    for (let i = 0; i < n; i++) {
      const bx = tx + ts * 0.05 + (i % cols) * cw, by = ty + ts * 0.05 + (i / cols | 0) * ch;
      c.fillStyle = (i * 7) % 3 ? '#c99a61' : '#b98850'; c.fillRect(bx + cw * 0.08, by + ch * 0.08, cw * 0.84, ch * 0.84);
      c.fillStyle = '#e9d3a6'; c.fillRect(bx + cw * 0.44, by + ch * 0.08, cw * 0.12, ch * 0.84);
    }
    c.fillStyle = '#f0983a'; for (const [px, py] of [[tx, ty], [tx + tw - ts * 0.08, ty], [tx, ty + th - ts * 0.08], [tx + tw - ts * 0.08, ty + th - ts * 0.08]]) c.fillRect(px, py, ts * 0.08, ts * 0.08);
  } else {
    const frz = f.cls === 'frz';
    c.fillStyle = frz ? '#c9dff0' : '#dbe4ec'; rr(c, tx, y + h - m - lift - ts * 0.05, tw, lift + ts * 0.05, ts * 0.05); c.fill();
    c.fillStyle = frz ? '#8fb6d6' : '#a9bccb'; rr(c, tx + tw * 0.3, y + h - m - lift * 0.92, tw * 0.4, lift * 0.9, ts * 0.03); c.fill();
    c.fillStyle = '#56657a'; c.fillRect(tx + tw * 0.62, y + h - m - lift * 0.6, ts * 0.05, lift * 0.3);
    c.fillStyle = frz ? '#dcefff' : '#f7fafc'; rr(c, tx, ty, tw, th, ts * 0.1); c.fill();
    c.lineWidth = Math.max(1, ts * 0.04); c.strokeStyle = frz ? '#7fb0da' : '#a9bccb'; c.stroke();
    // sneeuwvlok
    const cx = tx + tw / 2, cy = ty + th / 2, r = Math.min(tw, th) * 0.26;
    c.strokeStyle = frz ? '#3a8ed6' : '#6fc3ea'; c.lineWidth = Math.max(1.5, ts * 0.06); c.lineCap = 'round';
    for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3; c.beginPath(); c.moveTo(cx - Math.cos(a) * r, cy - Math.sin(a) * r); c.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); c.stroke(); }
    c.lineCap = 'butt';
    c.fillStyle = 'rgba(30,50,80,.18)'; rr(c, tx + ts * 0.12, ty + th - ts * 0.24, tw - ts * 0.24, ts * 0.1, ts * 0.05); c.fill();
    c.fillStyle = frz ? '#3a8ed6' : '#4fb3e8'; rr(c, tx + ts * 0.12, ty + th - ts * 0.24, (tw - ts * 0.24) * clamp(fill, 0, 1), ts * 0.1, ts * 0.05); c.fill();
  }
}
function drawDeco(c, o, f, x, y, w, h, ts) {
  if (sprOn() && drawDecoSprite(c, o, f, x, y, w, h, ts)) return;
  const cx = x + w / 2, cy = y + h / 2;
  if (o.type === 'plant') {
    c.fillStyle = 'rgba(30,30,60,.17)'; c.beginPath(); c.ellipse(cx, y + h * 0.82, ts * 0.3, ts * 0.12, 0, 0, 6.3); c.fill();
    c.fillStyle = '#b5623a'; c.beginPath(); c.moveTo(cx - ts * 0.2, y + h * 0.48); c.lineTo(cx + ts * 0.2, y + h * 0.48); c.lineTo(cx + ts * 0.15, y + h * 0.82); c.lineTo(cx - ts * 0.15, y + h * 0.82); c.fill();
    c.fillStyle = '#cf7a4c'; c.fillRect(cx - ts * 0.22, y + h * 0.44, ts * 0.44, ts * 0.08);
    const sway = Math.sin(animT * 1.3 + o.id) * ts * 0.012;
    const leaves = [[-0.16, 0.26, 0.17, '#3f9a4a'], [0.16, 0.24, 0.17, '#4fae55'], [0, 0.1, 0.2, '#5cc063'], [-0.08, 0.32, 0.13, '#6ccc6f'], [0.1, 0.36, 0.12, '#3f9a4a']];
    for (const l of leaves) { c.fillStyle = l[3]; c.beginPath(); c.arc(cx + l[0] * ts + sway, y + l[1] * ts, l[2] * ts, 0, 6.3); c.fill(); }
  } else if (o.type === 'bak') {
    c.fillStyle = 'rgba(30,30,60,.17)'; c.beginPath(); c.ellipse(cx, y + h * 0.8, ts * 0.26, ts * 0.1, 0, 0, 6.3); c.fill();
    c.fillStyle = '#6b7689'; rr(c, cx - ts * 0.2, y + h * 0.3, ts * 0.4, ts * 0.5, ts * 0.06); c.fill();
    c.fillStyle = '#58637a'; c.fillRect(cx - ts * 0.2, y + h * 0.55, ts * 0.4, ts * 0.04);
    c.fillStyle = '#3fb46a'; c.beginPath(); c.ellipse(cx, y + h * 0.3, ts * 0.23, ts * 0.11, 0, 0, 6.3); c.fill();
    c.fillStyle = '#1f2937'; c.beginPath(); c.ellipse(cx, y + h * 0.3, ts * 0.12, ts * 0.05, 0, 0, 6.3); c.fill();
  } else if (o.type === 'bord') {
    c.fillStyle = 'rgba(30,30,60,.17)'; c.beginPath(); c.ellipse(cx, y + h * 0.84, ts * 0.3, ts * 0.1, 0, 0, 6.3); c.fill();
    c.fillStyle = '#7a5a3a'; c.fillRect(cx - ts * 0.26, y + h * 0.2, ts * 0.05, ts * 0.64); c.fillRect(cx + ts * 0.21, y + h * 0.2, ts * 0.05, ts * 0.64);
    c.fillStyle = '#e8573f'; rr(c, cx - ts * 0.3, y + h * 0.08, ts * 0.6, ts * 0.56, ts * 0.06); c.fill();
    c.fillStyle = '#ffd84d'; rr(c, cx - ts * 0.24, y + h * 0.14, ts * 0.48, ts * 0.44, ts * 0.04); c.fill();
    c.fillStyle = '#e8573f'; c.font = '900 ' + Math.round(ts * 0.3) + 'px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('%', cx, y + h * 0.37);
  } else if (o.type === 'lamp') {
    const g = c.createRadialGradient(cx, cy, ts * 0.05, cx, cy, ts * 1.5);
    g.addColorStop(0, 'rgba(255,236,170,.42)'); g.addColorStop(1, 'rgba(255,236,170,0)');
    c.fillStyle = g; c.beginPath(); c.arc(cx, cy, ts * 1.5, 0, 6.3); c.fill();
    c.fillStyle = '#3a3f52'; c.beginPath(); c.arc(cx, cy - ts * 0.25, ts * 0.2, 0, 6.3); c.fill();
    c.fillStyle = '#ffe9a3'; c.beginPath(); c.arc(cx, cy - ts * 0.25, ts * 0.13, 0, 6.3); c.fill();
    c.strokeStyle = 'rgba(60,65,85,.6)'; c.lineWidth = Math.max(1, ts * 0.03); c.beginPath(); c.moveTo(cx, cy - ts * 0.45); c.lineTo(cx, cy - ts * 0.75); c.stroke();
  }
}
function drawObj(c, o, x, y, ts, opt) {
  opt = opt || {};
  const f = FURN[o.type], d = dims(o.type, o.rot), w = d.w * ts, h = d.h * ts;
  if (f.kind === 'shelf') drawShelf(c, o, f, x, y, w, h, ts, opt);
  else if (f.kind === 'kassa') drawKassa(c, o, f, x, y, w, h, ts, opt);
  else if (f.kind === 'store') drawStore(c, o, f, x, y, w, h, ts, opt);
  else drawDeco(c, o, f, x, y, w, h, ts);
  if (opt.icon) return;
  if (o.broken) {
    c.fillStyle = 'rgba(230,50,50,' + (0.22 + 0.2 * Math.sin(animT * 7)) + ')'; rr(c, x + 2, y + 2 - ts * 0.26, w - 4, h - 4, ts * 0.08); c.fill();
    badge(c, x + w / 2, y - ts * 0.5 + Math.sin(animT * 6) * ts * 0.05, ts, '🔧', '#e5484d');
  } else if (R.reachObj[o.id] === false && f.kind !== 'deco') {
    badge(c, x + w / 2, y - ts * 0.45, ts, '🚧', '#f5a524');
  } else if ((f.kind === 'shelf' || f.kind === 'kassa') && R.reachStaff[o.id] === false) {
    badge(c, x + w / 2, y - ts * 0.45, ts, '🚪', '#7a5cf0');
  }
}
function badge(c, x, y, ts, icon, col) {
  const r = Math.max(9, ts * 0.24);
  c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 6.3); c.fill();
  c.strokeStyle = '#fff'; c.lineWidth = 2; c.stroke();
  c.fillStyle = '#fff'; c.font = Math.round(r * 1.1) + 'px ' + EMOJI_FONT; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(icon, x, y + r * 0.08);
}
function drawFurnIcon(canvas, type) {
  const f = FURN[type], c = canvas.getContext('2d'), W = canvas.width, H = canvas.height;
  c.clearRect(0, 0, W, H);
  const ts = Math.min(W / (f.w + 0.5), H / (f.h + 0.75));
  const o = { type, rot: 0, x: 0, y: 0, id: -1 };
  if (f.kind === 'shelf') { const ps = P.filter(p => p.disp === f.disp); o.slots = []; for (let i = 0; i < f.slots; i++) o.slots.push({ pid: ps[i % ps.length].id, b: [] }); }
  const sv = animT;
  drawObj(c, o, (W - f.w * ts) / 2, (H - f.h * ts) / 2 + ts * 0.14, ts, { icon: true });
  animT = sv;
}

/* ---------- poppetjes ---------- */
function drawCartBasket(c, px, py, s, a) {
  const cx = px + (a.dx || 0) * s * 0.36, cy = py + (a.dy || 0) * s * 0.24 - s * 0.1;
  const tier = basketTier();
  if (tier < 2) {        // handmandje (rood) of grote rolmand (blauw)
    const k = tier ? 1 : 0.74, bw = s * 0.27 * k, bh = s * 0.19 * k, by = cy - bh * 0.45 + (tier ? 0 : -s * 0.05), col = tier ? '#3d9bf0' : '#e8573f', dk = tier ? '#2a6fb5' : '#ad3a26';
    c.fillStyle = 'rgba(0,0,0,.18)'; c.beginPath(); c.ellipse(cx, cy + s * 0.14, bw * 0.55, s * 0.055, 0, 0, 6.3); c.fill();
    if (tier) { c.fillStyle = '#2f3545'; c.beginPath(); c.arc(cx - bw * 0.32, cy + s * 0.12, s * 0.03, 0, 6.3); c.arc(cx + bw * 0.32, cy + s * 0.12, s * 0.03, 0, 6.3); c.fill(); }
    c.strokeStyle = dk; c.lineWidth = Math.max(1, s * 0.028); c.beginPath();
    if (tier) { c.moveTo(cx - bw * 0.5, by + bh * 0.1); c.lineTo(cx - bw * 0.62, by - bh * 0.95); c.lineTo(cx - bw * 0.3, by - bh * 0.95); } else c.arc(cx, by + bh * 0.1, bw * 0.4, Math.PI, 0);
    c.stroke();
    c.fillStyle = col; rr(c, cx - bw / 2, by, bw, bh + (tier ? s * 0.06 : 0), s * 0.04); c.fill(); c.strokeStyle = dk; c.stroke();
    c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(cx - bw / 2 + s * 0.015, by + s * 0.015, bw - s * 0.03, s * 0.025);
    const n = Math.min(tier ? 6 : 3, a.cart.length);
    for (let i = 0; i < n; i++) { c.fillStyle = PROD[a.cart[i].pid].color; c.beginPath(); c.arc(cx - bw * 0.28 + (i % 3) * bw * 0.28, by + s * 0.012 - (i / 3 | 0) * s * 0.05, s * 0.042 * (tier ? 1 : 0.9), 0, 6.3); c.fill(); }
    return;
  }
  c.fillStyle = 'rgba(0,0,0,.18)'; c.beginPath(); c.ellipse(cx, cy + s * 0.14, s * 0.17, s * 0.07, 0, 0, 6.3); c.fill();
  c.fillStyle = '#2f3545'; c.beginPath(); c.arc(cx - s * 0.1, cy + s * 0.12, s * 0.035, 0, 6.3); c.arc(cx + s * 0.1, cy + s * 0.12, s * 0.035, 0, 6.3); c.fill();
  c.fillStyle = '#e4eaf2'; rr(c, cx - s * 0.16, cy - s * 0.14, s * 0.32, s * 0.24, s * 0.05); c.fill();
  c.strokeStyle = '#8796ad'; c.lineWidth = Math.max(1, s * 0.03); c.stroke();
  const n = Math.min(6, a.cart.length);
  for (let i = 0; i < n; i++) { c.fillStyle = PROD[a.cart[i].pid].color; c.beginPath(); c.arc(cx - s * 0.09 + (i % 3) * s * 0.09, cy - s * 0.06 + (i / 3 | 0) * s * 0.09, s * 0.045, 0, 6.3); c.fill(); }
}
function drawPerson(c, px, py, s, a, o) {
  if (sprOn() && drawPersonSprite(c, px, py, s, a, o)) return;
  const moving = a.moving, ph = a.ph || 0, bob = moving ? Math.abs(Math.sin(ph)) * s * 0.035 : 0;
  c.fillStyle = 'rgba(20,20,50,.22)'; c.beginPath(); c.ellipse(px, py + s * 0.05, s * 0.2, s * 0.09, 0, 0, 6.3); c.fill();
  const sw = moving ? Math.sin(ph) * s * 0.07 : 0;
  c.fillStyle = o.legs || '#39415c';
  rr(c, px - s * 0.12, py - s * 0.14 + sw * 0.5, s * 0.1, s * 0.17 - sw * 0.5, s * 0.04); c.fill();
  rr(c, px + s * 0.02, py - s * 0.14 - sw * 0.5, s * 0.1, s * 0.17 + sw * 0.5, s * 0.04); c.fill();
  const by = py - s * 0.44 - bob;
  c.fillStyle = o.shirt; rr(c, px - s * 0.16, by, s * 0.32, s * 0.34, s * 0.11); c.fill();
  if (o.apron) { c.fillStyle = o.apron; rr(c, px - s * 0.1, by + s * 0.1, s * 0.2, s * 0.22, s * 0.04); c.fill(); }
  c.fillStyle = o.skin; c.beginPath(); c.arc(px - s * 0.18, by + s * 0.17, s * 0.05, 0, 6.3); c.arc(px + s * 0.18, by + s * 0.17, s * 0.05, 0, 6.3); c.fill();
  const hy = by - s * 0.09;
  c.fillStyle = o.skin; c.beginPath(); c.arc(px, hy, s * 0.14, 0, 6.3); c.fill();
  c.fillStyle = o.hair; c.beginPath();
  if ((a.dy || 0) < -0.4) c.arc(px, hy, s * 0.145, 0, 6.3); else c.arc(px, hy - s * 0.01, s * 0.148, Math.PI * 1.02, Math.PI * 1.98);
  c.fill();
  if ((a.dy || 0) >= -0.4 && s >= 22) {
    const ex = (a.dx || 0) * s * 0.03;
    c.fillStyle = '#2a2433'; c.beginPath(); c.arc(px - s * 0.05 + ex, hy + s * 0.02, s * 0.018, 0, 6.3); c.arc(px + s * 0.05 + ex, hy + s * 0.02, s * 0.018, 0, 6.3); c.fill();
  }
  if (o.hood) {             // donkere capuchon over het haar
    c.fillStyle = o.shirt; c.beginPath();
    if ((a.dy || 0) < -0.4) c.arc(px, hy, s * 0.165, 0, 6.3);
    else { c.arc(px, hy - s * 0.005, s * 0.17, Math.PI * 0.86, Math.PI * 2.14); c.arc(px, hy + s * 0.02, s * 0.115, Math.PI * 2.1, Math.PI * 0.9, true); }
    c.fill();
  }
  if (o.shades && (a.dy || 0) >= -0.4) {       // zonnebril
    c.fillStyle = '#0f1118'; rr(c, px - s * 0.105, hy - s * 0.012, s * 0.09, s * 0.06, s * 0.02); c.fill(); rr(c, px + s * 0.015, hy - s * 0.012, s * 0.09, s * 0.06, s * 0.02); c.fill();
    c.fillRect(px - s * 0.02, hy + s * 0.005, s * 0.04, s * 0.015);
  }
  if (o.cap) { c.fillStyle = o.cap; rr(c, px - s * 0.14, hy - s * 0.16, s * 0.28, s * 0.09, s * 0.04); c.fill(); }
  if (o.box) { c.fillStyle = '#c1905a'; rr(c, px - s * 0.13, by + s * 0.1, s * 0.26, s * 0.2, s * 0.03); c.fill(); c.fillStyle = o.boxCol || '#e9d3a6'; c.fillRect(px - s * 0.03, by + s * 0.1, s * 0.06, s * 0.2); }
}
function bubble(c, px, py, s, icon, prod) {
  const r = s * 0.17;
  c.fillStyle = 'rgba(255,255,255,.93)'; c.beginPath(); c.arc(px, py, r, 0, 6.3); c.fill();
  c.beginPath(); c.moveTo(px - r * 0.3, py + r * 0.8); c.lineTo(px, py + r * 1.5); c.lineTo(px + r * 0.3, py + r * 0.8); c.fill();
  const im = prod && sprOn() ? itemSprite(prod) : null;
  if (im) { sprBlit(c, im, px - r * 0.82, py - r * 0.82, r * 1.64, r * 1.64); return; }
  c.fillStyle = '#000'; c.font = Math.round(r * 1.25) + 'px ' + EMOJI_FONT; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(icon, px, py + r * 0.08);
}
function selRing(c, px, py, s, col, pulse) {
  c.save(); c.strokeStyle = col; c.lineWidth = Math.max(2, s * 0.06);
  if (pulse) c.globalAlpha = 0.55 + 0.45 * Math.sin(animT * 9);
  c.beginPath(); c.ellipse(px, py + s * 0.03, s * 0.36, s * 0.17, 0, 0, 6.3); c.stroke(); c.restore();
}
function agentScreenPos(sa) {       // schermpositie van de geselecteerde klant of medewerker
  if (!sa) return null;
  if (sa.k === 'c') { const a = sa.ref; if (!a || a.gone) return null; const inQ = a.state === 'queue' || a.state === 'pick'; return { x: X(a.x + (inQ ? a.ox * 0.5 : a.ox)), y: Y(a.y + a.oy + 0.22) }; }
  const e = S.staff.find(e => e.id === sa.id); if (!e || !e.rt || e.sick) return null;
  return { x: X(e.rt.x), y: Y(e.rt.y + 0.22) };
}
function drawCustomer(c, a) {
  const s = cam.ts * 1.22, inQ = a.state === 'queue' || a.state === 'pick';
  const px = X(a.x + (inQ ? a.ox * 0.5 : a.ox)), py = Y(a.y + a.oy + 0.22);
  const flee = a.marked && a.cart.length && !a.caught && a.state !== 'leave';
  const run = !flee && a.fleeing && a.state === 'exit' && a.cart.length;
  if (flee) selRing(c, px, py, s, '#ff3b30', true);
  if (R.selA && R.selA.k === 'c' && R.selA.id === a.id) selRing(c, px, py, s * 1.12, '#ffd84d');
  const hasCart = a.bk !== false && (a.state !== 'leave' || a.paid);
  const before = (a.dy || 0) < -0.2;
  const cartV = a.paid ? { dx: a.dx, dy: a.dy, cart: [] } : a;        // na het afrekenen is het mandje leeg: de boodschappen zitten in de tas
  if (hasCart && before) drawCartBasket(c, px, py, s, cartV);
  drawPerson(c, px, py, s, a, { shirt: a.shirt, skin: a.skin, hair: a.hair, box: false, hood: a.hood, shades: a.shades, sid: a.id });
  if (isRain() && a.y + (a.oy || 0) > gh() + 0.75) {       // buiten in de regen: paraplu op
    const uy = py - s * 0.84, ur = s * 0.34;
    c.strokeStyle = '#4a4f63'; c.lineWidth = Math.max(1, s * 0.03); c.beginPath(); c.moveTo(px + s * 0.16, py - s * 0.3); c.lineTo(px + s * 0.16, uy); c.stroke();
    c.fillStyle = ['#e8573f', '#3d9bf0', '#f2b632', '#2fbf7b', '#b06bd6'][a.id % 5]; c.beginPath(); c.arc(px + s * 0.16, uy, ur, Math.PI, 0); c.closePath(); c.fill();
    c.fillStyle = 'rgba(255,255,255,.25)'; c.beginPath(); c.arc(px + s * 0.16, uy, ur, Math.PI * 1.15, Math.PI * 1.5); c.lineTo(px + s * 0.16, uy); c.closePath(); c.fill();
  }
  if (hasCart && !before) drawCartBasket(c, px, py, s, cartV);
  if (a.paid) { c.fillStyle = '#f4f0e6'; rr(c, px + s * 0.14, py - s * 0.3, s * 0.16, s * 0.2, s * 0.03); c.fill(); c.strokeStyle = '#c9bfa8'; c.lineWidth = 1; c.stroke(); }
  if (flee) badge(c, px, py - s * 0.95 + Math.sin(animT * 8) * s * 0.04, cam.ts, '🚨', '#e5484d');
  else if (run) badge(c, px, py - s * 0.95 + Math.sin(animT * 8) * s * 0.04, cam.ts * 0.85, '❗', '#f5a524');
  else if (s >= 26) {
    if (a.nerv > 60 && (a.state === 'walk' || a.state === 'pick') && Math.sin(animT * 1.1 + a.id * 1.7) > 0.7) bubble(c, px, py - s * 0.86, s, '👀');
    else if (a.state === 'walk' && a.list[a.idx]) bubble(c, px, py - s * 0.86, s, PROD[a.list[a.idx]].icon, PROD[a.list[a.idx]]);
    else if ((a.state === 'queue' || a.state === 'nokassa') && a.wait > a.qtol * 0.6) bubble(c, px, py - s * 0.86, s, '⏳');
  }
}
function drawStaff(c, e) {
  const rt = e.rt, s = cam.ts * 1.22, role = ROLES[e.role];
  const px = X(rt.x), py = Y(rt.y + 0.22);
  const a = { moving: rt.moving, ph: rt.ph, dx: rt.dx, dy: rt.state === 'work' ? 1 : rt.dy };
  if (R.selA && R.selA.k === 'e' && R.selA.id === e.id) selRing(c, px, py, s * 1.12, '#ffd84d');
  drawPerson(c, px, py, s, a, { shirt: role.color, skin: e.skin, hair: e.hair, apron: e.owner ? '#ffe9a3' : 'rgba(255,255,255,.85)', cap: e.owner ? '#f2b632' : shade(role.color, -0.25), box: !!rt.carry, boxCol: rt.carry && PROD[rt.carry.pid] ? PROD[rt.carry.pid].color : null, legs: '#2f3650', sid: e.id });
  if (rt.state === 'break') { c.font = Math.round(s * 0.3) + 'px ' + EMOJI_FONT; c.textAlign = 'center'; c.fillStyle = '#000'; c.fillText(rt.rest ? '💤' : '☕', px + s * 0.2, py - s * 0.85 + Math.sin(animT * 2) * s * 0.04); }
  else if (rt.state === 'clean' || rt.state === 'fill') {
    c.fillStyle = 'rgba(255,255,255,.9)';
    for (let i = 0; i < 3; i++) { const an = animT * 5 + i * 2.1; c.beginPath(); c.arc(px + Math.cos(an) * s * 0.28, py - s * 0.1 + Math.sin(an) * s * 0.12, s * 0.035, 0, 6.3); c.fill(); }
  }
  if (e.energy < 25 && rt.state !== 'break' && s >= 24) { c.font = Math.round(s * 0.24) + 'px ' + EMOJI_FONT; c.textAlign = 'center'; c.fillStyle = '#000'; c.fillText('😓', px + s * 0.22, py - s * 0.8); }
}

function drawAvatar(canvas, sa) {      // portret in het zijpaneel
  const c = canvas.getContext('2d'), W = canvas.width, H = canvas.height, sv = animT;
  c.clearRect(0, 0, W, H);
  const a = { moving: false, ph: 0, dx: 0, dy: 1 }, s = H * 0.98;
  if (sa.k === 'c') drawPerson(c, W / 2, H * 0.86, s, a, { shirt: sa.ref.shirt, skin: sa.ref.skin, hair: sa.ref.hair, hood: sa.ref.hood, shades: sa.ref.shades, sid: sa.ref.id });
  else { const e = S.staff.find(e => e.id === sa.id); if (e) { const role = ROLES[e.role]; drawPerson(c, W / 2, H * 0.86, s, a, { shirt: role.color, skin: e.skin, hair: e.hair, apron: e.owner ? '#ffe9a3' : 'rgba(255,255,255,.85)', cap: e.owner ? '#f2b632' : shade(role.color, -0.25), legs: '#2f3650', sid: e.id }); } }
  animT = sv;
}

/* ---------- seizoenen buiten: gras, bomen, dwarrelend blad en sneeuw ---------- */
const GRASS_COL = ['#8ed06a', '#7bc458', '#a3b35b', '#e9eff6'];
const BUSH_COL = [['#58ab4c', '#6cc05a', '#4a9c45', '#7bcb63'], ['#448f42', '#52a54b', '#377f3b', '#5fae52'], ['#c98a2e', '#b5652a', '#d7a53a', '#8f9a3d'], ['#5d8a5a', '#6b9866', '#557d54', '#769b70']];
const LEAF_COL = ['#ee9a33', '#d95f2c', '#f6c247', '#bd4a29', '#c9772c'];
const GRASS = { pat: [], px: 64, n: 4 };       // één grastegel van 4 × 4 vakken per seizoen, als herhalend patroon
function grassTile(se) {
  const G = GRASS.px * GRASS.n, cvs = document.createElement('canvas'); cvs.width = cvs.height = G;
  const g = cvs.getContext('2d'), r = i => seeded(i * 1.7 + se * 53 + 9);
  g.fillStyle = GRASS_COL[se]; g.fillRect(0, 0, G, G);
  // alles wat over de rand valt komt aan de overkant terug, zodat de tegels naadloos aansluiten
  const wrap = (x, y, rad, fn) => { for (const dx of [-G, 0, G]) for (const dy of [-G, 0, G]) if (x + dx > -rad && x + dx < G + rad && y + dy > -rad && y + dy < G + rad) { g.save(); g.translate(x + dx, y + dy); fn(); g.restore(); } };
  for (let i = 0; i < 16; i++) {        // lichte en donkere vlekken
    const rad = 16 + r(i + 30) * 30;
    wrap(r(i) * G, r(i + 10) * G, rad, () => { g.fillStyle = se === 3 ? (i % 2 ? 'rgba(150,178,212,.16)' : 'rgba(255,255,255,.55)') : (i % 2 ? 'rgba(255,255,210,.09)' : 'rgba(20,70,20,.07)'); g.beginPath(); g.ellipse(0, 0, rad, rad * 0.62, r(i + 20) * 3, 0, 6.3); g.fill(); });
  }
  if (se === 1) for (let i = 0; i < 5; i++) wrap(r(i + 300) * G, r(i + 310) * G, 26, () => { g.fillStyle = 'rgba(214,200,96,.22)'; g.beginPath(); g.ellipse(0, 0, 14 + r(i + 320) * 10, 8 + r(i + 330) * 5, r(i + 340) * 3, 0, 6.3); g.fill(); });      // verdorde plekken
  const blade = ['#6fb752', '#5fa648', '#8a9c45', '#9aa978'][se];
  for (let i = 0; i < (se === 3 ? 12 : 46); i++) wrap(r(i + 50) * G, r(i + 110) * G, 6, () => {        // graspolletjes
    g.strokeStyle = blade; g.lineWidth = 1.3; g.lineCap = 'round'; g.beginPath(); g.moveTo(-2.6, 0); g.lineTo(-3.6, -4.2); g.moveTo(0, 0); g.lineTo(0, -5.4); g.moveTo(2.6, 0); g.lineTo(3.8, -4); g.stroke();
  });
  if (se === 0) for (let i = 0; i < 26; i++) wrap(r(i + 400) * G, r(i + 440) * G, 5, () => {        // madeliefjes, paardenbloemen en klaver
    const k = i % 5;
    if (k < 3) { g.fillStyle = '#fff'; for (let q = 0; q < 5; q++) { g.beginPath(); g.arc(Math.cos(q * 1.257) * 2.1, Math.sin(q * 1.257) * 2.1, 1.45, 0, 6.3); g.fill(); } g.fillStyle = '#ffd23a'; g.beginPath(); g.arc(0, 0, 1.35, 0, 6.3); g.fill(); }
    else { g.fillStyle = k === 3 ? '#ffd23a' : '#ff9cc4'; g.beginPath(); g.arc(0, 0, 2.3, 0, 6.3); g.fill(); g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.arc(-0.6, -0.6, 0.9, 0, 6.3); g.fill(); }
  });
  if (se === 1) for (let i = 0; i < 9; i++) wrap(r(i + 500) * G, r(i + 540) * G, 4, () => { g.fillStyle = i % 3 ? '#ffe04a' : '#fff'; g.beginPath(); g.arc(0, 0, 1.7, 0, 6.3); g.fill(); });
  if (se === 2) for (let i = 0; i < 36; i++) wrap(r(i + 600) * G, r(i + 660) * G, 6, () => {        // gevallen blad
    g.rotate(r(i + 720) * 6.3); g.fillStyle = LEAF_COL[i % LEAF_COL.length]; g.beginPath(); g.ellipse(0, 0, 4.4, 2.2, 0, 0, 6.3); g.fill();
    g.strokeStyle = 'rgba(90,40,10,.35)'; g.lineWidth = 0.7; g.beginPath(); g.moveTo(-4, 0); g.lineTo(4, 0); g.stroke();
  });
  if (se === 3) for (let i = 0; i < 22; i++) wrap(r(i + 800) * G, r(i + 840) * G, 3, () => { g.fillStyle = 'rgba(140,170,205,.4)'; g.beginPath(); g.arc(0, 0, 0.9 + r(i + 880), 0, 6.3); g.fill(); });
  return cvs;
}
function drawGrass(c, ts, se) {
  c.fillStyle = GRASS_COL[se]; c.fillRect(0, 0, VW, VH);
  let p = GRASS.pat[se];
  if (p === undefined) { try { p = c.createPattern(grassTile(se), 'repeat'); } catch (e) { p = null; } GRASS.pat[se] = p; }
  if (!p) return;
  const k = ts / GRASS.px;
  c.save(); c.translate(cam.x, cam.y); c.scale(k, k); c.fillStyle = p; c.fillRect(-cam.x / k, -cam.y / k, VW / k + 1, VH / k + 1); c.restore();
}
/* ---------- parkeerplaats ---------- */
function parkSpan() { let lo = 1e9, hi = -1e9; for (let k = 0, n = parkN(); k < n; k++) { const x = bayX(k); if (x < lo) lo = x; if (x > hi) hi = x; } return [lo - BAY_W / 2, hi + BAY_W / 2]; }
function drawParking(c, ts, se, span) {
  const lo = span[0], hi = span[1], py = parkY(), sy = streetY(), x = X(lo), wpx = (hi - lo) * ts;
  c.fillStyle = '#c4bfb4'; c.fillRect(x - ts * 0.1, Y(py), wpx + ts * 0.2, (sy - py) * ts);        // betonrand om de vakken
  c.fillStyle = '#737985'; c.fillRect(x, Y(py), wpx, (sy - py) * ts + 1);
  if (se === 3) { c.fillStyle = 'rgba(255,255,255,.2)'; c.fillRect(x, Y(py), wpx, (sy - py) * ts); }
  const lw = Math.max(1.5, ts * 0.05); c.fillStyle = '#eef0f2';
  for (let k = 0, n = Math.round((hi - lo) / BAY_W); k <= n; k++) c.fillRect(X(lo + k * BAY_W) - lw / 2, Y(py + 0.14), lw, (PARK_D - 0.32) * ts);
  c.fillRect(x - lw / 2, Y(py + 0.14) - lw / 2, wpx + lw, lw);
  // blauw P-bord op de berm
  const bx = X(lo - 0.45), by = Y(py + 0.95), s = ts * 0.46;
  c.save();
  c.fillStyle = 'rgba(25,35,55,.18)'; c.beginPath(); c.ellipse(bx, by + ts * 0.42, ts * 0.16, ts * 0.06, 0, 0, 6.3); c.fill();
  c.fillStyle = '#7b8494'; c.fillRect(bx - ts * 0.03, by - ts * 0.1, ts * 0.06, ts * 0.52);
  c.fillStyle = '#2f6fd6'; rr(c, bx - s / 2, by - s * 1.05, s, s, s * 0.16); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = Math.max(1, s * 0.07); c.stroke();
  c.fillStyle = '#fff'; c.font = '800 ' + Math.round(s * 0.74) + 'px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('P', bx, by - s * 0.52);
  c.restore();
}
function drawCar(c, car, ts) {
  const px = X(car.x), py = Y(car.y), L = ts * 1.9 * 104 / 96, W = ts * 0.95 * 56 / 48;
  if (px < -L || px > VW + L || py < -L || py > VH + L) return;
  c.save(); c.translate(px + ts * 0.05, py + ts * 0.09); c.rotate(car.a); c.fillStyle = 'rgba(20,25,40,.22)'; rr(c, -ts * 0.95, -ts * 0.475, ts * 1.9, ts * 0.95, ts * 0.22); c.fill(); c.restore();
  c.save(); c.translate(px, py); c.rotate(car.a);
  const spr = sprOn() && carSprite(car.kind, car.col);
  if (spr) sprBlit(c, spr, -L / 2, -W / 2, L, W);
  else {        // zonder sprites: een eenvoudige auto van bovenaf
    c.fillStyle = CAR_COLS[car.col]; rr(c, -ts * 0.95, -ts * 0.44, ts * 1.9, ts * 0.88, ts * (car.kind ? 0.12 : 0.24)); c.fill();
    c.fillStyle = '#2c3b57'; if (car.kind) c.fillRect(ts * 0.48, -ts * 0.34, ts * 0.22, ts * 0.68); else { c.fillRect(-ts * 0.6, -ts * 0.34, ts * 1.02, ts * 0.68); c.fillStyle = CAR_COLS[car.col]; c.fillRect(-ts * 0.4, -ts * 0.3, ts * 0.6, ts * 0.6); }
  }
  c.restore();
}

const SCN = { key: '', trees: [] };
function sceneTrees() {        // vaste plekken voor de bomen rond de winkel; ze schuiven mee als de winkel groeit
  const w = gw(), h = gh(), key = w + '|' + h;
  if (SCN.key === key) return SCN.trees;
  const L = []; let n = 0;
  const add = (x, y, m) => { const i = n++; L.push({ x, y, k: [0, 0, 1, 2, 0, 1, 2, 0][Math.floor(seeded(i * 3 + 1) * 8)], s: (0.82 + seeded(i * 5 + 2) * 0.36) * (m || 1), f: seeded(i * 7 + 3) < 0.5 }); };
  for (let x = -7.4; x <= w + 7.4; x += 1.5 + seeded(n + 11) * 1.2) add(x, -1.3 - seeded(n + 20) * 0.5, 0.74);        // bomenrij achter de winkel: wat kleiner, zodat de kruinen ook op een telefoon in beeld zijn
  for (let x = -6.2; x <= w + 6.2; x += 2.7 + seeded(n + 31) * 2.2) add(x, -3.7 - seeded(n + 40) * 1.6);       // en daarachter nog wat losse bomen
  for (let y = 1.3, r = 0; y <= h + 0.5; y += 1.5 + seeded(n + 51) * 1.1, r++) {        // links en rechts naast de winkel
    add(-2.0 - seeded(n + 60) * 1.5 - (r % 2) * 2.7, y);
    if (y + 0.4 > 5.7 && y + 0.4 <= h + 0.5) add(w + 2.1 + seeded(n + 70) * 1.5 + ((r + 1) % 2) * 2.7, y + 0.4);      // rechts blijft de route van de vrachtwagen vrij
  }
  for (let x = -7.6; x <= w + 7.6; x += 2.2 + seeded(n + 81) * 1.8) add(x, h + 8.0 + PARK_D + seeded(n + 90) * 1.0);       // overkant van de straat
  L.sort((a, b) => a.y - b.y);
  SCN.key = key; SCN.trees = L;
  return L;
}
function drawDrift(c, ts, w, h, se) {      // lente: bloesem · herfst: dwarrelend blad · sneeuwdag: sneeuw. Alleen buiten, net als de regen
  const snow = se === 3;
  c.save(); c.beginPath(); c.rect(0, 0, VW, VH); c.rect(X(-0.3), Y(-0.3), (w + 0.6) * ts, (h + 1.15) * ts); c.clip('evenodd');
  if (snow) { c.fillStyle = 'rgba(225,234,248,.2)'; c.fillRect(0, 0, VW, VH); }
  const n = Math.round(VW * VH / (snow ? 5200 : se === 2 ? 42000 : 70000));
  for (let i = 0; i < n; i++) {
    const sp = 0.6 + seeded(i * 7 + 3) * 0.7, ph = (seeded(i * 5 + 2) + animT * sp * (snow ? 0.16 : 0.09)) % 1;
    const y = ph * (VH + 30) - 15, x = ((seeded(i * 13 + 1) * (VW + 160) + Math.sin(animT * (0.7 + sp) + i) * ts * 0.35 + ph * ts * (snow ? 0.8 : 2.4)) % (VW + 160)) - 80;
    if (snow) { c.fillStyle = 'rgba(255,255,255,.95)'; c.strokeStyle = 'rgba(120,150,195,.5)'; c.lineWidth = 1; c.beginPath(); c.arc(x, y, ts * (0.03 + seeded(i * 3 + 8) * 0.035) + 0.7, 0, 6.3); c.fill(); c.stroke(); }      // randje, anders zie je de vlokken niet tegen de sneeuw
    else {
      c.fillStyle = se === 2 ? LEAF_COL[i % LEAF_COL.length] : ['#ffd3e7', '#fff', '#ffb7d6'][i % 3];
      c.beginPath(); c.ellipse(x, y, ts * (se === 2 ? 0.1 : 0.055) + 0.5, (ts * (se === 2 ? 0.05 : 0.04) + 0.4) * (0.35 + 0.65 * Math.abs(Math.sin(animT * 2.2 * sp + i))), animT * sp * 1.6 + i, 0, 6.3); c.fill();
    }
  }
  c.restore();
}

/* ---------- hoofdtekenroutine ---------- */
function drawRain(c, ts, w, h) {      // regen valt alleen buiten: de winkel zelf blijft droog
  c.save(); c.beginPath(); c.rect(0, 0, VW, VH); c.rect(X(-0.3), Y(-0.3), (w + 0.6) * ts, (h + 1.15) * ts); c.clip('evenodd');
  c.fillStyle = 'rgba(40,60,95,.22)'; c.fillRect(0, 0, VW, VH);
  const n = Math.round(VW * VH / 4200), L = ts * 0.42;
  c.strokeStyle = 'rgba(220,235,255,.62)'; c.lineWidth = Math.max(1, ts * 0.028); c.lineCap = 'round'; c.beginPath();
  for (let i = 0; i < n; i++) {
    const sp = 0.9 + seeded(i * 7 + 3) * 0.7, y = ((seeded(i * 5 + 2) + animT * sp * 1.5) % 1) * (VH + L) - L, x = seeded(i * 13 + 1) * (VW + 240) - 60 - y * 0.18;
    c.moveTo(x, y); c.lineTo(x - L * 0.18, y + L);
  }
  c.stroke(); c.lineCap = 'butt';
  c.strokeStyle = 'rgba(235,245,255,.5)'; c.lineWidth = Math.max(1, ts * 0.02);       // spetters op de stoep
  for (let i = 0; i < 26; i++) { const ph = (animT * 1.6 + seeded(i * 3 + 9)) % 1, x = seeded(i * 11 + 4) * VW, y = Y(h + 0.95 + seeded(i * 17 + 6) * 2.2); c.globalAlpha = 1 - ph; c.beginPath(); c.ellipse(x, y, ts * 0.12 * ph + 1, ts * 0.045 * ph + 0.5, 0, 0, 6.3); c.stroke(); }
  c.globalAlpha = 1; c.restore();
}
function render() {
  const c = ctx, ts = cam.ts, w = gw(), h = gh();
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  ensureBg();
  // buitenwereld
  const se = season(), x0 = Math.floor(-cam.x / ts) - 2;
  drawGrass(c, ts, se);
  c.fillStyle = '#d9d5cc'; c.fillRect(0, Y(h + 0.82), VW, ts * 1.85);
  c.fillStyle = '#c4bfb4'; c.fillRect(0, Y(h + 2.6), VW, ts * 0.1);
  c.fillStyle = 'rgba(0,0,0,.05)'; for (let x = x0 + 1; x * ts + cam.x < VW; x++) c.fillRect(X(x), Y(h + 0.82), 1, ts * 1.78);
  // tussen de stoep en de straat ligt een berm met de parkeervakken; de straat ligt daaronder
  const sy = streetY(), span = parkSpan();
  c.fillStyle = '#c4bfb4'; c.fillRect(0, Y(sy - 0.1), VW, ts * 0.1);
  c.fillStyle = '#5c626d'; c.fillRect(0, Y(sy), VW, ts * 1.7);
  c.fillStyle = '#f1e9c9'; for (let x = x0 - x0 % 2; x * ts + cam.x < VW; x += 2) c.fillRect(X(x), Y(sy + 0.8), ts * 1.1, ts * 0.07);
  c.fillStyle = '#c4bfb4'; c.fillRect(0, Y(sy + 1.7), VW, ts * 0.1);        // stoeprand aan de overkant
  drawParking(c, ts, se, span);
  if (se === 3) {        // winter: besneeuwde stoep, sneeuwrand langs de weg
    c.fillStyle = 'rgba(255,255,255,.4)'; c.fillRect(0, Y(h + 0.82), VW, ts * 1.78);
    c.fillStyle = 'rgba(240,246,252,.5)'; c.fillRect(0, Y(sy + 1.5), VW, ts * 0.2);
    c.fillStyle = '#f7fafd';
    for (let x = x0; x * ts + cam.x < VW; x++) for (const yy of [h + 2.62, sy - 0.06, sy + 1.76]) {
      if (yy < sy + 1 && x + 1 > span[0] - 0.2 && x < span[1] + 0.2) continue;        // bij de parkeervakken is geveegd
      c.beginPath(); c.ellipse(X(x + 0.5 + (seeded(x * 3 + yy - h) - 0.5) * 0.3), Y(yy), ts * (0.48 + seeded(x * 7 + 2) * 0.2), ts * (0.1 + seeded(x * 5 + 4) * 0.05), 0, 0, 6.3); c.fill();
    }
  } else if (se === 2) {        // herfst: afgewaaid blad op de stoep en in de goot
    for (let x = x0; x * ts + cam.x < VW; x++) for (let k = 0; k < 2; k++) {
      const r1 = seeded(x * 13 + k * 7 + 1), r2 = seeded(x * 17 + k * 5 + 2), lx = X(x + r1), ly = Y(k ? sy - 0.02 + r2 * 0.3 : h + 0.92 + r2 * 1.6);
      c.fillStyle = LEAF_COL[Math.floor(seeded(x * 19 + k) * LEAF_COL.length)];
      c.beginPath(); c.ellipse(lx, ly, ts * 0.085, ts * 0.045, r1 * 3.1, 0, 6.3); c.fill();
    }
  }
  c.drawImage(bg, cam.x + BGX * ts, cam.y + BGY * ts, bg.width * ts / bgSc, bg.height * ts / bgSc);
  for (const t of sceneTrees()) drawTree(c, t, se, ts);
  if (R.cars && R.cars.length) { for (const car of R.cars) if (car.st === 'parked' || car.st === 'load') drawCar(c, car, ts); for (const car of R.cars) if (car.st !== 'parked' && car.st !== 'load') drawCar(c, car, ts); }

  // bouwmodus: raster en zones
  const b = R.build;
  if (b) {
    const zone = FURN[b.type].zone;
    c.fillStyle = 'rgba(20,30,60,.18)';
    if (zone === 'mag') c.fillRect(X(0), Y(WALL_ROW + 1), w * ts, (h - WALL_ROW - 1) * ts); else c.fillRect(X(0), Y(0), w * ts, MAG_ROWS * ts);
    c.strokeStyle = 'rgba(40,60,110,.16)'; c.lineWidth = 1; c.beginPath();
    for (let x = 0; x <= w; x++) { c.moveTo(X(x) + 0.5, Y(0)); c.lineTo(X(x) + 0.5, Y(h)); }
    for (let y = 0; y <= h; y++) { c.moveTo(X(0), Y(y) + 0.5); c.lineTo(X(w), Y(y) + 0.5); }
    c.stroke();
  }
  // rij-tegels van geselecteerde kassa
  const sel = R.sel && objById(R.sel);
  if (sel && FURN[sel.type].kind === 'kassa' && !b) {
    const qt = queueTiles(sel);
    qt.forEach((t, i) => { c.fillStyle = 'rgba(61,155,240,' + (0.34 - i * 0.03) + ')'; rr(c, X(t.x) + ts * 0.14, Y(t.y) + ts * 0.14, ts * 0.72, ts * 0.72, ts * 0.2); c.fill(); });
  }
  drawBasketStation(c, ts, h);
  if (S.upgrades.mat) {        // deurmat bij de ingang
    const mx = X(ENT_X + 0.08), my = Y(h - 0.74), mw = ts * 1.84, mh = ts * 0.6;
    c.fillStyle = '#7d4f24'; rr(c, mx, my, mw, mh, ts * 0.06); c.fill(); c.fillStyle = '#a8733c'; rr(c, mx + ts * 0.05, my + ts * 0.05, mw - ts * 0.1, mh - ts * 0.1, ts * 0.04); c.fill();
    c.fillStyle = 'rgba(255,248,230,.8)'; c.font = '800 ' + Math.round(ts * 0.23) + 'px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('WELKOM', mx + mw / 2, my + mh / 2 + ts * 0.01);
  }
  // vlekken en rommel
  for (const sp of S.spills) {
    const px = X(sp.x + 0.5 + sp.ox), py = Y(sp.y + 0.5 + sp.oy);
    if (sp.k === 3) {        // natte voetstappen op een regendag
      c.fillStyle = 'rgba(120,175,225,.5)'; c.beginPath(); c.ellipse(px, py, ts * 0.3, ts * 0.18, -0.2, 0, 6.3); c.fill();
      c.fillStyle = 'rgba(255,255,255,.45)'; c.beginPath(); c.ellipse(px - ts * 0.1, py - ts * 0.05, ts * 0.07, ts * 0.03, -0.2, 0, 6.3); c.fill();
      c.fillStyle = 'rgba(105,80,55,.62)';
      for (const q of [[-0.07, 0.03, 0.25], [0.08, -0.06, 0.35]]) { c.beginPath(); c.ellipse(px + q[0] * ts, py + q[1] * ts, ts * 0.045, ts * 0.085, q[2], 0, 6.3); c.fill(); c.beginPath(); c.arc(px + (q[0] - 0.03) * ts, py + (q[1] + 0.11) * ts, ts * 0.035, 0, 6.3); c.fill(); }
    }
    else if (sp.k === 0) { c.fillStyle = 'rgba(90,170,235,.6)'; c.beginPath(); c.ellipse(px, py, ts * 0.26, ts * 0.16, 0.4, 0, 6.3); c.fill(); c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.ellipse(px - ts * 0.08, py - ts * 0.04, ts * 0.07, ts * 0.03, 0.4, 0, 6.3); c.fill(); }
    else if (sp.k === 1) { c.fillStyle = 'rgba(140,95,50,.6)'; c.beginPath(); c.ellipse(px, py, ts * 0.22, ts * 0.15, -0.3, 0, 6.3); c.fill(); c.fillStyle = 'rgba(110,70,35,.7)'; for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(px + (seeded(sp.id * 3 + i) - 0.5) * ts * 0.5, py + (seeded(sp.id * 5 + i) - 0.5) * ts * 0.4, ts * 0.035, 0, 6.3); c.fill(); } }
    else { for (let i = 0; i < 4; i++) { c.fillStyle = i % 2 ? '#f3f1ea' : '#d7dbe2'; c.save(); c.translate(px + (seeded(sp.id * 3 + i) - 0.5) * ts * 0.45, py + (seeded(sp.id * 7 + i) - 0.5) * ts * 0.35); c.rotate(seeded(sp.id + i) * 3); c.fillRect(-ts * 0.07, -ts * 0.05, ts * 0.14, ts * 0.1); c.restore(); } }
  }
  // laadperron: wachtende dozen
  if (S.dock.length) {
    const d = dockTile(); let n = 0; for (const it of S.dock) n += it.q;
    const st = Math.min(5, Math.ceil(n / 40));
    for (let i = 0; i < st; i++) { const bx = X(d.x + 0.16 + (i % 2) * 0.36), by = Y(d.y + 0.5 - Math.floor(i / 2) * 0.24); c.fillStyle = '#c1905a'; rr(c, bx, by - ts * 0.3, ts * 0.32, ts * 0.3, ts * 0.03); c.fill(); c.fillStyle = '#e9d3a6'; c.fillRect(bx + ts * 0.13, by - ts * 0.3, ts * 0.06, ts * 0.3); }
    c.fillStyle = '#1f2a44'; rr(c, X(d.x + 0.5) - ts * 0.34, Y(d.y) - ts * 0.34, ts * 0.68, ts * 0.3, ts * 0.1); c.fill();
    c.fillStyle = '#fff'; c.font = '700 ' + Math.max(9, Math.round(ts * 0.2)) + 'px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(n + ' st.', X(d.x + 0.5), Y(d.y) - ts * 0.19);
  }
  // vrachtwagen bij het laadperron na een levering
  if (R.truck && (S.phase === 'open' || S.phase === 'closing')) {
    const el = S.time - R.truck.t, d = dockTile();
    if (el > 26) R.truck = null;
    else {
      const off = el < 2 ? (1 - el / 2) * 5 : el > 23 ? (el - 23) / 3 * 5 : 0;
      const tx = X(d.x + 1.5 + off), ty = Y(d.y - 0.05);
      c.fillStyle = 'rgba(0,0,0,.2)'; rr(c, tx + ts * 0.05, ty + ts * 0.12, ts * 2.5, ts * 1.05, ts * 0.1); c.fill();
      c.fillStyle = '#f7f7f4'; rr(c, tx, ty, ts * 1.8, ts * 1.0, ts * 0.08); c.fill();
      c.fillStyle = '#e8573f'; c.fillRect(tx, ty + ts * 0.42, ts * 1.8, ts * 0.16);
      c.fillStyle = '#3d6fd6'; rr(c, tx + ts * 1.85, ty + ts * 0.08, ts * 0.6, ts * 0.84, ts * 0.1); c.fill();
      c.fillStyle = '#bfe8f7'; rr(c, tx + ts * 2.15, ty + ts * 0.16, ts * 0.22, ts * 0.68, ts * 0.05); c.fill();
      c.fillStyle = '#2b2f3a'; for (const wx of [0.3, 1.3, 2.05]) { c.fillRect(tx + ts * wx, ty - ts * 0.05, ts * 0.3, ts * 0.08); c.fillRect(tx + ts * wx, ty + ts * 0.97, ts * 0.3, ts * 0.08); }
    }
  }
  // objecten + poppetjes op diepte gesorteerd
  const cap = whCap(), use = whUse();
  R.whFill = { amb: cap.amb ? use.amb / cap.amb : 0, cool: cap.cool ? use.cool / cap.cool : 0, frz: cap.frz ? use.frz / cap.frz : 0 };
  const list = [], lamps = [];
  for (const o of S.objs) {
    if (b && b.move === o.id) continue;
    if (FURN[o.type].walk) { lamps.push(o); continue; }
    list.push({ d: o.y + dims(o.type, o.rot).h - 0.02, o });
  }
  for (const a of R.customers) list.push({ d: a.y + a.oy + 0.22, a });
  for (const e of S.staff) {
    if (e.sick || !e.rt) continue;
    let d = e.rt.y + 0.22;
    if (e.rt.state === 'work' && e.rt.at) { const k = objById(e.rt.at); if (k) d = k.y + dims(k.type, k.rot).h + 0.01; }
    list.push({ d, e });
  }
  list.sort((p, q) => p.d - q.d);
  for (const it of list) {
    if (it.o) drawObj(c, it.o, X(it.o.x), Y(it.o.y), ts);
    else if (it.a) drawCustomer(c, it.a);
    else drawStaff(c, it.e);
  }
  for (const o of lamps) drawObj(c, o, X(o.x), Y(o.y), ts);
  // pijl boven de geselecteerde klant of medewerker
  const sp = !b && agentScreenPos(R.selA);
  if (sp) {
    const ay = sp.y - ts * 1.38 + Math.sin(animT * 5) * ts * 0.07, aw = Math.max(7, ts * 0.2);
    c.fillStyle = '#ffd84d'; c.strokeStyle = '#1b2340'; c.lineWidth = 2; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(sp.x - aw, ay - aw); c.lineTo(sp.x + aw, ay - aw); c.lineTo(sp.x, ay + aw * 0.5); c.closePath(); c.fill(); c.stroke();
  }

  // selectie en hover
  const hov = R.hoverObj && objById(R.hoverObj);
  if (hov && !b && hov !== sel) outline(c, hov, 'rgba(255,255,255,.9)', false);
  if (sel && !b) outline(c, sel, '#ffd84d', true);
  // bouwvoorbeeld
  if (b && R.hoverTile) {
    const d = dims(b.type, b.rot), gx = b.gx, gy = b.gy;
    const err = canPlace(b.type, gx, gy, b.rot, b.move || undefined), okc = !err;
    c.fillStyle = okc ? 'rgba(60,210,130,.35)' : 'rgba(235,70,70,.4)';
    for (let dy = 0; dy < d.h; dy++) for (let dx = 0; dx < d.w; dx++) c.fillRect(X(gx + dx) + 1, Y(gy + dy) + 1, ts - 2, ts - 2);
    c.globalAlpha = 0.78;
    const src = b.move ? objById(b.move) : null;
    const ghost = { type: b.type, rot: b.rot, x: gx, y: gy, id: -1, slots: src ? src.slots : (FURN[b.type].slots ? Array.from({ length: FURN[b.type].slots }, () => ({ pid: null, b: [] })) : undefined) };
    drawObj(c, ghost, X(gx), Y(gy), ts, { icon: true });
    c.globalAlpha = 1;
    c.strokeStyle = okc ? '#28c76f' : '#ea5455'; c.lineWidth = 2; c.strokeRect(X(gx) + 1, Y(gy) + 1, d.w * ts - 2, d.h * ts - 2);
    b.err = err;
  }
  // nacht / stroomstoring
  let night = 0;
  if (S.phase !== 'prep') night = clamp((S.time - 17.6 * 60) / 170, 0, 1);
  if (night > 0 || R.powerOut) {
    c.save(); c.beginPath(); c.rect(0, 0, VW, VH); c.rect(X(-0.3), Y(-1.02), (w + 0.6) * ts, (h + 1.84) * ts);
    c.fillStyle = 'rgba(18,24,66,' + (0.4 * night) + ')'; c.fill('evenodd'); c.restore();
    if (R.powerOut) { c.fillStyle = 'rgba(10,12,34,.5)'; c.fillRect(X(0), Y(0), w * ts, h * ts); }
    else { c.fillStyle = 'rgba(255,214,140,' + (0.07 * night) + ')'; c.fillRect(X(0), Y(0), w * ts, h * ts); }
  }
  // zwevende teksten en deeltjes
  if (S.upgrades.neon) {        // neonbuizen rond het naambord
    const nx = X(ENT_X + 2.2), ny = Y(h + 0.31), nw = Math.min(w - ENT_X - 2.35, 6.4) * ts, nh = ts * 0.5, pulse = 0.7 + 0.3 * Math.sin(animT * 3);
    c.save(); c.lineWidth = Math.max(1.5, ts * 0.045); c.shadowBlur = ts * 0.4 * pulse;
    c.shadowColor = '#ff4fd8'; c.strokeStyle = 'rgba(255,130,228,' + (0.55 + 0.4 * pulse) + ')'; rr(c, nx, ny, nw, nh, ts * 0.12); c.stroke();
    c.shadowColor = '#4fe3ff'; c.strokeStyle = 'rgba(130,238,255,' + (0.95 - 0.35 * pulse) + ')'; rr(c, nx - ts * 0.08, ny - ts * 0.08, nw + ts * 0.16, nh + ts * 0.16, ts * 0.17); c.stroke();
    c.restore();
  }
  if (isSnow()) drawDrift(c, ts, w, h, 3); else if (isRain()) drawRain(c, ts, w, h); else if (se === 2 || se === 0) drawDrift(c, ts, w, h, se);
  for (const p of R.parts) { c.globalAlpha = clamp(1 - p.t / p.life, 0, 1); c.fillStyle = p.col; c.beginPath(); c.arc(X(p.x), Y(p.y), ts * p.r, 0, 6.3); c.fill(); }
  c.globalAlpha = 1; c.textAlign = 'center'; c.textBaseline = 'middle';
  for (const f of R.floats) {
    const a = clamp(1 - f.t / f.life, 0, 1), px = X(f.x), py = Y(f.y) - f.t * ts * 0.5;
    c.globalAlpha = Math.min(1, a * 2);
    const fs = Math.max(11, Math.round(ts * 0.3 * (f.size || 1)));
    c.font = '800 ' + fs + 'px "Segoe UI",' + EMOJI_FONT;
    if (f.col !== '#fff') { c.lineWidth = 3; c.strokeStyle = 'rgba(20,25,50,.85)'; c.strokeText(f.text, px, py); }
    c.fillStyle = f.col === '#fff' ? '#000' : f.col; c.fillText(f.text, px, py);
  }
  c.globalAlpha = 1;
  if (S.phase === 'prep') {
    c.fillStyle = 'rgba(27,35,64,.82)'; const tw2 = Math.min(VW - 40, 430); rr(c, (VW - tw2) / 2, 14, tw2, 34, 17); c.fill();
    c.fillStyle = '#fff'; c.font = '600 14px "Segoe UI",sans-serif'; c.fillText('Winkel gesloten – bereid je voor en klik op “Start dag”', VW / 2, 31);
  }
}
function outline(c, o, col, dash) {
  const d = dims(o.type, o.rot), ts = cam.ts, lift = FURN[o.type].kind === 'deco' ? 0 : ts * 0.24;
  c.save(); c.strokeStyle = col; c.lineWidth = 3;
  if (dash) { c.setLineDash([8, 6]); c.lineDashOffset = -animT * 24; }
  rr(c, X(o.x) + 1, Y(o.y) + 1 - lift, d.w * ts - 2, d.h * ts - 2 + lift, ts * 0.12); c.stroke(); c.restore();
}
