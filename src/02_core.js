
/* ============================ 2. CORE ============================ */
let S = null;                 // opgeslagen spelstatus
const R = {};                 // runtime (wordt niet opgeslagen)

/* Haakjes naar de interface, zodat de logica geen DOM hoeft te kennen */
const FX = { toast() {}, float() {}, sfx() {}, dirty() {}, spark() {}, summary() {}, bankrupt() {}, layout() {} };

/* ---------- hulpfuncties ---------- */
const rnd = (a, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const rndi = (a, b) => Math.floor(rnd(a, b + 1));
const pick = a => a[Math.floor(Math.random() * a.length)];
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const r2 = v => Math.round(v * 100) / 100;
function nf(v, d) {
  const neg = v < 0; v = Math.abs(v);
  const parts = v.toFixed(d || 0).split('.');
  parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, THO);
  return (neg ? '-' : '') + parts[0] + (parts[1] ? DEC + parts[1] : '');
}
const eur = v => '€ ' + nf(Math.round(v), 0);
const eur2 = v => '€ ' + nf(v, 2);
const timeStr = t => { t = Math.max(0, Math.floor(t)); const h = Math.floor(t / 60) % 24, m = t % 60; return (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m; };
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
/* ---------- parkeerplaats: waar liggen de vakken en de straat ---------- */
const parkN = () => PARK_LV[S.park.lv].n;
// de vakken liggen eerst voor de winkel (van links naar rechts); wat daar niet past komt er om en om rechts en links naast
function bayX(k) {
  const m = Math.floor(gw() / BAY_W), x0 = (gw() - m * BAY_W) / 2;
  if (k < m) return x0 + (k + 0.5) * BAY_W;
  const j = k - m, q = Math.floor(j / 2);
  return j % 2 ? x0 - (q + 0.5) * BAY_W : x0 + (m + q + 0.5) * BAY_W;
}
const parkY = () => gh() + 2.7, streetY = () => gh() + 2.7 + PARK_D;
const laneY = dir => streetY() + (dir < 0 ? 0.45 : 1.25);      // rechts houden: naar links op de bovenste rijstrook
const carShare = () => CAR_SHARE[S.expansion] * (1 - 0.1 * S.park.fee);
const season = d => Math.floor(((d || S.day) - 1) / SEASON_DAYS) % 4;
// hoe hard een gewoon product in een seizoen loopt (1 = gewoon); echte seizoensproducten hebben hun eigen regel
const seasonF = (p, se) => (p.sz && p.sz[se === undefined ? season() : se]) || 1;
// de gewone producten die in een seizoen duidelijk beter (dir > 0) of slechter (dir < 0) lopen, sterkste eerst
function seasonMovers(se, dir, all) {
  return P.filter(p => p.season === undefined && (all || unlocked(p)) && (dir > 0 ? seasonF(p, se) > 1 : seasonF(p, se) < 1))
    .sort((a, b) => dir > 0 ? seasonF(b, se) - seasonF(a, se) : seasonF(a, se) - seasonF(b, se));
}
const weekday = d => ((d || S.day) - 1) % 7;
const unlocked = p => S.level >= Math.max(CATS[p.cat].lvl, p.lvl || 1);
const clsOf = pid => { const d = PROD[pid].disp; return d === 'koel' ? 'cool' : d === 'vries' ? 'frz' : 'amb'; };
// ervaring per niveau: zo afgesteld dat een nieuw niveau kort vóór het geld voor de volgende stap komt, niet dagen eerder
const XP_NEED = [0, 600, 5000, 4400, 5500, 17500, 23000, 24000, 26000, 30000, 34000, 38000, 43000, 48000, 54000, 60000, 66000, 72000, 78000, 84000];
const xpNeed = l => XP_NEED[l] || 90000;
const doorX = () => S.doorX;                                   // kolom van de magazijndeur (2 tegels breed)
const stage = () => EXPANSIONS[S.expansion];
const maxProducts = () => EXPANSIONS[S.expansion].maxProd;      // aantal verschillende producten dat dit winkelformaat mag voeren

/* ---------- nieuw spel ---------- */
function freshToday() {
  return { rev: 0, cogs: 0, waste: 0, salaries: 0, rent: 0, energy: 0, marketing: 0, interest: 0, fines: 0, fees: 0, purchases: 0, invest: 0,
    customers: 0, served: 0, happy: 0, lost: 0, satSum: 0, satN: 0, sold: {}, soldCat: {}, reasons: {}, miss: {}, cashStart: 0, stolen: 0, extra: 0, caught: 0, escaped: 0, cars: 0, parkFull: 0, parkLost: 0, park: 0 };
}
function blankState() {
  const s = { v: SAVE_VERSION, day: 1, time: DAY_START, phase: 'prep', speed: 1, paused: false,
    cash: START_CASH, loan: 0, rep: 50, sat: 75, xp: 0, level: 1, expansion: 0, doorX: DOOR_NEW, closeTime: 20 * 60,
    objs: [], nextId: 1, stock: {}, dock: [], orders: [], prices: {}, avgCost: {}, auto: {}, hist: {},
    staff: [], cands: [], upgrades: {}, contracts: { std: true, spoed: true }, campaigns: [], missionsDone: {},
    stats: { customers: 0, rev: 0, soldCat: {}, bestRev: 0, bestProfit: 0, bestSat: 0, bestCats: 0, orders: 0, restocks: 0, daysNeg: 0, cleaned: 0, caught: 0, streak: 0, bestSatBig: 0 },
    today: freshToday(), history: [], events: [], nextEvents: [], spills: [], log: [], orderUsed: 0,
    park: { lv: 0, fee: 0 }, seen: {}, settings: { sound: true }, nextSpill: 1, nextOrder: 1, nextStaff: 1, lastSummary: null };
  for (const p of P) { s.prices[p.id] = p.price; s.avgCost[p.id] = p.cost; }
  return s;
}
function newGame() {
  S = blankState();
  resetRuntime();
  // startindeling
  // startindeling: een marktkraam van 8 × 8 met drie kratten, een broodrek en één kassa
  addObj('stelling', 0, 0, 1);
  const k1 = addObj('kist', 0, 4, 0), k2 = addObj('kist', 1, 4, 0), k3 = addObj('kist', 2, 4, 0);
  const b1 = addObj('broodmand', 6, 4, 0), b2 = addObj('broodmand', 7, 4, 0);
  addObj('kassa', 5, 6, 0);
  const init = [[k1, ['appel']], [k2, ['banaan']], [k3, ['tomaat']], [b1, ['witbrood']], [b2, ['volkoren']]];
  for (const [o, pids] of init) pids.forEach((pid, i) => { o.slots[i].pid = pid; });
  const st = { appel: 44, banaan: 44, tomaat: 38, witbrood: 34, volkoren: 30 };
  for (const pid in st) addStock(pid, [[st[pid], expFor(pid, 1, SUP.std)]]);
  for (const [o] of init) fillShelf(o, true);
  S.staff.push(makeOwner());
  S.cands = makeCandidates();
  S.today.cashStart = S.cash;
  rebuildGrid();
  initStaffRt();
}
function resetRuntime() {
  Object.assign(R, { customers: [], cmap: new Map(), floats: [], parts: [], kq: {}, res: {}, assign: {}, fields: new Map(), qt: {}, reachObj: {}, omap: new Map(),
    layoutV: (R.layoutV || 0) + 1, nextC: 1, cars: [], nextCar: 1, spawnAcc: 0, ownerAcc: 0, powerOut: 0, mgr: 0, tickA: 0, tickB: 0, warnFull: false });
}

/* ---------- raster ---------- */
const gw = () => EXPANSIONS[S.expansion].w;
const gh = () => EXPANSIONS[S.expansion].h;
function tileKind(x, y) {
  if (x < 0 || y < 0 || x >= gw() || y >= gh()) return null;
  if (y < MAG_ROWS) return 'mag';
  if (y === WALL_ROW) return (x === doorX() || x === doorX() + 1) ? 'door' : 'wall';
  return 'floor';
}
const dockTile = () => ({ x: gw() - 1, y: 1 });
function isReserved(x, y) {
  if (y === WALL_ROW) return true;
  if ((x === doorX() || x === doorX() + 1) && (y === WALL_ROW - 1 || y === WALL_ROW + 1)) return true;   // doorgang magazijn
  if ((y === gh() - 1 || y === gh() - 2) && (x === ENT_X || x === ENT_X + 1)) return true;            // ingang
  const d = dockTile(); return x === d.x && y === d.y;
}
function dims(type, rot) { const f = FURN[type]; return (rot % 2) ? { w: f.h, h: f.w } : { w: f.w, h: f.h }; }
const objById = id => R.omap.get(id);

function rebuildGrid() {
  const w = gw(), h = gh();
  R.occ = new Int32Array(w * h); R.over = new Int32Array(w * h);
  R.omap = new Map();
  for (const o of S.objs) {
    R.omap.set(o.id, o);
    const f = FURN[o.type], d = dims(o.type, o.rot);
    for (let dy = 0; dy < d.h; dy++) for (let dx = 0; dx < d.w; dx++) (f.walk ? R.over : R.occ)[(o.y + dy) * w + o.x + dx] = o.id;
  }
  R.fields = new Map(); R.qt = {}; R.layoutV++;
  R.reachC = bfs([{ x: ENT_X, y: h - 1 }, { x: ENT_X + 1, y: h - 1 }], false);
  R.reachS = bfs([{ x: doorX(), y: WALL_ROW }, { x: doorX() + 1, y: WALL_ROW }], true);
  R.reachObj = {}; R.reachStaff = {};
  for (const o of S.objs) {
    const k = FURN[o.type].kind;
    R.reachStaff[o.id] = accessTiles(o, true).some(t => R.reachS[t.y * w + t.x] >= 0);
    R.reachObj[o.id] = k === 'store' ? R.reachStaff[o.id] : accessTiles(o, false).some(t => R.reachC[t.y * w + t.x] >= 0);
  }
  // agenten opnieuw laten kiezen
  if (R.customers) for (const c of R.customers) c.nx = null;
  if (S.staff) for (const e of S.staff) if (e.rt) e.rt.nx = null;
  // vlekken onder nieuwe objecten verdwijnen
  S.spills = S.spills.filter(s => s.x < w && s.y < h && R.occ[s.y * w + s.x] === 0);
  FX.layout();
}
function pass(x, y, staff) {
  const k = tileKind(x, y);
  if (!k || k === 'wall') return false;
  if (!staff && k !== 'floor') return false;
  return R.occ[y * gw() + x] === 0;
}
const DX8 = [1, -1, 0, 0, 1, 1, -1, -1], DY8 = [0, 0, 1, -1, 1, -1, 1, -1];
/* Breedte-eerst afstandsveld vanaf de bron-tegels. -1 = onbereikbaar */
function bfs(sources, staff) {
  const w = gw(), h = gh(), d = new Int16Array(w * h).fill(-1), q = new Int32Array(w * h);
  let qh = 0, qt = 0;
  for (const s of sources) { if (s.x < 0 || s.y < 0 || s.x >= w || s.y >= h) continue; const i = s.y * w + s.x; if (d[i] < 0) { d[i] = 0; q[qt++] = i; } }
  while (qh < qt) {
    const i = q[qh++], x = i % w, y = (i / w) | 0, nd = d[i] + 1;
    for (let k = 0; k < 8; k++) {
      const nx = x + DX8[k], ny = y + DY8[k];
      if (!pass(nx, ny, staff)) continue;
      if (k >= 4 && (!pass(nx, y, staff) || !pass(x, ny, staff))) continue;
      const ni = ny * w + nx;
      if (d[ni] < 0) { d[ni] = nd; q[qt++] = ni; }
    }
  }
  return d;
}
function accessTiles(o, staff) {
  const d = dims(o.type, o.rot), out = [];
  for (let dx = 0; dx < d.w; dx++) { out.push({ x: o.x + dx, y: o.y - 1 }, { x: o.x + dx, y: o.y + d.h }); }
  for (let dy = 0; dy < d.h; dy++) { out.push({ x: o.x - 1, y: o.y + dy }, { x: o.x + d.w, y: o.y + dy }); }
  return out.filter(t => pass(t.x, t.y, staff));
}
function objField(o, staff) {
  const key = 'o' + o.id + (staff ? 's' : 'c');
  let f = R.fields.get(key);
  if (!f) {
    let src = accessTiles(o, staff);
    if (!staff) { const w = gw(); src = src.filter(t => R.reachC[t.y * w + t.x] >= 0); }
    f = bfs(src, staff); R.fields.set(key, f);
  }
  return f;
}
function tileField(x, y, staff) {
  const key = 't' + x + ',' + y + (staff ? 's' : 'c');
  let f = R.fields.get(key);
  if (!f) { f = bfs([{ x, y }], staff); R.fields.set(key, f); }
  return f;
}
/* Agent zit (deels) in een object: schuif naar de dichtstbijzijnde vrije tegel */
function unstick(a, staff) {
  const tx = Math.floor(a.x), ty = Math.floor(a.y);
  if (pass(tx, ty, staff)) return false;
  for (let r = 1; r <= 5; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
    if (pass(tx + dx, ty + dy, staff)) { a.nx = tx + dx + 0.5; a.ny = ty + dy + 0.5; return true; }
  }
  return false;
}
/* Beweeg agent langs afstandsveld. Geeft 'arrived' | 'moving' | 'blocked' */
function moveAgent(a, field, step, staff) {
  const w = gw(), h = gh();
  if (a.nx === null || a.nx === undefined) {
    const tx = Math.floor(a.x), ty = Math.floor(a.y);
    if (tx < 0 || ty < 0 || tx >= w || ty >= h) { a.nx = clamp(tx, 0, w - 1) + 0.5; a.ny = clamp(ty, 0, h - 1) + 0.5; }
    else {
      const d = field[ty * w + tx];
      if (d === 0) {
        const cx = tx + 0.5, cy = ty + 0.5, dd = Math.hypot(cx - a.x, cy - a.y);
        if (dd < 0.03) return 'arrived';
        a.nx = cx; a.ny = cy;
      } else if (d < 0) {
        if (!unstick(a, staff)) return 'blocked';
      } else {
        let best = -1, bs = -9;
        for (let k = 0; k < 8; k++) {
          const nx = tx + DX8[k], ny = ty + DY8[k];
          if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
          if (field[ny * w + nx] !== d - 1) continue;
          if (k >= 4 && (!pass(nx, ty, staff) || !pass(tx, ny, staff))) continue;
          const sc = (a.dx || 0) * DX8[k] + (a.dy || 0) * DY8[k] + Math.random() * 0.4 + (k < 4 ? 0.15 : 0);
          if (sc > bs) { bs = sc; best = k; }
        }
        if (best < 0) return 'blocked';
        a.nx = tx + DX8[best] + 0.5; a.ny = ty + DY8[best] + 0.5;
      }
    }
  }
  const ddx = a.nx - a.x, ddy = a.ny - a.y, dist = Math.hypot(ddx, ddy);
  if (dist <= step || dist < 1e-4) { a.x = a.nx; a.y = a.ny; a.nx = null; }
  else { a.x += ddx / dist * step; a.y += ddy / dist * step; a.dx = ddx / dist; a.dy = ddy / dist; }
  a.moving = true;
  return 'moving';
}
/* Loop langs losse punten (buiten de winkel). true = klaar */
function followWay(a, step) {
  if (!a.way || !a.way.length) return true;
  const t = a.way[0], ddx = t.x - a.x, ddy = t.y - a.y, dist = Math.hypot(ddx, ddy);
  if (dist <= step) { a.x = t.x; a.y = t.y; a.way.shift(); }
  else { a.x += ddx / dist * step; a.y += ddy / dist * step; a.dx = ddx / dist; a.dy = ddy / dist; }
  a.moving = true;
  return a.way.length === 0;
}

/* ---------- objecten ---------- */
function makeObj(type, x, y, rot) {
  const f = FURN[type], o = { id: S.nextId++, type, x, y, rot: rot || 0 };
  if (f.kind === 'shelf') { o.slots = []; for (let i = 0; i < f.slots; i++) o.slots.push({ pid: null, b: [] }); }
  if (f.kind === 'kassa') o.open = true;
  return o;
}
const capOf = o => Math.round(FURN[o.type].cap * SHELF_LV[o.lv | 0].mult);
const storeCapOf = o => Math.round(FURN[o.type].capAdd * (S.upgrades.hoogbouw ? 1.5 : 1) * STORE_LV[o.lv | 0].mult);
function upgradeShelf(o) {        // schappen én magazijnmeubels
  const f = FURN[o.type], store = f.kind === 'store', nx = (store ? STORE_LV : SHELF_LV)[(o.lv | 0) + 1]; if ((!o.slots && !store) || !nx) return;
  if (S.level < nx.lvl) { FX.toast('Uitbreiden kan vanaf niveau ' + nx.lvl + '.', 'bad'); return; }
  const cost = Math.round(f.cost * nx.cost);
  if (S.cash < cost) { FX.toast('Niet genoeg geld om dit uit te breiden.', 'bad'); FX.sfx('err'); return; }
  spend(cost, 'invest'); o.lv = (o.lv | 0) + 1; o.fl = 1; FX.sfx('place'); FX.dirty();
}
function buySpot(o) {        // spotje boven een schap
  if (!o.slots || o.spot) return;
  if (S.level < SPOT_LVL) { FX.toast('Spots kunnen vanaf niveau ' + SPOT_LVL + '.', 'bad'); return; }
  if (S.cash < SPOT_COST) { FX.toast('Niet genoeg geld voor een spot.', 'bad'); FX.sfx('err'); return; }
  spend(SPOT_COST, 'invest'); o.spot = true; o.fl = 1; FX.sfx('place'); FX.dirty();
}
function addObj(type, x, y, rot) { const o = makeObj(type, x, y, rot); S.objs.push(o); return o; }
function canPlace(type, x, y, rot, ignoreId) {
  const f = FURN[type], d = dims(type, rot), w = gw();
  for (let dy = 0; dy < d.h; dy++) for (let dx = 0; dx < d.w; dx++) {
    const tx = x + dx, ty = y + dy, k = tileKind(tx, ty);
    if (!k) return 'Buiten de winkel';
    if (f.zone === 'mag' ? k !== 'mag' : k !== 'floor') return f.zone === 'mag' ? 'Hoort in het magazijn' : (k === 'mag' ? 'Hoort in de winkel, niet in het magazijn' : 'Hier kan niet gebouwd worden');
    if (isReserved(tx, ty)) return 'Deze plek moet vrij blijven';
    const a = R.occ[ty * w + tx], b = R.over[ty * w + tx];
    if ((a && a !== ignoreId) || (b && b !== ignoreId)) return 'Plek is bezet';
  }
  return '';
}
function furnLocked(type) {
  const f = FURN[type];
  if (S.level < f.lvl) return 'Vanaf niveau ' + f.lvl;
  if (f.req && !S.upgrades[f.req]) return 'Upgrade "' + UPG[f.req].name + '" nodig';
  return '';
}
/* Aantal objecten waar klanten of personeel niet bij kunnen */
function countBlocked() {
  let n = 0;
  for (const o of S.objs) { const k = FURN[o.type].kind; if (k === 'deco') continue; if (R.reachObj[o.id] === false || ((k === 'shelf' || k === 'kassa') && R.reachStaff[o.id] === false)) n++; }
  return n;
}
function warnBlocked(before, self) {
  const after = countBlocked() - (self && (R.reachObj[self.id] === false) ? 1 : 0);
  if (after > before) FX.toast('🚧 Let op: door deze plaatsing ' + (after - before === 1 ? 'is een ander object' : 'zijn ' + (after - before) + ' andere objecten') + ' onbereikbaar geworden. Houd looproutes vrij!', 'bad');
}
function buyObj(type, x, y, rot) {
  const f = FURN[type];
  if (furnLocked(type)) return false;
  if (canPlace(type, x, y, rot)) return false;
  if (S.cash < f.cost) { FX.toast('Niet genoeg geld voor ' + f.name, 'bad'); FX.sfx('err'); return false; }
  spend(f.cost, 'invest');
  const before = countBlocked();
  const o = addObj(type, x, y, rot);
  rebuildGrid();
  warnBlocked(before, o);
  FX.float(x + dims(type, rot).w / 2, y, '-' + eur(f.cost), '#ff8a80');
  FX.sfx('place'); FX.dirty();
  return o;
}
function sellObj(o) {
  const f = FURN[o.type];
  if (o.slots) for (const s of o.slots) if (s.pid && s.b.length) addStock(s.pid, s.b);
  const refund = Math.round(f.cost * (1 + [0, 0.6, 1.8][o.lv | 0]) * 0.5);
  S.cash += refund;
  S.objs = S.objs.filter(x => x !== o);
  delete R.kq[o.id];
  rebuildGrid();
  FX.float(o.x + 0.5, o.y, '+' + eur(refund), '#7be0a5');
  FX.sfx('place'); FX.dirty();
}
function moveObj(o, x, y, rot) {
  if (canPlace(o.type, x, y, rot, o.id)) return false;
  const before = countBlocked() - (R.reachObj[o.id] === false ? 1 : 0);
  o.x = x; o.y = y; o.rot = rot;
  rebuildGrid(); warnBlocked(before, o); FX.sfx('place'); FX.dirty();
  return true;
}
const countKassas = () => S.objs.filter(o => FURN[o.type].kind === 'kassa').length;
function appeal() {
  let a = 0;
  for (const o of S.objs) a += (FURN[o.type].appeal || 0) + (o.spot ? 1 : 0);
  const area = gw() * (gh() - WALL_ROW - 1);
  a = Math.min(a, area / 5);
  if (S.upgrades.reno1) a += 8;
  if (S.upgrades.reno2) a += 10;
  return a;
}
function energyPerDay() {
  let e = 4 + S.expansion * 3;
  for (const o of S.objs) e += FURN[o.type].energy || 0;
  e *= (S.closeTime - DAY_START) / (13 * 60) * 0.5 + 0.5;
  if (S.upgrades.eco) e *= 0.7;
  return r2(e);
}

/* ---------- voorraad (partijen: [aantal, laatste verkoopdag]; 0 = onbeperkt houdbaar) ---------- */
const bq = b => { let s = 0; for (let i = 0; i < b.length; i++) s += b[i][0]; return s; };
function addBatches(arr, batches) {
  for (const b of batches) {
    if (b[0] <= 0) continue;
    const f = arr.find(x => x[1] === b[1]);
    if (f) f[0] += b[0]; else arr.push([b[0], b[1]]);
  }
  arr.sort((a, b) => (a[1] || 1e9) - (b[1] || 1e9));
}
function takeBatches(arr, n) {
  const out = [];
  while (n > 0 && arr && arr.length) {
    const b = arr[0], t = Math.min(n, b[0]);
    out.push([t, b[1]]); b[0] -= t; n -= t;
    if (b[0] <= 0) arr.shift();
  }
  return out;
}
const stockQty = pid => { const b = S.stock[pid]; return b ? bq(b) : 0; };
function addStock(pid, batches) { if (!S.stock[pid]) S.stock[pid] = []; addBatches(S.stock[pid], batches); }
function shelfQty(pid) {
  let s = 0;
  for (const o of S.objs) if (o.slots) for (const sl of o.slots) if (sl.pid === pid) s += bq(sl.b);
  return s;
}
function shelfCap(pid) {
  let s = 0;
  for (const o of S.objs) if (o.slots) for (const sl of o.slots) if (sl.pid === pid) s += capOf(o);
  return s;
}
function incomingQty(pid) {
  let s = 0;
  for (const o of S.orders) s += o.items[pid] || 0;
  for (const d of S.dock) if (d.pid === pid) s += d.q;
  return s;
}
function carriedSet() {
  const set = new Set();
  for (const o of S.objs) if (o.slots) for (const sl of o.slots) if (sl.pid) set.add(sl.pid);
  return set;
}
function carriedInCat(cat) { let n = 0; for (const pid of carriedSet()) if (PROD[pid].cat === cat) n++; return n; }
function whCap() {
  const c = { amb: BASE_CAP.amb, cool: BASE_CAP.cool, frz: BASE_CAP.frz };
  const m = S.upgrades.hoogbouw ? 1.5 : 1;
  for (const o of S.objs) { const f = FURN[o.type]; if (f.kind === 'store') c[f.cls] += f.capAdd * m * STORE_LV[o.lv | 0].mult; }
  return c;
}
function whUse() {
  const u = { amb: 0, cool: 0, frz: 0 };
  for (const pid in S.stock) if (PROD[pid]) u[clsOf(pid)] += stockQty(pid);
  return u;
}
function expFor(pid, day, sup) {
  const life = PROD[pid].life;
  if (!life) return 0;
  return day + Math.max(1, Math.round(life * ((sup && sup.lifeBonus) || 1))) - 1;
}
function fillSlot(o, i) {
  const s = o.slots[i]; if (!s || !s.pid) return 0;
  const need = capOf(o) - bq(s.b); if (need <= 0) return 0;
  const got = takeBatches(S.stock[s.pid], need);
  addBatches(s.b, got);
  return bq(got);
}
function fillShelf(o, silent) {
  let n = 0;
  for (let i = 0; i < o.slots.length; i++) n += fillSlot(o, i);
  if (n && !silent) { S.stats.restocks++; FX.sfx('pop'); FX.float(o.x + 0.5, o.y, '+' + n + ' 📦', '#9ad1ff'); }
  return n;
}
/* Mag dit product (nog) in het assortiment? Elk winkelformaat heeft een maximum aantal verschillende producten */
/* Ligt dit product nog ergens anders dan in dit ene vak? */
function shelfCapOther(pid, o, i) {
  for (const x of S.objs) if (x.slots) for (let k = 0; k < x.slots.length; k++) if (x.slots[k].pid === pid && !(x === o && k === i)) return true;
  return false;
}
function carryBlocked(pid) {
  const car = carriedSet();
  if (!pid || car.has(pid) || car.size < maxProducts()) return '';
  return 'Je ' + stage().name.toLowerCase() + ' kan maximaal ' + maxProducts() + ' verschillende producten voeren. Haal eerst een ander product uit het schap, of groei door naar een groter formaat.';
}
function setSlot(o, i, pid) {
  const s = o.slots[i]; if (!s) return;
  if (s.pid && s.b.length) addStock(s.pid, s.b);
  s.pid = pid || null; s.b = [];
}
const storeObj = cls => S.objs.find(o => FURN[o.type].kind === 'store' && FURN[o.type].cls === cls && R.reachObj[o.id]);

/* ---------- geld ---------- */
function spend(v, key) { S.cash = r2(S.cash - v); if (key) S.today[key] = r2(S.today[key] + v); }
const maxLoan = () => 1000 + 1000 * S.level + 1500 * S.expansion;
const orderCap = () => S.upgrades.order3 ? 4800 : S.upgrades.order2 ? 2400 : S.upgrades.order1 ? 1200 : 600;
const staffCap = () => Math.min(1 + Math.floor(S.level * 1.6), EXPANSIONS[S.expansion].staff);      // exclusief jijzelf
const trainBonus = () => S.upgrades.train2 ? 0.2 : S.upgrades.train1 ? 0.1 : 0;
function priceOf(pid) {
  let p = S.prices[pid];
  for (const c of S.campaigns) if (c.id === 'actie' && c.cat === PROD[pid].cat) { p = Math.round(p * 80) / 100; break; }
  return p;
}
